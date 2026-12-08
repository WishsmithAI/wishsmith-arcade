// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
// MIT License - Wishsmith
// Canyon Bungee Rescue (bungee_rescue_crew) - dual-target co-op kit.
// P1 (anim_hero_adventurer) braces and walks the canyon ledge; P2 dives on a stretchy Hooke-spring tether
// to snag stranded red pandas, rain frogs and penguins from floating islands. Both haul them to the treehouse.
// Same fixed-step (1/120 s) spring-tether rules and params in the web and Godot builds.
// Exports: buildPassport(recipe), buildWeb(recipe), buildGodot(recipe). Zero imports.

const DEFAULT_PARAMS = {"gravity":18,"lives":3,"p1Speed":6.5,"p1Accel":38,"p1Friction":12,"p1Mass":3,"p1Lim":25,"p2Mass":1,"p2Air":24,"p2Up":15,"p2Down":22,"p2Ground":6.5,"p2MaxSpeed":24,"airDrag":0.25,"braceDrag":1.1,"diveVel":10,"diveVx":5,"diveCd":0.7,"dropTime":0.4,"k":11,"damp":3.4,"braceK":1.8,"braceDamp":2,"warnK":2,"restMin":2.5,"restMax":14,"restStart":6,"reelSpeed":5,"warnLen":15.5,"snapLen":17.5,"invTime":2,"anchorY":1,"anchorY2":0.9,"shelfHalf":31,"floorY":-19,"islandHalf":1.8,"treeX":-21,"deliverR":3.6,"haulR":9,"grabR":1.9,"coinR":1.15,"padVel":17,"pads":[-1.5,7.5,16],"pointsCritter":100,"pointsCoin":10,"pointsBigCoin":30,"timeBonus":2,"comboBonus":25,"comboWindow":14,"clearPause":3,"rounds":[{"time":80,"critters":[[-12,-5,0],[-4,-6.5,1],[5,-5.5,2]]},{"time":95,"critters":[[-14,-7,1],[-6,-9,2],[4,-8,0],[13,-6.5,1]]},{"time":110,"critters":[[-16,-8,2],[-8,-11,0],[1,-9.5,1],[10,-12,2],[19,-9,0]]}],"humanIdle":4,"aiDecideAt":3.5};

const WEB_HTML = String.raw`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>__TITLE__</title>
<link rel="icon" href="data:,">
<style>
html, body { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; background: #0b1220; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; }
#stage { position: absolute; left: 50%; top: 50%; width: 1280px; height: 720px; margin: -360px 0 0 -640px; transform-origin: 50% 50%; }
#game-canvas { display: block; width: 1280px; height: 720px; background: #38bdf8; }
.hud { position: absolute; box-sizing: border-box; overflow: hidden; color: #f8fafc; background: rgba(28, 25, 23, 0.72); border: 2px solid rgba(244, 114, 182, 0.75); border-radius: 12px; padding: 5px 10px; line-height: 1.3; pointer-events: none; }
#hud-tl { left: 8px; top: 8px; width: 164px; height: 60px; }
#hud-tl .t { font-size: 14px; font-weight: 800; color: #fde68a; letter-spacing: 0.5px; }
#hud-tl .s { font-size: 12px; color: #fbcfe8; }
#score-box { right: 8px; top: 8px; width: 180px; height: 60px; text-align: right; font-size: 21px; font-weight: 800; color: #fde047; border-color: rgba(250, 204, 21, 0.85); }
#score-box .cb { font-size: 13px; color: #f9a8d4; }
#sub-box { left: 8px; top: 76px; width: 268px; height: 66px; font-size: 13px; font-weight: 700; color: #e0f2fe; }
#sub-box .s { font-size: 12px; font-weight: 600; color: #fbcfe8; }
#sub-box .bar { height: 9px; margin: 3px 0; background: rgba(255, 255, 255, 0.18); border-radius: 5px; overflow: hidden; }
#sub-box .bar i { display: block; height: 100%; border-radius: 5px; }
#hint-box { left: 180px; right: 196px; top: 8px; height: 60px; text-align: center; font-size: 12px; color: #e7e5e4; }
#hint-box .h { font-size: 14px; font-weight: 700; color: #fde68a; margin-top: 3px; }
#banner { position: absolute; left: 240px; right: 240px; top: 250px; display: none; text-align: center; font-size: 56px; font-weight: 900; color: #fde047; text-shadow: 0 4px 0 #9a3412, 0 0 24px rgba(244, 114, 182, 0.8); pointer-events: none; }
#banner small { font-size: 22px; font-weight: 700; color: #ffffff; text-shadow: 0 2px 0 #44403c; }
</style>
<script>
(function () {
  var fit = function () {
    var s = Math.min(1, window.innerWidth / 1280, window.innerHeight / 720);
    var st = document.getElementById('stage');
    if (st) st.style.transform = s < 1 ? 'scale(' + s + ')' : 'none';
  };
  window.addEventListener('resize', fit);
  window.addEventListener('DOMContentLoaded', fit);
})();
</script>
</head>
<body>
<div id="stage">
<canvas id="game-canvas" width="1280" height="720"></canvas>
<div id="hud-tl" class="hud" data-hud="true"></div>
<div id="score-box" class="hud" data-hud="true"></div>
<div id="sub-box" class="hud" data-hud="true"></div>
<div id="hint-box" class="hud" data-hud="true"></div>
<div id="banner"></div>
</div>
<script type="module" src="./game.js"></script>
</body>
</html>
`;

const WEB_JS = String.raw`// MIT License - Wishsmith
// Canyon Bungee Rescue - web target. P1 braces on the canyon ledge, P2 dives on the spring tether.
import * as THREE from './toybox_juice/vendor/three.module.js';
import { GLTFLoader } from './toybox_juice/vendor/GLTFLoader.js';
import * as SkeletonUtils from './toybox_juice/vendor/SkeletonUtils.js';

const P = __PARAMS__;
const GAME_ID = '__ID__';
const GENRE = '__GENRE__';
const THEME = __THEME__;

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
`;

const GD_MAIN = String.raw`# MIT License - Wishsmith
# Canyon Bungee Rescue - Godot target. P1 braces on the canyon ledge, P2 dives on the spring tether.
# Same fixed-step rules and numbers as the web build (params are shared through the recipe).
extends Node3D

const PARAMS_JSON: String = '__PARAMS_JSON__'
const GAME_ID: String = '__ID__'
const STEP: float = 1.0 / 120.0
const ROPE_N: int = 22

class Act extends RefCounted:
	var root: Node3D = null
	var fallback: Node3D = null
	var model: Node3D = null
	var ap: AnimationPlayer = null
	var cur: String = ""
	var ry: float = 0.0
	var kind: int = -1
	var keep_top: bool = false

var P: Dictionary = {}
# ---- sim state ----
var phase: String = "play"
var round_i: int = 0
var time_left: float = 0.0
var score: int = 0
var lives: int = 3
var combo: int = 0
var combo_t: float = 0.0
var inv: float = 0.0
var clear_t: float = 0.0
var saved: int = 0
var sim_t: float = 0.0
var ai_cd: float = 0.0
var hint_code: String = ""
var p1x: float = 0.0
var p1vx: float = 0.0
var p1face: float = 1.0
var p1brace: bool = false
var p2x: float = 0.0
var p2y: float = 0.0
var p2vx: float = 0.0
var p2vy: float = 0.0
var p2ground: bool = true
var p2carry: int = -1
var p2drop: float = 0.0
var p2cd: float = 0.0
var p2face: float = 1.0
var rope_rest: float = 6.0
var rope_len: float = 0.0
var rope_nx: float = 0.0
var rope_ny: float = 1.0
var rope_tension: float = 0.0
var rope_warn: bool = false
var cr: Array = []
var coins: Array = []
var pads: Array = []
var events: Array = []
# ---- input / ai ----
var clock: float = 0.0
var end_at: float = 0.0
var ai_on: bool = true
var ai_auto: bool = true
var seen1: bool = false
var seen2: bool = false
var last1: float = -99.0
var last2: float = -99.0
var prev_enter: bool = false
var prev_tab: bool = false
var prev_r: bool = false
var prev_restart: bool = false
var prev_pad_a2: bool = false
var act_q: bool = false
# ---- nodes ----
var built: bool = false
var env_node: WorldEnvironment = null
var cam: Camera3D = null
var cam_x: float = -14.0
var cam_y: float = -2.0
var p1_body: CharacterBody3D = null
var p2_body: CharacterBody3D = null
var a_p1: Act = null
var a_p2: Act = null
var a_tree: Act = null
var a_crit: Array = []
var a_isl: Array = []
var a_pads: Array = []
var a_coins: Array = []
var arrows: Array = []
var rope_segs: Array = []
var rope_mats: Array = []
var zone_mat: StandardMaterial3D = null
var anchor_node: MeshInstance3D = null
var hud_label: Label = null
var banner_label: Label = null
var sfx: Node = null
var voice_player: AudioStreamPlayer = null
var voice_cache: Dictionary = {}
var sfx_idle: float = 0.0
var headless: bool = false
var star_tex: GradientTexture2D = null
var fx: Array = []
var gltf_refs: Array = []
var templates: Dictionary = {}
var tried: Dictionary = {}

func pf(k: String) -> float:
	return float(P.get(k, 0.0))

func _ready() -> void:
	var parsed: Variant = JSON.parse_string(PARAMS_JSON)
	if typeof(parsed) == TYPE_DICTIONARY:
		P = parsed
	_build_env()
	_build_world()
	_build_entities()
	_build_hud()
	_init_audio()
	built = true
	reset_game()
	_voice("guide_coop_join")

# ====================================================================== helpers
func _make_body(kind: String, shape: Shape3D, pos: Vector3) -> CollisionObject3D:
	var body: CollisionObject3D = null
	if kind == "static":
		body = StaticBody3D.new()
	elif kind == "character":
		body = CharacterBody3D.new()
	else:
		body = Area3D.new()
	var cs := CollisionShape3D.new()
	cs.shape = shape
	body.add_child(cs)
	body.position = pos
	add_child(body)
	return body

func _mat(color: Color, rough: float = 0.85) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = color
	m.roughness = rough
	return m

func _mesh_inst(mesh: Mesh, color: Color, pos: Vector3) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = _mat(color)
	mi.position = pos
	return mi

func _box(w: float, h: float, d: float, color: Color, pos: Vector3) -> MeshInstance3D:
	var bm := BoxMesh.new()
	bm.size = Vector3(w, h, d)
	var mi: MeshInstance3D = _mesh_inst(bm, color, pos)
	add_child(mi)
	return mi

func _rounds() -> Array:
	return P.get("rounds", [])

# ====================================================================== environment
func _build_env() -> void:
	var sky_col: Color = Color.html(String(P.get("theme_sky", "#38bdf8")))
	var env := Environment.new()
	var sky := Sky.new()
	var psm := ProceduralSkyMaterial.new()
	psm.sky_top_color = sky_col.darkened(0.15)
	psm.sky_horizon_color = sky_col.lerp(Color(1, 1, 1), 0.45)
	psm.ground_bottom_color = Color(0.35, 0.3, 0.27)
	psm.ground_horizon_color = sky_col.lerp(Color(1, 1, 1), 0.45)
	sky.sky_material = psm
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.72, 0.8, 0.95)
	env.ambient_light_energy = 0.4
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 1.12
	env.glow_enabled = true
	env.glow_intensity = 0.35
	env.glow_bloom = 0.0
	env.fog_enabled = true
	env.fog_light_color = sky_col.lerp(Color(1, 1, 1), 0.35)
	env.fog_density = 0.0012
	env.fog_sky_affect = 0.0
	env_node = WorldEnvironment.new()
	env_node.environment = env
	add_child(env_node)
	var key := DirectionalLight3D.new()
	key.light_color = Color(1.0, 0.94, 0.81)
	key.light_energy = 1.1
	key.shadow_enabled = true
	key.rotation_degrees = Vector3(-52.0, -28.0, 0.0)
	add_child(key)
	var rim := DirectionalLight3D.new()
	rim.light_color = Color(1.0, 0.7, 0.48)
	rim.light_energy = 0.7
	rim.rotation_degrees = Vector3(-18.0, 150.0, 0.0)
	add_child(rim)
	cam = Camera3D.new()
	cam.fov = 42.0
	cam.position = Vector3(cam_x, cam_y + 1.0, 31.0)
	add_child(cam)
	cam.look_at(Vector3(cam_x, cam_y, 0.0), Vector3.UP)
	cam.current = true

func _build_world() -> void:
	var strata: Array = [Color("8b7867"), Color("9a8570"), Color("a8917a"), Color("7d6b5c"), Color("b59d84"), Color("6f5f52")]
	for i in range(8):
		var sc0: Color = strata[i % 6]
		_box(190.0, 5.2, 4.0, sc0, Vector3(0.0, -34.0 + float(i) * 5.2, -26.0))
	for si in range(2):
		var s: float = -1.0 if si == 0 else 1.0
		for j in range(7):
			var h: float = 20.0 + float((j * 37) % 23)
			var w: float = 5.0 + float((j * 11) % 5)
			var sc1: Color = strata[j % 6]
			_box(w, h, 6.0, sc1, Vector3(s * (44.0 + float(j) * 7.0), -22.0 + h / 2.0 - 2.0, -13.0 - float(j % 3) * 2.0))
		_box(12.0, 44.0, 9.0, Color("78716c"), Vector3(s * 37.5, -22.0, -1.5))
		_box(12.5, 1.2, 9.4, Color("a8a29e"), Vector3(s * 37.5, 0.5, -1.5))
	for q in range(6):
		var ph: float = 12.0 + float((q * 7) % 13)
		var sc2: Color = strata[(q + 2) % 6]
		_box(3.5, ph, 3.0, sc2, Vector3(-34.0 + float(q) * 14.0, -26.0 + ph / 2.0, -14.0))
	var river := MeshInstance3D.new()
	var pm := PlaneMesh.new()
	pm.size = Vector2(200.0, 50.0)
	river.mesh = pm
	var rm: StandardMaterial3D = _mat(Color(0.22, 0.74, 0.97, 0.85), 0.25)
	rm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	river.material_override = rm
	river.position = Vector3(0.0, -22.0, -8.0)
	add_child(river)
	# the ledge P1 stands on: top surface at y = 0
	var half: float = pf("shelfHalf") + 3.0
	var fshape := BoxShape3D.new()
	fshape.size = Vector3(half * 2.0, 1.6, 6.0)
	var floor_body: CollisionObject3D = _make_body("static", fshape, Vector3(0.0, -0.8, 0.0))
	var fm := BoxMesh.new()
	fm.size = Vector3(half * 2.0, 1.6, 6.0)
	floor_body.add_child(_mesh_inst(fm, Color.html(String(P.get("theme_ground", "#78716c"))), Vector3.ZERO))
	_box(half * 2.0, 0.2, 6.1, Color("a8a29e"), Vector3(0.0, -0.1, 0.0))
	var fx_i: float = -30.0
	while fx_i <= 30.0:
		_box(0.22, 1.1, 0.22, Color("92400e"), Vector3(fx_i, 0.55, 2.7))
		fx_i += 6.0
	_box(half * 2.0 - 6.0, 0.12, 0.12, Color("b45309"), Vector3(0.0, 1.05, 2.7))

# ====================================================================== GLB handling
func _load_template(id: String) -> Node3D:
	if templates.has(id):
		return templates[id] as Node3D
	if tried.has(id):
		return null
	tried[id] = true
	var path: String = "res://assets/" + id + ".glb"
	if not FileAccess.file_exists(path):
		return null
	var doc := GLTFDocument.new()
	var state := GLTFState.new()
	gltf_refs.append(doc)
	gltf_refs.append(state)
	var err: int = doc.append_from_file(ProjectSettings.globalize_path(path), state)
	if err != OK:
		return null
	var n: Node = doc.generate_scene(state)
	if n is Node3D:
		_strip_bodies(n)
		if _count_meshes(n) == 0:
			# static props arrive as bare physics bodies: rebuild the visual from the parsed GLTF meshes
			for gm in state.get_meshes():
				var gmesh: GLTFMesh = gm as GLTFMesh
				if gmesh != null and gmesh.mesh != null:
					var vis := MeshInstance3D.new()
					vis.mesh = gmesh.mesh.get_mesh()
					n.add_child(vis)
		templates[id] = n
		return n as Node3D
	if n != null:
		n.free()
	return null

# Pantry GLBs ship physics bodies (the meshes live under them); the game owns collision, so switch them off.
func _strip_bodies(n: Node) -> void:
	if n is CollisionObject3D:
		(n as CollisionObject3D).collision_layer = 0
		(n as CollisionObject3D).collision_mask = 0
	for ch in n.get_children():
		_strip_bodies(ch)

func _count_meshes(n: Node) -> int:
	var c: int = 1 if n is MeshInstance3D else 0
	for ch in n.get_children():
		c += _count_meshes(ch)
	return c

func _collect_aabb(n: Node, xf: Transform3D, acc: Array) -> void:
	var cur: Transform3D = xf
	if n is Node3D:
		cur = xf * (n as Node3D).transform
	if n is MeshInstance3D:
		var mi: MeshInstance3D = n as MeshInstance3D
		var bb: AABB = mi.get_aabb()
		for ix in range(2):
			for iy in range(2):
				for iz in range(2):
					var c: Vector3 = cur * (bb.position + Vector3(bb.size.x * float(ix), bb.size.y * float(iy), bb.size.z * float(iz)))
					var mn: Vector3 = acc[0]
					var mx: Vector3 = acc[1]
					acc[0] = Vector3(minf(mn.x, c.x), minf(mn.y, c.y), minf(mn.z, c.z))
					acc[1] = Vector3(maxf(mx.x, c.x), maxf(mx.y, c.y), maxf(mx.z, c.z))
	for ch in n.get_children():
		_collect_aabb(ch, cur, acc)

func _find_ap(n: Node) -> AnimationPlayer:
	if n is AnimationPlayer:
		return n as AnimationPlayer
	for ch in n.get_children():
		var r: AnimationPlayer = _find_ap(ch)
		if r != null:
			return r
	return null

func _tint(n: Node, color: Color) -> void:
	if n is MeshInstance3D:
		var ov := StandardMaterial3D.new()
		ov.albedo_color = Color(color.r, color.g, color.b, 0.4)
		ov.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		(n as MeshInstance3D).material_overlay = ov
	for ch in n.get_children():
		_tint(ch, color)

# Build an actor: procedural fallback first, then swap in the GLB (fitted + grounded) when present.
func _make_act(parent: Node3D, fallback: Node3D, id: String, h: float, w: float, top: bool, tint: Color, do_tint: bool) -> Act:
	var a := Act.new()
	a.root = Node3D.new()
	parent.add_child(a.root)
	a.fallback = fallback
	a.keep_top = (id == "plat_floating_island")
	a.root.add_child(fallback)
	_attach_glb(a, id, h, w, top, tint, do_tint)
	return a

func _attach_glb(a: Act, id: String, h: float, w: float, top: bool, tint: Color, do_tint: bool) -> void:
	if a.model != null:
		a.model.queue_free()
		a.model = null
		a.ap = null
		a.cur = ""
	var tpl: Node3D = _load_template(id)
	if tpl == null:
		a.fallback.visible = true
		return
	var model: Node3D = tpl.duplicate() as Node3D
	var acc: Array = [Vector3(1e9, 1e9, 1e9), Vector3(-1e9, -1e9, -1e9)]
	_collect_aabb(model, Transform3D.IDENTITY, acc)
	var mn: Vector3 = acc[0]
	var mx: Vector3 = acc[1]
	if mx.y <= mn.y:
		model.free()
		return
	var sc: float = h / (mx.y - mn.y)
	if w > 0.0:
		sc = w / maxf(mx.x - mn.x, 0.01)
	model.scale = Vector3(sc, sc, sc)
	var ypos: float = -mn.y * sc
	if top:
		ypos = -mx.y * sc - 0.12
	model.position = Vector3(-(mn.x + mx.x) * 0.5 * sc, ypos, -(mn.z + mx.z) * 0.5 * sc)
	if do_tint:
		_tint(model, tint)
	var holder := Node3D.new()
	holder.add_child(model)
	a.root.add_child(holder)
	if a.keep_top and a.fallback.get_child_count() > 1:
		(a.fallback.get_child(0) as Node3D).visible = false
	else:
		a.fallback.visible = false
	a.model = holder
	a.ap = _find_ap(model)
	if a.ap != null:
		for an_name in a.ap.get_animation_list():
			var an: Animation = a.ap.get_animation(an_name)
			if an != null:
				an.loop_mode = Animation.LOOP_LINEAR
		_play(a, ["idle", "walk"])

func _clip_for(ap: AnimationPlayer, want: String) -> String:
	var names: PackedStringArray = ap.get_animation_list()
	for n in names:
		if String(n).to_lower() == want:
			return String(n)
	for n in names:
		if String(n).to_lower().find(want) >= 0:
			return String(n)
	return ""

func _play(a: Act, names: Array) -> void:
	if a.ap == null:
		return
	for nm in names:
		var cn: String = _clip_for(a.ap, String(nm))
		if cn != "":
			if a.cur != cn:
				a.cur = cn
				a.ap.play(cn, 0.15)
			return

func _face(a: Act, dir: float, dt: float) -> void:
	var target: float = dir * 1.15
	a.ry += (target - a.ry) * minf(1.0, dt * 10.0)
	a.root.rotation.y = a.ry

# ====================================================================== procedural fallbacks
func _proc_person(color: Color, hat: Color) -> Node3D:
	var g := Node3D.new()
	var cap := CapsuleMesh.new()
	cap.radius = 0.42
	cap.height = 1.8
	g.add_child(_mesh_inst(cap, color, Vector3(0.0, 0.95, 0.0)))
	var sph := SphereMesh.new()
	sph.radius = 0.36
	sph.height = 0.72
	g.add_child(_mesh_inst(sph, Color("fde68a"), Vector3(0.0, 1.78, 0.0)))
	var hm := SphereMesh.new()
	hm.radius = 0.38
	hm.height = 0.5
	g.add_child(_mesh_inst(hm, hat, Vector3(0.0, 1.9, 0.0)))
	return g

func _proc_critter(color: Color, belly: Color) -> Node3D:
	var g := Node3D.new()
	var b := SphereMesh.new()
	b.radius = 0.55
	b.height = 1.1
	g.add_child(_mesh_inst(b, color, Vector3(0.0, 0.6, 0.0)))
	var bl := SphereMesh.new()
	bl.radius = 0.36
	bl.height = 0.72
	g.add_child(_mesh_inst(bl, belly, Vector3(0.0, 0.5, 0.3)))
	var hd := SphereMesh.new()
	hd.radius = 0.38
	hd.height = 0.76
	g.add_child(_mesh_inst(hd, color, Vector3(0.0, 1.2, 0.0)))
	return g

func _crit_colors(kind: int) -> Array:
	if kind == 0:
		return [Color("c2410c"), Color("fed7aa")]
	if kind == 1:
		return [Color("22c55e"), Color("fef08a")]
	return [Color("1e293b"), Color("f8fafc")]

func _crit_id(kind: int) -> String:
	if kind == 0:
		return "anim_red_panda"
	if kind == 1:
		return "anim_rain_frog"
	return "anim_penguin_waddle"

func _crit_h(kind: int) -> float:
	if kind == 1:
		return 1.0
	return 1.5

func _proc_island() -> Node3D:
	var g := Node3D.new()
	var rock := CylinderMesh.new()
	rock.top_radius = 1.8
	rock.bottom_radius = 0.7
	rock.height = 1.6
	g.add_child(_mesh_inst(rock, Color("78716c"), Vector3(0.0, -0.8, 0.0)))
	var gr := CylinderMesh.new()
	gr.top_radius = 1.85
	gr.bottom_radius = 1.85
	gr.height = 0.2
	g.add_child(_mesh_inst(gr, Color("65a30d"), Vector3(0.0, -0.1, 0.0)))
	return g

func _proc_pad() -> Node3D:
	var g := Node3D.new()
	var base := CylinderMesh.new()
	base.top_radius = 0.7
	base.bottom_radius = 0.8
	base.height = 0.35
	g.add_child(_mesh_inst(base, Color("ef4444"), Vector3(0.0, 0.18, 0.0)))
	var tp := CylinderMesh.new()
	tp.top_radius = 0.75
	tp.bottom_radius = 0.75
	tp.height = 0.12
	g.add_child(_mesh_inst(tp, Color("facc15"), Vector3(0.0, 0.55, 0.0)))
	return g

func _proc_tree() -> Node3D:
	var g := Node3D.new()
	var tr := CylinderMesh.new()
	tr.top_radius = 0.7
	tr.bottom_radius = 0.9
	tr.height = 3.2
	g.add_child(_mesh_inst(tr, Color("78350f"), Vector3(0.0, 1.6, 0.0)))
	var hut := BoxMesh.new()
	hut.size = Vector3(3.4, 1.8, 3.0)
	g.add_child(_mesh_inst(hut, Color("d6a15e"), Vector3(0.0, 4.0, 0.0)))
	var roof := CylinderMesh.new()
	roof.top_radius = 0.0
	roof.bottom_radius = 2.7
	roof.height = 1.6
	roof.radial_segments = 4
	g.add_child(_mesh_inst(roof, Color("dc2626"), Vector3(0.0, 5.7, 0.0)))
	var crown := SphereMesh.new()
	crown.radius = 2.4
	crown.height = 3.0
	g.add_child(_mesh_inst(crown, Color(0.09, 0.64, 0.29, 1.0), Vector3(0.0, 5.0, -0.6)))
	return g

func _proc_coin() -> Node3D:
	var g := Node3D.new()
	var cm := CylinderMesh.new()
	cm.top_radius = 0.42
	cm.bottom_radius = 0.42
	cm.height = 0.14
	cm.radial_segments = 5
	var mi: MeshInstance3D = _mesh_inst(cm, Color("facc15"), Vector3.ZERO)
	mi.rotation.x = PI / 2.0
	g.add_child(mi)
	return g

# ====================================================================== entities
func _build_entities() -> void:
	var accent: Color = Color.html(String(P.get("theme_accent", "#f472b6")))
	a_p1 = _make_act(self, _proc_person(Color("2563eb"), Color("facc15")), "anim_hero_adventurer", 2.0, 0.0, false, Color.WHITE, false)
	a_p2 = _make_act(self, _proc_person(Color("f472b6"), Color("f8fafc")), "anim_hero_adventurer", 1.75, 0.0, false, Color("f472b6"), true)
	var cshape := CapsuleShape3D.new()
	cshape.radius = 0.42
	cshape.height = 1.9
	p1_body = _make_body("character", cshape, Vector3(0.0, 0.0, 0.4)) as CharacterBody3D
	p1_body.collision_layer = 2
	p1_body.collision_mask = 1
	var cs1: Node = p1_body.get_child(0)
	(cs1 as Node3D).position = Vector3(0.0, 0.95, 0.0)
	var sshape := CapsuleShape3D.new()
	sshape.radius = 0.4
	sshape.height = 1.7
	p2_body = _make_body("character", sshape, Vector3(0.0, 0.0, 0.0)) as CharacterBody3D
	p2_body.collision_layer = 0
	p2_body.collision_mask = 0
	var cs2: Node = p2_body.get_child(0)
	(cs2 as Node3D).position = Vector3(0.0, 0.85, 0.0)
	remove_child(a_p1.root)
	p1_body.add_child(a_p1.root)
	remove_child(a_p2.root)
	p2_body.add_child(a_p2.root)
	a_tree = _make_act(self, _proc_tree(), "prop_treehouse_cozy", 6.8, 0.0, false, Color.WHITE, false)
	a_tree.root.position = Vector3(pf("treeX") - 1.5, 0.0, -1.8)
	for i in range(6):
		var kind: int = i % 3
		var cc: Array = _crit_colors(kind)
		var ca: Act = _make_act(self, _proc_critter(cc[0], cc[1]), _crit_id(kind), _crit_h(kind), 0.0, false, Color.WHITE, false)
		ca.kind = kind
		ca.root.position = Vector3(0.0, -50.0, 0.0)
		a_crit.append(ca)
		var ia: Act = _make_act(self, _proc_island(), "plat_floating_island", 0.0, 3.4, true, Color.WHITE, false)
		ia.root.position = Vector3(0.0, -50.0, -0.2)
		a_isl.append(ia)
		var cone := CylinderMesh.new()
		cone.top_radius = 0.0
		cone.bottom_radius = 0.35
		cone.height = 0.7
		cone.radial_segments = 4
		var am := MeshInstance3D.new()
		am.mesh = cone
		var amat: StandardMaterial3D = _mat(accent)
		amat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		am.material_override = amat
		am.rotation.x = PI
		am.visible = false
		add_child(am)
		arrows.append(am)
	var pad_list: Array = P.get("pads", [])
	for i in range(pad_list.size()):
		var pa: Act = _make_act(self, _proc_pad(), "anim_plat_spring_bounce", 0.95, 0.0, false, Color.WHITE, false)
		pa.root.position = Vector3(float(pad_list[i]), 0.0, 0.9)
		a_pads.append(pa)
	for i in range(24):
		var ko: Act = _make_act(self, _proc_coin(), "plat_star_coin", 0.95, 0.0, false, Color("facc15"), true)
		ko.root.visible = false
		a_coins.append(ko)
	for i in range(ROPE_N):
		var bm := BoxMesh.new()
		bm.size = Vector3(1.0, 1.0, 1.0)
		var rmat: StandardMaterial3D = _mat(Color("fde68a"), 0.6)
		var seg := MeshInstance3D.new()
		seg.mesh = bm
		seg.material_override = rmat
		add_child(seg)
		rope_segs.append(seg)
		rope_mats.append(rmat)
	var zt := TorusMesh.new()
	zt.inner_radius = pf("deliverR") - 0.25
	zt.outer_radius = pf("deliverR")
	zone_mat = _mat(Color(0.29, 0.87, 0.5, 0.5))
	zone_mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	zone_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	zone_mat.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	var zn := MeshInstance3D.new()
	zn.mesh = zt
	zn.material_override = zone_mat
	zn.position = Vector3(pf("treeX"), 0.05, 1.4)
	zn.scale = Vector3(1.0, 0.1, 1.0)
	add_child(zn)
	var at := TorusMesh.new()
	at.inner_radius = 0.7
	at.outer_radius = 0.9
	var amat2: StandardMaterial3D = _mat(accent)
	amat2.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	amat2.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	amat2.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	anchor_node = MeshInstance3D.new()
	anchor_node.mesh = at
	anchor_node.material_override = amat2
	anchor_node.visible = false
	add_child(anchor_node)
	star_tex = GradientTexture2D.new()
	var grad := Gradient.new()
	grad.set_color(0, Color(1, 1, 1, 1))
	grad.set_color(1, Color(1, 1, 1, 0))
	star_tex.gradient = grad
	star_tex.fill = GradientTexture2D.FILL_RADIAL
	star_tex.fill_from = Vector2(0.5, 0.5)
	star_tex.fill_to = Vector2(0.5, 0.0)

func _assign_round_visuals() -> void:
	for i in range(a_crit.size()):
		var ca: Act = a_crit[i]
		var ia: Act = a_isl[i]
		if i < cr.size():
			var c: Dictionary = cr[i]
			var want: int = int(c["kind"]) % 3
			ia.root.visible = true
			ca.root.visible = true
			if ca.kind != want:
				ca.kind = want
				var cc: Array = _crit_colors(want)
				ca.fallback.queue_free()
				ca.fallback = _proc_critter(cc[0], cc[1])
				ca.root.add_child(ca.fallback)
				_attach_glb(ca, _crit_id(want), _crit_h(want), 0.0, false, Color.WHITE, false)
		else:
			ia.root.visible = false
			ca.root.visible = false
			ca.root.position = Vector3(0.0, -50.0, 0.0)

# ====================================================================== HUD / audio
func _build_hud() -> void:
	var layer := CanvasLayer.new()
	add_child(layer)
	hud_label = Label.new()
	hud_label.position = Vector2(14.0, 10.0)
	hud_label.add_theme_font_size_override("font_size", 17)
	hud_label.add_theme_color_override("font_color", Color("f8fafc"))
	hud_label.add_theme_color_override("font_outline_color", Color(0, 0, 0, 1))
	hud_label.add_theme_constant_override("outline_size", 6)
	layer.add_child(hud_label)
	banner_label = Label.new()
	banner_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	var raw_vs: Vector2 = get_viewport().get_visible_rect().size
	var vs: Vector2 = Vector2(maxf(raw_vs.x, 1280.0), maxf(raw_vs.y, 720.0))
	banner_label.position = Vector2(vs.x * 0.5 - 340.0, vs.y * 0.34)
	banner_label.size = Vector2(680.0, 160.0)
	banner_label.visible = false
	banner_label.add_theme_font_size_override("font_size", 40)
	banner_label.add_theme_color_override("font_color", Color("fde047"))
	banner_label.add_theme_color_override("font_outline_color", Color(0, 0, 0, 1))
	banner_label.add_theme_constant_override("outline_size", 10)
	layer.add_child(banner_label)

func _init_audio() -> void:
	headless = DisplayServer.get_name() == "headless"
	if headless:
		return
	if has_node("Sfx"):
		sfx = get_node("Sfx")
	elif ResourceLoader.exists("res://scripts/sfxr.gd"):
		var scr: Script = load("res://scripts/sfxr.gd") as Script
		if scr != null:
			var inst: Variant = scr.new()
			if inst is Node:
				sfx = inst as Node
				sfx.name = "Sfx"
				add_child(sfx)
				sfx_idle = 0.5
	if has_node("Voice"):
		voice_player = get_node("Voice") as AudioStreamPlayer
	else:
		voice_player = AudioStreamPlayer.new()
		voice_player.name = "Voice"
		add_child(voice_player)

func _sfx(kind: String) -> void:
	if sfx != null and sfx.has_method("play_sfx"):
		var spl: Variant = sfx.get("_player")
		if spl is AudioStreamPlayer and not (spl as AudioStreamPlayer).playing:
			(spl as AudioStreamPlayer).play()
		sfx.call("play_sfx", kind)
		sfx_idle = 0.4

# The synth keeps an AudioStreamGenerator voice running; park it when idle so it never lingers at exit.
func _tick_audio(dt: float) -> void:
	if sfx == null or sfx_idle <= 0.0:
		return
	sfx_idle -= dt
	if sfx_idle <= 0.0:
		var spl: Variant = sfx.get("_player")
		if spl is AudioStreamPlayer:
			(spl as AudioStreamPlayer).stop()

func _voice(clip: String) -> void:
	if voice_player == null:
		return
	var path: String = "res://voices/godot_vorbis/" + clip + ".ogg"
	if not voice_cache.has(clip):
		if FileAccess.file_exists(path):
			voice_cache[clip] = AudioStreamOggVorbis.load_from_file(ProjectSettings.globalize_path(path))
		else:
			voice_cache[clip] = null
	var s: Variant = voice_cache[clip]
	if s != null:
		voice_player.stream = s as AudioStream
		voice_player.volume_db = -3.0
		voice_player.play()

# ====================================================================== VFX
func _fx_mat(color: Color) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = color
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	return m

func burst(x: float, y: float, color: Color, size: float) -> void:
	if fx.size() > 70:
		return
	var qm := QuadMesh.new()
	qm.size = Vector2(1.0, 1.0)
	var smat: StandardMaterial3D = _fx_mat(color)
	smat.albedo_texture = star_tex
	smat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	var star := MeshInstance3D.new()
	star.mesh = qm
	star.material_override = smat
	star.position = Vector3(x, y, 1.2)
	add_child(star)
	fx.append({"n": star, "m": smat, "kind": "star", "age": 0.0, "life": 0.6, "s": 4.2 * size, "col": color, "vx": 0.0, "vy": 0.0})
	var tm := TorusMesh.new()
	tm.inner_radius = 0.82
	tm.outer_radius = 1.0
	var rmat: StandardMaterial3D = _fx_mat(color)
	var ring := MeshInstance3D.new()
	ring.mesh = tm
	ring.material_override = rmat
	ring.rotation.x = PI / 2.0
	ring.position = Vector3(x, y, 1.0)
	add_child(ring)
	fx.append({"n": ring, "m": rmat, "kind": "ring", "age": 0.0, "life": 0.7, "s": 5.5 * size, "col": color, "vx": 0.0, "vy": 0.0})
	for i in range(8):
		var ang: float = float(i) / 8.0 * TAU + x
		var pmat: StandardMaterial3D = _fx_mat(color)
		pmat.albedo_texture = star_tex
		pmat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
		var sp := MeshInstance3D.new()
		sp.mesh = qm
		sp.material_override = pmat
		sp.position = Vector3(x, y, 1.3)
		add_child(sp)
		fx.append({"n": sp, "m": pmat, "kind": "spark", "age": 0.0, "life": 0.55, "s": 0.7, "col": color, "vx": cos(ang) * 6.0 * size, "vy": sin(ang) * 6.0 * size + 2.0})

func _update_fx(dt: float) -> void:
	var i: int = fx.size() - 1
	while i >= 0:
		var it: Dictionary = fx[i]
		var age: float = float(it["age"]) + dt
		it["age"] = age
		var u: float = age / float(it["life"])
		var node: MeshInstance3D = it["n"] as MeshInstance3D
		if u >= 1.0:
			node.queue_free()
			fx.remove_at(i)
			i -= 1
			continue
		var col: Color = it["col"]
		var mat: StandardMaterial3D = it["m"] as StandardMaterial3D
		mat.albedo_color = Color(col.r, col.g, col.b, 1.0 - u)
		var kind: String = String(it["kind"])
		var s: float = float(it["s"])
		if kind == "star":
			var sz: float = s * (0.35 + u * 0.9)
			node.scale = Vector3(sz, sz, sz)
		elif kind == "ring":
			var rz: float = 0.3 + s * u
			node.scale = Vector3(rz, rz, rz)
		else:
			var vy: float = float(it["vy"]) - 9.0 * dt
			it["vy"] = vy
			node.position += Vector3(float(it["vx"]) * dt, vy * dt, 0.0)
			var pz: float = s * (1.0 - u * 0.6)
			node.scale = Vector3(pz, pz, pz)
		i -= 1

# ====================================================================== sim (mirrors the web build)
func _ev(t: String, o: Dictionary) -> void:
	o["t"] = t
	events.append(o)

func rope_geom() -> void:
	var dx: float = p1x - p2x
	var dy: float = pf("anchorY") - (p2y + pf("anchorY2"))
	var l: float = sqrt(dx * dx + dy * dy)
	rope_len = l
	if l > 0.0001:
		rope_nx = dx / l
		rope_ny = dy / l
	else:
		rope_nx = 0.0
		rope_ny = 1.0

func load_round(i: int) -> void:
	var rd: Array = _rounds()
	var R: Dictionary = rd[i]
	round_i = i
	time_left = float(R["time"])
	clear_t = 0.0
	saved = 0
	inv = 0.0
	combo = 0
	combo_t = 0.0
	phase = "play"
	cr = []
	coins = []
	pads = []
	var crits: Array = R["critters"]
	for n in range(crits.size()):
		var c: Array = crits[n]
		cr.append({"id": n, "x": float(c[0]), "y": float(c[1]), "hx": float(c[0]), "hy": float(c[1]), "kind": int(c[2]), "state": 0, "slot": -1})
		coins.append({"x": float(c[0]) - 1.4, "y": float(c[1]) + 3.0, "v": int(pf("pointsCoin")), "got": false, "big": false})
		coins.append({"x": float(c[0]) + 2.6, "y": float(c[1]) + 1.4, "v": int(pf("pointsCoin")), "got": false, "big": false})
	for k in range(4 + i):
		coins.append({"x": -9.0 + float(k) * 7.0, "y": 1.4, "v": int(pf("pointsCoin")), "got": false, "big": false})
	var pad_list: Array = P.get("pads", [])
	for k in range(pad_list.size()):
		pads.append({"x": float(pad_list[k]), "t": 0.0})
		coins.append({"x": float(pad_list[k]), "y": 6.6, "v": int(pf("pointsBigCoin")), "got": false, "big": true})
	p1x = pf("treeX") + 3.5
	p1vx = 0.0
	p1face = 1.0
	p1brace = false
	p2x = pf("treeX") + 5.0
	p2y = 0.0
	p2vx = 0.0
	p2vy = 0.0
	p2ground = true
	p2carry = -1
	p2drop = 0.0
	p2cd = 0.0
	p2face = 1.0
	rope_rest = pf("restStart")
	rope_warn = false
	rope_tension = 0.0
	hint_code = ""
	rope_geom()
	if built:
		_assign_round_visuals()

func reset_game() -> void:
	score = 0
	lives = int(pf("lives"))
	sim_t = 0.0
	events.clear()
	load_round(0)
	_ev("start", {})

func next_target() -> int:
	var best: int = -1
	var bd: float = 1e9
	for n in range(cr.size()):
		var c: Dictionary = cr[n]
		if int(c["state"]) != 0:
			continue
		var d: float = absf(float(c["x"]) - p1x)
		if d < bd:
			bd = d
			best = n
	return best

func do_snap() -> void:
	lives -= 1
	inv = pf("invTime")
	combo = 0
	if p2carry >= 0:
		var c: Dictionary = cr[p2carry]
		c["state"] = 0
		c["x"] = c["hx"]
		c["y"] = c["hy"]
		p2carry = -1
	_ev("snap", {"x": p2x, "y": p2y})
	p2x = p1x + 1.2
	p2y = 0.0
	p2vx = 0.0
	p2vy = 0.0
	p2ground = true
	p2drop = 0.0
	rope_rest = clampf(rope_rest, pf("restMin"), pf("restMax"))
	rope_geom()
	if lives <= 0:
		lives = 0
		phase = "lost"
		end_at = clock
		_ev("lose", {})

func sim_step(dt: float, a_mx: float, a_reel: float, a_brace: bool, b_mx: float, b_my: float, b_act: bool) -> void:
	if phase == "clear":
		clear_t -= dt
		if clear_t <= 0.0:
			if round_i + 1 >= _rounds().size():
				phase = "won"
				end_at = clock
				_ev("win", {})
			else:
				load_round(round_i + 1)
				_ev("round", {})
		return
	if phase != "play":
		return
	sim_t += dt
	time_left -= dt
	ai_cd = maxf(0.0, ai_cd - dt)
	if time_left <= 0.0:
		time_left = 0.0
		phase = "lost"
		end_at = clock
		_ev("lose", {})
		return
	inv = maxf(0.0, inv - dt)
	combo_t = maxf(0.0, combo_t - dt)
	if combo_t <= 0.0:
		combo = 0
	for i in range(pads.size()):
		var pd0: Dictionary = pads[i]
		pd0["t"] = maxf(0.0, float(pd0["t"]) - dt)
	p2cd = maxf(0.0, p2cd - dt)
	p2drop = maxf(0.0, p2drop - dt)
	# ---- rope forces ----
	p1brace = a_brace
	rope_rest = clampf(rope_rest + a_reel * pf("reelSpeed") * dt, pf("restMin"), pf("restMax"))
	rope_geom()
	var length: float = rope_len
	var F: float = 0.0
	var was_warn: bool = rope_warn
	rope_warn = length > pf("warnLen")
	if rope_warn and not was_warn:
		_ev("warn", {})
	if length > rope_rest:
		var kk: float = pf("k")
		var cc: float = pf("damp")
		if p1brace:
			kk *= pf("braceK")
			cc *= pf("braceDamp")
		if rope_warn:
			kk *= pf("warnK")
		var rv: float = (p1vx - p2vx) * rope_nx + (0.0 - p2vy) * rope_ny
		F = maxf(0.0, kk * (length - rope_rest) + cc * rv)
	rope_tension = F
	# ---- P1 on the ledge ----
	if p1brace:
		p1vx = 0.0
	else:
		var tgt: float = a_mx * pf("p1Speed")
		if a_mx != 0.0:
			p1vx += clampf(tgt - p1vx, -pf("p1Accel") * dt, pf("p1Accel") * dt)
		else:
			p1vx -= clampf(p1vx, -pf("p1Friction") * dt, pf("p1Friction") * dt)
		p1vx += (-F * rope_nx / pf("p1Mass")) * dt
		p1vx = clampf(p1vx, -pf("p1Speed") * 1.6, pf("p1Speed") * 1.6)
	p1x += p1vx * dt
	if p1x < -pf("p1Lim"):
		p1x = -pf("p1Lim")
		p1vx = 0.0
	if p1x > pf("p1Lim"):
		p1x = pf("p1Lim")
		p1vx = 0.0
	if a_mx != 0.0:
		p1face = signf(a_mx)
	elif absf(p1vx) > 0.5:
		p1face = signf(p1vx)
	# ---- P2 actions ----
	if b_mx != 0.0:
		p2face = signf(b_mx)
	if b_act:
		var grabbed: bool = false
		if p2carry < 0:
			for n in range(cr.size()):
				var cg: Dictionary = cr[n]
				if int(cg["state"]) != 0:
					continue
				var gx: float = p2x - float(cg["x"])
				var gy: float = p2y + 0.9 - float(cg["y"]) - 0.7
				if sqrt(gx * gx + gy * gy) < pf("grabR"):
					cg["state"] = 1
					p2carry = n
					grabbed = true
					_ev("grab", {"x": float(cg["x"]), "y": float(cg["y"]), "kind": int(cg["kind"])})
					break
		if not grabbed and p2cd <= 0.0:
			p2cd = pf("diveCd")
			if p2ground:
				p2ground = false
				p2drop = pf("dropTime")
				p2vy = -pf("diveVel") * 0.6
				_ev("dive", {"x": p2x, "y": p2y})
			else:
				p2vy = minf(p2vy, -pf("diveVel"))
				p2vx += p2face * pf("diveVx")
				_ev("dive", {"x": p2x, "y": p2y})
	# ---- P2 physics ----
	var ax: float = 0.0
	var ay: float = 0.0
	if rope_tension > 0.0:
		ax = F * rope_nx / pf("p2Mass")
		ay = F * rope_ny / pf("p2Mass")
	ay -= pf("gravity")
	if p2ground:
		var tv: float = b_mx * pf("p2Ground")
		p2vx += clampf(tv - p2vx, -60.0 * dt, 60.0 * dt)
		if b_mx == 0.0:
			p2vx *= (1.0 - 6.0 * dt)
	else:
		ax += b_mx * pf("p2Air")
		if b_my > 0.0:
			ay += pf("p2Up") * b_my
		elif b_my < 0.0:
			ay += pf("p2Down") * b_my
		var drag: float = pf("airDrag")
		if p1brace:
			drag += pf("braceDrag")
		p2vx *= (1.0 - drag * dt)
	p2vx += ax * dt
	p2vy += ay * dt
	var sp: float = sqrt(p2vx * p2vx + p2vy * p2vy)
	if sp > pf("p2MaxSpeed"):
		p2vx *= pf("p2MaxSpeed") / sp
		p2vy *= pf("p2MaxSpeed") / sp
	var py: float = p2y
	p2x += p2vx * dt
	p2y += p2vy * dt
	p2x = clampf(p2x, -pf("shelfHalf"), pf("shelfHalf"))
	p2ground = false
	if p2drop <= 0.0 and p2vy <= 0.0:
		if py >= -0.02 and p2y <= 0.0 and absf(p2x) <= pf("shelfHalf"):
			p2y = 0.0
			p2vy = 0.0
			p2ground = true
		else:
			for n in range(cr.size()):
				var il: Dictionary = cr[n]
				if py >= float(il["hy"]) - 0.03 and p2y <= float(il["hy"]) and absf(p2x - float(il["hx"])) < pf("islandHalf"):
					p2y = float(il["hy"])
					p2vy = 0.0
					p2ground = true
					break
	if p2y < pf("floorY"):
		p2y = pf("floorY")
		if p2vy < -3.0:
			p2vy = -p2vy * 0.3
		else:
			p2vy = 0.0
	if p2ground and p2y > -0.01 and p2y < 0.01:
		for i in range(pads.size()):
			var pd: Dictionary = pads[i]
			if float(pd["t"]) <= 0.0 and absf(p2x - float(pd["x"])) < 1.1:
				pd["t"] = 0.6
				p2vy = pf("padVel")
				p2ground = false
				_ev("pad", {"x": float(pd["x"]), "y": 0.0})
	# ---- carried critter + delivery ----
	hint_code = ""
	if p2carry >= 0:
		var cc2: Dictionary = cr[p2carry]
		cc2["x"] = p2x
		cc2["y"] = p2y + 2.0
		if p2y >= -0.3 and absf(p2x - pf("treeX")) < pf("deliverR"):
			if absf(p1x - pf("treeX")) <= pf("haulR"):
				cc2["state"] = 2
				cc2["slot"] = saved
				saved += 1
				p2carry = -1
				combo += 1
				combo_t = pf("comboWindow")
				var pts: int = int(pf("pointsCritter")) + (combo - 1) * int(pf("comboBonus"))
				score += pts
				_ev("deliver", {"x": pf("treeX"), "y": 1.5, "pts": pts, "combo": combo})
				if saved >= cr.size():
					var bonus: int = int(floor(time_left)) * int(pf("timeBonus"))
					score += bonus
					phase = "clear"
					clear_t = pf("clearPause")
					_ev("clear", {"bonus": bonus})
			else:
				hint_code = "haul"
	# ---- coins ----
	var cr2: float = pf("coinR") * pf("coinR")
	for i in range(coins.size()):
		var co: Dictionary = coins[i]
		if bool(co["got"]):
			continue
		var cx: float = float(co["x"])
		var cy: float = float(co["y"])
		var d2: float = (p2x - cx) * (p2x - cx) + (p2y + 0.9 - cy) * (p2y + 0.9 - cy)
		var d1: float = (p1x - cx) * (p1x - cx) + (1.0 - cy) * (1.0 - cy)
		if d2 < cr2 or d1 < cr2:
			co["got"] = true
			score += int(co["v"])
			_ev("coin", {"x": cx, "y": cy, "big": bool(co["big"])})
	# ---- snap ----
	rope_geom()
	if rope_len > pf("snapLen") and inv <= 0.0:
		do_snap()

# ---- AI buddy (same logic as web) ----
func ai1() -> Dictionary:
	var o: Dictionary = {"mx": 0.0, "reel": 0.0, "brace": false}
	if phase != "play":
		return o
	var want: float = 0.0
	if p2carry >= 0:
		var gx: float = pf("treeX") + 3.0
		want = pf("restMin") + 1.0
		var dh: float = gx - p1x
		if absf(dh) > 0.5:
			o["mx"] = signf(dh)
		if rope_rest > want:
			o["reel"] = -1.0
		return o
	var ti: int = next_target()
	if ti < 0:
		return o
	var c: Dictionary = cr[ti]
	var dx: float = float(c["x"]) - p1x
	if absf(dx) > 0.6:
		o["mx"] = signf(dx)
	want = clampf(-float(c["hy"]) + 1.6, pf("restMin"), pf("restMax"))
	if rope_rest < want - 0.25:
		o["reel"] = 1.0
	elif rope_rest > want + 0.25:
		o["reel"] = -1.0
	o["brace"] = absf(dx) <= 0.6 and p2y < -1.0
	return o

func ai2() -> Dictionary:
	var o: Dictionary = {"mx": 0.0, "my": 0.0, "act": false}
	if phase != "play":
		return o
	var dx: float = 0.0
	if p2carry >= 0:
		dx = pf("treeX") - p2x
		if absf(dx) > 0.8:
			o["mx"] = signf(dx)
		if p2y < 1.5:
			o["my"] = 1.0
		return o
	var ti: int = next_target()
	if ti < 0:
		return o
	var c: Dictionary = cr[ti]
	var cx: float = float(c["x"])
	var cy: float = float(c["y"])
	var gx: float = p2x - cx
	var gy: float = p2y + 0.9 - cy - 0.7
	if sqrt(gx * gx + gy * gy) < pf("grabR") * 0.9 and ai_cd <= 0.0:
		o["act"] = true
		ai_cd = 0.4
		return o
	if absf(cx - p1x) > 1.8:
		dx = p1x - p2x
		if absf(dx) > 1.0:
			o["mx"] = signf(dx)
		return o
	dx = cx - p2x
	if absf(dx) > 0.4:
		o["mx"] = signf(dx)
	if p2y > -0.2 and p2ground:
		if absf(dx) < 1.2 and ai_cd <= 0.0:
			o["act"] = true
			ai_cd = 0.6
		return o
	if p2y < cy - 0.6:
		o["my"] = 1.0
	elif p2y > cy + 0.8:
		o["my"] = -1.0
	return o

# ====================================================================== input
func _key(k: Key) -> bool:
	return Input.is_key_pressed(k)

func ai_role1() -> bool:
	return ai_on and (clock - last1 > pf("humanIdle"))

func ai_role2() -> bool:
	return ai_on and (clock - last2 > pf("humanIdle"))

var in_a: Dictionary = {"mx": 0.0, "reel": 0.0, "brace": false}
var in_b: Dictionary = {"mx": 0.0, "my": 0.0, "act": false}

func _poll_inputs() -> void:
	var l1: bool = _key(KEY_A) or (Input.is_action_pressed("move_left") and not _key(KEY_LEFT))
	var r1: bool = _key(KEY_D) or (Input.is_action_pressed("move_right") and not _key(KEY_RIGHT))
	var f1: bool = _key(KEY_W) or (Input.is_action_pressed("move_forward") and not _key(KEY_UP))
	var s1: bool = _key(KEY_S) or (Input.is_action_pressed("move_back") and not _key(KEY_DOWN))
	var br: bool = _key(KEY_SPACE) or (Input.is_action_pressed("jump") and not _key(KEY_ENTER))
	var h1x: float = (1.0 if r1 else 0.0) - (1.0 if l1 else 0.0)
	var h1r: float = (1.0 if s1 else 0.0) - (1.0 if f1 else 0.0)
	var h2x: float = (1.0 if _key(KEY_RIGHT) else 0.0) - (1.0 if _key(KEY_LEFT) else 0.0)
	var h2y: float = (1.0 if _key(KEY_UP) else 0.0) - (1.0 if _key(KEY_DOWN) else 0.0)
	var enter: bool = _key(KEY_ENTER) or _key(KEY_KP_ENTER) or (Input.is_action_pressed("ui_accept") and not _key(KEY_SPACE))
	var pad2_a: bool = false
	var pad1_a: bool = false
	for dev in Input.get_connected_joypads():
		var ax: float = Input.get_joy_axis(dev, JOY_AXIS_LEFT_X)
		var ay: float = Input.get_joy_axis(dev, JOY_AXIS_LEFT_Y)
		if absf(ax) < 0.18:
			ax = 0.0
		if absf(ay) < 0.18:
			ay = 0.0
		if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_LEFT):
			ax = -1.0
		if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_RIGHT):
			ax = 1.0
		if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_UP):
			ay = -1.0
		if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_DOWN):
			ay = 1.0
		var pa: bool = Input.is_joy_button_pressed(dev, JOY_BUTTON_A)
		if dev % 2 == 0:
			if ax != 0.0:
				h1x = ax
			if ay != 0.0:
				h1r = signf(ay)
			if pa:
				pad1_a = true
		else:
			if ax != 0.0:
				h2x = ax
			if ay != 0.0:
				h2y = -signf(ay)
			if pa:
				pad2_a = true
	var hb: bool = br or pad1_a
	if h1x != 0.0 or h1r != 0.0 or hb:
		seen1 = true
		last1 = clock
	if h2x != 0.0 or h2y != 0.0 or enter or pad2_a:
		seen2 = true
		last2 = clock
	var act_now: bool = enter or pad2_a
	if act_now and not prev_enter:
		act_q = true
	prev_enter = act_now
	var tab_now: bool = _key(KEY_TAB)
	if tab_now and not prev_tab:
		ai_on = not ai_on
		ai_auto = false
		if ai_on:
			_voice("guide_follow")
	prev_tab = tab_now
	var r_now: bool = _key(KEY_R)
	if r_now and not prev_r:
		reset_game()
	prev_r = r_now
	var rs_now: bool = _key(KEY_SPACE) or _key(KEY_ENTER)
	if rs_now and not prev_restart and (phase == "won" or phase == "lost") and clock - end_at > 0.8:
		reset_game()
	prev_restart = rs_now
	if ai_auto and clock > pf("aiDecideAt"):
		ai_auto = false
		if seen1 and seen2:
			ai_on = false
	in_a = {"mx": h1x, "reel": h1r, "brace": hb}
	in_b = {"mx": h2x, "my": h2y, "act": false}
	if ai_role1():
		in_a = ai1()
	if ai_role2():
		in_b = ai2()

# ====================================================================== presentation
func _handle_events() -> void:
	for e in events:
		var ed: Dictionary = e
		var t: String = String(ed["t"])
		if t == "coin":
			var big: bool = bool(ed["big"])
			burst(float(ed["x"]), float(ed["y"]), Color("facc15") if big else Color("fde047"), 1.2 if big else 0.6)
			_sfx("coin")
		elif t == "grab":
			burst(float(ed["x"]), float(ed["y"]) + 1.0, Color("f472b6"), 1.0)
			_sfx("jump")
			_voice("guide_fetch")
		elif t == "deliver":
			burst(float(ed["x"]), float(ed["y"]) + 1.0, Color("4ade80"), 1.6)
			burst(float(ed["x"]) + 2.0, float(ed["y"]) + 2.0, Color("facc15"), 1.0)
			_sfx("victory")
			if int(ed["combo"]) >= 2:
				_voice("guide_celebrate")
		elif t == "dive":
			burst(float(ed["x"]), float(ed["y"]) + 1.0, Color("7dd3fc"), 0.5)
			_sfx("stomp")
		elif t == "pad":
			burst(float(ed["x"]), 0.6, Color("ef4444"), 0.8)
			_sfx("jump")
		elif t == "warn":
			_sfx("bank")
		elif t == "snap":
			burst(float(ed["x"]), float(ed["y"]) + 1.0, Color("ef4444"), 1.4)
			_sfx("bump")
		elif t == "clear":
			burst(pf("treeX"), 4.0, Color("facc15"), 2.0)
			burst(pf("treeX") + 3.0, 3.0, Color("4ade80"), 1.6)
			_sfx("victory")
			_voice("guide_celebrate")
		elif t == "round":
			_voice("guide_party_start")
		elif t == "win":
			burst(pf("treeX"), 5.0, Color("facc15"), 2.4)
			_sfx("victory")
			_voice("guide_party_win")
		elif t == "lose":
			_sfx("bump")
			_voice("race_win_ai")
	events.clear()

func _hint_line() -> String:
	if rope_warn:
		return "TETHER STRETCHED! P1 hold Space to brace or walk closer"
	if hint_code == "haul":
		return "Critter is home! P1 walk to the treehouse to finish the haul"
	if p2carry >= 0:
		return "Got one! P1 press W to reel in and walk home, P2 steer to the treehouse"
	if sim_t < 10.0:
		return "P1 walk above a critter and set depth with W/S. P2 press Enter to dive, Enter again to grab"
	return "Rescue the stranded critters before time runs out - stay inside the tether limit"

func _update_hud() -> void:
	var tpct: int = mini(100, int(round(100.0 * rope_len / pf("snapLen"))))
	var role: String = "AI: off"
	if ai_role1() and ai_role2():
		role = "AI: P1 + P2"
	elif ai_role2():
		role = "AI buddy: P2"
	elif ai_role1():
		role = "AI buddy: P1"
	var combo_s: String = ""
	if combo > 1:
		combo_s = "  x" + str(combo) + " combo"
	var txt: String = "BUNGEE RESCUE  Round " + str(round_i + 1) + "/" + str(_rounds().size()) + "  Lives " + str(lives) + "\n"
	txt += "SCORE " + str(score) + combo_s + "\n"
	txt += "Time " + str(int(ceil(time_left))) + "s  Rescued " + str(saved) + "/" + str(cr.size()) + "  Tether " + str(tpct) + "%  " + role + "\n"
	txt += "P1 WASD move, W/S depth, Space brace | P2 Arrows steer, Enter dive/grab | Tab AI | R reset\n"
	txt += _hint_line()
	if hud_label != null:
		hud_label.text = txt
	var b: String = ""
	if phase == "clear":
		b = "ROUND " + str(round_i + 1) + " CLEAR!\nScore " + str(score)
	elif phase == "won":
		b = "CANYON CHAMPIONS!\nFinal score " + str(score) + "\nPress R or Space to play again"
	elif phase == "lost":
		b = "RESCUE FAILED\nScore " + str(score) + "\nPress R or Space to retry"
	elif sim_t < 2.2:
		b = "ROUND " + str(round_i + 1) + "\n" + str(cr.size()) + " critters need you!"
	if banner_label != null:
		banner_label.text = b

func _update_visuals(dt: float) -> void:
	var tm: float = clock
	p2_body.position = Vector3(p2x, p2y, 0.1)
	_face(a_p1, p1face, dt)
	_face(a_p2, p2face, dt)
	if p1brace:
		_play(a_p1, ["idle"])
	elif absf(p1vx) > 3.0:
		_play(a_p1, ["run", "walk"])
	elif absf(p1vx) > 0.4:
		_play(a_p1, ["walk"])
	else:
		_play(a_p1, ["idle"])
	a_p1.root.scale.y = 0.93 if p1brace else 1.0
	if p2ground:
		_play(a_p2, ["walk"] if absf(p2vx) > 0.8 else ["idle"])
		a_p2.root.rotation.z = 0.0
	else:
		_play(a_p2, ["jump", "idle"])
		a_p2.root.rotation.z = -clampf(p2vx * 0.05, -0.5, 0.5)
	anchor_node.visible = p1brace
	anchor_node.position = Vector3(p1x, 0.1, 0.4)
	var asc: float = 1.0 + 0.12 * sin(tm * 9.0)
	anchor_node.scale = Vector3(asc, asc, asc) * Vector3(1.0, 0.2, 1.0)
	var zc: Color = zone_mat.albedo_color
	zone_mat.albedo_color = Color(zc.r, zc.g, zc.b, (0.5 + 0.4 * sin(tm * 6.0)) if p2carry >= 0 else 0.18)
	for i in range(cr.size()):
		var c: Dictionary = cr[i]
		var ca: Act = a_crit[i]
		var ar: MeshInstance3D = arrows[i]
		ar.visible = false
		var st: int = int(c["state"])
		if st == 0:
			ca.root.position = Vector3(float(c["hx"]), float(c["hy"]), 0.3)
			_face(ca, 1.0 if p2x > float(c["hx"]) else -1.0, dt)
			_play(ca, ["wave", "idle"])
			ar.visible = true
			ar.position = Vector3(float(c["hx"]), float(c["hy"]) + 2.7 + 0.3 * sin(tm * 4.0 + float(i)), 0.3)
		elif st == 1:
			ca.root.position = Vector3(float(c["x"]), float(c["y"]) - 0.5, 0.3)
			_face(ca, p2face, dt)
			_play(ca, ["jump", "wave", "idle"])
		else:
			var hop: float = maxf(0.0, sin(tm * 5.0 + float(i) * 1.7)) * 0.25
			ca.root.position = Vector3(pf("treeX") + 3.6 + float(c["slot"]) * 1.2, hop, 1.5)
			_face(ca, -1.0, dt)
			_play(ca, ["wave", "idle"])
		var ia: Act = a_isl[i]
		ia.root.position = Vector3(float(c["hx"]), float(c["hy"]), -0.2)
	for i in range(a_pads.size()):
		var pd: Dictionary = pads[i]
		var pa: Act = a_pads[i]
		pa.root.position = Vector3(float(pd["x"]), 0.0, 0.9)
		_play(pa, ["activate", "idle"] if float(pd["t"]) > 0.0 else ["idle"])
		pa.fallback.scale.y = 0.6 if float(pd["t"]) > 0.3 else 1.0
	for i in range(a_coins.size()):
		var ko: Act = a_coins[i]
		if i < coins.size():
			var co: Dictionary = coins[i]
			ko.root.visible = not bool(co["got"])
			ko.root.position = Vector3(float(co["x"]), float(co["y"]) - 0.45 + 0.15 * sin(tm * 3.0 + float(i)), 0.3)
			ko.root.rotation.y = tm * 2.2 + float(i)
			var csz: float = 1.5 if bool(co["big"]) else 1.0
			ko.root.scale = Vector3(csz, csz, csz)
		else:
			ko.root.visible = false
	# rope: segmented curve between the two anchors, thinner when stretched, red when about to snap
	var ax: float = p1x
	var ay: float = pf("anchorY")
	var bx: float = p2x
	var by: float = p2y + pf("anchorY2")
	var slack: float = maxf(0.0, rope_rest - rope_len)
	var sag: float = minf(5.0, sqrt(slack * (rope_rest + 1.0)) * 0.5)
	var stretch: float = maxf(0.0, rope_len - rope_rest)
	var th: float = 0.22 / (1.0 + stretch * 0.12)
	var ratio: float = rope_len / pf("snapLen")
	var rc: Color = Color("fde68a")
	if ratio > 0.6:
		rc = rc.lerp(Color("fb923c"), minf(1.0, (ratio - 0.6) / 0.25))
	if rope_warn:
		rc = Color("ef4444") if (int(floor(tm * 8.0)) % 2 == 0) else Color("ffffff")
	var px: float = ax
	var py: float = ay
	for i in range(1, ROPE_N + 1):
		var t: float = float(i) / float(ROPE_N)
		var qx: float = ax + (bx - ax) * t
		var qy: float = ay + (by - ay) * t - 4.0 * t * (1.0 - t) * sag
		var seg: MeshInstance3D = rope_segs[i - 1]
		var dxs: float = qx - px
		var dys: float = qy - py
		var sl: float = sqrt(dxs * dxs + dys * dys) + 0.02
		seg.position = Vector3((qx + px) / 2.0, (qy + py) / 2.0, 0.5)
		seg.rotation = Vector3(0.0, 0.0, atan2(dys, dxs))
		seg.scale = Vector3(sl, th, th)
		var rm: StandardMaterial3D = rope_mats[i - 1]
		rm.albedo_color = rc
		px = qx
		py = qy

func _physics_process(delta: float) -> void:
	if not built:
		return
	clock += delta
	_poll_inputs()
	var n_sub: int = clampi(int(ceil(delta / STEP)), 1, 8)
	var h: float = delta / float(n_sub)
	for i in range(n_sub):
		var act: bool = false
		if i == 0:
			if ai_role2():
				act = bool(in_b["act"])
			else:
				act = act_q
		sim_step(h, float(in_a["mx"]), float(in_a["reel"]), bool(in_a["brace"]), float(in_b["mx"]), float(in_b["my"]), act)
	act_q = false
	# P1 is a real CharacterBody3D riding the ledge floor
	p1_body.velocity = Vector3((p1x - p1_body.position.x) / maxf(delta, 0.0001), -4.0, 0.0)
	p1_body.move_and_slide()
	p1x = p1_body.position.x
	p1_body.position.z = 0.4
	_handle_events()
	var mx: float = (p1x + p2x) / 2.0
	var my: float = (0.5 + p2y) / 2.0 - 1.5
	var tx: float = clampf(mx, -12.0, 12.0)
	var ty: float = clampf(my, -8.0, 2.5)
	cam_x += (tx - cam_x) * minf(1.0, delta * 3.0)
	cam_y += (ty - cam_y) * minf(1.0, delta * 3.0)
	cam.position = Vector3(cam_x, cam_y + 1.0, 31.0)
	cam.look_at(Vector3(cam_x, cam_y, 0.0), Vector3.UP)
	_update_visuals(delta)
	_update_fx(delta)
	_update_hud()
	_tick_audio(delta)

func _exit_tree() -> void:
	if voice_player != null:
		voice_player.stop()
		voice_player.stream = null
	voice_cache.clear()
	if sfx != null and is_instance_valid(sfx):
		var spl: Variant = sfx.get("_player")
		if spl is AudioStreamPlayer:
			(spl as AudioStreamPlayer).stop()
			(spl as AudioStreamPlayer).stream = null
		sfx.set_process(false)
		sfx.free()
	for k in templates.keys():
		var t: Node = templates[k] as Node
		if t != null and is_instance_valid(t) and t.get_parent() == null:
			t.free()
	templates.clear()
	tried.clear()
	gltf_refs.clear()
	fx.clear()
	a_crit.clear()
	a_isl.clear()
	a_pads.clear()
	a_coins.clear()
	arrows.clear()
	rope_segs.clear()
	rope_mats.clear()
	cr.clear()
	coins.clear()
	pads.clear()
	events.clear()
	a_p1 = null
	a_p2 = null
	a_tree = null
	zone_mat = null
	star_tex = null
	sfx = null
	voice_player = null
	built = false
`;

function mergeParams(recipe) {
  const p = (recipe && typeof recipe === 'object' && recipe.params && typeof recipe.params === 'object') ? recipe.params : {};
  return Object.assign({}, DEFAULT_PARAMS, p);
}
function pick(recipe) {
  const r = (recipe && typeof recipe === 'object') ? recipe : {};
  const theme = Object.assign({ sky: '#38bdf8', ground: '#78716c', accent: '#f472b6' }, r.theme || {});
  const clean = function (s) { return String(s).replace(/[^A-Za-z0-9_-]/g, ''); };
  return {
    id: clean(r.id || 'bungee_rescue_crew'),
    genre: clean(r.genre || r.id || 'bungee_rescue_crew'),
    title: String(r.title || 'Canyon Bungee Rescue').replace(/[<>&]/g, ''),
    theme: theme,
    params: mergeParams(r)
  };
}
function fill(text, map) {
  let out = text;
  for (const k of Object.keys(map)) out = out.split(k).join(map[k]);
  return out;
}

export function buildPassport(recipe) {
  const r = pick(recipe);
  return {
    schema: 'wishsmith.passport_hook/1',
    game_id: r.id,
    genre: r.genre,
    mode: 'dual_loop_realtime',
    ws_port_default: 47812,
    telemetry_hz: 2,
    reflex_hz: 60,
    allowed_actions: ['move_vector', 'primary_action', 'p2_action', 'reset'],
    rollback_supported: false
  };
}

export function buildWeb(recipe) {
  const r = pick(recipe);
  const html = fill(WEB_HTML, { '__TITLE__': r.title });
  const js = fill(WEB_JS, {
    '__PARAMS__': JSON.stringify(r.params),
    '__THEME__': JSON.stringify(r.theme),
    '__ID__': r.id,
    '__GENRE__': r.genre
  });
  return { html, js };
}

export function buildGodot(recipe) {
  const r = pick(recipe);
  const gp = Object.assign({}, r.params, { theme_sky: r.theme.sky, theme_ground: r.theme.ground, theme_accent: r.theme.accent });
  const BS = String.fromCharCode(92);
  const json = JSON.stringify(gp).split(BS).join(BS + BS).split("'").join(BS + "'");
  const mainGd = fill(GD_MAIN, { '__PARAMS_JSON__': json, '__ID__': r.id });
  return { mainGd };
}
