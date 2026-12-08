// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// MIT License - Wishsmith
// Polaris Magnet Vault - generated web game (Three.js). Deterministic 1/120 s magnet sim + juicy 3D view.
import * as THREE from './toybox_juice/vendor/three.module.js';
import { GLTFLoader } from './toybox_juice/vendor/GLTFLoader.js';
import * as SkeletonUtils from './toybox_juice/vendor/SkeletonUtils.js';

const RECIPE = {"id":"magnet_heist_duo","title":"Polaris Magnet Vault","genre":"magnet_heist_duo","theme":{"sky":"#312e81","ground":"#475569","accent":"#fbbf24"},"params":{"gravity":28,"moveSpeed":7,"accelGround":70,"accelAir":30,"friction":60,"airDrag":2,"overDrag":0.5,"jumpVel":11.6,"jumpCut":70,"fallMax":30,"coyote":0.1,"jumpBuffer":0.12,"playerW":0.8,"playerH":1.7,"crateSize":0.9,"crateMass":1.6,"keyMass":0.6,"crateFriction":14,"lives":3,"comboMax":8,"comboTime":3,"fallPenalty":4,"flingMin":3,"flingDist":4,"scoreFling":250,"scoreUnlock":300,"scoreVault":400,"scoreChest":1000,"scoreCoin":100,"scoreTimeBonus":4,"coinR":1,"keyReachX":1.8,"vaultRange":5.5,"vaultCharge":1,"clearDelay":3,"magnet":{"k":620,"soft":1.2,"cap":26,"range":11,"groundK":0.12,"damp":3,"dampRange":5,"vmax":18,"p1":{"body":0.9,"crate":1,"key":1.3},"p2":{"body":1,"crate":0.3,"key":0.2}},"stages":[{"name":"Lodestone Lobby","time":120,"width":66,"spawn":[[2,0],[0.5,0]],"plats":[[-6,-4,22,4],[21,-4,16,4],[37,-4,26,6.6],[63,-4,3,16],[-8,-4,2,16],[42,5.6,3,0.5]],"doors":[[52,2.6,0.8,6,"key"],[58,2.6,0.9,6,"vault"]],"crates":[[28,0]],"keys":[[43.5,6.1,0]],"saws":[[46,3.2,49.5,3.2,3.6,0,0.6]],"coins":[[5,1.2],[8,1.2],[11,1.2],[18.5,3.4],[24,1.2],[31,1.2],[34,1.2],[39.5,4],[41.5,4],[46,5.2],[49,4.2],[55,4],[60,4]],"chest":[61.2,2.6],"cps":[[22.5,0],[38.5,2.6]],"ai1":[{"if":[["d1",">",0.5]],"do":{"go":61.2}},{"if":[["d0",">",0.5]],"do":{"go":56,"mode":"pull"}},{"if":[["ax",">",38.2],["kx0",">",44],["ky0","\u003c",4.6]],"do":{"go":50.4,"mode":"pull"}},{"if":[["ax",">",38.2],["kt0","\u003c",0.5],["kx0","\u003c",37.8],["ky0","\u003c",3.5]],"do":{"go":38.3,"mode":"pull"}},{"if":[["ax",">",38.2],["py","\u003c",1.5]],"do":{"go":38.8,"mode":"pull"}},{"if":[["ax",">",38.2]],"do":{"go":44.8,"mode":"pull"}},{"if":[["ay","\u003c",1],["ax",">",30],["px",">",38.2]],"do":{"go":38.2,"jump":true}},{"if":[["cx0","\u003c",35.4],["ax",">","cx0"]],"do":{"goF":"cx0","off":-1,"hop":false,"mode":"pull"}},{"if":[["cx0","\u003c",35.4],["ax",">",17]],"do":{"go":38,"hop":false,"mode":"pull"}},{"do":{"go":40,"jumpAt":15.8,"jr":0.3,"mode":"pull"}}],"ai2":[{"if":[["d1",">",0.5]],"do":{"go":61.2}},{"if":[["d0",">",0.5]],"do":{"go":56.2,"mode":"pull"}},{"if":[["ax",">",38.2],["px",">",38.2]],"do":{"follow":-4.5,"mode":"pull"}},{"if":[["ax",">",38.2]],"do":{"go":39.2,"mode":"pull"}},{"if":[["px",">",38.2],["ay","\u003c",1.5]],"do":{"go":38,"mode":"pull"}},{"do":{"follow":-2,"mode":"push"}}]},{"name":"Chasm Crossing","time":140,"width":76,"spawn":[[2,0],[0.5,0]],"plats":[[-6,-4,22,4],[27,-4,19,4],[46.8,-4,5.2,4],[58,-4,18,4],[76,-4,3,16],[-8,-4,2,16],[33,5,3,0.5]],"doors":[[46.4,0,0.8,6,"key"],[67,0,0.9,6,"vault"]],"crates":[[29,0],[44,0]],"keys":[[34.5,5.5,0]],"saws":[[30.5,0.6,35,0.6,3,0,0.6],[38,0.6,43,0.6,3.4,0.5,0.6]],"coins":[[5,1.2],[9,1.2],[13,1.2],[18,3.6],[21.5,4.4],[25,3.6],[29,1.2],[37,1.2],[41,1.2],[44,1.2],[49,1.2],[53,3.8],[57,4.4],[60,3.6],[64,1.2],[70,1.2]],"chest":[72.5,0],"cps":[[28,0],[47.6,0]],"ai1":[{"if":[["d1",">",0.5]],"do":{"go":72.5}},{"if":[["ax",">",57.5]],"do":{"go":58.8,"mode":"pull"}},{"if":[["d0",">",0.5],["ax",">",46.8],["px","\u003c",48.5]],"do":{"go":50.4,"mode":"pull"}},{"if":[["d0",">",0.5]],"do":{"go":59,"jumpAt":51.4,"jr":0.3,"mode":"pull"}},{"if":[["ax",">",27],["kt0","\u003c",0.5],["kx0",">",36.8],["ky0","\u003c",3]],"do":{"go":45.2,"mode":"pull"}},{"if":[["ax",">",27],["kt0","\u003c",0.5]],"do":{"go":38.5,"mode":"pull"}},{"do":{"go":40,"jumpAt":15.6,"jr":0.3,"mode":"pull"}}],"ai2":[{"if":[["d1",">",0.5]],"do":{"go":72.5}},{"if":[["d0",">",0.5],["ax",">",57.5]],"do":{"go":63,"mode":"pull"}},{"if":[["d0",">",0.5],["px",">",57.5]],"do":{"go":64,"jumpAt":51.4,"jr":0.3,"mode":"push"}},{"if":[["d0",">",0.5]],"do":{"follow":-2,"mode":"push"}},{"if":[["ax",">",27],["px",">",27]],"do":{"follow":-3.5,"mode":"push"}},{"if":[["ax","\u003c",16.5],["px",">",28]],"do":{"go":40,"jumpAt":15.6,"jr":0.3,"mode":"push"}},{"do":{"follow":-2,"mode":"push"}}]},{"name":"Saw Gallery Heist","time":160,"width":80,"spawn":[[2,0],[0.5,0]],"plats":[[-6,-4,16,4],[21,-4,11,4],[32,-4,4,6],[38,-4,4,8],[44,-4,6,10],[57,-4,19,10],[76,-4,3,22],[-8,-4,2,16],[45,9.6,3,0.5]],"doors":[[62,6,0.8,6,"key"],[68,6,0.9,6,"vault"]],"crates":[[24,0],[40,4]],"keys":[[46.5,10.1,0]],"saws":[[26,0.6,30.5,0.6,2.8,0,0.6],[32.7,2.6,35.3,2.6,2.2,0.2,0.6],[38.7,4.6,41.3,4.6,2.6,0.5,0.6],[59,6.6,61,6.6,2.4,0.3,0.6]],"coins":[[4,1.2],[8,1.2],[15.5,4.2],[24,3.2],[29,1.2],[34,3.4],[40,5.4],[46,7.4],[47.5,8.2],[53.5,9.6],[59,7.8],[64,7.2],[70,7.2],[73,7.2]],"chest":[72.5,6],"cps":[[22,0],[33,2],[45,6],[58,6]],"ai1":[{"if":[["d1",">",0.5]],"do":{"go":72.5}},{"if":[["ax",">",57.5],["d0","\u003c",0.5]],"do":{"go":58.8,"mode":"pull"}},{"if":[["ax",">",57.5]],"do":{"go":64.5,"mode":"pull"}},{"if":[["ax",">",44],["kt0","\u003c",0.5],["kx0","\u003c",48.2]],"do":{"go":49.2,"mode":"pull"}},{"if":[["ax",">",44],["px","\u003c",46]],"do":{"go":49,"mode":"pull"}},{"if":[["ax",">",44]],"do":{"go":59,"jumpAt":49.5,"jr":0.3,"mode":"pull"}},{"if":[["ax",">",20]],"do":{"go":49,"edge":true,"mode":"pull"}},{"do":{"go":30,"jumpAt":9.5,"jr":0.3,"mode":"pull"}}],"ai2":[{"if":[["d1",">",0.5]],"do":{"go":72.5}},{"if":[["ax",">",57.5],["d0",">",0.5]],"do":{"go":64.5,"mode":"pull"}},{"if":[["ax",">",57.5]],"do":{"follow":-4,"mode":"push"}},{"if":[["px",">",57.5],["ax",">",44]],"do":{"go":59,"jumpAt":49.5,"jr":0.3,"mode":"push"}},{"if":[["ax",">",44]],"do":{"follow":-2,"mode":"push"}},{"if":[["px",">",32],["ax",">",20]],"do":{"go":49,"edge":true,"mode":"push"}},{"if":[["ax","\u003c",10.5],["px",">",21]],"do":{"go":30,"jumpAt":9.5,"jr":0.3,"mode":"push"}},{"do":{"follow":-2,"mode":"push"}}]}]}};
const PR = RECIPE.params;
const THEME = RECIPE.theme || {};

// ---- SIM: deterministic 2D magnet-physics core (fixed step 1/120) ----
const DT = 1 / 120;
const M = PR.magnet;
let S = null;
const EV = [];
const MA = { f: 0, ux: 0, uy: 0, d: 0 };
function ev(type, a, b, c) { if (EV.length < 96) EV.push({ t: type, a: a, b: b, c: c }); }
function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
function approach(v, t, d) { return v < t ? Math.min(t, v + d) : Math.max(t, v - d); }
function mkBody(x, y, w, h, m) { return { x: x, y: y, w: w, h: h, m: m, vx: 0, vy: 0, ground: false, wall: false, ox: x, oy: y }; }
function ovl(a, r) {
  return a.x + a.w * 0.5 > r.x && a.x - a.w * 0.5 < r.x + r.w && a.y + a.h > r.y && a.y < r.y + r.h;
}
function ovb(a, b) {
  return Math.abs(a.x - b.x) < (a.w + b.w) * 0.5 && a.y + a.h > b.y && a.y < b.y + b.h;
}
function mkPlayer(i, x, y) {
  const p = mkBody(x, y, PR.playerW, PR.playerH, 1);
  p.i = i; p.mode = 1; p.stun = 0; p.inv = 0; p.coyote = 0; p.jumpBuf = 0; p.jumpHeld = false;
  p.face = 1; p.assist = 0; p.takeX = x; p.wasGround = true; p.aiJ = false; p.aiCool = 0; p.tog = false;
  p.squash = 0; p.run = 0; p.air = 0;
  return p;
}
function rebuildSolids() {
  S.solids = S.plats.slice();
  for (let i = 0; i < S.doors.length; i++) if (!S.doors[i].open) S.solids.push(S.doors[i]);
}
function newGame() {
  S = { stage: 0, score: 0, combo: 1, comboT: 0, lives: PR.lives, phase: 'play', phaseT: 0, time: 0, total: 0,
    flings: 0, unlocks: 0, coinsGot: 0, stageClears: 0, links: [] };
  loadStage(0);
}
function loadStage(si) {
  const st = PR.stages[si];
  S.stage = si; S.st = st; S.phase = 'play'; S.phaseT = 0; S.time = 0; S.timeLeft = st.time; S.cp = -1;
  S.plats = st.plats.map(function (a) { return { x: a[0], y: a[1], w: a[2], h: a[3] }; });
  S.doors = st.doors.map(function (d) { return { x: d[0], y: d[1], w: d[2], h: d[3], kind: d[4], open: false, prog: 0, charge: 0 }; });
  S.crates = st.crates.map(function (c) { return mkBody(c[0], c[1], PR.crateSize, PR.crateSize, PR.crateMass); });
  S.keys = st.keys.map(function (k) { const b = mkBody(k[0], k[1], 0.5, 0.5, PR.keyMass); b.door = k[2]; b.taken = false; return b; });
  S.saws = st.saws.map(function (s) { return { ax: s[0], ay: s[1], bx: s[2], by: s[3], per: s[4], ph: s[5] || 0, r: s[6] || 0.6, x: s[0], y: s[1], ang: 0 }; });
  S.coins = st.coins.map(function (c) { return { x: c[0], y: c[1], taken: false }; });
  S.chest = { x: st.chest[0], y: st.chest[1], open: false };
  S.p = [mkPlayer(0, st.spawn[0][0], st.spawn[0][1]), mkPlayer(1, st.spawn[1][0], st.spawn[1][1])];
  S.links.length = 0;
  rebuildSolids();
  ev('stage', si, 0);
}
function resolveX(b) {
  b.wall = false;
  for (let k = 0; k < S.solids.length; k++) {
    const r = S.solids[k];
    if (!ovl(b, r)) continue;
    if (b.vx > 0 || (b.vx === 0 && b.x < r.x + r.w * 0.5)) b.x = r.x - b.w * 0.5; else b.x = r.x + r.w + b.w * 0.5;
    b.vx = 0; b.wall = true;
  }
}
function resolveY(b) {
  for (let k = 0; k < S.solids.length; k++) {
    const r = S.solids[k];
    if (!ovl(b, r)) continue;
    if (b.vy <= 0) { b.y = r.y + r.h; b.ground = true; } else { b.y = r.y - b.h; }
    b.vy = 0;
  }
}
// magnet acceleration magnitude from source (sx,sy) onto target point; direction toward source in MA.ux/uy
function magAcc(sx, sy, tx, ty, gain) {
  const dx = sx - tx, dy = sy - ty;
  const d2 = dx * dx + dy * dy;
  const d = Math.sqrt(d2);
  if (d > M.range || d < 0.001) { MA.f = 0; return 0; }
  let f = M.k / (d2 + M.soft * M.soft);
  if (f > M.cap) f = M.cap;
  f *= clamp((M.range - d) / (M.range * 0.35), 0, 1) * gain;
  MA.f = f; MA.ux = dx / d; MA.uy = dy / d; MA.d = d;
  return f;
}
function pullOn(t, tcy, si, mode, gain, mass, dt, kind, idx) {
  const src = S.p[si];
  const f = magAcc(src.x, src.y + src.h * 0.55, t.x, tcy, gain);
  if (f <= 0.01) return;
  const a = f / mass * mode * (kind === 'p' ? (t.ground ? M.groundK : 1) * (src.ground ? 1 : M.groundK) : 1);
  t.vx += MA.ux * a * dt;
  t.vy += MA.uy * a * dt;
  if (mode > 0 && MA.d < M.dampRange) {
    const k = Math.exp(-M.damp * (1 - MA.d / M.dampRange) * dt);
    t.vx *= k; t.vy = t.vy * (k * 0.5 + 0.5);
  }
  const sp = Math.sqrt(t.vx * t.vx + t.vy * t.vy);
  if (sp > M.vmax) { t.vx *= M.vmax / sp; t.vy *= M.vmax / sp; }
  if (kind === 'p' && !t.ground) t.assist += f / mass * dt;
  if (S.links.length < 24) S.links.push({ s: si, k: kind, i: idx, f: f / M.cap, mode: mode, x: t.x, y: tcy });
}
function applyMagnets(dt) {
  for (let si = 0; si < 2; si++) {
    const src = S.p[si];
    const g = si === 0 ? M.p1 : M.p2;
    const o = S.p[1 - si];
    pullOn(o, o.y + o.h * 0.5, si, src.mode, g.body, 1, dt, 'p', 1 - si);
    for (let c = 0; c < S.crates.length; c++) { const cr = S.crates[c]; pullOn(cr, cr.y + cr.h * 0.5, si, src.mode, g.crate, cr.m, dt, 'c', c); }
    for (let k = 0; k < S.keys.length; k++) { const ky = S.keys[k]; if (!ky.taken) pullOn(ky, ky.y + ky.h * 0.5, si, src.mode, g.key, ky.m, dt, 'k', k); }
  }
}
function stepPlayer(i, dt, inp) {
  const p = S.p[i];
  p.stun = Math.max(0, p.stun - dt); p.inv = Math.max(0, p.inv - dt);
  const dir = p.stun > 0 ? 0 : inp.dir;
  if (inp.toggle) { p.mode = -p.mode; ev('toggle', i, p.mode); }
  if (dir !== 0) p.face = dir;
  const maxS = PR.moveSpeed;
  if (dir !== 0) {
    if (Math.abs(p.vx) > maxS && dir * p.vx > 0) p.vx *= Math.exp(-PR.overDrag * dt);
    else p.vx = approach(p.vx, dir * maxS, (p.ground ? PR.accelGround : PR.accelAir) * dt);
  } else if (p.stun <= 0) {
    p.vx = approach(p.vx, 0, (p.ground ? PR.friction : PR.airDrag) * dt);
  }
  if (inp.jump && !p.jumpHeld && p.stun <= 0) p.jumpBuf = PR.jumpBuffer;
  p.jumpHeld = inp.jump;
  p.jumpBuf -= dt;
  p.coyote = p.ground ? PR.coyote : p.coyote - dt;
  if (p.jumpBuf > 0 && p.coyote > 0) {
    p.vy = PR.jumpVel; p.ground = false; p.coyote = 0; p.jumpBuf = 0; p.takeX = p.x;
    ev('jump', i, 0);
  }
  if (!inp.jump && p.vy > 3.5) p.vy -= PR.jumpCut * dt;
  p.vy = Math.max(-PR.fallMax, p.vy - PR.gravity * dt);
}
function integratePlayer(i, dt) {
  const p = S.p[i];
  p.x += p.vx * dt;
  resolveX(p);
  for (let c = 0; c < S.crates.length; c++) {
    const cr = S.crates[c];
    if (!ovb(p, cr)) continue;
    const dr = p.vx !== 0 ? (p.vx > 0 ? 1 : -1) : (p.x < cr.x ? 1 : -1);
    if (dr > 0) cr.x = p.x + p.w * 0.5 + cr.w * 0.5; else cr.x = p.x - p.w * 0.5 - cr.w * 0.5;
    cr.vx = p.vx * 0.9;
    resolveX(cr);
    if (ovb(p, cr)) {
      if (dr > 0) p.x = cr.x - cr.w * 0.5 - p.w * 0.5; else p.x = cr.x + cr.w * 0.5 + p.w * 0.5;
      p.vx = 0; p.wall = true;
    }
  }
  const pb = p.y;
  p.y += p.vy * dt;
  p.wasGround = p.ground;
  p.ground = false;
  resolveY(p);
  if (!p.ground) { if (p.wasGround) { p.takeX = p.x; p.air = 0; } p.air += dt; }
  for (let c = 0; c < S.crates.length; c++) {
    const cr = S.crates[c];
    if (!ovb(p, cr)) continue;
    if (p.vy <= 0 && pb >= cr.y + cr.h - 0.3) { p.y = cr.y + cr.h; p.vy = 0; p.ground = true; }
    else if (p.vy > 0) { p.y = cr.y - p.h; p.vy = 0; }
  }
  if (p.ground && !p.wasGround) {
    ev('land', i, 0);
    if (p.assist >= PR.flingMin && p.air >= 0.45 && Math.abs(p.x - p.takeX) >= PR.flingDist) {
      S.flings++; addScore(PR.scoreFling, p.x, p.y + 2.2, 'FLING!'); ev('fling', i, 0);
    }
  }
  if (p.ground) p.assist = 0;
  p.run = Math.abs(p.vx);
}
function stepBody(b, dt) {
  if (b.y < -9) { b.x = b.ox; b.y = b.oy; b.vx = 0; b.vy = 0; ev('respawnObj', b.x, b.y); }
  b.vy = Math.max(-PR.fallMax, b.vy - PR.gravity * dt);
  if (b.ground) b.vx = approach(b.vx, 0, PR.crateFriction * dt); else b.vx *= Math.exp(-0.2 * dt);
  b.x += b.vx * dt; resolveX(b);
  const wasG = b.ground;
  b.y += b.vy * dt; b.ground = false; resolveY(b);
  if (b.ground && !wasG && b.vy === 0 && b.m > 1) ev('thud', b.x, b.y);
}
function stepCrates(dt) {
  for (let c = 0; c < S.crates.length; c++) stepBody(S.crates[c], dt);
  for (let k = 0; k < S.keys.length; k++) if (!S.keys[k].taken) stepBody(S.keys[k], dt);
  for (let a = 0; a < S.crates.length; a++) for (let b = a + 1; b < S.crates.length; b++) {
    const A = S.crates[a], B = S.crates[b];
    if (!ovb(A, B)) continue;
    const ox = (A.w + B.w) * 0.5 - Math.abs(A.x - B.x);
    const oy = Math.min(A.y + A.h, B.y + B.h) - Math.max(A.y, B.y);
    if (oy < ox) {
      const top = A.y > B.y ? A : B, low = A.y > B.y ? B : A;
      top.y = low.y + low.h; if (top.vy < 0) top.vy = 0; top.ground = true;
    } else {
      const s = A.x < B.x ? -1 : 1;
      A.x += s * ox * 0.5; B.x -= s * ox * 0.5;
      const v = (A.vx + B.vx) * 0.5; A.vx = v; B.vx = v;
    }
  }
}
function addScore(n, x, y, label) {
  const v = Math.round(n * S.combo);
  S.score += v;
  ev('pop', label + ' +' + v, x, y);
}
function bumpCombo() { S.combo = Math.min(PR.comboMax, S.combo + 1); S.comboT = PR.comboTime; }
function respawn(p, penalty) {
  const cps = S.st.cps;
  const c = S.cp >= 0 ? cps[S.cp] : S.st.spawn[p.i];
  p.x = c[0] + (p.i === 0 ? -0.5 : 0.5); p.y = c[1] + 0.2; p.vx = 0; p.vy = 0; p.stun = 0.35; p.inv = 1.0; p.assist = 0;
  if (penalty) { S.timeLeft = Math.max(1, S.timeLeft - PR.fallPenalty); S.score = Math.max(0, S.score - 100); S.combo = 1; ev('fall', p.i, 0); }
}
function sawPos(s, t) {
  const u = 0.5 - 0.5 * Math.cos(6.2831853 * (t / s.per + s.ph));
  s.x = s.ax + (s.bx - s.ax) * u; s.y = s.ay + (s.by - s.ay) * u; s.ang = t * 9;
}
function stepWorld(dt) {
  S.time += dt;
  if (S.comboT > 0) { S.comboT -= dt; if (S.comboT <= 0) S.combo = 1; }
  // saws
  for (let s = 0; s < S.saws.length; s++) {
    const sw = S.saws[s]; sawPos(sw, S.time);
    for (let i = 0; i < 2; i++) {
      const p = S.p[i];
      if (p.inv > 0) continue;
      const nx = clamp(sw.x, p.x - p.w * 0.5, p.x + p.w * 0.5), ny = clamp(sw.y, p.y, p.y + p.h);
      const dx = sw.x - nx, dy = sw.y - ny;
      if (dx * dx + dy * dy < sw.r * sw.r) {
        p.stun = 0.45; p.inv = 1.3; p.vx = (p.x < sw.x ? -1 : 1) * 8; p.vy = 7.5; p.ground = false; p.assist = 0;
        S.combo = 1; S.score = Math.max(0, S.score - 50); ev('hurt', i, 0);
      }
    }
  }
  // key doors
  for (let k = 0; k < S.keys.length; k++) {
    const ky = S.keys[k];
    if (ky.taken) continue;
    const d = S.doors[ky.door];
    if (!d || d.open) continue;
    const dx = ky.x - (d.x + d.w * 0.5), dy = (ky.y + 0.25) - (d.y + d.h * 0.5);
    if (Math.abs(dx) < PR.keyReachX && Math.abs(dy) < d.h * 0.5 + 0.5) {
      ky.taken = true; d.open = true; S.unlocks++;
      rebuildSolids(); addScore(PR.scoreUnlock, d.x, d.y + d.h + 0.5, 'UNLOCKED!'); bumpCombo(); ev('unlock', ky.door, 0);
    }
  }
  // vault doors: P2 south magnet in PULL mode pries the bolts
  const p2 = S.p[1];
  for (let di = 0; di < S.doors.length; di++) {
    const d = S.doors[di];
    if (d.kind !== 'vault' || d.open) continue;
    const dx = (d.x + d.w * 0.5) - p2.x, dy = (d.y + d.h * 0.5) - (p2.y + 0.8);
    const near = Math.sqrt(dx * dx + dy * dy) < PR.vaultRange && p2.mode > 0;
    d.charge = near ? Math.min(PR.vaultCharge, d.charge + dt) : Math.max(0, d.charge - dt * 0.7);
    d.near = near;
    if (d.charge >= PR.vaultCharge) {
      d.open = true; rebuildSolids(); S.unlocks++;
      addScore(PR.scoreVault, d.x, d.y + d.h + 0.5, 'VAULT OPEN!'); bumpCombo(); ev('vault', di, 0);
    }
  }
  // chest
  if (!S.chest.open) {
    let vaultsOpen = true;
    for (let di = 0; di < S.doors.length; di++) if (S.doors[di].kind === 'vault' && !S.doors[di].open) vaultsOpen = false;
    if (vaultsOpen) for (let i = 0; i < 2; i++) {
      const p = S.p[i];
      if (Math.abs(p.x - S.chest.x) < 1.5 && Math.abs(p.y - S.chest.y) < 1.5) {
        S.chest.open = true;
        const bonus = Math.round(S.timeLeft * PR.scoreTimeBonus);
        S.score += bonus;
        addScore(PR.scoreChest, S.chest.x, S.chest.y + 2.5, 'LOOT!');
        S.stageClears++; ev('chest', i, bonus);
        S.phase = S.stage >= PR.stages.length - 1 ? 'won' : 'clear'; S.phaseT = 0;
        ev(S.phase, 0, 0);
        break;
      }
    }
  }
  // coins
  for (let c = 0; c < S.coins.length; c++) {
    const co = S.coins[c];
    if (co.taken) continue;
    for (let i = 0; i < 2; i++) {
      const p = S.p[i];
      const dx = co.x - p.x, dy = co.y - (p.y + p.h * 0.5);
      if (dx * dx + dy * dy < PR.coinR * PR.coinR) {
        co.taken = true; S.coinsGot++; bumpCombo(); addScore(PR.scoreCoin, co.x, co.y + 0.6, 'COIN'); ev('coin', c, i); break;
      }
    }
  }
  // checkpoints + falls
  const cps = S.st.cps;
  for (let i = 0; i < 2; i++) {
    const p = S.p[i];
    if (p.ground) for (let k = S.cp + 1; k < cps.length; k++) if (p.x > cps[k][0] && Math.abs(p.y - cps[k][1]) < 1.0) { S.cp = k; ev('cp', k, 0); }
    if (p.y < -9) respawn(p, true);
  }
}
function stepSim(dt, ins) {
  S.links.length = 0;
  S.total += dt;
  if (S.phase === 'clear') {
    S.phaseT += dt;
    if (S.phaseT > PR.clearDelay) loadStage(S.stage + 1);
  } else if (S.phase === 'timeout') {
    S.phaseT += dt;
    if (S.phaseT > 2.0) {
      if (S.lives <= 0) { S.phase = 'lost'; ev('lost', 0, 0); } else loadStage(S.stage);
    }
  } else if (S.phase === 'play') {
    S.timeLeft -= dt;
    if (S.timeLeft <= 0) {
      S.timeLeft = 0; S.lives--; S.phase = 'timeout'; S.phaseT = 0; ev('timeout', S.lives, 0);
    }
  }
  const live = S.phase !== 'lost';
  for (let i = 0; i < 2; i++) stepPlayer(i, dt, live ? ins[i] : { dir: 0, jump: false, toggle: false });
  applyMagnets(dt);
  for (let i = 0; i < 2; i++) integratePlayer(i, dt);
  stepCrates(dt);
  stepWorld(dt);
}
// ---- AI: tiny rule engine driven by the stage's ai1 (demo P1) / ai2 (helper P2) rule lists ----
function fld(name, i) {
  const me = S.p[i], ot = S.p[1 - i];
  switch (name) {
    case 'ax': return me.x; case 'ay': return me.y; case 'ag': return me.ground ? 1 : 0; case 'avx': return me.vx;
    case 'px': return ot.x; case 'py': return ot.y; case 'pg': return ot.ground ? 1 : 0; case 'pvx': return ot.vx;
    case 't': return S.time; case 'c': return S.chest.open ? 1 : 0;
    case 'am': return me.mode;
  }
  const mm = /^([a-z]+)([0-9]+)$/.exec(name);
  if (!mm) return 0;
  const idx = parseInt(mm[2], 10);
  const pre = mm[1];
  if (pre === 'd') return S.doors[idx] && S.doors[idx].open ? 1 : 0;
  if (pre === 'cx') return S.crates[idx] ? S.crates[idx].x : 0;
  if (pre === 'cy') return S.crates[idx] ? S.crates[idx].y : 0;
  if (pre === 'kx') return S.keys[idx] ? S.keys[idx].x : 0;
  if (pre === 'ky') return S.keys[idx] ? S.keys[idx].y : 0;
  if (pre === 'kt') return S.keys[idx] && S.keys[idx].taken ? 1 : 0;
  return 0;
}
function condOK(list, i) {
  if (!list) return true;
  for (let k = 0; k < list.length; k++) {
    const c = list[k];
    const v = fld(c[0], i);
    const rv = typeof c[2] === 'string' ? fld(c[2], i) : c[2];
    if (c[1] === '>') { if (!(v > rv)) return false; } else if (c[1] === '<') { if (!(v < rv)) return false; }
  }
  return true;
}
const AIIN = [{ dir: 0, jump: false, toggle: false }, { dir: 0, jump: false, toggle: false }];
function aiInput(i, dt) {
  const st = S.st, me = S.p[i], ot = S.p[1 - i];
  const rules = i === 1 ? st.ai2 : st.ai1;
  const inp = AIIN[i];
  inp.dir = 0; inp.jump = false; inp.toggle = false;
  me.aiCool -= dt;
  let act = null;
  if (rules) for (let r = 0; r < rules.length; r++) if (condOK(rules[r].if, i)) { act = rules[r].do; break; }
  if (!act) act = i === 1 ? { follow: -2.0 } : { go: me.x };
  let tx = me.x;
  if (act.go !== undefined) tx = act.go; else if (act.goF !== undefined) tx = fld(act.goF, i) + (act.off || 0); else if (act.follow !== undefined) tx = ot.x + act.follow;
  const dx = tx - me.x;
  if (Math.abs(dx) > 0.3) inp.dir = dx > 0 ? 1 : -1;
  if (act.jumpAt !== undefined && me.ground && Math.abs(me.x - act.jumpAt) < (act.jr || 0.4)) me.aiJ = true;
  if (act.jump) me.aiJ = me.ground || me.vy > 0.5;
  if (inp.dir !== 0 && me.ground && !me.aiJ) {
    for (let w = 0; w < S.saws.length; w++) {
      const sw = S.saws[w], sdx = (sw.x - me.x) * inp.dir;
      if (sdx > -0.5 && sdx < 2.3 && Math.abs(sw.y - (me.y + 0.7)) < 1.7) me.aiJ = true;
    }
  }
  if (act.edge && inp.dir !== 0 && me.ground && !me.aiJ) {
    const ex = me.x + inp.dir * 0.55, ey = me.y - 0.25;
    let sup = false;
    for (let q = 0; q < S.solids.length; q++) { const r = S.solids[q]; if (ex > r.x && ex < r.x + r.w && ey > r.y && ey < r.y + r.h) { sup = true; break; } }
    if (!sup) me.aiJ = true;
  }
  if (me.aiJ) { inp.jump = true; if (!me.ground && me.vy < 0) me.aiJ = false; }
  else if (inp.dir !== 0 && me.wall && me.ground && act.hop !== false) { me.aiJ = true; inp.jump = true; }
  if (act.mode) {
    const want = act.mode === 'pull' ? 1 : -1;
    if (me.mode !== want && me.aiCool <= 0) { inp.toggle = true; me.aiCool = 0.4; }
  }
  return inp;
}


// ---- passport (set synchronously, before any await) ----
let A0 = { hasGlb: false }, A1 = { hasGlb: false };
const ctl = { aiOn: true, p1Auto: false, seenP1: false, seenP2: false, idle: 0 };
function snap() {
  const a = S.p[0], b = S.p[1];
  let keyN = 0, doorN = 0;
  for (let i = 0; i < S.keys.length; i++) if (S.keys[i].taken) keyN++;
  for (let i = 0; i < S.doors.length; i++) if (S.doors[i].open) doorN++;
  const pj = function (p) { return { x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: 0, vx: +p.vx.toFixed(2), vy: +p.vy.toFixed(2), mode: p.mode > 0 ? 'pull' : 'push', polarity: p.i === 0 ? 'north' : 'south', grounded: p.ground, model: p.i === 0 ? A0.hasGlb : A1.hasGlb }; };
  return {
    score: S.score, combo: S.combo, stage: S.stage + 1, stage_name: S.st.name, stage_count: PR.stages.length,
    lives: S.lives, time_left: +S.timeLeft.toFixed(1), time: +S.total.toFixed(2), phase: S.phase,
    won: S.phase === 'won', lost: S.phase === 'lost', chest_open: S.chest.open, keys_taken: keyN, doors_open: doorN,
    flings: S.flings, coins: S.coinsGot, crates: S.crates.length, ai_helper: ctl.aiOn, p1_auto: ctl.p1Auto,
    p1: pj(a), p2: pj(b)
  };
}
function sendKey(code, holdMs) {
  const ms = holdMs === undefined ? 120 : holdMs;
  try { window.dispatchEvent(new KeyboardEvent('keydown', { code: code, key: code, bubbles: true })); } catch (e) { }
  setTimeout(function () { try { window.dispatchEvent(new KeyboardEvent('keyup', { code: code, key: code, bubbles: true })); } catch (e) { } }, ms);
}
newGame();
window.__WISHSMITH_PASSPORT__ = { schema: 'wishsmith.passport_runtime/1', game_id: RECIPE.id, genre: RECIPE.genre, getState: snap, sendKey: sendKey };

// ---- DOM / HUD ----
const hudTl = document.getElementById('hud-tl'), scoreBox = document.getElementById('score-box');
const subBox = document.getElementById('sub-box'), hintBox = document.getElementById('hint-box');
const hudCache = { tl: '', score: '', sub: '', hint: '' };
let toastText = '', toastT = 0;
function toast(t, dur) { toastText = t; toastT = dur || 1.8; }
function setHtml(el, key, html) { if (hudCache[key] !== html) { hudCache[key] = html; el.innerHTML = html; } }
function updateHud() {
  let hearts = '';
  for (let i = 0; i < S.lives; i++) hearts += '&#9829;';
  setHtml(hudTl, 'tl', '<div class="t">POLARIS MAGNET VAULT</div><div class="s">Vault ' + (S.stage + 1) + '/' + PR.stages.length + ' ' + S.st.name + ' &middot; ' + Math.ceil(S.timeLeft) + 's &middot; <span class="lv">' + hearts + '</span></div>');
  setHtml(scoreBox, 'score', 'SCORE ' + S.score + (S.combo > 1 ? ' <span class="cb">x' + S.combo + '</span>' : ''));
  let sub = toastT > 0 ? toastText : '';
  if (!sub) {
    if (S.phase === 'won') sub = 'ALL VAULTS CRACKED! Press R';
    else if (S.phase === 'lost') sub = 'ALARM! Out of retries - press R';
    else if (S.phase === 'timeout') sub = 'ALARM! Retrying vault...';
    else {
      let kt = 0, kn = 0, vo = true;
      for (let i = 0; i < S.keys.length; i++) { kn++; if (S.keys[i].taken) kt++; }
      for (let i = 0; i < S.doors.length; i++) if (S.doors[i].kind === 'vault' && !S.doors[i].open) vo = false;
      sub = (kn ? 'KEY ' + kt + '/' + kn + ' &middot; ' : '') + (vo ? 'VAULT OPEN - grab the loot!' : 'VAULT LOCKED');
    }
  }
  setHtml(subBox, 'sub', sub);
  const m0 = S.p[0].mode > 0 ? 'PULL' : 'PUSH', m1 = S.p[1].mode > 0 ? 'PULL' : 'PUSH';
  const p2txt = ctl.aiOn ? 'AI partner: ON (H)' : 'AI partner: OFF (H)';
  setHtml(hintBox, 'hint', (ctl.p1Auto ? 'DEMO - press any P1 key &middot; ' : '') + 'P1 A/D W SPACE:' + m0 + ' &middot; P2 Arrows ENTER:' + m1 + ' &middot; ' + p2txt + ' &middot; R reset');
}

// ---- audio ----
let AC = null, master = null, hum = null, humG = null;
function audioUnlock() {
  try {
    if (AC) { if (AC.state === 'suspended') AC.resume().catch(function () { }); return; }
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    AC = new C(); master = AC.createGain(); master.gain.value = 0.5; master.connect(AC.destination);
    hum = AC.createOscillator(); humG = AC.createGain(); hum.type = 'sawtooth'; hum.frequency.value = 62; humG.gain.value = 0.0;
    const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260;
    hum.connect(lp); lp.connect(humG); humG.connect(master); hum.start();
    bark('guide_coop_join');
  } catch (e) { AC = null; }
}
function tone(f0, f1, dur, type, vol, delay) {
  if (!AC) return;
  try {
    const t0 = AC.currentTime + (delay || 0);
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(Math.max(30, f0), t0);
    o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.03);
  } catch (e) { }
}
let noiseBuf = null;
function noise(dur, vol, f0, f1) {
  if (!AC) return;
  try {
    if (!noiseBuf) { noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const t0 = AC.currentTime, s = AC.createBufferSource(), g = AC.createGain(), f = AC.createBiquadFilter();
    s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.setValueAtTime(f0, t0); f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t0); s.stop(t0 + dur + 0.05);
  } catch (e) { }
}
const SFX = {
  jump: function (i) { tone(i ? 340 : 260, i ? 760 : 640, 0.14, 'triangle', 0.18); },
  land: function () { noise(0.08, 0.12, 400, 120); },
  coin: function (c) { const b = 780 + c * 60; tone(b, b * 1.5, 0.09, 'square', 0.1); tone(b * 1.5, b * 2, 0.12, 'square', 0.1, 0.07); },
  toggle: function (m) { tone(m > 0 ? 300 : 620, m > 0 ? 620 : 300, 0.1, 'sawtooth', 0.12); },
  unlock: function () { tone(520, 520, 0.08, 'square', 0.12); tone(780, 1040, 0.2, 'square', 0.12, 0.09); noise(0.15, 0.1, 2000, 800); },
  vault: function () { noise(0.5, 0.2, 200, 1400); tone(110, 55, 0.5, 'sawtooth', 0.2); tone(660, 990, 0.3, 'triangle', 0.15, 0.25); },
  chest: function () { [523, 659, 784, 1047, 1319].forEach(function (f, k) { tone(f, f * 1.01, 0.22, 'triangle', 0.16, k * 0.07); }); },
  fling: function () { noise(0.35, 0.22, 300, 3200); tone(200, 900, 0.3, 'sawtooth', 0.08); },
  hurt: function () { tone(220, 70, 0.25, 'sawtooth', 0.2); noise(0.2, 0.15, 3000, 500); },
  fall: function () { tone(520, 80, 0.5, 'sine', 0.18); },
  thud: function () { tone(90, 50, 0.12, 'sine', 0.2); },
  alarm: function () { tone(880, 440, 0.25, 'square', 0.14); tone(880, 440, 0.25, 'square', 0.14, 0.3); },
  victory: function () { [523, 659, 784, 659, 784, 1047, 1319].forEach(function (f, k) { tone(f, f, 0.2, 'square', 0.12, k * 0.11); }); }
};
const barkAt = {};
function bark(id) {
  try {
    const now = performance.now();
    if (barkAt[id] && now - barkAt[id] < 3000) return;
    if (barkAt._any && now - barkAt._any < 1500) return;
    barkAt[id] = now; barkAt._any = now;
    const a = new Audio('./voices/opus/' + id + '.ogg');
    a.onerror = function () { }; a.volume = 0.85;
    const p = a.play(); if (p && p.catch) p.catch(function () { });
  } catch (e) { }
}

// ---- renderer / scene ----
const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(1280, 720, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.5, 400);
function gradTex(c0, c1, c2) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, c0); gr.addColorStop(0.55, c1); gr.addColorStop(1, c2);
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
scene.background = gradTex('#0b1026', THEME.sky || '#312e81', '#6d5bd0');
scene.fog = new THREE.Fog(0x2a2670, 55, 150);
const hemi = new THREE.HemisphereLight(0xbcc8ff, 0x3a2f5a, 1.0); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1d6, 2.4);
sun.position.set(-14, 26, 22); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -30; sun.shadow.camera.right = 30; sun.shadow.camera.top = 24; sun.shadow.camera.bottom = -16;
sun.shadow.camera.near = 1; sun.shadow.camera.far = 90; sun.shadow.bias = -0.0006;
scene.add(sun); scene.add(sun.target);
const rim = new THREE.PointLight(0x6aa8ff, 60, 40, 2); scene.add(rim);

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const dotTex = canvasTex(64, 64, function (g) {
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
});
const checkerTex = canvasTex(128, 128, function (g, w, h) {
  g.fillStyle = THEME.ground || '#475569'; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(0, 0, w / 2, h / 2); g.fillRect(w / 2, h / 2, w / 2, h / 2);
  g.strokeStyle = 'rgba(120,200,255,0.28)'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, w - 3, h - 3);
  g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
});
checkerTex.wrapS = checkerTex.wrapT = THREE.RepeatWrapping;
const steelTex = canvasTex(128, 128, function (g, w, h) {
  const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#cbd5e1'); gr.addColorStop(1, '#64748b'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#1e293b'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
  g.lineWidth = 6; g.beginPath(); g.moveTo(10, 10); g.lineTo(w - 10, h - 10); g.moveTo(w - 10, 10); g.lineTo(10, h - 10); g.stroke();
  g.fillStyle = '#e2e8f0'; [[14, 14], [w - 14, 14], [14, h - 14], [w - 14, h - 14]].forEach(function (p) { g.beginPath(); g.arc(p[0], p[1], 5, 0, 6.3); g.fill(); });
  g.fillStyle = '#ef4444'; g.fillRect(w / 2 - 16, h / 2 - 20, 14, 40); g.fillStyle = '#3b82f6'; g.fillRect(w / 2 + 2, h / 2 - 20, 14, 40);
});
function labelTex(txt, col, w, h, fs) {
  return canvasTex(w, h, function (g) {
    g.clearRect(0, 0, w, h); g.font = 'bold ' + fs + 'px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,0.75)'; g.strokeText(txt, w / 2, h / 2); g.fillStyle = col; g.fillText(txt, w / 2, h / 2);
  });
}
function mkSprite(tex, sx, sy, additive) {
  const m = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
  const s = new THREE.Sprite(m); s.scale.set(sx, sy, 1); s.renderOrder = 20; return s;
}

// background: stars, aurora ribbons, floating rings and vault pillars
const bg = new THREE.Group(); scene.add(bg);
const starGeo = new THREE.BufferGeometry(); const sp = new Float32Array(420 * 3);
for (let i = 0; i < 420; i++) { sp[i * 3] = (Math.sin(i * 12.9898) * 43758.5 % 1) * 260 - 130; sp[i * 3 + 1] = Math.abs(Math.sin(i * 78.233) * 9631.3 % 1) * 70 + 8; sp[i * 3 + 2] = -90 - Math.abs(Math.sin(i * 3.7) * 100 % 1) * 40; }
starGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ size: 0.9, color: 0xdfe8ff, map: dotTex, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
bg.add(stars);
const polaris = mkSprite(dotTex, 16, 16, true); polaris.material.color.set(0xfff2b0); polaris.position.set(0, 42, -100); polaris.material.depthTest = true; polaris.renderOrder = -1; bg.add(polaris);
const auroras = [];
for (let k = 0; k < 3; k++) {
  const tex = canvasTex(8, 128, function (g, w, h) { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, k === 1 ? 'rgba(236,72,153,0.8)' : (k === 0 ? 'rgba(52,211,153,0.8)' : 'rgba(96,165,250,0.8)')); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const geo = new THREE.PlaneGeometry(150, 16, 40, 1);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.38, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
  m.position.set(0, 34 + k * 5, -95 - k * 6); bg.add(m); auroras.push(m);
}
const bgRings = [];
for (let k = 0; k < 7; k++) {
  const r = new THREE.Mesh(new THREE.TorusGeometry(3 + (k % 3) * 1.6, 0.35, 8, 28, Math.PI * 1.55), new THREE.MeshStandardMaterial({ color: k % 2 ? 0xef4444 : 0x3b82f6, emissive: k % 2 ? 0x7f1d1d : 0x1e3a8a, roughness: 0.4, metalness: 0.7, transparent: true, opacity: 0.8 }));
  r.position.set(-40 + k * 20, 12 + (k % 3) * 6, -34 - (k % 4) * 7); bgRings.push(r); bg.add(r);
}
const pillarMat = new THREE.MeshStandardMaterial({ color: 0x343a82, emissive: 0x161a4a, roughness: 0.7, metalness: 0.3 });
for (let k = 0; k < 14; k++) {
  const h = 14 + (k * 7 % 11) * 2;
  const pl = new THREE.Mesh(new THREE.BoxGeometry(5, h, 5), pillarMat); pl.position.set(-30 + k * 12, h / 2 - 8, -48 - (k % 3) * 6); bg.add(pl);
}

// ---- particles (pooled Points) ----
const NP = 520;
const pPos = new Float32Array(NP * 3), pCol = new Float32Array(NP * 3);
const pVel = new Float32Array(NP * 3), pLife = new Float32Array(NP), pMax = new Float32Array(NP), pGrav = new Float32Array(NP), pRGB = new Float32Array(NP * 3);
const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
const pPts = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 0.42, map: dotTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
pPts.frustumCulled = false; scene.add(pPts);
let pHead = 0;
for (let i = 0; i < NP; i++) pPos[i * 3 + 1] = -999;
function emit(x, y, z, vx, vy, vz, life, r, g, b, grav) {
  const i = pHead; pHead = (pHead + 1) % NP;
  pPos[i * 3] = x; pPos[i * 3 + 1] = y; pPos[i * 3 + 2] = z; pVel[i * 3] = vx; pVel[i * 3 + 1] = vy; pVel[i * 3 + 2] = vz;
  pLife[i] = life; pMax[i] = life; pGrav[i] = grav === undefined ? 12 : grav; pRGB[i * 3] = r; pRGB[i * 3 + 1] = g; pRGB[i * 3 + 2] = b;
}
function burst(x, y, n, spd, r, g, b, life, grav) {
  for (let k = 0; k < n; k++) {
    const a = Math.random() * 6.2832, s = spd * (0.35 + Math.random() * 0.65);
    emit(x, y, 0.4, Math.cos(a) * s, Math.sin(a) * s, (Math.random() - 0.5) * s * 0.5, life * (0.6 + Math.random() * 0.5), r, g, b, grav);
  }
}
const CONF = [[1, 0.3, 0.4], [0.3, 0.6, 1], [1, 0.85, 0.2], [0.4, 1, 0.6], [0.9, 0.4, 1]];
function confetti(x, y, n) {
  for (let k = 0; k < n; k++) {
    const c = CONF[k % 5], a = Math.random() * 6.2832, s = 4 + Math.random() * 11;
    emit(x, y, 0.6, Math.cos(a) * s * 0.8, Math.abs(Math.sin(a)) * s + 4, (Math.random() - 0.5) * 6, 1.8 + Math.random() * 1.6, c[0], c[1], c[2], 9);
  }
}
function updateParticles(dt) {
  for (let i = 0; i < NP; i++) {
    if (pLife[i] <= 0) continue;
    pLife[i] -= dt;
    if (pLife[i] <= 0) { pPos[i * 3 + 1] = -999; pCol[i * 3] = pCol[i * 3 + 1] = pCol[i * 3 + 2] = 0; continue; }
    pVel[i * 3 + 1] -= pGrav[i] * dt;
    pPos[i * 3] += pVel[i * 3] * dt; pPos[i * 3 + 1] += pVel[i * 3 + 1] * dt; pPos[i * 3 + 2] += pVel[i * 3 + 2] * dt;
    const f = pLife[i] / pMax[i];
    pCol[i * 3] = pRGB[i * 3] * f; pCol[i * 3 + 1] = pRGB[i * 3 + 1] * f; pCol[i * 3 + 2] = pRGB[i * 3 + 2] * f;
  }
  pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true;
}

// ---- floating score popups (pooled sprites) ----
const POPS = [];
for (let i = 0; i < 8; i++) { const s = mkSprite(labelTex('x', '#fff', 256, 64, 40), 5, 1.25, false); s.visible = false; scene.add(s); POPS.push({ s: s, life: 0, vy: 0, txt: '' }); }
let popHead = 0;
function popup(txt, x, y, col) {
  const p = POPS[popHead]; popHead = (popHead + 1) % POPS.length;
  if (p.s.material.map) p.s.material.map.dispose();
  p.s.material.map = labelTex(txt, col || '#fde047', 256, 64, 40); p.s.material.needsUpdate = true;
  p.s.position.set(x, y, 1.2); p.life = 1.3; p.s.visible = true; p.vy = 2.2;
}
function updatePops(dt) {
  for (let i = 0; i < POPS.length; i++) {
    const p = POPS[i]; if (p.life <= 0) continue;
    p.life -= dt; p.s.position.y += p.vy * dt; p.vy *= 0.97; p.s.material.opacity = Math.min(1, p.life * 2.2);
    const k = 1 + Math.max(0, p.life - 1.0) * 2.5; p.s.scale.set(5 * k, 1.25 * k, 1);
    if (p.life <= 0) p.s.visible = false;
  }
}

// ---- magnetic field lines (one pooled additive LineSegments, drawn 3x for glow) ----
const MAXV = 1400;
const fPos = new Float32Array(MAXV * 3), fCol = new Float32Array(MAXV * 3);
const fGeo = new THREE.BufferGeometry();
fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3)); fGeo.setAttribute('color', new THREE.BufferAttribute(fCol, 3));
fGeo.setDrawRange(0, 0);
const fMat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false });
const fLines = [];
for (let k = 0; k < 3; k++) {
  const l = new THREE.LineSegments(fGeo, fMat); l.frustumCulled = false; l.renderOrder = 12;
  l.position.set(k === 1 ? 0.03 : (k === 2 ? -0.03 : 0), k === 1 ? 0.03 : (k === 2 ? -0.03 : 0), 0.9); scene.add(l); fLines.push(l);
}
let fN = 0;
function seg(ax, ay, bx, by, r, g, b) {
  if (fN + 2 > MAXV) return;
  const i = fN * 3;
  fPos[i] = ax; fPos[i + 1] = ay; fPos[i + 2] = 0; fPos[i + 3] = bx; fPos[i + 4] = by; fPos[i + 5] = 0;
  fCol[i] = r; fCol[i + 1] = g; fCol[i + 2] = b; fCol[i + 3] = r; fCol[i + 4] = g; fCol[i + 5] = b; fN += 2;
}
const POLE = [[1.0, 0.32, 0.22], [0.25, 0.55, 1.0]];
function frac(v) { return v - Math.floor(v); }
function drawField(t) {
  fN = 0;
  for (let si = 0; si < 2; si++) {
    const p = S.p[si], cx = p.x, cy = p.y + p.h * 0.55, col = POLE[si];
    const inv = p.mode > 0 ? 1 : -1;
    for (let j = 0; j < 6; j++) {
      const u = frac(t * 0.8 + j / 6), R = inv > 0 ? 0.5 + 2.1 * (1 - u) : 0.5 + 2.1 * u;
      const ph = j * 1.0472 + t * (si ? -0.7 : 0.7), cs = Math.cos(ph), sn = Math.sin(ph);
      const al = Math.sin(3.1416 * u) * 0.9 + 0.1;
      let lx = 0, ly = 0;
      for (let k = 0; k <= 12; k++) {
        const s = k / 12 * 3.1416, qx = R * Math.sin(s), qy = 0.45 * R * Math.sin(2 * s);
        const wx = cx + qx * cs - qy * sn, wy = cy + qx * sn + qy * cs;
        if (k > 0) seg(lx, ly, wx, wy, col[0] * al, col[1] * al, col[2] * al);
        lx = wx; ly = wy;
      }
    }
  }
  for (let li = 0; li < S.links.length; li++) {
    const L = S.links[li], src = S.p[L.s], ax = src.x, ay = src.y + src.h * 0.55, col = POLE[L.s];
    const dx = L.x - ax, dy = L.y - ay, d = Math.sqrt(dx * dx + dy * dy) + 0.001, nx = -dy / d, ny = dx / d;
    const amp = 0.22 * d * Math.sin(t * 3 + li) * Math.min(1, L.f * 3 + 0.2), N = 14;
    let lx = ax, ly = ay;
    for (let k = 1; k <= N; k++) {
      const u = k / N, bow = Math.sin(3.1416 * u) * amp;
      const wx = ax + dx * u + nx * bow, wy = ay + dy * u + ny * bow;
      const fl = frac(u * 3 + (L.mode > 0 ? 1 : -1) * t * 2.2);
      const br = (0.2 + 0.8 * fl * fl) * Math.min(1, 0.35 + L.f * 1.6);
      seg(lx, ly, wx, wy, Math.min(1, col[0] * br + (L.mode > 0 ? 0.15 * br : 0)), Math.min(1, col[1] * br + 0.1 * br), Math.min(1, col[2] * br + 0.1 * br));
      lx = wx; ly = wy;
    }
  }
  fGeo.setDrawRange(0, fN);
  fGeo.attributes.position.needsUpdate = true; fGeo.attributes.color.needsUpdate = true;
}

// ---- GLB loading helpers ----
const gltfCache = {};
function loadGLB(id) {
  if (!gltfCache[id]) { gltfCache[id] = new GLTFLoader().loadAsync('./assets/' + id + '.glb').catch(function () { return null; }); }
  return gltfCache[id];
}
function prepModel(gltf, targetH) {
  const obj = SkeletonUtils.clone(gltf.scene);
  const box = new THREE.Box3().setFromObject(obj), size = new THREE.Vector3(); box.getSize(size);
  const k = size.y > 0.001 ? targetH / size.y : 1;
  obj.scale.multiplyScalar(k);
  const b2 = new THREE.Box3().setFromObject(obj), c = new THREE.Vector3(); b2.getCenter(c);
  obj.position.x -= c.x; obj.position.z -= c.z; obj.position.y -= b2.min.y;
  obj.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });
  const holder = new THREE.Group(); holder.add(obj);
  return { holder: holder, clips: gltf.animations || [] };
}
function findClip(clips, name) {
  for (let i = 0; i < clips.length; i++) if (clips[i].name.toLowerCase() === name) return clips[i];
  for (let i = 0; i < clips.length; i++) if (clips[i].name.toLowerCase().indexOf(name) >= 0) return clips[i];
  return null;
}
const mixers = [];

// ---- actors (knight = P1 north +, wizard = P2 south -) ----
function stdMat(c, rough, metal) { return new THREE.MeshStandardMaterial({ color: c, roughness: rough === undefined ? 0.6 : rough, metalness: metal || 0 }); }
function buildFallback(kind) {
  const g = new THREE.Group();
  const col = kind === 0 ? 0x94a3b8 : 0x7c3aed, trim = kind === 0 ? 0xdc2626 : 0x2563eb;
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.6, 6, 12), stdMat(col, 0.4, kind === 0 ? 0.7 : 0.1)); body.position.y = 0.72; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 12), stdMat(0xfde2c4, 0.7)); head.position.y = 1.4; g.add(head);
  const eyeM = stdMat(0x111827, 0.3);
  for (let s = -1; s <= 1; s += 2) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), eyeM); e.position.set(0.1 * s, 1.44, 0.26); g.add(e); }
  if (kind === 0) {
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 10, 0, 6.283, 0, 1.45), stdMat(0xcbd5e1, 0.3, 0.8)); helm.position.y = 1.44; g.add(helm);
    const plume = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.4, 8), stdMat(trim, 0.5)); plume.position.set(0, 1.9, 0); g.add(plume);
  } else {
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.8, 12), stdMat(0x4c1d95, 0.5)); hat.position.y = 1.95; g.add(hat);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.05, 16), stdMat(0x4c1d95, 0.5)); brim.position.y = 1.58; g.add(brim);
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.1), new THREE.MeshBasicMaterial({ color: 0xfde047 })); star.position.set(0, 2.1, 0.2); g.add(star);
  }
  g.traverse(function (o) { if (o.isMesh) { o.castShadow = true; } });
  return g;
}
const actors = [];
function makeActor(kind) {
  const root = new THREE.Group(); const pivot = new THREE.Group(); root.add(pivot);
  const fb = buildFallback(kind); pivot.add(fb);
  const a = { root: root, pivot: pivot, fb: fb, mixer: null, actions: {}, cur: '', kind: kind, face: 1, sx: 1, sy: 1, hasGlb: false };
  const id = kind === 0 ? 'anim_hero_knight' : 'anim_hero_wizard';
  loadGLB(id).then(function (gltf) {
    if (!gltf) return;
    try {
      const m = prepModel(gltf, 1.75); pivot.remove(fb); pivot.add(m.holder); a.hasGlb = true;
      a.mixer = new THREE.AnimationMixer(m.holder); mixers.push(a.mixer);
      ['idle', 'walk', 'run', 'jump'].forEach(function (n) { const c = findClip(m.clips, n); if (c) a.actions[n] = a.mixer.clipAction(c); });
      if (!a.actions.walk && a.actions.run) a.actions.walk = a.actions.run;
      if (!a.actions.run && a.actions.walk) a.actions.run = a.actions.walk;
      if (a.actions.idle) { a.actions.idle.play(); a.cur = 'idle'; }
    } catch (e) { }
  }).catch(function () { });
  // magnet horseshoe + glow + label
  const mag = new THREE.Group();
  const horse = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.09, 8, 18, Math.PI), new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.3, metalness: 0.9 }));
  horse.rotation.z = Math.PI; mag.add(horse);
  const tipA = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 0.18), new THREE.MeshBasicMaterial({ color: kind === 0 ? 0xff4d3a : 0x3b82f6 })); tipA.position.set(-0.3, -0.12, 0); mag.add(tipA);
  const tipB = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 0.18), new THREE.MeshBasicMaterial({ color: 0xf1f5f9 })); tipB.position.set(0.3, -0.12, 0); mag.add(tipB);
  mag.position.y = 2.45; root.add(mag); a.mag = mag;
  const glow = mkSprite(dotTex, 3.2, 3.2, true); glow.material.color.set(kind === 0 ? 0xff5a3c : 0x4d8dff); glow.position.y = 0.95; root.add(glow); a.glow = glow;
  a.label = mkSprite(labelTex('x', '#fff', 256, 64, 34), 2.6, 0.65, false); a.label.position.y = 3.15; root.add(a.label); a.labelTxt = '';
  scene.add(root);
  return a;
}
actors.push(makeActor(0)); actors.push(makeActor(1));
A0 = actors[0]; A1 = actors[1];
function setAnim(a, n, ts) {
  const next = a.actions[n];
  if (!next) return;
  if (a.cur !== n) { const prev = a.actions[a.cur]; next.reset().fadeIn(0.15).play(); if (prev) prev.fadeOut(0.15); a.cur = n; }
  next.timeScale = ts;
}
let wallT = 0;
function updateActor(i, dt, t) {
  const p = S.p[i], a = actors[i];
  a.root.position.set(p.x, p.y, 0);
  const wantRot = p.face > 0 ? Math.PI / 2 : -Math.PI / 2;
  let dr = wantRot - a.pivot.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr));
  a.pivot.rotation.y += dr * Math.min(1, dt * 14);
  a.sx += (1 - a.sx) * Math.min(1, dt * 12); a.sy += (1 - a.sy) * Math.min(1, dt * 12);
  const sp = Math.abs(p.vx);
  let stretch = 1;
  if (!p.ground) stretch = 1 + Math.min(0.22, Math.abs(p.vy) * 0.018);
  a.pivot.scale.set(a.sx / Math.sqrt(stretch * a.sy), a.sy * stretch, a.sx / Math.sqrt(stretch * a.sy));
  const hurtBlink = p.inv > 0 && Math.floor(t * 18) % 2 === 0;
  a.pivot.visible = !hurtBlink;
  if (a.hasGlb) {
    if (!p.ground) setAnim(a, 'jump', 1); else if (sp > 5.2) setAnim(a, 'run', Math.min(1.6, sp / 6)); else if (sp > 0.8) setAnim(a, 'walk', Math.max(0.6, sp / 4)); else setAnim(a, 'idle', 1);
  } else {
    a.pivot.position.y = p.ground ? Math.abs(Math.sin(t * 14)) * 0.08 * Math.min(1, sp / 5) : 0;
    a.pivot.rotation.z = -p.vx * 0.015;
  }
  a.mag.position.y = 2.45 + Math.sin(t * 3 + i) * 0.07;
  a.mag.rotation.y = t * 1.6; a.mag.rotation.z = p.mode > 0 ? 0 : Math.PI;
  const pulse = 3.0 + Math.sin(t * 6 + i) * 0.4 + (S.links.length ? 0.6 : 0);
  a.glow.scale.set(pulse, pulse, 1);
  const txt = (i === 0 ? 'P1 N+ ' : 'P2 S- ') + (p.mode > 0 ? 'PULL' : 'PUSH');
  if (txt !== a.labelTxt) { a.labelTxt = txt; a.label.material.map = labelTex(txt, i === 0 ? '#ff9b8a' : '#9cc2ff', 256, 64, 34); a.label.material.needsUpdate = true; }
}

// ---- stage visuals ----
const stageGroup = new THREE.Group(); scene.add(stageGroup);
let viz = null; let stageDispose = [];
const crateGeo = new THREE.BoxGeometry(0.9, 0.9, 0.9);
const crateMat = new THREE.MeshStandardMaterial({ map: steelTex, roughness: 0.45, metalness: 0.75 });
const keyMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0x8a6a00, roughness: 0.25, metalness: 0.9 });
const doorMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.85 });
const sawMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, emissive: 0x7f1d1d, roughness: 0.25, metalness: 0.9 });
const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0x6b4e00, roughness: 0.3, metalness: 0.9 });
function buildKey() {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.05, 8, 14), keyMat); ring.position.x = -0.18; g.add(ring);
  const sh = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.07, 0.07), keyMat); sh.position.x = 0.12; g.add(sh);
  const t1 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.16, 0.07), keyMat); t1.position.set(0.28, -0.1, 0); g.add(t1);
  const t2 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.11, 0.07), keyMat); t2.position.set(0.16, -0.08, 0); g.add(t2);
  const gl = mkSprite(dotTex, 1.3, 1.3, true); gl.material.color.set(0xffd54a); g.add(gl);
  g.traverse(function (o) { if (o.isMesh) o.castShadow = true; });
  return g;
}
function buildStageVisuals() {
  scene.remove(stageGroup);
  for (let i = 0; i < stageDispose.length; i++) { try { stageDispose[i].dispose(); } catch (e) { } }
  stageDispose = [];
  stageGroup.clear();
  scene.add(stageGroup);
  viz = { plats: [], crates: [], keys: [], doors: [], saws: [], coins: [], chest: null, arch: null, loot: [], chestAnim: null };
  for (let i = 0; i < S.plats.length; i++) {
    const r = S.plats[i]; const D = 3.4;
    const tex = checkerTex.clone(); tex.needsUpdate = true; tex.repeat.set(Math.max(1, r.w / 2), 1); stageDispose.push(tex);
    const top = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, metalness: 0.15 });
    const side = new THREE.MeshStandardMaterial({ color: 0x4a5483, roughness: 0.8, metalness: 0.15 });
    stageDispose.push(top, side);
    const geo = new THREE.BoxGeometry(r.w, r.h, D); stageDispose.push(geo);
    const m = new THREE.Mesh(geo, [side, side, top, side, side, side]);
    m.position.set(r.x + r.w / 2, r.y + r.h / 2, 0); m.castShadow = true; m.receiveShadow = true; stageGroup.add(m);
    const trimGeo = new THREE.BoxGeometry(r.w + 0.04, 0.22, 0.16); stageDispose.push(trimGeo);
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x0b5a8a, roughness: 0.4, metalness: 0.5 }); stageDispose.push(trimMat);
    const tr = new THREE.Mesh(trimGeo, trimMat); tr.position.set(r.x + r.w / 2, r.y + r.h - 0.11, D / 2 + 0.02); stageGroup.add(tr);
  }
  for (let i = 0; i < S.crates.length; i++) { const m = new THREE.Mesh(crateGeo, crateMat); m.castShadow = true; m.receiveShadow = true; stageGroup.add(m); viz.crates.push(m); }
  for (let i = 0; i < S.keys.length; i++) { const k = buildKey(); stageGroup.add(k); viz.keys.push(k); }
  for (let i = 0; i < S.doors.length; i++) {
    const d = S.doors[i]; const g = new THREE.Group();
    const geo = new THREE.BoxGeometry(d.w, d.h, 1.5); stageDispose.push(geo);
    const body = new THREE.Mesh(geo, doorMat); body.castShadow = true; g.add(body);
    let wheel = null, bar = null, barBg = null;
    if (d.kind === 'vault') {
      wheel = new THREE.Group();
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.09, 8, 24), goldMat); wheel.add(ring);
      for (let s = 0; s < 3; s++) { const sk = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.08, 0.08), goldMat); sk.rotation.z = s * 1.0472; wheel.add(sk); }
      wheel.position.set(0, 0, 0.82); g.add(wheel);
      for (let b = 0; b < 5; b++) { const bolt = new THREE.Mesh(new THREE.BoxGeometry(d.w + 0.2, 0.16, 0.5), new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x7f1d1d, roughness: 0.4, metalness: 0.6 })); bolt.position.set(0, -d.h / 2 + 0.8 + b * (d.h - 1.6) / 4, 0.3); g.add(bolt); }
      barBg = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.22, 0.1), new THREE.MeshBasicMaterial({ color: 0x0f172a })); barBg.position.set(0, d.h / 2 + 0.5, 0.2); g.add(barBg);
      bar = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.14, 0.12), new THREE.MeshBasicMaterial({ color: 0x4ade80 })); bar.position.set(0, d.h / 2 + 0.5, 0.26); g.add(bar);
    } else {
      const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.1, 14), new THREE.MeshBasicMaterial({ color: 0xfacc15 })); hole.rotation.x = Math.PI / 2; hole.position.set(0, 0.2, 0.78); g.add(hole);
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.4, 0.1), new THREE.MeshBasicMaterial({ color: 0xfacc15 })); slot.position.set(0, -0.15, 0.78); g.add(slot);
    }
    g.position.set(d.x + d.w / 2, d.y + d.h / 2, 0); stageGroup.add(g);
    viz.doors.push({ g: g, wheel: wheel, bar: bar, d: d });
  }
  for (let i = 0; i < S.saws.length; i++) {
    const s = S.saws[i], g = new THREE.Group();
    const disk = new THREE.Mesh(new THREE.CylinderGeometry(s.r, s.r, 0.16, 14), sawMat); disk.rotation.x = Math.PI / 2; g.add(disk);
    const disk2 = new THREE.Mesh(new THREE.CylinderGeometry(s.r * 1.18, s.r * 1.18, 0.08, 8), sawMat); disk2.rotation.x = Math.PI / 2; g.add(disk2);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.3, 8), new THREE.MeshBasicMaterial({ color: 0xff3b30 })); hub.rotation.x = Math.PI / 2; g.add(hub);
    g.traverse(function (o) { if (o.isMesh) o.castShadow = true; });
    stageGroup.add(g);
    const len = Math.hypot(s.bx - s.ax, s.by - s.ay) + 0.5;
    const railGeo = new THREE.BoxGeometry(len, 0.08, 0.08); stageDispose.push(railGeo);
    const rail = new THREE.Mesh(railGeo, new THREE.MeshBasicMaterial({ color: 0x7f1d1d })); rail.position.set((s.ax + s.bx) / 2, (s.ay + s.by) / 2, -0.2); rail.rotation.z = Math.atan2(s.by - s.ay, s.bx - s.ax); stageGroup.add(rail);
    viz.saws.push({ g: g, disk: disk, disk2: disk2 });
  }
  for (let i = 0; i < S.coins.length; i++) {
    const c = S.coins[i]; const g = new THREE.Group();
    const fb = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.1, 16), goldMat); fb.rotation.x = Math.PI / 2; g.add(fb);
    g.position.set(c.x, c.y, 0); stageGroup.add(g);
    const rec = { g: g, fb: fb, glb: null };
    viz.coins.push(rec);
    loadGLB('plat_star_coin').then(function (gltf) { if (!gltf || viz.coins.indexOf(rec) < 0) return; try { const m = prepModel(gltf, 0.8); g.remove(fb); g.add(m.holder); rec.glb = m.holder; } catch (e) { } });
  }
  // chest + arch + loot
  const ch = new THREE.Group(); ch.position.set(S.chest.x, S.chest.y, 0); stageGroup.add(ch);
  const cb = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.7, 0.8), new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.6 })); cb.position.y = 0.35; ch.add(cb);
  const lid = new THREE.Group(); lid.position.set(0, 0.7, -0.4);
  const lidM = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.3, 0.84), new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.5 })); lidM.position.set(0, 0.15, 0.4); lid.add(lidM); ch.add(lid);
  const band = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.74, 0.86), goldMat); band.position.y = 0.37; ch.add(band);
  const cglow = mkSprite(dotTex, 4.5, 4.5, true); cglow.material.color.set(0xffd54a); cglow.position.y = 0.8; ch.add(cglow);
  viz.chest = { g: ch, fb: [cb, lid, band], lid: lid, glow: cglow, mixer: null, act: null, glb: null };
  loadGLB('anim_party_treasure_chest').then(function (gltf) {
    if (!gltf || viz.chest.g !== ch) return;
    try {
      const m = prepModel(gltf, 1.35); ch.remove(cb); ch.remove(lid); ch.remove(band); ch.add(m.holder); viz.chest.glb = m.holder;
      const mx = new THREE.AnimationMixer(m.holder); mixers.push(mx); viz.chest.mixer = mx;
      const idle = findClip(m.clips, 'idle'), act = findClip(m.clips, 'activate');
      if (idle) mx.clipAction(idle).play();
      if (act) { const a = mx.clipAction(act); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; viz.chest.act = a; if (S.chest.open) a.play(); }
    } catch (e) { }
  });
  loadGLB('golf_castle_arch').then(function (gltf) {
    if (!gltf || viz.chest.g !== ch) return;
    try { const m = prepModel(gltf, 5.2); m.holder.position.set(S.chest.x, S.chest.y, -1.7); m.holder.scale.multiplyScalar(1.5); stageGroup.add(m.holder); viz.arch = m.holder; } catch (e) { }
  });
  for (let i = 0; i < 8; i++) {
    const g = new THREE.Group(); const fb = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshStandardMaterial({ color: [0xef4444, 0x3b82f6, 0xfacc15, 0x34d399][i % 4], roughness: 0.4 })); g.add(fb);
    g.visible = false; stageGroup.add(g);
    const rec = { g: g, fb: fb, vx: 0, vy: 0, life: 0, spin: 0 }; viz.loot.push(rec);
    loadGLB('party_gift_box').then(function (gltf) { if (!gltf || viz.loot.indexOf(rec) < 0) return; try { const m = prepModel(gltf, 0.6); g.remove(fb); g.add(m.holder); } catch (e) { } });
  }
}

// ---- input ----
const keys = new Set();
const hin = [{ dir: 0, jump: false, toggle: false }, { dir: 0, jump: false, toggle: false }];
const pend = [false, false];
const P1K = ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'Space'], P2K = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter', 'NumpadEnter'];
window.addEventListener('keydown', function (e) {
  const c = e.code;
  audioUnlock();
  if (c === 'Space' || c.indexOf('Arrow') === 0 || c === 'Enter') { try { e.preventDefault(); } catch (x) { } }
  if (!keys.has(c)) {
    if (c === 'Space') { pend[0] = true; }
    if (c === 'Enter' || c === 'NumpadEnter') { pend[1] = true; }
    if (c === 'KeyR') { resetGame(); }
    if (c === 'KeyH') { ctl.aiOn = !ctl.aiOn; toast(ctl.aiOn ? 'AI partner ON' : 'AI partner OFF - P2 is human', 1.6); }
  }
  keys.add(c);
  if (P1K.indexOf(c) >= 0 || c === 'KeyJ') { ctl.seenP1 = true; ctl.p1Auto = false; ctl.idle = 0; }
  if (P2K.indexOf(c) >= 0) { if (!ctl.seenP2) { ctl.seenP2 = true; if (ctl.aiOn) { ctl.aiOn = false; toast('Player 2 joined - AI partner OFF (H)', 2.0); } } }
});
window.addEventListener('keyup', function (e) { keys.delete(e.code); });
window.addEventListener('pointerdown', function () { audioUnlock(); });
window.addEventListener('blur', function () { keys.clear(); });
const padPrev = [false, false];
function pollInputs() {
  for (let i = 0; i < 2; i++) {
    const K = i === 0 ? ['KeyA', 'KeyD', 'KeyW'] : ['ArrowLeft', 'ArrowRight', 'ArrowUp'];
    let dir = (keys.has(K[1]) ? 1 : 0) - (keys.has(K[0]) ? 1 : 0), jump = keys.has(K[2]);
    if (i === 0 && keys.has('KeyJ')) jump = true;
    try {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const pd = pads && pads[i];
      if (pd) {
        const ax = pd.axes[0] || 0, ay = pd.axes[1] || 0;
        if (Math.abs(ax) > 0.3) dir = ax > 0 ? 1 : -1;
        if (pd.buttons[14] && pd.buttons[14].pressed) dir = -1;
        if (pd.buttons[15] && pd.buttons[15].pressed) dir = 1;
        if (ay < -0.6 || (pd.buttons[1] && pd.buttons[1].pressed) || (pd.buttons[2] && pd.buttons[2].pressed) || (pd.buttons[12] && pd.buttons[12].pressed)) jump = true;
        const a = !!(pd.buttons[0] && pd.buttons[0].pressed);
        if (a && !padPrev[i]) pend[i] = true;
        padPrev[i] = a;
        if (a || Math.abs(ax) > 0.3 || jump) {
          audioUnlock();
          if (i === 0) { ctl.seenP1 = true; ctl.p1Auto = false; ctl.idle = 0; }
          else if (!ctl.seenP2) { ctl.seenP2 = true; if (ctl.aiOn) { ctl.aiOn = false; toast('Player 2 joined - AI partner OFF (H)', 2.0); } }
        }
      }
    } catch (e) { }
    hin[i].dir = dir; hin[i].jump = jump;
  }
}
function composeInputs(dt) {
  let p1ai = ctl.p1Auto, p2ai = ctl.aiOn;
  const a0 = p1ai ? aiInput(0, dt) : null, a1 = p2ai ? aiInput(1, dt) : null;
  const o0 = a0 || hin[0], o1 = a1 || hin[1];
  insBuf[0].dir = o0.dir; insBuf[0].jump = o0.jump; insBuf[0].toggle = o0.toggle || (!p1ai && pend[0]);
  insBuf[1].dir = o1.dir; insBuf[1].jump = o1.jump; insBuf[1].toggle = o1.toggle || (!p2ai && pend[1]);
  if (!p1ai) pend[0] = false; else pend[0] = false;
  if (!p2ai) pend[1] = false; else pend[1] = false;
}
const insBuf = [{ dir: 0, jump: false, toggle: false }, { dir: 0, jump: false, toggle: false }];
function resetGame() {
  newGame(); toast('Vault reset - good luck!', 1.4); ctl.idle = 0;
}

// ---- events -> juice ----
let shake = 0;
function addShake(v) { shake = Math.min(1.2, shake + v); }
function handleEvents(t) {
  for (let k = 0; k < EV.length; k++) {
    const e = EV[k];
    switch (e.t) {
      case 'jump': { const p = S.p[e.a]; SFX.jump(e.a); actors[e.a].sx = 0.78; actors[e.a].sy = 1.3; burst(p.x, p.y + 0.1, 5, 3, 0.7, 0.8, 1, 0.4, 6); break; }
      case 'land': { const p = S.p[e.a]; SFX.land(); actors[e.a].sx = 1.28; actors[e.a].sy = 0.74; burst(p.x, p.y + 0.1, 6, 3.4, 0.8, 0.85, 1, 0.4, 5); break; }
      case 'toggle': {
        const p = S.p[e.a]; SFX.toggle(e.b); const c = POLE[e.a];
        for (let q = 0; q < 14; q++) { const a = q / 14 * 6.2832, s = e.b > 0 ? -4 : 4; emit(p.x + Math.cos(a) * (e.b > 0 ? 2.2 : 0.4), p.y + 0.95 + Math.sin(a) * (e.b > 0 ? 2.2 : 0.4), 0.5, Math.cos(a) * s, Math.sin(a) * s, 0, 0.5, c[0], c[1], c[2], 0); }
        break;
      }
      case 'pop': popup(e.a, e.b, e.c, e.a.indexOf('FLING') === 0 ? '#7dd3fc' : (e.a.indexOf('LOOT') === 0 ? '#fde047' : '#fef3c7')); break;
      case 'coin': { const c = S.coins[e.a]; SFX.coin(S.combo); burst(c.x, c.y, 10, 5, 1, 0.85, 0.2, 0.5, 6); viz.coins[e.a].g.visible = false; break; }
      case 'fling': { SFX.fling(); addShake(0.35); bark('race_boost'); toast('FLING! Magnets launched your buddy', 1.6); const p = S.p[e.a]; burst(p.x, p.y + 1, 18, 7, 0.6, 0.9, 1, 0.6, 2); break; }
      case 'unlock': { const d = S.doors[e.a]; SFX.unlock(); addShake(0.3); bark('guide_fetch'); burst(d.x + d.w / 2, d.y + d.h / 2, 24, 7, 1, 0.85, 0.2, 0.7, 5); toast('KEY DOOR UNLOCKED!', 1.6); break; }
      case 'vault': { const d = S.doors[e.a]; SFX.vault(); addShake(0.6); burst(d.x + d.w / 2, d.y + d.h / 2, 40, 9, 1, 0.5, 0.3, 0.9, 4); toast('VAULT DOOR OPEN!', 1.8); break; }
      case 'chest': {
        SFX.chest(); addShake(0.5); bark('guide_celebrate'); confetti(S.chest.x, S.chest.y + 1.2, 70);
        if (viz.chest.act) { viz.chest.act.reset().play(); } else if (viz.chest) { viz.chest.fallbackOpen = 1; }
        for (let i = 0; i < viz.loot.length; i++) { const L = viz.loot[i]; L.g.visible = true; L.g.position.set(S.chest.x, S.chest.y + 1, 0.4); L.vx = (i - 3.5) * 1.6; L.vy = 9 + (i % 3) * 2; L.life = 2.4; L.spin = 6; L.g.scale.set(1, 1, 1); }
        toast('LOOT CRACKED! +' + e.b + ' time bonus', 2.4);
        break;
      }
      case 'clear': toast('VAULT CRACKED! Next heist loading...', 2.6); break;
      case 'won': SFX.victory(); bark('guide_party_win'); for (let q = 0; q < 4; q++) setTimeout(function () { confetti(S.p[0].x + (Math.random() - 0.5) * 10, S.p[0].y + 6, 60); }, q * 350); toast('ALL VAULTS CRACKED! You are master thieves!', 6); break;
      case 'hurt': { const p = S.p[e.a]; SFX.hurt(); addShake(0.55); burst(p.x, p.y + 1, 16, 8, 1, 0.3, 0.2, 0.5, 8); break; }
      case 'fall': SFX.fall(); addShake(0.25); toast('Splash! Back to checkpoint (-4s)', 1.5); break;
      case 'timeout': SFX.alarm(); addShake(0.7); toast('ALARM! Time is up - retry the vault', 2.2); break;
      case 'lost': toast('Out of retries - press R to try again', 6); break;
      case 'thud': SFX.thud(); burst(e.a, e.b + 0.1, 5, 2.5, 0.7, 0.75, 0.9, 0.35, 4); break;
      case 'respawnObj': burst(e.a, e.b + 0.5, 12, 4, 0.6, 0.8, 1, 0.5, 2); break;
      case 'cp': toast('Checkpoint!', 1.0); break;
      case 'stage': buildStageVisuals(); if (e.a > 0) { toast('VAULT ' + (e.a + 1) + ': ' + S.st.name, 2.4); } else { toast(S.st.name + ' - crack the vault!', 3.2); } break;
    }
  }
  EV.length = 0;
}

// ---- frame update ----
const camP = new THREE.Vector3(10, 6, 28), camT = new THREE.Vector3(10, 3, 0);
let acc = 0, last = performance.now(), T = 0;
function worldViz(dt, t) {
  for (let i = 0; i < S.crates.length; i++) { const c = S.crates[i], m = viz.crates[i]; m.position.set(c.x, c.y + c.h / 2, 0); }
  for (let i = 0; i < S.keys.length; i++) {
    const k = S.keys[i], m = viz.keys[i];
    m.visible = !k.taken; m.position.set(k.x, k.y + 0.3, 0); m.rotation.z = Math.sin(t * 2 + i) * 0.15 + k.vx * 0.04; m.rotation.y = t * 1.2;
  }
  for (let i = 0; i < viz.doors.length; i++) {
    const v = viz.doors[i], d = v.d;
    d.prog += ((d.open ? 1 : 0) - d.prog) * Math.min(1, dt * 5);
    const e = d.prog > 0.995 ? 1 : d.prog, hh = Math.max(0.001, 1 - e);
    v.g.scale.y = hh; v.g.position.y = d.y + d.h - d.h * hh / 2; v.g.visible = hh > 0.02;
    if (v.wheel) {
      v.wheel.rotation.z += dt * (d.charge > 0 ? 4 + d.charge * 14 : 0.3);
      const f = Math.min(1, d.charge / PR.vaultCharge);
      v.bar.scale.x = Math.max(0.001, f); v.bar.position.x = -1.15 * (1 - f); v.bar.material.color.setRGB(1 - f * 0.7, 0.4 + f * 0.6, 0.3);
      v.bar.visible = f > 0.01 && !d.open;
      if (d.charge > 0 && Math.random() < 0.5) emit(d.x + d.w / 2 + (Math.random() - 0.5) * 1.5, d.y + Math.random() * d.h, 1.0, 0, 3, 0, 0.5, 0.4, 0.7, 1.0, 0);
    }
  }
  for (let i = 0; i < viz.saws.length; i++) { const s = S.saws[i], v = viz.saws[i]; v.g.position.set(s.x, s.y, 0); v.disk.rotation.y = s.ang; v.disk2.rotation.y = -s.ang * 0.7; }
  for (let i = 0; i < viz.coins.length; i++) {
    const c = S.coins[i], v = viz.coins[i]; if (c.taken) continue;
    v.g.position.y = c.y + Math.sin(t * 3 + i) * 0.12; v.g.rotation.y = t * 2.2 + i;
  }
  const ch = viz.chest;
  if (ch) {
    ch.glow.visible = !S.chest.open; const gs = 4.3 + Math.sin(t * 4) * 0.7; ch.glow.scale.set(gs, gs, 1);
    if (!ch.act && S.chest.open) { ch.lid.rotation.x = Math.max(-1.9, ch.lid.rotation.x - dt * 5); }
    if (!S.chest.open && !ch.glb) ch.lid.rotation.x = 0;
    ch.g.position.y = S.chest.y + (S.chest.open ? 0 : Math.sin(t * 2.5) * 0.05);
  }
  for (let i = 0; i < viz.loot.length; i++) {
    const L = viz.loot[i]; if (L.life <= 0) continue;
    L.life -= dt; L.vy -= 22 * dt; L.g.position.x += L.vx * dt; L.g.position.y += L.vy * dt; L.g.rotation.y += L.spin * dt; L.g.rotation.x += L.spin * 0.5 * dt;
    if (L.g.position.y < S.chest.y + 0.3 && L.vy < 0) { L.vy = Math.abs(L.vy) * 0.45; L.vx *= 0.7; }
    if (L.life < 0.5) L.g.scale.setScalar(Math.max(0.01, L.life * 2));
    if (L.life <= 0) L.g.visible = false;
  }
}
function updateCamera(dt, t) {
  const a = S.p[0], b = S.p[1];
  const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2, sep = Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y) * 1.6);
  const w = S.st.width || 70;
  const dist = clamp(15.5 + sep * 0.5, 17.5, 38);
  let tx = clamp(cx + (a.face + b.face) * 0.8, 9, w - 9), ty = Math.max(3.2, cy + 2.2);
  camT.x += (tx - camT.x) * Math.min(1, dt * 3.2); camT.y += (ty - camT.y) * Math.min(1, dt * 3.2);
  camP.x += (camT.x - camP.x) * Math.min(1, dt * 5); camP.y += (camT.y + 2.6 - camP.y) * Math.min(1, dt * 3.5); camP.z += (dist - camP.z) * Math.min(1, dt * 2.2);
  shake = Math.max(0, shake - dt * 2.6);
  const sx = Math.sin(t * 61) * shake * 0.35, sy = Math.cos(t * 53) * shake * 0.3;
  camera.position.set(camP.x + sx, camP.y + sy, camP.z);
  camera.lookAt(camT.x + sx * 0.5, camT.y + 0.6 + sy * 0.5, 0);
  sun.position.set(camT.x - 14, 26, 22); sun.target.position.set(camT.x, 0, 0); sun.target.updateMatrixWorld();
  rim.position.set(camT.x + 10, 12, 10);
  bg.position.x = camT.x * 0.82; bg.position.y = camT.y * 0.3 - 2;
}
function animateBg(t) {
  polaris.material.opacity = 0.8 + Math.sin(t * 1.3) * 0.2; const ps = 15 + Math.sin(t * 1.7) * 2; polaris.scale.set(ps, ps, 1);
  for (let k = 0; k < auroras.length; k++) {
    const m = auroras[k], pa = m.geometry.attributes.position;
    for (let i = 0; i <= 40; i++) { const y = Math.sin(i * 0.35 + t * (0.5 + k * 0.2) + k) * 2.4; pa.setY(i, 8 + y); pa.setY(i + 41, -8 + y * 1.4); }
    pa.needsUpdate = true;
  }
  for (let i = 0; i < bgRings.length; i++) { const r = bgRings[i]; r.rotation.z = t * 0.2 * (i % 2 ? 1 : -1) + i; r.rotation.x = Math.sin(t * 0.3 + i) * 0.5; }
  stars.rotation.z = Math.sin(t * 0.02) * 0.05;
}
function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000; last = now; if (!(dt > 0)) dt = 0.016; dt = Math.min(dt, 0.05);
  T += dt;
  pollInputs();
  ctl.idle += dt;
  if (!ctl.seenP1 && !ctl.p1Auto && ctl.idle > 6) { ctl.p1Auto = true; toast('DEMO: AI plays P1 - press any P1 key to join', 3); }
  acc += dt; let n = 0;
  while (acc >= DT && n < 12) { composeInputs(DT); stepSim(DT, insBuf); acc -= DT; n++; }
  if (n >= 12) acc = 0;
  handleEvents(T);
  if (toastT > 0) toastT -= dt;
  worldViz(dt, T);
  updateActor(0, dt, T); updateActor(1, dt, T);
  for (let i = 0; i < mixers.length; i++) mixers[i].update(dt);
  drawField(T);
  updateParticles(dt); updatePops(dt);
  updateCamera(dt, T); animateBg(T);
  if (humG) { let st = 0; for (let i = 0; i < S.links.length; i++) st = Math.max(st, S.links[i].f); humG.gain.value += ((0.012 + st * 0.07) - humG.gain.value) * 0.2; hum.frequency.value = 58 + st * 50; }
  updateHud();
  renderer.render(scene, camera);
}
buildStageVisuals();
updateHud();
requestAnimationFrame(frame);
