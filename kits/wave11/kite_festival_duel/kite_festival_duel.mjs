// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
// MIT License - Wishsmith
// Meadow Kite Festival (kite_festival_duel) - dual-target co-op kit.
// Two runners each tether a toy kite (spring tether + wind and lift model). Weave kites under spinning windmills and
// balloon arches, catch warm updraft rings, tag butterflies. Shared team score with an optional friendly duel bonus.
// Exports: buildPassport(recipe), buildWeb(recipe) -> { html, js }, buildGodot(recipe) -> { mainGd }.
// Zero imports. The web and Godot builds embed the same params, so the rules and numbers match.

const DEFAULT_PARAMS = {
  introTime: 1.2,
  clearTime: 3.2,
  laneZ: 2.6,
  laneBand: 1.5,
  startX: 0,
  runner: {"speed":6.6,"backMul":0.7,"accel":26,"laneSpeed":4.2,"groundMul":0.6,"reelStep":0.3},
  kite: {"tether":9,"minTether":2.4,"reelRate":6.5,"payRate":3.2,"tetherK":34,"tetherDamp":4,"gravity":7,"drag":1.25,"liftK":0.55,"liftMax":17,"spill":0.15,"radius":0.65,"handY":1.4,"groundY":0.35,"stunTime":1.3,"boostAccel":14,"knock":3},
  thermal: {"radius":3,"catchR":2.5,"topPad":3,"updraft":6,"score":120,"timeBonus":1.5,"cooldown":4.5,"boostTime":1.4},
  butterfly: {"radius":1.7,"score":60,"timeBonus":0.5},
  coin: {"radius":1.5,"score":25},
  arch: {"halfW":3,"low":1,"high":5.8,"score":150,"size":6.4},
  windmill: {"hubY":6.8,"radius":2.8,"depth":3.2,"zOff":2.6,"cooldown":1.6,"size":9.5},
  combo: {"window":4,"step":0.25,"max":3},
  finish: {"timeScore":8,"heartScore":60,"duelBonus":100},
  ai: {"idleP2":1.8,"idleP1":4,"targetY":4.2,"runMul":0.92,"reactDelay":0.2},
  levels: [
    {"name":"Gentle Breeze Meadow","length":120,"time":62,"hearts":5,"wind":{"base":4.6,"amp":0.8,"period":9,"swing":0,"swingPeriod":12},"windmills":[[44,0],[84,1]],"arches":[[24,0],[34,1],[62,1],[100,0]],"thermals":[[16,0,6.2],[38,1,6.6],[70,0,6.2],[96,1,6.6]],"butterflies":8,"coinFirst":8,"coinEvery":7,"coinHighEvery":3,"stars":[2000,3800,5600],"tip":"Moving air flowing over a kite wing makes lift. Run into the wind for extra lift!"},
    {"name":"Gusty Hilltop","length":150,"time":70,"hearts":5,"wind":{"base":4,"amp":2.2,"period":6.5,"swing":12,"swingPeriod":10},"windmills":[[34,1],[58,0],[88,1],[112,0],[132,1]],"arches":[[22,0],[46,1],[74,0],[100,1],[124,0]],"thermals":[[14,1,6.4],[42,0,6.8],[66,1,6.4],[96,0,6.8],[120,1,6.4]],"butterflies":10,"coinFirst":8,"coinEvery":7,"coinHighEvery":3,"stars":[2500,4800,7000],"tip":"Gusts are bursts of faster wind. Faster wind lifts the kite higher, calmer wind lets it sink."},
    {"name":"Thermal Valley Storm","length":180,"time":78,"hearts":4,"wind":{"base":3.8,"amp":3.1,"period":5,"swing":24,"swingPeriod":8},"windmills":[[30,0],[52,1],[76,0],[100,1],[122,0],[146,1],[160,0]],"arches":[[20,1],[44,0],[64,1],[88,0],[112,1],[136,0],[154,1]],"thermals":[[12,0,6.5],[38,1,7],[60,0,6.5],[84,1,7],[108,0,6.5],[132,1,7]],"butterflies":12,"coinFirst":8,"coinEvery":6,"coinHighEvery":3,"stars":[3500,6500,9500],"tip":"Sunny ground heats the air. Warm air is lighter, so it rises in a thermal and carries kites up."}
  ]
};

const LEVEL_DEFAULTS = { name: 'Open Meadow', length: 120, time: 62, hearts: 5, wind: { base: 4.5, amp: 0.8, period: 9, swing: 0, swingPeriod: 12 }, windmills: [], arches: [], thermals: [], butterflies: 8, coinFirst: 8, coinEvery: 7, coinHighEvery: 3, stars: [2000, 3800, 5600], tip: 'Moving air flowing over a kite makes lift.' };

function isObj(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }

function mergeDeep(base, over) {
  const out = Array.isArray(base) ? base.slice() : Object.assign({}, base);
  if (!isObj(over)) return out;
  for (const k of Object.keys(over)) {
    if (isObj(over[k]) && isObj(base[k])) out[k] = mergeDeep(base[k], over[k]);
    else if (over[k] !== undefined && over[k] !== null) out[k] = over[k];
  }
  return out;
}

function norm(recipe) {
  const r = isObj(recipe) ? recipe : {};
  const params = mergeDeep(DEFAULT_PARAMS, isObj(r.params) ? r.params : {});
  const rawLevels = Array.isArray(params.levels) && params.levels.length ? params.levels : DEFAULT_PARAMS.levels;
  params.levels = rawLevels.map(function (l) { return mergeDeep(LEVEL_DEFAULTS, isObj(l) ? l : {}); });
  return {
    id: String(r.id || 'kite_festival_duel'),
    title: String(r.title || 'Meadow Kite Festival'),
    genre: String(r.genre || 'kite_festival_duel'),
    theme: Object.assign({ sky: '#5cc8ff', ground: '#4caf50', accent: '#ffd23f' }, isObj(r.theme) ? r.theme : {}),
    params: params
  };
}

function escHtml(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
const BS = String.fromCharCode(92);
function asciiJson(o) {
  const s = JSON.stringify(o);
  let out = '';
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); out += c > 126 ? BS + 'u' + ('0000' + c.toString(16)).slice(-4) : s[i]; }
  return out;
}
function safeJson(o) { return asciiJson(o).split('<').join(BS + 'u003c'); }

const WEB_HTML = String.raw`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>__TITLE__</title>
<link rel="icon" href="data:,">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
html, body { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; background: #0b2a4a; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; }
#stage { position: absolute; left: 50%; top: 50%; width: 1280px; height: 720px; margin: -360px 0 0 -640px; transform-origin: 50% 50%; }
#game-canvas { display: block; width: 1280px; height: 720px; background: __SKY__; }
.hud { position: absolute; box-sizing: border-box; color: #0b2a4a; background: rgba(255, 255, 255, 0.72); border: 2px solid rgba(255, 193, 7, 0.85); border-radius: 12px; padding: 6px 10px; line-height: 1.3; pointer-events: none; overflow: hidden; }
#hud-tl { left: 12px; top: 12px; width: 160px; height: 80px; line-height: 1.25; font-size: 12px; }
#hud-tl b { color: #c2410c; letter-spacing: 0.5px; }
#score-box { right: 12px; top: 12px; width: 172px; height: 80px; font-size: 14px; text-align: right; color: #0f4c81; }
#score-box b { color: #c2410c; font-size: 20px; }
#sub-box { left: 180px; right: 240px; bottom: 8px; height: 70px; font-size: 13px; font-family: Consolas, "Courier New", monospace; }
#hint-box { left: 180px; right: 196px; top: 8px; height: 80px; display: flex; align-items: center; justify-content: center; text-align: center; font-size: 17px; font-weight: 700; color: #0b3a66; }
#banner { position: absolute; left: 240px; right: 240px; top: 150px; text-align: center; font-size: 46px; font-weight: 900; color: #fff3b0; text-shadow: 0 3px 0 #b45309, 0 0 24px rgba(0, 0, 0, 0.45); pointer-events: none; display: none; line-height: 1.15; }
#banner small { display: inline-block; margin-top: 8px; padding: 3px 14px; border-radius: 10px; background: rgba(11, 42, 74, 0.7); font-size: 20px; font-weight: 700; color: #fff; text-shadow: none; }
</style>
<script>
(function () {
  if (window.__WISHSMITH_PASSPORT__) return;
  const fire = function (type, code) { try { window.dispatchEvent(new KeyboardEvent(type, { code: code, key: code, bubbles: true })); } catch (e) { } };
  window.__WISHSMITH_PASSPORT__ = { schema: 'wishsmith.passport_runtime/1', game_id: '__ID__', genre: '__GENRE__',
    getState: function () { return { score: 0, phase: 'loading', ai: { enabled: true } }; },
    sendKey: function (code, holdMs) { fire('keydown', code); setTimeout(function () { fire('keyup', code); }, holdMs === undefined ? 120 : holdMs); } };
  const fit = function () { const s = Math.min(1, window.innerWidth / 1280, window.innerHeight / 720), st = document.getElementById('stage'); if (st) st.style.transform = s < 1 ? 'scale(' + s + ')' : 'none'; };
  window.addEventListener('resize', fit); window.addEventListener('DOMContentLoaded', fit);
})();
</script>
</head>
<body>
<div id="stage">
<canvas id="game-canvas" width="1280" height="720"></canvas>
<div id="hud-tl" class="hud" data-hud="true"></div>
<div id="score-box" class="hud" data-hud="true"></div>
<div id="sub-box" class="hud" data-hud="true"></div>
<div id="hint-box" class="hud" data-hud="true"></div>
<div id="banner"></div>
</div>
<script type="module" src="./game.js"></script>
</body>
</html>
`;

const WEB_JS = String.raw`// MIT License - Wishsmith
// Meadow Kite Festival (kite_festival_duel) - generated web build. Three.js plus vendored GLTFLoader and SkeletonUtils.
import * as THREE from './toybox_juice/vendor/three.module.js';
import { GLTFLoader } from './toybox_juice/vendor/GLTFLoader.js';
import * as SkeletonUtils from './toybox_juice/vendor/SkeletonUtils.js'; const RECIPE = __RECIPE_JSON__; const P = RECIPE.params;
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
`;

const GD_MAIN = String.raw`# MIT License - Wishsmith
# Meadow Kite Festival (kite_festival_duel) - generated Godot build. Same rules and numbers as the web build.
extends Node3D
const RECIPE_JSON: String = '__RECIPE_JSON__'
const BBOX: Dictionary = {
	"anim_hero_adventurer": Vector3(1.546, 2.016, 0.773),
	"anim_hero_gardener": Vector3(1.547, 2.459, 1.473),
	"anim_golf_windmill_spin": Vector3(2.987, 2.915, 2.981),
	"party_balloon_arch": Vector3(2.497, 2.5, 1.824),
	"animal_butterfly": Vector3(0.248, 0.35, 0.111),
	"animal_bunny": Vector3(0.808, 0.48, 0.605),
	"plat_star_coin": Vector3(0.8, 0.8, 0.539),
	"party_podium_winners": Vector3(0.524, 1.1, 1.003)
}
class Lane extends RefCounted:
	var x: float = 0.0; var z: float = 0.0; var vx: float = 0.0; var vz: float = 0.0
	var kx: float = 0.0; var ky: float = 3.0; var kz: float = 0.0; var kvx: float = 0.0; var kvy: float = 0.0; var kvz: float = 0.0
	var ln: float = 9.0; var reel: bool = false; var stun: float = 0.0; var boost: float = 0.0
	var grounded: bool = false; var done: bool = false; var score: int = 0; var last_kx: float = 0.0; var face: float = 1.0
class Item extends RefCounted:
	var x: float = 0.0; var y: float = 0.0; var z: float = 0.0; var ph: float = 0.0
	var lane: int = 0; var got: bool = false; var cd: float = 0.0
var P: Dictionary = {}; var TH: Dictionary = {}; var levels: Array = []
var KP: Dictionary = {}; var RP: Dictionary = {}; var TP: Dictionary = {}; var BP: Dictionary = {}; var CP: Dictionary = {}
var AP: Dictionary = {}; var WP: Dictionary = {}; var CB: Dictionary = {}; var FP: Dictionary = {}; var AIP: Dictionary = {}
var sky_col: Color = Color("#5cc8ff"); var ground_col: Color = Color("#4caf50"); var accent_col: Color = Color("#ffd23f")
var lane_off: float = 2.6; var lane_band: float = 1.5; var start_x: float = 0.0; var intro_t: float = 1.2; var clear_t: float = 3.2
var phase: String = "intro"; var phase_t: float = 0.0; var level: int = 0; var serial: int = 0
var score: int = 0; var start_score: int = 0; var combo: int = 0; var best_combo: int = 0; var combo_t: float = -99.0
var lt: float = 0.0; var time_left: float = 0.0; var hearts: int = 0; var bonus: int = 0; var stars: int = 0; var leader: int = -1
var wind_x: float = -4.0; var wind_z: float = 0.0; var wind_s: float = 4.0; var wind_gust: float = 0.0; var rng_seed: int = 1
var lanes: Array = []; var coins: Array = []; var flies: Array = []; var thermals: Array = []; var arches: Array = []; var mills: Array = []; var events: Array = []
var ui_t: float = 0.0; var ai_on: bool = true; var ai_both: bool = false; var ai_role: String = "p2"; var ai_acting: String = "none"
var last_p1: float = -1000000.0; var last_p2: float = -1000000.0; var ever_p1: bool = false; var ever_p2: bool = false
var prev_tab: bool = false; var prev_r: bool = false; var prev_act: bool = false; var headless: bool = false
var last_voice: float = -10.0; var built_serial: int = -1; var cam_x: float = 4.0; var hud_vs: Vector2 = Vector2.ZERO
var bodies: Array = []; var hero_vis: Array = []; var kite_nodes: Array = []; var tether_nodes: Array = []; var tail_nodes: Array = []; var kite_q: Array = []; var tails: Array = []
var cam: Camera3D = null; var key_light: DirectionalLight3D = null; var stage_root: Node3D = null
var coin_vis: Array = []; var fly_vis: Array = []; var thermal_vis: Array = []; var arch_vis: Array = []; var mill_vis: Array = []
var mill_zone: Array = []; var sock_vis: Array = []; var bunny_vis: Array = [];
var fx_nodes: Array = []; var fx_life: Array = []; var fx_size: Array = []; var fx_idx: int = 0
var sfx: Node = null; var voice_player: AudioStreamPlayer = null; var voice_cache: Dictionary = {}
var templates: Dictionary = {}; var gltf_keep: Array = []
var lbl_tl: Label = null; var lbl_score: Label = null; var lbl_sub: Label = null; var lbl_hint: Label = null; var lbl_banner: Label = null
func _f(d: Dictionary, key: String) -> float:
	return float(d.get(key, 0.0))
func _rnd() -> float:
	rng_seed = (rng_seed * 48271) % 2147483647
	return float(rng_seed) / 2147483647.0
func _lane_z(i: int) -> float:
	return -lane_off if i == 0 else lane_off
func _sub(key: String) -> Dictionary:
	var v: Variant = P.get(key, {})
	if typeof(v) == TYPE_DICTIONARY:
		return v as Dictionary
	return {}
func _cache_params() -> void:
	lane_off = float(P.get("laneZ", 2.6))
	lane_band = float(P.get("laneBand", 1.5))
	start_x = float(P.get("startX", 0.0))
	intro_t = float(P.get("introTime", 1.2))
	clear_t = float(P.get("clearTime", 3.2))
	KP = _sub("kite")
	RP = _sub("runner")
	TP = _sub("thermal")
	BP = _sub("butterfly")
	CP = _sub("coin")
	AP = _sub("arch")
	WP = _sub("windmill")
	CB = _sub("combo")
	FP = _sub("finish")
	AIP = _sub("ai")
func _ev(type: String, lane: int, pos: Vector3, pts: int) -> void:
	events.append({"type": type, "lane": lane, "pos": pos, "pts": pts})
	if events.size() > 64:
		events.remove_at(0)
func _make_body(kind: String, shape: Shape3D, pos: Vector3) -> CollisionObject3D:
	var body: CollisionObject3D = null
	if kind == "character":
		body = CharacterBody3D.new()
	elif kind == "area":
		body = Area3D.new()
	else:
		body = StaticBody3D.new()
	var cs := CollisionShape3D.new()
	cs.shape = shape
	cs.position = Vector3(0.0, 0.92, 0.0) if kind == "character" else Vector3.ZERO
	body.add_child(cs)
	body.position = pos
	add_child(body)
	return body
func _mat(col: Color, unshaded: bool = false, additive: bool = false, rough: float = 0.75) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = col
	m.roughness = rough
	if unshaded:
		m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	if col.a < 0.999 or additive:
		m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	if additive:
		m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	return m
func _mesh_node(mesh: Mesh, m: Material, pos: Vector3, parent: Node) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = m
	mi.position = pos
	mi.set_meta("allow_float", true)
	mi.set_meta("allow_buried", true)
	parent.add_child(mi)
	return mi
func _tag_tree(n: Node) -> void:
	if n == null:
		return
	if n is MeshInstance3D:
		n.set_meta("allow_float", true)
		n.set_meta("allow_buried", true)
	for c in n.get_children():
		_tag_tree(c)
func _make_lane(i: int) -> Lane:
	var ln := Lane.new()
	ln.x = start_x
	ln.z = _lane_z(i)
	ln.kx = start_x - 3.0
	ln.ky = 3.0
	ln.kz = ln.z
	ln.last_kx = ln.kx
	ln.ln = _f(KP, "tether")
	return ln
func _add_item(arr: Array, x: float, y: float, z: float, lane: int, ph: float = 0.0) -> void:
	var it := Item.new()
	it.x = x
	it.y = y
	it.z = z
	it.lane = lane
	it.ph = ph
	arr.append(it)
func _build_level(li: int) -> void:
	var L: Dictionary = levels[li]
	rng_seed = 1000 + li * 77
	level = li
	serial += 1
	lanes.clear()
	lanes.append(_make_lane(0))
	lanes.append(_make_lane(1))
	coins.clear()
	flies.clear()
	thermals.clear()
	arches.clear()
	mills.clear()
	var length: float = float(L.get("length", 120.0))
	var c_every: float = float(L.get("coinEvery", 7.0))
	var c_high: int = int(L.get("coinHighEvery", 3))
	for i in range(2):
		var k: int = 0
		var x: float = float(L.get("coinFirst", 8.0)) + float(i) * 3.0
		while x < length - 6.0:
			k += 1
			var high: bool = (k % c_high) == 0
			var cy: float = 1.2
			if high:
				cy = 3.0 + _rnd() * 3.4
			var cz: float = _lane_z(i) + (_rnd() - 0.5) * 1.6
			_add_item(coins, x, cy, cz, i)
			x += c_every
	var nf: int = int(L.get("butterflies", 8))
	for j in range(nf):
		var lane: int = j % 2
		var fy: float = 2.6 + _rnd() * 4.4
		var fz: float = _lane_z(lane) + (_rnd() - 0.5) * 2.0
		var fph: float = _rnd() * TAU
		_add_item(flies, 12.0 + (length - 26.0) * (float(j) + 0.5) / float(nf), fy, fz, lane, fph)
	for t in L.get("thermals", []):
		var ta: Array = t
		_add_item(thermals, float(ta[0]), float(ta[2]), _lane_z(int(ta[1])), int(ta[1]))
	for a in L.get("arches", []):
		var aa: Array = a
		_add_item(arches, float(aa[0]), 0.0, _lane_z(int(aa[1])), int(aa[1]))
	for m in L.get("windmills", []):
		var ma: Array = m
		var side: float = -1.0 if int(ma[1]) == 0 else 1.0
		_add_item(mills, float(ma[0]), 0.0, _lane_z(int(ma[1])) + side * _f(WP, "zOff"), int(ma[1]))
	time_left = float(L.get("time", 60.0))
	hearts = int(L.get("hearts", 5))
	lt = 0.0
	combo = 0
	combo_t = -99.0
	bonus = 0
	stars = 0
	leader = -1
	start_score = score
	phase = "intro"
	phase_t = 0.0
func _restart(full: bool) -> void:
	if full:
		score = 0
		_build_level(0)
	else:
		score = start_score
		_build_level(level)
func _fly_pos(f: Item, t: float) -> Vector3:
	return Vector3(f.x + sin(t * 0.9 + f.ph) * 1.8, f.y + sin(t * 1.3 + f.ph * 2.0) * 0.9, f.z + cos(t * 0.7 + f.ph) * 0.9)
func _compute_wind(t: float) -> void:
	var w: Dictionary = (levels[level] as Dictionary).get("wind", {}) as Dictionary
	var base: float = float(w.get("base", 4.0))
	var amp: float = float(w.get("amp", 1.0))
	var period: float = float(w.get("period", 8.0))
	var sp: float = maxf(0.3, base + amp * (0.6 * sin(t * TAU / period) + 0.4 * sin(t * TAU / (period * 0.37) + 1.1)))
	var th: float = deg_to_rad(float(w.get("swing", 0.0))) * sin(t * TAU / float(w.get("swingPeriod", 10.0)))
	wind_x = -sp * cos(th)
	wind_z = sp * sin(th)
	wind_s = sp
	wind_gust = (sp - base) / maxf(0.5, amp)
func _award(lane: int, base: float, type: String, pos: Vector3) -> void:
	if lt - combo_t > _f(CB, "window"):
		combo = 0
	combo += 1
	combo_t = lt
	if combo > best_combo:
		best_combo = combo
	var mult: float = minf(_f(CB, "max"), 1.0 + _f(CB, "step") * float(combo - 1))
	var pts: int = int(round(base * mult))
	score += pts
	var ln: Lane = lanes[lane]
	ln.score += pts
	_ev(type, lane, pos, pts)
func _step_kite(ln: Lane, dt: float) -> void:
	var up: float = 0.0
	for t in thermals:
		var th: Item = t
		if Vector2(ln.kx - th.x, ln.kz - th.z).length() < _f(TP, "radius") and ln.ky < th.y + _f(TP, "topPad"):
			up = _f(TP, "updraft")
	var rx: float = wind_x - ln.kvx
	var ry: float = up - ln.kvy
	var rz: float = wind_z - ln.kvz
	var sp: float = Vector2(rx, rz).length()
	var lift: float = minf(_f(KP, "liftMax"), _f(KP, "liftK") * sp * sp)
	if ln.reel:
		lift *= _f(KP, "spill")
	if ln.stun > 0.0:
		lift = 0.0
	var drag: float = _f(KP, "drag")
	var ax: float = drag * rx
	var ay: float = -_f(KP, "gravity") + drag * ry + lift
	var az: float = drag * rz
	if ln.boost > 0.0:
		ay += _f(KP, "boostAccel")
	if ln.stun > 0.0:
		ay -= 4.0
	var d: Vector3 = Vector3(ln.kx - ln.x, ln.ky - _f(KP, "handY"), ln.kz - ln.z)
	var dist: float = d.length()
	if dist > ln.ln and dist > 0.001:
		var n: Vector3 = d / dist
		var vr: float = maxf(0.0, ln.kvx * n.x + ln.kvy * n.y + ln.kvz * n.z)
		var fo: float = _f(KP, "tetherK") * (dist - ln.ln) + _f(KP, "tetherDamp") * vr
		ax -= n.x * fo
		ay -= n.y * fo
		az -= n.z * fo
	ln.kvx += ax * dt
	ln.kvy += ay * dt
	ln.kvz += az * dt
	ln.kx += ln.kvx * dt
	ln.ky += ln.kvy * dt
	ln.kz += ln.kvz * dt
	ln.grounded = false
	if ln.ky < _f(KP, "groundY"):
		ln.ky = _f(KP, "groundY")
		if ln.kvy < 0.0:
			ln.kvy = 0.0
		ln.kvx *= 0.92
		ln.kvz *= 0.92
		ln.grounded = true
func _play(dt: float, ins: Array) -> void:
	var L: Dictionary = levels[level]
	var length: float = float(L.get("length", 120.0))
	lt += dt
	time_left -= dt
	_compute_wind(lt)
	for i in range(2):
		var ln: Lane = lanes[i]
		var inp: Dictionary = ins[i]
		var dx: float = float(inp["dx"])
		var dz: float = float(inp["dz"])
		var reel: bool = bool(inp["reel"])
		if ln.done:
			ln.vx *= 0.9
			dx = 0.0
			dz = 0.0
			reel = false
		if dx == 0.0 and reel and not ln.done:
			dx = _f(RP, "reelStep")
		var mul: float = (_f(RP, "backMul") if dx < 0.0 else 1.0) * (_f(RP, "groundMul") if ln.grounded else 1.0)
		var tv: float = dx * _f(RP, "speed") * mul
		ln.vx += clampf(tv - ln.vx, -_f(RP, "accel") * dt, _f(RP, "accel") * dt)
		ln.vz = dz * _f(RP, "laneSpeed")
		ln.x = clampf(ln.x + ln.vx * dt, start_x - 3.0, length + 3.0)
		ln.z = clampf(ln.z + ln.vz * dt, _lane_z(i) - lane_band, _lane_z(i) + lane_band)
		if absf(ln.vx) > 0.3:
			ln.face = 1.0 if ln.vx > 0.0 else -1.0
		if not ln.done and ln.x >= length:
			ln.done = true
			_ev("finish", i, Vector3(ln.x, 1.2, ln.z), 0)
		ln.reel = reel
		var target: float = _f(KP, "minTether") if ln.reel else _f(KP, "tether")
		ln.ln += clampf(target - ln.ln, -_f(KP, "reelRate") * dt, _f(KP, "payRate") * dt)
		if ln.stun > 0.0:
			ln.stun -= dt
		if ln.boost > 0.0:
			ln.boost -= dt
		ln.last_kx = ln.kx
		_step_kite(ln, dt * 0.5)
		_step_kite(ln, dt * 0.5)
	for t in thermals:
		var tt: Item = t
		if tt.cd > 0.0:
			tt.cd -= dt
	for m in mills:
		var mm: Item = m
		if mm.cd > 0.0:
			mm.cd -= dt
	var kr: float = _f(KP, "radius")
	for i in range(2):
		var ln: Lane = lanes[i]
		for c in coins:
			var ci: Item = c
			if ci.got:
				continue
			var dr: float = Vector3(ln.x - ci.x, 1.0 - ci.y, ln.z - ci.z).length()
			var dk: float = Vector3(ln.kx - ci.x, ln.ky - ci.y, ln.kz - ci.z).length()
			if dr < _f(CP, "radius") or dk < _f(CP, "radius") + kr:
				ci.got = true
				_award(i, _f(CP, "score"), "coin", Vector3(ci.x, ci.y, ci.z))
		for f in flies:
			var fi: Item = f
			if fi.got:
				continue
			var fp: Vector3 = _fly_pos(fi, lt)
			if Vector3(ln.kx - fp.x, ln.ky - fp.y, ln.kz - fp.z).length() < _f(BP, "radius") + kr:
				fi.got = true
				_award(i, _f(BP, "score"), "butterfly", fp)
				time_left += _f(BP, "timeBonus")
		for t in thermals:
			var th: Item = t
			if th.cd > 0.0 or th.lane != i:
				continue
			if Vector3(ln.kx - th.x, ln.ky - th.y, ln.kz - th.z).length() < _f(TP, "catchR"):
				th.cd = _f(TP, "cooldown")
				ln.boost = _f(TP, "boostTime")
				time_left += _f(TP, "timeBonus")
				_award(i, _f(TP, "score"), "thermal", Vector3(th.x, th.y, th.z))
		for a in arches:
			var ar: Item = a
			if ar.got or ar.lane != i:
				continue
			if ln.last_kx < ar.x and ln.kx >= ar.x and absf(ln.kz - ar.z) < _f(AP, "halfW"):
				ar.got = true
				if ln.ky >= _f(AP, "low") and ln.ky <= _f(AP, "high"):
					_award(i, _f(AP, "score"), "arch", Vector3(ar.x, ln.ky, ar.z))
		for m in mills:
			var mi: Item = m
			if mi.cd > 0.0 or ln.stun > 0.0 or mi.lane != i:
				continue
			var mdx: float = ln.kx - mi.x
			var mdy: float = ln.ky - _f(WP, "hubY")
			var rr: float = _f(WP, "radius") + kr
			if mdx * mdx + mdy * mdy < rr * rr and absf(ln.kz - mi.z) < _f(WP, "depth"):
				mi.cd = _f(WP, "cooldown")
				ln.stun = _f(KP, "stunTime")
				ln.kvx -= _f(KP, "knock")
				ln.kvy -= 4.0
				hearts -= 1
				combo = 0
				_ev("hit", i, Vector3(ln.kx, ln.ky, ln.kz), 0)
	var l0: Lane = lanes[0]
	var l1: Lane = lanes[1]
	if l0.done and l1.done:
		bonus = int(round(maxf(0.0, time_left) * _f(FP, "timeScore"))) + hearts * int(_f(FP, "heartScore"))
		var dd: int = l0.score - l1.score
		leader = 0 if dd > 0 else (1 if dd < 0 else -1)
		bonus += int(_f(FP, "duelBonus"))
		score += bonus
		var gain: int = score - start_score
		var st: Array = L.get("stars", [1, 2, 3])
		stars = 3 if gain >= int(st[2]) else (2 if gain >= int(st[1]) else (1 if gain >= int(st[0]) else 0))
		phase = "won" if level >= levels.size() - 1 else "clear"
		phase_t = 0.0
		_ev("win" if phase == "won" else "clear", leader, Vector3(l0.x, 2.0, 0.0), bonus)
	elif time_left <= 0.0 or hearts <= 0:
		time_left = maxf(0.0, time_left)
		hearts = maxi(0, hearts)
		phase = "lost"
		phase_t = 0.0
		_ev("lose", -1, Vector3(l0.x, 2.0, 0.0), 0)
func _sim_step(dt: float, in1: Dictionary, in2: Dictionary) -> void:
	if phase == "intro":
		phase_t += dt
		if bool(in1["any"]) or bool(in2["any"]) or phase_t >= intro_t:
			phase = "play"
			phase_t = 0.0
			_ev("go", -1, Vector3.ZERO, 0)
	if phase == "play":
		_play(dt, [in1, in2])
	elif phase == "clear":
		phase_t += dt
		if phase_t >= clear_t:
			_build_level(level + 1)
	elif phase == "lost" or phase == "won":
		phase_t += dt
	elif phase == "intro":
		_compute_wind(lt)
func _ai(i: int) -> Dictionary:
	var inp: Dictionary = {"dx": 0.0, "dz": 0.0, "reel": false, "any": false}
	if lanes.size() < 2:
		return inp
	var ln: Lane = lanes[i]
	if ln.done:
		return inp
	inp["dx"] = _f(AIP, "runMul")
	var tz: float = _lane_z(i)
	var want_y: float = _f(AIP, "targetY")
	var danger: bool = false
	var safe_y: float = _f(WP, "hubY") - _f(WP, "radius") - _f(KP, "radius") - 0.4
	for m in mills:
		var mi: Item = m
		if mi.lane != i:
			continue
		if ln.kx > mi.x - 10.0 and ln.kx < mi.x + 3.5:
			danger = true
			tz = _lane_z(i) - (-1.0 if mi.z < 0.0 else 1.0) * lane_band
	if danger:
		want_y = minf(want_y, safe_y - 0.8)
		if ln.ky > safe_y - 0.2:
			inp["reel"] = true
	else:
		for t in thermals:
			var th: Item = t
			if th.lane == i and ln.kx > th.x - 9.0 and ln.kx < th.x + 1.0 and th.cd <= 0.0:
				want_y = th.y
		for a in arches:
			var ar: Item = a
			if ar.lane == i and not ar.got and ln.kx > ar.x - 9.0 and ln.kx < ar.x:
				want_y = minf(want_y, 5.0)
		var rl: bool = ln.ky > want_y + 0.9
		inp["reel"] = rl
		if not rl:
			var best: float = 99.0
			for c in coins:
				var ci: Item = c
				if not ci.got and ci.lane == i and ci.x > ln.x and ci.x - ln.x < best:
					best = ci.x - ln.x
					tz = ci.z
	inp["dz"] = clampf((tz - ln.z) * 2.5, -1.0, 1.0)
	return inp
func _axis_dead(v: float) -> float:
	return 0.0 if absf(v) < 0.2 else v
func _read_inputs() -> Dictionary:
	var left_p1: bool = Input.is_key_pressed(KEY_A) or (Input.is_action_pressed("move_left") and not Input.is_key_pressed(KEY_LEFT))
	var right_p1: bool = Input.is_key_pressed(KEY_D) or (Input.is_action_pressed("move_right") and not Input.is_key_pressed(KEY_RIGHT))
	var up_p1: bool = Input.is_key_pressed(KEY_W) or (Input.is_action_pressed("move_forward") and not Input.is_key_pressed(KEY_UP))
	var down_p1: bool = Input.is_key_pressed(KEY_S) or (Input.is_action_pressed("move_back") and not Input.is_key_pressed(KEY_DOWN))
	var dx1: float = (1.0 if right_p1 else 0.0) - (1.0 if left_p1 else 0.0)
	var dz1: float = (1.0 if down_p1 else 0.0) - (1.0 if up_p1 else 0.0)
	var reel1: bool = Input.is_key_pressed(KEY_SPACE) or (Input.is_action_pressed("jump") and not Input.is_key_pressed(KEY_ENTER)) or (Input.is_action_pressed("ui_accept") and not Input.is_key_pressed(KEY_ENTER))
	var dx2: float = (1.0 if Input.is_key_pressed(KEY_RIGHT) else 0.0) - (1.0 if Input.is_key_pressed(KEY_LEFT) else 0.0)
	var dz2: float = (1.0 if Input.is_key_pressed(KEY_DOWN) else 0.0) - (1.0 if Input.is_key_pressed(KEY_UP) else 0.0)
	var reel2: bool = Input.is_key_pressed(KEY_ENTER) or Input.is_key_pressed(KEY_KP_ENTER)
	var pads: Array = Input.get_connected_joypads()
	for pi in range(pads.size()):
		var dev: int = int(pads[pi])
		var ax: float = _axis_dead(Input.get_joy_axis(dev, JOY_AXIS_LEFT_X))
		var ay: float = _axis_dead(Input.get_joy_axis(dev, JOY_AXIS_LEFT_Y))
		ax += (1.0 if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_RIGHT) else 0.0) - (1.0 if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_LEFT) else 0.0)
		ay += (1.0 if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_DOWN) else 0.0) - (1.0 if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_UP) else 0.0)
		var a_btn: bool = Input.is_joy_button_pressed(dev, JOY_BUTTON_A)
		if dev % 2 == 0:
			dx1 += ax
			dz1 += ay
			reel1 = reel1 or a_btn
		else:
			dx2 += ax
			dz2 += ay
			reel2 = reel2 or a_btn
	dx1 = clampf(dx1, -1.0, 1.0)
	dz1 = clampf(dz1, -1.0, 1.0)
	dx2 = clampf(dx2, -1.0, 1.0)
	dz2 = clampf(dz2, -1.0, 1.0)
	var any1: bool = dx1 != 0.0 or dz1 != 0.0 or reel1
	var any2: bool = dx2 != 0.0 or dz2 != 0.0 or reel2
	if any1:
		last_p1 = ui_t
		ever_p1 = true
	if any2:
		last_p2 = ui_t
		ever_p2 = true
	return {"a": {"dx": dx1, "dz": dz1, "reel": reel1, "any": any1}, "b": {"dx": dx2, "dz": dz2, "reel": reel2, "any": any2}}
func _sfx(kind: String) -> void:
	if sfx == null or not sfx.has_method("play_sfx"):
		return
	var map: Dictionary = {"coin": "coin", "butterfly": "jump", "thermal": "victory", "arch": "bank", "hit": "bump", "go": "jump", "clear": "victory", "win": "victory", "lose": "bump", "miss": "stomp"}
	sfx.call("play_sfx", String(map.get(kind, "coin")))
func _voice(id: String, force: bool = false) -> void:
	if not force and ui_t - last_voice < 3.0:
		return
	var path: String = "res://voices/godot_vorbis/" + id + ".ogg"
	if headless or voice_player == null or not FileAccess.file_exists(path):
		return
	last_voice = ui_t
	if not voice_cache.has(id):
		voice_cache[id] = AudioStreamOggVorbis.load_from_file(ProjectSettings.globalize_path(path))
	var stream: Variant = voice_cache[id]
	if stream is AudioStream:
		voice_player.stream = stream as AudioStream
		voice_player.play()
func _get_template(id: String) -> Node3D:
	if templates.has(id):
		return templates[id] as Node3D
	var tpl: Node3D = null
	var path: String = "res://assets/" + id + ".glb"
	if FileAccess.file_exists(path):
		var doc := GLTFDocument.new()
		var gst := GLTFState.new()
		gltf_keep.append(doc)
		gltf_keep.append(gst)
		var err: int = doc.append_from_file(ProjectSettings.globalize_path(path), gst)
		if err == OK:
			var n: Node = doc.generate_scene(gst)
			if n is Node3D:
				tpl = n as Node3D
				if not _has_mesh(tpl):
					_recover_meshes(tpl, gst)
			elif n != null:
				n.free()
	templates[id] = tpl
	return tpl
func _has_mesh(n: Node) -> bool:
	if n is MeshInstance3D:
		return true
	for ch in n.get_children():
		if _has_mesh(ch):
			return true
	return false
func _recover_meshes(root: Node3D, gst: GLTFState) -> void:
	for gm in gst.get_meshes():
		var g: GLTFMesh = gm as GLTFMesh
		if g == null or g.mesh == null:
			continue
		var am: ArrayMesh = g.mesh.get_mesh()
		if am == null:
			continue
		var mi := MeshInstance3D.new()
		mi.name = "RecoveredMesh"
		mi.mesh = am
		root.add_child(mi)
func _quiet_colliders(n: Node) -> void:
	if n is CollisionObject3D:
		(n as CollisionObject3D).collision_layer = 0
		(n as CollisionObject3D).collision_mask = 0
	for ch in n.get_children():
		_quiet_colliders(ch)
func _collect_bounds(n: Node, xf: Transform3D, acc: Array) -> void:
	var cur: Transform3D = xf
	if n is Node3D:
		cur = xf * (n as Node3D).transform
	if n is MeshInstance3D:
		var mi: MeshInstance3D = n as MeshInstance3D
		if mi.mesh != null:
			var bb: AABB = mi.mesh.get_aabb()
			for ix in range(2):
				for iy in range(2):
					for iz in range(2):
						var c: Vector3 = cur * (bb.position + Vector3(bb.size.x * float(ix), bb.size.y * float(iy), bb.size.z * float(iz)))
						acc[0] = minf(float(acc[0]), c.x)
						acc[1] = minf(float(acc[1]), c.y)
						acc[2] = minf(float(acc[2]), c.z)
						acc[3] = maxf(float(acc[3]), c.x)
						acc[4] = maxf(float(acc[4]), c.y)
						acc[5] = maxf(float(acc[5]), c.z)
	for ch in n.get_children():
		_collect_bounds(ch, cur, acc)
func _make_model(id: String, size: float, centered: bool, rot_y: float) -> Node3D:
	var tpl: Node3D = _get_template(id)
	if tpl == null:
		return null
	var inst: Node3D = tpl.duplicate() as Node3D
	if inst == null:
		return null
	_quiet_colliders(inst)
	var bb: Vector3 = BBOX.get(id, Vector3.ONE)
	var acc: Array = [1000000.0, 1000000.0, 1000000.0, -1000000.0, -1000000.0, -1000000.0]
	_collect_bounds(inst, Transform3D.IDENTITY, acc)
	if float(acc[0]) > 100000.0:
		acc = [0.0, 0.0, 0.0, 0.0, 0.0, 0.0]
	var max_dim: float = maxf(float(acc[3]) - float(acc[0]), maxf(float(acc[4]) - float(acc[1]), float(acc[5]) - float(acc[2])))
	if max_dim < 0.05:
		max_dim = maxf(bb.x, maxf(bb.y, bb.z))
	var sc: float = size / max_dim
	var cx: float = (float(acc[0]) + float(acc[3])) * 0.5
	var cz: float = (float(acc[2]) + float(acc[5])) * 0.5
	var cy: float = float(acc[1])
	if centered:
		cy = (float(acc[1]) + float(acc[4])) * 0.5
	inst.scale = Vector3.ONE * sc
	var fix := Node3D.new()
	fix.position = Vector3(-cx * sc, -cy * sc, -cz * sc)
	fix.add_child(inst)
	var holder := Node3D.new()
	holder.rotation.y = rot_y
	holder.add_child(fix)
	_tag_tree(holder)
	return holder
func _find_anim(n: Node) -> AnimationPlayer:
	if n is AnimationPlayer:
		return n as AnimationPlayer
	for ch in n.get_children():
		var f: AnimationPlayer = _find_anim(ch)
		if f != null:
			return f
	return null
func _play_anim(root: Node, want: String) -> void:
	if root == null:
		return
	var ap: AnimationPlayer = _find_anim(root)
	if ap == null:
		return
	for nm in ap.get_animation_list():
		var low: String = String(nm).to_lower()
		if low == want or low.ends_with("/" + want) or low.ends_with("|" + want):
			if ap.current_animation != String(nm):
				var an: Animation = ap.get_animation(nm)
				if an != null:
					an.loop_mode = Animation.LOOP_LINEAR
				ap.play(nm)
			return
func _spawn(id: String, size: float, centered: bool, rot_y: float, fb: String, clip: String, parent: Node) -> Node3D:
	var holder: Node3D = _make_model(id, size, centered, rot_y)
	var root := Node3D.new()
	parent.add_child(root)
	if holder != null:
		root.add_child(holder)
		root.set_meta("model", true)
		_play_anim(holder, clip)
	else:
		_build_fallback(root, fb)
	return root
func _prim(root: Node3D, kind: String, size: Vector3, col: Color, pos: Vector3) -> MeshInstance3D:
	var mesh: Mesh = null
	if kind == "box":
		var bx := BoxMesh.new()
		bx.size = size
		mesh = bx
	elif kind == "cyl":
		var cy := CylinderMesh.new()
		cy.top_radius = size.x
		cy.bottom_radius = size.y
		cy.height = size.z
		mesh = cy
	else:
		var sp := SphereMesh.new()
		sp.radius = size.x
		sp.height = size.x * 2.0
		mesh = sp
	return _mesh_node(mesh, _mat(col), pos, root)
func _build_fallback(root: Node3D, fb: String) -> void:
	var cols: Array = [Color("#ff5d73"), Color("#ffd23f"), Color("#4dd0e1"), Color("#7bd88f"), Color("#b58cff")]
	if fb == "hero":
		_prim(root, "sph", Vector3(0.38, 0.0, 0.0), Color("#3b82f6"), Vector3(0.0, 0.8, 0.0)).scale = Vector3(1.0, 2.0, 1.0)
		_prim(root, "sph", Vector3(0.3, 0.0, 0.0), Color("#ffd9b0"), Vector3(0.0, 1.65, 0.0))
	elif fb == "coin":
		_prim(root, "cyl", Vector3(0.42, 0.42, 0.1), accent_col, Vector3.ZERO).rotation.x = PI * 0.5
	elif fb == "butterfly":
		for sx in [-1.0, 1.0]:
			_prim(root, "sph", Vector3(0.22, 0.0, 0.0), Color("#ff7ac8"), Vector3(float(sx) * 0.2, 0.0, 0.0)).scale = Vector3(1.0, 1.0, 0.2)
	elif fb == "bunny":
		_prim(root, "sph", Vector3(0.38, 0.0, 0.0), Color("#f4efe6"), Vector3(0.0, 0.38, 0.0))
		_prim(root, "sph", Vector3(0.22, 0.0, 0.0), Color("#f4efe6"), Vector3(0.3, 0.65, 0.0))
	elif fb == "mill":
		var hub: float = _f(WP, "hubY")
		_prim(root, "cyl", Vector3(0.9, 1.5, hub), Color("#f7efe0"), Vector3(0.0, hub * 0.5, 0.0))
		var bl := Node3D.new()
		bl.name = "Blades"
		bl.position = Vector3(0.0, hub, 1.0)
		root.add_child(bl)
		for i in range(4):
			var ang: float = float(i) * PI * 0.5
			_prim(bl, "box", Vector3(0.5, _f(WP, "radius"), 0.1), Color.WHITE, Vector3(cos(ang), sin(ang), 0.0) * _f(WP, "radius") * 0.5).rotation.z = ang + PI * 0.5
	elif fb == "arch":
		for i in range(9):
			var a: float = PI * float(i) / 8.0
			_prim(root, "sph", Vector3(0.46, 0.0, 0.0), cols[i % 5], Vector3(cos(a) * 3.0, 5.6 + sin(a), 0.0))
		for i in range(12):
			_prim(root, "sph", Vector3(0.46, 0.0, 0.0), cols[i % 5], Vector3(-3.0 if i < 6 else 3.0, 0.5 + float(i % 6) * 0.95, 0.0))
	elif fb == "podium":
		for i in range(3):
			var h: float = [0.9, 0.6, 0.45][i]
			_prim(root, "box", Vector3(1.2, h, 1.4), [accent_col, Color("#cfd8dc"), Color("#d9985f")][i], Vector3((float(i) - 1.0) * 1.3, h * 0.5, 0.0))
func _setup_world() -> void:
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	var sky := Sky.new()
	var sm := ProceduralSkyMaterial.new()
	sm.sky_top_color = sky_col.darkened(0.3)
	sm.sky_horizon_color = sky_col.lerp(Color.WHITE, 0.7)
	sm.ground_horizon_color = sky_col.lerp(Color.WHITE, 0.7)
	sm.ground_bottom_color = ground_col
	sky.sky_material = sm
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 1.12
	env.fog_enabled = true
	env.fog_light_color = sky_col.lerp(Color.WHITE, 0.7)
	env.fog_density = 0.002
	var we := WorldEnvironment.new()
	we.environment = env
	add_child(we)
	key_light = DirectionalLight3D.new()
	key_light.light_color = Color(1.0, 0.94, 0.78)
	key_light.light_energy = 1.6
	key_light.rotation_degrees = Vector3(-55.0, 28.0, 0.0)
	key_light.shadow_enabled = true
	key_light.directional_shadow_max_distance = 90.0
	add_child(key_light)
	var rim := DirectionalLight3D.new()
	rim.light_color = Color(1.0, 0.77, 0.54)
	rim.light_energy = 0.6
	rim.rotation_degrees = Vector3(-20.0, 160.0, 0.0)
	add_child(rim)
	cam = Camera3D.new()
	cam.fov = 48.0
	cam.far = 900.0
	cam.position = Vector3(cam_x, 7.6, 22.5)
	add_child(cam)
	cam.look_at(Vector3(cam_x, 3.6, 0.0), Vector3.UP)
	cam.current = true
	var fshape := BoxShape3D.new()
	fshape.size = Vector3(900.0, 1.0, 240.0)
	var fl: CollisionObject3D = _make_body("static", fshape, Vector3(150.0, -0.5, -10.0))
	fl.name = "MeadowFloor"
	var pm := PlaneMesh.new()
	pm.size = Vector2(900.0, 240.0)
	_mesh_node(pm, _mat(ground_col, false, false, 1.0), Vector3(0.0, 0.5, 0.0), fl)
	for i in range(2):
		var lp := PlaneMesh.new()
		lp.size = Vector2(900.0, 3.6)
		_mesh_node(lp, _mat(ground_col.lerp(Color("#fff3b0"), 0.3), false, false, 1.0), Vector3(0.0, 0.52, _lane_z(i) + 10.0), fl)
	rng_seed = 31
	for i in range(12):
		var hm: MeshInstance3D = _prim(self, "sph", Vector3(1.0, 0.0, 0.0), ground_col.lerp(Color("#2f7d4a"), 0.25 + _rnd() * 0.3), Vector3(-40.0 + float(i) * 38.0 + _rnd() * 10.0, -4.0, -95.0 - _rnd() * 25.0))
		hm.scale = Vector3(34.0 + _rnd() * 20.0, 12.0 + _rnd() * 10.0, 22.0)
	for i in range(30):
		var tg := Node3D.new()
		tg.position = Vector3(-20.0 + float(i) * 7.5 + _rnd() * 3.0, 0.0, -16.0 - _rnd() * 22.0)
		_prim(tg, "cyl", Vector3(0.3, 0.42, 2.2), Color("#8a5a2b"), Vector3(0.0, 1.1, 0.0))
		_prim(tg, "cyl", Vector3(0.0, 1.7, 3.8), ground_col.lerp(Color("#1f6b35"), 0.5), Vector3(0.0, 4.0, 0.0))
		tg.scale = Vector3.ONE * (0.9 + _rnd() * 0.9)
		add_child(tg)
func _build_players() -> void:
	var cols: Array = [Color("#3b82f6"), Color("#f97316")]
	var ids: Array = ["anim_hero_adventurer", "anim_hero_gardener"]
	for i in range(2):
		var cap := CapsuleShape3D.new()
		cap.radius = 0.4
		cap.height = 1.8
		var body: CharacterBody3D = _make_body("character", cap, Vector3(start_x, 0.0, _lane_z(i))) as CharacterBody3D
		body.name = "Runner" + str(i + 1)
		body.motion_mode = CharacterBody3D.MOTION_MODE_FLOATING
		body.collision_layer = 2
		body.collision_mask = 1
		bodies.append(body)
		var vis: Node3D = _spawn(str(ids[i]), 2.2, false, PI * 0.5, "hero", "idle", body)
		hero_vis.append(vis)
		var kn := MeshInstance3D.new()
		kn.mesh = _kite_mesh(cols[i], accent_col)
		var km := _mat(Color.WHITE)
		km.vertex_color_use_as_albedo = true
		km.cull_mode = BaseMaterial3D.CULL_DISABLED
		kn.material_override = km
		kn.scale = Vector3.ONE * 1.5
		add_child(kn)
		kite_nodes.append(kn)
		kite_q.append(Quaternion.IDENTITY)
		var tn := MeshInstance3D.new()
		tn.mesh = ImmediateMesh.new()
		tn.material_override = _mat(Color.WHITE, true)
		add_child(tn)
		tether_nodes.append(tn)
		var tl := MeshInstance3D.new()
		tl.mesh = ImmediateMesh.new()
		var tm: StandardMaterial3D = _mat(Color("#ff5d73") if i == 0 else Color("#ffd23f"), true)
		tm.cull_mode = BaseMaterial3D.CULL_DISABLED
		tl.material_override = tm
		add_child(tl)
		tail_nodes.append(tl)
		var pts: Array = []
		for n in range(9):
			pts.append(Vector3(start_x - 3.0, 3.0, _lane_z(i)))
		tails.append(pts)
	_tag_tree(self)
	for i in range(18):
		var fx := MeshInstance3D.new()
		var sp := SphereMesh.new()
		sp.radius = 0.5
		sp.height = 1.0
		fx.mesh = sp
		fx.material_override = _mat(Color(1.0, 0.9, 0.4, 0.8), true, true)
		fx.visible = false
		fx.set_meta("allow_float", true)
		fx.set_meta("allow_buried", true)
		add_child(fx)
		fx_nodes.append(fx)
		fx_life.append(0.0)
		fx_size.append(1.0)
func _kite_mesh(c1: Color, c2: Color) -> ArrayMesh:
	var pts: Array = [Vector3(0.0, 0.95, 0.0), Vector3(-0.62, 0.2, 0.0), Vector3(0.0, -0.85, 0.0), Vector3(0.62, 0.2, 0.0)]
	var cen: Vector3 = Vector3(0.0, 0.15, 0.0)
	var verts := PackedVector3Array()
	var cols := PackedColorArray()
	for q in range(4):
		var cc: Color = c2 if q % 2 == 1 else c1
		verts.append(pts[q])
		verts.append(pts[(q + 1) % 4])
		verts.append(cen)
		for v in range(3):
			cols.append(cc)
	var arrays: Array = []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = verts
	arrays[Mesh.ARRAY_COLOR] = cols
	var am := ArrayMesh.new()
	am.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
	return am
func _clear_stage() -> void:
	if stage_root != null and is_instance_valid(stage_root):
		remove_child(stage_root)
		stage_root.free()
	stage_root = Node3D.new()
	stage_root.name = "Stage"
	add_child(stage_root)
	coin_vis.clear()
	fly_vis.clear()
	thermal_vis.clear()
	arch_vis.clear()
	mill_vis.clear()
	mill_zone.clear()
	sock_vis.clear()
	bunny_vis.clear()
func _build_stage() -> void:
	_clear_stage()
	built_serial = serial
	var L: Dictionary = levels[level]
	var length: float = float(L.get("length", 120.0))
	for c in coins:
		var ci: Item = c
		var o: Node3D = _spawn("plat_star_coin", 0.95, true, 0.0, "coin", "idle", stage_root)
		o.position = Vector3(ci.x, ci.y, ci.z)
		coin_vis.append(o)
	for f in flies:
		var o2: Node3D = _spawn("animal_butterfly", 0.9, true, 0.0, "butterfly", "flutter", stage_root)
		fly_vis.append(o2)
	for t in thermals:
		var th: Item = t
		var tg := Node3D.new()
		tg.position = Vector3(th.x, 0.0, th.z)
		stage_root.add_child(tg)
		var tor := TorusMesh.new()
		tor.inner_radius = _f(TP, "catchR") - 0.57
		tor.outer_radius = _f(TP, "catchR") - 0.13
		var tmi: MeshInstance3D = _mesh_node(tor, _mat(accent_col, true, true), Vector3(0.0, th.y, 0.0), tg)
		tmi.rotation.x = PI * 0.5
		tmi.name = "Ring"
		var h: float = th.y + _f(TP, "topPad")
		var col := CylinderMesh.new()
		col.top_radius = _f(TP, "radius")
		col.bottom_radius = _f(TP, "radius")
		col.height = h
		var cmi: MeshInstance3D = _mesh_node(col, _mat(Color(accent_col.r, accent_col.g, accent_col.b, 0.1), true, true), Vector3(0.0, h * 0.5, 0.0), tg)
		cmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		cmi.name = "Column"
		thermal_vis.append(tg)
	for a in arches:
		var ar: Item = a
		var ao: Node3D = _spawn("party_balloon_arch", _f(AP, "size"), false, 0.0, "arch", "idle", stage_root)
		ao.position = Vector3(ar.x, 0.0, ar.z - 3.2)
		arch_vis.append(ao)
	for m in mills:
		var mi: Item = m
		var mo: Node3D = _spawn("anim_golf_windmill_spin", _f(WP, "size"), false, 0.0, "mill", "idle", stage_root)
		mo.position = Vector3(mi.x, 0.0, mi.z)
		mill_vis.append(mo)
		var zr := TorusMesh.new()
		zr.inner_radius = _f(WP, "radius") - 0.14
		zr.outer_radius = _f(WP, "radius")
		var zm: MeshInstance3D = _mesh_node(zr, _mat(Color("#ff5a36"), true, true), Vector3(mi.x, _f(WP, "hubY"), mi.z + 0.4), stage_root)
		zm.rotation.x = PI * 0.5
		mill_zone.append(zm)
	var sx: float = 6.0
	while sx < length + 30.0:
		var sg := Node3D.new()
		sg.position = Vector3(sx, 0.0, -9.0)
		stage_root.add_child(sg)
		var pole := CylinderMesh.new()
		pole.top_radius = 0.07
		pole.bottom_radius = 0.09
		pole.height = 4.2
		_mesh_node(pole, _mat(Color.WHITE), Vector3(0.0, 2.1, 0.0), sg)
		var arm := Node3D.new()
		arm.name = "Arm"
		arm.position = Vector3(0.0, 4.1, 0.0)
		sg.add_child(arm)
		var parent: Node3D = arm
		for n in range(5):
			var piv := Node3D.new()
			piv.position = Vector3(0.0 if n == 0 else 0.62, 0.0, 0.0)
			parent.add_child(piv)
			var bx := BoxMesh.new()
			bx.size = Vector3(0.62, 0.22, 0.04)
			var sm: StandardMaterial3D = _mat(Color.WHITE if n % 2 == 1 else Color("#ff5d73"))
			sm.cull_mode = BaseMaterial3D.CULL_DISABLED
			_mesh_node(bx, sm, Vector3(0.31, 0.0, 0.0), piv)
			parent = piv
		sock_vis.append(sg)
		sx += 30.0
	for i in range(9):
		var bo: Node3D = _spawn("animal_bunny", 0.85, false, 0.0, "bunny", "hop", stage_root)
		bo.position = Vector3(10.0 + float(i) * (length / 8.0), 0.0, 9.5 if i % 2 == 1 else -11.0)
		bo.set_meta("ph", float(i) * 1.3)
		bunny_vis.append(bo)
	var fin := Node3D.new()
	fin.position = Vector3(length, 0.0, 0.0)
	stage_root.add_child(fin)
	var fl := PlaneMesh.new()
	fl.size = Vector2(1.2, 14.0)
	var fmat: StandardMaterial3D = _mat(Color.WHITE, true)
	_mesh_node(fl, fmat, Vector3(0.0, 0.04, 0.0), fin)
	for pz in [-6.0, 6.0]:
		var pc := CylinderMesh.new()
		pc.top_radius = 0.12
		pc.bottom_radius = 0.12
		pc.height = 7.0
		_mesh_node(pc, _mat(Color.WHITE), Vector3(0.0, 3.5, float(pz)), fin)
	var bn := BoxMesh.new()
	bn.size = Vector3(0.2, 1.2, 12.0)
	_mesh_node(bn, _mat(accent_col), Vector3(0.0, 6.8, 0.0), fin)
	var pod: Node3D = _spawn("party_podium_winners", 3.4, false, 0.0, "podium", "idle", stage_root)
	pod.position = Vector3(length + 8.0, 0.0, -1.0)
	_tag_tree(stage_root)
func _burst(pos: Vector3, col: Color, size: float) -> void:
	var i: int = fx_idx % fx_nodes.size()
	fx_idx += 1
	var n: MeshInstance3D = fx_nodes[i]
	n.position = pos
	n.visible = true
	n.scale = Vector3.ONE * size * 0.4
	var m: StandardMaterial3D = n.material_override as StandardMaterial3D
	m.albedo_color = Color(col.r, col.g, col.b, 0.85)
	fx_life[i] = 0.6
	fx_size[i] = size
func _update_fx(dt: float) -> void:
	for i in range(fx_nodes.size()):
		var life: float = float(fx_life[i])
		if life <= 0.0:
			continue
		life -= dt
		fx_life[i] = life
		var n: MeshInstance3D = fx_nodes[i]
		var k: float = maxf(0.0, life / 0.6)
		n.scale = Vector3.ONE * float(fx_size[i]) * (0.4 + (1.0 - k) * 1.2)
		var m: StandardMaterial3D = n.material_override as StandardMaterial3D
		m.albedo_color.a = k * 0.85
		if life <= 0.0:
			n.visible = false
const EVFX: Dictionary = {
	"coin": ["#ffd23f", 1.6, "coin", ""], "butterfly": ["#ff8ad8", 2.2, "butterfly", ""], "thermal": ["accent", 4.2, "thermal", "guide_celebrate"],
	"arch": ["lane", 3.4, "arch", ""], "hit": ["#ff5a36", 3.6, "hit", "race_bump"], "go": ["", 0.0, "go", "race_go"],
	"finish": ["#ffffff", 3.6, "coin", ""], "lose": ["", 0.0, "lose", ""], "archmiss": ["", 0.0, "miss", ""]
}
func _handle_events() -> void:
	var evs: Array = events
	events = []
	for e in evs:
		var ed: Dictionary = e
		var type: String = String(ed["type"])
		var pos: Vector3 = ed["pos"]
		if EVFX.has(type):
			var d: Array = EVFX[type]
			if float(d[1]) > 0.0:
				var cs: String = String(d[0])
				var col: Color = accent_col if cs == "accent" else (Color("#fdba74") if int(ed["lane"]) == 1 else Color("#93c5fd")) if cs == "lane" else Color(cs)
				_burst(Vector3(pos.x, 1.6, pos.z) if type == "finish" else pos, col, float(d[1]))
			_sfx(String(d[2]))
			if String(d[3]) != "":
				_voice(String(d[3]))
		elif type == "clear" or type == "win":
			var n: int = 14 if type == "win" else 8
			_sfx(type)
			_voice("guide_party_win" if type == "win" else "guide_celebrate", type == "win")
			var pc: Array = [Color("#ffd23f"), Color("#ff7ac8"), Color("#7bd88f"), Color("#93c5fd")]
			for i in range(n):
				_burst(Vector3(pos.x - float(n) + float(i) * 2.0, 2.0 + float(i % 4) * 1.2, 2.5 if i % 2 == 1 else -2.5), pc[i % 4], 3.2)
func _make_label(size_px: int, align: int) -> Label:
	var lb := Label.new()
	lb.horizontal_alignment = align as HorizontalAlignment
	lb.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	lb.add_theme_font_size_override("font_size", size_px)
	lb.add_theme_color_override("font_outline_color", Color(0.0, 0.1, 0.2, 1.0))
	lb.add_theme_constant_override("outline_size", 6)
	return lb
func _build_hud() -> void:
	var layer: CanvasLayer = null
	if has_node("Hud"):
		layer = get_node("Hud") as CanvasLayer
	else:
		layer = CanvasLayer.new()
		layer.name = "Hud"
		add_child(layer)
	lbl_tl = _make_label(14, HORIZONTAL_ALIGNMENT_LEFT)
	lbl_score = _make_label(18, HORIZONTAL_ALIGNMENT_RIGHT)
	lbl_hint = _make_label(17, HORIZONTAL_ALIGNMENT_CENTER)
	lbl_sub = _make_label(14, HORIZONTAL_ALIGNMENT_LEFT)
	lbl_banner = _make_label(40, HORIZONTAL_ALIGNMENT_CENTER)
	lbl_banner.add_theme_color_override("font_color", Color("#fde047"))
	lbl_banner.visible = false
	for lb in [lbl_tl, lbl_score, lbl_hint, lbl_sub, lbl_banner]:
		layer.add_child(lb)
	_layout_hud()
func _layout_hud() -> void:
	var raw_vs: Vector2 = get_viewport().get_visible_rect().size
	var vs: Vector2 = Vector2(maxf(raw_vs.x, 1280.0), maxf(raw_vs.y, 720.0))
	hud_vs = vs
	if lbl_tl == null:
		return
	lbl_tl.position = Vector2(12.0, 12.0)
	lbl_tl.size = Vector2(160.0, 80.0)
	lbl_score.position = Vector2(vs.x - 12.0 - 172.0, 12.0)
	lbl_score.size = Vector2(172.0, 80.0)
	lbl_hint.position = Vector2(180.0, 8.0)
	lbl_hint.size = Vector2(vs.x - 180.0 - 196.0, 80.0)
	lbl_sub.position = Vector2(180.0, vs.y - 8.0 - 72.0)
	lbl_sub.size = Vector2(vs.x - 180.0 - 240.0, 72.0)
	lbl_banner.position = Vector2(240.0, 150.0)
	lbl_banner.size = Vector2(vs.x - 480.0, 200.0)
func _hint_text() -> String:
	var L: Dictionary = levels[level]
	var ctx: String = String(L.get("tip", ""))
	if phase == "play":
		for i in range(2):
			var ln: Lane = lanes[i]
			for m in mills:
				var mi: Item = m
				if mi.lane == i and ln.kx > mi.x - 11.0 and ln.kx < mi.x + 3.0:
					ctx = "Windmill ahead! Hold reel to dive your kite low, or sidestep away from the blades."
			for t in thermals:
				var th: Item = t
				if th.lane == i and th.cd <= 0.0 and ln.kx > th.x - 10.0 and ln.kx < th.x:
					ctx = "Warm updraft ahead! Steer the kite into the golden ring."
		if wind_s < 2.2:
			ctx = "The wind is calm. Run into it: moving air lifts your kite!"
	return "Rising warm air lifts kites! " + ctx
func _update_hud() -> void:
	if lbl_tl == null:
		return
	var raw_vs: Vector2 = get_viewport().get_visible_rect().size
	var vs: Vector2 = Vector2(maxf(raw_vs.x, 1280.0), maxf(raw_vs.y, 720.0))
	if vs != hud_vs:
		_layout_hud()
	var L: Dictionary = levels[level]
	var l0: Lane = lanes[0]
	var l1: Lane = lanes[1]
	var h_txt: String = ""
	for i in range(int(L.get("hearts", 5))):
		h_txt += "O" if i < hearts else "."
	lbl_tl.text = "KITE FESTIVAL\nLevel " + str(level + 1) + " of " + str(levels.size()) + "\nHearts " + h_txt + "\nTime " + ("%.1f" % maxf(0.0, time_left)) + "s"
	var mult: float = minf(_f(CB, "max"), 1.0 + _f(CB, "step") * float(maxi(0, combo - 1)))
	lbl_score.text = "TEAM " + str(score) + "\nCombo x" + str(combo) + " (" + ("%.2f" % mult) + "x)\nDuel P1 " + str(l0.score) + " : " + str(l1.score) + " P2"
	var gust: String = "steady"
	if wind_gust > 0.55:
		gust = "gusty"
	elif wind_gust < -0.55:
		gust = "calm"
	var ai_txt: String = "AI buddy OFF"
	if ai_on:
		ai_txt = "AI buddy ON (" + ("P1" if ai_role == "p1" else "P2") + " helper)"
	lbl_sub.text = "WIND <- " + ("%.1f" % wind_s) + " m/s (" + gust + ")   P1 " + ("REELING" if l0.reel else "flying") + "  P2 " + ("REELING" if l1.reel else "flying") + "\nP1: WASD run/lane, Space reel in  |  P2: Arrows run/lane, Enter reel in\n" + ai_txt + " [Tab]  |  R restart"
	lbl_hint.text = _hint_text()
	var b: String = ""
	if phase == "intro":
		b = "LEVEL " + str(level + 1) + "\n" + String(L.get("name", "")) + " - run and fly your kites!"
	elif phase == "play" and lt < 1.2:
		b = "GO!"
	elif phase == "clear":
		b = "LEVEL CLEAR!\nStars " + str(stars) + "/3  Bonus +" + str(bonus)
	elif phase == "lost":
		b = ("KITES TANGLED!" if hearts <= 0 else "TIME UP!") + "\nSpace / Enter: retry level   R: restart festival"
	elif phase == "won":
		b = "FESTIVAL CHAMPIONS!\nScore " + str(score) + "  Stars " + str(stars) + "/3 - Space / Enter: fly again"
	lbl_banner.text = b
	lbl_banner.visible = b != ""
func _ready() -> void:
	headless = DisplayServer.get_name() == "headless"
	ai_both = OS.has_environment("KFD_AI_BOTH")
	var parsed: Variant = JSON.parse_string(RECIPE_JSON)
	if typeof(parsed) == TYPE_DICTIONARY:
		var root_d: Dictionary = parsed
		var p_var: Variant = root_d.get("params", {})
		if typeof(p_var) == TYPE_DICTIONARY:
			P = p_var
		var th_var: Variant = root_d.get("theme", {})
		if typeof(th_var) == TYPE_DICTIONARY:
			TH = th_var
	var lv_var: Variant = P.get("levels", [])
	if typeof(lv_var) == TYPE_ARRAY:
		levels = lv_var
	if levels.is_empty():
		levels = [{"name": "Open Meadow", "length": 100.0, "time": 60.0, "hearts": 5, "wind": {"base": 4.5, "amp": 0.5, "period": 9.0, "swing": 0.0, "swingPeriod": 12.0}, "windmills": [], "arches": [], "thermals": [], "butterflies": 4, "coinFirst": 8.0, "coinEvery": 8.0, "coinHighEvery": 3, "stars": [500, 1000, 1500], "tip": "Moving air lifts kites."}]
	sky_col = Color(String(TH.get("sky", "#5cc8ff")))
	ground_col = Color(String(TH.get("ground", "#4caf50")))
	accent_col = Color(String(TH.get("accent", "#ffd23f")))
	_cache_params()
	if not headless and ResourceLoader.exists("res://scripts/sfxr.gd"):
		var scr: Variant = load("res://scripts/sfxr.gd")
		if scr is GDScript:
			var inst: Variant = (scr as GDScript).new()
			if inst is Node:
				sfx = inst as Node
				add_child(sfx)
	voice_player = AudioStreamPlayer.new()
	voice_player.volume_db = -3.0
	add_child(voice_player)
	_setup_world()
	_build_level(0)
	_build_players()
	_build_hud()
	_build_stage()
	_tag_tree(self)
	_update_hud()
func _physics_process(delta: float) -> void:
	ui_t += delta
	var inp: Dictionary = _read_inputs()
	var a: Dictionary = inp["a"]
	var b: Dictionary = inp["b"]
	var tab_now: bool = Input.is_key_pressed(KEY_TAB)
	if tab_now and not prev_tab:
		ai_on = not ai_on
		if ai_on:
			_voice("guide_follow")
	prev_tab = tab_now
	var r_now: bool = Input.is_key_pressed(KEY_R)
	if r_now and not prev_r:
		_restart(true)
	prev_r = r_now
	var act_now: bool = Input.is_key_pressed(KEY_SPACE) or Input.is_key_pressed(KEY_ENTER)
	if act_now and not prev_act and (phase == "lost" or phase == "won") and phase_t > 0.5:
		_restart(phase == "won")
	prev_act = act_now
	ai_role = "p1" if (ever_p2 and not ever_p1 and ui_t > 3.0) else "p2"
	ai_acting = "none"
	if ai_on:
		if ai_both:
			a = _ai(0)
			b = _ai(1)
			ai_acting = "both"
		elif ai_role == "p2" and ui_t - last_p2 > _f(AIP, "idleP2"):
			b = _ai(1)
			ai_acting = "p2"
		elif ai_role == "p1" and ui_t - last_p1 > _f(AIP, "idleP1"):
			a = _ai(0)
			ai_acting = "p1"
	_sim_step(delta, a, b)
	if built_serial != serial:
		_build_stage()
	_handle_events()
	var dd: float = maxf(delta, 0.0001)
	for i in range(2):
		var ln: Lane = lanes[i]
		var body: CharacterBody3D = bodies[i]
		body.velocity = (Vector3(ln.x, 0.0, ln.z) - body.global_position) / dd
		body.move_and_slide()
func _update_kite_visuals(dt: float) -> void:
	for i in range(2):
		var ln: Lane = lanes[i]
		var kn: MeshInstance3D = kite_nodes[i]
		kn.position = Vector3(ln.kx, ln.ky, ln.kz)
		var yv: Vector3 = Vector3(ln.kx - ln.x, ln.ky - _f(KP, "handY"), ln.kz - ln.z).normalized()
		var xv: Vector3 = yv.cross(Vector3(0.0, 0.0, 1.0))
		if xv.length_squared() < 0.001:
			xv = Vector3(1.0, 0.0, 0.0)
		xv = xv.normalized()
		var zv: Vector3 = xv.cross(yv).normalized()
		var q: Quaternion = Quaternion(Basis(xv, yv, zv).orthonormalized())
		var kq: Quaternion = kite_q[i]
		kq = kq.slerp(q, 1.0 - exp(-dt * 8.0))
		kite_q[i] = kq
		kn.quaternion = kq * Quaternion(Vector3(0.0, 0.0, 1.0), sin(ui_t * 2.6 + float(i)) * 0.16)
		var hand: Vector3 = Vector3(ln.x, _f(KP, "handY"), ln.z)
		var kp: Vector3 = Vector3(ln.kx, ln.ky, ln.kz)
		var sag: float = maxf(0.0, ln.ln - hand.distance_to(kp)) * 0.6
		var tm: ImmediateMesh = (tether_nodes[i] as MeshInstance3D).mesh as ImmediateMesh
		tm.clear_surfaces()
		tm.surface_begin(Mesh.PRIMITIVE_LINE_STRIP)
		for n in range(12):
			var u: float = float(n) / 11.0
			tm.surface_add_vertex(hand.lerp(kp, u) + Vector3(0.0, -sag * 4.0 * u * (1.0 - u), 0.0))
		tm.surface_end()
		var pts: Array = tails[i]
		pts[0] = kn.position + (kn.basis * Vector3(0.0, -0.9, 0.0))
		for n in range(1, pts.size()):
			var prev: Vector3 = pts[n - 1]
			var cur: Vector3 = pts[n]
			var f: float = 1.0 - exp(-dt * (9.0 - float(n) * 0.5))
			cur.x += (prev.x - cur.x) * f + wind_x * dt * 0.12
			cur.y += (prev.y - 0.5 - cur.y) * f
			cur.z += (prev.z - cur.z) * f + wind_z * dt * 0.12
			pts[n] = cur
		var tl: ImmediateMesh = (tail_nodes[i] as MeshInstance3D).mesh as ImmediateMesh
		tl.clear_surfaces()
		tl.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP)
		for n in range(pts.size()):
			var wd: float = 0.22 * (1.0 - float(n) / float(pts.size()))
			var pp: Vector3 = pts[n]
			tl.surface_add_vertex(pp + Vector3(0.0, wd, 0.0))
			tl.surface_add_vertex(pp - Vector3(0.0, wd, 0.0))
		tl.surface_end()
func _update_decor(dt: float) -> void:
	for i in range(coin_vis.size()):
		var o: Node3D = coin_vis[i]
		var ci: Item = coins[i]
		o.visible = not ci.got
		o.rotation.y = ui_t * 2.4 + float(i)
		o.position.y = ci.y + sin(ui_t * 3.0 + float(i)) * 0.12
	for i in range(fly_vis.size()):
		var o2: Node3D = fly_vis[i]
		var fi: Item = flies[i]
		o2.visible = not fi.got
		var p: Vector3 = _fly_pos(fi, lt)
		o2.rotation.y = PI * 0.5 if p.x >= o2.position.x else -PI * 0.5
		o2.position = p
		if not o2.has_meta("model"):
			for ch in o2.get_children():
				(ch as Node3D).scale.x = 0.4 + absf(sin(ui_t * 14.0 + float(i))) * 0.9
	for i in range(thermal_vis.size()):
		var tg: Node3D = thermal_vis[i]
		var th: Item = thermals[i]
		var on: bool = th.cd <= 0.0
		var ring: MeshInstance3D = tg.get_node("Ring") as MeshInstance3D
		ring.scale = Vector3.ONE * (1.0 + sin(ui_t * 4.0 + float(i)) * 0.04)
		ring.visible = on or int(ui_t * 6.0) % 2 == 0
		(tg.get_node("Column") as MeshInstance3D).visible = on
	for mo in mill_vis:
		var mn: Node3D = mo
		if not mn.has_meta("model") and mn.has_node("Blades"):
			(mn.get_node("Blades") as Node3D).rotation.z = ui_t * 2.4
	var ang: float = atan2(-wind_z, wind_x)
	var droop: float = maxf(0.0, 1.0 - wind_s / 6.5)
	for sg in sock_vis:
		var arm: Node3D = (sg as Node3D).get_node("Arm") as Node3D
		arm.rotation.y = ang
		var seg: Node3D = arm
		for n in range(5):
			seg = seg.get_child(0 if n == 0 else 1) as Node3D
			seg.rotation.z = -droop * 0.45 + sin(ui_t * 6.0 + float(n) * 0.9) * 0.1 * (0.4 + wind_s / 6.0)
	for bo in bunny_vis:
		var bn: Node3D = bo
		var ph: float = float(bn.get_meta("ph", 0.0))
		bn.position.y = 0.0 if bn.has_meta("model") else maxf(0.0, sin(ui_t * 3.0 + ph)) * 0.35
		bn.rotation.y = PI * 0.5 * sin(ui_t * 0.3 + ph)
func _process(delta: float) -> void:
	if cam == null or lanes.size() < 2 or bodies.size() < 2:
		return
	var l0: Lane = lanes[0]
	var l1: Lane = lanes[1]
	var mid: float = (l0.x + l1.x) * 0.5 + 4.0
	cam_x += (mid - cam_x) * (1.0 - exp(-delta * 3.0))
	cam.position = Vector3(cam_x, 7.6, 22.5)
	cam.look_at(Vector3(cam_x, 3.6, 0.0), Vector3.UP)
	key_light.position = Vector3(cam_x, 55.0, 20.0)
	for i in range(2):
		var ln: Lane = lanes[i]
		var hv: Node3D = hero_vis[i]
		var want: float = 0.0 if ln.face > 0.0 else PI
		hv.rotation.y = lerp_angle(hv.rotation.y, want, minf(1.0, delta * 10.0))
		var want_clip: String = "jump" if ln.done else ("run" if absf(ln.vx) > 0.6 else "idle")
		if hv.has_meta("model"):
			_play_anim(hv, want_clip)
		else:
			hv.position.y = absf(sin(ui_t * 12.0 + float(i))) * 0.12 * minf(1.0, absf(ln.vx) / 3.0)
	_update_kite_visuals(delta)
	_update_decor(delta)
	_update_fx(delta)
	_update_hud()
func _exit_tree() -> void:
	for k in templates.keys():
		var t: Variant = templates[k]
		if t != null and is_instance_valid(t):
			var tn: Node = t as Node
			if tn != null and tn.get_parent() == null:
				tn.free()
	templates.clear()
	gltf_keep.clear()
	voice_cache.clear()
	if voice_player != null:
		voice_player.stop()
		voice_player.stream = null
	voice_player = null
	if sfx != null and is_instance_valid(sfx):
		sfx.set_process(false)
		var pl: Variant = sfx.get("_player")
		if pl is AudioStreamPlayer:
			(pl as AudioStreamPlayer).stop()
			(pl as AudioStreamPlayer).stream = null
		if sfx.get_parent() != null:
			sfx.get_parent().remove_child(sfx)
		sfx.free()
	sfx = null
	for arr in [bodies, hero_vis, kite_nodes, tether_nodes, tail_nodes, kite_q, tails, coin_vis, fly_vis, thermal_vis, arch_vis, mill_vis, mill_zone, sock_vis, bunny_vis, fx_nodes, fx_life, fx_size, lanes, coins, flies, thermals, arches, mills, events]:
		(arr as Array).clear()
`;

export function buildPassport(recipe) {
  const r = norm(recipe);
  return {
    schema: 'wishsmith.passport_hook/1',
    game_id: r.id,
    genre: r.genre,
    mode: 'dual_loop_realtime',
    ws_port_default: 47812,
    telemetry_hz: 2,
    reflex_hz: 60,
    allowed_actions: ['move_vector', 'primary_action', 'p2_action', 'reset', 'reel_kite', 'toggle_ai_partner'],
    rollback_supported: false
  };
}

export function buildWeb(recipe) {
  const r = norm(recipe);
  const html = WEB_HTML
    .split('__TITLE__').join(escHtml(r.title))
    .split('__ID__').join(r.id.replace(/[^A-Za-z0-9_-]/g, ''))
    .split('__GENRE__').join(r.genre.replace(/[^A-Za-z0-9_-]/g, ''))
    .split('__SKY__').join(String(r.theme.sky).replace(/[^#A-Za-z0-9]/g, ''));
  const js = WEB_JS.split('__RECIPE_JSON__').join(safeJson({ id: r.id, title: r.title, genre: r.genre, theme: r.theme, params: r.params }));
  return { html: html, js: js };
}

export function buildGodot(recipe) {
  const r = norm(recipe);
  const pj = asciiJson({ id: r.id, title: r.title, genre: r.genre, theme: r.theme, params: r.params }).split(BS).join(BS + BS).split("'").join(BS + "'");
  const mainGd = GD_MAIN.split('__RECIPE_JSON__').join(pj);
  return { mainGd: mainGd };
}
