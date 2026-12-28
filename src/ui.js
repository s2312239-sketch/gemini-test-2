import { PHYSICS } from './physics.js';

const SVGS = {
  manifest: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="3" y="4" width="18" height="16" rx="1"/><path d="M3 10h18M9 4v16M13.5 14.5l2 2 3.5-4"/></svg>`,
  anchor: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="5" r="2.2"/><path d="M12 7.2V20M7 10.5h10M5 14c0 4 3.2 6.5 7 6.5s7-2.5 7-6.5"/></svg>`,
  hook: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="5" r="2.4"/><path d="M12 7.4V13a3.6 3.6 0 1 1-3.6 3.6"/></svg>`,
  compass: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><polygon points="12,5 14.5,12 12,19 9.5,12" fill="currentColor" fill-opacity="0.35"/></svg>`,
  bell: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M18 15H6c1.2-1.4 2-3.4 2-6a4 4 0 1 1 8 0c0 2.6.8 4.6 2 6z"/><path d="M10 18.5a2 2 0 0 0 4 0"/></svg>`
};

class HarborAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ambienceStarted = false;
  }
  _ensure() {
    if (this.muted) return null;
    if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }
  startAmbience() {
    const ctx = this._ensure();
    if (!ctx || this.ambienceStarted) return;
    this.ambienceStarted = true;
    const len = ctx.sampleRate * 3;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * 0.25;
    const src = ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 310;
    const gain = ctx.createGain();
    gain.gain.value = 0.08;
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start();
    this.ambGain = gain;
  }
  toggleMute() {
    this.muted = !this.muted;
    if (this.ambGain) this.ambGain.gain.value = this.muted ? 0 : 0.08;
    return this.muted;
  }
  cue(type, intensity = 0.7) {
    const ctx = this._ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    if (type === 'wood') {
      osc.type = 'triangle'; osc.frequency.setValueAtTime(145, now); osc.frequency.exponentialRampToValueAtTime(52, now + 0.18);
      g.gain.setValueAtTime(0.24 * intensity, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    } else if (type === 'iron') {
      osc.type = 'square'; osc.frequency.setValueAtTime(340, now); osc.frequency.exponentialRampToValueAtTime(170, now + 0.32);
      g.gain.setValueAtTime(0.16 * intensity, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    } else if (type === 'shatter') {
      osc.type = 'sawtooth'; osc.frequency.setValueAtTime(920, now); osc.frequency.exponentialRampToValueAtTime(160, now + 0.26);
      g.gain.setValueAtTime(0.22, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    } else if (type === 'splash') {
      osc.type = 'sine'; osc.frequency.setValueAtTime(190, now); osc.frequency.exponentialRampToValueAtTime(58, now + 0.42);
      g.gain.setValueAtTime(0.28, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    } else if (type === 'win') {
      osc.type = 'triangle'; osc.frequency.setValueAtTime(440, now); osc.frequency.setValueAtTime(554, now + 0.14); osc.frequency.setValueAtTime(659, now + 0.28);
      g.gain.setValueAtTime(0.18, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
    } else {
      osc.type = 'sine'; osc.frequency.setValueAtTime(240, now); osc.frequency.exponentialRampToValueAtTime(310, now + 0.08);
      g.gain.setValueAtTime(0.1, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    }
    osc.connect(g).connect(ctx.destination);
    osc.start(now); osc.stop(now + 0.68);
  }
}

export function createHarborUI(cb) {
  const $ = id => document.getElementById(id);
  $('icon-manifest').innerHTML = SVGS.manifest;
  $('icon-anchor').innerHTML = SVGS.anchor;
  $('icon-hook').innerHTML = SVGS.hook;
  $('icon-compass').innerHTML = SVGS.compass;
  $('icon-bell').innerHTML = SVGS.bell;

  const audio = new HarborAudio();
  let toastTimer = null;

  const bindHold = (el, dir) => {
    const start = () => cb.onHoistHold(dir);
    const stop = () => cb.onHoistHold(0);
    el.addEventListener('pointerdown', start);
    el.addEventListener('pointerup', stop);
    el.addEventListener('pointerleave', stop);
  };
  bindHold($('btn-hoist-down'), 1);
  bindHold($('btn-hoist-up'), -1);

  $('btn-hook').addEventListener('click', () => cb.onToggleHook());
  $('btn-cam').addEventListener('click', () => cb.onCycleCamera());
  $('btn-restart').addEventListener('click', () => cb.onRestart());
  $('btn-audio').addEventListener('click', () => {
    const muted = audio.toggleMute();
    $('btn-audio').classList.toggle('muted', muted);
    toast(muted ? 'HARBOR AUDIO MUTED' : 'HARBOR AUDIO ACTIVE');
  });
  $('btn-overlay-primary').addEventListener('click', () => cb.onOverlayPrimary());
  $('btn-overlay-secondary').addEventListener('click', () => cb.onOverlaySecondary());

  function toast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2000);
  }

  function renderManifest(level, cargo) {
    $('tide-subtitle').textContent = `TIDE ${level.roman} · ${level.name.toUpperCase()}`;
    const list = $('manifest-list');
    list.innerHTML = '';
    for (const c of cargo) {
      const li = document.createElement('li');
      const cls = c.state === 'deck' ? 'stowed' : c.state === 'hooked' ? 'hooked' : (c.state === 'water' || c.state === 'broken') ? 'lost' : '';
      li.className = `manifest-item ${cls}`;
      const status = c.state === 'deck' ? 'STOWED' : c.state === 'hooked' ? 'HOIST' : c.state === 'water' ? 'LOST' : c.state === 'broken' ? 'BROKEN' : `${c.mass} kg`;
      li.innerHTML = `<span>${c.spec.label}${c.spec.fragile ? ' *' : ''}</span><span class="mono item-meta">${status}</span>`;
      list.appendChild(li);
    }
  }

  function updateTelemetry(barge, holdProgress, hookedItem, grabbable) {
    const clampedRoll = Math.max(-42, Math.min(42, -barge.rollDeg));
    $('tilt-needle').setAttribute('transform', `rotate(${(clampedRoll / 42) * 76} 60 62)`);

    const tiltEl = $('readout-tilt');
    tiltEl.textContent = `${barge.tiltDeg.toFixed(1)}°`;
    tiltEl.classList.toggle('danger', barge.tiltDeg > 24);
    $('readout-mass').textContent = `${(barge.deckMassKg / 1000).toFixed(2)} t`;
    const draftEl = $('readout-draft');
    draftEl.textContent = `${barge.draftM.toFixed(2)} m`;
    draftEl.classList.toggle('danger', barge.plimsollExceeded);

    const pct = Math.min(100, (barge.draftM / (PHYSICS.BARGE.plimsollMaxDraft / 0.84)) * 100);
    const fill = $('plimsoll-fill');
    fill.style.width = `${pct.toFixed(1)}%`;
    fill.classList.toggle('danger', barge.plimsollExceeded);

    const banner = $('hold-banner');
    if (holdProgress > 0.01) {
      banner.classList.remove('hidden');
      $('hold-bar').style.width = `${(holdProgress * 100).toFixed(1)}%`;
      $('hold-timer').textContent = `${Math.max(0, (1 - holdProgress) * PHYSICS.BARGE.holdDuration).toFixed(1)}s`;
    } else {
      banner.classList.add('hidden');
    }

    $('hook-label').textContent = hookedItem ? 'RELEASE LOAD' : (grabbable ? `GRAB ${grabbable.spec.label.toUpperCase()}` : 'LOWER TO GRAB');
  }

  function showOverlay({ kicker, title, body, primaryLabel, secondaryLabel, stats }) {
    $('hud').classList.add('hidden');
    $('overlay').classList.remove('hidden');
    $('overlay-kicker').textContent = kicker;
    $('overlay-title').textContent = title;
    $('overlay-body').textContent = body;
    $('btn-overlay-primary').textContent = primaryLabel;
    const sec = $('btn-overlay-secondary');
    if (secondaryLabel) { sec.textContent = secondaryLabel; sec.classList.remove('hidden'); }
    else sec.classList.add('hidden');
    const st = $('overlay-stats');
    if (stats) {
      st.innerHTML = stats.map(([k, v]) => `<div class="stat-box"><span class="stat-k">${k}</span><span class="stat-v">${v}</span></div>`).join('');
      st.classList.remove('hidden');
    } else st.classList.add('hidden');
  }

  function hideOverlay() {
    $('overlay').classList.add('hidden');
    $('hud').classList.remove('hidden');
  }

  return {
    renderManifest, updateTelemetry, showOverlay, hideOverlay, toast,
    playCue: (t, s) => audio.cue(t, s),
    startAmbience: () => audio.startAmbience()
  };
}
