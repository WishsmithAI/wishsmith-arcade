// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
// MIT License - Wishsmith
// Corgi Cloud Bakery (bakery_conveyor_rush): asymmetric 2P pastry-factory co-op.
// P1 (Corgi) runs the spring flippers: flip pastries onto the belt that matches them.
// P2 (Chef) boxes frosted pastries at the end of the belts to fill the order tickets before the bell.
// Exports: buildPassport, buildWeb, buildGodot. Zero imports; web and Godot read the same recipe params.

const DEFAULT_PARAMS = /*P_BEGIN*/{
  "laneZ": [-3.4,0,3.4], "ovenX": -11.4, "padX": -6.4, "padWindow": 1.3, "padReach": 2.3, "frostX": 0, "endX": 11.6,
  "p1Speed": 8.2, "p2Speed": 7.8, "p1MinX": -10, "p1MaxX": -1.5, "p2MinX": 1.8, "p2MaxX": 10.6, "zLimit": 5.4,
  "catchRX": 1.5, "catchRZ": 1.7, "flipTime": 0.3, "flipCooldown": 0.2, "flipArc": 1.5, "boxCooldown": 0.25,
  "introTime": 2.2, "clearTime": 3.4, "endDelay": 1.4, "maxTickets": 3, "comboWindow": 5, "comboStep": 2,
  "comboMax": 5, "coinTime": 2, "helperEvery": 2, "aiSlip": 0.15, "scoreFlip": 10, "scoreHome": 20, "scoreMatch": 50,
  "scoreSpare": 5, "scoreTicket": 300, "scoreCoin": 100, "scoreClear": 500, "scoreTimeLeft": 10,
  "types": [{"name":"croissant","letter":"C","color":"#f0b445"},{"name":"cupcake","letter":"U","color":"#ff8fb8"},{"name":"donut","letter":"D","color":"#b9774a"}],
  "levels": [{"name":"Morning Batch","time":70,"beltSpeed":2.8,"spawnEvery":1.9,"goal":3,"ticketMin":2,"ticketMax":3,"pHome":0.45,"pFar":0,"pNeed":0.6,"coinChance":0.12},{"name":"Lunch Rush","time":75,"beltSpeed":3.8,"spawnEvery":1.5,"goal":5,"ticketMin":2,"ticketMax":4,"pHome":0.35,"pFar":0.15,"pNeed":0.6,"coinChance":0.1},{"name":"Rush-Hour Bell","time":80,"beltSpeed":5,"spawnEvery":1.2,"goal":6,"ticketMin":3,"ticketMax":4,"pHome":0.3,"pFar":0.3,"pNeed":0.65,"coinChance":0.1}]
}/*P_END*/;
const DEFAULT_THEME = { sky: '#fff1d6', ground: '#f8dcc0', accent: '#ff8fb8' };
const DEFAULT_ASSETS = ['anim_hero_chef', 'animal_corgi', 'landmark_bakery_cottage', 'anim_plat_spring_bounce', 'party_gift_box', 'plat_star_coin', 'party_balloon_arch', 'anim_koala_cute'];

function isObj(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
function cleanColor(c, d) { return (typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c)) ? c : d; }
function norm(recipe) {
  const r = isObj(recipe) ? recipe : {};
  const th = isObj(r.theme) ? r.theme : {};
  return {
    id: String(r.id || 'bakery_conveyor_rush').replace(/[^A-Za-z0-9_-]/g, ''),
    title: String(r.title || 'Corgi Cloud Bakery'),
    genre: String(r.genre || 'bakery_conveyor_rush').replace(/[^A-Za-z0-9_-]/g, ''),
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
html, body { margin: 0; padding: 0; background: #fff1d6; overflow: hidden; font-family: Verdana, Geneva, sans-serif; }
#stage { position: relative; width: 1280px; height: 720px; margin: 0 auto; overflow: hidden; }
#game-canvas { display: block; width: 1280px; height: 720px; }
[data-hud="true"] { position: absolute; box-sizing: border-box; background: rgba(255, 246, 230, 0.88); border: 2px solid __ACCENT__; border-radius: 12px; color: #5b3a29; padding: 7px 10px; font-size: 13px; line-height: 1.35; pointer-events: none; }
#hud-tl { left: 10px; top: 10px; width: 164px; }
#score-box { right: 10px; top: 10px; width: 180px; }
#hint-box { top: 8px; left: 180px; right: 196px; text-align: center; font-size: 15px; min-height: 40px; }
#sub-box { left: 180px; right: 240px; bottom: 8px; text-align: center; font-size: 14px; min-height: 34px; }
#ctl-box { left: 10px; bottom: 8px; width: 164px; font-size: 11px; padding: 5px 8px; }
.tk { display: inline-block; margin: 0 8px; padding: 2px 8px; border-radius: 10px; background: #fff; border: 2px solid #f6c9a8; white-space: nowrap; }
.dot { display: inline-block; width: 18px; height: 18px; line-height: 18px; border-radius: 9px; margin: 0 1px; font-size: 11px; font-weight: bold; color: #fff; text-align: center; font-style: normal; vertical-align: middle; }
.dot.off { background: #fff !important; box-shadow: inset 0 0 0 2px #d9b99f; color: #b08a70; }
#pops { position: absolute; left: 0; top: 0; width: 1280px; height: 720px; pointer-events: none; overflow: hidden; }
.pop { position: absolute; transform: translate(-50%, -50%); font-weight: bold; font-size: 20px; text-shadow: 0 2px 3px #fff; white-space: nowrap; }
#end-box { display: none; position: absolute; left: 380px; top: 200px; width: 520px; text-align: center; background: rgba(255, 246, 230, 0.95); border: 3px solid __ACCENT__; border-radius: 18px; color: #5b3a29; padding: 18px; pointer-events: none; }
#end-box h2 { margin: 0 0 8px; font-size: 32px; color: #e5588f; }
#end-box p { margin: 6px 0; font-size: 17px; }
#end-box .sm { font-size: 13px; color: #8a6a55; }
</style>
</head>
<body>
<div id="stage">
<canvas id="game-canvas" width="1280" height="720"></canvas>
<div id="pops"></div>
<div id="hud-tl" data-hud="true">CORGI CLOUD BAKERY</div>
<div id="hint-box" data-hud="true">Warming up the ovens...</div>
<div id="score-box" data-hud="true">SCORE 0</div>
<div id="sub-box" data-hud="true">ORDERS</div>
<div id="ctl-box" data-hud="true">P1 Corgi: WASD + Space flip<br>P2 Chef: Arrows + Enter box<br>Tab AI buddy | R reset</div>
<div id="end-box"></div>
</div>
<script type="module" src="./game.js"></script>
</body>
</html>
`;
const WEB_JS = String.raw`// MIT License - Wishsmith
// Corgi Cloud Bakery: 2P pastry factory (P1 Corgi flips pastries onto matching belts, P2 Chef boxes the orders).
import * as THREE from './toybox_juice/vendor/three.module.js';
import { GLTFLoader } from './toybox_juice/vendor/GLTFLoader.js';
import * as SkeletonUtils from './toybox_juice/vendor/SkeletonUtils.js';

const RECIPE = __RECIPE_JSON__;
const P = RECIPE.params, TH = RECIPE.theme, LZ = P.laneZ, TYPES = P.types, NT = TYPES.length;
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const keys = {}, seen = { p1: false, p2: false }, lastHuman = { p1: -99, p2: -99 };
const pend = { flip: false, box: false };
const S = {
  phase: 'intro', t: 0, phaseT: 0, lvl: 0, time: 0, score: 0, combo: 0, comboT: 0, done: 0, issued: 0, gifts: 0,
  tickets: [], items: [], spawnT: 1, ai: true, aiRole: 'BOTH', hint: '', hintT: 0, flipCd: 0, boxCd: 0,
  helper: 0, helperReady: false, flips: 0, boxed: 0, missed: 0, best: 0, uid: 0, hintClock: 0, shake: 0, endLock: 0, hudKey: '', subKey: '',
  p1: { x: -7.5, z: 1.7, vx: 0, vz: 0, yaw: 0, mv: false }, p2: { x: 5.5, z: 1.7, vx: 0, vz: 0, yaw: 0, mv: false }
};
let rs = 987654321;
function rnd() { rs = (rs * 48271) % 2147483647; return rs / 2147483647; }

function PK(code) { return ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space'].indexOf(code) >= 0 ? 'p1' : (['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'Enter'].indexOf(code) >= 0 ? 'p2' : ''); }
function setKey(code, down, human) {
  keys[code] = !!down;
  const who = PK(code);
  if (down && who) {
    seen[who] = true; lastHuman[who] = S.t; if (human !== false) audio();
    if (code === 'Space') pend.flip = true;
    if (code === 'Enter') pend.box = true;
    if (S.phase === 'intro') startPlay();
    else if ((S.phase === 'win' || S.phase === 'lose') && S.endLock <= 0 && (code === 'Space' || code === 'Enter')) resetGame();
  }
}
function snapshot() {
  try {
    const L = P.levels[S.lvl];
    return { phase: S.phase, t: Math.round(S.t * 100) / 100, score: S.score, level: S.lvl + 1, stage: S.lvl + 1, level_name: L.name,
      time_left: Math.round(S.time * 10) / 10, orders_done: S.done, orders_goal: L.goal, combo: S.combo, belt_speed: L.beltSpeed,
      boxed: S.boxed, flips: S.flips, missed: S.missed, items: S.items.length, helper_ready: S.helperReady,
      tickets: S.tickets.map((k) => ({ need: k.need.slice(), have: k.have.slice() })),
      p1: { x: S.p1.x, z: S.p1.z }, p2: { x: S.p2.x, z: S.p2.z }, p1_pos: [S.p1.x, S.p1.z], p2_pos: [S.p2.x, S.p2.z],
      ai: S.ai, ai_role: S.ai ? S.aiRole : 'off', humans_seen: [seen.p1, seen.p2] };
  } catch (e) { return { phase: 'boot' }; }
}
window.__WISHSMITH_PASSPORT__ = Object.assign(window.__WISHSMITH_PASSPORT__ || {}, {
  schema: 'wishsmith.passport_runtime/1', game_id: RECIPE.id, genre: RECIPE.genre,
  getState: () => snapshot(),
  sendKey: (code, holdMs) => { const h = Number(holdMs); setKey(code, true, true); setTimeout(() => setKey(code, false), (isFinite(h) && h >= 0) ? h : 120); }
});
window.addEventListener('keydown', (e) => {
  if (e.code === 'Tab') { e.preventDefault(); toggleAi(); return; }
  if (e.code === 'KeyR') { resetGame(); return; }
  if (PK(e.code)) e.preventDefault();
  if (e.repeat) { keys[e.code] = true; return; }
  setKey(e.code, true, true);
});
window.addEventListener('keyup', (e) => { setKey(e.code, false); });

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
  if (k === 'flip') { tone(260, 0.18, 'triangle', 0.13, 760); }
  else if (k === 'home') { tone(660, 0.12, 'triangle', 0.1); tone(990, 0.16, 'triangle', 0.09, null, 0.07); }
  else if (k === 'box') { tone(440, 0.1, 'square', 0.07, 660); tone(880, 0.12, 'sine', 0.08, null, 0.05); }
  else if (k === 'spare') { tone(300, 0.1, 'square', 0.05, 240); }
  else if (k === 'coin') { tone(988, 0.1, 'square', 0.07); tone(1318, 0.2, 'square', 0.07, null, 0.08); }
  else if (k === 'bell') { [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, 0.45, 'sine', 0.1, null, i * 0.09)); }
  else if (k === 'miss') { tone(180, 0.15, 'sawtooth', 0.06, 90); }
  else if (k === 'win') { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.35, 'triangle', 0.12, null, i * 0.11)); }
  else if (k === 'lose') { tone(320, 0.7, 'sawtooth', 0.1, 80); }
  else if (k === 'helper') { [659, 784, 988].forEach((f, i) => tone(f, 0.18, 'sine', 0.09, null, i * 0.07)); }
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
scene.fog = new THREE.Fog(TH.sky, 46, 90);
const camera = new THREE.PerspectiveCamera(44, 1280 / 720, 0.5, 150);
const CAM = new THREE.Vector3(0, 15, 14.6), LOOK = new THREE.Vector3(0, 0, -0.6);
camera.position.copy(CAM); camera.lookAt(LOOK);

scene.add(new THREE.HemisphereLight(0xfff4e0, 0xf6c7ad, 1.0));
const key = new THREE.DirectionalLight(0xffe2b0, 2.2);
key.position.set(8, 18, 10); key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
Object.assign(key.shadow.camera, { left: -17, right: 17, top: 12, bottom: -12, near: 1, far: 50 });
scene.add(key); scene.add(key.target);
const rim = new THREE.DirectionalLight(0xffb6c8, 1.1);
rim.position.set(-10, 8, -12); scene.add(rim);

function mat(color, o) { return new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.7, metalness: 0.02 }, o || {})); }
function mesh(geo, m, x, y, z) { const o = new THREE.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); return o; }
function part(g, geo, color, x, y, z, sx, sy, sz, o) { const m = mesh(geo, mat(color, o), x, y, z); if (sx !== undefined) m.scale.set(sx, sy, sz); m.castShadow = true; g.add(m); return m; }
function glowTex(star) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,0.45)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  if (star) { g.fillStyle = 'rgba(255,255,255,0.9)'; for (let i = 0; i < 8; i++) { g.save(); g.translate(64, 64); g.rotate(i * Math.PI / 4); g.beginPath(); g.moveTo(0, -3); g.lineTo(i % 2 ? 36 : 60, 0); g.lineTo(0, 3); g.fill(); g.restore(); } }
  return new THREE.CanvasTexture(c);
}
function labelTex(txt, color) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = color; g.beginPath(); g.arc(64, 64, 58, 0, 6.2832); g.fill();
  g.lineWidth = 8; g.strokeStyle = '#fff'; g.stroke();
  g.fillStyle = '#fff'; g.font = 'bold 76px Verdana'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 64, 70);
  return new THREE.CanvasTexture(c);
}
const TEX_GLOW = glowTex(false), TEX_STAR = glowTex(true);

// floor with soft checker
{
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#fdeedc'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#fbd9d0'; g.fillRect(0, 0, 32, 32); g.fillRect(32, 32, 32, 32);
  const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(14, 8); tx.colorSpace = THREE.SRGBColorSpace;
  const floor = mesh(new THREE.BoxGeometry(44, 0.6, 26), mat(TH.ground, { roughness: 0.95 }), 0, -0.3, -1); floor.receiveShadow = true; scene.add(floor);
  const tiles = mesh(new THREE.PlaneGeometry(42, 24), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.9 }), 0, 0.01, -1); tiles.rotation.x = -Math.PI / 2; tiles.receiveShadow = true; scene.add(tiles);
}
// clouds (decor)
const clouds = [];
for (let i = 0; i < 7; i++) {
  const g = new THREE.Group();
  for (let k = 0; k < 4; k++) { const s = mesh(new THREE.SphereGeometry(1.1 + (k % 2) * 0.5, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), k * 1.2 - 1.8, (k % 2) * 0.3, 0); g.add(s); }
  g.position.set(-24 + i * 8, 6 + (i % 3) * 1.6, -15 - (i % 2) * 4); scene.add(g); clouds.push(g);
}

// belts, ovens, signs
const belts = [], bars = [], BAR_N = 18, BAR_SP = 1.3;
const accent = new THREE.Color(TH.accent);
LZ.forEach((z, i) => {
  const tc = TYPES[i].color;
  const b = mesh(new THREE.BoxGeometry(23.6, 0.24, 2.3), mat('#7a6762', { roughness: 0.85 }), 0.1, 0.12, z); b.receiveShadow = true; scene.add(b); belts.push(b);
  [-1.2, 1.2].forEach((dz) => scene.add(mesh(new THREE.BoxGeometry(23.6, 0.2, 0.2), mat(tc, { emissive: new THREE.Color(tc), emissiveIntensity: 0.25 }), 0.1, 0.22, z + dz)));
  for (let k = 0; k < BAR_N; k++) { const m = mesh(new THREE.BoxGeometry(0.34, 0.05, 2.1), mat('#a08d86'), 0, 0.26, z); scene.add(m); bars.push({ m, k }); }
  // oven
  const og = new THREE.Group();
  part(og, new THREE.BoxGeometry(2.4, 2.4, 2.4), '#f7b6c8', 0, 1.2, 0); part(og, new THREE.BoxGeometry(1.4, 1.1, 0.1), '#3b2a2a', 0.2, 1.1, 1.22);
  part(og, new THREE.BoxGeometry(1.2, 0.9, 0.06), '#ff9a3c', 0.2, 1.1, 1.26, 1, 1, 1, { emissive: new THREE.Color(0xff7a1a), emissiveIntensity: 0.9 });
  part(og, new THREE.CylinderGeometry(0.3, 0.36, 0.9, 10), '#c9858f', -0.6, 2.8, 0);
  og.position.set(P.ovenX - 0.6, 0, z); scene.add(og);
  // lane sign (letter + color) near oven and near the boxing end
  [-8.6, 9.9].forEach((sx) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTex(TYPES[i].letter, tc), transparent: true, fog: false }));
    sp.scale.set(1.15, 1.15, 1); sp.position.set(sx, 1.35, z - 1.5); scene.add(sp);
  });
});
// pad windows (highlights the flip zone per lane)
const padHi = LZ.map((z, i) => {
  const m = mesh(new THREE.PlaneGeometry(P.padWindow * 2, 2.3), new THREE.MeshBasicMaterial({ color: TYPES[i].color, transparent: true, opacity: 0.15, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), P.padX, 0.31, z);
  m.rotation.x = -Math.PI / 2; scene.add(m); return m;
});
// catch box + player rings
const catchBox = mesh(new THREE.PlaneGeometry(P.catchRX * 2, P.catchRZ * 2), new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), 0, 0.33, 0);
catchBox.rotation.x = -Math.PI / 2; scene.add(catchBox);
const ring1 = mesh(new THREE.RingGeometry(0.6, 0.8, 24), new THREE.MeshBasicMaterial({ color: 0xff7aa8, transparent: true, opacity: 0.9, side: THREE.DoubleSide, fog: false }), 0, 0.34, 0); ring1.rotation.x = -Math.PI / 2; scene.add(ring1);
const ring2 = mesh(new THREE.RingGeometry(0.6, 0.8, 24), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9, side: THREE.DoubleSide, fog: false }), 0, 0.34, 0); ring2.rotation.x = -Math.PI / 2; scene.add(ring2);
// frost line
{ const fl = mesh(new THREE.PlaneGeometry(0.16, 11.5), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, fog: false }), P.frostX, 0.3, 0); fl.rotation.x = -Math.PI / 2; scene.add(fl); }

// ---------- models ----------
const ASSETS = {
  corgi: { id: 'animal_corgi', size: 1.9, loop: ['idle'], walk: ['walk'] },
  chef: { id: 'anim_hero_chef', size: 2.9, loop: ['idle'], walk: ['walk', 'run'] },
  koala: { id: 'anim_koala_cute', size: 1.7, loop: ['idle'], act: ['wave', 'jump'] },
  pad: { id: 'anim_plat_spring_bounce', size: 1.5, loop: ['idle'], act: ['activate'] },
  coin: { id: 'plat_star_coin', size: 0.95, center: true },
  gift: { id: 'party_gift_box', size: 0.95 },
  arch: { id: 'party_balloon_arch', size: 2.6, ry: Math.PI / 2 },
  cottage: { id: 'landmark_bakery_cottage', size: 5.0 }
};
const users = {}; Object.keys(ASSETS).forEach((k) => { users[k] = []; });
const tpl = {}, mixers = [];
function fallback(kind) {
  const g = new THREE.Group(), sph = (r) => new THREE.SphereGeometry(r, 14, 10);
  if (kind === 'corgi') {
    part(g, new THREE.CapsuleGeometry(0.3, 0.55, 4, 8), '#f2a65a', 0, 0.5, 0, 1, 1, 1).rotation.x = Math.PI / 2;
    part(g, sph(0.3), '#f2a65a', 0, 0.72, 0.62); part(g, new THREE.BoxGeometry(0.3, 0.2, 0.28), '#fff4e6', 0, 0.62, 0.88);
    part(g, sph(0.07), '#2b1d1d', 0, 0.7, 1.03); [-1, 1].forEach((s) => { part(g, new THREE.ConeGeometry(0.11, 0.3, 4), '#d9822b', s * 0.2, 1.05, 0.55); part(g, new THREE.CylinderGeometry(0.07, 0.07, 0.35, 6), '#fff4e6', s * 0.2, 0.17, 0.35); part(g, new THREE.CylinderGeometry(0.07, 0.07, 0.35, 6), '#fff4e6', s * 0.2, 0.17, -0.3); });
    part(g, sph(0.12), '#fff4e6', 0, 0.62, -0.72);
  } else if (kind === 'chef') {
    part(g, new THREE.CapsuleGeometry(0.42, 0.9, 4, 10), '#ffffff', 0, 1.0, 0); part(g, new THREE.BoxGeometry(0.7, 0.8, 0.12), '#ff9ebd', 0, 0.95, 0.4);
    part(g, sph(0.4), '#f6c9a0', 0, 1.95, 0); part(g, new THREE.CylinderGeometry(0.32, 0.36, 0.55, 12), '#ffffff', 0, 2.5, 0); part(g, sph(0.4), '#ffffff', 0, 2.9, 0);
    [-1, 1].forEach((s) => { part(g, new THREE.CapsuleGeometry(0.12, 0.5, 3, 6), '#ffffff', s * 0.6, 1.1, 0.1); part(g, sph(0.05), '#2b1d1d', s * 0.15, 2.0, 0.37); });
  } else if (kind === 'koala') {
    part(g, sph(0.62), '#9aa3b2', 0, 0.62, 0, 1, 1.05, 0.9); part(g, sph(0.48), '#aab2c0', 0, 1.5, 0.05);
    [-1, 1].forEach((s) => { part(g, sph(0.26), '#8a93a3', s * 0.5, 1.8, 0); part(g, sph(0.05), '#222', s * 0.17, 1.58, 0.43); });
    part(g, sph(0.15), '#2f2f38', 0, 1.46, 0.46, 1, 1.3, 0.8);
  } else if (kind === 'pad') {
    part(g, new THREE.CylinderGeometry(0.6, 0.66, 0.14, 16), '#ff8fb8', 0, 0.07, 0);
    for (let k = 0; k < 3; k++) part(g, new THREE.TorusGeometry(0.32, 0.06, 6, 14), '#ffd24d', 0, 0.2 + k * 0.16, 0).rotation.x = Math.PI / 2;
    const top = part(g, new THREE.CylinderGeometry(0.62, 0.62, 0.1, 16), '#ffb3cf', 0, 0.76, 0); g.userData.top = top;
  } else if (kind === 'coin') {
    part(g, new THREE.CylinderGeometry(0.42, 0.42, 0.12, 18), '#ffd24d', 0, 0, 0, 1, 1, 1, { metalness: 0.5, roughness: 0.3 }).rotation.x = Math.PI / 2;
    part(g, new THREE.OctahedronGeometry(0.2), '#fff2a8', 0, 0, 0.08);
  } else if (kind === 'gift') {
    part(g, new THREE.BoxGeometry(0.8, 0.7, 0.8), '#ff8fb8', 0, 0.35, 0); part(g, new THREE.BoxGeometry(0.86, 0.14, 0.2), '#fff4b0', 0, 0.35, 0); part(g, new THREE.BoxGeometry(0.2, 0.74, 0.86), '#fff4b0', 0, 0.35, 0); part(g, sph(0.15), '#fff4b0', 0, 0.8, 0);
  } else if (kind === 'arch') {
    const cols = [0xff8fb8, 0xffd24d, 0x8fe3ff, 0xb9f2a0];
    for (let k = 0; k <= 8; k++) { const a = Math.PI * k / 8; part(g, sph(0.24), cols[k % 4], 0, Math.sin(a) * 1.4 + 0.2, -Math.cos(a) * 1.4); }
    [-1, 1].forEach((s) => part(g, new THREE.CylinderGeometry(0.06, 0.06, 0.4, 6), '#f5e1c8', 0, 0.2, s * 1.4));
  } else if (kind === 'cottage') {
    part(g, new THREE.BoxGeometry(4.6, 2.4, 3.4), '#fff0d9', 0, 1.2, 0); const roof = part(g, new THREE.ConeGeometry(3.8, 1.8, 4), '#ff9ebd', 0, 3.3, 0); roof.rotation.y = Math.PI / 4;
    part(g, new THREE.BoxGeometry(0.9, 1.5, 0.1), '#b9774a', 0, 0.75, 1.72); part(g, new THREE.BoxGeometry(0.8, 0.8, 0.1), '#9fd8ff', 1.5, 1.4, 1.72); part(g, new THREE.CylinderGeometry(0.28, 0.32, 1.2, 8), '#c9858f', 1.5, 3.7, -0.6);
  }
  return g;
}
function collectMats(o) { const out = []; o.traverse((m) => { if (m.isMesh) { (Array.isArray(m.material) ? m.material : [m.material]).forEach((q) => { if (out.indexOf(q) < 0) out.push(q); }); } }); return out; }
function newEnt(kind) {
  const holder = new THREE.Group(), fb = fallback(kind);
  holder.add(fb); scene.add(holder);
  const e = { kind, holder, fb, body: fb, baseY: 0, mixer: null, acts: {}, kick: 0, ph: rnd() * 6 };
  users[kind].push(e); return e;
}
function pickClip(clips, names) { for (const n of names) { const f = clips.find((c) => c.name.toLowerCase() === n); if (f) return f; } for (const n of names) { const f = clips.find((c) => c.name.toLowerCase().indexOf(n) >= 0); if (f) return f; } return null; }
function dress(e) {
  const A = ASSETS[e.kind], g = tpl[e.kind]; if (!g || e.dressed) return; e.dressed = true;
  const clone = SkeletonUtils.clone(g.scene);
  clone.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  const inner = new THREE.Group(); inner.add(clone); inner.rotation.set(0, A.ry || 0, 0); inner.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(inner), sz = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  const k = A.size / Math.max(sz.x, sz.y, sz.z, 0.001);
  inner.position.sub(c);
  const wrap = new THREE.Group(); wrap.add(inner); wrap.scale.setScalar(k);
  wrap.position.y = A.center ? 0 : sz.y * k / 2;
  e.holder.remove(e.fb); e.holder.add(wrap); e.body = wrap; e.baseY = wrap.position.y;
  const clips = g.animations || [];
  if (clips.length) {
    e.mixer = new THREE.AnimationMixer(clone); mixers.push(e.mixer);
    const idle = pickClip(clips, A.loop || ['idle']), walk = A.walk ? pickClip(clips, A.walk) : null, act = A.act ? pickClip(clips, A.act) : null;
    if (idle) { e.acts.idle = e.mixer.clipAction(idle); e.acts.idle.play(); }
    if (walk && walk !== idle) { e.acts.walk = e.mixer.clipAction(walk); e.acts.walk.play(); e.acts.walk.setEffectiveWeight(0); }
    if (act) { e.acts.act = e.mixer.clipAction(act); e.acts.act.setLoop(THREE.LoopOnce, 1); e.acts.act.clampWhenFinished = true; }
  }
}
async function loadAll() {
  const loader = new GLTFLoader();
  for (const k of Object.keys(ASSETS)) {
    try { tpl[k] = await loader.loadAsync('./assets/' + ASSETS[k].id + '.glb'); users[k].forEach(dress); } catch (e) { /* procedural fallback stays */ }
  }
}
function kickEnt(e) { e.kick = 1; if (e.acts.act) { e.acts.act.reset(); e.acts.act.play(); } }
function animEnt(e, dt, moving) {
  e.ph += dt;
  if (e.acts.walk && e.acts.idle) {
    const w = e.acts.walk.getEffectiveWeight(), nw = clamp(w + (moving ? dt * 6 : -dt * 6), 0, 1);
    e.acts.walk.setEffectiveWeight(nw); e.acts.idle.setEffectiveWeight(1 - nw);
  } else {
    const bob = moving ? Math.abs(Math.sin(e.ph * 11)) * 0.14 : Math.sin(e.ph * 2.2) * 0.03;
    e.body.position.y = e.baseY + bob; e.body.rotation.z = moving ? Math.sin(e.ph * 11) * 0.07 : 0;
  }
  if (e.kick > 0) {
    e.kick = Math.max(0, e.kick - dt * 3.2);
    if (e.kind === 'pad' && !e.acts.act) e.body.scale.y = (e.body.scale.x || 1) * (1 + 0.45 * Math.sin(e.kick * Math.PI));
    if (e.kind === 'koala' && !e.acts.act) e.body.position.y = e.baseY + Math.sin(e.kick * Math.PI) * 0.7;
  }
  if (e.mixer) e.mixer.update(dt);
}

// static decor + actors
const cottage = newEnt('cottage'); cottage.holder.position.set(-6.5, 0, -8.4);
const arches = LZ.map((z) => { const e = newEnt('arch'); e.holder.position.set(P.frostX, 0.3, z); return e; });
const pads = LZ.map((z) => { const e = newEnt('pad'); e.holder.position.set(P.padX, 0.24, z); return e; });
const koala = newEnt('koala'); koala.holder.position.set(10.2, 0, -6.2); koala.holder.rotation.y = -0.5;
const corgiE = newEnt('corgi'), chefE = newEnt('chef');
const gifts = []; for (let i = 0; i < 8; i++) { const e = newEnt('gift'); e.holder.position.set(6.2 + (i % 4) * 1.1, 0 + Math.floor(i / 4) * 0.8, -7.6); e.holder.visible = false; gifts.push(e); }
const coinPool = []; for (let i = 0; i < 6; i++) { const e = newEnt('coin'); e.holder.visible = false; coinPool.push(e); }
const GEO = { cro: new THREE.TorusGeometry(0.3, 0.15, 8, 16, Math.PI * 1.3), base: new THREE.CylinderGeometry(0.28, 0.2, 0.28, 12), dome: new THREE.SphereGeometry(0.3, 12, 8), cone: new THREE.ConeGeometry(0.26, 0.32, 10), cherry: new THREE.SphereGeometry(0.07, 8, 6),
  don: new THREE.TorusGeometry(0.28, 0.14, 8, 16), ice: new THREE.TorusGeometry(0.28, 0.15, 8, 16), plate: new THREE.CylinderGeometry(0.5, 0.5, 0.05, 20), frostCro: new THREE.TorusGeometry(0.3, 0.16, 6, 14, Math.PI * 0.95) };
const PM = TYPES.map((t) => ({ plate: mat(t.color, { emissive: new THREE.Color(t.color), emissiveIntensity: 0.3 }) }));
const MAT = { dough: mat('#e9a53c'), cup: mat('#e8a76c'), brown: mat('#b9774a'), pink: mat('#ff9ebd'), cream: mat('#fff4e0'), red: mat('#e5384c'), glaze: mat('#fff0b8') };
function buildPastry(type) {
  const g = new THREE.Group(), pl = mesh(GEO.plate, PM[type].plate, 0, 0, 0); g.add(pl);
  let frost;
  if (type === 0) { const b = mesh(GEO.cro, MAT.dough, 0, 0.2, 0); b.rotation.x = -Math.PI / 2; b.rotation.z = 0.5; g.add(b); frost = mesh(GEO.frostCro, MAT.glaze, 0, 0.3, 0); frost.rotation.x = -Math.PI / 2; frost.rotation.z = 0.5; }
  else if (type === 1) { g.add(mesh(GEO.base, MAT.cup, 0, 0.17, 0)); g.add(mesh(GEO.dome, MAT.cream, 0, 0.34, 0)); frost = new THREE.Group(); frost.add(mesh(GEO.cone, MAT.pink, 0, 0.62, 0)); frost.add(mesh(GEO.cherry, MAT.red, 0, 0.82, 0)); }
  else { const b = mesh(GEO.don, MAT.brown, 0, 0.18, 0); b.rotation.x = -Math.PI / 2; g.add(b); frost = mesh(GEO.ice, MAT.pink, 0, 0.24, 0); frost.rotation.x = -Math.PI / 2; frost.scale.set(1, 1, 0.7); }
  frost.visible = false; g.add(frost); g.userData.frost = frost; g.scale.setScalar(1.3);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// ---------- vfx ----------
const fx = { star: [], ring: [], head: 0 };
for (let i = 0; i < 16; i++) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX_STAR, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); sp.visible = false; scene.add(sp);
  const rg = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 36), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); rg.rotation.x = -Math.PI / 2; rg.visible = false; scene.add(rg);
  fx.star.push({ o: sp, t: 9, life: 1, sc: 1 }); fx.ring.push({ o: rg, t: 9, life: 1, sc: 1 });
}
function burst(x, y, z, color, sc) {
  const i = fx.head = (fx.head + 1) % fx.star.length, a = fx.star[i], b = fx.ring[i], c = new THREE.Color(color);
  a.t = 0; a.life = 0.7; a.sc = sc; a.o.material.color.copy(c); a.o.position.set(x, y, z); a.o.visible = true;
  b.t = 0; b.life = 0.9; b.sc = sc; b.o.material.color.copy(c); b.o.position.set(x, 0.4, z); b.o.visible = true;
}
function updFx(dt) {
  fx.star.forEach((a, i) => {
    const b = fx.ring[i];
    if (a.t < a.life) { a.t += dt; const k = Math.min(1, a.t / a.life); a.o.scale.setScalar(a.sc * (0.6 + 2.2 * k)); a.o.material.opacity = 1 - k; a.o.material.rotation = k * 1.5; if (k >= 1) a.o.visible = false; }
    if (b.t < b.life) { b.t += dt; const k = Math.min(1, b.t / b.life); b.o.scale.setScalar(b.sc * (0.5 + 2.4 * k)); b.o.material.opacity = (1 - k) * 0.9; if (k >= 1) b.o.visible = false; }
  });
}
const popBox = $('pops'), pops = [];
function pop(txt, x, y, z, color) {
  const v = new THREE.Vector3(x, y, z).project(camera);
  const d = document.createElement('div'); d.className = 'pop'; d.textContent = txt; d.style.color = color || '#e5588f';
  d.style.left = ((v.x * 0.5 + 0.5) * 1280) + 'px'; d.style.top = ((-v.y * 0.5 + 0.5) * 720) + 'px'; popBox.appendChild(d); pops.push({ d, t: 0, y: (-v.y * 0.5 + 0.5) * 720 });
}
function updPops(dt) { for (let i = pops.length - 1; i >= 0; i--) { const p = pops[i]; p.t += dt; p.d.style.top = (p.y - p.t * 40) + 'px'; p.d.style.opacity = String(Math.max(0, 1 - p.t / 1.1)); if (p.t > 1.1) { p.d.remove(); pops.splice(i, 1); } } }
loadAll();

// ---------- game logic ----------
const Lv = () => P.levels[S.lvl];
function setHint(txt, secs) { S.hint = txt; S.hintT = secs || 3; }
function toggleAi() { S.ai = !S.ai; setHint(S.ai ? 'AI buddy is helping the missing player.' : 'AI buddy is resting. Humans only!', 2.5); }
function clearItems() { S.items.forEach((it) => { if (it.g) scene.remove(it.g); if (it.ent) it.ent.holder.visible = false; }); S.items = []; }
function makeTicket() {
  const L = Lv(), n = L.ticketMin + Math.floor(rnd() * (L.ticketMax - L.ticketMin + 1)), need = new Array(NT).fill(0);
  for (let i = 0; i < n; i++) need[Math.floor(rnd() * NT)]++;
  return { need, have: new Array(NT).fill(0), n, id: ++S.uid };
}
function issueTickets() { const L = Lv(); while (S.tickets.length < P.maxTickets && S.issued < L.goal) { S.tickets.push(makeTicket()); S.issued++; } }
function startLevel(i) {
  S.lvl = i; const L = Lv(); S.time = L.time; S.tickets = []; S.issued = 0; S.done = 0; S.spawnT = 0.8; S.flipCd = 0; S.boxCd = 0; clearItems(); issueTickets();
  setHint('Level ' + (i + 1) + ': ' + L.name + ' - ' + L.goal + ' orders before the bell!', 3.5);
}
function startPlay() { if (S.phase !== 'intro') return; S.phase = 'play'; S.phaseT = 0; voice('guide_party_start'); sfx('bell'); }
function resetGame() {
  const keep = S.best; S.score = 0; S.combo = 0; S.comboT = 0; S.gifts = 0; S.helper = 0; S.helperReady = false; S.flips = 0; S.boxed = 0; S.missed = 0; S.best = keep;
  gifts.forEach((e) => { e.holder.visible = false; }); startLevel(0); S.phase = 'play'; S.phaseT = 0; S.endLock = 0; $('end-box').style.display = 'none';
}
function demand(t) { let d = 0; S.tickets.forEach((k) => { d += Math.max(0, k.need[t] - k.have[t]); }); S.items.forEach((it) => { if (it.kind === 'pastry' && it.type === t) d--; }); return d; }
function needed(t) { return S.tickets.findIndex((k) => k.need[t] > k.have[t]); }
function spawnItem() {
  const L = Lv();
  if (rnd() < L.coinChance) {
    const e = coinPool.find((c) => !c.holder.visible); if (!e) return;
    const lane = Math.floor(rnd() * 3); e.holder.visible = true;
    S.items.push({ kind: 'coin', type: -1, lane, x: P.ovenX + 1, z: LZ[lane], y: 0.95, state: 'belt', ft: 0, fz: 0, tz: 0, frosted: false, ent: e, g: null });
    return;
  }
  let type = Math.floor(rnd() * NT);
  if (rnd() < L.pNeed) { const ds = []; for (let t = 0; t < NT; t++) if (demand(t) > 0) ds.push(t); if (ds.length) type = ds[Math.floor(rnd() * ds.length)]; }
  let lane = type;
  if (rnd() >= L.pHome) {
    const far = type === 0 ? 2 : (type === 2 ? 0 : -1);
    if (far >= 0 && rnd() < L.pFar * 2) lane = far; else lane = type === 1 ? (rnd() < 0.5 ? 0 : 2) : 1;
  }
  const g = buildPastry(type); g.position.set(P.ovenX + 1, 0.3, LZ[lane]); scene.add(g);
  S.items.push({ kind: 'pastry', skip: rnd() < P.aiSlip, type, lane, x: P.ovenX + 1, z: LZ[lane], y: 0.3, state: 'belt', ft: 0, fz: 0, tz: 0, frosted: false, g, ent: null });
}
function dropItem(it) { if (it.g) scene.remove(it.g); if (it.ent) it.ent.holder.visible = false; const i = S.items.indexOf(it); if (i >= 0) S.items.splice(i, 1); }
function award(pts, x, z, color) {
  const mult = Math.min(P.comboMax, 1 + Math.floor(S.combo / P.comboStep)), v = pts * mult; S.score += v; S.best = Math.max(S.best, S.score);
  pop('+' + v, x, 1.8, z, color); return mult;
}
function doFlip(dir) {
  if (S.flipCd > 0) return false;
  let best = null, bd = 1e9;
  S.items.forEach((it) => {
    if (it.kind !== 'pastry' || it.state !== 'belt' || Math.abs(it.x - P.padX) > P.padWindow) return;
    const d = Math.hypot(it.x - S.p1.x, it.z - S.p1.z); if (d <= P.padReach && d < bd) { bd = d; best = it; }
  });
  if (!best) return false;
  const d = dir !== 0 ? dir : Math.sign(best.type - best.lane);
  if (d === 0) { setHint('Already on the ' + TYPES[best.type].name + ' belt - perfect! Let it ride.', 2); return false; }
  const nl = clamp(best.lane + d, 0, NT - 1); if (nl === best.lane) return false;
  best.state = 'flip'; best.ft = 0; best.fz = best.z; best.tz = LZ[nl]; best.lane = nl; S.flipCd = P.flipCooldown; S.flips++;
  kickEnt(pads[nl]); kickEnt(pads[Math.max(0, nl - d)]); sfx('flip'); S.shake = 0.12;
  if (nl === best.type) { award(P.scoreHome, best.x, best.z, '#ff8a3c'); burst(best.x, 1.0, best.z, TYPES[best.type].color, 1.6); sfx('home'); setHint(TYPES[best.type].name + ' is on its own belt!', 2); }
  else award(P.scoreFlip, best.x, best.z, '#e5588f');
  return true;
}
function boxItem(it, byHelper) {
  if (it.kind === 'coin') { S.score += P.scoreCoin; S.time += P.coinTime; pop('+' + P.scoreCoin + ' +' + P.coinTime + 's', it.x, 1.8, it.z, '#d98a00'); burst(it.x, 1, it.z, 0xffd24d, 2); sfx('coin'); dropItem(it); return; }
  S.boxed++;
  const ti = needed(it.type), x = it.x, z = it.z;
  if (ti >= 0) {
    const k = S.tickets[ti]; k.have[it.type]++; S.combo++; S.comboT = P.comboWindow;
    const mult = award(P.scoreMatch, x, z, TYPES[it.type].color); burst(x, 1.0, z, TYPES[it.type].color, 1.6); sfx('box');
    if (mult > 1) pop('combo x' + mult, x, 2.6, z, '#e5588f');
    if (k.have.every((h, t) => h >= k.need[t])) completeTicket(ti);
  } else { S.combo = 0; S.score += P.scoreSpare; pop('spare +' + P.scoreSpare, x, 1.8, z, '#8a6a55'); sfx('spare'); }
  if (byHelper) { setHint('Koala saved a pastry!', 2); kickEnt(koala); }
  dropItem(it);
}
function completeTicket(ti) {
  S.tickets.splice(ti, 1); S.done++; S.score += P.scoreTicket; S.best = Math.max(S.best, S.score);
  S.gifts++; const ge = gifts[(S.gifts - 1) % gifts.length]; ge.holder.visible = true; kickEnt(ge); kickEnt(koala);
  burst(S.p2.x, 1.6, S.p2.z, 0xff8fb8, 3.2); sfx('bell'); voice('guide_celebrate'); pop('ORDER BOXED! +' + P.scoreTicket, S.p2.x, 3.0, S.p2.z, '#e5588f');
  S.helper++; if (S.helper >= P.helperEvery && !S.helperReady) { S.helperReady = true; sfx('helper'); setHint('Koala helper is ready to save the next missed pastry!', 2.5); }
  issueTickets();
  if (S.done >= Lv().goal) finishLevel();
}
function finishLevel() {
  const bonus = P.scoreClear + Math.floor(S.time) * P.scoreTimeLeft; S.score += bonus; S.best = Math.max(S.best, S.score);
  clearItems();
  if (S.lvl >= P.levels.length - 1) { S.phase = 'win'; S.endLock = P.endDelay; sfx('win'); voice('guide_party_win'); showEnd(true, bonus); }
  else { S.phase = 'clear'; S.phaseT = 0; sfx('win'); voice('race_final_lap'); showEnd(null, bonus); }
}
function loseGame() { S.phase = 'lose'; S.endLock = P.endDelay; clearItems(); sfx('lose'); voice('race_bump'); showEnd(false, 0); }
function showEnd(win, bonus) {
  const b = $('end-box'), L = Lv(); b.style.display = 'block';
  if (win === null) b.innerHTML = '<h2>BELL RINGS! Level ' + (S.lvl + 1) + ' clear</h2><p>' + L.name + ' done. Bonus +' + bonus + '</p><p class="sm">Next: ' + P.levels[S.lvl + 1].name + ' - belts run faster!</p>';
  else if (win) b.innerHTML = '<h2>ALL ORDERS BOXED!</h2><p>Score ' + S.score + '</p><p class="sm">Space or Enter or R to bake again</p>';
  else b.innerHTML = '<h2>The bell rang too soon</h2><p>' + S.done + ' of ' + L.goal + ' orders boxed. Score ' + S.score + '</p><p class="sm">Space or Enter or R to try again</p>';
}
function step(dt) {
  const L = Lv(), sp = L.beltSpeed;
  S.time -= dt;
  if (S.comboT > 0) { S.comboT -= dt; if (S.comboT <= 0) S.combo = 0; }
  S.flipCd = Math.max(0, S.flipCd - dt); S.boxCd = Math.max(0, S.boxCd - dt);
  S.spawnT -= dt; if (S.spawnT <= 0) { spawnItem(); S.spawnT += L.spawnEvery * (0.8 + 0.4 * rnd()); }
  for (let i = S.items.length - 1; i >= 0; i--) {
    const it = S.items[i]; if (!it) continue; it.x += sp * dt;
    if (it.state === 'flip') { it.ft += dt; const u = Math.min(1, it.ft / P.flipTime), e = u * u * (3 - 2 * u); it.z = it.fz + (it.tz - it.fz) * e; it.y = 0.3 + Math.sin(u * Math.PI) * P.flipArc; if (u >= 1) { it.state = 'belt'; it.y = 0.3; it.z = it.tz; } }
    if (!it.frosted && it.x >= P.frostX && it.kind === 'pastry') { it.frosted = true; it.g.userData.frost.visible = true; burst(it.x, 1.2, it.z, 0xffffff, 1.0); }
    if (it.x > P.endX) {
      if (S.helperReady && it.kind === 'pastry') { S.helperReady = false; S.helper = 0; boxItem(it, true); }
      else { if (it.kind === 'pastry') { S.missed++; S.combo = 0; sfx('miss'); } dropItem(it); }
    }
  }
  if (S.time <= 0) { S.time = 0; if (S.phase === 'play') loseGame(); }
}
function doBox() {
  if (S.boxCd > 0) return;
  let best = null, bd = 1e9;
  S.items.forEach((it) => {
    if (it.x < P.frostX || (it.kind === 'pastry' && !it.frosted)) return;
    const dx = Math.abs(it.x - S.p2.x), dz = Math.abs(it.z - S.p2.z); if (dx > P.catchRX || dz > P.catchRZ) return;
    const d = dx + dz; if (d < bd) { bd = d; best = it; }
  });
  S.boxCd = best ? P.boxCooldown : 0.12;
  if (best) boxItem(best, false);
}

// ---------- input + AI ----------
function humanAxes(who) {
  const k = keys;
  if (who === 'p1') return { ax: (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0), az: (k.KeyS ? 1 : 0) - (k.KeyW ? 1 : 0) };
  return { ax: (k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0), az: (k.ArrowDown ? 1 : 0) - (k.ArrowUp ? 1 : 0) };
}
const padPrev = [false, false];
function pollPads() {
  const out = [null, null];
  try {
    const gps = (navigator.getGamepads ? navigator.getGamepads() : []) || [], act = [];
    for (let i = 0; i < gps.length; i++) if (gps[i] && gps[i].connected) act.push(gps[i]);
    act.slice(0, 2).forEach((gp, idx) => {
      let ax = Math.abs(gp.axes[0]) > 0.2 ? gp.axes[0] : 0, az = Math.abs(gp.axes[1]) > 0.2 ? gp.axes[1] : 0;
      const b = (n) => !!(gp.buttons[n] && gp.buttons[n].pressed);
      if (b(14)) ax = -1; if (b(15)) ax = 1; if (b(12)) az = -1; if (b(13)) az = 1;
      const a = b(0) || b(1); out[idx] = { ax, az, act: a && !padPrev[idx] }; padPrev[idx] = a;
    });
  } catch (e) { /* gamepads are optional */ }
  return out;
}
const aiSt = { dir: 0 };
function aiP1() {
  let tgt = null;
  S.items.forEach((it) => { if (it.kind === 'pastry' && !it.skip && it.state === 'belt' && it.type !== it.lane && it.x < P.padX + P.padWindow * 0.6 && (!tgt || it.x > tgt.x)) tgt = it; });
  const p = S.p1; let tx = P.padX - 0.3, tz = tgt ? tgt.z : 1.7;
  if (!tgt) { let nx = null; S.items.forEach((it) => { if (it.kind === 'pastry' && it.x < P.padX && (!nx || it.x > nx.x)) nx = it; }); if (nx) tz = nx.z; }
  const ax = clamp((tx - p.x) * 2.5, -1, 1), az = clamp((tz - p.z) * 3, -1, 1);
  let act = false; aiSt.dir = 0;
  if (tgt && Math.abs(tgt.x - P.padX) < P.padWindow * 0.55 && Math.hypot(tgt.x - p.x, tgt.z - p.z) < P.padReach - 0.3) { act = true; aiSt.dir = Math.sign(tgt.type - tgt.lane); }
  return { ax: Math.abs(ax) < 0.12 ? 0 : ax, az: Math.abs(az) < 0.12 ? 0 : az, act };
}
function aiP2() {
  let tgt = null;
  S.items.forEach((it) => {
    if (it.x > P.endX - 0.2 || it.x < S.p2.x - 1.2 || it.x < P.frostX - 4) return;
    if (it.kind === 'pastry' && (it.skip || needed(it.type) < 0)) return;
    if (!tgt || it.x < tgt.x) tgt = it;
  });
  const p = S.p2; let tx = 5.5, tz = 1.7, act = false;
  if (tgt) { tx = clamp(tgt.x, P.p2MinX, P.p2MaxX); tz = tgt.z; act = tgt.x >= P.frostX && (tgt.kind === 'coin' || tgt.frosted) && Math.abs(tgt.x - p.x) < 0.9 && Math.abs(tgt.z - p.z) < 1.0; }
  const ax = clamp((tx - p.x) * 3, -1, 1), az = clamp((tz - p.z) * 3, -1, 1);
  return { ax: Math.abs(ax) < 0.1 ? 0 : ax, az: Math.abs(az) < 0.1 ? 0 : az, act };
}
function movePlayer(p, ax, az, spd, minX, maxX, dt) {
  const len = Math.hypot(ax, az); if (len > 1) { ax /= len; az /= len; }
  const kk = Math.min(1, dt * 14); p.vx += (ax * spd - p.vx) * kk; p.vz += (az * spd - p.vz) * kk;
  p.x = clamp(p.x + p.vx * dt, minX, maxX); p.z = clamp(p.z + p.vz * dt, -P.zLimit, P.zLimit);
  p.mv = Math.hypot(p.vx, p.vz) > 0.8;
  if (p.mv) { let d = Math.atan2(p.vx, p.vz) - p.yaw; while (d > Math.PI) d -= 6.2832; while (d < -Math.PI) d += 6.2832; p.yaw += d * Math.min(1, dt * 12); }
}
function control(dt) {
  const pads2 = pollPads(), h1 = humanAxes('p1'), h2 = humanAxes('p2');
  let a1 = { ax: h1.ax, az: h1.az, act: false }, a2 = { ax: h2.ax, az: h2.az, act: false };
  const usedPad = [false, false];
  [0, 1].forEach((i) => { const g = pads2[i]; if (!g) return; const who = i === 0 ? 'p1' : 'p2'; if (g.ax || g.az || g.act) { seen[who] = true; lastHuman[who] = S.t; usedPad[i] = true; if (i === 0) { a1.ax = a1.ax || g.ax; a1.az = a1.az || g.az; } else { a2.ax = a2.ax || g.ax; a2.az = a2.az || g.az; } if (g.act) { if (i === 0) pend.flip = true; else pend.box = true; if (S.phase === 'intro') startPlay(); } } });
  if (a1.ax || a1.az) { seen.p1 = true; lastHuman.p1 = S.t; if (S.phase === 'intro') startPlay(); }
  if (a2.ax || a2.az) { seen.p2 = true; lastHuman.p2 = S.t; if (S.phase === 'intro') startPlay(); }
  const c1 = S.ai && S.t - lastHuman.p1 > 6, c2 = S.ai && S.t - lastHuman.p2 > 6;
  S.aiRole = c1 && c2 ? 'BOTH' : (c1 ? 'P1' : (c2 ? 'P2' : 'off'));
  let dir = 0;
  if (c1) { const r = aiP1(); a1 = r; if (r.act) { pend.flip = true; dir = aiSt.dir; if (S.phase === 'intro') startPlay(); } } else dir = Math.abs(a1.az) > 0.3 ? Math.sign(a1.az) : 0;
  if (c2) { const r = aiP2(); a2 = r; if (r.act) { pend.box = true; if (S.phase === 'intro') startPlay(); } }
  movePlayer(S.p1, a1.ax, a1.az, P.p1Speed, P.p1MinX, P.p1MaxX, dt);
  movePlayer(S.p2, a2.ax, a2.az, P.p2Speed, P.p2MinX, P.p2MaxX, dt);
  if (pend.flip) { pend.flip = false; if (S.phase === 'play') doFlip(dir); }
  if (pend.box) { pend.box = false; if (S.phase === 'play') doBox(); }
}

// ---------- HUD ----------
const hudTl = $('hud-tl'), hudHint = $('hint-box'), hudScore = $('score-box'), hudSub = $('sub-box');
function hintText() {
  if (S.hintT > 0) return S.hint;
  const L = Lv(), sp = L.beltSpeed, win = 2 * P.padWindow, n = Math.floor(S.hintClock / 7) % 4;
  if (S.phase === 'intro') return 'Press any key to open the bakery! Belt speed = distance / time.';
  if (S.phase === 'clear') return 'Belts get faster next level: less time to flip!';
  if (n === 0) return 'SPEED: belts move ' + sp.toFixed(1) + ' m/s and the flip pad is ' + win.toFixed(1) + ' m long, so you get ' + (win / sp).toFixed(2) + ' s to flip!';
  if (n === 1) return 'MATCH: flip each pastry onto the belt with its color and letter, then box what the ticket needs.';
  if (n === 2) return 'RATE: ' + L.goal + ' orders in ' + L.time + ' s means one order every ' + (L.time / L.goal).toFixed(1) + ' s. Keep the pace!';
  return 'TEAM: Corgi flips with Space (hold W or S to pick the way), Chef boxes with Enter on frosted pastries.';
}
function updateHud() {
  const L = Lv(), mult = Math.min(P.comboMax, 1 + Math.floor(S.combo / P.comboStep));
  const a = 'CORGI CLOUD BAKERY<br>L' + (S.lvl + 1) + ' ' + L.name + '<br>TIME ' + Math.ceil(S.time) + 's | ' + L.beltSpeed.toFixed(1) + ' m/s<br>Koala ' + (S.helperReady ? 'READY' : (S.helper + '/' + P.helperEvery)) + ' | AI ' + (S.ai ? S.aiRole : 'off');
  if (a !== S.hudKey) { S.hudKey = a; hudTl.innerHTML = a; }
  hudScore.innerHTML = 'SCORE ' + S.score + '<br>ORDERS ' + S.done + '/' + L.goal + '<br>COMBO x' + mult + ' (' + S.combo + ')<br>BEST ' + S.best;
  let h = 'ORDERS ';
  S.tickets.forEach((k, ti) => {
    h += '<span class="tk"><b>#' + (S.done + ti + 1) + '</b> ';
    for (let t = 0; t < NT; t++) for (let j = 0; j < k.need[t]; j++) h += '<i class="dot' + (j < k.have[t] ? '' : ' off') + '" style="background:' + TYPES[t].color + '">' + TYPES[t].letter + '</i>';
    h += '</span>';
  });
  if (!S.tickets.length) h += '(all boxed!)';
  if (h !== S.subKey) { S.subKey = h; hudSub.innerHTML = h; }
  hudHint.textContent = hintText();
}

// ---------- render ----------
function renderFrame(dt) {
  const L = Lv(), sp = L.beltSpeed;
  const off = (S.t * sp) % BAR_SP;
  bars.forEach((b, i) => { const lane = Math.floor(i / BAR_N); b.m.position.set(-11.7 + b.k * BAR_SP + off, 0.26, LZ[lane]); b.m.visible = b.m.position.x < 11.8; });
  S.items.forEach((it) => {
    if (it.g) { it.g.position.set(it.x, it.y, it.z); it.g.rotation.y += dt * (it.state === 'flip' ? 9 : 0.4); }
    if (it.ent) { it.ent.holder.position.set(it.x, it.y, it.z); it.ent.holder.rotation.y += dt * 3; }
  });
  padHi.forEach((m, i) => { let on = false; S.items.forEach((it) => { if (it.kind === 'pastry' && it.state === 'belt' && it.lane === i && Math.abs(it.x - P.padX) < P.padWindow) on = true; }); m.material.opacity = on ? 0.45 + 0.2 * Math.sin(S.t * 14) : 0.14; });
  corgiE.holder.position.set(S.p1.x, 0.05, S.p1.z); corgiE.holder.rotation.y = S.p1.yaw; chefE.holder.position.set(S.p2.x, 0.05, S.p2.z); chefE.holder.rotation.y = S.p2.yaw;
  ring1.position.set(S.p1.x, 0.34, S.p1.z); ring2.position.set(S.p2.x, 0.34, S.p2.z); catchBox.position.set(S.p2.x, 0.33, S.p2.z);
  animEnt(corgiE, dt, S.p1.mv); animEnt(chefE, dt, S.p2.mv); pads.forEach((e) => animEnt(e, dt, false)); animEnt(koala, dt, false); gifts.forEach((e) => { if (e.holder.visible) animEnt(e, dt, false); });
  arches.forEach((e) => animEnt(e, dt, false)); animEnt(cottage, dt, false);
  coinPool.forEach((e) => { if (e.holder.visible) animEnt(e, dt, false); });
  clouds.forEach((c, i) => { c.position.x += dt * 0.4; if (c.position.x > 30) c.position.x = -30; c.position.y += Math.sin(S.t * 0.5 + i) * dt * 0.1; });
  S.shake = Math.max(0, S.shake - dt);
  camera.position.set(CAM.x + (S.shake > 0 ? (Math.random() - 0.5) * S.shake * 0.8 : 0), CAM.y, CAM.z); camera.lookAt(LOOK);
  updFx(dt); updPops(dt); renderer.render(scene, camera);
}

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)); last = now;
  S.t += dt; S.hintClock += dt; if (S.hintT > 0) S.hintT -= dt; if (S.endLock > 0) S.endLock -= dt;
  try {
    control(dt);
    if (S.phase === 'intro') { S.phaseT += dt; if (S.phaseT > P.introTime) startPlay(); }
    else if (S.phase === 'play') step(dt);
    else if (S.phase === 'clear') { S.phaseT += dt; if (S.phaseT > P.clearTime) { $('end-box').style.display = 'none'; startLevel(S.lvl + 1); S.phase = 'play'; S.phaseT = 0; } }
    updateHud();
  } catch (e) { console.warn('frame', e && e.message); }
  renderFrame(dt);
}
startLevel(0);
requestAnimationFrame(frame);
`;
const GD_MAIN = String.raw`extends Node3D
## MIT License - Wishsmith
## Corgi Cloud Bakery (bakery_conveyor_rush), Godot 4 target.
## P1 Corgi (WASD + Space) flips pastries onto the matching belt; P2 Chef (Arrows + Enter) boxes the frosted
## pastries to fill the order tickets before the bell. Both are CharacterBody3D nodes on a StaticBody3D floor (top at y = 0).
const RECIPE_JSON: String = __RECIPE_LITERAL__
const ASSET_IDS: Dictionary = {
	"corgi": "animal_corgi", "chef": "anim_hero_chef", "koala": "anim_koala_cute", "pad": "anim_plat_spring_bounce",
	"coin": "plat_star_coin", "gift": "party_gift_box", "arch": "party_balloon_arch", "cottage": "landmark_bakery_cottage"
}
const ASSET_SIZE: Dictionary = {"corgi": 1.9, "chef": 2.9, "koala": 1.7, "pad": 1.5, "coin": 0.95, "gift": 0.95, "arch": 2.6, "cottage": 5.0}
const ASSET_CLIPS: Dictionary = {"corgi": ["idle"], "chef": ["idle"], "koala": ["idle"], "pad": ["idle"]}
const ASSET_WALK: Dictionary = {"corgi": ["walk"], "chef": ["walk", "run"]}
const ASSET_ACT: Dictionary = {"koala": ["wave", "jump"], "pad": ["activate"]}
class Ent:
	var kind: String = ""
	var node: Node3D = null
	var wrap: Node3D = null
	var anim: AnimationPlayer = null
	var idle_clip: String = ""
	var walk_clip: String = ""
	var act_clip: String = ""
	var base_y: float = 0.0
	var ph: float = 0.0
	var kick: float = 0.0
	var act_left: float = 0.0
	var moving: bool = false
	var dressed: bool = false
class Item:
	var kind: String = "pastry"
	var type: int = 0
	var lane: int = 0
	var x: float = 0.0
	var y: float = 0.3
	var z: float = 0.0
	var state: String = "belt"
	var ft: float = 0.0
	var fz: float = 0.0
	var tz: float = 0.0
	var frosted: bool = false
	var node: Node3D = null
	var frost: Node3D = null
	var ent: Ent = null
	var skip: bool = false
var P: Dictionary = {}
var TH: Dictionary = {}
var LZ: Array = []
var TYPES: Array = []
var LEVELS: Array = []
# game state
var phase: String = "intro"
var t: float = 0.0
var phase_t: float = 0.0
var lvl: int = 0
var time_left: float = 70.0
var score: int = 0
var best: int = 0
var combo: int = 0
var combo_t: float = 0.0
var done: int = 0
var issued: int = 0
var gifts_n: int = 0
var tickets: Array = []
var items: Array = []
var spawn_t: float = 1.0
var ai_on: bool = true
var ai_role: String = "BOTH"
var hint_text: String = ""
var hint_t: float = 0.0
var hint_clock: float = 0.0
var flip_cd: float = 0.0
var box_cd: float = 0.0
var helper: int = 0
var helper_ready: bool = false
var flips: int = 0
var boxed: int = 0
var missed: int = 0
var end_lock: float = 0.0
var shake: float = 0.0
var toast_t: float = 0.0
var seen_p1: bool = false
var seen_p2: bool = false
var last_h1: float = -99.0
var last_h2: float = -99.0
var flip_prev: bool = false
var box_prev: bool = false
var tab_prev: bool = false
var r_prev: bool = false
var pad_prev: Array = [false, false]
var pend_flip: bool = false
var pend_box: bool = false
var ai_dir: int = 0
var p1v: Vector2 = Vector2.ZERO
var p2v: Vector2 = Vector2.ZERO
var p1_yaw: float = 0.0
var p2_yaw: float = 0.0
var rng: RandomNumberGenerator = null
# world nodes
var p1_body: CharacterBody3D = null
var p2_body: CharacterBody3D = null
var corgi_e: Ent = null
var chef_e: Ent = null
var koala_e: Ent = null
var pads: Array = []
var arches: Array = []
var gifts: Array = []
var coin_pool: Array = []
var all_ents: Array = []
var bars: Array = []
var pad_hi: Array = []
var pad_hi_mats: Array = []
var clouds: Array = []
var cam: Camera3D = null
var catch_box: MeshInstance3D = null
var ring1: MeshInstance3D = null
var ring2: MeshInstance3D = null
var fx_nodes: Array = []
var fx_t: Array = []
var fx_sc: Array = []
var fx_head: int = 0
# caches
var _mats: Dictionary = {}
var _meshes: Dictionary = {}
var _gltf_docs: Array = []
var _gltf_states: Array = []
var _gltf_cache: Dictionary = {}
# hud
var hud_tl: Label = null
var hud_hint: Label = null
var hud_score: Label = null
var hud_sub: Label = null
var hud_ctl: Label = null
var hud_banner: Label = null
var hud_toast: Label = null
# audio
var sfx: Node = null
var sfx_script: Resource = null
var sfx_life: float = 0.0
var voice_player: AudioStreamPlayer = null
var voice_at: Dictionary = {}
func _pf(k: String) -> float:
	return float(P.get(k, 0.0))
func _lv(k: String) -> float:
	var d: Dictionary = LEVELS[clampi(lvl, 0, LEVELS.size() - 1)]
	return float(d.get(k, 0.0))
func _lane_z(i: int) -> float:
	return float(LZ[clampi(i, 0, LZ.size() - 1)])
func _tcol(ti: int) -> Color:
	return Color.html(String((TYPES[ti] as Dictionary).get("color", "#ffffff")))
func _tname(ti: int) -> String:
	return String((TYPES[ti] as Dictionary).get("name", "pastry"))
func _tletter(ti: int) -> String:
	return String((TYPES[ti] as Dictionary).get("letter", "?"))

# ------------------------------------------------------------------ setup
func _ready() -> void:
	var parsed: Variant = JSON.parse_string(RECIPE_JSON)
	var root_d: Dictionary = {}
	if typeof(parsed) == TYPE_DICTIONARY:
		root_d = parsed
	P = root_d.get("params", {})
	TH = root_d.get("theme", {})
	LZ = P.get("laneZ", [-3.4, 0.0, 3.4])
	TYPES = P.get("types", [])
	LEVELS = P.get("levels", [])
	rng = RandomNumberGenerator.new()
	rng.seed = 987654321
	if ResourceLoader.exists("res://scripts/sfxr.gd"):
		sfx_script = load("res://scripts/sfxr.gd")
	voice_player = AudioStreamPlayer.new()
	add_child(voice_player)
	_setup_env()
	_build_world()
	_build_actors()
	_build_fx()
	_build_hud()
	for e in all_ents:
		_dress(e as Ent)
	_start_level(0)
	_layout_hud()
	_update_hud()
func _setup_env() -> void:
	var we := WorldEnvironment.new()
	we.name = "WorldEnvironment"
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color.html(String(TH.get("sky", "#fff1d6")))
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color.html("#fff0dc")
	env.ambient_light_energy = 0.75
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 1.12
	we.environment = env
	add_child(we)
	var key := DirectionalLight3D.new()
	key.name = "KeyLight"
	key.light_color = Color.html("#ffe2b0")
	key.light_energy = 1.1
	key.shadow_enabled = true
	key.directional_shadow_max_distance = 45.0
	add_child(key)
	key.rotation_degrees = Vector3(-58.0, 25.0, 0.0)
	var rim := DirectionalLight3D.new()
	rim.name = "RimLight"
	rim.light_color = Color.html("#ffb6c8")
	rim.light_energy = 0.6
	add_child(rim)
	rim.rotation_degrees = Vector3(-30.0, 200.0, 0.0)
	cam = Camera3D.new()
	cam.name = "Camera3D"
	cam.fov = 44.0
	cam.near = 0.5
	cam.far = 150.0
	add_child(cam)
	cam.position = Vector3(0.0, 15.0, 14.6)
	cam.look_at(Vector3(0.0, 0.0, -0.6), Vector3.UP)
	cam.current = true

# ------------------------------------------------------------------ primitive helpers
func _mat(c: Color, rough: float = 0.7, emis: float = 0.0, unshaded: bool = false, alpha: float = 1.0) -> StandardMaterial3D:
	var key: String = "%s_%.2f_%.2f_%s_%.2f" % [c.to_html(true), rough, emis, str(unshaded), alpha]
	if _mats.has(key):
		return _mats[key] as StandardMaterial3D
	var m := StandardMaterial3D.new()
	m.albedo_color = c
	m.roughness = rough
	if emis > 0.0:
		m.emission_enabled = true
		m.emission = c
		m.emission_energy_multiplier = emis
	if unshaded:
		m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	if alpha < 0.999:
		m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	_mats[key] = m
	return m
func _mi(mesh: Mesh, m: Material, pos: Vector3, parent: Node) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = m
	mi.position = pos
	mi.set_meta("allow_float", true)
	mi.set_meta("allow_buried", true)
	parent.add_child(mi)
	return mi
func _cmesh(key: String, kind: String, a: float, b: float, c: float) -> Mesh:
	if _meshes.has(key):
		return _meshes[key] as Mesh
	var r: Mesh = null
	if kind == "box":
		var bm := BoxMesh.new()
		bm.size = Vector3(a, b, c)
		r = bm
	elif kind == "sph":
		var sm := SphereMesh.new()
		sm.radius = a
		sm.height = a * 2.0
		sm.radial_segments = 16
		sm.rings = 8
		r = sm
	elif kind == "cyl":
		var cm := CylinderMesh.new()
		cm.top_radius = a
		cm.bottom_radius = b
		cm.height = c
		cm.radial_segments = 16
		r = cm
	elif kind == "tor":
		var tm := TorusMesh.new()
		tm.inner_radius = a
		tm.outer_radius = b
		tm.rings = 16
		tm.ring_segments = 8
		r = tm
	elif kind == "cap":
		var km := CapsuleMesh.new()
		km.radius = a
		km.height = b
		r = km
	elif kind == "pln":
		var pm := PlaneMesh.new()
		pm.size = Vector2(a, b)
		r = pm
	_meshes[key] = r
	return r
func _box(parent: Node, size: Vector3, c: Color, pos: Vector3) -> MeshInstance3D:
	return _mi(_cmesh("b%.2f_%.2f_%.2f" % [size.x, size.y, size.z], "box", size.x, size.y, size.z), _mat(c), pos, parent)
func _sph(parent: Node, r: float, c: Color, pos: Vector3, sc: Vector3 = Vector3.ONE) -> MeshInstance3D:
	var mi: MeshInstance3D = _mi(_cmesh("s%.2f" % r, "sph", r, 0.0, 0.0), _mat(c), pos, parent)
	mi.scale = sc
	return mi
func _cyl(parent: Node, rt: float, rb: float, h: float, c: Color, pos: Vector3) -> MeshInstance3D:
	return _mi(_cmesh("c%.2f_%.2f_%.2f" % [rt, rb, h], "cyl", rt, rb, h), _mat(c), pos, parent)
func _tor(parent: Node, ri: float, ro: float, c: Color, pos: Vector3) -> MeshInstance3D:
	return _mi(_cmesh("t%.2f_%.2f" % [ri, ro], "tor", ri, ro, 0.0), _mat(c), pos, parent)
func _collect_meshes(n: Node, out: Array) -> void:
	if n is MeshInstance3D:
		out.append(n)
	for c in n.get_children():
		_collect_meshes(c, out)
func _tag_tree(n: Node) -> void:
	if n is MeshInstance3D:
		n.set_meta("allow_float", true)
		n.set_meta("allow_buried", true)
	for c in n.get_children():
		_tag_tree(c)
func _make_body(kind: String, shape: Shape3D, pos: Vector3) -> Node3D:
	var body: Node3D = null
	if kind == "char":
		body = CharacterBody3D.new()
	else:
		body = StaticBody3D.new()
	var cs := CollisionShape3D.new()
	cs.shape = shape
	body.add_child(cs)
	body.position = pos
	add_child(body)
	return body

# ------------------------------------------------------------------ world
func _build_world() -> void:
	var bx := BoxShape3D.new()
	bx.size = Vector3(44.0, 0.6, 26.0)
	var fl: Node3D = _make_body("static", bx, Vector3(0.0, -0.3, -1.0))
	fl.name = "Floor"
	_mi(_cmesh("floor", "box", 44.0, 0.6, 26.0), _mat(Color.html(String(TH.get("ground", "#f8dcc0"))), 0.95), Vector3.ZERO, fl)
	for ix in range(-11, 11):
		for iz in range(-6, 6):
			if (ix + iz) % 2 == 0:
				_mi(_cmesh("tile", "pln", 2.0, 2.0, 0.0), _mat(Color.html("#fbd9d0"), 0.9), Vector3(float(ix) * 2.0 + 1.0, 0.31, float(iz) * 2.0), fl)
	for i in range(LZ.size()):
		var z: float = _lane_z(i)
		var tc: Color = _tcol(i)
		_box(self, Vector3(23.6, 0.24, 2.3), Color.html("#7a6762"), Vector3(0.1, 0.12, z))
		_mi(_cmesh("rail", "box", 23.6, 0.2, 0.2), _mat(tc, 0.6, 0.3), Vector3(0.1, 0.22, z - 1.2), self)
		_mi(_cmesh("rail", "box", 23.6, 0.2, 0.2), _mat(tc, 0.6, 0.3), Vector3(0.1, 0.22, z + 1.2), self)
		for k in range(18):
			var bar: MeshInstance3D = _box(self, Vector3(0.34, 0.05, 2.1), Color.html("#a08d86"), Vector3(-11.7 + float(k) * 1.3, 0.26, z))
			bars.append(bar)
		var og := Node3D.new()
		og.position = Vector3(_pf("ovenX") - 0.6, 0.0, z)
		add_child(og)
		_box(og, Vector3(2.4, 2.4, 2.4), Color.html("#f7b6c8"), Vector3(0.0, 1.2, 0.0))
		_box(og, Vector3(1.4, 1.1, 0.1), Color.html("#3b2a2a"), Vector3(0.2, 1.1, 1.22))
		_mi(_cmesh("oven_door", "box", 1.2, 0.9, 0.06), _mat(Color.html("#ff9a3c"), 0.6, 0.9), Vector3(0.2, 1.1, 1.26), og)
		_cyl(og, 0.3, 0.36, 0.9, Color.html("#c9858f"), Vector3(-0.6, 2.8, 0.0))
		for sx in [-8.6, 9.9]:
			var lb := Label3D.new()
			lb.text = _tletter(i)
			lb.billboard = BaseMaterial3D.BILLBOARD_ENABLED
			lb.pixel_size = 0.012
			lb.font_size = 96
			lb.outline_size = 24
			lb.modulate = tc
			lb.outline_modulate = Color(1, 1, 1, 1)
			lb.no_depth_test = true
			lb.position = Vector3(float(sx), 1.5, z - 1.5)
			add_child(lb)
		var hm: StandardMaterial3D = StandardMaterial3D.new()
		hm.albedo_color = Color(tc.r, tc.g, tc.b, 0.15)
		hm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		hm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		pad_hi_mats.append(hm)
		var hi: MeshInstance3D = _mi(_cmesh("padhi", "pln", _pf("padWindow") * 2.0, 2.3, 0.0), hm, Vector3(_pf("padX"), 0.31, z), self)
		pad_hi.append(hi)
	var fm: MeshInstance3D = _mi(_cmesh("frost", "pln", 0.16, 11.5, 0.0), _mat(Color(1, 1, 1, 0.55), 0.9, 0.0, true, 0.55), Vector3(_pf("frostX"), 0.3, 0.0), self)
	fm.name = "FrostLine"
	catch_box = _mi(_cmesh("catch", "pln", _pf("catchRX") * 2.0, _pf("catchRZ") * 2.0, 0.0), _mat(Color(0.49, 0.83, 0.99, 0.28), 0.9, 0.0, true, 0.28), Vector3(5.0, 0.33, 0.0), self)
	ring1 = _mi(_cmesh("ring", "cyl", 0.8, 0.8, 0.03), _mat(Color(1.0, 0.48, 0.66, 0.6), 0.9, 0.0, true, 0.6), Vector3(0.0, 0.34, 0.0), self)
	ring2 = _mi(_cmesh("ring", "cyl", 0.8, 0.8, 0.03), _mat(Color(0.22, 0.74, 0.97, 0.6), 0.9, 0.0, true, 0.6), Vector3(0.0, 0.34, 0.0), self)
	for i in range(7):
		var cg := Node3D.new()
		cg.position = Vector3(-24.0 + float(i) * 8.0, 6.0 + float(i % 3) * 1.6, -15.0 - float(i % 2) * 4.0)
		add_child(cg)
		for k in range(4):
			_mi(_cmesh("cloud%d" % (k % 2), "sph", 1.1 + float(k % 2) * 0.5, 0.0, 0.0), _mat(Color(1, 1, 1), 1.0, 0.0, true), Vector3(float(k) * 1.2 - 1.8, float(k % 2) * 0.3, 0.0), cg)
		clouds.append(cg)
func _build_actors() -> void:
	var cap := CapsuleShape3D.new()
	cap.radius = 0.4
	cap.height = 1.2
	p1_body = _make_body("char", cap, Vector3(-7.5, 0.62, 1.7)) as CharacterBody3D
	p1_body.name = "Player1"
	var cap2 := CapsuleShape3D.new()
	cap2.radius = 0.4
	cap2.height = 1.2
	p2_body = _make_body("char", cap2, Vector3(5.5, 0.62, 1.7)) as CharacterBody3D
	p2_body.name = "Player2"
	corgi_e = _new_ent("corgi", p1_body)
	corgi_e.node.position = Vector3(0.0, -0.6, 0.0)
	chef_e = _new_ent("chef", p2_body)
	chef_e.node.position = Vector3(0.0, -0.6, 0.0)
	var cot: Ent = _new_ent("cottage", self)
	cot.node.position = Vector3(-6.5, 0.0, -8.4)
	for i in range(LZ.size()):
		var a: Ent = _new_ent("arch", self)
		a.node.position = Vector3(_pf("frostX"), 0.3, _lane_z(i))
		arches.append(a)
		var pd: Ent = _new_ent("pad", self)
		pd.node.position = Vector3(_pf("padX"), 0.24, _lane_z(i))
		pads.append(pd)
	koala_e = _new_ent("koala", self)
	koala_e.node.position = Vector3(10.2, 0.0, -6.2)
	koala_e.node.rotation.y = -0.5
	for i in range(8):
		var g: Ent = _new_ent("gift", self)
		g.node.position = Vector3(6.2 + float(i % 4) * 1.1, float(i / 4) * 0.8, -7.6)
		g.node.visible = false
		gifts.append(g)
	for i in range(6):
		var c: Ent = _new_ent("coin", self)
		c.node.visible = false
		coin_pool.append(c)

# ------------------------------------------------------------------ entities and models
func _new_ent(kind: String, parent: Node) -> Ent:
	var e := Ent.new()
	e.kind = kind
	e.node = Node3D.new()
	parent.add_child(e.node)
	e.wrap = _fallback(kind)
	e.node.add_child(e.wrap)
	e.ph = rng.randf() * 6.0
	all_ents.append(e)
	return e
func _fallback(kind: String) -> Node3D:
	var g := Node3D.new()
	if kind == "corgi":
		var body: MeshInstance3D = _mi(_cmesh("cap_c", "cap", 0.3, 1.2, 0.0), _mat(Color.html("#f2a65a")), Vector3(0.0, 0.5, 0.0), g)
		body.rotation.x = PI / 2.0
		_sph(g, 0.3, Color.html("#f2a65a"), Vector3(0.0, 0.72, 0.62))
		_box(g, Vector3(0.3, 0.2, 0.28), Color.html("#fff4e6"), Vector3(0.0, 0.62, 0.88))
		_sph(g, 0.07, Color.html("#2b1d1d"), Vector3(0.0, 0.7, 1.03))
		for s in [-1.0, 1.0]:
			_cyl(g, 0.0, 0.11, 0.3, Color.html("#d9822b"), Vector3(float(s) * 0.2, 1.05, 0.55))
			_cyl(g, 0.07, 0.07, 0.35, Color.html("#fff4e6"), Vector3(float(s) * 0.2, 0.17, 0.35))
			_cyl(g, 0.07, 0.07, 0.35, Color.html("#fff4e6"), Vector3(float(s) * 0.2, 0.17, -0.3))
		_sph(g, 0.12, Color.html("#fff4e6"), Vector3(0.0, 0.62, -0.72))
	elif kind == "chef":
		_mi(_cmesh("cap_w", "cap", 0.42, 1.8, 0.0), _mat(Color.WHITE), Vector3(0.0, 1.0, 0.0), g)
		_box(g, Vector3(0.7, 0.8, 0.12), Color.html("#ff9ebd"), Vector3(0.0, 0.95, 0.4))
		_sph(g, 0.4, Color.html("#f6c9a0"), Vector3(0.0, 1.95, 0.0))
		_cyl(g, 0.32, 0.36, 0.55, Color.WHITE, Vector3(0.0, 2.5, 0.0))
		_sph(g, 0.4, Color.WHITE, Vector3(0.0, 2.9, 0.0))
		for s in [-1.0, 1.0]:
			_sph(g, 0.12, Color.WHITE, Vector3(float(s) * 0.6, 1.1, 0.1), Vector3(1.0, 2.4, 1.0))
			_sph(g, 0.05, Color.html("#2b1d1d"), Vector3(float(s) * 0.15, 2.0, 0.37))
	elif kind == "koala":
		_sph(g, 0.62, Color.html("#9aa3b2"), Vector3(0.0, 0.62, 0.0), Vector3(1.0, 1.05, 0.9))
		_sph(g, 0.48, Color.html("#aab2c0"), Vector3(0.0, 1.5, 0.05))
		for s in [-1.0, 1.0]:
			_sph(g, 0.26, Color.html("#8a93a3"), Vector3(float(s) * 0.5, 1.8, 0.0))
			_sph(g, 0.05, Color.html("#222222"), Vector3(float(s) * 0.17, 1.58, 0.43))
		_sph(g, 0.15, Color.html("#2f2f38"), Vector3(0.0, 1.46, 0.46), Vector3(1.0, 1.3, 0.8))
	elif kind == "pad":
		_cyl(g, 0.6, 0.66, 0.14, Color.html("#ff8fb8"), Vector3(0.0, 0.07, 0.0))
		for k in range(3):
			_tor(g, 0.26, 0.38, Color.html("#ffd24d"), Vector3(0.0, 0.2 + float(k) * 0.16, 0.0))
		_cyl(g, 0.62, 0.62, 0.1, Color.html("#ffb3cf"), Vector3(0.0, 0.76, 0.0))
	elif kind == "coin":
		var cm: MeshInstance3D = _mi(_cmesh("coin", "cyl", 0.42, 0.42, 0.12), _mat(Color.html("#ffd24d"), 0.3, 0.2), Vector3.ZERO, g)
		cm.rotation.x = PI / 2.0
		_sph(g, 0.16, Color.html("#fff2a8"), Vector3(0.0, 0.0, 0.08))
	elif kind == "gift":
		_box(g, Vector3(0.8, 0.7, 0.8), Color.html("#ff8fb8"), Vector3(0.0, 0.35, 0.0))
		_box(g, Vector3(0.86, 0.14, 0.2), Color.html("#fff4b0"), Vector3(0.0, 0.35, 0.0))
		_box(g, Vector3(0.2, 0.74, 0.86), Color.html("#fff4b0"), Vector3(0.0, 0.35, 0.0))
		_sph(g, 0.15, Color.html("#fff4b0"), Vector3(0.0, 0.8, 0.0))
	elif kind == "arch":
		var cols: Array = ["#ff8fb8", "#ffd24d", "#8fe3ff", "#b9f2a0"]
		for k in range(9):
			var a: float = PI * float(k) / 8.0
			_sph(g, 0.24, Color.html(String(cols[k % 4])), Vector3(0.0, sin(a) * 1.4 + 0.2, -cos(a) * 1.4))
		for s in [-1.0, 1.0]:
			_cyl(g, 0.06, 0.06, 0.4, Color.html("#f5e1c8"), Vector3(0.0, 0.2, float(s) * 1.4))
	elif kind == "cottage":
		_box(g, Vector3(4.6, 2.4, 3.4), Color.html("#fff0d9"), Vector3(0.0, 1.2, 0.0))
		var roof: MeshInstance3D = _cyl(g, 0.0, 3.8, 1.8, Color.html("#ff9ebd"), Vector3(0.0, 3.3, 0.0))
		roof.rotation.y = PI / 4.0
		_box(g, Vector3(0.9, 1.5, 0.1), Color.html("#b9774a"), Vector3(0.0, 0.75, 1.72))
		_box(g, Vector3(0.8, 0.8, 0.1), Color.html("#9fd8ff"), Vector3(1.5, 1.4, 1.72))
		_cyl(g, 0.28, 0.32, 1.2, Color.html("#c9858f"), Vector3(1.5, 3.7, -0.6))
	return g
func _find_ap(n: Node) -> AnimationPlayer:
	if n is AnimationPlayer:
		return n as AnimationPlayer
	for c in n.get_children():
		var r: AnimationPlayer = _find_ap(c)
		if r != null:
			return r
	return null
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
func _neutralize(n: Node) -> void:
	if n is CollisionObject3D:
		(n as CollisionObject3D).collision_layer = 0
		(n as CollisionObject3D).collision_mask = 0
	if n is CollisionShape3D:
		(n as CollisionShape3D).disabled = true
	for c in n.get_children():
		_neutralize(c)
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
		_neutralize(root)
		_tag_tree(root)
		return root
	if n != null:
		n.free()
	return null
func _dress(e: Ent) -> void:
	if e.dressed:
		return
	e.dressed = true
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
	if e.kind == "arch":
		inner.rotation.y = PI / 2.0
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
					mn = Vector3(minf(mn.x, c.x), minf(mn.y, c.y), minf(mn.z, c.z))
					mx = Vector3(maxf(mx.x, c.x), maxf(mx.y, c.y), maxf(mx.z, c.z))
	if meshes.size() == 0 or mx.y <= mn.y:
		e.node.remove_child(wrap)
		wrap.free()
		return
	var sz: Vector3 = mx - mn
	var k: float = float(ASSET_SIZE.get(e.kind, 1.0)) / maxf(maxf(sz.x, sz.y), maxf(sz.z, 0.001))
	inner.position = -(mn + mx) * 0.5
	wrap.scale = Vector3.ONE * k
	if e.kind != "coin":
		wrap.position.y = sz.y * k / 2.0
	e.base_y = wrap.position.y
	e.node.remove_child(e.wrap)
	e.wrap.free()
	e.wrap = wrap
	e.anim = _find_ap(model)
	if e.anim != null:
		e.idle_clip = _clip_for(e.anim, ASSET_CLIPS.get(e.kind, ["idle"]))
		e.walk_clip = _clip_for(e.anim, ASSET_WALK.get(e.kind, []))
		e.act_clip = _clip_for(e.anim, ASSET_ACT.get(e.kind, []))
		for cn in [e.idle_clip, e.walk_clip]:
			if String(cn) != "":
				var an: Animation = e.anim.get_animation(String(cn))
				if an != null:
					an.loop_mode = Animation.LOOP_LINEAR
		if e.idle_clip != "":
			e.anim.play(e.idle_clip)
func _kick(e: Ent) -> void:
	e.kick = 1.0
	if e.anim != null and e.act_clip != "":
		e.anim.play(e.act_clip)
		e.act_left = e.anim.get_animation(e.act_clip).length
func _anim_ent(e: Ent, dt: float, moving: bool) -> void:
	e.ph += dt
	if e.anim != null and e.idle_clip != "":
		if e.act_left > 0.0:
			e.act_left -= dt
			if e.act_left <= 0.0:
				e.anim.play(e.idle_clip, 0.15)
		elif e.walk_clip != "" and moving != e.moving:
			e.moving = moving
			e.anim.play(e.walk_clip if moving else e.idle_clip, 0.2)
	else:
		var bob: float = absf(sin(e.ph * 11.0)) * 0.14 if moving else sin(e.ph * 2.2) * 0.03
		e.wrap.position.y = e.base_y + bob
		e.wrap.rotation.z = sin(e.ph * 11.0) * 0.07 if moving else 0.0
	if e.kick > 0.0:
		e.kick = maxf(0.0, e.kick - dt * 3.2)
		if e.kind == "pad" and e.act_clip == "":
			e.wrap.scale.y = 1.0 + 0.45 * sin(e.kick * PI)
		if e.kind == "koala" and e.act_clip == "":
			e.wrap.position.y = e.base_y + sin(e.kick * PI) * 0.7

# ------------------------------------------------------------------ fx
func _build_fx() -> void:
	for i in range(14):
		var m := MeshInstance3D.new()
		var sm := SphereMesh.new()
		sm.radius = 0.5
		sm.height = 1.0
		sm.radial_segments = 10
		sm.rings = 5
		m.mesh = sm
		m.set_meta("allow_float", true)
		m.set_meta("allow_buried", true)
		var mt := StandardMaterial3D.new()
		mt.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		mt.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		mt.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
		m.material_override = mt
		m.visible = false
		add_child(m)
		fx_nodes.append(m)
		fx_t.append(9.0)
		fx_sc.append(1.0)
func _burst(x: float, y: float, z: float, c: Color, sc: float) -> void:
	fx_head = (fx_head + 1) % fx_nodes.size()
	var m: MeshInstance3D = fx_nodes[fx_head]
	(m.material_override as StandardMaterial3D).albedo_color = Color(c.r, c.g, c.b, 0.8)
	m.position = Vector3(x, y, z)
	m.visible = true
	fx_t[fx_head] = 0.0
	fx_sc[fx_head] = sc
func _update_fx(dt: float) -> void:
	for i in range(fx_nodes.size()):
		var tt: float = float(fx_t[i])
		if tt >= 1.0:
			continue
		tt += dt * 1.6
		fx_t[i] = tt
		var m: MeshInstance3D = fx_nodes[i]
		if tt >= 1.0:
			m.visible = false
			continue
		m.scale = Vector3.ONE * float(fx_sc[i]) * (0.6 + 2.0 * tt)
		var sm: StandardMaterial3D = m.material_override as StandardMaterial3D
		sm.albedo_color.a = (1.0 - tt) * 0.8

# ------------------------------------------------------------------ hud
func _label(parent: Node, fs: int, al: int, boxed_bg: bool) -> Label:
	var l := Label.new()
	l.horizontal_alignment = al as HorizontalAlignment
	l.add_theme_font_size_override("font_size", fs)
	l.add_theme_color_override("font_color", Color.html("#5b3a29"))
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	if boxed_bg:
		var sb := StyleBoxFlat.new()
		sb.bg_color = Color(1.0, 0.96, 0.9, 0.88)
		sb.border_color = Color.html(String(TH.get("accent", "#ff8fb8")))
		sb.set_border_width_all(2)
		sb.set_corner_radius_all(10)
		sb.content_margin_left = 8.0
		sb.content_margin_right = 8.0
		sb.content_margin_top = 5.0
		sb.content_margin_bottom = 5.0
		l.add_theme_stylebox_override("normal", sb)
	parent.add_child(l)
	return l
func _build_hud() -> void:
	var cl := CanvasLayer.new()
	cl.name = "Hud"
	add_child(cl)
	hud_tl = _label(cl, 13, HORIZONTAL_ALIGNMENT_LEFT, true)
	hud_hint = _label(cl, 15, HORIZONTAL_ALIGNMENT_CENTER, true)
	hud_score = _label(cl, 13, HORIZONTAL_ALIGNMENT_LEFT, true)
	hud_sub = _label(cl, 14, HORIZONTAL_ALIGNMENT_CENTER, true)
	hud_ctl = _label(cl, 11, HORIZONTAL_ALIGNMENT_LEFT, true)
	hud_ctl.text = "P1 Corgi: WASD + Space flip\nP2 Chef: Arrows + Enter box\nTab AI buddy | R reset"
	hud_banner = _label(cl, 28, HORIZONTAL_ALIGNMENT_CENTER, true)
	hud_banner.text = ""
	hud_banner.visible = false
	hud_toast = _label(cl, 22, HORIZONTAL_ALIGNMENT_CENTER, false)
	hud_toast.text = ""
	hud_toast.visible = false
func _layout_hud() -> void:
	var raw_vs: Vector2 = get_viewport().get_visible_rect().size
	var vs: Vector2 = Vector2(maxf(raw_vs.x, 1280.0), maxf(raw_vs.y, 720.0))
	hud_tl.position = Vector2(10.0, 10.0)
	hud_tl.size = Vector2(164.0, 100.0)
	hud_hint.position = Vector2(180.0, 8.0)
	hud_hint.size = Vector2(vs.x - 180.0 - 196.0, 44.0)
	hud_score.position = Vector2(vs.x - 190.0, 10.0)
	hud_score.size = Vector2(180.0, 84.0)
	hud_sub.position = Vector2(180.0, vs.y - 8.0 - 40.0)
	hud_sub.size = Vector2(vs.x - 180.0 - 240.0, 40.0)
	hud_ctl.position = Vector2(10.0, vs.y - 8.0 - 62.0)
	hud_ctl.size = Vector2(164.0, 62.0)
	hud_banner.position = Vector2(vs.x * 0.5 - 280.0, vs.y * 0.5 - 130.0)
	hud_banner.size = Vector2(560.0, 130.0)
	hud_toast.position = Vector2(vs.x * 0.5 - 200.0, 70.0)
	hud_toast.size = Vector2(400.0, 36.0)
func _hint_now() -> String:
	if hint_t > 0.0:
		return hint_text
	var sp: float = _lv("beltSpeed")
	var win: float = 2.0 * _pf("padWindow")
	var n: int = int(floor(hint_clock / 7.0)) % 4
	if phase == "intro":
		return "Press any key to open the bakery! Belt speed = distance / time."
	if phase == "clear":
		return "Belts get faster next level: less time to flip!"
	if n == 0:
		return "SPEED: belts move %.1f m/s and the flip pad is %.1f m long, so you get %.2f s to flip!" % [sp, win, win / sp]
	if n == 1:
		return "MATCH: flip each pastry onto the belt with its color and letter, then box what the ticket needs."
	if n == 2:
		return "RATE: %d orders in %d s means one order every %.1f s. Keep the pace!" % [int(_lv("goal")), int(_lv("time")), _lv("time") / maxf(_lv("goal"), 1.0)]
	return "TEAM: Corgi flips with Space (hold W or S to pick the way), Chef boxes with Enter on frosted pastries."
func _combo_mult() -> int:
	return mini(int(_pf("comboMax")), 1 + int(floor(float(combo) / _pf("comboStep"))))
func _update_hud() -> void:
	var raw_vs: Vector2 = get_viewport().get_visible_rect().size
	var vs: Vector2 = Vector2(maxf(raw_vs.x, 1280.0), maxf(raw_vs.y, 720.0))
	hud_hint.size.x = vs.x - 180.0 - 196.0
	hud_sub.position.y = vs.y - 8.0 - 40.0
	var lvn: String = String((LEVELS[lvl] as Dictionary).get("name", ""))
	hud_tl.text = "CORGI CLOUD BAKERY\nL%d %s\nTIME %ds | %.1f m/s\nKoala %s | AI %s" % [lvl + 1, lvn, int(ceil(time_left)), _lv("beltSpeed"), "READY" if helper_ready else ("%d/%d" % [helper, int(_pf("helperEvery"))]), ai_role if ai_on else "off"]
	hud_score.text = "SCORE %d\nORDERS %d/%d\nCOMBO x%d (%d)\nBEST %d" % [score, done, int(_lv("goal")), _combo_mult(), combo, best]
	hud_hint.text = _hint_now()
	var s: String = "ORDERS "
	for ti in range(tickets.size()):
		var k: Dictionary = tickets[ti]
		s += "#%d " % (done + ti + 1)
		for ty in range(TYPES.size()):
			for j in range(int((k["need"] as Array)[ty])):
				if j < int((k["have"] as Array)[ty]):
					s += "[x]"
				else:
					s += "[%s]" % _tletter(ty)
		s += "   "
	if tickets.size() == 0:
		s += "(all boxed!)"
	hud_sub.text = s
	hud_toast.visible = toast_t > 0.0 and hud_toast.text != ""
	if phase == "clear":
		hud_banner.text = "BELL RINGS! Level %d clear\nNext: belts run faster!" % (lvl + 1)
	elif phase == "win":
		hud_banner.text = "ALL ORDERS BOXED!\nScore %d - Space, Enter or R to bake again" % score
	elif phase == "lose":
		hud_banner.text = "The bell rang too soon\n%d of %d orders boxed - Space, Enter or R to retry" % [done, int(_lv("goal"))]
	else:
		hud_banner.text = ""
	hud_banner.visible = hud_banner.text != ""

# ------------------------------------------------------------------ audio helpers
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
		var map: Dictionary = {"flip": "jump", "home": "coin", "box": "putt", "spare": "bump", "coin": "coin", "bell": "victory", "miss": "bump", "win": "victory", "lose": "bump", "helper": "stomp"}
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
	voice_at[clip] = now
	voice_player.stream = stream
	voice_player.play()

# ------------------------------------------------------------------ game logic
func _set_hint(txt: String, secs: float) -> void:
	hint_text = txt
	hint_t = secs
func _toast(txt: String) -> void:
	toast_t = 1.1
	hud_toast.text = txt
func _make_ticket() -> Dictionary:
	var lo: int = int(_lv("ticketMin"))
	var hi: int = int(_lv("ticketMax"))
	var n: int = lo + rng.randi_range(0, maxi(0, hi - lo))
	var need: Array = []
	var have: Array = []
	for i in range(TYPES.size()):
		need.append(0)
		have.append(0)
	for i in range(n):
		var ti: int = rng.randi_range(0, TYPES.size() - 1)
		need[ti] = int(need[ti]) + 1
	return {"need": need, "have": have, "n": n}
func _issue_tickets() -> void:
	while tickets.size() < int(_pf("maxTickets")) and issued < int(_lv("goal")):
		tickets.append(_make_ticket())
		issued += 1
func _clear_items() -> void:
	for o in items:
		var it: Item = o as Item
		if it.node != null:
			it.node.queue_free()
		if it.ent != null:
			it.ent.node.visible = false
	items.clear()
func _start_level(i: int) -> void:
	lvl = i
	time_left = _lv("time")
	tickets.clear()
	issued = 0
	done = 0
	spawn_t = 0.8
	flip_cd = 0.0
	box_cd = 0.0
	_clear_items()
	_issue_tickets()
	_set_hint("Level %d: %s - %d orders before the bell!" % [i + 1, String((LEVELS[i] as Dictionary).get("name", "")), int(_lv("goal"))], 3.5)
func _start_play() -> void:
	if phase != "intro":
		return
	phase = "play"
	phase_t = 0.0
	_voice("guide_party_start")
	_sfx("bell")
func _reset_game() -> void:
	score = 0
	combo = 0
	combo_t = 0.0
	gifts_n = 0
	helper = 0
	helper_ready = false
	flips = 0
	boxed = 0
	missed = 0
	for g in gifts:
		(g as Ent).node.visible = false
	_start_level(0)
	phase = "play"
	phase_t = 0.0
	end_lock = 0.0
func _demand(ty: int) -> int:
	var d: int = 0
	for k in tickets:
		d += maxi(0, int((k["need"] as Array)[ty]) - int((k["have"] as Array)[ty]))
	for o in items:
		var it: Item = o as Item
		if it.kind == "pastry" and it.type == ty:
			d -= 1
	return d
func _needed(ty: int) -> int:
	for i in range(tickets.size()):
		var k: Dictionary = tickets[i]
		if int((k["need"] as Array)[ty]) > int((k["have"] as Array)[ty]):
			return i
	return -1
func _build_pastry(it: Item) -> void:
	var g := Node3D.new()
	var tc: Color = _tcol(it.type)
	_mi(_cmesh("plate", "cyl", 0.5, 0.5, 0.05), _mat(tc, 0.6, 0.3), Vector3(0.0, 0.02, 0.0), g)
	var fr := Node3D.new()
	g.add_child(fr)
	if it.type == 0:
		var c0: MeshInstance3D = _mi(_cmesh("cro0", "cap", 0.17, 0.8, 0.0), _mat(Color.html("#e9a53c")), Vector3(0.0, 0.2, 0.0), g)
		c0.rotation.z = PI / 2.0
		for s in [-1.0, 1.0]:
			var c1: MeshInstance3D = _mi(_cmesh("cro1", "cap", 0.13, 0.5, 0.0), _mat(Color.html("#d9922c")), Vector3(float(s) * 0.34, 0.18, 0.16), g)
			c1.rotation.z = PI / 2.0
			c1.rotation.y = float(s) * 0.7
		_sph(fr, 0.2, Color.html("#fff0b8"), Vector3(0.0, 0.34, 0.0), Vector3(1.6, 0.4, 0.8))
	elif it.type == 1:
		_cyl(g, 0.28, 0.2, 0.28, Color.html("#e8a76c"), Vector3(0.0, 0.17, 0.0))
		_sph(g, 0.3, Color.html("#fff4e0"), Vector3(0.0, 0.34, 0.0))
		_cyl(fr, 0.0, 0.26, 0.32, Color.html("#ff9ebd"), Vector3(0.0, 0.62, 0.0))
		_sph(fr, 0.07, Color.html("#e5384c"), Vector3(0.0, 0.82, 0.0))
	else:
		_tor(g, 0.14, 0.42, Color.html("#b9774a"), Vector3(0.0, 0.18, 0.0))
		var ic: MeshInstance3D = _tor(fr, 0.14, 0.44, Color.html("#ff9ebd"), Vector3(0.0, 0.24, 0.0))
		ic.scale = Vector3(1.0, 0.6, 1.0)
	g.scale = Vector3.ONE * 1.3
	fr.visible = false
	it.node = g
	it.frost = fr
	add_child(g)
func _spawn_item() -> void:
	if rng.randf() < _lv("coinChance"):
		var ce: Ent = null
		for o in coin_pool:
			if not (o as Ent).node.visible:
				ce = o as Ent
				break
		if ce == null:
			return
		var cl: int = rng.randi_range(0, 2)
		ce.node.visible = true
		var ci := Item.new()
		ci.kind = "coin"
		ci.type = -1
		ci.lane = cl
		ci.x = _pf("ovenX") + 1.0
		ci.z = _lane_z(cl)
		ci.y = 0.95
		ci.ent = ce
		items.append(ci)
		return
	var ty: int = rng.randi_range(0, TYPES.size() - 1)
	if rng.randf() < _lv("pNeed"):
		var ds: Array = []
		for k in range(TYPES.size()):
			if _demand(k) > 0:
				ds.append(k)
		if ds.size() > 0:
			ty = int(ds[rng.randi_range(0, ds.size() - 1)])
	var lane: int = ty
	if rng.randf() >= _lv("pHome"):
		var far: int = -1
		if ty == 0:
			far = 2
		elif ty == 2:
			far = 0
		if far >= 0 and rng.randf() < _lv("pFar") * 2.0:
			lane = far
		elif ty == 1:
			lane = 0 if rng.randf() < 0.5 else 2
		else:
			lane = 1
	var it := Item.new()
	it.kind = "pastry"
	it.type = ty
	it.lane = lane
	it.x = _pf("ovenX") + 1.0
	it.z = _lane_z(lane)
	it.y = 0.3
	_build_pastry(it)
	it.node.position = Vector3(it.x, it.y, it.z)
	it.skip = rng.randf() < _pf("aiSlip")
	items.append(it)
func _drop_item(it: Item) -> void:
	if it.node != null:
		it.node.queue_free()
		it.node = null
	if it.ent != null:
		it.ent.node.visible = false
	items.erase(it)
func _award(pts: int, x: float, z: float) -> int:
	var mult: int = _combo_mult()
	var v: int = pts * mult
	score += v
	best = maxi(best, score)
	_toast("+%d" % v)
	return mult
func _do_flip(dir: int) -> bool:
	if flip_cd > 0.0:
		return false
	var cand: Item = null
	var bd: float = 1e9
	var bp: Vector3 = p1_body.position
	for o in items:
		var it: Item = o as Item
		if it.kind != "pastry" or it.state != "belt" or absf(it.x - _pf("padX")) > _pf("padWindow"):
			continue
		var d: float = Vector2(it.x - bp.x, it.z - bp.z).length()
		if d <= _pf("padReach") and d < bd:
			bd = d
			cand = it
	if cand == null:
		return false
	var dd: int = dir
	if dd == 0:
		dd = int(signf(float(cand.type - cand.lane)))
	if dd == 0:
		_set_hint("Already on the %s belt - perfect! Let it ride." % _tname(cand.type), 2.0)
		return false
	var nl: int = clampi(cand.lane + dd, 0, TYPES.size() - 1)
	if nl == cand.lane:
		return false
	var from_lane: int = cand.lane
	cand.state = "flip"
	cand.ft = 0.0
	cand.fz = cand.z
	cand.tz = _lane_z(nl)
	cand.lane = nl
	flip_cd = _pf("flipCooldown")
	flips += 1
	_kick(pads[nl] as Ent)
	_kick(pads[from_lane] as Ent)
	_sfx("flip")
	shake = 0.12
	if nl == cand.type:
		_award(int(_pf("scoreHome")), cand.x, cand.z)
		_burst(cand.x, 1.0, cand.z, _tcol(cand.type), 1.6)
		_sfx("home")
		_set_hint("%s is on its own belt!" % _tname(cand.type), 2.0)
	else:
		_award(int(_pf("scoreFlip")), cand.x, cand.z)
	return true
func _box_item(it: Item, by_helper: bool) -> void:
	if it.kind == "coin":
		score += int(_pf("scoreCoin"))
		time_left += _pf("coinTime")
		_toast("+%d +%ds" % [int(_pf("scoreCoin")), int(_pf("coinTime"))])
		_burst(it.x, 1.0, it.z, Color.html("#ffd24d"), 2.0)
		_sfx("coin")
		_drop_item(it)
		return
	boxed += 1
	var ti: int = _needed(it.type)
	var x: float = it.x
	var z: float = it.z
	if ti >= 0:
		var k: Dictionary = tickets[ti]
		(k["have"] as Array)[it.type] = int((k["have"] as Array)[it.type]) + 1
		combo += 1
		combo_t = _pf("comboWindow")
		_award(int(_pf("scoreMatch")), x, z)
		_burst(x, 1.0, z, _tcol(it.type), 1.6)
		_sfx("box")
		var complete: bool = true
		for ty in range(TYPES.size()):
			if int((k["have"] as Array)[ty]) < int((k["need"] as Array)[ty]):
				complete = false
		if complete:
			_complete_ticket(ti)
	else:
		combo = 0
		score += int(_pf("scoreSpare"))
		_toast("spare +%d" % int(_pf("scoreSpare")))
		_sfx("spare")
	if by_helper:
		_set_hint("Koala saved a pastry!", 2.0)
		_kick(koala_e)
	_drop_item(it)
func _complete_ticket(ti: int) -> void:
	tickets.remove_at(ti)
	done += 1
	score += int(_pf("scoreTicket"))
	best = maxi(best, score)
	gifts_n += 1
	var ge: Ent = gifts[(gifts_n - 1) % gifts.size()] as Ent
	ge.node.visible = true
	_kick(ge)
	_kick(koala_e)
	_burst(p2_body.position.x, 1.6, p2_body.position.z, Color.html("#ff8fb8"), 3.2)
	_sfx("bell")
	_voice("guide_celebrate")
	_toast("ORDER BOXED! +%d" % int(_pf("scoreTicket")))
	helper += 1
	if helper >= int(_pf("helperEvery")) and not helper_ready:
		helper_ready = true
		_sfx("helper")
		_set_hint("Koala helper is ready to save the next missed pastry!", 2.5)
	_issue_tickets()
	if done >= int(_lv("goal")):
		_finish_level()
func _finish_level() -> void:
	score += int(_pf("scoreClear")) + int(floor(time_left)) * int(_pf("scoreTimeLeft"))
	best = maxi(best, score)
	_clear_items()
	if lvl >= LEVELS.size() - 1:
		phase = "win"
		end_lock = _pf("endDelay")
		_sfx("win")
		_voice("guide_party_win")
	else:
		phase = "clear"
		phase_t = 0.0
		_sfx("win")
		_voice("race_final_lap")
func _lose_game() -> void:
	phase = "lose"
	end_lock = _pf("endDelay")
	_clear_items()
	_sfx("lose")
	_voice("race_bump")
func _tick(dt: float) -> void:
	var sp: float = _lv("beltSpeed")
	time_left -= dt
	if combo_t > 0.0:
		combo_t -= dt
		if combo_t <= 0.0:
			combo = 0
	flip_cd = maxf(0.0, flip_cd - dt)
	box_cd = maxf(0.0, box_cd - dt)
	spawn_t -= dt
	if spawn_t <= 0.0:
		_spawn_item()
		spawn_t += _lv("spawnEvery") * (0.8 + 0.4 * rng.randf())
	var i: int = items.size() - 1
	while i >= 0:
		if i >= items.size():
			i = items.size() - 1
			if i < 0:
				break
		var it: Item = items[i] as Item
		i -= 1
		it.x += sp * dt
		if it.state == "flip":
			it.ft += dt
			var u: float = minf(1.0, it.ft / _pf("flipTime"))
			var e: float = u * u * (3.0 - 2.0 * u)
			it.z = it.fz + (it.tz - it.fz) * e
			it.y = 0.3 + sin(u * PI) * _pf("flipArc")
			if u >= 1.0:
				it.state = "belt"
				it.y = 0.3
				it.z = it.tz
		if not it.frosted and it.kind == "pastry" and it.x >= _pf("frostX"):
			it.frosted = true
			it.frost.visible = true
			_burst(it.x, 1.2, it.z, Color.WHITE, 1.0)
		if it.x > _pf("endX"):
			if helper_ready and it.kind == "pastry":
				helper_ready = false
				helper = 0
				_box_item(it, true)
			else:
				if it.kind == "pastry":
					missed += 1
					combo = 0
					_sfx("miss")
				_drop_item(it)
	if time_left <= 0.0:
		time_left = 0.0
		if phase == "play":
			_lose_game()
func _do_box() -> void:
	if box_cd > 0.0:
		return
	var cand: Item = null
	var bd: float = 1e9
	var bp: Vector3 = p2_body.position
	for o in items:
		var it: Item = o as Item
		if it.x < _pf("frostX") or (it.kind == "pastry" and not it.frosted):
			continue
		var dx: float = absf(it.x - bp.x)
		var dz: float = absf(it.z - bp.z)
		if dx > _pf("catchRX") or dz > _pf("catchRZ"):
			continue
		if dx + dz < bd:
			bd = dx + dz
			cand = it
	box_cd = _pf("boxCooldown") if cand != null else 0.12
	if cand != null:
		_box_item(cand, false)

# ------------------------------------------------------------------ ai buddy
func _ai_p1() -> Dictionary:
	var tgt: Item = null
	var pxx: float = _pf("padX")
	var pw: float = _pf("padWindow")
	for o in items:
		var it: Item = o as Item
		if it.kind == "pastry" and not it.skip and it.state == "belt" and it.type != it.lane and it.x < pxx + pw * 0.6:
			if tgt == null or it.x > tgt.x:
				tgt = it
	var p: Vector3 = p1_body.position
	var tz: float = 1.7
	if tgt != null:
		tz = tgt.z
	else:
		var nx: Item = null
		for o in items:
			var it2: Item = o as Item
			if it2.kind == "pastry" and it2.x < pxx and (nx == null or it2.x > nx.x):
				nx = it2
		if nx != null:
			tz = nx.z
	var ax: float = clampf((pxx - 0.3 - p.x) * 2.5, -1.0, 1.0)
	var az: float = clampf((tz - p.z) * 3.0, -1.0, 1.0)
	var act: bool = false
	var dir: int = 0
	if tgt != null and absf(tgt.x - pxx) < pw * 0.55 and Vector2(tgt.x - p.x, tgt.z - p.z).length() < _pf("padReach") - 0.3:
		act = true
		dir = int(signf(float(tgt.type - tgt.lane)))
	if absf(ax) < 0.12:
		ax = 0.0
	if absf(az) < 0.12:
		az = 0.0
	return {"ax": ax, "az": az, "act": act, "dir": dir}
func _ai_p2() -> Dictionary:
	var tgt: Item = null
	var p: Vector3 = p2_body.position
	for o in items:
		var it: Item = o as Item
		if it.x > _pf("endX") - 0.2 or it.x < p.x - 1.2 or it.x < _pf("frostX") - 4.0:
			continue
		if it.kind == "pastry" and (it.skip or _needed(it.type) < 0):
			continue
		if tgt == null or it.x < tgt.x:
			tgt = it
	var tx: float = 5.5
	var tz: float = 1.7
	var act: bool = false
	if tgt != null:
		tx = clampf(tgt.x, _pf("p2MinX"), _pf("p2MaxX"))
		tz = tgt.z
		act = tgt.x >= _pf("frostX") and (tgt.kind == "coin" or tgt.frosted) and absf(tgt.x - p.x) < 0.9 and absf(tgt.z - p.z) < 1.0
	var ax: float = clampf((tx - p.x) * 3.0, -1.0, 1.0)
	var az: float = clampf((tz - p.z) * 3.0, -1.0, 1.0)
	if absf(ax) < 0.1:
		ax = 0.0
	if absf(az) < 0.1:
		az = 0.0
	return {"ax": ax, "az": az, "act": act, "dir": 0}

# ------------------------------------------------------------------ input and movement
func _p1_axes() -> Vector2:
	var ax: float = 0.0
	var az: float = 0.0
	if Input.is_key_pressed(KEY_D) or (Input.is_action_pressed("move_right") and not Input.is_key_pressed(KEY_RIGHT)):
		ax += 1.0
	if Input.is_key_pressed(KEY_A) or (Input.is_action_pressed("move_left") and not Input.is_key_pressed(KEY_LEFT)):
		ax -= 1.0
	if Input.is_key_pressed(KEY_S) or (Input.is_action_pressed("move_back") and not Input.is_key_pressed(KEY_DOWN)):
		az += 1.0
	if Input.is_key_pressed(KEY_W) or (Input.is_action_pressed("move_forward") and not Input.is_key_pressed(KEY_UP)):
		az -= 1.0
	return Vector2(ax, az)
func _p2_axes() -> Vector2:
	var ax: float = 0.0
	var az: float = 0.0
	if Input.is_key_pressed(KEY_RIGHT):
		ax += 1.0
	if Input.is_key_pressed(KEY_LEFT):
		ax -= 1.0
	if Input.is_key_pressed(KEY_DOWN):
		az += 1.0
	if Input.is_key_pressed(KEY_UP):
		az -= 1.0
	return Vector2(ax, az)
func _control() -> void:
	var h1: Vector2 = _p1_axes()
	var h2: Vector2 = _p2_axes()
	var gp: Array = Input.get_connected_joypads()
	for i in range(mini(gp.size(), 2)):
		var id: int = int(gp[i])
		var gv := Vector2(Input.get_joy_axis(id, JOY_AXIS_LEFT_X), Input.get_joy_axis(id, JOY_AXIS_LEFT_Y))
		if gv.length() < 0.2:
			gv = Vector2.ZERO
		if i == 0:
			h1 += gv
		else:
			h2 += gv
		var ga: bool = Input.is_joy_button_pressed(id, JOY_BUTTON_A)
		if ga and not bool(pad_prev[i]):
			if i == 0:
				pend_flip = true
			else:
				pend_box = true
		pad_prev[i] = ga
	h1 = h1.limit_length(1.0)
	h2 = h2.limit_length(1.0)
	var f_now: bool = Input.is_key_pressed(KEY_SPACE) or Input.is_action_pressed("jump")
	if f_now and not flip_prev:
		pend_flip = true
	flip_prev = f_now
	var b_now: bool = Input.is_key_pressed(KEY_ENTER) or Input.is_key_pressed(KEY_KP_ENTER)
	if b_now and not box_prev:
		pend_box = true
	box_prev = b_now
	var h1_act: bool = h1.length() > 0.1 or f_now
	var h2_act: bool = h2.length() > 0.1 or b_now
	if h1_act:
		seen_p1 = true
		last_h1 = t
	if h2_act:
		seen_p2 = true
		last_h2 = t
	if phase == "intro" and (h1_act or h2_act or pend_flip or pend_box):
		_start_play()
	if (phase == "win" or phase == "lose") and end_lock <= 0.0 and (pend_flip or pend_box):
		pend_flip = false
		pend_box = false
		_reset_game()
	var tab_now: bool = Input.is_key_pressed(KEY_TAB)
	if tab_now and not tab_prev:
		ai_on = not ai_on
		_set_hint("AI buddy is helping the missing player." if ai_on else "AI buddy is resting. Humans only!", 2.5)
	tab_prev = tab_now
	var r_now: bool = Input.is_key_pressed(KEY_R)
	if r_now and not r_prev:
		_reset_game()
	r_prev = r_now
	var c1: bool = ai_on and (t - last_h1 > 6.0)
	var c2: bool = ai_on and (t - last_h2 > 6.0)
	ai_role = "BOTH" if (c1 and c2) else ("P1" if c1 else ("P2" if c2 else "off"))
	var dir: int = 0
	p1v = h1
	p2v = h2
	if c1:
		var r1: Dictionary = _ai_p1()
		p1v = Vector2(float(r1["ax"]), float(r1["az"]))
		if bool(r1["act"]):
			pend_flip = true
			dir = int(r1["dir"])
	elif absf(h1.y) > 0.3:
		dir = int(signf(h1.y))
	if c2:
		var r2: Dictionary = _ai_p2()
		p2v = Vector2(float(r2["ax"]), float(r2["az"]))
		if bool(r2["act"]):
			pend_box = true
	if phase == "intro" and (pend_flip or pend_box):
		_start_play()
	if pend_flip:
		pend_flip = false
		if phase == "play":
			_do_flip(dir)
	if pend_box:
		pend_box = false
		if phase == "play":
			_do_box()
func _move_player(body: CharacterBody3D, axes: Vector2, spd: float, minx: float, maxx: float, dt: float, yaw_v: float) -> float:
	var a: Vector2 = axes.limit_length(1.0)
	var k: float = minf(1.0, dt * 14.0)
	var vx: float = body.velocity.x + (a.x * spd - body.velocity.x) * k
	var vz: float = body.velocity.z + (a.y * spd - body.velocity.z) * k
	var vy: float = body.velocity.y - 20.0 * dt
	if body.is_on_floor():
		vy = 0.0
	body.velocity = Vector3(vx, vy, vz)
	body.move_and_slide()
	body.position.x = clampf(body.position.x, minx, maxx)
	body.position.z = clampf(body.position.z, -_pf("zLimit"), _pf("zLimit"))
	var yaw: float = yaw_v
	if Vector2(vx, vz).length() > 0.8:
		var d: float = atan2(vx, vz) - yaw
		while d > PI:
			d -= TAU
		while d < -PI:
			d += TAU
		yaw += d * minf(1.0, dt * 12.0)
	return yaw
func _physics_process(dt: float) -> void:
	t += dt
	hint_clock += dt
	if hint_t > 0.0:
		hint_t -= dt
	if end_lock > 0.0:
		end_lock -= dt
	if toast_t > 0.0:
		toast_t -= dt
	if sfx_life > 0.0:
		sfx_life -= dt
		if sfx_life <= 0.0:
			_sfx_release()
	_control()
	p1_yaw = _move_player(p1_body, p1v, _pf("p1Speed"), _pf("p1MinX"), _pf("p1MaxX"), dt, p1_yaw)
	p2_yaw = _move_player(p2_body, p2v, _pf("p2Speed"), _pf("p2MinX"), _pf("p2MaxX"), dt, p2_yaw)
	if phase == "intro":
		phase_t += dt
		if phase_t > _pf("introTime"):
			_start_play()
	elif phase == "play":
		_tick(dt)
	elif phase == "clear":
		phase_t += dt
		if phase_t > _pf("clearTime"):
			_start_level(lvl + 1)
			phase = "play"
			phase_t = 0.0

# ------------------------------------------------------------------ render
func _process(dt: float) -> void:
	var sp: float = _lv("beltSpeed")
	var off: float = fposmod(t * sp, 1.3)
	for i in range(bars.size()):
		var b: MeshInstance3D = bars[i]
		var lane: int = i / 18
		var k: int = i % 18
		b.position = Vector3(-11.7 + float(k) * 1.3 + off, 0.26, _lane_z(lane))
		b.visible = b.position.x < 11.8
	for o in items:
		var it: Item = o as Item
		if it.node != null:
			it.node.position = Vector3(it.x, it.y, it.z)
			it.node.rotation.y += dt * (9.0 if it.state == "flip" else 0.4)
		if it.ent != null:
			it.ent.node.position = Vector3(it.x, it.y, it.z)
			it.ent.node.rotation.y += dt * 3.0
	for i in range(pad_hi_mats.size()):
		var on: bool = false
		for o in items:
			var it2: Item = o as Item
			if it2.kind == "pastry" and it2.state == "belt" and it2.lane == i and absf(it2.x - _pf("padX")) < _pf("padWindow"):
				on = true
		var hm: StandardMaterial3D = pad_hi_mats[i]
		hm.albedo_color.a = (0.45 + 0.2 * sin(t * 14.0)) if on else 0.14
	var q1: Vector3 = p1_body.position
	var q2: Vector3 = p2_body.position
	corgi_e.node.rotation.y = p1_yaw
	chef_e.node.rotation.y = p2_yaw
	ring1.position = Vector3(q1.x, 0.34, q1.z)
	ring2.position = Vector3(q2.x, 0.34, q2.z)
	catch_box.position = Vector3(q2.x, 0.33, q2.z)
	_anim_ent(corgi_e, dt, Vector2(p1_body.velocity.x, p1_body.velocity.z).length() > 0.8)
	_anim_ent(chef_e, dt, Vector2(p2_body.velocity.x, p2_body.velocity.z).length() > 0.8)
	for e in all_ents:
		var en: Ent = e as Ent
		if en != corgi_e and en != chef_e and en.node.visible:
			_anim_ent(en, dt, false)
	for c in clouds:
		var cn: Node3D = c
		cn.position.x += dt * 0.4
		if cn.position.x > 30.0:
			cn.position.x = -30.0
	shake = maxf(0.0, shake - dt)
	cam.position = Vector3((randf() - 0.5) * shake * 0.8 if shake > 0.0 else 0.0, 15.0, 14.6)
	cam.look_at(Vector3(0.0, 0.0, -0.6), Vector3.UP)
	_update_fx(dt)
	_layout_hud()
	_update_hud()
func get_state() -> Dictionary:
	return {"phase": phase, "t": t, "score": score, "level": lvl + 1, "time_left": time_left, "orders_done": done,
		"combo": combo, "boxed": boxed, "flips": flips, "missed": missed, "items": items.size(),
		"p1": Vector2(p1_body.position.x, p1_body.position.z), "p2": Vector2(p2_body.position.x, p2_body.position.z),
		"ai": ai_on, "ai_role": ai_role}
func _exit_tree() -> void:
	if voice_player != null:
		voice_player.stop()
		voice_player.stream = null
	voice_player = null
	if is_instance_valid(sfx) and sfx.has_method("_exit_tree"):
		sfx.call("_exit_tree")
	sfx = null
	sfx_script = null
	items.clear()
	tickets.clear()
	all_ents.clear()
	pads.clear()
	arches.clear()
	gifts.clear()
	coin_pool.clear()
	bars.clear()
	pad_hi.clear()
	pad_hi_mats.clear()
	clouds.clear()
	fx_nodes.clear()
	fx_t.clear()
	fx_sc.clear()
	voice_at.clear()
	_mats.clear()
	_meshes.clear()
	_gltf_cache.clear()
	_gltf_docs.clear()
	_gltf_states.clear()
	corgi_e = null
	chef_e = null
	koala_e = null
	rng = null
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
