// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
// MIT License - Wishsmith
/**
 * Wishsmith Arcade - Wave 8 Dual-Target Kit: rhythm_cooking_chaos ("Chef Cow Beat Kitchen")
 *
 * Beat-synced 2P co-op kitchen. P1 (chef, WASD + Space) chops on the beat and tosses the finished dish
 * along a lane; P2 (dairy cow sous-chef, Arrows + Enter) catches and plates it exactly when it lands,
 * before the order ticket expires. A tempo-locked groove (Web Audio scheduler in the browser, an
 * AudioStreamGenerator sequencer in Godot) drives beat rings, floor ripples and the judging windows.
 * Perfect / Good / Miss grades feed a shared combo multiplier. Five rounds with rising BPM, a win
 * celebration and a retry loop. The AI partner plays the cow competently until a human P2 joins.
 *
 * Exports: buildPassport(recipe), buildWeb(recipe), buildGodot(recipe). Zero imports, pure functions.
 */

const DEFAULTS = {
  bpms: [92, 104, 116, 130, 146],
  quota: [4, 5, 6, 7, 8],
  chopsMin: [1, 1, 2, 2, 2],
  chopsMax: [1, 2, 2, 3, 3],
  maxActive: [2, 2, 3, 3, 3],
  patienceBeats: [46, 42, 38, 35, 33],
  countInBeats: 4,
  spawnGapBeats: 3,
  flightBeats: 2,
  perfectMs: 70,
  goodMs: 140,
  latencyMs: 0,
  lives: 5,
  comboStep: 4,
  maxMult: 5,
  score: { chopPerfect: 50, chopGood: 20, platePerfect: 200, plateGood: 100, roundBonus: 500, timeBonusMax: 150 },
  speeds: { p1: 7.5, p2: 8.0 },
  lanes: [-2.8, 0, 2.8],
  chefZone: { x0: -7.8, x1: -6.0 },
  cowZone: { x0: 3.6, x1: 5.6 },
  boardX: -4.6,
  landX: 4.9,
  padX: 7.6,
  catchLaneRadius: 1.35,
  dishKinds: [
    { id: 'salad', name: 'Garden Salad', color: '#4ade80' },
    { id: 'soup', name: 'Tomato Soup', color: '#f87171' },
    { id: 'burger', name: 'Cow Burger', color: '#fbbf24' },
    { id: 'cake', name: 'Pink Cake', color: '#f9a8d4' },
  ],
  laneColors: ['#ef4444', '#facc15', '#22c55e'],
  ai: { perfectRate: 0.72, jitterMs: 28, wobbleMs: 105, speedScale: 0.95 },
  seed: 20260607,
};

function isObj(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
function mergeDeep(base, over) {
  const out = Array.isArray(base) ? base.slice() : Object.assign({}, base);
  if (!isObj(over)) return out;
  for (const k of Object.keys(over)) {
    if (isObj(base[k]) && isObj(over[k])) out[k] = mergeDeep(base[k], over[k]);
    else if (over[k] !== undefined && over[k] !== null) out[k] = over[k];
  }
  return out;
}

/** Resolve recipe -> a fully populated, sanitized config object (deterministic). */
function resolve(recipe) {
  const r = recipe || {};
  const p = mergeDeep(DEFAULTS, isObj(r.params) ? r.params : {});
  const nr = Math.max(1, Math.min(8, Array.isArray(p.bpms) ? p.bpms.length : 5));
  p.bpms = p.bpms.slice(0, nr).map((v) => Math.max(60, Math.min(200, Number(v) || 100)));
  for (const key of ['quota', 'chopsMin', 'chopsMax', 'maxActive', 'patienceBeats']) {
    const src = Array.isArray(p[key]) && p[key].length ? p[key] : DEFAULTS[key];
    p[key] = [];
    for (let i = 0; i < nr; i++) p[key].push(Number(src[Math.min(i, src.length - 1)]));
  }
  p.lanes = Array.isArray(p.lanes) && p.lanes.length >= 2 ? p.lanes.slice(0, 4).map(Number) : DEFAULTS.lanes.slice();
  if (!Array.isArray(p.laneColors) || p.laneColors.length < p.lanes.length) p.laneColors = DEFAULTS.laneColors.concat(['#38bdf8']).slice(0, p.lanes.length);
  if (!Array.isArray(p.dishKinds) || !p.dishKinds.length) p.dishKinds = DEFAULTS.dishKinds;
  p.chopsMax = p.chopsMax.map((v, i) => Math.max(v, p.chopsMin[i]));
  p.maxActive = p.maxActive.map((v) => Math.max(1, Math.min(p.lanes.length, v)));
  const theme = mergeDeep({ sky: '#fb923c', ground: '#7c2d12', accent: '#fde047' }, isObj(r.theme) ? r.theme : {});
  return {
    id: String(r.id || 'rhythm_cooking_chaos'),
    genre: String(r.genre || 'rhythm_cooking_chaos'),
    title: String(r.title || 'Chef Cow Beat Kitchen'),
    tagline: String(r.tagline || ''),
    theme,
    params: p,
  };
}

function escHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function jsonForJs(o) {
  const bs = String.fromCharCode(92);
  return JSON.stringify(o).split('<').join(bs + 'u003c').split(String.fromCharCode(0x2028)).join(bs + 'u2028').split(String.fromCharCode(0x2029)).join(bs + 'u2029');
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
    allowed_actions: ['move_vector', 'primary_action', 'p2_action', 'reset', 'p1_chop', 'p2_catch', 'toggle_ai_helper'],
    rollback_supported: false,
  };
}

const WEB_JS = String.raw`// MIT License - Wishsmith
// Chef Cow Beat Kitchen - generated web target (Three.js). Beat-locked 2P co-op kitchen.
import * as THREE from './toybox_juice/vendor/three.module.js';
import { GLTFLoader } from './toybox_juice/vendor/GLTFLoader.js';
import * as SkeletonUtils from './toybox_juice/vendor/SkeletonUtils.js';

const CFG = __CFG__;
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
`;

export function buildWeb(recipe) {
  const r = resolve(recipe);
  const title = escHtml(r.title);
  const gameId = jsonForJs(r.id);
  const genre = jsonForJs(r.genre);
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="wishsmith-kid-safe" content="true">
<link rel="icon" href="data:,">
<title>${title}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: 100%; height: 100%; overflow: hidden; background: #12070a; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; color: #fff7ed; }
  body { display: flex; align-items: center; justify-content: center; }
  #stage { position: relative; width: 1280px; height: 720px; flex: none; overflow: hidden; background: #12070a; }
  #game-canvas { display: block; width: 1280px; height: 720px; }
  [data-hud] { position: absolute; height: 60px; padding: 6px 14px; border-radius: 12px; background: rgba(40, 14, 4, 0.84); border: 2px solid rgba(253, 224, 71, 0.75); overflow: hidden; white-space: nowrap; pointer-events: none; }
  [data-hud] .t { font-size: 18px; line-height: 24px; font-weight: 800; color: #fde68a; }
  [data-hud] .s { font-size: 13px; line-height: 20px; color: #fed7aa; }
  #hud-tl { left: 16px; top: 12px; width: 330px; }
  #score-box { right: 16px; top: 12px; width: 330px; text-align: right; border-color: rgba(251, 146, 60, 0.9); }
  #sub-box { left: 360px; right: 360px; top: 12px; width: auto; text-align: center; border-color: rgba(103, 232, 249, 0.8); }
  #sub-box .t { font-size: 15px; }
  #hint-box { left: 180px; right: 192px; bottom: 12px; width: auto; text-align: center; border-color: rgba(244, 114, 182, 0.7); }
  #hint-box .s { font-size: 13px; }
</style>
<script>
window.__WISHSMITH_PASSPORT__ = {
  schema: 'wishsmith.passport_runtime/1',
  game_id: ${gameId},
  genre: ${genre},
  getState: function () { return { phase: 'loading', score: 0, time: 0 }; },
  sendKey: function (code, holdMs) {
    try {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: code, key: code, bubbles: true }));
      setTimeout(function () { window.dispatchEvent(new KeyboardEvent('keyup', { code: code, key: code, bubbles: true })); }, Math.max(0, holdMs || 80));
    } catch (e) {}
  }
};
</script>
</head>
<body>
<div id="stage">
  <canvas id="game-canvas" width="1280" height="720"></canvas>
  <div id="hud-tl" data-hud="true"><div class="t">${title}</div><div class="s" id="hud-round">Round 1/5</div></div>
  <div id="score-box" data-hud="true"><div class="t" id="score-main">Score 0</div><div class="s" id="score-sub">Combo 0</div></div>
  <div id="sub-box" data-hud="true"><div class="t" id="sub-main">Press SPACE to open the kitchen</div><div class="s" id="sub-line">Ready</div></div>
  <div id="hint-box" data-hud="true"><div class="s" id="hint-main">P1 Chef: WASD + SPACE | P2 Cow: Arrows + ENTER</div><div class="s" id="hint-ai">AI partner (cow): ON</div></div>
</div>
<script type="module" src="./game.js"></script>
</body>
</html>
`;
  const js = WEB_JS.replace('__CFG__', () => jsonForJs({ id: r.id, genre: r.genre, title: r.title, theme: r.theme, params: r.params }));
  return { html, js };
}

const GODOT_GD = String.raw`# MIT License - Wishsmith
extends Node3D
## Chef Cow Beat Kitchen - Godot 4.4 target.
## P1 chef (WASD + Space) chops on the beat and tosses dishes; P2 cow (Arrows + Enter) catches and plates.
## Beat is generated by an AudioStreamGenerator sequencer locked to the game clock (timer based).

const CFG_JSON: String = "__CFG_JSON__"
const MIX_RATE: float = 22050.0
const BASS: Array = [
	[55.0, 55.0, 73.4, 82.4], [65.4, 87.3, 98.0, 98.0], [55.0, 82.4, 73.4, 98.0], [73.4, 65.4, 87.3, 98.0], [82.4, 98.0, 110.0, 87.3],
]
const ARP: Array = [0, 3, 7, 10, 12, 10, 7, 3]
const CONFETTI: Array = ["#f472b6", "#facc15", "#4ade80", "#38bdf8", "#fb923c", "#a78bfa", "#ffffff"]
const POOL_PARTS: int = 150
const POOL_POPS: int = 8
const POOL_RINGS: int = 8

class Ticket extends RefCounted:
	var id: int = 0
	var lane: int = 0
	var kind: int = 0
	var chops: int = 1
	var done: int = 0
	var state: String = "prep"
	var patience: float = 10.0
	var ttl: float = 10.0
	var node: Node3D = null
	var label_a: Label3D = null
	var label_b: Label3D = null
	var bar: MeshInstance3D = null
	var age: float = 0.0
	var last_chop_k: int = -99
	var fx_mode: String = ""
	var fx_t: float = 0.0
	var sig: String = ""

class Dish extends RefCounted:
	var ticket: Ticket = null
	var lane: int = 0
	var kind: int = 0
	var state: String = "fly"
	var t_launch: float = 0.0
	var t_land: float = 0.0
	var node: Node3D = null
	var ring: MeshInstance3D = null
	var ai_press: float = -1.0
	var ai_done: bool = false
	var u2: float = 0.0
	var from_pos: Vector3 = Vector3.ZERO
	var vy: float = 0.0
	var timer: float = 0.0

class Actor extends RefCounted:
	var body: CharacterBody3D = null
	var root: Node3D = null
	var sq: Node3D = null
	var fallback: Node3D = null
	var anim: AnimationPlayer = null
	var cur: String = ""
	var once_until: float = 0.0
	var x: float = 0.0
	var z: float = 0.0
	var vx: float = 0.0
	var vz: float = 0.0
	var hop: float = 0.0
	var hop_v: float = 0.0
	var sqz: float = 0.0
	var sqz_v: float = 0.0
	var chop: float = 0.0
	var moving: float = 0.0

var sfx = null
var CFG: Dictionary = {}
var P: Dictionary = {}
var rng: RandomNumberGenerator = RandomNumberGenerator.new()
var ai_rng: RandomNumberGenerator = RandomNumberGenerator.new()

# config (typed copies)
var bpms: Array = []
var quota: Array = []
var chops_min: Array = []
var chops_max: Array = []
var max_active: Array = []
var patience_beats: Array = []
var lane_z: Array = []
var lane_cols: Array = []
var kinds: Array = []
var count_in: int = 4
var spawn_gap: int = 3
var flight_beats: int = 2
var perfect_ms: float = 70.0
var good_ms: float = 140.0
var latency_ms: float = 0.0
var max_lives: int = 5
var combo_step: int = 4
var max_mult: int = 5
var board_x: float = -4.6
var land_x: float = 4.9
var pad_x: float = 7.6
var catch_radius: float = 1.35
var speed_p1: float = 7.5
var speed_p2: float = 8.0
var chef_x0: float = -7.8
var chef_x1: float = -6.0
var cow_x0: float = 3.6
var cow_x1: float = 5.6
var ai_perfect_rate: float = 0.72
var ai_jitter_ms: float = 28.0
var ai_wobble_ms: float = 105.0
var ai_speed_scale: float = 0.95
var n_lanes: int = 3
var n_rounds: int = 5

# game state
var phase: String = "title"
var round_i: int = 0
var score: int = 0
var combo: int = 0
var best_combo: int = 0
var mult: int = 1
var lives: int = 5
var served: int = 0
var perfects: int = 0
var goods: int = 0
var misses: int = 0
var grade_text: String = "Ready"
var grade_info: String = ""
var clear_t: float = 0.0
var end_t: float = 0.0
var restart_lock: float = 0.0
var shake: float = 0.0
var ticket_serial: int = 0
var ai_helper: bool = true
var human_p2: bool = false
var song_time: float = 0.0
var grid_t0: float = 0.6
var grid_spb: float = 0.652
var last_k: int = -1
var last_spawn_k: int = -99
var beat_pulse: float = 0.0
var wave_t: float = 9.0
var queue: Array = []
var lane_ticket: Array = []
var dishes: Array = []
var retiring: Array = []
var gifts: Array = []
var bark_last: Dictionary = {}
var bark_any: float = -999.0
var bark_streams: Dictionary = {}
var bark_player: AudioStreamPlayer = null

# nodes
var cam: Camera3D = null
var floor_mat: StandardMaterial3D = null
var p1: Actor = null
var p2: Actor = null
var knife: Node3D = null
var halo: MeshInstance3D = null
var board_items: Array = []
var board_rims: Array = []
var pad_nodes: Array = []
var pad_glow: Array = []
var rail_mats: Array = []
var dots: Array = []
var slips: Array = []
var stove_light: OmniLight3D = null
var pop_light: OmniLight3D = null
var wheel_anim: AnimationPlayer = null
var trophy_node: Node3D = null
var big_pop: Label3D = null
var feet_t1: MeshInstance3D = null
var feet_a1: MeshInstance3D = null
var feet_t2: MeshInstance3D = null
var feet_a2: MeshInstance3D = null
var ring_pool: Array = []
var ring_idx: int = 0
var ring_t: PackedFloat32Array = PackedFloat32Array()
var ring_dur: PackedFloat32Array = PackedFloat32Array()
var ring_r0: PackedFloat32Array = PackedFloat32Array()
var ring_r1: PackedFloat32Array = PackedFloat32Array()
var ring_op: PackedFloat32Array = PackedFloat32Array()
var pop_pool: Array = []
var pop_idx: int = 0
var pop_t: PackedFloat32Array = PackedFloat32Array()
var pop_y0: PackedFloat32Array = PackedFloat32Array()
var big_t: float = 99.0
var part_nodes: Array = []
var part_vel: PackedVector3Array = PackedVector3Array()
var part_life: PackedFloat32Array = PackedFloat32Array()
var part_grav: PackedFloat32Array = PackedFloat32Array()
var part_drag: PackedFloat32Array = PackedFloat32Array()
var part_idx: int = 0

# hud
var hud_round: Label = null
var hud_score: Label = null
var hud_score_sub: Label = null
var hud_sub: Label = null
var hud_sub_line: Label = null
var hud_hint: Label = null
var hud_hint_ai: Label = null
var hud_boxes: Array = []

# input edges
var prev_space: bool = false
var prev_enter: bool = false
var prev_r: bool = false
var prev_h: bool = false
var prev_pad: Array = [false, false]

# audio synth
var gen_player: AudioStreamPlayer = null
var gen_pb: AudioStreamGeneratorPlayback = null
var audio_pos: float = 0.0
var aud_last_k: int = -9999
var aud_last_h: int = -9999
var kick_t: float = -1.0
var kick_ph: float = 0.0
var hat_t: float = -1.0
var snare_t: float = -1.0
var bass_f: float = 0.0
var bass_t: float = -1.0
var bass_d: float = 0.3
var bass_ph: float = 0.0
var arp_f: float = 0.0
var arp_t: float = -1.0
var arp_ph: float = 0.0
var click_t: float = -1.0
var click_f: float = 1000.0
var click_ph: float = 0.0
var noise_prev: float = 0.0

func _ready() -> void:
	_load_cfg()
	var sfx_script = load("res://scripts/sfxr.gd")
	if sfx_script:
		sfx = sfx_script.new()
		add_child(sfx)
	_build_env()
	_build_kitchen()
	_build_actors()
	_build_fx()
	_build_hud()
	_build_audio()
	_reset_title()
	_mark_visuals_grounding(self)

func _mark_visuals_grounding(n: Node) -> void:
	if n is MeshInstance3D:
		n.set_meta("allow_float", true)
		n.set_meta("allow_buried", true)
	for ch in n.get_children():
		if ch is CharacterBody3D:
			continue
		_mark_visuals_grounding(ch)

func _load_cfg() -> void:
	var parsed: Variant = JSON.parse_string(CFG_JSON)
	if typeof(parsed) == TYPE_DICTIONARY:
		CFG = parsed
	P = CFG.get("params", {})
	bpms = P.get("bpms", [92, 104, 116, 130, 146])
	quota = P.get("quota", [4, 5, 6, 7, 8])
	chops_min = P.get("chopsMin", [1, 1, 2, 2, 2])
	chops_max = P.get("chopsMax", [1, 2, 2, 3, 3])
	max_active = P.get("maxActive", [2, 2, 3, 3, 3])
	patience_beats = P.get("patienceBeats", [46, 42, 38, 35, 33])
	lane_z = P.get("lanes", [-2.8, 0.0, 2.8])
	lane_cols = P.get("laneColors", ["#ef4444", "#facc15", "#22c55e"])
	kinds = P.get("dishKinds", [])
	n_lanes = lane_z.size()
	n_rounds = bpms.size()
	count_in = int(P.get("countInBeats", 4))
	spawn_gap = int(P.get("spawnGapBeats", 3))
	flight_beats = int(P.get("flightBeats", 2))
	perfect_ms = float(P.get("perfectMs", 70))
	good_ms = float(P.get("goodMs", 140))
	latency_ms = float(P.get("latencyMs", 0))
	max_lives = int(P.get("lives", 5))
	combo_step = int(P.get("comboStep", 4))
	max_mult = int(P.get("maxMult", 5))
	board_x = float(P.get("boardX", -4.6))
	land_x = float(P.get("landX", 4.9))
	pad_x = float(P.get("padX", 7.6))
	catch_radius = float(P.get("catchLaneRadius", 1.35))
	var sp: Dictionary = P.get("speeds", {})
	speed_p1 = float(sp.get("p1", 7.5))
	speed_p2 = float(sp.get("p2", 8.0))
	var cz: Dictionary = P.get("chefZone", {})
	chef_x0 = float(cz.get("x0", -7.8))
	chef_x1 = float(cz.get("x1", -6.0))
	var wz: Dictionary = P.get("cowZone", {})
	cow_x0 = float(wz.get("x0", 3.6))
	cow_x1 = float(wz.get("x1", 5.6))
	var ai: Dictionary = P.get("ai", {})
	ai_perfect_rate = float(ai.get("perfectRate", 0.72))
	ai_jitter_ms = float(ai.get("jitterMs", 28))
	ai_wobble_ms = float(ai.get("wobbleMs", 105))
	ai_speed_scale = float(ai.get("speedScale", 0.95))
	var seed_v: int = int(P.get("seed", 20260607))
	rng.seed = seed_v
	ai_rng.seed = seed_v + 99
	lives = max_lives
	lane_ticket.clear()
	pad_glow.clear()
	for i in range(n_lanes):
		lane_ticket.append(null)
		pad_glow.append(0.0)

# ---------------------------------------------------------------- helpers
func _col(h: String) -> Color:
	return Color(h)

func _lane_color(i: int) -> Color:
	if i >= 0 and i < lane_cols.size():
		return Color(str(lane_cols[i]))
	return Color.WHITE

func _mat(c: Color, rough: float = 0.6) -> StandardMaterial3D:
	var m: StandardMaterial3D = StandardMaterial3D.new()
	m.albedo_color = c
	m.roughness = rough
	return m

func _unshaded(c: Color, alpha: bool = false) -> StandardMaterial3D:
	var m: StandardMaterial3D = StandardMaterial3D.new()
	m.albedo_color = c
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	if alpha:
		m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	return m

func _add_mesh(parent: Node, mesh: Mesh, mat: Material, pos: Vector3) -> MeshInstance3D:
	var mi: MeshInstance3D = MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = mat
	mi.position = pos
	mi.set_meta("allow_float", true)
	mi.set_meta("allow_buried", true)
	parent.add_child(mi)
	return mi

func _box_mesh(size: Vector3) -> BoxMesh:
	var b: BoxMesh = BoxMesh.new()
	b.size = size
	return b

func _add_box(parent: Node, size: Vector3, mat: Material, pos: Vector3, shadow: bool = true) -> MeshInstance3D:
	var mi: MeshInstance3D = _add_mesh(parent, _box_mesh(size), mat, pos)
	if shadow:
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	return mi

func _add_shape(body: CollisionObject3D, shape: Shape3D) -> CollisionShape3D:
	var cs: CollisionShape3D = CollisionShape3D.new()
	cs.shape = shape
	body.add_child(cs)
	return cs

func _sphere(r: float) -> SphereMesh:
	var s: SphereMesh = SphereMesh.new()
	s.radius = r
	s.height = r * 2.0
	s.radial_segments = 12
	s.rings = 6
	return s

func _cyl(rt: float, rb: float, h: float) -> CylinderMesh:
	var c: CylinderMesh = CylinderMesh.new()
	c.top_radius = rt
	c.bottom_radius = rb
	c.height = h
	c.radial_segments = 20
	return c

func _ring_mesh(r_in: float, r_out: float) -> TorusMesh:
	var t: TorusMesh = TorusMesh.new()
	t.inner_radius = r_in
	t.outer_radius = r_out
	t.rings = 40
	t.ring_segments = 6
	return t

func _lerpf(a: float, b: float, t: float) -> float:
	return a + (b - a) * t

# ---------------------------------------------------------------- GLB loading
func _load_glb(id: String) -> Node3D:
	var path: String = "res://assets/%s.glb" % id
	if not FileAccess.file_exists(path):
		return null
	var doc: GLTFDocument = GLTFDocument.new()
	var state: GLTFState = GLTFState.new()
	var err: int = doc.append_from_file(ProjectSettings.globalize_path(path), state)
	if err != OK:
		var bytes: PackedByteArray = FileAccess.get_file_as_bytes(path)
		if bytes.is_empty():
			return null
		state = GLTFState.new()
		err = doc.append_from_buffer(bytes, "", state)
		if err != OK:
			return null
	var scene: Node = doc.generate_scene(state)
	if scene == null:
		return null
	if scene is Node3D:
		_strip_collision(scene)
		_ensure_visuals(scene as Node3D, state)
		return scene as Node3D
	scene.free()
	return null

## Some static models import as a physics body that only keeps the collider; rebuild the visual mesh from the glTF state.
func _ensure_visuals(root: Node3D, state: GLTFState) -> void:
	var existing: Array = []
	_find_meshes(root, existing)
	if not existing.is_empty():
		return
	for gm in state.get_meshes():
		var glt: GLTFMesh = gm as GLTFMesh
		if glt == null or glt.mesh == null:
			continue
		var am: ArrayMesh = glt.mesh.get_mesh()
		if am == null:
			continue
		var mi: MeshInstance3D = MeshInstance3D.new()
		mi.mesh = am
		root.add_child(mi)

## Imported models may carry their own physics bodies; keep their shapes but take them out of every collision layer.
func _strip_collision(n: Node) -> void:
	if n is CollisionObject3D:
		var co: CollisionObject3D = n as CollisionObject3D
		co.collision_layer = 0
		co.collision_mask = 0
	for c in n.get_children():
		_strip_collision(c)

func _find_meshes(n: Node, out: Array) -> void:
	if n is MeshInstance3D:
		out.append(n)
	for c in n.get_children():
		_find_meshes(c, out)

func _find_anim_player(n: Node) -> AnimationPlayer:
	if n is AnimationPlayer:
		return n as AnimationPlayer
	for c in n.get_children():
		var r: AnimationPlayer = _find_anim_player(c)
		if r != null:
			return r
	return null

## Attach a loaded model under "parent", scaled to "height" and grounded (feet at local y = 0).
func _attach_model(parent: Node3D, node: Node3D, height: float) -> void:
	parent.add_child(node)
	var meshes: Array = []
	_find_meshes(node, meshes)
	var have: bool = false
	var mn: Vector3 = Vector3.ZERO
	var mx: Vector3 = Vector3.ZERO
	var inv: Transform3D = node.global_transform.affine_inverse()
	for m in meshes:
		var mi: MeshInstance3D = m as MeshInstance3D
		var xf: Transform3D = inv * mi.global_transform
		var ab: AABB = xf * mi.get_aabb()
		if not have:
			mn = ab.position
			mx = ab.position + ab.size
			have = true
		else:
			mn = Vector3(minf(mn.x, ab.position.x), minf(mn.y, ab.position.y), minf(mn.z, ab.position.z))
			var e: Vector3 = ab.position + ab.size
			mx = Vector3(maxf(mx.x, e.x), maxf(mx.y, e.y), maxf(mx.z, e.z))
	if not have:
		return
	var sy: float = maxf(0.001, mx.y - mn.y)
	var s: float = height / sy
	var c: Vector3 = (mn + mx) * 0.5
	node.scale = Vector3(s, s, s)
	node.position = Vector3(-c.x * s, -mn.y * s, -c.z * s)

func _anim_name(ap: AnimationPlayer, want: String) -> String:
	if ap == null:
		return ""
	for n in ap.get_animation_list():
		if String(n).to_lower() == want:
			return String(n)
	return ""

func _setup_loops(ap: AnimationPlayer) -> void:
	if ap == null:
		return
	for n in ap.get_animation_list():
		var a: Animation = ap.get_animation(n)
		var ln: String = String(n).to_lower()
		if a != null:
			if ln == "idle" or ln == "walk" or ln == "run" or ln == "flicker":
				a.loop_mode = Animation.LOOP_LINEAR
			else:
				a.loop_mode = Animation.LOOP_NONE

func _play_anim(ap: AnimationPlayer, want: String, blend: float = 0.15) -> void:
	if ap == null:
		return
	var nm: String = _anim_name(ap, want)
	if nm == "":
		return
	ap.play(nm, blend)

## Place an optional static/animated prop: GLB if present, else the procedural fallback node.
func _place_prop(id: String, height: float, pos: Vector3, yaw: float, fallback: Node3D) -> Node3D:
	var holder: Node3D = Node3D.new()
	holder.position = pos
	holder.rotation.y = yaw
	add_child(holder)
	var glb: Node3D = _load_glb(id)
	if glb != null:
		_attach_model(holder, glb, height)
		var ap: AnimationPlayer = _find_anim_player(glb)
		if ap != null:
			_setup_loops(ap)
			_play_anim(ap, "idle", 0.0)
			if _anim_name(ap, "idle") == "":
				_play_anim(ap, "flicker", 0.0)
		holder.set_meta("anim", ap)
		if fallback != null:
			fallback.free()
	elif fallback != null:
		holder.add_child(fallback)
	return holder

# ---------------------------------------------------------------- environment + kitchen
func _build_env() -> void:
	var env: Environment = Environment.new()
	env.background_mode = Environment.BG_SKY
	var sky: Sky = Sky.new()
	var sm: ProceduralSkyMaterial = ProceduralSkyMaterial.new()
	var theme: Dictionary = CFG.get("theme", {})
	sm.sky_top_color = Color("#4c1d95")
	sm.sky_horizon_color = Color(str(theme.get("sky", "#fb923c")))
	sm.ground_horizon_color = Color("#fde68a")
	sm.ground_bottom_color = Color("#7c2d12")
	sky.sky_material = sm
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_energy = 0.35
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	env.glow_enabled = true
	env.glow_intensity = 0.25
	env.tonemap_exposure = 0.9
	var we: WorldEnvironment = WorldEnvironment.new()
	we.environment = env
	add_child(we)

	var sun: DirectionalLight3D = DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-55.0, -30.0, 0.0)
	sun.light_color = Color("#ffe0b0")
	sun.light_energy = 1.0
	sun.shadow_enabled = true
	add_child(sun)

	cam = Camera3D.new()
	cam.fov = 50.0
	cam.current = true
	cam.position = Vector3(0.8, 9.4, 12.6)
	add_child(cam)
	cam.look_at(Vector3(0.8, 0.4, -0.8))

	stove_light = OmniLight3D.new()
	stove_light.light_color = Color("#ff8a33")
	stove_light.light_energy = 2.0
	stove_light.omni_range = 9.0
	stove_light.position = Vector3(-9.6, 1.6, -1.4)
	add_child(stove_light)
	pop_light = OmniLight3D.new()
	pop_light.light_color = Color("#fff2a8")
	pop_light.light_energy = 0.0
	pop_light.omni_range = 12.0
	pop_light.position = Vector3(0, 4, 0)
	add_child(pop_light)

func _make_checker_tex() -> ImageTexture:
	var img: Image = Image.create(64, 64, false, Image.FORMAT_RGB8)
	var a: Color = Color("#e9d2a6")
	var b: Color = Color("#c4965f")
	for y in range(64):
		for x in range(64):
			var odd: bool = ((x >> 5) + (y >> 5)) % 2 == 1
			img.set_pixel(x, y, b if odd else a)
	return ImageTexture.create_from_image(img)

func _build_kitchen() -> void:
	# floor: top surface at y = 0
	var fl: StaticBody3D = StaticBody3D.new()
	fl.position = Vector3(0, -0.5, 0)
	fl.collision_layer = 1
	fl.collision_mask = 0
	add_child(fl)
	_add_shape(fl, _box_shape(Vector3(60, 1, 40)))
	floor_mat = StandardMaterial3D.new()
	floor_mat.albedo_texture = _make_checker_tex()
	floor_mat.texture_filter = BaseMaterial3D.TEXTURE_FILTER_NEAREST
	floor_mat.uv1_scale = Vector3(15.0, 9.0, 1.0)
	floor_mat.roughness = 0.55
	floor_mat.emission_enabled = true
	floor_mat.emission = _col("#fde047")
	floor_mat.emission_energy_multiplier = 0.0
	var fm: MeshInstance3D = _add_mesh(fl, _box_mesh(Vector3(30, 1, 18)), floor_mat, Vector3(0, 0, 0.5))
	fm.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

	# back wall + shelf
	var wall_mat: StandardMaterial3D = _mat(Color("#fff4dc"), 0.9)
	_add_box(self, Vector3(40, 10, 0.4), wall_mat, Vector3(0, 5, -7.4), false)
	_add_box(self, Vector3(40, 0.35, 0.3), _mat(Color("#c2410c")), Vector3(0, 3.6, -7.15), false)
	_add_box(self, Vector3(40, 0.18, 0.9), _mat(Color("#8a5a2b"), 0.7), Vector3(0, 1.0, -6.7))

	var wood: StandardMaterial3D = _mat(Color("#8a5a2b"), 0.7)
	var wood_l: StandardMaterial3D = _mat(Color("#d9a566"), 0.6)
	var steel: StandardMaterial3D = _mat(Color("#cbd5e1"), 0.35)
	steel.metallic = 0.6
	# chef counter + boards
	_add_box(self, Vector3(1.7, 0.9, 10.6), wood, Vector3(board_x, 0.45, 0))
	_add_box(self, Vector3(1.8, 0.12, 10.7), wood_l, Vector3(board_x, 0.93, 0))
	for i in range(n_lanes):
		var z: float = float(lane_z[i])
		_add_box(self, Vector3(1.2, 0.12, 1.6), _mat(Color("#f3d9a4"), 0.6), Vector3(board_x, 1.05, z))
		var rm: StandardMaterial3D = _mat(_lane_color(i), 0.5)
		rm.emission_enabled = true
		rm.emission = _lane_color(i)
		rm.emission_energy_multiplier = 0.5
		var rim: MeshInstance3D = _add_box(self, Vector3(1.34, 0.05, 1.74), rm, Vector3(board_x, 0.99, z), false)
		board_rims.append(rim)
		var it: MeshInstance3D = _add_mesh(self, _sphere(0.36), _mat(Color.WHITE, 0.5), Vector3(board_x, 1.38, z))
		it.visible = false
		board_items.append(it)
	# serving counter + pads
	_add_box(self, Vector3(1.7, 0.9, 10.6), wood, Vector3(pad_x + 0.3, 0.45, 0))
	_add_box(self, Vector3(1.8, 0.12, 10.7), steel, Vector3(pad_x + 0.3, 0.93, 0))
	for i in range(n_lanes):
		var z2: float = float(lane_z[i])
		var pm: StandardMaterial3D = _mat(Color.WHITE, 0.4)
		pm.emission_enabled = true
		pm.emission = _lane_color(i)
		pm.emission_energy_multiplier = 0.15
		var pad: MeshInstance3D = _add_mesh(self, _cyl(0.62, 0.62, 0.08), pm, Vector3(pad_x, 1.02, z2))
		pad_nodes.append(pad)
		# flight rail
		var rl: StandardMaterial3D = _unshaded(_lane_color(i), true)
		rl.albedo_color.a = 0.35
		rail_mats.append(rl)
		_add_box(self, Vector3(land_x - board_x - 1.2, 0.02, 0.1), rl, Vector3((land_x + board_x) * 0.5, 0.02, z2), false)
	# awning
	var stripes: Array = [Color("#ef4444"), Color("#fff7e0")]
	for i in range(9):
		var aw: MeshInstance3D = _add_box(self, Vector3(1.5, 0.12, 1.2), _mat(stripes[i % 2], 0.7), Vector3(pad_x + 0.5, 3.1, -4.8 + float(i) * 1.2))
		aw.rotation.z = 0.18
	for pz in [-5.0, 5.0]:
		_add_box(self, Vector3(0.16, 3.0, 0.16), wood, Vector3(pad_x + 1.15, 1.5, float(pz)))
	# props
	var camp_fb: Node3D = Node3D.new()
	_add_mesh(camp_fb, _cyl(0.1, 0.1, 1.0), _mat(Color("#5b3a1a")), Vector3(0, 0.12, 0)).rotation.z = PI / 2.0
	var flame: CylinderMesh = _cyl(0.0, 0.4, 1.0)
	_add_mesh(camp_fb, flame, _unshaded(Color("#ff9a2e")), Vector3(0, 0.65, 0))
	_place_prop("prop_campfire_cozy", 1.5, Vector3(-10.0, 0, -1.4), 0.4, camp_fb)
	var wheel_fb: Node3D = Node3D.new()
	var wcyl: MeshInstance3D = _add_mesh(wheel_fb, _cyl(1.2, 1.2, 0.2), _mat(Color("#f472b6")), Vector3(0, 1.8, 0))
	wcyl.rotation.x = PI / 2.0
	_add_box(wheel_fb, Vector3(0.2, 1.8, 0.2), wood, Vector3(0, 0.9, 0))
	var wheel: Node3D = _place_prop("anim_party_prize_wheel_spin", 3.0, Vector3(-11.4, 0, -4.6), 0.5, wheel_fb)
	if wheel.has_meta("anim"):
		wheel_anim = wheel.get_meta("anim") as AnimationPlayer
	for lx in [-8.2, -0.2, 8.4]:
		var lamp_fb: Node3D = Node3D.new()
		_add_mesh(lamp_fb, _sphere(0.4), _unshaded(Color("#ffd36b")), Vector3(0, 0.6, 0))
		_place_prop("anim_cozy_lantern_sway", 1.7, Vector3(float(lx), 1.09, -6.7), 0.0, lamp_fb)

func _box_shape(size: Vector3) -> BoxShape3D:
	var b: BoxShape3D = BoxShape3D.new()
	b.size = size
	return b

# ---------------------------------------------------------------- actors
func _make_actor(id: String, height: float, yaw: float, fb_builder: String, start: Vector3) -> Actor:
	var a: Actor = Actor.new()
	a.body = CharacterBody3D.new()
	a.body.position = Vector3(start.x, 0.9, start.z)
	a.body.collision_layer = 2
	a.body.collision_mask = 1
	add_child(a.body)
	var cap: CapsuleShape3D = CapsuleShape3D.new()
	cap.radius = 0.45
	cap.height = 1.8
	_add_shape(a.body, cap)
	a.root = Node3D.new()
	a.root.position = Vector3(0, -0.9, 0)
	a.body.add_child(a.root)
	var face: Node3D = Node3D.new()
	face.rotation.y = yaw
	a.root.add_child(face)
	a.sq = Node3D.new()
	face.add_child(a.sq)
	if fb_builder == "chef":
		a.fallback = _build_chef_fallback(height)
	else:
		a.fallback = _build_cow_fallback(height)
	a.sq.add_child(a.fallback)
	var glb: Node3D = _load_glb(id)
	if glb != null:
		a.sq.remove_child(a.fallback)
		a.fallback.free()
		a.fallback = null
		_attach_model(a.sq, glb, height)
		a.anim = _find_anim_player(glb)
		_setup_loops(a.anim)
		_play_anim(a.anim, "idle", 0.0)
		a.cur = "idle"
	a.x = start.x
	a.z = start.z
	return a

func _build_chef_fallback(height: float) -> Node3D:
	var g: Node3D = Node3D.new()
	var s: float = height / 3.3
	_add_mesh(g, _sphere(0.5), _mat(Color.WHITE, 0.5), Vector3(0, 1.0 * s, 0)).scale = Vector3(s, 1.5 * s, s)
	_add_mesh(g, _sphere(0.42), _mat(Color("#ffd2a8")), Vector3(0, 2.0 * s, 0)).scale = Vector3(s, s, s)
	_add_mesh(g, _cyl(0.34, 0.38, 0.5), _mat(Color.WHITE, 0.5), Vector3(0, 2.55 * s, 0)).scale = Vector3(s, s, s)
	_add_mesh(g, _sphere(0.46), _mat(Color.WHITE, 0.5), Vector3(0, 2.85 * s, 0)).scale = Vector3(s, 0.7 * s, s)
	return g

func _build_cow_fallback(height: float) -> Node3D:
	var g: Node3D = Node3D.new()
	var s: float = height / 2.1
	var white: StandardMaterial3D = _mat(Color.WHITE, 0.6)
	var black: StandardMaterial3D = _mat(Color("#1f2937"), 0.7)
	_add_box(g, Vector3(1.0, 0.9, 1.5) * s, white, Vector3(0, 1.0 * s, 0))
	_add_box(g, Vector3(0.36, 0.5, 0.4) * s, black, Vector3(-0.3 * s, 1.1 * s, 0.2 * s))
	_add_box(g, Vector3(0.7, 0.65, 0.65) * s, white, Vector3(0, 1.45 * s, 0.95 * s))
	_add_box(g, Vector3(0.5, 0.3, 0.22) * s, _mat(Color("#f9a8d4")), Vector3(0, 1.3 * s, 1.3 * s))
	for lp in [[-0.32, -0.55], [0.32, -0.55], [-0.32, 0.55], [0.32, 0.55]]:
		_add_box(g, Vector3(0.22, 0.55, 0.22) * s, white, Vector3(float(lp[0]) * s, 0.27 * s, float(lp[1]) * s))
	return g

func _build_actors() -> void:
	p1 = _make_actor("anim_hero_chef", 2.9, PI / 2.0, "chef", Vector3(-6.8, 0, 0))
	p2 = _make_actor("anim_dairy_cow", 2.1, -PI / 2.0, "cow", Vector3(4.6, 0, 0))
	# knife
	knife = Node3D.new()
	var face1: Node3D = p1.sq.get_parent() as Node3D
	face1.add_child(knife)
	knife.position = Vector3(0.5, 1.5, 0.45)
	var steel: StandardMaterial3D = _mat(Color("#cbd5e1"), 0.35)
	_add_box(knife, Vector3(0.06, 0.1, 0.55), steel, Vector3(0, 0, 0.3))
	_add_box(knife, Vector3(0.09, 0.1, 0.22), _mat(Color("#7c2d12")), Vector3(0, 0, -0.08))
	# halo tray over cow
	var hm: StandardMaterial3D = _mat(Color("#fde047"), 0.3)
	hm.emission_enabled = true
	hm.emission = Color("#facc15")
	hm.emission_energy_multiplier = 0.9
	var tm: TorusMesh = _ring_mesh(0.55, 0.69)
	halo = _add_mesh(self, tm, hm, Vector3(4.6, 2.3, 0))
	# optional gift / trophy are spawned on demand

# ---------------------------------------------------------------- fx pools + tickets rail + dots
func _build_fx() -> void:
	# feet rings
	feet_t1 = _add_ring(Color.WHITE, 0.9)
	feet_a1 = _add_ring(Color("#fde047"), 0.8)
	feet_t2 = _add_ring(Color.WHITE, 0.9)
	feet_a2 = _add_ring(Color("#67e8f9"), 0.8)
	for i in range(POOL_RINGS):
		var r: MeshInstance3D = _add_ring(Color.WHITE, 0.0)
		r.visible = false
		ring_pool.append(r)
		ring_t.append(1.0)
		ring_dur.append(1.0)
		ring_r0.append(1.0)
		ring_r1.append(2.0)
		ring_op.append(0.5)
	# particles
	var pm: SphereMesh = _sphere(0.07)
	for i in range(POOL_PARTS):
		var mi: MeshInstance3D = _add_mesh(self, pm, _unshaded(Color.WHITE), Vector3(0, -50, 0))
		mi.visible = false
		part_nodes.append(mi)
		part_vel.append(Vector3.ZERO)
		part_life.append(0.0)
		part_grav.append(14.0)
		part_drag.append(0.0)
	# pop texts
	for i in range(POOL_POPS):
		var l: Label3D = Label3D.new()
		l.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		l.no_depth_test = true
		l.font_size = 64
		l.pixel_size = 0.012
		l.outline_size = 16
		l.outline_modulate = Color(0.16, 0.04, 0.0, 0.95)
		l.visible = false
		add_child(l)
		pop_pool.append(l)
		pop_t.append(99.0)
		pop_y0.append(0.0)
	big_pop = Label3D.new()
	big_pop.no_depth_test = true
	big_pop.font_size = 150
	big_pop.pixel_size = 0.007
	big_pop.outline_size = 24
	big_pop.outline_modulate = Color(0.16, 0.04, 0.0, 0.95)
	big_pop.visible = false
	cam.add_child(big_pop)
	big_pop.position = Vector3(0, 0.9, -9)
	# ticket rail + queue slips + beat dots (camera attached)
	var rail: MeshInstance3D = _add_mesh(cam, _box_mesh(Vector3(7.4, 0.1, 0.1)), _unshaded(Color("#475569")), Vector3(0, 3.2, -9))
	rail.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	for i in range(4):
		var sl: Node3D = Node3D.new()
		cam.add_child(sl)
		sl.position = Vector3(4.4, 2.5 - float(i) * 0.14, -9.0 + float(i) * 0.01)
		sl.rotation.z = (float(i) - 1.5) * 0.06
		var q: QuadMesh = QuadMesh.new()
		q.size = Vector2(0.6, 0.78)
		_add_mesh(sl, q, _unshaded(Color("#fff7e0")), Vector3.ZERO)
		var lb: Label3D = Label3D.new()
		lb.text = "NEXT"
		lb.font_size = 40
		lb.pixel_size = 0.004
		lb.modulate = Color("#9a3412")
		lb.position = Vector3(0, 0, 0.01)
		lb.visible = (i == 0)
		sl.add_child(lb)
		sl.visible = false
		slips.append(sl)
	for i in range(4):
		var dm: StandardMaterial3D = _unshaded(Color(1, 1, 1, 0.35), true)
		var d: MeshInstance3D = _add_mesh(cam, _sphere(0.2), dm, Vector3((float(i) - 1.5) * 0.7, -2.45, -9))
		dots.append(d)

func _add_ring(c: Color, op: float) -> MeshInstance3D:
	var m: StandardMaterial3D = _unshaded(Color(c.r, c.g, c.b, op), true)
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	var mi: MeshInstance3D = _add_mesh(self, _ring_mesh(0.93, 1.0), m, Vector3(0, 0.05, 0))
	mi.scale = Vector3(1, 0.05, 1)
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return mi

func _ring_fx(x: float, z: float, c: Color, r0: float, r1: float, dur: float, op: float) -> void:
	var i: int = ring_idx % POOL_RINGS
	ring_idx += 1
	var r: MeshInstance3D = ring_pool[i]
	r.position = Vector3(x, 0.06, z)
	var m: StandardMaterial3D = r.material_override as StandardMaterial3D
	m.albedo_color = Color(c.r, c.g, c.b, op)
	ring_t[i] = 0.0
	ring_dur[i] = dur
	ring_r0[i] = r0
	ring_r1[i] = r1
	ring_op[i] = op
	r.visible = true

func _emit(pos: Vector3, vel: Vector3, c: Color, life: float, grav: float, drag: float) -> void:
	var i: int = part_idx % POOL_PARTS
	part_idx += 1
	var mi: MeshInstance3D = part_nodes[i]
	mi.position = pos
	(mi.material_override as StandardMaterial3D).albedo_color = c
	mi.visible = true
	part_vel[i] = vel
	part_life[i] = life
	part_grav[i] = grav
	part_drag[i] = drag

func _burst(pos: Vector3, n: int, c: Color, speed: float, up: float, life: float, random_col: bool = false) -> void:
	for i in range(n):
		var a: float = rng.randf() * TAU
		var s: float = speed * (0.4 + rng.randf() * 0.8)
		var col: Color = c
		if random_col:
			col = Color(str(CONFETTI[rng.randi() % CONFETTI.size()]))
		_emit(pos, Vector3(cos(a) * s, up * (0.5 + rng.randf()), sin(a) * s), col, life * (0.6 + rng.randf() * 0.6), 14.0, 0.0)

func _confetti(n: int, x0: float, x1: float, y: float) -> void:
	for i in range(n):
		var pos: Vector3 = Vector3(_lerpf(x0, x1, rng.randf()), y + rng.randf() * 2.0, -4.0 + rng.randf() * 9.0)
		var vel: Vector3 = Vector3((rng.randf() - 0.5) * 2.0, -1.5 - rng.randf() * 2.0, (rng.randf() - 0.5) * 1.5)
		_emit(pos, vel, Color(str(CONFETTI[rng.randi() % CONFETTI.size()])), 3.5 + rng.randf() * 2.0, 1.2, 1.4)

func _update_particles(dt: float) -> void:
	for i in range(POOL_PARTS):
		if part_life[i] <= 0.0:
			continue
		part_life[i] -= dt
		var mi: MeshInstance3D = part_nodes[i]
		if part_life[i] <= 0.0:
			mi.visible = false
			continue
		var v: Vector3 = part_vel[i]
		v.y -= part_grav[i] * dt
		if part_drag[i] > 0.0:
			var d: float = maxf(0.0, 1.0 - part_drag[i] * dt)
			v.x *= d
			v.z *= d
			if v.y < -2.2:
				v.y = -2.2
		mi.position += v * dt
		if mi.position.y < 0.05 and part_drag[i] == 0.0:
			mi.position.y = 0.05
			v.y *= -0.4
			v.x *= 0.7
			v.z *= 0.7
		part_vel[i] = v

func _pop_text(text: String, pos: Vector3, c: Color) -> void:
	var i: int = pop_idx % POOL_POPS
	pop_idx += 1
	var l: Label3D = pop_pool[i]
	l.text = text
	l.modulate = c
	l.position = pos
	l.visible = true
	l.scale = Vector3(0.5, 0.5, 0.5)
	pop_t[i] = 0.0
	pop_y0[i] = pos.y

func _pop_big(text: String, c: Color) -> void:
	big_pop.text = text
	big_pop.modulate = c
	big_pop.visible = true
	big_t = 0.0

func _update_pops(dt: float) -> void:
	for i in range(POOL_POPS):
		var l: Label3D = pop_pool[i]
		if not l.visible:
			continue
		pop_t[i] += dt
		var k: float = pop_t[i] / 0.95
		if k >= 1.0:
			l.visible = false
			continue
		l.position.y = pop_y0[i] + 1.3 * (1.0 - pow(1.0 - k, 2.0))
		var s: float = 1.0
		if k < 0.15:
			s = _lerpf(0.5, 1.2, k / 0.15)
		else:
			s = _lerpf(1.2, 1.0, minf(1.0, (k - 0.15) / 0.2))
		l.scale = Vector3(s, s, s)
		var col: Color = l.modulate
		col.a = 1.0 if k < 0.7 else 1.0 - (k - 0.7) / 0.3
		l.modulate = col
	if big_pop.visible:
		big_t += dt
		var kb: float = big_t / 1.15
		if kb >= 1.0:
			big_pop.visible = false
		else:
			var sb: float = _lerpf(0.4, 1.15, kb / 0.18) if kb < 0.18 else _lerpf(1.15, 1.0, minf(1.0, (kb - 0.18) / 0.2))
			big_pop.scale = Vector3(sb, sb, sb)
			var cb: Color = big_pop.modulate
			cb.a = 1.0 if kb < 0.75 else 1.0 - (kb - 0.75) / 0.25
			big_pop.modulate = cb

# ---------------------------------------------------------------- HUD
func _make_box(border: Color) -> ColorRect:
	var bg: ColorRect = ColorRect.new()
	bg.color = Color(0.16, 0.055, 0.016, 0.84)
	bg.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var edge: ReferenceRect = ReferenceRect.new()
	edge.border_color = border
	edge.border_width = 2.0
	edge.editor_only = false
	edge.set_anchors_preset(Control.PRESET_FULL_RECT)
	edge.mouse_filter = Control.MOUSE_FILTER_IGNORE
	bg.add_child(edge)
	return bg

func _make_label(parent: Control, size: int, c: Color, y: float, align: int) -> Label:
	var l: Label = Label.new()
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", c)
	l.position = Vector2(12, y)
	l.horizontal_alignment = align as HorizontalAlignment
	l.clip_text = true
	parent.add_child(l)
	return l

func _build_hud() -> void:
	var cl: CanvasLayer = CanvasLayer.new()
	add_child(cl)
	var b1: ColorRect = _make_box(Color("#fde047"))
	cl.add_child(b1)
	hud_round = _make_label(b1, 13, Color("#fed7aa"), 32, HORIZONTAL_ALIGNMENT_LEFT)
	var t1: Label = _make_label(b1, 18, Color("#fde68a"), 6, HORIZONTAL_ALIGNMENT_LEFT)
	t1.text = str(CFG.get("title", "Chef Cow Beat Kitchen"))
	var b2: ColorRect = _make_box(Color("#fb923c"))
	cl.add_child(b2)
	hud_score = _make_label(b2, 18, Color("#fde68a"), 6, HORIZONTAL_ALIGNMENT_RIGHT)
	hud_score_sub = _make_label(b2, 13, Color("#fed7aa"), 32, HORIZONTAL_ALIGNMENT_RIGHT)
	var b3: ColorRect = _make_box(Color("#67e8f9"))
	cl.add_child(b3)
	hud_sub = _make_label(b3, 15, Color("#fde68a"), 6, HORIZONTAL_ALIGNMENT_LEFT)
	hud_sub_line = _make_label(b3, 13, Color("#fed7aa"), 32, HORIZONTAL_ALIGNMENT_LEFT)
	var b4: ColorRect = _make_box(Color("#f472b6"))
	cl.add_child(b4)
	hud_hint = _make_label(b4, 13, Color("#fed7aa"), 8, HORIZONTAL_ALIGNMENT_CENTER)
	hud_hint_ai = _make_label(b4, 13, Color("#fed7aa"), 32, HORIZONTAL_ALIGNMENT_CENTER)
	hud_boxes = [b1, b2, b3, b4]
	get_viewport().size_changed.connect(_layout_hud)
	_layout_hud()

func _layout_hud() -> void:
	if hud_boxes.size() < 4:
		return
	var vs: Vector2 = get_viewport().get_visible_rect().size
	var vs_w: float = maxf(1280.0, vs.x)
	var vs_h: float = maxf(720.0, vs.y)
	var h: float = 60.0
	var rects: Array = [
		Rect2(16, 12, 330, h), Rect2(vs_w - 346, 12, 330, h), Rect2(360, 12, vs_w - 720, h), Rect2(180, vs_h - 72, vs_w - 360, h),
	]
	for i in range(4):
		var bx: ColorRect = hud_boxes[i]
		var r: Rect2 = rects[i]
		bx.position = r.position
		bx.size = r.size
		for c in bx.get_children():
			if c is Label:
				(c as Label).size = Vector2(r.size.x - 24, 24)

# ---------------------------------------------------------------- audio
func _build_audio() -> void:
	gen_player = AudioStreamPlayer.new()
	var gen: AudioStreamGenerator = AudioStreamGenerator.new()
	gen.mix_rate = MIX_RATE
	gen.buffer_length = 0.12
	gen_player.stream = gen
	gen_player.volume_db = -6.0
	add_child(gen_player)
	gen_player.play()
	var pb: AudioStreamPlayback = gen_player.get_stream_playback()
	if pb is AudioStreamGeneratorPlayback:
		gen_pb = pb as AudioStreamGeneratorPlayback
	bark_player = AudioStreamPlayer.new()
	add_child(bark_player)

func _snd(name: String) -> void:
	if sfx:
		sfx.play_sfx(name)

func _bark(clip: String, force: bool = false) -> void:
	var now: float = float(Time.get_ticks_msec()) / 1000.0
	if not force and now - bark_any < 2.6:
		return
	if bark_last.has(clip) and now - float(bark_last[clip]) < 6.0:
		return
	var stream: AudioStream = null
	if bark_streams.has(clip):
		stream = bark_streams[clip] as AudioStream
	else:
		var path: String = "res://voices/godot_vorbis/" + clip + ".ogg"
		if FileAccess.file_exists(path):
			var ogg: AudioStreamOggVorbis = AudioStreamOggVorbis.load_from_file(ProjectSettings.globalize_path(path))
			if ogg != null:
				stream = ogg
		bark_streams[clip] = stream
	if stream == null or bark_player == null:
		return
	bark_last[clip] = now
	bark_any = now
	bark_player.stream = stream
	bark_player.play()

func _groove_beat(k: int) -> void:
	kick_t = 0.0
	kick_ph = 0.0
	var r: int = mini(round_i, BASS.size() - 1)
	var prog: Array = BASS[r]
	var bar: int = int(floor(float(k) / 4.0))
	var root: float = float(prog[((bar % prog.size()) + prog.size()) % prog.size()])
	var q: int = ((k % 4) + 4) % 4
	if k % 2 != 0:
		snare_t = 0.0
	if q == 0:
		bass_f = root
		bass_t = 0.0
		bass_d = grid_spb * 0.9
	elif q == 2:
		bass_f = root * 1.5
		bass_t = 0.0
		bass_d = grid_spb * 0.85
	if r >= 2:
		var n1: int = int(ARP[(((k * 2) % ARP.size()) + ARP.size()) % ARP.size()])
		arp_f = root * 4.0 * pow(2.0, float(n1) / 12.0)
		arp_t = 0.0
	if phase == "countin" and k < count_in:
		click_t = 0.0
		click_f = 1500.0 if k == 0 else 1050.0

func _groove_off(k: int) -> void:
	hat_t = 0.0
	var r: int = mini(round_i, BASS.size() - 1)
	if r >= 1:
		var prog: Array = BASS[r]
		var bar: int = int(floor(float(maxi(k, 0)) / 4.0))
		bass_f = float(prog[bar % prog.size()]) * 2.0
		bass_t = 0.0
		bass_d = grid_spb * 0.3
	if r >= 2:
		var n2: int = int(ARP[((k * 2 + 1) % ARP.size() + ARP.size()) % ARP.size()])
		var prog2: Array = BASS[r]
		arp_f = float(prog2[(maxi(k, 0) >> 2) % prog2.size()]) * 4.0 * pow(2.0, float(n2) / 12.0)
		arp_t = 0.0

func _synth_sample() -> float:
	var dt: float = 1.0 / MIX_RATE
	var x: float = (audio_pos - grid_t0) / grid_spb
	var k: int = int(floor(x))
	var h: int = int(floor(x * 2.0))
	if k != aud_last_k:
		aud_last_k = k
		if k >= 0:
			_groove_beat(k)
	if h != aud_last_h:
		aud_last_h = h
		if h >= 0 and h % 2 == 1:
			_groove_off(k)
	var s: float = 0.0
	var nz: float = rng.randf() * 2.0 - 1.0
	if kick_t >= 0.0:
		var f: float = 42.0 + 108.0 * exp(-kick_t * 30.0)
		kick_ph += f * dt
		s += sin(kick_ph * TAU) * exp(-kick_t * 12.0) * 0.8
		kick_t += dt
		if kick_t > 0.35:
			kick_t = -1.0
	if hat_t >= 0.0:
		s += (nz - noise_prev) * exp(-hat_t * 70.0) * 0.12
		hat_t += dt
		if hat_t > 0.1:
			hat_t = -1.0
	if snare_t >= 0.0:
		s += nz * exp(-snare_t * 24.0) * 0.18
		snare_t += dt
		if snare_t > 0.2:
			snare_t = -1.0
	if bass_t >= 0.0:
		bass_ph = fmod(bass_ph + bass_f * dt, 1.0)
		var env: float = clampf(1.0 - bass_t / maxf(0.05, bass_d), 0.0, 1.0)
		s += (4.0 * absf(bass_ph - 0.5) - 1.0) * env * 0.3
		bass_t += dt
		if bass_t > bass_d:
			bass_t = -1.0
	if arp_t >= 0.0:
		arp_ph = fmod(arp_ph + arp_f * dt, 1.0)
		s += (1.0 if arp_ph < 0.5 else -1.0) * exp(-arp_t * 18.0) * 0.04
		arp_t += dt
		if arp_t > 0.2:
			arp_t = -1.0
	if click_t >= 0.0:
		click_ph = fmod(click_ph + click_f * dt, 1.0)
		s += (1.0 if click_ph < 0.5 else -1.0) * exp(-click_t * 50.0) * 0.12
		click_t += dt
		if click_t > 0.08:
			click_t = -1.0
	noise_prev = nz
	return clampf(s, -1.0, 1.0)

func _pump_audio() -> void:
	if gen_pb == null:
		return
	var target: float = song_time + 0.06
	if audio_pos < song_time - 0.3 or audio_pos > song_time + 0.6:
		audio_pos = song_time
	var avail: int = gen_pb.get_frames_available()
	var n: int = 0
	while avail > 0 and audio_pos < target and n < 1500:
		var v: float = _synth_sample()
		gen_pb.push_frame(Vector2(v, v))
		audio_pos += 1.0 / MIX_RATE
		avail -= 1
		n += 1

# ---------------------------------------------------------------- clock + rounds
func _reset_title() -> void:
	phase = "title"
	grid_t0 = 0.6
	grid_spb = 60.0 / float(bpms[0])
	last_k = -1
	aud_last_k = -9999
	aud_last_h = -9999

func _song_now() -> float:
	return song_time

func _nearest_beat(t: float) -> Dictionary:
	var k: int = int(round((t - grid_t0) / grid_spb))
	return {"k": k, "bt": grid_t0 + float(k) * grid_spb}

func _beat_phase(t: float) -> float:
	var x: float = (t - grid_t0) / grid_spb
	return x - floor(x)

func _new_order() -> Dictionary:
	var lo: int = int(chops_min[round_i])
	var hi: int = maxi(lo, int(chops_max[round_i]))
	return {"kind": rng.randi() % maxi(1, kinds.size()), "chops": lo + rng.randi() % (hi - lo + 1)}

func _clear_tickets_and_dishes() -> void:
	for i in range(n_lanes):
		var t: Ticket = lane_ticket[i] as Ticket
		if t != null and t.node != null:
			t.node.queue_free()
		lane_ticket[i] = null
		(board_items[i] as MeshInstance3D).visible = false
	for t2 in retiring:
		var rt: Ticket = t2 as Ticket
		if rt.node != null:
			rt.node.queue_free()
	retiring.clear()
	for d in dishes:
		_remove_dish(d as Dish)
	dishes.clear()

func _start_round(r: int) -> void:
	round_i = r
	phase = "countin"
	served = 0
	clear_t = 0.0
	_clear_tickets_and_dishes()
	grid_spb = 60.0 / float(bpms[r])
	grid_t0 = song_time + 0.55
	last_k = -1
	aud_last_k = -9999
	aud_last_h = -9999
	last_spawn_k = -99
	queue.clear()
	for i in range(int(quota[r])):
		queue.append(_new_order())
	_retune_actors()
	_pop_big("ROUND %d" % (r + 1), Color("#fde047"))
	if r == 0:
		_bark("guide_party_start")
	elif r == n_rounds - 1:
		_bark("race_final_lap")
	else:
		_bark("race_go")

func _reset_all() -> void:
	rng.seed = int(P.get("seed", 20260607))
	ticket_serial = 0
	score = 0
	combo = 0
	best_combo = 0
	mult = 1
	lives = max_lives
	perfects = 0
	goods = 0
	misses = 0
	grade_text = "Ready"
	grade_info = ""
	shake = 0.0
	for g in gifts:
		(g as Node3D).queue_free()
	gifts.clear()
	if trophy_node != null:
		trophy_node.queue_free()
		trophy_node = null
	_start_round(0)

func _retune_actors() -> void:
	for a in [p1, p2]:
		var ac: Actor = a as Actor
		if ac != null and ac.anim != null:
			var nm: String = _anim_name(ac.anim, "idle")
			if nm != "":
				var d: float = maxf(0.2, ac.anim.get_animation(nm).length)
				ac.anim.speed_scale = d / (grid_spb * 2.0)

# ---------------------------------------------------------------- tickets
func _ticket_kind_name(k: int) -> String:
	if k >= 0 and k < kinds.size():
		return str((kinds[k] as Dictionary).get("name", "Dish"))
	return "Dish"

func _ticket_kind_color(k: int) -> Color:
	if k >= 0 and k < kinds.size():
		return Color(str((kinds[k] as Dictionary).get("color", "#ffffff")))
	return Color.WHITE

func _spawn_ticket(lane: int, order: Dictionary) -> void:
	var t: Ticket = Ticket.new()
	ticket_serial += 1
	t.id = ticket_serial
	t.lane = lane
	t.kind = int(order["kind"])
	t.chops = int(order["chops"])
	t.patience = float(patience_beats[round_i]) * grid_spb
	t.ttl = t.patience
	t.node = Node3D.new()
	cam.add_child(t.node)
	t.node.position = Vector3((float(lane) - float(n_lanes - 1) * 0.5) * 2.15, 2.4, -9.0)
	t.node.scale = Vector3(0.01, 0.01, 0.01)
	var q: QuadMesh = QuadMesh.new()
	q.size = Vector2(1.8, 1.45)
	_add_mesh(t.node, q, _unshaded(Color("#fff7e0")), Vector3.ZERO)
	var strip: QuadMesh = QuadMesh.new()
	strip.size = Vector2(1.8, 0.3)
	var sm: MeshInstance3D = _add_mesh(t.node, strip, _unshaded(_lane_color(lane)), Vector3(0, 0.575, 0.005))
	sm.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var lh: Label3D = Label3D.new()
	lh.text = "ORDER #%d  LANE %d" % [t.id, lane + 1]
	lh.font_size = 40
	lh.pixel_size = 0.0042
	lh.modulate = Color.WHITE
	lh.position = Vector3(0, 0.575, 0.01)
	t.node.add_child(lh)
	t.label_a = Label3D.new()
	t.label_a.font_size = 44
	t.label_a.pixel_size = 0.0042
	t.label_a.modulate = Color("#7c2d12")
	t.label_a.position = Vector3(0, 0.2, 0.01)
	t.node.add_child(t.label_a)
	t.label_b = Label3D.new()
	t.label_b.font_size = 36
	t.label_b.pixel_size = 0.0042
	t.label_b.modulate = Color("#9a3412")
	t.label_b.position = Vector3(0, -0.15, 0.01)
	t.node.add_child(t.label_b)
	var bar_q: QuadMesh = QuadMesh.new()
	bar_q.size = Vector2(1.5, 0.16)
	t.bar = _add_mesh(t.node, bar_q, _unshaded(Color("#22c55e")), Vector3(0, -0.52, 0.01))
	lane_ticket[lane] = t
	var it: MeshInstance3D = board_items[lane]
	(it.material_override as StandardMaterial3D).albedo_color = _ticket_kind_color(t.kind)
	it.visible = true
	it.scale = Vector3.ONE
	_draw_ticket(t)
	_pop_text("NEW ORDER", Vector3(board_x + 0.2, 2.6, float(lane_z[lane])), Color.WHITE)

func _draw_ticket(t: Ticket) -> void:
	t.label_a.text = _ticket_kind_name(t.kind)
	var info: String = "CHOP %d / %d" % [t.done, t.chops]
	if t.state == "flying":
		info = "ON THE WAY!"
	elif t.state == "expired":
		info = "TOO SLOW"
	elif t.state == "served":
		info = "SERVED!"
	elif t.state == "clear":
		info = "ORDER CLOSED"
	t.label_b.text = info
	var frac: float = clampf(t.ttl / t.patience, 0.0, 1.0)
	t.bar.scale = Vector3(maxf(0.05, frac), 1.0, 1.0)
	t.bar.position.x = -0.75 * (1.0 - maxf(0.05, frac))
	var bc: Color = Color("#22c55e") if frac > 0.5 else (Color("#facc15") if frac > 0.25 else Color("#ef4444"))
	(t.bar.material_override as StandardMaterial3D).albedo_color = bc
	t.sig = _ticket_sig(t)

func _ticket_sig(t: Ticket) -> String:
	return "%s%d:%d" % [t.state, t.done, int(round(clampf(t.ttl / t.patience, 0.0, 1.0) * 24.0))]

func _retire_ticket(t: Ticket, mode: String) -> void:
	t.fx_mode = mode
	t.fx_t = 0.0
	t.state = "expired" if mode == "expired" else ("served" if mode == "served" else "clear")
	if lane_ticket[t.lane] == t:
		lane_ticket[t.lane] = null
	(board_items[t.lane] as MeshInstance3D).visible = false
	_draw_ticket(t)
	retiring.append(t)

func _update_tickets(dt: float, cdt: float) -> void:
	for i in range(n_lanes):
		var t: Ticket = lane_ticket[i] as Ticket
		if t == null:
			continue
		t.age += dt
		var s: float = _lerpf(0.01, 1.1, t.age / 0.3) if t.age < 0.3 else _lerpf(1.1, 1.0, minf(1.0, (t.age - 0.3) / 0.15))
		t.node.scale = Vector3(s, s, s)
		var wob: float = sin(song_time * 30.0) * 0.03 if t.ttl / t.patience < 0.25 else 0.0
		t.node.rotation.z = sin(song_time * 1.7 + float(i)) * 0.03 + wob
		if phase == "play" and t.state == "prep":
			t.ttl -= cdt
			if t.ttl <= 0.0:
				_on_expire(t)
				continue
		if _ticket_sig(t) != t.sig:
			_draw_ticket(t)
	for j in range(retiring.size() - 1, -1, -1):
		var rt: Ticket = retiring[j] as Ticket
		rt.fx_t += dt
		var k: float = rt.fx_t / 0.7
		if k >= 1.0:
			rt.node.queue_free()
			retiring.remove_at(j)
			continue
		if rt.fx_mode == "expired":
			rt.node.position.y -= dt * (1.0 + k * 6.0)
			rt.node.rotation.z += dt * 2.0
		else:
			rt.node.position.y += dt * 4.0 * (1.0 + k)
			rt.node.rotation.z += dt * 3.0
			var s2: float = maxf(0.01, 1.0 - k * 0.6)
			rt.node.scale = Vector3(s2, s2, s2)
	for i2 in range(slips.size()):
		(slips[i2] as Node3D).visible = i2 < queue.size()

# ---------------------------------------------------------------- judging + scoring
func _lane_of(z: float, rad: float) -> int:
	var best: int = -1
	var bd: float = rad
	for i in range(n_lanes):
		var d: float = absf(z - float(lane_z[i]))
		if d <= bd:
			bd = d
			best = i
	return best

func _recompute_mult() -> void:
	var m: int = mini(max_mult, 1 + int(float(combo) / float(combo_step)))
	if m > mult:
		_snd("coin")
		_pop_big("x%d COMBO!" % m, Color("#f9a8d4"))
		shake = maxf(shake, 0.25)
		if m == 3:
			_bark("race_boost")
		if m == max_mult:
			_bark("guide_celebrate")
	mult = m

func _break_combo() -> void:
	if combo > 0:
		combo = 0
		mult = 1

func _award(grade: String, base: int, pos: Vector3) -> int:
	combo += 1
	if combo > best_combo:
		best_combo = combo
	_recompute_mult()
	var pts: int = base * mult
	score += pts
	if grade == "perfect":
		perfects += 1
		grade_text = "PERFECT"
	else:
		goods += 1
		grade_text = "GOOD"
	grade_info = "+%d" % pts
	_pop_text(("PERFECT +%d" if grade == "perfect" else "GOOD +%d") % pts, Vector3(pos.x, 2.9, pos.z), Color("#fde047") if grade == "perfect" else Color("#86efac"))
	if combo == 12 or combo == 25 or combo == 40:
		_bark("golf_nice_putt")
	return pts

func _miss_fx(pos: Vector3, text: String) -> void:
	_break_combo()
	misses += 1
	grade_text = "MISS"
	grade_info = text
	_snd("bump")
	_pop_text(text, Vector3(pos.x, 2.9, pos.z), Color("#fca5a5"))
	shake = maxf(shake, 0.12)

func _kick(a: Actor, s: float, h: float) -> void:
	a.sqz_v -= s
	if h > 0.0:
		a.hop_v = maxf(a.hop_v, h)

func _score_cfg(key: String, dflt: int) -> int:
	var sc: Dictionary = P.get("score", {})
	return int(sc.get(key, dflt))

func _p1_action() -> void:
	var t: float = _song_now() - latency_ms / 1000.0
	if phase == "title":
		_start_round(0)
		return
	if phase == "won" or phase == "lost":
		if restart_lock <= 0.0:
			_reset_all()
		return
	_kick(p1, 2.5, 1.4)
	p1.chop = 1.0
	if phase != "play":
		return
	var lane: int = _lane_of(p1.z, 1.45)
	var tk: Ticket = null
	if lane >= 0:
		tk = lane_ticket[lane] as Ticket
	var nb: Dictionary = _nearest_beat(t)
	var bt: float = float(nb["bt"])
	var off: float = absf(t - bt) * 1000.0
	if tk == null or tk.state != "prep":
		_miss_fx(Vector3(p1.x, 0, p1.z), "NO ORDER")
		return
	if tk.last_chop_k == int(nb["k"]):
		_miss_fx(Vector3(p1.x, 0, p1.z), "ONE PER BEAT")
		return
	var grade: String = "perfect" if off <= perfect_ms else ("good" if off <= good_ms else "miss")
	if grade == "miss":
		_miss_fx(Vector3(p1.x, 0, p1.z), "TOO EARLY" if t < bt else "TOO LATE")
		return
	tk.last_chop_k = int(nb["k"])
	tk.done += 1
	_award(grade, _score_cfg("chopPerfect", 50) if grade == "perfect" else _score_cfg("chopGood", 20), Vector3(board_x, 0, float(lane_z[lane])))
	_snd("stomp")
	var it: MeshInstance3D = board_items[lane]
	var sc: float = maxf(0.35, 1.0 - float(tk.done) / float(tk.chops) * 0.55)
	it.scale = Vector3(sc, sc, sc)
	_burst(Vector3(board_x, 1.3, float(lane_z[lane])), 10, _ticket_kind_color(tk.kind), 3.2, 4.5, 0.7)
	_ring_fx(board_x, float(lane_z[lane]), Color("#fde047") if grade == "perfect" else Color("#86efac"), 0.6, 2.0, 0.4, 0.8)
	shake = maxf(shake, 0.16 if grade == "perfect" else 0.08)
	_draw_ticket(tk)
	if tk.done >= tk.chops:
		_launch_dish(tk, int(nb["k"]))

func _make_dish_node(kind: int) -> Node3D:
	var g: Node3D = Node3D.new()
	var base_c: Color = _ticket_kind_color(kind)
	_add_mesh(g, _cyl(0.52, 0.42, 0.09), _mat(Color.WHITE, 0.3), Vector3.ZERO)
	var id: String = "salad"
	if kind >= 0 and kind < kinds.size():
		id = str((kinds[kind] as Dictionary).get("id", "salad"))
	if id == "soup":
		_add_mesh(g, _cyl(0.34, 0.3, 0.3), _mat(Color("#f97316"), 0.35), Vector3(0, 0.2, 0))
	elif id == "burger":
		_add_mesh(g, _cyl(0.34, 0.34, 0.1), _mat(Color("#d9953b")), Vector3(0, 0.1, 0))
		_add_mesh(g, _cyl(0.38, 0.38, 0.05), _mat(Color("#4ade80")), Vector3(0, 0.19, 0))
		_add_mesh(g, _cyl(0.34, 0.34, 0.12), _mat(Color("#6b3a1e")), Vector3(0, 0.27, 0))
		_add_mesh(g, _sphere(0.34), _mat(Color("#d9953b")), Vector3(0, 0.3, 0)).scale = Vector3(1, 0.6, 1)
	elif id == "cake":
		_add_mesh(g, _cyl(0.34, 0.38, 0.34), _mat(Color("#f9a8d4"), 0.5), Vector3(0, 0.2, 0))
		_add_mesh(g, _sphere(0.13), _mat(Color("#ef4444")), Vector3(0, 0.5, 0))
	else:
		for i in range(6):
			var a: float = float(i) / 6.0 * TAU
			_add_mesh(g, _sphere(0.16), _mat(Color("#4ade80"), 0.6), Vector3(cos(a) * 0.22, 0.14, sin(a) * 0.22))
		_add_mesh(g, _sphere(0.16), _mat(base_c, 0.5), Vector3(0.12, 0.34, 0.05))
	g.scale = Vector3(1.1, 1.1, 1.1)
	return g

func _launch_dish(tk: Ticket, k: int) -> void:
	var d: Dish = Dish.new()
	d.ticket = tk
	d.lane = tk.lane
	d.kind = tk.kind
	d.t_launch = _song_now()
	d.t_land = grid_t0 + float(k + flight_beats) * grid_spb
	d.node = _make_dish_node(tk.kind)
	add_child(d.node)
	d.node.position = Vector3(board_x, 1.5, float(lane_z[tk.lane]))
	d.ring = _add_ring(_lane_color(tk.lane), 0.9)
	d.ring.position = Vector3(land_x, 0.07, float(lane_z[tk.lane]))
	d.from_pos = d.node.position
	dishes.append(d)
	tk.state = "flying"
	(board_items[tk.lane] as MeshInstance3D).visible = false
	_draw_ticket(tk)
	_snd("jump")
	_play_once(p1, "jump")
	_kick(p1, 3.0, 2.4)

func _remove_dish(d: Dish) -> void:
	if d.node != null:
		d.node.queue_free()
		d.node = null
	if d.ring != null:
		d.ring.queue_free()
		d.ring = null

func _p2_action() -> void:
	var t: float = _song_now() - latency_ms / 1000.0
	if phase == "title":
		_start_round(0)
		return
	if phase == "won" or phase == "lost":
		if restart_lock <= 0.0:
			_reset_all()
		return
	_kick(p2, 2.5, 1.6)
	p2.chop = 1.0
	_play_once(p2, "jump")
	if phase != "play":
		return
	var best: Dish = null
	var bd: float = 0.3
	for dd in dishes:
		var d: Dish = dd as Dish
		if d.state != "fly":
			continue
		var df: float = absf(t - d.t_land)
		if df < bd:
			bd = df
			best = d
	var ppos: Vector3 = Vector3(p2.x, 0, p2.z)
	if best == null:
		_miss_fx(ppos, "NOTHING TO CATCH")
		return
	var lane: int = _lane_of(p2.z, catch_radius)
	if lane != best.lane:
		_miss_fx(ppos, "WRONG LANE")
		return
	var off: float = bd * 1000.0
	if off > good_ms:
		_miss_fx(ppos, "TOO EARLY" if t < best.t_land else "TOO LATE")
		return
	var grade: String = "perfect" if off <= perfect_ms else "good"
	best.state = "toPad"
	best.u2 = 0.0
	best.from_pos = best.node.position
	if best.ring != null:
		best.ring.queue_free()
		best.ring = null
	var tk: Ticket = best.ticket
	var frac: float = clampf(tk.ttl / tk.patience, 0.0, 1.0)
	var base: int = (_score_cfg("platePerfect", 200) if grade == "perfect" else _score_cfg("plateGood", 100))
	base += int(round(float(_score_cfg("timeBonusMax", 150)) * frac * (1.0 if grade == "perfect" else 0.5)))
	_award(grade, base, ppos)
	served += 1
	_snd("stomp")
	_burst(Vector3(p2.x, 2.2, p2.z), 18, Color("#fde047"), 4.0, 5.0, 0.9)
	_ring_fx(p2.x, p2.z, Color("#67e8f9"), 0.6, 2.4, 0.45, 0.85)
	_kick(p2, 4.0, 3.2)
	shake = maxf(shake, 0.22)
	_retire_ticket(tk, "served")
	pop_light.light_energy = 3.0

func _update_dishes(dt: float) -> void:
	var now: float = _song_now()
	for i in range(dishes.size() - 1, -1, -1):
		var d: Dish = dishes[i] as Dish
		var m: Node3D = d.node
		if d.state == "fly":
			var span: float = maxf(0.2, d.t_land - d.t_launch)
			var uu: float = clampf((now - d.t_launch) / span, 0.0, 1.0)
			var tx: float = _lerpf(board_x, land_x, uu)
			if uu > 0.8:
				tx += (p2.x - land_x) * ((uu - 0.8) / 0.2) * 0.8
			m.position = Vector3(tx, _lerpf(1.5, 2.2, uu) + 4.0 * 2.3 * uu * (1.0 - uu), float(lane_z[d.lane]))
			m.rotation.y += dt * 9.0
			m.rotation.x = sin(uu * PI * 2.0) * 0.35
			if d.ring != null:
				var rs: float = 1.0 + (1.0 - uu) * 2.2
				d.ring.scale = Vector3(rs, 0.05, rs)
				var rm: StandardMaterial3D = d.ring.material_override as StandardMaterial3D
				var lc: Color = _lane_color(d.lane)
				rm.albedo_color = Color(lc.r, lc.g, lc.b, 0.35 + 0.6 * uu)
			if now > d.t_land + good_ms / 1000.0:
				d.state = "fall"
				d.vy = 0.0
				if d.ring != null:
					d.ring.queue_free()
					d.ring = null
				var tk: Ticket = d.ticket
				tk.state = "prep"
				tk.done = 0
				tk.ttl = maxf(1.5, tk.ttl - 0.12 * tk.patience)
				tk.last_chop_k = -99
				var bi: MeshInstance3D = board_items[tk.lane]
				bi.visible = true
				bi.scale = Vector3.ONE
				_draw_ticket(tk)
				_miss_fx(m.position, "DROPPED!")
		elif d.state == "fall":
			d.vy -= 20.0 * dt
			m.position.y += d.vy * dt
			m.rotation.x += dt * 5.0
			if m.position.y <= 0.15:
				_snd("bump")
				_burst(Vector3(m.position.x, 0.2, m.position.z), 18, _ticket_kind_color(d.kind), 3.0, 3.0, 0.7)
				d.state = "dead"
				d.timer = 0.0
				m.scale = Vector3(1.5, 0.4, 1.5)
		elif d.state == "toPad":
			d.u2 += dt / 0.4
			var u: float = minf(1.0, d.u2)
			m.position = Vector3(_lerpf(d.from_pos.x, pad_x, u), _lerpf(d.from_pos.y, 1.15, u) + sin(u * PI) * 1.4, _lerpf(d.from_pos.z, float(lane_z[d.lane]), u))
			m.rotation.y += dt * 8.0
			m.rotation.x *= 0.9
			if u >= 1.0:
				d.state = "shown"
				d.timer = 0.0
				m.rotation = Vector3.ZERO
				_snd("coin")
				pad_glow[d.lane] = 1.0
				pop_light.light_energy = 3.5
				_burst(Vector3(pad_x, 1.4, float(lane_z[d.lane])), 14, Color("#fde047"), 3.0, 5.0, 0.9)
				_ring_fx(pad_x, float(lane_z[d.lane]), Color("#fde047"), 0.5, 2.2, 0.5, 0.8)
		elif d.state == "shown":
			d.timer += dt
			m.rotation.y += dt * 2.5
			m.position.y = 1.15 + sin(d.timer * 6.0) * 0.04
			var k: float = d.timer / 1.1
			if k > 0.75:
				var s: float = 1.1 * (1.0 - (k - 0.75) / 0.25 * 0.9)
				m.scale = Vector3(s, s, s)
			if k >= 1.0:
				_remove_dish(d)
				dishes.remove_at(i)
		elif d.state == "dead":
			d.timer += dt
			if d.timer > 0.7:
				_remove_dish(d)
				dishes.remove_at(i)

func _on_expire(t: Ticket) -> void:
	lives -= 1
	_break_combo()
	grade_text = "LATE"
	grade_info = "order expired"
	_snd("bank")
	shake = 0.5
	_pop_text("ORDER EXPIRED", Vector3(board_x + 0.3, 3.2, float(lane_z[t.lane])), Color("#fca5a5"))
	_burst(Vector3(board_x, 1.6, float(lane_z[t.lane])), 16, Color("#ef4444"), 3.0, 4.0, 0.8)
	queue.append(_new_order())
	_retire_ticket(t, "expired")
	if lives <= 0:
		_end_game(false)

func _spawn_gift(i: int) -> void:
	var zs: Array = [-4.3, -1.4, 1.4, 4.3, 0.0]
	var z: float = float(zs[i % 5])
	var fb: Node3D = Node3D.new()
	_add_box(fb, Vector3(0.8, 0.8, 0.8), _mat(Color("#ec4899")), Vector3(0, 0.4, 0))
	_add_box(fb, Vector3(0.85, 0.85, 0.16), _mat(Color("#fde047")), Vector3(0, 0.4, 0), false)
	var g: Node3D = _place_prop("party_gift_box", 0.8, Vector3(pad_x + 0.9, 0.99, z), 0.4 * float(i), fb)
	g.scale = Vector3(0.01, 0.01, 0.01)
	g.set_meta("t", 0.0)
	gifts.append(g)
	_burst(Vector3(pad_x + 0.9, 1.4, z), 24, Color.WHITE, 4.0, 6.0, 1.1, true)

func _check_round_clear(dt: float) -> void:
	if phase == "play" and served >= int(quota[round_i]):
		var flying: bool = false
		for dd in dishes:
			if (dd as Dish).state == "fly":
				flying = true
		if not flying:
			phase = "clear"
			clear_t = 0.0
			var bonus: int = _score_cfg("roundBonus", 500) * mult
			score += bonus
			_snd("victory")
			_bark("guide_celebrate")
			_pop_big("ROUND CLEAR! +%d" % bonus, Color("#86efac"))
			_confetti(60, -8.0, 8.0, 8.0)
			_play_once(p1, "jump")
			_play_once(p2, "wave")
			_spawn_gift(round_i)
			if wheel_anim != null:
				_play_anim(wheel_anim, "activate", 0.0)
			for i in range(n_lanes):
				if lane_ticket[i] != null:
					_retire_ticket(lane_ticket[i] as Ticket, "clear")
	elif phase == "clear":
		clear_t += dt
		if clear_t > 3.0:
			if round_i + 1 >= n_rounds:
				_end_game(true)
			else:
				_start_round(round_i + 1)

func _end_game(win: bool) -> void:
	phase = "won" if win else "lost"
	end_t = 0.0
	restart_lock = 1.2
	for i in range(n_lanes):
		if lane_ticket[i] != null:
			_retire_ticket(lane_ticket[i] as Ticket, "clear")
	for d in dishes:
		_remove_dish(d as Dish)
	dishes.clear()
	if win:
		_snd("victory")
		_bark("guide_party_win", true)
		_pop_big("YOU WIN!", Color("#fde047"))
		_confetti(150, -10.0, 10.0, 9.0)
		var fb: Node3D = Node3D.new()
		var gold: StandardMaterial3D = _mat(Color("#facc15"), 0.25)
		gold.metallic = 0.8
		_add_mesh(fb, _cyl(0.6, 0.35, 0.8), gold, Vector3(0, 1.0, 0))
		_add_mesh(fb, _cyl(0.12, 0.12, 0.5), gold, Vector3(0, 0.45, 0))
		_add_mesh(fb, _cyl(0.5, 0.6, 0.2), gold, Vector3(0, 0.1, 0))
		trophy_node = _place_prop("party_trophy_cup", 2.8, Vector3(0, -3, 0), 0.0, fb)
		if wheel_anim != null:
			_play_anim(wheel_anim, "activate", 0.0)
		_play_once(p1, "jump")
		_play_once(p2, "wave")
	else:
		_snd("bank")
		_bark("race_win_ai", true)
		_pop_big("KITCHEN CLOSED", Color("#fca5a5"))

func _try_spawn(k: int) -> void:
	if phase != "play" or queue.is_empty():
		return
	if k - last_spawn_k < spawn_gap:
		return
	var active: int = 0
	var free_lanes: Array = []
	for i in range(n_lanes):
		if lane_ticket[i] != null:
			active += 1
		else:
			free_lanes.append(i)
	if active >= int(max_active[round_i]) or free_lanes.is_empty():
		return
	var lane: int = int(free_lanes[rng.randi() % free_lanes.size()])
	var order: Dictionary = queue.pop_front() as Dictionary
	_spawn_ticket(lane, order)
	last_spawn_k = k

func _on_beat(k: int) -> void:
	beat_pulse = 1.0
	wave_t = 0.0
	_ring_fx(0.0, 0.0, Color.WHITE, 0.5, 13.0, 0.9, 0.28)
	for i in range(4):
		var dm: StandardMaterial3D = (dots[i] as MeshInstance3D).material_override as StandardMaterial3D
		dm.albedo_color = Color(1, 1, 1, 0.3)
	var q: int = ((k % 4) + 4) % 4
	var dq: MeshInstance3D = dots[q]
	(dq.material_override as StandardMaterial3D).albedo_color = Color(1, 1, 1, 1.0)
	dq.scale = Vector3(1.6, 1.6, 1.6)
	p1.sqz_v += 1.2
	p2.sqz_v += 1.2
	if rng.randf() < 0.6:
		_emit(Vector3(-10.0 + (rng.randf() - 0.5) * 0.4, 1.0, -1.4), Vector3(rng.randf() - 0.5, 3.0 + rng.randf() * 2.0, rng.randf() - 0.5), Color("#fdba74"), 0.8, 2.0, 0.0)
	if phase == "countin":
		if k >= 0 and k < count_in:
			_pop_big(str(count_in - k), Color.WHITE if k == 0 else Color("#fde68a"))
			_snd("putt")
		if k >= count_in:
			phase = "play"
			_pop_big("COOK!", Color("#86efac"))
			_play_once(p1, "jump")
			_kick(p1, 3.0, 3.2)
	if phase == "play":
		_try_spawn(k)

# ---------------------------------------------------------------- AI partner (P2)
func _ai_think() -> Vector2:
	var d: Dish = null
	for dd in dishes:
		var x: Dish = dd as Dish
		if x.state == "fly" and (d == null or x.t_land < d.t_land):
			d = x
	var tz: float = float(lane_z[1 % n_lanes])
	if d != null:
		tz = float(lane_z[d.lane])
		if d.ai_press < 0.0:
			var sign_v: float = -1.0 if ai_rng.randf() < 0.5 else 1.0
			var jit: float = 0.0
			if ai_rng.randf() < ai_perfect_rate:
				jit = (ai_rng.randf() * 2.0 - 1.0) * ai_jitter_ms
			else:
				jit = sign_v * (perfect_ms + 8.0 + ai_rng.randf() * maxf(1.0, ai_wobble_ms - perfect_ms - 8.0))
			d.ai_press = d.t_land + jit / 1000.0
	else:
		var best: Ticket = null
		for i in range(n_lanes):
			var t: Ticket = lane_ticket[i] as Ticket
			if t != null and t.state == "prep":
				if best == null or float(t.done) / float(t.chops) > float(best.done) / float(best.chops):
					best = t
		var cl: int = _lane_of(p1.z, 1.6)
		if best != null and (cl < 0 or lane_ticket[cl] == null or best.done > 0):
			tz = float(lane_z[best.lane])
		elif cl >= 0:
			tz = float(lane_z[cl])
		else:
			tz = p1.z * 0.8
	var tx: float = (cow_x0 + cow_x1) * 0.5 + sin(song_time * 1.3) * 0.5
	var dz: float = tz - p2.z
	var dx: float = tx - p2.x
	var mvx: float = clampf(dx * 3.0, -1.0, 1.0) * 0.5
	var mvz: float = clampf(dz * 4.0, -1.0, 1.0)
	if d != null and d.ai_press >= 0.0 and not d.ai_done and _song_now() >= d.ai_press and absf(dz) < catch_radius * 0.7:
		d.ai_done = true
		_p2_action()
	return Vector2(mvx * ai_speed_scale, mvz * ai_speed_scale)

# ---------------------------------------------------------------- input
func _key(k: Key) -> bool:
	return Input.is_physical_key_pressed(k)

func _human_p2_seen() -> void:
	if not human_p2:
		human_p2 = true
		if ai_helper:
			ai_helper = false
			_bark("guide_coop_join")
			_pop_text("P2 JOINED!", Vector3(p2.x, 3.3, p2.z), Color("#67e8f9"))

func _read_axis(pad: int) -> Vector2:
	var v: Vector2 = Vector2.ZERO
	var pads: Array = Input.get_connected_joypads()
	if pad < pads.size():
		var id: int = int(pads[pad])
		var ax: float = Input.get_joy_axis(id, JOY_AXIS_LEFT_X)
		var az: float = Input.get_joy_axis(id, JOY_AXIS_LEFT_Y)
		if absf(ax) > 0.2:
			v.x = ax
		if absf(az) > 0.2:
			v.y = az
	return v

func _pad_a(pad: int) -> bool:
	var pads: Array = Input.get_connected_joypads()
	if pad < pads.size():
		return Input.is_joy_button_pressed(int(pads[pad]), JOY_BUTTON_A)
	return false

func _poll_input() -> Array:
	var i1: Vector2 = Vector2.ZERO
	var i2: Vector2 = Vector2.ZERO
	if _key(KEY_A):
		i1.x -= 1.0
	if _key(KEY_D):
		i1.x += 1.0
	if _key(KEY_W):
		i1.y -= 1.0
	if _key(KEY_S):
		i1.y += 1.0
	if InputMap.has_action("move_left") and Input.is_action_pressed("move_left"):
		i1.x -= 1.0
	if InputMap.has_action("move_right") and Input.is_action_pressed("move_right"):
		i1.x += 1.0
	if InputMap.has_action("move_forward") and Input.is_action_pressed("move_forward"):
		i1.y -= 1.0
	if InputMap.has_action("move_back") and Input.is_action_pressed("move_back"):
		i1.y += 1.0
	if _key(KEY_LEFT):
		i2.x -= 1.0
	if _key(KEY_RIGHT):
		i2.x += 1.0
	if _key(KEY_UP):
		i2.y -= 1.0
	if _key(KEY_DOWN):
		i2.y += 1.0
	if i2 != Vector2.ZERO:
		_human_p2_seen()
	i1 += _read_axis(0)
	var a2: Vector2 = _read_axis(1)
	if a2 != Vector2.ZERO:
		_human_p2_seen()
	i2 += a2
	var space: bool = _key(KEY_SPACE) or _pad_a(0)
	if InputMap.has_action("jump") and Input.is_action_pressed("jump"):
		space = true
	var enter: bool = _key(KEY_ENTER) or _key(KEY_KP_ENTER) or _pad_a(1)
	var rk: bool = _key(KEY_R)
	var hk: bool = _key(KEY_H)
	if space and not prev_space:
		_p1_action()
	if enter and not prev_enter:
		if phase != "title":
			_human_p2_seen()
		_p2_action()
	if rk and not prev_r:
		_reset_all()
	if hk and not prev_h:
		ai_helper = not ai_helper
		if ai_helper:
			human_p2 = false
		_pop_text("AI partner " + ("ON" if ai_helper else "OFF"), Vector3(p2.x, 3.3, p2.z), Color.WHITE)
	prev_space = space
	prev_enter = enter
	prev_r = rk
	prev_h = hk
	return [i1.limit_length(1.0), i2.limit_length(1.0)]

# ---------------------------------------------------------------- actors update
func _play_once(a: Actor, want: String) -> void:
	if a == null or a.anim == null:
		return
	var nm: String = _anim_name(a.anim, want)
	if nm == "":
		return
	a.anim.play(nm, 0.06)
	a.cur = want
	a.once_until = song_time + minf(1.2, a.anim.get_animation(nm).length)

func _move_actor(a: Actor, inp: Vector2, speed: float, x0: float, x1: float, dt: float) -> void:
	var k: float = minf(1.0, 16.0 * dt)
	a.vx += (inp.x * speed - a.vx) * k
	a.vz += (inp.y * speed - a.vz) * k
	var vy: float = a.body.velocity.y
	if not a.body.is_on_floor():
		vy -= 20.0 * dt
	else:
		vy = -0.5
	a.body.velocity = Vector3(a.vx, vy, a.vz)
	a.body.move_and_slide()
	var p: Vector3 = a.body.position
	p.x = clampf(p.x, x0, x1)
	p.z = clampf(p.z, -4.0, 4.0)
	a.body.position = p
	a.x = p.x
	a.z = p.z
	a.moving = Vector2(a.vx, a.vz).length()
	a.sqz_v += (-220.0 * a.sqz - 14.0 * a.sqz_v) * dt
	a.sqz += a.sqz_v * dt
	a.sqz = clampf(a.sqz, -0.45, 0.45)
	a.hop_v -= 22.0 * dt
	a.hop += a.hop_v * dt
	if a.hop < 0.0:
		a.hop = 0.0
		if a.hop_v < 0.0:
			a.hop_v = 0.0
	a.chop = maxf(0.0, a.chop - dt * 4.0)

var in_move1: Vector2 = Vector2.ZERO
var in_move2: Vector2 = Vector2.ZERO

func _physics_process(delta: float) -> void:
	_move_actor(p1, in_move1, speed_p1, chef_x0, chef_x1, delta)
	_move_actor(p2, in_move2, speed_p2, cow_x0, cow_x1, delta)

func _apply_actor(a: Actor) -> void:
	a.root.position = Vector3(0, -0.9 + a.hop, 0)
	var s: float = a.sqz
	a.sq.scale = Vector3(1.0 - s * 0.5, 1.0 + s, 1.0 - s * 0.5)
	if a.anim != null:
		if song_time >= a.once_until:
			var want: String = "idle"
			if a.moving > 4.8 and _anim_name(a.anim, "run") != "":
				want = "run"
			elif a.moving > 0.6:
				want = "walk"
			if want != a.cur:
				_play_anim(a.anim, want, 0.18)
				a.cur = want
	elif a.fallback != null:
		a.fallback.rotation.z = sin(song_time * 3.0 + (0.0 if a == p1 else 1.5)) * 0.04 + (sin(song_time * 14.0) * 0.06 if a.moving > 0.6 else 0.0)

# ---------------------------------------------------------------- main loop
func _process(delta: float) -> void:
	var dt: float = minf(delta, 0.05)
	var cdt: float = minf(delta, 0.25)
	song_time += cdt
	var k_now: int = int(floor((song_time - grid_t0) / grid_spb))
	var guard: int = 0
	while last_k < k_now and guard < 8:
		last_k += 1
		guard += 1
		if last_k >= 0:
			_on_beat(last_k)
	_pump_audio()
	var inputs: Array = _poll_input()
	in_move1 = inputs[0]
	in_move2 = inputs[1]
	if ai_helper:
		in_move2 = _ai_think()
	_update_tickets(dt, cdt)
	_update_dishes(dt)
	_check_round_clear(dt)
	if restart_lock > 0.0:
		restart_lock -= dt
	if phase == "won":
		end_t += dt
		if rng.randf() < dt * 14.0:
			_confetti(8, -10.0, 10.0, 9.0)
		if trophy_node != null:
			trophy_node.position.y = minf(0.0, trophy_node.position.y + dt * 3.0)
			trophy_node.rotation.y += dt * 1.4
	elif phase == "lost":
		end_t += dt
	_update_visuals(dt)
	_update_hud()

func _update_visuals(dt: float) -> void:
	var ph: float = _beat_phase(song_time)
	beat_pulse = maxf(0.0, beat_pulse - dt * 4.5)
	wave_t += dt
	_apply_actor(p1)
	_apply_actor(p2)
	knife.rotation.x = _lerpf(-0.3, 0.9, p1.chop) + sin(song_time * 2.0) * 0.05
	halo.position = Vector3(p2.x, p2.hop + 2.3 + sin(song_time * 4.0) * 0.05, p2.z)
	var hs: float = 1.0 + beat_pulse * 0.18
	halo.scale = Vector3(hs, hs, hs)
	halo.rotation.y += dt * 2.0
	# feet rings
	var ap: float = 1.0 + (1.0 - ph) * 1.6
	feet_t1.position = Vector3(p1.x, 0.05, p1.z)
	feet_a1.position = Vector3(p1.x, 0.06, p1.z)
	feet_t1.scale = Vector3(1.05, 0.05, 1.05)
	feet_a1.scale = Vector3(ap, 0.05, ap)
	feet_t2.position = Vector3(p2.x, 0.05, p2.z)
	feet_a2.position = Vector3(p2.x, 0.06, p2.z)
	feet_t2.scale = Vector3(1.05, 0.05, 1.05)
	feet_a2.scale = Vector3(ap, 0.05, ap)
	_set_alpha(feet_a1, 0.25 + 0.6 * ph)
	_set_alpha(feet_a2, 0.25 + 0.6 * ph)
	_set_alpha(feet_t1, 0.5 + 0.5 * beat_pulse)
	_set_alpha(feet_t2, 0.5 + 0.5 * beat_pulse)
	for i in range(POOL_RINGS):
		var r: MeshInstance3D = ring_pool[i]
		if not r.visible:
			continue
		ring_t[i] += dt
		var kk: float = ring_t[i] / ring_dur[i]
		if kk >= 1.0:
			r.visible = false
			continue
		var s: float = _lerpf(ring_r0[i], ring_r1[i], 1.0 - pow(1.0 - kk, 2.0))
		r.scale = Vector3(s, 0.05, s)
		_set_alpha(r, ring_op[i] * (1.0 - kk))
	floor_mat.emission_energy_multiplier = beat_pulse * 0.25
	for i in range(n_lanes):
		var rm: StandardMaterial3D = (board_rims[i] as MeshInstance3D).material_override as StandardMaterial3D
		rm.emission_energy_multiplier = 0.35 + beat_pulse * 0.9
		var rl: StandardMaterial3D = rail_mats[i] as StandardMaterial3D
		var lc: Color = _lane_color(i)
		rl.albedo_color = Color(lc.r, lc.g, lc.b, 0.2 + beat_pulse * 0.35)
		pad_glow[i] = maxf(0.0, float(pad_glow[i]) - dt * 2.0)
		var pm: StandardMaterial3D = (pad_nodes[i] as MeshInstance3D).material_override as StandardMaterial3D
		pm.emission_energy_multiplier = 0.15 + float(pad_glow[i]) * 1.2
	for d in dots:
		var dn: MeshInstance3D = d as MeshInstance3D
		var sc: float = maxf(1.0, dn.scale.x - dt * 3.0)
		dn.scale = Vector3(sc, sc, sc)
	stove_light.light_energy = 1.8 + sin(song_time * 17.0) * 0.4 + beat_pulse * 0.8
	pop_light.light_energy = maxf(0.0, pop_light.light_energy - dt * 12.0)
	for g in gifts:
		var gn: Node3D = g as Node3D
		var gt: float = float(gn.get_meta("t")) + dt
		gn.set_meta("t", gt)
		var s2: float = minf(1.0, gt / 0.4)
		var sv: float = maxf(0.01, s2 * (1.0 + 0.15 * sin(s2 * PI)))
		gn.scale = Vector3(sv, sv, sv)
		gn.position.y = 0.99 + absf(sin(song_time * 3.0 + gn.position.z)) * 0.08
		gn.rotation.y += dt * 0.8
	_update_particles(dt)
	_update_pops(dt)
	# camera
	shake = maxf(0.0, shake - dt * 1.6)
	var sh: float = shake * shake * 1.6
	var base: Vector3 = Vector3(0.8 + (p1.x + p2.x) * 0.02 + sin(song_time * 0.4) * 0.15, 9.4 + beat_pulse * 0.06, 12.6 - beat_pulse * 0.08)
	cam.position = base + Vector3((rng.randf() - 0.5) * sh, (rng.randf() - 0.5) * sh, 0.0)
	cam.look_at(Vector3(0.8 + (p1.x + p2.x) * 0.02, 0.4, -0.8))
	cam.fov = 50.0 - beat_pulse * 0.5

func _set_alpha(mi: MeshInstance3D, a: float) -> void:
	var m: StandardMaterial3D = mi.material_override as StandardMaterial3D
	var c: Color = m.albedo_color
	c.a = a
	m.albedo_color = c

var hud_cache: Dictionary = {}

func _set_label(l: Label, s: String) -> void:
	if l == null:
		return
	var key: int = l.get_instance_id()
	if hud_cache.get(key, "") != s:
		hud_cache[key] = s
		l.text = s

func _update_hud() -> void:
	var r: int = round_i
	_set_label(hud_round, "Round %d/%d  -  %d BPM" % [r + 1, n_rounds, int(bpms[r])])
	_set_label(hud_score, "Score %d" % score)
	_set_label(hud_score_sub, "Combo %d  x%d  (best %d)" % [combo, mult, best_combo])
	var main_t: String = "Orders %d/%d   Lives %d/%d" % [served, int(quota[r]), maxi(0, lives), max_lives]
	var line_t: String = grade_text + (("  " + grade_info) if grade_info != "" else "")
	if phase == "title":
		main_t = "Press SPACE to open the kitchen"
		line_t = "Chef chops, cow catches - all on the beat"
	elif phase == "countin":
		line_t = "Get ready... feel the beat"
	elif phase == "won":
		main_t = "YOU WIN! Score %d" % score
		line_t = "Press R to cook again"
	elif phase == "lost":
		main_t = "Kitchen closed! Score %d" % score
		line_t = "Press R to retry"
	_set_label(hud_sub, main_t)
	_set_label(hud_sub_line, line_t)
	_set_label(hud_hint, "P1 Chef: WASD move, SPACE chop on beat  |  P2 Cow: Arrows move, ENTER catch  |  R restart")
	_set_label(hud_hint_ai, "AI partner (cow): " + ("ON - press any P2 key to take over" if ai_helper else "OFF (human P2)") + "  |  H toggles")

## Telemetry snapshot (used by tests / passport bridges).
func get_passport_state() -> Dictionary:
	return {
		"score": score, "combo": combo, "best_combo": best_combo, "multiplier": mult, "round": round_i + 1, "rounds": n_rounds,
		"bpm": int(bpms[round_i]), "phase": phase, "served": served, "lives": lives, "ai_helper": ai_helper,
		"p1": {"x": p1.x, "z": p1.z}, "p2": {"x": p2.x, "z": p2.z}, "time": song_time,
		"won": phase == "won", "lost": phase == "lost",
	}
`;

export function buildGodot(recipe) {
  const r = resolve(recipe);
  const cfg = JSON.stringify({ id: r.id, genre: r.genre, title: r.title, theme: r.theme, params: r.params });
  const lit = cfg.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  const mainGd = GODOT_GD.replace('__CFG_JSON__', () => lit);
  return { mainGd };
}
