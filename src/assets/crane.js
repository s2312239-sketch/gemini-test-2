import * as THREE from 'three';
import { PHYSICS } from '../physics.js';

const UP = new THREE.Vector3(0, 1, 0);

function addStrut(parent, p1, p2, radius, mat) {
  const dir = new THREE.Vector3().subVectors(p2, p1);
  const len = dir.length();
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 6), mat);
  mesh.position.copy(p1).add(p2).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(UP, dir.normalize());
  mesh.castShadow = true;
  parent.add(mesh);
}

export function createHarborCrane(textures) {
  const group = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x1e4d58, roughness: 0.56, metalness: 0.38 });
  const darkIron = new THREE.MeshStandardMaterial({ color: 0x2a3b42, roughness: 0.48, metalness: 0.55 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xb69354, roughness: 0.36, metalness: 0.68 });
  const stoneMat = new THREE.MeshStandardMaterial({ map: textures.limestone, roughness: 0.88, metalness: 0.04 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0xc9beaa, roughness: 0.92, metalness: 0.02 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xd9e9e7, roughness: 0.16, metalness: 0.25, transparent: true, opacity: 0.78 });
  const vermilionMat = new THREE.MeshStandardMaterial({ color: 0xd94e34, roughness: 0.45, metalness: 0.2 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xcab38b, roughness: 0.92, metalness: 0.0 });

  // Octagonal stone pedestal + cast-iron slewing ring
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.78, 1.05, 8), stoneMat);
  plinth.position.y = PHYSICS.QUAY_Y + 0.52;
  plinth.castShadow = plinth.receiveShadow = true;
  group.add(plinth);

  const slewRing = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.32, 0.34, 16), darkIron);
  slewRing.position.y = PHYSICS.QUAY_Y + 1.22;
  slewRing.castShadow = true;
  group.add(slewRing);

  // Rotating superstructure
  const turret = new THREE.Group();
  turret.position.y = PHYSICS.QUAY_Y + 1.38;
  group.add(turret);

  // Lattice tower mast (height 7.42m -> jib sits at y = 11.4m)
  const mastH = PHYSICS.CRANE.jibHeight - turret.position.y;
  const hw = 0.58;
  const mastCorners = [[-hw, -hw], [hw, -hw], [hw, hw], [-hw, hw]];
  for (const [cx, cz] of mastCorners) {
    addStrut(turret, new THREE.Vector3(cx, 0, cz), new THREE.Vector3(cx, mastH, cz), 0.075, steelMat);
  }
  const bays = 6;
  for (let i = 0; i < bays; i++) {
    const y0 = (i / bays) * mastH, y1 = ((i + 1) / bays) * mastH;
    for (let c = 0; c < 4; c++) {
      const [ax, az] = mastCorners[c], [bx, bz] = mastCorners[(c + 1) % 4];
      addStrut(turret, new THREE.Vector3(ax, y0, az), new THREE.Vector3(bx, y1, bz), 0.04, steelMat);
      addStrut(turret, new THREE.Vector3(ax, y1, az), new THREE.Vector3(bx, y1, bz), 0.045, steelMat);
    }
  }

  // Glazed operator cab mounted near jib shoulder
  const cab = new THREE.Group();
  cab.position.set(1.18, mastH - 1.55, 0.88);
  turret.add(cab);
  const cabBase = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.9, 1.45), steelMat);
  cabBase.position.y = -0.5; cabBase.castShadow = true; cab.add(cabBase);
  const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.92, 1.34), glassMat);
  cabGlass.position.y = 0.36; cab.add(cabGlass);
  const cabRoof = new THREE.Mesh(new THREE.ConeGeometry(1.4, 0.42, 4), darkIron);
  cabRoof.rotation.y = Math.PI * 0.25; cabRoof.position.y = 1.02; cabRoof.castShadow = true; cab.add(cabRoof);
  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.72, 10), brassMat);
  chimney.position.set(-0.52, 1.16, -0.35); cab.add(chimney);

  // Horizontal 13.5m lattice jib along +X and 4.6m counter-jib along -X
  const jibY = mastH;
  const jibLen = 13.5, counterLen = 4.6, jw = 0.48, jh = 0.86;
  const topA = new THREE.Vector3(-counterLen, jibY + jh, 0);
  const topB = new THREE.Vector3(jibLen, jibY + jh * 0.55, 0);
  addStrut(turret, topA, topB, 0.075, steelMat);
  for (const zSign of [-1, 1]) {
    addStrut(turret, new THREE.Vector3(-counterLen, jibY, zSign * jw), new THREE.Vector3(jibLen, jibY, zSign * jw), 0.075, steelMat);
  }
  const jibSegs = 12;
  for (let i = 0; i < jibSegs; i++) {
    const t0 = i / jibSegs, t1 = (i + 1) / jibSegs;
    const x0 = -counterLen + (jibLen + counterLen) * t0;
    const x1 = -counterLen + (jibLen + counterLen) * t1;
    const ty0 = jibY + jh * (1 - 0.45 * t0), ty1 = jibY + jh * (1 - 0.45 * t1);
    for (const s of [-1, 1]) {
      addStrut(turret, new THREE.Vector3(x0, jibY, s * jw), new THREE.Vector3(x1, ty1, 0), 0.038, steelMat);
      addStrut(turret, new THREE.Vector3(x1, jibY, s * jw), new THREE.Vector3(x0, ty0, 0), 0.032, steelMat);
    }
    addStrut(turret, new THREE.Vector3(x1, jibY, -jw), new THREE.Vector3(x1, jibY, jw), 0.04, darkIron);
  }

  // Apex A-frame & twin tension pendants
  const apex = new THREE.Vector3(0, jibY + 2.75, 0);
  addStrut(turret, new THREE.Vector3(-0.55, jibY, -jw), apex, 0.07, steelMat);
  addStrut(turret, new THREE.Vector3(-0.55, jibY, jw), apex, 0.07, steelMat);
  addStrut(turret, apex, new THREE.Vector3(9.4, jibY + jh * 0.7, 0), 0.032, darkIron);
  addStrut(turret, apex, new THREE.Vector3(-counterLen + 0.3, jibY + jh, 0), 0.038, darkIron);

  // Concrete counterweight block with iron lifting lugs
  const cw = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.38, 1.56), concreteMat);
  cw.position.set(-counterLen + 0.85, jibY - 0.58, 0);
  cw.castShadow = cw.receiveShadow = true;
  turret.add(cw);
  for (const lz of [-0.42, 0.42]) {
    const lug = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.04, 8, 14), darkIron);
    lug.position.set(-counterLen + 0.85, jibY + 0.14, lz);
    turret.add(lug);
  }

  // Spinning grooved winch drum on rear platform
  const winchDrum = new THREE.Group();
  winchDrum.position.set(-1.65, jibY + 0.36, 0);
  turret.add(winchDrum);
  const drumCore = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.86, 16), ropeMat);
  drumCore.rotation.x = Math.PI * 0.5; drumCore.castShadow = true; winchDrum.add(drumCore);
  for (const fz of [-0.45, 0.45]) {
    const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.07, 16), brassMat);
    flange.rotation.x = Math.PI * 0.5; flange.position.z = fz; winchDrum.add(flange);
  }

  // Traveling 4-wheel trolley carriage
  const trolley = new THREE.Group();
  trolley.position.set(7.0, jibY - 0.12, 0);
  turret.add(trolley);
  const tFrame = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.24, 1.18), darkIron);
  tFrame.castShadow = true; trolley.add(tFrame);
  for (const wx of [-0.42, 0.42]) {
    for (const wz of [-0.52, 0.52]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.09, 12), brassMat);
      wheel.rotation.x = Math.PI * 0.5; wheel.position.set(wx, 0.13, wz); trolley.add(wheel);
    }
  }

  // Dynamic hoist cable cylinder (world space inside crane group)
  const cableMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1, 8), ropeMat);
  cableMesh.castShadow = true;
  group.add(cableMesh);

  // Forged pulley block + articulated twin grapple jaws + vermilion latch accent
  const hookGroup = new THREE.Group();
  group.add(hookGroup);
  const sheaveBlock = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.48, 0.34), darkIron);
  sheaveBlock.position.y = 0.22; sheaveBlock.castShadow = true; hookGroup.add(sheaveBlock);
  const latchStripe = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.12, 0.37), vermilionMat);
  latchStripe.position.y = 0.22; hookGroup.add(latchStripe);

  const jawLeft = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 8, 14, Math.PI * 1.15), darkIron);
  jawLeft.position.set(-0.08, -0.14, 0); jawLeft.rotation.z = Math.PI * 0.65; hookGroup.add(jawLeft);
  const jawRight = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 8, 14, Math.PI * 1.15), darkIron);
  jawRight.position.set(0.08, -0.14, 0); jawRight.rotation.y = Math.PI; jawRight.rotation.z = Math.PI * 0.65; hookGroup.add(jawRight);

  // Grounded chalk-ring plumb reticle projected onto quay/barge beneath hook
  const reticle = new THREE.Group();
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xefe6d5, transparent: true, opacity: 0.78, side: THREE.DoubleSide });
  const reticleRing = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.44, 28), ringMat);
  reticleRing.rotation.x = -Math.PI * 0.5;
  reticle.add(reticleRing);
  const plumbLine = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 1, 6),
    new THREE.MeshBasicMaterial({ color: 0xefe6d5, transparent: true, opacity: 0.32 })
  );
  group.add(reticle, plumbLine);

  const pStart = new THREE.Vector3(), pEnd = new THREE.Vector3(), pDir = new THREE.Vector3();

  function update(craneState, bargeState, grabbable) {
    turret.rotation.y = -craneState.jibAngle;
    trolley.position.x = craneState.trolleyRadius;
    winchDrum.rotation.z = craneState.winchRotation;

    pStart.set(craneState.pivot.x, craneState.pivot.y - 0.2, craneState.pivot.z);
    pEnd.set(craneState.hook.x, craneState.hook.y + 0.35, craneState.hook.z);
    pDir.subVectors(pEnd, pStart);
    const len = Math.max(0.1, pDir.length());
    cableMesh.scale.set(1, len, 1);
    cableMesh.position.copy(pStart).add(pEnd).multiplyScalar(0.5);
    cableMesh.quaternion.setFromUnitVectors(UP, pDir.normalize());

    hookGroup.position.set(craneState.hook.x, craneState.hook.y, craneState.hook.z);
    hookGroup.rotation.set(craneState.thetaZ, -craneState.jibAngle, -craneState.thetaX);

    const closed = craneState.hookedId !== null;
    const jawAngle = closed ? 0.42 : (grabbable ? 0.78 : 0.62);
    jawLeft.rotation.z = Math.PI * jawAngle;
    jawRight.rotation.z = Math.PI * jawAngle;

    // Position chalk plumb reticle on stone quay or floating barge deck
    const hx = craneState.hook.x, hz = craneState.hook.z;
    const overQuay = hx <= PHYSICS.QUAY_MAX_X && Math.abs(hz) <= 8.5;
    const overBarge = Math.abs(hx - bargeState.x) <= PHYSICS.BARGE.beam * 0.5 && Math.abs(hz - bargeState.z) <= PHYSICS.BARGE.length * 0.5;
    let targetY = 0.08;
    if (overQuay) targetY = PHYSICS.QUAY_Y + 0.04;
    else if (overBarge) targetY = bargeState.y + PHYSICS.BARGE.deckLocalY + 0.06;

    reticle.position.set(hx, targetY, hz);
    const dropH = Math.max(0.1, craneState.hook.y - targetY);
    const s = Math.max(0.55, Math.min(1.45, 0.5 + dropH * 0.09));
    reticle.scale.setScalar(s);
    ringMat.color.setHex(!overQuay && !overBarge ? 0xd94e34 : (grabbable && !closed ? 0xb69354 : 0xefe6d5));
    plumbLine.scale.set(1, dropH, 1);
    plumbLine.position.set(hx, targetY + dropH * 0.5, hz);
    plumbLine.visible = dropH > 0.45;
  }

  return { group, update };
}
