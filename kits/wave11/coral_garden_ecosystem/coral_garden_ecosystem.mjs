// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
// MIT License - Wishsmith
// Living Reef Caretakers (coral_garden_ecosystem): STEM marine symbiosis co-op.
// P1 is the reef diver (swims, tends bleached coral until it blooms, escorts friends).
// P2 is the reef crab helper (turns drifting currents, plants coral fragments).
// Reef friends (clownfish, seahorses, turtles, dolphins, baby whales) drift with the currents and
// are safe once they shelter in a blooming coral sanctuary. Exports: buildPassport, buildWeb, buildGodot.
// Zero imports. The web game and the Godot game both read the same recipe params.
const DEFAULT_PARAMS = /*P_BEGIN*/{
  "arena_hw": 22, "arena_hd": 12, "diver_speed": 7.2, "diver_accel": 7, "diver_radius": 0.7,
  "diver_current_k": 0.3, "crab_speed": 6.2, "current_strength": 3.4, "current_grace": 5, "current_ramp": 4,
  "tend_radius": 3.4, "tend_rate": 0.11, "symb_bonus": 0.3, "spread_radius": 7, "spread_rate": 0.015,
  "sanct_radius": 4.8, "sanct_cap": 2, "seek_radius": 8, "seek_pull": 0.9, "call_radius": 8,
  "call_pull": 0.85, "wander": 0.5, "friend_drag": 2.2, "wall_push": 1.2, "gate_reach": 3.6,
  "act_cd": 0.45, "frag_start": 1, "frag_max": 5, "frag_per_bloom": 1, "plant_gap": 3.2,
  "plant_bloom": 0.35, "coral_cap": 14, "chest_radius": 2.4, "chest_points": 400, "chest_frags": 2,
  "chest_stay": 3, "bloom_points": 300, "shelter_points": 250, "combo_window": 8, "combo_max": 5,
  "time_bonus": 5, "coral_bonus": 50, "clear_pause": 3.6, "intro_auto": 2.5,
  "kinds": {
    "clownfish": {"size":1.3,"speed":2.6,"sus":1,"y":1.2,"pts":250},
    "seahorse": {"size":1.7,"speed":2,"sus":1.15,"y":1.5,"pts":300},
    "turtle": {"size":1.9,"speed":1.9,"sus":0.65,"y":0.9,"pts":300},
    "dolphin": {"size":3,"speed":3.2,"sus":0.45,"y":1.9,"pts":400},
    "whale": {"size":3.6,"speed":2.3,"sus":0.4,"y":1.9,"pts":500}
  },
  "levels": [
    {"name":"Sunny Shallows","time":150,"quota":5,"corals":[[-13,-6,0.7],[-4,5,0],[3,-5,0],[12,6,0],[16,-4,0]],"gates":[[-16,4,7,3.5,2],[10,-8,5.5,4,3]],"friends":[["clownfish",-10,3],["clownfish",-1,0],["seahorse",9,-6],["clownfish",14,3],["turtle",-9,-8],["seahorse",0,8],["turtle",4,3]],"chest":[-18,-9,25]},
    {"name":"Kelp Channel","time":160,"quota":7,"corals":[[-16,-7,0.5],[-8,5,0],[-1,-3,0],[6,8,0],[13,-6,0],[18,5,0]],"gates":[[-14,4,7,3.5,2],[3,-9,6,4,3],[16,0,5,6,0]],"friends":[["clownfish",-12,2],["seahorse",-3,5],["clownfish",2,-8],["turtle",8,-2],["seahorse",12,-7],["clownfish",15,2],["turtle",-8,-6],["clownfish",5,7],["dolphin",-17,-2],["clownfish",-16,-9]],"chest":[20,10,28]},
    {"name":"Open Blue","time":170,"quota":9,"corals":[[-18,-8,0.5],[-10,7,0],[-3,-5,0],[4,6,0],[10,-9,0],[17,7,0],[19,-3,0]],"gates":[[-15,-3,7,4,2],[2,-9,5,4,3],[8,5,5,3.5,0],[18,-5,5,4,1]],"friends":[["clownfish",-12,-6],["seahorse",-8,3],["turtle",-4,-9],["dolphin",0,2],["whale",6,-2],["clownfish",10,3],["seahorse",13,-6],["turtle",16,5],["dolphin",-14,8],["clownfish",3,-7],["whale",-6,-3],["seahorse",19,9]],"chest":[0,10,35]}
  ],
  "hints": [
    "Healthy coral hosts more fish: tend the pale coral until its color returns!",
    "Bleached coral turns white when the water is too warm. Gentle care brings it back to bloom.",
    "Fish and coral help each other. That teamwork is called symbiosis!",
    "Currents carry food, but they can sweep small friends away. Crab, turn the current!",
    "Clownfish and coral are partners: sheltered friends make nearby coral heal faster.",
    "A blooming coral is a sanctuary. Guide friends inside its glowing ring!"
  ]
}/*P_END*/;
const DEFAULT_THEME = { sky: '#22c3c9', ground: '#ecd49a', accent: '#ff7a93' };
const DEFAULT_ASSETS = ['animal_clownfish', 'animal_seahorse', 'animal_crab_reef', 'animal_dolphin', 'animal_whale_baby', 'human_diver_reef', 'animal_turtle', 'anim_party_treasure_chest'];
function isObj(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
function cleanColor(c, d) { return (typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c)) ? c : d; }
function norm(recipe) {
  const r = isObj(recipe) ? recipe : {};
  const th = isObj(r.theme) ? r.theme : {};
  return {
    id: String(r.id || 'coral_garden_ecosystem').replace(/[^A-Za-z0-9_-]/g, ''),
    title: String(r.title || 'Living Reef Caretakers'),
    genre: String(r.genre || 'coral_garden_ecosystem').replace(/[^A-Za-z0-9_-]/g, ''),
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
html, body { margin: 0; padding: 0; background: #0a4a55; overflow: hidden; font-family: Verdana, Geneva, sans-serif; }
#stage { position: relative; width: 1280px; height: 720px; margin: 0 auto; overflow: hidden; }
#game-canvas { display: block; width: 1280px; height: 720px; }
[data-hud="true"] { position: absolute; box-sizing: border-box; background: rgba(7, 62, 72, 0.72); border: 2px solid __ACCENT__; border-radius: 12px; color: #f0fdfa; padding: 7px 10px; font-size: 13px; line-height: 1.35; pointer-events: none; text-shadow: 0 1px 2px #000; }
#hud-tl { left: 10px; top: 10px; width: 164px; }
#score-box { right: 10px; top: 10px; width: 180px; }
#hint-box { left: 180px; right: 196px; top: 8px; text-align: center; font-size: 15px; min-height: 40px; }
#sub-box { left: 180px; right: 240px; bottom: 8px; text-align: center; font-size: 12px; }
.bar { display: inline-block; vertical-align: middle; width: 70px; height: 8px; background: #06323a; border-radius: 5px; overflow: hidden; margin: 0 4px; }
.bar i { display: block; height: 100%; background: __ACCENT__; }
#pops { position: absolute; left: 0; top: 0; width: 1280px; height: 720px; pointer-events: none; overflow: hidden; }
.pop { position: absolute; transform: translate(-50%, -50%); font-weight: bold; font-size: 20px; text-shadow: 0 2px 4px #000; white-space: nowrap; }
#end-box { display: none; position: absolute; left: 380px; top: 200px; width: 520px; text-align: center; background: rgba(6, 50, 60, 0.92); border: 3px solid __ACCENT__; border-radius: 18px; color: #f0fdfa; padding: 18px; pointer-events: none; }
#end-box h2 { margin: 0 0 8px; font-size: 32px; color: __ACCENT__; }
#end-box p { margin: 6px 0; font-size: 16px; }
</style>
</head>
<body>
<div id="stage">
<canvas id="game-canvas" width="1280" height="720"></canvas>
<div id="pops"></div>
<div id="hud-tl" data-hud="true">LIVING REEF CARETAKERS</div>
<div id="hint-box" data-hud="true">Healthy coral hosts more fish!</div>
<div id="score-box" data-hud="true">SCORE 0</div>
<div id="sub-box" data-hud="true">P1 diver: W A S D swim, hold Space to tend coral | P2 crab: Arrows move, Enter turns a current or plants coral | Tab AI buddy | R reset</div>
<div id="end-box"></div>
</div>
<script type="module" src="./game.js"></script>
</body>
</html>
`;
const WEB_JS = String.raw`// MIT License - Wishsmith
// Living Reef Caretakers: 2P STEM reef co-op (P1 diver tends coral, P2 crab steers currents).
import * as THREE from './toybox_juice/vendor/three.module.js';
import { GLTFLoader } from './toybox_juice/vendor/GLTFLoader.js';
import * as SkeletonUtils from './toybox_juice/vendor/SkeletonUtils.js';
const RECIPE = __RECIPE_JSON__;
const P = RECIPE.params;
const TH = RECIPE.theme;
const HW = P.arena_hw, HD = P.arena_hd;
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
const keys = {};
const seen = { p1: false, p2: false };
const lastHuman = { p1: -99, p2: -99 };
const S = { phase: 'intro', t: 0, introT: 0, lvl: 0, score: 0, combo: 0, comboT: 0, best: 0, ai: true, hint: '', hintT: 0, hintIdx: 0,
  shake: 0, endT: 0, frags: 0, aiRole: 'BOTH', act2Prev: false, cdCrab: 0, lastScoreLvl: 0, moved: 0 };
const diver = { x: -18, z: 0, vx: 0, vz: 0, face: 0, tending: false, target: null, bob: 0 };
const crab = { x: -16, z: 3, vx: 0, vz: 0, face: 0, near: null };
let L = null;
function PK(code) { return ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space'].indexOf(code) >= 0 ? 'p1' : (['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'Enter'].indexOf(code) >= 0 ? 'p2' : ''); }
function setKey(code, down, human) {
  keys[code] = !!down;
  const who = PK(code);
  if (down && who) {
    seen[who] = true; lastHuman[who] = S.t;
    if (human !== false) audio();
    if (S.phase === 'intro') startPlay();
  }
}
function snapshot() {
  try {
    return { phase: S.phase, t: Math.round(S.t * 100) / 100, score: S.score, level: S.lvl, stage: S.lvl + 1,
      sheltered: L ? L.sheltered : 0, quota: L ? L.quota : 0, swept: L ? L.swept : 0, slack: L ? L.slack : 0,
      time_left: L ? Math.round(L.timeLeft * 10) / 10 : 0, combo: S.combo, fragments: S.frags,
      corals_blooming: L ? L.corals.filter((c) => c.bloom >= 1).length : 0, corals: L ? L.corals.length : 0,
      p1: { x: Math.round(diver.x * 100) / 100, z: Math.round(diver.z * 100) / 100, tending: diver.tending },
      p2: { x: Math.round(crab.x * 100) / 100, z: Math.round(crab.z * 100) / 100 },
      p1_pos: [diver.x, diver.z], p2_pos: [crab.x, crab.z], ai: S.ai, ai_role: S.ai ? S.aiRole : 'off', humans_seen: [seen.p1, seen.p2] };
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
    const t0 = a.currentTime + (delay || 0);
    const o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t0);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    g.gain.setValueAtTime(vol || 0.1, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(a.destination); o.start(t0); o.stop(t0 + dur + 0.03);
  } catch (e) { /* audio is optional */ }
}
function sfx(k) {
  if (k === 'tend') { tone(700 + Math.random() * 300, 0.1, 'sine', 0.05); }
  else if (k === 'bloom') { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.11, null, i * 0.07)); }
  else if (k === 'shelter') { tone(880, 0.14, 'sine', 0.1); tone(1320, 0.2, 'sine', 0.09, null, 0.08); }
  else if (k === 'turn') { tone(300, 0.16, 'square', 0.07, 520); }
  else if (k === 'plant') { tone(440, 0.12, 'triangle', 0.1, 660); tone(660, 0.16, 'triangle', 0.08, null, 0.08); }
  else if (k === 'chest') { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'triangle', 0.1, null, i * 0.06)); }
  else if (k === 'swept') { tone(260, 0.4, 'sawtooth', 0.08, 90); }
  else if (k === 'clear') { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.3, 'square', 0.07, null, i * 0.09)); }
  else if (k === 'win') { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.36, 'triangle', 0.12, null, i * 0.11)); }
  else if (k === 'lose') { tone(300, 0.7, 'sawtooth', 0.1, 70); }
}
const voiceAt = {};
function voice(id) {
  const now = performance.now();
  if (voiceAt[id] && now - voiceAt[id] < 4000) return;
  voiceAt[id] = now;
  try { const a = new Audio('./voices/opus/' + id + '.ogg'); a.volume = 0.8; a.play().catch(() => {}); } catch (e) { /* optional */ }
}
// ---------- scene ----------
const canvas = $('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.setSize(1280, 720, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color(TH.sky);
scene.fog = new THREE.FogExp2(new THREE.Color(TH.sky), 0.013);
const camera = new THREE.PerspectiveCamera(45, 1280 / 720, 0.5, 220);
const CAM0 = new THREE.Vector3(0, 27, 19);
camera.position.copy(CAM0);
camera.lookAt(0, 0, 1);
scene.add(new THREE.HemisphereLight(0xb8fbff, 0x2a8c96, 0.55));
const key = new THREE.DirectionalLight(0xfff1d0, 1.45);
key.position.set(10, 26, 12); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -30, right: 30, top: 22, bottom: -22, near: 1, far: 70 });
scene.add(key); scene.add(key.target);
const rim = new THREE.DirectionalLight(0xffb48a, 1.2);
rim.position.set(-14, 9, -16); scene.add(rim);
let seed = 24681357;
function rnd() { seed = (seed * 48271) % 2147483647; return seed / 2147483647; }
function mat(color, o) { return new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.75, metalness: 0.04 }, o || {})); }
function mesh(geo, m, x, y, z) { const o = new THREE.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); return o; }
function glowTex(star) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,0.45)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  if (star) { g.fillStyle = 'rgba(255,255,255,0.9)'; for (let i = 0; i < 8; i++) { g.save(); g.translate(64, 64); g.rotate(i * Math.PI / 4); g.beginPath(); g.moveTo(0, -3); g.lineTo(i % 2 ? 40 : 62, 0); g.lineTo(0, 3); g.closePath(); g.fill(); g.restore(); } }
  return new THREE.CanvasTexture(c);
}
const TEX_GLOW = glowTex(false), TEX_STAR = glowTex(true);
const BLEACH = new THREE.Color(0xe6efee);
const TINTS = [0xff7a93, 0xff9f68, 0xf472b6, 0xffb86b, 0xc77dff].map((c) => new THREE.Color(c));
// sand floor, ripples, rocks, kelp (static decor)
const water = mesh(new THREE.PlaneGeometry(120, 80), new THREE.MeshBasicMaterial({ color: 0x0ea5c9, transparent: true, opacity: 0.12, depthWrite: false, fog: false }), 0, 5, 0); water.rotation.x = -Math.PI / 2; scene.add(water);
const caus = []; for (let i = 0; i < 9; i++) { const q = mesh(new THREE.CircleGeometry(3 + rnd() * 3, 20), new THREE.MeshBasicMaterial({ color: 0xbffcff, transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), (rnd() - 0.5) * 50, 0.03, (rnd() - 0.5) * 30); q.rotation.x = -Math.PI / 2; q.userData.ph = rnd() * 6; scene.add(q); caus.push(q); }
const floor = mesh(new THREE.BoxGeometry(64, 1, 42), mat(TH.ground, { roughness: 0.96 }), 0, -0.5, 0);
floor.receiveShadow = true; scene.add(floor);
for (let i = 0; i < 40; i++) { const m = mesh(new THREE.SphereGeometry(1, 10, 6), mat(i % 3 ? TH.ground : '#ead08e', { roughness: 1 }), (rnd() - 0.5) * 60, -0.1, (rnd() - 0.5) * 38); m.scale.set(1.5 + rnd() * 3, 0.14 + rnd() * 0.2, 1 + rnd() * 1.8); m.receiveShadow = true; scene.add(m); }
const kelp = [];
for (let i = 0; i < 44; i++) {
  const side = i % 2 ? 1 : -1, onZ = i % 4 < 2;
  const g = new THREE.Group(), h = 2 + rnd() * 3;
  g.add(mesh(new THREE.CylinderGeometry(0.05, 0.18, h, 5), mat(i % 3 ? 0x16a34a : 0x65a30d), 0, h / 2, 0));
  g.add(mesh(new THREE.SphereGeometry(0.28, 6, 5), mat(0x34d399), 0, h, 0));
  g.position.set(onZ ? (rnd() - 0.5) * 56 : side * (HW + 2 + rnd() * 5), 0, onZ ? side * (HD + 2.5 + rnd() * 4) : (rnd() - 0.5) * 36);
  g.userData.ph = rnd() * 6; scene.add(g); kelp.push(g);
}
for (let i = 0; i < 16; i++) {
  const m = mesh(new THREE.DodecahedronGeometry(1.2 + rnd() * 1.6, 0), mat(i % 2 ? 0x5b7f86 : 0x7aa0a6, { roughness: 1 }), (rnd() < 0.5 ? -1 : 1) * (HW + 3 + rnd() * 7), 0.4, (rnd() - 0.5) * 36);
  m.castShadow = true; m.receiveShadow = true; scene.add(m);
}
const NB = 160, bubPos = new Float32Array(NB * 3), bubVel = new Float32Array(NB);
for (let i = 0; i < NB; i++) { bubPos[i * 3] = (rnd() - 0.5) * 50; bubPos[i * 3 + 1] = rnd() * 14; bubPos[i * 3 + 2] = (rnd() - 0.5) * 30; bubVel[i] = 0.5 + rnd() * 1.2; }
const bubGeo = new THREE.BufferGeometry(); bubGeo.setAttribute('position', new THREE.BufferAttribute(bubPos, 3));
const bubbles = new THREE.Points(bubGeo, new THREE.PointsMaterial({ size: 0.35, map: TEX_GLOW, transparent: true, opacity: 0.6, depthWrite: false, color: 0xe0ffff }));
bubbles.frustumCulled = false; scene.add(bubbles);
// ---------- models ----------
const ASSETS = {
  diver: { id: 'human_diver_reef', size: 2.6, loop: ['swim', 'idle'] },
  crab: { id: 'animal_crab_reef', size: 1.5, rx: -Math.PI / 2, loop: ['scuttle', 'idle'], ground: true },
  clownfish: { id: 'animal_clownfish', size: 1.3, loop: ['swim', 'idle'] },
  seahorse: { id: 'animal_seahorse', size: 1.7, rz: Math.PI / 2, loop: ['bob', 'idle'] },
  turtle: { id: 'animal_turtle', size: 1.9, loop: ['walk', 'idle'] },
  dolphin: { id: 'animal_dolphin', size: 3.0, rz: -Math.PI / 2, loop: ['swim', 'idle'] },
  whale: { id: 'animal_whale_baby', size: 3.6, loop: ['swim', 'idle'] },
  chest: { id: 'anim_party_treasure_chest', size: 1.9, loop: ['idle'], ground: true }
};
const users = {}; Object.keys(ASSETS).forEach((k) => { users[k] = []; });
const tpl = {}, mixers = [];
function sph(r, c, sx, sy, sz, x, y, z) { const m = mesh(new THREE.SphereGeometry(r, 12, 8), mat(c), x, y, z); m.scale.set(sx || 1, sy || 1, sz || 1); return m; }
function fallback(kind) {
  const g = new THREE.Group(), add = (m) => { g.add(m); return m; };
  if (kind === 'diver') {
    add(mesh(new THREE.CapsuleGeometry(0.28, 0.9, 4, 8), mat(0x0ea5e9))).rotation.z = Math.PI / 2; add(sph(0.3, 0xfde68a, 1, 1, 1, 0.85, 0, 0)); add(sph(0.2, 0x67e8f9, 1, 1, 0.7, 0.98, 0.05, 0.2)); add(mesh(new THREE.BoxGeometry(0.5, 0.08, 0.3), mat(0xff7a93), -0.95, -0.1, 0));
  } else if (kind === 'crab') {
    add(sph(0.5, 0xef4444, 1.3, 0.6, 1, 0, 0.3, 0)); [-1, 1].forEach((s) => { add(sph(0.2, 0xf87171, 1, 1, 1, 0.65, 0.4, s * 0.5)); add(mesh(new THREE.BoxGeometry(0.6, 0.06, 0.06), mat(0xdc2626), 0, 0.2, s * 0.7)); });
  } else if (kind === 'clownfish') {
    add(sph(0.5, 0xfb923c, 1.3, 0.85, 0.7)); add(mesh(new THREE.ConeGeometry(0.3, 0.5, 6), mat(0xfb923c), -0.75, 0, 0)).rotation.z = Math.PI / 2; add(mesh(new THREE.BoxGeometry(0.08, 0.9, 0.5), mat(0xffffff), 0.1, 0, 0));
  } else if (kind === 'seahorse') {
    add(mesh(new THREE.CapsuleGeometry(0.2, 0.9, 4, 8), mat(0xfde047), 0, 0, 0)).rotation.z = Math.PI / 2; add(sph(0.26, 0xfde047, 1, 1, 1, 0.6, 0.15, 0)); add(sph(0.18, 0xfb923c, 1, 1, 1, -0.6, -0.2, 0));
  } else if (kind === 'turtle') {
    add(sph(0.7, 0x4ade80, 1.2, 0.5, 1)); add(sph(0.25, 0x86efac, 1, 1, 1, 0.9, 0, 0)); [-1, 1].forEach((s) => { add(sph(0.22, 0x86efac, 1.4, 0.4, 0.8, 0.3, -0.1, s * 0.85)); });
  } else if (kind === 'dolphin') {
    add(sph(1, 0x7dd3fc, 1.7, 0.6, 0.6)); add(mesh(new THREE.ConeGeometry(0.2, 0.9, 6), mat(0x7dd3fc), 1.9, 0, 0)).rotation.z = -Math.PI / 2; add(mesh(new THREE.ConeGeometry(0.3, 0.6, 4), mat(0x38bdf8), 0, 0.7, 0)); add(mesh(new THREE.BoxGeometry(0.15, 0.2, 1.1), mat(0x38bdf8), -1.9, 0, 0));
  } else if (kind === 'whale') {
    add(sph(1, 0x93c5fd, 1.4, 0.9, 0.9)); add(sph(0.18, 0x111827, 1, 1, 1, 1.0, 0.25, 0.7)); add(mesh(new THREE.BoxGeometry(0.2, 0.2, 1.8), mat(0x60a5fa), -1.9, 0.2, 0));
  } else if (kind === 'chest') {
    add(mesh(new THREE.BoxGeometry(1.3, 0.7, 0.9), mat(0xb45309), 0, 0.35, 0)); add(mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.3, 10, 1, false, 0, Math.PI), mat(0x92400e), 0, 0.7, 0)).rotation.z = Math.PI / 2; add(mesh(new THREE.BoxGeometry(0.2, 0.3, 0.95), mat(0xfcd34d), 0.45, 0.75, 0));
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
const FB_NAT = { diver: 2.4, crab: 1.5, clownfish: 1.7, seahorse: 1.6, turtle: 2.2, dolphin: 4.2, whale: 4.0, chest: 1.8 };
function newEnt(kind, size) {
  const holder = new THREE.Group(), fb = fallback(kind);
  const sc = size || ASSETS[kind].size;
  fb.scale.setScalar(sc / FB_NAT[kind]);
  holder.add(fb); scene.add(holder);
  const e = { kind, holder, fb, wrap: fb, size: sc, mixer: null, acts: {}, dressed: false };
  users[kind].push(e); dress(e); return e;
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
    inner.position.sub(c);
    const wrap = new THREE.Group(); wrap.add(inner); wrap.scale.setScalar(k);
    if (A.ground) wrap.position.y = sz.y * k / 2;
    e.holder.remove(e.fb); e.holder.add(wrap); e.wrap = wrap;
    if (g.animations && g.animations.length) {
      e.mixer = new THREE.AnimationMixer(clone); e.mixer.keep = (e.kind === 'diver' || e.kind === 'crab'); mixers.push(e.mixer);
      const idle = pickClip(g.animations, A.loop), act = pickClip(g.animations, ['activate']);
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
// ---------- vfx ----------
const FX = [];
for (let i = 0; i < 48; i++) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX_STAR, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  sp.visible = false; scene.add(sp); FX.push({ o: sp, t: 9, life: 1, vx: 0, vy: 0, vz: 0, sc: 1 });
}
let fxHead = 0;
function burst(x, y, z, color, n, sc) {
  const c = new THREE.Color(color);
  for (let i = 0; i < n; i++) {
    const p = FX[fxHead = (fxHead + 1) % FX.length], a = rnd() * 6.283, s = 1.5 + rnd() * 3;
    p.t = 0; p.life = 0.7 + rnd() * 0.4; p.sc = (sc || 1) * (0.6 + rnd() * 0.8); p.vx = Math.cos(a) * s; p.vz = Math.sin(a) * s; p.vy = 1 + rnd() * 3;
    p.o.material.color.copy(c); p.o.position.set(x, y, z); p.o.visible = true;
  }
}
function updFx(dt) {
  FX.forEach((p) => {
    if (!p.o.visible) return; p.t += dt;
    if (p.t >= p.life) { p.o.visible = false; return; }
    const u = p.t / p.life;
    p.o.position.x += p.vx * dt; p.o.position.y += p.vy * dt; p.o.position.z += p.vz * dt; p.vy -= 3 * dt;
    p.o.scale.setScalar(p.sc * (1 - u * 0.6)); p.o.material.opacity = 1 - u * u;
  });
}
const popEls = [];
function pop(txt, x, y, z, color) {
  const v = new THREE.Vector3(x, y, z).project(camera), el = document.createElement('div');
  el.className = 'pop'; el.textContent = txt; el.style.color = color || '#fff';
  el.style.left = ((v.x + 1) * 640) + 'px'; el.style.top = ((1 - v.y) * 360) + 'px';
  $('pops').appendChild(el); popEls.push({ el, t: 0, y0: (1 - v.y) * 360 });
}
function updPops(dt) {
  for (let i = popEls.length - 1; i >= 0; i--) {
    const p = popEls[i]; p.t += dt; p.el.style.top = (p.y0 - p.t * 40) + 'px'; p.el.style.opacity = String(Math.max(0, 1 - p.t / 1.3));
    if (p.t > 1.3) { p.el.remove(); popEls.splice(i, 1); }
  }
}
function setHint(t, secs) { S.hint = t; S.hintT = secs || 3; }
// ---------- level building ----------
const world = new THREE.Group(); scene.add(world);
function clearWorld() {
  while (world.children.length) world.remove(world.children[0]);
  Object.keys(users).forEach((k) => { if (k !== 'diver' && k !== 'crab') users[k] = []; });
  for (let i = mixers.length - 1; i >= 0; i--) if (!mixers[i].keep) mixers.splice(i, 1);
  [diver.ent, crab.ent].forEach((e) => { if (e) world.add(e.holder); });
}
function makeCoral(x, z, b0) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const m = mat(BLEACH.clone(), { roughness: 0.65 });
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * 6.283 + rnd(), r = 0.35 + rnd() * 1.0, h = 1 + rnd() * 1.4;
    const cn = mesh(new THREE.ConeGeometry(0.34, h, 6), m, Math.cos(a) * r, h / 2, Math.sin(a) * r);
    cn.rotation.z = (rnd() - 0.5) * 0.4; cn.rotation.x = (rnd() - 0.5) * 0.4; cn.castShadow = true; g.add(cn);
    g.add(mesh(new THREE.SphereGeometry(0.2, 8, 6), m, Math.cos(a) * r, h, Math.sin(a) * r));
  }
  const dome = mesh(new THREE.SphereGeometry(0.95, 12, 8), m, 0, 0.4, 0); dome.scale.y = 0.8; dome.castShadow = true; g.add(dome);
  world.add(g);
  const rm = new THREE.MeshBasicMaterial({ color: new THREE.Color(TH.accent), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const ring = mesh(new THREE.RingGeometry(P.sanct_radius - 0.3, P.sanct_radius, 56), rm, x, 0.06, z); ring.rotation.x = -Math.PI / 2; world.add(ring);
  const bar = new THREE.Group(); bar.position.set(x, 3.4, z); world.add(bar);
  const bg = mesh(new THREE.PlaneGeometry(2.4, 0.26).translate(1.2, 0, 0), new THREE.MeshBasicMaterial({ color: 0x06323a, transparent: true, opacity: 0.8, depthTest: false, fog: false }), -1.2, 0, 0);
  const fl = mesh(new THREE.PlaneGeometry(2.4, 0.2).translate(1.2, 0, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(TH.accent), depthTest: false, fog: false }), -1.2, 0, 0.01);
  bg.renderOrder = 10; fl.renderOrder = 11; bar.add(bg); bar.add(fl);
  const c = { x, z, bloom: b0, g, mat: m, ring, rm, bar, fill: fl, count: 0, flash: 0, tint: TINTS[L.corals.length % TINTS.length], done: b0 >= 1, ph: rnd() * 6 };
  L.corals.push(c); return c;
}
function makeGate(d) {
  const g = new THREE.Group(); g.position.set(d[0], 0, d[1]); world.add(g);
  const zone = mesh(new THREE.PlaneGeometry(d[2] * 2, d[3] * 2), new THREE.MeshBasicMaterial({ color: 0xc8fbff, transparent: true, opacity: 0.22, depthWrite: false, fog: false }), 0, 0.05, 0); zone.rotation.x = -Math.PI / 2; g.add(zone);
  g.add(mesh(new THREE.CylinderGeometry(0.55, 0.7, 1.4, 10), mat(0x0e7490, { emissive: new THREE.Color(0x0e7490), emissiveIntensity: 0.5 }), 0, 0.7, 0));
  const arrow = new THREE.Group(); arrow.position.y = 1.9;
  const am = mat(0xfff3b0, { emissive: new THREE.Color(0xffd166), emissiveIntensity: 0.7 });
  arrow.add(mesh(new THREE.BoxGeometry(2, 0.28, 0.45), am, 0.3, 0, 0)); const hd = mesh(new THREE.ConeGeometry(0.6, 1.1, 8), am, 1.7, 0, 0); hd.rotation.z = -Math.PI / 2; arrow.add(hd); g.add(arrow);
  const reach = mesh(new THREE.RingGeometry(P.gate_reach - 0.15, P.gate_reach, 40), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), 0, 0.07, 0); reach.rotation.x = -Math.PI / 2; reach.visible = false; g.add(reach);
  const N = 26, arr = new Float32Array(N * 3), pts = [];
  for (let i = 0; i < N; i++) { const px = (rnd() * 2 - 1) * d[2], pz = (rnd() * 2 - 1) * d[3]; arr[i * 3] = px; arr[i * 3 + 1] = 0.5 + rnd() * 1.2; arr[i * 3 + 2] = pz; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  const pp = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.45, map: TEX_GLOW, transparent: true, opacity: 0.85, depthWrite: false, color: 0xc8ffff, blending: THREE.AdditiveBlending })); pp.frustumCulled = false; g.add(pp);
  const ang = Math.atan2(DIRS[d[4]][1], DIRS[d[4]][0]);
  const gt = { cx: d[0], cz: d[1], hx: d[2], hz: d[3], dir: d[4], ang: -ang, g, arrow, reach, arr, N, geo };
  arrow.rotation.y = gt.ang; L.gates.push(gt); return gt;
}
function makeFriend(kind, x, z) {
  const K = P.kinds[kind], e = newEnt(kind, K.size);
  world.add(e.holder);
  const sh = mesh(new THREE.CircleGeometry(K.size * 0.4, 16), new THREE.MeshBasicMaterial({ color: 0x0a5560, transparent: true, opacity: 0.28, depthWrite: false }), x, 0.04, z); sh.rotation.x = -Math.PI / 2; world.add(sh);
  const f = { kind, K, ent: e, shadow: sh, x, z, vx: 0, vz: 0, face: rnd() * 6.283, safe: false, gone: false, coral: null, ang: 0, orbit: 2, ph: rnd() * 6, cur: [0, 0], flash: 0 };
  L.friends.push(f); return f;
}
function loadLevel(i) {
  const D = P.levels[i];
  S.lvl = i; clearWorld();
  L = { def: D, t: 0, timeLeft: D.time, corals: [], gates: [], friends: [], chest: null, sheltered: 0, swept: 0, quota: D.quota, total: D.friends.length, slack: D.friends.length - D.quota, blooms: 0 };
  D.corals.forEach((c) => makeCoral(c[0], c[1], c[2]));
  D.gates.forEach((g) => makeGate(g));
  D.friends.forEach((f) => makeFriend(f[0], f[1], f[2]));
  const ce = newEnt('chest', ASSETS.chest.size); ce.holder.visible = false; world.add(ce.holder);
  L.chest = { x: D.chest[0], z: D.chest[1], at: D.chest[2], state: 'wait', ent: ce, t: 0 };
  L.corals.forEach((c) => { if (c.bloom >= 1) c.count = 0; });
  diver.x = -18; diver.z = 0; diver.vx = diver.vz = 0; crab.x = -16; crab.z = 3; crab.vx = crab.vz = 0;
  if (i > 0) { S.frags = Math.min(P.frag_max, S.frags + 1); }
  S.hintIdx = (i * 2) % P.hints.length;
  setHint('Level ' + (i + 1) + ': ' + D.name + ' - shelter ' + D.quota + ' friends in blooming coral!', 5);
}
function startGame() {
  S.score = 0; S.combo = 0; S.comboT = 0; S.frags = P.frag_start; S.endT = 0; S.phase = 'intro'; S.introT = 0;
  $('end-box').style.display = 'none';
  loadLevel(0);
  setHint('Healthy coral hosts more fish! P1 tends coral, P2 turns currents.', 6);
}
function startPlay() {
  if (S.phase !== 'intro') return;
  S.phase = 'play'; voice('guide_coop_join');
}
// ---------- scoring ----------
function comboMult() { return Math.min(P.combo_max, 1 + Math.floor(S.combo / 2)); }
function award(base, x, z, color) {
  S.combo += 1; S.comboT = P.combo_window;
  const pts = base * comboMult(); S.score += pts;
  pop('+' + pts, x, 2.6, z, color || '#fff');
}
function onBloom(c) {
  c.done = true; L.blooms += 1; c.flash = 1;
  award(P.bloom_points, c.x, c.z, '#ffd1dc'); burst(c.x, 2, c.z, c.tint.getHex(), 18, 1.6); sfx('bloom');
  S.frags = Math.min(P.frag_max, S.frags + P.frag_per_bloom);
  setHint(['A new coral bloomed! Healthy coral hosts more fish.', 'Color is back! Friends will swim over to shelter here.'][L.blooms % 2], 3.5);
}
function onShelter(f, c) {
  f.safe = true; f.coral = c; f.flash = 1; L.sheltered += 1;
  f.ang = Math.atan2(f.z - c.z, f.x - c.x); f.orbit = 1.8 + rnd() * 1.8;
  award(f.K.pts, f.x, f.z, '#a7f3d0'); burst(f.x, 2, f.z, 0xfff3b0, 14, 1.3); sfx('shelter');
  if (L.sheltered === 1) setHint('Sheltered! Fish keep coral clean and make nearby coral heal faster.', 4);
  voice(L.sheltered >= L.quota ? 'guide_celebrate' : 'guide_follow');
}
function onSwept(f) {
  f.gone = true; L.swept += 1; S.combo = 0; S.shake = 0.5; f.ent.holder.visible = false; f.shadow.visible = false;
  pop('Swept away!', clamp(f.x, -HW, HW), 2, clamp(f.z, -HD, HD), '#fecaca'); sfx('swept'); voice('race_bump');
  setHint('Oh no! A friend was swept away. Crab: turn the current!', 3.5);
}
// ---------- input ----------
const pads = [{ x: 0, z: 0, a: false }, { x: 0, z: 0, a: false }];
function pollPads() {
  pads.forEach((p) => { p.x = 0; p.z = 0; p.a = false; });
  try {
    const gp = navigator.getGamepads ? navigator.getGamepads() : []; let n = 0;
    for (let i = 0; i < gp.length; i++) {
      const g = gp[i]; if (!g || !g.connected) continue;
      const p = pads[Math.min(n, 1)]; n++;
      let ax = g.axes[0] || 0, ay = g.axes[1] || 0;
      if (Math.abs(ax) < 0.2) ax = 0; if (Math.abs(ay) < 0.2) ay = 0;
      const b = (j) => !!(g.buttons[j] && g.buttons[j].pressed);
      if (b(14)) ax -= 1; if (b(15)) ax += 1; if (b(12)) ay -= 1; if (b(13)) ay += 1;
      p.x = clamp(p.x + ax, -1, 1); p.z = clamp(p.z + ay, -1, 1); p.a = p.a || b(0);
    }
  } catch (e) { /* gamepads optional */ }
}
function humanActive(who) { return S.t - lastHuman[who] < 1.5; }
// ---------- AI buddy ----------
function nearestCoral(x, z, pred) { let best = null, bd = 1e9; for (const c of L.corals) { if (pred && !pred(c)) continue; const d = dist(x, z, c.x, c.z); if (d < bd) { bd = d; best = c; } } return best; }
function sanctFor(f) { return nearestCoral(f.x, f.z, (c) => c.bloom >= 1 && c.count < P.sanct_cap) || nearestCoral(f.x, f.z, (c) => c.bloom < 1); }
function steerTo(from, tx, tz, stop) {
  const dx = tx - from.x, dz = tz - from.z, d = Math.hypot(dx, dz);
  if (d < stop) return { x: 0, z: 0 };
  return { x: dx / d, z: dz / d };
}
function aiDiverCmd() {
  const d = diver; let tgt = null, bw = 1e9;
  for (const c of L.corals) {
    if (c.bloom >= 1) continue;
    let w = dist(d.x, d.z, c.x, c.z);
    for (const f of L.friends) if (!f.safe && !f.gone && dist(f.x, f.z, c.x, c.z) < P.sanct_radius + 4) w -= 3;
    if (w < bw) { bw = w; tgt = c; }
  }
  const ch = L.chest;
  if (ch.state === 'ready' && dist(d.x, d.z, ch.x, ch.z) < 14) { const m = steerTo(d, ch.x, ch.z, 0.3); return { x: m.x, z: m.z, act: false }; }
  if (tgt) {
    const dd = dist(d.x, d.z, tgt.x, tgt.z);
    if (dd > P.tend_radius * 0.7) { const m = steerTo(d, tgt.x, tgt.z, 0.2); return { x: m.x, z: m.z, act: false }; }
    return { x: 0, z: 0, act: true };
  }
  let fr = null, fd = 1e9;
  for (const f of L.friends) { if (f.safe || f.gone) continue; const q = dist(d.x, d.z, f.x, f.z); if (q < fd) { fd = q; fr = f; } }
  if (fr) {
    if (fd > 3.2) { const m = steerTo(d, fr.x, fr.z, 0.2); return { x: m.x, z: m.z, act: false }; }
    const c = sanctFor(fr); if (c) { const m = steerTo(d, c.x, c.z, 0.5); return { x: m.x, z: m.z, act: false }; }
  }
  return { x: 0, z: 0, act: false };
}
function bestGateDir(g) {
  const sc = [0, 0, 0, 0]; let n = 0;
  for (const f of L.friends) {
    if (f.safe || f.gone || Math.abs(f.x - g.cx) > g.hx + 1.5 || Math.abs(f.z - g.cz) > g.hz + 1.5) continue;
    const c = sanctFor(f); if (!c) continue;
    const dx = c.x - f.x, dz = c.z - f.z, dl = Math.max(0.01, Math.hypot(dx, dz)); n++;
    for (let k = 0; k < 4; k++) sc[k] += (DIRS[k][0] * dx + DIRS[k][1] * dz) / dl;
  }
  if (!n) return -1;
  let bk = 0; for (let k = 1; k < 4; k++) if (sc[k] > sc[bk]) bk = k;
  return bk;
}
function aiCrabCmd() {
  let need = null, nd = 1e9;
  for (const g of L.gates) {
    const b = bestGateDir(g); if (b < 0 || b === g.dir) continue;
    const dd = dist(crab.x, crab.z, g.cx, g.cz); if (dd < nd) { nd = dd; need = g; }
  }
  if (need) {
    if (nd > P.gate_reach * 0.6) { const m = steerTo(crab, need.cx, need.cz, 0.2); return { x: m.x, z: m.z, act: false }; }
    return { x: 0, z: 0, act: S.cdCrab <= 0 };
  }
  if (S.frags > 0 && L.corals.length < P.coral_cap) {
    let fr = null, fd = 1e9;
    for (const f of L.friends) { if (f.safe || f.gone) continue; const q = dist(crab.x, crab.z, f.x, f.z); if (q < fd) { fd = q; fr = f; } }
    if (fr) {
      const sx = fr.x * 0.8, sz = fr.z * 0.8;
      const ok = !nearestCoral(sx, sz, (c) => dist(sx, sz, c.x, c.z) < P.plant_gap) && !L.gates.some((g) => dist(sx, sz, g.cx, g.cz) < P.gate_reach + 0.5);
      if (ok) { const dd = dist(crab.x, crab.z, sx, sz); if (dd > 0.8) { const m = steerTo(crab, sx, sz, 0.2); return { x: m.x, z: m.z, act: false }; } return { x: 0, z: 0, act: S.cdCrab <= 0 }; }
    }
  }
  const m = steerTo(crab, 0, 6, 1.5); return { x: m.x * 0.5, z: m.z * 0.5, act: false };
}
// ---------- simulation ----------
function currentAt(x, z, ramp) {
  let cx = 0, cz = 0;
  for (const g of L.gates) {
    if (Math.abs(x - g.cx) <= g.hx && Math.abs(z - g.cz) <= g.hz) { cx += DIRS[g.dir][0]; cz += DIRS[g.dir][1]; }
  }
  const s = P.current_strength * ramp;
  return [cx * s, cz * s];
}
function plantCoral() {
  if (S.frags <= 0 || L.corals.length >= P.coral_cap) return false;
  if (nearestCoral(crab.x, crab.z, (c) => dist(crab.x, crab.z, c.x, c.z) < P.plant_gap)) { pop('Too close!', crab.x, 2, crab.z, '#fff'); return false; }
  if (Math.abs(crab.x) > HW - 2 || Math.abs(crab.z) > HD - 1.5) return false;
  S.frags -= 1; const c = makeCoral(crab.x, crab.z, P.plant_bloom);
  burst(c.x, 1, c.z, 0xfff3b0, 10, 1.2); sfx('plant'); pop('Planted!', c.x, 2, c.z, '#d9f99d');
  setHint('You planted a coral fragment! Ask the diver to tend it.', 3);
  return true;
}
function updDiver(dt, c1, ramp) {
  const k = 1 - Math.exp(-P.diver_accel * dt), l = Math.hypot(c1.x, c1.z), s = l > 1 ? 1 / l : 1;
  diver.vx += (c1.x * s * P.diver_speed - diver.vx) * k; diver.vz += (c1.z * s * P.diver_speed - diver.vz) * k;
  const cur = currentAt(diver.x, diver.z, ramp);
  diver.x = clamp(diver.x + (diver.vx + cur[0] * P.diver_current_k) * dt, -HW + 1, HW - 1);
  diver.z = clamp(diver.z + (diver.vz + cur[1] * P.diver_current_k) * dt, -HD + 1, HD - 1);
  if (Math.abs(diver.vx) + Math.abs(diver.vz) > 0.8) { const t = Math.atan2(diver.vz, diver.vx); let dd = t - diver.face; while (dd > Math.PI) dd -= 6.283; while (dd < -Math.PI) dd += 6.283; diver.face += dd * Math.min(1, dt * 9); }
  diver.tending = false; diver.target = null;
  if (c1.act) {
    const c = nearestCoral(diver.x, diver.z, (q) => q.bloom < 1 && dist(diver.x, diver.z, q.x, q.z) < P.tend_radius);
    if (c) { diver.tending = true; diver.target = c; c.bloom = Math.min(1, c.bloom + P.tend_rate * (1 + P.symb_bonus * c.count) * dt); if (Math.random() < dt * 8) { burst(c.x + (rnd() - 0.5) * 2, 1.4, c.z + (rnd() - 0.5) * 2, c.tint.getHex(), 1, 0.7); sfx('tend'); } if (c.bloom >= 1 && !c.done) onBloom(c); }
  }
  const ch = L.chest;
  if (ch.state === 'ready' && dist(diver.x, diver.z, ch.x, ch.z) < P.chest_radius) {
    ch.state = 'open'; ch.t = 0; S.frags = Math.min(P.frag_max, S.frags + P.chest_frags);
    if (ch.ent.acts.act) { ch.ent.acts.act.reset(); ch.ent.acts.act.play(); }
    award(P.chest_points, ch.x, ch.z, '#fde68a'); burst(ch.x, 1.5, ch.z, 0xfde047, 22, 1.8); sfx('chest'); setHint('Treasure chest! +' + P.chest_frags + ' coral fragments for the crab to plant.', 4);
  }
}
function updCrab(dt, c2, act) {
  const k = 1 - Math.exp(-9 * dt), l = Math.hypot(c2.x, c2.z), s = l > 1 ? 1 / l : 1;
  crab.vx += (c2.x * s * P.crab_speed - crab.vx) * k; crab.vz += (c2.z * s * P.crab_speed - crab.vz) * k;
  crab.x = clamp(crab.x + crab.vx * dt, -HW + 1, HW - 1); crab.z = clamp(crab.z + crab.vz * dt, -HD + 1, HD - 1);
  if (Math.abs(crab.vx) + Math.abs(crab.vz) > 0.8) { const t = Math.atan2(crab.vz, crab.vx); let dd = t - crab.face; while (dd > Math.PI) dd -= 6.283; while (dd < -Math.PI) dd += 6.283; crab.face += dd * Math.min(1, dt * 9); }
  let g = null, gd = 1e9;
  for (const q of L.gates) { const d = dist(crab.x, crab.z, q.cx, q.cz); if (d < P.gate_reach && d < gd) { gd = d; g = q; } }
  crab.near = g; S.cdCrab = Math.max(0, S.cdCrab - dt);
  const edge = act && !S.act2Prev; S.act2Prev = act;
  if (edge && S.cdCrab <= 0) {
    S.cdCrab = P.act_cd;
    if (g) { g.dir = (g.dir + 1) % 4; sfx('turn'); burst(g.cx, 2, g.cz, 0xffe08a, 8, 1); pop('Current turned', g.cx, 2.8, g.cz, '#fff3b0'); if (!S.turned) { S.turned = true; setHint('Nice! Currents carry food and fish. Point them at a blooming coral.', 3.5); } }
    else plantCoral();
  }
}
function updFriends(dt, ramp) {
  for (const c of L.corals) c.count = 0;
  for (const f of L.friends) if (f.safe && !f.gone) f.coral.count++;
  for (const f of L.friends) {
    if (f.gone) continue;
    if (f.safe) {
      f.ang += dt * (0.5 + 0.1 * (f.ph % 3)); const tx = f.coral.x + Math.cos(f.ang) * f.orbit, tz = f.coral.z + Math.sin(f.ang) * f.orbit, kk = Math.min(1, dt * 3);
      const ox = f.x, oz = f.z; f.x += (tx - f.x) * kk; f.z += (tz - f.z) * kk; f.vx = (f.x - ox) / Math.max(dt, 0.001); f.vz = (f.z - oz) / Math.max(dt, 0.001); f.cur = [0, 0];
      f.flash = Math.max(0, f.flash - dt); continue;
    }
    const sp = f.K.speed; let dx = Math.sin(S.t * 0.7 + f.ph) * P.wander, dz = Math.cos(S.t * 0.9 + f.ph * 1.3) * P.wander;
    const sc = nearestCoral(f.x, f.z, (c) => c.bloom >= 1 && c.count < P.sanct_cap && dist(f.x, f.z, c.x, c.z) < P.seek_radius);
    if (sc) { const d = Math.max(0.01, dist(f.x, f.z, sc.x, sc.z)); dx += (sc.x - f.x) / d * P.seek_pull; dz += (sc.z - f.z) / d * P.seek_pull; }
    const dd = dist(f.x, f.z, diver.x, diver.z);
    if (dd < P.call_radius && dd > 2.4) { dx += (diver.x - f.x) / dd * P.call_pull; dz += (diver.z - f.z) / dd * P.call_pull; }
    if (f.x > HW - 2) dx -= P.wall_push; if (f.x < -HW + 2) dx += P.wall_push; if (f.z > HD - 2) dz -= P.wall_push; if (f.z < -HD + 2) dz += P.wall_push;
    const dl = Math.hypot(dx, dz); if (dl > 1) { dx /= dl; dz /= dl; }
    const kk = 1 - Math.exp(-P.friend_drag * dt); f.vx += (dx * sp - f.vx) * kk; f.vz += (dz * sp - f.vz) * kk;
    f.cur = currentAt(f.x, f.z, ramp); f.cur = [f.cur[0] * f.K.sus, f.cur[1] * f.K.sus];
    f.x += (f.vx + f.cur[0]) * dt; f.z += (f.vz + f.cur[1]) * dt;
    if (Math.abs(f.x) > HW + 1.5 || Math.abs(f.z) > HD + 1.5) { onSwept(f); continue; }
    const c = nearestCoral(f.x, f.z, (q) => q.bloom >= 1 && q.count < P.sanct_cap && dist(f.x, f.z, q.x, q.z) < P.sanct_radius);
    if (c) { c.count++; onShelter(f, c); }
  }
  // symbiosis: friends sheltering at a blooming coral help bleached neighbours heal
  for (const c of L.corals) {
    if (c.bloom >= 1 || c.count > 0) continue;
    let h = 0; for (const o of L.corals) if (o.bloom >= 1 && o.count > 0 && dist(c.x, c.z, o.x, o.z) < P.spread_radius) h += o.count;
    if (h > 0) { c.bloom = Math.min(1, c.bloom + P.spread_rate * h * dt); if (c.bloom >= 1 && !c.done) onBloom(c); }
  }
}
function updChest(dt) {
  const ch = L.chest;
  if (ch.state === 'wait' && L.t >= ch.at) { ch.state = 'ready'; ch.ent.holder.visible = true; ch.ent.holder.position.set(ch.x, 0, ch.z); burst(ch.x, 1.5, ch.z, 0xfde047, 12, 1.4); pop('Treasure!', ch.x, 2.8, ch.z, '#fde68a'); setHint('A treasure chest appeared! Diver, swim over to open it.', 4); }
  else if (ch.state === 'open') { ch.t += dt; if (ch.t > P.chest_stay) { ch.state = 'done'; ch.ent.holder.visible = false; } }
}
function endLevel() {
  S.phase = 'clear'; S.endT = 0;
  const bonus = Math.floor(L.timeLeft) * P.time_bonus + L.corals.filter((c) => c.bloom >= 1).length * P.coral_bonus;
  S.score += bonus; L.bonus = bonus; sfx('clear'); voice('guide_celebrate'); S.shake = 0.3;
  L.friends.forEach((f) => { if (f.safe) burst(f.x, 2, f.z, 0xfff3b0, 4, 1.2); });
  S.best = Math.max(S.best, S.score);
  showEnd(S.lvl === P.levels.length - 1 ? 'win' : 'clear');
}
function endGame(win) {
  S.phase = win ? 'win' : 'lose'; S.endT = 0; S.best = Math.max(S.best, S.score);
  sfx(win ? 'win' : 'lose'); voice(win ? 'guide_party_win' : 'race_behind'); showEnd(win ? 'win' : 'lose');
}
function showEnd(kind) {
  const b = $('end-box'); let h;
  if (kind === 'clear') h = '<h2>Reef Restored!</h2><p>Level ' + (S.lvl + 1) + ': ' + L.def.name + ' complete</p><p>Bonus +' + L.bonus + ' &middot; Score ' + S.score + '</p><p>Next reef coming up...</p>';
  else if (kind === 'win') h = '<h2>Living Reef Saved!</h2><p>All three reefs are blooming and full of friends.</p><p>Score ' + S.score + ' &middot; Best ' + S.best + '</p><p>Press R or Enter to play again</p>';
  else h = '<h2>Reef Needs Another Try</h2><p>' + (L.swept > L.slack ? 'Too many friends were swept away.' : 'Time ran out before enough friends found shelter.') + '</p><p>Score ' + S.score + ' &middot; Best ' + S.best + '</p><p>Press R or Enter to try again</p>';
  b.innerHTML = h; b.style.display = 'block';
}
function update(dt) {
  S.t += dt;
  if (S.hintT > 0) S.hintT -= dt;
  const k = keys;
  const h1 = { x: (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0), z: (k.KeyS ? 1 : 0) - (k.KeyW ? 1 : 0), act: !!k.Space };
  const h2 = { x: (k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0), z: (k.ArrowDown ? 1 : 0) - (k.ArrowUp ? 1 : 0), act: !!k.Enter };
  pollPads();
  h1.x = clamp(h1.x + pads[0].x, -1, 1); h1.z = clamp(h1.z + pads[0].z, -1, 1); h1.act = h1.act || pads[0].a;
  h2.x = clamp(h2.x + pads[1].x, -1, 1); h2.z = clamp(h2.z + pads[1].z, -1, 1); h2.act = h2.act || pads[1].a;
  if (h1.x || h1.z || h1.act) { seen.p1 = true; lastHuman.p1 = S.t; }
  if (h2.x || h2.z || h2.act) { seen.p2 = true; lastHuman.p2 = S.t; }
  if (S.phase === 'intro') { S.introT += dt; if (S.introT > P.intro_auto || h1.x || h1.z || h1.act || h2.x || h2.z || h2.act) startPlay(); }
  if (S.phase !== 'play') {
    S.endT += dt;
    if (S.phase === 'clear' && S.endT > P.clear_pause) { $('end-box').style.display = 'none'; loadLevel(S.lvl + 1); S.phase = 'play'; }
    if ((S.phase === 'win' || S.phase === 'lose') && S.endT > 1.2 && (h1.act || h2.act)) startGame();
    if (S.phase === 'intro' || S.phase === 'play') return;
  }
  let c1 = h1, c2 = h2, role = '';
  if (S.ai && S.phase === 'play') {
    const a1 = !humanActive('p1'), a2 = !humanActive('p2');
    if (a1) { c1 = aiDiverCmd(); role += 'P1 '; }
    if (a2) { c2 = aiCrabCmd(); role += 'P2'; }
    S.aiRole = role.trim() || 'standby';
  }
  const ramp = clamp((L.t - P.current_grace) / P.current_ramp, 0, 1);
  if (S.phase === 'play') {
    L.t += dt; L.timeLeft -= dt;
    S.comboT -= dt; if (S.comboT <= 0) S.combo = 0;
  }
  updDiver(dt, c1, ramp); updCrab(dt, c2, c2.act); updFriends(dt, ramp); updChest(dt);
  if (S.phase === 'play') {
    if (L.sheltered >= L.quota) { if (S.lvl === P.levels.length - 1) { const bonus = Math.floor(L.timeLeft) * P.time_bonus; S.score += bonus; L.bonus = bonus; endGame(true); } else endLevel(); }
    else if (L.swept > L.slack || L.timeLeft <= 0) { L.timeLeft = Math.max(0, L.timeLeft); endGame(false); }
  }
}
// ---------- visuals ----------
const tmpV = new THREE.Vector3();
function faceRot(e, ang, roll) { e.holder.rotation.set(0, -ang, 0); e.wrap.rotation.z = roll || 0; }
function updVisuals(dt) {
  const t = S.t;
  mixers.forEach((m) => m.update(dt));
  // corals
  L.corals.forEach((c) => {
    c.mat.color.copy(BLEACH).lerp(c.tint, clamp(c.bloom, 0, 1));
    c.mat.emissive.copy(c.tint).multiplyScalar(c.bloom >= 1 ? 0.18 + 0.1 * Math.sin(t * 3 + c.ph) + c.flash * 0.5 : c.bloom * 0.06);
    c.flash = Math.max(0, c.flash - dt * 1.5);
    c.g.scale.setScalar(0.78 + 0.32 * clamp(c.bloom, 0, 1) + (c.bloom >= 1 ? 0.03 * Math.sin(t * 2 + c.ph) : 0));
    c.rm.opacity = c.bloom >= 1 ? 0.55 + 0.2 * Math.sin(t * 2.5 + c.ph) : 0;
    const showBar = c.bloom > 0 && c.bloom < 1;
    c.bar.visible = showBar; if (showBar) { c.bar.quaternion.copy(camera.quaternion); c.fill.scale.x = Math.max(0.001, c.bloom); }
  });
  // gates
  L.gates.forEach((g) => {
    const want = -Math.atan2(DIRS[g.dir][1], DIRS[g.dir][0]); let dd = want - g.ang; while (dd > Math.PI) dd -= 6.283; while (dd < -Math.PI) dd += 6.283;
    g.ang += dd * Math.min(1, dt * 8); g.arrow.rotation.y = g.ang; g.arrow.position.y = 1.9 + 0.12 * Math.sin(t * 3);
    g.reach.visible = crab.near === g; g.reach.material.opacity = 0.5 + 0.3 * Math.sin(t * 6);
    const sp = (2.2 + P.current_strength) * dt, d = DIRS[g.dir], a = g.arr;
    for (let i = 0; i < g.N; i++) {
      let px = a[i * 3] + d[0] * sp, pz = a[i * 3 + 2] + d[1] * sp;
      if (px > g.hx) px -= g.hx * 2; if (px < -g.hx) px += g.hx * 2; if (pz > g.hz) pz -= g.hz * 2; if (pz < -g.hz) pz += g.hz * 2;
      a[i * 3] = px; a[i * 3 + 2] = pz;
    }
    g.geo.attributes.position.needsUpdate = true;
  });
  // friends
  L.friends.forEach((f) => {
    if (f.gone) return;
    const sp = Math.hypot(f.vx + f.cur[0], f.vz + f.cur[1]);
    if (sp > 0.3) { const tgt = Math.atan2(f.vz + f.cur[1], f.vx + f.cur[0]); let dd = tgt - f.face; while (dd > Math.PI) dd -= 6.283; while (dd < -Math.PI) dd += 6.283; f.face += dd * Math.min(1, dt * 6); }
    const bob = Math.sin(t * 2.2 + f.ph) * 0.15, pulse = f.flash > 0 ? 1 + 0.25 * f.flash : 1;
    f.ent.holder.position.set(f.x, f.K.y + bob, f.z); f.ent.holder.scale.setScalar(pulse);
    faceRot(f.ent, f.face, Math.sin(t * 5 + f.ph) * 0.08 * Math.min(1, sp / 2));
    f.shadow.position.set(f.x, 0.04, f.z);
  });
  // diver, crab, chest
  if (!diver.ent) { diver.ent = newEnt('diver'); crab.ent = newEnt('crab'); world.add(diver.ent.holder); world.add(crab.ent.holder); }
  diver.ent.holder.position.set(diver.x, 1.5 + Math.sin(t * 2.4) * 0.12, diver.z);
  faceRot(diver.ent, diver.face, diver.tending ? Math.sin(t * 14) * 0.12 : 0);
  crab.ent.holder.position.set(crab.x, 0, crab.z); faceRot(crab.ent, crab.face, Math.sin(t * 12) * 0.06 * Math.min(1, Math.hypot(crab.vx, crab.vz) / 3));
  const ch = L.chest; if (ch.ent.holder.visible) { ch.ent.holder.position.set(ch.x, 0, ch.z); ch.ent.holder.rotation.y = Math.sin(t) * 0.2; if (ch.state === 'ready') ch.ent.holder.position.y = 0.15 + 0.12 * Math.abs(Math.sin(t * 3)); }
  // ambient
  caus.forEach((q) => { q.scale.setScalar(1 + 0.25 * Math.sin(t * 0.8 + q.userData.ph)); q.position.x += Math.sin(t * 0.3 + q.userData.ph) * dt * 0.8; });
  kelp.forEach((k) => { k.rotation.z = Math.sin(t * 0.9 + k.userData.ph) * 0.12; });
  for (let i = 0; i < NB; i++) { bubPos[i * 3 + 1] += bubVel[i] * dt; if (bubPos[i * 3 + 1] > 14) { bubPos[i * 3 + 1] = 0; bubPos[i * 3] = (rnd() - 0.5) * 50; bubPos[i * 3 + 2] = (rnd() - 0.5) * 30; } }
  bubGeo.attributes.position.needsUpdate = true;
  S.shake = Math.max(0, S.shake - dt);
  camera.position.set(CAM0.x + (S.shake > 0 ? (Math.random() - 0.5) * S.shake * 0.8 : 0), CAM0.y, CAM0.z + (S.shake > 0 ? (Math.random() - 0.5) * S.shake * 0.6 : 0));
  camera.lookAt(0, 0, 1);
  updFx(dt); updPops(dt);
}
let hudT = 0;
function updHud(dt) {
  hudT -= dt; if (hudT > 0) return; hudT = 0.1;
  const bl = L.corals.filter((c) => c.bloom >= 1).length;
  $('hud-tl').innerHTML = '<b>REEF CARETAKERS</b><br>Level ' + (S.lvl + 1) + ': ' + L.def.name + '<br>Sheltered ' + L.sheltered + ' / ' + L.quota + '<br>Coral ' + bl + ' / ' + L.corals.length + ' blooming';
  const tl = Math.max(0, Math.ceil(L.timeLeft)), mm = Math.floor(tl / 60), ss = tl % 60;
  $('score-box').innerHTML = '<b>SCORE ' + S.score + '</b><br>Combo x' + comboMult() + (S.combo > 0 ? ' (' + S.combo + ')' : '') + '<br>Lost ' + L.swept + ' / ' + (L.slack + 1) + ' &middot; Time ' + mm + ':' + (ss < 10 ? '0' : '') + ss;
  $('sub-box').innerHTML = 'P1 diver: W A S D swim, hold Space tend coral &nbsp;|&nbsp; P2 crab: Arrows move, Enter turns current / plants coral &nbsp;|&nbsp; Fragments ' + S.frags + ' &nbsp;|&nbsp; AI buddy ' + (S.ai ? 'ON (' + S.aiRole + ')' : 'off') + ' [Tab] &nbsp;|&nbsp; R reset';
  let h = S.hint;
  if (S.hintT <= 0 || !h) { h = P.hints[Math.floor(S.t / 9 + S.hintIdx) % P.hints.length]; }
  if (S.phase === 'intro') h = 'Press any key to dive in! ' + P.hints[0];
  $('hint-box').textContent = h;
}
// ---------- boot ----------
const LOOP = { last: performance.now() };
const SIMX = Math.max(1, Math.min(20, Number(new URLSearchParams(location.search).get('simx')) || 1));
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0, (now - LOOP.last) / 1000)); LOOP.last = now;
  for (let i = 0; i < SIMX; i++) update(dt);
  updVisuals(dt); updHud(dt);
  renderer.render(scene, camera);
}
window.addEventListener('keydown', (e) => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].indexOf(e.code) >= 0) e.preventDefault();
  if (e.code === 'Tab') { if (!e.repeat) { S.ai = !S.ai; S.aiRole = S.ai ? 'P1 P2' : 'off'; setHint('AI buddy ' + (S.ai ? 'ON: it plays whoever is missing' : 'off'), 2.5); } return; }
  if (e.code === 'KeyR') { startGame(); return; }
  if ((S.phase === 'win' || S.phase === 'lose') && S.endT > 1.2 && (e.code === 'Enter' || e.code === 'Space')) { startGame(); return; }
  setKey(e.code, true, true);
});
window.addEventListener('keyup', (e) => { setKey(e.code, false); });
window.addEventListener('blur', () => { Object.keys(keys).forEach((k) => { keys[k] = false; }); });
window.addEventListener('beforeunload', () => { try { renderer.dispose(); } catch (e) { /* ignore */ } });
startGame();
updVisuals(0.016);
loadAll();
requestAnimationFrame(frame);
`;
const GD_MAIN = String.raw`extends Node3D
## MIT License - Wishsmith
## Living Reef Caretakers (coral_garden_ecosystem), Godot 4 target.
## P1 diver (WASD + Space) swims and tends bleached coral; P2 crab (Arrows + Enter) turns currents and plants coral.
## Both are CharacterBody3D nodes resting on a StaticBody3D sand floor whose top surface sits at y = 0.
## Friends drift with the currents and become safe once they shelter in a blooming coral sanctuary.
const RECIPE_JSON: String = __RECIPE_LITERAL__
const ASSET_IDS: Dictionary = {
	"diver": "human_diver_reef", "crab": "animal_crab_reef", "clownfish": "animal_clownfish", "seahorse": "animal_seahorse",
	"turtle": "animal_turtle", "dolphin": "animal_dolphin", "whale": "animal_whale_baby", "chest": "anim_party_treasure_chest"
}
const ASSET_ROT: Dictionary = {
	"crab": Vector3(-PI / 2.0, 0.0, 0.0), "seahorse": Vector3(0.0, 0.0, PI / 2.0), "dolphin": Vector3(0.0, 0.0, -PI / 2.0)
}
const ASSET_CLIPS: Dictionary = {
	"diver": ["swim", "idle"], "crab": ["scuttle", "idle"], "clownfish": ["swim", "idle"], "seahorse": ["bob", "idle"],
	"turtle": ["walk", "idle"], "dolphin": ["swim", "idle"], "whale": ["swim", "idle"], "chest": ["idle"]
}
const FB_COLOR: Dictionary = {
	"diver": "#0ea5e9", "crab": "#ef4444", "clownfish": "#fb923c", "seahorse": "#fde047", "turtle": "#4ade80",
	"dolphin": "#7dd3fc", "whale": "#93c5fd", "chest": "#b45309"
}
const DIRS: Array = [Vector2(1.0, 0.0), Vector2(0.0, 1.0), Vector2(-1.0, 0.0), Vector2(0.0, -1.0)]
class Coral:
	var x: float = 0.0; var z: float = 0.0; var bloom: float = 0.0; var node: Node3D = null
	var mat: StandardMaterial3D = null; var ring: MeshInstance3D = null; var ring_mat: StandardMaterial3D = null; var bar: Node3D = null
	var fill: MeshInstance3D = null; var count: int = 0; var flash: float = 0.0; var tint: Color = Color(1, 1, 1)
	var done: bool = false; var ph: float = 0.0
class Gate:
	var cx: float = 0.0; var cz: float = 0.0; var hx: float = 0.0; var hz: float = 0.0
	var dir: int = 0; var ang: float = 0.0; var node: Node3D = null; var arrow: Node3D = null
	var reach: MeshInstance3D = null; var parts: Array = []; var ppos: Array = []
class Ent:
	var kind: String = ""; var x: float = 0.0; var z: float = 0.0; var vx: float = 0.0
	var vz: float = 0.0; var face: float = 0.0; var safe: bool = false; var gone: bool = false
	var coral: Coral = null; var ang: float = 0.0; var orbit: float = 2.0; var ph: float = 0.0
	var cur: Vector2 = Vector2.ZERO; var flash: float = 0.0; var size: float = 1.0; var speed: float = 2.0
	var sus: float = 1.0; var hy: float = 1.0; var pts: int = 250; var tending: bool = false
	var node: Node3D = null; var wrap: Node3D = null; var shadow: MeshInstance3D = null; var anim: AnimationPlayer = null
	var idle_clip: String = ""; var act_clip: String = ""
var P: Dictionary = {}; var TH: Dictionary = {}; var HW: float = 22.0; var HD: float = 12.0
var phase: String = "intro"; var t: float = 0.0; var intro_t: float = 0.0; var lvl: int = 0
var score: int = 0; var combo: int = 0; var combo_t: float = 0.0; var best: int = 0
var ai_on: bool = true; var ai_role: String = "BOTH"; var hint_text: String = ""; var hint_t: float = 0.0
var hint_idx: int = 0; var shake: float = 0.0; var end_t: float = 0.0; var frags: int = 0
var act2_prev: bool = false; var cd_crab: float = 0.0; var turned: bool = false; var seen_p1: bool = false
var seen_p2: bool = false; var last_h1: float = -99.0; var last_h2: float = -99.0; var p1x: float = 0.0
var p1z: float = 0.0; var p1a: bool = false; var p2x: float = 0.0; var p2z: float = 0.0
var p2a: bool = false; var tab_prev: bool = false; var r_prev: bool = false; var hud_t: float = 0.0
var L_def: Dictionary = {}; var L_t: float = 0.0; var L_left: float = 100.0; var L_sheltered: int = 0
var L_swept: int = 0; var L_quota: int = 4; var L_slack: int = 2; var L_blooms: int = 0
var L_bonus: int = 0; var corals: Array = []; var gates: Array = []; var friends: Array = []
var chest: Ent = null; var chest_state: String = "wait"; var chest_x: float = 0.0; var chest_z: float = 0.0
var chest_at: float = 30.0; var chest_t: float = 0.0; var crab_near: Gate = null; var world: Node3D = null
var diver: Ent = null; var crab: Ent = null; var diver_body: CharacterBody3D = null; var crab_body: CharacterBody3D = null
var cam: Camera3D = null; var env: Environment = null; var key_light: DirectionalLight3D = null; var rng: RandomNumberGenerator = null
var tex_glow: GradientTexture2D = null; var kelp: Array = []; var fx_nodes: Array = []; var fx_mats: Array = []
var fx_vel: Array = []; var fx_t: Array = []; var fx_life: Array = []; var fx_sc: Array = []
var fx_head: int = 0; var pops: Array = []; var pop_head: int = 0; var hud_tl: Label = null
var hud_hint: Label = null; var hud_score: Label = null; var hud_sub: Label = null; var hud_end: Label = null
var sfx: Node = null; var sfx_script: Resource = null; var sfx_life: float = 0.0; var voice_player: AudioStreamPlayer = null
var voice_at: Dictionary = {}; var _gltf_docs: Array = []; var _gltf_states: Array = []; var _gltf_cache: Dictionary = {}
func _pf(k: String) -> float:
	return float(P.get(k, 0.0))
func _col(hex: String) -> Color:
	return Color.html(hex)
func _clampf2(v: float, a: float, b: float) -> float:
	return clampf(v, a, b)
func _ready() -> void:
	var parsed: Variant = JSON.parse_string(RECIPE_JSON); var root_d: Dictionary = {}
	if typeof(parsed) == TYPE_DICTIONARY:
		root_d = parsed
	P = root_d.get("params", {}); TH = root_d.get("theme", {})
	HW = _pf("arena_hw"); HD = _pf("arena_hd")
	rng = RandomNumberGenerator.new(); rng.seed = 24681357
	if ResourceLoader.exists("res://scripts/sfxr.gd"):
		sfx_script = load("res://scripts/sfxr.gd")
	voice_player = AudioStreamPlayer.new()
	add_child(voice_player)
	_make_textures()
	_setup_env()
	_build_floor()
	_build_decor()
	_build_players()
	_build_fx()
	_build_hud()
	_start_game()
func _make_textures() -> void:
	var g := Gradient.new()
	g.set_color(0, Color(1, 1, 1, 1))
	g.set_color(1, Color(1, 1, 1, 0))
	tex_glow = GradientTexture2D.new(); tex_glow.gradient = g
	tex_glow.fill = GradientTexture2D.FILL_RADIAL; tex_glow.fill_from = Vector2(0.5, 0.5)
	tex_glow.fill_to = Vector2(1.0, 0.5); tex_glow.width = 64
	tex_glow.height = 64
func _mat(c: Color, rough: float = 0.8) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = c; m.roughness = rough
	return m
func _glow_mat(c: Color, glow: bool) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD; m.cull_mode = BaseMaterial3D.CULL_DISABLED
	m.disable_fog = true; m.albedo_color = c
	if glow:
		m.albedo_texture = tex_glow
	return m
func _mi(mesh: Mesh, m: Material, pos: Vector3, parent: Node) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.mesh = mesh; mi.material_override = m
	mi.position = pos
	mi.set_meta("allow_float", true)
	mi.set_meta("allow_buried", true)
	parent.add_child(mi)
	return mi
func _sph(r: float, c: Color, sc: Vector3, pos: Vector3, parent: Node) -> MeshInstance3D:
	var s := SphereMesh.new()
	s.radius = r; s.height = r * 2.0
	s.radial_segments = 12; s.rings = 6
	var mi: MeshInstance3D = _mi(s, _mat(c), pos, parent)
	mi.scale = sc
	return mi
func _box(size: Vector3, c: Color, pos: Vector3, parent: Node) -> MeshInstance3D:
	var b := BoxMesh.new()
	b.size = size
	return _mi(b, _mat(c), pos, parent)
func _cone(r: float, h: float, m: Material, pos: Vector3, parent: Node) -> MeshInstance3D:
	var cy := CylinderMesh.new()
	cy.top_radius = 0.0; cy.bottom_radius = r
	cy.height = h; cy.radial_segments = 6
	return _mi(cy, m, pos, parent)
func _make_body(kind: String, shape: Shape3D, pos: Vector3) -> Node3D:
	var b: Node3D = null
	if kind == "character":
		b = CharacterBody3D.new()
	else:
		b = StaticBody3D.new()
	var cs := CollisionShape3D.new()
	cs.shape = shape
	b.add_child(cs)
	b.position = pos
	add_child(b)
	return b
func _box_shape(size: Vector3) -> BoxShape3D:
	var s := BoxShape3D.new()
	s.size = size
	return s
func _sph_shape(r: float) -> SphereShape3D:
	var s := SphereShape3D.new()
	s.radius = r
	return s
func _clear_named(nm: String) -> void:
	if has_node(nm):
		var old: Node = get_node(nm)
		remove_child(old)
		old.free()
func _setup_env() -> void:
	_clear_named("WorldEnvironment")
	_clear_named("Camera3D")
	_clear_named("Floor")
	var we := WorldEnvironment.new()
	we.name = "WorldEnvironment"; env = Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = _col(String(TH.get("sky", "#22c3c9")))
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = _col("#e6fbff")
	env.ambient_light_energy = 0.3; env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 1.12; env.glow_enabled = true
	env.glow_intensity = 0.2; env.fog_enabled = true
	env.fog_light_color = _col(String(TH.get("sky", "#22c3c9")))
	env.fog_density = 0.0045; we.environment = env
	add_child(we)
	key_light = DirectionalLight3D.new()
	key_light.light_color = _col("#fff1d0")
	key_light.light_energy = 0.28; key_light.shadow_enabled = true
	key_light.directional_shadow_max_distance = 80.0
	add_child(key_light)
	key_light.rotation_degrees = Vector3(-62.0, 25.0, 0.0)
	var rim := DirectionalLight3D.new()
	rim.light_color = _col("#ffb48a")
	rim.light_energy = 0.07
	add_child(rim)
	rim.rotation_degrees = Vector3(-25.0, 200.0, 0.0); cam = Camera3D.new()
	cam.name = "Camera3D"; cam.fov = 45.0
	cam.near = 0.5; cam.far = 220.0
	cam.position = Vector3(0.0, 27.0, 19.0)
	add_child(cam)
	cam.look_at(Vector3(0.0, 0.0, 1.0), Vector3.UP)
	cam.current = true
func _build_floor() -> void:
	var fl: Node3D = _make_body("static", _box_shape(Vector3(64.0, 1.0, 42.0)), Vector3(0.0, -0.5, 0.0))
	fl.name = "Floor"
	var fm := BoxMesh.new()
	fm.size = Vector3(64.0, 1.0, 42.0)
	_mi(fm, _mat(_col(String(TH.get("ground", "#ecd49a"))), 0.96), Vector3.ZERO, fl)
	var wp := PlaneMesh.new()
	wp.size = Vector2(120.0, 80.0)
	var wm: StandardMaterial3D = _glow_mat(Color(0.05, 0.65, 0.79, 0.2), false)
	wm.blend_mode = BaseMaterial3D.BLEND_MODE_MIX
	_mi(wp, wm, Vector3(0.0, 5.0, 0.0), self).cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
func _build_decor() -> void:
	for i in range(40):
		var s: MeshInstance3D = _sph(1.0, _col("#ecd49a") if i % 3 != 0 else _col("#ead08e"), Vector3(1.5 + rng.randf() * 3.0, 0.14 + rng.randf() * 0.2, 1.0 + rng.randf() * 1.8), Vector3((rng.randf() - 0.5) * 60.0, -0.1, (rng.randf() - 0.5) * 38.0), self)
		s.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	for i in range(44):
		var side: float = 1.0 if i % 2 == 1 else -1.0; var on_z: bool = i % 4 < 2; var h: float = 2.0 + rng.randf() * 3.0
		var piv := Node3D.new()
		var px: float = (rng.randf() - 0.5) * 56.0 if on_z else side * (HW + 2.0 + rng.randf() * 5.0)
		var pz: float = side * (HD + 2.5 + rng.randf() * 4.0) if on_z else (rng.randf() - 0.5) * 36.0
		piv.position = Vector3(px, 0.0, pz)
		piv.set_meta("ph", rng.randf() * 6.0)
		add_child(piv)
		var cy := CylinderMesh.new()
		cy.top_radius = 0.05; cy.bottom_radius = 0.18
		cy.height = h; cy.radial_segments = 5
		_mi(cy, _mat(_col("#16a34a") if i % 3 != 0 else _col("#65a30d")), Vector3(0.0, h / 2.0, 0.0), piv)
		_sph(0.28, _col("#34d399"), Vector3.ONE, Vector3(0.0, h, 0.0), piv)
		kelp.append(piv)
	for i in range(16):
		var rs: float = 1.2 + rng.randf() * 1.6; var sgn: float = -1.0 if rng.randf() < 0.5 else 1.0
		_sph(rs, _col("#5b7f86") if i % 2 == 1 else _col("#7aa0a6"), Vector3(1.0, 0.8, 1.0), Vector3(sgn * (HW + 3.0 + rng.randf() * 7.0), 0.4, (rng.randf() - 0.5) * 36.0), self)
func _build_players() -> void:
	_clear_named("Player")
	_clear_named("Player2")
	var rd: float = _pf("diver_radius")
	diver_body = _make_body("character", _sph_shape(rd), Vector3(-18.0, rd + 0.02, 0.0)) as CharacterBody3D
	diver_body.name = "Player"; diver_body.motion_mode = CharacterBody3D.MOTION_MODE_FLOATING
	crab_body = _make_body("character", _sph_shape(0.6), Vector3(-16.0, 0.62, 3.0)) as CharacterBody3D; crab_body.name = "Player2"
	crab_body.motion_mode = CharacterBody3D.MOTION_MODE_FLOATING; diver = _new_ent("diver", 2.6)
	crab = _new_ent("crab", 1.5)
	_dress(diver)
	_dress(crab)
func _build_fx() -> void:
	for i in range(40):
		var sm: StandardMaterial3D = _glow_mat(Color(1, 1, 1, 0), true)
		sm.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
		var q := QuadMesh.new()
		q.size = Vector2(1.2, 1.2)
		var mi: MeshInstance3D = _mi(q, sm, Vector3.ZERO, self)
		mi.visible = false; mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		fx_nodes.append(mi)
		fx_mats.append(sm)
		fx_vel.append(Vector3.ZERO)
		fx_t.append(9.0)
		fx_life.append(1.0)
		fx_sc.append(1.0)
	for i in range(8):
		var lb := Label3D.new()
		lb.billboard = BaseMaterial3D.BILLBOARD_ENABLED; lb.no_depth_test = true
		lb.font_size = 56; lb.pixel_size = 0.012
		lb.outline_size = 12; lb.visible = false
		add_child(lb)
		pops.append({"n": lb, "t": 9.0, "x": 0.0, "y": 0.0, "z": 0.0})
func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_tl = _label(cl, 15, HORIZONTAL_ALIGNMENT_LEFT); hud_hint = _label(cl, 18, HORIZONTAL_ALIGNMENT_CENTER)
	hud_score = _label(cl, 15, HORIZONTAL_ALIGNMENT_RIGHT); hud_sub = _label(cl, 13, HORIZONTAL_ALIGNMENT_CENTER)
	hud_end = _label(cl, 26, HORIZONTAL_ALIGNMENT_CENTER); hud_end.text = ""
	hud_end.visible = false
	hud_sub.text = "P1 diver: W A S D swim, hold Space tend coral | P2 crab: Arrows move, Enter turn current / plant coral | Tab AI buddy | R reset"
	hud_hint.text = "Healthy coral hosts more fish!"
	_layout_hud()
func _label(parent: Node, fs: int, al: int) -> Label:
	var l := Label.new()
	l.horizontal_alignment = al as HorizontalAlignment
	l.add_theme_font_size_override("font_size", fs)
	l.add_theme_color_override("font_color", Color(0.94, 1.0, 0.98))
	l.add_theme_color_override("font_outline_color", Color(0.02, 0.2, 0.24))
	l.add_theme_constant_override("outline_size", 6)
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	parent.add_child(l)
	return l
func _layout_hud() -> void:
	var raw_vs: Vector2 = get_viewport().get_visible_rect().size; var vs: Vector2 = Vector2(maxf(raw_vs.x, 1280.0), maxf(raw_vs.y, 720.0))
	hud_tl.position = Vector2(10.0, 10.0); hud_tl.size = Vector2(164.0, 110.0)
	hud_hint.position = Vector2(180.0, 8.0); hud_hint.size = Vector2(vs.x - 180.0 - 196.0, 56.0)
	hud_score.position = Vector2(vs.x - 190.0, 10.0); hud_score.size = Vector2(180.0, 90.0)
	hud_sub.position = Vector2(180.0, vs.y - 8.0 - 40.0); hud_sub.size = Vector2(vs.x - 180.0 - 240.0, 40.0)
	hud_end.position = Vector2(vs.x * 0.5 - 260.0, vs.y * 0.5 - 150.0); hud_end.size = Vector2(520.0, 280.0)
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
func _fallback(kind: String, size: float) -> Node3D:
	var g := Node3D.new()
	var c: Color = _col(String(FB_COLOR.get(kind, "#ffffff")))
	var k: float = size / 2.0
	if kind == "diver":
		_sph(0.5, c, Vector3(1.6, 0.7, 0.8), Vector3.ZERO, g)
		_sph(0.3, _col("#fde68a"), Vector3.ONE, Vector3(0.9, 0.0, 0.0), g)
		_box(Vector3(0.5, 0.08, 0.3), _col("#ff7a93"), Vector3(-1.0, -0.1, 0.0), g)
	elif kind == "crab":
		_sph(0.5, c, Vector3(1.3, 0.6, 1.0), Vector3(0.0, 0.3, 0.0), g)
		_sph(0.2, _col("#f87171"), Vector3.ONE, Vector3(0.65, 0.4, 0.5), g)
		_sph(0.2, _col("#f87171"), Vector3.ONE, Vector3(0.65, 0.4, -0.5), g)
	elif kind == "chest":
		_box(Vector3(1.3, 0.7, 0.9), c, Vector3(0.0, 0.35, 0.0), g)
		_box(Vector3(1.3, 0.3, 0.9), _col("#92400e"), Vector3(0.0, 0.85, 0.0), g)
		_box(Vector3(0.2, 0.3, 0.95), _col("#fcd34d"), Vector3(0.45, 0.75, 0.0), g)
	else:
		_sph(1.0, c, Vector3(1.5, 0.7, 0.7), Vector3.ZERO, g)
		_cone(0.45, 1.0, _mat(c), Vector3(-1.8, 0.0, 0.0), g).rotation.z = -PI / 2.0
		_sph(0.16, _col("#111827"), Vector3.ONE, Vector3(1.0, 0.3, 0.45), g)
	g.scale = Vector3.ONE * (k / 1.5 if kind != "diver" else k / 1.4)
	return g
func _new_ent(kind: String, size: float) -> Ent:
	var e := Ent.new()
	e.kind = kind; e.size = size
	e.node = Node3D.new(); e.node.name = "Ent_" + kind
	add_child(e.node)
	e.wrap = _fallback(kind, size)
	e.node.add_child(e.wrap)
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
		var root: Node3D = n as Node3D; var found: Array = []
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
		var gm: GLTFMesh = metas[g.mesh]; var im: ImporterMesh = gm.mesh
		if im == null:
			continue
		var mi := MeshInstance3D.new()
		mi.mesh = im.get_mesh()
		root.add_child(mi)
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
		mi.set_meta("allow_float", true)
		mi.set_meta("allow_buried", true)
		var bb: AABB = mi.get_aabb(); var xf: Transform3D = inv * mi.global_transform
		for ix in range(2):
			for iy in range(2):
				for iz in range(2):
					var c: Vector3 = xf * (bb.position + Vector3(bb.size.x * float(ix), bb.size.y * float(iy), bb.size.z * float(iz)))
					mn = Vector3(minf(mn.x, c.x), minf(mn.y, c.y), minf(mn.z, c.z))
					mx = Vector3(maxf(mx.x, c.x), maxf(mx.y, c.y), maxf(mx.z, c.z))
	if meshes.size() == 0 or mx.y <= mn.y:
		e.node.remove_child(wrap)
		wrap.free()
		return
	var sz: Vector3 = mx - mn; var k: float = e.size / maxf(maxf(sz.x, sz.y), maxf(sz.z, 0.001))
	inner.position = -(mn + mx) * 0.5; wrap.scale = Vector3.ONE * k
	if e.kind == "crab" or e.kind == "chest":
		wrap.position.y = sz.y * k / 2.0
	e.node.remove_child(e.wrap)
	e.wrap.free()
	e.wrap = wrap; e.anim = _find_ap(model)
	if e.anim != null:
		e.idle_clip = _clip_for(e.anim, ASSET_CLIPS.get(e.kind, ["idle"])); e.act_clip = _clip_for(e.anim, ["activate"])
		if e.idle_clip != "":
			var an: Animation = e.anim.get_animation(e.idle_clip)
			if an != null:
				an.loop_mode = Animation.LOOP_LINEAR
			e.anim.play(e.idle_clip)
func _make_coral(x: float, z: float, b0: float) -> Coral:
	var c := Coral.new()
	c.x = x; c.z = z
	c.bloom = b0; c.done = b0 >= 1.0
	c.ph = rng.randf() * 6.0
	var tints: Array = ["#ff7a93", "#ff9f68", "#f472b6", "#ffb86b", "#c77dff"]
	c.tint = _col(String(tints[corals.size() % tints.size()])); c.node = Node3D.new()
	c.node.position = Vector3(x, 0.0, z)
	world.add_child(c.node)
	c.mat = _mat(Color(0.9, 0.94, 0.93), 0.65)
	for i in range(8):
		var a: float = float(i) / 8.0 * TAU + rng.randf(); var r: float = 0.35 + rng.randf() * 1.0; var h: float = 1.0 + rng.randf() * 1.4
		var cn: MeshInstance3D = _cone(0.34, h, c.mat, Vector3(cos(a) * r, h / 2.0, sin(a) * r), c.node)
		cn.rotation = Vector3((rng.randf() - 0.5) * 0.4, 0.0, (rng.randf() - 0.5) * 0.4)
		var tip := SphereMesh.new()
		tip.radius = 0.2; tip.height = 0.4
		tip.radial_segments = 8; tip.rings = 4
		_mi(tip, c.mat, Vector3(cos(a) * r, h, sin(a) * r), c.node)
	var dm := SphereMesh.new()
	dm.radius = 0.95; dm.height = 1.9
	dm.radial_segments = 12; dm.rings = 6
	var dome: MeshInstance3D = _mi(dm, c.mat, Vector3(0.0, 0.4, 0.0), c.node)
	dome.scale = Vector3(1.0, 0.8, 1.0); c.ring_mat = _glow_mat(Color(0.95, 0.3, 0.45, 0.0), false)
	c.ring_mat.blend_mode = BaseMaterial3D.BLEND_MODE_MIX
	var rm := TorusMesh.new()
	rm.inner_radius = _pf("sanct_radius") - 0.3; rm.outer_radius = _pf("sanct_radius")
	rm.rings = 48; rm.ring_segments = 3
	c.ring = _mi(rm, c.ring_mat, Vector3(x, 0.06, z), world); c.ring.scale = Vector3(1.0, 0.02, 1.0)
	c.bar = Node3D.new(); c.bar.position = Vector3(x, 3.4, z)
	world.add_child(c.bar)
	var bg := QuadMesh.new()
	bg.size = Vector2(2.4, 0.26)
	var bgm: StandardMaterial3D = _glow_mat(Color(0.02, 0.2, 0.23, 0.85), false)
	bgm.blend_mode = BaseMaterial3D.BLEND_MODE_MIX; bgm.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	bgm.no_depth_test = true
	_mi(bg, bgm, Vector3.ZERO, c.bar)
	var fl := QuadMesh.new()
	fl.size = Vector2(2.4, 0.2)
	var flm: StandardMaterial3D = _glow_mat(Color(1.0, 0.48, 0.58, 1.0), false)
	flm.blend_mode = BaseMaterial3D.BLEND_MODE_MIX; flm.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	flm.no_depth_test = true; c.fill = _mi(fl, flm, Vector3.ZERO, c.bar)
	c.bar.visible = false
	corals.append(c)
	return c
func _make_gate(d: Array) -> void:
	var g := Gate.new()
	g.cx = float(d[0]); g.cz = float(d[1])
	g.hx = float(d[2]); g.hz = float(d[3])
	g.dir = int(d[4]); g.node = Node3D.new()
	g.node.position = Vector3(g.cx, 0.0, g.cz)
	world.add_child(g.node)
	var pm := PlaneMesh.new()
	pm.size = Vector2(g.hx * 2.0, g.hz * 2.0)
	var zm: StandardMaterial3D = _glow_mat(Color(0.7, 0.98, 1.0, 0.22), false)
	zm.blend_mode = BaseMaterial3D.BLEND_MODE_MIX
	_mi(pm, zm, Vector3(0.0, 0.05, 0.0), g.node)
	var post := CylinderMesh.new()
	post.top_radius = 0.55; post.bottom_radius = 0.7
	post.height = 1.4
	var pmat: StandardMaterial3D = _mat(_col("#0e7490"))
	pmat.emission_enabled = true
	pmat.emission = _col("#0e7490")
	pmat.emission_energy_multiplier = 0.5
	_mi(post, pmat, Vector3(0.0, 0.7, 0.0), g.node)
	g.arrow = Node3D.new(); g.arrow.position = Vector3(0.0, 1.9, 0.0)
	g.node.add_child(g.arrow)
	var am: StandardMaterial3D = _mat(_col("#fff3b0"), 0.5)
	am.emission_enabled = true
	am.emission = _col("#ffd166")
	am.emission_energy_multiplier = 0.7
	var sh := BoxMesh.new()
	sh.size = Vector3(2.0, 0.28, 0.45)
	_mi(sh, am, Vector3(0.3, 0.0, 0.0), g.arrow)
	var hd: MeshInstance3D = _cone(0.6, 1.1, am, Vector3(1.7, 0.0, 0.0), g.arrow)
	hd.rotation.z = -PI / 2.0
	var rr := TorusMesh.new()
	rr.inner_radius = _pf("gate_reach") - 0.15; rr.outer_radius = _pf("gate_reach")
	rr.rings = 40; rr.ring_segments = 3
	g.reach = _mi(rr, _glow_mat(Color(1.0, 0.88, 0.54, 0.7), false), Vector3(0.0, 0.07, 0.0), g.node)
	g.reach.scale = Vector3(1.0, 0.02, 1.0); g.reach.visible = false
	var bm := SphereMesh.new()
	bm.radius = 0.18; bm.height = 0.36
	bm.radial_segments = 6; bm.rings = 3
	var bmat: StandardMaterial3D = _glow_mat(Color(0.8, 1.0, 1.0, 0.85), false)
	for i in range(18):
		var px: float = (rng.randf() * 2.0 - 1.0) * g.hx; var pz: float = (rng.randf() * 2.0 - 1.0) * g.hz; var py: float = 0.5 + rng.randf() * 1.2
		var mi: MeshInstance3D = _mi(bm, bmat, Vector3(px, py, pz), g.node)
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		g.parts.append(mi)
		g.ppos.append(Vector2(px, pz))
	g.ang = -atan2((DIRS[g.dir] as Vector2).y, (DIRS[g.dir] as Vector2).x); g.arrow.rotation.y = g.ang
	gates.append(g)
func _make_friend(kind: String, x: float, z: float) -> void:
	var K: Dictionary = P.get("kinds", {}).get(kind, {}); var e: Ent = _new_ent(kind, float(K.get("size", 1.5)))
	e.node.reparent(world, false)
	e.x = x; e.z = z
	e.face = rng.randf() * TAU; e.ph = rng.randf() * 6.0
	e.speed = float(K.get("speed", 2.0)); e.sus = float(K.get("sus", 1.0))
	e.hy = float(K.get("y", 1.2)); e.pts = int(K.get("pts", 250))
	var sm := _disc_mesh(e.size * 0.4)
	e.shadow = _mi(sm, _glow_mat(Color(0.04, 0.33, 0.38, 0.28), false), Vector3(x, 0.04, z), world)
	(e.shadow.material_override as StandardMaterial3D).blend_mode = BaseMaterial3D.BLEND_MODE_MIX
	e.shadow.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_dress(e)
	friends.append(e)
func _disc_mesh(r: float) -> Mesh:
	var cm := CylinderMesh.new()
	cm.top_radius = r; cm.bottom_radius = r
	cm.height = 0.02; cm.radial_segments = 16
	cm.rings = 1
	return cm
func _load_level(i: int) -> void:
	var lv: Array = P.get("levels", [])
	L_def = lv[i]; lvl = i
	corals.clear()
	gates.clear()
	friends.clear()
	crab_near = null
	if world != null:
		remove_child(world)
		world.free()
	world = Node3D.new(); world.name = "LevelWorld"
	add_child(world)
	L_t = 0.0; L_left = float(L_def.get("time", 120.0))
	L_sheltered = 0; L_swept = 0
	L_blooms = 0; L_bonus = 0
	L_quota = int(L_def.get("quota", 4))
	var fl: Array = L_def.get("friends", [])
	L_slack = fl.size() - L_quota
	for c in L_def.get("corals", []):
		var ca: Array = c
		_make_coral(float(ca[0]), float(ca[1]), float(ca[2]))
	for g in L_def.get("gates", []):
		_make_gate(g)
	for f in fl:
		var fa: Array = f
		_make_friend(String(fa[0]), float(fa[1]), float(fa[2]))
	chest = _new_ent("chest", 1.9)
	chest.node.reparent(world, false)
	_dress(chest)
	chest.node.visible = false
	var cd: Array = L_def.get("chest", [0.0, 0.0, 30.0])
	chest_x = float(cd[0]); chest_z = float(cd[1])
	chest_at = float(cd[2]); chest_state = "wait"
	chest_t = 0.0
	_place_players(-18.0, 0.0, -16.0, 3.0)
	if i > 0:
		frags = mini(int(_pf("frag_max")), frags + 1)
	hint_idx = (i * 2) % (P.get("hints", [""]) as Array).size()
	_set_hint("Level " + str(i + 1) + ": " + String(L_def.get("name", "")) + " - shelter " + str(L_quota) + " friends in blooming coral!", 5.0)
func _place_players(dx: float, dz: float, cx: float, cz: float) -> void:
	var rd: float = _pf("diver_radius")
	diver_body.position = Vector3(dx, rd + 0.02, dz); diver_body.velocity = Vector3.ZERO
	crab_body.position = Vector3(cx, 0.62, cz); crab_body.velocity = Vector3.ZERO
	diver.x = dx; diver.z = dz
	diver.vx = 0.0; diver.vz = 0.0
	crab.x = cx; crab.z = cz
	crab.vx = 0.0; crab.vz = 0.0
func _start_game() -> void:
	score = 0; combo = 0
	combo_t = 0.0; frags = int(_pf("frag_start"))
	end_t = 0.0; phase = "intro"
	intro_t = 0.0; hud_end.text = ""
	hud_end.visible = false
	_load_level(0)
	_set_hint("Healthy coral hosts more fish! P1 tends coral, P2 turns currents.", 6.0)
func _start_play() -> void:
	if phase != "intro":
		return
	phase = "play"
	_voice("guide_coop_join")
func _set_hint(h: String, secs: float) -> void:
	hint_text = h; hint_t = secs
func _sfx_release() -> void:
	if sfx == null:
		return
	sfx.set_process(false)
	var sp: Variant = sfx.get("_player")
	if sp is AudioStreamPlayer:
		(sp as AudioStreamPlayer).stop()
		(sp as AudioStreamPlayer).stream = null
	remove_child(sfx)
	sfx.free()
	sfx = null
func _sfx(kind: String) -> void:
	if DisplayServer.get_name() == "headless":
		return
	if sfx == null and sfx_script is GDScript:
		var inst: Variant = (sfx_script as GDScript).new()
		if inst is Node:
			sfx = inst as Node
			add_child(sfx)
	sfx_life = 0.5
	if sfx != null and sfx.has_method("play_sfx"):
		var map: Dictionary = {"tend": "coin", "bloom": "victory", "shelter": "coin", "turn": "bank", "plant": "jump", "chest": "victory", "swept": "bump", "clear": "victory", "win": "victory", "lose": "bump"}
		sfx.call("play_sfx", String(map.get(kind, "coin")))
func _voice(clip: String) -> void:
	if DisplayServer.get_name() == "headless":
		return
	var now: float = float(Time.get_ticks_msec()) / 1000.0
	if voice_at.has(clip) and now - float(voice_at[clip]) < 4.0:
		return
	var path: String = "res://voices/godot_vorbis/" + clip + ".ogg"
	if not FileAccess.file_exists(path) or voice_player == null:
		return
	var stream: AudioStream = AudioStreamOggVorbis.load_from_file(ProjectSettings.globalize_path(path))
	if stream == null:
		return
	voice_at[clip] = now; voice_player.stream = stream
	voice_player.play()
func _burst(x: float, y: float, z: float, c: Color, n: int, sc: float) -> void:
	for i in range(n):
		fx_head = (fx_head + 1) % fx_nodes.size()
		var k: int = fx_head; var a: float = rng.randf() * TAU; var s: float = 1.5 + rng.randf() * 3.0
		fx_vel[k] = Vector3(cos(a) * s, 1.0 + rng.randf() * 3.0, sin(a) * s); fx_t[k] = 0.0
		fx_life[k] = 0.7 + rng.randf() * 0.4; fx_sc[k] = sc * (0.6 + rng.randf() * 0.8)
		(fx_mats[k] as StandardMaterial3D).albedo_color = Color(c.r, c.g, c.b, 1.0)
		var nd: MeshInstance3D = fx_nodes[k]
		nd.position = Vector3(x, y, z); nd.visible = true
func _upd_fx(dt: float) -> void:
	for k in range(fx_nodes.size()):
		var nd: MeshInstance3D = fx_nodes[k]
		if not nd.visible:
			continue
		fx_t[k] = float(fx_t[k]) + dt
		var u: float = float(fx_t[k]) / float(fx_life[k])
		if u >= 1.0:
			nd.visible = false
			continue
		var v: Vector3 = fx_vel[k]
		nd.position += v * dt; v.y -= 3.0 * dt
		fx_vel[k] = v; nd.scale = Vector3.ONE * float(fx_sc[k]) * (1.0 - u * 0.6)
		var m: StandardMaterial3D = fx_mats[k]
		m.albedo_color.a = 1.0 - u * u
	for p in pops:
		var pd: Dictionary = p; var lb: Label3D = pd["n"]
		pd["t"] = float(pd["t"]) + dt
		if float(pd["t"]) > 1.3:
			lb.visible = false
		else:
			lb.visible = true; lb.position = Vector3(float(pd["x"]), float(pd["y"]) + float(pd["t"]) * 1.2, float(pd["z"]))
			lb.modulate.a = 1.0 - float(pd["t"]) / 1.3
func _pop(txt: String, x: float, y: float, z: float, c: Color) -> void:
	pop_head = (pop_head + 1) % pops.size()
	var pd: Dictionary = pops[pop_head]; var lb: Label3D = pd["n"]
	lb.text = txt; lb.modulate = c
	lb.outline_modulate = Color(0.02, 0.2, 0.24); pd["t"] = 0.0
	pd["x"] = x; pd["y"] = y
	pd["z"] = z; lb.position = Vector3(x, y, z)
	lb.visible = true
func _combo_mult() -> int:
	return mini(int(_pf("combo_max")), 1 + int(floor(float(combo) / 2.0)))
func _award(base: int, x: float, z: float, c: Color) -> void:
	combo += 1; combo_t = _pf("combo_window")
	var pts: int = base * _combo_mult()
	score += pts
	_pop("+" + str(pts), x, 2.6, z, c)
func _on_bloom(c: Coral) -> void:
	c.done = true; L_blooms += 1
	c.flash = 1.0
	_award(int(_pf("bloom_points")), c.x, c.z, _col("#ffd1dc"))
	_burst(c.x, 2.0, c.z, c.tint, 18, 1.6)
	_sfx("bloom")
	frags = mini(int(_pf("frag_max")), frags + int(_pf("frag_per_bloom")))
	if L_blooms % 2 == 1:
		_set_hint("A new coral bloomed! Healthy coral hosts more fish.", 3.5)
	else:
		_set_hint("Color is back! Friends will swim over to shelter here.", 3.5)
func _on_shelter(f: Ent, c: Coral) -> void:
	f.safe = true; f.coral = c
	f.flash = 1.0; L_sheltered += 1
	f.ang = atan2(f.z - c.z, f.x - c.x); f.orbit = 1.8 + rng.randf() * 1.8
	_award(f.pts, f.x, f.z, _col("#a7f3d0"))
	_burst(f.x, 2.0, f.z, _col("#fff3b0"), 14, 1.3)
	_sfx("shelter")
	if L_sheltered == 1:
		_set_hint("Sheltered! Fish keep coral clean and make nearby coral heal faster.", 4.0)
	_voice("guide_celebrate" if L_sheltered >= L_quota else "guide_follow")
func _on_swept(f: Ent) -> void:
	f.gone = true; L_swept += 1
	combo = 0; shake = 0.5
	f.node.visible = false; f.shadow.visible = false
	_pop("Swept away!", clampf(f.x, -HW, HW), 2.0, clampf(f.z, -HD, HD), _col("#fecaca"))
	_sfx("swept")
	_voice("race_bump")
	_set_hint("Oh no! A friend was swept away. Crab: turn the current!", 3.5)
func _read_inputs() -> void:
	var l: bool = Input.is_key_pressed(KEY_A) or (Input.is_action_pressed("move_left") and not Input.is_key_pressed(KEY_LEFT))
	var r: bool = Input.is_key_pressed(KEY_D) or (Input.is_action_pressed("move_right") and not Input.is_key_pressed(KEY_RIGHT))
	var u: bool = Input.is_key_pressed(KEY_W) or (Input.is_action_pressed("move_forward") and not Input.is_key_pressed(KEY_UP))
	var dn: bool = Input.is_key_pressed(KEY_S) or (Input.is_action_pressed("move_back") and not Input.is_key_pressed(KEY_DOWN))
	var enter: bool = Input.is_key_pressed(KEY_ENTER) or Input.is_key_pressed(KEY_KP_ENTER)
	p1x = (1.0 if r else 0.0) - (1.0 if l else 0.0); p1z = (1.0 if dn else 0.0) - (1.0 if u else 0.0)
	p1a = Input.is_key_pressed(KEY_SPACE) or (Input.is_action_pressed("jump") and not enter)
	p2x = (1.0 if Input.is_key_pressed(KEY_RIGHT) else 0.0) - (1.0 if Input.is_key_pressed(KEY_LEFT) else 0.0)
	p2z = (1.0 if Input.is_key_pressed(KEY_DOWN) else 0.0) - (1.0 if Input.is_key_pressed(KEY_UP) else 0.0); p2a = enter
	for dev in Input.get_connected_joypads():
		var di: int = int(dev); var ax: float = Input.get_joy_axis(di, JOY_AXIS_LEFT_X); var ay: float = Input.get_joy_axis(di, JOY_AXIS_LEFT_Y)
		if absf(ax) < 0.2:
			ax = 0.0
		if absf(ay) < 0.2:
			ay = 0.0
		if Input.is_joy_button_pressed(di, JOY_BUTTON_DPAD_LEFT):
			ax -= 1.0
		if Input.is_joy_button_pressed(di, JOY_BUTTON_DPAD_RIGHT):
			ax += 1.0
		if Input.is_joy_button_pressed(di, JOY_BUTTON_DPAD_UP):
			ay -= 1.0
		if Input.is_joy_button_pressed(di, JOY_BUTTON_DPAD_DOWN):
			ay += 1.0
		var a_btn: bool = Input.is_joy_button_pressed(di, JOY_BUTTON_A)
		if di % 2 == 0:
			p1x = clampf(p1x + ax, -1.0, 1.0); p1z = clampf(p1z + ay, -1.0, 1.0)
			p1a = p1a or a_btn
		else:
			p2x = clampf(p2x + ax, -1.0, 1.0); p2z = clampf(p2z + ay, -1.0, 1.0)
			p2a = p2a or a_btn
	if p1x != 0.0 or p1z != 0.0 or p1a:
		seen_p1 = true; last_h1 = t
	if p2x != 0.0 or p2z != 0.0 or p2a:
		seen_p2 = true; last_h2 = t
	var tab_now: bool = Input.is_key_pressed(KEY_TAB)
	if tab_now and not tab_prev:
		ai_on = not ai_on
		_set_hint("AI buddy " + ("ON: it plays whoever is missing" if ai_on else "off"), 2.5)
	tab_prev = tab_now
	var r_now: bool = Input.is_key_pressed(KEY_R)
	if r_now and not r_prev:
		_start_game()
	r_prev = r_now
func _near_coral(x: float, z: float, flt: String, max_d: float) -> Coral:
	var best_c: Coral = null; var bd: float = 1e9
	for cc in corals:
		var c: Coral = cc
		if flt == "bleached" and c.bloom >= 1.0:
			continue
		if flt == "free" and (c.bloom < 1.0 or c.count >= int(_pf("sanct_cap"))):
			continue
		var d: float = Vector2(x - c.x, z - c.z).length()
		if d < bd and d < max_d:
			bd = d; best_c = c
	return best_c
func _sanct_for(f: Ent) -> Coral:
	var c: Coral = _near_coral(f.x, f.z, "free", 1e9)
	if c == null:
		c = _near_coral(f.x, f.z, "bleached", 1e9)
	return c
func _steer(fx: float, fz: float, tx: float, tz: float, stop: float) -> Vector2:
	var d: Vector2 = Vector2(tx - fx, tz - fz)
	if d.length() < stop:
		return Vector2.ZERO
	return d.normalized()
func _ai_diver() -> Vector3:
	var tgt: Coral = null; var bw: float = 1e9
	for cc in corals:
		var c: Coral = cc
		if c.bloom >= 1.0:
			continue
		var w: float = Vector2(diver.x - c.x, diver.z - c.z).length()
		for ff in friends:
			var f: Ent = ff
			if not f.safe and not f.gone and Vector2(f.x - c.x, f.z - c.z).length() < _pf("sanct_radius") + 4.0:
				w -= 3.0
		if w < bw:
			bw = w; tgt = c
	if chest_state == "ready" and Vector2(diver.x - chest_x, diver.z - chest_z).length() < 14.0:
		var m0: Vector2 = _steer(diver.x, diver.z, chest_x, chest_z, 0.3)
		return Vector3(m0.x, m0.y, 0.0)
	if tgt != null:
		var dd: float = Vector2(diver.x - tgt.x, diver.z - tgt.z).length()
		if dd > _pf("tend_radius") * 0.7:
			var m1: Vector2 = _steer(diver.x, diver.z, tgt.x, tgt.z, 0.2)
			return Vector3(m1.x, m1.y, 0.0)
		return Vector3(0.0, 0.0, 1.0)
	var fr: Ent = null; var fd: float = 1e9
	for ff2 in friends:
		var f2: Ent = ff2
		if f2.safe or f2.gone:
			continue
		var q: float = Vector2(diver.x - f2.x, diver.z - f2.z).length()
		if q < fd:
			fd = q; fr = f2
	if fr != null:
		if fd > 3.2:
			var m2: Vector2 = _steer(diver.x, diver.z, fr.x, fr.z, 0.2)
			return Vector3(m2.x, m2.y, 0.0)
		var sc: Coral = _sanct_for(fr)
		if sc != null:
			var m3: Vector2 = _steer(diver.x, diver.z, sc.x, sc.z, 0.5)
			return Vector3(m3.x, m3.y, 0.0)
	return Vector3.ZERO
func _best_gate_dir(g: Gate) -> int:
	var sc: Array = [0.0, 0.0, 0.0, 0.0]; var n: int = 0
	for ff in friends:
		var f: Ent = ff
		if f.safe or f.gone or absf(f.x - g.cx) > g.hx + 1.5 or absf(f.z - g.cz) > g.hz + 1.5:
			continue
		var c: Coral = _sanct_for(f)
		if c == null:
			continue
		var dx: float = c.x - f.x; var dz: float = c.z - f.z; var dl: float = maxf(0.01, sqrt(dx * dx + dz * dz))
		n += 1
		for k in range(4):
			var dv: Vector2 = DIRS[k]
			sc[k] = float(sc[k]) + (dv.x * dx + dv.y * dz) / dl
	if n == 0:
		return -1
	var bk: int = 0
	for k2 in range(1, 4):
		if float(sc[k2]) > float(sc[bk]):
			bk = k2
	return bk
func _ai_crab() -> Vector3:
	var need: Gate = null; var nd: float = 1e9
	for gg in gates:
		var g: Gate = gg; var b: int = _best_gate_dir(g)
		if b < 0 or b == g.dir:
			continue
		var dd: float = Vector2(crab.x - g.cx, crab.z - g.cz).length()
		if dd < nd:
			nd = dd; need = g
	var can_act: float = 1.0 if cd_crab <= 0.0 else 0.0
	if need != null:
		if nd > _pf("gate_reach") * 0.6:
			var m: Vector2 = _steer(crab.x, crab.z, need.cx, need.cz, 0.2)
			return Vector3(m.x, m.y, 0.0)
		return Vector3(0.0, 0.0, can_act)
	if frags > 0 and corals.size() < int(_pf("coral_cap")):
		var fr: Ent = null; var fd: float = 1e9
		for ff in friends:
			var f: Ent = ff
			if f.safe or f.gone:
				continue
			var q: float = Vector2(crab.x - f.x, crab.z - f.z).length()
			if q < fd:
				fd = q; fr = f
		if fr != null:
			var sx: float = fr.x * 0.8; var sz: float = fr.z * 0.8; var ok: bool = _near_coral(sx, sz, "any", _pf("plant_gap")) == null
			for gg2 in gates:
				var g2: Gate = gg2
				if Vector2(sx - g2.cx, sz - g2.cz).length() < _pf("gate_reach") + 0.5:
					ok = false
			if ok:
				if Vector2(crab.x - sx, crab.z - sz).length() > 0.8:
					var m2: Vector2 = _steer(crab.x, crab.z, sx, sz, 0.2)
					return Vector3(m2.x, m2.y, 0.0)
				return Vector3(0.0, 0.0, can_act)
	var m3: Vector2 = _steer(crab.x, crab.z, 0.0, 6.0, 1.5)
	return Vector3(m3.x * 0.5, m3.y * 0.5, 0.0)
func _current_at(x: float, z: float, ramp: float) -> Vector2:
	var v: Vector2 = Vector2.ZERO
	for gg in gates:
		var g: Gate = gg
		if absf(x - g.cx) <= g.hx and absf(z - g.cz) <= g.hz:
			v += DIRS[g.dir] as Vector2
	return v * (_pf("current_strength") * ramp)
func _plant_coral() -> void:
	if frags <= 0 or corals.size() >= int(_pf("coral_cap")):
		return
	if _near_coral(crab.x, crab.z, "any", _pf("plant_gap")) != null:
		_pop("Too close!", crab.x, 2.0, crab.z, Color(1, 1, 1))
		return
	if absf(crab.x) > HW - 2.0 or absf(crab.z) > HD - 1.5:
		return
	frags -= 1
	var c: Coral = _make_coral(crab.x, crab.z, _pf("plant_bloom"))
	_burst(c.x, 1.0, c.z, _col("#fff3b0"), 10, 1.2)
	_sfx("plant")
	_pop("Planted!", c.x, 2.0, c.z, _col("#d9f99d"))
	_set_hint("You planted a coral fragment! Ask the diver to tend it.", 3.0)
func _turn_face(e: Ent, vx: float, vz: float, dt: float) -> void:
	if absf(vx) + absf(vz) > 0.8:
		var d: float = atan2(vz, vx) - e.face
		while d > PI:
			d -= TAU
		while d < -PI:
			d += TAU
		e.face += d * minf(1.0, dt * 9.0)
func _upd_diver(dt: float, ix: float, iz: float, act: bool, ramp: float) -> void:
	var k: float = 1.0 - exp(-_pf("diver_accel") * dt); var l: float = sqrt(ix * ix + iz * iz); var s: float = 1.0 / l if l > 1.0 else 1.0
	diver.vx += (ix * s * _pf("diver_speed") - diver.vx) * k; diver.vz += (iz * s * _pf("diver_speed") - diver.vz) * k
	var cur: Vector2 = _current_at(diver.x, diver.z, ramp); var ck: float = _pf("diver_current_k")
	diver_body.velocity = Vector3(diver.vx + cur.x * ck, 0.0, diver.vz + cur.y * ck)
	diver_body.move_and_slide()
	var bp: Vector3 = diver_body.position
	bp.x = clampf(bp.x, -HW + 1.0, HW - 1.0); bp.z = clampf(bp.z, -HD + 1.0, HD - 1.0)
	bp.y = _pf("diver_radius") + 0.02; diver_body.position = bp
	diver.x = bp.x; diver.z = bp.z
	_turn_face(diver, diver.vx, diver.vz, dt)
	diver.tending = false
	if act:
		var c: Coral = _near_coral(diver.x, diver.z, "bleached", _pf("tend_radius"))
		if c != null:
			diver.tending = true; c.bloom = minf(1.0, c.bloom + _pf("tend_rate") * (1.0 + _pf("symb_bonus") * float(c.count)) * dt)
			if rng.randf() < dt * 8.0:
				_burst(c.x + (rng.randf() - 0.5) * 2.0, 1.4, c.z + (rng.randf() - 0.5) * 2.0, c.tint, 1, 0.7)
				_sfx("tend")
			if c.bloom >= 1.0 and not c.done:
				_on_bloom(c)
	if chest_state == "ready" and Vector2(diver.x - chest_x, diver.z - chest_z).length() < _pf("chest_radius"):
		chest_state = "open"; chest_t = 0.0
		frags = mini(int(_pf("frag_max")), frags + int(_pf("chest_frags")))
		if chest.anim != null and chest.act_clip != "":
			chest.anim.play(chest.act_clip)
		_award(int(_pf("chest_points")), chest_x, chest_z, _col("#fde68a"))
		_burst(chest_x, 1.5, chest_z, _col("#fde047"), 22, 1.8)
		_sfx("chest")
		_set_hint("Treasure chest! +" + str(int(_pf("chest_frags"))) + " coral fragments for the crab to plant.", 4.0)
func _upd_crab(dt: float, ix: float, iz: float, act: bool) -> void:
	var k: float = 1.0 - exp(-9.0 * dt); var l: float = sqrt(ix * ix + iz * iz); var s: float = 1.0 / l if l > 1.0 else 1.0
	crab.vx += (ix * s * _pf("crab_speed") - crab.vx) * k; crab.vz += (iz * s * _pf("crab_speed") - crab.vz) * k
	crab_body.velocity = Vector3(crab.vx, 0.0, crab.vz)
	crab_body.move_and_slide()
	var bp: Vector3 = crab_body.position
	bp.x = clampf(bp.x, -HW + 1.0, HW - 1.0); bp.z = clampf(bp.z, -HD + 1.0, HD - 1.0)
	bp.y = 0.62; crab_body.position = bp
	crab.x = bp.x; crab.z = bp.z
	_turn_face(crab, crab.vx, crab.vz, dt)
	var g: Gate = null; var gd: float = 1e9
	for gg in gates:
		var q: Gate = gg; var d: float = Vector2(crab.x - q.cx, crab.z - q.cz).length()
		if d < _pf("gate_reach") and d < gd:
			gd = d; g = q
	crab_near = g; cd_crab = maxf(0.0, cd_crab - dt)
	var edge: bool = act and not act2_prev
	act2_prev = act
	if edge and cd_crab <= 0.0:
		cd_crab = _pf("act_cd")
		if g != null:
			g.dir = (g.dir + 1) % 4
			_sfx("turn")
			_burst(g.cx, 2.0, g.cz, _col("#ffe08a"), 8, 1.0)
			_pop("Current turned", g.cx, 2.8, g.cz, _col("#fff3b0"))
			if not turned:
				turned = true
				_set_hint("Nice! Currents carry food and fish. Point them at a blooming coral.", 3.5)
		else:
			_plant_coral()
func _upd_friends(dt: float, ramp: float) -> void:
	for cc in corals:
		(cc as Coral).count = 0
	for ff in friends:
		var f0: Ent = ff
		if f0.safe and not f0.gone:
			f0.coral.count += 1
	var cap: int = int(_pf("sanct_cap"))
	for ff2 in friends:
		var f: Ent = ff2
		if f.gone:
			continue
		if f.safe:
			f.ang += dt * (0.5 + 0.1 * fmod(f.ph, 3.0))
			var tx: float = f.coral.x + cos(f.ang) * f.orbit; var tz: float = f.coral.z + sin(f.ang) * f.orbit; var kk0: float = minf(1.0, dt * 3.0)
			var ox: float = f.x; var oz: float = f.z
			f.x += (tx - f.x) * kk0; f.z += (tz - f.z) * kk0
			f.vx = (f.x - ox) / maxf(dt, 0.001); f.vz = (f.z - oz) / maxf(dt, 0.001)
			f.cur = Vector2.ZERO; f.flash = maxf(0.0, f.flash - dt)
			continue
		var dx: float = sin(t * 0.7 + f.ph) * _pf("wander"); var dz: float = cos(t * 0.9 + f.ph * 1.3) * _pf("wander")
		var sc: Coral = _near_coral(f.x, f.z, "free", _pf("seek_radius"))
		if sc != null:
			var d: float = maxf(0.01, Vector2(f.x - sc.x, f.z - sc.z).length())
			dx += (sc.x - f.x) / d * _pf("seek_pull"); dz += (sc.z - f.z) / d * _pf("seek_pull")
		var dd: float = Vector2(f.x - diver.x, f.z - diver.z).length()
		if dd < _pf("call_radius") and dd > 2.4:
			dx += (diver.x - f.x) / dd * _pf("call_pull"); dz += (diver.z - f.z) / dd * _pf("call_pull")
		if f.x > HW - 2.0:
			dx -= _pf("wall_push")
		if f.x < -HW + 2.0:
			dx += _pf("wall_push")
		if f.z > HD - 2.0:
			dz -= _pf("wall_push")
		if f.z < -HD + 2.0:
			dz += _pf("wall_push")
		var dl: float = sqrt(dx * dx + dz * dz)
		if dl > 1.0:
			dx /= dl; dz /= dl
		var kk: float = 1.0 - exp(-_pf("friend_drag") * dt)
		f.vx += (dx * f.speed - f.vx) * kk; f.vz += (dz * f.speed - f.vz) * kk
		f.cur = _current_at(f.x, f.z, ramp) * f.sus; f.x += (f.vx + f.cur.x) * dt
		f.z += (f.vz + f.cur.y) * dt
		if absf(f.x) > HW + 1.5 or absf(f.z) > HD + 1.5:
			_on_swept(f)
			continue
		var c: Coral = _near_coral(f.x, f.z, "free", _pf("sanct_radius"))
		if c != null and c.count < cap:
			c.count += 1
			_on_shelter(f, c)
	for cc2 in corals:
		var c2: Coral = cc2
		if c2.bloom >= 1.0 or c2.count > 0:
			continue
		var h: int = 0
		for oo in corals:
			var o: Coral = oo
			if o.bloom >= 1.0 and o.count > 0 and Vector2(c2.x - o.x, c2.z - o.z).length() < _pf("spread_radius"):
				h += o.count
		if h > 0:
			c2.bloom = minf(1.0, c2.bloom + _pf("spread_rate") * float(h) * dt)
			if c2.bloom >= 1.0 and not c2.done:
				_on_bloom(c2)
func _upd_chest(dt: float) -> void:
	if chest_state == "wait" and L_t >= chest_at:
		chest_state = "ready"; chest.node.visible = true
		chest.node.position = Vector3(chest_x, 0.0, chest_z)
		_burst(chest_x, 1.5, chest_z, _col("#fde047"), 12, 1.4)
		_pop("Treasure!", chest_x, 2.8, chest_z, _col("#fde68a"))
		_set_hint("A treasure chest appeared! Diver, swim over to open it.", 4.0)
	elif chest_state == "open":
		chest_t += dt
		if chest_t > _pf("chest_stay"):
			chest_state = "done"; chest.node.visible = false
func _end_level() -> void:
	phase = "clear"; end_t = 0.0
	var nb: int = 0
	for cc in corals:
		if (cc as Coral).bloom >= 1.0:
			nb += 1
	L_bonus = int(floor(L_left)) * int(_pf("time_bonus")) + nb * int(_pf("coral_bonus")); score += L_bonus
	_sfx("clear")
	_voice("guide_celebrate")
	shake = 0.3; best = maxi(best, score)
	_show_end("clear")
func _end_game(win: bool) -> void:
	phase = "win" if win else "lose"; end_t = 0.0
	best = maxi(best, score)
	_sfx("win" if win else "lose")
	_voice("guide_party_win" if win else "race_behind")
	_show_end("win" if win else "lose")
func _show_end(kind: String) -> void:
	var s: String = ""
	if kind == "clear":
		s = "Reef Restored!\nLevel " + str(lvl + 1) + ": " + String(L_def.get("name", "")) + " complete\nBonus +" + str(L_bonus) + "  Score " + str(score) + "\nNext reef coming up..."
	elif kind == "win":
		s = "Living Reef Saved!\nAll three reefs are blooming and full of friends.\nScore " + str(score) + "  Best " + str(best) + "\nPress R or Enter to play again"
	else:
		s = "Reef Needs Another Try\n" + ("Too many friends were swept away." if L_swept > L_slack else "Time ran out before enough friends found shelter.") + "\nScore " + str(score) + "  Best " + str(best) + "\nPress R or Enter to try again"
	hud_end.text = s; hud_end.visible = s != ""
func _physics_process(delta: float) -> void:
	var dt: float = minf(delta, 0.05)
	if sfx_life > 0.0:
		sfx_life -= dt
		if sfx_life <= 0.0:
			_sfx_release()
	_step(dt)
	_visuals(dt)
	_update_hud(dt)
func _step(dt: float) -> void:
	t += dt
	if hint_t > 0.0:
		hint_t -= dt
	_read_inputs()
	var any_in: bool = p1x != 0.0 or p1z != 0.0 or p1a or p2x != 0.0 or p2z != 0.0 or p2a
	if phase == "intro":
		intro_t += dt
		if intro_t > _pf("intro_auto") or any_in:
			_start_play()
	if phase == "intro":
		return
	if phase != "play":
		end_t += dt
		if phase == "clear" and end_t > _pf("clear_pause"):
			hud_end.text = ""; hud_end.visible = false
			_load_level(lvl + 1)
			phase = "play"
		if (phase == "win" or phase == "lose") and end_t > 1.2 and (p1a or p2a):
			_start_game()
			return
	var c1x: float = p1x; var c1z: float = p1z; var c1a: bool = p1a; var c2x: float = p2x
	var c2z: float = p2z; var c2a: bool = p2a
	if ai_on and phase == "play":
		var role: String = ""
		if t - last_h1 > 1.5:
			var v1: Vector3 = _ai_diver()
			c1x = v1.x; c1z = v1.y
			c1a = v1.z > 0.5; role += "P1 "
		if t - last_h2 > 1.5:
			var v2: Vector3 = _ai_crab()
			c2x = v2.x; c2z = v2.y
			c2a = v2.z > 0.5; role += "P2"
		ai_role = role.strip_edges() if role != "" else "standby"
	var ramp: float = clampf((L_t - _pf("current_grace")) / _pf("current_ramp"), 0.0, 1.0)
	if phase == "play":
		L_t += dt; L_left -= dt
		combo_t -= dt
		if combo_t <= 0.0:
			combo = 0
	_upd_diver(dt, c1x, c1z, c1a, ramp)
	_upd_crab(dt, c2x, c2z, c2a)
	_upd_friends(dt, ramp)
	_upd_chest(dt)
	if phase == "play":
		if L_sheltered >= L_quota:
			if lvl >= (P.get("levels", []) as Array).size() - 1:
				L_bonus = int(floor(L_left)) * int(_pf("time_bonus")); score += L_bonus
				_end_game(true)
			else:
				_end_level()
		elif L_swept > L_slack or L_left <= 0.0:
			L_left = maxf(0.0, L_left)
			_end_game(false)
func _visuals(dt: float) -> void:
	for cc in corals:
		var c: Coral = cc; var b: float = clampf(c.bloom, 0.0, 1.0)
		c.mat.albedo_color = Color(0.9, 0.94, 0.93).lerp(c.tint, b); c.mat.emission_enabled = true
		c.mat.emission = c.tint
		c.mat.emission_energy_multiplier = (0.18 + 0.1 * sin(t * 3.0 + c.ph) + c.flash * 0.5) if c.bloom >= 1.0 else b * 0.06
		c.flash = maxf(0.0, c.flash - dt * 1.5)
		var sc: float = 0.78 + 0.32 * b + ((0.03 * sin(t * 2.0 + c.ph)) if c.bloom >= 1.0 else 0.0)
		c.node.scale = Vector3.ONE * sc; c.ring_mat.albedo_color.a = (0.55 + 0.2 * sin(t * 2.5 + c.ph)) if c.bloom >= 1.0 else 0.0
		c.ring.visible = c.bloom >= 1.0
		var show_bar: bool = c.bloom > 0.0 and c.bloom < 1.0
		c.bar.visible = show_bar
		if show_bar:
			c.fill.scale.x = maxf(0.001, c.bloom); c.fill.position.x = -1.2 * (1.0 - c.bloom)
	for gg in gates:
		var g: Gate = gg; var dv: Vector2 = DIRS[g.dir]; var want: float = -atan2(dv.y, dv.x); var d: float = want - g.ang
		while d > PI:
			d -= TAU
		while d < -PI:
			d += TAU
		g.ang += d * minf(1.0, dt * 8.0); g.arrow.rotation.y = g.ang
		g.arrow.position.y = 1.9 + 0.12 * sin(t * 3.0); g.reach.visible = crab_near == g
		var sp: float = (2.2 + _pf("current_strength")) * dt
		for i in range(g.parts.size()):
			var pp: Vector2 = g.ppos[i]
			pp += dv * sp
			if pp.x > g.hx:
				pp.x -= g.hx * 2.0
			if pp.x < -g.hx:
				pp.x += g.hx * 2.0
			if pp.y > g.hz:
				pp.y -= g.hz * 2.0
			if pp.y < -g.hz:
				pp.y += g.hz * 2.0
			g.ppos[i] = pp
			var mi: MeshInstance3D = g.parts[i]
			mi.position = Vector3(pp.x, mi.position.y, pp.y)
	for ff in friends:
		var f: Ent = ff
		if f.gone:
			continue
		var spd: float = Vector2(f.vx + f.cur.x, f.vz + f.cur.y).length()
		if spd > 0.3:
			var dd: float = atan2(f.vz + f.cur.y, f.vx + f.cur.x) - f.face
			while dd > PI:
				dd -= TAU
			while dd < -PI:
				dd += TAU
			f.face += dd * minf(1.0, dt * 6.0)
		var bob: float = sin(t * 2.2 + f.ph) * 0.15
		f.node.position = Vector3(f.x, f.hy + bob, f.z); f.node.scale = Vector3.ONE * (1.0 + 0.25 * f.flash)
		f.node.rotation = Vector3(0.0, -f.face, 0.0); f.wrap.rotation.z = sin(t * 5.0 + f.ph) * 0.08 * minf(1.0, spd / 2.0)
		f.shadow.position = Vector3(f.x, 0.04, f.z)
	diver.node.position = Vector3(diver.x, 1.5 + sin(t * 2.4) * 0.12, diver.z); diver.node.rotation = Vector3(0.0, -diver.face, 0.0)
	diver.wrap.rotation.z = (sin(t * 14.0) * 0.12) if diver.tending else 0.0; crab.node.position = Vector3(crab.x, 0.0, crab.z)
	crab.node.rotation = Vector3(0.0, -crab.face, 0.0)
	crab.wrap.rotation.z = sin(t * 12.0) * 0.06 * minf(1.0, Vector2(crab.vx, crab.vz).length() / 3.0)
	if chest != null and chest.node.visible:
		var cy: float = 0.0
		if chest_state == "ready":
			cy = 0.15 + 0.12 * absf(sin(t * 3.0))
		chest.node.position = Vector3(chest_x, cy, chest_z); chest.node.rotation = Vector3(0.0, sin(t) * 0.2, 0.0)
	for kn in kelp:
		var kp: Node3D = kn
		kp.rotation.z = sin(t * 0.9 + float(kp.get_meta("ph", 0.0))) * 0.12
	shake = maxf(0.0, shake - dt)
	var cp: Vector3 = Vector3(0.0, 27.0, 19.0)
	if shake > 0.0:
		cp += Vector3(rng.randf_range(-0.4, 0.4) * shake, 0.0, rng.randf_range(-0.3, 0.3) * shake)
	cam.position = cp
	cam.look_at(Vector3(0.0, 0.0, 1.0), Vector3.UP)
	_upd_fx(dt)
func _update_hud(dt: float) -> void:
	_layout_hud()
	var raw_vs: Vector2 = get_viewport().get_visible_rect().size; var vs: Vector2 = Vector2(maxf(raw_vs.x, 1280.0), maxf(raw_vs.y, 720.0))
	hud_end.position = Vector2(vs.x * 0.5 - 260.0, vs.y * 0.5 - 150.0); hud_t -= dt
	if hud_t > 0.0:
		return
	hud_t = 0.1
	var nb: int = 0
	for cc in corals:
		if (cc as Coral).bloom >= 1.0:
			nb += 1
	hud_tl.text = "REEF CARETAKERS\nLevel " + str(lvl + 1) + ": " + String(L_def.get("name", "")) + "\nSheltered " + str(L_sheltered) + " / " + str(L_quota) + "\nCoral " + str(nb) + " / " + str(corals.size()) + " blooming"
	var tl: int = maxi(0, int(ceil(L_left))); var ss: int = tl % 60
	hud_score.text = "SCORE " + str(score) + "\nCombo x" + str(_combo_mult()) + (" (" + str(combo) + ")" if combo > 0 else "") + "\nLost " + str(L_swept) + " / " + str(L_slack + 1) + "  Time " + str(int(floor(float(tl) / 60.0))) + ":" + ("0" if ss < 10 else "") + str(ss)
	hud_sub.text = "P1 diver: W A S D swim, hold Space tend coral | P2 crab: Arrows move, Enter turns current / plants coral | Fragments " + str(frags) + " | AI buddy " + ("ON (" + ai_role + ")" if ai_on else "off") + " [Tab] | R reset"
	var hints: Array = P.get("hints", [""]); var h: String = hint_text
	if hint_t <= 0.0 or h == "":
		h = String(hints[(int(floor(t / 9.0)) + hint_idx) % hints.size()])
	if phase == "intro":
		h = "Press any key to dive in! " + String(hints[0])
	hud_hint.text = h; hud_end.visible = hud_end.text != ""
func get_state() -> Dictionary:
	return {"phase": phase, "t": t, "score": score, "level": lvl, "sheltered": L_sheltered, "quota": L_quota, "swept": L_swept,
		"time_left": L_left, "combo": combo, "fragments": frags, "p1": Vector2(diver.x, diver.z), "p2": Vector2(crab.x, crab.z), "ai": ai_on, "ai_role": ai_role}
func _exit_tree() -> void:
	if is_instance_valid(sfx) and sfx.has_method("_exit_tree"):
		sfx.call("_exit_tree")
	sfx = null; sfx_script = null
	if voice_player != null:
		voice_player.stop()
		voice_player.stream = null
	voice_player = null
	corals.clear()
	gates.clear()
	friends.clear()
	kelp.clear()
	fx_nodes.clear()
	fx_mats.clear()
	fx_vel.clear()
	pops.clear()
	voice_at.clear()
	_gltf_cache.clear()
	_gltf_docs.clear()
	_gltf_states.clear()
	chest = null; diver = null
	crab = null; crab_near = null
	tex_glow = null; env = null
	rng = null`;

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
