// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// MIT License - Wishsmith
// Golden Harvest Convoy - generated web game (Three.js). Fixed 1/60 s farm sim shared with the Godot build.
import * as THREE from './toybox_juice/vendor/three.module.js';
import { GLTFLoader } from './toybox_juice/vendor/GLTFLoader.js';
import * as SkeletonUtils from './toybox_juice/vendor/SkeletonUtils.js';

const RECIPE = {"id":"barn_harvest_tractor","title":"Golden Harvest Convoy","genre":"barn_harvest_tractor","theme":{"sky":"#f7b35a","ground":"#d9a63f","accent":"#b8321f"},"pantry_assets":["vehicle_tractor_farm","human_farmer_sunny","anim_dairy_cow","animal_sheep_pbr","animal_chicken","landmark_market_stall","landmark_wooden_bridge","plat_star_coin"],"params":{"maxSpeed":7.2,"cruise":3,"reverseSpeed":1.8,"lowGearMax":4.5,"lowGearPull":1.8,"accel":9,"brakeForce":6,"coastForce":1.3,"turnRate":1.9,"baleWeight":0.3,"wagonCap":3,"hitchBack":1.3,"wagonHalf":1.15,"p2Speed":8.4,"reach":3.2,"tossRange":7,"bellCooldown":1,"animalSpeed":3.4,"wanderSpeed":0.9,"coinR":1.5,"parkR":5.5,"stallReach":4.5,"lives":3,"countdown":2.5,"splashGrace":2,"splashStun":1.1,"clearDelay":3.4,"scoreCoin":50,"scoreBale":60,"scoreAnimal":120,"scoreCrate":200,"scoreClear":500,"scoreTime":5,"scoreFlawless":300,"comboTime":4,"comboStep":3,"comboMax":5,"levels":[{"name":"Sunny Meadow Lane","time":130,"quotaBales":4,"quotaCrates":2,"wagons":2,"start":[-27,6,0],"p2":[-24,1],"park":[23,-5],"stall":[26.5,-9],"rivers":[[-6,-1.5,-22,22]],"bridges":[[-7,-0.5,4.2,7.8]],"coins":[[-22,6],[-18,6],[-14,6],[-10.5,6],[-7.5,6],[-5,6],[-2.5,6],[0,6],[3,6],[6.5,5.5],[10,4.2],[13.5,2.2],[16.5,-0.5],[19.5,-3],[22,-5]],"pens":[[0,-25,-9,-22.5,-6.2],[1,-18.5,-13,-16,-10.4],[2,-12,-9.5,-12,-6.5]],"animals":[[0,-27,-14],[0,-23,-15],[1,-20,-16.5],[1,-15,-15.5],[2,-9,-13],[2,-11,-15.5]],"hay":[[-24,3],[-15,2.5],[7,9.5],[17,3.5]]},{"name":"Twin Creeks","time":150,"quotaBales":5,"quotaCrates":3,"wagons":3,"start":[-28,-12,0],"p2":[-22,-6],"park":[24,11],"stall":[28,15.5],"rivers":[[-14,-9.5,-22,22],[-9.5,34,1,5.5]],"bridges":[[-15,-8.5,-13.8,-10.2],[6.2,9.8,0,6.5]],"coins":[[-24,-12],[-20,-12],[-16.5,-12],[-13,-12],[-10.5,-12],[-7.5,-12],[-4,-12],[0,-12],[4,-12],[6.5,-11],[8,-8.5],[8,-6],[8,-3.5],[8,-1],[8,1.5],[8,3.5],[8,6],[8.6,8],[11,9.5],[14,10.5],[17.5,11],[21,11],[24,11]],"pens":[[0,-26,-2,-23.5,0.5],[1,-20,4,-17.5,6.5],[2,-26,9,-23.5,11.5]],"animals":[[0,-27,-6],[0,-22,-4],[1,-23,1],[1,-17,2],[1,-22,8],[2,-28,5],[2,-22,12],[2,-18,10]],"hay":[[-24,-8],[-17,-6.5],[-5,-8],[12,-8],[12,8],[19,6]]},{"name":"Harvest Gorge","time":170,"quotaBales":6,"quotaCrates":4,"wagons":3,"start":[-29,8,0],"p2":[-24,3],"park":[25,-12],"stall":[28.5,-16],"rivers":[[-17,-13,-22,22],[-13,34,-2,2],[12,16.5,-22,-2]],"bridges":[[-18,-12,6.5,9.5],[1.5,4.5,-3,3],[11,17.5,-12.5,-9.5]],"coins":[[-25,8],[-21,8],[-18.5,8],[-15,8],[-11.5,8],[-8,8],[-4.5,8],[-1,8],[1.5,7.6],[3,6],[3,3.5],[3,1],[3,-1.5],[3,-4],[3.6,-6.5],[5.5,-9],[8,-10.5],[10,-11],[12.5,-11],[14.5,-11],[17,-11],[20,-11.5],[25,-12]],"pens":[[0,-27,-6,-24.5,-3.5],[1,-22,-12,-19.5,-9.5],[2,-27.5,-15,-25,-12.5]],"animals":[[0,-28,-9],[0,-24,-8],[0,-21,-5],[1,-24,-15],[1,-20,-15.5],[1,-23,-18],[2,-29,-18],[2,-21,-18.5],[2,-18,-14]],"hay":[[-24,0],[-21,3],[-8,12],[-7,4.5],[7,-5],[20,-7.5]]}]}};
const P = RECIPE.params;
const TH = RECIPE.theme;
const IDS = RECIPE.pantry_assets;

// ---- input state + passport (registered synchronously, before any GLB load) ----
const held = {};
const actQ = { p1: false, p2: false };
let aiOn = true;
function keyDown(code) {
  if (!held[code]) {
    if (code === 'Space') actQ.p1 = true;
    if (code === 'Enter') actQ.p2 = true;
  }
  held[code] = true;
}
function keyUp(code) { held[code] = false; }
function sendKey(code, holdMs) {
  const ms = holdMs === undefined ? 120 : holdMs;
  try { window.dispatchEvent(new KeyboardEvent('keydown', { code: code, key: code, bubbles: true })); } catch (e) { keyDown(code); }
  setTimeout(function () { try { window.dispatchEvent(new KeyboardEvent('keyup', { code: code, key: code, bubbles: true })); } catch (e) { keyUp(code); } }, ms);
}
function aiRoles() {
  if (!aiOn) return { r1: false, r2: false };
  return { r1: S.t - S.tin1 > 4, r2: S.t - S.tin2 > 4 };
}
function snap() {
  try {
    const r = aiRoles(); const T = S.T;
    return {
      phase: S.phase, level: S.lvl + 1, levels: LEVELS.length, level_name: S.L.name, score: S.score, lives: S.lives, time: Math.round(S.time * 10) / 10,
      combo: S.combo, mult: mult(), bales: bales(), crates: S.crates, load: Math.round(loadMass() * 100) / 100, speed: Math.round(T.v * 100) / 100,
      p1: { x: T.x, y: 0, z: T.z }, p2: { x: S.p2.x, y: 0, z: S.p2.z }, hold: S.p2.hold, ai: aiOn, ai_p1: r.r1, ai_p2: r.r2
    };
  } catch (e) { return { phase: 'loading', score: 0, ai: aiOn, p1: { x: 0, y: 0, z: 0 }, p2: { x: 0, y: 0, z: 0 } }; }
}
window.__WISHSMITH_PASSPORT__ = Object.assign(window.__WISHSMITH_PASSPORT__ || {}, { schema: 'wishsmith.passport_runtime/1', game_id: RECIPE.id, genre: RECIPE.genre, getState: snap, sendKey: sendKey });

// ==SIM_BEGIN==
// ---- farm simulation core (same rules and numbers as the Godot build) ----
const DT = 1 / 60;
let seed = 1;
function rnd() { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }
function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function wrap(a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }
function dist(ax, az, bx, bz) { return Math.hypot(ax - bx, az - bz); }
function inRect(r, x, z) { return x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1; }
function buildLevel(d) {
  const L = {
    name: d.name, time: d.time, qb: d.quotaBales, qc: d.quotaCrates, nW: d.wagons,
    start: { x: d.start[0], z: d.start[1], h: d.start[2] }, p2: { x: d.p2[0], z: d.p2[1] },
    park: { x: d.park[0], z: d.park[1] }, stall: { x: d.stall[0], z: d.stall[1] },
    rivers: d.rivers.map((r) => ({ x0: r[0], x1: r[1], z0: r[2], z1: r[3] })),
    bridges: d.bridges.map((r) => ({ x0: r[0], x1: r[1], z0: r[2], z1: r[3] })),
    coins: d.coins.map((c) => ({ x: c[0], z: c[1] })),
    pens: d.pens.map((p) => ({ k: p[0], x: p[1], z: p[2], bx: p[3], bz: p[4] })),
    animals: d.animals.map((a) => ({ k: a[0], hx: a[1], hz: a[2] })),
    hay: d.hay.map((h) => ({ x: h[0], z: h[1] }))
  };
  L.path = [{ x: L.start.x, z: L.start.z }].concat(L.coins, [{ x: L.park.x, z: L.park.z }]);
  return L;
}
const LEVELS = P.levels.map(buildLevel);
const S = { lvl: 0, L: LEVELS[0], phase: 'intro', t: 0, score: 0, lives: P.lives, time: 0, readyT: 0, clearT: 0, combo: 0, comboT: 0, ev: [], tin1: 0, tin2: 0, crates: 0, splashes: 0, lvlStartScore: 0, reason: '', lastClear: { tb: 0, fl: 0 }, T: null, W: [], p2: null, coinOn: [], animals: [], pens: [], aiPick: 0, aiCd: 0, low: false, splashAt: { x: 0, z: 0 } };
function ev(t, a, b) { S.ev.push({ t: t, a: a === undefined ? -1 : a, b: b === undefined ? 0 : b }); }
function mult() { return Math.min(P.comboMax, 1 + Math.floor(S.combo / P.comboStep)); }
function bump() { const m0 = mult(); S.combo++; S.comboT = P.comboTime; if (mult() > m0) ev('combo', mult()); }
function gain(base) { bump(); const v = base * mult(); S.score += v; return v; }
function bales() { let n = 0; for (const w of S.W) n += w.load; return n; }
function loadMass() { return 1 + bales() * P.baleWeight; }
function stopDist() { const v = Math.abs(S.T.v); return v * v / (2 * (P.brakeForce * (S.low ? P.lowGearPull : 1) / loadMass())); }
function inWater(x, z) {
  const L = S.L; let wet = false;
  for (const r of L.rivers) if (inRect(r, x, z)) wet = true;
  if (!wet) return false;
  for (const b of L.bridges) if (inRect(b, x, z)) return false;
  return true;
}
function nearRiver(x, z, m) {
  for (const r of S.L.rivers) if (x >= r.x0 - m && x <= r.x1 + m && z >= r.z0 - m && z <= r.z1 + m) return true;
  return false;
}
function lineClear(ax, az, bx, bz) {
  const n = Math.max(1, Math.ceil(dist(ax, az, bx, bz) / 0.7));
  for (let i = 0; i <= n; i++) { const u = i / n; if (inWater(ax + (bx - ax) * u, az + (bz - az) * u)) return false; }
  return true;
}
function placeWagons() {
  const T = S.T, c = Math.cos(T.h), s = Math.sin(T.h);
  let px = T.x - c * P.hitchBack, pz = T.z - s * P.hitchBack;
  for (const w of S.W) { w.x = px - c * P.wagonHalf; w.z = pz - s * P.wagonHalf; w.h = T.h; px = w.x - c * (P.wagonHalf + 0.25); pz = w.z - s * (P.wagonHalf + 0.25); }
}
function startLevel(i) {
  const L = LEVELS[i]; S.lvl = i; S.L = L; seed = 777 + i * 31;
  S.phase = 'intro'; S.readyT = P.countdown; S.time = L.time; S.combo = 0; S.comboT = 0; S.crates = 0; S.splashes = 0; S.lives = P.lives; S.lvlStartScore = S.score; S.reason = '';
  S.T = { x: L.start.x, z: L.start.z, h: L.start.h, v: 0, stun: 0, grace: 0, safeT: 0, safe: { x: L.start.x, z: L.start.z, h: L.start.h } };
  S.W = []; for (let k = 0; k < L.nW; k++) S.W.push({ x: 0, z: 0, h: 0, load: 0 });
  placeWagons();
  S.p2 = { x: L.p2.x, z: L.p2.z, fx: 1, fz: 0, mv: 0, hold: 0 };
  S.coinOn = L.coins.map(() => true); S.low = false;
  S.animals = L.animals.map((a, i) => ({ k: a.k, x: a.hx, z: a.hz, hx: a.hx, hz: a.hz, st: 0, tx: a.hx, tz: a.hz, wt: rnd() * 2, slot: i, fx: 1, fz: 0 }));
  S.pens = L.pens.map(() => ({ ready: 0, count: 0, cd: 0 })); S.aiPick = 0; S.aiCd = 0;
  S.ev.length = 0; ev('level');
}
function resetAll() { S.tin1 = 0; S.tin2 = 0; S.score = 0; S.t = 0; startLevel(0); }
function goPlay() { S.phase = 'play'; S.T.v = P.cruise; ev('go'); }
function lose(why) { S.phase = 'lose'; S.reason = why; ev('lose'); }
function splash() {
  const T = S.T; S.splashAt = { x: T.x, z: T.z }; S.lives--; S.splashes++; S.combo = 0;
  let drop = Math.ceil(bales() / 2), lost = drop;
  for (let k = S.W.length - 1; k >= 0 && drop > 0; k--) { const t = Math.min(drop, S.W[k].load); S.W[k].load -= t; drop -= t; }
  ev('splash', lost);
  T.x = T.safe.x; T.z = T.safe.z; T.h = T.safe.h; T.v = 0; T.stun = P.splashStun; T.grace = P.splashGrace; placeWagons();
  if (S.lives <= 0) lose('OUT OF TRIES');
}
function tractorStep(dt, c) {
  const T = S.T;
  if (T.stun > 0) { T.stun -= dt; T.v = 0; return; }
  if (T.grace > 0) T.grace -= dt;
  const thr = -c.z, load = loadMass();
  const pull = S.low ? P.lowGearPull : 1;
  let vT = P.cruise, force = P.coastForce;
  if (thr > 0) vT = S.low ? P.lowGearMax : P.maxSpeed;
  if (thr < 0) { vT = -P.reverseSpeed; force = P.brakeForce * pull; }
  if (T.v < vT) T.v = Math.min(vT, T.v + (T.v < 0 ? force : P.accel * pull) / load * dt);
  else T.v = Math.max(vT, T.v - force / load * dt);
  T.h += c.x * P.turnRate * Math.min(1, 0.3 + Math.abs(T.v) / 4) * (T.v < 0 ? -1 : 1) * dt;
  T.x = clamp(T.x + Math.cos(T.h) * T.v * dt, -31.5, 31.5);
  T.z = clamp(T.z + Math.sin(T.h) * T.v * dt, -18.5, 18.5);
  let px = T.x - Math.cos(T.h) * P.hitchBack, pz = T.z - Math.sin(T.h) * P.hitchBack;
  for (const w of S.W) {
    let dx = px - w.x, dz = pz - w.z; const l = Math.hypot(dx, dz) || 0.0001; dx /= l; dz /= l;
    w.x = px - dx * P.wagonHalf; w.z = pz - dz * P.wagonHalf; w.h = Math.atan2(dz, dx);
    px = w.x - dx * (P.wagonHalf + 0.25); pz = w.z - dz * (P.wagonHalf + 0.25);
  }
  if (T.grace <= 0) {
    let wet = inWater(T.x, T.z);
    for (const w of S.W) if (inWater(w.x, w.z)) wet = true;
    if (wet) { splash(); return; }
    T.safeT += dt;
    if (T.safeT > 0.25 && !nearRiver(T.x, T.z, 1.6)) { T.safeT = 0; T.safe = { x: T.x, z: T.z, h: T.h }; }
  }
}
function moveP2(dt, c) {
  const p = S.p2, l = Math.hypot(c.x, c.z); p.mv = l > 0.05 ? 1 : 0;
  if (l < 0.05) return;
  const ux = c.x / Math.max(1, l), uz = c.z / Math.max(1, l); p.fx = c.x / l; p.fz = c.z / l;
  const nx = clamp(p.x + ux * P.p2Speed * dt, -31.5, 31.5); if (!inWater(nx, p.z)) p.x = nx;
  const nz = clamp(p.z + uz * P.p2Speed * dt, -18.5, 18.5); if (!inWater(p.x, nz)) p.z = nz;
}
function interact() {
  const p = S.p2, L = S.L;
  if (p.hold === 0) {
    for (let i = 0; i < L.pens.length; i++) {
      const q = L.pens[i];
      if (dist(p.x, p.z, q.bx, q.bz) <= P.reach && S.pens[i].cd <= 0) {
        S.pens[i].cd = P.bellCooldown; let n = 0;
        for (const a of S.animals) if (a.st === 0 && a.k === q.k) { a.st = 1; a.tx = q.x + ((a.slot % 3) - 1) * 0.9; a.tz = q.z + ((Math.floor(a.slot / 3) % 2) - 0.5) * 0.9; n++; }
        ev('bell', i, n); return;
      }
    }
    for (let i = 0; i < L.pens.length; i++) {
      if (S.pens[i].ready > 0 && dist(p.x, p.z, L.pens[i].x, L.pens[i].z) <= P.reach + 1) { S.pens[i].ready--; p.hold = 2; ev('crate', i); return; }
    }
    for (let i = 0; i < L.hay.length; i++) {
      if (dist(p.x, p.z, L.hay[i].x, L.hay[i].z) <= P.reach) { p.hold = 1; ev('pick', i); return; }
    }
    ev('nothing');
  } else if (p.hold === 1) {
    let bi = -1, bd = 1e9, near = false;
    for (let i = 0; i < S.W.length; i++) {
      const d = dist(p.x, p.z, S.W[i].x, S.W[i].z);
      if (d <= P.tossRange) { near = true; if (S.W[i].load < P.wagonCap && d < bd) { bd = d; bi = i; } }
    }
    if (bi >= 0) { S.W[bi].load++; p.hold = 0; const v = gain(P.scoreBale); ev('toss', bi, v); } else ev(near ? 'full' : 'nowagon');
  } else {
    if (dist(p.x, p.z, L.stall.x, L.stall.z) <= P.stallReach) { p.hold = 0; S.crates++; const v = gain(P.scoreCrate); ev('deliver', S.crates, v); } else ev('nostall');
  }
}
function animalsStep(dt) {
  const L = S.L;
  for (const a of S.animals) {
    if (a.st === 2) continue;
    if (a.st === 0) {
      a.wt -= dt;
      if (a.wt <= 0) { a.tx = a.hx + (rnd() - 0.5) * 7; a.tz = a.hz + (rnd() - 0.5) * 5; a.wt = 2 + rnd() * 3; }
    }
    const dx = a.tx - a.x, dz = a.tz - a.z, d = Math.hypot(dx, dz);
    const sp = a.st === 1 ? P.animalSpeed : P.wanderSpeed;
    if (d > 0.12) { const m = Math.min(d, sp * dt); a.x += dx / d * m; a.z += dz / d * m; a.fx = dx / d; a.fz = dz / d; }
    if (a.st === 1 && d < 0.4) {
      a.st = 2; const pi = L.pens.findIndex((q) => q.k === a.k); S.pens[pi].count++; S.pens[pi].ready++;
      const v = gain(P.scoreAnimal); ev('penned', pi, v);
    }
  }
  for (const q of S.pens) if (q.cd > 0) q.cd -= dt;
}
function clearLevel() {
  const tb = Math.floor(S.time) * P.scoreTime, fl = S.splashes === 0 ? P.scoreFlawless : 0;
  S.score += P.scoreClear + tb + fl; S.lastClear = { tb: tb, fl: fl }; S.phase = 'clear'; S.clearT = P.clearDelay; ev('clear');
}
function stepSim(dt, c1, c2) {
  S.t += dt;
  if (S.phase === 'intro') {
    const any = Math.abs(c1.x) > 0.01 || Math.abs(c1.z) > 0.01 || c1.act || Math.abs(c2.x) > 0.01 || Math.abs(c2.z) > 0.01 || c2.act;
    S.readyT -= dt;
    if (any || S.readyT <= 0) goPlay();
  }
  if (S.phase === 'clear') { S.clearT -= dt; if (S.clearT <= 0) { if (S.lvl + 1 < LEVELS.length) startLevel(S.lvl + 1); else { S.phase = 'win'; ev('win'); } } return; }
  if (S.phase === 'win') { if (c1.act || c2.act) resetAll(); return; }
  if (S.phase === 'lose') { if (c1.act || c2.act) { S.score = S.lvlStartScore; startLevel(S.lvl); } return; }
  if (S.phase !== 'play') return;
  S.time -= dt; if (S.time <= 0) { S.time = 0; lose('TIME UP'); return; }
  if (S.comboT > 0) { S.comboT -= dt; if (S.comboT <= 0) S.combo = 0; }
  const L = S.L;
  if (c1.act) { S.low = !S.low; ev('gear', S.low ? 1 : 0); }
  tractorStep(dt, c1);
  if (S.phase !== 'play') return;
  moveP2(dt, c2); if (c2.act) interact();
  for (let i = 0; i < L.coins.length; i++) {
    if (!S.coinOn[i]) continue; const q = L.coins[i];
    if (dist(S.T.x, S.T.z, q.x, q.z) <= P.coinR || dist(S.p2.x, S.p2.z, q.x, q.z) <= P.coinR) { S.coinOn[i] = false; const v = gain(P.scoreCoin); ev('coin', i, v); }
  }
  animalsStep(dt);
  if (dist(S.T.x, S.T.z, L.park.x, L.park.z) <= P.parkR && bales() >= L.qb && S.crates >= L.qc) clearLevel();
}

// ---- AI buddy: drives / farms whichever role has been idle for 4 s ----
function aiP1() {
  const L = S.L, T = S.T, c = { x: 0, z: 0, act: false };
  while (S.aiPick < L.coins.length && dist(T.x, T.z, L.coins[S.aiPick].x, L.coins[S.aiPick].z) <= P.coinR) S.aiPick++;
  const i = S.aiPick < L.coins.length ? S.aiPick : -1; const tx = i >= 0 ? L.coins[i].x : L.park.x, tz = i >= 0 ? L.coins[i].z : L.park.z;
  c.x = clamp(wrap(Math.atan2(tz - T.z, tx - T.x) - T.h) * 2.4, -1, 1);
  if (i < 0 && dist(T.x, T.z, L.park.x, L.park.z) < P.parkR + 1.5) c.z = T.v > 0.5 ? 1 : 0;
  return c;
}
function navTo(tx, tz) {
  const p = S.p2, L = S.L;
  if (lineClear(p.x, p.z, tx, tz)) return { x: tx, z: tz };
  const N = L.path; let bi = -1, bd = 1e9, bj = -1, bd2 = 1e9;
  for (let i = 0; i < N.length; i++) {
    const d = dist(p.x, p.z, N[i].x, N[i].z); if (d < bd && lineClear(p.x, p.z, N[i].x, N[i].z)) { bd = d; bi = i; }
    const d2 = dist(tx, tz, N[i].x, N[i].z); if (d2 < bd2 && lineClear(tx, tz, N[i].x, N[i].z)) { bd2 = d2; bj = i; }
  }
  if (bi < 0 || bj < 0 || bi === bj) return { x: tx, z: tz };
  const n = N[bi + (bj > bi ? 1 : -1)];
  return { x: n.x, z: n.z };
}
function aiP2() {
  const p = S.p2, L = S.L, T = S.T, c = { x: 0, z: 0, act: false };
  let tx = T.x, tz = T.z, reach = 1.5, act = false;
  const readyN = S.pens.reduce((a, q) => a + q.ready, 0);
  const needB = L.qb - bales() - (p.hold === 1 ? 1 : 0), cap = S.W.length * P.wagonCap - bales() - (p.hold === 1 ? 1 : 0);
  if (p.hold === 2) { tx = L.stall.x; tz = L.stall.z; reach = P.stallReach - 0.8; act = true; }
  else if (p.hold === 1) {
    let bd = 1e9, w = null; for (const q of S.W) { const d = dist(p.x, p.z, q.x, q.z); if (q.load < P.wagonCap && d < bd) { bd = d; w = q; } }
    if (w) { tx = w.x; tz = w.z; reach = P.tossRange - 1.5; act = true; }
  } else if (needB > 0 && cap > 0) {
    let bd = 1e9; for (const h of L.hay) { const d = dist(p.x, p.z, h.x, h.z) + dist(h.x, h.z, T.x, T.z) * 0.6; if (d < bd) { bd = d; tx = h.x; tz = h.z; } }
    reach = P.reach - 0.8; act = true;
  } else if (S.crates + readyN + (p.hold === 2 ? 1 : 0) < L.qc || readyN > 0) {
    let pi = -1, bd = 1e9;
    for (let i = 0; i < L.pens.length; i++) if (S.pens[i].ready > 0) { const d = dist(p.x, p.z, L.pens[i].x, L.pens[i].z); if (d < bd) { bd = d; pi = i; } }
    if (pi >= 0) { tx = L.pens[pi].x; tz = L.pens[pi].z; reach = P.reach - 0.2; act = true; }
    else {
      for (let i = 0; i < L.pens.length; i++) {
        if (S.pens[i].cd > 0) continue; let n = 0; for (const a of S.animals) if (a.st === 0 && a.k === L.pens[i].k) n++;
        if (n > 0) { const d = dist(p.x, p.z, L.pens[i].bx, L.pens[i].bz); if (d < bd) { bd = d; pi = i; } }
      }
      if (pi >= 0) { tx = L.pens[pi].bx; tz = L.pens[pi].bz; reach = P.reach - 0.8; act = true; }
    }
  }
  const nv = navTo(tx, tz), d = dist(p.x, p.z, tx, tz);
  S.aiCd = Math.max(0, S.aiCd - DT);
  if (act && d <= reach) { if (S.aiCd <= 0) { c.act = true; S.aiCd = 0.45; } return c; }
  if (d > reach * 0.8 || !act) { const dx = nv.x - p.x, dz = nv.z - p.z, l = Math.hypot(dx, dz); if (l > 0.3) { c.x = dx / l; c.z = dz / l; } }
  return c;
}
// ==SIM_END==


// ---- renderer + scene (golden hour) ----
const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.setSize(1280, 720, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, 1280 / 720, 0.5, 800);
const cSky = new THREE.Color(TH.sky), cGround = new THREE.Color(TH.ground), cAccent = new THREE.Color(TH.accent);
scene.background = cSky.clone();
scene.fog = new THREE.Fog(cSky.clone().lerp(new THREE.Color('#ffe2b0'), 0.4), 90, 280);
scene.add(new THREE.HemisphereLight(0xa9c8ff, 0x9a6a2a, 0.95));
const keyL = new THREE.DirectionalLight(0xffcf8a, 2.6);
keyL.position.set(-26, 38, 18); keyL.castShadow = true; keyL.shadow.mapSize.set(2048, 2048); keyL.shadow.bias = -0.0006;
Object.assign(keyL.shadow.camera, { left: -44, right: 44, top: 32, bottom: -32, near: 1, far: 140 });
scene.add(keyL); scene.add(keyL.target);
const rimL = new THREE.DirectionalLight(0xff9a4a, 1.3); rimL.position.set(30, 14, -30); scene.add(rimL);
const skyGeo = new THREE.SphereGeometry(500, 32, 18);
{
  const pos = skyGeo.attributes.position, cols = [];
  const hz = new THREE.Color('#ffd89a'), mid = new THREE.Color('#f5a96a'), top = new THREE.Color('#5d86c4'), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getY(i) / 500;
    if (t < 0.02) c.copy(hz); else if (t < 0.35) c.copy(hz).lerp(mid, t / 0.35); else c.copy(mid).lerp(top, Math.min(1, (t - 0.35) / 0.65));
    cols.push(c.r, c.g, c.b);
  }
  skyGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
}
scene.add(new THREE.Mesh(skyGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })));
function glowTexture(rays) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 2, 64, 64, 62); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  if (rays) { g.fillStyle = 'rgba(255,255,255,0.9)'; for (let k = 0; k < 4; k++) { g.save(); g.translate(64, 64); g.rotate(k * Math.PI / 4); g.fillRect(-60, -2, 120, 4); g.restore(); } }
  return new THREE.CanvasTexture(cv);
}
const texGlow = glowTexture(false), texStar = glowTexture(true);
const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: texGlow, color: 0xffd9a0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
sun.scale.set(150, 150, 1); sun.position.set(-170, 70, -330); scene.add(sun);
const MAT = {};
const mat = (k, c, r, m) => MAT[k] || (MAT[k] = new THREE.MeshStandardMaterial({ color: c, roughness: r === undefined ? 0.75 : r, metalness: m || 0 }));
const mWood = mat('wood', 0x8a5a2a), mWood2 = mat('wood2', 0xc89458), mRed = mat('red', cAccent.getHex(), 0.55), mDark = mat('dark', 0x2d2622, 0.6, 0.3), mWhite = mat('white', 0xf6eedc), mHay = mat('hay', 0xf0bf3a, 0.7), mHay2 = mat('hay2', 0xc9922a);
const mGold = new THREE.MeshStandardMaterial({ color: 0xffc83d, roughness: 0.3, metalness: 0.6, emissive: 0xffa800, emissiveIntensity: 0.35 });
function bx(w, h, d, m, x, y, z) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x || 0, y || 0, z || 0); o.castShadow = true; return o; }
function cyl(r, h, m, x, y, z, rz, seg) { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg || 14), m); o.position.set(x || 0, y || 0, z || 0); if (rz) o.rotation.z = rz; o.castShadow = true; return o; }
function sph(r, m, x, y, z) { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), m); o.position.set(x || 0, y || 0, z || 0); o.castShadow = true; return o; }
function disposeTree(o) { o.traverse((n) => { if (n.geometry && !n.geometry.userData.keep) n.geometry.dispose(); }); }

// ---- ground (wheat-gold field texture) ----
{
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d');
  g.fillStyle = '#' + cGround.getHexString(); g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 700; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(255,214,110,0.20)' : 'rgba(150,100,30,0.16)'; g.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 3, 7 + Math.random() * 9); }
  const tx = new THREE.CanvasTexture(cv); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(18, 12); tx.colorSpace = THREE.SRGBColorSpace;
  const gm = new THREE.Mesh(new THREE.PlaneGeometry(220, 150), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.95 }));
  gm.rotation.x = -Math.PI / 2; gm.receiveShadow = true; scene.add(gm);
}
const waterTex = (() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
  g.fillStyle = '#3b9ad6'; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 3;
  for (let k = 0; k < 6; k++) { g.beginPath(); for (let x = 0; x <= 128; x += 8) g.lineTo(x, 12 + k * 21 + Math.sin(x * 0.12 + k) * 5); g.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const mWater = new THREE.MeshStandardMaterial({ map: waterTex, roughness: 0.25, metalness: 0.1, emissive: 0x0d3a66, emissiveIntensity: 0.35 });

// ---- pantry GLB loading (async, per-asset try/catch) + holders ----
const tpl = {}; const live = [];
const gltf = new GLTFLoader();
function onLoaded(id, g) {
  g.scene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(g.scene, true);
  if (box.isEmpty()) return;
  tpl[id] = { scene: g.scene, anims: g.animations || [], min: box.min.clone(), max: box.max.clone() };
  live.forEach((h) => { if (h.id === id) attach(h); });
}
IDS.forEach(async (id) => { try { const g = await gltf.loadAsync('./assets/' + id + '.glb'); onLoaded(id, g); } catch (e) { /* procedural fallback stays */ } });
function mkHolder(id, opts, proc) {
  const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner); if (proc) inner.add(proc);
  const h = { g: g, inner: inner, id: id, o: opts || {}, proc: proc || null, model: null, mixer: null, acts: {}, cur: '', ph: Math.random() * 6 };
  live.push(h); if (tpl[id]) attach(h);
  return h;
}
function attach(h) {
  const T = tpl[h.id]; if (!T || h.model) return;
  try {
    const obj = SkeletonUtils.clone(T.scene), o = h.o;
    if (o.rz) obj.rotation.z = o.rz;
    const probe = new THREE.Group(); probe.add(obj); probe.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(probe, true), sz = bb.getSize(new THREE.Vector3());
    const s = o.h ? o.h / Math.max(0.01, sz.y) : (o.w ? o.w / Math.max(0.01, sz.x) : 1);
    const sy = o.sy || 1, szz = o.dz ? o.dz / Math.max(0.01, sz.z * s) : 1;
    obj.scale.set(s, s * sy, s * szz);
    obj.position.set(-(bb.min.x + bb.max.x) * 0.5 * s, -bb.min.y * s * sy, -(bb.min.z + bb.max.z) * 0.5 * s * szz);
    probe.remove(obj);
    const wrapG = new THREE.Group(); wrapG.add(obj); wrapG.rotation.y = o.yaw || 0;
    obj.traverse((n) => { if (n.isMesh) { n.castShadow = true; n.frustumCulled = false; } });
    if (h.proc) { h.inner.remove(h.proc); disposeTree(h.proc); h.proc = null; }
    h.inner.add(wrapG); h.model = wrapG;
    if (T.anims.length) {
      h.mixer = new THREE.AnimationMixer(obj);
      T.anims.forEach((c) => { h.acts[c.name.toLowerCase()] = h.mixer.clipAction(c); });
      play(h, ['idle']);
    }
  } catch (e) { /* keep fallback */ }
}
function play(h, names, speed) {
  if (!h.mixer) return;
  const ks = Object.keys(h.acts); let k = null;
  for (let i = 0; i < names.length && !k; i++) k = ks.find((x) => x === names[i]) || ks.find((x) => x.indexOf(names[i]) >= 0) || null;
  if (!k) return;
  if (speed !== undefined) h.acts[k].timeScale = speed;
  if (h.cur === k) return;
  const nx = h.acts[k]; nx.reset().fadeIn(0.18).play();
  if (h.cur && h.acts[h.cur]) h.acts[h.cur].fadeOut(0.18);
  h.cur = k;
}
// procedural life when a model has no baked clip: bob / tilt / squash
function lively(h, t, moving, amp) {
  const a = amp || 1, w = moving ? 11 : 2.2;
  if (h.mixer && h.cur) return;
  h.inner.position.y = Math.abs(Math.sin(t * w + h.ph)) * (moving ? 0.16 : 0.03) * a;
  h.inner.rotation.z = Math.sin(t * w + h.ph) * (moving ? 0.07 : 0.015) * a;
  h.inner.scale.y = 1 + Math.sin(t * w * 2 + h.ph) * (moving ? 0.035 : 0.01);
}
const QP = Math.PI / 2;
const MODEL_YAW = { vehicle_tractor_farm: QP, human_farmer_sunny: QP, anim_dairy_cow: QP, animal_sheep_pbr: QP, animal_chicken: QP, landmark_market_stall: 0 };

// ---- procedural fallbacks (visible on frame 1) ----
function procTractor() {
  const g = new THREE.Group();
  g.add(bx(1.7, 0.7, 1.0, mRed, 0, 0.75, 0)); g.add(bx(0.8, 0.8, 0.9, mRed, -0.35, 1.45, 0)); g.add(bx(0.9, 0.08, 1.05, mDark, -0.35, 1.9, 0));
  g.add(bx(0.7, 0.55, 0.85, mat('glass', 0x8fd0ff, 0.2, 0.2), -0.35, 1.4, 0)); g.add(cyl(0.07, 0.7, mDark, 0.55, 1.35, 0.3));
  [[-0.55, 0.62, 0.62, 0.62], [-0.55, 0.62, -0.62, 0.62], [0.65, 0.38, 0.5, 0.38], [0.65, 0.38, -0.5, 0.38]].forEach((w) => { const c = cyl(w[3], 0.32, mDark, w[0], w[1], w[2], Math.PI / 2, 18); g.add(c); });
  g.add(sph(0.14, mGold, 1.0, 0.9, 0)); return g;
}
function procWagon() {
  const g = new THREE.Group();
  g.add(bx(2.1, 0.22, 1.5, mWood, 0, 0.5, 0)); g.add(bx(2.1, 0.5, 0.1, mWood2, 0, 0.85, 0.7)); g.add(bx(2.1, 0.5, 0.1, mWood2, 0, 0.85, -0.7)); g.add(bx(0.1, 0.5, 1.5, mWood2, -1.0, 0.85, 0));
  g.add(bx(0.1, 0.4, 1.5, mWood2, 1.0, 0.8, 0)); g.add(bx(0.6, 0.08, 0.14, mDark, 1.4, 0.45, 0));
  [[-0.7, 0.4], [0.7, 0.4], [-0.7, -0.4]].forEach((w) => g.add(cyl(0.34, 0.2, mDark, w[0], 0.34, w[1] * 1.9, Math.PI / 2, 14)));
  g.add(cyl(0.34, 0.2, mDark, 0.7, 0.34, -0.76, Math.PI / 2, 14)); return g;
}
function procFarmer() {
  const g = new THREE.Group(); g.add(cyl(0.3, 0.9, mat('overall', 0x3b6fbf), 0, 0.75, 0)); g.add(sph(0.26, mat('skin', 0xf1c49b), 0, 1.45, 0));
  g.add(cyl(0.45, 0.06, mat('strawhat', 0xf0cf6a), 0, 1.65, 0, 0, 16)); g.add(cyl(0.22, 0.2, mat('strawhat', 0xf0cf6a), 0, 1.75, 0)); return g;
}
function procAnimal(k) {
  const g = new THREE.Group();
  if (k === 0) { g.add(bx(1.3, 0.8, 0.7, mWhite, 0, 0.9, 0)); g.add(bx(0.4, 0.4, 0.45, mWhite, 0.8, 1.15, 0)); g.add(bx(0.4, 0.3, 0.3, mat('spot', 0x2b2622), 0.2, 1.0, 0.36)); [[-0.5, 0.25], [0.5, 0.25], [-0.5, -0.25], [0.5, -0.25]].forEach((l) => g.add(bx(0.14, 0.55, 0.14, mat('spot', 0x2b2622), l[0], 0.3, l[1]))); }
  else if (k === 1) { g.add(bx(0.95, 0.55, 0.6, mat('wool', 0xf3efe6), 0, 0.6, 0)); g.add(bx(0.3, 0.3, 0.3, mDark, 0.6, 0.7, 0)); [[-0.3, 0.2], [0.3, 0.2], [-0.3, -0.2], [0.3, -0.2]].forEach((l) => g.add(bx(0.1, 0.3, 0.1, mDark, l[0], 0.15, l[1]))); }
  else { g.add(sph(0.24, mWhite, 0, 0.32, 0)); g.add(sph(0.13, mWhite, 0.2, 0.52, 0)); g.add(bx(0.1, 0.06, 0.08, mat('beak', 0xf29a2e), 0.34, 0.5, 0)); g.add(bx(0.1, 0.12, 0.05, mRed, 0.22, 0.66, 0)); }
  return g;
}
function procStall() {
  const g = new THREE.Group(); g.add(bx(2.4, 0.9, 1.2, mWood2, 0, 0.45, 0)); [-1, 1].forEach((s) => g.add(bx(0.12, 2.0, 0.12, mWood, s * 1.1, 1.0, 0.5)));
  for (let i = 0; i < 6; i++) g.add(bx(0.4, 0.08, 1.5, i % 2 ? mWhite : mRed, -1.0 + i * 0.4, 2.05, 0.3)); g.add(bx(0.5, 0.35, 0.4, mHay, -0.5, 1.05, 0)); g.add(bx(0.5, 0.35, 0.4, mat('crate', 0xb97a3a), 0.5, 1.05, 0)); return g;
}
function procCoin() { const g = new THREE.Group(); g.add(cyl(0.38, 0.1, mGold, 0, 0, 0, Math.PI / 2, 18)); return g; }
function procDeck(len, wid) {
  const g = new THREE.Group(); const n = Math.max(2, Math.round(len / 0.6));
  for (let i = 0; i < n; i++) g.add(bx(len / n * 0.9, 0.16, wid, i % 2 ? mWood : mWood2, -len / 2 + (i + 0.5) * len / n, 0.3, 0));
  g.add(bx(len, 0.1, 0.1, mWood, 0, 0.2, wid / 2 - 0.1)); g.add(bx(len, 0.1, 0.1, mWood, 0, 0.2, -wid / 2 + 0.1)); return g;
}
function baleMesh() { const g = new THREE.Group(); g.add(bx(0.62, 0.42, 0.46, mHay, 0, 0.21, 0)); g.add(bx(0.64, 0.05, 0.1, mHay2, 0, 0.3, 0.12)); g.add(bx(0.64, 0.05, 0.1, mHay2, 0, 0.12, -0.12)); return g; }
function crateMesh() { const g = new THREE.Group(); g.add(bx(0.6, 0.45, 0.45, mat('crate', 0xb97a3a), 0, 0.22, 0)); g.add(bx(0.62, 0.08, 0.47, mWood, 0, 0.45, 0)); g.add(sph(0.12, mRed, 0, 0.55, 0)); return g; }

// ---- fx: additive starbursts + rings (pooled), popups, banner ----
const fxs = []; const ringGeo = new THREE.RingGeometry(0.85, 1, 40); ringGeo.userData.keep = true;
const sparkMat = (c) => new THREE.SpriteMaterial({ map: texStar, color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
function burst(x, y, z, color, size, n) {
  const cnt = n || 9;
  for (let i = 0; i < cnt; i++) {
    const a = i / cnt * Math.PI * 2 + Math.random(), sp = 2.5 + Math.random() * 3.5;
    const s = new THREE.Sprite(sparkMat(color)); s.scale.setScalar(size * 0.7); s.position.set(x, y, z); scene.add(s);
    fxs.push({ s: s, vx: Math.cos(a) * sp, vy: 2 + Math.random() * 3.5, vz: Math.sin(a) * sp, life: 0, max: 0.7 + Math.random() * 0.4, size: size, ring: false });
  }
  const rg = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  rg.rotation.x = -Math.PI / 2; rg.position.set(x, 0.15, z); scene.add(rg); fxs.push({ s: rg, vx: 0, vy: 0, vz: 0, life: 0, max: 0.6, size: size * 1.6, ring: true });
}
function fxUpdate(dt) {
  for (let i = fxs.length - 1; i >= 0; i--) {
    const f = fxs[i]; f.life += dt; const u = f.life / f.max;
    if (u >= 1) { scene.remove(f.s); f.s.material.dispose(); fxs.splice(i, 1); continue; }
    if (f.ring) { f.s.scale.setScalar(0.3 + f.size * u); f.s.material.opacity = 1 - u; }
    else { f.vy -= 9 * dt; f.s.position.x += f.vx * dt; f.s.position.y = Math.max(0.1, f.s.position.y + f.vy * dt); f.s.position.z += f.vz * dt; f.s.scale.setScalar(f.size * 0.7 * (1 - u * 0.7)); f.s.material.opacity = 1 - u; }
  }
}
const popLayer = document.getElementById('pop-layer'); const pops = [];
for (let i = 0; i < 14; i++) { const d = document.createElement('div'); d.className = 'pop'; popLayer.appendChild(d); pops.push({ el: d, t: 0, x: 0, y: 0, z: 0 }); }
function pop(x, y, z, text, color) { const q = pops.find((p) => p.t <= 0) || pops[0]; q.t = 1.3; q.x = x; q.y = y; q.z = z; q.el.textContent = text; q.el.style.color = color || '#fff'; }
const _v = new THREE.Vector3();
function popUpdate(dt) {
  pops.forEach((q) => {
    if (q.t <= 0) { q.el.style.display = 'none'; return; }
    q.t -= dt; _v.set(q.x, q.y + (1.3 - q.t) * 1.4, q.z).project(camera);
    q.el.style.display = 'block'; q.el.style.left = ((_v.x * 0.5 + 0.5) * 1280).toFixed(1) + 'px'; q.el.style.top = ((-_v.y * 0.5 + 0.5) * 720).toFixed(1) + 'px'; q.el.style.opacity = Math.min(1, q.t * 2).toFixed(2);
  });
}
const bannerEl = document.getElementById('banner'); const banner = { t: 0, text: '', sub: '' };
function bannerSet(text, sub, t) { banner.text = text; banner.sub = sub; banner.t = t; }
const htmlCache = {};
function setHtml(el, key, html) { if (!el || htmlCache[key] === html) return; htmlCache[key] = html; el.innerHTML = html; }

// ---- audio: voice clips + procedural SFX ----
let lastVoice = 0;
function voice(id) { try { const a = new Audio('./voices/opus/' + id + '.ogg'); a.volume = 0.8; a.play().catch(() => {}); } catch (e) { /* ignore */ } }
function say(id) { const t = performance.now(); if (t - lastVoice > 2600) { lastVoice = t; voice(id); } }
let ac = null;
function audioInit() { if (ac) return; try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; } }
function tone(f, d, type, vol, slide, delay) {
  if (!ac) return;
  try {
    const t0 = ac.currentTime + (delay || 0); const o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(f, t0); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t0 + d);
    g.gain.setValueAtTime(vol || 0.08, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    o.connect(g); g.connect(ac.destination); o.start(t0); o.stop(t0 + d + 0.02);
  } catch (e) { /* ignore */ }
}
function sfx(k) {
  switch (k) {
    case 'honk': tone(220, 0.16, 'square', 0.09); tone(277, 0.22, 'square', 0.09, 0, 0.1); break;
    case 'coin': tone(880, 0.06, 'square', 0.06); tone(1320, 0.1, 'square', 0.06, 0, 0.05); break;
    case 'bell': tone(1175, 0.5, 'sine', 0.12); tone(1568, 0.45, 'sine', 0.08, 0, 0.04); break;
    case 'pen': tone(392, 0.1, 'triangle', 0.12); tone(587, 0.16, 'triangle', 0.12, 0, 0.09); break;
    case 'pick': tone(300, 0.07, 'triangle', 0.12); tone(420, 0.08, 'triangle', 0.1, 0, 0.06); break;
    case 'toss': tone(240, 0.18, 'triangle', 0.12, 380); tone(520, 0.08, 'square', 0.06, 0, 0.18); break;
    case 'sell': [660, 880, 1100].forEach((f, i) => tone(f, 0.12, 'square', 0.07, 0, i * 0.07)); break;
    case 'splash': tone(420, 0.35, 'sawtooth', 0.1, -320); tone(110, 0.4, 'square', 0.1, -50, 0.08); break;
    case 'clear': [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, 'triangle', 0.12, 0, i * 0.11)); break;
    case 'lose': [392, 330, 262, 196].forEach((f, i) => tone(f, 0.22, 'triangle', 0.12, 0, i * 0.16)); break;
    case 'go': tone(660, 0.16, 'square', 0.09); tone(990, 0.22, 'square', 0.09, 0, 0.15); break;
    default: tone(180, 0.06, 'square', 0.05);
  }
}
['keydown', 'pointerdown', 'touchstart'].forEach((n) => window.addEventListener(n, audioInit, { passive: true }));

// ---- world (rebuilt per route) ----
const KINDS = ['COWS', 'SHEEP', 'CHICKENS'], KCOL = ['#ffffff', '#e8f0ff', '#ffe9a0'];
const ANIM_ID = ['anim_dairy_cow', 'animal_sheep_pbr', 'animal_chicken'], ANIM_H = [1.5, 1.0, 0.55];
function label(text, color, w) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const c = cv.getContext('2d');
  c.fillStyle = 'rgba(60,24,8,0.78)'; c.fillRect(0, 0, 256, 64); c.strokeStyle = '#ffcf5c'; c.lineWidth = 4; c.strokeRect(2, 2, 252, 60);
  c.fillStyle = color || '#ffe27a'; c.font = 'bold 34px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 128, 34);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), depthWrite: false, fog: false })); sp.scale.set(w || 3.2, (w || 3.2) / 4, 1); return sp;
}
function ringMesh(r, color, op) {
  const m = new THREE.Mesh(new THREE.RingGeometry(r - 0.16, r, 48), new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: op || 0.6, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.09; return m;
}
function fenceRect(w, d) {
  const g = new THREE.Group();
  [[0, d / 2, w, 0.08, 0.08], [0, -d / 2, w, 0.08, 0.08], [w / 2, 0, 0.08, 0.08, d], [-w / 2, 0, 0.08, 0.08, d]].forEach((s) => {
    g.add(bx(s[2] || 0.08, 0.08, s[4] || 0.08, mWood2, s[0], 0.75, s[1])); g.add(bx(s[2] || 0.08, 0.08, s[4] || 0.08, mWood2, s[0], 0.45, s[1]));
  });
  for (let x = -w / 2; x <= w / 2 + 0.01; x += w / 4) { g.add(bx(0.14, 0.95, 0.14, mWood, x, 0.47, d / 2)); g.add(bx(0.14, 0.95, 0.14, mWood, x, 0.47, -d / 2)); }
  for (let z = -d / 2 + d / 2; z < d / 2; z += d / 2) { g.add(bx(0.14, 0.95, 0.14, mWood, w / 2, 0.47, z)); g.add(bx(0.14, 0.95, 0.14, mWood, -w / 2, 0.47, z)); }
  return g;
}
function deckAt(x, z) { for (const b of S.L.bridges) if (inRect(b, x, z)) return 0.4; return 0; }
let WD = null; const waterTexs = [];
const trac = mkHolder('vehicle_tractor_farm', { h: 2.0, yaw: MODEL_YAW.vehicle_tractor_farm }, procTractor()); scene.add(trac.g);
const farmer = mkHolder('human_farmer_sunny', { h: 1.7, yaw: MODEL_YAW.human_farmer_sunny, rz: QP }, procFarmer()); scene.add(farmer.g);
const heldBale = baleMesh(), heldCrate = crateMesh(); heldBale.position.y = 2.1; heldCrate.position.y = 2.1; heldBale.visible = heldCrate.visible = false; farmer.g.add(heldBale); farmer.g.add(heldCrate);
const wagonG = [];
for (let i = 0; i < 3; i++) {
  const g = new THREE.Group(); g.add(procWagon()); const bs = [];
  for (let k = 0; k < 3; k++) { const b = baleMesh(); b.position.set(-0.55 + k * 0.55, 0.6, 0); b.scale.set(0.9, 1.3, 2.4); g.add(b); bs.push(b); }
  g.visible = false; scene.add(g); wagonG.push({ g: g, bs: bs });
}
const flyers = [];
function buildWorld() {
  if (WD) { scene.remove(WD.g); WD.holders.forEach((h) => { const i = live.indexOf(h); if (i >= 0) live.splice(i, 1); }); disposeTree(WD.g); }
  waterTexs.length = 0;
  const L = S.L, g = new THREE.Group(); scene.add(g);
  WD = { g: g, holders: [], coin: [], animal: [], bells: [], rings: [] };
  const addH = (h, x, y, z) => { h.g.position.set(x, y, z); g.add(h.g); WD.holders.push(h); return h; };
  L.rivers.forEach((r) => {
    const x0 = Math.max(r.x0, -38), x1 = Math.min(r.x1, 38), z0 = Math.max(r.z0, -26), z1 = Math.min(r.z1, 26);
    const tx = waterTex.clone(); tx.needsUpdate = true; tx.repeat.set((x1 - x0) / 7, (z1 - z0) / 7); waterTexs.push(tx);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.25, metalness: 0.1, emissive: 0x0d3a66, emissiveIntensity: 0.35 }));
    m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, 0.03, (z0 + z1) / 2); m.receiveShadow = true; g.add(m);
    g.add(bx(x1 - x0 + 0.5, 0.06, z1 - z0 + 0.5, mat('mud', 0x8a5a2a), (x0 + x1) / 2, -0.05, (z0 + z1) / 2));
  });
  L.bridges.forEach((b) => {
    const lx = (b.x1 - b.x0) >= (b.z1 - b.z0), len = lx ? b.x1 - b.x0 : b.z1 - b.z0, wid = lx ? b.z1 - b.z0 : b.x1 - b.x0;
    const bg = new THREE.Group(); bg.position.set((b.x0 + b.x1) / 2, 0, (b.z0 + b.z1) / 2); bg.rotation.y = lx ? 0 : Math.PI / 2; g.add(bg);
    const nT = Math.max(1, Math.round(len / 2.6)), tw = len / nT;
    bg.add(procDeck(len, wid));
    for (let k = 0; k < nT; k++) { const h = mkHolder('landmark_wooden_bridge', { w: tw, dz: wid * 0.96, sy: 0.4 }, null); h.g.position.set(-len / 2 + (k + 0.5) * tw, 0.34, 0); bg.add(h.g); WD.holders.push(h); }
    [-1, 1].forEach((s) => { for (let k = 0; k <= nT; k++) bg.add(bx(0.14, 0.9, 0.14, mWood, -len / 2 + k * tw, 0.7, s * (wid / 2 - 0.05))); bg.add(bx(len, 0.1, 0.1, mWood2, 0, 1.1, s * (wid / 2 - 0.05))); });
  });
  for (let i = 0; i + 1 < L.path.length; i++) {
    const a = L.path[i], b = L.path[i + 1], d = dist(a.x, a.z, b.x, b.z);
    if (lineClear(a.x, a.z, b.x, b.z)) { const m = bx(d, 0.03, 3.4, mat('road', 0xc9964a, 0.95), (a.x + b.x) / 2, 0.035, (a.z + b.z) / 2); m.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x); m.castShadow = false; g.add(m); }
    const c = cyl(1.7, 0.03, mat('road', 0xc9964a, 0.95), a.x, 0.035, a.z, 0, 16); c.castShadow = false; g.add(c);
  }
  L.pens.forEach((q, i) => {
    const fr = fenceRect(6.2, 4.4); fr.position.set(q.x, 0, q.z); g.add(fr);
    g.add(bx(5.8, 0.05, 4.0, mHay2, q.x, 0.03, q.z)); const lb = label(KINDS[q.k], KCOL[q.k], 3); lb.position.set(q.x, 2.5, q.z + 2.3); g.add(lb);
    const bg = new THREE.Group(); bg.position.set(q.bx, 0, q.bz); bg.add(cyl(0.1, 2.0, mWood, 0, 1.0, 0)); bg.add(bx(0.9, 0.1, 0.1, mWood, 0.4, 1.95, 0));
    const bell = new THREE.Group(); bell.position.set(0.8, 1.9, 0); const cone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.4, 14), mGold); cone.position.y = -0.25; cone.castShadow = true; bell.add(cone); bell.add(sph(0.07, mGold, 0, -0.5, 0)); bg.add(bell);
    const rg = ringMesh(P.reach, 0xffd24d, 0.5); bg.add(rg); WD.rings.push(rg); g.add(bg); WD.bells[i] = { g: bell, sw: 0 };
  });
  L.hay.forEach((h) => {
    const hg = new THREE.Group(); hg.position.set(h.x, 0, h.z);
    [[-0.5, 0.5, 0], [0.5, 0.5, 0], [0, 1.4, 0]].forEach((p) => { const c = cyl(0.55, 0.95, mHay, p[0], p[1], p[2], Math.PI / 2, 16); c.rotation.y = 0.3; hg.add(c); });
    const lb = label('HAY', '#ffe27a', 1.8); lb.position.y = 2.7; hg.add(lb); const rg = ringMesh(P.reach, 0xffe27a, 0.4); hg.add(rg); WD.rings.push(rg); g.add(hg);
  });
  { const sh = mkHolder('landmark_market_stall', { h: 2.4, yaw: MODEL_YAW.landmark_market_stall }, procStall()); addH(sh, L.stall.x, 0, L.stall.z); sh.g.rotation.y = Math.atan2(L.park.z - L.stall.z, L.stall.x - L.park.x) + Math.PI / 2 * 0;
    const lb = label('MARKET', '#fff2b8', 3.2); lb.position.set(L.stall.x, 3.6, L.stall.z); g.add(lb);
    const pr = ringMesh(P.parkR, 0xff6a3c, 0.55); pr.position.set(L.park.x, 0.09, L.park.z); g.add(pr); WD.park = pr;
    const sr = ringMesh(P.stallReach - 0.5, 0xffe27a, 0.4); sr.position.set(L.stall.x, 0.09, L.stall.z); g.add(sr); WD.rings.push(sr);
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; const fl = new THREE.Group(); fl.position.set(L.park.x + Math.cos(a) * P.parkR, 0, L.park.z + Math.sin(a) * P.parkR); fl.add(cyl(0.05, 1.8, mWood, 0, 0.9, 0)); fl.add(bx(0.7, 0.4, 0.04, k % 2 ? mRed : mHay, 0.35, 1.6, 0)); g.add(fl); } }
  L.coins.forEach((c, i) => { const h = mkHolder('plat_star_coin', { h: 0.9 }, procCoin()); addH(h, c.x, 1.0, c.z); WD.coin[i] = h; });
  L.animals.forEach((a, i) => { const h = mkHolder(ANIM_ID[a.k], { h: ANIM_H[a.k], yaw: MODEL_YAW[ANIM_ID[a.k]] }, procAnimal(a.k)); addH(h, a.hx, 0, a.hz); WD.animal[i] = h; });
  // scenery: red barn + silo behind the pens, trees, wheat tufts
  { const bn = new THREE.Group(); bn.position.set(-24, 0, -26); bn.add(bx(8, 4.4, 6, mRed, 0, 2.2, 0)); const rf = bx(8.6, 0.4, 3.6, mat('roof', 0x6b2a1a), 0, 5.2, 1.5); rf.rotation.x = 0.55; const rf2 = bx(8.6, 0.4, 3.6, mat('roof', 0x6b2a1a), 0, 5.2, -1.5); rf2.rotation.x = -0.55; bn.add(rf); bn.add(rf2);
    bn.add(bx(2.4, 3, 0.2, mWhite, 0, 1.5, 3.05)); bn.add(bx(0.2, 3, 0.2, mRed, 0, 1.5, 3.12)); bn.add(cyl(1.3, 6, mat('silo', 0xd8d2c4), 5.5, 3, -1)); bn.add(sph(1.3, mat('silo2', 0xb8321f), 5.5, 6, -1)); g.add(bn); }
  for (let k = 0; k < 11; k++) { const t = new THREE.Group(); t.position.set(-36 + k * 7.4 + (k % 3), 0, -28 + (k % 2) * 2.5); t.add(cyl(0.3, 2, mWood, 0, 1, 0)); t.add(sph(1.6, mat('leaf' + (k % 2), k % 2 ? 0xd9962b : 0x8a9a3a), 0, 3.0, 0)); g.add(t); }
  { const geo = new THREE.BoxGeometry(0.09, 1, 0.09), im = new THREE.InstancedMesh(geo, mat('wheat', 0xe8b53a, 0.8), 260), m4 = new THREE.Matrix4(); let n = 0, guard = 0;
    while (n < 260 && guard++ < 4000) {
      const x = -35 + Math.random() * 70, z = -24 + Math.random() * 48; if (inWater(x, z) || nearRiver(x, z, 0.8)) continue;
      let ok = true; for (const p of L.path) if (dist(x, z, p.x, p.z) < 3.3) { ok = false; break; }
      if (ok) for (const q of L.pens) if (dist(x, z, q.x, q.z) < 5 || dist(x, z, q.bx, q.bz) < 2) ok = false;
      if (ok) for (const h of L.hay) if (dist(x, z, h.x, h.z) < 2.4) ok = false;
      if (!ok || dist(x, z, L.stall.x, L.stall.z) < 4) continue;
      const hh = 0.5 + Math.random() * 0.6; m4.compose(new THREE.Vector3(x, hh / 2, z), new THREE.Quaternion().setFromEuler(new THREE.Euler((Math.random() - 0.5) * 0.3, Math.random() * 3, (Math.random() - 0.5) * 0.3)), new THREE.Vector3(1, hh, 1)); im.setMatrixAt(n++, m4);
    }
    im.count = n; im.castShadow = false; g.add(im); }
}

// ---- pointers + visuals ----
let tAnim = 0, shake = 0, lastSplashT = -99, tipI = 0, tipT = 0;
const lerpAng = (a, b, k) => a + wrap(b - a) * k;
const yawOf = (fx, fz) => Math.atan2(-fz, fx);
function setActor(h, x, y, z, yaw, dt, k) { h.g.position.set(x, y, z); h.g.rotation.y = lerpAng(h.g.rotation.y, yaw, Math.min(1, dt * (k || 14))); }
function updateVisuals(dt) {
  tAnim += dt; const T = S.T, p = S.p2;
  trac.g.position.y += (deckAt(T.x, T.z) - trac.g.position.y) * Math.min(1, dt * 10);
  trac.g.position.x = T.x; trac.g.position.z = T.z; trac.g.rotation.y = -T.h; lively(trac, tAnim, Math.abs(T.v) > 0.3, 0.5); play(trac, Math.abs(T.v) > 0.3 ? ['drive'] : ['idle']);
  wagonG.forEach((wg, i) => {
    const w = S.W[i]; wg.g.visible = !!w; if (!w) return;
    wg.g.position.set(w.x, deckAt(w.x, w.z), w.z); wg.g.rotation.y = -w.h;
    wg.bs.forEach((b, k) => { b.visible = k < w.load; b.position.y = 0.6 + Math.sin(tAnim * 3 + k) * 0.01; });
  });
  setActor(farmer, p.x, deckAt(p.x, p.z), p.z, yawOf(p.fx, p.fz), dt); lively(farmer, tAnim, p.mv === 1, 1); play(farmer, p.mv ? ['walk'] : ['idle']);
  heldBale.visible = p.hold === 1; heldCrate.visible = p.hold === 2; heldBale.rotation.y = heldCrate.rotation.y = tAnim * 2;
  S.animals.forEach((a, i) => {
    const h = WD.animal[i]; if (!h) return; const mv = a.st === 1 || (a.st === 0 && dist(a.x, a.z, a.tx, a.tz) > 0.2);
    setActor(h, a.x, 0, a.z, yawOf(a.fx, a.fz), dt, 8); lively(h, tAnim, mv, a.st === 1 ? 1.4 : 0.8); play(h, mv ? ['walk'] : ['idle']);
  });
  S.coinOn.forEach((on, i) => { const h = WD.coin[i]; h.g.visible = on; if (on) { h.g.rotation.y = tAnim * 3 + i; h.g.position.y = 1.0 + Math.sin(tAnim * 3 + i) * 0.12; } });
  WD.bells.forEach((b, i) => { b.sw *= Math.exp(-2.2 * dt); b.g.rotation.z = Math.sin(tAnim * 22) * b.sw; });
  const pulse = 0.4 + Math.sin(tAnim * 4) * 0.2; WD.rings.forEach((r) => { r.material.opacity = pulse; }); WD.park.material.opacity = 0.35 + Math.sin(tAnim * 3) * 0.2;
  waterTexs.forEach((t) => { t.offset.x = tAnim * 0.03; t.offset.y = tAnim * 0.05; });
  for (let i = flyers.length - 1; i >= 0; i--) {
    const f = flyers[i]; f.t += dt / 0.42; const w = S.W[f.w];
    if (f.t >= 1 || !w) { scene.remove(f.m); flyers.splice(i, 1); continue; }
    f.m.position.set(f.x0 + (w.x - f.x0) * f.t, 1.8 + (1 - (2 * f.t - 1) * (2 * f.t - 1)) * 2.2 - f.t * 1.0, f.z0 + (w.z - f.z0) * f.t); f.m.rotation.y += dt * 8;
  }
  if (shake > 0) shake = Math.max(0, shake - dt * 2);
  camera.position.set((Math.random() - 0.5) * shake * 0.8, 50 + (Math.random() - 0.5) * shake * 0.8, 33); camera.lookAt(0, 0, 1.5);
  keyL.target.position.set(0, 0, 0);
}

// ---- events -> sfx / vfx / voice ----
function bannerClear() { banner.t = 0; }
function onEvent(e) {
  const T = S.T, p = S.p2, L = S.L;
  switch (e.t) {
    case 'level': buildWorld(); bannerSet('ROUTE ' + (S.lvl + 1) + ' - ' + L.name.toUpperCase(), 'Press any key to roll out', 99); say(S.lvl === 0 ? 'guide_coop_join' : 'guide_follow'); break;
    case 'go': bannerSet('HARVEST TIME!', '', 1.1); sfx('go'); say('race_go'); break;
    case 'gear': sfx('honk'); burst(T.x, 2.4, T.z, 0xfff0a0, 0.9, 5); pop(T.x, 3.2, T.z, e.a ? 'LOW GEAR: slower, stronger pull' : 'HIGH GEAR: faster', '#ffe27a'); break;
    case 'coin': { const c = L.coins[e.a]; burst(c.x, 1.0, c.z, 0xffd24d, 0.9, 7); sfx('coin'); pop(c.x, 1.8, c.z, '+' + e.b, '#ffd24d'); break; }
    case 'bell': { const q = L.pens[e.a]; WD.bells[e.a].sw = 0.9; sfx('bell'); pop(q.bx, 2.6, q.bz, e.b > 0 ? KINDS[q.k] + ' coming x' + e.b : 'No ' + KINDS[q.k].toLowerCase() + ' left to call', '#ffe27a'); if (e.b > 0) say('guide_fetch'); break; }
    case 'penned': { const q = L.pens[e.a]; burst(q.x, 1.2, q.z, 0xfff0a0, 1.2, 9); sfx('pen'); pop(q.x, 2.2, q.z, '+' + e.b + ' penned!', '#a8ffb0'); break; }
    case 'crate': { const q = L.pens[e.a]; sfx('pick'); pop(q.x, 2.4, q.z, 'CRATE!', '#ffd9a0'); break; }
    case 'pick': { const h = L.hay[e.a]; sfx('pick'); pop(h.x, 2.4, h.z, 'BALE!', '#ffe27a'); break; }
    case 'toss': { const w = S.W[e.a]; const m = baleMesh(); m.position.set(p.x, 1.8, p.z); scene.add(m); flyers.push({ m: m, w: e.a, t: 0, x0: p.x, z0: p.z }); sfx('toss'); burst(w.x, 1.2, w.z, 0xffd24d, 0.9, 6); pop(w.x, 2.2, w.z, '+' + e.b, '#ffe27a'); break; }
    case 'full': pop(p.x, 2.6, p.z, 'Wagons are full!', '#ff9a7a'); sfx('x'); break;
    case 'nowagon': pop(p.x, 2.6, p.z, 'Get closer to a wagon!', '#ff9a7a'); sfx('x'); break;
    case 'nostall': pop(p.x, 2.6, p.z, 'Carry it to the market stall!', '#ff9a7a'); sfx('x'); break;
    case 'nothing': pop(p.x, 2.6, p.z, 'Stand by a bell, pen or hay', '#ffd9a0'); sfx('x'); break;
    case 'deliver': burst(L.stall.x, 1.8, L.stall.z, 0xff6a3c, 1.6, 12); sfx('sell'); pop(L.stall.x, 3.0, L.stall.z, 'SOLD! +' + e.b, '#ffd24d'); say('guide_celebrate'); break;
    case 'combo': pop(T.x, 3.4, T.z, 'COMBO x' + e.a + '!', '#9be7ff'); break;
    case 'splash': burst(S.splashAt.x, 0.6, S.splashAt.z, 0x6ec8ff, 2.2, 14); shake = 1; lastSplashT = S.t; sfx('splash'); say('race_bump'); pop(S.splashAt.x, 2.4, S.splashAt.z, 'SPLASH! -' + e.a + ' bales', '#ff9a7a'); bannerSet('SPLASH!', 'Tries left: ' + S.lives + '  -  line up straight before the bridge', 1.6); break;
    case 'clear': burst(T.x, 2, T.z, 0xffd24d, 2.4, 14); burst(L.stall.x, 2, L.stall.z, 0xff6a3c, 2.4, 14); sfx('clear'); say('race_win_player'); bannerSet('ROUTE CLEAR!', 'Time bonus +' + S.lastClear.tb + (S.lastClear.fl ? '  |  flawless +' + S.lastClear.fl : ''), 99); break;
    case 'win': for (let i = 0; i < 6; i++) burst(-14 + i * 5.6, 2 + (i % 3), L.park.z - 4 + (i % 2) * 6, [0xffd24d, 0xff6ad5, 0x38e0ff, 0x7cff6b][i & 3], 2, 10); sfx('clear'); say('guide_party_win'); bannerSet('HARVEST HEROES!', 'Final score ' + S.score + '  |  Space / Enter / R to play again', 999); break;
    case 'lose': sfx('lose'); say('race_behind'); bannerSet(S.reason === 'TIME UP' ? 'TIME UP!' : 'OUT OF TRIES!', 'Space / Enter = retry this route   |   R = restart', 999); break;
    default: break;
  }
}

// ---- hud ----
const hudTl = document.getElementById('hud-tl'), scoreBox = document.getElementById('score-box'), hintBox = document.getElementById('hint-box'), subBox = document.getElementById('sub-box');
const TIPS = [
  'Pulling load: every hay bale makes the tractor slower to speed up AND slower to stop.',
  'A trailer is a lever around its hitch - it swings wide on corners, so straighten up before a bridge.',
  'Heavier loads need more time to stop - start braking (S) early, long before the bridge!',
  'Levers: a long drawbar swings the wagon around the hitch. Steer wide, then line up with the planks.',
  'Spread the weight: toss bales on every wagon - three small piles beat one tall heap.'
];
function hintLine() {
  const ph = S.phase, T = S.T;
  if (ph === 'intro') return 'Golden hour on the farm! P1 drives the convoy, P2 runs the barnyard. Press any key to roll out.';
  if (ph === 'clear') return 'Route complete - the market is buzzing!';
  if (ph === 'win') return 'All three farm routes delivered. Fantastic teamwork!';
  if (ph === 'lose') return S.reason === 'TIME UP' ? 'Sunset came too soon. Try again - toss bales while the tractor rolls!' : 'Too many splashes! Heavy wagons are hard to steer - slow down early.';
  if (S.t - lastSplashT < 6) return 'Splash! The trailer swung wide. Heavier loads need more time to stop - brake early and line up straight.';
  if (S.p2.hold === 1) return 'P2: stand near a wagon and press Enter to toss the bale on board.';
  if (S.p2.hold === 2) return 'P2: carry the crate to the MARKET stall and press Enter to sell it.';
  if (bales() >= 3 && stopDist() > 7) return 'Heavier loads need more time to stop - stopping needs ' + stopDist().toFixed(0) + ' m with this load. Brake early!';
  tipT += 1 / 60; if (tipT > 7) { tipT = 0; tipI = (tipI + 1) % TIPS.length; }
  return TIPS[tipI];
}
function updateHud() {
  const L = S.L, r = aiRoles();
  setHtml(hudTl, 'tl', '<div class="t">GOLDEN HARVEST</div><div class="s">Route ' + (S.lvl + 1) + ' of ' + LEVELS.length + '</div><div class="s lv">Tries ' + S.lives + '</div>');
  setHtml(scoreBox, 'sc', '<div class="n">' + S.score + '</div><div class="c">' + (S.combo > 1 ? 'COMBO x' + mult() + ' (' + S.combo + ')' : 'no combo') + (aiOn ? ' | AI ' + (r.r1 ? 'P1 ' : '') + (r.r2 ? 'P2' : '') : '') + '</div>');
  setHtml(hintBox, 'hint', '<div class="a">' + hintLine() + '</div><div class="b">P1 WASD (Space = gear)  |  P2 Arrows + Enter  |  Tab = AI buddy  |  R = reset</div>');
  setHtml(subBox, 'sub', 'Bales ' + bales() + '/' + L.qb + '  |  Crates ' + S.crates + '/' + L.qc + '  |  Load x' + loadMass().toFixed(1) + '  |  Gear ' + (S.low ? 'LOW' : 'HIGH') + '  |  Stop ' + stopDist().toFixed(0) + ' m  |  Time ' + Math.ceil(S.time));
  let bt = '', bs = '';
  if (S.phase === 'intro') { bt = 'ROUTE ' + (S.lvl + 1) + ' - ' + L.name.toUpperCase(); bs = 'Rolling out in ' + Math.ceil(Math.max(0, S.readyT)) + '  -  or press any key'; }
  else if (banner.t > 0 && banner.text) { bt = banner.text; bs = banner.sub; }
  setHtml(bannerEl, 'bn', bt ? '<div class="bt">' + bt + '</div><div class="bs">' + bs + '</div>' : '');
  if (bannerEl) bannerEl.style.display = bt ? 'block' : 'none';
}

// ---- input + main loop ----
let lastT = performance.now(), acc = 0; const padPrev = [false, false, false, false, false, false, false, false];
function readHuman() {
  const c1 = { x: (held.KeyD ? 1 : 0) - (held.KeyA ? 1 : 0), z: (held.KeyS ? 1 : 0) - (held.KeyW ? 1 : 0), act: actQ.p1 };
  const c2 = { x: (held.ArrowRight ? 1 : 0) - (held.ArrowLeft ? 1 : 0), z: (held.ArrowDown ? 1 : 0) - (held.ArrowUp ? 1 : 0), act: actQ.p2 };
  let pads = []; try { pads = navigator.getGamepads ? navigator.getGamepads() : []; } catch (e) { pads = []; }
  for (let i = 0; i < 4; i++) {
    const gp = pads && pads[i]; if (!gp) continue; const tg = i % 2 === 0 ? c1 : c2; const b = gp.buttons || [];
    let ax = gp.axes[0] || 0, az = gp.axes[1] || 0; if (Math.abs(ax) < 0.2) ax = 0; if (Math.abs(az) < 0.2) az = 0;
    const pr = (k) => !!(b[k] && b[k].pressed);
    if (pr(14)) ax -= 1; if (pr(15)) ax += 1; if (pr(12)) az -= 1; if (pr(13)) az += 1;
    tg.x += ax; tg.z += az;
    const a = pr(0), bb = pr(1) || pr(2);
    if (a && !padPrev[i]) tg.act = true;
    if (bb && !padPrev[i + 4]) tg.act = true;
    padPrev[i] = a; padPrev[i + 4] = bb;
  }
  [c1, c2].forEach((c) => { c.x = clamp(c.x, -1, 1); c.z = clamp(c.z, -1, 1); });
  if (c1.x || c1.z || c1.act) S.tin1 = S.t; if (c2.x || c2.z || c2.act) S.tin2 = S.t;
  actQ.p1 = false; actQ.p2 = false;
  return { c1: c1, c2: c2 };
}
const ZERO1 = { x: 0, z: 0, act: false }, ZERO2 = { x: 0, z: 0, act: false };
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0.0001, (now - lastT) / 1000)); lastT = now;
  const hum = readHuman(); const r = aiRoles(); acc += dt; let first = true, n = 0;
  while (acc >= DT && n < 6) {
    let c1 = hum.c1, c2 = hum.c2; const alive = S.phase !== 'win' && S.phase !== 'lose' && S.phase !== 'clear';
    if (r.r1) c1 = alive ? aiP1() : ZERO1; else if (!first) c1 = { x: c1.x, z: c1.z, act: false };
    if (r.r2) c2 = alive ? aiP2() : ZERO2; else if (!first) c2 = { x: c2.x, z: c2.z, act: false };
    stepSim(DT, c1, c2); acc -= DT; first = false; n++;
  }
  if (n === 6) acc = 0;
  S.ev.splice(0, S.ev.length).forEach(onEvent);
  if (banner.t > 0 && banner.t < 90) banner.t -= dt;
  live.forEach((h) => { if (h.mixer) h.mixer.update(dt); });
  updateVisuals(dt); fxUpdate(dt); popUpdate(dt); updateHud();
  renderer.render(scene, camera);
}
window.addEventListener('keydown', (e) => {
  if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter'].indexOf(e.code) >= 0) e.preventDefault();
  if (e.repeat) return;
  if (e.code === 'Tab') { aiOn = !aiOn; pop(S.T.x, 3.2, S.T.z, aiOn ? 'AI BUDDY ON' : 'AI BUDDY OFF', '#93c5fd'); return; }
  if (e.code === 'KeyR') { resetAll(); return; }
  keyDown(e.code);
});
window.addEventListener('keyup', (e) => { keyUp(e.code); });
window.addEventListener('blur', () => { Object.keys(held).forEach((k) => { held[k] = false; }); });
resetAll();
S.ev.splice(0, S.ev.length).forEach(onEvent);
requestAnimationFrame(frame);
