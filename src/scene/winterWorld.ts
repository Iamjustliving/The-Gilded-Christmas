import * as THREE from 'three';
import { createContactShadowTexture, createSnowflakeTexture, createSoftGlowTexture } from './textures';

export type WorldDiscoveryKind = 'lantern' | 'sleighbell' | 'snowglobe' | 'village';

export interface WinterWorldRig {
  group: THREE.Group;
  interactables: THREE.Object3D[];
  triggerReaction: (kind: WorldDiscoveryKind) => void;
  setLayout: (aspect: number) => void;
  update: (time: number, dt: number, glowBoost: number) => void;
  dispose: () => void;
}

function getSlopeY(z: number): number {
  return -1.42 + (z < -6.2 ? Math.min(1.65, (-6.2 - z) * 0.14) : 0);
}

export function createWinterWorld(isMobile: boolean): WinterWorldRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const group = new THREE.Group();
  const interactables: THREE.Object3D[] = [];

  const glowTex = track(createSoftGlowTexture());
  const snowTex = track(createSnowflakeTexture());
  const shadowTex = track(createContactShadowTexture());

  // Shared tactile materials aligned with emerald-and-gold fantasy palette
  const snowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xdce6e2,
      roughness: 0.88,
      metalness: 0.02,
    })
  );
  const darkTimberMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x2a1d14,
      roughness: 0.92,
      metalness: 0.04,
    })
  );
  const cottageWallMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b2c20,
      roughness: 0.92,
      metalness: 0.02,
    })
  );
  const stoneWallMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x2c3834,
      roughness: 0.94,
      metalness: 0.04,
    })
  );
  const brassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xdfb75c,
      roughness: 0.24,
      metalness: 0.92,
      clearcoat: 0.72,
    })
  );
  const crimsonMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x8d1522,
      roughness: 0.68,
      metalness: 0.08,
      sheen: 0.7,
      sheenColor: new THREE.Color(0xc93b4b),
    })
  );
  const emeraldMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x0b4c37,
      roughness: 0.72,
      metalness: 0.08,
      sheen: 0.7,
      sheenColor: new THREE.Color(0x2d9470),
    })
  );
  const ivoryMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf2e8d2,
      roughness: 0.66,
      metalness: 0.06,
    })
  );
  const windowMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xffd578,
    })
  );

  // Helper to build a tiny snow-covered enchanted cottage
  const chimneyOrigins: THREE.Vector3[] = [];
  const villageLanternSprites: THREE.Sprite[] = [];
  const villageWindowMats: THREE.MeshBasicMaterial[] = [];

  const createCottage = (
    x: number,
    z: number,
    scale: number,
    rotY: number,
    isStone: boolean,
    withSpire = false
  ) => {
    const cg = new THREE.Group();
    const gy = getSlopeY(z) - 0.06;
    cg.position.set(x, gy, z);
    cg.rotation.y = rotY;
    cg.scale.setScalar(scale);

    // Body
    const body = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.45, 0.92, 1.15)),
      isStone ? stoneWallMat : cottageWallMat
    );
    body.position.y = 0.46;
    cg.add(body);

    // Snow-laden pitched gable roof
    const roofGeo = track(new THREE.ConeGeometry(1.22, 0.78, 4));
    roofGeo.rotateY(Math.PI / 4);
    roofGeo.scale(1.16, 1.0, 0.96);
    const roof = new THREE.Mesh(roofGeo, snowMat);
    roof.position.y = 1.24;
    cg.add(roof);

    // Dark timber roof trim eaves
    const eave = new THREE.Mesh(track(new THREE.BoxGeometry(1.62, 0.08, 1.32)), darkTimberMat);
    eave.position.y = 0.92;
    cg.add(eave);

    // Stone chimney
    const chimney = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.56, 0.24)), stoneWallMat);
    chimney.position.set(0.42, 1.38, -0.18);
    cg.add(chimney);

    const chimWorld = new THREE.Vector3(0.42, 1.72, -0.18);
    chimWorld.multiplyScalar(scale);
    chimWorld.applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
    chimWorld.add(cg.position);
    chimneyOrigins.push(chimWorld);

    // Glowing flickering front windows & tiny wooden door
    const wMat = track(windowMat.clone());
    villageWindowMats.push(wMat);
    [-0.38, 0.38].forEach((wx) => {
      const win = new THREE.Mesh(track(new THREE.PlaneGeometry(0.28, 0.32)), wMat);
      win.position.set(wx, 0.48, 0.585);
      cg.add(win);
      const sideGlow = new THREE.Sprite(
        track(
          new THREE.SpriteMaterial({
            map: glowTex,
            color: 0xffc864,
            transparent: true,
            opacity: 0.28,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        )
      );
      sideGlow.position.set(wx, 0.48, 0.65);
      sideGlow.scale.setScalar(0.95);
      cg.add(sideGlow);
      villageLanternSprites.push(sideGlow);
    });

    const door = new THREE.Mesh(track(new THREE.BoxGeometry(0.26, 0.46, 0.06)), darkTimberMat);
    door.position.set(0, 0.23, 0.57);
    cg.add(door);

    if (withSpire) {
      // Charming miniature village bell tower spire
      const tower = new THREE.Mesh(track(new THREE.BoxGeometry(0.62, 1.65, 0.62)), stoneWallMat);
      tower.position.set(-0.42, 1.2, -0.12);
      cg.add(tower);

      const spire = new THREE.Mesh(track(new THREE.ConeGeometry(0.5, 1.25, 4)), snowMat);
      spire.rotation.y = Math.PI / 4;
      spire.position.set(-0.42, 2.55, -0.12);
      cg.add(spire);

      const clockFace = new THREE.Mesh(track(new THREE.CircleGeometry(0.16, 14)), wMat);
      clockFace.position.set(-0.42, 1.68, 0.2);
      cg.add(clockFace);

      const villageHit = new THREE.Mesh(
        track(new THREE.BoxGeometry(2.2, 3.2, 1.8)),
        track(new THREE.MeshBasicMaterial({ visible: false }))
      );
      villageHit.position.set(-0.1, 1.5, 0);
      villageHit.userData.easterEgg = 'village' satisfies WorldDiscoveryKind;
      cg.add(villageHit);
      interactables.push(villageHit);
    }

    group.add(cg);
  };

  // Placed gently along the misty far left & right hillside pockets (center remains open!)
  createCottage(-7.2, -10.4, 0.92, 0.42, true, true);
  createCottage(-5.1, -12.6, 0.78, 0.3, false);
  createCottage(-8.9, -12.8, 0.72, 0.52, false);
  createCottage(5.4, -11.4, 0.86, -0.38, false);
  createCottage(7.5, -10.1, 0.76, -0.5, true);
  createCottage(8.8, -13.0, 0.74, -0.3, false);

  // Winding distant lantern posts leading toward the cottages
  const postPositions: Array<[number, number]> = [
    [-4.2, -6.8],
    [-5.6, -8.5],
    [4.4, -7.2],
    [5.8, -9.0],
    [-1.9, -8.9],
    [2.1, -9.4],
  ];
  const postGeo = track(new THREE.CylinderGeometry(0.032, 0.044, 0.95, 6));
  postPositions.forEach(([px, pz]) => {
    const py = getSlopeY(pz);
    const post = new THREE.Mesh(postGeo, darkTimberMat);
    post.position.set(px, py + 0.45, pz);
    group.add(post);

    const bulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.08, 8, 6)), windowMat);
    bulb.position.set(px, py + 0.96, pz);
    group.add(bulb);

    const halo = new THREE.Sprite(
      track(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: 0xffd274,
          transparent: true,
          opacity: 0.42,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
    );
    halo.position.set(px, py + 0.96, pz);
    halo.scale.setScalar(0.95);
    group.add(halo);
    villageLanternSprites.push(halo);
  });

  // Rising soft chimney smoke puffs
  const smokeCount = chimneyOrigins.length * 7;
  const smokePos = new Float32Array(smokeCount * 3);
  const smokeAge = new Float32Array(smokeCount);
  const smokeHomeIdx = new Int8Array(smokeCount);
  for (let i = 0; i < smokeCount; i++) {
    const homeIdx = i % chimneyOrigins.length;
    smokeHomeIdx[i] = homeIdx;
    smokeAge[i] = Math.random();
    const o = chimneyOrigins[homeIdx];
    smokePos[i * 3] = o.x;
    smokePos[i * 3 + 1] = o.y + smokeAge[i] * 2.2;
    smokePos[i * 3 + 2] = o.z;
  }
  const smokeGeo = track(new THREE.BufferGeometry());
  smokeGeo.setAttribute('position', new THREE.BufferAttribute(smokePos, 3));
  const smokeMat = track(
    new THREE.PointsMaterial({
      map: glowTex,
      color: 0xc2d4cc,
      size: 0.72,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    })
  );
  const smokePoints = new THREE.Points(smokeGeo, smokeMat);
  group.add(smokePoints);

  // =========================================================================
  // 2. FOREGROUND ANTIQUE BRASS ESTATE LANTERN (Left flank, clickable!)
  // =========================================================================
  const lanternGroup = new THREE.Group();
  lanternGroup.position.set(-2.35, -1.42, 0.92);
  group.add(lanternGroup);

  const lShadow = new THREE.Mesh(
    track(new THREE.PlaneGeometry(1.1, 1.1)),
    track(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
      })
    )
  );
  lShadow.rotation.x = -Math.PI / 2;
  lShadow.position.y = 0.015;
  lanternGroup.add(lShadow);

  const lBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.24, 0.11, 6)), brassMat);
  lBase.position.y = 0.055;
  lBase.castShadow = true;
  lanternGroup.add(lBase);

  const glassCoreMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xffd778,
      transparent: true,
      opacity: 0.85,
    })
  );
  const glassCore = new THREE.Mesh(track(new THREE.CylinderGeometry(0.125, 0.135, 0.36, 6)), glassCoreMat);
  glassCore.position.y = 0.29;
  lanternGroup.add(glassCore);

  // Corner brass bars
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const bar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.014, 0.014, 0.4, 6)), brassMat);
    bar.position.set(Math.cos(a) * 0.155, 0.29, Math.sin(a) * 0.155);
    lanternGroup.add(bar);
  }

  const lCap = new THREE.Mesh(track(new THREE.ConeGeometry(0.24, 0.2, 6)), brassMat);
  lCap.position.y = 0.57;
  lCap.castShadow = true;
  lanternGroup.add(lCap);

  const lRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.06, 0.012, 8, 16)), brassMat);
  lRing.position.y = 0.72;
  lanternGroup.add(lRing);

  const lanternHaloMat = track(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffce68,
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const lanternHalo = new THREE.Sprite(lanternHaloMat);
  lanternHalo.position.y = 0.31;
  lanternHalo.scale.setScalar(1.35);
  lanternGroup.add(lanternHalo);

  const lanternLight = new THREE.PointLight(0xffc35e, 1.85, 5.5, 1.9);
  lanternLight.position.set(0, 0.42, 0.05);
  lanternGroup.add(lanternLight);

  const lanternHit = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.38, 0.38, 0.92, 8)),
    track(new THREE.MeshBasicMaterial({ visible: false }))
  );
  lanternHit.position.y = 0.42;
  lanternHit.userData.easterEgg = 'lantern' satisfies WorldDiscoveryKind;
  lanternGroup.add(lanternHit);
  interactables.push(lanternHit);

  // =========================================================================
  // 3. MINIATURE HEIRLOOM WOODEN SLEIGH WITH BRASS BELL (Left-midground)
  // =========================================================================
  const sleighGroup = new THREE.Group();
  sleighGroup.position.set(-3.12, -1.42, -0.78);
  sleighGroup.rotation.y = 0.72;
  group.add(sleighGroup);

  // Curved brass runners
  [-0.24, 0.24].forEach((rx) => {
    const runnerPts = [
      new THREE.Vector3(rx, 0.04, -0.58),
      new THREE.Vector3(rx, 0.04, 0.32),
      new THREE.Vector3(rx, 0.14, 0.56),
      new THREE.Vector3(rx, 0.28, 0.62),
    ];
    const rCurve = new THREE.CatmullRomCurve3(runnerPts);
    const runner = new THREE.Mesh(track(new THREE.TubeGeometry(rCurve, 20, 0.022, 6, false)), brassMat);
    sleighGroup.add(runner);
  });

  // Slatted wooden bed & curved backrest
  const bed = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.12, 0.9)), darkTimberMat);
  bed.position.set(0, 0.19, -0.08);
  bed.castShadow = true;
  sleighGroup.add(bed);

  const railL = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 0.22, 0.86)), crimsonMat);
  railL.position.set(-0.26, 0.32, -0.1);
  sleighGroup.add(railL);
  const railR = railL.clone();
  railR.position.x = 0.26;
  sleighGroup.add(railR);

  const backBoard = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.36, 0.06)), crimsonMat);
  backBoard.position.set(0, 0.38, -0.52);
  backBoard.rotation.x = -0.22;
  sleighGroup.add(backBoard);

  // Tiny wrapped parcel tucked inside sleigh
  const sleighParcel = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.24, 0.32)), emeraldMat);
  sleighParcel.position.set(0, 0.36, -0.15);
  sleighParcel.rotation.y = 0.3;
  sleighGroup.add(sleighParcel);
  const sleighRibbon = new THREE.Mesh(track(new THREE.BoxGeometry(0.34, 0.25, 0.06)), brassMat);
  sleighRibbon.position.copy(sleighParcel.position);
  sleighRibbon.rotation.y = 0.3;
  sleighGroup.add(sleighRibbon);

  // Dangling clickable brass sleigh bell on the prow
  const bellGroup = new THREE.Group();
  bellGroup.position.set(0, 0.36, 0.38);
  sleighGroup.add(bellGroup);
  const bellSphere = new THREE.Mesh(track(new THREE.SphereGeometry(0.085, 14, 12)), brassMat);
  bellGroup.add(bellSphere);
  const bellRim = new THREE.Mesh(track(new THREE.TorusGeometry(0.088, 0.012, 8, 16)), brassMat);
  bellRim.rotation.x = Math.PI / 2;
  bellGroup.add(bellRim);

  const sleighHit = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.88, 0.78, 1.38)),
    track(new THREE.MeshBasicMaterial({ visible: false }))
  );
  sleighHit.position.set(0, 0.36, -0.02);
  sleighHit.userData.easterEgg = 'sleighbell' satisfies WorldDiscoveryKind;
  sleighGroup.add(sleighHit);
  interactables.push(sleighHit);

  // =========================================================================
  // 4. DELICATE GLASS SNOW GLOBE (Front-right clearing, clickable!)
  // =========================================================================
  const globeGroup = new THREE.Group();
  globeGroup.position.set(1.92, -1.42, 1.02);
  group.add(globeGroup);

  const gPedestal = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.29, 0.16, 18)), darkTimberMat);
  gPedestal.position.y = 0.08;
  gPedestal.castShadow = true;
  globeGroup.add(gPedestal);
  const gRim = new THREE.Mesh(track(new THREE.TorusGeometry(0.245, 0.018, 8, 22)), brassMat);
  gRim.rotation.x = Math.PI / 2;
  gRim.position.y = 0.16;
  globeGroup.add(gRim);

  // Miniature pine tree inside globe
  const miniTree = new THREE.Mesh(track(new THREE.ConeGeometry(0.11, 0.28, 7)), emeraldMat);
  miniTree.position.y = 0.3;
  globeGroup.add(miniTree);
  const miniStar = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.032, 0)), brassMat);
  miniStar.position.y = 0.46;
  globeGroup.add(miniStar);

  // Swirling snow particles inside globe
  const sgCount = 26;
  const sgPos = new Float32Array(sgCount * 3);
  const sgAngle = new Float32Array(sgCount);
  const sgRad = new Float32Array(sgCount);
  const sgY = new Float32Array(sgCount);
  for (let i = 0; i < sgCount; i++) {
    sgAngle[i] = Math.random() * Math.PI * 2;
    sgRad[i] = 0.06 + Math.random() * 0.17;
    sgY[i] = 0.22 + Math.random() * 0.32;
    sgPos[i * 3] = Math.cos(sgAngle[i]) * sgRad[i];
    sgPos[i * 3 + 1] = sgY[i];
    sgPos[i * 3 + 2] = Math.sin(sgAngle[i]) * sgRad[i];
  }
  const sgGeo = track(new THREE.BufferGeometry());
  sgGeo.setAttribute('position', new THREE.BufferAttribute(sgPos, 3));
  const sgPoints = new THREE.Points(
    sgGeo,
    track(
      new THREE.PointsMaterial({
        map: snowTex,
        color: 0xfff0c4,
        size: 0.055,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      })
    )
  );
  globeGroup.add(sgPoints);

  const glassDomeMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xeaf6f2,
      roughness: 0.06,
      metalness: 0.04,
      transparent: true,
      opacity: 0.28,
      clearcoat: 1.0,
      reflectivity: 0.95,
    })
  );
  const glassDome = new THREE.Mesh(track(new THREE.SphereGeometry(0.28, 22, 18)), glassDomeMat);
  glassDome.position.y = 0.38;
  globeGroup.add(glassDome);

  const globeHit = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.45, 10, 8)),
    track(new THREE.MeshBasicMaterial({ visible: false }))
  );
  globeHit.position.y = 0.34;
  globeHit.userData.easterEgg = 'snowglobe' satisfies WorldDiscoveryKind;
  globeGroup.add(globeHit);
  interactables.push(globeHit);

  // =========================================================================
  // 5. SMALL WRAPPED PRESENTS & SCATTERED GLOSSY ORNAMENTS
  // =========================================================================
  const addMiniPresent = (
    x: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rotY: number,
    boxMat: THREE.Material,
    ribMat: THREE.Material
  ) => {
    const pg = new THREE.Group();
    pg.position.set(x, -1.42, z);
    pg.rotation.y = rotY;
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), boxMat);
    body.position.y = h * 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    pg.add(body);
    const r1 = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.015, h + 0.015, Math.min(w, d) * 0.2)), ribMat);
    r1.position.y = h * 0.5;
    pg.add(r1);
    const r2 = new THREE.Mesh(track(new THREE.BoxGeometry(Math.min(w, d) * 0.2, h + 0.015, d + 0.015)), ribMat);
    r2.position.y = h * 0.5;
    pg.add(r2);
    const topBow = new THREE.Mesh(track(new THREE.TorusGeometry(Math.min(w, d) * 0.16, 0.018, 8, 12)), ribMat);
    topBow.position.y = h + 0.03;
    topBow.rotation.x = Math.PI / 2;
    pg.add(topBow);
    group.add(pg);
  };

  // Nestled nicely around the hero tree base (right flank)
  addMiniPresent(2.22, -1.45, 0.44, 0.34, 0.44, 0.32, crimsonMat, brassMat);
  addMiniPresent(2.88, -1.32, 0.36, 0.48, 0.36, -0.45, ivoryMat, emeraldMat);
  addMiniPresent(1.78, -1.85, 0.34, 0.28, 0.34, 0.8, emeraldMat, brassMat);
  // One dainty ruby parcel tucked near the antique lantern (left flank)
  addMiniPresent(-1.86, 0.72, 0.3, 0.22, 0.3, -0.35, crimsonMat, brassMat);

  // Scattered glossy baubles resting softly in snow drifts
  const scatterSpecs: Array<[number, number, number, THREE.Material]> = [
    [1.45, 0.88, 0.075, brassMat],
    [2.32, 0.62, 0.068, crimsonMat],
    [-1.48, 1.04, 0.065, brassMat],
    [-2.75, 0.35, 0.072, ivoryMat],
    [2.15, -0.95, 0.066, crimsonMat],
  ];
  scatterSpecs.forEach(([ox, oz, or, mat]) => {
    const orb = new THREE.Mesh(track(new THREE.SphereGeometry(or, 14, 12)), mat);
    orb.position.set(ox, -1.42 + or * 0.85, oz);
    orb.castShadow = true;
    group.add(orb);
  });

  // =========================================================================
  // 6. LIVING WOODLAND DETAILS: LITTLE FOX, DISTANT REINDEER & SNOW PRINTS
  // =========================================================================
  // Charming low-poly amber-gold winter fox
  const foxGroup = new THREE.Group();
  const foxFurMat = track(new THREE.MeshStandardMaterial({ color: 0xb85f28, roughness: 0.86 }));
  const foxBody = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.24, 0.22)), foxFurMat);
  foxBody.position.y = 0.22;
  foxGroup.add(foxBody);
  const foxHead = new THREE.Mesh(track(new THREE.ConeGeometry(0.14, 0.28, 6)), foxFurMat);
  foxHead.rotation.z = -Math.PI / 2;
  foxHead.position.set(0.32, 0.34, 0);
  foxGroup.add(foxHead);
  [-0.06, 0.06].forEach((ez) => {
    const ear = new THREE.Mesh(track(new THREE.ConeGeometry(0.036, 0.1, 4)), darkTimberMat);
    ear.position.set(0.24, 0.44, ez);
    foxGroup.add(ear);
  });
  const foxTail = new THREE.Group();
  foxTail.position.set(-0.22, 0.24, 0);
  const tailCone = new THREE.Mesh(track(new THREE.ConeGeometry(0.085, 0.42, 7)), foxFurMat);
  tailCone.rotation.z = Math.PI * 0.62;
  tailCone.position.set(-0.18, 0.05, 0);
  foxTail.add(tailCone);
  const tailTip = new THREE.Mesh(track(new THREE.SphereGeometry(0.058, 8, 8)), snowMat);
  tailTip.position.set(-0.34, 0.12, 0);
  foxTail.add(tailTip);
  foxGroup.add(foxTail);
  // 4 legs
  const foxLegs: THREE.Mesh[] = [];
  [
    [0.16, -0.07],
    [0.16, 0.07],
    [-0.16, -0.07],
    [-0.16, 0.07],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(track(new THREE.BoxGeometry(0.055, 0.18, 0.055)), darkTimberMat);
    leg.position.set(lx, 0.09, lz);
    foxGroup.add(leg);
    foxLegs.push(leg);
  });
  foxGroup.scale.setScalar(0.95);
  foxGroup.visible = false;
  group.add(foxGroup);

  // Distant graceful reindeer silhouette along the upper snow ridge
  const deerGroup = new THREE.Group();
  const deerMat = track(new THREE.MeshStandardMaterial({ color: 0x16241f, roughness: 0.9 }));
  const deerBody = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 0.42, 0.32)), deerMat);
  deerBody.position.y = 0.78;
  deerGroup.add(deerBody);
  const deerNeck = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.48, 0.2)), deerMat);
  deerNeck.position.set(0.42, 1.08, 0);
  deerNeck.rotation.z = -0.35;
  deerGroup.add(deerNeck);
  const deerHead = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.16, 0.16)), deerMat);
  deerHead.position.set(0.58, 1.28, 0);
  deerGroup.add(deerHead);
  [-0.08, 0.08].forEach((az) => {
    const antler = new THREE.Mesh(track(new THREE.CylinderGeometry(0.012, 0.02, 0.42, 5)), brassMat);
    antler.position.set(0.52, 1.54, az);
    antler.rotation.set(az * 3.8, 0, 0.28);
    deerGroup.add(antler);
  });
  [
    [0.34, -0.1],
    [0.34, 0.1],
    [-0.34, -0.1],
    [-0.34, 0.1],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(track(new THREE.BoxGeometry(0.065, 0.62, 0.065)), deerMat);
    leg.position.set(lx, 0.31, lz);
    deerGroup.add(leg);
  });
  deerGroup.scale.setScalar(0.82);
  deerGroup.visible = false;
  group.add(deerGroup);

  // Occasional soft footprints appearing and fading in the snow path
  const footprintCount = 10;
  const footprints: THREE.Mesh[] = [];
  const fpGeo = track(new THREE.CircleGeometry(0.075, 10));
  fpGeo.rotateX(-Math.PI / 2);
  fpGeo.scale(1.25, 1, 0.8);
  const fpMats: THREE.MeshBasicMaterial[] = [];
  for (let i = 0; i < footprintCount; i++) {
    const m = track(
      new THREE.MeshBasicMaterial({
        color: 0x051812,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    const mesh = new THREE.Mesh(fpGeo, m);
    const u = i / (footprintCount - 1);
    const fx = THREE.MathUtils.lerp(-2.5, 0.5, u) + (i % 2 === 0 ? -0.09 : 0.09);
    const fz = THREE.MathUtils.lerp(-3.8, -1.8, u) + Math.sin(u * Math.PI) * 0.35;
    mesh.position.set(fx, -1.402, fz);
    mesh.rotation.y = 0.55;
    group.add(mesh);
    footprints.push(mesh);
    fpMats.push(m);
  }

  // Interaction & ambient creature timers
  let lanternFlare = 0;
  let bellShake = 0;
  let globeSwirl = 0;
  let villagePulse = 0;

  let foxTimer = 5.0;
  let foxPhase = -1;
  let deerTimer = 11.0;
  let deerPhase = -1;

  const triggerReaction = (kind: WorldDiscoveryKind) => {
    if (kind === 'lantern') lanternFlare = 1.0;
    else if (kind === 'sleighbell') bellShake = 1.0;
    else if (kind === 'snowglobe') globeSwirl = 1.0;
    else if (kind === 'village') villagePulse = 1.0;
  };

  const setLayout = (aspect: number) => {
    if (aspect < 0.72) {
      lanternGroup.position.set(-1.35, -1.42, 0.9);
      lanternGroup.scale.setScalar(0.84);
      sleighGroup.position.set(-1.95, -1.42, -1.85);
      sleighGroup.scale.setScalar(0.76);
      globeGroup.position.set(1.22, -1.42, 0.95);
      globeGroup.scale.setScalar(0.85);
    } else if (aspect < 1.1) {
      lanternGroup.position.set(-1.95, -1.42, 0.9);
      lanternGroup.scale.setScalar(0.92);
      sleighGroup.position.set(-2.55, -1.42, -1.2);
      sleighGroup.scale.setScalar(0.88);
      globeGroup.position.set(1.62, -1.42, 0.98);
      globeGroup.scale.setScalar(0.95);
    } else {
      lanternGroup.position.set(-2.35, -1.42, 0.92);
      lanternGroup.scale.setScalar(1.0);
      sleighGroup.position.set(-3.12, -1.42, -0.78);
      sleighGroup.scale.setScalar(1.0);
      globeGroup.position.set(1.92, -1.42, 1.02);
      globeGroup.scale.setScalar(1.0);
    }
  };

  const update = (time: number, dt: number, glowBoost: number) => {
    // 1. Flickering antique lantern & warm reflection onto snow
    if (lanternFlare > 0) lanternFlare = Math.max(0, lanternFlare - dt * 0.85);
    const flicker = 0.9 + Math.sin(time * 9.5) * 0.06 + Math.sin(time * 16.3) * 0.04;
    lanternLight.intensity = (1.8 + lanternFlare * 2.8 + glowBoost * 0.4) * flicker;
    lanternHaloMat.opacity = (0.52 + lanternFlare * 0.42) * flicker;
    lanternHalo.scale.setScalar(1.28 + lanternFlare * 0.95 + Math.sin(time * 6.0) * 0.04);

    // 2. Village windows twinkle & chimney smoke drifts upward
    if (villagePulse > 0) villagePulse = Math.max(0, villagePulse - dt * 0.7);
    villageLanternSprites.forEach((sp, i) => {
      const m = sp.material as THREE.SpriteMaterial;
      m.opacity = 0.28 + Math.sin(time * 2.1 + i * 1.7) * 0.09 + villagePulse * 0.45;
    });
    villageWindowMats.forEach((wm, i) => {
      const f = 0.88 + Math.sin(time * 3.1 + i * 1.4) * 0.12 + villagePulse * 0.25;
      wm.color.setRGB(Math.min(1, f), Math.min(1, 0.84 * f), Math.min(1, 0.48 * f));
    });

    const smAttr = smokeGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < smokeCount; i++) {
      smokeAge[i] += dt * (isMobile ? 0.14 : 0.18);
      if (smokeAge[i] > 1) smokeAge[i] = 0;
      const a = smokeAge[i];
      const o = chimneyOrigins[smokeHomeIdx[i]];
      smokePos[i * 3] = o.x + Math.sin(time * 0.9 + i) * 0.28 + a * 0.65;
      smokePos[i * 3 + 1] = o.y + a * 2.35;
      smokePos[i * 3 + 2] = o.z + Math.cos(time * 0.7 + i) * 0.14;
    }
    smAttr.needsUpdate = true;

    // 3. Sleigh bell ring & playful sleigh rock
    if (bellShake > 0) bellShake = Math.max(0, bellShake - dt * 1.15);
    bellGroup.rotation.z = Math.sin(time * 2.0) * 0.06 + Math.sin(bellShake * Math.PI * 10) * 0.48 * bellShake;
    sleighGroup.rotation.z = Math.sin(bellShake * Math.PI * 6) * 0.05 * bellShake;

    // 4. Snow globe swirling golden snow
    if (globeSwirl > 0) globeSwirl = Math.max(0, globeSwirl - dt * 0.45);
    const swirlSpeed = 0.45 + globeSwirl * 4.2;
    const sgAttr = sgGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < sgCount; i++) {
      sgAngle[i] += swirlSpeed * dt * (i % 2 === 0 ? 1 : -0.8);
      const lift = globeSwirl * Math.sin(time * 5.0 + i) * 0.08;
      sgPos[i * 3] = Math.cos(sgAngle[i]) * sgRad[i];
      sgPos[i * 3 + 1] = THREE.MathUtils.clamp(sgY[i] + lift + Math.sin(time * 0.9 + i) * 0.04, 0.2, 0.56);
      sgPos[i * 3 + 2] = Math.sin(sgAngle[i]) * sgRad[i];
    }
    sgAttr.needsUpdate = true;
    globeGroup.rotation.z = Math.sin(globeSwirl * Math.PI * 8) * 0.14 * globeSwirl;

    // 5. Little Fox occasional peek & trot behind left-right foreground pines
    if (foxPhase < 0) {
      foxTimer -= dt;
      if (foxTimer <= 0) {
        foxPhase = 0;
        foxTimer = 18 + Math.random() * 14;
        foxGroup.visible = true;
      }
    } else {
      foxPhase += dt * 0.095;
      if (foxPhase >= 1) {
        foxPhase = -1;
        foxGroup.visible = false;
      } else {
        // Trots in from right edge, pauses curiously near tree flank, trots back
        let fx: number;
        let walking = true;
        if (foxPhase < 0.35) {
          fx = THREE.MathUtils.lerp(6.8, 3.6, foxPhase / 0.35);
          foxGroup.rotation.y = Math.PI;
        } else if (foxPhase < 0.65) {
          fx = 3.6;
          walking = false;
          foxGroup.rotation.y = Math.PI + Math.sin((foxPhase - 0.35) * 9) * 0.18;
        } else {
          fx = THREE.MathUtils.lerp(3.6, 6.8, (foxPhase - 0.65) / 0.35);
          foxGroup.rotation.y = 0;
        }
        const fz = -4.2;
        foxGroup.position.set(fx, -1.42 + (walking ? Math.abs(Math.sin(time * 9)) * 0.045 : 0), fz);
        foxTail.rotation.y = Math.sin(time * (walking ? 6 : 3)) * 0.3;
        foxLegs.forEach((leg, i) => {
          leg.rotation.z = walking ? Math.sin(time * 9 + i * Math.PI * 0.5) * 0.42 : 0;
        });
      }
    }

    // 6. Distant Reindeer drifting gracefully across misty snowy ridge
    if (deerPhase < 0) {
      deerTimer -= dt;
      if (deerTimer <= 0) {
        deerPhase = 0;
        deerTimer = 22 + Math.random() * 18;
        deerGroup.visible = true;
      }
    } else {
      deerPhase += dt * 0.055;
      if (deerPhase >= 1) {
        deerPhase = -1;
        deerGroup.visible = false;
      } else {
        const dx = THREE.MathUtils.lerp(-10.5, 10.5, deerPhase);
        const dz = -13.4;
        deerGroup.position.set(dx, getSlopeY(dz) + Math.abs(Math.sin(time * 4.5)) * 0.04, dz);
        deerGroup.rotation.y = 0;
      }
    }

    // 7. Footprints softly appearing in sequence & fading beneath falling snow
    const cycle = (time * 0.085) % 1.4;
    for (let i = 0; i < footprintCount; i++) {
      const appearAt = (i / footprintCount) * 0.65;
      const d = cycle - appearAt;
      let op = 0;
      if (d > 0 && d < 0.72) {
        op = Math.sin((d / 0.72) * Math.PI) * 0.38;
      }
      fpMats[i].opacity = op;
    }
  };

  return {
    group,
    interactables,
    triggerReaction,
    setLayout,
    update,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
