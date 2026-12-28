import * as THREE from 'three';
import { createContactShadowTexture, createSoftGlowTexture } from './textures';

export type EasterEggKind = 'snowman' | 'star' | 'ornament' | 'underbox';

export interface EasterEggRig {
  group: THREE.Group;
  interactables: THREE.Object3D[];
  triggerReaction: (kind: EasterEggKind) => void;
  setLayout: (aspect: number) => void;
  update: (time: number, dt: number, giftPresentY: number) => void;
  dispose: () => void;
}

export function createEasterEggs(): EasterEggRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const group = new THREE.Group();
  const interactables: THREE.Object3D[] = [];

  const glowTex = track(createSoftGlowTexture());
  const shadowTex = track(createContactShadowTexture());

  const snowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe9f0ed,
      roughness: 0.88,
      metalness: 0.02,
    })
  );
  const coalMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x161b19,
      roughness: 0.72,
      metalness: 0.1,
    })
  );
  const carrotMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xc96426,
      roughness: 0.76,
    })
  );
  const scarfMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x0e5b41,
      roughness: 0.84,
      sheen: 0.8,
      sheenColor: new THREE.Color(0x3ba882),
    })
  );
  const goldMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xebca70,
      roughness: 0.2,
      metalness: 0.94,
      clearcoat: 0.8,
    })
  );
  const twigMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b2818,
      roughness: 0.95,
    })
  );
  const paperNoteMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf7eed8,
      roughness: 0.65,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })
  );

  // =========================================================================
  // 1. MISCHIEVOUS LITTLE SNOWMAN (left-back flank of snowy estate)
  // =========================================================================
  const snowmanPivot = new THREE.Group();
  snowmanPivot.position.set(-2.55, -1.42, -2.55);
  snowmanPivot.rotation.y = 0.48;
  group.add(snowmanPivot);

  const smShadow = new THREE.Mesh(
    track(new THREE.PlaneGeometry(1.4, 1.4)),
    track(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
      })
    )
  );
  smShadow.rotation.x = -Math.PI / 2;
  smShadow.position.y = 0.015;
  snowmanPivot.add(smShadow);

  const smBodyGroup = new THREE.Group();
  snowmanPivot.add(smBodyGroup);

  const bottomBall = new THREE.Mesh(track(new THREE.SphereGeometry(0.42, 18, 14)), snowMat);
  bottomBall.position.y = 0.38;
  bottomBall.castShadow = true;
  smBodyGroup.add(bottomBall);

  const midBall = new THREE.Mesh(track(new THREE.SphereGeometry(0.31, 18, 14)), snowMat);
  midBall.position.y = 0.92;
  midBall.castShadow = true;
  smBodyGroup.add(midBall);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.34, 0);
  smBodyGroup.add(headGroup);

  const headBall = new THREE.Mesh(track(new THREE.SphereGeometry(0.22, 16, 12)), snowMat);
  headBall.castShadow = true;
  headGroup.add(headBall);

  // Coal eyes & buttons
  [-0.07, 0.07].forEach((ex) => {
    const eye = new THREE.Mesh(track(new THREE.SphereGeometry(0.028, 10, 8)), coalMat);
    eye.position.set(ex, 0.04, 0.195);
    headGroup.add(eye);
  });
  [0.82, 0.95, 1.08].forEach((by) => {
    const btn = new THREE.Mesh(track(new THREE.SphereGeometry(0.026, 8, 8)), coalMat);
    btn.position.set(0, by, 0.295);
    smBodyGroup.add(btn);
  });

  // Carrot nose
  const nose = new THREE.Mesh(track(new THREE.ConeGeometry(0.036, 0.2, 8)), carrotMat);
  nose.rotation.x = Math.PI / 2 + 0.06;
  nose.position.set(0, -0.01, 0.28);
  headGroup.add(nose);

  // Cozy emerald wool scarf
  const scarfRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.23, 0.055, 10, 22)), scarfMat);
  scarfRing.rotation.x = Math.PI / 2;
  scarfRing.position.y = 1.15;
  smBodyGroup.add(scarfRing);

  const scarfTail = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 0.34, 0.04)), scarfMat);
  scarfTail.position.set(0.15, 0.98, 0.18);
  scarfTail.rotation.z = -0.22;
  smBodyGroup.add(scarfTail);

  // Gold-banded tiny top hat (tilted cheekily!)
  const hatGroup = new THREE.Group();
  hatGroup.position.set(0.03, 0.2, 0);
  hatGroup.rotation.z = -0.14;
  headGroup.add(hatGroup);
  const hatBrim = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 18)), coalMat);
  hatGroup.add(hatBrim);
  const hatBand = new THREE.Mesh(track(new THREE.CylinderGeometry(0.152, 0.152, 0.06, 16)), goldMat);
  hatBand.position.y = 0.045;
  hatGroup.add(hatBand);
  const hatCrown = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.15, 0.25, 16)), coalMat);
  hatCrown.position.y = 0.14;
  hatGroup.add(hatCrown);

  // Twig arms on shoulder pivots for expressive waving
  const armLPivot = new THREE.Group();
  armLPivot.position.set(-0.26, 1.02, 0.04);
  smBodyGroup.add(armLPivot);
  const armL = new THREE.Mesh(track(new THREE.CylinderGeometry(0.016, 0.022, 0.42, 6)), twigMat);
  armL.position.set(-0.15, -0.05, 0);
  armL.rotation.z = 1.1;
  armLPivot.add(armL);

  const armRPivot = new THREE.Group();
  armRPivot.position.set(0.26, 1.02, 0.04);
  smBodyGroup.add(armRPivot);
  const armR = new THREE.Mesh(track(new THREE.CylinderGeometry(0.016, 0.022, 0.42, 6)), twigMat);
  armR.position.set(0.15, 0.05, 0);
  armR.rotation.z = -0.85;
  armRPivot.add(armR);

  // Snowman hitbox
  const smHit = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.05, 1.85, 1.05)),
    track(new THREE.MeshBasicMaterial({ visible: false }))
  );
  smHit.position.y = 0.92;
  smHit.userData.easterEgg = 'snowman' satisfies EasterEggKind;
  snowmanPivot.add(smHit);
  interactables.push(smHit);

  // =========================================================================
  // 2. HIDDEN WISHING STAR (high upper-left emerald night sky)
  // =========================================================================
  const starGroup = new THREE.Group();
  starGroup.position.set(-3.2, 2.02, -5.2);
  group.add(starGroup);

  const starMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xfff3cb,
    })
  );
  const starGeo = track(new THREE.OctahedronGeometry(0.14, 0));
  const starMesh = new THREE.Mesh(starGeo, starMat);
  starMesh.scale.set(0.85, 1.25, 0.85);
  starGroup.add(starMesh);

  const starHaloMat = track(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffe28f,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const starHalo = new THREE.Sprite(starHaloMat);
  starHalo.scale.setScalar(1.05);
  starGroup.add(starHalo);

  const starHit = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.62, 10, 8)),
    track(new THREE.MeshBasicMaterial({ visible: false }))
  );
  starHit.userData.easterEgg = 'star' satisfies EasterEggKind;
  starGroup.add(starHit);
  interactables.push(starHit);

  // =========================================================================
  // 3. SECRET NOTE TUCKED BENEATH THE PRESENT
  // =========================================================================
  const underNoteGroup = new THREE.Group();
  underNoteGroup.position.set(0.72, -1.36, 1.12);
  underNoteGroup.rotation.set(-Math.PI / 2, 0.25, 0.16);
  group.add(underNoteGroup);

  const noteCard = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.34, 0.014)), paperNoteMat);
  underNoteGroup.add(noteCard);

  const noteSeal = new THREE.Mesh(track(new THREE.CylinderGeometry(0.055, 0.058, 0.022, 14)), goldMat);
  noteSeal.rotation.x = Math.PI / 2;
  noteSeal.position.set(0, 0, 0.012);
  underNoteGroup.add(noteSeal);

  const noteHit = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.78, 0.56, 0.18)),
    track(new THREE.MeshBasicMaterial({ visible: false }))
  );
  noteHit.userData.easterEgg = 'underbox' satisfies EasterEggKind;
  underNoteGroup.add(noteHit);
  interactables.push(noteHit);

  // Reaction timers & spontaneous snowman personality timers
  let smHop = 0;
  let starPulse = 0;
  let notePop = 0;
  let smIdleAction: 'none' | 'wave' | 'hatTip' | 'lookAround' = 'none';
  let smActionTimer = 0;
  let smNextActionIn = 3.5;

  const triggerReaction = (kind: EasterEggKind) => {
    if (kind === 'snowman') {
      smHop = 1.0;
      smIdleAction = 'hatTip';
      smActionTimer = 1.6;
    } else if (kind === 'star') starPulse = 1.0;
    else if (kind === 'underbox') notePop = 1.0;
  };

  const setLayout = (aspect: number) => {
    if (aspect < 0.72) {
      snowmanPivot.position.set(-1.35, -1.42, -3.5);
      snowmanPivot.scale.setScalar(0.68);
      starGroup.position.set(-1.1, 2.35, -5.2);
      underNoteGroup.position.set(0.55, -1.36, 1.0);
    } else if (aspect < 1.1) {
      snowmanPivot.position.set(-2.15, -1.42, -2.9);
      snowmanPivot.scale.setScalar(0.78);
      starGroup.position.set(-2.3, 2.08, -5.2);
      underNoteGroup.position.set(0.66, -1.36, 1.08);
    } else {
      snowmanPivot.position.set(-2.75, -1.42, -2.45);
      snowmanPivot.scale.setScalar(0.86);
      starGroup.position.set(-3.35, 2.0, -5.2);
      underNoteGroup.position.set(0.74, -1.36, 1.12);
    }
  };

  const update = (time: number, dt: number, giftPresentY: number) => {
    // Spontaneous snowman personality cycle
    if (smActionTimer > 0) {
      smActionTimer = Math.max(0, smActionTimer - dt);
      if (smActionTimer === 0) {
        smIdleAction = 'none';
        smNextActionIn = 5.5 + Math.random() * 5.0;
      }
    } else {
      smNextActionIn -= dt;
      if (smNextActionIn <= 0) {
        const actions: Array<'wave' | 'hatTip' | 'lookAround'> = ['wave', 'hatTip', 'lookAround'];
        smIdleAction = actions[Math.floor(Math.random() * actions.length)];
        smActionTimer = smIdleAction === 'lookAround' ? 2.8 : 2.1;
      }
    }

    // Snowman subtle sway, excited hop, head turn, hat tip & friendly wave!
    if (smHop > 0) smHop = Math.max(0, smHop - dt * 1.6);
    const hopY = Math.sin(smHop * Math.PI * 2) * Math.max(0, smHop) * 0.34;
    smBodyGroup.position.y = Math.max(0, hopY);
    smBodyGroup.rotation.z = Math.sin(time * 0.9) * 0.025 + Math.sin(smHop * Math.PI * 5) * 0.12 * smHop;

    const actionEnv = smActionTimer > 0 ? Math.sin(Math.min(1, smActionTimer / 2.1) * Math.PI) : 0;
    const isWaving = smIdleAction === 'wave' || smHop > 0;
    const isHatTip = smIdleAction === 'hatTip';
    const isLooking = smIdleAction === 'lookAround';

    // Right arm waves warmly on idle cue or click
    armRPivot.rotation.z =
      Math.sin(time * 1.2) * 0.05 +
      (isWaving ? 0.55 + Math.sin(time * 11.0) * 0.42 * Math.max(actionEnv, smHop) : 0);
    // Left arm gently balances or tips brim
    armLPivot.rotation.z =
      Math.sin(time * 1.1 + 1.2) * 0.04 - (isHatTip ? 0.65 * actionEnv : 0);

    // Curious head turns toward the present and looks softly around
    const targetHeadY = isLooking
      ? Math.sin(time * 1.9) * 0.42
      : Math.sin(time * 0.35) * 0.16;
    const targetHeadZ = isHatTip ? -0.14 * actionEnv : Math.sin(time * 0.65) * 0.06;
    headGroup.rotation.y = THREE.MathUtils.damp(headGroup.rotation.y, targetHeadY, 4.5, dt);
    headGroup.rotation.z = THREE.MathUtils.damp(headGroup.rotation.z, targetHeadZ, 4.5, dt);

    // Cheeky hat tip!
    hatGroup.position.y = 0.2 + (isHatTip ? 0.12 * actionEnv : 0);
    hatGroup.rotation.z = -0.14 + (isHatTip ? 0.36 * actionEnv : Math.sin(time * 0.9) * 0.02);

    // Wishing star gentle twinkle & flare
    if (starPulse > 0) starPulse = Math.max(0, starPulse - dt * 0.9);
    starMesh.rotation.y = time * 0.95;
    starMesh.rotation.z = Math.sin(time * 0.7) * 0.2;
    const sc = 0.85 + Math.sin(time * 2.2) * 0.12 + starPulse * 0.85;
    starMesh.scale.set(0.85 * sc, 1.25 * sc, 0.85 * sc);
    starHaloMat.opacity = 0.58 + Math.sin(time * 2.2) * 0.16 + starPulse * 0.38;
    starHalo.scale.setScalar(0.95 + Math.sin(time * 2.2) * 0.15 + starPulse * 1.1);

    // Subtle shimmer on secret note peeking beneath the box
    if (notePop > 0) notePop = Math.max(0, notePop - dt * 1.2);
    underNoteGroup.position.y = -1.36 + notePop * 0.32 + Math.max(0, giftPresentY) * 0.02;
    underNoteGroup.rotation.z = 0.16 + Math.sin(time * 1.6) * 0.03 + notePop * 0.25;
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
