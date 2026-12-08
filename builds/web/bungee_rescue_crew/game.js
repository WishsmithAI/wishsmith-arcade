// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// MIT License - Wishsmith
// Canyon Bungee Rescue - web target. P1 braces on the canyon ledge, P2 dives on the spring tether.
import * as THREE from './toybox_juice/vendor/three.module.js';
import { GLTFLoader } from './toybox_juice/vendor/GLTFLoader.js';
import * as SkeletonUtils from './toybox_juice/vendor/SkeletonUtils.js';

const P = {"gravity":18,"lives":3,"p1Speed":6.5,"p1Accel":38,"p1Friction":12,"p1Mass":3,"p1Lim":25,"p2Mass":1,"p2Air":24,"p2Up":15,"p2Down":22,"p2Ground":6.5,"p2MaxSpeed":24,"airDrag":0.25,"braceDrag":1.1,"diveVel":10,"diveVx":5,"diveCd":0.7,"dropTime":0.4,"k":11,"damp":3.4,"braceK":1.8,"braceDamp":2,"warnK":2,"restMin":2.5,"restMax":14,"restStart":6,"reelSpeed":5,"warnLen":15.5,"snapLen":17.5,"invTime":2,"anchorY":1,"anchorY2":0.9,"shelfHalf":31,"floorY":-19,"islandHalf":1.8,"treeX":-21,"deliverR":3.6,"haulR":9,"grabR":1.9,"coinR":1.15,"padVel":17,"pads":[-1.5,7.5,16],"pointsCritter":100,"pointsCoin":10,"pointsBigCoin":30,"timeBonus":2,"comboBonus":25,"comboWindow":14,"clearPause":3,"rounds":[{"time":80,"critters":[[-12,-5,0],[-4,-6.5,1],[5,-5.5,2]]},{"time":95,"critters":[[-14,-7,1],[-6,-9,2],[4,-8,0],[13,-6.5,1]]},{"time":110,"critters":[[-16,-8,2],[-8,-11,0],[1,-9.5,1],[10,-12,2],[19,-9,0]]}],"humanIdle":4,"aiDecideAt":3.5};
const GAME_ID = 'bungee_rescue_crew';
const GENRE = 'bungee_rescue_crew';
const THEME = {"sky":"#38bdf8","ground":"#78716c","accent":"#f472b6"};

var keys = {};
var sim = null;
var aiOn = true, aiAuto = true;
var seen1 = false, seen2 = false, last1 = -99, last2 = -99, clock = 0;
var act2Q = false, errCount = 0, lastErr = '';
var endAt = 0;

window.__WISHSMITH_PASSPORT__ = Object.assign(window.__WISHSMITH_PASSPORT__ || {}, {
  schema: 'wishsmith.passport_runtime/1',
  game_id: GAME_ID,
  genre: GENRE,
  getState: function () { try { return snapshot(); } catch (e) { return { game_id: GAME_ID, error: true }; } },
  sendKey: function (code, holdMs) {
    var ms = (holdMs === undefined || holdMs === null) ? 120 : holdMs;
    keyDown(String(code));
    setTimeout(function () { keyUp(String(code)); }, ms);
  }
});

function snapshot() {
  var s = sim;
  if (!s) return { game_id: GAME_ID, phase: 'loading', score: 0, ai: aiOn, p1: { x: 0, y: 0, z: 0 }, p2: { x: 0, y: 0, z: 0 } };
  return {
    game_id: GAME_ID, genre: GENRE, phase: s.phase, score: s.score, round: s.round + 1, rounds: P.rounds.length,
    stage: s.round + 1, lives: s.lives, time: Math.round(s.time * 10) / 10, rescued: s.saved, total: s.cr.length,
    combo: s.combo, carrying: s.p2.carry, tether: { len: s.rope.len, rest: s.rope.rest, warn: s.rope.warn, braced: s.p1.brace },
    ai: aiOn, ai_p1: aiRole1(), ai_p2: aiRole2(),
    p1: { x: s.p1.x, y: 0, z: 0 }, p2: { x: s.p2.x, y: s.p2.y, z: 0 }
  };
}

// ---------------------------------------------------------------- audio
var actx = null;
function ensureAudio() {
  try {
    if (!actx) { var AC = window.AudioContext || window.webkitAudioContext; if (AC) actx = new AC(); }
    if (actx && actx.state === 'suspended') actx.resume().catch(function () { });
  } catch (e) { }
}
function tone(f0, f1, dur, type, vol) {
  try {
    if (!actx) return;
    var o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime;
    o.type = type || 'square'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(vol || 0.12, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + dur + 0.02);
  } catch (e) { }
}
function sfx(kind) {
  if (kind === 'coin') { tone(780, 1400, 0.12, 'square', 0.09); }
  else if (kind === 'grab') { tone(300, 700, 0.16, 'triangle', 0.14); }
  else if (kind === 'deliver') { tone(520, 1040, 0.22, 'triangle', 0.16); setTimeout(function () { tone(780, 1560, 0.22, 'triangle', 0.14); }, 110); }
  else if (kind === 'dive') { tone(500, 140, 0.25, 'sawtooth', 0.09); }
  else if (kind === 'pad') { tone(200, 900, 0.2, 'sine', 0.16); }
  else if (kind === 'warn') { tone(180, 160, 0.18, 'square', 0.08); }
  else if (kind === 'snap') { tone(260, 40, 0.4, 'sawtooth', 0.18); }
  else if (kind === 'win') { tone(523, 1046, 0.5, 'triangle', 0.18); setTimeout(function () { tone(659, 1318, 0.5, 'triangle', 0.16); }, 180); }
  else { tone(440, 220, 0.12, 'sine', 0.1); }
}
function voice(id) { try { const a = new Audio('./voices/opus/' + id + '.ogg'); a.volume = 0.8; a.play().catch(() => {}); } catch (e) {} }

// ---------------------------------------------------------------- input
var P1KEYS = { KeyW: 1, KeyA: 1, KeyS: 1, KeyD: 1, Space: 1 };
var P2KEYS = { ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1, Enter: 1, NumpadEnter: 1 };
function markHuman(code) {
  if (P1KEYS[code]) { seen1 = true; last1 = clock; }
  if (P2KEYS[code]) { seen2 = true; last2 = clock; }
}
function keyDown(code) {
  var fresh = !keys[code];
  keys[code] = true;
  ensureAudio();
  markHuman(code);
  if (!fresh) return;
  if (code === 'Enter' || code === 'NumpadEnter') act2Q = true;
  if (code === 'Tab') { aiOn = !aiOn; aiAuto = false; if (aiOn) voice('guide_follow'); }
  if (code === 'KeyR') resetGame();
  if (sim && (sim.phase === 'won' || sim.phase === 'lost') && clock - endAt > 0.8 && (code === 'Space' || code === 'Enter')) resetGame();
}
function keyUp(code) { keys[code] = false; }
window.addEventListener('keydown', function (e) {
  if (e.code === 'Tab' || e.code === 'Space' || e.code.indexOf('Arrow') === 0) e.preventDefault();
  keyDown(e.code);
});
window.addEventListener('keyup', function (e) { keyUp(e.code); });
window.addEventListener('blur', function () { keys = {}; });

function aiRole1() { return aiOn && (clock - last1 > P.humanIdle); }
function aiRole2() { return aiOn && (clock - last2 > P.humanIdle); }

var padPrevA2 = false;
function pollPads() {
  var g1 = { mx: 0, my: 0, a: false }, g2 = { mx: 0, my: 0, a: false };
  try {
    var pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (var i = 0; i < 4; i++) {
      var gp = pads ? pads[i] : null;
      if (!gp) continue;
      var t = (i % 2 === 0) ? g1 : g2;
      var ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
      if (Math.abs(ax) < 0.18) ax = 0;
      if (Math.abs(ay) < 0.18) ay = 0;
      var bt = gp.buttons || [];
      if (bt[14] && bt[14].pressed) ax = -1;
      if (bt[15] && bt[15].pressed) ax = 1;
      if (bt[12] && bt[12].pressed) ay = -1;
      if (bt[13] && bt[13].pressed) ay = 1;
      if (ax !== 0) t.mx = ax;
      if (ay !== 0) t.my = -ay;
      if (bt[0] && bt[0].pressed) t.a = true;
    }
  } catch (e) { }
  if (g1.mx !== 0 || g1.my !== 0 || g1.a) { seen1 = true; last1 = clock; }
  if (g2.mx !== 0 || g2.my !== 0 || g2.a) { seen2 = true; last2 = clock; }
  if (g2.a && !padPrevA2) act2Q = true;
  padPrevA2 = g2.a;
  return { g1: g1, g2: g2 };
}
function gatherInputs() {
  var pd = pollPads();
  var a = { mx: 0, reel: 0, brace: false }, b = { mx: 0, my: 0, act: false };
  var hx = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
  var hr = (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0);
  if (pd.g1.mx !== 0) hx = pd.g1.mx;
  if (pd.g1.my !== 0) hr = -Math.sign(pd.g1.my);
  var hb = !!keys.Space || pd.g1.a;
  var h2x = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0);
  var h2y = (keys.ArrowUp ? 1 : 0) - (keys.ArrowDown ? 1 : 0);
  if (pd.g2.mx !== 0) h2x = pd.g2.mx;
  if (pd.g2.my !== 0) h2y = Math.sign(pd.g2.my);
  var act = act2Q; act2Q = false;
  if (aiRole1()) { a = sim.ai1(); } else { a.mx = hx; a.reel = hr; a.brace = hb; }
  if (aiRole2()) { b = sim.ai2(); } else { b.mx = h2x; b.my = h2y; b.act = act; }
  return { a: a, b: b };
}

// ---------------------------------------------------------------- renderer + scene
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
const skyCol = new THREE.Color(THEME.sky);
scene.background = skyCol;
scene.fog = new THREE.Fog(skyCol.clone().lerp(new THREE.Color(0xffffff), 0.35), 45, 150);
const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 300);
camera.position.set(-14, -2, 31);
var camX = -14, camY = -2;

const sun = new THREE.DirectionalLight(0xfff0cf, 2.6);
sun.position.set(-16, 26, 20);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -40; sun.shadow.camera.right = 40; sun.shadow.camera.top = 30; sun.shadow.camera.bottom = -30;
sun.shadow.camera.near = 1; sun.shadow.camera.far = 100;
sun.shadow.bias = -0.0005;
scene.add(sun); scene.add(sun.target);
scene.add(new THREE.HemisphereLight(0xbfe6ff, 0x6b5b4b, 1.0));
const rim = new THREE.DirectionalLight(0xffb27a, 1.7);
rim.position.set(24, 12, -22);
scene.add(rim);

function stdMat(color, rough) { return new THREE.MeshStandardMaterial({ color: color, roughness: rough === undefined ? 0.85 : rough, metalness: 0.02 }); }
function mkBox(w, h, d, color, x, y, z, cast, recv) {
  var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), stdMat(color));
  m.position.set(x, y, z); m.castShadow = !!cast; m.receiveShadow = !!recv; scene.add(m); return m;
}

// ---- canyon world (static)
(function buildWorld() {
  var seed = 7;
  function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  var strata = [0x8b7867, 0x9a8570, 0xa8917a, 0x7d6b5c, 0xb59d84, 0x6f5f52];
  for (var i = 0; i < 8; i++) {
    mkBox(190, 5.2, 4, strata[i % strata.length], 0, -34 + i * 5.2, -26, false);
  }
  for (var s = -1; s <= 1; s += 2) {
    for (var j = 0; j < 7; j++) {
      var h = 18 + rnd() * 30, w = 5 + rnd() * 5;
      var m = mkBox(w, h, 5 + rnd() * 3, strata[j % strata.length], s * (44 + j * 7), -22 + h / 2 - 2, -12 - rnd() * 6, false);
      m.castShadow = true;
    }
    mkBox(12, 44, 9, 0x78716c, s * 37.5, -22, -1.5, true);
    mkBox(12.5, 1.2, 9.4, 0xa8a29e, s * 37.5, 0.5, -1.5, false);
  }
  for (var q = 0; q < 6; q++) {
    var ph = 10 + rnd() * 16;
    var pm = mkBox(3 + rnd() * 3, ph, 3, strata[(q + 2) % strata.length], -34 + q * 14 + rnd() * 5, -26 + ph / 2, -14, true);
    pm.rotation.y = rnd();
  }
  var river = new THREE.Mesh(new THREE.PlaneGeometry(200, 50), new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.85 }));
  river.rotation.x = -Math.PI / 2; river.position.set(0, -22, -8); river.receiveShadow = true; scene.add(river);
  // the ledge (shelf) P1 stands on
  mkBox(2 * P.shelfHalf + 6, 1.6, 6, new THREE.Color(THEME.ground).getHex(), 0, -0.8, 0, true, true);
  mkBox(2 * P.shelfHalf + 6, 0.2, 6.1, 0xa8a29e, 0, -0.1, 0, false, true);
  for (var f = -30; f <= 30; f += 6) {
    mkBox(0.22, 1.1, 0.22, 0x92400e, f, 0.55, 2.7, true);
  }
  mkBox(2 * P.shelfHalf, 0.12, 0.12, 0xb45309, 0, 1.05, 2.7, false);
})();

// ---------------------------------------------------------------- VFX (additive starburst + shockwave ring)
const vfx = { items: [], stars: [], rings: [], sparks: [] };
function makeStarTexture() {
  var c = document.createElement('canvas'); c.width = 64; c.height = 64;
  var g = c.getContext('2d');
  var gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(32, 2); g.lineTo(32, 62); g.moveTo(2, 32); g.lineTo(62, 32); g.stroke();
  g.lineWidth = 2; g.beginPath(); g.moveTo(10, 10); g.lineTo(54, 54); g.moveTo(54, 10); g.lineTo(10, 54); g.stroke();
  return new THREE.CanvasTexture(c);
}
const starTex = makeStarTexture();
(function buildVfxPools() {
  var i;
  for (i = 0; i < 10; i++) {
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, color: 0xffffff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    sp.visible = false; scene.add(sp); vfx.stars.push(sp);
    var rg = new THREE.Mesh(new THREE.RingGeometry(0.82, 1.0, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, side: THREE.DoubleSide }));
    rg.visible = false; scene.add(rg); vfx.rings.push(rg);
  }
  for (i = 0; i < 64; i++) {
    var sk = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, color: 0xffffff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    sk.visible = false; scene.add(sk); vfx.sparks.push(sk);
  }
})();
function takeFree(pool) {
  for (var i = 0; i < pool.length; i++) if (!pool[i].visible) return pool[i];
  return null;
}
function burst(x, y, color, size) {
  var col = new THREE.Color(color), sz = size || 1;
  var st = takeFree(vfx.stars);
  if (st) { st.visible = true; st.position.set(x, y, 1.2); st.material.color.copy(col); st.material.opacity = 1; vfx.items.push({ o: st, kind: 'star', age: 0, life: 0.6, s: 4.2 * sz }); }
  var rg = takeFree(vfx.rings);
  if (rg) { rg.visible = true; rg.position.set(x, y, 1.0); rg.material.color.copy(col); rg.material.opacity = 1; vfx.items.push({ o: rg, kind: 'ring', age: 0, life: 0.7, s: 5.5 * sz }); }
  for (var i = 0; i < 9; i++) {
    var sk = takeFree(vfx.sparks);
    if (!sk) break;
    var ang = (i / 9) * Math.PI * 2 + x;
    sk.visible = true; sk.position.set(x, y, 1.3); sk.material.color.copy(col); sk.material.opacity = 1;
    vfx.items.push({ o: sk, kind: 'spark', age: 0, life: 0.55, vx: Math.cos(ang) * 6 * sz, vy: Math.sin(ang) * 6 * sz + 2, s: 0.7 });
  }
}
function updateVfx(dt) {
  for (var i = vfx.items.length - 1; i >= 0; i--) {
    var it = vfx.items[i];
    it.age += dt;
    var u = it.age / it.life;
    if (u >= 1) { it.o.visible = false; vfx.items.splice(i, 1); continue; }
    it.o.material.opacity = 1 - u;
    if (it.kind === 'star') { it.o.scale.setScalar(it.s * (0.35 + u * 0.9)); it.o.material.rotation = u * 1.2; }
    else if (it.kind === 'ring') { it.o.scale.setScalar(0.3 + it.s * u); }
    else { it.o.position.x += it.vx * dt; it.o.position.y += it.vy * dt; it.vy -= 9 * dt; it.o.scale.setScalar(it.s * (1 - u * 0.6)); }
  }
}

// ---------------------------------------------------------------- entities (procedural first, GLB swapped in)
const loader = new GLTFLoader();
const gltfCache = {};
const actors = [];
function procPerson(color, hat) {
  var g = new THREE.Group();
  var body = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.9, 6, 12), stdMat(color)); body.position.y = 0.95; body.castShadow = true; g.add(body);
  var head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 12), stdMat(0xfde68a)); head.position.y = 1.78; head.castShadow = true; g.add(head);
  var cap = new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), stdMat(hat)); cap.position.y = 1.86; g.add(cap);
  return g;
}
function procCritter(color, belly) {
  var g = new THREE.Group();
  var body = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 12), stdMat(color)); body.position.y = 0.6; body.scale.set(1, 1.05, 0.9); body.castShadow = true; g.add(body);
  var bl = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), stdMat(belly)); bl.position.set(0, 0.5, 0.3); g.add(bl);
  var head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), stdMat(color)); head.position.y = 1.2; head.castShadow = true; g.add(head);
  return g;
}
function newActor(fallback, pos) {
  var holder = new THREE.Group();
  holder.add(fallback);
  holder.position.copy(pos || new THREE.Vector3());
  scene.add(holder);
  var a = { holder: holder, fallback: fallback, model: null, mixer: null, clips: {}, cur: '', ry: 0, tx: 0 };
  actors.push(a);
  return a;
}
function playClip(a, names) {
  if (!a.mixer) return;
  for (var i = 0; i < names.length; i++) {
    var act = a.clips[names[i]];
    if (act) {
      if (a.cur === names[i]) return;
      var prev = a.clips[a.cur];
      act.reset().fadeIn(0.2).play();
      if (prev && prev !== act) prev.fadeOut(0.2);
      a.cur = names[i];
      return;
    }
  }
}
function fitModel(src, opt) {
  var wrap = new THREE.Group();
  wrap.add(src);
  var b = new THREE.Box3().setFromObject(src);
  var sz = b.getSize(new THREE.Vector3());
  var s = opt.w ? opt.w / Math.max(sz.x, 0.01) : opt.h / Math.max(sz.y, 0.01);
  src.scale.setScalar(s);
  wrap.updateMatrixWorld(true);
  b.setFromObject(wrap);
  var c = b.getCenter(new THREE.Vector3());
  src.position.set(-c.x, (opt.top ? -b.max.y : -b.min.y) - (opt.drop || 0), -c.z);
  return wrap;
}
function tintModel(root, color, amt) {
  var tc = new THREE.Color(color);
  root.traverse(function (o) {
    if (!o.isMesh) return;
    var tint = function (m) { var c = m.clone(); if (c.color) c.color.lerp(tc, amt); return c; };
    o.material = Array.isArray(o.material) ? o.material.map(tint) : tint(o.material);
  });
}
function loadGltf(id) {
  if (!gltfCache[id]) {
    gltfCache[id] = new Promise(function (resolve) {
      try { loader.load('./assets/' + id + '.glb', function (g) { resolve(g); }, undefined, function () { resolve(null); }); }
      catch (e) { resolve(null); }
    });
  }
  return gltfCache[id];
}
function applyModel(a, id, opt) {
  a.wantId = id;
  return loadGltf(id).then(function (g) {
    if (!g || !g.scene || a.wantId !== id) return;
    try {
      var src = SkeletonUtils.clone(g.scene);
      if (opt.tint) tintModel(src, opt.tint, 0.55);
      src.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });
      var wrap = fitModel(src, opt);
      a.holder.add(wrap);
      if (opt.keepTop && a.fallback.children.length > 1) { a.fallback.children[0].visible = false; } else { a.fallback.visible = false; }
      a.model = wrap;
      if (g.animations && g.animations.length) {
        a.mixer = new THREE.AnimationMixer(src);
        g.animations.forEach(function (clip) {
          var nm = clip.name.toLowerCase();
          var act = a.mixer.clipAction(clip);
          a.clips[nm] = act;
        });
        playClip(a, ['idle', 'walk']);
      }
    } catch (e) { }
  }).catch(function () { });
}

const E = { p1: null, p2: null, crit: [], isl: [], pads: [], coins: [], tree: null, rope: [], arrows: [], zone: null, anchor: null };
const CRIT = [
  { id: 'anim_red_panda', h: 1.5, col: 0xc2410c, belly: 0xfed7aa },
  { id: 'anim_rain_frog', h: 1.0, col: 0x22c55e, belly: 0xfef08a },
  { id: 'anim_penguin_waddle', h: 1.5, col: 0x1e293b, belly: 0xf8fafc }
];
const ARROW_GEO = new THREE.ConeGeometry(0.35, 0.7, 4);
const COIN_GEO = new THREE.CylinderGeometry(0.42, 0.42, 0.14, 5);
const ROPE_N = 22;

function buildEntities() {
  E.p1 = newActor(procPerson(0x2563eb, 0xfacc15), new THREE.Vector3(0, 0, 0.4));
  E.p2 = newActor(procPerson(0xf472b6, 0xf8fafc), new THREE.Vector3(0, 0, 0));
  E.tree = newActor((function () {
    var g = new THREE.Group();
    var trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, 3.2, 8), stdMat(0x78350f)); trunk.position.y = 1.6; trunk.castShadow = true; g.add(trunk);
    var hut = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.8, 3), stdMat(0xd6a15e)); hut.position.y = 4.0; hut.castShadow = true; g.add(hut);
    var roof = new THREE.Mesh(new THREE.ConeGeometry(2.7, 1.6, 4), stdMat(0xdc2626)); roof.position.y = 5.7; roof.rotation.y = Math.PI / 4; roof.castShadow = true; g.add(roof);
    var crown = new THREE.Mesh(new THREE.SphereGeometry(2.4, 12, 10), stdMat(0x16a34a)); crown.position.y = 5.0; crown.scale.set(1.2, 0.7, 1); g.add(crown);
    return g;
  })(), new THREE.Vector3(P.treeX - 1.5, 0, -1.8));
  var i, rc = sim.cr, pdata = sim.pads;
  for (i = 0; i < 6; i++) {
    var ci = CRIT[i % 3];
    var ca = newActor(procCritter(ci.col, ci.belly), new THREE.Vector3(0, -50, 0));
    ca.kind = -1;
    E.crit.push(ca);
    var ia = newActor((function () {
      var g = new THREE.Group();
      var rock = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 0.7, 1.6, 9), stdMat(0x78716c)); rock.position.y = -0.8; rock.castShadow = true; g.add(rock);
      var grass = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.85, 0.2, 9), stdMat(0x65a30d)); grass.position.y = -0.1; g.add(grass);
      return g;
    })(), new THREE.Vector3(0, -50, -0.2));
    E.isl.push(ia);
    var ar = new THREE.Mesh(ARROW_GEO, new THREE.MeshBasicMaterial({ color: new THREE.Color(THEME.accent), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.9 }));
    ar.rotation.x = Math.PI; ar.visible = false; scene.add(ar); E.arrows.push(ar);
  }
  for (i = 0; i < P.pads.length; i++) {
    var pa = newActor((function () {
      var g = new THREE.Group();
      var base = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.8, 0.35, 12), stdMat(0xef4444)); base.position.y = 0.18; base.castShadow = true; g.add(base);
      var top = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.12, 12), stdMat(0xfacc15)); top.position.y = 0.55; g.add(top);
      return g;
    })(), new THREE.Vector3(P.pads[i], 0, 0.9));
    E.pads.push(pa);
  }
  for (i = 0; i < 24; i++) {
    var cm = new THREE.Mesh(COIN_GEO, new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.6, emissive: 0x7a5200, emissiveIntensity: 0.6 }));
    cm.rotation.x = Math.PI / 2; cm.castShadow = true;
    var ch = new THREE.Group(); ch.add(cm); ch.visible = false; scene.add(ch);
    var cact = { holder: ch, fallback: cm, model: null, mixer: null, clips: {}, cur: '', ry: 0 };
    actors.push(cact); E.coins.push(cact);
  }
  var seg = new THREE.BoxGeometry(1, 1, 1);
  for (i = 0; i < ROPE_N; i++) {
    var rm = new THREE.Mesh(seg, new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.6, emissive: 0x3b2f06, emissiveIntensity: 0.5 }));
    rm.castShadow = true; scene.add(rm); E.rope.push(rm);
  }
  var zone = new THREE.Mesh(new THREE.RingGeometry(P.deliverR - 0.25, P.deliverR, 48), new THREE.MeshBasicMaterial({ color: 0x4ade80, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
  zone.rotation.x = -Math.PI / 2; zone.position.set(P.treeX, 0.05, 1.4); scene.add(zone); E.zone = zone;
  var anc = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.09, 8, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(THEME.accent), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.8 }));
  anc.rotation.x = Math.PI / 2; anc.visible = false; scene.add(anc); E.anchor = anc;
}

function assignRoundVisuals() {
  var i;
  for (i = 0; i < E.crit.length; i++) {
    var a = E.crit[i], ia = E.isl[i];
    if (i < sim.cr.length) {
      var c = sim.cr[i];
      ia.holder.visible = true; ia.holder.position.set(c.hx, c.hy, -0.2);
      a.holder.visible = true;
      var want = c.kind % 3;
      if (a.kind !== want) {
        a.kind = want;
        var ci = CRIT[want];
        if (a.model) { a.holder.remove(a.model); a.model = null; a.mixer = null; a.clips = {}; a.cur = ''; }
        a.holder.remove(a.fallback);
        a.fallback = procCritter(ci.col, ci.belly); a.holder.add(a.fallback); a.fallback.visible = true;
        applyModel(a, ci.id, { h: ci.h });
      }
    } else { ia.holder.visible = false; a.holder.visible = false; a.holder.position.y = -50; }
  }
  for (i = 0; i < E.coins.length; i++) E.coins[i].holder.visible = i < sim.coins.length;
}

function loadAllAssets() {
  applyModel(E.p1, 'anim_hero_adventurer', { h: 2.0 });
  applyModel(E.p2, 'anim_hero_adventurer', { h: 1.75, tint: 0xf472b6 });
  applyModel(E.tree, 'prop_treehouse_cozy', { h: 6.8 });
  var i;
  for (i = 0; i < E.isl.length; i++) applyModel(E.isl[i], 'plat_floating_island', { w: 3.4, top: true, keepTop: true, drop: 0.12 });
  for (i = 0; i < E.pads.length; i++) applyModel(E.pads[i], 'anim_plat_spring_bounce', { h: 0.95 });
  for (i = 0; i < E.coins.length; i++) applyModel(E.coins[i], 'plat_star_coin', { h: 0.95, tint: 0xfacc15 });
}

// ---------------------------------------------------------------- per-frame presentation
function animateActor(a, dt) { if (a.mixer) a.mixer.update(dt); }
function faceTo(a, dir, dt) {
  var target = dir * 1.15;
  a.ry += (target - a.ry) * Math.min(1, dt * 10);
  a.holder.rotation.y = a.ry;
}
var padClip = [];
function updateVisuals(dt, time) {
  var s = sim, p1 = s.p1, p2 = s.p2, r = s.rope, i;
  // P1
  E.p1.holder.position.set(p1.x, 0, 0.4); faceTo(E.p1, p1.face, dt);
  playClip(E.p1, p1.brace ? ['idle'] : (Math.abs(p1.vx) > 3 ? ['run', 'walk'] : (Math.abs(p1.vx) > 0.4 ? ['walk'] : ['idle'])));
  E.p1.holder.scale.y = p1.brace ? 0.93 : 1;
  // P2
  var bob = p2.ground ? 0 : 0;
  E.p2.holder.position.set(p2.x, p2.y + bob, 0.1); faceTo(E.p2, p2.face, dt);
  playClip(E.p2, p2.ground ? (Math.abs(p2.vx) > 0.8 ? ['walk'] : ['idle']) : ['jump', 'idle']);
  var tilt = Math.max(-0.5, Math.min(0.5, p2.vx * 0.05));
  E.p2.holder.rotation.z = p2.ground ? 0 : -tilt;
  // anchor ring
  E.anchor.visible = p1.brace; E.anchor.position.set(p1.x, 0.1, 0.4); E.anchor.scale.setScalar(1 + 0.12 * Math.sin(time * 9));
  // tree zone
  var carrying = p2.carry >= 0;
  E.zone.material.opacity = carrying ? 0.5 + 0.4 * Math.sin(time * 6) : 0.18;
  // critters + islands
  var savedSlot = 0;
  for (i = 0; i < s.cr.length; i++) {
    var c = s.cr[i], a = E.crit[i], ar = E.arrows[i];
    ar.visible = false;
    if (c.state === 0) {
      a.holder.position.set(c.hx, c.hy, 0.3); faceTo(a, p2.x > c.hx ? 1 : -1, dt);
      playClip(a, ['wave', 'idle']);
      ar.visible = true; ar.position.set(c.hx, c.hy + 2.7 + 0.3 * Math.sin(time * 4 + i), 0.3);
    } else if (c.state === 1) {
      a.holder.position.set(c.x, c.y - 0.5, 0.3); faceTo(a, p2.face, dt);
      playClip(a, ['jump', 'wave', 'idle']);
    } else {
      var hop = Math.max(0, Math.sin(time * 5 + i * 1.7)) * 0.25;
      a.holder.position.set(P.treeX + 3.6 + c.slot * 1.2, hop, 1.5); faceTo(a, -1, dt);
      playClip(a, ['wave', 'idle']);
    }
  }
  // pads
  for (i = 0; i < E.pads.length; i++) {
    var pd = s.pads[i];
    E.pads[i].holder.position.set(pd.x, 0, 0.9);
    playClip(E.pads[i], pd.t > 0 ? ['activate', 'idle'] : ['idle']);
    E.pads[i].fallback.scale.y = pd.t > 0.3 ? 0.6 : 1;
  }
  // coins
  for (i = 0; i < s.coins.length; i++) {
    var co = s.coins[i], ca = E.coins[i];
    ca.holder.visible = !co.got;
    ca.holder.position.set(co.x, co.y - 0.45 + 0.15 * Math.sin(time * 3 + i), 0.3);
    ca.holder.rotation.y = time * 2.2 + i;
    ca.holder.scale.setScalar(co.big ? 1.5 : 1);
  }
  // rope
  var ax = p1.x, ay = P.anchorY, az = 0.5, bx = p2.x, by = p2.y + P.anchorY2, bz = 0.5;
  var slack = Math.max(0, r.rest - r.len), sag = Math.min(5, Math.sqrt(slack * (r.rest + 1)) * 0.5);
  var stretch = Math.max(0, r.len - r.rest);
  var th = 0.22 / (1 + stretch * 0.12);
  var ratio = r.len / P.snapLen;
  var rc = new THREE.Color(0xfde68a);
  if (ratio > 0.6) rc.lerp(new THREE.Color(0xfb923c), Math.min(1, (ratio - 0.6) / 0.25));
  if (r.warn) rc.set((Math.floor(time * 8) % 2 === 0) ? 0xef4444 : 0xffffff);
  var px = ax, py = ay, pz = az;
  for (i = 1; i <= ROPE_N; i++) {
    var t = i / ROPE_N;
    var qx = ax + (bx - ax) * t, qy = ay + (by - ay) * t - 4 * t * (1 - t) * sag, qz = az + (bz - az) * t;
    var m = E.rope[i - 1];
    var dx = qx - px, dy = qy - py;
    var sl = Math.sqrt(dx * dx + dy * dy) + 0.02;
    m.position.set((qx + px) / 2, (qy + py) / 2, (qz + pz) / 2);
    m.rotation.set(0, 0, Math.atan2(dy, dx));
    m.scale.set(sl, th, th);
    m.material.color.copy(rc);
    px = qx; py = qy; pz = qz;
  }
  for (i = 0; i < actors.length; i++) animateActor(actors[i], dt);
}

function handleEvents() {
  var evs = sim.events;
  for (var i = 0; i < evs.length; i++) {
    var e = evs[i];
    if (e.t === 'coin') { burst(e.x, e.y, e.big ? 0xfacc15 : 0xfde047, e.big ? 1.2 : 0.6); sfx('coin'); }
    else if (e.t === 'grab') { burst(e.x, e.y + 1, 0xf472b6, 1.0); sfx('grab'); voice('guide_fetch'); }
    else if (e.t === 'deliver') { burst(e.x, e.y + 1, 0x4ade80, 1.6); burst(e.x + 2, e.y + 2, 0xfacc15, 1.0); sfx('deliver'); if (e.combo >= 2) voice('guide_celebrate'); }
    else if (e.t === 'dive') { burst(e.x, e.y + 1, 0x7dd3fc, 0.5); sfx('dive'); }
    else if (e.t === 'pad') { burst(e.x, 0.6, 0xef4444, 0.8); sfx('pad'); }
    else if (e.t === 'warn') { sfx('warn'); }
    else if (e.t === 'snap') { burst(e.x, e.y + 1, 0xef4444, 1.4); sfx('snap'); }
    else if (e.t === 'clear') { burst(P.treeX, 4, 0xfacc15, 2.0); burst(P.treeX + 3, 3, 0x4ade80, 1.6); sfx('win'); voice('guide_celebrate'); }
    else if (e.t === 'round') { assignRoundVisuals(); voice('guide_party_start'); }
    else if (e.t === 'start') { assignRoundVisuals(); }
    else if (e.t === 'win') { endAt = clock; burst(P.treeX, 5, 0xfacc15, 2.4); sfx('win'); voice('guide_party_win'); }
    else if (e.t === 'lose') { endAt = clock; sfx('snap'); voice('race_win_ai'); }
  }
  evs.length = 0;
}

// ---------------------------------------------------------------- HUD
const el = function (id) { return document.getElementById(id); };
var hudCache = {};
function setHud(id, html) { if (hudCache[id] !== html) { hudCache[id] = html; var n = el(id); if (n) n.innerHTML = html; } }
function hintLine() {
  var s = sim;
  if (s.rope.warn) return 'TETHER STRETCHED! P1 hold Space to brace or walk closer';
  if (s.hint === 'haul') return 'Critter is home! P1 walk to the treehouse to finish the haul';
  if (s.p2.carry >= 0) return 'Got one! P1 press W to reel in and walk home, P2 steer to the treehouse';
  if (s.t < 10) return 'P1 walk above a critter and set depth with W/S. P2 press Enter to dive, Enter again to grab';
  return 'Rescue the stranded critters before time runs out - stay inside the tether limit';
}
function updateHud() {
  var s = sim;
  var tpct = Math.min(100, Math.round(100 * s.rope.len / P.snapLen));
  var role = (aiRole1() && aiRole2()) ? 'AI: P1 + P2' : (aiRole2() ? 'AI buddy: P2' : (aiRole1() ? 'AI buddy: P1' : 'AI: off'));
  setHud('hud-tl', '<div class="t">BUNGEE RESCUE</div><div class="s">Round ' + (s.round + 1) + '/' + P.rounds.length + ' Lives ' + s.lives + '</div>');
  setHud('score-box', '<div>SCORE ' + s.score + '</div>' + (s.combo > 1 ? '<div class="cb">x' + s.combo + ' combo</div>' : ''));
  setHud('sub-box', '<div>Time ' + Math.ceil(s.time) + 's &nbsp; Rescued ' + s.saved + '/' + s.cr.length + '</div><div class="bar"><i style="width:' + tpct + '%;background:' + (s.rope.warn ? '#ef4444' : (tpct > 70 ? '#fb923c' : '#4ade80')) + '"></i></div><div class="s">Tether ' + tpct + '% &nbsp; ' + role + '</div>');
  setHud('hint-box', '<div class="s">P1 WASD move, W/S depth, Space brace | P2 Arrows steer, Enter dive/grab | Tab AI | R reset</div><div class="h">' + hintLine() + '</div>');
  var bn = el('banner');
  if (bn) {
    var txt = '';
    if (s.phase === 'clear') txt = 'ROUND ' + (s.round + 1) + ' CLEAR!<br><small>Score ' + s.score + '</small>';
    else if (s.phase === 'won') txt = 'CANYON CHAMPIONS!<br><small>Final score ' + s.score + ' - press R or Space to play again</small>';
    else if (s.phase === 'lost') txt = 'RESCUE FAILED<br><small>Score ' + s.score + ' - press R or Space to retry</small>';
    else if (s.t < 2.2) txt = 'ROUND ' + (s.round + 1) + '<br><small>' + s.cr.length + ' critters need you!</small>';
    if (hudCache.banner !== txt) { hudCache.banner = txt; bn.innerHTML = txt; bn.style.display = txt ? 'block' : 'none'; }
  }
}

// ---------------------------------------------------------------- main
function resetGame() {
  sim.reset();
  assignRoundVisuals();
  for (var i = 0; i < E.crit.length; i++) E.crit[i].ry = 0;
  voice('guide_party_start');
}

sim = createSim(P);
buildEntities();
assignRoundVisuals();
updateVisuals(0.016, 0);
voice('guide_coop_join');

var lastTs = 0, acc = 0, STEP = 1 / 120, tAuto = 0;
function frame(ts) {
  requestAnimationFrame(frame);
  try {
    var dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;
    clock += dt;
    if (aiAuto && clock > P.aiDecideAt) { aiAuto = false; if (seen1 && seen2) aiOn = false; }
    var inp = gatherInputs();
    acc += dt;
    var n = 0;
    while (acc >= STEP && n < 8) { sim.step(STEP, inp.a, inp.b); inp.b.act = false; acc -= STEP; n++; }
    if (n === 8) acc = 0;
    handleEvents();
    // camera follows the pair
    var mx = (sim.p1.x + sim.p2.x) / 2, my = (0.5 + sim.p2.y) / 2 - 1.5;
    var tx = Math.max(-12, Math.min(12, mx)), ty = Math.max(-8, Math.min(2.5, my));
    camX += (tx - camX) * Math.min(1, dt * 3); camY += (ty - camY) * Math.min(1, dt * 3);
    camera.position.set(camX, camY + 1, 31);
    camera.lookAt(camX, camY, 0);
    sun.target.position.set(camX, camY, 0);
    updateVisuals(dt, clock);
    updateVfx(dt);
    updateHud();
    renderer.render(scene, camera);
  } catch (e) { errCount++; lastErr = String(e && e.message); window.__bungee_err = { n: errCount, last: lastErr }; }
}
requestAnimationFrame(frame);
loadAllAssets();

// ==SIM-BEGIN==
function createSim(P) {
  var S = { events: [], phase: 'play', t: 0, score: 0, lives: P.lives, round: 0, aiCd: 0, snaps: 0 };
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function sgn(v) { return v > 0 ? 1 : (v < 0 ? -1 : 0); }
  function ev(t, o) { var e = o || {}; e.t = t; S.events.push(e); }
  function ropeGeom() {
    var p1 = S.p1, p2 = S.p2, r = S.rope;
    var dx = p1.x - p2.x, dy = P.anchorY - (p2.y + P.anchorY2);
    var len = Math.sqrt(dx * dx + dy * dy);
    r.len = len; r.nx = len > 0.0001 ? dx / len : 0; r.ny = len > 0.0001 ? dy / len : 1;
  }
  function loadRound(i) {
    var R = P.rounds[i], n, k;
    S.round = i; S.time = R.time; S.clearT = 0; S.saved = 0; S.inv = 0; S.combo = 0; S.comboT = 0; S.phase = 'play';
    S.cr = []; S.coins = []; S.pads = [];
    for (n = 0; n < R.critters.length; n++) {
      var c = R.critters[n];
      S.cr.push({ id: n, x: c[0], y: c[1], hx: c[0], hy: c[1], kind: c[2], state: 0, slot: -1 });
      S.coins.push({ x: c[0] - 1.4, y: c[1] + 3.0, v: P.pointsCoin, got: false, big: false });
      S.coins.push({ x: c[0] + 2.6, y: c[1] + 1.4, v: P.pointsCoin, got: false, big: false });
    }
    for (k = 0; k < 4 + i; k++) S.coins.push({ x: -9 + k * 7, y: 1.4, v: P.pointsCoin, got: false, big: false });
    for (k = 0; k < P.pads.length; k++) {
      S.pads.push({ x: P.pads[k], t: 0 });
      S.coins.push({ x: P.pads[k], y: 6.6, v: P.pointsBigCoin, got: false, big: true });
    }
    S.p1 = { x: P.treeX + 3.5, vx: 0, face: 1, brace: false };
    S.p2 = { x: P.treeX + 5.0, y: 0, vx: 0, vy: 0, ground: true, carry: -1, drop: 0, cd: 0, face: 1 };
    S.rope = { rest: P.restStart, len: 0, nx: 0, ny: 1, warn: false, tension: 0 };
    S.hint = '';
    ropeGeom();
  }
  S.reset = function () {
    S.score = 0; S.lives = P.lives; S.t = 0; S.snaps = 0; S.events.length = 0;
    loadRound(0); ev('start');
  };
  S.nextTarget = function () {
    var best = null, bd = 1e9, n;
    for (n = 0; n < S.cr.length; n++) {
      var c = S.cr[n];
      if (c.state !== 0) continue;
      var d = Math.abs(c.x - S.p1.x);
      if (d < bd) { bd = d; best = c; }
    }
    return best;
  };
  function snap() {
    var p1 = S.p1, p2 = S.p2;
    S.lives -= 1; S.inv = P.invTime; S.combo = 0; S.snaps += 1;
    if (p2.carry >= 0) {
      var c = S.cr[p2.carry]; c.state = 0; c.x = c.hx; c.y = c.hy; p2.carry = -1;
    }
    ev('snap', { x: p2.x, y: p2.y });
    p2.x = p1.x + 1.2; p2.y = 0; p2.vx = 0; p2.vy = 0; p2.ground = true; p2.drop = 0;
    S.rope.rest = clamp(S.rope.rest, P.restMin, P.restMax);
    ropeGeom();
    if (S.lives <= 0) { S.lives = 0; S.phase = 'lost'; ev('lose', { why: 'lives' }); }
  }
  S.step = function (dt, a, b) {
    var p1 = S.p1, p2 = S.p2, rope = S.rope, n, i;
    if (S.phase === 'clear') {
      S.clearT -= dt;
      if (S.clearT <= 0) {
        if (S.round + 1 >= P.rounds.length) { S.phase = 'won'; ev('win'); }
        else { loadRound(S.round + 1); ev('round', { round: S.round }); }
      }
      return;
    }
    if (S.phase !== 'play') return;
    S.t += dt; S.time -= dt; S.aiCd = Math.max(0, S.aiCd - dt);
    if (S.time <= 0) { S.time = 0; S.phase = 'lost'; ev('lose', { why: 'time' }); return; }
    S.inv = Math.max(0, S.inv - dt); S.comboT = Math.max(0, S.comboT - dt);
    if (S.comboT <= 0) S.combo = 0;
    for (i = 0; i < S.pads.length; i++) S.pads[i].t = Math.max(0, S.pads[i].t - dt);
    p2.cd = Math.max(0, p2.cd - dt); p2.drop = Math.max(0, p2.drop - dt);
    // ---- rope forces ----
    p1.brace = !!a.brace;
    rope.rest = clamp(rope.rest + a.reel * P.reelSpeed * dt, P.restMin, P.restMax);
    ropeGeom();
    var len = rope.len, F = 0;
    var wasWarn = rope.warn;
    rope.warn = len > P.warnLen;
    if (rope.warn && !wasWarn) ev('warn');
    if (len > rope.rest) {
      var kk = P.k * (p1.brace ? P.braceK : 1) * (rope.warn ? P.warnK : 1);
      var cc = P.damp * (p1.brace ? P.braceDamp : 1);
      var rv = (p1.vx - p2.vx) * rope.nx + (0 - p2.vy) * rope.ny;
      F = Math.max(0, kk * (len - rope.rest) + cc * rv);
    }
    rope.tension = F;
    // ---- P1 on the ledge ----
    if (p1.brace) { p1.vx = 0; }
    else {
      var tgt = a.mx * P.p1Speed;
      if (a.mx !== 0) { p1.vx += clamp(tgt - p1.vx, -P.p1Accel * dt, P.p1Accel * dt); }
      else { p1.vx -= clamp(p1.vx, -P.p1Friction * dt, P.p1Friction * dt); }
      p1.vx += (-F * rope.nx / P.p1Mass) * dt;
      p1.vx = clamp(p1.vx, -P.p1Speed * 1.6, P.p1Speed * 1.6);
    }
    p1.x += p1.vx * dt;
    if (p1.x < -P.p1Lim) { p1.x = -P.p1Lim; p1.vx = 0; }
    if (p1.x > P.p1Lim) { p1.x = P.p1Lim; p1.vx = 0; }
    if (a.mx !== 0) p1.face = sgn(a.mx); else if (Math.abs(p1.vx) > 0.5) p1.face = sgn(p1.vx);
    // ---- P2 actions ----
    if (b.mx !== 0) p2.face = sgn(b.mx);
    if (b.act) {
      var grabbed = false;
      if (p2.carry < 0) {
        for (n = 0; n < S.cr.length; n++) {
          var cg = S.cr[n];
          if (cg.state !== 0) continue;
          var gd = Math.sqrt((p2.x - cg.x) * (p2.x - cg.x) + (p2.y + 0.9 - cg.y - 0.7) * (p2.y + 0.9 - cg.y - 0.7));
          if (gd < P.grabR) { cg.state = 1; p2.carry = n; grabbed = true; ev('grab', { x: cg.x, y: cg.y, kind: cg.kind }); break; }
        }
      }
      if (!grabbed && p2.cd <= 0) {
        p2.cd = P.diveCd;
        if (p2.ground) { p2.ground = false; p2.drop = P.dropTime; p2.vy = -P.diveVel * 0.6; ev('dive', { x: p2.x, y: p2.y }); }
        else { p2.vy = Math.min(p2.vy, -P.diveVel); p2.vx += p2.face * P.diveVx; ev('dive', { x: p2.x, y: p2.y }); }
      }
    }
    // ---- P2 physics ----
    var ax = rope.tension > 0 ? F * rope.nx / P.p2Mass : 0;
    var ay = rope.tension > 0 ? F * rope.ny / P.p2Mass : 0;
    ay -= P.gravity;
    if (p2.ground) {
      var tv = b.mx * P.p2Ground;
      p2.vx += clamp(tv - p2.vx, -60 * dt, 60 * dt);
      if (b.mx === 0) p2.vx *= (1 - 6 * dt);
    } else {
      ax += b.mx * P.p2Air;
      if (b.my > 0) ay += P.p2Up * b.my; else if (b.my < 0) ay += P.p2Down * b.my;
      p2.vx *= (1 - (P.airDrag + (p1.brace ? P.braceDrag : 0)) * dt);
    }
    p2.vx += ax * dt; p2.vy += ay * dt;
    var sp = Math.sqrt(p2.vx * p2.vx + p2.vy * p2.vy);
    if (sp > P.p2MaxSpeed) { p2.vx *= P.p2MaxSpeed / sp; p2.vy *= P.p2MaxSpeed / sp; }
    var py = p2.y;
    p2.x += p2.vx * dt; p2.y += p2.vy * dt;
    p2.x = clamp(p2.x, -P.shelfHalf, P.shelfHalf);
    p2.ground = false;
    if (p2.drop <= 0 && p2.vy <= 0) {
      if (py >= -0.02 && p2.y <= 0 && Math.abs(p2.x) <= P.shelfHalf) { p2.y = 0; p2.vy = 0; p2.ground = true; }
      else {
        for (n = 0; n < S.cr.length; n++) {
          var il = S.cr[n];
          if (py >= il.hy - 0.03 && p2.y <= il.hy && Math.abs(p2.x - il.hx) < P.islandHalf) { p2.y = il.hy; p2.vy = 0; p2.ground = true; break; }
        }
      }
    }
    if (p2.y < P.floorY) { p2.y = P.floorY; p2.vy = p2.vy < -3 ? -p2.vy * 0.3 : 0; }
    if (p2.ground && p2.y > -0.01 && p2.y < 0.01) {
      for (i = 0; i < S.pads.length; i++) {
        var pd = S.pads[i];
        if (pd.t <= 0 && Math.abs(p2.x - pd.x) < 1.1) { pd.t = 0.6; p2.vy = P.padVel; p2.ground = false; ev('pad', { x: pd.x, y: 0 }); }
      }
    }
    // ---- carried critter + delivery ----
    S.hint = '';
    if (p2.carry >= 0) {
      var cc2 = S.cr[p2.carry]; cc2.x = p2.x; cc2.y = p2.y + 2.0;
      if (p2.y >= -0.3 && Math.abs(p2.x - P.treeX) < P.deliverR) {
        if (Math.abs(p1.x - P.treeX) <= P.haulR) {
          cc2.state = 2; cc2.slot = S.saved; S.saved += 1; p2.carry = -1;
          S.combo += 1; S.comboT = P.comboWindow;
          var pts = P.pointsCritter + (S.combo - 1) * P.comboBonus;
          S.score += pts;
          ev('deliver', { x: P.treeX, y: 1.5, pts: pts, combo: S.combo });
          if (S.saved >= S.cr.length) {
            var bonus = Math.floor(S.time) * P.timeBonus;
            S.score += bonus; S.phase = 'clear'; S.clearT = P.clearPause; ev('clear', { bonus: bonus, round: S.round });
          }
        } else S.hint = 'haul';
      }
    }
    // ---- coins ----
    for (i = 0; i < S.coins.length; i++) {
      var co = S.coins[i];
      if (co.got) continue;
      var d2 = (p2.x - co.x) * (p2.x - co.x) + (p2.y + 0.9 - co.y) * (p2.y + 0.9 - co.y);
      var d1 = (p1.x - co.x) * (p1.x - co.x) + (1.0 - co.y) * (1.0 - co.y);
      if (d2 < P.coinR * P.coinR || d1 < P.coinR * P.coinR) { co.got = true; S.score += co.v; ev('coin', { x: co.x, y: co.y, big: co.big }); }
    }
    // ---- snap ----
    ropeGeom();
    if (rope.len > P.snapLen && S.inv <= 0) snap();
  };
  // ---- AI ----
  S.ai1 = function () {
    var o = { mx: 0, reel: 0, brace: false }, p1 = S.p1, p2 = S.p2, rope = S.rope;
    if (S.phase !== 'play') return o;
    var gx, want;
    if (p2.carry >= 0) {
      gx = P.treeX + 3.0; want = P.restMin + 1.0;
      var dh = gx - p1.x;
      o.mx = Math.abs(dh) > 0.5 ? sgn(dh) : 0;
      o.reel = rope.rest > want ? -1 : 0;
      if (o.mx === 0 && Math.abs(p2.x - P.treeX) > P.deliverR) o.brace = false;
      return o;
    }
    var c = S.nextTarget();
    if (!c) return o;
    var dx = c.x - p1.x;
    o.mx = Math.abs(dx) > 0.6 ? sgn(dx) : 0;
    want = clamp(-c.hy + 1.6, P.restMin, P.restMax);
    if (rope.rest < want - 0.25) o.reel = 1; else if (rope.rest > want + 0.25) o.reel = -1;
    o.brace = Math.abs(dx) <= 0.6 && p2.y < -1.0;
    return o;
  };
  S.ai2 = function () {
    var o = { mx: 0, my: 0, act: false }, p1 = S.p1, p2 = S.p2;
    if (S.phase !== 'play') return o;
    var dx;
    if (p2.carry >= 0) {
      dx = P.treeX - p2.x;
      o.mx = Math.abs(dx) > 0.8 ? sgn(dx) : 0;
      o.my = p2.y < 1.5 ? 1 : 0;
      return o;
    }
    var c = S.nextTarget();
    if (!c) return o;
    var gd = Math.sqrt((p2.x - c.x) * (p2.x - c.x) + (p2.y + 0.9 - c.y - 0.7) * (p2.y + 0.9 - c.y - 0.7));
    if (gd < P.grabR * 0.9 && S.aiCd <= 0) { o.act = true; S.aiCd = 0.4; return o; }
    if (Math.abs(c.x - p1.x) > 1.8) {
      dx = p1.x - p2.x; o.mx = Math.abs(dx) > 1.0 ? sgn(dx) : 0;
      return o;
    }
    dx = c.x - p2.x;
    o.mx = Math.abs(dx) > 0.4 ? sgn(dx) : 0;
    if (p2.y > -0.2 && p2.ground) {
      if (Math.abs(dx) < 1.2 && S.aiCd <= 0) { o.act = true; S.aiCd = 0.6; }
      return o;
    }
    var ty = c.y + 0.0;
    if (p2.y < ty - 0.6) o.my = 1; else if (p2.y > ty + 0.8) o.my = -1;
    return o;
  };
  S.reset();
  return S;
}
// ==SIM-END==
