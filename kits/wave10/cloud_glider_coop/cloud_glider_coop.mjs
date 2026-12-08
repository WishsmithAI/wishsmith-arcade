// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
// MIT License - Wishsmith
// Sky-Raft Wind Riders (cloud_glider_coop) - dual-target co-op kit.
// P1 pilots the twin-prop raft (thrust, yaw, boost). P2 is the sail and grapple crew (trim, furl, magnet hook).
// Exports: buildPassport(recipe), buildWeb(recipe) -> { html, js }, buildGodot(recipe) -> { mainGd }.
// Zero imports. The web and Godot builds embed the same params, so the rules and numbers match.

const DEFAULT_PARAMS = {
  "hoverY": 16,
  "introTime": 1.4,
  "clearTime": 3.4,
  "gustFirst": 4.5,
  "raft": {
    "maxSpeed": 24,
    "cruise": 7,
    "brakeSpeed": 3,
    "accel": 16,
    "decel": 14,
    "yawRate": 2,
    "boostMult": 1.7,
    "boostTime": 0.7,
    "boostCooldown": 3.2,
    "radius": 1.8
  },
  "ring": {
    "radius": 6.4,
    "score": 100,
    "timeBonus": 1,
    "comboWindow": 7,
    "comboStep": 0.25,
    "comboMax": 3,
    "gateScore": 300,
    "timeScore": 10
  },
  "coin": {
    "score": 25,
    "radius": 1.6,
    "offset": 7.5,
    "time": 0.25
  },
  "hook": {
    "range": 14,
    "cooldown": 1.6,
    "whiffCooldown": 0.45,
    "reelSpeed": 44,
    "maxPull": 5,
    "multiBonus": 50
  },
  "sail": {
    "rate": 1.8,
    "catchTol": 0.45,
    "stormFloor": 0.22,
    "dodgeTol": 0.3
  },
  "gust": {
    "telegraph": 1.8,
    "duration": 2.4,
    "jetBoost": 0.4,
    "jetAccel": 10,
    "jetScore": 60,
    "catchNeed": 1,
    "stormPush": 30,
    "driftDecay": 2.2,
    "dodgeScore": 40,
    "jetTime": 1.5,
    "dodgeTime": 1
  },
  "windmill": {
    "radius": 2.6,
    "penaltyTime": 1.5,
    "bounce": 9,
    "cooldown": 1
  },
  "ai": {
    "idleP2": 1.8,
    "idleP1": 4,
    "reactDelay": 0.35
  },
  "stages": [
    {
      "name": "Breezy Meadows",
      "rings": 7,
      "spacing": 38,
      "amp": 16,
      "freq": 0.9,
      "phase": 0,
      "time": 12,
      "gustEvery": 7,
      "stormEvery": 3,
      "gustMult": 0.8,
      "windmills": [],
      "wmOff": 2.2,
      "coinsPerSeg": 2
    },
    {
      "name": "Gusty Gorge",
      "rings": 8,
      "spacing": 40,
      "amp": 22,
      "freq": 1.1,
      "phase": 0.7,
      "time": 13,
      "gustEvery": 6,
      "stormEvery": 3,
      "gustMult": 1,
      "windmills": [
        3,
        6
      ],
      "wmOff": 2,
      "coinsPerSeg": 2
    },
    {
      "name": "Turbine Alley",
      "rings": 9,
      "spacing": 42,
      "amp": 26,
      "freq": 1.25,
      "phase": 1.4,
      "time": 14,
      "gustEvery": 5,
      "stormEvery": 2,
      "gustMult": 1.2,
      "windmills": [
        2,
        4,
        6,
        8
      ],
      "wmOff": 2,
      "coinsPerSeg": 3
    },
    {
      "name": "Thunderhead Run",
      "rings": 10,
      "spacing": 44,
      "amp": 30,
      "freq": 1.4,
      "phase": 2.1,
      "time": 15,
      "gustEvery": 4.2,
      "stormEvery": 2,
      "gustMult": 1.45,
      "windmills": [
        2,
        3,
        5,
        7,
        9
      ],
      "wmOff": 1.8,
      "coinsPerSeg": 3
    }
  ]
};

const STAGE_DEFAULTS = { name: 'Open Sky', rings: 7, spacing: 38, amp: 16, freq: 0.9, phase: 0, time: 12, gustEvery: 7, stormEvery: 3, gustMult: 1, windmills: [], wmOff: 2, coinsPerSeg: 2 };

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
  const rawStages = Array.isArray(params.stages) && params.stages.length ? params.stages : DEFAULT_PARAMS.stages;
  params.stages = rawStages.map(function (s) { return Object.assign({}, STAGE_DEFAULTS, isObj(s) ? s : {}); });
  return {
    id: String(r.id || 'cloud_glider_coop'),
    title: String(r.title || 'Sky-Raft Wind Riders'),
    genre: String(r.genre || 'cloud_glider_coop'),
    theme: Object.assign({ sky: '#0ea5e9', ground: '#15803d', accent: '#facc15' }, isObj(r.theme) ? r.theme : {}),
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
html, body { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; background: #06121f; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; }
#stage { position: absolute; left: 50%; top: 50%; width: 1280px; height: 720px; margin: -360px 0 0 -640px; transform-origin: 50% 50%; }
#game-canvas { display: block; width: 1280px; height: 720px; background: #0ea5e9; }
.hud { position: absolute; box-sizing: border-box; color: #f8fafc; background: rgba(8, 28, 52, 0.72); border: 2px solid rgba(250, 204, 21, 0.55); border-radius: 12px; padding: 6px 10px; line-height: 1.3; pointer-events: none; overflow: hidden; }
#hud-tl { left: 12px; top: 12px; width: 160px; height: 80px; line-height: 1.25; font-size: 12px; color: #bae6fd; }
#hud-tl b { color: #fde68a; font-size: 12px; letter-spacing: 0.5px; }
#score-box { right: 12px; top: 12px; width: 172px; height: 80px; font-size: 15px; text-align: right; color: #67e8f9; border-color: rgba(125, 211, 252, 0.7); }
#score-box b { color: #fde047; font-size: 20px; }
#sub-box { left: 12px; bottom: 12px; width: 330px; height: 92px; font-size: 13px; font-family: Consolas, "Courier New", monospace; color: #fef9c3; }
#hint-box { left: 180px; right: 196px; top: 12px; height: 80px; display: flex; align-items: center; justify-content: center; text-align: center; font-size: 17px; font-weight: 700; color: #fff7d6; pointer-events: none; }
#banner { position: absolute; left: 240px; right: 240px; top: 150px; text-align: center; font-size: 46px; font-weight: 900; color: #fde047; text-shadow: 0 3px 0 #92400e, 0 0 24px rgba(0, 0, 0, 0.5); pointer-events: none; display: none; line-height: 1.15; }
#banner small { display: inline-block; margin-top: 8px; padding: 3px 14px; border-radius: 10px; background: rgba(8, 28, 52, 0.68); font-size: 20px; font-weight: 700; color: #fff; text-shadow: none; }
</style>
<script>
(function () {
  if (window.__WISHSMITH_PASSPORT__) return;
  window.__WISHSMITH_PASSPORT__ = {
    schema: 'wishsmith.passport_runtime/1', game_id: '__ID__', genre: '__GENRE__',
    getState: function () { return { score: 0, phase: 'loading', ai: { enabled: true } }; },
    sendKey: function (code, holdMs) {
      var ms = holdMs === undefined ? 120 : holdMs;
      try { window.dispatchEvent(new KeyboardEvent('keydown', { code: code, key: code, bubbles: true })); } catch (e) { }
      setTimeout(function () { try { window.dispatchEvent(new KeyboardEvent('keyup', { code: code, key: code, bubbles: true })); } catch (e) { } }, ms);
    }
  };
  var fit = function () {
    var s = Math.min(1, window.innerWidth / 1280, window.innerHeight / 720);
    var st = document.getElementById('stage');
    if (st) st.style.transform = s < 1 ? 'scale(' + s + ')' : 'none';
  };
  window.addEventListener('resize', fit);
  window.addEventListener('DOMContentLoaded', fit);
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
// Sky-Raft Wind Riders (cloud_glider_coop) - generated web build. Three.js + vendored GLTFLoader/SkeletonUtils.
import * as THREE from './toybox_juice/vendor/three.module.js';
import { GLTFLoader } from './toybox_juice/vendor/GLTFLoader.js';
import * as SkeletonUtils from './toybox_juice/vendor/SkeletonUtils.js';

const RECIPE = __RECIPE_JSON__;
const P = RECIPE.params;
const TH = RECIPE.theme;
const keys = Object.create(null);
const ui = { aiBoth: /aiboth/.test(String(location.search)), ai: true, tReal: 0, lastP1: -1e9, lastP2: -1e9, everP1: false, everP2: false, acting: 'none', role: 'p2', frames: 0 };
let SIM = null;
let handleKeyEdge = function () {};

function snapshot() {
  try {
    const s = SIM.s, r = s.raft, st = SIM.stages[s.stage] || {}, g = s.gust;
    return {
      game_id: RECIPE.id, genre: RECIPE.genre, phase: s.phase, stage: s.stage + 1, stages_total: SIM.stages.length,
      stage_name: st.name, score: s.score, combo: s.combo, best_combo: s.bestCombo, time_left: Math.round(s.timeLeft * 100) / 100,
      rings_done: s.ringIdx, rings_total: st.rings, coins: s.coinsGot, coins_total: s.coinsTotal, total_coins: s.totalCoins,
      gust: { state: g.st, kind: g.kind, side: g.side }, trim: s.trim, boost_cd: r.boostCd, hook_cd: s.hookCd,
      ai: { enabled: ui.ai, role: ui.role, acting: ui.acting },
      p1: { x: r.x, y: r.y, z: r.z, yaw: r.yaw, speed: r.speed },
      p2: { x: r.x, y: r.y, z: r.z, trim: s.trim, hook_cd: s.hookCd },
      won: s.phase === 'won', lost: s.phase === 'lost'
    };
  } catch (e) {
    return { game_id: RECIPE.id, genre: RECIPE.genre, phase: 'booting', score: 0, stage: 1, ai: { enabled: ui.ai } };
  }
}

window.__WISHSMITH_PASSPORT__ = Object.assign(window.__WISHSMITH_PASSPORT__ || {}, {
  schema: 'wishsmith.passport_runtime/1',
  game_id: RECIPE.id,
  genre: RECIPE.genre,
  getState: function () { return snapshot(); },
  sendKey: function (code, holdMs) {
    try {
      const c = String(code);
      keys[c] = true;
      noteKey(c);
      handleKeyEdge(c);
      setTimeout(function () { keys[c] = false; }, typeof holdMs === 'number' ? holdMs : 120);
    } catch (e) {}
  }
});

function noteKey(c) {
  if (c === 'KeyW' || c === 'KeyA' || c === 'KeyS' || c === 'KeyD' || c === 'Space') { ui.lastP1 = ui.tReal; ui.everP1 = true; }
  if (c === 'ArrowUp' || c === 'ArrowDown' || c === 'ArrowLeft' || c === 'ArrowRight' || c === 'Enter') { ui.lastP2 = ui.tReal; ui.everP2 = true; }
}

SIM = createSim(P);

// ==SIM-BEGIN==
// Pure game rules (no rendering). Mirrors the Godot port line for line.
function createSim(P) {
  var TAU = Math.PI * 2;
  var R = P.raft, RG = P.ring, CN = P.coin, HK = P.hook, SL = P.sail, GU = P.gust, WM = P.windmill;
  var stages = P.stages;
  var s = {
    events: [], t: 0, stage: 0, phase: 'intro', phaseT: 0, score: 0, stageStartScore: 0, bestCombo: 0,
    combo: 0, sinceRing: 0, ringIdx: 0, prevD: 0, hasPrevD: false, timeLeft: 0, trim: 0, hookCd: 0,
    coinsGot: 0, coinsTotal: 0, prevBoost: false, prevHook: false, stageBonus: 0, totalCoins: 0,
    raft: { x: 0, y: P.hoverY, z: 0, yaw: 0, speed: 0, dx: 0, dz: 0, boostT: 0, boostCd: 0, bumpCd: 0 },
    gust: { st: 'idle', kind: 'jet', side: 1, t: 0, timer: 0, gi: 0, caughtT: 0, trimMax: 0, caught: false }
  };
  var course = { rings: [], coins: [], mills: [] };

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function wrap(a) { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; }
  function ev(type, o) { var e = o || {}; e.type = type; s.events.push(e); if (s.events.length > 64) s.events.shift(); }

  function buildCourse(si) {
    var st = stages[si], rings = [], coins = [], mills = [], k, j, a, b;
    for (k = 0; k <= st.rings; k++) {
      rings.push({ x: st.amp * Math.sin(k * st.freq + st.phase), y: P.hoverY, z: -(k + 1) * st.spacing, gate: k === st.rings, nx: 0, nz: -1 });
    }
    for (k = 0; k <= st.rings; k++) {
      a = k === 0 ? { x: 0, z: 0 } : rings[k - 1];
      b = k === st.rings ? rings[k] : rings[k + 1];
      var ddx = b.x - a.x, ddz = b.z - a.z, ll = Math.sqrt(ddx * ddx + ddz * ddz);
      if (ll < 0.001) ll = 1;
      rings[k].nx = ddx / ll; rings[k].nz = ddz / ll;
    }
    for (k = 0; k <= st.rings; k++) {
      var pa = k === 0 ? { x: 0, z: 0 } : rings[k - 1], pb = rings[k];
      var sx = pb.x - pa.x, sz = pb.z - pa.z, sl = Math.sqrt(sx * sx + sz * sz);
      if (sl < 0.001) sl = 1;
      var tx = -sz / sl, tz = sx / sl;
      for (j = 0; j < st.coinsPerSeg; j++) {
        var tt = (j + 1) / (st.coinsPerSeg + 1);
        var side = ((j + k) % 2 === 0) ? 1 : -1;
        var off = CN.offset * (j % 2 === 0 ? 0.85 : 1.1) * side;
        coins.push({ x: pa.x + sx * tt + tx * off, y: P.hoverY + ((j % 3) - 1) * 1.5, z: pa.z + sz * tt + tz * off, got: false, reel: false });
      }
    }
    for (j = 0; j < st.windmills.length; j++) {
      k = st.windmills[j];
      var qa = k === 0 ? { x: 0, z: 0 } : rings[k - 1], qb = rings[k];
      var ux = qb.x - qa.x, uz = qb.z - qa.z, ul = Math.sqrt(ux * ux + uz * uz);
      if (ul < 0.001) ul = 1;
      var woff = ((k % 2 === 0) ? 1 : -1) * st.wmOff;
      mills.push({ x: qa.x + ux * 0.5 + (-uz / ul) * woff, z: qa.z + uz * 0.5 + (ux / ul) * woff, seg: k });
    }
    return { rings: rings, coins: coins, mills: mills };
  }

  function ringD(idx) {
    var rg = course.rings[Math.min(idx, course.rings.length - 1)];
    return (s.raft.x - rg.x) * rg.nx + (s.raft.z - rg.z) * rg.nz;
  }

  function startStage(i, retry) {
    var st = stages[i], r = s.raft;
    s.stage = i;
    course = buildCourse(i);
    if (retry) s.score = s.stageStartScore; else s.stageStartScore = s.score;
    r.x = 0; r.z = 0; r.y = P.hoverY; r.yaw = 0; r.speed = 0; r.dx = 0; r.dz = 0; r.boostT = 0; r.boostCd = 0; r.bumpCd = 0;
    s.timeLeft = st.time; s.combo = 0; s.sinceRing = 0; s.ringIdx = 0; s.trim = 0; s.hookCd = 0;
    s.coinsGot = 0; s.coinsTotal = course.coins.length; s.stageBonus = 0;
    s.phase = 'intro'; s.phaseT = 0;
    s.gust = { st: 'idle', kind: 'jet', side: 1, t: 0, timer: P.gustFirst, gi: 0, caughtT: 0, trimMax: 0, caught: false };
    s.prevD = ringD(0); s.hasPrevD = true;
    ev('stage', { stage: i, name: st.name, retry: !!retry });
  }

  function resetGame() {
    s.score = 0; s.stageStartScore = 0; s.bestCombo = 0; s.totalCoins = 0;
    startStage(0, false);
  }

  function glide(dt) {
    var r = s.raft;
    var dv = R.cruise - r.speed;
    r.speed += clamp(dv, -R.decel * dt, R.accel * dt);
    r.x += -Math.sin(r.yaw) * r.speed * dt;
    r.z += -Math.cos(r.yaw) * r.speed * dt;
  }

  function stepGust(dt) {
    var g = s.gust, st = stages[s.stage], r = s.raft;
    var rx = Math.cos(r.yaw), rz = -Math.sin(r.yaw);
    s.jetCaught = false;
    if (g.st === 'idle') {
      g.timer -= dt;
      if (g.timer <= 0) {
        g.st = 'warn'; g.t = 0;
        g.kind = ((g.gi + 1) % st.stormEvery === 0) ? 'storm' : 'jet';
        g.side = (((g.gi * 3 + s.stage) % 5) % 2 === 0) ? 1 : -1;
        g.gi += 1;
        ev('gustwarn', { kind: g.kind, side: g.side });
      }
    } else if (g.st === 'warn') {
      g.t += dt;
      if (g.t >= GU.telegraph) { g.st = 'active'; g.t = 0; g.caughtT = 0; g.trimMax = 0; ev('gust', { kind: g.kind, side: g.side }); }
    } else {
      g.t += dt;
      if (g.kind === 'jet') {
        g.caught = Math.abs(s.trim - g.side * 0.8) <= SL.catchTol;
        if (g.caught) { g.caughtT += dt; s.jetCaught = true; }
      } else {
        var pm = SL.stormFloor + (1 - SL.stormFloor) * Math.abs(s.trim);
        var acc = g.side * GU.stormPush * st.gustMult * pm;
        r.dx += rx * acc * dt; r.dz += rz * acc * dt;
        g.trimMax = Math.max(g.trimMax, Math.abs(s.trim));
      }
      if (g.t >= GU.duration) {
        if (g.kind === 'jet' && g.caughtT >= GU.catchNeed) { s.score += GU.jetScore; s.timeLeft += GU.jetTime; ev('catch', { pts: GU.jetScore }); }
        if (g.kind === 'storm' && g.trimMax <= SL.dodgeTol) { s.score += GU.dodgeScore; s.timeLeft += GU.dodgeTime; ev('dodge', { pts: GU.dodgeScore }); }
        g.st = 'idle'; g.timer = st.gustEvery; g.caught = false;
      }
    }
  }

  function hitRing() {
    var rg = course.rings[s.ringIdx];
    if (s.combo > 0 && s.sinceRing <= RG.comboWindow) s.combo += 1; else s.combo = 1;
    if (s.combo > s.bestCombo) s.bestCombo = s.combo;
    var mult = Math.min(RG.comboMax, 1 + RG.comboStep * (s.combo - 1));
    var pts = Math.round(RG.score * mult);
    if (rg.gate) {
      var bonus = RG.gateScore + Math.round(s.timeLeft * RG.timeScore);
      pts += bonus; s.stageBonus = bonus;
    } else {
      s.timeLeft += RG.timeBonus;
    }
    s.score += pts; s.sinceRing = 0;
    ev('ring', { x: rg.x, y: rg.y, z: rg.z, idx: s.ringIdx, combo: s.combo, pts: pts, gate: rg.gate });
    if (s.combo >= 3 && s.combo % 3 === 0) ev('combo', { combo: s.combo });
    s.ringIdx += 1;
    if (rg.gate) {
      s.phase = 'clear'; s.phaseT = 0;
      ev('clear', { bonus: s.stageBonus, stage: s.stage });
    } else {
      s.prevD = ringD(s.ringIdx); s.hasPrevD = true;
    }
  }

  function play(dt, a, b, pb, ph) {
    var r = s.raft, i, k;
    s.timeLeft -= dt; s.sinceRing += dt;
    // sail trim (P2)
    s.trim = clamp(s.trim + clamp(b.trim, -1, 1) * SL.rate * dt, -1, 1);
    if (b.center) {
      var step = Math.min(Math.abs(s.trim), SL.rate * 3 * dt);
      s.trim -= (s.trim > 0 ? 1 : -1) * step;
    }
    stepGust(dt);
    // pilot (P1)
    r.yaw += clamp(a.yaw, -1, 1) * R.yawRate * dt;
    var target = a.thrust > 0.2 ? R.maxSpeed : (a.thrust < -0.2 ? R.brakeSpeed : R.cruise);
    if (s.jetCaught) { target = Math.max(target, R.maxSpeed) * (1 + GU.jetBoost); }
    var dv = target - r.speed;
    r.speed += clamp(dv, -R.decel * dt, (R.accel + (s.jetCaught ? GU.jetAccel : 0)) * dt);
    if (pb && r.boostCd <= 0) { r.boostT = R.boostTime; r.boostCd = R.boostCooldown; ev('boost', {}); }
    r.boostT = Math.max(0, r.boostT - dt); r.boostCd = Math.max(0, r.boostCd - dt); r.bumpCd = Math.max(0, r.bumpCd - dt);
    var eff = r.speed * (r.boostT > 0 ? R.boostMult : 1);
    r.x += (-Math.sin(r.yaw) * eff + r.dx) * dt;
    r.z += (-Math.cos(r.yaw) * eff + r.dz) * dt;
    var dec = Math.exp(-GU.driftDecay * dt);
    r.dx *= dec; r.dz *= dec;
    // rings
    var rg = course.rings[s.ringIdx];
    var px = r.x - rg.x, pz = r.z - rg.z;
    var d = px * rg.nx + pz * rg.nz;
    if (s.hasPrevD && ((s.prevD < 0 && d >= 0) || (s.prevD > 0 && d <= 0))) {
      var lat = Math.abs(-px * rg.nz + pz * rg.nx);
      if (lat <= RG.radius + R.radius * 0.4) { hitRing(); } else { s.combo = 0; ev('miss', { idx: s.ringIdx }); s.prevD = d; }
    } else {
      s.prevD = d;
    }
    // grapple hook (P2)
    s.hookCd = Math.max(0, s.hookCd - dt);
    if (ph && s.hookCd <= 0) {
      var cand = [];
      for (i = 0; i < course.coins.length; i++) {
        var c0 = course.coins[i];
        if (c0.got || c0.reel) continue;
        var dd = Math.sqrt((c0.x - r.x) * (c0.x - r.x) + (c0.z - r.z) * (c0.z - r.z));
        if (dd <= HK.range) cand.push({ i: i, d: dd });
      }
      cand.sort(function (p, q) { return p.d - q.d; });
      var n = Math.min(HK.maxPull, cand.length);
      for (k = 0; k < n; k++) course.coins[cand[k].i].reel = true;
      s.hookCd = n > 0 ? HK.cooldown : HK.whiffCooldown;
      ev('hook', { n: n });
      if (n >= 3) { s.score += HK.multiBonus; ev('multihook', { pts: HK.multiBonus }); }
    }
    // coins
    for (i = 0; i < course.coins.length; i++) {
      var c = course.coins[i];
      if (c.got) continue;
      var ex = r.x - c.x, ey = r.y - c.y, ez = r.z - c.z;
      var dist = Math.sqrt(ex * ex + ey * ey + ez * ez);
      if (c.reel && dist > 0.001) {
        var mv = Math.min(dist, HK.reelSpeed * dt);
        c.x += ex / dist * mv; c.y += ey / dist * mv; c.z += ez / dist * mv;
      }
      if (dist < CN.radius + R.radius) {
        c.got = true; s.coinsGot += 1; s.totalCoins += 1; s.score += CN.score; s.timeLeft += CN.time;
        ev('coin', { x: c.x, y: c.y, z: c.z, reel: c.reel });
      }
    }
    // windmills
    for (i = 0; i < course.mills.length; i++) {
      var m = course.mills[i];
      var wx = r.x - m.x, wz = r.z - m.z, wd = Math.sqrt(wx * wx + wz * wz);
      if (wd < WM.radius + R.radius && r.bumpCd <= 0) {
        if (wd < 0.001) { wx = 1; wz = 0; wd = 1; }
        var ax = wx / wd, az = wz / wd;
        r.dx = ax * WM.bounce; r.dz = az * WM.bounce; r.speed *= 0.4;
        r.x = m.x + ax * (WM.radius + R.radius + 0.1); r.z = m.z + az * (WM.radius + R.radius + 0.1);
        s.timeLeft -= WM.penaltyTime; s.combo = 0; r.bumpCd = WM.cooldown;
        ev('bump', { x: m.x, z: m.z, idx: i });
      }
    }
    if (s.phase === 'play' && s.timeLeft <= 0) {
      s.timeLeft = 0; s.phase = 'lost'; s.phaseT = 0; ev('lose', {});
    }
  }

  function step(dt, a, b) {
    s.t += dt; s.phaseT += dt;
    var pb = !!a.boost && !s.prevBoost; s.prevBoost = !!a.boost;
    var ph = !!b.hook && !s.prevHook; s.prevHook = !!b.hook;
    if (s.phase === 'intro') {
      s.trim = clamp(s.trim + clamp(b.trim, -1, 1) * SL.rate * dt, -1, 1);
      if (s.phaseT >= P.introTime) { s.phase = 'play'; s.phaseT = 0; ev('go', {}); }
    } else if (s.phase === 'play') {
      play(dt, a, b, pb, ph);
    } else if (s.phase === 'clear') {
      glide(dt);
      if (s.phaseT >= P.clearTime) {
        if (s.stage + 1 < stages.length) startStage(s.stage + 1, false);
        else { s.phase = 'won'; s.phaseT = 0; ev('win', {}); }
      }
    } else {
      glide(dt);
      if (s.phaseT > 0.8 && (pb || ph)) {
        if (s.phase === 'lost') startStage(s.stage, true); else resetGame();
      }
    }
  }

  // ---- AI buddy (same inputs a human would give) ----
  function aiPilot() {
    var r = s.raft, rg = course.rings[Math.min(s.ringIdx, course.rings.length - 1)], i;
    var dist = Math.sqrt((rg.x - r.x) * (rg.x - r.x) + (rg.z - r.z) * (rg.z - r.z));
    var fly = dist / Math.max(r.speed, 8);
    var tx = rg.x - r.dx * fly * 0.4, tz = rg.z - r.dz * fly * 0.4;
    var want = Math.atan2(-(tx - r.x), -(tz - r.z));
    var err = wrap(want - r.yaw);
    var yawIn = clamp(err * 3, -1, 1);
    var fx = -Math.sin(r.yaw), fz = -Math.cos(r.yaw), rx = Math.cos(r.yaw), rz = -Math.sin(r.yaw);
    var avoid = 0, near = false;
    for (i = 0; i < course.mills.length; i++) {
      var m = course.mills[i];
      var wx = m.x - r.x, wz = m.z - r.z;
      var ahead = wx * fx + wz * fz, lat = wx * rx + wz * rz;
      if (ahead > -2 && ahead < 20 && Math.abs(lat) < WM.radius + R.radius + 3) {
        avoid = lat >= 0 ? 1 : -1; near = true;
      }
    }
    if (near) yawIn = avoid;
    var thrust = Math.abs(err) > 1.3 ? 0 : 1;
    var boost = !near && Math.abs(err) < 0.15 && dist > 34 && r.boostCd <= 0 && s.phase === 'play';
    return { yaw: yawIn, thrust: thrust, boost: boost };
  }

  function aiCrew() {
    var g = s.gust, r = s.raft, i, tv = 0;
    if (g.st === 'active' || (g.st === 'warn' && g.t >= P.ai.reactDelay)) {
      tv = g.kind === 'jet' ? g.side * 0.8 : 0;
    }
    var diff = tv - s.trim;
    var tr = Math.abs(diff) < 0.06 ? 0 : clamp(diff * 4, -1, 1);
    var hook = false;
    if (s.hookCd <= 0 && s.phase === 'play') {
      for (i = 0; i < course.coins.length; i++) {
        var c = course.coins[i];
        if (c.got || c.reel) continue;
        var dd = Math.sqrt((c.x - r.x) * (c.x - r.x) + (c.z - r.z) * (c.z - r.z));
        if (dd <= HK.range * 0.85) { hook = true; break; }
      }
    }
    return { trim: tr, center: false, hook: hook };
  }

  resetGame();
  return {
    s: s, step: step, reset: resetGame, aiPilot: aiPilot, aiCrew: aiCrew, stages: stages,
    getCourse: function () { return course; }, retryStage: function () { startStage(s.stage, true); },
    take: function () { return s.events.splice(0, s.events.length); }
  };
}
// ==SIM-END==

// ---------------------------------------------------------------- audio
let actx = null;
let lastVoice = -10;
function ensureAudio() {
  try {
    if (!actx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) actx = new AC(); }
    if (actx && actx.state === 'suspended') actx.resume();
  } catch (e) {}
}
function voice(id) {
  try { const a = new Audio('./voices/opus/' + id + '.ogg'); a.volume = 0.8; a.play().catch(() => {}); } catch (e) {}
}
function say(id) {
  if (ui.tReal - lastVoice < 3.0) return;
  lastVoice = ui.tReal;
  voice(id);
}
function tone(f0, f1, dur, type, vol) {
  try {
    if (!actx) return;
    const t = actx.currentTime, o = actx.createOscillator(), g = actx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(vol || 0.12, t);
    g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    o.connect(g); g.connect(actx.destination);
    o.start(t); o.stop(t + dur + 0.02);
  } catch (e) {}
}
function sfx(kind) {
  if (kind === 'ring') { tone(520, 1040, 0.18, 'triangle', 0.14); tone(780, 1560, 0.22, 'sine', 0.08); }
  else if (kind === 'coin') tone(880, 1320, 0.12, 'square', 0.07);
  else if (kind === 'boost') tone(160, 520, 0.4, 'sawtooth', 0.09);
  else if (kind === 'hook') tone(300, 700, 0.16, 'square', 0.08);
  else if (kind === 'bump') tone(180, 60, 0.3, 'sawtooth', 0.16);
  else if (kind === 'gust') tone(120, 340, 0.6, 'sawtooth', 0.05);
  else if (kind === 'catch') { tone(660, 990, 0.2, 'triangle', 0.12); tone(990, 1480, 0.3, 'triangle', 0.1); }
  else if (kind === 'win') { tone(523, 1046, 0.5, 'triangle', 0.14); tone(784, 1568, 0.6, 'sine', 0.1); }
  else if (kind === 'lose') tone(300, 80, 0.7, 'sawtooth', 0.12);
  else if (kind === 'miss') tone(240, 150, 0.2, 'square', 0.06);
}

// ---------------------------------------------------------------- renderer / scene
const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(1280, 720, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12; renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const skyCol = new THREE.Color(TH.sky), groundCol = new THREE.Color(TH.ground), accentCol = new THREE.Color(TH.accent);
const horizonCol = skyCol.clone().lerp(new THREE.Color('#ffffff'), 0.62);
const scene = new THREE.Scene();
scene.background = horizonCol.clone();
scene.fog = new THREE.Fog(horizonCol.getHex(), 90, 520);

const camera = new THREE.PerspectiveCamera(62, 1280 / 720, 0.5, 2400);
const camPos = new THREE.Vector3(0, 24, 16), camLook = new THREE.Vector3(0, 16, -10);
let camShake = 0;

const key = new THREE.DirectionalLight(0xffe2b0, 2.6);
key.position.set(-40, 90, 50);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = -60; key.shadow.camera.right = 60; key.shadow.camera.top = 60; key.shadow.camera.bottom = -60;
key.shadow.camera.near = 10; key.shadow.camera.far = 260;
key.shadow.bias = -0.0006;
scene.add(key); scene.add(key.target);
scene.add(new THREE.HemisphereLight(0xa8d8ff, 0x3a6b3c, 1.15));
const rim = new THREE.DirectionalLight(0xffb070, 1.3);
rim.position.set(60, 40, -80);
scene.add(rim);

// sky dome
(function () {
  const geo = new THREE.SphereGeometry(1500, 24, 16);
  const pos = geo.attributes.position, col = [];
  const top = skyCol.clone().multiplyScalar(0.62), tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const h = Math.max(0, pos.getY(i) / 1500);
    tmp.copy(horizonCol).lerp(top, Math.pow(h, 0.6));
    col.push(tmp.r, tmp.g, tmp.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, depthWrite: false, fog: false }));
  mesh.renderOrder = -10;
  scene.add(mesh);
  scene.userData.dome = mesh;
})();

// meadow far below (patchwork texture)
(function () {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
  const c = cv.getContext('2d');
  c.fillStyle = TH.ground; c.fillRect(0, 0, 256, 256);
  let seed = 7;
  const rnd = function () { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 34; i++) {
    const l = 30 + rnd() * 24, h = 100 + rnd() * 40;
    c.fillStyle = 'hsl(' + h.toFixed(0) + ',55%,' + l.toFixed(0) + '%)';
    c.fillRect(rnd() * 256, rnd() * 256, 30 + rnd() * 70, 30 + rnd() * 70);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(26, 26); tex.colorSpace = THREE.SRGBColorSpace;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshStandardMaterial({ map: tex, roughness: 1, metalness: 0 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
})();

// cloud puffs between the meadow and the course
const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xbfd8f0, emissiveIntensity: 0.55, roughness: 1, transparent: true, opacity: 0.92 });
(function () {
  let seed = 11;
  const rnd = function () { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
  const geo = new THREE.IcosahedronGeometry(1, 1);
  for (let i = 0; i < 70; i++) {
    const g = new THREE.Group();
    const n = 3 + Math.floor(rnd() * 3);
    for (let j = 0; j < n; j++) {
      const m = new THREE.Mesh(geo, cloudMat);
      const sc = 5 + rnd() * 8;
      m.scale.set(sc * 1.4, sc * 0.7, sc);
      m.position.set((j - n / 2) * 7 + rnd() * 3, rnd() * 2, rnd() * 5);
      g.add(m);
    }
    g.position.set((rnd() - 0.5) * 520, 3 + rnd() * 3, 120 - rnd() * 900);
    scene.add(g);
  }
})();

// ---------------------------------------------------------------- GLB loading (async, never throws)
const BBOX = {
  vehicle_airship_cozy: [3.61, 2.4, 2.149], prop_hot_air_balloon: [5.912, 3.6, 3.489], anim_golf_windmill_spin: [2.987, 2.915, 2.981],
  plat_floating_island: [1.424, 1.6, 1.527], plat_star_coin: [0.8, 0.8, 0.539], anim_hero_adventurer: [1.546, 2.016, 0.773],
  anim_hero_racer: [1.548, 3.921, 1.261], party_balloon_arch: [2.497, 2.5, 1.824]
};
const assetState = {};
const assetWaiters = {};
const loader = new GLTFLoader();
const mixers = [];
let stageMixers = [];

function loadAsset(id) {
  assetState[id] = 'pending';
  try {
    loader.load('./assets/' + id + '.glb', function (gltf) {
      try {
        assetState[id] = { scene: gltf.scene, clips: gltf.animations || [] };
        const w = assetWaiters[id] || [];
        assetWaiters[id] = [];
        w.forEach(function (cb) { try { cb(assetState[id]); } catch (e) {} });
      } catch (e) { assetState[id] = 'failed'; }
    }, undefined, function () { assetState[id] = 'failed'; assetWaiters[id] = []; });
  } catch (e) { assetState[id] = 'failed'; }
}
function onAsset(id, cb) {
  const st = assetState[id];
  if (st === 'failed') return;
  if (st && st !== 'pending') { try { cb(st); } catch (e) {} return; }
  (assetWaiters[id] = assetWaiters[id] || []).push(cb);
  if (!st) loadAsset(id);
}
function findClip(clips, want) {
  const w = String(want).toLowerCase();
  for (let i = 0; i < clips.length; i++) if (String(clips[i].name).toLowerCase() === w) return clips[i];
  for (let i = 0; i < clips.length; i++) if (String(clips[i].name).toLowerCase().indexOf(w) >= 0) return clips[i];
  return null;
}
function playClip(info, want) {
  if (!info || !info.mixer || info.cur === want) return;
  const clip = findClip(info.clips, want);
  if (!clip) return;
  const next = info.mixer.clipAction(clip);
  next.reset().play();
  if (info.curAction) info.curAction.crossFadeTo(next, 0.2, false);
  info.curAction = next; info.cur = want;
}
// Spawn an object that renders instantly with a fallback mesh and swaps to the GLB when ready.
function spawn(id, o) {
  const g = new THREE.Group();
  const fb = o.fallback ? o.fallback() : null;
  if (fb) g.add(fb);
  const info = { group: g, mixer: null, clips: [], cur: '', curAction: null, model: null };
  onAsset(id, function (asset) {
    const m = SkeletonUtils.clone(asset.scene);
    const fix = new THREE.Group();
    fix.rotation.z = o.rotZ || 0;
    fix.add(m);
    fix.updateMatrixWorld(true);
    // fit: measured size first, cheatsheet bbox as the fallback
    const bb = BBOX[id], sz0 = new THREE.Box3().setFromObject(fix).getSize(new THREE.Vector3());
    let maxDim = Math.max(sz0.x, sz0.y, sz0.z);
    if (!isFinite(maxDim) || maxDim < 0.05) maxDim = Math.max(bb[0], bb[1], bb[2]);
    m.scale.setScalar((o.size / maxDim) * (o.mul || 1));
    fix.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(fix);
    const c = box.getCenter(new THREE.Vector3());
    // ground: box.min.y sits on the group origin (or box center when o.center)
    fix.position.set(-c.x, -(o.center ? c.y : box.min.y), -c.z);
    const holder = new THREE.Group();
    holder.rotation.y = o.rotY || 0;
    holder.add(fix);
    holder.traverse(function (n) { if (n.isMesh) { n.castShadow = !!o.shadow; n.receiveShadow = false; if (n.isSkinnedMesh) n.frustumCulled = false; } });
    if (fb) g.remove(fb);
    g.add(holder);
    info.model = holder;
    if (asset.clips.length) {
      info.clips = asset.clips;
      info.mixer = new THREE.AnimationMixer(m);
      (o.stage ? stageMixers : mixers).push(info.mixer);
      playClip(info, o.clip || 'idle');
    }
    if (o.onReady) o.onReady(info);
  });
  g.userData.info = info;
  return g;
}
function mat(color, rough) { return new THREE.MeshStandardMaterial({ color: color, roughness: rough === undefined ? 0.7 : rough, metalness: 0.05 }); }

// ---------------------------------------------------------------- VFX (additive starburst + shockwave ring, pooled)
const fxStars = [], fxRings = [];
const starTex = (function () {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const c = cv.getContext('2d');
  const gr = c.createRadialGradient(64, 64, 2, 64, 64, 62);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = gr; c.fillRect(0, 0, 128, 128);
  c.translate(64, 64);
  c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 3;
  for (let i = 0; i < 8; i++) { c.rotate(Math.PI / 4); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -(i % 2 ? 40 : 62)); c.stroke(); }
  return new THREE.CanvasTexture(cv);
})();
const ringGeo = new THREE.RingGeometry(0.82, 1, 40);
for (let i = 0; i < 20; i++) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, fog: false }));
  sp.visible = false; sp.userData.life = 0; scene.add(sp); fxStars.push(sp);
  const rm = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, side: THREE.DoubleSide, fog: false }));
  rm.visible = false; rm.userData.life = 0; scene.add(rm); fxRings.push(rm);
}
let fxIdx = 0;
function burst(x, y, z, color, size, face) {
  const i = fxIdx++ % fxStars.length;
  const sp = fxStars[i], rm = fxRings[i];
  sp.position.set(x, y, z); sp.material.color.set(color); sp.visible = true; sp.userData.life = 0.55; sp.userData.size = size;
  rm.position.set(x, y, z); rm.material.color.set(color); rm.visible = true; rm.userData.life = 0.7; rm.userData.size = size;
  rm.quaternion.copy(camera.quaternion);
  if (face) rm.rotation.y = face;
}
function updateFx(dt) {
  for (let i = 0; i < fxStars.length; i++) {
    const sp = fxStars[i], rm = fxRings[i];
    if (sp.visible) {
      sp.userData.life -= dt;
      const k = Math.max(0, sp.userData.life / 0.55);
      sp.scale.setScalar(sp.userData.size * (1.6 - k * 0.8)); sp.material.opacity = k;
      if (sp.userData.life <= 0) { sp.visible = false; sp.material.opacity = 0; }
    }
    if (rm.visible) {
      rm.userData.life -= dt;
      const k = Math.max(0, rm.userData.life / 0.7);
      rm.scale.setScalar(rm.userData.size * (0.4 + (1 - k) * 2.4)); rm.material.opacity = k * 0.8;
      if (rm.userData.life <= 0) { rm.visible = false; rm.material.opacity = 0; }
    }
  }
}
function disposeFx() {
  fxStars.forEach(function (s) { scene.remove(s); s.material.dispose(); });
  fxRings.forEach(function (r) { scene.remove(r); r.material.dispose(); });
  fxStars.length = 0; fxRings.length = 0;
  ringGeo.dispose(); starTex.dispose();
}
window.addEventListener('pagehide', disposeFx);

// ---------------------------------------------------------------- the raft
const raftG = new THREE.Group();
const raftVis = new THREE.Group();
raftG.add(raftVis);
scene.add(raftG);
const props = [];
let sailPivot = null;
(function buildRaftFallback() {
  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.8, 4.6), mat(0x8a5a2b, 0.8));
  hull.castShadow = true;
  const bal = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), mat(accentCol.getHex(), 0.5));
  bal.scale.set(1.7, 1.2, 2.6); bal.position.y = 2.4; bal.castShadow = true;
  const fb = new THREE.Group(); fb.add(hull); fb.add(bal);
  [-1, 1].forEach(function (sx) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.15, 0.3), mat(0x555555, 0.5));
    arm.position.set(sx * 1.4, 0.2, 0.2); fb.add(arm);
    const pr = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.06, 16), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 }));
    pr.rotation.x = Math.PI / 2; pr.position.set(sx * 2.0, 0.2, 0.2); fb.add(pr); props.push(pr);
  });
  raftVis.add(spawn('vehicle_airship_cozy', { size: 7, center: true, rotY: Math.PI / 2, shadow: true, clip: 'fly', fallback: function () { return fb; } }));
  // sail on a mast (P2 trims it)
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.4, 8), mat(0x5a3a1a, 0.9));
  mast.position.set(0, 2.4, 0.4);
  raftVis.add(mast);
  sailPivot = new THREE.Group(); sailPivot.position.set(0, 2.5, 0.4);
  const sail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.8, 1.8), new THREE.MeshStandardMaterial({ color: 0xffe9a8, roughness: 0.6, side: THREE.DoubleSide }));
  sail.position.set(0, 0, 0.9); sail.castShadow = true;
  sailPivot.add(sail); raftVis.add(sailPivot);
})();
const riderP1 = spawn('anim_hero_adventurer', { size: 1.7, shadow: true, clip: 'idle', rotY: 0, fallback: function () {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 0.7, 4, 8), mat(0x3b82f6)); m.position.y = 0.7; return m; } });
riderP1.position.set(0, 0.5, -1.0);
raftVis.add(riderP1);
const riderP2 = spawn('anim_hero_racer', { size: 1.7, shadow: true, clip: 'idle', rotY: Math.PI, fallback: function () {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 0.7, 4, 8), mat(0xef4444)); m.position.y = 0.7; return m; } });
riderP2.position.set(0, 0.5, 1.3);
raftVis.add(riderP2);
let hookGeo = new THREE.BufferGeometry();
hookGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6 * 3 * 2), 3));
const hookLines = new THREE.LineSegments(hookGeo, new THREE.LineBasicMaterial({ color: 0xfff1a8, transparent: true, opacity: 0.9, fog: false }));
hookLines.frustumCulled = false;
scene.add(hookLines);

// ---------------------------------------------------------------- scenery: hot air balloons
const balloons = [];
(function () {
  for (let i = 0; i < 9; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const g = spawn('prop_hot_air_balloon', { size: 15, mul: 1 + (i % 3) * 0.25, rotZ: Math.PI / 2, shadow: true, fallback: function () {
      const f = new THREE.Group();
      const b = new THREE.Mesh(new THREE.SphereGeometry(5, 16, 12), mat(i % 2 ? 0xef4444 : 0xfacc15)); b.position.y = 8; f.add(b);
      const k = new THREE.Mesh(new THREE.BoxGeometry(2, 1.4, 2), mat(0x8a5a2b)); k.position.y = 1; f.add(k); return f; } });
    g.position.set(side * (70 + (i * 13) % 60), 26 + (i % 4) * 9, -40 - i * 62);
    g.userData.base = g.position.clone(); g.userData.ph = i * 1.3;
    scene.add(g); balloons.push(g);
  }
})();

// ---------------------------------------------------------------- wind streaks
const NSTREAK = 150;
const streakPos = new Float32Array(NSTREAK * 6);
const streakSeed = [];
const streakGeo = new THREE.BufferGeometry();
streakGeo.setAttribute('position', new THREE.BufferAttribute(streakPos, 3));
const streakMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, fog: false });
const streaks = new THREE.LineSegments(streakGeo, streakMat);
streaks.frustumCulled = false;
scene.add(streaks);
for (let i = 0; i < NSTREAK; i++) streakSeed.push({ x: (Math.random() - 0.5) * 110, y: P.hoverY + (Math.random() - 0.5) * 30, z: -(Math.random() * 110) });
function updateStreaks(dt) {
  const s = SIM.s, r = s.raft, g = s.gust;
  const spd = Math.max(8, r.speed * (r.boostT > 0 ? P.raft.boostMult : 1));
  const fx = -Math.sin(r.yaw), fz = -Math.cos(r.yaw);
  let wx = 0, wz = 0;
  if (g.st === 'active') { wx = Math.cos(r.yaw) * g.side * (g.kind === 'storm' ? 26 : 8); wz = -Math.sin(r.yaw) * g.side * (g.kind === 'storm' ? 26 : 8); }
  streakMat.color.set(g.st === 'active' ? (g.kind === 'jet' ? 0x9be8ff : 0xc4a6ff) : 0xffffff);
  streakMat.opacity = g.st === 'active' ? 0.75 : 0.42;
  const len = 1.2 + spd * 0.16;
  for (let i = 0; i < NSTREAK; i++) {
    const q = streakSeed[i];
    q.x += wx * dt; q.z += wz * dt;
    let dx = q.x - r.x, dz = q.z - r.z;
    if (Math.abs(dx) > 70 || Math.abs(dz) > 70 || q.rx === undefined) {
      const a = (Math.random() - 0.5) * 2.2, d = 20 + Math.random() * 55;
      q.x = r.x + fx * d * Math.cos(a) - fz * d * Math.sin(a);
      q.z = r.z + fz * d * Math.cos(a) + fx * d * Math.sin(a);
      q.y = r.y + (Math.random() - 0.5) * 28; q.rx = 1;
    }
    const o = i * 6;
    streakPos[o] = q.x; streakPos[o + 1] = q.y; streakPos[o + 2] = q.z;
    streakPos[o + 3] = q.x - fx * len + wx * 0.05; streakPos[o + 4] = q.y; streakPos[o + 5] = q.z - fz * len + wz * 0.05;
  }
  streakGeo.attributes.position.needsUpdate = true;
}

// ---------------------------------------------------------------- per-stage course visuals
const stageGroup = new THREE.Group();
scene.add(stageGroup);
let ringVis = [], coinVis = [], millVis = [];
const torusGeo = new THREE.TorusGeometry(P.ring.radius, 0.5, 10, 44);
const glowGeo = new THREE.TorusGeometry(P.ring.radius, 1.3, 8, 44);
const discGeo = new THREE.CircleGeometry(P.ring.radius, 32);
function makeCoinFallback() {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.2, 16), mat(0xfacc15, 0.3));
  m.rotation.x = Math.PI / 2; const g = new THREE.Group(); g.add(m); return g;
}
function clearStageVisuals() {
  while (stageGroup.children.length) {
    const c = stageGroup.children[0];
    stageGroup.remove(c);
    c.traverse(function (n) { if (n.userData && n.userData.ownMat && n.material) n.material.dispose(); });
  }
  ringVis = []; coinVis = []; millVis = [];
  stageMixers = [];
}
function islandUnder(x, z, topY, size) {
  const g = spawn('plat_floating_island', { size: size, shadow: true, fallback: function () {
    const m = new THREE.Mesh(new THREE.ConeGeometry(size * 0.5, size * 0.6, 8), mat(0x7a6a55)); m.rotation.x = Math.PI; m.position.y = size * 0.3;
    const t = new THREE.Mesh(new THREE.CylinderGeometry(size * 0.5, size * 0.5, 0.5, 12), mat(groundCol.getHex())); t.position.y = size * 0.6;
    const f = new THREE.Group(); f.add(m); f.add(t); return f; } });
  g.position.set(x, topY - size * 1.0, z);
  return g;
}
function buildStageVisuals() {
  clearStageVisuals();
  const c = SIM.getCourse();
  c.rings.forEach(function (rg, i) {
    const g = new THREE.Group();
    g.position.set(rg.x, rg.y, rg.z);
    g.rotation.y = Math.atan2(rg.nx, rg.nz);
    const m = new THREE.MeshBasicMaterial({ color: 0x66e0ff, transparent: true, opacity: 0.8, fog: false });
    const torus = new THREE.Mesh(torusGeo, m); torus.userData.ownMat = true;
    const gm = new THREE.MeshBasicMaterial({ color: 0x66e0ff, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const glow = new THREE.Mesh(glowGeo, gm); glow.userData.ownMat = true;
    const dm = new THREE.MeshBasicMaterial({ color: 0x66e0ff, transparent: true, opacity: 0.06, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const disc = new THREE.Mesh(discGeo, dm); disc.userData.ownMat = true;
    g.add(torus); g.add(glow); g.add(disc);
    stageGroup.add(g);
    ringVis.push({ g: g, m: m, gm: gm, dm: dm, fade: 1 });
    const isl = islandUnder(rg.x, rg.z, rg.y - P.ring.radius - 1.2, rg.gate ? 15 : 9);
    stageGroup.add(isl);
    if (rg.gate) {
      const arch = spawn('party_balloon_arch', { size: P.ring.radius * 2.2, shadow: true, fallback: function () {
        const f = new THREE.Group(); const t = new THREE.Mesh(new THREE.TorusGeometry(P.ring.radius * 1.05, 0.7, 8, 24, Math.PI), mat(accentCol.getHex())); t.position.y = 0; f.add(t); return f; } });
      arch.position.set(rg.x, rg.y - P.ring.radius - 1.2 + 0.1, rg.z);
      arch.rotation.y = Math.atan2(rg.nx, rg.nz);
      stageGroup.add(arch);
    }
  });
  c.coins.forEach(function (co) {
    const v = spawn('plat_star_coin', { size: 2.4, center: true, shadow: false, fallback: makeCoinFallback });
    v.position.set(co.x, co.y, co.z);
    stageGroup.add(v); coinVis.push(v);
  });
  c.mills.forEach(function (m) {
    const top = P.hoverY - 3.1;
    const isl = islandUnder(m.x, m.z, top, 10);
    stageGroup.add(isl);
    const w = spawn('anim_golf_windmill_spin', { stage: true, size: 6.2, shadow: true, clip: 'idle', fallback: function () {
      const f = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2, 5, 8), mat(0xf3f4f6)); b.position.y = 2.5; f.add(b);
      const bl = new THREE.Mesh(new THREE.BoxGeometry(6, 0.5, 0.2), mat(0xef4444)); bl.position.set(0, 4.5, 1.3); f.add(bl); f.userData.blade = bl; return f; } });
    w.position.set(m.x, top, m.z);
    stageGroup.add(w); millVis.push(w);
  });
}

// ---------------------------------------------------------------- HUD
const el = function (id) { return document.getElementById(id); };
const hudTL = el('hud-tl'), hudScore = el('score-box'), hudSub = el('sub-box'), hudHint = el('hint-box'), banner = el('banner');
const hudCache = {};
function setText(node, key, txt) { if (node && hudCache[key] !== txt) { hudCache[key] = txt; node.innerHTML = txt; } }
function sideName(sd) { return sd > 0 ? 'RIGHT' : 'LEFT'; }
function trimBar(t) {
  const pos = Math.round((t + 1) * 5), a = [];
  for (let i = 0; i < 11; i++) a.push(i === pos ? '#' : (i === 5 ? '|' : '-'));
  return '[' + a.join('') + ']';
}
function updateHud() {
  const s = SIM.s, st = SIM.stages[s.stage], r = s.raft, g = s.gust;
  const mult = Math.min(P.ring.comboMax, 1 + P.ring.comboStep * Math.max(0, s.combo - 1));
  setText(hudTL, 'tl', '<b>WIND RIDERS</b><br>Stage ' + (s.stage + 1) + '/' + SIM.stages.length + '<br>' + st.name + '<br>' +
    (s.ringIdx >= st.rings ? 'FINISH GATE!' : 'Ring ' + s.ringIdx + '/' + st.rings));
  setText(hudScore, 'score', '<b>SCORE ' + s.score + '</b><br>COMBO x' + s.combo + ' (' + mult.toFixed(2) + 'x)');
  const boost = r.boostCd <= 0 ? 'ready' : r.boostCd.toFixed(1) + 's';
  const hook = s.hookCd <= 0 ? 'ready' : s.hookCd.toFixed(1) + 's';
  const aiTxt = ui.ai ? 'AI buddy: ON (' + (ui.role === 'p1' ? 'P1 pilot' : 'P2 crew') + ')' : 'AI buddy: OFF';
  setText(hudSub, 'sub', 'TIME ' + s.timeLeft.toFixed(1) + 's &nbsp; COINS ' + s.coinsGot + '/' + s.coinsTotal + '<br>SAIL ' + trimBar(s.trim) + '<br>BOOST ' + boost + ' &nbsp; HOOK ' + hook + '<br>' + aiTxt + ' [Tab]');
  let hint = 'P1: W/S thrust, A/D yaw, Space boost &nbsp;|&nbsp; P2: Left/Right sail, Up/Down furl, Enter grapple';
  if (s.phase === 'play') {
    if (g.st === 'warn') hint = g.kind === 'jet' ? 'JETSTREAM from the ' + sideName(-g.side) + '! Trim the sail ' + sideName(g.side) + ' to catch it' : 'STORM GUST pushing ' + sideName(g.side) + '! Furl the sail to the middle';
    else if (g.st === 'active') hint = g.kind === 'jet' ? (g.caught ? 'Riding the jetstream!' : 'Trim the sail ' + sideName(g.side) + ' to catch the jet!') : 'Storm gust! Keep the sail furled';
  }
  setText(hudHint, 'hint', hint);
  let b = '';
  if (s.phase === 'intro') b = 'STAGE ' + (s.stage + 1) + ': ' + st.name + '<br><small>Get ready!</small>';
  else if (s.phase === 'clear') b = 'STAGE CLEAR!<br><small>Bonus +' + s.stageBonus + '</small>';
  else if (s.phase === 'lost') b = 'TIME UP - raft grounded!<br><small>Space / Enter: retry stage &nbsp; R: restart run</small>';
  else if (s.phase === 'won') b = 'ALL SKIES CLEARED!<br><small>Final score ' + s.score + ' - Space / Enter: fly again</small>';
  setText(banner, 'banner', b);
  banner.style.display = b ? 'block' : 'none';
}

// ---------------------------------------------------------------- input
function padAxis(v) { return Math.abs(v) < 0.18 ? 0 : v; }
function readInputs() {
  let yaw = (keys.KeyA ? 1 : 0) - (keys.KeyD ? 1 : 0), th = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0), boost = !!keys.Space;
  let trim = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0), center = !!(keys.ArrowUp || keys.ArrowDown), hook = !!keys.Enter;
  let p1 = yaw !== 0 || th !== 0 || boost, p2 = trim !== 0 || center || hook;
  try {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (let i = 0; i < 4; i++) {
      const gp = pads && pads[i];
      if (!gp) continue;
      const ax = padAxis(gp.axes[0] || 0), ay = padAxis(gp.axes[1] || 0);
      const bt = function (n) { return !!(gp.buttons[n] && gp.buttons[n].pressed); };
      const dx = (bt(15) ? 1 : 0) - (bt(14) ? 1 : 0), dy = (bt(13) ? 1 : 0) - (bt(12) ? 1 : 0);
      const sx = ax + dx, sy = ay + dy;
      if (i % 2 === 0) {
        yaw -= sx; th -= sy; if (bt(0)) boost = true;
        if (sx !== 0 || sy !== 0 || bt(0)) p1 = true;
      } else {
        trim += sx; if (Math.abs(sy) > 0.6) center = true; if (bt(0)) hook = true;
        if (sx !== 0 || Math.abs(sy) > 0.6 || bt(0)) p2 = true;
      }
    }
  } catch (e) {}
  if (p1) { ui.lastP1 = ui.tReal; ui.everP1 = true; }
  if (p2) { ui.lastP2 = ui.tReal; ui.everP2 = true; }
  return { a: { yaw: yaw, thrust: th, boost: boost }, b: { trim: trim, center: center, hook: hook } };
}
handleKeyEdge = function (code) {
  if (code === 'Tab') { ui.ai = !ui.ai; if (ui.ai) say('guide_follow'); }
  else if (code === 'KeyR') { SIM.reset(); }
};
window.addEventListener('keydown', function (e) {
  ensureAudio();
  if (e.code === 'Tab' || e.code === 'Space' || e.code.indexOf('Arrow') === 0) e.preventDefault();
  if (!keys[e.code]) handleKeyEdge(e.code);
  keys[e.code] = true; noteKey(e.code);
});
window.addEventListener('keyup', function (e) { keys[e.code] = false; });
window.addEventListener('pointerdown', ensureAudio);
window.addEventListener('blur', function () { for (const k in keys) keys[k] = false; });

// ---------------------------------------------------------------- events -> VFX / audio
function handleEvents() {
  const evs = SIM.take();
  for (let i = 0; i < evs.length; i++) {
    const e = evs[i];
    switch (e.type) {
      case 'stage': buildStageVisuals(); if (e.stage === 0 && !e.retry) say('guide_coop_join'); else say('race_go'); break;
      case 'go': sfx('boost'); break;
      case 'ring':
        burst(e.x, e.y, e.z, e.gate ? 0xfacc15 : 0x7df9ff, e.gate ? 16 : 11); sfx('ring'); camShake = 0.25;
        if (SIM.s.ringIdx === SIM.getCourse().rings.length - 1) say('race_final_lap');
        break;
      case 'combo': burst(SIM.s.raft.x, SIM.s.raft.y + 2, SIM.s.raft.z, 0xff9bf0, 14); say('guide_celebrate'); break;
      case 'miss': sfx('miss'); break;
      case 'coin': burst(e.x, e.y, e.z, 0xfde047, 5); sfx('coin'); break;
      case 'hook': sfx('hook'); if (e.n >= 3) say('guide_fetch'); break;
      case 'multihook': burst(SIM.s.raft.x, SIM.s.raft.y + 1, SIM.s.raft.z, 0xfde047, 12); break;
      case 'boost': sfx('boost'); say('race_boost'); camShake = 0.2; break;
      case 'bump': { const m = millVis[e.idx]; burst(SIM.s.raft.x, SIM.s.raft.y, SIM.s.raft.z, 0xff6b6b, 9); sfx('bump'); camShake = 0.7; say('race_bump');
        if (m) { const inf = m.userData.info; if (inf) { playClip(inf, 'activate'); setTimeout(function () { inf.cur = ''; playClip(inf, 'idle'); }, 900); } } break; }
      case 'gustwarn': sfx('gust'); break;
      case 'catch': case 'dodge': burst(SIM.s.raft.x, SIM.s.raft.y + 2.5, SIM.s.raft.z, 0x9be8ff, 12); sfx('catch'); break;
      case 'clear': sfx('win'); say('guide_celebrate'); break;
      case 'win': sfx('win'); burst(SIM.s.raft.x, SIM.s.raft.y + 2, SIM.s.raft.z, 0xfacc15, 20); voice('guide_party_win'); break;
      case 'lose': sfx('lose'); voice('race_win_ai'); break;
      default: break;
    }
  }
}

// ---------------------------------------------------------------- frame update
const tmpV = new THREE.Vector3();
function updateVisuals(dt, time) {
  const s = SIM.s, r = s.raft, c = SIM.getCourse();
  // raft
  const bob = Math.sin(time * 2.4) * 0.35;
  raftG.position.set(r.x, r.y + bob, r.z);
  raftG.rotation.y = r.yaw;
  const steer = (keys.KeyA ? 1 : 0) - (keys.KeyD ? 1 : 0);
  raftVis.rotation.z += ((-steer * 0.35 + (s.gust.st === 'active' && s.gust.kind === 'storm' ? -s.gust.side * 0.25 : 0)) - raftVis.rotation.z) * Math.min(1, dt * 5);
  raftVis.rotation.x += ((r.speed > 14 ? -0.08 : 0) - raftVis.rotation.x) * Math.min(1, dt * 3);
  if (sailPivot) sailPivot.rotation.y += (-s.trim * 1.15 - sailPivot.rotation.y) * Math.min(1, dt * 8);
  props.forEach(function (p) { p.rotation.y += dt * (14 + r.speed); });
  // riders
  playClip(riderP1.userData.info, r.boostT > 0 ? 'run' : 'idle');
  playClip(riderP2.userData.info, s.hookCd > P.hook.cooldown - 0.6 ? 'jump' : 'idle');
  // rings
  for (let i = 0; i < ringVis.length; i++) {
    const v = ringVis[i], rg = c.rings[i];
    const next = i === s.ringIdx, passed = i < s.ringIdx;
    if (passed) { v.fade = Math.max(0, v.fade - dt * 2.4); }
    v.g.visible = v.fade > 0.01;
    const pulse = 1 + (next ? Math.sin(time * 6) * 0.04 : 0);
    v.g.scale.setScalar(pulse * (passed ? 1 + (1 - v.fade) * 0.25 : 1));
    const col = rg.gate ? 0xfacc15 : (next ? 0xfff27a : 0x66e0ff);
    v.m.color.setHex(col); v.gm.color.setHex(col); v.dm.color.setHex(col);
    v.m.opacity = (next ? 1 : 0.5) * (passed ? v.fade : 1);
    v.gm.opacity = (next ? 0.3 : 0.1) * (passed ? v.fade : 1);
    v.dm.opacity = (next ? 0.12 : 0.03) * (passed ? v.fade : 1);
  }
  // coins
  for (let i = 0; i < coinVis.length; i++) {
    const co = c.coins[i], v = coinVis[i];
    v.visible = !co.got;
    if (!co.got) { v.position.set(co.x, co.y + Math.sin(time * 3 + i) * 0.3, co.z); v.rotation.y = time * 2.6 + i; }
  }
  // windmills (fallback blade spin)
  millVis.forEach(function (w) { const f = w.children[0]; if (f && f.userData && f.userData.blade) f.userData.blade.rotation.z += dt * 3; });
  // hook lines
  const hp = hookGeo.attributes.position.array;
  let n = 0;
  for (let i = 0; i < c.coins.length && n < 6; i++) {
    const co = c.coins[i];
    if (co.reel && !co.got) {
      hp[n * 6] = r.x; hp[n * 6 + 1] = r.y - 0.5; hp[n * 6 + 2] = r.z; hp[n * 6 + 3] = co.x; hp[n * 6 + 4] = co.y; hp[n * 6 + 5] = co.z; n++;
    }
  }
  hookGeo.setDrawRange(0, n * 2);
  hookGeo.attributes.position.needsUpdate = true;
  // balloons
  balloons.forEach(function (b) {
    b.position.y = b.userData.base.y + Math.sin(time * 0.5 + b.userData.ph) * 2.5;
    b.position.x = b.userData.base.x + Math.sin(time * 0.2 + b.userData.ph) * 6;
  });
  // light follows the raft so shadows stay crisp
  key.position.set(r.x - 40, 90, r.z + 50);
  key.target.position.set(r.x, 0, r.z);
  // camera
  const fx = -Math.sin(r.yaw), fz = -Math.cos(r.yaw);
  const back = 12 + r.speed * 0.08 + (r.boostT > 0 ? 3 : 0);
  tmpV.set(r.x - fx * back, r.y + 5.5 + r.speed * 0.03, r.z - fz * back);
  camPos.lerp(tmpV, 1 - Math.exp(-4.5 * dt));
  tmpV.set(r.x + fx * 14, r.y + 0.5, r.z + fz * 14);
  camLook.lerp(tmpV, 1 - Math.exp(-7 * dt));
  camShake = Math.max(0, camShake - dt * 1.6);
  camera.position.set(camPos.x + (Math.random() - 0.5) * camShake, camPos.y + (Math.random() - 0.5) * camShake, camPos.z + (Math.random() - 0.5) * camShake);
  camera.lookAt(camLook);
  const fov = 62 + Math.min(10, r.speed * 0.2) + (r.boostT > 0 ? 6 : 0);
  if (Math.abs(camera.fov - fov) > 0.05) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix(); }
  scene.userData.dome.position.set(camera.position.x, 0, camera.position.z);
}

let lastT = performance.now();
let simAcc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  try {
    const dt = Math.min(0.05, Math.max(0.0005, (now - lastT) / 1000));
    lastT = now;
    ui.tReal += dt; ui.frames++;
    const inp = readInputs();
    let a = inp.a, b = inp.b;
    ui.role = (ui.everP2 && !ui.everP1 && ui.tReal > 3) ? 'p1' : 'p2';
    ui.acting = 'none';
    if (ui.ai) {
      if (ui.aiBoth) { a = SIM.aiPilot(); b = SIM.aiCrew(); ui.acting = 'both'; }
      else if (ui.role === 'p2' && ui.tReal - ui.lastP2 > P.ai.idleP2) { b = SIM.aiCrew(); ui.acting = 'p2'; }
      else if (ui.role === 'p1' && ui.tReal - ui.lastP1 > P.ai.idleP1) { a = SIM.aiPilot(); ui.acting = 'p1'; }
    }
    simAcc += dt;
    let guard = 0;
    while (simAcc >= 1 / 60 && guard < 6) { SIM.step(1 / 60, a, b); simAcc -= 1 / 60; guard++; }
    if (guard >= 6) simAcc = 0;
    handleEvents();
    for (let i = 0; i < mixers.length; i++) mixers[i].update(dt);
    for (let i = 0; i < stageMixers.length; i++) stageMixers[i].update(dt);
    updateVisuals(dt, ui.tReal);
    updateStreaks(dt);
    updateFx(dt);
    updateHud();
    renderer.render(scene, camera);
  } catch (err) {
    (window.__cgcErrs = window.__cgcErrs || []).push(String(err && err.stack || err).slice(0, 400));
  }
}
buildStageVisuals();
requestAnimationFrame(frame);
`;

const GD_MAIN = String.raw`# MIT License - Wishsmith
# Sky-Raft Wind Riders (cloud_glider_coop) - generated Godot build. Same rules and numbers as the web build.
extends Node3D

const RECIPE_JSON: String = '__RECIPE_JSON__'
const BBOX: Dictionary = {
	"vehicle_airship_cozy": Vector3(3.61, 2.4, 2.149),
	"prop_hot_air_balloon": Vector3(5.912, 3.6, 3.489),
	"anim_golf_windmill_spin": Vector3(2.987, 2.915, 2.981),
	"plat_floating_island": Vector3(1.424, 1.6, 1.527),
	"plat_star_coin": Vector3(0.8, 0.8, 0.539),
	"anim_hero_adventurer": Vector3(1.546, 2.016, 0.773),
	"anim_hero_racer": Vector3(1.548, 3.921, 1.261),
	"party_balloon_arch": Vector3(2.497, 2.5, 1.824)
}

var P: Dictionary = {}
var TH: Dictionary = {}
var stages: Array = []
var sky_col: Color = Color("#0ea5e9")
var ground_col: Color = Color("#15803d")
var accent_col: Color = Color("#facc15")

# cached params
var hover: float = 16.0
var intro_t: float = 1.4
var clear_t: float = 3.4
var gust_first: float = 4.5
var r_max: float = 24.0
var r_cruise: float = 7.0
var r_brake: float = 3.0
var r_accel: float = 16.0
var r_decel: float = 14.0
var r_yaw: float = 2.0
var r_bmult: float = 1.7
var r_btime: float = 0.7
var r_bcd: float = 3.2
var r_rad: float = 1.8
var rg_rad: float = 6.4
var rg_score: float = 100.0
var rg_tb: float = 1.0
var rg_cw: float = 7.0
var rg_cstep: float = 0.25
var rg_cmax: float = 3.0
var rg_gate: float = 300.0
var rg_ts: float = 10.0
var cn_score: float = 25.0
var cn_rad: float = 1.6
var cn_off: float = 7.5
var cn_time: float = 0.25
var hk_range: float = 14.0
var hk_cd: float = 1.6
var hk_wcd: float = 0.45
var hk_reel: float = 44.0
var hk_maxp: int = 5
var hk_multi: float = 50.0
var sl_rate: float = 1.8
var sl_catch: float = 0.45
var sl_floor: float = 0.22
var sl_dodge: float = 0.3
var gu_tel: float = 1.8
var gu_dur: float = 2.4
var gu_jetb: float = 0.4
var gu_jeta: float = 10.0
var gu_jets: float = 60.0
var gu_jett: float = 1.5
var gu_need: float = 1.0
var gu_push: float = 30.0
var gu_decay: float = 2.2
var gu_dods: float = 40.0
var gu_dodt: float = 1.0
var wm_rad: float = 2.6
var wm_pen: float = 1.5
var wm_bounce: float = 9.0
var wm_cd: float = 1.0
var ai_idle2: float = 1.8
var ai_idle1: float = 4.0
var ai_delay: float = 0.35

# sim state
var phase: String = "intro"
var phase_t: float = 0.0
var stage: int = 0
var score: int = 0
var stage_start_score: int = 0
var best_combo: int = 0
var combo: int = 0
var since_ring: float = 0.0
var ring_idx: int = 0
var prev_d: float = 0.0
var has_prev_d: bool = false
var time_left: float = 0.0
var trim: float = 0.0
var hook_cd_t: float = 0.0
var coins_got: int = 0
var coins_total: int = 0
var total_coins: int = 0
var stage_bonus: int = 0
var prev_boost: bool = false
var prev_hook: bool = false
var jet_caught: bool = false
var ra_x: float = 0.0
var ra_z: float = 0.0
var ra_yaw: float = 0.0
var ra_speed: float = 0.0
var ra_dx: float = 0.0
var ra_dz: float = 0.0
var boost_t: float = 0.0
var boost_cd: float = 0.0
var bump_cd: float = 0.0
var g_st: String = "idle"
var g_kind: String = "jet"
var g_side: int = 1
var g_t: float = 0.0
var g_timer: float = 0.0
var g_gi: int = 0
var g_caught_t: float = 0.0
var g_trimmax: float = 0.0
var g_caught: bool = false
var rings: Array = []
var coins: Array = []
var mills: Array = []
var events: Array = []

# runtime / presentation state
var ui_t: float = 0.0
var ai_on: bool = true
var ai_both: bool = false
var ai_role: String = "p2"
var ai_acting: String = "none"
var last_p1: float = -1000000.0
var last_p2: float = -1000000.0
var ever_p1: bool = false
var ever_p2: bool = false
var prev_tab: bool = false
var prev_r: bool = false
var dbg: bool = false
var headless: bool = false
var dbg_tick: int = 0
var last_voice: float = -10.0
var cam_shake: float = 0.0
var vis_time: float = 0.0
var rng_seed: int = 12345

var raft: CharacterBody3D = null
var raft_vis: Node3D = null
var sail_pivot: Node3D = null
var rider1: Node3D = null
var rider2: Node3D = null
var prop_nodes: Array = []
var cam: Camera3D = null
var key_light: DirectionalLight3D = null
var stage_root: Node3D = null
var ring_vis: Array = []
var coin_vis: Array = []
var mill_vis: Array = []
var balloon_nodes: Array = []
var fx_pool: Array = []
var fx_idx: int = 0
var streak_mesh: ImmediateMesh = null
var streak_seeds: Array = []
var hook_mesh: ImmediateMesh = null
var sfx: Node = null
var voice_player: AudioStreamPlayer = null
var voice_cache: Dictionary = {}
var templates: Dictionary = {}
var gltf_keep: Array = []
var mats: Dictionary = {}
var lbl_tl: Label = null
var lbl_score: Label = null
var lbl_sub: Label = null
var lbl_hint: Label = null
var lbl_banner: Label = null

# ---------------------------------------------------------------- helpers
func _pf(sec: String, key: String, d: float) -> float:
	var sd: Variant = P.get(sec, {})
	if typeof(sd) == TYPE_DICTIONARY:
		var dd: Dictionary = sd
		return float(dd.get(key, d))
	return d

func _sf(key: String, d: float) -> float:
	var st: Dictionary = stages[stage]
	return float(st.get(key, d))

func _cache_params() -> void:
	hover = float(P.get("hoverY", 16.0))
	intro_t = float(P.get("introTime", 1.4))
	clear_t = float(P.get("clearTime", 3.4))
	gust_first = float(P.get("gustFirst", 4.5))
	r_max = _pf("raft", "maxSpeed", 24.0)
	r_cruise = _pf("raft", "cruise", 7.0)
	r_brake = _pf("raft", "brakeSpeed", 3.0)
	r_accel = _pf("raft", "accel", 16.0)
	r_decel = _pf("raft", "decel", 14.0)
	r_yaw = _pf("raft", "yawRate", 2.0)
	r_bmult = _pf("raft", "boostMult", 1.7)
	r_btime = _pf("raft", "boostTime", 0.7)
	r_bcd = _pf("raft", "boostCooldown", 3.2)
	r_rad = _pf("raft", "radius", 1.8)
	rg_rad = _pf("ring", "radius", 6.4)
	rg_score = _pf("ring", "score", 100.0)
	rg_tb = _pf("ring", "timeBonus", 1.0)
	rg_cw = _pf("ring", "comboWindow", 7.0)
	rg_cstep = _pf("ring", "comboStep", 0.25)
	rg_cmax = _pf("ring", "comboMax", 3.0)
	rg_gate = _pf("ring", "gateScore", 300.0)
	rg_ts = _pf("ring", "timeScore", 10.0)
	cn_score = _pf("coin", "score", 25.0)
	cn_rad = _pf("coin", "radius", 1.6)
	cn_off = _pf("coin", "offset", 7.5)
	cn_time = _pf("coin", "time", 0.25)
	hk_range = _pf("hook", "range", 14.0)
	hk_cd = _pf("hook", "cooldown", 1.6)
	hk_wcd = _pf("hook", "whiffCooldown", 0.45)
	hk_reel = _pf("hook", "reelSpeed", 44.0)
	hk_maxp = int(_pf("hook", "maxPull", 5.0))
	hk_multi = _pf("hook", "multiBonus", 50.0)
	sl_rate = _pf("sail", "rate", 1.8)
	sl_catch = _pf("sail", "catchTol", 0.45)
	sl_floor = _pf("sail", "stormFloor", 0.22)
	sl_dodge = _pf("sail", "dodgeTol", 0.3)
	gu_tel = _pf("gust", "telegraph", 1.8)
	gu_dur = _pf("gust", "duration", 2.4)
	gu_jetb = _pf("gust", "jetBoost", 0.4)
	gu_jeta = _pf("gust", "jetAccel", 10.0)
	gu_jets = _pf("gust", "jetScore", 60.0)
	gu_jett = _pf("gust", "jetTime", 1.5)
	gu_need = _pf("gust", "catchNeed", 1.0)
	gu_push = _pf("gust", "stormPush", 30.0)
	gu_decay = _pf("gust", "driftDecay", 2.2)
	gu_dods = _pf("gust", "dodgeScore", 40.0)
	gu_dodt = _pf("gust", "dodgeTime", 1.0)
	wm_rad = _pf("windmill", "radius", 2.6)
	wm_pen = _pf("windmill", "penaltyTime", 1.5)
	wm_bounce = _pf("windmill", "bounce", 9.0)
	wm_cd = _pf("windmill", "cooldown", 1.0)
	ai_idle2 = _pf("ai", "idleP2", 1.8)
	ai_idle1 = _pf("ai", "idleP1", 4.0)
	ai_delay = _pf("ai", "reactDelay", 0.35)

func _ev(type: String, data: Dictionary = {}) -> void:
	var e: Dictionary = data.duplicate()
	e["type"] = type
	events.append(e)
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
	body.add_child(cs)
	body.position = pos
	add_child(body)
	return body

func _mat(col: Color, unshaded: bool = false, additive: bool = false, rough: float = 0.7) -> StandardMaterial3D:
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
	parent.add_child(mi)
	return mi

func _wrap(a: float) -> float:
	return wrapf(a, -PI, PI)

# ---------------------------------------------------------------- course + rules (port of the web sim)
func _build_course(si: int) -> void:
	var st: Dictionary = stages[si]
	var n_rings: int = int(st.get("rings", 7))
	var spacing: float = float(st.get("spacing", 38.0))
	var amp: float = float(st.get("amp", 16.0))
	var freq: float = float(st.get("freq", 0.9))
	var ph: float = float(st.get("phase", 0.0))
	var cps: int = int(st.get("coinsPerSeg", 2))
	var wm_off: float = float(st.get("wmOff", 2.0))
	rings = []
	coins = []
	mills = []
	for k in range(n_rings + 1):
		rings.append({"x": amp * sin(float(k) * freq + ph), "y": hover, "z": -float(k + 1) * spacing, "gate": k == n_rings, "nx": 0.0, "nz": -1.0})
	for k in range(n_rings + 1):
		var ax: float = 0.0
		var az: float = 0.0
		if k > 0:
			var pr: Dictionary = rings[k - 1]
			ax = float(pr["x"])
			az = float(pr["z"])
		var bd: Dictionary = {}
		if k == n_rings:
			bd = rings[k]
		else:
			bd = rings[k + 1]
		var ddx: float = float(bd["x"]) - ax
		var ddz: float = float(bd["z"]) - az
		var ll: float = sqrt(ddx * ddx + ddz * ddz)
		if ll < 0.001:
			ll = 1.0
		var rk: Dictionary = rings[k]
		rk["nx"] = ddx / ll
		rk["nz"] = ddz / ll
	for k in range(n_rings + 1):
		var pax: float = 0.0
		var paz: float = 0.0
		if k > 0:
			var pq: Dictionary = rings[k - 1]
			pax = float(pq["x"])
			paz = float(pq["z"])
		var pb: Dictionary = rings[k]
		var sx: float = float(pb["x"]) - pax
		var sz: float = float(pb["z"]) - paz
		var sl: float = sqrt(sx * sx + sz * sz)
		if sl < 0.001:
			sl = 1.0
		var tx: float = -sz / sl
		var tz: float = sx / sl
		for j in range(cps):
			var tt: float = float(j + 1) / float(cps + 1)
			var side: float = 1.0 if (j + k) % 2 == 0 else -1.0
			var wob: float = 0.85 if j % 2 == 0 else 1.1
			var off: float = cn_off * wob * side
			coins.append({"x": pax + sx * tt + tx * off, "y": hover + float((j % 3) - 1) * 1.5, "z": paz + sz * tt + tz * off, "got": false, "reel": false})
	var wl: Array = st.get("windmills", [])
	for j in range(wl.size()):
		var kk: int = int(wl[j])
		var qax: float = 0.0
		var qaz: float = 0.0
		if kk > 0:
			var qa: Dictionary = rings[kk - 1]
			qax = float(qa["x"])
			qaz = float(qa["z"])
		var qb: Dictionary = rings[kk]
		var ux: float = float(qb["x"]) - qax
		var uz: float = float(qb["z"]) - qaz
		var ul: float = sqrt(ux * ux + uz * uz)
		if ul < 0.001:
			ul = 1.0
		var woff: float = (1.0 if kk % 2 == 0 else -1.0) * wm_off
		mills.append({"x": qax + ux * 0.5 + (-uz / ul) * woff, "z": qaz + uz * 0.5 + (ux / ul) * woff})

func _ring_d(idx: int) -> float:
	var rg: Dictionary = rings[mini(idx, rings.size() - 1)]
	return (ra_x - float(rg["x"])) * float(rg["nx"]) + (ra_z - float(rg["z"])) * float(rg["nz"])

func _start_stage(i: int, retry: bool) -> void:
	var st: Dictionary = stages[i]
	stage = i
	_build_course(i)
	if retry:
		score = stage_start_score
	else:
		stage_start_score = score
	ra_x = 0.0
	ra_z = 0.0
	ra_yaw = 0.0
	ra_speed = 0.0
	ra_dx = 0.0
	ra_dz = 0.0
	boost_t = 0.0
	boost_cd = 0.0
	bump_cd = 0.0
	time_left = float(st.get("time", 12.0))
	combo = 0
	since_ring = 0.0
	ring_idx = 0
	trim = 0.0
	hook_cd_t = 0.0
	coins_got = 0
	coins_total = coins.size()
	stage_bonus = 0
	phase = "intro"
	phase_t = 0.0
	g_st = "idle"
	g_kind = "jet"
	g_side = 1
	g_t = 0.0
	g_timer = gust_first
	g_gi = 0
	g_caught_t = 0.0
	g_trimmax = 0.0
	g_caught = false
	prev_d = _ring_d(0)
	has_prev_d = true
	_ev("stage", {"stage": i, "name": String(st.get("name", "")), "retry": retry})

func _reset_game() -> void:
	score = 0
	stage_start_score = 0
	best_combo = 0
	total_coins = 0
	_start_stage(0, false)

func _glide(dt: float) -> void:
	var dv: float = r_cruise - ra_speed
	ra_speed += clampf(dv, -r_decel * dt, r_accel * dt)
	ra_x += -sin(ra_yaw) * ra_speed * dt
	ra_z += -cos(ra_yaw) * ra_speed * dt

func _step_gust(dt: float) -> void:
	var st: Dictionary = stages[stage]
	var rx: float = cos(ra_yaw)
	var rz: float = -sin(ra_yaw)
	jet_caught = false
	if g_st == "idle":
		g_timer -= dt
		if g_timer <= 0.0:
			g_st = "warn"
			g_t = 0.0
			var every: int = int(st.get("stormEvery", 3))
			g_kind = "storm" if (g_gi + 1) % every == 0 else "jet"
			g_side = 1 if ((g_gi * 3 + stage) % 5) % 2 == 0 else -1
			g_gi += 1
			_ev("gustwarn", {"kind": g_kind, "side": g_side})
	elif g_st == "warn":
		g_t += dt
		if g_t >= gu_tel:
			g_st = "active"
			g_t = 0.0
			g_caught_t = 0.0
			g_trimmax = 0.0
			_ev("gust", {"kind": g_kind, "side": g_side})
	else:
		g_t += dt
		if g_kind == "jet":
			g_caught = absf(trim - float(g_side) * 0.8) <= sl_catch
			if g_caught:
				g_caught_t += dt
				jet_caught = true
		else:
			var pm: float = sl_floor + (1.0 - sl_floor) * absf(trim)
			var acc: float = float(g_side) * gu_push * float(st.get("gustMult", 1.0)) * pm
			ra_dx += rx * acc * dt
			ra_dz += rz * acc * dt
			g_trimmax = maxf(g_trimmax, absf(trim))
		if g_t >= gu_dur:
			if g_kind == "jet" and g_caught_t >= gu_need:
				score += int(gu_jets)
				time_left += gu_jett
				_ev("catch", {"pts": int(gu_jets)})
			if g_kind == "storm" and g_trimmax <= sl_dodge:
				score += int(gu_dods)
				time_left += gu_dodt
				_ev("dodge", {"pts": int(gu_dods)})
			g_st = "idle"
			g_timer = float(st.get("gustEvery", 6.0))
			g_caught = false

func _hit_ring() -> void:
	var rg: Dictionary = rings[ring_idx]
	if combo > 0 and since_ring <= rg_cw:
		combo += 1
	else:
		combo = 1
	if combo > best_combo:
		best_combo = combo
	var mult: float = minf(rg_cmax, 1.0 + rg_cstep * float(combo - 1))
	var pts: int = roundi(rg_score * mult)
	var is_gate: bool = bool(rg["gate"])
	if is_gate:
		var bonus: int = int(rg_gate) + roundi(time_left * rg_ts)
		pts += bonus
		stage_bonus = bonus
	else:
		time_left += rg_tb
	score += pts
	since_ring = 0.0
	_ev("ring", {"x": float(rg["x"]), "y": float(rg["y"]), "z": float(rg["z"]), "idx": ring_idx, "combo": combo, "pts": pts, "gate": is_gate})
	if combo >= 3 and combo % 3 == 0:
		_ev("combo", {"combo": combo})
	ring_idx += 1
	if is_gate:
		phase = "clear"
		phase_t = 0.0
		_ev("clear", {"bonus": stage_bonus, "stage": stage})
	else:
		prev_d = _ring_d(ring_idx)
		has_prev_d = true

func _play(dt: float, a: Dictionary, b: Dictionary, pb: bool, ph: bool) -> void:
	time_left -= dt
	since_ring += dt
	var btrim: float = float(b["trim"])
	trim = clampf(trim + clampf(btrim, -1.0, 1.0) * sl_rate * dt, -1.0, 1.0)
	if bool(b["center"]):
		var stp: float = minf(absf(trim), sl_rate * 3.0 * dt)
		trim -= (1.0 if trim > 0.0 else -1.0) * stp
	_step_gust(dt)
	ra_yaw += clampf(float(a["yaw"]), -1.0, 1.0) * r_yaw * dt
	var thr: float = float(a["thrust"])
	var target: float = r_cruise
	if thr > 0.2:
		target = r_max
	elif thr < -0.2:
		target = r_brake
	if jet_caught:
		target = maxf(target, r_max) * (1.0 + gu_jetb)
	var dv: float = target - ra_speed
	var acc_up: float = r_accel
	if jet_caught:
		acc_up += gu_jeta
	ra_speed += clampf(dv, -r_decel * dt, acc_up * dt)
	if pb and boost_cd <= 0.0:
		boost_t = r_btime
		boost_cd = r_bcd
		_ev("boost")
	boost_t = maxf(0.0, boost_t - dt)
	boost_cd = maxf(0.0, boost_cd - dt)
	bump_cd = maxf(0.0, bump_cd - dt)
	var eff: float = ra_speed * (r_bmult if boost_t > 0.0 else 1.0)
	ra_x += (-sin(ra_yaw) * eff + ra_dx) * dt
	ra_z += (-cos(ra_yaw) * eff + ra_dz) * dt
	var dec: float = exp(-gu_decay * dt)
	ra_dx *= dec
	ra_dz *= dec
	# rings
	var rg: Dictionary = rings[ring_idx]
	var px: float = ra_x - float(rg["x"])
	var pz: float = ra_z - float(rg["z"])
	var nx: float = float(rg["nx"])
	var nz: float = float(rg["nz"])
	var d: float = px * nx + pz * nz
	if has_prev_d and ((prev_d < 0.0 and d >= 0.0) or (prev_d > 0.0 and d <= 0.0)):
		var lat: float = absf(-px * nz + pz * nx)
		if lat <= rg_rad + r_rad * 0.4:
			_hit_ring()
		else:
			combo = 0
			_ev("miss", {"idx": ring_idx})
			prev_d = d
	else:
		prev_d = d
	# grapple hook (P2)
	hook_cd_t = maxf(0.0, hook_cd_t - dt)
	if ph and hook_cd_t <= 0.0:
		var cand: Array = []
		for i in range(coins.size()):
			var c0: Dictionary = coins[i]
			if bool(c0["got"]) or bool(c0["reel"]):
				continue
			var cdx: float = float(c0["x"]) - ra_x
			var cdz: float = float(c0["z"]) - ra_z
			var dd: float = sqrt(cdx * cdx + cdz * cdz)
			if dd <= hk_range:
				cand.append([dd, i])
		cand.sort_custom(func(p: Array, q: Array) -> bool: return float(p[0]) < float(q[0]))
		var n: int = mini(hk_maxp, cand.size())
		for k in range(n):
			var cc: Array = cand[k]
			var tc: Dictionary = coins[int(cc[1])]
			tc["reel"] = true
		hook_cd_t = hk_cd if n > 0 else hk_wcd
		_ev("hook", {"n": n})
		if n >= 3:
			score += int(hk_multi)
			_ev("multihook", {"pts": int(hk_multi)})
	# coins
	for i in range(coins.size()):
		var c: Dictionary = coins[i]
		if bool(c["got"]):
			continue
		var cx: float = float(c["x"])
		var cy: float = float(c["y"])
		var cz: float = float(c["z"])
		var ex: float = ra_x - cx
		var ey: float = hover - cy
		var ez: float = ra_z - cz
		var dist: float = sqrt(ex * ex + ey * ey + ez * ez)
		if bool(c["reel"]) and dist > 0.001:
			var mv: float = minf(dist, hk_reel * dt)
			cx += ex / dist * mv
			cy += ey / dist * mv
			cz += ez / dist * mv
			c["x"] = cx
			c["y"] = cy
			c["z"] = cz
		if dist < cn_rad + r_rad:
			c["got"] = true
			coins_got += 1
			total_coins += 1
			score += int(cn_score)
			time_left += cn_time
			_ev("coin", {"x": cx, "y": cy, "z": cz, "reel": bool(c["reel"])})
	# windmills
	for i in range(mills.size()):
		var m: Dictionary = mills[i]
		var wx: float = ra_x - float(m["x"])
		var wz: float = ra_z - float(m["z"])
		var wd: float = sqrt(wx * wx + wz * wz)
		if wd < wm_rad + r_rad and bump_cd <= 0.0:
			if wd < 0.001:
				wx = 1.0
				wz = 0.0
				wd = 1.0
			var ax: float = wx / wd
			var az: float = wz / wd
			ra_dx = ax * wm_bounce
			ra_dz = az * wm_bounce
			ra_speed *= 0.4
			ra_x = float(m["x"]) + ax * (wm_rad + r_rad + 0.1)
			ra_z = float(m["z"]) + az * (wm_rad + r_rad + 0.1)
			time_left -= wm_pen
			combo = 0
			bump_cd = wm_cd
			_ev("bump", {"x": float(m["x"]), "z": float(m["z"]), "idx": i})
	if phase == "play" and time_left <= 0.0:
		time_left = 0.0
		phase = "lost"
		phase_t = 0.0
		_ev("lose")

func _sim_step(dt: float, a: Dictionary, b: Dictionary) -> void:
	phase_t += dt
	var pb: bool = bool(a["boost"]) and not prev_boost
	prev_boost = bool(a["boost"])
	var ph: bool = bool(b["hook"]) and not prev_hook
	prev_hook = bool(b["hook"])
	if phase == "intro":
		trim = clampf(trim + clampf(float(b["trim"]), -1.0, 1.0) * sl_rate * dt, -1.0, 1.0)
		if phase_t >= intro_t or absf(float(a["thrust"])) > 0.1 or absf(float(a["yaw"])) > 0.1 or pb:
			phase = "play"
			phase_t = 0.0
			_ev("go")
	elif phase == "play":
		_play(dt, a, b, pb, ph)
	elif phase == "clear":
		_glide(dt)
		if phase_t >= clear_t:
			if stage + 1 < stages.size():
				_start_stage(stage + 1, false)
			else:
				phase = "won"
				phase_t = 0.0
				_ev("win")
	else:
		_glide(dt)
		if phase_t > 0.8 and (pb or ph):
			if phase == "lost":
				_start_stage(stage, true)
			else:
				_reset_game()

# ---------------------------------------------------------------- AI buddy
func _ai_pilot() -> Dictionary:
	var rg: Dictionary = rings[mini(ring_idx, rings.size() - 1)]
	var rgx: float = float(rg["x"])
	var rgz: float = float(rg["z"])
	var dist: float = sqrt((rgx - ra_x) * (rgx - ra_x) + (rgz - ra_z) * (rgz - ra_z))
	var fly: float = dist / maxf(ra_speed, 8.0)
	var tx: float = rgx - ra_dx * fly * 0.4
	var tz: float = rgz - ra_dz * fly * 0.4
	var want: float = atan2(-(tx - ra_x), -(tz - ra_z))
	var err: float = _wrap(want - ra_yaw)
	var yaw_in: float = clampf(err * 3.0, -1.0, 1.0)
	var fx: float = -sin(ra_yaw)
	var fz: float = -cos(ra_yaw)
	var rx: float = cos(ra_yaw)
	var rz: float = -sin(ra_yaw)
	var avoid: float = 0.0
	var near: bool = false
	for i in range(mills.size()):
		var m: Dictionary = mills[i]
		var wx: float = float(m["x"]) - ra_x
		var wz: float = float(m["z"]) - ra_z
		var ahead: float = wx * fx + wz * fz
		var lat: float = wx * rx + wz * rz
		if ahead > -2.0 and ahead < 20.0 and absf(lat) < wm_rad + r_rad + 3.0:
			avoid = 1.0 if lat >= 0.0 else -1.0
			near = true
	if near:
		yaw_in = avoid
	var thrust: float = 0.0 if absf(err) > 1.3 else 1.0
	var boost: bool = (not near) and absf(err) < 0.15 and dist > 34.0 and boost_cd <= 0.0 and phase == "play"
	return {"yaw": yaw_in, "thrust": thrust, "boost": boost}

func _ai_crew() -> Dictionary:
	var tv: float = 0.0
	if g_st == "active" or (g_st == "warn" and g_t >= ai_delay):
		if g_kind == "jet":
			tv = float(g_side) * 0.8
	var diff: float = tv - trim
	var tr: float = 0.0 if absf(diff) < 0.06 else clampf(diff * 4.0, -1.0, 1.0)
	var hook: bool = false
	if hook_cd_t <= 0.0 and phase == "play":
		for i in range(coins.size()):
			var c: Dictionary = coins[i]
			if bool(c["got"]) or bool(c["reel"]):
				continue
			var cdx: float = float(c["x"]) - ra_x
			var cdz: float = float(c["z"]) - ra_z
			if sqrt(cdx * cdx + cdz * cdz) <= hk_range * 0.85:
				hook = true
				break
	return {"trim": tr, "center": false, "hook": hook}

# ---------------------------------------------------------------- input
func _axis_dead(v: float) -> float:
	return 0.0 if absf(v) < 0.18 else v

func _read_inputs() -> Dictionary:
	var yaw: float = 0.0
	var thr: float = 0.0
	var boost: bool = false
	var tr: float = 0.0
	var center: bool = false
	var hook: bool = false
	var left_p1: bool = Input.is_key_pressed(KEY_A) or (Input.is_action_pressed("move_left") and not Input.is_key_pressed(KEY_LEFT))
	var right_p1: bool = Input.is_key_pressed(KEY_D) or (Input.is_action_pressed("move_right") and not Input.is_key_pressed(KEY_RIGHT))
	var up_p1: bool = Input.is_key_pressed(KEY_W) or (Input.is_action_pressed("move_forward") and not Input.is_key_pressed(KEY_UP))
	var down_p1: bool = Input.is_key_pressed(KEY_S) or (Input.is_action_pressed("move_back") and not Input.is_key_pressed(KEY_DOWN))
	if left_p1:
		yaw += 1.0
	if right_p1:
		yaw -= 1.0
	if up_p1:
		thr += 1.0
	if down_p1:
		thr -= 1.0
	boost = Input.is_key_pressed(KEY_SPACE) or (Input.is_action_pressed("jump") and not Input.is_key_pressed(KEY_ENTER)) or (Input.is_action_pressed("ui_accept") and not Input.is_key_pressed(KEY_ENTER))
	if Input.is_key_pressed(KEY_RIGHT):
		tr += 1.0
	if Input.is_key_pressed(KEY_LEFT):
		tr -= 1.0
	center = Input.is_key_pressed(KEY_UP) or Input.is_key_pressed(KEY_DOWN)
	hook = Input.is_key_pressed(KEY_ENTER) or Input.is_key_pressed(KEY_KP_ENTER)
	var pads: Array = Input.get_connected_joypads()
	for pi in range(pads.size()):
		var dev: int = int(pads[pi])
		var ax: float = _axis_dead(Input.get_joy_axis(dev, JOY_AXIS_LEFT_X))
		var ay: float = _axis_dead(Input.get_joy_axis(dev, JOY_AXIS_LEFT_Y))
		var dx: float = (1.0 if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_RIGHT) else 0.0) - (1.0 if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_LEFT) else 0.0)
		var dy: float = (1.0 if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_DOWN) else 0.0) - (1.0 if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_UP) else 0.0)
		var a_btn: bool = Input.is_joy_button_pressed(dev, JOY_BUTTON_A)
		if dev % 2 == 0:
			yaw -= ax + dx
			thr -= ay + dy
			if a_btn:
				boost = true
		else:
			tr += ax + dx
			if absf(ay + dy) > 0.6:
				center = true
			if a_btn:
				hook = true
	var p1: bool = yaw != 0.0 or thr != 0.0 or boost
	var p2: bool = tr != 0.0 or center or hook
	if p1:
		last_p1 = ui_t
		ever_p1 = true
	if p2:
		last_p2 = ui_t
		ever_p2 = true
	return {"yaw": yaw, "thrust": thr, "boost": boost, "trim": tr, "center": center, "hook": hook}

# ---------------------------------------------------------------- audio
func _sfx(kind: String) -> void:
	if sfx == null or not sfx.has_method("play_sfx"):
		return
	var map: Dictionary = {"ring": "bank", "coin": "coin", "boost": "jump", "hook": "putt", "bump": "bump", "gust": "stomp", "catch": "victory", "win": "victory", "lose": "bump", "miss": "stomp"}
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

# ---------------------------------------------------------------- GLB models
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

# Some pantry props tag the mesh node with a physics body; the importer then keeps only the collider.
# Rebuild visible MeshInstance3D nodes from the parsed glTF meshes so the model still renders.
func _recover_meshes(root: Node3D, gst: GLTFState) -> void:
	var gms: Array = gst.get_meshes()
	for gm in gms:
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

# Imported props carry their own static colliders; switch them off so scenery never drags the raft (the sim owns the rules).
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

# Returns a holder Node3D whose origin sits at the model base (or center) and whose size is size meters, or null.
func _make_model(id: String, size: float, centered: bool, rot_y: float, rot_z: float = 0.0) -> Node3D:
	var tpl: Node3D = _get_template(id)
	if tpl == null:
		return null
	var inst: Node3D = tpl.duplicate() as Node3D
	if inst == null:
		return null
	_quiet_colliders(inst)
	# fit: measured size first, cheatsheet bbox as the fallback
	var bb: Vector3 = BBOX.get(id, Vector3.ONE)
	var acc: Array = [1000000.0, 1000000.0, 1000000.0, -1000000.0, -1000000.0, -1000000.0]
	_collect_bounds(inst, Transform3D(Basis(Vector3(0.0, 0.0, 1.0), rot_z), Vector3.ZERO), acc)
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
	fix.rotation.z = rot_z
	fix.position = Vector3(-cx * sc, -cy * sc, -cz * sc)
	fix.add_child(inst)
	var holder := Node3D.new()
	holder.rotation.y = rot_y
	holder.add_child(fix)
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
	var names: PackedStringArray = ap.get_animation_list()
	for nm in names:
		var low: String = String(nm).to_lower()
		if low == want or low.ends_with("/" + want) or low.ends_with("|" + want):
			if ap.current_animation != String(nm):
				var an: Animation = ap.get_animation(nm)
				if an != null:
					an.loop_mode = Animation.LOOP_LINEAR
				ap.play(nm)
			return

# ---------------------------------------------------------------- world construction
func _setup_world() -> void:
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	var sky := Sky.new()
	var sm := ProceduralSkyMaterial.new()
	sm.sky_top_color = sky_col.darkened(0.38)
	sm.sky_horizon_color = sky_col.lerp(Color.WHITE, 0.62)
	sm.ground_horizon_color = sky_col.lerp(Color.WHITE, 0.62)
	sm.ground_bottom_color = ground_col
	sky.sky_material = sm
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 1.12
	env.glow_enabled = true
	env.fog_enabled = true
	env.fog_light_color = sky_col.lerp(Color.WHITE, 0.62)
	env.fog_density = 0.0009
	var we := WorldEnvironment.new()
	we.environment = env
	add_child(we)
	key_light = DirectionalLight3D.new()
	key_light.light_color = Color(1.0, 0.89, 0.69)
	key_light.light_energy = 1.7
	key_light.rotation_degrees = Vector3(-52.0, -38.0, 0.0)
	key_light.shadow_enabled = true
	key_light.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
	key_light.directional_shadow_max_distance = 140.0
	add_child(key_light)
	var rim := DirectionalLight3D.new()
	rim.light_color = Color(1.0, 0.69, 0.44)
	rim.light_energy = 0.7
	rim.rotation_degrees = Vector3(-18.0, 150.0, 0.0)
	add_child(rim)
	cam = Camera3D.new()
	cam.fov = 62.0
	cam.far = 2400.0
	cam.position = Vector3(0.0, hover + 8.0, 16.0)
	add_child(cam)
	cam.look_at(Vector3(0.0, hover, -10.0), Vector3.UP)
	cam.current = true
	# grounded floor far below the course: top surface at y = 0
	var fshape := BoxShape3D.new()
	fshape.size = Vector3(3000.0, 1.0, 3000.0)
	var fl: CollisionObject3D = _make_body("static", fshape, Vector3(0.0, -0.5, 0.0))
	fl.name = "CloudMeadowFloor"
	var pm := PlaneMesh.new()
	pm.size = Vector2(3000.0, 3000.0)
	_mesh_node(pm, _mat(ground_col, false, false, 1.0), Vector3(0.0, 0.5, 0.0), fl)
	# patchwork fields and cloud puffs (deterministic)
	rng_seed = 7
	for _i in range(34):
		var fm := PlaneMesh.new()
		fm.size = Vector2(30.0 + _rnd() * 60.0, 30.0 + _rnd() * 60.0)
		var lc: Color = ground_col.lightened(_rnd() * 0.35 - 0.1)
		_mesh_node(fm, _mat(lc, false, false, 1.0), Vector3((_rnd() - 0.5) * 700.0, 0.52, 100.0 - _rnd() * 900.0), fl)
	rng_seed = 11
	var cloud_mat: StandardMaterial3D = _mat(Color(1.0, 1.0, 1.0, 0.92), false, false, 1.0)
	cloud_mat.emission_enabled = true
	cloud_mat.emission = Color(0.75, 0.85, 0.94)
	cloud_mat.emission_energy_multiplier = 0.55
	for _i in range(60):
		var cx: float = (_rnd() - 0.5) * 520.0
		var cz: float = 120.0 - _rnd() * 900.0
		var cy: float = 3.0 + _rnd() * 3.0
		var nn: int = 3 + int(_rnd() * 3.0)
		for j in range(nn):
			var sph := SphereMesh.new()
			var sc: float = 5.0 + _rnd() * 8.0
			sph.radius = 1.0
			sph.height = 2.0
			var mi: MeshInstance3D = _mesh_node(sph, cloud_mat, Vector3(cx + (float(j) - float(nn) * 0.5) * 7.0, cy + _rnd() * 2.0, cz + _rnd() * 5.0), self)
			mi.scale = Vector3(sc * 1.4, sc * 0.7, sc)
			mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

func _rnd() -> float:
	rng_seed = (rng_seed * 48271) % 2147483647
	return float(rng_seed) / 2147483647.0

func _build_raft() -> void:
	var sh := SphereShape3D.new()
	sh.radius = r_rad
	raft = _make_body("character", sh, Vector3(0.0, hover, 0.0)) as CharacterBody3D
	raft.name = "SkyRaft"
	raft.motion_mode = CharacterBody3D.MOTION_MODE_FLOATING
	raft.collision_layer = 2
	raft.collision_mask = 1
	raft_vis = Node3D.new()
	raft.add_child(raft_vis)
	var body_model: Node3D = _make_model("vehicle_airship_cozy", 7.0, true, PI * 0.5)
	if body_model != null:
		raft_vis.add_child(body_model)
		_play_anim(body_model, "fly")
	else:
		var hull := BoxMesh.new()
		hull.size = Vector3(1.8, 0.8, 4.6)
		_mesh_node(hull, _mat(Color("#8a5a2b"), false, false, 0.8), Vector3.ZERO, raft_vis)
		var bal := SphereMesh.new()
		bal.radius = 1.0
		bal.height = 2.0
		var bm: MeshInstance3D = _mesh_node(bal, _mat(accent_col, false, false, 0.5), Vector3(0.0, 2.4, 0.0), raft_vis)
		bm.scale = Vector3(1.7, 1.2, 2.6)
	for sx in [-1.0, 1.0]:
		var disc := CylinderMesh.new()
		disc.top_radius = 0.9
		disc.bottom_radius = 0.9
		disc.height = 0.06
		var pn: MeshInstance3D = _mesh_node(disc, _mat(Color(1.0, 1.0, 1.0, 0.35), true), Vector3(float(sx) * 2.0, 0.2, 0.2), raft_vis)
		pn.rotation.x = PI * 0.5
		prop_nodes.append(pn)
	var mast := CylinderMesh.new()
	mast.top_radius = 0.07
	mast.bottom_radius = 0.07
	mast.height = 3.4
	_mesh_node(mast, _mat(Color("#5a3a1a"), false, false, 0.9), Vector3(0.0, 2.4, 0.4), raft_vis)
	sail_pivot = Node3D.new()
	sail_pivot.position = Vector3(0.0, 2.5, 0.4)
	raft_vis.add_child(sail_pivot)
	var sail := BoxMesh.new()
	sail.size = Vector3(0.06, 1.8, 1.8)
	var sail_mat: StandardMaterial3D = _mat(Color("#ffe9a8"), false, false, 0.6)
	sail_mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	_mesh_node(sail, sail_mat, Vector3(0.0, 0.0, 0.9), sail_pivot)
	rider1 = _make_model("anim_hero_adventurer", 1.7, false, 0.0)
	if rider1 == null:
		rider1 = Node3D.new()
		var cap := CapsuleMesh.new()
		cap.radius = 0.35
		cap.height = 1.4
		_mesh_node(cap, _mat(Color("#3b82f6")), Vector3(0.0, 0.7, 0.0), rider1)
	rider1.position = Vector3(0.0, 0.5, -1.0)
	raft_vis.add_child(rider1)
	rider2 = _make_model("anim_hero_racer", 1.7, false, PI)
	if rider2 == null:
		rider2 = Node3D.new()
		var cap2 := CapsuleMesh.new()
		cap2.radius = 0.35
		cap2.height = 1.4
		_mesh_node(cap2, _mat(Color("#ef4444")), Vector3(0.0, 0.7, 0.0), rider2)
	rider2.position = Vector3(0.0, 0.5, 1.3)
	raft_vis.add_child(rider2)
	_play_anim(rider1, "idle")
	_play_anim(rider2, "idle")

func _build_scenery() -> void:
	for i in range(9):
		var side: float = 1.0 if i % 2 == 0 else -1.0
		var holder := Node3D.new()
		var model: Node3D = _make_model("prop_hot_air_balloon", 15.0 * (1.0 + float(i % 3) * 0.25), false, 0.0, PI * 0.5)
		if model != null:
			holder.add_child(model)
		else:
			var sph := SphereMesh.new()
			sph.radius = 5.0
			sph.height = 10.0
			var col: Color = Color("#ef4444") if i % 2 == 1 else Color("#facc15")
			_mesh_node(sph, _mat(col), Vector3(0.0, 8.0, 0.0), holder)
			var bk := BoxMesh.new()
			bk.size = Vector3(2.0, 1.4, 2.0)
			_mesh_node(bk, _mat(Color("#8a5a2b")), Vector3(0.0, 1.0, 0.0), holder)
		var base: Vector3 = Vector3(side * float(70 + (i * 13) % 60), float(26 + (i % 4) * 9), -40.0 - float(i) * 62.0)
		holder.position = base
		add_child(holder)
		balloon_nodes.append({"node": holder, "base": base, "ph": float(i) * 1.3})
	# additive starburst + shockwave pool
	for _i in range(16):
		var fl := SphereMesh.new()
		fl.radius = 1.0
		fl.height = 2.0
		var fmat: StandardMaterial3D = _mat(Color(1.0, 1.0, 1.0, 0.0), true, true)
		var fnode: MeshInstance3D = _mesh_node(fl, fmat, Vector3.ZERO, self)
		fnode.visible = false
		var tr := TorusMesh.new()
		tr.inner_radius = 0.84
		tr.outer_radius = 1.0
		var rmat: StandardMaterial3D = _mat(Color(1.0, 1.0, 1.0, 0.0), true, true)
		var rnode: MeshInstance3D = _mesh_node(tr, rmat, Vector3.ZERO, self)
		rnode.visible = false
		fx_pool.append({"flash": fnode, "ring": rnode, "fmat": fmat, "rmat": rmat, "life": 0.0, "size": 1.0, "col": Color.WHITE})
	# wind streaks + hook line
	streak_mesh = ImmediateMesh.new()
	var smi := MeshInstance3D.new()
	smi.mesh = streak_mesh
	smi.material_override = _mat(Color(1.0, 1.0, 1.0, 0.45), true, true)
	smi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(smi)
	rng_seed = 99
	for _i in range(120):
		streak_seeds.append([(_rnd() - 0.5) * 120.0, hover + (_rnd() - 0.5) * 28.0, -_rnd() * 120.0, 0])
	hook_mesh = ImmediateMesh.new()
	var hmi := MeshInstance3D.new()
	hmi.mesh = hook_mesh
	hmi.material_override = _mat(Color(1.0, 0.95, 0.66, 0.9), true)
	hmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(hmi)
	if has_node("StageRoot"):
		stage_root = get_node("StageRoot") as Node3D
	else:
		stage_root = Node3D.new()
		stage_root.name = "StageRoot"
		add_child(stage_root)

func _clear_stage_visuals() -> void:
	if stage_root == null:
		return
	for ch in stage_root.get_children():
		stage_root.remove_child(ch)
		ch.free()
	ring_vis = []
	coin_vis = []
	mill_vis = []

func _island_under(x: float, z: float, top_y: float, size: float) -> void:
	var holder := Node3D.new()
	var model: Node3D = _make_model("plat_floating_island", size, false, 0.0)
	if model != null:
		holder.add_child(model)
	else:
		var cone := CylinderMesh.new()
		cone.top_radius = size * 0.5
		cone.bottom_radius = 0.2
		cone.height = size * 0.6
		_mesh_node(cone, _mat(Color("#7a6a55")), Vector3(0.0, size * 0.3, 0.0), holder)
		var cap := CylinderMesh.new()
		cap.top_radius = size * 0.5
		cap.bottom_radius = size * 0.5
		cap.height = 0.5
		_mesh_node(cap, _mat(ground_col), Vector3(0.0, size * 0.6, 0.0), holder)
	holder.position = Vector3(x, top_y - size, z)
	stage_root.add_child(holder)

func _build_stage_visuals() -> void:
	_clear_stage_visuals()
	for i in range(rings.size()):
		var rg: Dictionary = rings[i]
		var holder := Node3D.new()
		holder.position = Vector3(float(rg["x"]), float(rg["y"]), float(rg["z"]))
		holder.rotation.y = atan2(float(rg["nx"]), float(rg["nz"]))
		var m1: StandardMaterial3D = _mat(Color(0.4, 0.88, 1.0, 0.8), true, true)
		m1.blend_mode = BaseMaterial3D.BLEND_MODE_MIX
		var m2: StandardMaterial3D = _mat(Color(0.4, 0.88, 1.0, 0.16), true, true)
		var m3: StandardMaterial3D = _mat(Color(0.4, 0.88, 1.0, 0.06), true, true)
		m3.cull_mode = BaseMaterial3D.CULL_DISABLED
		var t1 := TorusMesh.new()
		t1.inner_radius = rg_rad - 0.5
		t1.outer_radius = rg_rad + 0.5
		var n1: MeshInstance3D = _mesh_node(t1, m1, Vector3.ZERO, holder)
		n1.rotation.x = PI * 0.5
		var t2 := TorusMesh.new()
		t2.inner_radius = rg_rad - 1.3
		t2.outer_radius = rg_rad + 1.3
		var n2: MeshInstance3D = _mesh_node(t2, m2, Vector3.ZERO, holder)
		n2.rotation.x = PI * 0.5
		var dsk := CylinderMesh.new()
		dsk.top_radius = rg_rad
		dsk.bottom_radius = rg_rad
		dsk.height = 0.04
		var n3: MeshInstance3D = _mesh_node(dsk, m3, Vector3.ZERO, holder)
		n3.rotation.x = PI * 0.5
		stage_root.add_child(holder)
		ring_vis.append({"node": holder, "m1": m1, "m2": m2, "m3": m3, "fade": 1.0})
		var is_gate: bool = bool(rg["gate"])
		_island_under(float(rg["x"]), float(rg["z"]), float(rg["y"]) - rg_rad - 1.2, 15.0 if is_gate else 9.0)
		if is_gate:
			var arch: Node3D = _make_model("party_balloon_arch", rg_rad * 2.2, false, 0.0)
			if arch == null:
				arch = Node3D.new()
				var at := TorusMesh.new()
				at.inner_radius = rg_rad * 1.05 - 0.7
				at.outer_radius = rg_rad * 1.05 + 0.7
				var an: MeshInstance3D = _mesh_node(at, _mat(accent_col), Vector3(0.0, rg_rad, 0.0), arch)
				an.rotation.x = PI * 0.5
			arch.position = Vector3(float(rg["x"]), float(rg["y"]) - rg_rad - 1.1, float(rg["z"]))
			arch.rotation.y = atan2(float(rg["nx"]), float(rg["nz"]))
			stage_root.add_child(arch)
	for i in range(coins.size()):
		var holder2 := Node3D.new()
		var cm: Node3D = _make_model("plat_star_coin", 2.4, true, 0.0)
		if cm != null:
			holder2.add_child(cm)
		else:
			var cyl := CylinderMesh.new()
			cyl.top_radius = 0.8
			cyl.bottom_radius = 0.8
			cyl.height = 0.2
			var cn: MeshInstance3D = _mesh_node(cyl, _mat(Color("#facc15"), false, false, 0.3), Vector3.ZERO, holder2)
			cn.rotation.x = PI * 0.5
		stage_root.add_child(holder2)
		coin_vis.append(holder2)
	for i in range(mills.size()):
		var mm: Dictionary = mills[i]
		var top_y: float = hover - 3.1
		_island_under(float(mm["x"]), float(mm["z"]), top_y, 10.0)
		var wnode: Node3D = _make_model("anim_golf_windmill_spin", 6.2, false, 0.0)
		var wbody: Node3D = null
		if wnode == null:
			wnode = Node3D.new()
			var tw := CylinderMesh.new()
			tw.top_radius = 1.4
			tw.bottom_radius = 2.0
			tw.height = 5.0
			_mesh_node(tw, _mat(Color("#f3f4f6")), Vector3(0.0, 2.5, 0.0), wnode)
			var bl := BoxMesh.new()
			bl.size = Vector3(6.0, 0.5, 0.2)
			wbody = _mesh_node(bl, _mat(Color("#ef4444")), Vector3(0.0, 4.5, 1.3), wnode)
		else:
			_play_anim(wnode, "idle")
		wnode.position = Vector3(float(mm["x"]), top_y, float(mm["z"]))
		stage_root.add_child(wnode)
		mill_vis.append({"node": wnode, "blade": wbody, "bump_t": 0.0})
		# physical obstacle body (own layer so it never drags the raft; rules live in the sim)
		var cs := CylinderShape3D.new()
		cs.radius = wm_rad
		cs.height = 6.0
		var wb: CollisionObject3D = _make_body("static", cs, Vector3(float(mm["x"]), hover, float(mm["z"])))
		wb.collision_layer = 4
		wb.collision_mask = 0
		remove_child(wb)
		stage_root.add_child(wb)

# ---------------------------------------------------------------- VFX
func _burst(pos: Vector3, col: Color, size: float) -> void:
	if fx_pool.is_empty():
		return
	var e: Dictionary = fx_pool[fx_idx % fx_pool.size()]
	fx_idx += 1
	var fnode: MeshInstance3D = e["flash"]
	var rnode: MeshInstance3D = e["ring"]
	fnode.position = pos
	rnode.position = pos
	fnode.visible = true
	rnode.visible = true
	e["life"] = 0.7
	e["size"] = size
	e["col"] = col

func _update_fx(dt: float) -> void:
	for i in range(fx_pool.size()):
		var e: Dictionary = fx_pool[i]
		var life: float = float(e["life"])
		if life <= 0.0:
			continue
		life -= dt
		e["life"] = life
		var k: float = clampf(life / 0.7, 0.0, 1.0)
		var sz: float = float(e["size"])
		var col: Color = e["col"]
		var fnode: MeshInstance3D = e["flash"]
		var rnode: MeshInstance3D = e["ring"]
		var fm: StandardMaterial3D = e["fmat"]
		var rm: StandardMaterial3D = e["rmat"]
		fnode.scale = Vector3.ONE * sz * (1.6 - k * 0.8) * 0.16
		fm.albedo_color = Color(col.r, col.g, col.b, k * 0.55)
		rnode.scale = Vector3.ONE * sz * (0.4 + (1.0 - k) * 2.4)
		rm.albedo_color = Color(col.r, col.g, col.b, k * 0.8)
		if life <= 0.0:
			fnode.visible = false
			rnode.visible = false

func _update_streaks(dt: float) -> void:
	if streak_mesh == null:
		return
	var fx: float = -sin(ra_yaw)
	var fz: float = -cos(ra_yaw)
	var spd: float = maxf(8.0, ra_speed * (r_bmult if boost_t > 0.0 else 1.0))
	var wx: float = 0.0
	var wz: float = 0.0
	if g_st == "active":
		var wmag: float = 26.0 if g_kind == "storm" else 8.0
		wx = cos(ra_yaw) * float(g_side) * wmag
		wz = -sin(ra_yaw) * float(g_side) * wmag
	var slen: float = 1.2 + spd * 0.16
	streak_mesh.clear_surfaces()
	streak_mesh.surface_begin(Mesh.PRIMITIVE_LINES)
	for i in range(streak_seeds.size()):
		var q: Array = streak_seeds[i]
		q[0] = float(q[0]) + wx * dt
		q[2] = float(q[2]) + wz * dt
		var dx: float = float(q[0]) - ra_x
		var dz: float = float(q[2]) - ra_z
		if absf(dx) > 70.0 or absf(dz) > 70.0 or int(q[3]) == 0:
			var a: float = (_rnd() - 0.5) * 2.2
			var d: float = 20.0 + _rnd() * 55.0
			q[0] = ra_x + fx * d * cos(a) - fz * d * sin(a)
			q[2] = ra_z + fz * d * cos(a) + fx * d * sin(a)
			q[1] = hover + (_rnd() - 0.5) * 28.0
			q[3] = 1
		var p0 := Vector3(float(q[0]), float(q[1]), float(q[2]))
		streak_mesh.surface_add_vertex(p0)
		streak_mesh.surface_add_vertex(p0 - Vector3(fx * slen, 0.0, fz * slen))
	streak_mesh.surface_end()

func _update_hook_lines() -> void:
	if hook_mesh == null:
		return
	hook_mesh.clear_surfaces()
	var n: int = 0
	var started: bool = false
	for i in range(coins.size()):
		var c: Dictionary = coins[i]
		if bool(c["reel"]) and not bool(c["got"]) and n < 6:
			if not started:
				hook_mesh.surface_begin(Mesh.PRIMITIVE_LINES)
				started = true
			hook_mesh.surface_add_vertex(Vector3(ra_x, hover - 0.5, ra_z))
			hook_mesh.surface_add_vertex(Vector3(float(c["x"]), float(c["y"]), float(c["z"])))
			n += 1
	if started:
		hook_mesh.surface_end()

# ---------------------------------------------------------------- events
func _handle_events() -> void:
	var evs: Array = events.duplicate()
	events.clear()
	for i in range(evs.size()):
		var e: Dictionary = evs[i]
		var t: String = String(e["type"])
		var rpos: Vector3 = Vector3(ra_x, hover, ra_z)
		if dbg and (t == "clear" or t == "win" or t == "lose" or t == "bump" or t == "miss"):
			print("CGC event ", t, " t=%.1f stage=%d score=%d left=%.1f" % [ui_t, stage + 1, score, time_left])
		if t == "stage":
			_build_stage_visuals()
			if int(e["stage"]) == 0 and not bool(e["retry"]):
				_voice("guide_coop_join")
			else:
				_voice("race_go")
		elif t == "go":
			_sfx("boost")
		elif t == "ring":
			var gate: bool = bool(e["gate"])
			_burst(Vector3(float(e["x"]), float(e["y"]), float(e["z"])), Color("#facc15") if gate else Color("#7df9ff"), 16.0 if gate else 11.0)
			_sfx("ring")
			cam_shake = 0.25
			if ring_idx == rings.size() - 1:
				_voice("race_final_lap")
		elif t == "combo":
			_burst(rpos + Vector3(0.0, 2.0, 0.0), Color("#ff9bf0"), 14.0)
			_voice("guide_celebrate")
		elif t == "miss":
			_sfx("miss")
		elif t == "coin":
			_burst(Vector3(float(e["x"]), float(e["y"]), float(e["z"])), Color("#fde047"), 5.0)
			_sfx("coin")
		elif t == "hook":
			_sfx("hook")
			if int(e["n"]) >= 3:
				_voice("guide_fetch")
		elif t == "multihook":
			_burst(rpos + Vector3(0.0, 1.0, 0.0), Color("#fde047"), 12.0)
		elif t == "boost":
			_sfx("boost")
			_voice("race_boost")
			cam_shake = 0.2
		elif t == "bump":
			_burst(rpos, Color("#ff6b6b"), 9.0)
			_sfx("bump")
			cam_shake = 0.7
			_voice("race_bump")
			var bi: int = int(e["idx"])
			if bi < mill_vis.size():
				var mv: Dictionary = mill_vis[bi]
				mv["bump_t"] = 0.9
				_play_anim(mv["node"] as Node, "activate")
		elif t == "gustwarn":
			_sfx("gust")
		elif t == "catch" or t == "dodge":
			_burst(rpos + Vector3(0.0, 2.5, 0.0), Color("#9be8ff"), 12.0)
			_sfx("catch")
		elif t == "clear":
			_sfx("win")
			_voice("guide_celebrate")
		elif t == "win":
			_sfx("win")
			_burst(rpos + Vector3(0.0, 2.0, 0.0), Color("#facc15"), 20.0)
			_voice("guide_party_win", true)
		elif t == "lose":
			_sfx("lose")
			_voice("race_win_ai", true)

# ---------------------------------------------------------------- HUD
func _side_name(sd: int) -> String:
	return "RIGHT" if sd > 0 else "LEFT"

func _trim_bar(t: float) -> String:
	var pos: int = roundi((t + 1.0) * 5.0)
	var s: String = "["
	for i in range(11):
		if i == pos:
			s += "#"
		elif i == 5:
			s += "|"
		else:
			s += "-"
	return s + "]"

func _make_label(anchor_l: float, anchor_t: float, anchor_r: float, anchor_b: float, off: Vector4, size_px: int, align: int) -> Label:
	var lb := Label.new()
	lb.anchor_left = anchor_l
	lb.anchor_top = anchor_t
	lb.anchor_right = anchor_r
	lb.anchor_bottom = anchor_b
	lb.offset_left = off.x
	lb.offset_top = off.y
	lb.offset_right = off.z
	lb.offset_bottom = off.w
	lb.horizontal_alignment = align as HorizontalAlignment
	lb.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	lb.add_theme_font_size_override("font_size", size_px)
	lb.add_theme_color_override("font_outline_color", Color(0.0, 0.05, 0.12, 1.0))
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
	lbl_tl = _make_label(0.0, 0.0, 0.0, 0.0, Vector4(12.0, 10.0, 230.0, 90.0), 15, HORIZONTAL_ALIGNMENT_LEFT)
	lbl_score = _make_label(1.0, 0.0, 1.0, 0.0, Vector4(-240.0, 10.0, -12.0, 90.0), 20, HORIZONTAL_ALIGNMENT_RIGHT)
	lbl_hint = _make_label(0.5, 0.0, 0.5, 0.0, Vector4(-330.0, 10.0, 330.0, 90.0), 18, HORIZONTAL_ALIGNMENT_CENTER)
	lbl_sub = _make_label(0.0, 1.0, 0.0, 1.0, Vector4(12.0, -112.0, 420.0, -10.0), 16, HORIZONTAL_ALIGNMENT_LEFT)
	lbl_banner = _make_label(0.5, 0.0, 0.5, 0.0, Vector4(-380.0, 130.0, 380.0, 330.0), 40, HORIZONTAL_ALIGNMENT_CENTER)
	lbl_banner.add_theme_color_override("font_color", Color("#fde047"))
	for lb in [lbl_tl, lbl_score, lbl_hint, lbl_sub, lbl_banner]:
		layer.add_child(lb)

func _update_hud() -> void:
	if lbl_tl == null:
		return
	var st: Dictionary = stages[stage]
	var n_rings: int = int(st.get("rings", 7))
	var mult: float = minf(rg_cmax, 1.0 + rg_cstep * float(maxi(0, combo - 1)))
	var ring_txt: String = "FINISH GATE!" if ring_idx >= n_rings else "Ring " + str(ring_idx) + "/" + str(n_rings)
	lbl_tl.text = "WIND RIDERS\nStage " + str(stage + 1) + "/" + str(stages.size()) + "\n" + String(st.get("name", "")) + "\n" + ring_txt
	lbl_score.text = "SCORE " + str(score) + "\nCOMBO x" + str(combo) + " (" + ("%.2f" % mult) + "x)"
	var boost_txt: String = "ready" if boost_cd <= 0.0 else ("%.1f" % boost_cd) + "s"
	var hook_txt: String = "ready" if hook_cd_t <= 0.0 else ("%.1f" % hook_cd_t) + "s"
	var ai_txt: String = "AI buddy: OFF"
	if ai_on:
		ai_txt = "AI buddy: ON (" + ("P1 pilot" if ai_role == "p1" else "P2 crew") + ")"
	lbl_sub.text = "TIME " + ("%.1f" % time_left) + "s  COINS " + str(coins_got) + "/" + str(coins_total) + "\nSAIL " + _trim_bar(trim) + "\nBOOST " + boost_txt + "  HOOK " + hook_txt + "\n" + ai_txt + " [Tab]"
	var hint: String = "P1: W/S thrust, A/D yaw, Space boost  |  P2: Left/Right sail, Up/Down furl, Enter grapple"
	if phase == "play":
		if g_st == "warn":
			if g_kind == "jet":
				hint = "JETSTREAM from the " + _side_name(-g_side) + "! Trim the sail " + _side_name(g_side) + " to catch it"
			else:
				hint = "STORM GUST pushing " + _side_name(g_side) + "! Furl the sail to the middle"
		elif g_st == "active":
			if g_kind == "jet":
				hint = "Riding the jetstream!" if g_caught else "Trim the sail " + _side_name(g_side) + " to catch the jet!"
			else:
				hint = "Storm gust! Keep the sail furled"
	lbl_hint.text = hint
	var b: String = ""
	if phase == "intro":
		b = "STAGE " + str(stage + 1) + ": " + String(st.get("name", "")) + "\nGet ready!"
	elif phase == "clear":
		b = "STAGE CLEAR!\nBonus +" + str(stage_bonus)
	elif phase == "lost":
		b = "TIME UP - raft grounded!\nSpace / Enter: retry stage   R: restart run"
	elif phase == "won":
		b = "ALL SKIES CLEARED!\nFinal score " + str(score) + " - Space / Enter: fly again"
	lbl_banner.text = b
	lbl_banner.visible = b != ""

# ---------------------------------------------------------------- lifecycle
func _ready() -> void:
	dbg = OS.has_environment("CGC_DEBUG")
	headless = DisplayServer.get_name() == "headless"
	ai_both = OS.has_environment("CGC_AI_BOTH")
	var parsed: Variant = JSON.parse_string(RECIPE_JSON)
	if typeof(parsed) == TYPE_DICTIONARY:
		var root_d: Dictionary = parsed
		var p_var: Variant = root_d.get("params", {})
		if typeof(p_var) == TYPE_DICTIONARY:
			P = p_var
		var th_var: Variant = root_d.get("theme", {})
		if typeof(th_var) == TYPE_DICTIONARY:
			TH = th_var
	var st_var: Variant = P.get("stages", [])
	if typeof(st_var) == TYPE_ARRAY:
		stages = st_var
	if stages.is_empty():
		stages = [{"name": "Open Sky", "rings": 6, "spacing": 38.0, "amp": 14.0, "freq": 0.9, "phase": 0.0, "time": 14.0, "gustEvery": 7.0, "stormEvery": 3, "gustMult": 0.8, "windmills": [], "wmOff": 2.0, "coinsPerSeg": 2}]
	sky_col = Color(String(TH.get("sky", "#0ea5e9")))
	ground_col = Color(String(TH.get("ground", "#15803d")))
	accent_col = Color(String(TH.get("accent", "#facc15")))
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
	_build_raft()
	_build_scenery()
	_build_hud()
	_reset_game()
	_handle_events()
	if dbg:
		var loaded: int = 0
		for k in templates.keys():
			if templates[k] != null:
				loaded += 1
		print("CGC ready stages=", stages.size(), " rings=", rings.size(), " coins=", coins.size(), " glb_loaded=", loaded)

func _physics_process(delta: float) -> void:
	ui_t += delta
	var inp: Dictionary = _read_inputs()
	var a: Dictionary = {"yaw": inp["yaw"], "thrust": inp["thrust"], "boost": inp["boost"]}
	var b: Dictionary = {"trim": inp["trim"], "center": inp["center"], "hook": inp["hook"]}
	var tab_now: bool = Input.is_key_pressed(KEY_TAB)
	if tab_now and not prev_tab:
		ai_on = not ai_on
		if ai_on:
			_voice("guide_follow")
	prev_tab = tab_now
	var r_now: bool = Input.is_key_pressed(KEY_R)
	if r_now and not prev_r:
		_reset_game()
	prev_r = r_now
	ai_role = "p1" if (ever_p2 and not ever_p1 and ui_t > 3.0) else "p2"
	ai_acting = "none"
	if ai_on:
		if ai_both:
			a = _ai_pilot()
			b = _ai_crew()
			ai_acting = "both"
		elif ai_role == "p2" and ui_t - last_p2 > ai_idle2:
			b = _ai_crew()
			ai_acting = "p2"
		elif ai_role == "p1" and ui_t - last_p1 > ai_idle1:
			a = _ai_pilot()
			ai_acting = "p1"
	_sim_step(delta, a, b)
	_handle_events()
	# the raft is a CharacterBody3D that flies (no gravity); sim position is the target
	var target: Vector3 = Vector3(ra_x, raft.global_position.y, ra_z)
	var dd: float = maxf(delta, 0.0001)
	raft.velocity = (target - raft.global_position) / dd
	raft.move_and_slide()
	raft.global_position.y = hover + sin(ui_t * 2.4) * 0.35
	if dbg:
		dbg_tick += 1
		if dbg_tick % 120 == 0:
			print("CGC t=%.1f phase=%s stage=%d ring=%d score=%d time=%.1f pos=(%.1f,%.1f) coins=%d/%d combo=%d" % [ui_t, phase, stage + 1, ring_idx, score, time_left, ra_x, ra_z, coins_got, coins_total, combo])

func _process(delta: float) -> void:
	vis_time += delta
	if raft == null or cam == null:
		return
	raft.rotation.y = ra_yaw
	var steer: float = (1.0 if Input.is_key_pressed(KEY_A) else 0.0) - (1.0 if Input.is_key_pressed(KEY_D) else 0.0)
	var storm_lean: float = 0.0
	if g_st == "active" and g_kind == "storm":
		storm_lean = -float(g_side) * 0.25
	raft_vis.rotation.z = lerpf(raft_vis.rotation.z, -steer * 0.35 + storm_lean, minf(1.0, delta * 5.0))
	raft_vis.rotation.x = lerpf(raft_vis.rotation.x, -0.08 if ra_speed > 14.0 else 0.0, minf(1.0, delta * 3.0))
	if sail_pivot != null:
		sail_pivot.rotation.y = lerpf(sail_pivot.rotation.y, -trim * 1.15, minf(1.0, delta * 8.0))
	for i in range(prop_nodes.size()):
		var pn: Node3D = prop_nodes[i]
		pn.rotation.y += delta * (14.0 + ra_speed)
	_play_anim(rider1, "run" if boost_t > 0.0 else "idle")
	_play_anim(rider2, "jump" if hook_cd_t > hk_cd - 0.6 else "idle")
	for i in range(ring_vis.size()):
		var v: Dictionary = ring_vis[i]
		var rg: Dictionary = rings[i]
		var is_next: bool = i == ring_idx
		var passed: bool = i < ring_idx
		var fade: float = float(v["fade"])
		if passed:
			fade = maxf(0.0, fade - delta * 2.4)
			v["fade"] = fade
		var node: Node3D = v["node"]
		node.visible = fade > 0.01
		var pulse: float = 1.0 + (sin(vis_time * 6.0) * 0.04 if is_next else 0.0)
		node.scale = Vector3.ONE * pulse * ((1.0 + (1.0 - fade) * 0.25) if passed else 1.0)
		var col: Color = Color("#66e0ff")
		if bool(rg["gate"]):
			col = Color("#facc15")
		elif is_next:
			col = Color("#fff27a")
		var fk: float = fade if passed else 1.0
		var m1: StandardMaterial3D = v["m1"]
		var m2: StandardMaterial3D = v["m2"]
		var m3: StandardMaterial3D = v["m3"]
		m1.albedo_color = Color(col.r, col.g, col.b, (1.0 if is_next else 0.5) * fk)
		m2.albedo_color = Color(col.r, col.g, col.b, (0.3 if is_next else 0.1) * fk)
		m3.albedo_color = Color(col.r, col.g, col.b, (0.12 if is_next else 0.03) * fk)
	for i in range(coin_vis.size()):
		var c: Dictionary = coins[i]
		var cv: Node3D = coin_vis[i]
		cv.visible = not bool(c["got"])
		if not bool(c["got"]):
			cv.position = Vector3(float(c["x"]), float(c["y"]) + sin(vis_time * 3.0 + float(i)) * 0.3, float(c["z"]))
			cv.rotation.y = vis_time * 2.6 + float(i)
	for i in range(mill_vis.size()):
		var mv: Dictionary = mill_vis[i]
		var bt: float = float(mv["bump_t"])
		if bt > 0.0:
			bt -= delta
			mv["bump_t"] = bt
			if bt <= 0.0:
				_play_anim(mv["node"] as Node, "idle")
		var blade: Node3D = mv["blade"] as Node3D
		if blade != null:
			blade.rotation.z += delta * 3.0
	for i in range(balloon_nodes.size()):
		var bn: Dictionary = balloon_nodes[i]
		var base: Vector3 = bn["base"]
		var ph: float = float(bn["ph"])
		var bnode: Node3D = bn["node"]
		bnode.position = Vector3(base.x + sin(vis_time * 0.2 + ph) * 6.0, base.y + sin(vis_time * 0.5 + ph) * 2.5, base.z)
	var fwd: Vector3 = Vector3(-sin(ra_yaw), 0.0, -cos(ra_yaw))
	var back: float = 12.0 + ra_speed * 0.08 + (3.0 if boost_t > 0.0 else 0.0)
	var want_pos: Vector3 = Vector3(ra_x - fwd.x * back, hover + 5.5 + ra_speed * 0.03, ra_z - fwd.z * back)
	cam.position = cam.position.lerp(want_pos, 1.0 - exp(-4.5 * delta))
	cam_shake = maxf(0.0, cam_shake - delta * 1.6)
	var look_at_p: Vector3 = Vector3(ra_x + fwd.x * 14.0, hover + 0.5, ra_z + fwd.z * 14.0)
	var shake_v: Vector3 = Vector3(sin(vis_time * 83.0), sin(vis_time * 71.0), sin(vis_time * 59.0)) * cam_shake * 0.5
	cam.look_at(look_at_p + shake_v, Vector3.UP)
	var want_fov: float = 62.0 + minf(10.0, ra_speed * 0.2) + (6.0 if boost_t > 0.0 else 0.0)
	cam.fov = lerpf(cam.fov, want_fov, minf(1.0, delta * 4.0))
	if key_light != null:
		key_light.position = Vector3(ra_x, 60.0, ra_z)
	_update_fx(delta)
	_update_streaks(delta)
	_update_hook_lines()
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
	fx_pool.clear()
	ring_vis.clear()
	coin_vis.clear()
	mill_vis.clear()
	balloon_nodes.clear()
	prop_nodes.clear()
	streak_seeds.clear()
	streak_mesh = null
	hook_mesh = null
	events.clear()
	rings.clear()
	coins.clear()
	mills.clear()
	mats.clear()
	raft = null
	cam = null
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
    allowed_actions: ['move_vector', 'primary_action', 'p2_action', 'reset', 'boost', 'sail_trim', 'grapple_hook', 'toggle_ai_partner'],
    rollback_supported: false
  };
}

export function buildWeb(recipe) {
  const r = norm(recipe);
  const html = WEB_HTML
    .split('__TITLE__').join(escHtml(r.title))
    .split('__ID__').join(r.id.replace(/[^A-Za-z0-9_-]/g, ''))
    .split('__GENRE__').join(r.genre.replace(/[^A-Za-z0-9_-]/g, ''));
  const js = WEB_JS.split('__RECIPE_JSON__').join(safeJson({ id: r.id, title: r.title, genre: r.genre, theme: r.theme, params: r.params }));
  return { html: html, js: js };
}

export function buildGodot(recipe) {
  const r = norm(recipe);
  const pj = asciiJson({ id: r.id, title: r.title, genre: r.genre, theme: r.theme, params: r.params }).split(BS).join(BS + BS).split("'").join(BS + "'");
  const mainGd = GD_MAIN.split('__RECIPE_JSON__').join(pj);
  return { mainGd: mainGd };
}
