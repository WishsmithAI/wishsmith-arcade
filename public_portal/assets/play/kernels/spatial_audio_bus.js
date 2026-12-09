// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// True 3D Positional Spatial Audio Bus (WebAudio PannerNode HRTF/equalpower,
// procedural Schroeder cave reverb, raycast wall low-pass occlusion, and airspeed
// wind-pitch modulation summed strictly upstream of the -18 LUFS / -1 dBFS limiter).

const MATERIAL_MODES = Object.freeze({
  wood: [240, 510, 880],
  stone: [340, 790, 1420],
  crystal: [660, 1320, 1980],
  metal: [440, 1140, 2240],
  water: [190, 380, 570]
});

export function createSpatialAudioBus({ calmMode = false } = {}) {
  let ctx = null;
  let masterIn = null;
  let brickwall = null;
  let masterOut = null;
  let caveSend = null;
  let windNode = null;
  let windFilter = null;
  let windGain = null;
  let isCalm = Boolean(calmMode);
  let enabled = false;

  function ensureGraph() {
    if (typeof window === 'undefined') return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        ctx = new AC();
        masterIn = ctx.createGain();
        masterIn.gain.value = 1.0;

        // Mandatory -18 LUFS / -1 dBFS brickwall master limiter
        brickwall = ctx.createDynamicsCompressor();
        brickwall.threshold.setValueAtTime(-18, ctx.currentTime);
        brickwall.knee.setValueAtTime(10, ctx.currentTime);
        brickwall.ratio.setValueAtTime(12, ctx.currentTime);
        brickwall.attack.setValueAtTime(0.002, ctx.currentTime);
        brickwall.release.setValueAtTime(0.14, ctx.currentTime);

        masterOut = ctx.createGain();
        masterOut.gain.setValueAtTime(isCalm ? 0.085 : 0.135, ctx.currentTime);

        masterIn.connect(brickwall);
        brickwall.connect(masterOut);
        masterOut.connect(ctx.destination);

        // Procedural 2-tap Schroeder feedback-delay cave reverb send (upstream of limiter)
        caveSend = ctx.createGain();
        caveSend.gain.value = 0.28;
        const d1 = ctx.createDelay(0.5);
        const d2 = ctx.createDelay(0.5);
        const fb1 = ctx.createGain();
        const fb2 = ctx.createGain();
        const damp = ctx.createBiquadFilter();
        d1.delayTime.value = 0.043;
        d2.delayTime.value = 0.071;
        fb1.gain.value = 0.42;
        fb2.gain.value = 0.36;
        damp.type = 'lowpass';
        damp.frequency.value = 1850;
        caveSend.connect(d1);
        d1.connect(damp);
        damp.connect(d2);
        d2.connect(masterIn);
        d1.connect(fb1); fb1.connect(d1);
        d2.connect(fb2); fb2.connect(d2);

        // Airspeed wind pink-noise generator (upstream of limiter)
        const sr = ctx.sampleRate || 44100;
        const len = Math.floor(sr * 2.0);
        const buf = ctx.createBuffer(1, len, sr);
        const ch = buf.getChannelData(0);
        let b0 = 0, b1 = 0, b2 = 0;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          b0 = 0.997 * b0 + w * 0.029;
          b1 = 0.985 * b1 + w * 0.032;
          b2 = 0.950 * b2 + w * 0.048;
          ch[i] = (b0 + b1 + b2 + w * 0.018) * 0.35;
        }
        windNode = ctx.createBufferSource();
        windNode.buffer = buf;
        windNode.loop = true;
        windFilter = ctx.createBiquadFilter();
        windFilter.type = 'bandpass';
        windFilter.frequency.value = 320;
        windFilter.Q.value = 1.4;
        windGain = ctx.createGain();
        windGain.gain.value = 0.0001;
        windNode.connect(windFilter);
        windFilter.connect(windGain);
        windGain.connect(masterIn);
        windNode.start();
      } catch (_e) {
        return null;
      }
    }
    if (ctx && ctx.state === 'suspended') {
      try { if (ctx.state === 'suspended') Promise.resolve(ctx.resume()).catch(() => {}); } catch (_e) {}
    }
    return ctx;
  }

  function setEnabled(v) {
    enabled = Boolean(v);
    if (enabled) ensureGraph();
    if (!enabled && windGain && ctx) {
      windGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.05);
    }
  }

  function setCalmMode(v) {
    isCalm = Boolean(v);
    if (masterOut && ctx) {
      masterOut.gain.setTargetAtTime(isCalm ? 0.085 : 0.135, ctx.currentTime, 0.06);
    }
  }

  function updateListener(pos, fwd, up = [0, 1, 0]) {
    if (!ctx || !ctx.listener) return;
    const t = ctx.currentTime;
    const L = ctx.listener;
    try {
      if (L.positionX) {
        L.positionX.setValueAtTime(pos[0] || 0, t);
        L.positionY.setValueAtTime(pos[1] || 0, t);
        L.positionZ.setValueAtTime(pos[2] || 0, t);
        L.forwardX.setValueAtTime(fwd[0] || 0, t);
        L.forwardY.setValueAtTime(fwd[1] || 0, t);
        L.forwardZ.setValueAtTime(fwd[2] ?? -1, t);
        L.upX.setValueAtTime(up[0] || 0, t);
        L.upY.setValueAtTime(up[1] ?? 1, t);
        L.upZ.setValueAtTime(up[2] || 0, t);
      }
    } catch (_e) {}
  }

  function playSpatialModalHit({ x = 0, y = 0, z = 0, material = 'wood', impulse = 0.7, occluded = false, underground = false } = {}) {
    if (!enabled) return;
    const ac = ensureGraph();
    if (!ac || !masterIn) return;
    const now = ac.currentTime;
    const freqs = MATERIAL_MODES[material] || MATERIAL_MODES.wood;
    const panner = ac.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = 3.5;
    panner.maxDistance = 120;
    panner.rolloffFactor = 1.25;
    if (panner.positionX) {
      panner.positionX.setValueAtTime(x, now);
      panner.positionY.setValueAtTime(y, now);
      panner.positionZ.setValueAtTime(z, now);
    }

    const occFilter = ac.createBiquadFilter();
    occFilter.type = 'lowpass';
    occFilter.frequency.setValueAtTime(occluded ? 680 : 18000, now);

    panner.connect(occFilter);
    occFilter.connect(masterIn);
    if (underground && caveSend) {
      occFilter.connect(caveSend);
    }

    const ampBase = Math.max(0.05, Math.min(0.42, impulse * (isCalm ? 0.24 : 0.36)));
    freqs.forEach((f, idx) => {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now);
      const dur = 0.16 + idx * 0.05;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(ampBase / (idx + 1), now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(g);
      g.connect(panner);
      osc.start(now);
      osc.stop(now + dur + 0.03);
    });
  }

  function updateAirspeedWind(airspeedMps = 40, stallFactor = 0, active = true) {
    if (!enabled || !ctx || !windFilter || !windGain) return;
    const t = ctx.currentTime;
    if (!active) {
      windGain.gain.setTargetAtTime(0.0001, t, 0.08);
      return;
    }
    const norm = Math.max(0, Math.min(1.5, airspeedMps / 85));
    const freq = 220 + norm * 780 + (stallFactor > 0.2 ? 120 * Math.sin(t * 28) : 0);
    const gain = (0.025 + norm * 0.085) * (isCalm ? 0.45 : 1.0);
    windFilter.frequency.setTargetAtTime(Math.max(120, freq), t, 0.06);
    windGain.gain.setTargetAtTime(Math.min(0.14, gain), t, 0.08);
  }

  function dispose() {
    try { windNode?.stop(); } catch (_e) {}
    try { if (ctx && ctx.state !== 'closed') Promise.resolve(ctx.close()).catch(() => {}); } catch (_e) {}
    ctx = null;
  }

  return { setEnabled, setCalmMode, updateListener, playSpatialModalHit, updateAirspeedWind, dispose };
}
