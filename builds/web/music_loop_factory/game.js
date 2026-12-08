// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// MIT License - Wishsmith
// Toybox Beat Machine - web build (Three.js + procedural Web Audio).
import * as THREE from './toybox_juice/vendor/three.module.js';
import { GLTFLoader } from './toybox_juice/vendor/GLTFLoader.js';
import * as SkeletonUtils from './toybox_juice/vendor/SkeletonUtils.js';

const CFG = {"id":"music_loop_factory","title":"Toybox Beat Machine","genre":"music_loop_factory","theme":{"sky":"#7c3aed","ground":"#fde68a","accent":"#22d3ee","accent2":"#f472b6"},"params":{"cols":16,"rows":4,"stepDiv":2,"hopTime":0.2,"hopHeight":1.1,"perfectWin":0.075,"goodWin":0.16,"moveSpeed":9,"padSpacingX":1.25,"padSpacingZ":1.7,"leadSteps":4,"warmupLoops":1,"loopsMax":7,"grooveStart":80,"grooveMax":100,"perfectGain":2,"goodGain":1,"missLoss":4,"wrongLoss":5,"roundHeal":20,"scorePerfect":300,"scoreGood":150,"comboCap":16,"comboMult":0.1,"assistMult":0.5,"rowLockBonus":500,"roundClearBonus":1000,"loopLeftBonus":150,"clearTime":4,"titleAuto":3.5,"aiDecideTime":3,"aiOverrideTime":1,"comboPerShot":4,"maxShots":5,"finaleTime":11,"wheelStart":2.5,"wheelSpin":4.5,"wheelBonuses":[200,400,300,800,250,500,1200,600],"rowNames":["KICK","SNARE","HAT","MELODY"],"rowColors":["#f472b6","#22d3ee","#facc15","#4ade80"],"scale":[0,2,4,7,9,12,14,16],"bassSemis":[0,0,7,5],"rounds":[{"name":"Warm Up Jam","bpm":84,"pat":["1000000010000010","0000100000001000","0010001000100010","1000000010000000"]},{"name":"Funky Hoppers","bpm":96,"pat":["1000001010000010","0000100000001001","1010101010101010","0100010001000101"]},{"name":"Bounce House","bpm":108,"pat":["1001001010010010","0000100100001001","0010011000100110","1000100010001000"]},{"name":"Grand Finale Groove","bpm":120,"pat":["1001001010010100","0000100000100011","1010101010101000","0101000101010011"]}]}};
const P = CFG.params;
const TH = CFG.theme;
const COLS = P.cols, ROWS = P.rows;
const FIXED = 1 / 120;
const SPX = P.padSpacingX, SPZ = P.padSpacingZ;
const ROW_Z0 = SPZ * 1.5;
const BASE_Y = 0.8;
const LIMX = (COLS - 1) / 2 * SPX + 0.45, LIMZ = ROW_Z0 + 0.45;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mod = (a, b) => ((a % b) + b) % b;

const G = {
  phase: 'title', time: 0, phaseT: 0, score: 0, combo: 0, bestCombo: 0, groove: P.grooveStart,
  round: 0, loop: 0, col: 0, bt: 0, stepDone: -5, missStep: 0, perfect: 0, good: 0, miss: 0, wrong: 0,
  cleared: 0, layers: 0, locked: [false, false, false, false], aiOn: true, aiSlot: 1, aiManual: false,
  aiDecided: false, bonus: 0, wheelIdx: -1, hits: [0, 0], msg: '', shots: 0, shotT: 0, wheelT: -1, wheelDone: false,
  pl: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }], beatPulse: 0, shake: 0, sd: 60 / P.rounds[0].bpm / P.stepDiv
};
const keys = Object.create(null);
const latch = Object.create(null);
const DEMO = /demo/.test(String(location.search || ''));
const SPEED = Math.max(1, Math.min(8, parseFloat((String(location.search || '').match(/speed=([0-9.]+)/) || [])[1]) || 1));
const actEdge = [false, false];
const lastHuman = [-99, -99];
const seen = [false, false];
const P1K = { l: 'KeyA', r: 'KeyD', u: 'KeyW', d: 'KeyS', a: 'Space' };
const P2K = { l: 'ArrowLeft', r: 'ArrowRight', u: 'ArrowUp', d: 'ArrowDown', a: 'Enter' };
const slotOf = (code) => {
  for (const k in P1K) if (P1K[k] === code) return 0;
  for (const k in P2K) if (P2K[k] === code) return 1;
  return -1;
};
function keyDown(code) {
  if (!keys[code]) {
    keys[code] = true; latch[code] = true;
    const s = slotOf(code);
    if (s >= 0) {
      seen[s] = true; lastHuman[s] = G.time;
      if (code === P1K.a || code === P2K.a) actEdge[s] = true;
    }
    if (code === 'Tab') toggleAI();
    if (code === 'KeyR') resetGame();
  }
}
function keyUp(code) { keys[code] = false; }

window.__WISHSMITH_PASSPORT__ = Object.assign(window.__WISHSMITH_PASSPORT__ || {}, {
  schema: 'wishsmith.passport_runtime/1', game_id: CFG.id, genre: CFG.genre,
  getState: () => {
    try {
      return {
        phase: G.phase, score: G.score, combo: G.combo, best_combo: G.bestCombo, groove: Math.round(G.groove),
        round: G.round + 1, loop: G.loop, step: G.col, bpm: P.rounds[G.round].bpm, layers: G.layers,
        locked: G.locked.slice(), perfect: G.perfect, good: G.good, miss: G.miss, wrong: G.wrong, bonus: G.bonus,
        bt: +G.bt.toFixed(3), hits: G.hits.slice(), ai_pick: G.aiPick || null, ai_helper: G.aiOn, ai_slot: G.aiSlot, time: G.time,
        p1: { x: G.pl[0].x, y: G.pl[0].y, z: G.pl[0].z }, p2: { x: G.pl[1].x, y: G.pl[1].y, z: G.pl[1].z }
      };
    } catch (e) { return { phase: 'loading', score: 0 }; }
  },
  sendKey: (code, holdMs) => {
    const ms = holdMs === undefined ? 120 : holdMs;
    keyDown(String(code));
    setTimeout(() => keyUp(String(code)), ms);
  }
});

// ---------------------------------------------------------------- audio
let AC = null, master = null, noiseBuf = null;
function ac() {
  try {
    if (!AC) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      AC = new C();
      master = AC.createGain(); master.gain.value = 0.55; master.connect(AC.destination);
      noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (AC.state === 'suspended') AC.resume().catch(() => {});
    return AC;
  } catch (e) { return null; }
}
function tone(f, dur, type, vol, f2, delay) {
  try {
    if (!ac()) return;
    const t0 = AC.currentTime + (delay || 0);
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.04);
  } catch (e) { }
}
function noise(dur, hpf, vol, delay) {
  try {
    if (!ac()) return;
    const t0 = AC.currentTime + (delay || 0);
    const s = AC.createBufferSource(); s.buffer = noiseBuf;
    const f = AC.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hpf;
    const g = AC.createGain();
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t0, Math.random() * 0.5); s.stop(t0 + dur + 0.04);
  } catch (e) { }
}
const noteHz = (semi, base) => base * Math.pow(2, semi / 12);
const melHz = (col) => noteHz(P.scale[col % P.scale.length], 261.63);
function playRow(r, col) {
  if (r === 0) { tone(150, 0.3, 'sine', 0.95, 42); noise(0.03, 3000, 0.12); }
  else if (r === 1) { noise(0.18, 1400, 0.5); tone(190, 0.1, 'triangle', 0.3, 120); }
  else if (r === 2) { noise(0.05, 7000, 0.22); }
  else { const f = melHz(col); tone(f, 0.24, 'square', 0.11, f * 0.99); tone(f * 2, 0.2, 'sine', 0.06); }
}
function layerStep(col) {
  const L = G.layers;
  if (L >= 1 && col % 4 === 0) tone(noteHz(P.bassSemis[(col / 4) % P.bassSemis.length], 65.41), 0.34, 'triangle', 0.38);
  if (L >= 2 && col % 8 === 0) { [0, 4, 7].forEach((s) => tone(noteHz(s + (col === 8 ? 5 : 0), 261.63), 0.6, 'triangle', 0.07)); }
  if (L >= 3 && col % 2 === 1) tone(melHz(col + 3) * 2, 0.12, 'sine', 0.06);
  if (L >= 4 && col % 4 === 2) tone(1568, 0.16, 'sine', 0.04);
}
const sfxPerfect = () => tone(880, 0.14, 'triangle', 0.16, 1320);
const sfxGood = () => tone(620, 0.12, 'triangle', 0.14, 760);
const sfxMiss = () => tone(170, 0.2, 'sawtooth', 0.12, 80);
const sfxLock = () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, 'square', 0.09, 0, i * 0.07)); };
const sfxFanfare = () => { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.26, 'triangle', 0.14, 0, i * 0.09)); };
const sfxBoom = () => { noise(0.4, 300, 0.5); tone(120, 0.35, 'sine', 0.6, 40); };
const sfxTick = () => tone(1300, 0.03, 'square', 0.05);
function voice(id) { try { const a = new Audio('./voices/opus/' + id + '.ogg'); a.volume = 0.8; a.play().catch(() => {}); } catch (e) { } }
const barkAt = {};
function bark(id, gap) {
  const now = performance.now() / 1000;
  if (barkAt[id] && now - barkAt[id] < (gap || 8)) return;
  if (barkAt._any && now - barkAt._any < 2.5) return;
  barkAt[id] = now; barkAt._any = now; voice(id);
}

// ---------------------------------------------------------------- renderer / scene
const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(1280, 720, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
scene.background = canvasTex(8, 256, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, TH.sky); gr.addColorStop(0.55, '#c084fc'); gr.addColorStop(1, '#fbcfe8');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});
scene.fog = new THREE.Fog('#e9d5ff', 45, 110);
const camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.1, 200);
const camPos = new THREE.Vector3(0, 12.5, 15.5), camLook = new THREE.Vector3(0, 0.8, -1.6);
const camPosT = camPos.clone(), camLookT = camLook.clone();
camera.position.copy(camPos); camera.lookAt(camLook);
const key = new THREE.DirectionalLight('#fff1d6', 2.6);
key.position.set(8, 18, 10); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -18, right: 18, top: 14, bottom: -14, near: 1, far: 60 });
key.shadow.bias = -0.0004;
scene.add(key);
scene.add(new THREE.HemisphereLight('#b9c4ff', '#fde68a', 1.1));
const rim = new THREE.DirectionalLight('#ffb27a', 1.7); rim.position.set(-7, 9, -14); scene.add(rim);
const ground = new THREE.Mesh(new THREE.CircleGeometry(70, 48), new THREE.MeshStandardMaterial({ color: TH.ground, roughness: 0.95 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
const plate = new THREE.Mesh(new THREE.BoxGeometry(COLS * SPX + 2.2, 0.2, ROWS * SPZ + 1.2),
  new THREE.MeshStandardMaterial({ color: '#7c3aed', roughness: 0.6 }));
plate.position.set(0, 0.1, 0); plate.receiveShadow = true; scene.add(plate);
const gridRoot = new THREE.Group(); scene.add(gridRoot);
const decor = [];
for (let i = 0; i < 14; i++) {
  const m = new THREE.Mesh(i % 3 === 0 ? new THREE.SphereGeometry(0.9, 14, 10) : new THREE.BoxGeometry(1.4, 1.4, 1.4),
    new THREE.MeshStandardMaterial({ color: ['#f472b6', '#22d3ee', '#facc15', '#4ade80'][i % 4], roughness: 0.5 }));
  const a = i / 14 * Math.PI * 2;
  m.position.set(Math.cos(a) * (24 + (i % 3) * 4), 0.7 + (i % 2) * 0.4, -10 + Math.sin(a) * 14 - 8);
  m.castShadow = true; scene.add(m); decor.push(m);
}

// ---------------------------------------------------------------- model loading
const loader = new GLTFLoader();
const glbCache = {};
function loadGLB(id) {
  if (!glbCache[id]) {
    glbCache[id] = new Promise((res) => {
      try { loader.load('./assets/' + id + '.glb', (g) => res(g), undefined, () => res(null)); } catch (e) { res(null); }
    });
  }
  return glbCache[id];
}
function fitInto(holder, model, targetH, targetW) {
  holder.add(model); holder.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(model);
  const sz = b.getSize(new THREE.Vector3());
  const s = targetH ? targetH / Math.max(sz.y, 1e-3) : targetW / Math.max(sz.x, sz.z, 1e-3);
  model.scale.multiplyScalar(s); holder.updateMatrixWorld(true);
  const b2 = new THREE.Box3().setFromObject(model);
  const c = b2.getCenter(new THREE.Vector3());
  model.position.x -= c.x; model.position.z -= c.z; model.position.y -= b2.min.y;
  model.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });
}
function findClip(clips, want) {
  let c = clips.find((x) => x.name.toLowerCase() === want);
  if (!c) c = clips.find((x) => x.name.toLowerCase().indexOf(want) >= 0);
  return c || null;
}
// Actor: root group + procedural fallback now, GLB (cloned with SkeletonUtils) swapped in when loaded.
function makeActor(id, fallback, opts) {
  const a = { id, root: new THREE.Group(), fb: fallback, model: null, mixer: null, acts: {}, cur: '', spin: null };
  a.root.add(fallback);
  a.play = (name, once) => {
    if (a.cur === name) return;
    const prev = a.acts[a.cur]; a.cur = name;
    const act = a.acts[name];
    if (!act) return;
    if (once) { act.setLoop(THREE.LoopOnce, 1); act.clampWhenFinished = true; } else { act.setLoop(THREE.LoopRepeat, Infinity); }
    act.reset().fadeIn(0.12).play();
    if (prev && prev !== act) prev.fadeOut(0.12);
  };
  loadGLB(id).then((g) => {
    if (!g) return;
    try {
      const model = SkeletonUtils.clone(g.scene);
      const holder = new THREE.Group();
      fitInto(holder, model, opts.h, opts.w);
      a.root.remove(a.fb); a.root.add(holder); a.model = holder;
      if (g.animations && g.animations.length) {
        a.mixer = new THREE.AnimationMixer(model);
        (opts.clips || ['idle', 'walk', 'jump', 'wave', 'activate']).forEach((n) => {
          const c = findClip(g.animations, n);
          if (c) a.acts[n] = a.mixer.clipAction(c);
        });
        const was = a.cur; a.cur = '';
        a.play(was || 'idle', was === 'jump' || was === 'activate');
      }
    } catch (e) { }
  });
  return a;
}
const stdMat = (c, r) => new THREE.MeshStandardMaterial({ color: c, roughness: r === undefined ? 0.6 : r });
function fbCritter(color, h) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(h * 0.28, h * 0.35, 6, 12), stdMat(color));
  body.position.y = h * 0.42; body.castShadow = true; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(h * 0.26, 14, 10), stdMat(color));
  head.position.y = h * 0.82; head.castShadow = true; g.add(head);
  [-1, 1].forEach((s) => { const e = new THREE.Mesh(new THREE.SphereGeometry(h * 0.1, 8, 6), stdMat('#fff')); e.position.set(s * h * 0.2, h * 1.02, 0); g.add(e); });
  return g;
}
function fbBox(w, h, d, color) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), stdMat(color)); m.position.y = h / 2; m.castShadow = true;
  const g = new THREE.Group(); g.add(m); return g;
}
function fbSpring(color) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.46, 0.34, 16), stdMat(color, 0.4)); m.position.y = 0.17; m.castShadow = true; g.add(m);
  return g;
}
function fbCannon() {
  const g = new THREE.Group();
  const t = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 1.3, 16), stdMat('#f472b6')); t.rotation.z = -0.9; t.position.y = 0.8; t.castShadow = true; g.add(t);
  const w = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.2, 14), stdMat('#312e81')); w.rotation.x = Math.PI / 2; w.position.y = 0.4; g.add(w);
  return g;
}
function fbPodium() {
  const g = new THREE.Group();
  [[0, 1.1, '#facc15'], [-0.55, 0.8, '#cbd5e1'], [0.55, 0.6, '#fb923c']].forEach((s) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, s[1], 1), stdMat(s[2])); m.position.set(0, s[1] / 2, s[0]); m.castShadow = true; g.add(m);
  });
  return g;
}
function fbWheel() {
  const g = new THREE.Group();
  const sp = new THREE.Group(); sp.position.y = 2.0; g.add(sp);
  for (let i = 0; i < 8; i++) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.3, 8, 1, false, i * Math.PI / 4, Math.PI / 4), stdMat(['#f472b6', '#22d3ee', '#facc15', '#4ade80'][i % 4]));
    m.rotation.x = Math.PI / 2; sp.add(m);
  }
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.0, 0.3), stdMat('#7c3aed')); post.position.y = 1; g.add(post);
  g.userData.spinner = sp; return g;
}

// ---------------------------------------------------------------- sprites / labels / vfx
function makeLabel(text, color, w, h, fs) {
  const c = document.createElement('canvas'); c.width = Math.max(128, Math.round(w * 128)); c.height = Math.max(48, Math.round(h * 128));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false }));
  sp.scale.set(w, h, 1); sp.renderOrder = 20; sp.userData = { c, t, fs: fs || 64 };
  setLabel(sp, text, color); return sp;
}
function setLabel(sp, text, color) {
  const c = sp.userData.c, g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height);
  let fs = sp.userData.fs; g.font = '900 ' + fs + 'px system-ui, sans-serif';
  const tw = g.measureText(text).width; if (tw > c.width - 24) { fs = Math.floor(fs * (c.width - 24) / tw); g.font = '900 ' + fs + 'px system-ui, sans-serif'; }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 10; g.strokeStyle = 'rgba(30,10,70,0.9)'; g.strokeText(text, c.width / 2, c.height / 2);
  g.fillStyle = color; g.fillText(text, c.width / 2, c.height / 2);
  sp.userData.t.needsUpdate = true;
}
const starTex = canvasTex(128, 128, (g, w, h) => {
  const r = g.createRadialGradient(64, 64, 2, 64, 64, 62);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.3, 'rgba(255,255,255,0.5)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, w, h);
  g.translate(64, 64); g.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.beginPath(); g.moveTo(0, -4); g.lineTo(60, 0); g.lineTo(0, 4); g.closePath(); g.fill(); }
});
const fxPool = [];
for (let i = 0; i < 16; i++) {
  const mk = (geo, tex) => new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex || null, color: '#fff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  const star = mk(new THREE.PlaneGeometry(1, 1), starTex), ring = mk(new THREE.RingGeometry(0.82, 1, 48));
  ring.rotation.x = -Math.PI / 2; star.visible = ring.visible = false; star.renderOrder = ring.renderOrder = 10;
  scene.add(star); scene.add(ring);
  fxPool.push({ star, ring, t: 9, life: 0.6, size: 1 });
}
let fxHead = 0;
function burst(x, y, z, color, size, life) {
  const f = fxPool[fxHead]; fxHead = (fxHead + 1) % fxPool.length;
  f.t = 0; f.life = life || 0.6; f.size = size || 1.6;
  f.star.material.color.set(color); f.ring.material.color.set(color);
  f.star.position.set(x, y, z); f.ring.position.set(x, 0.32, z);
  f.star.visible = f.ring.visible = true;
}
function updateFx(dt) {
  fxPool.forEach((f) => {
    if (f.t > f.life) return;
    f.t += dt; const k = clamp(f.t / f.life, 0, 1);
    if (k >= 1) { f.star.visible = f.ring.visible = false; return; }
    f.star.quaternion.copy(camera.quaternion); f.star.scale.setScalar(f.size * (0.5 + k * 1.4));
    f.star.material.opacity = (1 - k) * 0.95; f.star.rotation.z += dt * 2;
    f.ring.scale.setScalar(f.size * (0.4 + k * 2.4)); f.ring.material.opacity = (1 - k) * 0.85;
  });
}
const NC = 420;
const cfPos = new Float32Array(NC * 3), cfCol = new Float32Array(NC * 3), cfVel = new Float32Array(NC * 3), cfLife = new Float32Array(NC);
for (let i = 0; i < NC; i++) cfPos[i * 3 + 1] = -100;
const cfGeo = new THREE.BufferGeometry();
cfGeo.setAttribute('position', new THREE.BufferAttribute(cfPos, 3)); cfGeo.setAttribute('color', new THREE.BufferAttribute(cfCol, 3));
const confetti = new THREE.Points(cfGeo, new THREE.PointsMaterial({ size: 0.34, vertexColors: true, sizeAttenuation: true, depthWrite: false }));
confetti.frustumCulled = false; scene.add(confetti);
let cfHead = 0;
const cfPalette = ['#f472b6', '#22d3ee', '#facc15', '#4ade80', '#ffffff', '#a78bfa'].map((c) => new THREE.Color(c));
function emitConfetti(x, y, z, n, dx, dy, dz, spread) {
  for (let k = 0; k < n; k++) {
    const i = cfHead; cfHead = (cfHead + 1) % NC;
    cfPos[i * 3] = x; cfPos[i * 3 + 1] = y; cfPos[i * 3 + 2] = z;
    cfVel[i * 3] = dx + (Math.random() - 0.5) * spread; cfVel[i * 3 + 1] = dy + (Math.random() - 0.5) * spread; cfVel[i * 3 + 2] = dz + (Math.random() - 0.5) * spread;
    const c = cfPalette[(Math.random() * cfPalette.length) | 0];
    cfCol[i * 3] = c.r; cfCol[i * 3 + 1] = c.g; cfCol[i * 3 + 2] = c.b; cfLife[i] = 2.2 + Math.random() * 1.2;
  }
}
function updateConfetti(dt) {
  for (let i = 0; i < NC; i++) {
    if (cfLife[i] <= 0) continue;
    cfLife[i] -= dt; cfVel[i * 3 + 1] -= 9 * dt;
    cfPos[i * 3] += cfVel[i * 3] * dt; cfPos[i * 3 + 1] += cfVel[i * 3 + 1] * dt; cfPos[i * 3 + 2] += cfVel[i * 3 + 2] * dt;
    if (cfPos[i * 3 + 1] < 0.05) { cfPos[i * 3 + 1] = 0.05; cfVel[i * 3] *= 0.8; cfVel[i * 3 + 2] *= 0.8; cfVel[i * 3 + 1] = 0; }
    if (cfLife[i] <= 0) cfPos[i * 3 + 1] = -100;
  }
  cfGeo.attributes.position.needsUpdate = true; cfGeo.attributes.color.needsUpdate = true;
}
const popups = [];
for (let i = 0; i < 10; i++) { const s = makeLabel('', '#fff', 3.2, 1.2, 70); s.visible = false; scene.add(s); popups.push({ s, t: 9, x: 0, y: 0, z: 0 }); }
let popHead = 0;
function popup(text, color, x, y, z) {
  const p = popups[popHead]; popHead = (popHead + 1) % popups.length;
  setLabel(p.s, text, color); p.t = 0; p.x = x; p.y = y; p.z = z; p.s.visible = true;
}
function updatePopups(dt) {
  popups.forEach((p) => {
    if (!p.s.visible) return;
    p.t += dt; const k = p.t / 1.0;
    if (k >= 1) { p.s.visible = false; return; }
    p.s.position.set(p.x, p.y + k * 1.6, p.z); p.s.material.opacity = k < 0.6 ? 1 : (1 - k) / 0.4;
  });
}

// ---------------------------------------------------------------- pads (spring bounce pads, color coded rows)
const pads = [];
const padIdx = (r, c) => r * COLS + c;
const padX = (c) => (c - (COLS - 1) / 2) * SPX;
const padZ = (r) => ROW_Z0 - r * SPZ;
const target = [], built = [], builtAt = [];
for (let r = 0; r < ROWS; r++) { target.push(new Array(COLS).fill(0)); built.push(new Array(COLS).fill(0)); builtAt.push(new Array(COLS).fill(-99)); }
for (let r = 0; r < ROWS; r++) {
  for (let c = 0; c < COLS; c++) {
    const col = new THREE.Color(P.rowColors[r]);
    const g = new THREE.Group(); g.position.set(padX(c), 0.2, padZ(r)); gridRoot.add(g);
    const baseMat = new THREE.MeshStandardMaterial({ color: col.clone().multiplyScalar(0.6), emissive: col, emissiveIntensity: 0.1, roughness: 0.5 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.6, 0.14, 24), baseMat); base.position.y = 0.07; base.receiveShadow = true; base.castShadow = true; g.add(base);
    const ringMat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.76, 32), ringMat); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.2; g.add(ring);
    const spring = new THREE.Group(); spring.position.y = 0.14; g.add(spring);
    const fb = fbSpring(P.rowColors[r]); spring.add(fb);
    pads.push({ r, c, g, base, baseMat, ring, ringMat, spring, fb, mixer: null, act: null, animT: 0, pulse: 0, flash: 0, squash: 0, col });
  }
}
loadGLB('anim_plat_spring_bounce').then((gl) => {
  if (!gl) return;
  try {
    pads.forEach((p) => {
      const model = SkeletonUtils.clone(gl.scene);
      model.traverse((o) => {
        if (o.isMesh && o.material) {
          o.material = o.material.clone();
          if (o.material.color) o.material.color.lerp(p.col, 0.5);
          if (o.material.emissive) { o.material.emissive.copy(p.col); o.material.emissiveIntensity = 0.22; }
        }
      });
      const holder = new THREE.Group(); fitInto(holder, model, 0, 0.8);
      p.spring.remove(p.fb); p.spring.add(holder);
      const clip = findClip(gl.animations || [], 'activate');
      if (clip) { p.mixer = new THREE.AnimationMixer(model); p.act = p.mixer.clipAction(clip); p.act.setLoop(THREE.LoopOnce, 1); p.act.clampWhenFinished = true; }
    });
  } catch (e) { }
});
function padBounce(p, strong) {
  p.squash = strong ? 1 : 0.5;
  if (p.act) { p.act.reset().play(); p.animT = 1.0; }
}

// ---------------------------------------------------------------- ghost grid wall
const wall = new THREE.Group(); wall.position.set(0, 3.7, -7.2); wall.rotation.x = -0.1; scene.add(wall);
const wallBack = new THREE.Mesh(new THREE.BoxGeometry(15.6, 3.6, 0.2), stdMat('#2e1065', 0.7)); wallBack.position.z = -0.12; wall.add(wallBack);
const wallTop = makeLabel('TARGET PATTERN - match the ghost grid', '#fde68a', 7.6, 0.8, 44); wallTop.position.set(0, 1.6, 0.3); wall.add(wallTop);
const tiles = [];
for (let r = 0; r < ROWS; r++) {
  for (let c = 0; c < COLS; c++) {
    const m = new THREE.MeshStandardMaterial({ color: '#4c1d95', emissive: P.rowColors[r], emissiveIntensity: 0.05, roughness: 0.5 });
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.46, 0.12), m);
    t.position.set((c - (COLS - 1) / 2) * 0.88, (r - 1.5) * 0.58 - 0.1, 0.02); wall.add(t); tiles.push(t);
  }
  const lb = makeLabel(P.rowNames[r], P.rowColors[r], 1.7, 0.5, 46); lb.position.set(-7.4 - 0.2, (r - 1.5) * 0.58 - 0.1, 0.3); wall.add(lb);
}
const playhead = new THREE.Mesh(new THREE.BoxGeometry(SPX * 0.92, 0.12, ROWS * SPZ + 0.3),
  new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false }));
playhead.position.y = 0.55; scene.add(playhead);

// ---------------------------------------------------------------- actors / scenery
const koala = makeActor('anim_koala_cute', fbCritter('#9ca3af', 1.4), { h: 1.4 });
const frog = makeActor('anim_rain_frog', fbCritter('#4ade80', 1.0), { h: 0.95 });
const penguin = makeActor('anim_penguin_waddle', fbCritter('#1e293b', 1.6), { h: 1.7 });
const cannon = makeActor('party_cannon_confetti', fbCannon(), { h: 1.7 });
const wheel = makeActor('anim_party_prize_wheel_spin', fbWheel(), { h: 3.6, clips: ['idle', 'activate'] });
const podium = makeActor('party_podium_winners', fbPodium(), { h: 2.2, clips: [] });
const dice = [0, 1, 2, 3].map((i) => makeActor('party_dice_block', fbBox(0.9, 0.9, 0.9, '#ffffff'), { h: 0.95, clips: [] }));
const players = [{ slot: 0, actor: koala, color: TH.accent, h: 1.4 }, { slot: 1, actor: frog, color: TH.accent2, h: 0.95 }];
const halos = [];
players.forEach((pl, i) => {
  scene.add(pl.actor.root);
  const hm = new THREE.MeshBasicMaterial({ color: pl.color, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const h = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.68, 32), hm); h.rotation.x = -Math.PI / 2; scene.add(h); halos.push(h);
  const tag = makeLabel('P' + (i + 1), pl.color, 1.1, 0.5, 52); tag.position.y = pl.h + 0.7; pl.actor.root.add(tag);
  Object.assign(pl, { x: padX(i === 0 ? 6 : 9), z: padZ(i === 0 ? 0 : 3), y: BASE_Y, vx: 0, vz: 0, face: 0, hop: null, hops: 0, fx: 0, fz: 0, fy: 0 });
});
penguin.root.position.set(0, 0, -5.0); scene.add(penguin.root);
cannon.root.position.set(-13.2, 0, -1.5); cannon.root.rotation.y = 0.5; scene.add(cannon.root);
wheel.root.position.set(13.2, 0, -3.0); scene.add(wheel.root);
podium.root.position.set(0, 0, -1.2); podium.root.rotation.y = Math.PI / 2; podium.root.visible = false; scene.add(podium.root);
const diceRing = [], diceLab = [];
dice.forEach((d, i) => {
  d.root.position.set(-4.5 + i * 3, 0, 5.4); scene.add(d.root);
  const rm = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const rg = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.95, 32), rm); rg.rotation.x = -Math.PI / 2; rg.position.set(-4.5 + i * 3, 0.05, 5.4); scene.add(rg); diceRing.push(rg);
  const lb = makeLabel('R' + (i + 1), '#ffffff', 1.0, 0.5, 52); lb.position.set(-4.5 + i * 3, 1.9, 5.4); scene.add(lb); diceLab.push(lb);
});
const wheelLabel = makeLabel('', '#fde68a', 3.4, 1.0, 62); wheelLabel.position.set(13.2, 4.6, -3.0); wheelLabel.visible = false; scene.add(wheelLabel);

// ---------------------------------------------------------------- HUD
const $ = (id) => document.getElementById(id);
const hudCache = {};
function setHud(id, html) { if (hudCache[id] !== html) { hudCache[id] = html; const e = $(id); if (e) e.innerHTML = html; } }
function banner(html) { setHud('banner', html || ''); const e = $('banner'); if (e) e.style.opacity = html ? '1' : '0'; }
const fmt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
function updateHud() {
  const R = P.rounds[G.round];
  const loopTxt = G.phase === 'play' ? (G.loop < P.warmupLoops ? 'WARM-UP' : 'LOOP ' + (G.loop - P.warmupLoops + 1) + '/' + P.loopsMax) : G.phase.toUpperCase();
  setHud('hud-tl', '<div class="t">ROUND ' + (G.round + 1) + '/' + P.rounds.length + '</div><div class="s">' + R.bpm + ' BPM</div><div class="s">' + loopTxt + '</div>');
  setHud('score-box', '<div class="sc"><div class="k">SCORE</div><div class="v">' + fmt(G.score) + '</div><div class="cb">COMBO x' + G.combo + '</div></div>');
  const gp = Math.round(clamp(G.groove, 0, P.grooveMax));
  const bar = '#'.repeat(Math.round(gp / 5)) + '-'.repeat(20 - Math.round(gp / 5));
  setHud('sub-box', 'GROOVE [' + bar + '] ' + gp + '%  |  PERFECT ' + G.perfect + '  GOOD ' + G.good + '  MISS ' + (G.miss + G.wrong) + '  |  LAYERS ' + G.layers + '/' + ROWS + '  |  AI ' + (G.aiOn ? 'P' + (G.aiSlot + 1) + ' ON' : 'OFF'));
  setHud('hint-box', 'P1 WASD move + SPACE hop-stomp (KICK / SNARE rows) | P2 Arrows + ENTER hop-stomp (HAT / MELODY rows)<br>Hop so you LAND on a glowing target pad as the playhead arrives | TAB AI buddy | R restart');
}

// ---------------------------------------------------------------- game logic
function toggleAI() { G.aiOn = !G.aiOn; G.aiManual = true; if (G.aiOn) bark('guide_follow', 6); }
function targetCount(r) { let n = 0; for (let c = 0; c < COLS; c++) n += target[r][c]; return n; }
function startRound(i) {
  G.round = i; const R = P.rounds[i]; G.sd = 60 / R.bpm / P.stepDiv; G.phase = 'play'; G.phaseT = 0;
  G.bt = -P.leadSteps * G.sd; G.stepDone = -P.leadSteps - 1; G.missStep = 0; G.loop = 0; G.col = 0;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { target[r][c] = R.pat[r][c] === '1' ? 1 : 0; built[r][c] = 0; builtAt[r][c] = -99; }
  G.locked = [false, false, false, false]; G.layers = 0;
  G.groove = Math.min(P.grooveMax, G.groove + (i > 0 ? P.roundHeal : 0));
  players.forEach((pl, k) => { pl.hop = null; pl.x = padX(k === 0 ? 6 : 9); pl.z = padZ(k === 0 ? 0 : 3); });
  camPosT.set(0, 12.5, 15.5); camLookT.set(0, 0.8, -1.6);
  gridRoot.visible = true; podium.root.visible = false; playhead.visible = true;
  banner('<b>ROUND ' + (i + 1) + ': ' + R.name.toUpperCase() + '</b><br><span>' + R.bpm + ' BPM - lock KICK, SNARE, HAT and MELODY</span>');
  setTimeout(() => { if (G.phase === 'play') banner(''); }, 2600);
  if (i === 0) bark('guide_coop_join', 20);
}
function resetGame() {
  Object.assign(G, { score: 0, combo: 0, bestCombo: 0, groove: P.grooveStart, perfect: 0, good: 0, miss: 0, wrong: 0, cleared: 0, bonus: 0, wheelIdx: -1, hits: [0, 0], shots: 0, shotT: 0, wheelT: -1, wheelDone: false, msg: '' });
  wheelLabel.visible = false; startRound(0);
}
function jitter(c, r) { return ((c * 7 + r * 3) % 7 - 3) * 0.03; }
function gpState() {
  const out = [{ x: 0, y: 0, a: false }, { x: 0, y: 0, a: false }];
  try {
    const pl = navigator.getGamepads ? navigator.getGamepads() : [];
    for (let i = 0; i < 4; i++) {
      const gp = pl[i]; if (!gp) continue;
      const s = out[i % 2];
      let x = gp.axes[0] || 0, y = gp.axes[1] || 0;
      if (gp.buttons[14] && gp.buttons[14].pressed) x = -1;
      if (gp.buttons[15] && gp.buttons[15].pressed) x = 1;
      if (gp.buttons[12] && gp.buttons[12].pressed) y = -1;
      if (gp.buttons[13] && gp.buttons[13].pressed) y = 1;
      if (Math.hypot(x, y) < 0.18) { x = 0; y = 0; }
      if (Math.abs(x) > Math.abs(s.x)) s.x = x;
      if (Math.abs(y) > Math.abs(s.y)) s.y = y;
      if (gp.buttons[0] && gp.buttons[0].pressed) s.a = true;
    }
  } catch (e) { }
  return out;
}
const padPrev = [false, false];
function readInput(s, gps) {
  const K = s === 0 ? P1K : P2K;
  const dn = (c) => keys[c] || latch[c];
  let mx = (dn(K.r) ? 1 : 0) - (dn(K.l) ? 1 : 0), mz = (dn(K.d) ? 1 : 0) - (dn(K.u) ? 1 : 0);
  let human = mx !== 0 || mz !== 0;
  const g = gps[s];
  if (g.x !== 0 || g.y !== 0) { mx = g.x; mz = g.y; human = true; }
  const len = Math.hypot(mx, mz); if (len > 1) { mx /= len; mz /= len; }
  let act = actEdge[s]; actEdge[s] = false;
  if (g.a && !padPrev[s]) { act = true; }
  if (g.a) human = true;
  padPrev[s] = g.a;
  if (act) human = true;
  if (human) { seen[s] = true; lastHuman[s] = G.time; }
  return { mx, mz, act };
}
function nextTrigger(c, minT) { const L = COLS * G.sd; const base = c * G.sd; return base + Math.ceil((minT - base) / L) * L; }
function aiInput(s, pl) {
  const out = { mx: 0, mz: 0, act: false };
  if (G.phase !== 'play' || pl.hop) return out;
  const home = s === 0 ? [0, 1] : [2, 3];
  let cands = [];
  const collect = (rows) => {
    rows.forEach((r) => { for (let c = 0; c < COLS; c++) if (target[r][c] && !built[r][c]) {
      const T = nextTrigger(c, G.bt + P.hopTime - jitter(c, r) - 0.02);
      cands.push({ r, c, T, tp: T - P.hopTime + jitter(c, r) });
    } });
  };
  collect(home);
  if (!cands.length) collect(s === 0 ? [2, 3] : [0, 1]);
  if (!cands.length) { out.mx = clamp((padX(s === 0 ? 5 : 10) - pl.x) * 0.8, -1, 1); out.mz = clamp((padZ(s === 0 ? 0 : 3) - pl.z) * 0.8, -1, 1); return out; }
  cands.sort((a, b) => a.T - b.T);
  let pick = cands[0];
  for (let i = 0; i < cands.length; i++) {
    const d = Math.hypot(padX(cands[i].c) - pl.x, padZ(cands[i].r) - pl.z);
    if (d / P.moveSpeed <= cands[i].tp - G.bt + 0.03) { pick = cands[i]; break; }
  }
  G.aiPick = [pick.r, pick.c, +(pick.tp - G.bt).toFixed(2), cands.length];
  const tx = padX(pick.c), tz = padZ(pick.r);
  const dx = tx - pl.x, dz = tz - pl.z, dist = Math.hypot(dx, dz);
  if (dist > 0.05) { const k = Math.min(1, dist / 0.7); out.mx = dx / dist * k; out.mz = dz / dist * k; }
  if (dist < 0.4 && G.bt >= pick.tp) out.act = true;
  return out;
}
function startHop(pl) {
  const c = clamp(Math.round(pl.x / SPX + (COLS - 1) / 2), 0, COLS - 1), r = clamp(Math.round((ROW_Z0 - pl.z) / SPZ), 0, ROWS - 1);
  pl.hop = { t: 0, sx: pl.x, sz: pl.z, tx: padX(c), tz: padZ(r), r, c };
  pl.face = Math.atan2(padX(c) - pl.x, padZ(r) - pl.z);
  pl.actor.play('jump', true); tone(420, 0.12, 'sine', 0.07, 700);
}
function addCombo(n) { G.combo = n; if (n > G.bestCombo) G.bestCombo = n; if (n === 8 || n === 16) { bark('guide_celebrate', 10); } }
function loseGroove(v) { G.groove = Math.max(0, G.groove - v); if (G.groove <= 0 && G.phase === 'play') endGame(false, 'GROOVE LOST'); }
function judge(pl, r, c) {
  const x = padX(c), z = padZ(r), p = pads[padIdx(r, c)];
  const nNear = Math.round((G.bt - c * G.sd) / (COLS * G.sd));
  const d = G.bt - (c * G.sd + nNear * COLS * G.sd);
  const practice = nNear < P.warmupLoops;
  padBounce(p, true); G.shake = 0.12;
  if (built[r][c]) { sfxTick(); return; }
  if (!target[r][c]) {
    G.wrong++; sfxMiss(); popup('OFF!', '#fb7185', x, 1.6, z); p.flash = 0.5;
    if (!practice) { addCombo(0); loseGroove(P.wrongLoss); }
    return;
  }
  const ad = Math.abs(d);
  if (ad > P.goodWin) {
    G.wrong++; sfxMiss(); popup(d < 0 ? 'EARLY' : 'LATE', '#fb7185', x, 1.6, z); p.flash = 0.5;
    if (!practice) { addCombo(0); loseGroove(P.wrongLoss * 0.5); }
    return;
  }
  const perfect = ad <= P.perfectWin;
  built[r][c] = 1; builtAt[r][c] = c + nNear * COLS;
  playRow(r, c);
  addCombo(G.combo + 1);
  const home = (pl.slot === 0) === (r < 2);
  const base = perfect ? P.scorePerfect : P.scoreGood;
  G.score += Math.round(base * (1 + Math.min(G.combo, P.comboCap) * P.comboMult) * (home ? 1 : P.assistMult));
  if (perfect) { G.perfect++; G.groove = Math.min(P.grooveMax, G.groove + P.perfectGain); sfxPerfect(); } else { G.good++; G.groove = Math.min(P.grooveMax, G.groove + P.goodGain); sfxGood(); }
  G.hits[pl.slot]++;
  popup(perfect ? 'PERFECT!' : 'GOOD', perfect ? '#fde047' : '#67e8f9', x, 1.7, z);
  burst(x, 0.9, z, P.rowColors[r], perfect ? 2.2 : 1.5, 0.6);
  p.pulse = 1;
  let done = true; for (let k = 0; k < COLS; k++) if (target[r][k] && !built[r][k]) { done = false; break; }
  if (done) lockRow(r);
}
function lockRow(r) {
  G.locked[r] = true; G.layers = G.locked.filter(Boolean).length; G.score += P.rowLockBonus;
  popup(P.rowNames[r] + ' LOCKED +' + P.rowLockBonus, P.rowColors[r], 0, 2.6, padZ(r));
  burst(0, 1.2, padZ(r), P.rowColors[r], 5, 0.9); sfxLock(); bark('race_boost', 12);
  emitConfetti(0, 1.5, padZ(r), 18, 0, 6, 0, 8);
  if (G.locked.every(Boolean)) roundClear();
}
function checkMiss(n) {
  const c = mod(n, COLS), practice = Math.floor(n / COLS) < P.warmupLoops;
  for (let r = 0; r < ROWS; r++) {
    if (target[r][c] && !built[r][c]) {
      G.miss++; pads[padIdx(r, c)].flash = 0.6; pads[padIdx(r, c)].squash = 0;
      if (!practice) { addCombo(0); sfxMiss(); popup('MISS', '#fb7185', padX(c), 1.4, padZ(r)); loseGroove(P.missLoss); }
    }
  }
}
function onStep(n) {
  G.beatPulse = 1;
  if (n < 0) { tone(n === -1 ? 1400 : 1000, 0.05, 'square', 0.1); return; }
  const col = mod(n, COLS); G.col = col;
  if (col === 0) {
    G.loop = Math.floor(n / COLS);
    if (G.loop >= P.warmupLoops + P.loopsMax && G.phase === 'play') { endGame(false, 'OUT OF LOOPS'); return; }
  }
  for (let r = 0; r < ROWS; r++) {
    if (built[r][col] && builtAt[r][col] !== n) { playRow(r, col); const p = pads[padIdx(r, col)]; p.pulse = 1; padBounce(p, false); }
  }
  layerStep(col);
}
function roundClear() {
  G.phase = 'clear'; G.phaseT = 0;
  const left = Math.max(0, P.warmupLoops + P.loopsMax - 1 - G.loop);
  const bonus = P.roundClearBonus + left * P.loopLeftBonus; G.score += bonus; G.cleared++;
  sfxFanfare(); bark('guide_celebrate', 4);
  fireCannon(G.combo >= P.comboPerShot ? 2 : 1);
  banner('<b>ROUND CLEAR!</b><br><span>+' + fmt(bonus) + ' (loops left ' + left + ')  -  combo x' + G.combo + '</span>');
}
function fireCannon(n) {
  sfxBoom();
  const cp = cannon.root.position;
  for (let k = 0; k < n; k++) emitConfetti(cp.x + 1.1, 2.0, cp.z, 40, 7 + k, 11, 0.5, 6);
  burst(cp.x + 1.1, 2.0, cp.z, '#f472b6', 4, 0.8);
}
function startFinale() {
  G.phase = 'finale'; G.phaseT = 0; G.shots = 0; G.shotT = 0; G.wheelT = -1; G.wheelDone = false;
  gridRoot.visible = false; playhead.visible = false; podium.root.visible = true;
  camPosT.set(0, 6.5, 13); camLookT.set(0, 1.6, -2.0);
  banner('<b>FINALE!</b><br><span>Locked combos fire the cannon - spin the prize wheel!</span>');
  bark('guide_party_start', 4);
}
function finaleTick(dt) {
  G.phaseT += dt; G.shotT += dt;
  const maxShots = Math.min(P.maxShots, 1 + Math.floor(G.bestCombo / P.comboPerShot));
  if (G.shots < maxShots && G.shotT >= 0.7) { G.shotT = 0; G.shots++; fireCannon(1); }
  if (G.wheelT < 0 && G.phaseT >= P.wheelStart) { G.wheelT = 0; wheel.play('activate'); }
  if (G.wheelT >= 0 && !G.wheelDone) {
    G.wheelT += dt;
    if (Math.floor(G.wheelT * 12) !== Math.floor((G.wheelT - dt) * 12)) sfxTick();
    if (G.wheelT >= P.wheelSpin) {
      G.wheelDone = true; wheel.play('idle');
      G.wheelIdx = (G.bestCombo + G.perfect + G.cleared) % P.wheelBonuses.length;
      G.bonus = P.wheelBonuses[G.wheelIdx]; G.score += G.bonus;
      wheelLabel.visible = true; setLabel(wheelLabel, 'BONUS +' + G.bonus, '#fde68a');
      burst(13.2, 3, -3, '#fde68a', 6, 1.0); emitConfetti(13.2, 3, -3, 50, 0, 8, 2, 8); sfxFanfare();
    }
  }
  if (G.phaseT >= P.finaleTime) {
    G.phase = 'win'; bark('guide_party_win', 4);
    const tot = G.perfect + G.good + G.miss + G.wrong;
    const acc = tot ? (G.perfect + 0.6 * G.good) / tot : 0;
    const stars = acc >= 0.8 ? 3 : acc >= 0.55 ? 2 : 1;
    banner('<b>YOU ROCKED THE TOYBOX!</b><br><span>' + '*'.repeat(stars) + '  Score ' + fmt(G.score) + '  -  best combo x' + G.bestCombo + '  -  wheel +' + G.bonus + '</span><br><span>Press R / SPACE / ENTER to play again</span>');
  }
}
function endGame(win, why) {
  G.phase = 'lose'; G.msg = why; sfxMiss(); bark('race_win_ai', 6);
  banner('<b>' + why + '</b><br><span>Score ' + fmt(G.score) + '  -  round ' + (G.round + 1) + '  -  best combo x' + G.bestCombo + '</span><br><span>Press R / SPACE / ENTER to retry</span>');
}
function tick(dt) {
  G.time += dt; G.phaseT += G.phase === 'finale' ? 0 : dt;
  if (!G.aiDecided && G.time > P.aiDecideTime) {
    G.aiDecided = true;
    if (!G.aiManual) { G.aiOn = !(seen[0] && seen[1]); G.aiSlot = (!seen[0] && seen[1]) ? 0 : 1; }
  }
  const gps = gpState();
  const inp = [readInput(0, gps), readInput(1, gps)];
  for (const k in latch) latch[k] = false;
  if (G.aiOn && G.time - lastHuman[G.aiSlot] > P.aiOverrideTime) inp[G.aiSlot] = aiInput(G.aiSlot, players[G.aiSlot]);
  if (DEMO) { const o = 1 - G.aiSlot; if (G.time - lastHuman[o] > P.aiOverrideTime) inp[o] = aiInput(o, players[o]); }
  const anyAct = inp[0].act || inp[1].act;
  if (G.phase === 'title') {
    if (anyAct || G.time > P.titleAuto) { startRound(0); }
  } else if (G.phase === 'play') {
    G.bt += dt;
    const n = Math.floor(G.bt / G.sd);
    while (G.stepDone < n && G.phase === 'play') { G.stepDone++; onStep(G.stepDone); }
    while (G.phase === 'play' && G.bt >= G.missStep * G.sd + P.goodWin + 0.0005) { checkMiss(G.missStep); G.missStep++; }
  } else if (G.phase === 'clear') {
    if (G.phaseT > P.clearTime) { if (G.round + 1 < P.rounds.length) startRound(G.round + 1); else startFinale(); }
  } else if (G.phase === 'finale') {
    finaleTick(dt);
  } else if ((G.phase === 'win' || G.phase === 'lose') && anyAct && G.phaseT > 0.8) {
    resetGame();
  }
  const moving = G.phase === 'play' || G.phase === 'title' || G.phase === 'clear';
  players.forEach((pl, s) => {
    const I = inp[s];
    if (pl.hop) {
      const h = pl.hop; h.t += dt; const k = Math.min(1, h.t / P.hopTime);
      pl.x = h.sx + (h.tx - h.sx) * k; pl.z = h.sz + (h.tz - h.sz) * k; pl.y = BASE_Y + 4 * P.hopHeight * k * (1 - k);
      if (k >= 1) { pl.hop = null; pl.y = BASE_Y; pl.hops++; if (G.phase === 'play') judge(pl, h.r, h.c); }
      return;
    }
    if (G.phase === 'finale' || G.phase === 'win') {
      const tx = (G.hits[0] >= G.hits[1]) === (s === 0) ? 0 : -2.4, tz = -1.2;
      const ty = tx === 0 ? 2.2 : 0.0;
      pl.x += (tx - pl.x) * Math.min(1, dt * 3); pl.z += (tz - pl.z) * Math.min(1, dt * 3); pl.y += (ty - pl.y) * Math.min(1, dt * 3);
      return;
    }
    if (!moving) return;
    const ax = P.moveSpeed * 9;
    pl.vx += clamp(I.mx * P.moveSpeed - pl.vx, -ax * dt, ax * dt); pl.vz += clamp(I.mz * P.moveSpeed - pl.vz, -ax * dt, ax * dt);
    pl.x = clamp(pl.x + pl.vx * dt, -LIMX, LIMX); pl.z = clamp(pl.z + pl.vz * dt, -LIMZ, LIMZ); pl.y = BASE_Y;
    if (Math.hypot(pl.vx, pl.vz) > 0.8) pl.face = Math.atan2(pl.vx, pl.vz);
    if (I.act && (G.phase === 'play' || G.phase === 'title')) startHop(pl);
  });
  players.forEach((pl, s) => { G.pl[s].x = pl.x; G.pl[s].y = pl.y; G.pl[s].z = pl.z; });
}

// ---------------------------------------------------------------- per-frame visuals
function visuals(dt, t) {
  const sd = G.sd, L = COLS * sd;
  const pos = G.phase === 'play' ? Math.max(0, G.bt) / sd : 0;
  const ph = pos % COLS;
  playhead.position.x = padX(0) + ph * SPX - 0.0;
  playhead.material.opacity = 0.18 + 0.2 * G.beatPulse;
  const curCol = Math.floor(ph);
  pads.forEach((p) => {
    const r = p.r, c = p.c;
    const isT = target[r][c] && G.phase === 'play', isB = built[r][c];
    let tt = mod(c * sd - (Math.max(0, G.bt) % L), L);
    const near = isT && !isB ? clamp(1 - tt / (3.5 * sd), 0, 1) : 0;
    p.pulse = Math.max(0, p.pulse - dt * 3); p.flash = Math.max(0, p.flash - dt * 2.5); p.squash = Math.max(0, p.squash - dt * 4);
    p.baseMat.emissiveIntensity = 0.1 + (isB ? 0.5 : 0) + p.pulse * 0.9 + near * 0.5;
    p.baseMat.color.copy(p.col).multiplyScalar(isB ? 0.95 : 0.55 + near * 0.3);
    if (p.flash > 0) p.baseMat.color.lerp(new THREE.Color('#ef4444'), p.flash);
    if (isT && !isB) { p.ringMat.opacity = 0.5 + 0.3 * Math.sin(t * 6 + c) + near * 0.4; const sc = 1 + near * 0.25 + 0.05 * Math.sin(t * 6 + c); p.ring.scale.setScalar(sc); }
    else if (isB) { p.ringMat.opacity = 0.25 + p.pulse * 0.6; p.ring.scale.setScalar(1 + p.pulse * 0.3); }
    else p.ringMat.opacity = 0;
    p.spring.scale.set(1 + p.squash * 0.12, 1 - p.squash * 0.35, 1 + p.squash * 0.12);
    if (p.mixer && p.animT > 0) { p.mixer.update(dt); p.animT -= dt; }
    const tile = tiles[padIdx(r, c)];
    const hl = curCol === c && G.phase === 'play' ? 1 : 0;
    tile.material.emissiveIntensity = (isB ? 1.0 : isT ? 0.4 : 0.04) + hl * 0.5;
    tile.material.color.set(isB ? '#fef9c3' : isT ? '#6d28d9' : '#3b0764');
    tile.scale.setScalar(1 + hl * 0.18 + p.pulse * 0.15);
  });
  G.beatPulse = Math.max(0, G.beatPulse - dt * 4);
  G.shake = Math.max(0, G.shake - dt * 1.2);
  players.forEach((pl, i) => {
    const a = pl.actor;
    a.root.position.set(pl.x, pl.y, pl.z); a.root.rotation.y = pl.face;
    const sp = Math.hypot(pl.vx || 0, pl.vz || 0);
    if (pl.hop) a.play('jump', true); else a.play(sp > 0.8 ? 'walk' : 'idle');
    if (a.mixer) a.mixer.update(dt);
    const h = halos[i]; h.position.set(pl.x, 0.86, pl.z); h.scale.setScalar(1 + 0.1 * Math.sin(t * 5 + i));
    h.visible = G.phase !== 'finale' && G.phase !== 'win';
  });
  // penguin backup dancer: bounces to the beat, waves when the combo is hot
  penguin.play(G.combo >= 6 || G.phase === 'finale' || G.phase === 'win' ? 'wave' : 'idle');
  if (penguin.mixer) penguin.mixer.update(dt);
  penguin.root.position.y = Math.abs(Math.sin(t * Math.PI * (1 / sd) * 0.5)) * (0.15 + Math.min(G.combo, 12) * 0.03);
  penguin.root.rotation.y = Math.sin(t * 2) * 0.3;
  if (G.phase === 'finale' || G.phase === 'win') penguin.root.position.x += (3.2 - penguin.root.position.x) * Math.min(1, dt * 2); else penguin.root.position.x += (0 - penguin.root.position.x) * Math.min(1, dt * 2);
  if (cannon.mixer) cannon.mixer.update(dt);
  if (wheel.mixer) wheel.mixer.update(dt);
  const sp = wheel.fb && wheel.fb.userData.spinner;
  if (sp && G.wheelT >= 0) { const u = clamp(G.wheelT / P.wheelSpin, 0, 1); sp.rotation.z = -(1 - Math.pow(1 - u, 3)) * Math.PI * 14; }
  dice.forEach((d, i) => {
    const cur = i === G.round, done = i < G.cleared;
    d.root.position.y = cur ? Math.abs(Math.sin(t * 4)) * 0.4 : 0; d.root.rotation.y = done ? t * 1.5 : cur ? Math.sin(t * 3) * 0.4 : 0;
    diceRing[i].material.color.set(done ? '#facc15' : cur ? TH.accent : '#a78bfa'); diceRing[i].material.opacity = done || cur ? 0.7 : 0.2;
    diceLab[i].position.y = 1.9 + (cur ? Math.abs(Math.sin(t * 4)) * 0.4 : 0);
  });
  decor.forEach((m, i) => { m.rotation.y += dt * 0.4; m.position.y = 0.9 + Math.sin(t * 1.2 + i) * 0.35 + G.beatPulse * 0.15; });
  updateFx(dt); updateConfetti(dt); updatePopups(dt);
  camPos.lerp(camPosT, Math.min(1, dt * 1.6)); camLook.lerp(camLookT, Math.min(1, dt * 1.6));
  camera.position.copy(camPos); camera.position.x += (Math.random() - 0.5) * G.shake * 0.25; camera.position.y += (Math.random() - 0.5) * G.shake * 0.25;
  camera.lookAt(camLook);
  if (G.phase === 'title') banner('<b>TOYBOX BEAT MACHINE</b><br><span>Hop-stomp the glowing pads on the beat. Lock all four rows!</span><br><span>Press SPACE / ENTER to start</span>');
  updateHud();
}

// ---------------------------------------------------------------- input wiring + main loop
window.addEventListener('keydown', (e) => {
  if (e.code === 'Tab' || e.code === 'Space' || e.code.indexOf('Arrow') === 0) e.preventDefault();
  if (e.repeat) return;
  ac(); keyDown(e.code);
});
window.addEventListener('keyup', (e) => keyUp(e.code));
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
window.addEventListener('pointerdown', () => { ac(); });
let last = performance.now(), acc = 0, clockT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  try {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; acc += dt * SPEED; clockT += dt;
    while (acc >= FIXED) { tick(FIXED); acc -= FIXED; }
    visuals(dt, clockT);
    renderer.render(scene, camera);
  } catch (e) { if (!frame.err) { frame.err = true; console.warn('frame', e && e.message); } }
}
requestAnimationFrame(frame);
visuals(0.016, 0); renderer.render(scene, camera);
