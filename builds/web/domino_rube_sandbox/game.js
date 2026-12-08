// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// MIT License - Wishsmith
// Toybox Domino Chain Lab - generated game.js (Three.js WebGL2, own deterministic 2.5D chain-reaction sim)
import * as THREE from './toybox_juice/vendor/three.module.js';
import { GLTFLoader } from './toybox_juice/vendor/GLTFLoader.js';
import * as SkeletonUtils from './toybox_juice/vendor/SkeletonUtils.js';

const META = {"id":"domino_rube_sandbox","title":"Toybox Domino Chain Lab","genre":"domino_rube_sandbox","theme":{"sky":"#7dd3fc","ground":"#a3e635","accent":"#fb923c"},"pantry_assets":["anim_hero_gardener","anim_hero_adventurer","anim_koala_cute","anim_plat_spring_bounce","anim_golf_windmill_spin","anim_party_prize_wheel_spin"]};
const PARAMS = {"physics":{"cell":0.6,"cols":36,"rows":12,"g":12,"dom_h":1,"dom_w":0.16,"dom_fall":17,"ball_r":0.3,"spring_v":10.6,"spring_h":0.5,"ramp_cols":3,"ramp_rise":1.2,"spin_cols":3,"spin_h":1.7,"spin_hub":0.93,"spin_r":0.62,"wheel_r":0.95,"wheel_h":2.6,"star_r":0.42,"max_run":45,"idle_fail":2.2,"roll_res":1.1,"spin_kick_x":2.2,"spin_kick_y":7},"ai":{"move_s":0.045,"select_s":0.2,"place_s":0.22,"help_after_s":16},"levels":[{"id":"first_tumble","name":"First Tumble","hint":"Line up dominoes from the ramp to the prize wheel!","par":22,"blueprint":true,"budget":{"domino":16,"ball":1,"spring":0,"spinner":0,"ramp":0},"solids":[],"locked":[{"t":"ramp","c":0,"r":0,"f":1}],"starter":{"c":0,"r":2},"starter_v":[1.5,0],"wheel":{"c":22,"r":0},"stars":[{"c":13,"r":1}],"plan":[{"t":"domino","c":7,"r":0,"f":0,"o":"a"},{"t":"domino","c":8,"r":0,"f":0,"o":"a"},{"t":"domino","c":9,"r":0,"f":0,"o":"p1"},{"t":"domino","c":10,"r":0,"f":0,"o":"a"},{"t":"domino","c":11,"r":0,"f":0,"o":"a"},{"t":"domino","c":12,"r":0,"f":0,"o":"p1"},{"t":"domino","c":13,"r":0,"f":0,"o":"a"},{"t":"domino","c":14,"r":0,"f":0,"o":"a"},{"t":"domino","c":15,"r":0,"f":0,"o":"p1"},{"t":"domino","c":16,"r":0,"f":0,"o":"a"},{"t":"domino","c":17,"r":0,"f":0,"o":"a"},{"t":"domino","c":18,"r":0,"f":0,"o":"p1"},{"t":"domino","c":19,"r":0,"f":0,"o":"a"}]},{"id":"spring_surprise","name":"Spring Surprise","hint":"A wall blocks the floor! Bounce the ball over it twice.","par":20,"blueprint":false,"budget":{"domino":8,"ball":1,"spring":2,"spinner":0,"ramp":1},"solids":[[14,0,16,3],[24,0,35,4]],"locked":[{"t":"ramp","c":0,"r":0,"f":1}],"starter":{"c":0,"r":2},"starter_v":[1.5,0],"wheel":{"c":31,"r":4},"stars":[{"c":19,"r":7}],"plan":[{"t":"spring","c":6,"r":0,"f":0,"o":"a"},{"t":"spring","c":17,"r":0,"f":0,"o":"p1"}]},{"id":"windmill_whirl","name":"Windmill Whirl","hint":"Fling the ball onto the plateau, then chain the dominoes!","par":26,"blueprint":false,"budget":{"domino":10,"ball":1,"spring":1,"spinner":1,"ramp":2},"solids":[[20,0,36,3]],"locked":[{"t":"ramp","c":0,"r":0,"f":1}],"starter":{"c":0,"r":2},"starter_v":[1.5,0],"wheel":{"c":34,"r":3},"stars":[{"c":16,"r":5}],"plan":[{"t":"spinner","c":11,"r":0,"f":0,"o":"a"},{"t":"domino","c":24,"r":3,"f":0,"o":"a"},{"t":"domino","c":25,"r":3,"f":0,"o":"a"},{"t":"domino","c":26,"r":3,"f":0,"o":"p1"},{"t":"domino","c":27,"r":3,"f":0,"o":"a"},{"t":"domino","c":28,"r":3,"f":0,"o":"a"},{"t":"domino","c":29,"r":3,"f":0,"o":"p1"},{"t":"domino","c":30,"r":3,"f":0,"o":"a"},{"t":"domino","c":31,"r":3,"f":0,"o":"a"}]},{"id":"free_sandbox","name":"Free Sandbox","hint":"No rules: build wild chains! Space or Enter drops spare balls while running.","par":30,"sandbox":true,"blueprint":false,"budget":{"domino":36,"ball":4,"spring":3,"spinner":3,"ramp":6},"solids":[],"locked":[{"t":"ramp","c":0,"r":0,"f":1}],"starter":{"c":0,"r":2},"starter_v":[1.5,0],"wheel":{"c":34,"r":0},"stars":[],"plan":[{"t":"domino","c":6,"r":0,"f":0,"o":"a"},{"t":"domino","c":7,"r":0,"f":0,"o":"a"},{"t":"domino","c":8,"r":0,"f":0,"o":"a"},{"t":"domino","c":9,"r":0,"f":0,"o":"p1"},{"t":"domino","c":10,"r":0,"f":0,"o":"a"},{"t":"domino","c":11,"r":0,"f":0,"o":"a"},{"t":"domino","c":12,"r":0,"f":0,"o":"a"},{"t":"ball","c":13,"r":0,"f":0,"o":"a"},{"t":"spring","c":16,"r":0,"f":0,"o":"a"},{"t":"spinner","c":22,"r":0,"f":0,"o":"a"},{"t":"domino","c":27,"r":0,"f":0,"o":"a"},{"t":"domino","c":28,"r":0,"f":0,"o":"a"},{"t":"domino","c":29,"r":0,"f":0,"o":"p1"},{"t":"domino","c":30,"r":0,"f":0,"o":"a"},{"t":"domino","c":31,"r":0,"f":0,"o":"a"}]}]};

// ===== SIM CORE (pure logic, no DOM / no THREE) =====
const PH = Object.assign({
  cell: 0.6, cols: 36, rows: 12, g: 12, dom_h: 1.0, dom_w: 0.16, dom_fall: 17,
  ball_r: 0.3, spring_v: 10.6, spring_h: 0.5, ramp_cols: 3, ramp_rise: 1.2,
  spin_cols: 3, spin_h: 1.7, spin_hub: 0.93, spin_r: 0.62, wheel_r: 0.95, wheel_h: 2.6,
  star_r: 0.42, max_run: 45, idle_fail: 2.2, roll_res: 1.1, spin_kick_x: 2.2, spin_kick_y: 7.0
}, PARAMS.physics || {});
const C = PH.cell, COLS = PH.cols, ROWS = PH.rows, WORLD_W = COLS * C, WORLD_H = ROWS * C, G = PH.g;
const KINDS = [
  { t: 'domino', f: 0, name: 'Domino', key: 'domino' },
  { t: 'ball', f: 0, name: 'Bowling Ball', key: 'ball' },
  { t: 'spring', f: 0, name: 'Spring Pad', key: 'spring' },
  { t: 'spinner', f: 0, name: 'Windmill CCW', key: 'spinner' },
  { t: 'spinner', f: 1, name: 'Windmill CW', key: 'spinner' },
  { t: 'ramp', f: 0, name: 'Ramp Up-R', key: 'ramp' },
  { t: 'ramp', f: 1, name: 'Ramp Up-L', key: 'ramp' }
];
const LEVELS = PARAMS.levels;
let L = null, pieces = [], nextId = 1, left = {}, EVQ = [];
let S = { phase: 'build', t: 0, chain: 0, stages: 0, stagesTotal: 0, stars: 0, won: false, lost: false, winT: 0, idle: 0, score: 0, lvl: 0, why: '' };

function ev(k, x, y, n) { EVQ.push({ k: k, x: x, y: y, n: n || 0 }); if (EVQ.length > 160) EVQ.shift(); }
function kindOf(t, f) { for (let i = 0; i < KINDS.length; i++) if (KINDS[i].t === t && (KINDS[i].f === (f || 0))) return i; return 0; }
function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function footprint(t) {
  if (t === 'domino') return { w: 1, h: PH.dom_h };
  if (t === 'ball') return { w: 1, h: C };
  if (t === 'spring') return { w: 2, h: PH.spring_h };
  if (t === 'spinner') return { w: PH.spin_cols, h: PH.spin_h };
  return { w: PH.ramp_cols, h: PH.ramp_rise };
}
function overlap(a, b) { return a.x0 < b.x1 - 1e-4 && a.x1 > b.x0 + 1e-4 && a.y0 < b.y1 - 1e-4 && a.y1 > b.y0 + 1e-4; }

function loadLevel(i) {
  const d = LEVELS[i];
  S = { phase: 'build', t: 0, chain: 0, stages: 0, stagesTotal: 0, stars: 0, won: false, lost: false, winT: 0, idle: 0, score: 0, lvl: i, why: '' };
  L = {
    idx: i, id: d.id, name: d.name, hint: d.hint, par: d.par || 25, blueprint: !!d.blueprint, sandbox: !!d.sandbox,
    budget: Object.assign({ domino: 0, ball: 0, spring: 0, spinner: 0, ramp: 0 }, d.budget),
    solids: (d.solids || []).map(function (s) { return { x0: s[0] * C, y0: s[1] * C, x1: s[2] * C, y1: s[3] * C }; }),
    wheel: { x: (d.wheel.c + 0.5) * C, y0: d.wheel.r * C, R: PH.wheel_r, reached: false, t: 0 },
    stars: (d.stars || []).map(function (s) { return { x: (s.c + 0.5) * C, y: (s.r + 0.5) * C, hit: false }; }),
    plan: d.plan || [], locked: d.locked || [], starter: d.starter, starterV: d.starter_v || [3, 0]
  };
  L.wheel.y = L.wheel.y0 + PH.wheel_h * 0.5;
  L.reserved = { x0: L.wheel.x - 0.95, x1: L.wheel.x + 0.95, y0: L.wheel.y0, y1: L.wheel.y0 + PH.wheel_h };
  pieces = []; nextId = 1; EVQ = [];
  left = Object.assign({}, L.budget);
  for (let k = 0; k < L.locked.length; k++) {
    const q = L.locked[k]; const r = tryPlace(KINDS[kindOf(q.t, q.f)], q.c, q.r, 0, true);
    if (r.ok) addPiece(KINDS[kindOf(q.t, q.f)], q.c, q.r, 0, true, r);
  }
  if (L.starter) {
    const kind = KINDS[1]; const r = tryPlace(kind, L.starter.c, L.starter.r, 0, true);
    if (r.ok) { const p = addPiece(kind, L.starter.c, L.starter.r, 0, true, r); p.starter = true; }
  }
  L.stagesTotal = 1 + L.stars.length;
  return L;
}
function supportY(x0, x1, ybase) {
  let s = 0;
  for (let i = 0; i < L.solids.length; i++) { const o = L.solids[i]; if (o.x1 > x0 + 1e-6 && o.x0 < x1 - 1e-6 && o.y1 <= ybase + 1e-6 && o.y1 > s) s = o.y1; }
  return s;
}
function previewBox(kind, c, r) {
  const fp = footprint(kind.t);
  if (c < 0 || c + fp.w > COLS || r < 0 || r >= ROWS) return null;
  const x0 = c * C, x1 = (c + fp.w) * C;
  const y = kind.t === 'ball' ? r * C : supportY(x0, x1, r * C);
  return { x0: x0, x1: x1, y0: y, y1: y + fp.h };
}
function tryPlace(kind, c, r, own, lock) {
  const box = previewBox(kind, c, r);
  if (!box) return { ok: false, why: 'edge' };
  const y = box.y0;
  if (box.y1 > WORLD_H + 1e-6) return { ok: false, why: 'too high' };
  for (let i = 0; i < L.solids.length; i++) if (overlap(box, L.solids[i])) return { ok: false, why: 'blocked' };
  if (overlap(box, L.reserved)) return { ok: false, why: 'blocked' };
  for (let i = 0; i < pieces.length; i++) if (!pieces[i].spawned && overlap(box, pieces[i].box)) return { ok: false, why: 'occupied' };
  if (!lock && (left[kind.t] || 0) <= 0) return { ok: false, why: 'none left' };
  return { ok: true, box: box, y: y };
}
function addPiece(kind, c, r, own, lock, res) {
  const p = { id: nextId++, t: kind.t, f: kind.f, c: c, r: r, own: own, lock: lock, box: res.box, x: (res.box.x0 + res.box.x1) * 0.5, y: res.y, kidx: kindOf(kind.t, kind.f) };
  if (p.t === 'ramp') {
    const rise = PH.ramp_rise;
    if (p.f === 0) { p.lx = res.box.x0; p.ly = p.y; p.hx = res.box.x1; p.hy = p.y + rise; }
    else { p.lx = res.box.x1; p.ly = p.y; p.hx = res.box.x0; p.hy = p.y + rise; }
  }
  resetPiece(p); pieces.push(p); return p;
}
function resetPiece(p) {
  if (p.t === 'domino') { p.st = 0; p.dir = 0; p.th = 0; p.om = 0; p.counted = false; }
  else if (p.t === 'ball') { p.bx = p.x; p.by = (p.box ? (p.box.y0 + p.box.y1) * 0.5 : p.by); p.vx = 0; p.vy = 0; p.rot = 0; p.r = PH.ball_r; p.sleep = 0; }
  else if (p.t === 'spring') { p.cool = 0; p.sq = 0; p.used = false; }
  else if (p.t === 'spinner') { p.act = false; p.ph = 0; p.used = false; p.hx = p.x; p.hy = p.y + PH.spin_hub; }
  else if (p.t === 'ramp') { p.used = false; }
}
function placeAt(kidx, c, r, own) {
  const kind = KINDS[kidx]; const res = tryPlace(kind, c, r, own, false);
  if (!res.ok) return res;
  const p = addPiece(kind, c, r, own, false, res); left[kind.t]--;
  return { ok: true, p: p };
}
function removeAt(c, r) {
  const cx = (c + 0.5) * C, cy = (r + 0.5) * C;
  for (let i = pieces.length - 1; i >= 0; i--) {
    const p = pieces[i]; if (p.lock || p.spawned) continue;
    const b = p.box;
    if (cx >= b.x0 - 1e-6 && cx <= b.x1 + 1e-6 && cy >= b.y0 - 1e-6 && cy <= b.y1 + 1e-6) { pieces.splice(i, 1); left[p.t]++; return p; }
  }
  return null;
}
function clearPlaced() {
  for (let i = pieces.length - 1; i >= 0; i--) { const p = pieces[i]; if (!p.lock && !p.spawned) { left[p.t]++; pieces.splice(i, 1); } }
}
function resetRun() {
  for (let i = pieces.length - 1; i >= 0; i--) { if (pieces[i].spawned) pieces.splice(i, 1); else resetPiece(pieces[i]); }
  for (let i = 0; i < L.stars.length; i++) L.stars[i].hit = false;
  L.wheel.reached = false; L.wheel.t = 0;
  S.phase = 'build'; S.t = 0; S.chain = 0; S.stages = 0; S.stars = 0; S.won = false; S.lost = false; S.winT = 0; S.idle = 0; S.score = 0; S.why = '';
  EVQ = [];
}
function startRun() {
  resetRun();
  S.phase = 'run';
  for (let i = 0; i < pieces.length; i++) { const p = pieces[i]; if (p.starter) { p.vx = L.starterV[0]; p.vy = L.starterV[1]; } }
  ev('go', 0, 0, 0);
}
function spawnBall(x, y) {
  const p = { id: nextId++, t: 'ball', f: 0, spawned: true, own: 0, lock: false, bx: x, by: y, vx: 0, vy: 0, rot: 0, r: PH.ball_r, sleep: 0, x: x, y: y, kidx: 1 };
  pieces.push(p); return p;
}
function computeScore() {
  let s = S.chain * 10 + S.stages * 150 + S.stars * 100;
  if (S.won) s += 500 + Math.round(Math.max(0, L.par - S.winT) * 25);
  S.score = s; return s;
}
function topple(d, dir, om) {
  if (d.st !== 0) return;
  d.st = 1; d.dir = dir; d.th = 0.03; d.om = om;
  if (!d.counted) { d.counted = true; S.chain++; ev('tick', d.x, d.y + 0.5, S.chain); }
}
function stageHit(p, kind) {
  if (p.lock || p.used) return;
  p.used = true; S.stages++; ev('stage', p.x, p.y + 0.6, S.stages); ev(kind, p.x, p.y + 0.5, 0);
}
function domStep(d, dt) {
  if (d.st !== 1) return;
  d.om += PH.dom_fall * Math.sin(d.th + 0.03) * dt;
  d.th += d.om * dt;
  const hw = PH.dom_w * 0.5, h = PH.dom_h;
  const px = d.x + d.dir * hw, sn = Math.sin(d.th), cs = Math.cos(d.th);
  for (let i = 0; i < pieces.length; i++) {
    const e = pieces[i];
    if (e.t !== 'domino' || e.st !== 0) continue;
    if (Math.abs(e.x - d.x) > h * 1.05 + 0.2) continue;
    for (let s = 0.5; s <= 1.0001; s += 0.125) {
      const sx = px + d.dir * sn * h * s, sy = d.y + cs * h * s;
      if (sx > e.x - hw - 0.04 && sx < e.x + hw + 0.04 && sy > e.y - 0.02 && sy < e.y + h + 0.02) {
        topple(e, d.dir, clamp(d.om * 0.85 + 0.5, 1.4, 7)); d.om *= 0.92; break;
      }
    }
  }
  if (d.th >= 1.5) { d.th = 1.5; d.st = 2; d.om = 0; ev('thud', d.x + d.dir * 0.5, d.y + 0.1, 0); }
}
function ballVsAabb(b, x0, y0, x1, y1, e) {
  const qx = clamp(b.bx, x0, x1), qy = clamp(b.by, y0, y1);
  let nx = b.bx - qx, ny = b.by - qy; const d2 = nx * nx + ny * ny;
  if (d2 >= b.r * b.r) return null;
  let pen;
  if (d2 > 1e-10) { const d = Math.sqrt(d2); nx /= d; ny /= d; pen = b.r - d; }
  else {
    const dl = b.bx - x0, dr = x1 - b.bx, db = b.by - y0, dtp = y1 - b.by; const m = Math.min(dl, dr, db, dtp);
    if (m === dtp) { nx = 0; ny = 1; } else if (m === db) { nx = 0; ny = -1; } else if (m === dl) { nx = -1; ny = 0; } else { nx = 1; ny = 0; }
    pen = m + b.r;
  }
  b.bx += nx * pen; b.by += ny * pen;
  const vn = b.vx * nx + b.vy * ny;
  if (vn < 0) {
    const ee = -vn < 1.2 ? 0 : e; b.vx -= (1 + ee) * vn * nx; b.vy -= (1 + ee) * vn * ny;
    if (-vn > 3) { const tx = -ny, ty = nx; const vt = b.vx * tx + b.vy * ty; b.vx -= vt * 0.22 * tx; b.vy -= vt * 0.22 * ty; }
  }
  return { nx: nx, ny: ny, v: -vn };
}
function ballVsSeg(b, ax, ay, bx, by, rad, e, om, px, py) {
  const dx = bx - ax, dy = by - ay;
  let t = ((b.bx - ax) * dx + (b.by - ay) * dy) / (dx * dx + dy * dy); t = clamp(t, 0, 1);
  const qx = ax + dx * t, qy = ay + dy * t;
  let nx = b.bx - qx, ny = b.by - qy; const d2 = nx * nx + ny * ny; const R = b.r + rad;
  if (d2 >= R * R) return null;
  let d = Math.sqrt(d2);
  if (d < 1e-6) { nx = -dy; ny = dx; const l = Math.sqrt(nx * nx + ny * ny) || 1; nx /= l; ny /= l; d = 0; } else { nx /= d; ny /= d; }
  b.bx += nx * (R - d); b.by += ny * (R - d);
  const svx = om * (-(qy - py)), svy = om * (qx - px);
  const rvx = b.vx - svx, rvy = b.vy - svy; const vn = rvx * nx + rvy * ny;
  if (vn < 0) { const ee = -vn < 1.2 ? 0 : e; b.vx -= (1 + ee) * vn * nx; b.vy -= (1 + ee) * vn * ny; }
  return { nx: nx, ny: ny, v: -vn, qx: qx, qy: qy };
}
function ballStep(b, dt) {
  b.vy -= G * dt;
  b.bx += b.vx * dt; b.by += b.vy * dt;
  b.rot += (b.vx / b.r) * dt;
  const r = b.r;
  if (b.bx < r) { b.bx = r; if (b.vx < 0) b.vx = -b.vx * 0.5; }
  if (b.bx > WORLD_W - r) { b.bx = WORLD_W - r; if (b.vx > 0) b.vx = -b.vx * 0.5; }
  if (b.by < r) {
    b.by = r;
    if (b.vy < 0) { if (-b.vy > 2.5) ev('bonk', b.bx, 0.1, -b.vy); if (-b.vy > 3) b.vx *= 0.78; b.vy = (-b.vy < 1.2) ? 0 : -b.vy * 0.28; }
    const dec = PH.roll_res * dt; if (Math.abs(b.vx) <= dec) b.vx = 0; else b.vx -= Math.sign(b.vx) * dec;
  }
  for (let i = 0; i < L.solids.length; i++) { const s = L.solids[i]; const hit = ballVsAabb(b, s.x0, s.y0, s.x1, s.y1, 0.3); if (hit && hit.v > 3) ev('bonk', b.bx, b.by, hit.v); }
  for (let i = 0; i < pieces.length; i++) {
    const p = pieces[i];
    if (p.t === 'ramp') {
      let h1 = ballVsSeg(b, p.lx, p.ly, p.hx, p.hy, 0.02, 0.2, 0, 0, 0);
      const h2 = ballVsSeg(b, p.hx, p.hy, p.hx, p.ly, 0.02, 0.3, 0, 0, 0);
      if ((h1 || h2) && !p.used && !p.lock && (b.vx * b.vx + b.vy * b.vy) > 1) stageHit(p, 'ramp');
    } else if (p.t === 'spring') {
      if (p.cool <= 0 && b.bx > p.box.x0 - 0.05 && b.bx < p.box.x1 + 0.05 && b.by - b.r < p.box.y1 + 0.05 && b.by > p.box.y0 && b.vy < 3) {
        b.vy = PH.spring_v; b.by = Math.max(b.by, p.box.y1 + b.r + 0.02); p.cool = 0.35; p.sq = 1;
        ev('spring', p.x, p.box.y1, 0); stageHit(p, 'springhit');
      }
    } else if (p.t === 'spinner') {
      const dx = b.bx - p.hx, dy = b.by - p.hy; const R = PH.spin_r + b.r; const d2 = dx * dx + dy * dy;
      if (d2 < R * R) {
        let d = Math.sqrt(d2); let nx, ny;
        if (d < 1e-5) { nx = 0; ny = 1; d = 0; } else { nx = dx / d; ny = dy / d; }
        b.bx = p.hx + nx * R; b.by = p.hy + ny * R;
        const vn = b.vx * nx + b.vy * ny;
        if (vn < 0) {
          const sg = p.f === 0 ? 1 : -1;
          b.vx = sg * (0.55 * Math.abs(b.vx) + PH.spin_kick_x); b.vy = PH.spin_kick_y + 0.1 * Math.abs(vn);
          p.act = true; ev('whirl', p.hx, p.hy, 0); stageHit(p, 'spinhit');
        }
      }
    } else if (p.t === 'domino') {
      if (p.st === 0) {
        const hw = PH.dom_w * 0.5, h = PH.dom_h;
        const qx = clamp(b.bx, p.x - hw, p.x + hw), qy = clamp(b.by, p.y, p.y + h);
        const dx = b.bx - qx, dy = b.by - qy;
        if (dx * dx + dy * dy < b.r * b.r) {
          const sp = Math.abs(b.vx);
          if (sp > 0.45 || b.by > p.y + h) {
            let dir = b.vx >= 0 ? 1 : -1; if (sp < 0.45) dir = (b.bx >= p.x) ? 1 : -1;
            topple(p, dir, clamp(0.9 + sp * 0.5, 0.9, 5)); b.vx *= 0.9;
          } else { ballVsAabb(b, p.x - hw, p.y, p.x + hw, p.y + h, 0.1); }
        }
      } else if (p.st === 1) {
        const h = PH.dom_h, hw = PH.dom_w * 0.5;
        const px = p.x + p.dir * hw, py = p.y, sn = Math.sin(p.th), cs = Math.cos(p.th);
        const tx = px + p.dir * sn * h, ty = py + cs * h;
        const ex = tx - px, ey = ty - py;
        let t = ((b.bx - px) * ex + (b.by - py) * ey) / (ex * ex + ey * ey); t = clamp(t, 0, 1);
        const qx = px + ex * t, qy = py + ey * t;
        const nx0 = b.bx - qx; const lead = nx0 * p.dir;
        const dd = Math.sqrt(nx0 * nx0 + (b.by - qy) * (b.by - qy));
        if (dd < b.r + hw) {
          if (lead < 0) {
            const s = Math.max(0.3, t * h);
            const need = (b.vx * p.dir) / s; if (need > p.om) p.om = Math.min(7, need);
            b.vx *= 0.985;
          } else {
            ballVsSeg(b, px, py, tx, ty, hw, 0.2, -p.dir * p.om, px, py);
          }
        }
      }
    }
  }
}
function ballsVsBalls() {
  for (let i = 0; i < pieces.length; i++) {
    const a = pieces[i]; if (a.t !== 'ball') continue;
    for (let j = i + 1; j < pieces.length; j++) {
      const b = pieces[j]; if (b.t !== 'ball') continue;
      const dx = b.bx - a.bx, dy = b.by - a.by; const R = a.r + b.r; const d2 = dx * dx + dy * dy;
      if (d2 >= R * R || d2 < 1e-10) continue;
      const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, pen = (R - d) * 0.5;
      a.bx -= nx * pen; a.by -= ny * pen; b.bx += nx * pen; b.by += ny * pen;
      const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (vn < 0) { const j2 = -(1 + 0.55) * vn * 0.5; a.vx -= j2 * nx; a.vy -= j2 * ny; b.vx += j2 * nx; b.vy += j2 * ny; if (-vn > 1.5) ev('bonk', a.bx, a.by, -vn); }
    }
  }
}
function spinnerSweep() {
  for (let i = 0; i < pieces.length; i++) {
    const sp = pieces[i]; if (sp.t !== 'spinner' || !sp.act) continue;
    for (let j = 0; j < pieces.length; j++) {
      const d = pieces[j]; if (d.t !== 'domino' || d.st !== 0) continue;
      if (Math.abs(d.x - sp.hx) > 1.1) continue;
      const qx = clamp(sp.hx, d.x - 0.08, d.x + 0.08), qy = clamp(sp.hy, d.y, d.y + PH.dom_h);
      const dx = sp.hx - qx, dy = sp.hy - qy;
      if (dx * dx + dy * dy < 0.95 * 0.95) topple(d, d.x >= sp.hx ? 1 : -1, 2.8);
    }
  }
}
function targetsStep() {
  const w = L.wheel;
  for (let i = 0; i < pieces.length; i++) {
    const p = pieces[i];
    let px = 0, py = 0, has = false;
    if (p.t === 'ball') { px = p.bx; py = p.by; has = true; }
    else if (p.t === 'domino' && p.st === 1) {
      px = p.x + p.dir * PH.dom_w * 0.5 + p.dir * Math.sin(p.th) * PH.dom_h; py = p.y + Math.cos(p.th) * PH.dom_h; has = true;
    }
    if (!has) continue;
    const rr = p.t === 'ball' ? p.r : 0.05;
    for (let k = 0; k < L.stars.length; k++) {
      const s = L.stars[k]; if (s.hit) continue;
      const dx = px - s.x, dy = py - s.y;
      if (dx * dx + dy * dy < (PH.star_r + rr) * (PH.star_r + rr)) { s.hit = true; S.stars++; S.stages++; ev('star', s.x, s.y, k); }
    }
    if (!w.reached) {
      const dx = px - w.x, dy = py - clamp(py, w.y0 + 0.45, w.y0 + 1.6);
      if (dx * dx + dy * dy < (w.R + rr * 0.6) * (w.R + rr * 0.6)) {
        w.reached = true; S.stages++; S.won = true; S.winT = S.t; ev('finale', w.x, w.y, 0);
      }
    }
  }
}
function simStep(dt) {
  if (S.phase !== 'run') return;
  S.t += dt;
  let active = false;
  for (let i = 0; i < pieces.length; i++) {
    const p = pieces[i];
    if (p.t === 'spring') { if (p.cool > 0) { p.cool -= dt; active = true; } }
    else if (p.t === 'spinner') { if (p.act) { p.ph += 6.2 * dt; } }
    else if (p.t === 'domino') { if (p.st === 1) { domStep(p, dt); active = true; } }
  }
  for (let i = 0; i < pieces.length; i++) { const p = pieces[i]; if (p.t === 'ball') { ballStep(p, dt); if (p.vx * p.vx + p.vy * p.vy > 0.35) active = true; } }
  ballsVsBalls(); spinnerSweep(); targetsStep();
  if (S.won) { if (S.t - S.winT > 3.4 && S.phase === 'run') { S.phase = 'result'; } }
  else {
    if (active) S.idle = 0; else S.idle += dt;
    if (S.t > 1.0 && S.idle > PH.idle_fail) { S.lost = true; S.phase = 'result'; S.why = 'The chain fizzled out'; }
    else if (S.t > PH.max_run) { S.lost = true; S.phase = 'result'; S.why = 'Out of time'; }
  }
  computeScore();
}


// ===== PASSPORT (set synchronously, before any await) =====
const KEY_DOWN = {};
const pad = [{ x: 0, y: 0, a: false, b: false, x2: false, y2: false }, { x: 0, y: 0, a: false, b: false, x2: false, y2: false }];
const pl = [
  { name: 'P1', c: 8, r: 0, sel: 0, ax: 4.8, face: 0, moving: 0, col: 0x22d3ee, css: '#22d3ee', mvT: 0, mvDir: 0, jumpT: 0 },
  { name: 'P2', c: 26, r: 0, sel: 0, ax: 15.6, face: 0, moving: 0, col: 0xfb923c, css: '#fb923c', mvT: 0, mvDir: 0, jumpT: 0 }
];
const AIP = Object.assign({ move_s: 0.045, select_s: 0.2, place_s: 0.22, help_after_s: 16 }, PARAMS.ai || {});
const ai = { on: true, wait: 0.6, task: null, ready: false, skip: {}, humanIdle: 0, seenP2: false, note: '' };
const game = { shake: 0, time: 0, hudKey: '', best: [0, 0, 0, 0], resultT: 0, prevPhase: 'build', prevWon: false, finaleT: 0, placed: 0, lastBark: {}, lastBarkAny: -9 };

function pressKey(code, holdMs) {
  try {
    window.dispatchEvent(new KeyboardEvent('keydown', { code: code, key: code, bubbles: true }));
    setTimeout(function () { window.dispatchEvent(new KeyboardEvent('keyup', { code: code, key: code, bubbles: true })); }, Math.max(20, holdMs || 80));
  } catch (e) { /* ignore */ }
}
window.__WISHSMITH_PASSPORT__ = {
  schema: 'wishsmith.passport_runtime/1', game_id: META.id, genre: META.genre,
  getState: function () {
    const cur = function (p) { return { x: +(p.ax).toFixed(2), y: 0, z: 0, cursor_c: p.c, cursor_r: p.r, piece: KINDS[p.sel].name }; };
    return {
      score: S.score, phase: S.phase, level: S.lvl, level_name: L ? L.name : '', chain: S.chain, stages: S.stages, stars: S.stars,
      won: S.won, lost: S.lost, time: +S.t.toFixed(2), ai_helper: ai.on, ai_ready: ai.ready, p1: cur(pl[0]), p2: cur(pl[1]),
      pieces_placed: pieces.filter(function (p) { return !p.lock && !p.spawned; }).length, budget_left: Object.assign({}, left),
      wheel_reached: !!(L && L.wheel.reached)
    };
  },
  sendKey: pressKey
};

// ===== AUDIO =====
let AC = null, master = null;
function ensureAudio() {
  if (AC) { if (AC.state === 'suspended') { try { AC.resume(); } catch (e) { /* ignore */ } } return AC; }
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext; if (!Ctor) return null;
    AC = new Ctor(); master = AC.createGain(); master.gain.value = 0.5; master.connect(AC.destination);
  } catch (e) { AC = null; }
  return AC;
}
function tone(f0, f1, dur, type, vol, delay) {
  if (!AC) return;
  try {
    const t0 = AC.currentTime + (delay || 0); const o = AC.createOscillator(); const g = AC.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t0 + dur);
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.02);
  } catch (e) { /* ignore */ }
}
let noiseBuf = null;
function noise(dur, vol, freq, delay) {
  if (!AC) return;
  try {
    if (!noiseBuf) { noiseBuf = AC.createBuffer(1, AC.sampleRate * 0.5, AC.sampleRate); const d = noiseBuf.getChannelData(0); let s = 12345; for (let i = 0; i < d.length; i++) { s = (s * 1664525 + 1013904223) >>> 0; d[i] = (s / 4294967296) * 2 - 1; } }
    const t0 = AC.currentTime + (delay || 0); const src = AC.createBufferSource(); src.buffer = noiseBuf;
    const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 1800; f.Q.value = 1.2;
    const g = AC.createGain(); g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(master); src.start(t0); src.stop(t0 + dur + 0.02);
  } catch (e) { /* ignore */ }
}
const SFX = {
  place: function () { tone(520, 780, 0.09, 'triangle', 0.22); },
  pick: function () { tone(700, 380, 0.09, 'triangle', 0.2); },
  nope: function () { tone(160, 110, 0.16, 'square', 0.14); },
  cycle: function () { tone(880, 1180, 0.05, 'square', 0.09); },
  go: function () { tone(220, 880, 0.35, 'sawtooth', 0.16); noise(0.25, 0.2, 900); },
  tick: function (n) { const k = 1500 + (n % 12) * 70; noise(0.05, 0.28, k); tone(k * 0.5, k * 0.35, 0.05, 'square', 0.07); },
  thud: function () { noise(0.07, 0.12, 400); },
  bonk: function (v) { const a = Math.min(0.3, 0.06 + v * 0.02); tone(150, 70, 0.12, 'sine', a); noise(0.06, a * 0.6, 600); },
  spring: function () { tone(220, 900, 0.28, 'sine', 0.3); tone(440, 1500, 0.2, 'triangle', 0.14, 0.04); },
  whirl: function () { tone(300, 900, 0.4, 'sawtooth', 0.12); tone(900, 300, 0.4, 'triangle', 0.1, 0.15); },
  stage: function () { tone(660, 990, 0.12, 'triangle', 0.22); tone(990, 1320, 0.14, 'triangle', 0.2, 0.09); },
  star: function () { tone(1320, 1760, 0.12, 'sine', 0.25); tone(1760, 2200, 0.16, 'sine', 0.2, 0.08); },
  win: function () { const n = [523, 659, 784, 1047, 1319]; for (let i = 0; i < n.length; i++) tone(n[i], n[i] * 1.01, 0.28, 'triangle', 0.24, i * 0.1); },
  lose: function () { tone(330, 220, 0.3, 'sawtooth', 0.14); tone(247, 150, 0.4, 'sawtooth', 0.12, 0.25); }
};
function sfx(name, a) { if (!AC) return; try { SFX[name](a); } catch (e) { /* ignore */ } }
function bark(clip) {
  try {
    const now = performance.now() / 1000;
    if (now - (game.lastBark[clip] || -99) < 3 || now - game.lastBarkAny < 1.4) return;
    game.lastBark[clip] = now; game.lastBarkAny = now;
    const a = new Audio('./voices/opus/' + clip + '.ogg'); a.volume = 0.85; a.onerror = function () { };
    const p = a.play(); if (p && p.catch) p.catch(function () { });
  } catch (e) { /* ignore */ }
}

// ===== THREE SETUP =====
const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(1280, 720, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = (parseInt(THREE.REVISION, 10) >= 180 || !THREE.PCFSoftShadowMap) ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
const TH = META.theme || {};
const SKY = new THREE.Color(TH.sky || '#7dd3fc');
const scene = new THREE.Scene();
scene.background = SKY; scene.fog = new THREE.Fog(SKY.clone().lerp(new THREE.Color('#ffffff'), 0.35), 38, 90);
const camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 160);
const CAM_BASE = new THREE.Vector3(WORLD_W / 2, 4.2, 21), CAM_LOOK = new THREE.Vector3(WORLD_W / 2, 2.7, 0);
camera.position.copy(CAM_BASE); camera.lookAt(CAM_LOOK);
scene.add(new THREE.HemisphereLight(0xdff4ff, 0x8a7355, 1.15));
const sun = new THREE.DirectionalLight(0xfff1d6, 2.4);
sun.position.set(WORLD_W * 0.3, 15, 12); sun.target.position.set(WORLD_W / 2, 0, 0);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -17; sun.shadow.camera.right = 17; sun.shadow.camera.top = 12; sun.shadow.camera.bottom = -6; sun.shadow.camera.near = 1; sun.shadow.camera.far = 50;
sun.shadow.bias = -0.0004; scene.add(sun); scene.add(sun.target);

function canvasTex(w, h, draw, rep) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (rep) { t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}
// backdrop gradient + soft hills
const backTex = canvasTex(8, 256, function (g, w, h) {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, TH.sky || '#7dd3fc'); gr.addColorStop(0.55, '#e0f7ff'); gr.addColorStop(1, '#fff7e0'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
});
const back = new THREE.Mesh(new THREE.PlaneGeometry(90, 40), new THREE.MeshBasicMaterial({ map: backTex, fog: false }));
back.position.set(WORLD_W / 2, 10, -14); scene.add(back);
const hillMat = new THREE.MeshStandardMaterial({ color: 0x86d68c, roughness: 1 });
for (let i = 0; i < 6; i++) {
  const hill = new THREE.Mesh(new THREE.SphereGeometry(5 + (i % 3) * 1.6, 24, 12), hillMat);
  hill.scale.set(1.6, 0.7, 0.8); hill.position.set(-6 + i * 6.2, -1.4, -10 - (i % 2) * 2); hill.receiveShadow = true; scene.add(hill);
}
const clouds = [];
for (let i = 0; i < 6; i++) {
  const g = new THREE.Group(); const cm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.92 });
  for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.9 + (k % 2) * 0.35, 12, 8), cm); s.position.set(k * 0.95 - 1.4, (k % 2) * 0.3, 0); g.add(s); }
  g.position.set(-8 + i * 7.5, 9 + (i % 3) * 1.4, -9 - (i % 2) * 2); g.userData.sp = 0.25 + (i % 3) * 0.12; scene.add(g); clouds.push(g);
}
// floor (toy table)
const floorTex = canvasTex(256, 256, function (g, w, h) {
  const a = TH.ground || '#a3e635';
  g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(0, 0, w / 2, h / 2); g.fillRect(w / 2, h / 2, w / 2, h / 2);
  g.strokeStyle = 'rgba(0,0,0,0.08)'; g.lineWidth = 3; g.strokeRect(0, 0, w, h);
}, [WORLD_W / 1.2, 4]);
const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.9 });
const floor = new THREE.Mesh(new THREE.BoxGeometry(WORLD_W + 8, 0.7, 12), [new THREE.MeshStandardMaterial({ color: 0x9a6b3f, roughness: 0.8 }), new THREE.MeshStandardMaterial({ color: 0x9a6b3f, roughness: 0.8 }), floorMat, new THREE.MeshStandardMaterial({ color: 0x7a5230 }), new THREE.MeshStandardMaterial({ color: 0x9a6b3f, roughness: 0.8 }), new THREE.MeshStandardMaterial({ color: 0x9a6b3f, roughness: 0.8 })]);
floor.position.set(WORLD_W / 2, -0.35, -1); floor.receiveShadow = true; scene.add(floor);
// build-area grid on a back panel
const gridTex = canvasTex(COLS * 16, ROWS * 16, function (g, w, h) {
  g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(30,64,175,0.28)'; g.lineWidth = 1.5;
  for (let i = 0; i <= COLS; i++) { g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16, h); g.stroke(); }
  for (let j = 0; j <= ROWS; j++) { g.beginPath(); g.moveTo(0, j * 16); g.lineTo(w, j * 16); g.stroke(); }
});
const gridMat = new THREE.MeshBasicMaterial({ map: gridTex, transparent: true, opacity: 0.9, depthWrite: false });
const gridPlane = new THREE.Mesh(new THREE.PlaneGeometry(WORLD_W, WORLD_H), gridMat);
gridPlane.position.set(WORLD_W / 2, WORLD_H / 2, -0.5); scene.add(gridPlane);
const solidGroup = new THREE.Group(); scene.add(solidGroup);

// ===== shared materials / geometry =====
const MAT = {
  ghostOk: new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.45, depthWrite: false }),
  ghostBad: new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.4, depthWrite: false }),
  ghostBp: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.28, depthWrite: false }),
  ghostP: [new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.5, depthWrite: false }), new THREE.MeshBasicMaterial({ color: 0xfb923c, transparent: true, opacity: 0.5, depthWrite: false })],
  ball: [0x2563eb, 0x14b8a6, 0xf59e0b], hole: new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 }),
  ramp: new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.6 }), rampLock: new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.6 }),
  metal: new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.4, roughness: 0.4 }),
  red: new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 }), yellow: new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.5, roughness: 0.3 })
};
const DOM_COLORS = [0xef4444, 0x3b82f6, 0xfacc15, 0x22c55e, 0xa855f7, 0xfb923c];
const domTex = canvasTex(64, 128, function (g, w, h) {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(4, h / 2 - 2, w - 8, 4);
  const pip = function (x, y) { g.beginPath(); g.arc(x, y, 5, 0, 6.3); g.fill(); };
  pip(w / 2, 22); pip(w / 4, 40); pip(3 * w / 4, 40); pip(w / 4, 88); pip(3 * w / 4, 88); pip(w / 2, 106);
});
const domMats = DOM_COLORS.map(function (c) { return new THREE.MeshStandardMaterial({ color: c, map: domTex, roughness: 0.45 }); });
const domGeo = new THREE.BoxGeometry(PH.dom_w, PH.dom_h, 0.7);
const ballGeo = new THREE.SphereGeometry(PH.ball_r, 28, 18); const holeGeo = new THREE.SphereGeometry(0.045, 8, 6);
const rampGeos = {};
function rampGeo(f) {
  if (rampGeos[f]) return rampGeos[f];
  const w = PH.ramp_cols * C, h = PH.ramp_rise; const sh = new THREE.Shape();
  if (f === 0) { sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, h); sh.lineTo(-w / 2, 0); }
  else { sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(-w / 2, h); sh.lineTo(-w / 2, 0); }
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.8, bevelEnabled: false }); g.translate(0, 0, -0.4); rampGeos[f] = g; return g;
}

// ===== labels / pops =====
function makeLabel(w, h, scale) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false });
  const sp = new THREE.Sprite(mat); sp.scale.set(scale, scale * h / w, 1); sp.renderOrder = 20;
  return { sp: sp, cv: cv, g: cv.getContext('2d'), tex: tex, mat: mat, key: '' };
}
function setLabel(lb, text, color, bg) {
  const key = text + '|' + color + '|' + bg; if (lb.key === key) return; lb.key = key;
  const g = lb.g, w = lb.cv.width, h = lb.cv.height; g.clearRect(0, 0, w, h);
  g.font = 'bold ' + Math.floor(h * 0.5) + 'px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const tw = Math.min(w - 8, g.measureText(text).width + 28);
  if (bg) { g.fillStyle = bg; g.beginPath(); g.roundRect ? g.roundRect((w - tw) / 2, 4, tw, h - 8, 14) : g.rect((w - tw) / 2, 4, tw, h - 8); g.fill(); }
  g.lineWidth = 6; g.strokeStyle = 'rgba(15,23,42,0.85)'; g.strokeText(text, w / 2, h / 2 + 2); g.fillStyle = color; g.fillText(text, w / 2, h / 2 + 2);
  lb.tex.needsUpdate = true;
}
const pops = [];
for (let i = 0; i < 8; i++) { const lb = makeLabel(320, 80, 2.6); lb.sp.visible = false; lb.life = 0; scene.add(lb.sp); pops.push(lb); }
let popIdx = 0;
function pop(text, x, y, color, big) {
  const lb = pops[popIdx++ % pops.length]; setLabel(lb, text, color || '#fde047', null);
  lb.sp.visible = true; lb.life = 1.3; lb.big = big ? 1.7 : 1; lb.sp.position.set(x, y, 1.2); lb.x = x; lb.y = y;
}

// ===== particles =====
const NP = 520; const pPos = new Float32Array(NP * 3), pCol = new Float32Array(NP * 3);
const pVel = new Float32Array(NP * 3), pLife = new Float32Array(NP), pGrav = new Float32Array(NP);
for (let i = 0; i < NP; i++) pPos[i * 3 + 1] = -200;
const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
const pPoints = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 0.2, vertexColors: true, transparent: true, depthWrite: false, sizeAttenuation: true }));
pPoints.frustumCulled = false; scene.add(pPoints);
let pCursor = 0; const tmpCol = new THREE.Color();
const CONFETTI = [0xef4444, 0xfacc15, 0x22c55e, 0x3b82f6, 0xec4899, 0xf97316, 0xffffff];
function burst(x, y, z, n, spd, colors, life, grav, up) {
  for (let k = 0; k < n; k++) {
    const i = pCursor; pCursor = (pCursor + 1) % NP; const a = Math.random() * 6.283, s = spd * (0.35 + Math.random() * 0.65);
    pPos[i * 3] = x; pPos[i * 3 + 1] = y; pPos[i * 3 + 2] = z;
    pVel[i * 3] = Math.cos(a) * s; pVel[i * 3 + 1] = Math.sin(a) * s * 0.8 + (up || 0); pVel[i * 3 + 2] = (Math.random() - 0.5) * s * 0.8;
    pLife[i] = life * (0.6 + Math.random() * 0.5); pGrav[i] = grav;
    tmpCol.set(colors[(Math.random() * colors.length) | 0]); pCol[i * 3] = tmpCol.r; pCol[i * 3 + 1] = tmpCol.g; pCol[i * 3 + 2] = tmpCol.b;
  }
}
function updateParticles(dt) {
  for (let i = 0; i < NP; i++) {
    if (pLife[i] <= 0) continue; pLife[i] -= dt;
    if (pLife[i] <= 0) { pPos[i * 3 + 1] = -200; continue; }
    pVel[i * 3 + 1] -= pGrav[i] * dt; pPos[i * 3] += pVel[i * 3] * dt; pPos[i * 3 + 1] += pVel[i * 3 + 1] * dt; pPos[i * 3 + 2] += pVel[i * 3 + 2] * dt;
    if (pPos[i * 3 + 1] < 0.02) { pPos[i * 3 + 1] = 0.02; pVel[i * 3 + 1] *= -0.3; pVel[i * 3] *= 0.8; }
  }
  pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true;
}
const DUST = [0xffffff, 0xfef3c7, 0xe2e8f0];


// ===== GLB holders =====
const gltfCache = {};
function loadGlb(id) {
  if (!gltfCache[id]) {
    gltfCache[id] = (async function () {
      try { return await new GLTFLoader().loadAsync('./assets/' + id + '.glb'); } catch (e) { return null; }
    })();
  }
  return gltfCache[id];
}
function makeHolder(parent) {
  const root = new THREE.Group(); if (parent) parent.add(root);
  return { root: root, fallback: null, model: null, mixer: null, clips: {}, actions: {}, cur: null, base: 'idle', shot: 0, ts: 1 };
}
function attachGlb(h, id, o) {
  loadGlb(id).then(function (g) {
    if (!g || !h.root) return;
    try {
      const m = SkeletonUtils.clone(g.scene); m.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(m); const size = box.getSize(new THREE.Vector3()); const ctr = box.getCenter(new THREE.Vector3());
      const s = o.h ? o.h / Math.max(0.01, size.y) : o.w / Math.max(0.01, size.x);
      const pivot = new THREE.Group(); m.scale.setScalar(s); m.position.set(-ctr.x * s, -box.min.y * s, -ctr.z * s); pivot.add(m);
      m.traverse(function (n) { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; n.frustumCulled = false; } });
      h.root.add(pivot); h.model = pivot; h.mixer = new THREE.AnimationMixer(m);
      for (let i = 0; i < g.animations.length; i++) h.clips[g.animations[i].name.toLowerCase()] = g.animations[i];
      if (h.fallback) h.fallback.visible = false;
      cross(h, h.base, h.idleTs);
    } catch (e) { /* keep fallback */ }
  });
}
function getAction(h, name) {
  const c = h.clips[name]; if (!c) return null;
  if (!h.actions[name]) h.actions[name] = h.mixer.clipAction(c);
  return h.actions[name];
}
function cross(h, name, ts) {
  if (!h.mixer) { h.base = name; return; }
  const a = getAction(h, name); if (!a) return;
  h.base = name; a.setLoop(THREE.LoopRepeat, Infinity); a.clampWhenFinished = false; a.timeScale = (ts === undefined ? 1 : ts); a.enabled = true;
  if (h.cur && h.cur !== a) { a.reset().play(); h.cur.crossFadeTo(a, 0.18, false); } else if (!h.cur) { a.reset().play(); }
  h.cur = a;
}
function shot(h, name, keepBase) {
  if (!h.mixer) return; const a = getAction(h, name); if (!a) return;
  a.reset(); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; a.timeScale = 1; a.enabled = true; a.play();
  if (h.cur && h.cur !== a) h.cur.crossFadeTo(a, 0.1, false);
  h.cur = a; h.shot = (h.clips[name].duration || 0.8) + 0.05; h.keep = keepBase || h.base;
}
function updateHolder(h, dt) {
  if (h.mixer) h.mixer.update(dt);
  if (h.shot > 0) { h.shot -= dt; if (h.shot <= 0) { const b = h.keep; h.cur = null; cross(h, b); } }
}

// ===== procedural piece meshes =====
function addMesh(parent, geo, mat, x, y, z) { const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; }
function procPiece(kidx, ghostMat) {
  const k = KINDS[kidx]; const g = new THREE.Group();
  const gm = ghostMat || null;
  if (k.t === 'domino') { const m = addMesh(g, domGeo, gm || domMats[0], 0, PH.dom_h / 2, 0); g.userData.body = m; }
  else if (k.t === 'ball') { const m = addMesh(g, ballGeo, gm || new THREE.MeshStandardMaterial({ color: MAT.ball[0], roughness: 0.25, metalness: 0.1 }), 0, 0, 0); g.userData.body = m; if (!gm) { const r = PH.ball_r; for (let i = 0; i < 3; i++) { const a = 0.5 + i * 0.5; addMesh(m, holeGeo, MAT.hole, Math.cos(a) * r * 0.55, Math.sin(a + 0.4) * r * 0.5, r * 0.8).castShadow = false; } } }
  else if (k.t === 'spring') {
    addMesh(g, new THREE.CylinderGeometry(0.5, 0.55, 0.12, 20), gm || MAT.metal, 0, 0.06, 0);
    const coil = addMesh(g, new THREE.CylinderGeometry(0.2, 0.2, 0.26, 12), gm || MAT.red, 0, 0.25, 0); g.userData.coil = coil;
    const top = addMesh(g, new THREE.CylinderGeometry(0.52, 0.5, 0.1, 20), gm || MAT.yellow, 0, 0.45, 0); g.userData.top = top;
  } else if (k.t === 'spinner') {
    addMesh(g, new THREE.CylinderGeometry(0.1, 0.22, PH.spin_hub, 10), gm || MAT.metal, 0, PH.spin_hub / 2, 0);
    const arm = new THREE.Group(); arm.position.set(0, PH.spin_hub, 0.12); g.add(arm); g.userData.arm = arm;
    addMesh(arm, new THREE.BoxGeometry(1.5, 0.16, 0.08), gm || MAT.red, 0, 0, 0); addMesh(arm, new THREE.BoxGeometry(0.16, 1.5, 0.08), gm || MAT.yellow, 0, 0, 0.02);
    addMesh(arm, new THREE.SphereGeometry(0.14, 10, 8), gm || MAT.metal, 0, 0, 0.06);
  } else {
    const m = addMesh(g, rampGeo(k.f), gm || MAT.ramp, 0, 0, 0); g.userData.body = m;
  }
  return g;
}

// ===== level scene =====
const solidMeshes = [], starMeshes = [];
let wheelH = null, koalaH = null, wheelFallbackDisc = null;
const views = new Map();
const piecesGroup = new THREE.Group(); scene.add(piecesGroup);
let planGhosts = [];
const STRIPE = ['#fb7185', '#38bdf8', '#facc15', '#4ade80', '#c084fc'];
function buildLevelScene() {
  while (solidGroup.children.length) solidGroup.remove(solidGroup.children[0]);
  views.forEach(function (v) { piecesGroup.remove(v.root); }); views.clear();
  starMeshes.length = 0; planGhosts.forEach(function (g) { scene.remove(g); }); planGhosts = [];
  for (let i = 0; i < L.solids.length; i++) {
    const s = L.solids[i]; const w = s.x1 - s.x0, h = s.y1 - s.y0;
    const tex = canvasTex(64, 64, function (g, ww, hh) { g.fillStyle = STRIPE[i % STRIPE.length]; g.fillRect(0, 0, ww, hh); g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(0, 0, ww / 2, hh / 2); g.fillRect(ww / 2, hh / 2, ww / 2, hh / 2); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 3; g.strokeRect(1, 1, ww - 2, hh - 2); }, [w / C, h / C]);
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 1.4), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }));
    m.position.set((s.x0 + s.x1) / 2, (s.y0 + s.y1) / 2, 0); m.castShadow = true; m.receiveShadow = true; solidGroup.add(m);
  }
  // stars (bells)
  for (let i = 0; i < L.stars.length; i++) {
    const s = L.stars[i]; const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.3), MAT.yellow); m.position.set(s.x, s.y, 0); m.castShadow = true;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 8, 24), new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.6 })); m.add(ring);
    scene.add(m); m.userData.base = s.y; starMeshes.push(m);
  }
  // wheel + koala
  if (wheelH) scene.remove(wheelH.root);
  wheelH = makeHolder(scene); wheelH.root.position.set(L.wheel.x, L.wheel.y0, 0); wheelH.base = 'idle'; wheelH.idleTs = 0;
  const fb = new THREE.Group();
  const discTex = canvasTex(256, 256, function (g, w, h) { const n = 8; for (let i = 0; i < n; i++) { g.fillStyle = CONFETTI[i % 6] === 0xffffff ? '#a78bfa' : '#' + ('000000' + CONFETTI[i % 6].toString(16)).slice(-6); g.beginPath(); g.moveTo(w / 2, h / 2); g.arc(w / 2, h / 2, w / 2 - 2, i * 6.283 / n, (i + 1) * 6.283 / n); g.closePath(); g.fill(); } g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 4, 0, 6.3); g.stroke(); });
  wheelFallbackDisc = addMesh(fb, new THREE.CylinderGeometry(1.05, 1.05, 0.25, 32), new THREE.MeshStandardMaterial({ map: discTex, roughness: 0.5 }), 0, 1.3, 0); wheelFallbackDisc.rotation.x = Math.PI / 2;
  addMesh(fb, new THREE.CylinderGeometry(0.12, 0.2, 1.3, 10), MAT.metal, 0, 0.65, -0.2); addMesh(fb, new THREE.ConeGeometry(0.14, 0.4, 8), MAT.red, 0, 2.55, 0.15);
  wheelH.fallback = fb; wheelH.root.add(fb); attachGlb(wheelH, 'anim_party_prize_wheel_spin', { h: PH.wheel_h });
  if (koalaH) scene.remove(koalaH.root);
  koalaH = makeHolder(scene); koalaH.root.position.set(L.wheel.x > WORLD_W * 0.7 ? L.wheel.x - 1.8 : L.wheel.x + 1.8, L.wheel.y0, -0.9);
  const kf = new THREE.Group(); addMesh(kf, new THREE.SphereGeometry(0.4, 14, 10), new THREE.MeshStandardMaterial({ color: 0x9ca3af }), 0, 0.45, 0); addMesh(kf, new THREE.SphereGeometry(0.28, 12, 8), new THREE.MeshStandardMaterial({ color: 0xcbd5e1 }), 0, 1.0, 0);
  koalaH.fallback = kf; koalaH.root.add(kf); koalaH.base = 'idle'; attachGlb(koalaH, 'anim_koala_cute', { h: 1.05 });
  // plan ghosts
  for (let i = 0; i < L.plan.length; i++) {
    const it = L.plan[i]; const kidx = kindOf(it.t, it.f); const g = procPiece(kidx, MAT.ghostBp); const bx = previewBox(KINDS[kidx], it.c, it.r);
    if (bx) { g.position.set(it.t === 'ball' ? (bx.x0 + bx.x1) / 2 : (bx.x0 + bx.x1) / 2, it.t === 'ball' ? (bx.y0 + bx.y1) / 2 : bx.y0, 0); }
    g.visible = false; scene.add(g); planGhosts.push(g);
  }
}

function pieceView(p) {
  const v = { id: p.id, root: new THREE.Group(), kind: p.t, pop: 0.28, sq: 0, fired: false, body: null, arm: null, h: null, last: 0 };
  piecesGroup.add(v.root);
  if (p.t === 'domino') { const m = new THREE.Mesh(domGeo, domMats[(p.c * 7 + p.id) % domMats.length]); m.castShadow = true; m.receiveShadow = true; m.position.y = PH.dom_h / 2; v.root.add(m); v.body = m; }
  else if (p.t === 'ball') {
    const g = procPiece(1); const m = g.userData.body; m.material = new THREE.MeshStandardMaterial({ color: p.starter ? 0xf59e0b : (p.spawned ? MAT.ball[1] : MAT.ball[0]), roughness: 0.22, metalness: 0.12 });
    v.root.add(g); v.body = m;
  } else if (p.t === 'ramp') {
    const m = new THREE.Mesh(rampGeo(p.f), p.lock ? MAT.rampLock : MAT.ramp); m.castShadow = true; m.receiveShadow = true; v.root.add(m); v.root.position.set(p.x, p.y, 0);
  } else if (p.t === 'spring') {
    const g = procPiece(2); v.coil = g.userData.coil; v.top = g.userData.top; v.h = makeHolder(v.root); v.h.fallback = g; v.h.root.add(g); v.h.base = 'idle'; v.root.position.set(p.x, p.y, 0);
    attachGlb(v.h, 'anim_plat_spring_bounce', { w: 1.0 });
  } else if (p.t === 'spinner') {
    const g = procPiece(p.f === 0 ? 3 : 4); v.arm = g.userData.arm; v.h = makeHolder(v.root); v.h.fallback = g; v.h.root.add(g); v.h.base = 'idle'; v.h.idleTs = 0; v.root.position.set(p.x, p.y, 0);
    attachGlb(v.h, 'anim_golf_windmill_spin', { h: PH.spin_h });
  }
  return v;
}
function updateView(v, p, dt) {
  if (v.pop > 0) v.pop -= dt;
  const pk = v.pop > 0 ? 1 + Math.sin((v.pop / 0.28) * 3.14) * 0.22 : 1;
  if (p.t === 'domino') {
    const hw = PH.dom_w / 2;
    if (p.st === 0) { v.root.position.set(p.x, p.y, 0); v.root.rotation.z = 0; v.body.position.x = 0; v.root.scale.set(1 / pk, pk, 1); }
    else { v.root.position.set(p.x + p.dir * hw, p.y, 0); v.root.rotation.z = -p.dir * p.th; v.body.position.x = -p.dir * hw; v.root.scale.set(1, 1, 1); }
  } else if (p.t === 'ball') {
    v.root.position.set(p.bx, p.by, 0); v.body.rotation.z = -p.rot; v.root.scale.set(pk, 1 / pk, pk);
  } else if (p.t === 'ramp') { v.root.scale.set(1, pk, 1); }
  else if (p.t === 'spring') {
    if (p.cool > 0.3 && !v.fired) { v.fired = true; v.sq = 1; if (v.h) shot(v.h, 'activate', 'idle'); }
    if (p.cool <= 0) v.fired = false;
    if (v.sq > 0) v.sq = Math.max(0, v.sq - dt * 3.5);
    const sy = 1 - 0.35 * Math.sin(v.sq * 3.14) + (pk - 1); v.root.scale.set(1 + 0.2 * Math.sin(v.sq * 3.14), sy, 1);
    updateHolder(v.h, dt);
  } else if (p.t === 'spinner') {
    if (p.act && !v.fired) { v.fired = true; cross(v.h, 'activate', p.f === 0 ? 1 : -1); }
    if (!p.act && v.fired) { v.fired = false; cross(v.h, 'idle', 0); }
    if (v.arm) v.arm.rotation.z = (p.f === 0 ? 1 : -1) * p.ph;
    v.root.scale.set(pk, pk, pk); updateHolder(v.h, dt);
  }
}
function syncViews(dt) {
  const seen = new Set();
  for (let i = 0; i < pieces.length; i++) {
    const p = pieces[i]; seen.add(p.id);
    let v = views.get(p.id); if (!v) { v = pieceView(p); views.set(p.id, v); }
    updateView(v, p, dt);
  }
  views.forEach(function (v, id) { if (!seen.has(id)) { piecesGroup.remove(v.root); views.delete(id); } });
}

// ===== avatars + cursors =====
function makeAvatar(id, color, h) {
  const holder = makeHolder(scene);
  const fb = new THREE.Group(); const cm = new THREE.MeshStandardMaterial({ color: color, roughness: 0.6 });
  addMesh(fb, new THREE.CapsuleGeometry(0.3, 0.6, 6, 12), cm, 0, 0.65, 0); addMesh(fb, new THREE.SphereGeometry(0.28, 14, 10), new THREE.MeshStandardMaterial({ color: 0xfde7c8 }), 0, 1.3, 0);
  addMesh(fb, new THREE.SphereGeometry(0.05, 8, 6), MAT.hole, -0.1, 1.35, 0.25); addMesh(fb, new THREE.SphereGeometry(0.05, 8, 6), MAT.hole, 0.1, 1.35, 0.25);
  holder.fallback = fb; holder.root.add(fb); attachGlb(holder, id, { h: h });
  return holder;
}
const avatars = [makeAvatar('anim_hero_gardener', 0x22d3ee, 1.6), makeAvatar('anim_hero_adventurer', 0xfb923c, 1.55)];
avatars[0].root.position.set(pl[0].ax, 0, -1.7); avatars[1].root.position.set(pl[1].ax, 0, -2.4);
const cursors = [];
for (let i = 0; i < 2; i++) {
  const root = new THREE.Group(); scene.add(root);
  const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(C, C, 0.9)), new THREE.LineBasicMaterial({ color: pl[i].col })); root.add(frame);
  const ghosts = []; for (let k = 0; k < KINDS.length; k++) { const gg = procPiece(k, MAT.ghostP[i]); gg.visible = false; scene.add(gg); ghosts.push(gg); }
  const lb = makeLabel(384, 72, 3.0); scene.add(lb.sp);
  const beam = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: pl[i].col, transparent: true, opacity: 0.55 })); beam.frustumCulled = false; scene.add(beam);
  cursors.push({ root: root, frame: frame, ghosts: ghosts, lb: lb, beam: beam, ok: true, why: '' });
}

// ===== game flow =====
function bestKey() { return S.lvl; }
function startLevel(i) {
  loadLevel(i); buildLevelScene();
  pl[0].c = Math.min(8, COLS - 1); pl[0].r = 0; pl[1].c = 26; pl[1].r = 0; pl[0].sel = 0; pl[1].sel = 0;
  ai.task = null; ai.ready = false; ai.skip = {}; ai.humanIdle = 0; ai.wait = 0.8; game.finaleT = 0; game.resultT = 0; game.prevPhase = 'build'; game.prevWon = false;
  planDone = {}; hudDirty();
  bark(i === 0 ? 'guide_coop_join' : 'guide_welcome');
}
function hudDirty() { game.hudKey = ''; }
function cycleSel(p, dir) {
  const me = pl[p]; let k = me.sel;
  for (let n = 0; n < KINDS.length; n++) { k = (k + dir + KINDS.length) % KINDS.length; if ((L.budget[KINDS[k].t] || 0) > 0) { me.sel = k; break; } }
  sfx('cycle'); hudDirty();
}
function cellCenter(c, r) { return { x: (c + 0.5) * C, y: (r + 0.5) * C }; }
function doPlace(p) {
  const me = pl[p];
  if (S.phase === 'result') { if (game.resultT > 0.9) { if (S.won) nextLevel(); else retry(); } return; }
  if (S.phase === 'run') {
    if (L.sandbox && left.ball > 0) { const cc = cellCenter(me.c, me.r); spawnBall(cc.x, cc.y); left.ball--; sfx('place'); burst(cc.x, cc.y, 0.3, 8, 3, DUST, 0.5, 4); hudDirty(); }
    else { me.jumpT = 0.6; shot(avatars[p], 'jump', 'idle'); }
    return;
  }
  const rem = removeAt(me.c, me.r);
  if (rem) { sfx('pick'); const cc = cellCenter(me.c, me.r); burst(cc.x, cc.y, 0.3, 8, 2.5, DUST, 0.5, 3); pop('picked up', cc.x, cc.y + 0.9, '#e2e8f0'); hudDirty(); return; }
  const res = placeAt(me.sel, me.c, me.r, p + 1);
  if (res.ok) {
    sfx('place'); game.placed++; me.jumpT = 0.5; shot(avatars[p], 'jump', 'idle'); const b = res.p.box;
    burst((b.x0 + b.x1) / 2, b.y0 + 0.05, 0.3, 10, 2.8, DUST, 0.55, 3); if (p === 0) ai.humanIdle = 0; hudDirty();
  } else { sfx('nope'); game.shake = Math.max(game.shake, 0.08); const cc = cellCenter(me.c, me.r); pop(res.why, cc.x, cc.y + 0.8, '#fca5a5'); }
  return res;
}
function goRun() {
  if (S.phase !== 'build') return;
  startRun(); sfx('go'); bark('guide_party_start'); game.shake = 0.12;
  shot(avatars[0], 'jump', 'idle'); shot(avatars[1], 'jump', 'idle'); hudDirty();
}
function retry() { resetRun(); game.finaleT = 0; game.resultT = 0; game.prevPhase = 'build'; game.prevWon = false; if (wheelH) { cross(wheelH, 'idle', 0); } for (let i = 0; i < starMeshes.length; i++) starMeshes[i].visible = true; sfx('pick'); hudDirty(); }
function nextLevel() { const n = Math.min(LEVELS.length - 1, S.lvl + 1); startLevel(n); }
function clearAll() { if (S.phase !== 'build') return; clearPlaced(); ai.task = null; ai.skip = {}; planDone = {}; sfx('pick'); hudDirty(); }
function planSatisfied(it) {
  for (let i = 0; i < pieces.length; i++) { const p = pieces[i]; if (p.t === it.t && p.c === it.c && p.r === it.r && p.f === (it.f || 0) && !p.spawned) return true; }
  return false;
}
let planDone = {};

// ===== AI partner (P2) =====
function aiUpdate(dt) {
  if (!ai.on || S.phase !== 'build') return;
  ai.humanIdle += dt;
  const helpAll = L.sandbox || ai.humanIdle > AIP.help_after_s;
  ai.wait -= dt; if (ai.wait > 0) return;
  const me = pl[1];
  if (!ai.task) {
    for (let i = 0; i < L.plan.length; i++) {
      const it = L.plan[i];
      if (ai.skip[i] || planSatisfied(it)) continue;
      if (it.o === 'p1' && !helpAll) continue;
      ai.task = it; ai.taskIdx = i; break;
    }
    if (!ai.task) { ai.ready = true; ai.wait = 0.25; return; }
    ai.ready = false;
  }
  const it = ai.task;
  if (me.c !== it.c || me.r !== it.r) {
    if (me.c !== it.c) me.c += me.c < it.c ? 1 : -1; else me.r += me.r < it.r ? 1 : -1;
    ai.wait = AIP.move_s; return;
  }
  const kidx = kindOf(it.t, it.f);
  if (me.sel !== kidx) { me.sel = kidx; sfx('cycle'); ai.wait = AIP.select_s; hudDirty(); return; }
  const res = doPlace(1);
  if (!res || !res.ok) ai.skip[ai.taskIdx] = true;
  ai.task = null; ai.wait = AIP.place_s;
}

// ===== input =====
const P_KEYS = [
  { l: 'KeyA', r: 'KeyD', u: 'KeyW', d: 'KeyS', act: ['Space'], cyc: 'KeyQ', prev: 'KeyE', go: 'KeyF' },
  { l: 'ArrowLeft', r: 'ArrowRight', u: 'ArrowUp', d: 'ArrowDown', act: ['Enter', 'NumpadEnter'], cyc: 'ShiftRight', prev: 'Period', go: 'Slash' }
];
const tapq = {};
const mv = [{ dx: 0, dy: 0, t: 0 }, { dx: 0, dy: 0, t: 0 }];
function humanP2Seen() { if (!ai.seenP2) { ai.seenP2 = true; ai.on = false; ai.task = null; hudDirty(); } }
window.addEventListener('keydown', function (e) {
  ensureAudio();
  const code = e.code; const first = !KEY_DOWN[code]; KEY_DOWN[code] = true; tapq[code] = true;
  if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Slash', 'Tab'].indexOf(code) >= 0) e.preventDefault();
  if (!first || e.repeat) return;
  for (let p = 0; p < 2; p++) {
    const k = P_KEYS[p];
    if (p === 1 && (code === k.l || code === k.r || code === k.u || code === k.d || k.act.indexOf(code) >= 0 || code === k.cyc || code === k.go)) humanP2Seen();
    if (k.act.indexOf(code) >= 0) { if (S.phase === 'build' && p === 0) ai.humanIdle = 0; doPlace(p); }
    else if (code === k.cyc) { if (S.phase === 'build') cycleSel(p, 1); }
    else if (code === k.prev) { if (S.phase === 'build') cycleSel(p, -1); }
    else if (code === k.go) { goRun(); }
  }
  if (code === 'KeyR') { if (S.phase !== 'build') retry(); else { sfx('pick'); } }
  else if (code === 'KeyC') clearAll();
  else if (code === 'KeyH') { ai.on = !ai.on; ai.seenP2 = false; ai.task = null; hudDirty(); sfx('cycle'); }
  else if (code === 'KeyB') { L.blueprint = !L.blueprint; hudDirty(); sfx('cycle'); }
  else if (code === 'KeyN') { if (S.phase === 'result') { if (S.won) nextLevel(); else retry(); } }
  else if (code.indexOf('Digit') === 0) { const n = parseInt(code.slice(5), 10) - 1; if (n >= 0 && n < LEVELS.length) startLevel(n); }
});
window.addEventListener('keyup', function (e) { KEY_DOWN[e.code] = false; });
window.addEventListener('pointerdown', ensureAudio);
function dirOf(p) {
  const k = P_KEYS[p]; let dx = 0, dy = 0;
  const dn = function (c) { return KEY_DOWN[c] || tapq[c]; };
  if (dn(k.l)) dx -= 1; if (dn(k.r)) dx += 1; if (dn(k.u)) dy += 1; if (dn(k.d)) dy -= 1;
  const g = pad[p]; if (g.x < -0.5) dx = -1; if (g.x > 0.5) dx = 1; if (g.y < -0.5) dy = 1; if (g.y > 0.5) dy = -1;
  if (dx !== 0 && dy !== 0) { if (Math.abs(g.x) > Math.abs(g.y) || !(g.x || g.y)) dy = 0; else dx = 0; }
  return [dx, dy];
}
function movePlayers(dt) {
  for (let p = 0; p < 2; p++) {
    if (p === 1 && ai.on) continue;
    const d = dirOf(p); const m = mv[p]; const me = pl[p];
    if (d[0] === 0 && d[1] === 0) { m.dx = 0; m.dy = 0; m.t = 0; me.moving = Math.max(0, me.moving - dt * 4); continue; }
    if (p === 1 && !ai.seenP2) { /* pad or key moves hand over */ }
    let step = false;
    if (d[0] !== m.dx || d[1] !== m.dy) { m.dx = d[0]; m.dy = d[1]; m.t = 0.24; step = true; }
    else { m.t -= dt; if (m.t <= 0) { m.t = 0.07; step = true; } }
    if (step) { me.c = Math.max(0, Math.min(COLS - 1, me.c + d[0])); me.r = Math.max(0, Math.min(ROWS - 1, me.r + d[1])); me.moving = 1; if (p === 1) humanP2Seen(); }
  }
  for (const k in tapq) tapq[k] = false;
}
const padPrev = [{ a: false, x: false, y: false }, { a: false, x: false, y: false }];
function pollGamepads() {
  let pads = null; try { pads = navigator.getGamepads ? navigator.getGamepads() : null; } catch (e) { pads = null; }
  for (let p = 0; p < 2; p++) {
    const g = pads && pads[p]; const st = pad[p];
    if (!g) { st.x = 0; st.y = 0; continue; }
    let x = g.axes[0] || 0, y = g.axes[1] || 0;
    if (g.buttons[14] && g.buttons[14].pressed) x = -1; if (g.buttons[15] && g.buttons[15].pressed) x = 1; if (g.buttons[12] && g.buttons[12].pressed) y = -1; if (g.buttons[13] && g.buttons[13].pressed) y = 1;
    st.x = x; st.y = y;
    const a = !!(g.buttons[0] && g.buttons[0].pressed), xb = !!((g.buttons[2] && g.buttons[2].pressed) || (g.buttons[5] && g.buttons[5].pressed)), yb = !!((g.buttons[3] && g.buttons[3].pressed) || (g.buttons[9] && g.buttons[9].pressed));
    const pv = padPrev[p];
    if (a || xb || yb || Math.abs(x) > 0.5 || Math.abs(y) > 0.5) { ensureAudio(); if (p === 1) humanP2Seen(); }
    if (a && !pv.a) doPlace(p); if (xb && !pv.x && S.phase === 'build') cycleSel(p, 1); if (yb && !pv.y) goRun();
    pv.a = a; pv.x = xb; pv.y = yb;
  }
}


// ===== events -> juice =====
function handleEvents() {
  for (let i = 0; i < EVQ.length; i++) {
    const e = EVQ[i];
    if (e.k === 'tick') {
      sfx('tick', e.n); burst(e.x, 0.12, 0.2, 3, 1.6, DUST, 0.35, 4);
      if (e.n % 5 === 0) { pop('Chain x' + e.n, e.x, e.y + 1.1, '#fde047'); game.shake = Math.max(game.shake, 0.05); }
    } else if (e.k === 'thud') { sfx('thud'); burst(e.x, 0.08, 0.3, 4, 1.8, DUST, 0.4, 3); }
    else if (e.k === 'bonk') { sfx('bonk', e.n); burst(e.x, Math.max(0.1, e.y - 0.2), 0.3, 5, 2.5, DUST, 0.4, 4); game.shake = Math.max(game.shake, Math.min(0.12, e.n * 0.01)); }
    else if (e.k === 'spring') { sfx('spring'); burst(e.x, e.y + 0.1, 0.3, 14, 4.5, [0xfde047, 0xffffff, 0xf97316], 0.6, 6, 2); game.shake = Math.max(game.shake, 0.18); bark('race_boost'); }
    else if (e.k === 'whirl') { sfx('whirl'); burst(e.x, e.y, 0.3, 16, 5, [0xef4444, 0xfde047, 0xffffff], 0.7, 5); game.shake = Math.max(game.shake, 0.16); bark('golf_nice_putt'); }
    else if (e.k === 'stage') { sfx('stage'); pop('+150 Stage ' + e.n, e.x, e.y + 0.8, '#86efac', true); }
    else if (e.k === 'star') { sfx('star'); pop('+100 Bell!', e.x, e.y + 0.8, '#fde047', true); burst(e.x, e.y, 0.3, 24, 5, [0xfde047, 0xffffff, 0xfb923c], 0.9, 3); if (starMeshes[e.n]) starMeshes[e.n].visible = false; }
    else if (e.k === 'go') { /* handled in goRun */ }
    else if (e.k === 'finale') {
      sfx('win'); bark('guide_celebrate'); game.finaleT = 0.001; game.shake = 0.4;
      burst(e.x, e.y, 0.6, 140, 9, CONFETTI, 2.6, 7, 4); burst(e.x - 1.5, 1, 0.6, 50, 7, CONFETTI, 2.2, 7, 5); burst(e.x + 1.5, 1, 0.6, 50, 7, CONFETTI, 2.2, 7, 5);
      pop('FINALE!', e.x, e.y + 2.3, '#fde047', true); if (wheelH) cross(wheelH, 'activate', 1);
      if (koalaH) shot(koalaH, 'wave', 'idle'); shot(avatars[0], 'jump', 'idle'); shot(avatars[1], 'jump', 'idle');
    }
  }
  EVQ.length = 0;
}

// ===== HUD =====
const elTl = document.getElementById('hud-tl'), elScore = document.getElementById('score-box'), elSub = document.getElementById('sub-box'), elHint = document.getElementById('hint-box');
function hudUpdate() {
  const ph = S.phase.toUpperCase();
  const key = [S.phase, S.lvl, S.score, S.chain, S.stages, Math.floor(S.t * 4), ai.on, ai.ready, pl[0].sel, pl[1].sel, left.domino, left.ball, left.spring, left.spinner, left.ramp, S.won, game.best[S.lvl], L.blueprint, ai.humanIdle > AIP.help_after_s].join('|');
  if (key === game.hudKey) return; game.hudKey = key;
  elTl.innerHTML = '<b>Domino Chain Lab</b><br>' + (S.lvl + 1) + '. ' + L.name + ' - ' + ph;
  elScore.innerHTML = '<b>Score ' + S.score + '</b><br>Chain ' + S.chain + ' | Stages ' + S.stages + ' | Best ' + game.best[S.lvl];
  let sub;
  if (S.phase === 'build') sub = 'P1 ' + KINDS[pl[0].sel].name + ' | P2 ' + KINDS[pl[1].sel].name + '<br>Left D' + left.domino + ' B' + left.ball + ' S' + left.spring + ' W' + left.spinner + ' R' + left.ramp;
  else if (S.phase === 'run') sub = 'RUN ' + S.t.toFixed(1) + 's | Par ' + L.par + 's<br>' + (L.sandbox ? 'Space/Enter: spare ball (' + left.ball + ')' : 'Watch the chain reaction!');
  else sub = (S.won ? 'WIN! Time ' + S.winT.toFixed(1) + 's' : (S.why || 'Try again')) + '<br>' + (S.won ? 'Wheel reached, confetti!' : 'Rebuild and re-run');
  elSub.innerHTML = sub;
  let hint;
  if (S.phase === 'build') {
    hint = 'P1 WASD move, Space place/pick, Q/E piece, F GO | P2 Arrows, Enter place/pick, RShift piece, / GO | AI P2 ' + (ai.on ? 'ON' : 'OFF') + ' (H) | 1-4 level, B blueprint, C clear';
  } else if (S.phase === 'run') hint = 'Chain reaction running! R: back to build | AI P2 ' + (ai.on ? 'ON' : 'OFF') + ' (H)';
  else hint = (S.won ? 'Space/Enter/N: next level' : 'R or Space/Enter: retry') + ' | R: rebuild | 1-4: pick level';
  elHint.textContent = hint;
}

// ===== frame =====
const clock = { last: 0, acc: 0 };
const camLook = CAM_LOOK.clone(), camPos = CAM_BASE.clone(); const tmpV = new THREE.Vector3();
function updateScene(dt) {
  game.time += dt;
  const t = game.time;
  for (let i = 0; i < clouds.length; i++) { const c = clouds[i]; c.position.x += c.userData.sp * dt; if (c.position.x > WORLD_W + 12) c.position.x = -12; }
  gridMat.opacity += ((S.phase === 'build' ? 0.9 : 0.18) - gridMat.opacity) * Math.min(1, dt * 4);
  for (let i = 0; i < starMeshes.length; i++) { const m = starMeshes[i]; m.rotation.y += dt * 2.2; m.position.y = m.userData.base + Math.sin(t * 2.5 + i) * 0.08; }
  if (wheelH) { updateHolder(wheelH, dt); if (wheelFallbackDisc && wheelH.fallback.visible) wheelFallbackDisc.rotation.y += dt * (L.wheel.reached ? 9 : 0.6); wheelH.root.scale.setScalar(1 + (game.finaleT > 0 ? Math.sin(Math.min(game.finaleT, 1) * 3.14) * 0.08 : 0)); }
  if (koalaH) { updateHolder(koalaH, dt); if (koalaH.fallback.visible) koalaH.fallback.position.y = Math.abs(Math.sin(t * 2)) * 0.05; }
  // avatars
  for (let p = 0; p < 2; p++) {
    const me = pl[p], h = avatars[p]; const tx = (me.c + 0.5) * C;
    const dx = tx - me.ax; me.ax += dx * Math.min(1, dt * 7);
    const moving = Math.abs(dx) > 0.12;
    if (moving && h.base !== 'walk' && h.shot <= 0) cross(h, 'walk'); else if (!moving && h.base === 'walk' && h.shot <= 0) cross(h, 'idle');
    const ty = moving ? (dx > 0 ? 1.0 : -1.0) : 0; me.face += (ty - me.face) * Math.min(1, dt * 8);
    h.root.position.set(me.ax, 0, p === 0 ? -1.7 : -2.4); h.root.rotation.y = me.face;
    if (h.fallback.visible) h.fallback.position.y = Math.abs(Math.sin(t * 3 + p)) * (moving ? 0.14 : 0.05);
    updateHolder(h, dt);
    const cu = cursors[p]; const cc = cellCenter(me.c, me.r); const showing = S.phase === 'build';
    cu.root.position.set(cc.x, cc.y, 0); cu.root.visible = true; cu.frame.material.opacity = showing ? 1 : 0.3; cu.frame.material.transparent = true;
    const kind = KINDS[me.sel]; const bx = showing ? previewBox(kind, me.c, me.r) : null;
    let ok = false, why = '';
    if (bx) { const rs = tryPlace(kind, me.c, me.r, p + 1, false); ok = rs.ok; why = rs.why || ''; }
    const rm = showing && !ok && why === 'occupied';
    for (let k = 0; k < cu.ghosts.length; k++) cu.ghosts[k].visible = false;
    if (bx && !rm) { const gg = cu.ghosts[me.sel]; gg.visible = true; gg.position.set((bx.x0 + bx.x1) / 2, kind.t === 'ball' ? (bx.y0 + bx.y1) / 2 : bx.y0, 0.05 + p * 0.02); }
    MAT.ghostP[p].color.setHex(ok ? me.col : 0xef4444); MAT.ghostP[p].opacity = 0.42 + Math.sin(t * 6 + p) * 0.1;
    cu.frame.material.color.setHex(rm ? 0xfde047 : (ok || !showing ? me.col : 0xef4444));
    cu.lb.sp.visible = showing; cu.lb.sp.position.set(cc.x, cc.y + 1.5 + p * 0.55, 1.0);
    if (showing) setLabel(cu.lb, me.name + ' ' + (rm ? 'pick up' : kind.name + ' (' + (left[kind.t] || 0) + ')'), rm ? '#fde047' : (ok ? '#ffffff' : '#fca5a5'), me.css);
    const pa = cu.beam.geometry.attributes.position; pa.setXYZ(0, me.ax, 1.7, p === 0 ? -1.7 : -2.4); pa.setXYZ(1, cc.x, cc.y, 0); pa.needsUpdate = true; cu.beam.visible = showing;
  }
  // blueprint ghosts
  for (let i = 0; i < planGhosts.length; i++) {
    const it = L.plan[i];
    planGhosts[i].visible = !!(L.blueprint && S.phase === 'build' && (!ai.on || it.o === 'p1') && !planSatisfied(it));
  }
  // pops
  for (let i = 0; i < pops.length; i++) {
    const lb = pops[i]; if (lb.life <= 0) continue; lb.life -= dt;
    if (lb.life <= 0) { lb.sp.visible = false; continue; }
    const a = Math.min(1, lb.life * 2); lb.mat.opacity = a; lb.sp.position.y = lb.y + (1.3 - lb.life) * 1.1; lb.sp.scale.set(2.6 * lb.big, 0.65 * lb.big, 1);
  }
  // camera
  let fx = WORLD_W / 2;
  if (S.phase === 'run') { let sum = 0, n = 0; for (let i = 0; i < pieces.length; i++) { const p = pieces[i]; if (p.t === 'ball' && p.vx * p.vx + p.vy * p.vy > 1) { sum += p.bx; n++; } else if (p.t === 'domino' && p.st === 1) { sum += p.x; n++; } } if (n > 0) fx = WORLD_W / 2 + (sum / n - WORLD_W / 2) * 0.22; }
  let tz = CAM_BASE.z, tlx = fx, tcx = fx;
  if (game.finaleT > 0) { game.finaleT += dt; const k = Math.min(1, game.finaleT / 2.2); const e = k * k * (3 - 2 * k); tz = CAM_BASE.z - 4.5 * e; tcx = fx + (L.wheel.x - fx) * 0.55 * e; tlx = tcx; }
  camPos.x += (tcx - camPos.x) * Math.min(1, dt * 2.5); camPos.z += (tz - camPos.z) * Math.min(1, dt * 2.5); camLook.x += (tlx - camLook.x) * Math.min(1, dt * 3);
  game.shake = Math.max(0, game.shake - dt * 0.9); const sh = game.shake;
  camera.position.set(camPos.x + (Math.random() - 0.5) * sh, CAM_BASE.y + (Math.random() - 0.5) * sh, camPos.z);
  tmpV.set(camLook.x, CAM_LOOK.y, 0); camera.lookAt(tmpV);
}
function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - clock.last) / 1000; clock.last = now; if (!(dt > 0)) dt = 1 / 60; dt = Math.min(dt, 1 / 20);
  pollGamepads(); movePlayers(dt); aiUpdate(dt);
  if (S.phase === 'run') { clock.acc += dt; let guard = 0; while (clock.acc >= 1 / 120 && guard++ < 12) { simStep(1 / 120); clock.acc -= 1 / 120; } }
  else clock.acc = 0;
  handleEvents();
  if (S.phase === 'result' && game.prevPhase !== 'result') {
    game.resultT = 0;
    if (S.won) { sfx('win'); bark('guide_party_win'); if (S.score > game.best[S.lvl]) game.best[S.lvl] = S.score; burst(L.wheel.x, 3, 0.6, 120, 8, CONFETTI, 2.8, 7, 5); pop('SCORE ' + S.score, L.wheel.x - 3, 4.2, '#fde047', true); }
    else { sfx('lose'); bark('guide_follow'); pop(S.why, WORLD_W / 2, 3.5, '#fca5a5', true); }
    hudDirty();
  }
  game.prevPhase = S.phase; if (S.phase === 'result') game.resultT += dt;
  updateScene(dt); syncViews(dt); updateParticles(dt); hudUpdate();
  renderer.render(scene, camera);
}
window.addEventListener('blur', function () { for (const k in KEY_DOWN) KEY_DOWN[k] = false; });
startLevel(0);
requestAnimationFrame(function (t) { clock.last = t; frame(t); });
