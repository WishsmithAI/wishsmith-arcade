// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// MIT License - Wishsmith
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
  game_id: "firefly_lantern_maze",
  genre: "firefly_lantern_maze",
  getState: function () {
    try { return game ? Object.assign({ ready: true }, game.snapshot()) : { ready: false, phase: 'boot' }; }
    catch (e) { return { ready: false, phase: 'error' }; }
  },
  sendKey: function (code, holdMs) {
    keyDown(String(code));
    setTimeout(function () { keyUp(String(code)); }, holdMs || 120);
  }
});

const P = {"world":{"hx":12.5,"hz":7},"speed":3.6,"accel":14,"player_r":0.45,"intro_auto":2.4,"clear_delay":4.5,"retry_delay":4,"win_delay":14,"ai_press":0.6,"ai_free_lock":6,"hint_hold":7,"hint_period":9,"glow":{"start":1,"drain_idle":0.01,"drain_move":0.018,"recharge":0.3,"min_radius":2.2,"max_radius":5.6,"coin":0.12,"home":0.18,"cost":0.15,"flare_cost":0.04,"flare_time":0.9,"flare_boost":0.35},"shrine":{"press_r":1.9,"glow_r":4.2,"twin_r":3.2,"twin_window":1.2},"critter":{"follow_gap":1.1,"lose_after":3.5,"max_followers":3,"home_r":2.3,"wake_scale":0.92},"combo":{"window":8,"cap":8,"step":0.25},"score":{"shrine":150,"twin":300,"critter":250,"coin":50,"clear":500,"time_per_s":4,"glow_bonus":300},"critter_kinds":{"owl":{"speed":3.2,"fly":0.7,"h":0.9},"fox":{"speed":4.2,"fly":0,"h":0.85},"red_panda":{"speed":3.4,"fly":0,"h":0.9},"sprite":{"speed":4,"fly":0.9,"h":0.8}},"controls":"P1 WASD + SPACE | P2 Arrows + ENTER | SPACE/ENTER lights a shrine or flares your lantern | Tab: AI buddy | R: restart","facts":{"light":"Light travels in straight lines, so a lantern makes a round pool of light that gets dimmer farther away.","shadow":"A shadow is the dark place where an object blocks the light. Walk around a tree to see it move!","owl":"Owls have huge eyes that gather lots of light, so they can see well at night. They are nocturnal!","fox":"Foxes are nocturnal: they hunt, play and explore after the sun goes down.","red_panda":"Red pandas are most active at dawn and dusk, which scientists call crepuscular.","sprite":"Fireflies make their own light with a chemical glow called bioluminescence. No batteries needed!","moon":"The moon does not make its own light. It shines by reflecting sunlight.","low":"Your glow is low. Rest by a lit campfire or the treehouse to recharge your lantern."},"facts_cycle":["light","shadow","owl","fox","red_panda","sprite","moon"],"glades":[{"name":"Mossy Hollow","tip":"Stand by a campfire and press your action key to light it, then lead the sleepy friends home!","stem":"light","time_limit":140,"treehouse":[0,-5.2],"p1":[-2,4.8],"p2":[2,4.8],"shrines":[{"x":-6.5,"z":1.5},{"x":6.5,"z":1.8}],"critters":[{"k":"owl","x":-9.5,"z":3.5},{"k":"fox","x":9,"z":4},{"k":"red_panda","x":0,"z":1.6}],"coins":[{"x":-4,"z":3.2},{"x":4,"z":3.4},{"x":-8,"z":-3.5},{"x":8,"z":-3.5}],"trees":[{"x":-9,"z":-2.5,"r":0.9},{"x":9,"z":-2.5,"r":0.9},{"x":-3.5,"z":-0.5,"r":0.8},{"x":3.8,"z":-0.8,"r":0.8},{"x":-11,"z":5.5,"r":0.7},{"x":11,"z":-5.5,"r":0.7},{"x":6,"z":5.6,"r":0.7},{"x":-6,"z":-5,"r":0.9}]},{"name":"Fox Brook","tip":"The purple ring marks a twin campfire. Stand close together and press your action keys at the same time!","stem":"shadow","time_limit":160,"treehouse":[0,-5.2],"p1":[-2,5],"p2":[2,5],"shrines":[{"x":-8,"z":2.5},{"x":8,"z":2.5},{"x":0,"z":2.2,"twin":true}],"critters":[{"k":"owl","x":-10,"z":-3},{"k":"fox","x":10.5,"z":0},{"k":"red_panda","x":-6,"z":-5.6},{"k":"sprite","x":6,"z":-4.6}],"coins":[{"x":-5,"z":5},{"x":5,"z":5},{"x":-9,"z":-0.5},{"x":9,"z":5.5},{"x":0,"z":-1.4}],"trees":[{"x":-4.6,"z":0.2,"r":1},{"x":4.6,"z":0.2,"r":1},{"x":-10.5,"z":4,"r":0.8},{"x":10.5,"z":4.5,"r":0.8},{"x":-8,"z":-5.5,"r":0.9},{"x":8.5,"z":-5.8,"r":0.9},{"x":-2.5,"z":-2.2,"r":0.7},{"x":2.8,"z":-2.6,"r":0.7},{"x":0,"z":5.8,"r":0.7}]},{"name":"Owl Canopy","tip":"Two twin campfires and five sleepy friends. Share the work and keep your chime combo going!","stem":"owl","time_limit":185,"treehouse":[0,-5.2],"p1":[-2,5.2],"p2":[2,5.2],"shrines":[{"x":-9,"z":3.5},{"x":9,"z":3.5},{"x":-4.2,"z":-1.2,"twin":true},{"x":4.2,"z":-1.2,"twin":true}],"critters":[{"k":"owl","x":-11,"z":-2.5},{"k":"fox","x":11,"z":-2},{"k":"red_panda","x":-8,"z":-5.8},{"k":"sprite","x":7.5,"z":-5.8},{"k":"sprite","x":0,"z":2.4}],"coins":[{"x":-6,"z":5.4},{"x":6,"z":5.4},{"x":-11,"z":0.5},{"x":11,"z":1},{"x":0,"z":-1.6},{"x":-2,"z":0.5}],"trees":[{"x":-6.5,"z":0.8,"r":1},{"x":6.5,"z":0.8,"r":1},{"x":-11.2,"z":5.4,"r":0.8},{"x":11.2,"z":5.6,"r":0.8},{"x":-5.5,"z":-4.4,"r":0.9},{"x":5.2,"z":-4.4,"r":0.9},{"x":-9.5,"z":-1.6,"r":0.7},{"x":9.8,"z":-1.2,"r":0.7},{"x":0,"z":0.2,"r":0.8},{"x":-2.4,"z":3.4,"r":0.7},{"x":2.6,"z":3.8,"r":0.7}]}]};
const THEME = {"sky":"#1b1646","ground":"#2d4a2b","accent":"#fbbf24"};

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
  if (g.phase === 'intro') b = '<h1>' + "Midnight Firefly Woods" + '</h1><p>' + "Carry warm lanterns through the twilight glades, light the campfire shrines, and lead the sleepy owls, foxes, red pandas and forest sprites home to the treehouse!" + '</p><p class="d">Press any key to start</p>';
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
