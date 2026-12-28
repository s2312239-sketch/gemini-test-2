import * as THREE from 'three';
import { PHYSICS } from '../physics.js';

function makeCanvasTexture(drawFn, repeatX = 1, repeatY = 1) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  drawFn(cv.getContext('2d'), 256);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

export function createProceduralTextures() {
  const slattedWood = makeCanvasTexture((ctx, s) => {
    ctx.fillStyle = '#B99164';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 32) {
      ctx.fillStyle = y % 64 === 0 ? '#C29A6D' : '#AE8457';
      ctx.fillRect(0, y + 2, s, 28);
      ctx.fillStyle = '#5F4329';
      ctx.fillRect(0, y, s, 3);
      for (let i = 0; i < 16; i++) {
        ctx.fillStyle = 'rgba(72,48,26,0.12)';
        ctx.fillRect((i * 23 + y) % s, y + 5 + (i % 20), 38, 1.5);
      }
    }
  });

  const ribbedIron = makeCanvasTexture((ctx, s) => {
    ctx.fillStyle = '#2B4953';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#EFE6D5';
    ctx.fillRect(0, 96, s, 60);
    ctx.fillStyle = '#1E4D58';
    ctx.fillRect(0, 114, s, 24);
    for (let i = 0; i < 180; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(239,230,213,0.06)' : 'rgba(15,32,38,0.14)';
      ctx.fillRect((i * 37) % s, (i * 53) % s, 14, 2);
    }
  });

  const terracotta = makeCanvasTexture((ctx, s) => {
    ctx.fillStyle = '#A6654B';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 6) {
      ctx.fillStyle = y % 12 === 0 ? 'rgba(239,230,213,0.08)' : 'rgba(68,32,20,0.09)';
      ctx.fillRect(0, y, s, 3);
    }
    ctx.fillStyle = '#EFE6D5';
    ctx.fillRect(0, 94, s, 10);
    ctx.fillRect(0, 110, s, 4);
  });

  const limestone = makeCanvasTexture((ctx, s) => {
    ctx.fillStyle = '#EFE6D5';
    ctx.fillRect(0, 0, s, s);
    for (let row = 0; row < 4; row++) {
      const y = row * 64, off = (row % 2) * 44;
      for (let col = -1; col < 4; col++) {
        ctx.fillStyle = (row + col) % 2 ? '#E7DCC6' : '#F1E8D8';
        ctx.fillRect(col * 86 + off + 3, y + 3, 80, 58);
      }
      ctx.fillStyle = '#BEB29B';
      ctx.fillRect(0, y, s, 3);
    }
    for (let i = 0; i < 240; i++) {
      ctx.fillStyle = 'rgba(120,108,88,0.12)';
      ctx.fillRect((i * 41) % s, (i * 73) % s, 3, 3);
    }
  }, 3, 3);

  const bargeDeck = makeCanvasTexture((ctx, s) => {
    ctx.fillStyle = '#B89268';
    ctx.fillRect(0, 0, s, s);
    for (let x = 0; x < s; x += 24) {
      ctx.fillStyle = x % 48 === 0 ? '#C39E74' : '#AD865C';
      ctx.fillRect(x + 2, 0, 21, s);
      ctx.fillStyle = '#4E3B28';
      ctx.fillRect(x, 0, 2, s);
    }
  }, 2, 4);

  const plimsollHull = makeCanvasTexture((ctx, s) => {
    ctx.fillStyle = '#25434C';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#EFE6D5';
    ctx.fillRect(0, 128, s, 14);
    ctx.fillStyle = '#D94E34';
    ctx.fillRect(0, 142, s, 26);
    ctx.fillStyle = '#183138';
    ctx.fillRect(0, 168, s, 88);
    // Plimsoll ring + load mark ticks
    ctx.strokeStyle = '#EFE6D5';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(128, 136, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(100, 136); ctx.lineTo(156, 136);
    ctx.stroke();
  });

  return { slattedWood, ribbedIron, terracotta, limestone, bargeDeck, plimsollHull };
}

export function createCargoMesh(spec, textures) {
  const [w, h, d] = spec.dimensionsM;
  const g = new THREE.Group();
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x2c3d44, roughness: 0.46, metalness: 0.62 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xcab38b, roughness: 0.9 });

  if (spec.surface === 'slatted_wood') {
    const woodMat = new THREE.MeshStandardMaterial({ map: textures.slattedWood, roughness: 0.82 });
    const core = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, h * 0.92, d * 0.92), woodMat);
    core.castShadow = core.receiveShadow = true;
    g.add(core);
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x9c744c, roughness: 0.85 });
    for (const sy of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.11, 0.11), frameMat);
        b.position.set(0, sy * (h * 0.45), sz * (d * 0.45)); b.castShadow = true; g.add(b);
      }
      for (const sx of [-1, 1]) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, d), frameMat);
        b.position.set(sx * (w * 0.45), sy * (h * 0.45), 0); g.add(b);
      }
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, h, 0.12), frameMat);
      post.position.set(sx * (w * 0.45), 0, sz * (d * 0.45)); g.add(post);
      const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.17, 0.17), ironMat);
      bracket.position.set(sx * (w * 0.45), h * 0.44, sz * (d * 0.45)); g.add(bracket);
    }
  } else if (spec.surface === 'ribbed_iron') {
    const r = w * 0.5;
    const drumMat = new THREE.MeshStandardMaterial({ map: textures.ribbedIron, roughness: 0.44, metalness: 0.52 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 20), drumMat);
    body.castShadow = body.receiveShadow = true; g.add(body);
    for (const ry of [-h * 0.48, -h * 0.16, h * 0.16, h * 0.48]) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(r + 0.015, 0.028, 8, 22), ironMat);
      rib.rotation.x = Math.PI * 0.5; rib.position.y = ry; g.add(rib);
    }
    const bung = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 10), new THREE.MeshStandardMaterial({ color: 0xb69354, metalness: 0.6, roughness: 0.35 }));
    bung.position.set(r * 0.45, h * 0.51, 0); g.add(bung);
  } else if (spec.surface === 'terracotta_clay') {
    const clayMat = new THREE.MeshStandardMaterial({ map: textures.terracotta, roughness: 0.76, metalness: 0.02 });
    const pts = [
      new THREE.Vector2(0.02, -h * 0.5), new THREE.Vector2(0.24, -h * 0.48),
      new THREE.Vector2(0.42, -h * 0.12), new THREE.Vector2(0.41, h * 0.15),
      new THREE.Vector2(0.21, h * 0.36), new THREE.Vector2(0.27, h * 0.48),
      new THREE.Vector2(0.21, h * 0.5)
    ];
    const amphora = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), clayMat);
    amphora.castShadow = amphora.receiveShadow = true; g.add(amphora);
    for (const s of [-1, 1]) {
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.036, 8, 14, Math.PI * 1.1), clayMat);
      handle.position.set(s * 0.25, h * 0.24, 0);
      handle.rotation.z = s > 0 ? -Math.PI * 0.45 : Math.PI * 0.55;
      g.add(handle);
    }
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.032, 8, 18), ropeMat);
    collar.rotation.x = Math.PI * 0.5; collar.position.y = h * 0.34; g.add(collar);
  } else {
    const timberMat = new THREE.MeshStandardMaterial({ map: textures.slattedWood, roughness: 0.84 });
    for (const sz of [-0.21, 0, 0.21]) {
      for (const sy of [-0.14, 0.14]) {
        const spar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.25, 0.21), timberMat);
        spar.position.set(0, sy, sz); spar.castShadow = spar.receiveShadow = true; g.add(spar);
      }
    }
    for (const sx of [-w * 0.34, 0, w * 0.34]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.12, h + 0.03, d + 0.03), ironMat);
      strap.position.x = sx; g.add(strap);
    }
  }
  return g;
}

export function createWoodenBarge(textures) {
  const { beam, length, hullDepth, deckLocalY, gunwaleHeight } = PHYSICS.BARGE;
  const group = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ map: textures.plimsollHull, roughness: 0.72 });
  const deckMat = new THREE.MeshStandardMaterial({ map: textures.bargeDeck, roughness: 0.84 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x7d5d3f, roughness: 0.86 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x222c30, roughness: 0.92 });

  const hull = new THREE.Mesh(new THREE.BoxGeometry(beam, hullDepth, length * 0.86), hullMat);
  hull.position.y = -0.08; hull.castShadow = hull.receiveShadow = true; group.add(hull);

  // Chamfered bow & stern scow rakes
  for (const sz of [-1, 1]) {
    const rake = new THREE.Mesh(new THREE.BoxGeometry(beam * 0.94, hullDepth * 0.78, length * 0.14), hullMat);
    rake.position.set(0, 0.06, sz * (length * 0.45));
    rake.rotation.x = sz * 0.24;
    rake.castShadow = rake.receiveShadow = true;
    group.add(rake);
  }

  const deck = new THREE.Mesh(new THREE.BoxGeometry(beam - 0.26, 0.1, length - 0.34), deckMat);
  deck.position.y = deckLocalY - 0.05; deck.receiveShadow = true; group.add(deck);

  // Timber coaming gunwales + 4 corner mooring bitts
  for (const sx of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.16, gunwaleHeight, length - 0.12), trimMat);
    rail.position.set(sx * (beam * 0.5 - 0.08), deckLocalY + gunwaleHeight * 0.45, 0);
    rail.castShadow = rail.receiveShadow = true; group.add(rail);
  }
  for (const sz of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(beam, gunwaleHeight, 0.16), trimMat);
    rail.position.set(0, deckLocalY + gunwaleHeight * 0.45, sz * (length * 0.5 - 0.08));
    rail.castShadow = true; group.add(rail);
    for (const sx of [-1, 1]) {
      const bitt = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.52, 10), trimMat);
      bitt.position.set(sx * (beam * 0.5 - 0.24), deckLocalY + 0.28, sz * (length * 0.5 - 0.36));
      bitt.castShadow = true; group.add(bitt);
    }
  }

  // Rubber tire fenders along port & starboard rub-rails
  for (const sx of [-1, 1]) {
    for (const fz of [-2.2, 0, 2.2]) {
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.085, 8, 16), rubberMat);
      tire.rotation.y = Math.PI * 0.5;
      tire.position.set(sx * (beam * 0.5 + 0.06), 0.32, fz);
      group.add(tire);
    }
  }
  return group;
}

export function createHarborForeman() {
  const group = new THREE.Group();
  const slickerMat = new THREE.MeshStandardMaterial({ color: 0xc99a3b, roughness: 0.72 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x24343b, roughness: 0.65 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xdfba98, roughness: 0.78 });
  const paddleMat = new THREE.MeshStandardMaterial({ color: 0xefe6d5, roughness: 0.7 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0x1e4d58, roughness: 0.8 });

  for (const sx of [-0.14, 0.14]) {
    const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.46, 10), bootMat);
    boot.position.set(sx, 0.23, 0); boot.castShadow = true; group.add(boot);
  }
  const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.32, 0.76, 12), slickerMat);
  coat.position.y = 0.82; coat.castShadow = true; group.add(coat);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 12), skinMat);
  head.position.y = 1.38; head.castShadow = true; group.add(head);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.12, 12), capMat);
  cap.position.y = 1.52; group.add(cap);
  const brim = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, 0.14), bootMat);
  brim.position.set(0, 1.48, 0.16); group.add(brim);

  function makeArm(side) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.26, 1.12, 0);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.46, 8), slickerMat);
    sleeve.position.y = -0.22; sleeve.castShadow = true; pivot.add(sleeve);
    const paddle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.26, 0.03), paddleMat);
    paddle.position.set(0, -0.54, 0.04); pivot.add(paddle);
    group.add(pivot);
    return pivot;
  }
  const leftArm = makeArm(-1), rightArm = makeArm(1);
  let phase = 0;

  function update(dt, mood) {
    phase += dt * (mood === 'warn' || mood === 'alarm' ? 8.5 : 3.2);
    if (mood === 'cheer') {
      leftArm.rotation.z = -2.45 + Math.sin(phase * 1.4) * 0.28;
      rightArm.rotation.z = 2.45 - Math.sin(phase * 1.4) * 0.28;
      group.position.y = PHYSICS.QUAY_Y + Math.abs(Math.sin(phase * 1.5)) * 0.12;
    } else if (mood === 'warn' || mood === 'alarm') {
      leftArm.rotation.z = -2.1 + Math.sin(phase) * 0.55;
      rightArm.rotation.z = 2.1 + Math.sin(phase) * 0.55;
      group.position.y = PHYSICS.QUAY_Y;
    } else if (mood === 'guide') {
      leftArm.rotation.z = -1.35 + Math.sin(phase) * 0.35;
      rightArm.rotation.z = 0.65 + Math.cos(phase * 0.8) * 0.2;
      group.position.y = PHYSICS.QUAY_Y;
    } else {
      leftArm.rotation.z = -0.25 + Math.sin(phase * 0.5) * 0.08;
      rightArm.rotation.z = 0.25 - Math.sin(phase * 0.5) * 0.08;
      group.position.y = PHYSICS.QUAY_Y;
    }
  }

  return { group, update };
}
