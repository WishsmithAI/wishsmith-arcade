// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// MIT License - Wishsmith
// Meadow Kite Festival (kite_festival_duel) - generated web build. Three.js plus vendored GLTFLoader and SkeletonUtils.
import * as THREE from './toybox_juice/vendor/three.module.js';
import { GLTFLoader } from './toybox_juice/vendor/GLTFLoader.js';
import * as SkeletonUtils from './toybox_juice/vendor/SkeletonUtils.js'; const RECIPE = {"id":"kite_festival_duel","title":"Meadow Kite Festival","genre":"kite_festival_duel","theme":{"sky":"#5cc8ff","ground":"#4caf50","accent":"#ffd23f"},"params":{"introTime":1.2,"clearTime":3.2,"laneZ":2.6,"laneBand":1.5,"startX":0,"runner":{"speed":6.6,"backMul":0.7,"accel":26,"laneSpeed":4.2,"groundMul":0.6,"reelStep":0.3},"kite":{"tether":9,"minTether":2.4,"reelRate":6.5,"payRate":3.2,"tetherK":34,"tetherDamp":4,"gravity":7,"drag":1.25,"liftK":0.55,"liftMax":17,"spill":0.15,"radius":0.65,"handY":1.4,"groundY":0.35,"stunTime":1.3,"boostAccel":14,"knock":3},"thermal":{"radius":3,"catchR":2.5,"topPad":3,"updraft":6,"score":120,"timeBonus":1.5,"cooldown":4.5,"boostTime":1.4},"butterfly":{"radius":1.7,"score":60,"timeBonus":0.5},"coin":{"radius":1.5,"score":25},"arch":{"halfW":3,"low":1,"high":5.8,"score":150,"size":6.4},"windmill":{"hubY":6.8,"radius":2.8,"depth":3.2,"zOff":2.6,"cooldown":1.6,"size":9.5},"combo":{"window":4,"step":0.25,"max":3},"finish":{"timeScore":8,"heartScore":60,"duelBonus":100},"ai":{"idleP2":1.8,"idleP1":4,"targetY":4.2,"runMul":0.92,"reactDelay":0.2},"levels":[{"name":"Gentle Breeze Meadow","length":120,"time":62,"hearts":5,"wind":{"base":4.6,"amp":0.8,"period":9,"swing":0,"swingPeriod":12},"windmills":[[44,0],[84,1]],"arches":[[24,0],[34,1],[62,1],[100,0]],"thermals":[[16,0,6.2],[38,1,6.6],[70,0,6.2],[96,1,6.6]],"butterflies":8,"coinFirst":8,"coinEvery":7,"coinHighEvery":3,"stars":[2000,3800,5600],"tip":"Moving air flowing over a kite wing makes lift. Run into the wind for extra lift!"},{"name":"Gusty Hilltop","length":150,"time":70,"hearts":5,"wind":{"base":4,"amp":2.2,"period":6.5,"swing":12,"swingPeriod":10},"windmills":[[34,1],[58,0],[88,1],[112,0],[132,1]],"arches":[[22,0],[46,1],[74,0],[100,1],[124,0]],"thermals":[[14,1,6.4],[42,0,6.8],[66,1,6.4],[96,0,6.8],[120,1,6.4]],"butterflies":10,"coinFirst":8,"coinEvery":7,"coinHighEvery":3,"stars":[2500,4800,7000],"tip":"Gusts are bursts of faster wind. Faster wind lifts the kite higher, calmer wind lets it sink."},{"name":"Thermal Valley Storm","length":180,"time":78,"hearts":4,"wind":{"base":3.8,"amp":3.1,"period":5,"swing":24,"swingPeriod":8},"windmills":[[30,0],[52,1],[76,0],[100,1],[122,0],[146,1],[160,0]],"arches":[[20,1],[44,0],[64,1],[88,0],[112,1],[136,0],[154,1]],"thermals":[[12,0,6.5],[38,1,7],[60,0,6.5],[84,1,7],[108,0,6.5],[132,1,7]],"butterflies":12,"coinFirst":8,"coinEvery":6,"coinHighEvery":3,"stars":[3500,6500,9500],"tip":"Sunny ground heats the air. Warm air is lighter, so it rises in a thermal and carries kites up."}]}}; const P = RECIPE.params;
const TH = RECIPE.theme; const keys = Object.create(null);
const ui = { ai: true, aiBoth: /aiboth/.test(String(location.search)), t: 0, lastP1: -1e9, lastP2: -1e9, everP1: false, everP2: false, acting: 'none', role: 'p2', frames: 0 };
let SIM = null; let handleKeyEdge = function () {};
function snapshot() {
  try {
    const s = SIM.s, w = SIM.wind, r2 = function (v) { return Math.round(v * 100) / 100; };
    const pl = function (n) { const a = SIM.lanes[n]; return { x: r2(a.x), y: 0, z: r2(a.z), reeling: a.reel, kite: { x: r2(a.kx), y: r2(a.ky), z: r2(a.kz) } }; };
    return {
      game_id: RECIPE.id, genre: RECIPE.genre, phase: s.phase, level: s.level + 1, levels_total: P.levels.length, level_name: SIM.level.name,
      score: s.score, combo: s.combo, best_combo: s.bestCombo, hearts: s.hearts, time_left: r2(s.timeLeft), stars: s.stars,
      wind: { speed: r2(w.s), x: r2(w.x), z: r2(w.z) }, duel: { p1: SIM.lanes[0].score, p2: SIM.lanes[1].score, leader: s.leader },
      ai: { enabled: ui.ai, role: ui.role, acting: ui.acting }, p1: pl(0), p2: pl(1), won: s.phase === 'won', lost: s.phase === 'lost'
    };
  } catch (e) {
    return { game_id: RECIPE.id, genre: RECIPE.genre, phase: 'booting', score: 0, level: 1, ai: { enabled: ui.ai } };
  }
}
window.__WISHSMITH_PASSPORT__ = Object.assign(window.__WISHSMITH_PASSPORT__ || {}, {
  schema: 'wishsmith.passport_runtime/1',
  game_id: RECIPE.id,
  genre: RECIPE.genre,
  getState: function () { return snapshot(); },
  sendKey: function (code, holdMs) {
    try {
      const c = String(code); keys[c] = true; noteKey(c); handleKeyEdge(c);
      setTimeout(function () { keys[c] = false; }, typeof holdMs === 'number' ? holdMs : 120);
    } catch (e) {}
  }
});
function noteKey(c) {
  if (c === 'KeyW' || c === 'KeyA' || c === 'KeyS' || c === 'KeyD' || c === 'Space') { ui.lastP1 = ui.t; ui.everP1 = true; }
  else if (c.indexOf('Arrow') === 0 || c === 'Enter') { ui.lastP2 = ui.t; ui.everP2 = true; }
}
// ==SIM-START==
const TAU = Math.PI * 2;
function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function createSim(P) {
  const LV = P.levels, K = P.kite;
  const s = { phase: 'intro', phaseT: 0, level: 0, serial: 0, score: 0, startScore: 0, combo: 0, bestCombo: 0, comboT: -99, t: 0, lt: 0, timeLeft: 0, hearts: 0, bonus: 0, stars: 0, leader: -1, over: 0 };
  let lanes = [], coins = [], flies = [], thermals = [], arches = [], mills = [], events = [], wind = { x: -4, z: 0, s: 4, gust: 0 }; let rngSeed = 1;
  function rnd() { rngSeed = (rngSeed * 48271) % 2147483647; return rngSeed / 2147483647; }
  function laneZ(i) { return i === 0 ? -P.laneZ : P.laneZ; }
  function ev(type, lane, x, y, z, pts) { events.push({ type: type, lane: lane, x: x, y: y, z: z, pts: pts || 0, combo: s.combo }); if (events.length > 64) events.shift(); }
  function makeLane(i) {
    const x = P.startX, z = laneZ(i);
    return { i: i, x: x, z: z, vx: 0, vz: 0, kx: x - 3, ky: 3, kz: z, kvx: 0, kvy: 0, kvz: 0, len: K.tether, reel: false, stun: 0, boost: 0, grounded: false, done: false, score: 0, lastKx: x - 3, face: 1 };
  }
  function buildLevel(li) {
    const L = LV[li]; rngSeed = 1000 + li * 77; s.level = li; s.serial++; lanes = [makeLane(0), makeLane(1)];
    coins = []; flies = []; thermals = []; arches = []; mills = [];
    for (let i = 0; i < 2; i++) {
      let k = 0;
      for (let x = L.coinFirst + i * 3; x < L.length - 6; x += L.coinEvery) {
        k++; const high = (k % L.coinHighEvery) === 0;
        coins.push({ x: x, y: high ? 3.0 + rnd() * 3.4 : 1.2, z: laneZ(i) + (rnd() - 0.5) * 1.6, lane: i, got: false });
      }
    }
    for (let j = 0; j < L.butterflies; j++) {
      const lane = j % 2;
      flies.push({ x: 12 + (L.length - 26) * (j + 0.5) / L.butterflies, y: 2.6 + rnd() * 4.4, z: laneZ(lane) + (rnd() - 0.5) * 2, ph: rnd() * TAU, lane: lane, got: false });
    }
    for (const t of L.thermals) thermals.push({ x: t[0], y: t[2], z: laneZ(t[1]), lane: t[1], cd: 0 });
    for (const a of L.arches) arches.push({ x: a[0], z: laneZ(a[1]), lane: a[1], passed: false });
    for (const m of L.windmills) mills.push({ x: m[0], z: laneZ(m[1]) + (m[1] === 0 ? -1 : 1) * P.windmill.zOff, lane: m[1], cd: 0 });
    s.timeLeft = L.time; s.hearts = L.hearts; s.lt = 0; s.combo = 0; s.comboT = -99; s.bonus = 0; s.stars = 0; s.leader = -1; s.startScore = s.score; s.phase = 'intro'; s.phaseT = 0;
  }
  function restart(full) {
    if (full) { s.score = 0; s.over = 0; buildLevel(0); } else { s.score = s.startScore; buildLevel(s.level); }
  }
  function flyPos(f, t) { return { x: f.x + Math.sin(t * 0.9 + f.ph) * 1.8, y: f.y + Math.sin(t * 1.3 + f.ph * 2) * 0.9, z: f.z + Math.cos(t * 0.7 + f.ph) * 0.9 }; }
  function computeWind(t) {
    const w = LV[s.level].wind;
    const sp = Math.max(0.3, w.base + w.amp * (0.6 * Math.sin(t * TAU / w.period) + 0.4 * Math.sin(t * TAU / (w.period * 0.37) + 1.1)));
    const th = (w.swing * Math.PI / 180) * Math.sin(t * TAU / w.swingPeriod);
    wind.x = -sp * Math.cos(th); wind.z = sp * Math.sin(th); wind.s = sp; wind.gust = (sp - w.base) / Math.max(0.5, w.amp);
  }
  function award(lane, base, type, x, y, z) {
    if (s.lt - s.comboT > P.combo.window) s.combo = 0; s.combo++; s.comboT = s.lt; if (s.combo > s.bestCombo) s.bestCombo = s.combo;
    const mult = Math.min(P.combo.max, 1 + P.combo.step * (s.combo - 1)); const pts = Math.round(base * mult);
    s.score += pts; lanes[lane].score += pts; ev(type, lane, x, y, z, pts); return pts;
  }
  function updateUp(ln) {
    let up = 0;
    for (const th of thermals) {
      if (Math.hypot(ln.kx - th.x, ln.kz - th.z) < P.thermal.radius && ln.ky < th.y + P.thermal.topPad) up = P.thermal.updraft;
    }
    return up;
  }
  function stepKite(ln, dt) {
    const hx = ln.x, hy = K.handY, hz = ln.z, up = updateUp(ln); const rx = wind.x - ln.kvx, ry = up - ln.kvy, rz = wind.z - ln.kvz;
    const sp = Math.hypot(rx, rz); let lift = Math.min(K.liftMax, K.liftK * sp * sp); if (ln.reel) lift *= K.spill; if (ln.stun > 0) lift = 0;
    let ax = K.drag * rx, ay = -K.gravity + K.drag * ry + lift + (ln.boost > 0 ? K.boostAccel : 0), az = K.drag * rz; if (ln.stun > 0) ay -= 4;
    const dx = ln.kx - hx, dy = ln.ky - hy, dz = ln.kz - hz; const dist = Math.hypot(dx, dy, dz);
    if (dist > ln.len && dist > 0.001) {
      const nx = dx / dist, ny = dy / dist, nz = dz / dist, st = dist - ln.len; const vr = Math.max(0, ln.kvx * nx + ln.kvy * ny + ln.kvz * nz);
      const f = K.tetherK * st + K.tetherDamp * vr; ax -= nx * f; ay -= ny * f; az -= nz * f;
    }
    ln.kvx += ax * dt; ln.kvy += ay * dt; ln.kvz += az * dt; ln.kx += ln.kvx * dt; ln.ky += ln.kvy * dt; ln.kz += ln.kvz * dt; ln.grounded = false;
    if (ln.ky < K.groundY) { ln.ky = K.groundY; if (ln.kvy < 0) ln.kvy = 0; ln.kvx *= 0.92; ln.kvz *= 0.92; ln.grounded = true; }
  }
  function play(dt, ins) {
    const L = LV[s.level]; s.lt += dt; s.timeLeft -= dt; computeWind(s.lt);
    for (let i = 0; i < 2; i++) {
      const ln = lanes[i], inp = ins[i];
      if (ln.done) { ln.vx *= 0.9; inp.dx = 0; inp.dz = 0; inp.reel = false; }
      if (inp.dx === 0 && inp.reel && !ln.done) inp.dx = P.runner.reelStep;
      const mul = (inp.dx < 0 ? P.runner.backMul : 1) * (ln.grounded ? P.runner.groundMul : 1); const tv = inp.dx * P.runner.speed * mul;
      ln.vx += clamp(tv - ln.vx, -P.runner.accel * dt, P.runner.accel * dt); ln.vz = inp.dz * P.runner.laneSpeed;
      ln.x = clamp(ln.x + ln.vx * dt, P.startX - 3, L.length + 3); ln.z = clamp(ln.z + ln.vz * dt, laneZ(i) - P.laneBand, laneZ(i) + P.laneBand);
      if (Math.abs(ln.vx) > 0.3) ln.face = ln.vx > 0 ? 1 : -1;
      if (!ln.done && ln.x >= L.length) { ln.done = true; ev('finish', i, ln.x, 1.2, ln.z, 0); }
      ln.reel = !!inp.reel; const target = ln.reel ? K.minTether : K.tether; ln.len += clamp(target - ln.len, -K.reelRate * dt, K.payRate * dt);
      if (ln.stun > 0) ln.stun -= dt; if (ln.boost > 0) ln.boost -= dt; ln.lastKx = ln.kx; stepKite(ln, dt * 0.5); stepKite(ln, dt * 0.5);
    }
    for (const th of thermals) if (th.cd > 0) th.cd -= dt; for (const m of mills) if (m.cd > 0) m.cd -= dt;
    for (let i = 0; i < 2; i++) {
      const ln = lanes[i];
      for (const c of coins) {
        if (c.got) continue; const dr = Math.hypot(ln.x - c.x, 1.0 - c.y, ln.z - c.z), dk = Math.hypot(ln.kx - c.x, ln.ky - c.y, ln.kz - c.z);
        if (dr < P.coin.radius || dk < P.coin.radius + K.radius) { c.got = true; award(i, P.coin.score, 'coin', c.x, c.y, c.z); }
      }
      for (const f of flies) {
        if (f.got) continue; const fp = flyPos(f, s.lt);
        if (Math.hypot(ln.kx - fp.x, ln.ky - fp.y, ln.kz - fp.z) < P.butterfly.radius + K.radius) {
          f.got = true; award(i, P.butterfly.score, 'butterfly', fp.x, fp.y, fp.z); s.timeLeft += P.butterfly.timeBonus;
        }
      }
      for (const th of thermals) {
        if (th.cd > 0 || th.lane !== i) continue;
        if (Math.hypot(ln.kx - th.x, ln.ky - th.y, ln.kz - th.z) < P.thermal.catchR) {
          th.cd = P.thermal.cooldown; ln.boost = P.thermal.boostTime; s.timeLeft += P.thermal.timeBonus;
          award(i, P.thermal.score, 'thermal', th.x, th.y, th.z);
        }
      }
      for (const a of arches) {
        if (a.passed || a.lane !== i) continue;
        if (ln.lastKx < a.x && ln.kx >= a.x && Math.abs(ln.kz - a.z) < P.arch.halfW) {
          a.passed = true;
          if (ln.ky >= P.arch.low && ln.ky <= P.arch.high) award(i, P.arch.score, 'arch', a.x, ln.ky, a.z); else ev('archmiss', i, a.x, ln.ky, a.z, 0);
        }
      }
      for (const m of mills) {
        if (m.cd > 0 || ln.stun > 0 || m.lane !== i) continue; const wm = P.windmill, dx = ln.kx - m.x, dy = ln.ky - wm.hubY;
        if (dx * dx + dy * dy < (wm.radius + K.radius) * (wm.radius + K.radius) && Math.abs(ln.kz - m.z) < wm.depth) {
          m.cd = wm.cooldown; ln.stun = K.stunTime; ln.kvx -= K.knock; ln.kvy -= 4; s.hearts--; s.combo = 0; ev('hit', i, ln.kx, ln.ky, ln.kz, 0);
        }
      }
    }
    if (lanes[0].done && lanes[1].done) {
      s.bonus = Math.round(Math.max(0, s.timeLeft) * P.finish.timeScore) + s.hearts * P.finish.heartScore; const d = lanes[0].score - lanes[1].score;
      s.leader = d > 0 ? 0 : (d < 0 ? 1 : -1); s.bonus += P.finish.duelBonus; s.score += s.bonus;
      s.stars = s.score - s.startScore >= L.stars[2] ? 3 : (s.score - s.startScore >= L.stars[1] ? 2 : (s.score - s.startScore >= L.stars[0] ? 1 : 0));
      s.phase = s.level >= LV.length - 1 ? 'won' : 'clear'; s.phaseT = 0;
      ev(s.phase === 'won' ? 'win' : 'clear', s.leader, lanes[0].x, 2, 0, s.bonus);
    } else if (s.timeLeft <= 0 || s.hearts <= 0) {
      s.timeLeft = Math.max(0, s.timeLeft); s.hearts = Math.max(0, s.hearts); s.phase = 'lost'; s.phaseT = 0; s.over++;
      ev('lose', -1, lanes[0].x, 2, 0, 0);
    }
  }
  function step(dt, in1, in2) {
    const ins = [in1, in2];
    if (s.phase === 'intro') {
      s.phaseT += dt;
      if (in1.any || in2.any || s.phaseT >= P.introTime) { s.phase = 'play'; s.phaseT = 0; ev('go', -1, 0, 0, 0, 0); }
    }
    if (s.phase === 'play') play(dt, ins);
    else if (s.phase === 'clear') {
      s.phaseT += dt; if (s.phaseT >= P.clearTime) buildLevel(s.level + 1);
    } else if (s.phase === 'lost' || s.phase === 'won') s.phaseT += dt;
    else if (s.phase === 'intro') computeWind(s.lt);
  }
  function ai(i) {
    const ln = lanes[i], L = LV[s.level], inp = { dx: 0, dz: 0, reel: false, any: false }; if (!ln || ln.done) return inp; inp.dx = P.ai.runMul;
    let tz = laneZ(i), wantY = P.ai.targetY, danger = false; const safeY = P.windmill.hubY - P.windmill.radius - K.radius - 0.4;
    for (const m of mills) {
      if (m.lane !== i) continue;
      if (ln.kx > m.x - 10 && ln.kx < m.x + 3.5) { danger = true; tz = laneZ(i) - (m.z < 0 ? -1 : 1) * P.laneBand; }
    }
    if (danger) { wantY = Math.min(wantY, safeY - 0.8); if (ln.ky > safeY - 0.2) inp.reel = true; }
    else {
      for (const th of thermals) if (th.lane === i && ln.kx > th.x - 9 && ln.kx < th.x + 1 && th.cd <= 0) wantY = th.y;
      for (const a of arches) if (a.lane === i && !a.passed && ln.kx > a.x - 9 && ln.kx < a.x) wantY = Math.min(wantY, 5);
      inp.reel = ln.ky > wantY + 0.9;
      if (!inp.reel) { let best = 99; for (const c of coins) { if (!c.got && c.lane === i && c.x > ln.x && c.x - ln.x < best) { best = c.x - ln.x; tz = c.z; } } }
    }
    inp.dz = clamp((tz - ln.z) * 2.5, -1, 1); return inp;
  }
  buildLevel(0);
  return { s: s, P: P, step: step, ai: ai, restart: restart, flyPos: flyPos,
    get lanes() { return lanes; }, get coins() { return coins; }, get flies() { return flies; }, get thermals() { return thermals; }, get arches() { return arches; }, get mills() { return mills; }, get wind() { return wind; }, get level() { return LV[s.level]; },
    take: function () { const e = events; events = []; return e; } };
}
// ==SIM-END==

SIM = createSim(P); const KP = P.kite, WM = P.windmill; let actx = null; let lastVoice = -10;
function ensureAudio() {
  try {
    if (!actx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) actx = new AC(); }
    if (actx && actx.state === 'suspended') actx.resume();
  } catch (e) {}
}
function voice(id) {
  try { const a = new Audio('./voices/opus/' + id + '.ogg'); a.volume = 0.8; a.play().catch(function () {}); } catch (e) {}
}
function say(id) {
  if (ui.t - lastVoice < 3.0) return; lastVoice = ui.t; voice(id);
}
function tone(f0, f1, dur, type, vol) {
  try {
    if (!actx) return; const t = actx.currentTime, o = actx.createOscillator(), g = actx.createGain(); o.type = type || 'sine';
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur); g.gain.setValueAtTime(vol || 0.1, t);
    g.gain.exponentialRampToValueAtTime(0.0005, t + dur); o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + dur + 0.02);
  } catch (e) {}
}
const SFX = {
  coin: [[880, 1320, 0.12, 'square', 0.06]], butterfly: [[700, 1400, 0.16, 'sine', 0.1], [1050, 1700, 0.2, 'triangle', 0.06]],
  thermal: [[300, 900, 0.35, 'triangle', 0.13], [600, 1500, 0.4, 'sine', 0.08]], arch: [[520, 1040, 0.2, 'triangle', 0.12], [780, 1560, 0.25, 'sine', 0.07]],
  hit: [[220, 60, 0.35, 'sawtooth', 0.14]], go: [[400, 800, 0.25, 'triangle', 0.1]], lose: [[300, 80, 0.7, 'sawtooth', 0.11]], miss: [[260, 160, 0.18, 'square', 0.05]],
  clear: [[523, 1046, 0.5, 'triangle', 0.13], [784, 1568, 0.6, 'sine', 0.09]], win: [[523, 1046, 0.6, 'triangle', 0.14], [659, 1318, 0.7, 'sine', 0.1], [784, 1568, 0.8, 'sine', 0.08]]
};
function sfx(kind) { (SFX[kind] || []).forEach(function (a) { tone(a[0], a[1], a[2], a[3], a[4]); }); }
const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(1280, 720, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12; renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; const scene = new THREE.Scene();
const mixHex = function (a, b, t) { return '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString(); };
(function () {
  const cv = document.createElement('canvas'); cv.width = 4; cv.height = 256; const c = cv.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, mixHex(TH.sky, '#1d6fd1', 0.45)); g.addColorStop(0.55, TH.sky); g.addColorStop(1, mixHex(TH.sky, '#ffffff', 0.78));
  c.fillStyle = g; c.fillRect(0, 0, 4, 256); const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; scene.background = tex;
})();
scene.fog = new THREE.Fog(mixHex(TH.sky, '#ffffff', 0.7), 70, 260); const camera = new THREE.PerspectiveCamera(48, 16 / 9, 0.5, 700);
camera.position.set(4, 7.6, 22.5); camera.lookAt(4, 3.6, 0); const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x6aa84f, 0.95); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0c8, 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -46; sun.shadow.camera.right = 46; sun.shadow.camera.top = 34; sun.shadow.camera.bottom = -34; sun.shadow.camera.near = 1; sun.shadow.camera.far = 160;
sun.shadow.bias = -0.0004; scene.add(sun); scene.add(sun.target);
const rim = new THREE.DirectionalLight(0xffc58a, 0.75); rim.position.set(30, 18, -40); scene.add(rim);
function mat(color, rough, emissive) { const m = new THREE.MeshStandardMaterial({ color: color, roughness: rough === undefined ? 0.75 : rough, metalness: 0.03 }); if (emissive) { m.emissive = new THREE.Color(emissive); m.emissiveIntensity = 0.5; } return m; }
function mesh(geo, m, x, y, z, parent) { const o = new THREE.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); o.userData.own = true; if (parent) parent.add(o); return o; }
const lawnTex = (function () {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 8; const c = cv.getContext('2d');
  c.fillStyle = TH.ground; c.fillRect(0, 0, 64, 8); c.fillStyle = mixHex(TH.ground, '#d8ff9a', 0.16); c.fillRect(64, 0, 64, 8);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(70, 1); return t;
})();
const lawn = new THREE.Mesh(new THREE.PlaneGeometry(840, 240), new THREE.MeshStandardMaterial({ map: lawnTex, roughness: 1 }));
lawn.rotation.x = -Math.PI / 2; lawn.position.set(150, 0, -10); lawn.receiveShadow = true; scene.add(lawn);
for (let i = 0; i < 2; i++) {
  const lp = new THREE.Mesh(new THREE.PlaneGeometry(840, 3.6), new THREE.MeshStandardMaterial({ color: mixHex(TH.ground, '#fff3b0', 0.3), roughness: 1, transparent: true, opacity: 0.55 }));
  lp.rotation.x = -Math.PI / 2; lp.position.set(150, 0.02, i === 0 ? -P.laneZ : P.laneZ); lp.receiveShadow = true; scene.add(lp);
}
(function () {
  let seed = 31; const rn = function () { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 12; i++) {
    const h = mesh(new THREE.SphereGeometry(1, 20, 12), mat(mixHex(TH.ground, '#2f7d4a', 0.25 + rn() * 0.3), 1), -40 + i * 38 + rn() * 10, -4, -95 - rn() * 25, scene);
    h.scale.set(34 + rn() * 20, 12 + rn() * 10, 22);
  }
  const trunk = new THREE.CylinderGeometry(0.28, 0.4, 2.2, 8), crown = new THREE.ConeGeometry(1.7, 3.6, 9), tm = mat('#8a5a2b', 0.9), cm = mat(mixHex(TH.ground, '#1f6b35', 0.5), 0.9);
  for (let i = 0; i < 44; i++) {
    const g = new THREE.Group(); g.position.set(-20 + i * 5.2 + rn() * 3, 0, -16 - rn() * 22);
    mesh(trunk, tm, 0, 1.1, 0, g).castShadow = true; mesh(crown, cm, 0, 3.8, 0, g).castShadow = true; mesh(crown, cm, 0, 5.4, 0, g).scale.set(0.75, 0.75, 0.75);
    g.scale.setScalar(0.9 + rn() * 0.9); scene.add(g);
  }
  const fl = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 6, 5), new THREE.MeshStandardMaterial({ roughness: 0.8 }), 520);
  const cols = ['#ff6fa8', '#ffe14d', '#ffffff', '#b58cff', '#ff9f43'], m4 = new THREE.Matrix4(), cc = new THREE.Color();
  for (let i = 0; i < 520; i++) {
    let z = -18 + rn() * 34; if (Math.abs(z) < 5.4) z = z < 0 ? z - 6 : z + 6;
    m4.makeTranslation(-20 + rn() * 300, 0.17, z); fl.setMatrixAt(i, m4); fl.setColorAt(i, cc.set(cols[Math.floor(rn() * cols.length)]));
  }
  scene.add(fl);
})();
const cloudTex = (function () {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d');
  for (let i = 0; i < 7; i++) {
    const x = 28 + i * 12, y = 64 + Math.sin(i * 1.7) * 14, r = 26 + (i % 3) * 8, g = c.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  }
  return new THREE.CanvasTexture(cv);
})();
const clouds = [];
for (let i = 0; i < 16; i++) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, transparent: true, opacity: 0.85, depthWrite: false, fog: false }));
  sp.position.set(-60 + i * 22, 24 + (i % 4) * 5, -70 - (i % 3) * 14); sp.scale.set(34, 17, 1); scene.add(sp); clouds.push(sp);
}
const BBOX = {
  anim_hero_adventurer: [1.546, 2.016, 0.773], anim_hero_gardener: [1.547, 2.459, 1.473], anim_golf_windmill_spin: [2.987, 2.915, 2.981], party_balloon_arch: [2.497, 2.5, 1.824],
  animal_butterfly: [0.248, 0.35, 0.111], animal_bunny: [0.808, 0.48, 0.605], plat_star_coin: [0.8, 0.8, 0.539], party_podium_winners: [0.524, 1.1, 1.003]
};
const assetState = {}, assetWaiters = {}, loader = new GLTFLoader(), mixers = []; let stageMixers = [], stageMode = false, lvGen = 0;
function loadAsset(id) {
  assetState[id] = 'pending';
  try {
    loader.load('./assets/' + id + '.glb', function (gltf) {
      try {
        assetState[id] = { scene: gltf.scene, clips: gltf.animations || [] }; const w = assetWaiters[id] || []; assetWaiters[id] = [];
        w.forEach(function (cb) { try { cb(assetState[id]); } catch (e) {} });
      } catch (e) { assetState[id] = 'failed'; }
    }, undefined, function () { assetState[id] = 'failed'; assetWaiters[id] = []; });
  } catch (e) { assetState[id] = 'failed'; }
}
function onAsset(id, cb) {
  const st = assetState[id]; if (st === 'failed') return;
  if (st && st !== 'pending') { try { cb(st); } catch (e) {} return; }
  (assetWaiters[id] = assetWaiters[id] || []).push(cb); if (!st) loadAsset(id);
}
function findClip(clips, want) {
  const w = String(want).toLowerCase(); for (let i = 0; i < clips.length; i++) if (String(clips[i].name).toLowerCase() === w) return clips[i];
  for (let i = 0; i < clips.length; i++) if (String(clips[i].name).toLowerCase().indexOf(w) >= 0) return clips[i]; return null;
}
function playClip(info, want) {
  if (!info || !info.mixer || info.cur === want) return; const clip = findClip(info.clips, want); if (!clip) return;
  const next = info.mixer.clipAction(clip); next.reset().play(); if (info.curAction) info.curAction.crossFadeTo(next, 0.2, false);
  info.curAction = next; info.cur = want;
}
function spawn(id, o) {
  const myGen = lvGen, isStage = stageMode, g = new THREE.Group(); const fb = o.fallback ? o.fallback() : null; if (fb) g.add(fb);
  const info = { group: g, mixer: null, clips: [], cur: '', curAction: null, model: null, fb: fb };
  onAsset(id, function (asset) {
    if (isStage && myGen !== lvGen) return; const m = SkeletonUtils.clone(asset.scene), fix = new THREE.Group();
    fix.add(m); fix.updateMatrixWorld(true); const bb = BBOX[id], sz0 = new THREE.Box3().setFromObject(fix).getSize(new THREE.Vector3());
    let maxDim = Math.max(sz0.x, sz0.y, sz0.z); if (!isFinite(maxDim) || maxDim < 0.05) maxDim = Math.max(bb[0], bb[1], bb[2]);
    m.scale.setScalar((o.size / maxDim) * (o.mul || 1)); fix.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(fix), c = box.getCenter(new THREE.Vector3());
    fix.position.set(-c.x, -(o.center ? c.y : box.min.y), -c.z); const holder = new THREE.Group(); holder.rotation.y = o.rotY || 0; holder.add(fix);
    holder.traverse(function (n) { if (n.isMesh) { n.castShadow = !!o.shadow; if (n.isSkinnedMesh) n.frustumCulled = false; } });
    if (fb) g.remove(fb); g.add(holder); info.model = holder; info.fb = null;
    if (asset.clips.length) {
      info.clips = asset.clips; info.mixer = new THREE.AnimationMixer(m); (isStage ? stageMixers : mixers).push(info.mixer);
      playClip(info, o.clip || 'idle');
    }
  });
  g.userData.info = info; return g;
}
function fbHero(col) {
  return function () {
    const g = new THREE.Group();
    mesh(new THREE.CapsuleGeometry(0.34, 0.8, 4, 10), mat(col, 0.6), 0, 0.8, 0, g).castShadow = true; mesh(new THREE.SphereGeometry(0.3, 12, 10), mat('#ffd9b0', 0.7), 0, 1.6, 0, g);
    return g;
  };
}
function fbCoin() { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 18), mat('#ffd23f', 0.35, '#ff9a00'), 0, 0, 0, g).rotation.x = Math.PI / 2; return g; }
function fbButterfly() {
  const g = new THREE.Group(), wm = mat('#ff7ac8', 0.6, '#ff3fa0'); wm.side = THREE.DoubleSide;
  for (const sx of [-1, 1]) mesh(new THREE.CircleGeometry(0.28, 10), wm, sx * 0.2, 0, 0, g); return g;
}
function fbBunny() {
  const g = new THREE.Group(), wm = mat('#f4efe6', 0.9);
  mesh(new THREE.SphereGeometry(0.38, 12, 10), wm, 0, 0.38, 0, g); mesh(new THREE.SphereGeometry(0.22, 10, 8), wm, 0.3, 0.65, 0, g);
  for (const sz of [-0.09, 0.09]) mesh(new THREE.CapsuleGeometry(0.06, 0.28, 3, 6), wm, 0.28, 1.0, sz, g); return g;
}
function fbMill() {
  const g = new THREE.Group(), bl = new THREE.Group();
  mesh(new THREE.CylinderGeometry(0.9, 1.5, WM.hubY, 12), mat('#f7efe0', 0.8), 0, WM.hubY / 2, 0, g).castShadow = true;
  bl.position.set(0, WM.hubY, 1.0); bl.userData.blades = true; g.add(bl);
  for (let i = 0; i < 4; i++) mesh(new THREE.BoxGeometry(0.5, WM.radius, 0.1), mat('#ffffff', 0.6), Math.cos(i * Math.PI / 2) * WM.radius / 2, Math.sin(i * Math.PI / 2) * WM.radius / 2, 0, bl).rotation.z = i * Math.PI / 2 + Math.PI / 2;
  return g;
}
function fbArch() {
  const g = new THREE.Group(), cols = ['#ff5d73', '#ffd23f', '#4dd0e1', '#7bd88f', '#b58cff'], sg = new THREE.SphereGeometry(0.46, 10, 8);
  for (let i = 0; i < 12; i++) mesh(sg, mat(cols[i % 5], 0.4), i < 6 ? -3 : 3, 0.5 + (i % 6) * 0.95, 0, g).castShadow = true;
  for (let i = 0; i <= 8; i++) { const a = Math.PI * i / 8; mesh(sg, mat(cols[i % 5], 0.4), Math.cos(a) * 3, 5.6 + Math.sin(a), 0, g); }
  return g;
}
function fbPodium() {
  const g = new THREE.Group();
  [[0, 0.9, '#ffd23f'], [-1.3, 0.6, '#cfd8dc'], [1.3, 0.45, '#d9985f']].forEach(function (d) { mesh(new THREE.BoxGeometry(1.2, d[1], 1.4), mat(d[2], 0.5), d[0], d[1] / 2, 0, g).castShadow = true; });
  return g;
}
const starTex = (function () {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const c = cv.getContext('2d'), gr = c.createRadialGradient(64, 64, 2, 64, 64, 62);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = gr; c.fillRect(0, 0, 128, 128); c.translate(64, 64); c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 3;
  for (let i = 0; i < 8; i++) { c.rotate(Math.PI / 4); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -(i % 2 ? 40 : 62)); c.stroke(); }
  return new THREE.CanvasTexture(cv);
})();
const fxStars = [], fxRings = [], ringGeo = new THREE.RingGeometry(0.82, 1, 40);
for (let i = 0; i < 20; i++) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, fog: false }));
  sp.visible = false; sp.userData.life = 0; scene.add(sp); fxStars.push(sp);
  const rm = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, side: THREE.DoubleSide, fog: false }));
  rm.visible = false; rm.userData.life = 0; scene.add(rm); fxRings.push(rm);
}
const coinGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, color: '#ffd23f', transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); coinGlow.scale.setScalar(1.6);
let fxIdx = 0;
function burst(x, y, z, color, size) {
  const i = fxIdx++ % fxStars.length, sp = fxStars[i], rm = fxRings[i];
  sp.position.set(x, y, z); sp.material.color.set(color); sp.visible = true; sp.userData.life = 0.55; sp.userData.size = size;
  rm.position.set(x, y, z); rm.material.color.set(color); rm.visible = true; rm.userData.life = 0.7; rm.userData.size = size; rm.quaternion.copy(camera.quaternion);
}
function updateFx(dt) {
  for (let i = 0; i < fxStars.length; i++) {
    const sp = fxStars[i], rm = fxRings[i];
    if (sp.userData.life > 0) { sp.userData.life -= dt; const k = Math.max(0, sp.userData.life / 0.55); sp.material.opacity = k; sp.scale.setScalar(sp.userData.size * (1.8 - k)); if (sp.userData.life <= 0) sp.visible = false; }
    if (rm.userData.life > 0) { rm.userData.life -= dt; const k = Math.max(0, rm.userData.life / 0.7); rm.material.opacity = k * 0.8; rm.scale.setScalar(rm.userData.size * (0.5 + (1 - k) * 2.2)); if (rm.userData.life <= 0) rm.visible = false; }
  }
}
const lv = { group: new THREE.Group(), coins: [], flies: [], thermals: [], arches: [], mills: [], socks: [], bunnies: [], extras: [], built: -1 };
scene.add(lv.group);
function clearLevel() {
  lv.group.traverse(function (n) { if (n.userData && n.userData.own) { if (n.geometry) n.geometry.dispose(); if (n.material && n.material.dispose) n.material.dispose(); } });
  while (lv.group.children.length) lv.group.remove(lv.group.children[0]); stageMixers = []; lvGen++;
  lv.coins = []; lv.flies = []; lv.thermals = []; lv.arches = []; lv.mills = []; lv.socks = []; lv.bunnies = []; lv.extras = [];
}
function makeSock(x) {
  const g = new THREE.Group(); g.position.set(x, 0, -9);
  mesh(new THREE.CylinderGeometry(0.07, 0.09, 4.2, 6), mat('#ffffff', 0.5), 0, 2.1, 0, g).castShadow = true;
  const arm = new THREE.Group(); arm.position.set(0, 4.1, 0); g.add(arm); const segs = []; let parent = arm;
  for (let i = 0; i < 5; i++) {
    const s = mesh(new THREE.BoxGeometry(0.62, 0.22, 0.04), mat(i % 2 ? '#ffffff' : '#ff5d73', 0.6), 0.31, 0, 0, null); s.material.side = THREE.DoubleSide;
    const piv = new THREE.Group(); piv.position.set(i === 0 ? 0 : 0.62, 0, 0); piv.add(s); parent.add(piv); parent = piv; segs.push(piv);
  }
  g.userData.arm = arm; g.userData.segs = segs; return g;
}
function makeThermal(t) {
  const g = new THREE.Group(); g.position.set(t.x, 0, t.z); const col = new THREE.Color(TH.accent), h = t.y + P.thermal.topPad;
  const ring = mesh(new THREE.TorusGeometry(P.thermal.catchR - 0.35, 0.22, 10, 36), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }), 0, t.y, 0, g);
  const colm = mesh(new THREE.CylinderGeometry(P.thermal.radius, P.thermal.radius, h, 20, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), 0, h / 2, 0, g);
  const parts = [];
  for (let i = 0; i < 14; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, color: col, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); sp.scale.setScalar(0.6); sp.userData.ph = i / 14; sp.userData.a = i * 2.4; g.add(sp); parts.push(sp); }
  g.userData = { ring: ring, col: colm, parts: parts, h: h }; return g;
}
function buildLevelVisuals() {
  clearLevel(); stageMode = true; const L = SIM.level, g = lv.group; lv.built = SIM.s.serial;
  for (const c of SIM.coins) { const o = spawn('plat_star_coin', { size: 0.95, shadow: true, center: true, fallback: fbCoin }); o.position.set(c.x, c.y, c.z); o.add(coinGlow.clone()); g.add(o); lv.coins.push(o); }
  for (const f of SIM.flies) { const o = spawn('animal_butterfly', { size: 0.9, center: true, clip: 'flutter', fallback: fbButterfly }); g.add(o); lv.flies.push(o); }
  for (const t of SIM.thermals) { const o = makeThermal(t); g.add(o); lv.thermals.push(o); }
  for (const a of SIM.arches) { const o = spawn('party_balloon_arch', { size: P.arch.size, shadow: true, fallback: fbArch }); o.position.set(a.x, 0, a.z - 3.2); g.add(o); lv.arches.push(o); }
  for (const m of SIM.mills) {
    const o = spawn('anim_golf_windmill_spin', { size: WM.size, shadow: true, clip: 'idle', fallback: fbMill }); o.position.set(m.x, 0, m.z); g.add(o);
    const zone = mesh(new THREE.RingGeometry(WM.radius - 0.14, WM.radius, 40), new THREE.MeshBasicMaterial({ color: '#ff5a36', transparent: true, opacity: 0.6, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }), m.x, WM.hubY, m.z + 0.4, g);
    lv.mills.push({ obj: o, zone: zone });
  }
  for (let x = 6; x < L.length + 30; x += 30) { const o = makeSock(x); g.add(o); lv.socks.push(o); }
  for (let i = 0; i < 9; i++) {
    const o = spawn('animal_bunny', { size: 0.85, clip: 'hop', rotY: 0, fallback: fbBunny });
    o.position.set(10 + i * (L.length / 8), 0, i % 2 ? 9.5 : -11); o.userData.ph = i * 1.3; g.add(o); lv.bunnies.push(o);
  }
  const fin = new THREE.Group(); fin.position.set(L.length, 0, 0);
  const chk = (function () { const cv = document.createElement('canvas'); cv.width = 64; cv.height = 8; const c = cv.getContext('2d'); for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#111' : '#fff'; c.fillRect(i * 4, 0, 4, 8); } const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const line = mesh(new THREE.PlaneGeometry(1.2, 14), new THREE.MeshBasicMaterial({ map: chk }), 0, 0.03, 0, fin); line.rotation.x = -Math.PI / 2;
  for (const pz of [-6, 6]) mesh(new THREE.CylinderGeometry(0.12, 0.12, 7, 8), mat('#ffffff', 0.5), 0, 3.5, pz, fin).castShadow = true;
  const ban = mesh(new THREE.BoxGeometry(0.2, 1.2, 12), mat(TH.accent, 0.5, TH.accent), 0, 6.8, 0, fin); g.add(fin);
  const st = new THREE.Group(); st.position.set(P.startX, 0, 0);
  const sl = mesh(new THREE.PlaneGeometry(0.5, 14), new THREE.MeshBasicMaterial({ color: '#ffffff' }), 0, 0.03, 0, st); sl.rotation.x = -Math.PI / 2; g.add(st);
  const pod = spawn('party_podium_winners', { size: 3.4, shadow: true, fallback: fbPodium }); pod.position.set(L.length + 8, 0, -1); g.add(pod);
  lv.pod = pod; stageMode = false;
}
const heroes = [
  spawn('anim_hero_adventurer', { size: 2.2, rotY: Math.PI / 2, shadow: true, clip: 'idle', fallback: fbHero('#3b82f6') }),
  spawn('anim_hero_gardener', { size: 2.2, rotY: Math.PI / 2, shadow: true, clip: 'idle', fallback: fbHero('#f97316') })
]; heroes.forEach(function (h) { scene.add(h); }); const laneCols = ['#3b82f6', '#f97316'];
function makeKite(i) {
  const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
  const pts = [[0, 0.95, 0], [-0.62, 0.2, 0], [0, -0.85, 0], [0.62, 0.2, 0]], cen = [0, 0.15, 0], pos = [], colr = [];
  const c1 = new THREE.Color(laneCols[i]), c2 = new THREE.Color(TH.accent);
  for (let q = 0; q < 4; q++) {
    const a = pts[q], b = pts[(q + 1) % 4], cc = q % 2 ? c2 : c1;
    pos.push(a[0], a[1], a[2], b[0], b[1], b[2], cen[0], cen[1], cen[2]); for (let v = 0; v < 3; v++) colr.push(cc.r, cc.g, cc.b);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); geo.computeVertexNormals();
  const km = mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.6 }), 0, 0, 0, inner); km.castShadow = true;
  g.scale.setScalar(1.5); const N = 9, tp = [], tgeo = new THREE.BufferGeometry(), idx = []; for (let n = 0; n < N; n++) tp.push(new THREE.Vector3());
  tgeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 2 * 3), 3));
  for (let n = 0; n < N - 1; n++) idx.push(n * 2, n * 2 + 1, n * 2 + 2, n * 2 + 1, n * 2 + 3, n * 2 + 2); tgeo.setIndex(idx);
  const tail = new THREE.Mesh(tgeo, new THREE.MeshBasicMaterial({ color: i ? '#ffd23f' : '#ff5d73', side: THREE.DoubleSide })); tail.frustumCulled = false;
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12 * 3), 3));
  const line = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: '#ffffff' })); line.frustumCulled = false;
  scene.add(g); scene.add(tail); scene.add(line);
  return { group: g, inner: inner, tp: tp, tail: tail, line: line, spin: 0, q: new THREE.Quaternion(), init: false };
}
const kites = [makeKite(0), makeKite(1)];
const _v = new THREE.Vector3(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion();
function updateKites(dt, t) {
  for (let i = 0; i < 2; i++) {
    const ln = SIM.lanes[i], k = kites[i]; k.group.position.set(ln.kx, ln.ky, ln.kz);
    _y.set(ln.kx - ln.x, ln.ky - KP.handY, ln.kz - ln.z).normalize();
    _x.crossVectors(_y, _v.set(0, 0, 1)); if (_x.lengthSq() < 0.001) _x.set(1, 0, 0); _x.normalize(); _z.crossVectors(_x, _y).normalize();
    _m.makeBasis(_x, _y, _z); _q.setFromRotationMatrix(_m); if (!k.init) { k.q.copy(_q); k.init = true; } else k.q.slerp(_q, 1 - Math.exp(-dt * 8));
    k.group.quaternion.copy(k.q); k.spin = ln.stun > 0 ? k.spin + dt * 11 : k.spin * 0.9;
    k.inner.rotation.z = Math.sin(t * 2.6 + i) * 0.16 + k.spin; k.inner.rotation.x = Math.sin(t * 3.1 + i * 2) * 0.1;
    const w = SIM.wind, tp = k.tp, base = _v.set(0, -0.9 * 1.5, 0).applyQuaternion(k.q).add(k.group.position); tp[0].copy(base);
    for (let n = 1; n < tp.length; n++) {
      const f = 1 - Math.exp(-dt * (9 - n * 0.5)); tp[n].x += (tp[n - 1].x - tp[n].x) * f + w.x * dt * 0.12; tp[n].y += (tp[n - 1].y - 0.5 - tp[n].y) * f; tp[n].z += (tp[n - 1].z - tp[n].z) * f + w.z * dt * 0.12;
      if (!k.init2) tp[n].copy(base);
    }
    k.init2 = true; const arr = k.tail.geometry.attributes.position.array;
    for (let n = 0; n < tp.length; n++) { const wd = 0.22 * (1 - n / tp.length); arr[n * 6] = tp[n].x; arr[n * 6 + 1] = tp[n].y + wd; arr[n * 6 + 2] = tp[n].z; arr[n * 6 + 3] = tp[n].x; arr[n * 6 + 4] = tp[n].y - wd; arr[n * 6 + 5] = tp[n].z; }
    k.tail.geometry.attributes.position.needsUpdate = true;
    const la = k.line.geometry.attributes.position.array, dx = ln.kx - ln.x, dy = ln.ky - KP.handY, dz = ln.kz - ln.z, dist = Math.hypot(dx, dy, dz), sag = Math.max(0, ln.len - dist) * 0.6;
    for (let n = 0; n < 12; n++) { const u = n / 11; la[n * 3] = ln.x + dx * u; la[n * 3 + 1] = KP.handY + dy * u - sag * 4 * u * (1 - u); la[n * 3 + 2] = ln.z + dz * u; }
    k.line.geometry.attributes.position.needsUpdate = true;
  }
}
function updateHeroes(dt, t) {
  for (let i = 0; i < 2; i++) {
    const ln = SIM.lanes[i], h = heroes[i], info = h.userData.info; h.position.set(ln.x, 0, ln.z); const want = ln.face > 0 ? 0 : Math.PI;
    let d = want - h.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); h.rotation.y += d * Math.min(1, dt * 10); const sp = Math.abs(ln.vx);
    playClip(info, ln.done ? 'jump' : (sp > 0.6 ? 'run' : 'idle'));
    if (info.fb) { info.fb.position.y = Math.abs(Math.sin(t * 12 + i)) * 0.12 * Math.min(1, sp / 3); info.fb.rotation.z = -Math.min(0.25, sp * 0.03); }
  }
}
function updateDecor(dt, t) {
  const w = SIM.wind, a = Math.atan2(-w.z, w.x), droop = Math.max(0, 1 - w.s / 6.5);
  for (let i = 0; i < SIM.coins.length; i++) { const o = lv.coins[i], c = SIM.coins[i]; if (!o) continue; o.visible = !c.got; o.rotation.y = t * 2.4 + i; o.position.y = c.y + Math.sin(t * 3 + i) * 0.12; }
  for (let i = 0; i < SIM.flies.length; i++) {
    const o = lv.flies[i], f = SIM.flies[i]; o.visible = !f.got;
    const p = SIM.flyPos(f, SIM.s.lt), px = o.position.x; o.position.set(p.x, p.y, p.z); o.rotation.y = (p.x - px) >= 0 ? Math.PI / 2 : -Math.PI / 2;
    const fb = o.userData.info.fb; if (fb) fb.children.forEach(function (wg) { wg.scale.x = 0.4 + Math.abs(Math.sin(t * 14 + i)) * 0.9; });
  }
  for (let i = 0; i < SIM.thermals.length; i++) {
    const o = lv.thermals[i], th = SIM.thermals[i], u = o.userData, on = th.cd <= 0;
    u.ring.material.opacity = on ? 0.7 + Math.sin(t * 5 + i) * 0.25 : 0.2; u.ring.scale.setScalar(1 + Math.sin(t * 4 + i) * 0.04); u.col.material.opacity = on ? 0.07 : 0.025;
    u.parts.forEach(function (sp) { const ph = (sp.userData.ph + t * 0.35) % 1, r = P.thermal.radius * 0.75; sp.position.set(Math.cos(sp.userData.a + t) * r * (1 - ph * 0.4), ph * u.h, Math.sin(sp.userData.a + t) * r * (1 - ph * 0.4) * 0.5); sp.material.opacity = (1 - ph) * 0.7; });
  }
  for (const m of lv.mills) {
    m.zone.material.opacity = 0.35 + Math.sin(t * 4) * 0.2;
    const bl = m.obj.userData.info.fb; if (bl) bl.children.forEach(function (c) { if (c.userData.blades) c.rotation.z = t * 2.4; });
  }
  for (const s of lv.socks) { s.userData.arm.rotation.y = a; s.userData.segs.forEach(function (sg, n) { sg.rotation.z = -droop * 0.45 + Math.sin(t * 6 + n * 0.9) * 0.1 * (0.4 + w.s / 6); sg.rotation.y = Math.sin(t * 5 + n) * 0.08; }); }
  for (const b of lv.bunnies) { const hop = Math.max(0, Math.sin(t * 3 + b.userData.ph)); b.position.y = b.userData.info.mixer ? 0 : hop * 0.35; b.rotation.y = Math.PI / 2 * Math.sin(t * 0.3 + b.userData.ph); }
  for (const c of clouds) { c.position.x += dt * 0.7; if (c.position.x > camX + 150) c.position.x -= 320; if (c.position.x < camX - 170) c.position.x += 320; }
}
const el = function (id) { return document.getElementById(id); };
const hud = { tl: el('hud-tl'), score: el('score-box'), sub: el('sub-box'), hint: el('hint-box'), banner: el('banner') }; const hudCache = {};
function setText(node, key, txt) { if (node && hudCache[key] !== txt) { hudCache[key] = txt; node.innerHTML = txt; } }
function hintText() {
  const s = SIM.s, L = SIM.level; let ctx = L.tip;
  if (s.phase === 'play') {
    for (let i = 0; i < 2; i++) {
      const ln = SIM.lanes[i];
      for (const m of SIM.mills) if (m.lane === i && ln.kx > m.x - 11 && ln.kx < m.x + 3) { ctx = 'Windmill ahead! Hold reel to dive your kite low, or sidestep away from the blades.'; }
      for (const th of SIM.thermals) if (th.lane === i && th.cd <= 0 && ln.kx > th.x - 10 && ln.kx < th.x) { ctx = 'Warm updraft ahead! Steer the kite into the golden ring.'; }
    }
    if (SIM.wind.s < 2.2) ctx = 'The wind is calm. Run into it: moving air lifts your kite!';
  }
  return 'Rising warm air lifts kites! ' + ctx;
}
function updateHud() {
  const s = SIM.s, L = SIM.level, a = SIM.lanes[0], b = SIM.lanes[1], w = SIM.wind;
  let hearts = ''; for (let i = 0; i < L.hearts; i++) hearts += i < s.hearts ? '&hearts;' : '&#9825;';
  setText(hud.tl, 'tl', '<b>KITE FESTIVAL</b><br>Level ' + (s.level + 1) + ' of ' + P.levels.length + '<br>' + hearts + '<br>Time ' + Math.max(0, s.timeLeft).toFixed(1) + 's');
  const mult = Math.min(P.combo.max, 1 + P.combo.step * Math.max(0, s.combo - 1));
  setText(hud.score, 'sc', 'TEAM <b>' + s.score + '</b><br>Combo x' + s.combo + ' (' + mult.toFixed(2) + 'x)<br><span style="font-size:12px">Duel P1 ' + a.score + ' : ' + b.score + ' P2</span>');
  const gust = w.gust > 0.55 ? 'gusty' : (w.gust < -0.55 ? 'calm' : 'steady');
  const ai = ui.ai ? 'AI buddy ON (' + (ui.role === 'p1' ? 'P1' : 'P2') + ' helper)' : 'AI buddy OFF';
  setText(hud.sub, 'sub', 'WIND &larr; ' + w.s.toFixed(1) + ' m/s (' + gust + ')   P1 ' + (a.reel ? 'REELING' : 'flying') + '  P2 ' + (b.reel ? 'REELING' : 'flying') +
    '<br>P1: WASD run/lane, Space reel in  |  P2: Arrows run/lane, Enter reel in<br>' + ai + ' [Tab]  |  R restart');
  setText(hud.hint, 'hint', hintText()); let bn = '';
  if (s.phase === 'intro') bn = 'LEVEL ' + (s.level + 1) + '<br><small>' + L.name + ' - run and fly your kites!</small>';
  else if (s.phase === 'play' && s.lt < 1.2) bn = 'GO!';
  else if (s.phase === 'clear') bn = 'LEVEL CLEAR!<br><small>' + 'Stars ' + s.stars + '/3  Bonus +' + s.bonus + (s.leader >= 0 ? '  Duel: P' + (s.leader + 1) + ' leads' : '') + '</small>';
  else if (s.phase === 'lost') bn = (s.hearts <= 0 ? 'KITES TANGLED!' : 'TIME UP!') + '<br><small>Space / Enter: retry level   R: restart festival</small>';
  else if (s.phase === 'won') bn = 'FESTIVAL CHAMPIONS!<br><small>Score ' + s.score + '  Stars ' + s.stars + '/3 - Space / Enter: fly again</small>';
  if (hudCache.bn !== bn) { hudCache.bn = bn; hud.banner.innerHTML = bn; hud.banner.style.display = bn ? 'block' : 'none'; }
}
function padAxis(v) { return Math.abs(v) < 0.2 ? 0 : v; }
function readInputs() {
  const a = { dx: (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0), dz: (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0), reel: !!keys.Space, any: false };
  const b = { dx: (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0), dz: (keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0), reel: !!keys.Enter, any: false };
  try {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (let i = 0; i < 4; i++) {
      const gp = pads && pads[i]; if (!gp) continue; const bt = function (n) { return !!(gp.buttons[n] && gp.buttons[n].pressed); };
      const t = i % 2 === 0 ? a : b; t.dx += padAxis(gp.axes[0] || 0) + (bt(15) ? 1 : 0) - (bt(14) ? 1 : 0);
      t.dz += padAxis(gp.axes[1] || 0) + (bt(13) ? 1 : 0) - (bt(12) ? 1 : 0); if (bt(0)) t.reel = true;
    }
  } catch (e) {}
  for (const t of [a, b]) { t.dx = Math.max(-1, Math.min(1, t.dx)); t.dz = Math.max(-1, Math.min(1, t.dz)); t.any = t.dx !== 0 || t.dz !== 0 || t.reel; }
  if (a.any) { ui.lastP1 = ui.t; ui.everP1 = true; }
  if (b.any) { ui.lastP2 = ui.t; ui.everP2 = true; }
  return { a: a, b: b };
}
let lastConfirm = -9;
handleKeyEdge = function (code) {
  const s = SIM.s;
  if (code === 'Tab') { ui.ai = !ui.ai; if (ui.ai) say('guide_follow'); }
  else if (code === 'KeyR') SIM.restart(true);
  else if ((code === 'Space' || code === 'Enter') && (s.phase === 'lost' || s.phase === 'won') && s.phaseT > 0.5) SIM.restart(s.phase === 'won');
};
window.addEventListener('keydown', function (e) {
  ensureAudio(); if (e.code === 'Tab' || e.code === 'Space' || e.code.indexOf('Arrow') === 0) e.preventDefault();
  if (!keys[e.code]) handleKeyEdge(e.code); keys[e.code] = true; noteKey(e.code);
});
window.addEventListener('keyup', function (e) { keys[e.code] = false; }); window.addEventListener('pointerdown', ensureAudio);
window.addEventListener('blur', function () { for (const k in keys) keys[k] = false; });
const EVFX = { coin: ['#ffd23f', 1.6, 'coin'], butterfly: ['#ff8ad8', 2.2, 'butterfly'], thermal: [TH.accent, 4.2, 'thermal', 'guide_celebrate'], arch: [null, 3.4, 'arch'], hit: ['#ff5a36', 3.6, 'hit', 'race_bump'], go: [null, 0, 'go', 'race_go'], finish: ['#ffffff', 3.6, 'coin'], lose: [null, 0, 'lose'], archmiss: [null, 0, 'miss'] };
function handleEvents() {
  for (const e of SIM.take()) {
    const d = EVFX[e.type];
    if (d) {
      if (d[1] > 0) burst(e.x, e.type === 'finish' ? 1.6 : e.y, e.z, d[0] || (e.lane === 1 ? '#fdba74' : '#93c5fd'), d[1]);
      sfx(d[2]); if (d[3]) say(d[3]);
    } else if (e.type === 'clear' || e.type === 'win') {
      const n = e.type === 'win' ? 14 : 8; sfx(e.type); say(e.type === 'win' ? 'guide_party_win' : 'guide_celebrate');
      for (let i = 0; i < n; i++) burst(e.x - n + i * 2, 2 + (i % 4) * 1.2, i % 2 ? 2.5 : -2.5, ['#ffd23f', '#ff7ac8', '#7bd88f', '#93c5fd'][i % 4], 3.2);
    }
  }
}
let lastT = performance.now(), simAcc = 0, camX = 4;
function frame(now) {
  requestAnimationFrame(frame);
  try {
    const dt = Math.min(0.05, Math.max(0.0005, (now - lastT) / 1000)); lastT = now; ui.t += dt; ui.frames++; const inp = readInputs();
    let a = inp.a, b = inp.b; ui.role = (ui.everP2 && !ui.everP1 && ui.t > 3) ? 'p1' : 'p2'; ui.acting = 'none';
    if (ui.ai) {
      if (ui.aiBoth) { a = SIM.ai(0); b = SIM.ai(1); ui.acting = 'both'; }
      else if (ui.role === 'p2' && ui.t - ui.lastP2 > P.ai.idleP2) { b = SIM.ai(1); ui.acting = 'p2'; }
      else if (ui.role === 'p1' && ui.t - ui.lastP1 > P.ai.idleP1) { a = SIM.ai(0); ui.acting = 'p1'; }
    }
    simAcc += dt; let guard = 0;
    while (simAcc >= 1 / 60 && guard < 6) { SIM.step(1 / 60, a, b); simAcc -= 1 / 60; guard++; }
    if (guard >= 6) simAcc = 0; if (lv.built !== SIM.s.serial) buildLevelVisuals(); handleEvents();
    for (let i = 0; i < mixers.length; i++) mixers[i].update(dt); for (let i = 0; i < stageMixers.length; i++) stageMixers[i].update(dt);
    const t = ui.t; const mid = (SIM.lanes[0].x + SIM.lanes[1].x) * 0.5 + 4; camX += (mid - camX) * (1 - Math.exp(-dt * 3));
    camera.position.set(camX, 7.6, 22.5); camera.lookAt(camX, 3.6, 0);
    sun.position.set(camX + 22, 55, 28); sun.target.position.set(camX, 0, 0); sun.target.updateMatrixWorld();
    updateHeroes(dt, t); updateKites(dt, t); updateDecor(dt, t); updateFx(dt); updateHud(); renderer.render(scene, camera);
  } catch (err) {
    (window.__kfdErrs = window.__kfdErrs || []).push(String(err && err.stack || err).slice(0, 400));
  }
}
buildLevelVisuals(); requestAnimationFrame(frame);
