// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
// MIT License - Wishsmith
/**
 * Wishsmith Arcade - Wave 8 kit: stack_and_balance ("Critter Totem Wobble")
 * 2P couch co-op balance and stacking. Two carriers fetch Batch 7 critters from the pads and toss
 * them onto a spring-loaded seesaw plank. The plank is a real torque / spring / angular-damping
 * simulation (centre of mass versus pivot, destabilising lean term, wind torque, prop-up torque).
 * Telegraphed gusts, height combos, 4 stages, AI partner counter-balances smartly.
 *
 * Dual target: Three.js WebGL2 (game.js, own fixed-step 120 Hz sim) + Godot 4.4.1 (main.gd, same sim ported).
 * Zero imports. Exports: buildPassport, buildWeb, buildGodot.
 */

const SIM_SRC = String.raw`// ===================== SIM (deterministic, fixed step) =====================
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
`;

const RENDER_SRC = String.raw`// ===================== RENDER / INPUT / AUDIO =====================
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
`;

const GD_SRC = String.raw`# MIT License - Wishsmith
extends Node3D
## @@TITLE@@ - Godot 4.4 target of the stack_and_balance kit.
## Same deterministic fixed-step torque/spring simulation as the web build: a spring-loaded seesaw plank,
## critters tossed onto 9 slots, centre of mass vs pivot, lean sway, wind torque, prop-up torque, AI partner.

const PARAMS_JSON: String = @@PARAMS_JSON@@
const THEME_JSON: String = @@THEME_JSON@@
const GAME_TITLE: String = "@@TITLE@@"
const STEP: float = 1.0 / 120.0

const DEF_NUM: Dictionary = {
	"gravity": 9.8, "plankHalf": 3.8, "slotStep": 0.8, "slotMax": 4.0, "pivotY": 2.2, "surfaceV": 0.4, "bottomV": 0.2,
	"springK": 330.0, "dampingRatio": 0.2, "plankInertia": 8.0, "inertiaScale": 0.55, "maxTilt": 0.55, "slideAngle": 0.42,
	"shedInterval": 0.55, "maxDrops": 3.0, "maxColumn": 5.0, "leanK": 60.0, "leanDamp": 5.5, "leanDrive": 0.9, "leanLimit": 0.5,
	"carrierSpeed": 5.4, "carrierAccel": 14.0, "arenaHalf": 7.7, "padX": 6.5, "tossTime": 0.7, "tossArc": 1.9,
	"landImpulse": 3.2, "propForce": 24.0, "reachY": 2.3, "steadyAngle": 0.12, "steadyOmega": 0.7, "steadyHold": 2.2,
	"windTorque": 5.0, "windPush": 1.8, "breeze": 1.6, "padDelay": 0.9, "clearTime": 3.4, "lostTime": 3.0
}
const DEF_TYPES: Array = [
	{"key": "koala", "id": "anim_koala_cute", "mass": 1.3, "h": 1.0, "color": "#94a3b8", "accent": "#e2e8f0"},
	{"key": "penguin", "id": "anim_penguin_waddle", "mass": 1.0, "h": 1.1, "color": "#1e293b", "accent": "#f8fafc"},
	{"key": "frog", "id": "anim_rain_frog", "mass": 0.5, "h": 0.6, "color": "#22c55e", "accent": "#bbf7d0"},
	{"key": "panda", "id": "anim_red_panda", "mass": 0.9, "h": 1.0, "color": "#ea580c", "accent": "#fed7aa"}
]
const DEF_STAGES: Array = [
	{"name": "Warm Up Wobble", "count": 4, "height": 2, "queue": 7, "gustFirst": 9.0, "gustEvery": 11.0, "gustStrength": 1.1, "gustWarn": 2.0, "gustLen": 1.6},
	{"name": "Breezy Meadow", "count": 6, "height": 3, "queue": 10, "gustFirst": 7.0, "gustEvery": 8.0, "gustStrength": 1.8, "gustWarn": 1.9, "gustLen": 1.7},
	{"name": "Gale Garden", "count": 7, "height": 3, "queue": 11, "gustFirst": 6.0, "gustEvery": 6.5, "gustStrength": 2.4, "gustWarn": 1.8, "gustLen": 1.8},
	{"name": "Typhoon Totem", "count": 8, "height": 4, "queue": 13, "gustFirst": 5.0, "gustEvery": 5.5, "gustStrength": 3.0, "gustWarn": 1.7, "gustLen": 1.9}
]

# ---------------- cached params ----------------
var types: Array = []
var stages: Array = []
var gravity: float = 9.8
var plank_half: float = 3.8
var slot_step: float = 0.8
var slot_max: int = 4
var nslot: int = 9
var pivot_y: float = 2.2
var surface_v: float = 0.4
var bottom_v: float = 0.2
var spring_k: float = 330.0
var damping_ratio: float = 0.2
var plank_inertia: float = 8.0
var inertia_scale: float = 0.55
var max_tilt: float = 0.55
var slide_angle: float = 0.42
var shed_interval: float = 0.55
var max_drops: int = 3
var max_column: int = 5
var lean_k: float = 60.0
var lean_damp: float = 5.5
var lean_drive: float = 0.9
var lean_limit: float = 0.5
var carrier_speed: float = 5.4
var carrier_accel: float = 14.0
var arena_half: float = 7.7
var pad_x: float = 6.5
var toss_time: float = 0.7
var toss_arc: float = 1.9
var land_impulse: float = 3.2
var prop_force: float = 24.0
var reach_y: float = 2.3
var steady_angle: float = 0.12
var steady_omega: float = 0.7
var steady_hold: float = 2.2
var wind_torque: float = 5.0
var wind_push: float = 1.8
var breeze: float = 1.6
var pad_delay: float = 0.9
var clear_time: float = 3.4
var lost_time: float = 3.0

# ---------------- inner classes ----------------
class Vis extends RefCounted:
	var id: String = ""
	var target_h: float = 1.0
	var holder: Node3D = null
	var inner: Node3D = null
	var fb: Node3D = null
	var ap: AnimationPlayer = null
	var cur: String = ""
	var glb: bool = false

class Crit extends RefCounted:
	var id: int = 0
	var ctype: int = 0
	var m: float = 1.0
	var h: float = 1.0
	var state: String = "pad"
	var x: float = 0.0
	var y: float = 0.0
	var z: float = 0.0
	var vx: float = 0.0
	var vy: float = 0.0
	var rot: float = 0.0
	var spin: float = 0.0
	var slot: int = -1
	var lvl: int = 0
	var t: float = 0.0
	var dur: float = 1.0
	var sx: float = 0.0
	var sy: float = 0.0
	var tv: float = 0.0
	var v: float = 0.0
	var own: int = -1
	var sq: float = 0.0
	var sqv: float = 0.0
	var life: float = 0.0
	var removed: bool = false
	var vis: Vis = null

class Col extends RefCounted:
	var items: Array = []
	var lean: float = 0.0
	var lean_v: float = 0.0

class Pad extends RefCounted:
	var x: float = 0.0
	var crit: Crit = null
	var cd: float = 0.5

class Pl extends RefCounted:
	var idx: int = 0
	var x: float = 0.0
	var z: float = 0.0
	var vx: float = 0.0
	var face: float = 1.0
	var carry: Crit = null
	var prev_act: bool = false
	var propping: bool = false
	var toss_t: float = 0.0
	var hop_t: float = 0.0
	var carry_t: float = 0.0
	var ai_t: float = 0.0
	var ai_tx: float = 0.0
	var ai_mode: String = "idle"
	var ai_slot: int = -1
	var ai_pred: float = 0.0
	var body: CharacterBody3D = null
	var vis: Vis = null
	var tag: MeshInstance3D = null
	var marker: Node3D = null

# ---------------- sim state ----------------
var stage: int = 0
var phase: String = "play"
var phase_t: float = 0.0
var sim_time: float = 0.0
var stage_time: float = 0.0
var score: int = 0
var stage_score0: int = 0
var combo: int = 0
var best_combo: int = 0
var drops: int = 0
var landed: int = 0
var th: float = 0.0
var om: float = 0.0
var al: float = 0.0
var k_eff: float = 330.0
var cols: Array = []
var crit: Array = []
var pads: Array = []
var players: Array = []
var wind_state: String = "idle"
var wind_t: float = 0.0
var wind_next: float = 8.0
var wind_dir: float = 1.0
var wind_str: float = 0.0
var wind_len: float = 1.0
var wind_warn: float = 1.0
var wind_now: float = 0.0
var steady_t: float = 0.0
var shed_t: float = 0.0
var queue_left: int = 0
var spawned: int = 0
var seq: Array = []
var events: Array = []
var ai_on: bool = true
var rng_seed: int = 12345
var next_id: int = 1
var tallest: int = 0
var standing: int = 0
var banner_t: float = 0.0
var attempt: int = 0
# load sums (output of _load_sums)
var ls_tg: float = 0.0
var ls_i: float = 8.0
var ls_smv: float = 0.0
var ls_shv: float = 0.0
var ls_n: int = 0
var ls_tall: int = 0

# ---------------- scene refs ----------------
var sfx = null
var cam: Camera3D = null
var plank_body: StaticBody3D = null
var plank_vis: Node3D = null
var lamp_mat: StandardMaterial3D = null
var hud_tl: Label = null
var hud_sub: Label = null
var hud_score: Label = null
var hud_hint: Label = null
var banner_label: Label = null
var banner_sub_label: Label = null
var gust_label: Label3D = null
var pop_pool: Array = []
var pop_idx: int = 0
var bursts: Array = []
var burst_idx: int = 0
var confetti_node: CPUParticles3D = null
var streaks: Array = []
var pad_nodes: Array = []
var bar_bg: MeshInstance3D = null
var bar_fill: MeshInstance3D = null
var glb_cache: Dictionary = {}
var theme_sky: Color = Color("#7dd3fc")
var theme_ground: Color = Color("#4ade80")
var theme_accent: Color = Color("#facc15")
var human_p2: bool = false
var ai_toggled_off: bool = false
var prev_keys: Dictionary = {}
var shake: float = 0.0
var sim_acc: float = 0.0
var vis_time: float = 0.0
var bark_last: Dictionary = {}
var bark_player: AudioStreamPlayer = null
var spring_vis: Vis = null
var spring_bump: float = 0.0
var banner_text: String = ""
var banner_sub_text: String = ""
var debug_acc: float = 0.0
var clouds: Array = []

func _ready() -> void:
	_load_params()
	_load_theme()
	var sfx_script = load("res://scripts/sfxr.gd")
	if sfx_script:
		sfx = sfx_script.new()
		add_child(sfx)
	_build_env()
	_build_world()
	_build_rig()
	_build_players()
	_build_hud()
	_build_fx()
	_new_world()
	_bark("guide_party_start")
	_mark_visuals_grounding(self)

func _exit_tree() -> void:
	for k in glb_cache.keys():
		var v: Variant = glb_cache[k]
		if v != null and v is Node and is_instance_valid(v):
			(v as Node).free()
	glb_cache.clear()

func _mark_visuals_grounding(n: Node) -> void:
	if n is MeshInstance3D:
		n.set_meta("allow_float", true)
		n.set_meta("allow_buried", true)
	for ch in n.get_children():
		if ch is CharacterBody3D:
			continue
		_mark_visuals_grounding(ch)

# =========================== params ===========================
func _pf(d: Dictionary, k: String, def: float) -> float:
	if d.has(k):
		var v: Variant = d[k]
		if v is float or v is int:
			return float(v)
	return def

func _load_params() -> void:
	var d: Dictionary = {}
	var parsed: Variant = JSON.parse_string(PARAMS_JSON)
	if parsed is Dictionary:
		d = parsed
	var allp: Dictionary = {}
	for k in DEF_NUM.keys():
		allp[k] = _pf(d, String(k), float(DEF_NUM[k]))
	types = DEF_TYPES.duplicate(true)
	stages = DEF_STAGES.duplicate(true)
	if d.has("types") and d["types"] is Array and (d["types"] as Array).size() >= 2:
		var nt: Array = []
		var ut: Array = d["types"]
		for i in range(ut.size()):
			var base: Dictionary = (DEF_TYPES[i % DEF_TYPES.size()] as Dictionary).duplicate(true)
			if ut[i] is Dictionary:
				var u: Dictionary = ut[i]
				for kk in u.keys():
					base[kk] = u[kk]
			nt.append(base)
		types = nt
	if d.has("stages") and d["stages"] is Array and (d["stages"] as Array).size() >= 1:
		var ns: Array = []
		var us: Array = d["stages"]
		for i in range(us.size()):
			var base2: Dictionary = (DEF_STAGES[mini(i, DEF_STAGES.size() - 1)] as Dictionary).duplicate(true)
			if us[i] is Dictionary:
				var u2: Dictionary = us[i]
				for kk2 in u2.keys():
					base2[kk2] = u2[kk2]
			ns.append(base2)
		stages = ns
	gravity = float(allp["gravity"])
	plank_half = float(allp["plankHalf"])
	slot_step = float(allp["slotStep"])
	slot_max = int(allp["slotMax"])
	nslot = slot_max * 2 + 1
	pivot_y = float(allp["pivotY"])
	surface_v = float(allp["surfaceV"])
	bottom_v = float(allp["bottomV"])
	spring_k = float(allp["springK"])
	damping_ratio = float(allp["dampingRatio"])
	plank_inertia = float(allp["plankInertia"])
	inertia_scale = float(allp["inertiaScale"])
	max_tilt = float(allp["maxTilt"])
	slide_angle = float(allp["slideAngle"])
	shed_interval = float(allp["shedInterval"])
	max_drops = int(allp["maxDrops"])
	max_column = int(allp["maxColumn"])
	lean_k = float(allp["leanK"])
	lean_damp = float(allp["leanDamp"])
	lean_drive = float(allp["leanDrive"])
	lean_limit = float(allp["leanLimit"])
	carrier_speed = float(allp["carrierSpeed"])
	carrier_accel = float(allp["carrierAccel"])
	arena_half = float(allp["arenaHalf"])
	pad_x = float(allp["padX"])
	toss_time = float(allp["tossTime"])
	toss_arc = float(allp["tossArc"])
	land_impulse = float(allp["landImpulse"])
	prop_force = float(allp["propForce"])
	reach_y = float(allp["reachY"])
	steady_angle = float(allp["steadyAngle"])
	steady_omega = float(allp["steadyOmega"])
	steady_hold = float(allp["steadyHold"])
	wind_torque = float(allp["windTorque"])
	wind_push = float(allp["windPush"])
	breeze = float(allp["breeze"])
	pad_delay = float(allp["padDelay"])
	clear_time = float(allp["clearTime"])
	lost_time = float(allp["lostTime"])

func _load_theme() -> void:
	var parsed: Variant = JSON.parse_string(THEME_JSON)
	if parsed is Dictionary:
		var d: Dictionary = parsed
		if d.has("sky"):
			theme_sky = Color(String(d["sky"]))
		if d.has("ground"):
			theme_ground = Color(String(d["ground"]))
		if d.has("accent"):
			theme_accent = Color(String(d["accent"]))

# =========================== sim helpers ===========================
func _clamp_i(v: int, a: int, b: int) -> int:
	return clampi(v, a, b)

func _sgn(v: float) -> float:
	return -1.0 if v < 0.0 else 1.0

func _rnd() -> float:
	rng_seed = (rng_seed * 1664525 + 1013904223) & 0xFFFFFFFF
	return float(rng_seed) / 4294967296.0

func _ev(t: String, a: float, b: float, c: float) -> void:
	events.append({"t": t, "a": a, "b": b, "c": c})

func _slot_x(s: int) -> float:
	return float(s - slot_max) * slot_step

func _slot_of(x: float) -> int:
	return clampi(int(roundf(x / slot_step)), -slot_max, slot_max) + slot_max

func _col_height(col: Col) -> float:
	var h: float = 0.0
	for it in col.items:
		var c: Crit = it
		h += c.h
	return h

func _col_reserved(si: int) -> float:
	var col: Col = cols[si]
	var h: float = _col_height(col)
	for cc in crit:
		var c: Crit = cc
		if c.state == "flying" and c.slot == si:
			h += c.h
	return h

func _col_count(si: int) -> int:
	var col: Col = cols[si]
	var n: int = col.items.size()
	for cc in crit:
		var c: Crit = cc
		if c.state == "flying" and c.slot == si:
			n += 1
	return n

func _plank_world(t: float, u: float, v: float) -> Vector2:
	var cs: float = cos(t)
	var sn: float = sin(t)
	return Vector2(u * cs - v * sn, pivot_y + u * sn + v * cs)

func _load_sums(t: float) -> void:
	var cs: float = cos(t)
	var sn: float = sin(t)
	ls_tg = 0.0
	ls_i = plank_inertia
	ls_smv = 0.0
	ls_shv = 0.0
	ls_n = 0
	ls_tall = 0
	for s in range(nslot):
		var col: Col = cols[s]
		var u0: float = _slot_x(s)
		var hh: float = 0.0
		for j in range(col.items.size()):
			var it: Crit = col.items[j]
			var v: float = surface_v + hh + it.h * 0.5
			var u: float = u0 + col.lean * (v - surface_v)
			ls_tg += -gravity * it.m * (u * cs - v * sn)
			ls_i += it.m * (u * u + v * v) * inertia_scale
			ls_smv += it.m * v
			ls_shv += it.h * v
			hh += it.h
			ls_n += 1
		if col.items.size() > ls_tall:
			ls_tall = col.items.size()

func _static_torque0(extra_slot: int, extra_mass: float) -> float:
	var t: float = 0.0
	for s in range(nslot):
		var col: Col = cols[s]
		for it in col.items:
			var c: Crit = it
			t += -gravity * c.m * _slot_x(s)
	for cc in crit:
		var c2: Crit = cc
		if c2.state == "flying":
			t += -gravity * c2.m * _slot_x(c2.slot)
	if extra_slot >= 0:
		t += -gravity * extra_mass * _slot_x(extra_slot)
	return t

func _count_in_transit() -> int:
	var n: int = 0
	for cc in crit:
		var c: Crit = cc
		if c.state == "flying" or c.state == "carried" or c.state == "pad":
			n += 1
	return n

# =========================== sim: world ===========================
func _new_world() -> void:
	cols.clear()
	for i in range(nslot):
		cols.append(Col.new())
	pads.clear()
	var p0: Pad = Pad.new()
	p0.x = -pad_x
	p0.cd = 0.4
	var p1: Pad = Pad.new()
	p1.x = pad_x
	p1.cd = 0.9
	pads.append(p0)
	pads.append(p1)
	for i in range(2):
		var pl: Pl = players[i]
		pl.x = -2.5 if i == 0 else 2.5
		pl.z = 0.9 if i == 0 else -0.9
	_start_stage(0, false)

func _start_stage(idx: int, keep_score: bool) -> void:
	var st: Dictionary = stages[idx]
	for cc in crit:
		var c: Crit = cc
		c.removed = true
	crit = []
	stage = idx
	phase = "play"
	phase_t = 0.0
	stage_time = 0.0
	th = 0.0
	om = 0.0
	al = 0.0
	combo = 0
	drops = 0
	landed = 0
	steady_t = 0.0
	shed_t = 0.0
	wind_now = 0.0
	attempt += 1
	rng_seed = (1000 + idx * 7919 + attempt * 31) & 0xFFFFFFFF
	queue_left = int(st["queue"])
	spawned = 0
	seq = []
	for i in range(int(st["queue"])):
		seq.append(int(floor(_rnd() * float(types.size()))) % types.size())
	for cc2 in cols:
		var col: Col = cc2
		col.items = []
		col.lean = 0.0
		col.lean_v = 0.0
	var pa0: Pad = pads[0]
	var pa1: Pad = pads[1]
	pa0.crit = null
	pa0.cd = 0.5
	pa1.crit = null
	pa1.cd = 1.0
	for pp in players:
		var p: Pl = pp
		p.carry = null
		p.propping = false
		p.toss_t = 0.0
	wind_state = "idle"
	wind_next = float(st["gustFirst"])
	wind_str = 0.0
	wind_t = 0.0
	wind_dir = 1.0 if idx % 2 == 0 else -1.0
	banner_t = 2.6
	if not keep_score:
		stage_score0 = score
	_ev("stage", float(idx), 0.0, 0.0)

func _reset_all() -> void:
	score = 0
	best_combo = 0
	attempt = 0
	stage_score0 = 0
	_start_stage(0, false)
	_ev("reset", 0.0, 0.0, 0.0)

func _spawn_critter(pad: Pad) -> void:
	if queue_left <= 0 or pad.crit != null:
		return
	var ti: int = int(seq[spawned])
	var tdef: Dictionary = types[ti]
	var c: Crit = Crit.new()
	c.id = next_id
	next_id += 1
	c.ctype = ti
	c.m = _pf(tdef, "mass", 1.0)
	c.h = _pf(tdef, "h", 1.0)
	c.state = "pad"
	c.x = pad.x
	spawned += 1
	queue_left -= 1
	crit.append(c)
	pad.crit = c
	_ev("spawn", pad.x, float(ti), 0.0)

func _do_toss(p: Pl) -> void:
	var c: Crit = p.carry
	var si: int = _slot_of(p.x)
	if _col_count(si) >= max_column:
		_ev("reject", float(p.idx), p.x, 0.0)
		return
	c.state = "flying"
	c.slot = si
	c.t = 0.0
	c.dur = toss_time
	c.sx = c.x
	c.sy = c.y
	c.tv = surface_v + _col_reserved(si)
	c.own = p.idx
	p.carry = null
	p.toss_t = 0.3
	p.hop_t = 0.25
	_ev("toss", float(p.idx), p.x, float(c.ctype))

func _land_critter(c: Crit) -> void:
	var col: Col = cols[c.slot]
	var u: float = _slot_x(c.slot)
	var v_now: float = surface_v + _col_height(col)
	c.v = v_now
	c.lvl = col.items.size()
	var before: float = absf(_static_torque0(-1, 0.0))
	col.items.append(c)
	c.state = "stacked"
	c.sq = 0.0
	c.sqv = -6.0
	var after: float = absf(_static_torque0(-1, 0.0))
	var wp: Vector2 = _plank_world(th, u, v_now)
	_load_sums(th)
	om += -land_impulse * c.m * wp.x / ls_i
	col.lean_v += (_rnd() - 0.5) * 0.5
	landed += 1
	var steady: bool = absf(th) < steady_angle * 1.6 and absf(om) < steady_omega * 1.5
	var counter: bool = after + 0.01 < before
	if steady:
		combo += 1
		if combo > best_combo:
			best_combo = combo
	else:
		combo = 0
	var lvl: int = col.items.size()
	var gain: int = 100 * lvl * maxi(1, combo)
	if counter:
		gain += 60
	score += gain
	_ev("land", float(c.slot), float(gain), float((1 if steady else 0) + (2 if counter else 0)))

func _shed_critter(si: int, dir_sign: float, reason: float) -> bool:
	var col: Col = col_at(si)
	if col.items.size() == 0:
		return false
	var c: Crit = col.items.pop_back()
	c.state = "falling"
	var v: float = surface_v + _col_height(col) + c.h * 0.5
	var u: float = _slot_x(si) + col.lean * (v - surface_v)
	var wp: Vector2 = _plank_world(th, u, v)
	c.x = wp.x
	c.y = wp.y - c.h * 0.5
	c.vx = dir_sign * (2.2 + _rnd() * 1.4)
	c.vy = 2.6 + _rnd() * 1.5
	c.spin = dir_sign * (3.0 + _rnd() * 3.0)
	c.rot = th
	c.life = 0.0
	drops += 1
	combo = 0
	col.lean *= 0.3
	col.lean_v = 0.0
	_ev("drop", c.x, c.y, reason)
	return true

func col_at(i: int) -> Col:
	return cols[i]

func _step_wind(dt: float) -> void:
	var st: Dictionary = stages[stage]
	if phase != "play" or _pf(st, "gustEvery", 0.0) <= 0.0:
		wind_now = 0.0
		return
	if wind_state == "idle":
		wind_next -= dt
		wind_now = 0.0
		if wind_next <= 0.0:
			wind_state = "warn"
			wind_t = 0.0
			wind_warn = _pf(st, "gustWarn", 1.8)
			wind_len = _pf(st, "gustLen", 1.6)
			wind_str = _pf(st, "gustStrength", 1.0) * (0.8 + 0.4 * _rnd())
			wind_dir = -1.0 if _rnd() < 0.5 else 1.0
			_ev("gustWarn", wind_dir, wind_str, 0.0)
	elif wind_state == "warn":
		wind_t += dt
		wind_now = 0.0
		if wind_t >= wind_warn:
			wind_state = "blow"
			wind_t = 0.0
			_ev("gust", wind_dir, wind_str, 0.0)
	else:
		wind_t += dt
		var s: float = clampf(wind_t / wind_len, 0.0, 1.0)
		wind_now = wind_dir * wind_str * sin(PI * s)
		if wind_t >= wind_len:
			wind_state = "idle"
			wind_next = _pf(st, "gustEvery", 8.0) * (0.8 + 0.4 * _rnd())
			wind_now = 0.0
			_ev("gustEnd", 0.0, 0.0, 0.0)

# =========================== AI helper ===========================
func _ai_pick_slot(p: Pl, c: Crit) -> int:
	var st: Dictionary = stages[stage]
	var best: int = -1
	var best_cost: float = 1.0e9
	var tl: int = 0
	var stand: int = 0
	for s in range(nslot):
		var n0: int = (col_at(s)).items.size()
		stand += n0
		if n0 > tl:
			tl = n0
	_load_sums(0.0)
	var want_h: int = int(st["height"])
	var want_n: int = int(st["count"])
	for s in range(nslot):
		var n: int = _col_count(s)
		if n >= max_column:
			continue
		var u: float = _slot_x(s)
		var t: float = _static_torque0(s, c.m)
		var v_top: float = surface_v + _col_reserved(s) + c.h * 0.5
		if wind_state != "idle":
			var ws: float = wind_str if wind_state == "warn" else wind_str * 0.6
			t += -wind_torque * wind_dir * ws * 0.6 * (ls_shv + c.h * v_top)
		var cost: float = absf(t)
		cost += 0.35 * u * u
		if tl < want_h:
			if n > 0 and n < want_h:
				cost -= 7.0 * float(n)
		elif stand < want_n:
			cost += 4.0 * float(n)
		if n >= 3:
			cost += 6.0 * float(n - 2)
		cost += 1.1 * absf(p.x - u)
		if cost < best_cost:
			best_cost = cost
			best = s
	return best

# returns Vector2(mx, act) where act is 1.0 when pressed/held
func _ai_control(p: Pl, dt: float) -> Vector2:
	var out: Vector2 = Vector2.ZERO
	if phase != "play":
		return out
	p.ai_t -= dt
	if p.ai_t <= 0.0:
		p.ai_t = 0.12
		var antic: float = wind_dir * wind_str * 0.6 if wind_state == "warn" else wind_now
		var pred: float = th + 0.35 * om - 0.04 * antic
		p.ai_pred = pred
		if p.carry != null:
			var s: int = _ai_pick_slot(p, p.carry)
			p.ai_slot = s
			p.ai_tx = 0.0 if s < 0 else _slot_x(s)
			p.ai_mode = "place"
		else:
			var strong: bool = absf(pred) > 0.15 or (wind_state == "blow" and absf(pred) > 0.07)
			if strong:
				p.ai_mode = "prop"
				p.ai_tx = -_sgn(pred) * 2.7
			else:
				var target: Pad = null
				var own_pad: Pad = pads[p.idx]
				var oth_pad: Pad = pads[1 - p.idx]
				var other: Pl = players[1 - p.idx]
				if own_pad.crit != null and own_pad.crit.state == "pad":
					target = own_pad
				elif oth_pad.crit != null and oth_pad.crit.state == "pad" and absf(other.x - oth_pad.x) > 4.0:
					target = oth_pad
				if target != null:
					p.ai_mode = "fetch"
					p.ai_tx = target.x
				else:
					p.ai_mode = "wait"
					if absf(pred) > 0.04:
						p.ai_tx = -_sgn(pred) * 2.2
					else:
						p.ai_tx = -1.4 if p.idx == 0 else 1.4
	var dx: float = p.ai_tx - p.x
	out.x = 0.0 if absf(dx) < 0.12 else clampf(dx * 2.5, -1.0, 1.0)
	if p.ai_mode == "place" and p.carry != null:
		var steady_enough: bool = absf(p.ai_pred) < 0.3
		if absf(dx) < 0.2 and (steady_enough or p.carry_t > 5.0):
			if not p.prev_act:
				out.y = 1.0
	elif p.ai_mode == "prop":
		out.y = 1.0 if absf(dx) < 0.7 else 0.0
	return out

# =========================== sim: step ===========================
func _sim_step(dt: float, in1: Vector2, in2: Vector2) -> void:
	sim_time += dt
	if banner_t > 0.0:
		banner_t -= dt
	var st: Dictionary = stages[stage]
	if phase == "clear" or phase == "lost":
		phase_t += dt
		if phase == "clear" and phase_t >= clear_time:
			if stage + 1 >= stages.size():
				phase = "won"
				phase_t = 0.0
				_ev("won", float(score), 0.0, 0.0)
			else:
				_start_stage(stage + 1, false)
				st = stages[stage]
		elif phase == "lost" and phase_t >= lost_time:
			score = stage_score0
			_start_stage(stage, true)
			st = stages[stage]
			_ev("retry", float(stage), 0.0, 0.0)
	elif phase == "won":
		phase_t += dt
	else:
		stage_time += dt
	var live: bool = phase == "play"

	for pd in pads:
		var pad: Pad = pd
		if pad.crit != null and pad.crit.state != "pad":
			pad.crit = null
		if live and pad.crit == null:
			pad.cd -= dt
			if pad.cd <= 0.0 and queue_left > 0:
				_spawn_critter(pad)
				pad.cd = pad_delay

	_step_wind(dt)

	var prop_torque: float = 0.0
	for i in range(2):
		var p: Pl = players[i]
		var inp: Vector2 = in1 if i == 0 else in2
		if i == 1 and ai_on:
			inp = _ai_control(p, dt)
		var act: bool = inp.y > 0.5
		var tvx: float = inp.x * carrier_speed if (live or phase == "won") else 0.0
		p.vx += (tvx - p.vx) * minf(1.0, carrier_accel * dt)
		if wind_now != 0.0:
			p.vx += wind_now * wind_push * dt
		p.x = clampf(p.x + p.vx * dt, -arena_half, arena_half)
		if absf(inp.x) > 0.2:
			p.face = _sgn(inp.x)
		if p.toss_t > 0.0:
			p.toss_t -= dt
		if p.hop_t > 0.0:
			p.hop_t -= dt
		var pressed: bool = act and not p.prev_act
		p.prev_act = act
		p.propping = false
		if p.carry != null:
			p.carry_t += dt
		else:
			p.carry_t = 0.0
		if not live:
			continue
		if p.carry == null:
			for pd2 in pads:
				var pad2: Pad = pd2
				if pad2.crit != null and pad2.crit.state == "pad" and absf(p.x - pad2.x) < 1.2:
					var c: Crit = pad2.crit
					c.state = "carried"
					c.own = i
					p.carry = c
					pad2.crit = null
					pad2.cd = pad_delay
					c.sqv = 5.0
					_ev("pickup", float(i), p.x, float(c.ctype))
					break
		if pressed and p.carry != null:
			_do_toss(p)
		elif act and p.carry == null:
			var cs: float = cos(th)
			var sn: float = sin(th)
			var y_u: float = pivot_y + bottom_v * cs + p.x * sn
			if absf(p.x) <= plank_half and y_u <= reach_y + 0.05:
				p.propping = true
				prop_torque += prop_force * clampf(p.x, -plank_half + 0.3, plank_half - 0.3) * cs

	for cc in crit:
		var c2: Crit = cc
		if c2.state == "carried":
			var pc: Pl = players[c2.own]
			c2.x = pc.x
			c2.y = 1.8 + sin(sim_time * 6.0 + float(c2.id)) * 0.05
			c2.z = pc.z
		elif c2.state == "pad":
			var pa: Pad = pads[0]
			c2.x = pa.x if pa.crit == c2 else (pads[1] as Pad).x
			c2.y = 0.35
			c2.z = 0.0
		c2.sqv += (-c2.sq * 140.0 - c2.sqv * 11.0) * dt
		c2.sq += c2.sqv * dt

	_load_sums(th)
	k_eff = spring_k - gravity * ls_smv
	var cdamp: float = 2.0 * damping_ratio * sqrt(maxf(k_eff, spring_k * 0.25) * ls_i)
	var wind_t_torque: float = -wind_torque * wind_now * (ls_shv + 1.2)
	var brz: float = breeze * sin(sim_time * 0.9) + breeze * 0.6 * sin(sim_time * 2.3 + 1.0)
	var live2: bool = phase == "play" or phase == "clear" or phase == "won"
	var torque: float = ls_tg + wind_t_torque + prop_torque + (brz if live2 else 0.0) - spring_k * th - cdamp * om
	al = torque / ls_i
	om += al * dt
	th += om * dt
	if th > max_tilt:
		if om > 1.0:
			_ev("thud", 1.0, om, 0.0)
		th = max_tilt
		om = -om * 0.35
	if th < -max_tilt:
		if om < -1.0:
			_ev("thud", -1.0, om, 0.0)
		th = -max_tilt
		om = -om * 0.35
	tallest = ls_tall
	standing = ls_n

	for s in range(nslot):
		var col: Col = cols[s]
		var n: int = col.items.size()
		if n == 0:
			col.lean = 0.0
			col.lean_v = 0.0
			continue
		var w2: float = lean_k / (0.55 + 0.45 * float(n))
		var drive: float = -lean_drive * al * 0.12 - wind_now * 0.35 * (float(n) * 0.18)
		col.lean_v += (-w2 * col.lean - lean_damp * col.lean_v + drive * 6.0) * dt
		col.lean = clampf(col.lean + col.lean_v * dt, -0.9, 0.9)
		if live and absf(col.lean) > lean_limit:
			_shed_critter(s, _sgn(col.lean), 1.0)

	for cc3 in crit:
		var c3: Crit = cc3
		if c3.state == "flying":
			c3.t += dt
			var s2: float = clampf(c3.t / c3.dur, 0.0, 1.0)
			var u2: float = _slot_x(c3.slot)
			var wp2: Vector2 = _plank_world(th, u2, c3.tv)
			c3.x = c3.sx + (wp2.x - c3.sx) * s2
			c3.y = c3.sy + (wp2.y - c3.sy) * s2 + 4.0 * toss_arc * s2 * (1.0 - s2)
			c3.rot = th * s2
			if s2 >= 1.0:
				_land_critter(c3)
		elif c3.state == "falling":
			c3.life += dt
			c3.vy -= 16.0 * dt
			c3.x += c3.vx * dt
			c3.y += c3.vy * dt
			c3.rot += c3.spin * dt
			if c3.y < 0.0 and c3.vy < 0.0:
				c3.y = 0.0
				c3.vy = -c3.vy * 0.35
				c3.vx *= 0.6
				c3.spin *= 0.5
			if c3.life > 1.6:
				c3.state = "gone"
				c3.removed = true

	if live:
		if absf(th) > slide_angle:
			shed_t += dt
			if shed_t >= shed_interval:
				shed_t = 0.0
				var down: float = -1.0 if th > 0.0 else 1.0
				var bs: int = -1
				var bu: float = 0.0
				for s3 in range(nslot):
					if (col_at(s3)).items.size() == 0:
						continue
					var uu: float = _slot_x(s3) * down
					if bs < 0 or uu > bu:
						bs = s3
						bu = uu
				if bs >= 0:
					_shed_critter(bs, down, 0.0)
		else:
			shed_t = maxf(0.0, shed_t - dt * 2.0)
		var goal_met: bool = standing >= int(st["count"]) and tallest >= int(st["height"])
		if goal_met and absf(th) < steady_angle and absf(om) < steady_omega and wind_state != "blow":
			steady_t += dt
		else:
			steady_t = maxf(0.0, steady_t - dt * 1.5)
		if steady_t >= steady_hold:
			var bonus: int = 500 * (stage + 1) + maxi(0, int(roundf((90.0 - stage_time) * 10.0))) + (max_drops - drops) * 150
			score += bonus
			phase = "clear"
			phase_t = 0.0
			_ev("clear", float(stage), float(bonus), 0.0)
		elif drops >= max_drops:
			phase = "lost"
			phase_t = 0.0
			_ev("lost", 0.0, 0.0, 0.0)
		elif queue_left <= 0 and _count_in_transit() == 0 and not goal_met:
			phase = "lost"
			phase_t = 0.0
			_ev("lost", 1.0, 0.0, 0.0)

# =========================== GLB / visuals ===========================
func _find_meshes(n: Node, out: Array) -> void:
	if n is MeshInstance3D:
		out.append(n)
	for ch in n.get_children():
		_find_meshes(ch, out)

func _find_anim_player(n: Node) -> AnimationPlayer:
	if n is AnimationPlayer:
		return n as AnimationPlayer
	for ch in n.get_children():
		var r: AnimationPlayer = _find_anim_player(ch)
		if r != null:
			return r
	return null

func _aabb_rec(n: Node, xf: Transform3D, box: Array) -> void:
	var cur: Transform3D = xf
	if n is Node3D:
		cur = xf * (n as Node3D).transform
	if n is MeshInstance3D:
		var mi: MeshInstance3D = n as MeshInstance3D
		if mi.mesh != null:
			var a: AABB = cur * mi.get_aabb()
			if box[0] == null:
				box[0] = a
			else:
				box[0] = (box[0] as AABB).merge(a)
	for ch in n.get_children():
		_aabb_rec(ch, cur, box)

func _strip_physics(n: Node) -> void:
	# imported rig colliders must not interfere with the carriers; keep the nodes (and their shapes) but disable layers
	if n is CollisionObject3D:
		(n as CollisionObject3D).collision_layer = 0
		(n as CollisionObject3D).collision_mask = 0
	for ch in n.get_children():
		_strip_physics(ch)

func _load_glb(id: String) -> Node3D:
	if glb_cache.has(id):
		var cached: Variant = glb_cache[id]
		if cached == null:
			return null
		return (cached as Node3D).duplicate() as Node3D
	var path: String = "res://assets/%s.glb" % id
	glb_cache[id] = null
	if not FileAccess.file_exists(path):
		return null
	var doc: GLTFDocument = GLTFDocument.new()
	var state: GLTFState = GLTFState.new()
	var err: int = doc.append_from_file(ProjectSettings.globalize_path(path), state)
	if err != OK:
		var bytes: PackedByteArray = FileAccess.get_file_as_bytes(path)
		if bytes.size() == 0:
			return null
		state = GLTFState.new()
		err = doc.append_from_buffer(bytes, "", state)
		if err != OK:
			return null
	var scene: Node = doc.generate_scene(state)
	if scene == null or not (scene is Node3D):
		return null
	_strip_physics(scene)
	glb_cache[id] = scene
	return (scene as Node3D).duplicate() as Node3D

func _std_mat(col: Color, rough: float = 0.8) -> StandardMaterial3D:
	var m: StandardMaterial3D = StandardMaterial3D.new()
	m.albedo_color = col
	m.roughness = rough
	m.metallic_specular = 0.2
	return m

func _mesh_node(mesh: Mesh, col: Color, pos: Vector3) -> MeshInstance3D:
	var mi: MeshInstance3D = MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = _std_mat(col)
	mi.position = pos
	mi.set_meta("allow_float", true)
	mi.set_meta("allow_buried", true)
	return mi

func _fallback_critter(tdef: Dictionary) -> Node3D:
	var h: float = _pf(tdef, "h", 1.0)
	var c: Color = Color(String(tdef.get("color", "#94a3b8")))
	var a: Color = Color(String(tdef.get("accent", "#e2e8f0")))
	var root: Node3D = Node3D.new()
	var body: SphereMesh = SphereMesh.new()
	body.radius = 1.0
	body.height = 2.0
	var bm: MeshInstance3D = _mesh_node(body, c, Vector3(0, h * 0.42, 0))
	bm.scale = Vector3(h * 0.42, h * 0.42, h * 0.36)
	root.add_child(bm)
	var belly: MeshInstance3D = _mesh_node(body, a, Vector3(0, h * 0.4, h * 0.2))
	belly.scale = Vector3(h * 0.26, h * 0.3, h * 0.2)
	root.add_child(belly)
	for sx in [-1.0, 1.0]:
		var ear: MeshInstance3D = _mesh_node(body, c, Vector3(sx * h * 0.3, h * 0.88, 0))
		ear.scale = Vector3(h * 0.16, h * 0.16, h * 0.1)
		root.add_child(ear)
		var eye: MeshInstance3D = _mesh_node(body, Color("#0f172a"), Vector3(sx * h * 0.14, h * 0.58, h * 0.32))
		eye.scale = Vector3(h * 0.07, h * 0.08, h * 0.05)
		root.add_child(eye)
	var nose: MeshInstance3D = _mesh_node(body, Color("#fb7185"), Vector3(0, h * 0.5, h * 0.34))
	nose.scale = Vector3(h * 0.06, h * 0.045, h * 0.05)
	root.add_child(nose)
	return root

func _fallback_hero(col: Color, tall: float) -> Node3D:
	var root: Node3D = Node3D.new()
	var cap: CapsuleMesh = CapsuleMesh.new()
	cap.radius = 0.34
	cap.height = tall * 0.8
	root.add_child(_mesh_node(cap, col, Vector3(0, tall * 0.4, 0)))
	var head: SphereMesh = SphereMesh.new()
	head.radius = 0.32
	head.height = 0.64
	root.add_child(_mesh_node(head, Color("#fde4c8"), Vector3(0, tall * 0.84, 0)))
	var hat: CylinderMesh = CylinderMesh.new()
	hat.top_radius = 0.42
	hat.bottom_radius = 0.42
	hat.height = 0.1
	root.add_child(_mesh_node(hat, Color("#92400e"), Vector3(0, tall * 0.93, 0)))
	var eye: SphereMesh = SphereMesh.new()
	eye.radius = 0.05
	eye.height = 0.1
	root.add_child(_mesh_node(eye, Color("#0f172a"), Vector3(-0.12, tall * 0.86, 0.28)))
	root.add_child(_mesh_node(eye, Color("#0f172a"), Vector3(0.12, tall * 0.86, 0.28)))
	return root

func _make_vis(id: String, target_h: float, fb: Node3D) -> Vis:
	var v: Vis = Vis.new()
	v.id = id
	v.target_h = target_h
	v.holder = Node3D.new()
	v.inner = Node3D.new()
	v.holder.add_child(v.inner)
	v.fb = fb
	v.inner.add_child(fb)
	var g: Node3D = _load_glb(id)
	if g != null:
		var box: Array = [null]
		_aabb_rec(g, Transform3D.IDENTITY, box)
		if box[0] != null:
			var bb: AABB = box[0]
			var k: float = 1.0
			if bb.size.y > 0.0001:
				k = target_h / bb.size.y
			var wrap: Node3D = Node3D.new()
			g.scale = Vector3(k, k, k)
			g.position = Vector3(-(bb.position.x + bb.size.x * 0.5) * k, -bb.position.y * k, -(bb.position.z + bb.size.z * 0.5) * k)
			wrap.add_child(g)
			_mark_visuals_grounding(wrap)
			wrap.set_meta("allow_float", true)
			wrap.set_meta("allow_buried", true)
			wrap.set_meta("wishsmith_entity", true)
			v.inner.remove_child(fb)
			fb.queue_free()
			v.fb = null
			v.inner.add_child(wrap)
			v.glb = true
			v.ap = _find_anim_player(g)
			if v.ap != null:
				for nm in v.ap.get_animation_list():
					var a: Animation = v.ap.get_animation(nm)
					if a != null and String(nm).to_lower().find("activate") < 0:
						a.loop_mode = Animation.LOOP_LINEAR
		else:
			g.queue_free()
	return v

func _anim_for(v: Vis, name: String) -> String:
	if v.ap == null:
		return ""
	var want: Array = [name]
	if name == "run":
		want = ["run", "walk"]
	elif name == "wave":
		want = ["wave", "idle"]
	for w in want:
		for nm in v.ap.get_animation_list():
			var ln: String = String(nm).to_lower()
			if ln == String(w) or ln.find(String(w)) >= 0:
				return String(nm)
	for nm2 in v.ap.get_animation_list():
		if String(nm2).to_lower().find("idle") >= 0:
			return String(nm2)
	return ""

func _play(v: Vis, name: String) -> void:
	if v.cur == name:
		return
	v.cur = name
	if v.ap == null:
		return
	var real: String = _anim_for(v, name)
	if real == "":
		return
	if v.ap.current_animation != real:
		v.ap.play(real, 0.15)

# =========================== scene building ===========================
func _build_env() -> void:
	var env: Environment = Environment.new()
	env.background_mode = Environment.BG_SKY
	var sky: Sky = Sky.new()
	var psm: ProceduralSkyMaterial = ProceduralSkyMaterial.new()
	psm.sky_top_color = Color("#5ba7e8")
	psm.sky_horizon_color = theme_sky.lerp(Color("#fef3c7"), 0.5)
	psm.ground_horizon_color = Color("#cfeaff")
	psm.ground_bottom_color = theme_ground.darkened(0.3)
	sky.sky_material = psm
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color("#e4efff")
	env.ambient_light_energy = 0.38
	env.reflected_light_source = Environment.REFLECTION_SOURCE_DISABLED
	env.tonemap_mode = Environment.TONE_MAPPER_LINEAR
	env.glow_enabled = true
	env.glow_intensity = 0.25
	env.glow_hdr_threshold = 1.2
	var we: WorldEnvironment = WorldEnvironment.new()
	we.environment = env
	add_child(we)
	var sun: DirectionalLight3D = DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-52, -28, 0)
	sun.light_energy = 0.72
	sun.shadow_enabled = true
	sun.directional_shadow_max_distance = 40.0
	add_child(sun)
	cam = Camera3D.new()
	cam.position = Vector3(0.0, 4.3, 15.2)
	cam.fov = 40.0
	cam.current = true
	add_child(cam)
	cam.look_at(Vector3(0.0, 3.7, 0.0), Vector3.UP)

func _add_shape(body: CollisionObject3D, shape: Shape3D, pos: Vector3 = Vector3.ZERO) -> CollisionShape3D:
	var cs: CollisionShape3D = CollisionShape3D.new()
	cs.shape = shape
	cs.position = pos
	body.add_child(cs)
	return cs

func _checker_texture() -> ImageTexture:
	var img: Image = Image.create(8, 8, false, Image.FORMAT_RGB8)
	var a: Color = theme_ground.darkened(0.08)
	var b: Color = theme_ground.lightened(0.08)
	for y in range(8):
		for x in range(8):
			img.set_pixel(x, y, a if (x + y) % 2 == 0 else b)
	return ImageTexture.create_from_image(img)

func _build_world() -> void:
	var floor_body: StaticBody3D = StaticBody3D.new()
	floor_body.name = "Floor"
	floor_body.position = Vector3(0, -0.25, -6)
	var fm: MeshInstance3D = MeshInstance3D.new()
	var bm: BoxMesh = BoxMesh.new()
	bm.size = Vector3(60.0, 0.5, 36.0)
	var fmat: StandardMaterial3D = StandardMaterial3D.new()
	fmat.albedo_texture = _checker_texture()
	fmat.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	fmat.uv1_scale = Vector3(7.5, 4.5, 1.0)
	fmat.roughness = 1.0
	fmat.metallic_specular = 0.0
	bm.material = fmat
	fm.mesh = bm
	floor_body.add_child(fm)
	var fshape: BoxShape3D = BoxShape3D.new()
	fshape.size = Vector3(60.0, 0.5, 36.0)
	_add_shape(floor_body, fshape)
	add_child(floor_body)
	# trees
	var tree_data: Array = [[-11.0, -7.0, 1.3], [-8.5, -10.0, 1.0], [-5.0, -12.0, 1.2], [-1.5, -13.0, 1.5], [3.0, -12.0, 1.1], [7.0, -10.0, 1.3], [10.5, -7.0, 1.2], [13.0, -12.0, 1.4]]
	for td in tree_data:
		var t: Array = td
		var k: float = float(t[2])
		var trunk: CylinderMesh = CylinderMesh.new()
		trunk.top_radius = 0.18 * k
		trunk.bottom_radius = 0.26 * k
		trunk.height = 1.6 * k
		add_child(_mesh_node(trunk, Color("#7c4a21"), Vector3(float(t[0]), 0.8 * k, float(t[1]))))
		var cone: CylinderMesh = CylinderMesh.new()
		cone.top_radius = 0.0
		cone.bottom_radius = 1.2 * k
		cone.height = 2.6 * k
		add_child(_mesh_node(cone, Color("#2f9e5b"), Vector3(float(t[0]), 2.6 * k, float(t[1]))))
		var cone2: CylinderMesh = CylinderMesh.new()
		cone2.top_radius = 0.0
		cone2.bottom_radius = 0.9 * k
		cone2.height = 1.8 * k
		add_child(_mesh_node(cone2, Color("#3fb96b"), Vector3(float(t[0]), 3.7 * k, float(t[1]))))
	# hills
	for hd in [[-12.0, -22.0, 7.0], [0.0, -26.0, 9.0], [13.0, -23.0, 8.0]]:
		var hh: Array = hd
		var sm: SphereMesh = SphereMesh.new()
		sm.radius = 1.0
		sm.height = 2.0
		var hill: MeshInstance3D = _mesh_node(sm, Color("#7bc67e"), Vector3(float(hh[0]), -1.2, float(hh[1])))
		hill.scale = Vector3(float(hh[2]) * 1.6, float(hh[2]) * 0.7, float(hh[2]))
		add_child(hill)
	# fence
	var post: BoxMesh = BoxMesh.new()
	post.size = Vector3(0.14, 0.7, 0.14)
	for i in range(-8, 9):
		add_child(_mesh_node(post, Color("#fff7ed"), Vector3(float(i) * 1.8, 0.35, -5.2)))
	var rail: BoxMesh = BoxMesh.new()
	rail.size = Vector3(30.0, 0.1, 0.08)
	add_child(_mesh_node(rail, Color("#fff7ed"), Vector3(0, 0.5, -5.2)))
	# clouds
	var cl: SphereMesh = SphereMesh.new()
	cl.radius = 1.0
	cl.height = 2.0
	for i in range(5):
		var c: Node3D = Node3D.new()
		for j in range(4):
			var puff: MeshInstance3D = _mesh_node(cl, Color("#ffffff"), Vector3(float(j) * 1.1 - 1.6, float(j % 2) * 0.35, 0))
			puff.scale = Vector3(1.1 + float(j % 2) * 0.3, 0.75, 0.8)
			c.add_child(puff)
		c.position = Vector3(-20.0 + float(i) * 9.0, 9.5 + float(i % 3) * 1.6, -16.0 - float(i % 2) * 4.0)
		add_child(c)
		clouds.append(c)

func _build_rig() -> void:
	var post_m: CylinderMesh = CylinderMesh.new()
	post_m.top_radius = 0.34
	post_m.bottom_radius = 0.5
	post_m.height = pivot_y
	add_child(_mesh_node(post_m, Color("#b45309"), Vector3(0, pivot_y * 0.5, 0)))
	var ball: SphereMesh = SphereMesh.new()
	ball.radius = 0.34
	ball.height = 0.68
	add_child(_mesh_node(ball, Color("#f1f5f9"), Vector3(0, pivot_y, 0)))
	# spring base prop
	var fb: Node3D = Node3D.new()
	var coil: CylinderMesh = CylinderMesh.new()
	coil.top_radius = 0.9
	coil.bottom_radius = 1.0
	coil.height = 0.25
	fb.add_child(_mesh_node(coil, Color("#ef4444"), Vector3(0, 0.12, 0)))
	spring_vis = _make_vis("anim_plat_spring_bounce", 1.1, fb)
	spring_vis.holder.scale = Vector3(1.5, 1.0, 1.5)
	add_child(spring_vis.holder)
	_play(spring_vis, "idle")
	# plank (StaticBody3D with shape, rotated by sim)
	plank_body = StaticBody3D.new()
	plank_body.name = "Plank"
	plank_body.collision_layer = 2
	plank_body.collision_mask = 0
	plank_body.position = Vector3(0, pivot_y, 0)
	add_child(plank_body)
	var thick: float = surface_v - bottom_v
	var pshape: BoxShape3D = BoxShape3D.new()
	pshape.size = Vector3(plank_half * 2.0 + 0.5, thick, 1.7)
	_add_shape(plank_body, pshape, Vector3(0, (surface_v + bottom_v) * 0.5, 0))
	var pm: BoxMesh = BoxMesh.new()
	pm.size = Vector3(plank_half * 2.0 + 0.5, thick, 1.7)
	plank_body.add_child(_mesh_node(pm, Color("#d9a066"), Vector3(0, (surface_v + bottom_v) * 0.5, 0)))
	var cap: BoxMesh = BoxMesh.new()
	cap.size = Vector3(0.3, 0.5, 1.8)
	plank_body.add_child(_mesh_node(cap, Color("#ef4444"), Vector3(-plank_half - 0.2, 0.3, 0)))
	plank_body.add_child(_mesh_node(cap, Color("#3b82f6"), Vector3(plank_half + 0.2, 0.3, 0)))
	var dot: CylinderMesh = CylinderMesh.new()
	dot.top_radius = 0.3
	dot.bottom_radius = 0.3
	dot.height = 0.02
	for s in range(nslot):
		var d: MeshInstance3D = _mesh_node(dot, Color("#fde68a") if s == slot_max else Color("#f5deb3"), Vector3(_slot_x(s), surface_v + 0.015, 0))
		plank_body.add_child(d)
	var lamp: MeshInstance3D = MeshInstance3D.new()
	var ls: SphereMesh = SphereMesh.new()
	ls.radius = 0.22
	ls.height = 0.44
	lamp.mesh = ls
	lamp_mat = StandardMaterial3D.new()
	lamp_mat.albedo_color = Color("#22c55e")
	lamp_mat.emission_enabled = true
	lamp_mat.emission = Color("#22c55e")
	lamp.material_override = lamp_mat
	lamp.position = Vector3(0, 0.62, 0.9)
	plank_body.add_child(lamp)
	# pads
	for i in range(2):
		var pn: Node3D = Node3D.new()
		var disc: CylinderMesh = CylinderMesh.new()
		disc.top_radius = 0.85
		disc.bottom_radius = 0.95
		disc.height = 0.3
		pn.add_child(_mesh_node(disc, Color("#cbd5e1"), Vector3(0, 0.15, 0)))
		var top: CylinderMesh = CylinderMesh.new()
		top.top_radius = 0.6
		top.bottom_radius = 0.6
		top.height = 0.06
		pn.add_child(_mesh_node(top, Color("#38bdf8") if i == 0 else Color("#fb923c"), Vector3(0, 0.32, 0)))
		pn.position = Vector3(-pad_x if i == 0 else pad_x, 0, 0)
		add_child(pn)
		pad_nodes.append(pn)
	# steady bar
	var bb: BoxMesh = BoxMesh.new()
	bb.size = Vector3(4.2, 0.32, 0.1)
	bar_bg = _mesh_node(bb, Color("#1e293b"), Vector3(0, 8.5, 0.5))
	add_child(bar_bg)
	var fbm: BoxMesh = BoxMesh.new()
	fbm.size = Vector3(4.0, 0.2, 0.12)
	bar_fill = _mesh_node(fbm, Color("#4ade80"), Vector3(0, 8.5, 0.55))
	(bar_fill.material_override as StandardMaterial3D).shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	add_child(bar_fill)
	bar_bg.visible = false
	bar_fill.visible = false

func _build_players() -> void:
	var hero_ids: Array = ["anim_hero_gardener", "anim_hero_adventurer"]
	var cols_p: Array = [Color("#38bdf8"), Color("#fb923c")]
	for i in range(2):
		var p: Pl = Pl.new()
		p.idx = i
		p.x = -2.5 if i == 0 else 2.5
		p.z = 0.9 if i == 0 else -0.9
		var body: CharacterBody3D = CharacterBody3D.new()
		body.name = "Player%d" % (i + 1)
		body.collision_layer = 4
		body.collision_mask = 1
		var cap: CapsuleShape3D = CapsuleShape3D.new()
		cap.radius = 0.35
		cap.height = 1.8
		_add_shape(body, cap)
		body.position = Vector3(p.x, 0.92, p.z)
		add_child(body)
		p.body = body
		var v: Vis = _make_vis(String(hero_ids[i]), 1.9, _fallback_hero(cols_p[i], 1.9))
		v.holder.position = Vector3(0, -0.9, 0)
		body.add_child(v.holder)
		p.vis = v
		var tag: MeshInstance3D = MeshInstance3D.new()
		var tm: TorusMesh = TorusMesh.new()
		tm.inner_radius = 0.5
		tm.outer_radius = 0.66
		tag.mesh = tm
		var tmat: StandardMaterial3D = _std_mat(cols_p[i])
		tmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		tag.material_override = tmat
		tag.scale = Vector3(1.0, 0.05, 1.0)
		tag.position = Vector3(p.x, 0.04, p.z)
		add_child(tag)
		p.tag = tag
		# target marker (child of plank body)
		var mk: Node3D = Node3D.new()
		var cone: CylinderMesh = CylinderMesh.new()
		cone.top_radius = 0.28
		cone.bottom_radius = 0.0
		cone.height = 0.5
		var cm: MeshInstance3D = _mesh_node(cone, cols_p[i], Vector3.ZERO)
		var cmat: StandardMaterial3D = cm.material_override as StandardMaterial3D
		cmat.emission_enabled = true
		cmat.emission = cols_p[i]
		cmat.emission_energy_multiplier = 0.8
		cm.rotation = Vector3(PI, 0, 0)
		mk.add_child(cm)
		mk.position = Vector3(0, 1.0, 0.25 if i == 0 else -0.25)
		mk.visible = false
		plank_body.add_child(mk)
		p.marker = mk
		players.append(p)

func _build_hud() -> void:
	var layer: CanvasLayer = CanvasLayer.new()
	add_child(layer)
	hud_tl = _mk_label(layer, Vector2(16, 12), Vector2(380, 62), 18, HORIZONTAL_ALIGNMENT_LEFT)
	hud_sub = _mk_label(layer, Vector2(410, 12), Vector2(460, 62), 16, HORIZONTAL_ALIGNMENT_LEFT)
	hud_score = _mk_label(layer, Vector2(964, 12), Vector2(300, 62), 18, HORIZONTAL_ALIGNMENT_RIGHT)
	hud_hint = _mk_label(layer, Vector2(120, 676), Vector2(1040, 34), 14, HORIZONTAL_ALIGNMENT_CENTER)
	banner_label = _mk_label(layer, Vector2(240, 150), Vector2(800, 90), 64, HORIZONTAL_ALIGNMENT_CENTER)
	banner_sub_label = _mk_label(layer, Vector2(240, 245), Vector2(800, 50), 30, HORIZONTAL_ALIGNMENT_CENTER)
	banner_label.add_theme_color_override("font_color", Color("#fde047"))
	banner_label.add_theme_color_override("font_outline_color", Color("#1e293b"))
	banner_label.add_theme_constant_override("outline_size", 12)
	banner_sub_label.add_theme_constant_override("outline_size", 8)
	banner_sub_label.add_theme_color_override("font_outline_color", Color("#1e293b"))
	banner_label.visible = false
	banner_sub_label.visible = false

func _mk_label(parent: Node, pos: Vector2, size: Vector2, fsize: int, align: int) -> Label:
	var l: Label = Label.new()
	l.position = pos
	l.size = size
	l.add_theme_font_size_override("font_size", fsize)
	l.add_theme_color_override("font_color", Color("#fef9c3"))
	l.add_theme_color_override("font_outline_color", Color("#0f172a"))
	l.add_theme_constant_override("outline_size", 5)
	l.horizontal_alignment = align as HorizontalAlignment
	parent.add_child(l)
	return l

func _mk_label3d(text: String, fsize: int) -> Label3D:
	var l: Label3D = Label3D.new()
	l.text = text
	l.font_size = fsize
	l.pixel_size = 0.012
	l.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	l.no_depth_test = true
	l.outline_size = 14
	l.outline_modulate = Color("#1e293b")
	l.visible = false
	add_child(l)
	return l

func _build_fx() -> void:
	for i in range(8):
		pop_pool.append(_mk_label3d("", 56))
	gust_label = _mk_label3d("GUST >>>", 90)
	var sphere: SphereMesh = SphereMesh.new()
	sphere.radius = 0.09
	sphere.height = 0.18
	var pmat: StandardMaterial3D = StandardMaterial3D.new()
	pmat.vertex_color_use_as_albedo = true
	pmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	sphere.material = pmat
	for i in range(8):
		var cp: CPUParticles3D = CPUParticles3D.new()
		cp.mesh = sphere
		cp.emitting = false
		cp.one_shot = true
		cp.amount = 16
		cp.lifetime = 0.6
		cp.explosiveness = 1.0
		cp.direction = Vector3(0, 1, 0)
		cp.spread = 80.0
		cp.initial_velocity_min = 1.5
		cp.initial_velocity_max = 4.0
		cp.gravity = Vector3(0, -8, 0)
		add_child(cp)
		bursts.append(cp)
	confetti_node = CPUParticles3D.new()
	confetti_node.mesh = sphere
	confetti_node.emitting = false
	confetti_node.one_shot = true
	confetti_node.amount = 160
	confetti_node.lifetime = 3.0
	confetti_node.explosiveness = 0.3
	confetti_node.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX
	confetti_node.emission_box_extents = Vector3(9, 0.5, 1.5)
	confetti_node.direction = Vector3(0, -1, 0)
	confetti_node.spread = 25.0
	confetti_node.initial_velocity_min = 1.0
	confetti_node.initial_velocity_max = 4.0
	confetti_node.gravity = Vector3(0, -2.5, 0)
	var grad: Gradient = Gradient.new()
	grad.colors = PackedColorArray([Color("#f472b6"), Color("#facc15"), Color("#38bdf8"), Color("#4ade80"), Color("#fb923c")])
	grad.offsets = PackedFloat32Array([0.0, 0.25, 0.5, 0.75, 1.0])
	confetti_node.color_initial_ramp = grad
	confetti_node.position = Vector3(0, 10.5, 0)
	add_child(confetti_node)
	var smesh: BoxMesh = BoxMesh.new()
	smesh.size = Vector3(1.6, 0.04, 0.04)
	var smat: StandardMaterial3D = StandardMaterial3D.new()
	smat.albedo_color = Color(1, 1, 1, 0.6)
	smat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	smat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	for i in range(14):
		var sm: MeshInstance3D = MeshInstance3D.new()
		sm.mesh = smesh
		sm.material_override = smat
		sm.position = Vector3(-12.0 + float(i) * 1.8, 1.0 + fmod(float(i) * 1.37, 7.0), -1.0 + fmod(float(i) * 0.73, 3.0))
		sm.visible = false
		add_child(sm)
		streaks.append(sm)

# =========================== juice helpers ===========================
func _burst(pos: Vector3, col: Color, amount: int, speed: float) -> void:
	var cp: CPUParticles3D = bursts[burst_idx]
	burst_idx = (burst_idx + 1) % bursts.size()
	cp.position = pos
	cp.color = col
	cp.amount = amount
	cp.initial_velocity_min = speed * 0.5
	cp.initial_velocity_max = speed
	cp.restart()
	cp.emitting = true

func _popup(text: String, pos: Vector3, col: Color) -> void:
	var l: Label3D = pop_pool[pop_idx]
	pop_idx = (pop_idx + 1) % pop_pool.size()
	l.text = text
	l.modulate = col
	l.position = pos
	l.set_meta("life", 1.3)
	l.visible = true

func _show_banner(t: String, sub: String, dur: float) -> void:
	banner_text = t
	banner_sub_text = sub
	banner_t = dur

func _bark(clip: String) -> void:
	var now: int = Time.get_ticks_msec()
	if bark_last.has(clip) and now - int(bark_last[clip]) < 2600:
		return
	bark_last[clip] = now
	var p: String = "res://voices/godot_vorbis/" + clip + ".ogg"
	if not FileAccess.file_exists(p):
		return
	var stream: AudioStreamOggVorbis = AudioStreamOggVorbis.load_from_file(ProjectSettings.globalize_path(p))
	if stream == null:
		return
	if bark_player == null:
		bark_player = AudioStreamPlayer.new()
		add_child(bark_player)
	bark_player.stream = stream
	bark_player.play()

func _sfx(kind: String) -> void:
	if sfx:
		sfx.play_sfx(kind)

func _handle_events() -> void:
	for e in events:
		var ed: Dictionary = e
		var t: String = String(ed["t"])
		var a: float = float(ed["a"])
		var b: float = float(ed["b"])
		var c: int = int(ed["c"])
		if t == "stage":
			_show_banner("STAGE %d/%d" % [int(a) + 1, stages.size()], String((stages[int(a)] as Dictionary)["name"]), 2.6)
			if int(a) == stages.size() - 1:
				_bark("race_final_lap")
		elif t == "spawn":
			_burst(Vector3(a, 0.6, 0.2), Color("#fef08a"), 8, 2.4)
		elif t == "pickup":
			_sfx("coin")
			_burst(Vector3((players[int(a)] as Pl).x, 1.8, 0.3), Color("#fde047"), 8, 2.4)
		elif t == "toss":
			_sfx("jump")
		elif t == "reject":
			_sfx("bump")
			_popup("TOO TALL!", Vector3((players[int(a)] as Pl).x, 3.6, 1.2), Color("#fca5a5"))
		elif t == "land":
			var si: int = int(a)
			var col: Col = cols[si]
			var top: Crit = null
			if col.items.size() > 0:
				top = col.items[col.items.size() - 1]
			var tv: float = top.v if top != null else 0.5
			var wp: Vector2 = _plank_world(th, _slot_x(si), surface_v + 0.3)
			_sfx("stomp")
			_burst(Vector3(wp.x, wp.y + tv * 0.9, 0.3), Color("#fff7ed"), 12, 3.0)
			_burst(Vector3(wp.x, wp.y + tv, 0.4), theme_accent, 8, 3.4)
			shake = maxf(shake, 0.05 + 0.012 * float(col.items.size()))
			_popup("+%d" % int(b), Vector3(wp.x, wp.y + tv + 1.3, 1.2), Color("#86efac") if (c & 1) != 0 else Color("#fde047"))
			if (c & 2) != 0:
				_popup("BALANCED!", Vector3(wp.x, wp.y + tv + 2.0, 1.2), Color("#67e8f9"))
			if combo >= 2:
				_popup("COMBO x%d" % combo, Vector3(wp.x, wp.y + tv + 2.7, 1.2), Color("#f9a8d4"))
				_sfx("coin")
			if combo == 3:
				_bark("golf_nice_putt")
			if combo == 6:
				_bark("guide_celebrate")
			spring_bump = 0.35
		elif t == "drop":
			_sfx("bump")
			shake = maxf(shake, 0.22)
			_burst(Vector3(a, maxf(0.5, b), 0.3), Color("#fecaca"), 14, 3.5)
			_popup("OOPS!", Vector3(a, maxf(1.8, b + 1.0), 1.2), Color("#fca5a5"))
		elif t == "gustWarn":
			_sfx("putt")
		elif t == "gust":
			_sfx("putt")
			shake = maxf(shake, 0.1)
		elif t == "thud":
			_sfx("stomp")
			shake = maxf(shake, 0.18)
		elif t == "clear":
			_sfx("victory")
			confetti_node.restart()
			confetti_node.emitting = true
			_bark("guide_celebrate")
			_show_banner("STAGE CLEAR!", "+%d bonus" % int(b), 3.2)
			shake = 0.15
		elif t == "lost":
			_sfx("bank")
			_bark("race_bump")
			_show_banner("OUT OF CRITTERS" if int(b) == 0 and int(a) == 1 else "TOTEM TOPPLED!", "Retrying the stage...", 3.0)
		elif t == "won":
			_sfx("victory")
			confetti_node.amount = 260
			confetti_node.restart()
			confetti_node.emitting = true
			_bark("guide_party_win")
			_show_banner("TOTEM MASTERS!", "Final score %d - press R to play again" % int(a), 8.0)
		elif t == "reset":
			_show_banner("FRESH START", "", 1.5)
	events.clear()

# =========================== input ===========================
func _key(code: int) -> bool:
	return Input.is_physical_key_pressed(code as Key)

func _key_edge(code: int) -> bool:
	var now: bool = _key(code)
	var was: bool = bool(prev_keys.get(code, false))
	prev_keys[code] = now
	return now and not was

func _read_inputs() -> Array:
	var mx1: float = 0.0
	var mx2: float = 0.0
	if _key(KEY_D):
		mx1 += 1.0
	if _key(KEY_A):
		mx1 -= 1.0
	if _key(KEY_RIGHT):
		mx2 += 1.0
	if _key(KEY_LEFT):
		mx2 -= 1.0
	var a1: bool = _key(KEY_SPACE) or _key(KEY_W)
	var a2: bool = _key(KEY_ENTER) or _key(KEY_KP_ENTER) or _key(KEY_UP)
	if InputMap.has_action("move_left") and InputMap.has_action("move_right"):
		var ax: float = Input.get_axis("move_left", "move_right")
		if absf(ax) > 0.2 and mx1 == 0.0 and not (_key(KEY_LEFT) or _key(KEY_RIGHT)):
			mx1 = ax
	if InputMap.has_action("jump") and Input.is_action_pressed("jump") and not (_key(KEY_ENTER) or _key(KEY_KP_ENTER)):
		a1 = true
	if InputMap.has_action("move_forward") and Input.is_action_pressed("move_forward") and not _key(KEY_W) and not _key(KEY_UP):
		mx1 = 1.0
	var pads_c: Array = Input.get_connected_joypads()
	for k in range(mini(2, pads_c.size())):
		var jid: int = int(pads_c[k])
		var ax2: float = Input.get_joy_axis(jid, JOY_AXIS_LEFT_X)
		if absf(ax2) < 0.25:
			ax2 = 0.0
		if Input.is_joy_button_pressed(jid, JOY_BUTTON_DPAD_LEFT):
			ax2 = -1.0
		if Input.is_joy_button_pressed(jid, JOY_BUTTON_DPAD_RIGHT):
			ax2 = 1.0
		var ba: bool = Input.is_joy_button_pressed(jid, JOY_BUTTON_A)
		if k == 0:
			if ax2 != 0.0:
				mx1 = ax2
			a1 = a1 or ba
		else:
			if ax2 != 0.0 or ba:
				_p2_human_seen()
			if ax2 != 0.0:
				mx2 = ax2
			a2 = a2 or ba
	if _key(KEY_LEFT) or _key(KEY_RIGHT) or _key(KEY_UP) or _key(KEY_ENTER) or _key(KEY_KP_ENTER):
		_p2_human_seen()
	return [Vector2(mx1, 1.0 if a1 else 0.0), Vector2(mx2, 1.0 if a2 else 0.0)]

func _p2_human_seen() -> void:
	if not human_p2:
		human_p2 = true
		if not ai_toggled_off:
			ai_on = false
			_bark("guide_coop_join")

# =========================== frame update ===========================
func _physics_process(delta: float) -> void:
	var d: float = minf(delta, 0.05)
	if _key_edge(KEY_R):
		_reset_all()
		_bark("guide_party_start")
	if _key_edge(KEY_H):
		ai_on = not ai_on
		ai_toggled_off = not ai_on
		human_p2 = not ai_on
	var inputs: Array = _read_inputs()
	sim_acc += d
	var n: int = 0
	while sim_acc >= STEP and n < 8:
		_sim_step(STEP, inputs[0], inputs[1])
		sim_acc -= STEP
		n += 1
	vis_time += d
	_handle_events()
	_update_visuals(d)
	_update_hud()
	_debug_print(d)

func _debug_print(d: float) -> void:
	if OS.get_environment("WISHSMITH_DEBUG") == "":
		return
	debug_acc += d
	if debug_acc >= 2.0:
		debug_acc = 0.0
		print("[sab] t=%.1f stage=%d phase=%s score=%d standing=%d tallest=%d drops=%d th=%.3f p1x=%.2f p2x=%.2f ai=%s glb=%s/%s anim=%s" % [sim_time, stage + 1, phase, score, standing, tallest, drops, th, (players[0] as Pl).x, (players[1] as Pl).x, str(ai_on), str((players[0] as Pl).vis.glb), str((players[1] as Pl).vis.glb), (players[0] as Pl).vis.ap.current_animation if (players[0] as Pl).vis.ap != null else "none"])

func _crit_vis(c: Crit) -> Vis:
	var tdef: Dictionary = types[c.ctype]
	var v: Vis = _make_vis(String(tdef.get("id", "")), _pf(tdef, "h", 1.0), _fallback_critter(tdef))
	add_child(v.holder)
	return v

func _update_visuals(dt: float) -> void:
	# players
	for i in range(2):
		var p: Pl = players[i]
		var moving: bool = absf(p.vx) > 0.6
		var v: Vis = p.vis
		var want: float = (PI * 0.5 if p.vx > 0.0 else -PI * 0.5) if moving else (0.35 if i == 0 else -0.35)
		var dr: float = atan2(sin(want - v.inner.rotation.y), cos(want - v.inner.rotation.y))
		v.inner.rotation.y += dr * minf(1.0, dt * 12.0)
		var body: CharacterBody3D = p.body
		var target_vx: float = (p.x - body.position.x) / maxf(dt, 0.0001)
		body.velocity = Vector3(target_vx, body.velocity.y - 20.0 * dt, 0.0)
		body.move_and_slide()
		if absf(body.position.x - p.x) > 0.3:
			body.position.x = p.x
		if body.is_on_floor():
			body.velocity.y = 0.0
		body.position.z = p.z
		var hop: float = 0.0
		if p.hop_t > 0.0:
			hop = sin((1.0 - p.hop_t / 0.25) * PI) * 0.35
		var bob: float = absf(sin(vis_time * 11.0 + float(i))) * 0.07 if moving else sin(vis_time * 2.2 + float(i)) * 0.03
		v.inner.position.y = hop + (0.0 if v.glb else bob)
		var anim: String = "idle"
		if p.propping or p.hop_t > 0.0:
			anim = "jump"
		elif moving:
			anim = "run" if absf(p.vx) > 3.2 else "walk"
		_play(v, anim)
		if p.propping and randf() < 0.12:
			var yu: float = pivot_y + bottom_v * cos(th) + p.x * sin(th)
			_burst(Vector3(p.x, yu - 0.1, 0.3), Color("#fde68a"), 6, 1.6)
		p.tag.position = Vector3(p.x, 0.04, p.z)
		p.tag.visible = phase != "won"
		var mk: Node3D = p.marker
		if p.carry != null and phase == "play":
			var si: int = _slot_of(p.x)
			var full: bool = _col_count(si) >= max_column
			mk.visible = true
			mk.position = Vector3(_slot_x(si), surface_v + _col_reserved(si) + 0.75 + sin(vis_time * 6.0 + float(i)) * 0.1, 0.25 if i == 0 else -0.25)
			((mk.get_child(0) as MeshInstance3D).material_override as StandardMaterial3D).albedo_color = Color("#ef4444") if full else (Color("#38bdf8") if i == 0 else Color("#fb923c"))
		else:
			mk.visible = false

	# critters
	for cc in crit:
		var c: Crit = cc
		if c.vis == null and not c.removed:
			c.vis = _crit_vis(c)
		if c.vis == null:
			continue
		if c.removed:
			c.vis.holder.queue_free()
			c.vis = null
			continue
		var h: Node3D = c.vis.holder
		var sc: float = 1.0
		var anim2: String = "idle"
		var sqv: float = 1.0 + c.sq * 0.6
		if c.state == "pad":
			h.position = Vector3(c.x, 0.35, 0)
			sc = 0.9
			anim2 = "wave"
			h.rotation = Vector3(0, sin(vis_time * 2.0 + float(c.id)) * 0.4, 0)
		elif c.state == "carried":
			h.position = Vector3(c.x, c.y, c.z)
			sc = 0.8
			h.rotation = Vector3(0, 0.3, sin(vis_time * 7.0 + float(c.id)) * 0.06)
			anim2 = "wave"
		elif c.state == "flying":
			var s: float = clampf(c.t / c.dur, 0.0, 1.0)
			h.position = Vector3(c.x, c.y, 0)
			h.rotation = Vector3(0, 0, th * s + (-1.0 if c.own == 0 else 1.0) * PI * 2.0 * s)
			anim2 = "jump"
		elif c.state == "stacked":
			var col: Col = cols[c.slot]
			var u: float = _slot_x(c.slot) + col.lean * (c.v - surface_v)
			var wp: Vector2 = _plank_world(th, u, c.v)
			h.position = Vector3(wp.x, wp.y, 0)
			h.rotation = Vector3(0, 0, th + col.lean * 0.9)
			anim2 = "wave" if (absf(th) > 0.16 or wind_now != 0.0 or absf(col.lean) > 0.18) else "idle"
		elif c.state == "falling":
			h.position = Vector3(c.x, c.y, 0)
			h.rotation = Vector3(0, 0, c.rot)
			anim2 = "wave"
		h.scale = Vector3(sc / sqrt(sqv), sc * sqv, sc / sqrt(sqv))
		_play(c.vis, anim2)
	var keep: Array = []
	for cc2 in crit:
		var c2: Crit = cc2
		if not c2.removed:
			keep.append(c2)
	crit = keep

	# spring base
	if spring_bump > 0.0:
		spring_bump -= dt
	var sb: float = maxf(0.0, spring_bump)
	spring_vis.holder.scale = Vector3(1.5 * (1.0 + sb * 0.3), 1.0 - sb * 0.7, 1.5 * (1.0 + sb * 0.3))

	# plank
	plank_body.rotation = Vector3(0, 0, th)
	var tl: float = absf(th) / slide_angle
	var lc: Color = Color("#22c55e") if tl < 0.35 else (Color("#facc15") if tl < 0.75 else Color("#ef4444"))
	lamp_mat.albedo_color = lc
	lamp_mat.emission = lc

	var st: Dictionary = stages[stage]
	var goal_met: bool = standing >= int(st["count"]) and tallest >= int(st["height"]) and phase == "play"
	bar_bg.visible = goal_met
	bar_fill.visible = goal_met
	if goal_met:
		var f: float = clampf(steady_t / steady_hold, 0.001, 1.0)
		bar_fill.scale = Vector3(f, 1, 1)
		bar_fill.position.x = -2.0 + 2.0 * f

	# gust
	if wind_state == "warn" or wind_state == "blow":
		gust_label.visible = true
		gust_label.text = "GUST >>>" if wind_dir > 0.0 else "<<< GUST"
		gust_label.position = Vector3(-6.3 if wind_dir > 0.0 else 6.3, 7.2, 0.8)
		gust_label.modulate = Color("#fde047") if wind_state == "warn" else Color("#e0f2fe")
		var vis_on: bool = true
		if wind_state == "warn":
			vis_on = sin(vis_time * 14.0) > 0.0
		gust_label.visible = vis_on
		for i in range(streaks.size()):
			var sm: MeshInstance3D = streaks[i]
			sm.visible = true
			var spd: float = (22.0 if wind_state == "blow" else 6.0) * (0.7 + float(i % 5) * 0.18)
			sm.position.x += wind_dir * spd * dt
			if sm.position.x > 13.0:
				sm.position.x -= 26.0
			if sm.position.x < -13.0:
				sm.position.x += 26.0
	else:
		gust_label.visible = false
		for sm2 in streaks:
			(sm2 as MeshInstance3D).visible = false

	for pl in pop_pool:
		var l: Label3D = pl
		if l.visible:
			var life: float = float(l.get_meta("life", 0.0)) - dt
			l.set_meta("life", life)
			l.position.y += dt * 1.1
			var cm: Color = l.modulate
			cm.a = clampf(life / 0.5, 0.0, 1.0)
			l.modulate = cm
			if life <= 0.0:
				l.visible = false

	# banner
	if banner_t > 0.0 and banner_text != "":
		banner_label.visible = true
		banner_label.text = banner_text
		banner_sub_label.visible = banner_sub_text != ""
		banner_sub_label.text = banner_sub_text
	else:
		banner_label.visible = false
		banner_sub_label.visible = false

	for cl in clouds:
		var cn: Node3D = cl
		cn.position.x += 0.3 * dt
		if cn.position.x > 30.0:
			cn.position.x = -30.0

	# camera feel
	shake = maxf(0.0, shake - dt * 0.9)
	var ax: float = ((players[0] as Pl).x + (players[1] as Pl).x) * 0.5 * 0.06
	cam.position.x = lerpf(cam.position.x, ax, minf(1.0, dt * 3.0))
	cam.h_offset = (randf() - 0.5) * shake
	cam.v_offset = (randf() - 0.5) * shake

func _update_hud() -> void:
	var st: Dictionary = stages[stage]
	hud_tl.text = "%s\nStage %d/%d - %s" % [GAME_TITLE, stage + 1, stages.size(), String(st["name"])]
	hud_score.text = "Score %d\nCombo x%d (best %d)" % [score, combo, best_combo]
	var l2: String = "Critters left: %d" % (queue_left + (1 if (pads[0] as Pad).crit != null else 0) + (1 if (pads[1] as Pad).crit != null else 0))
	if phase == "won":
		l2 = "You win! Press R to play again"
	elif phase == "lost":
		l2 = "Toppled - retrying the stage"
	elif phase == "clear":
		l2 = "Stage clear!"
	elif wind_state == "warn":
		l2 = "GUST incoming %s - brace!" % ("from the left" if wind_dir > 0.0 else "from the right")
	elif wind_state == "blow":
		l2 = "GUST! Hold steady!"
	elif steady_t > 0.05:
		l2 = "Hold steady %d%%" % int(steady_t / steady_hold * 100.0)
	hud_sub.text = "Standing %d/%d - Tallest %d/%d - Drops %d/%d\n%s" % [standing, int(st["count"]), tallest, int(st["height"]), drops, max_drops, l2]
	hud_hint.text = "P1 A/D + Space | P2 Arrows + Enter: toss critter / hold to prop low side | H: AI partner %s | R: reset" % ("ON" if ai_on else "OFF")
`;

const DEFAULT_ASSETS = [
  'anim_koala_cute', 'anim_penguin_waddle', 'anim_rain_frog', 'anim_red_panda',
  'anim_hero_gardener', 'anim_hero_adventurer', 'anim_plat_spring_bounce'
];

function safeStr(v, d) {
  return typeof v === 'string' && v.length ? v : d;
}

function jsJson(o) {
  // JSON safe to embed in JS source or an HTML script block
  return JSON.stringify(o).replace(/</g, '\\u003c');
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function gdQuote(s) {
  return "'" + String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n') + "'";
}

export function buildPassport(recipe) {
  const r = recipe || {};
  return {
    schema: 'wishsmith.passport_hook/1',
    game_id: safeStr(r.id, 'stack_and_balance'),
    genre: safeStr(r.genre, 'stack_and_balance'),
    mode: 'dual_loop_realtime',
    ws_port_default: 47812,
    telemetry_hz: 2,
    reflex_hz: 60,
    allowed_actions: ['move_vector', 'primary_action', 'p2_action', 'reset', 'p1_toss_or_prop', 'p2_toss_or_prop', 'toggle_ai_helper'],
    rollback_supported: false
  };
}

export function buildWeb(recipe) {
  const r = recipe || {};
  const id = safeStr(r.id, 'stack_and_balance');
  const genre = safeStr(r.genre, 'stack_and_balance');
  const title = safeStr(r.title, 'Critter Totem Wobble');
  const theme = Object.assign({ sky: '#7dd3fc', ground: '#4ade80', accent: '#facc15' }, r.theme || {});
  const assets = Array.isArray(r.pantry_assets) && r.pantry_assets.length ? r.pantry_assets.slice() : DEFAULT_ASSETS.slice();
  const params = r.params && typeof r.params === 'object' ? r.params : {};

  const html = [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<meta name="wishsmith-kid-safe" content="true">',
    '<title>' + esc(title) + '</title>',
    '<style>',
    '* { box-sizing: border-box; margin: 0; padding: 0; }',
    'html, body { width: 100%; height: 100%; overflow: hidden; background: #0b1220; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; color: #f8fafc; }',
    '#stage { position: absolute; left: 50%; top: 50%; width: 1280px; height: 720px; transform: translate(-50%, -50%); overflow: hidden; background: #0b1220; }',
    '#game-canvas { position: absolute; left: 0; top: 0; width: 1280px; height: 720px; display: block; }',
    '[data-hud] { position: absolute; background: rgba(15, 23, 42, 0.86); border-radius: 12px; white-space: nowrap; pointer-events: none; }',
    '#hud-tl { left: 16px; top: 12px; width: 380px; height: 62px; padding: 8px 14px; border: 2px solid rgba(56, 189, 248, 0.75); }',
    '#sub-box { left: 410px; top: 12px; width: 460px; height: 62px; padding: 8px 14px; border: 2px solid rgba(74, 222, 128, 0.7); }',
    '#score-box { left: 964px; top: 12px; width: 300px; height: 62px; padding: 8px 14px; border: 2px solid rgba(251, 191, 36, 0.85); text-align: right; }',
    '#hint-box { left: 180px; top: 668px; width: 904px; height: 40px; padding: 9px 14px; border-radius: 10px; font-size: 13px; line-height: 22px; text-align: center; color: #e2e8f0; }',
    '[data-hud] .t { font-size: 18px; line-height: 24px; font-weight: 800; color: #fef08a; }',
    '[data-hud] .s { font-size: 13px; line-height: 18px; color: #bae6fd; }',
    '</style>',
    '</head>',
    '<body>',
    '<div id="stage">',
    '<canvas id="game-canvas" width="1280" height="720"></canvas>',
    '<div id="hud-tl" data-hud="true"><div class="t">Critter Totem Wobble</div><div class="s">Stage 1/4</div></div>',
    '<div id="sub-box" data-hud="true"><div class="t">Standing 0/4</div><div class="s">Get ready!</div></div>',
    '<div id="score-box" data-hud="true"><div class="t">Score 0</div><div class="s">Combo x0</div></div>',
    '<div id="hint-box" data-hud="true">P1 A/D + Space | P2 Arrows + Enter | H: AI partner | R: reset</div>',
    '</div>',
    '<script>',
    '(function () {',
    '  var s = Math.min(1, window.innerWidth / 1280, window.innerHeight / 720);',
    '  if (s < 1) document.getElementById("stage").style.transform = "translate(-50%, -50%) scale(" + s + ")";',
    '  window.__WISHSMITH_PASSPORT__ = {',
    '    schema: "wishsmith.passport_runtime/1", game_id: ' + jsJson(id) + ', genre: ' + jsJson(genre) + ',',
    '    getState: function () { return { score: 0, time: 0, booting: true, ai_helper: true, p1: { x: 0, y: 0, z: 0 }, p2: { x: 0, y: 0, z: 0 } }; },',
    '    sendKey: function (code, holdMs) {',
    '      try {',
    '        window.dispatchEvent(new KeyboardEvent("keydown", { code: code, key: code, bubbles: true }));',
    '        setTimeout(function () { window.dispatchEvent(new KeyboardEvent("keyup", { code: code, key: code, bubbles: true })); }, holdMs > 0 ? holdMs : 90);',
    '      } catch (e) {}',
    '    }',
    '  };',
    '})();',
    '</script>',
    '<script type="module" src="./game.js"></script>',
    '</body>',
    '</html>'
  ].join('\n');

  const head = [
    '// MIT License - Wishsmith',
    "import * as THREE from './toybox_juice/vendor/three.module.js';",
    "import { GLTFLoader } from './toybox_juice/vendor/GLTFLoader.js';",
    "import * as SkeletonUtils from './toybox_juice/vendor/SkeletonUtils.js';",
    '',
    'const GAME_ID = ' + jsJson(id) + ';',
    'const GAME_GENRE = ' + jsJson(genre) + ';',
    'const RECIPE_THEME = ' + jsJson(theme) + ';',
    'const RECIPE_ASSETS = ' + jsJson(assets) + ';',
    'const RECIPE_PARAMS = ' + jsJson(params) + ';',
    ''
  ].join('\n');

  const js = head + '\n' + SIM_SRC + '\n' + RENDER_SRC;
  return { html, js };
}

export function buildGodot(recipe) {
  const r = recipe || {};
  const params = r.params && typeof r.params === 'object' ? r.params : {};
  const theme = Object.assign({ sky: '#7dd3fc', ground: '#4ade80', accent: '#facc15' }, r.theme || {});
  const title = safeStr(r.title, 'Critter Totem Wobble').replace(/["\\\n]/g, ' ');
  const mainGd = GD_SRC
    .split('@@PARAMS_JSON@@').join(gdQuote(JSON.stringify(params)))
    .split('@@THEME_JSON@@').join(gdQuote(JSON.stringify(theme)))
    .split('@@TITLE@@').join(title);
  return { mainGd };
}
