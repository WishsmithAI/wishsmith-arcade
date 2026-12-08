// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
// MIT License - Wishsmith
// Storm Harbor Pilots (lighthouse_harbor_guide): dual-role harbor rescue co-op.
// P1 sails the cozy sailboat past rocky fog banks to scoop crates; P2 sweeps the rotating lighthouse beam
// to burn off fog, calm storm waves and light the harbor beacons. Exports: buildPassport, buildWeb, buildGodot.

const DEFAULT_PARAMS = /*P_BEGIN*/{
  "world_x": 30, "world_z": 17, "boat_radius": 1, "boat_speed": 6.4,
  "boat_accel": 3.6, "boost_mult": 1.55, "boost_max": 100, "boost_drain": 38,
  "boost_regen": 20, "fog_slow": 0.62, "pick_radius": 1.7, "hull_max": 5,
  "bump_cooldown": 1.4, "bump_bounce": 4.5, "headland_radius": 3.2, "aim_start_deg": 35,
  "aim_turn_rate": 1.35, "focus_rate": 0.9, "focus_start": 0.45, "beam_wide_deg": 36,
  "beam_narrow_deg": 9, "beam_range_wide": 27, "beam_range_narrow": 52, "beam_rays": 28,
  "pulse_mult": 2.6, "pulse_seconds": 1, "pulse_cooldown": 3.5, "pulse_range_bonus": 1.18,
  "fog_burn_rate": 0.28, "beacon_rate": 0.3, "beacon_decay": 0.25, "calm_rate": 0.22,
  "dock_radius": 3.4, "combo_window": 6, "combo_max": 5, "crate_points": 100,
  "pengu_points": 250, "coin_points": 50, "beacon_points": 150, "fog_points": 120,
  "wave_points": 80, "clear_points": 500, "time_bonus_per_sec": 5, "hull_bonus": 100,
  "level_clear_pause": 2.6, "ai_human_grace": 4, "ai_think": 0.35, "rain_drops": 700,
  "lighthouse": [-23,-11.5],
  "wave_push": [3.4,4.3,5.2],
  "dock": [25,11.5],
  "start": [-21,10],
  "level_names": ["Misty Cove","Rocky Shoals","Thunder Channel"],
  "level_time": [130,125,120],
  "storm_dark": [0,0.35,0.7],
  "crate_quota": [7,9,10],
  "levels": [
    {"rocks":[[-10,-3,2],[4,5,2.2],[14,-7,2],[-16,4,1.6]],"ships":[],"fogs":[[2,-10,5.5],[16,5,5]],"waves":[[-3,12,5,1,-0.4]],"beacons":[[-8,-12],[21,-2]],"crates":[[-14,-7],[-1,1],[9,-1],[10,12],[-6,13],[1,-11],[17,6]],"pengus":[[20,-13]],"coins":[[-12,12],[-5,6],[6,12],[18,1],[23,6],[-2,-5]]},
    {"rocks":[[-5.5,-1,2],[-7,9,2],[9,8.5,2.2],[18.5,-5,2],[24,3.5,1.8],[-24,-3,1.6]],"ships":[[2.5,4,2.4]],"fogs":[[-5,-9,5],[12,0,5.2],[20,8,4.6]],"waves":[[-4,7,5,1,0.3],[16,-6,5.2,-1,0.6]],"beacons":[[-14,-2],[8,13],[23,-9]],"crates":[[-16,-4],[-2,4],[6,-1],[-10,12],[12,14],[-5,-10],[11,0],[21,8]],"pengus":[[27,-3],[-18,13]],"coins":[[-9,5],[1,13],[7,3],[16,12],[25,-8],[-8,-6]]},
    {"rocks":[[-15,14,2],[-23,2.5,1.9],[5,13,2.2],[15.5,10,2],[22,-10.5,2.2],[13,-2.5,2],[-14,-14,1.8]],"ships":[[-5.5,8.5,2.5]],"fogs":[[-14,9,4.8],[8,0,5.4],[20,9,4.8]],"waves":[[-6,3,5,1,0.5],[10,13,5,-1,-0.5],[17,-10,5.4,-1,0.7]],"beacons":[[-18,-4],[12,4],[24,-4]],"crates":[[-18,2],[-8,4],[6,-6],[-1,8],[14,14],[-14,10],[8,-1],[20,9],[24,7]],"pengus":[[27,-14],[0,14.5]],"coins":[[-10,-4],[-1,5],[7,6],[17,4],[25,0],[4,-12]]}
  ]
}/*P_END*/;
const DEFAULT_THEME = {"sky":"#5d6f86","ground":"#1f8a8f","accent":"#f6c453"};
const DEFAULT_ASSETS = ["prop_lighthouse_coastal","vehicle_sailboat_island","prop_pirate_ship","human_fisherman_harbor","anim_penguin_waddle","anim_cozy_lantern_sway","plat_goal_flagpole","plat_star_coin"];

function isObj(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
function cleanColor(c, d) { return (typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c)) ? c : d; }
function norm(recipe) {
  const r = isObj(recipe) ? recipe : {};
  const th = isObj(r.theme) ? r.theme : {};
  return {
    id: String(r.id || 'lighthouse_harbor_guide').replace(/[^A-Za-z0-9_-]/g, ''),
    title: String(r.title || 'Storm Harbor Pilots'),
    genre: String(r.genre || 'lighthouse_harbor_guide').replace(/[^A-Za-z0-9_-]/g, ''),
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
<link rel="icon" href="data:,">
<title>__TITLE__</title>
<style>
html, body { margin: 0; padding: 0; background: #1b2433; overflow: hidden; font-family: Verdana, Geneva, sans-serif; }
#stage { position: relative; width: 1280px; height: 720px; margin: 0 auto; overflow: hidden; }
#game-canvas { display: block; width: 1280px; height: 720px; }
[data-hud="true"] { position: absolute; box-sizing: border-box; background: rgba(28, 40, 58, 0.74); border: 2px solid __ACCENT__; border-radius: 12px; color: #f1f6fb; padding: 7px 10px; font-size: 13px; line-height: 1.35; pointer-events: none; text-shadow: 0 1px 2px #000; }
#hud-tl { left: 10px; top: 10px; width: 164px; }
#score-box { right: 10px; top: 10px; width: 180px; }
#hint-box { top: 8px; left: 180px; right: 196px; text-align: center; font-size: 15px; min-height: 40px; }
#sub-box { left: 180px; right: 240px; bottom: 8px; text-align: center; font-size: 12px; line-height: 1.45; padding: 5px 8px; }
#pops { position: absolute; left: 0; top: 0; width: 1280px; height: 720px; pointer-events: none; overflow: hidden; }
.pop { position: absolute; transform: translate(-50%, -50%); font-weight: bold; font-size: 20px; text-shadow: 0 2px 4px #000; white-space: nowrap; }
#end-box { display: none; position: absolute; left: 400px; top: 210px; width: 480px; text-align: center; background: rgba(22, 32, 48, 0.9); border: 3px solid __ACCENT__; border-radius: 18px; color: #f1f6fb; padding: 18px; pointer-events: none; }
#end-box h2 { margin: 0 0 8px; font-size: 34px; color: __ACCENT__; }
#end-box p { margin: 6px 0; font-size: 17px; }
#end-box .sm { font-size: 13px; color: #c3d3e6; }
</style>
</head>
<body>
<div id="stage">
<canvas id="game-canvas" width="1280" height="720"></canvas>
<div id="pops"></div>
<div id="hud-tl" data-hud="true">STORM HARBOR</div>
<div id="hint-box" data-hud="true">Loading the harbor...</div>
<div id="score-box" data-hud="true">SCORE 0</div>
<div id="sub-box" data-hud="true">P1: WASD + Space | P2: Arrows + Enter | Tab AI buddy | R reset</div>
<div id="end-box"></div>
</div>
<script type="module" src="./game.js"></script>
</body>
</html>
`;
const WEB_JS = String.raw`// MIT License - Wishsmith
// Storm Harbor Pilots: asymmetric 2P harbor rescue (P1 sails the boat, P2 steers the lighthouse beam).
import * as THREE from './toybox_juice/vendor/three.module.js';
import { GLTFLoader } from './toybox_juice/vendor/GLTFLoader.js';
import * as SkeletonUtils from './toybox_juice/vendor/SkeletonUtils.js';
const RECIPE = __RECIPE_JSON__;
const P = RECIPE.params;
const TH = RECIPE.theme;
let QUIET = false;
const keys = {};
const seen = { p1: false, p2: false };
const lastHuman = { p1: -99, p2: -99 };
const LX = P.lighthouse[0], LZ = P.lighthouse[1];
const WX = P.world_x, WZ = P.world_z, BR = P.boat_radius;
const S = {
  phase: 'play', clock: 0, t: 0, tleft: 100, level: 0, score: 0, combo: 0, comboT: 0, hull: 5, boost: 100, bumpCd: 0,
  boat: { x: 0, z: 0, vx: 0, vz: 0, yaw: 0, boosting: false, inFog: false, inWave: false },
  aim: 0, focus: 0.5, pulseT: 0, pulseCd: 0, pulseLatch: false, gateOpen: false, ai: true, aiRole: 'BOTH', aiManual: false,
  hint: '', hintT: 0, shake: 0, endT: 0, flash: 0, got: 0, lit: 0, fogsCleared: 0, wavesCalmed: 0, coinsGot: 0, pengus: 0,
  fogs: [], waves: [], beacons: [], crates: [], coins: [], blk: [], best: 0, aiThink: 0, aiBeamT: null, aiStuck: 0, aiLast: [0, 0], aiWander: null, aiBeam: { turn: 0, foc: 0, pulse: false }, aiPilot: { mx: 0, mz: 0, boost: false }
};
function PK(code) { return ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space'].indexOf(code) >= 0 ? 'p1' : (['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'Enter'].indexOf(code) >= 0 ? 'p2' : ''); }
function setKey(code, down, human) {
  keys[code] = !!down;
  const who = PK(code);
  if (down && who) { seen[who] = true; lastHuman[who] = S.clock; if (human !== false) audio(); }
  if (down && code === 'Enter') S.pulseLatch = true;
}
function beamNow() {
  const f = S.focus, pb = S.pulseT > 0 ? P.pulse_range_bonus : 1;
  return { half: (P.beam_wide_deg + (P.beam_narrow_deg - P.beam_wide_deg) * f) * Math.PI / 180, range: (P.beam_range_wide + (P.beam_range_narrow - P.beam_range_wide) * f) * pb };
}
function snapshot() {
  try {
    const bm = beamNow();
    return {
      phase: S.phase, t: Math.round(S.t * 100) / 100, score: S.score, level: S.level + 1, stage: S.level + 1, combo: S.combo, hull: S.hull,
      crates: S.got, crate_quota: P.crate_quota[S.level], beacons_lit: S.lit, beacons_total: S.beacons.length, gate_open: S.gateOpen,
      fogs_cleared: S.fogsCleared, waves_calmed: S.wavesCalmed, time_left: Math.round(S.tleft * 10) / 10,
      p1: { x: S.boat.x, z: S.boat.z, boost: S.boost }, p2: { aim_deg: Math.round(S.aim * 57.2958), focus: S.focus, range: bm.range, pulse_ready: S.pulseCd <= 0 },
      p1_pos: [S.boat.x, S.boat.z], p2_aim: S.aim, ai: S.ai, ai_role: S.ai ? S.aiRole : 'off', humans_seen: [seen.p1, seen.p2]
    };
  } catch (e) { return { phase: 'boot' }; }
}
window.__WISHSMITH_PASSPORT__ = Object.assign(window.__WISHSMITH_PASSPORT__ || {}, {
  schema: 'wishsmith.passport_runtime/1', game_id: RECIPE.id, genre: RECIPE.genre,
  getState: () => snapshot(),
  sendKey: (code, holdMs) => { const h = Number(holdMs); setKey(code, true, true); setTimeout(() => setKey(code, false), (isFinite(h) && h >= 0) ? h : 120); },
  tick: (n, dt) => { const c = Math.max(1, Math.min(20000, Number(n) || 1)), d = Math.max(0.001, Math.min(0.05, Number(dt) || 0.033)); QUIET = true; for (let i = 0; i < c; i++) update(d); QUIET = false; return snapshot(); }
});
// ---------- audio ----------
let AC = null;
function audio() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } } return AC; }
function tone(f0, dur, type, vol, f1, delay) {
  const a = AC; if (!a) return;
  try {
    if (a.state === 'suspended') a.resume().catch(() => {});
    const t0 = a.currentTime + (delay || 0);
    const o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t0);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    g.gain.setValueAtTime(vol || 0.1, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(a.destination); o.start(t0); o.stop(t0 + dur + 0.03);
  } catch (e) { /* audio is optional */ }
}
function sfx(k) {
  if (k === 'crate') { tone(660, 0.1, 'triangle', 0.12); tone(990, 0.16, 'triangle', 0.1, null, 0.07); }
  else if (k === 'coin') { tone(1320, 0.08, 'square', 0.05); tone(1760, 0.12, 'square', 0.05, null, 0.05); }
  else if (k === 'beacon') { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.22, 'sine', 0.1, null, i * 0.07)); }
  else if (k === 'fog') { tone(500, 0.35, 'sine', 0.08, 1100); }
  else if (k === 'calm') { tone(300, 0.5, 'sine', 0.09, 600); tone(450, 0.5, 'sine', 0.06, 800, 0.1); }
  else if (k === 'pulse') { tone(1500, 0.3, 'sawtooth', 0.05, 400); }
  else if (k === 'bump') { tone(120, 0.2, 'square', 0.14, 55); }
  else if (k === 'gate') { [392, 494, 587, 784].forEach((f, i) => tone(f, 0.25, 'square', 0.07, null, i * 0.1)); }
  else if (k === 'clear' || k === 'win') { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.3, 'triangle', 0.12, null, i * 0.1)); }
  else if (k === 'lose') { tone(300, 0.8, 'sawtooth', 0.1, 70); }
  else if (k === 'thunder') { tone(70, 0.9, 'sawtooth', 0.07, 35); }
}
const voiceAt = {};
function voice(id) {
  const now = performance.now();
  if (voiceAt[id] && now - voiceAt[id] < 4000) return;
  voiceAt[id] = now;
  try { const a = new Audio('./voices/opus/' + id + '.ogg'); a.volume = 0.8; a.play().catch(() => {}); } catch (e) { /* optional */ }
}
// ---------- scene ----------
const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.setSize(1280, 720, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
const SKY = [new THREE.Color(TH.sky), new THREE.Color('#3f4d63'), new THREE.Color('#262f40')];
scene.background = SKY[0].clone();
scene.fog = new THREE.Fog(SKY[0].clone(), 70, 140);
const camera = new THREE.PerspectiveCamera(45, 1280 / 720, 0.5, 220);
camera.position.set(0, 36, 27);
camera.lookAt(0, 0, 1.5);
const hemi = new THREE.HemisphereLight(0xa9bdd6, 0x1c4a52, 1.0);
scene.add(hemi);
const key = new THREE.DirectionalLight(0xffe6bf, 1.5);
key.position.set(-14, 32, 16); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
Object.assign(key.shadow.camera, { left: -38, right: 38, top: 26, bottom: -26, near: 1, far: 90 });
scene.add(key); scene.add(key.target);
const rim = new THREE.DirectionalLight(0xffb85c, 0.9);
rim.position.set(18, 10, -22); scene.add(rim);
const LAMP_Y = 8.4;
const lampLight = new THREE.PointLight(0xffd27a, 70, 38, 2);
lampLight.position.set(LX, LAMP_Y, LZ); scene.add(lampLight);
const rngState = { s: 7654321 };
function rnd() { rngState.s = (rngState.s * 48271) % 2147483647; return rngState.s / 2147483647; }
function mat(color, o) { return new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.75, metalness: 0.05 }, o || {})); }
function mesh(geo, m, x, y, z) { const o = new THREE.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); return o; }
const disposables = [];
function track(o) { disposables.push(o); return o; }
function glowTex(star) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.4, 'rgba(255,255,255,0.4)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  if (star) { g.fillStyle = 'rgba(255,255,255,0.9)'; for (let i = 0; i < 8; i++) { g.save(); g.translate(64, 64); g.rotate(i * Math.PI / 4); g.beginPath(); g.moveTo(0, -3); g.lineTo(i % 2 ? 38 : 60, 0); g.lineTo(0, 3); g.closePath(); g.fill(); g.restore(); } }
  return track(new THREE.CanvasTexture(c));
}
const TEX_GLOW = glowTex(false), TEX_STAR = glowTex(true);
// sea: a displaced plane
const SEA_W = 76, SEA_D = 46, SEG_X = 56, SEG_Z = 34;
const seaGeo = track(new THREE.PlaneGeometry(SEA_W, SEA_D, SEG_X, SEG_Z));
seaGeo.rotateX(-Math.PI / 2);
const seaMat = track(mat(TH.ground, { roughness: 0.38, metalness: 0.1 }));
const sea = mesh(seaGeo, seaMat, 0, 0, 0); sea.receiveShadow = true; scene.add(sea);
const seaBase = new Float32Array(seaGeo.attributes.position.array);
const deep = mesh(new THREE.PlaneGeometry(260, 160), track(new THREE.MeshBasicMaterial({ color: 0x12525a })), 0, -0.6, 0);
deep.rotation.x = -Math.PI / 2; scene.add(deep);
function updSea(t) {
  const pa = seaGeo.attributes.position, amp = 0.12 + 0.2 * Math.min(1, S.level / 2 + 0.2);
  for (let i = 0; i < pa.count; i++) {
    const x = seaBase[i * 3], z = seaBase[i * 3 + 2];
    pa.array[i * 3 + 1] = Math.sin(x * 0.35 + t * 1.6) * amp + Math.sin(z * 0.5 - t * 1.3 + x * 0.1) * amp * 0.7;
  }
  pa.needsUpdate = true;
  if ((Math.floor(t * 30) & 1) === 0) seaGeo.computeVertexNormals();
}
// ---------- models ----------
const ASSETS = {
  light: { id: 'prop_lighthouse_coastal', size: 10, rz: Math.PI / 2 },
  boat: { id: 'vehicle_sailboat_island', size: 4.2, rz: Math.PI / 2, ry: 0.653, loop: ['sail', 'idle'] },
  ship: { id: 'prop_pirate_ship', size: 5.6, rz: Math.PI / 2, ry: 0.53 },
  fisher: { id: 'human_fisherman_harbor', size: 2.4, rz: Math.PI / 2, ry: 1.2, loop: ['idle'] },
  pengu: { id: 'anim_penguin_waddle', size: 1.7, loop: ['walk', 'idle'] },
  lantern: { id: 'anim_cozy_lantern_sway', size: 2.8, loop: ['idle'] },
  flag: { id: 'plat_goal_flagpole', size: 5.2, rz: Math.PI / 2 },
  coin: { id: 'plat_star_coin', size: 1.3 }
};
const users = {}; Object.keys(ASSETS).forEach((k) => { users[k] = []; });
const tpl = {}, mixers = [];
function sph(r, c, sx, sy, sz, x, y, z) { const m = mesh(new THREE.SphereGeometry(r, 12, 8), mat(c), x, y, z); m.scale.set(sx || 1, sy || 1, sz || 1); return m; }
function fallback(kind) {
  const g = new THREE.Group(), add = (m) => { g.add(m); return m; };
  if (kind === 'light') {
    add(mesh(new THREE.CylinderGeometry(1.0, 1.6, 6, 12), mat(0xf4f1ea), 0, 3, 0));
    add(mesh(new THREE.CylinderGeometry(1.15, 1.2, 0.8, 12), mat(0xd9534f), 0, 3.0, 0));
    add(mesh(new THREE.CylinderGeometry(0.8, 0.8, 1.0, 10), mat(0xffd27a, { emissive: new THREE.Color(0xffb347), emissiveIntensity: 0.9 }), 0, 6.8, 0));
    add(mesh(new THREE.ConeGeometry(1.1, 0.9, 12), mat(0xd9534f), 0, 7.8, 0));
  } else if (kind === 'boat') {
    add(mesh(new THREE.BoxGeometry(2.6, 0.5, 1.1), mat(0xfff3d6), 0, 0.3, 0));
    add(mesh(new THREE.ConeGeometry(0.62, 1.0, 4), mat(0xfff3d6), 1.7, 0.3, 0)).rotation.z = -Math.PI / 2;
    add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 6), mat(0x8a5a2b), 0.1, 1.7, 0));
    add(mesh(new THREE.BoxGeometry(1.4, 1.9, 0.05), mat(0xffffff), -0.3, 1.8, 0));
  } else if (kind === 'ship') {
    add(mesh(new THREE.BoxGeometry(4.4, 0.9, 1.7), mat(0x6b4426), 0, 0.5, 0));
    add(mesh(new THREE.BoxGeometry(1.6, 1.8, 0.06), mat(0x2b2b33), 0.3, 2.6, 0));
  } else if (kind === 'fisher') {
    add(mesh(new THREE.CapsuleGeometry(0.34, 0.8, 4, 8), mat(0xf6c453), 0, 0.9, 0));
    add(sph(0.3, 0xf2c6a0, 1, 1, 1, 0, 1.75, 0));
  } else if (kind === 'pengu') {
    add(sph(0.5, 0x1f2937, 1, 1.3, 0.9, 0, 0.7, 0)); add(sph(0.36, 0xffffff, 0.9, 1.1, 0.5, 0, 0.62, 0.3));
  } else if (kind === 'lantern') {
    add(mesh(new THREE.CylinderGeometry(0.5, 0.6, 0.3, 8), mat(0x374151), 0, 0.15, 0));
    add(mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.2, 8), mat(0xffe3a3, { emissive: new THREE.Color(0xffb347), emissiveIntensity: 0.15 }), 0, 0.9, 0));
    add(mesh(new THREE.ConeGeometry(0.6, 0.45, 8), mat(0x374151), 0, 1.7, 0));
  } else if (kind === 'flag') {
    add(mesh(new THREE.CylinderGeometry(0.1, 0.12, 5, 8), mat(0xe5e7eb), 0, 2.5, 0));
    add(mesh(new THREE.BoxGeometry(1.8, 1.0, 0.05), mat(0xf6c453), 0.95, 4.4, 0));
  } else if (kind === 'coin') {
    add(mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.12, 5), mat(0xffd34d, { emissive: new THREE.Color(0xf59e0b), emissiveIntensity: 0.6 }), 0, 0.6, 0)).rotation.x = Math.PI / 2;
  }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
  return g;
}
function collectMats(o) { const out = []; o.traverse((m) => { if (m.isMesh) { (Array.isArray(m.material) ? m.material : [m.material]).forEach((q) => { if (out.indexOf(q) < 0) out.push(q); }); } }); return out; }
function newEnt(kind, parent, size) {
  const holder = new THREE.Group(), fb = fallback(kind);
  holder.add(fb); (parent || scene).add(holder);
  const e = { kind, holder, fb, size: size || ASSETS[kind].size, mats: [], mixer: null, acts: {}, wrap: null, yaw: 0, dressed: false };
  users[kind].push(e);
  if (tpl[kind]) dress(e);
  return e;
}
function pickClip(clips, names) { for (const n of names) { const f = clips.find((c) => c.name.toLowerCase() === n); if (f) return f; } for (const n of names) { const f = clips.find((c) => c.name.toLowerCase().indexOf(n) >= 0); if (f) return f; } return null; }
function dress(e) {
  const A = ASSETS[e.kind], g = tpl[e.kind]; if (!g || e.dressed) return; e.dressed = true;
  try {
    const clone = SkeletonUtils.clone(g.scene);
    clone.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.material = Array.isArray(o.material) ? o.material.map((q) => q.clone()) : o.material.clone(); } });
    const inner = new THREE.Group(); inner.add(clone); inner.rotation.set(A.rx || 0, A.ry || 0, A.rz || 0); inner.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(inner), sz = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    const k = e.size / Math.max(sz.x, sz.y, sz.z, 0.001);
    inner.position.set(-c.x, -box.min.y, -c.z);
    const wrap = new THREE.Group(); wrap.add(inner); wrap.scale.setScalar(k);
    if (e.fb.parent) e.fb.parent.remove(e.fb);
    e.holder.add(wrap); e.wrap = wrap; e.mats = collectMats(wrap);
    const clips = g.animations || [];
    if (clips.length) {
      e.mixer = new THREE.AnimationMixer(clone); mixers.push(e.mixer);
      const idle = pickClip(clips, A.loop || ['idle']), act = pickClip(clips, ['activate', 'wave', 'cast']);
      if (idle) { e.acts.idle = e.mixer.clipAction(idle); e.acts.idle.play(); }
      if (act) { e.acts.act = e.mixer.clipAction(act); e.acts.act.setLoop(THREE.LoopOnce, 1); e.acts.act.clampWhenFinished = true; }
    }
  } catch (err) { e.dressed = false; }
}
async function loadAll() {
  const loader = new GLTFLoader();
  for (const k of Object.keys(ASSETS)) {
    try { tpl[k] = await loader.loadAsync('./assets/' + ASSETS[k].id + '.glb'); users[k].forEach(dress); } catch (e) { /* procedural fallback stays */ }
  }
}
function dropEnt(e) {
  if (e.holder.parent) e.holder.parent.remove(e.holder);
  if (e.mixer) { const i = mixers.indexOf(e.mixer); if (i >= 0) mixers.splice(i, 1); }
  const u = users[e.kind], j = u.indexOf(e); if (j >= 0) u.splice(j, 1);
}
function setEmissive(e, color, inten) { e.mats.concat(collectMats(e.fb)).forEach((m) => { if (m.emissive) { m.emissive.set(color); m.emissiveIntensity = inten; } }); }
// ---------- vfx ----------
const fx = { star: [], ring: [], head: 0 };
for (let i = 0; i < 24; i++) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX_STAR, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); sp.visible = false; scene.add(sp);
  const rg = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 40), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); rg.rotation.x = -Math.PI / 2; rg.visible = false; scene.add(rg);
  fx.star.push({ o: sp, t: 9, life: 1, sc: 1 }); fx.ring.push({ o: rg, t: 9, life: 1, sc: 1 });
}
function burst(x, y, z, color, sc) {
  const i = fx.head = (fx.head + 1) % fx.star.length, a = fx.star[i], b = fx.ring[i], c = new THREE.Color(color);
  a.t = 0; a.life = 0.7; a.sc = sc; a.o.material.color.copy(c); a.o.position.set(x, y + 1.2, z); a.o.visible = true;
  b.t = 0; b.life = 0.9; b.sc = sc; b.o.material.color.copy(c); b.o.position.set(x, y + 0.3, z); b.o.visible = true;
}
function updFx(dt) {
  fx.star.forEach((a, i) => {
    const b = fx.ring[i];
    if (a.t < a.life) { a.t += dt; const k = Math.min(1, a.t / a.life); a.o.scale.setScalar(a.sc * (0.8 + 2.4 * k)); a.o.material.opacity = 1 - k; a.o.material.rotation = k * 1.5; if (k >= 1) a.o.visible = false; }
    if (b.t < b.life) { b.t += dt; const k = Math.min(1, b.t / b.life); b.o.scale.setScalar(b.sc * (0.6 + 3.2 * k)); b.o.material.opacity = (1 - k) * 0.9; if (k >= 1) b.o.visible = false; }
  });
}
// rain and lightning
const NR = P.rain_drops, rainPos = new Float32Array(NR * 6), rainGeo = track(new THREE.BufferGeometry());
for (let i = 0; i < NR; i++) { const x = (rnd() - 0.5) * 90, y = rnd() * 30, z = (rnd() - 0.5) * 60; rainPos.set([x, y, z, x - 0.25, y - 1.1, z], i * 6); }
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
const rainMat = track(new THREE.LineBasicMaterial({ color: 0xcfe3f2, transparent: true, opacity: 0.3, fog: false }));
const rain = new THREE.LineSegments(rainGeo, rainMat); rain.frustumCulled = false; scene.add(rain);
function updRain(dt) {
  const sp = 28 + 12 * S.level;
  for (let i = 0; i < NR; i++) {
    const o = i * 6; let y = rainPos[o + 1] - sp * dt;
    if (y < 0) y += 30;
    rainPos[o + 1] = y; rainPos[o + 4] = y - 1.1;
  }
  rainGeo.attributes.position.needsUpdate = true; rainMat.opacity = 0.18 + 0.12 * S.level;
}
// ---------- persistent set pieces ----------
const rockMat = mat(0x6b7480, { roughness: 0.95 }), rockMat2 = mat(0x4b5461, { roughness: 1 }), foamMat = new THREE.MeshBasicMaterial({ color: 0xeef7f7, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, fog: false });
function rockPile(r, seed) {
  const g = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const m = mesh(new THREE.DodecahedronGeometry(r * (i === 0 ? 0.95 : 0.5 + 0.12 * ((seed + i) % 3)), 0), i % 2 ? rockMat2 : rockMat, i === 0 ? 0 : Math.cos(seed + i * 2.1) * r * 0.75, r * 0.35, i === 0 ? 0 : Math.sin(seed + i * 2.1) * r * 0.75);
    m.scale.y = 0.75; m.rotation.set(seed + i, i, seed); m.castShadow = true; m.receiveShadow = true; g.add(m);
  }
  const f = mesh(new THREE.RingGeometry(r * 1.05, r * 1.5, 24), foamMat, 0, 0.12, 0); f.rotation.x = -Math.PI / 2; g.add(f); g.userData.foam = f;
  return g;
}
const headland = rockPile(P.headland_radius * 1.05, 3); headland.scale.set(1.15, 0.7, 1.15); headland.position.set(LX, 0, LZ); scene.add(headland);
const lightE = newEnt('light', scene); lightE.holder.position.set(LX, 0.8, LZ);
const lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX_GLOW, color: 0xffd27a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
lampGlow.position.set(LX, LAMP_Y, LZ); lampGlow.scale.setScalar(7); scene.add(lampGlow);
const lampHead = new THREE.Group(); lampHead.position.set(LX, LAMP_Y, LZ); scene.add(lampHead);
lampHead.add(mesh(new THREE.ConeGeometry(0.45, 1.6, 10), mat(0xffd27a, { emissive: new THREE.Color(0xffb347), emissiveIntensity: 1.2 }), 0.9, 0, 0)).rotation.z = -Math.PI / 2;
// dock + goal flag
const DX = P.dock[0], DZ = P.dock[1];
const dock = new THREE.Group(); dock.position.set(DX, 0, DZ); scene.add(dock);
const planks = mesh(new THREE.BoxGeometry(7.5, 0.5, 4.4), mat(0x8a5a2b, { roughness: 0.9 }), 1.4, 0.15, 0.6); planks.receiveShadow = true; planks.castShadow = true; dock.add(planks);
for (let i = 0; i < 4; i++) dock.add(mesh(new THREE.CylinderGeometry(0.22, 0.26, 1.6, 8), mat(0x5b3a1c), -1.9 + i * 1.5, 0.3, -1.7));
const dockRing = mesh(new THREE.RingGeometry(P.dock_radius - 0.35, P.dock_radius, 48), track(new THREE.MeshBasicMaterial({ color: 0xf6c453, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })), 0, 0.3, 0);
dockRing.rotation.x = -Math.PI / 2; dock.add(dockRing);
const flagE = newEnt('flag', dock); flagE.holder.position.set(3.2, 0.4, -0.2);
const fisherE = newEnt('fisher', dock); fisherE.holder.position.set(0.6, 0.4, 1.1); fisherE.holder.rotation.y = -0.7;
// boat
const boatE = newEnt('boat', scene);
const boatGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX_GLOW, color: 0xffd27a, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); boatGlow.scale.setScalar(5); scene.add(boatGlow);
// beam fan
const NRAY = P.beam_rays, beamPos = new Float32Array((NRAY + 2) * 3), beamCol = new Float32Array((NRAY + 2) * 3), beamIdx = [];
for (let i = 0; i <= NRAY; i++) { if (i < NRAY) beamIdx.push(0, i + 1, i + 2); }
const beamGeo = track(new THREE.BufferGeometry());
beamGeo.setAttribute('position', new THREE.BufferAttribute(beamPos, 3)); beamGeo.setAttribute('color', new THREE.BufferAttribute(beamCol, 3)); beamGeo.setIndex(beamIdx);
const beamMat = track(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide, fog: false }));
const beam = new THREE.Mesh(beamGeo, beamMat); beam.frustumCulled = false; scene.add(beam);
function rayLen(a, maxLen) {
  const dx = Math.cos(a), dz = Math.sin(a); let best = maxLen;
  for (const b of S.blk) {
    const ox = b.x - LX, oz = b.z - LZ, pr = ox * dx + oz * dz; if (pr <= 0) continue;
    const d2 = ox * ox + oz * oz - pr * pr; if (d2 >= b.r * b.r) continue;
    const t = pr - Math.sqrt(b.r * b.r - d2); if (t > 0 && t < best) best = t;
  }
  return best;
}
function updBeam() {
  const bm = beamNow(), pulse = S.pulseT > 0 ? 1 : 0;
  beamPos[0] = LX; beamPos[1] = 0.5; beamPos[2] = LZ; beamCol[0] = 1; beamCol[1] = 0.86; beamCol[2] = 0.46;
  for (let i = 0; i <= NRAY; i++) {
    const a = S.aim - bm.half + 2 * bm.half * i / NRAY, l = rayLen(a, bm.range), o = (i + 1) * 3;
    beamPos[o] = LX + Math.cos(a) * l; beamPos[o + 1] = 0.5; beamPos[o + 2] = LZ + Math.sin(a) * l;
    const f = 0.8 + 0.2 * pulse; beamCol[o] = f; beamCol[o + 1] = f * 0.78; beamCol[o + 2] = f * 0.25;
  }
  beamGeo.attributes.position.needsUpdate = true; beamGeo.attributes.color.needsUpdate = true;
  beamMat.opacity = 0.38 + 0.3 * pulse + 0.03 * Math.sin(S.clock * 9);
  lampHead.rotation.y = -S.aim; lampGlow.material.opacity = 0.6 + 0.4 * pulse; lampGlow.scale.setScalar(6 + 5 * pulse);
}
// ---------- level objects ----------
const lvGroup = new THREE.Group(); scene.add(lvGroup);
let lvEnts = [], lvDisp = [];
function lvMat(o) { const m = new THREE.MeshBasicMaterial(o); lvDisp.push(m); return m; }
function crateMesh() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(1.2, 1.0, 1.2), mat(0xb0763a), 0, 0.5, 0)); g.add(mesh(new THREE.BoxGeometry(1.26, 0.18, 1.26), mat(0xf6c453), 0, 0.5, 0));
  g.add(mesh(new THREE.BoxGeometry(0.18, 1.06, 1.26), mat(0xf6c453), 0, 0.5, 0)); g.children.forEach((c) => { c.castShadow = true; });
  return g;
}
function clearLevelObjects() {
  lvEnts.forEach(dropEnt); lvEnts = [];
  while (lvGroup.children.length) lvGroup.remove(lvGroup.children[0]);
  lvDisp.forEach((d) => { try { d.dispose(); } catch (e) { /* ignore */ } }); lvDisp = [];
}
function buildLevel(li) {
  clearLevelObjects();
  const lv = P.levels[li];
  S.blk = []; S.fogs = []; S.waves = []; S.beacons = []; S.crates = []; S.coins = [];
  lv.rocks.forEach((a, i) => { const g = rockPile(a[2], i + li * 5); g.position.set(a[0], 0, a[1]); lvGroup.add(g); S.blk.push({ x: a[0], z: a[1], r: a[2], kind: 'rock' }); });
  lv.ships.forEach((a) => { const e = newEnt('ship', lvGroup); e.holder.position.set(a[0], 0.1, a[1]); e.holder.rotation.y = 0.5; lvEnts.push(e); S.blk.push({ x: a[0], z: a[1], r: a[2], kind: 'ship' }); const f = mesh(new THREE.RingGeometry(a[2] * 1.0, a[2] * 1.4, 24), foamMat, a[0], 0.12, a[1]); f.rotation.x = -Math.PI / 2; lvGroup.add(f); });
  lv.fogs.forEach((a) => {
    const g = new THREE.Group(), sps = [];
    for (let i = 0; i < 13; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX_GLOW, color: 0xd5dde8, transparent: true, depthWrite: false, opacity: 0.8, fog: false })); lvDisp.push(s.material); const an = rnd() * 6.28, rr = Math.sqrt(rnd()) * a[2] * 0.62; s.position.set(Math.cos(an) * rr, 1.6 + rnd(), Math.sin(an) * rr); const sc = a[2] * (1.2 + rnd() * 0.8); s.scale.set(sc, sc * 0.8, 1); s.userData = { ph: rnd() * 6, sc, bx: s.position.x, bz: s.position.z }; g.add(s); sps.push(s); }
    g.position.set(a[0], 0, a[1]); lvGroup.add(g); S.fogs.push({ x: a[0], z: a[1], r: a[2], hp: 1, g, sps, burn: 0 });
  });
  lv.waves.forEach((a) => {
    const g = new THREE.Group(), n = Math.hypot(a[3], a[4]) || 1, dx = a[3] / n, dz = a[4] / n;
    const disc = mesh(new THREE.CircleGeometry(a[2], 32), lvMat({ color: 0x0b2f3a, transparent: true, opacity: 0.4, depthWrite: false, fog: false }), 0, 0.14, 0); disc.rotation.x = -Math.PI / 2; g.add(disc);
    const arcs = [];
    for (let i = 0; i < 6; i++) { const r0 = a[2] * (0.35 + 0.1 * i), arc = mesh(new THREE.RingGeometry(r0, r0 + 0.22, 20, 1, 0, 1.6), lvMat({ color: 0xf2fbfb, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false, fog: false }), 0, 0.2 + 0.01 * i, 0); arc.rotation.x = -Math.PI / 2; arc.userData = { sp: (i % 2 ? 1 : -1) * (0.9 + 0.2 * i), a0: i }; g.add(arc); arcs.push(arc); }
    const arrow = mesh(new THREE.ConeGeometry(0.7, 1.6, 4), lvMat({ color: 0xffd27a, transparent: true, opacity: 0.8, fog: false }), 0, 0.5, 0); arrow.rotation.set(Math.PI / 2, 0, 0); arrow.rotation.order = 'YXZ'; arrow.rotation.y = Math.atan2(dx, dz); g.add(arrow);
    g.position.set(a[0], 0, a[1]); lvGroup.add(g); S.waves.push({ x: a[0], z: a[1], r: a[2], dx, dz, calm: 0, done: false, g, disc, arcs, arrow });
  });
  lv.beacons.forEach((a) => {
    const e = newEnt('lantern', lvGroup); e.holder.position.set(a[0], 0.1, a[1]); lvEnts.push(e);
    const base = mesh(new THREE.CylinderGeometry(1.1, 1.3, 0.3, 14), mat(0x3b4a5a), a[0], 0.0, a[1]); lvGroup.add(base);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX_GLOW, color: 0xffc04d, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); lvDisp.push(glow.material); glow.position.set(a[0], 1.9, a[1]); lvGroup.add(glow);
    S.beacons.push({ x: a[0], z: a[1], prog: 0, lit: false, e, glow });
  });
  lv.crates.forEach((a, i) => { const g = crateMesh(); g.position.set(a[0], 0, a[1]); lvGroup.add(g); S.crates.push({ x: a[0], z: a[1], got: false, hidden: false, pengu: false, g, e: null, ph: i }); });
  lv.pengus.forEach((a, i) => {
    const g = new THREE.Group(); const floe = mesh(new THREE.CylinderGeometry(1.5, 1.7, 0.3, 12), mat(0xe8f4f8, { roughness: 0.5 }), 0, 0.05, 0); g.add(floe);
    const e = newEnt('pengu', g); e.holder.position.y = 0.2; lvEnts.push(e); g.position.set(a[0], 0, a[1]); lvGroup.add(g);
    S.crates.push({ x: a[0], z: a[1], got: false, hidden: false, pengu: true, g, e, ph: i + 3 });
  });
  lv.coins.forEach((a, i) => { const e = newEnt('coin', lvGroup); e.holder.position.set(a[0], 0.9, a[1]); lvEnts.push(e); S.coins.push({ x: a[0], z: a[1], got: false, hidden: false, e, ph: i }); });
}
// ---------- DOM ----------
const $ = (id) => document.getElementById(id);
const popBox = $('pops'), pops = [];
function pop(txt, x, z, color) { if (QUIET) return; const d = document.createElement('div'); d.className = 'pop'; d.textContent = txt; d.style.color = color || '#fff'; popBox.appendChild(d); pops.push({ d, x, z, t: 0 }); }
function updPops(dt) {
  for (let i = pops.length - 1; i >= 0; i--) {
    const p = pops[i]; p.t += dt;
    const v = new THREE.Vector3(p.x, 2 + p.t * 1.8, p.z).project(camera);
    p.d.style.left = ((v.x * 0.5 + 0.5) * 1280) + 'px'; p.d.style.top = ((-v.y * 0.5 + 0.5) * 720) + 'px'; p.d.style.opacity = String(Math.max(0, 1.2 - p.t));
    if (p.t > 1.2) { p.d.remove(); pops.splice(i, 1); }
  }
}
function setHint(t, secs) { S.hint = t; S.hintT = secs || 3; }
// ---------- gameplay ----------
function comboMult() { return Math.min(P.combo_max, 1 + Math.floor(S.combo / 2)); }
function award(base, x, z, color) {
  const m = comboMult(); S.score += base * m; S.combo++; S.comboT = P.combo_window;
  pop('+' + (base * m) + (m > 1 ? ' x' + m : ''), x, z, color);
  const m2 = comboMult();
  if (m2 > m) { burst(S.boat.x, 0, S.boat.z, 0xf6c453, 2.2); voice('guide_celebrate'); pop('COMBO x' + m2 + '!', S.boat.x, S.boat.z - 1.5, '#f6c453'); }
}
function segHit(ax, az, bx, bz, cx, cz, rad) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1; let t = ((cx - ax) * dx + (cz - az) * dz) / l2; t = Math.max(0, Math.min(1, t));
  return Math.hypot(ax + dx * t - cx, az + dz * t - cz) < rad;
}
function clearLine(tx, tz) { for (const b of S.blk) { if (Math.hypot(tx - b.x, tz - b.z) < b.r + 0.05) continue; if (segHit(LX, LZ, tx, tz, b.x, b.z, b.r)) return false; } return true; }
function lit(tx, tz, tr) {
  const bm = beamNow(), dx = tx - LX, dz = tz - LZ, d = Math.hypot(dx, dz);
  if (d > bm.range + tr) return false;
  let da = Math.atan2(dz, dx) - S.aim; da = Math.atan2(Math.sin(da), Math.cos(da));
  if (Math.abs(da) > bm.half + Math.asin(Math.min(1, tr / Math.max(d, 0.01)))) return false;
  return clearLine(tx, tz);
}
function fogAt(x, z, pad) { for (const f of S.fogs) if (f.hp > 0 && Math.hypot(x - f.x, z - f.z) < f.r - (pad || 0)) return f; return null; }
function refreshGate() {
  const open = S.got >= P.crate_quota[S.level] && S.lit >= S.beacons.length;
  if (open && !S.gateOpen) { S.gateOpen = true; sfx('gate'); voice('guide_party_start'); setHint('The harbor is ready! Sail P1 to the golden flagpole dock!', 6); }
  S.gateOpen = open;
}
function resetLevelState() {
  const lv = S.level;
  S.t = 0; S.tleft = P.level_time[lv]; S.got = 0; S.lit = 0; S.fogsCleared = 0; S.wavesCalmed = 0; S.gateOpen = false; S.bumpCd = 0; S.pulseT = 0; S.pulseCd = 0; S.boost = P.boost_max;
  S.aim = P.aim_start_deg * Math.PI / 180; S.focus = P.focus_start;
  Object.assign(S.boat, { x: P.start[0], z: P.start[1], vx: 0, vz: 0, yaw: 0, boosting: false, inFog: false, inWave: false });
  S.aiBeamT = null; S.aiWander = null; S.aiThink = 0; S.aiLast = [S.boat.x, S.boat.z]; S.aiStuck = 0;
  buildLevel(lv);
  setHint('Level ' + (lv + 1) + ': ' + P.level_names[lv] + '. P1 sail to crates, P2 aim the beam to clear fog!', 5);
}
function resetGame() {
  S.phase = 'play'; S.level = 0; S.score = 0; S.combo = 0; S.comboT = 0; S.hull = P.hull_max; S.endT = 0; S.flash = 0;
  resetLevelState(); $('end-box').style.display = 'none';
}
function endLevel() {
  const bonus = P.clear_points + Math.floor(S.tleft * P.time_bonus_per_sec) + S.hull * P.hull_bonus;
  S.score += bonus; S.best = Math.max(S.best, S.score); S.endT = 0; burst(DX, 0, DZ, 0xf6c453, 4); pop('LEVEL CLEAR +' + bonus, DX, DZ - 2, '#f6c453');
  if (S.level >= 2) { S.phase = 'win'; sfx('win'); voice('guide_party_win'); } else { S.phase = 'levelclear'; sfx('clear'); voice('guide_celebrate'); }
  if (fisherE.acts.act) { fisherE.acts.act.reset().play(); }
}
function loseGame(why) { S.phase = 'lose'; S.endT = 0; S.best = Math.max(S.best, S.score); S.loseWhy = why; sfx('lose'); setHint(why, 6); }
function bump(b, nx, nz) {
  const bt = S.boat; bt.vx = nx * P.bump_bounce; bt.vz = nz * P.bump_bounce;
  if (S.bumpCd <= 0) { S.bumpCd = P.bump_cooldown; S.hull--; S.combo = 0; S.shake = 0.35; sfx('bump'); voice('race_bump'); burst(bt.x, 0, bt.z, 0xffffff, 1.4); pop('Bump! hull ' + S.hull, bt.x, bt.z, '#ff9a8a'); if (S.hull <= 0) loseGame('The boat is wrecked - try again!'); }
}
function inputs() {
  const p1 = { mx: 0, mz: 0, boost: false }, p2 = { turn: 0, foc: 0, pulse: false };
  if (keys.KeyA) p1.mx -= 1; if (keys.KeyD) p1.mx += 1; if (keys.KeyW) p1.mz -= 1; if (keys.KeyS) p1.mz += 1; if (keys.Space) p1.boost = true;
  if (keys.ArrowLeft) p2.turn -= 1; if (keys.ArrowRight) p2.turn += 1; if (keys.ArrowUp) p2.foc += 1; if (keys.ArrowDown) p2.foc -= 1;
  if (S.pulseLatch) { p2.pulse = true; S.pulseLatch = false; }
  try {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (let i = 0; i < pads.length; i++) {
      const g = pads[i]; if (!g || !g.axes) continue;
      let ax = g.axes[0] || 0, ay = g.axes[1] || 0; if (Math.abs(ax) < 0.2) ax = 0; if (Math.abs(ay) < 0.2) ay = 0;
      const a = !!(g.buttons && g.buttons[0] && g.buttons[0].pressed);
      if (i % 2 === 0) { p1.mx += ax; p1.mz += ay; if (a) p1.boost = true; if (ax || ay || a) { seen.p1 = true; lastHuman.p1 = S.clock; } }
      else { p2.turn += ax; p2.foc -= ay; if (a) p2.pulse = true; if (ax || ay || a) { seen.p2 = true; lastHuman.p2 = S.clock; } }
    }
  } catch (e) { /* gamepads are optional */ }
  p1.mx = Math.max(-1, Math.min(1, p1.mx)); p1.mz = Math.max(-1, Math.min(1, p1.mz)); p2.turn = Math.max(-1, Math.min(1, p2.turn)); p2.foc = Math.max(-1, Math.min(1, p2.foc));
  return { p1, p2 };
}
function aiRoleNow() {
  const g = P.ai_human_grace, h1 = S.clock - lastHuman.p1 < g, h2 = S.clock - lastHuman.p2 < g;
  if (h1 && h2) return 'NONE'; if (h1) return 'P2'; if (h2) return 'P1'; return 'BOTH';
}
function angDiff(a, b) { let d = a - b; return Math.atan2(Math.sin(d), Math.cos(d)); }
function aiPilot(dt) {
  const b = S.boat; let tx = null, tz = null, best = 1e9;
  const consider = (x, z, w) => { const d = Math.hypot(x - b.x, z - b.z) * w; if (d < best) { best = d; tx = x; tz = z; } };
  S.crates.forEach((c) => { if (!c.got && !c.hidden) consider(c.x, c.z, c.pengu ? 0.8 : 1); });
  S.coins.forEach((c) => { if (!c.got && !c.hidden) consider(c.x, c.z, 2.4); });
  if (S.gateOpen) { tx = DX; tz = DZ; } else if (tx === null || (S.got >= P.crate_quota[S.level] && best > 1e8)) {
    let bf = null, bd = 1e9;
    S.fogs.forEach((f) => { if (f.hp > 0) { const d = Math.hypot(f.x - b.x, f.z - b.z); if (d < bd) { bd = d; bf = f; } } });
    if (bf) { const d = Math.hypot(b.x - bf.x, b.z - bf.z) || 1; tx = bf.x + (b.x - bf.x) / d * (bf.r + 1.2); tz = bf.z + (b.z - bf.z) / d * (bf.r + 1.2); } else { tx = 0; tz = 9; }
  }
  S.aiStuck += dt;
  if (S.aiStuck > 1.4) { if (Math.hypot(b.x - S.aiLast[0], b.z - S.aiLast[1]) < 0.7 && Math.hypot(tx - b.x, tz - b.z) > 2.5) S.aiWander = { x: Math.max(-WX + 3, Math.min(WX - 3, b.x + (rnd() - 0.5) * 16)), z: Math.max(-WZ + 3, Math.min(WZ - 3, b.z + (rnd() - 0.5) * 12)), t: 1.6 }; S.aiLast = [b.x, b.z]; S.aiStuck = 0; }
  if (S.aiWander) { S.aiWander.t -= dt; tx = S.aiWander.x; tz = S.aiWander.z; if (S.aiWander.t <= 0) S.aiWander = null; }
  const dx = tx - b.x, dz = tz - b.z, d = Math.hypot(dx, dz) || 1; let sx = dx / d, sz = dz / d, near = 0;
  const obs = S.blk.concat([{ x: LX, z: LZ, r: P.headland_radius + 1.2 }]);
  for (const o of obs) {
    const rd = Math.hypot(b.x - o.x, b.z - o.z) || 0.01, lim = o.r + BR + 3.0;
    if (rd < lim) {
      const k = (lim - rd) / 3.0, nx = (b.x - o.x) / rd, nz = (b.z - o.z) / rd; near = Math.max(near, k);
      let tx2 = -nz, tz2 = nx; if (tx2 * dx + tz2 * dz < 0) { tx2 = -tx2; tz2 = -tz2; }
      sx += nx * k * 1.8 + tx2 * k * 1.9; sz += nz * k * 1.8 + tz2 * k * 1.9;
    }
  }
  if (b.x < -WX + 3) sx += 1; if (b.x > WX - 3) sx -= 1; if (b.z < -WZ + 3) sz += 1; if (b.z > WZ - 3) sz -= 1;
  const sl = Math.hypot(sx, sz) || 1;
  return { mx: sx / sl, mz: sz / sl, boost: d > 9 && near < 0.05 && S.boost > 35 };
}
function aiBeam(dt) {
  S.aiThink -= dt;
  const b = S.boat;
  if (S.aiThink <= 0 || !S.aiBeamT) {
    S.aiThink = P.ai_think; let best = -1e9, pick = null;
    const cand = (x, z, r, w, k, pen) => { if (!clearLine(x, z)) return; const sc = w * 10 - Math.hypot(x - b.x, z - b.z) * (pen || 0.35); if (sc > best) { best = sc; pick = { x, z, r, k }; } };
    S.beacons.forEach((o) => { if (!o.lit) cand(o.x, o.z, 1.0, 3.2, 'b', 0.2); });
    S.fogs.forEach((f) => { if (f.hp > 0) { let items = 0; S.crates.concat(S.coins).forEach((c) => { if (!c.got && c.hidden && Math.hypot(c.x - f.x, c.z - f.z) < f.r) items++; }); cand(f.x, f.z, f.r * 0.5, items > 0 ? 4 + items * 0.3 : 1.2, 'f', 0.3); } });
    S.waves.forEach((w) => { if (!w.done) { const dd = Math.hypot(b.x - w.x, b.z - w.z); cand(w.x, w.z, w.r * 0.5, dd < w.r + 6 ? 5 : 1.5, 'w', 0.3); } });
    S.aiBeamT = pick;
  }
  const t = S.aiBeamT; if (!t) return { turn: 0, foc: 0, pulse: false };
  const dist = Math.hypot(t.x - LX, t.z - LZ), want = Math.atan2(t.z - LZ, t.x - LX), diff = angDiff(want, S.aim);
  const fNeed = Math.max(0, Math.min(1, (dist + 1.5 - P.beam_range_wide) / (P.beam_range_narrow - P.beam_range_wide)));
  const fWant = Math.max(fNeed, t.k === 'b' ? 0.55 : 0.2);
  const bm = beamNow();
  return { turn: Math.max(-1, Math.min(1, diff * 5)), foc: Math.max(-1, Math.min(1, (fWant - S.focus) * 4)), pulse: Math.abs(diff) < bm.half * 0.55 && S.pulseCd <= 0 && lit(t.x, t.z, t.r) };
}
function update(dt) {
  S.clock += dt;
  if (S.phase !== 'play') {
    S.endT += dt;
    if (S.phase === 'levelclear' && S.endT > P.level_clear_pause) { S.level++; S.phase = 'play'; resetLevelState(); }
    S.comboT = 0; return;
  }
  S.t += dt; S.tleft -= dt; S.bumpCd = Math.max(0, S.bumpCd - dt); S.pulseCd = Math.max(0, S.pulseCd - dt); S.pulseT = Math.max(0, S.pulseT - dt);
  if (S.comboT > 0) { S.comboT -= dt; if (S.comboT <= 0) S.combo = 0; }
  const inp = inputs(); let p1 = inp.p1, p2 = inp.p2;
  S.aiRole = aiRoleNow();
  if (S.ai) {
    if (S.aiRole === 'P1' || S.aiRole === 'BOTH') p1 = aiPilot(dt);
    if (S.aiRole === 'P2' || S.aiRole === 'BOTH') p2 = aiBeam(dt);
  }
  // --- lighthouse beam (P2)
  S.aim += p2.turn * P.aim_turn_rate * dt; S.aim = Math.atan2(Math.sin(S.aim), Math.cos(S.aim));
  S.focus = Math.max(0, Math.min(1, S.focus + p2.foc * P.focus_rate * dt));
  if (p2.pulse && S.pulseCd <= 0) { S.pulseT = P.pulse_seconds; S.pulseCd = P.pulse_cooldown; sfx('pulse'); S.flash = 0.4; burst(LX, 6, LZ, 0xffd27a, 2.4); }
  const mult = S.pulseT > 0 ? P.pulse_mult : 1;
  S.fogs.forEach((f) => {
    if (f.hp <= 0) return;
    f.burn = lit(f.x, f.z, f.r * 0.5) ? 1 : 0;
    if (f.burn) { f.hp -= P.fog_burn_rate * mult * dt; if (f.hp <= 0) { f.hp = 0; S.fogsCleared++; award(P.fog_points, f.x, f.z, '#e9f1ff'); sfx('fog'); burst(f.x, 1, f.z, 0xdfeaff, 3); setHint('Fog burned away! Hidden crates are free to grab!', 3); } }
  });
  S.waves.forEach((w) => {
    if (w.done) return;
    if (lit(w.x, w.z, w.r * 0.5)) { w.calm += P.calm_rate * mult * dt; if (w.calm >= 1) { w.calm = 1; w.done = true; S.wavesCalmed++; award(P.wave_points, w.x, w.z, '#9ff0ff'); sfx('calm'); burst(w.x, 0, w.z, 0x9ff0ff, 3); setHint('Storm waves calmed - smooth sailing!', 3); } } else w.calm = Math.max(0, w.calm - 0.06 * dt);
  });
  S.beacons.forEach((o) => {
    if (o.lit) return;
    if (lit(o.x, o.z, 1.0)) { o.prog += P.beacon_rate * mult * dt; if (o.prog >= 1) { o.prog = 1; o.lit = true; S.lit++; award(P.beacon_points, o.x, o.z, '#ffd27a'); sfx('beacon'); voice('guide_follow'); burst(o.x, 1, o.z, 0xffc04d, 3.2); setEmissive(o.e, 0xffb347, 1.3); if (o.e.acts.act) { if (o.e.acts.idle) o.e.acts.idle.fadeOut(0.2); o.e.acts.act.reset().play(); } refreshGate(); setHint('Beacon lit! ' + S.lit + ' of ' + S.beacons.length + ' glowing.', 3); } }
    else o.prog = Math.max(0, o.prog - P.beacon_decay * dt);
  });
  // --- boat (P1)
  const bt = S.boat; bt.inFog = false; bt.inWave = false;
  S.fogs.forEach((f) => { if (f.hp > 0 && Math.hypot(bt.x - f.x, bt.z - f.z) < f.r) bt.inFog = true; });
  bt.boosting = p1.boost && S.boost > 0 && (p1.mx !== 0 || p1.mz !== 0);
  S.boost = Math.max(0, Math.min(P.boost_max, S.boost + (bt.boosting ? -P.boost_drain : P.boost_regen) * dt));
  const spd = P.boat_speed * (bt.boosting ? P.boost_mult : 1) * (bt.inFog ? P.fog_slow : 1), ml = Math.hypot(p1.mx, p1.mz) || 1, k = Math.min(1, P.boat_accel * dt);
  const tvx = p1.mx / Math.max(1, ml) * spd, tvz = p1.mz / Math.max(1, ml) * spd;
  bt.vx += (tvx - bt.vx) * k; bt.vz += (tvz - bt.vz) * k;
  let px = 0, pz = 0;
  S.waves.forEach((w) => { if (Math.hypot(bt.x - w.x, bt.z - w.z) < w.r) { bt.inWave = true; const s = P.wave_push[S.level] * (1 - w.calm); px += w.dx * s; pz += w.dz * s; } });
  bt.x += (bt.vx + px) * dt; bt.z += (bt.vz + pz) * dt;
  bt.x = Math.max(-WX + 1.2, Math.min(WX - 1.2, bt.x)); bt.z = Math.max(-WZ + 1.2, Math.min(WZ - 1.2, bt.z));
  for (const o of S.blk.concat([{ x: LX, z: LZ, r: P.headland_radius + 0.4 }])) {
    const dx = bt.x - o.x, dz = bt.z - o.z, d = Math.hypot(dx, dz) || 0.001, lim = o.r + BR;
    if (d < lim) { const nx = dx / d, nz = dz / d; bt.x = o.x + nx * lim; bt.z = o.z + nz * lim; bump(o, nx, nz); }
  }
  if (S.phase !== 'play') return;
  if (Math.hypot(bt.vx, bt.vz) > 0.4) { const want = Math.atan2(bt.vz, bt.vx); bt.yaw += angDiff(want, bt.yaw) * Math.min(1, dt * 7); }
  // --- pickups
  S.crates.forEach((c) => {
    if (c.got) return;
    c.hidden = !!fogAt(c.x, c.z, 0.3);
    if (!c.hidden && Math.hypot(bt.x - c.x, bt.z - c.z) < P.pick_radius) {
      c.got = true; S.got++; award(c.pengu ? P.pengu_points : P.crate_points, c.x, c.z, c.pengu ? '#ffffff' : '#ffd27a'); sfx('crate'); burst(c.x, 0.5, c.z, c.pengu ? 0xdff6ff : 0xffd27a, 2.2);
      if (c.pengu) { voice('guide_coop_join'); if (c.e && c.e.acts.act) { if (c.e.acts.idle) c.e.acts.idle.fadeOut(0.2); c.e.acts.act.reset().play(); } }
      refreshGate();
    }
  });
  S.coins.forEach((c) => { if (c.got) return; c.hidden = !!fogAt(c.x, c.z, 0.3); if (!c.hidden && Math.hypot(bt.x - c.x, bt.z - c.z) < P.pick_radius) { c.got = true; S.coinsGot++; award(P.coin_points, c.x, c.z, '#ffe27a'); sfx('coin'); burst(c.x, 0.8, c.z, 0xffe27a, 1.4); } });
  if (S.gateOpen && Math.hypot(bt.x - DX, bt.z - DZ) < P.dock_radius) { endLevel(); return; }
  if (S.tleft <= 0) { S.tleft = 0; loseGame('The storm won this round - try again!'); }
}
// ---------- visuals ----------
function updVisuals(dt) {
  const t = S.clock, bt = S.boat;
  mixers.forEach((m) => m.update(dt));
  updSea(t);
  const dk = P.storm_dark[Math.min(2, S.level)], sk = SKY[0].clone().lerp(SKY[2], dk);
  S.flash = Math.max(0, S.flash - dt); let lightning = 0;
  if (S.level > 0 && Math.sin(t * 0.7 + Math.sin(t * 1.9) * 3) > 0.995 - 0.004 * S.level) { lightning = 1; if (S.lastThunder === undefined || t - S.lastThunder > 4) { S.lastThunder = t; sfx('thunder'); } }
  scene.background.copy(sk).lerp(new THREE.Color(0xdfeaff), lightning * 0.35); scene.fog.color.copy(scene.background);
  hemi.intensity = 1.0 - 0.3 * dk + lightning * 1.6; rainMat.color.set(lightning ? 0xffffff : 0xcfe3f2);
  seaMat.color.set(TH.ground).multiplyScalar(1 - 0.35 * dk);
  key.intensity = 1.5 - 0.5 * dk + S.flash * 2;
  // boat
  const wob = bt.inWave ? 0.12 : 0.04;
  boatE.holder.position.set(bt.x, 0.15 + Math.sin(t * 2.4) * 0.08 + (bt.inWave ? Math.sin(t * 5) * 0.08 : 0), bt.z);
  boatE.holder.rotation.order = 'YXZ'; boatE.holder.rotation.set(Math.sin(t * 2.1) * wob, -bt.yaw, Math.sin(t * 1.7) * wob + (S.bumpCd > 0.9 ? Math.sin(t * 40) * 0.1 : 0));
  boatGlow.position.set(bt.x, 1.4, bt.z); boatGlow.material.opacity = (bt.boosting ? 0.5 : 0) + (S.bumpCd > 0 ? 0.0 : 0);
  // set pieces
  lightE.holder.rotation.y = 0;
  fisherE.holder.position.y = 0.4 + (S.phase === 'levelclear' || S.phase === 'win' ? Math.abs(Math.sin(t * 6)) * 0.4 : 0);
  flagE.holder.rotation.y = Math.sin(t * 2) * 0.1;
  dockRing.material.opacity = S.gateOpen ? 0.55 + 0.35 * Math.sin(t * 5) : 0.15; dockRing.scale.setScalar(S.gateOpen ? 1 + 0.05 * Math.sin(t * 5) : 1);
  setEmissive(flagE, 0xf6c453, S.gateOpen ? 0.5 + 0.3 * Math.sin(t * 5) : 0);
  updBeam();
  // level objects
  S.fogs.forEach((f, fi) => {
    f.g.visible = f.hp > 0;
    f.sps.forEach((s) => { const u = s.userData; s.position.x = u.bx + Math.sin(t * 0.4 + u.ph) * 0.8; s.position.z = u.bz + Math.cos(t * 0.35 + u.ph) * 0.8; s.material.opacity = (0.2 + 0.8 * f.hp) * (f.burn ? 0.7 + 0.3 * Math.sin(t * 12 + u.ph) : 1); s.material.color.setHex(f.burn ? 0xffe9bd : 0xd5dde8); s.scale.set(u.sc * (0.5 + 0.5 * f.hp), u.sc * 0.8 * (0.5 + 0.5 * f.hp), 1); });
  });
  S.waves.forEach((w) => {
    w.disc.material.opacity = 0.42 * (1 - w.calm) + 0.05; w.arrow.material.opacity = 0.85 * (1 - w.calm);
    w.arcs.forEach((a) => { a.rotation.z += a.userData.sp * dt * (1 - 0.8 * w.calm); a.material.opacity = 0.85 * (1 - w.calm) + (w.done ? 0.1 : 0); a.material.color.set(w.done ? 0xffe8a6 : 0xf2fbfb); });
    w.arrow.position.y = 0.5 + 0.12 * Math.sin(t * 4);
  });
  S.beacons.forEach((o) => {
    o.glow.material.opacity = o.lit ? 0.7 + 0.2 * Math.sin(t * 4 + o.x) : o.prog * 0.9; o.glow.scale.setScalar(o.lit ? 5.5 : 2 + o.prog * 3);
    if (!o.lit) setEmissive(o.e, 0xffb347, 0.1 + o.prog * 1.0);
    o.e.holder.rotation.z = Math.sin(t * 1.6 + o.x) * 0.06; o.e.holder.position.y = 0.15 + Math.sin(t * 2 + o.z) * 0.08;
  });
  S.crates.forEach((c) => {
    c.g.visible = !c.got && !c.hidden;
    if (c.pengu) { c.g.position.y = Math.sin(t * 1.8 + c.ph) * 0.08; } else { c.g.position.y = 0.1 + Math.sin(t * 2.2 + c.ph) * 0.12; c.g.rotation.y = t * 0.5 + c.ph; }
  });
  S.coins.forEach((c) => { c.e.holder.visible = !c.got && !c.hidden; c.e.holder.rotation.y = t * 2.4 + c.ph; c.e.holder.position.y = 0.9 + Math.sin(t * 2 + c.ph) * 0.15; });
  // camera
  S.shake = Math.max(0, S.shake - dt);
  camera.position.set((S.shake > 0 ? (Math.random() - 0.5) * 0.5 : 0), 36 + (S.shake > 0 ? (Math.random() - 0.5) * 0.4 : 0), 27);
  camera.lookAt(0, 0, 1.5);
  updRain(dt); updFx(dt); updPops(dt);
}
let hudT = 0;
const TIPS = ['STEM tip: light travels in straight lines - a rock in the way makes a shadow the beam cannot cross!', 'STEM tip: a narrow beam shines farther, a wide beam lights a bigger area.', 'STEM tip: the lamp spins but each ray of light still goes straight. Turn the beam to aim it!', 'P2: ArrowUp / ArrowDown focus the beam, Enter fires a bright pulse.'];
function updHud(dt) {
  hudT -= dt; if (hudT > 0) return; hudT = 0.1;
  const lv = S.level, bm = beamNow();
  $('hud-tl').innerHTML = '<b>STORM HARBOR</b><br>Level ' + (lv + 1) + ': ' + P.level_names[lv] + '<br>Crates ' + S.got + ' / ' + P.crate_quota[lv] + '<br>Beacons ' + S.lit + ' / ' + S.beacons.length + '<br>Time ' + Math.ceil(S.tleft);
  $('score-box').innerHTML = '<b>SCORE ' + S.score + '</b><br>Combo x' + comboMult() + (S.combo > 0 ? ' (' + S.combo + ')' : '') + '<br>Hull ' + S.hull + ' / ' + P.hull_max + '<br>Boost ' + Math.round(S.boost) + '%';
  $('sub-box').innerHTML = '<b>P1</b> WASD sail, Space boost &nbsp;|&nbsp; <b>P2</b> Arrows turn/focus beam (range ' + Math.round(bm.range) + '), Enter pulse ' + (S.pulseCd <= 0 ? 'READY' : S.pulseCd.toFixed(1) + 's') + '<br>AI buddy: ' + (S.ai ? 'ON (plays ' + S.aiRole + ')' : 'off') + ' [Tab] &nbsp;|&nbsp; R reset';
  let h = S.hint;
  if (S.hintT <= 0 || !h) {
    if (S.hull <= 2) h = 'Careful! Rocks hurt the hull - steer around them.';
    else if (S.gateOpen) h = 'Everything is ready! Sail to the golden flagpole dock!';
    else if (S.boat.inFog) h = 'Lost in fog! P2: sweep the beam over the fog bank to burn it off.';
    else h = TIPS[Math.floor(S.clock / 7) % TIPS.length];
  }
  const eb = $('end-box');
  if (S.phase === 'win') { h = 'The whole harbor is lit and safe - great teamwork!'; eb.style.display = 'block'; eb.innerHTML = '<h2>HARBOR SAVED!</h2><p>Score ' + S.score + '</p><p class="sm">Press R, Enter or Space to play again</p>'; }
  else if (S.phase === 'lose') { h = S.loseWhy || 'Try again!'; eb.style.display = 'block'; eb.innerHTML = '<h2>STORM WON</h2><p>Score ' + S.score + '</p><p class="sm">Press R, Enter or Space to try again</p>'; }
  else if (S.phase === 'levelclear') { h = 'Level clear! The next storm is getting bigger...'; eb.style.display = 'block'; eb.innerHTML = '<h2>LEVEL CLEAR</h2><p>Score ' + S.score + '</p><p class="sm">Next: ' + P.level_names[Math.min(2, lv + 1)] + '</p>'; }
  else eb.style.display = 'none';
  $('hint-box').textContent = h;
}
// ---------- boot ----------
const LOOP = { last: performance.now() };
const SIMX = Math.max(1, Math.min(20, Number(new URLSearchParams(location.search).get('simx')) || 1));
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0, (now - LOOP.last) / 1000)); LOOP.last = now;
  if (S.hintT > 0) S.hintT -= dt;
  for (let i = 0; i < SIMX; i++) update(dt);
  updVisuals(dt); updHud(dt);
  renderer.render(scene, camera);
}
window.addEventListener('keydown', (e) => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].indexOf(e.code) >= 0) e.preventDefault();
  if (e.code === 'Tab') { if (!e.repeat) { S.ai = !S.ai; S.aiManual = true; setHint('AI buddy ' + (S.ai ? 'ON' : 'off'), 2.5); } return; }
  if (e.code === 'KeyR') { resetGame(); return; }
  if ((S.phase === 'win' || S.phase === 'lose') && S.endT > 1.2 && (e.code === 'Enter' || e.code === 'Space')) { resetGame(); return; }
  setKey(e.code, true, true);
});
window.addEventListener('keyup', (e) => { setKey(e.code, false); });
window.addEventListener('blur', () => { Object.keys(keys).forEach((k) => { keys[k] = false; }); });
window.addEventListener('beforeunload', () => { disposables.forEach((d) => { try { d.dispose(); } catch (e) { /* ignore */ } }); renderer.dispose(); });
resetGame();
loadAll();
requestAnimationFrame(frame);
`;
const GD_MAIN = String.raw`extends Node3D
## MIT License - Wishsmith
## Storm Harbor Pilots (lighthouse_harbor_guide), Godot 4 target.
## P1 sails the boat (WASD + Space boost). P2 steers the lighthouse beam (Arrows turn and focus, Enter pulse).
## The sailboat is a CharacterBody3D (floating motion mode) on a StaticBody3D sea floor whose top sits at y = 0.
## Light travels in straight lines: rocks and ships cast shadows in the beam.
const RECIPE_JSON: String = __RECIPE_LITERAL__
class Ent:
	var kind: String = ""; var size: float = 1.0; var node: Node3D = null; var wrap: Node3D = null
	var meshes: Array = []; var anim: AnimationPlayer = null; var idle_clip: String = ""; var act_clip: String = ""
# one small record type serves fogs, waves, beacons and pickups
class Obj:
	var x: float = 0.0; var z: float = 0.0; var r: float = 1.0; var hp: float = 1.0
	var burn: float = 0.0; var calm: float = 0.0; var dx: float = 1.0; var dz: float = 0.0
	var prog: float = 0.0; var ph: float = 0.0; var done: bool = false; var lit: bool = false
	var got: bool = false; var hidden: bool = false; var pengu: bool = false; var node: Node3D = null
	var foam: Node3D = null; var arrow: Node3D = null; var ent: Ent = null; var glow: MeshInstance3D = null
	var light: OmniLight3D = null; var mat_a: StandardMaterial3D = null; var mat_b: StandardMaterial3D = null; var mat_c: StandardMaterial3D = null
	var sps: Array = []; var mats: Array = []; var base: Array = []
const ASSET_IDS: Dictionary = {
	"light": "prop_lighthouse_coastal", "boat": "vehicle_sailboat_island", "ship": "prop_pirate_ship",
	"fisher": "human_fisherman_harbor", "pengu": "anim_penguin_waddle", "lantern": "anim_cozy_lantern_sway",
	"flag": "plat_goal_flagpole", "coin": "plat_star_coin"
}
const ASSET_SIZE: Dictionary = {
	"light": 10.0, "boat": 4.2, "ship": 5.6, "fisher": 2.4, "pengu": 1.7, "lantern": 2.8, "flag": 5.2, "coin": 1.3
}
const ASSET_ROT: Dictionary = {
	"light": Vector3(0.0, 0.0, PI / 2.0), "boat": Vector3(0.0, 0.653, PI / 2.0), "ship": Vector3(0.0, 0.53, PI / 2.0),
	"fisher": Vector3(0.0, 1.2, PI / 2.0), "flag": Vector3(0.0, 0.0, PI / 2.0)
}
const ASSET_CLIPS: Dictionary = {
	"boat": ["sail", "idle"], "fisher": ["idle"], "pengu": ["walk", "idle"], "lantern": ["idle"]
}
const TIPS: Array = [
	"STEM tip: light travels in straight lines - a rock in the way makes a shadow the beam cannot cross!",
	"STEM tip: a narrow beam shines farther, a wide beam lights a bigger area.",
	"STEM tip: the lamp spins but each ray of light still goes straight. Turn the beam to aim it!",
	"P2: ArrowUp / ArrowDown focus the beam, Enter fires a bright pulse."
]
var P: Dictionary = {}; var TH: Dictionary = {}; var LX: float = -26.0; var LZ: float = -13.5
var WX: float = 30.0; var WZ: float = 17.0; var BR: float = 1.0; var DX: float = 25.0
var DZ: float = 11.5
# game state
var phase: String = "play"; var clock: float = 0.0; var t: float = 0.0; var tleft: float = 100.0
var level: int = 0; var score: int = 0; var combo: int = 0; var combo_t: float = 0.0
var hull: int = 5; var boost: float = 100.0; var bump_cd: float = 0.0; var bx: float = 0.0
var bz: float = 0.0; var bvx: float = 0.0; var bvz: float = 0.0; var byaw: float = 0.0
var boosting: bool = false; var in_fog: bool = false; var in_wave: bool = false; var aim: float = 0.0
var focus: float = 0.5; var pulse_t: float = 0.0; var pulse_cd: float = 0.0; var gate_open: bool = false
var ai_on: bool = true; var ai_role: String = "BOTH"; var hint_text: String = ""; var hint_t: float = 0.0
var shake: float = 0.0; var end_t: float = 0.0; var flash: float = 0.0; var got: int = 0
var lit_count: int = 0; var fogs_cleared: int = 0; var waves_calmed: int = 0; var lose_why: String = ""
var seen_p1: bool = false; var seen_p2: bool = false; var last_h1: float = -99.0; var last_h2: float = -99.0
var p1x: float = 0.0; var p1y: float = 0.0; var p1b: bool = false; var p2x: float = 0.0
var p2y: float = 0.0; var p2f: bool = false; var pulse_req: bool = false; var enter_prev: bool = false
var tab_prev: bool = false; var r_prev: bool = false; var hud_t: float = 0.0; var ai_think: float = 0.0
var ai_has_tgt: bool = false; var ai_tgt: Vector3 = Vector3.ZERO; var ai_tgt_kind: String = ""; var ai_stuck: float = 0.0
var ai_last: Vector2 = Vector2.ZERO; var ai_wander_t: float = 0.0; var ai_wander: Vector2 = Vector2.ZERO; var ai_beam_turn: float = 0.0
var ai_beam_foc: float = 0.0; var ai_beam_pulse: bool = false; var ai_pil: Vector3 = Vector3.ZERO
# world
var blk: Array = []; var fogs: Array = []; var waves: Array = []; var beacons: Array = []
var crates: Array = []; var coins: Array = []; var lv_ents: Array = []; var lv_root: Node3D = null
var boat_body: CharacterBody3D = null; var boat_ent: Ent = null; var light_ent: Ent = null; var fisher_ent: Ent = null
var flag_ent: Ent = null; var dock_ring_mat: StandardMaterial3D = null; var cam: Camera3D = null; var env: Environment = null
var sky_mat: ProceduralSkyMaterial = null; var key_light: DirectionalLight3D = null; var lamp_light: OmniLight3D = null; var lamp_head: Node3D = null
var lamp_glow_mat: StandardMaterial3D = null; var beam_mi: MeshInstance3D = null; var beam_im: ImmediateMesh = null; var beam_mat: StandardMaterial3D = null
var rain: CPUParticles3D = null; var fx_nodes: Array = []; var fx_mats: Array = []; var fx_t: Array = []
var fx_sc: Array = []; var fx_head: int = 0; var pop_nodes: Array = []; var pop_t: Array = []
var pop_head: int = 0; var rng: RandomNumberGenerator = null; var tex_glow: GradientTexture2D = null
# hud
var hud_tl: Label = null; var hud_hint: Label = null; var hud_score: Label = null; var hud_sub: Label = null
var hud_end: Label = null
# audio / glb
var sfx: Node = null; var sfx_script: Resource = null; var bark_player: AudioStreamPlayer = null; var bark_at: Dictionary = {}
var _gltf_docs: Array = []; var _gltf_states: Array = []; var _gltf_cache: Dictionary = {}
func _pf(k: String) -> float:
	return float(P.get(k, 0.0))
func _pz(k: String, z: int) -> float:
	var a: Array = P.get(k, [0.0])
	if a.size() == 0:
		return 0.0
	return float(a[mini(z, a.size() - 1)])
func _col(hex: String) -> Color:
	return Color.html(hex)
# ------------------------------------------------------------------ setup
func _ready() -> void:
	var parsed: Variant = JSON.parse_string(RECIPE_JSON)
	var root_d: Dictionary = {}
	if typeof(parsed) == TYPE_DICTIONARY:
		root_d = parsed
	P = root_d.get("params", {}); TH = root_d.get("theme", {})
	var lp: Array = P.get("lighthouse", [-26.0, -13.5])
	LX = float(lp[0]); LZ = float(lp[1])
	var dp: Array = P.get("dock", [25.0, 11.5])
	DX = float(dp[0]); DZ = float(dp[1]); WX = _pf("world_x")
	WZ = _pf("world_z"); BR = _pf("boat_radius"); rng = RandomNumberGenerator.new()
	rng.seed = 7654321
	if ResourceLoader.exists("res://scripts/sfxr.gd"):
		sfx_script = load("res://scripts/sfxr.gd")
	bark_player = AudioStreamPlayer.new()
	add_child(bark_player)
	_make_textures()
	_setup_env()
	_build_world()
	_build_fx()
	_build_hud()
	_reset_game()
func _make_textures() -> void:
	var g := Gradient.new()
	g.set_color(0, Color(1, 1, 1, 1))
	g.set_color(1, Color(1, 1, 1, 0))
	tex_glow = GradientTexture2D.new(); tex_glow.gradient = g; tex_glow.fill = GradientTexture2D.FILL_RADIAL
	tex_glow.fill_from = Vector2(0.5, 0.5); tex_glow.fill_to = Vector2(1.0, 0.5); tex_glow.width = 64
	tex_glow.height = 64
func _mat(c: Color, rough: float = 0.8) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = c; m.roughness = rough
	return m
func _glow_mat(c: Color, use_tex: bool) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	m.cull_mode = BaseMaterial3D.CULL_DISABLED; m.disable_fog = true; m.albedo_color = c
	if use_tex:
		m.albedo_texture = tex_glow
	return m
func _soft_mat(c: Color) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; m.cull_mode = BaseMaterial3D.CULL_DISABLED
	m.disable_fog = true; m.albedo_color = c
	return m
func _mi(mesh: Mesh, m: Material, pos: Vector3, parent: Node) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.mesh = mesh; mi.material_override = m; mi.position = pos
	mi.set_meta("allow_float", true)
	mi.set_meta("allow_buried", true)
	parent.add_child(mi)
	return mi
func _sph(r: float, c: Color, sc: Vector3, pos: Vector3, parent: Node) -> MeshInstance3D:
	var s := SphereMesh.new()
	s.radius = r; s.height = r * 2.0; s.radial_segments = 12
	s.rings = 6
	var mi: MeshInstance3D = _mi(s, _mat(c), pos, parent)
	mi.scale = sc
	return mi
func _box(size: Vector3, c: Color, pos: Vector3, parent: Node) -> MeshInstance3D:
	var b := BoxMesh.new()
	b.size = size
	return _mi(b, _mat(c), pos, parent)
func _cyl(rt: float, rb: float, h: float, c: Color, pos: Vector3, parent: Node) -> MeshInstance3D:
	var cy := CylinderMesh.new()
	cy.top_radius = rt; cy.bottom_radius = rb; cy.height = h
	cy.radial_segments = 10
	return _mi(cy, _mat(c), pos, parent)
func _make_body(kind: String, shape: Shape3D, pos: Vector3, parent: Node) -> Node3D:
	var b: Node3D = CharacterBody3D.new() if kind == "character" else StaticBody3D.new()
	var cs := CollisionShape3D.new()
	cs.shape = shape
	b.add_child(cs)
	b.position = pos
	parent.add_child(b)
	return b
func _cyl_shape(r: float, h: float) -> CylinderShape3D:
	var s := CylinderShape3D.new()
	s.radius = r; s.height = h
	return s
# a staged scene may already hold placeholder nodes with these names: replace them, never duplicate
func _clear_named(nm: String) -> void:
	if has_node(nm):
		var old: Node = get_node(nm)
		remove_child(old)
		old.free()
func _setup_env() -> void:
	for nm in ["WorldEnvironment", "Camera3D", "Sea", "Sailboat"]:
		_clear_named(nm)
	var we := WorldEnvironment.new()
	we.name = "WorldEnvironment"; env = Environment.new()
	var sky := Sky.new()
	sky_mat = ProceduralSkyMaterial.new()
	sky_mat.sky_top_color = _col("#3b4a62")
	sky_mat.sky_horizon_color = _col(String(TH.get("sky", "#5d6f86")))
	sky_mat.ground_horizon_color = _col("#4a5a70")
	sky_mat.ground_bottom_color = _col("#26303f")
	sky.sky_material = sky_mat; env.background_mode = Environment.BG_SKY; env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = _col("#a9bdd6")
	env.ambient_light_energy = 0.55; env.tonemap_mode = Environment.TONE_MAPPER_ACES; env.tonemap_exposure = 1.12
	env.glow_enabled = true; env.glow_intensity = 0.4; env.fog_enabled = true
	env.fog_light_color = _col("#5d6f86")
	env.fog_density = 0.004; we.environment = env
	add_child(we)
	key_light = DirectionalLight3D.new(); key_light.name = "KeyLight"
	key_light.light_color = _col("#ffe6bf")
	key_light.light_energy = 1.1; key_light.shadow_enabled = true; key_light.rotation_degrees = Vector3(-58.0, -35.0, 0.0)
	add_child(key_light)
	cam = Camera3D.new(); cam.name = "Camera3D"; cam.fov = 45.0
	cam.position = Vector3(0.0, 36.0, 27.0)
	add_child(cam)
	cam.current = true
	cam.look_at(Vector3(0.0, 0.0, 1.5), Vector3.UP)
func _rock_pile(r: float, seed_v: float, parent: Node, pos: Vector3) -> Node3D:
	var g := Node3D.new()
	g.position = pos
	parent.add_child(g)
	for i in range(4):
		var rr: float = r * (0.95 if i == 0 else 0.5 + 0.12 * float((int(seed_v) + i) % 3))
		var off: Vector3 = Vector3.ZERO
		if i > 0:
			off = Vector3(cos(seed_v + float(i) * 2.1) * r * 0.75, 0.0, sin(seed_v + float(i) * 2.1) * r * 0.75)
		var mi: MeshInstance3D = _sph(rr, _col("#6b7480") if i % 2 == 0 else _col("#4b5461"), Vector3(1.0, 0.75, 1.0), Vector3(off.x, r * 0.35, off.z), g)
		mi.rotation = Vector3(seed_v + float(i), float(i), seed_v)
	var ring := TorusMesh.new()
	ring.inner_radius = r * 1.05; ring.outer_radius = r * 1.4
	var fm: StandardMaterial3D = _soft_mat(Color(0.93, 0.97, 0.97, 0.5))
	_mi(ring, fm, Vector3(0.0, 0.1, 0.0), g).scale = Vector3(1.0, 0.1, 1.0)
	return g
func _build_world() -> void:
	# sea floor: top surface at y = 0
	var sea := StaticBody3D.new()
	sea.name = "Sea"; sea.collision_layer = 4; sea.collision_mask = 0
	var cs := CollisionShape3D.new()
	var bs := BoxShape3D.new()
	bs.size = Vector3(96.0, 1.0, 64.0); cs.shape = bs
	sea.add_child(cs)
	sea.position = Vector3(0.0, -0.5, 0.0)
	add_child(sea)
	var pm := PlaneMesh.new()
	pm.size = Vector2(200.0, 130.0)
	var sm: StandardMaterial3D = _mat(_col(String(TH.get("ground", "#1f8a8f"))), 0.35)
	sm.metallic = 0.1
	var smi: MeshInstance3D = _mi(pm, sm, Vector3(0.0, 0.5, 0.0), sea)
	smi.name = "SeaSurface"
	# headland + lighthouse
	var hl := StaticBody3D.new()
	hl.name = "Headland"
	var hcs := CollisionShape3D.new()
	hcs.shape = _cyl_shape(_pf("headland_radius"), 4.0)
	hl.add_child(hcs)
	hl.position = Vector3(LX, 2.0, LZ)
	add_child(hl)
	var piles: Node3D = _rock_pile(_pf("headland_radius") * 1.05, 3.0, self, Vector3(LX, 0.0, LZ))
	piles.scale = Vector3(1.15, 0.7, 1.15); light_ent = _new_ent("light", self); light_ent.node.position = Vector3(LX, 0.8, LZ)
	lamp_head = Node3D.new(); lamp_head.position = Vector3(LX, 8.4, LZ)
	add_child(lamp_head)
	var lcone := CylinderMesh.new()
	lcone.top_radius = 0.0; lcone.bottom_radius = 0.45; lcone.height = 1.6
	var lm: MeshInstance3D = _mi(lcone, _glow_mat(Color(1.0, 0.82, 0.45, 0.9), false), Vector3(0.9, 0.0, 0.0), lamp_head)
	lm.rotation = Vector3(0.0, 0.0, -PI / 2.0)
	var lg := QuadMesh.new()
	lg.size = Vector2(1.0, 1.0); lamp_glow_mat = _glow_mat(Color(1.0, 0.82, 0.48, 0.8), true); lamp_glow_mat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	var lgm: MeshInstance3D = _mi(lg, lamp_glow_mat, Vector3(LX, 8.4, LZ), self)
	lgm.scale = Vector3(7.0, 7.0, 7.0); lamp_light = OmniLight3D.new()
	lamp_light.light_color = _col("#ffd27a")
	lamp_light.light_energy = 2.0; lamp_light.omni_range = 38.0; lamp_light.position = Vector3(LX, 8.4, LZ)
	add_child(lamp_light)
	# dock + goal flag
	var dock := Node3D.new()
	dock.position = Vector3(DX, 0.0, DZ)
	add_child(dock)
	_box(Vector3(7.5, 0.5, 4.4), _col("#8a5a2b"), Vector3(1.4, 0.15, 0.6), dock)
	for i in range(4):
		_cyl(0.22, 0.26, 1.6, _col("#5b3a1c"), Vector3(-1.9 + float(i) * 1.5, 0.3, -1.7), dock)
	var dr := TorusMesh.new()
	dr.inner_radius = _pf("dock_radius") - 0.35; dr.outer_radius = _pf("dock_radius"); dock_ring_mat = _glow_mat(Color(0.96, 0.77, 0.33, 0.3), false)
	_mi(dr, dock_ring_mat, Vector3(0.0, 0.3, 0.0), dock).scale = Vector3(1.0, 0.05, 1.0)
	flag_ent = _new_ent("flag", dock); flag_ent.node.position = Vector3(3.2, 0.4, -0.2); fisher_ent = _new_ent("fisher", dock)
	fisher_ent.node.position = Vector3(0.6, 0.4, 1.1); fisher_ent.node.rotation.y = -0.7
	# the sailboat: a floating CharacterBody3D (its collision cylinder rests just above the sea floor)
	var bb: CharacterBody3D = _make_body("character", _cyl_shape(BR, 1.0), Vector3(0.0, 0.0, 0.0), self) as CharacterBody3D
	boat_body = bb; boat_body.name = "Sailboat"; boat_body.motion_mode = CharacterBody3D.MOTION_MODE_FLOATING
	boat_body.collision_layer = 2; boat_body.collision_mask = 1
	(boat_body.get_child(0) as CollisionShape3D).position = Vector3(0.0, 0.58, 0.0)
	boat_ent = _new_ent("boat", self)
	# beam
	beam_im = ImmediateMesh.new(); beam_mat = StandardMaterial3D.new(); beam_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	beam_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; beam_mat.cull_mode = BaseMaterial3D.CULL_DISABLED; beam_mat.vertex_color_use_as_albedo = true
	beam_mat.disable_fog = true; beam_mi = MeshInstance3D.new(); beam_mi.mesh = beam_im
	beam_mi.set_meta("allow_float", true)
	beam_mi.set_meta("allow_buried", true)
	beam_mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(beam_mi)
	# rain
	rain = CPUParticles3D.new(); rain.amount = 260; rain.lifetime = 0.9
	rain.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX; rain.emission_box_extents = Vector3(45.0, 0.2, 30.0); rain.direction = Vector3(0.0, -1.0, 0.0)
	rain.initial_velocity_min = 26.0; rain.initial_velocity_max = 32.0
	var rm := BoxMesh.new()
	rm.size = Vector3(0.04, 1.0, 0.04); rain.mesh = rm; rain.material_override = _soft_mat(Color(0.8, 0.9, 1.0, 0.3))
	rain.position = Vector3(0.0, 28.0, 0.0)
	rain.set_meta("allow_float", true)
	rain.set_meta("allow_buried", true)
	add_child(rain)
	rain.emitting = true
# ------------------------------------------------------------------ GLB entities
func _fallback(kind: String) -> Node3D:
	var g := Node3D.new()
	if kind == "light":
		_cyl(1.0, 1.6, 6.0, _col("#f4f1ea"), Vector3(0.0, 3.0, 0.0), g)
		_cyl(1.2, 1.2, 0.8, _col("#d9534f"), Vector3(0.0, 3.0, 0.0), g)
		_cyl(0.8, 0.8, 1.0, _col("#ffd27a"), Vector3(0.0, 6.8, 0.0), g)
		_cyl(0.0, 1.1, 0.9, _col("#d9534f"), Vector3(0.0, 7.8, 0.0), g)
	elif kind == "boat":
		_box(Vector3(2.6, 0.5, 1.1), _col("#fff3d6"), Vector3(0.0, 0.3, 0.0), g)
		_cyl(0.06, 0.06, 2.4, _col("#8a5a2b"), Vector3(0.1, 1.7, 0.0), g)
		_box(Vector3(1.4, 1.9, 0.05), _col("#ffffff"), Vector3(-0.3, 1.8, 0.0), g)
	elif kind == "ship":
		_box(Vector3(4.4, 0.9, 1.7), _col("#6b4426"), Vector3(0.0, 0.5, 0.0), g)
		_box(Vector3(1.6, 1.8, 0.06), _col("#2b2b33"), Vector3(0.3, 2.6, 0.0), g)
	elif kind == "fisher":
		_cyl(0.34, 0.34, 1.4, _col("#f6c453"), Vector3(0.0, 0.9, 0.0), g)
		_sph(0.3, _col("#f2c6a0"), Vector3.ONE, Vector3(0.0, 1.75, 0.0), g)
	elif kind == "pengu":
		_sph(0.5, _col("#1f2937"), Vector3(1.0, 1.3, 0.9), Vector3(0.0, 0.7, 0.0), g)
		_sph(0.36, _col("#ffffff"), Vector3(0.9, 1.1, 0.5), Vector3(0.0, 0.62, 0.3), g)
	elif kind == "lantern":
		_cyl(0.5, 0.6, 0.3, _col("#374151"), Vector3(0.0, 0.15, 0.0), g)
		_cyl(0.45, 0.45, 1.2, _col("#ffe3a3"), Vector3(0.0, 0.9, 0.0), g)
		_cyl(0.0, 0.6, 0.45, _col("#374151"), Vector3(0.0, 1.7, 0.0), g)
	elif kind == "flag":
		_cyl(0.1, 0.12, 5.0, _col("#e5e7eb"), Vector3(0.0, 2.5, 0.0), g)
		_box(Vector3(1.8, 1.0, 0.05), _col("#f6c453"), Vector3(0.95, 4.4, 0.0), g)
	elif kind == "coin":
		_cyl(0.55, 0.55, 0.12, _col("#ffd34d"), Vector3(0.0, 0.6, 0.0), g).rotation = Vector3(PI / 2.0, 0.0, 0.0)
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
func _new_ent(kind: String, parent: Node) -> Ent:
	var e := Ent.new()
	e.kind = kind; e.size = float(ASSET_SIZE.get(kind, 1.0)); e.node = Node3D.new()
	parent.add_child(e.node)
	e.wrap = _fallback(kind)
	e.node.add_child(e.wrap)
	_collect_meshes(e.wrap, e.meshes)
	_dress(e)
	return e
func _instance_glb(id: String) -> Node3D:
	var path: String = "res://assets/" + id + ".glb"
	if not FileAccess.file_exists(path):
		return null
	if not _gltf_cache.has(id):
		var doc := GLTFDocument.new()
		var state := GLTFState.new()
		var err: int = doc.append_from_file(ProjectSettings.globalize_path(path), state)
		if err != OK:
			_gltf_cache[id] = -1
			return null
		_gltf_docs.append(doc)
		_gltf_states.append(state)
		_gltf_cache[id] = _gltf_docs.size() - 1
	var idx: int = int(_gltf_cache[id])
	if idx < 0:
		return null
	var n: Node = (_gltf_docs[idx] as GLTFDocument).generate_scene(_gltf_states[idx] as GLTFState)
	if n is Node3D:
		var root: Node3D = n as Node3D
		var found: Array = []
		_collect_meshes(root, found)
		if found.size() == 0:
			_attach_state_meshes(root, _gltf_states[idx] as GLTFState)
		_neutralize_bodies(root)
		return root
	if n != null:
		n.free()
	return null
func _attach_state_meshes(root: Node3D, state: GLTFState) -> void:
	var metas: Array = state.get_meshes()
	for gn in state.get_nodes():
		var g: GLTFNode = gn
		if g.mesh < 0 or g.mesh >= metas.size():
			continue
		var gm: GLTFMesh = metas[g.mesh]
		var im: ImporterMesh = gm.mesh
		if im == null:
			continue
		var mi := MeshInstance3D.new()
		mi.mesh = im.get_mesh()
		root.add_child(mi)
# imported physics bodies are decoration only here: keep them from blocking the boat
func _neutralize_bodies(n: Node) -> void:
	if n is CollisionObject3D:
		(n as CollisionObject3D).collision_layer = 0
		(n as CollisionObject3D).collision_mask = 0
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
func _dress(e: Ent) -> void:
	var id: String = String(ASSET_IDS.get(e.kind, ""))
	if id == "":
		return
	var model: Node3D = _instance_glb(id)
	if model == null:
		return
	var wrap := Node3D.new()
	var inner := Node3D.new()
	e.node.add_child(wrap)
	wrap.add_child(inner)
	inner.add_child(model)
	inner.rotation = ASSET_ROT.get(e.kind, Vector3.ZERO)
	var meshes: Array = []
	_collect_meshes(model, meshes)
	var inv: Transform3D = wrap.global_transform.affine_inverse()
	var mn := Vector3(1e9, 1e9, 1e9)
	var mx := Vector3(-1e9, -1e9, -1e9)
	for m in meshes:
		var mi: MeshInstance3D = m
		var bb: AABB = mi.get_aabb()
		var xf: Transform3D = inv * mi.global_transform
		for ix in range(2):
			for iy in range(2):
				for iz in range(2):
					var c: Vector3 = xf * (bb.position + Vector3(bb.size.x * float(ix), bb.size.y * float(iy), bb.size.z * float(iz)))
					mn = Vector3(minf(mn.x, c.x), minf(mn.y, c.y), minf(mn.z, c.z)); mx = Vector3(maxf(mx.x, c.x), maxf(mx.y, c.y), maxf(mx.z, c.z))
	if meshes.size() == 0 or mx.y <= mn.y:
		e.node.remove_child(wrap)
		wrap.free()
		return
	var sz: Vector3 = mx - mn
	var k: float = e.size / maxf(maxf(sz.x, sz.y), maxf(sz.z, 0.001))
	inner.position = Vector3(-(mn.x + mx.x) * 0.5, -mn.y, -(mn.z + mx.z) * 0.5); wrap.scale = Vector3.ONE * k
	e.node.remove_child(e.wrap)
	e.wrap.free()
	e.wrap = wrap; e.meshes = []
	_collect_meshes(wrap, e.meshes)
	for m2 in e.meshes:
		(m2 as MeshInstance3D).set_meta("allow_float", true)
		(m2 as MeshInstance3D).set_meta("allow_buried", true)
	e.anim = _find_ap(model)
	if e.anim != null:
		e.idle_clip = _clip_for(e.anim, ASSET_CLIPS.get(e.kind, ["idle"])); e.act_clip = _clip_for(e.anim, ["activate", "wave", "cast"])
		if e.idle_clip != "":
			var an: Animation = e.anim.get_animation(e.idle_clip)
			if an != null:
				an.loop_mode = Animation.LOOP_LINEAR
			e.anim.play(e.idle_clip)
func _play_act(e: Ent) -> void:
	if e != null and e.anim != null and e.act_clip != "":
		e.anim.play(e.act_clip)
# ------------------------------------------------------------------ level objects
func _clear_level() -> void:
	if lv_root != null:
		if lv_root.get_parent() != null:
			lv_root.get_parent().remove_child(lv_root)
		lv_root.free()
		lv_root = null
	lv_ents.clear()
	blk.clear()
	fogs.clear()
	waves.clear()
	beacons.clear()
	crates.clear()
	coins.clear()
func _build_level(li: int) -> void:
	_clear_level()
	lv_root = Node3D.new(); lv_root.name = "LevelRoot"
	add_child(lv_root)
	var lvs: Array = P.get("levels", [])
	var lv: Dictionary = lvs[li]
	for a in lv.get("rocks", []):
		var arr: Array = a
		var rx: float = float(arr[0])
		var rz: float = float(arr[1])
		var rr: float = float(arr[2])
		_rock_pile(rr, float(blk.size() + li * 5 + 1), lv_root, Vector3(rx, 0.0, rz))
		var rb: Node3D = _make_body("static", _cyl_shape(rr, 3.0), Vector3(rx, 1.5, rz), lv_root)
		rb.collision_layer = 1
		blk.append(Vector3(rx, rz, rr))
	for a in lv.get("ships", []):
		var arr2: Array = a
		var sx: float = float(arr2[0])
		var sz: float = float(arr2[1])
		var sr: float = float(arr2[2])
		var e: Ent = _new_ent("ship", lv_root)
		e.node.position = Vector3(sx, 0.1, sz); e.node.rotation.y = 0.5
		lv_ents.append(e)
		var sb: Node3D = _make_body("static", _cyl_shape(sr, 3.0), Vector3(sx, 1.5, sz), lv_root)
		sb.collision_layer = 1
		blk.append(Vector3(sx, sz, sr))
	for a in lv.get("fogs", []):
		var arr3: Array = a
		var f := Obj.new()
		f.x = float(arr3[0]); f.z = float(arr3[1]); f.r = float(arr3[2])
		f.node = Node3D.new(); f.node.position = Vector3(f.x, 0.0, f.z)
		lv_root.add_child(f.node)
		for i in range(11):
			var an: float = rng.randf() * TAU
			var rr2: float = sqrt(rng.randf()) * f.r * 0.62
			var sc: float = f.r * (1.0 + rng.randf() * 0.6)
			var fm: StandardMaterial3D = _soft_mat(Color(0.84, 0.87, 0.91, 0.5))
			var s: MeshInstance3D = _sph(1.0, Color.WHITE, Vector3(sc, sc * 0.45, sc), Vector3(cos(an) * rr2, 1.6 + rng.randf(), sin(an) * rr2), f.node)
			s.material_override = fm
			f.sps.append(s)
			f.mats.append(fm)
			f.base.append(Vector3(s.position.x, sc, s.position.z))
		fogs.append(f)
	for a in lv.get("waves", []):
		var arr4: Array = a
		var w := Obj.new()
		w.x = float(arr4[0]); w.z = float(arr4[1]); w.r = float(arr4[2])
		var n: float = maxf(0.001, sqrt(float(arr4[3]) * float(arr4[3]) + float(arr4[4]) * float(arr4[4])))
		w.dx = float(arr4[3]) / n; w.dz = float(arr4[4]) / n; w.node = Node3D.new()
		w.node.position = Vector3(w.x, 0.0, w.z)
		lv_root.add_child(w.node)
		var dm := CylinderMesh.new()
		dm.top_radius = w.r; dm.bottom_radius = w.r; dm.height = 0.05
		w.mat_a = _soft_mat(Color(0.04, 0.18, 0.23, 0.4))
		_mi(dm, w.mat_a, Vector3(0.0, 0.14, 0.0), w.node)
		w.foam = Node3D.new()
		w.node.add_child(w.foam)
		w.mat_b = _soft_mat(Color(0.95, 0.98, 0.98, 0.8))
		for i in range(10):
			var fa: float = float(i) * TAU / 10.0
			var fr: float = w.r * (0.45 + 0.08 * float(i % 4))
			var piece: MeshInstance3D = _box(Vector3(1.4, 0.06, 0.25), Color.WHITE, Vector3(cos(fa) * fr, 0.22, sin(fa) * fr), w.foam)
			piece.material_override = w.mat_b; piece.rotation.y = -fa + PI / 2.0
		var cone := CylinderMesh.new()
		cone.top_radius = 0.0; cone.bottom_radius = 0.7; cone.height = 1.6
		w.mat_c = _glow_mat(Color(1.0, 0.82, 0.48, 0.8), false)
		var arrow_holder := Node3D.new()
		arrow_holder.position = Vector3(0.0, 0.5, 0.0); arrow_holder.rotation = Vector3(PI / 2.0, atan2(w.dx, w.dz), 0.0)
		w.node.add_child(arrow_holder)
		_mi(cone, w.mat_c, Vector3.ZERO, arrow_holder)
		w.arrow = arrow_holder
		waves.append(w)
	for a in lv.get("beacons", []):
		var arr5: Array = a
		var bc := Obj.new()
		bc.x = float(arr5[0]); bc.z = float(arr5[1]); bc.ent = _new_ent("lantern", lv_root)
		bc.ent.node.position = Vector3(bc.x, 0.1, bc.z)
		lv_ents.append(bc.ent)
		_cyl(1.1, 1.3, 0.3, _col("#3b4a5a"), Vector3(bc.x, 0.0, bc.z), lv_root)
		var qm := QuadMesh.new()
		qm.size = Vector2(1.0, 1.0); bc.mat_a = _glow_mat(Color(1.0, 0.75, 0.3, 0.0), true); bc.mat_a.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
		bc.glow = _mi(qm, bc.mat_a, Vector3(bc.x, 1.9, bc.z), lv_root); bc.light = OmniLight3D.new()
		bc.light.light_color = _col("#ffc04d")
		bc.light.light_energy = 0.0; bc.light.omni_range = 9.0; bc.light.position = Vector3(bc.x, 2.0, bc.z)
		lv_root.add_child(bc.light)
		beacons.append(bc)
	var ci: int = 0
	for a in lv.get("crates", []):
		var arr6: Array = a
		var it := Obj.new()
		it.x = float(arr6[0]); it.z = float(arr6[1]); it.ph = float(ci)
		ci += 1; it.node = Node3D.new(); it.node.position = Vector3(it.x, 0.0, it.z)
		lv_root.add_child(it.node)
		_box(Vector3(1.2, 1.0, 1.2), _col("#b0763a"), Vector3(0.0, 0.5, 0.0), it.node)
		_box(Vector3(1.26, 0.18, 1.26), _col("#f6c453"), Vector3(0.0, 0.5, 0.0), it.node)
		_box(Vector3(0.18, 1.06, 1.26), _col("#f6c453"), Vector3(0.0, 0.5, 0.0), it.node)
		crates.append(it)
	for a in lv.get("pengus", []):
		var arr7: Array = a
		var pt := Obj.new()
		pt.x = float(arr7[0]); pt.z = float(arr7[1]); pt.pengu = true
		pt.ph = float(ci); ci += 1; pt.node = Node3D.new()
		pt.node.position = Vector3(pt.x, 0.0, pt.z)
		lv_root.add_child(pt.node)
		_cyl(1.5, 1.7, 0.3, _col("#e8f4f8"), Vector3(0.0, 0.05, 0.0), pt.node)
		pt.ent = _new_ent("pengu", pt.node); pt.ent.node.position = Vector3(0.0, 0.2, 0.0)
		lv_ents.append(pt.ent)
		crates.append(pt)
	var ki: int = 0
	for a in lv.get("coins", []):
		var arr8: Array = a
		var cn := Obj.new()
		cn.x = float(arr8[0]); cn.z = float(arr8[1]); cn.ph = float(ki)
		ki += 1; cn.ent = _new_ent("coin", lv_root); cn.ent.node.position = Vector3(cn.x, 0.9, cn.z)
		lv_ents.append(cn.ent)
		coins.append(cn)
# ------------------------------------------------------------------ fx and pops
func _build_fx() -> void:
	for i in range(14):
		var holder := Node3D.new()
		holder.visible = false
		add_child(holder)
		var sm: StandardMaterial3D = _glow_mat(Color(1, 1, 1, 0.8), true)
		sm.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
		var q := QuadMesh.new()
		q.size = Vector2(1.0, 1.0)
		_mi(q, sm, Vector3(0.0, 1.2, 0.0), holder)
		var tm := TorusMesh.new()
		tm.inner_radius = 0.8; tm.outer_radius = 1.0
		var rm: StandardMaterial3D = _glow_mat(Color(1, 1, 1, 0.8), false)
		_mi(tm, rm, Vector3(0.0, 0.3, 0.0), holder).scale = Vector3(1.0, 0.1, 1.0)
		fx_nodes.append(holder)
		fx_mats.append([sm, rm])
		fx_t.append(9.0)
		fx_sc.append(1.0)
	for i in range(10):
		var lb := Label3D.new()
		lb.billboard = BaseMaterial3D.BILLBOARD_ENABLED; lb.no_depth_test = true; lb.pixel_size = 0.02
		lb.font_size = 64; lb.outline_size = 14; lb.visible = false
		add_child(lb)
		pop_nodes.append(lb)
		pop_t.append(9.0)
func _burst(x: float, z: float, c: Color, sc: float) -> void:
	fx_head = (fx_head + 1) % fx_nodes.size()
	var i: int = fx_head
	(fx_nodes[i] as Node3D).position = Vector3(x, 0.0, z)
	(fx_nodes[i] as Node3D).visible = true
	for m in fx_mats[i]:
		(m as StandardMaterial3D).albedo_color = Color(c.r, c.g, c.b, 0.9)
	fx_t[i] = 0.0
	fx_sc[i] = sc
func _upd_fx(dt: float) -> void:
	for i in range(fx_nodes.size()):
		if float(fx_t[i]) >= 1.0:
			continue
		fx_t[i] = float(fx_t[i]) + dt
		var k: float = minf(1.0, float(fx_t[i]) / 0.9)
		var n: Node3D = fx_nodes[i]
		n.scale = Vector3.ONE * float(fx_sc[i]) * (0.8 + 2.6 * k)
		for m in fx_mats[i]:
			var cc: Color = (m as StandardMaterial3D).albedo_color
			(m as StandardMaterial3D).albedo_color = Color(cc.r, cc.g, cc.b, 0.9 * (1.0 - k))
		if k >= 1.0:
			n.visible = false
	for i in range(pop_nodes.size()):
		if float(pop_t[i]) >= 1.2:
			continue
		pop_t[i] = float(pop_t[i]) + dt
		var lb: Label3D = pop_nodes[i]
		lb.position.y += dt * 1.8
		lb.modulate = Color(lb.modulate.r, lb.modulate.g, lb.modulate.b, maxf(0.0, 1.2 - float(pop_t[i])))
		if float(pop_t[i]) >= 1.2:
			lb.visible = false
func _pop(txt: String, x: float, z: float, c: Color) -> void:
	pop_head = (pop_head + 1) % pop_nodes.size()
	var lb: Label3D = pop_nodes[pop_head]
	lb.text = txt; lb.modulate = c; lb.position = Vector3(x, 2.5, z)
	lb.visible = true
	pop_t[pop_head] = 0.0
# ------------------------------------------------------------------ hud
func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_tl = _label(cl, 15, HORIZONTAL_ALIGNMENT_LEFT); hud_hint = _label(cl, 18, HORIZONTAL_ALIGNMENT_CENTER); hud_score = _label(cl, 15, HORIZONTAL_ALIGNMENT_RIGHT)
	hud_sub = _label(cl, 13, HORIZONTAL_ALIGNMENT_CENTER); hud_end = _label(cl, 28, HORIZONTAL_ALIGNMENT_CENTER); hud_end.visible = false
	_layout_hud()
func _label(parent: Node, fs: int, al: int) -> Label:
	var l := Label.new()
	l.horizontal_alignment = al as HorizontalAlignment
	l.add_theme_font_size_override("font_size", fs)
	l.add_theme_color_override("font_color", Color(0.95, 0.97, 1.0))
	l.add_theme_color_override("font_outline_color", Color(0.06, 0.1, 0.16))
	l.add_theme_constant_override("outline_size", 6)
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	parent.add_child(l)
	return l
func _layout_hud() -> void:
	var raw_vs: Vector2 = get_viewport().get_visible_rect().size
	var vs: Vector2 = Vector2(maxf(raw_vs.x, 1280.0), maxf(raw_vs.y, 720.0))
	hud_tl.position = Vector2(10.0, 10.0); hud_tl.size = Vector2(164.0, 110.0); hud_hint.position = Vector2(180.0, 8.0)
	hud_hint.size = Vector2(vs.x - 180.0 - 196.0, 44.0); hud_score.position = Vector2(vs.x - 190.0, 10.0); hud_score.size = Vector2(180.0, 90.0)
	hud_sub.position = Vector2(180.0, vs.y - 8.0 - 40.0); hud_sub.size = Vector2(vs.x - 180.0 - 240.0, 40.0); hud_end.position = Vector2(vs.x * 0.5 - 300.0, vs.y * 0.5 - 130.0)
	hud_end.size = Vector2(600.0, 200.0)
# ------------------------------------------------------------------ audio helpers
func _sfx(kind: String) -> void:
	# no audio device in headless runs; the generator voice would also leak at engine exit there
	if DisplayServer.get_name() == "headless":
		return
	if sfx == null and sfx_script is GDScript:
		var inst: Variant = (sfx_script as GDScript).new()
		if inst is Node:
			sfx = inst as Node
			add_child(sfx)
	if sfx != null and sfx.has_method("play_sfx"):
		var map: Dictionary = {"crate": "coin", "coin": "coin", "beacon": "victory", "fog": "jump", "calm": "jump", "pulse": "putt", "bump": "bump", "gate": "stomp", "clear": "victory", "win": "victory", "lose": "bump", "thunder": "bump"}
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
	bark_at[clip] = now
	bark_player.stream = stream
	bark_player.play()
# ------------------------------------------------------------------ gameplay
func _set_hint(s: String, secs: float) -> void:
	hint_text = s; hint_t = secs
func _combo_mult() -> int:
	return mini(int(P.get("combo_max", 5)), 1 + int(floor(float(combo) / 2.0)))
func _award(base: int, x: float, z: float, c: Color) -> void:
	var m: int = _combo_mult()
	score += base * m; combo += 1; combo_t = _pf("combo_window")
	_pop("+" + str(base * m) + (" x" + str(m) if m > 1 else ""), x, z, c)
	var m2: int = _combo_mult()
	if m2 > m:
		_burst(bx, bz, Color(0.96, 0.77, 0.33), 2.2)
		_voice("guide_celebrate")
		_pop("COMBO x" + str(m2) + "!", bx, bz - 1.5, Color(0.96, 0.77, 0.33))
func _seg_hit(ax: float, az: float, cx: float, cz: float, px: float, pz: float, rad: float) -> bool:
	var dx: float = cx - ax
	var dz: float = cz - az
	var l2: float = dx * dx + dz * dz
	if l2 < 0.000001:
		l2 = 1.0
	var u: float = clampf(((px - ax) * dx + (pz - az) * dz) / l2, 0.0, 1.0)
	return Vector2(ax + dx * u - px, az + dz * u - pz).length() < rad
func _clear_line(tx: float, tz: float) -> bool:
	for b in blk:
		var v: Vector3 = b
		if Vector2(tx - v.x, tz - v.y).length() < v.z + 0.05:
			continue
		if _seg_hit(LX, LZ, tx, tz, v.x, v.y, v.z):
			return false
	return true
func _beam_half() -> float:
	return (_pf("beam_wide_deg") + (_pf("beam_narrow_deg") - _pf("beam_wide_deg")) * focus) * PI / 180.0
func _beam_range() -> float:
	var pb: float = _pf("pulse_range_bonus") if pulse_t > 0.0 else 1.0
	return (_pf("beam_range_wide") + (_pf("beam_range_narrow") - _pf("beam_range_wide")) * focus) * pb
func _lit(tx: float, tz: float, tr: float) -> bool:
	var dx: float = tx - LX
	var dz: float = tz - LZ
	var d: float = sqrt(dx * dx + dz * dz)
	if d > _beam_range() + tr:
		return false
	var da: float = atan2(dz, dx) - aim
	da = atan2(sin(da), cos(da))
	if absf(da) > _beam_half() + asin(minf(1.0, tr / maxf(d, 0.01))):
		return false
	return _clear_line(tx, tz)
func _fog_at(x: float, z: float, pad: float) -> bool:
	for f in fogs:
		var fg: Obj = f
		if fg.hp > 0.0 and Vector2(x - fg.x, z - fg.z).length() < fg.r - pad:
			return true
	return false
func _refresh_gate() -> void:
	var quota: int = int(_pz("crate_quota", level))
	var open: bool = got >= quota and lit_count >= beacons.size()
	if open and not gate_open:
		_sfx("gate")
		_voice("guide_party_start")
		_set_hint("The harbor is ready! Sail P1 to the golden flagpole dock!", 6.0)
	gate_open = open
func _reset_level_state() -> void:
	t = 0.0; tleft = _pz("level_time", level); got = 0; lit_count = 0; fogs_cleared = 0; waves_calmed = 0
	gate_open = false; bump_cd = 0.0; pulse_t = 0.0; pulse_cd = 0.0; boost = _pf("boost_max")
	aim = _pf("aim_start_deg") * PI / 180.0; focus = _pf("focus_start")
	var sp: Array = P.get("start", [-21.0, 10.0])
	bx = float(sp[0]); bz = float(sp[1])
	bvx = 0.0; bvz = 0.0; byaw = 0.0; boosting = false; in_fog = false; in_wave = false
	ai_has_tgt = false; ai_wander_t = 0.0; ai_think = 0.0; ai_stuck = 0.0
	ai_last = Vector2(bx, bz); boat_body.position = Vector3(bx, 0.0, bz); boat_body.velocity = Vector3.ZERO
	_build_level(level)
	var names: Array = P.get("level_names", ["", "", ""])
	_set_hint("Level " + str(level + 1) + ": " + String(names[level]) + ". P1 sail to crates, P2 aim the beam to clear fog!", 5.0)
func _reset_game() -> void:
	phase = "play"; level = 0; score = 0
	combo = 0; combo_t = 0.0; hull = int(_pf("hull_max"))
	end_t = 0.0; flash = 0.0
	_reset_level_state()
	hud_end.text = ""; hud_end.visible = false
func _end_level() -> void:
	var bonus: int = int(_pf("clear_points")) + int(floor(tleft * _pf("time_bonus_per_sec"))) + hull * int(_pf("hull_bonus"))
	score += bonus; end_t = 0.0
	_burst(DX, DZ, Color(0.96, 0.77, 0.33), 4.0)
	_pop("LEVEL CLEAR +" + str(bonus), DX, DZ - 2.0, Color(0.96, 0.77, 0.33))
	if level >= 2:
		phase = "win"
		_sfx("win")
		_voice("guide_party_win")
	else:
		phase = "levelclear"
		_sfx("clear")
		_voice("guide_celebrate")
	_play_act(fisher_ent)
func _lose_game(why: String) -> void:
	phase = "lose"; end_t = 0.0; lose_why = why
	_sfx("lose")
	_set_hint(why, 6.0)
func _bump(nx: float, nz: float) -> void:
	bvx = nx * _pf("bump_bounce"); bvz = nz * _pf("bump_bounce")
	if bump_cd <= 0.0:
		bump_cd = _pf("bump_cooldown"); hull -= 1; combo = 0
		shake = 0.35
		_sfx("bump")
		_voice("race_bump")
		_burst(bx, bz, Color.WHITE, 1.4)
		_pop("Bump! hull " + str(hull), bx, bz, Color(1.0, 0.6, 0.55))
		if hull <= 0:
			_lose_game("The boat is wrecked - try again!")
func _read_inputs() -> void:
	var l: bool = Input.is_key_pressed(KEY_A) or (Input.is_action_pressed("move_left") and not Input.is_key_pressed(KEY_LEFT))
	var r: bool = Input.is_key_pressed(KEY_D) or (Input.is_action_pressed("move_right") and not Input.is_key_pressed(KEY_RIGHT))
	var u: bool = Input.is_key_pressed(KEY_W) or (Input.is_action_pressed("move_forward") and not Input.is_key_pressed(KEY_UP))
	var dn: bool = Input.is_key_pressed(KEY_S) or (Input.is_action_pressed("move_back") and not Input.is_key_pressed(KEY_DOWN))
	var enter: bool = Input.is_key_pressed(KEY_ENTER) or Input.is_key_pressed(KEY_KP_ENTER)
	p1x = (1.0 if r else 0.0) - (1.0 if l else 0.0); p1y = (1.0 if dn else 0.0) - (1.0 if u else 0.0); p1b = Input.is_key_pressed(KEY_SPACE) or (Input.is_action_pressed("jump") and not enter)
	p2x = (1.0 if Input.is_key_pressed(KEY_RIGHT) else 0.0) - (1.0 if Input.is_key_pressed(KEY_LEFT) else 0.0)
	p2y = (1.0 if Input.is_key_pressed(KEY_UP) else 0.0) - (1.0 if Input.is_key_pressed(KEY_DOWN) else 0.0)
	p2f = enter
	for dev in Input.get_connected_joypads():
		var di: int = int(dev)
		var ax: float = Input.get_joy_axis(di, JOY_AXIS_LEFT_X)
		var ay: float = Input.get_joy_axis(di, JOY_AXIS_LEFT_Y)
		ax = 0.0 if absf(ax) < 0.2 else ax; ay = 0.0 if absf(ay) < 0.2 else ay
		var a_btn: bool = Input.is_joy_button_pressed(di, JOY_BUTTON_A)
		if di % 2 == 0:
			p1x = clampf(p1x + ax, -1.0, 1.0); p1y = clampf(p1y + ay, -1.0, 1.0); p1b = p1b or a_btn
		else:
			p2x = clampf(p2x + ax, -1.0, 1.0); p2y = clampf(p2y - ay, -1.0, 1.0); p2f = p2f or a_btn
	if p1x != 0.0 or p1y != 0.0 or p1b:
		seen_p1 = true; last_h1 = clock
	if p2x != 0.0 or p2y != 0.0 or p2f:
		seen_p2 = true; last_h2 = clock
	if p2f and not enter_prev:
		pulse_req = true
	enter_prev = p2f
	var tab_now: bool = Input.is_key_pressed(KEY_TAB)
	if tab_now and not tab_prev:
		ai_on = not ai_on
		_set_hint("AI buddy " + ("ON" if ai_on else "off"), 2.5)
	tab_prev = tab_now
	var r_now: bool = Input.is_key_pressed(KEY_R)
	if r_now and not r_prev:
		_reset_game()
	r_prev = r_now
	if (phase == "win" or phase == "lose") and end_t > 1.2 and (enter or Input.is_key_pressed(KEY_SPACE)):
		_reset_game()
func _ai_role_now() -> String:
	var g: float = _pf("ai_human_grace")
	var h1: bool = clock - last_h1 < g
	var h2: bool = clock - last_h2 < g
	if h1 and h2:
		return "NONE"
	if h1:
		return "P2"
	if h2:
		return "P1"
	return "BOTH"
func _ang_diff(a: float, b: float) -> float:
	var d: float = a - b
	return atan2(sin(d), cos(d))
func _ai_pilot(dt: float) -> void:
	var tx: float = 0.0
	var tz: float = 0.0
	var has: bool = false
	var best: float = 1e9
	for c in crates:
		var it: Obj = c
		if not it.got and not it.hidden:
			var d0: float = Vector2(it.x - bx, it.z - bz).length() * (0.8 if it.pengu else 1.0)
			if d0 < best:
				best = d0; tx = it.x; tz = it.z
				has = true
	for c in coins:
		var cn: Obj = c
		if not cn.got and not cn.hidden:
			var d1: float = Vector2(cn.x - bx, cn.z - bz).length() * 2.4
			if d1 < best:
				best = d1; tx = cn.x; tz = cn.z
				has = true
	if gate_open:
		tx = DX; tz = DZ
	elif not has:
		var bf: Obj = null
		var bd: float = 1e9
		for f in fogs:
			var fg: Obj = f
			if fg.hp > 0.0:
				var dd: float = Vector2(fg.x - bx, fg.z - bz).length()
				if dd < bd:
					bd = dd; bf = fg
		if bf != null:
			var dl: float = maxf(0.01, Vector2(bx - bf.x, bz - bf.z).length())
			tx = bf.x + (bx - bf.x) / dl * (bf.r + 1.2); tz = bf.z + (bz - bf.z) / dl * (bf.r + 1.2)
		else:
			tx = 0.0; tz = 9.0
	ai_stuck += dt
	if ai_stuck > 1.4:
		if Vector2(bx - ai_last.x, bz - ai_last.y).length() < 0.7 and Vector2(tx - bx, tz - bz).length() > 2.5:
			ai_wander = Vector2(clampf(bx + (rng.randf() - 0.5) * 16.0, -WX + 3.0, WX - 3.0), clampf(bz + (rng.randf() - 0.5) * 12.0, -WZ + 3.0, WZ - 3.0))
			ai_wander_t = 1.6
		ai_last = Vector2(bx, bz); ai_stuck = 0.0
	if ai_wander_t > 0.0:
		ai_wander_t -= dt; tx = ai_wander.x; tz = ai_wander.y
	var dx: float = tx - bx
	var dz: float = tz - bz
	var d: float = maxf(0.001, sqrt(dx * dx + dz * dz))
	var sx: float = dx / d
	var sz: float = dz / d
	var near: float = 0.0
	var obs: Array = blk.duplicate()
	obs.append(Vector3(LX, LZ, _pf("headland_radius") + 1.2))
	for o in obs:
		var ov: Vector3 = o
		var rd: float = maxf(0.01, Vector2(bx - ov.x, bz - ov.y).length())
		var lim: float = ov.z + BR + 3.0
		if rd < lim:
			var k: float = (lim - rd) / 3.0
			var nx: float = (bx - ov.x) / rd
			var nz: float = (bz - ov.y) / rd
			near = maxf(near, k)
			var t1: float = -nz
			var t2: float = nx
			if t1 * dx + t2 * dz < 0.0:
				t1 = -t1; t2 = -t2
			sx += nx * k * 1.8 + t1 * k * 1.9; sz += nz * k * 1.8 + t2 * k * 1.9
	if bx < -WX + 3.0:
		sx += 1.0
	if bx > WX - 3.0:
		sx -= 1.0
	if bz < -WZ + 3.0:
		sz += 1.0
	if bz > WZ - 3.0:
		sz -= 1.0
	var sl: float = maxf(0.001, sqrt(sx * sx + sz * sz))
	ai_pil = Vector3(sx / sl, sz / sl, 1.0 if (d > 9.0 and near < 0.05 and boost > 35.0) else 0.0)
func _ai_cand(x: float, z: float, r: float, w: float, kind: String, pen: float) -> void:
	if not _clear_line(x, z):
		return
	var sc: float = w * 10.0 - Vector2(x - bx, z - bz).length() * pen
	if sc > ai_cand_best:
		ai_cand_best = sc; ai_tgt = Vector3(x, z, r); ai_tgt_kind = kind
		ai_has_tgt = true
var ai_cand_best: float = -1e9
func _ai_beam(dt: float) -> void:
	ai_think -= dt
	if ai_think <= 0.0 or not ai_has_tgt:
		ai_think = _pf("ai_think"); ai_cand_best = -1e9; ai_has_tgt = false
		for b in beacons:
			var bc: Obj = b
			if not bc.lit:
				_ai_cand(bc.x, bc.z, 1.0, 3.2, "b", 0.2)
		for f in fogs:
			var fg: Obj = f
			if fg.hp > 0.0:
				var items: int = 0
				for c in crates:
					var it: Obj = c
					if not it.got and it.hidden and Vector2(it.x - fg.x, it.z - fg.z).length() < fg.r:
						items += 1
				for c in coins:
					var cn: Obj = c
					if not cn.got and cn.hidden and Vector2(cn.x - fg.x, cn.z - fg.z).length() < fg.r:
						items += 1
				_ai_cand(fg.x, fg.z, fg.r * 0.5, (4.0 + float(items) * 0.3) if items > 0 else 1.2, "f", 0.3)
		for w in waves:
			var wv: Obj = w
			if not wv.done:
				var dd: float = Vector2(bx - wv.x, bz - wv.z).length()
				_ai_cand(wv.x, wv.z, wv.r * 0.5, 5.0 if dd < wv.r + 6.0 else 1.5, "w", 0.3)
	ai_beam_turn = 0.0; ai_beam_foc = 0.0; ai_beam_pulse = false
	if not ai_has_tgt:
		return
	var dist: float = Vector2(ai_tgt.x - LX, ai_tgt.y - LZ).length()
	var want: float = atan2(ai_tgt.y - LZ, ai_tgt.x - LX)
	var diff: float = _ang_diff(want, aim)
	var f_need: float = clampf((dist + 1.5 - _pf("beam_range_wide")) / (_pf("beam_range_narrow") - _pf("beam_range_wide")), 0.0, 1.0)
	var f_want: float = maxf(f_need, 0.55 if ai_tgt_kind == "b" else 0.2)
	ai_beam_turn = clampf(diff * 5.0, -1.0, 1.0); ai_beam_foc = clampf((f_want - focus) * 4.0, -1.0, 1.0)
	ai_beam_pulse = absf(diff) < _beam_half() * 0.55 and pulse_cd <= 0.0 and _lit(ai_tgt.x, ai_tgt.y, ai_tgt.z)
func _physics_process(delta: float) -> void:
	var dt: float = minf(delta, 0.05)
	_read_inputs()
	_step(dt)
	_visuals(dt)
	_update_hud(dt)
func _step(dt: float) -> void:
	clock += dt
	if hint_t > 0.0:
		hint_t -= dt
	if phase != "play":
		end_t += dt
		if phase == "levelclear" and end_t > _pf("level_clear_pause"):
			level += 1; phase = "play"
			_reset_level_state()
		combo_t = 0.0; pulse_req = false
		return
	t += dt; tleft -= dt; bump_cd = maxf(0.0, bump_cd - dt)
	pulse_cd = maxf(0.0, pulse_cd - dt); pulse_t = maxf(0.0, pulse_t - dt)
	if combo_t > 0.0:
		combo_t -= dt
		if combo_t <= 0.0:
			combo = 0
	var m1x: float = p1x
	var m1z: float = p1y
	var m1b: bool = p1b
	var t_turn: float = p2x
	var t_foc: float = p2y
	var t_pulse: bool = pulse_req
	pulse_req = false; ai_role = _ai_role_now()
	if ai_on:
		if ai_role == "P1" or ai_role == "BOTH":
			_ai_pilot(dt)
			m1x = ai_pil.x; m1z = ai_pil.y; m1b = ai_pil.z > 0.5
		if ai_role == "P2" or ai_role == "BOTH":
			_ai_beam(dt)
			t_turn = ai_beam_turn; t_foc = ai_beam_foc; t_pulse = ai_beam_pulse
	# lighthouse beam (P2)
	aim += t_turn * _pf("aim_turn_rate") * dt; aim = atan2(sin(aim), cos(aim)); focus = clampf(focus + t_foc * _pf("focus_rate") * dt, 0.0, 1.0)
	if t_pulse and pulse_cd <= 0.0:
		pulse_t = _pf("pulse_seconds"); pulse_cd = _pf("pulse_cooldown"); flash = 0.4
		_sfx("pulse")
		_burst(LX, LZ, Color(1.0, 0.82, 0.48), 2.4)
	var mult: float = _pf("pulse_mult") if pulse_t > 0.0 else 1.0
	for f in fogs:
		var fg: Obj = f
		if fg.hp <= 0.0:
			continue
		fg.burn = 1.0 if _lit(fg.x, fg.z, fg.r * 0.5) else 0.0
		if fg.burn > 0.0:
			fg.hp -= _pf("fog_burn_rate") * mult * dt
			if fg.hp <= 0.0:
				fg.hp = 0.0; fogs_cleared += 1
				_award(int(_pf("fog_points")), fg.x, fg.z, Color(0.9, 0.95, 1.0))
				_sfx("fog")
				_burst(fg.x, fg.z, Color(0.87, 0.92, 1.0), 3.0)
				_set_hint("Obj burned away! Hidden crates are free to grab!", 3.0)
	for w in waves:
		var wv: Obj = w
		if wv.done:
			continue
		if _lit(wv.x, wv.z, wv.r * 0.5):
			wv.calm += _pf("calm_rate") * mult * dt
			if wv.calm >= 1.0:
				wv.calm = 1.0; wv.done = true; waves_calmed += 1
				_award(int(_pf("wave_points")), wv.x, wv.z, Color(0.62, 0.94, 1.0))
				_sfx("calm")
				_burst(wv.x, wv.z, Color(0.62, 0.94, 1.0), 3.0)
				_set_hint("Storm waves calmed - smooth sailing!", 3.0)
		else:
			wv.calm = maxf(0.0, wv.calm - 0.06 * dt)
	for b in beacons:
		var bc: Obj = b
		if bc.lit:
			continue
		if _lit(bc.x, bc.z, 1.0):
			bc.prog += _pf("beacon_rate") * mult * dt
			if bc.prog >= 1.0:
				bc.prog = 1.0; bc.lit = true; lit_count += 1
				_award(int(_pf("beacon_points")), bc.x, bc.z, Color(1.0, 0.82, 0.48))
				_sfx("beacon")
				_voice("guide_follow")
				_burst(bc.x, bc.z, Color(1.0, 0.75, 0.3), 3.2)
				_play_act(bc.ent)
				_refresh_gate()
				_set_hint("Obj lit! " + str(lit_count) + " of " + str(beacons.size()) + " glowing.", 3.0)
		else:
			bc.prog = maxf(0.0, bc.prog - _pf("beacon_decay") * dt)
	# boat (P1)
	in_fog = false; in_wave = false
	for f in fogs:
		var fg2: Obj = f
		if fg2.hp > 0.0 and Vector2(bx - fg2.x, bz - fg2.z).length() < fg2.r:
			in_fog = true
	boosting = m1b and boost > 0.0 and (m1x != 0.0 or m1z != 0.0)
	boost = clampf(boost + (-_pf("boost_drain") if boosting else _pf("boost_regen")) * dt, 0.0, _pf("boost_max"))
	var spd: float = _pf("boat_speed") * (_pf("boost_mult") if boosting else 1.0) * (_pf("fog_slow") if in_fog else 1.0)
	var ml: float = maxf(1.0, sqrt(m1x * m1x + m1z * m1z))
	var kk: float = minf(1.0, _pf("boat_accel") * dt)
	bvx += (m1x / ml * spd - bvx) * kk; bvz += (m1z / ml * spd - bvz) * kk
	var px: float = 0.0
	var pz: float = 0.0
	for w in waves:
		var wv2: Obj = w
		if Vector2(bx - wv2.x, bz - wv2.z).length() < wv2.r:
			in_wave = true
			var s: float = _pz("wave_push", level) * (1.0 - wv2.calm)
			px += wv2.dx * s; pz += wv2.dz * s
	boat_body.velocity = Vector3(bvx + px, 0.0, bvz + pz)
	boat_body.move_and_slide()
	bx = clampf(boat_body.position.x, -WX + 1.2, WX - 1.2); bz = clampf(boat_body.position.z, -WZ + 1.2, WZ - 1.2)
	var obs: Array = blk.duplicate()
	obs.append(Vector3(LX, LZ, _pf("headland_radius") + 0.4))
	for o in obs:
		var ov: Vector3 = o
		var odx: float = bx - ov.x
		var odz: float = bz - ov.y
		var od: float = maxf(0.001, sqrt(odx * odx + odz * odz))
		var lim: float = ov.z + BR
		if od < lim + 0.12:
			var nx: float = odx / od
			var nz: float = odz / od
			if od < lim:
				bx = ov.x + nx * lim; bz = ov.y + nz * lim
			_bump(nx, nz)
	boat_body.position = Vector3(bx, 0.0, bz)
	if phase != "play":
		return
	if sqrt(bvx * bvx + bvz * bvz) > 0.4:
		byaw += _ang_diff(atan2(bvz, bvx), byaw) * minf(1.0, dt * 7.0)
	# pickups
	for c in crates:
		var it: Obj = c
		if it.got:
			continue
		it.hidden = _fog_at(it.x, it.z, 0.3)
		if not it.hidden and Vector2(bx - it.x, bz - it.z).length() < _pf("pick_radius"):
			it.got = true; got += 1
			_award(int(_pf("pengu_points")) if it.pengu else int(_pf("crate_points")), it.x, it.z, Color(1.0, 1.0, 1.0) if it.pengu else Color(1.0, 0.82, 0.48))
			_sfx("crate")
			_burst(it.x, it.z, Color(0.87, 0.96, 1.0) if it.pengu else Color(1.0, 0.82, 0.48), 2.2)
			if it.pengu:
				_voice("guide_coop_join")
				_play_act(it.ent)
			_refresh_gate()
	for c in coins:
		var cn: Obj = c
		if cn.got:
			continue
		cn.hidden = _fog_at(cn.x, cn.z, 0.3)
		if not cn.hidden and Vector2(bx - cn.x, bz - cn.z).length() < _pf("pick_radius"):
			cn.got = true
			_award(int(_pf("coin_points")), cn.x, cn.z, Color(1.0, 0.89, 0.48))
			_sfx("coin")
			_burst(cn.x, cn.z, Color(1.0, 0.89, 0.48), 1.4)
	if gate_open and Vector2(bx - DX, bz - DZ).length() < _pf("dock_radius"):
		_end_level()
		return
	if tleft <= 0.0:
		tleft = 0.0
		_lose_game("The storm won this round - try again!")
# ------------------------------------------------------------------ visuals
func _upd_beam() -> void:
	var half: float = _beam_half()
	var rng_len: float = _beam_range()
	var n: int = int(_pf("beam_rays"))
	var pulse: float = 1.0 if pulse_t > 0.0 else 0.0
	var pts: Array = []
	for i in range(n + 1):
		var a: float = aim - half + 2.0 * half * float(i) / float(n)
		var ln: float = rng_len
		var dx: float = cos(a)
		var dz: float = sin(a)
		for b in blk:
			var v: Vector3 = b
			var ox: float = v.x - LX
			var oz: float = v.y - LZ
			var pr: float = ox * dx + oz * dz
			if pr <= 0.0:
				continue
			var d2: float = ox * ox + oz * oz - pr * pr
			if d2 >= v.z * v.z:
				continue
			var tt: float = pr - sqrt(v.z * v.z - d2)
			if tt > 0.0 and tt < ln:
				ln = tt
		pts.append(Vector3(LX + dx * ln, 0.5, LZ + dz * ln))
	beam_im.clear_surfaces()
	beam_im.surface_begin(Mesh.PRIMITIVE_TRIANGLES, beam_mat)
	var f: float = 0.8 + 0.2 * pulse
	var apex: Vector3 = Vector3(LX, 0.5, LZ)
	for i in range(n):
		beam_im.surface_set_color(Color(1.0, 0.86, 0.46, 0.5))
		beam_im.surface_add_vertex(apex)
		beam_im.surface_set_color(Color(f, f * 0.78, f * 0.25, 0.2 + 0.12 * pulse))
		beam_im.surface_add_vertex(pts[i])
		beam_im.surface_set_color(Color(f, f * 0.78, f * 0.25, 0.2 + 0.12 * pulse))
		beam_im.surface_add_vertex(pts[i + 1])
	beam_im.surface_end()
	lamp_head.rotation.y = -aim; lamp_glow_mat.albedo_color = Color(1.0, 0.82, 0.48, 0.6 + 0.4 * pulse); lamp_light.light_energy = 2.0 + 3.0 * pulse
func _visuals(dt: float) -> void:
	var tt: float = clock
	var dk: float = _pz("storm_dark", level)
	flash = maxf(0.0, flash - dt)
	sky_mat.sky_horizon_color = _col(String(TH.get("sky", "#5d6f86"))).lerp(_col("#262f40"), dk)
	sky_mat.sky_top_color = _col("#3b4a62").lerp(_col("#1a2130"), dk)
	env.ambient_light_energy = 0.55 - 0.2 * dk + flash * 1.2; key_light.light_energy = 1.1 - 0.4 * dk + flash * 1.5
	# boat
	var wob: float = 0.12 if in_wave else 0.04
	boat_ent.node.position = Vector3(bx, 0.15 + sin(tt * 2.4) * 0.08, bz); boat_ent.node.rotation = Vector3(sin(tt * 2.1) * wob, -byaw, sin(tt * 1.7) * wob)
	# set pieces
	fisher_ent.node.position.y = 0.4 + (absf(sin(tt * 6.0)) * 0.4 if (phase == "levelclear" or phase == "win") else 0.0)
	flag_ent.node.rotation.y = sin(tt * 2.0) * 0.1
	dock_ring_mat.albedo_color = Color(0.96, 0.77, 0.33, (0.55 + 0.35 * sin(tt * 5.0)) if gate_open else 0.15)
	_upd_beam()
	for f in fogs:
		var fg: Obj = f
		fg.node.visible = fg.hp > 0.0
		for i in range(fg.sps.size()):
			var s: MeshInstance3D = fg.sps[i]
			var bs: Vector3 = fg.base[i]
			s.position.x = bs.x + sin(tt * 0.4 + float(i)) * 0.8; s.position.z = bs.z + cos(tt * 0.35 + float(i)) * 0.8
			var al: float = (0.15 + 0.7 * fg.hp) * ((0.7 + 0.3 * sin(tt * 12.0 + float(i))) if fg.burn > 0.0 else 1.0)
			var col: Color = Color(1.0, 0.91, 0.74, al) if fg.burn > 0.0 else Color(0.84, 0.87, 0.91, al)
			(fg.mats[i] as StandardMaterial3D).albedo_color = col
			var sc2: float = bs.y * (0.5 + 0.5 * fg.hp)
			s.scale = Vector3(sc2, sc2 * 0.45, sc2)
	for w in waves:
		var wv: Obj = w
		wv.mat_a.albedo_color = Color(0.04, 0.18, 0.23, 0.42 * (1.0 - wv.calm) + 0.05)
		wv.mat_b.albedo_color = Color(1.0, 0.91, 0.65, 0.5) if wv.done else Color(0.95, 0.98, 0.98, 0.85 * (1.0 - wv.calm))
		wv.mat_c.albedo_color = Color(1.0, 0.82, 0.48, 0.85 * (1.0 - wv.calm)); wv.foam.rotation.y += dt * (1.2 - 0.9 * wv.calm); wv.arrow.position.y = 0.5 + 0.12 * sin(tt * 4.0)
	for b in beacons:
		var bc: Obj = b
		var ga: float = (0.7 + 0.2 * sin(tt * 4.0 + bc.x)) if bc.lit else bc.prog * 0.9
		bc.mat_a.albedo_color = Color(1.0, 0.75, 0.3, ga); bc.glow.scale = Vector3.ONE * (5.5 if bc.lit else 2.0 + bc.prog * 3.0); bc.light.light_energy = 2.5 if bc.lit else bc.prog * 1.5
		bc.ent.node.rotation.z = sin(tt * 1.6 + bc.x) * 0.06; bc.ent.node.position.y = 0.15 + sin(tt * 2.0 + bc.z) * 0.08
	for c in crates:
		var it: Obj = c
		it.node.visible = (not it.got) and (not it.hidden)
		if it.pengu:
			it.node.position.y = sin(tt * 1.8 + it.ph) * 0.08
		else:
			it.node.position.y = 0.1 + sin(tt * 2.2 + it.ph) * 0.12; it.node.rotation.y = tt * 0.5 + it.ph
	for c in coins:
		var cn: Obj = c
		cn.ent.node.visible = (not cn.got) and (not cn.hidden); cn.ent.node.rotation.y = tt * 2.4 + cn.ph; cn.ent.node.position.y = 0.9 + sin(tt * 2.0 + cn.ph) * 0.15
	shake = maxf(0.0, shake - dt); cam.position = Vector3((rng.randf() - 0.5) * 0.5 if shake > 0.0 else 0.0, 36.0, 27.0)
	_upd_fx(dt)
func _update_hud(dt: float) -> void:
	var raw_vs: Vector2 = get_viewport().get_visible_rect().size
	var vs: Vector2 = Vector2(maxf(raw_vs.x, 1280.0), maxf(raw_vs.y, 720.0))
	hud_hint.size = Vector2(vs.x - 180.0 - 196.0, 44.0); hud_sub.position = Vector2(180.0, vs.y - 8.0 - 40.0)
	_layout_hud()
	hud_t -= dt
	if hud_t > 0.0:
		return
	hud_t = 0.1
	var lv: int = level
	var names: Array = P.get("level_names", ["", "", ""])
	var quota: int = int(_pz("crate_quota", lv))
	hud_tl.text = "STORM HARBOR\nLevel " + str(lv + 1) + ": " + String(names[lv]) + "\nCrates " + str(got) + " / " + str(quota) + "\nBeacons " + str(lit_count) + " / " + str(beacons.size()) + "\nTime " + str(ceili(tleft))
	hud_score.text = "SCORE " + str(score) + "\nCombo x" + str(_combo_mult()) + (" (" + str(combo) + ")" if combo > 0 else "") + "\nHull " + str(hull) + " / " + str(int(_pf("hull_max"))) + "\nBoost " + str(int(round(boost))) + "%"
	hud_sub.text = "P1 WASD sail, Space boost  |  P2 Arrows turn/focus beam (range " + str(int(round(_beam_range()))) + "), Enter pulse " + ("READY" if pulse_cd <= 0.0 else "%.1fs" % pulse_cd) + "\nAI buddy: " + ("ON (plays " + ai_role + ")" if ai_on else "off") + " [Tab]  |  R reset"
	var h: String = hint_text
	if hint_t <= 0.0 or h == "":
		if hull <= 2:
			h = "Careful! Rocks hurt the hull - steer around them."
		elif gate_open:
			h = "Everything is ready! Sail to the golden flagpole dock!"
		elif in_fog:
			h = "Lost in fog! P2: sweep the beam over the fog bank to burn it off."
		else:
			h = String(TIPS[int(floor(clock / 7.0)) % TIPS.size()])
	var banner: String = ""
	if phase == "win":
		h = "The whole harbor is lit and safe - great teamwork!"
		banner = "HARBOR SAVED!\nScore " + str(score) + "\nPress R, Enter or Space to play again"
	elif phase == "lose":
		h = lose_why if lose_why != "" else "Try again!"; banner = "STORM WON\nScore " + str(score) + "\nPress R, Enter or Space to try again"
	elif phase == "levelclear":
		h = "Level clear! The next storm is getting bigger..."; banner = "LEVEL CLEAR\nScore " + str(score)
	hud_end.text = banner; hud_end.visible = banner != ""; hud_hint.text = h
func get_state() -> Dictionary:
	return {"phase": phase, "t": t, "score": score, "level": level + 1, "combo": combo, "hull": hull, "crates": got,
		"beacons_lit": lit_count, "gate_open": gate_open, "time_left": tleft, "p1": Vector2(bx, bz), "aim": aim,
		"focus": focus, "ai": ai_on, "ai_role": ai_role}
func _exit_tree() -> void:
	if is_instance_valid(sfx) and sfx.has_method("_exit_tree"):
		sfx.call("_exit_tree")
	sfx = null; sfx_script = null
	if bark_player != null:
		bark_player.stop()
		bark_player.stream = null
	bark_player = null
	_gltf_cache.clear()
	_gltf_docs.clear()
	_gltf_states.clear()
	beam_im = null; beam_mat = null; dock_ring_mat = null
	lamp_glow_mat = null; tex_glow = null; sky_mat = null
	env = null; rng = null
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
  const json = JSON.stringify(payload(r)).replace(/</g, '\\u003c');
  const js = WEB_JS.split('__RECIPE_JSON__').join(json);
  return { html, js };
}

export function buildGodot(recipe) {
  const r = norm(recipe);
  const lit = JSON.stringify(JSON.stringify(payload(r)));
  const mainGd = GD_MAIN.split('__RECIPE_LITERAL__').join(lit);
  return { mainGd };
}
