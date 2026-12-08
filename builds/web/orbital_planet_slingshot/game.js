// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// MIT License - Wishsmith
// Pocket Solar Slingshot: STEM gravity co-op. P1 flies the retro rocket through planetary gravity wells,
// P2 places gravity buoys and toggles warp rings to sling comets into the goal portal.
import * as THREE from './toybox_juice/vendor/three.module.js';
import { GLTFLoader } from './toybox_juice/vendor/GLTFLoader.js';
import * as SkeletonUtils from './toybox_juice/vendor/SkeletonUtils.js';

const RECIPE = {"id":"orbital_planet_slingshot","title":"Pocket Solar Slingshot","genre":"orbital_planet_slingshot","theme":{"sky":"#0b1026","ground":"#2a2f55","accent":"#a5b4fc"},"params":{"field_w":40,"field_h":22,"step_dt":0.016667,"soft":1.4,"rocket_r":0.6,"rocket_thrust":9.5,"rocket_max_speed":14,"rocket_drag":0.04,"bounce":0.35,"fuel_max":100,"fuel_use":24,"fuel_regen":7,"boost_impulse":5.5,"boost_cost":22,"boost_cooldown":1.1,"shields":3,"invuln":1.6,"comet_r":0.5,"comet_life":22,"comet_jitter":[0,0.07,-0.07,0.03,-0.04],"portal_r":1.9,"coin_r":1,"coin_fuel":22,"buoy_gm":46,"buoy_range":9,"buoy_soft":1,"ring_r":1.2,"ring_cd":0.6,"nudge_cd":0.35,"cursor_speed":15,"snap_r":1.6,"sling_band":2.4,"sling_close":1.5,"sling_cd":4,"coin_points":100,"comet_points":500,"sling_points":250,"pass_points":100,"clear_points":1000,"shield_points":300,"time_bonus":20,"combo_window":6,"combo_max":5,"predict_steps":150,"predict_stride":5,"ai_plan_secs":0.9,"ai_idle_secs":1.3,"buoys_max":[3,3,4],"quotas":[3,4,5],"supply":[8,9,10],"interval":[6,5.2,4.6],"par_time":[70,95,120],"stage_names":["Pebble Pass","Twin Moons","Ringed Giant"],"tips":["Closer to a planet = stronger pull!","Gravity pulls harder the closer you get - fly wide to stay safe.","A slingshot swings you around a planet and flings you faster.","Buoys are mini gravity wells: P2 can bend a comet toward the portal.","Heavier planets pull harder. Try going around the big one.","Warp rings link two places - the comet keeps its speed!"],"stages":[{"start":[5,6],"portal":[35,14],"launcher":[3,17,7.5,-2.2],"planets":[[19,10,80,1.9,0]],"rings":[],"coins":[[10,12],[14,5],[24,16],[28,8],[32,19]]},{"start":[4,4],"portal":[35,5],"launcher":[3,18,8,-2],"planets":[[14,12,70,1.7,1],[27,9,90,2.1,2]],"rings":[[8,6,31,17]],"coins":[[8,15],[20,4],[21,17],[33,11],[37,18],[11,8]]},{"start":[4,18],"portal":[36,4],"launcher":[3,19,8,-1.5],"planets":[[20,11,150,2.6,3],[10,15,50,1.3,4],[31,6,60,1.5,1]],"rings":[[6,10,34,11],[14,4,26,18]],"coins":[[7,6],[13,19],[27,14],[36,9],[22,3],[30,20],[17,8]]}]}};
//CORE_BEGIN
// ---------- shared simulation core (pure maths: gravity wells, buoys, warp rings, planners) ----------
const P = RECIPE.params, ST = P.stages, FW = P.field_w, FH = P.field_h, DT = P.step_dt;
const A = { x: 0, y: 0 };
function makeWorld(si) {
  const s = ST[si];
  return {
    si, planets: s.planets.map((a) => ({ x: a[0], y: a[1], gm: a[2], r: a[3], c: a[4] })),
    rings: s.rings.map((a) => ({ ax: a[0], ay: a[1], bx: a[2], by: a[3], on: false })), buoys: [],
    portal: { x: s.portal[0], y: s.portal[1] }, launcher: { x: s.launcher[0], y: s.launcher[1], vx: s.launcher[2], vy: s.launcher[3] }
  };
}
// inverse-square pull with a small softening so the maths never blows up: a = GM d / (d^2 + soft^2)^1.5
function gravAt(w, x, y) {
  let ax = 0, ay = 0; const s2 = P.soft * P.soft;
  for (const p of w.planets) { const dx = p.x - x, dy = p.y - y, r2 = dx * dx + dy * dy + s2, k = p.gm / (r2 * Math.sqrt(r2)); ax += dx * k; ay += dy * k; }
  const bs2 = P.buoy_soft * P.buoy_soft;
  for (const b of w.buoys) {
    const dx = b.x - x, dy = b.y - y, d = Math.hypot(dx, dy); if (d > P.buoy_range) continue;
    const r2 = d * d + bs2, k = b.s * P.buoy_gm * (1 - d / P.buoy_range) / (r2 * Math.sqrt(r2)); ax += dx * k; ay += dy * k;
  }
  A.x = ax; A.y = ay;
}
function warp(w, o) { // teleports o through an active ring pair; returns the ring index or -1
  if (o.wcd > 0) return -1;
  for (let i = 0; i < w.rings.length; i++) {
    const g = w.rings[i]; if (!g.on) continue;
    for (let e = 0; e < 2; e++) {
      const fx = e ? g.bx : g.ax, fy = e ? g.by : g.ay, tx = e ? g.ax : g.bx, ty = e ? g.ay : g.by;
      if (Math.hypot(o.x - fx, o.y - fy) < P.ring_r) {
        const sp = Math.hypot(o.vx, o.vy) || 1; o.x = tx + (o.vx / sp) * (P.ring_r + 0.4); o.y = ty + (o.vy / sp) * (P.ring_r + 0.4); o.wcd = P.ring_cd; return i;
      }
    }
  }
  return -1;
}
// result: 0 flying, 1 goal, 2 crashed, 3 lost
function stepComet(w, c, h) {
  gravAt(w, c.x, c.y); c.vx += A.x * h; c.vy += A.y * h; c.x += c.vx * h; c.y += c.vy * h; c.age += h; if (c.wcd > 0) c.wcd -= h;
  c.ring = warp(w, c);
  if (Math.hypot(c.x - w.portal.x, c.y - w.portal.y) < P.portal_r) return 1;
  for (const p of w.planets) if (Math.hypot(c.x - p.x, c.y - p.y) < p.r + P.comet_r) return 2;
  if (c.y < P.comet_r) return 2;
  if (c.x < -2 || c.x > FW + 2 || c.y > FH + 2 || c.age > P.comet_life) return 3;
  return 0;
}
function newComet(w, n) {
  const l = w.launcher, j = P.comet_jitter[n % P.comet_jitter.length], co = Math.cos(j), si = Math.sin(j);
  return { x: l.x, y: l.y, vx: l.vx * co - l.vy * si, vy: l.vx * si + l.vy * co, age: 0, wcd: 0, ring: -1, id: n };
}
function simComet(w, c0, maxSteps) {
  const c = { x: c0.x, y: c0.y, vx: c0.vx, vy: c0.vy, age: c0.age, wcd: c0.wcd, ring: -1 }; let md = 1e9;
  for (let i = 0; i < maxSteps; i++) {
    const r = stepComet(w, c, DT); md = Math.min(md, Math.hypot(c.x - w.portal.x, c.y - w.portal.y));
    if (r === 1) return { res: 1, md: 0, t: i * DT };
    if (r) return { res: r, md, t: i * DT };
  }
  return { res: 0, md, t: maxSteps * DT };
}
function pathComet(w, c0, n, stride) { // sampled future path for the dotted arc
  const c = { x: c0.x, y: c0.y, vx: c0.vx, vy: c0.vy, age: c0.age, wcd: c0.wcd, ring: -1 }, out = [];
  for (let i = 0; i < n; i++) { const r = stepComet(w, c, DT); if (i % stride === 0) out.push([c.x, c.y]); if (r) break; }
  return out;
}
// rocket physics shared by the game, the arc preview and the autopilot
function rocketStep(w, r, tx, ty, h) { // returns 2 if it touches a planet, 0 otherwise
  gravAt(w, r.x, r.y); const k = (tx || ty) && r.fuel > 0 ? P.rocket_thrust : 0;
  r.vx += (A.x + tx * k - r.vx * P.rocket_drag) * h; r.vy += (A.y + ty * k - r.vy * P.rocket_drag) * h;
  const sp = Math.hypot(r.vx, r.vy); if (sp > P.rocket_max_speed) { r.vx *= P.rocket_max_speed / sp; r.vy *= P.rocket_max_speed / sp; }
  r.x += r.vx * h; r.y += r.vy * h; if (r.wcd > 0) r.wcd -= h; warp(w, r);
  const m = 0.9;
  if (r.x < m) { r.x = m; r.vx = Math.abs(r.vx) * 0.5; } if (r.x > FW - m) { r.x = FW - m; r.vx = -Math.abs(r.vx) * 0.5; }
  if (r.y < m + 0.3) { r.y = m + 0.3; r.vy = Math.abs(r.vy) * 0.5; } if (r.y > FH - m) { r.y = FH - m; r.vy = -Math.abs(r.vy) * 0.5; }
  for (const p of w.planets) if (Math.hypot(r.x - p.x, r.y - p.y) < p.r + P.rocket_r) return 2;
  return 0;
}
function pathRocket(w, r0, n, stride) {
  const r = { x: r0.x, y: r0.y, vx: r0.vx, vy: r0.vy, fuel: 0, wcd: r0.wcd || 0 }, out = [];
  for (let i = 0; i < n; i++) { const c = rocketStep(w, r, 0, 0, DT); if (i % stride === 0) out.push([r.x, r.y]); if (c) break; }
  return out;
}
const DIRS = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.7071, 0.7071], [-0.7071, 0.7071], [0.7071, -0.7071], [-0.7071, -0.7071]];
function planRocket(w, r, tgt) { // autopilot: pick the thrust direction whose simulated path ends nearest the target without crashing
  let best = [0, 0], bs = 1e9;
  for (const d of DIRS) {
    const s = { x: r.x, y: r.y, vx: r.vx, vy: r.vy, fuel: r.fuel, wcd: r.wcd || 0 }; let md = 1e9, bad = 0;
    for (let i = 0; i < 80; i++) {
      const c = rocketStep(w, s, i < 22 ? d[0] : 0, i < 22 ? d[1] : 0, DT); md = Math.min(md, Math.hypot(s.x - tgt.x, s.y - tgt.y));
      if (c) { bad = 1; break; }
      for (const p of w.planets) if (Math.hypot(s.x - p.x, s.y - p.y) < p.r + P.rocket_r + 0.7) bad += 0.02;
    }
    const sc = md + 0.25 * Math.hypot(s.x - tgt.x, s.y - tgt.y) + bad * 40 + ((d[0] || d[1]) ? 0.6 : 0) + (r.fuel < 5 && (d[0] || d[1]) ? 9 : 0);
    if (sc < bs) { bs = sc; best = d; }
  }
  return best;
}
// P2 autopilot: try every buoy placement / buoy cycle / ring toggle against the next comets and keep the best
function evalWorld(w, comets) {
  let s = 0;
  for (const c of comets) { const q = simComet(w, c, 720); s += q.res === 1 ? -1000 + q.t * 4 : q.md + (q.res === 2 ? 3 : 0); }
  return s;
}
function applyAction(w, a) {
  const w2 = { si: w.si, planets: w.planets, portal: w.portal, launcher: w.launcher, rings: w.rings.map((g) => Object.assign({}, g)), buoys: w.buoys.map((b) => Object.assign({}, b)) };
  if (a.t === 'ring') w2.rings[a.i].on = !w2.rings[a.i].on;
  else if (a.t === 'cycle') { const b = w2.buoys[a.i]; if (b.s > 0) b.s = -1; else w2.buoys.splice(a.i, 1); }
  else w2.buoys.push({ x: a.x, y: a.y, s: a.s });
  return w2;
}
function planBuddy(w, comets, maxBuoys) {
  const base = evalWorld(w, comets), acts = [];
  w.rings.forEach((g, i) => acts.push({ t: 'ring', i, x: (g.ax + g.bx) / 2, y: (g.ay + g.by) / 2, tx: g.ax, ty: g.ay, presses: 1 }));
  w.buoys.forEach((b, i) => acts.push({ t: 'cycle', i, x: b.x, y: b.y, tx: b.x, ty: b.y, presses: 1 }));
  if (w.buoys.length < maxBuoys) for (let gx = 3; gx <= 37; gx += 2.5) for (let gy = 3; gy <= 19; gy += 2.5) {
    if (w.planets.some((p) => Math.hypot(gx - p.x, gy - p.y) < p.r + 1.5)) continue;
    if (w.rings.some((g) => Math.hypot(gx - g.ax, gy - g.ay) < P.snap_r + 0.5 || Math.hypot(gx - g.bx, gy - g.by) < P.snap_r + 0.5) || w.buoys.some((b) => Math.hypot(gx - b.x, gy - b.y) < P.snap_r + 0.5)) continue;
    acts.push({ t: 'place', s: 1, x: gx, y: gy, tx: gx, ty: gy, presses: 1 }); acts.push({ t: 'place', s: -1, x: gx, y: gy, tx: gx, ty: gy, presses: 2 });
  }
  let best = null, bs = base - 8;
  for (const a of acts) { const sc = evalWorld(applyAction(w, a), comets) + (a.t === 'place' ? 1.5 : 0); if (sc < bs) { bs = sc; best = a; } }
  return { act: best, base, score: bs };
}
//CORE_END

const TH = RECIPE.theme;
const keys = {}, seen = { p1: false, p2: false }, lastHuman = { p1: -99, p2: -99 }, edge = { enter: false, tab: false, r: false, space: false };
const S = { phase: 'intro', t: 0, introT: 0, score: 0, combo: 0, comboT: 0, best: 0, si: 0, stageT: 0, hint: '', hintT: 0, tipT: 0, tipI: 0,
  ai: true, aiManual: false, aiRole: 'BOTH', w: null, rk: null, comets: [], delivered: 0, launched: 0, launchT: 2, coins: [], coinsGot: 0, slings: 0, comboPeak: 0,
  boostCd: 0, endT: 0, cur: { x: 20, y: 11 }, shake: 0, clearBonus: 0, runCoins: 0, runComets: 0, lastPortalHint: -9,
  a1: { d: [0, 0], t: 0 }, a2: { act: null, t: 0.5, presses: 0, pt: 0, wait: 0 }, in: { tx: 0, ty: 0, boost: false, cx: 0, cy: 0, act: false } };

function PK(code) { return ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space'].indexOf(code) >= 0 ? 'p1' : (['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'Enter'].indexOf(code) >= 0 ? 'p2' : ''); }
function setKey(code, down, human) {
  keys[code] = !!down; const who = PK(code);
  if (down && who) { seen[who] = true; lastHuman[who] = S.t; if (human !== false) audio(); anyInput(); }
}
function snapshot() {
  try {
    const r = S.rk, w = S.w;
    return { phase: S.phase, t: Math.round(S.t * 100) / 100, score: S.score, stage: S.si + 1, delivered: S.delivered, quota: P.quotas[S.si], combo: S.combo,
      shields: r ? r.shield : 0, fuel: r ? Math.round(r.fuel) : 0, coins: S.coinsGot, slings: S.slings, buoys: w ? w.buoys.length : 0,
      p1: r ? { x: r.x, y: r.y, vx: r.vx, vy: r.vy } : null, p1_pos: r ? [r.x, r.y] : null, p2: { x: S.cur.x, y: S.cur.y }, p2_cursor: [S.cur.x, S.cur.y],
      portal_open: S.delivered >= P.quotas[S.si], ai: S.ai, ai_role: S.ai ? S.aiRole : 'off', humans_seen: [seen.p1, seen.p2] };
  } catch (e) { return { phase: 'boot' }; }
}
window.__WISHSMITH_PASSPORT__ = Object.assign(window.__WISHSMITH_PASSPORT__ || {}, {
  schema: 'wishsmith.passport_runtime/1', game_id: RECIPE.id, genre: RECIPE.genre,
  getState: () => snapshot(),
  sendKey: (code, holdMs) => { const h = Number(holdMs); setKey(code, true, true); setTimeout(() => setKey(code, false), (isFinite(h) && h >= 0) ? h : 120); }
});

// ---------- audio ----------
let AC = null;
function audio() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } } return AC; }
function tone(f0, dur, type, vol, f1, delay) {
  const a = AC; if (!a) return;
  try {
    if (a.state === 'suspended') a.resume().catch(() => {});
    const t0 = a.currentTime + (delay || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t0); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    g.gain.setValueAtTime(vol || 0.1, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(a.destination); o.start(t0); o.stop(t0 + dur + 0.03);
  } catch (e) { /* audio is optional */ }
}
function sfx(k) {
  if (k === 'coin') { tone(880, 0.1, 'triangle', 0.11); tone(1320, 0.16, 'triangle', 0.09, null, 0.06); }
  else if (k === 'boost') { tone(180, 0.25, 'sawtooth', 0.07, 700); }
  else if (k === 'place') { tone(520, 0.12, 'sine', 0.12, 780); }
  else if (k === 'flip') { tone(700, 0.1, 'square', 0.06, 420); }
  else if (k === 'ring') { tone(400, 0.3, 'sine', 0.09, 1200); tone(600, 0.3, 'sine', 0.06, 1500, 0.05); }
  else if (k === 'goal') { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.11, null, i * 0.07)); }
  else if (k === 'sling') { tone(300, 0.35, 'sine', 0.1, 1100); }
  else if (k === 'bump') { tone(140, 0.2, 'square', 0.12, 55); }
  else if (k === 'clear') { [392, 494, 587, 784, 988].forEach((f, i) => tone(f, 0.28, 'square', 0.07, null, i * 0.09)); }
  else if (k === 'win') { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.34, 'triangle', 0.12, null, i * 0.11)); }
  else if (k === 'lose') { tone(300, 0.7, 'sawtooth', 0.1, 70); }
  else if (k === 'miss') { tone(220, 0.2, 'sine', 0.06, 110); }
}
const voiceAt = {};
function voice(id) {
  const now = performance.now(); if (voiceAt[id] && now - voiceAt[id] < 4000) return; voiceAt[id] = now;
  try { const a = new Audio('./voices/opus/' + id + '.ogg'); a.volume = 0.8; a.play().catch(() => {}); } catch (e) { /* optional */ }
}

// ---------- scene ----------
const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(1280, 720, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12; renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color(TH.sky);
const camera = new THREE.PerspectiveCamera(45, 1280 / 720, 0.5, 200);
const CAM = new THREE.Vector3(FW / 2, 11.6, 34);
camera.position.copy(CAM); camera.lookAt(FW / 2, 11, 0);
scene.add(new THREE.HemisphereLight(0x9db4ff, 0x1b1f3d, 1.0));
const key = new THREE.DirectionalLight(0xfff0d2, 2.0); key.position.set(10, 26, 18); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
Object.assign(key.shadow.camera, { left: -28, right: 28, top: 18, bottom: -10, near: 1, far: 80 }); key.target.position.set(20, 8, 0); scene.add(key); scene.add(key.target);
const rim = new THREE.DirectionalLight(0xffc89a, 1.2); rim.position.set(-14, 10, -14); scene.add(rim);
const rng = { s: 987654 }; function rnd() { rng.s = (rng.s * 48271) % 2147483647; return rng.s / 2147483647; }
function mat(color, o) { return new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.7, metalness: 0.08 }, o || {})); }
function mesh(geo, m, x, y, z) { const o = new THREE.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); return o; }
const own = []; function track(o) { own.push(o); return o; }
function glowTex(star) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,0.45)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  if (star) { g.fillStyle = 'rgba(255,255,255,0.9)'; for (let i = 0; i < 8; i++) { g.save(); g.translate(64, 64); g.rotate(i * Math.PI / 4); g.beginPath(); g.moveTo(0, -3); g.lineTo(i % 2 ? 40 : 62, 0); g.lineTo(0, 3); g.closePath(); g.fill(); g.restore(); } }
  return track(new THREE.CanvasTexture(c));
}
const TEX_GLOW = glowTex(false), TEX_STAR = glowTex(true);
function glowMat(color, o) { return track(new THREE.MeshBasicMaterial(Object.assign({ color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }, o || {}))); }
function sprite(color, sc, tex) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex || TEX_GLOW, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.scale.setScalar(sc); return s; }

// backdrop: stars, nebula glow, far floating islands, and the dusty ground strip (top surface at y = 0)
{
  const N = 360, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { pos[i * 3] = -20 + rnd() * 80; pos[i * 3 + 1] = -2 + rnd() * 40; pos[i * 3 + 2] = -30 - rnd() * 30; const c = new THREE.Color().setHSL(0.55 + rnd() * 0.25, 0.4, 0.7 + rnd() * 0.3); col.set([c.r, c.g, c.b], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  scene.add(new THREE.Points(g, track(new THREE.PointsMaterial({ size: 0.75, map: TEX_GLOW, vertexColors: true, transparent: true, depthWrite: false, sizeAttenuation: true }))));
  [[8, 18, -22, 0x6d5bd0], [34, 6, -26, 0x2b6cb0]].forEach((a) => { const s = sprite(a[3], 38); s.position.set(a[0], a[1], a[2]); s.material.opacity = 0.35; scene.add(s); });
}
const floor = mesh(new THREE.BoxGeometry(70, 1, 14), mat(TH.ground, { roughness: 0.95 }), FW / 2, -0.5, 0); floor.receiveShadow = true; scene.add(floor);
for (let i = 0; i < 26; i++) { const m = mesh(new THREE.SphereGeometry(1, 10, 6), mat(i % 2 ? TH.ground : '#3a4070', { roughness: 1 }), -4 + rnd() * 48, -0.1, -4 + rnd() * 8); m.scale.set(0.8 + rnd() * 1.6, 0.18 + rnd() * 0.25, 0.7 + rnd()); m.receiveShadow = true; scene.add(m); }

// ---------- models ----------
const ASSETS = {
  rocket: { id: 'vehicle_rocket_retro', size: 2.1 }, kid: { id: 'human_astronaut_kid', size: 1.9, loop: ['wave', 'idle'] }, portal: { id: 'landmark_magic_portal', size: 4.6, loop: ['pulse', 'idle'] },
  coin: { id: 'plat_star_coin', size: 1.3 }, island: { id: 'plat_floating_island', size: 1.6 }, lantern: { id: 'anim_cozy_lantern_sway', size: 1.9, loop: ['idle'] },
  cannon: { id: 'party_cannon_confetti', size: 2.2 }, racer: { id: 'anim_hero_racer', size: 2.2, loop: ['idle'] }
};
const users = {}; Object.keys(ASSETS).forEach((k) => { users[k] = []; });
const tpl = {}, mixers = [];
function sph(r, c, sx, sy, sz, x, y, z) { const m = mesh(new THREE.SphereGeometry(r, 12, 8), mat(c), x, y, z); m.scale.set(sx || 1, sy || 1, sz || 1); return m; }
function fallback(kind) {
  const g = new THREE.Group(), add = (m) => { g.add(m); return m; };
  if (kind === 'rocket') {
    add(mesh(new THREE.CylinderGeometry(0.42, 0.5, 1.5, 12), mat(0xf8fafc), 0, 0, 0)); add(mesh(new THREE.ConeGeometry(0.42, 0.7, 12), mat(0xf43f5e), 0, 1.1, 0));
    add(sph(0.22, 0x67e8f9, 1, 1, 0.6, 0, 0.25, 0.4)); [-1, 1].forEach((s) => add(mesh(new THREE.BoxGeometry(0.7, 0.6, 0.12), mat(0xf43f5e), s * 0.55, -0.6, 0)));
  } else if (kind === 'kid') {
    add(mesh(new THREE.CapsuleGeometry(0.3, 0.6, 4, 8), mat(0xf8fafc), 0, 0.2, 0)); add(sph(0.42, 0xe2e8f0, 1, 1, 1, 0, 0.95, 0)); add(sph(0.3, 0x67e8f9, 1, 0.8, 0.6, 0, 0.95, 0.28));
  } else if (kind === 'portal') {
    add(mesh(new THREE.TorusGeometry(1.5, 0.28, 10, 36), mat(0xa78bfa, { emissive: 0x5b21b6, emissiveIntensity: 0.6 }), 0, 0, 0)); add(mesh(new THREE.CircleGeometry(1.3, 28), glowMat(0xc4b5fd, { opacity: 0.5 }), 0, 0, 0));
  } else if (kind === 'coin') {
    add(mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.14, 5), mat(0xfde047, { emissive: 0xca8a04, emissiveIntensity: 0.5 }), 0, 0, 0)).rotation.x = Math.PI / 2;
  } else if (kind === 'island') {
    add(sph(0.7, 0x86efac, 1.2, 0.5, 1, 0, 0.1, 0)); add(mesh(new THREE.ConeGeometry(0.7, 0.9, 8), mat(0x78716c), 0, -0.6, 0)).rotation.x = Math.PI;
  } else if (kind === 'lantern') {
    add(mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.5, 8), mat(0xfbbf24, { emissive: 0xf59e0b, emissiveIntensity: 0.7 }), 0, 0, 0)); add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 4), mat(0x94a3b8), 0, 0.5, 0));
  } else if (kind === 'cannon') {
    add(mesh(new THREE.CylinderGeometry(0.35, 0.5, 1.1, 12), mat(0xec4899), 0, 0, 0)); add(mesh(new THREE.TorusGeometry(0.36, 0.08, 6, 14), mat(0xfde047), 0, 0.55, 0)).rotation.x = Math.PI / 2;
  } else if (kind === 'racer') {
    add(mesh(new THREE.CapsuleGeometry(0.3, 0.8, 4, 8), mat(0xfb923c), 0, 0.5, 0)); add(sph(0.3, 0xfde68a, 1, 1, 1, 0, 1.3, 0));
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
function collectMats(o) { const out = []; o.traverse((m) => { if (m.isMesh) { (Array.isArray(m.material) ? m.material : [m.material]).forEach((q) => { if (out.indexOf(q) < 0) out.push(q); }); } }); return out; }
function newEnt(kind, size, parent) {
  const holder = new THREE.Group(), fb = fallback(kind), sc = size || ASSETS[kind].size;
  fb.scale.setScalar(sc / 2.4); holder.add(fb); (parent || scene).add(holder);
  const e = { kind, holder, fb, size: sc, mixer: null, acts: {}, wrap: null, tilt: 0 };
  users[kind].push(e); if (tpl[kind]) dress(e); return e;
}
function dropEnt(e) { if (e.holder.parent) e.holder.parent.remove(e.holder); const i = users[e.kind].indexOf(e); if (i >= 0) users[e.kind].splice(i, 1); if (e.mixer) { const j = mixers.indexOf(e.mixer); if (j >= 0) mixers.splice(j, 1); } }
function pickClip(clips, names) { for (const n of names) { const f = clips.find((c) => c.name.toLowerCase() === n); if (f) return f; } for (const n of names) { const f = clips.find((c) => c.name.toLowerCase().indexOf(n) >= 0); if (f) return f; } return null; }
function dress(e) {
  const A_ = ASSETS[e.kind], g = tpl[e.kind]; if (!g || e.dressed) return; e.dressed = true;
  const clone = SkeletonUtils.clone(g.scene); clone.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.material = Array.isArray(o.material) ? o.material.map((q) => q.clone()) : o.material.clone(); } });
  const inner = new THREE.Group(); inner.add(clone); inner.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(inner), sz = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  const k = e.size / Math.max(sz.x, sz.y, sz.z, 0.001); inner.position.sub(c);
  const wrap = new THREE.Group(); wrap.add(inner); wrap.scale.setScalar(k);
  e.holder.remove(e.fb); e.holder.add(wrap); e.wrap = wrap;
  if (g.animations && g.animations.length) {
    e.mixer = new THREE.AnimationMixer(clone); mixers.push(e.mixer);
    const idle = pickClip(g.animations, A_.loop || ['idle']), act = pickClip(g.animations, ['activate']);
    if (idle) { e.acts.idle = e.mixer.clipAction(idle); e.acts.idle.play(); }
    if (act) { e.acts.act = e.mixer.clipAction(act); e.acts.act.setLoop(THREE.LoopOnce, 1); e.acts.act.clampWhenFinished = true; }
  }
}
async function loadAll() {
  const loader = new GLTFLoader();
  for (const k of Object.keys(ASSETS)) { try { tpl[k] = await loader.loadAsync('./assets/' + ASSETS[k].id + '.glb'); users[k].forEach(dress); } catch (e) { /* procedural fallback stays */ } }
}

// ---------- vfx ----------
const fx = { star: [], ring: [], head: 0 };
for (let i = 0; i < 24; i++) {
  const sp = sprite(0xffffff, 1, TEX_STAR); sp.visible = false; scene.add(sp);
  const rg = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 40), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); rg.visible = false; scene.add(rg);
  fx.star.push({ o: sp, t: 9, life: 1, sc: 1 }); fx.ring.push({ o: rg, t: 9, life: 1, sc: 1 });
}
function burst(x, y, color, sc) {
  const i = fx.head = (fx.head + 1) % fx.star.length, a = fx.star[i], b = fx.ring[i], c = new THREE.Color(color);
  a.t = 0; a.life = 0.7; a.sc = sc; a.o.material.color.copy(c); a.o.position.set(x, y, 1); a.o.visible = true;
  b.t = 0; b.life = 0.9; b.sc = sc; b.o.material.color.copy(c); b.o.position.set(x, y, 0.8); b.o.visible = true;
}
function updFx(dt) {
  fx.star.forEach((a, i) => {
    const b = fx.ring[i];
    if (a.t < a.life) { a.t += dt; const k = Math.min(1, a.t / a.life); a.o.scale.setScalar(a.sc * (0.6 + 2.2 * k)); a.o.material.opacity = 1 - k; a.o.material.rotation = k * 1.5; if (k >= 1) a.o.visible = false; }
    if (b.t < b.life) { b.t += dt; const k = Math.min(1, b.t / b.life); b.o.scale.setScalar(b.sc * (0.5 + 3.4 * k)); b.o.material.opacity = (1 - k) * 0.9; if (k >= 1) b.o.visible = false; }
  });
}
function confetti(x, y) { const cols = [0xfde047, 0xf472b6, 0x67e8f9, 0xa78bfa, 0x86efac]; for (let i = 0; i < 5; i++) burst(x + (rnd() - 0.5) * 5, y + (rnd() - 0.5) * 3, cols[i], 1.6 + rnd() * 1.6); }
const exhaust = []; for (let i = 0; i < 28; i++) { const s = sprite(0xffb36b, 0.8); s.visible = false; scene.add(s); exhaust.push({ o: s, t: 9 }); } let exHead = 0;
function puff(x, y, vx, vy) { const e = exhaust[exHead = (exHead + 1) % exhaust.length]; e.t = 0; e.vx = vx; e.vy = vy; e.o.position.set(x, y, 0.2); e.o.visible = true; }

// ---------- stage visuals ----------
const PCOL = [0xfbbf77, 0x7dd3fc, 0xf9a8d4, 0xc4b5fd, 0x86efac];
let stageG = null, pViz = [], rViz = [], coinViz = [], portalE = null, cannonE = null, portalGlow = null;
const buoyPool = [], cometPool = [], dotsR = [], dotsC = [];
const kidE = newEnt('kid', 1.9), racerE = newEnt('racer'), rocketE = newEnt('rocket');
racerE.holder.position.set(2.6, 1.15, 1.2);
const rocketFlame = sprite(0xffa24a, 1.6); rocketFlame.position.set(0, -1.0, 0.1); rocketE.holder.add(rocketFlame);
const rocketShield = new THREE.Mesh(new THREE.SphereGeometry(0.95, 14, 10), glowMat(0x93c5fd, { opacity: 0.0 })); rocketE.holder.add(rocketShield);
for (let i = 0; i < 4; i++) {
  const g = new THREE.Group(), isl = newEnt('island', 1.5, g); isl.holder.position.y = -0.2;
  const core = sprite(0x67e8f9, 3); g.add(core); const range = mesh(new THREE.RingGeometry(P.buoy_range - 0.07, P.buoy_range, 64), glowMat(0x67e8f9, { opacity: 0.16 })); g.add(range);
  const halo = mesh(new THREE.TorusGeometry(0.95, 0.07, 6, 28), glowMat(0x67e8f9, { opacity: 0.9 })); g.add(halo); g.visible = false; scene.add(g);
  buoyPool.push({ g, isl, core, range, halo });
}
for (let i = 0; i < 3; i++) {
  const g = new THREE.Group(), body = mesh(new THREE.SphereGeometry(P.comet_r, 14, 10), mat(0xe0f2fe, { emissive: 0x7dd3fc, emissiveIntensity: 0.9, roughness: 0.3 })); g.add(body);
  const halo = sprite(0x9be7ff, 2.6); g.add(halo); const tail = mesh(new THREE.ConeGeometry(0.42, 3.2, 10), glowMat(0x9be7ff, { opacity: 0.4 }), 0, 0, 0); tail.geometry.translate(0, 1.6, 0); g.add(tail);
  g.visible = false; scene.add(g); cometPool.push({ g, tail, body });
}
for (let i = 0; i < 32; i++) { const s = sprite(0xfef9c3, 0.34); s.visible = false; scene.add(s); dotsR.push(s); }
for (let i = 0; i < 32; i++) { const s = sprite(0x7dd3fc, 0.3); s.visible = false; scene.add(s); dotsC.push(s); }
const cursorG = new THREE.Group();
cursorG.add(mesh(new THREE.TorusGeometry(P.snap_r, 0.06, 6, 36), glowMat(0xffffff, { opacity: 0.85 })));
[0, 1, 2, 3].forEach((i) => { const t = mesh(new THREE.BoxGeometry(0.1, 0.5, 0.05), glowMat(0xffffff, { opacity: 0.9 })); const a = i * Math.PI / 2; t.position.set(Math.cos(a) * (P.snap_r + 0.35), Math.sin(a) * (P.snap_r + 0.35), 0); t.rotation.z = a + Math.PI / 2; cursorG.add(t); });
cursorG.position.z = 0.6; scene.add(cursorG); scene.add(kidE.holder);
function clearStageViz() { if (stageG) { scene.remove(stageG); } pViz.length = rViz.length = coinViz.length = 0; [portalE, cannonE].forEach((e) => { if (e) dropEnt(e); }); users.coin.slice().forEach(dropEnt); users.lantern.slice().forEach(dropEnt); users.island.slice().filter((e) => e.decor).forEach(dropEnt); }
function buildStageViz() {
  clearStageViz(); const w = S.w, st = ST[S.si]; stageG = new THREE.Group(); scene.add(stageG);
  w.planets.forEach((p, i) => {
    const g = new THREE.Group(); g.position.set(p.x, p.y, 0);
    const body = mesh(new THREE.SphereGeometry(p.r, 28, 20), mat(PCOL[p.c % 5], { roughness: 0.55, emissive: PCOL[p.c % 5], emissiveIntensity: 0.12 })); body.castShadow = true; body.receiveShadow = true; g.add(body);
    for (let k = 0; k < 3; k++) { const s = mesh(new THREE.TorusGeometry(p.r * (0.45 + k * 0.08), 0.06, 6, 20), mat(0xffffff, { transparent: true, opacity: 0.18 }), 0, p.r * (0.3 - k * 0.3), p.r * 0.5); s.rotation.x = Math.PI / 2; s.scale.set(1, 1, 0.4); g.add(s); }
    if (p.r > 2.3) { const rg = mesh(new THREE.TorusGeometry(p.r * 1.55, 0.2, 8, 48), mat(0xe9d5ff, { roughness: 0.5 })); rg.rotation.x = 1.25; rg.rotation.y = 0.18; g.add(rg); }
    const wells = [0, 1, 2].map(() => { const m = mesh(new THREE.RingGeometry(0.94, 1, 56), glowMat(PCOL[p.c % 5], { opacity: 0 })); g.add(m); return m; });
    stageG.add(g); pViz.push({ g, body, wells, p });
  });
  w.rings.forEach((rg, i) => {
    [[rg.ax, rg.ay], [rg.bx, rg.by]].forEach((q, e) => {
      const g = new THREE.Group(); g.position.set(q[0], q[1], 0); const col = e ? 0xfb923c : 0x67e8f9;
      const tor = mesh(new THREE.TorusGeometry(P.ring_r, 0.12, 8, 36), glowMat(col, { opacity: 0.25 })), disc = mesh(new THREE.CircleGeometry(P.ring_r, 28), glowMat(col, { opacity: 0 }));
      const lan = newEnt('lantern', 1.6, g); lan.holder.position.set(0, P.ring_r + 0.5, 0); g.add(tor); g.add(disc); stageG.add(g); rViz.push({ g, tor, disc, lan, i, e, col });
    });
  });
  st.coins.forEach((c) => { const e = newEnt('coin', 1.2, stageG); e.holder.position.set(c[0], c[1], 0); coinViz.push(e); });
  portalE = newEnt('portal', 4.6, stageG); portalE.holder.position.set(w.portal.x, w.portal.y, 0);
  portalGlow = mesh(new THREE.CircleGeometry(P.portal_r * 1.1, 32), glowMat(0xc4b5fd, { opacity: 0.1 }), w.portal.x, w.portal.y, -0.2); stageG.add(portalGlow);
  cannonE = newEnt('cannon', 2.2, stageG); cannonE.holder.position.set(w.launcher.x - 0.8, w.launcher.y, 0); cannonE.holder.rotation.z = Math.atan2(w.launcher.vy, w.launcher.vx) - Math.PI / 2;
  for (let i = 0; i < 4; i++) { const e = newEnt('island', 1.4 + rnd(), stageG); e.holder.position.set(4 + rnd() * 32, 3 + rnd() * 16, -5 - rnd() * 4); e.holder.rotation.z = (rnd() - 0.5) * 0.4; e.decor = true; }
}

// ---------- DOM ----------
const $ = (id) => document.getElementById(id), popBox = $('pops'), pops = [];
function pop(txt, x, y, color) { const d = document.createElement('div'); d.className = 'pop'; d.textContent = txt; d.style.color = color || '#fff'; popBox.appendChild(d); pops.push({ d, x, y, t: 0 }); }
function updPops(dt) {
  for (let i = pops.length - 1; i >= 0; i--) {
    const p = pops[i]; p.t += dt; const v = new THREE.Vector3(p.x, p.y + p.t * 1.6, 1).project(camera);
    p.d.style.left = ((v.x * 0.5 + 0.5) * 1280) + 'px'; p.d.style.top = ((-v.y * 0.5 + 0.5) * 720) + 'px'; p.d.style.opacity = String(Math.max(0, 1.2 - p.t));
    if (p.t > 1.2) { p.d.remove(); pops.splice(i, 1); }
  }
}
function setHint(t, secs) { S.hint = t; S.hintT = secs || 3; }

// ---------- gameplay ----------
function mult() { return Math.min(P.combo_max, 1 + Math.floor(S.combo / 2)); }
function award(base, x, y, color) {
  const m = mult(); S.score += base * m; S.combo++; S.comboT = P.combo_window; S.comboPeak = Math.max(S.comboPeak, S.combo);
  pop('+' + (base * m) + (m > 1 ? ' x' + m : ''), x, y + 1, color); if (mult() > m) { burst(S.rk.x, S.rk.y, 0xfcd34d, 2.2); pop('COMBO x' + mult() + '!', x, y + 2.2, '#fcd34d'); }
}
function loadStage(si) {
  S.si = si; S.w = makeWorld(si); const st = ST[si];
  S.rk = { x: st.start[0], y: st.start[1], vx: 0, vy: 0, ang: Math.PI / 2, fuel: P.fuel_max, shield: S.rk ? S.rk.shield : P.shields, inv: 1.2, wcd: 0, near: S.w.planets.map(() => 99), nearCd: S.w.planets.map(() => 0), nudgeCd: 0, thrusting: false };
  S.comets.length = 0; S.delivered = 0; S.launched = 0; S.launchT = 1.5; S.coins = st.coins.map(() => true); S.stageT = 0; S.cur.x = 20; S.cur.y = 11;
  S.a2.act = null; S.a2.wait = 0; buildStageViz();
  setHint('Stage ' + (si + 1) + ': ' + P.stage_names[si] + ' - bring ' + P.quotas[si] + ' comets to the portal, then fly in!', 5);
}
function resetRun() {
  S.score = 0; S.combo = 0; S.comboT = 0; S.comboPeak = 0; S.slings = 0; S.coinsGot = 0; S.runComets = 0; S.rk = null; S.t = 0; S.endT = 0; S.clearBonus = 0;
  lastHuman.p1 = lastHuman.p2 = -99; S.phase = 'play'; S.introT = 0; loadStage(0); $('end-box').style.display = 'none'; voice('guide_coop_join');
}
function anyInput() { if (S.phase === 'intro') { S.phase = 'play'; S.introT = 0; $('end-box').style.display = 'none'; voice('guide_coop_join'); } }
function endGame(win) {
  S.phase = win ? 'win' : 'lose'; S.endT = 0; sfx(win ? 'win' : 'lose'); if (win) { voice('guide_party_win'); confetti(20, 11); } else voice('race_bump');
  try { const b = Number(localStorage.getItem('wishsmith_slingshot_best') || 0); S.best = Math.max(b, S.score); localStorage.setItem('wishsmith_slingshot_best', String(S.best)); } catch (e) { S.best = Math.max(S.best, S.score); }
  const eb = $('end-box');
  eb.innerHTML = '<h2>' + (win ? 'Solar System Saved!' : 'Rocket Needs Repairs') + '</h2><p>Score ' + S.score + ' &middot; Best ' + S.best + '</p><p>Comets ' + S.runComets + ' &middot; Coins ' + S.coinsGot + ' &middot; Slingshots ' + S.slings + '</p><p class="sm">Press R to fly again (or Enter / Space)</p>';
  eb.style.display = 'block';
}
function clearStage() {
  const bonus = P.clear_points + S.rk.shield * P.shield_points + Math.round(Math.max(0, P.par_time[S.si] - S.stageT) * P.time_bonus);
  S.score += bonus; S.phase = 'clear'; S.endT = 0; S.clearBonus = bonus; sfx('clear'); voice('guide_party_start'); confetti(S.w.portal.x, S.w.portal.y); S.shake = 0.3;
  const eb = $('end-box'); eb.innerHTML = '<h2>Stage ' + (S.si + 1) + ' clear!</h2><p>Bonus +' + bonus + '</p><p class="sm">Shields kept: ' + S.rk.shield + ' &middot; Time ' + Math.round(S.stageT) + 's</p>'; eb.style.display = 'block';
}
function cometDone(c, res) {
  const w = S.w;
  if (res === 1) {
    S.delivered++; S.runComets++; award(P.comet_points, w.portal.x, w.portal.y, '#c4b5fd'); burst(w.portal.x, w.portal.y, 0xc4b5fd, 3.4); sfx('goal'); voice('guide_celebrate');
    if (S.delivered === P.quotas[S.si]) { setHint('Portal open! P1: fly into the glowing portal!', 5); confetti(w.portal.x, w.portal.y); } else setHint('Comet delivered ' + S.delivered + ' / ' + P.quotas[S.si] + '!', 2.5);
  } else { burst(c.x, Math.max(0.5, Math.min(FH, c.y)), res === 2 ? 0xfb923c : 0x94a3b8, 1.2); sfx('miss'); }
}
function crashRocket(r, w) {
  const p = w.planets.find((q) => Math.hypot(r.x - q.x, r.y - q.y) < q.r + P.rocket_r + 0.05) || w.planets[0];
  let nx = r.x - p.x, ny = r.y - p.y; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; r.x = p.x + nx * (p.r + P.rocket_r + 0.06); r.y = p.y + ny * (p.r + P.rocket_r + 0.06);
  const vn = r.vx * nx + r.vy * ny; if (vn < 0) { r.vx -= (1 + P.bounce) * vn * nx; r.vy -= (1 + P.bounce) * vn * ny; }
  if (r.inv > 0) return;
  r.near = r.near.map(() => 99); r.shield--; r.inv = P.invuln; S.combo = 0; S.shake = 0.35; burst(r.x, r.y, 0xfb7185, 2); sfx('bump'); voice('race_bump'); setHint('Ouch! Too close - gravity pulls harder near a planet. Shields ' + r.shield, 3.5);
  if (r.shield <= 0) endGame(false);
}
function updRocket(h) {
  const r = S.rk, w = S.w, I = S.in;
  let tx = I.tx, ty = I.ty; const tl = Math.hypot(tx, ty); if (tl > 1) { tx /= tl; ty /= tl; }
  r.thrusting = (tx || ty) && r.fuel > 0;
  if (r.thrusting) { r.fuel = Math.max(0, r.fuel - P.fuel_use * h * Math.min(1, tl)); r.ang = Math.atan2(ty, tx); } else r.fuel = Math.min(P.fuel_max, r.fuel + P.fuel_regen * h);
  S.boostCd = Math.max(0, S.boostCd - h); r.inv = Math.max(0, r.inv - h);
  if (I.boost && S.boostCd <= 0 && r.fuel >= P.boost_cost) {
    let dx = r.vx, dy = r.vy; const sp = Math.hypot(dx, dy); if (sp < 1) { dx = tx || Math.cos(r.ang); dy = ty || Math.sin(r.ang); } const l = Math.hypot(dx, dy) || 1;
    r.vx += dx / l * P.boost_impulse; r.vy += dy / l * P.boost_impulse; r.fuel -= P.boost_cost; S.boostCd = P.boost_cooldown; sfx('boost'); voice('race_boost'); burst(r.x, r.y, 0xfbbf24, 1.4);
  }
  const hit = rocketStep(w, r, tx, ty, h);
  if (hit) crashRocket(r, w);
  if (r.wcd === P.ring_cd) { burst(r.x, r.y, 0xc4b5fd, 2); sfx('ring'); }
  // slingshot detection: a close, clean pass around a planet earns bonus points when leaving the gravity band
  w.planets.forEach((p, i) => {
    r.nearCd[i] = Math.max(0, r.nearCd[i] - h); const d = Math.hypot(r.x - p.x, r.y - p.y) - p.r - P.rocket_r;
    if (d < P.sling_band) r.near[i] = Math.min(r.near[i], d);
    else if (r.near[i] < 90) {
      if (r.nearCd[i] <= 0) { const close = r.near[i] < P.sling_close; S.slings += close ? 1 : 0; award(close ? P.sling_points : P.pass_points, r.x, r.y, close ? '#fde047' : '#a5f3fc'); pop(close ? 'SLINGSHOT!' : 'Nice pass', r.x, r.y + 2, '#fde047'); sfx('sling'); burst(r.x, r.y, 0xfde047, 1.8); r.nearCd[i] = P.sling_cd; if (close) setHint('Slingshot! Passing close to a planet swings you around and speeds you up.', 4); }
      r.near[i] = 99;
    }
  });
  const st = ST[S.si];
  st.coins.forEach((c, i) => { if (S.coins[i] && Math.hypot(r.x - c[0], r.y - c[1]) < P.coin_r + 0.3) { S.coins[i] = false; S.coinsGot++; r.fuel = Math.min(P.fuel_max, r.fuel + P.coin_fuel); award(P.coin_points, c[0], c[1], '#fde047'); burst(c[0], c[1], 0xfde047, 1.1); sfx('coin'); } });
  r.nudgeCd = Math.max(0, r.nudgeCd - h);
  S.comets.forEach((c) => { if (r.nudgeCd <= 0 && Math.hypot(r.x - c.x, r.y - c.y) < P.rocket_r + P.comet_r + 0.35) { c.vx = c.vx * 0.4 + r.vx * 0.8; c.vy = c.vy * 0.4 + r.vy * 0.8; r.nudgeCd = P.nudge_cd; pop('Nudge!', c.x, c.y + 1, '#a5f3fc'); sfx('flip'); } });
  if (Math.hypot(r.x - w.portal.x, r.y - w.portal.y) < P.portal_r + 0.5) {
    if (S.delivered >= P.quotas[S.si]) clearStage();
    else if (S.t - S.lastPortalHint > 5) { S.lastPortalHint = S.t; setHint('The portal needs ' + (P.quotas[S.si] - S.delivered) + ' more comets - P2 can sling them in with buoys!', 4); }
  }
}
function updComets(h) {
  const w = S.w, si = S.si;
  S.launchT -= h;
  if (S.launchT <= 0 && S.comets.length < 2 && S.launched < P.supply[si]) { S.comets.push(newComet(w, S.launched)); S.launched++; S.launchT = P.interval[si]; burst(w.launcher.x, w.launcher.y, 0xf9a8d4, 1.6); confetti(w.launcher.x + 1, w.launcher.y); }
  for (let i = S.comets.length - 1; i >= 0; i--) { const c = S.comets[i], res = stepComet(w, c, h); if (c.ring >= 0) { burst(c.x, c.y, 0x67e8f9, 1.6); sfx('ring'); } if (res) { cometDone(c, res); S.comets.splice(i, 1); } }
  if (S.launched >= P.supply[si] && S.comets.length === 0 && S.delivered < P.quotas[si] && S.phase === 'play') { setHint('Out of comets!', 3); endGame(false); }
}
function cursorTarget() { // what Enter would do right now
  const w = S.w, c = S.cur;
  for (const g of w.rings) if (Math.hypot(c.x - g.ax, c.y - g.ay) < P.snap_r || Math.hypot(c.x - g.bx, c.y - g.by) < P.snap_r) return { t: 'ring', g };
  for (let i = 0; i < w.buoys.length; i++) if (Math.hypot(c.x - w.buoys[i].x, c.y - w.buoys[i].y) < P.snap_r) return { t: 'cycle', i };
  return { t: 'place' };
}
function pressAction(who) {
  const w = S.w, c = S.cur, tg = cursorTarget();
  if (tg.t === 'ring') { tg.g.on = !tg.g.on; sfx('ring'); burst(c.x, c.y, 0xc4b5fd, 1.6); setHint('Warp ring ' + (tg.g.on ? 'ON: comets that enter come out the other ring!' : 'off'), 3); const lan = rViz.filter((v) => w.rings[v.i] === tg.g); lan.forEach((v) => { if (v.lan.acts.act) v.lan.acts.act.reset().play(); }); }
  else if (tg.t === 'cycle') { const b = w.buoys[tg.i]; if (b.s > 0) { b.s = -1; sfx('flip'); setHint('Repel buoy: it pushes things away. Press again to pick it up.', 3); } else { w.buoys.splice(tg.i, 1); sfx('flip'); setHint('Buoy picked up.', 2); } burst(c.x, c.y, 0xfb923c, 1.2); }
  else if (w.buoys.length < P.buoys_max[S.si]) {
    if (w.planets.some((p) => Math.hypot(c.x - p.x, c.y - p.y) < p.r + 0.8)) { setHint('Too close to a planet - place buoys in open space.', 2); return; }
    w.buoys.push({ x: c.x, y: c.y, s: 1 }); sfx('place'); burst(c.x, c.y, 0x67e8f9, 1.5); setHint('Buoy placed: a mini gravity well that pulls comets toward it!', 3.5);
  } else setHint('No buoys left - press Enter on a buoy to flip or pick it up.', 2.5);
}
function aiRoleNow() { return (!seen.p1 && !seen.p2) ? 'BOTH' : ((seen.p2 && !seen.p1) ? 'P1' : 'P2'); }

// ---------- input ----------
function readInputs() {
  const k = (c) => !!keys[c], I = S.in;
  let tx = (k('KeyD') ? 1 : 0) - (k('KeyA') ? 1 : 0), ty = (k('KeyW') ? 1 : 0) - (k('KeyS') ? 1 : 0), boost = k('Space');
  let cx = (k('ArrowRight') ? 1 : 0) - (k('ArrowLeft') ? 1 : 0), cy = (k('ArrowUp') ? 1 : 0) - (k('ArrowDown') ? 1 : 0), act = k('Enter');
  let pads = []; try { pads = navigator.getGamepads ? Array.from(navigator.getGamepads()) : []; } catch (e) { pads = []; }
  for (let i = 0; i < 4; i++) {
    const gp = pads[i]; if (!gp || !gp.connected) continue;
    let ax = gp.axes[0] || 0, ay = -(gp.axes[1] || 0); if (Math.abs(ax) < 0.2) ax = 0; if (Math.abs(ay) < 0.2) ay = 0;
    const b = (n) => !!(gp.buttons[n] && gp.buttons[n].pressed); if (b(14)) ax -= 1; if (b(15)) ax += 1; if (b(12)) ay += 1; if (b(13)) ay -= 1;
    const w = i % 2 === 0 ? 'p1' : 'p2';
    if (w === 'p1') { tx += ax; ty += ay; boost = boost || b(0); } else { cx += ax; cy += ay; act = act || b(0); }
    if (ax || ay || b(0)) { seen[w] = true; lastHuman[w] = S.t; anyInput(); }
  }
  tx = Math.max(-1, Math.min(1, tx)); ty = Math.max(-1, Math.min(1, ty)); cx = Math.max(-1, Math.min(1, cx)); cy = Math.max(-1, Math.min(1, cy));
  if (tx || ty || boost) lastHuman.p1 = S.t; if (cx || cy || act) lastHuman.p2 = S.t;
  I.tx = tx; I.ty = ty; I.boost = boost; I.cx = cx; I.cy = cy; I.act = act;
}
window.addEventListener('keydown', (e) => {
  if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter'].indexOf(e.code) >= 0) e.preventDefault();
  if (e.repeat) return;
  if (e.code === 'Tab') { S.ai = !S.ai; S.aiManual = true; S.aiRole = aiRoleNow(); setHint('AI buddy ' + (S.ai ? 'ON (plays ' + S.aiRole + ')' : 'off'), 2.5); voice('guide_follow'); return; }
  if (e.code === 'KeyR') { resetRun(); return; }
  if ((S.phase === 'win' || S.phase === 'lose') && S.endT > 1.2 && (e.code === 'Enter' || e.code === 'Space')) { resetRun(); return; }
  if (e.code === 'Enter') edge.enter = true;
  setKey(e.code, true, true);
});
window.addEventListener('keyup', (e) => { setKey(e.code, false); });
window.addEventListener('blur', () => { Object.keys(keys).forEach((c) => { keys[c] = false; }); });

// ---------- AI buddy ----------
function aiThink(h) {
  const w = S.w, r = S.rk, a1 = S.a1, a2 = S.a2, I = S.in, role = S.aiRole;
  const idle1 = S.t - lastHuman.p1 > P.ai_idle_secs, idle2 = S.t - lastHuman.p2 > P.ai_idle_secs;
  if (role !== 'P2' && idle1) {
    a1.t -= h;
    if (a1.t <= 0) {
      a1.t = 0.18; let tgt = w.portal;
      if (S.delivered < P.quotas[S.si] || S.coins.some((c) => c)) { const hv = { x: ST[S.si].start[0], y: ST[S.si].start[1] }; tgt = hv; let bd = 1e9; ST[S.si].coins.forEach((c, i) => { const d = Math.hypot(c[0] - r.x, c[1] - r.y); if (S.coins[i] && d < bd) { bd = d; tgt = { x: c[0], y: c[1] }; } }); if (bd > 1e8 && S.delivered >= P.quotas[S.si]) tgt = w.portal; }
      a1.d = planRocket(w, r, tgt);
    }
    I.tx = a1.d[0]; I.ty = a1.d[1]; I.boost = false;
  }
  if (role !== 'P1' && idle2) {
    a2.t -= h; I.cx = 0; I.cy = 0; I.act = false;
    if (a2.act) {
      const dx = a2.act.tx - S.cur.x, dy = a2.act.ty - S.cur.y, d = Math.hypot(dx, dy);
      if (d > 0.35) { const sp = Math.min(1, d * 1.2); I.cx = dx / d * sp; I.cy = dy / d * sp; }
      else { a2.pt -= h; if (a2.pt <= 0) { pressAction('ai'); a2.presses--; a2.pt = 0.3; if (a2.presses <= 0) { a2.act = null; a2.t = P.ai_plan_secs; } } }
    } else if (a2.t <= 0) {
      a2.t = P.ai_plan_secs; const cs = S.comets.map((c) => c); for (let n = 0; cs.length < 3; n++) cs.push(newComet(w, S.launched + n));
      const pl = planBuddy(w, cs, P.buoys_max[S.si]); if (pl.act) { a2.act = pl.act; a2.presses = pl.act.presses; a2.pt = 0.1; }
    }
  }
}

// ---------- update ----------
function update(h) {
  S.t += h; readInputs();
  const I = S.in;
  if (S.phase === 'intro') { S.introT += h; if (S.ai && S.introT > 1.6) anyInput(); S.hint = ''; return; }
  if (S.phase === 'clear') { S.endT += h; if (S.endT > 2.8) { const nx = S.si + 1; $('end-box').style.display = 'none'; if (nx >= ST.length) endGame(true); else { S.phase = 'play'; loadStage(nx); if (nx === 2) voice('race_final_lap'); } } return; }
  if (S.phase !== 'play') { S.endT += h; return; }
  S.stageT += h; S.hintT -= h; S.comboT -= h; if (S.comboT <= 0) S.combo = 0;
  if (!S.aiManual) S.ai = !(seen.p1 && seen.p2); S.aiRole = aiRoleNow();
  if (S.ai) aiThink(h);
  const c = S.cur; c.x = Math.max(1, Math.min(FW - 1, c.x + I.cx * P.cursor_speed * h)); c.y = Math.max(1.4, Math.min(FH - 1, c.y + I.cy * P.cursor_speed * h));
  if (edge.enter) { edge.enter = false; pressAction('human'); }
  if (I.act && !S.padAct) { S.padAct = true; if (!keys.Enter) pressAction('pad'); } if (!I.act) S.padAct = false;
  updRocket(h); if (S.phase !== 'play') return; updComets(h);
}

// ---------- render ----------
const $hud = { tl: $('hud-tl'), hint: $('hint-box'), score: $('score-box'), sub: $('sub-box') }, cache = {};
function setText(el, key, html) { if (cache[key] !== html) { cache[key] = html; el.innerHTML = html; } }
function bar(v, max, col) { return '<span class="bar"><i style="width:' + Math.round(100 * Math.max(0, Math.min(1, v / max))) + '%;background:' + col + '"></i></span>'; }
function updHud() {
  const r = S.rk, si = S.si, q = P.quotas[si]; if (!r) { setText($hud.hint, 'hint', P.tips[0]); return; }
  setText($hud.tl, 'tl', 'POCKET SOLAR SLINGSHOT<br>Stage ' + (si + 1) + ': ' + P.stage_names[si] + '<br>Comets ' + S.delivered + ' / ' + q + (S.delivered >= q ? ' (portal open)' : '') + '<br>Coins ' + S.coinsGot);
  setText($hud.score, 'score', 'SCORE ' + S.score + '<br>Combo x' + mult() + (S.combo > 0 ? ' (' + S.combo + ')' : '') + '<br>Slingshots ' + S.slings + '<br>Best ' + Math.max(S.best, S.score));
  let h = S.hint; if (S.hintT <= 0 || !h) { h = P.tips[Math.floor(S.t / 7) % P.tips.length]; }
  if (S.phase === 'intro') h = 'Press any key to launch! ' + P.tips[0];
  if (S.phase === 'win') h = 'You slung every comet home! Gravity is awesome.'; if (S.phase === 'lose') h = 'Try again - closer to a planet = stronger pull!';
  setText($hud.hint, 'hint', '<b>STEM:</b> ' + h);
  const tg = S.w ? cursorTarget() : { t: 'place' }, act = tg.t === 'ring' ? 'toggle warp ring' : (tg.t === 'cycle' ? 'flip / pick up buoy' : 'place buoy');
  setText($hud.sub, 'sub', 'Fuel ' + bar(r.fuel, P.fuel_max, '#fbbf24') + ' Shields ' + r.shield + ' &nbsp; Buoys ' + (P.buoys_max[si] - S.w.buoys.length) + ' left &nbsp; Enter: ' + act + ' &nbsp; AI buddy: ' + (S.ai ? 'ON (' + S.aiRole + ')' : 'off') + '<br><span class="sm">P1: WASD thrust, Space boost | P2: Arrows move, Enter place | Tab AI | R reset</span>');
}
function render(dt) {
  const t = S.t, r = S.rk, w = S.w; if (!r || !w) { renderer.render(scene, camera); return; }
  rocketE.holder.position.set(r.x, r.y, 0.2);
  const spd = Math.hypot(r.vx, r.vy), want = r.thrusting ? r.ang : (spd > 0.5 ? Math.atan2(r.vy, r.vx) : Math.PI / 2);
  let d = want - rocketE.holder.rotation.z - Math.PI / 2; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
  rocketE.holder.rotation.z += d * Math.min(1, dt * 8);
  rocketFlame.visible = r.thrusting; rocketFlame.scale.setScalar(1.2 + Math.sin(t * 40) * 0.3); rocketShield.material.opacity = r.inv > 0 ? 0.25 + 0.2 * Math.sin(t * 18) : 0;
  if (r.thrusting) puff(r.x - Math.cos(r.ang) * 0.6, r.y - Math.sin(r.ang) * 0.6, -r.vx * 0.1 - Math.cos(r.ang) * 2, -r.vy * 0.1 - Math.sin(r.ang) * 2);
  exhaust.forEach((e) => { if (e.t < 0.6) { e.t += dt; e.o.position.x += e.vx * dt; e.o.position.y += e.vy * dt; e.o.material.opacity = 1 - e.t / 0.6; e.o.scale.setScalar(0.5 + e.t * 1.6); if (e.t >= 0.6) e.o.visible = false; } });
  pViz.forEach((v, i) => { v.body.rotation.y = t * 0.2 + i; v.wells.forEach((m, k) => { const u = (t * 0.35 + k / 3) % 1; m.scale.setScalar(v.p.r * (4.6 - 3.3 * u)); m.material.opacity = Math.sin(u * Math.PI) * 0.3; }); });
  rViz.forEach((v) => { const on = w.rings[v.i].on; v.tor.material.opacity = on ? 0.95 : 0.22; v.disc.material.opacity = on ? 0.28 + 0.12 * Math.sin(t * 6) : 0; v.tor.rotation.z = t * (on ? 3 : 0.3); v.lan.holder.rotation.z = Math.sin(t * 2 + v.e) * 0.15; });
  coinViz.forEach((e, i) => { e.holder.visible = S.coins[i]; e.holder.rotation.y = t * 2.5 + i; e.holder.position.y = ST[S.si].coins[i][1] + Math.sin(t * 2 + i) * 0.15; });
  const open = S.delivered >= P.quotas[S.si];
  if (portalE) { portalE.holder.scale.setScalar(open ? 1.08 + Math.sin(t * 4) * 0.05 : 0.95); if (portalE.wrap) portalE.wrap.traverse((o) => { if (o.isMesh) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach((m) => { m.transparent = true; m.opacity = open ? 1 : 0.55; }); } }); portalGlow.material.opacity = open ? 0.35 + 0.15 * Math.sin(t * 5) : 0.08; portalGlow.scale.setScalar(open ? 1.3 : 0.8); }
  buoyPool.forEach((b, i) => {
    const bu = w.buoys[i]; b.g.visible = !!bu; if (!bu) return; const col = bu.s > 0 ? 0x67e8f9 : 0xfb923c;
    b.g.position.set(bu.x, bu.y + Math.sin(t * 2 + i) * 0.12, 0.3); [b.core.material, b.range.material, b.halo.material].forEach((m) => m.color.setHex(col)); b.halo.rotation.z = t * 2 * bu.s; b.range.scale.setScalar(0.96 + 0.04 * Math.sin(t * 3));
  });
  cometPool.forEach((q, i) => {
    const c = S.comets[i]; q.g.visible = !!c; if (!c) return; q.g.position.set(c.x, c.y, 0.2); const sp = Math.hypot(c.vx, c.vy) || 1; q.tail.rotation.z = Math.atan2(c.vy, c.vx) + Math.PI / 2; q.tail.scale.y = 0.6 + sp * 0.07;
  });
  // predicted trajectory (dotted arcs): rocket coasting path (pale gold) and the comet / next-launch path (blue)
  const pr = (S.phase === 'play' || S.phase === 'intro') ? pathRocket(w, r, P.predict_steps, P.predict_stride) : [];
  dotsR.forEach((s, i) => { const p = pr[i]; s.visible = !!p; if (p) { s.position.set(p[0], p[1], 0.3); s.material.opacity = 1 - i / 34; s.scale.setScalar(0.34 - i * 0.003); } });
  const cc = S.comets[0] || (S.launched < P.supply[S.si] ? newComet(w, S.launched) : null), pc = (cc && (S.phase === 'play' || S.phase === 'intro')) ? pathComet(w, cc, 520, 17) : [];
  dotsC.forEach((s, i) => { const p = pc[i]; s.visible = !!p; if (p) { s.position.set(p[0], p[1], 0.3); s.material.opacity = S.comets[0] ? 0.9 - i / 40 : 0.4 - i / 90; } });
  const ci = S.cur; cursorG.position.set(ci.x, ci.y, 0.6); cursorG.rotation.z = t * 0.8; cursorG.children.forEach((m) => m.material.color.setHex(S.ai && S.aiRole !== 'P1' && t - lastHuman.p2 > P.ai_idle_secs ? 0xfb923c : 0xa5b4fc));
  kidE.holder.position.set(ci.x + 0.2, ci.y + 1.9 + Math.sin(t * 3) * 0.12, 0.8); kidE.holder.scale.setScalar(0.7);
  racerE.holder.position.y = 1.15 + Math.max(0, Math.sin(t * 5) * 0.25) * (S.phase === 'clear' || S.phase === 'win' ? 2 : 0.2);
  mixers.forEach((m) => m.update(dt)); updFx(dt); updPops(dt);
  S.shake = Math.max(0, S.shake - dt); camera.position.set(CAM.x + (S.shake > 0 ? (rnd() - 0.5) * S.shake * 1.2 : 0), CAM.y + (S.shake > 0 ? (rnd() - 0.5) * S.shake * 1.2 : 0), CAM.z); camera.lookAt(FW / 2, 11, 0);
  renderer.render(scene, camera);
}
let last = performance.now(), acc = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; acc += dt;
  let n = 0; while (acc >= DT && n++ < 6) { update(DT); acc -= DT; }
  updHud(); render(dt); requestAnimationFrame(frame);
}
loadStage(0); loadAll(); requestAnimationFrame(frame);
