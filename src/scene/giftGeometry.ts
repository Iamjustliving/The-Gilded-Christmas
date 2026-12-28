import * as THREE from 'three';
import type { GiftWrapTheme } from '../data/themes';
import type { Surprise } from '../data/surprises';
import {
  createGiftTagTexture,
  createGoldRibbonMaps,
  createInteriorSilkTexture,
  createWrappingPaperMaps,
  type RibbonMaps,
  type WrapPaperMaps,
} from './textures';

export interface RibbonFlapHandle {
  pivot: THREE.Group;
  axis: 'x' | 'z';
  sign: number;
  basePos: THREE.Vector3;
  baseRotX: number;
  baseRotZ: number;
}

export interface BowLoopHandle {
  mesh: THREE.Mesh;
  baseRotX: number;
  baseRotZ: number;
  baseScale: number;
  phase: number;
}

export interface GiftRig {
  root: THREE.Group;
  presentGroup: THREE.Group;
  boxBaseGroup: THREE.Group;
  lidGroup: THREE.Group;
  bowGroup: THREE.Group;
  tagPivot: THREE.Group;
  bellsGroup: THREE.Group;
  waxSealGroup: THREE.Group;
  nestedBoxGroup: THREE.Group;
  hitboxMesh: THREE.Mesh;
  sideRibbonFlaps: RibbonFlapHandle[];
  lidRibbonMeshes: THREE.Mesh[];
  bowLoops: BowLoopHandle[];
  bowTails: THREE.Mesh[];
  innerGlowLight: THREE.PointLight;
  lightShaftMesh: THREE.Mesh;
  lightShaftUniforms: {
    uTime: { value: number };
    uIntensity: { value: number };
  };
  artifactRoot: THREE.Group;
  artifacts: Record<NonNullable<Surprise['artifact']>, THREE.Group>;
  themeBoxScale: [number, number, number];
  applyTheme: (theme: GiftWrapTheme) => void;
  setActiveArtifact: (kind: NonNullable<Surprise['artifact']>) => void;
  dispose: () => void;
}

// Parametric thick curved ribbon loop geometry with realistic pinched waist and arched fullness
function createSculptedBowLoopGeometry(
  loopLength: number,
  loopHeight: number,
  maxWidth: number,
  thickness: number
): THREE.BufferGeometry {
  const uSegs = 28; // along loop curve
  const vSegs = 10; // across width

  // Centerline closed teardrop arc starting & ending tightly at origin (0,0,0)
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const getPointOnLoop = (u: number, v: number, sideOffset: number): [number, number, number] => {
    const t = u * Math.PI; // 0 -> PI
    // Teardrop curve extending along +X and arching up in +Y
    const reach = Math.sin(t);
    const x = Math.pow(reach, 0.85) * loopLength;
    const arch = Math.sin(t) * loopHeight;
    // Fuller rounding on the outer belly, slightly curled down tip
    const belly = Math.sin(t * 2) * loopHeight * 0.14;
    const y = arch + belly * (u < 0.5 ? 1 : -0.35);

    // Pinched near knot (u=0 and u=1), lush and wide at apex (u=0.5)
    const widthProfile = 0.24 + 0.76 * Math.pow(Math.sin(t), 0.7);
    const zBase = (v - 0.5) * maxWidth * widthProfile;

    // Gentle cupped silk curvature across ribbon width
    const cup = -Math.pow((v - 0.5) * 2, 2) * 0.025 * widthProfile;

    // Approximate surface normal for subtle thickness
    const nx = Math.cos(t) * 0.3;
    const ny = Math.sin(t) > 0.01 ? 1 : -1;
    const len = Math.hypot(nx, ny) || 1;

    return [
      x + (nx / len) * sideOffset,
      y + cup + (ny / len) * sideOffset,
      zBase,
    ];
  };

  // Top surface (sideOffset = +thickness/2) and bottom surface (-thickness/2)
  for (let side = 0; side < 2; side++) {
    const offset = side === 0 ? thickness * 0.5 : -thickness * 0.5;
    for (let i = 0; i <= uSegs; i++) {
      const u = i / uSegs;
      for (let j = 0; j <= vSegs; j++) {
        const v = j / vSegs;
        const [x, y, z] = getPointOnLoop(u, v, offset);
        positions.push(x, y, z);
        uvs.push(v, u * 1.8);
      }
    }
  }

  const ring = vSegs + 1;
  const sideVertCount = (uSegs + 1) * ring;

  // Top faces
  for (let i = 0; i < uSegs; i++) {
    for (let j = 0; j < vSegs; j++) {
      const a = i * ring + j;
      const b = (i + 1) * ring + j;
      const c = (i + 1) * ring + (j + 1);
      const d = i * ring + (j + 1);
      indices.push(a, c, b, a, d, c);
    }
  }

  // Bottom faces (reversed winding)
  for (let i = 0; i < uSegs; i++) {
    for (let j = 0; j < vSegs; j++) {
      const a = sideVertCount + i * ring + j;
      const b = sideVertCount + (i + 1) * ring + j;
      const c = sideVertCount + (i + 1) * ring + (j + 1);
      const d = sideVertCount + i * ring + (j + 1);
      indices.push(a, b, c, a, c, d);
    }
  }

  // Stitch left & right ribbon edges so silhouette stays solid from every angle
  for (let i = 0; i < uSegs; i++) {
    const t0 = i * ring;
    const t1 = (i + 1) * ring;
    const b0 = sideVertCount + i * ring;
    const b1 = sideVertCount + (i + 1) * ring;
    indices.push(t0, t1, b1, t0, b1, b0);

    const tr0 = i * ring + vSegs;
    const tr1 = (i + 1) * ring + vSegs;
    const br0 = sideVertCount + i * ring + vSegs;
    const br1 = sideVertCount + (i + 1) * ring + vSegs;
    indices.push(tr0, br1, tr1, tr0, br0, br1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Graceful S-curved draping swallowtail ribbon tail cascading over the lid edge
function createRibbonTailGeometry(
  curvePoints: THREE.Vector3[],
  widthStart: number,
  widthEnd: number,
  notchDepth: number
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(curvePoints);
  const segs = 32;
  const across = 6;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const upRef = new THREE.Vector3(0, 1, 0);
  const tangent = new THREE.Vector3();
  const side = new THREE.Vector3();
  const pt = new THREE.Vector3();
  const norm = new THREE.Vector3();

  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    curve.getPoint(u, pt);
    curve.getTangent(u, tangent).normalize();

    side.crossVectors(tangent, upRef);
    if (side.lengthSq() < 0.001) {
      side.set(1, 0, 0);
    } else {
      side.normalize();
    }
    norm.crossVectors(side, tangent).normalize();

    const width = THREE.MathUtils.lerp(widthStart, widthEnd, Math.pow(u, 0.75));
    const twist = Math.sin(u * Math.PI) * 0.16;
    const cosT = Math.cos(twist);
    const sinT = Math.sin(twist);

    for (let j = 0; j <= across; j++) {
      const v = j / across;
      const centered = (v - 0.5) * 2; // -1 to 1

      // Swallowtail V-notch cutout at the final segments
      let uShift = 0;
      if (u > 0.85) {
        const tailFade = (u - 0.85) / 0.15;
        const centerV = 1 - Math.abs(centered);
        uShift = -centerV * notchDepth * tailFade;
      }

      const sx = (side.x * cosT + norm.x * sinT) * (centered * width * 0.5);
      const sy = (side.y * cosT + norm.y * sinT) * (centered * width * 0.5);
      const sz = (side.z * cosT + norm.z * sinT) * (centered * width * 0.5);

      const waveCup = Math.sin(u * Math.PI * 1.5) * 0.012 * (1 - centered * centered);

      positions.push(
        pt.x + sx + tangent.x * uShift + norm.x * waveCup,
        pt.y + sy + tangent.y * uShift + norm.y * waveCup,
        pt.z + sz + tangent.z * uShift + norm.z * waveCup
      );
      uvs.push(v, u * 1.6);
    }
  }

  const ring = across + 1;
  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < across; j++) {
      const a = i * ring + j;
      const b = (i + 1) * ring + j;
      const c = (i + 1) * ring + (j + 1);
      const d = i * ring + (j + 1);
      indices.push(a, c, b, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Helper to build a single beveled vertical ribbon strip hugging a box face
function createCurvedStrapGeometry(width: number, height: number, depth: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const hw = width * 0.5;
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(hw, height);
  shape.lineTo(-hw, height);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    steps: 6,
  });

  // Gently crown the front of the ribbon for realistic silk tension
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const nx = x / hw;
    const crown = Math.max(0, 1 - nx * nx) * 0.012;
    if (z > depth * 0.5) {
      pos.setZ(i, z + crown);
    }
  }
  geo.computeVertexNormals();

  // Remap UVs so stitched gold edges sit accurately along the left/right edges
  const uvs = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uvs.setXY(i, (x + hw) / width, y / height);
  }
  return geo;
}

function buildArtifactMeshes(goldMat: THREE.MeshPhysicalMaterial): Record<NonNullable<Surprise['artifact']>, THREE.Group> {
  const ivoryMat = new THREE.MeshPhysicalMaterial({
    color: 0xf7efe0,
    roughness: 0.55,
    metalness: 0.05,
    sheen: 0.6,
    sheenColor: new THREE.Color(0xf4deb0),
  });

  const emeraldGemMat = new THREE.MeshPhysicalMaterial({
    color: 0x0e8b61,
    roughness: 0.12,
    metalness: 0.15,
    clearcoat: 1.0,
    emissive: new THREE.Color(0x053a28),
    emissiveIntensity: 0.55,
  });

  const warmGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff3cb,
    emissive: new THREE.Color(0xffd26e),
    emissiveIntensity: 1.9,
    roughness: 0.25,
  });

  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x0c4a35,
    roughness: 0.72,
    metalness: 0.08,
  });

  // 1. Envelope (Wishes)
  const envelope = new THREE.Group();
  const envBody = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.58, 0.08), ivoryMat);
  envelope.add(envBody);
  const flapGeo = new THREE.ConeGeometry(0.64, 0.34, 4);
  flapGeo.rotateY(Math.PI / 4);
  flapGeo.scale(1.02, 1, 0.12);
  flapGeo.rotateX(Math.PI);
  const flap = new THREE.Mesh(flapGeo, ivoryMat);
  flap.position.set(0, 0.13, 0.05);
  envelope.add(flap);
  const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.04, 24), goldMat);
  seal.rotation.x = Math.PI / 2;
  seal.position.set(0, -0.01, 0.068);
  envelope.add(seal);

  // 2. Prism (Fortunes)
  const prism = new THREE.Group();
  const oct = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), goldMat);
  oct.scale.set(0.78, 1.35, 0.78);
  prism.add(oct);
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.022, 12, 48), goldMat);
  ring1.rotation.x = Math.PI * 0.32;
  prism.add(ring1);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.016, 12, 48), warmGlowMat);
  ring2.rotation.y = Math.PI * 0.35;
  ring2.rotation.x = -Math.PI * 0.25;
  prism.add(ring2);

  // 3. Crown (Funny)
  const crown = new THREE.Group();
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.32, 0.24, 28, 1, true), goldMat);
  band.material = goldMat.clone();
  band.material.side = THREE.DoubleSide;
  crown.add(band);
  const baseRim = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.032, 12, 32), goldMat);
  baseRim.rotation.x = Math.PI / 2;
  baseRim.position.y = -0.11;
  crown.add(baseRim);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.24, 10), goldMat);
    spike.position.set(Math.cos(a) * 0.36, 0.2, Math.sin(a) * 0.36);
    crown.add(spike);
    const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 12), i % 2 === 0 ? emeraldGemMat : warmGlowMat);
    pearl.position.set(Math.cos(a) * 0.36, 0.33, Math.sin(a) * 0.36);
    crown.add(pearl);
  }

  // 4. Storybook (Stories)
  const book = new THREE.Group();
  const coverL = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.72, 0.045), leatherMat);
  coverL.position.set(-0.26, 0, 0);
  coverL.rotation.y = 0.22;
  book.add(coverL);
  const coverR = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.72, 0.045), leatherMat);
  coverR.position.set(0.26, 0, 0);
  coverR.rotation.y = -0.22;
  book.add(coverR);
  const pagesL = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.66, 0.06), ivoryMat);
  pagesL.position.set(-0.24, 0, 0.04);
  pagesL.rotation.y = 0.22;
  book.add(pagesL);
  const pagesR = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.66, 0.06), ivoryMat);
  pagesR.position.set(0.24, 0, 0.04);
  pagesR.rotation.y = -0.22;
  book.add(pagesR);
  const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.74, 16), goldMat);
  spine.position.set(0, 0, -0.04);
  book.add(spine);
  book.rotation.x = -0.25;

  // 5. Lantern (Quotes)
  const lantern = new THREE.Group();
  const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.27, 0.09, 6), goldMat);
  lBase.position.y = -0.28;
  lantern.add(lBase);
  const lCore = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.38, 12), warmGlowMat);
  lantern.add(lCore);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.5, 8), goldMat);
    post.position.set(Math.cos(a) * 0.22, -0.02, Math.sin(a) * 0.22);
    lantern.add(post);
  }
  const lCap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.22, 6), goldMat);
  lCap.position.y = 0.32;
  lantern.add(lCap);
  const lLoop = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.018, 10, 24), goldMat);
  lLoop.position.y = 0.46;
  lantern.add(lLoop);

  // 6. Snowglobe (Virtual Gifts)
  const snowglobe = new THREE.Group();
  const sgBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.22, 24), goldMat);
  sgBase.position.y = -0.28;
  snowglobe.add(sgBase);
  const sgGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xeaf7f0,
    transparent: true,
    opacity: 0.38,
    roughness: 0.08,
    metalness: 0.1,
    clearcoat: 1.0,
    depthWrite: false,
  });
  const sgSphere = new THREE.Mesh(new THREE.SphereGeometry(0.38, 28, 20), sgGlassMat);
  sgSphere.position.y = 0.12;
  sgSphere.renderOrder = 3;
  snowglobe.add(sgSphere);
  // Tiny pine inside globe
  const tinyTree = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 8), emeraldGemMat);
  tinyTree.position.set(0, 0.06, 0);
  snowglobe.add(tinyTree);
  const tinyStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), warmGlowMat);
  tinyStar.position.set(0, 0.28, 0);
  snowglobe.add(tinyStar);

  // 7. Golden Key (Virtual Gifts)
  const key = new THREE.Group();
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.042, 12, 24), goldMat);
  bow.position.y = 0.28;
  key.add(bow);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), emeraldGemMat);
  gem.position.y = 0.28;
  key.add(gem);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.62, 14), goldMat);
  shaft.position.y = -0.14;
  key.add(shaft);
  const tooth1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.055, 0.045), goldMat);
  tooth1.position.set(0.09, -0.32, 0);
  key.add(tooth1);
  const tooth2 = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.055, 0.045), goldMat);
  tooth2.position.set(0.07, -0.41, 0);
  key.add(tooth2);
  key.rotation.z = -0.45;

  // 8. Compass / Starburst (Delights)
  const compass = new THREE.Group();
  const cRing = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.045, 16, 36), goldMat);
  compass.add(cRing);
  const cFace = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.06, 32), emeraldGemMat);
  cFace.rotation.x = Math.PI / 2;
  compass.add(cFace);
  const needle = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), warmGlowMat);
  needle.scale.set(0.35, 1.3, 0.25);
  needle.position.z = 0.05;
  compass.add(needle);
  const topLoop = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.02, 10, 20), goldMat);
  topLoop.position.y = 0.44;
  compass.add(topLoop);

  return {
    envelope,
    prism,
    crown,
    book,
    lantern,
    snowglobe,
    key,
    compass,
  };
}

export function createGiftRig(
  initialTheme: GiftWrapTheme,
  maxAnisotropy: number
): GiftRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const root = new THREE.Group();
  const presentGroup = new THREE.Group();
  root.add(presentGroup);

  const boxBaseGroup = new THREE.Group();
  presentGroup.add(boxBaseGroup);

  const lidGroup = new THREE.Group();
  presentGroup.add(lidGroup);

  // Dimensions — balanced heirloom proportions (slightly wide, dignified hatbox-square)
  const BOX_W = 2.16;
  const BOX_H = 1.62;
  const BOX_D = 2.16;
  const WALL_T = 0.11;

  const LID_W = BOX_W + 0.15;
  const LID_D = BOX_D + 0.15;
  const LID_H = 0.46;
  const LID_TOP_T = 0.08;

  const RIBBON_W = 0.34;
  const RIBBON_T = 0.022;

  // Materials
  let currentPaperMaps: WrapPaperMaps = createWrappingPaperMaps(initialTheme, maxAnisotropy);
  const ribbonMaps: RibbonMaps = createGoldRibbonMaps(maxAnisotropy);
  const interiorTex = track(createInteriorSilkTexture(maxAnisotropy));
  let currentTagTex: THREE.CanvasTexture = createGiftTagTexture(
    maxAnisotropy,
    initialTheme.tagLine,
    initialTheme.tagSub,
    initialTheme.paperBase
  );

  const paperMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: currentPaperMaps.map,
      roughnessMap: currentPaperMaps.roughnessMap,
      bumpMap: currentPaperMaps.bumpMap,
      bumpScale: 0.022,
      roughness: 1.0,
      metalness: initialTheme.metalnessPaper,
      clearcoat: initialTheme.clearcoatPaper,
      clearcoatRoughness: 0.22,
      sheen: 0.92,
      sheenRoughness: 0.52,
      sheenColor: new THREE.Color(initialTheme.sheenColor),
    })
  );

  const ribbonMat = track(
    new THREE.MeshPhysicalMaterial({
      color: initialTheme.ribbonColor,
      map: ribbonMaps.map,
      roughnessMap: ribbonMaps.roughnessMap,
      bumpMap: ribbonMaps.bumpMap,
      bumpScale: 0.015,
      roughness: 0.32,
      metalness: initialTheme.metalnessRibbon,
      clearcoat: 0.65,
      clearcoatRoughness: 0.22,
      sheen: 0.55,
      sheenColor: new THREE.Color(initialTheme.ribbonEdgeColor),
      anisotropy: 0.72,
      side: THREE.DoubleSide,
    })
  );

  const goldTrimMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xe3bd64,
      roughness: 0.22,
      metalness: 0.94,
      clearcoat: 0.75,
      anisotropy: 0.8,
    })
  );

  const interiorMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffdf99,
      map: interiorTex,
      roughness: 0.45,
      metalness: 0.45,
      emissive: new THREE.Color(0x805514),
      emissiveIntensity: 0.35,
    })
  );

  const tagMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: currentTagTex,
      roughness: 0.68,
      metalness: 0.08,
      side: THREE.DoubleSide,
    })
  );

  // =========================================================================
  // 1. HOLLOW BASE BOX (4 thick walls + floor + gilt interior lining + piping)
  // =========================================================================
  const bottomY = -BOX_H * 0.5;
  const floorGeo = track(new THREE.BoxGeometry(BOX_W, WALL_T, BOX_D));
  const floorMesh = new THREE.Mesh(floorGeo, paperMat);
  floorMesh.position.y = bottomY + WALL_T * 0.5;
  floorMesh.castShadow = true;
  floorMesh.receiveShadow = true;
  boxBaseGroup.add(floorMesh);

  // Inner gilt silk floor cushion
  const innerFloorGeo = track(new THREE.PlaneGeometry(BOX_W - WALL_T * 2, BOX_D - WALL_T * 2));
  const innerFloor = new THREE.Mesh(innerFloorGeo, interiorMat);
  innerFloor.rotation.x = -Math.PI / 2;
  innerFloor.position.y = bottomY + WALL_T + 0.005;
  boxBaseGroup.add(innerFloor);

  // Front, Back, Left, Right walls (outer velvet, inner gold silk)
  const addWall = (w: number, h: number, d: number, px: number, pz: number, rotY: number) => {
    const outer = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), paperMat);
    outer.position.set(px, 0, pz);
    outer.castShadow = true;
    outer.receiveShadow = true;
    boxBaseGroup.add(outer);

    const lining = new THREE.Mesh(track(new THREE.PlaneGeometry(w - WALL_T * 1.4, h - WALL_T * 0.6)), interiorMat);
    const offset = d * 0.5 + 0.005;
    lining.position.set(
      px - Math.sin(rotY) * offset,
      0.03,
      pz - Math.cos(rotY) * offset
    );
    lining.rotation.y = rotY + Math.PI;
    boxBaseGroup.add(lining);
  };

  addWall(BOX_W, BOX_H, WALL_T, 0, BOX_D * 0.5 - WALL_T * 0.5, 0);
  addWall(BOX_W, BOX_H, WALL_T, 0, -BOX_D * 0.5 + WALL_T * 0.5, Math.PI);
  addWall(WALL_T, BOX_H, BOX_D - WALL_T * 2, BOX_W * 0.5 - WALL_T * 0.5, 0, Math.PI / 2);
  addWall(WALL_T, BOX_H, BOX_D - WALL_T * 2, -BOX_W * 0.5 + WALL_T * 0.5, 0, -Math.PI / 2);

  // Delicate gold lip trim around top opening rim of box base
  const rimThick = 0.028;
  const rimBarFB = track(new THREE.BoxGeometry(BOX_W + 0.016, 0.035, rimThick));
  const rimBarLR = track(new THREE.BoxGeometry(rimThick, 0.035, BOX_D + 0.016));
  const rimY = BOX_H * 0.5 - 0.01;
  [
    [0, rimY, BOX_D * 0.5 - rimThick * 0.3],
    [0, rimY, -BOX_D * 0.5 + rimThick * 0.3],
  ].forEach(([x, y, z]) => {
    const m = new THREE.Mesh(rimBarFB, goldTrimMat);
    m.position.set(x, y, z);
    boxBaseGroup.add(m);
  });
  [
    [BOX_W * 0.5 - rimThick * 0.3, rimY, 0],
    [-BOX_W * 0.5 + rimThick * 0.3, rimY, 0],
  ].forEach(([x, y, z]) => {
    const m = new THREE.Mesh(rimBarLR, goldTrimMat);
    m.position.set(x, y, z);
    boxBaseGroup.add(m);
  });

  // Fine gold vertical corner piping on all 4 corners + subtle bottom plinth trim
  const cornerPipeGeo = track(new THREE.CylinderGeometry(0.022, 0.022, BOX_H + 0.01, 10));
  const halfW = BOX_W * 0.5;
  const halfD = BOX_D * 0.5;
  [
    [halfW, halfD],
    [-halfW, halfD],
    [halfW, -halfD],
    [-halfW, -halfD],
  ].forEach(([cx, cz]) => {
    const pipe = new THREE.Mesh(cornerPipeGeo, goldTrimMat);
    pipe.position.set(cx, 0, cz);
    pipe.castShadow = true;
    boxBaseGroup.add(pipe);
  });

  // Grounding antique gold bottom edge plinth molding
  const baseMoldingGeo = track(new THREE.BoxGeometry(BOX_W + 0.045, 0.048, BOX_D + 0.045));
  const baseMolding = new THREE.Mesh(baseMoldingGeo, goldTrimMat);
  baseMolding.position.y = bottomY + 0.022;
  baseMolding.castShadow = true;
  baseMolding.receiveShadow = true;
  boxBaseGroup.add(baseMolding);

  // =========================================================================
  // 2. SEPARATE OVERHANGING LID ASSEMBLY
  // =========================================================================
  lidGroup.position.set(0, BOX_H * 0.5 - LID_H * 0.28, 0);

  const lidTopGeo = track(new THREE.BoxGeometry(LID_W, LID_TOP_T, LID_D));
  const lidTopMesh = new THREE.Mesh(lidTopGeo, paperMat);
  lidTopMesh.position.y = LID_H * 0.5 - LID_TOP_T * 0.5;
  lidTopMesh.castShadow = true;
  lidTopMesh.receiveShadow = true;
  lidGroup.add(lidTopMesh);

  // Inner gilt underside of lid so it gleams warmly as it pitches back!
  const lidUnderside = new THREE.Mesh(track(new THREE.PlaneGeometry(LID_W - 0.08, LID_D - 0.08)), interiorMat);
  lidUnderside.rotation.x = Math.PI / 2;
  lidUnderside.position.y = LID_H * 0.5 - LID_TOP_T - 0.005;
  lidGroup.add(lidUnderside);

  // Lid 4 skirt walls
  const lWallT = 0.055;
  const skirtFB = track(new THREE.BoxGeometry(LID_W, LID_H - LID_TOP_T, lWallT));
  const skirtLR = track(new THREE.BoxGeometry(lWallT, LID_H - LID_TOP_T, LID_D - lWallT * 2));
  const skirtY = -LID_TOP_T * 0.5;
  [
    [0, skirtY, LID_D * 0.5 - lWallT * 0.5],
    [0, skirtY, -LID_D * 0.5 + lWallT * 0.5],
  ].forEach(([x, y, z]) => {
    const m = new THREE.Mesh(skirtFB, paperMat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    lidGroup.add(m);
  });
  [
    [LID_W * 0.5 - lWallT * 0.5, skirtY, 0],
    [-LID_W * 0.5 + lWallT * 0.5, skirtY, 0],
  ].forEach(([x, y, z]) => {
    const m = new THREE.Mesh(skirtLR, paperMat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    lidGroup.add(m);
  });

  // Subtle gold trim piping around bottom & top corners of lid
  const lidTrimFB = track(new THREE.BoxGeometry(LID_W + 0.025, 0.028, 0.028));
  const lidTrimLR = track(new THREE.BoxGeometry(0.028, 0.028, LID_D + 0.025));
  [
    [0, -LID_H * 0.5 + 0.014, LID_D * 0.5 + 0.004],
    [0, -LID_H * 0.5 + 0.014, -LID_D * 0.5 - 0.004],
    [0, LID_H * 0.5 - 0.008, LID_D * 0.5 + 0.004],
    [0, LID_H * 0.5 - 0.008, -LID_D * 0.5 - 0.004],
  ].forEach(([x, y, z]) => {
    const m = new THREE.Mesh(lidTrimFB, goldTrimMat);
    m.position.set(x, y, z);
    lidGroup.add(m);
  });
  [
    [LID_W * 0.5 + 0.004, -LID_H * 0.5 + 0.014, 0],
    [-LID_W * 0.5 - 0.004, -LID_H * 0.5 + 0.014, 0],
    [LID_W * 0.5 + 0.004, LID_H * 0.5 - 0.008, 0],
    [-LID_W * 0.5 - 0.004, LID_H * 0.5 - 0.008, 0],
  ].forEach(([x, y, z]) => {
    const m = new THREE.Mesh(lidTrimLR, goldTrimMat);
    m.position.set(x, y, z);
    lidGroup.add(m);
  });

  // =========================================================================
  // 3. UNWRAPPABLE VERTICAL SIDE RIBBON STRAPS (pivoted near bottom edge)
  // =========================================================================
  const sideStrapGeo = track(createCurvedStrapGeometry(RIBBON_W, BOX_H - 0.14, RIBBON_T));
  const sideRibbonFlaps: RibbonFlapHandle[] = [];

  const attachSideFlap = (
    px: number,
    pz: number,
    rotY: number,
    axis: 'x' | 'z',
    sign: number
  ) => {
    const pivot = new THREE.Group();
    pivot.position.set(px, bottomY + 0.03, pz);
    const mesh = new THREE.Mesh(sideStrapGeo, ribbonMat);
    mesh.rotation.y = rotY;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    pivot.add(mesh);
    boxBaseGroup.add(pivot);
    sideRibbonFlaps.push({
      pivot,
      axis,
      sign,
      basePos: pivot.position.clone(),
      baseRotX: 0,
      baseRotZ: 0,
    });
  };

  attachSideFlap(0, BOX_D * 0.5 + 0.004, 0, 'x', 1); // front peels forward (+Z)
  attachSideFlap(0, -BOX_D * 0.5 - 0.004, Math.PI, 'x', -1); // back peels backward (-Z)
  attachSideFlap(BOX_W * 0.5 + 0.004, 0, Math.PI / 2, 'z', -1); // right peels right (+X)
  attachSideFlap(-BOX_W * 0.5 - 0.004, 0, -Math.PI / 2, 'z', 1); // left peels left (-X)

  // =========================================================================
  // 4. LID CROSS-BANDS (move with lid & loosen subtly during Stage 3)
  // =========================================================================
  const lidRibbonMeshes: THREE.Mesh[] = [];
  const topBandX = new THREE.Mesh(
    track(new THREE.BoxGeometry(LID_W + 0.032, 0.026, RIBBON_W)),
    ribbonMat
  );
  topBandX.position.y = LID_H * 0.5 + 0.014;
  topBandX.castShadow = true;
  lidGroup.add(topBandX);
  lidRibbonMeshes.push(topBandX);

  const topBandZ = new THREE.Mesh(
    track(new THREE.BoxGeometry(RIBBON_W, 0.03, LID_D + 0.032)),
    ribbonMat
  );
  topBandZ.position.y = LID_H * 0.5 + 0.016;
  topBandZ.castShadow = true;
  lidGroup.add(topBandZ);
  lidRibbonMeshes.push(topBandZ);

  // Short skirt ribbon drops hugging all 4 lid sides
  const lidDropGeo = track(new THREE.BoxGeometry(RIBBON_W, LID_H + 0.028, 0.028));
  const addLidDrop = (px: number, pz: number, rotY: number) => {
    const m = new THREE.Mesh(lidDropGeo, ribbonMat);
    m.position.set(px, 0.012, pz);
    m.rotation.y = rotY;
    m.castShadow = true;
    lidGroup.add(m);
    lidRibbonMeshes.push(m);
  };
  addLidDrop(0, LID_D * 0.5 + 0.012, 0);
  addLidDrop(0, -LID_D * 0.5 - 0.012, Math.PI);
  addLidDrop(LID_W * 0.5 + 0.012, 0, Math.PI / 2);
  addLidDrop(-LID_W * 0.5 - 0.012, 0, -Math.PI / 2);

  // =========================================================================
  // 5. COUTURE SCULPTED DIMENSIONAL GOLDEN BOW
  // =========================================================================
  const bowGroup = new THREE.Group();
  bowGroup.position.set(0, LID_H * 0.5 + 0.025, 0);
  lidGroup.add(bowGroup);

  const outerLoopGeo = track(createSculptedBowLoopGeometry(0.86, 0.52, 0.34, 0.022));
  const innerLoopGeo = track(createSculptedBowLoopGeometry(0.62, 0.48, 0.28, 0.02));
  const bowLoops: BowLoopHandle[] = [];

  // 8 lush outer loops arranged around rosette
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 + (i % 2 === 0 ? 0.04 : -0.05);
    const tiltZ = i % 2 === 0 ? 0.14 : 0.28;
    const tiltX = Math.sin(i * 1.7) * 0.08;
    const mesh = new THREE.Mesh(outerLoopGeo, ribbonMat);
    mesh.rotation.order = 'YXZ';
    mesh.rotation.y = angle;
    mesh.rotation.z = tiltZ;
    mesh.rotation.x = tiltX;
    mesh.position.y = 0.03;
    const sc = 0.94 + (i % 3) * 0.06;
    mesh.scale.setScalar(sc);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    bowGroup.add(mesh);
    bowLoops.push({
      mesh,
      baseRotX: tiltX,
      baseRotZ: tiltZ,
      baseScale: sc,
      phase: i * 0.85,
    });
  }

  // 4 lush upright inner loops layered higher for couture fullness
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2 + Math.PI / 8;
    const tiltZ = 0.42;
    const tiltX = 0.06;
    const mesh = new THREE.Mesh(innerLoopGeo, ribbonMat);
    mesh.rotation.order = 'YXZ';
    mesh.rotation.y = angle;
    mesh.rotation.z = tiltZ;
    mesh.rotation.x = tiltX;
    mesh.position.y = 0.1;
    const sc = 0.96 + (i % 2) * 0.05;
    mesh.scale.setScalar(sc);
    mesh.castShadow = true;
    bowGroup.add(mesh);
    bowLoops.push({
      mesh,
      baseRotX: tiltX,
      baseRotZ: tiltZ,
      baseScale: sc,
      phase: i * 1.4 + 0.5,
    });
  }

  // Center silk knot cushion / gold clasp
  const knotGeo = track(new THREE.SphereGeometry(0.19, 24, 18));
  knotGeo.scale(1.15, 0.82, 1.05);
  const knotMesh = new THREE.Mesh(knotGeo, goldTrimMat);
  knotMesh.position.y = 0.12;
  knotMesh.castShadow = true;
  bowGroup.add(knotMesh);

  // Two sculpted S-curved swallowtail ribbon tails draping across lid & over front rim
  const tailGeoA = track(
    createRibbonTailGeometry(
      [
        new THREE.Vector3(0.05, 0.09, 0.06),
        new THREE.Vector3(0.42, 0.06, 0.48),
        new THREE.Vector3(0.76, 0.03, 0.92),
        new THREE.Vector3(0.92, -0.05, 1.18),
        new THREE.Vector3(0.98, -0.34, 1.24),
        new THREE.Vector3(1.06, -0.58, 1.28),
      ],
      0.24,
      0.34,
      0.14
    )
  );
  const tailGeoB = track(
    createRibbonTailGeometry(
      [
        new THREE.Vector3(-0.04, 0.08, 0.08),
        new THREE.Vector3(-0.34, 0.05, 0.52),
        new THREE.Vector3(-0.56, 0.025, 0.96),
        new THREE.Vector3(-0.62, -0.08, 1.2),
        new THREE.Vector3(-0.68, -0.32, 1.24),
        new THREE.Vector3(-0.74, -0.52, 1.3),
      ],
      0.22,
      0.31,
      0.13
    )
  );

  const bowTails: THREE.Mesh[] = [];
  const tailMeshA = new THREE.Mesh(tailGeoA, ribbonMat);
  tailMeshA.castShadow = true;
  bowGroup.add(tailMeshA);
  bowTails.push(tailMeshA);

  const tailMeshB = new THREE.Mesh(tailGeoB, ribbonMat);
  tailMeshB.castShadow = true;
  bowGroup.add(tailMeshB);
  bowTails.push(tailMeshB);

  // Hanging Heirloom Gift Tag ("For You") suspended on fine golden cord
  const tagPivot = new THREE.Group();
  tagPivot.position.set(0.28, 0.09, 0.34);
  bowGroup.add(tagPivot);

  const cordCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.16, -0.02, 0.34),
    new THREE.Vector3(0.22, -0.06, 0.72),
    new THREE.Vector3(0.24, -0.22, 0.86),
  ]);
  const cordMesh = new THREE.Mesh(
    track(new THREE.TubeGeometry(cordCurve, 18, 0.009, 6, false)),
    goldTrimMat
  );
  tagPivot.add(cordMesh);

  const tagCard = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.62, 0.014)), tagMat);
  tagCard.position.set(0.24, -0.5, 0.88);
  tagCard.rotation.set(-0.08, 0.24, -0.14);
  tagCard.castShadow = true;
  tagPivot.add(tagCard);

  // Tiny hanging brass jingle bells on the bow (shown on selected gift styles)
  const bellsGroup = new THREE.Group();
  bellsGroup.position.set(-0.26, 0.08, 0.3);
  bellsGroup.visible = initialTheme.hasBells;
  bowGroup.add(bellsGroup);

  const bellCord = new THREE.Mesh(
    track(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(-0.14, 0.01, 0.32),
          new THREE.Vector3(-0.24, -0.14, 0.72),
          new THREE.Vector3(-0.28, -0.34, 0.82),
        ]),
        16,
        0.008,
        6,
        false
      )
    ),
    goldTrimMat
  );
  bellsGroup.add(bellCord);

  const bellGeo = track(new THREE.SphereGeometry(0.115, 16, 14));
  const bellCollarGeo = track(new THREE.TorusGeometry(0.115, 0.018, 8, 20));
  [
    [-0.22, -0.44, 0.84],
    [-0.36, -0.39, 0.78],
  ].forEach(([bx, by, bz]) => {
    const b = new THREE.Mesh(bellGeo, goldTrimMat);
    b.position.set(bx, by, bz);
    b.castShadow = true;
    bellsGroup.add(b);
    const rim = new THREE.Mesh(bellCollarGeo, goldTrimMat);
    rim.position.set(bx, by, bz);
    rim.rotation.x = Math.PI / 2;
    bellsGroup.add(rim);
  });

  // Front antique gold wax seal medallion mounted on front ribbon crossing
  const waxSealGroup = new THREE.Group();
  waxSealGroup.position.set(0, 0.08, BOX_D * 0.5 + 0.036);
  waxSealGroup.visible = initialTheme.hasWaxSeal;
  boxBaseGroup.add(waxSealGroup);

  const sealRim = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.195, 0.032, 24)), goldTrimMat);
  sealRim.rotation.x = Math.PI / 2;
  waxSealGroup.add(sealRim);
  const sealCore = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.135, 0.135, 0.04, 20)),
    track(
      new THREE.MeshPhysicalMaterial({
        color: 0x7b1420,
        roughness: 0.42,
        metalness: 0.15,
        clearcoat: 0.65,
      })
    )
  );
  sealCore.rotation.x = Math.PI / 2;
  waxSealGroup.add(sealCore);

  // Nested miniature golden wrapped present (rises inside box for 'nested' gifts!)
  const nestedBoxGroup = new THREE.Group();
  nestedBoxGroup.position.set(0, 0.2, 0);
  nestedBoxGroup.visible = false;
  boxBaseGroup.add(nestedBoxGroup);

  const miniRubyMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x8e1625,
      roughness: 0.35,
      metalness: 0.35,
      clearcoat: 0.7,
    })
  );
  const miniBody = new THREE.Mesh(track(new THREE.BoxGeometry(0.76, 0.62, 0.76)), goldTrimMat);
  miniBody.castShadow = true;
  nestedBoxGroup.add(miniBody);
  const miniBandA = new THREE.Mesh(track(new THREE.BoxGeometry(0.78, 0.64, 0.12)), miniRubyMat);
  nestedBoxGroup.add(miniBandA);
  const miniBandB = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.64, 0.78)), miniRubyMat);
  nestedBoxGroup.add(miniBandB);
  const miniKnot = new THREE.Mesh(track(new THREE.TorusKnotGeometry(0.14, 0.045, 36, 8)), miniRubyMat);
  miniKnot.position.y = 0.36;
  miniKnot.rotation.x = Math.PI / 2;
  nestedBoxGroup.add(miniKnot);

  // =========================================================================
  // 6. INNER MAGIC GLOW & VOLUMETRIC RISING LIGHT SHAFT
  // =========================================================================
  const innerGlowLight = new THREE.PointLight(0xffcf6e, 0, 9.5, 1.5);
  innerGlowLight.position.set(0, 0.35, 0);
  boxBaseGroup.add(innerGlowLight);

  const lightShaftUniforms = {
    uTime: { value: 0 },
    uIntensity: { value: 0 },
  };
  const lightShaftMat = track(
    new THREE.ShaderMaterial({
      uniforms: lightShaftUniforms,
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          vUv = uv;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uIntensity;
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          // Vertical soft rise & fade at top
          float vert = smoothstep(0.0, 0.16, vUv.y) * pow(1.0 - vUv.y, 1.45);
          // Soft edges (fresnel fade so cone edges vanish seamlessly)
          float edge = pow(abs(dot(vNormal, vViewDir)), 1.35);
          // Subtle drifting vertical light streaks
          float streak = 0.72 + 0.28 * sin(vUv.x * 25.13 + uTime * 1.1) * cos(vUv.y * 9.0 - uTime * 0.9);
          vec3 col = mix(vec3(1.0, 0.84, 0.42), vec3(1.0, 0.96, 0.82), vUv.y);
          float alpha = vert * edge * streak * uIntensity * 0.48;
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    })
  );

  const lightShaftGeo = track(new THREE.CylinderGeometry(1.75, 0.86, 4.2, 32, 1, true));
  lightShaftGeo.translate(0, 2.1, 0);
  const lightShaftMesh = new THREE.Mesh(lightShaftGeo, lightShaftMat);
  lightShaftMesh.position.set(0, BOX_H * 0.35, 0);
  lightShaftMesh.visible = false;
  lightShaftMesh.renderOrder = 2;
  boxBaseGroup.add(lightShaftMesh);

  // =========================================================================
  // 7. 3D SURPRISE ARTIFACTS (Rise physically out of box during Stage 5)
  // =========================================================================
  const artifactRoot = new THREE.Group();
  artifactRoot.position.set(0, 0.25, 0);
  artifactRoot.visible = false;
  boxBaseGroup.add(artifactRoot);

  const artifacts = buildArtifactMeshes(goldTrimMat);
  (Object.values(artifacts) as THREE.Group[]).forEach((g) => {
    g.visible = false;
    artifactRoot.add(g);
  });

  // =========================================================================
  // 8. SIMPLIFIED INVISIBLE HITBOX FOR FAST RAYCASTING
  // =========================================================================
  const hitboxMat = track(new THREE.MeshBasicMaterial({ visible: false }));
  const hitboxGeo = track(new THREE.BoxGeometry(LID_W + 0.45, BOX_H + LID_H + 0.95, LID_D + 0.45));
  const hitboxMesh = new THREE.Mesh(hitboxGeo, hitboxMat);
  hitboxMesh.position.y = 0.25;
  hitboxMesh.userData.isPresentHitbox = true;
  presentGroup.add(hitboxMesh);

  let themeBoxScale: [number, number, number] = [...initialTheme.boxScale];

  const applyBowStyle = (style: GiftWrapTheme['bowStyle']) => {
    bowLoops.forEach((loop, idx) => {
      const isInner = idx >= 8;
      if (style === 'classic') {
        // Sleek wide classic double-ribbon look
        loop.mesh.visible = idx === 0 || idx === 2 || idx === 4 || idx === 6 || idx === 8 || idx === 10;
        loop.mesh.scale.setScalar(isInner ? 0.92 : 1.08);
      } else if (style === 'pom') {
        // Tight lush festive rosette pom
        loop.mesh.visible = true;
        loop.mesh.scale.setScalar(isInner ? 1.06 : 0.84);
      } else {
        // Full couture rosette
        loop.mesh.visible = true;
        loop.mesh.scale.setScalar(loop.baseScale);
      }
    });
  };
  applyBowStyle(initialTheme.bowStyle);

  // Theme swapper (for fresh wrapped gifts!)
  const applyTheme = (theme: GiftWrapTheme) => {
    const nextMaps = createWrappingPaperMaps(theme, maxAnisotropy);
    paperMat.map = nextMaps.map;
    paperMat.roughnessMap = nextMaps.roughnessMap;
    paperMat.bumpMap = nextMaps.bumpMap;
    paperMat.metalness = theme.metalnessPaper;
    paperMat.clearcoat = theme.clearcoatPaper;
    paperMat.sheenColor.setHex(theme.sheenColor);
    paperMat.needsUpdate = true;

    ribbonMat.color.setHex(theme.ribbonColor);
    ribbonMat.sheenColor.setHex(theme.ribbonEdgeColor);
    ribbonMat.metalness = theme.metalnessRibbon;
    ribbonMat.needsUpdate = true;

    const nextTag = createGiftTagTexture(maxAnisotropy, theme.tagLine, theme.tagSub, theme.paperBase);
    tagMat.map = nextTag;
    tagMat.needsUpdate = true;
    currentTagTex.dispose();
    currentTagTex = nextTag;

    interiorMat.color.setHex(theme.interiorColor === 0x3b2a10 ? 0xffdf99 : 0xf4cf84);

    bellsGroup.visible = theme.hasBells;
    waxSealGroup.visible = theme.hasWaxSeal;
    themeBoxScale = [...theme.boxScale];
    applyBowStyle(theme.bowStyle);

    currentPaperMaps.dispose();
    currentPaperMaps = nextMaps;
  };

  const setActiveArtifact = (kind: NonNullable<Surprise['artifact']>) => {
    (Object.keys(artifacts) as Array<NonNullable<Surprise['artifact']>>).forEach((k) => {
      artifacts[k].visible = k === kind;
    });
  };

  return {
    root,
    presentGroup,
    boxBaseGroup,
    lidGroup,
    bowGroup,
    tagPivot,
    bellsGroup,
    waxSealGroup,
    nestedBoxGroup,
    hitboxMesh,
    sideRibbonFlaps,
    lidRibbonMeshes,
    bowLoops,
    bowTails,
    innerGlowLight,
    lightShaftMesh,
    lightShaftUniforms,
    artifactRoot,
    artifacts,
    get themeBoxScale() {
      return themeBoxScale;
    },
    applyTheme,
    setActiveArtifact,
    dispose: () => {
      currentPaperMaps.dispose();
      currentTagTex.dispose();
      ribbonMaps.dispose();
      disposables.forEach((d) => d.dispose());
    },
  };
}
