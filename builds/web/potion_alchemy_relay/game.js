// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// MIT License - Wishsmith
// Critter Brew Cauldron - generated web target (Three.js). Co-op dusk-forest alchemy kitchen.
import * as THREE from './toybox_juice/vendor/three.module.js';
import { GLTFLoader } from './toybox_juice/vendor/GLTFLoader.js';
import * as SkeletonUtils from './toybox_juice/vendor/SkeletonUtils.js';

const CFG = {"id":"potion_alchemy_relay","genre":"potion_alchemy_relay","title":"Critter Brew Cauldron","theme":{"sky":"#4c1d95","ground":"#166534","accent":"#f0abfc"},"params":{"lives":5,"comboWindow":16,"comboStep":0.5,"maxMult":3,"perItem":40,"freshMax":60,"coinValue":15,"coinLife":10,"zapScore":25,"roundBonus":300,"timeBonusPerSec":5,"sourPenalty":20,"sourFlush":1.6,"titleAuto":3.5,"briefTime":2.4,"clearTime":3,"speeds":{"p1":7,"p2":7.4},"arena":{"x":9.6,"z":5.6},"cauldron":{"x":0,"z":-2.4,"r":1.15,"dropR":2.3,"stirR":2.7},"well":{"x":7.4,"z":1,"useR":2.4,"cooldown":2.2,"flight":0.9},"patches":[{"x":-7.4,"z":-3,"kind":0},{"x":-7.4,"z":0.4,"kind":1},{"x":-7.4,"z":3.6,"kind":2}],"grabR":2,"shooR":1.9,"zapR":2.8,"zapCd":0.45,"stirCd":0.1,"p1Start":{"x":-3.5,"z":2.8},"p2Start":{"x":3.5,"z":2.8},"kinds":[{"id":"ember","name":"Ember","color":"#fb7185"},{"id":"frost","name":"Frost","color":"#67e8f9"},{"id":"moss","name":"Moss","color":"#a3e635"},{"id":"crystal","name":"Crystal","color":"#f0abfc"}],"potions":[{"name":"Spark Tonic","color":"#fb7185","recipe":[0,1]},{"name":"Mossy Mist","color":"#a3e635","recipe":[2,2]},{"name":"Glow Drops","color":"#f0abfc","recipe":[2,3]},{"name":"Frost Fizz","color":"#67e8f9","recipe":[1,1,0]},{"name":"Dusk Delight","color":"#c084fc","recipe":[0,2,3]},{"name":"Starlight Brew","color":"#fde047","recipe":[1,2,3,3]},{"name":"Gremlin Gulp","color":"#fb923c","recipe":[0,0,1,2]}],"rounds":{"quota":[3,4,5,6],"time":[75,80,85,90],"patience":[48,44,40,36],"maxTickets":[2,2,3,3],"ticketGap":[8,6.5,5.5,4.5],"gremlinGap":[16,12,9,7],"gremlinMax":[1,1,2,2],"gremlinSpeed":[2.2,2.6,3,3.4],"stirTaps":[3,4,4,5],"regrow":[2,2.6,3,3.4],"pool":[[0,1,2],[0,1,2,3],[2,3,4,5],[3,4,5,6]]},"seed":20260612,"assets":["anim_hero_wizard","anim_hero_gardener","plat_bouncy_mushroom","creature_slime_crystal","anim_cozy_lantern_sway","prop_campfire_cozy","landmark_wishing_well","plat_star_coin"]}};
const P = CFG.params;
const TH = CFG.theme;
const NR = P.rounds.quota.length;
const NK = P.kinds.length;
const C = P.cauldron;
const W = P.well;

// early passport (synchronous, before any asset work)
window.__WISHSMITH_PASSPORT__ = Object.assign(window.__WISHSMITH_PASSPORT__ || {}, {
  schema: 'wishsmith.passport_runtime/1',
  game_id: CFG.id,
  genre: CFG.genre,
  getState: () => { try { return snapshot(); } catch (e) { return { phase: 'loading', score: 0, round: 0 }; } },
  sendKey: (code, holdMs) => {
    try {
      window.dispatchEvent(new KeyboardEvent('keydown', { code, key: code, bubbles: true }));
      setTimeout(() => { try { window.dispatchEvent(new KeyboardEvent('keyup', { code, key: code, bubbles: true })); } catch (e) { /* ignore */ } }, Math.max(0, holdMs == null ? 120 : holdMs));
    } catch (e) { /* ignore */ }
  },
});

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let rng = mulberry32(P.seed);
const rnd = (a, b) => a + (b - a) * rng();
const lerpAngle = (a, b, t) => { let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * clamp(t, 0, 1); };

// ---------------------------------------------------------------- game state
const G = {
  phase: 'title', phaseT: 0, round: 0, score: 0, lives: P.lives, served: 0, streak: 0, bestStreak: 0, sinceServe: 99,
  timeLeft: 0, ticketSerial: 0, ticketT: 0, gremlinT: 0, totalServed: 0, zaps: 0, stolen: 0, coinsGot: 0, shake: 0, won: false, lost: false, why: '', gremlinsSeen: 0,
};
const tickets = [];
const gremlins = [];
const coins = [];
const flights = [];
const cauldron = { contents: [], stirN: 0, state: 'empty', sourT: 0, brewId: -1, pulse: 0 };
const patches = P.patches.map((p) => ({ x: p.x, z: p.z, kind: p.kind, ready: true, regrowT: 0, bounce: 0 }));
const well = { cd: 0 };
const pl = [
  { x: P.p1Start.x, z: P.p1Start.z, vx: 0, vz: 0, carry: -1, face: 0, hop: 0, cd: 0, speed: 0 },
  { x: P.p2Start.x, z: P.p2Start.z, vx: 0, vz: 0, carry: -1, face: 0, hop: 0, cd: 0, speed: 0 },
];
const seen = [false, false];
let aiOn = true;
let aiManual = false;
let aiRole = 1;
const ai = [{ t: 0, tap: 0 }, { t: 0, tap: 0 }];

// ---------------------------------------------------------------- input
const keys = new Set();
const edges = new Set();
const padPrev = [];
const padMove = [{ x: 0, z: 0 }, { x: 0, z: 0 }];
const padAct = [false, false];
const GAME_KEYS = ['Space', 'Enter', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab', 'KeyW', 'KeyA', 'KeyS', 'KeyD'];
window.addEventListener('keydown', (e) => {
  const c = e.code;
  if (GAME_KEYS.indexOf(c) >= 0) { try { e.preventDefault(); } catch (er) { /* ignore */ } }
  if (!keys.has(c)) edges.add(c);
  keys.add(c);
  ensureAudio();
});
window.addEventListener('keyup', (e) => { keys.delete(e.code); });
window.addEventListener('blur', () => { keys.clear(); });

function pollPads() {
  padMove[0].x = padMove[0].z = padMove[1].x = padMove[1].z = 0;
  padAct[0] = padAct[1] = false;
  let pads = [];
  try { pads = navigator.getGamepads ? Array.from(navigator.getGamepads()) : []; } catch (e) { pads = []; }
  for (let i = 0; i < 4; i++) {
    const gp = pads[i];
    if (!gp) { padPrev[i] = false; continue; }
    const owner = i % 2;
    let x = gp.axes[0] || 0; let z = gp.axes[1] || 0;
    const b = gp.buttons || [];
    if (b[14] && b[14].pressed) x = -1;
    if (b[15] && b[15].pressed) x = 1;
    if (b[12] && b[12].pressed) z = -1;
    if (b[13] && b[13].pressed) z = 1;
    if (Math.hypot(x, z) < 0.18) { x = 0; z = 0; }
    padMove[owner].x += x; padMove[owner].z += z;
    const a = !!(b[0] && b[0].pressed);
    if (a && !padPrev[i]) padAct[owner] = true;
    padPrev[i] = a;
  }
}
function humanInput(i) {
  let x = 0; let z = 0; let act = false;
  if (i === 0) {
    x = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0);
    z = (keys.has('KeyS') ? 1 : 0) - (keys.has('KeyW') ? 1 : 0);
    act = edges.has('Space');
  } else {
    x = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0);
    z = (keys.has('ArrowDown') ? 1 : 0) - (keys.has('ArrowUp') ? 1 : 0);
    act = edges.has('Enter');
  }
  x += padMove[i].x; z += padMove[i].z;
  if (padAct[i]) act = true;
  const m = Math.hypot(x, z);
  if (m > 1) { x /= m; z /= m; }
  if (m > 0.01 || act) seen[i] = true;
  return { x, z, act };
}

// ---------------------------------------------------------------- audio
const AU = { ctx: null, master: null, noise: null, lastBark: {}, lastAny: 0 };
function voice(id) { try { const a = new Audio('./voices/opus/' + id + '.ogg'); a.volume = 0.8; a.play().catch(() => {}); } catch (e) { /* ignore */ } }
function bark(id, force) {
  const t = performance.now();
  if (!force && t - AU.lastAny < 3500) return;
  if (AU.lastBark[id] && t - AU.lastBark[id] < 9000) return;
  AU.lastBark[id] = t; AU.lastAny = t;
  voice(id);
}
function ensureAudio() {
  try {
    if (AU.ctx) { if (AU.ctx.state === 'suspended') AU.ctx.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    const master = ctx.createGain(); master.gain.value = 0.5;
    master.connect(ctx.destination);
    const nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = nb.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    AU.ctx = ctx; AU.master = master; AU.noise = nb;
    ctx.resume().catch(() => {});
  } catch (e) { AU.ctx = null; }
}
function tone(type, f0, f1, when, dur, vol) {
  const c = AU.ctx; if (!c) return;
  try {
    const o = c.createOscillator(); const g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, when);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), when + dur);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), when + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    o.connect(g); g.connect(AU.master);
    o.start(when); o.stop(when + dur + 0.03);
  } catch (e) { /* ignore */ }
}
function noiseHit(when, dur, vol, ftype, freq) {
  const c = AU.ctx; if (!c) return;
  try {
    const s = c.createBufferSource(); s.buffer = AU.noise;
    const f = c.createBiquadFilter(); f.type = ftype; f.frequency.value = freq;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, when); g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    s.connect(f); f.connect(g); g.connect(AU.master);
    s.start(when); s.stop(when + dur + 0.02);
  } catch (e) { /* ignore */ }
}
function sfx(name) {
  const c = AU.ctx; if (!c || c.state !== 'running') return;
  const t = c.currentTime + 0.005;
  switch (name) {
    case 'grab': tone('sine', 400, 900, t, 0.12, 0.25); break;
    case 'drop': tone('triangle', 520, 300, t, 0.14, 0.25); noiseHit(t, 0.1, 0.2, 'lowpass', 900); break;
    case 'crystal': tone('sine', 700, 1500, t, 0.3, 0.2); tone('triangle', 1400, 2100, t + 0.08, 0.25, 0.14); break;
    case 'stir': tone('triangle', 300, 420, t, 0.08, 0.2); noiseHit(t, 0.12, 0.12, 'bandpass', 700); break;
    case 'serve': [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, t + i * 0.07, 0.16, 0.2)); break;
    case 'zap': noiseHit(t, 0.18, 0.3, 'highpass', 3000); tone('sawtooth', 900, 120, t, 0.18, 0.18); break;
    case 'steal': tone('square', 300, 120, t, 0.22, 0.16); break;
    case 'coin': tone('square', 988, 1319, t, 0.1, 0.14); break;
    case 'sour': tone('sawtooth', 220, 70, t, 0.4, 0.2); noiseHit(t, 0.3, 0.2, 'lowpass', 500); break;
    case 'expire': tone('sawtooth', 400, 100, t, 0.5, 0.2); break;
    case 'deny': tone('square', 160, 120, t, 0.12, 0.15); break;
    case 'clear': [523, 659, 784, 1047, 1319].forEach((f, i) => tone('square', f, f, t + i * 0.09, 0.2, 0.12)); break;
    case 'win': [523, 659, 784, 1047, 784, 1047, 1319, 1568].forEach((f, i) => tone('square', f, f, t + i * 0.11, 0.24, 0.13)); break;
    case 'lose': [392, 330, 262, 196].forEach((f, i) => tone('sawtooth', f, f * 0.96, t + i * 0.18, 0.3, 0.14)); break;
    case 'start': tone('triangle', 440, 880, t, 0.25, 0.2); break;
    default: break;
  }
}

// ---------------------------------------------------------------- renderer + scene
const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(1280, 720, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = (parseInt(THREE.REVISION, 10) >= 182) ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
function gradTex(stops) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 256);
  stops.forEach((s) => gr.addColorStop(s[0], s[1]));
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
scene.background = gradTex([[0, TH.sky], [0.55, '#7e3aa8'], [1, '#f0abfc']]);
scene.fog = new THREE.Fog(new THREE.Color('#6d3aa8'), 16, 42);

const camera = new THREE.PerspectiveCamera(40, 1280 / 720, 0.1, 120);
const CAM_BASE = new THREE.Vector3(0, 13.2, 12.2);
const CAM_LOOK = new THREE.Vector3(0, 0.4, -0.3);
camera.position.copy(CAM_BASE); camera.lookAt(CAM_LOOK);

scene.add(new THREE.HemisphereLight(0x9bb4ff, 0x14532d, 0.9));
const key = new THREE.DirectionalLight(0xffc98a, 2.1);
key.position.set(8, 16, 9); key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
Object.assign(key.shadow.camera, { left: -15, right: 15, top: 12, bottom: -12, near: 1, far: 50 });
scene.add(key);
const rim = new THREE.DirectionalLight(0xf0abfc, 1.3);
rim.position.set(-9, 7, -12); scene.add(rim);
const fireLight = new THREE.PointLight(0xff8a3c, 26, 11, 1.6);
fireLight.position.set(C.x, 1.2, C.z + 0.4); scene.add(fireLight);
const lampLights = [];
[[-9.3, -5.2], [9.3, -5.2]].forEach((p) => { const l = new THREE.PointLight(0xffd27a, 14, 9, 1.8); l.position.set(p[0], 2.4, p[1]); scene.add(l); lampLights.push(l); });

const M = (color, o) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.75, metalness: 0.05 }, o || {}));
function mesh(geo, mat, x, y, z, shadow) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0);
  if (shadow !== false) { m.castShadow = true; m.receiveShadow = true; }
  return m;
}
const ground = mesh(new THREE.PlaneGeometry(70, 46), M(TH.ground, { roughness: 0.95 }), 0, 0, -2, false);
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
const clearing = mesh(new THREE.CircleGeometry(4.2, 40), M('#14532d', { roughness: 1 }), C.x, 0.01, C.z + 0.4, false);
clearing.rotation.x = -Math.PI / 2; scene.add(clearing);
const path = mesh(new THREE.PlaneGeometry(17, 2.4), M('#365314', { roughness: 1 }), 0, 0.012, 2.8, false);
path.rotation.x = -Math.PI / 2; scene.add(path);

function tree(x, z, s) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.22 * s, 0.32 * s, 1.4 * s, 7), M('#5b3a29'), 0, 0.7 * s, 0));
  const cols = ['#14532d', '#166534', '#0f3d2e'];
  for (let i = 0; i < 3; i++) g.add(mesh(new THREE.ConeGeometry((1.7 - i * 0.4) * s, (2.1 - i * 0.3) * s, 8), M(cols[i]), 0, (1.9 + i * 1.1) * s, 0));
  g.position.set(x, 0, z); scene.add(g);
}
for (let i = 0; i < 11; i++) tree(-14 + i * 2.8 + (i % 2) * 0.7, -8.2 - (i % 3) * 1.1, 1.2 + (i % 3) * 0.25);
for (let i = 0; i < 4; i++) { tree(-13.5 - (i % 2), -3 + i * 3.4, 1.1 + (i % 2) * 0.3); tree(13.5 + (i % 2), -3 + i * 3.4, 1.1 + (i % 2) * 0.3); }

// fireflies
const ffCount = 70;
const ffGeo = new THREE.BufferGeometry();
const ffPos = new Float32Array(ffCount * 3); const ffSeed = [];
for (let i = 0; i < ffCount; i++) { ffSeed.push([rnd(-12, 12), rnd(0.5, 4), rnd(-8, 5), rnd(0, 6.28)]); }
ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
const ffMat = new THREE.PointsMaterial({ color: 0xf0abfc, size: 0.18, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
const fireflies = new THREE.Points(ffGeo, ffMat); fireflies.frustumCulled = false; scene.add(fireflies);

// ---------------------------------------------------------------- textures + VFX pools
function dotTex(rays) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  if (rays) {
    g.translate(64, 64);
    for (let i = 0; i < 8; i++) {
      g.rotate(Math.PI / 4);
      const lg = g.createLinearGradient(0, 0, 62, 0); lg.addColorStop(0, 'rgba(255,255,255,0.95)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = lg; g.beginPath(); g.moveTo(0, -3); g.lineTo(62, 0); g.lineTo(0, 3); g.closePath(); g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const TEX_DOT = dotTex(false);
const TEX_STAR = dotTex(true);
function spriteMat(tex, color) { return new THREE.SpriteMaterial({ map: tex, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); }
const parts = [];
for (let i = 0; i < 160; i++) { const s = new THREE.Sprite(spriteMat(TEX_DOT, 0xffffff)); s.visible = false; scene.add(s); parts.push({ s, vx: 0, vy: 0, vz: 0, life: 0, max: 1, size: 0.3 }); }
const stars = [];
for (let i = 0; i < 10; i++) { const s = new THREE.Sprite(spriteMat(TEX_STAR, 0xffffff)); s.visible = false; scene.add(s); stars.push({ s, life: 0, max: 0.6, size: 3 }); }
const rings = [];
for (let i = 0; i < 14; i++) {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m); rings.push({ m, life: 0, max: 0.7, size: 3 });
}
function ring(x, z, color, size, life) {
  const r = rings.find((q) => q.life <= 0); if (!r) return;
  r.life = r.max = life || 0.7; r.size = size; r.m.position.set(x, 0.08, z); r.m.material.color.set(color); r.m.visible = true;
}
function starburst(x, y, z, color, size) {
  const s = stars.find((q) => q.life <= 0); if (!s) return;
  s.life = s.max = 0.6; s.size = size; s.s.position.set(x, y, z); s.s.material.color.set(color); s.s.visible = true;
}
function burst(x, y, z, color, n, spd, life) {
  for (let i = 0; i < n; i++) {
    const p = parts.find((q) => q.life <= 0); if (!p) return;
    const a = rng() * 6.283; const e = rnd(0.2, 1); const sp = spd * rnd(0.4, 1);
    p.vx = Math.cos(a) * sp * e; p.vz = Math.sin(a) * sp * e; p.vy = rnd(1, 1.6) * spd * 0.8;
    p.life = p.max = life * rnd(0.6, 1.2); p.size = rnd(0.2, 0.45);
    p.s.position.set(x, y, z); p.s.material.color.set(color); p.s.visible = true;
  }
}
function celebrate(x, z, color, big) {
  starburst(x, 2.2, z, color, big ? 6 : 3.5); ring(x, z, color, big ? 5.5 : 3.2, 0.8); burst(x, 1.6, z, color, big ? 36 : 16, big ? 6 : 4, 0.9);
}
function updateFx(dt) {
  for (const p of parts) {
    if (p.life <= 0) continue;
    p.life -= dt; if (p.life <= 0) { p.s.visible = false; continue; }
    p.vy -= 9 * dt; p.s.position.x += p.vx * dt; p.s.position.y = Math.max(0.05, p.s.position.y + p.vy * dt); p.s.position.z += p.vz * dt;
    const k = p.life / p.max; p.s.material.opacity = k; p.s.scale.setScalar(p.size * (0.5 + k));
  }
  for (const s of stars) {
    if (s.life <= 0) continue;
    s.life -= dt; if (s.life <= 0) { s.s.visible = false; continue; }
    const k = s.life / s.max; s.s.material.opacity = k; s.s.scale.setScalar(s.size * (1.2 - k * 0.6)); s.s.material.rotation += dt * 2;
  }
  for (const r of rings) {
    if (r.life <= 0) continue;
    r.life -= dt; if (r.life <= 0) { r.m.visible = false; continue; }
    const k = r.life / r.max; r.m.material.opacity = k * 0.9; r.m.scale.setScalar(r.size * (1.1 - k));
  }
}

// ---------------------------------------------------------------- model system (procedural fallback first, GLB swap-in)
const mixers = [];
const TPL = {};
const WAIT = {};
const CLIPS = { idle: ['idle', 'flicker'], walk: ['walk', 'run'], hop: ['jump', 'bounce', 'activate'] };
function findClip(v, want) {
  const names = Object.keys(v.clips); if (!names.length) return null;
  for (const w of (CLIPS[want] || [want])) { const n = names.find((q) => q === w); if (n) return n; }
  return null;
}
function makeVis(id, h, fb, opts) {
  const group = new THREE.Group(); group.add(fb);
  const v = { id, h, group, fb, mixer: null, clips: {}, cur: null, opts: opts || {}, scaleBase: 1 };
  if (TPL[id]) attach(v); else (WAIT[id] = WAIT[id] || []).push(v);
  return v;
}
function attach(v) {
  try {
    const t = TPL[v.id];
    const m = SkeletonUtils.clone(t.scene);
    m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });
    const holder = new THREE.Group(); holder.add(m);
    const box = new THREE.Box3().setFromObject(m); const size = box.getSize(new THREE.Vector3());
    const s = v.h / Math.max(0.001, v.opts.fit === 'w' ? Math.max(size.x, size.z) : size.y);
    m.scale.multiplyScalar(s); m.updateMatrixWorld(true);
    box.setFromObject(m); const c = box.getCenter(new THREE.Vector3());
    m.position.set(-c.x, -box.min.y, -c.z);
    if (t.clips.length) {
      v.mixer = new THREE.AnimationMixer(m); mixers.push(v.mixer);
      t.clips.forEach((clip) => { v.clips[clip.name.toLowerCase()] = v.mixer.clipAction(clip); });
    }
    v.group.remove(v.fb);
    v.fb.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    v.group.add(holder); v.model = m;
    if (v.mixer) play(v, 'idle');
  } catch (e) { /* keep fallback */ }
}
function play(v, want, once) {
  if (!v.mixer) return;
  const n = findClip(v, want); if (!n || (v.cur === n && !once)) return;
  const a = v.clips[n]; const prev = v.cur && v.clips[v.cur];
  a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity); a.clampWhenFinished = !!once; a.play();
  if (prev && prev !== a) prev.crossFadeTo(a, 0.15, false);
  v.cur = n;
}
const loader = new GLTFLoader();
function loadAssets() {
  P.assets.forEach((id) => {
    try {
      loader.load('./assets/' + id + '.glb', (g) => {
        try { TPL[id] = { scene: g.scene, clips: g.animations || [] }; (WAIT[id] || []).forEach(attach); WAIT[id] = []; } catch (e) { /* ignore */ }
      }, undefined, () => { /* missing asset: keep procedural look */ });
    } catch (e) { /* ignore */ }
  });
}

function fbHuman(body, hat) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CapsuleGeometry(0.42, 0.7, 5, 12), M(body), 0, 0.95, 0));
  g.add(mesh(new THREE.SphereGeometry(0.34, 14, 12), M('#fde7c8'), 0, 1.85, 0));
  g.add(mesh(new THREE.ConeGeometry(0.45, 0.8, 10), M(hat), 0, 2.4, 0));
  return g;
}
function fbMushroom() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.7, 10), M('#f5f0dc'), 0, 0.35, 0));
  g.add(mesh(new THREE.SphereGeometry(0.75, 16, 10, 0, 6.283, 0, 1.4), M('#e879f9', { emissive: '#7e22ce', emissiveIntensity: 0.4 }), 0, 0.7, 0));
  return g;
}
function fbSlime() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.SphereGeometry(0.5, 14, 10), M('#4ade80', { emissive: '#166534', emissiveIntensity: 0.5, transparent: true, opacity: 0.9 }), 0, 0.4, 0));
  g.add(mesh(new THREE.ConeGeometry(0.16, 0.4, 5), M('#bbf7d0'), 0, 0.95, 0));
  return g;
}
function fbLantern() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.2, 6), M('#4b2e1a'), 0, 1.1, 0));
  g.add(mesh(new THREE.SphereGeometry(0.34, 12, 10), M('#fde68a', { emissive: '#f59e0b', emissiveIntensity: 1.2 }), 0, 2.3, 0));
  return g;
}
function fbFire() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.ConeGeometry(0.4, 0.9, 8), M('#fb923c', { emissive: '#ea580c', emissiveIntensity: 1.5 }), 0, 0.45, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.1, 6), M('#5b3a29'), 0.2, 0.1, 0));
  return g;
}
function fbWell() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(1.0, 1.1, 0.9, 16), M('#9ca3af'), 0, 0.45, 0));
  g.add(mesh(new THREE.BoxGeometry(0.15, 1.6, 0.15), M('#7c4a24'), -0.9, 1.7, 0));
  g.add(mesh(new THREE.BoxGeometry(0.15, 1.6, 0.15), M('#7c4a24'), 0.9, 1.7, 0));
  g.add(mesh(new THREE.ConeGeometry(1.4, 0.7, 4), M('#b45309'), 0, 2.8, 0));
  return g;
}
function fbCoin() {
  const g = new THREE.Group();
  const c = mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.1, 16), M('#fde047', { emissive: '#ca8a04', emissiveIntensity: 0.8, metalness: 0.6, roughness: 0.3 }), 0, 0.45, 0);
  c.rotation.x = Math.PI / 2; g.add(c); return g;
}

// ---------------------------------------------------------------- world objects
const sceneVis = {};
function addVis(key2, id, h, fb, x, z, opts) {
  const v = makeVis(id, h, fb, opts); v.group.position.set(x, 0, z); scene.add(v.group); sceneVis[key2] = v; return v;
}
const fireVis = addVis('fire', 'prop_campfire_cozy', 1.3, fbFire(), C.x, C.z + 0.2);
addVis('well', 'landmark_wishing_well', 2.6, fbWell(), W.x, W.z);
addVis('lampL', 'anim_cozy_lantern_sway', 2.9, fbLantern(), -9.3, -5.2);
addVis('lampR', 'anim_cozy_lantern_sway', 2.9, fbLantern(), 9.3, -5.2);
const patchVis = patches.map((p, i) => {
  const v = addVis('patch' + i, 'plat_bouncy_mushroom', 1.5, fbMushroom(), p.x, p.z);
  const col = P.kinds[p.kind].color;
  const r = mesh(new THREE.RingGeometry(1.3, 1.55, 40), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }), p.x, 0.03, p.z, false);
  r.rotation.x = -Math.PI / 2; scene.add(r);
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.4 }));
  scene.add(orb);
  const halo = new THREE.Sprite(spriteMat(TEX_DOT, col)); halo.scale.setScalar(1.6); scene.add(halo);
  return { v, orb, halo, ring: r };
});
// cauldron
const cauldronG = new THREE.Group(); cauldronG.position.set(C.x, 0, C.z); scene.add(cauldronG);
cauldronG.add(mesh(new THREE.CylinderGeometry(1.15, 0.85, 1.3, 20), M('#1f2937', { metalness: 0.5, roughness: 0.4 }), 0, 1.65, 0));
const rimMesh = mesh(new THREE.TorusGeometry(1.12, 0.13, 8, 28), M('#374151', { metalness: 0.6, roughness: 0.35 }), 0, 2.3, 0); rimMesh.rotation.x = Math.PI / 2; cauldronG.add(rimMesh);
for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; cauldronG.add(mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.0, 6), M('#111827'), Math.cos(a) * 0.8, 0.5, Math.sin(a) * 0.8)); }
const liquidMat = M('#312e81', { emissive: '#312e81', emissiveIntensity: 0.6 });
const liquid = mesh(new THREE.CircleGeometry(0.98, 28), liquidMat, 0, 2.2, 0, false); liquid.rotation.x = -Math.PI / 2; cauldronG.add(liquid);
const spoon = mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.8, 6), M('#a16207'), 0, 2.4, 0); spoon.rotation.z = 0.5; cauldronG.add(spoon);
const cRing = mesh(new THREE.RingGeometry(P.cauldron.dropR - 0.2, P.cauldron.dropR, 48), new THREE.MeshBasicMaterial({ color: 0xfb923c, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }), C.x, 0.03, C.z, false);
cRing.rotation.x = -Math.PI / 2; scene.add(cRing);
const contentOrbs = [];
for (let i = 0; i < 6; i++) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.2 })); o.visible = false; scene.add(o); contentOrbs.push(o); }
// well crystal + ring
const wellOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.36), new THREE.MeshStandardMaterial({ color: P.kinds[3].color, emissive: P.kinds[3].color, emissiveIntensity: 1.6 }));
scene.add(wellOrb);
const wRing = mesh(new THREE.RingGeometry(W.useR - 0.2, W.useR, 48), new THREE.MeshBasicMaterial({ color: P.kinds[3].color, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }), W.x, 0.03, W.z, false);
wRing.rotation.x = -Math.PI / 2; scene.add(wRing);
const flightMeshes = [];
for (let i = 0; i < 4; i++) { const o = new THREE.Mesh(new THREE.OctahedronGeometry(0.3), new THREE.MeshStandardMaterial({ color: P.kinds[3].color, emissive: P.kinds[3].color, emissiveIntensity: 1.8 })); o.visible = false; scene.add(o); flightMeshes.push(o); }
const carryOrbs = pl.map(() => { const o = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.3 })); o.visible = false; scene.add(o); return o; });

// players
function nameTag(text, color) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 48;
  const g = c.getContext('2d'); g.fillStyle = 'rgba(20,10,40,0.75)'; g.fillRect(0, 0, 128, 48);
  g.strokeStyle = color; g.lineWidth = 4; g.strokeRect(2, 2, 124, 44);
  g.fillStyle = color; g.font = 'bold 28px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 64, 26);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const tagTexCache = {};
function tagTex(text, color) { const k = text + color; if (!tagTexCache[k]) tagTexCache[k] = nameTag(text, color); return tagTexCache[k]; }
const playerVis = [
  makeVis('anim_hero_wizard', 2.1, fbHuman('#7c3aed', '#4c1d95')),
  makeVis('anim_hero_gardener', 2.0, fbHuman('#16a34a', '#ca8a04')),
];
const tags = [];
playerVis.forEach((v, i) => {
  scene.add(v.group);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tagTex(i === 0 ? 'P1' : 'P2', i === 0 ? '#c4b5fd' : '#86efac'), transparent: true, depthTest: false }));
  sp.scale.set(1.5, 0.56, 1); sp.renderOrder = 10; scene.add(sp); tags.push({ sp, last: '' });
});
// gremlin + coin pools
const gPool = []; for (let i = 0; i < 4; i++) { const v = makeVis('creature_slime_crystal', 1.25, fbSlime()); v.group.visible = false; scene.add(v.group); gPool.push({ v, used: false }); }
const cPool = []; for (let i = 0; i < 14; i++) { const v = makeVis('plat_star_coin', 0.85, fbCoin()); v.group.visible = false; scene.add(v.group); cPool.push({ v, used: false }); }

// ---------------------------------------------------------------- DOM hud
const $ = (id) => document.getElementById(id);
const el = { tl: $('hud-tl'), score: $('score-box'), sub: $('sub-box'), hint: $('hint-box'), rail: $('rail'), toast: $('toast'), pops: $('pops') };
const domCache = {};
function setText(id, txt) { if (domCache[id] !== txt) { domCache[id] = txt; const n = $(id); if (n) n.textContent = txt; } }
let toastT = 0;
function toast(txt, sec) { el.toast.textContent = txt; el.toast.style.opacity = '1'; toastT = sec || 2; }
const popPool = [];
for (let i = 0; i < 8; i++) { const d = document.createElement('div'); d.className = 'pop'; d.style.opacity = '0'; el.pops.appendChild(d); popPool.push({ d, life: 0, x: 0, y: 0, z: 0 }); }
function popText(txt, x, z, color) {
  const p = popPool.find((q) => q.life <= 0) || popPool[0];
  p.life = 1.1; p.x = x; p.y = 2.8; p.z = z; p.d.textContent = txt; p.d.style.color = color || '#fff';
}
const tmpV = new THREE.Vector3();
function updatePops(dt) {
  for (const p of popPool) {
    if (p.life <= 0) continue;
    p.life -= dt; p.y += dt * 1.3;
    if (p.life <= 0) { p.d.style.opacity = '0'; continue; }
    tmpV.set(p.x, p.y, p.z).project(camera);
    p.d.style.left = ((tmpV.x * 0.5 + 0.5) * 1280 - 40) + 'px'; p.d.style.top = ((-tmpV.y * 0.5 + 0.5) * 720) + 'px'; p.d.style.opacity = String(clamp(p.life * 2, 0, 1));
  }
}
let railSig = '';
function updateRail() {
  const cnt = new Array(NK).fill(0); cauldron.contents.forEach((k) => cnt[k]++);
  const sig = tickets.map((t) => t.id + ':' + Math.ceil(12 * t.ttl / t.max)).join('|') + '#' + cauldron.contents.join(',') + '#' + cauldron.state;
  if (sig === railSig) return; railSig = sig;
  let h = '';
  tickets.forEach((t) => {
    const c2 = cnt.slice(); let pips = '';
    t.recipe.forEach((k) => { const on = c2[k] > 0; if (on) c2[k]--; pips += '<i class="pip' + (on ? ' on' : '') + '" style="background:' + P.kinds[k].color + '"></i>'; });
    const pc = Math.round(100 * clamp(t.ttl / t.max, 0, 1));
    const hot = t.ttl / t.max < 0.3 ? ' hot' : '';
    h += '<div class="card' + hot + '" style="border-color:' + t.color + '"><b style="color:' + t.color + '">' + t.name + '</b><div>' + pips + '</div><div class="bar"><u style="width:' + pc + '%;background:' + t.color + '"></u></div></div>';
  });
  el.rail.innerHTML = h;
}

// ---------------------------------------------------------------- game logic helpers
function kindName(k) { return P.kinds[k].name; }
function multiEq(a, b) {
  if (a.length !== b.length) return false;
  const c = new Array(NK).fill(0); a.forEach((k) => c[k]++); b.forEach((k) => c[k]--);
  return c.every((v) => v === 0);
}
function subMulti(a, b) {
  const c = new Array(NK).fill(0); b.forEach((k) => c[k]++);
  for (const k of a) { if (--c[k] < 0) return false; }
  return true;
}
function sortedTickets() { return tickets.slice().sort((a, b) => a.ttl - b.ttl); }
function remaining(t) { const rem = t.recipe.slice(); cauldron.contents.forEach((k) => { const i = rem.indexOf(k); if (i >= 0) rem.splice(i, 1); }); return rem; }
function planTicket() {
  for (const t of sortedTickets()) { if (subMulti(cauldron.contents, t.recipe)) return t; }
  return null;
}
function locked() { return cauldron.state === 'stirring'; }
function mult() { return Math.min(P.maxMult, 1 + P.comboStep * G.streak); }

function evalCauldron() {
  const c = cauldron;
  if (!c.contents.length) { c.state = 'empty'; c.stirN = 0; c.brewId = -1; return; }
  let exact = null; let sub = false;
  for (const t of sortedTickets()) { if (!exact && multiEq(c.contents, t.recipe)) exact = t; if (subMulti(c.contents, t.recipe)) sub = true; }
  if (c.stirN > 0 && c.brewId >= 0) {
    const bt = tickets.find((t) => t.id === c.brewId);
    if (bt && multiEq(c.contents, bt.recipe)) { c.state = 'stirring'; return; }
    c.stirN = 0; c.brewId = -1;
  }
  if (exact) { c.state = 'ready'; c.brewId = exact.id; }
  else if (sub) { c.state = 'filling'; c.brewId = -1; }
  else { if (c.state !== 'sour') c.sourT = P.sourFlush; c.state = 'sour'; c.brewId = -1; }
}
function addIngredient(k, fromFlight) {
  cauldron.contents.push(k); cauldron.pulse = 1;
  const col = P.kinds[k].color;
  celebrate(C.x, C.z, col, false); sfx(fromFlight ? 'crystal' : 'drop');
  evalCauldron();
  if (cauldron.state === 'sour') {
    G.score = Math.max(0, G.score - P.sourPenalty); G.streak = 0;
    popText('FIZZLE! -' + P.sourPenalty, C.x, C.z, '#bef264'); sfx('sour'); G.shake = 0.4;
  }
}
function serve() {
  const c = cauldron; const t = tickets.find((q) => q.id === c.brewId);
  if (!t) { c.stirN = 0; evalCauldron(); return; }
  if (G.sinceServe > P.comboWindow) G.streak = 0;
  const m = mult();
  const pts = Math.round((P.perItem * t.recipe.length + Math.round(P.freshMax * clamp(t.ttl / t.max, 0, 1))) * m);
  G.score += pts; G.served++; G.totalServed++; G.streak++; G.bestStreak = Math.max(G.bestStreak, G.streak); G.sinceServe = 0;
  tickets.splice(tickets.indexOf(t), 1);
  c.contents = []; c.stirN = 0; c.brewId = -1; c.state = 'empty';
  celebrate(C.x, C.z, t.color, true); sfx('serve'); G.shake = 0.35;
  popText('+' + pts + (m > 1 ? ' x' + m.toFixed(1) : ''), C.x, C.z + 0.5, '#fde047');
  const nc = 1 + Math.min(2, G.streak - 1);
  for (let i = 0; i < nc; i++) spawnCoin();
  if (G.streak >= 2) bark('guide_celebrate');
  if (G.served >= P.rounds.quota[G.round]) roundClear();
}
function spawnCoin() {
  const s = cPool.find((q) => !q.used); if (!s) return;
  const a = rng() * 6.283; const r = rnd(2.2, 3.4);
  s.used = true; s.x = clamp(C.x + Math.cos(a) * r, -P.arena.x, P.arena.x); s.z = clamp(C.z + 1 + Math.sin(a) * r * 0.8, -P.arena.z, P.arena.z); s.ttl = P.coinLife; s.t = rng() * 6;
  s.v.group.visible = true; s.v.group.position.set(s.x, 0, s.z); coins.push(s);
}
function spawnTicket() {
  const pool = P.rounds.pool[G.round]; const pi = pool[Math.floor(rng() * pool.length) % pool.length]; const pot = P.potions[pi];
  const t = { id: ++G.ticketSerial, name: pot.name, recipe: pot.recipe.slice(), color: pot.color, ttl: P.rounds.patience[G.round], max: P.rounds.patience[G.round] };
  tickets.push(t); evalCauldron();
  const lv = sceneVis.lampL; if (lv) { play(lv, 'activate', true); setTimeout(() => { try { play(lv, 'idle'); } catch (e) { /* ignore */ } }, 1200); }
  sfx('start');
}
function spawnGremlin() {
  const s = gPool.find((q) => !q.used); if (!s || gremlins.length >= P.rounds.gremlinMax[G.round]) return;
  const side = rng(); let x; let z;
  if (side < 0.4) { x = -11.8; z = rnd(-3, 4); } else if (side < 0.8) { x = 11.8; z = rnd(-3, 4); } else { x = rnd(-8, 8); z = 7.4; }
  s.used = true; s.v.group.visible = true;
  const g = { s, v: s.v, x, z, state: 'hunt', stun: 0, loot: null, rt: 0, tx: C.x, tz: C.z + 2.4, tk: null, hopT: rng() * 6, fx: 1 };
  gremlins.push(g); G.gremlinsSeen++;
  if (G.gremlinsSeen === 1) { toast('Slime gremlins! P2: zap them!', 2.2); bark('guide_fetch'); }
  ring(x, z, '#4ade80', 2.5, 0.6);
}
function killGremlin(g, zapped) {
  const i = gremlins.indexOf(g); if (i >= 0) gremlins.splice(i, 1);
  g.s.used = false; g.v.group.visible = false;
  if (zapped) {
    celebrate(g.x, g.z, '#4ade80', true); sfx('zap'); G.zaps++; G.score += P.zapScore;
    popText('ZAP +' + P.zapScore, g.x, g.z, '#86efac');
    if (g.loot && g.loot.t === 'patch') { patches[g.loot.i].ready = true; patches[g.loot.i].regrowT = 0; popText('Saved!', patches[g.loot.i].x, patches[g.loot.i].z, '#a7f3d0'); }
    spawnCoinAt(g.x, g.z);
  }
}
function spawnCoinAt(x, z) {
  const s = cPool.find((q) => !q.used); if (!s) return;
  s.used = true; s.x = clamp(x, -P.arena.x, P.arena.x); s.z = clamp(z, -P.arena.z, P.arena.z); s.ttl = P.coinLife; s.t = rng() * 6;
  s.v.group.visible = true; s.v.group.position.set(s.x, 0, s.z); coins.push(s);
}
function gTarget(g) {
  let best = null; let bd = 1e9;
  patches.forEach((p, i) => { if (p.ready) { const d = Math.hypot(p.x - g.x, p.z - g.z); if (d < bd) { bd = d; best = { t: 'patch', i, x: p.x, z: p.z }; } } });
  if (cauldron.contents.length) { const d = Math.hypot(C.x - g.x, C.z - g.z) - 1.2; if (d < bd) { bd = d; best = { t: 'cauldron', x: C.x, z: C.z }; } }
  if (pl[0].carry >= 0) { const d = Math.hypot(pl[0].x - g.x, pl[0].z - g.z); if (d < bd) { bd = d; best = { t: 'player', x: pl[0].x, z: pl[0].z }; } }
  return best;
}
function steal(g) {
  const tk = g.tk; if (!tk) return;
  g.tk = null; g.rt = 0;
  if (tk.t === 'patch') { const p = patches[tk.i]; if (!p.ready) return; p.ready = false; p.regrowT = P.rounds.regrow[G.round] + 1.5; g.loot = { t: 'patch', i: tk.i }; }
  else if (tk.t === 'cauldron') { if (!cauldron.contents.length) return; const k = cauldron.contents.pop(); cauldron.stirN = 0; cauldron.brewId = -1; g.loot = { t: 'cauldron', k }; evalCauldron(); }
  else if (tk.t === 'player') { if (pl[0].carry < 0) return; g.loot = { t: 'carry', k: pl[0].carry }; pl[0].carry = -1; }
  g.state = 'flee'; g.fx = g.x >= 0 ? 1 : -1; G.stolen++; sfx('steal'); G.shake = 0.25;
  popText('Stolen!', g.x, g.z, '#fca5a5'); burst(g.x, 0.8, g.z, '#4ade80', 10, 3, 0.6);
}
function updateGremlins(dt) {
  const sp = P.rounds.gremlinSpeed[G.round];
  for (const g of gremlins.slice()) {
    g.hopT += dt * 9;
    if (g.stun > 0) { g.stun -= dt; continue; }
    if (g.state === 'hunt') {
      g.rt -= dt;
      if (g.rt <= 0 || !g.tk || (g.tk.t === 'patch' && !patches[g.tk.i].ready)) { g.tk = gTarget(g); g.rt = 0.4; }
      let tx = C.x; let tz = C.z + 2.6;
      if (g.tk) { tx = g.tk.x; tz = g.tk.z; if (g.tk.t === 'player') { tx = pl[0].x; tz = pl[0].z; } }
      const dx = tx - g.x; const dz = tz - g.z; const d = Math.hypot(dx, dz);
      const reach = g.tk ? (g.tk.t === 'cauldron' ? C.r + 0.9 : 1.0) : 0.3;
      if (d > reach) { g.x += dx / d * sp * dt; g.z += dz / d * sp * dt; g.face = Math.atan2(dx, dz); }
      else if (g.tk) steal(g);
    } else {
      g.x += g.fx * sp * 1.25 * dt; g.face = Math.atan2(g.fx, 0);
      if (Math.abs(g.x) > 11.9) { killGremlin(g, false); popText('Got away...', clamp(g.x, -10, 10), g.z, '#fca5a5'); }
    }
  }
}
function updateCoins(dt) {
  for (const s of coins.slice()) {
    s.ttl -= dt; s.t += dt * 3;
    let got = -1;
    for (let i = 0; i < 2; i++) if (Math.hypot(pl[i].x - s.x, pl[i].z - s.z) < 1.25) got = i;
    if (got >= 0 || s.ttl <= 0) {
      if (got >= 0) { G.score += P.coinValue; G.coinsGot++; sfx('coin'); burst(s.x, 0.8, s.z, '#fde047', 8, 3, 0.5); popText('+' + P.coinValue, s.x, s.z, '#fde047'); }
      s.used = false; s.v.group.visible = false; coins.splice(coins.indexOf(s), 1); continue;
    }
    s.v.group.position.y = 0.5 + Math.sin(s.t) * 0.12; s.v.group.rotation.y = s.t;
    s.v.group.visible = s.ttl > 2 || Math.floor(s.ttl * 6) % 2 === 0;
  }
}

// ---------------------------------------------------------------- player actions
function nearestPatch(me, readyOnly) {
  let best = -1; let bd = P.grabR;
  patches.forEach((p, i) => { if (readyOnly && !p.ready) return; const d = Math.hypot(p.x - me.x, p.z - me.z); if (d < bd) { bd = d; best = i; } });
  return best;
}
function nearestGremlin(me, r) {
  let best = null; let bd = r;
  gremlins.forEach((g) => { const d = Math.hypot(g.x - me.x, g.z - me.z); if (d < bd) { bd = d; best = g; } });
  return best;
}
function p1Action(me) {
  me.hop = 1;
  if (me.carry < 0) {
    const i = nearestPatch(me, true);
    if (i >= 0) {
      const p = patches[i]; p.ready = false; p.regrowT = P.rounds.regrow[G.round]; p.bounce = 1; me.carry = p.kind;
      sfx('grab'); burst(p.x, 1.4, p.z, P.kinds[p.kind].color, 12, 3.5, 0.6); ring(p.x, p.z, P.kinds[p.kind].color, 2.6, 0.5); return;
    }
    const g = nearestGremlin(me, P.shooR);
    if (g) {
      g.stun = 1.3; const dx = g.x - me.x; const dz = g.z - me.z; const d = Math.max(0.1, Math.hypot(dx, dz));
      g.x += dx / d * 2.2; g.z += dz / d * 2.2; sfx('deny'); ring(g.x, g.z, '#c4b5fd', 2.2, 0.4); popText('Shoo!', g.x, g.z, '#c4b5fd'); return;
    }
    return;
  }
  const dc = Math.hypot(C.x - me.x, C.z - me.z);
  if (dc < P.cauldron.dropR) {
    if (locked()) { sfx('deny'); popText('Busy stirring!', C.x, C.z, '#fca5a5'); return; }
    const k = me.carry; me.carry = -1; addIngredient(k, false); return;
  }
  const pi = nearestPatch(me, false);
  if (pi >= 0 && patches[pi].kind === me.carry) { patches[pi].ready = true; patches[pi].regrowT = 0; me.carry = -1; sfx('drop'); return; }
  me.carry = -1; sfx('deny'); burst(me.x, 1, me.z, '#9ca3af', 8, 2, 0.4);
}
function p2Action(me) {
  me.hop = 1;
  const g = nearestGremlin(me, P.zapR);
  if (g && me.cd <= 0) { me.cd = P.zapCd; ring(me.x, me.z, '#86efac', 3, 0.4); killGremlin(g, true); return; }
  if (Math.hypot(W.x - me.x, W.z - me.z) < W.useR) {
    if (well.cd > 0) { sfx('deny'); return; }
    const f = flightMeshes.find((m) => !m.visible); if (!f) return;
    well.cd = W.cooldown; f.visible = true; flights.push({ m: f, t: 0 });
    sfx('crystal'); ring(W.x, W.z, P.kinds[3].color, 3, 0.6); starburst(W.x, 2.6, W.z, P.kinds[3].color, 3); return;
  }
  if (Math.hypot(C.x - me.x, C.z - me.z) < P.cauldron.stirR && (cauldron.state === 'ready' || cauldron.state === 'stirring') && me.cd <= 0) {
    me.cd = P.stirCd; cauldron.stirN++; cauldron.pulse = 1; sfx('stir');
    burst(C.x, 2.3, C.z, '#fde68a', 6, 2.5, 0.5);
    evalCauldron();
    if (cauldron.stirN >= P.rounds.stirTaps[G.round]) serve();
  }
}

// ---------------------------------------------------------------- AI buddy
function goTo(inp, me, tx, tz, stop) {
  const dx = tx - me.x; const dz = tz - me.z; const d = Math.hypot(dx, dz);
  if (d > stop) { inp.x = dx / d; inp.z = dz / d; }
  return d;
}
function aiInput(i, dt) {
  const me = pl[i]; const st = ai[i]; const inp = { x: 0, z: 0, act: false };
  st.tap -= dt;
  if (G.phase !== 'play') return inp;
  if (i === 1) {
    const g = nearestGremlin(me, P.zapR * 0.85);
    if (g && me.cd <= 0) { inp.act = true; return inp; }
    if (cauldron.state === 'ready' || cauldron.state === 'stirring') {
      goTo(inp, me, C.x + 1.2, C.z + 1.5, 0.2);
      if (Math.hypot(C.x - me.x, C.z - me.z) < P.cauldron.stirR * 0.95 && st.tap <= 0) { inp.act = true; st.tap = 0.14; }
      return inp;
    }
    const pt = planTicket() || (cauldron.contents.length === 0 ? sortedTickets()[0] : null);
    const needCrystal = pt && remaining(pt).indexOf(3) >= 0 && flights.length === 0 && !locked();
    if (needCrystal) {
      const d = goTo(inp, me, W.x - 1.5, W.z + 0.3, 0.4);
      if (d < 0.7 && well.cd <= 0) inp.act = true;
      return inp;
    }
    const gc = nearestGremlin(me, 12);
    if (gc) { goTo(inp, me, gc.x, gc.z, 1.4); return inp; }
    goTo(inp, me, 2.6, 1.2, 0.6);
    return inp;
  }
  // P1 buddy: haul mushrooms
  const state = cauldron.state;
  if (me.carry >= 0) {
    const pt0 = planTicket() || (cauldron.contents.length === 0 ? sortedTickets()[0] : null);
    if (!pt0 || remaining(pt0).indexOf(me.carry) < 0) {
      const bp = patches.find((p) => p.kind === me.carry);
      const d0 = goTo(inp, me, bp.x + 1.2, bp.z, 0.4);
      if (d0 < 0.7 && st.tap <= 0) { inp.act = true; st.tap = 0.3; }
      return inp;
    }
    goTo(inp, me, C.x - 1.2, C.z + 1.5, 0.2);
    if (Math.hypot(C.x - me.x, C.z - me.z) < P.cauldron.dropR * 0.95 && !locked() && state !== 'ready' && state !== 'sour' && st.tap <= 0) { inp.act = true; st.tap = 0.3; }
    return inp;
  }
  const pt = planTicket() || (cauldron.contents.length === 0 ? sortedTickets()[0] : null);
  if (pt && state !== 'ready' && state !== 'stirring' && state !== 'sour') {
    const rem = remaining(pt).filter((k) => k !== 3);
    if (rem.length) {
      let k = rem.find((q) => patches.some((p) => p.kind === q && p.ready));
      if (k === undefined) k = rem[0];
      const pi = patches.findIndex((p) => p.kind === k);
      const p = patches[pi];
      const d = goTo(inp, me, p.x + 1.2, p.z, 0.4);
      if (d < 0.7 && p.ready && st.tap <= 0) { inp.act = true; st.tap = 0.3; }
      return inp;
    }
  }
  const g = nearestGremlin(me, 7);
  if (g) { const d = goTo(inp, me, g.x, g.z, 0.8); if (d < P.shooR * 0.8 && st.tap <= 0) { inp.act = true; st.tap = 0.5; } return inp; }
  goTo(inp, me, -2.2, 1.8, 0.6);
  return inp;
}

// ---------------------------------------------------------------- phases
function resetWorld() {
  tickets.length = 0; flights.splice(0).forEach((f) => { f.m.visible = false; });
  [...gremlins].forEach((g) => killGremlin(g, false));
  [...coins].forEach((s) => { s.used = false; s.v.group.visible = false; }); coins.length = 0;
  Object.assign(cauldron, { contents: [], stirN: 0, state: 'empty', sourT: 0, brewId: -1, pulse: 0 });
  patches.forEach((p) => { p.ready = true; p.regrowT = 0; p.bounce = 0; });
  well.cd = 0; railSig = '';
  pl[0].x = P.p1Start.x; pl[0].z = P.p1Start.z; pl[1].x = P.p2Start.x; pl[1].z = P.p2Start.z;
  pl.forEach((p) => { p.vx = p.vz = 0; p.carry = -1; p.cd = 0; p.hop = 0; });
}
function beginRound(r) {
  G.round = r; G.served = 0; G.timeLeft = P.rounds.time[r]; G.ticketT = 0.4; G.gremlinT = 9; G.gremlinsSeen = r === 0 ? 0 : G.gremlinsSeen; G.sinceServe = 99;
  resetWorld(); G.phase = 'brief'; G.phaseT = 0;
  toast('ROUND ' + (r + 1) + ' - serve ' + P.rounds.quota[r] + ' potions!', P.briefTime);
  bark('guide_party_start'); sfx('start');
}
function startGame() {
  rng = mulberry32(P.seed);
  Object.assign(G, { score: 0, lives: P.lives, streak: 0, bestStreak: 0, totalServed: 0, zaps: 0, stolen: 0, coinsGot: 0, won: false, lost: false, why: '', gremlinsSeen: 0, ticketSerial: 0, shake: 0 });
  beginRound(0); bark('guide_coop_join', true);
}
function roundClear() {
  const bonus = P.roundBonus + Math.floor(G.timeLeft) * P.timeBonusPerSec;
  G.score += bonus; G.phase = 'clear'; G.phaseT = 0;
  celebrate(C.x, C.z, '#fde047', true); celebrate(C.x - 3, C.z + 2, '#f0abfc', true); celebrate(C.x + 3, C.z + 2, '#67e8f9', true);
  toast('ROUND CLEAR! +' + bonus, P.clearTime); sfx('clear'); bark('guide_celebrate');
}
function loseGame(why) {
  if (G.phase === 'lost') return;
  G.phase = 'lost'; G.phaseT = 0; G.lost = true; G.why = why; sfx('lose'); toast(why + '  Press SPACE / ENTER / R to retry', 99); bark('guide_follow');
}
function winGame() {
  G.phase = 'won'; G.phaseT = 0; G.won = true; sfx('win'); bark('guide_party_win', true);
  for (let i = 0; i < 5; i++) celebrate(C.x + rnd(-5, 5), C.z + rnd(-1, 4), ['#fde047', '#f0abfc', '#67e8f9', '#a3e635', '#fb7185'][i], true);
  toast('ALL ORDERS BREWED! Score ' + G.score + '  (SPACE / R to play again)', 99);
}

function updatePlay(dt) {
  G.timeLeft -= dt; G.sinceServe += dt;
  if (G.timeLeft <= 0) { G.timeLeft = 0; loseGame('CLOSING TIME!'); return; }
  const r = G.round;
  // tickets
  G.ticketT -= dt;
  if (G.ticketT <= 0 && tickets.length < P.rounds.maxTickets[r] && G.served + tickets.length < P.rounds.quota[r]) { spawnTicket(); G.ticketT = P.rounds.ticketGap[r]; }
  for (const t of tickets.slice()) {
    t.ttl -= dt;
    if (t.ttl <= 0) {
      tickets.splice(tickets.indexOf(t), 1); G.lives--; G.streak = 0; sfx('expire'); G.shake = 0.5;
      popText('ORDER LOST', C.x, C.z + 1, '#fca5a5'); evalCauldron();
      if (G.lives <= 0) { loseGame('NO PATIENCE LEFT!'); return; }
    }
  }
  // gremlins
  G.gremlinT -= dt;
  if (G.gremlinT <= 0) { spawnGremlin(); G.gremlinT = P.rounds.gremlinGap[r] * rnd(0.8, 1.25); }
  updateGremlins(dt);
  updateCoins(dt);
  // patches
  patches.forEach((p) => { if (!p.ready) { p.regrowT -= dt; if (p.regrowT <= 0) { p.ready = true; ring(p.x, p.z, P.kinds[p.kind].color, 2.4, 0.5); } } });
  well.cd = Math.max(0, well.cd - dt);
  // crystal flights
  for (const f of flights.slice()) {
    f.t += dt;
    const u = clamp(f.t / W.flight, 0, 1);
    f.m.position.set(lerp(W.x, C.x, u), lerp(2.6, 2.4, u) + 4 * 3.2 * u * (1 - u), lerp(W.z, C.z, u)); f.m.rotation.y += dt * 8;
    if (u >= 1) {
      f.m.visible = false; flights.splice(flights.indexOf(f), 1);
      if (locked()) { sfx('deny'); popText('Fizzled', C.x, C.z, '#fca5a5'); } else addIngredient(3, true);
    }
  }
  // cauldron state
  evalCauldron();
  if (cauldron.state === 'sour') { cauldron.sourT -= dt; if (cauldron.sourT <= 0) { cauldron.contents = []; cauldron.stirN = 0; burst(C.x, 2.3, C.z, '#84cc16', 20, 3, 0.8); evalCauldron(); } }
}

function update(dt) {
  G.phaseT += dt; G.shake = Math.max(0, G.shake - dt * 1.5);
  pollPads();
  if (edges.has('Tab')) { aiManual = true; aiOn = !aiOn; }
  if (edges.has('KeyR')) { edges.clear(); startGame(); return; }
  if (!aiManual) { aiOn = !(seen[0] && seen[1]); }
  aiRole = (seen[1] && !seen[0]) ? 0 : 1;
  const hum = [humanInput(0), humanInput(1)];
  const ins = [0, 1].map((i) => (aiOn && aiRole === i) ? aiInput(i, dt) : hum[i]);
  const anyAct = ins[0].act || ins[1].act;
  if (G.phase === 'title') { if (anyAct || G.phaseT > P.titleAuto) startGame(); }
  else if (G.phase === 'won' || G.phase === 'lost') { if (G.phaseT > 1.0 && (edges.has('Space') || edges.has('Enter') || padAct[0] || padAct[1])) startGame(); }
  else if (G.phase === 'brief') { if (G.phaseT > P.briefTime) { G.phase = 'play'; G.phaseT = 0; } }
  else if (G.phase === 'clear') { if (G.phaseT > P.clearTime) { if (G.round + 1 < NR) beginRound(G.round + 1); else winGame(); } }
  edges.clear();
  // players
  for (let i = 0; i < 2; i++) {
    const me = pl[i]; const inp = ins[i];
    const sp = i === 0 ? P.speeds.p1 : P.speeds.p2;
    me.vx += (inp.x * sp - me.vx) * Math.min(1, dt * 14); me.vz += (inp.z * sp - me.vz) * Math.min(1, dt * 14);
    me.x = clamp(me.x + me.vx * dt, -P.arena.x, P.arena.x); me.z = clamp(me.z + me.vz * dt, -P.arena.z, P.arena.z);
    let dx = me.x - C.x; let dz = me.z - C.z; let d = Math.hypot(dx, dz);
    if (d < C.r + 0.55) { if (d < 0.01) { dx = 0; dz = 1; d = 1; } me.x = C.x + dx / d * (C.r + 0.55); me.z = C.z + dz / d * (C.r + 0.55); }
    dx = me.x - W.x; dz = me.z - W.z; d = Math.hypot(dx, dz);
    if (d < 1.5) { if (d < 0.01) { dx = 0; dz = 1; d = 1; } me.x = W.x + dx / d * 1.5; me.z = W.z + dz / d * 1.5; }
    me.speed = Math.hypot(me.vx, me.vz);
    if (me.speed > 0.4) me.face = lerpAngle(me.face, Math.atan2(me.vx, me.vz), dt * 14);
    me.cd = Math.max(0, me.cd - dt); me.hop = Math.max(0, me.hop - dt * 4);
    if (inp.act && (G.phase === 'play')) { if (i === 0) p1Action(me); else p2Action(me); }
  }
  if (G.phase === 'play') updatePlay(dt);
  else if (G.phase === 'brief' || G.phase === 'clear') { updateCoins(dt); }
}

// ---------------------------------------------------------------- visuals per frame
function mixColors(list) {
  if (!list.length) return new THREE.Color('#312e81');
  const c = new THREE.Color(0, 0, 0);
  list.forEach((k) => c.add(new THREE.Color(P.kinds[k].color)));
  return c.multiplyScalar(1 / list.length);
}
function animate(dt, now) {
  const t = now / 1000;
  // players
  playerVis.forEach((v, i) => {
    const me = pl[i];
    v.group.position.set(me.x, Math.sin(me.hop * Math.PI) * 0.5, me.z); v.group.rotation.y = me.face;
    if (v.mixer) { play(v, me.speed > 0.6 ? 'walk' : 'idle'); }
    else { v.group.children[0].position.y = Math.abs(Math.sin(t * 10)) * (me.speed > 0.6 ? 0.12 : 0); }
    const tag = tags[i]; tag.sp.position.set(me.x, 3.2, me.z);
    const isAi = aiOn && aiRole === i; const txt = (i === 0 ? 'P1' : 'P2') + (isAi ? ' AI' : '');
    if (tag.last !== txt) { tag.last = txt; tag.sp.material.map = tagTex(txt, i === 0 ? '#c4b5fd' : '#86efac'); tag.sp.material.needsUpdate = true; }
    const co = carryOrbs[i];
    if (me.carry >= 0) { co.visible = true; co.position.set(me.x, 2.6 + Math.sin(t * 6) * 0.08, me.z); co.material.color.set(P.kinds[me.carry].color); co.material.emissive.set(P.kinds[me.carry].color); } else co.visible = false;
  });
  // patches
  patchVis.forEach((pv, i) => {
    const p = patches[i]; const col = P.kinds[p.kind].color;
    p.bounce = Math.max(0, p.bounce - dt * 2.2);
    const sq = 1 + Math.sin(p.bounce * 12) * 0.25 * p.bounce;
    pv.v.group.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    pv.orb.visible = p.ready; pv.halo.visible = p.ready;
    pv.orb.position.set(p.x, 2.3 + Math.sin(t * 3 + i) * 0.15, p.z); pv.halo.position.copy(pv.orb.position);
    pv.ring.material.opacity = p.ready ? 0.8 : 0.25;
  });
  // cauldron
  const cs = cauldron.state; cauldron.pulse = Math.max(0, cauldron.pulse - dt * 3);
  const lc = cs === 'sour' ? new THREE.Color('#4d7c0f') : mixColors(cauldron.contents);
  liquidMat.color.copy(lc); liquidMat.emissive.copy(lc);
  const need = P.rounds.stirTaps[Math.min(G.round, NR - 1)];
  liquidMat.emissiveIntensity = 0.5 + cauldron.pulse * 1.2 + (cs === 'ready' ? 0.6 + Math.sin(t * 10) * 0.4 : 0) + (cauldron.stirN / need) * 1.0;
  liquid.position.y = 2.2 + Math.sin(t * 5) * 0.02;
  spoon.rotation.y += dt * (cs === 'stirring' ? 6 + 10 * cauldron.stirN / need : 1); spoon.position.set(Math.cos(t * 3) * 0.2, 2.4, Math.sin(t * 3) * 0.2);
  cRing.material.opacity = cs === 'ready' ? 0.6 + Math.sin(t * 10) * 0.3 : 0.4;
  fireLight.intensity = 24 + Math.sin(t * 17) * 4 + Math.sin(t * 9.3) * 3;
  lampLights.forEach((l, i) => { l.intensity = 13 + Math.sin(t * 2.1 + i * 2) * 2; });
  contentOrbs.forEach((o, i) => {
    const k = cauldron.contents[i];
    if (k === undefined) { o.visible = false; return; }
    const a = t * 1.5 + i * (6.283 / Math.max(3, cauldron.contents.length));
    o.visible = true; o.position.set(C.x + Math.cos(a) * 0.65, 3.0 + Math.sin(t * 3 + i) * 0.1, C.z + Math.sin(a) * 0.65);
    o.material.color.set(P.kinds[k].color); o.material.emissive.set(P.kinds[k].color);
  });
  if (cs !== 'empty' && Math.random() < dt * 14) burst(C.x + rnd(-0.6, 0.6), 2.3, C.z + rnd(-0.6, 0.6), lc, 1, 1.2, 0.6);
  // well
  wellOrb.visible = well.cd <= 0; wellOrb.position.set(W.x, 3.7 + Math.sin(t * 3) * 0.15, W.z); wellOrb.rotation.y = t * 2;
  wRing.material.opacity = well.cd <= 0 ? 0.5 + Math.sin(t * 6) * 0.15 : 0.15;
  // gremlins
  gremlins.forEach((g) => {
    g.v.group.position.set(g.x, Math.abs(Math.sin(g.hopT)) * 0.35, g.z); g.v.group.rotation.y = g.face || 0;
    const s = g.stun > 0 ? 1 + Math.sin(t * 40) * 0.08 : 1; g.v.group.scale.setScalar(s);
  });
  // fireflies
  const pos = ffGeo.attributes.position;
  for (let i = 0; i < ffCount; i++) { const s = ffSeed[i]; pos.setXYZ(i, s[0] + Math.sin(t * 0.5 + s[3]) * 1.2, s[1] + Math.sin(t * 0.9 + s[3] * 2) * 0.5, s[2] + Math.cos(t * 0.4 + s[3]) * 1.2); }
  pos.needsUpdate = true;
  mixers.forEach((m) => m.update(dt));
  updateFx(dt); updatePops(dt);
  // camera shake
  const sh = G.shake * 0.35;
  camera.position.set(CAM_BASE.x + (Math.random() - 0.5) * sh, CAM_BASE.y + (Math.random() - 0.5) * sh, CAM_BASE.z);
  camera.lookAt(CAM_LOOK);
}

function hud(dt) {
  const st = cauldron.state; const need = P.rounds.stirTaps[Math.min(G.round, NR - 1)];
  setText('hud-round', 'Round ' + (G.round + 1) + '/' + NR);
  setText('hud-time', 'Time ' + Math.ceil(G.timeLeft) + 's');
  setText('score-main', 'Score ' + G.score);
  setText('score-sub', 'x' + mult().toFixed(1) + ' | Streak ' + G.streak);
  const carry = pl[0].carry >= 0 ? 'P1 carries ' + kindName(pl[0].carry) : 'P1 hands empty';
  setText('sub-main', carry + ' | Pot: ' + st + (st === 'stirring' || st === 'ready' ? ' ' + cauldron.stirN + '/' + need : ''));
  setText('sub-line', 'Lives ' + G.lives + ' | Served ' + G.served + '/' + P.rounds.quota[G.round] + ' | Well ' + (well.cd <= 0 ? 'ready' : well.cd.toFixed(1) + 's'));
  setText('hint-main', 'P1 WASD+SPACE: grab / drop / shoo   |   P2 Arrows+ENTER: crystal / stir / zap');
  setText('hint-ai', 'AI buddy (' + (aiRole === 0 ? 'P1' : 'P2') + '): ' + (aiOn ? 'ON' : 'OFF') + '  [Tab]   R: restart');
  if (toastT > 0) { toastT -= dt; if (toastT <= 0 && G.phase !== 'won' && G.phase !== 'lost') el.toast.style.opacity = '0'; }
  if (G.phase === 'title') { el.toast.style.opacity = '1'; el.toast.textContent = 'CRITTER BREW CAULDRON - press SPACE or ENTER'; }
  else if (G.phase === 'play' && toastT <= 0) el.toast.style.opacity = '0';
  updateRail();
}

function snapshot() {
  return {
    phase: G.phase, score: G.score, round: G.round + 1, rounds: NR, time_left: G.timeLeft, lives: G.lives, served: G.served,
    quota: P.rounds.quota[G.round], streak: G.streak, best_streak: G.bestStreak, multiplier: mult(), won: G.won, lost: G.lost,
    ai_on: aiOn, ai_role: aiRole === 0 ? 'p1' : 'p2', cauldron: { state: cauldron.state, contents: cauldron.contents.slice(), stir: cauldron.stirN },
    tickets: tickets.map((t) => ({ name: t.name, recipe: t.recipe.slice(), ttl: t.ttl })), gremlins: gremlins.length, zaps: G.zaps, stolen: G.stolen,
    p1: { x: pl[0].x, z: pl[0].z, carry: pl[0].carry }, p2: { x: pl[1].x, z: pl[1].z }, well_cd: well.cd,
  };
}

// ---------------------------------------------------------------- boot
loadAssets();
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = clamp((now - last) / 1000, 0, 0.05); last = now;
  try { update(dt); animate(dt, now); hud(dt); } catch (e) { if (!window.__cbcWarned) { window.__cbcWarned = true; console.warn('frame issue: ' + (e && e.message)); } }
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);
