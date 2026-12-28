import * as THREE from 'three';
import { createContactShadowTexture, createSoftGlowTexture } from './textures';

export interface ChristmasTreeRig {
  group: THREE.Group;
  ornamentHitbox: THREE.Object3D;
  triggerOrnamentGlow: () => void;
  update: (time: number, glowBoost: number) => void;
  setLayout: (aspect: number) => void;
  dispose: () => void;
}

// Creates a lush scalloped evergreen bough tier with softly drooping branch tips
// and subtle snow-dusted vertex colors along upper ridges.
function createScallopedBoughTier(
  radiusBottom: number,
  height: number,
  lobes: number,
  snowAmount: number,
  seed: number
): THREE.BufferGeometry {
  const radialSegs = Math.max(36, lobes * 6);
  const heightSegs = 6;
  const geo = new THREE.ConeGeometry(radiusBottom, height, radialSegs, heightSegs, false);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const color = new THREE.Color();

  const deepPine = new THREE.Color(0x093525);
  const richSpruce = new THREE.Color(0x0f4d36);
  const tipEmerald = new THREE.Color(0x186145);
  const frostSnow = new THREE.Color(0xc8dad2);

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const r = Math.hypot(x, z);
    const normH = (y + height * 0.5) / height; // 0 bottom -> 1 apex
    const angle = Math.atan2(z, x);

    let waveFactor = 0;
    if (r > 0.01) {
      // Sculpt natural drooping evergreen bough scallops around circumference
      const mainWave = Math.sin(angle * lobes + seed);
      const subWave = Math.sin(angle * (lobes * 2 - 1) - seed * 1.4) * 0.35;
      waveFactor = mainWave * 0.65 + subWave;

      const bottomWeight = Math.pow(1 - normH, 1.35);
      const radialFlare = 1 + waveFactor * 0.16 * bottomWeight;
      // Gentle outward droop near bottom rim
      const flareBell = 1 + bottomWeight * 0.09;
      x *= radialFlare * flareBell;
      z *= radialFlare * flareBell;
      y -= (0.08 + Math.max(0, waveFactor) * 0.12) * bottomWeight * height;

      pos.setXYZ(i, x, y, z);
    }

    // Subtle shading from deep inner pine to frosted snow-dusted outer branch tips
    color.copy(deepPine).lerp(richSpruce, normH * 0.65 + 0.25);
    const tipStrength = Math.max(0, waveFactor) * (1 - normH * 0.5);
    color.lerp(tipEmerald, tipStrength * 0.65);

    const snowMask =
      snowAmount *
      Math.max(0, 1 - Math.abs(normH - 0.16) * 3.1) *
      Math.max(0, waveFactor * 0.75 + 0.32);
    color.lerp(frostSnow, Math.min(0.62, snowMask));

    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

// Sculpted beveled 8-point heirloom Christmas star topper
function createStarTopperGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const points = 8;
  for (let i = 0; i < points * 2; i++) {
    const isOuter = i % 2 === 0;
    const isPrimary = i % 4 === 0;
    const r = isOuter ? (isPrimary ? 0.36 : 0.22) : 0.095;
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.028,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

export function createChristmasTree(isMobile: boolean): ChristmasTreeRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const group = new THREE.Group();
  // Grounded flush at estate terrace y = -1.42
  group.position.set(2.85, -1.42, -2.25);

  // Soft contact shadow disc directly beneath the planter
  const shadowTex = track(createContactShadowTexture());
  const shadowGeo = track(new THREE.PlaneGeometry(3.2, 3.2));
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = track(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    })
  );
  const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
  shadowDisc.position.y = 0.015;
  group.add(shadowDisc);

  // Materials
  const goldMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xe4be64,
      roughness: 0.22,
      metalness: 0.94,
      clearcoat: 0.72,
      anisotropy: 0.65,
    })
  );

  const woodMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b2616,
      roughness: 0.92,
      metalness: 0.02,
    })
  );

  const planterMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x0b2d22,
      roughness: 0.52,
      metalness: 0.14,
      clearcoat: 0.35,
    })
  );

  const snowCapMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xdce6e1,
      roughness: 0.88,
      metalness: 0.02,
    })
  );

  const foliageMat = track(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.86,
      metalness: 0.03,
      flatShading: false,
    })
  );

  // 1. Turned Heirloom Planter Base with Gold Trim Bands
  const planterPoints = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.46, 0.0),
    new THREE.Vector2(0.48, 0.08),
    new THREE.Vector2(0.56, 0.42),
    new THREE.Vector2(0.64, 0.54),
    new THREE.Vector2(0.58, 0.58),
    new THREE.Vector2(0.0, 0.58),
  ];
  const planterGeo = track(new THREE.LatheGeometry(planterPoints, 20));
  const planterMesh = new THREE.Mesh(planterGeo, planterMat);
  planterMesh.castShadow = true;
  planterMesh.receiveShadow = true;
  group.add(planterMesh);

  // Upper & lower antique gold planter bands
  const topBand = new THREE.Mesh(track(new THREE.TorusGeometry(0.61, 0.026, 10, 32)), goldMat);
  topBand.rotation.x = Math.PI / 2;
  topBand.position.y = 0.54;
  group.add(topBand);

  const botBand = new THREE.Mesh(track(new THREE.TorusGeometry(0.47, 0.022, 10, 32)), goldMat);
  botBand.rotation.x = Math.PI / 2;
  botBand.position.y = 0.08;
  group.add(botBand);

  // Snow mound tucked inside planter rim
  const snowMoundGeo = track(new THREE.SphereGeometry(0.54, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.45));
  snowMoundGeo.scale(1, 0.28, 1);
  const snowMound = new THREE.Mesh(snowMoundGeo, snowCapMat);
  snowMound.position.y = 0.53;
  group.add(snowMound);

  // Wooden trunk
  const trunk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.2, 0.95, 10)), woodMat);
  trunk.position.y = 0.88;
  trunk.castShadow = true;
  group.add(trunk);

  // 2. Seven Layered Sculpted Evergreen Bough Tiers
  const tiers = [
    { y: 1.48, r: 1.62, h: 1.15, lobes: 11, snow: 0.65 },
    { y: 2.08, r: 1.40, h: 1.08, lobes: 10, snow: 0.58 },
    { y: 2.66, r: 1.18, h: 1.00, lobes: 9, snow: 0.54 },
    { y: 3.20, r: 0.96, h: 0.92, lobes: 9, snow: 0.48 },
    { y: 3.70, r: 0.74, h: 0.84, lobes: 8, snow: 0.44 },
    { y: 4.14, r: 0.52, h: 0.74, lobes: 7, snow: 0.38 },
    { y: 4.54, r: 0.31, h: 0.62, lobes: 6, snow: 0.32 },
  ];

  const tierMeshes: THREE.Mesh[] = [];
  tiers.forEach((t, idx) => {
    const geo = track(createScallopedBoughTier(t.r, t.h, t.lobes, t.snow, idx * 1.37));
    const mesh = new THREE.Mesh(geo, foliageMat);
    mesh.position.y = t.y;
    mesh.rotation.y = idx * 0.52;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    tierMeshes.push(mesh);
  });

  // Helper returning outer foliage surface radius at normalized height v in [0, 1]
  const treeBaseY = 1.02;
  const treeTopY = 4.72;
  const getRadiusAtY = (y: number): number => {
    const f = THREE.MathUtils.clamp((y - treeBaseY) / (treeTopY - treeBaseY), 0, 1);
    return THREE.MathUtils.lerp(1.56, 0.14, Math.pow(f, 0.94));
  };

  // 3. Spiraling Antique Gold Garland Draping Around the Tree
  const garlandPts: THREE.Vector3[] = [];
  const turns = 4.5;
  const steps = 96;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const y = THREE.MathUtils.lerp(1.18, 4.42, u);
    const angle = u * Math.PI * 2 * turns;
    // Gentle festoon drape wave between invisible branch hooks
    const sag = -Math.abs(Math.sin(u * Math.PI * 18)) * 0.095 * (1 - u * 0.5);
    const r = getRadiusAtY(y) + 0.04 + (1 - u) * 0.04;
    garlandPts.push(new THREE.Vector3(Math.cos(angle) * r, y + sag, Math.sin(angle) * r));
  }
  const garlandCurve = new THREE.CatmullRomCurve3(garlandPts);
  const garlandGeo = track(new THREE.TubeGeometry(garlandCurve, 128, 0.024, 6, false));
  const garlandMesh = new THREE.Mesh(garlandGeo, goldMat);
  group.add(garlandMesh);

  // 4. Glossy Glass Ornaments / Baubles (Gold, Ruby Red & Champagne Pearl)
  const baubleGeo = track(new THREE.SphereGeometry(0.088, 16, 14));
  const capGeo = track(new THREE.CylinderGeometry(0.024, 0.026, 0.042, 8));
  const baubleMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.16,
      metalness: 0.88,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    })
  );

  const ornamentColors = [
    new THREE.Color(0xe6c15f), // antique gold
    new THREE.Color(0xa6192c), // crimson ruby (matches red present!)
    new THREE.Color(0xf0dfb0), // warm champagne ivory
    new THREE.Color(0xce9d41), // burnished brass
  ];

  const baubleCount = isMobile ? 30 : 44;
  const baublesInst = new THREE.InstancedMesh(baubleGeo, baubleMat, baubleCount);
  const capsInst = new THREE.InstancedMesh(capGeo, goldMat, baubleCount);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < baubleCount; i++) {
    // Golden-angle distribution for harmonious organic balance on every side
    const frac = (i + 0.4) / baubleCount;
    const y = THREE.MathUtils.lerp(1.16, 4.34, Math.pow(frac, 0.86));
    const angle = i * 2.39996 + 0.4;
    const r = getRadiusAtY(y) + 0.025;
    const sc = 0.78 + ((i * 37) % 10) * 0.048;

    const bx = Math.cos(angle) * r;
    const bz = Math.sin(angle) * r;

    dummy.position.set(bx, y, bz);
    dummy.rotation.set(0, angle, 0);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    baublesInst.setMatrixAt(i, dummy.matrix);

    const c = ornamentColors[i % ornamentColors.length];
    baublesInst.setColorAt(i, c);

    dummy.position.set(bx, y + 0.085 * sc, bz);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    capsInst.setMatrixAt(i, dummy.matrix);
  }
  baublesInst.instanceMatrix.needsUpdate = true;
  if (baublesInst.instanceColor) baublesInst.instanceColor.needsUpdate = true;
  capsInst.instanceMatrix.needsUpdate = true;
  baublesInst.computeBoundingSphere();
  capsInst.computeBoundingSphere();
  group.add(baublesInst);
  group.add(capsInst);

  // 5. Twinkling Warm Golden Fairy Lights (Custom GLSL Shader Points)
  const lightCount = isMobile ? 52 : 84;
  const lightPos = new Float32Array(lightCount * 3);
  const lightPhase = new Float32Array(lightCount);
  const lightSize = new Float32Array(lightCount);

  for (let i = 0; i < lightCount; i++) {
    const u = i / lightCount;
    const y = THREE.MathUtils.lerp(1.06, 4.62, Math.pow(u, 0.9));
    const angle = i * 2.15 + Math.sin(i * 0.9) * 0.4;
    const r = getRadiusAtY(y) + 0.08;
    lightPos[i * 3] = Math.cos(angle) * r;
    lightPos[i * 3 + 1] = y;
    lightPos[i * 3 + 2] = Math.sin(angle) * r;
    lightPhase[i] = Math.random() * Math.PI * 2;
    lightSize[i] = 0.72 + Math.random() * 0.65;
  }

  const lightGeo = track(new THREE.BufferGeometry());
  lightGeo.setAttribute('position', new THREE.BufferAttribute(lightPos, 3));
  lightGeo.setAttribute('aPhase', new THREE.BufferAttribute(lightPhase, 1));
  lightGeo.setAttribute('aSize', new THREE.BufferAttribute(lightSize, 1));

  const glowTex = track(createSoftGlowTexture());
  const fairyUniforms = {
    uTime: { value: 0 },
    uMap: { value: glowTex },
    uBoost: { value: 0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
  };
  const fairyMat = track(
    new THREE.ShaderMaterial({
      uniforms: fairyUniforms,
      vertexShader: `
        attribute float aPhase;
        attribute float aSize;
        uniform float uTime;
        uniform float uBoost;
        uniform float uPixelRatio;
        varying float vAlpha;
        void main() {
          float twinkle = 0.62 + 0.38 * sin(uTime * 2.1 + aPhase);
          vAlpha = twinkle * (0.86 + uBoost * 0.25);
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = (62.0 * aSize * twinkle * uPixelRatio) / max(1.0, -mvPos.z);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        varying float vAlpha;
        void main() {
          vec4 tex = texture2D(uMap, gl_PointCoord);
          vec3 warmCol = mix(vec3(1.0, 0.78, 0.36), vec3(1.0, 0.96, 0.80), tex.a);
          gl_FragColor = vec4(warmCol, tex.a * vAlpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const fairyLights = new THREE.Points(lightGeo, fairyMat);
  group.add(fairyLights);

  // Subtle warm candle glow emanating from inside the tree onto the snow & right flank of gift
  const treeGlowLight = new THREE.PointLight(0xffcb68, 2.2, 7.5, 1.8);
  treeGlowLight.position.set(-0.35, 2.35, 0.85);
  group.add(treeGlowLight);

  // 6. Sculpted Beveled 8-Point Golden Star Topper
  const topperCollar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.085, 0.22, 12)), goldMat);
  topperCollar.position.y = 4.86;
  group.add(topperCollar);

  const starMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xf6d57a,
      emissive: new THREE.Color(0xffbe4a),
      emissiveIntensity: 0.78,
      roughness: 0.16,
      metalness: 0.92,
      clearcoat: 1.0,
    })
  );
  const starGeo = track(createStarTopperGeometry());
  const starMesh = new THREE.Mesh(starGeo, starMat);
  starMesh.position.y = 5.14;
  group.add(starMesh);

  // Soft radiant halo sprite around the star topper
  const haloMat = track(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffe49c,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const haloSprite = new THREE.Sprite(haloMat);
  haloSprite.position.set(0, 5.14, 0);
  haloSprite.scale.setScalar(1.35);
  group.add(haloSprite);

  // Special glowing front ornament (clickable Easter egg!)
  const charmMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xffd773,
      emissive: new THREE.Color(0xffb83c),
      emissiveIntensity: 0.65,
      roughness: 0.12,
      metalness: 0.94,
      clearcoat: 1.0,
    })
  );
  const charmGroup = new THREE.Group();
  charmGroup.position.set(-0.62, 2.02, 1.08);
  group.add(charmGroup);

  const charmSphere = new THREE.Mesh(track(new THREE.SphereGeometry(0.145, 20, 16)), charmMat);
  charmGroup.add(charmSphere);
  const charmCap = new THREE.Mesh(track(new THREE.CylinderGeometry(0.036, 0.04, 0.06, 10)), goldMat);
  charmCap.position.y = 0.145;
  charmGroup.add(charmCap);
  const charmHalo = new THREE.Sprite(
    track(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xffe494,
        transparent: true,
        opacity: 0.48,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
  );
  charmHalo.scale.setScalar(0.68);
  charmGroup.add(charmHalo);

  const ornamentHitbox = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.38, 10, 8)),
    track(new THREE.MeshBasicMaterial({ visible: false }))
  );
  ornamentHitbox.userData.easterEgg = 'ornament';
  charmGroup.add(ornamentHitbox);

  let ornamentRipple = 0;
  const triggerOrnamentGlow = () => {
    ornamentRipple = 1.0;
  };

  const setLayout = (aspect: number) => {
    if (aspect < 0.72) {
      // Portrait phone: nestled gracefully behind the right shoulder of the gift
      group.position.set(1.08, -1.42, -3.4);
      group.scale.setScalar(0.58);
    } else if (aspect < 1.1) {
      // Narrow tablet / square
      group.position.set(1.95, -1.42, -2.8);
      group.scale.setScalar(0.64);
    } else if (aspect < 1.5) {
      // Standard laptop / 4:3
      group.position.set(2.35, -1.42, -2.45);
      group.scale.setScalar(0.66);
    } else {
      // Wide desktop (1366x768, 1440x900, 1920x1080): full tree + glowing star topper in golden ratio
      group.position.set(2.58, -1.42, -2.35);
      group.scale.setScalar(0.68);
    }
  };

  const update = (time: number, glowBoost: number) => {
    if (ornamentRipple > 0) ornamentRipple = Math.max(0, ornamentRipple - 0.016);
    const totalBoost = glowBoost + ornamentRipple * 1.4;
    fairyUniforms.uTime.value = time;
    fairyUniforms.uBoost.value = totalBoost;

    // Gentle evergreen breeze sway (subtle enough to stay regal, alive enough to breathe)
    tierMeshes.forEach((mesh, idx) => {
      const weight = 0.25 + (idx / tierMeshes.length) * 0.95;
      mesh.rotation.z = Math.sin(time * 0.72 + idx * 0.4) * 0.011 * weight;
      mesh.rotation.x = Math.cos(time * 0.58 + idx * 0.3) * 0.007 * weight;
    });

    // Gentle living shimmer on star topper, charmed bauble & tree halo
    starMesh.rotation.y = Math.sin(time * 0.45) * 0.18;
    starMat.emissiveIntensity = 0.72 + Math.sin(time * 1.9) * 0.14 + totalBoost * 0.35;
    haloMat.opacity = 0.56 + Math.sin(time * 1.6) * 0.1 + totalBoost * 0.22;
    const haloScale = 1.28 + Math.sin(time * 1.4) * 0.08 + totalBoost * 0.28;
    haloSprite.scale.setScalar(haloScale);
    treeGlowLight.intensity = 2.0 + Math.sin(time * 1.2) * 0.22 + totalBoost * 0.9;

    charmMat.emissiveIntensity = 0.55 + Math.sin(time * 2.5) * 0.2 + ornamentRipple * 1.6;
    charmHalo.scale.setScalar(0.62 + Math.sin(time * 2.5) * 0.1 + ornamentRipple * 0.85);
    charmGroup.rotation.z = Math.sin(time * 1.5) * 0.05 + Math.sin(ornamentRipple * Math.PI * 5) * 0.18 * ornamentRipple;
  };

  return {
    group,
    ornamentHitbox,
    triggerOrnamentGlow,
    update,
    setLayout,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
