import * as THREE from 'three';

const CAM_PRESETS = [
  { name: 'Harbor Overview', yaw: 0.74, pitch: 0.46, dist: 23.5, target: new THREE.Vector3(2.2, 3.0, -0.5) },
  { name: 'Crane Operator', yaw: 0.36, pitch: 0.62, dist: 16.5, target: new THREE.Vector3(5.6, 2.4, 0.0) },
  { name: 'Plimsoll Deck Profile', yaw: 0.04, pitch: 0.16, dist: 13.8, target: new THREE.Vector3(8.2, 1.35, 0.0) }
];

export function createHarborScene(container) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xdce6e4);
  scene.fog = new THREE.FogExp2(0xdce6e4, 0.0115);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  const camera = new THREE.PerspectiveCamera(42, container.clientWidth / container.clientHeight, 0.25, 180);

  // Warm three-point coastal daylight lighting
  const hemi = new THREE.HemisphereLight(0xeef4f0, 0x265460, 0.85);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff1d6, 2.15);
  sun.position.set(20, 26, 15);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 75;
  const d = 22;
  sun.shadow.camera.left = -d; sun.shadow.camera.right = d;
  sun.shadow.camera.top = d; sun.shadow.camera.bottom = -d;
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  const fill = new THREE.DirectionalLight(0xc2dcd9, 0.45);
  fill.position.set(-18, 10, -14);
  scene.add(fill);

  // Smooth orbit camera state + drag/wheel listeners
  let presetIdx = 0;
  const cur = { yaw: CAM_PRESETS[0].yaw, pitch: CAM_PRESETS[0].pitch, dist: CAM_PRESETS[0].dist, target: CAM_PRESETS[0].target.clone() };
  const goal = { yaw: cur.yaw, pitch: cur.pitch, dist: cur.dist, target: cur.target.clone() };
  let dragging = false, lastX = 0, lastY = 0, shake = 0;

  const onDown = e => { dragging = true; lastX = e.clientX; lastY = e.clientY; };
  const onUp = () => { dragging = false; };
  const onMove = e => {
    if (!dragging) return;
    goal.yaw -= (e.clientX - lastX) * 0.0065;
    goal.pitch = Math.max(0.1, Math.min(1.22, goal.pitch + (e.clientY - lastY) * 0.0055));
    lastX = e.clientX; lastY = e.clientY;
  };
  const onWheel = e => {
    goal.dist = Math.max(9.5, Math.min(34, goal.dist + e.deltaY * 0.014));
  };
  const onResize = () => {
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
  };
  renderer.domElement.addEventListener('pointerdown', onDown);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointermove', onMove);
  renderer.domElement.addEventListener('wheel', onWheel, { passive: true });
  window.addEventListener('resize', onResize);

  // Splash spray & terracotta shard particles
  const particles = [];
  const dropGeo = new THREE.SphereGeometry(0.11, 6, 6);
  const shardGeo = new THREE.BoxGeometry(0.14, 0.08, 0.14);
  const sprayMat = new THREE.MeshStandardMaterial({ color: 0xefe6d5, roughness: 0.4 });
  const shardMat = new THREE.MeshStandardMaterial({ color: 0xa6654b, roughness: 0.8 });

  function spawnBurst(x, y, z, count, isShard) {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(isShard ? shardGeo : dropGeo, isShard ? shardMat : sprayMat);
      m.position.set(x, y + 0.1, z);
      const a = Math.random() * Math.PI * 2, spd = 1.4 + Math.random() * 3.4;
      scene.add(m);
      particles.push({ mesh: m, vx: Math.cos(a) * spd, vy: 2.8 + Math.random() * 3.8, vz: Math.sin(a) * spd, life: 1.0 });
    }
  }

  function setCameraPreset(idx) {
    presetIdx = ((idx % CAM_PRESETS.length) + CAM_PRESETS.length) % CAM_PRESETS.length;
    const p = CAM_PRESETS[presetIdx];
    goal.yaw = p.yaw; goal.pitch = p.pitch; goal.dist = p.dist; goal.target.copy(p.target);
    return p.name;
  }

  function update(dt) {
    const k = Math.min(1, dt * 6.5);
    cur.yaw += (goal.yaw - cur.yaw) * k;
    cur.pitch += (goal.pitch - cur.pitch) * k;
    cur.dist += (goal.dist - cur.dist) * k;
    cur.target.lerp(goal.target, k);

    shake = Math.max(0, shake - dt * 2.6);
    const sx = (Math.random() - 0.5) * shake * 0.32;
    const sy = (Math.random() - 0.5) * shake * 0.24;

    camera.position.set(
      cur.target.x + Math.sin(cur.yaw) * Math.cos(cur.pitch) * cur.dist + sx,
      cur.target.y + Math.sin(cur.pitch) * cur.dist + sy,
      cur.target.z + Math.cos(cur.yaw) * Math.cos(cur.pitch) * cur.dist
    );
    camera.lookAt(cur.target);

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.vy -= 9.81 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.life -= dt * 1.15;
      p.mesh.scale.setScalar(Math.max(0.01, p.life));
      if (p.life <= 0) { scene.remove(p.mesh); particles.splice(i, 1); }
    }
    renderer.render(scene, camera);
  }

  return {
    scene, camera, renderer,
    setCameraPreset,
    cycleCameraPreset: () => setCameraPreset(presetIdx + 1),
    triggerShake: intensity => { shake = Math.min(1, shake + intensity); },
    spawnSplash: (x, y, z, count = 18) => spawnBurst(x, y, z, count, false),
    spawnShards: (x, y, z) => spawnBurst(x, y, z, 16, true),
    update
  };
}
