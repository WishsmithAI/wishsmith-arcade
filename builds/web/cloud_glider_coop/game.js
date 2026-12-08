// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// MIT License - Wishsmith
// Sky-Raft Wind Riders (cloud_glider_coop) - generated web build. Three.js + vendored GLTFLoader/SkeletonUtils.
import * as THREE from './toybox_juice/vendor/three.module.js';
import { GLTFLoader } from './toybox_juice/vendor/GLTFLoader.js';
import * as SkeletonUtils from './toybox_juice/vendor/SkeletonUtils.js';

const RECIPE = {"id":"cloud_glider_coop","title":"Sky-Raft Wind Riders","genre":"cloud_glider_coop","theme":{"sky":"#0ea5e9","ground":"#15803d","accent":"#facc15"},"params":{"hoverY":16,"introTime":1.4,"clearTime":3.4,"gustFirst":4.5,"raft":{"maxSpeed":24,"cruise":7,"brakeSpeed":3,"accel":16,"decel":14,"yawRate":2,"boostMult":1.7,"boostTime":0.7,"boostCooldown":3.2,"radius":1.8},"ring":{"radius":6.4,"score":100,"timeBonus":1,"comboWindow":7,"comboStep":0.25,"comboMax":3,"gateScore":300,"timeScore":10},"coin":{"score":25,"radius":1.6,"offset":7.5,"time":0.25},"hook":{"range":14,"cooldown":1.6,"whiffCooldown":0.45,"reelSpeed":44,"maxPull":5,"multiBonus":50},"sail":{"rate":1.8,"catchTol":0.45,"stormFloor":0.22,"dodgeTol":0.3},"gust":{"telegraph":1.8,"duration":2.4,"jetBoost":0.4,"jetAccel":10,"jetScore":60,"catchNeed":1,"stormPush":30,"driftDecay":2.2,"dodgeScore":40,"jetTime":1.5,"dodgeTime":1},"windmill":{"radius":2.6,"penaltyTime":1.5,"bounce":9,"cooldown":1},"ai":{"idleP2":1.8,"idleP1":4,"reactDelay":0.35},"stages":[{"name":"Breezy Meadows","rings":7,"spacing":38,"amp":16,"freq":0.9,"phase":0,"time":12,"gustEvery":7,"stormEvery":3,"gustMult":0.8,"windmills":[],"wmOff":2.2,"coinsPerSeg":2},{"name":"Gusty Gorge","rings":8,"spacing":40,"amp":22,"freq":1.1,"phase":0.7,"time":13,"gustEvery":6,"stormEvery":3,"gustMult":1,"windmills":[3,6],"wmOff":2,"coinsPerSeg":2},{"name":"Turbine Alley","rings":9,"spacing":42,"amp":26,"freq":1.25,"phase":1.4,"time":14,"gustEvery":5,"stormEvery":2,"gustMult":1.2,"windmills":[2,4,6,8],"wmOff":2,"coinsPerSeg":3},{"name":"Thunderhead Run","rings":10,"spacing":44,"amp":30,"freq":1.4,"phase":2.1,"time":15,"gustEvery":4.2,"stormEvery":2,"gustMult":1.45,"windmills":[2,3,5,7,9],"wmOff":1.8,"coinsPerSeg":3}]}};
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
