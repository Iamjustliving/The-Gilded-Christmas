import * as THREE from 'three';
import {
  createContactShadowTexture,
  createSnowflakeTexture,
  createSoftGlowTexture,
  createSparkleStarTexture,
} from './textures';

export interface BurstParticle {
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  spin: number;
}

export interface EnvironmentRig {
  update: (time: number, dt: number, excitement: number, glowBoost: number) => void;
  triggerBurst: () => void;
  triggerConfetti: () => void;
  triggerStarShower: () => void;
  contactShadowMat: THREE.MeshBasicMaterial;
  dispose: () => void;
}

export function createEnvironment(scene: THREE.Scene, isMobile: boolean): EnvironmentRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const glowTex = track(createSoftGlowTexture());
  const snowTex = track(createSnowflakeTexture());
  const starTex = track(createSparkleStarTexture());

  // =========================================================================
  // 1. ATMOSPHERIC NIGHT-EMERALD GRADIENT SKY DOME
  // =========================================================================
  const skyGeo = track(new THREE.SphereGeometry(52, 32, 24));
  const skyMat = track(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uZenith: { value: new THREE.Color(0x020906) },
        uMid: { value: new THREE.Color(0x062319) },
        uGlow: { value: new THREE.Color(0x114734) },
        uGround: { value: new THREE.Color(0x03110c) },
        uMoonDir: { value: new THREE.Vector3(-0.24, 0.25, -0.94).normalize() },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uZenith;
        uniform vec3 uMid;
        uniform vec3 uGlow;
        uniform vec3 uGround;
        uniform vec3 uMoonDir;
        varying vec3 vWorldPos;
        void main() {
          vec3 dir = normalize(vWorldPos);
          float h = dir.y;
          vec3 col = mix(uGround, uMid, smoothstep(-0.22, 0.08, h));
          col = mix(col, uZenith, smoothstep(0.12, 0.72, h));
          // Subtle warm emerald aura directly behind the center gift
          float backGlow = max(0.0, dot(dir, normalize(vec3(0.0, 0.05, -1.0))));
          col = mix(col, uGlow, pow(backGlow, 3.0) * 0.85);
          // Delicate moonlit haze wash in the upper sky
          float moonHaze = max(0.0, dot(dir, uMoonDir));
          col += vec3(0.76, 0.72, 0.56) * pow(moonHaze, 14.0) * 0.24;
          col += vec3(0.28, 0.55, 0.44) * pow(moonHaze, 4.5) * 0.14;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDome);

  // =========================================================================
  // 1B. LUMINOUS CRESCENT-GIBBOUS MOON, TWINKLING STARS, CONSTELLATIONS,
  //     FAINT EMERALD-GOLD AURORA & OCCASIONAL SHOOTING STARS
  // =========================================================================
  const moonGroup = new THREE.Group();
  moonGroup.position.set(-7.6, 8.6, -34);
  scene.add(moonGroup);

  const moonMat = track(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      uniforms: {
        uTime: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        uniform float uTime;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 1.0) discard;
          // Soft luminous ivory disc with subtle craters/maria shading
          float z = sqrt(max(0.0, 1.0 - r * r));
          float maria =
            sin(p.x * 5.2 + 0.6) * cos(p.y * 4.4 - 0.3) * 0.5 +
            sin(p.x * 11.0 - p.y * 8.0) * 0.25;
          // Delicate wax crescent shadow edge
          float crescent = smoothstep(-0.62, 0.35, p.x * 0.85 + p.y * 0.28 + z * 0.42);
          float edge = smoothstep(1.0, 0.86, r);
          vec3 ivory = vec3(0.98, 0.94, 0.82);
          vec3 warm = vec3(0.84, 0.77, 0.60);
          vec3 shade = mix(warm, ivory, 0.55 + maria * 0.22);
          float alpha = edge * (0.24 + 0.76 * crescent) * (0.94 + 0.03 * sin(uTime * 0.5));
          gl_FragColor = vec4(shade * 1.12, alpha);
        }
      `,
    })
  );
  const moonDisc = new THREE.Mesh(track(new THREE.PlaneGeometry(3.4, 3.4)), moonMat);
  moonDisc.lookAt(0, 2, 6);
  moonGroup.add(moonDisc);

  const moonHaloMat = track(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xf4e3b4,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    })
  );
  const moonHalo = new THREE.Sprite(moonHaloMat);
  moonHalo.scale.set(11.5, 11.5, 1);
  moonGroup.add(moonHalo);

  // Twinkling Sky Starfield
  const starCount = isMobile ? 150 : 280;
  const skyStarPos = new Float32Array(starCount * 3);
  const skyStarPhase = new Float32Array(starCount);
  const skyStarSize = new Float32Array(starCount);
  const skyStarColor = new Float32Array(starCount * 3);
  const starPalette = [
    new THREE.Color(0xfff8e6), // warm ivory
    new THREE.Color(0xf3d994), // faint antique gold
    new THREE.Color(0xdcf0ea), // crisp winter mint-white
  ];
  for (let i = 0; i < starCount; i++) {
    const az = (Math.random() - 0.5) * Math.PI * 1.18;
    const el = 0.08 + Math.pow(Math.random(), 0.78) * 0.76;
    const dist = 36 + Math.random() * 10;
    skyStarPos[i * 3] = Math.sin(az) * Math.cos(el) * dist;
    skyStarPos[i * 3 + 1] = Math.sin(el) * dist - 0.5;
    skyStarPos[i * 3 + 2] = -Math.cos(az) * Math.cos(el) * dist;
    skyStarPhase[i] = Math.random() * Math.PI * 2;
    skyStarSize[i] = 0.6 + Math.random() * 1.35;
    const c = starPalette[i % starPalette.length];
    skyStarColor[i * 3] = c.r;
    skyStarColor[i * 3 + 1] = c.g;
    skyStarColor[i * 3 + 2] = c.b;
  }
  const skyStarGeo = track(new THREE.BufferGeometry());
  skyStarGeo.setAttribute('position', new THREE.BufferAttribute(skyStarPos, 3));
  skyStarGeo.setAttribute('aPhase', new THREE.BufferAttribute(skyStarPhase, 1));
  skyStarGeo.setAttribute('aSize', new THREE.BufferAttribute(skyStarSize, 1));
  skyStarGeo.setAttribute('color', new THREE.BufferAttribute(skyStarColor, 3));

  const skyStarUniforms = {
    uTime: { value: 0 },
    uMap: { value: starTex },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
  };
  const skyStarMat = track(
    new THREE.ShaderMaterial({
      uniforms: skyStarUniforms,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
      vertexShader: `
        attribute float aPhase;
        attribute float aSize;
        uniform float uTime;
        uniform float uPixelRatio;
        varying float vAlpha;
        varying vec3 vColor;
        void main() {
          vColor = color;
          float tw = 0.55 + 0.45 * sin(uTime * (0.9 + mod(aPhase, 1.4)) + aPhase);
          vAlpha = tw * 0.82;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = (24.0 * aSize * (0.75 + 0.25 * tw) * uPixelRatio) / max(10.0, -mvPos.z) * 10.0;
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        varying float vAlpha;
        varying vec3 vColor;
        void main() {
          vec4 tex = texture2D(uMap, gl_PointCoord);
          gl_FragColor = vec4(vColor, tex.a * vAlpha);
        }
      `,
    })
  );
  const skyStars = new THREE.Points(skyStarGeo, skyStarMat);
  scene.add(skyStars);

  // Subtle Winter Constellations (3 faint geometric clusters in the upper sky)
  const constVerts: number[] = [];
  const constNodes: number[] = [];
  const addConstellation = (pts: [number, number, number][], edges: [number, number][]) => {
    pts.forEach(([x, y, z]) => constNodes.push(x, y, z));
    edges.forEach(([a, b]) => {
      constVerts.push(...pts[a], ...pts[b]);
    });
  };
  // Upper-center crown cluster
  addConstellation(
    [
      [-1.8, 12.6, -36],
      [0.4, 14.0, -37],
      [2.8, 13.2, -36],
      [1.8, 10.8, -35],
      [-0.6, 10.2, -35],
    ],
    [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 0],
    ]
  );
  // Right winter swan / cross cluster
  addConstellation(
    [
      [11.2, 10.2, -34],
      [13.4, 12.6, -35],
      [15.6, 11.4, -34],
      [13.6, 8.8, -34],
      [11.8, 13.0, -35],
    ],
    [
      [0, 1],
      [1, 2],
      [1, 3],
      [1, 4],
    ]
  );
  // Left sleigh-dipper cluster
  addConstellation(
    [
      [-16.2, 9.5, -34],
      [-14.2, 10.4, -35],
      [-12.6, 9.2, -35],
      [-11.2, 10.8, -34],
    ],
    [
      [0, 1],
      [1, 2],
      [2, 3],
    ]
  );
  const constLineGeo = track(new THREE.BufferGeometry());
  constLineGeo.setAttribute('position', new THREE.Float32BufferAttribute(constVerts, 3));
  const constLineMat = track(
    new THREE.LineBasicMaterial({
      color: 0xe8d49c,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      fog: false,
    })
  );
  scene.add(new THREE.LineSegments(constLineGeo, constLineMat));

  const constNodeGeo = track(new THREE.BufferGeometry());
  constNodeGeo.setAttribute('position', new THREE.Float32BufferAttribute(constNodes, 3));
  const constNodeMat = track(
    new THREE.PointsMaterial({
      map: starTex,
      color: 0xfff0c4,
      size: 0.9,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    })
  );
  scene.add(new THREE.Points(constNodeGeo, constNodeMat));

  // Faint Enchanted Emerald-and-Gold Aurora Ribbon
  const auroraGeo = track(new THREE.PlaneGeometry(54, 10.5, 48, 8));
  const aPos = auroraGeo.attributes.position;
  for (let i = 0; i < aPos.count; i++) {
    const x = aPos.getX(i);
    const y = aPos.getY(i);
    const curveZ = -Math.cos((x / 28) * Math.PI * 0.5) * 8;
    const waveY = Math.sin(x * 0.16) * 1.4;
    aPos.setXYZ(i, x, y + waveY, curveZ);
  }
  auroraGeo.computeVertexNormals();

  const auroraMat = track(
    new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
      uniforms: {
        uTime: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        uniform float uTime;
        void main() {
          vUv = uv;
          vec3 p = position;
          p.z += sin(p.x * 0.18 + uTime * 0.25) * 1.25;
          p.y += cos(p.x * 0.12 - uTime * 0.18) * 0.55;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        uniform float uTime;
        void main() {
          float fadeX = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x);
          float fadeY = smoothstep(0.0, 0.32, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
          float curtain =
            0.55 + 0.45 * sin(vUv.x * 16.0 + uTime * 0.38 + sin(vUv.x * 6.0 - uTime * 0.2));
          float shimmer = 0.65 + 0.35 * sin(vUv.x * 34.0 - uTime * 0.55);
          vec3 emerald = vec3(0.14, 0.68, 0.48);
          vec3 gold = vec3(0.76, 0.66, 0.30);
          vec3 col = mix(emerald, gold, smoothstep(0.32, 0.85, vUv.y) * 0.48);
          float alpha = fadeX * fadeY * curtain * shimmer * 0.145;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    })
  );
  const auroraMesh = new THREE.Mesh(auroraGeo, auroraMat);
  auroraMesh.position.set(1.5, 9.2, -25.5);
  auroraMesh.rotation.x = 0.24;
  scene.add(auroraMesh);

  // Occasional Shooting Star
  const shootGeo = track(new THREE.BufferGeometry());
  const shootPositions = new Float32Array(6);
  shootGeo.setAttribute('position', new THREE.BufferAttribute(shootPositions, 3));
  const shootMat = track(
    new THREE.LineBasicMaterial({
      color: 0xfff3cb,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    })
  );
  const shootLine = new THREE.Line(shootGeo, shootMat);
  shootLine.frustumCulled = false;
  scene.add(shootLine);

  const shootHeadMat = track(
    new THREE.SpriteMaterial({
      map: starTex,
      color: 0xfff7dc,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    })
  );
  const shootHead = new THREE.Sprite(shootHeadMat);
  shootHead.scale.setScalar(1.4);
  scene.add(shootHead);

  let shootTimer = 6.5;
  let shootProgress = -1;
  const shootStart = new THREE.Vector3();
  const shootVel = new THREE.Vector3();

  // =========================================================================
  // 2. SNOW-DUSTED NIGHT ESTATE TERRACE & CONTACT SHADOW
  // =========================================================================
  const groundGeo = track(new THREE.CircleGeometry(38, 72));
  groundGeo.rotateX(-Math.PI / 2);
  // Gently sculpt soft elevation rise behind z < -6 so the village sits naturally on a snowy slope
  const gPos = groundGeo.attributes.position;
  for (let i = 0; i < gPos.count; i++) {
    const x = gPos.getX(i);
    const z = gPos.getZ(i);
    if (z < -6.2) {
      const slope = Math.min(1.65, (-6.2 - z) * 0.14);
      const undulation = Math.sin(x * 0.22) * 0.16 + Math.cos(z * 0.18 + x * 0.12) * 0.1;
      gPos.setY(i, slope + undulation * Math.min(1, (-6.2 - z) / 5));
    }
  }
  groundGeo.computeVertexNormals();

  const groundMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x0d2d23,
      roughness: 0.88,
      metalness: 0.08,
    })
  );
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.position.y = -1.42;
  ground.receiveShadow = true;
  scene.add(ground);

  // Delicate glistening snow frost patches near the estate clearing (keeps center warm emerald-gold)
  const frostMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x163d31,
      roughness: 0.82,
      metalness: 0.12,
    })
  );
  const driftCoords: Array<[number, number, number, number]> = [
    [-3.6, -1.41, 0.2, 2.2],
    [3.8, -1.41, 0.4, 2.0],
    [-2.4, -1.41, -3.2, 2.8],
    [2.7, -1.41, -2.9, 2.9],
  ];
  driftCoords.forEach(([x, y, z, r]) => {
    const m = new THREE.Mesh(track(new THREE.SphereGeometry(r, 18, 8, 0, Math.PI * 2, 0, Math.PI * 0.45)), frostMat);
    m.scale.set(1.2, 0.06, 0.9);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    scene.add(m);
  });

  // Subtle golden pool light reflection beneath floating present
  const floorPoolGeo = track(new THREE.PlaneGeometry(6.8, 6.8));
  floorPoolGeo.rotateX(-Math.PI / 2);
  const floorPoolMat = track(
    new THREE.MeshBasicMaterial({
      map: glowTex,
      color: 0xc99c43,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const floorPool = new THREE.Mesh(floorPoolGeo, floorPoolMat);
  floorPool.position.y = -1.405;
  scene.add(floorPool);

  // Soft contact shadow directly under the floating present
  const shadowTex = track(createContactShadowTexture());
  const contactShadowGeo = track(new THREE.PlaneGeometry(4.2, 4.2));
  contactShadowGeo.rotateX(-Math.PI / 2);
  const contactShadowMat = track(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    })
  );
  const contactShadow = new THREE.Mesh(contactShadowGeo, contactShadowMat);
  contactShadow.position.y = -1.39;
  scene.add(contactShadow);

  // =========================================================================
  // 3. RICHER MULTI-LAYERED ENCHANTED FOREST (varied heights, shapes & sway)
  // =========================================================================
  const treeCount = 38;
  const tier1Geo = track(new THREE.ConeGeometry(1.48, 2.75, 9));
  const tier2Geo = track(new THREE.ConeGeometry(1.14, 2.42, 9));
  const tier3Geo = track(new THREE.ConeGeometry(0.76, 2.02, 9));
  const snowCapGeo = track(new THREE.ConeGeometry(0.55, 0.85, 8));
  const trunkGeo = track(new THREE.CylinderGeometry(0.17, 0.26, 1.4, 6));

  const pineMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.9,
      metalness: 0.04,
    })
  );
  const snowCapMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xbfd4cd,
      roughness: 0.86,
      metalness: 0.02,
    })
  );
  const trunkMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x0b1610,
      roughness: 0.96,
      metalness: 0.0,
    })
  );

  const tier1Inst = new THREE.InstancedMesh(tier1Geo, pineMat, treeCount);
  const tier2Inst = new THREE.InstancedMesh(tier2Geo, pineMat, treeCount);
  const tier3Inst = new THREE.InstancedMesh(tier3Geo, pineMat, treeCount);
  const capInst = new THREE.InstancedMesh(snowCapGeo, snowCapMat, treeCount);
  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);

  interface TreeTransform {
    tx: number;
    ty: number;
    tz: number;
    sx: number;
    sy: number;
    rotY: number;
    phase: number;
  }
  const treeData: TreeTransform[] = [];
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const fairyPositions: number[] = [];
  const ornPositions: number[] = [];
  const ornColors: number[] = [];
  const ornPalette = [new THREE.Color(0xe6c15f), new THREE.Color(0xa6192c)];

  for (let i = 0; i < treeCount; i++) {
    let tx: number;
    let tz: number;
    let sx: number;
    let sy: number;

    if (i < 6) {
      // Framing mid-ground flank pines on left & right edges for rich layered depth
      const side = i % 2 === 0 ? -1 : 1;
      const tierIdx = Math.floor(i / 2);
      tx = side * (5.2 + tierIdx * 2.15 + Math.random() * 0.9);
      tz = -4.2 - tierIdx * 2.1 - Math.random() * 1.1;
      sx = 0.72 + Math.random() * 0.25;
      sy = 0.85 + Math.random() * 0.45;
    } else {
      const idx = i - 6;
      const frac = idx / (treeCount - 7);
      const angle = THREE.MathUtils.lerp(-Math.PI * 0.49, Math.PI * 0.49, frac) + (Math.random() - 0.5) * 0.09;
      const dist = 11.2 + Math.random() * 13.5;
      const x = Math.sin(angle) * dist;
      tz = -Math.cos(angle) * dist - 2.2;
      // Gently part trees directly behind dead-center so gift & village peek through
      const xOffset = Math.abs(x) < 2.6 ? (x >= 0 ? 2.8 : -2.8) : 0;
      tx = x + xOffset;
      const slender = Math.random() > 0.45;
      sx = (slender ? 0.62 : 0.85) + Math.random() * 0.45;
      sy = (slender ? 1.02 : 0.78) + Math.random() * 0.72;
    }

    const groundSlope = tz < -6.2 ? Math.min(1.5, (-6.2 - tz) * 0.14) : 0;
    const ty = -1.42 + groundSlope - 0.05;
    const rotY = Math.random() * Math.PI * 2;
    const phase = Math.random() * Math.PI * 2;

    treeData.push({ tx, ty, tz, sx, sy, rotY, phase });

    // Rich dark emerald-pine tint variation (deeper in far distance, brighter near flanks)
    const distFade = THREE.MathUtils.clamp((-tz - 4) / 22, 0, 1);
    const hue = 0.43 + (Math.random() - 0.5) * 0.035;
    const sat = 0.46 + Math.random() * 0.14;
    const light = THREE.MathUtils.lerp(0.13, 0.075, distFade) + Math.random() * 0.04;
    color.setHSL(hue, sat, light);
    tier1Inst.setColorAt(i, color);
    tier2Inst.setColorAt(i, color.clone().multiplyScalar(1.09));
    tier3Inst.setColorAt(i, color.clone().multiplyScalar(1.18));

    // Delicate golden tree lights on selected trees
    if (i % 3 === 0 || i < 4) {
      const bulbs = i < 4 ? 6 : 4;
      for (let b = 0; b < bulbs; b++) {
        const ba = Math.random() * Math.PI * 1.4 - Math.PI * 0.7;
        const bh = 1.6 + Math.random() * 3.1;
        const br = THREE.MathUtils.lerp(1.26, 0.34, (bh - 1.6) / 3.1) * sx;
        fairyPositions.push(tx + Math.sin(ba) * br, ty + bh * sy, tz + Math.cos(ba) * br);
      }
    }

    // Subtle ornaments on closer flank trees for cohesive storybook charm
    if (i < 6) {
      for (let o = 0; o < 5; o++) {
        const oa = -0.8 + o * 0.4 + Math.random() * 0.15;
        const oh = 1.5 + (o % 3) * 1.05;
        const or = THREE.MathUtils.lerp(1.3, 0.48, (oh - 1.5) / 2.6) * sx;
        ornPositions.push(tx + Math.sin(oa) * or, ty + oh * sy, tz + Math.cos(oa) * or);
        const oc = ornPalette[(i + o) % ornPalette.length];
        ornColors.push(oc.r, oc.g, oc.b);
      }
    }
  }

  // Initial matrix write
  const updateTreeInstances = (time: number) => {
    for (let i = 0; i < treeCount; i++) {
      const t = treeData[i];
      const sway = Math.sin(time * 0.55 + t.phase) * 0.022;
      const swayX = Math.cos(time * 0.4 + t.phase * 1.3) * 0.012;

      dummy.position.set(t.tx, t.ty + 0.65 * t.sy, t.tz);
      dummy.rotation.set(0, t.rotY, 0);
      dummy.scale.set(t.sx, t.sy, t.sx);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.tx, t.ty + 2.15 * t.sy, t.tz);
      dummy.rotation.set(swayX * 0.5, t.rotY, sway * 0.5);
      dummy.scale.set(t.sx, t.sy, t.sx);
      dummy.updateMatrix();
      tier1Inst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.tx + sway * 0.12, t.ty + 3.6 * t.sy, t.tz);
      dummy.rotation.set(swayX * 0.85, t.rotY, sway * 0.85);
      dummy.scale.set(t.sx, t.sy, t.sx);
      dummy.updateMatrix();
      tier2Inst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.tx + sway * 0.25, t.ty + 4.85 * t.sy, t.tz);
      dummy.rotation.set(swayX * 1.2, t.rotY, sway * 1.2);
      dummy.scale.set(t.sx, t.sy, t.sx);
      dummy.updateMatrix();
      tier3Inst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.tx + sway * 0.34, t.ty + 5.52 * t.sy, t.tz);
      dummy.rotation.set(swayX * 1.3, t.rotY, sway * 1.3);
      dummy.scale.set(t.sx * 0.82, t.sy * 0.72, t.sx * 0.82);
      dummy.updateMatrix();
      capInst.setMatrixAt(i, dummy.matrix);
    }
    tier1Inst.instanceMatrix.needsUpdate = true;
    tier2Inst.instanceMatrix.needsUpdate = true;
    tier3Inst.instanceMatrix.needsUpdate = true;
    capInst.instanceMatrix.needsUpdate = true;
    trunkInst.instanceMatrix.needsUpdate = true;
  };
  updateTreeInstances(0);

  [tier1Inst, tier2Inst, tier3Inst, capInst, trunkInst].forEach((inst) => {
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    scene.add(inst);
  });

  // Distant golden tree twinkle lights
  const fairyGeo = track(new THREE.BufferGeometry());
  fairyGeo.setAttribute('position', new THREE.Float32BufferAttribute(fairyPositions, 3));
  const fairyMat = track(
    new THREE.PointsMaterial({
      map: glowTex,
      color: 0xf4cf76,
      size: 0.46,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const fairyPoints = new THREE.Points(fairyGeo, fairyMat);
  scene.add(fairyPoints);

  // Subtle ruby & gold glints on closer flank pines
  if (ornPositions.length > 0) {
    const flankOrnGeo = track(new THREE.BufferGeometry());
    flankOrnGeo.setAttribute('position', new THREE.Float32BufferAttribute(ornPositions, 3));
    flankOrnGeo.setAttribute('color', new THREE.Float32BufferAttribute(ornColors, 3));
    const flankOrnMat = track(
      new THREE.PointsMaterial({
        map: glowTex,
        vertexColors: true,
        size: 0.28,
        transparent: true,
        opacity: 0.82,
        depthWrite: false,
      })
    );
    scene.add(new THREE.Points(flankOrnGeo, flankOrnMat));
  }

  // =========================================================================
  // 4. DISTANT GOLDEN BOKEH ORBS
  // =========================================================================
  const bokehCount = isMobile ? 24 : 40;
  const bokehPos = new Float32Array(bokehCount * 3);
  const bokehBaseY = new Float32Array(bokehCount);
  const bokehPhase = new Float32Array(bokehCount);
  for (let i = 0; i < bokehCount; i++) {
    const x = (Math.random() - 0.5) * 26;
    const y = -0.2 + Math.random() * 9.5;
    const z = -6.5 - Math.random() * 14;
    bokehPos[i * 3] = x;
    bokehPos[i * 3 + 1] = y;
    bokehPos[i * 3 + 2] = z;
    bokehBaseY[i] = y;
    bokehPhase[i] = Math.random() * Math.PI * 2;
  }
  const bokehGeo = track(new THREE.BufferGeometry());
  bokehGeo.setAttribute('position', new THREE.BufferAttribute(bokehPos, 3));
  const bokehMat = track(
    new THREE.PointsMaterial({
      map: glowTex,
      color: 0xecc265,
      size: 0.85,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const bokehPoints = new THREE.Points(bokehGeo, bokehMat);
  scene.add(bokehPoints);

  // =========================================================================
  // 5. MULTI-DEPTH GENTLE SNOWFALL (3 parallax depth strata)
  // =========================================================================
  const snowCount = isMobile ? 180 : 340;
  const snowPos = new Float32Array(snowCount * 3);
  const snowSpeed = new Float32Array(snowCount);
  const snowDrift = new Float32Array(snowCount);
  const snowPhase = new Float32Array(snowCount);
  for (let i = 0; i < snowCount; i++) {
    const stratum = i % 3; // 0 far, 1 mid, 2 near
    const spreadX = stratum === 0 ? 30 : stratum === 1 ? 19 : 11;
    const z =
      stratum === 0 ? -9 - Math.random() * 12 : stratum === 1 ? -4 - Math.random() * 6 : 1 + Math.random() * 5;
    snowPos[i * 3] = (Math.random() - 0.5) * spreadX;
    snowPos[i * 3 + 1] = -2 + Math.random() * 14;
    snowPos[i * 3 + 2] = z;
    snowSpeed[i] =
      stratum === 0 ? 0.36 + Math.random() * 0.25 : stratum === 1 ? 0.56 + Math.random() * 0.34 : 0.8 + Math.random() * 0.42;
    snowDrift[i] = 0.26 + Math.random() * 0.44;
    snowPhase[i] = Math.random() * Math.PI * 2;
  }
  const snowGeo = track(new THREE.BufferGeometry());
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowMat = track(
    new THREE.PointsMaterial({
      map: snowTex,
      color: 0xf4f7f3,
      size: 0.145,
      transparent: true,
      opacity: 0.64,
      depthWrite: false,
    })
  );
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  scene.add(snowPoints);

  // =========================================================================
  // 6. AMBIENT FLOATING GOLD DUST AROUND THE PRESENT
  // =========================================================================
  const orbitCount = isMobile ? 42 : 76;
  const orbitPos = new Float32Array(orbitCount * 3);
  const orbitAngle = new Float32Array(orbitCount);
  const orbitRadius = new Float32Array(orbitCount);
  const orbitHeight = new Float32Array(orbitCount);
  const orbitSpeed = new Float32Array(orbitCount);

  for (let i = 0; i < orbitCount; i++) {
    orbitAngle[i] = Math.random() * Math.PI * 2;
    orbitRadius[i] = 1.65 + Math.random() * 2.25;
    orbitHeight[i] = -1.0 + Math.random() * 3.4;
    orbitSpeed[i] = (0.18 + Math.random() * 0.28) * (Math.random() > 0.25 ? 1 : -1);
    orbitPos[i * 3] = Math.cos(orbitAngle[i]) * orbitRadius[i];
    orbitPos[i * 3 + 1] = orbitHeight[i];
    orbitPos[i * 3 + 2] = Math.sin(orbitAngle[i]) * orbitRadius[i];
  }
  const orbitGeo = track(new THREE.BufferGeometry());
  orbitGeo.setAttribute('position', new THREE.BufferAttribute(orbitPos, 3));
  const orbitMat = track(
    new THREE.PointsMaterial({
      map: starTex,
      color: 0xf6d87e,
      size: 0.24,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const orbitPoints = new THREE.Points(orbitGeo, orbitMat);
  scene.add(orbitPoints);

  // =========================================================================
  // 7. CELEBRATORY BURST FOUNTAIN (From inside hollow box on reveal!)
  // =========================================================================
  const burstCount = isMobile ? 130 : 210;
  const burstPos = new Float32Array(burstCount * 3);
  const burstData: BurstParticle[] = [];
  for (let i = 0; i < burstCount; i++) {
    burstPos[i * 3] = 0;
    burstPos[i * 3 + 1] = -99;
    burstPos[i * 3 + 2] = 0;
    burstData.push({ vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1, spin: 0 });
  }
  const burstGeo = track(new THREE.BufferGeometry());
  burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPos, 3));
  const burstMat = track(
    new THREE.PointsMaterial({
      map: starTex,
      color: 0xffe494,
      size: 0.34,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const burstPoints = new THREE.Points(burstGeo, burstMat);
  burstPoints.frustumCulled = false;
  scene.add(burstPoints);

  const triggerBurst = () => {
    const posAttr = burstGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < burstCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const spread = 0.65 + Math.random() * 2.4;
      const upward = 2.6 + Math.random() * 3.8;
      burstPos[i * 3] = (Math.random() - 0.5) * 1.1;
      burstPos[i * 3 + 1] = 0.5 + Math.random() * 0.35;
      burstPos[i * 3 + 2] = (Math.random() - 0.5) * 1.1;

      burstData[i].vx = Math.cos(theta) * spread;
      burstData[i].vy = upward;
      burstData[i].vz = Math.sin(theta) * spread;
      burstData[i].maxLife = 1.6 + Math.random() * 1.8;
      burstData[i].life = burstData[i].maxLife;
      burstData[i].spin = (Math.random() - 0.5) * 2.2;
    }
    posAttr.needsUpdate = true;
  };

  // =========================================================================
  // 8. FESTIVE CONFETTI / SNOWFLAKE BURST (Gold, Ruby, Emerald & Ivory!)
  // =========================================================================
  const confettiCount = isMobile ? 80 : 140;
  const confettiPos = new Float32Array(confettiCount * 3);
  const confettiColors = new Float32Array(confettiCount * 3);
  const confettiPalette = [
    new THREE.Color(0xf2cf72),
    new THREE.Color(0xb82235),
    new THREE.Color(0x1f8e64),
    new THREE.Color(0xfaf2e0),
  ];
  const confettiData: BurstParticle[] = [];
  for (let i = 0; i < confettiCount; i++) {
    confettiPos[i * 3] = 0;
    confettiPos[i * 3 + 1] = -99;
    confettiPos[i * 3 + 2] = 0;
    const c = confettiPalette[i % confettiPalette.length];
    confettiColors[i * 3] = c.r;
    confettiColors[i * 3 + 1] = c.g;
    confettiColors[i * 3 + 2] = c.b;
    confettiData.push({ vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1, spin: 0 });
  }
  const confettiGeo = track(new THREE.BufferGeometry());
  confettiGeo.setAttribute('position', new THREE.BufferAttribute(confettiPos, 3));
  confettiGeo.setAttribute('color', new THREE.BufferAttribute(confettiColors, 3));
  const confettiMat = track(
    new THREE.PointsMaterial({
      map: snowTex,
      vertexColors: true,
      size: 0.22,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    })
  );
  const confettiPoints = new THREE.Points(confettiGeo, confettiMat);
  confettiPoints.frustumCulled = false;
  scene.add(confettiPoints);

  const triggerConfetti = () => {
    const posAttr = confettiGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < confettiCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const spread = 0.9 + Math.random() * 2.8;
      const upward = 3.1 + Math.random() * 3.8;
      confettiPos[i * 3] = (Math.random() - 0.5) * 0.95;
      confettiPos[i * 3 + 1] = 0.65 + Math.random() * 0.35;
      confettiPos[i * 3 + 2] = (Math.random() - 0.5) * 0.95;
      confettiData[i].vx = Math.cos(theta) * spread;
      confettiData[i].vy = upward;
      confettiData[i].vz = Math.sin(theta) * spread;
      confettiData[i].maxLife = 2.4 + Math.random() * 1.9;
      confettiData[i].life = confettiData[i].maxLife;
      confettiData[i].spin = (Math.random() - 0.5) * 3.0;
    }
    posAttr.needsUpdate = true;
  };

  const triggerStarShower = () => {
    const posAttr = burstGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < burstCount; i++) {
      burstPos[i * 3] = -3.8 + Math.random() * 7.6;
      burstPos[i * 3 + 1] = 2.6 + Math.random() * 2.4;
      burstPos[i * 3 + 2] = -4.2 + Math.random() * 3.0;
      burstData[i].vx = 0.8 + Math.random() * 1.6;
      burstData[i].vy = -(0.6 + Math.random() * 1.1);
      burstData[i].vz = (Math.random() - 0.5) * 0.9;
      burstData[i].maxLife = 2.2 + Math.random() * 1.6;
      burstData[i].life = burstData[i].maxLife;
      burstData[i].spin = 0.5;
    }
    posAttr.needsUpdate = true;
  };

  let lastTreeSwayUpdate = 0;

  const update = (time: number, dt: number, excitement: number, glowBoost: number) => {
    // Magical sky animations
    moonMat.uniforms.uTime.value = time;
    moonHaloMat.opacity = 0.32 + Math.sin(time * 0.55) * 0.04;
    skyStarUniforms.uTime.value = time;
    auroraMat.uniforms.uTime.value = time;
    constLineMat.opacity = 0.16 + Math.sin(time * 0.4) * 0.05;

    // Occasional shooting star streaking softly across the winter sky
    if (shootProgress < 0) {
      shootTimer -= dt;
      if (shootTimer <= 0) {
        shootProgress = 0;
        shootTimer = 9 + Math.random() * 8;
        const fromLeft = Math.random() > 0.35;
        shootStart.set(fromLeft ? -16 + Math.random() * 8 : 16 - Math.random() * 8, 10 + Math.random() * 5, -31);
        shootVel.set(fromLeft ? 15 : -15, -(4.2 + Math.random() * 2.2), 0);
      }
      shootMat.opacity = 0;
      shootHeadMat.opacity = 0;
    } else {
      shootProgress += dt * 0.95;
      if (shootProgress >= 1) {
        shootProgress = -1;
        shootMat.opacity = 0;
        shootHeadMat.opacity = 0;
      } else {
        const head = shootStart.clone().addScaledVector(shootVel, shootProgress);
        const tail = shootStart.clone().addScaledVector(shootVel, Math.max(0, shootProgress - 0.16));
        const sp = shootGeo.attributes.position as THREE.BufferAttribute;
        sp.setXYZ(0, tail.x, tail.y, tail.z);
        sp.setXYZ(1, head.x, head.y, head.z);
        sp.needsUpdate = true;
        shootHead.position.copy(head);
        const envFade = Math.sin(shootProgress * Math.PI);
        shootMat.opacity = envFade * 0.85;
        shootHeadMat.opacity = envFade * 0.95;
      }
    }

    // Gentle breeze sway across forest trees (~20Hz cadence is silky & super cheap)
    if (time - lastTreeSwayUpdate > 0.05) {
      lastTreeSwayUpdate = time;
      updateTreeInstances(time);
    }

    // Snowfall drift
    const sAttr = snowGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < snowCount; i++) {
      let x = snowPos[i * 3];
      let y = snowPos[i * 3 + 1];
      y -= snowSpeed[i] * dt;
      x += Math.sin(time * 0.6 + snowPhase[i]) * snowDrift[i] * dt;
      if (y < -1.6) {
        y = 11.5;
      }
      snowPos[i * 3] = x;
      snowPos[i * 3 + 1] = y;
    }
    sAttr.needsUpdate = true;

    // Gentle bokeh drift
    const bAttr = bokehGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < bokehCount; i++) {
      bokehPos[i * 3 + 1] = bokehBaseY[i] + Math.sin(time * 0.32 + bokehPhase[i]) * 0.45;
    }
    bAttr.needsUpdate = true;
    bokehMat.opacity = 0.28 + Math.sin(time * 0.7) * 0.05 + glowBoost * 0.14;
    fairyMat.opacity = 0.68 + Math.sin(time * 1.9) * 0.16;

    // Orbiting gold dust around the present
    const oAttr = orbitGeo.attributes.position as THREE.BufferAttribute;
    const speedMult = 1 + excitement * 3.8 + glowBoost * 1.1;
    const radiusScale = 1 - excitement * 0.18 + glowBoost * 0.22;
    for (let i = 0; i < orbitCount; i++) {
      orbitAngle[i] += orbitSpeed[i] * speedMult * dt;
      const r = orbitRadius[i] * radiusScale;
      const yBase = orbitHeight[i] + Math.sin(time * 1.1 + i) * 0.22;
      orbitPos[i * 3] = Math.cos(orbitAngle[i]) * r;
      orbitPos[i * 3 + 1] = yBase + excitement * 0.35;
      orbitPos[i * 3 + 2] = Math.sin(orbitAngle[i]) * r;
    }
    oAttr.needsUpdate = true;
    orbitMat.size = 0.22 + excitement * 0.08 + glowBoost * 0.06;
    orbitMat.opacity = 0.66 + excitement * 0.28 + glowBoost * 0.15;

    // Celebratory sparkle fountain physics
    const fAttr = burstGeo.attributes.position as THREE.BufferAttribute;
    let activeCount = 0;
    for (let i = 0; i < burstCount; i++) {
      const p = burstData[i];
      if (p.life > 0) {
        activeCount++;
        p.life -= dt;
        p.vx *= 1 - 1.35 * dt;
        p.vz *= 1 - 1.35 * dt;
        p.vy -= 1.85 * dt;

        burstPos[i * 3] += (p.vx + Math.sin(time * 2.4 + i) * 0.25) * dt;
        burstPos[i * 3 + 1] += p.vy * dt;
        burstPos[i * 3 + 2] += (p.vz + Math.cos(time * 2.1 + i) * 0.25) * dt;
      } else {
        burstPos[i * 3 + 1] = -99;
      }
    }
    if (activeCount > 0) {
      fAttr.needsUpdate = true;
      burstMat.opacity = 0.92;
    } else {
      burstMat.opacity = 0;
    }

    // Festive confetti fluttering physics
    const cAttr = confettiGeo.attributes.position as THREE.BufferAttribute;
    let activeConfetti = 0;
    for (let i = 0; i < confettiCount; i++) {
      const p = confettiData[i];
      if (p.life > 0) {
        activeConfetti++;
        p.life -= dt;
        p.vx *= 1 - 1.5 * dt;
        p.vz *= 1 - 1.5 * dt;
        p.vy = Math.max(-1.1, p.vy - 2.35 * dt);

        confettiPos[i * 3] += (p.vx + Math.sin(time * 3.1 + i) * 0.52) * dt;
        confettiPos[i * 3 + 1] += p.vy * dt;
        confettiPos[i * 3 + 2] += (p.vz + Math.cos(time * 2.7 + i) * 0.48) * dt;
      } else {
        confettiPos[i * 3 + 1] = -99;
      }
    }
    if (activeConfetti > 0) {
      cAttr.needsUpdate = true;
      confettiMat.opacity = 0.92;
    } else {
      confettiMat.opacity = 0;
    }

    floorPoolMat.opacity = 0.14 + glowBoost * 0.26 + Math.sin(time * 1.4) * 0.02;
  };

  return {
    update,
    triggerBurst,
    triggerConfetti,
    triggerStarShower,
    contactShadowMat,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
