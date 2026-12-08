// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// MIT License - Wishsmith
// Sunbeam Temple Mirrors - web target (Three.js, WebGL2). Rules live in the shared Game class below.
import * as THREE from './toybox_juice/vendor/three.module.js';
import { GLTFLoader } from './toybox_juice/vendor/GLTFLoader.js';
import * as SkeletonUtils from './toybox_juice/vendor/SkeletonUtils.js';

const keys = Object.create(null);
const edges = [false, false];
let game = null;
let audioCtx = null;

window.__WISHSMITH_PASSPORT__ = Object.assign(window.__WISHSMITH_PASSPORT__ || {}, {
  schema: 'wishsmith.passport_runtime/1',
  game_id: "laser_mirror_vault",
  genre: "laser_mirror_vault",
  getState: function () {
    try { return game ? Object.assign({ ready: true }, game.snapshot()) : { ready: false, phase: 'boot' }; }
    catch (e) { return { ready: false, phase: 'error' }; }
  },
  sendKey: function (code, holdMs) {
    keyDown(String(code));
    setTimeout(function () { keyUp(String(code)); }, holdMs || 120);
  }
});

const P = {"cell":1.6,"speed":4.4,"accel":16,"radius":0.3,"reach":1.7,"turn_cooldown":0.16,"melt_time":1.5,"golem_decay":1.2,"portal_hold":0.6,"vault_hold":0.4,"enter_radius":0.95,"enter_hold":0.5,"clear_delay":4,"retry_delay":3,"lives":3,"ai_press":0.45,"ai_free_lock":8,"hint_after":14,"score":{"target":150,"golem":200,"chest":500,"clear":1000,"par_bonus":600,"par_step":60,"time_per_s":5},"levels":[{"name":"Dawn Courtyard","tip":"Walk to a mirror and press your action key to turn it. Light the sun crystal!","time_limit":80,"par_time":40,"mk":[1,1],"grid":[".....t.C......","..............",".....m....T...","...#......#...",".1............",".2............",">....m.......P",".............."],"plan":{"par":4,"stages":[{"ks":[3,3],"m":0,"f":1}]}},{"name":"Pillar Gallery","tip":"Blue mirrors obey the Knight, violet mirrors the Wizard. The prism splits the beam!","time_limit":100,"par_time":60,"mk":[0,3,0],"grid":[".......#......",">...b..#.T....",".1.....#......",".2.....#......",".......#......",".......#......","....w....x..T.",".........tC..P"],"plan":{"par":6,"stages":[{"ks":[1,1,3],"m":0,"f":1}]}},{"name":"Mossy Gate","tip":"Hold the beam on the golem for 1.5 seconds to melt its mossy shield.","time_limit":120,"par_time":80,"mk":[0,3,0],"grid":[".......#..T...",">..b...#......",".......#.....C","...m...G..w..t",".1.....#......",".2.....#......",".......#....P.",".......#......"],"plan":{"par":6,"stages":[{"ks":[1,1,0],"m":1,"f":0},{"ks":[1,1,3],"m":1,"f":1}]}},{"name":"Twin Vaults","tip":"Straighten the first mirror, split the beam, and open both golem gates.","time_limit":150,"par_time":105,"mk":[0,1,1,2],"grid":["..........T...","....b......T..","..............","####G#####.###",".......#......",">.m.x..G..w...",".1.....#......",".2.....#..tC.P"],"plan":{"par":9,"stages":[{"ks":[0,0,3,2],"m":3,"f":0},{"ks":[3,0,3,3],"m":3,"f":1}]}},{"name":"Sun Temple","tip":"Three crystals, two golems, two prisms. Talk it out and turn together!","time_limit":170,"par_time":125,"mk":[1,3,2,0,3],"grid":["...b........T.",".#.........#..","...G.....#....",">m.x..G..x...T",".1.....#.....#",".2............",".........w..T.",".......P.t.C.."],"plan":{"par":7,"stages":[{"ks":[1,0,3,0,3],"m":3,"f":0},{"ks":[3,0,3,1,1],"m":3,"f":1}]}}]};
const THEME = {"sky":"#fbbf24","ground":"#a16207","accent":"#fde047"};
const CELL = P.cell;
const BEAM_Y = 1.2;
const OWNER_COLOR = [0xfde047, 0x60a5fa, 0xc084fc];
const PLAYER_COLOR = [0x60a5fa, 0xc084fc];

function parseLevel(lv) {
  const rows = lv.grid, H = rows.length, W = rows[0].length;
  const L = {
    W: W, H: H, kind: new Array(W * H).fill(0), ref: new Array(W * H).fill(-1),
    mirrors: [], golems: [], tp: [], tv: [], chests: [],
    src: { x: 0, y: 0, dx: 1, dy: 0 }, portal: { x: W - 1, y: H - 1 }, spawn: [[1, 1], [2, 1]]
  };
  const mk = lv.mk || [];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const c = rows[y].charAt(x), i = y * W + x;
      if (c === '#') { L.kind[i] = 1; }
      else if (c === 'G') { L.kind[i] = 2; L.ref[i] = L.golems.length; L.golems.push({ x: x, y: y }); }
      else if (c === 'm' || c === 'b' || c === 'w' || c === 'x') {
        L.kind[i] = 3; L.ref[i] = L.mirrors.length;
        L.mirrors.push({ x: x, y: y, own: c === 'b' ? 1 : (c === 'w' ? 2 : 0), type: c === 'x' ? 1 : 0, k0: (mk[L.mirrors.length] || 0) & 3 });
      }
      else if (c === 'T') { L.kind[i] = 4; L.ref[i] = L.tp.length; L.tp.push({ x: x, y: y }); }
      else if (c === 't') { L.kind[i] = 5; L.ref[i] = L.tv.length; L.tv.push({ x: x, y: y }); }
      else if (c === 'C') { L.kind[i] = 6; L.ref[i] = L.chests.length; L.chests.push({ x: x, y: y }); }
      else if (c === 'P') { L.kind[i] = 7; L.portal = { x: x, y: y }; }
      else if (c === '>' || c === '\u003c' || c === '^' || c === 'v') {
        L.kind[i] = 8;
        L.src = { x: x, y: y, dx: c === '>' ? 1 : (c === '\u003c' ? -1 : 0), dy: c === 'v' ? 1 : (c === '^' ? -1 : 0) };
      }
      else if (c === '1') { L.spawn[0] = [x, y]; }
      else if (c === '2') { L.spawn[1] = [x, y]; }
    }
  }
  return L;
}

function traceBeam(L, ks, melted) {
  const W = L.W, H = L.H, M = [[1, 0], [1, 1], [0, 1], [-1, 1]];
  const out = {
    segs: [], golem: L.golems.map(function () { return false; }), tp: L.tp.map(function () { return false; }),
    tv: L.tv.map(function () { return false; }), mir: L.mirrors.map(function () { return false; })
  };
  const seen = {};
  const q = [[L.src.x, L.src.y, L.src.dx, L.src.dy]];
  let guard = 0;
  while (q.length > 0 && guard < 64) {
    guard++;
    const b = q.shift();
    let x = b[0], y = b[1];
    const dx = b[2], dy = b[3], sx = x, sy = y;
    for (let n = 0; n < 80; n++) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) { out.segs.push([sx, sy, x + dx * 0.5, y + dy * 0.5]); break; }
      const i = ny * W + nx, kd = L.kind[i], rf = L.ref[i];
      if (kd === 1 || kd === 8) { out.segs.push([sx, sy, x + dx * 0.5, y + dy * 0.5]); break; }
      if (kd === 2 && !melted[rf]) { out.segs.push([sx, sy, x + dx * 0.5, y + dy * 0.5]); out.golem[rf] = true; break; }
      if (kd === 4) { out.segs.push([sx, sy, nx, ny]); out.tp[rf] = true; break; }
      if (kd === 5) { out.segs.push([sx, sy, nx, ny]); out.tv[rf] = true; break; }
      if (kd === 3) {
        out.mir[rf] = true;
        out.segs.push([sx, sy, nx, ny]);
        const m = M[ks[rf] & 3], dot = dx * m[0] + dy * m[1], mm = m[0] * m[0] + m[1] * m[1];
        const rx = 2 * dot * m[0] / mm - dx, ry = 2 * dot * m[1] / mm - dy;
        const dirs = [[rx, ry]];
        if (L.mirrors[rf].type === 1) dirs.push([dx, dy]);
        for (let d = 0; d < dirs.length; d++) {
          const key = nx + ',' + ny + ',' + dirs[d][0] + ',' + dirs[d][1];
          if (!seen[key]) { seen[key] = 1; q.push([nx, ny, dirs[d][0], dirs[d][1]]); }
        }
        break;
      }
      x = nx; y = ny;
    }
  }
  return out;
}

class Game {
  constructor(P) {
    this.P = P; this.ev = []; this.clock = 0;
    this.aiOn = true; this.aiSlot = 1; this.aiFixed = false; this.seen = [0, 0]; this.since = 0;
    this.reset();
  }
  reset() {
    this.score = 0; this.lives = this.P.lives; this.scoreStart = 0; this.finalScore = 0;
    this.loadLevel(0);
  }
  loadLevel(i) {
    const P = this.P, lv = P.levels[i];
    this.level = i; this.lv = lv; this.L = parseLevel(lv);
    const L = this.L;
    this.ks = L.mirrors.map(function (m) { return m.k0; });
    this.turns = this.ks.slice();
    this.melted = L.golems.map(function () { return false; });
    this.heat = L.golems.map(function () { return 0; });
    this.tpEver = L.tp.map(function () { return false; });
    this.vt = L.tv.map(function () { return 0; });
    this.chestOpen = L.tv.map(function () { return false; });
    this.lastTouch = L.mirrors.map(function () { return { t: -99, h: false }; });
    this.portalCharge = 0; this.portalOpen = false; this.moves = 0; this.time = 0;
    this.timeLeft = lv.time_limit; this.enterT = 0; this.phase = 'play'; this.phaseT = 0;
    this.scoreStart = this.score; this.lastTurnAt = 0; this.msg = ''; this.msgT = 0; this.bonus = null;
    this.players = [0, 1].map(function (s) {
      return { x: L.spawn[s][0], y: L.spawn[s][1], vx: 0, vy: 0, face: Math.PI / 2, cd: 0, moving: false };
    });
    this.aiS = [{ t: 0, goal: null, press: 0 }, { t: 0, goal: null, press: 0 }];
    this.beam = traceBeam(L, this.ks, this.melted);
    this.ev.push({ t: 'level', i: i });
  }
  drain() { const e = this.ev; this.ev = []; return e; }
  say(text) { this.msg = text; this.msgT = 2.6; }
  isAi(slot) { return this.aiOn && slot === this.aiSlot; }
  noteHuman(slot) {
    if (!this.aiFixed && this.seen[1 - slot] === 0) this.aiSlot = 1 - slot;
    this.seen[slot] = 1;
    if (this.seen[0] === 1 && this.seen[1] === 1 && !this.aiFixed) { this.aiOn = false; this.aiFixed = true; this.say('Two heroes detected - AI buddy off (Tab toggles)'); }
  }
  toggleAi() { this.aiOn = !this.aiOn; this.aiFixed = true; this.say('AI buddy ' + (this.aiOn ? 'ON' : 'OFF')); }
  blocked(cx, cy) {
    const L = this.L;
    if (cx < 0 || cy < 0 || cx >= L.W || cy >= L.H) return true;
    const i = cy * L.W + cx, k = L.kind[i];
    if (k === 0 || k === 7) return false;
    if (k === 2) return !this.melted[L.ref[i]];
    return true;
  }
  collides(nx, ny) {
    const r = this.P.radius;
    for (let cx = Math.floor(nx - r + 0.5); cx <= Math.floor(nx + r + 0.5); cx++) {
      for (let cy = Math.floor(ny - r + 0.5); cy <= Math.floor(ny + r + 0.5); cy++) {
        if (!this.blocked(cx, cy)) continue;
        const px = Math.max(cx - 0.5, Math.min(cx + 0.5, nx)), py = Math.max(cy - 0.5, Math.min(cy + 0.5, ny));
        if ((nx - px) * (nx - px) + (ny - py) * (ny - py) < r * r) return true;
      }
    }
    return false;
  }
  movePlayer(p, ax, ay, dt) {
    const P = this.P;
    let m = Math.sqrt(ax * ax + ay * ay);
    if (m > 1) { ax /= m; ay /= m; m = 1; }
    const k = 1 - Math.exp(-P.accel * dt);
    p.vx += (ax * P.speed - p.vx) * k; p.vy += (ay * P.speed - p.vy) * k;
    let nx = p.x + p.vx * dt;
    if (this.collides(nx, p.y)) { p.vx = 0; nx = p.x; }
    p.x = nx;
    let ny = p.y + p.vy * dt;
    if (this.collides(p.x, ny)) { p.vy = 0; ny = p.y; }
    p.y = ny;
    p.moving = Math.abs(p.vx) + Math.abs(p.vy) > 0.4;
    if (m > 0.2) {
      let da = Math.atan2(ax, ay) - p.face;
      while (da > Math.PI) da -= Math.PI * 2;
      while (da < -Math.PI) da += Math.PI * 2;
      p.face += da * Math.min(1, dt * 14);
    }
  }
  nearestMirror(x, y) {
    let best = -1, bd = 1e9;
    const ms = this.L.mirrors;
    for (let i = 0; i < ms.length; i++) {
      const d = Math.sqrt((ms[i].x - x) * (ms[i].x - x) + (ms[i].y - y) * (ms[i].y - y));
      if (d < bd) { bd = d; best = i; }
    }
    return { i: best, d: bd };
  }
  turn(slot) {
    const P = this.P, p = this.players[slot];
    const nm = this.nearestMirror(p.x, p.y);
    if (nm.i < 0 || nm.d > P.reach) { this.say('No mirror in reach - walk up to one!'); this.ev.push({ t: 'nomirror', s: slot }); p.cd = 0.2; return false; }
    const m = this.L.mirrors[nm.i];
    if (m.own !== 0 && m.own !== slot + 1) {
      this.say(m.own === 1 ? 'Only the Knight (P1) can turn blue mirrors!' : 'Only the Wizard (P2) can turn violet mirrors!');
      this.ev.push({ t: 'denied', s: slot, i: nm.i }); p.cd = 0.3; return false;
    }
    this.turns[nm.i]++; this.ks[nm.i] = this.turns[nm.i] & 3; this.moves++; p.cd = P.turn_cooldown;
    this.lastTouch[nm.i] = { t: this.clock, h: !this.isAi(slot) }; this.lastTurnAt = this.clock;
    this.beam = traceBeam(this.L, this.ks, this.melted);
    this.ev.push({ t: 'turn', s: slot, i: nm.i, x: m.x, y: m.y });
    return true;
  }
  addScore(v) { this.score += v; }
  curStage() {
    const st = this.lv.plan.stages;
    let mm = 0;
    for (let g = 0; g < this.melted.length; g++) if (this.melted[g]) mm |= (1 << g);
    for (let j = 0; j < st.length; j++) {
      if (st[j].f) return st[j];
      if ((st[j].m & ~mm) !== 0) return st[j];
    }
    return st[st.length - 1];
  }
  hint() {
    if (this.phase !== 'play' || this.portalOpen) return '';
    if (this.clock - this.lastTurnAt < this.P.hint_after) return '';
    const stage = this.curStage(), ms = this.L.mirrors, names = ['golden', 'blue', 'violet'], who = ['either hero', 'the Knight', 'the Wizard'];
    for (let i = 0; i < ms.length; i++) {
      const need = (stage.ks[i] - this.ks[i]) & 3;
      if (need === 0) continue;
      if (this.aiOn && ms[i].own === this.aiSlot + 1) continue;
      return 'Hint: ' + who[ms[i].own] + ' should turn the ' + names[ms[i].own] + (ms[i].type === 1 ? ' prism' : ' mirror') + ' at column ' + (ms[i].x + 1) + ', row ' + (ms[i].y + 1) + ' (' + need + ' more)';
    }
    return '';
  }
  progress(dt) {
    const P = this.P, L = this.L;
    let B = this.beam, changed = false;
    for (let g = 0; g < L.golems.length; g++) {
      if (this.melted[g]) continue;
      if (B.golem[g]) {
        this.heat[g] += dt;
        if (this.heat[g] >= P.melt_time) {
          this.melted[g] = true; changed = true; this.addScore(P.score.golem);
          this.ev.push({ t: 'golem', i: g, x: L.golems[g].x, y: L.golems[g].y });
        }
      } else { this.heat[g] = Math.max(0, this.heat[g] - P.golem_decay * dt); }
    }
    if (changed) { B = this.beam = traceBeam(L, this.ks, this.melted); }
    let all = L.tp.length > 0;
    for (let j = 0; j < L.tp.length; j++) {
      if (B.tp[j] && !this.tpEver[j]) { this.tpEver[j] = true; this.addScore(P.score.target); this.ev.push({ t: 'target', i: j, x: L.tp[j].x, y: L.tp[j].y }); }
      if (!B.tp[j]) all = false;
    }
    if (!this.portalOpen) {
      if (all) {
        this.portalCharge += dt;
        if (this.portalCharge >= P.portal_hold) { this.portalOpen = true; this.ev.push({ t: 'portal', x: L.portal.x, y: L.portal.y }); }
      } else { this.portalCharge = Math.max(0, this.portalCharge - dt * 2); }
    }
    for (let j = 0; j < L.tv.length; j++) {
      if (this.chestOpen[j]) continue;
      if (B.tv[j]) {
        this.vt[j] += dt;
        if (this.vt[j] >= P.vault_hold) {
          this.chestOpen[j] = true; this.addScore(P.score.chest);
          const c = L.chests[j] || L.tv[j];
          this.ev.push({ t: 'chest', i: j, x: c.x, y: c.y });
        }
      } else { this.vt[j] = 0; }
    }
  }
  update(dt, inp) {
    const P = this.P;
    dt = Math.min(Math.max(dt, 0), 0.05);
    this.clock += dt; this.phaseT += dt; this.since += dt;
    if (this.msgT > 0) this.msgT -= dt;
    if (this.phase === 'play') {
      this.time += dt; this.timeLeft -= dt;
      for (let s = 0; s < 2; s++) {
        const I = (inp && inp[s]) || { ax: 0, ay: 0, act: false }, p = this.players[s];
        p.cd -= dt;
        this.movePlayer(p, I.ax, I.ay, dt);
        if (I.act && p.cd <= 0) this.turn(s);
      }
      this.progress(dt);
      if (this.portalOpen) {
        const pp = this.L.portal;
        let both = true;
        for (let s = 0; s < 2; s++) {
          const p = this.players[s];
          if (Math.sqrt((p.x - pp.x) * (p.x - pp.x) + (p.y - pp.y) * (p.y - pp.y)) > P.enter_radius) both = false;
        }
        this.enterT = both ? this.enterT + dt : 0;
        if (this.enterT >= P.enter_hold) this.clearLevel();
      }
      if (this.phase === 'play' && this.timeLeft <= 0) {
        this.timeLeft = 0; this.lives--; this.phase = 'lose'; this.phaseT = 0;
        this.ev.push({ t: 'lose', lives: this.lives });
      }
    } else if (this.phase === 'clear') {
      if (this.phaseT >= P.clear_delay) {
        if (this.level + 1 < P.levels.length) this.loadLevel(this.level + 1);
        else { this.phase = 'win'; this.phaseT = 0; this.finalScore = this.score; this.ev.push({ t: 'win', score: this.score }); }
      }
    } else if (this.phase === 'lose') {
      if (this.phaseT >= P.retry_delay) {
        if (this.lives > 0) { this.score = this.scoreStart; this.loadLevel(this.level); }
        else { this.phase = 'over'; this.phaseT = 0; this.ev.push({ t: 'over', score: this.score }); }
      }
    }
  }
  clearLevel() {
    const P = this.P, par = this.lv.plan.par;
    const parBonus = this.moves <= par ? P.score.par_bonus : Math.max(0, P.score.par_bonus - (this.moves - par) * P.score.par_step);
    const timeBonus = Math.floor(Math.max(0, this.timeLeft) * P.score.time_per_s);
    this.addScore(P.score.clear + parBonus + timeBonus);
    this.bonus = { clear: P.score.clear, par: parBonus, time: timeBonus, moves: this.moves, parMoves: par };
    this.phase = 'clear'; this.phaseT = 0;
    this.ev.push({ t: 'clear', bonus: this.bonus });
  }
  // ---- AI buddy -------------------------------------------------------------------------------
  bfs(srcCells) {
    const L = this.L, n = L.W * L.H, d = new Array(n).fill(-1), q = [];
    for (let s = 0; s < srcCells.length; s++) { if (d[srcCells[s]] < 0) { d[srcCells[s]] = 0; q.push(srcCells[s]); } }
    const ox = [1, -1, 0, 0], oy = [0, 0, 1, -1];
    for (let h = 0; h < q.length; h++) {
      const c = q[h], cx = c % L.W, cy = (c - cx) / L.W;
      for (let k = 0; k < 4; k++) {
        const nx = cx + ox[k], ny = cy + oy[k];
        if (this.blocked(nx, ny)) continue;
        const ni = ny * L.W + nx;
        if (d[ni] < 0) { d[ni] = d[c] + 1; q.push(ni); }
      }
    }
    return d;
  }
  standCells(i) {
    const L = this.L, m = L.mirrors[i], out = [], lim = this.P.reach * 0.85;
    for (let cy = 0; cy < L.H; cy++) {
      for (let cx = 0; cx < L.W; cx++) {
        if (this.blocked(cx, cy)) continue;
        if (Math.sqrt((cx - m.x) * (cx - m.x) + (cy - m.y) * (cy - m.y)) > lim) continue;
        if (this.nearestMirror(cx, cy).i !== i) continue;
        out.push(cy * L.W + cx);
      }
    }
    return out;
  }
  aiPlan(slot) {
    const L = this.L, a = this.aiS[slot], p = this.players[slot];
    const ci = Math.round(p.y) * L.W + Math.round(p.x);
    a.goal = null;
    if (this.portalOpen) { a.goal = { kind: 'portal', i: -1, field: this.bfs([L.portal.y * L.W + L.portal.x]) }; return; }
    const stage = this.curStage();
    let bestD = 1e9;
    for (let i = 0; i < L.mirrors.length; i++) {
      const m = L.mirrors[i];
      if (((stage.ks[i] - this.ks[i]) & 3) === 0) continue;
      if (m.own !== 0 && m.own !== slot + 1) continue;
      if (m.own === 0 && this.lastTouch[i].h && this.clock - this.lastTouch[i].t < this.P.ai_free_lock) continue;
      const cells = this.standCells(i);
      if (cells.length === 0) continue;
      const f = this.bfs(cells), d = f[ci];
      if (d < 0) continue;
      if (d < bestD) { bestD = d; a.goal = { kind: 'mirror', i: i, field: f }; }
    }
  }
  ai(slot, dt) {
    const P = this.P, L = this.L, p = this.players[slot], a = this.aiS[slot], out = { ax: 0, ay: 0, act: false };
    if (this.phase !== 'play') return out;
    a.t -= dt; a.press -= dt;
    if (a.t <= 0) { a.t = 0.25; this.aiPlan(slot); }
    const g = a.goal;
    if (!g) return out;
    const px = Math.round(p.x), py = Math.round(p.y), here = g.field[py * L.W + px];
    if (here < 0) { a.t = 0; return out; }
    if (here === 0) {
      out.ax = Math.max(-1, Math.min(1, (px - p.x) * 5)); out.ay = Math.max(-1, Math.min(1, (py - p.y) * 5));
      if (g.kind === 'mirror') {
        const nm = this.nearestMirror(p.x, p.y);
        if (nm.i === g.i && nm.d <= P.reach * 0.95 && a.press <= 0) { out.act = true; a.press = P.ai_press; }
      }
      return out;
    }
    const ox = [1, -1, 0, 0], oy = [0, 0, 1, -1];
    for (let k = 0; k < 4; k++) {
      const nx = px + ox[k], ny = py + oy[k];
      if (this.blocked(nx, ny)) continue;
      if (g.field[ny * L.W + nx] === here - 1) {
        let vx = nx - p.x, vy = ny - p.y;
        const len = Math.sqrt(vx * vx + vy * vy) || 1;
        out.ax = vx / len; out.ay = vy / len;
        break;
      }
    }
    return out;
  }
  snapshot() {
    const L = this.L;
    return {
      phase: this.phase, level: this.level + 1, levels_total: this.P.levels.length, level_name: this.lv.name,
      score: this.score, lives: this.lives, moves: this.moves, par_moves: this.lv.plan.par,
      time_left: Math.round(this.timeLeft * 10) / 10, portal_open: this.portalOpen,
      targets_lit: this.beam.tp.filter(function (v) { return v; }).length, targets_total: L.tp.length,
      golems_melted: this.melted.filter(function (v) { return v; }).length, golems_total: L.golems.length,
      chests_open: this.chestOpen.filter(function (v) { return v; }).length, chests_total: L.tv.length,
      mirror_turns: this.ks.slice(), ai_helper: this.aiOn, ai_slot: this.aiSlot,
      p1: { x: Math.round(this.players[0].x * 100) / 100, y: Math.round(this.players[0].y * 100) / 100 },
      p2: { x: Math.round(this.players[1].x * 100) / 100, y: Math.round(this.players[1].y * 100) / 100 }
    };
  }
}

// ---------------------------------------------------------------------------------------------
// Audio helpers
// ---------------------------------------------------------------------------------------------
function voice(id) {
  try { const a = new Audio('./voices/opus/' + id + '.ogg'); a.volume = 0.8; a.play().catch(function () {}); } catch (e) {}
}
let lastVoice = -99;
function bark(id) {
  const now = performance.now() / 1000;
  if (now - lastVoice < 3.2) return;
  lastVoice = now; voice(id);
}
function ac() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; }
  }
  if (audioCtx && audioCtx.state === 'suspended') { try { audioCtx.resume().catch(function () {}); } catch (e) {} }
  return audioCtx;
}
function tone(f0, f1, dur, type, vol, delay) {
  try {
    const c = ac();
    if (!c) return;
    const t0 = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f0, t0);
    o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.12, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t0); o.stop(t0 + dur + 0.03);
  } catch (e) {}
}
function sfx(kind) {
  if (kind === 'turn') { tone(420, 780, 0.12, 'triangle', 0.13); tone(1180, 1500, 0.07, 'sine', 0.05, 0.03); }
  else if (kind === 'denied') { tone(170, 110, 0.16, 'square', 0.09); }
  else if (kind === 'nomirror') { tone(240, 200, 0.07, 'sine', 0.06); }
  else if (kind === 'golem') { tone(150, 60, 0.28, 'sawtooth', 0.14); tone(640, 1280, 0.2, 'triangle', 0.1, 0.05); }
  else if (kind === 'target') { tone(660, 990, 0.14, 'sine', 0.12); tone(990, 1320, 0.16, 'sine', 0.09, 0.08); }
  else if (kind === 'chest') { tone(520, 1040, 0.12, 'triangle', 0.12); tone(780, 1560, 0.18, 'triangle', 0.1, 0.1); }
  else if (kind === 'portal') { tone(300, 900, 0.5, 'sine', 0.13); tone(450, 1350, 0.5, 'triangle', 0.08, 0.1); }
  else if (kind === 'clear') { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, f * 1.01, 0.22, 'triangle', 0.12, i * 0.1); }); }
  else if (kind === 'lose') { tone(330, 110, 0.6, 'sawtooth', 0.1); }
}

// ---------------------------------------------------------------------------------------------
// Renderer, scene, lights
// ---------------------------------------------------------------------------------------------
const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(1280, 720, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
const skyCol = new THREE.Color(THEME.sky);
scene.background = skyCol.clone().lerp(new THREE.Color('#fff1c1'), 0.35);
scene.fog = new THREE.Fog(skyCol.clone().lerp(new THREE.Color('#fff1c1'), 0.5).getHex(), 38, 90);
const camera = new THREE.PerspectiveCamera(40, 1280 / 720, 0.1, 200);
const camBase = new THREE.Vector3(0, 19.0, 11.8), camLook = new THREE.Vector3(0, 0.2, 0.9);
camera.position.copy(camBase);
camera.lookAt(camLook);

scene.add(new THREE.HemisphereLight(0xbcd8ff, 0x8a5a1c, 0.75));
const key = new THREE.DirectionalLight(0xffd9a0, 2.6);
key.position.set(-9, 20, 9);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = -17; key.shadow.camera.right = 17; key.shadow.camera.top = 14; key.shadow.camera.bottom = -14;
key.shadow.camera.near = 2; key.shadow.camera.far = 60;
key.shadow.bias = -0.0004;
scene.add(key);
const rim = new THREE.DirectionalLight(0xffb066, 1.4);
rim.position.set(10, 8, -16);
scene.add(rim);

// sky dome with a golden gradient
(function () {
  const g = new THREE.SphereGeometry(120, 24, 16);
  const pos = g.attributes.position, col = [], top = skyCol.clone().multiplyScalar(0.85), hor = new THREE.Color('#fff3c4');
  for (let i = 0; i < pos.count; i++) {
    const t = Math.max(0, Math.min(1, pos.getY(i) / 90)), c = hor.clone().lerp(top, t);
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const dome = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, toneMapped: false }));
  scene.add(dome);
})();

const groundMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(THEME.ground), roughness: 0.95 });
const ground = new THREE.Mesh(new THREE.CircleGeometry(70, 48), groundMat);
ground.rotation.x = -Math.PI / 2; ground.position.y = -0.62; ground.receiveShadow = true;
scene.add(ground);

// ---------------------------------------------------------------------------------------------
// Asset loading (GLB first-class, procedural fallbacks first)
// ---------------------------------------------------------------------------------------------
const loader = new GLTFLoader();
const glbCache = {};
const mixers = [];
function loadGLB(id) {
  if (!glbCache[id]) {
    glbCache[id] = new Promise(function (resolve) {
      try { loader.load('./assets/' + id + '.glb', function (g) { resolve(g); }, undefined, function () { resolve(null); }); }
      catch (e) { resolve(null); }
    });
  }
  return glbCache[id];
}
function pickClip(clips, names) {
  for (let n = 0; n < names.length; n++) { for (let i = 0; i < clips.length; i++) if (clips[i].name.toLowerCase() === names[n]) return clips[i]; }
  for (let n = 0; n < names.length; n++) { for (let i = 0; i < clips.length; i++) if (clips[i].name.toLowerCase().indexOf(names[n]) >= 0) return clips[i]; }
  return null;
}
function markDead(obj) { obj.traverse(function (o) { o.userData.dead = true; }); }
// Loads, clones, fits (opts.h = height, opts.w = width, opts.bb = cheatsheet bbox), grounds and adds a model to holder.
function attachModel(holder, id, opts) {
  loadGLB(id).then(function (gltf) {
    if (!gltf || holder.userData.dead) return;
    try {
      const model = SkeletonUtils.clone(gltf.scene);
      const wrap = new THREE.Group();
      wrap.add(model);
      let box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      let base = opts.h ? size.y : size.x;
      if (!(base > 0.0001) || !isFinite(base)) base = opts.h ? opts.bb[1] : opts.bb[0];
      model.scale.multiplyScalar((opts.h || opts.w) / base);
      model.updateMatrixWorld(true);
      box = new THREE.Box3().setFromObject(model);
      model.position.y -= box.min.y;
      model.position.x -= (box.min.x + box.max.x) / 2;
      model.position.z -= (box.min.z + box.max.z) / 2;
      model.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });
      if (opts.ry) wrap.rotation.y = opts.ry;
      if (holder.userData.fallback && !opts.keepFallback) holder.userData.fallback.visible = false;
      holder.add(wrap);
      holder.userData.model = wrap;
      const clips = gltf.animations || [];
      if (clips.length > 0) {
        const mixer = new THREE.AnimationMixer(model), acts = {};
        const want = opts.clips || { idle: ['idle'] };
        Object.keys(want).forEach(function (k) {
          const c = pickClip(clips, want[k]);
          if (c) acts[k] = mixer.clipAction(c);
        });
        if (!acts.idle && clips[0]) acts.idle = mixer.clipAction(clips[0]);
        if (acts.idle) acts.idle.play();
        holder.userData.acts = acts; holder.userData.mixer = mixer; holder.userData.cur = 'idle';
        mixers.push({ mixer: mixer, owner: holder });
      }
      if (opts.onReady) opts.onReady(holder);
    } catch (e) { /* keep fallback */ }
  }).catch(function () {});
}
function playClip(holder, name, once) {
  const acts = holder.userData.acts;
  if (!acts || !acts[name] || holder.userData.cur === name) return;
  const prev = acts[holder.userData.cur], next = acts[name];
  if (prev && prev !== next) prev.fadeOut(0.15);
  next.reset();
  if (once) { next.setLoop(THREE.LoopOnce, 1); next.clampWhenFinished = true; }
  next.fadeIn(0.15).play();
  holder.userData.cur = name;
}

// ---------------------------------------------------------------------------------------------
// Shared geometry / materials / VFX pools
// ---------------------------------------------------------------------------------------------
function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const rg = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.25, 'rgba(255,255,255,0.55)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
  g.translate(64, 64);
  for (let i = 0; i < 8; i++) {
    g.rotate(Math.PI / 4);
    const lg = g.createLinearGradient(0, 0, 62, 0);
    lg.addColorStop(0, 'rgba(255,255,255,0.9)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = lg; g.fillRect(0, -1.6, 62, 3.2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
const glowTex = glowTexture();
function addSprite(parent, color, scale, opacity) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: color, transparent: true, opacity: opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.set(scale, scale, 1);
  parent.add(s);
  return s;
}
const fx = { stars: [], rings: [], sparks: [] };
const fxGroup = new THREE.Group();
scene.add(fxGroup);
const ringGeo = new THREE.RingGeometry(0.82, 1, 48);
for (let i = 0; i < 20; i++) {
  const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2; m.visible = false; m.userData.t = 1; fxGroup.add(m); fx.rings.push(m);
}
for (let i = 0; i < 16; i++) { const s = addSprite(fxGroup, 0xffffff, 1, 0); s.visible = false; s.userData.t = 1; fx.stars.push(s); }
for (let i = 0; i < 90; i++) { const s = addSprite(fxGroup, 0xffffff, 0.3, 0); s.visible = false; s.userData.t = 1; s.userData.v = new THREE.Vector3(); fx.sparks.push(s); }
function take(list) {
  for (let i = 0; i < list.length; i++) if (list[i].userData.t >= 1) return list[i];
  return list[0];
}
// Additive starburst + expanding shockwave ring + spark spray.
function burst(x, y, z, color, size, sparks) {
  const sz = size || 1;
  const st = take(fx.stars); st.visible = true; st.userData.t = 0; st.userData.size = 2.4 * sz; st.position.set(x, y, z); st.material.color.setHex(color);
  const rg = take(fx.rings); rg.visible = true; rg.userData.t = 0; rg.userData.size = 2.2 * sz; rg.position.set(x, Math.max(0.06, y * 0.2), z); rg.material.color.setHex(color);
  const n = sparks === undefined ? 12 : sparks;
  for (let i = 0; i < n; i++) {
    const sp = take(fx.sparks); sp.visible = true; sp.userData.t = 0; sp.position.set(x, y, z); sp.material.color.setHex(color);
    const a = Math.random() * Math.PI * 2, v = (1.5 + Math.random() * 3.5) * sz;
    sp.userData.v.set(Math.cos(a) * v, 2 + Math.random() * 3, Math.sin(a) * v);
  }
}
function updateFx(dt) {
  fx.stars.forEach(function (s) {
    if (s.userData.t >= 1) { s.visible = false; return; }
    s.userData.t = Math.min(1, s.userData.t + dt / 0.5);
    const k = s.userData.t, sc = s.userData.size * (0.35 + k * 0.9);
    s.scale.set(sc, sc, 1); s.material.opacity = (1 - k) * 0.95; s.material.rotation += dt * 1.5;
  });
  fx.rings.forEach(function (r) {
    if (r.userData.t >= 1) { r.visible = false; return; }
    r.userData.t = Math.min(1, r.userData.t + dt / 0.7);
    const k = r.userData.t, sc = r.userData.size * (0.2 + k * 1.6);
    r.scale.set(sc, sc, 1); r.material.opacity = (1 - k) * 0.9;
  });
  fx.sparks.forEach(function (s) {
    if (s.userData.t >= 1) { s.visible = false; return; }
    s.userData.t = Math.min(1, s.userData.t + dt / 0.8);
    s.userData.v.y -= 9 * dt;
    s.position.addScaledVector(s.userData.v, dt);
    const k = s.userData.t; s.material.opacity = (1 - k) * 0.9; s.scale.setScalar(0.34 * (1 - k * 0.6));
  });
}

const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd9c08a, roughness: 0.85 });
const stoneDark = new THREE.MeshStandardMaterial({ color: 0xb89a62, roughness: 0.9 });
const mossMat = new THREE.MeshStandardMaterial({ color: 0x5f8a3a, roughness: 0.95 });
const goldMat = new THREE.MeshStandardMaterial({ color: 0xf5b73b, roughness: 0.45, metalness: 0.5 });
const pillarGeo = new THREE.CylinderGeometry(0.44, 0.52, 1.6, 14);
const capGeo = new THREE.BoxGeometry(1.2, 0.22, 1.2);
const tileGeo = new THREE.BoxGeometry(CELL * 0.97, 0.2, CELL * 0.97);
const slabGeo = new THREE.BoxGeometry(1.25, 0.8, 0.07);
const frameGeo = new THREE.BoxGeometry(1.34, 0.9, 0.04);
const diamondGeo = new THREE.OctahedronGeometry(0.34);
const ringTorus = new THREE.TorusGeometry(0.66, 0.05, 8, 36);
const beamCoreGeo = new THREE.BoxGeometry(1, 0.075, 0.075);
const beamGlowGeo = new THREE.BoxGeometry(1, 0.3, 0.3);

// beam segment pool
const beamGroup = new THREE.Group();
scene.add(beamGroup);
const beamPool = [];
for (let i = 0; i < 64; i++) {
  const g = new THREE.Group();
  const core = new THREE.Mesh(beamCoreGeo, new THREE.MeshBasicMaterial({ color: 0xfff6d0, transparent: true, opacity: 0.98, blending: THREE.AdditiveBlending, depthWrite: false }));
  const glow = new THREE.Mesh(beamGlowGeo, new THREE.MeshBasicMaterial({ color: 0xffb020, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false }));
  g.add(glow); g.add(core);
  const spark = addSprite(scene, 0xffd15c, 0.9, 0.8);
  g.visible = false; spark.visible = false;
  beamGroup.add(g);
  beamPool.push({ g: g, core: core, glow: glow, spark: spark });
}

// ---------------------------------------------------------------------------------------------
// Persistent actors: players, backdrop, lanterns
// ---------------------------------------------------------------------------------------------
function makeFallbackHero(color) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: color, roughness: 0.6 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.9, 6, 12), mat); body.position.y = 0.9; body.castShadow = true;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12), new THREE.MeshStandardMaterial({ color: 0xffe0b8, roughness: 0.7 })); head.position.y = 1.7; head.castShadow = true;
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.3), mat); nose.position.set(0, 1.3, 0.4);
  g.add(body); g.add(head); g.add(nose);
  return g;
}
const heroIds = ['anim_hero_knight', 'anim_hero_wizard'];
const heroBB = [[1.647, 2.631, 1.289], [1.65, 2.63, 1.151]];
const playerObjs = [0, 1].map(function (s) {
  const holder = new THREE.Group();
  const fb = makeFallbackHero(PLAYER_COLOR[s]);
  holder.add(fb); holder.userData.fallback = fb;
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.55, 28), new THREE.MeshBasicMaterial({ color: PLAYER_COLOR[s], transparent: true, opacity: 0.85, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04;
  const pivot = new THREE.Group(); pivot.add(holder);
  scene.add(pivot); scene.add(ring);
  attachModel(holder, heroIds[s], { h: 1.9, bb: heroBB[s], clips: { idle: ['idle'], move: ['walk', 'run'], jump: ['jump'] } });
  return { pivot: pivot, holder: holder, ring: ring };
});

(function backdrop() {
  const keep = new THREE.Group();
  const fb = new THREE.Group();
  const bodyM = new THREE.Mesh(new THREE.BoxGeometry(9, 6, 4), stoneMat); bodyM.position.y = 3; fb.add(bodyM);
  [-4.5, 4.5].forEach(function (x) { const t = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.4, 8, 12), stoneDark); t.position.set(x, 4, 0.5); fb.add(t); const c = new THREE.Mesh(new THREE.ConeGeometry(1.6, 2, 12), goldMat); c.position.set(x, 9, 0.5); fb.add(c); });
  keep.add(fb); keep.userData.fallback = fb;
  keep.position.set(0, 0, -13.5);
  scene.add(keep);
  attachModel(keep, 'landmark_castle_keep', { w: 13, bb: [5.229, 4.2, 3.562] });
  const side = [-1, 1].map(function (sx) {
    const h = new THREE.Group(); const f2 = new THREE.Mesh(new THREE.BoxGeometry(3, 5, 3), stoneDark); f2.position.y = 2.5; h.add(f2); h.userData.fallback = f2;
    h.position.set(sx * 20, 0, -8); scene.add(h);
    attachModel(h, 'landmark_castle_keep', { w: 6.5, bb: [5.229, 4.2, 3.562], ry: -sx * 0.5 });
    return h;
  });
  return side;
})();

const lanterns = [];
(function () {
  const hx = (14 * CELL) / 2 + 1.3, pts = [[-hx, -4.8], [-hx, 0.2], [-hx, 4.8], [hx, -4.8], [hx, 0.2], [hx, 4.8], [-5, -7.6], [5, -7.6]];
  pts.forEach(function (p) {
    const h = new THREE.Group(), fb = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.5, 8), goldMat); pole.position.y = 0.75;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffd36b }));
    bulb.position.y = 1.6; fb.add(pole); fb.add(bulb); h.add(fb); h.userData.fallback = fb;
    addSprite(h, 0xffb040, 1.4, 0.55).position.y = 1.6;
    h.position.set(p[0], 0, p[1]); scene.add(h); lanterns.push(h);
    attachModel(h, 'anim_cozy_lantern_sway', { h: 1.7, bb: [2.383, 2.489, 1.224], clips: { idle: ['idle'] } });
  });
})();

// ---------------------------------------------------------------------------------------------
// Level scene
// ---------------------------------------------------------------------------------------------
let levelGroup = null, ent = null;
const cw = function (cx) { return (cx - (game.L.W - 1) / 2) * CELL; };
const cz = function (cy) { return (cy - (game.L.H - 1) / 2) * CELL; };

function disposeLevel() {
  if (!levelGroup) return;
  markDead(levelGroup);
  levelGroup.traverse(function (o) {
    if (o.geometry && o.userData.ownGeo) o.geometry.dispose();
    if (o.material && !sharedMats.has(o.material)) o.material.dispose();
    if (o.isInstancedMesh) o.dispose();
  });
  scene.remove(levelGroup);
  for (let i = mixers.length - 1; i >= 0; i--) if (mixers[i].owner.userData.dead) mixers.splice(i, 1);
  levelGroup = null; ent = null;
}
const sharedMats = new Set([stoneMat, stoneDark, mossMat, goldMat, groundMat]);
function ownMesh(geo, mat, ownGeo) {
  const m = new THREE.Mesh(geo, mat);
  m.userData.ownGeo = !!ownGeo;
  return m;
}

function buildLevel() {
  disposeLevel();
  const L = game.L;
  levelGroup = new THREE.Group();
  scene.add(levelGroup);
  const E = { mirrors: [], golems: [], tps: [], tvs: [], chests: [], prisms: [], portal: null, src: null };
  ent = E;
  // platform + checker tiles
  const plat = new THREE.Mesh(new THREE.BoxGeometry(L.W * CELL + 1.6, 0.4, L.H * CELL + 1.6), stoneDark);
  plat.position.y = -0.4; plat.receiveShadow = true; levelGroup.add(plat);
  const tiles = new THREE.InstancedMesh(tileGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), L.W * L.H);
  tiles.receiveShadow = true;
  const dummy = new THREE.Object3D(), c1 = new THREE.Color('#e3cb94'), c2 = new THREE.Color('#d2b77a');
  for (let y = 0; y < L.H; y++) for (let x = 0; x < L.W; x++) {
    dummy.position.set(cw(x), -0.1, cz(y)); dummy.updateMatrix();
    tiles.setMatrixAt(y * L.W + x, dummy.matrix); tiles.setColorAt(y * L.W + x, ((x + y) & 1) ? c1 : c2);
  }
  levelGroup.add(tiles);
  // static things
  for (let y = 0; y < L.H; y++) for (let x = 0; x < L.W; x++) {
    if (L.kind[y * L.W + x] !== 1) continue;
    const p = ownMesh(pillarGeo, stoneMat); p.position.set(cw(x), 0.8, cz(y)); p.castShadow = true; p.receiveShadow = true;
    const cap = ownMesh(capGeo, stoneDark); cap.position.set(cw(x), 1.7, cz(y)); cap.castShadow = true;
    const base = ownMesh(capGeo, stoneDark); base.position.set(cw(x), 0.11, cz(y));
    levelGroup.add(p); levelGroup.add(cap); levelGroup.add(base);
  }
  // source
  {
    const g = new THREE.Group(), s = L.src;
    g.position.set(cw(s.x), 0, cz(s.y));
    const b = ownMesh(new THREE.CylinderGeometry(0.62, 0.78, 0.7, 16), stoneDark, true); b.position.y = 0.35; b.castShadow = true; g.add(b);
    const orb = ownMesh(new THREE.SphereGeometry(0.42, 20, 16), new THREE.MeshBasicMaterial({ color: 0xfff1b0 }), true); orb.position.y = BEAM_Y; g.add(orb);
    const halo = addSprite(g, 0xffc54a, 3.4, 0.85); halo.position.y = BEAM_Y;
    const rays = new THREE.Group(); rays.position.y = BEAM_Y;
    for (let i = 0; i < 8; i++) {
      const r = ownMesh(new THREE.BoxGeometry(0.1, 0.1, 0.5), new THREE.MeshBasicMaterial({ color: 0xffd45e }), true);
      const a = i * Math.PI / 4; r.position.set(Math.cos(a) * 0.7, 0, Math.sin(a) * 0.7); r.rotation.y = -a; rays.add(r);
    }
    g.add(rays); levelGroup.add(g);
    E.src = { g: g, rays: rays, halo: halo };
  }
  // mirrors
  L.mirrors.forEach(function (m, i) {
    const g = new THREE.Group(); g.position.set(cw(m.x), 0, cz(m.y));
    const ped = new THREE.Group(), fb = ownMesh(new THREE.BoxGeometry(0.75, 0.75, 0.75), goldMat); fb.position.y = 0.375; fb.castShadow = true;
    ped.add(fb); ped.userData.fallback = fb; g.add(ped);
    attachModel(ped, 'plat_question_block', { h: 0.78, bb: [0.836, 1, 1.001] });
    const ring = ownMesh(ringTorus, new THREE.MeshBasicMaterial({ color: OWNER_COLOR[m.own] }), false); ring.rotation.x = Math.PI / 2; ring.position.y = 0.08; g.add(ring);
    const gem = new THREE.Group(); gem.position.y = BEAM_Y; g.add(gem);
    const cm = new THREE.MeshPhysicalMaterial({ color: 0xc8f4ff, emissive: 0x38bdf8, emissiveIntensity: 0.25, transparent: true, opacity: m.type === 1 ? 0.6 : 0.82, roughness: 0.08, metalness: 0.1 });
    const slab = ownMesh(slabGeo, cm); slab.castShadow = true; gem.add(slab);
    const fm = ownMesh(frameGeo, new THREE.MeshStandardMaterial({ color: OWNER_COLOR[m.own], emissive: OWNER_COLOR[m.own], emissiveIntensity: 0.55, roughness: 0.4 }), false); gem.add(fm);
    if (m.type === 1) { const d = ownMesh(diamondGeo, new THREE.MeshBasicMaterial({ color: 0xfff0a0 }), false); d.scale.set(1, 1.5, 1); gem.add(d); E.prisms.push(d); }
    const glow = addSprite(g, 0xfff0a0, 1.7, 0); glow.position.y = BEAM_Y;
    gem.rotation.y = -game.turns[i] * Math.PI / 4;
    levelGroup.add(g);
    E.mirrors.push({ g: g, gem: gem, cm: cm, glow: glow, ang: -game.turns[i] * Math.PI / 4, flash: 0 });
  });
  // golems
  L.golems.forEach(function (gl, i) {
    const g = new THREE.Group(); g.position.set(cw(gl.x), 0, cz(gl.y));
    const hold = new THREE.Group(), fb = new THREE.Group();
    const body = ownMesh(new THREE.BoxGeometry(1.1, 1.0, 0.9), mossMat); body.position.y = 0.6; body.castShadow = true;
    const head = ownMesh(new THREE.BoxGeometry(0.62, 0.5, 0.6), mossMat); head.position.y = 1.35;
    fb.add(body); fb.add(head); hold.add(fb); hold.userData.fallback = fb; g.add(hold);
    attachModel(hold, 'creature_golem_mossy', { w: 1.6, bb: [2.069, 1.65, 1.295], clips: { idle: ['idle'], stomp: ['stomp'] } });
    const shMat = new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.4, depthWrite: false });
    const shield = ownMesh(new THREE.SphereGeometry(1.0, 20, 14), shMat, true); shield.position.y = 0.95; g.add(shield);
    levelGroup.add(g);
    E.golems.push({ g: g, hold: hold, shield: shield, mat: shMat, gone: false, pop: 0 });
  });
  // portal-targets and vault-targets
  function makeTarget(t, col) {
    const g = new THREE.Group(); g.position.set(cw(t.x), 0, cz(t.y));
    const b = ownMesh(new THREE.CylinderGeometry(0.45, 0.62, 0.8, 12), stoneDark, true); b.position.y = 0.4; b.castShadow = true; g.add(b);
    const mat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.1, roughness: 0.25 });
    const d = ownMesh(new THREE.OctahedronGeometry(0.42), mat, true); d.position.y = 1.25; d.scale.set(1, 1.4, 1); d.castShadow = true; g.add(d);
    const glow = addSprite(g, col, 2.2, 0); glow.position.y = 1.25;
    levelGroup.add(g);
    return { g: g, d: d, mat: mat, glow: glow, lit: 0 };
  }
  L.tp.forEach(function (t) { E.tps.push(makeTarget(t, 0xffd23f)); });
  L.tv.forEach(function (t) { E.tvs.push(makeTarget(t, 0x2dd4bf)); });
  // chests
  L.chests.forEach(function (c, j) {
    const g = new THREE.Group(); g.position.set(cw(c.x), 0, cz(c.y)); g.rotation.y = 0.2;
    const fb = new THREE.Group(), bx = ownMesh(new THREE.BoxGeometry(0.95, 0.6, 0.65), new THREE.MeshStandardMaterial({ color: 0x8b4a16, roughness: 0.6 }), true); bx.position.y = 0.3; bx.castShadow = true;
    const lid = ownMesh(new THREE.BoxGeometry(1.0, 0.25, 0.7), goldMat, false); lid.position.y = 0.72;
    fb.add(bx); fb.add(lid); g.add(fb); g.userData.fallback = fb; fb.userData.lid = lid;
    attachModel(g, 'anim_party_treasure_chest', { h: 0.85, bb: [1.15, 1.07, 1.232], clips: { idle: ['idle'], activate: ['activate'] } });
    const halo = addSprite(g, 0xffe27a, 2.2, 0); halo.position.y = 0.6;
    levelGroup.add(g);
    E.chests.push({ g: g, halo: halo, open: false, lid: lid });
  });
  // portal
  {
    const pp = L.portal, g = new THREE.Group(); g.position.set(cw(pp.x), 0, cz(pp.y));
    const fb = new THREE.Group();
    const arch = ownMesh(new THREE.TorusGeometry(0.9, 0.14, 10, 28), new THREE.MeshStandardMaterial({ color: 0x8b5cf6, emissive: 0x6d28d9, emissiveIntensity: 0.6 }), true); arch.position.y = 1.15; fb.add(arch);
    g.add(fb); g.userData.fallback = fb;
    attachModel(g, 'landmark_magic_portal', { h: 2.1, bb: [3.684, 3.2, 2.14], clips: { idle: ['idle', 'pulse'] } });
    const vm = new THREE.MeshBasicMaterial({ color: 0xa78bfa, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const vortex = ownMesh(new THREE.CircleGeometry(0.85, 28), vm, true); vortex.position.y = 1.15; vortex.position.z = 0.1; g.add(vortex);
    const seal = ownMesh(new THREE.BoxGeometry(1.7, 2.1, 0.06), new THREE.MeshBasicMaterial({ color: 0x7c3aed, transparent: true, opacity: 0.45, depthWrite: false }), true); seal.position.y = 1.15; seal.position.z = 0.45; g.add(seal);
    const pips = [];
    L.tp.forEach(function (t, j) {
      const pm = new THREE.MeshBasicMaterial({ color: 0x4b3a2a });
      const p = ownMesh(new THREE.SphereGeometry(0.13, 10, 8), pm, true);
      p.position.set((j - (L.tp.length - 1) / 2) * 0.42, 2.55, 0.1); g.add(p); pips.push(p);
    });
    const halo = addSprite(g, 0xc4b5fd, 4, 0); halo.position.y = 1.2;
    levelGroup.add(g);
    E.portal = { g: g, vortex: vortex, seal: seal, pips: pips, halo: halo, open: 0 };
  }
  // mirror reach highlight rings
  E.hi = [0, 1].map(function (s) {
    const r = ownMesh(new THREE.RingGeometry(0.9, 1.02, 40), new THREE.MeshBasicMaterial({ color: PLAYER_COLOR[s], transparent: true, opacity: 0.9, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }), true);
    r.rotation.x = -Math.PI / 2; r.position.y = 0.07; r.visible = false; levelGroup.add(r); return r;
  });
}

// ---------------------------------------------------------------------------------------------
// HUD + banner
// ---------------------------------------------------------------------------------------------
const $ = function (id) { return document.getElementById(id); };
const elTL = $('hud-tl'), elScore = $('score-box'), elSub = $('sub-box'), elHint = $('hint-box'), elBanner = $('banner');
let hudT = 0;
function hudText() {
  const g = game, B = g.beam;
  elTL.innerHTML = '<b class="t">LEVEL ' + (g.level + 1) + '/' + P.levels.length + '</b><span class="s">' + g.lv.name + '</span>';
  elScore.innerHTML = '<b class="t">SCORE ' + g.score + '</b><span class="s">Lives ' + Math.max(0, g.lives) + ' | Time ' + Math.ceil(Math.max(0, g.timeLeft)) + 's</span>';
  const lit = B.tp.filter(function (v) { return v; }).length, mel = g.melted.filter(function (v) { return v; }).length, ch = g.chestOpen.filter(function (v) { return v; }).length;
  let sub = 'Crystals ' + lit + '/' + g.L.tp.length + ' | Golems ' + mel + '/' + g.L.golems.length + ' | Vaults ' + ch + '/' + g.L.tv.length + ' | Turns ' + g.moves + ' (par ' + g.lv.plan.par + ')';
  if (g.portalOpen) sub = 'PORTAL OPEN - both heroes step into the portal! | Turns ' + g.moves + ' (par ' + g.lv.plan.par + ')';
  const note = g.msgT > 0 ? g.msg : g.hint();
  elSub.textContent = note ? note : sub;
  const ai = g.aiOn ? ('AI buddy ON as ' + (g.aiSlot === 0 ? 'P1 Knight' : 'P2 Wizard')) : 'AI buddy OFF';
  elHint.textContent = ai + ' (Tab) | P1 WASD + SPACE | P2 Arrows + ENTER | turn the nearest mirror | R restart';
}
function bannerHtml() {
  const g = game;
  if (g.phase === 'play' && g.phaseT < 3.2) return '<h1>LEVEL ' + (g.level + 1) + ': ' + g.lv.name + '</h1><p>' + g.lv.tip + '</p><p class="d">Par ' + g.lv.plan.par + ' turns | Par time ' + g.lv.par_time + 's</p>';
  if (g.phase === 'clear' && g.bonus) {
    const b = g.bonus;
    return '<h1>LEVEL CLEAR!</h1><p>Clear +' + b.clear + ' | Par bonus +' + b.par + ' (' + b.moves + ' turns vs par ' + b.parMoves + ') | Time bonus +' + b.time + '</p>';
  }
  if (g.phase === 'lose') return '<h1>The sun slips away...</h1><p>' + (g.lives > 0 ? 'Lives left ' + g.lives + ' - retrying the level shortly' : 'No lives left') + '</p>';
  if (g.phase === 'over') return '<h1>GAME OVER</h1><p>Final score ' + g.score + '</p><p class="d">Press R to try the temple again</p>';
  if (g.phase === 'win') return '<h1>THE TEMPLE SHINES!</h1><p>All ' + P.levels.length + ' courtyards solved - final score ' + g.finalScore + '</p><p class="d">Press R to play again</p>';
  return '';
}

// ---------------------------------------------------------------------------------------------
// Input
// ---------------------------------------------------------------------------------------------
function keyDown(code) {
  ac();
  const was = !!keys[code];
  keys[code] = true;
  if (was) return;
  if (code === 'Space') edges[0] = true;
  if (code === 'Enter' || code === 'NumpadEnter') edges[1] = true;
  if (code === 'Tab' && game) game.toggleAi();
  if (code === 'KeyR' && game) { game.reset(); }
}
function keyUp(code) { keys[code] = false; }
window.addEventListener('keydown', function (e) {
  if (e.code === 'Tab' || e.code === 'Space' || e.code.indexOf('Arrow') === 0) e.preventDefault();
  keyDown(e.code);
});
window.addEventListener('keyup', function (e) { keyUp(e.code); });
window.addEventListener('blur', function () { Object.keys(keys).forEach(function (k) { keys[k] = false; }); });

const padPrev = [false, false, false, false];
function readInputs() {
  const inp = [{ ax: 0, ay: 0, act: false, has: false }, { ax: 0, ay: 0, act: false, has: false }];
  const k = function (c) { return keys[c] ? 1 : 0; };
  inp[0].ax += k('KeyD') - k('KeyA'); inp[0].ay += k('KeyS') - k('KeyW');
  inp[1].ax += k('ArrowRight') - k('ArrowLeft'); inp[1].ay += k('ArrowDown') - k('ArrowUp');
  inp[0].act = edges[0]; inp[1].act = edges[1]; edges[0] = false; edges[1] = false;
  let pads = [];
  try { pads = navigator.getGamepads ? navigator.getGamepads() : []; } catch (e) { pads = []; }
  for (let i = 0; i < 4; i++) {
    const gp = pads && pads[i];
    if (!gp) continue;
    const s = i % 2, dz = 0.18;
    let ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
    if (Math.abs(ax) < dz) ax = 0;
    if (Math.abs(ay) < dz) ay = 0;
    const b = function (n) { return gp.buttons[n] && gp.buttons[n].pressed ? 1 : 0; };
    ax += b(15) - b(14); ay += b(13) - b(12);
    inp[s].ax += ax; inp[s].ay += ay;
    const a = b(0) === 1;
    if (a && !padPrev[i]) inp[s].act = true;
    padPrev[i] = a;
  }
  for (let s = 0; s < 2; s++) {
    inp[s].ax = Math.max(-1, Math.min(1, inp[s].ax)); inp[s].ay = Math.max(-1, Math.min(1, inp[s].ay));
    inp[s].has = Math.abs(inp[s].ax) + Math.abs(inp[s].ay) > 0.01 || inp[s].act;
  }
  return inp;
}

// ---------------------------------------------------------------------------------------------
// Events + per-frame scene sync
// ---------------------------------------------------------------------------------------------
let shake = 0;
function wx(e) { return cw(e.x); }
function wz(e) { return cz(e.y); }
function handleEvents() {
  const evs = game.drain();
  for (let i = 0; i < evs.length; i++) {
    const e = evs[i];
    if (e.t === 'level') {
      buildLevel();
      if (e.i === 0) bark('guide_coop_join');
    } else if (e.t === 'turn') {
      sfx('turn'); burst(wx(e), BEAM_Y, wz(e), 0xfff0a0, 0.55, 6); shake = Math.max(shake, 0.05);
      if (ent && ent.mirrors[e.i]) ent.mirrors[e.i].flash = 1;
    } else if (e.t === 'denied') { sfx('denied'); shake = Math.max(shake, 0.1); }
    else if (e.t === 'nomirror') { sfx('nomirror'); }
    else if (e.t === 'golem') {
      sfx('golem'); burst(wx(e), 1.0, wz(e), 0x86efac, 1.3, 18); shake = Math.max(shake, 0.3);
      if (ent && ent.golems[e.i]) { ent.golems[e.i].pop = 1; playClip(ent.golems[e.i].hold, 'stomp', true); }
    } else if (e.t === 'target') { sfx('target'); burst(wx(e), 1.25, wz(e), 0xffd23f, 1.0, 10); }
    else if (e.t === 'chest') {
      sfx('chest'); burst(wx(e), 0.8, wz(e), 0xffe27a, 1.2, 16); bark('guide_celebrate');
      if (ent && ent.chests[e.i]) { ent.chests[e.i].open = true; playClip(ent.chests[e.i].g, 'activate', true); }
    } else if (e.t === 'portal') { sfx('portal'); burst(wx(e), 1.2, wz(e), 0xc4b5fd, 1.8, 24); bark('guide_follow'); shake = Math.max(shake, 0.25); }
    else if (e.t === 'clear') {
      sfx('clear'); bark('guide_party_win');
      for (let s = 0; s < 2; s++) burst(cw(game.players[s].x), 1.0, cz(game.players[s].y), PLAYER_COLOR[s], 1.4, 14);
    } else if (e.t === 'lose') { sfx('lose'); }
    else if (e.t === 'win') { bark('guide_party_win'); for (let q = 0; q < 6; q++) burst((Math.random() - 0.5) * 18, 2 + Math.random() * 3, (Math.random() - 0.5) * 8, [0xffd23f, 0xfde047, 0xc4b5fd, 0x86efac][q % 4], 1.6, 14); }
  }
}

function syncScene(dt, t) {
  if (!ent) return;
  const g = game, L = g.L, B = g.beam;
  // players
  for (let s = 0; s < 2; s++) {
    const p = g.players[s], o = playerObjs[s];
    o.pivot.position.set(cw(p.x), 0, cz(p.y));
    o.pivot.rotation.y = p.face;
    o.ring.position.set(cw(p.x), 0.05, cz(p.y));
    o.ring.scale.setScalar(1 + Math.sin(t * 5 + s) * 0.06);
    playClip(o.holder, g.phase === 'clear' || g.phase === 'win' ? (o.holder.userData.acts && o.holder.userData.acts.jump ? 'jump' : 'idle') : (p.moving ? 'move' : 'idle'));
    if (!o.holder.userData.acts) { o.holder.userData.fallback.position.y = p.moving ? Math.abs(Math.sin(t * 12)) * 0.08 : 0; }
  }
  // mirrors
  for (let i = 0; i < ent.mirrors.length; i++) {
    const m = ent.mirrors[i], target = -g.turns[i] * Math.PI / 4;
    m.ang += (target - m.ang) * Math.min(1, dt * 14);
    m.gem.rotation.y = m.ang;
    m.flash = Math.max(0, m.flash - dt * 3);
    const hit = B.mir[i] ? 1 : 0;
    m.cm.emissiveIntensity = 0.25 + hit * 0.9 + m.flash * 0.8;
    m.glow.material.opacity += ((hit * 0.55) - m.glow.material.opacity) * Math.min(1, dt * 8);
    
  }
  ent.prisms.forEach(function (d) { d.rotation.y = t * 1.5; });
  // highlight nearest in-reach mirror per player
  for (let s = 0; s < 2; s++) {
    const p = g.players[s], nm = g.nearestMirror(p.x, p.y), h = ent.hi[s];
    if (nm.i >= 0 && nm.d <= P.reach && g.phase === 'play') {
      const mm = L.mirrors[nm.i], ok = mm.own === 0 || mm.own === s + 1;
      h.visible = true; h.position.set(cw(mm.x) + (s ? 0.06 : -0.06), 0.07 + s * 0.01, cz(mm.y));
      h.scale.setScalar((ok ? 1 : 0.8) + Math.sin(t * 6 + s * 2) * 0.05); h.material.opacity = ok ? 0.9 : 0.35;
    } else { h.visible = false; }
  }
  // golems
  for (let i = 0; i < ent.golems.length; i++) {
    const o = ent.golems[i], melted = g.melted[i], heat = Math.min(1, g.heat[i] / P.melt_time);
    if (melted) {
      o.pop = Math.max(0, o.pop - dt * 1.6);
      o.shield.visible = false;
      const sc = o.pop;
      o.g.scale.setScalar(Math.max(0.001, sc)); o.g.visible = sc > 0.01;
    } else {
      o.shield.visible = true;
      o.mat.color.setRGB(0.29 + heat * 0.7, 0.87 - heat * 0.05, 0.5 - heat * 0.3);
      o.mat.opacity = 0.38 + heat * 0.3 + Math.sin(t * 6) * 0.04;
      o.shield.scale.setScalar(1 - heat * 0.18 + Math.sin(t * 3 + i) * 0.02);
      o.hold.position.x = heat > 0.05 ? Math.sin(t * 50) * 0.04 * heat : 0;
    }
  }
  // targets
  function syncTargets(list, flags, col) {
    for (let j = 0; j < list.length; j++) {
      const o = list[j], on = flags[j] ? 1 : 0;
      o.lit += (on - o.lit) * Math.min(1, dt * 9);
      o.mat.emissiveIntensity = 0.1 + o.lit * 1.6;
      o.glow.material.opacity = o.lit * 0.75;
      o.d.rotation.y = t * 1.8; o.d.position.y = 1.25 + Math.sin(t * 2 + j) * 0.06;
    }
  }
  syncTargets(ent.tps, B.tp); syncTargets(ent.tvs, B.tv);
  // chests
  for (let j = 0; j < ent.chests.length; j++) {
    const c = ent.chests[j];
    c.halo.material.opacity += (((c.open ? 0.6 : (B.tv[j] ? 0.3 + g.vt[j] : 0))) - c.halo.material.opacity) * Math.min(1, dt * 6);
    if (c.open && !c.g.userData.acts && c.lid) c.lid.rotation.x = -0.9;
  }
  // portal
  const po = ent.portal;
  po.open += ((g.portalOpen ? 1 : 0) - po.open) * Math.min(1, dt * 3);
  po.vortex.material.opacity = po.open * 0.7; po.vortex.rotation.z = t * 2.4; po.vortex.scale.setScalar(0.9 + Math.sin(t * 3) * 0.05);
  po.seal.material.opacity = 0.45 * (1 - po.open); po.seal.visible = po.open < 0.98;
  po.halo.material.opacity = po.open * 0.5 + g.portalCharge * 0.4;
  po.pips.forEach(function (p, j) { p.material.color.setHex(B.tp[j] ? 0xffe066 : 0x4b3a2a); });
  // source
  ent.src.rays.rotation.y = t * 1.2;
  ent.src.halo.material.opacity = 0.7 + Math.sin(t * 4) * 0.12;
  // beam
  const segs = B.segs;
  for (let i = 0; i < beamPool.length; i++) {
    const b = beamPool[i];
    if (i >= segs.length) { b.g.visible = false; b.spark.visible = false; continue; }
    const sg = segs[i], x0 = cw(sg[0]), z0 = cz(sg[1]), x1 = cw(sg[2]), z1 = cz(sg[3]);
    const dx = x1 - x0, dz = z1 - z0, len = Math.sqrt(dx * dx + dz * dz);
    if (len < 0.02) { b.g.visible = false; b.spark.visible = false; continue; }
    b.g.visible = true; b.g.position.set((x0 + x1) / 2, BEAM_Y, (z0 + z1) / 2); b.g.rotation.y = -Math.atan2(dz, dx);
    b.g.scale.set(len, 1, 1);
    const pulse = 0.85 + Math.sin(t * 14 + i) * 0.15;
    b.core.scale.set(1, pulse, pulse); b.glow.material.opacity = 0.22 + 0.1 * pulse;
    b.spark.visible = true; b.spark.position.set(x1, BEAM_Y, z1); b.spark.scale.setScalar(0.7 + pulse * 0.4);
  }
}

// ---------------------------------------------------------------------------------------------
// Boot + main loop
// ---------------------------------------------------------------------------------------------
game = new Game(P);
let last = performance.now(), clock = 0, warned = false, lastPhase = '', bannerKey = '';
function frame(now) {
  requestAnimationFrame(frame);
  try {
    const dt = Math.min(0.05, Math.max(0.0005, (now - last) / 1000));
    last = now; clock += dt;
    const hin = readInputs(), inp = [];
    for (let s = 0; s < 2; s++) {
      if (hin[s].has) game.noteHuman(s);
    }
    for (let s = 0; s < 2; s++) {
      if (!hin[s].has && game.isAi(s)) inp.push(game.ai(s, dt)); else inp.push(hin[s]);
    }
    game.update(dt, inp);
    handleEvents();
    for (let i = mixers.length - 1; i >= 0; i--) { if (mixers[i].owner.userData.dead) mixers.splice(i, 1); else mixers[i].mixer.update(dt); }
    syncScene(dt, clock);
    updateFx(dt);
    // camera: slow breathing sway and shake
    shake = Math.max(0, shake - dt * 1.6);
    camera.position.set(camBase.x + Math.sin(clock * 0.3) * 0.25 + (Math.random() - 0.5) * shake, camBase.y + Math.sin(clock * 0.4) * 0.12 + (Math.random() - 0.5) * shake, camBase.z);
    camera.lookAt(camLook);
    lanterns.forEach(function (l, i) { l.rotation.z = Math.sin(clock * 1.4 + i) * 0.04; });
    hudT -= dt;
    if (hudT <= 0) { hudT = 0.1; hudText(); }
    const bh = bannerHtml();
    if (bh !== bannerKey) { bannerKey = bh; elBanner.innerHTML = bh; elBanner.style.opacity = bh ? '1' : '0'; }
    renderer.render(scene, camera);
  } catch (e) {
    if (!warned) { warned = true; console.warn('frame warning: ' + (e && e.message)); }
  }
}
requestAnimationFrame(frame);
