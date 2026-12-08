// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
// MIT License - Wishsmith
// Polaris Magnet Vault (magnet_heist_duo) - dual-target co-op kit.
// P1 (anim_hero_knight) carries a North (+) magnet, P2 (anim_hero_wizard) a South (-) magnet.
// Space / Enter toggle PULL / PUSH. Magnets yank crates and keys, fling the partner across chasms, and
// P2's pull pries vault doors open. Same fixed-step (1/120 s) magnet physics in the web and Godot builds.
// Exports: buildPassport(recipe), buildWeb(recipe), buildGodot(recipe). Zero imports.

const DEFAULT_PARAMS = {"gravity":28,"moveSpeed":7,"accelGround":70,"accelAir":30,"friction":60,"airDrag":2,"overDrag":0.5,"jumpVel":11.6,"jumpCut":70,"fallMax":30,"coyote":0.1,"jumpBuffer":0.12,"playerW":0.8,"playerH":1.7,"crateSize":0.9,"crateMass":1.6,"keyMass":0.6,"crateFriction":14,"lives":3,"comboMax":8,"comboTime":3,"fallPenalty":4,"flingMin":3,"flingDist":4,"scoreFling":250,"scoreUnlock":300,"scoreVault":400,"scoreChest":1000,"scoreCoin":100,"scoreTimeBonus":4,"coinR":1,"keyReachX":1.8,"vaultRange":5.5,"vaultCharge":1,"clearDelay":3,"magnet":{"k":620,"soft":1.2,"cap":26,"range":11,"groundK":0.12,"damp":3,"dampRange":5,"vmax":18,"p1":{"body":0.9,"crate":1,"key":1.3},"p2":{"body":1,"crate":0.3,"key":0.2}},"stages":[{"name":"Lodestone Lobby","time":120,"width":66,"spawn":[[2,0],[0.5,0]],"plats":[[-6,-4,22,4],[21,-4,16,4],[37,-4,26,6.6],[63,-4,3,16],[-8,-4,2,16],[42,5.6,3,0.5]],"doors":[[52,2.6,0.8,6,"key"],[58,2.6,0.9,6,"vault"]],"crates":[[28,0]],"keys":[[43.5,6.1,0]],"saws":[[46,3.2,49.5,3.2,3.6,0,0.6]],"coins":[[5,1.2],[8,1.2],[11,1.2],[18.5,3.4],[24,1.2],[31,1.2],[34,1.2],[39.5,4],[41.5,4],[46,5.2],[49,4.2],[55,4],[60,4]],"chest":[61.2,2.6],"cps":[[22.5,0],[38.5,2.6]],"ai1":[{"if":[["d1",">",0.5]],"do":{"go":61.2}},{"if":[["d0",">",0.5]],"do":{"go":56,"mode":"pull"}},{"if":[["ax",">",38.2],["kx0",">",44],["ky0","<",4.6]],"do":{"go":50.4,"mode":"pull"}},{"if":[["ax",">",38.2],["kt0","<",0.5],["kx0","<",37.8],["ky0","<",3.5]],"do":{"go":38.3,"mode":"pull"}},{"if":[["ax",">",38.2],["py","<",1.5]],"do":{"go":38.8,"mode":"pull"}},{"if":[["ax",">",38.2]],"do":{"go":44.8,"mode":"pull"}},{"if":[["ay","<",1],["ax",">",30],["px",">",38.2]],"do":{"go":38.2,"jump":true}},{"if":[["cx0","<",35.4],["ax",">","cx0"]],"do":{"goF":"cx0","off":-1,"hop":false,"mode":"pull"}},{"if":[["cx0","<",35.4],["ax",">",17]],"do":{"go":38,"hop":false,"mode":"pull"}},{"do":{"go":40,"jumpAt":15.8,"jr":0.3,"mode":"pull"}}],"ai2":[{"if":[["d1",">",0.5]],"do":{"go":61.2}},{"if":[["d0",">",0.5]],"do":{"go":56.2,"mode":"pull"}},{"if":[["ax",">",38.2],["px",">",38.2]],"do":{"follow":-4.5,"mode":"pull"}},{"if":[["ax",">",38.2]],"do":{"go":39.2,"mode":"pull"}},{"if":[["px",">",38.2],["ay","<",1.5]],"do":{"go":38,"mode":"pull"}},{"do":{"follow":-2,"mode":"push"}}]},{"name":"Chasm Crossing","time":140,"width":76,"spawn":[[2,0],[0.5,0]],"plats":[[-6,-4,22,4],[27,-4,19,4],[46.8,-4,5.2,4],[58,-4,18,4],[76,-4,3,16],[-8,-4,2,16],[33,5,3,0.5]],"doors":[[46.4,0,0.8,6,"key"],[67,0,0.9,6,"vault"]],"crates":[[29,0],[44,0]],"keys":[[34.5,5.5,0]],"saws":[[30.5,0.6,35,0.6,3,0,0.6],[38,0.6,43,0.6,3.4,0.5,0.6]],"coins":[[5,1.2],[9,1.2],[13,1.2],[18,3.6],[21.5,4.4],[25,3.6],[29,1.2],[37,1.2],[41,1.2],[44,1.2],[49,1.2],[53,3.8],[57,4.4],[60,3.6],[64,1.2],[70,1.2]],"chest":[72.5,0],"cps":[[28,0],[47.6,0]],"ai1":[{"if":[["d1",">",0.5]],"do":{"go":72.5}},{"if":[["ax",">",57.5]],"do":{"go":58.8,"mode":"pull"}},{"if":[["d0",">",0.5],["ax",">",46.8],["px","<",48.5]],"do":{"go":50.4,"mode":"pull"}},{"if":[["d0",">",0.5]],"do":{"go":59,"jumpAt":51.4,"jr":0.3,"mode":"pull"}},{"if":[["ax",">",27],["kt0","<",0.5],["kx0",">",36.8],["ky0","<",3]],"do":{"go":45.2,"mode":"pull"}},{"if":[["ax",">",27],["kt0","<",0.5]],"do":{"go":38.5,"mode":"pull"}},{"do":{"go":40,"jumpAt":15.6,"jr":0.3,"mode":"pull"}}],"ai2":[{"if":[["d1",">",0.5]],"do":{"go":72.5}},{"if":[["d0",">",0.5],["ax",">",57.5]],"do":{"go":63,"mode":"pull"}},{"if":[["d0",">",0.5],["px",">",57.5]],"do":{"go":64,"jumpAt":51.4,"jr":0.3,"mode":"push"}},{"if":[["d0",">",0.5]],"do":{"follow":-2,"mode":"push"}},{"if":[["ax",">",27],["px",">",27]],"do":{"follow":-3.5,"mode":"push"}},{"if":[["ax","<",16.5],["px",">",28]],"do":{"go":40,"jumpAt":15.6,"jr":0.3,"mode":"push"}},{"do":{"follow":-2,"mode":"push"}}]},{"name":"Saw Gallery Heist","time":160,"width":80,"spawn":[[2,0],[0.5,0]],"plats":[[-6,-4,16,4],[21,-4,11,4],[32,-4,4,6],[38,-4,4,8],[44,-4,6,10],[57,-4,19,10],[76,-4,3,22],[-8,-4,2,16],[45,9.6,3,0.5]],"doors":[[62,6,0.8,6,"key"],[68,6,0.9,6,"vault"]],"crates":[[24,0],[40,4]],"keys":[[46.5,10.1,0]],"saws":[[26,0.6,30.5,0.6,2.8,0,0.6],[32.7,2.6,35.3,2.6,2.2,0.2,0.6],[38.7,4.6,41.3,4.6,2.6,0.5,0.6],[59,6.6,61,6.6,2.4,0.3,0.6]],"coins":[[4,1.2],[8,1.2],[15.5,4.2],[24,3.2],[29,1.2],[34,3.4],[40,5.4],[46,7.4],[47.5,8.2],[53.5,9.6],[59,7.8],[64,7.2],[70,7.2],[73,7.2]],"chest":[72.5,6],"cps":[[22,0],[33,2],[45,6],[58,6]],"ai1":[{"if":[["d1",">",0.5]],"do":{"go":72.5}},{"if":[["ax",">",57.5],["d0","<",0.5]],"do":{"go":58.8,"mode":"pull"}},{"if":[["ax",">",57.5]],"do":{"go":64.5,"mode":"pull"}},{"if":[["ax",">",44],["kt0","<",0.5],["kx0","<",48.2]],"do":{"go":49.2,"mode":"pull"}},{"if":[["ax",">",44],["px","<",46]],"do":{"go":49,"mode":"pull"}},{"if":[["ax",">",44]],"do":{"go":59,"jumpAt":49.5,"jr":0.3,"mode":"pull"}},{"if":[["ax",">",20]],"do":{"go":49,"edge":true,"mode":"pull"}},{"do":{"go":30,"jumpAt":9.5,"jr":0.3,"mode":"pull"}}],"ai2":[{"if":[["d1",">",0.5]],"do":{"go":72.5}},{"if":[["ax",">",57.5],["d0",">",0.5]],"do":{"go":64.5,"mode":"pull"}},{"if":[["ax",">",57.5]],"do":{"follow":-4,"mode":"push"}},{"if":[["px",">",57.5],["ax",">",44]],"do":{"go":59,"jumpAt":49.5,"jr":0.3,"mode":"push"}},{"if":[["ax",">",44]],"do":{"follow":-2,"mode":"push"}},{"if":[["px",">",32],["ax",">",20]],"do":{"go":49,"edge":true,"mode":"push"}},{"if":[["ax","<",10.5],["px",">",21]],"do":{"go":30,"jumpAt":9.5,"jr":0.3,"mode":"push"}},{"do":{"follow":-2,"mode":"push"}}]}]};

const WEB_HTML = String.raw`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="wishsmith-kid-safe" content="true">
<title>__TITLE__</title>
<link rel="icon" href="data:,">
<style>
html, body { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; background: #05060f; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; }
#stage { position: absolute; left: 50%; top: 50%; width: 1280px; height: 720px; margin: -360px 0 0 -640px; transform-origin: 50% 50%; }
#game-canvas { display: block; width: 1280px; height: 720px; background: #0b1026; }
.hud { position: absolute; box-sizing: border-box; color: #f1f5f9; background: rgba(10, 12, 32, 0.78); border: 2px solid rgba(125, 211, 252, 0.55); border-radius: 12px; padding: 4px 12px; line-height: 1.25; white-space: nowrap; overflow: hidden; pointer-events: none; }
#hud-tl { left: 16px; top: 12px; width: 372px; height: 56px; }
#hud-tl .t { font-size: 17px; font-weight: 800; color: #fde68a; letter-spacing: 1px; }
#hud-tl .s { font-size: 12.5px; color: #bae6fd; }
#hud-tl .lv { color: #fb7185; }
#sub-box { left: 404px; top: 12px; width: 472px; height: 56px; display: flex; align-items: center; justify-content: center; font-size: 16px; font-weight: 700; color: #fef08a; text-align: center; }
#score-box { left: 892px; top: 12px; width: 372px; height: 56px; display: flex; align-items: center; justify-content: flex-end; font-size: 24px; font-weight: 800; color: #fde047; border-color: rgba(251, 191, 36, 0.8); }
#score-box .cb { color: #67e8f9; margin-left: 10px; }
#hint-box { left: 180px; top: 672px; width: 904px; height: 36px; display: flex; align-items: center; justify-content: center; font-size: 13px; color: #e2e8f0; }
</style>
<script>
(function () {
  if (window.__WISHSMITH_PASSPORT__) return;
  window.__WISHSMITH_PASSPORT__ = {
    schema: 'wishsmith.passport_runtime/1', game_id: '__ID__', genre: '__GENRE__',
    getState: function () { return { score: 0, phase: 'loading', time: 0, ai_helper: true, p1: { x: 0, y: 0, z: 0 }, p2: { x: 0, y: 0, z: 0 } }; },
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
<div id="sub-box" class="hud" data-hud="true"></div>
<div id="score-box" class="hud" data-hud="true"></div>
<div id="hint-box" class="hud" data-hud="true"></div>
</div>
<script type="module" src="./game.js"></script>
</body>
</html>
`;

const WEB_JS = String.raw`// MIT License - Wishsmith
// Polaris Magnet Vault - generated web game (Three.js). Deterministic 1/120 s magnet sim + juicy 3D view.
import * as THREE from './toybox_juice/vendor/three.module.js';
import { GLTFLoader } from './toybox_juice/vendor/GLTFLoader.js';
import * as SkeletonUtils from './toybox_juice/vendor/SkeletonUtils.js';

const RECIPE = __RECIPE_JSON__;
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
`;

const GD_MAIN = String.raw`extends Node3D
# MIT License - Wishsmith
## Polaris Magnet Vault - North/South magnet co-op heist (Godot 4.4). Same 1/120 s magnet sim as the web build.
## P1 (knight, North +) and P2 (wizard, South -) toggle PULL/PUSH with Space / Enter.

const RECIPE_JSON: String = """__RECIPE_JSON__"""
const DT: float = 1.0 / 120.0

class Rect extends RefCounted:
	var x: float = 0.0
	var y: float = 0.0
	var w: float = 1.0
	var h: float = 1.0
	var kind: String = ""
	var open: bool = false
	var prog: float = 0.0
	var charge: float = 0.0
	var near: bool = false

class Body extends RefCounted:
	var x: float = 0.0
	var y: float = 0.0
	var w: float = 0.9
	var h: float = 0.9
	var m: float = 1.0
	var vx: float = 0.0
	var vy: float = 0.0
	var ground: bool = false
	var wall: bool = false
	var ox: float = 0.0
	var oy: float = 0.0
	var idx: int = 0
	var mode: int = 1
	var stun: float = 0.0
	var inv: float = 0.0
	var coyote: float = 0.0
	var jump_buf: float = 0.0
	var jump_held: bool = false
	var face: int = 1
	var assist: float = 0.0
	var take_x: float = 0.0
	var was_ground: bool = true
	var ai_j: bool = false
	var ai_cool: float = 0.0
	var air: float = 0.0
	var door: int = 0
	var taken: bool = false

class Inp extends RefCounted:
	var dir: int = 0
	var jump: bool = false
	var toggle: bool = false

class Actor extends RefCounted:
	var root: Node3D
	var pivot: Node3D
	var fb: Node3D
	var mag: Node3D
	var aura: MeshInstance3D
	var light: OmniLight3D
	var label: Label3D
	var body: CharacterBody3D = null
	var label_txt: String = ""
	var anim: AnimationPlayer = null
	var clips: Dictionary = {}
	var cur: String = ""
	var has_glb: bool = false
	var sx: float = 1.0
	var sy: float = 1.0

# ---- params (recipe.params) ----
var P: Dictionary = {}
var M: Dictionary = {}
var stages: Array = []
var pv_gravity: float = 28.0
var pv_move: float = 7.0
var pv_acc_ground: float = 70.0
var pv_acc_air: float = 30.0
var pv_friction: float = 60.0
var pv_air_drag: float = 2.0
var pv_over_drag: float = 0.5
var pv_jump_vel: float = 11.6
var pv_jump_cut: float = 70.0
var pv_fall_max: float = 30.0
var pv_coyote: float = 0.1
var pv_jump_buffer: float = 0.12
var pv_pw: float = 0.8
var pv_ph: float = 1.7
var pv_crate_size: float = 0.9
var pv_crate_mass: float = 1.6
var pv_key_mass: float = 0.6
var pv_crate_friction: float = 14.0
var pv_lives: int = 3
var pv_combo_max: int = 8
var pv_combo_time: float = 3.0
var pv_fall_penalty: float = 4.0
var pv_fling_min: float = 3.0
var pv_fling_dist: float = 4.0
var pv_sc_fling: float = 250.0
var pv_sc_unlock: float = 300.0
var pv_sc_vault: float = 400.0
var pv_sc_chest: float = 1000.0
var pv_sc_coin: float = 100.0
var pv_sc_time: float = 4.0
var pv_coin_r: float = 1.0
var pv_key_reach: float = 1.8
var pv_vault_range: float = 5.5
var pv_vault_charge: float = 1.0
var pv_clear_delay: float = 3.0
var m_k: float = 620.0
var m_soft: float = 1.2
var m_cap: float = 26.0
var m_range: float = 11.0
var m_ground_k: float = 0.12
var m_damp: float = 3.0
var m_damp_range: float = 5.0
var m_vmax: float = 18.0
var g_body: Array = [0.9, 1.0]
var g_crate: Array = [1.0, 0.3]
var g_key: Array = [1.3, 0.2]
var ma_f: float = 0.0
var ma_ux: float = 0.0
var ma_uy: float = 0.0
var ma_d: float = 0.0

# ---- sim state ----
var st: Dictionary = {}
var s_stage: int = 0
var s_score: int = 0
var s_combo: int = 1
var s_combo_t: float = 0.0
var s_lives: int = 3
var s_phase: String = "play"
var s_phase_t: float = 0.0
var s_time: float = 0.0
var s_total: float = 0.0
var s_time_left: float = 0.0
var s_cp: int = -1
var s_flings: int = 0
var s_unlocks: int = 0
var s_coins_got: int = 0
var plats: Array = []
var doors: Array = []
var solids: Array = []
var crates: Array = []
var keys_arr: Array = []
var saws: Array = []
var coins: Array = []
var chest_x: float = 0.0
var chest_y: float = 0.0
var chest_open: bool = false
var pl: Array = []
var links: Array = []
var events: Array = []
var ai_inp: Array = []
var ins: Array = []

# ---- view / input state ----
var sfx = null
var cam: Camera3D
var sun: DirectionalLight3D
var stage_root: Node3D
var actors: Array = []
var field_mesh: ImmediateMesh
var field_inst: MeshInstance3D
var hud_title: Label
var hud_sub: Label
var hud_score: Label
var hud_hint: Label
var toast_text: String = ""
var toast_t: float = 0.0
var ai_on: bool = true
var p1_auto: bool = false
var seen_p1: bool = false
var seen_p2: bool = false
var idle_t: float = 0.0
var acc: float = 0.0
var view_t: float = 0.0
var shake: float = 0.0
var cam_t: Vector3 = Vector3(10, 3, 0)
var cam_p: Vector3 = Vector3(10, 6, 20)
var prev_keys: Dictionary = {}
var pend_toggle: Array = [false, false]
var hin: Array = []
var bark_player: AudioStreamPlayer
var bark_at: Dictionary = {}
var particles: Array = []
var part_head: int = 0
var pops: Array = []
var pop_head: int = 0
var v_crates: Array = []
var v_keys: Array = []
var v_doors: Array = []
var v_saws: Array = []
var v_coins: Array = []
var v_chest: Node3D
var v_chest_lid: Node3D
var v_chest_anim: AnimationPlayer = null
var v_loot: Array = []
var loot_vel: Array = []
var loot_life: Array = []
var dbg: bool = false
var dbg_frames: int = 0
var bg_rings: Array = []
var mat_gold: StandardMaterial3D
var mat_steel: StandardMaterial3D
var mat_dark: StandardMaterial3D

const POLE_COLORS: Array = [Color(1.0, 0.32, 0.22), Color(0.25, 0.55, 1.0)]

func _pf(d: Dictionary, key: String, def: float) -> float:
	return float(d.get(key, def))

func _cache_params() -> void:
	pv_gravity = _pf(P, "gravity", 28.0)
	pv_move = _pf(P, "moveSpeed", 7.0)
	pv_acc_ground = _pf(P, "accelGround", 70.0)
	pv_acc_air = _pf(P, "accelAir", 30.0)
	pv_friction = _pf(P, "friction", 60.0)
	pv_air_drag = _pf(P, "airDrag", 2.0)
	pv_over_drag = _pf(P, "overDrag", 0.5)
	pv_jump_vel = _pf(P, "jumpVel", 11.6)
	pv_jump_cut = _pf(P, "jumpCut", 70.0)
	pv_fall_max = _pf(P, "fallMax", 30.0)
	pv_coyote = _pf(P, "coyote", 0.1)
	pv_jump_buffer = _pf(P, "jumpBuffer", 0.12)
	pv_pw = _pf(P, "playerW", 0.8)
	pv_ph = _pf(P, "playerH", 1.7)
	pv_crate_size = _pf(P, "crateSize", 0.9)
	pv_crate_mass = _pf(P, "crateMass", 1.6)
	pv_key_mass = _pf(P, "keyMass", 0.6)
	pv_crate_friction = _pf(P, "crateFriction", 14.0)
	pv_lives = int(_pf(P, "lives", 3.0))
	pv_combo_max = int(_pf(P, "comboMax", 8.0))
	pv_combo_time = _pf(P, "comboTime", 3.0)
	pv_fall_penalty = _pf(P, "fallPenalty", 4.0)
	pv_fling_min = _pf(P, "flingMin", 3.0)
	pv_fling_dist = _pf(P, "flingDist", 4.0)
	pv_sc_fling = _pf(P, "scoreFling", 250.0)
	pv_sc_unlock = _pf(P, "scoreUnlock", 300.0)
	pv_sc_vault = _pf(P, "scoreVault", 400.0)
	pv_sc_chest = _pf(P, "scoreChest", 1000.0)
	pv_sc_coin = _pf(P, "scoreCoin", 100.0)
	pv_sc_time = _pf(P, "scoreTimeBonus", 4.0)
	pv_coin_r = _pf(P, "coinR", 1.0)
	pv_key_reach = _pf(P, "keyReachX", 1.8)
	pv_vault_range = _pf(P, "vaultRange", 5.5)
	pv_vault_charge = _pf(P, "vaultCharge", 1.0)
	pv_clear_delay = _pf(P, "clearDelay", 3.0)
	M = P.get("magnet", {})
	m_k = _pf(M, "k", 620.0)
	m_soft = _pf(M, "soft", 1.2)
	m_cap = _pf(M, "cap", 26.0)
	m_range = _pf(M, "range", 11.0)
	m_ground_k = _pf(M, "groundK", 0.12)
	m_damp = _pf(M, "damp", 3.0)
	m_damp_range = _pf(M, "dampRange", 5.0)
	m_vmax = _pf(M, "vmax", 18.0)
	var p1: Dictionary = M.get("p1", {})
	var p2: Dictionary = M.get("p2", {})
	g_body = [_pf(p1, "body", 0.9), _pf(p2, "body", 1.0)]
	g_crate = [_pf(p1, "crate", 1.0), _pf(p2, "crate", 0.3)]
	g_key = [_pf(p1, "key", 1.3), _pf(p2, "key", 0.2)]

# ---- tiny helpers ----
func ev(type: String, a: Variant = 0, b: Variant = 0, c: Variant = 0) -> void:
	if events.size() < 96:
		events.append({"t": type, "a": a, "b": b, "c": c})

func approach(v: float, t: float, d: float) -> float:
	if v < t:
		return minf(t, v + d)
	return maxf(t, v - d)

func mk_body(x: float, y: float, w: float, h: float, m: float) -> Body:
	var b := Body.new()
	b.x = x
	b.y = y
	b.w = w
	b.h = h
	b.m = m
	b.ox = x
	b.oy = y
	return b

func mk_player(i: int, x: float, y: float) -> Body:
	var p: Body = mk_body(x, y, pv_pw, pv_ph, 1.0)
	p.idx = i
	p.take_x = x
	return p

func ovl(a: Body, r: Rect) -> bool:
	return a.x + a.w * 0.5 > r.x and a.x - a.w * 0.5 < r.x + r.w and a.y + a.h > r.y and a.y < r.y + r.h

func ovb(a: Body, b: Body) -> bool:
	return absf(a.x - b.x) < (a.w + b.w) * 0.5 and a.y + a.h > b.y and a.y < b.y + b.h

func rebuild_solids() -> void:
	solids = plats.duplicate()
	for d in doors:
		var dr: Rect = d
		if not dr.open:
			solids.append(dr)

func new_game() -> void:
	s_stage = 0
	s_score = 0
	s_combo = 1
	s_combo_t = 0.0
	s_lives = pv_lives
	s_phase = "play"
	s_phase_t = 0.0
	s_time = 0.0
	s_total = 0.0
	s_flings = 0
	s_unlocks = 0
	s_coins_got = 0
	load_stage(0)

func _arr_f(a: Array, i: int, def: float) -> float:
	if i < a.size():
		return float(a[i])
	return def

func load_stage(si: int) -> void:
	st = stages[si]
	s_stage = si
	s_phase = "play"
	s_phase_t = 0.0
	s_time = 0.0
	s_time_left = float(st.get("time", 120.0))
	s_cp = -1
	plats = []
	for a in st.get("plats", []):
		var pa: Array = a
		var r := Rect.new()
		r.x = _arr_f(pa, 0, 0.0)
		r.y = _arr_f(pa, 1, 0.0)
		r.w = _arr_f(pa, 2, 1.0)
		r.h = _arr_f(pa, 3, 1.0)
		plats.append(r)
	doors = []
	for a in st.get("doors", []):
		var da: Array = a
		var d := Rect.new()
		d.x = _arr_f(da, 0, 0.0)
		d.y = _arr_f(da, 1, 0.0)
		d.w = _arr_f(da, 2, 1.0)
		d.h = _arr_f(da, 3, 1.0)
		d.kind = str(da[4]) if da.size() > 4 else "key"
		doors.append(d)
	crates = []
	for a in st.get("crates", []):
		var ca: Array = a
		crates.append(mk_body(_arr_f(ca, 0, 0.0), _arr_f(ca, 1, 0.0), pv_crate_size, pv_crate_size, pv_crate_mass))
	keys_arr = []
	for a in st.get("keys", []):
		var ka: Array = a
		var kb: Body = mk_body(_arr_f(ka, 0, 0.0), _arr_f(ka, 1, 0.0), 0.5, 0.5, pv_key_mass)
		kb.door = int(_arr_f(ka, 2, 0.0))
		keys_arr.append(kb)
	saws = []
	for a in st.get("saws", []):
		var sa: Array = a
		saws.append({"ax": _arr_f(sa, 0, 0.0), "ay": _arr_f(sa, 1, 0.0), "bx": _arr_f(sa, 2, 0.0), "by": _arr_f(sa, 3, 0.0),
			"per": _arr_f(sa, 4, 3.0), "ph": _arr_f(sa, 5, 0.0), "r": _arr_f(sa, 6, 0.6), "x": _arr_f(sa, 0, 0.0), "y": _arr_f(sa, 1, 0.0), "ang": 0.0})
	coins = []
	for a in st.get("coins", []):
		var oa: Array = a
		coins.append({"x": _arr_f(oa, 0, 0.0), "y": _arr_f(oa, 1, 0.0), "taken": false})
	var cha: Array = st.get("chest", [0.0, 0.0])
	chest_x = _arr_f(cha, 0, 0.0)
	chest_y = _arr_f(cha, 1, 0.0)
	chest_open = false
	var sp: Array = st.get("spawn", [[2.0, 0.0], [0.5, 0.0]])
	var s0: Array = sp[0]
	var s1: Array = sp[1]
	pl = [mk_player(0, _arr_f(s0, 0, 2.0), _arr_f(s0, 1, 0.0)), mk_player(1, _arr_f(s1, 0, 0.5), _arr_f(s1, 1, 0.0))]
	links = []
	rebuild_solids()
	ev("stage", si)

func resolve_x(b: Body) -> void:
	b.wall = false
	for s in solids:
		var r: Rect = s
		if not ovl(b, r):
			continue
		if b.vx > 0.0 or (b.vx == 0.0 and b.x < r.x + r.w * 0.5):
			b.x = r.x - b.w * 0.5
		else:
			b.x = r.x + r.w + b.w * 0.5
		b.vx = 0.0
		b.wall = true

func resolve_y(b: Body) -> void:
	for s in solids:
		var r: Rect = s
		if not ovl(b, r):
			continue
		if b.vy <= 0.0:
			b.y = r.y + r.h
			b.ground = true
		else:
			b.y = r.y - b.h
		b.vy = 0.0

func mag_acc(sx: float, sy: float, tx: float, ty: float, gain: float) -> float:
	var dx: float = sx - tx
	var dy: float = sy - ty
	var d2: float = dx * dx + dy * dy
	var d: float = sqrt(d2)
	if d > m_range or d < 0.001:
		ma_f = 0.0
		return 0.0
	var f: float = m_k / (d2 + m_soft * m_soft)
	if f > m_cap:
		f = m_cap
	f *= clampf((m_range - d) / (m_range * 0.35), 0.0, 1.0) * gain
	ma_f = f
	ma_ux = dx / d
	ma_uy = dy / d
	ma_d = d
	return f

func pull_on(t: Body, tcy: float, si: int, mode: int, gain: float, mass: float, dt: float, kind: String, idx: int) -> void:
	var src: Body = pl[si]
	var f: float = mag_acc(src.x, src.y + src.h * 0.55, t.x, tcy, gain)
	if f <= 0.01:
		return
	var a: float = f / mass * float(mode)
	if kind == "p":
		var tg: float = m_ground_k if t.ground else 1.0
		var sg: float = 1.0 if src.ground else m_ground_k
		a *= tg * sg
	t.vx += ma_ux * a * dt
	t.vy += ma_uy * a * dt
	if mode > 0 and ma_d < m_damp_range:
		var k: float = exp(-m_damp * (1.0 - ma_d / m_damp_range) * dt)
		t.vx *= k
		t.vy = t.vy * (k * 0.5 + 0.5)
	var sp: float = sqrt(t.vx * t.vx + t.vy * t.vy)
	if sp > m_vmax:
		t.vx *= m_vmax / sp
		t.vy *= m_vmax / sp
	if kind == "p" and not t.ground:
		t.assist += f / mass * dt
	if links.size() < 24:
		links.append({"s": si, "k": kind, "i": idx, "f": f / m_cap, "mode": mode, "x": t.x, "y": tcy})

func apply_magnets(dt: float) -> void:
	for si in range(2):
		var src: Body = pl[si]
		var o: Body = pl[1 - si]
		pull_on(o, o.y + o.h * 0.5, si, src.mode, float(g_body[si]), 1.0, dt, "p", 1 - si)
		for c in range(crates.size()):
			var cr: Body = crates[c]
			pull_on(cr, cr.y + cr.h * 0.5, si, src.mode, float(g_crate[si]), cr.m, dt, "c", c)
		for k in range(keys_arr.size()):
			var ky: Body = keys_arr[k]
			if not ky.taken:
				pull_on(ky, ky.y + ky.h * 0.5, si, src.mode, float(g_key[si]), ky.m, dt, "k", k)

func step_player(i: int, dt: float, inp: Inp) -> void:
	var p: Body = pl[i]
	p.stun = maxf(0.0, p.stun - dt)
	p.inv = maxf(0.0, p.inv - dt)
	var dir: int = 0 if p.stun > 0.0 else inp.dir
	if inp.toggle:
		p.mode = -p.mode
		ev("toggle", i, p.mode)
	if dir != 0:
		p.face = dir
	if dir != 0:
		if absf(p.vx) > pv_move and float(dir) * p.vx > 0.0:
			p.vx *= exp(-pv_over_drag * dt)
		else:
			p.vx = approach(p.vx, float(dir) * pv_move, (pv_acc_ground if p.ground else pv_acc_air) * dt)
	elif p.stun <= 0.0:
		p.vx = approach(p.vx, 0.0, (pv_friction if p.ground else pv_air_drag) * dt)
	if inp.jump and not p.jump_held and p.stun <= 0.0:
		p.jump_buf = pv_jump_buffer
	p.jump_held = inp.jump
	p.jump_buf -= dt
	p.coyote = pv_coyote if p.ground else p.coyote - dt
	if p.jump_buf > 0.0 and p.coyote > 0.0:
		p.vy = pv_jump_vel
		p.ground = false
		p.coyote = 0.0
		p.jump_buf = 0.0
		p.take_x = p.x
		ev("jump", i)
	if not inp.jump and p.vy > 3.5:
		p.vy -= pv_jump_cut * dt
	p.vy = maxf(-pv_fall_max, p.vy - pv_gravity * dt)

func integrate_player(i: int, dt: float) -> void:
	var p: Body = pl[i]
	p.x += p.vx * dt
	resolve_x(p)
	for c in crates:
		var cr: Body = c
		if not ovb(p, cr):
			continue
		var dr: int = 1
		if p.vx != 0.0:
			dr = 1 if p.vx > 0.0 else -1
		else:
			dr = 1 if p.x < cr.x else -1
		if dr > 0:
			cr.x = p.x + p.w * 0.5 + cr.w * 0.5
		else:
			cr.x = p.x - p.w * 0.5 - cr.w * 0.5
		cr.vx = p.vx * 0.9
		resolve_x(cr)
		if ovb(p, cr):
			if dr > 0:
				p.x = cr.x - cr.w * 0.5 - p.w * 0.5
			else:
				p.x = cr.x + cr.w * 0.5 + p.w * 0.5
			p.vx = 0.0
			p.wall = true
	var pb: float = p.y
	p.y += p.vy * dt
	p.was_ground = p.ground
	p.ground = false
	resolve_y(p)
	if not p.ground:
		if p.was_ground:
			p.take_x = p.x
			p.air = 0.0
		p.air += dt
	for c in crates:
		var cr2: Body = c
		if not ovb(p, cr2):
			continue
		if p.vy <= 0.0 and pb >= cr2.y + cr2.h - 0.3:
			p.y = cr2.y + cr2.h
			p.vy = 0.0
			p.ground = true
		elif p.vy > 0.0:
			p.y = cr2.y - p.h
			p.vy = 0.0
	if p.ground and not p.was_ground:
		ev("land", i)
		if p.assist >= pv_fling_min and p.air >= 0.45 and absf(p.x - p.take_x) >= pv_fling_dist:
			s_flings += 1
			add_score(pv_sc_fling, p.x, p.y + 2.2, "FLING!")
			ev("fling", i)
	if p.ground:
		p.assist = 0.0

func step_body(b: Body, dt: float) -> void:
	if b.y < -9.0:
		b.x = b.ox
		b.y = b.oy
		b.vx = 0.0
		b.vy = 0.0
		ev("respawnObj", b.x, b.y)
	b.vy = maxf(-pv_fall_max, b.vy - pv_gravity * dt)
	if b.ground:
		b.vx = approach(b.vx, 0.0, pv_crate_friction * dt)
	else:
		b.vx *= exp(-0.2 * dt)
	b.x += b.vx * dt
	resolve_x(b)
	var was_g: bool = b.ground
	b.y += b.vy * dt
	b.ground = false
	resolve_y(b)
	if b.ground and not was_g and b.vy == 0.0 and b.m > 1.0:
		ev("thud", b.x, b.y)

func step_crates(dt: float) -> void:
	for c in crates:
		step_body(c, dt)
	for k in keys_arr:
		var kb: Body = k
		if not kb.taken:
			step_body(kb, dt)
	for a in range(crates.size()):
		for b in range(a + 1, crates.size()):
			var ca: Body = crates[a]
			var cb: Body = crates[b]
			if not ovb(ca, cb):
				continue
			var ox: float = (ca.w + cb.w) * 0.5 - absf(ca.x - cb.x)
			var oy: float = minf(ca.y + ca.h, cb.y + cb.h) - maxf(ca.y, cb.y)
			if oy < ox:
				var top: Body = ca if ca.y > cb.y else cb
				var low: Body = cb if ca.y > cb.y else ca
				top.y = low.y + low.h
				if top.vy < 0.0:
					top.vy = 0.0
				top.ground = true
			else:
				var s: float = -1.0 if ca.x < cb.x else 1.0
				ca.x += s * ox * 0.5
				cb.x -= s * ox * 0.5
				var v: float = (ca.vx + cb.vx) * 0.5
				ca.vx = v
				cb.vx = v

func add_score(n: float, x: float, y: float, label: String) -> void:
	var v: int = roundi(n * float(s_combo))
	s_score += v
	ev("pop", label + " +" + str(v), x, y)

func bump_combo() -> void:
	s_combo = mini(pv_combo_max, s_combo + 1)
	s_combo_t = pv_combo_time

func respawn(p: Body, penalty: bool) -> void:
	var cps: Array = st.get("cps", [])
	var c: Array
	if s_cp >= 0 and s_cp < cps.size():
		c = cps[s_cp]
	else:
		var sp: Array = st.get("spawn", [[2.0, 0.0], [0.5, 0.0]])
		c = sp[p.idx]
	p.x = _arr_f(c, 0, 0.0) + (-0.5 if p.idx == 0 else 0.5)
	p.y = _arr_f(c, 1, 0.0) + 0.2
	p.vx = 0.0
	p.vy = 0.0
	p.stun = 0.35
	p.inv = 1.0
	p.assist = 0.0
	if penalty:
		s_time_left = maxf(1.0, s_time_left - pv_fall_penalty)
		s_score = maxi(0, s_score - 100)
		s_combo = 1
		ev("fall", p.idx)

func saw_pos(s: Dictionary, t: float) -> void:
	var u: float = 0.5 - 0.5 * cos(6.2831853 * (t / float(s["per"]) + float(s["ph"])))
	s["x"] = float(s["ax"]) + (float(s["bx"]) - float(s["ax"])) * u
	s["y"] = float(s["ay"]) + (float(s["by"]) - float(s["ay"])) * u
	s["ang"] = t * 9.0

func step_world(dt: float) -> void:
	s_time += dt
	if s_combo_t > 0.0:
		s_combo_t -= dt
		if s_combo_t <= 0.0:
			s_combo = 1
	for sw in saws:
		saw_pos(sw, s_time)
		var sr: float = float(sw["r"])
		for i in range(2):
			var p: Body = pl[i]
			if p.inv > 0.0:
				continue
			var nx: float = clampf(float(sw["x"]), p.x - p.w * 0.5, p.x + p.w * 0.5)
			var ny: float = clampf(float(sw["y"]), p.y, p.y + p.h)
			var dx: float = float(sw["x"]) - nx
			var dy: float = float(sw["y"]) - ny
			if dx * dx + dy * dy < sr * sr:
				p.stun = 0.45
				p.inv = 1.3
				p.vx = (-1.0 if p.x < float(sw["x"]) else 1.0) * 8.0
				p.vy = 7.5
				p.ground = false
				p.assist = 0.0
				s_combo = 1
				s_score = maxi(0, s_score - 50)
				ev("hurt", i)
	for k in keys_arr:
		var ky: Body = k
		if ky.taken:
			continue
		if ky.door < 0 or ky.door >= doors.size():
			continue
		var d: Rect = doors[ky.door]
		if d.open:
			continue
		var kdx: float = ky.x - (d.x + d.w * 0.5)
		var kdy: float = (ky.y + 0.25) - (d.y + d.h * 0.5)
		if absf(kdx) < pv_key_reach and absf(kdy) < d.h * 0.5 + 0.5:
			ky.taken = true
			d.open = true
			s_unlocks += 1
			rebuild_solids()
			add_score(pv_sc_unlock, d.x, d.y + d.h + 0.5, "UNLOCKED!")
			bump_combo()
			ev("unlock", ky.door)
	var p2: Body = pl[1]
	for di in range(doors.size()):
		var vd: Rect = doors[di]
		if vd.kind != "vault" or vd.open:
			continue
		var vdx: float = (vd.x + vd.w * 0.5) - p2.x
		var vdy: float = (vd.y + vd.h * 0.5) - (p2.y + 0.8)
		var near: bool = sqrt(vdx * vdx + vdy * vdy) < pv_vault_range and p2.mode > 0
		if near:
			vd.charge = minf(pv_vault_charge, vd.charge + dt)
		else:
			vd.charge = maxf(0.0, vd.charge - dt * 0.7)
		vd.near = near
		if vd.charge >= pv_vault_charge:
			vd.open = true
			rebuild_solids()
			s_unlocks += 1
			add_score(pv_sc_vault, vd.x, vd.y + vd.h + 0.5, "VAULT OPEN!")
			bump_combo()
			ev("vault", di)
	if not chest_open:
		var vaults_open: bool = true
		for dd in doors:
			var dr: Rect = dd
			if dr.kind == "vault" and not dr.open:
				vaults_open = false
		if vaults_open:
			for i in range(2):
				var p: Body = pl[i]
				if absf(p.x - chest_x) < 1.5 and absf(p.y - chest_y) < 1.5:
					chest_open = true
					var bonus: int = roundi(s_time_left * pv_sc_time)
					s_score += bonus
					add_score(pv_sc_chest, chest_x, chest_y + 2.5, "LOOT!")
					ev("chest", i, bonus)
					s_phase = "won" if s_stage >= stages.size() - 1 else "clear"
					s_phase_t = 0.0
					ev(s_phase)
					break
	for c in range(coins.size()):
		var co: Dictionary = coins[c]
		if co["taken"]:
			continue
		for i in range(2):
			var p: Body = pl[i]
			var cdx: float = float(co["x"]) - p.x
			var cdy: float = float(co["y"]) - (p.y + p.h * 0.5)
			if cdx * cdx + cdy * cdy < pv_coin_r * pv_coin_r:
				co["taken"] = true
				s_coins_got += 1
				bump_combo()
				add_score(pv_sc_coin, float(co["x"]), float(co["y"]) + 0.6, "COIN")
				ev("coin", c, i)
				break
	var cps: Array = st.get("cps", [])
	for i in range(2):
		var p: Body = pl[i]
		if p.ground:
			for k in range(s_cp + 1, cps.size()):
				var cp: Array = cps[k]
				if p.x > _arr_f(cp, 0, 0.0) and absf(p.y - _arr_f(cp, 1, 0.0)) < 1.0:
					s_cp = k
					ev("cp", k)
		if p.y < -9.0:
			respawn(p, true)

func step_sim(dt: float, inputs: Array) -> void:
	links = []
	s_total += dt
	if s_phase == "clear":
		s_phase_t += dt
		if s_phase_t > pv_clear_delay:
			load_stage(s_stage + 1)
	elif s_phase == "timeout":
		s_phase_t += dt
		if s_phase_t > 2.0:
			if s_lives <= 0:
				s_phase = "lost"
				ev("lost")
			else:
				load_stage(s_stage)
	elif s_phase == "play":
		s_time_left -= dt
		if s_time_left <= 0.0:
			s_time_left = 0.0
			s_lives -= 1
			s_phase = "timeout"
			s_phase_t = 0.0
			ev("timeout", s_lives)
	var live: bool = s_phase != "lost"
	var idle := Inp.new()
	for i in range(2):
		step_player(i, dt, inputs[i] if live else idle)
	apply_magnets(dt)
	for i in range(2):
		integrate_player(i, dt)
	step_crates(dt)
	step_world(dt)

# ---- AI rule engine (stage ai1 = demo P1, ai2 = helper P2) ----
func fld(name: String, i: int) -> float:
	var me: Body = pl[i]
	var ot: Body = pl[1 - i]
	match name:
		"ax":
			return me.x
		"ay":
			return me.y
		"ag":
			return 1.0 if me.ground else 0.0
		"avx":
			return me.vx
		"px":
			return ot.x
		"py":
			return ot.y
		"pg":
			return 1.0 if ot.ground else 0.0
		"pvx":
			return ot.vx
		"t":
			return s_time
		"c":
			return 1.0 if chest_open else 0.0
		"am":
			return float(me.mode)
	var pre: String = name.rstrip("0123456789")
	var digits: String = name.substr(pre.length())
	if digits == "":
		return 0.0
	var idx: int = digits.to_int()
	if pre == "d":
		if idx < doors.size():
			var d: Rect = doors[idx]
			return 1.0 if d.open else 0.0
		return 0.0
	if pre == "cx" or pre == "cy":
		if idx < crates.size():
			var c: Body = crates[idx]
			return c.x if pre == "cx" else c.y
		return 0.0
	if pre == "kx" or pre == "ky" or pre == "kt":
		if idx < keys_arr.size():
			var k: Body = keys_arr[idx]
			if pre == "kx":
				return k.x
			if pre == "ky":
				return k.y
			return 1.0 if k.taken else 0.0
	return 0.0

func cond_ok(list: Array, i: int) -> bool:
	for c in list:
		var arr: Array = c
		var v: float = fld(str(arr[0]), i)
		var rv: float = 0.0
		if typeof(arr[2]) == TYPE_STRING:
			rv = fld(str(arr[2]), i)
		else:
			rv = float(arr[2])
		var op: String = str(arr[1])
		if op == ">":
			if not (v > rv):
				return false
		elif op == "<":
			if not (v < rv):
				return false
	return true

func ai_input(i: int, dt: float) -> Inp:
	var me: Body = pl[i]
	var ot: Body = pl[1 - i]
	var inp: Inp = ai_inp[i]
	inp.dir = 0
	inp.jump = false
	inp.toggle = false
	me.ai_cool -= dt
	var rules: Array = st.get("ai2" if i == 1 else "ai1", [])
	var act: Dictionary = {}
	var found: bool = false
	for r in rules:
		var rd: Dictionary = r
		if cond_ok(rd.get("if", []), i):
			act = rd.get("do", {})
			found = true
			break
	if not found:
		act = {"follow": -2.0} if i == 1 else {"go": me.x}
	var tx: float = me.x
	if act.has("go"):
		tx = float(act["go"])
	elif act.has("goF"):
		tx = fld(str(act["goF"]), i) + float(act.get("off", 0.0))
	elif act.has("follow"):
		tx = ot.x + float(act["follow"])
	var dx: float = tx - me.x
	if absf(dx) > 0.3:
		inp.dir = 1 if dx > 0.0 else -1
	if act.has("jumpAt") and me.ground and absf(me.x - float(act["jumpAt"])) < float(act.get("jr", 0.4)):
		me.ai_j = true
	if act.get("jump", false):
		me.ai_j = me.ground or me.vy > 0.5
	if inp.dir != 0 and me.ground and not me.ai_j:
		for sw in saws:
			var sdx: float = (float(sw["x"]) - me.x) * float(inp.dir)
			if sdx > -0.5 and sdx < 2.3 and absf(float(sw["y"]) - (me.y + 0.7)) < 1.7:
				me.ai_j = true
	if act.get("edge", false) and inp.dir != 0 and me.ground and not me.ai_j:
		var ex: float = me.x + float(inp.dir) * 0.55
		var ey: float = me.y - 0.25
		var sup: bool = false
		for q in solids:
			var r2: Rect = q
			if ex > r2.x and ex < r2.x + r2.w and ey > r2.y and ey < r2.y + r2.h:
				sup = true
				break
		if not sup:
			me.ai_j = true
	if me.ai_j:
		inp.jump = true
		if not me.ground and me.vy < 0.0:
			me.ai_j = false
	elif inp.dir != 0 and me.wall and me.ground and act.get("hop", true):
		me.ai_j = true
		inp.jump = true
	if act.has("mode"):
		var want: int = 1 if str(act["mode"]) == "pull" else -1
		if me.mode != want and me.ai_cool <= 0.0:
			inp.toggle = true
			me.ai_cool = 0.4
	return inp

# ---- lifecycle ----
func _ready() -> void:
	dbg = OS.has_environment("MH_DEBUG")
	var parsed: Variant = JSON.parse_string(RECIPE_JSON)
	var root_d: Dictionary = {}
	if typeof(parsed) == TYPE_DICTIONARY:
		root_d = parsed
	P = root_d.get("params", {})
	stages = P.get("stages", [])
	_cache_params()
	ai_inp = [Inp.new(), Inp.new()]
	ins = [Inp.new(), Inp.new()]
	hin = [Inp.new(), Inp.new()]
	var sfx_script = load("res://scripts/sfxr.gd")
	if sfx_script:
		sfx = sfx_script.new()
		add_child(sfx)
	_setup_env()
	_make_materials()
	_make_pools()
	stage_root = Node3D.new()
	stage_root.name = "StageRoot"
	add_child(stage_root)
	_build_actors()
	_build_hud()
	new_game()
	_process_events()
	_mark_visuals_grounding(self)

func _mark_visuals_grounding(n: Node) -> void:
	if n is MeshInstance3D:
		n.set_meta("allow_float", true)
		n.set_meta("allow_buried", true)
	for ch in n.get_children():
		if ch is CharacterBody3D:
			continue
		_mark_visuals_grounding(ch)

func _setup_env() -> void:
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	var sky := Sky.new()
	var psm := ProceduralSkyMaterial.new()
	psm.sky_top_color = Color("#0b1026")
	psm.sky_horizon_color = Color("#6d5bd0")
	psm.ground_horizon_color = Color("#6d5bd0")
	psm.ground_bottom_color = Color("#1a1740")
	sky.sky_material = psm
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_energy = 0.9
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	env.glow_enabled = true
	env.glow_intensity = 0.8
	var we := WorldEnvironment.new()
	we.environment = env
	add_child(we)
	sun = DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-52.0, -28.0, 0.0)
	sun.light_energy = 1.35
	sun.shadow_enabled = true
	sun.directional_shadow_max_distance = 70.0
	add_child(sun)
	cam = Camera3D.new()
	cam.fov = 38.0
	cam.current = true
	add_child(cam)
	cam.look_at_from_position(Vector3(10.0, 6.0, 20.0), Vector3(10.0, 3.0, 0.0), Vector3.UP)
	# distant floating polarity rings for parallax depth
	for k in range(7):
		var ring := MeshInstance3D.new()
		var tm := TorusMesh.new()
		tm.inner_radius = 2.6 + float(k % 3) * 1.4
		tm.outer_radius = tm.inner_radius + 0.7
		ring.mesh = tm
		var rm := StandardMaterial3D.new()
		rm.albedo_color = Color("#ef4444") if k % 2 == 1 else Color("#3b82f6")
		rm.emission_enabled = true
		rm.emission = rm.albedo_color * 0.35
		rm.metallic = 0.7
		rm.roughness = 0.4
		ring.material_override = rm
		ring.position = Vector3(-30.0 + float(k) * 16.0, 11.0 + float(k % 3) * 5.0, -32.0 - float(k % 4) * 6.0)
		ring.rotation_degrees = Vector3(90.0, 0.0, 0.0)
		add_child(ring)
		bg_rings.append(ring)
	for k in range(12):
		var pil := MeshInstance3D.new()
		var bm := BoxMesh.new()
		var hh: float = 14.0 + float((k * 7) % 11) * 2.0
		bm.size = Vector3(5.0, hh, 5.0)
		pil.mesh = bm
		var pm := StandardMaterial3D.new()
		pm.albedo_color = Color("#343a82")
		pm.emission_enabled = true
		pm.emission = Color("#161a4a")
		pil.material_override = pm
		pil.position = Vector3(-26.0 + float(k) * 12.0, hh * 0.5 - 8.0, -46.0 - float(k % 3) * 6.0)
		add_child(pil)

func _make_materials() -> void:
	mat_gold = StandardMaterial3D.new()
	mat_gold.albedo_color = Color("#facc15")
	mat_gold.metallic = 0.9
	mat_gold.roughness = 0.3
	mat_gold.emission_enabled = true
	mat_gold.emission = Color("#6b4e00")
	mat_steel = StandardMaterial3D.new()
	mat_steel.albedo_color = Color("#94a3b8")
	mat_steel.metallic = 0.8
	mat_steel.roughness = 0.4
	mat_dark = StandardMaterial3D.new()
	mat_dark.albedo_color = Color("#334155")
	mat_dark.metallic = 0.85
	mat_dark.roughness = 0.4

func _unshaded_add() -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	m.vertex_color_use_as_albedo = true
	m.no_depth_test = true
	return m

func _make_pools() -> void:
	field_mesh = ImmediateMesh.new()
	field_inst = MeshInstance3D.new()
	field_inst.mesh = field_mesh
	field_inst.material_override = _unshaded_add()
	field_inst.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	field_inst.extra_cull_margin = 200.0
	add_child(field_inst)
	var pm := _unshaded_add()
	pm.no_depth_test = false
	var sm := SphereMesh.new()
	sm.radius = 0.11
	sm.height = 0.22
	sm.radial_segments = 6
	sm.rings = 3
	sm.material = pm
	for i in range(14):
		var cp := CPUParticles3D.new()
		cp.emitting = false
		cp.one_shot = true
		cp.amount = 24
		cp.lifetime = 0.7
		cp.explosiveness = 1.0
		cp.mesh = sm
		cp.direction = Vector3(0, 1, 0)
		cp.spread = 180.0
		cp.initial_velocity_min = 2.0
		cp.initial_velocity_max = 7.0
		cp.gravity = Vector3(0, -9.0, 0)
		cp.color = Color(1, 1, 1)
		add_child(cp)
		particles.append(cp)
	for i in range(8):
		var lb := Label3D.new()
		lb.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		lb.no_depth_test = true
		lb.font_size = 64
		lb.pixel_size = 0.012
		lb.outline_size = 12
		lb.visible = false
		add_child(lb)
		pops.append({"n": lb, "life": 0.0, "vy": 0.0})
	bark_player = AudioStreamPlayer.new()
	add_child(bark_player)

# ---- GLB helpers ----
func _load_glb(id: String) -> Node3D:
	var path: String = "res://assets/%s.glb" % id
	if not FileAccess.file_exists(path):
		return null
	var doc := GLTFDocument.new()
	var state := GLTFState.new()
	var err: int = doc.append_from_file(ProjectSettings.globalize_path(path), state)
	if err != OK:
		var bytes: PackedByteArray = FileAccess.get_file_as_bytes(path)
		if bytes.size() == 0:
			return null
		state = GLTFState.new()
		err = doc.append_from_buffer(bytes, "", state)
		if err != OK:
			return null
	var n: Node = doc.generate_scene(state)
	if n is Node3D:
		return n as Node3D
	return null

func _find_meshes(n: Node, out: Array) -> void:
	if n is MeshInstance3D:
		out.append(n)
	for c in n.get_children():
		_find_meshes(c, out)

func _find_anim_player(n: Node) -> AnimationPlayer:
	if n is AnimationPlayer:
		return n as AnimationPlayer
	for c in n.get_children():
		var r: AnimationPlayer = _find_anim_player(c)
		if r != null:
			return r
	return null

# Fit a loaded model into holder: scale to target height, feet on y=0, centred on x/z.
func _fit_model(model: Node3D, holder: Node3D, target_h: float) -> void:
	holder.add_child(model)
	var meshes: Array = []
	_find_meshes(model, meshes)
	var inv: Transform3D = holder.global_transform.affine_inverse()
	var mn := Vector3(1e9, 1e9, 1e9)
	var mx := Vector3(-1e9, -1e9, -1e9)
	for m in meshes:
		var mi: MeshInstance3D = m
		var bb: AABB = mi.get_aabb()
		var xf: Transform3D = inv * mi.global_transform
		for ix in range(2):
			for iy in range(2):
				for iz in range(2):
					var corner: Vector3 = xf * (bb.position + Vector3(bb.size.x * float(ix), bb.size.y * float(iy), bb.size.z * float(iz)))
					mn = Vector3(minf(mn.x, corner.x), minf(mn.y, corner.y), minf(mn.z, corner.z))
					mx = Vector3(maxf(mx.x, corner.x), maxf(mx.y, corner.y), maxf(mx.z, corner.z))
	if meshes.size() == 0 or mx.y <= mn.y:
		return
	var sc: float = target_h / (mx.y - mn.y)
	model.scale = Vector3(sc, sc, sc)
	model.position = Vector3(-(mn.x + mx.x) * 0.5 * sc, -mn.y * sc, -(mn.z + mx.z) * 0.5 * sc)

func _clip_for(ap: AnimationPlayer, want: String) -> String:
	var names: PackedStringArray = ap.get_animation_list()
	for n in names:
		if String(n).to_lower() == want:
			return String(n)
	for n in names:
		if String(n).to_lower().find(want) >= 0:
			return String(n)
	return ""

func _setup_clips(a: Actor, ap: AnimationPlayer) -> void:
	a.anim = ap
	for nm in ["idle", "walk", "run", "jump"]:
		var cn: String = _clip_for(ap, nm)
		if cn != "":
			a.clips[nm] = cn
			if nm != "jump":
				var an: Animation = ap.get_animation(cn)
				if an != null:
					an.loop_mode = Animation.LOOP_LINEAR
	if not a.clips.has("walk") and a.clips.has("run"):
		a.clips["walk"] = a.clips["run"]
	if not a.clips.has("run") and a.clips.has("walk"):
		a.clips["run"] = a.clips["walk"]
	if a.clips.has("idle"):
		ap.play(str(a.clips["idle"]))
		a.cur = "idle"

func _fallback_figure(kind: int) -> Node3D:
	var g := Node3D.new()
	var body := MeshInstance3D.new()
	var cm := CapsuleMesh.new()
	cm.radius = 0.34
	cm.height = 1.3
	body.mesh = cm
	var bmat := StandardMaterial3D.new()
	bmat.albedo_color = Color("#94a3b8") if kind == 0 else Color("#7c3aed")
	bmat.metallic = 0.6 if kind == 0 else 0.1
	bmat.roughness = 0.4
	body.material_override = bmat
	body.position = Vector3(0, 0.72, 0)
	g.add_child(body)
	var head := MeshInstance3D.new()
	var sm := SphereMesh.new()
	sm.radius = 0.3
	sm.height = 0.6
	head.mesh = sm
	var hmat := StandardMaterial3D.new()
	hmat.albedo_color = Color("#fde2c4")
	head.material_override = hmat
	head.position = Vector3(0, 1.4, 0)
	g.add_child(head)
	for sx in [-1.0, 1.0]:
		var eye := MeshInstance3D.new()
		var em := SphereMesh.new()
		em.radius = 0.055
		em.height = 0.11
		eye.mesh = em
		var emat := StandardMaterial3D.new()
		emat.albedo_color = Color("#111827")
		eye.material_override = emat
		eye.position = Vector3(0.1 * float(sx), 1.44, 0.26)
		g.add_child(eye)
	var hat := MeshInstance3D.new()
	var hm := CylinderMesh.new()
	if kind == 0:
		hm.top_radius = 0.02
		hm.bottom_radius = 0.34
		hm.height = 0.35
	else:
		hm.top_radius = 0.0
		hm.bottom_radius = 0.36
		hm.height = 0.8
	hat.mesh = hm
	var tmat := StandardMaterial3D.new()
	tmat.albedo_color = Color("#dc2626") if kind == 0 else Color("#4c1d95")
	hat.material_override = tmat
	hat.position = Vector3(0, 1.85 if kind == 0 else 1.95, 0)
	g.add_child(hat)
	return g

func _build_actors() -> void:
	for kind in range(2):
		var a := Actor.new()
		a.root = Node3D.new()
		a.root.name = "Player%d" % (kind + 1)
		add_child(a.root)
		a.pivot = Node3D.new()
		a.root.add_child(a.pivot)
		a.fb = _fallback_figure(kind)
		a.pivot.add_child(a.fb)
		var model: Node3D = _load_glb("anim_hero_knight" if kind == 0 else "anim_hero_wizard")
		if model != null:
			var holder := Node3D.new()
			a.pivot.add_child(holder)
			_fit_model(model, holder, 1.75)
			a.pivot.remove_child(a.fb)
			a.fb.queue_free()
			a.has_glb = true
			var ap: AnimationPlayer = _find_anim_player(model)
			if ap != null:
				_setup_clips(a, ap)
		# horseshoe magnet hovering above the head
		a.mag = Node3D.new()
		a.mag.position = Vector3(0, 2.45, 0)
		a.root.add_child(a.mag)
		var horse := MeshInstance3D.new()
		var tm := TorusMesh.new()
		tm.inner_radius = 0.22
		tm.outer_radius = 0.38
		horse.mesh = tm
		horse.material_override = mat_steel
		horse.rotation_degrees = Vector3(90, 0, 0)
		a.mag.add_child(horse)
		for side in [-1.0, 1.0]:
			var tip := MeshInstance3D.new()
			var bm := BoxMesh.new()
			bm.size = Vector3(0.18, 0.2, 0.18)
			tip.mesh = bm
			var tmat := StandardMaterial3D.new()
			tmat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
			if side < 0.0:
				tmat.albedo_color = Color("#ff4d3a") if kind == 0 else Color("#3b82f6")
			else:
				tmat.albedo_color = Color("#f1f5f9")
			tip.material_override = tmat
			tip.position = Vector3(0.3 * float(side), -0.12, 0)
			a.mag.add_child(tip)
		a.aura = MeshInstance3D.new()
		var am := SphereMesh.new()
		am.radius = 0.9
		am.height = 1.8
		a.aura.mesh = am
		var amat := StandardMaterial3D.new()
		amat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		amat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		amat.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
		var pc: Color = POLE_COLORS[kind]
		amat.albedo_color = Color(pc.r, pc.g, pc.b, 0.22)
		a.aura.material_override = amat
		a.aura.position = Vector3(0, 0.95, 0)
		a.aura.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		a.root.add_child(a.aura)
		a.light = OmniLight3D.new()
		a.light.light_color = pc
		a.light.omni_range = 6.0
		a.light.light_energy = 1.2
		a.light.position = Vector3(0, 1.2, 1.0)
		a.root.add_child(a.light)
		a.label = Label3D.new()
		a.label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		a.label.no_depth_test = true
		a.label.font_size = 48
		a.label.pixel_size = 0.01
		a.label.outline_size = 10
		a.label.position = Vector3(0, 3.2 if kind == 0 else 3.8, 0)
		a.root.add_child(a.label)
		actors.append(a)
		# collision body: kept collision-free (mask 0), the magnet sim owns the position
		var cb := CharacterBody3D.new()
		cb.name = "Body%d" % (kind + 1)
		cb.collision_layer = 2
		cb.collision_mask = 0
		cb.position = Vector3(0, 0.85, 0)
		_add_shape(cb, _capsule(0.4, pv_ph))
		a.root.add_child(cb)
		a.body = cb

func _capsule(radius: float, height: float) -> CapsuleShape3D:
	var s := CapsuleShape3D.new()
	s.radius = radius
	s.height = height
	return s

func _add_shape(body: Node, shape: Shape3D) -> void:
	var cs := CollisionShape3D.new()
	cs.shape = shape
	body.add_child(cs)

func _box_shape(sz: Vector3) -> BoxShape3D:
	var b := BoxShape3D.new()
	b.size = sz
	return b

func _mk_box(parent: Node, size: Vector3, pos: Vector3, mat: Material) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = size
	mi.mesh = bm
	mi.material_override = mat
	mi.position = pos
	mi.set_meta("allow_float", true)
	mi.set_meta("allow_buried", true)
	parent.add_child(mi)
	return mi

func _plain_mat(c: Color, metal: float = 0.0, rough: float = 0.7) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = c
	m.metallic = metal
	m.roughness = rough
	return m

func _emissive_mat(c: Color, e: Color) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = c
	m.emission_enabled = true
	m.emission = e
	return m

func build_stage_visuals() -> void:
	for c in stage_root.get_children():
		stage_root.remove_child(c)
		c.queue_free()
	v_crates = []
	v_keys = []
	v_doors = []
	v_saws = []
	v_coins = []
	v_loot = []
	loot_vel = []
	loot_life = []
	v_chest_anim = null
	var top_mat: StandardMaterial3D = _plain_mat(Color("#475569"), 0.15, 0.7)
	var side_mat: StandardMaterial3D = _plain_mat(Color("#4a5483"), 0.15, 0.8)
	var lip_mat: StandardMaterial3D = _emissive_mat(Color("#7dd3fc"), Color("#0b5a8a"))
	for p in plats:
		var r: Rect = p
		var body := StaticBody3D.new()
		body.position = Vector3(r.x + r.w * 0.5, r.y + r.h * 0.5, 0)
		var mi := MeshInstance3D.new()
		var bm := BoxMesh.new()
		bm.size = Vector3(r.w, r.h, 3.4)
		mi.mesh = bm
		mi.material_override = side_mat
		body.add_child(mi)
		_add_shape(body, _box_shape(Vector3(r.w, r.h, 3.4)))
		stage_root.add_child(body)
		# checker slab on the top face + glowing front lip
		var nx: int = maxi(1, int(r.w / 2.0))
		for k in range(nx):
			var tw: float = r.w / float(nx)
			var cm: StandardMaterial3D = top_mat if k % 2 == 0 else _plain_mat(Color("#56657c"), 0.15, 0.7)
			_mk_box(stage_root, Vector3(tw, 0.04, 3.4), Vector3(r.x + tw * (float(k) + 0.5), r.y + r.h + 0.02, 0), cm)
		_mk_box(stage_root, Vector3(r.w + 0.04, 0.22, 0.16), Vector3(r.x + r.w * 0.5, r.y + r.h - 0.11, 1.72), lip_mat)
	for i in range(crates.size()):
		var cb := _mk_box(stage_root, Vector3(0.9, 0.9, 0.9), Vector3.ZERO, mat_steel)
		for sgn in [-1.0, 1.0]:
			var stripe := _mk_box(cb, Vector3(0.14, 0.92, 0.92), Vector3(0.22 * float(sgn), 0, 0), _emissive_mat(Color("#ef4444") if sgn < 0.0 else Color("#3b82f6"), Color("#401010") if sgn < 0.0 else Color("#10204a")))
			stripe.name = "Stripe"
		v_crates.append(cb)
	for i in range(keys_arr.size()):
		var kg := Node3D.new()
		var ring := MeshInstance3D.new()
		var tm := TorusMesh.new()
		tm.inner_radius = 0.12
		tm.outer_radius = 0.22
		ring.mesh = tm
		ring.material_override = mat_gold
		ring.rotation_degrees = Vector3(90, 0, 0)
		ring.position = Vector3(-0.18, 0, 0)
		kg.add_child(ring)
		_mk_box(kg, Vector3(0.46, 0.07, 0.07), Vector3(0.12, 0, 0), mat_gold)
		_mk_box(kg, Vector3(0.07, 0.16, 0.07), Vector3(0.28, -0.1, 0), mat_gold)
		var kl := OmniLight3D.new()
		kl.light_color = Color("#ffd54a")
		kl.omni_range = 3.0
		kl.light_energy = 1.0
		kg.add_child(kl)
		stage_root.add_child(kg)
		v_keys.append(kg)
	for i in range(doors.size()):
		var d: Rect = doors[i]
		var g := Node3D.new()
		g.position = Vector3(d.x + d.w * 0.5, d.y + d.h * 0.5, 0)
		_mk_box(g, Vector3(d.w, d.h, 1.5), Vector3.ZERO, mat_dark)
		var wheel: Node3D = null
		var bar: MeshInstance3D = null
		if d.kind == "vault":
			wheel = Node3D.new()
			wheel.position = Vector3(0, 0, 0.82)
			var wr := MeshInstance3D.new()
			var wm := TorusMesh.new()
			wm.inner_radius = 0.52
			wm.outer_radius = 0.72
			wr.mesh = wm
			wr.material_override = mat_gold
			wr.rotation_degrees = Vector3(90, 0, 0)
			wheel.add_child(wr)
			for s in range(3):
				var spoke := _mk_box(wheel, Vector3(1.24, 0.08, 0.08), Vector3.ZERO, mat_gold)
				spoke.rotation_degrees = Vector3(0, 0, float(s) * 60.0)
			g.add_child(wheel)
			for b in range(5):
				_mk_box(g, Vector3(d.w + 0.2, 0.16, 0.5), Vector3(0, -d.h * 0.5 + 0.8 + float(b) * (d.h - 1.6) / 4.0, 0.3), _emissive_mat(Color("#ef4444"), Color("#7f1d1d")))
			var barm := StandardMaterial3D.new()
			barm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
			barm.albedo_color = Color("#4ade80")
			bar = _mk_box(g, Vector3(2.3, 0.14, 0.12), Vector3(0, d.h * 0.5 + 0.5, 0.26), barm)
		else:
			var hm := StandardMaterial3D.new()
			hm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
			hm.albedo_color = Color("#facc15")
			_mk_box(g, Vector3(0.3, 0.3, 0.1), Vector3(0, 0.2, 0.78), hm)
			_mk_box(g, Vector3(0.1, 0.4, 0.1), Vector3(0, -0.15, 0.78), hm)
		stage_root.add_child(g)
		v_doors.append({"g": g, "wheel": wheel, "bar": bar, "d": d})
	for i in range(saws.size()):
		var sw: Dictionary = saws[i]
		var sg := Node3D.new()
		var disk := MeshInstance3D.new()
		var cm2 := CylinderMesh.new()
		cm2.top_radius = float(sw["r"])
		cm2.bottom_radius = float(sw["r"])
		cm2.height = 0.16
		cm2.radial_segments = 14
		disk.mesh = cm2
		disk.material_override = _emissive_mat(Color("#d1d5db"), Color("#7f1d1d"))
		disk.rotation_degrees = Vector3(90, 0, 0)
		sg.add_child(disk)
		var disk2 := MeshInstance3D.new()
		var cm3 := CylinderMesh.new()
		cm3.top_radius = float(sw["r"]) * 1.18
		cm3.bottom_radius = float(sw["r"]) * 1.18
		cm3.height = 0.08
		cm3.radial_segments = 8
		disk2.mesh = cm3
		disk2.material_override = disk.material_override
		disk2.rotation_degrees = Vector3(90, 0, 0)
		sg.add_child(disk2)
		stage_root.add_child(sg)
		var rail_len: float = sqrt(pow(float(sw["bx"]) - float(sw["ax"]), 2.0) + pow(float(sw["by"]) - float(sw["ay"]), 2.0)) + 0.5
		var rail := _mk_box(stage_root, Vector3(rail_len, 0.08, 0.08), Vector3((float(sw["ax"]) + float(sw["bx"])) * 0.5, (float(sw["ay"]) + float(sw["by"])) * 0.5, -0.2), _plain_mat(Color("#7f1d1d")))
		rail.rotation = Vector3(0, 0, atan2(float(sw["by"]) - float(sw["ay"]), float(sw["bx"]) - float(sw["ax"])))
		v_saws.append({"g": sg, "disk": disk, "disk2": disk2})
	for i in range(coins.size()):
		var co: Dictionary = coins[i]
		var cg := Node3D.new()
		cg.position = Vector3(float(co["x"]), float(co["y"]), 0)
		stage_root.add_child(cg)
		var cglb: Node3D = _load_glb("plat_star_coin")
		if cglb != null:
			_fit_model(cglb, cg, 0.8)
		else:
			var cmi := MeshInstance3D.new()
			var ccm := CylinderMesh.new()
			ccm.top_radius = 0.34
			ccm.bottom_radius = 0.34
			ccm.height = 0.1
			cmi.mesh = ccm
			cmi.material_override = mat_gold
			cmi.rotation_degrees = Vector3(90, 0, 0)
			cg.add_child(cmi)
		v_coins.append(cg)
	# chest + arch + loot
	v_chest = Node3D.new()
	v_chest.position = Vector3(chest_x, chest_y, 0)
	stage_root.add_child(v_chest)
	var chest_model: Node3D = _load_glb("anim_party_treasure_chest")
	v_chest_lid = null
	if chest_model != null:
		_fit_model(chest_model, v_chest, 1.35)
		v_chest_anim = _find_anim_player(chest_model)
		if v_chest_anim != null:
			var idle_n: String = _clip_for(v_chest_anim, "idle")
			if idle_n != "":
				v_chest_anim.get_animation(idle_n).loop_mode = Animation.LOOP_LINEAR
				v_chest_anim.play(idle_n)
	else:
		_mk_box(v_chest, Vector3(1.1, 0.7, 0.8), Vector3(0, 0.35, 0), _plain_mat(Color("#92400e")))
		v_chest_lid = Node3D.new()
		v_chest_lid.position = Vector3(0, 0.7, -0.4)
		_mk_box(v_chest_lid, Vector3(1.14, 0.3, 0.84), Vector3(0, 0.15, 0.4), _plain_mat(Color("#b45309")))
		v_chest.add_child(v_chest_lid)
		_mk_box(v_chest, Vector3(0.18, 0.74, 0.86), Vector3(0, 0.37, 0), mat_gold)
	var cl := OmniLight3D.new()
	cl.light_color = Color("#ffd54a")
	cl.omni_range = 5.0
	cl.light_energy = 1.4
	cl.position = Vector3(0, 1.0, 1.0)
	v_chest.add_child(cl)
	var arch: Node3D = _load_glb("golf_castle_arch")
	if arch != null:
		var ah := Node3D.new()
		ah.position = Vector3(chest_x, chest_y, -1.7)
		stage_root.add_child(ah)
		_fit_model(arch, ah, 7.8)
	for i in range(8):
		var lg := Node3D.new()
		lg.visible = false
		stage_root.add_child(lg)
		var gift: Node3D = _load_glb("party_gift_box")
		if gift != null:
			_fit_model(gift, lg, 0.6)
		else:
			var lmat: StandardMaterial3D = _plain_mat([Color("#ef4444"), Color("#3b82f6"), Color("#facc15"), Color("#34d399")][i % 4], 0.0, 0.4)
			_mk_box(lg, Vector3(0.5, 0.5, 0.5), Vector3.ZERO, lmat)
		v_loot.append(lg)
		loot_vel.append(Vector2.ZERO)
		loot_life.append(0.0)

# ---- HUD ----
func _mk_label(pos: Vector2, size: Vector2, fsize: int, col: Color, align: int) -> Label:
	var l := Label.new()
	l.position = pos
	l.size = size
	l.add_theme_font_size_override("font_size", fsize)
	l.add_theme_color_override("font_color", col)
	l.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.9))
	l.add_theme_constant_override("outline_size", 6)
	l.horizontal_alignment = align as HorizontalAlignment
	return l

func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_title = _mk_label(Vector2(18, 10), Vector2(420, 60), 20, Color("#fde68a"), HORIZONTAL_ALIGNMENT_LEFT)
	hud_sub = _mk_label(Vector2(440, 14), Vector2(400, 40), 18, Color("#fef08a"), HORIZONTAL_ALIGNMENT_CENTER)
	hud_score = _mk_label(Vector2(860, 10), Vector2(402, 40), 26, Color("#fde047"), HORIZONTAL_ALIGNMENT_RIGHT)
	hud_hint = _mk_label(Vector2(10, 680), Vector2(1260, 30), 16, Color("#e2e8f0"), HORIZONTAL_ALIGNMENT_CENTER)
	cl.add_child(hud_title)
	cl.add_child(hud_sub)
	cl.add_child(hud_score)
	cl.add_child(hud_hint)

func toast(t: String, dur: float = 1.8) -> void:
	toast_text = t
	toast_t = dur

func update_hud() -> void:
	var hearts: String = ""
	for i in range(s_lives):
		hearts += "o"
	hud_title.text = "POLARIS MAGNET VAULT\nVault %d/%d %s  %ds  lives %s" % [s_stage + 1, stages.size(), str(st.get("name", "")), ceili(s_time_left), hearts]
	hud_score.text = "SCORE %d%s" % [s_score, ("  x%d" % s_combo) if s_combo > 1 else ""]
	var sub: String = ""
	if toast_t > 0.0:
		sub = toast_text
	elif s_phase == "won":
		sub = "ALL VAULTS CRACKED! Press R"
	elif s_phase == "lost":
		sub = "ALARM! Out of retries - press R"
	elif s_phase == "timeout":
		sub = "ALARM! Retrying vault..."
	else:
		var kt: int = 0
		var vo: bool = true
		for k in keys_arr:
			var kb: Body = k
			if kb.taken:
				kt += 1
		for d in doors:
			var dr: Rect = d
			if dr.kind == "vault" and not dr.open:
				vo = false
		sub = ("KEY %d/%d  " % [kt, keys_arr.size()] if keys_arr.size() > 0 else "") + ("VAULT OPEN - grab the loot!" if vo else "VAULT LOCKED")
	hud_sub.text = sub
	var m0: String = "PULL" if (pl[0] as Body).mode > 0 else "PUSH"
	var m1: String = "PULL" if (pl[1] as Body).mode > 0 else "PUSH"
	hud_hint.text = ("DEMO - press any P1 key | " if p1_auto else "") + "P1 A/D W SPACE:%s | P2 Arrows ENTER:%s | AI partner: %s (H) | R reset" % [m0, m1, "ON" if ai_on else "OFF"]

# ---- audio ----
func sfx_play(kind: String) -> void:
	if sfx:
		sfx.play_sfx(kind)

func _bark(clip: String) -> void:
	var now: float = float(Time.get_ticks_msec()) / 1000.0
	if bark_at.has(clip) and now - float(bark_at[clip]) < 3.0:
		return
	if bark_at.has("_any") and now - float(bark_at["_any"]) < 1.5:
		return
	var path: String = "res://voices/godot_vorbis/" + clip + ".ogg"
	if not FileAccess.file_exists(path):
		return
	var stream: AudioStream = AudioStreamOggVorbis.load_from_file(ProjectSettings.globalize_path(path))
	if stream == null:
		return
	bark_at[clip] = now
	bark_at["_any"] = now
	bark_player.stream = stream
	bark_player.play()

# ---- particles / popups ----
func burst(x: float, y: float, col: Color, n: int, spd: float, life: float, grav: float) -> void:
	var cp: CPUParticles3D = particles[part_head]
	part_head = (part_head + 1) % particles.size()
	cp.position = Vector3(x, y, 0.4)
	cp.amount = n
	cp.lifetime = life
	cp.initial_velocity_min = spd * 0.35
	cp.initial_velocity_max = spd
	cp.gravity = Vector3(0, -grav, 0)
	cp.color = col
	cp.emitting = false
	cp.restart()
	cp.emitting = true

func popup(txt: String, x: float, y: float, col: Color) -> void:
	var p: Dictionary = pops[pop_head]
	pop_head = (pop_head + 1) % pops.size()
	var lb: Label3D = p["n"]
	lb.text = txt
	lb.modulate = col
	lb.position = Vector3(x, y, 1.2)
	lb.visible = true
	p["life"] = 1.3
	p["vy"] = 2.2

func update_pops(dt: float) -> void:
	for p in pops:
		var life: float = float(p["life"])
		if life <= 0.0:
			continue
		life -= dt
		p["life"] = life
		var lb: Label3D = p["n"]
		lb.position.y += float(p["vy"]) * dt
		p["vy"] = float(p["vy"]) * 0.97
		lb.modulate.a = minf(1.0, life * 2.2)
		if life <= 0.0:
			lb.visible = false

# ---- events -> juice ----
func _process_events() -> void:
	for e in events:
		var ed: Dictionary = e
		var t: String = str(ed["t"])
		match t:
			"jump":
				var pj: Body = pl[int(ed["a"])]
				sfx_play("jump")
				(actors[int(ed["a"])] as Actor).sx = 0.78
				(actors[int(ed["a"])] as Actor).sy = 1.3
				burst(pj.x, pj.y + 0.1, Color(0.7, 0.8, 1.0), 6, 3.0, 0.4, 6.0)
			"land":
				var pn: Body = pl[int(ed["a"])]
				sfx_play("bump")
				(actors[int(ed["a"])] as Actor).sx = 1.28
				(actors[int(ed["a"])] as Actor).sy = 0.74
				burst(pn.x, pn.y + 0.1, Color(0.8, 0.85, 1.0), 6, 3.4, 0.4, 5.0)
			"toggle":
				sfx_play("putt")
				var pt: Body = pl[int(ed["a"])]
				burst(pt.x, pt.y + 0.95, POLE_COLORS[int(ed["a"])], 14, 4.0, 0.5, 0.0)
			"pop":
				var txt: String = str(ed["a"])
				var col: Color = Color("#fef3c7")
				if txt.begins_with("FLING"):
					col = Color("#7dd3fc")
				elif txt.begins_with("LOOT"):
					col = Color("#fde047")
				popup(txt, float(ed["b"]), float(ed["c"]), col)
			"coin":
				var co: Dictionary = coins[int(ed["a"])]
				sfx_play("coin")
				burst(float(co["x"]), float(co["y"]), Color(1.0, 0.85, 0.2), 10, 5.0, 0.5, 6.0)
				if int(ed["a"]) < v_coins.size():
					(v_coins[int(ed["a"])] as Node3D).visible = false
			"fling":
				sfx_play("stomp")
				shake = minf(1.2, shake + 0.35)
				_bark("race_boost")
				toast("FLING! Magnets launched your buddy", 1.6)
				var pf: Body = pl[int(ed["a"])]
				burst(pf.x, pf.y + 1.0, Color(0.6, 0.9, 1.0), 18, 7.0, 0.6, 2.0)
			"unlock":
				var dk: Rect = doors[int(ed["a"])]
				sfx_play("bank")
				shake = minf(1.2, shake + 0.3)
				_bark("guide_fetch")
				burst(dk.x + dk.w * 0.5, dk.y + dk.h * 0.5, Color(1.0, 0.85, 0.2), 24, 7.0, 0.7, 5.0)
				toast("KEY DOOR UNLOCKED!", 1.6)
			"vault":
				var dv: Rect = doors[int(ed["a"])]
				sfx_play("bank")
				shake = minf(1.2, shake + 0.6)
				burst(dv.x + dv.w * 0.5, dv.y + dv.h * 0.5, Color(1.0, 0.5, 0.3), 40, 9.0, 0.9, 4.0)
				toast("VAULT DOOR OPEN!", 1.8)
			"chest":
				sfx_play("victory")
				shake = minf(1.2, shake + 0.5)
				_bark("guide_celebrate")
				burst(chest_x, chest_y + 1.2, Color(1.0, 0.85, 0.3), 60, 11.0, 1.6, 9.0)
				burst(chest_x, chest_y + 1.2, Color(0.4, 0.7, 1.0), 40, 9.0, 1.4, 9.0)
				if v_chest_anim != null:
					var an: String = _clip_for(v_chest_anim, "activate")
					if an != "":
						v_chest_anim.get_animation(an).loop_mode = Animation.LOOP_NONE
						v_chest_anim.play(an)
				for i in range(v_loot.size()):
					var lg: Node3D = v_loot[i]
					lg.visible = true
					lg.scale = Vector3.ONE
					lg.position = Vector3(chest_x, chest_y + 1.0, 0.4)
					loot_vel[i] = Vector2((float(i) - 3.5) * 1.6, 9.0 + float(i % 3) * 2.0)
					loot_life[i] = 2.4
				toast("LOOT CRACKED! +%d time bonus" % int(ed["b"]), 2.4)
			"clear":
				toast("VAULT CRACKED! Next heist loading...", 2.6)
			"won":
				sfx_play("victory")
				_bark("guide_party_win")
				burst((pl[0] as Body).x, (pl[0] as Body).y + 5.0, Color(1.0, 0.4, 0.6), 60, 11.0, 1.8, 9.0)
				burst((pl[1] as Body).x, (pl[1] as Body).y + 5.0, Color(0.4, 1.0, 0.7), 60, 11.0, 1.8, 9.0)
				toast("ALL VAULTS CRACKED! Master thieves!", 6.0)
			"hurt":
				var ph: Body = pl[int(ed["a"])]
				sfx_play("bump")
				shake = minf(1.2, shake + 0.55)
				burst(ph.x, ph.y + 1.0, Color(1.0, 0.3, 0.2), 16, 8.0, 0.5, 8.0)
			"fall":
				sfx_play("bump")
				shake = minf(1.2, shake + 0.25)
				toast("Splash! Back to checkpoint (-4s)", 1.5)
			"timeout":
				sfx_play("bump")
				shake = minf(1.2, shake + 0.7)
				toast("ALARM! Time is up - retry the vault", 2.2)
			"lost":
				toast("Out of retries - press R to try again", 6.0)
			"thud":
				sfx_play("stomp")
				burst(float(ed["a"]), float(ed["b"]) + 0.1, Color(0.7, 0.75, 0.9), 5, 2.5, 0.35, 4.0)
			"respawnObj":
				burst(float(ed["a"]), float(ed["b"]) + 0.5, Color(0.6, 0.8, 1.0), 12, 4.0, 0.5, 2.0)
			"cp":
				toast("Checkpoint!", 1.0)
			"stage":
				build_stage_visuals()
				if int(ed["a"]) > 0:
					toast("VAULT %d: %s" % [int(ed["a"]) + 1, str(st.get("name", ""))], 2.4)
				else:
					toast(str(st.get("name", "")) + " - crack the vault!", 3.2)
					_bark("guide_coop_join")
	events = []

# ---- input ----
func _key_edge(code: int) -> bool:
	var now: bool = Input.is_physical_key_pressed(code)
	var was: bool = bool(prev_keys.get(code, false))
	prev_keys[code] = now
	return now and not was

func _poll_input() -> void:
	var keys_l: Array = [[KEY_A, KEY_D, KEY_W], [KEY_LEFT, KEY_RIGHT, KEY_UP]]
	var pads: Array = Input.get_connected_joypads()
	for i in range(2):
		var kk: Array = keys_l[i]
		var dir: int = 0
		if Input.is_physical_key_pressed(int(kk[1])):
			dir += 1
		if Input.is_physical_key_pressed(int(kk[0])):
			dir -= 1
		var jump: bool = Input.is_physical_key_pressed(int(kk[2]))
		var used: bool = dir != 0 or jump
		if i == 0:
			if InputMap.has_action("move_left") and InputMap.has_action("move_right"):
				var ax: float = Input.get_axis("move_left", "move_right")
				if absf(ax) > 0.5:
					dir = 1 if ax > 0.0 else -1
					used = true
			if InputMap.has_action("jump") and Input.is_action_pressed("jump"):
				jump = true
				used = true
			if InputMap.has_action("move_forward") and Input.is_action_pressed("move_forward") and not Input.is_physical_key_pressed(KEY_W) and not Input.is_physical_key_pressed(KEY_UP):
				dir = 1
				used = true
		if i < pads.size():
			var pid: int = int(pads[i])
			var jx: float = Input.get_joy_axis(pid, JOY_AXIS_LEFT_X)
			var jy: float = Input.get_joy_axis(pid, JOY_AXIS_LEFT_Y)
			if absf(jx) > 0.3:
				dir = 1 if jx > 0.0 else -1
				used = true
			if Input.is_joy_button_pressed(pid, JOY_BUTTON_DPAD_LEFT):
				dir = -1
				used = true
			if Input.is_joy_button_pressed(pid, JOY_BUTTON_DPAD_RIGHT):
				dir = 1
				used = true
			if jy < -0.6 or Input.is_joy_button_pressed(pid, JOY_BUTTON_B) or Input.is_joy_button_pressed(pid, JOY_BUTTON_X) or Input.is_joy_button_pressed(pid, JOY_BUTTON_DPAD_UP):
				jump = true
				used = true
			var pa: bool = Input.is_joy_button_pressed(pid, JOY_BUTTON_A)
			var pk: int = 9000 + i
			var was: bool = bool(prev_keys.get(pk, false))
			prev_keys[pk] = pa
			if pa and not was:
				pend_toggle[i] = true
			if pa:
				used = true
		var hi: Inp = hin[i]
		hi.dir = dir
		hi.jump = jump
		if used:
			if i == 0:
				seen_p1 = true
				p1_auto = false
				idle_t = 0.0
			elif not seen_p2:
				seen_p2 = true
				if ai_on:
					ai_on = false
					toast("Player 2 joined - AI partner OFF (H)", 2.0)
	if _key_edge(KEY_SPACE):
		pend_toggle[0] = true
		seen_p1 = true
		p1_auto = false
		idle_t = 0.0
	if _key_edge(KEY_ENTER) or _key_edge(KEY_KP_ENTER):
		pend_toggle[1] = true
		if not seen_p2:
			seen_p2 = true
			if ai_on:
				ai_on = false
				toast("Player 2 joined - AI partner OFF (H)", 2.0)
	if _key_edge(KEY_H):
		ai_on = not ai_on
		toast("AI partner ON" if ai_on else "AI partner OFF - P2 is human", 1.6)
	if _key_edge(KEY_R):
		new_game()
		toast("Vault reset - good luck!", 1.4)
		idle_t = 0.0

func _compose_inputs(dt: float) -> void:
	var a0: Inp = null
	var a1: Inp = null
	if p1_auto:
		a0 = ai_input(0, dt)
	if ai_on:
		a1 = ai_input(1, dt)
	var o0: Inp = a0 if a0 != null else (hin[0] as Inp)
	var o1: Inp = a1 if a1 != null else (hin[1] as Inp)
	var i0: Inp = ins[0]
	var i1: Inp = ins[1]
	i0.dir = o0.dir
	i0.jump = o0.jump
	i0.toggle = o0.toggle or (a0 == null and bool(pend_toggle[0]))
	i1.dir = o1.dir
	i1.jump = o1.jump
	i1.toggle = o1.toggle or (a1 == null and bool(pend_toggle[1]))
	pend_toggle = [false, false]

# ---- frame loops ----
func _physics_process(delta: float) -> void:
	var dt: float = minf(delta, 0.05)
	_poll_input()
	idle_t += dt
	if not seen_p1 and not p1_auto and idle_t > 6.0:
		p1_auto = true
		toast("DEMO: AI plays P1 - press any P1 key to join", 3.0)
	acc += dt
	var n: int = 0
	while acc >= DT and n < 12:
		_compose_inputs(DT)
		step_sim(DT, ins)
		acc -= DT
		n += 1
	if n >= 12:
		acc = 0.0
	_process_events()
	if toast_t > 0.0:
		toast_t -= dt
	_update_view(dt)
	update_hud()
	if dbg:
		dbg_frames += 1
		if dbg_frames % 60 == 0:
			var a: Body = pl[0]
			var b: Body = pl[1]
			print("MH t=%.1f stage=%d phase=%s score=%d p1=(%.1f,%.1f,m%d) p2=(%.1f,%.1f,m%d) flings=%d unlocks=%d ai=%s demo=%s" % [s_total, s_stage + 1, s_phase, s_score, a.x, a.y, a.mode, b.x, b.y, b.mode, s_flings, s_unlocks, str(ai_on), str(p1_auto)])

func _set_anim(a: Actor, nm: String, speed: float) -> void:
	if a.anim == null or not a.clips.has(nm):
		return
	if a.cur != nm:
		a.anim.play(str(a.clips[nm]), 0.15)
		a.cur = nm
	a.anim.speed_scale = speed

func _update_actor(i: int, dt: float) -> void:
	var p: Body = pl[i]
	var a: Actor = actors[i]
	a.root.position = Vector3(p.x, p.y, 0.0)
	if a.body != null:
		a.body.velocity = Vector3.ZERO
		a.body.move_and_slide()
	var want: float = PI * 0.5 if p.face > 0 else -PI * 0.5
	var dr: float = wrapf(want - a.pivot.rotation.y, -PI, PI)
	a.pivot.rotation.y += dr * minf(1.0, dt * 14.0)
	a.sx += (1.0 - a.sx) * minf(1.0, dt * 12.0)
	a.sy += (1.0 - a.sy) * minf(1.0, dt * 12.0)
	var stretch: float = 1.0
	if not p.ground:
		stretch = 1.0 + minf(0.22, absf(p.vy) * 0.018)
	var wsc: float = a.sx / sqrt(stretch * a.sy)
	a.pivot.scale = Vector3(wsc, a.sy * stretch, wsc)
	a.pivot.visible = not (p.inv > 0.0 and int(view_t * 18.0) % 2 == 0)
	var sp: float = absf(p.vx)
	if a.has_glb:
		if not p.ground:
			_set_anim(a, "jump", 1.0)
		elif sp > 5.2:
			_set_anim(a, "run", minf(1.6, sp / 6.0))
		elif sp > 0.8:
			_set_anim(a, "walk", maxf(0.6, sp / 4.0))
		else:
			_set_anim(a, "idle", 1.0)
	else:
		a.pivot.position.y = absf(sin(view_t * 14.0)) * 0.08 * minf(1.0, sp / 5.0) if p.ground else 0.0
		a.pivot.rotation.z = -p.vx * 0.015
	a.mag.position.y = 2.45 + sin(view_t * 3.0 + float(i)) * 0.07
	a.mag.rotation.y = view_t * 1.6
	a.mag.rotation.z = 0.0 if p.mode > 0 else PI
	var pulse: float = 1.0 + sin(view_t * 6.0 + float(i)) * 0.12 + (0.2 if links.size() > 0 else 0.0)
	a.aura.scale = Vector3(pulse, pulse, pulse)
	a.light.light_energy = 1.0 + (0.8 if p.mode > 0 else 0.3) * pulse
	var txt: String = ("P1 N+ " if i == 0 else "P2 S- ") + ("PULL" if p.mode > 0 else "PUSH")
	if txt != a.label_txt:
		a.label_txt = txt
		a.label.text = txt
		a.label.modulate = Color("#ff9b8a") if i == 0 else Color("#9cc2ff")

func _draw_field() -> void:
	field_mesh.clear_surfaces()
	var pts: PackedVector3Array = PackedVector3Array()
	var cols: PackedColorArray = PackedColorArray()
	for si in range(2):
		var p: Body = pl[si]
		var cx: float = p.x
		var cy: float = p.y + p.h * 0.55
		var col: Color = POLE_COLORS[si]
		var inv: float = 1.0 if p.mode > 0 else -1.0
		for j in range(6):
			var u: float = fposmod(view_t * 0.8 + float(j) / 6.0, 1.0)
			var rr: float = (0.5 + 2.1 * (1.0 - u)) if inv > 0.0 else (0.5 + 2.1 * u)
			var ph: float = float(j) * 1.0472 + view_t * (-0.7 if si == 1 else 0.7)
			var cs: float = cos(ph)
			var sn: float = sin(ph)
			var al: float = sin(3.1416 * u) * 0.9 + 0.1
			var lx: float = 0.0
			var ly: float = 0.0
			for k in range(13):
				var s: float = float(k) / 12.0 * 3.1416
				var qx: float = rr * sin(s)
				var qy: float = 0.45 * rr * sin(2.0 * s)
				var wx: float = cx + qx * cs - qy * sn
				var wy: float = cy + qx * sn + qy * cs
				if k > 0:
					pts.append(Vector3(lx, ly, 0.9))
					pts.append(Vector3(wx, wy, 0.9))
					var cc := Color(col.r * al, col.g * al, col.b * al, 1.0)
					cols.append(cc)
					cols.append(cc)
				lx = wx
				ly = wy
	for li in range(links.size()):
		var L: Dictionary = links[li]
		var src: Body = pl[int(L["s"])]
		var ax: float = src.x
		var ay: float = src.y + src.h * 0.55
		var colr: Color = POLE_COLORS[int(L["s"])]
		var ddx: float = float(L["x"]) - ax
		var ddy: float = float(L["y"]) - ay
		var d: float = sqrt(ddx * ddx + ddy * ddy) + 0.001
		var nx: float = -ddy / d
		var ny: float = ddx / d
		var f: float = float(L["f"])
		var md: float = float(L["mode"])
		var amp: float = 0.22 * d * sin(view_t * 3.0 + float(li)) * minf(1.0, f * 3.0 + 0.2)
		var lx2: float = ax
		var ly2: float = ay
		for k in range(1, 15):
			var u2: float = float(k) / 14.0
			var bow: float = sin(3.1416 * u2) * amp
			var wx2: float = ax + ddx * u2 + nx * bow
			var wy2: float = ay + ddy * u2 + ny * bow
			var fl: float = fposmod(u2 * 3.0 + md * view_t * 2.2, 1.0)
			var br: float = (0.2 + 0.8 * fl * fl) * minf(1.0, 0.35 + f * 1.6)
			var c2 := Color(minf(1.0, colr.r * br + 0.1 * br), minf(1.0, colr.g * br + 0.1 * br), minf(1.0, colr.b * br + 0.1 * br), 1.0)
			pts.append(Vector3(lx2, ly2, 0.9))
			pts.append(Vector3(wx2, wy2, 0.9))
			cols.append(c2)
			cols.append(c2)
			lx2 = wx2
			ly2 = wy2
	if pts.size() == 0:
		return
	field_mesh.surface_begin(Mesh.PRIMITIVE_LINES)
	for rep in range(2):
		var off: Vector3 = Vector3(0.0, 0.0, 0.0) if rep == 0 else Vector3(0.03, 0.03, 0.0)
		for i in range(pts.size()):
			field_mesh.surface_set_color(cols[i])
			field_mesh.surface_add_vertex(pts[i] + off)
	field_mesh.surface_end()

func _update_view(dt: float) -> void:
	view_t += dt
	# world visuals
	for i in range(crates.size()):
		var c: Body = crates[i]
		(v_crates[i] as Node3D).position = Vector3(c.x, c.y + c.h * 0.5, 0.0)
	for i in range(keys_arr.size()):
		var k: Body = keys_arr[i]
		var kg: Node3D = v_keys[i]
		kg.visible = not k.taken
		kg.position = Vector3(k.x, k.y + 0.3, 0.0)
		kg.rotation = Vector3(0.0, view_t * 1.2, sin(view_t * 2.0 + float(i)) * 0.15 + k.vx * 0.04)
	for v in v_doors:
		var dv: Dictionary = v
		var d: Rect = dv["d"]
		d.prog += ((1.0 if d.open else 0.0) - d.prog) * minf(1.0, dt * 5.0)
		var e: float = 1.0 if d.prog > 0.995 else d.prog
		var hh: float = maxf(0.001, 1.0 - e)
		var g: Node3D = dv["g"]
		g.scale = Vector3(1.0, hh, 1.0)
		g.position = Vector3(d.x + d.w * 0.5, d.y + d.h - d.h * hh * 0.5, 0.0)
		g.visible = hh > 0.02
		if dv["wheel"] != null:
			var wh: Node3D = dv["wheel"]
			wh.rotation.z += dt * ((4.0 + d.charge * 14.0) if d.charge > 0.0 else 0.3)
			var fch: float = minf(1.0, d.charge / pv_vault_charge)
			var bar: MeshInstance3D = dv["bar"]
			bar.scale = Vector3(maxf(0.001, fch), 1.0, 1.0)
			bar.position.x = -1.15 * (1.0 - fch)
			bar.visible = fch > 0.01 and not d.open
	for i in range(saws.size()):
		var sw: Dictionary = saws[i]
		var sv: Dictionary = v_saws[i]
		(sv["g"] as Node3D).position = Vector3(float(sw["x"]), float(sw["y"]), 0.0)
		(sv["disk"] as Node3D).rotation.y = float(sw["ang"])
		(sv["disk2"] as Node3D).rotation.y = -float(sw["ang"]) * 0.7
	for i in range(coins.size()):
		var co: Dictionary = coins[i]
		if co["taken"]:
			continue
		var cg: Node3D = v_coins[i]
		cg.position.y = float(co["y"]) + sin(view_t * 3.0 + float(i)) * 0.12
		cg.rotation.y = view_t * 2.2 + float(i)
	v_chest.position.y = chest_y + (0.0 if chest_open else sin(view_t * 2.5) * 0.05)
	if v_chest_lid != null and chest_open:
		v_chest_lid.rotation.x = maxf(-1.9, v_chest_lid.rotation.x - dt * 5.0)
	for i in range(v_loot.size()):
		if float(loot_life[i]) <= 0.0:
			continue
		var lg: Node3D = v_loot[i]
		var lv: Vector2 = loot_vel[i]
		lv.y -= 22.0 * dt
		lg.position.x += lv.x * dt
		lg.position.y += lv.y * dt
		lg.rotation.y += 6.0 * dt
		if lg.position.y < chest_y + 0.3 and lv.y < 0.0:
			lv.y = absf(lv.y) * 0.45
			lv.x *= 0.7
		loot_vel[i] = lv
		var life: float = float(loot_life[i]) - dt
		loot_life[i] = life
		if life < 0.5:
			var sc: float = maxf(0.01, life * 2.0)
			lg.scale = Vector3(sc, sc, sc)
		if life <= 0.0:
			lg.visible = false
	_update_actor(0, dt)
	_update_actor(1, dt)
	_draw_field()
	update_pops(dt)
	for i in range(bg_rings.size()):
		var ring: MeshInstance3D = bg_rings[i]
		ring.rotation.y = view_t * 0.25 * (1.0 if i % 2 == 0 else -1.0) + float(i)
	# camera follow with zoom + shake
	var a: Body = pl[0]
	var b: Body = pl[1]
	var cx: float = (a.x + b.x) * 0.5
	var cy: float = (a.y + b.y) * 0.5
	var sep: float = maxf(absf(a.x - b.x), absf(a.y - b.y) * 1.6)
	var w: float = float(st.get("width", 70.0))
	var dist: float = clampf(15.5 + sep * 0.5, 17.5, 38.0)
	var tx: float = clampf(cx + float(a.face + b.face) * 0.8, 9.0, w - 9.0)
	var ty: float = maxf(3.2, cy + 2.2)
	cam_t.x += (tx - cam_t.x) * minf(1.0, dt * 3.2)
	cam_t.y += (ty - cam_t.y) * minf(1.0, dt * 3.2)
	cam_p.x += (cam_t.x - cam_p.x) * minf(1.0, dt * 5.0)
	cam_p.y += (cam_t.y + 2.6 - cam_p.y) * minf(1.0, dt * 3.5)
	cam_p.z += (dist - cam_p.z) * minf(1.0, dt * 2.2)
	shake = maxf(0.0, shake - dt * 2.6)
	var shx: float = sin(view_t * 61.0) * shake * 0.35
	var shy: float = cos(view_t * 53.0) * shake * 0.3
	cam.look_at_from_position(Vector3(cam_p.x + shx, cam_p.y + shy, cam_p.z), Vector3(cam_t.x + shx * 0.5, cam_t.y + 0.6 + shy * 0.5, 0.0), Vector3.UP)
`;

function isObj(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }

// Merge recipe.params over the built-in defaults (two levels deep for nested objects such as magnet).
function mergeParams(p) {
  const out = JSON.parse(JSON.stringify(DEFAULT_PARAMS));
  if (!isObj(p)) return out;
  for (const k of Object.keys(p)) {
    if (isObj(p[k]) && isObj(out[k])) {
      for (const k2 of Object.keys(p[k])) {
        out[k][k2] = isObj(p[k][k2]) && isObj(out[k][k2]) ? Object.assign({}, out[k][k2], p[k][k2]) : p[k][k2];
      }
    } else if (k === 'stages' && Array.isArray(p[k]) && p[k].length === 0) {
      continue;
    } else {
      out[k] = p[k];
    }
  }
  return out;
}

function norm(recipe) {
  const r = isObj(recipe) ? recipe : {};
  return {
    id: String(r.id || 'magnet_heist_duo'),
    title: String(r.title || 'Polaris Magnet Vault'),
    genre: String(r.genre || 'magnet_heist_duo'),
    theme: Object.assign({ sky: '#312e81', ground: '#475569', accent: '#fbbf24' }, isObj(r.theme) ? r.theme : {}),
    params: mergeParams(r.params)
  };
}

function safeJson(o) { return JSON.stringify(o).replace(/</g, String.fromCharCode(92) + 'u003c'); }
function escHtml(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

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
    allowed_actions: ['move_vector', 'primary_action', 'p2_action', 'reset', 'p1_magnet_toggle', 'p2_magnet_toggle', 'jump', 'toggle_ai_partner'],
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
  return { html, js };
}

export function buildGodot(recipe) {
  const r = norm(recipe);
  const pj = JSON.stringify({ id: r.id, title: r.title, genre: r.genre, theme: r.theme, params: r.params }).split(String.fromCharCode(92)).join(String.fromCharCode(92, 92));
  const mainGd = GD_MAIN.split('__RECIPE_JSON__').join(pj);
  return { mainGd };
}
