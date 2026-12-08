// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// MIT License - Wishsmith
// Bouncy Castle Siege - web target. P1 aims and charges the plush catapult, P2 slides a spring shield to bank shots.
import * as THREE from './toybox_juice/vendor/three.module.js';
import { GLTFLoader } from './toybox_juice/vendor/GLTFLoader.js';
import * as SkeletonUtils from './toybox_juice/vendor/SkeletonUtils.js';

const P = {"gravity":15,"groundY":0,"ballR":0.32,"diceR":0.42,"vMin":7,"vMax":22,"diceSpeedMul":0.94,"angMin":8,"angMax":80,"angStart":45,"angRate":38,"chargeRate":1.05,"minPower":0.1,"previewPower":0.62,"reload":0.75,"armLen":1.1,"catY":1.25,"catX0":-12.5,"catXMin":-13.2,"catXMax":-9,"catSpeed":4.5,"ballGroundE":0.42,"diceGroundE":0.6,"groundFric":0.86,"maxGroundBounces":3,"settleVy":1.1,"wallE":0.5,"wallDiceE":0.72,"bumperE":1.1,"bumperMinV":9,"backWallX":14.2,"castleX":9.8,"maxAge":14,"shieldY":1.15,"shieldHalf":1.55,"shieldThick":0.24,"shieldMinX":-9,"shieldSpeed":8,"shieldAccel":45,"maxTilt":38,"tiltSpeed":1.8,"shieldE":0.88,"kickE":1.3,"kickMinV":11,"kickTime":0.24,"kickCd":0.6,"targetR":0.62,"pointsTarget":100,"pointsTrophy":300,"diceMul":2,"bankBonus":40,"assistBonus":75,"ammoBonus":50,"comboWindow":5,"comboMax":5,"clearPause":2.8,"introTime":2.2,"humanIdle":4,"aiDecideAt":3.5,"aiAngErr":3,"aiPowErr":0.04,"hintEvery":7,"goldColor":"#fbbf24","levels":[{"name":"Meadow Gate","ammo":9,"shieldX0":-3,"shieldMaxX":6,"targets":[[8.4,1.1],[10.6,2.9],[12.6,1.1],[10.8,5.3,1]],"walls":[],"bumpers":[]},{"name":"Tower Wall","ammo":10,"shieldX0":-3,"shieldMaxX":3,"targets":[[8.2,1.1],[10,2.6],[12.4,1.1],[10.2,4.7],[12.2,5.6,1]],"walls":[[4,5.2,0,3.6]],"bumpers":[[1,4.4,0.6]]},{"name":"Royal Keep","ammo":11,"shieldX0":-4,"shieldMaxX":0,"targets":[[8,1.1],[10.2,1.1],[12.4,2.4],[8.8,3.6],[11,4.4],[9,6.2],[12.2,6.3,1]],"walls":[[1.2,2.4,0,2.8],[6,7.2,0,4.4]],"bumpers":[[3.8,4.2,0.6],[10,7.6,0.6]]}],"hints":["Angle and power: 45 degrees flies farthest!","Steeper angle = higher arc. Lower angle = flatter, faster shot.","Double the launch speed and the shot flies four times as far!","Bounce rule: a ball leaves a surface at the same angle it arrived.","P2: tilt the spring shield to aim the bounce, then kick for extra spring!","Dice blocks bounce livelier and score double. Bank them off walls and bumpers!","Hit targets quickly to build a combo multiplier."]};
const GAME_ID = 'castle_catapult_coop';
const GENRE = 'castle_catapult_coop';
const THEME = {"sky":"#8fd3ff","ground":"#7ccf6a","accent":"#7c3aed"};
const DEG = Math.PI / 180;
const STEP = 1 / 120;

var keys = {};
var S = null;
var aiOn = true, aiAuto = true;
var seen1 = false, seen2 = false, last1 = -99, last2 = -99, clock = 0;
var kickQ = false, prevPadKick = false, endClock = 0, plan = null;
var levelShowUntil = 0, lastHintUntil = 0, seenLastId = 0, errCount = 0;

window.__WISHSMITH_PASSPORT__ = Object.assign(window.__WISHSMITH_PASSPORT__ || {}, {
  schema: 'wishsmith.passport_runtime/1',
  game_id: GAME_ID,
  genre: GENRE,
  getState: function () { try { return snapshot(); } catch (e) { return { game_id: GAME_ID, error: true }; } },
  sendKey: function (code, holdMs) {
    var ms = (holdMs === undefined || holdMs === null) ? 120 : holdMs;
    keyDown(String(code));
    setTimeout(function () { keyUp(String(code)); }, ms);
  }
});

function snapshot() {
  if (!S) return { game_id: GAME_ID, phase: 'loading', score: 0, ai: aiOn, p1: { x: 0, y: 0, z: 0 }, p2: { x: 0, y: 0, z: 0 } };
  return {
    game_id: GAME_ID, genre: GENRE, phase: S.phase, score: S.score, level: S.level + 1, levels: P.levels.length,
    ammo: S.ammo, angle: Math.round(S.cat.ang * 10) / 10, power: Math.round(S.cat.power * 100) / 100,
    targets_left: S.targetsLeft(), combo: S.combo, shield_tilt: S.sh.tilt, ai: aiOn, ai_p1: aiRole1(), ai_p2: aiRole2(),
    p1: { x: S.cat.x, y: P.catY, z: 0 }, p2: { x: S.sh.x, y: P.shieldY, z: 0 }
  };
}

// ---------------------------------------------------------------- audio
var actx = null;
function ensureAudio() {
  try {
    if (!actx) { var AC = window.AudioContext || window.webkitAudioContext; if (AC) actx = new AC(); }
    if (actx && actx.state === 'suspended') actx.resume().catch(function () { });
  } catch (e) { }
}
function tone(f0, f1, dur, type, vol) {
  try {
    if (!actx) return;
    var o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime;
    o.type = type || 'square'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(vol || 0.12, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + dur + 0.02);
  } catch (e) { }
}
function sfx(kind) {
  if (kind === 'fire') { tone(220, 700, 0.18, 'triangle', 0.16); }
  else if (kind === 'hit') { tone(660, 1320, 0.16, 'square', 0.1); setTimeout(function () { tone(880, 1760, 0.14, 'square', 0.08); }, 70); }
  else if (kind === 'spring') { tone(180, 900, 0.22, 'sine', 0.2); }
  else if (kind === 'shield') { tone(300, 520, 0.1, 'triangle', 0.14); }
  else if (kind === 'bumper') { tone(520, 980, 0.12, 'square', 0.1); }
  else if (kind === 'wall') { tone(150, 90, 0.1, 'sawtooth', 0.1); }
  else if (kind === 'ground') { tone(120, 70, 0.09, 'sine', 0.14); }
  else if (kind === 'miss') { tone(260, 120, 0.2, 'sawtooth', 0.07); }
  else if (kind === 'clear' || kind === 'won') { tone(523, 1046, 0.4, 'triangle', 0.18); setTimeout(function () { tone(784, 1568, 0.5, 'triangle', 0.16); }, 170); }
  else if (kind === 'lost') { tone(330, 110, 0.5, 'sawtooth', 0.12); }
  else { tone(440, 220, 0.1, 'sine', 0.08); }
}
function voice(id) { try { const a = new Audio('./voices/opus/' + id + '.ogg'); a.volume = 0.8; a.play().catch(() => {}); } catch (e) {} }

// ---------------------------------------------------------------- input
var P1KEYS = { KeyW: 1, KeyA: 1, KeyS: 1, KeyD: 1, Space: 1 };
var P2KEYS = { ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1, Enter: 1, NumpadEnter: 1 };
function markHuman(code) {
  if (P1KEYS[code]) { seen1 = true; last1 = clock; }
  if (P2KEYS[code]) { seen2 = true; last2 = clock; }
}
function keyDown(code) {
  ensureAudio();
  if (S && S.phase === 'intro') S.start();
  markHuman(code);
  if (code === 'Enter' || code === 'NumpadEnter') kickQ = true;
  if (code === 'Tab') { aiOn = !aiOn; aiAuto = false; if (aiOn) voice('guide_follow'); }
  if (code === 'KeyR') restart();
  if (S && (S.phase === 'won' || S.phase === 'lost') && clock - endClock > 0.8 && (code === 'Space' || code === 'Enter')) restart();
  keys[code] = true;
}
function keyUp(code) { keys[code] = false; }
window.addEventListener('keydown', function (e) {
  if (e.code === 'Tab' || e.code === 'Space' || e.code.indexOf('Arrow') === 0) e.preventDefault();
  if (!e.repeat) keyDown(e.code);
});
window.addEventListener('keyup', function (e) { keyUp(e.code); });
window.addEventListener('blur', function () { keys = {}; });
function aiRole1() { return aiOn && (clock - last1 > P.humanIdle); }
function aiRole2() { return aiOn && (clock - last2 > P.humanIdle); }
function restart() { S.reset(); S.start(); plan = null; rebuildLevel(); endClock = clock; levelShowUntil = clock + 2.2; voice('guide_party_start'); }

function pollPads() {
  var r = { a: { mx: 0, ang: 0, charge: false }, b: { mx: 0, tilt: 0, kick: false } };
  try {
    var pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (var i = 0; i < pads.length; i++) {
      var g = pads[i];
      if (!g || !g.connected) continue;
      var ax = g.axes[0] || 0, ay = g.axes[1] || 0;
      if (Math.abs(ax) < 0.2) ax = 0;
      if (Math.abs(ay) < 0.2) ay = 0;
      if (g.buttons[14] && g.buttons[14].pressed) ax = -1;
      if (g.buttons[15] && g.buttons[15].pressed) ax = 1;
      if (g.buttons[12] && g.buttons[12].pressed) ay = -1;
      if (g.buttons[13] && g.buttons[13].pressed) ay = 1;
      var a = !!(g.buttons[0] && g.buttons[0].pressed);
      if (i % 2 === 0) { r.a.mx = ax; r.a.ang = -ay; r.a.charge = r.a.charge || a; }
      else { r.b.mx = ax; r.b.tilt = -ay; r.b.kick = r.b.kick || a; }
      if (ax !== 0 || ay !== 0 || a) {
        if (S && S.phase === 'intro') S.start();
        if (i % 2 === 0) { seen1 = true; last1 = clock; } else { seen2 = true; last2 = clock; }
      }
    }
  } catch (e) { }
  return r;
}

// ---------------------------------------------------------------- simulation
// ==SIM_BEGIN==
// Fixed-step siege simulation (shared rules with the Godot build). World: x right, y up, plane z = 0.
function createSim(P) {
  var DEG = Math.PI / 180;
  var S = { P: P, events: [] };
  var seed = 20241;
  var pid = 1;
  function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function ev(t, o) { o = o || {}; o.t = t; S.events.push(o); }
  S.reset = function () {
    S.score = 0; S.combo = 0; S.comboT = -99; S.maxCombo = 0; S.time = 0; S.introT = 0; S.phase = 'intro'; S.shotsTotal = 0;
    S.hitsTotal = 0; S.last = null; S.endT = 0;
    S.loadLevel(0);
  };
  S.start = function () { if (S.phase === 'intro') { S.phase = 'play'; ev('start'); } };
  S.loadLevel = function (i) {
    var L = P.levels[i];
    S.level = i; S.L = L; S.ammo = L.ammo; S.shots = 0; S.projs = []; S.clearT = 0;
    S.targets = L.targets.map(function (t, k) { return { x: t[0], y: t[1], r: P.targetR * (t[2] ? 1.25 : 1), trophy: !!t[2], down: false, pop: 0, id: k }; });
    S.walls = L.walls.map(function (w) { return { x0: w[0], x1: w[1], y0: w[2], y1: w[3] }; });
    S.walls.push({ x0: P.backWallX, x1: P.backWallX + 1.2, y0: -1, y1: 12 });
    S.bumpers = L.bumpers.map(function (b) { return { x: b[0], y: b[1], r: b[2], pop: 0 }; });
    S.cat = { x: P.catX0, ang: P.angStart, power: 0, dir: 1, charging: false, cd: 0.4, kind: 0, lastPower: P.previewPower, recoil: 0 };
    S.sh = { x: L.shieldX0, vx: 0, tilt: 0.25, kick: 0, kcd: 0 };
    S.planned = {};
  };
  function newProj(x, y, vx, vy, kind) {
    return { id: pid++, x: x, y: y, vx: vx, vy: vy, kind: kind, age: 0, gb: 0, banks: 0, hits: 0, shield: false, alive: true, sx: x };
  }
  function bounce(p, nx, ny, e, svx) {
    var rx = p.vx - svx, ry = p.vy;
    var vn = rx * nx + ry * ny;
    if (vn < 0) {
      rx -= (1 + e) * vn * nx; ry -= (1 + e) * vn * ny;
      p.vx = rx + svx; p.vy = ry;
      return true;
    }
    return false;
  }
  function stepProj(p, dt, pv) {
    var r = p.kind ? P.diceR : P.ballR;
    p.vy -= P.gravity * dt;
    p.x += p.vx * dt; p.y += p.vy * dt; p.age += dt;
    if (p.y - r < P.groundY) {
      p.y = P.groundY + r;
      if (p.vy < 0) {
        p.vy = -p.vy * (p.kind ? P.diceGroundE : P.ballGroundE); p.vx *= P.groundFric; p.gb++;
        if (!pv) {
          if (p.gb === 1) S.last = { ang: S.shotAng, pow: S.shotPow, range: p.x - p.sx, kind: p.kind, id: p.id };
          ev('ground', { x: p.x, y: p.y, gb: p.gb });
        }
        if (p.gb >= P.maxGroundBounces || Math.abs(p.vy) < P.settleVy) p.alive = false;
      }
    }
    var i, w, d2, cx, cy, dx, dy, d, nx, ny;
    for (i = 0; i < S.walls.length; i++) {
      w = S.walls[i];
      cx = clamp(p.x, w.x0, w.x1); cy = clamp(p.y, w.y0, w.y1);
      dx = p.x - cx; dy = p.y - cy; d2 = dx * dx + dy * dy;
      if (d2 < r * r) {
        if (d2 > 1e-8) { d = Math.sqrt(d2); nx = dx / d; ny = dy / d; p.x = cx + nx * r; p.y = cy + ny * r; }
        else {
          var m = Math.min(p.x - w.x0, w.x1 - p.x, p.y - w.y0, w.y1 - p.y);
          if (m === p.x - w.x0) { nx = -1; ny = 0; p.x = w.x0 - r; }
          else if (m === w.x1 - p.x) { nx = 1; ny = 0; p.x = w.x1 + r; }
          else if (m === p.y - w.y0) { nx = 0; ny = -1; p.y = w.y0 - r; }
          else { nx = 0; ny = 1; p.y = w.y1 + r; }
        }
        if (bounce(p, nx, ny, p.kind ? P.wallDiceE : P.wallE, 0)) { p.banks++; if (!pv) ev('wall', { x: p.x, y: p.y }); }
      }
    }
    for (i = 0; i < S.bumpers.length; i++) {
      var b = S.bumpers[i];
      dx = p.x - b.x; dy = p.y - b.y; d = Math.sqrt(dx * dx + dy * dy);
      if (d < r + b.r && d > 1e-6) {
        nx = dx / d; ny = dy / d; p.x = b.x + nx * (r + b.r); p.y = b.y + ny * (r + b.r);
        if (bounce(p, nx, ny, P.bumperE, 0)) {
          var sp = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
          if (sp < P.bumperMinV && sp > 1e-6) { p.vx *= P.bumperMinV / sp; p.vy *= P.bumperMinV / sp; }
          p.banks++;
          if (!pv) { b.pop = 0.3; ev('bumper', { x: p.x, y: p.y }); }
        }
      }
    }
    var sh = (pv && pv.sh) ? pv.sh : S.sh;
    if (!(pv && pv.noShield)) {
      var H = P.shieldHalf, a = -sh.tilt * P.maxTilt * DEG, tx = Math.cos(a), ty = Math.sin(a);
      var ax = sh.x - tx * H, ay = P.shieldY - ty * H;
      var s = clamp((p.x - ax) * tx + (p.y - ay) * ty, 0, 2 * H);
      cx = ax + tx * s; cy = ay + ty * s;
      dx = p.x - cx; dy = p.y - cy; d = Math.sqrt(dx * dx + dy * dy);
      if (d < r + P.shieldThick * 0.5) {
        if (d > 1e-6) { nx = dx / d; ny = dy / d; } else { nx = -ty; ny = tx; }
        p.x = cx + nx * (r + P.shieldThick * 0.5); p.y = cy + ny * (r + P.shieldThick * 0.5);
        var kicking = sh.kick > 0;
        if (bounce(p, nx, ny, kicking ? P.kickE : P.shieldE, sh.vx)) {
          if (kicking) {
            var vo = p.vx * nx + p.vy * ny;
            if (vo < P.kickMinV) { p.vx += (P.kickMinV - vo) * nx; p.vy += (P.kickMinV - vo) * ny; }
          }
          p.banks++; p.shield = true;
          if (!pv) ev(kicking ? 'spring' : 'shield', { x: p.x, y: p.y });
        }
      }
    }
    for (i = 0; i < S.targets.length; i++) {
      var t = S.targets[i];
      if (t.down) continue;
      dx = p.x - t.x; dy = p.y - t.y; d = Math.sqrt(dx * dx + dy * dy);
      if (pv && pv.measure) {
        if (d < pv.minD) pv.minD = d;
        if (d < r + t.r && !pv.hit[i]) { pv.hit[i] = 1; pv.nh++; if (t.trophy) pv.nh += 0.5; }
      } else if (!pv && d < r + t.r) {
        hitTarget(p, t);
      }
    }
    if (p.x < -18 || p.x > 19 || p.y > 45 || p.age > P.maxAge) p.alive = false;
  }
  function hitTarget(p, t) {
    t.down = true; t.pop = 1; p.hits++; S.hitsTotal++;
    S.combo = (S.time - S.comboT <= P.comboWindow && S.combo > 0) ? S.combo + 1 : 1;
    S.comboT = S.time; if (S.combo > S.maxCombo) S.maxCombo = S.combo;
    var mult = Math.min(P.comboMax, 1 + 0.5 * (S.combo - 1));
    var pts = Math.round((t.trophy ? P.pointsTrophy : P.pointsTarget) * mult * (p.kind ? P.diceMul : 1));
    pts += P.bankBonus * Math.min(p.banks, 3) + (p.shield ? P.assistBonus : 0);
    S.score += pts;
    ev('hit', { x: t.x, y: t.y, pts: pts, combo: S.combo, trophy: t.trophy, banks: p.banks, assist: p.shield, kind: p.kind });
    p.vx *= 0.8;
  }
  function fire(pow) {
    var c = S.cat, a = c.ang * DEG;
    var v = (P.vMin + (P.vMax - P.vMin) * pow) * (c.kind ? P.diceSpeedMul : 1);
    var p = newProj(c.x + Math.cos(a) * P.armLen, P.catY + Math.sin(a) * P.armLen, Math.cos(a) * v, Math.sin(a) * v, c.kind);
    S.shotAng = c.ang; S.shotPow = pow;
    S.projs.push(p); S.ammo--; S.shots++; S.shotsTotal++;
    c.lastPower = pow; c.power = 0; c.dir = 1; c.charging = false; c.cd = P.reload; c.recoil = 1;
    c.kind = S.shots % 2;
    ev('fire', { kind: p.kind, ang: S.shotAng, pow: pow });
  }
  S.preview = function (ang, pow, kind, o) {
    var a = ang * DEG, v = (P.vMin + (P.vMax - P.vMin) * pow) * (kind ? P.diceSpeedMul : 1);
    var p = newProj(S.cat.x + Math.cos(a) * P.armLen, P.catY + Math.sin(a) * P.armLen, Math.cos(a) * v, Math.sin(a) * v, kind);
    return S.runPreview(p, o);
  };
  S.runPreview = function (p, o) {
    var pv = { noShield: !!o.noShield, measure: !!o.measure, hit: {}, nh: 0, minD: 1e9, pts: [], sh: o.sh || null, gb0: o.untilGround ? 1 : 99 };
    var n = o.maxSteps || 240, dt = o.dt || (1 / 60);
    for (var i = 0; i < n && p.alive; i++) {
      stepProj(p, dt, pv);
      if (o.every && i % o.every === 0) pv.pts.push(p.x, p.y);
      if (p.gb >= pv.gb0) break;
    }
    pv.end = p;
    return pv;
  };
  // Buddy brain 1: brute-force the best (angle, power) with the same physics.
  S.plan = function () {
    var best = null, kind = S.cat.kind;
    for (var ang = P.angMin + 4; ang <= P.angMax - 2; ang += 3) {
      for (var pw = 0.3; pw <= 1.001; pw += 0.05) {
        var pv = S.preview(ang, pw, kind, { noShield: true, measure: true, maxSteps: 330 });
        var sc = pv.nh * 100 - pv.minD + rnd() * 0.6;
        if (!best || sc > best.sc) best = { sc: sc, ang: ang, pow: pw, nh: pv.nh };
      }
    }
    if (best) {
      best.ang = clamp(best.ang + (rnd() - 0.5) * P.aiAngErr, P.angMin, P.angMax);
      best.pow = clamp(best.pow + (rnd() - 0.5) * P.aiPowErr, 0.12, 1);
    }
    return best;
  };
  // Buddy brain 2: park the shield under the falling shot and pick the tilt that banks it into targets.
  S.ai2 = function () {
    var inp = { mx: 0, tilt: 0, kick: false }, sh = S.sh, g = P.gravity, bt = 1e9, bp = null, bx = 0;
    for (var i = 0; i < S.projs.length; i++) {
      var p = S.projs[i];
      var disc = p.vy * p.vy + 2 * g * (p.y - P.shieldY);
      if (disc < 0) continue;
      var t = (p.vy + Math.sqrt(disc)) / g;
      if (t < 0.03) continue;
      var x = p.x + p.vx * t;
      if (x > P.shieldMinX - 0.6 && x < S.L.shieldMaxX + 0.6 && t < bt) { bt = t; bp = p; bx = x; }
    }
    var goal = S.L.shieldX0, wantTilt = 0.3;
    if (bp) {
      goal = clamp(bx, P.shieldMinX, S.L.shieldMaxX);
      if (S.planned[bp.id] === undefined) {
        var bestT = 0.3, bestS = -1e9;
        for (var tl = -0.5; tl <= 1.001; tl += 0.25) {
          var q = { id: 0, x: bp.x, y: bp.y, vx: bp.vx, vy: bp.vy, kind: bp.kind, age: bp.age, gb: 0, banks: 0, hits: 0, shield: false, alive: true, sx: bp.x };
          var pv = S.runPreview(q, { measure: true, maxSteps: 300, sh: { x: goal, vx: 0, tilt: tl, kick: 1 } });
          var sc = pv.nh * 100 - pv.minD;
          if (sc > bestS) { bestS = sc; bestT = tl; }
        }
        S.planned[bp.id] = bestT;
      }
      wantTilt = S.planned[bp.id];
      inp.kick = bt < P.kickTime * 0.8 && Math.abs(bx - sh.x) < P.shieldHalf;
    }
    inp.mx = clamp((goal - sh.x) * 2.5, -1, 1);
    inp.tilt = clamp((wantTilt - sh.tilt) * 4, -1, 1);
    return inp;
  };
  S.step = function (dt, i1, i2) {
    S.time += dt;
    var c = S.cat, sh = S.sh, i;
    if (S.phase === 'intro') {
      S.introT += dt;
      if (S.introT >= P.introTime) S.start();
      return;
    }
    if (S.combo > 0 && S.time - S.comboT > P.comboWindow) S.combo = 0;
    var live = (S.phase === 'play');
    if (live) {
      c.x = clamp(c.x + i1.mx * P.catSpeed * dt, P.catXMin, P.catXMax);
      c.ang = clamp(c.ang + i1.ang * P.angRate * dt, P.angMin, P.angMax);
      c.cd -= dt;
      if (c.charging) {
        if (i1.charge) {
          c.power += c.dir * P.chargeRate * dt;
          if (c.power >= 1) { c.power = 1; c.dir = -1; }
          if (c.power <= 0) { c.power = 0; c.dir = 1; }
        } else if (c.power >= P.minPower) fire(c.power);
        else { c.charging = false; c.power = 0; c.dir = 1; }
      } else if (i1.charge && c.cd <= 0 && S.ammo > 0) { c.charging = true; c.power = 0; c.dir = 1; }
      var tvx = i2.mx * P.shieldSpeed, dv = tvx - sh.vx, ma = P.shieldAccel * dt;
      sh.vx += clamp(dv, -ma, ma);
      var nx = clamp(sh.x + sh.vx * dt, P.shieldMinX, S.L.shieldMaxX);
      if (nx !== sh.x + sh.vx * dt) sh.vx = 0;
      sh.x = nx;
      sh.tilt = clamp(sh.tilt + i2.tilt * P.tiltSpeed * dt, -1, 1);
      sh.kcd -= dt;
      if (i2.kick && sh.kcd <= 0) { sh.kick = P.kickTime; sh.kcd = P.kickCd; ev('kick', { x: sh.x }); }
    }
    if (c.recoil > 0) c.recoil = Math.max(0, c.recoil - dt * 4);
    if (sh.kick > 0) sh.kick -= dt;
    for (i = 0; i < S.projs.length; i++) stepProj(S.projs[i], dt, null);
    for (i = S.projs.length - 1; i >= 0; i--) {
      var p = S.projs[i];
      if (!p.alive) {
        if (p.hits === 0) { S.combo = 0; ev('miss', { x: p.x, y: p.y }); }
        delete S.planned[p.id];
        ev('end', { hits: p.hits, id: p.id });
        S.projs.splice(i, 1);
      }
    }
    for (i = 0; i < S.targets.length; i++) if (S.targets[i].pop > 0) S.targets[i].pop = Math.max(0, S.targets[i].pop - dt * 2.5);
    for (i = 0; i < S.bumpers.length; i++) if (S.bumpers[i].pop > 0) S.bumpers[i].pop -= dt;
    if (S.phase === 'play') {
      var left = 0;
      for (i = 0; i < S.targets.length; i++) if (!S.targets[i].down) left++;
      if (left === 0) {
        var bonus = S.ammo * P.ammoBonus;
        S.score += bonus; S.phase = 'clear'; S.clearT = P.clearPause;
        ev('clear', { level: S.level, bonus: bonus });
      } else if (S.ammo <= 0 && S.projs.length === 0 && !c.charging) {
        S.phase = 'lost'; S.endT = S.time; ev('lost', {});
      }
    } else if (S.phase === 'clear') {
      S.clearT -= dt;
      if (S.clearT <= 0) {
        if (S.level + 1 < P.levels.length) { S.loadLevel(S.level + 1); S.phase = 'play'; ev('level', { level: S.level }); }
        else { S.phase = 'won'; S.endT = S.time; ev('won', {}); }
      }
    }
  };
  S.targetsLeft = function () { var n = 0; for (var i = 0; i < S.targets.length; i++) if (!S.targets[i].down) n++; return n; };
  S.reset();
  return S;
}
// ==SIM_END==


function ai1() {
  var c = S.cat, inp = { mx: 0, ang: 0, charge: false };
  if (S.phase !== 'play') { plan = null; return inp; }
  if (!plan && c.cd <= 0 && S.ammo > 0 && !c.charging) plan = S.plan();
  if (!plan) return inp;
  var da = plan.ang - c.ang;
  if (Math.abs(da) > 0.7) inp.ang = da > 0 ? 1 : -1;
  else if (c.charging && c.power >= plan.pow) { inp.charge = false; plan = null; }
  else inp.charge = true;
  return inp;
}

var in1 = { mx: 0, ang: 0, charge: false }, in2 = { mx: 0, tilt: 0, kick: false };
function gatherInputs() {
  var pad = pollPads();
  var k = keys;
  var h1 = { mx: (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0), ang: (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0), charge: !!k.Space };
  var h2 = { mx: (k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0), tilt: (k.ArrowUp ? 1 : 0) - (k.ArrowDown ? 1 : 0) };
  if (pad.a.mx) h1.mx = pad.a.mx;
  if (pad.a.ang) h1.ang = pad.a.ang;
  h1.charge = h1.charge || pad.a.charge;
  if (pad.b.mx) h2.mx = pad.b.mx;
  if (pad.b.tilt) h2.tilt = pad.b.tilt;
  if (pad.b.kick && !prevPadKick) kickQ = true;
  prevPadKick = pad.b.kick;
  if (h1.mx || h1.ang || h1.charge) { seen1 = true; last1 = clock; }
  if (h2.mx || h2.tilt) { seen2 = true; last2 = clock; }
  if (aiAuto && clock > P.aiDecideAt) { aiAuto = false; if (seen1 && seen2) aiOn = false; }
  in1 = aiRole1() ? ai1() : h1;
  in2 = aiRole2() ? S.ai2() : { mx: h2.mx, tilt: h2.tilt, kick: false };
}

// ---------------------------------------------------------------- renderer + scene
const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(1280, 720, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color(THEME.sky);
scene.fog = new THREE.Fog(new THREE.Color(THEME.sky).lerp(new THREE.Color(0xffffff), 0.5), 60, 140);
const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 300);
camera.position.set(0, 7.4, 27);
camera.lookAt(0, 4.6, 0);
scene.add(new THREE.HemisphereLight(0xcfe8ff, 0x7fbf6a, 1.0));
const sun = new THREE.DirectionalLight(0xfff0cf, 2.6);
sun.position.set(-10, 20, 16);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -22; sun.shadow.camera.right = 22; sun.shadow.camera.top = 16; sun.shadow.camera.bottom = -6;
sun.shadow.camera.near = 1; sun.shadow.camera.far = 70;
scene.add(sun);
const rim = new THREE.DirectionalLight(0xffb27a, 1.3);
rim.position.set(14, 10, -16);
scene.add(rim);

function stdMat(color, rough) { return new THREE.MeshStandardMaterial({ color: color, roughness: rough === undefined ? 0.8 : rough, metalness: 0.03 }); }
function addMesh(parent, geo, color, x, y, z, rough) {
  var m = new THREE.Mesh(geo, stdMat(color, rough));
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  parent.add(m);
  return m;
}
const GOLD = new THREE.Color(P.goldColor), ACC = new THREE.Color(THEME.accent);
const G_BOX = new THREE.BoxGeometry(1, 1, 1), G_SPH = new THREE.SphereGeometry(1, 20, 14), G_CYL = new THREE.CylinderGeometry(1, 1, 1, 24);

function buildWorld() {
  var gr = addMesh(scene, G_BOX, THEME.ground, 0, -0.5, 2, 0.95); gr.scale.set(80, 1, 24);
  for (var i = 0; i < 12; i++) {
    var st = addMesh(scene, G_BOX, new THREE.Color(THEME.ground).lerp(new THREE.Color(0xffffff), 0.12), 0, 0.01, -8 + i * 2.2, 0.95);
    st.scale.set(80, 0.02, 1.1); st.castShadow = false;
  }
  var lane = addMesh(scene, G_BOX, 0xd9c7a0, 0, 0.03, 0, 0.9); lane.scale.set(34, 0.04, 2.6); lane.castShadow = false;
  for (var h = 0; h < 5; h++) {
    var hill = addMesh(scene, G_SPH, new THREE.Color(THEME.ground).lerp(new THREE.Color(0x2a9d6f), 0.35), -30 + h * 15, -5, -30 - (h % 2) * 6, 1);
    hill.scale.set(11, 9, 8); hill.castShadow = false;
  }
  for (var c = 0; c < 6; c++) {
    var cl = new THREE.Group();
    for (var j = 0; j < 4; j++) { var b = addMesh(cl, G_SPH, 0xffffff, j * 1.3 - 2, (j % 2) * 0.5, 0, 1); b.scale.set(1.5, 1.1, 1); b.castShadow = false; }
    cl.position.set(-34 + c * 13, 13 + (c % 3) * 2.4, -26); cl.userData.sp = 0.25 + (c % 3) * 0.1;
    scene.add(cl); clouds.push(cl);
  }
  for (var f = 0; f < 2; f++) {
    var px = f ? 6.5 : -7.0;
    var pole = addMesh(scene, G_CYL, 0xe5e7eb, px, 3, -2.2, 0.5); pole.scale.set(0.07, 6, 0.07);
    var fl = addMesh(scene, G_BOX, f ? GOLD : ACC, px + 0.55, 5.4, -2.2, 0.7); fl.scale.set(1.1, 0.7, 0.05);
    pennants.push(fl);
  }
}
var clouds = [], pennants = [];

// Backdrop castle + rampart (procedural first, GLB replaces the fallback when it loads)
const castle = new THREE.Group();
function buildCastle() {
  var fb = new THREE.Group();
  addMesh(fb, G_BOX, 0xd8d4e8, 0, 3, 0, 0.9).scale.set(7.4, 6, 2.6);
  for (var i = 0; i < 6; i++) addMesh(fb, G_BOX, 0xcbc6e0, -3.2 + i * 1.28, 6.3, 0.9, 0.9).scale.set(0.7, 0.7, 0.7);
  [-3.9, 3.9].forEach(function (tx) {
    addMesh(fb, G_CYL, 0xe4e0f2, tx, 4, 0.2, 0.9).scale.set(1.1, 8, 1.1);
    var roof = addMesh(fb, new THREE.ConeGeometry(1.5, 1.8, 14), ACC, tx, 8.9, 0.2, 0.7);
  });
  addMesh(fb, G_BOX, 0x6d28d9, 0, 1.1, 1.35, 0.8).scale.set(1.6, 2.2, 0.15);
  castle.userData.fb = fb; castle.add(fb);
  castle.position.set(P.castleX, 0, -4.2);
  scene.add(castle);
  var ramp = addMesh(scene, G_BOX, 0x9d8cd6, P.backWallX + 0.6, 4.6, -0.2, 0.9); ramp.scale.set(1.2, 11.2, 3.2);
  var cap = addMesh(scene, G_BOX, GOLD, P.backWallX + 0.6, 10.3, -0.2, 0.4); cap.scale.set(1.5, 0.35, 3.5);
}

// ---------------------------------------------------------------- GLB helpers (frame 1 is procedural)
const loader = new GLTFLoader();
const glbSrc = {}, glbWait = {};
function loadGltf(id) {
  if (!glbWait[id]) glbWait[id] = new Promise(function (res) {
    try { loader.load('./assets/' + id + '.glb', function (g) { glbSrc[id] = g; res(g); }, undefined, function () { res(null); }); } catch (e) { res(null); }
  });
  return glbWait[id];
}
function useGlb(id, cb) {
  if (glbSrc[id]) { try { cb(glbSrc[id]); } catch (e) { } return; }
  loadGltf(id).then(function (g) { if (g) { try { cb(g); } catch (e) { } } });
}
function fitModel(src, o) {
  var m = SkeletonUtils.clone(src.scene);
  var box = new THREE.Box3().setFromObject(m), sz = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  var s = o.w ? o.w / Math.max(sz.x, 0.01) : o.h / Math.max(sz.y, 0.01);
  m.scale.multiplyScalar(s);
  m.position.set(-c.x * s, -box.min.y * s, -c.z * s);
  m.traverse(function (n) { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
  var holder = new THREE.Group();
  holder.add(m);
  return holder;
}
function playClip(a, names) {
  if (!a.mixer || !a.clips) return;
  for (var i = 0; i < names.length; i++) {
    for (var j = 0; j < a.clips.length; j++) {
      if (a.clips[j].name.toLowerCase().indexOf(names[i]) >= 0) {
        if (a.cur !== a.clips[j].name) {
          if (a.act) a.act.fadeOut(0.15);
          a.act = a.mixer.clipAction(a.clips[j]); a.act.reset().fadeIn(0.15).play(); a.cur = a.clips[j].name;
        }
        return;
      }
    }
  }
}

// ---------------------------------------------------------------- actors
const cat = new THREE.Group(), arm = new THREE.Group(), knight = { root: new THREE.Group(), fb: null, mixer: null, clips: null, cur: '', act: null };
var meterFill = null, meterFrame = null;
function buildCatapult() {
  addMesh(cat, G_BOX, 0x92400e, 0, 0.45, 0, 0.85).scale.set(1.8, 0.35, 1.0);
  [-0.6, 0.6].forEach(function (wx) {
    var w = addMesh(cat, G_CYL, 0x7c2d12, wx, 0.3, 0.55, 0.8); w.scale.set(0.32, 0.12, 0.32); w.rotation.x = Math.PI / 2;
  });
  addMesh(cat, G_BOX, 0x92400e, 0, 0.95, 0, 0.85).scale.set(0.3, 1.0, 0.8);
  var bar = addMesh(arm, G_BOX, 0xd97706, 0.3, 0, 0, 0.7); bar.scale.set(1.9, 0.14, 0.26);
  var cup = addMesh(arm, G_SPH, 0xfb7185, P.armLen, 0.05, 0, 0.95); cup.scale.set(0.3, 0.22, 0.3);
  var wgt = addMesh(arm, G_BOX, 0x7c3aed, -0.62, 0, 0, 0.6); wgt.scale.set(0.32, 0.32, 0.4);
  arm.position.set(0, P.catY - 0.35, 0);
  cat.add(arm);
  scene.add(cat);
  var kf = new THREE.Group();
  addMesh(kf, G_CYL, 0x94a3b8, 0, 0.6, 0, 0.5).scale.set(0.38, 1.2, 0.38);
  addMesh(kf, G_SPH, 0xf1f5f9, 0, 1.45, 0, 0.5).scale.set(0.34, 0.34, 0.34);
  addMesh(kf, G_BOX, ACC, 0, 1.78, 0, 0.5).scale.set(0.12, 0.32, 0.12);
  knight.fb = kf; knight.root.add(kf); scene.add(knight.root);
  useGlb('anim_hero_knight', function (g) {
    var h = fitModel(g, { h: 1.9 });
    h.rotation.y = Math.PI / 2 * 0.6;
    knight.root.add(h); kf.visible = false;
    knight.mixer = new THREE.AnimationMixer(h); knight.clips = g.animations; playClip(knight, ['idle']);
  });
  meterFrame = addMesh(scene, G_BOX, 0x312e81, 0, 1.9, 0.3, 0.6); meterFrame.scale.set(0.5, 3.1, 0.12);
  meterFill = addMesh(scene, G_BOX, 0x22c55e, 0, 1.9, 0.4, 0.5); meterFill.castShadow = false;
  var cannon = new THREE.Group();
  addMesh(cannon, G_CYL, ACC, 0, 0.55, 0, 0.6).scale.set(0.45, 1.1, 0.45);
  addMesh(cannon, G_CYL, GOLD, 0, 1.15, 0, 0.4).scale.set(0.55, 0.12, 0.55);
  cannon.position.set(-15.2, 0, -0.6); cannon.userData.fb = cannon.children.slice();
  scene.add(cannon); cannonRoot = cannon;
  useGlb('party_cannon_confetti', function (g) { var m = fitModel(g, { h: 1.6 }); m.rotation.y = Math.PI * 0.5; cannon.add(m); cannon.userData.fb.forEach(function (n) { n.visible = false; }); });
  useGlb('golf_castle_arch', function (g) { [-6.5, 2.5].forEach(function (ax, i) { var m = fitModel(g, { h: 2.9 }); m.position.set(ax, 0, -3.0 - i * 0.6); scene.add(m); }); });
}
var cannonRoot = null;

const shield = { root: new THREE.Group(), plank: new THREE.Group(), spring: new THREE.Group(), pad: null, griffin: new THREE.Group(), mixer: null };
function buildShield() {
  var L = P.shieldHalf * 2;
  addMesh(shield.plank, G_BOX, 0x7c3aed, 0, 0, 0, 0.5).scale.set(L, P.shieldThick, 0.9);
  addMesh(shield.plank, G_BOX, GOLD, 0, 0.0, 0.46, 0.4).scale.set(L + 0.1, P.shieldThick + 0.04, 0.06);
  [-1, 1].forEach(function (sx) { addMesh(shield.plank, G_SPH, GOLD, sx * P.shieldHalf, 0, 0, 0.4).scale.set(0.22, 0.22, 0.45); });
  var pad = addMesh(shield.spring, G_CYL, 0xf43f5e, 0, 0.5, 0, 0.6); pad.scale.set(0.45, 0.8, 0.45);
  shield.pad = pad;
  var gfb = addMesh(shield.griffin, G_SPH, 0xfbbf24, 0, 0.4, 0, 0.7); gfb.scale.set(0.38, 0.34, 0.34);
  shield.griffin.position.set(0, P.shieldThick * 0.5, 0);
  shield.plank.add(shield.griffin);
  shield.root.add(shield.plank); scene.add(shield.root); scene.add(shield.spring);
  useGlb('anim_plat_spring_bounce', function (g) {
    var m = fitModel(g, { h: P.shieldY - 0.1 }); shield.spring.add(m); pad.visible = false; shield.pad = m;
  });
  useGlb('creature_griffin_cub', function (g) {
    var m = fitModel(g, { h: 0.95 }); shield.griffin.add(m); gfb.visible = false;
    if (g.animations && g.animations.length) { shield.mixer = new THREE.AnimationMixer(m); shield.mixer.clipAction(g.animations[0]).play(); }
  });
}

// ---------------------------------------------------------------- level objects
var levelGroup = null, tMeshes = [], bMeshes = [], wMeshes = [];
function rebuildLevel() {
  if (levelGroup) scene.remove(levelGroup);
  levelGroup = new THREE.Group(); tMeshes = []; bMeshes = []; wMeshes = [];
  S.walls.forEach(function (w, i) {
    if (i === S.walls.length - 1) return;
    var g = new THREE.Group(), W = w.x1 - w.x0, H = w.y1 - w.y0;
    addMesh(g, G_BOX, 0xc4b5fd, (w.x0 + w.x1) / 2, H / 2, 0, 0.85).scale.set(W, H, 1.6);
    addMesh(g, G_BOX, GOLD, (w.x0 + w.x1) / 2, H + 0.1, 0, 0.4).scale.set(W + 0.15, 0.2, 1.75);
    for (var k = 0; k < 3; k++) addMesh(g, G_BOX, 0xddd6fe, w.x0 + (k + 0.5) * W / 3, H + 0.45, 0, 0.8).scale.set(W / 4.5, 0.4, 1.3);
    levelGroup.add(g);
  });
  S.bumpers.forEach(function (b) {
    var g = new THREE.Group();
    var body = addMesh(g, G_CYL, ACC, 0, 0, 0, 0.35); body.scale.set(b.r, 0.9, b.r); body.rotation.x = Math.PI / 2;
    var ring = addMesh(g, new THREE.TorusGeometry(b.r, 0.08, 8, 24), GOLD, 0, 0, 0.46, 0.3);
    g.position.set(b.x, b.y, 0); levelGroup.add(g); bMeshes.push(g);
  });
  S.targets.forEach(function (t) {
    var g = new THREE.Group(), fb = new THREE.Group();
    var cols = t.trophy ? [0xfbbf24, 0xfef3c7] : [0xf8fafc, 0xa855f7, 0xfbbf24];
    if (t.trophy) {
      addMesh(fb, G_CYL, 0xfbbf24, 0, 0.1, 0, 0.3).scale.set(0.55, 0.16, 0.55);
      addMesh(fb, G_CYL, 0xfbbf24, 0, 0.55, 0, 0.3).scale.set(0.2, 0.6, 0.2);
      addMesh(fb, new THREE.ConeGeometry(0.7, 0.8, 18, 1, true), 0xfde047, 0, 1.15, 0, 0.3);
      fb.position.y = -0.5;
    } else {
      for (var i = 0; i < 3; i++) { var d = addMesh(fb, G_CYL, cols[i], 0, 0, 0.05 * i, 0.4); d.scale.set(t.r * (1 - i * 0.3), 0.12, t.r * (1 - i * 0.3)); d.rotation.x = Math.PI / 2; }
    }
    g.add(fb); g.userData.fb = fb; g.position.set(t.x, t.y, 0.2);
    levelGroup.add(g); tMeshes.push(g);
    if (t.trophy) useGlb('party_trophy_cup', function (gl) { if (!g.parent) return; var m = fitModel(gl, { h: 1.5 }); m.position.y = -0.7; g.add(m); fb.visible = false; });
  });
  scene.add(levelGroup);
}

// projectiles, arc, vfx
const projPool = [], arcDots = [], fx = [];
function buildProjectiles() {
  for (var i = 0; i < 8; i++) {
    var g = new THREE.Group();
    var ball = addMesh(g, G_SPH, 0xfb7185, 0, 0, 0, 0.9); ball.scale.set(P.ballR, P.ballR, P.ballR);
    var dice = new THREE.Group();
    var db = addMesh(dice, G_BOX, 0xf8fafc, 0, 0, 0, 0.5); db.scale.set(P.diceR * 1.7, P.diceR * 1.7, P.diceR * 1.7);
    [[0.43, 0, 0], [0, 0.43, 0], [0, 0, 0.43]].forEach(function (o) { var pip = addMesh(dice, G_SPH, 0x6d28d9, o[0] * P.diceR * 1.7, o[1] * P.diceR * 1.7, o[2] * P.diceR * 1.7, 0.5); pip.scale.setScalar(0.09); });
    g.add(dice); g.visible = false;
    scene.add(g);
    var e = { g: g, ball: ball, dice: dice, glb: null };
    projPool.push(e);
    useGlb('party_dice_block', function (gl) { if (!e.glb) { e.glb = fitModel(gl, { h: P.diceR * 2 }); e.glb.position.y = -P.diceR; e.glb.visible = false; g.add(e.glb); } });
  }
  for (var k = 0; k < 40; k++) {
    var dot = addMesh(scene, G_SPH, 0xfde047, 0, 0, 0.3, 0.4); dot.scale.setScalar(0.1); dot.castShadow = false; dot.visible = false; arcDots.push(dot);
  }
}
function makeStarTexture() {
  var c = document.createElement('canvas'); c.width = c.height = 64;
  var x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,240,180,0.8)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
const starTex = makeStarTexture();
for (var fi = 0; fi < 140; fi++) {
  var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
  sp.visible = false; scene.add(sp); fx.push({ sp: sp, life: 0, max: 1, vx: 0, vy: 0, size: 1 });
}
function burst(x, y, color, n, speed, size) {
  var col = new THREE.Color(color), made = 0;
  for (var i = 0; i < fx.length && made < n; i++) {
    var f = fx[i];
    if (f.life > 0) continue;
    var a = Math.random() * Math.PI * 2, v = speed * (0.4 + Math.random() * 0.8);
    f.life = f.max = 0.5 + Math.random() * 0.5; f.vx = Math.cos(a) * v; f.vy = Math.sin(a) * v + 2; f.size = size * (0.6 + Math.random() * 0.8);
    f.sp.position.set(x, y, 0.8); f.sp.material.color.copy(col); f.sp.visible = true; made++;
  }
}
function confetti(x, y) {
  var cols = [0xfbbf24, 0xa855f7, 0xfb7185, 0x38bdf8, 0x4ade80];
  for (var i = 0; i < 5; i++) burst(x, y, cols[i], 14, 11, 0.5);
}
function updateFx(dt) {
  for (var i = 0; i < fx.length; i++) {
    var f = fx[i];
    if (f.life <= 0) continue;
    f.life -= dt; f.vy -= 9 * dt;
    f.sp.position.x += f.vx * dt; f.sp.position.y += f.vy * dt;
    var k = Math.max(0, f.life / f.max);
    f.sp.scale.setScalar(f.size * (0.4 + k)); f.sp.material.opacity = k;
    if (f.life <= 0) f.sp.visible = false;
  }
}

// ---------------------------------------------------------------- events
function handleEvents() {
  for (var i = 0; i < S.events.length; i++) {
    var e = S.events[i];
    if (e.t === 'fire') { sfx('fire'); burst(S.cat.x + 1, P.catY + 0.6, 0xffffff, 6, 4, 0.5); }
    else if (e.t === 'hit') {
      sfx('hit'); burst(e.x, e.y, e.trophy ? 0xfde047 : 0xa855f7, e.trophy ? 22 : 12, 7, 0.7);
      if (e.combo === 3) voice('golf_nice_putt');
    }
    else if (e.t === 'spring') { sfx('spring'); burst(e.x, e.y, 0xf43f5e, 8, 6, 0.6); }
    else if (e.t === 'shield') sfx('shield');
    else if (e.t === 'bumper') { sfx('bumper'); burst(e.x, e.y, 0xfbbf24, 6, 5, 0.5); }
    else if (e.t === 'wall') sfx('wall');
    else if (e.t === 'ground') { sfx('ground'); burst(e.x, 0.2, 0xd9c7a0, 4, 3, 0.4); }
    else if (e.t === 'miss') sfx('miss');
    else if (e.t === 'clear') { sfx('clear'); voice('guide_celebrate'); confetti(-15.2, 2); confetti(P.castleX, 6); }
    else if (e.t === 'level') { levelShowUntil = clock + 2.2; rebuildLevel(); plan = null; }
    else if (e.t === 'won') { sfx('won'); voice('guide_party_win'); endClock = clock; confetti(-6, 4); confetti(6, 4); }
    else if (e.t === 'lost') { sfx('lost'); endClock = clock; }
    else if (e.t === 'start') { voice('guide_coop_join'); }
  }
  S.events.length = 0;
}

// ---------------------------------------------------------------- visuals
var prevCatX = 0;
function updateVisuals(dt, time) {
  var c = S.cat, sh = S.sh;
  cat.position.set(c.x, 0, 0);
  arm.rotation.z = c.ang * DEG - c.recoil * 0.9 - (c.charging ? c.power * 0.18 : 0);
  var moving = Math.abs(c.x - prevCatX) > 0.0005; prevCatX = c.x;
  knight.root.position.set(c.x - 1.5, 0, 0.1);
  knight.root.rotation.y = -0.2;
  if (knight.mixer) { playClip(knight, moving ? ['walk', 'run', 'idle'] : ['idle']); knight.mixer.update(dt); }
  else knight.fb.position.y = Math.abs(Math.sin(time * 8)) * (moving ? 0.1 : 0.02);
  meterFrame.position.x = c.x - 2.7; meterFill.position.x = c.x - 2.7;
  var pw = c.charging ? c.power : 0, fh = Math.max(0.001, pw * 2.9);
  meterFill.scale.set(0.34, fh, 0.12); meterFill.position.y = 0.4 + fh / 2;
  meterFill.material.color.setHSL(0.33 - pw * 0.25, 0.85, 0.5);
  shield.root.position.set(sh.x, P.shieldY, 0);
  shield.plank.rotation.z = -sh.tilt * P.maxTilt * DEG;
  shield.spring.position.set(sh.x, 0, 0);
  var sq = sh.kick > 0 ? 0.65 : 1; shield.spring.scale.y += (sq - shield.spring.scale.y) * Math.min(1, dt * 20);
  shield.plank.position.y = sh.kick > 0 ? 0.18 : 0;
  if (shield.mixer) shield.mixer.update(dt);
  shield.griffin.rotation.z = Math.sin(time * 5) * 0.05;
  S.targets.forEach(function (t, i) {
    var g = tMeshes[i];
    if (!g) return;
    if (t.down) { g.visible = t.pop > 0; var s = 1 + (1 - t.pop) * 0.8; g.scale.setScalar(s * t.pop); g.rotation.y += dt * 8; }
    else { g.visible = true; g.scale.setScalar(1); g.position.y = t.y + Math.sin(time * 2 + i) * 0.08; g.rotation.y = t.trophy ? time * 1.5 : 0; }
  });
  S.bumpers.forEach(function (b, i) { var g = bMeshes[i]; if (g) g.scale.setScalar(1 + Math.max(0, b.pop) * 0.6); });
  for (var i = 0; i < projPool.length; i++) {
    var e = projPool[i], p = S.projs[i];
    if (!p) { e.g.visible = false; continue; }
    e.g.visible = true; e.g.position.set(p.x, p.y, 0.1);
    e.ball.visible = !p.kind; e.dice.visible = !!p.kind && !e.glb; if (e.glb) e.glb.visible = !!p.kind;
    e.g.rotation.z -= p.vx * dt * 1.4; e.g.rotation.x += dt * 2;
  }
  clouds.forEach(function (cl) { cl.position.x += cl.userData.sp * dt; if (cl.position.x > 48) cl.position.x = -48; });
  pennants.forEach(function (pn, i) { pn.rotation.y = Math.sin(time * 3 + i) * 0.35; });
  // aim arc: same physics as the real shot (walls, bumpers, shield)
  var showArc = S.phase === 'play' && S.ammo > 0;
  var pv = showArc ? S.preview(c.ang, c.charging ? Math.max(c.power, 0.05) : c.lastPower, c.kind, { every: 3, maxSteps: 150, untilGround: true }) : null;
  for (var d = 0; d < arcDots.length; d++) {
    var dot = arcDots[d];
    if (pv && d * 2 + 1 < pv.pts.length) { dot.visible = true; dot.position.x = pv.pts[d * 2]; dot.position.y = pv.pts[d * 2 + 1]; dot.scale.setScalar(0.11 + 0.05 * Math.sin(time * 6 - d * 0.5)); }
    else dot.visible = false;
  }
  castle.userData.fb.visible = !castle.userData.glb;
}

// ---------------------------------------------------------------- HUD
const el = function (id) { return document.getElementById(id); };
var hudCache = {};
function setHud(id, html) { if (hudCache[id] !== html) { hudCache[id] = html; var n = el(id); if (n) n.innerHTML = html; } }
function hintLines() {
  var base = P.hints[Math.floor(clock / P.hintEvery) % P.hints.length];
  if (S.last && S.last.id !== seenLastId) { seenLastId = S.last.id; lastHintUntil = clock + 6; }
  if (clock < lastHintUntil && S.last) {
    base = 'Last shot: ' + Math.round(S.last.ang) + ' deg at ' + Math.round(S.last.pow * 100) + '% power flew ' + S.last.range.toFixed(1) + ' m. 45 degrees flies farthest!';
  }
  return '<div>STEM TIP</div><div class="h">' + base + '</div>';
}
function updateHud() {
  var c = S.cat, sh = S.sh;
  setHud('hud-tl', '<div class="t">SIEGE ' + (S.level + 1) + '/' + P.levels.length + '</div><div class="s">Plush left: ' + S.ammo + '</div>');
  setHud('score-box', 'SCORE ' + S.score + '<div class="cb">' + (S.combo > 1 ? 'combo x' + S.combo : 'targets left ' + S.targetsLeft()) + '</div>');
  setHud('hint-box', hintLines());
  var pw = Math.round((c.charging ? c.power : c.lastPower) * 100);
  var role = !aiOn ? 'AI off' : (aiRole1() && aiRole2() ? 'AI: P1+P2' : (aiRole1() ? 'AI buddy: P1' : (aiRole2() ? 'AI buddy: P2' : 'AI ready')));
  setHud('sub-box',
    '<div class="c">P1 Angle ' + Math.round(c.ang) + ' deg (W/S) - A/D move<br>Space: hold to charge, release to fire</div>' +
    '<div class="c" style="flex:0 0 140px">' + (c.kind ? 'Dice x2' : 'Plush') + ' power ' + pw + '%<div class="bar"><i style="width:' + pw + '%;background:linear-gradient(90deg,#22c55e,#fbbf24,#ef4444)"></i></div></div>' +
    '<div class="c">P2 Tilt ' + Math.round(sh.tilt * P.maxTilt) + ' deg (Up/Down) - Left/Right move<br>Enter: kick - ' + role + ' - Tab AI</div>');
  var b = '', ph = S.phase;
  if (ph === 'intro') b = 'BOUNCY CASTLE SIEGE<br><small>P1 aim and charge the catapult - P2 slide the spring shield!</small>';
  else if (ph === 'clear') b = 'CASTLE CLEARED!<br><small>Score ' + S.score + '</small>';
  else if (ph === 'won') b = 'ROYAL VICTORY!<br><small>Final score ' + S.score + ' - press R or Space to play again</small>';
  else if (ph === 'lost') b = 'OUT OF PLUSH!<br><small>Score ' + S.score + ' - press R or Space to retry</small>';
  else if (clock < levelShowUntil) b = 'SIEGE ' + (S.level + 1) + ': ' + P.levels[S.level].name + '<br><small>Knock down every target!</small>';
  var bn = el('banner');
  if (hudCache.banner !== b) { hudCache.banner = b; bn.innerHTML = b; bn.style.display = b ? 'block' : 'none'; }
}

// ---------------------------------------------------------------- main loop
buildWorld(); buildCastle();
S = createSim(P);
buildCatapult(); buildShield(); buildProjectiles(); rebuildLevel();
useGlb('landmark_castle_keep', function (g) {
  var m = fitModel(g, { w: 8.2 }); castle.add(m); castle.userData.glb = true;
});
['anim_hero_knight', 'creature_griffin_cub', 'party_dice_block'].forEach(function (id) { loadGltf(id); });
levelShowUntil = 3;
var acc = 0, lastTs = 0, frameN = 0;
function frame(ts) {
  requestAnimationFrame(frame);
  try {
    var dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts; clock += dt; frameN++;
    gatherInputs();
    acc += dt;
    var guard = 0;
    while (acc >= STEP && guard < 12) {
      var i2 = { mx: in2.mx, tilt: in2.tilt, kick: in2.kick || kickQ };
      S.step(STEP, in1, i2);
      kickQ = false; acc -= STEP; guard++;
    }
    if (guard >= 12) acc = 0;
    handleEvents();
    updateVisuals(dt, clock);
    updateFx(dt);
    updateHud();
    renderer.render(scene, camera);
  } catch (e) { errCount++; if (errCount < 4) console.warn('frame', e && e.message); }
}
requestAnimationFrame(frame);
