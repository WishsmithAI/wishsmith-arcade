// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// MIT License - Wishsmith
// Corgi Cloud Bakery: 2P pastry factory (P1 Corgi flips pastries onto matching belts, P2 Chef boxes the orders).
import * as THREE from './toybox_juice/vendor/three.module.js';
import { GLTFLoader } from './toybox_juice/vendor/GLTFLoader.js';
import * as SkeletonUtils from './toybox_juice/vendor/SkeletonUtils.js';

const RECIPE = {"id":"bakery_conveyor_rush","title":"Corgi Cloud Bakery","genre":"bakery_conveyor_rush","theme":{"sky":"#fff1d6","ground":"#f8dcc0","accent":"#ff8fb8"},"params":{"laneZ":[-3.4,0,3.4],"ovenX":-11.4,"padX":-6.4,"padWindow":1.3,"padReach":2.3,"frostX":0,"endX":11.6,"p1Speed":8.2,"p2Speed":7.8,"p1MinX":-10,"p1MaxX":-1.5,"p2MinX":1.8,"p2MaxX":10.6,"zLimit":5.4,"catchRX":1.5,"catchRZ":1.7,"flipTime":0.3,"flipCooldown":0.2,"flipArc":1.5,"boxCooldown":0.25,"introTime":2.2,"clearTime":3.4,"endDelay":1.4,"maxTickets":3,"comboWindow":5,"comboStep":2,"comboMax":5,"coinTime":2,"helperEvery":2,"aiSlip":0.15,"scoreFlip":10,"scoreHome":20,"scoreMatch":50,"scoreSpare":5,"scoreTicket":300,"scoreCoin":100,"scoreClear":500,"scoreTimeLeft":10,"types":[{"name":"croissant","letter":"C","color":"#f0b445"},{"name":"cupcake","letter":"U","color":"#ff8fb8"},{"name":"donut","letter":"D","color":"#b9774a"}],"levels":[{"name":"Morning Batch","time":70,"beltSpeed":2.8,"spawnEvery":1.9,"goal":3,"ticketMin":2,"ticketMax":3,"pHome":0.45,"pFar":0,"pNeed":0.6,"coinChance":0.12},{"name":"Lunch Rush","time":75,"beltSpeed":3.8,"spawnEvery":1.5,"goal":5,"ticketMin":2,"ticketMax":4,"pHome":0.35,"pFar":0.15,"pNeed":0.6,"coinChance":0.1},{"name":"Rush-Hour Bell","time":80,"beltSpeed":5,"spawnEvery":1.2,"goal":6,"ticketMin":3,"ticketMax":4,"pHome":0.3,"pFar":0.3,"pNeed":0.65,"coinChance":0.1}]}};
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
