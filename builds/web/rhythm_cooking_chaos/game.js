// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// MIT License - Wishsmith
// Chef Cow Beat Kitchen - generated web target (Three.js). Beat-locked 2P co-op kitchen.
import * as THREE from './toybox_juice/vendor/three.module.js';
import { GLTFLoader } from './toybox_juice/vendor/GLTFLoader.js';
import * as SkeletonUtils from './toybox_juice/vendor/SkeletonUtils.js';

const CFG = {"id":"rhythm_cooking_chaos","genre":"rhythm_cooking_chaos","title":"Chef Cow Beat Kitchen","theme":{"sky":"#fb923c","ground":"#7c2d12","accent":"#fde047"},"params":{"bpms":[92,104,116,130,146],"quota":[4,5,6,7,8],"chopsMin":[1,1,2,2,2],"chopsMax":[1,2,2,3,3],"maxActive":[2,2,3,3,3],"patienceBeats":[46,42,38,35,33],"countInBeats":4,"spawnGapBeats":3,"flightBeats":2,"perfectMs":70,"goodMs":140,"latencyMs":0,"lives":5,"comboStep":4,"maxMult":5,"score":{"chopPerfect":50,"chopGood":20,"platePerfect":200,"plateGood":100,"roundBonus":500,"timeBonusMax":150},"speeds":{"p1":7.5,"p2":8},"lanes":[-2.8,0,2.8],"chefZone":{"x0":-7.8,"x1":-6},"cowZone":{"x0":3.6,"x1":5.6},"boardX":-4.6,"landX":4.9,"padX":7.6,"catchLaneRadius":1.35,"dishKinds":[{"id":"salad","name":"Garden Salad","color":"#4ade80"},{"id":"soup","name":"Tomato Soup","color":"#f87171"},{"id":"burger","name":"Cow Burger","color":"#fbbf24"},{"id":"cake","name":"Pink Cake","color":"#f9a8d4"}],"laneColors":["#ef4444","#facc15","#22c55e"],"ai":{"perfectRate":0.72,"jitterMs":28,"wobbleMs":105,"speedScale":0.95},"seed":20260607}};
const P = CFG.params;
const LANES = P.lanes;
const NL = LANES.length;
const NR = P.bpms.length;
const STEP = 1 / 120;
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
const aiRng = mulberry32(P.seed + 99);
const nowWall = () => performance.now();

// ---------------------------------------------------------------- state
const G = {
  phase: 'title', round: 0, score: 0, combo: 0, best: 0, mult: 1, lives: P.lives,
  served: 0, servedTotal: 0, grade: 'Ready', gradeInfo: '', won: false, lost: false,
  perfects: 0, goods: 0, misses: 0, restartLock: 0, endT: 0, clearT: 0, shake: 0,
};
let songTime = 0;
let lastFrameWall = nowWall();
let grid = { t0: 0.6, spb: 60 / P.bpms[0] };
let lastK = -1;
let lastSpawnK = -99;
let aiHelper = true;
let humanP2 = false;
let ticketSerial = 0;
const queue = [];
const laneTicket = new Array(NL).fill(null);
let dishes = [];
let gifts = [];
const AU = { ctx: null, master: null, noise: null, nextK: 0, lastCt: null, lastBark: {}, lastAny: -99999 };

const p1 = { x: -6.8, z: 0, vx: 0, vz: 0, hop: 0, hopV: 0, sq: 0, sqV: 0, chop: 0, moving: 0 };
const p2 = { x: 4.6, z: 0, vx: 0, vz: 0, hop: 0, hopV: 0, sq: 0, sqV: 0, chop: 0, moving: 0 };

// early passport (before any await)
const stub = window.__WISHSMITH_PASSPORT__ || {};
window.__WISHSMITH_PASSPORT__ = Object.assign(stub, {
  schema: 'wishsmith.passport_runtime/1',
  game_id: CFG.id,
  genre: CFG.genre,
  getState: () => ({
    score: G.score, combo: G.combo, best_combo: G.best, multiplier: G.mult,
    round: G.round + 1, rounds: NR, bpm: P.bpms[G.round], phase: G.phase,
    served: G.served, quota: P.quota[G.round], lives: G.lives,
    orders_active: laneTicket.filter(Boolean).length, dishes_flying: dishes.filter((d) => d.state === 'fly').length,
    beat: lastK, time: songTime, next_beat_in: grid.spb * (1 - beatPhase(songNow())), beat_ms: grid.spb * 1000,
    orders: laneTicket.filter(Boolean).map((t) => ({ lane: t.lane, kind: t.kind, chops: t.chops, done: t.done, state: t.state, ttl: t.ttl })),
    dishes: dishes.filter((d) => d.state === 'fly').map((d) => ({ lane: d.lane, lands_in: d.tLand - songNow() })), won: G.won, lost: G.lost, ai_helper: aiHelper, last_grade: G.grade,
    perfects: G.perfects, goods: G.goods, misses: G.misses,
    p1: { x: p1.x, y: p1.hop, z: p1.z }, p2: { x: p2.x, y: p2.hop, z: p2.z },
  }),
  sendKey: (code, holdMs) => {
    try {
      window.dispatchEvent(new KeyboardEvent('keydown', { code, key: code, bubbles: true }));
      setTimeout(() => { window.dispatchEvent(new KeyboardEvent('keyup', { code, key: code, bubbles: true })); }, Math.max(0, holdMs || 80));
    } catch (e) { /* ignore */ }
  },
});

// ---------------------------------------------------------------- clock helpers
function songNow() {
  if (AU.ctx && AU.lastCt !== null) return songTime + clamp(AU.ctx.currentTime - AU.lastCt, 0, 0.05);
  return songTime + clamp((nowWall() - lastFrameWall) / 1000, 0, 0.05);
}
function nearestBeat(t) {
  const k = Math.round((t - grid.t0) / grid.spb);
  return { k, bt: grid.t0 + k * grid.spb };
}
function beatPhase(t) {
  const x = (t - grid.t0) / grid.spb;
  return x - Math.floor(x);
}

// ---------------------------------------------------------------- audio
function ensureAudio() {
  if (AU.ctx) {
    if (AU.ctx.state === 'suspended') { try { AU.ctx.resume().catch(() => {}); } catch (e) { /* ignore */ } }
    return;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    const master = ctx.createGain();
    master.gain.value = 0.6;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp);
    comp.connect(ctx.destination);
    const nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = nb.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    AU.ctx = ctx; AU.master = master; AU.noise = nb; AU.lastCt = null;
    AU.nextK = Math.max(0, Math.ceil((songNow() - grid.t0) / grid.spb));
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
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), when + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    o.connect(g); g.connect(AU.master);
    o.start(when); o.stop(when + dur + 0.03);
  } catch (e) { /* ignore */ }
}
function noiseHit(when, dur, vol, ftype, freq, q) {
  const c = AU.ctx; if (!c) return;
  try {
    const s = c.createBufferSource(); s.buffer = AU.noise;
    const f = c.createBiquadFilter(); f.type = ftype; f.frequency.value = freq; f.Q.value = q || 1;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, when);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    s.connect(f); f.connect(g); g.connect(AU.master);
    s.start(when, Math.random() * 0.5); s.stop(when + dur + 0.02);
  } catch (e) { /* ignore */ }
}
const BASS = [
  [55, 55, 73.4, 82.4], [65.4, 87.3, 98, 98], [55, 82.4, 73.4, 98], [73.4, 65.4, 87.3, 98], [82.4, 98, 110, 87.3],
];
const ARP = [0, 3, 7, 10, 12, 10, 7, 3];
function scheduleBeat(k, when) {
  const spb = grid.spb; const r = Math.min(G.round, BASS.length - 1);
  tone('sine', 150, 42, when, 0.17, 0.95);
  noiseHit(when, 0.015, 0.12, 'highpass', 5000, 1);
  noiseHit(when + spb * 0.5, 0.04, 0.1 + r * 0.025, 'highpass', 7500, 1);
  if (k % 2 === 1) { noiseHit(when, 0.12, 0.22, 'bandpass', 1900, 0.7); tone('triangle', 200, 120, when, 0.1, 0.18); }
  const prog = BASS[r]; const root = prog[((k >> 2) % prog.length + prog.length) % prog.length];
  const q = ((k % 4) + 4) % 4;
  if (q === 0) tone('triangle', root, root, when, spb * 0.9, 0.5);
  else if (q === 2) tone('triangle', root * 1.5, root * 1.5, when, spb * 0.85, 0.42);
  if (r >= 1) tone('triangle', root * 2, root * 2, when + spb * 0.5, spb * 0.3, 0.2);
  if (r >= 2) {
    const n1 = ARP[((k * 2) % ARP.length + ARP.length) % ARP.length];
    const n2 = ARP[((k * 2 + 1) % ARP.length + ARP.length) % ARP.length];
    tone('square', root * 4 * Math.pow(2, n1 / 12), root * 4 * Math.pow(2, n1 / 12), when, spb * 0.2, 0.05);
    tone('square', root * 4 * Math.pow(2, n2 / 12), root * 4 * Math.pow(2, n2 / 12), when + spb * 0.5, spb * 0.2, 0.05);
  }
  if (G.phase === 'countin' && k < P.countInBeats) tone('square', k === 0 ? 1500 : 1050, k === 0 ? 1500 : 1050, when, 0.06, 0.18);
}
function pumpGroove() {
  if (!AU.ctx || AU.ctx.state !== 'running') return;
  let guard = 0;
  while (guard++ < 12) {
    const bt = grid.t0 + AU.nextK * grid.spb;
    if (bt > songTime + 0.22) break;
    if (bt >= songTime - 0.06) scheduleBeat(AU.nextK, AU.ctx.currentTime + Math.max(0, bt - songTime));
    AU.nextK++;
  }
}
function sfx(name, a) {
  const c = AU.ctx; if (!c || c.state !== 'running') return;
  const t = c.currentTime + 0.005; a = a || 0;
  switch (name) {
    case 'chop': noiseHit(t, 0.06, 0.5, 'highpass', 2600, 1); tone('square', 230 * (1 + a * 0.05), 90, t, 0.07, 0.16); break;
    case 'perfect': tone('sine', 880, 1320, t, 0.14, 0.22); tone('triangle', 1320, 1760, t + 0.06, 0.16, 0.15); break;
    case 'good': tone('triangle', 660, 880, t, 0.12, 0.2); break;
    case 'miss': tone('sawtooth', 170, 70, t, 0.2, 0.18); break;
    case 'toss': noiseHit(t, 0.3, 0.22, 'bandpass', 900, 0.8); tone('sine', 300, 760, t, 0.26, 0.12); break;
    case 'catch': tone('sine', 520, 1040, t, 0.1, 0.25); noiseHit(t, 0.05, 0.3, 'lowpass', 1200, 1); break;
    case 'plate': tone('sine', 1568, 1568, t, 0.5, 0.2); tone('sine', 2093, 2093, t + 0.02, 0.4, 0.12); break;
    case 'splat': noiseHit(t, 0.25, 0.5, 'lowpass', 520, 1); tone('sine', 180, 50, t, 0.25, 0.3); break;
    case 'strike': tone('sawtooth', 400, 100, t, 0.5, 0.22); tone('square', 300, 80, t + 0.1, 0.4, 0.12); break;
    case 'mult': [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, t + i * 0.05, 0.12, 0.18)); break;
    case 'clear': [523, 659, 784, 1047, 1319].forEach((f, i) => tone('square', f, f, t + i * 0.09, 0.2, 0.12)); break;
    case 'win': [523, 659, 784, 1047, 784, 1047, 1319, 1568].forEach((f, i) => tone('square', f, f, t + i * 0.11, 0.24, 0.13)); noiseHit(t + 0.8, 0.5, 0.2, 'highpass', 4000, 1); break;
    case 'lose': [392, 330, 262, 196].forEach((f, i) => tone('sawtooth', f, f * 0.96, t + i * 0.18, 0.3, 0.14)); break;
    case 'tick': tone('square', 1200, 1200, t, 0.05, 0.14); break;
    default: break;
  }
}
function bark(id, force) {
  try {
    if (!AU.ctx) return;
    const t = nowWall();
    if (!force && t - AU.lastAny < 2600) return;
    if (AU.lastBark[id] && t - AU.lastBark[id] < 6000) return;
    AU.lastBark[id] = t; AU.lastAny = t;
    const a = new Audio('./voices/opus/' + id + '.ogg');
    a.volume = 0.9; a.onerror = () => {};
    const p = a.play();
    if (p && p.catch) p.catch(() => {});
  } catch (e) { /* ignore */ }
}

// ---------------------------------------------------------------- renderer + scene
const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(1280, 720, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = (parseInt(THREE.REVISION, 10) >= 182) ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
function gradTex(top, mid, bot) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, top); gr.addColorStop(0.55, mid); gr.addColorStop(1, bot);
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
scene.background = gradTex('#4c1d95', CFG.theme.sky || '#fb923c', '#fde68a');
scene.fog = new THREE.Fog(0xfcd9a8, 34, 70);

const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 120);
const CAM_BASE = new THREE.Vector3(0.8, 9.4, 12.6);
const CAM_LOOK = new THREE.Vector3(0.8, 0.4, -0.8);
camera.position.copy(CAM_BASE); camera.lookAt(CAM_LOOK);
scene.add(camera);

const hemi = new THREE.HemisphereLight(0xfff0d8, 0x7a4a2a, 0.95); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffe0b0, 1.9);
sun.position.set(-7, 15, 9); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -14; sun.shadow.camera.right = 14; sun.shadow.camera.top = 11; sun.shadow.camera.bottom = -11;
sun.shadow.camera.near = 2; sun.shadow.camera.far = 40; sun.shadow.bias = -0.0004;
scene.add(sun);
const stoveLight = new THREE.PointLight(0xff8a33, 14, 11, 1.6); stoveLight.position.set(-9.6, 1.6, -1.4); scene.add(stoveLight);
const popLight = new THREE.PointLight(0xfff2a8, 0, 12, 1.5); popLight.position.set(0, 4, 0); scene.add(popLight);

function colorOf(h) { return new THREE.Color(h); }
const ACCENT = colorOf(CFG.theme.accent || '#fde047');
const LANE_COL = P.laneColors.map(colorOf);
const KINDS = P.dishKinds;

// floor: instanced dance tiles that ripple with the beat
const TILE_X0 = -14, TILE_NX = 28, TILE_Z0 = -7, TILE_NZ = 16;
const tileGeo = new THREE.BoxGeometry(0.96, 0.2, 0.96);
const tileMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0.05 });
const tiles = new THREE.InstancedMesh(tileGeo, tileMat, TILE_NX * TILE_NZ);
tiles.receiveShadow = true;
const tileDist = new Float32Array(TILE_NX * TILE_NZ);
const tileBase = [];
{
  const A = colorOf('#f6e3bd'); const B = colorOf('#d6a874'); const m = new THREE.Matrix4(); const col = new THREE.Color();
  for (let iz = 0; iz < TILE_NZ; iz++) for (let ix = 0; ix < TILE_NX; ix++) {
    const i = iz * TILE_NX + ix; const x = TILE_X0 + ix + 0.5; const z = TILE_Z0 + iz + 0.5;
    m.makeTranslation(x, -0.1, z); tiles.setMatrixAt(i, m);
    tileBase.push(((ix + iz) & 1) ? B : A);
    tileDist[i] = Math.sqrt(x * x + z * z);
    tiles.setColorAt(i, col.copy(tileBase[i]));
  }
}
scene.add(tiles);
const underFloor = new THREE.Mesh(new THREE.PlaneGeometry(80, 60), new THREE.MeshBasicMaterial({ color: 0x7a4a2a }));
underFloor.rotation.x = -Math.PI / 2; underFloor.position.y = -0.21; scene.add(underFloor);

// back wall with tile texture
function wallTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#fff4dc'; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(180,120,70,0.35)'; g.lineWidth = 3;
  for (let i = 0; i <= 256; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 3); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 10), new THREE.MeshStandardMaterial({ map: wallTex(), roughness: 0.9 }));
wall.position.set(0, 5, -7.2); wall.receiveShadow = true; scene.add(wall);
const wallStripe = new THREE.Mesh(new THREE.BoxGeometry(40, 0.35, 0.3), new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.6 }));
wallStripe.position.set(0, 3.6, -7.05); scene.add(wallStripe);
const shelf = new THREE.Mesh(new THREE.BoxGeometry(40, 0.18, 0.9), new THREE.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.7 }));
shelf.position.set(0, 1.0, -6.7); shelf.castShadow = true; shelf.receiveShadow = true; scene.add(shelf);

const matWood = new THREE.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.7 });
const matWoodLight = new THREE.MeshStandardMaterial({ color: 0xd9a566, roughness: 0.6 });
const matSteel = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.35, metalness: 0.6 });
function box(w, h, d, mat, x, y, z, parent) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; (parent || scene).add(m); return m;
}
// chef counter + boards
box(1.7, 0.9, 10.6, matWood, P.boardX, 0.45, 0, scene);
box(1.8, 0.12, 10.7, matWoodLight, P.boardX, 0.93, 0, scene);
const boards = []; const boardItems = []; const boardRim = [];
for (let i = 0; i < NL; i++) {
  const b = box(1.2, 0.12, 1.6, new THREE.MeshStandardMaterial({ color: 0xf3d9a4, roughness: 0.6 }), P.boardX, 1.05, LANES[i], scene);
  boards.push(b);
  const rim = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.05, 1.74), new THREE.MeshStandardMaterial({ color: LANE_COL[i], emissive: LANE_COL[i], emissiveIntensity: 0.5, roughness: 0.5 }));
  rim.position.set(P.boardX, 0.99, LANES[i]); scene.add(rim); boardRim.push(rim);
  const it = new THREE.Mesh(new THREE.IcosahedronGeometry(0.36, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }));
  it.position.set(P.boardX, 1.38, LANES[i]); it.castShadow = true; it.visible = false; scene.add(it); boardItems.push(it);
}
// serving counter + pads
box(1.7, 0.9, 10.6, matWood, P.padX + 0.3, 0.45, 0, scene);
box(1.8, 0.12, 10.7, matSteel, P.padX + 0.3, 0.93, 0, scene);
const pads = []; const padGlow = new Array(NL).fill(0);
for (let i = 0; i < NL; i++) {
  const pm = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: LANE_COL[i], emissiveIntensity: 0.15, roughness: 0.4 });
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 28), pm);
  pad.position.set(P.padX, 1.02, LANES[i]); pad.receiveShadow = true; pad.castShadow = true; scene.add(pad); pads.push(pad);
}
// lane rails (flight lines)
const rails = [];
for (let i = 0; i < NL; i++) {
  const rm = new THREE.MeshBasicMaterial({ color: LANE_COL[i], transparent: true, opacity: 0.35 });
  const r = new THREE.Mesh(new THREE.BoxGeometry(P.landX - P.boardX - 1.2, 0.02, 0.1), rm);
  r.position.set((P.landX + P.boardX) / 2, 0.02, LANES[i]); scene.add(r); rails.push(r);
}

// feet rings (target + approach) for each player, and fx ring pool
const ringGeo = new THREE.RingGeometry(0.93, 1.0, 64);
function mkRing(color, op) {
  const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.05; m.visible = false; scene.add(m); return m;
}
const feet = {
  p1t: mkRing(0xffffff, 0.9), p1a: mkRing(0xfde047, 0.8), p2t: mkRing(0xffffff, 0.9), p2a: mkRing(0x67e8f9, 0.8),
};
for (const k of Object.keys(feet)) feet[k].visible = true;
const fxRings = [];
for (let i = 0; i < 10; i++) { const r = mkRing(0xffffff, 0); r.userData = { t: 1, dur: 1, r0: 1, r1: 2, op: 0.5 }; fxRings.push(r); }
let fxRingIdx = 0;
function ringFx(x, z, color, r0, r1, dur, op) {
  const r = fxRings[fxRingIdx++ % fxRings.length];
  r.position.set(x, 0.06, z); r.material.color.set(color);
  r.userData.t = 0; r.userData.dur = dur; r.userData.r0 = r0; r.userData.r1 = r1; r.userData.op = op; r.visible = true;
}

// ---------------------------------------------------------------- dish meshes
const geo = {
  plate: new THREE.CylinderGeometry(0.52, 0.42, 0.09, 24), ball: new THREE.SphereGeometry(0.16, 12, 10),
  bowl: new THREE.SphereGeometry(0.36, 16, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), disc: new THREE.CylinderGeometry(0.34, 0.34, 0.1, 20),
  bun: new THREE.SphereGeometry(0.36, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), cake: new THREE.CylinderGeometry(0.34, 0.38, 0.34, 20),
};
const dm = {
  plate: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }),
  green: new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.6 }), red: new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 }),
  tan: new THREE.MeshStandardMaterial({ color: 0xd9953b, roughness: 0.6 }), brown: new THREE.MeshStandardMaterial({ color: 0x6b3a1e, roughness: 0.7 }),
  pink: new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.5 }), cream: new THREE.MeshStandardMaterial({ color: 0xfff7e6, roughness: 0.5 }),
  soup: new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35 }),
};
function dishPart(g, geom, mat, x, y, z, sx, sy, sz) {
  const m = new THREE.Mesh(geom, mat); m.position.set(x, y, z); if (sx) m.scale.set(sx, sy, sz); m.castShadow = true; g.add(m); return m;
}
function makeDish(kindIdx) {
  const g = new THREE.Group(); const id = KINDS[kindIdx % KINDS.length].id;
  dishPart(g, geo.plate, dm.plate, 0, 0, 0);
  if (id === 'salad') {
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; dishPart(g, geo.ball, dm.green, Math.cos(a) * 0.22, 0.14, Math.sin(a) * 0.22, 1, 0.8, 1); }
    dishPart(g, geo.ball, dm.green, 0, 0.26, 0, 1.3, 1.1, 1.3); dishPart(g, geo.ball, dm.red, 0.12, 0.36, 0.05, 0.8, 0.8, 0.8);
  } else if (id === 'soup') {
    dishPart(g, geo.bowl, dm.plate, 0, 0.42, 0, 1, 1, 1).rotation.x = Math.PI;
    dishPart(g, geo.disc, dm.soup, 0, 0.3, 0, 0.98, 0.3, 0.98);
  } else if (id === 'burger') {
    dishPart(g, geo.disc, dm.tan, 0, 0.1, 0, 1, 0.9, 1); dishPart(g, geo.disc, dm.green, 0, 0.19, 0, 1.12, 0.35, 1.12);
    dishPart(g, geo.disc, dm.brown, 0, 0.27, 0, 1, 1.2, 1); dishPart(g, geo.bun, dm.tan, 0, 0.32, 0, 1, 1, 1);
  } else {
    dishPart(g, geo.cake, dm.pink, 0, 0.2, 0, 1, 1, 1); dishPart(g, geo.disc, dm.cream, 0, 0.38, 0, 0.9, 0.5, 0.9);
    dishPart(g, geo.ball, dm.red, 0, 0.5, 0, 0.8, 0.8, 0.8);
  }
  g.scale.setScalar(1.1);
  return g;
}

// ---------------------------------------------------------------- particles
const PN = 520;
const pPos = new Float32Array(PN * 3); const pCol = new Float32Array(PN * 3); const pVel = new Float32Array(PN * 3);
const pLife = new Float32Array(PN); const pGrav = new Float32Array(PN); const pDrag = new Float32Array(PN);
for (let i = 0; i < PN; i++) pPos[i * 3 + 1] = -50;
const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
function dotTex() {
  const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.beginPath(); g.arc(16, 16, 14, 0, Math.PI * 2); g.fill();
  const t = new THREE.CanvasTexture(c); return t;
}
const pMat = new THREE.PointsMaterial({ size: 0.26, vertexColors: true, map: dotTex(), alphaTest: 0.5, transparent: false, sizeAttenuation: true, fog: false });
const points = new THREE.Points(pGeo, pMat); points.frustumCulled = false; scene.add(points);
let pIdx = 0;
const tmpC = new THREE.Color();
function emit(x, y, z, vx, vy, vz, color, life, grav, drag) {
  const i = pIdx++ % PN; const j = i * 3;
  pPos[j] = x; pPos[j + 1] = y; pPos[j + 2] = z; pVel[j] = vx; pVel[j + 1] = vy; pVel[j + 2] = vz;
  tmpC.set(color); pCol[j] = tmpC.r; pCol[j + 1] = tmpC.g; pCol[j + 2] = tmpC.b;
  pLife[i] = life; pGrav[i] = grav === undefined ? 14 : grav; pDrag[i] = drag || 0;
}
const CONF = ['#f472b6', '#facc15', '#4ade80', '#38bdf8', '#fb923c', '#a78bfa', '#ffffff'];
function burst(x, y, z, n, color, speed, up, life) {
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2; const s = speed * (0.4 + rng() * 0.8);
    emit(x, y, z, Math.cos(a) * s, up * (0.5 + rng()), Math.sin(a) * s, color || CONF[(rng() * CONF.length) | 0], life * (0.6 + rng() * 0.6));
  }
}
function confetti(n, x0, x1, y) {
  for (let i = 0; i < n; i++) emit(lerp(x0, x1, rng()), y + rng() * 2, -4 + rng() * 9, (rng() - 0.5) * 2, -1.5 - rng() * 2, (rng() - 0.5) * 1.5, CONF[(rng() * CONF.length) | 0], 3.5 + rng() * 2, 1.2, 1.4);
}
function updateParticles(dt) {
  for (let i = 0; i < PN; i++) {
    if (pLife[i] <= 0) { if (pPos[i * 3 + 1] > -40) pPos[i * 3 + 1] = -50; continue; }
    pLife[i] -= dt; const j = i * 3;
    if (pLife[i] <= 0) { pPos[j + 1] = -50; continue; }
    pVel[j + 1] -= pGrav[i] * dt;
    if (pDrag[i] > 0) { const d = Math.max(0, 1 - pDrag[i] * dt); pVel[j] *= d; pVel[j + 2] *= d; if (pVel[j + 1] < -2.2) pVel[j + 1] = -2.2; }
    pPos[j] += pVel[j] * dt; pPos[j + 1] += pVel[j + 1] * dt; pPos[j + 2] += pVel[j + 2] * dt;
    if (pPos[j + 1] < 0.05 && pDrag[i] === 0) { pPos[j + 1] = 0.05; pVel[j + 1] *= -0.4; pVel[j] *= 0.7; pVel[j + 2] *= 0.7; }
  }
  pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true;
}

// ---------------------------------------------------------------- pop text sprites
const POPN = 10; const pops = [];
function makePop(w, h, cw, ch) {
  const c = document.createElement('canvas'); c.width = cw; c.height = ch;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, toneMapped: false, fog: false }));
  sp.scale.set(w, h, 1); sp.visible = false; sp.renderOrder = 50;
  sp.userData = { cv: c, tex, t: 99, dur: 1, y0: 0, rise: 1.2, w, h, big: false };
  return sp;
}
for (let i = 0; i < POPN; i++) { const s = makePop(3.9, 0.97, 384, 96); scene.add(s); pops.push(s); }
let popIdx = 0;
function drawText(sp, text, color, px) {
  const c = sp.userData.cv; const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height);
  const fam = 'system-ui, Segoe UI, sans-serif'; g.font = 'bold ' + px + 'px ' + fam;
  while (px > 18 && g.measureText(text).width > c.width - 36) { px -= 4; g.font = 'bold ' + px + 'px ' + fam; }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = Math.max(6, px / 6); g.strokeStyle = 'rgba(40,10,0,0.9)'; g.lineJoin = 'round';
  g.strokeText(text, c.width / 2, c.height / 2); g.fillStyle = color; g.fillText(text, c.width / 2, c.height / 2);
  sp.userData.tex.needsUpdate = true;
}
function popText(text, x, y, z, color) {
  const sp = pops[popIdx++ % POPN]; drawText(sp, text, color || '#fde047', 54);
  sp.position.set(x, y, z); sp.userData.t = 0; sp.userData.dur = 0.95; sp.userData.y0 = y; sp.userData.rise = 1.3; sp.visible = true;
}
const bigPop = makePop(5.2, 1.95, 512, 192); bigPop.userData.big = true; camera.add(bigPop); bigPop.position.set(0, 0.9, -9);
function popBig(text, color) {
  drawText(bigPop, text, color || '#fff7ae', 120); bigPop.userData.t = 0; bigPop.userData.dur = 1.15; bigPop.visible = true;
}
function updatePops(dt) {
  for (const sp of pops) {
    if (!sp.visible) continue; const u = sp.userData; u.t += dt; const k = u.t / u.dur;
    if (k >= 1) { sp.visible = false; continue; }
    sp.position.y = u.y0 + u.rise * (1 - Math.pow(1 - k, 2));
    const s = k < 0.15 ? lerp(0.5, 1.2, k / 0.15) : lerp(1.2, 1, Math.min(1, (k - 0.15) / 0.2));
    sp.scale.set(u.w * s, u.h * s, 1); sp.material.opacity = k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1;
  }
  const u = bigPop.userData;
  if (bigPop.visible) {
    u.t += dt; const k = u.t / u.dur;
    if (k >= 1) bigPop.visible = false;
    else { const s = k < 0.18 ? lerp(0.4, 1.15, k / 0.18) : lerp(1.15, 1, Math.min(1, (k - 0.18) / 0.2)); bigPop.scale.set(u.w * s, u.h * s, 1); bigPop.material.opacity = k > 0.75 ? 1 - (k - 0.75) / 0.25 : 1; }
  }
}

// ---------------------------------------------------------------- tickets (3D, attached to the camera)
const TZ = -9; const TY = 2.4; const TW = 1.8; const TH = 1.45;
const rail = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.1, 0.1), new THREE.MeshBasicMaterial({ color: 0x475569, toneMapped: false, fog: false }));
rail.position.set(0, TY + TH / 2 + 0.12, TZ); camera.add(rail);
const ticketGeo = new THREE.PlaneGeometry(TW, TH);
const slipGeo = new THREE.PlaneGeometry(0.6, 0.78);
const slips = [];
const slipCv = document.createElement('canvas'); slipCv.width = 96; slipCv.height = 124;
const slipTex = new THREE.CanvasTexture(slipCv); slipTex.colorSpace = THREE.SRGBColorSpace;
let slipN = -1;
function drawSlip(n) {
  const g = slipCv.getContext('2d'); g.clearRect(0, 0, 96, 124);
  g.fillStyle = '#fff7e0'; rrect(g, 3, 3, 90, 118, 8); g.fill();
  g.fillStyle = '#fb923c'; g.fillRect(3, 3, 90, 26);
  g.fillStyle = '#fff'; g.font = 'bold 16px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('NEXT', 48, 17);
  g.fillStyle = '#9a3412'; g.font = 'bold 38px system-ui, sans-serif'; g.fillText(String(n), 48, 70);
  g.fillStyle = '#d6d3d1'; g.fillRect(14, 98, 68, 6); g.fillRect(14, 108, 44, 6);
  slipTex.needsUpdate = true;
}
for (let i = 0; i < 4; i++) {
  const m = new THREE.Mesh(slipGeo, new THREE.MeshBasicMaterial({ map: slipTex, toneMapped: false, fog: false }));
  m.position.set(4.4, TY + 0.1 - i * 0.14, TZ + i * 0.01); m.rotation.z = (i - 1.5) * 0.06; m.visible = false; camera.add(m); slips.push(m);
}
const dots = [];
for (let i = 0; i < 4; i++) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(0.2, 20), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, toneMapped: false, fog: false }));
  m.position.set((i - 1.5) * 0.7, -2.45, TZ); camera.add(m); dots.push(m);
}
function rrect(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function drawTicket(t) {
  const g = t.cv.getContext('2d'); const k = KINDS[t.kind]; const frac = clamp(t.ttl / t.patience, 0, 1);
  g.clearRect(0, 0, 256, 202);
  g.fillStyle = t.state === 'expired' ? '#fecaca' : '#fff7e0'; rrect(g, 4, 4, 248, 194, 14); g.fill();
  g.fillStyle = '#' + LANE_COL[t.lane].getHexString(); g.fillRect(4, 4, 248, 40);
  g.fillStyle = '#fff'; g.font = 'bold 24px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
  g.fillText('ORDER #' + t.id, 16, 25);
  g.textAlign = 'right'; g.fillText('LANE ' + (t.lane + 1), 240, 25);
  g.fillStyle = k.color; g.beginPath(); g.arc(46, 90, 24, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#7c2d12'; g.lineWidth = 4; g.stroke();
  g.fillStyle = '#7c2d12'; g.textAlign = 'left'; g.font = 'bold 25px system-ui, sans-serif'; g.fillText(k.name, 80, 82);
  g.font = 'bold 18px system-ui, sans-serif';
  g.fillStyle = t.state === 'flying' ? '#0369a1' : '#9a3412';
  g.fillText(t.state === 'flying' ? 'ON THE WAY!' : (t.state === 'expired' ? 'TOO SLOW' : (t.state === 'served' ? 'SERVED!' : (t.state === 'clear' ? 'ORDER CLOSED' : 'CHOP ' + t.done + ' / ' + t.chops))), 80, 108);
  for (let i = 0; i < t.chops; i++) { g.fillStyle = i < t.done ? '#16a34a' : '#d6d3d1'; g.beginPath(); g.arc(36 + i * 30, 140, 11, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = '#e7e5e4'; rrect(g, 16, 164, 224, 22, 8); g.fill();
  g.fillStyle = frac > 0.5 ? '#22c55e' : (frac > 0.25 ? '#facc15' : '#ef4444'); rrect(g, 16, 164, Math.max(8, 224 * frac), 22, 8); g.fill();
  t.tex.needsUpdate = true;
}
function ticketSig(t) { return t.state + t.done + ':' + Math.round(clamp(t.ttl / t.patience, 0, 1) * 24); }
function newOrder() {
  const r = G.round; const lo = P.chopsMin[r] || 1; const hi = P.chopsMax[r] || lo;
  return { kind: (rng() * KINDS.length) | 0, chops: lo + ((rng() * (hi - lo + 1)) | 0) };
}
function spawnTicket(lane, order) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 202;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(ticketGeo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, fog: false }));
  mesh.position.set((lane - (NL - 1) / 2) * 2.15, TY, TZ); mesh.scale.setScalar(0.01); camera.add(mesh);
  const patience = P.patienceBeats[G.round] * grid.spb;
  const t = { id: ++ticketSerial, lane, kind: order.kind, chops: order.chops, done: 0, state: 'prep', patience, ttl: patience, cv, tex, mesh, age: 0, sig: '', lastChopK: -99, fx: 0, vy: 0 };
  laneTicket[lane] = t;
  const it = boardItems[lane]; it.material.color.set(KINDS[t.kind].color); it.visible = true; it.scale.setScalar(1);
  drawTicket(t); popText('NEW ORDER', P.boardX + 0.2, 2.6, LANES[lane], '#ffffff');
  return t;
}
function retireTicket(t, mode) { // mode: 'served' | 'expired' | 'clear'
  t.fx = mode; t.fxT = 0; t.state = mode === 'expired' ? 'expired' : (mode === 'served' ? 'served' : 'clear');
  if (laneTicket[t.lane] === t) laneTicket[t.lane] = null;
  boardItems[t.lane].visible = false; drawTicket(t); retiring.push(t);
}
const retiring = [];
function updateTickets(dt, cdt) {
  for (let i = 0; i < NL; i++) {
    const t = laneTicket[i]; if (!t) continue;
    t.age += dt; const s = t.age < 0.3 ? lerp(0.01, 1.1, t.age / 0.3) : lerp(1.1, 1, Math.min(1, (t.age - 0.3) / 0.15));
    t.mesh.scale.setScalar(s);
    t.mesh.rotation.z = Math.sin(songTime * 1.7 + i) * 0.03 + (t.ttl / t.patience < 0.25 ? Math.sin(songTime * 30) * 0.03 : 0);
    if (G.phase === 'play' && t.state === 'prep') {
      t.ttl -= cdt;
      if (t.ttl <= 0) { onExpire(t); continue; }
    }
    const sg = ticketSig(t); if (sg !== t.sig) { t.sig = sg; drawTicket(t); }
  }
  for (let i = retiring.length - 1; i >= 0; i--) {
    const t = retiring[i]; t.fxT += dt; const k = t.fxT / 0.7;
    if (k >= 1) { camera.remove(t.mesh); t.mesh.material.dispose(); t.tex.dispose(); retiring.splice(i, 1); continue; }
    if (t.fx === 'expired') { t.mesh.position.y -= dt * (1 + k * 6); t.mesh.rotation.z += dt * 2; t.mesh.material.opacity = 1 - k; }
    else { t.mesh.position.y += dt * 4 * (1 + k); t.mesh.rotation.z += dt * 3; t.mesh.scale.setScalar(Math.max(0.01, 1 - k * 0.6)); t.mesh.material.opacity = 1 - k; }
  }
  for (let i = 0; i < slips.length; i++) slips[i].visible = i < queue.length;
  if (slipN !== queue.length) { slipN = queue.length; drawSlip(slipN); }
}

// ---------------------------------------------------------------- GLB loading + actors
const loader = new GLTFLoader();
const modelCache = {};
function loadModel(id) {
  if (!modelCache[id]) modelCache[id] = loader.loadAsync('./assets/' + id + '.glb').catch(() => null);
  return modelCache[id];
}
function fitModel(gltf, height) {
  const root = SkeletonUtils.clone(gltf.scene); root.updateMatrixWorld(true);
  const b1 = new THREE.Box3().setFromObject(root); const sz = b1.getSize(new THREE.Vector3());
  root.scale.multiplyScalar(height / Math.max(0.001, sz.y)); root.updateMatrixWorld(true);
  const b2 = new THREE.Box3().setFromObject(root); const c = b2.getCenter(new THREE.Vector3());
  root.position.x -= c.x; root.position.z -= c.z; root.position.y -= b2.min.y;
  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });
  const holder = new THREE.Group(); holder.add(root); return holder;
}
function mkMat(c, r) { return new THREE.MeshStandardMaterial({ color: c, roughness: r === undefined ? 0.6 : r }); }
function buildChefFallback() {
  const g = new THREE.Group();
  const white = mkMat(0xffffff, 0.5); const skin = mkMat(0xffd2a8); const dark = mkMat(0x1f2937, 0.4);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.5, 0.8, 6, 14), white); body.position.y = 1.0; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 14), skin); head.position.y = 2.0; g.add(head);
  const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.5, 18), white); hat.position.y = 2.55; g.add(hat);
  const puff = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 12), white); puff.position.y = 2.85; puff.scale.y = 0.7; g.add(puff);
  for (const sx of [-0.15, 0.15]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), dark); e.position.set(sx, 2.05, 0.38); g.add(e); }
  const apron = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.8, 0.1), mkMat(0xfde68a)); apron.position.set(0, 0.95, 0.5); g.add(apron);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
  return g;
}
function buildCowFallback() {
  const g = new THREE.Group();
  const white = mkMat(0xffffff, 0.6); const black = mkMat(0x1f2937, 0.7); const pink = mkMat(0xf9a8d4);
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.9, 1.5), white); body.position.y = 1.0; g.add(body);
  for (const [x, z] of [[-0.3, 0.2], [0.3, -0.35]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.5, 0.4), black); p.position.set(x, 1.1, z); g.add(p); }
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.65, 0.65), white); head.position.set(0, 1.45, 0.95); g.add(head);
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.3, 0.22), pink); snout.position.set(0, 1.3, 1.3); g.add(snout);
  for (const sx of [-0.36, 0.36]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.3, 8), mkMat(0xfde68a)); horn.position.set(sx, 1.9, 0.9); g.add(horn);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), black); eye.position.set(sx * 0.55, 1.55, 1.28); g.add(eye);
  }
  for (const [x, z] of [[-0.32, -0.55], [0.32, -0.55], [-0.32, 0.55], [0.32, 0.55]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.55, 0.22), white); l.position.set(x, 0.27, z); g.add(l); }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
  return g;
}
function makeActor(id, height, yaw, fallback, fbH) {
  const a = { id, height, root: new THREE.Group(), face: new THREE.Group(), sq: new THREE.Group(), mixer: null, actions: {}, cur: null, curName: '', onceUntil: 0, loaded: false };
  a.face.rotation.y = yaw; a.root.add(a.face); a.face.add(a.sq);
  const fb = fallback(); fb.scale.setScalar(height / fbH); a.fb = fb; a.sq.add(fb); scene.add(a.root);
  loadModel(id).then((gltf) => {
    if (!gltf) return;
    try {
      const holder = fitModel(gltf, height); a.sq.remove(a.fb); a.sq.add(holder); a.loaded = true;
      const inner = holder.children[0]; a.mixer = new THREE.AnimationMixer(inner);
      for (const clip of gltf.animations) { a.actions[clip.name.toLowerCase()] = a.mixer.clipAction(clip); }
      retuneActors(); playLoco(a, 'idle');
    } catch (e) { /* keep fallback */ }
  }).catch(() => {});
  return a;
}
function retuneActors() {
  for (const a of [chef, cow]) {
    if (!a || !a.mixer) continue;
    for (const n of Object.keys(a.actions)) {
      const act = a.actions[n]; const d = Math.max(0.2, act.getClip().duration);
      act.timeScale = (n === 'idle') ? d / (grid.spb * 2) : (n === 'walk' || n === 'run') ? d / grid.spb : 1;
    }
  }
}
function playLoco(a, name) {
  const next = a.actions[name] || a.actions.idle; if (!next || a.cur === next) return;
  next.reset(); next.setLoop(THREE.LoopRepeat, Infinity); next.enabled = true; next.fadeIn(0.18).play();
  if (a.cur) a.cur.fadeOut(0.18); a.cur = next; a.curName = name;
}
function playOnce(a, name) {
  const act = a.actions[name]; if (!act) return;
  act.reset(); act.setLoop(THREE.LoopOnce, 1); act.clampWhenFinished = true; act.enabled = true; act.fadeIn(0.06).play();
  if (a.cur && a.cur !== act) a.cur.fadeOut(0.1); a.cur = act; a.curName = name; a.onceUntil = songTime + Math.min(1.2, act.getClip().duration);
}
const chef = makeActor('anim_hero_chef', 2.9, Math.PI / 2, buildChefFallback, 3.3);
const cow = makeActor('anim_dairy_cow', 2.1, -Math.PI / 2, buildCowFallback, 2.1);
// chef knife (always visible, swings on chop)
const knife = new THREE.Group();
{
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 0.55), matSteel); blade.position.set(0, 0, 0.3); blade.castShadow = true;
  const hdl = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.1, 0.22), mkMat(0x7c2d12)); hdl.position.set(0, 0, -0.08);
  knife.add(blade); knife.add(hdl); knife.position.set(0.5, 1.5, 0.45); chef.face.add(knife);
}
// cow catch halo (tray) above head
const halo = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.07, 10, 36), new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xfacc15, emissiveIntensity: 0.9, roughness: 0.3 }));
halo.rotation.x = Math.PI / 2; scene.add(halo);

// decor models (static props) with procedural fallback
function placeProp(id, height, x, z, yaw, fb) {
  const holder = new THREE.Group(); holder.position.set(x, 0, z); holder.rotation.y = yaw || 0; scene.add(holder);
  let fbm = null; if (fb) { fbm = fb(); holder.add(fbm); }
  const rec = { holder, mixer: null, actions: {}, fb: fbm };
  loadModel(id).then((gltf) => {
    if (!gltf) return;
    try {
      const m = fitModel(gltf, height); if (rec.fb) holder.remove(rec.fb); holder.add(m); rec.loaded = true;
      const inner = m.children[0]; rec.mixer = new THREE.AnimationMixer(inner);
      for (const clip of gltf.animations) rec.actions[clip.name.toLowerCase()] = rec.mixer.clipAction(clip);
      const idle = rec.actions.idle || rec.actions.flicker; if (idle) { idle.setLoop(THREE.LoopRepeat, Infinity); idle.play(); }
    } catch (e) { /* ignore */ }
  }).catch(() => {});
  return rec;
}
const decor = [];
decor.push(placeProp('prop_campfire_cozy', 1.5, -10.0, -1.4, 0.4, () => {
  const g = new THREE.Group(); const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.0, 8), mkMat(0x5b3a1a)); lg.rotation.z = Math.PI / 2; lg.position.y = 0.12; g.add(lg);
  const fl = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.0, 10), new THREE.MeshBasicMaterial({ color: 0xff9a2e })); fl.position.y = 0.65; g.add(fl); return g;
}));
{
  const aw = new THREE.Group(); aw.position.set(P.padX + 0.3, 0, 0); scene.add(aw);
  const stripes = [0xef4444, 0xfff7e0];
  for (let i = 0; i < 9; i++) {
    const m = box(1.5, 0.12, 1.2, new THREE.MeshStandardMaterial({ color: stripes[i & 1], roughness: 0.7 }), 0.2, 3.1, -4.8 + i * 1.2, aw);
    m.rotation.z = 0.18;
  }
  for (const z of [-5.0, 5.0]) box(0.16, 3.0, 0.16, matWood, 0.85, 1.5, z, aw);
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.7, roughness: 0.3 }));
  bell.position.set(0.1, 1.05, 4.4); bell.castShadow = true; aw.add(bell);
}
const wheel = placeProp('anim_party_prize_wheel_spin', 3.0, -11.4, -4.6, 0.5, () => {
  const g = new THREE.Group(); const w = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.2, 24), mkMat(0xf472b6)); w.rotation.x = Math.PI / 2; w.position.y = 1.8; g.add(w);
  const st = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.8, 0.2), matWood); st.position.y = 0.9; g.add(st); return g;
});
function spinWheel() { if (wheel.actions.activate) { const a = wheel.actions.activate; a.reset(); a.setLoop(THREE.LoopOnce, 1); a.play(); } }
const lamps = [];
for (const lx of [-8.2, -0.2, 8.4]) {
  const rec = placeProp('anim_cozy_lantern_sway', 1.7, lx, -6.7, 0, () => {
    const g = new THREE.Group(); const s = new THREE.Mesh(new THREE.SphereGeometry(0.4, 14, 12), new THREE.MeshBasicMaterial({ color: 0xffd36b })); s.position.y = 0.6; g.add(s); return g;
  });
  rec.holder.position.y = 1.09; lamps.push(rec);
}
function makeGiftFallback() {
  const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), mkMat(0xec4899)); b.position.y = 0.45; b.castShadow = true; g.add(b);
  const r1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.18), mkMat(0xfde047)); r1.position.y = 0.45; g.add(r1);
  const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.95, 0.95), mkMat(0xfde047)); r2.position.y = 0.45; g.add(r2); return g;
}
function makeTrophyFallback() {
  const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.8, roughness: 0.25 });
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.35, 0.8, 20), m); cup.position.y = 1.0; g.add(cup);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.5, 10), m); stem.position.y = 0.45; g.add(stem);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 0.2, 20), m); base.position.y = 0.1; g.add(base); return g;
}
const trophy = placeProp('party_trophy_cup', 2.8, 0, 0, 0, makeTrophyFallback);
trophy.holder.visible = false; trophy.holder.position.y = -4;

loadModel('party_gift_box');
function addGift(i) {
  const z = [-4.3, -1.4, 1.4, 4.3, 0][i % 5];
  const rec = placeProp('party_gift_box', 0.8, P.padX + 0.9, z, 0.4 * i, makeGiftFallback);
  rec.holder.scale.setScalar(0.01); rec.t = 0; rec.baseY = 0.99; gifts.push(rec);
  burst(P.padX + 0.9, 1.4, z, 24, null, 4, 6, 1.1);
}

// ---------------------------------------------------------------- game logic
function laneOf(z, rad) {
  let best = -1; let bd = rad;
  for (let i = 0; i < NL; i++) { const d = Math.abs(z - LANES[i]); if (d <= bd) { bd = d; best = i; } }
  return best;
}
function recomputeMult() {
  const m = Math.min(P.maxMult, 1 + Math.floor(G.combo / P.comboStep));
  if (m > G.mult) { sfx('mult'); popBig('x' + m + ' COMBO!', '#f9a8d4'); G.shake = Math.max(G.shake, 0.25); if (m === 3) bark('race_boost'); if (m === P.maxMult) bark('guide_celebrate'); }
  G.mult = m;
}
function breakCombo() { if (G.combo > 0) { G.combo = 0; G.mult = 1; } }
function award(grade, base, x, z, label) {
  G.combo++; if (G.combo > G.best) G.best = G.combo;
  recomputeMult(); const pts = base * G.mult; G.score += pts;
  if (grade === 'perfect') G.perfects++; else G.goods++;
  G.grade = (grade === 'perfect' ? 'PERFECT' : 'GOOD'); G.gradeInfo = '+' + pts;
  popText((grade === 'perfect' ? 'PERFECT ' : 'GOOD ') + '+' + pts, x, 2.9, z, grade === 'perfect' ? '#fde047' : '#86efac');
  if (G.combo === 12 || G.combo === 25 || G.combo === 40) bark('golf_nice_putt');
  return pts;
}
function missFx(x, z, text) {
  breakCombo(); G.misses++; G.grade = 'MISS'; G.gradeInfo = text || ''; sfx('miss');
  popText(text || 'MISS', x, 2.9, z, '#fca5a5'); G.shake = Math.max(G.shake, 0.12);
}
function kick(p, s, h) { p.sqV -= s; if (h) p.hopV = Math.max(p.hopV, h); }

function startRound(r) {
  G.round = r; G.phase = 'countin'; G.served = 0; G.clearT = 0;
  for (let i = 0; i < NL; i++) { if (laneTicket[i]) { const t = laneTicket[i]; camera.remove(t.mesh); t.tex.dispose(); laneTicket[i] = null; } boardItems[i].visible = false; }
  for (const t of retiring) { camera.remove(t.mesh); } retiring.length = 0;
  for (const d of dishes) removeDish(d); dishes = [];
  const spb = 60 / P.bpms[r]; grid = { t0: songTime + 0.55, spb }; lastK = -1; AU.nextK = 0; lastSpawnK = -99;
  queue.length = 0; for (let i = 0; i < P.quota[r]; i++) queue.push(newOrder());
  retuneActors(); popBig('ROUND ' + (r + 1), '#fde047');
  bark(r === 0 ? 'guide_party_start' : (r === NR - 1 ? 'race_final_lap' : 'race_go'));
}
function resetAll() {
  rng = mulberry32(P.seed);
  ticketSerial = 0; G.score = 0; G.combo = 0; G.best = 0; G.mult = 1; G.lives = P.lives; G.servedTotal = 0; G.perfects = 0; G.goods = 0; G.misses = 0;
  G.won = false; G.lost = false; G.grade = 'Ready'; G.gradeInfo = ''; G.shake = 0;
  for (const g of gifts) scene.remove(g.holder); gifts = [];
  trophy.holder.visible = false; trophy.holder.position.y = -4;
  startRound(0);
}
function trySpawn(k) {
  if (G.phase !== 'play' || !queue.length) return;
  if (k - lastSpawnK < P.spawnGapBeats) return;
  let active = 0; const free = [];
  for (let i = 0; i < NL; i++) { if (laneTicket[i]) active++; else free.push(i); }
  if (active >= (P.maxActive[G.round] || 2) || !free.length) return;
  const lane = free[(rng() * free.length) | 0];
  spawnTicket(lane, queue.shift()); lastSpawnK = k;
}
function onBeat(k) {
  beatPulse = 1; waveT = 0;
  ringFx(0, 0, '#ffffff', 0.5, 13, 0.9, 0.28);
  for (let i = 0; i < 4; i++) dots[i].material.opacity = 0.3;
  const q = ((k % 4) + 4) % 4; dots[q].material.opacity = 1; dots[q].scale.setScalar(1.6);
  p1.sqV += 1.2; p2.sqV += 1.2;
  if ((k & 3) === 0) { for (const l of lamps) { if (l.actions.activate) { l.actions.activate.reset(); l.actions.activate.setLoop(THREE.LoopOnce, 1); l.actions.activate.play(); } } }
  if (rng() < 0.6) emit(-10.0 + (rng() - 0.5) * 0.4, 1.0, -1.4, (rng() - 0.5), 3 + rng() * 2, (rng() - 0.5), '#fdba74', 0.8, 2, 0);
  if (G.phase === 'countin') {
    if (k >= 0 && k < P.countInBeats) { popBig(String(P.countInBeats - k), k === 0 ? '#ffffff' : '#fde68a'); sfx('tick'); }
    if (k >= P.countInBeats) { G.phase = 'play'; popBig('COOK!', '#86efac'); chefCheer(); }
  }
  if (G.phase === 'play') trySpawn(k);
}
function chefCheer() { playOnce(chef, 'jump'); kick(p1, 3, 3.2); }
function onExpire(t) {
  G.lives--; breakCombo(); G.grade = 'LATE'; G.gradeInfo = 'order expired';
  sfx('strike'); G.shake = 0.5; popText('ORDER EXPIRED', P.boardX + 0.3, 3.2, LANES[t.lane], '#fca5a5');
  burst(P.boardX, 1.6, LANES[t.lane], 16, '#ef4444', 3, 4, 0.8);
  queue.push(newOrder()); retireTicket(t, 'expired');
  if (G.lives <= 0) endGame(false);
}
function endGame(win) {
  G.phase = win ? 'won' : 'lost'; G.won = win; G.lost = !win; G.endT = 0; G.restartLock = 1.2;
  for (let i = 0; i < NL; i++) { if (laneTicket[i]) retireTicket(laneTicket[i], 'clear'); }
  for (const d of dishes) removeDish(d); dishes = [];
  if (win) {
    spinWheel(); sfx('win'); bark('guide_party_win', true); popBig('YOU WIN!', '#fde047'); confetti(260, -10, 10, 9);
    trophy.holder.visible = true; trophy.holder.position.set(0, -3, 0);
    playOnce(chef, 'jump'); playOnce(cow, 'wave');
  } else {
    sfx('lose'); bark('race_win_ai', true); popBig('KITCHEN CLOSED', '#fca5a5');
  }
}
function removeDish(d) { scene.remove(d.mesh); if (d.ring) { scene.remove(d.ring); d.ring.material.dispose(); } }

function p1Action() {
  const t = songNow() - P.latencyMs / 1000;
  if (G.phase === 'title') { startRound(0); return; }
  if (G.phase === 'won' || G.phase === 'lost') { if (G.restartLock <= 0) resetAll(); return; }
  kick(p1, 2.5, 1.4); p1.chop = 1;
  if (G.phase !== 'play') return;
  const lane = laneOf(p1.z, 1.45); const tk = lane >= 0 ? laneTicket[lane] : null;
  const nb = nearestBeat(t); const off = Math.abs(t - nb.bt) * 1000;
  if (!tk || tk.state !== 'prep') { missFx(p1.x, p1.z, 'NO ORDER'); return; }
  if (tk.lastChopK === nb.k) { missFx(p1.x, p1.z, 'ONE PER BEAT'); return; }
  const grade = off <= P.perfectMs ? 'perfect' : (off <= P.goodMs ? 'good' : 'miss');
  if (grade === 'miss') { missFx(p1.x, p1.z, off > 0 && (t - nb.bt) < 0 ? 'TOO EARLY' : 'TOO LATE'); p1.hopV = 0; return; }
  tk.lastChopK = nb.k; tk.done++;
  award(grade, grade === 'perfect' ? P.score.chopPerfect : P.score.chopGood, P.boardX, LANES[lane]);
  sfx('chop', Math.min(8, G.combo)); if (grade === 'perfect') sfx('perfect'); else sfx('good');
  const it = boardItems[lane]; it.scale.setScalar(Math.max(0.35, 1 - tk.done / tk.chops * 0.55));
  burst(P.boardX, 1.3, LANES[lane], 10, KINDS[tk.kind].color, 3.2, 4.5, 0.7);
  ringFx(P.boardX, LANES[lane], grade === 'perfect' ? '#fde047' : '#86efac', 0.6, 2.0, 0.4, 0.8);
  G.shake = Math.max(G.shake, grade === 'perfect' ? 0.16 : 0.08);
  drawTicket(tk); tk.sig = ticketSig(tk);
  if (tk.done >= tk.chops) launchDish(tk, nb.k);
}
function launchDish(tk, k) {
  const tLand = grid.t0 + (k + P.flightBeats) * grid.spb; const tLaunch = songNow();
  const mesh = makeDish(tk.kind); scene.add(mesh);
  const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: LANE_COL[tk.lane], transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.set(P.landX, 0.07, LANES[tk.lane]); scene.add(ring);
  const d = { tk, lane: tk.lane, kind: tk.kind, state: 'fly', tLaunch, tLand, mesh, ring, aiPress: null, aiDone: false, u2: 0, from: new THREE.Vector3(P.boardX, 1.5, LANES[tk.lane]), tmpT: 0 };
  dishes.push(d); tk.state = 'flying'; boardItems[tk.lane].visible = false; drawTicket(tk); tk.sig = ticketSig(tk);
  sfx('toss'); playOnce(chef, 'jump'); kick(p1, 3, 2.4);
}
function p2Action() {
  const t = songNow() - P.latencyMs / 1000;
  if (G.phase === 'title') { startRound(0); return; }
  if (G.phase === 'won' || G.phase === 'lost') { if (G.restartLock <= 0) resetAll(); return; }
  kick(p2, 2.5, 1.6); p2.chop = 1; playOnce(cow, 'jump');
  if (G.phase !== 'play') return;
  let best = null; let bd = 0.3;
  for (const d of dishes) { if (d.state !== 'fly') continue; const dd = Math.abs(t - d.tLand); if (dd < bd) { bd = dd; best = d; } }
  if (!best) { missFx(p2.x, p2.z, 'NOTHING TO CATCH'); return; }
  const lane = laneOf(p2.z, P.catchLaneRadius);
  if (lane !== best.lane) { missFx(p2.x, p2.z, 'WRONG LANE'); return; }
  const off = bd * 1000;
  if (off > P.goodMs) { missFx(p2.x, p2.z, t < best.tLand ? 'TOO EARLY' : 'TOO LATE'); return; }
  const grade = off <= P.perfectMs ? 'perfect' : 'good';
  best.state = 'toPad'; best.u2 = 0; best.from.copy(best.mesh.position);
  if (best.ring) { scene.remove(best.ring); best.ring.material.dispose(); best.ring = null; }
  const tk = best.tk; const frac = clamp(tk.ttl / tk.patience, 0, 1);
  const base = (grade === 'perfect' ? P.score.platePerfect : P.score.plateGood) + Math.round(P.score.timeBonusMax * frac * (grade === 'perfect' ? 1 : 0.5));
  award(grade, base, p2.x, p2.z);
  G.served++; G.servedTotal++; sfx('catch'); sfx(grade === 'perfect' ? 'perfect' : 'good');
  burst(p2.x, 2.2, p2.z, 18, '#fde047', 4, 5, 0.9); ringFx(p2.x, p2.z, '#67e8f9', 0.6, 2.4, 0.45, 0.85);
  kick(p2, 4, 3.2); G.shake = Math.max(G.shake, 0.22); retireTicket(tk, 'served');
  popLight.intensity = 25;
}
function updateDishes(dt) {
  const t = songTime;
  for (let i = dishes.length - 1; i >= 0; i--) {
    const d = dishes[i]; const m = d.mesh;
    if (d.state === 'fly') {
      const span = Math.max(0.2, d.tLand - d.tLaunch); const u = (songNow() - d.tLaunch) / span;
      const uu = clamp(u, 0, 1);
      const tx = lerp(P.boardX, P.landX, uu) + (uu > 0.8 ? (p2.x - P.landX) * ((uu - 0.8) / 0.2) * 0.8 : 0);
      m.position.set(tx, lerp(1.5, 2.2, uu) + 4 * 2.3 * uu * (1 - uu), LANES[d.lane]);
      m.rotation.y += dt * 9; m.rotation.x = Math.sin(uu * Math.PI * 2) * 0.35;
      if (d.ring) { const s = 1 + (1 - uu) * 2.2; d.ring.scale.set(s, s, s); d.ring.material.opacity = 0.35 + 0.6 * uu; d.ring.position.x = P.landX; }
      if (songNow() > d.tLand + P.goodMs / 1000) { d.state = 'fall'; d.vy = 0; if (d.ring) { scene.remove(d.ring); d.ring.material.dispose(); d.ring = null; }
        const tk = d.tk; tk.state = 'prep'; tk.done = 0; tk.ttl = Math.max(1.5, tk.ttl - 0.12 * tk.patience); tk.lastChopK = -99;
        boardItems[tk.lane].visible = true; boardItems[tk.lane].scale.setScalar(1); drawTicket(tk); tk.sig = ticketSig(tk);
        missFx(m.position.x, LANES[d.lane], 'DROPPED!'); }
    } else if (d.state === 'fall') {
      d.vy -= 20 * dt; m.position.y += d.vy * dt; m.rotation.x += dt * 5;
      if (m.position.y <= 0.15) { sfx('splat'); burst(m.position.x, 0.2, m.position.z, 18, KINDS[d.kind].color, 3, 3, 0.7); d.state = 'dead'; d.deadT = 0; m.scale.y = 0.4; m.scale.x = m.scale.z = 1.5; }
    } else if (d.state === 'toPad') {
      d.u2 += dt / 0.4; const u = Math.min(1, d.u2);
      m.position.set(lerp(d.from.x, P.padX, u), lerp(d.from.y, 1.15, u) + Math.sin(u * Math.PI) * 1.4, lerp(d.from.z, LANES[d.lane], u));
      m.rotation.y += dt * 8; m.rotation.x *= 0.9;
      if (u >= 1) { d.state = 'shown'; d.shownT = 0; m.rotation.set(0, 0, 0); sfx('plate'); padGlow[d.lane] = 1; popLight.intensity = 30;
        burst(P.padX, 1.4, LANES[d.lane], 14, '#fde047', 3, 5, 0.9); ringFx(P.padX, LANES[d.lane], '#fde047', 0.5, 2.2, 0.5, 0.8); }
    } else if (d.state === 'shown') {
      d.shownT += dt; m.rotation.y += dt * 2.5; m.position.y = 1.15 + Math.sin(d.shownT * 6) * 0.04; const k = d.shownT / 1.1;
      if (k > 0.75) m.scale.setScalar(1.1 * (1 - (k - 0.75) / 0.25 * 0.9));
      if (k >= 1) { removeDish(d); dishes.splice(i, 1); }
    } else if (d.state === 'dead') {
      d.deadT += dt; if (d.deadT > 0.7) { removeDish(d); dishes.splice(i, 1); }
    }
  }
  void t;
}
function checkRoundClear(dt) {
  if (G.phase === 'play' && G.served >= P.quota[G.round] && !dishes.some((d) => d.state === 'fly')) {
    G.phase = 'clear'; G.clearT = 0; const b = P.score.roundBonus * G.mult; G.score += b;
    sfx('clear'); bark('guide_celebrate'); popBig('ROUND CLEAR! +' + b, '#86efac'); confetti(90, -8, 8, 8);
    playOnce(chef, 'jump'); playOnce(cow, 'wave'); addGift(G.round); spinWheel();
    for (let i = 0; i < NL; i++) if (laneTicket[i]) retireTicket(laneTicket[i], 'clear');
  } else if (G.phase === 'clear') {
    G.clearT += dt;
    if (G.clearT > 3.0) { if (G.round + 1 >= NR) endGame(true); else startRound(G.round + 1); }
  }
}

// ---------------------------------------------------------------- AI partner (P2)
function aiThink(dt) {
  let d = null;
  for (const x of dishes) { if (x.state === 'fly' && (!d || x.tLand < d.tLand)) d = x; }
  let tz = LANES[1];
  if (d) {
    tz = LANES[d.lane];
    if (d.aiPress === null) {
      const A = P.ai; const sign = aiRng() < 0.5 ? -1 : 1;
      const jit = aiRng() < A.perfectRate ? (aiRng() * 2 - 1) * A.jitterMs : sign * (P.perfectMs + 8 + aiRng() * Math.max(1, A.wobbleMs - P.perfectMs - 8));
      d.aiPress = d.tLand + jit / 1000;
    }
  } else {
    let best = null;
    for (let i = 0; i < NL; i++) { const t = laneTicket[i]; if (t && t.state === 'prep' && (!best || (t.done / t.chops) > (best.done / best.chops))) best = t; }
    const cl = laneOf(p1.z, 1.6);
    if (best && (cl < 0 || !laneTicket[cl] || best.done > 0)) tz = LANES[best.lane]; else if (cl >= 0) tz = LANES[cl]; else tz = p1.z * 0.8;
  }
  const tx = lerp(P.cowZone.x0, P.cowZone.x1, 0.5) + Math.sin(songTime * 1.3) * 0.5;
  const sp = P.speeds.p2 * P.ai.speedScale;
  const dz = tz - p2.z; const dx = tx - p2.x;
  const mv = { x: clamp(dx * 3, -1, 1) * 0.5, z: clamp(dz * 4, -1, 1) };
  if (d && d.aiPress !== null && !d.aiDone && songNow() >= d.aiPress && Math.abs(dz) < P.catchLaneRadius * 0.7) { d.aiDone = true; p2Action(); }
  return { x: mv.x * sp / P.speeds.p2, z: mv.z * sp / P.speeds.p2 };
}

// ---------------------------------------------------------------- input
const keys = new Set();
const GAME_KEYS = new Set(['Space', 'Enter', 'NumpadEnter', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyH', 'KeyR']);
let padPrev = [false, false];
function humanP2Seen() {
  if (!humanP2) { humanP2 = true; if (aiHelper) { aiHelper = false; bark('guide_coop_join'); popText('P2 JOINED!', p2.x, 3.3, p2.z, '#67e8f9'); } }
}
window.addEventListener('keydown', (e) => {
  ensureAudio();
  if (GAME_KEYS.has(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys.add(e.code);
  if (e.code === 'Space') p1Action();
  else if (e.code === 'Enter' || e.code === 'NumpadEnter') { if (G.phase !== 'title') humanP2Seen(); p2Action(); }
  else if (e.code.indexOf('Arrow') === 0) humanP2Seen();
  else if (e.code === 'KeyR') { resetAll(); }
  else if (e.code === 'KeyH') { aiHelper = !aiHelper; humanP2 = !aiHelper ? humanP2 : false; popText('AI partner ' + (aiHelper ? 'ON' : 'OFF'), p2.x, 3.3, p2.z, '#ffffff'); }
});
window.addEventListener('keyup', (e) => { keys.delete(e.code); });
window.addEventListener('pointerdown', () => { ensureAudio(); });
window.addEventListener('blur', () => { keys.clear(); });
function pollPads() {
  let pads = [];
  try { pads = navigator.getGamepads ? Array.from(navigator.getGamepads()) : []; } catch (e) { pads = []; }
  const out = [{ x: 0, z: 0 }, { x: 0, z: 0 }];
  for (let i = 0; i < 2; i++) {
    const gp = pads[i]; if (!gp) { padPrev[i] = false; continue; }
    const ax = Math.abs(gp.axes[0] || 0) > 0.2 ? gp.axes[0] : 0; const az = Math.abs(gp.axes[1] || 0) > 0.2 ? gp.axes[1] : 0;
    out[i].x = ax; out[i].z = az;
    const a = !!(gp.buttons[0] && gp.buttons[0].pressed);
    if (a || ax || az) { ensureAudio(); if (i === 1) humanP2Seen(); }
    if (a && !padPrev[i]) { if (i === 0) p1Action(); else p2Action(); }
    padPrev[i] = a;
  }
  return out;
}

// ---------------------------------------------------------------- HUD
const el = {
  round: document.getElementById('hud-round'), score: document.getElementById('score-main'), scoreSub: document.getElementById('score-sub'),
  sub: document.getElementById('sub-main'), subLine: document.getElementById('sub-line'), hint: document.getElementById('hint-main'), hintAi: document.getElementById('hint-ai'),
};
function setText(e, s) { if (e && e._s !== s) { e._s = s; e.textContent = s; } }
function updateHud() {
  const r = G.round;
  setText(el.round, 'Round ' + (r + 1) + '/' + NR + '  -  ' + P.bpms[r] + ' BPM');
  setText(el.score, 'Score ' + G.score);
  setText(el.scoreSub, 'Combo ' + G.combo + '  x' + G.mult + '  (best ' + G.best + ')');
  let main = 'Orders ' + G.served + '/' + P.quota[r] + '   Lives ' + Math.max(0, G.lives) + '/' + P.lives;
  let line = G.grade + (G.gradeInfo ? '  ' + G.gradeInfo : '');
  if (G.phase === 'title') { main = 'Press SPACE to open the kitchen'; line = 'Chef chops, cow catches - all on the beat'; }
  else if (G.phase === 'countin') line = 'Get ready... feel the beat';
  else if (G.phase === 'won') { main = 'YOU WIN! Score ' + G.score; line = 'Press R to cook again'; }
  else if (G.phase === 'lost') { main = 'Kitchen closed! Score ' + G.score; line = 'Press R to retry'; }
  setText(el.sub, main); setText(el.subLine, line);
  setText(el.hint, 'P1 Chef: WASD move, SPACE chop on beat  |  P2 Cow: Arrows move, ENTER catch  |  R restart');
  setText(el.hintAi, 'AI partner (cow): ' + (aiHelper ? 'ON - press any P2 key to take over' : 'OFF (human P2)') + '  |  H toggles');
}

// ---------------------------------------------------------------- update + render
let beatPulse = 0; let waveT = 9; let accum = 0; let shakeX = 0; let shakeY = 0;
const tmpCol = new THREE.Color();
function stepPlayers(dt, in1, in2) {
  const sp1 = P.speeds.p1; const sp2 = P.speeds.p2;
  const defs = [[p1, in1, sp1, P.chefZone], [p2, in2, sp2, P.cowZone]];
  for (const [p, inp, sp, zone] of defs) {
    const tx = inp.x * sp; const tz = inp.z * sp; const k = Math.min(1, 16 * dt);
    p.vx += (tx - p.vx) * k; p.vz += (tz - p.vz) * k;
    p.x = clamp(p.x + p.vx * dt, zone.x0, zone.x1); p.z = clamp(p.z + p.vz * dt, -4.0, 4.0);
    p.moving = Math.hypot(p.vx, p.vz);
    p.sqV += (-220 * p.sq - 14 * p.sqV) * dt; p.sq += p.sqV * dt; p.sq = clamp(p.sq, -0.45, 0.45);
    p.hopV -= 22 * dt; p.hop += p.hopV * dt; if (p.hop < 0) { p.hop = 0; if (p.hopV < 0) p.hopV = 0; }
    p.chop = Math.max(0, p.chop - dt * 4);
  }
}
function readKeyInput() {
  const i1 = { x: 0, z: 0 }; const i2 = { x: 0, z: 0 };
  if (keys.has('KeyA')) i1.x -= 1; if (keys.has('KeyD')) i1.x += 1; if (keys.has('KeyW')) i1.z -= 1; if (keys.has('KeyS')) i1.z += 1;
  if (keys.has('ArrowLeft')) i2.x -= 1; if (keys.has('ArrowRight')) i2.x += 1; if (keys.has('ArrowUp')) i2.z -= 1; if (keys.has('ArrowDown')) i2.z += 1;
  return [i1, i2];
}
function applyActor(a, p, locoSpeed) {
  a.root.position.set(p.x, p.hop, p.z);
  const s = p.sq; a.sq.scale.set(1 - s * 0.5, 1 + s, 1 - s * 0.5);
  if (a.mixer) {
    if (songTime >= a.onceUntil) playLoco(a, p.moving > locoSpeed * 1.2 && a.actions.run ? 'run' : (p.moving > 0.6 ? 'walk' : 'idle'));
  } else { a.face.rotation.z = Math.sin(songTime * 3 + (a === chef ? 0 : 1.5)) * 0.04 + (p.moving > 0.6 ? Math.sin(songTime * 14) * 0.06 : 0); }
}
function frame(nowMs) {
  requestAnimationFrame(frame);
  const wallDt = Math.min(0.25, Math.max(0, (nowMs - lastFrameWall) / 1000)); lastFrameWall = nowMs;
  const dt = Math.min(wallDt, 1 / 20);
  let cdt = wallDt;
  if (AU.ctx && AU.ctx.state === 'running') { const ct = AU.ctx.currentTime; cdt = AU.lastCt === null ? 0 : clamp(ct - AU.lastCt, 0, 0.25); AU.lastCt = ct; } else AU.lastCt = null;
  songTime += cdt;
  // beats
  const kNow = Math.floor((songTime - grid.t0) / grid.spb); let g = 0;
  while (lastK < kNow && g++ < 8) { lastK++; if (lastK >= 0) onBeat(lastK); }
  pumpGroove();
  // inputs + AI
  const [k1, k2] = readKeyInput(); const padIn = pollPads();
  const in1 = { x: clamp(k1.x + padIn[0].x, -1, 1), z: clamp(k1.z + padIn[0].z, -1, 1) };
  let in2 = { x: clamp(k2.x + padIn[1].x, -1, 1), z: clamp(k2.z + padIn[1].z, -1, 1) };
  if (aiHelper) in2 = aiThink(dt);
  accum += dt; let n = 0; while (accum >= STEP && n++ < 12) { stepPlayers(STEP, in1, in2); accum -= STEP; }
  // game state
  updateTickets(dt, cdt); updateDishes(dt); checkRoundClear(dt);
  if (G.restartLock > 0) G.restartLock -= dt;
  if (G.phase === 'won') { G.endT += dt; confettiTick(dt); trophy.holder.position.y = Math.min(0, trophy.holder.position.y + dt * 3); trophy.holder.rotation.y += dt * 1.4; }
  if (G.phase === 'lost') G.endT += dt;
  // visuals
  const ph = beatPhase(songTime); beatPulse = Math.max(0, beatPulse - dt * 4.5); waveT += dt;
  applyActor(chef, p1, 4); applyActor(cow, p2, 4.5);
  // knife swing
  knife.rotation.x = lerp(-0.3, 0.9, p1.chop) + Math.sin(songTime * 2) * 0.05;
  halo.position.set(p2.x, p2.hop + 2.25 + Math.sin(songTime * 4) * 0.05, p2.z); halo.scale.setScalar(1 + beatPulse * 0.18); halo.rotation.z += dt * 2;
  // feet rings
  const ap = 1 + (1 - ph) * 1.6;
  feet.p1t.position.set(p1.x, 0.05, p1.z); feet.p1a.position.set(p1.x, 0.06, p1.z); feet.p1t.scale.setScalar(1.05); feet.p1a.scale.setScalar(ap); feet.p1a.material.opacity = 0.25 + 0.6 * ph;
  feet.p2t.position.set(p2.x, 0.05, p2.z); feet.p2a.position.set(p2.x, 0.06, p2.z); feet.p2t.scale.setScalar(1.05); feet.p2a.scale.setScalar(ap); feet.p2a.material.opacity = 0.25 + 0.6 * ph;
  feet.p1t.material.opacity = 0.5 + 0.5 * beatPulse; feet.p2t.material.opacity = 0.5 + 0.5 * beatPulse;
  for (const r of fxRings) { if (!r.visible) continue; const u = r.userData; u.t += dt; const k = u.t / u.dur; if (k >= 1) { r.visible = false; continue; } const s = lerp(u.r0, u.r1, 1 - Math.pow(1 - k, 2)); r.scale.setScalar(s); r.material.opacity = u.op * (1 - k); }
  // floor ripple
  const ripR = waveT * 16; const amp = 0.55 * Math.max(0, 1 - waveT * 1.1);
  const ic = tiles.instanceColor;
  for (let i = 0; i < tileDist.length; i++) {
    const w = Math.max(0, 1 - Math.abs(tileDist[i] - ripR) / 1.8) * amp; const b = tileBase[i];
    ic.setXYZ(i, lerp(b.r, ACCENT.r, w), lerp(b.g, ACCENT.g, w), lerp(b.b, ACCENT.b, w));
  }
  ic.needsUpdate = true;
  for (let i = 0; i < NL; i++) {
    boardRim[i].material.emissiveIntensity = 0.35 + beatPulse * 0.9; rails[i].material.opacity = 0.2 + beatPulse * 0.35;
    padGlow[i] = Math.max(0, padGlow[i] - dt * 2); pads[i].material.emissiveIntensity = 0.15 + padGlow[i] * 1.2;
  }
  for (const d of dots) { d.scale.setScalar(Math.max(1, d.scale.x - dt * 3)); }
  stoveLight.intensity = 12 + Math.sin(songTime * 17) * 2.5 + beatPulse * 5; popLight.intensity = Math.max(0, popLight.intensity - dt * 40);
  // gifts + decor
  for (const gf of gifts) { gf.t += dt; const s = Math.min(1, gf.t / 0.4); gf.holder.scale.setScalar(Math.max(0.01, s * (1 + 0.15 * Math.sin(Math.min(1, gf.t / 0.4) * Math.PI)))); gf.holder.position.y = gf.baseY + Math.abs(Math.sin(songTime * 3 + gf.holder.position.z)) * 0.08; gf.holder.rotation.y += dt * 0.8; if (gf.mixer) gf.mixer.update(dt); }
  for (const rec of decor.concat(lamps, [wheel])) { if (rec.mixer) rec.mixer.update(dt); }
  for (const l of lamps) { l.holder.scale.setScalar(1 + beatPulse * 0.05); }
  if (trophy.mixer) trophy.mixer.update(dt);
  if (chef.mixer) chef.mixer.update(dt); if (cow.mixer) cow.mixer.update(dt);
  updateParticles(dt); updatePops(dt);
  // camera
  G.shake = Math.max(0, G.shake - dt * 1.6); const sh = G.shake * G.shake * 1.6;
  shakeX = (Math.random() - 0.5) * sh; shakeY = (Math.random() - 0.5) * sh;
  camera.position.set(CAM_BASE.x + (p1.x + p2.x) * 0.02 + shakeX + Math.sin(songTime * 0.4) * 0.15, CAM_BASE.y + shakeY + beatPulse * 0.06, CAM_BASE.z - beatPulse * 0.08);
  camera.lookAt(CAM_LOOK.x + (p1.x + p2.x) * 0.02, CAM_LOOK.y, CAM_LOOK.z);
  camera.fov = 50 - beatPulse * 0.5; camera.updateProjectionMatrix();
  renderer.render(scene, camera);
  updateHud();
}
function confettiTick(dt) { if (Math.random() < dt * 14) confetti(10, -10, 10, 9); void dt; }

resetTitle();
function resetTitle() {
  G.phase = 'title'; grid = { t0: 0.6, spb: 60 / P.bpms[0] }; lastK = -1; AU.nextK = 0; retuneActors();
}
requestAnimationFrame(frame);
