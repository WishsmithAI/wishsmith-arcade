// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
// MIT License - Wishsmith
// Pocket Solar Slingshot (orbital_planet_slingshot): STEM gravitational-slingshot co-op.
// P1 pilots the retro rocket through planetary gravity wells (inverse-square pull, with a dotted predicted arc);
// P2 drops gravity buoys and toggles warp rings so comets are slung cleanly into the goal portal.
// Exports: buildPassport, buildWeb, buildGodot. Zero imports; web and Godot read the same recipe params.

const DEFAULT_PARAMS = /*P_BEGIN*/{
  "field_w": 40,
  "field_h": 22,
  "step_dt": 0.016667,
  "soft": 1.4,
  "rocket_r": 0.6,
  "rocket_thrust": 9.5,
  "rocket_max_speed": 14,
  "rocket_drag": 0.04,
  "bounce": 0.35,
  "fuel_max": 100,
  "fuel_use": 24,
  "fuel_regen": 7,
  "boost_impulse": 5.5,
  "boost_cost": 22,
  "boost_cooldown": 1.1,
  "shields": 3,
  "invuln": 1.6,
  "comet_r": 0.5,
  "comet_life": 22,
  "comet_jitter": [0,0.07,-0.07,0.03,-0.04],
  "portal_r": 1.9,
  "coin_r": 1,
  "coin_fuel": 22,
  "buoy_gm": 46,
  "buoy_range": 9,
  "buoy_soft": 1,
  "ring_r": 1.2,
  "ring_cd": 0.6,
  "nudge_cd": 0.35,
  "cursor_speed": 15,
  "snap_r": 1.6,
  "sling_band": 2.4,
  "sling_close": 1.5,
  "sling_cd": 4,
  "coin_points": 100,
  "comet_points": 500,
  "sling_points": 250,
  "pass_points": 100,
  "clear_points": 1000,
  "shield_points": 300,
  "time_bonus": 20,
  "combo_window": 6,
  "combo_max": 5,
  "predict_steps": 150,
  "predict_stride": 5,
  "ai_plan_secs": 0.9,
  "ai_idle_secs": 1.3,
  "buoys_max": [3,3,4],
  "quotas": [3,4,5],
  "supply": [8,9,10],
  "interval": [6,5.2,4.6],
  "par_time": [70,95,120],
  "stage_names": ["Pebble Pass","Twin Moons","Ringed Giant"],
  "tips": ["Closer to a planet = stronger pull!","Gravity pulls harder the closer you get - fly wide to stay safe.","A slingshot swings you around a planet and flings you faster.","Buoys are mini gravity wells: P2 can bend a comet toward the portal.","Heavier planets pull harder. Try going around the big one.","Warp rings link two places - the comet keeps its speed!"],
  "stages": [
    {"start":[5,6],"portal":[35,14],"launcher":[3,17,7.5,-2.2],"planets":[[19,10,80,1.9,0]],"rings":[],"coins":[[10,12],[14,5],[24,16],[28,8],[32,19]]},
    {"start":[4,4],"portal":[35,5],"launcher":[3,18,8,-2],"planets":[[14,12,70,1.7,1],[27,9,90,2.1,2]],"rings":[[8,6,31,17]],"coins":[[8,15],[20,4],[21,17],[33,11],[37,18],[11,8]]},
    {"start":[4,18],"portal":[36,4],"launcher":[3,19,8,-1.5],"planets":[[20,11,150,2.6,3],[10,15,50,1.3,4],[31,6,60,1.5,1]],"rings":[[6,10,34,11],[14,4,26,18]],"coins":[[7,6],[13,19],[27,14],[36,9],[22,3],[30,20],[17,8]]}
  ]
}/*P_END*/;
const DEFAULT_THEME = {sky: '#0b1026', ground: '#2a2f55', accent: '#a5b4fc'};
const DEFAULT_ASSETS = ['vehicle_rocket_retro', 'human_astronaut_kid', 'landmark_magic_portal', 'plat_star_coin', 'plat_floating_island', 'anim_cozy_lantern_sway', 'party_cannon_confetti', 'anim_hero_racer'];

function isObj(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
function cleanColor(c, d) { return (typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c)) ? c : d; }
function norm(recipe) {
  const r = isObj(recipe) ? recipe : {};
  const th = isObj(r.theme) ? r.theme : {};
  return {
    id: String(r.id || 'orbital_planet_slingshot').replace(/[^A-Za-z0-9_-]/g, ''),
    title: String(r.title || 'Pocket Solar Slingshot'),
    genre: String(r.genre || 'orbital_planet_slingshot').replace(/[^A-Za-z0-9_-]/g, ''),
    tagline: String(r.tagline || ''),
    pantry_assets: Array.isArray(r.pantry_assets) ? r.pantry_assets.slice(0, 10) : DEFAULT_ASSETS.slice(),
    theme: { sky: cleanColor(th.sky, DEFAULT_THEME.sky), ground: cleanColor(th.ground, DEFAULT_THEME.ground), accent: cleanColor(th.accent, DEFAULT_THEME.accent) },
    params: Object.assign({}, DEFAULT_PARAMS, isObj(r.params) ? r.params : {})
  };
}
function payload(r) { return { id: r.id, title: r.title, genre: r.genre, theme: r.theme, params: r.params }; }
function escHtml(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

const WEB_HTML = String.raw`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=1280">
<title>__TITLE__</title>
<style>
html, body { margin: 0; padding: 0; background: #060818; overflow: hidden; font-family: Verdana, Geneva, sans-serif; }
#stage { position: relative; width: 1280px; height: 720px; margin: 0 auto; overflow: hidden; }
#game-canvas { display: block; width: 1280px; height: 720px; }
[data-hud="true"] { position: absolute; box-sizing: border-box; background: rgba(11, 16, 38, 0.74); border: 2px solid __ACCENT__; border-radius: 12px; color: #eef2ff; padding: 7px 10px; font-size: 13px; line-height: 1.35; pointer-events: none; text-shadow: 0 1px 2px #000; }
#hud-tl { left: 10px; top: 10px; width: 164px; }
#score-box { right: 10px; top: 10px; width: 180px; }
#hint-box { top: 8px; left: 180px; right: 196px; text-align: center; font-size: 15px; min-height: 40px; }
#sub-box { left: 180px; right: 240px; bottom: 8px; text-align: center; font-size: 13px; }
#sub-box .sm { font-size: 11px; color: #c7d2fe; }
.bar { display: inline-block; vertical-align: middle; width: 90px; height: 9px; background: #1e2447; border-radius: 5px; overflow: hidden; }
.bar i { display: block; height: 100%; }
#pops { position: absolute; left: 0; top: 0; width: 1280px; height: 720px; pointer-events: none; overflow: hidden; }
.pop { position: absolute; transform: translate(-50%, -50%); font-weight: bold; font-size: 20px; text-shadow: 0 2px 4px #000; white-space: nowrap; }
#end-box { display: none; position: absolute; left: 400px; top: 200px; width: 480px; text-align: center; background: rgba(11, 16, 38, 0.9); border: 3px solid __ACCENT__; border-radius: 18px; color: #eef2ff; padding: 18px; pointer-events: none; }
#end-box h2 { margin: 0 0 8px; font-size: 32px; color: __ACCENT__; }
#end-box p { margin: 6px 0; font-size: 17px; }
#end-box .sm { font-size: 13px; color: #c7d2fe; }
</style>
</head>
<body>
<div id="stage">
<canvas id="game-canvas" width="1280" height="720"></canvas>
<div id="pops"></div>
<div id="hud-tl" data-hud="true">POCKET SOLAR SLINGSHOT</div>
<div id="hint-box" data-hud="true">Closer to a planet = stronger pull!</div>
<div id="score-box" data-hud="true">SCORE 0</div>
<div id="sub-box" data-hud="true">Fuel 100 &nbsp; Shields 3</div>
<div id="end-box"></div>
</div>
<script type="module" src="./game.js"></script>
</body>
</html>
`;
const WEB_JS = String.raw`// MIT License - Wishsmith
// Pocket Solar Slingshot: STEM gravity co-op. P1 flies the retro rocket through planetary gravity wells,
// P2 places gravity buoys and toggles warp rings to sling comets into the goal portal.
import * as THREE from './toybox_juice/vendor/three.module.js';
import { GLTFLoader } from './toybox_juice/vendor/GLTFLoader.js';
import * as SkeletonUtils from './toybox_juice/vendor/SkeletonUtils.js';

const RECIPE = __RECIPE_JSON__;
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
`;

const GD_MAIN = String.raw`extends Node3D
## MIT License - Wishsmith
## Pocket Solar Slingshot (orbital_planet_slingshot), Godot 4 target.
## P1 flies the retro rocket (CharacterBody3D, WASD thrust + Space boost) through planetary gravity wells.
## P2 (Arrows + Enter) drops gravity buoys and toggles warp rings so comets are slung into the goal portal.
## The play field is the x/y plane (z = 0); the dusty floor StaticBody3D has its top surface at y = 0.

const RECIPE_JSON: String = __RECIPE_LITERAL__

class Body:
	var x: float = 0.0; var y: float = 0.0; var vx: float = 0.0; var vy: float = 0.0; var fuel: float = 100.0; var wcd: float = 0.0; var age: float = 0.0
	var ring: int = -1

class World:
	var planets: Array = []; var pcol: Array = []; var rings: Array = []; var buoys: Array = []; var portal: Vector2 = Vector2.ZERO
	var launcher: Array = []

class Ent:
	var kind: String = ""; var size: float = 1.0; var node: Node3D = null; var wrap: Node3D = null; var anim: AnimationPlayer = null
	var idle_clip: String = ""; var act_clip: String = ""; var decor: bool = false

const ASSET_IDS: Dictionary = {
	"rocket": "vehicle_rocket_retro", "kid": "human_astronaut_kid", "portal": "landmark_magic_portal", "coin": "plat_star_coin",
	"island": "plat_floating_island", "lantern": "anim_cozy_lantern_sway", "cannon": "party_cannon_confetti", "racer": "anim_hero_racer"
}
const ASSET_SIZE: Dictionary = {"rocket": 2.1, "kid": 1.9, "portal": 4.6, "coin": 1.2, "island": 1.5, "lantern": 1.6, "cannon": 2.2, "racer": 2.2}
const ASSET_CLIPS: Dictionary = {"kid": ["wave", "idle"], "portal": ["pulse", "idle"], "lantern": ["idle"], "racer": ["idle"]}
const PCOL: Array = ["#fbbf77", "#7dd3fc", "#f9a8d4", "#c4b5fd", "#86efac"]
const PLAN_K: int = 1
const PLAN_H: float = 0.0333333

var P: Dictionary = {}; var TH: Dictionary = {}; var ST: Array = []; var FW: float = 40.0; var FH: float = 22.0; var q_soft: float = 1.4
var q_bgm: float = 46.0; var q_brange: float = 9.0; var q_bsoft: float = 1.0; var q_ringr: float = 1.2; var q_ringcd: float = 0.6
var q_cr: float = 0.5; var q_pr: float = 1.9; var q_rr: float = 0.6; var q_thrust: float = 9.5; var q_drag: float = 0.04; var q_maxv: float = 14.0

# game state
var phase: String = "intro"; var t: float = 0.0; var intro_t: float = 0.0; var score: int = 0; var combo: int = 0; var combo_t: float = 0.0
var combo_peak: int = 0; var best: int = 0; var si: int = 0; var stage_t: float = 0.0; var hint_text: String = ""; var hint_t: float = 0.0
var ai_on: bool = true; var ai_manual: bool = false; var ai_role: String = "BOTH"; var w: World = null; var comets: Array = []; var delivered: int = 0
var launched: int = 0; var launch_t: float = 2.0; var coins_on: Array = []; var coins_got: int = 0; var slings: int = 0; var run_comets: int = 0
var boost_cd: float = 0.0; var end_t: float = 0.0; var cur: Vector2 = Vector2(20.0, 11.0); var shake: float = 0.0; var last_portal_hint: float = -9.0
var banner_text: String = ""; var seen_p1: bool = false; var seen_p2: bool = false; var last_h1: float = -99.0; var last_h2: float = -99.0
var tab_prev: bool = false; var r_prev: bool = false; var enter_prev: bool = false; var in_tx: float = 0.0; var in_ty: float = 0.0
var in_boost: bool = false; var in_cx: float = 0.0; var in_cy: float = 0.0; var in_act: bool = false; var in_act_edge: bool = false

# rocket
var rk: Body = null; var rk_ang: float = 1.5708; var rk_shield: int = 3; var rk_inv: float = 0.0; var rk_thrusting: bool = false
var rk_near: Array = []; var rk_near_cd: Array = []; var rk_nudge_cd: float = 0.0

# ai
var a1_d: Vector2 = Vector2.ZERO; var a1_t: float = 0.0; var a2_act: Dictionary = {}; var a2_t: float = 0.5; var a2_presses: int = 0
var a2_pt: float = 0.0; var plan_on: bool = false; var plan_acts: Array = []; var plan_i: int = 0; var plan_best: Dictionary = {}
var plan_best_s: float = 0.0; var plan_w: World = null; var plan_comets: Array = []

# scene nodes
var cam: Camera3D = null; var env: Environment = null; var rocket_body: CharacterBody3D = null; var rocket_ent: Ent = null; var kid_ent: Ent = null
var racer_ent: Ent = null; var portal_ent: Ent = null; var cannon_ent: Ent = null; var stage_root: Node3D = null; var pviz: Array = []
var rviz: Array = []; var coin_ents: Array = []; var buoy_pool: Array = []; var comet_pool: Array = []; var dots_r: Array = []; var dots_c: Array = []
var cursor_node: Node3D = null; var cursor_mats: Array = []; var flame: MeshInstance3D = null; var shield_mat: StandardMaterial3D = null
var portal_glow: MeshInstance3D = null; var portal_glow_mat: StandardMaterial3D = null; var tex_glow: GradientTexture2D = null
var rng: RandomNumberGenerator = null; var fx_star: Array = []; var fx_ring: Array = []; var fx_smat: Array = []; var fx_rmat: Array = []
var fx_t: Array = []; var fx_life: Array = []; var fx_sc: Array = []; var fx_head: int = 0; var exhaust: Array = []; var exhaust_t: Array = []
var exhaust_v: Array = []; var ex_head: int = 0; var pops: Array = []; var pop_head: int = 0; var hud_tl: Label = null; var hud_hint: Label = null
var hud_score: Label = null; var hud_sub: Label = null; var hud_banner: Label = null; var hud_t: float = 0.0; var arc_cd: float = 0.0

# audio / glb
var sfx: Node = null; var sfx_script: Resource = null; var sfx_life: float = 0.0; var bark_player: AudioStreamPlayer = null
var bark_at: Dictionary = {}; var _gltf_docs: Array = []; var _gltf_states: Array = []; var _gltf_cache: Dictionary = {}

func _pf(k: String) -> float:
	return float(P.get(k, 0.0))

func _pi(k: String, i: int) -> float:
	var a: Array = P.get(k, [0.0])
	if a.size() == 0:
		return 0.0
	return float(a[mini(i, a.size() - 1)])

func _col(hex: String) -> Color:
	return Color.html(hex)

# ------------------------------------------------------------------ setup
func _ready() -> void:
	var parsed: Variant = JSON.parse_string(RECIPE_JSON); var root_d: Dictionary = {}
	if typeof(parsed) == TYPE_DICTIONARY:
		root_d = parsed
	P = root_d.get("params", {}); TH = root_d.get("theme", {}); ST = P.get("stages", []); FW = _pf("field_w"); FH = _pf("field_h"); q_soft = _pf("soft")
	q_bgm = _pf("buoy_gm"); q_brange = _pf("buoy_range"); q_bsoft = _pf("buoy_soft"); q_ringr = _pf("ring_r"); q_ringcd = _pf("ring_cd")
	q_cr = _pf("comet_r"); q_pr = _pf("portal_r"); q_rr = _pf("rocket_r"); q_thrust = _pf("rocket_thrust"); q_drag = _pf("rocket_drag")
	q_maxv = _pf("rocket_max_speed"); rng = RandomNumberGenerator.new(); rng.seed = 987654
	if ResourceLoader.exists("res://scripts/sfxr.gd"):
		sfx_script = load("res://scripts/sfxr.gd")
	bark_player = AudioStreamPlayer.new(); add_child(bark_player); _make_textures(); _setup_env(); _build_backdrop(); _build_actors(); _build_fx()
	_build_hud(); _load_stage(0); _layout_hud()

func _make_textures() -> void:
	var g := Gradient.new(); g.set_color(0, Color(1, 1, 1, 1)); g.set_color(1, Color(1, 1, 1, 0)); tex_glow = GradientTexture2D.new()
	tex_glow.gradient = g; tex_glow.fill = GradientTexture2D.FILL_RADIAL; tex_glow.fill_from = Vector2(0.5, 0.5); tex_glow.fill_to = Vector2(1.0, 0.5)
	tex_glow.width = 64; tex_glow.height = 64

func _mat(c: Color, rough: float = 0.7) -> StandardMaterial3D:
	var m := StandardMaterial3D.new(); m.albedo_color = c; m.roughness = rough
	return m

func _glow_mat(c: Color, glow: bool) -> StandardMaterial3D:
	var m := StandardMaterial3D.new(); m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD; m.cull_mode = BaseMaterial3D.CULL_DISABLED; m.disable_fog = true; m.albedo_color = c
	if glow:
		m.albedo_texture = tex_glow; m.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	return m

# every procedural mesh is decoration: tag it so floating / buried checks stay quiet
func _mi(mesh: Mesh, m: Material, pos: Vector3, parent: Node) -> MeshInstance3D:
	var mi := MeshInstance3D.new(); mi.mesh = mesh; mi.material_override = m; mi.position = pos; mi.set_meta("allow_float", true)
	mi.set_meta("allow_buried", true); mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; parent.add_child(mi)
	return mi

func _quad(sz: float, m: Material, parent: Node, pos: Vector3 = Vector3.ZERO) -> MeshInstance3D:
	var q := QuadMesh.new(); q.size = Vector2(sz, sz)
	return _mi(q, m, pos, parent)

func _sph(r: float, c: Color, sc: Vector3, pos: Vector3, parent: Node) -> MeshInstance3D:
	var s := SphereMesh.new(); s.radius = r; s.height = r * 2.0; s.radial_segments = 14; s.rings = 7
	var mi: MeshInstance3D = _mi(s, _mat(c), pos, parent); mi.scale = sc
	return mi

func _box(size: Vector3, c: Color, pos: Vector3, parent: Node) -> MeshInstance3D:
	var b := BoxMesh.new(); b.size = size
	return _mi(b, _mat(c), pos, parent)

func _cyl(rt: float, rb: float, h: float, c: Color, pos: Vector3, parent: Node) -> MeshInstance3D:
	var cy := CylinderMesh.new(); cy.top_radius = rt; cy.bottom_radius = rb; cy.height = h; cy.radial_segments = 12
	return _mi(cy, _mat(c), pos, parent)

func _torus(ri: float, ro: float, m: Material, parent: Node) -> MeshInstance3D:
	var tm := TorusMesh.new(); tm.inner_radius = ri; tm.outer_radius = ro; tm.rings = 28; tm.ring_segments = 6
	var mi: MeshInstance3D = _mi(tm, m, Vector3.ZERO, parent); mi.rotation.x = PI / 2.0
	return mi

func _ring_mesh(r0: float, r1: float, segs: int) -> ArrayMesh:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in range(segs):
		var a0: float = TAU * float(i) / float(segs); var a1: float = TAU * float(i + 1) / float(segs); var p00 := Vector3(cos(a0) * r0, sin(a0) * r0, 0.0)
		var p01 := Vector3(cos(a0) * r1, sin(a0) * r1, 0.0); var p10 := Vector3(cos(a1) * r0, sin(a1) * r0, 0.0)
		var p11 := Vector3(cos(a1) * r1, sin(a1) * r1, 0.0); st.add_vertex(p00); st.add_vertex(p01); st.add_vertex(p11); st.add_vertex(p00)
		st.add_vertex(p11); st.add_vertex(p10)
	return st.commit()

func _make_body(kind: String, shape: Shape3D, pos: Vector3) -> Node3D:
	var b: Node3D = null
	if kind == "character":
		b = CharacterBody3D.new()
	else:
		b = StaticBody3D.new()
	var cs := CollisionShape3D.new(); cs.shape = shape; b.add_child(cs); b.position = pos
	return b

func _sph_shape(r: float) -> SphereShape3D:
	var s := SphereShape3D.new(); s.radius = r
	return s

func _clear_named(nm: String) -> void:
	if has_node(nm):
		var old: Node = get_node(nm); remove_child(old); old.free()

func _setup_env() -> void:
	_clear_named("WorldEnvironment"); _clear_named("Camera3D"); _clear_named("Floor"); _clear_named("Rocket"); var we := WorldEnvironment.new()
	we.name = "WorldEnvironment"; env = Environment.new(); env.background_mode = Environment.BG_COLOR
	env.background_color = _col(String(TH.get("sky", "#0b1026")))
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = _col("#8ea2ff")
	env.ambient_light_energy = 0.6; env.tonemap_mode = Environment.TONE_MAPPER_ACES; env.tonemap_exposure = 1.12; env.glow_enabled = true
	env.glow_intensity = 0.6; we.environment = env; add_child(we); var key := DirectionalLight3D.new()
	key.light_color = _col("#fff0d2")
	key.light_energy = 1.1; add_child(key); key.rotation_degrees = Vector3(-50.0, 20.0, 0.0); var rim := DirectionalLight3D.new()
	rim.light_color = _col("#ffc89a")
	rim.light_energy = 0.7; add_child(rim); rim.rotation_degrees = Vector3(-20.0, 200.0, 0.0); cam = Camera3D.new(); cam.name = "Camera3D"
	cam.fov = 45.0; cam.near = 0.5; cam.far = 200.0; cam.position = Vector3(FW / 2.0, 11.6, 34.0); add_child(cam)
	cam.look_at(Vector3(FW / 2.0, 11.0, 0.0), Vector3.UP); cam.current = true

func _build_backdrop() -> void:
	var verts := PackedVector3Array(); var cols := PackedColorArray()
	for i in range(360):
		verts.append(Vector3(-20.0 + rng.randf() * 80.0, -2.0 + rng.randf() * 40.0, -30.0 - rng.randf() * 30.0))
		cols.append(Color.from_hsv(0.55 + rng.randf() * 0.25, 0.35, 0.8 + rng.randf() * 0.2))
	var arrays: Array = []; arrays.resize(Mesh.ARRAY_MAX); arrays[Mesh.ARRAY_VERTEX] = verts; arrays[Mesh.ARRAY_COLOR] = cols; var am := ArrayMesh.new()
	am.add_surface_from_arrays(Mesh.PRIMITIVE_POINTS, arrays); var sm := StandardMaterial3D.new(); sm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	sm.vertex_color_use_as_albedo = true; sm.use_point_size = true; sm.point_size = 3.0; _mi(am, sm, Vector3.ZERO, self)
	# floor: top surface at y = 0
	var fl: Node3D = _make_body("static", _box_shape(Vector3(70.0, 1.0, 14.0)), Vector3(FW / 2.0, -0.5, 0.0)); fl.name = "Floor"; add_child(fl)
	var fm := BoxMesh.new(); fm.size = Vector3(70.0, 1.0, 14.0)
	_mi(fm, _mat(_col(String(TH.get("ground", "#2a2f55"))), 0.95), Vector3.ZERO, fl)
	for i in range(22):
		var s: MeshInstance3D = _sph(1.0, _col("#3a4070") if i % 2 == 0 else _col(String(TH.get("ground", "#2a2f55"))), Vector3(0.8 + rng.randf() * 1.6, 0.18 + rng.randf() * 0.25, 0.7 + rng.randf()), Vector3(-4.0 + rng.randf() * 48.0, -0.1, -4.0 + rng.randf() * 8.0), self)
		s.set_meta("allow_float", true)

func _box_shape(size: Vector3) -> BoxShape3D:
	var s := BoxShape3D.new(); s.size = size
	return s

# ------------------------------------------------------------------ models
func _fallback(kind: String) -> Node3D:
	var g := Node3D.new()
	if kind == "rocket":
		_cyl(0.42, 0.5, 1.5, _col("#f8fafc"), Vector3.ZERO, g)
		_cyl(0.0, 0.42, 0.7, _col("#f43f5e"), Vector3(0.0, 1.1, 0.0), g)
		_sph(0.22, _col("#67e8f9"), Vector3(1.0, 1.0, 0.6), Vector3(0.0, 0.25, 0.4), g)
		_box(Vector3(0.7, 0.6, 0.12), _col("#f43f5e"), Vector3(-0.55, -0.6, 0.0), g)
		_box(Vector3(0.7, 0.6, 0.12), _col("#f43f5e"), Vector3(0.55, -0.6, 0.0), g)
	elif kind == "kid":
		_sph(0.3, _col("#f8fafc"), Vector3(1.0, 1.6, 1.0), Vector3(0.0, 0.2, 0.0), g)
		_sph(0.42, _col("#e2e8f0"), Vector3.ONE, Vector3(0.0, 0.95, 0.0), g)
		_sph(0.3, _col("#67e8f9"), Vector3(1.0, 0.8, 0.6), Vector3(0.0, 0.95, 0.28), g)
	elif kind == "portal":
		_torus(1.2, 1.7, _mat(_col("#a78bfa")), g)
	elif kind == "coin":
		var cn: MeshInstance3D = _cyl(0.5, 0.5, 0.14, _col("#fde047"), Vector3.ZERO, g)
		cn.rotation.x = PI / 2.0
	elif kind == "island":
		_sph(0.7, _col("#86efac"), Vector3(1.2, 0.5, 1.0), Vector3(0.0, 0.1, 0.0), g)
		_cyl(0.7, 0.0, 0.9, _col("#78716c"), Vector3(0.0, -0.6, 0.0), g)
	elif kind == "lantern":
		_cyl(0.2, 0.26, 0.5, _col("#fbbf24"), Vector3.ZERO, g)
		_cyl(0.02, 0.02, 0.6, _col("#94a3b8"), Vector3(0.0, 0.5, 0.0), g)
	elif kind == "cannon":
		_cyl(0.35, 0.5, 1.1, _col("#ec4899"), Vector3.ZERO, g)
		var cr: MeshInstance3D = _torus(0.3, 0.42, _mat(_col("#fde047")), g)
		cr.position = Vector3(0.0, 0.55, 0.0)
	elif kind == "racer":
		_sph(0.3, _col("#fb923c"), Vector3(1.0, 1.9, 1.0), Vector3(0.0, 0.5, 0.0), g)
		_sph(0.3, _col("#fde68a"), Vector3.ONE, Vector3(0.0, 1.3, 0.0), g)
	g.scale = Vector3.ONE * (float(ASSET_SIZE.get(kind, 1.5)) / 2.4)
	return g

func _collect_meshes(n: Node, out: Array) -> void:
	if n is MeshInstance3D:
		out.append(n)
	for c in n.get_children():
		_collect_meshes(c, out)

func _find_ap(n: Node) -> AnimationPlayer:
	if n is AnimationPlayer:
		return n as AnimationPlayer
	for c in n.get_children():
		var r: AnimationPlayer = _find_ap(c)
		if r != null:
			return r
	return null

func _new_ent(kind: String, size: float, parent: Node) -> Ent:
	var e := Ent.new(); e.kind = kind; e.size = size; e.node = Node3D.new(); parent.add_child(e.node); e.wrap = _fallback(kind); e.node.add_child(e.wrap)
	_dress(e)
	return e

func _instance_glb(id: String) -> Node3D:
	var path: String = "res://assets/" + id + ".glb"
	if not FileAccess.file_exists(path):
		return null
	if not _gltf_cache.has(id):
		var doc := GLTFDocument.new(); var state := GLTFState.new(); var err: int = doc.append_from_file(ProjectSettings.globalize_path(path), state)
		if err != OK:
			_gltf_cache[id] = -1
			return null
		_gltf_docs.append(doc); _gltf_states.append(state); _gltf_cache[id] = _gltf_docs.size() - 1
	var idx: int = int(_gltf_cache[id])
	if idx < 0:
		return null
	var n: Node = (_gltf_docs[idx] as GLTFDocument).generate_scene(_gltf_states[idx] as GLTFState)
	if n is Node3D:
		var root: Node3D = n as Node3D; _neutralize_bodies(root)
		return root
	if n != null:
		n.free()
	return null

# imported physics bodies are decoration only: keep them from blocking anything
func _neutralize_bodies(n: Node) -> void:
	if n is CollisionObject3D:
		(n as CollisionObject3D).collision_layer = 0; (n as CollisionObject3D).collision_mask = 0
	if n is CollisionShape3D:
		(n as CollisionShape3D).disabled = true
	for c in n.get_children():
		_neutralize_bodies(c)

func _clip_for(ap: AnimationPlayer, names: Array) -> String:
	var list: PackedStringArray = ap.get_animation_list()
	for want in names:
		for nm in list:
			if String(nm).to_lower() == String(want):
				return String(nm)
	for want in names:
		for nm in list:
			if String(nm).to_lower().find(String(want)) >= 0:
				return String(nm)
	return ""

# swap the procedural fallback for the Pantry model; only anim_* models carry baked clips, others get a procedural bob
func _dress(e: Ent) -> void:
	var id: String = String(ASSET_IDS.get(e.kind, ""))
	if id == "":
		return
	var model: Node3D = _instance_glb(id)
	if model == null:
		return
	var wrap := Node3D.new(); var inner := Node3D.new(); e.node.add_child(wrap); wrap.add_child(inner); inner.add_child(model); var meshes: Array = []
	_collect_meshes(model, meshes); var inv: Transform3D = wrap.global_transform.affine_inverse(); var mn := Vector3(1e9, 1e9, 1e9)
	var mx := Vector3(-1e9, -1e9, -1e9)
	for m in meshes:
		var mi: MeshInstance3D = m; mi.set_meta("allow_float", true); mi.set_meta("allow_buried", true); var bb: AABB = mi.get_aabb()
		var xf: Transform3D = inv * mi.global_transform
		for ix in range(2):
			for iy in range(2):
				for iz in range(2):
					var c: Vector3 = xf * (bb.position + Vector3(bb.size.x * float(ix), bb.size.y * float(iy), bb.size.z * float(iz)))
					mn = Vector3(minf(mn.x, c.x), minf(mn.y, c.y), minf(mn.z, c.z)); mx = Vector3(maxf(mx.x, c.x), maxf(mx.y, c.y), maxf(mx.z, c.z))
	if meshes.size() == 0 or mx.y <= mn.y:
		e.node.remove_child(wrap); wrap.free()
		return
	var sz: Vector3 = mx - mn; var k: float = e.size / maxf(maxf(sz.x, sz.y), maxf(sz.z, 0.001)); inner.position = -(mn + mx) * 0.5
	wrap.scale = Vector3.ONE * k; e.node.remove_child(e.wrap); e.wrap.free(); e.wrap = wrap; e.anim = _find_ap(model)
	if e.anim != null:
		e.idle_clip = _clip_for(e.anim, ASSET_CLIPS.get(e.kind, ["idle"])); e.act_clip = _clip_for(e.anim, ["activate"])
		if e.idle_clip != "":
			var an: Animation = e.anim.get_animation(e.idle_clip)
			if an != null:
				an.loop_mode = Animation.LOOP_LINEAR
			e.anim.play(e.idle_clip)

func _build_actors() -> void:
	rocket_body = _make_body("character", _sph_shape(q_rr), Vector3(5.0, 6.0, 0.0)) as CharacterBody3D; rocket_body.name = "Rocket"
	rocket_body.motion_mode = CharacterBody3D.MOTION_MODE_FLOATING; rocket_body.collision_layer = 4; rocket_body.collision_mask = 1
	add_child(rocket_body); rocket_ent = _new_ent("rocket", float(ASSET_SIZE["rocket"]), rocket_body)
	flame = _quad(1.6, _glow_mat(Color(1.0, 0.65, 0.3, 0.9), true), rocket_body, Vector3(0.0, -1.0, 0.1)); var sh: SphereMesh = SphereMesh.new()
	sh.radius = 0.95; sh.height = 1.9; shield_mat = _glow_mat(Color(0.58, 0.77, 0.99, 0.0), false); _mi(sh, shield_mat, Vector3.ZERO, rocket_body)
	kid_ent = _new_ent("kid", float(ASSET_SIZE["kid"]), self); kid_ent.node.scale = Vector3.ONE * 0.7
	racer_ent = _new_ent("racer", float(ASSET_SIZE["racer"]), self); racer_ent.node.position = Vector3(2.6, 1.15, 1.2)
	for i in range(4):
		var g := Node3D.new(); g.visible = false; add_child(g); var isl: Ent = _new_ent("island", float(ASSET_SIZE["island"]), g)
		var cm: StandardMaterial3D = _glow_mat(Color(0.4, 0.9, 0.95, 0.9), true); var core: MeshInstance3D = _quad(3.0, cm, g)
		var rm: StandardMaterial3D = _glow_mat(Color(0.4, 0.9, 0.95, 0.16), false)
		var rng_mi: MeshInstance3D = _mi(_ring_mesh(q_brange - 0.07, q_brange, 64), rm, Vector3.ZERO, g)
		var hm: StandardMaterial3D = _glow_mat(Color(0.4, 0.9, 0.95, 0.9), false); var halo: MeshInstance3D = _torus(0.88, 1.02, hm, g)
		buoy_pool.append({"g": g, "isl": isl, "cm": cm, "rm": rm, "hm": hm, "halo": halo, "range": rng_mi})
	for i in range(3):
		var cg := Node3D.new(); cg.visible = false; add_child(cg)
		_sph(q_cr, _col("#e0f2fe"), Vector3.ONE, Vector3.ZERO, cg)
		_quad(2.6, _glow_mat(Color(0.6, 0.9, 1.0, 0.9), true), cg); var tm: CylinderMesh = CylinderMesh.new(); tm.top_radius = 0.0; tm.bottom_radius = 0.42
		tm.height = 3.2; var tail: MeshInstance3D = _mi(tm, _glow_mat(Color(0.6, 0.9, 1.0, 0.4), false), Vector3(0.0, 1.6, 0.0), cg); var pv := Node3D.new()
		cg.add_child(pv); cg.remove_child(tail); pv.add_child(tail); comet_pool.append({"g": cg, "pv": pv})
	for i in range(32):
		dots_r.append(_quad(0.34, _glow_mat(Color(1.0, 0.98, 0.78, 0.9), true), self))
		dots_c.append(_quad(0.3, _glow_mat(Color(0.49, 0.83, 0.99, 0.9), true), self)); (dots_r[i] as MeshInstance3D).visible = false
		(dots_c[i] as MeshInstance3D).visible = false
	cursor_node = Node3D.new(); add_child(cursor_node); var cmat: StandardMaterial3D = _glow_mat(Color(0.65, 0.71, 0.99, 0.85), false)
	cursor_mats.append(cmat); _torus(float(P.get("snap_r", 1.6)) - 0.06, float(P.get("snap_r", 1.6)) + 0.06, cmat, cursor_node)
	for i in range(4):
		var a: float = float(i) * PI / 2.0
		var tk: MeshInstance3D = _mi(BoxMesh.new(), cmat, Vector3(cos(a) * (float(P.get("snap_r", 1.6)) + 0.35), sin(a) * (float(P.get("snap_r", 1.6)) + 0.35), 0.0), cursor_node)
		(tk.mesh as BoxMesh).size = Vector3(0.1, 0.5, 0.05); tk.rotation.z = a + PI / 2.0

func _build_fx() -> void:
	for i in range(24):
		var sm: StandardMaterial3D = _glow_mat(Color(1, 1, 1, 0), true); var sq: MeshInstance3D = _quad(2.2, sm, self); sq.visible = false
		fx_star.append(sq); fx_smat.append(sm); var rm: StandardMaterial3D = _glow_mat(Color(1, 1, 1, 0), false)
		var ring: MeshInstance3D = _mi(_ring_mesh(0.8, 1.0, 40), rm, Vector3.ZERO, self); ring.visible = false; fx_ring.append(ring); fx_rmat.append(rm)
		fx_t.append(9.0); fx_life.append(1.0); fx_sc.append(1.0)
	for i in range(28):
		var em: StandardMaterial3D = _glow_mat(Color(1.0, 0.7, 0.42, 0.8), true); var eq: MeshInstance3D = _quad(0.8, em, self); eq.visible = false
		exhaust.append(eq); exhaust_t.append(9.0); exhaust_v.append(Vector2.ZERO)
	for i in range(10):
		var lb := Label3D.new(); lb.billboard = BaseMaterial3D.BILLBOARD_ENABLED; lb.no_depth_test = true; lb.font_size = 56; lb.pixel_size = 0.012
		lb.outline_size = 12; lb.visible = false; add_child(lb); pops.append({"n": lb, "t": 9.0, "x": 0.0, "y": 0.0})

func _label(parent: Node, fs: int, al: int) -> Label:
	var l := Label.new(); l.horizontal_alignment = al as HorizontalAlignment; l.add_theme_font_size_override("font_size", fs)
	l.add_theme_color_override("font_color", Color(0.93, 0.95, 1.0)); l.add_theme_color_override("font_outline_color", Color(0.04, 0.06, 0.16))
	l.add_theme_constant_override("outline_size", 6); l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; parent.add_child(l)
	return l

func _build_hud() -> void:
	var cl := CanvasLayer.new(); add_child(cl); hud_tl = _label(cl, 14, HORIZONTAL_ALIGNMENT_LEFT)
	hud_hint = _label(cl, 17, HORIZONTAL_ALIGNMENT_CENTER); hud_score = _label(cl, 14, HORIZONTAL_ALIGNMENT_RIGHT)
	hud_sub = _label(cl, 13, HORIZONTAL_ALIGNMENT_CENTER); hud_banner = _label(cl, 28, HORIZONTAL_ALIGNMENT_CENTER); hud_banner.visible = false

# the window can report 64x64 under headless runs, so layout always works on a clamped size
func _layout_hud() -> void:
	var raw_vs: Vector2 = get_viewport().get_visible_rect().size; var vs: Vector2 = Vector2(maxf(raw_vs.x, 1280.0), maxf(raw_vs.y, 720.0))
	hud_tl.position = Vector2(10.0, 10.0); hud_tl.size = Vector2(164.0, 100.0); hud_hint.position = Vector2(180.0, 8.0)
	hud_hint.size = Vector2(vs.x - 180.0 - 196.0, 56.0); hud_score.position = Vector2(vs.x - 190.0, 10.0); hud_score.size = Vector2(180.0, 90.0)
	hud_sub.size = Vector2(vs.x - 180.0 - 240.0, 52.0); hud_sub.position = Vector2(180.0, vs.y - 8.0 - 52.0); hud_banner.size = Vector2(640.0, 200.0)
	hud_banner.position = Vector2(vs.x / 2.0 - 320.0, vs.y / 2.0 - 140.0)

# ------------------------------------------------------------------ stage
func _make_world(i: int) -> World:
	var s: Dictionary = ST[i]; var wd := World.new()
	for a in s.get("planets", []):
		var arr: Array = a; wd.planets.append(Vector4(float(arr[0]), float(arr[1]), float(arr[2]), float(arr[3]))); wd.pcol.append(int(arr[4]))
	for a in s.get("rings", []):
		var ar: Array = a; wd.rings.append(PackedFloat32Array([float(ar[0]), float(ar[1]), float(ar[2]), float(ar[3]), 0.0]))
	var pt: Array = s.get("portal", [35, 14]); wd.portal = Vector2(float(pt[0]), float(pt[1])); wd.launcher = s.get("launcher", [3, 17, 7, -2])
	return wd

func _clone_world(src: World) -> World:
	var wd := World.new(); wd.planets = src.planets; wd.pcol = src.pcol; wd.portal = src.portal; wd.launcher = src.launcher
	for g in src.rings:
		wd.rings.append((g as PackedFloat32Array).duplicate())
	for b in src.buoys:
		wd.buoys.append(b)
	return wd

func _load_stage(i: int) -> void:
	si = i; w = _make_world(i); var st: Dictionary = ST[i]; var sp: Array = st.get("start", [5, 6])
	var keep: int = rk_shield if rk != null else int(_pf("shields")); rk = Body.new(); rk.x = float(sp[0]); rk.y = float(sp[1])
	rk.fuel = _pf("fuel_max"); rk_shield = keep; rk_inv = 1.2; rk_ang = PI / 2.0; rk_near = []; rk_near_cd = []
	for p in w.planets:
		rk_near.append(99.0); rk_near_cd.append(0.0)
	rk_nudge_cd = 0.0; rocket_body.position = Vector3(rk.x, rk.y, 0.0); rocket_body.velocity = Vector3.ZERO; comets.clear(); delivered = 0; launched = 0
	launch_t = 1.5; coins_on = []
	for c in st.get("coins", []):
		coins_on.append(true)
	stage_t = 0.0; cur = Vector2(20.0, 11.0); a2_act = {}; plan_on = false; a2_t = 0.5; _build_stage_viz()
	_set_hint("Stage " + str(i + 1) + ": " + String((P.get("stage_names", ["", "", ""]) as Array)[i]) + " - bring " + str(int(_pi("quotas", i))) + " comets to the portal, then fly in!", 5.0)

func _build_stage_viz() -> void:
	if stage_root != null:
		remove_child(stage_root); stage_root.queue_free()
	pviz = []; rviz = []; coin_ents = []; stage_root = Node3D.new(); add_child(stage_root); var st: Dictionary = ST[si]
	for pi in range(w.planets.size()):
		var pv: Vector4 = w.planets[pi]; var pc: Color = _col(String(PCOL[int(w.pcol[pi]) % 5]))
		var body: StaticBody3D = _make_body("static", _sph_shape(pv.w), Vector3(pv.x, pv.y, 0.0)) as StaticBody3D; body.collision_layer = 2
		body.collision_mask = 0; stage_root.add_child(body); var pm: StandardMaterial3D = _mat(pc, 0.55); pm.emission_enabled = true; pm.emission = pc
		pm.emission_energy_multiplier = 0.12; var sm := SphereMesh.new(); sm.radius = pv.w; sm.height = pv.w * 2.0; sm.radial_segments = 32; sm.rings = 16
		var bm: MeshInstance3D = _mi(sm, pm, Vector3.ZERO, body)
		if pv.w > 2.3:
			var rgm: MeshInstance3D = _torus(pv.w * 1.45, pv.w * 1.65, _mat(_col("#e9d5ff"), 0.5), body)
			rgm.rotation.x = 1.25
		var wells: Array = []; var wmats: Array = []
		for k in range(3):
			var wm: StandardMaterial3D = _glow_mat(Color(pc.r, pc.g, pc.b, 0.0), false)
			wells.append(_mi(_ring_mesh(0.94, 1.0, 56), wm, Vector3(pv.x, pv.y, 0.0), stage_root)); wmats.append(wm)
		pviz.append({"body": bm, "wells": wells, "wmats": wmats, "p": pv})
	for ri in range(w.rings.size()):
		var rg: PackedFloat32Array = w.rings[ri]
		for e in range(2):
			var g := Node3D.new(); g.position = Vector3(rg[2 * e], rg[2 * e + 1], 0.0); stage_root.add_child(g)
			var col: Color = Color(0.4, 0.9, 0.95, 0.25) if e == 0 else Color(0.98, 0.57, 0.24, 0.25); var tm: StandardMaterial3D = _glow_mat(col, false)
			var tor: MeshInstance3D = _torus(q_ringr - 0.1, q_ringr + 0.1, tm, g)
			var dm: StandardMaterial3D = _glow_mat(Color(col.r, col.g, col.b, 0.0), false)
			var disc: MeshInstance3D = _mi(_ring_mesh(0.0, q_ringr, 28), dm, Vector3.ZERO, g)
			var lan: Ent = _new_ent("lantern", float(ASSET_SIZE["lantern"]), g); lan.node.position = Vector3(0.0, q_ringr + 0.5, 0.0)
			rviz.append({"g": g, "tm": tm, "dm": dm, "tor": tor, "lan": lan, "i": ri, "e": e, "col": col, "disc": disc})
	for c in st.get("coins", []):
		var ca: Array = c; var ce: Ent = _new_ent("coin", float(ASSET_SIZE["coin"]), stage_root)
		ce.node.position = Vector3(float(ca[0]), float(ca[1]), 0.0); coin_ents.append(ce)
	portal_ent = _new_ent("portal", float(ASSET_SIZE["portal"]), stage_root); portal_ent.node.position = Vector3(w.portal.x, w.portal.y, 0.0)
	portal_glow_mat = _glow_mat(Color(0.77, 0.71, 0.99, 0.1), false)
	portal_glow = _mi(_ring_mesh(0.0, q_pr * 1.1, 32), portal_glow_mat, Vector3(w.portal.x, w.portal.y, -0.2), stage_root); var la: Array = w.launcher
	cannon_ent = _new_ent("cannon", float(ASSET_SIZE["cannon"]), stage_root); cannon_ent.node.position = Vector3(float(la[0]) - 0.8, float(la[1]), 0.0)
	cannon_ent.node.rotation.z = atan2(float(la[3]), float(la[2])) - PI / 2.0
	for i in range(4):
		var de: Ent = _new_ent("island", 1.4 + rng.randf(), stage_root); de.decor = true
		de.node.position = Vector3(4.0 + rng.randf() * 32.0, 3.0 + rng.randf() * 16.0, -5.0 - rng.randf() * 4.0)

# ------------------------------------------------------------------ simulation core (mirrors the web build)
func _grav(wd: World, x: float, y: float) -> Vector2:
	var ax: float = 0.0; var ay: float = 0.0; var s2: float = q_soft * q_soft
	for p in wd.planets:
		var pv: Vector4 = p; var dx: float = pv.x - x; var dy: float = pv.y - y; var r2: float = dx * dx + dy * dy + s2
		var k: float = pv.z / (r2 * sqrt(r2)); ax += dx * k; ay += dy * k
	var bs2: float = q_bsoft * q_bsoft
	for b in wd.buoys:
		var bv: Vector3 = b; var bx: float = bv.x - x; var by: float = bv.y - y; var d: float = sqrt(bx * bx + by * by)
		if d > q_brange:
			continue
		var br2: float = d * d + bs2; var bk: float = bv.z * q_bgm * (1.0 - d / q_brange) / (br2 * sqrt(br2)); ax += bx * bk; ay += by * bk
	return Vector2(ax, ay)

func _warp(wd: World, o: Body) -> int:
	if o.wcd > 0.0:
		return -1
	for i in range(wd.rings.size()):
		var g: PackedFloat32Array = wd.rings[i]
		if g[4] < 0.5:
			continue
		for e in range(2):
			var fx: float = g[2 * e]; var fy: float = g[2 * e + 1]; var tx: float = g[2 * (1 - e)]; var ty: float = g[2 * (1 - e) + 1]
			if Vector2(o.x - fx, o.y - fy).length() < q_ringr:
				var sp: float = maxf(Vector2(o.vx, o.vy).length(), 0.0001); o.x = tx + o.vx / sp * (q_ringr + 0.4); o.y = ty + o.vy / sp * (q_ringr + 0.4)
				o.wcd = q_ringcd
				return i
	return -1

# result: 0 flying, 1 goal, 2 crashed, 3 lost
func _step_comet(wd: World, c: Body, h: float) -> int:
	var g: Vector2 = _grav(wd, c.x, c.y); c.vx += g.x * h; c.vy += g.y * h; c.x += c.vx * h; c.y += c.vy * h; c.age += h
	if c.wcd > 0.0:
		c.wcd -= h
	c.ring = _warp(wd, c)
	if Vector2(c.x - wd.portal.x, c.y - wd.portal.y).length() < q_pr:
		return 1
	for p in wd.planets:
		var pv: Vector4 = p
		if Vector2(c.x - pv.x, c.y - pv.y).length() < pv.w + q_cr:
			return 2
	if c.y < q_cr:
		return 2
	if c.x < -2.0 or c.x > FW + 2.0 or c.y > FH + 2.0 or c.age > _pf("comet_life"):
		return 3
	return 0

func _new_comet(wd: World, n: int) -> Body:
	var l: Array = wd.launcher; var jit: Array = P.get("comet_jitter", [0.0]); var j: float = float(jit[n % jit.size()]); var co: float = cos(j)
	var sn: float = sin(j); var c := Body.new(); c.x = float(l[0]); c.y = float(l[1]); c.vx = float(l[2]) * co - float(l[3]) * sn
	c.vy = float(l[2]) * sn + float(l[3]) * co
	return c

func _copy_body(c: Body) -> Body:
	var b := Body.new(); b.x = c.x; b.y = c.y; b.vx = c.vx; b.vy = c.vy; b.age = c.age; b.wcd = c.wcd; b.fuel = c.fuel
	return b

func _sim_comet(wd: World, c0: Body, steps: int, h: float) -> Vector3:
	var c: Body = _copy_body(c0); var md: float = 1e9
	for i in range(steps):
		var r: int = _step_comet(wd, c, h); md = minf(md, Vector2(c.x - wd.portal.x, c.y - wd.portal.y).length())
		if r == 1:
			return Vector3(1.0, 0.0, float(i) * h)
		if r != 0:
			return Vector3(float(r), md, float(i) * h)
	return Vector3(0.0, md, float(steps) * h)

# rocket physics: returns 2 when it touches a planet
func _rocket_step(wd: World, r: Body, tx: float, ty: float, h: float) -> int:
	var g: Vector2 = _grav(wd, r.x, r.y); var k: float = q_thrust if ((tx != 0.0 or ty != 0.0) and r.fuel > 0.0) else 0.0
	r.vx += (g.x + tx * k - r.vx * q_drag) * h; r.vy += (g.y + ty * k - r.vy * q_drag) * h; var sp: float = Vector2(r.vx, r.vy).length()
	if sp > q_maxv:
		r.vx *= q_maxv / sp; r.vy *= q_maxv / sp
	r.x += r.vx * h; r.y += r.vy * h
	if r.wcd > 0.0:
		r.wcd -= h
	_warp(wd, r); var m: float = 0.9
	if r.x < m:
		r.x = m; r.vx = absf(r.vx) * 0.5
	if r.x > FW - m:
		r.x = FW - m; r.vx = -absf(r.vx) * 0.5
	if r.y < m + 0.3:
		r.y = m + 0.3; r.vy = absf(r.vy) * 0.5
	if r.y > FH - m:
		r.y = FH - m; r.vy = -absf(r.vy) * 0.5
	for p in wd.planets:
		var pv: Vector4 = p
		if Vector2(r.x - pv.x, r.y - pv.y).length() < pv.w + q_rr:
			return 2
	return 0

func _plan_rocket(wd: World, r: Body, tgt: Vector2) -> Vector2:
	var dirs: Array = [Vector2(0, 0), Vector2(1, 0), Vector2(-1, 0), Vector2(0, 1), Vector2(0, -1), Vector2(0.7071, 0.7071), Vector2(-0.7071, 0.7071), Vector2(0.7071, -0.7071), Vector2(-0.7071, -0.7071)]
	var best: Vector2 = Vector2.ZERO; var bs: float = 1e9
	for d in dirs:
		var dv: Vector2 = d; var s: Body = _copy_body(r); var md: float = 1e9; var bad: float = 0.0
		for i in range(80):
			var on: bool = i < 22; var c: int = _rocket_step(wd, s, dv.x if on else 0.0, dv.y if on else 0.0, 0.016667)
			md = minf(md, Vector2(s.x - tgt.x, s.y - tgt.y).length())
			if c != 0:
				bad = 1.0
				break
			for p in wd.planets:
				var pv: Vector4 = p
				if Vector2(s.x - pv.x, s.y - pv.y).length() < pv.w + q_rr + 0.7:
					bad += 0.02
		var sc: float = md + 0.25 * Vector2(s.x - tgt.x, s.y - tgt.y).length() + bad * 40.0
		if dv.x != 0.0 or dv.y != 0.0:
			sc += 0.6
			if r.fuel < 5.0:
				sc += 9.0
		if sc < bs:
			bs = sc; best = dv
	return best

func _eval_world(wd: World, cs: Array) -> float:
	var s: float = 0.0
	for c in cs:
		var q: Vector3 = _sim_comet(wd, c as Body, 360, PLAN_H)
		if int(q.x) == 1:
			s += -1000.0 + q.z * 4.0
		else:
			s += q.y + (3.0 if int(q.x) == 2 else 0.0)
	return s

func _apply_action(wd: World, a: Dictionary) -> World:
	var w2: World = _clone_world(wd); var t_: String = String(a["t"])
	if t_ == "ring":
		var g: PackedFloat32Array = (w2.rings[int(a["i"])] as PackedFloat32Array).duplicate(); g[4] = 0.0 if g[4] > 0.5 else 1.0; w2.rings[int(a["i"])] = g
	elif t_ == "cycle":
		var b: Vector3 = w2.buoys[int(a["i"])]
		if b.z > 0.0:
			w2.buoys[int(a["i"])] = Vector3(b.x, b.y, -1.0)
		else:
			w2.buoys.remove_at(int(a["i"]))
	else:
		w2.buoys.append(Vector3(float(a["x"]), float(a["y"]), float(a["s"])))
	return w2

func _plan_start() -> void:
	plan_w = _clone_world(w); plan_comets = []
	for c in comets:
		plan_comets.append(c)
	var n: int = 0
	while plan_comets.size() < 2:
		plan_comets.append(_new_comet(w, launched + n)); n += 1
	var base: float = _eval_world(plan_w, plan_comets); plan_acts = []
	for i in range(plan_w.rings.size()):
		var g: PackedFloat32Array = plan_w.rings[i]; plan_acts.append({"t": "ring", "i": i, "tx": g[0], "ty": g[1], "presses": 1})
	for i in range(plan_w.buoys.size()):
		var b: Vector3 = plan_w.buoys[i]; plan_acts.append({"t": "cycle", "i": i, "tx": b.x, "ty": b.y, "presses": 1})
	var snap: float = float(P.get("snap_r", 1.6)) + 0.5
	if plan_w.buoys.size() < int(_pi("buoys_max", si)):
		var gx: float = 3.0
		while gx <= 37.0:
			var gy: float = 3.0
			while gy <= 19.0:
				if _plan_spot_ok(Vector2(gx, gy), snap):
					plan_acts.append({"t": "place", "s": 1.0, "x": gx, "y": gy, "tx": gx, "ty": gy, "presses": 1})
					plan_acts.append({"t": "place", "s": -1.0, "x": gx, "y": gy, "tx": gx, "ty": gy, "presses": 2})
				gy += 3.0
			gx += 3.0
	plan_i = 0; plan_best = {}; plan_best_s = base - 8.0; plan_on = true

func _plan_spot_ok(p: Vector2, snap: float) -> bool:
	for pl in w.planets:
		var pv: Vector4 = pl
		if Vector2(p.x - pv.x, p.y - pv.y).length() < pv.w + 1.5:
			return false
	for g in w.rings:
		var rg: PackedFloat32Array = g
		if Vector2(p.x - rg[0], p.y - rg[1]).length() < snap or Vector2(p.x - rg[2], p.y - rg[3]).length() < snap:
			return false
	for b in w.buoys:
		var bv: Vector3 = b
		if Vector2(p.x - bv.x, p.y - bv.y).length() < snap:
			return false
	return true

func _plan_tick() -> void:
	for k in range(PLAN_K):
		if plan_i >= plan_acts.size():
			if not plan_best.is_empty():
				a2_act = plan_best; a2_presses = int(plan_best["presses"]); a2_pt = 0.1
			plan_on = false; a2_t = _pf("ai_plan_secs"); plan_w = null; plan_comets = []
			return
		var a: Dictionary = plan_acts[plan_i]; plan_i += 1
		var sc: float = _eval_world(_apply_action(plan_w, a), plan_comets) + (1.5 if String(a["t"]) == "place" else 0.0)
		if sc < plan_best_s:
			plan_best_s = sc; plan_best = a

# ------------------------------------------------------------------ gameplay helpers
func _mult() -> int:
	return mini(int(_pf("combo_max")), 1 + int(floor(float(combo) / 2.0)))

func _set_hint(s: String, secs: float) -> void:
	hint_text = s; hint_t = secs

func _award(base: int, x: float, y: float, c: Color) -> void:
	var m: int = _mult(); score += base * m; combo += 1; combo_t = _pf("combo_window"); combo_peak = maxi(combo_peak, combo)
	_pop("+" + str(base * m) + (" x" + str(m) if m > 1 else ""), x, y + 1.0, c)
	if _mult() > m:
		_burst(rk.x, rk.y, _col("#fcd34d"), 2.2)
		_pop("COMBO x" + str(_mult()) + "!", x, y + 2.2, _col("#fcd34d"))

func _pop(txt: String, x: float, y: float, c: Color) -> void:
	pop_head = (pop_head + 1) % pops.size(); var d: Dictionary = pops[pop_head]; var lb: Label3D = d["n"]; lb.text = txt; lb.modulate = c; d["t"] = 0.0
	d["x"] = x; d["y"] = y; lb.position = Vector3(x, y, 1.0); lb.visible = true

func _upd_pops(dt: float) -> void:
	for d in pops:
		var pd: Dictionary = d
		if float(pd["t"]) < 1.2:
			pd["t"] = float(pd["t"]) + dt; var lb: Label3D = pd["n"]; lb.position = Vector3(float(pd["x"]), float(pd["y"]) + float(pd["t"]) * 1.6, 1.0)
			lb.modulate.a = clampf(1.2 - float(pd["t"]), 0.0, 1.0)
			if float(pd["t"]) >= 1.2:
				lb.visible = false

func _burst(x: float, y: float, c: Color, sc: float) -> void:
	fx_head = (fx_head + 1) % fx_star.size(); var i: int = fx_head; (fx_star[i] as MeshInstance3D).position = Vector3(x, y, 1.0)
	(fx_ring[i] as MeshInstance3D).position = Vector3(x, y, 0.8); (fx_star[i] as MeshInstance3D).visible = true
	(fx_ring[i] as MeshInstance3D).visible = true; (fx_smat[i] as StandardMaterial3D).albedo_color = Color(c.r, c.g, c.b, 1.0)
	(fx_rmat[i] as StandardMaterial3D).albedo_color = Color(c.r, c.g, c.b, 0.9); fx_t[i] = 0.0; fx_life[i] = 0.8; fx_sc[i] = sc

func _confetti(x: float, y: float) -> void:
	var cols: Array = ["#fde047", "#f472b6", "#67e8f9", "#a78bfa", "#86efac"]
	for i in range(5):
		_burst(x + (rng.randf() - 0.5) * 5.0, y + (rng.randf() - 0.5) * 3.0, _col(String(cols[i])), 1.6 + rng.randf() * 1.6)

func _upd_fx(dt: float) -> void:
	for i in range(fx_star.size()):
		if float(fx_t[i]) < float(fx_life[i]):
			fx_t[i] = float(fx_t[i]) + dt; var k: float = clampf(float(fx_t[i]) / float(fx_life[i]), 0.0, 1.0); var sn: MeshInstance3D = fx_star[i]
			var rg: MeshInstance3D = fx_ring[i]; sn.scale = Vector3.ONE * float(fx_sc[i]) * (0.6 + 2.2 * k)
			rg.scale = Vector3.ONE * float(fx_sc[i]) * (0.5 + 3.4 * k); var sm: StandardMaterial3D = fx_smat[i]; var rm: StandardMaterial3D = fx_rmat[i]
			sm.albedo_color.a = 1.0 - k; rm.albedo_color.a = (1.0 - k) * 0.9
			if k >= 1.0:
				sn.visible = false; rg.visible = false
	for i in range(exhaust.size()):
		if float(exhaust_t[i]) < 0.6:
			exhaust_t[i] = float(exhaust_t[i]) + dt; var eq: MeshInstance3D = exhaust[i]; var ev: Vector2 = exhaust_v[i]
			eq.position += Vector3(ev.x * dt, ev.y * dt, 0.0); eq.scale = Vector3.ONE * (0.5 + float(exhaust_t[i]) * 1.6)
			if float(exhaust_t[i]) >= 0.6:
				eq.visible = false

func _puff(x: float, y: float, vx: float, vy: float) -> void:
	ex_head = (ex_head + 1) % exhaust.size(); var eq: MeshInstance3D = exhaust[ex_head]; eq.position = Vector3(x, y, 0.2); eq.visible = true
	exhaust_t[ex_head] = 0.0; exhaust_v[ex_head] = Vector2(vx, vy)

# ------------------------------------------------------------------ audio helpers
func _sfx_release() -> void:
	if sfx == null:
		return
	sfx.set_process(false); var sp: Variant = sfx.get("_player")
	if sp is AudioStreamPlayer:
		(sp as AudioStreamPlayer).stop(); (sp as AudioStreamPlayer).stream = null
	remove_child(sfx); sfx.free(); sfx = null

func _sfx(kind: String) -> void:
	# no audio device in headless runs; the generator voice would also leak at engine exit there
	if DisplayServer.get_name() == "headless":
		return
	if sfx == null and sfx_script is GDScript:
		var inst: Variant = (sfx_script as GDScript).new()
		if inst is Node:
			sfx = inst as Node; add_child(sfx)
	sfx_life = 0.5
	if sfx != null and sfx.has_method("play_sfx"):
		var map: Dictionary = {"coin": "coin", "boost": "jump", "place": "bank", "flip": "putt", "ring": "stomp", "goal": "victory", "sling": "jump", "bump": "bump", "clear": "victory", "win": "victory", "lose": "bump", "miss": "putt"}
		sfx.call("play_sfx", String(map.get(kind, "coin")))

func _voice(clip: String) -> void:
	if DisplayServer.get_name() == "headless":
		return
	var now: float = float(Time.get_ticks_msec()) / 1000.0
	if bark_at.has(clip) and now - float(bark_at[clip]) < 4.0:
		return
	var path: String = "res://voices/godot_vorbis/" + clip + ".ogg"
	if not FileAccess.file_exists(path) or bark_player == null:
		return
	var stream: AudioStream = AudioStreamOggVorbis.load_from_file(ProjectSettings.globalize_path(path))
	if stream == null:
		return
	bark_at[clip] = now; bark_player.stream = stream; bark_player.play()

# ------------------------------------------------------------------ rules
func _start_run() -> void:
	score = 0; combo = 0; combo_t = 0.0; combo_peak = 0; slings = 0; coins_got = 0; run_comets = 0; rk = null; t = 0.0; end_t = 0.0; banner_text = ""
	last_h1 = -99.0; last_h2 = -99.0; phase = "play"; intro_t = 0.0; _load_stage(0); _voice("guide_coop_join")

func _any_input() -> void:
	if phase == "intro":
		phase = "play"; intro_t = 0.0; banner_text = ""; _voice("guide_coop_join")

func _end_game(win: bool) -> void:
	phase = "win" if win else "lose"; end_t = 0.0
	if win:
		_sfx("win"); _voice("guide_party_win"); _confetti(20.0, 11.0)
	else:
		_sfx("lose"); _voice("race_bump")
	best = maxi(best, score)
	banner_text = ("Solar System Saved!" if win else "Rocket Needs Repairs") + "\nScore " + str(score) + "  Best " + str(best) + "\nComets " + str(run_comets) + "  Coins " + str(coins_got) + "  Slingshots " + str(slings) + "\nPress R to fly again (or Enter / Space)"

func _clear_stage() -> void:
	var bonus: int = int(_pf("clear_points")) + rk_shield * int(_pf("shield_points")) + int(round(maxf(0.0, _pi("par_time", si) - stage_t) * _pf("time_bonus")))
	score += bonus; phase = "clear"; end_t = 0.0; shake = 0.3; _sfx("clear"); _voice("guide_party_start"); _confetti(w.portal.x, w.portal.y)
	banner_text = "Stage " + str(si + 1) + " clear!\nBonus +" + str(bonus) + "\nShields kept: " + str(rk_shield) + "  Time " + str(int(stage_t)) + "s"

func _comet_done(c: Body, res: int) -> void:
	if res == 1:
		delivered += 1; run_comets += 1
		_award(int(_pf("comet_points")), w.portal.x, w.portal.y, _col("#c4b5fd"))
		_burst(w.portal.x, w.portal.y, _col("#c4b5fd"), 3.4)
		_sfx("goal"); _voice("guide_celebrate")
		if delivered == int(_pi("quotas", si)):
			_set_hint("Portal open! P1: fly into the glowing portal!", 5.0); _confetti(w.portal.x, w.portal.y)
		else:
			_set_hint("Comet delivered " + str(delivered) + " / " + str(int(_pi("quotas", si))) + "!", 2.5)
	else:
		_burst(c.x, clampf(c.y, 0.5, FH), _col("#fb923c") if res == 2 else _col("#94a3b8"), 1.2)
		_sfx("miss")

func _crash_rocket() -> void:
	var hit: Vector4 = w.planets[0]
	for p in w.planets:
		var pv: Vector4 = p
		if Vector2(rk.x - pv.x, rk.y - pv.y).length() < pv.w + q_rr + 0.05:
			hit = pv
	var n: Vector2 = Vector2(rk.x - hit.x, rk.y - hit.y); var l: float = maxf(n.length(), 0.0001); n = n / l; rk.x = hit.x + n.x * (hit.w + q_rr + 0.06)
	rk.y = hit.y + n.y * (hit.w + q_rr + 0.06); var vn: float = rk.vx * n.x + rk.vy * n.y; var bn: float = _pf("bounce")
	if vn < 0.0:
		rk.vx -= (1.0 + bn) * vn * n.x; rk.vy -= (1.0 + bn) * vn * n.y
	rocket_body.position = Vector3(rk.x, rk.y, 0.0)
	if rk_inv > 0.0:
		return
	for i in range(rk_near.size()):
		rk_near[i] = 99.0
	rk_shield -= 1; rk_inv = _pf("invuln"); combo = 0; shake = 0.35
	_burst(rk.x, rk.y, _col("#fb7185"), 2.0)
	_sfx("bump"); _voice("race_bump"); _set_hint("Ouch! Too close - gravity pulls harder near a planet. Shields " + str(rk_shield), 3.5)
	if rk_shield <= 0:
		_end_game(false)

func _update_rocket(h: float) -> void:
	var tx: float = in_tx if in_tx != 0.0 else (in_ty * 0.45)
	var ty: float = in_ty; var tl: float = Vector2(tx, ty).length()
	if tl > 1.0:
		tx /= tl; ty /= tl
	rk_thrusting = (tx != 0.0 or ty != 0.0) and rk.fuel > 0.0
	if rk_thrusting:
		rk.fuel = maxf(0.0, rk.fuel - _pf("fuel_use") * h * minf(1.0, tl)); rk_ang = atan2(ty, tx)
	else:
		rk.fuel = minf(_pf("fuel_max"), rk.fuel + _pf("fuel_regen") * h)
	boost_cd = maxf(0.0, boost_cd - h); rk_inv = maxf(0.0, rk_inv - h)
	if in_boost and boost_cd <= 0.0 and rk.fuel >= _pf("boost_cost"):
		var dx: float = rk.vx; var dy: float = rk.vy
		if Vector2(dx, dy).length() < 1.0:
			dx = tx if tx != 0.0 else cos(rk_ang); dy = ty if ty != 0.0 else sin(rk_ang)
		var dl: float = maxf(Vector2(dx, dy).length(), 0.0001); rk.vx += dx / dl * _pf("boost_impulse"); rk.vy += dy / dl * _pf("boost_impulse")
		rk.fuel -= _pf("boost_cost"); boost_cd = _pf("boost_cooldown"); _sfx("boost"); _voice("race_boost")
		_burst(rk.x, rk.y, _col("#fbbf24"), 1.4)
	var hit: int = _rocket_step(w, rk, tx, ty, h)
	# the CharacterBody3D carries the rocket: it starts the step where the integrator began and slides by the new velocity
	rocket_body.velocity = Vector3(rk.vx, rk.vy, 0.0); rocket_body.position = Vector3(rk.x - rk.vx * h, rk.y - rk.vy * h, 0.0)
	rocket_body.move_and_slide(); rk.x = rocket_body.position.x; rk.y = rocket_body.position.y; rocket_body.position.z = 0.0
	if hit != 0:
		_crash_rocket()
	if absf(rk.wcd - _pf("ring_cd")) < 0.00001:
		_burst(rk.x, rk.y, _col("#c4b5fd"), 2.0)
		_sfx("ring")
	for i in range(w.planets.size()):
		var pv: Vector4 = w.planets[i]; rk_near_cd[i] = maxf(0.0, float(rk_near_cd[i]) - h)
		var d: float = Vector2(rk.x - pv.x, rk.y - pv.y).length() - pv.w - q_rr
		if d < _pf("sling_band"):
			rk_near[i] = minf(float(rk_near[i]), d)
		elif float(rk_near[i]) < 90.0:
			if float(rk_near_cd[i]) <= 0.0:
				var close: bool = float(rk_near[i]) < _pf("sling_close")
				if close:
					slings += 1
				_award(int(_pf("sling_points")) if close else int(_pf("pass_points")), rk.x, rk.y, _col("#fde047") if close else _col("#a5f3fc"))
				_pop("SLINGSHOT!" if close else "Nice pass", rk.x, rk.y + 2.0, _col("#fde047"))
				_sfx("sling")
				_burst(rk.x, rk.y, _col("#fde047"), 1.8)
				rk_near_cd[i] = _pf("sling_cd")
				if close:
					_set_hint("Slingshot! Passing close to a planet swings you around and speeds you up.", 4.0)
			rk_near[i] = 99.0
	var coins: Array = ST[si].get("coins", [])
	for i in range(coins.size()):
		var ca: Array = coins[i]
		if bool(coins_on[i]) and Vector2(rk.x - float(ca[0]), rk.y - float(ca[1])).length() < _pf("coin_r") + 0.3:
			coins_on[i] = false; coins_got += 1; rk.fuel = minf(_pf("fuel_max"), rk.fuel + _pf("coin_fuel"))
			_award(int(_pf("coin_points")), float(ca[0]), float(ca[1]), _col("#fde047"))
			_burst(float(ca[0]), float(ca[1]), _col("#fde047"), 1.1)
			_sfx("coin")
	rk_nudge_cd = maxf(0.0, rk_nudge_cd - h)
	for c in comets:
		var cb: Body = c
		if rk_nudge_cd <= 0.0 and Vector2(rk.x - cb.x, rk.y - cb.y).length() < q_rr + q_cr + 0.35:
			cb.vx = cb.vx * 0.4 + rk.vx * 0.8; cb.vy = cb.vy * 0.4 + rk.vy * 0.8; rk_nudge_cd = _pf("nudge_cd")
			_pop("Nudge!", cb.x, cb.y + 1.0, _col("#a5f3fc"))
			_sfx("flip")
	if Vector2(rk.x - w.portal.x, rk.y - w.portal.y).length() < q_pr + 0.5:
		if delivered >= int(_pi("quotas", si)):
			_clear_stage()
		elif t - last_portal_hint > 5.0:
			last_portal_hint = t
			_set_hint("The portal needs " + str(int(_pi("quotas", si)) - delivered) + " more comets - P2 can sling them in with buoys!", 4.0)

func _update_comets(h: float) -> void:
	launch_t -= h
	if launch_t <= 0.0 and comets.size() < 2 and launched < int(_pi("supply", si)):
		comets.append(_new_comet(w, launched)); launched += 1; launch_t = _pi("interval", si); var la: Array = w.launcher
		_burst(float(la[0]), float(la[1]), _col("#f9a8d4"), 1.6)
		_confetti(float(la[0]) + 1.0, float(la[1]))
	var i: int = comets.size() - 1
	while i >= 0:
		var c: Body = comets[i]; var res: int = _step_comet(w, c, h)
		if c.ring >= 0:
			_burst(c.x, c.y, _col("#67e8f9"), 1.6)
			_sfx("ring")
		if res != 0:
			_comet_done(c, res); comets.remove_at(i)
		i -= 1
	if launched >= int(_pi("supply", si)) and comets.size() == 0 and delivered < int(_pi("quotas", si)) and phase == "play":
		_set_hint("Out of comets!", 3.0); _end_game(false)

func _cursor_target() -> Dictionary:
	var snap: float = _pf("snap_r")
	for i in range(w.rings.size()):
		var g: PackedFloat32Array = w.rings[i]
		if Vector2(cur.x - g[0], cur.y - g[1]).length() < snap or Vector2(cur.x - g[2], cur.y - g[3]).length() < snap:
			return {"t": "ring", "i": i}
	for i in range(w.buoys.size()):
		var b: Vector3 = w.buoys[i]
		if Vector2(cur.x - b.x, cur.y - b.y).length() < snap:
			return {"t": "cycle", "i": i}
	return {"t": "place"}

func _press_action() -> void:
	var tg: Dictionary = _cursor_target(); var kind: String = String(tg["t"])
	if kind == "ring":
		var g: PackedFloat32Array = (w.rings[int(tg["i"])] as PackedFloat32Array).duplicate(); g[4] = 0.0 if g[4] > 0.5 else 1.0; w.rings[int(tg["i"])] = g
		_sfx("ring")
		_burst(cur.x, cur.y, _col("#c4b5fd"), 1.6)
		_set_hint("Warp ring " + ("ON: comets that enter come out the other ring!" if g[4] > 0.5 else "off"), 3.0)
		for rv in rviz:
			var rd: Dictionary = rv
			if int(rd["i"]) == int(tg["i"]):
				var lan: Ent = rd["lan"]
				if lan.anim != null and lan.act_clip != "" and g[4] > 0.5:
					lan.anim.play(lan.act_clip)
	elif kind == "cycle":
		var bi: int = int(tg["i"]); var b: Vector3 = w.buoys[bi]
		if b.z > 0.0:
			w.buoys[bi] = Vector3(b.x, b.y, -1.0); _set_hint("Repel buoy: it pushes things away. Press again to pick it up.", 3.0)
		else:
			w.buoys.remove_at(bi); _set_hint("Buoy picked up.", 2.0)
		_sfx("flip")
		_burst(cur.x, cur.y, _col("#fb923c"), 1.2)
	elif w.buoys.size() < int(_pi("buoys_max", si)):
		for p in w.planets:
			var pv: Vector4 = p
			if Vector2(cur.x - pv.x, cur.y - pv.y).length() < pv.w + 0.8:
				_set_hint("Too close to a planet - place buoys in open space.", 2.0)
				return
		w.buoys.append(Vector3(cur.x, cur.y, 1.0)); _sfx("place")
		_burst(cur.x, cur.y, _col("#67e8f9"), 1.5)
		_set_hint("Buoy placed: a mini gravity well that pulls comets toward it!", 3.5)
	else:
		_set_hint("No buoys left - press Enter on a buoy to flip or pick it up.", 2.5)

func _ai_role_now() -> String:
	if not seen_p1 and not seen_p2:
		return "BOTH"
	if seen_p2 and not seen_p1:
		return "P1"
	return "P2"

# ------------------------------------------------------------------ input
func _read_inputs() -> void:
	var l: bool = Input.is_key_pressed(KEY_A) or (Input.is_action_pressed("move_left") and not Input.is_key_pressed(KEY_LEFT))
	var r: bool = Input.is_key_pressed(KEY_D) or (Input.is_action_pressed("move_right") and not Input.is_key_pressed(KEY_RIGHT))
	var u: bool = Input.is_key_pressed(KEY_W) or (Input.is_action_pressed("move_forward") and not Input.is_key_pressed(KEY_UP))
	var dn: bool = Input.is_key_pressed(KEY_S) or (Input.is_action_pressed("move_back") and not Input.is_key_pressed(KEY_DOWN))
	var enter: bool = Input.is_key_pressed(KEY_ENTER) or Input.is_key_pressed(KEY_KP_ENTER); in_tx = (1.0 if r else 0.0) - (1.0 if l else 0.0)
	in_ty = (1.0 if u else 0.0) - (1.0 if dn else 0.0); in_boost = Input.is_key_pressed(KEY_SPACE) or (Input.is_action_pressed("jump") and not enter)
	in_cx = (1.0 if Input.is_key_pressed(KEY_RIGHT) else 0.0) - (1.0 if Input.is_key_pressed(KEY_LEFT) else 0.0)
	in_cy = (1.0 if Input.is_key_pressed(KEY_UP) else 0.0) - (1.0 if Input.is_key_pressed(KEY_DOWN) else 0.0); in_act = enter; var pad_act: bool = false
	for dev in Input.get_connected_joypads():
		var di: int = int(dev); var ax: float = Input.get_joy_axis(di, JOY_AXIS_LEFT_X); var ay: float = -Input.get_joy_axis(di, JOY_AXIS_LEFT_Y)
		if absf(ax) < 0.2:
			ax = 0.0
		if absf(ay) < 0.2:
			ay = 0.0
		if Input.is_joy_button_pressed(di, JOY_BUTTON_DPAD_LEFT):
			ax -= 1.0
		if Input.is_joy_button_pressed(di, JOY_BUTTON_DPAD_RIGHT):
			ax += 1.0
		if Input.is_joy_button_pressed(di, JOY_BUTTON_DPAD_UP):
			ay += 1.0
		if Input.is_joy_button_pressed(di, JOY_BUTTON_DPAD_DOWN):
			ay -= 1.0
		var a_btn: bool = Input.is_joy_button_pressed(di, JOY_BUTTON_A)
		if di % 2 == 0:
			in_tx = clampf(in_tx + ax, -1.0, 1.0); in_ty = clampf(in_ty + ay, -1.0, 1.0); in_boost = in_boost or a_btn
		else:
			in_cx = clampf(in_cx + ax, -1.0, 1.0); in_cy = clampf(in_cy + ay, -1.0, 1.0); pad_act = pad_act or a_btn
	in_act = in_act or pad_act; var h1: bool = in_tx != 0.0 or in_ty != 0.0 or in_boost; var h2: bool = in_cx != 0.0 or in_cy != 0.0 or in_act
	if h1:
		seen_p1 = true; last_h1 = t
	if h2:
		seen_p2 = true; last_h2 = t
	in_act_edge = in_act and not enter_prev; enter_prev = in_act
	if h1 or h2:
		_any_input()
	var tab_now: bool = Input.is_key_pressed(KEY_TAB)
	if tab_now and not tab_prev:
		ai_on = not ai_on; ai_manual = true; ai_role = _ai_role_now(); _set_hint("AI buddy " + ("ON (plays " + ai_role + ")" if ai_on else "off"), 2.5)
		_voice("guide_follow")
	tab_prev = tab_now; var r_now: bool = Input.is_key_pressed(KEY_R)
	if r_now and not r_prev:
		_start_run()
	r_prev = r_now
	if (phase == "win" or phase == "lose") and end_t > 1.2 and (enter or Input.is_key_pressed(KEY_SPACE)):
		_start_run()

# ------------------------------------------------------------------ AI buddy
func _ai_think(h: float) -> void:
	var idle1: bool = t - last_h1 > _pf("ai_idle_secs"); var idle2: bool = t - last_h2 > _pf("ai_idle_secs")
	if ai_role != "P2" and idle1:
		a1_t -= h
		if a1_t <= 0.0:
			a1_t = 0.18; var tgt: Vector2 = Vector2(float((ST[si]["start"] as Array)[0]), float((ST[si]["start"] as Array)[1]))
			var coins: Array = ST[si].get("coins", []); var q: int = int(_pi("quotas", si))
			if delivered < q or coins_on.has(true):
				var bd: float = 1e9
				for i in range(coins.size()):
					var ca: Array = coins[i]; var d: float = Vector2(float(ca[0]) - rk.x, float(ca[1]) - rk.y).length()
					if bool(coins_on[i]) and d < bd:
						bd = d; tgt = Vector2(float(ca[0]), float(ca[1]))
				if bd > 1e8 and delivered >= q:
					tgt = w.portal
			else:
				tgt = w.portal
			a1_d = _plan_rocket(w, rk, tgt)
		in_tx = a1_d.x; in_ty = a1_d.y; in_boost = false
	if ai_role != "P1" and idle2:
		a2_t -= h; in_cx = 0.0; in_cy = 0.0; in_act_edge = false
		if not a2_act.is_empty():
			var tgt2: Vector2 = Vector2(float(a2_act["tx"]), float(a2_act["ty"])); var dv: Vector2 = tgt2 - cur; var dist: float = dv.length()
			if dist > 0.35:
				var spd: float = minf(1.0, dist * 1.2); in_cx = dv.x / dist * spd; in_cy = dv.y / dist * spd
			else:
				a2_pt -= h
				if a2_pt <= 0.0:
					_press_action(); a2_presses -= 1; a2_pt = 0.3
					if a2_presses <= 0:
						a2_act = {}; a2_t = _pf("ai_plan_secs")
		elif plan_on:
			_plan_tick()
		elif a2_t <= 0.0:
			_plan_start()

# ------------------------------------------------------------------ main loop
func _physics_process(delta: float) -> void:
	var dt: float = minf(delta, 0.05)
	if sfx_life > 0.0:
		sfx_life -= dt
		if sfx_life <= 0.0:
			_sfx_release()
	_step(dt); _visuals(dt); _update_hud(dt)

func _step(dt: float) -> void:
	t += dt; _read_inputs()
	if hint_t > 0.0:
		hint_t -= dt
	if phase == "intro":
		intro_t += dt
		if ai_on and intro_t > 1.6:
			_any_input()
		if phase == "intro":
			return
	if phase == "clear":
		end_t += dt
		if end_t > 2.8:
			banner_text = ""
			if si + 1 >= ST.size():
				_end_game(true)
			else:
				phase = "play"; _load_stage(si + 1)
				if si == 2:
					_voice("race_final_lap")
		return
	if phase != "play":
		end_t += dt
		return
	stage_t += dt; combo_t -= dt
	if combo_t <= 0.0:
		combo = 0
	if not ai_manual:
		ai_on = not (seen_p1 and seen_p2)
	ai_role = _ai_role_now()
	if ai_on:
		_ai_think(dt)
	cur.x = clampf(cur.x + in_cx * _pf("cursor_speed") * dt, 1.0, FW - 1.0); cur.y = clampf(cur.y + in_cy * _pf("cursor_speed") * dt, 1.4, FH - 1.0)
	if in_act_edge:
		in_act_edge = false; _press_action()
	_update_rocket(dt)
	if phase != "play":
		return
	_update_comets(dt)

func _visuals(dt: float) -> void:
	var tt: float = t
	if rk == null:
		return
	rocket_ent.node.position = Vector3.ZERO; var spd: float = Vector2(rk.vx, rk.vy).length()
	var want: float = rk_ang if rk_thrusting else (atan2(rk.vy, rk.vx) if spd > 0.5 else PI / 2.0)
	var d: float = want - rocket_ent.node.rotation.z - PI / 2.0; d = fposmod(d + PI, TAU) - PI; rocket_ent.node.rotation.z += d * minf(1.0, dt * 8.0)
	flame.rotation = Vector3.ZERO; flame.visible = rk_thrusting
	flame.position = Vector3(cos(rocket_ent.node.rotation.z - PI / 2.0) * 1.0, sin(rocket_ent.node.rotation.z - PI / 2.0) * 1.0, 0.1)
	flame.scale = Vector3.ONE * (1.2 + sin(tt * 40.0) * 0.3); shield_mat.albedo_color.a = (0.25 + 0.2 * sin(tt * 18.0)) if rk_inv > 0.0 else 0.0
	if rk_thrusting:
		_puff(rk.x - cos(rk_ang) * 0.6, rk.y - sin(rk_ang) * 0.6, -rk.vx * 0.1 - cos(rk_ang) * 2.0, -rk.vy * 0.1 - sin(rk_ang) * 2.0)
	for i in range(pviz.size()):
		var pv: Dictionary = pviz[i]; var pp: Vector4 = pv["p"]; (pv["body"] as MeshInstance3D).rotation.y = tt * 0.2 + float(i)
		for k in range(3):
			var u: float = fposmod(tt * 0.35 + float(k) / 3.0, 1.0); (pv["wells"][k] as MeshInstance3D).scale = Vector3.ONE * pp.w * (4.6 - 3.3 * u)
			(pv["wmats"][k] as StandardMaterial3D).albedo_color.a = sin(u * PI) * 0.3
	for rv in rviz:
		var rd: Dictionary = rv; var on: bool = (w.rings[int(rd["i"])] as PackedFloat32Array)[4] > 0.5
		(rd["tm"] as StandardMaterial3D).albedo_color.a = 0.95 if on else 0.22
		(rd["dm"] as StandardMaterial3D).albedo_color.a = (0.28 + 0.12 * sin(tt * 6.0)) if on else 0.0
		(rd["tor"] as MeshInstance3D).scale = Vector3.ONE * (1.0 + (0.06 * sin(tt * 6.0) if on else 0.0))
		((rd["lan"] as Ent).node).rotation.z = sin(tt * 2.0 + float(rd["e"])) * 0.15
	var cs: Array = ST[si].get("coins", [])
	for i in range(coin_ents.size()):
		var ce: Ent = coin_ents[i]; ce.node.visible = bool(coins_on[i]); ce.node.rotation.y = tt * 2.5 + float(i)
		ce.node.position.y = float((cs[i] as Array)[1]) + sin(tt * 2.0 + float(i)) * 0.15
	var open: bool = delivered >= int(_pi("quotas", si))
	if portal_ent != null:
		portal_ent.node.scale = Vector3.ONE * ((1.08 + sin(tt * 4.0) * 0.05) if open else 0.95)
		portal_glow_mat.albedo_color.a = (0.35 + 0.15 * sin(tt * 5.0)) if open else 0.08; portal_glow.scale = Vector3.ONE * (1.3 if open else 0.8)
	for i in range(buoy_pool.size()):
		var bp: Dictionary = buoy_pool[i]; var g: Node3D = bp["g"]
		if i >= w.buoys.size():
			g.visible = false
			continue
		var bv: Vector3 = w.buoys[i]; g.visible = true; g.position = Vector3(bv.x, bv.y + sin(tt * 2.0 + float(i)) * 0.12, 0.3)
		var bc: Color = Color(0.4, 0.9, 0.95) if bv.z > 0.0 else Color(0.98, 0.57, 0.24)
		(bp["cm"] as StandardMaterial3D).albedo_color = Color(bc.r, bc.g, bc.b, 0.9)
		(bp["rm"] as StandardMaterial3D).albedo_color = Color(bc.r, bc.g, bc.b, 0.16)
		(bp["hm"] as StandardMaterial3D).albedo_color = Color(bc.r, bc.g, bc.b, 0.9)
		(bp["halo"] as MeshInstance3D).scale = Vector3.ONE * (1.0 + 0.08 * sin(tt * 4.0))
		(bp["range"] as MeshInstance3D).scale = Vector3.ONE * (0.96 + 0.04 * sin(tt * 3.0)); (bp["isl"] as Ent).node.position.y = -0.2
	for i in range(comet_pool.size()):
		var cp: Dictionary = comet_pool[i]; var cg: Node3D = cp["g"]
		if i >= comets.size():
			cg.visible = false
			continue
		var cb: Body = comets[i]; cg.visible = true; cg.position = Vector3(cb.x, cb.y, 0.2); var sp2: float = maxf(Vector2(cb.vx, cb.vy).length(), 0.001)
		(cp["pv"] as Node3D).rotation.z = atan2(cb.vy, cb.vx) + PI / 2.0; (cp["pv"] as Node3D).scale = Vector3(1.0, 0.6 + sp2 * 0.07, 1.0)
	# predicted trajectory (dotted arcs): rocket coasting path and the comet / next-launch path
	var show: bool = phase == "play" or phase == "intro"; arc_cd -= dt
	if arc_cd > 0.0 and show:
		_finish_visuals(dt)
		return
	arc_cd = 0.066; var pr: Array = []
	if show:
		var rb: Body = _copy_body(rk); rb.fuel = 0.0; rb.wcd = rk.wcd
		for i in range(int(_pf("predict_steps"))):
			var cc: int = _rocket_step(w, rb, 0.0, 0.0, 0.016667)
			if i % int(_pf("predict_stride")) == 0:
				pr.append(Vector2(rb.x, rb.y))
			if cc != 0:
				break
	for i in range(dots_r.size()):
		var dq: MeshInstance3D = dots_r[i]; dq.visible = i < pr.size()
		if i < pr.size():
			var pp2: Vector2 = pr[i]; dq.position = Vector3(pp2.x, pp2.y, 0.3); dq.scale = Vector3.ONE * maxf(0.2, 1.0 - float(i) * 0.02)
	var pc: Array = []; var cc0: Body = null
	if comets.size() > 0:
		cc0 = comets[0]
	elif launched < int(_pi("supply", si)):
		cc0 = _new_comet(w, launched)
	if show and cc0 != null:
		var cb2: Body = _copy_body(cc0)
		for i in range(520):
			var cr: int = _step_comet(w, cb2, 0.016667)
			if i % 17 == 0:
				pc.append(Vector2(cb2.x, cb2.y))
			if cr != 0:
				break
	for i in range(dots_c.size()):
		var dc: MeshInstance3D = dots_c[i]; dc.visible = i < pc.size()
		if i < pc.size():
			var pp3: Vector2 = pc[i]; dc.position = Vector3(pp3.x, pp3.y, 0.3)
	_finish_visuals(dt)

func _finish_visuals(dt: float) -> void:
	var tt: float = t; var ai_p2: bool = ai_on and ai_role != "P1" and t - last_h2 > _pf("ai_idle_secs")
	for m in cursor_mats:
		var cm: StandardMaterial3D = m; cm.albedo_color = Color(0.98, 0.57, 0.24, 0.85) if ai_p2 else Color(0.65, 0.71, 0.99, 0.85)
	cursor_node.position = Vector3(cur.x, cur.y, 0.6); cursor_node.rotation.z = tt * 0.8
	kid_ent.node.position = Vector3(cur.x + 0.2, cur.y + 1.9 + sin(tt * 3.0) * 0.12, 0.8)
	racer_ent.node.position.y = 1.15 + maxf(0.0, sin(tt * 5.0) * 0.25) * (2.0 if (phase == "clear" or phase == "win") else 0.2); _upd_fx(dt)
	_upd_pops(dt); shake = maxf(0.0, shake - dt); var sh: float = shake * 1.2 if shake > 0.0 else 0.0
	cam.position = Vector3(FW / 2.0 + (rng.randf() - 0.5) * sh, 11.6 + (rng.randf() - 0.5) * sh, 34.0)
	cam.look_at(Vector3(FW / 2.0, 11.0, 0.0), Vector3.UP)

func _update_hud(dt: float) -> void:
	var raw_vs: Vector2 = get_viewport().get_visible_rect().size; var vs: Vector2 = Vector2(maxf(raw_vs.x, 1280.0), maxf(raw_vs.y, 720.0)); hud_t -= dt
	if hud_t > 0.0:
		return
	hud_t = 0.1; hud_hint.size = Vector2(vs.x - 180.0 - 196.0, 56.0); hud_score.position = Vector2(vs.x - 190.0, 10.0)
	hud_sub.size = Vector2(vs.x - 180.0 - 240.0, 52.0); hud_sub.position = Vector2(180.0, vs.y - 8.0 - 52.0)
	hud_banner.position = Vector2(vs.x / 2.0 - 320.0, vs.y / 2.0 - 140.0); var q: int = int(_pi("quotas", si))
	var names: Array = P.get("stage_names", ["", "", ""])
	hud_tl.text = "POCKET SOLAR SLINGSHOT\nStage " + str(si + 1) + ": " + String(names[si]) + "\nComets " + str(delivered) + " / " + str(q) + (" (portal open)" if delivered >= q else "") + "\nCoins " + str(coins_got)
	hud_score.text = "SCORE " + str(score) + "\nCombo x" + str(_mult()) + (" (" + str(combo) + ")" if combo > 0 else "") + "\nSlingshots " + str(slings) + "\nBest " + str(maxi(best, score))
	var tips: Array = P.get("tips", ["Closer to a planet = stronger pull!"]); var h: String = hint_text
	if hint_t <= 0.0 or h == "":
		h = String(tips[int(floor(t / 7.0)) % tips.size()])
	if phase == "intro":
		h = "Press any key to launch! " + String(tips[0])
	if phase == "win":
		h = "You slung every comet home! Gravity is awesome."
	if phase == "lose":
		h = "Try again - closer to a planet = stronger pull!"
	hud_hint.text = "STEM: " + h; var tg: Dictionary = _cursor_target(); var tk: String = String(tg["t"])
	var act: String = "toggle warp ring" if tk == "ring" else ("flip / pick up buoy" if tk == "cycle" else "place buoy")
	hud_sub.text = "Fuel " + str(int(rk.fuel)) + "  Shields " + str(rk_shield) + "   Buoys " + str(int(_pi("buoys_max", si)) - w.buoys.size()) + " left   Enter: " + act + "   AI buddy: " + ("ON (" + ai_role + ")" if ai_on else "off") + "\nP1: WASD thrust, Space boost | P2: Arrows move, Enter place | Tab AI | R reset"
	hud_banner.text = banner_text; hud_banner.visible = banner_text != ""

func get_state() -> Dictionary:
	return {"phase": phase, "t": t, "score": score, "stage": si + 1, "delivered": delivered, "quota": int(_pi("quotas", si)), "combo": combo,
		"shields": rk_shield, "fuel": rk.fuel if rk != null else 0.0, "coins": coins_got, "slings": slings, "buoys": w.buoys.size() if w != null else 0,
		"p1": Vector2(rk.x, rk.y) if rk != null else Vector2.ZERO, "p2": cur, "ai": ai_on, "ai_role": ai_role}

func _exit_tree() -> void:
	if is_instance_valid(sfx) and sfx.has_method("_exit_tree"):
		sfx.call("_exit_tree")
	sfx = null; sfx_script = null
	if bark_player != null:
		bark_player.stop(); bark_player.stream = null
	bark_player = null; comets.clear(); plan_comets.clear(); plan_acts.clear(); plan_w = null; w = null; rk = null; pviz.clear(); rviz.clear()
	coin_ents.clear(); buoy_pool.clear(); comet_pool.clear(); dots_r.clear(); dots_c.clear(); fx_star.clear(); fx_ring.clear(); fx_smat.clear()
	fx_rmat.clear(); exhaust.clear(); pops.clear(); bark_at.clear(); _gltf_cache.clear(); _gltf_docs.clear(); _gltf_states.clear(); portal_ent = null
	cannon_ent = null; rocket_ent = null; kid_ent = null; racer_ent = null; tex_glow = null; shield_mat = null; portal_glow_mat = null
	cursor_mats.clear(); env = null; rng = null
`;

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
    allowed_actions: ['move_vector', 'primary_action', 'p2_action', 'reset', 'toggle_ai_partner'],
    rollback_supported: false
  };
}

export function buildWeb(recipe) {
  const r = norm(recipe);
  const html = WEB_HTML.split('__TITLE__').join(escHtml(r.title)).split('__ACCENT__').join(r.theme.accent);
  const json = JSON.stringify(payload(r)).replace(/</g, '\u003c');
  const js = WEB_JS.split('__RECIPE_JSON__').join(json);
  return { html, js };
}

export function buildGodot(recipe) {
  const r = norm(recipe);
  const lit = JSON.stringify(JSON.stringify(payload(r)));
  const mainGd = GD_MAIN.split('__RECIPE_LITERAL__').join(lit);
  return { mainGd };
}
