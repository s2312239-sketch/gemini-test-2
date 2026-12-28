export const PHYSICS = {
  G: 9.81,
  WATER_DENSITY: 1025,
  FIXED_DT: 1 / 60,
  SUBSTEPS: 2,
  QUAY_Y: 2.6,
  QUAY_MAX_X: 2.8,
  BARGE: {
    restX: 8.2, restZ: 0.0, beam: 3.6, length: 7.4, hullDepth: 1.32,
    deckLocalY: 0.56, gunwaleHeight: 0.34, dryMass: 3200,
    maxTiltDeg: 38, plimsollMaxDraft: 0.94, holdDuration: 3.0, cellArea: 1.52
  },
  CRANE: {
    jibHeight: 11.4, minRadius: 3.2, maxRadius: 12.6,
    minCable: 1.8, maxCable: 12.2,
    slewSpeed: 0.72, trolleySpeed: 3.8, hoistSpeed: 3.4, grabRadius: 1.6
  }
};

export const CARGO_TYPES = {
  cedar_crate: {
    id: 'cedar_crate', label: 'Cedar Crate', dimensionsM: [1.4, 1.0, 1.0],
    densityKgM3: 420, friction: 0.62, restitution: 0.12, fragile: false, surface: 'slatted_wood'
  },
  iron_drum: {
    id: 'iron_drum', label: 'Iron Drum', dimensionsM: [0.82, 1.08, 0.82],
    densityKgM3: 2050, friction: 0.30, restitution: 0.18, fragile: false, surface: 'ribbed_iron'
  },
  terracotta_amphora: {
    id: 'terracotta_amphora', label: 'Terracotta Jar', dimensionsM: [0.86, 1.15, 0.86],
    densityKgM3: 820, friction: 0.50, restitution: 0.08, fragile: true, maxImpactSpeed: 3.6, surface: 'terracotta_clay'
  },
  timber_beam: {
    id: 'timber_beam', label: 'Timber Beam', dimensionsM: [2.7, 0.56, 0.72],
    densityKgM3: 560, friction: 0.58, restitution: 0.10, fragile: false, surface: 'strapped_timber'
  }
};

export const TIDE_LEVELS = [
  {
    id: 0, roman: 'I', name: 'Calm Basin',
    brief: 'Gentle morning swells. Counterweight the heavy iron drum opposite cedar crates and touch down the fragile terracotta jar softly.',
    sea: { a1: 0.14, k1: 0.24, w1: 1.16, a2: 0.06, k2: 0.35, w2: 1.52, windX: 0.0, windZ: 0.0 },
    manifest: ['cedar_crate', 'iron_drum', 'cedar_crate', 'terracotta_amphora']
  },
  {
    id: 1, roman: 'II', name: 'Crosswind Swell',
    brief: 'Rolling cross-swells and harbor gusts push the suspended hook. Balance both iron drums across the beam before the list builds.',
    sea: { a1: 0.27, k1: 0.28, w1: 1.36, a2: 0.12, k2: 0.42, w2: 1.78, windX: 0.42, windZ: 0.26 },
    manifest: ['cedar_crate', 'iron_drum', 'iron_drum', 'terracotta_amphora', 'cedar_crate']
  },
  {
    id: 2, roman: 'III', name: 'Heavy Timber',
    brief: 'Energetic chop and long timber beams. Keep fore-and-aft trim crisp, guard the Plimsoll line, and hold steady for three seconds.',
    sea: { a1: 0.34, k1: 0.31, w1: 1.48, a2: 0.15, k2: 0.46, w2: 1.95, windX: 0.55, windZ: -0.35 },
    manifest: ['timber_beam', 'iron_drum', 'cedar_crate', 'iron_drum', 'terracotta_amphora', 'timber_beam']
  }
];

const STAGING_BAYS = [
  { x: -6.1, z: -2.7 }, { x: -7.1, z: 0.1 }, { x: -6.2, z: 2.9 },
  { x: -4.4, z: -4.7 }, { x: -4.4, z: 4.7 }, { x: -8.7, z: -1.3 }
];

const HULL_POINTS = [];
for (const lx of [-1.05, 0, 1.05]) {
  for (const lz of [-3.0, -1.0, 1.0, 3.0]) HULL_POINTS.push({ x: lx, y: -0.68, z: lz });
}
const GUNWALE_CORNERS = [
  { x: -1.8, y: -0.68, z: -3.6 }, { x: 1.8, y: -0.68, z: -3.6 },
  { x: -1.8, y: -0.68, z: 3.6 }, { x: 1.8, y: -0.68, z: 3.6 }
];

export function cargoMassKg(spec) {
  const [w, h, d] = spec.dimensionsM;
  const f = spec.surface === 'ribbed_iron' ? 0.785 : spec.surface === 'terracotta_clay' ? 0.68 : 1.0;
  return Math.round(w * h * d * f * spec.densityKgM3);
}

export function sampleWaveHeight(x, z, t, sea) {
  const w1 = Math.sin(x * sea.k1 + z * sea.k1 * 0.42 - t * sea.w1) * sea.a1;
  const w2 = Math.cos(z * sea.k2 - x * sea.k2 * 0.35 - t * sea.w2) * sea.a2;
  const w3 = Math.sin((x + z) * 0.58 + t * 2.15) * (sea.a1 * 0.18);
  return w1 + w2 + w3;
}

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

function rotateLocalToWorld(lx, ly, lz, pitch, yaw, roll) {
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const cr = Math.cos(roll), sr = Math.sin(roll);
  const x1 = lx * cr - ly * sr, y1 = lx * sr + ly * cr;
  const y2 = y1 * cp - lz * sp, z2 = y1 * sp + lz * cp;
  return { x: x1 * cy + z2 * sy, y: y2, z: -x1 * sy + z2 * cy };
}

function rotateWorldToLocal(wx, wy, wz, pitch, yaw, roll) {
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const cr = Math.cos(roll), sr = Math.sin(roll);
  const x1 = wx * cy - wz * sy, z1 = wx * sy + wz * cy;
  const y2 = wy * cp + z1 * sp, z2 = -wy * sp + z1 * cp;
  return { x: x1 * cr + y2 * sr, y: -x1 * sr + y2 * cr, z: z2 };
}

export class HarborPhysics {
  constructor() {
    this.time = 0;
    this.events = [];
    this.level = TIDE_LEVELS[0];
    this.reset(0);
  }

  reset(levelIndex = 0) {
    this.level = TIDE_LEVELS[clamp(levelIndex, 0, TIDE_LEVELS.length - 1)];
    this.time = 0;
    this.events.length = 0;
    this.holdTimer = 0;
    this.peakTiltDeg = 0;
    this.failReason = null;

    this.crane = {
      jibAngle: Math.PI * 0.92, trolleyRadius: 7.0, cableLength: 6.4, winchRotation: 0,
      pivot: { x: 0, y: PHYSICS.CRANE.jibHeight, z: 0 },
      prevPivot: { x: 0, y: PHYSICS.CRANE.jibHeight, z: 0 },
      pivotVel: { x: 0, y: 0, z: 0 }, prevPivotVel: { x: 0, y: 0, z: 0 },
      thetaX: 0, thetaZ: 0, omegaX: 0, omegaZ: 0,
      hook: { x: 0, y: 5, z: 0 }, hookVel: { x: 0, y: 0, z: 0 },
      hookedId: null, grabCooldown: 0
    };
    this._updatePivot(0);
    this.crane.prevPivot = { ...this.crane.pivot };
    this._updateHookPosition();

    this.barge = {
      x: PHYSICS.BARGE.restX, y: 0.24, z: PHYSICS.BARGE.restZ,
      vx: 0, vy: 0, vz: 0, pitch: 0, yaw: 0, roll: 0, wx: 0, wy: 0, wz: 0,
      rollDeg: 0, pitchDeg: 0, tiltDeg: 0, draftM: 0.42, deckMassKg: 0,
      plimsollExceeded: false, capsized: false
    };

    this.cargo = this.level.manifest.map((typeId, idx) => {
      const spec = CARGO_TYPES[typeId];
      const bay = STAGING_BAYS[idx % STAGING_BAYS.length];
      return {
        uid: idx, typeId, spec, mass: cargoMassKg(spec),
        x: bay.x, y: PHYSICS.QUAY_Y + spec.dimensionsM[1] * 0.5, z: bay.z,
        vx: 0, vy: 0, vz: 0, yaw: idx % 2 === 0 ? 0.08 : -0.11, pitch: 0, roll: 0,
        localX: 0, localY: 0, localZ: 0, localVx: 0, localVz: 0,
        state: 'quay', settledOnDeck: false
      };
    });
  }

  drainEvents() {
    const out = this.events.slice();
    this.events.length = 0;
    return out;
  }

  toggleHook() {
    if (this.crane.grabCooldown > 0) return null;
    if (this.crane.hookedId !== null) {
      const item = this.cargo.find(c => c.uid === this.crane.hookedId);
      if (item) {
        item.state = 'airborne';
        item.settledOnDeck = false;
        item.vx = this.crane.hookVel.x;
        item.vy = this.crane.hookVel.y - 0.15;
        item.vz = this.crane.hookVel.z;
        this.crane.omegaX += (Math.random() - 0.5) * 0.24;
        this.crane.omegaZ += (Math.random() - 0.5) * 0.24;
        this.crane.hookedId = null;
        this.crane.grabCooldown = 0.26;
        this.events.push({ type: 'release', cargo: item });
        return { action: 'released', cargo: item };
      }
    }
    const candidate = this.findNearestGrabbable();
    if (!candidate) return null;
    candidate.state = 'hooked';
    candidate.settledOnDeck = false;
    candidate.vx = candidate.vy = candidate.vz = candidate.localVx = candidate.localVz = 0;
    this.crane.hookedId = candidate.uid;
    this.crane.grabCooldown = 0.26;
    this.events.push({ type: 'grab', cargo: candidate });
    return { action: 'grabbed', cargo: candidate };
  }

  findNearestGrabbable() {
    const { x: hx, y: hy, z: hz } = this.crane.hook;
    let best = null, bestDist = PHYSICS.CRANE.grabRadius;
    for (const c of this.cargo) {
      if (c.state !== 'quay' && c.state !== 'deck') continue;
      const d = Math.hypot(c.x - hx, c.y + c.spec.dimensionsM[1] * 0.45 - hy, c.z - hz);
      if (d < bestDist) { bestDist = d; best = c; }
    }
    return best;
  }

  step(dt, input) {
    const subDt = dt / PHYSICS.SUBSTEPS;
    for (let s = 0; s < PHYSICS.SUBSTEPS; s++) this._substep(subDt, input);
  }

  _substep(dt, input) {
    this.time += dt;
    if (this.crane.grabCooldown > 0) this.crane.grabCooldown = Math.max(0, this.crane.grabCooldown - dt);
    this._stepCrane(dt, input);
    this._stepBarge(dt);
    this._stepCargo(dt);
    this._evaluateStatus(dt);
  }

  _updatePivot(dt) {
    const c = this.crane;
    c.prevPivot.x = c.pivot.x; c.prevPivot.y = c.pivot.y; c.prevPivot.z = c.pivot.z;
    c.pivot.x = Math.cos(c.jibAngle) * c.trolleyRadius;
    c.pivot.y = PHYSICS.CRANE.jibHeight;
    c.pivot.z = Math.sin(c.jibAngle) * c.trolleyRadius;
    if (dt > 0) {
      c.prevPivotVel.x = c.pivotVel.x; c.prevPivotVel.z = c.pivotVel.z;
      c.pivotVel.x = (c.pivot.x - c.prevPivot.x) / dt;
      c.pivotVel.z = (c.pivot.z - c.prevPivot.z) / dt;
    }
  }

  _updateHookPosition() {
    const c = this.crane, L = c.cableLength;
    const sx = Math.sin(c.thetaX), sz = Math.sin(c.thetaZ);
    const cosY = Math.sqrt(Math.max(0.15, 1 - sx * sx - sz * sz));
    c.hook.x = c.pivot.x + L * sx;
    c.hook.y = c.pivot.y - L * cosY;
    c.hook.z = c.pivot.z + L * sz;
    c.hookVel.x = c.pivotVel.x + L * c.omegaX * Math.cos(c.thetaX);
    c.hookVel.y = L * (sx * c.omegaX + sz * c.omegaZ) / Math.max(0.4, cosY);
    c.hookVel.z = c.pivotVel.z + L * c.omegaZ * Math.cos(c.thetaZ);
  }

  _stepCrane(dt, input) {
    const c = this.crane, cfg = PHYSICS.CRANE;
    c.jibAngle += (input.slew || 0) * cfg.slewSpeed * dt;
    c.trolleyRadius = clamp(c.trolleyRadius + (input.trolley || 0) * cfg.trolleySpeed * dt, cfg.minRadius, cfg.maxRadius);
    const prevCable = c.cableLength;
    c.cableLength = clamp(c.cableLength + (input.hoist || 0) * cfg.hoistSpeed * dt, cfg.minCable, cfg.maxCable);
    c.winchRotation += (c.cableLength - prevCable) * 3.4;

    this._updatePivot(dt);
    const accX = clamp((c.pivotVel.x - c.prevPivotVel.x) / dt, -14, 14);
    const accZ = clamp((c.pivotVel.z - c.prevPivotVel.z) / dt, -14, 14);
    const L = c.cableLength, sea = this.level.sea;
    const gust = 0.7 + 0.3 * Math.sin(this.time * 0.9 + 1.1);
    const loaded = c.hookedId !== null;
    const damp = loaded ? 0.42 : 0.24, windScale = loaded ? 0.55 : 0.25;

    const alphaX = -(PHYSICS.G / L) * Math.sin(c.thetaX) - (accX / L) * 0.85 + (sea.windX * gust * windScale) / L - damp * c.omegaX;
    const alphaZ = -(PHYSICS.G / L) * Math.sin(c.thetaZ) - (accZ / L) * 0.85 + (sea.windZ * gust * windScale) / L - damp * c.omegaZ;
    c.omegaX = clamp(c.omegaX + alphaX * dt, -2.5, 2.5);
    c.omegaZ = clamp(c.omegaZ + alphaZ * dt, -2.5, 2.5);
    c.thetaX = clamp(c.thetaX + c.omegaX * dt, -0.58, 0.58);
    c.thetaZ = clamp(c.thetaZ + c.omegaZ * dt, -0.58, 0.58);
    this._updateHookPosition();
  }

  _stepBarge(dt) {
    const b = this.barge, cfg = PHYSICS.BARGE, sea = this.level.sea;
    let fy = -cfg.dryMass * PHYSICS.G, tx = 0, tz = 0;
    let totalMass = cfg.dryMass, deckMass = 0;

    // Right-handed convention: +roll lifts +x (starboard), +pitch dips +z (stern)
    for (const pt of HULL_POINTS) {
      const r = rotateLocalToWorld(pt.x, pt.y, pt.z, b.pitch, b.yaw, b.roll);
      const sub = clamp(sampleWaveHeight(b.x + r.x, b.z + r.z, this.time, sea) - (b.y + r.y), 0, cfg.hullDepth);
      if (sub > 0) {
        const fb = PHYSICS.WATER_DENSITY * PHYSICS.G * cfg.cellArea * sub;
        fy += fb;
        tx -= r.z * fb; // upward force at +z reduces +pitch
        tz += r.x * fb; // upward force at +x increases +roll
      }
    }

    for (const item of this.cargo) {
      if (item.state !== 'deck') continue;
      deckMass += item.mass;
      totalMass += item.mass;
      const wForce = -item.mass * PHYSICS.G;
      fy += wForce;
      tx -= (item.z - b.z) * wForce; // downward weight at +z dips stern (+pitch)
      tz += (item.x - b.x) * wForce; // downward weight at +x dips starboard (-roll)
    }

    const fx = -(b.x - cfg.restX) * 4800 - b.vx * 3600;
    const fz = -(b.z - cfg.restZ) * 4200 - b.vz * 3400;
    fy -= b.vy * (totalMass * 2.5);

    const Ix = totalMass * 5.4, Iz = totalMass * 2.35;
    tx -= b.wx * (Ix * 2.85);
    tz -= b.wz * (Iz * 2.75);

    b.vx = clamp(b.vx + (fx / totalMass) * dt, -3, 3);
    b.vy = clamp(b.vy + (fy / totalMass) * dt, -4, 4);
    b.vz = clamp(b.vz + (fz / totalMass) * dt, -3, 3);
    b.x += b.vx * dt; b.y = clamp(b.y + b.vy * dt, -1.5, 2.5); b.z += b.vz * dt;

    b.wx = clamp(b.wx + (tx / Ix) * dt, -1.8, 1.8);
    b.wz = clamp(b.wz + (tz / Iz) * dt, -1.8, 1.8);
    b.pitch = clamp(b.pitch + b.wx * dt, -0.95, 0.95);
    b.roll = clamp(b.roll + b.wz * dt, -0.95, 0.95);
    b.yaw += (-b.yaw * 1.8 - b.wy * 2.2) * dt;

    let maxDraft = 0;
    for (const corner of GUNWALE_CORNERS) {
      const r = rotateLocalToWorld(corner.x, corner.y, corner.z, b.pitch, b.yaw, b.roll);
      const waveY = sampleWaveHeight(b.x + r.x, b.z + r.z, this.time, sea);
      maxDraft = Math.max(maxDraft, clamp(waveY - (b.y + r.y), 0, 1.5));
    }

    b.rollDeg = (b.roll * 180) / Math.PI;
    b.pitchDeg = (b.pitch * 180) / Math.PI;
    b.tiltDeg = Math.hypot(b.rollDeg, b.pitchDeg);
    b.draftM = maxDraft;
    b.deckMassKg = deckMass;
    b.plimsollExceeded = maxDraft > cfg.plimsollMaxDraft;
    b.capsized = Math.abs(b.rollDeg) > cfg.maxTiltDeg || Math.abs(b.pitchDeg) > cfg.maxTiltDeg;
    if (b.tiltDeg > this.peakTiltDeg) this.peakTiltDeg = b.tiltDeg;
  }

  _stepCargo(dt) {
    const b = this.barge, cfg = PHYSICS.BARGE, sea = this.level.sea;

    for (const c of this.cargo) {
      const [w, h, d] = c.spec.dimensionsM;
      const halfH = h * 0.5;
      if (c.state === 'hooked') {
        c.x = this.crane.hook.x; c.y = this.crane.hook.y - halfH - 0.16; c.z = this.crane.hook.z;
        c.yaw = -this.crane.jibAngle + Math.PI * 0.5;
        c.roll = -this.crane.thetaX * 0.85; c.pitch = this.crane.thetaZ * 0.85;
        continue;
      }
      if (c.state === 'water' || c.state === 'broken') continue;
      if (c.state === 'quay') { c.y = PHYSICS.QUAY_Y + halfH; continue; }

      if (c.state === 'deck') {
        const gLocX = -PHYSICS.G * Math.sin(b.roll);
        const gLocZ = PHYSICS.G * Math.sin(b.pitch);
        const mu = c.spec.friction;
        const maxStatic = mu * PHYSICS.G * Math.cos(Math.max(Math.abs(b.roll), Math.abs(b.pitch)));
        if (Math.hypot(gLocX, gLocZ) <= maxStatic && Math.hypot(c.localVx, c.localVz) < 0.08) {
          c.localVx = 0; c.localVz = 0;
        } else {
          c.localVx += gLocX * dt; c.localVz += gLocZ * dt;
          const sp = Math.hypot(c.localVx, c.localVz);
          if (sp > 0.001) {
            const decel = Math.min(sp, mu * PHYSICS.G * 0.88 * dt);
            c.localVx -= (c.localVx / sp) * decel;
            c.localVz -= (c.localVz / sp) * decel;
          }
        }
        c.localX += c.localVx * dt;
        c.localZ += c.localVz * dt;

        const edgeX = cfg.beam * 0.5 - w * 0.38, edgeZ = cfg.length * 0.5 - d * 0.38;
        if (Math.abs(c.localX) > edgeX) {
          if (Math.abs(b.rollDeg) < 19 && Math.abs(c.localVx) < 1.1) {
            c.localX = Math.sign(c.localX) * edgeX; c.localVx *= -0.15;
          } else if (Math.abs(c.localX) > cfg.beam * 0.5 + 0.1) {
            c.state = 'airborne'; c.settledOnDeck = false;
            const wv = rotateLocalToWorld(c.localVx, -0.4, c.localVz, b.pitch, b.yaw, b.roll);
            c.vx = b.vx + wv.x; c.vy = b.vy + wv.y; c.vz = b.vz + wv.z;
            continue;
          }
        }
        if (Math.abs(c.localZ) > edgeZ) {
          if (Math.abs(b.pitchDeg) < 19 && Math.abs(c.localVz) < 1.1) {
            c.localZ = Math.sign(c.localZ) * edgeZ; c.localVz *= -0.15;
          } else if (Math.abs(c.localZ) > cfg.length * 0.5 + 0.1) {
            c.state = 'airborne'; c.settledOnDeck = false;
            const wv = rotateLocalToWorld(c.localVx, -0.4, c.localVz, b.pitch, b.yaw, b.roll);
            c.vx = b.vx + wv.x; c.vy = b.vy + wv.y; c.vz = b.vz + wv.z;
            continue;
          }
        }
        continue;
      }

      // Airborne rigid body
      c.vy -= PHYSICS.G * dt;
      c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt;

      if (c.x <= PHYSICS.QUAY_MAX_X && c.x >= -13.5 && c.z >= -8.5 && c.z <= 9.5) {
        if (c.y - halfH <= PHYSICS.QUAY_Y && c.vy <= 0) {
          const impact = Math.abs(c.vy);
          c.y = PHYSICS.QUAY_Y + halfH; c.vx = c.vy = c.vz = c.pitch = c.roll = 0;
          c.state = 'quay';
          this._handleImpact(c, impact, false);
          continue;
        }
      }

      const loc = rotateWorldToLocal(c.x - b.x, c.y - b.y, c.z - b.z, b.pitch, b.yaw, b.roll);
      if (Math.abs(loc.x) <= cfg.beam * 0.5 - 0.12 && Math.abs(loc.z) <= cfg.length * 0.5 - 0.16) {
        const supportY = this._computeDeckSupportY({ ...c, localX: loc.x, localY: loc.y, localZ: loc.z });
        if (loc.y - halfH <= supportY && loc.y >= cfg.deckLocalY - 0.65 && c.vy <= 0.6) {
          const impact = Math.abs(c.vy - b.vy);
          c.localX = clamp(loc.x, -(cfg.beam * 0.5 - 0.25), cfg.beam * 0.5 - 0.25);
          c.localZ = clamp(loc.z, -(cfg.length * 0.5 - 0.35), cfg.length * 0.5 - 0.35);
          c.localY = supportY + halfH;
          const locVel = rotateWorldToLocal(c.vx - b.vx, 0, c.vz - b.vz, b.pitch, b.yaw, b.roll);
          c.localVx = locVel.x * 0.45; c.localVz = locVel.z * 0.45;
          c.state = 'deck'; c.settledOnDeck = true;

          const totalM = cfg.dryMass + b.deckMassKg + c.mass;
          b.vy -= (c.mass / totalM) * impact * 0.72;
          b.wz -= (c.localX * c.mass * impact) / (totalM * 2.6);
          b.wx += (c.localZ * c.mass * impact) / (totalM * 5.4);
          this._handleImpact(c, impact, true);
          continue;
        }
      }

      const waveY = sampleWaveHeight(c.x, c.z, this.time, sea);
      if (c.y < waveY - 0.15) {
        c.state = 'water';
        this.events.push({ type: 'splash', cargo: c, x: c.x, y: waveY, z: c.z });
      }
    }

    this._resolveDeckSeparation();
  }

  _resolveDeckSeparation() {
    const b = this.barge;
    const deckItems = this.cargo.filter(c => c.state === 'deck');
    // Pairwise horizontal separation on the same vertical layer
    for (let i = 0; i < deckItems.length; i++) {
      for (let j = i + 1; j < deckItems.length; j++) {
        const a = deckItems[i], c = deckItems[j];
        const [aw, ah, ad] = a.spec.dimensionsM, [cw, ch, cd] = c.spec.dimensionsM;
        if (Math.abs(a.localY - c.localY) > (ah + ch) * 0.42) continue;
        const dx = c.localX - a.localX, dz = c.localZ - a.localZ;
        const ox = (aw + cw) * 0.48 - Math.abs(dx), oz = (ad + cd) * 0.48 - Math.abs(dz);
        if (ox > 0 && oz > 0) {
          const total = a.mass + c.mass;
          const wa = c.mass / total, wc = a.mass / total;
          if (ox < oz) {
            const s = dx >= 0 ? 1 : -1;
            a.localX -= s * ox * wa; c.localX += s * ox * wc;
            const avgV = (a.localVx * a.mass + c.localVx * c.mass) / total;
            a.localVx = c.localVx = avgV;
          } else {
            const s = dz >= 0 ? 1 : -1;
            a.localZ -= s * oz * wa; c.localZ += s * oz * wc;
            const avgV = (a.localVz * a.mass + c.localVz * c.mass) / total;
            a.localVz = c.localVz = avgV;
          }
        }
      }
    }
    // Sync deck-local positions back to world coordinates
    for (const c of deckItems) {
      c.localY = this._computeDeckSupportY(c) + c.spec.dimensionsM[1] * 0.5;
      const off = rotateLocalToWorld(c.localX, c.localY, c.localZ, b.pitch, b.yaw, b.roll);
      c.x = b.x + off.x; c.y = b.y + off.y; c.z = b.z + off.z;
      c.pitch = b.pitch; c.roll = b.roll;
    }
  }

  _computeDeckSupportY(target) {
    let topY = PHYSICS.BARGE.deckLocalY;
    const [tw, , td] = target.spec.dimensionsM;
    for (const other of this.cargo) {
      if (other.uid === target.uid || other.state !== 'deck') continue;
      const [ow, oh, od] = other.spec.dimensionsM;
      if (Math.abs(target.localX - other.localX) < (tw + ow) * 0.4 && Math.abs(target.localZ - other.localZ) < (td + od) * 0.4) {
        const otherTop = other.localY + oh * 0.5;
        if (otherTop > topY && target.localY + 0.35 >= other.localY) topY = otherTop;
      }
    }
    return topY;
  }

  _handleImpact(cargo, impactSpeed, onBarge) {
    if (cargo.spec.fragile && impactSpeed > cargo.spec.maxImpactSpeed) {
      cargo.state = 'broken';
      this.events.push({ type: 'shatter', cargo, speed: impactSpeed, x: cargo.x, y: cargo.y, z: cargo.z });
      return;
    }
    if (impactSpeed > 0.45) {
      this.events.push({ type: 'impact', cargo, speed: impactSpeed, onBarge, x: cargo.x, y: cargo.y, z: cargo.z });
    }
  }

  _evaluateStatus(dt) {
    if (this.failReason) return;
    if (this.barge.capsized) { this.failReason = 'Barge capsized past the 38° heel limit.'; return; }
    const lost = this.cargo.find(c => c.state === 'water');
    if (lost) { this.failReason = `${lost.spec.label} tumbled overboard into the harbor.`; return; }
    const broken = this.cargo.find(c => c.state === 'broken');
    if (broken) { this.failReason = `${broken.spec.label} shattered on harsh touchdown.`; return; }

    const allOnDeck = this.cargo.every(c => c.state === 'deck');
    const safeTrim = !this.barge.plimsollExceeded && this.barge.tiltDeg < 26;
    if (allOnDeck && safeTrim && this.crane.hookedId === null) {
      this.holdTimer = Math.min(PHYSICS.BARGE.holdDuration, this.holdTimer + dt);
    } else {
      this.holdTimer = Math.max(0, this.holdTimer - dt * 1.4);
    }
  }

  getHoldProgress() { return this.holdTimer / PHYSICS.BARGE.holdDuration; }
  isVictory() { return !this.failReason && this.holdTimer >= PHYSICS.BARGE.holdDuration; }
}
