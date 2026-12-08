// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// MIT License - Wishsmith
import * as THREE from './toybox_juice/vendor/three.module.js';
import { GLTFLoader } from './toybox_juice/vendor/GLTFLoader.js';
import * as SkeletonUtils from './toybox_juice/vendor/SkeletonUtils.js';

const GAME_ID = "stack_and_balance";
const GAME_GENRE = "stack_and_balance";
const RECIPE_THEME = {"sky":"#7dd3fc","ground":"#4ade80","accent":"#facc15"};
const RECIPE_ASSETS = ["anim_koala_cute","anim_penguin_waddle","anim_rain_frog","anim_red_panda","anim_hero_gardener","anim_hero_adventurer","anim_plat_spring_bounce"];
const RECIPE_PARAMS = {"gravity":9.8,"plankHalf":3.8,"slotStep":0.8,"slotMax":4,"pivotY":2.2,"surfaceV":0.4,"bottomV":0.2,"springK":330,"dampingRatio":0.2,"plankInertia":8,"inertiaScale":0.55,"maxTilt":0.55,"slideAngle":0.42,"shedInterval":0.55,"maxDrops":3,"maxColumn":5,"leanK":60,"leanDamp":5.5,"leanDrive":0.9,"leanLimit":0.5,"carrierSpeed":5.4,"carrierAccel":14,"arenaHalf":7.7,"padX":6.5,"tossTime":0.7,"tossArc":1.9,"landImpulse":3.2,"propForce":24,"reachY":2.3,"steadyAngle":0.12,"steadyOmega":0.7,"steadyHold":2.2,"windTorque":5,"windPush":1.8,"breeze":1.6,"padDelay":0.9,"clearTime":3.4,"lostTime":3,"types":[{"key":"koala","id":"anim_koala_cute","mass":1.3,"h":1,"color":"#94a3b8","accent":"#e2e8f0"},{"key":"penguin","id":"anim_penguin_waddle","mass":1,"h":1.1,"color":"#1e293b","accent":"#f8fafc"},{"key":"frog","id":"anim_rain_frog","mass":0.5,"h":0.6,"color":"#22c55e","accent":"#bbf7d0"},{"key":"panda","id":"anim_red_panda","mass":0.9,"h":1,"color":"#ea580c","accent":"#fed7aa"}],"stages":[{"name":"Warm Up Wobble","count":4,"height":2,"queue":7,"gustFirst":9,"gustEvery":11,"gustStrength":1.1,"gustWarn":2,"gustLen":1.6},{"name":"Breezy Meadow","count":6,"height":3,"queue":10,"gustFirst":7,"gustEvery":8,"gustStrength":1.8,"gustWarn":1.9,"gustLen":1.7},{"name":"Gale Garden","count":7,"height":3,"queue":11,"gustFirst":6,"gustEvery":6.5,"gustStrength":2.4,"gustWarn":1.8,"gustLen":1.8},{"name":"Typhoon Totem","count":8,"height":4,"queue":13,"gustFirst":5,"gustEvery":5.5,"gustStrength":3,"gustWarn":1.7,"gustLen":1.9}]};

// ===================== SIM (deterministic, fixed step) =====================
const DEF = {
  gravity: 9.8,
  plankHalf: 3.8,
  slotStep: 0.8,
  slotMax: 4,
  pivotY: 2.2,
  surfaceV: 0.4,
  bottomV: 0.2,
  springK: 330,
  dampingRatio: 0.2,
  plankInertia: 8,
  inertiaScale: 0.55,
  maxTilt: 0.55,
  slideAngle: 0.42,
  shedInterval: 0.55,
  maxDrops: 3,
  maxColumn: 5,
  leanK: 60,
  leanDamp: 5.5,
  leanDrive: 0.9,
  leanLimit: 0.5,
  carrierSpeed: 5.4,
  carrierAccel: 14,
  arenaHalf: 7.7,
  padX: 6.5,
  tossTime: 0.7,
  tossArc: 1.9,
  landImpulse: 3.2,
  propForce: 24,
  reachY: 2.3,
  steadyAngle: 0.12,
  steadyOmega: 0.7,
  steadyHold: 2.2,
  windTorque: 5.0,
  windPush: 1.8,
  breeze: 1.6,
  padDelay: 0.9,
  clearTime: 3.4,
  lostTime: 3.0,
  types: [
    { key: 'koala', id: 'anim_koala_cute', mass: 1.3, h: 1.0, color: '#94a3b8', accent: '#e2e8f0' },
    { key: 'penguin', id: 'anim_penguin_waddle', mass: 1.0, h: 1.1, color: '#1e293b', accent: '#f8fafc' },
    { key: 'frog', id: 'anim_rain_frog', mass: 0.5, h: 0.6, color: '#22c55e', accent: '#bbf7d0' },
    { key: 'panda', id: 'anim_red_panda', mass: 0.9, h: 1.0, color: '#ea580c', accent: '#fed7aa' }
  ],
  stages: [
    { name: 'Warm Up Wobble', count: 4, height: 2, queue: 7, gustFirst: 9, gustEvery: 11, gustStrength: 1.1, gustWarn: 2.0, gustLen: 1.6 },
    { name: 'Breezy Meadow', count: 6, height: 3, queue: 10, gustFirst: 7, gustEvery: 8, gustStrength: 1.8, gustWarn: 1.9, gustLen: 1.7 },
    { name: 'Gale Garden', count: 7, height: 3, queue: 11, gustFirst: 6, gustEvery: 6.5, gustStrength: 2.4, gustWarn: 1.8, gustLen: 1.8 },
    { name: 'Typhoon Totem', count: 8, height: 4, queue: 13, gustFirst: 5, gustEvery: 5.5, gustStrength: 3.0, gustWarn: 1.7, gustLen: 1.9 }
  ]
};

function mergeParams(user) {
  const out = {};
  for (const k in DEF) out[k] = DEF[k];
  const u = user || {};
  for (const k in u) {
    if (k === 'types' || k === 'stages') continue;
    if (typeof u[k] === 'number' && typeof DEF[k] === 'number' && isFinite(u[k])) out[k] = u[k];
  }
  if (Array.isArray(u.types) && u.types.length >= 2) {
    out.types = u.types.map((t, i) => Object.assign({}, DEF.types[i % DEF.types.length], t));
  }
  if (Array.isArray(u.stages) && u.stages.length >= 1) {
    out.stages = u.stages.map((s, i) => Object.assign({}, DEF.stages[Math.min(i, DEF.stages.length - 1)], s));
  }
  return out;
}

const P = mergeParams(typeof RECIPE_PARAMS !== 'undefined' ? RECIPE_PARAMS : {});
const NSLOT = P.slotMax * 2 + 1;

function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function sgn(v) { return v < 0 ? -1 : 1; }

function rndNext(W) {
  W.seed = (Math.imul(W.seed, 1664525) + 1013904223) >>> 0;
  return W.seed / 4294967296;
}

function newPlayer(idx) {
  return { idx: idx, x: idx === 0 ? -2.5 : 2.5, z: idx === 0 ? 0.9 : -0.9, vx: 0, face: idx === 0 ? 1 : -1, carry: null, prevAct: false, propping: false, mx: 0, act: false, tossT: 0, hopT: 0, ai: { t: 0, tx: 0, mode: 'idle', press: 0 } };
}

function newWorld() {
  const W = {
    stage: 0, phase: 'play', phaseT: 0, time: 0, stageTime: 0, score: 0, stageScore0: 0,
    combo: 0, bestCombo: 0, drops: 0, landed: 0, th: 0, om: 0, al: 0, kEff: P.springK,
    cols: [], crit: [], pads: [], players: [newPlayer(0), newPlayer(1)],
    wind: { state: 'idle', t: 0, next: 8, dir: 1, str: 0, len: 1, warn: 1 },
    windNow: 0, steadyT: 0, shedT: 0, queueLeft: 0, spawned: 0, seq: [], events: [],
    aiOn: true, seed: 12345, nextId: 1, tallest: 0, standing: 0, bannerT: 0, attempt: 0, flights: 0
  };
  for (let i = 0; i < NSLOT; i++) W.cols.push({ items: [], lean: 0, leanV: 0 });
  W.pads.push({ x: -P.padX, crit: null, cd: 0.4 });
  W.pads.push({ x: P.padX, crit: null, cd: 0.9 });
  startStage(W, 0, false);
  return W;
}

function ev(W, t, a, b, c) { W.events.push({ t: t, a: a, b: b, c: c }); }

function startStage(W, idx, keepScore) {
  const st = P.stages[idx];
  for (const c of W.crit) c.removed = true;
  W.crit = [];
  W.stage = idx;
  W.phase = 'play';
  W.phaseT = 0;
  W.stageTime = 0;
  W.th = 0; W.om = 0; W.al = 0;
  W.combo = 0; W.drops = 0; W.landed = 0;
  W.steadyT = 0; W.shedT = 0; W.windNow = 0;
  W.attempt += 1;
  W.seed = (1000 + idx * 7919 + W.attempt * 31) >>> 0;
  W.queueLeft = st.queue; W.spawned = 0;
  W.seq = [];
  for (let i = 0; i < st.queue; i++) W.seq.push(Math.floor(rndNext(W) * P.types.length) % P.types.length);
  for (const col of W.cols) { col.items = []; col.lean = 0; col.leanV = 0; }
  W.pads[0].crit = null; W.pads[0].cd = 0.5;
  W.pads[1].crit = null; W.pads[1].cd = 1.0;
  for (const p of W.players) { p.carry = null; p.propping = false; p.tossT = 0; }
  W.wind.state = 'idle'; W.wind.next = st.gustFirst; W.wind.str = 0; W.wind.t = 0;
  W.wind.dir = (idx % 2 === 0) ? 1 : -1;
  W.bannerT = 2.6;
  if (!keepScore) W.stageScore0 = W.score;
  ev(W, 'stage', idx, 0, 0);
}

function resetAll(W) {
  W.score = 0; W.bestCombo = 0; W.attempt = 0; W.stageScore0 = 0;
  startStage(W, 0, false);
  ev(W, 'reset', 0, 0, 0);
}

function slotX(s) { return (s - P.slotMax) * P.slotStep; }
function slotOf(x) { return clamp(Math.round(x / P.slotStep), -P.slotMax, P.slotMax) + P.slotMax; }

function colHeight(col) { let h = 0; for (const it of col.items) h += it.h; return h; }
function colReserved(W, si) {
  let h = colHeight(W.cols[si]);
  for (const c of W.crit) if (c.state === 'flying' && c.slot === si) h += c.h;
  return h;
}
function colCount(W, si) {
  let n = W.cols[si].items.length;
  for (const c of W.crit) if (c.state === 'flying' && c.slot === si) n += 1;
  return n;
}

// world position of a point (u along plank, v above pivot) for angle th
function plankWorld(th, u, v) {
  const cs = Math.cos(th), sn = Math.sin(th);
  return { x: u * cs - v * sn, y: P.pivotY + u * sn + v * cs };
}

// aggregate load sums at angle th
function loadSums(W, th) {
  const cs = Math.cos(th), sn = Math.sin(th);
  let tg = 0, I = P.plankInertia, smv = 0, shv = 0, n = 0, tall = 0;
  for (let s = 0; s < NSLOT; s++) {
    const col = W.cols[s];
    const u0 = slotX(s);
    let hh = 0;
    for (let j = 0; j < col.items.length; j++) {
      const it = col.items[j];
      const v = P.surfaceV + hh + it.h * 0.5;
      const u = u0 + col.lean * (v - P.surfaceV);
      tg += -P.gravity * it.m * (u * cs - v * sn);
      I += it.m * (u * u + v * v) * P.inertiaScale;
      smv += it.m * v;
      shv += it.h * v;
      hh += it.h;
      n += 1;
    }
    if (col.items.length > tall) tall = col.items.length;
  }
  return { tg: tg, I: I, smv: smv, shv: shv, n: n, tall: tall };
}

function staticTorque0(W, extraSlot, extraMass) {
  let t = 0;
  for (let s = 0; s < NSLOT; s++) {
    const col = W.cols[s];
    for (const it of col.items) t += -P.gravity * it.m * slotX(s);
  }
  for (const c of W.crit) if (c.state === 'flying') t += -P.gravity * c.m * slotX(c.slot);
  if (extraSlot >= 0) t += -P.gravity * extraMass * slotX(extraSlot);
  return t;
}

function spawnCritter(W, pad) {
  if (W.queueLeft <= 0 || pad.crit) return;
  const ti = W.seq[W.spawned];
  const T = P.types[ti];
  const c = { id: W.nextId++, type: ti, key: T.key, m: T.mass, h: T.h, state: 'pad', x: pad.x, y: 0, z: 0, vx: 0, vy: 0, rot: 0, spin: 0,
    slot: -1, lvl: 0, t: 0, dur: 1, sx: 0, sy: 0, tv: 0, owner: -1, sq: 0, sqv: 0, born: W.time, removed: false, life: 0, vis: null };
  W.spawned += 1; W.queueLeft -= 1;
  W.crit.push(c);
  pad.crit = c;
  ev(W, 'spawn', pad.x, c.type, 0);
}

function countsInTransit(W) {
  let n = 0;
  for (const c of W.crit) if (c.state === 'flying' || c.state === 'carried' || c.state === 'pad') n += 1;
  return n;
}

function doToss(W, p) {
  const c = p.carry;
  const si = slotOf(p.x);
  if (colCount(W, si) >= P.maxColumn) { ev(W, 'reject', p.idx, p.x, 0); return; }
  c.state = 'flying'; c.slot = si; c.t = 0; c.dur = P.tossTime;
  c.sx = c.x; c.sy = c.y; c.tv = P.surfaceV + colReserved(W, si);
  c.owner = p.idx;
  p.carry = null; p.tossT = 0.3; p.hopT = 0.25;
  ev(W, 'toss', p.idx, p.x, c.type);
}

function landCritter(W, c) {
  const col = W.cols[c.slot];
  const u = slotX(c.slot);
  const vNow = P.surfaceV + colHeight(col);
  c.v = vNow; c.lvl = col.items.length;
  const before = Math.abs(staticTorque0(W, -1, 0));
  col.items.push(c);
  c.state = 'stacked';
  c.sq = 0; c.sqv = -6;
  const after = Math.abs(staticTorque0(W, -1, 0));
  const wp = plankWorld(W.th, u, vNow);
  const sums = loadSums(W, W.th);
  W.om += -P.landImpulse * c.m * wp.x / sums.I;
  col.leanV += (rndNext(W) - 0.5) * 0.5 + sgn(wp.x) * 0.0;
  W.landed += 1;
  const steady = Math.abs(W.th) < P.steadyAngle * 1.6 && Math.abs(W.om) < P.steadyOmega * 1.5;
  const counter = after + 0.01 < before;
  if (steady) { W.combo += 1; if (W.combo > W.bestCombo) W.bestCombo = W.combo; } else { W.combo = 0; }
  const lvl = col.items.length;
  let gain = 100 * lvl * Math.max(1, W.combo);
  if (counter) gain += 60;
  W.score += gain;
  ev(W, 'land', c.slot, gain, (steady ? 1 : 0) + (counter ? 2 : 0));
  c.gain = gain;
}

function shedCritter(W, si, dirSign, reason) {
  const col = W.cols[si];
  if (!col.items.length) return false;
  const c = col.items.pop();
  c.state = 'falling';
  const v = P.surfaceV + colHeight(col) + c.h * 0.5;
  const u = slotX(si) + col.lean * (v - P.surfaceV);
  const wp = plankWorld(W.th, u, v);
  c.x = wp.x; c.y = wp.y - c.h * 0.5;
  c.vx = dirSign * (2.2 + rndNext(W) * 1.4); c.vy = 2.6 + rndNext(W) * 1.5; c.spin = dirSign * (3 + rndNext(W) * 3); c.rot = W.th;
  c.life = 0;
  W.drops += 1; W.combo = 0;
  col.lean *= 0.3; col.leanV = 0;
  ev(W, 'drop', c.x, c.y, reason);
  return true;
}

// ---- wind scheduler ----
function stepWind(W, dt) {
  const st = P.stages[W.stage];
  const w = W.wind;
  if (W.phase !== 'play' || st.gustEvery <= 0) { W.windNow = 0; return; }
  if (w.state === 'idle') {
    w.next -= dt;
    W.windNow = 0;
    if (w.next <= 0) {
      w.state = 'warn'; w.t = 0; w.warn = st.gustWarn; w.len = st.gustLen;
      w.str = st.gustStrength * (0.8 + 0.4 * rndNext(W));
      w.dir = (rndNext(W) < 0.5) ? -1 : 1;
      ev(W, 'gustWarn', w.dir, w.str, 0);
    }
  } else if (w.state === 'warn') {
    w.t += dt; W.windNow = 0;
    if (w.t >= w.warn) { w.state = 'blow'; w.t = 0; ev(W, 'gust', w.dir, w.str, 0); }
  } else {
    w.t += dt;
    const s = clamp(w.t / w.len, 0, 1);
    W.windNow = w.dir * w.str * Math.sin(Math.PI * s);
    if (w.t >= w.len) { w.state = 'idle'; w.next = st.gustEvery * (0.8 + 0.4 * rndNext(W)); W.windNow = 0; ev(W, 'gustEnd', 0, 0, 0); }
  }
}

// ---- AI helper ----
function aiPickSlot(W, p, c) {
  const st = P.stages[W.stage];
  const gw = W.wind;
  let best = -1, bestCost = 1e9;
  let tallest = 0, standing = 0;
  for (let s = 0; s < NSLOT; s++) { const n = W.cols[s].items.length; standing += n; if (n > tallest) tallest = n; }
  const sums = loadSums(W, 0);
  for (let s = 0; s < NSLOT; s++) {
    const n = colCount(W, s);
    if (n >= P.maxColumn) continue;
    const u = slotX(s);
    let T = staticTorque0(W, s, c.m);
    const vTop = P.surfaceV + colReserved(W, s) + c.h * 0.5;
    if (gw.state !== 'idle') T += -P.windTorque * gw.dir * (gw.state === 'warn' ? gw.str : gw.str * 0.6) * 0.6 * (sums.shv + c.h * vTop);
    let cost = Math.abs(T) * 1.0;
    cost += 0.35 * u * u;
    if (tallest < st.height) { if (n > 0 && n < st.height) cost -= 7 * n; }
    else if (standing < st.count) cost += 4 * n;
    if (n >= 3) cost += 6 * (n - 2);
    cost += 1.1 * Math.abs(p.x - u);
    if (cost < bestCost) { bestCost = cost; best = s; }
  }
  return best;
}

function aiControl(W, p, dt) {
  const A = p.ai;
  const out = { mx: 0, act: false };
  if (W.phase !== 'play') return out;
  A.t -= dt;
  const gw = W.wind;
  if (A.t <= 0) {
    A.t = 0.12;
    const antic = gw.state === 'warn' ? gw.dir * gw.str * 0.6 : W.windNow;
    const pred = W.th + 0.35 * W.om - 0.04 * antic;
    A.pred = pred;
    if (p.carry) {
      const s = aiPickSlot(W, p, p.carry);
      A.slot = s; A.tx = s < 0 ? 0 : slotX(s); A.mode = 'place';
    } else {
      const strong = Math.abs(pred) > 0.15 || (gw.state === 'blow' && Math.abs(pred) > 0.07);
      if (strong) { A.mode = 'prop'; A.tx = -sgn(pred) * 2.7; }
      else {
        let target = null;
        const own = W.pads[p.idx], oth = W.pads[1 - p.idx];
        const other = W.players[1 - p.idx];
        if (own.crit && own.crit.state === 'pad') target = own;
        else if (oth.crit && oth.crit.state === 'pad' && Math.abs(other.x - oth.x) > 4.0) target = oth;
        if (target) { A.mode = 'fetch'; A.tx = target.x; }
        else { A.mode = 'wait'; A.tx = Math.abs(pred) > 0.04 ? -sgn(pred) * 2.2 : (p.idx === 0 ? -1.4 : 1.4); }
      }
    }
  }
  const dx = A.tx - p.x;
  const stopD = 0.12;
  out.mx = Math.abs(dx) < stopD ? 0 : clamp(dx * 2.5, -1, 1);
  if (A.mode === 'place' && p.carry) {
    const steadyEnough = Math.abs(A.pred || 0) < 0.3;
    if (Math.abs(dx) < 0.2 && (steadyEnough || p.carryT > 5)) { if (!p.prevAct) out.act = true; }
  } else if (A.mode === 'prop') {
    out.act = Math.abs(dx) < 0.7;
  }
  return out;
}

// ---- main step ----
function simStep(W, dt, inputs) {
  W.time += dt;
  if (W.bannerT > 0) W.bannerT -= dt;
  const st = P.stages[W.stage];

  if (W.phase === 'clear' || W.phase === 'lost') {
    W.phaseT += dt;
    if (W.phase === 'clear' && W.phaseT >= P.clearTime) {
      if (W.stage + 1 >= P.stages.length) { W.phase = 'won'; W.phaseT = 0; ev(W, 'won', W.score, 0, 0); }
      else startStage(W, W.stage + 1, false);
    } else if (W.phase === 'lost' && W.phaseT >= P.lostTime) {
      W.score = W.stageScore0;
      startStage(W, W.stage, true);
      ev(W, 'retry', W.stage, 0, 0);
    }
  } else if (W.phase === 'won') {
    W.phaseT += dt;
  } else {
    W.stageTime += dt;
  }
  const live = W.phase === 'play';

  // pads
  for (const pad of W.pads) {
    if (pad.crit && pad.crit.state !== 'pad') pad.crit = null;
    if (live && !pad.crit) {
      pad.cd -= dt;
      if (pad.cd <= 0 && W.queueLeft > 0) { spawnCritter(W, pad); pad.cd = P.padDelay; }
    }
  }

  stepWind(W, dt);

  // players
  let propTorque = 0;
  for (let i = 0; i < 2; i++) {
    const p = W.players[i];
    let inp = inputs[i] || { mx: 0, act: false };
    if (i === 1 && W.aiOn) inp = aiControl(W, p, dt);
    p.mx = inp.mx; p.act = inp.act;
    const tvx = live || W.phase === 'won' ? inp.mx * P.carrierSpeed : 0;
    p.vx += (tvx - p.vx) * Math.min(1, P.carrierAccel * dt);
    if (W.windNow !== 0) p.vx += W.windNow * P.windPush * dt;
    p.x = clamp(p.x + p.vx * dt, -P.arenaHalf, P.arenaHalf);
    if (Math.abs(inp.mx) > 0.2) p.face = sgn(inp.mx);
    if (p.tossT > 0) p.tossT -= dt;
    if (p.hopT > 0) p.hopT -= dt;
    const pressed = inp.act && !p.prevAct;
    p.prevAct = inp.act;
    p.propping = false;
    if (p.carry) p.carryT = (p.carryT || 0) + dt; else p.carryT = 0;
    if (!live) continue;
    // pickup
    if (!p.carry) {
      for (const pad of W.pads) {
        if (pad.crit && pad.crit.state === 'pad' && Math.abs(p.x - pad.x) < 1.2) {
          const c = pad.crit; c.state = 'carried'; c.owner = i; p.carry = c; pad.crit = null; pad.cd = P.padDelay;
          c.sqv = 5; ev(W, 'pickup', i, p.x, c.type);
          break;
        }
      }
    }
    if (pressed && p.carry) doToss(W, p);
    else if (inp.act && !p.carry) {
      const cs = Math.cos(W.th), sn = Math.sin(W.th);
      const yU = P.pivotY + P.bottomV * cs + p.x * sn;
      if (Math.abs(p.x) <= P.plankHalf && yU <= P.reachY + 0.05) {
        p.propping = true;
        propTorque += P.propForce * clamp(p.x, -P.plankHalf + 0.3, P.plankHalf - 0.3) * cs;
      }
    }
  }

  // carried critters follow
  for (const c of W.crit) {
    if (c.state === 'carried') {
      const p = W.players[c.owner];
      c.x = p.x; c.y = 1.8 + Math.sin(W.time * 6 + c.id) * 0.05; c.z = p.z;
    } else if (c.state === 'pad') {
      c.x = W.pads[0].crit === c ? W.pads[0].x : W.pads[1].x; c.y = 0.35; c.z = 0;
    }
    c.sqv += (-c.sq * 140 - c.sqv * 11) * dt;
    c.sq += c.sqv * dt;
  }

  // plank dynamics
  const sums = loadSums(W, W.th);
  const kEff = P.springK - P.gravity * sums.smv;
  W.kEff = kEff;
  const cdamp = 2 * P.dampingRatio * Math.sqrt(Math.max(kEff, P.springK * 0.25) * sums.I);
  const windT = -P.windTorque * W.windNow * (sums.shv + 1.2);
  const breeze = P.breeze * Math.sin(W.time * 0.9) + P.breeze * 0.6 * Math.sin(W.time * 2.3 + 1.0);
  const live2 = W.phase === 'play' || W.phase === 'clear' || W.phase === 'won';
  const torque = sums.tg + windT + propTorque + (live2 ? breeze : 0) - P.springK * W.th - cdamp * W.om;
  W.al = torque / sums.I;
  W.om += W.al * dt;
  W.th += W.om * dt;
  if (W.th > P.maxTilt) { if (W.om > 1.0) ev(W, 'thud', 1, W.om, 0); W.th = P.maxTilt; W.om = -W.om * 0.35; }
  if (W.th < -P.maxTilt) { if (W.om < -1.0) ev(W, 'thud', -1, W.om, 0); W.th = -P.maxTilt; W.om = -W.om * 0.35; }
  W.tallest = sums.tall; W.standing = sums.n;

  // column lean (secondary sway) + flights
  for (let s = 0; s < NSLOT; s++) {
    const col = W.cols[s];
    const n = col.items.length;
    if (n === 0) { col.lean = 0; col.leanV = 0; continue; }
    const w2 = P.leanK / (0.55 + 0.45 * n);
    const drive = -P.leanDrive * W.al * 0.12 - W.windNow * 0.35 * (n * 0.18);
    col.leanV += (-w2 * col.lean - P.leanDamp * col.leanV + drive * 6) * dt;
    col.lean = clamp(col.lean + col.leanV * dt, -0.9, 0.9);
    if (live && Math.abs(col.lean) > P.leanLimit) { shedCritter(W, s, sgn(col.lean), 1); }
  }

  // flights
  for (const c of W.crit) {
    if (c.state === 'flying') {
      c.t += dt;
      const s = clamp(c.t / c.dur, 0, 1);
      const u = slotX(c.slot);
      const wp = plankWorld(W.th, u, c.tv);
      c.x = c.sx + (wp.x - c.sx) * s;
      c.y = c.sy + (wp.y - c.sy) * s + 4 * P.tossArc * s * (1 - s);
      c.rot = W.th * s;
      if (s >= 1) landCritter(W, c);
    } else if (c.state === 'falling') {
      c.life += dt;
      c.vy -= 16 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.spin * dt;
      if (c.y < 0.0 && c.vy < 0) { c.y = 0; c.vy = -c.vy * 0.35; c.vx *= 0.6; c.spin *= 0.5; if (Math.abs(c.vy) < 0.8 && !c.landedG) { c.landedG = true; } }
      if (c.life > 1.6) { c.state = 'gone'; c.removed = true; }
    }
  }
  if (live) {
    // shed when tilted past slide angle
    if (Math.abs(W.th) > P.slideAngle) {
      W.shedT += dt;
      if (W.shedT >= P.shedInterval) {
        W.shedT = 0;
        const down = W.th > 0 ? -1 : 1;
        let bs = -1, bu = 0;
        for (let s = 0; s < NSLOT; s++) {
          if (!W.cols[s].items.length) continue;
          const u = slotX(s) * down;
          if (bs < 0 || u > bu) { bs = s; bu = u; }
        }
        if (bs >= 0) shedCritter(W, bs, down, 0);
      }
    } else { W.shedT = Math.max(0, W.shedT - dt * 2); }

    // steady hold / clear
    const goalMet = W.standing >= st.count && W.tallest >= st.height;
    if (goalMet && Math.abs(W.th) < P.steadyAngle && Math.abs(W.om) < P.steadyOmega && W.wind.state !== 'blow') W.steadyT += dt;
    else W.steadyT = Math.max(0, W.steadyT - dt * 1.5);
    if (W.steadyT >= P.steadyHold) {
      const bonus = 500 * (W.stage + 1) + Math.max(0, Math.round((90 - W.stageTime) * 10)) + (P.maxDrops - W.drops) * 150;
      W.score += bonus;
      W.phase = 'clear'; W.phaseT = 0;
      ev(W, 'clear', W.stage, bonus, 0);
    } else if (W.drops >= P.maxDrops) {
      W.phase = 'lost'; W.phaseT = 0; ev(W, 'lost', 0, 0, 0);
    } else if (W.queueLeft <= 0 && countsInTransit(W) === 0 && !goalMet) {
      W.phase = 'lost'; W.phaseT = 0; ev(W, 'lost', 1, 0, 0);
    }
  }
  // purge removed
  if (W.crit.length > 40) W.crit = W.crit.filter(function (c) { return !c.removed || c.vis; });
}
// ===================== /SIM =====================

// ===================== RENDER / INPUT / AUDIO =====================
const THEME = Object.assign({ sky: '#7dd3fc', ground: '#4ade80', accent: '#facc15' }, typeof RECIPE_THEME !== 'undefined' ? RECIPE_THEME : {});
const STEP = 1 / 120;
const W = newWorld();
const keys = new Set();
const latch = [false, false];
let humanP2 = false;
let aiToggledOff = false;
const hudCache = {};

// ---------- passport (before anything async) ----------
const passport = window.__WISHSMITH_PASSPORT__ || {};
passport.schema = 'wishsmith.passport_runtime/1';
passport.game_id = GAME_ID;
passport.genre = GAME_GENRE;
passport.getState = function () {
  const p1 = W.players[0], p2 = W.players[1];
  return {
    score: W.score, combo: W.combo, best_combo: W.bestCombo, stage: W.stage + 1, stages: P.stages.length,
    phase: W.phase, won: W.phase === 'won', lost: W.phase === 'lost',
    standing: W.standing, tallest: W.tallest, drops: W.drops, queue_left: W.queueLeft,
    tilt: W.th, tilt_rate: W.om, steady: W.steadyT / P.steadyHold,
    wind: W.windNow, wind_state: W.wind.state,
    p1: { x: p1.x, y: 0, z: p1.z, carrying: !!p1.carry },
    p2: { x: p2.x, y: 0, z: p2.z, carrying: !!p2.carry },
    time: W.time, ai_helper: W.aiOn
  };
};
passport.sendKey = function (code, holdMs) {
  try {
    window.dispatchEvent(new KeyboardEvent('keydown', { code: code, key: code, bubbles: true }));
    setTimeout(function () {
      window.dispatchEvent(new KeyboardEvent('keyup', { code: code, key: code, bubbles: true }));
    }, holdMs > 0 ? holdMs : 90);
  } catch (e) { /* ignore */ }
};
window.__WISHSMITH_PASSPORT__ = passport;

// ---------- audio ----------
let actx = null, master = null;
function unlockAudio() {
  try {
    if (actx) { if (actx.state === 'suspended') { const r = actx.resume(); if (r && r.catch) r.catch(function () {}); } return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    actx = new AC();
    master = actx.createGain();
    master.gain.value = 0.32;
    master.connect(actx.destination);
  } catch (e) { actx = null; }
}
function tone(f0, f1, dur, type, vol, delay) {
  if (!actx || !master) return;
  try {
    const t0 = actx.currentTime + (delay || 0);
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f0, t0);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.3, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.02);
  } catch (e) { /* ignore */ }
}
let noiseBuf = null;
function noise(dur, vol, f0, f1, delay) {
  if (!actx || !master) return;
  try {
    if (!noiseBuf) {
      noiseBuf = actx.createBuffer(1, actx.sampleRate, actx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      let s = 1;
      for (let i = 0; i < d.length; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; d[i] = s / 2147483648 - 1; }
    }
    const t0 = actx.currentTime + (delay || 0);
    const src = actx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const fl = actx.createBiquadFilter(); fl.type = 'bandpass';
    fl.frequency.setValueAtTime(f0, t0); fl.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t0 + dur);
    const g = actx.createGain();
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(fl); fl.connect(g); g.connect(master);
    src.start(t0); src.stop(t0 + dur + 0.05);
  } catch (e) { /* ignore */ }
}
const SFX = {
  pickup: function () { tone(520, 880, 0.09, 'triangle', 0.22); },
  toss: function () { tone(280, 760, 0.16, 'square', 0.12); noise(0.2, 0.12, 900, 2400); },
  land: function (lvl, combo) {
    tone(150, 70, 0.14, 'sine', 0.4); noise(0.08, 0.2, 500, 200);
    const base = 520 + Math.min(combo, 8) * 60;
    tone(base, base * 1.5, 0.12, 'triangle', 0.2, 0.05);
  },
  reject: function () { tone(180, 110, 0.18, 'sawtooth', 0.18); },
  drop: function () { tone(420, 90, 0.5, 'sawtooth', 0.25); noise(0.25, 0.2, 600, 120, 0.2); },
  warn: function () { tone(330, 330, 0.12, 'square', 0.14); tone(247, 247, 0.12, 'square', 0.14, 0.2); tone(330, 330, 0.12, 'square', 0.14, 0.4); },
  gust: function () { noise(1.6, 0.35, 300, 1800); },
  thud: function () { tone(110, 50, 0.2, 'sine', 0.45); noise(0.1, 0.25, 300, 120); },
  clear: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, f, 0.2, 'triangle', 0.28, i * 0.1); }); },
  lost: function () { [392, 330, 262, 196].forEach(function (f, i) { tone(f, f * 0.96, 0.25, 'sawtooth', 0.18, i * 0.14); }); },
  won: function () { [523, 659, 784, 1047, 1319, 1568].forEach(function (f, i) { tone(f, f, 0.22, 'square', 0.18, i * 0.09); }); },
  prop: function () { tone(220, 300, 0.06, 'triangle', 0.1); }
};
const barkLast = {};
let barkAny = 0;
function bark(clip) {
  try {
    const now = performance.now();
    if (barkLast[clip] && now - barkLast[clip] < 2600) return;
    if (now - barkAny < 1200) return;
    barkLast[clip] = now; barkAny = now;
    const a = new Audio('./voices/opus/' + clip + '.ogg');
    a.volume = 0.9;
    a.onerror = function () {};
    const pr = a.play();
    if (pr && pr.catch) pr.catch(function () {});
  } catch (e) { /* ignore */ }
}

// ---------- input ----------
const P1_CODES = ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'Space'];
const P2_CODES = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter', 'NumpadEnter'];
window.addEventListener('keydown', function (e) {
  unlockAudio();
  if (P2_CODES.indexOf(e.code) >= 0 && !humanP2) {
    humanP2 = true;
    if (!aiToggledOff) { W.aiOn = false; bark('guide_coop_join'); }
  }
  if (!e.repeat) {
    if (e.code === 'Space' || e.code === 'KeyW') latch[0] = true;
    if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'ArrowUp') latch[1] = true;
    if (e.code === 'KeyR') { resetAll(W); bark('guide_party_start'); }
    if (e.code === 'KeyH') { W.aiOn = !W.aiOn; aiToggledOff = !W.aiOn; humanP2 = !W.aiOn; }
  }
  if (e.code === 'Space' || e.code.indexOf('Arrow') === 0) e.preventDefault();
  keys.add(e.code);
});
window.addEventListener('keyup', function (e) { keys.delete(e.code); });
window.addEventListener('blur', function () { keys.clear(); });
window.addEventListener('pointerdown', unlockAudio);

const padState = [{ mx: 0, act: false, used: false }, { mx: 0, act: false, used: false }];
function pollPads() {
  let pads = null;
  try { pads = navigator.getGamepads ? navigator.getGamepads() : null; } catch (e) { pads = null; }
  for (let i = 0; i < 2; i++) {
    const st = padState[i];
    st.mx = 0; st.act = false;
    const gp = pads && pads[i];
    if (!gp) continue;
    let ax = gp.axes && gp.axes.length ? gp.axes[0] : 0;
    if (Math.abs(ax) < 0.25) ax = 0;
    if (gp.buttons && gp.buttons[14] && gp.buttons[14].pressed) ax = -1;
    if (gp.buttons && gp.buttons[15] && gp.buttons[15].pressed) ax = 1;
    const a = !!(gp.buttons && gp.buttons[0] && gp.buttons[0].pressed);
    st.mx = ax; st.act = a;
    if ((ax !== 0 || a) && !st.used) {
      st.used = true; unlockAudio();
      if (i === 1 && !humanP2) { humanP2 = true; if (!aiToggledOff) { W.aiOn = false; bark('guide_coop_join'); } }
    }
  }
}
function readInputs() {
  const k = function (c) { return keys.has(c) ? 1 : 0; };
  let mx1 = k('KeyD') - k('KeyA');
  let mx2 = k('ArrowRight') - k('ArrowLeft');
  if (padState[0].mx !== 0) mx1 = padState[0].mx;
  if (padState[1].mx !== 0) mx2 = padState[1].mx;
  const act1 = !!(keys.has('Space') || keys.has('KeyW') || padState[0].act || latch[0]);
  const act2 = !!(keys.has('Enter') || keys.has('NumpadEnter') || keys.has('ArrowUp') || padState[1].act || latch[1]);
  return [{ mx: mx1, act: act1 }, { mx: mx2, act: act2 }];
}

// ---------- three setup ----------
const canvas = document.getElementById('game-canvas');
let renderer = null;
try {
  renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  renderer.setSize(1280, 720, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = (parseInt(THREE.REVISION, 10) >= 180 ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
} catch (e) { renderer = null; }

const scene = new THREE.Scene();
const CAM_BASE = new THREE.Vector3(0, 4.3, 15.2);
const CAM_LOOK = new THREE.Vector3(0, 3.7, 0);
const camera = new THREE.PerspectiveCamera(40, 1280 / 720, 0.1, 140);
camera.position.copy(CAM_BASE);
camera.lookAt(CAM_LOOK);
scene.add(camera);

function skyTexture() {
  const c = document.createElement('canvas'); c.width = 8; c.height = 256;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#5ba7e8'); gr.addColorStop(0.55, THEME.sky); gr.addColorStop(1, '#fef3c7');
  g.fillStyle = gr; g.fillRect(0, 0, 8, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
scene.background = skyTexture();
scene.fog = new THREE.Fog(0xcfeaff, 34, 70);

const hemi = new THREE.HemisphereLight(0xdff3ff, 0x6a8f4a, 1.25);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1cf, 2.6);
sun.position.set(-7, 14, 9);
sun.target.position.set(0, 2, 0);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -13; sun.shadow.camera.right = 13; sun.shadow.camera.top = 12; sun.shadow.camera.bottom = -4;
sun.shadow.camera.near = 1; sun.shadow.camera.far = 45;
sun.shadow.bias = -0.0004;
scene.add(sun); scene.add(sun.target);

// merged-geometry helper (vertex colors, one draw call)
function mergeParts(parts) {
  const pos = [], nor = [], col = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3(), nm = new THREE.Matrix3();
  const cc = new THREE.Color();
  for (const part of parts) {
    let g = part.g.index ? part.g.toNonIndexed() : part.g.clone();
    const r = part.rot || [0, 0, 0], sc = part.scl || [1, 1, 1], ps = part.pos || [0, 0, 0];
    e.set(r[0], r[1], r[2]); q.setFromEuler(e); s.set(sc[0], sc[1], sc[2]); p.set(ps[0], ps[1], ps[2]);
    m.compose(p, q, s); nm.getNormalMatrix(m);
    g.applyMatrix4(m);
    cc.set(part.color || '#ffffff');
    const pa = g.attributes.position, na = g.attributes.normal;
    for (let i = 0; i < pa.count; i++) {
      pos.push(pa.getX(i), pa.getY(i), pa.getZ(i));
      nor.push(na.getX(i), na.getY(i), na.getZ(i));
      col.push(cc.r, cc.g, cc.b);
    }
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}
const vcMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.0 });
function vcMesh(parts, shadow) {
  const m = new THREE.Mesh(mergeParts(parts), vcMat);
  m.castShadow = shadow !== false; m.receiveShadow = true;
  return m;
}

// ground
function groundTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  const base = new THREE.Color(THEME.ground), a = base.clone().multiplyScalar(0.92), b = base.clone().multiplyScalar(1.08);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = ((x + y) % 2 ? a : b).getStyle(); g.fillRect(x * 64, y * 64, 64, 64); }
  g.strokeStyle = 'rgba(255,255,255,0.10)'; g.lineWidth = 2;
  for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(512, i * 64); g.stroke(); }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 6); t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 48), new THREE.MeshStandardMaterial({ map: groundTexture(), roughness: 1 }));
ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -8); ground.receiveShadow = true;
scene.add(ground);

// scenery (merged)
(function buildScenery() {
  const parts = [];
  const trees = [[-11, -7, 1.3], [-8.5, -10, 1.0], [-5, -12, 1.2], [-1.5, -13, 1.5], [3, -12, 1.1], [7, -10, 1.3], [10.5, -7, 1.2], [13, -12, 1.4], [-14, -11, 1.5], [5.5, -14, 1.0]];
  for (const t of trees) {
    parts.push({ g: new THREE.CylinderGeometry(0.18 * t[2], 0.26 * t[2], 1.6 * t[2], 7), pos: [t[0], 0.8 * t[2], t[1]], color: '#7c4a21' });
    parts.push({ g: new THREE.ConeGeometry(1.2 * t[2], 2.4 * t[2], 8), pos: [t[0], 2.5 * t[2], t[1]], color: '#2f9e5b' });
    parts.push({ g: new THREE.ConeGeometry(0.9 * t[2], 1.8 * t[2], 8), pos: [t[0], 3.6 * t[2], t[1]], color: '#3fb96b' });
  }
  const hills = [[-12, -22, 7], [0, -26, 9], [13, -23, 8], [24, -25, 8]];
  for (const h of hills) parts.push({ g: new THREE.SphereGeometry(1, 20, 12), pos: [h[0], -1.2, h[1]], scl: [h[2] * 1.6, h[2] * 0.7, h[2]], color: '#7bc67e' });
  // flowers
  const cols = ['#f472b6', '#facc15', '#ffffff', '#fb7185', '#a78bfa'];
  for (let i = 0; i < 46; i++) {
    const fx = -15 + ((i * 7.31) % 30), fz = -1.8 - ((i * 3.77) % 7.5);
    if (Math.abs(fx) < 4.6 && fz > -4) continue;
    parts.push({ g: new THREE.SphereGeometry(0.11, 6, 5), pos: [fx, 0.16, fz], color: cols[i % cols.length] });
    parts.push({ g: new THREE.CylinderGeometry(0.02, 0.02, 0.16, 4), pos: [fx, 0.08, fz], color: '#2f8f4a' });
  }
  // fence posts
  for (let i = -8; i <= 8; i++) parts.push({ g: new THREE.BoxGeometry(0.14, 0.7, 0.14), pos: [i * 1.8, 0.35, -5.2], color: '#fff7ed' });
  parts.push({ g: new THREE.BoxGeometry(30, 0.1, 0.08), pos: [0, 0.5, -5.2], color: '#fff7ed' });
  const m = vcMesh(parts, false);
  scene.add(m);
})();

// clouds
const clouds = [];
(function buildClouds() {
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.92 });
  for (let i = 0; i < 6; i++) {
    const parts = [];
    for (let j = 0; j < 4; j++) parts.push({ g: new THREE.SphereGeometry(1, 10, 8), pos: [j * 1.1 - 1.6, (j % 2) * 0.35, 0], scl: [1.1 + (j % 2) * 0.3, 0.75, 0.8], color: '#ffffff' });
    const m = new THREE.Mesh(mergeParts(parts), mat);
    m.position.set(-20 + i * 8.5, 9.5 + (i % 3) * 1.6, -16 - (i % 2) * 4);
    m.userData.speed = 0.25 + (i % 3) * 0.12;
    scene.add(m); clouds.push(m);
  }
})();

// ---------- seesaw rig ----------
const pivotPost = vcMesh([
  { g: new THREE.CylinderGeometry(0.34, 0.5, P.pivotY, 12), pos: [0, P.pivotY * 0.5, 0], color: '#b45309' },
  { g: new THREE.CylinderGeometry(0.62, 0.62, 0.22, 14), pos: [0, 0.11, 0], color: '#64748b' },
  { g: new THREE.SphereGeometry(0.34, 14, 10), pos: [0, P.pivotY, 0], color: '#f1f5f9' }
]);
scene.add(pivotPost);
const springBase = new THREE.Group();
springBase.position.set(0, 0, 0.0);
scene.add(springBase);

const plankGroup = new THREE.Group();
plankGroup.position.set(0, P.pivotY, 0);
scene.add(plankGroup);
(function buildPlank() {
  const half = P.plankHalf;
  const parts = [];
  parts.push({ g: new THREE.BoxGeometry(half * 2 + 0.5, P.surfaceV - P.bottomV, 1.7), pos: [0, (P.surfaceV + P.bottomV) * 0.5, 0], color: '#d9a066' });
  for (let i = -half; i <= half + 0.01; i += 0.8) parts.push({ g: new THREE.BoxGeometry(0.05, 0.02, 1.62), pos: [i, P.surfaceV + 0.005, 0], color: '#a8743d' });
  parts.push({ g: new THREE.BoxGeometry(0.3, 0.5, 1.8), pos: [-half - 0.2, 0.3, 0], color: '#ef4444' });
  parts.push({ g: new THREE.BoxGeometry(0.3, 0.5, 1.8), pos: [half + 0.2, 0.3, 0], color: '#3b82f6' });
  parts.push({ g: new THREE.BoxGeometry(0.4, 0.1, 1.2), pos: [0, P.bottomV - 0.05, 0], color: '#475569' });
  plankGroup.add(vcMesh(parts));
  const dots = [];
  for (let s = 0; s < NSLOT; s++) dots.push({ g: new THREE.CylinderGeometry(0.3, 0.3, 0.02, 14), pos: [slotX(s), P.surfaceV + 0.015, 0], color: s === P.slotMax ? '#fde68a' : '#f5deb3' });
  const dm = vcMesh(dots, false); dm.castShadow = false;
  plankGroup.add(dm);
})();

// pads
const padMeshes = [];
for (let i = 0; i < 2; i++) {
  const col = i === 0 ? '#38bdf8' : '#fb923c';
  const m = vcMesh([
    { g: new THREE.CylinderGeometry(0.85, 0.95, 0.3, 18), pos: [0, 0.15, 0], color: '#cbd5e1' },
    { g: new THREE.CylinderGeometry(0.6, 0.6, 0.06, 18), pos: [0, 0.32, 0], color: col }
  ]);
  m.position.set(W.pads[i].x, 0, 0);
  scene.add(m); padMeshes.push(m);
}

// gust level lamp
const lampMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.2 });
const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), lampMat);
lamp.position.set(0, 0.62, 0.9);
plankGroup.add(lamp);

// target markers
const markers = [];
for (let i = 0; i < 2; i++) {
  const col = i === 0 ? 0x38bdf8 : 0xfb923c;
  const g = new THREE.Group();
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.5, 4), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.8 }));
  cone.rotation.x = Math.PI;
  g.add(cone);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.46, 20), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = -0.3;
  g.add(ring);
  g.position.z = i === 0 ? 0.25 : -0.25;
  g.visible = false;
  plankGroup.add(g); markers.push({ g: g, cone: cone, ring: ring });
}

// steady bar
const barBg = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.32, 0.1), new THREE.MeshBasicMaterial({ color: 0x1e293b, transparent: true, opacity: 0.8 }));
const barFill = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.2, 0.12), new THREE.MeshBasicMaterial({ color: 0x4ade80 }));
barBg.position.set(0, 8.5, 0.5); barFill.position.set(0, 8.5, 0.55);
barBg.visible = false; barFill.visible = false;
scene.add(barBg); scene.add(barFill);

// ---------- text sprites ----------
function makeSprite(w, h, cw, ch) {
  const c = document.createElement('canvas'); c.width = cw; c.height = ch;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false });
  const s = new THREE.Sprite(mat);
  s.scale.set(w, h, 1); s.renderOrder = 50; s.visible = false;
  s.userData = { canvas: c, tex: t, text: '' };
  return s;
}
function drawSprite(s, text, fill, stroke) {
  if (s.userData.text === text + '|' + fill) return;
  s.userData.text = text + '|' + fill;
  const c = s.userData.canvas, g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height);
  let size = Math.floor(c.height * 0.62);
  g.font = '900 ' + size + 'px system-ui, Segoe UI, sans-serif';
  while (g.measureText(text).width > c.width - 24 && size > 12) { size -= 4; g.font = '900 ' + size + 'px system-ui, Segoe UI, sans-serif'; }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineJoin = 'round'; g.lineWidth = Math.max(4, size * 0.16);
  g.strokeStyle = stroke || '#1e293b'; g.strokeText(text, c.width / 2, c.height / 2 + 2);
  g.fillStyle = fill || '#ffffff'; g.fillText(text, c.width / 2, c.height / 2 + 2);
  s.userData.tex.needsUpdate = true;
}
const banner = makeSprite(8.4, 1.6, 768, 146);
banner.position.set(0, 1.9, -11);
camera.add(banner);
const bannerSub = makeSprite(6.0, 0.8, 640, 86);
bannerSub.position.set(0, 0.85, -11);
camera.add(bannerSub);
const gustSprite = makeSprite(4.6, 1.1, 512, 122);
gustSprite.position.set(0, 7.2, 0.8);
scene.add(gustSprite);
const pops = [];
for (let i = 0; i < 8; i++) { const s = makeSprite(2.6, 0.7, 384, 104); s.userData.life = 0; scene.add(s); pops.push(s); }
let popIdx = 0;
function popup(text, x, y, color) {
  const s = pops[popIdx]; popIdx = (popIdx + 1) % pops.length;
  drawSprite(s, text, color || '#fde047');
  s.position.set(x, y, 1.2); s.userData.life = 1.3; s.visible = true;
}
let bannerT = 0, bannerText = '', bannerSubText = '', bannerColor = '#fde047';
function showBanner(t, sub, color, dur) { bannerText = t; bannerSubText = sub || ''; bannerColor = color || '#fde047'; bannerT = dur || 2.4; }

// ---------- particles ----------
const MAXP = 700;
const pPos = new Float32Array(MAXP * 3), pCol = new Float32Array(MAXP * 3), pSize = new Float32Array(MAXP), pAlpha = new Float32Array(MAXP);
const pVel = new Float32Array(MAXP * 3), pLife = new Float32Array(MAXP), pMax = new Float32Array(MAXP), pGrav = new Float32Array(MAXP), pSz0 = new Float32Array(MAXP);
let pHead = 0;
const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
pGeo.setAttribute('pcol', new THREE.BufferAttribute(pCol, 3));
pGeo.setAttribute('psize', new THREE.BufferAttribute(pSize, 1));
pGeo.setAttribute('palpha', new THREE.BufferAttribute(pAlpha, 1));
const pMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  uniforms: { uScale: { value: 900 } },
  vertexShader: [
    'attribute vec3 pcol; attribute float psize; attribute float palpha;',
    'uniform float uScale; varying vec3 vC; varying float vA;',
    'void main(){ vC = pcol; vA = palpha; vec4 mv = modelViewMatrix * vec4(position, 1.0);',
    'gl_PointSize = psize * uScale / max(0.1, -mv.z); gl_Position = projectionMatrix * mv; }'
  ].join('\n'),
  fragmentShader: [
    'varying vec3 vC; varying float vA;',
    'void main(){ vec2 d = gl_PointCoord - 0.5; float r = length(d); if (r > 0.5) discard;',
    'gl_FragColor = vec4(vC, vA * smoothstep(0.5, 0.25, r)); }'
  ].join('\n')
});
const pPoints = new THREE.Points(pGeo, pMat);
pPoints.frustumCulled = false; pPoints.renderOrder = 10;
scene.add(pPoints);
const tmpC = new THREE.Color();
function emit(x, y, z, vx, vy, vz, color, size, life, grav) {
  const i = pHead; pHead = (pHead + 1) % MAXP;
  pPos[i * 3] = x; pPos[i * 3 + 1] = y; pPos[i * 3 + 2] = z;
  pVel[i * 3] = vx; pVel[i * 3 + 1] = vy; pVel[i * 3 + 2] = vz;
  tmpC.set(color);
  pCol[i * 3] = tmpC.r; pCol[i * 3 + 1] = tmpC.g; pCol[i * 3 + 2] = tmpC.b;
  pSz0[i] = size; pSize[i] = size; pLife[i] = life; pMax[i] = life; pGrav[i] = grav; pAlpha[i] = 1;
}
function burst(x, y, z, n, color, speed, size, life, grav) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, b = Math.random() * 0.9;
    const sp = speed * (0.4 + Math.random() * 0.8);
    emit(x, y, z, Math.cos(a) * sp, Math.abs(Math.sin(a)) * sp * 0.8 + b, (Math.random() - 0.5) * sp * 0.5, color, size * (0.6 + Math.random() * 0.7), life * (0.7 + Math.random() * 0.6), grav);
  }
}
const CONF = ['#f472b6', '#facc15', '#38bdf8', '#4ade80', '#fb923c', '#a78bfa', '#ffffff'];
function confetti(n) {
  for (let i = 0; i < n; i++) {
    const x = -9 + Math.random() * 18;
    emit(x, 9.5 + Math.random() * 2, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 2, -1 - Math.random() * 3, 0, CONF[i % CONF.length], 0.2 + Math.random() * 0.2, 2.2 + Math.random() * 1.5, 1.5);
  }
}
function updateParticles(dt) {
  for (let i = 0; i < MAXP; i++) {
    if (pLife[i] <= 0) { pAlpha[i] = 0; continue; }
    pLife[i] -= dt;
    pVel[i * 3 + 1] -= pGrav[i] * dt;
    pPos[i * 3] += pVel[i * 3] * dt; pPos[i * 3 + 1] += pVel[i * 3 + 1] * dt; pPos[i * 3 + 2] += pVel[i * 3 + 2] * dt;
    const f = Math.max(0, pLife[i] / pMax[i]);
    pAlpha[i] = Math.min(1, f * 2.2);
    pSize[i] = pSz0[i] * (0.5 + 0.5 * f);
  }
  pGeo.attributes.position.needsUpdate = true; pGeo.attributes.pcol.needsUpdate = true;
  pGeo.attributes.psize.needsUpdate = true; pGeo.attributes.palpha.needsUpdate = true;
}

// wind streaks
const NSTREAK = 26;
const streakPos = new Float32Array(NSTREAK * 6);
const streakGeo = new THREE.BufferGeometry();
streakGeo.setAttribute('position', new THREE.BufferAttribute(streakPos, 3));
const streakMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.0, depthWrite: false });
const streaks = new THREE.LineSegments(streakGeo, streakMat);
streaks.frustumCulled = false; streaks.renderOrder = 9;
scene.add(streaks);
const streakData = [];
for (let i = 0; i < NSTREAK; i++) streakData.push({ x: -12 + (i * 0.9) % 24, y: 1 + ((i * 1.37) % 7.5), z: -1 + ((i * 0.73) % 3), l: 1.4 + (i % 4) * 0.5, s: 0.7 + (i % 5) * 0.18 });

// ---------- characters ----------
const IDS = RECIPE_ASSETS;
const templates = {};
const visuals = [];
const MIX_NAMES = { idle: ['idle'], walk: ['walk'], run: ['run', 'walk'], jump: ['jump'], wave: ['wave', 'idle'], activate: ['activate'] };

function fallbackCritter(T) {
  const h = T.h, c = T.color, a = T.accent;
  const parts = [
    { g: new THREE.SphereGeometry(1, 14, 10), pos: [0, h * 0.42, 0], scl: [h * 0.42, h * 0.42, h * 0.36], color: c },
    { g: new THREE.SphereGeometry(1, 12, 9), pos: [0, h * 0.4, h * 0.2], scl: [h * 0.26, h * 0.3, h * 0.2], color: a },
    { g: new THREE.SphereGeometry(1, 12, 9), pos: [-h * 0.3, h * 0.88, 0], scl: [h * 0.16, h * 0.16, h * 0.1], color: c },
    { g: new THREE.SphereGeometry(1, 12, 9), pos: [h * 0.3, h * 0.88, 0], scl: [h * 0.16, h * 0.16, h * 0.1], color: c },
    { g: new THREE.SphereGeometry(1, 8, 6), pos: [-h * 0.14, h * 0.58, h * 0.32], scl: [h * 0.07, h * 0.08, h * 0.05], color: '#0f172a' },
    { g: new THREE.SphereGeometry(1, 8, 6), pos: [h * 0.14, h * 0.58, h * 0.32], scl: [h * 0.07, h * 0.08, h * 0.05], color: '#0f172a' },
    { g: new THREE.SphereGeometry(1, 8, 6), pos: [0, h * 0.5, h * 0.34], scl: [h * 0.06, h * 0.045, h * 0.05], color: '#fb7185' }
  ];
  return vcMesh(parts);
}
function fallbackHero(color, tall) {
  const parts = [
    { g: new THREE.CapsuleGeometry(0.34, tall * 0.42, 6, 12), pos: [0, tall * 0.4, 0], color: color },
    { g: new THREE.SphereGeometry(0.34, 14, 10), pos: [0, tall * 0.8, 0], color: '#fde4c8' },
    { g: new THREE.CylinderGeometry(0.4, 0.46, 0.12, 14), pos: [0, tall * 0.9, 0], color: '#92400e' },
    { g: new THREE.CylinderGeometry(0.22, 0.28, 0.28, 12), pos: [0, tall * 0.98, 0], color: '#a16207' },
    { g: new THREE.SphereGeometry(0.05, 6, 5), pos: [-0.12, tall * 0.82, 0.3], color: '#0f172a' },
    { g: new THREE.SphereGeometry(0.05, 6, 5), pos: [0.12, tall * 0.82, 0.3], color: '#0f172a' },
    { g: new THREE.BoxGeometry(0.16, 0.5, 0.22), pos: [-0.46, tall * 0.42, 0], color: '#fde4c8' },
    { g: new THREE.BoxGeometry(0.16, 0.5, 0.22), pos: [0.46, tall * 0.42, 0], color: '#fde4c8' }
  ];
  return vcMesh(parts);
}

function makeVisual(id, targetH, fallbackMesh) {
  const holder = new THREE.Group();
  const inner = new THREE.Group();
  holder.add(inner);
  inner.add(fallbackMesh);
  const v = { id: id, targetH: targetH, holder: holder, inner: inner, fb: fallbackMesh, mixer: null, acts: {}, cur: '', glb: false, phase: Math.random() * 6.28 };
  visuals.push(v);
  applyGlb(v);
  return v;
}
function applyGlb(v) {
  const tpl = templates[v.id];
  if (!tpl || v.glb) return;
  try {
    const clone = SkeletonUtils.clone(tpl.scene);
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3(); box.getSize(size);
    const k = size.y > 0.0001 ? v.targetH / size.y : 1;
    const wrap = new THREE.Group();
    clone.scale.setScalar(k);
    clone.position.set(-(box.min.x + box.max.x) * 0.5 * k, -box.min.y * k, -(box.min.z + box.max.z) * 0.5 * k);
    wrap.add(clone);
    clone.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });
    v.inner.remove(v.fb);
    v.inner.add(wrap);
    v.glb = true;
    v.mixer = new THREE.AnimationMixer(clone);
    v.acts = {};
    const clips = tpl.animations || [];
    for (const key in MIX_NAMES) {
      for (const nm of MIX_NAMES[key]) {
        const clip = clips.find(function (c) { return c.name.toLowerCase() === nm || c.name.toLowerCase().indexOf(nm) >= 0; });
        if (clip) { v.acts[key] = v.mixer.clipAction(clip); break; }
      }
    }
    if (v.acts.activate) { v.acts.activate.setLoop(THREE.LoopOnce, 1); v.acts.activate.clampWhenFinished = true; }
    const was = v.cur; v.cur = '';
    playAnim(v, was || 'idle');
  } catch (e) { /* keep fallback */ }
}
function playAnim(v, name, speed) {
  if (!v.mixer) { v.cur = name; return; }
  const a = v.acts[name] || v.acts.idle;
  if (!a) return;
  if (v.cur === name) { if (speed) a.timeScale = speed; return; }
  const prev = v.acts[v.cur];
  a.reset(); a.timeScale = speed || 1; a.enabled = true; a.play();
  if (prev && prev !== a) prev.crossFadeTo(a, 0.18, false);
  v.cur = name;
}
function disposeVisual(v) {
  const i = visuals.indexOf(v);
  if (i >= 0) visuals.splice(i, 1);
  if (v.holder.parent) v.holder.parent.remove(v.holder);
  if (v.mixer) v.mixer.stopAllAction();
}

const actors = [];
const HERO_IDS = ['anim_hero_gardener', 'anim_hero_adventurer'];
for (let i = 0; i < 2; i++) {
  const v = makeVisual(HERO_IDS[i], 1.9, fallbackHero(i === 0 ? '#38bdf8' : '#fb923c', 1.9));
  v.holder.position.set(W.players[i].x, 0, W.players[i].z);
  scene.add(v.holder);
  actors.push(v);
}
// player tag discs
const tagMeshes = [];
for (let i = 0; i < 2; i++) {
  const c = i === 0 ? 0x38bdf8 : 0xfb923c;
  const m = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.68, 24), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.03;
  scene.add(m); tagMeshes.push(m);
}

// spring base (GLB prop with activate)
const springVis = makeVisual('anim_plat_spring_bounce', 1.1, vcMesh([
  { g: new THREE.CylinderGeometry(0.9, 1.0, 0.25, 16), pos: [0, 0.12, 0], color: '#ef4444' },
  { g: new THREE.CylinderGeometry(0.55, 0.55, 0.5, 12), pos: [0, 0.5, 0], color: '#cbd5e1' }
]));
springBase.add(springVis.holder);
springVis.holder.scale.set(1.5, 1, 1.5);

function critterVisual(c) {
  const T = P.types[c.type];
  const v = makeVisual(T.id, T.h, fallbackCritter(T));
  scene.add(v.holder);
  return v;
}

async function loadAssets() {
  let loader = null;
  try { loader = new GLTFLoader(); } catch (e) { return; }
  for (const id of IDS) {
    try {
      const g = await loader.loadAsync('./assets/' + id + '.glb');
      templates[id] = g;
      for (const v of visuals.slice()) if (v.id === id) applyGlb(v);
    } catch (e) { /* silently keep procedural fallback */ }
  }
}

// ---------- event handling / juice ----------
let shake = 0;
let hudMsg = '';
function slotWorld(si, v) { return plankWorld(W.th, slotX(si), v); }
function handleEvents() {
  for (const e of W.events) {
    switch (e.t) {
      case 'stage':
        showBanner('STAGE ' + (e.a + 1) + '/' + P.stages.length, P.stages[e.a].name, '#fde047', 2.6);
        if (e.a === 0) bark('guide_party_start'); else if (e.a === P.stages.length - 1) bark('race_final_lap');
        break;
      case 'spawn': burst(e.a, 0.6, 0.2, 6, '#fef08a', 2.2, 0.16, 0.5, 4); break;
      case 'pickup': SFX.pickup(); burst(W.players[e.a].x, 1.8, 0.3, 6, '#fde047', 2.4, 0.15, 0.45, 3); break;
      case 'toss': SFX.toss(); break;
      case 'prop': SFX.prop(); break;
      case 'reject': SFX.reject(); popup('TOO TALL!', W.players[e.a].x, 3.6, '#fca5a5'); break;
      case 'land': {
        const c = lastLanded(e.a);
        const wp = slotWorld(e.a, P.surfaceV + 0.3);
        const px = wp.x, py = wp.y;
        SFX.land(W.cols[e.a].items.length, W.combo);
        burst(px, py + (c ? c.v * 0.9 : 0.5), 0.3, 10, '#fff7ed', 3.0, 0.2, 0.55, 5);
        burst(px, py + (c ? c.v : 0.5), 0.4, 6, THEME.accent, 3.4, 0.16, 0.5, 4);
        shake = Math.max(shake, 0.05 + 0.012 * W.cols[e.a].items.length);
        const ff = (e.c & 1) ? '#86efac' : '#fde047';
        popup('+' + e.b, px, py + (c ? c.v : 0.5) + 1.3, ff);
        if (e.c & 2) popup('BALANCED!', px, py + (c ? c.v : 0.5) + 2.0, '#67e8f9');
        if (W.combo >= 2) popup('COMBO x' + W.combo, px, py + (c ? c.v : 0.5) + 2.7, '#f9a8d4');
        if (W.combo === 3) bark('golf_nice_putt');
        if (W.combo === 6) bark('guide_celebrate');
        if (springVis.acts.activate) { springVis.acts.activate.reset(); springVis.acts.activate.play(); }
        springVis.bump = 0.35;
        break;
      }
      case 'drop': SFX.drop(); shake = Math.max(shake, 0.22); burst(e.a, Math.max(0.5, e.b), 0.3, 12, '#fecaca', 3.5, 0.2, 0.6, 5); popup('OOPS!', e.a, Math.max(1.8, e.b + 1), '#fca5a5'); break;
      case 'gustWarn': SFX.warn(); break;
      case 'gust': SFX.gust(); shake = Math.max(shake, 0.1); break;
      case 'thud': SFX.thud(); shake = Math.max(shake, 0.18); burst(e.a * P.plankHalf, 0.4, 0.5, 10, '#e7e5e4', 3.0, 0.22, 0.6, 5); break;
      case 'clear': SFX.clear(); confetti(120); bark('guide_celebrate'); showBanner('STAGE CLEAR!', '+' + e.b + ' bonus', '#86efac', 3.2); shake = 0.15; break;
      case 'lost': SFX.lost(); bark('race_bump'); showBanner(e.a === 1 ? 'OUT OF CRITTERS' : 'TOTEM TOPPLED!', 'Retrying the stage...', '#fca5a5', 3.0); break;
      case 'won': SFX.won(); confetti(260); bark('guide_party_win'); showBanner('TOTEM MASTERS!', 'Final score ' + e.a + ' - press R to play again', '#f9a8d4', 8); break;
      case 'retry': break;
      case 'reset': showBanner('FRESH START', '', '#fde047', 1.5); break;
      default: break;
    }
  }
  W.events.length = 0;
}
function lastLanded(si) { const it = W.cols[si].items; return it.length ? it[it.length - 1] : null; }

// ---------- visual update ----------
const critVis = [];
const PLAYER_BASE_ROT = [0.35, -0.35];
let sparkT = 0;
function updateVisuals(dt, t) {
  // players
  for (let i = 0; i < 2; i++) {
    const p = W.players[i], v = actors[i];
    const moving = Math.abs(p.vx) > 0.6;
    const wantRot = moving ? (p.vx > 0 ? Math.PI / 2 : -Math.PI / 2) : PLAYER_BASE_ROT[i];
    let dr = wantRot - v.inner.rotation.y;
    dr = Math.atan2(Math.sin(dr), Math.cos(dr));
    v.inner.rotation.y += dr * Math.min(1, dt * 12);
    v.holder.position.set(p.x, 0, p.z);
    let hop = 0;
    if (p.hopT > 0) hop = Math.sin((1 - p.hopT / 0.25) * Math.PI) * 0.35;
    const bob = moving ? Math.abs(Math.sin(t * 11 + i)) * 0.07 : Math.sin(t * 2.2 + i) * 0.03;
    v.inner.position.y = hop + (v.glb ? 0 : bob);
    const sq = p.hopT > 0 ? 1.0 + Math.sin((1 - p.hopT / 0.25) * Math.PI) * 0.12 : 1;
    v.inner.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    if (p.propping) v.inner.rotation.z = Math.sin(t * 18) * 0.07; else v.inner.rotation.z *= 0.8;
    let anim = 'idle', spd = 1;
    if (p.propping || p.hopT > 0) { anim = 'jump'; spd = p.propping ? 1.6 : 1.2; }
    else if (moving) { anim = Math.abs(p.vx) > 3.2 ? 'run' : 'walk'; spd = 1.0; }
    playAnim(v, anim, spd);
    if (p.propping && Math.random() < 0.35) { const yu = P.pivotY + P.bottomV * Math.cos(W.th) + p.x * Math.sin(W.th); emit(p.x + (Math.random() - 0.5) * 0.5, yu - 0.1, 0.3, (Math.random() - 0.5) * 1.5, -0.8, 0, '#fde68a', 0.16, 0.4, 2); }
    tagMeshes[i].position.set(p.x, 0.03, p.z);
    tagMeshes[i].visible = W.phase !== 'won';
    // marker above target slot
    const m = markers[i];
    if (p.carry && W.phase === 'play') {
      const si = slotOf(p.x);
      const rv = P.surfaceV + colReserved(W, si);
      const full = colCount(W, si) >= P.maxColumn;
      m.g.visible = true;
      m.g.position.x = slotX(si);
      m.g.position.y = rv + 0.75 + Math.sin(t * 6 + i) * 0.1;
      m.ring.position.y = -rv - 0.3 + P.surfaceV + 0.05;
      m.ring.material.color.set(full ? 0xef4444 : (i === 0 ? 0x38bdf8 : 0xfb923c));
      m.cone.material.color.set(full ? 0xef4444 : (i === 0 ? 0x38bdf8 : 0xfb923c));
    } else m.g.visible = false;
  }

  // critters create / update / dispose
  for (const c of W.crit) {
    if (!c.vis && !c.removed) { c.vis = critterVisual(c); critVis.push(c); }
  }
  for (let k = critVis.length - 1; k >= 0; k--) {
    const c = critVis[k];
    if (c.removed) { disposeVisual(c.vis); c.vis = null; critVis.splice(k, 1); continue; }
    const v = c.vis, h = v.holder;
    let sc = 1, rz = 0, anim = 'idle';
    const sqv = 1 + c.sq * 0.6;
    if (c.state === 'pad') {
      h.position.set(c.x, 0.35, 0); sc = 0.9; anim = 'wave';
      h.rotation.set(0, Math.sin(t * 2 + c.id) * 0.4, 0);
    } else if (c.state === 'carried') {
      h.position.set(c.x, c.y, c.z); sc = 0.8; rz = Math.sin(t * 7 + c.id) * 0.06;
      h.rotation.set(0, 0.3, rz); anim = 'wave';
    } else if (c.state === 'flying') {
      const s = clamp(c.t / c.dur, 0, 1);
      h.position.set(c.x, c.y, 0);
      h.rotation.set(0, 0, W.th * s + (c.owner === 0 ? -1 : 1) * Math.PI * 2 * s);
      anim = 'jump';
      sparkT -= dt;
      if (sparkT <= 0) { sparkT = 0.03; emit(c.x, c.y + 0.4, 0, 0, 0.3, 0, '#fef9c3', 0.18, 0.35, 0); }
    } else if (c.state === 'stacked') {
      const col = W.cols[c.slot];
      const u = slotX(c.slot) + col.lean * (c.v - P.surfaceV);
      const wp = plankWorld(W.th, u, c.v);
      h.position.set(wp.x, wp.y, 0);
      h.rotation.set(0, 0, W.th + col.lean * 0.9);
      anim = (Math.abs(W.th) > 0.16 || W.windNow !== 0 || Math.abs(col.lean) > 0.18) ? 'wave' : 'idle';
    } else if (c.state === 'falling') {
      h.position.set(c.x, c.y, 0);
      h.rotation.set(0, 0, c.rot);
      anim = 'wave';
    }
    h.scale.set(sc / Math.sqrt(sqv), sc * sqv, sc / Math.sqrt(sqv));
    const bobY = (v.glb || c.state !== 'stacked') ? 0 : Math.sin(t * 3 + c.id) * 0.01;
    v.inner.position.y = bobY;
    playAnim(v, anim, 1);
  }

  // spring base bounce
  if (springVis.bump > 0) springVis.bump -= dt;
  const sb = Math.max(0, springVis.bump || 0);
  springVis.holder.scale.set(1.5 * (1 + sb * 0.3), 1 - sb * 0.7, 1.5 * (1 + sb * 0.3));

  // plank
  plankGroup.rotation.z = W.th;
  // lamp color by tilt
  const tl = Math.abs(W.th) / P.slideAngle;
  const lc = tl < 0.35 ? 0x22c55e : (tl < 0.75 ? 0xfacc15 : 0xef4444);
  lampMat.color.setHex(lc); lampMat.emissive.setHex(lc);

  // pad rings
  for (let i = 0; i < 2; i++) {
    const has = W.pads[i].crit && W.pads[i].crit.state === 'pad';
    padMeshes[i].scale.y = has ? 1 + Math.sin(t * 5) * 0.08 : 1;
  }

  // steady bar
  const goalMet = W.standing >= P.stages[W.stage].count && W.tallest >= P.stages[W.stage].height && W.phase === 'play';
  barBg.visible = goalMet; barFill.visible = goalMet;
  if (goalMet) {
    const f = clamp(W.steadyT / P.steadyHold, 0.001, 1);
    barFill.scale.x = f; barFill.position.x = -2.0 + 2.0 * f;
  }
  // gust sprite
  const wd = W.wind;
  if (wd.state === 'warn' || wd.state === 'blow') {
    const flash = wd.state === 'warn' ? (Math.sin(t * 14) > 0 ? 1 : 0.35) : 1;
    drawSprite(gustSprite, wd.dir > 0 ? 'GUST >>>' : '<<< GUST', wd.state === 'warn' ? '#fde047' : '#e0f2fe', '#0c4a6e');
    gustSprite.visible = true; gustSprite.material.opacity = flash;
    gustSprite.position.x = wd.dir > 0 ? -6.3 : 6.3;
    const intensity = wd.state === 'warn' ? 0.35 : 0.8;
    streakMat.opacity = intensity * (wd.state === 'warn' ? (0.5 + 0.5 * Math.sin(t * 12)) : 1);
    for (let i = 0; i < NSTREAK; i++) {
      const d = streakData[i];
      d.x += wd.dir * d.s * (wd.state === 'blow' ? 22 : 6) * dt;
      if (d.x > 13) d.x -= 26; if (d.x < -13) d.x += 26;
      streakPos[i * 6] = d.x; streakPos[i * 6 + 1] = d.y; streakPos[i * 6 + 2] = d.z;
      streakPos[i * 6 + 3] = d.x - wd.dir * d.l; streakPos[i * 6 + 4] = d.y; streakPos[i * 6 + 5] = d.z;
    }
    streakGeo.attributes.position.needsUpdate = true;
    if (wd.state === 'blow' && Math.random() < 0.5) emit(wd.dir > 0 ? -12 : 12, 1.5 + Math.random() * 6, (Math.random() - 0.5) * 3, wd.dir * (12 + Math.random() * 6), 0.4, 0, Math.random() < 0.5 ? '#86efac' : '#fde68a', 0.22, 1.4, 0);
  } else { gustSprite.visible = false; streakMat.opacity = 0; }

  // popups
  for (const s of pops) {
    if (s.userData.life > 0) {
      s.userData.life -= dt; s.position.y += dt * 1.1;
      s.material.opacity = clamp(s.userData.life / 0.5, 0, 1);
      if (s.userData.life <= 0) s.visible = false;
    }
  }
  // banner
  if (bannerT > 0) {
    bannerT -= dt;
    drawSprite(banner, bannerText, bannerColor);
    banner.visible = true; banner.material.opacity = clamp(bannerT / 0.4, 0, 1);
    if (bannerSubText) { drawSprite(bannerSub, bannerSubText, '#ffffff'); bannerSub.visible = true; bannerSub.material.opacity = banner.material.opacity; }
    else bannerSub.visible = false;
    const pop = 1 + Math.max(0, bannerT > 2.2 ? (bannerT - 2.2) * 0.8 : 0);
    banner.scale.set(8.4 * pop, 1.6 * pop, 1);
  } else { banner.visible = false; bannerSub.visible = false; }

  // clouds
  for (const c of clouds) { c.position.x += c.userData.speed * dt; if (c.position.x > 30) c.position.x = -30; }
  // players ambient dust when moving
  for (let i = 0; i < 2; i++) { const p = W.players[i]; if (Math.abs(p.vx) > 3 && Math.random() < 0.25) emit(p.x - Math.sign(p.vx) * 0.3, 0.1, p.z, -p.vx * 0.15, 0.6, 0, '#e7e5e4', 0.18, 0.4, 0); }
  for (const v of visuals) if (v.mixer) v.mixer.update(dt);
}

// ---------- HUD ----------
const el = {
  tl: document.getElementById('hud-tl'), score: document.getElementById('score-box'),
  sub: document.getElementById('sub-box'), hint: document.getElementById('hint-box')
};
function setHud(key, node, html) {
  if (hudCache[key] === html) return;
  hudCache[key] = html;
  if (node) node.innerHTML = html;
}
function updateHud() {
  const st = P.stages[W.stage];
  setHud('tl', el.tl, '<div class="t">Critter Totem Wobble</div><div class="s">Stage ' + (W.stage + 1) + '/' + P.stages.length + ' - ' + st.name + '</div>');
  setHud('score', el.score, '<div class="t">Score ' + W.score + '</div><div class="s">Combo x' + W.combo + ' (best ' + W.bestCombo + ')</div>');
  let l2 = 'Critters left: ' + (W.queueLeft + (W.pads[0].crit ? 1 : 0) + (W.pads[1].crit ? 1 : 0));
  const wd = W.wind;
  if (W.phase === 'won') l2 = 'You win! Press R to play again';
  else if (W.phase === 'lost') l2 = 'Toppled - retrying the stage';
  else if (W.phase === 'clear') l2 = 'Stage clear!';
  else if (wd.state === 'warn') l2 = 'GUST incoming ' + (wd.dir > 0 ? 'from the left' : 'from the right') + ' - brace!';
  else if (wd.state === 'blow') l2 = 'GUST! Hold steady!';
  else if (W.steadyT > 0.05) l2 = 'Hold steady ' + Math.round(W.steadyT / P.steadyHold * 100) + '%';
  setHud('sub', el.sub, '<div class="t">Standing ' + W.standing + '/' + st.count + ' - Tallest ' + W.tallest + '/' + st.height + ' - Drops ' + W.drops + '/' + P.maxDrops + '</div><div class="s">' + l2 + '</div>');
  const aiTxt = W.aiOn ? 'AI partner: ON (P2)' : 'AI partner: OFF';
  setHud('hint', el.hint, 'P1 A/D + Space | P2 Arrows + Enter: toss critter / hold to prop low side | H: ' + aiTxt + ' | R: reset');
}

// ---------- main loop ----------
let last = performance.now(), acc = 0, simT = 0;
let shotMs = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000; last = now;
  if (!(dt > 0)) dt = 0.016;
  if (dt > 0.05) dt = 0.05;
  pollPads();
  const inputs = readInputs();
  acc += dt;
  let n = 0;
  while (acc >= STEP && n < 8) {
    simStep(W, STEP, inputs);
    if (n === 0) { latch[0] = false; latch[1] = false; }
    acc -= STEP; n++;
  }
  simT += dt;
  handleEvents();
  updateVisuals(dt, simT);
  updateParticles(dt);
  // camera feel
  shake = Math.max(0, shake - dt * 0.9);
  const ax = (W.players[0].x + W.players[1].x) * 0.5 * 0.06;
  camera.position.x += (CAM_BASE.x + ax - camera.position.x) * Math.min(1, dt * 3);
  const zpulse = (W.phase === 'clear' || W.phase === 'won') ? -1.2 : 0;
  camera.position.z += (CAM_BASE.z + zpulse - camera.position.z) * Math.min(1, dt * 2);
  const sx = (Math.random() - 0.5) * shake, sy = (Math.random() - 0.5) * shake;
  camera.position.x += sx; camera.position.y = CAM_BASE.y + sy;
  camera.lookAt(camera.position.x * 0.5, CAM_LOOK.y, 0);
  camera.position.x -= sx;
  updateHud();
  if (renderer) {
    pMat.uniforms.uScale.value = 720 / (2 * Math.tan(camera.fov * Math.PI / 360));
    renderer.render(scene, camera);
  }
}
requestAnimationFrame(frame);
loadAssets();
// ===================== /RENDER =====================
