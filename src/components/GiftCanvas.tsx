import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import type { Surprise } from '../data/surprises';
import { GIFT_WRAP_THEMES } from '../data/themes';
import { createGiftRig, type GiftRig } from '../scene/giftGeometry';
import { createEnvironment, type EnvironmentRig } from '../scene/environment';
import { createChristmasTree } from '../scene/christmasTree';
import { createEasterEggs, type EasterEggKind } from '../scene/easterEggs';
import { createWinterWorld, type WorldDiscoveryKind } from '../scene/winterWorld';
import { festiveAudio } from '../utils/sound';

export type DiscoveryKind = EasterEggKind | WorldDiscoveryKind;

export type SequenceStage =
  | 'idle'
  | 'anticipation'
  | 'excitement'
  | 'unwrapping'
  | 'opening'
  | 'reveal'
  | 'discovery'
  | 'rewrapping';

export type UnwrapStyle =
  | 'classic-lift'
  | 'ribbon-spiral'
  | 'bow-pop'
  | 'slow-majestic'
  | 'mischief-wobble';

const UNWRAP_STYLES: UnwrapStyle[] = [
  'classic-lift',
  'ribbon-spiral',
  'bow-pop',
  'slow-majestic',
  'mischief-wobble',
];

interface GiftCanvasProps {
  activeSurprise: Surprise;
  themeIndex: number;
  resetSignal: number;
  openSignal: number;
  onStageChange: (stage: SequenceStage) => void;
  onHoverChange: (hovered: boolean) => void;
  onRequestOpen: () => void;
  onRequestRewrap: () => void;
  onEasterEggFound: (kind: DiscoveryKind) => void;
}

// Pre-allocated math helpers for zero GC inside animation loop
const _pointerNdc = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function computeFitCameraDistance(aspect: number): { dist: number; y: number; targetY: number } {
  if (aspect < 0.72) {
    return { dist: 8.6, y: 2.35, targetY: 0.45 };
  }
  if (aspect < 1.05) {
    return { dist: 7.4, y: 2.15, targetY: 0.42 };
  }
  if (aspect < 1.45) {
    return { dist: 6.4, y: 2.05, targetY: 0.42 };
  }
  return { dist: 6.0, y: 1.98, targetY: 0.42 };
}

function pickUnwrapStyle(prevStyle: UnwrapStyle | null, rarity: string): UnwrapStyle {
  if (rarity === 'rare') return 'slow-majestic';
  if (rarity === 'mischief') return 'mischief-wobble';
  const candidates = UNWRAP_STYLES.filter((s) => s !== prevStyle);
  return candidates[Math.floor(Math.random() * candidates.length)];
}

export function GiftCanvas({
  activeSurprise,
  themeIndex,
  resetSignal,
  openSignal,
  onStageChange,
  onHoverChange,
  onRequestOpen,
  onRequestRewrap,
  onEasterEggFound,
}: GiftCanvasProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const callbacksRef = useRef({
    onStageChange,
    onHoverChange,
    onRequestOpen,
    onRequestRewrap,
    onEasterEggFound,
  });
  callbacksRef.current = {
    onStageChange,
    onHoverChange,
    onRequestOpen,
    onRequestRewrap,
    onEasterEggFound,
  };

  const stateRef = useRef({
    stage: 'idle' as SequenceStage,
    stageTime: 0,
    unwrapStyle: 'classic-lift' as UnwrapStyle,
    hovered: false,
    userYaw: 0,
    targetYaw: 0,
    pointerX: 0,
    pointerY: 0,
    dragging: false,
    dragStartX: 0,
    dragStartY: 0,
    dragMoved: false,
    nextIdleKnockAt: 4.5,
    soundTriggered: {
      anticipation: false,
      drumroll: false,
      unwrap: false,
      bowPop: false,
      lid: false,
      burst: false,
      nestedPop: false,
      reveal: false,
    },
    pendingThemeIndex: themeIndex,
    appliedThemeIndex: themeIndex,
    artifactKind: (activeSurprise.artifact ?? 'envelope') as NonNullable<Surprise['artifact']>,
  });

  const rigRef = useRef<GiftRig | null>(null);
  const envRef = useRef<EnvironmentRig | null>(null);
  const lastResetRef = useRef(resetSignal);
  const lastOpenRef = useRef(openSignal);

  useEffect(() => {
    const kind = (activeSurprise.artifact ?? 'envelope') as NonNullable<Surprise['artifact']>;
    stateRef.current.artifactKind = kind;
    rigRef.current?.setActiveArtifact(kind);
  }, [activeSurprise]);

  useEffect(() => {
    stateRef.current.pendingThemeIndex = themeIndex;
  }, [themeIndex]);

  useEffect(() => {
    if (openSignal !== lastOpenRef.current) {
      lastOpenRef.current = openSignal;
      const st = stateRef.current;
      if (st.stage === 'idle') {
        const currentTheme = GIFT_WRAP_THEMES[st.appliedThemeIndex % GIFT_WRAP_THEMES.length];
        st.unwrapStyle = pickUnwrapStyle(st.unwrapStyle, currentTheme.rarity);
        st.stage = 'anticipation';
        st.stageTime = 0;
        st.soundTriggered = {
          anticipation: false,
          drumroll: false,
          unwrap: false,
          bowPop: false,
          lid: false,
          burst: false,
          nestedPop: false,
          reveal: false,
        };
        callbacksRef.current.onStageChange('anticipation');
      }
    }
  }, [openSignal]);

  useEffect(() => {
    if (resetSignal !== lastResetRef.current) {
      lastResetRef.current = resetSignal;
      const st = stateRef.current;
      if (st.stage !== 'idle') {
        st.stage = 'rewrapping';
        st.stageTime = 0;
        festiveAudio.unlock();
        festiveAudio.playRewrapChime();
        callbacksRef.current.onStageChange('rewrapping');
      }
    }
  }, [resetSignal]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const isMobile = window.innerWidth < 768;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.setAttribute('aria-label', 'Interactive 3D Christmas present');
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => e.preventDefault();
    const onContextRestored = () => {
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x04140f);
    scene.fog = new THREE.FogExp2(0x04140f, 0.036);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const aspect = width / height;
    const camera = new THREE.PerspectiveCamera(36, aspect, 0.1, 100);
    const fit = computeFitCameraDistance(aspect);
    camera.position.set(0, fit.y, fit.dist);
    camera.lookAt(0, fit.targetY, 0);

    // Balanced warm/cool studio lighting rig
    const hemiLight = new THREE.HemisphereLight(0x88b8a8, 0x261d0e, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffe7b8, 2.35);
    keyLight.position.set(4.5, 6.2, 5.2);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 22;
      keyLight.shadow.camera.left = -4.5;
      keyLight.shadow.camera.right = 4.5;
      keyLight.shadow.camera.top = 4.5;
      keyLight.shadow.camera.bottom = -4.5;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.025;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x4ed1a0, 1.05);
    rimLight.position.set(-5.0, 3.8, -4.2);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0x9bc4b6, 0.65);
    fillLight.position.set(-4.0, 2.0, 3.5);
    scene.add(fillLight);

    const hoverLight = new THREE.PointLight(0xf6cf74, 0.45, 7.5, 1.8);
    hoverLight.position.set(0, 1.6, 2.6);
    scene.add(hoverLight);

    let rectLight: THREE.RectAreaLight | null = null;
    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      rectLight = new THREE.RectAreaLight(0xfff0cc, 3.4, 3.8, 2.2);
      rectLight.position.set(2.4, 4.2, 3.8);
      rectLight.lookAt(0, 0.5, 0);
      scene.add(rectLight);
    }

    const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    const initialTheme = GIFT_WRAP_THEMES[stateRef.current.appliedThemeIndex % GIFT_WRAP_THEMES.length];
    const gift = createGiftRig(initialTheme, maxAnisotropy);
    gift.setActiveArtifact(stateRef.current.artifactKind);
    scene.add(gift.root);
    rigRef.current = gift;

    const env = createEnvironment(scene, isMobile);
    envRef.current = env;

    const christmasTree = createChristmasTree(isMobile);
    christmasTree.setLayout(aspect);
    scene.add(christmasTree.group);

    const easterEggs = createEasterEggs();
    easterEggs.setLayout(aspect);
    scene.add(easterEggs.group);

    const winterWorld = createWinterWorld(isMobile);
    winterWorld.setLayout(aspect);
    scene.add(winterWorld.group);

    const eggTargets: THREE.Object3D[] = [
      ...easterEggs.interactables,
      ...winterWorld.interactables,
      christmasTree.ornamentHitbox,
    ];

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let lastRaycastMs = 0;
    const castPointer = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_pointerNdc, camera);
    };

    const checkEggHit = (clientX: number, clientY: number): DiscoveryKind | null => {
      castPointer(clientX, clientY);
      const hits = _raycaster.intersectObjects(eggTargets, false);
      if (hits.length > 0 && hits[0].object.userData.easterEgg) {
        return hits[0].object.userData.easterEgg as DiscoveryKind;
      }
      return null;
    };

    const checkGiftHover = (clientX: number, clientY: number): boolean => {
      castPointer(clientX, clientY);
      return _raycaster.intersectObject(gift.hitboxMesh, false).length > 0;
    };

    const setHoverState = (nextGift: boolean, nextEgg: boolean) => {
      const st = stateRef.current;
      renderer.domElement.style.cursor =
        nextEgg || (nextGift && (st.stage === 'idle' || st.stage === 'discovery'))
          ? 'pointer'
          : st.dragging
          ? 'grabbing'
          : 'default';

      if (st.hovered !== nextGift) {
        st.hovered = nextGift;
        if (nextGift && st.stage === 'idle') {
          festiveAudio.playHoverChime();
        }
        callbacksRef.current.onHoverChange(nextGift);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      stateRef.current.pointerX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      stateRef.current.pointerY = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      if (stateRef.current.dragging) {
        const dx = e.clientX - stateRef.current.dragStartX;
        const dy = e.clientY - stateRef.current.dragStartY;
        if (Math.hypot(dx, dy) > 7) stateRef.current.dragMoved = true;
        stateRef.current.targetYaw += dx * 0.009;
        stateRef.current.dragStartX = e.clientX;
        stateRef.current.dragStartY = e.clientY;
        return;
      }

      const now = performance.now();
      if (now - lastRaycastMs > 45) {
        lastRaycastMs = now;
        const egg = stateRef.current.stage === 'idle' ? checkEggHit(e.clientX, e.clientY) : null;
        const isGift = !egg && checkGiftHover(e.clientX, e.clientY);
        setHoverState(isGift, Boolean(egg));
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      stateRef.current.dragging = true;
      stateRef.current.dragMoved = false;
      stateRef.current.dragStartX = e.clientX;
      stateRef.current.dragStartY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      const wasClick = stateRef.current.dragging && !stateRef.current.dragMoved;
      stateRef.current.dragging = false;

      if (wasClick) {
        festiveAudio.unlock();
        if (stateRef.current.stage === 'idle') {
          const egg = checkEggHit(e.clientX, e.clientY);
          if (egg) {
            if (egg === 'ornament') {
              festiveAudio.playEasterEggChime();
              christmasTree.triggerOrnamentGlow();
              env.triggerBurst();
            } else if (egg === 'star') {
              festiveAudio.playEasterEggChime();
              easterEggs.triggerReaction('star');
              env.triggerStarShower();
            } else if (egg === 'lantern') {
              festiveAudio.playLanternGlow();
              winterWorld.triggerReaction('lantern');
            } else if (egg === 'sleighbell') {
              festiveAudio.playSleighBell();
              winterWorld.triggerReaction('sleighbell');
            } else if (egg === 'snowglobe') {
              festiveAudio.playSnowGlobeChime();
              winterWorld.triggerReaction('snowglobe');
            } else if (egg === 'village') {
              festiveAudio.playRevealArpeggio(false);
              winterWorld.triggerReaction('village');
            } else {
              festiveAudio.playEasterEggChime();
              easterEggs.triggerReaction(egg);
            }
            callbacksRef.current.onEasterEggFound(egg);
            return;
          }
        }

        if (checkGiftHover(e.clientX, e.clientY)) {
          if (stateRef.current.stage === 'idle') {
            callbacksRef.current.onRequestOpen();
          } else if (stateRef.current.stage === 'discovery') {
            callbacksRef.current.onRequestRewrap();
          }
        }
      }
    };

    const onPointerLeave = () => {
      stateRef.current.dragging = false;
      stateRef.current.pointerX = 0;
      stateRef.current.pointerY = 0;
      setHoverState(false, false);
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      christmasTree.setLayout(camera.aspect);
      easterEggs.setLayout(camera.aspect);
      winterWorld.setLayout(camera.aspect);
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let hoverBounce = 0;
    let camDistCurrent = fit.dist;
    let camYCurrent = fit.y;
    let camTargetYCurrent = fit.targetY;
    let camXCurrent = 0;
    let elapsed = 0;
    let lastTs = performance.now();
    let frameId = 0;
    let disposed = false;

    const LID_REST_Y = 1.62 * 0.5 - 0.46 * 0.28;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;
      elapsed += dt;

      const st = stateRef.current;
      st.stageTime += dt;

      const currentTheme = GIFT_WRAP_THEMES[st.appliedThemeIndex % GIFT_WRAP_THEMES.length];
      const isRareGift = currentTheme.rarity === 'rare';
      const isMischiefBox = currentTheme.rarity === 'mischief';
      const isNestedBox = currentTheme.rarity === 'nested';

      const fitNow = computeFitCameraDistance(camera.aspect);

      let targetDist = fitNow.dist;
      let targetCamY = fitNow.y;
      let targetLookY = fitNow.targetY;
      let targetCamX = st.pointerX * 0.36;

      let presentY = Math.sin(elapsed * 1.18) * 0.085;
      let presentX = 0;
      let presentScaleX = 1;
      let presentScaleY = 1;
      let presentScaleZ = 1;
      let presentTiltX = 0;
      let presentTiltZ = 0;

      let lidY = LID_REST_Y;
      let lidX = 0;
      let lidZ = 0;
      let lidRotX = 0;
      let lidRotY = 0;
      let lidRotZ = 0;

      let sidePeel = 0;
      let sideRibbonLift = 0;
      let sideRibbonSpin = 0;
      let lidRibbonLift = 0;

      let bowScale = 1;
      let bowLiftY = 0;
      let bowSpinY = 0;
      let bowQuiver = 0;
      let bowSpread = 0;

      let innerGlow = isRareGift ? 0.55 + Math.sin(elapsed * 2.2) * 0.2 : 0;
      let shaftIntensity = 0;
      let excitement = isRareGift ? 0.22 : 0;
      let glowBoost = isRareGift ? 0.25 : 0;

      let nestedVisible = false;
      let nestedY = 0.2;
      let nestedScale = 1;
      let nestedShake = 0;

      let artifactVisible = false;
      let artifactY = 0.25;
      let artifactScale = 0.01;
      let artifactSpin = elapsed * 1.35;

      const hoverTarget = st.hovered && st.stage === 'idle' ? 1 : 0;
      hoverBounce = THREE.MathUtils.damp(hoverBounce, hoverTarget, 9, dt);

      const style = st.unwrapStyle;

      if (st.stage === 'idle') {
        if (!st.dragging) {
          st.targetYaw += dt * (isRareGift ? 0.3 : 0.22);
        }
        presentY += hoverBounce * 0.14;
        presentScaleX = 1 + hoverBounce * 0.032;
        presentScaleY = 1 + hoverBounce * 0.042;
        presentScaleZ = 1 + hoverBounce * 0.032;
        presentTiltX = -st.pointerY * 0.075 * (0.4 + hoverBounce * 0.6);
        presentTiltZ = -st.pointerX * 0.055 * (0.4 + hoverBounce * 0.6);
        bowQuiver = hoverBounce * 0.38;
        excitement = Math.max(excitement, hoverBounce * 0.28);
        targetDist = fitNow.dist - hoverBounce * 0.32;

        // Suspicious mischievous box occasionally shivers & knocks on its own!
        if (isMischiefBox && elapsed > st.nextIdleKnockAt) {
          st.nextIdleKnockAt = elapsed + 3.8 + Math.random() * 2.2;
          festiveAudio.playBoxKnock();
        }
        if (isMischiefBox && Math.abs(st.nextIdleKnockAt - elapsed) > 3.35) {
          presentTiltZ += Math.sin(elapsed * 42) * 0.065;
          presentY += Math.abs(Math.sin(elapsed * 32)) * 0.06;
        }
      } else if (st.stage === 'anticipation') {
        const p = Math.min(st.stageTime / 0.36, 1);
        if (!st.soundTriggered.anticipation) {
          st.soundTriggered.anticipation = true;
          festiveAudio.playAnticipationTap();
        }
        const dip = Math.sin(p * Math.PI);
        presentY = -dip * 0.2;
        presentScaleY = 1 - dip * 0.1;
        presentScaleX = 1 + dip * 0.065;
        presentScaleZ = 1 + dip * 0.065;
        excitement = p * 0.45;
        targetDist = fitNow.dist - p * 0.4;

        const idealYaw = Math.round(st.targetYaw / (Math.PI * 2)) * (Math.PI * 2) + 0.42;
        st.targetYaw = THREE.MathUtils.damp(st.targetYaw, idealYaw, 6, dt);

        if (p >= 1) {
          st.stage = 'excitement';
          st.stageTime = 0;
          callbacksRef.current.onStageChange('excitement');
        }
      } else if (st.stage === 'excitement') {
        const dur = style === 'slow-majestic' ? 1.05 : style === 'mischief-wobble' ? 1.45 : 1.18;
        const p = Math.min(st.stageTime / dur, 1);
        if (!st.soundTriggered.drumroll) {
          st.soundTriggered.drumroll = true;
          festiveAudio.playDrumroll(dur - 0.05);
        }

        if (style === 'mischief-wobble') {
          // Sneaky playful sideways double hop!
          presentX = Math.sin(p * Math.PI * 3) * 0.32 * (1 - p * 0.2);
          presentTiltZ = Math.sin(st.stageTime * 28) * 0.11;
          presentY = Math.abs(Math.sin(p * Math.PI * 4)) * 0.22;
        } else if (style === 'slow-majestic') {
          presentY = p * 0.22;
          presentTiltZ = Math.sin(st.stageTime * 8) * 0.02;
          st.targetYaw += dt * 1.4 * p;
        } else {
          const amp = 0.028 + Math.pow(p, 1.4) * 0.09;
          const freq = 22 + p * 20;
          presentTiltZ = Math.sin(st.stageTime * freq) * amp;
          presentTiltX = Math.cos(st.stageTime * freq * 0.85) * amp * 0.65;
          presentY = Math.abs(Math.sin(st.stageTime * freq * 0.5)) * (0.04 + p * 0.14);
          presentScaleY = 1 + Math.sin(st.stageTime * freq) * 0.03 * p;
        }

        bowQuiver = 0.5 + p * 1.45;
        excitement = 0.45 + p * 0.85;
        targetDist = fitNow.dist - 0.4 - p * 0.24;
        innerGlow = Math.pow(p, 2.0) * (isRareGift ? 4.2 : 1.8);

        if (p > 0.62) {
          const rattle = (p - 0.62) / 0.38;
          lidY = LID_REST_Y + Math.abs(Math.sin(st.stageTime * 34)) * 0.11 * rattle;
          lidRotX = -Math.abs(Math.sin(st.stageTime * 28)) * 0.06 * rattle;
        }

        if (p >= 1) {
          st.stage = 'unwrapping';
          st.stageTime = 0;
          callbacksRef.current.onStageChange('unwrapping');
        }
      } else if (st.stage === 'unwrapping') {
        const dur = style === 'slow-majestic' ? 1.15 : 0.88;
        const p = Math.min(st.stageTime / dur, 1);
        const e = easeInOutCubic(p);
        if (!st.soundTriggered.unwrap) {
          st.soundTriggered.unwrap = true;
          festiveAudio.playRibbonUnwrap();
        }

        if (style === 'ribbon-spiral') {
          sidePeel = easeOutCubic(p) * 1.15;
          sideRibbonLift = e * 1.45;
          sideRibbonSpin = e * Math.PI * 2.2;
          bowLiftY = e * 0.55;
          bowSpinY = e * Math.PI * 1.6;
        } else if (style === 'bow-pop') {
          if (!st.soundTriggered.bowPop && p > 0.28) {
            st.soundTriggered.bowPop = true;
            festiveAudio.playBowPop();
          }
          sidePeel = easeOutBack(p);
          const popP = Math.max(0, (p - 0.25) / 0.75);
          bowLiftY = easeOutBack(popP) * 1.75;
          bowSpinY = popP * Math.PI * 2.5;
          bowScale = 1 + Math.sin(popP * Math.PI) * 0.28;
        } else {
          sidePeel = easeOutBack(p);
          bowLiftY = e * 0.22;
          bowSpread = e * 0.3;
          bowScale = 1 + Math.sin(p * Math.PI) * 0.14;
        }

        lidRibbonLift = e;
        presentY = 0.06 + Math.sin(p * Math.PI) * 0.1;
        innerGlow = (isRareGift ? 4.2 : 1.8) + e * (isRareGift ? 5.5 : 3.2);
        shaftIntensity = e * (isRareGift ? 0.5 : 0.24);
        excitement = 1.0 - p * 0.3;
        glowBoost = e * 0.45;
        targetDist = fitNow.dist - 0.5;

        if (p >= 1) {
          st.stage = 'opening';
          st.stageTime = 0;
          callbacksRef.current.onStageChange('opening');
        }
      } else if (st.stage === 'opening') {
        const dur = style === 'slow-majestic' ? 1.25 : 0.92;
        const p = Math.min(st.stageTime / dur, 1);
        const e = easeOutCubic(p);
        if (!st.soundTriggered.lid) {
          st.soundTriggered.lid = true;
          festiveAudio.playLidOpen();
        }

        sidePeel = style === 'ribbon-spiral' ? 1.15 : 1.0;
        sideRibbonLift = style === 'ribbon-spiral' ? 1.45 + e * 0.6 : 0;
        sideRibbonSpin = style === 'ribbon-spiral' ? Math.PI * 2.2 + e * Math.PI : 0;
        lidRibbonLift = 1.0;
        bowLiftY = style === 'bow-pop' ? 1.75 + e * 0.45 : style === 'ribbon-spiral' ? 0.55 : 0.22;
        bowSpinY = style === 'bow-pop' ? Math.PI * 2.5 : style === 'ribbon-spiral' ? Math.PI * 1.6 : 0;
        bowSpread = style === 'classic-lift' || style === 'slow-majestic' ? 0.3 : 0.12;

        if (style === 'ribbon-spiral') {
          lidY = LID_REST_Y + e * 2.28;
          lidX = -e * 0.85;
          lidZ = -e * 1.25;
          lidRotY = e * Math.PI * 1.5;
          lidRotX = -e * 0.55;
        } else if (style === 'bow-pop') {
          // Hinged lid flip backward!
          lidY = LID_REST_Y + e * 1.85;
          lidZ = -e * 1.55;
          lidRotX = -e * 1.05;
        } else if (style === 'mischief-wobble') {
          // Quick playful peek, then bursts straight back!
          const curve = p < 0.3 ? Math.sin((p / 0.3) * Math.PI) * 0.3 : easeOutBack((p - 0.3) / 0.7);
          lidY = LID_REST_Y + curve * 2.08;
          lidX = -curve * 1.18;
          lidZ = -curve * 1.3;
          lidRotX = -curve * 0.68;
          lidRotZ = curve * 0.34;
        } else {
          lidY = LID_REST_Y + e * 2.08;
          lidX = -e * 1.15;
          lidZ = -e * 1.32;
          lidRotX = -e * 0.68;
          lidRotZ = e * 0.34;
        }

        presentY = 0.08 - e * 0.34;
        innerGlow = (isRareGift ? 9.5 : 4.8) + e * (isRareGift ? 11.5 : 9.2);
        shaftIntensity = 0.24 + e * (isRareGift ? 1.22 : 0.92);
        glowBoost = 0.45 + e * 0.75;
        targetDist = fitNow.dist - 0.35 + e * 0.55;
        targetCamY = fitNow.y + e * 0.48;
        targetLookY = fitNow.targetY + e * 0.35;

        if (p >= 1) {
          st.stage = 'reveal';
          st.stageTime = 0;
          callbacksRef.current.onStageChange('reveal');
        }
      } else if (st.stage === 'reveal') {
        const dur = isNestedBox ? 1.65 : 1.05;
        const p = Math.min(st.stageTime / dur, 1);

        if (!st.soundTriggered.burst) {
          st.soundTriggered.burst = true;
          env.triggerBurst();
          if (style === 'mischief-wobble' || style === 'bow-pop' || isRareGift) {
            env.triggerConfetti();
          }
        }
        if (!st.soundTriggered.reveal && (!isNestedBox || p > 0.52)) {
          st.soundTriggered.reveal = true;
          festiveAudio.playRevealArpeggio(isRareGift);
        }

        sidePeel = 1.0;
        lidRibbonLift = 1.0;
        bowLiftY = style === 'bow-pop' ? 2.2 : 0.22;
        bowSpread = 0.25;
        lidY = LID_REST_Y + 2.08 + Math.sin(elapsed * 1.4) * 0.08;
        lidX = -1.15;
        lidZ = -1.32;
        lidRotX = -0.68;
        lidRotZ = 0.34;

        presentY = -0.26 + Math.sin(elapsed * 1.1) * 0.04;
        innerGlow = (isRareGift ? 20 : 14) + Math.sin(elapsed * 3.0) * 1.6;
        shaftIntensity = (isRareGift ? 1.32 : 1.05) + Math.sin(elapsed * 2.2) * 0.12;
        glowBoost = 1.0;

        if (isNestedBox && p < 0.54) {
          // Stage 5A: Nested miniature golden present pops up & rattles!
          const sub = p / 0.54;
          nestedVisible = true;
          nestedY = 0.25 + easeOutBack(Math.min(sub * 1.4, 1)) * 1.35;
          nestedScale = 0.85 + Math.sin(sub * Math.PI) * 0.22;
          nestedShake = sub > 0.45 ? Math.sin(elapsed * 36) * 0.14 : 0;
        } else {
          if (isNestedBox && !st.soundTriggered.nestedPop) {
            st.soundTriggered.nestedPop = true;
            festiveAudio.playBowPop();
            env.triggerBurst();
            env.triggerConfetti();
          }
          const artP = isNestedBox ? (p - 0.54) / 0.46 : p;
          const e = easeOutBack(Math.min(artP * 1.08, 1));
          artifactVisible = true;
          artifactY = 0.15 + e * 1.68;
          artifactScale = Math.max(0.01, easeOutCubic(Math.min(artP * 1.25, 1)) * 1.22);
          artifactSpin = elapsed * 2.1;
        }

        targetDist = fitNow.dist + 0.2;
        targetCamY = fitNow.y + 0.48;
        targetLookY = fitNow.targetY + 0.45;

        if (p >= 1) {
          st.stage = 'discovery';
          st.stageTime = 0;
          callbacksRef.current.onStageChange('discovery');
        }
      } else if (st.stage === 'discovery') {
        sidePeel = 1.0;
        lidRibbonLift = 1.0;
        bowLiftY = style === 'bow-pop' ? 2.2 : 0.22;
        bowSpread = 0.25;
        lidY = LID_REST_Y + 2.12 + Math.sin(elapsed * 1.15) * 0.09;
        lidX = -1.25;
        lidZ = -1.38;
        lidRotX = -0.7 + Math.sin(elapsed * 0.9) * 0.03;
        lidRotZ = 0.36;

        presentY = -0.45 + Math.sin(elapsed * 1.0) * 0.04;
        innerGlow = (isRareGift ? 14 : 10.5) + Math.sin(elapsed * 2.1) * 1.2;
        shaftIntensity = (isRareGift ? 0.92 : 0.72) + Math.sin(elapsed * 1.7) * 0.08;
        glowBoost = 0.85;

        artifactVisible = true;
        artifactY = 1.88 + Math.sin(elapsed * 1.6) * 0.1;
        artifactScale = 0.92;
        artifactSpin = elapsed * 1.05;

        targetDist = fitNow.dist + 0.85;
        targetCamY = fitNow.y + 0.42;
        targetLookY = fitNow.targetY + 0.22;
      } else if (st.stage === 'rewrapping') {
        const p = Math.min(st.stageTime / 1.0, 1);
        const e = easeInOutCubic(p);
        const inv = 1 - e;

        if (p >= 0.48 && st.appliedThemeIndex !== st.pendingThemeIndex) {
          st.appliedThemeIndex = st.pendingThemeIndex;
          const nextTheme = GIFT_WRAP_THEMES[st.appliedThemeIndex % GIFT_WRAP_THEMES.length];
          gift.applyTheme(nextTheme);
          gift.setActiveArtifact(st.artifactKind);
        }

        sidePeel = inv;
        lidRibbonLift = inv;
        bowLiftY = 0.2 * inv;
        bowSpread = 0.25 * inv;
        lidY = LID_REST_Y + inv * 2.12;
        lidX = -inv * 1.25;
        lidZ = -inv * 1.38;
        lidRotX = -inv * 0.7;
        lidRotZ = inv * 0.36;

        presentY = -0.45 * inv + Math.sin(p * Math.PI) * 0.2;
        innerGlow = 10.5 * inv;
        shaftIntensity = 0.72 * inv;
        glowBoost = 0.85 * inv;
        st.targetYaw += dt * 4.5 * Math.sin(p * Math.PI);

        artifactVisible = p < 0.45;
        artifactY = 1.88 * Math.max(0, 1 - p * 2.2);
        artifactScale = Math.max(0.01, 0.92 * (1 - p * 2.2));

        if (p >= 1) {
          st.stage = 'idle';
          st.stageTime = 0;
          callbacksRef.current.onStageChange('idle');
        }
      }

      // Smooth exponential damping
      st.userYaw = THREE.MathUtils.damp(st.userYaw, st.targetYaw, 6.5, dt);
      camDistCurrent = THREE.MathUtils.damp(camDistCurrent, targetDist, 3.8, dt);
      camYCurrent = THREE.MathUtils.damp(camYCurrent, targetCamY, 3.6, dt);
      camTargetYCurrent = THREE.MathUtils.damp(camTargetYCurrent, targetLookY, 3.6, dt);
      camXCurrent = THREE.MathUtils.damp(camXCurrent, targetCamX, 3.4, dt);

      camera.position.set(camXCurrent, camYCurrent, camDistCurrent);
      camera.lookAt(0, camTargetYCurrent, 0);

      // Apply box proportions smoothly around current theme scale
      const [bx, by, bz] = gift.themeBoxScale;
      gift.presentGroup.position.set(presentX, presentY, 0);
      gift.presentGroup.rotation.y = st.userYaw;
      gift.presentGroup.rotation.x = presentTiltX;
      gift.presentGroup.rotation.z = presentTiltZ;
      gift.presentGroup.scale.set(
        presentScaleX * bx,
        presentScaleY * by,
        presentScaleZ * bz
      );

      gift.lidGroup.position.set(lidX, lidY, lidZ);
      gift.lidGroup.rotation.set(lidRotX, lidRotY, lidRotZ);

      gift.sideRibbonFlaps.forEach((flap, idx) => {
        const angle = sidePeel * 1.48 * flap.sign;
        flap.pivot.position.y = flap.basePos.y + sideRibbonLift;
        if (flap.axis === 'x') {
          flap.pivot.rotation.x = angle;
          flap.pivot.rotation.y = sideRibbonSpin * (idx % 2 === 0 ? 1 : -1) * 0.4;
        } else {
          flap.pivot.rotation.z = angle;
          flap.pivot.rotation.y = sideRibbonSpin * (idx % 2 === 0 ? 1 : -1) * 0.4;
        }
      });

      gift.lidRibbonMeshes.forEach((m, idx) => {
        if (idx < 2) {
          m.position.y = 0.46 * 0.5 + 0.014 + lidRibbonLift * 0.04;
        }
      });

      gift.bowGroup.position.y = 0.46 * 0.5 + 0.025 + bowLiftY;
      gift.bowGroup.rotation.y = bowSpinY;
      gift.bowGroup.scale.setScalar(bowScale);
      gift.bowLoops.forEach((loop) => {
        const flutter = Math.sin(elapsed * 9.5 + loop.phase) * 0.065 * bowQuiver;
        loop.mesh.rotation.z = loop.baseRotZ + flutter + bowSpread * 0.25;
        loop.mesh.rotation.x = loop.baseRotX + flutter * 0.4;
      });

      gift.tagPivot.rotation.z = Math.sin(elapsed * 1.85) * (0.04 + bowQuiver * 0.14);
      gift.tagPivot.rotation.x = Math.cos(elapsed * 1.3) * 0.025 + lidRotX * -0.4;
      gift.bellsGroup.rotation.z = Math.sin(elapsed * 2.6) * (0.05 + bowQuiver * 0.2);

      // Nested inner golden gift
      gift.nestedBoxGroup.visible = nestedVisible;
      if (nestedVisible) {
        gift.nestedBoxGroup.position.y = nestedY;
        gift.nestedBoxGroup.scale.setScalar(nestedScale);
        gift.nestedBoxGroup.rotation.set(0, elapsed * 1.8, nestedShake);
      }

      // Interior glow & light shaft
      gift.innerGlowLight.intensity = innerGlow;
      gift.lightShaftUniforms.uTime.value = elapsed;
      gift.lightShaftUniforms.uIntensity.value = shaftIntensity;
      gift.lightShaftMesh.visible = shaftIntensity > 0.01;

      // Rising 3D surprise artifact
      gift.artifactRoot.visible = artifactVisible;
      if (artifactVisible) {
        gift.artifactRoot.position.y = artifactY;
        gift.artifactRoot.scale.setScalar(artifactScale);
        gift.artifactRoot.rotation.y = artifactSpin;
      }

      hoverLight.intensity = 0.42 + hoverBounce * 1.5 + glowBoost * 0.65 + (isRareGift ? 0.55 : 0);
      env.contactShadowMat.opacity = Math.max(0.28, 0.56 - presentY * 0.18);

      env.update(elapsed, dt, excitement, glowBoost);
      christmasTree.update(elapsed, glowBoost);
      easterEggs.update(elapsed, dt, presentY);
      winterWorld.update(elapsed, dt, glowBoost);

      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      gift.dispose();
      env.dispose();
      christmasTree.dispose();
      easterEggs.dispose();
      winterWorld.dispose();
      envTex.dispose();
      if (rectLight) scene.remove(rectLight);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglUnavailable) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#04140f] px-6 text-center">
        <button
          type="button"
          onClick={() => callbacksRef.current.onRequestOpen()}
          className="group relative flex h-56 w-56 flex-col items-center justify-center rounded-sm border border-[#c89d47]/50 bg-[#7c1320] shadow-2xl transition-transform hover:scale-105"
        >
          <div className="h-full w-6 bg-gradient-to-b from-[#f0d27d] via-[#cfa048] to-[#a87d2e]" />
          <div className="absolute h-6 w-full bg-gradient-to-r from-[#a87d2e] via-[#f0d27d] to-[#a87d2e]" />
          <span className="sr-only">Open the Christmas present</span>
        </button>
      </div>
    );
  }

  return <div ref={mountRef} className="h-full w-full touch-none" />;
}
