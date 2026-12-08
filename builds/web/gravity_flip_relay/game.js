// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// MIT License - Wishsmith
// Upside-Down Barn Relay - generated web target (Three.js). Two players flip their OWN gravity.
import * as THREE from './toybox_juice/vendor/three.module.js';
import { GLTFLoader } from './toybox_juice/vendor/GLTFLoader.js';
import * as SkeletonUtils from './toybox_juice/vendor/SkeletonUtils.js';

const P = {"corridor_w":26,"corridor_h":8,"player_h":1.5,"player_hw":0.3,"speed":6,"accel":48,"air_accel":26,"gravity":38,"flip_kick":3,"spring_v":14,"spring_land":4.2,"coyote":0.1,"flip_buffer":0.14,"pad_radius":0.7,"pad_grace":0.35,"respawn_delay":0.9,"invuln":1.2,"lives":4,"coin_value":100,"chest_value":500,"relay_value":400,"combo_window":3,"combo_max":8,"clear_value":1000,"time_bonus_per_s":10,"life_bonus":100,"exit_hold":0.5,"stages":[{"name":"Hay Loft Hello","tip":"Flip gravity to dodge the beams!","par":35,"spawn":[[1.2,1],[2.2,-1]],"exit":23.2,"lasers":[{"x":6.5,"lane":"F","h":3.6},{"x":10.5,"lane":"C","h":3.6},{"x":14.5,"lane":"F","h":3.6},{"x":19.5,"lane":"C","h":3.6}],"floor":[[0,15.5],[17.2,26]],"ceil":[[0,26]],"coins":[[3.4,"F"],[4.2,"C"],[5.25,4],[8.5,"F"],[9.5,"F"],[8.4,"C"],[12.5,"C"],[12.2,"F"],[16.2,"C"],[17.8,4],[21.8,"F"],[22.6,"F"],[21.5,"C"]],"chest":[12,"F"],"links":[]},{"name":"First Relay","tip":"One holds the pad - one crosses the gate!","par":45,"spawn":[[1.2,1],[2.2,-1]],"exit":23.2,"lasers":[{"x":5.5,"lane":"F","h":3.6},{"x":20,"lane":"C","h":3.6}],"coins":[[3.2,"F"],[3.4,"C"],[4.4,4],[7,"C"],[7.8,"F"],[10.6,"F"],[10.8,"C"],[14.8,"C"],[15.4,"F"],[18.2,"C"],[18.9,4],[21.8,"F"],[22.6,"F"]],"chest":[7,"F"],"links":[{"id":"L1","kind":"gate","x":13,"starter":1,"a":{"x":9,"lane":"F"},"b":{"x":16.5,"lane":"C"}}]},{"name":"Spring Chicken","tip":"Spring pads launch you over pits and beams!","par":55,"spawn":[[1.2,1],[2.2,-1]],"exit":23.2,"lasers":[{"x":9.2,"lane":"C","h":3.6},{"x":22,"lane":"F","h":3.6}],"floor":[[0,8],[10.4,26]],"ceil":[[0,26]],"springs":[{"x":6.4,"lane":"F"}],"coins":[[3.4,"F"],[3.6,"C"],[8.6,2.6],[9.2,3.2],[10,2.6],[12,"F"],[12.6,"C"],[14.4,"C"],[14.8,"F"],[17.6,"F"],[17.8,"C"],[21,"C"],[23.8,"C"]],"chest":[8.8,4],"links":[{"id":"L1","kind":"gate","x":16,"starter":2,"a":{"x":13,"lane":"C"},"b":{"x":19.5,"lane":"F"}}]},{"name":"Bridge Builders","tip":"Hold the pad to grow a bridge over the void!","par":70,"spawn":[[1,1],[1.4,-1]],"exit":23.2,"lasers":[{"x":5,"lane":"F","h":1.3},{"x":5,"lane":"C","h":3.6}],"floor":[[0,10],[14,26]],"ceil":[[0,10],[14,26]],"springs":[{"x":3,"lane":"F"}],"coins":[[2,"F"],[5,3],[7.6,"F"],[8,"C"],[11,"F"],[12,"F"],[13,"F"],[15.2,"C"],[16.2,"F"],[17,"C"],[20.4,"F"],[20.8,"C"],[23.6,"F"]],"chest":[7.6,"C"],"links":[{"id":"L1","kind":"bridge","lane":"F","x0":10,"x1":14,"starter":2,"a":{"x":8.4,"lane":"F"},"b":{"x":15.6,"lane":"C"}},{"id":"L2","kind":"gate","x":19,"starter":1,"a":{"x":16.4,"lane":"F"},"b":{"x":21.8,"lane":"C"}}]},{"name":"Grand Barn Finale","tip":"Everything at once - relay like champions!","par":90,"spawn":[[1,1],[1,-1]],"exit":23.2,"lasers":[{"x":4.6,"lane":"F","h":1.3},{"x":4.6,"lane":"C","h":1.3},{"x":15.6,"lane":"C","h":3.6}],"floor":[[0,14.3],[16.8,18.5],[21.5,26]],"ceil":[[0,18.5],[21.5,26]],"springs":[{"x":2.7,"lane":"F"},{"x":2.7,"lane":"C"},{"x":12.9,"lane":"F"}],"coins":[[1.8,"F"],[1.8,"C"],[5,2.8],[4.4,5.2],[7,"F"],[7,"C"],[11,"F"],[11,"C"],[15.5,2.4],[17.4,"F"],[17.6,"C"],[20,3],[22.5,"F"],[24.2,"C"]],"chest":[15,3.3],"links":[{"id":"L1","kind":"gate","x":9.5,"starter":1,"a":{"x":7,"lane":"C"},"b":{"x":11,"lane":"F"}},{"id":"L2","kind":"bridge","lane":"F","x0":18.5,"x1":21.5,"starter":2,"a":{"x":17.4,"lane":"C"},"b":{"x":22.4,"lane":"C"}}]}]};
const THEME = {"sky":"#fcd34d","ground":"#9a5b2b","accent":"#f43f5e"};
const GAME_ID = "gravity_flip_relay";
const GENRE = "gravity_flip_relay";
const BOTH_BOTS = typeof location !== 'undefined' && location.search.indexOf('bots=1') >= 0;

// ---------- passport (set synchronously, before anything async) ----------
let sim = null;
let aiOn = true;
const keys = new Set();
const pending = [false, false];
function sendKey(code, holdMs) {
  try {
    window.dispatchEvent(new KeyboardEvent('keydown', { code: code, key: code, bubbles: true }));
    setTimeout(function () { window.dispatchEvent(new KeyboardEvent('keyup', { code: code, key: code, bubbles: true })); }, Math.max(0, holdMs || 80));
  } catch (e) { /* ignore */ }
}
function passportState() {
  const out = { score: 0, time: 0, ai_helper: aiOn, phase: 'boot', won: false, lost: false };
  if (!sim) return out;
  const pl = sim.pl;
  function pj(p) { return { x: +p.x.toFixed(3), y: +p.cy.toFixed(3), z: p.i === 0 ? 0.45 : -0.45, gravity: p.g, grounded: p.grounded, dead: p.dead, in_exit: p.inExit, on_pad: p.pressing >= 0 }; }
  out.score = sim.score; out.time = +sim.t.toFixed(2); out.phase = sim.phase;
  out.won = sim.phase === 'finale' || (sim.phase === 'clear' && sim.stageIdx >= P.stages.length - 1);
  out.lost = sim.phase === 'retry';
  out.stage = sim.stageIdx + 1; out.stage_count = P.stages.length; out.stage_name = sim.st.name;
  out.combo = sim.combo; out.lives = sim.lives; out.relays = sim.relays; out.deaths = sim.deaths;
  out.p1 = pj(pl[0]); out.p2 = pj(pl[1]);
  out.links_open = sim.links.map(function (l) { return l.open; });
  return out;
}
window.__WISHSMITH_PASSPORT__ = Object.assign(window.__WISHSMITH_PASSPORT__ || {}, {
  schema: 'wishsmith.passport_runtime/1', game_id: GAME_ID, genre: GENRE, getState: passportState, sendKey: sendKey,
});

// ===== SIM_CORE_BEGIN =====
// Deterministic fixed-step simulation: gravity-flip corridor, pads, gates, bridges, lasers, springs, AI partner.
function createSim(P, emit) {
  var H = P.corridor_h, W = P.corridor_w, HH = P.player_h * 0.5, HW = P.player_hw;
  var CELL = 0.5, NC = Math.floor(W / CELL);
  var NN = NC * 2;
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function ev(name, data) { if (emit) emit(name, data || {}); }
  function laneOf(g) { return g === 1 ? 0 : 1; }
  function mk(i) {
    return { i: i, x: 1, cy: HH, vx: 0, vy: 0, g: 1, grounded: true, coyote: 0, flipBuf: 0, facing: 1,
      dead: false, deadT: 0, invuln: 0, springCd: 0, pressing: -1, inExit: false, safe: [], safeT: 0,
      flipAnim: 0, landSquash: 0, lastFlipT: -9, spawn: [1, 1], deaths: 0 };
  }
  var sim = { P: P, t: 0, stageIdx: 0, phase: 'play', phaseT: 0, score: 0, combo: 0, comboT: 0, lives: P.lives,
    stageT: 0, stageScore0: 0, exitT: 0, st: null, pl: [mk(0), mk(1)], links: [], pads: [], springs: [], lasers: [],
    coins: [], chest: null, segs: [[], []], retries: 0, maxCombo: 0, relays: 0, clears: 0, deaths: 0, status: '',
    coinsGot: 0, W: W, H: H, HH: HH, HW: HW, CELL: CELL, NC: NC, lastClear: null };
  var ai = [{ wait: 0, springDir: 0, tx: 0, ax: 0, flip: false, t: 0, key: '' }, { wait: 0, springDir: 0, tx: 0, ax: 0, flip: false, t: 0, key: '' }];
  sim.ai = ai;

  // ---------- stage loading ----------
  function loadStage(i) {
    var s = P.stages[i];
    sim.st = s; sim.stageIdx = i; sim.phase = 'play'; sim.phaseT = 0; sim.stageT = 0; sim.exitT = 0;
    sim.stageScore0 = sim.score; sim.lives = P.lives;
    sim.segs = [(s.floor || [[0, W]]).map(function (q) { return [q[0], q[1]]; }), (s.ceil || [[0, W]]).map(function (q) { return [q[0], q[1]]; })];
    sim.lasers = (s.lasers || []).map(function (l) { var h = l.h || 4.2; return { x: l.x, lane: l.lane === 'C' ? 1 : 0, h: h, low: h < 1.8, flash: 0 }; });
    sim.springs = (s.springs || []).map(function (q) { return { x: q.x, lane: q.lane === 'C' ? 1 : 0, pulse: 0 }; });
    sim.pads = []; sim.links = [];
    (s.links || []).forEach(function (L, k) {
      var link = { id: L.id, k: k, kind: L.kind, starter: L.starter || 1, holdT: 0, open: false, openAmt: 0, passed: [false, false], done: false, lane: 0 };
      if (L.kind === 'gate') { link.gx = L.x; link.x0 = L.x - 0.45; link.x1 = L.x + 0.45; }
      else { link.lane = L.lane === 'C' ? 1 : 0; link.x0 = L.x0; link.x1 = L.x1; link.gx = (L.x0 + L.x1) * 0.5; }
      var pa = { x: L.a.x, lane: L.a.lane === 'C' ? 1 : 0, link: k, role: 'A', pressed: false, glow: 0, idx: sim.pads.length };
      sim.pads.push(pa);
      var pb = { x: L.b.x, lane: L.b.lane === 'C' ? 1 : 0, link: k, role: 'B', pressed: false, glow: 0, idx: sim.pads.length };
      sim.pads.push(pb);
      link.a = pa; link.b = pb;
      sim.links.push(link);
    });
    sim.coins = (s.coins || []).map(function (c) {
      var lane = (c[1] === 'F') ? 0 : (c[1] === 'C' ? 1 : -1);
      var y = lane === 0 ? 0.95 : (lane === 1 ? H - 0.95 : c[1]);
      return { x: c[0], y: y, lane: lane, taken: false, kind: 'coin', pop: 0 };
    });
    sim.chest = s.chest ? { x: s.chest[0], y: (s.chest[1] === 'F' ? 0.75 : (s.chest[1] === 'C' ? H - 0.75 : s.chest[1])), lane: s.chest[1] === 'F' ? 0 : (s.chest[1] === 'C' ? 1 : -1), taken: false, kind: 'chest', pop: 0 } : null;
    sim.exitX = s.exit;
    for (var n = 0; n < 2; n++) {
      var p = sim.pl[n];
      p.x = s.spawn[n][0]; p.g = s.spawn[n][1]; p.cy = p.g === 1 ? HH : H - HH; p.vx = 0; p.vy = 0;
      p.grounded = true; p.coyote = 0; p.flipBuf = 0; p.dead = false; p.deadT = 0; p.invuln = 0.6; p.springCd = 0;
      p.pressing = -1; p.inExit = false; p.safe = []; p.safeT = 0; p.facing = 1; p.spawn = [s.spawn[n][0], s.spawn[n][1]];
      ai[n].wait = 0; ai[n].springDir = 0; ai[n].t = 0; ai[n].ax = 0; ai[n].flip = false;
    }
    ev('stage_start', { stage: i, name: s.name });
  }
  sim.loadStage = loadStage;

  function resetRun() {
    sim.score = 0; sim.combo = 0; sim.comboT = 0; sim.maxCombo = 0; sim.relays = 0; sim.clears = 0; sim.deaths = 0; sim.coinsGot = 0; sim.t = 0; sim.retries = 0;
    loadStage(0);
  }
  sim.resetRun = resetRun;

  // ---------- geometry helpers ----------
  function solidPoint(lane, x) {
    var seg = sim.segs[lane];
    for (var i = 0; i < seg.length; i++) if (x >= seg[i][0] && x <= seg[i][1]) return true;
    for (var k = 0; k < sim.links.length; k++) {
      var L = sim.links[k];
      if (L.kind === 'bridge' && L.lane === lane && L.open && x >= L.x0 && x <= L.x1) return true;
    }
    return false;
  }
  function supportedAt(lane, x) {
    return solidPoint(lane, x) || solidPoint(lane, x - HW + 0.06) || solidPoint(lane, x + HW - 0.06);
  }
  function fullySolid(lane, a, b) { return solidPoint(lane, a) && solidPoint(lane, (a + b) * 0.5) && solidPoint(lane, b); }
  sim.solidPoint = solidPoint;

  // ---------- player update ----------
  function die(p, why) {
    if (p.dead || p.invuln > 0) return;
    p.dead = true; p.deadT = P.respawn_delay; p.deaths++; sim.deaths++;
    sim.combo = 0; sim.comboT = 0;
    sim.lives--;
    ev('death', { i: p.i, why: why, x: p.x, y: p.cy });
    if (sim.lives <= 0 && sim.phase === 'play') { sim.phase = 'retry'; sim.phaseT = 0; ev('retry', {}); }
  }
  function respawn(p) {
    var rec = null;
    if (p.safe.length > 0) rec = p.safe[Math.max(0, p.safe.length - 4)];
    var rx = rec ? rec.x : p.spawn[0], rg = rec ? rec.g : p.spawn[1];
    p.x = rx; p.g = rg; p.cy = rg === 1 ? HH : H - HH; p.vx = 0; p.vy = 0; p.grounded = true; p.dead = false;
    p.invuln = P.invuln; p.coyote = 0; p.flipBuf = 0; p.springCd = 0.3; p.safe = p.safe.slice(0, Math.max(0, p.safe.length - 3));
    ev('respawn', { i: p.i, x: p.x, g: p.g });
  }
  function nearHazard(lane, x) {
    for (var i = 0; i < sim.lasers.length; i++) { var l = sim.lasers[i]; if (l.lane === lane && Math.abs(l.x - x) < 1.4) return true; }
    for (var j = 0; j < sim.springs.length; j++) { var s = sim.springs[j]; if (s.lane === lane && Math.abs(s.x - x) < 1.0) return true; }
    for (var k = 0; k < sim.links.length; k++) { var L = sim.links[k]; if (L.kind === 'gate' && Math.abs(L.gx - x) < 1.2) return true; }
    return false;
  }

  function updatePlayer(p, inp, dt) {
    if (p.dead) { p.deadT -= dt; if (p.deadT <= 0) respawn(p); return; }
    var playing = sim.phase === 'play';
    var ax = playing ? clamp(inp.ax, -1, 1) : 0;
    p.invuln = Math.max(0, p.invuln - dt);
    p.springCd = Math.max(0, p.springCd - dt);
    p.flipAnim = Math.max(0, p.flipAnim - dt);
    p.landSquash = Math.max(0, p.landSquash - dt);
    p.coyote = p.grounded ? P.coyote : Math.max(0, p.coyote - dt);
    p.flipBuf = Math.max(0, p.flipBuf - dt);
    if (inp.flip && playing) p.flipBuf = P.flip_buffer;
    if (p.flipBuf > 0 && (p.grounded || p.coyote > 0)) {
      p.g = -p.g; p.grounded = false; p.coyote = 0; p.flipBuf = 0;
      p.vy = -p.g * P.flip_kick; p.flipAnim = 0.5; p.lastFlipT = sim.t;
      ev('flip', { i: p.i, x: p.x, y: p.cy, g: p.g });
    }
    // horizontal
    var acc = p.grounded ? P.accel : P.air_accel;
    p.vx += clamp(ax * P.speed - p.vx, -acc * dt, acc * dt);
    if (ax !== 0) p.facing = ax > 0 ? 1 : -1;
    var nx = clamp(p.x + p.vx * dt, HW, W - HW);
    for (var gi = 0; gi < sim.links.length; gi++) {
      var L = sim.links[gi];
      if (L.kind !== 'gate' || L.open) continue;
      var half = 0.15 + HW;
      if (Math.abs(nx - L.gx) < half) {
        if (Math.abs(p.vx) > 2.0) ev('bump', { i: p.i, x: L.gx, y: p.cy });
        nx = p.x <= L.gx ? L.gx - half : L.gx + half; p.vx = 0;
      }
    }
    p.x = nx;
    var lane = laneOf(p.g);
    // vertical
    if (p.grounded) {
      if (!supportedAt(lane, p.x)) p.grounded = false;
      else { p.vy = 0; p.cy = p.g === 1 ? HH : H - HH; }
    }
    if (!p.grounded) {
      var prevFeet = p.cy - p.g * HH;
      p.vy -= p.g * P.gravity * dt;
      p.cy += p.vy * dt;
      var feet = p.cy - p.g * HH;
      var surf = p.g === 1 ? 0 : H;
      var crossed = p.g === 1 ? (prevFeet >= surf - 0.06 && feet <= surf) : (prevFeet <= surf + 0.06 && feet >= surf);
      if (crossed && p.vy * p.g <= 0 && supportedAt(lane, p.x)) {
        var imp = Math.abs(p.vy);
        p.cy = p.g === 1 ? HH : H - HH; p.vy = 0; p.grounded = true;
        p.landSquash = 0.22;
        ev('land', { i: p.i, x: p.x, y: surf, g: p.g, impact: imp });
      }
      if (p.cy < -3.6 || p.cy > H + 3.6) die(p, 'fall');
    }
    // springs
    if (p.grounded && p.springCd <= 0) {
      for (var si = 0; si < sim.springs.length; si++) {
        var sp = sim.springs[si];
        if (sp.lane === lane && Math.abs(p.x - sp.x) < 0.55) {
          p.vy = p.g * P.spring_v; p.grounded = false; p.springCd = 0.35; p.coyote = 0; sp.pulse = 1;
          ev('spring', { i: p.i, x: sp.x, g: p.g });
        }
      }
    }
    // lasers
    if (!p.dead) {
      for (var li = 0; li < sim.lasers.length; li++) {
        var ls = sim.lasers[li];
        var y0 = ls.lane === 0 ? 0 : H - ls.h, y1 = ls.lane === 0 ? ls.h : H;
        if (Math.abs(p.x - ls.x) < 0.12 + HW - 0.05 && p.cy + HH > y0 && p.cy - HH < y1) { ls.flash = 1; die(p, 'zap'); break; }
      }
    }
    // pad pressing
    p.pressing = -1;
    if (p.grounded && !p.dead) {
      for (var pi = 0; pi < sim.pads.length; pi++) {
        var pd = sim.pads[pi];
        if (pd.lane === lane && Math.abs(p.x - pd.x) < P.pad_radius) { p.pressing = pi; break; }
      }
    }
    // safe respawn records
    if (p.grounded && !p.dead) {
      p.safeT -= dt;
      if (p.safeT <= 0) {
        p.safeT = 0.3;
        if (!nearHazard(lane, p.x) && fullySolid(lane, p.x - 0.5, p.x + 0.5)) {
          p.safe.push({ x: p.x, g: p.g });
          if (p.safe.length > 12) p.safe.shift();
        }
      }
    }
    p.inExit = p.grounded && !p.dead && p.x >= sim.exitX;
  }

  // ---------- scoring ----------
  function addScore(v, why, x, y) {
    sim.score += v;
    ev('score', { v: v, why: why, x: x, y: y });
  }
  function collect(p) {
    var list = sim.coins;
    for (var i = 0; i <= list.length; i++) {
      var c = i < list.length ? list[i] : sim.chest;
      if (!c || c.taken) continue;
      if (Math.abs(p.x - c.x) < 0.75 && Math.abs(p.cy - c.y) < 1.15) {
        c.taken = true;
        if (c.kind === 'chest') {
          addScore(P.chest_value, 'chest', c.x, c.y);
          ev('chest', { i: p.i, x: c.x, y: c.y });
        } else {
          sim.combo = Math.min(P.combo_max, sim.combo + 1); sim.comboT = P.combo_window;
          if (sim.combo > sim.maxCombo) sim.maxCombo = sim.combo;
          sim.coinsGot++;
          addScore(P.coin_value * sim.combo, 'coin', c.x, c.y);
          ev('coin', { i: p.i, x: c.x, y: c.y, combo: sim.combo });
        }
      }
    }
  }

  // ---------- main step ----------
  function step(dt, inp) {
    sim.t += dt; sim.phaseT += dt;
    var playing = sim.phase === 'play';
    if (playing) sim.stageT += dt;
    if (sim.comboT > 0) { sim.comboT -= dt; if (sim.comboT <= 0) sim.combo = 0; }
    // links
    for (var pi = 0; pi < sim.pads.length; pi++) sim.pads[pi].pressed = false;
    for (var n = 0; n < 2; n++) { var pr = sim.pl[n].pressing; if (pr >= 0) sim.pads[pr].pressed = true; }
    for (var k = 0; k < sim.links.length; k++) {
      var L = sim.links[k];
      var was = L.open;
      if (L.a.pressed || L.b.pressed) L.holdT = P.pad_grace; else L.holdT = Math.max(0, L.holdT - dt);
      L.open = L.holdT > 0;
      L.openAmt += ((L.open ? 1 : 0) - L.openAmt) * Math.min(1, dt * 10);
      L.a.glow += ((L.a.pressed ? 1 : 0) - L.a.glow) * Math.min(1, dt * 14);
      L.b.glow += ((L.b.pressed ? 1 : 0) - L.b.glow) * Math.min(1, dt * 14);
      if (L.open && !was) ev('link_open', { k: k, kind: L.kind, x: L.gx });
      if (!L.open && was) ev('link_close', { k: k, kind: L.kind, x: L.gx });
    }
    for (var sx = 0; sx < sim.springs.length; sx++) sim.springs[sx].pulse = Math.max(0, sim.springs[sx].pulse - dt * 3);
    for (var lx = 0; lx < sim.lasers.length; lx++) sim.lasers[lx].flash = Math.max(0, sim.lasers[lx].flash - dt * 4);
    // players
    for (var i = 0; i < 2; i++) updatePlayer(sim.pl[i], inp[i], dt);
    if (playing) {
      for (var j = 0; j < 2; j++) if (!sim.pl[j].dead) collect(sim.pl[j]);
      // relay passes
      for (var q = 0; q < sim.links.length; q++) {
        var LK = sim.links[q];
        for (var m = 0; m < 2; m++) {
          var pm = sim.pl[m];
          if (!LK.passed[m] && !pm.dead && pm.x > LK.x1 + 0.05 && pm.cy > -2 && pm.cy < H + 2) {
            LK.passed[m] = true;
            if (LK.open) { addScore(P.relay_value / 4, 'cross', LK.gx, 4); ev('cross', { i: m, k: q, x: LK.gx }); }
          }
        }
        if (!LK.done && LK.passed[0] && LK.passed[1]) {
          LK.done = true; sim.relays++;
          addScore(P.relay_value, 'relay', LK.gx, 4);
          sim.combo = Math.min(P.combo_max, sim.combo + 2); sim.comboT = P.combo_window; if (sim.combo > sim.maxCombo) sim.maxCombo = sim.combo;
          ev('relay', { k: q, x: LK.gx });
        }
      }
      // exit
      if (sim.pl[0].inExit && sim.pl[1].inExit) sim.exitT += dt; else sim.exitT = 0;
      if (sim.exitT >= P.exit_hold) {
        var par = sim.st.par || 60;
        var tb = Math.max(0, Math.round((par - sim.stageT) * P.time_bonus_per_s));
        var lb = Math.max(0, sim.lives) * P.life_bonus;
        var gain = P.clear_value + tb + lb;
        sim.lastClear = { stage: sim.stageIdx, gain: gain, timeBonus: tb, lifeBonus: lb, time: sim.stageT };
        addScore(gain, 'clear', sim.exitX, 4);
        sim.phase = 'clear'; sim.phaseT = 0; sim.clears++;
        ev('stage_clear', { stage: sim.stageIdx, gain: gain, last: sim.stageIdx >= P.stages.length - 1 });
      }
    } else if (sim.phase === 'clear') {
      var lastStage = sim.stageIdx >= P.stages.length - 1;
      if (lastStage) { if (sim.phaseT > 2.4) { sim.phase = 'finale'; sim.phaseT = 0; ev('finale', { score: sim.score }); } }
      else if (sim.phaseT > 3.0) loadStage(sim.stageIdx + 1);
    } else if (sim.phase === 'retry') {
      if (sim.phaseT > 2.0) { sim.score = sim.stageScore0; sim.combo = 0; sim.retries++; loadStage(sim.stageIdx); ev('retry_go', {}); }
    }
  }
  sim.step = step;

  // ---------- AI partner: grid planner ----------
  var standCache = null, standStamp = -1;
  function standable(lane, ci) {
    var x = (ci + 0.5) * CELL;
    if (ci < 0 || ci >= NC) return false;
    if (!fullySolid(lane, x - 0.35, x + 0.35)) return false;
    var i;
    for (i = 0; i < sim.lasers.length; i++) { var l = sim.lasers[i]; if (l.lane === lane && Math.abs(l.x - x) < 1.1) return false; }
    for (i = 0; i < sim.springs.length; i++) { var s = sim.springs[i]; if (s.lane === lane && Math.abs(s.x - x) < 0.85) return false; }
    for (i = 0; i < sim.links.length; i++) { var L = sim.links[i]; if (L.kind === 'gate' && !L.open && Math.abs(L.gx - x) < 1.0) return false; }
    return true;
  }
  function coinNear(lane, x) {
    for (var i = 0; i < sim.coins.length; i++) { var c = sim.coins[i]; if (!c.taken && c.lane === lane && Math.abs(c.x - x) < 0.5) return true; }
    return false;
  }
  function blockedBetween(lane, xa, xb) {
    var lo = Math.min(xa, xb), hi = Math.max(xa, xb), i;
    for (i = 0; i < sim.lasers.length; i++) { var l = sim.lasers[i]; if (l.lane === lane && !l.low && l.x > lo - 0.3 && l.x < hi + 0.3) return true; }
    for (i = 0; i < sim.links.length; i++) { var L = sim.links[i]; if (L.kind === 'gate' && !L.open && L.gx > lo - 0.4 && L.gx < hi + 0.4) return true; }
    return false;
  }
  // returns { dist[], prev[], via[] } from start node
  function dijkstra(start) {
    var st = [new Array(NC), new Array(NC)];
    var ln, ci;
    for (ln = 0; ln < 2; ln++) for (ci = 0; ci < NC; ci++) st[ln][ci] = standable(ln, ci);
    var dist = new Array(NN), prev = new Array(NN), kind = new Array(NN), done = new Array(NN);
    for (var q = 0; q < NN; q++) { dist[q] = 1e9; prev[q] = -1; kind[q] = ''; done[q] = false; }
    dist[start] = 0;
    for (;;) {
      var u = -1, best = 1e9;
      for (var w = 0; w < NN; w++) if (!done[w] && dist[w] < best) { best = dist[w]; u = w; }
      if (u < 0) break;
      done[u] = true;
      var lane = u >= NC ? 1 : 0, c = u - lane * NC;
      var relax = function (v, cost, k) { if (dist[u] + cost < dist[v]) { dist[v] = dist[u] + cost; prev[v] = u; kind[v] = k; } };
      for (var d = -1; d <= 1; d += 2) {
        var c2 = c + d;
        if (c2 < 0 || c2 >= NC) continue;
        if (st[lane][c2]) {
          relax(lane * NC + c2, coinNear(lane, (c2 + 0.5) * CELL) ? 0.45 : 1.0, 'walk');
        } else {
          // spring hop edge
          var x2 = (c2 + 0.5) * CELL;
          for (var si = 0; si < sim.springs.length; si++) {
            var sp = sim.springs[si];
            if (sp.lane !== lane || Math.abs(sp.x - x2) >= 0.85) continue;
            if ((sp.x - (c + 0.5) * CELL) * d <= 0) continue;
            var tx = sp.x + d * P.spring_land, lc = Math.floor(tx / CELL), found = -1;
            for (var off = 0; off <= 3 && found < 0; off++) {
              if (st[lane][lc + off]) found = lc + off; else if (st[lane][lc - off]) found = lc - off;
            }
            if (found >= 0 && !blockedBetween(lane, sp.x, (found + 0.5) * CELL)) relax(lane * NC + found, 3.0, 'spring');
          }
        }
      }
      if (st[1 - lane][c]) relax((1 - lane) * NC + c, 5.0, 'flip');
    }
    return { dist: dist, prev: prev, kind: kind, st: st };
  }
  function nodeOf(p) {
    return laneOf(p.g) * NC + clamp(Math.floor(p.x / CELL), 0, NC - 1);
  }
  // goal: {x, tol, lane} -> best reachable goal node or -1
  function pickGoal(D, goal) {
    var bestN = -1, bestD = 1e9;
    for (var ln = 0; ln < 2; ln++) {
      if (goal.lane !== undefined && goal.lane !== null && goal.lane !== ln) continue;
      for (var ci = 0; ci < NC; ci++) {
        var x = (ci + 0.5) * CELL;
        if (Math.abs(x - goal.x) > goal.tol) continue;
        var n = ln * NC + ci;
        var cost = D.dist[n] + Math.abs(x - goal.x) * 0.3;
        if (cost < bestD) { bestD = cost; bestN = n; }
      }
    }
    return bestD < 1e8 ? bestN : -1;
  }
  function padGoal(pad) { return { x: pad.x, tol: 0.36, lane: pad.lane, pad: pad }; }

  // decide what the AI for player i wants right now
  function aiGoal(i) {
    var me = sim.pl[i], ot = sim.pl[1 - i], a = ai[i];
    for (var k = 0; k < sim.links.length; k++) {
      var L = sim.links[k];
      var pm = me.x > L.x1 + 0.05, po = ot.x > L.x1 + 0.05;
      if (pm && po) continue;
      var onA = me.pressing === L.a.idx, otherOnB = ot.pressing === L.b.idx;
      var inBand = me.x >= L.x0 && me.x <= L.x1 + 0.05;
      a.key = L.id;
      if (!pm && !po) {
        var shareA = onA && ot.pressing === L.a.idx && L.starter - 1 !== i;
        if (inBand || (L.open && (!onA || shareA))) { a.wait = 0; return { x: L.b.x, tol: 0.36, lane: L.b.lane, why: 'cross' }; }
        if (onA) return { x: L.a.x, tol: 0.36, lane: L.a.lane, why: 'hold_a', hold: true };
        if (L.starter - 1 === i || a.wait > 6.0) return Object.assign(padGoal(L.a), { why: 'to_a' });
        return { x: L.a.x - 1.8, tol: 0.4, lane: null, why: 'wait', waiting: true };
      }
      if (pm && !po) {
        return Object.assign(padGoal(L.b), { why: 'hold_b', hold: true });
      }
      // other is past, I am before
      if (onA) {
        if (otherOnB) return { x: L.x1 + 1.2, tol: 0.5, lane: null, why: 'release' };
        return { x: L.a.x, tol: 0.36, lane: L.a.lane, why: 'hold_a2', hold: true };
      }
      if (L.open || inBand) return { x: L.x1 + 1.2, tol: 0.5, lane: null, why: 'cross2' };
      return { x: L.a.x - 1.8, tol: 0.4, lane: null, why: 'wait2', waiting: true };
    }
    a.key = 'exit';
    return { x: sim.exitX + 0.9, tol: 0.8, lane: null, why: 'exit' };
  }

  function seek(dx, vx) {
    var ad = Math.abs(dx);
    if (ad < 0.04 && Math.abs(vx) < 0.6) return 0;
    var v = Math.min(P.speed, Math.sqrt(2 * 14 * Math.max(0, ad - 0.02)));
    var want = (dx > 0 ? 1 : -1) * v;
    return clamp((want - vx) / (P.accel * 0.06), -1, 1);
  }
  // returns {ax, flip}
  function aiStep(i, dt) {
    var me = sim.pl[i], a = ai[i];
    a.t -= dt;
    if (a.t > 0) return { ax: a.ax, flip: false };
    a.t = 0.04;
    if (me.dead || sim.phase !== 'play') { a.ax = 0; return { ax: 0, flip: false }; }
    if (!me.grounded) {
      a.ax = a.springDir !== 0 ? clamp((a.tx - me.x) * 1.5, -1, 1) : 0;
      return { ax: a.ax, flip: false };
    }
    a.springDir = 0;
    var goal = aiGoal(i);
    if (goal.waiting) a.wait += 0.04; else if (goal.why !== 'to_a') a.wait = Math.max(0, a.wait - 0.04);
    var lane = laneOf(me.g);
    var c0 = clamp(Math.floor(me.x / CELL), 0, NC - 1);
    // find nearest standable start cell on this lane
    var D0 = null, startN = -1;
    for (var off = 0; off <= 4 && startN < 0; off++) {
      var cands = off === 0 ? [c0] : [c0 + off, c0 - off];
      for (var q = 0; q < cands.length; q++) {
        var cc = cands[q];
        if (cc >= 0 && cc < NC && standable(lane, cc)) { startN = lane * NC + cc; break; }
      }
    }
    if (startN < 0) { a.ax = 0; return { ax: 0, flip: false }; }
    D0 = dijkstra(startN);
    var gn = pickGoal(D0, goal);
    if (gn < 0) { a.ax = 0; return { ax: 0, flip: false }; }
    var gx = ((gn % NC) + 0.5) * CELL;
    if (gn === startN) {
      // at goal cell: fine-tune on the exact target
      var fx = goal.hold ? goal.x : gx;
      var dx = fx - me.x;
      a.ax = seek(dx, me.vx);
      return { ax: a.ax, flip: false };
    }
    // walk the path back to first step
    var n = gn, nxt = gn;
    while (D0.prev[n] !== startN && D0.prev[n] >= 0) { n = D0.prev[n]; }
    nxt = n;
    var k = D0.kind[nxt];
    var nx = ((nxt % NC) + 0.5) * CELL, sxc = ((startN % NC) + 0.5) * CELL;
    if (k === 'walk') {
      a.ax = clamp((nx - me.x) * 8, -1, 1);
      if (Math.abs(nx - me.x) < 0.05) a.ax = nx > me.x ? 0.3 : -0.3;
    } else if (k === 'flip') {
      var ddx = sxc - me.x;
      if (Math.abs(ddx) < 0.12 && Math.abs(me.vx) < 0.9) { a.ax = 0; return { ax: 0, flip: true }; }
      a.ax = seek(ddx, me.vx);
    } else if (k === 'spring') {
      var dir = nx > sxc ? 1 : -1;
      a.springDir = dir; a.tx = nx; a.ax = dir;
    }
    return { ax: a.ax, flip: false };
  }
  sim.aiStep = aiStep;

  // ---------- status line for the HUD ----------
  function statusText() {
    if (sim.phase === 'clear') return sim.stageIdx >= P.stages.length - 1 ? 'BARN SAVED!' : 'STAGE CLEAR!';
    if (sim.phase === 'finale') return 'ALL STAGES CLEARED!';
    if (sim.phase === 'retry') return 'Lives out - retry stage';
    for (var k = 0; k < sim.links.length; k++) {
      var L = sim.links[k];
      var p0 = sim.pl[0].x > L.x1 + 0.05, p1 = sim.pl[1].x > L.x1 + 0.05;
      if (p0 && p1) continue;
      if (L.open && (!p0 || !p1)) return L.kind === 'gate' ? 'Gate open - cross now!' : 'Bridge out - cross now!';
      if (p0 || p1) return 'Hold the far pad for your partner';
      return 'Stand on a glowing pad';
    }
    return sim.st.tip || '';
  }
  sim.statusText = statusText;
  sim.reachable = function () { return true; };
  loadStage(0);
  return sim;
}
// ===== SIM_CORE_END =====


// ---------- DOM refs + throttled HUD ----------
const $ = function (id) { return document.getElementById(id); };
const hud = { tl: $('hud-tl'), score: $('score-box'), sub: $('sub-box'), hint: $('hint-box') };
const hudCache = { tl: '', score: '', sub: '', hint: '' };
function setHud(k, html) { if (hudCache[k] !== html && hud[k]) { hudCache[k] = html; hud[k].innerHTML = html; } }

// ---------- audio ----------
let actx = null, master = null;
function unlockAudio() {
  try {
    if (!actx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      actx = new AC(); master = actx.createGain(); master.gain.value = 0.32; master.connect(actx.destination);
    }
    if (actx.state === 'suspended') { const r = actx.resume(); if (r && r.catch) r.catch(function () {}); }
  } catch (e) { actx = null; }
}
function tone(f0, f1, dur, type, vol, delay) {
  if (!actx) return;
  try {
    const t0 = actx.currentTime + (delay || 0);
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t0);
    o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || 0.3, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.03);
  } catch (e) { /* ignore */ }
}
function noise(dur, vol, hp, delay) {
  if (!actx) return;
  try {
    const t0 = actx.currentTime + (delay || 0);
    const n = Math.floor(actx.sampleRate * dur), buf = actx.createBuffer(1, n, actx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = actx.createBufferSource(); s.buffer = buf;
    const f = actx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp || 500;
    const g = actx.createGain(); g.gain.value = vol || 0.2;
    s.connect(f); f.connect(g); g.connect(master); s.start(t0);
  } catch (e) { /* ignore */ }
}
const SFX = {
  flip: function (pi) { const b = pi === 0 ? 1 : 1.18; tone(260 * b, 980 * b, 0.22, 'triangle', 0.26); noise(0.12, 0.08, 2500); },
  land: function () { tone(130, 60, 0.12, 'sine', 0.3); },
  coin: function (c) { const b = 700 * Math.pow(1.0595, Math.min(12, c * 1.5)); tone(b, b * 1.5, 0.09, 'square', 0.14); tone(b * 1.5, b * 2, 0.12, 'square', 0.12, 0.07); },
  chest: function () { [523, 659, 784, 1046, 1318].forEach(function (f, i) { tone(f, f * 1.01, 0.16, 'triangle', 0.22, i * 0.07); }); },
  spring: function () { tone(180, 760, 0.28, 'square', 0.2); tone(760, 300, 0.2, 'sine', 0.16, 0.12); },
  pad_on: function () { tone(420, 640, 0.07, 'square', 0.14); },
  pad_off: function () { tone(520, 300, 0.07, 'square', 0.1); },
  open: function () { tone(220, 880, 0.35, 'sawtooth', 0.1); tone(440, 1320, 0.3, 'sine', 0.14, 0.05); },
  close: function () { tone(500, 90, 0.25, 'sawtooth', 0.14); },
  zap: function () { noise(0.28, 0.3, 300); tone(900, 80, 0.3, 'sawtooth', 0.2); },
  fall: function () { tone(700, 90, 0.5, 'sine', 0.2); },
  bump: function () { tone(150, 80, 0.1, 'square', 0.18); },
  respawn: function () { tone(300, 900, 0.2, 'sine', 0.18); tone(600, 1500, 0.15, 'triangle', 0.1, 0.1); },
  relay: function () { [659, 784, 988, 1318].forEach(function (f, i) { tone(f, f, 0.18, 'triangle', 0.22, i * 0.08); }); },
  clear: function () { [523, 659, 784, 1046, 784, 1046, 1318].forEach(function (f, i) { tone(f, f * 1.005, 0.2, 'square', 0.16, i * 0.09); }); },
  finale: function () { for (let i = 0; i < 10; i++) tone(392 * Math.pow(1.122, i), 392 * Math.pow(1.122, i + 1), 0.16, 'triangle', 0.2, i * 0.08); },
};
function sfx(name, a) { try { if (SFX[name]) SFX[name](a); } catch (e) { /* ignore */ } }
const barkLast = {}; let barkAny = -9;
function bark(clip) {
  try {
    const now = performance.now() / 1000;
    if (now - (barkLast[clip] || -99) < 3.0 || now - barkAny < 1.4) return;
    barkLast[clip] = now; barkAny = now;
    const a = new Audio('./voices/opus/' + clip + '.ogg');
    a.volume = 0.9; a.onerror = function () {};
    const p = a.play(); if (p && p.catch) p.catch(function () {});
  } catch (e) { /* ignore */ }
}

// ---------- renderer / scene ----------
const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.setSize(1280, 720, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(new THREE.Color(THEME.sky).multiplyScalar(0.55).getHex(), 38, 90);
const camera = new THREE.PerspectiveCamera(36, 1280 / 720, 0.1, 200);
const CAM_BASE = new THREE.Vector3(P.corridor_w * 0.5, 4.5, 27.5), CAM_LOOK = new THREE.Vector3(P.corridor_w * 0.5, 3.9, 0);
camera.position.copy(CAM_BASE); camera.lookAt(CAM_LOOK);

function rng(seed) { let s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function canvasTex(w, h, draw, rx, ry) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (rx) t.repeat.set(rx, ry || 1);
  t.anisotropy = 4; return t;
}
function woodTex(base, shade, boards, seed, rx, ry) {
  return canvasTex(256, 256, function (g, w, h) {
    const r = rng(seed); g.fillStyle = base; g.fillRect(0, 0, w, h);
    const bw = w / boards;
    for (let i = 0; i < boards; i++) {
      const v = (r() - 0.5) * 36;
      g.fillStyle = 'rgba(' + (v > 0 ? '255,230,190,' : '20,8,0,') + Math.abs(v) / 120 + ')'; g.fillRect(i * bw, 0, bw, h);
      g.fillStyle = shade; g.fillRect(i * bw, 0, 3, h);
      for (let k = 0; k < 9; k++) { g.strokeStyle = 'rgba(40,18,6,' + (0.1 + r() * 0.16) + ')'; g.lineWidth = 1 + r() * 1.4; g.beginPath(); const x = i * bw + 6 + r() * (bw - 12); g.moveTo(x, 0); g.bezierCurveTo(x + 5, h * 0.3, x - 5, h * 0.6, x + 2, h); g.stroke(); }
      g.fillStyle = 'rgba(30,14,4,0.55)'; g.beginPath(); g.arc(i * bw + bw * 0.5, 14, 2.2, 0, 6.3); g.arc(i * bw + bw * 0.5, h - 14, 2.2, 0, 6.3); g.fill();
    }
  }, rx, ry);
}
function gradTex(stops, w, h, vertical) {
  return canvasTex(w, h, function (g, ww, hh) { const gr = vertical ? g.createLinearGradient(0, 0, 0, hh) : g.createLinearGradient(0, 0, ww, 0); stops.forEach(function (s) { gr.addColorStop(s[0], s[1]); }); g.fillStyle = gr; g.fillRect(0, 0, ww, hh); });
}
scene.background = gradTex([[0, '#2a1608'], [0.5, '#4a2a12'], [1, '#1a0d05']], 8, 256, true);

// lights
const hemi = new THREE.HemisphereLight(0xfff0cf, 0x4a2b18, 1.15); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffd9a0, 2.4);
sun.position.set(6, 22, 15); sun.target.position.set(P.corridor_w * 0.5, 3, 0);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
const sc = sun.shadow.camera; sc.left = -20; sc.right = 20; sc.top = 14; sc.bottom = -14; sc.near = 1; sc.far = 70; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
scene.add(sun); scene.add(sun.target);
const fill = new THREE.PointLight(0xffb060, 36, 40, 1.6); fill.position.set(P.corridor_w * 0.5, 4, 9); scene.add(fill);

// ---------- static barn backdrop ----------
const W = P.corridor_w, H = P.corridor_h, CX = W * 0.5;
const backTex = woodTex('#7b3b1c', 'rgba(25,10,2,0.6)', 8, 11, 22, 7);
const back = new THREE.Mesh(new THREE.PlaneGeometry(70, 30), new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.95, color: 0xb0a090 }));
back.position.set(CX, 4, -4); back.receiveShadow = true; scene.add(back);
const sideMat = new THREE.MeshStandardMaterial({ color: 0x3b1f0e, roughness: 0.9 });
const beamMat = new THREE.MeshStandardMaterial({ color: 0x5a3216, roughness: 0.85, map: woodTex('#6b3a1a', 'rgba(20,8,0,0.6)', 3, 5, 6, 1) });
const decor = new THREE.Group(); scene.add(decor);
(function buildDecor() {
  for (let i = 0; i < 6; i++) { // vertical posts behind corridor
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.7, 22, 0.7), beamMat); post.position.set(-2 + i * 6.2, 4, -3.4); post.castShadow = true; post.receiveShadow = true; decor.add(post);
  }
  for (let j = 0; j < 2; j++) { const b = new THREE.Mesh(new THREE.BoxGeometry(44, 0.7, 0.8), beamMat); b.position.set(CX, 10.7 + j * 1.8, -3.2); b.castShadow = true; decor.add(b); }
  for (let i = 0; i < 5; i++) { // rafters (diagonals)
    const d = new THREE.Mesh(new THREE.BoxGeometry(0.4, 6.4, 0.5), beamMat); d.position.set(1 + i * 6.2, 12.2, -3.0); d.rotation.z = (i % 2 ? 1 : -1) * 0.7; decor.add(d);
  }
  // windows with bright warm light
  const winMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(THEME.sky).multiplyScalar(1.5) });
  for (let i = 0; i < 3; i++) {
    const wf = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.6, 0.3), beamMat); wf.position.set(4 + i * 9, 12.4, -3.8); decor.add(wf);
    const wl = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 3.0), winMat); wl.position.set(4 + i * 9, 12.4, -3.6); decor.add(wl);
  }
  // hay bales below the floor slab
  const hay = new THREE.MeshStandardMaterial({ map: canvasTex(64, 64, function (g, w, h) { g.fillStyle = '#d9a73a'; g.fillRect(0, 0, w, h); const r = rng(5); for (let i = 0; i < 60; i++) { g.strokeStyle = r() > 0.5 ? '#f3cf6a' : '#a97a1f'; g.beginPath(); g.moveTo(r() * w, r() * h); g.lineTo(r() * w, r() * h); g.stroke(); } g.fillStyle = '#6b4a14'; g.fillRect(0, h * 0.3, w, 3); g.fillRect(0, h * 0.7, w, 3); }), roughness: 1 });
  const r2 = rng(77);
  for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(2.2 + r2() * 0.8, 1.4, 1.6), hay); b.position.set(1.5 + i * 3.1 + r2(), -2.6 - (i % 2) * 0.1, -1.2 - r2() * 1.2); b.rotation.y = (r2() - 0.5) * 0.3; b.castShadow = true; b.receiveShadow = true; decor.add(b); }
})();
// hanging lanterns (swaying)
const lanterns = [];
(function () {
  const lm = new THREE.MeshStandardMaterial({ color: 0xffc766, emissive: 0xffa030, emissiveIntensity: 1.6 });
  for (let i = 0; i < 4; i++) {
    const gp = new THREE.Group(); gp.position.set(3 + i * 7.2, 10.3, -2.2);
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.6, 6), new THREE.MeshBasicMaterial({ color: 0x2a1a0c })); rope.position.y = -0.8; gp.add(rope);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), lm); lamp.position.y = -1.8; lamp.scale.y = 1.25; gp.add(lamp);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.26, 10), new THREE.MeshStandardMaterial({ color: 0x2b2b2b })); cap.position.y = -1.42; gp.add(cap);
    scene.add(gp); lanterns.push(gp);
  }
})();
// light shafts + dust motes
const shafts = [];
(function () {
  const st = gradTex([[0, 'rgba(255,230,160,0.55)'], [1, 'rgba(255,230,160,0)']], 4, 128, true);
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 15), new THREE.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.35 }));
    m.position.set(5 + i * 8.5, 5.4, -2.5); m.rotation.z = -0.32; scene.add(m); shafts.push(m);
  }
})();
const MOTES = 140, moteGeo = new THREE.BufferGeometry(), motePos = new Float32Array(MOTES * 3), moteVel = [];
{ const r = rng(9); for (let i = 0; i < MOTES; i++) { motePos[i * 3] = r() * W; motePos[i * 3 + 1] = -1 + r() * 11; motePos[i * 3 + 2] = -1.5 + r() * 4; moteVel.push([(r() - 0.5) * 0.25, 0.05 + r() * 0.2, r()]); } }
moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
const motes = new THREE.Points(moteGeo, new THREE.PointsMaterial({ color: 0xffeab0, size: 0.09, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(motes);

// ---------- GLB asset slots ----------
const ASSET_IDS = ["anim_hero_adventurer","anim_hero_racer","anim_plat_spring_bounce","plat_star_coin","plat_goal_flagpole","party_balloon_arch","anim_party_treasure_chest"];
const assets = {}; const slots = [];
const loader = new GLTFLoader();
function pickClip(clips, names) {
  for (let n = 0; n < names.length; n++) for (let i = 0; i < clips.length; i++) if (clips[i].name.toLowerCase().indexOf(names[n]) >= 0) return clips[i];
  return null;
}
function makeSlot(id, targetH, fallback, opt) {
  const root = new THREE.Group(); root.add(fallback);
  const s = { id: id, root: root, fallback: fallback, targetH: targetH, opt: opt || {}, model: null, mixer: null, act: {}, cur: '', filled: false };
  slots.push(s); if (assets[id]) fillSlot(s); return s;
}
function fillSlot(s) {
  const a = assets[s.id]; if (!a || s.filled) return; s.filled = true;
  try {
    const model = SkeletonUtils.clone(a.scene);
    if (s.opt.rotZ) { model.rotation.z = s.opt.rotZ; }
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model), size = new THREE.Vector3(), ctr = new THREE.Vector3();
    box.getSize(size); box.getCenter(ctr);
    const ref = s.opt.byWidth ? Math.max(size.x, 0.01) : Math.max(size.y, 0.01);
    const sc2 = s.targetH / ref;
    model.scale.setScalar(sc2);
    model.position.set(-ctr.x * sc2, -box.min.y * sc2, -ctr.z * sc2);
    model.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const holder = new THREE.Group(); holder.add(model);
    if (s.opt.yaw) holder.rotation.y = s.opt.yaw;
    s.root.remove(s.fallback); s.root.add(holder); s.model = holder;
    const clips = a.animations || [];
    if (clips.length) {
      s.mixer = new THREE.AnimationMixer(model);
      const defs = { idle: ['idle'], walk: ['walk'], run: ['run', 'walk'], jump: ['jump'], activate: ['activate', 'wave'] };
      Object.keys(defs).forEach(function (k) { const c = pickClip(clips, defs[k]); if (c) { const ac = s.mixer.clipAction(c); if (k === 'activate') { ac.setLoop(THREE.LoopOnce, 1); ac.clampWhenFinished = true; } s.act[k] = ac; } });
      play(s, 'idle', 0);
    }
  } catch (e) { s.filled = false; }
}
function play(s, name, fade) {
  if (!s.mixer || !s.act[name] || s.cur === name) return;
  const n = s.act[name], o = s.act[s.cur];
  n.reset().play(); if (o) { n.crossFadeFrom(o, fade === undefined ? 0.18 : fade, false); }
  s.cur = name;
}
function playOnce(s, name) {
  if (!s.mixer || !s.act[name]) return;
  const a = s.act[name]; a.reset().play();
}
ASSET_IDS.forEach(function (id) {
  loader.loadAsync('./assets/' + id + '.glb').then(function (g) {
    assets[id] = g;
    for (let i = 0; i < slots.length; i++) if (slots[i].id === id) fillSlot(slots[i]);
  }).catch(function () { /* missing asset: procedural fallback stays */ });
});

// ---------- characters ----------
const PCOL = [0x38bdf8, 0xfb923c];
function critter(col) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: col, roughness: 0.55 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.55, 6, 12), m); body.position.y = 0.62; body.castShadow = true; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), m); head.position.y = 1.2; head.castShadow = true; g.add(head);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.3, 10), new THREE.MeshStandardMaterial({ color: 0xfacc15 })); cap.position.y = 1.58; g.add(cap);
  const wm = new THREE.MeshBasicMaterial({ color: 0xffffff }), bm = new THREE.MeshBasicMaterial({ color: 0x111111 });
  for (let s = -1; s <= 1; s += 2) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), wm); e.position.set(s * 0.13, 1.24, 0.28); g.add(e); const pp = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), bm); pp.position.set(s * 0.13, 1.24, 0.35); g.add(pp); }
  return g;
}
function tagSprite(text, color) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 48;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false }));
  sp.scale.set(1.5, 0.56, 1); sp.renderOrder = 20;
  sp.userData = { c: c, t: t, text: '', color: color };
  setTag(sp, text); return sp;
}
function setTag(sp, text) {
  if (sp.userData.text === text) return; sp.userData.text = text;
  const c = sp.userData.c, g = c.getContext('2d'); g.clearRect(0, 0, 128, 48);
  g.fillStyle = 'rgba(15,23,42,0.82)'; g.beginPath(); g.roundRect(4, 6, 120, 36, 14); g.fill();
  g.lineWidth = 3; g.strokeStyle = sp.userData.color; g.stroke();
  g.fillStyle = '#ffffff'; g.font = 'bold 22px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 64, 25);
  sp.userData.t.needsUpdate = true;
}
const heroes = [];
['anim_hero_adventurer', 'anim_hero_racer'].forEach(function (id, i) {
  const outer = new THREE.Group(), inner = new THREE.Group();
  outer.add(inner);
  const slot = makeSlot(id, 1.9, critter(PCOL[i]), {});
  inner.add(slot.root);
  scene.add(outer);
  const tag = tagSprite(i === 0 ? 'P1' : 'P2', i === 0 ? '#38bdf8' : '#fb923c'); scene.add(tag);
  heroes.push({ outer: outer, inner: inner, slot: slot, tag: tag, rotX: i === 1 ? Math.PI : 0, yaw: Math.PI / 2, sx: 1, sy: 1, dustT: 0, vis: 1, lastG: i === 1 ? -1 : 1 });
});

// ---------- level (rebuilt per stage) ----------
let lvl = null;
const LINK_COL = [0x22d3ee, 0xf472b6, 0xa3e635];
const floorTex = woodTex('#a56a34', 'rgba(25,10,2,0.65)', 5, 21, 1, 1);
const addMat = function (c, o) { return new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending }); };
function disposeGroup(g) { g.traverse(function (o) { if (o.geometry) o.geometry.dispose(); }); }
function surf(lane, g) { g.position.y = lane === 1 ? H : 0; if (lane === 1) g.rotation.x = Math.PI; return g; }
function gaps(segs) {
  const out = []; let cur = 0;
  segs.slice().sort(function (a, b) { return a[0] - b[0]; }).forEach(function (s) { if (s[0] > cur + 0.01) out.push([cur, s[0]]); cur = Math.max(cur, s[1]); });
  if (cur < W - 0.01) out.push([cur, W]);
  return out;
}
function buildLevel() {
  if (lvl) { scene.remove(lvl.group); disposeGroup(lvl.group); for (let i = slots.length - 1; i >= 0; i--) if (slots[i].level) slots.splice(i, 1); }
  const group = new THREE.Group(); scene.add(group);
  lvl = { group: group, gates: [], bridges: [], lasers: [], pads: [], springs: [], coins: [], chest: null, exits: [], lines: [], voidFx: [] };
  const mk = function (geo, mat, x, y, z) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; group.add(m); return m; };
  // slabs
  for (let lane = 0; lane < 2; lane++) {
    sim.segs[lane].forEach(function (s, idx) {
      const w = s[1] - s[0], tex = floorTex.clone(); tex.needsUpdate = true; tex.repeat.set(Math.max(1, w / 3), 1);
      const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, color: lane === 0 ? 0xffffff : 0xd8c0a8 });
      const y = lane === 0 ? -0.6 : H + 0.6;
      mk(new THREE.BoxGeometry(w, 1.2, 3.2), mat, (s[0] + s[1]) * 0.5, y, 0);
      mk(new THREE.BoxGeometry(w, 0.14, 0.5), new THREE.MeshStandardMaterial({ color: new THREE.Color(THEME.accent).multiplyScalar(0.8), roughness: 0.6 }), (s[0] + s[1]) * 0.5, lane === 0 ? 0.0 : H, 1.45);
    });
    gaps(sim.segs[lane]).forEach(function (gp) {
      const w = gp[1] - gp[0], y = lane === 0 ? -0.6 : H + 0.6;
      mk(new THREE.BoxGeometry(w, 1.2, 0.3), new THREE.MeshBasicMaterial({ color: 0x0a0503 }), (gp[0] + gp[1]) * 0.5, y, -1.5);
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.9), new THREE.MeshBasicMaterial({ map: gradTex([[0, 'rgba(255,90,40,0.0)'], [1, 'rgba(255,90,40,0.7)']], 4, 64, true), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      glow.position.set((gp[0] + gp[1]) * 0.5, lane === 0 ? -0.55 : H + 0.55, -1.3); if (lane === 1) glow.rotation.z = Math.PI; group.add(glow);
      [gp[0], gp[1]].forEach(function (ex) { mk(new THREE.BoxGeometry(0.1, 1.2, 3.22), new THREE.MeshStandardMaterial({ color: 0xfacc15 }), ex + (ex === gp[0] ? 0.05 : -0.05), y, 0); });
    });
  }
  // exit
  const ex0 = sim.exitX;
  for (let lane = 0; lane < 2; lane++) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(W - ex0, 0.3), new THREE.MeshBasicMaterial({ map: canvasTex(128, 16, function (g, w, h) { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#111111'; g.fillRect(i * 8, 0, 8, h); } }, (W - ex0) * 1.2, 1), transparent: true, opacity: 0.95 }));
    strip.position.set((ex0 + W) * 0.5, lane === 0 ? 0.02 : H - 0.02, 1.2); strip.rotation.x = lane === 0 ? -Math.PI / 2 : Math.PI / 2; group.add(strip);
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(W - ex0, 5), new THREE.MeshBasicMaterial({ map: gradTex([[0, 'rgba(120,255,160,0.0)'], [1, 'rgba(120,255,160,0.5)']], 4, 64, true), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    beam.position.set((ex0 + W) * 0.5, lane === 0 ? 2.5 : H - 2.5, -0.2); if (lane === 0) beam.rotation.z = Math.PI; group.add(beam);
    const fp = new THREE.Group(); fp.position.set(W - 1.7, 0, lane === 0 ? -0.4 : 0.4);
    const pole = new THREE.Group();
    const fb = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.0, 8), new THREE.MeshStandardMaterial({ color: 0xf1f5f9 })); fb.position.y = 1.5; pole.add(fb);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.7), new THREE.MeshStandardMaterial({ color: 0xfacc15, side: THREE.DoubleSide })); flag.position.set(0.55, 2.6, 0); pole.add(flag);
    fp.add(pole); lvl.exits.push({ flag: flag });
    const fs = makeSlot('plat_goal_flagpole', 3.4, fp, { rotZ: Math.PI / 2 }); fs.level = true;
    surf(lane, fs.root); fs.root.position.x = W - 1.7; fs.root.position.z = lane === 0 ? -0.4 : 0.4; group.add(fs.root);
  }
  const arch = makeSlot('party_balloon_arch', 4.8, new THREE.Group(), { rotZ: -Math.PI / 2 }); arch.level = true; arch.root.position.set(W - 2.3, 0, -2.3); group.add(arch.root);
  // lasers
  sim.lasers.forEach(function (l) {
    const g = new THREE.Group(); g.position.x = l.x;
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.7), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5, roughness: 0.4 })); base.position.y = 0.21; base.castShadow = true; g.add(base);
    const col = l.low ? 0xfbbf24 : 0xff3b5c;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, l.h, 8), new THREE.MeshBasicMaterial({ color: col })); beam.position.y = l.h * 0.5; g.add(beam);
    const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, l.h, 10, 1, true), addMat(col, 0.28)); glow.position.y = l.h * 0.5; g.add(glow);
    const node = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.6 })); node.position.y = l.h; g.add(node);
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, l.h, 6), new THREE.MeshStandardMaterial({ color: 0x1e293b })); stand.position.set(0, l.h * 0.5, -0.25); g.add(stand);
    surf(l.lane, g); group.add(g); lvl.lasers.push({ g: g, beam: beam, glow: glow, node: node, l: l });
  });
  // gates + bridges + pads
  sim.links.forEach(function (L, k) {
    const col = LINK_COL[k % LINK_COL.length];
    if (L.kind === 'gate') {
      const g = new THREE.Group(); g.position.x = L.gx;
      [0, 1].forEach(function (lane) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.55, 0.9), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.5, roughness: 0.4 })); post.position.y = lane === 0 ? 0.28 : H - 0.28; post.castShadow = true; g.add(post);
      });
      const fieldH = H - 1.1;
      const field = new THREE.Mesh(new THREE.BoxGeometry(0.16, fieldH, 1.1), addMat(0xff3355, 0.55)); field.position.y = H * 0.5; g.add(field);
      const core = new THREE.Mesh(new THREE.BoxGeometry(0.05, fieldH, 0.9), new THREE.MeshBasicMaterial({ color: 0xffffff })); core.position.y = H * 0.5; g.add(core);
      group.add(g); lvl.gates.push({ g: g, field: field, core: core, L: L, col: col, fieldH: fieldH });
    } else {
      const w = L.x1 - L.x0;
      const m = new THREE.Mesh(new THREE.BoxGeometry(1, 0.22, 2.0), new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: col, emissiveIntensity: 0.9, roughness: 0.4, map: woodTex('#e9b84a', 'rgba(60,30,0,0.6)', 6, 3, Math.max(1, w), 1) }));
      m.position.set(L.x0, L.lane === 0 ? -0.11 : H + 0.11, 0); m.castShadow = true; m.receiveShadow = true; group.add(m);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(1, 0.06, 0.06), addMat(col, 0.9)); rail.position.set(L.x0, L.lane === 0 ? 0.06 : H - 0.06, 1.0); group.add(rail);
      lvl.bridges.push({ m: m, rail: rail, L: L, w: w });
    }
    [L.a, L.b].forEach(function (pd) {
      const g = new THREE.Group(); g.position.x = pd.x;
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.16, 1.7), new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.5 })); base.position.y = 0.08; base.receiveShadow = true; g.add(base);
      const plate = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.16, 1.4), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.4, roughness: 0.3 })); plate.position.y = 0.2; plate.castShadow = true; g.add(plate);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 6, 24), addMat(col, 0.8)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.32; g.add(ring);
      const col2 = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 3.2, 20, 1, true), new THREE.MeshBasicMaterial({ map: gradTex([[0, 'rgba(255,255,255,0.0)'], [1, 'rgba(255,255,255,0.9)']], 4, 64, true), color: col, transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); col2.position.y = 1.7; col2.rotation.y = 0; g.add(col2);
      surf(pd.lane, g); group.add(g); lvl.pads.push({ g: g, plate: plate, ring: ring, beam: col2, pd: pd, col: col });
    });
    // dashed link line A -> gate -> B
    const ptA = new THREE.Vector3(L.a.x, L.a.lane === 0 ? 0.9 : H - 0.9, -0.9), ptB = new THREE.Vector3(L.b.x, L.b.lane === 0 ? 0.9 : H - 0.9, -0.9), ptM = new THREE.Vector3(L.gx, H * 0.5 + (k % 2 ? 1.2 : -1.2), -0.9);
    const curve = new THREE.QuadraticBezierCurve3(ptA, ptM.clone().multiplyScalar(2).sub(ptA.clone().add(ptB).multiplyScalar(0.5)), ptB);
    const lg = new THREE.BufferGeometry().setFromPoints(curve.getPoints(40));
    const line = new THREE.Line(lg, new THREE.LineDashedMaterial({ color: col, dashSize: 0.28, gapSize: 0.22, transparent: true, opacity: 0.6 }));
    line.computeLineDistances(); group.add(line); lvl.lines.push(line);
  });
  // springs
  sim.springs.forEach(function (s) {
    const g = new THREE.Group();
    const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 0.45, 12), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 })); coil.position.y = 0.3; coil.castShadow = true; g.add(coil);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.12, 16), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 })); disc.position.y = 0.6; g.add(disc);
    const sl = makeSlot('anim_plat_spring_bounce', 1.25, g, { byWidth: true }); sl.level = true;
    surf(s.lane, sl.root); sl.root.position.x = s.x; group.add(sl.root); lvl.springs.push({ slot: sl, s: s });
  });
  // coins + chest
  const addPick = function (c, isChest) {
    const g = new THREE.Group();
    if (isChest) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.7, 0.7), new THREE.MeshStandardMaterial({ color: 0x92400e })); b.position.y = 0.35; g.add(b);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.3, 0.76), new THREE.MeshStandardMaterial({ color: 0xfacc15 })); lid.position.y = 0.8; g.add(lid);
    } else {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.09, 18), new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 0.7, metalness: 0.6, roughness: 0.3 })); m.rotation.x = Math.PI / 2; m.castShadow = true; g.add(m);
    }
    const sl = makeSlot(isChest ? 'anim_party_treasure_chest' : 'plat_star_coin', isChest ? 1.0 : 0.8, g, {}); sl.level = true;
    const yy = isChest && c.lane >= 0 ? (c.lane === 0 ? 0.0 : H) : c.y;
    sl.root.position.set(c.x, isChest && c.lane >= 0 ? yy : c.y, 0);
    if (isChest && c.lane === 1) { sl.root.rotation.x = Math.PI; }
    group.add(sl.root);
    return { slot: sl, c: c, base: sl.root.position.y, chest: isChest };
  };
  sim.coins.forEach(function (c) { lvl.coins.push(addPick(c, false)); });
  if (sim.chest) lvl.chest = addPick(sim.chest, true);
  // spawn markers
  for (let i = 0; i < 2; i++) {
    const sp = sim.st.spawn[i], ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.7, 24), new THREE.MeshBasicMaterial({ color: PCOL[i], transparent: true, opacity: 0.6, side: THREE.DoubleSide }));
    ring.position.set(sp[0], sp[1] === 1 ? 0.03 : H - 0.03, 0); ring.rotation.x = Math.PI / 2; group.add(ring);
  }
}

// ---------- particles + confetti + popups ----------
const NP = 700, pPos = new Float32Array(NP * 3), pCol = new Float32Array(NP * 3);
const pool = []; for (let i = 0; i < NP; i++) pool.push({ x: 0, y: -50, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 1, r: 1, g: 1, b: 1, grav: 0 });
const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
const pPoints = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 0.22, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
pPoints.frustumCulled = false; scene.add(pPoints);
let pHead = 0;
const tmpC = new THREE.Color();
function burst(x, y, z, n, color, speed, grav, life) {
  tmpC.set(color);
  for (let i = 0; i < n; i++) {
    const p = pool[pHead]; pHead = (pHead + 1) % NP;
    const a = Math.random() * 6.283, e = (Math.random() - 0.3) * 2, s = speed * (0.35 + Math.random() * 0.8);
    p.x = x; p.y = y; p.z = z; p.vx = Math.cos(a) * s; p.vy = Math.sin(e) * s * 0.9 + speed * 0.15; p.vz = Math.sin(a) * s * 0.4;
    p.max = p.life = (life || 0.6) * (0.6 + Math.random() * 0.6); p.grav = grav === undefined ? 6 : grav; p.r = tmpC.r; p.g = tmpC.g; p.b = tmpC.b;
  }
}
function updateParticles(dt) {
  for (let i = 0; i < NP; i++) {
    const p = pool[i];
    if (p.life > 0) {
      p.life -= dt; p.vy -= p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      const f = Math.max(0, p.life / p.max);
      pPos[i * 3] = p.x; pPos[i * 3 + 1] = p.y; pPos[i * 3 + 2] = p.z; pCol[i * 3] = p.r * f; pCol[i * 3 + 1] = p.g * f; pCol[i * 3 + 2] = p.b * f;
    } else { pPos[i * 3 + 1] = -60; }
  }
  pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true;
}
const NCF = 220, conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.22, 0.34), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), NCF);
conf.frustumCulled = false; conf.count = 0; scene.add(conf);
const cfd = []; for (let i = 0; i < NCF; i++) cfd.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vr: 0, rx: 0, rz: 0, life: 0 });
const cfM = new THREE.Matrix4(), cfE = new THREE.Euler(), cfQ = new THREE.Quaternion(), cfS = new THREE.Vector3(1, 1, 1), cfP = new THREE.Vector3(), cfCol = new THREE.Color();
const CF_COLS = [0xfacc15, 0xf472b6, 0x22d3ee, 0xa3e635, 0xfb923c, 0xffffff, 0xa78bfa];
let cfActive = 0;
function confetti(n, x, y) {
  conf.count = NCF;
  for (let k = 0; k < n; k++) {
    const i = cfActive % NCF; cfActive++;
    const c = cfd[i]; c.x = x + (Math.random() - 0.5) * 3; c.y = y + Math.random() * 1.5; c.z = (Math.random() - 0.5) * 2;
    c.vx = (Math.random() - 0.5) * 9; c.vy = 5 + Math.random() * 9; c.vr = (Math.random() - 0.5) * 12; c.rx = Math.random() * 6; c.rz = Math.random() * 6; c.life = 2.6 + Math.random() * 1.6;
    cfCol.set(CF_COLS[(Math.random() * CF_COLS.length) | 0]); conf.setColorAt(i, cfCol);
  }
  if (conf.instanceColor) conf.instanceColor.needsUpdate = true;
}
function updateConfetti(dt) {
  if (conf.count === 0) return;
  let alive = 0;
  for (let i = 0; i < NCF; i++) {
    const c = cfd[i];
    if (c.life > 0) { alive++; c.life -= dt; c.vy -= 9 * dt; c.vx *= 0.995; c.x += c.vx * dt; c.y += c.vy * dt; c.rx += c.vr * dt; c.rz += c.vr * 0.6 * dt; }
    if (c.life > 0) { cfE.set(c.rx, 0, c.rz); cfQ.setFromEuler(cfE); cfP.set(c.x, c.y, c.z); cfM.compose(cfP, cfQ, cfS); } else { cfM.makeScale(0, 0, 0); }
    conf.setMatrixAt(i, cfM);
  }
  conf.instanceMatrix.needsUpdate = true;
  if (alive === 0) conf.count = 0;
}
const popups = [];
for (let i = 0; i < 8; i++) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false })); s.scale.set(3.4, 0.85, 1); s.visible = false; s.renderOrder = 30; scene.add(s);
  popups.push({ s: s, c: c, t: t, life: 0, vy: 0 });
}
let popHead = 0;
function popup(x, y, text, color) {
  const p = popups[popHead]; popHead = (popHead + 1) % popups.length;
  const g = p.c.getContext('2d'); g.clearRect(0, 0, 256, 64);
  g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 7; g.strokeStyle = 'rgba(20,10,0,0.85)'; g.strokeText(text, 128, 34); g.fillStyle = color || '#fde047'; g.fillText(text, 128, 34);
  p.t.needsUpdate = true; p.s.position.set(x, y, 1.2); p.s.visible = true; p.life = 1.1; p.vy = 2.2;
}
function updatePopups(dt) {
  for (let i = 0; i < popups.length; i++) {
    const p = popups[i]; if (p.life <= 0) continue;
    p.life -= dt; p.s.position.y += p.vy * dt; p.vy *= 0.96; p.s.material.opacity = Math.min(1, p.life * 2.2);
    const sc3 = 1 + Math.max(0, p.life - 0.9) * 3; p.s.scale.set(3.4 * sc3, 0.85 * sc3, 1);
    if (p.life <= 0) p.s.visible = false;
  }
}
// big banner
const banner = (function () {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false })); s.scale.set(15, 3.75, 1); s.position.set(CX, 5.6, 3); s.visible = false; s.renderOrder = 40; scene.add(s);
  return { s: s, c: c, t: t, life: 0, max: 1, text: '', sub: '' };
})();
function showBanner(text, sub, secs, color) {
  const g = banner.c.getContext('2d'); g.clearRect(0, 0, 1024, 256);
  g.font = 'bold 92px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 16; g.strokeStyle = 'rgba(40,15,0,0.9)'; g.strokeText(text, 512, 100); g.fillStyle = color || '#fde047'; g.fillText(text, 512, 100);
  g.font = 'bold 44px sans-serif'; g.lineWidth = 9; g.strokeText(sub || '', 512, 192); g.fillStyle = '#ffffff'; g.fillText(sub || '', 512, 192);
  banner.t.needsUpdate = true; banner.life = secs; banner.max = secs; banner.s.visible = true;
}
function updateBanner(dt) {
  if (banner.life <= 0) return; banner.life -= dt;
  const k = banner.life / banner.max, pop = Math.min(1, (1 - k) * 8);
  banner.s.material.opacity = Math.min(1, banner.life * 2.5);
  const sc4 = 0.7 + 0.3 * pop + Math.sin((1 - k) * 12) * 0.01; banner.s.scale.set(15 * sc4, 3.75 * sc4, 1);
  if (banner.life <= 0) banner.s.visible = false;
}

// ---------- sim + events ----------
const evq = [];
sim = createSim(P, function (n, d) { evq.push([n, d]); });
buildLevel(); evq.length = 0;
let shake = 0, zoomPunch = 0, firstSpring = true, relayBarkToggle = false, started = false;
function shakeIt(v) { shake = Math.max(shake, v); }
function handleEvents() {
  for (let q = 0; q < evq.length; q++) {
    const n = evq[q][0], d = evq[q][1];
    if (n === 'stage_start') {
      buildLevel();
      showBanner('STAGE ' + (sim.stageIdx + 1), sim.st.name, 2.3, '#fde047');
      if (sim.stageIdx === 0) bark('guide_coop_join');
    } else if (n === 'flip') {
      sfx('flip', d.i); shakeIt(0.05); const h = heroes[d.i]; h.sy = 1.35; h.sx = 0.8;
      burst(d.x, d.y, 0.4, 14, PCOL[d.i], 4, 0, 0.45);
    } else if (n === 'land') {
      const h = heroes[d.i]; const imp = Math.min(1, d.impact / 20);
      h.sy = 0.78 - imp * 0.1; h.sx = 1.22 + imp * 0.1;
      burst(d.x, d.y + (d.g === 1 ? 0.05 : -0.05), 0.4, 8, 0xe7d3b0, 2.4, d.g === 1 ? 5 : -5, 0.4);
      if (d.impact > 7) { sfx('land'); shakeIt(0.04 + imp * 0.12); }
    } else if (n === 'spring') {
      sfx('spring'); shakeIt(0.12);
      lvl.springs.forEach(function (sp) { if (Math.abs(sp.s.x - d.x) < 0.2) playOnce(sp.slot, 'activate'); });
      burst(d.x, d.g === 1 ? 0.6 : H - 0.6, 0.5, 18, 0xfde047, 5, 0, 0.5);
      const h = heroes[d.i]; h.sy = 1.4; h.sx = 0.75;
      if (firstSpring) { firstSpring = false; bark('race_boost'); }
    } else if (n === 'coin') {
      sfx('coin', d.combo); burst(d.x, d.y, 0.6, 12, 0xfde047, 3.4, 3, 0.5);
      popup(d.x, d.y + 0.9, '+' + (P.coin_value * d.combo), d.combo >= 4 ? '#f472b6' : '#fde047');
      lvl.coins.forEach(function (c) { if (c.c.taken) c.slot.root.visible = false; });
      if (d.combo === P.combo_max) bark('golf_nice_putt');
    } else if (n === 'chest') {
      sfx('chest'); burst(d.x, d.y, 0.6, 32, 0xfacc15, 6, 4, 0.8); popup(d.x, d.y + 1.2, 'TREASURE +' + P.chest_value, '#fb923c'); shakeIt(0.1);
      if (lvl.chest) playOnce(lvl.chest.slot, 'activate');
    } else if (n === 'link_open') { sfx('open'); shakeIt(0.06); }
    else if (n === 'link_close') { sfx('close'); }
    else if (n === 'cross') { popup(d.x, 5.4, '+' + (P.relay_value / 4), '#67e8f9'); }
    else if (n === 'relay') {
      sfx('relay'); popup(d.x, 4.3, 'RELAY! +' + P.relay_value, '#f0abfc'); confetti(40, d.x, 4); shakeIt(0.14);
      const lk = sim.links[d.k]; bark(lk && lk.kind === 'bridge' ? 'guide_fetch' : 'guide_follow');
    } else if (n === 'bump') { sfx('bump'); burst(d.x, d.y, 0.8, 8, 0xff6b81, 3, 0, 0.3); }
    else if (n === 'death') {
      sfx(d.why === 'zap' ? 'zap' : 'fall'); shakeIt(0.35); burst(d.x, Math.max(-1, Math.min(H + 1, d.y)), 0.4, 36, d.why === 'zap' ? 0xff4d6d : 0xfbbf24, 7, 4, 0.8);
      popup(d.x, Math.max(1.5, Math.min(H - 1.5, d.y)), d.why === 'zap' ? 'ZAP!' : 'OOPS!', '#fb7185'); bark('race_bump');
    } else if (n === 'respawn') { sfx('respawn'); burst(d.x, d.g === 1 ? 0.8 : H - 0.8, 0.4, 20, 0x86efac, 3.5, 0, 0.6); }
    else if (n === 'stage_clear') {
      sfx('clear'); confetti(120, CX, 4); shakeIt(0.2); zoomPunch = 1;
      const lc = sim.lastClear;
      showBanner(d.last ? 'BARN SAVED!' : 'STAGE CLEAR!', '+' + d.gain + '  (time bonus ' + lc.timeBonus + ')', 3.0, '#86efac');
      bark(d.last ? 'guide_party_win' : 'guide_celebrate');
    } else if (n === 'finale') {
      sfx('finale'); confetti(220, CX, 5); setTimeout(function () { confetti(180, CX * 0.6, 5); }, 700); setTimeout(function () { confetti(180, CX * 1.4, 5); }, 1300);
      showBanner('YOU DID IT!', 'Final score ' + sim.score + '  -  press R to play again', 60, '#fde047'); bark('guide_party_win');
    } else if (n === 'retry') { showBanner('OUT OF LIVES', 'Retrying the stage...', 2.0, '#fb7185'); }
    else if (n === 'retry_go') { /* stage_start follows */ }
  }
  evq.length = 0;
}

// ---------- input ----------
const FLIP_KEYS = [['Space'], ['Enter', 'NumpadEnter']];
function noteHuman2() { if (aiOn) { aiOn = false; } }
window.addEventListener('keydown', function (e) {
  unlockAudio(); started = true;
  const c = e.code;
  if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter'].indexOf(c) >= 0 && e.cancelable) e.preventDefault();
  if (c === 'KeyR') { if (!e.repeat) { sim.resetRun(); } return; }
  if (c === 'KeyH') { if (!e.repeat) { aiOn = !aiOn; } return; }
  if (!keys.has(c)) {
    if (c === 'Space') pending[0] = true;
    if (c === 'Enter' || c === 'NumpadEnter') { pending[1] = true; noteHuman2(); }
    if (c === 'ArrowLeft' || c === 'ArrowRight') noteHuman2();
  }
  keys.add(c);
});
window.addEventListener('keyup', function (e) { keys.delete(e.code); });
window.addEventListener('blur', function () { keys.clear(); });
window.addEventListener('pointerdown', unlockAudio);
const padPrev = [false, false];
function readPads(inp) {
  let pads = [];
  try { pads = navigator.getGamepads ? navigator.getGamepads() : []; } catch (e) { pads = []; }
  for (let i = 0; i < 2; i++) {
    const gp = pads && pads[i]; if (!gp || !gp.connected) continue;
    let ax = gp.axes && gp.axes.length ? gp.axes[0] : 0; if (Math.abs(ax) < 0.2) ax = 0;
    if (gp.buttons && gp.buttons[14] && gp.buttons[14].pressed) ax = -1;
    if (gp.buttons && gp.buttons[15] && gp.buttons[15].pressed) ax = 1;
    const a = !!(gp.buttons && gp.buttons[0] && gp.buttons[0].pressed);
    if (a && !padPrev[i]) { pending[i] = true; unlockAudio(); if (i === 1) noteHuman2(); }
    padPrev[i] = a;
    if (ax !== 0) { inp[i].ax = ax; if (i === 1) noteHuman2(); }
  }
}

// ---------- visuals per frame ----------
function updateHeroes(dt, t) {
  for (let i = 0; i < 2; i++) {
    const p = sim.pl[i], h = heroes[i];
    const feetY = p.cy - p.g * sim.HH;
    h.outer.position.set(p.x, feetY, i === 0 ? 0.45 : -0.45);
    const wantX = p.g === -1 ? Math.PI : 0;
    h.rotX += (wantX - h.rotX) * Math.min(1, dt * 11);
    h.outer.rotation.x = h.rotX;
    const wantYaw = (p.facing > 0 ? 1 : -1) * Math.PI / 2;
    h.yaw += (wantYaw - h.yaw) * Math.min(1, dt * 14);
    h.inner.rotation.y = h.yaw;
    h.sx += (1 - h.sx) * Math.min(1, dt * 10); h.sy += (1 - h.sy) * Math.min(1, dt * 10);
    const celebrate = (sim.phase === 'clear' || sim.phase === 'finale') ? Math.abs(Math.sin(t * 7 + i)) * 0.14 : 0;
    const vis = p.dead ? 0.0001 : 1; h.vis += (vis - h.vis) * Math.min(1, dt * 18);
    h.inner.scale.set(h.sx * h.vis, (h.sy + celebrate) * h.vis, h.sx * h.vis);
    h.outer.visible = h.vis > 0.01;
    if (p.invuln > 0 && !p.dead) h.outer.visible = h.vis > 0.01 && (Math.floor(t * 18) % 2 === 0 || p.invuln > P.invuln - 0.15);
    // animation state
    const sp = Math.abs(p.vx);
    const st = !p.grounded ? 'jump' : (sp > 3.4 ? 'run' : (sp > 0.5 ? 'walk' : 'idle'));
    play(h.slot, h.slot.act[st] ? st : (st === 'run' ? 'walk' : 'idle'));
    if (h.slot.mixer && (st === 'run' || st === 'walk') && h.slot.act[st]) h.slot.act[st].timeScale = Math.max(0.6, sp / 4.2);
    // dust while running
    h.dustT -= dt;
    if (p.grounded && sp > 3 && h.dustT <= 0) { h.dustT = 0.1; burst(p.x - p.facing * 0.2, feetY + (p.g === 1 ? 0.06 : -0.06), 0.4 + (i === 0 ? 0.1 : -0.1), 2, 0xd9c7a3, 1.2, p.g === 1 ? 2 : -2, 0.35); }
    // tag
    const headY = p.cy + p.g * (sim.HH + 0.62);
    h.tag.position.set(p.x, headY, (i === 0 ? 0.45 : -0.45) + 0.3);
    h.tag.visible = !p.dead;
    setTag(h.tag, i === 0 ? 'P1' : (aiOn ? 'P2 AI' : 'P2'));
  }
}
function updateLevel(dt, t) {
  if (!lvl) return;
  lvl.gates.forEach(function (gt) {
    const o = gt.L.openAmt, field = gt.field, core = gt.core;
    const sc5 = Math.max(0.001, 1 - o); field.scale.y = sc5; core.scale.y = sc5;
    field.material.color.setHex(gt.L.open ? 0x4ade80 : 0xff3355);
    field.material.opacity = (0.35 + 0.2 * Math.sin(t * 30 + gt.g.position.x)) * (o > 0.98 ? 0 : 1);
    field.visible = o < 0.98; core.visible = o < 0.98;
    field.scale.x = 1 + 0.4 * Math.sin(t * 40);
  });
  lvl.bridges.forEach(function (b) {
    const o = b.L.openAmt, w = Math.max(0.001, b.w * Math.min(1, o * 1.05));
    b.m.scale.x = w; b.m.position.x = b.L.x0 + w * 0.5; b.m.visible = o > 0.02;
    b.rail.scale.x = w; b.rail.position.x = b.L.x0 + w * 0.5; b.rail.visible = o > 0.02;
  });
  lvl.pads.forEach(function (pd) {
    const gl = pd.pd.glow; pd.plate.position.y = 0.2 - gl * 0.08;
    pd.plate.material.emissiveIntensity = 0.35 + gl * 1.8 + 0.12 * Math.sin(t * 4 + pd.pd.x);
    pd.ring.scale.setScalar(1 + 0.08 * Math.sin(t * 5 + pd.pd.x) + gl * 0.25); pd.ring.material.opacity = 0.5 + gl * 0.5;
    pd.beam.material.opacity = gl * 0.55;
  });
  lvl.lasers.forEach(function (ls) {
    const f = 0.8 + 0.2 * Math.sin(t * 38 + ls.l.x * 3);
    ls.glow.material.opacity = (0.22 + ls.l.flash * 0.6) * f; ls.beam.scale.x = ls.beam.scale.z = 0.85 + 0.3 * f + ls.l.flash;
    ls.node.material.emissiveIntensity = 1.2 + f;
  });
  lvl.springs.forEach(function (sp) { const k = sp.s.pulse; sp.slot.root.scale.set(1 + k * 0.12, 1 - k * 0.25, 1 + k * 0.12); });
  lvl.coins.forEach(function (c) {
    if (c.c.taken) return; const s = c.slot.root; s.rotation.y = t * 3 + c.c.x; s.position.y = c.base + Math.sin(t * 3 + c.c.x * 1.7) * 0.1;
  });
  if (lvl.chest && !lvl.chest.c.taken) { const s = lvl.chest.slot.root; s.position.y = lvl.chest.base + (lvl.chest.c.lane < 0 ? Math.sin(t * 2.5) * 0.12 : 0); s.scale.setScalar(1 + 0.04 * Math.sin(t * 4)); }
  if (lvl.chest && lvl.chest.c.taken) { lvl.chest.slot.root.scale.multiplyScalar(0.96); }
  lvl.exits.forEach(function (e) { e.flag.rotation.y = Math.sin(t * 5) * 0.4; });
}
const camTmp = new THREE.Vector3();
function updateCamera(dt, t) {
  const mx = (sim.pl[0].x + sim.pl[1].x) * 0.5;
  shake = Math.max(0, shake - dt * 1.4); zoomPunch = Math.max(0, zoomPunch - dt * 1.2);
  const sx = (Math.random() - 0.5) * shake * 1.6, sy = (Math.random() - 0.5) * shake * 1.2;
  camera.position.set(CAM_BASE.x + (mx - CX) * 0.06 + Math.sin(t * 0.35) * 0.18 + sx, CAM_BASE.y + Math.sin(t * 0.5) * 0.1 + sy, CAM_BASE.z - zoomPunch * 1.2);
  camTmp.set(CAM_LOOK.x + (mx - CX) * 0.1, CAM_LOOK.y, 0); camera.lookAt(camTmp);
}
function updateAmbient(dt, t) {
  lanterns.forEach(function (l, i) { l.rotation.z = Math.sin(t * 1.1 + i * 1.7) * 0.07; });
  shafts.forEach(function (s, i) { s.material.opacity = 0.26 + 0.1 * Math.sin(t * 0.6 + i * 2); });
  for (let i = 0; i < MOTES; i++) {
    const v = moteVel[i]; motePos[i * 3] += (v[0] + Math.sin(t * 0.7 + i) * 0.08) * dt; motePos[i * 3 + 1] += v[1] * dt;
    if (motePos[i * 3 + 1] > 11) { motePos[i * 3 + 1] = -1.5; }
    if (motePos[i * 3] > W + 1) motePos[i * 3] = -1; if (motePos[i * 3] < -1) motePos[i * 3] = W + 1;
  }
  moteGeo.attributes.position.needsUpdate = true;
}
function updateHudNow() {
  const st = sim.st;
  setHud('tl', '<b class="t">Upside-Down Barn Relay</b><span class="s">Stage ' + (sim.stageIdx + 1) + '/' + P.stages.length + ' - ' + st.name + '</span>');
  setHud('score', '<b class="t">SCORE ' + sim.score + '</b><span class="s">Combo x' + Math.max(1, sim.combo) + ' | Lives ' + Math.max(0, sim.lives) + ' | ' + Math.floor(sim.stageT) + 's</span>');
  setHud('sub', '<b>' + sim.statusText() + '</b>');
  setHud('hint', 'AI partner: ' + (aiOn ? 'ON' : 'OFF') + ' (H) | P1: A/D + SPACE flips | P2: Left/Right + ENTER flips | R: restart');
}

// ---------- main loop ----------
const STEP = 1 / 120;
let acc = 0, last = performance.now(), tAbs = 0, hudT = 0;
const inp = [{ ax: 0, flip: false }, { ax: 0, flip: false }];
function frame(now) {
  const dt = Math.min(1 / 20, Math.max(0, (now - last) / 1000)); last = now; tAbs += dt; acc += dt;
  let steps = 0;
  while (acc >= STEP && steps < 12) {
    inp[0].ax = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0);
    inp[1].ax = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0);
    inp[0].flip = false; inp[1].flip = false;
    readPads(inp);
    if (pending[0]) { inp[0].flip = true; pending[0] = false; }
    if (pending[1]) { inp[1].flip = true; pending[1] = false; }
    if (BOTH_BOTS) { const a0 = sim.aiStep(0, STEP); inp[0].ax = a0.ax; inp[0].flip = a0.flip; }
    if (aiOn) { const a1 = sim.aiStep(1, STEP); inp[1].ax = a1.ax; inp[1].flip = a1.flip; }
    sim.step(STEP, inp);
    acc -= STEP; steps++;
  }
  if (steps >= 12) acc = 0;
  handleEvents();
  updateHeroes(dt, tAbs);
  updateLevel(dt, tAbs);
  for (let i = 0; i < slots.length; i++) if (slots[i].mixer) slots[i].mixer.update(dt);
  updateParticles(dt); updateConfetti(dt); updatePopups(dt); updateBanner(dt);
  updateAmbient(dt, tAbs); updateCamera(dt, tAbs);
  hudT -= dt; if (hudT <= 0) { hudT = 0.1; updateHudNow(); }
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
updateHudNow();
showBanner('STAGE 1', sim.st.name, 2.4, '#fde047');
requestAnimationFrame(frame);
