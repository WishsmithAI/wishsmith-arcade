// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
// MIT License - Wishsmith
/**
 * Wishsmith Arcade - Wave 10 Dual-Target Kit: potion_alchemy_relay ("Critter Brew Cauldron")
 *
 * Co-op timed alchemy kitchen at dusk. Customer orders pile up on a ticket rail. P1 (wizard, WASD + Space)
 * harvests glowing reagent mushrooms and carries them to the cauldron. P2 (gardener, Arrows + Enter) bounces
 * crystals out of the wishing well, stirs the finished brew and zaps slime gremlins that sneak in to steal
 * ingredients. Four escalating rounds, shared score with a streak multiplier, win / lose + instant retry.
 * A buddy AI plays whichever role has no human input. Same rules and numbers in the web and Godot targets.
 *
 * Exports: buildPassport(recipe), buildWeb(recipe), buildGodot(recipe). Zero imports, pure functions.
 */

const ASSETS = [
  'anim_hero_wizard',
  'anim_hero_gardener',
  'plat_bouncy_mushroom',
  'creature_slime_crystal',
  'anim_cozy_lantern_sway',
  'prop_campfire_cozy',
  'landmark_wishing_well',
  'plat_star_coin',
];

const DEFAULTS = {
  lives: 5,
  comboWindow: 16,
  comboStep: 0.5,
  maxMult: 3,
  perItem: 40,
  freshMax: 60,
  coinValue: 15,
  coinLife: 10,
  zapScore: 25,
  roundBonus: 300,
  timeBonusPerSec: 5,
  sourPenalty: 20,
  sourFlush: 1.6,
  titleAuto: 3.5,
  briefTime: 2.4,
  clearTime: 3.0,
  speeds: { p1: 7.0, p2: 7.4 },
  arena: { x: 9.6, z: 5.6 },
  cauldron: { x: 0, z: -2.4, r: 1.15, dropR: 2.3, stirR: 2.7 },
  well: { x: 7.4, z: 1.0, useR: 2.4, cooldown: 2.2, flight: 0.9 },
  patches: [
    { x: -7.4, z: -3.0, kind: 0 },
    { x: -7.4, z: 0.4, kind: 1 },
    { x: -7.4, z: 3.6, kind: 2 },
  ],
  grabR: 2.0,
  shooR: 1.9,
  zapR: 2.8,
  zapCd: 0.45,
  stirCd: 0.1,
  p1Start: { x: -3.5, z: 2.8 },
  p2Start: { x: 3.5, z: 2.8 },
  kinds: [
    { id: 'ember', name: 'Ember', color: '#fb7185' },
    { id: 'frost', name: 'Frost', color: '#67e8f9' },
    { id: 'moss', name: 'Moss', color: '#a3e635' },
    { id: 'crystal', name: 'Crystal', color: '#f0abfc' },
  ],
  potions: [
    { name: 'Spark Tonic', recipe: [0, 1], color: '#fb7185' },
    { name: 'Mossy Mist', recipe: [2, 2], color: '#a3e635' },
    { name: 'Glow Drops', recipe: [2, 3], color: '#f0abfc' },
    { name: 'Frost Fizz', recipe: [1, 1, 0], color: '#67e8f9' },
    { name: 'Dusk Delight', recipe: [0, 2, 3], color: '#c084fc' },
    { name: 'Starlight Brew', recipe: [1, 2, 3, 3], color: '#fde047' },
    { name: 'Gremlin Gulp', recipe: [0, 0, 1, 2], color: '#fb923c' },
  ],
  rounds: {
    quota: [3, 4, 5, 6],
    time: [75, 80, 85, 90],
    patience: [48, 44, 40, 36],
    maxTickets: [2, 2, 3, 3],
    ticketGap: [8, 6.5, 5.5, 4.5],
    gremlinGap: [16, 12, 9, 7],
    gremlinMax: [1, 1, 2, 2],
    gremlinSpeed: [2.2, 2.6, 3.0, 3.4],
    stirTaps: [3, 4, 4, 5],
    regrow: [2.0, 2.6, 3.0, 3.4],
    pool: [[0, 1, 2], [0, 1, 2, 3], [2, 3, 4, 5], [3, 4, 5, 6]],
  },
  seed: 20260612,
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

/** Resolve recipe -> fully populated, sanitized config (deterministic; tolerates a missing params block). */
function resolve(recipe) {
  const r = recipe || {};
  const p = mergeDeep(DEFAULTS, isObj(r.params) ? r.params : {});
  if (!Array.isArray(p.kinds) || p.kinds.length !== 4) p.kinds = DEFAULTS.kinds;
  if (!Array.isArray(p.patches) || p.patches.length < 1) p.patches = DEFAULTS.patches;
  p.patches = p.patches.slice(0, 4).map((q, i) => ({ x: Number(q.x), z: Number(q.z), kind: Math.max(0, Math.min(2, Number(q.kind != null ? q.kind : i) | 0)) }));
  if (!Array.isArray(p.potions) || p.potions.length < 1) p.potions = DEFAULTS.potions;
  p.potions = p.potions.map((q) => ({
    name: String(q.name || 'Potion'),
    color: String(q.color || '#f0abfc'),
    recipe: (Array.isArray(q.recipe) && q.recipe.length ? q.recipe : [0]).slice(0, 5).map((k) => Math.max(0, Math.min(3, Number(k) | 0))),
  }));
  const rd = Object.assign({}, p.rounds);
  const nr = Math.max(1, Math.min(6, Array.isArray(rd.quota) ? rd.quota.length : 4));
  for (const key of Object.keys(DEFAULTS.rounds)) {
    const src = Array.isArray(rd[key]) && rd[key].length ? rd[key] : DEFAULTS.rounds[key];
    rd[key] = [];
    for (let i = 0; i < nr; i++) rd[key].push(src[Math.min(i, src.length - 1)]);
  }
  rd.pool = rd.pool.map((pl) => {
    const arr = (Array.isArray(pl) && pl.length ? pl : [0]).map((v) => Math.max(0, Math.min(p.potions.length - 1, Number(v) | 0)));
    return arr;
  });
  p.rounds = rd;
  p.seed = Number(p.seed) || DEFAULTS.seed;
  p.assets = ASSETS.slice();
  const theme = mergeDeep({ sky: '#4c1d95', ground: '#166534', accent: '#f0abfc' }, isObj(r.theme) ? r.theme : {});
  return {
    id: String(r.id || 'potion_alchemy_relay'),
    genre: String(r.genre || 'potion_alchemy_relay'),
    title: String(r.title || 'Critter Brew Cauldron'),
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
    allowed_actions: ['move_vector', 'primary_action', 'p2_action', 'reset', 'p1_grab_drop', 'p2_crystal_stir_zap', 'toggle_ai_helper'],
    rollback_supported: false,
  };
}


const WEB_JS = String.raw`// MIT License - Wishsmith
// Critter Brew Cauldron - generated web target (Three.js). Co-op dusk-forest alchemy kitchen.
import * as THREE from './toybox_juice/vendor/three.module.js';
import { GLTFLoader } from './toybox_juice/vendor/GLTFLoader.js';
import * as SkeletonUtils from './toybox_juice/vendor/SkeletonUtils.js';

const CFG = __CFG__;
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
`;

const GODOT_GD = String.raw`# MIT License - Wishsmith
extends Node3D
## Critter Brew Cauldron - Godot 4.4 target (mirrors the web target rules and numbers).
## P1 wizard (WASD + Space): grab reagent mushrooms, carry them to the cauldron, shoo gremlins.
## P2 gardener (Arrows + Enter): bounce wishing-well crystals, stir the brew, zap slime gremlins.

const CFG_JSON: String = "__CFG_JSON__"
const KIND_COUNT: int = 4
## The foreman sfxr helper keeps an AudioStreamGenerator playing, which can report an exit-time leak in headless runs.
## Default is the built-in PCM synth below; flip this to route sound effects through res://scripts/sfxr.gd instead.
const USE_SFXR: bool = false

class Pl extends RefCounted:
    var x: float = 0.0
    var z: float = 0.0
    var vx: float = 0.0
    var vz: float = 0.0
    var carry: int = -1
    var face: float = 0.0
    var hop: float = 0.0
    var cd: float = 0.0
    var speed: float = 0.0
    var tap: float = 0.0
    var body: CharacterBody3D = null
    var vis: Node3D = null
    var orb: MeshInstance3D = null
    var tag: Label3D = null

class Inp extends RefCounted:
    var x: float = 0.0
    var z: float = 0.0
    var act: bool = false

class Ticket extends RefCounted:
    var id: int = 0
    var pname: String = ""
    var recipe: Array = []
    var color: Color = Color.WHITE
    var ttl: float = 1.0
    var tmax: float = 1.0

class Gremlin extends RefCounted:
    var x: float = 0.0
    var z: float = 0.0
    var state: String = "hunt"
    var stun: float = 0.0
    var rt: float = 0.0
    var tk_t: String = ""
    var tk_i: int = -1
    var loot_t: String = ""
    var loot_i: int = -1
    var hop_t: float = 0.0
    var fx: float = 1.0
    var face: float = 0.0
    var slot: int = -1

class Coin extends RefCounted:
    var x: float = 0.0
    var z: float = 0.0
    var ttl: float = 10.0
    var t: float = 0.0
    var slot: int = -1

class Flight extends RefCounted:
    var t: float = 0.0
    var slot: int = -1

class Patch extends RefCounted:
    var x: float = 0.0
    var z: float = 0.0
    var kind: int = 0
    var ready: bool = true
    var regrow_t: float = 0.0
    var bounce: float = 0.0
    var vis: Node3D = null
    var orb: MeshInstance3D = null
    var ring: MeshInstance3D = null

# ---- config
var P: Dictionary = {}
var TH: Dictionary = {}
var R: Dictionary = {}
var NR: int = 4
var kind_col: Array = []
var kind_name: Array = []
var potions: Array = []
var cx: float = 0.0
var cz: float = -2.4
var c_r: float = 1.15
var c_drop: float = 2.3
var c_stir_r: float = 2.7
var wx: float = 7.4
var wz: float = 1.0
var w_use: float = 2.4
var w_cd: float = 2.2
var w_flight: float = 0.9
var arena_x: float = 9.6
var arena_z: float = 5.6
var rng: RandomNumberGenerator = RandomNumberGenerator.new()

# ---- game state
var phase: String = "title"
var phase_t: float = 0.0
var round_i: int = 0
var score: int = 0
var lives: int = 5
var served: int = 0
var streak: int = 0
var best_streak: int = 0
var since_serve: float = 99.0
var time_left: float = 0.0
var ticket_serial: int = 0
var ticket_t: float = 0.0
var gremlin_t: float = 0.0
var total_served: int = 0
var zaps: int = 0
var stolen: int = 0
var coins_got: int = 0
var shake: float = 0.0
var won: bool = false
var lost: bool = false
var gremlins_seen: int = 0
var tickets: Array = []
var gremlins: Array = []
var coins: Array = []
var flights: Array = []
var patches: Array = []
var c_contents: Array = []
var c_stir: int = 0
var c_state: String = "empty"
var c_sour_t: float = 0.0
var c_brew_id: int = -1
var c_pulse: float = 0.0
var well_cd: float = 0.0
var pl: Array = []
var seen: Array = [false, false]
var ai_on: bool = true
var ai_manual: bool = false
var ai_role: int = 1
var t_now: float = 0.0
var toast_t: float = 0.0

# ---- scene refs
var cam: Camera3D = null
var fire_light: OmniLight3D = null
var lamp_lights: Array = []
var liquid: MeshInstance3D = null
var liquid_mat: StandardMaterial3D = null
var spoon: MeshInstance3D = null
var c_ring: MeshInstance3D = null
var content_orbs: Array = []
var well_orb: MeshInstance3D = null
var w_ring: MeshInstance3D = null
var flight_nodes: Array = []
var gremlin_pool: Array = []
var coin_pool: Array = []
var lamp_vis: Array = []
var fx_parts: Array = []
var fx_rings: Array = []
var fx_stars: Array = []
var pops: Array = []
var _tpls: Dictionary = {}
var _gltf_keep: Array = []
var _voice_cache: Dictionary = {}
var _voice_last: Dictionary = {}
var voice_player: AudioStreamPlayer = null
var sfx_node: Node = null
var sfx_bank: Dictionary = {}
var sfx_pool: Array = []
var sfx_next: int = 0

# ---- hud
var hud_layer: CanvasLayer = null
var lb_tl: Label = null
var lb_score: Label = null
var lb_sub: Label = null
var lb_hint: Label = null
var lb_toast: Label = null
var cards: Array = []
var rail_sig: String = ""

# ---- input state
var prev_keys: Dictionary = {}
var pad_prev: Dictionary = {}
var edge: Dictionary = {}

func _ready() -> void:
    var parsed: Variant = JSON.parse_string(CFG_JSON)
    var cfg: Dictionary = {}
    if parsed is Dictionary:
        cfg = parsed
    P = cfg.get("params", {})
    TH = cfg.get("theme", {})
    R = P.get("rounds", {})
    NR = (R.get("quota", [1]) as Array).size()
    var kinds: Array = P.get("kinds", [])
    for k in kinds:
        var kd: Dictionary = k
        kind_col.append(Color(str(kd.get("color", "#ffffff"))))
        kind_name.append(str(kd.get("name", "Reagent")))
    for p in (P.get("potions", []) as Array):
        var pd: Dictionary = p
        potions.append({"name": str(pd.get("name", "Potion")), "recipe": pd.get("recipe", [0]), "color": Color(str(pd.get("color", "#ffffff")))})
    var cd: Dictionary = P.get("cauldron", {})
    cx = float(cd.get("x", 0.0))
    cz = float(cd.get("z", -2.4))
    c_r = float(cd.get("r", 1.15))
    c_drop = float(cd.get("dropR", 2.3))
    c_stir_r = float(cd.get("stirR", 2.7))
    var wd: Dictionary = P.get("well", {})
    wx = float(wd.get("x", 7.4))
    wz = float(wd.get("z", 1.0))
    w_use = float(wd.get("useR", 2.4))
    w_cd = float(wd.get("cooldown", 2.2))
    w_flight = float(wd.get("flight", 0.9))
    var ad: Dictionary = P.get("arena", {})
    arena_x = float(ad.get("x", 9.6))
    arena_z = float(ad.get("z", 5.6))
    rng.seed = int(P.get("seed", 1))
    lives = int(P.get("lives", 5))
    _load_templates()
    _build_world()
    _build_hud()
    _setup_audio()
    _reset_world()
    print("CBC ready phase=", phase)

func _exit_tree() -> void:
    for k in _tpls.keys():
        var n: Node = _tpls[k] as Node
        if n != null and is_instance_valid(n) and n.get_parent() == null:
            n.free()
    _tpls.clear()
    _gltf_keep.clear()
    _voice_cache.clear()
    _voice_last.clear()
    if voice_player != null and is_instance_valid(voice_player):
        voice_player.stop()
        voice_player.stream = null
    voice_player = null
    for spo in sfx_pool:
        var spl: AudioStreamPlayer = spo
        if spl != null and is_instance_valid(spl):
            spl.stop()
            spl.stream = null
    sfx_pool.clear()
    sfx_bank.clear()
    OS.delay_msec(120)
    if sfx_node != null and is_instance_valid(sfx_node):
        sfx_node.set_process(false)
        var sp: Variant = sfx_node.get("_player")
        if sp is AudioStreamPlayer:
            (sp as AudioStreamPlayer).stop()
            (sp as AudioStreamPlayer).stream = null
    sfx_node = null
    tickets.clear()
    gremlins.clear()
    coins.clear()
    flights.clear()
    patches.clear()
    pl.clear()
    cards.clear()
    pops.clear()
    fx_parts.clear()
    fx_rings.clear()
    fx_stars.clear()
    gremlin_pool.clear()
    coin_pool.clear()
    content_orbs.clear()
    flight_nodes.clear()
    lamp_lights.clear()
    lamp_vis.clear()
    cam = null
    liquid = null
    liquid_mat = null

# ---------------------------------------------------------------- helpers
func _pf(key: String) -> float:
    return float(P.get(key, 0.0))

func _rf(key: String) -> float:
    var a: Array = R.get(key, [0.0])
    return float(a[mini(round_i, a.size() - 1)])

func _col(s: String) -> Color:
    return Color(s)

func _make_body(kind: String, shape: Shape3D, pos: Vector3) -> CollisionObject3D:
    var body: CollisionObject3D = null
    if kind == "character":
        body = CharacterBody3D.new()
    elif kind == "area":
        body = Area3D.new()
    elif kind == "rigid":
        body = RigidBody3D.new()
    else:
        body = StaticBody3D.new()
    var cs: CollisionShape3D = CollisionShape3D.new()
    cs.shape = shape
    body.add_child(cs)
    body.position = pos
    add_child(body)
    return body

func _mk_mat(col: Color, emis: float = 0.0, rough: float = 0.75, metal: float = 0.05) -> StandardMaterial3D:
    var m: StandardMaterial3D = StandardMaterial3D.new()
    m.albedo_color = col
    m.roughness = rough
    m.metallic = metal
    if emis > 0.0:
        m.emission_enabled = true
        m.emission = col
        m.emission_energy_multiplier = emis
    return m

func _add_mat(col: Color) -> StandardMaterial3D:
    var m: StandardMaterial3D = StandardMaterial3D.new()
    m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
    m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
    m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
    m.cull_mode = BaseMaterial3D.CULL_DISABLED
    m.albedo_color = col
    return m

func _add_mesh(parent: Node, mesh: Mesh, mat: Material, pos: Vector3 = Vector3.ZERO, shadow: bool = true) -> MeshInstance3D:
    var mi: MeshInstance3D = MeshInstance3D.new()
    mi.mesh = mesh
    mi.material_override = mat
    mi.position = pos
    if not shadow:
        mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
    parent.add_child(mi)
    return mi

func _sphere(r: float) -> SphereMesh:
    var s: SphereMesh = SphereMesh.new()
    s.radius = r
    s.height = r * 2.0
    s.radial_segments = 14
    s.rings = 8
    return s

func _cyl(rt: float, rb: float, h: float) -> CylinderMesh:
    var c: CylinderMesh = CylinderMesh.new()
    c.top_radius = rt
    c.bottom_radius = rb
    c.height = h
    c.radial_segments = 16
    return c

func _flat_ring(r_in: float, r_out: float) -> TorusMesh:
    var t: TorusMesh = TorusMesh.new()
    t.inner_radius = r_in
    t.outer_radius = r_out
    t.rings = 40
    t.ring_segments = 4
    return t

func _lerpf2(a: float, b: float, t: float) -> float:
    return a + (b - a) * t

func _rnd(a: float, b: float) -> float:
    return rng.randf_range(a, b)

# ---------------------------------------------------------------- model loading (optional GLB swap-in)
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

func _strip_collision(n: Node) -> void:
    if n is CollisionObject3D:
        var co: CollisionObject3D = n as CollisionObject3D
        co.collision_layer = 0
        co.collision_mask = 0
    for c in n.get_children():
        _strip_collision(c)

func _load_glb(id: String) -> Node3D:
    var path: String = "res://assets/%s.glb" % id
    if not FileAccess.file_exists(path):
        return null
    var doc: GLTFDocument = GLTFDocument.new()
    var state: GLTFState = GLTFState.new()
    var err: int = doc.append_from_file(ProjectSettings.globalize_path(path), state)
    if err != OK:
        return null
    _gltf_keep.append(doc)
    _gltf_keep.append(state)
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

func _load_templates() -> void:
    for id_v in (P.get("assets", []) as Array):
        var id: String = str(id_v)
        var n: Node3D = _load_glb(id)
        if n != null:
            _tpls[id] = n

func _attach_model(parent: Node3D, node: Node3D, height: float, fit_w: bool) -> void:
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
    var base: float = maxf(0.001, mx.y - mn.y)
    if fit_w:
        base = maxf(0.001, maxf(mx.x - mn.x, mx.z - mn.z))
    var s: float = height / base
    var c: Vector3 = (mn + mx) * 0.5
    node.scale = Vector3(s, s, s)
    node.position = Vector3(-c.x * s, -mn.y * s, -c.z * s)

## Create a visual root holding a procedural fallback; swap in the GLB (scaled to "h", grounded) when available.
func _make_vis(id: String, h: float, fb: Node3D, fit_w: bool = false) -> Node3D:
    var root: Node3D = Node3D.new()
    add_child(root)
    root.add_child(fb)
    if _tpls.has(id):
        var inst: Node3D = (_tpls[id] as Node3D).duplicate() as Node3D
        if inst != null:
            root.remove_child(fb)
            fb.free()
            _attach_model(root, inst, h, fit_w)
            var ap: AnimationPlayer = _find_anim_player(inst)
            if ap != null:
                root.set_meta("ap", ap)
                _play(root, "idle")
    return root

func _anim_name(ap: AnimationPlayer, want: String) -> String:
    var cands: Array = [want]
    if want == "idle":
        cands = ["idle", "flicker"]
    elif want == "walk":
        cands = ["walk", "run"]
    for cnd in cands:
        for nm in ap.get_animation_list():
            if str(nm).to_lower() == str(cnd):
                return str(nm)
    return ""

func _play(vis: Node3D, want: String) -> void:
    if vis == null or not vis.has_meta("ap"):
        return
    var ap: AnimationPlayer = vis.get_meta("ap") as AnimationPlayer
    if ap == null or not is_instance_valid(ap):
        return
    var nm: String = _anim_name(ap, want)
    if nm == "" or ap.current_animation == nm:
        return
    var an: Animation = ap.get_animation(nm)
    if an != null and want != "activate":
        an.loop_mode = Animation.LOOP_LINEAR
    ap.play(nm, 0.15)

func _idle_if_stopped(vis: Node3D) -> void:
    if vis == null or not vis.has_meta("ap"):
        return
    var ap: AnimationPlayer = vis.get_meta("ap") as AnimationPlayer
    if ap != null and is_instance_valid(ap) and not ap.is_playing():
        _play(vis, "idle")

# ---------------------------------------------------------------- procedural fallbacks
func _fb_human(body_c: String, hat_c: String) -> Node3D:
    var g: Node3D = Node3D.new()
    var cap: CapsuleMesh = CapsuleMesh.new()
    cap.radius = 0.42
    cap.height = 1.5
    _add_mesh(g, cap, _mk_mat(_col(body_c)), Vector3(0, 0.95, 0))
    _add_mesh(g, _sphere(0.34), _mk_mat(_col("#fde7c8")), Vector3(0, 1.85, 0))
    var cone: CylinderMesh = _cyl(0.0, 0.45, 0.8)
    _add_mesh(g, cone, _mk_mat(_col(hat_c)), Vector3(0, 2.4, 0))
    return g

func _fb_mushroom() -> Node3D:
    var g: Node3D = Node3D.new()
    _add_mesh(g, _cyl(0.28, 0.36, 0.7), _mk_mat(_col("#f5f0dc")), Vector3(0, 0.35, 0))
    var cap: SphereMesh = _sphere(0.75)
    cap.height = 0.9
    _add_mesh(g, cap, _mk_mat(_col("#e879f9"), 0.4), Vector3(0, 0.8, 0))
    return g

func _fb_slime() -> Node3D:
    var g: Node3D = Node3D.new()
    _add_mesh(g, _sphere(0.5), _mk_mat(_col("#4ade80"), 0.5), Vector3(0, 0.4, 0))
    _add_mesh(g, _cyl(0.0, 0.16, 0.4), _mk_mat(_col("#bbf7d0")), Vector3(0, 0.95, 0))
    return g

func _fb_lantern() -> Node3D:
    var g: Node3D = Node3D.new()
    _add_mesh(g, _cyl(0.06, 0.08, 2.2), _mk_mat(_col("#4b2e1a")), Vector3(0, 1.1, 0))
    _add_mesh(g, _sphere(0.34), _mk_mat(_col("#fde68a"), 1.2), Vector3(0, 2.3, 0))
    return g

func _fb_fire() -> Node3D:
    var g: Node3D = Node3D.new()
    _add_mesh(g, _cyl(0.0, 0.4, 0.9), _mk_mat(_col("#fb923c"), 1.5), Vector3(0, 0.45, 0))
    return g

func _fb_well() -> Node3D:
    var g: Node3D = Node3D.new()
    _add_mesh(g, _cyl(1.0, 1.1, 0.9), _mk_mat(_col("#9ca3af")), Vector3(0, 0.45, 0))
    var post: BoxMesh = BoxMesh.new()
    post.size = Vector3(0.15, 1.6, 0.15)
    _add_mesh(g, post, _mk_mat(_col("#7c4a24")), Vector3(-0.9, 1.7, 0))
    _add_mesh(g, post, _mk_mat(_col("#7c4a24")), Vector3(0.9, 1.7, 0))
    _add_mesh(g, _cyl(0.0, 1.4, 0.7), _mk_mat(_col("#b45309")), Vector3(0, 2.8, 0))
    return g

func _fb_coin() -> Node3D:
    var g: Node3D = Node3D.new()
    var c: MeshInstance3D = _add_mesh(g, _cyl(0.4, 0.4, 0.1), _mk_mat(_col("#fde047"), 0.8, 0.3, 0.6), Vector3(0, 0.45, 0))
    c.rotation.x = PI / 2.0
    return g

# ---------------------------------------------------------------- world
func _build_world() -> void:
    # environment: dusk sky, ACES tonemap, glow
    var we: WorldEnvironment = WorldEnvironment.new()
    var env: Environment = Environment.new()
    var sky: Sky = Sky.new()
    var psm: ProceduralSkyMaterial = ProceduralSkyMaterial.new()
    psm.sky_top_color = _col(str(TH.get("sky", "#4c1d95")))
    psm.sky_horizon_color = _col("#c084fc")
    psm.ground_horizon_color = _col("#c084fc")
    psm.ground_bottom_color = _col("#3b0764")
    sky.sky_material = psm
    env.sky = sky
    env.background_mode = Environment.BG_SKY
    env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
    env.ambient_light_color = _col("#8b7bd8")
    env.ambient_light_energy = 0.5
    env.tonemap_mode = Environment.TONE_MAPPER_ACES
    env.tonemap_exposure = 1.12
    env.glow_enabled = true
    env.fog_enabled = true
    env.fog_light_color = _col("#6d3aa8")
    env.fog_density = 0.004
    we.environment = env
    add_child(we)

    var key: DirectionalLight3D = DirectionalLight3D.new()
    key.light_color = _col("#ffc98a")
    key.light_energy = 1.5
    key.shadow_enabled = true
    key.position = Vector3(8, 16, 9)
    add_child(key)
    key.look_at(Vector3.ZERO)
    var rim: DirectionalLight3D = DirectionalLight3D.new()
    rim.light_color = _col("#f0abfc")
    rim.light_energy = 0.8
    rim.position = Vector3(-9, 7, -12)
    add_child(rim)
    rim.look_at(Vector3.ZERO)
    fire_light = OmniLight3D.new()
    fire_light.light_color = _col("#ff8a3c")
    fire_light.light_energy = 2.4
    fire_light.omni_range = 11.0
    fire_light.position = Vector3(cx, 1.2, cz + 0.4)
    add_child(fire_light)
    for lx in [-9.3, 9.3]:
        var l: OmniLight3D = OmniLight3D.new()
        l.light_color = _col("#ffd27a")
        l.light_energy = 1.4
        l.omni_range = 9.0
        l.position = Vector3(float(lx), 2.4, -5.2)
        add_child(l)
        lamp_lights.append(l)

    cam = Camera3D.new()
    cam.fov = 40.0
    cam.position = Vector3(0, 13.2, 12.2)
    add_child(cam)
    cam.look_at(Vector3(0, 0.4, -0.3))
    cam.current = true

    # grounded floor: top surface at y = 0
    var fshape: BoxShape3D = BoxShape3D.new()
    fshape.size = Vector3(70, 0.4, 46)
    var floor_body: CollisionObject3D = _make_body("static", fshape, Vector3(0, -0.2, -2))
    floor_body.name = "Floor"
    var fbox: BoxMesh = BoxMesh.new()
    fbox.size = Vector3(70, 0.4, 46)
    _add_mesh(floor_body, fbox, _mk_mat(_col(str(TH.get("ground", "#166534"))), 0.0, 0.95), Vector3.ZERO, false)
    var clr: CylinderMesh = _cyl(4.2, 4.2, 0.02)
    clr.radial_segments = 40
    _add_mesh(self, clr, _mk_mat(_col("#14532d"), 0.0, 1.0), Vector3(cx, 0.02, cz + 0.4), false)
    var pth: BoxMesh = BoxMesh.new()
    pth.size = Vector3(17, 0.02, 2.4)
    _add_mesh(self, pth, _mk_mat(_col("#365314"), 0.0, 1.0), Vector3(0, 0.02, 2.8), false)
    for i in range(11):
        _tree(-14.0 + float(i) * 2.8 + float(i % 2) * 0.7, -8.2 - float(i % 3) * 1.1, 1.2 + float(i % 3) * 0.25)
    for i in range(4):
        _tree(-13.5 - float(i % 2), -3.0 + float(i) * 3.4, 1.1 + float(i % 2) * 0.3)
        _tree(13.5 + float(i % 2), -3.0 + float(i) * 3.4, 1.1 + float(i % 2) * 0.3)

    # props with real colliders (own layer so they never fight the arena push-out logic)
    var fire_vis: Node3D = _make_vis("prop_campfire_cozy", 1.3, _fb_fire())
    fire_vis.position = Vector3(cx, 0, cz + 0.2)
    var cshape: CylinderShape3D = CylinderShape3D.new()
    cshape.radius = c_r
    cshape.height = 2.4
    var cb: CollisionObject3D = _make_body("static", cshape, Vector3(cx, 1.2, cz))
    cb.collision_layer = 2
    cb.collision_mask = 0
    cb.name = "CauldronBody"
    var well_vis: Node3D = _make_vis("landmark_wishing_well", 2.6, _fb_well())
    well_vis.position = Vector3(wx, 0, wz)
    var wshape: CylinderShape3D = CylinderShape3D.new()
    wshape.radius = 1.2
    wshape.height = 2.0
    var wb: CollisionObject3D = _make_body("static", wshape, Vector3(wx, 1.0, wz))
    wb.collision_layer = 2
    wb.collision_mask = 0
    wb.name = "WellBody"
    for lxp in [-9.3, 9.3]:
        var lv: Node3D = _make_vis("anim_cozy_lantern_sway", 2.9, _fb_lantern())
        lv.position = Vector3(float(lxp), 0, -5.2)
        lamp_vis.append(lv)

    # reagent patches (bouncy mushrooms)
    var pdata: Array = P.get("patches", [])
    for i in range(pdata.size()):
        var pd: Dictionary = pdata[i]
        var p: Patch = Patch.new()
        p.x = float(pd.get("x", 0.0))
        p.z = float(pd.get("z", 0.0))
        p.kind = int(pd.get("kind", 0))
        var col: Color = kind_col[p.kind]
        p.vis = _make_vis("plat_bouncy_mushroom", 1.5, _fb_mushroom())
        p.vis.position = Vector3(p.x, 0, p.z)
        p.ring = _add_mesh(self, _flat_ring(1.3, 1.55), _add_mat(Color(col.r, col.g, col.b, 0.8)), Vector3(p.x, 0.04, p.z), false)
        p.ring.scale = Vector3(1, 0.1, 1)
        var orb_mat: StandardMaterial3D = _mk_mat(col, 1.4)
        p.orb = _add_mesh(self, _sphere(0.32), orb_mat, Vector3(p.x, 2.3, p.z), false)
        patches.append(p)

    # cauldron
    var cg: Node3D = Node3D.new()
    cg.position = Vector3(cx, 0, cz)
    add_child(cg)
    _add_mesh(cg, _cyl(1.15, 0.85, 1.3), _mk_mat(_col("#1f2937"), 0.0, 0.4, 0.5), Vector3(0, 1.65, 0))
    var rim_t: TorusMesh = TorusMesh.new()
    rim_t.inner_radius = 0.99
    rim_t.outer_radius = 1.25
    _add_mesh(cg, rim_t, _mk_mat(_col("#374151"), 0.0, 0.35, 0.6), Vector3(0, 2.3, 0))
    for i in range(3):
        var a: float = float(i) * 2.094 + 0.5
        _add_mesh(cg, _cyl(0.08, 0.08, 1.0), _mk_mat(_col("#111827")), Vector3(cos(a) * 0.8, 0.5, sin(a) * 0.8))
    liquid_mat = _mk_mat(_col("#312e81"), 0.6)
    var disc: CylinderMesh = _cyl(0.98, 0.98, 0.02)
    liquid = _add_mesh(cg, disc, liquid_mat, Vector3(0, 2.2, 0), false)
    spoon = _add_mesh(cg, _cyl(0.05, 0.05, 1.8), _mk_mat(_col("#a16207")), Vector3(0, 2.4, 0))
    spoon.rotation.z = 0.5
    c_ring = _add_mesh(self, _flat_ring(c_drop - 0.2, c_drop), _add_mat(Color(0.98, 0.57, 0.24, 0.45)), Vector3(cx, 0.04, cz), false)
    c_ring.scale = Vector3(1, 0.1, 1)
    for i in range(6):
        var o: MeshInstance3D = _add_mesh(self, _sphere(0.2), _mk_mat(Color.WHITE, 1.2), Vector3.ZERO, false)
        o.visible = false
        content_orbs.append(o)

    # well crystal + ring + flight crystals
    var cry: SphereMesh = _sphere(0.36)
    cry.radial_segments = 4
    cry.rings = 2
    well_orb = _add_mesh(self, cry, _mk_mat(kind_col[3], 1.6), Vector3(wx, 3.7, wz), false)
    w_ring = _add_mesh(self, _flat_ring(w_use - 0.2, w_use), _add_mat(Color(kind_col[3].r, kind_col[3].g, kind_col[3].b, 0.45)), Vector3(wx, 0.04, wz), false)
    w_ring.scale = Vector3(1, 0.1, 1)
    for i in range(4):
        var fm: SphereMesh = _sphere(0.3)
        fm.radial_segments = 4
        fm.rings = 2
        var f: MeshInstance3D = _add_mesh(self, fm, _mk_mat(kind_col[3], 1.8), Vector3.ZERO, false)
        f.visible = false
        flight_nodes.append(f)

    # players
    var starts: Array = [P.get("p1Start", {}), P.get("p2Start", {})]
    for i in range(2):
        var p: Pl = Pl.new()
        var sd: Dictionary = starts[i]
        p.x = float(sd.get("x", 0.0))
        p.z = float(sd.get("z", 0.0))
        var cap_s: CapsuleShape3D = CapsuleShape3D.new()
        cap_s.radius = 0.4
        cap_s.height = 1.8
        p.body = _make_body("character", cap_s, Vector3(p.x, 0.92, p.z)) as CharacterBody3D
        p.body.collision_layer = 4
        p.body.collision_mask = 1
        p.body.name = "Player" + str(i + 1)
        if i == 0:
            p.vis = _make_vis("anim_hero_wizard", 2.1, _fb_human("#7c3aed", "#4c1d95"))
        else:
            p.vis = _make_vis("anim_hero_gardener", 2.0, _fb_human("#16a34a", "#ca8a04"))
        p.orb = _add_mesh(self, _sphere(0.28), _mk_mat(Color.WHITE, 1.3), Vector3.ZERO, false)
        p.orb.visible = false
        p.tag = Label3D.new()
        p.tag.billboard = BaseMaterial3D.BILLBOARD_ENABLED
        p.tag.no_depth_test = true
        p.tag.pixel_size = 0.012
        p.tag.font_size = 64
        p.tag.outline_size = 16
        p.tag.modulate = _col("#c4b5fd") if i == 0 else _col("#86efac")
        add_child(p.tag)
        pl.append(p)

    # pools: gremlins + coins
    for i in range(4):
        var gv: Node3D = _make_vis("creature_slime_crystal", 1.25, _fb_slime())
        gv.visible = false
        gremlin_pool.append({"v": gv, "used": false})
    for i in range(12):
        var cv: Node3D = _make_vis("plat_star_coin", 0.85, _fb_coin())
        cv.visible = false
        coin_pool.append({"v": cv, "used": false})

    # vfx pools
    for i in range(90):
        var m: MeshInstance3D = _add_mesh(self, _sphere(0.5), _add_mat(Color.WHITE), Vector3.ZERO, false)
        m.visible = false
        fx_parts.append({"m": m, "vx": 0.0, "vy": 0.0, "vz": 0.0, "life": 0.0, "max": 1.0, "size": 0.3})
    for i in range(10):
        var sm: MeshInstance3D = _add_mesh(self, _sphere(0.5), _add_mat(Color.WHITE), Vector3.ZERO, false)
        sm.visible = false
        fx_stars.append({"m": sm, "life": 0.0, "max": 0.6, "size": 3.0})
    for i in range(14):
        var rm: MeshInstance3D = _add_mesh(self, _flat_ring(0.82, 1.0), _add_mat(Color.WHITE), Vector3.ZERO, false)
        rm.visible = false
        fx_rings.append({"m": rm, "life": 0.0, "max": 0.7, "size": 3.0})
    for i in range(8):
        var lb: Label3D = Label3D.new()
        lb.billboard = BaseMaterial3D.BILLBOARD_ENABLED
        lb.no_depth_test = true
        lb.pixel_size = 0.014
        lb.font_size = 48
        lb.outline_size = 14
        lb.visible = false
        add_child(lb)
        pops.append({"n": lb, "life": 0.0, "y": 2.8})

func _tree(x: float, z: float, s: float) -> void:
    var g: Node3D = Node3D.new()
    g.position = Vector3(x, 0, z)
    add_child(g)
    _add_mesh(g, _cyl(0.22 * s, 0.32 * s, 1.4 * s), _mk_mat(_col("#5b3a29")), Vector3(0, 0.7 * s, 0))
    var cols: Array = ["#14532d", "#166534", "#0f3d2e"]
    for i in range(3):
        _add_mesh(g, _cyl(0.0, (1.7 - float(i) * 0.4) * s, (2.1 - float(i) * 0.3) * s), _mk_mat(_col(str(cols[i]))), Vector3(0, (1.9 + float(i) * 1.1) * s, 0))

# ---------------------------------------------------------------- audio
func _setup_audio() -> void:
    if has_node("VoicePlayer"):
        voice_player = get_node("VoicePlayer") as AudioStreamPlayer
    else:
        voice_player = AudioStreamPlayer.new()
        voice_player.name = "VoicePlayer"
        add_child(voice_player)
    _build_sfx_bank()
    for i in range(4):
        var sp: AudioStreamPlayer = AudioStreamPlayer.new()
        add_child(sp)
        sfx_pool.append(sp)
    if USE_SFXR and ResourceLoader.exists("res://scripts/sfxr.gd"):
        var scr: Variant = load("res://scripts/sfxr.gd")
        if scr is GDScript:
            var inst: Variant = (scr as GDScript).new()
            if inst is Node:
                sfx_node = inst as Node
                add_child(sfx_node)

func _synth(notes: Array) -> AudioStreamWAV:
    var rate: int = 22050
    var total: float = 0.05
    for nt in notes:
        var na: Array = nt
        total = maxf(total, float(na[2]) + float(na[3]))
    var n: int = int(total * float(rate))
    var buf: Array = []
    buf.resize(n)
    buf.fill(0.0)
    for nt in notes:
        var na: Array = nt
        var f0: float = float(na[0])
        var f1: float = float(na[1])
        var st: int = int(float(na[2]) * float(rate))
        var cnt: int = int(float(na[3]) * float(rate))
        var wave: int = int(na[4])
        var vol: float = float(na[5])
        var phase: float = 0.0
        for i in range(cnt):
            if st + i >= n:
                break
            var u: float = float(i) / float(maxi(1, cnt))
            phase += lerpf(f0, f1, u) / float(rate)
            var ph: float = phase - floorf(phase)
            var v: float = 0.0
            if wave == 0:
                v = sin(ph * TAU)
            elif wave == 1:
                v = 1.0 if ph < 0.5 else -1.0
            elif wave == 2:
                v = 1.0 - 4.0 * absf(ph - 0.5)
            else:
                v = rng.randf_range(-1.0, 1.0)
            var env: float = minf(1.0, u * 24.0) * (1.0 - u)
            buf[st + i] = float(buf[st + i]) + v * env * vol
    var data: PackedByteArray = PackedByteArray()
    data.resize(n * 2)
    for i in range(n):
        data.encode_s16(i * 2, int(clampf(float(buf[i]), -1.0, 1.0) * 30000.0))
    var w: AudioStreamWAV = AudioStreamWAV.new()
    w.format = AudioStreamWAV.FORMAT_16_BITS
    w.mix_rate = rate
    w.stereo = false
    w.data = data
    return w

func _seq(freqs: Array, gap: float, dur: float, wave: int, vol: float) -> Array:
    var out: Array = []
    for i in range(freqs.size()):
        out.append([float(freqs[i]), float(freqs[i]), float(i) * gap, dur, wave, vol])
    return out

func _build_sfx_bank() -> void:
    sfx_bank["grab"] = _synth([[400.0, 900.0, 0.0, 0.12, 0, 0.5]])
    sfx_bank["drop"] = _synth([[520.0, 300.0, 0.0, 0.14, 2, 0.5], [900.0, 200.0, 0.0, 0.1, 3, 0.15]])
    sfx_bank["crystal"] = _synth([[700.0, 1500.0, 0.0, 0.3, 0, 0.4], [1400.0, 2100.0, 0.08, 0.25, 2, 0.3]])
    sfx_bank["stir"] = _synth([[300.0, 420.0, 0.0, 0.08, 2, 0.45], [700.0, 600.0, 0.0, 0.1, 3, 0.1]])
    sfx_bank["serve"] = _synth(_seq([523, 659, 784, 1047], 0.07, 0.16, 2, 0.4))
    sfx_bank["zap"] = _synth([[900.0, 120.0, 0.0, 0.18, 1, 0.3], [2000.0, 300.0, 0.0, 0.15, 3, 0.25]])
    sfx_bank["steal"] = _synth([[300.0, 120.0, 0.0, 0.22, 1, 0.3]])
    sfx_bank["coin"] = _synth([[988.0, 1319.0, 0.0, 0.1, 1, 0.25]])
    sfx_bank["sour"] = _synth([[220.0, 70.0, 0.0, 0.4, 1, 0.3], [400.0, 100.0, 0.0, 0.3, 3, 0.2]])
    sfx_bank["expire"] = _synth([[400.0, 100.0, 0.0, 0.5, 1, 0.3]])
    sfx_bank["deny"] = _synth([[160.0, 120.0, 0.0, 0.12, 1, 0.3]])
    sfx_bank["clear"] = _synth(_seq([523, 659, 784, 1047, 1319], 0.09, 0.2, 1, 0.22))
    sfx_bank["win"] = _synth(_seq([523, 659, 784, 1047, 784, 1047, 1319, 1568], 0.11, 0.24, 1, 0.22))
    sfx_bank["lose"] = _synth(_seq([392, 330, 262, 196], 0.18, 0.3, 1, 0.25))
    sfx_bank["start"] = _synth([[440.0, 880.0, 0.0, 0.25, 2, 0.4]])

func _sfx(name: String) -> void:
    if not USE_SFXR:
        if sfx_bank.has(name) and sfx_pool.size() > 0:
            var sp: AudioStreamPlayer = sfx_pool[sfx_next % sfx_pool.size()]
            sfx_next += 1
            sp.stream = sfx_bank[name] as AudioStream
            sp.volume_db = -6.0
            sp.play()
        return
    if sfx_node == null or not is_instance_valid(sfx_node) or not sfx_node.has_method("play_sfx"):
        return
    var map: Dictionary = {"grab": "coin", "drop": "bank", "crystal": "jump", "stir": "putt", "serve": "victory", "zap": "stomp", "steal": "bump", "coin": "coin", "sour": "bump", "expire": "bump", "deny": "bump", "clear": "victory", "win": "victory", "lose": "bump", "start": "jump"}
    sfx_node.call("play_sfx", str(map.get(name, "jump")))

func _voice(id: String, force: bool = false) -> void:
    if voice_player == null or not is_instance_valid(voice_player):
        return
    var now: float = t_now
    if not force and now - float(_voice_last.get("any", -99.0)) < 3.5:
        return
    if now - float(_voice_last.get(id, -99.0)) < 9.0:
        return
    var vp: String = "res://voices/godot_vorbis/" + id + ".ogg"
    if not FileAccess.file_exists(vp):
        return
    if not _voice_cache.has(id):
        _voice_cache[id] = AudioStreamOggVorbis.load_from_file(ProjectSettings.globalize_path(vp))
    var st: AudioStream = _voice_cache[id] as AudioStream
    if st == null:
        return
    _voice_last[id] = now
    _voice_last["any"] = now
    voice_player.stream = st
    voice_player.volume_db = -3.0
    voice_player.play()

# ---------------------------------------------------------------- vfx
func _ring(x: float, z: float, color: Color, size: float, life: float = 0.7) -> void:
    for r in fx_rings:
        var d: Dictionary = r
        if float(d["life"]) <= 0.0:
            d["life"] = life
            d["max"] = life
            d["size"] = size
            var m: MeshInstance3D = d["m"]
            m.position = Vector3(x, 0.08, z)
            (m.material_override as StandardMaterial3D).albedo_color = color
            m.visible = true
            return

func _starburst(x: float, y: float, z: float, color: Color, size: float) -> void:
    for s in fx_stars:
        var d: Dictionary = s
        if float(d["life"]) <= 0.0:
            d["life"] = 0.6
            d["max"] = 0.6
            d["size"] = size
            var m: MeshInstance3D = d["m"]
            m.position = Vector3(x, y, z)
            (m.material_override as StandardMaterial3D).albedo_color = color
            m.visible = true
            return

func _burst(x: float, y: float, z: float, color: Color, n: int, spd: float, life: float) -> void:
    var made: int = 0
    for p in fx_parts:
        if made >= n:
            return
        var d: Dictionary = p
        if float(d["life"]) <= 0.0:
            var a: float = _rnd(0.0, TAU)
            var e: float = _rnd(0.2, 1.0)
            var sp: float = spd * _rnd(0.4, 1.0)
            d["vx"] = cos(a) * sp * e
            d["vz"] = sin(a) * sp * e
            d["vy"] = _rnd(1.0, 1.6) * spd * 0.8
            d["life"] = life * _rnd(0.6, 1.2)
            d["max"] = d["life"]
            d["size"] = _rnd(0.2, 0.45)
            var m: MeshInstance3D = d["m"]
            m.position = Vector3(x, y, z)
            (m.material_override as StandardMaterial3D).albedo_color = color
            m.visible = true
            made += 1

func _celebrate(x: float, z: float, color: Color, big: bool) -> void:
    _starburst(x, 2.2, z, color, 6.0 if big else 3.5)
    _ring(x, z, color, 5.5 if big else 3.2, 0.8)
    _burst(x, 1.6, z, color, 36 if big else 16, 6.0 if big else 4.0, 0.9)

func _update_fx(dt: float) -> void:
    for p in fx_parts:
        var d: Dictionary = p
        if float(d["life"]) <= 0.0:
            continue
        d["life"] = float(d["life"]) - dt
        var m: MeshInstance3D = d["m"]
        if float(d["life"]) <= 0.0:
            m.visible = false
            continue
        d["vy"] = float(d["vy"]) - 9.0 * dt
        m.position.x += float(d["vx"]) * dt
        m.position.y = maxf(0.05, m.position.y + float(d["vy"]) * dt)
        m.position.z += float(d["vz"]) * dt
        var k: float = float(d["life"]) / float(d["max"])
        var mat: StandardMaterial3D = m.material_override as StandardMaterial3D
        mat.albedo_color.a = k
        m.scale = Vector3.ONE * float(d["size"]) * (0.5 + k)
    for s in fx_stars:
        var d: Dictionary = s
        if float(d["life"]) <= 0.0:
            continue
        d["life"] = float(d["life"]) - dt
        var m: MeshInstance3D = d["m"]
        if float(d["life"]) <= 0.0:
            m.visible = false
            continue
        var k: float = float(d["life"]) / float(d["max"])
        var smat: StandardMaterial3D = m.material_override as StandardMaterial3D
        smat.albedo_color.a = k
        m.scale = Vector3.ONE * float(d["size"]) * (1.2 - k * 0.6) * 0.4
    for r in fx_rings:
        var d: Dictionary = r
        if float(d["life"]) <= 0.0:
            continue
        d["life"] = float(d["life"]) - dt
        var m: MeshInstance3D = d["m"]
        if float(d["life"]) <= 0.0:
            m.visible = false
            continue
        var k: float = float(d["life"]) / float(d["max"])
        var rmat: StandardMaterial3D = m.material_override as StandardMaterial3D
        rmat.albedo_color.a = k * 0.9
        var sz: float = float(d["size"]) * (1.1 - k)
        m.scale = Vector3(sz, 0.1, sz)
    for pp in pops:
        var d: Dictionary = pp
        if float(d["life"]) <= 0.0:
            continue
        d["life"] = float(d["life"]) - dt
        var n: Label3D = d["n"]
        if float(d["life"]) <= 0.0:
            n.visible = false
            continue
        d["y"] = float(d["y"]) + dt * 1.3
        n.position.y = float(d["y"])
        n.modulate.a = clampf(float(d["life"]) * 2.0, 0.0, 1.0)

func _pop(text: String, x: float, z: float, color: Color) -> void:
    var pick: Dictionary = pops[0]
    for pp in pops:
        var d: Dictionary = pp
        if float(d["life"]) <= 0.0:
            pick = d
            break
    pick["life"] = 1.1
    pick["y"] = 2.8
    var n: Label3D = pick["n"]
    n.text = text
    n.modulate = color
    n.position = Vector3(x, 2.8, z)
    n.visible = true

# ---------------------------------------------------------------- hud
func _mk_label(size: Vector2, fsize: int, border: Color, align: int) -> Label:
    var lb: Label = Label.new()
    lb.custom_minimum_size = size
    lb.size = size
    lb.clip_text = true
    lb.horizontal_alignment = align as HorizontalAlignment
    lb.add_theme_font_size_override("font_size", fsize)
    lb.add_theme_color_override("font_color", _col("#f5d0fe"))
    var sb: StyleBoxFlat = StyleBoxFlat.new()
    sb.bg_color = Color(0.14, 0.05, 0.26, 0.86)
    sb.border_color = border
    sb.set_border_width_all(2)
    sb.set_corner_radius_all(10)
    sb.content_margin_left = 10
    sb.content_margin_right = 10
    sb.content_margin_top = 4
    sb.content_margin_bottom = 4
    lb.add_theme_stylebox_override("normal", sb)
    hud_layer.add_child(lb)
    return lb

func _build_hud() -> void:
    if has_node("HudLayer"):
        return
    hud_layer = CanvasLayer.new()
    hud_layer.name = "HudLayer"
    add_child(hud_layer)
    lb_tl = _mk_label(Vector2(160, 60), 15, _col("#f0abfc"), HORIZONTAL_ALIGNMENT_LEFT)
    lb_score = _mk_label(Vector2(176, 60), 15, _col("#fde047"), HORIZONTAL_ALIGNMENT_RIGHT)
    lb_sub = _mk_label(Vector2(560, 60), 15, _col("#a3e635"), HORIZONTAL_ALIGNMENT_LEFT)
    lb_hint = _mk_label(Vector2(900, 60), 14, _col("#67e8f9"), HORIZONTAL_ALIGNMENT_CENTER)
    lb_toast = Label.new()
    lb_toast.add_theme_font_size_override("font_size", 40)
    lb_toast.add_theme_color_override("font_color", _col("#fde68a"))
    lb_toast.add_theme_color_override("font_outline_color", _col("#3b0764"))
    lb_toast.add_theme_constant_override("outline_size", 10)
    lb_toast.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
    hud_layer.add_child(lb_toast)
    for i in range(3):
        var card: Label = _mk_label(Vector2(200, 76), 14, _col("#f0abfc"), HORIZONTAL_ALIGNMENT_CENTER)
        card.visible = false
        var pips: Array = []
        for j in range(5):
            var pr: ColorRect = ColorRect.new()
            pr.size = Vector2(18, 18)
            pr.position = Vector2(100.0 - 5.0 * 11.0 + float(j) * 22.0, 28)
            card.add_child(pr)
            pips.append(pr)
        var bar: ColorRect = ColorRect.new()
        bar.size = Vector2(180, 7)
        bar.position = Vector2(10, 62)
        card.add_child(bar)
        cards.append({"label": card, "pips": pips, "bar": bar})

func _toast(text: String, sec: float) -> void:
    lb_toast.text = text
    lb_toast.modulate.a = 1.0
    toast_t = sec

func _update_rail(vs: Vector2) -> void:
    var cnt: Array = [0, 0, 0, 0]
    for k in c_contents:
        cnt[int(k)] += 1
    var n: int = mini(tickets.size(), 3)
    var total_w: float = float(n) * 200.0 + float(maxi(0, n - 1)) * 14.0
    for i in range(cards.size()):
        var cd: Dictionary = cards[i]
        var lb: Label = cd["label"]
        if i >= n:
            lb.visible = false
            continue
        var t: Ticket = tickets[i]
        lb.visible = true
        lb.position = Vector2(vs.x * 0.5 - total_w * 0.5 + float(i) * 214.0, 78)
        lb.text = t.pname
        lb.add_theme_color_override("font_color", t.color)
        var sbx: StyleBoxFlat = lb.get_theme_stylebox("normal") as StyleBoxFlat
        if sbx != null:
            sbx.border_color = t.color
            sbx.set_border_width_all(3)
        var c2: Array = cnt.duplicate()
        var pips: Array = cd["pips"]
        for j in range(pips.size()):
            var pr: ColorRect = pips[j]
            if j < t.recipe.size():
                var kk: int = int(t.recipe[j])
                var on: bool = int(c2[kk]) > 0
                if on:
                    c2[kk] = int(c2[kk]) - 1
                var pc: Color = kind_col[kk]
                pr.color = Color(pc.r, pc.g, pc.b, 1.0 if on else 0.3)
                pr.visible = true
                pr.position.x = 100.0 - float(t.recipe.size()) * 11.0 + float(j) * 22.0
            else:
                pr.visible = false
        var bar: ColorRect = cd["bar"]
        bar.size.x = 180.0 * clampf(t.ttl / t.tmax, 0.0, 1.0)
        bar.color = t.color

func _update_hud() -> void:
    var raw_vs: Vector2 = get_viewport().get_visible_rect().size
    var vs: Vector2 = Vector2(maxf(raw_vs.x, 1280.0), maxf(raw_vs.y, 720.0))
    lb_tl.position = Vector2(12, 10)
    lb_score.position = Vector2(vs.x - 188.0, 10)
    lb_sub.position = Vector2(12, vs.y - 70.0)
    lb_hint.position = Vector2(180, 10)
    lb_hint.size = Vector2(maxf(100.0, vs.x - 180.0 - 196.0), 60)
    lb_toast.position = Vector2(0, vs.y * 0.38)
    lb_toast.size = Vector2(vs.x, 60)
    var need: int = int(_rf("stirTaps"))
    lb_tl.text = "Round " + str(round_i + 1) + "/" + str(NR) + "\nTime " + str(int(ceil(time_left))) + "s"
    lb_score.text = "Score " + str(score) + "\nx" + ("%.1f" % _mult()) + " | Streak " + str(streak)
    var carry_txt: String = "P1 hands empty"
    var p1: Pl = pl[0]
    if p1.carry >= 0:
        carry_txt = "P1 carries " + str(kind_name[p1.carry])
    var pot_txt: String = c_state
    if c_state == "stirring" or c_state == "ready":
        pot_txt += " " + str(c_stir) + "/" + str(need)
    var well_txt: String = "ready"
    if well_cd > 0.0:
        well_txt = ("%.1f" % well_cd) + "s"
    if phase == "title":
        lb_sub.text = "Press SPACE or ENTER to open the kitchen\nReady"
    else:
        lb_sub.text = carry_txt + " | Pot: " + pot_txt + "\nLives " + str(lives) + " | Served " + str(served) + "/" + str(int(_rf("quota"))) + " | Well " + well_txt
    var role_txt: String = "P2"
    if ai_role == 0:
        role_txt = "P1"
    var ai_txt: String = "OFF"
    if ai_on:
        ai_txt = "ON"
    lb_hint.text = "P1 WASD+SPACE: grab / drop / shoo   |   P2 Arrows+ENTER: crystal / stir / zap\nAI buddy (" + role_txt + "): " + ai_txt + "  [Tab]   R: restart"
    if phase == "title":
        lb_toast.text = "CRITTER BREW CAULDRON - press SPACE or ENTER"
        lb_toast.modulate.a = 1.0
    elif toast_t <= 0.0 and phase != "won" and phase != "lost":
        lb_toast.modulate.a = 0.0
    _update_rail(vs)

# ---------------------------------------------------------------- logic helpers
func _mult() -> float:
    return minf(_pf("maxMult"), 1.0 + _pf("comboStep") * float(streak))

func _multi_eq(a: Array, b: Array) -> bool:
    if a.size() != b.size():
        return false
    var c: Array = [0, 0, 0, 0]
    for k in a:
        c[int(k)] += 1
    for k in b:
        c[int(k)] -= 1
    for v in c:
        if int(v) != 0:
            return false
    return true

func _sub_multi(a: Array, b: Array) -> bool:
    var c: Array = [0, 0, 0, 0]
    for k in b:
        c[int(k)] += 1
    for k in a:
        c[int(k)] -= 1
        if int(c[int(k)]) < 0:
            return false
    return true

func _sorted_tickets() -> Array:
    var out: Array = tickets.duplicate()
    out.sort_custom(func(a: Ticket, b: Ticket) -> bool: return a.ttl < b.ttl)
    return out

func _remaining(t: Ticket) -> Array:
    var rem: Array = t.recipe.duplicate()
    for k in c_contents:
        var i: int = rem.find(k)
        if i >= 0:
            rem.remove_at(i)
    return rem

func _plan_ticket() -> Ticket:
    for t_obj in _sorted_tickets():
        var t: Ticket = t_obj
        if _sub_multi(c_contents, t.recipe):
            return t
    return null

func _plan_or_first() -> Ticket:
    var t: Ticket = _plan_ticket()
    if t == null and c_contents.is_empty():
        var s: Array = _sorted_tickets()
        if not s.is_empty():
            t = s[0]
    return t

func _locked() -> bool:
    return c_state == "stirring"

func _find_ticket(id: int) -> Ticket:
    for t_obj in tickets:
        var t: Ticket = t_obj
        if t.id == id:
            return t
    return null

func _eval_cauldron() -> void:
    if c_contents.is_empty():
        c_state = "empty"
        c_stir = 0
        c_brew_id = -1
        return
    var exact: Ticket = null
    var sub: bool = false
    for t_obj in _sorted_tickets():
        var t: Ticket = t_obj
        if exact == null and _multi_eq(c_contents, t.recipe):
            exact = t
        if _sub_multi(c_contents, t.recipe):
            sub = true
    if c_stir > 0 and c_brew_id >= 0:
        var bt: Ticket = _find_ticket(c_brew_id)
        if bt != null and _multi_eq(c_contents, bt.recipe):
            c_state = "stirring"
            return
        c_stir = 0
        c_brew_id = -1
    if exact != null:
        c_state = "ready"
        c_brew_id = exact.id
    elif sub:
        c_state = "filling"
        c_brew_id = -1
    else:
        if c_state != "sour":
            c_sour_t = _pf("sourFlush")
        c_state = "sour"
        c_brew_id = -1

func _add_ingredient(k: int, from_flight: bool) -> void:
    c_contents.append(k)
    c_pulse = 1.0
    _celebrate(cx, cz, kind_col[k], false)
    _sfx("crystal" if from_flight else "drop")
    _eval_cauldron()
    if c_state == "sour":
        var pen: int = int(_pf("sourPenalty"))
        score = maxi(0, score - pen)
        streak = 0
        _pop("FIZZLE! -" + str(pen), cx, cz, _col("#bef264"))
        _sfx("sour")
        shake = 0.4

func _serve() -> void:
    var t: Ticket = _find_ticket(c_brew_id)
    if t == null:
        c_stir = 0
        _eval_cauldron()
        return
    if since_serve > _pf("comboWindow"):
        streak = 0
    var m: float = _mult()
    var fresh: int = int(round(_pf("freshMax") * clampf(t.ttl / t.tmax, 0.0, 1.0)))
    var pts: int = int(round((_pf("perItem") * float(t.recipe.size()) + float(fresh)) * m))
    score += pts
    served += 1
    total_served += 1
    streak += 1
    best_streak = maxi(best_streak, streak)
    since_serve = 0.0
    tickets.erase(t)
    c_contents = []
    c_stir = 0
    c_brew_id = -1
    c_state = "empty"
    _celebrate(cx, cz, t.color, true)
    _sfx("serve")
    shake = 0.35
    var extra: String = ""
    if m > 1.0:
        extra = " x" + ("%.1f" % m)
    _pop("+" + str(pts) + extra, cx, cz + 0.5, _col("#fde047"))
    var nc: int = 1 + mini(2, streak - 1)
    for i in range(nc):
        _spawn_coin()
    if streak >= 2:
        _voice("guide_celebrate")
    if served >= int(_rf("quota")):
        _round_clear()

func _spawn_coin() -> void:
    var a: float = _rnd(0.0, TAU)
    var r: float = _rnd(2.2, 3.4)
    _spawn_coin_at(clampf(cx + cos(a) * r, -arena_x, arena_x), clampf(cz + 1.0 + sin(a) * r * 0.8, -arena_z, arena_z))

func _spawn_coin_at(x: float, z: float) -> void:
    for i in range(coin_pool.size()):
        var d: Dictionary = coin_pool[i]
        if not bool(d["used"]):
            d["used"] = true
            var c: Coin = Coin.new()
            c.x = clampf(x, -arena_x, arena_x)
            c.z = clampf(z, -arena_z, arena_z)
            c.ttl = _pf("coinLife")
            c.t = _rnd(0.0, 6.0)
            c.slot = i
            var v: Node3D = d["v"]
            v.visible = true
            v.position = Vector3(c.x, 0, c.z)
            coins.append(c)
            return

func _spawn_ticket() -> void:
    var pool: Array = (R.get("pool", [[0]]) as Array)[mini(round_i, (R.get("pool", [[0]]) as Array).size() - 1)]
    var pi: int = int(pool[rng.randi() % pool.size()])
    var pot: Dictionary = potions[mini(pi, potions.size() - 1)]
    var t: Ticket = Ticket.new()
    ticket_serial += 1
    t.id = ticket_serial
    t.pname = str(pot["name"])
    for rk in (pot["recipe"] as Array):
        t.recipe.append(int(rk))
    t.color = pot["color"]
    t.ttl = _rf("patience")
    t.tmax = t.ttl
    tickets.append(t)
    _eval_cauldron()
    if lamp_vis.size() > 0:
        _play(lamp_vis[0] as Node3D, "activate")
    _sfx("start")

func _spawn_gremlin() -> void:
    if gremlins.size() >= int(_rf("gremlinMax")):
        return
    for i in range(gremlin_pool.size()):
        var d: Dictionary = gremlin_pool[i]
        if bool(d["used"]):
            continue
        var side: float = _rnd(0.0, 1.0)
        var g: Gremlin = Gremlin.new()
        if side < 0.4:
            g.x = -11.8
            g.z = _rnd(-3.0, 4.0)
        elif side < 0.8:
            g.x = 11.8
            g.z = _rnd(-3.0, 4.0)
        else:
            g.x = _rnd(-8.0, 8.0)
            g.z = 7.4
        d["used"] = true
        g.slot = i
        g.hop_t = _rnd(0.0, 6.0)
        (d["v"] as Node3D).visible = true
        gremlins.append(g)
        gremlins_seen += 1
        if gremlins_seen == 1:
            _toast("Slime gremlins! P2: zap them!", 2.2)
            _voice("guide_fetch")
        _ring(g.x, g.z, _col("#4ade80"), 2.5, 0.6)
        return

func _free_gremlin_slot(g: Gremlin) -> void:
    var d: Dictionary = gremlin_pool[g.slot]
    d["used"] = false
    (d["v"] as Node3D).visible = false

func _kill_gremlin(g: Gremlin, zapped: bool) -> void:
    gremlins.erase(g)
    _free_gremlin_slot(g)
    if zapped:
        _celebrate(g.x, g.z, _col("#4ade80"), true)
        _sfx("zap")
        zaps += 1
        var zs: int = int(_pf("zapScore"))
        score += zs
        _pop("ZAP +" + str(zs), g.x, g.z, _col("#86efac"))
        if g.loot_t == "patch" and g.loot_i >= 0:
            var p: Patch = patches[g.loot_i]
            p.ready = true
            p.regrow_t = 0.0
            _pop("Saved!", p.x, p.z, _col("#a7f3d0"))
        _spawn_coin_at(g.x, g.z)

func _gremlin_target(g: Gremlin) -> void:
    var best_t: String = ""
    var best_i: int = -1
    var bd: float = 1e9
    for i in range(patches.size()):
        var p: Patch = patches[i]
        if p.ready:
            var d: float = Vector2(p.x - g.x, p.z - g.z).length()
            if d < bd:
                bd = d
                best_t = "patch"
                best_i = i
    if not c_contents.is_empty():
        var d2: float = Vector2(cx - g.x, cz - g.z).length() - 1.2
        if d2 < bd:
            bd = d2
            best_t = "cauldron"
            best_i = -1
    var p1: Pl = pl[0]
    if p1.carry >= 0:
        var d3: float = Vector2(p1.x - g.x, p1.z - g.z).length()
        if d3 < bd:
            bd = d3
            best_t = "player"
            best_i = -1
    g.tk_t = best_t
    g.tk_i = best_i

func _steal(g: Gremlin) -> void:
    var tt: String = g.tk_t
    var ti: int = g.tk_i
    if tt == "":
        return
    g.tk_t = ""
    g.rt = 0.0
    if tt == "patch":
        var p: Patch = patches[ti]
        if not p.ready:
            return
        p.ready = false
        p.regrow_t = _rf("regrow") + 1.5
        g.loot_t = "patch"
        g.loot_i = ti
    elif tt == "cauldron":
        if c_contents.is_empty():
            return
        c_contents.pop_back()
        c_stir = 0
        c_brew_id = -1
        g.loot_t = "cauldron"
        _eval_cauldron()
    elif tt == "player":
        var p1: Pl = pl[0]
        if p1.carry < 0:
            return
        g.loot_t = "carry"
        p1.carry = -1
    g.state = "flee"
    g.fx = 1.0 if g.x >= 0.0 else -1.0
    stolen += 1
    _sfx("steal")
    shake = 0.25
    _pop("Stolen!", g.x, g.z, _col("#fca5a5"))
    _burst(g.x, 0.8, g.z, _col("#4ade80"), 10, 3.0, 0.6)

func _update_gremlins(dt: float) -> void:
    var sp: float = _rf("gremlinSpeed")
    var p1: Pl = pl[0]
    for g_obj in gremlins.duplicate():
        var g: Gremlin = g_obj
        g.hop_t += dt * 9.0
        if g.stun > 0.0:
            g.stun -= dt
            continue
        if g.state == "hunt":
            g.rt -= dt
            var stale: bool = g.tk_t == ""
            if g.tk_t == "patch" and g.tk_i >= 0 and not (patches[g.tk_i] as Patch).ready:
                stale = true
            if g.rt <= 0.0 or stale:
                _gremlin_target(g)
                g.rt = 0.4
            var tx: float = cx
            var tz: float = cz + 2.6
            var reach: float = 0.3
            if g.tk_t == "patch":
                var pp: Patch = patches[g.tk_i]
                tx = pp.x
                tz = pp.z
                reach = 1.0
            elif g.tk_t == "cauldron":
                tx = cx
                tz = cz
                reach = c_r + 0.9
            elif g.tk_t == "player":
                tx = p1.x
                tz = p1.z
                reach = 1.0
            var dx: float = tx - g.x
            var dz: float = tz - g.z
            var d: float = sqrt(dx * dx + dz * dz)
            if d > reach:
                g.x += dx / d * sp * dt
                g.z += dz / d * sp * dt
                g.face = atan2(dx, dz)
            elif g.tk_t != "":
                _steal(g)
        else:
            g.x += g.fx * sp * 1.25 * dt
            g.face = atan2(g.fx, 0.0)
            if absf(g.x) > 11.9:
                _kill_gremlin(g, false)
                _pop("Got away...", clampf(g.x, -10.0, 10.0), g.z, _col("#fca5a5"))

func _update_coins(dt: float) -> void:
    for c_obj in coins.duplicate():
        var c: Coin = c_obj
        c.ttl -= dt
        c.t += dt * 3.0
        var got: int = -1
        for i in range(2):
            var p: Pl = pl[i]
            if Vector2(p.x - c.x, p.z - c.z).length() < 1.25:
                got = i
        var d: Dictionary = coin_pool[c.slot]
        var v: Node3D = d["v"]
        if got >= 0 or c.ttl <= 0.0:
            if got >= 0:
                var cv: int = int(_pf("coinValue"))
                score += cv
                coins_got += 1
                _sfx("coin")
                _burst(c.x, 0.8, c.z, _col("#fde047"), 8, 3.0, 0.5)
                _pop("+" + str(cv), c.x, c.z, _col("#fde047"))
            d["used"] = false
            v.visible = false
            coins.erase(c)
            continue
        v.position = Vector3(c.x, 0.5 + sin(c.t) * 0.12, c.z)
        v.rotation.y = c.t
        v.visible = c.ttl > 2.0 or int(floor(c.ttl * 6.0)) % 2 == 0

# ---------------------------------------------------------------- player actions
func _nearest_patch(me: Pl, ready_only: bool) -> int:
    var best: int = -1
    var bd: float = _pf("grabR")
    for i in range(patches.size()):
        var p: Patch = patches[i]
        if ready_only and not p.ready:
            continue
        var d: float = Vector2(p.x - me.x, p.z - me.z).length()
        if d < bd:
            bd = d
            best = i
    return best

func _nearest_gremlin(me: Pl, r: float) -> Gremlin:
    var best: Gremlin = null
    var bd: float = r
    for g_obj in gremlins:
        var g: Gremlin = g_obj
        var d: float = Vector2(g.x - me.x, g.z - me.z).length()
        if d < bd:
            bd = d
            best = g
    return best

func _p1_action(me: Pl) -> void:
    me.hop = 1.0
    if me.carry < 0:
        var i: int = _nearest_patch(me, true)
        if i >= 0:
            var p: Patch = patches[i]
            p.ready = false
            p.regrow_t = _rf("regrow")
            p.bounce = 1.0
            me.carry = p.kind
            _sfx("grab")
            _burst(p.x, 1.4, p.z, kind_col[p.kind], 12, 3.5, 0.6)
            _ring(p.x, p.z, kind_col[p.kind], 2.6, 0.5)
            return
        var g: Gremlin = _nearest_gremlin(me, _pf("shooR"))
        if g != null:
            g.stun = 1.3
            var dx: float = g.x - me.x
            var dz: float = g.z - me.z
            var d: float = maxf(0.1, sqrt(dx * dx + dz * dz))
            g.x += dx / d * 2.2
            g.z += dz / d * 2.2
            _sfx("deny")
            _ring(g.x, g.z, _col("#c4b5fd"), 2.2, 0.4)
            _pop("Shoo!", g.x, g.z, _col("#c4b5fd"))
        return
    var dc: float = Vector2(cx - me.x, cz - me.z).length()
    if dc < c_drop:
        if _locked():
            _sfx("deny")
            _pop("Busy stirring!", cx, cz, _col("#fca5a5"))
            return
        var k: int = me.carry
        me.carry = -1
        _add_ingredient(k, false)
        return
    var pi: int = _nearest_patch(me, false)
    if pi >= 0 and (patches[pi] as Patch).kind == me.carry:
        var pp: Patch = patches[pi]
        pp.ready = true
        pp.regrow_t = 0.0
        me.carry = -1
        _sfx("drop")
        return
    me.carry = -1
    _sfx("deny")
    _burst(me.x, 1.0, me.z, _col("#9ca3af"), 8, 2.0, 0.4)

func _p2_action(me: Pl) -> void:
    me.hop = 1.0
    var g: Gremlin = _nearest_gremlin(me, _pf("zapR"))
    if g != null and me.cd <= 0.0:
        me.cd = _pf("zapCd")
        _ring(me.x, me.z, _col("#86efac"), 3.0, 0.4)
        _kill_gremlin(g, true)
        return
    if Vector2(wx - me.x, wz - me.z).length() < w_use:
        if well_cd > 0.0:
            _sfx("deny")
            return
        var slot: int = -1
        for i in range(flight_nodes.size()):
            if not (flight_nodes[i] as MeshInstance3D).visible:
                slot = i
                break
        if slot < 0:
            return
        well_cd = w_cd
        (flight_nodes[slot] as MeshInstance3D).visible = true
        var f: Flight = Flight.new()
        f.slot = slot
        flights.append(f)
        _sfx("crystal")
        _ring(wx, wz, kind_col[3], 3.0, 0.6)
        _starburst(wx, 2.6, wz, kind_col[3], 3.0)
        return
    if Vector2(cx - me.x, cz - me.z).length() < c_stir_r and (c_state == "ready" or c_state == "stirring") and me.cd <= 0.0:
        me.cd = _pf("stirCd")
        c_stir += 1
        c_pulse = 1.0
        _sfx("stir")
        _burst(cx, 2.3, cz, _col("#fde68a"), 6, 2.5, 0.5)
        _eval_cauldron()
        if c_stir >= int(_rf("stirTaps")):
            _serve()

# ---------------------------------------------------------------- AI buddy
func _go_to(inp: Inp, me: Pl, tx: float, tz: float, stop: float) -> float:
    var dx: float = tx - me.x
    var dz: float = tz - me.z
    var d: float = sqrt(dx * dx + dz * dz)
    if d > stop:
        inp.x = dx / d
        inp.z = dz / d
    return d

func _ai_input(i: int, dt: float) -> Inp:
    var me: Pl = pl[i]
    var inp: Inp = Inp.new()
    me.tap -= dt
    if phase != "play":
        return inp
    var dist_c: float = Vector2(cx - me.x, cz - me.z).length()
    if i == 1:
        var g: Gremlin = _nearest_gremlin(me, _pf("zapR") * 0.85)
        if g != null and me.cd <= 0.0:
            inp.act = true
            return inp
        if c_state == "ready" or c_state == "stirring":
            _go_to(inp, me, cx + 1.2, cz + 1.5, 0.2)
            if dist_c < c_stir_r * 0.95 and me.tap <= 0.0:
                inp.act = true
                me.tap = 0.14
            return inp
        var pt: Ticket = _plan_or_first()
        var need_crystal: bool = pt != null and _remaining(pt).has(3) and flights.is_empty() and not _locked()
        if need_crystal:
            var d: float = _go_to(inp, me, wx - 1.5, wz + 0.3, 0.4)
            if d < 0.7 and well_cd <= 0.0:
                inp.act = true
            return inp
        var gc: Gremlin = _nearest_gremlin(me, 12.0)
        if gc != null:
            _go_to(inp, me, gc.x, gc.z, 1.4)
            return inp
        _go_to(inp, me, 2.6, 1.2, 0.6)
        return inp
    # P1 buddy: haul mushrooms
    var state: String = c_state
    if me.carry >= 0:
        var pt0: Ticket = _plan_or_first()
        if pt0 == null or not _remaining(pt0).has(me.carry):
            var bp: Patch = null
            for p_obj in patches:
                var pp: Patch = p_obj
                if pp.kind == me.carry:
                    bp = pp
                    break
            if bp != null:
                var d0: float = _go_to(inp, me, bp.x + 1.2, bp.z, 0.4)
                if d0 < 0.7 and me.tap <= 0.0:
                    inp.act = true
                    me.tap = 0.3
            return inp
        _go_to(inp, me, cx - 1.2, cz + 1.5, 0.2)
        if dist_c < c_drop * 0.95 and not _locked() and state != "ready" and state != "sour" and me.tap <= 0.0:
            inp.act = true
            me.tap = 0.3
        return inp
    var ptp: Ticket = _plan_or_first()
    if ptp != null and state != "ready" and state != "stirring" and state != "sour":
        var rem: Array = []
        for k in _remaining(ptp):
            if int(k) != 3:
                rem.append(k)
        if not rem.is_empty():
            var kk: int = int(rem[0])
            for q in rem:
                for p_obj in patches:
                    var pq: Patch = p_obj
                    if pq.kind == int(q) and pq.ready:
                        kk = int(q)
                        break
                if kk != int(rem[0]):
                    break
            var tp: Patch = null
            for p_obj in patches:
                var pr: Patch = p_obj
                if pr.kind == kk:
                    tp = pr
                    break
            if tp != null:
                var d1: float = _go_to(inp, me, tp.x + 1.2, tp.z, 0.4)
                if d1 < 0.7 and tp.ready and me.tap <= 0.0:
                    inp.act = true
                    me.tap = 0.3
                return inp
    var gs: Gremlin = _nearest_gremlin(me, 7.0)
    if gs != null:
        var d2: float = _go_to(inp, me, gs.x, gs.z, 0.8)
        if d2 < _pf("shooR") * 0.8 and me.tap <= 0.0:
            inp.act = true
            me.tap = 0.5
        return inp
    _go_to(inp, me, -2.2, 1.8, 0.6)
    return inp

# ---------------------------------------------------------------- input
func _key_edge(code: int) -> bool:
    var now: bool = Input.is_key_pressed(code as Key)
    var was: bool = bool(prev_keys.get(code, false))
    prev_keys[code] = now
    return now and not was

func _human_input(i: int) -> Inp:
    var inp: Inp = Inp.new()
    var x: float = 0.0
    var z: float = 0.0
    if i == 0:
        if Input.is_key_pressed(KEY_A) or (Input.is_action_pressed("move_left") and not Input.is_key_pressed(KEY_LEFT)):
            x -= 1.0
        if Input.is_key_pressed(KEY_D) or (Input.is_action_pressed("move_right") and not Input.is_key_pressed(KEY_RIGHT)):
            x += 1.0
        if Input.is_key_pressed(KEY_W) or (Input.is_action_pressed("move_forward") and not Input.is_key_pressed(KEY_UP)):
            z -= 1.0
        if Input.is_key_pressed(KEY_S) or (Input.is_action_pressed("move_back") and not Input.is_key_pressed(KEY_DOWN)):
            z += 1.0
        inp.act = bool(edge.get("space", false)) or bool(edge.get("jump", false)) or bool(edge.get("accept", false))
    else:
        if Input.is_key_pressed(KEY_LEFT):
            x -= 1.0
        if Input.is_key_pressed(KEY_RIGHT):
            x += 1.0
        if Input.is_key_pressed(KEY_UP):
            z -= 1.0
        if Input.is_key_pressed(KEY_DOWN):
            z += 1.0
        inp.act = bool(edge.get("enter", false))
    # gamepads: device 0 -> P1, 1 -> P2, extra pads fold in (index mod 2)
    for dev_v in Input.get_connected_joypads():
        var dev: int = int(dev_v)
        if dev % 2 != i:
            continue
        var ax: float = Input.get_joy_axis(dev, JOY_AXIS_LEFT_X)
        var az: float = Input.get_joy_axis(dev, JOY_AXIS_LEFT_Y)
        if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_LEFT):
            ax = -1.0
        if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_RIGHT):
            ax = 1.0
        if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_UP):
            az = -1.0
        if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_DOWN):
            az = 1.0
        if Vector2(ax, az).length() < 0.18:
            ax = 0.0
            az = 0.0
        x += ax
        z += az
        var a_now: bool = Input.is_joy_button_pressed(dev, JOY_BUTTON_A)
        var a_was: bool = bool(pad_prev.get(dev, false))
        pad_prev[dev] = a_now
        if a_now and not a_was:
            inp.act = true
    var v: Vector2 = Vector2(x, z)
    if v.length() > 1.0:
        v = v.normalized()
    inp.x = v.x
    inp.z = v.y
    if v.length() > 0.01 or inp.act:
        seen[i] = true
    return inp

# ---------------------------------------------------------------- phases
func _reset_world() -> void:
    tickets.clear()
    for f_obj in flights:
        var f: Flight = f_obj
        (flight_nodes[f.slot] as MeshInstance3D).visible = false
    flights.clear()
    for g_obj in gremlins.duplicate():
        _kill_gremlin(g_obj as Gremlin, false)
    for c_obj in coins.duplicate():
        var c: Coin = c_obj
        var d: Dictionary = coin_pool[c.slot]
        d["used"] = false
        (d["v"] as Node3D).visible = false
    coins.clear()
    c_contents = []
    c_stir = 0
    c_state = "empty"
    c_sour_t = 0.0
    c_brew_id = -1
    c_pulse = 0.0
    for p_obj in patches:
        var p: Patch = p_obj
        p.ready = true
        p.regrow_t = 0.0
        p.bounce = 0.0
    well_cd = 0.0
    var starts: Array = [P.get("p1Start", {}), P.get("p2Start", {})]
    for i in range(2):
        var me: Pl = pl[i]
        var sd: Dictionary = starts[i]
        me.x = float(sd.get("x", 0.0))
        me.z = float(sd.get("z", 0.0))
        me.vx = 0.0
        me.vz = 0.0
        me.carry = -1
        me.cd = 0.0
        me.hop = 0.0
        me.body.position = Vector3(me.x, 0.92, me.z)

func _begin_round(r: int) -> void:
    round_i = r
    served = 0
    time_left = _rf("time")
    ticket_t = 0.4
    gremlin_t = 9.0
    since_serve = 99.0
    _reset_world()
    phase = "brief"
    phase_t = 0.0
    _toast("ROUND " + str(r + 1) + " - serve " + str(int(_rf("quota"))) + " potions!", _pf("briefTime"))
    _voice("guide_party_start")
    _sfx("start")

func _start_game() -> void:
    rng.seed = int(P.get("seed", 1))
    score = 0
    lives = int(_pf("lives"))
    streak = 0
    best_streak = 0
    total_served = 0
    zaps = 0
    stolen = 0
    coins_got = 0
    won = false
    lost = false
    gremlins_seen = 0
    ticket_serial = 0
    shake = 0.0
    _begin_round(0)
    _voice("guide_coop_join", true)

func _round_clear() -> void:
    var bonus: int = int(_pf("roundBonus")) + int(floor(time_left)) * int(_pf("timeBonusPerSec"))
    score += bonus
    phase = "clear"
    phase_t = 0.0
    _celebrate(cx, cz, _col("#fde047"), true)
    _celebrate(cx - 3.0, cz + 2.0, _col("#f0abfc"), true)
    _celebrate(cx + 3.0, cz + 2.0, _col("#67e8f9"), true)
    _toast("ROUND CLEAR! +" + str(bonus), _pf("clearTime"))
    _sfx("clear")
    _voice("guide_celebrate")

func _lose_game(why_txt: String) -> void:
    if phase == "lost":
        return
    phase = "lost"
    phase_t = 0.0
    lost = true
    _sfx("lose")
    _toast(why_txt + "  Press SPACE / ENTER / R to retry", 99.0)
    _voice("guide_follow")

func _win_game() -> void:
    phase = "won"
    phase_t = 0.0
    won = true
    _sfx("win")
    _voice("guide_party_win", true)
    var cols: Array = ["#fde047", "#f0abfc", "#67e8f9", "#a3e635", "#fb7185"]
    for i in range(5):
        _celebrate(cx + _rnd(-5.0, 5.0), cz + _rnd(-1.0, 4.0), _col(str(cols[i])), true)
    _toast("ALL ORDERS BREWED! Score " + str(score) + "  (SPACE / R to play again)", 99.0)

func _update_play(dt: float) -> void:
    time_left -= dt
    since_serve += dt
    if time_left <= 0.0:
        time_left = 0.0
        _lose_game("CLOSING TIME!")
        return
    ticket_t -= dt
    if ticket_t <= 0.0 and tickets.size() < int(_rf("maxTickets")) and served + tickets.size() < int(_rf("quota")):
        _spawn_ticket()
        ticket_t = _rf("ticketGap")
    for t_obj in tickets.duplicate():
        var t: Ticket = t_obj
        t.ttl -= dt
        if t.ttl <= 0.0:
            tickets.erase(t)
            lives -= 1
            streak = 0
            _sfx("expire")
            shake = 0.5
            _pop("ORDER LOST", cx, cz + 1.0, _col("#fca5a5"))
            _eval_cauldron()
            if lives <= 0:
                _lose_game("NO PATIENCE LEFT!")
                return
    gremlin_t -= dt
    if gremlin_t <= 0.0:
        _spawn_gremlin()
        gremlin_t = _rf("gremlinGap") * _rnd(0.8, 1.25)
    _update_gremlins(dt)
    _update_coins(dt)
    for p_obj in patches:
        var p: Patch = p_obj
        if not p.ready:
            p.regrow_t -= dt
            if p.regrow_t <= 0.0:
                p.ready = true
                _ring(p.x, p.z, kind_col[p.kind], 2.4, 0.5)
    well_cd = maxf(0.0, well_cd - dt)
    for f_obj in flights.duplicate():
        var f: Flight = f_obj
        f.t += dt
        var u: float = clampf(f.t / w_flight, 0.0, 1.0)
        var fn: MeshInstance3D = flight_nodes[f.slot]
        fn.position = Vector3(_lerpf2(wx, cx, u), _lerpf2(2.6, 2.4, u) + 4.0 * 3.2 * u * (1.0 - u), _lerpf2(wz, cz, u))
        fn.rotation.y += dt * 8.0
        if u >= 1.0:
            fn.visible = false
            flights.erase(f)
            if _locked():
                _sfx("deny")
                _pop("Fizzled", cx, cz, _col("#fca5a5"))
            else:
                _add_ingredient(3, true)
    _eval_cauldron()
    if c_state == "sour":
        c_sour_t -= dt
        if c_sour_t <= 0.0:
            c_contents = []
            c_stir = 0
            _burst(cx, 2.3, cz, _col("#84cc16"), 20, 3.0, 0.8)
            _eval_cauldron()

func _step(dt: float) -> void:
    phase_t += dt
    t_now += dt
    shake = maxf(0.0, shake - dt * 1.5)
    if toast_t > 0.0:
        toast_t -= dt
        if toast_t <= 0.0 and phase != "won" and phase != "lost" and phase != "title":
            lb_toast.modulate.a = 0.0
    # edges
    edge["space"] = _key_edge(KEY_SPACE)
    edge["enter"] = _key_edge(KEY_ENTER)
    edge["tab"] = _key_edge(KEY_TAB)
    edge["r"] = _key_edge(KEY_R)
    edge["jump"] = Input.is_action_just_pressed("jump") and not Input.is_key_pressed(KEY_ENTER)
    edge["accept"] = Input.is_action_just_pressed("ui_accept") and not Input.is_key_pressed(KEY_ENTER)
    if bool(edge["tab"]):
        ai_manual = true
        ai_on = not ai_on
    if bool(edge["r"]):
        _start_game()
        return
    if not ai_manual:
        ai_on = not (bool(seen[0]) and bool(seen[1]))
    ai_role = 0 if (bool(seen[1]) and not bool(seen[0])) else 1
    var hum: Array = [_human_input(0), _human_input(1)]
    var ins: Array = []
    for i in range(2):
        if ai_on and ai_role == i:
            ins.append(_ai_input(i, dt))
        else:
            ins.append(hum[i])
    var any_act: bool = (ins[0] as Inp).act or (ins[1] as Inp).act
    if phase == "title":
        if any_act or phase_t > _pf("titleAuto"):
            _start_game()
    elif phase == "won" or phase == "lost":
        if phase_t > 1.0 and (bool(edge["space"]) or bool(edge["enter"]) or any_act):
            _start_game()
    elif phase == "brief":
        if phase_t > _pf("briefTime"):
            phase = "play"
            phase_t = 0.0
    elif phase == "clear":
        if phase_t > _pf("clearTime"):
            if round_i + 1 < NR:
                _begin_round(round_i + 1)
            else:
                _win_game()
    # players
    var spd: Dictionary = P.get("speeds", {})
    for i in range(2):
        var me: Pl = pl[i]
        var inp: Inp = ins[i]
        var sp: float = float(spd.get("p1" if i == 0 else "p2", 7.0))
        me.vx += (inp.x * sp - me.vx) * minf(1.0, dt * 14.0)
        me.vz += (inp.z * sp - me.vz) * minf(1.0, dt * 14.0)
        me.body.velocity = Vector3(me.vx, -1.0, me.vz)
        me.body.move_and_slide()
        me.x = clampf(me.body.position.x, -arena_x, arena_x)
        me.z = clampf(me.body.position.z, -arena_z, arena_z)
        var dx: float = me.x - cx
        var dz: float = me.z - cz
        var d: float = sqrt(dx * dx + dz * dz)
        if d < c_r + 0.55:
            if d < 0.01:
                dx = 0.0
                dz = 1.0
                d = 1.0
            me.x = cx + dx / d * (c_r + 0.55)
            me.z = cz + dz / d * (c_r + 0.55)
        dx = me.x - wx
        dz = me.z - wz
        d = sqrt(dx * dx + dz * dz)
        if d < 1.5:
            if d < 0.01:
                dx = 0.0
                dz = 1.0
                d = 1.0
            me.x = wx + dx / d * 1.5
            me.z = wz + dz / d * 1.5
        me.body.position = Vector3(me.x, 0.92, me.z)
        me.speed = sqrt(me.vx * me.vx + me.vz * me.vz)
        if me.speed > 0.4:
            me.face = lerp_angle(me.face, atan2(me.vx, me.vz), clampf(dt * 14.0, 0.0, 1.0))
        me.cd = maxf(0.0, me.cd - dt)
        me.hop = maxf(0.0, me.hop - dt * 4.0)
        if inp.act and phase == "play":
            if i == 0:
                _p1_action(me)
            else:
                _p2_action(me)
    if phase == "play":
        _update_play(dt)
    elif phase == "brief" or phase == "clear":
        _update_coins(dt)

func _animate(dt: float) -> void:
    var t: float = t_now
    for i in range(2):
        var me: Pl = pl[i]
        me.vis.position = Vector3(me.x, sin(me.hop * PI) * 0.5, me.z)
        me.vis.rotation.y = me.face
        if me.vis.has_meta("ap"):
            _play(me.vis, "walk" if me.speed > 0.6 else "idle")
        me.tag.position = Vector3(me.x, 3.2, me.z)
        var is_ai: bool = ai_on and ai_role == i
        var base_txt: String = "P1" if i == 0 else "P2"
        var tag_txt: String = base_txt
        if is_ai:
            tag_txt += " AI"
        if me.tag.text != tag_txt:
            me.tag.text = tag_txt
        if me.carry >= 0:
            me.orb.visible = true
            me.orb.position = Vector3(me.x, 2.6 + sin(t * 6.0) * 0.08, me.z)
            var mat: StandardMaterial3D = me.orb.material_override as StandardMaterial3D
            mat.albedo_color = kind_col[me.carry]
            mat.emission = kind_col[me.carry]
        else:
            me.orb.visible = false
    for i in range(patches.size()):
        var p: Patch = patches[i]
        p.bounce = maxf(0.0, p.bounce - dt * 2.2)
        var sq: float = 1.0 + sin(p.bounce * 12.0) * 0.25 * p.bounce
        var inv: float = 1.0 / sqrt(sq)
        p.vis.scale = Vector3(inv, sq, inv)
        p.orb.visible = p.ready
        p.orb.position = Vector3(p.x, 2.3 + sin(t * 3.0 + float(i)) * 0.15, p.z)
        var rc: Color = kind_col[p.kind]
        var pra: float = 0.25
        if p.ready:
            pra = 0.8
        var prm: StandardMaterial3D = p.ring.material_override as StandardMaterial3D
        prm.albedo_color = Color(rc.r, rc.g, rc.b, pra)
    for lv in lamp_vis:
        _idle_if_stopped(lv as Node3D)
    c_pulse = maxf(0.0, c_pulse - dt * 3.0)
    var lc: Color = _col("#312e81")
    if c_state == "sour":
        lc = _col("#4d7c0f")
    elif not c_contents.is_empty():
        lc = Color(0, 0, 0)
        for k in c_contents:
            var kc: Color = kind_col[int(k)]
            lc = Color(lc.r + kc.r, lc.g + kc.g, lc.b + kc.b)
        var inv_n: float = 1.0 / float(c_contents.size())
        lc = Color(lc.r * inv_n, lc.g * inv_n, lc.b * inv_n)
    liquid_mat.albedo_color = lc
    liquid_mat.emission = lc
    var need: float = maxf(1.0, _rf("stirTaps"))
    var em: float = 0.5 + c_pulse * 1.2 + float(c_stir) / need
    if c_state == "ready":
        em += 0.6 + sin(t * 10.0) * 0.4
    liquid_mat.emission_energy_multiplier = em
    liquid.position.y = 2.2 + sin(t * 5.0) * 0.02
    var spin: float = 1.0
    if c_state == "stirring":
        spin = 6.0 + 10.0 * float(c_stir) / need
    spoon.rotation.y += dt * spin
    spoon.position = Vector3(cos(t * 3.0) * 0.2, 2.4, sin(t * 3.0) * 0.2)
    var ra: float = 0.4
    if c_state == "ready":
        ra = 0.6 + sin(t * 10.0) * 0.3
    var crm: StandardMaterial3D = c_ring.material_override as StandardMaterial3D
    crm.albedo_color.a = ra
    fire_light.light_energy = 2.4 + sin(t * 17.0) * 0.4 + sin(t * 9.3) * 0.3
    for i in range(lamp_lights.size()):
        (lamp_lights[i] as OmniLight3D).light_energy = 1.4 + sin(t * 2.1 + float(i) * 2.0) * 0.2
    for i in range(content_orbs.size()):
        var o: MeshInstance3D = content_orbs[i]
        if i >= c_contents.size():
            o.visible = false
            continue
        var a: float = t * 1.5 + float(i) * (TAU / maxf(3.0, float(c_contents.size())))
        o.visible = true
        o.position = Vector3(cx + cos(a) * 0.65, 3.0 + sin(t * 3.0 + float(i)) * 0.1, cz + sin(a) * 0.65)
        var om: StandardMaterial3D = o.material_override as StandardMaterial3D
        var ok: Color = kind_col[int(c_contents[i])]
        om.albedo_color = ok
        om.emission = ok
    if c_state != "empty" and _rnd(0.0, 1.0) < dt * 14.0:
        _burst(cx + _rnd(-0.6, 0.6), 2.3, cz + _rnd(-0.6, 0.6), lc, 1, 1.2, 0.6)
    well_orb.visible = well_cd <= 0.0
    well_orb.position = Vector3(wx, 3.7 + sin(t * 3.0) * 0.15, wz)
    well_orb.rotation.y = t * 2.0
    var wc: Color = kind_col[3]
    var wa: float = 0.15
    if well_cd <= 0.0:
        wa = 0.5 + sin(t * 6.0) * 0.15
    var wrm: StandardMaterial3D = w_ring.material_override as StandardMaterial3D
    wrm.albedo_color = Color(wc.r, wc.g, wc.b, wa)
    for g_obj in gremlins:
        var g: Gremlin = g_obj
        var gv: Node3D = (gremlin_pool[g.slot] as Dictionary)["v"]
        gv.position = Vector3(g.x, absf(sin(g.hop_t)) * 0.35, g.z)
        gv.rotation.y = g.face
        var gs: float = 1.0
        if g.stun > 0.0:
            gs = 1.0 + sin(t * 40.0) * 0.08
        gv.scale = Vector3(gs, gs, gs)
    var sh: float = shake * 0.35
    cam.position = Vector3(_rnd(-0.5, 0.5) * sh, 13.2 + _rnd(-0.5, 0.5) * sh, 12.2)
    cam.look_at(Vector3(0, 0.4, -0.3))
    _update_fx(dt)

func _process(delta: float) -> void:
    var dt: float = clampf(delta, 0.0, 0.05)
    _step(dt)
    if cam != null:
        _animate(dt)
        _update_hud()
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
  html, body { width: 100%; height: 100%; overflow: hidden; background: #1a0b33; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; color: #fae8ff; }
  body { display: flex; align-items: center; justify-content: center; }
  #stage { position: relative; width: 1280px; height: 720px; flex: none; overflow: hidden; background: #1a0b33; }
  #game-canvas { display: block; width: 1280px; height: 720px; }
  [data-hud] { position: absolute; height: 60px; padding: 6px 12px; border-radius: 12px; background: rgba(35, 12, 66, 0.86); border: 2px solid rgba(240, 171, 252, 0.75); overflow: hidden; white-space: nowrap; pointer-events: none; }
  [data-hud] .t { font-size: 17px; line-height: 24px; font-weight: 800; color: #f5d0fe; }
  [data-hud] .s { font-size: 13px; line-height: 20px; color: #ddd6fe; }
  #hud-tl { left: 12px; top: 10px; width: 160px; }
  #score-box { right: 12px; top: 10px; width: 176px; text-align: right; border-color: rgba(253, 224, 71, 0.85); }
  #sub-box { left: 12px; bottom: 10px; width: 560px; border-color: rgba(163, 230, 53, 0.8); }
  #hint-box { top: 10px; left: 180px; right: 196px; text-align: center; pointer-events: none; border-color: rgba(103, 232, 249, 0.75); }
  #rail { position: absolute; left: 0; right: 0; top: 78px; display: flex; justify-content: center; gap: 14px; pointer-events: none; }
  .card { min-width: 190px; padding: 6px 12px; border-radius: 10px; background: rgba(20, 8, 40, 0.88); border: 3px solid #f0abfc; text-align: center; font-size: 14px; }
  .card.hot { animation: hot 0.5s infinite alternate; }
  @keyframes hot { from { filter: brightness(1); } to { filter: brightness(1.7); } }
  .pip { display: inline-block; width: 18px; height: 18px; margin: 3px 3px; border-radius: 50%; opacity: 0.28; border: 2px solid #fff; }
  .pip.on { opacity: 1; box-shadow: 0 0 8px #fff; }
  .bar { height: 7px; border-radius: 4px; background: rgba(255, 255, 255, 0.18); overflow: hidden; }
  .bar u { display: block; height: 7px; }
  #toast { position: absolute; left: 0; right: 0; top: 270px; text-align: center; font-size: 40px; font-weight: 900; color: #fde68a; text-shadow: 0 3px 12px #3b0764, 0 0 18px #c026d3; pointer-events: none; opacity: 0; }
  #pops { position: absolute; left: 0; top: 0; width: 1280px; height: 720px; pointer-events: none; }
  .pop { position: absolute; width: 80px; text-align: center; font-size: 20px; font-weight: 900; text-shadow: 0 2px 6px #1e0b36; white-space: nowrap; }
</style>
<script>
window.__WISHSMITH_PASSPORT__ = {
  schema: 'wishsmith.passport_runtime/1',
  game_id: ${gameId},
  genre: ${genre},
  getState: function () { return { phase: 'loading', score: 0 }; },
  sendKey: function (code, holdMs) {
    try {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: code, key: code, bubbles: true }));
      setTimeout(function () { window.dispatchEvent(new KeyboardEvent('keyup', { code: code, key: code, bubbles: true })); }, Math.max(0, holdMs == null ? 120 : holdMs));
    } catch (e) {}
  }
};
</script>
</head>
<body>
<div id="stage">
  <canvas id="game-canvas" width="1280" height="720"></canvas>
  <div id="rail"></div>
  <div id="pops"></div>
  <div id="toast"></div>
  <div id="hud-tl" data-hud="true"><div class="t" id="hud-round">Round 1/4</div><div class="s" id="hud-time">Time 0s</div></div>
  <div id="score-box" data-hud="true"><div class="t" id="score-main">Score 0</div><div class="s" id="score-sub">x1.0 | Streak 0</div></div>
  <div id="sub-box" data-hud="true"><div class="t" id="sub-main">Press SPACE or ENTER to open the kitchen</div><div class="s" id="sub-line">Ready</div></div>
  <div id="hint-box" data-hud="true"><div class="s" id="hint-main">P1 WASD+SPACE | P2 Arrows+ENTER</div><div class="s" id="hint-ai">AI buddy: ON [Tab]</div></div>
</div>
<script type="module" src="./game.js"></script>
</body>
</html>
`;
  const js = WEB_JS.replace('__CFG__', () => jsonForJs({ id: r.id, genre: r.genre, title: r.title, theme: r.theme, params: r.params }));
  return { html, js };
}

/** GDScript source is authored with 4-space indents and converted to tabs here. */
function toTabs(src) {
  return src.replace(/^( {4})+/gm, (m) => '\t'.repeat(m.length / 4));
}

export function buildGodot(recipe) {
  const r = resolve(recipe);
  const cfg = JSON.stringify({ id: r.id, genre: r.genre, title: r.title, theme: r.theme, params: r.params });
  const bs = String.fromCharCode(92);
  const lit = cfg.split(bs).join(bs + bs).split(String.fromCharCode(34)).join(bs + String.fromCharCode(34));
  const mainGd = toTabs(GODOT_GD).replace('__CFG_JSON__', () => lit);
  return { mainGd };
}
