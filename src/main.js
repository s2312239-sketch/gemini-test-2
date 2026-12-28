import { HarborPhysics, PHYSICS, TIDE_LEVELS } from './physics.js';
import { createHarborScene } from './scene.js';
import { createProceduralTextures, createCargoMesh, createWoodenBarge, createHarborForeman } from './assets/props.js';
import { createHarborCrane } from './assets/crane.js';
import { createHarborEnvironment } from './assets/harbor.js';
import { createHarborUI } from './ui.js';

const viewport = document.getElementById('viewport');
const harborScene = createHarborScene(viewport);
const textures = createProceduralTextures();
const env = createHarborEnvironment(textures);
const crane = createHarborCrane(textures);
const bargeMesh = createWoodenBarge(textures);
const foreman = createHarborForeman();
foreman.group.position.set(1.55, PHYSICS.QUAY_Y, 5.2);
foreman.group.rotation.y = Math.PI * 0.62;

harborScene.scene.add(env.group, crane.group, bargeMesh, foreman.group);

const physics = new HarborPhysics();
let cargoMeshes = new Map();
let mode = 'title';
let levelIndex = 0;
let hoistButtonDir = 0;
const keys = new Set();

const ui = createHarborUI({
  onHoistHold: dir => { hoistButtonDir = dir; },
  onToggleHook: () => { if (mode === 'playing') triggerHook(); },
  onCycleCamera: () => ui.toast(`VIEW: ${harborScene.cycleCameraPreset().toUpperCase()}`),
  onRestart: () => startLevel(levelIndex),
  onOverlayPrimary: () => {
    ui.startAmbience();
    if (mode === 'victory') startLevel((levelIndex + 1) % TIDE_LEVELS.length);
    else startLevel(levelIndex);
  },
  onOverlaySecondary: () => { ui.startAmbience(); startLevel(levelIndex); }
});

function rebuildCargoMeshes() {
  for (const mesh of cargoMeshes.values()) harborScene.scene.remove(mesh);
  cargoMeshes.clear();
  for (const c of physics.cargo) {
    const mesh = createCargoMesh(c.spec, textures);
    harborScene.scene.add(mesh);
    cargoMeshes.set(c.uid, mesh);
  }
}

function startLevel(idx) {
  levelIndex = idx;
  physics.reset(levelIndex);
  rebuildCargoMeshes();
  mode = 'playing';
  ui.hideOverlay();
  ui.renderManifest(physics.level, physics.cargo);
  ui.toast(`TIDE ${physics.level.roman}: ${physics.level.name.toUpperCase()}`);
}

function triggerHook() {
  const res = physics.toggleHook();
  if (!res) { ui.toast('LOWER HOOK CLOSER TO CARGO'); return; }
  ui.playCue('hook', 0.8);
  ui.renderManifest(physics.level, physics.cargo);
}

window.addEventListener('keydown', e => {
  keys.add(e.code);
  if (mode !== 'playing') return;
  if (e.code === 'Space') { e.preventDefault(); triggerHook(); }
  else if (e.code === 'Digit1') ui.toast(`VIEW: ${harborScene.setCameraPreset(0).toUpperCase()}`);
  else if (e.code === 'Digit2') ui.toast(`VIEW: ${harborScene.setCameraPreset(1).toUpperCase()}`);
  else if (e.code === 'Digit3') ui.toast(`VIEW: ${harborScene.setCameraPreset(2).toUpperCase()}`);
  else if (e.code === 'KeyC') ui.toast(`VIEW: ${harborScene.cycleCameraPreset().toUpperCase()}`);
  else if (e.code === 'KeyR') startLevel(levelIndex);
});
window.addEventListener('keyup', e => keys.delete(e.code));

function readInput() {
  if (mode !== 'playing') return { slew: 0, trolley: 0, hoist: 0 };
  const slew = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
  const trolley = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
  const hoistKey = (keys.has('KeyQ') || keys.has('ControlLeft') ? 1 : 0) - (keys.has('KeyE') || keys.has('ShiftLeft') ? 1 : 0);
  return { slew, trolley, hoist: hoistKey || hoistButtonDir };
}

function handlePhysicsEvents() {
  let manifestDirty = false;
  for (const ev of physics.drainEvents()) {
    if (ev.type === 'impact') {
      const matCue = ev.cargo.spec.surface === 'ribbed_iron' ? 'iron' : 'wood';
      ui.playCue(matCue, Math.min(1, ev.speed / 4.5));
      if (ev.speed > 1.8) harborScene.triggerShake(Math.min(0.85, ev.speed * 0.14));
      if (ev.onBarge && ev.speed > 2.2) harborScene.spawnSplash(ev.x, 0.1, ev.z, 10);
      manifestDirty = true;
    } else if (ev.type === 'splash') {
      ui.playCue('splash', 1);
      harborScene.spawnSplash(ev.x, ev.y, ev.z, 26);
      harborScene.triggerShake(0.6);
      manifestDirty = true;
    } else if (ev.type === 'shatter') {
      ui.playCue('shatter', 1);
      harborScene.spawnShards(ev.x, ev.y, ev.z);
      harborScene.triggerShake(0.7);
      const m = cargoMeshes.get(ev.cargo.uid);
      if (m) m.visible = false;
      manifestDirty = true;
    }
  }
  if (manifestDirty) ui.renderManifest(physics.level, physics.cargo);
}

// Initial title diorama
rebuildCargoMeshes();
ui.showOverlay({
  kicker: 'NORTH BREAKWATER · BERTH 04',
  title: 'Swell & Counterweight',
  body: TIDE_LEVELS[0].brief,
  primaryLabel: 'LAUNCH TIDE I'
});

let lastTime = performance.now(), acc = 0;

function tick(now) {
  requestAnimationFrame(tick);
  const frameDt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  acc += frameDt;

  const input = readInput();
  while (acc >= PHYSICS.FIXED_DT) {
    physics.step(PHYSICS.FIXED_DT, input);
    acc -= PHYSICS.FIXED_DT;
  }

  handlePhysicsEvents();

  if (mode === 'playing') {
    if (physics.failReason) {
      mode = 'failed';
      ui.showOverlay({
        kicker: `TIDE ${physics.level.roman} · MANIFEST LOST`,
        title: 'Cargo Lost to the Swell',
        body: physics.failReason,
        primaryLabel: 'RETRY TIDE',
        stats: [
          ['PEAK LIST', `${physics.peakTiltDeg.toFixed(1)}°`],
          ['STOWED', `${(physics.barge.deckMassKg / 1000).toFixed(2)} t`],
          ['MAX DRAFT', `${physics.barge.draftM.toFixed(2)} m`]
        ]
      });
    } else if (physics.isVictory()) {
      mode = 'victory';
      ui.playCue('win', 1);
      const hasNext = levelIndex + 1 < TIDE_LEVELS.length;
      ui.showOverlay({
        kicker: `TIDE ${physics.level.roman} · CLEARED`,
        title: hasNext ? 'Trim Held — Ready for Sea' : 'Harbor Master Certified',
        body: hasNext ? TIDE_LEVELS[levelIndex + 1].brief : 'All three tide manifests cleared with balance and poise across rising coastal swells.',
        primaryLabel: hasNext ? `LAUNCH TIDE ${TIDE_LEVELS[levelIndex + 1].roman}` : 'PLAY TIDE I AGAIN',
        secondaryLabel: 'REPLAY TIDE',
        stats: [
          ['PEAK LIST', `${physics.peakTiltDeg.toFixed(1)}°`],
          ['TONNAGE', `${(physics.barge.deckMassKg / 1000).toFixed(2)} t`],
          ['FINAL DRAFT', `${physics.barge.draftM.toFixed(2)} m`]
        ]
      });
    }
  }

  // Sync Three.js transforms
  const b = physics.barge;
  bargeMesh.position.set(b.x, b.y, b.z);
  bargeMesh.rotation.set(b.pitch, b.yaw, b.roll, 'YXZ');

  for (const c of physics.cargo) {
    const mesh = cargoMeshes.get(c.uid);
    if (!mesh) continue;
    mesh.position.set(c.x, c.y, c.z);
    mesh.rotation.set(c.pitch, c.yaw, c.roll, 'YXZ');
  }

  const grabbable = physics.findNearestGrabbable();
  crane.update(physics.crane, b, grabbable);
  env.update(physics.time, physics.level.sea, b, frameDt);

  const foremanMood = mode === 'failed' ? 'alarm'
    : (physics.getHoldProgress() > 0.05 || mode === 'victory') ? 'cheer'
    : b.tiltDeg > 20 ? 'warn'
    : physics.crane.hookedId !== null ? 'guide' : 'idle';
  foreman.update(frameDt, foremanMood);

  if (mode === 'playing') {
    const hooked = physics.cargo.find(c => c.uid === physics.crane.hookedId) || null;
    ui.updateTelemetry(b, physics.getHoldProgress(), hooked, grabbable);
  }
  harborScene.update(frameDt);
}

requestAnimationFrame(tick);
