// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
// MIT License - Wishsmith
// Midnight Firefly Woods - dual-target (Three.js WebGL2 + Godot 4) cozy nocturnal light and chime co-op kit.
// Exports: buildPassport(recipe), buildWeb(recipe) -> { html, js }, buildGodot(recipe) -> { mainGd }.
// All tunables live in recipe.params (glades, glow, shrine, critter, combo, score, facts ...).
import { readFileSync } from 'node:fs';

const DEFAULT_THEME = { sky: '#1b1646', ground: '#2d4a2b', accent: '#fbbf24' };

function loadSiblingParams() {
  try {
    const url = new URL('./firefly_lantern_maze.recipe.json', import.meta.url);
    const j = JSON.parse(readFileSync(url, 'utf8'));
    return (j && j.params && Array.isArray(j.params.glades)) ? j.params : null;
  } catch (e) { return null; }
}

function mergeDeep(base, over) {
  const out = Array.isArray(base) ? base.slice() : Object.assign({}, base);
  if (!over || typeof over !== 'object') return out;
  Object.keys(over).forEach(function (k) {
    const bv = out[k], ov = over[k];
    if (ov && typeof ov === 'object' && !Array.isArray(ov) && bv && typeof bv === 'object' && !Array.isArray(bv)) out[k] = mergeDeep(bv, ov);
    else out[k] = ov;
  });
  return out;
}

// text that ends up inside JS or GDScript string literals must be quote- and backslash-free
function cleanText(s) { return String(s === undefined || s === null ? '' : s).replace(/[\\"`<>$]/g, '').replace(/\r?\n/g, ' '); }
function cleanDeep(v) {
  if (typeof v === 'string') return cleanText(v);
  if (Array.isArray(v)) return v.map(cleanDeep);
  if (v && typeof v === 'object') { const o = {}; Object.keys(v).forEach(function (k) { o[k] = cleanDeep(v[k]); }); return o; }
  return v;
}

function resolve(recipe) {
  const r = recipe || {};
  const rp = (r.params && typeof r.params === 'object') ? r.params : {};
  // the sibling recipe file supplies defaults for anything the incoming recipe omits
  const params = cleanDeep(mergeDeep(loadSiblingParams() || {}, rp));
  if (!Array.isArray(params.glades) || !params.glades.length) throw new Error('firefly_lantern_maze: recipe.params.glades is required');
  const theme = Object.assign({}, DEFAULT_THEME, r.theme || {});
  ['sky', 'ground', 'accent'].forEach(function (k) { if (!/^#[0-9a-fA-F]{6}$/.test(String(theme[k]))) theme[k] = DEFAULT_THEME[k]; });
  return {
    id: cleanText(r.id || 'firefly_lantern_maze'),
    genre: cleanText(r.genre || 'firefly_lantern_maze'),
    title: cleanText(r.title || 'Midnight Firefly Woods'),
    tagline: cleanText(r.tagline || ''),
    params: params,
    theme: theme
  };
}

function jsonForScript(v) {
  return JSON.stringify(v).replace(/</g, '\\u003c').split(String.fromCharCode(8232)).join('\\u2028').split(String.fromCharCode(8233)).join('\\u2029');
}

export function buildPassport(recipe) {
  const r = resolve(recipe);
  return {
    schema: 'wishsmith.passport_hook/1',
    game_id: r.id,
    genre: r.genre,
    mode: 'dual_loop_realtime',
    ws_port_default: 47812,
    telemetry_hz: 2,
    reflex_hz: 60,
    allowed_actions: ['move_vector', 'primary_action', 'p2_action', 'reset', 'p1_light_shrine', 'p2_light_shrine', 'toggle_ai_partner'],
    rollback_supported: false
  };
}

const GAME_JS_A = String.raw`// MIT License - Wishsmith
// Midnight Firefly Woods - web target (Three.js, WebGL2). Rules live in the shared Game class below.
import * as THREE from './toybox_juice/vendor/three.module.js';
import { GLTFLoader } from './toybox_juice/vendor/GLTFLoader.js';
import * as SkeletonUtils from './toybox_juice/vendor/SkeletonUtils.js';

const keys = Object.create(null);
const actQ = [false, false];
let anyInput = false;
let game = null;
let audioCtx = null;

window.__WISHSMITH_PASSPORT__ = Object.assign(window.__WISHSMITH_PASSPORT__ || {}, {
  schema: 'wishsmith.passport_runtime/1',
  game_id: __GAME_ID__,
  genre: __GENRE__,
  getState: function () {
    try { return game ? Object.assign({ ready: true }, game.snapshot()) : { ready: false, phase: 'boot' }; }
    catch (e) { return { ready: false, phase: 'error' }; }
  },
  sendKey: function (code, holdMs) {
    keyDown(String(code));
    setTimeout(function () { keyUp(String(code)); }, holdMs || 120);
  }
});

const P = __PARAMS__;
const THEME = __THEME__;

// Rules: one plain class, no rendering. The Godot target mirrors these numbers and rules.
class Game {
  constructor(params) {
    this.P = params;
    this.aiOn = true;
    this.reset();
  }
  reset() {
    this.clock = 0; this.events = []; this.score = 0; this.scoreStart = 0; this.gi = 0; this.tries = 0;
    this.phase = 'intro'; this.phaseT = 0; this.humanLast = [-99, -99]; this.aiT = [0, 0]; this.aiGoal = [null, null]; this.aiPressT = [0, 0];
    this.combo = 0; this.comboT = 0; this.finalScore = 0; this.hint = this.P.controls; this.hintT = 0; this.hintIdx = 0;
    this.loadGlade(0);
  }
  loadGlade(i) {
    const P = this.P, G = P.glades[i];
    this.gi = i; this.G = G;
    this.shrines = G.shrines.map(function (s) { return { x: s.x, z: s.z, twin: !!s.twin, lit: false, pend: [-99, -99] }; });
    this.critters = G.critters.map(function (c) { return { k: c.k, x: c.x, z: c.z, ox: c.x, oz: c.z, state: 'idle', leader: -1, litT: 0, slot: -1, face: 0 }; });
    this.coins = (G.coins || []).map(function (c) { return { x: c.x, z: c.z, got: false }; });
    this.trees = (G.trees || []).slice();
    this.house = { x: G.treehouse[0], z: G.treehouse[1], r: 1.5 };
    this.pl = [G.p1, G.p2].map(function (p) { return { x: p[0], z: p[1], vx: 0, vz: 0, face: 0, glow: P.glow.start, flare: 0 }; });
    this.timeLeft = G.time_limit; this.homeCount = 0; this.combo = 0; this.comboT = 0;
    this.scoreStart = this.score;
  }
  setPhase(p) { this.phase = p; this.phaseT = 0; }
  say(key) {
    if (this.P.facts[key]) { this.hint = this.P.facts[key]; this.hintT = this.P.hint_hold; }
  }
  radius(p) {
    const g = this.P.glow;
    return (g.min_radius + (g.max_radius - g.min_radius) * p.glow) * (1 + g.flare_boost * p.flare);
  }
  litCount() { let n = 0; this.shrines.forEach(function (s) { if (s.lit) n++; }); return n; }
  mult() { return Math.min(this.P.combo.cap, 1 + Math.max(0, this.combo - 1) * this.P.combo.step); }
  award(base) {
    this.combo = this.comboT > 0 ? this.combo + 1 : 1;
    this.comboT = this.P.combo.window;
    const gain = Math.round(base * this.mult());
    this.score += gain;
    return gain;
  }
  isLit(x, z) {
    const P = this.P;
    for (let s = 0; s < 2; s++) { const p = this.pl[s]; if (Math.hypot(p.x - x, p.z - z) <= this.radius(p) + 0.3) return true; }
    for (let i = 0; i < this.shrines.length; i++) { const sh = this.shrines[i]; if (sh.lit && Math.hypot(sh.x - x, sh.z - z) <= P.shrine.glow_r) return true; }
    return Math.hypot(this.house.x - x, this.house.z - z) <= P.critter.home_r + 1.5;
  }
  nearRecharge(p) {
    const P = this.P;
    for (let i = 0; i < this.shrines.length; i++) { const sh = this.shrines[i]; if (sh.lit && Math.hypot(sh.x - p.x, sh.z - p.z) <= P.shrine.press_r + 1.2) return true; }
    return Math.hypot(this.house.x - p.x, this.house.z - p.z) <= P.critter.home_r;
  }
  pushOut(o, rr) {
    const W = this.P.world;
    for (let i = 0; i < this.trees.length; i++) {
      const t = this.trees[i], dx = o.x - t.x, dz = o.z - t.z, d = Math.hypot(dx, dz), m = t.r + rr;
      if (d < m) { const k = d > 0.0001 ? m / d : 0; if (k) { o.x = t.x + dx * k; o.z = t.z + dz * k; } else { o.x = t.x + m; } }
    }
    const h = this.house, dx2 = o.x - h.x, dz2 = o.z - h.z, d2 = Math.hypot(dx2, dz2), m2 = h.r + rr;
    if (d2 < m2 && d2 > 0.0001) { o.x = h.x + dx2 / d2 * m2; o.z = h.z + dz2 / d2 * m2; }
    o.x = Math.max(-W.hx, Math.min(W.hx, o.x));
    o.z = Math.max(-W.hz, Math.min(W.hz, o.z));
  }
  movePlayer(s, inp, dt) {
    const P = this.P, p = this.pl[s];
    let mx = inp.mx || 0, mz = inp.mz || 0;
    const len = Math.hypot(mx, mz);
    if (len > 1) { mx /= len; mz /= len; }
    const k = Math.min(1, P.accel * dt);
    p.vx += (mx * P.speed - p.vx) * k;
    p.vz += (mz * P.speed - p.vz) * k;
    p.x += p.vx * dt; p.z += p.vz * dt;
    this.pushOut(p, P.player_r);
    if (Math.hypot(p.vx, p.vz) > 0.3) p.face = Math.atan2(p.vx, p.vz);
  }
  step(dt, inp) {
    const P = this.P;
    dt = Math.min(dt, 0.05);
    this.clock += dt; this.events = [];
    const ins = [inp[0] || { mx: 0, mz: 0, act: false, any: false }, inp[1] || { mx: 0, mz: 0, act: false, any: false }];
    let any = false;
    for (let s = 0; s < 2; s++) {
      const has = !!(ins[s].any || ins[s].mx || ins[s].mz || ins[s].act);
      if (has) { this.humanLast[s] = this.clock; any = true; }
    }
    if (this.aiOn && this.clock - this.humanLast[1] > P.ai_free_lock) ins[1] = this.aiInput(dt, 1);
    if (this.phase === 'intro') {
      this.phaseT += dt;
      if (any || this.phaseT > P.intro_auto) { this.setPhase('play'); this.events.push({ t: 'start' }); this.hintT = P.hint_hold; this.hint = P.controls; }
    }
    this.movePlayer(0, ins[0], dt);
    this.movePlayer(1, ins[1], dt);
    if (this.phase === 'play') this.playStep(dt, ins);
    else if (this.phase === 'clear') {
      this.phaseT += dt;
      if (this.phaseT > P.clear_delay) {
        if (this.gi + 1 < P.glades.length) { this.loadGlade(this.gi + 1); this.setPhase('play'); this.hint = this.G.tip; this.hintT = P.hint_hold; this.events.push({ t: 'start' }); }
        else { this.finalScore = this.score; this.setPhase('win'); this.events.push({ t: 'win' }); }
      }
    } else if (this.phase === 'retry') {
      this.phaseT += dt;
      if (this.phaseT > P.retry_delay) { this.score = this.scoreStart; this.tries++; this.loadGlade(this.gi); this.setPhase('play'); this.hint = this.G.tip; this.hintT = P.hint_hold; this.events.push({ t: 'start' }); }
    } else if (this.phase === 'win') {
      this.phaseT += dt;
      if (this.phaseT > P.win_delay) this.reset();
    }
  }
  playStep(dt, ins) {
    const P = this.P, gl = P.glow;
    this.timeLeft -= dt;
    if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; }
    for (let s = 0; s < 2; s++) {
      const p = this.pl[s], moving = Math.hypot(p.vx, p.vz) > 0.5;
      p.glow -= (moving ? gl.drain_move : gl.drain_idle) * dt;
      if (this.nearRecharge(p)) p.glow += gl.recharge * dt;
      p.glow = Math.max(0, Math.min(1, p.glow));
      p.flare = Math.max(0, p.flare - dt / gl.flare_time);
      if (ins[s].act) this.doAction(s);
    }
    this.updateCritters(dt);
    for (let i = 0; i < this.coins.length; i++) {
      const c = this.coins[i];
      if (c.got) continue;
      for (let s = 0; s < 2; s++) {
        const p = this.pl[s];
        if (Math.hypot(p.x - c.x, p.z - c.z) < P.player_r + 0.7) {
          c.got = true; const gain = this.award(P.score.coin);
          this.pl[0].glow = Math.min(1, this.pl[0].glow + gl.coin * 0.5); this.pl[1].glow = Math.min(1, this.pl[1].glow + gl.coin * 0.5);
          this.events.push({ t: 'coin', x: c.x, z: c.z, i: i, gain: gain });
          break;
        }
      }
    }
    this.hintT -= dt;
    if (this.hintT <= 0) {
      const cyc = P.facts_cycle;
      this.hintIdx = (this.hintIdx + 1) % (cyc.length + 1);
      if (this.hintIdx === 0) this.hint = this.G.tip; else this.hint = P.facts[cyc[this.hintIdx - 1]] || this.G.tip;
      this.hintT = P.hint_period;
    }
    if (this.litCount() === this.shrines.length && this.homeCount === this.critters.length) {
      let avg = (this.pl[0].glow + this.pl[1].glow) / 2;
      const bonus = P.score.clear + Math.round(Math.max(0, this.timeLeft) * P.score.time_per_s) + Math.round(avg * P.score.glow_bonus);
      this.score += bonus;
      this.setPhase('clear');
      this.events.push({ t: 'clear', bonus: bonus, last: this.gi + 1 >= P.glades.length });
      this.hint = this.G.stem && P.facts[this.G.stem] ? P.facts[this.G.stem] : this.hint; this.hintT = P.hint_hold;
    } else if (this.timeLeft <= 0) {
      this.timeLeft = 0; this.setPhase('retry'); this.events.push({ t: 'retry' });
      this.hint = 'The moon went behind a cloud. Rest a moment, then try this glade again!'; this.hintT = 99;
    }
  }
  doAction(s) {
    const P = this.P, p = this.pl[s], cost = P.glow.cost;
    let best = -1, bd = 1e9;
    for (let i = 0; i < this.shrines.length; i++) {
      const sh = this.shrines[i];
      if (sh.lit) continue;
      const d = Math.hypot(sh.x - p.x, sh.z - p.z);
      if (d <= P.shrine.press_r && d < bd) { best = i; bd = d; }
    }
    if (best >= 0) {
      const sh = this.shrines[best];
      if (p.glow < cost) { this.events.push({ t: 'dim', s: s }); this.say('low'); return; }
      if (!sh.twin) { this.lightShrine(best, [s]); return; }
      sh.pend[s] = this.clock;
      const o = 1 - s, op = this.pl[o];
      if (this.clock - sh.pend[o] <= P.shrine.twin_window && Math.hypot(op.x - sh.x, op.z - sh.z) <= P.shrine.twin_r && op.glow >= cost) this.lightShrine(best, [0, 1]);
      else this.events.push({ t: 'twin_wait', x: sh.x, z: sh.z, i: best });
    } else if (p.glow > P.glow.flare_cost) {
      p.flare = 1; p.glow -= P.glow.flare_cost;
      this.events.push({ t: 'flare', s: s, x: p.x, z: p.z });
    }
  }
  lightShrine(i, who) {
    const P = this.P, sh = this.shrines[i];
    sh.lit = true;
    for (let k = 0; k < who.length; k++) this.pl[who[k]].glow = Math.max(0, this.pl[who[k]].glow - P.glow.cost);
    const gain = this.award(who.length > 1 ? P.score.twin : P.score.shrine);
    this.events.push({ t: 'shrine', x: sh.x, z: sh.z, i: i, n: this.litCount(), gain: gain, twin: who.length > 1 });
    this.say('light');
  }
  followers(s) { let n = 0; this.critters.forEach(function (c) { if (c.state === 'follow' && c.leader === s) n++; }); return n; }
  homeSpot(slot) {
    const n = Math.max(2, this.critters.length), a = Math.PI * (0.12 + 0.76 * slot / (n - 1));
    return { x: this.house.x + Math.cos(a) * 2.9, z: this.house.z + 1.6 + Math.sin(a) * 1.5 };
  }
  updateCritters(dt) {
    const P = this.P, C = P.critter, rank = [0, 0], counts = [this.followers(0), this.followers(1)];
    for (let i = 0; i < this.critters.length; i++) {
      const c = this.critters[i], kind = P.critter_kinds[c.k] || P.critter_kinds.fox;
      if (c.state === 'idle') {
        for (let s = 0; s < 2; s++) {
          const p = this.pl[s];
          if (counts[s] >= C.max_followers) continue;
          if (Math.hypot(p.x - c.x, p.z - c.z) <= this.radius(p) * C.wake_scale) {
            c.state = 'follow'; c.leader = s; c.litT = 0; counts[s]++;
            this.events.push({ t: 'wake', x: c.x, z: c.z, k: c.k, i: i });
            this.say(c.k);
            break;
          }
        }
      } else if (c.state === 'follow') {
        const L = this.pl[c.leader];
        if (this.isLit(c.x, c.z)) c.litT = 0; else c.litT += dt;
        if (c.litT > C.lose_after) { c.state = 'idle'; c.leader = -1; this.events.push({ t: 'sleepy', x: c.x, z: c.z, k: c.k, i: i }); continue; }
        const gap = C.follow_gap * (1 + rank[c.leader] * 0.85);
        rank[c.leader]++;
        const dx = L.x - c.x, dz = L.z - c.z, d = Math.hypot(dx, dz);
        if (d > gap) {
          const sp = Math.min(kind.speed, 1.5 + (d - gap) * 3), st = Math.min(sp * dt, d - gap);
          c.x += dx / d * st; c.z += dz / d * st; c.face = Math.atan2(dx, dz);
        }
        this.pushOut(c, 0.3);
        if (Math.hypot(this.house.x - c.x, this.house.z - c.z) < C.home_r || Math.hypot(this.house.x - L.x, this.house.z - L.z) < C.home_r) {
          c.state = 'home'; c.slot = this.homeCount++; c.leader = -1;
          const gain = this.award(P.score.critter);
          this.pl[0].glow = Math.min(1, this.pl[0].glow + P.glow.home); this.pl[1].glow = Math.min(1, this.pl[1].glow + P.glow.home);
          this.events.push({ t: 'home', x: c.x, z: c.z, k: c.k, i: i, n: this.homeCount, gain: gain });
        }
      } else if (c.state === 'home') {
        const sp = this.homeSpot(c.slot), dx = sp.x - c.x, dz = sp.z - c.z, d = Math.hypot(dx, dz);
        if (d > 0.05) { const st = Math.min(kind.speed * dt, d); c.x += dx / d * st; c.z += dz / d * st; c.face = Math.atan2(dx, dz); }
      }
    }
  }
  // ---- AI buddy (slot 1) ----
  pickGoal(s) {
    const P = this.P, p = this.pl[s], H = this.house;
    const nearest = function (list, test) {
      let b = null, bd = 1e9;
      list.forEach(function (o, i) { if (!test(o)) return; const d = Math.hypot(o.x - p.x, o.z - p.z); if (d < bd) { bd = d; b = { x: o.x, z: o.z, i: i, d: d }; } });
      return b;
    };
    if (p.glow < 0.22) {
      const sh = nearest(this.shrines, function (o) { return o.lit; });
      if (sh && sh.d < Math.hypot(H.x - p.x, H.z - p.z)) return { kind: 'rest', x: sh.x, z: sh.z, stop: 1.1 };
      return { kind: 'rest', x: H.x, z: H.z + 2.2, stop: 1.2 };
    }
    if (this.followers(s) > 0) return { kind: 'home', x: H.x, z: H.z + 1.2, stop: 0.3 };
    const op = this.pl[1 - s], tr = P.shrine.twin_r * 1.5;
    const un = nearest(this.shrines, function (o) { return !o.lit && (!o.twin || Math.hypot(op.x - o.x, op.z - o.z) <= tr); });
    if (un) return { kind: 'shrine', x: un.x, z: un.z, i: un.i, stop: 1.0 };
    const cr = nearest(this.critters, function (o) { return o.state === 'idle'; });
    if (cr) return { kind: 'critter', x: cr.x, z: cr.z, stop: Math.max(0.9, this.radius(p) * 0.45) };
    const co = nearest(this.coins, function (o) { return !o.got; });
    if (co) return { kind: 'coin', x: co.x, z: co.z, stop: 0.2 };
    const tw = nearest(this.shrines, function (o) { return !o.lit; });
    if (tw) return { kind: 'shrine', x: tw.x, z: tw.z, i: tw.i, stop: 1.0 };
    return { kind: 'home', x: H.x, z: H.z + 2.4, stop: 1.2 };
  }
  aiInput(dt, s) {
    const P = this.P, p = this.pl[s], out = { mx: 0, mz: 0, act: false, any: false };
    if (this.phase !== 'play') return out;
    this.aiT[s] -= dt; this.aiPressT[s] -= dt;
    if (this.aiT[s] <= 0 || !this.aiGoal[s]) { this.aiT[s] = 0.3; this.aiGoal[s] = this.pickGoal(s); }
    const g = this.aiGoal[s];
    let dx = g.x - p.x, dz = g.z - p.z;
    const d = Math.hypot(dx, dz);
    if (d > g.stop) {
      dx /= d; dz /= d;
      let ax = dx, az = dz;
      for (let i = 0; i < this.trees.length; i++) {
        const t = this.trees[i], ox = t.x - p.x, oz = t.z - p.z, od = Math.hypot(ox, oz);
        if (od < t.r + 1.5 && ox * dx + oz * dz > 0) {
          const side = dx * oz - dz * ox >= 0 ? -1 : 1;
          ax += -dz * side * 1.4; az += dx * side * 1.4;
        }
      }
      dx = ax; dz = az;
      const n = Math.hypot(dx, dz) || 1;
      out.mx = dx / n; out.mz = dz / n;
    }
    if (g.kind === 'shrine' && d <= P.shrine.press_r * 0.85 && this.aiPressT[s] <= 0) {
      const sh = this.shrines[g.i], op = this.pl[1 - s];
      if (sh && !sh.lit && p.glow >= P.glow.cost && (!sh.twin || Math.hypot(op.x - sh.x, op.z - sh.z) <= P.shrine.twin_r)) { out.act = true; this.aiPressT[s] = P.ai_press; }
    }
    return out;
  }
  snapshot() {
    const self = this;
    return {
      phase: this.phase, glade: this.gi + 1, glades: this.P.glades.length, score: this.score, combo: this.combo,
      shrines_lit: this.litCount(), shrines_total: this.shrines.length, critters_home: this.homeCount, critters_total: this.critters.length,
      followers: this.followers(0) + this.followers(1), time_left: Math.round(this.timeLeft * 10) / 10, ai_on: this.aiOn, tries: this.tries,
      players: this.pl.map(function (p) { return { x: Math.round(p.x * 100) / 100, z: Math.round(p.z * 100) / 100, glow: Math.round(p.glow * 100) / 100, radius: Math.round(self.radius(p) * 100) / 100 }; })
    };
  }
}
`;

const GAME_JS_B = String.raw`
game = new Game(P);

// Audio: gentle bell chimes (Web Audio) + optional Opus voice lines
const SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98];
function voice(id) {
  try { const a = new Audio('./voices/opus/' + id + '.ogg'); a.volume = 0.7; a.play().catch(function () {}); } catch (e) {}
}
let lastVoice = -99;
function bark(id) {
  const now = performance.now() / 1000;
  if (now - lastVoice < 4) return;
  lastVoice = now; voice(id);
}
function ac() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; }
  }
  if (audioCtx && audioCtx.state === 'suspended') { try { audioCtx.resume().catch(function () {}); } catch (e) {} }
  return audioCtx;
}
function bell(freq, vol, delay, dur) {
  try {
    const c = ac();
    if (!c) return;
    const t0 = c.currentTime + (delay || 0), len = dur || 1.4;
    [[1, 1], [2.76, 0.28], [5.4, 0.1]].forEach(function (pr) {
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(freq * pr[0], t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol * pr[1]), t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + len / pr[0] * 1.2 + 0.1);
      o.connect(g); g.connect(c.destination);
      o.start(t0); o.stop(t0 + len + 0.2);
    });
  } catch (e) {}
}
function softTone(f0, f1, dur, vol, delay) {
  try {
    const c = ac();
    if (!c) return;
    const t0 = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0 + dur + 0.03);
  } catch (e) {}
}
function sfx(kind, n) {
  const idx = Math.max(0, n || 0), sc = function (k) { return SCALE[(idx + k) % SCALE.length]; };
  const seq = function (ds, vol, gap, len, mul) { ds.forEach(function (d, i) { bell(SCALE[d] * (mul || 1), vol, i * gap, len); }); };
  if (kind === 'shrine') { bell(sc(0), 0.16, 0); bell(sc(2), 0.1, 0.12); bell(sc(4), 0.08, 0.26); }
  else if (kind === 'twin') { bell(sc(0), 0.14, 0); bell(sc(0) * 1.5, 0.12, 0.05); bell(sc(0) * 2, 0.1, 0.2); }
  else if (kind === 'home') { bell(sc(0), 0.14, 0); bell(sc(3), 0.12, 0.14); }
  else if (kind === 'coin') bell(1046.5 + idx * 40, 0.08, 0, 0.7);
  else if (kind === 'wake') { softTone(330, 440, 0.16, 0.07); softTone(494, 587, 0.18, 0.05, 0.12); }
  else if (kind === 'sleepy') softTone(420, 250, 0.4, 0.05);
  else if (kind === 'flare') softTone(500, 900, 0.18, 0.05);
  else if (kind === 'dim') softTone(220, 180, 0.2, 0.05);
  else if (kind === 'wait') bell(392, 0.07, 0, 0.8);
  else if (kind === 'clear') seq([0, 2, 4, 5, 7], 0.13, 0.16, 1.6);
  else if (kind === 'retry') seq([4, 3, 1, 0], 0.1, 0.24, 1.4, 0.5);
  else if (kind === 'start') seq([0, 2], 0.09, 0.15, 1.0);
}

// Renderer, scene, lights (deep twilight indigo + warm amber lantern light)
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
scene.background = skyCol.clone();
scene.fog = new THREE.Fog(skyCol.clone().lerp(new THREE.Color('#3b2f7a'), 0.4).getHex(), 30, 80);
const camera = new THREE.PerspectiveCamera(48, 1280 / 720, 0.1, 220);
const camBase = new THREE.Vector3(0, 18.5, 12.5), camLook = new THREE.Vector3(0, 0, -1.0);
camera.position.copy(camBase);
camera.lookAt(camLook);

scene.add(new THREE.HemisphereLight(0x8c90ff, 0x2a3d2a, 1.6));
const moonLight = new THREE.DirectionalLight(0xa9b8ff, 2.0);
moonLight.position.set(-10, 20, -6);
moonLight.castShadow = true;
moonLight.shadow.mapSize.set(2048, 2048);
moonLight.shadow.camera.left = -17; moonLight.shadow.camera.right = 17; moonLight.shadow.camera.top = 12; moonLight.shadow.camera.bottom = -12;
moonLight.shadow.camera.near = 2; moonLight.shadow.camera.far = 60;
moonLight.shadow.bias = -0.0005;
scene.add(moonLight);
const rimLight = new THREE.DirectionalLight(0xffb066, 0.6);
rimLight.position.set(12, 8, 14);
scene.add(rimLight);

function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const rg = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.3, 'rgba(255,255,255,0.5)'); rg.addColorStop(0.7, 'rgba(255,255,255,0.12)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
const glowTex = glowTexture();
function addSprite(parent, color, scale, opacity) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: color, transparent: true, opacity: opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  s.scale.set(scale, scale, 1);
  parent.add(s);
  return s;
}
const discGeo = new THREE.PlaneGeometry(1, 1);
function makeDisc(color, opacity) {
  const m = new THREE.Mesh(discGeo, new THREE.MeshBasicMaterial({ map: glowTex, color: color, transparent: true, opacity: opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.05; m.renderOrder = 2;
  return m;
}

// sky dome, stars, moon (all decorative)
(function () {
  const g = new THREE.SphereGeometry(120, 24, 16), pos = g.attributes.position, col = [];
  const top = skyCol.clone().multiplyScalar(0.7), hor = skyCol.clone().lerp(new THREE.Color('#6d4aa8'), 0.55);
  for (let i = 0; i < pos.count; i++) {
    const t = Math.max(0, Math.min(1, pos.getY(i) / 80)), c = hor.clone().lerp(top, t);
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, toneMapped: false })));
  const moon = addSprite(scene, 0xfff1c9, 20, 0.95);
  moon.position.set(-34, 30, -70);
})();

function mossTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = THEME.ground; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1400; i++) {
    const l = 20 + Math.random() * 22;
    g.fillStyle = 'hsla(' + (95 + Math.random() * 40) + ',45%,' + l + '%,0.5)';
    g.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 3, 2 + Math.random() * 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(9, 6); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 60), new THREE.MeshStandardMaterial({ map: mossTexture(), roughness: 0.96 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
scene.add(ground);

// Asset loading (procedural fallbacks first, GLBs swap in async inside try/catch)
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
// Loads, clones, fits to opts.h (height), grounds and adds a model to holder. Only anim_* GLBs carry clips; everything else just gets procedural motion.
function attachModel(holder, id, opts) {
  loadGLB(id).then(function (gltf) {
    if (!gltf) return;
    try {
      const model = SkeletonUtils.clone(gltf.scene), wrap = new THREE.Group();
      wrap.add(model);
      let box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      let base = size.y;
      if (!(base > 0.0001) || !isFinite(base)) base = opts.bb;
      model.scale.multiplyScalar(opts.h / base);
      model.updateMatrixWorld(true);
      box = new THREE.Box3().setFromObject(model);
      model.position.y -= box.min.y;
      model.position.x -= (box.min.x + box.max.x) / 2;
      model.position.z -= (box.min.z + box.max.z) / 2;
      model.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });
      if (opts.ry) wrap.rotation.y = opts.ry;
      if (holder.userData.fallback) holder.userData.fallback.visible = false;
      holder.add(wrap);
      holder.userData.model = wrap;
      const clips = gltf.animations || [];
      if (clips.length > 0) {
        const mixer = new THREE.AnimationMixer(model), acts = {};
        const want = opts.clips || { idle: ['idle'] };
        Object.keys(want).forEach(function (k) { const c = pickClip(clips, want[k]); if (c) acts[k] = mixer.clipAction(c); });
        if (!acts.idle && clips[0]) acts.idle = mixer.clipAction(clips[0]);
        if (acts.idle) acts.idle.play();
        holder.userData.acts = acts; holder.userData.cur = 'idle';
        mixers.push(mixer);
      }
    } catch (e) { /* keep fallback */ }
  }).catch(function () {});
}
function playClip(holder, name) {
  const acts = holder.userData.acts;
  if (!acts || !acts[name] || holder.userData.cur === name) return;
  const prev = acts[holder.userData.cur], next = acts[name];
  if (prev && prev !== next) prev.fadeOut(0.2);
  next.reset().fadeIn(0.2).play();
  holder.userData.cur = name;
}

// Shared materials, VFX pools
const matBark = new THREE.MeshStandardMaterial({ color: 0x4a3322, roughness: 0.95 });
const matLeaf = [0x1f4d33, 0x275c3a, 0x1b4330].map(function (c) { return new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 }); });
const matStone = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.9 });
const matLog = new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.9 });
const matGold = new THREE.MeshStandardMaterial({ color: 0xf5b73b, roughness: 0.4, metalness: 0.5, emissive: 0x6b4300, emissiveIntensity: 0.6 });
const fx = { stars: [], rings: [], sparks: [] };
const fxGroup = new THREE.Group();
scene.add(fxGroup);
const ringGeo = new THREE.RingGeometry(0.82, 1, 48);
for (let i = 0; i < 14; i++) {
  const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2; m.visible = false; m.userData.t = 1; fxGroup.add(m); fx.rings.push(m);
}
for (let i = 0; i < 12; i++) { const s = addSprite(fxGroup, 0xffffff, 1, 0); s.visible = false; s.userData.t = 1; fx.stars.push(s); }
for (let i = 0; i < 80; i++) { const s = addSprite(fxGroup, 0xffffff, 0.3, 0); s.visible = false; s.userData.t = 1; s.userData.v = new THREE.Vector3(); fx.sparks.push(s); }
function take(list) { for (let i = 0; i < list.length; i++) if (list[i].userData.t >= 1) return list[i]; return list[0]; }
function burst(x, y, z, color, size, sparks) {
  const sz = size || 1;
  const st = take(fx.stars); st.visible = true; st.userData.t = 0; st.userData.size = 2.4 * sz; st.position.set(x, y, z); st.material.color.setHex(color);
  const rg = take(fx.rings); rg.visible = true; rg.userData.t = 0; rg.userData.size = 2.0 * sz; rg.position.set(x, 0.08, z); rg.material.color.setHex(color);
  const n = sparks === undefined ? 12 : sparks;
  for (let i = 0; i < n; i++) {
    const sp = take(fx.sparks); sp.visible = true; sp.userData.t = 0; sp.position.set(x, y, z); sp.material.color.setHex(color);
    const a = Math.random() * Math.PI * 2, v = (1 + Math.random() * 2.6) * sz;
    sp.userData.v.set(Math.cos(a) * v, 1.5 + Math.random() * 2.5, Math.sin(a) * v);
  }
}
function updateFx(dt) {
  const step = function (o, len, fn) {
    if (o.userData.t >= 1) { o.visible = false; return; }
    o.userData.t = Math.min(1, o.userData.t + dt / len); fn(o, o.userData.t);
  };
  fx.stars.forEach(function (s) { step(s, 0.55, function (o, k) { const sc = o.userData.size * (0.35 + k * 0.9); o.scale.set(sc, sc, 1); o.material.opacity = (1 - k) * 0.9; }); });
  fx.rings.forEach(function (r) { step(r, 0.8, function (o, k) { const sc = o.userData.size * (0.2 + k * 1.7); o.scale.set(sc, sc, 1); o.material.opacity = (1 - k) * 0.8; }); });
  fx.sparks.forEach(function (s) { step(s, 0.9, function (o, k) { o.userData.v.y -= 6 * dt; o.position.addScaledVector(o.userData.v, dt); o.material.opacity = (1 - k) * 0.9; o.scale.setScalar(0.3 * (1 - k * 0.6)); }); });
}

// Static decoration: far forest and fireflies (decorative glow)
function rng(seed) { let a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const coneGeo = new THREE.ConeGeometry(1, 1, 9);
const trunkGeo = new THREE.CylinderGeometry(0.28, 0.4, 1, 8);
function makeTree(r, scale) {
  const g = new THREE.Group(), h = 3.4 * scale;
  const t = new THREE.Mesh(trunkGeo, matBark); t.scale.set(r, h * 0.55, r); t.position.y = h * 0.275; t.castShadow = true; g.add(t);
  for (let i = 0; i < 3; i++) {
    const c = new THREE.Mesh(coneGeo, matLeaf[i % 3]);
    const w = (1.25 - i * 0.3) * (0.8 + r * 0.55);
    c.scale.set(w, 1.7 * scale, w); c.position.y = h * 0.42 + i * 0.95 * scale; c.castShadow = true; g.add(c);
  }
  return g;
}
const farRand = rng(77);
for (let i = 0; i < 46; i++) {
  const side = i % 3, x = side === 0 ? -17 - farRand() * 8 : side === 1 ? 17 + farRand() * 8 : (farRand() - 0.5) * 50;
  const z = side === 2 ? -11 - farRand() * 10 : (farRand() - 0.4) * 30;
  const t = makeTree(0.9 + farRand() * 0.5, 1.4 + farRand() * 1.1);
  t.position.set(x, 0, z);
  scene.add(t);
}
const FF = 64, ffSprites = [];
const ffRand = rng(5);
for (let i = 0; i < FF; i++) {
  const s = addSprite(scene, i % 5 === 0 ? 0xc4f1ff : 0xfff08a, 0.34, 0.8);
  s.userData = { ax: (ffRand() - 0.5) * 26, az: (ffRand() - 0.5) * 15, ph: ffRand() * 6.28, sp: 0.2 + ffRand() * 0.5, ay: 0.5 + ffRand() * 2.4 };
  ffSprites.push(s);
}

// Glade objects: trees, shrines, critters, coins, treehouse, players
const gladeGroup = new THREE.Group();
scene.add(gladeGroup);
const lightPool = [];
for (let i = 0; i < 8; i++) { const l = new THREE.PointLight(0xffb45a, 0, 10, 1.6); scene.add(l); lightPool.push(l); }
const vis = { shrines: [], critters: [], coins: [], house: null, players: [], tree: [] };

const CRIT_LOOK = {
  owl: { color: 0xb08968, asset: 'animal_owl', h: 0.9, bb: 0.55, marker: 0x7dd3fc },
  fox: { color: 0xea7a2e, asset: 'animal_fox', h: 0.85, bb: 0.68, marker: 0x7dd3fc },
  red_panda: { color: 0xc2410c, asset: 'anim_red_panda', h: 0.9, bb: 1.155, marker: 0x7dd3fc },
  sprite: { color: 0x86efac, asset: 'creature_forest_sprite', h: 0.8, bb: 0.78, marker: 0x7dd3fc }
};
// tiny mesh helper: geometry + color/material, placed under parent, shadow casting
function M(geo, col, parent, x, y, z) {
  const m = new THREE.Mesh(geo, col.isMaterial ? col : new THREE.MeshStandardMaterial({ color: col, roughness: 0.8 }));
  m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m;
}
function makeCritter(c) {
  const look = CRIT_LOOK[c.k] || CRIT_LOOK.fox, kind = P.critter_kinds[c.k] || P.critter_kinds.fox;
  const g = new THREE.Group(), fb = new THREE.Group(), inner = new THREE.Group(), holder = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: look.color, roughness: 0.8, emissive: look.color, emissiveIntensity: 0.12 });
  M(new THREE.SphereGeometry(0.34, 14, 10), mat, fb, 0, 0.38, 0).scale.set(1, 0.9, 1.2);
  M(new THREE.SphereGeometry(0.22, 12, 10), mat, fb, 0, 0.62, 0.3);
  [-1, 1].forEach(function (sx) { M(new THREE.ConeGeometry(0.08, 0.2, 6), mat, fb, sx * 0.13, 0.84, 0.28); });
  inner.add(fb); inner.add(holder); g.add(inner);
  holder.userData.fallback = fb;
  const mk = addSprite(g, look.marker, 0.7, 0.8); mk.position.y = 1.5;
  attachModel(holder, look.asset, { h: look.h, bb: look.bb, clips: { idle: ['idle'], walk: ['walk', 'float', 'hop'] } });
  Object.assign(g.userData, { inner: inner, marker: mk, holder: holder, fly: kind.fly || 0, ph: Math.random() * 6 });
  return g;
}
function makeShrine(s, i) {
  const g = new THREE.Group(), fire = new THREE.Group(), fb = new THREE.Group();
  g.position.set(s.x, 0, s.z);
  M(new THREE.TorusGeometry(0.75, 0.2, 8, 14), matStone, g, 0, 0.18, 0).rotation.x = Math.PI / 2;
  [0.5, -0.5].forEach(function (a) { const l = M(new THREE.CylinderGeometry(0.1, 0.1, 0.9, 6), matLog, g, 0, 0.2, 0); l.rotation.z = Math.PI / 2; l.rotation.y = a; });
  const wisp = addSprite(g, s.twin ? 0xc4b5fd : 0x7dd3fc, 0.9, 0.7); wisp.position.y = 1.5;
  fire.visible = false; fire.add(fb); g.add(fire); fire.userData.fallback = fb;
  M(new THREE.ConeGeometry(0.28, 0.8, 8), new THREE.MeshBasicMaterial({ color: 0xffa94d }), fb, 0, 0.6, 0);
  addSprite(fire, 0xff9a3c, 2.6, 0.55).position.y = 0.7;
  attachModel(fire, 'prop_campfire_cozy', { h: 0.95, bb: 0.75, clips: { idle: ['idle', 'flicker'] } });
  const disc = makeDisc(0xffb347, 0); g.add(disc);
  Object.assign(g.userData, { wisp: wisp, fire: fire, disc: disc });
  if (s.twin) { const tr = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.15, 40), new THREE.MeshBasicMaterial({ color: 0xc4b5fd, transparent: true, opacity: 0.5, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })); tr.rotation.x = -Math.PI / 2; tr.position.y = 0.07; g.add(tr); g.userData.twinRing = tr; }
  return g;
}
function makeCoin(c) {
  const g = new THREE.Group(), fb = new THREE.Group(), spin = new THREE.Group(), holder = new THREE.Group();
  M(new THREE.OctahedronGeometry(0.34), matGold, fb, 0, 0, 0);
  spin.add(fb); spin.add(holder); g.add(spin); holder.userData.fallback = fb; g.userData.spin = spin;
  attachModel(holder, 'plat_star_coin', { h: 0.7, bb: 0.8 });
  addSprite(g, 0xffe27a, 1.1, 0.5);
  g.position.set(c.x, 0.9, c.z);
  return g;
}
function makeHouse(h) {
  const g = new THREE.Group(), fb = new THREE.Group(), holder = new THREE.Group();
  M(new THREE.CylinderGeometry(0.8, 1.1, 3.4, 10), matBark, fb, 0, 1.7, 0);
  M(new THREE.BoxGeometry(2.4, 1.5, 2.2), 0x8b5e3c, fb, 0, 4.1, 0);
  M(new THREE.ConeGeometry(1.9, 1.2, 4), 0x9a3b3b, fb, 0, 5.4, 0).rotation.y = Math.PI / 4;
  g.add(fb); g.add(holder); holder.userData.fallback = fb;
  attachModel(holder, 'prop_treehouse_cozy', { h: 5.4, bb: 4 });
  const disc = makeDisc(0xffc66b, 0.28); disc.scale.setScalar((P.critter.home_r + 1.5) * 2); g.add(disc);
  g.userData.win = addSprite(g, 0xffd36b, 3.4, 0.6); g.userData.win.position.set(0, 3.6, 1.4);
  g.position.set(h.x, 0, h.z - 0.2);
  return g;
}
function makePlayer(s) {
  const col = s === 0 ? 0xf59e0b : 0x2dd4bf, g = new THREE.Group(), lantern = new THREE.Group(), fb = new THREE.Group();
  M(new THREE.CylinderGeometry(0.22, 0.42, 0.85, 12), col, g, 0, 0.45, 0);
  M(new THREE.SphereGeometry(0.27, 14, 10), 0xf5d0b0, g, 0, 1.1, 0);
  M(new THREE.ConeGeometry(0.3, 0.45, 12), col, g, 0, 1.38, 0);
  lantern.position.set(0.5, 0, 0.25); lantern.add(fb); g.add(lantern); lantern.userData.fallback = fb;
  M(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 6), matBark, fb, 0, 0.55, 0);
  M(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe08a }), fb, 0, 1.15, 0);
  const halo = addSprite(lantern, 0xffb347, 1.8, 0.6); halo.position.y = 1.15;
  attachModel(lantern, 'anim_cozy_lantern_sway', { h: 1.3, bb: 2.489, clips: { idle: ['idle'] } });
  const disc = makeDisc(0xffc266, 0.4); scene.add(disc);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.62, 28), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; g.add(ring);
  Object.assign(g.userData, { disc: disc, halo: halo, lantern: lantern });
  return g;
}
vis.players = [makePlayer(0), makePlayer(1)];
vis.players.forEach(function (v) { scene.add(v); });

function buildGlade() {
  while (gladeGroup.children.length) gladeGroup.remove(gladeGroup.children[0]);
  vis.shrines = []; vis.critters = []; vis.coins = [];
  game.trees.forEach(function (t) { const m = makeTree(t.r * 1.15, 1.0 + t.r * 0.45); m.position.set(t.x, 0, t.z); gladeGroup.add(m); });
  game.shrines.forEach(function (s, i) { const m = makeShrine(s, i); gladeGroup.add(m); vis.shrines.push(m); });
  game.critters.forEach(function (c) { const m = makeCritter(c); gladeGroup.add(m); vis.critters.push(m); });
  game.coins.forEach(function (c) { const m = makeCoin(c); gladeGroup.add(m); vis.coins.push(m); });
  const h = makeHouse(game.house); gladeGroup.add(h); vis.house = h;
}
let builtGlade = -1, builtTries = -1;

// HUD
const elTL = document.getElementById('hud-tl'), elScore = document.getElementById('score-box');
const elHint = document.getElementById('hint-box'), elSub = document.getElementById('sub-box'), elBanner = document.getElementById('banner');
const hudCache = {};
function setHtml(el, key, html) { if (hudCache[key] !== html) { hudCache[key] = html; el.innerHTML = html; } }
function fmtTime(t) { const s = Math.max(0, Math.ceil(t)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
function updateHud() {
  const g = game;
  setHtml(elTL, 'tl', '<b class="t">GLADE ' + (g.gi + 1) + '/' + P.glades.length + '</b><span class="s">' + g.G.name + '</span>');
  setHtml(elScore, 'sc', '<b class="t">SCORE ' + g.score + '</b><span class="s">' + (g.combo > 1 ? 'Chime combo x' + g.mult().toFixed(2) : 'Chime combo') + '</span>');
  setHtml(elHint, 'hint', g.hint);
  const pct = function (v) { return Math.round(v * 100) + '%'; };
  setHtml(elSub, 'sub', 'Fires ' + g.litCount() + '/' + g.shrines.length + ' | Friends ' + g.homeCount + '/' + g.critters.length + ' | Moon ' + fmtTime(g.timeLeft) + ' | Glow P1 ' + pct(g.pl[0].glow) + ' P2 ' + pct(g.pl[1].glow) + ' | Buddy ' + (g.aiOn ? 'ON' : 'off'));
  let b = '';
  if (g.phase === 'intro') b = '<h1>' + __TITLE__ + '</h1><p>' + __TAGLINE__ + '</p><p class="d">Press any key to start</p>';
  else if (g.phase === 'clear') b = '<h1>Glade ' + (g.gi + 1) + ' glows!</h1><p>All fires lit, all friends home. Score ' + g.score + '</p>';
  else if (g.phase === 'retry') b = '<h1>The moon is resting</h1><p>No worries, the fireflies will help you try this glade again.</p>';
  else if (g.phase === 'win') b = '<h1>The woods are glowing!</h1><p>Every friend is safe in the treehouse. Final score ' + g.finalScore + '</p><p class="d">Press R to play again</p>';
  if (hudCache.banner !== b) { hudCache.banner = b; elBanner.innerHTML = b; elBanner.style.display = b ? 'block' : 'none'; }
}

// Events -> sound + VFX
function handleEvents() {
  game.events.forEach(function (e) {
    if (e.t === 'shrine') {
      sfx(e.twin ? 'twin' : 'shrine', e.n + game.gi * 2); burst(e.x, 1.0, e.z, 0xffb347, e.twin ? 1.7 : 1.3, 18); bark('guide_celebrate');
      if (vis.shrines[e.i]) vis.shrines[e.i].userData.litAt = clockNow;
    } else if (e.t === 'home') { sfx('home', e.n + 2); burst(e.x, 1.0, e.z, 0xffe27a, 1.3, 16); bark('guide_follow'); }
    else if (e.t === 'wake') { sfx('wake'); burst(e.x, 0.8, e.z, 0x7dd3fc, 0.8, 8); }
    else if (e.t === 'sleepy') { sfx('sleepy'); }
    else if (e.t === 'coin') { sfx('coin', game.combo); burst(e.x, 1.0, e.z, 0xffe27a, 0.6, 8); }
    else if (e.t === 'flare') { sfx('flare'); burst(e.x, 1.2, e.z, 0xffd36b, 0.7, 6); }
    else if (e.t === 'dim') sfx('dim');
    else if (e.t === 'twin_wait') sfx('wait');
    else if (e.t === 'clear') { sfx('clear'); bark('guide_party_win'); for (let i = 0; i < 6; i++) burst((Math.random() - 0.5) * 18, 1.5, (Math.random() - 0.5) * 10, i % 2 ? 0xffb347 : 0x7dd3fc, 1.6, 14); }
    else if (e.t === 'retry') sfx('retry');
    else if (e.t === 'win') { sfx('clear'); bark('guide_party_win'); }
    else if (e.t === 'start') sfx('start');
  });
}

// Input: P1 WASD + Space, P2 Arrows + Enter, gamepads (0.20 deadzone), Tab = AI buddy, R = reset
function keyDown(code) {
  if (!keys[code]) {
    if (code === 'Space') actQ[0] = true;
    if (code === 'Enter' || code === 'NumpadEnter') actQ[1] = true;
    if (code === 'Tab') game.aiOn = !game.aiOn;
    if (code === 'KeyR') { game.reset(); }
  }
  keys[code] = true; anyInput = true;
}
function keyUp(code) { keys[code] = false; }
window.addEventListener('keydown', function (e) {
  if (e.code === 'Tab' || e.code === 'Space' || e.code.indexOf('Arrow') === 0) e.preventDefault();
  keyDown(e.code);
}, { passive: false });
window.addEventListener('keyup', function (e) { keyUp(e.code); });
window.addEventListener('blur', function () { Object.keys(keys).forEach(function (k) { keys[k] = false; }); });
const padPrev = [false, false];
function readPad(i) {
  const out = { mx: 0, mz: 0, act: false, any: false };
  try {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [], pad = pads && pads[i];
    if (pad && pad.connected) {
      const dz = function (v) { return Math.abs(v || 0) < 0.2 ? 0 : v; }, bt = function (n) { return !!(pad.buttons[n] && pad.buttons[n].pressed); };
      const a = bt(0);
      out.mx = dz(pad.axes[0]) + (bt(15) ? 1 : 0) - (bt(14) ? 1 : 0); out.mz = dz(pad.axes[1]) + (bt(13) ? 1 : 0) - (bt(12) ? 1 : 0);
      out.act = a && !padPrev[i]; padPrev[i] = a; out.any = !!(out.mx || out.mz || a);
    }
  } catch (e) { /* no gamepad */ }
  return out;
}
function readInputs() {
  const p1 = { mx: (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0), mz: (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0), act: actQ[0], any: anyInput };
  const p2 = { mx: (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0), mz: (keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0), act: actQ[1], any: false };
  const g1 = readPad(0), g2 = readPad(1);
  p1.mx += g1.mx; p1.mz += g1.mz; p1.act = p1.act || g1.act; p1.any = p1.any || g1.any;
  p2.mx += g2.mx; p2.mz += g2.mz; p2.act = p2.act || g2.act; p2.any = p2.any || g2.any;
  actQ[0] = false; actQ[1] = false; anyInput = false;
  p1.mx = Math.max(-1, Math.min(1, p1.mx)); p1.mz = Math.max(-1, Math.min(1, p1.mz));
  p2.mx = Math.max(-1, Math.min(1, p2.mx)); p2.mz = Math.max(-1, Math.min(1, p2.mz));
  return [p1, p2];
}

// Frame update
let clockNow = 0, lastT = performance.now();
const tmpV = new THREE.Vector3();
function syncVisuals(dt) {
  const g = game, t = clockNow;
  if (builtGlade !== g.gi || builtTries !== g.tries || (g.phase === 'intro' && g.clock < 0.1 && builtGlade !== 0)) { buildGlade(); builtGlade = g.gi; builtTries = g.tries; }
  let li = 0;
  const nextLight = function () { const L = lightPool[Math.min(li, lightPool.length - 1)]; li++; return L; };
  for (let s = 0; s < 2; s++) {
    const p = g.pl[s], v = vis.players[s], rad = g.radius(p);
    v.position.set(p.x, 0, p.z); v.rotation.y = p.face;
    const spd = Math.hypot(p.vx, p.vz);
    v.position.y = Math.abs(Math.sin(t * 9 + s)) * 0.07 * Math.min(1, spd / 3);
    v.userData.lantern.rotation.z = Math.sin(t * 1.7 + s) * 0.06;
    v.userData.disc.position.set(p.x, 0.05, p.z); v.userData.disc.scale.setScalar(rad * 2);
    v.userData.disc.material.opacity = 0.12 + 0.12 * p.glow;
    v.userData.halo.material.opacity = 0.25 + 0.5 * p.glow;
    const L = nextLight();
    L.position.set(p.x, 1.5, p.z); L.color.setHex(s === 0 ? 0xffb45a : 0xffc98a);
    L.intensity = 14 + 26 * p.glow + 16 * p.flare; L.distance = rad * 1.9 + 2;
  }
  const hl = nextLight(); hl.position.set(g.house.x, 3.6, g.house.z + 2.4); hl.intensity = 9 + 4 * g.homeCount; hl.distance = 10;
  vis.shrines.forEach(function (m, i) {
    const s = g.shrines[i], L = nextLight();
    const k = s.lit ? Math.min(1, (t - (m.userData.litAt === undefined ? t - 2 : m.userData.litAt)) / 0.6) : 0;
    m.userData.fire.visible = s.lit; m.userData.fire.scale.setScalar(s.lit ? 0.4 + 0.6 * k : 0.01);
    m.userData.wisp.visible = !s.lit; m.userData.wisp.position.y = 1.4 + Math.sin(t * 2 + i) * 0.15; m.userData.wisp.material.opacity = 0.45 + 0.35 * Math.sin(t * 3 + i);
    m.userData.disc.material.opacity = 0.34 * k; m.userData.disc.scale.setScalar(P.shrine.glow_r * 2);
    L.position.set(s.x, 1.3, s.z); L.intensity = s.lit ? (28 + Math.sin(t * 11 + i) * 3) * k : 0; L.distance = P.shrine.glow_r * 2.2; L.color.setHex(0xff9a3c);
    if (m.userData.twinRing) { const w = !s.lit && Math.max(s.pend[0], s.pend[1]) > t * 0 && (g.clock - Math.max(s.pend[0], s.pend[1])) < P.shrine.twin_window + 0.3; m.userData.twinRing.visible = !s.lit; m.userData.twinRing.scale.setScalar(P.shrine.twin_r * 0.55 + (w ? 0.15 * Math.sin(t * 14) : 0)); m.userData.twinRing.material.opacity = w ? 0.9 : 0.35; }
  });
  vis.critters.forEach(function (m, i) {
    const c = g.critters[i], inner = m.userData.inner, mk = m.userData.marker, ph = m.userData.ph;
    const moving = c.state === 'follow' || (c.state === 'home' && Math.hypot(c.x - m.position.x, c.z - m.position.z) > 0.04);
    const bob = moving ? Math.abs(Math.sin(t * 10 + ph)) * 0.16 : Math.sin(t * 2 + ph) * 0.03;
    m.position.set(c.x, m.userData.fly * 0.55 + bob, c.z);
    let dy = c.face - inner.rotation.y; while (dy > Math.PI) dy -= 6.2832; while (dy < -Math.PI) dy += 6.2832;
    inner.rotation.y += dy * Math.min(1, dt * 8);
    inner.rotation.z = c.state === 'idle' ? 0.12 : Math.sin(t * 10 + ph) * (moving ? 0.1 : 0.02);
    inner.scale.y = c.state === 'idle' ? 0.94 + Math.sin(t * 2 + ph) * 0.03 : 1;
    mk.position.y = 1.4 + Math.sin(t * 3 + ph) * 0.1;
    mk.material.color.setHex(c.state === 'idle' ? 0x7dd3fc : c.state === 'follow' ? 0xffb347 : 0xffe27a);
    mk.material.opacity = c.state === 'home' ? 0.35 : 0.55 + 0.3 * Math.sin(t * 4 + ph);
    playClip(m.userData.holder, moving ? 'walk' : 'idle');
  });
  vis.coins.forEach(function (m, i) {
    const c = g.coins[i]; m.visible = !c.got; m.userData.spin.rotation.y = t * 2.2; m.position.y = 0.9 + Math.sin(t * 2.4 + i) * 0.12;
  });
  for (let q = Math.min(li, lightPool.length); q < lightPool.length; q++) lightPool[q].intensity = 0;
  if (vis.house) { vis.house.userData.win.material.opacity = 0.4 + 0.12 * g.homeCount + 0.08 * Math.sin(t * 3); }
  ffSprites.forEach(function (s, i) {
    const u = s.userData, a = t * u.sp + u.ph;
    s.position.set(u.ax + Math.sin(a * 1.3) * 1.6, u.ay + Math.sin(a * 0.9) * 0.4, u.az + Math.cos(a) * 1.4);
    s.material.opacity = 0.2 + 0.7 * Math.max(0, Math.sin(t * 2.2 + u.ph * 3));
  });
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000)); lastT = now;
  clockNow += dt;
  const inputs = readInputs();
  game.step(dt, inputs);
  handleEvents();
  syncVisuals(dt);
  mixers.forEach(function (m) { m.update(dt); });
  updateFx(dt);
  const mx = (game.pl[0].x + game.pl[1].x) * 0.5;
  camera.position.set(camBase.x + mx * 0.12 + Math.sin(clockNow * 0.25) * 0.2, camBase.y + Math.sin(clockNow * 0.3) * 0.1, camBase.z);
  tmpV.set(camLook.x + mx * 0.1, camLook.y, camLook.z); camera.lookAt(tmpV);
  updateHud();
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);
`;

const MAIN_GD_A = String.raw`extends Node3D
## MIT License - Wishsmith
## Midnight Firefly Woods - Godot 4 target. Same rules, numbers and glade data as the web build.
## P1 (WASD + Space) and P2 (Arrows + Enter) carry lanterns, light campfire shrines and lead sleepy animals home.
const PARAMS_B64: String = "__PARAMS_B64__"
const GAME_TITLE: String = "__GAME_TITLE__"
const THEME_SKY: String = "__THEME_SKY__"
const THEME_GROUND: String = "__THEME_GROUND__"
const THEME_ACCENT: String = "__THEME_ACCENT__"
const CRIT_COL: Dictionary = {"owl": "#b08968", "fox": "#ea7a2e", "red_panda": "#c2410c", "sprite": "#86efac"}
const CRIT_ASSET: Dictionary = {"owl": "animal_owl", "fox": "animal_fox", "red_panda": "anim_red_panda", "sprite": "creature_forest_sprite"}
const CRIT_H: Dictionary = {"owl": 0.9, "fox": 0.85, "red_panda": 0.9, "sprite": 0.8}
const SCALE_HZ: Array = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98]
var P: Dictionary = {}
var glades: Array = []
var W: Dictionary = {}
var GL: Dictionary = {}
var SH: Dictionary = {}
var CR: Dictionary = {}
var CB: Dictionary = {}
var SC: Dictionary = {}
var KINDS: Dictionary = {}
var FACTS: Dictionary = {}
var FCYC: Array = []
var phase: String = "intro"
var phase_t: float = 0.0
var clock: float = 0.0
var score: int = 0
var score_start: int = 0
var final_score: int = 0
var gi: int = 0
var tries: int = 0
var time_left: float = 0.0
var combo: int = 0
var combo_t: float = 0.0
var home_count: int = 0
var G: Dictionary = {}
var shrines: Array = []
var critters: Array = []
var coins: Array = []
var trees: Array = []
var house: Dictionary = {}
var pl: Array = []
var events: Array = []
var hint: String = ""
var hint_t: float = 0.0
var hint_idx: int = 0
var human_last: Array = [-99.0, -99.0]
var ai_on: bool = true
var ai_t: Array = [0.0, 0.0]
var ai_press_t: Array = [0.0, 0.0]
var ai_goal: Array = [{}, {}]
var prev_act: Array = [false, false]
var prev_tab: bool = false
var prev_r: bool = false
var cam: Camera3D = null
var glade_root: Node3D = null
var hud_title: Label = null
var hud_score: Label = null
var hud_hint: Label = null
var hud_sub: Label = null
var hud_banner: Label = null
var fireflies: Array = []
var fx_list: Array = []
var glow_tex: GradientTexture2D = null
var chime_player: AudioStreamPlayer = null
var chime_gen: AudioStreamGenerator = null
var chime_voices: Array = []
var sfx: Node = null
var shake: float = 0.0
var _tmpl: Dictionary = {}
var _gltf_keep: Array = []
var built_gi: int = -1
var built_tries: int = -1
func _color(hex: String, fallback: Color) -> Color:
	if Color.html_is_valid(hex): return Color.html(hex)
	return fallback
func _f(d: Dictionary, key: String) -> float:
	return float(d[key])
func _ready() -> void:
	var raw: String = Marshalls.base64_to_utf8(PARAMS_B64)
	var parsed: Variant = JSON.parse_string(raw)
	if parsed is Dictionary: P = parsed
	glades = P["glades"] as Array
	W = P["world"] as Dictionary
	GL = P["glow"] as Dictionary
	SH = P["shrine"] as Dictionary
	CR = P["critter"] as Dictionary
	CB = P["combo"] as Dictionary
	SC = P["score"] as Dictionary
	KINDS = P["critter_kinds"] as Dictionary
	FACTS = P["facts"] as Dictionary
	FCYC = P["facts_cycle"] as Array
	if DisplayServer.get_name() != "headless" and not OS.has_feature("movie"):
		if ResourceLoader.exists("res://scripts/sfxr.gd"):
			var sfx_script: Variant = load("res://scripts/sfxr.gd")
			if sfx_script != null:
				sfx = sfx_script.new()
				add_child(sfx)
		chime_player = AudioStreamPlayer.new()
		chime_gen = AudioStreamGenerator.new()
		chime_gen.mix_rate = 22050.0
		chime_gen.buffer_length = 0.2
		chime_player.stream = chime_gen
		add_child(chime_player)
		chime_player.play()
	glow_tex = GradientTexture2D.new()
	var grad := Gradient.new()
	grad.colors = PackedColorArray([Color(1, 1, 1, 1), Color(1, 1, 1, 0.45), Color(1, 1, 1, 0.0)])
	grad.offsets = PackedFloat32Array([0.0, 0.45, 1.0])
	glow_tex.gradient = grad
	glow_tex.fill = GradientTexture2D.FILL_RADIAL
	glow_tex.fill_from = Vector2(0.5, 0.5)
	glow_tex.fill_to = Vector2(1.0, 0.5)
	glow_tex.width = 128
	glow_tex.height = 128
	_setup_environment()
	_build_decor()
	_build_hud()
	for s in range(2): pl.append(_make_player(s))
	_reset_game()
func _exit_tree() -> void:
	for k in _tmpl.keys():
		var n: Variant = _tmpl[k]
		if n is Node and is_instance_valid(n as Node) and (n as Node).get_parent() == null: (n as Node).free()
	_tmpl.clear()
	_gltf_keep.clear()
	chime_voices.clear()
	if chime_player != null and is_instance_valid(chime_player):
		chime_player.stop()
		chime_player.stream = null
		OS.delay_msec(120)
	chime_player = null
	chime_gen = null
	if is_instance_valid(sfx) and sfx.has_method("_exit_tree"): sfx.call("_exit_tree")
	if sfx != null and is_instance_valid(sfx):
		if sfx.get_parent() != null: sfx.get_parent().remove_child(sfx)
		sfx.free()
	sfx = null
	glow_tex = null
# Helpers: materials, meshes, bodies
func _mat(c: Color, rough: float) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = c
	m.roughness = rough
	return m
func _emit_mat(c: Color, energy: float) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = c
	m.emission_enabled = true
	m.emission = c
	m.emission_energy_multiplier = energy
	m.roughness = 0.4
	return m
func _glow_mat(c: Color, alpha: float) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = Color(c.r, c.g, c.b, alpha)
	m.albedo_texture = glow_tex
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	return m
## Every procedural mesh is decorative or airborne or recessed for the grounding checks, so it carries both metas.
func _mesh(parent: Node, mesh: Mesh, mat: Material, pos: Vector3) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = mat
	mi.position = pos
	mi.set_meta("allow_float", true)
	mi.set_meta("allow_buried", true)
	parent.add_child(mi)
	return mi
func _tag(n: Node) -> void:
	if n is MeshInstance3D:
		n.set_meta("allow_float", true)
		n.set_meta("allow_buried", true)
	for c in n.get_children(): _tag(c)
func _glow_disc(parent: Node, c: Color, alpha: float, diameter: float, y: float) -> MeshInstance3D:
	var q := QuadMesh.new()
	q.size = Vector2(1.0, 1.0)
	var mi: MeshInstance3D = _mesh(parent, q, _glow_mat(c, alpha), Vector3(0, y, 0))
	mi.rotation_degrees = Vector3(-90, 0, 0)
	mi.scale = Vector3(diameter, diameter, 1.0)
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return mi
func _cyl(parent: Node, r_top: float, r_bot: float, h: float, mat: Material, pos: Vector3) -> MeshInstance3D:
	var cm := CylinderMesh.new()
	cm.top_radius = r_top
	cm.bottom_radius = r_bot
	cm.height = h
	cm.radial_segments = 10
	cm.rings = 1
	return _mesh(parent, cm, mat, pos)
func _cone(parent: Node, r: float, h: float, mat: Material, pos: Vector3, seg: int) -> MeshInstance3D:
	var cm := CylinderMesh.new()
	cm.top_radius = 0.0
	cm.bottom_radius = r
	cm.height = h
	cm.radial_segments = seg
	return _mesh(parent, cm, mat, pos)
func _sphere(parent: Node, r: float, mat: Material, pos: Vector3) -> MeshInstance3D:
	var sm := SphereMesh.new()
	sm.radius = r
	sm.height = r * 2.0
	sm.radial_segments = 12
	sm.rings = 6
	return _mesh(parent, sm, mat, pos)
func _make_body(body_kind: String, shape: Shape3D, pos: Vector3) -> CollisionObject3D:
	var body: CollisionObject3D = null
	if body_kind == "character":
		var cb := CharacterBody3D.new()
		cb.motion_mode = CharacterBody3D.MOTION_MODE_FLOATING
		cb.collision_layer = 2
		cb.collision_mask = 1
		body = cb
	else:
		var sb := StaticBody3D.new()
		sb.collision_layer = 1
		sb.collision_mask = 0
		body = sb
	var cs := CollisionShape3D.new()
	cs.shape = shape
	body.add_child(cs)
	body.position = pos
	return body
func _omni(parent: Node, c: Color, energy: float, rng_m: float, pos: Vector3) -> OmniLight3D:
	var l := OmniLight3D.new()
	l.light_color = c
	l.light_energy = energy
	l.omni_range = rng_m
	l.position = pos
	parent.add_child(l)
	return l
# GLB loading (templates cached unparented, freed in _exit_tree). Only anim_* GLBs have clips.
func _template(id: String) -> Node3D:
	if _tmpl.has(id): return _tmpl[id] as Node3D
	_tmpl[id] = null
	var path: String = "res://assets/%s.glb" % id
	if not FileAccess.file_exists(path): return null
	var doc := GLTFDocument.new()
	var state := GLTFState.new()
	_gltf_keep.append(doc)
	_gltf_keep.append(state)
	if doc.append_from_file(ProjectSettings.globalize_path(path), state) != OK: return null
	var scn: Node = doc.generate_scene(state)
	if scn == null: return null
	if not (scn is Node3D):
		scn.free()
		return null
	_disable_physics(scn)
	var probe: Array = []
	_collect_aabb(scn, Transform3D.IDENTITY, probe)
	if probe.is_empty():
		# pantry GLBs ship physics bodies and the importer can drop the visual mesh: rebuild it from the parsed meshes
		for gn in state.get_nodes():
			var g: GLTFNode = gn
			if g.mesh >= 0 and g.mesh < state.get_meshes().size():
				var mi := MeshInstance3D.new()
				mi.mesh = (state.get_meshes()[g.mesh] as GLTFMesh).mesh.get_mesh()
				mi.transform = g.xform
				scn.add_child(mi)
	_tmpl[id] = scn
	return scn as Node3D
func _disable_physics(n: Node) -> void:
	if n is CollisionObject3D:
		var co: CollisionObject3D = n as CollisionObject3D
		co.collision_layer = 0
		co.collision_mask = 0
	for c in n.get_children(): _disable_physics(c)
func _collect_aabb(n: Node, xf: Transform3D, acc: Array) -> void:
	var cur: Transform3D = xf
	if n is Node3D: cur = xf * (n as Node3D).transform
	if n is MeshInstance3D:
		var bb: AABB = cur * (n as MeshInstance3D).get_aabb()
		if acc.is_empty(): acc.append(bb)
		else: acc[0] = (acc[0] as AABB).merge(bb)
	for c in n.get_children(): _collect_aabb(c, cur, acc)
func _find_ap(n: Node) -> AnimationPlayer:
	if n is AnimationPlayer: return n as AnimationPlayer
	for c in n.get_children():
		var r: AnimationPlayer = _find_ap(c)
		if r != null: return r
	return null
func _play_idle(ap: AnimationPlayer) -> void:
	if ap == null: return
	var pick: String = ""
	for a in ap.get_animation_list():
		var low: String = String(a).to_lower()
		if low == "idle" or (pick == "" and (low.contains("idle") or low.contains("flicker"))): pick = String(a)
	if pick == "" and ap.get_animation_list().size() > 0: pick = String(ap.get_animation_list()[0])
	if pick == "": return
	ap.get_animation(pick).loop_mode = Animation.LOOP_LINEAR
	ap.play(pick)
## Clones the cached GLB, scales to target height, grounds it at y = 0 under holder; returns false so the procedural fallback stays.
func _attach_glb(holder: Node3D, id: String, target_h: float) -> bool:
	var tmpl: Node3D = _template(id)
	if tmpl == null: return false
	var inst: Node3D = tmpl.duplicate() as Node3D
	if inst == null: return false
	var wrap := Node3D.new()
	wrap.add_child(inst)
	var acc: Array = []
	_collect_aabb(inst, Transform3D.IDENTITY, acc)
	if acc.is_empty():
		wrap.free()
		return false
	var bb: AABB = acc[0]
	if bb.size.y > 0.0001: inst.scale = Vector3.ONE * (target_h / bb.size.y)
	acc.clear()
	_collect_aabb(inst, Transform3D.IDENTITY, acc)
	var bb2: AABB = acc[0]
	inst.position = Vector3(-(bb2.position.x + bb2.size.x * 0.5), -bb2.position.y, -(bb2.position.z + bb2.size.z * 0.5))
	holder.add_child(wrap)
	_tag(wrap)
	_play_idle(_find_ap(inst))
	return true
# Environment, backdrop, HUD
func _setup_environment() -> void:
	if has_node("World"): return
	var we := WorldEnvironment.new()
	we.name = "World"
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	var sky := Sky.new()
	var sky_mat := ProceduralSkyMaterial.new()
	var skc: Color = _color(THEME_SKY, Color("#1b1646"))
	sky_mat.sky_top_color = skc.darkened(0.3)
	sky_mat.sky_horizon_color = skc.lerp(Color("#6d4aa8"), 0.55)
	sky_mat.ground_horizon_color = skc.lerp(Color("#6d4aa8"), 0.45)
	sky_mat.ground_bottom_color = skc.darkened(0.4)
	sky.sky_material = sky_mat
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color("#4b4fb0")
	env.ambient_light_energy = 0.5
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 1.12
	env.glow_enabled = true
	env.glow_intensity = 0.8
	env.fog_enabled = true
	env.fog_light_color = skc.lerp(Color("#3b2f7a"), 0.4)
	env.fog_density = 0.006
	we.environment = env
	add_child(we)
	var moon := DirectionalLight3D.new()
	moon.light_color = Color("#a9b8ff")
	moon.light_energy = 0.6
	moon.shadow_enabled = true
	add_child(moon)
	moon.rotation_degrees = Vector3(-62, 30, 0)
	cam = Camera3D.new()
	cam.fov = 48.0
	cam.current = true
	cam.position = Vector3(0, 18.5, 12.5)
	add_child(cam)
	cam.look_at(Vector3(0, 0, -1.0))
	var floor_body := _make_body("static", _box_shape(90.0, 1.0, 60.0), Vector3(0, -0.5, 0))
	floor_body.name = "Floor"
	add_child(floor_body)
	var fm := BoxMesh.new()
	fm.size = Vector3(90.0, 1.0, 60.0)
	_mesh(floor_body, fm, _mat(_color(THEME_GROUND, Color("#2d4a2b")), 0.96), Vector3.ZERO)
func _box_shape(sx: float, sy: float, sz: float) -> BoxShape3D:
	var b := BoxShape3D.new()
	b.size = Vector3(sx, sy, sz)
	return b
func _build_decor() -> void:
	var leaf: StandardMaterial3D = _mat(Color("#1f4d33"), 0.9)
	var bark: StandardMaterial3D = _mat(Color("#4a3322"), 0.95)
	for i in range(34):
		var rx: float = fposmod(sin(float(i) * 12.9898) * 43758.5, 1.0)
		var rz: float = fposmod(sin(float(i) * 78.233) * 24634.6, 1.0)
		var side: int = i % 3
		var x: float = (-17.0 - rx * 8.0) if side == 0 else ((17.0 + rx * 8.0) if side == 1 else (rx - 0.5) * 50.0)
		var z: float = (-11.0 - rz * 10.0) if side == 2 else (rz - 0.4) * 30.0
		var t := Node3D.new()
		t.position = Vector3(x, 0, z)
		t.scale = Vector3.ONE * (1.1 + rx * 0.9)
		add_child(t)
		_cyl(t, 0.3, 0.4, 2.2, bark, Vector3(0, 1.1, 0))
		_cone(t, 1.9, 4.0, leaf, Vector3(0, 3.6, 0), 9)
	for i3 in range(60):
		var ff := _sphere(self, 0.07, _emit_mat(Color("#fff08a"), 3.0), Vector3(0, 1.0, 0))
		ff.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		fireflies.append({"node": ff, "ax": (fposmod(sin(float(i3) * 4.1) * 999.0, 1.0) - 0.5) * 26.0, "az": (fposmod(sin(float(i3) * 7.7) * 777.0, 1.0) - 0.5) * 15.0, "ph": float(i3) * 0.7, "sp": 0.25 + float(i3 % 5) * 0.08, "ay": 0.6 + float(i3 % 7) * 0.3})
func _style(a: float) -> StyleBoxFlat:
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.06, 0.05, 0.16, a)
	sb.border_color = Color(0.98, 0.75, 0.14, 0.85)
	sb.set_border_width_all(2)
	sb.set_corner_radius_all(10)
	sb.content_margin_left = 10
	sb.content_margin_right = 10
	return sb
func _mk_label(size: int, col: Color, align: int, wrap: bool) -> Label:
	var l := Label.new()
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", col)
	l.add_theme_stylebox_override("normal", _style(0.84))
	l.horizontal_alignment = align as HorizontalAlignment
	l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	l.clip_text = not wrap
	if wrap: l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	return l
func _build_hud() -> void:
	if has_node("HudLayer"): return
	var layer := CanvasLayer.new()
	layer.name = "HudLayer"
	add_child(layer)
	hud_title = _mk_label(15, Color("#fde68a"), HORIZONTAL_ALIGNMENT_LEFT, false)
	hud_score = _mk_label(15, Color("#fde68a"), HORIZONTAL_ALIGNMENT_RIGHT, false)
	hud_hint = _mk_label(14, Color("#c7d2fe"), HORIZONTAL_ALIGNMENT_CENTER, true)
	hud_sub = _mk_label(14, Color("#fde68a"), HORIZONTAL_ALIGNMENT_CENTER, false)
	hud_banner = _mk_label(26, Color("#fff7ed"), HORIZONTAL_ALIGNMENT_CENTER, true)
	hud_banner.visible = false
	for l in [hud_title, hud_score, hud_hint, hud_sub, hud_banner]: layer.add_child(l)
	_layout_hud()
func _layout_hud() -> void:
	var raw_vs: Vector2 = get_viewport().get_visible_rect().size
	var vs: Vector2 = Vector2(maxf(raw_vs.x, 1280.0), maxf(raw_vs.y, 720.0))
	var sx: float = vs.x / 1280.0
	var sy: float = vs.y / 720.0
	hud_title.position = Vector2(12 * sx, 8 * sy)
	hud_score.position = Vector2(vs.x - 188 * sx, 8 * sy)
	hud_score.size = Vector2(176 * sx, 58 * sy)
	hud_title.size = Vector2(160 * sx, 58 * sy)
	hud_hint.position = Vector2(180 * sx, 8 * sy)
	hud_hint.size = Vector2(vs.x - 376 * sx, 58 * sy)
	hud_sub.position = Vector2(180 * sx, vs.y - 48 * sy)
	hud_sub.size = Vector2(vs.x - 420 * sx, 40 * sy)
	hud_banner.position = Vector2(vs.x * 0.2, vs.y * 0.3)
	hud_banner.size = Vector2(vs.x * 0.6, vs.y * 0.26)
`;

const MAIN_GD_B = String.raw`
# Players, glade building
func _make_player(s: int) -> Dictionary:
	var col: Color = Color("#f59e0b") if s == 0 else Color("#2dd4bf")
	var shape := CapsuleShape3D.new()
	shape.radius = 0.45
	shape.height = 1.2
	var body: CharacterBody3D = _make_body("character", shape, Vector3(0, 0.6, 0)) as CharacterBody3D
	body.name = "Player%d" % (s + 1)
	add_child(body)
	var vis := Node3D.new()
	vis.position = Vector3(0, -0.6, 0)
	body.add_child(vis)
	_cyl(vis, 0.22, 0.42, 0.85, _mat(col, 0.7), Vector3(0, 0.45, 0))
	_sphere(vis, 0.27, _mat(Color("#f5d0b0"), 0.7), Vector3(0, 1.1, 0))
	_cone(vis, 0.3, 0.45, _mat(col, 0.7), Vector3(0, 1.38, 0), 10)
	var lantern := Node3D.new()
	lantern.position = Vector3(0.5, 0, 0.25)
	vis.add_child(lantern)
	var fb := Node3D.new()
	lantern.add_child(fb)
	_cyl(fb, 0.03, 0.03, 1.1, _mat(Color("#4a3322"), 0.9), Vector3(0, 0.55, 0))
	_sphere(fb, 0.16, _emit_mat(Color("#ffe08a"), 3.0), Vector3(0, 1.15, 0))
	var light: OmniLight3D = _omni(lantern, Color("#ffb45a") if s == 0 else Color("#ffc98a"), 2.0, 6.0, Vector3(0, 1.3, 0))
	if _attach_glb(lantern, "anim_cozy_lantern_sway", 1.3): fb.visible = false
	var disc: MeshInstance3D = _glow_disc(self, Color("#ffc266"), 0.4, 6.0, 0.05)
	var ring := TorusMesh.new()
	ring.inner_radius = 0.5
	ring.outer_radius = 0.6
	_mesh(vis, ring, _emit_mat(col, 1.5), Vector3(0, 0.06, 0))
	return {"x": 0.0, "z": 0.0, "vx": 0.0, "vz": 0.0, "face": 0.0, "glow": 1.0, "flare": 0.0, "body": body, "vis": vis, "light": light, "disc": disc}
func _free_glade() -> void:
	if glade_root != null and is_instance_valid(glade_root):
		if glade_root.get_parent() != null: glade_root.get_parent().remove_child(glade_root)
		glade_root.free()
	glade_root = null
func _make_tree_node(r: float) -> Node3D:
	var t := Node3D.new()
	var sc: float = 1.0 + r * 0.45
	_cyl(t, 0.3 * r, 0.42 * r, 3.4 * sc * 0.55, _mat(Color("#4a3322"), 0.95), Vector3(0, 3.4 * sc * 0.275, 0))
	for k in range(3): _cone(t, (1.25 - float(k) * 0.3) * (0.8 + r * 0.55), 1.7 * sc, _mat(Color("#275c3a") if k % 2 == 0 else Color("#1f4d33"), 0.9), Vector3(0, 3.4 * sc * 0.42 + float(k) * 0.95 * sc + 0.4, 0), 9)
	return t
func _build_glade_visuals() -> void:
	_free_glade()
	glade_root = Node3D.new()
	glade_root.name = "Glade"
	add_child(glade_root)
	for tr in trees:
		var t: Dictionary = tr
		var node: Node3D = _make_tree_node(_f(t, "r"))
		node.position = Vector3(_f(t, "x"), 0, _f(t, "z"))
		glade_root.add_child(node)
		var cs := CylinderShape3D.new()
		cs.radius = _f(t, "r")
		cs.height = 3.0
		glade_root.add_child(_make_body("static", cs, Vector3(_f(t, "x"), 1.5, _f(t, "z"))))
	for sh in shrines:
		var s: Dictionary = sh
		var g := Node3D.new()
		g.position = Vector3(_f(s, "x"), 0, _f(s, "z"))
		glade_root.add_child(g)
		var rm := TorusMesh.new()
		rm.inner_radius = 0.55
		rm.outer_radius = 0.95
		_mesh(g, rm, _mat(Color("#6b7280"), 0.9), Vector3(0, 0.18, 0))
		_cyl(g, 0.1, 0.1, 0.9, _mat(Color("#5a3a22"), 0.9), Vector3(0, 0.2, 0)).rotation_degrees = Vector3(0, 0, 90)
		var wisp: MeshInstance3D = _sphere(g, 0.14, _emit_mat(Color("#c4b5fd") if bool(s["twin"]) else Color("#7dd3fc"), 2.5), Vector3(0, 1.5, 0))
		var fire := Node3D.new()
		fire.visible = false
		g.add_child(fire)
		var ffb := Node3D.new()
		fire.add_child(ffb)
		_cone(ffb, 0.28, 0.8, _emit_mat(Color("#ffa94d"), 3.0), Vector3(0, 0.6, 0), 8)
		if _attach_glb(fire, "prop_campfire_cozy", 0.95): ffb.visible = false
		var ring: MeshInstance3D = null
		if bool(s["twin"]):
			var tm := TorusMesh.new()
			tm.inner_radius = _f(SH, "twin_r") * 0.55
			tm.outer_radius = _f(SH, "twin_r") * 0.55 + 0.1
			ring = _mesh(g, tm, _emit_mat(Color("#c4b5fd"), 1.2), Vector3(0, 0.07, 0))
		s["node"] = g
		s["fire"] = fire
		s["wisp"] = wisp
		s["light"] = _omni(g, Color("#ff9a3c"), 0.0, _f(SH, "glow_r") * 1.4, Vector3(0, 1.3, 0))
		s["disc"] = _glow_disc(g, Color("#ffb347"), 0.0, _f(SH, "glow_r") * 2.0, 0.05)
		s["twin_ring"] = ring
		s["lit_at"] = -99.0
	for cr in critters:
		var c: Dictionary = cr
		var kd: String = String(c["k"])
		var cn := Node3D.new()
		cn.position = Vector3(_f(c, "x"), 0, _f(c, "z"))
		glade_root.add_child(cn)
		var inner := Node3D.new()
		cn.add_child(inner)
		var fb := Node3D.new()
		inner.add_child(fb)
		var cmat: StandardMaterial3D = _mat(_color(String(CRIT_COL.get(kd, "#ea7a2e")), Color("#ea7a2e")), 0.8)
		_sphere(fb, 0.34, cmat, Vector3(0, 0.38, 0)).scale = Vector3(1.0, 0.9, 1.2)
		_sphere(fb, 0.22, cmat, Vector3(0, 0.62, 0.3))
		if _attach_glb(inner, String(CRIT_ASSET.get(kd, "animal_fox")), float(CRIT_H.get(kd, 0.85))): fb.visible = false
		var mk_mat: StandardMaterial3D = _emit_mat(Color("#7dd3fc"), 2.5)
		c["node"] = cn
		c["inner"] = inner
		c["marker"] = _sphere(cn, 0.1, mk_mat, Vector3(0, 1.5, 0))
		c["mk_mat"] = mk_mat
		c["ph"] = float(glade_root.get_child_count()) * 0.9
		c["fly"] = float((KINDS.get(kd, {"fly": 0.0}) as Dictionary).get("fly", 0.0))
	for co in coins:
		var cd: Dictionary = co
		var n := Node3D.new()
		n.position = Vector3(_f(cd, "x"), 0.9, _f(cd, "z"))
		glade_root.add_child(n)
		var spin := Node3D.new()
		n.add_child(spin)
		var fb2 := Node3D.new()
		spin.add_child(fb2)
		_cyl(fb2, 0.34, 0.34, 0.1, _emit_mat(Color("#f5b73b"), 1.4), Vector3.ZERO).rotation_degrees = Vector3(90, 0, 0)
		if _attach_glb(spin, "plat_star_coin", 0.7): fb2.visible = false
		cd["node"] = n
		cd["spin"] = spin
	var hn := Node3D.new()
	hn.position = Vector3(_f(house, "x"), 0, _f(house, "z") - 0.2)
	glade_root.add_child(hn)
	var hfb := Node3D.new()
	hn.add_child(hfb)
	_cyl(hfb, 0.8, 1.1, 3.4, _mat(Color("#4a3322"), 0.95), Vector3(0, 1.7, 0))
	var hut := BoxMesh.new()
	hut.size = Vector3(2.4, 1.5, 2.2)
	_mesh(hfb, hut, _mat(Color("#8b5e3c"), 0.9), Vector3(0, 4.1, 0))
	_cone(hfb, 1.9, 1.2, _mat(Color("#9a3b3b"), 0.8), Vector3(0, 5.4, 0), 4)
	if _attach_glb(hn, "prop_treehouse_cozy", 5.4): hfb.visible = false
	house["light"] = _omni(hn, Color("#ffb45a"), 0.9, 10.0, Vector3(0, 3.6, 2.4))
	_glow_disc(hn, Color("#ffc66b"), 0.28, (_f(CR, "home_r") + 1.5) * 2.0, 0.05)
	_tag(glade_root)
	built_gi = gi
	built_tries = tries
# Rules (mirror of the web Game class)
func _reset_game() -> void:
	clock = 0.0
	events = []
	score = 0
	score_start = 0
	tries = 0
	phase = "intro"
	phase_t = 0.0
	human_last = [-99.0, -99.0]
	ai_t = [0.0, 0.0]
	ai_goal = [{}, {}]
	ai_press_t = [0.0, 0.0]
	combo = 0
	combo_t = 0.0
	final_score = 0
	hint = String(P["controls"])
	hint_t = 0.0
	hint_idx = 0
	_load_glade(0)
func _load_glade(i: int) -> void:
	gi = i
	G = glades[i] as Dictionary
	shrines = []
	for sv in (G["shrines"] as Array):
		var sd: Dictionary = sv
		shrines.append({"x": float(sd["x"]), "z": float(sd["z"]), "twin": bool(sd.get("twin", false)), "lit": false, "pend0": -99.0, "pend1": -99.0})
	critters = []
	for cv in (G["critters"] as Array):
		var cd: Dictionary = cv
		critters.append({"k": String(cd["k"]), "x": float(cd["x"]), "z": float(cd["z"]), "state": "idle", "leader": -1, "lit_t": 0.0, "slot": -1, "face": 0.0})
	coins = []
	for kv in (G.get("coins", []) as Array):
		var kd: Dictionary = kv
		coins.append({"x": float(kd["x"]), "z": float(kd["z"]), "got": false})
	trees = []
	for tv in (G.get("trees", []) as Array):
		var td: Dictionary = tv
		trees.append({"x": float(td["x"]), "z": float(td["z"]), "r": float(td["r"])})
	var th: Array = G["treehouse"] as Array
	house = {"x": float(th[0]), "z": float(th[1]), "r": 1.5}
	var starts: Array = [G["p1"], G["p2"]]
	for s in range(2):
		var p: Dictionary = pl[s]
		var st: Array = starts[s] as Array
		p["x"] = float(st[0])
		p["z"] = float(st[1])
		p["vx"] = 0.0
		p["vz"] = 0.0
		p["glow"] = _f(GL, "start")
		p["flare"] = 0.0
		(p["body"] as CharacterBody3D).position = Vector3(float(st[0]), 0.6, float(st[1]))
	time_left = float(G["time_limit"])
	home_count = 0
	combo = 0
	combo_t = 0.0
	score_start = score
	_build_glade_visuals()
func _set_phase(p: String) -> void:
	phase = p
	phase_t = 0.0
func _say(key: String) -> void:
	if FACTS.has(key):
		hint = String(FACTS[key])
		hint_t = _f(P, "hint_hold")
func _radius(p: Dictionary) -> float:
	return (_f(GL, "min_radius") + (_f(GL, "max_radius") - _f(GL, "min_radius")) * _f(p, "glow")) * (1.0 + _f(GL, "flare_boost") * _f(p, "flare"))
func _lit_count() -> int:
	var n: int = 0
	for sh in shrines:
		if bool((sh as Dictionary)["lit"]): n += 1
	return n
func _mult() -> float:
	return minf(_f(CB, "cap"), 1.0 + float(maxi(0, combo - 1)) * _f(CB, "step"))
func _award(base: float) -> int:
	if combo_t > 0.0: combo += 1
	else: combo = 1
	combo_t = _f(CB, "window")
	var gain: int = roundi(base * _mult())
	score += gain
	return gain
func _dist(ax: float, az: float, bx: float, bz: float) -> float:
	return Vector2(ax - bx, az - bz).length()
func _is_lit(x: float, z: float) -> bool:
	for s in range(2):
		var p: Dictionary = pl[s]
		if _dist(_f(p, "x"), _f(p, "z"), x, z) <= _radius(p) + 0.3: return true
	for sh in shrines:
		var d: Dictionary = sh
		if bool(d["lit"]) and _dist(_f(d, "x"), _f(d, "z"), x, z) <= _f(SH, "glow_r"): return true
	return _dist(_f(house, "x"), _f(house, "z"), x, z) <= _f(CR, "home_r") + 1.5
func _near_recharge(p: Dictionary) -> bool:
	for sh in shrines:
		var d: Dictionary = sh
		if bool(d["lit"]) and _dist(_f(d, "x"), _f(d, "z"), _f(p, "x"), _f(p, "z")) <= _f(SH, "press_r") + 1.2: return true
	return _dist(_f(house, "x"), _f(house, "z"), _f(p, "x"), _f(p, "z")) <= _f(CR, "home_r")
func _push_out(o: Dictionary, rr: float) -> void:
	for tr in trees:
		var t: Dictionary = tr
		var dx: float = _f(o, "x") - _f(t, "x")
		var dz: float = _f(o, "z") - _f(t, "z")
		var d: float = Vector2(dx, dz).length()
		var m: float = _f(t, "r") + rr
		if d < m:
			if d > 0.0001:
				o["x"] = _f(t, "x") + dx / d * m
				o["z"] = _f(t, "z") + dz / d * m
			else: o["x"] = _f(t, "x") + m
	var hx: float = _f(o, "x") - _f(house, "x")
	var hz: float = _f(o, "z") - _f(house, "z")
	var hd: float = Vector2(hx, hz).length()
	var hm: float = _f(house, "r") + rr
	if hd < hm and hd > 0.0001:
		o["x"] = _f(house, "x") + hx / hd * hm
		o["z"] = _f(house, "z") + hz / hd * hm
	o["x"] = clampf(_f(o, "x"), -_f(W, "hx"), _f(W, "hx"))
	o["z"] = clampf(_f(o, "z"), -_f(W, "hz"), _f(W, "hz"))
func _move_player(s: int, inp: Dictionary, dt: float) -> void:
	var p: Dictionary = pl[s]
	var mx: float = float(inp["mx"])
	var mz: float = float(inp["mz"])
	var ln: float = Vector2(mx, mz).length()
	if ln > 1.0:
		mx /= ln
		mz /= ln
	var k: float = minf(1.0, _f(P, "accel") * dt)
	p["vx"] = _f(p, "vx") + (mx * _f(P, "speed") - _f(p, "vx")) * k
	p["vz"] = _f(p, "vz") + (mz * _f(P, "speed") - _f(p, "vz")) * k
	var body: CharacterBody3D = p["body"] as CharacterBody3D
	body.velocity = Vector3(_f(p, "vx"), 0.0, _f(p, "vz"))
	body.move_and_slide()
	p["x"] = body.position.x
	p["z"] = body.position.z
	_push_out(p, _f(P, "player_r"))
	body.position = Vector3(_f(p, "x"), 0.6, _f(p, "z"))
	if Vector2(_f(p, "vx"), _f(p, "vz")).length() > 0.3: p["face"] = atan2(_f(p, "vx"), _f(p, "vz"))
func _sim(dt0: float, ins_in: Array) -> void:
	var dt: float = minf(dt0, 0.05)
	clock += dt
	events = []
	var ins: Array = [ins_in[0], ins_in[1]]
	var any: bool = false
	for s in range(2):
		if bool((ins[s] as Dictionary)["has"]):
			human_last[s] = clock
			any = true
	if ai_on and clock - float(human_last[1]) > _f(P, "ai_free_lock"): ins[1] = _ai_input(dt, 1)
	if phase == "intro":
		phase_t += dt
		if any or phase_t > _f(P, "intro_auto"):
			_set_phase("play")
			events.append({"t": "start"})
			hint = String(P["controls"])
			hint_t = _f(P, "hint_hold")
	_move_player(0, ins[0] as Dictionary, dt)
	_move_player(1, ins[1] as Dictionary, dt)
	if phase == "play": _play_step(dt, ins)
	elif phase == "clear":
		phase_t += dt
		if phase_t > _f(P, "clear_delay"):
			if gi + 1 < glades.size():
				_load_glade(gi + 1)
				_set_phase("play")
				hint = String(G["tip"])
				hint_t = _f(P, "hint_hold")
				events.append({"t": "start"})
			else:
				final_score = score
				_set_phase("win")
				events.append({"t": "win"})
	elif phase == "retry":
		phase_t += dt
		if phase_t > _f(P, "retry_delay"):
			score = score_start
			tries += 1
			_load_glade(gi)
			_set_phase("play")
			hint = String(G["tip"])
			hint_t = _f(P, "hint_hold")
			events.append({"t": "start"})
	elif phase == "win":
		phase_t += dt
		if phase_t > _f(P, "win_delay"): _reset_game()
func _play_step(dt: float, ins: Array) -> void:
	time_left -= dt
	if combo_t > 0.0:
		combo_t -= dt
		if combo_t <= 0.0: combo = 0
	for s in range(2):
		var p: Dictionary = pl[s]
		var moving: bool = Vector2(_f(p, "vx"), _f(p, "vz")).length() > 0.5
		var g: float = _f(p, "glow")
		g -= (_f(GL, "drain_move") if moving else _f(GL, "drain_idle")) * dt
		if _near_recharge(p): g += _f(GL, "recharge") * dt
		p["glow"] = clampf(g, 0.0, 1.0)
		p["flare"] = maxf(0.0, _f(p, "flare") - dt / _f(GL, "flare_time"))
		if bool((ins[s] as Dictionary)["act"]): _do_action(s)
	_update_critters(dt)
	for i in range(coins.size()):
		var c: Dictionary = coins[i]
		if bool(c["got"]): continue
		for s2 in range(2):
			var p2: Dictionary = pl[s2]
			if _dist(_f(p2, "x"), _f(p2, "z"), _f(c, "x"), _f(c, "z")) < _f(P, "player_r") + 0.7:
				c["got"] = true
				var gain: int = _award(_f(SC, "coin"))
				for q in range(2): (pl[q] as Dictionary)["glow"] = minf(1.0, _f(pl[q] as Dictionary, "glow") + _f(GL, "coin") * 0.5)
				events.append({"t": "coin", "x": c["x"], "z": c["z"], "i": i, "gain": gain})
				break
	hint_t -= dt
	if hint_t <= 0.0:
		hint_idx = (hint_idx + 1) % (FCYC.size() + 1)
		if hint_idx == 0: hint = String(G["tip"])
		else: hint = String(FACTS.get(String(FCYC[hint_idx - 1]), G["tip"]))
		hint_t = _f(P, "hint_period")
	if _lit_count() == shrines.size() and home_count == critters.size():
		var avg: float = (_f(pl[0] as Dictionary, "glow") + _f(pl[1] as Dictionary, "glow")) / 2.0
		var bonus: int = roundi(_f(SC, "clear")) + roundi(maxf(0.0, time_left) * _f(SC, "time_per_s")) + roundi(avg * _f(SC, "glow_bonus"))
		score += bonus
		_set_phase("clear")
		events.append({"t": "clear", "bonus": bonus, "last": gi + 1 >= glades.size()})
		var stem: String = String(G.get("stem", ""))
		if FACTS.has(stem): hint = String(FACTS[stem])
		hint_t = _f(P, "hint_hold")
	elif time_left <= 0.0:
		time_left = 0.0
		_set_phase("retry")
		events.append({"t": "retry"})
		hint = "The moon went behind a cloud. Rest a moment, then try this glade again!"
		hint_t = 99.0
func _do_action(s: int) -> void:
	var p: Dictionary = pl[s]
	var cost: float = _f(GL, "cost")
	var best: int = -1
	var bd: float = 1000000.0
	for i in range(shrines.size()):
		var sh: Dictionary = shrines[i]
		if bool(sh["lit"]): continue
		var d: float = _dist(_f(sh, "x"), _f(sh, "z"), _f(p, "x"), _f(p, "z"))
		if d <= _f(SH, "press_r") and d < bd:
			best = i
			bd = d
	if best >= 0:
		var shr: Dictionary = shrines[best]
		if _f(p, "glow") < cost:
			events.append({"t": "dim", "s": s})
			_say("low")
			return
		if not bool(shr["twin"]):
			_light_shrine(best, [s])
			return
		shr["pend%d" % s] = clock
		var o: int = 1 - s
		var op: Dictionary = pl[o]
		if clock - _f(shr, "pend%d" % o) <= _f(SH, "twin_window") and _dist(_f(op, "x"), _f(op, "z"), _f(shr, "x"), _f(shr, "z")) <= _f(SH, "twin_r") and _f(op, "glow") >= cost: _light_shrine(best, [0, 1])
		else: events.append({"t": "twin_wait", "x": shr["x"], "z": shr["z"], "i": best})
	elif _f(p, "glow") > _f(GL, "flare_cost"):
		p["flare"] = 1.0
		p["glow"] = _f(p, "glow") - _f(GL, "flare_cost")
		events.append({"t": "flare", "s": s, "x": p["x"], "z": p["z"]})
func _light_shrine(i: int, who: Array) -> void:
	var sh: Dictionary = shrines[i]
	sh["lit"] = true
	sh["lit_at"] = clock
	for w in who:
		var pw: Dictionary = pl[int(w)]
		pw["glow"] = maxf(0.0, _f(pw, "glow") - _f(GL, "cost"))
	var gain: int = _award(_f(SC, "twin") if who.size() > 1 else _f(SC, "shrine"))
	events.append({"t": "shrine", "x": sh["x"], "z": sh["z"], "i": i, "n": _lit_count(), "gain": gain, "twin": who.size() > 1})
	_say("light")
func _followers(s: int) -> int:
	var n: int = 0
	for cr in critters:
		var c: Dictionary = cr
		if String(c["state"]) == "follow" and int(c["leader"]) == s: n += 1
	return n
func _home_spot(slot: int) -> Vector2:
	var n: int = maxi(2, critters.size())
	var a: float = PI * (0.12 + 0.76 * float(slot) / float(n - 1))
	return Vector2(_f(house, "x") + cos(a) * 2.9, _f(house, "z") + 1.6 + sin(a) * 1.5)
func _update_critters(dt: float) -> void:
	var rank: Array = [0, 0]
	var counts: Array = [_followers(0), _followers(1)]
	for i in range(critters.size()):
		var c: Dictionary = critters[i]
		var kind: Dictionary = KINDS.get(String(c["k"]), KINDS["fox"]) as Dictionary
		var st: String = String(c["state"])
		if st == "idle":
			for s in range(2):
				var p: Dictionary = pl[s]
				if int(counts[s]) >= int(CR["max_followers"]): continue
				if _dist(_f(p, "x"), _f(p, "z"), _f(c, "x"), _f(c, "z")) <= _radius(p) * _f(CR, "wake_scale"):
					c["state"] = "follow"
					c["leader"] = s
					c["lit_t"] = 0.0
					counts[s] = int(counts[s]) + 1
					events.append({"t": "wake", "x": c["x"], "z": c["z"], "k": c["k"], "i": i})
					_say(String(c["k"]))
					break
		elif st == "follow":
			var lead: int = int(c["leader"])
			var L: Dictionary = pl[lead]
			if _is_lit(_f(c, "x"), _f(c, "z")): c["lit_t"] = 0.0
			else: c["lit_t"] = _f(c, "lit_t") + dt
			if _f(c, "lit_t") > _f(CR, "lose_after"):
				c["state"] = "idle"
				c["leader"] = -1
				events.append({"t": "sleepy", "x": c["x"], "z": c["z"], "k": c["k"], "i": i})
				continue
			var gap: float = _f(CR, "follow_gap") * (1.0 + float(rank[lead]) * 0.85)
			rank[lead] = int(rank[lead]) + 1
			var dx: float = _f(L, "x") - _f(c, "x")
			var dz: float = _f(L, "z") - _f(c, "z")
			var d: float = Vector2(dx, dz).length()
			if d > gap:
				var sp: float = minf(_f(kind, "speed"), 1.5 + (d - gap) * 3.0)
				var stp: float = minf(sp * dt, d - gap)
				c["x"] = _f(c, "x") + dx / d * stp
				c["z"] = _f(c, "z") + dz / d * stp
				c["face"] = atan2(dx, dz)
			_push_out(c, 0.3)
			if _dist(_f(house, "x"), _f(house, "z"), _f(c, "x"), _f(c, "z")) < _f(CR, "home_r") or _dist(_f(house, "x"), _f(house, "z"), _f(L, "x"), _f(L, "z")) < _f(CR, "home_r"):
				c["state"] = "home"
				c["slot"] = home_count
				home_count += 1
				c["leader"] = -1
				var gain: int = _award(_f(SC, "critter"))
				for q in range(2): (pl[q] as Dictionary)["glow"] = minf(1.0, _f(pl[q] as Dictionary, "glow") + _f(GL, "home"))
				events.append({"t": "home", "x": c["x"], "z": c["z"], "k": c["k"], "i": i, "n": home_count, "gain": gain})
		elif st == "home":
			var hs: Vector2 = _home_spot(int(c["slot"]))
			var hdx: float = hs.x - _f(c, "x")
			var hdz: float = hs.y - _f(c, "z")
			var hd: float = Vector2(hdx, hdz).length()
			if hd > 0.05:
				var hstp: float = minf(_f(kind, "speed") * dt, hd)
				c["x"] = _f(c, "x") + hdx / hd * hstp
				c["z"] = _f(c, "z") + hdz / hd * hstp
				c["face"] = atan2(hdx, hdz)
`;

const MAIN_GD_C = String.raw`
# AI buddy (slot 1)
func _nearest(list: Array, want: String) -> Dictionary:
	var best: Dictionary = {}
	var bd: float = 1000000.0
	var p: Dictionary = pl[1]
	for i in range(list.size()):
		var o: Dictionary = list[i]
		if want == "lit" and not bool(o["lit"]): continue
		if want == "unlit" and bool(o["lit"]): continue
		if want == "unlit_ready":
			if bool(o["lit"]): continue
			if bool(o["twin"]) and _dist(_f(pl[0] as Dictionary, "x"), _f(pl[0] as Dictionary, "z"), _f(o, "x"), _f(o, "z")) > _f(SH, "twin_r") * 1.5: continue
		if want == "idle" and String(o["state"]) != "idle": continue
		if want == "coin" and bool(o["got"]): continue
		var d: float = _dist(_f(o, "x"), _f(o, "z"), _f(p, "x"), _f(p, "z"))
		if d < bd:
			bd = d
			best = {"x": o["x"], "z": o["z"], "i": i, "d": d}
	return best
func _pick_goal(s: int) -> Dictionary:
	var p: Dictionary = pl[s]
	var hx: float = _f(house, "x")
	var hz: float = _f(house, "z")
	if _f(p, "glow") < 0.22:
		var sh: Dictionary = _nearest(shrines, "lit")
		if not sh.is_empty() and float(sh["d"]) < _dist(hx, hz, _f(p, "x"), _f(p, "z")): return {"kind": "rest", "x": sh["x"], "z": sh["z"], "stop": 1.1, "i": -1}
		return {"kind": "rest", "x": hx, "z": hz + 2.2, "stop": 1.2, "i": -1}
	if _followers(s) > 0: return {"kind": "home", "x": hx, "z": hz + 1.2, "stop": 0.3, "i": -1}
	var un: Dictionary = _nearest(shrines, "unlit_ready")
	if not un.is_empty(): return {"kind": "shrine", "x": un["x"], "z": un["z"], "stop": 1.0, "i": un["i"]}
	var cr: Dictionary = _nearest(critters, "idle")
	if not cr.is_empty(): return {"kind": "critter", "x": cr["x"], "z": cr["z"], "stop": maxf(0.9, _radius(p) * 0.45), "i": -1}
	var co: Dictionary = _nearest(coins, "coin")
	if not co.is_empty(): return {"kind": "coin", "x": co["x"], "z": co["z"], "stop": 0.2, "i": -1}
	var tw: Dictionary = _nearest(shrines, "unlit")
	if not tw.is_empty(): return {"kind": "shrine", "x": tw["x"], "z": tw["z"], "stop": 1.0, "i": tw["i"]}
	return {"kind": "home", "x": hx, "z": hz + 2.4, "stop": 1.2, "i": -1}
func _ai_input(dt: float, s: int) -> Dictionary:
	var out: Dictionary = {"mx": 0.0, "mz": 0.0, "act": false, "has": false}
	if phase != "play": return out
	var p: Dictionary = pl[s]
	ai_t[s] = float(ai_t[s]) - dt
	ai_press_t[s] = float(ai_press_t[s]) - dt
	if float(ai_t[s]) <= 0.0 or (ai_goal[s] as Dictionary).is_empty():
		ai_t[s] = 0.3
		ai_goal[s] = _pick_goal(s)
	var goal: Dictionary = ai_goal[s] as Dictionary
	var gx: float = float(goal["x"])
	var gz: float = float(goal["z"])
	var dx: float = gx - _f(p, "x")
	var dz: float = gz - _f(p, "z")
	var d: float = Vector2(dx, dz).length()
	if d > float(goal["stop"]):
		dx /= d
		dz /= d
		var ax: float = dx
		var az: float = dz
		for tr in trees:
			var t: Dictionary = tr
			var ox: float = _f(t, "x") - _f(p, "x")
			var oz: float = _f(t, "z") - _f(p, "z")
			var od: float = Vector2(ox, oz).length()
			if od < _f(t, "r") + 1.5 and ox * dx + oz * dz > 0.0:
				var side: float = -1.0 if dx * oz - dz * ox >= 0.0 else 1.0
				ax += -dz * side * 1.4
				az += dx * side * 1.4
		var n: float = maxf(0.0001, Vector2(ax, az).length())
		out["mx"] = ax / n
		out["mz"] = az / n
	if String(goal["kind"]) == "shrine" and d <= _f(SH, "press_r") * 0.85 and float(ai_press_t[s]) <= 0.0:
		var idx: int = int(goal["i"])
		if idx >= 0 and idx < shrines.size():
			var shr: Dictionary = shrines[idx]
			var op: Dictionary = pl[1 - s]
			if not bool(shr["lit"]) and _f(p, "glow") >= _f(GL, "cost") and (not bool(shr["twin"]) or _dist(_f(op, "x"), _f(op, "z"), _f(shr, "x"), _f(shr, "z")) <= _f(SH, "twin_r")):
				out["act"] = true
				ai_press_t[s] = _f(P, "ai_press")
	return out
# Input (P1: WASD + Space, P2: arrows + Enter, gamepads, Tab = AI buddy, R = reset)
func _read_human(s: int) -> Dictionary:
	var ax: float = 0.0
	var ay: float = 0.0
	var act_now: bool = false
	if s == 0:
		var l: bool = Input.is_key_pressed(KEY_A) or (Input.is_action_pressed("move_left") and not Input.is_key_pressed(KEY_LEFT))
		var r: bool = Input.is_key_pressed(KEY_D) or (Input.is_action_pressed("move_right") and not Input.is_key_pressed(KEY_RIGHT))
		var u: bool = Input.is_key_pressed(KEY_W) or (Input.is_action_pressed("move_forward") and not Input.is_key_pressed(KEY_UP))
		var d: bool = Input.is_key_pressed(KEY_S) or (Input.is_action_pressed("move_back") and not Input.is_key_pressed(KEY_DOWN))
		ax = (1.0 if r else 0.0) - (1.0 if l else 0.0)
		ay = (1.0 if d else 0.0) - (1.0 if u else 0.0)
		act_now = Input.is_key_pressed(KEY_SPACE) or Input.is_action_pressed("jump")
	else:
		ax = (1.0 if Input.is_key_pressed(KEY_RIGHT) else 0.0) - (1.0 if Input.is_key_pressed(KEY_LEFT) else 0.0)
		ay = (1.0 if Input.is_key_pressed(KEY_DOWN) else 0.0) - (1.0 if Input.is_key_pressed(KEY_UP) else 0.0)
		act_now = Input.is_key_pressed(KEY_ENTER) or Input.is_key_pressed(KEY_KP_ENTER)
	for dev in Input.get_connected_joypads():
		if int(dev) % 2 != s: continue
		ax += Input.get_joy_axis(dev, JOY_AXIS_LEFT_X) if absf(Input.get_joy_axis(dev, JOY_AXIS_LEFT_X)) >= 0.2 else 0.0
		ay += Input.get_joy_axis(dev, JOY_AXIS_LEFT_Y) if absf(Input.get_joy_axis(dev, JOY_AXIS_LEFT_Y)) >= 0.2 else 0.0
		if Input.is_joy_button_pressed(dev, JOY_BUTTON_A): act_now = true
	ax = clampf(ax, -1.0, 1.0)
	ay = clampf(ay, -1.0, 1.0)
	var act_edge: bool = act_now and not bool(prev_act[s])
	prev_act[s] = act_now
	var has: bool = absf(ax) + absf(ay) > 0.01 or act_edge
	return {"mx": ax, "mz": ay, "act": act_edge, "has": has}
func _physics_process(delta: float) -> void:
	if pl.size() < 2: return
	var tab_now: bool = Input.is_key_pressed(KEY_TAB)
	if tab_now and not prev_tab: ai_on = not ai_on
	prev_tab = tab_now
	var r_now: bool = Input.is_key_pressed(KEY_R)
	if r_now and not prev_r: _reset_game()
	prev_r = r_now
	_sim(delta, [_read_human(0), _read_human(1)])
	_handle_events()
# Events, chime audio, VFX
func _bell(freq: float, vol: float, delay: float) -> void:
	if chime_player == null: return
	if chime_voices.size() > 12: chime_voices.pop_front()
	chime_voices.append({"f": freq, "v": vol, "t": -delay})
func _sfx(kind_name: String) -> void:
	if is_instance_valid(sfx) and sfx.has_method("play_sfx"): sfx.call("play_sfx", kind_name)
func _burst(pos: Vector3, c: Color, size: float) -> void:
	var m := _glow_disc(self, c, 0.9, 1.0, 0.1)
	m.position = Vector3(pos.x, 0.12, pos.z)
	fx_list.append({"node": m, "t": 0.0, "size": size * 2.0})
func _chord(n: int, steps: Array, vol: float, gap: float) -> void:
	for k in range(steps.size()): _bell(float(SCALE_HZ[(n + int(steps[k])) % SCALE_HZ.size()]), vol, float(k) * gap)
func _handle_events() -> void:
	for ev in events:
		var e: Dictionary = ev
		var t: String = String(e["t"])
		if t == "shrine":
			_chord(int(e["n"]) + gi * 2, [0, 2, 4], 0.12, 0.12)
			_burst(Vector3(float(e["x"]), 0, float(e["z"])), Color("#ffb347"), 1.6 if bool(e["twin"]) else 1.2)
			shake = 0.15
		elif t == "home":
			_chord(int(e["n"]) + 2, [0, 3], 0.13, 0.14)
			_burst(Vector3(float(e["x"]), 0, float(e["z"])), Color("#ffe27a"), 1.2)
		elif t == "wake":
			_bell(440.0, 0.06, 0.0)
			_burst(Vector3(float(e["x"]), 0, float(e["z"])), Color("#7dd3fc"), 0.8)
		elif t == "coin":
			_sfx("coin")
			_bell(1046.5 + float(combo) * 40.0, 0.07, 0.0)
		elif t == "flare": _bell(880.0, 0.05, 0.0)
		elif t == "dim": _bell(220.0, 0.05, 0.0)
		elif t == "twin_wait": _bell(392.0, 0.07, 0.0)
		elif t == "clear" or t == "win":
			_chord(0, [0, 2, 4, 5, 7], 0.12, 0.16)
			_sfx("victory")
		elif t == "retry": _chord(0, [4, 3, 1, 0], 0.08, 0.24)
		elif t == "start": _chord(0, [0, 2], 0.1, 0.15)
func _fill_chime() -> void:
	if chime_player == null or not chime_player.playing: return
	var pb: AudioStreamGeneratorPlayback = chime_player.get_stream_playback() as AudioStreamGeneratorPlayback
	if pb == null: return
	var frames: int = pb.get_frames_available()
	var sr: float = chime_gen.mix_rate
	var dt: float = 1.0 / sr
	for _i in range(frames):
		var s: float = 0.0
		for v in chime_voices:
			var d: Dictionary = v
			var t: float = float(d["t"])
			if t >= 0.0:
				var f: float = float(d["f"])
				var env: float = exp(-t * 3.0)
				s += float(d["v"]) * env * (sin(TAU * f * t) + 0.28 * sin(TAU * f * 2.76 * t))
			d["t"] = t + dt
		pb.push_frame(Vector2(s, s))
	var keep: Array = []
	for v2 in chime_voices:
		if float((v2 as Dictionary)["t"]) < 1.8: keep.append(v2)
	chime_voices = keep
# Visual sync + HUD
func _fmt_time(t: float) -> String:
	var s: int = maxi(0, ceili(t))
	return "%d:%02d" % [s / 60, s % 60]
func _banner_text() -> String:
	if phase == "intro": return "%s\nPress any key to start" % GAME_TITLE
	if phase == "clear": return "Glade %d glows!\nAll fires lit, all friends home. Score %d" % [gi + 1, score]
	if phase == "retry": return "The moon is resting\nNo worries, the fireflies will help you try again."
	if phase == "win": return "The woods are glowing!\nEvery friend is safe in the treehouse. Final score %d\nPress R to play again" % final_score
	return ""
func _update_hud() -> void:
	_layout_hud()
	var raw_vs: Vector2 = get_viewport().get_visible_rect().size
	var vs: Vector2 = Vector2(maxf(raw_vs.x, 1280.0), maxf(raw_vs.y, 720.0))
	hud_banner.size = Vector2(vs.x * 0.6, vs.y * 0.26)
	hud_title.text = "GLADE %d/%d\n%s" % [gi + 1, glades.size(), String(G["name"])]
	var cmb: String = "Chime combo x%.2f" % _mult() if combo > 1 else "Chime combo"
	hud_score.text = "SCORE %d\n%s" % [score, cmb]
	hud_hint.text = hint
	hud_sub.text = "Fires %d/%d | Friends %d/%d | Moon %s | Glow P1 %d%% P2 %d%% | Buddy %s" % [_lit_count(), shrines.size(), home_count, critters.size(), _fmt_time(time_left), roundi(_f(pl[0] as Dictionary, "glow") * 100.0), roundi(_f(pl[1] as Dictionary, "glow") * 100.0), "ON" if ai_on else "off"]
	var bt: String = _banner_text()
	hud_banner.text = bt
	hud_banner.visible = bt != ""
func _process(delta: float) -> void:
	if pl.size() < 2 or cam == null: return
	var t: float = clock
	if built_gi != gi or built_tries != tries: _build_glade_visuals()
	for s in range(2):
		var p: Dictionary = pl[s]
		var vis: Node3D = p["vis"] as Node3D
		vis.rotation.y = _f(p, "face")
		var spd: float = Vector2(_f(p, "vx"), _f(p, "vz")).length()
		vis.position.y = -0.6 + absf(sin(t * 9.0 + float(s))) * 0.07 * minf(1.0, spd / 3.0)
		var rad: float = _radius(p)
		var disc: MeshInstance3D = p["disc"] as MeshInstance3D
		disc.position = Vector3(_f(p, "x"), 0.05, _f(p, "z"))
		disc.scale = Vector3(rad * 2.0, rad * 2.0, 1.0)
		var light: OmniLight3D = p["light"] as OmniLight3D
		light.light_energy = 1.2 + 2.2 * _f(p, "glow") + 1.5 * _f(p, "flare")
		light.omni_range = rad * 1.9 + 2.0
	for sh in shrines:
		var d: Dictionary = sh
		if not d.has("node"): continue
		var lit: bool = bool(d["lit"])
		var k: float = clampf((t - _f(d, "lit_at")) / 0.6, 0.0, 1.0) if lit else 0.0
		var fire: Node3D = d["fire"] as Node3D
		fire.visible = lit
		fire.scale = Vector3.ONE * (0.4 + 0.6 * k if lit else 0.01)
		var wisp: MeshInstance3D = d["wisp"] as MeshInstance3D
		wisp.visible = not lit
		wisp.position.y = 1.4 + sin(t * 2.0) * 0.15
		(d["light"] as OmniLight3D).light_energy = (1.8 + sin(t * 11.0) * 0.2) * k
		var dm: MeshInstance3D = d["disc"] as MeshInstance3D
		var dmat: StandardMaterial3D = dm.material_override as StandardMaterial3D
		dmat.albedo_color = Color(1.0, 0.7, 0.28, 0.34 * k)
		if d["twin_ring"] != null: (d["twin_ring"] as MeshInstance3D).visible = not lit
	for cr in critters:
		var c: Dictionary = cr
		if not c.has("node"): continue
		var node: Node3D = c["node"] as Node3D
		var inner: Node3D = c["inner"] as Node3D
		var st: String = String(c["state"])
		var moving: bool = st == "follow" or (st == "home" and Vector2(_f(c, "x") - node.position.x, _f(c, "z") - node.position.z).length() > 0.04)
		var ph: float = _f(c, "ph")
		var bob: float = absf(sin(t * 10.0 + ph)) * 0.16 if moving else sin(t * 2.0 + ph) * 0.03
		node.position = Vector3(_f(c, "x"), _f(c, "fly") * 0.55 + bob, _f(c, "z"))
		inner.rotation.y = lerp_angle(inner.rotation.y, _f(c, "face"), minf(1.0, delta * 8.0))
		inner.rotation.z = 0.12 if st == "idle" else sin(t * 10.0 + ph) * (0.1 if moving else 0.02)
		var mk: MeshInstance3D = c["marker"] as MeshInstance3D
		mk.position.y = 1.4 + sin(t * 3.0 + ph) * 0.1
		var mm: StandardMaterial3D = c["mk_mat"] as StandardMaterial3D
		var mc: Color = Color("#7dd3fc") if st == "idle" else (Color("#ffb347") if st == "follow" else Color("#ffe27a"))
		mm.albedo_color = mc
		mm.emission = mc
	for co in coins:
		var cd: Dictionary = co
		if not cd.has("node"): continue
		var cn: Node3D = cd["node"] as Node3D
		cn.visible = not bool(cd["got"])
		(cd["spin"] as Node3D).rotation.y = t * 2.2
		cn.position.y = 0.9 + sin(t * 2.4 + _f(cd, "x")) * 0.12
	if house.has("light"): (house["light"] as OmniLight3D).light_energy = 0.8 + 0.2 * float(home_count)
	for f in fireflies:
		var fd: Dictionary = f
		var a: float = t * _f(fd, "sp") + _f(fd, "ph")
		(fd["node"] as MeshInstance3D).position = Vector3(_f(fd, "ax") + sin(a * 1.3) * 1.6, _f(fd, "ay") + sin(a * 0.9) * 0.4, _f(fd, "az") + cos(a) * 1.4)
		(fd["node"] as MeshInstance3D).visible = sin(t * 2.2 + _f(fd, "ph") * 3.0) > -0.4
	var keep: Array = []
	for fxv in fx_list:
		var fe: Dictionary = fxv
		fe["t"] = _f(fe, "t") + delta / 0.8
		var fk: float = _f(fe, "t")
		var fnode: MeshInstance3D = fe["node"] as MeshInstance3D
		if fk >= 1.0:
			if fnode.get_parent() != null: fnode.get_parent().remove_child(fnode)
			fnode.free()
		else:
			var sc: float = _f(fe, "size") * (0.2 + fk * 1.7)
			fnode.scale = Vector3(sc, sc, 1.0)
			(fnode.material_override as StandardMaterial3D).albedo_color.a = (1.0 - fk) * 0.8
			keep.append(fe)
	fx_list = keep
	shake = maxf(0.0, shake - delta * 1.5)
	var mx: float = (_f(pl[0] as Dictionary, "x") + _f(pl[1] as Dictionary, "x")) * 0.5
	cam.position = Vector3(mx * 0.12 + sin(t * 0.25) * 0.2 + (randf() - 0.5) * shake, 18.5 + sin(t * 0.3) * 0.1, 12.5)
	cam.look_at(Vector3(mx * 0.1, 0.0, -1.0))
	_fill_chime()
	_update_hud()
`;

export function buildWeb(recipe) {
  const r = resolve(recipe);
  const html = [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<meta name="wishsmith-kid-safe" content="true">',
    '<link rel="icon" href="data:,">',
    '<title>' + r.title + '</title>',
    '<style>',
    '* { box-sizing: border-box; margin: 0; padding: 0; }',
    'html, body { width: 100%; height: 100%; overflow: hidden; background: #0d0a24; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; color: #fef3c7; }',
    'body { display: flex; align-items: center; justify-content: center; }',
    '#stage { position: relative; flex: none; width: 1280px; height: 720px; overflow: hidden; background: #0d0a24; }',
    '#game-canvas { position: absolute; left: 0; top: 0; width: 1280px; height: 720px; display: block; }',
    '[data-hud] { position: absolute; z-index: 5; background: rgba(15,12,42,0.84); border: 2px solid rgba(251,191,36,0.8); border-radius: 12px; overflow: hidden; white-space: nowrap; pointer-events: none; }',
    '#hud-tl { left: 12px; top: 8px; width: 160px; height: 58px; padding: 7px 12px; }',
    '#score-box { right: 12px; top: 8px; width: 176px; height: 58px; padding: 7px 12px; text-align: right; border-color: rgba(253,224,71,0.95); }',
    '#hint-box { top: 8px; left: 180px; right: 196px; height: 58px; padding: 0 14px; display: flex; align-items: center; justify-content: center; text-align: center; white-space: normal; font-size: 14px; line-height: 18px; color: #c7d2fe; }',
    '#sub-box { left: 180px; right: 240px; bottom: 8px; height: 40px; padding: 0 14px; display: flex; align-items: center; justify-content: center; text-align: center; font-size: 14px; color: #fde68a; border-color: rgba(125,211,252,0.8); }',
    '.t { display: block; font-size: 16px; font-weight: 800; color: #fde68a; line-height: 22px; overflow: hidden; } .s { display: block; font-size: 13px; color: #fed7aa; line-height: 18px; overflow: hidden; text-overflow: ellipsis; }',
    '#banner { display: none; position: absolute; z-index: 4; left: 240px; right: 240px; top: 200px; padding: 18px 26px; text-align: center; background: rgba(15,12,42,0.78); border: 2px solid rgba(253,224,71,0.8); border-radius: 18px; pointer-events: none; }',
    '#banner h1 { font-size: 30px; color: #fde68a; margin-bottom: 6px; } #banner p { font-size: 17px; color: #fff7ed; line-height: 24px; } #banner p.d { font-size: 14px; color: #c7d2fe; margin-top: 6px; }',
    '</style>',
    '</head>',
    '<body>',
    '<div id="stage">',
    '<canvas id="game-canvas" width="1280" height="720"></canvas>',
    '<div id="hud-tl" data-hud="true"><b class="t">GLADE 1/3</b><span class="s">Mossy Hollow</span></div>',
    '<div id="score-box" data-hud="true"><b class="t">SCORE 0</b><span class="s">Chime combo</span></div>',
    '<div id="hint-box" data-hud="true">' + r.params.controls + '</div>',
    '<div id="sub-box" data-hud="true">Light the campfires and lead the sleepy animals home!</div>',
    '<div id="banner"></div>',
    '</div>',
    '<script type="module" src="./game.js"></script>',
    '</body>',
    '</html>',
    ''
  ].join('\n');
  const js = (GAME_JS_A + GAME_JS_B)
    .split('__PARAMS__').join(jsonForScript(r.params))
    .split('__THEME__').join(jsonForScript(r.theme))
    .split('__GAME_ID__').join(jsonForScript(r.id))
    .split('__GENRE__').join(jsonForScript(r.genre))
    .split('__TITLE__').join(jsonForScript(r.title))
    .split('__TAGLINE__').join(jsonForScript(r.tagline));
  return { html: html, js: js };
}

export function buildGodot(recipe) {
  const r = resolve(recipe);
  const b64 = Buffer.from(JSON.stringify(r.params), 'utf8').toString('base64');
  const mainGd = (MAIN_GD_A + MAIN_GD_B + MAIN_GD_C)
    .split('__PARAMS_B64__').join(b64)
    .split('__THEME_SKY__').join(String(r.theme.sky))
    .split('__THEME_GROUND__').join(String(r.theme.ground))
    .split('__THEME_ACCENT__').join(String(r.theme.accent))
    .split('__GAME_TITLE__').join(r.title);
  return { mainGd: mainGd };
}
