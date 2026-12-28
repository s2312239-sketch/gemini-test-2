import * as THREE from 'three';
import { PHYSICS, sampleWaveHeight } from '../physics.js';

export function createHarborEnvironment(textures) {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ map: textures.limestone, roughness: 0.88 });
  const copingMat = new THREE.MeshStandardMaterial({ color: 0xefe6d5, roughness: 0.85 });
  const pilingMat = new THREE.MeshStandardMaterial({ color: 0x6b533b, roughness: 0.92 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x263840, roughness: 0.52, metalness: 0.58 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xcab38b, roughness: 0.92 });

  // Main cut-limestone breakwater quay (top surface y = PHYSICS.QUAY_Y = 2.6m)
  const quay = new THREE.Mesh(new THREE.BoxGeometry(17.0, 5.2, 19.0), stoneMat);
  quay.position.set(-5.7, PHYSICS.QUAY_Y - 2.6, 0.5);
  quay.receiveShadow = quay.castShadow = true;
  group.add(quay);

  const coping = new THREE.Mesh(new THREE.BoxGeometry(17.3, 0.26, 19.3), copingMat);
  coping.position.set(-5.7, PHYSICS.QUAY_Y - 0.13, 0.5);
  coping.receiveShadow = true;
  group.add(coping);

  // Subtle chalk cargo staging markings on the quay
  const bayMat = new THREE.MeshBasicMaterial({ color: 0x1e4d58, transparent: true, opacity: 0.26 });
  for (const [bx, bz] of [[-6.1, -2.7], [-7.1, 0.1], [-6.2, 2.9], [-4.4, -4.7], [-4.4, 4.7], [-8.7, -1.3]]) {
    const pad = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.86, 4), bayMat);
    pad.rotation.x = -Math.PI * 0.5;
    pad.rotation.z = Math.PI * 0.25;
    pad.position.set(bx, PHYSICS.QUAY_Y + 0.02, bz);
    group.add(pad);
  }

  // Timber pier pilings + cast-iron bollards with braided rope coils along east face
  const bollardZ = [-6.2, -3.2, 0.0, 3.2, 6.2];
  const mooringAnchors = [];
  for (const pz of bollardZ) {
    const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 4.8, 12), pilingMat);
    piling.position.set(3.05, 0.65, pz); piling.castShadow = true; group.add(piling);
    const ropeCoil = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 8, 14), ropeMat);
    ropeCoil.rotation.x = Math.PI * 0.5; ropeCoil.position.set(3.05, 2.55, pz); group.add(ropeCoil);

    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.48, 12), ironMat);
    bollard.position.set(2.35, PHYSICS.QUAY_Y + 0.24, pz); bollard.castShadow = true; group.add(bollard);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.09, 12), ironMat);
    cap.position.set(2.35, PHYSICS.QUAY_Y + 0.5, pz); group.add(cap);
    if (pz === -3.2 || pz === 3.2) mooringAnchors.push(new THREE.Vector3(2.35, PHYSICS.QUAY_Y + 0.34, pz));
  }

  // Outer mole & weathered coastal lighthouse
  const mole = new THREE.Mesh(new THREE.BoxGeometry(8.5, 4.8, 11.5), stoneMat);
  mole.position.set(-9.6, 0.1, -14.2); mole.receiveShadow = true; group.add(mole);

  const lh = new THREE.Group();
  lh.position.set(-9.6, 2.5, -14.8);
  group.add(lh);
  const lhBase = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.15, 2.2, 14), stoneMat);
  lhBase.position.y = 1.1; lhBase.castShadow = true; lh.add(lhBase);
  const lhShaft = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.75, 7.2, 16), copingMat);
  lhShaft.position.y = 5.6; lhShaft.castShadow = true; lh.add(lhShaft);
  const lhBand = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.56, 1.9, 16), new THREE.MeshStandardMaterial({ color: 0x1e4d58, roughness: 0.72 }));
  lhBand.position.y = 5.6; lh.add(lhBand);
  const gallery = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.48, 0.36, 16), ironMat);
  gallery.position.y = 9.35; lh.add(gallery);
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 1.35, 12), new THREE.MeshStandardMaterial({ color: 0xfff0c9, emissive: 0xd9a855, emissiveIntensity: 0.45, roughness: 0.2 }));
  lantern.position.y = 10.2; lh.add(lantern);
  const dome = new THREE.Mesh(new THREE.ConeGeometry(1.28, 1.15, 12), new THREE.MeshStandardMaterial({ color: 0x3b6e68, roughness: 0.55, metalness: 0.28 }));
  dome.position.y = 11.42; lh.add(dome);

  // Rotating warm lantern beam cones
  const beamPivot = new THREE.Group();
  beamPivot.position.y = 10.2;
  lh.add(beamPivot);
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xf7e3b2, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
  for (const dir of [-1, 1]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.6, 16, 16, 1, true), beamMat);
    cone.rotation.z = dir * Math.PI * 0.5;
    cone.position.x = dir * 8.4;
    beamPivot.add(cone);
  }

  // Flagpole + fluttering maritime pennant on breakwater corner
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 5.2, 8), copingMat);
  pole.position.set(1.9, PHYSICS.QUAY_Y + 2.6, -7.2); pole.castShadow = true; group.add(pole);
  const flagGeo = new THREE.PlaneGeometry(1.95, 0.68, 12, 3);
  flagGeo.translate(0.98, 0, 0);
  const flagMat = new THREE.MeshStandardMaterial({ color: 0x1e4d58, roughness: 0.85, side: THREE.DoubleSide });
  const flag = new THREE.Mesh(flagGeo, flagMat);
  flag.position.set(1.9, PHYSICS.QUAY_Y + 4.75, -7.2);
  group.add(flag);

  // Catenary mooring lines connecting quay bollards to floating barge
  const lineMat = new THREE.LineBasicMaterial({ color: 0xcab38b });
  const mooringLines = mooringAnchors.map(() => {
    const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]);
    const line = new THREE.Line(geo, lineMat);
    group.add(line);
    return line;
  });

  // Animated displaced coastal ocean surface + subtle barge wake ring
  const seaGeo = new THREE.PlaneGeometry(115, 115, 70, 70);
  seaGeo.rotateX(-Math.PI * 0.5);
  const posAttr = seaGeo.attributes.position;
  const colArr = new Float32Array(posAttr.count * 3);
  seaGeo.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
  const seaMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.14, flatShading: true });
  const seaMesh = new THREE.Mesh(seaGeo, seaMat);
  seaMesh.receiveShadow = true;
  group.add(seaMesh);

  const wakeRing = new THREE.Mesh(
    new THREE.RingGeometry(2.3, 2.85, 28),
    new THREE.MeshBasicMaterial({ color: 0xefe6d5, transparent: true, opacity: 0.24, side: THREE.DoubleSide })
  );
  wakeRing.rotation.x = -Math.PI * 0.5;
  group.add(wakeRing);

  const deepC = new THREE.Color(0x163b44), midC = new THREE.Color(0x215562), crestC = new THREE.Color(0x88b4b8);
  const tmpC = new THREE.Color();

  function update(time, seaConfig, bargeState, dt) {
    beamPivot.rotation.y += dt * 0.52;

    // Flutter pennant vertices
    const fp = flagGeo.attributes.position;
    for (let i = 0; i < fp.count; i++) {
      const x = fp.getX(i);
      const flutter = Math.sin(time * 6.5 - x * 3.4) * 0.14 * (x / 1.95);
      fp.setZ(i, flutter);
    }
    fp.needsUpdate = true;
    flagGeo.computeVertexNormals();

    // Update ocean waves and foam crests
    const colAttr = seaGeo.attributes.color;
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i), z = posAttr.getZ(i);
      const y = sampleWaveHeight(x, z, time, seaConfig);
      posAttr.setY(i, y);
      const t = Math.max(0, Math.min(1, (y + 0.45) / 0.95));
      tmpC.copy(deepC).lerp(midC, Math.min(1, t * 1.4));
      if (t > 0.72) tmpC.lerp(crestC, (t - 0.72) * 2.2);
      colAttr.setXYZ(i, tmpC.r, tmpC.g, tmpC.b);
    }
    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
    seaGeo.computeVertexNormals();

    // Update wake ring & mooring lines
    const wakeY = sampleWaveHeight(bargeState.x, bargeState.z, time, seaConfig) + 0.05;
    wakeRing.position.set(bargeState.x, wakeY, bargeState.z);
    wakeRing.scale.set(0.92 + Math.sin(time * 2.2) * 0.05, 1.82 + Math.cos(time * 2.0) * 0.06, 1);

    mooringLines.forEach((line, idx) => {
      const a = mooringAnchors[idx];
      const bPt = new THREE.Vector3(bargeState.x - 1.6, bargeState.y + 0.75, bargeState.z + (idx === 0 ? -3.1 : 3.1));
      const mid = a.clone().lerp(bPt, 0.5);
      mid.y -= 0.72;
      const pts = line.geometry.attributes.position;
      pts.setXYZ(0, a.x, a.y, a.z);
      pts.setXYZ(1, mid.x, mid.y, mid.z);
      pts.setXYZ(2, bPt.x, bPt.y, bPt.z);
      pts.needsUpdate = true;
    });
  }

  return { group, update };
}
