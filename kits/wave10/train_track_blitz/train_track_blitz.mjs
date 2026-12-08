// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
// MIT License - Wishsmith
// Express Critter Rail (train_track_blitz) - dual-target co-op rail-switch rescue kit.
// P1 (track layer) runs ahead on foot: Space flips the nearest rail switch or lays a wooden bridge over a canyon gap.
// P2 (engineer) keeps pace with the locomotive: Enter = steam boost, Down + Enter = brake whistle.
// The steam train follows a shared track graph (nodes, edges, switches, gaps) automatically; stranded cows and koalas
// hop aboard at stations (only when the train is slow enough) and are delivered to the goal flagpole.
// A wrong switch (dead end) or a missing bridge derails the train. Same track data, switch logic and numbers in web and Godot.
// Exports: buildPassport(recipe), buildWeb(recipe), buildGodot(recipe). Zero imports.

const DEFAULT_ASSETS = ['vehicle_train_locomotive', 'landmark_wooden_bridge', 'anim_dairy_cow', 'anim_koala_cute', 'anim_hero_racer', 'anim_plat_spring_bounce', 'plat_goal_flagpole', 'plat_star_coin'];
const DEFAULT_THEME = { sky: '#fb923c', ground: '#b45309', accent: '#fde047' };
const DEFAULT_PARAMS = {"trainSpeed":4.6,"boostSpeed":9.2,"brakeSpeed":1.6,"accel":10,"hopSpeed":7,"boostDur":1.3,"brakeDur":2.2,"steamMax":100,"steamRegen":11,"boostCost":35,"brakeCost":22,"cabRange":9,"p1Speed":9.5,"p2Speed":8.5,"interactRange":4.2,"coinR":1.4,"lives":3,"countdown":2.5,"derailTime":2.4,"derailPenalty":200,"clearLife":1,"clearDelay":3.6,"scoreCoin":50,"scorePickup":150,"scoreDeliver":300,"scoreFlip":10,"scoreBridge":60,"scoreClear":500,"scoreTime":5,"scoreClean":300,"comboTime":4,"comboStep":3,"comboMax":5,"capacity":6,"chasmHalf":3.2,"levels":[{"name":"Sunrise Siding","time":55,"speedMul":1,"goal":6,"nodes":[[0,2],[24,2],[36,2],[60,-2],[84,-14],[86,-2],[110,4]],"edges":[[0,1,0],[1,2,1],[2,3,0],[3,4,0],[3,5,0],[5,6,0]],"want":{"3":1},"stations":[[0,0.55,"cow"],[2,0.5,"koala"],[3,0.7,"cow"],[4,0.45,"koala"],[5,0.6,"cow"]],"coins":[[7.2,2],[16.8,2],[12,-2.2],[30,2],[30,6],[43.2,0.8],[52.8,-0.8],[47.3,-4.1],[68.4,-6.2],[76.8,-10.4],[67.8,-2],[78.2,-2],[73,-6.2],[93.2,-0.2],[102.8,2.2],[97,5.1]],"p1":[4,5.5],"p2":[0.5,5.5]},{"name":"Switchback Mesa","time":70,"speedMul":1.1,"goal":13,"nodes":[[0,0],[20,0],[34,0],[56,-6],[76,6],[76,-16],[88,6],[100,-16],[118,-2],[136,-2],[160,-14],[160,2],[174,2],[196,2]],"edges":[[0,1,0],[1,2,1],[2,3,0],[3,4,0],[3,5,0],[4,6,1],[6,8,0],[5,7,0],[7,8,0],[8,9,0],[9,10,0],[9,11,0],[11,12,1],[12,13,0]],"want":{"3":1,"9":1},"stations":[[0,0.5,"cow"],[2,0.5,"koala"],[3,0.5,"cow"],[4,0.5,"koala"],[7,0.5,"cow"],[8,0.5,"koala"],[10,0.7,"cow"],[11,0.5,"koala"],[13,0.6,"cow"]],"coins":[[6,0],[14,0],[10,-4.2],[27,0],[27,4],[40.6,-1.8],[49.4,-4.2],[43.9,-7.1],[62,-2.4],[70,2.4],[63.8,3.6],[62,-9],[70,-13],[64.1,-14.8],[82,6],[82,10],[97,3.6],[109,0.4],[101.9,-2.1],[83.2,-16],[92.8,-16],[88,-11.8],[105.4,-11.8],[112.6,-6.2],[111.6,-12.3],[123.4,-2],[130.6,-2],[127,2.2],[144.4,-6.2],[152.8,-10.4],[143.2,-0.8],[152.8,0.8],[147.3,4.1],[167,2],[167,-2],[180.6,2],[189.4,2],[185,6.2]],"p1":[4,3.5],"p2":[0.5,3.5]},{"name":"Boomtown Gorge","time":80,"speedMul":1.2,"goal":17,"nodes":[[0,4],[18,4],[30,4],[50,0],[70,0],[66,-12],[82,0],[104,-6],[124,6],[124,-14],[136,6],[146,-14],[158,-2],[178,-2],[200,-12],[200,4],[212,4],[234,4]],"edges":[[0,1,0],[1,2,1],[2,3,0],[3,4,0],[3,5,0],[4,6,1],[6,7,0],[7,8,0],[7,9,0],[8,10,1],[10,12,0],[9,11,0],[11,12,0],[12,13,0],[13,14,0],[13,15,0],[15,16,1],[16,17,0]],"want":{"3":0,"7":0,"13":1},"stations":[[0,0.5,"koala"],[2,0.5,"cow"],[3,0.5,"cow"],[6,0.5,"koala"],[7,0.6,"cow"],[10,0.5,"koala"],[12,0.5,"cow"],[14,0.6,"koala"],[15,0.5,"cow"],[17,0.5,"koala"]],"coins":[[5.4,4],[12.6,4],[9,-0.2],[24,4],[24,8],[36,2.8],[44,1.2],[39.2,-2.1],[56,0],[64,0],[60,4.2],[55.6,-4.2],[61.2,-8.4],[76,0],[76,4],[88.6,-1.8],[97.4,-4.2],[91.9,-7.1],[110,-2.4],[118,2.4],[111.8,3.6],[110,-8.4],[118,-11.6],[112.4,-13.9],[130,6],[130,10],[142.6,3.6],[151.4,0.4],[145.6,-1.9],[130.6,-14],[139.4,-14],[135,-9.8],[149.6,-10.4],[154.4,-5.6],[155,-11],[164,-2],[172,-2],[168,2.2],[185.7,-5.5],[193.4,-9],[184.6,-0.2],[193.4,2.2],[187.9,5.1],[206,4],[206,0],[218.6,4],[227.4,4],[223,8.2]],"p1":[4,7.5],"p2":[0.5,7.5]},{"name":"Canyon Express","time":88,"speedMul":1.3,"goal":21,"nodes":[[0,0],[16,0],[27,0],[44,-4],[62,-4],[58,8],[72,-4],[92,4],[112,4],[104,-10],[124,4],[134,4],[152,-4],[172,-4],[168,8],[184,-4],[204,0],[216,0],[236,-6],[236,6],[252,6],[272,6]],"edges":[[0,1,0],[1,2,1],[2,3,0],[3,4,0],[3,5,0],[4,6,1],[6,7,0],[7,8,0],[7,9,0],[8,10,1],[10,11,0],[11,12,0],[12,13,0],[13,14,0],[13,15,0],[15,16,1],[16,17,0],[17,18,0],[17,19,0],[19,20,1],[20,21,0]],"want":{"3":0,"7":0,"13":1,"17":1},"stations":[[0,0.5,"cow"],[2,0.5,"koala"],[3,0.5,"cow"],[6,0.5,"koala"],[7,0.5,"cow"],[10,0.5,"koala"],[11,0.5,"cow"],[12,0.5,"koala"],[14,0.5,"cow"],[16,0.5,"koala"],[18,0.5,"cow"],[20,0.5,"koala"]],"coins":[[4.8,0],[11.2,0],[8,-4.2],[21.5,0],[21.5,4],[32.1,-1.2],[38.9,-2.8],[34.5,-6.1],[49.4,-4],[56.6,-4],[53,0.2],[48.9,0.2],[53.8,4.4],[67,-4],[67,0],[78,-1.6],[86,1.6],[83.6,-3.9],[98,4],[106,4],[102,8.2],[96.2,-0.9],[100.4,-5.8],[118,4],[118,8],[127,4],[131,4],[129,-0.2],[139.4,1.6],[146.6,-1.6],[144.7,3.8],[158,-4],[166,-4],[162,-8.2],[170.6,0.2],[169.2,4.4],[175.6,-4],[180.4,-4],[178,-8.2],[194,-2],[193.2,1.9],[207.6,0],[212.4,0],[210,-4.2],[223,-2.1],[230,-4.2],[222,1.8],[230,4.2],[227.2,-1],[244,6],[244,10],[258,6],[266,6],[262,1.8]],"p1":[4,3.5],"p2":[0.5,3.5]}]};

const WEB_HTML = String.raw`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="wishsmith-kid-safe" content="true">
<title>__TITLE__</title>
<link rel="icon" href="data:,">
<style>
html, body { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; background: #1b0f24; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; }
#stage { position: absolute; left: 50%; top: 50%; width: 1280px; height: 720px; margin: -360px 0 0 -640px; transform-origin: 50% 50%; }
#game-canvas { display: block; width: 1280px; height: 720px; background: #fb923c; }
.hud { position: absolute; box-sizing: border-box; color: #fff7ed; background: rgba(32, 12, 40, 0.74); border: 2px solid rgba(253, 224, 71, 0.6); border-radius: 12px; padding: 4px 10px; line-height: 1.25; overflow: hidden; pointer-events: none; }
#hud-tl { left: 12px; top: 8px; width: 156px; height: 84px; white-space: nowrap; }
#hud-tl .t { font-size: 14px; font-weight: 800; color: #fde047; letter-spacing: 1px; }
#hud-tl .s { font-size: 12.5px; color: #fed7aa; }
#hud-tl .lv { color: #fb7185; font-weight: 800; }
#score-box { right: 12px; top: 8px; width: 176px; height: 84px; text-align: right; border-color: rgba(253, 224, 71, 0.9); }
#score-box .n { font-size: 30px; font-weight: 800; color: #fde047; line-height: 1.35; }
#score-box .c { font-size: 12.5px; color: #67e8f9; }
#hint-box { left: 180px; right: 196px; top: 8px; height: 46px; text-align: center; pointer-events: none; }
#hint-box .a { font-size: 13.5px; font-weight: 700; color: #fef08a; }
#hint-box .b { font-size: 11.5px; color: #fed7aa; margin-top: 2px; }
#sub-box { left: 180px; right: 196px; top: 58px; height: 34px; display: flex; align-items: center; justify-content: center; text-align: center; font-size: 13.5px; font-weight: 700; color: #fff7ed; white-space: nowrap; }
#map-canvas { position: absolute; left: 12px; bottom: 10px; width: 1256px; height: 84px; border-radius: 12px; border: 2px solid rgba(253, 224, 71, 0.45); box-sizing: border-box; pointer-events: none; }
#banner { position: absolute; left: 240px; right: 240px; top: 190px; text-align: center; pointer-events: none; display: none; }
#banner .bt { font-size: 46px; font-weight: 900; color: #fde047; text-shadow: 0 3px 0 #7c2d12, 0 0 18px rgba(0, 0, 0, 0.6); letter-spacing: 2px; }
#banner .bs { margin-top: 6px; font-size: 18px; font-weight: 700; color: #fff7ed; text-shadow: 0 2px 4px rgba(0, 0, 0, 0.9); }
#pop-layer { position: absolute; left: 0; top: 0; width: 1280px; height: 720px; pointer-events: none; overflow: hidden; }
.pop { position: absolute; transform: translate(-50%, -50%); font-size: 20px; font-weight: 900; text-shadow: 0 2px 3px rgba(0, 0, 0, 0.85); white-space: nowrap; display: none; }
</style>
<script>
(function () {
  if (window.__WISHSMITH_PASSPORT__) return;
  window.__WISHSMITH_PASSPORT__ = {
    schema: 'wishsmith.passport_runtime/1', game_id: '__ID__', genre: '__GENRE__',
    getState: function () { return { score: 0, phase: 'loading', ai: true, p1: { x: 0, y: 0, z: 0 }, p2: { x: 0, y: 0, z: 0 } }; },
    sendKey: function (code, holdMs) {
      var ms = holdMs === undefined ? 120 : holdMs;
      try { window.dispatchEvent(new KeyboardEvent('keydown', { code: code, key: code, bubbles: true })); } catch (e) { }
      setTimeout(function () { try { window.dispatchEvent(new KeyboardEvent('keyup', { code: code, key: code, bubbles: true })); } catch (e) { } }, ms);
    }
  };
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
<div id="pop-layer"></div>
<div id="banner"></div>
<canvas id="map-canvas" width="1256" height="84"></canvas>
<div id="hud-tl" class="hud" data-hud="true"></div>
<div id="score-box" class="hud" data-hud="true"></div>
<div id="sub-box" class="hud" data-hud="true"></div>
<div id="hint-box" class="hud" data-hud="true"></div>
</div>
<script type="module" src="./game.js"></script>
</body>
</html>
`;

const WEB_JS = String.raw`// MIT License - Wishsmith
// Express Critter Rail - generated web game (Three.js). Fixed 1/60 s rail sim shared with the Godot build.
import * as THREE from './toybox_juice/vendor/three.module.js';
import { GLTFLoader } from './toybox_juice/vendor/GLTFLoader.js';
import * as SkeletonUtils from './toybox_juice/vendor/SkeletonUtils.js';

const RECIPE = __RECIPE_JSON__;
const P = RECIPE.params;
const TH = RECIPE.theme;
const IDS = RECIPE.pantry_assets;

// ---- input state + passport (registered synchronously, before any GLB load) ----
const held = {};
const actQ = { p1: false, p2: false, brake: false };
let aiOn = true;
function keyDown(code) {
  if (!held[code]) {
    if (code === 'Space') actQ.p1 = true;
    if (code === 'Enter') { actQ.p2 = true; actQ.brake = !!held.ArrowDown; }
  }
  held[code] = true;
}
function keyUp(code) { held[code] = false; }
function sendKey(code, holdMs) {
  const ms = holdMs === undefined ? 120 : holdMs;
  try { window.dispatchEvent(new KeyboardEvent('keydown', { code: code, key: code, bubbles: true })); } catch (e) { keyDown(code); }
  setTimeout(function () { try { window.dispatchEvent(new KeyboardEvent('keyup', { code: code, key: code, bubbles: true })); } catch (e) { keyUp(code); } }, ms);
}
function aiRoles() {
  if (!aiOn) return { r1: false, r2: false };
  return { r1: S.t - S.tin1 > 4, r2: S.t - S.tin2 > 4 };
}
function snap() {
  try {
    const tp = trainPos(); const r = aiRoles();
    return {
      phase: S.phase, level: S.lvl + 1, levels: LEVELS.length, level_name: S.L.name, score: S.score, lives: S.lives, time: Math.round(S.time * 10) / 10,
      combo: S.combo, mult: mult(), aboard: S.pass.length, delivered: S.delivered, stars: S.stars, steam: Math.round(S.steam),
      train: { x: tp.x, y: 0, z: tp.z, speed: S.speed, edge: S.trainE },
      p1: { x: S.p1.x, y: 0, z: S.p1.z }, p2: { x: S.p2.x, y: 0, z: S.p2.z },
      ai: aiOn, ai_p1: r.r1, ai_p2: r.r2, reason: S.reason
    };
  } catch (e) { return { phase: 'loading', score: 0, ai: aiOn, p1: { x: 0, y: 0, z: 0 }, p2: { x: 0, y: 0, z: 0 } }; }
}
window.__WISHSMITH_PASSPORT__ = Object.assign(window.__WISHSMITH_PASSPORT__ || {}, { schema: 'wishsmith.passport_runtime/1', game_id: RECIPE.id, genre: RECIPE.genre, getState: snap, sendKey: sendKey });

// ==SIM_BEGIN==
// ---- rail simulation core (same rules and numbers as the Godot build) ----
const DT = 1 / 60;
function buildLevel(d) {
  const L = { name: d.name, time: d.time, mul: d.speedMul || 1, goal: d.goal, nodes: [], edges: [], outs: [], want: [], stations: [], stByE: [], coins: [], inter: [], p1: d.p1, p2: d.p2 };
  d.nodes.forEach((n) => { L.nodes.push({ x: n[0], z: n[1] }); L.outs.push([]); L.want.push(0); });
  d.edges.forEach((e, i) => {
    const a = L.nodes[e[0]], b = L.nodes[e[1]];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    L.edges.push({ a: e[0], b: e[1], gap: e[2] ? 1 : 0, len: len, ux: (b.x - a.x) / len, uz: (b.z - a.z) / len });
    L.outs[e[0]].push(i);
    L.stByE.push([]);
  });
  Object.keys(d.want || {}).forEach((k) => { L.want[+k] = d.want[k]; });
  (d.stations || []).forEach((s, i) => { L.stations.push({ e: s[0], u: s[1], kind: s[2] }); L.stByE[s[0]].push(i); });
  (d.coins || []).forEach((c) => L.coins.push({ x: c[0], z: c[1] }));
  L.nodes.forEach((n, i) => { if (L.outs[i].length > 1) L.inter.push({ k: 0, node: i, e: -1, x: n.x, z: n.z }); });
  L.edges.forEach((e, i) => { if (e.gap) { const a = L.nodes[e.a]; L.inter.push({ k: 1, node: -1, e: i, x: a.x + e.ux * e.len * 0.5, z: a.z + e.uz * e.len * 0.5 }); } });
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  L.nodes.forEach((n) => { x0 = Math.min(x0, n.x); x1 = Math.max(x1, n.x); z0 = Math.min(z0, n.z); z1 = Math.max(z1, n.z); });
  L.bx0 = x0 - 6; L.bx1 = x1 + 10; L.bz0 = z0 - 7; L.bz1 = z1 + 9;
  return L;
}
const LEVELS = P.levels.map(buildLevel);
const S = { lvl: 0, L: LEVELS[0], phase: 'ready', t: 0, score: 0, lives: P.lives, time: 0, readyT: 0, clearT: 0, derailT: 0, ev: [], aiCd1: 0, aiCd2: 0, reason: '', stars: 0, tin1: 0, tin2: 0, lvlStartScore: 0, delivered: 0, lastClear: { n: 0, tb: 0, cl: 0 }, p1: { x: 0, z: 0, mv: 0, fx: 1, fz: 0 }, p2: { x: 0, z: 0, mv: 0, fx: 1, fz: 0 } };
function ev(t, a, b) { S.ev.push({ t: t, a: a === undefined ? -1 : a, b: b === undefined ? 0 : b }); }
function mult() { return Math.min(P.comboMax, 1 + Math.floor(S.combo / P.comboStep)); }
function bump() { const m0 = mult(); S.combo++; S.comboT = P.comboTime; if (mult() > m0) ev('combo', mult()); }
function startLevel(i) {
  S.lvl = i; const L = LEVELS[i]; S.L = L;
  S.sw = L.nodes.map(() => 0); S.bridged = L.edges.map(() => 0); S.stSt = L.stations.map(() => 0); S.coinOn = L.coins.map(() => 1);
  S.pass = []; S.hist = []; S.time = L.time; S.speed = 0; S.trainE = 0; S.trainS = 0; S.phase = 'ready'; S.readyT = P.countdown;
  S.steam = P.steamMax; S.boostT = 0; S.brakeT = 0; S.combo = 0; S.comboT = 0; S.lvlDerails = 0; S.derailT = 0; S.lvlStartScore = S.score; S.respawnE = 0;
  S.p1.x = L.p1[0]; S.p1.z = L.p1[1]; S.p2.x = L.p2[0]; S.p2.z = L.p2[1];
  ev('level', i);
}
function resetAll() { S.tin1 = 0; S.tin2 = 0; S.score = 0; S.lives = P.lives; S.stars = 0; S.delivered = 0; S.t = 0; startLevel(0); }
function trainPos() { const E = S.L.edges[S.trainE], a = S.L.nodes[E.a]; return { x: a.x + E.ux * S.trainS, z: a.z + E.uz * S.trainS, ux: E.ux, uz: E.uz }; }
function dist(ax, az, bx, bz) { return Math.hypot(ax - bx, az - bz); }
function movePlayer(p, c, spd, dt) {
  let l = Math.hypot(c.x, c.z); let cx = c.x, cz = c.z;
  if (l > 1) { cx /= l; cz /= l; }
  p.mv = l > 0.1 ? 1 : 0;
  if (p.mv) { p.fx = cx; p.fz = cz; }
  p.x = Math.min(S.L.bx1, Math.max(S.L.bx0, p.x + cx * spd * dt));
  p.z = Math.min(S.L.bz1, Math.max(S.L.bz0, p.z + cz * spd * dt));
}
function interact() {
  const L = S.L; let best = -1, bd = 1e9;
  L.inter.forEach((it, i) => {
    if (it.k === 1 && S.bridged[it.e]) return;
    const d = dist(S.p1.x, S.p1.z, it.x, it.z);
    if (d <= P.interactRange && d < bd) { bd = d; best = i; }
  });
  if (best < 0) { ev('nothing'); return; }
  const it = L.inter[best];
  if (it.k === 0) { S.sw[it.node] = (S.sw[it.node] + 1) % L.outs[it.node].length; S.score += P.scoreFlip; ev('flip', it.node); }
  else { S.bridged[it.e] = 1; S.score += P.scoreBridge; ev('lay', it.e); }
}
function derail(reason) {
  const L = S.L; S.phase = 'derail'; S.derailT = 0; S.reason = reason; S.lives--; S.lvlDerails++; S.combo = 0; S.comboT = 0;
  S.score = Math.max(0, S.score - P.derailPenalty); S.speed = 0; S.boostT = 0; S.brakeT = 0;
  if (reason === 'NO BRIDGE') { S.respawnE = S.trainE; }
  else {
    let c = S.trainE; const h = S.hist.slice();
    while (L.outs[L.edges[c].a].length < 2 && h.length > 0) c = h.pop();
    if (L.outs[L.edges[c].a].length >= 2 && h.length > 0) c = h.pop();
    S.respawnE = c; S.hist = h;
  }
  ev('derail');
}
function arrive(n) {
  const L = S.L;
  if (n === L.goal) { clearLevel(); return; }
  const o = L.outs[n];
  if (o.length === 0) { derail('END OF LINE'); return; }
  const ne = o.length === 1 ? o[0] : o[S.sw[n] % o.length];
  if (L.edges[ne].gap && !S.bridged[ne]) { derail('NO BRIDGE'); return; }
  S.hist.push(S.trainE); S.trainE = ne; S.trainS = 0;
}
function passStation(i) {
  if (S.stSt[i] !== 0) return;
  if (S.speed > P.hopSpeed) { S.stSt[i] = 2; ev('miss', i); return; }
  if (S.pass.length >= P.capacity) { S.stSt[i] = 2; ev('full', i); return; }
  S.stSt[i] = 1; S.pass.push(i); bump(); S.score += P.scorePickup * mult(); ev('pickup', i);
}
function advance(d) {
  const E = S.L.edges[S.trainE]; const s0 = S.trainS; S.trainS += d;
  S.L.stByE[S.trainE].forEach((i) => { const us = S.L.stations[i].u * E.len; if (us > s0 && us <= S.trainS) passStation(i); });
}
function clearLevel() {
  const n = S.pass.length; S.phase = 'clear'; S.clearT = 0; S.delivered += n;
  const tb = Math.floor(S.time) * P.scoreTime, cl = S.lvlDerails === 0 ? P.scoreClean : 0;
  S.score += n * P.scoreDeliver + P.scoreClear + tb + cl;
  const st = 1 + (S.lvlDerails === 0 ? 1 : 0) + (S.time >= S.L.time * 0.3 ? 1 : 0); S.stars += st;
  S.lastClear = { n: n, tb: tb, cl: cl, st: st }; S.speed = 0;
  ev('clear', n, st);
}
function nextLevel() {
  if (S.lvl + 1 >= LEVELS.length) { S.phase = 'win'; ev('win'); return; }
  S.lives = Math.min(P.lives, S.lives + P.clearLife); S.pass = [];
  startLevel(S.lvl + 1);
}
function stepSim(dt, c1, c2) {
  S.t += dt; if (S.aiCd1 > 0) S.aiCd1 -= dt; if (S.aiCd2 > 0) S.aiCd2 -= dt;
  const L = S.L;
  movePlayer(S.p1, c1, P.p1Speed, dt); movePlayer(S.p2, c2, P.p2Speed, dt);
  if (S.phase === 'win' || S.phase === 'lose') {
    if (c1.act || c2.act) { if (S.phase === 'win') resetAll(); else { S.lives = P.lives; S.score = S.lvlStartScore; startLevel(S.lvl); } }
    return;
  }
  if (c1.act) interact();
  if (S.phase === 'ready') { S.readyT -= dt; if (S.readyT <= 0) { S.phase = 'play'; ev('go'); } return; }
  if (S.phase === 'clear') { S.clearT += dt; if (S.clearT >= P.clearDelay) nextLevel(); return; }
  S.time -= dt; if (S.time <= 0) { S.time = 0; S.reason = 'TIME UP'; S.phase = 'lose'; ev('lose'); return; }
  if (S.comboT > 0) { S.comboT -= dt; if (S.comboT <= 0) S.combo = 0; }
  S.steam = Math.min(P.steamMax, S.steam + P.steamRegen * dt);
  if (S.boostT > 0) S.boostT -= dt; if (S.brakeT > 0) S.brakeT -= dt;
  if (S.phase === 'derail') {
    S.derailT += dt;
    if (S.derailT >= P.derailTime) {
      if (S.lives <= 0) { S.phase = 'lose'; ev('lose'); return; }
      S.phase = 'play'; S.trainE = S.respawnE; S.trainS = 0; S.speed = 0; ev('respawn');
    }
  } else {
    const tp = trainPos();
    if (c2.act) {
      if (dist(S.p2.x, S.p2.z, tp.x, tp.z) > P.cabRange) ev('toofar');
      else if (c2.brake) { if (S.steam >= P.brakeCost) { S.steam -= P.brakeCost; S.brakeT = P.brakeDur; S.boostT = 0; ev('brake'); } else ev('nosteam'); }
      else if (S.steam >= P.boostCost) { S.steam -= P.boostCost; S.boostT = P.boostDur; S.brakeT = 0; ev('boost'); } else ev('nosteam');
    }
    const base = P.trainSpeed * L.mul;
    const tgt = S.brakeT > 0 ? P.brakeSpeed : (S.boostT > 0 ? P.boostSpeed * L.mul : base);
    const da = P.accel * dt; S.speed += Math.max(-da, Math.min(da, tgt - S.speed));
    let rem = S.speed * dt;
    for (let g = 0; g < 8 && rem > 0 && S.phase === 'play'; g++) {
      const seg = L.edges[S.trainE].len - S.trainS;
      if (rem < seg) { advance(rem); rem = 0; }
      else { advance(seg); rem -= seg; arrive(L.edges[S.trainE].b); }
    }
  }
  if (S.phase === 'play' || S.phase === 'derail') {
    const tp2 = trainPos();
    L.coins.forEach((c, i) => {
      if (!S.coinOn[i]) return;
      let who = -1;
      if (dist(S.p1.x, S.p1.z, c.x, c.z) < P.coinR) who = 1; else if (dist(S.p2.x, S.p2.z, c.x, c.z) < P.coinR) who = 2; else if (S.phase === 'play' && dist(tp2.x, tp2.z, c.x, c.z) < P.coinR + 0.4) who = 0;
      if (who >= 0) { S.coinOn[i] = 0; bump(); S.score += P.scoreCoin * mult(); ev('coin', i, who); }
    });
  }
}
// path look-ahead along the wanted route: first pending need (flip switch / lay bridge) and next waiting station
function lookAhead(maxD) {
  const L = S.L; let e = S.trainE, dStart = -S.trainS, stD = 1e9;
  for (let g = 0; g < 40 && dStart < maxD; g++) {
    const E = L.edges[e];
    L.stByE[e].forEach((si) => { if (S.stSt[si] === 0) { const dd = dStart + E.len * L.stations[si].u; if (dd >= 0 && dd < stD) stD = dd; } });
    const dEnd = dStart + E.len, n = E.b;
    if (n === L.goal) break;
    const o = L.outs[n]; if (o.length === 0) break;
    let ne;
    if (o.length > 1) {
      const w = L.want[n];
      if (S.sw[n] !== w) return { need: { k: 0, x: L.nodes[n].x, z: L.nodes[n].z, dist: dEnd, id: n }, stD: stD };
      ne = o[w];
    } else ne = o[0];
    const NE = L.edges[ne];
    if (NE.gap && !S.bridged[ne]) { const a = L.nodes[NE.a]; return { need: { k: 1, x: a.x + NE.ux * NE.len * 0.5, z: a.z + NE.uz * NE.len * 0.5, dist: dEnd, id: ne }, stD: stD }; }
    e = ne; dStart = dEnd;
  }
  return { need: null, stD: stD };
}
function steerTo(c, p, tx, tz, stop) {
  const d = dist(p.x, p.z, tx, tz);
  if (d > stop) { c.x = (tx - p.x) / d; c.z = (tz - p.z) / d; }
  return d;
}
function aiP1() {
  const c = { x: 0, z: 0, act: false, brake: false }; const la = lookAhead(140); const tp = trainPos();
  if (la.need) {
    const d = steerTo(c, S.p1, la.need.x, la.need.z, 0.5);
    if (d <= P.interactRange * 0.7 && S.aiCd1 <= 0 && S.phase !== 'clear') { c.act = true; S.aiCd1 = 0.3; }
  } else steerTo(c, S.p1, tp.x + tp.ux * 9, tp.z + tp.uz * 9 + 2.5, 1.0);
  return c;
}
function aiP2() {
  const c = { x: 0, z: 0, act: false, brake: false }; const tp = trainPos(); const la = lookAhead(70);
  let tx = tp.x - 1.5, tz = tp.z + 3.4, bd = 1e9;
  S.L.coins.forEach((k, i) => {
    if (!S.coinOn[i]) return;
    const dt2 = dist(k.x, k.z, tp.x, tp.z), dp = dist(k.x, k.z, S.p2.x, S.p2.z);
    if (dt2 <= P.cabRange * 0.8 && dp < bd) { bd = dp; tx = k.x; tz = k.z; }
  });
  steerTo(c, S.p2, tx, tz, 0.5);
  if (S.phase === 'play' && S.aiCd2 <= 0 && dist(S.p2.x, S.p2.z, tp.x, tp.z) <= P.cabRange * 0.9) {
    const nd = la.need;
    if (nd && S.brakeT <= 0 && S.steam >= P.brakeCost) {
      const tT = nd.dist / Math.max(S.speed, 2), tP = Math.max(0, dist(S.p1.x, S.p1.z, nd.x, nd.z) - P.interactRange * 0.7) / P.p1Speed;
      if (tT < 6 && tP + 0.9 > tT) { c.act = true; c.brake = true; S.aiCd2 = 0.6; }
    }
    if (!c.act && (!nd || nd.dist > 34) && la.stD > 20 && S.boostT <= 0 && S.brakeT <= 0 && S.steam >= P.boostCost + 5) { c.act = true; S.aiCd2 = 0.6; }
  }
  return c;
}
// ==SIM_END==

// ---- renderer, lights, sky ----
const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.setSize(1280, 720, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, 1280 / 720, 0.5, 800);
const cSky = new THREE.Color(TH.sky), cGround = new THREE.Color(TH.ground), cAccent = new THREE.Color(TH.accent);
scene.background = cSky.clone();
scene.fog = new THREE.Fog(cSky.clone().lerp(new THREE.Color('#ffe4c4'), 0.35), 80, 260);
const hemi = new THREE.HemisphereLight(0x9cc7ff, 0x8a4a18, 0.95);
scene.add(hemi);
const keyL = new THREE.DirectionalLight(0xffd7a0, 2.5);
keyL.castShadow = true; keyL.shadow.mapSize.set(2048, 2048); keyL.shadow.bias = -0.0006;
Object.assign(keyL.shadow.camera, { left: -38, right: 38, top: 32, bottom: -32, near: 1, far: 160 });
scene.add(keyL); scene.add(keyL.target);
const rimL = new THREE.DirectionalLight(0xff8a3d, 1.5);
scene.add(rimL); scene.add(rimL.target);
const skyGeo = new THREE.SphereGeometry(500, 32, 18);
{
  const pos = skyGeo.attributes.position, cols = [];
  const hz = new THREE.Color('#fdba74'), mid = new THREE.Color('#ec6a8c'), top = new THREE.Color('#4b3a92'), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getY(i) / 500;
    if (t < 0.02) c.copy(hz); else if (t < 0.4) c.copy(hz).lerp(mid, t / 0.4); else c.copy(mid).lerp(top, Math.min(1, (t - 0.4) / 0.6));
    cols.push(c.r, c.g, c.b);
  }
  skyGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
}
const sky = new THREE.Mesh(skyGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
scene.add(sky);
function glowTexture(rays) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const g = cv.getContext('2d'); const gr = g.createRadialGradient(64, 64, 2, 64, 64, 62);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,240,190,0.85)'); gr.addColorStop(1, 'rgba(255,200,120,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  if (rays) {
    g.translate(64, 64); g.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.beginPath(); g.moveTo(0, -4); g.lineTo(60, 0); g.lineTo(0, 4); g.closePath(); g.fill(); }
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const texGlow = glowTexture(false), texStar = glowTexture(true);
const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: texGlow, color: 0xfff1c0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
sun.scale.set(190, 190, 1); sun.position.set(-140, 60, -400); sky.add(sun);

// ---- helpers: materials, procedural fallback meshes ----
const MAT = {};
const mat = (k, c, r, m) => MAT[k] || (MAT[k] = new THREE.MeshStandardMaterial({ color: c, roughness: r === undefined ? 0.7 : r, metalness: m || 0 }));
const mWood = mat('wood', 0x7a4a22), mWood2 = mat('wood2', 0xb9824a), mSteel = mat('steel', 0xcfd6dd, 0.35, 0.7), mDim = mat('dim', 0x6b5545, 0.8, 0.2);
const mRed = mat('red', 0xc2331f, 0.5), mDark = mat('dark', 0x2b2622, 0.6, 0.3), mWhite = mat('white', 0xf5f0e8, 0.8), mBlack = mat('black', 0x1c1c1f, 0.8);
const mGold = new THREE.MeshStandardMaterial({ color: cAccent, roughness: 0.3, metalness: 0.6, emissive: cAccent, emissiveIntensity: 0.35 }); MAT.gold = mGold;
function bx(w, h, d, m, x, y, z) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x || 0, y || 0, z || 0); o.castShadow = true; return o; }
function cy(r, h, m, x, y, z, rz) { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 14), m); o.position.set(x || 0, y || 0, z || 0); if (rz) o.rotation.z = rz; o.castShadow = true; return o; }
function procLocoBody() {
  const g = new THREE.Group();
  g.add(cy(0.5, 1.7, mRed, 0.35, 1.1, 0, Math.PI / 2)); g.add(bx(0.9, 1.2, 1.15, mRed, -0.75, 1.15, 0)); g.add(bx(1.05, 0.12, 1.3, mDark, -0.75, 1.8, 0));
  return g;
}
function procChassis() {
  const g = new THREE.Group();
  g.add(bx(4.6, 0.4, 1.5, mDark, 0.2, 0.5, 0)); g.add(cy(0.2, 0.9, mDark, 1.55, 1.15, 0)); g.add(cy(0.3, 0.2, mDark, 1.55, 1.65, 0));
  const cw = bx(0.9, 0.35, 1.5, mRed, 2.65, 0.35, 0); cw.rotation.z = -0.35; g.add(cw);
  [-1.4, -0.4, 0.6, 1.6].forEach((x) => { g.add(cy(0.36, 0.14, mSteel, x, 0.36, 0.78, Math.PI / 2)); g.add(cy(0.36, 0.14, mSteel, x, 0.36, -0.78, Math.PI / 2)); });
  return g;
}
function procTender() { const g = new THREE.Group(); g.add(bx(1.7, 0.7, 1.15, mDark, 0, 0.7, 0)); g.add(bx(1.5, 0.15, 1.0, mat('coal', 0x15151a), 0, 1.1, 0)); [-0.5, 0.5].forEach((x) => { g.add(cy(0.28, 0.14, mSteel, x, 0.3, 0.6, Math.PI / 2)); g.add(cy(0.28, 0.14, mSteel, x, 0.3, -0.6, Math.PI / 2)); }); return g; }
function procCritter(kind) {
  const g = new THREE.Group();
  if (kind === 'cow') {
    g.add(bx(0.9, 0.5, 0.45, mWhite, 0, 0.55, 0)); g.add(bx(0.32, 0.32, 0.34, mWhite, 0.55, 0.78, 0)); g.add(bx(0.28, 0.22, 0.38, mat('pink', 0xf3b3b3), 0.74, 0.7, 0));
    g.add(bx(0.3, 0.25, 0.47, mBlack, -0.15, 0.62, 0)); [-0.3, 0.3].forEach((x) => [-0.15, 0.15].forEach((z) => g.add(bx(0.1, 0.35, 0.1, mWhite, x, 0.17, z))));
  } else {
    const gm = mat('koala', 0x8b8f99, 0.9);
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), gm)).position.set(0, 0.42, 0);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), gm); hd.position.set(0.1, 0.85, 0); g.add(hd);
    [-0.2, 0.2].forEach((z) => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), mat('koalaE', 0xc9ced6)); e.position.set(0.08, 1.0, z); g.add(e); });
    g.add(bx(0.12, 0.1, 0.1, mBlack, 0.34, 0.82, 0));
  }
  return g;
}
function procHero(tint) {
  const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: tint, roughness: 0.55 });
  const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.7, 4, 10), m); b.position.y = 0.75; b.castShadow = true; g.add(b);
  const h = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), mat('skin', 0xf2c9a0)); h.position.y = 1.5; h.castShadow = true; g.add(h);
  g.add(bx(0.5, 0.14, 0.5, m, 0, 1.75, 0)); return g;
}
function procPad() { const g = new THREE.Group(); g.add(cy(0.6, 0.22, mDark, 0, 0.11, 0)); const t = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.09, 8, 16), mat('padc', 0xe11d48, 0.4)); t.rotation.x = Math.PI / 2; t.position.y = 0.35; g.add(t); g.add(cy(0.5, 0.1, mat('padt', 0xfacc15, 0.4), 0, 0.6, 0)); return g; }
function procFlag() { const g = new THREE.Group(); g.add(cy(0.07, 3.2, mSteel, 0, 1.6, 0)); g.add(bx(1.3, 0.8, 0.05, mat('flagc', 0xef4444), 0.7, 2.8, 0)); g.add(bx(1.6, 0.22, 1.0, mWood2, 0, 0.11, 0)); return g; }
function procCoin() { const o = cy(0.38, 0.1, mGold, 0, 0, 0); o.rotation.x = Math.PI / 2; const g = new THREE.Group(); g.add(o); return g; }
function procBridge(w) { const g = new THREE.Group(); g.add(bx(w, 0.14, 2.0, mWood2, 0, 0, 0)); g.add(bx(w, 0.35, 0.1, mWood, 0, 0.3, 1.0)); g.add(bx(w, 0.35, 0.1, mWood, 0, 0.3, -1.0)); return g; }
function disposeTree(o) {
  o.traverse((n) => {
    if (n.geometry && !n.geometry.userData.keep) n.geometry.dispose();
    const ms = n.material ? (Array.isArray(n.material) ? n.material : [n.material]) : [];
    ms.forEach((m) => { if (!m.userData.keep && Object.values(MAT).indexOf(m) < 0) m.dispose(); });
  });
}

// ---- pantry GLB loading (async, per-asset try/catch) + holders ----
const tpl = {}; let live = [];
const gltf = new GLTFLoader();
function onLoaded(id, g) {
  g.scene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(g.scene, true);
  if (box.isEmpty()) return;
  tpl[id] = { scene: g.scene, anims: g.animations || [], min: box.min.clone(), max: box.max.clone() };
  live.forEach((h) => { if (h.id === id) attach(h); });
}
IDS.forEach(async (id) => { try { const g = await gltf.loadAsync('./assets/' + id + '.glb'); onLoaded(id, g); } catch (e) { /* procedural fallback stays */ } });
function mkHolder(id, opts, proc) {
  const g = new THREE.Group(); if (proc) g.add(proc);
  const h = { g: g, id: id, o: opts || {}, proc: proc || null, model: null, mixer: null, acts: {}, cur: '', alive: true };
  live.push(h); if (tpl[id]) attach(h);
  return h;
}
function attach(h) {
  const T = tpl[h.id]; if (!T || h.model) return;
  try {
    const obj = SkeletonUtils.clone(T.scene); const o = h.o;
    const sz = T.max.clone().sub(T.min);
    const s = o.h ? o.h / Math.max(0.01, sz.y) : (o.w ? o.w / Math.max(0.01, sz.x) : 1);
    const sy = o.sy || 1; obj.scale.set(s, s * sy, s);
    obj.position.set(-(T.min.x + T.max.x) * 0.5 * s, -T.min.y * s * sy, -(T.min.z + T.max.z) * 0.5 * s);
    const wrap = new THREE.Group(); wrap.add(obj); wrap.rotation.y = o.yaw || 0;
    obj.traverse((n) => {
      if (!n.isMesh) return;
      n.castShadow = true; n.frustumCulled = false;
      if (o.tint) { const mm = (Array.isArray(n.material) ? n.material : [n.material]).map((m) => { const c = m.clone(); c.color.multiply(o.tint); return c; }); n.material = Array.isArray(n.material) ? mm : mm[0]; }
    });
    if (h.proc) { h.g.remove(h.proc); disposeTree(h.proc); h.proc = null; }
    h.g.add(wrap); h.model = wrap;
    if (T.anims.length) {
      h.mixer = new THREE.AnimationMixer(obj);
      T.anims.forEach((c) => { h.acts[c.name.toLowerCase()] = h.mixer.clipAction(c); });
      play(h, ['idle']);
    }
  } catch (e) { /* keep fallback */ }
}
function play(h, names, speed) {
  if (!h.mixer) return;
  const ks = Object.keys(h.acts); let k = null;
  for (let i = 0; i < names.length && !k; i++) k = ks.find((x) => x === names[i]) || ks.find((x) => x.indexOf(names[i]) >= 0) || null;
  if (!k) return;
  if (speed !== undefined) h.acts[k].timeScale = speed;
  if (h.cur === k) return;
  const nx = h.acts[k]; nx.reset().fadeIn(0.18).play();
  if (h.cur && h.acts[h.cur]) h.acts[h.cur].fadeOut(0.18);
  h.cur = k;
}
function once(h, name, back) {
  if (!h.mixer) return; const k = Object.keys(h.acts).find((x) => x.indexOf(name) >= 0); if (!k) return;
  const a = h.acts[k]; a.reset(); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = false; a.play(); h.cur = ''; h.backAt = performance.now() + 700; h.back = back || 'idle';
}

// ---- VFX: additive starburst + shockwave ring + sparks (pooled), steam puffs, popups ----
const fxPool = [];
const ringGeo = new THREE.RingGeometry(0.92, 1, 48); ringGeo.userData.keep = true;
const sparkGeo = new THREE.PlaneGeometry(1, 1); sparkGeo.userData.keep = true;
function fxGet(kind) {
  for (let i = 0; i < fxPool.length; i++) if (!fxPool[i].on && fxPool[i].kind === kind) return fxPool[i];
  let o;
  if (kind === 'ring') { o = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); o.rotation.x = -Math.PI / 2; }
  else o = new THREE.Sprite(new THREE.SpriteMaterial({ map: kind === 'star' ? texStar : texGlow, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  o.visible = false; scene.add(o);
  const f = { kind: kind, o: o, on: false, t: 0, life: 1, size: 1, vx: 0, vy: 0, vz: 0 }; fxPool.push(f); return f;
}
function fxStart(f, x, y, z, color, size, life, vx, vy, vz) {
  f.on = true; f.t = 0; f.life = life; f.size = size; f.vx = vx || 0; f.vy = vy || 0; f.vz = vz || 0;
  f.o.position.set(x, y, z); f.o.material.color.set(color); f.o.visible = true;
}
function burst(x, y, z, color, size) {
  const s = size || 1;
  fxStart(fxGet('star'), x, y + 0.5, z, color, 3.2 * s, 0.55);
  fxStart(fxGet('ring'), x, y + 0.1, z, color, 4.5 * s, 0.6);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + x; fxStart(fxGet('glow'), x, y + 0.6, z, color, 0.5 * s, 0.7, Math.cos(a) * 4 * s, 3.5 * s, Math.sin(a) * 4 * s); }
}
function fxUpdate(dt) {
  fxPool.forEach((f) => {
    if (!f.on) return;
    f.t += dt; const u = f.t / f.life;
    if (u >= 1) { f.on = false; f.o.visible = false; return; }
    if (f.kind === 'ring') { const r = f.size * (1 - Math.pow(1 - u, 2)); f.o.scale.set(r, r, 1); f.o.material.opacity = 1 - u; }
    else if (f.kind === 'star') { const r = f.size * (0.5 + u); f.o.scale.set(r, r, 1); f.o.material.opacity = 1 - u; f.o.material.rotation = u * 1.6; }
    else { f.o.position.x += f.vx * dt; f.o.position.y += f.vy * dt; f.o.position.z += f.vz * dt; f.vy -= 9 * dt; f.o.scale.set(f.size * (1 - u * 0.6), f.size * (1 - u * 0.6), 1); f.o.material.opacity = 1 - u; }
  });
}
const puffTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'); const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv); })();
const puffs = []; let puffT = 0;
function emitPuff(x, y, z, big) {
  let p = puffs.find((q) => !q.on);
  if (!p) { if (puffs.length >= 36) return; p = { on: false, o: new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, color: 0xffffff, transparent: true, depthWrite: false })), t: 0 }; p.o.visible = false; scene.add(p.o); puffs.push(p); }
  p.on = true; p.t = 0; p.big = big ? 1.6 : 1; p.o.position.set(x, y, z); p.o.visible = true;
}
function puffUpdate(dt) { puffs.forEach((p) => { if (!p.on) return; p.t += dt; const u = p.t / 1.1; if (u >= 1) { p.on = false; p.o.visible = false; return; } p.o.position.y += dt * 1.6; p.o.position.x -= dt * 0.4; const s = (0.6 + u * 1.8) * p.big; p.o.scale.set(s, s, 1); p.o.material.opacity = 0.7 * (1 - u); }); }
const popLayer = document.getElementById('pop-layer'); const pops = [];
function pop(x, y, z, text, color) {
  if (!popLayer) return;
  let p = pops.find((q) => !q.on);
  if (!p) { if (pops.length >= 14) return; const el = document.createElement('div'); el.className = 'pop'; popLayer.appendChild(el); p = { on: false, el: el, t: 0, v: new THREE.Vector3() }; pops.push(p); }
  p.on = true; p.t = 0; p.v.set(x, y, z); p.el.textContent = text; p.el.style.color = color || '#fde047'; p.el.style.display = 'block';
}
function popUpdate(dt) {
  const v = new THREE.Vector3();
  pops.forEach((p) => {
    if (!p.on) return; p.t += dt; if (p.t > 1.3) { p.on = false; p.el.style.display = 'none'; return; }
    v.copy(p.v); v.y += p.t * 1.6; v.project(camera);
    p.el.style.left = ((v.x * 0.5 + 0.5) * 1280) + 'px'; p.el.style.top = ((-v.y * 0.5 + 0.5) * 720) + 'px'; p.el.style.opacity = String(Math.min(1, 2.2 - p.t * 1.6));
  });
}

// ---- audio: voice clips + procedural SFX ----
let lastVoice = 0;
function voice(id) { try { const a = new Audio('./voices/opus/' + id + '.ogg'); a.volume = 0.8; a.play().catch(() => {}); } catch (e) { /* ignore */ } }
function say(id) { const t = performance.now(); if (t - lastVoice > 2600) { lastVoice = t; voice(id); } }
let ac = null;
function audioInit() { if (ac) return; try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; } }
function tone(f, d, type, vol, slide, delay) {
  if (!ac) return;
  try {
    const t0 = ac.currentTime + (delay || 0); const o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(f, t0); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t0 + d);
    g.gain.setValueAtTime(vol || 0.08, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    o.connect(g); g.connect(ac.destination); o.start(t0); o.stop(t0 + d + 0.02);
  } catch (e) { /* ignore */ }
}
function sfx(k) {
  switch (k) {
    case 'flip': tone(330, 0.07, 'square', 0.08); tone(520, 0.09, 'square', 0.08, 0, 0.06); break;
    case 'lay': tone(180, 0.08, 'triangle', 0.14); tone(240, 0.08, 'triangle', 0.14, 0, 0.08); tone(360, 0.12, 'triangle', 0.14, 0, 0.16); break;
    case 'pickup': tone(520, 0.08, 'square', 0.08); tone(780, 0.14, 'square', 0.08, 120, 0.07); break;
    case 'coin': tone(880, 0.06, 'square', 0.06); tone(1320, 0.1, 'square', 0.06, 0, 0.05); break;
    case 'boost': tone(150, 0.5, 'sawtooth', 0.09, 500); break;
    case 'brake': tone(700, 0.35, 'sine', 0.1, -300); tone(520, 0.35, 'sine', 0.08, -200, 0.05); break;
    case 'derail': tone(160, 0.5, 'sawtooth', 0.14, -120); tone(90, 0.6, 'square', 0.1, -50, 0.1); break;
    case 'clear': [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, 'triangle', 0.12, 0, i * 0.11)); break;
    case 'lose': [392, 330, 262, 196].forEach((f, i) => tone(f, 0.22, 'triangle', 0.12, 0, i * 0.16)); break;
    case 'go': tone(660, 0.16, 'square', 0.09); tone(990, 0.22, 'square', 0.09, 0, 0.15); break;
    case 'bump': tone(120, 0.12, 'sawtooth', 0.1); break;
    default: tone(300, 0.04, 'square', 0.04);
  }
}
['keydown', 'pointerdown', 'touchstart'].forEach((n) => window.addEventListener(n, audioInit, { passive: true }));

// ---- world (rebuilt per level) ----
let W = null, WD = null;
const mulberry = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const yawOf = (ux, uz) => Math.atan2(-uz, ux);
function inChasm(L, x, z) {
  for (let i = 0; i < L.edges.length; i++) {
    const E = L.edges[i]; if (!E.gap) continue; const a = L.nodes[E.a];
    const rx = x - a.x, rz = z - a.z, al = rx * E.ux + rz * E.uz, la = -rx * E.uz + rz * E.ux;
    if (al > 0.8 && al < E.len - 0.8 && Math.abs(la) < P.chasmHalf) return true;
  }
  return false;
}
function overChasm(x, z) { const L = S.L; for (let i = 0; i < L.edges.length; i++) { const E = L.edges[i]; if (!E.gap) continue; const a = L.nodes[E.a]; const rx = x - a.x, rz = z - a.z, al = rx * E.ux + rz * E.uz, la = -rx * E.uz + rz * E.ux; if (al > 0.2 && al < E.len - 0.2 && Math.abs(la) < P.chasmHalf + 1.2) return true; } return false; }
function ptOn(L, e, u, lat) { const E = L.edges[e], a = L.nodes[E.a]; return { x: a.x + E.ux * E.len * u - E.uz * lat, z: a.z + E.uz * E.len * u + E.ux * lat }; }
function addH(h, x, y, z) { h.g.position.set(x, y, z); W.add(h.g); WD.holders.push(h); return h; }
function tieMesh(len, m, spacing) {
  const n = Math.max(1, Math.floor(len / spacing)); const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 0.1, 1.7), m, n); const d = new THREE.Matrix4();
  for (let i = 0; i < n; i++) { d.makeTranslation((i + 0.5) * len / n, 0.05, 0); im.setMatrixAt(i, d); }
  im.receiveShadow = true; return im;
}
function buildWorld() {
  if (W) { scene.remove(W); disposeTree(W); WD.holders.forEach((h) => { h.alive = false; if (h.mixer) h.mixer.stopAllAction(); }); live = live.filter((h) => h.alive); }
  const L = S.L; W = new THREE.Group(); scene.add(W);
  WD = { holders: [], rails: [], gapG: [], bridgeG: [], bridgeT: [], swObj: [], crit: [], coin: [], goal: null };
  // ground tiles with canyon holes
  const T = 2, x0 = Math.floor((L.bx0 - 18) / T) * T, x1 = L.bx1 + 40, z0 = Math.floor((L.bz0 - 16) / T) * T, z1 = L.bz1 + 26;
  const pts = [];
  for (let x = x0 + 1; x < x1; x += T) for (let z = z0 + 1; z < z1; z += T) if (!inChasm(L, x, z)) pts.push(x, z);
  const tg = new THREE.BoxGeometry(T, 5, T); tg.translate(0, -2.5, 0);
  { const p = tg.attributes.position, cl = []; for (let i = 0; i < p.count; i++) { const k = 0.28 + 0.72 * Math.min(1, (p.getY(i) + 5) / 5); cl.push(k, k * 0.96, k * 0.92); } tg.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); }
  const tm = new THREE.InstancedMesh(tg, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, vertexColors: true }), pts.length / 2);
  const dm = new THREE.Matrix4(), cc = new THREE.Color();
  for (let i = 0; i < pts.length / 2; i++) {
    dm.makeTranslation(pts[i * 2], 0, pts[i * 2 + 1]); tm.setMatrixAt(i, dm);
    const hsh = ((Math.floor(pts[i * 2]) * 73 + Math.floor(pts[i * 2 + 1]) * 131) & 15) / 15;
    cc.copy(cGround).multiplyScalar(0.93 + hsh * 0.14); tm.setColorAt(i, cc);
  }
  tm.receiveShadow = true; W.add(tm);
  const river = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 + 40, z1 - z0 + 40), new THREE.MeshStandardMaterial({ color: 0x2aa3c9, roughness: 0.25, metalness: 0.2, emissive: 0x0e5a7a, emissiveIntensity: 0.9 }));
  river.rotation.x = -Math.PI / 2; river.position.set((x0 + x1) / 2, -5.2, (z0 + z1) / 2); W.add(river);
  // rails, ties, bridges, beacons
  L.edges.forEach((E, i) => {
    const a = L.nodes[E.a]; const g = new THREE.Group(); g.position.set(a.x, 0, a.z); g.rotation.y = yawOf(E.ux, E.uz); W.add(g);
    const mk = (parent) => {
      const ties = tieMesh(E.len, E.gap ? mWood2 : mWood, 0.9); parent.add(ties);
      const rs = [-0.6, 0.6].map((z) => { const r = new THREE.Mesh(new THREE.BoxGeometry(E.len, 0.12, 0.12), mSteel); r.position.set(E.len / 2, 0.16, z); r.castShadow = true; parent.add(r); return r; });
      return rs;
    };
    if (!E.gap) { const ballast = new THREE.Mesh(new THREE.BoxGeometry(E.len, 0.06, 2.0), mat('ballast', 0x8a5a2b, 1)); ballast.position.set(E.len / 2, 0.03, 0); ballast.receiveShadow = true; g.add(ballast); WD.rails[i] = mk(g); }
    else {
      WD.rails[i] = [];
      const bg = new THREE.Group(); const nseg = Math.max(2, Math.round(E.len / 2.2)), sw = E.len / nseg;
      const deck = new THREE.Mesh(new THREE.BoxGeometry(E.len, 0.12, 2.0), mWood2); deck.position.set(E.len / 2, 0.0, 0); deck.castShadow = true; bg.add(deck);
      mk(bg);
      for (let k = 0; k < nseg; k++) { const h = mkHolder('landmark_wooden_bridge', { w: sw * 0.95, sy: 0.55 }, procBridge(sw)); h.g.position.set((k + 0.5) * sw, 0.05, 0); WD.holders.push(h); bg.add(h.g); }
      bg.visible = false; g.add(bg); WD.bridgeG[i] = bg; WD.bridgeT[i] = 0;
      const gg = new THREE.Group(); const gm = new THREE.Mesh(new THREE.PlaneGeometry(E.len, 1.8), new THREE.MeshBasicMaterial({ color: cAccent, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      gm.rotation.x = -Math.PI / 2; gm.position.set(E.len / 2, 0.2, 0); gg.add(gm);
      const pole = cy(0.08, 2.6, mGold, E.len / 2, 1.3, 2.4); gg.add(pole); const sign = bx(1.1, 0.75, 0.1, mGold, E.len / 2, 2.8, 2.4); gg.add(sign);
      const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: cAccent, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(E.len / 2, 0.25, 0); ring.scale.set(P.interactRange, P.interactRange, 1); gg.add(ring);
      gg.userData = { sign: sign, ring: ring }; g.add(gg); WD.gapG[i] = gg;
    }
  });
  // switches, buffer stops, goal
  L.nodes.forEach((n, i) => {
    if (L.outs[i].length > 1) {
      const pad = mkHolder('anim_plat_spring_bounce', { h: 0.8 }, procPad()); addH(pad, n.x, 0, n.z + (L.edges[L.outs[i][0]].uz > 0 ? -2.3 : 2.3));
      const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.3, 12), new THREE.MeshStandardMaterial({ color: 0x7CFF6B, emissive: 0x2fa82a, emissiveIntensity: 0.9 })); arrow.geometry.rotateZ(-Math.PI / 2); W.add(arrow);
      const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0x7CFF6B, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(n.x, 0.22, n.z); ring.scale.set(P.interactRange, P.interactRange, 1); W.add(ring);
      WD.swObj[i] = { pad: pad, arrow: arrow, ring: ring };
    } else if (L.outs[i].length === 0 && i !== L.goal) {
      const E = L.edges.find((q) => q.b === i); const g = new THREE.Group(); g.position.set(n.x, 0, n.z); g.rotation.y = yawOf(E.ux, E.uz);
      g.add(bx(0.4, 1.0, 2.0, mRed, 0.4, 0.5, 0)); g.add(bx(0.42, 0.25, 2.02, mWhite, 0.4, 0.75, 0)); W.add(g);
    }
  });
  const gn = L.nodes[L.goal]; const ge = L.edges.find((q) => q.b === L.goal);
  const flag = mkHolder('plat_goal_flagpole', { h: 4.6 }, procFlag()); addH(flag, gn.x + ge.ux * 3, 0, gn.z + ge.uz * 3 - 3.4); WD.goal = { x: gn.x + ge.ux * 4.5, z: gn.z + ge.uz * 4.5 + 2.2, h: flag };
  { const pg = new THREE.Group(); pg.position.set(gn.x + ge.ux * 7, 0, gn.z + ge.uz * 7 + 3.6); pg.add(cy(0.09, 5.2, mSteel, 0, 2.6, 0)); pg.add(bx(2.2, 1.3, 0.06, mat('goalflag', 0x22c55e, 0.5), 1.15, 4.4, 0)); pg.add(bx(0.7, 0.65, 0.07, mWhite, 0.55, 4.7, 0)); pg.add(bx(0.7, 0.65, 0.07, mWhite, 1.65, 4.1, 0)); W.add(pg); }
  const plat = bx(7, 0.3, 4, mWood2, gn.x + ge.ux * 4.5, 0.15, gn.z + ge.uz * 4.5 + 0.5); plat.receiveShadow = true; W.add(plat);
  // stations with critters
  L.stations.forEach((s, i) => {
    const E = L.edges[s.e]; const side = E.ux >= 0 ? -1 : 1; const p = ptOn(L, s.e, s.u, 2.6 * side);
    const plat2 = bx(2.6, 0.3, 1.9, mWood2, p.x, 0.15, p.z); plat2.receiveShadow = true; W.add(plat2);
    const post = cy(0.06, 1.8, mWood, p.x - 1.0, 0.9, p.z + 0.7 * side * -1); W.add(post); W.add(bx(0.7, 0.45, 0.06, mGold, p.x - 1.0, 1.8, p.z - 0.7 * side));
    const h = mkHolder(s.kind === 'cow' ? 'anim_dairy_cow' : 'anim_koala_cute', { h: s.kind === 'cow' ? 1.25 : 0.95, yaw: s.kind === 'cow' ? 0 : Math.PI / 2 }, procCritter(s.kind));
    addH(h, p.x, 0.3, p.z); h.g.rotation.y = yawOf(0, -side);
    WD.crit[i] = { h: h, st: 0, t: 0, x: p.x, z: p.z, slot: 0, sx: p.x, sy: 0.3, sz: p.z, yaw: h.g.rotation.y };
  });
  // coins
  L.coins.forEach((c, i) => { const h = mkHolder('plat_star_coin', { h: 0.85 }, procCoin()); addH(h, c.x, 1.0, c.z); WD.coin[i] = h; });
  // canyon decor
  const rnd = mulberry(7 + S.lvl * 101);
  const mesaM = [0xc2410c, 0xb45309, 0x9a3412, 0xd97706].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 }));
  for (let i = 0; i < 34; i++) {
    const w = 8 + rnd() * 18, h = 7 + rnd() * 20, d = 8 + rnd() * 14; const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mesaM[i & 3]);
    m.position.set(L.bx0 - 10 + rnd() * (L.bx1 - L.bx0 + 60), h / 2 - 1, L.bz0 - 24 - rnd() * 40); W.add(m);
    if (i % 3 === 0) { const cap = new THREE.Mesh(new THREE.BoxGeometry(w * 0.7, 2.5, d * 0.7), mesaM[(i + 1) & 3]); cap.position.set(m.position.x, h + 0.2, m.position.z); W.add(cap); }
  }
  for (let i = 0; i < 70; i++) {
    const x = L.bx0 + rnd() * (L.bx1 - L.bx0), z = rnd() < 0.55 ? L.bz0 - 2 - rnd() * 12 : L.bz1 + 3 + rnd() * 14;
    if (inChasm(L, x, z)) continue;
    if (rnd() < 0.5) { const c = new THREE.Group(); const gm = mat('cactus', 0x3f7d3b, 0.8); c.add(cy(0.28, 2.2, gm, 0, 1.1, 0)); c.add(cy(0.18, 0.9, gm, 0.5, 1.4, 0)); c.add(cy(0.18, 0.7, gm, -0.45, 1.0, 0)); c.position.set(x, 0, z); W.add(c); }
    else { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.5 + rnd() * 0.9), mat('rock', 0x8b4a1c, 0.95)); r.position.set(x, 0.3, z); r.castShadow = true; W.add(r); }
  }
}

// ---- persistent entities: train, heroes ----
const LOCO_YAW = 0;
const trainG = new THREE.Group(), tilt = new THREE.Group(); trainG.add(tilt); scene.add(trainG);
const loco = mkHolder('vehicle_train_locomotive', { h: 2.3, yaw: LOCO_YAW }, procLocoBody()); loco.g.position.set(0.2, 0.7, 0); tilt.add(loco.g); tilt.add(procChassis());
const tender = procTender(); tender.scale.setScalar(1.25); tender.position.set(-3.5, 0, 0); tilt.add(tender);
const SEATS = [[-4.05, -0.35], [-4.05, 0.35], [-3.5, -0.35], [-3.5, 0.35], [-2.95, -0.35], [-2.95, 0.35]];
let trainYaw = 0;
function tagSprite(text, color) {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 48; const g = cv.getContext('2d');
  g.fillStyle = color; g.beginPath(); g.roundRect ? g.roundRect(4, 4, 120, 40, 12) : g.rect(4, 4, 120, 40); g.fill();
  g.fillStyle = '#10131f'; g.font = 'bold 28px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 64, 26);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), depthTest: false, transparent: true })); s.scale.set(1.5, 0.56, 1); s.renderOrder = 10; return s;
}
function mkHero(color, tintHex, label) {
  const h = mkHolder('anim_hero_racer', { h: 1.6, yaw: Math.PI / 2, tint: new THREE.Color(tintHex) }, procHero(color)); scene.add(h.g);
  const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; ring.scale.set(0.9, 0.9, 1); h.g.add(ring);
  const tag = tagSprite(label, color); tag.position.set(0, 2.6, 0); h.g.add(tag);
  return { h: h, yaw: 0, y: 0 };
}
const hero1 = mkHero('#38e0ff', 0x7fe9ff, 'P1'), hero2 = mkHero('#ff6ad5', 0xffa0e0, 'P2');
function lerpAng(a, b, k) { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * k; }
const _v = new THREE.Vector3();
function seatWorld(k, out) { const s = SEATS[k % SEATS.length]; tilt.updateMatrixWorld(true); return tilt.localToWorld(out.set(s[0], 1.5, s[1])); }

// ---- events ----
let banner = { t: 0, text: '', sub: '' }, shake = 0, goT = 0;
function bannerSet(text, sub, t) { banner.text = text; banner.sub = sub || ''; banner.t = t || 99; }
function onEvent(e) {
  const L = S.L; const tp = trainPos();
  switch (e.t) {
    case 'level': buildWorld(); bannerSet('LEVEL ' + (S.lvl + 1) + ' - ' + L.name.toUpperCase(), 'Get ready...', P.countdown); say(S.lvl === 0 ? 'guide_coop_join' : 'guide_follow'); break;
    case 'go': bannerSet('GO!', '', 1.0); sfx('go'); say('race_go'); break;
    case 'flip': { const n = L.nodes[e.a]; burst(n.x, 0.3, n.z, 0x7cff6b, 0.9); sfx('flip'); pop(n.x, 1.6, n.z, 'SWITCH!', '#7cff6b'); if (WD.swObj[e.a]) once(WD.swObj[e.a].pad, 'activate', 'idle'); break; }
    case 'lay': { const E = L.edges[e.a], a = L.nodes[E.a]; WD.bridgeG[e.a].visible = true; WD.bridgeT[e.a] = 0; for (let k = 1; k < 4; k++) burst(a.x + E.ux * E.len * k / 4, 0.2, a.z + E.uz * E.len * k / 4, 0xfde047, 0.8); sfx('lay'); pop(a.x + E.ux * E.len / 2, 1.8, a.z + E.uz * E.len / 2, 'BRIDGE +' + P.scoreBridge, '#fde047'); say('golf_nice_putt'); break; }
    case 'pickup': {
      const c = WD.crit[e.a]; c.st = 1; c.t = 0; c.sx = c.h.g.position.x; c.sy = c.h.g.position.y; c.sz = c.h.g.position.z; c.slot = S.pass.indexOf(e.a);
      play(c.h, ['jump', 'wave', 'idle']); burst(c.x, 0.6, c.z, 0xffffff, 0.8); sfx('pickup'); pop(c.x, 2.0, c.z, '+' + (P.scorePickup * mult()) + (mult() > 1 ? ' x' + mult() : ''), '#ffffff'); break;
    }
    case 'miss': pop(tp.x, 3, tp.z, 'TOO FAST!', '#fb7185'); sfx('bump'); break;
    case 'full': pop(tp.x, 3, tp.z, 'TRAIN FULL', '#fb7185'); break;
    case 'coin': { const h = WD.coin[e.a]; burst(h.g.position.x, 1.0, h.g.position.z, 0xfde047, 0.45); sfx('coin'); pop(h.g.position.x, 1.8, h.g.position.z, '+' + (P.scoreCoin * mult()), '#fde047'); break; }
    case 'combo': pop(tp.x, 3.8, tp.z, 'COMBO x' + e.a + '!', '#67e8f9'); fxStart(fxGet('ring'), tp.x, 0.2, tp.z, 0x67e8f9, 6, 0.7); if (e.a >= 3) say('guide_celebrate'); break;
    case 'boost': burst(tp.x, 1.2, tp.z, 0xffffff, 1.1); for (let k = 0; k < 6; k++) emitPuff(tp.x - tp.ux * 1.5, 2.4, tp.z - tp.uz * 1.5, true); sfx('boost'); say('race_boost'); pop(tp.x, 3.4, tp.z, 'STEAM BOOST!', '#fb923c'); break;
    case 'brake': burst(tp.x, 1.2, tp.z, 0x93c5fd, 0.9); sfx('brake'); pop(tp.x, 3.4, tp.z, 'WHISTLE - SLOW!', '#93c5fd'); break;
    case 'toofar': pop(S.p2.x, 2.6, S.p2.z, 'TOO FAR FROM TRAIN', '#fb7185'); sfx('bump'); break;
    case 'nosteam': pop(S.p2.x, 2.6, S.p2.z, 'NO STEAM', '#fb7185'); sfx('bump'); break;
    case 'nothing': pop(S.p1.x, 2.6, S.p1.z, 'NOTHING HERE', '#cbd5e1'); sfx('bump'); break;
    case 'derail': burst(tp.x, 1.0, tp.z, 0xff5a3c, 2.0); shake = 1; sfx('derail'); say('race_bump'); bannerSet('DERAILED!', S.reason + ' - one life lost', P.derailTime); break;
    case 'respawn': burst(tp.x, 1.0, tp.z, 0x7cff6b, 1.3); trainYaw = yawOf(tp.ux, tp.uz); bannerSet('', '', 0); break;
    case 'clear': {
      let k = 0; WD.crit.forEach((c) => { if (c.st === 2) { c.st = 3; c.t = 0; c.sx = c.h.g.position.x; c.sy = c.h.g.position.y; c.sz = c.h.g.position.z; c.k = k++; } });
      const g = WD.goal; for (let i = 0; i < 5; i++) burst(g.x - 2 + i, 0.5 + (i % 2), g.z + (i % 3) - 1, [0xfde047, 0xff6ad5, 0x38e0ff, 0x7cff6b, 0xfb923c][i], 1.5);
      sfx('clear'); say('race_win_player'); bannerSet('LEVEL CLEAR!', S.lastClear.n + ' critters delivered  |  time bonus +' + S.lastClear.tb + (S.lastClear.cl ? '  |  clean run +' + S.lastClear.cl : '') + '  |  ' + S.lastClear.st + ' stars', 99); break;
    }
    case 'win': { const g = WD.goal; for (let i = 0; i < 8; i++) burst(g.x - 4 + i, 1 + (i % 3), g.z - 2 + (i % 4), [0xfde047, 0xff6ad5, 0x38e0ff, 0x7cff6b][i & 3], 1.8); sfx('clear'); say('guide_party_win'); bannerSet('YOU WIN!', 'Final score ' + S.score + '  |  ' + S.stars + ' / ' + (LEVELS.length * 3) + ' stars  |  Space / Enter / R to play again', 999); break; }
    case 'lose': sfx('lose'); say('race_behind'); bannerSet(S.reason === 'TIME UP' ? 'TIME UP!' : 'OUT OF LIVES!', 'Space / Enter = retry this level   |   R = restart', 999); break;
    default: break;
  }
}

// ---- per-frame visuals ----
const el = (id) => document.getElementById(id);
const hudTL = el('hud-tl'), scoreBox = el('score-box'), subBox = el('sub-box'), hintBox = el('hint-box'), bannerEl = el('banner'), mapC = el('map-canvas');
const mctx = mapC ? mapC.getContext('2d') : null;
const cache = {};
function setHtml(node, key, html) { if (node && cache[key] !== html) { cache[key] = html; node.innerHTML = html; } }
function deadSel(n) {
  const L = S.L; let e = L.outs[n][S.sw[n] % L.outs[n].length];
  for (let g = 0; g < 30; g++) { const b = L.edges[e].b; if (b === L.goal) return false; const o = L.outs[b]; if (o.length === 0) return true; if (o.length > 1) return false; e = o[0]; }
  return false;
}
let camX = 0, camZ = 0, camD = 24, lastT = performance.now(), acc = 0, padPrev = [false, false, false, false], tAnim = 0;
function readHuman() {
  const c1 = { x: (held.KeyD ? 1 : 0) - (held.KeyA ? 1 : 0), z: (held.KeyS ? 1 : 0) - (held.KeyW ? 1 : 0), act: actQ.p1, brake: false };
  const c2 = { x: (held.ArrowRight ? 1 : 0) - (held.ArrowLeft ? 1 : 0), z: (held.ArrowDown ? 1 : 0) - (held.ArrowUp ? 1 : 0), act: actQ.p2, brake: actQ.brake };
  let pads = []; try { pads = navigator.getGamepads ? navigator.getGamepads() : []; } catch (e) { pads = []; }
  for (let i = 0; i < 4; i++) {
    const gp = pads && pads[i]; if (!gp) continue; const tg = i % 2 === 0 ? c1 : c2; const b = gp.buttons || [];
    let ax = gp.axes[0] || 0, az = gp.axes[1] || 0; if (Math.abs(ax) < 0.18) ax = 0; if (Math.abs(az) < 0.18) az = 0;
    const pr = (k) => !!(b[k] && b[k].pressed);
    if (pr(14)) ax -= 1; if (pr(15)) ax += 1; if (pr(12)) az -= 1; if (pr(13)) az += 1;
    tg.x += ax; tg.z += az;
    const a = pr(0), bb = pr(1) || pr(2);
    if ((a || bb) && !padPrev[i]) { tg.act = true; if (i % 2 === 1 && (bb || az > 0.5)) tg.brake = true; }
    padPrev[i] = a || bb;
  }
  [c1, c2].forEach((c) => { const l = Math.hypot(c.x, c.z); if (l > 1) { c.x /= l; c.z /= l; } });
  if (c1.x || c1.z || c1.act) S.tin1 = S.t; if (c2.x || c2.z || c2.act) S.tin2 = S.t;
  actQ.p1 = false; actQ.p2 = false; actQ.brake = false;
  return { c1: c1, c2: c2 };
}
const ZERO = { x: 0, z: 0, act: false, brake: false };
function updateVisuals(dt) {
  tAnim += dt; const L = S.L; const tp = trainPos();
  // train
  let yaw = yawOf(tp.ux, tp.uz); trainYaw = lerpAng(trainYaw, yaw, 1 - Math.exp(-10 * dt));
  let px = tp.x, pz = tp.z, py = 0, roll = 0, pitch = 0;
  if (S.phase === 'derail' || (S.phase === 'lose' && S.reason !== 'TIME UP')) {
    const u = Math.min(S.derailT, 1.7);
    if (S.reason === 'NO BRIDGE') { const fw = Math.min(u, 0.6) * 2.6; px += tp.ux * fw; pz += tp.uz * fw; py = -u * u * 6; pitch = -u * 0.8; roll = u * 0.5; }
    else { roll = Math.min(u * 2, 1.0) * 1.25; py = Math.abs(Math.sin(u * 7)) * 0.5 * Math.exp(-u * 1.5); }
    if (Math.floor(S.derailT * 12) !== Math.floor((S.derailT - dt) * 12)) emitPuff(px, 1.2, pz, true);
  }
  trainG.position.set(px, py, pz); trainG.rotation.y = trainYaw; tilt.rotation.set(roll, 0, pitch);
  loco.g.position.y = 0.7 + (S.speed > 0.5 ? Math.abs(Math.sin(tAnim * 16 * (S.speed / 5))) * 0.03 : 0);
  play(loco, S.speed > 0.4 ? ['chug', 'idle'] : ['idle'], Math.max(0.6, S.speed / 4));
  puffT += dt; const rate = S.boostT > 0 ? 0.05 : 0.18;
  if (S.phase === 'play' && puffT > rate) { puffT = 0; emitPuff(px + tp.ux * 1.75, 2.6, pz + tp.uz * 1.75, S.boostT > 0); }
  // heroes
  [[hero1, S.p1], [hero2, S.p2]].forEach((q) => {
    const hr = q[0], p = q[1]; const hov = overChasm(p.x, p.z);
    hr.y += ((hov ? 1.0 + Math.sin(tAnim * 6) * 0.12 : 0) - hr.y) * Math.min(1, dt * 12);
    hr.h.g.position.set(p.x, hr.y, p.z); hr.yaw = lerpAng(hr.yaw, yawOf(p.fx, p.fz), Math.min(1, dt * 14)); hr.h.g.rotation.y = hr.yaw;
    play(hr.h, hov ? ['jump', 'run', 'walk'] : (p.mv ? ['run', 'walk'] : ['idle']));
  });
  // world animation
  const wobj = WD;
  wobj.coin.forEach((h, i) => { h.g.visible = !!S.coinOn[i]; h.g.rotation.y += dt * 2.6; h.g.position.y = 1.0 + Math.sin(tAnim * 3 + i) * 0.14; });
  wobj.gapG.forEach((gg, i) => { if (!gg) return; gg.visible = !S.bridged[i]; if (gg.visible) { const s = 1 + Math.sin(tAnim * 5) * 0.08; gg.userData.sign.scale.set(s, s, s); gg.userData.sign.position.y = 2.8 + Math.sin(tAnim * 3) * 0.15; gg.userData.ring.material.opacity = 0.45 + Math.sin(tAnim * 4) * 0.3; } });
  wobj.bridgeG.forEach((bg, i) => { if (!bg || !bg.visible) return; wobj.bridgeT[i] += dt; const u = Math.min(1, wobj.bridgeT[i] / 0.5); const k = 1 - Math.pow(1 - u, 3); bg.scale.set(Math.max(0.02, k), 1, 1); });
  L.nodes.forEach((n, i) => {
    const so = wobj.swObj[i]; if (!so) return; const E = L.edges[L.outs[i][S.sw[i] % L.outs[i].length]];
    so.arrow.position.set(n.x + E.ux * 2.2, 1.1 + Math.sin(tAnim * 5) * 0.12, n.z + E.uz * 2.2); so.arrow.rotation.y = yawOf(E.ux, E.uz);
    so.ring.material.opacity = 0.3 + Math.sin(tAnim * 4 + i) * 0.2;
    L.outs[i].forEach((ei, k) => { const m = k === S.sw[i] % L.outs[i].length ? mSteel : mDim; (wobj.rails[ei] || []).forEach((r) => { r.material = m; }); });
  });
  live.forEach((h) => { if (h.mixer) h.mixer.update(dt); if (h.backAt && performance.now() > h.backAt) { h.backAt = 0; play(h, [h.back]); } });
  // critters
  const goal = wobj.goal;
  wobj.crit.forEach((c) => {
    const g = c.h.g;
    if (c.st === 0) { const near = Math.hypot(c.x - tp.x, c.z - tp.z) < 15; play(c.h, near ? ['wave', 'jump', 'idle'] : ['idle']); }
    else if (c.st === 1) {
      c.t += dt; const u = Math.min(1, c.t / 0.75), k = 1 - Math.pow(1 - u, 2); seatWorld(c.slot, _v);
      g.position.set(c.sx + (_v.x - c.sx) * k, c.sy + (_v.y - c.sy) * k + Math.sin(u * Math.PI) * 1.8, c.sz + (_v.z - c.sz) * k); g.rotation.y = lerpAng(g.rotation.y, trainYaw, 0.2);
      if (u >= 1) { c.st = 2; play(c.h, ['idle']); }
    } else if (c.st === 2) { seatWorld(c.slot, _v); g.position.copy(_v); g.rotation.y = trainYaw; }
    else if (c.st === 3) {
      c.t += dt; const u = Math.min(1, c.t / 0.9), k = 1 - Math.pow(1 - u, 2); const tx = goal.x + (c.k % 3) * 1.3 - 1.3, tz = goal.z + Math.floor(c.k / 3) * 1.2 - 0.4;
      g.position.set(c.sx + (tx - c.sx) * k, c.sy + (0.3 - c.sy) * k + Math.sin(u * Math.PI) * 1.6, c.sz + (tz - c.sz) * k);
      if (u >= 1) { play(c.h, ['jump', 'wave', 'idle']); g.position.y = 0.3 + Math.abs(Math.sin(tAnim * 6 + c.k)) * 0.35; g.rotation.y += dt * 2; }
    }
  });
  // camera: frame train + both heroes
  const xs = [tp.x, S.p1.x, S.p2.x], zs = [tp.z, S.p1.z, S.p2.z];
  const mnx = Math.min(...xs), mxx = Math.max(...xs), mnz = Math.min(...zs), mxz = Math.max(...zs);
  let tx = (mnx + mxx) / 2 * 0.6 + tp.x * 0.4, tz = (mnz + mxz) / 2 * 0.6 + tp.z * 0.4;
  const spread = Math.max(mxx - mnx, (mxz - mnz) * 1.7);
  const dd = Math.max(15, Math.min(44, 12.5 + spread * 0.62)); const k = 1 - Math.exp(-3.2 * dt);
  camX += (tx - camX) * k; camZ += (tz - camZ) * k; camD += (dd - camD) * k;
  shake = Math.max(0, shake - dt * 1.6); const sh = shake * shake * 0.5;
  camera.position.set(camX + (Math.random() - 0.5) * sh, camD * 0.52 + (Math.random() - 0.5) * sh, camZ + camD * 0.85);
  camera.lookAt(camX, 1.2, camZ - 3);
  keyL.position.set(camX + 26, 42, camZ + 18); keyL.target.position.set(camX, 0, camZ);
  rimL.position.set(camX - 22, 16, camZ - 40); rimL.target.position.set(camX, 0, camZ);
  sky.position.copy(camera.position);
  fxUpdate(dt); puffUpdate(dt); popUpdate(dt);
}
function drawMap() {
  if (!mctx) return; const L = S.L, w = mapC.width, h = mapC.height; mctx.clearRect(0, 0, w, h);
  mctx.fillStyle = 'rgba(14,8,26,0.72)'; mctx.fillRect(0, 0, w, h);
  const x0 = L.bx0 + 6, x1 = L.bx1 - 10, z0 = L.bz0 + 7, z1 = Math.max(L.bz1 - 9, z0 + 8);
  const mx = (x) => 16 + (x - x0) / (x1 - x0) * (w - 32), mz = (z) => 14 + (z - z0) / (z1 - z0) * (h - 28);
  L.edges.forEach((E, i) => {
    const a = L.nodes[E.a], b = L.nodes[E.b]; mctx.beginPath(); mctx.moveTo(mx(a.x), mz(a.z)); mctx.lineTo(mx(b.x), mz(b.z));
    let col = '#fde68a', wd = 3, dash = [];
    if (E.gap) { if (S.bridged[i]) { col = '#d97706'; wd = 5; } else { col = '#f87171'; wd = 3; dash = [5, 4]; } }
    else if (L.outs[E.a].length > 1 && L.outs[E.a][S.sw[E.a] % L.outs[E.a].length] !== i) { col = '#7c6a52'; wd = 2; }
    mctx.setLineDash(dash); mctx.strokeStyle = col; mctx.lineWidth = wd; mctx.stroke();
  });
  mctx.setLineDash([]);
  L.nodes.forEach((n, i) => {
    if (L.outs[i].length > 1) { mctx.beginPath(); mctx.arc(mx(n.x), mz(n.z), 5, 0, 7); mctx.fillStyle = '#7cff6b'; mctx.fill(); }
    else if (L.outs[i].length === 0) { mctx.fillStyle = i === L.goal ? '#34d399' : '#ef4444'; mctx.fillRect(mx(n.x) - 4, mz(n.z) - 4, 8, 8); }
  });
  L.stations.forEach((s, i) => { const p = ptOn(L, s.e, s.u, 0); mctx.beginPath(); mctx.arc(mx(p.x), mz(p.z), 3.2, 0, 7); if (S.stSt[i] === 0) { mctx.fillStyle = s.kind === 'cow' ? '#ffffff' : '#a1a8b8'; mctx.fill(); } else { mctx.strokeStyle = '#94a3b8'; mctx.lineWidth = 1; mctx.stroke(); } });
  const tp = trainPos(); mctx.fillStyle = '#fb923c'; mctx.fillRect(mx(tp.x) - 5, mz(tp.z) - 5, 10, 10);
  [[S.p1, '#38e0ff'], [S.p2, '#ff6ad5']].forEach((q) => { mctx.beginPath(); mctx.arc(mx(q[0].x), mz(q[0].z), 4.5, 0, 7); mctx.fillStyle = q[1]; mctx.fill(); mctx.strokeStyle = '#fff'; mctx.lineWidth = 1; mctx.stroke(); });
  const la = lookAhead(70); if (la.need && S.phase !== 'clear') { mctx.beginPath(); mctx.arc(mx(la.need.x), mz(la.need.z), 8 + Math.sin(tAnim * 8) * 2, 0, 7); mctx.strokeStyle = '#fde047'; mctx.lineWidth = 2; mctx.stroke(); }
}
function updateHud() {
  const L = S.L; const r = aiRoles(); const aiTxt = !aiOn ? 'AI off' : (r.r1 && r.r2 ? 'AI: P1+P2' : r.r1 ? 'AI: P1' : r.r2 ? 'AI: P2' : 'AI standby');
  setHtml(hudTL, 'tl', '<div class="t">CRITTER RAIL</div><div class="s">LV ' + (S.lvl + 1) + '/' + LEVELS.length + '  LIVES <span class="lv">' + S.lives + '</span></div><div class="s">' + aiTxt + '</div>');
  const m = mult();
  setHtml(scoreBox, 'sc', '<div class="n">' + S.score + '</div><div class="c">' + (S.combo > 0 ? 'COMBO x' + m + ' (' + S.combo + ')' : 'no combo') + '</div>');
  const bar = '#'.repeat(Math.round(S.steam / P.steamMax * 10)) + '-'.repeat(10 - Math.round(S.steam / P.steamMax * 10));
  setHtml(subBox, 'sub', 'TIME ' + Math.ceil(S.time) + '   ABOARD ' + S.pass.length + '/' + P.capacity + '   STEAM [' + bar + ']   ' + L.name);
  let line = 'Run ahead on the rails: P1 Space flips switches and lays bridges, P2 stay by the train.';
  if (S.phase === 'play') {
    const la = lookAhead(60);
    if (la.need && la.need.k === 1) line = 'BRIDGE needed ahead - P1 stand on the glowing marker and press Space!';
    else if (la.need && la.need.k === 0 && deadSel(la.need.id)) line = 'This switch points to a DEAD END - P1 flip it with Space!';
    else if (la.stD < 24) line = 'Critters ahead - P2 do not boost, keep speed under ' + P.hopSpeed + '!';
    else line = 'Clear track: P2 Enter = steam boost, Down+Enter = brake whistle.';
  } else if (S.phase === 'derail') line = 'Derailed! Fix the track, the train restarts at the last junction.';
  else if (S.phase === 'clear') line = 'Level complete!';
  else if (S.phase === 'win') line = 'All canyons crossed - great teamwork!';
  else if (S.phase === 'lose') line = 'Press Space or Enter to try this canyon again.';
  setHtml(hintBox, 'hint', '<div class="a">' + line + '</div><div class="b">P1 WASD+Space  |  P2 Arrows+Enter  |  Tab = AI buddy  |  R = reset</div>');
  let bt = '', bs = '';
  if (S.phase === 'ready') { bt = 'LEVEL ' + (S.lvl + 1) + ' - ' + L.name.toUpperCase(); bs = 'Starting in ' + Math.ceil(S.readyT); }
  else if (banner.t > 0 && banner.text) { bt = banner.text; bs = banner.sub; }
  setHtml(bannerEl, 'bn', bt ? '<div class="bt">' + bt + '</div><div class="bs">' + bs + '</div>' : '');
  if (bannerEl) bannerEl.style.display = bt ? 'block' : 'none';
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0.0001, (now - lastT) / 1000)); lastT = now;
  const hum = readHuman(); const r = aiRoles(); acc += dt; let first = true, n = 0;
  while (acc >= DT && n < 6) {
    let c1 = hum.c1, c2 = hum.c2; const live1 = S.phase !== 'win' && S.phase !== 'lose';
    if (r.r1) c1 = live1 ? aiP1() : ZERO; else if (!first) c1 = { x: c1.x, z: c1.z, act: false, brake: false };
    if (r.r2) c2 = live1 ? aiP2() : ZERO; else if (!first) c2 = { x: c2.x, z: c2.z, act: false, brake: false };
    stepSim(DT, c1, c2); acc -= DT; first = false; n++;
  }
  if (n === 6) acc = 0;
  const evs = S.ev.splice(0, S.ev.length); evs.forEach(onEvent);
  if (banner.t > 0) banner.t -= dt;
  updateVisuals(dt); updateHud(); drawMap();
  renderer.render(scene, camera);
}
window.addEventListener('keydown', (e) => {
  if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter'].indexOf(e.code) >= 0) e.preventDefault();
  if (e.repeat) return;
  if (e.code === 'Tab') { aiOn = !aiOn; pop(S.p1.x, 3, S.p1.z, aiOn ? 'AI BUDDY ON' : 'AI BUDDY OFF', '#93c5fd'); return; }
  if (e.code === 'KeyR') { resetAll(); return; }
  keyDown(e.code);
});
window.addEventListener('keyup', (e) => { keyUp(e.code); });
window.addEventListener('blur', () => { Object.keys(held).forEach((k) => { held[k] = false; }); });
resetAll();
S.ev.splice(0, S.ev.length).forEach(onEvent);
requestAnimationFrame(frame);
`;

const GD_MAIN = String.raw`extends Node3D
## MIT License - Wishsmith
## Express Critter Rail - generated Godot build. Same rail rules and numbers as the web build.
## P1 (WASD + Space) lays bridges and flips switches, P2 (Arrows + Enter) boosts / brakes the train.

const RECIPE_B64: String = "__RECIPE_B64__"

var P: Dictionary = {}
var TH: Dictionary = {}
var ASSET_IDS: Array = []
var LV: Array = []

# ---- sim state (mirrors the web build) ----
var lvl: int = 0
var L: Dictionary = {}
var Ln: Array = []
var Le: Array = []
var Lo: Array = []
var Lw: Array = []
var Ls: Array = []
var Lsb: Array = []
var Lc: Array = []
var Li: Array = []
var L_goal: int = 0
var L_mul: float = 1.0
var L_time: float = 0.0
var L_name: String = ""
var L_bx0: float = 0.0
var L_bx1: float = 0.0
var L_bz0: float = 0.0
var L_bz1: float = 0.0
var phase: String = "ready"
var score: int = 0
var lives: int = 3
var time_left: float = 0.0
var ready_t: float = 0.0
var clear_t: float = 0.0
var derail_t: float = 0.0
var ai_cd1: float = 0.0
var ai_cd2: float = 0.0
var reason: String = ""
var stars: int = 0
var lvl_start_score: int = 0
var delivered: int = 0
var last_clear: Dictionary = {"n": 0, "tb": 0, "cl": 0, "st": 0}
var p1x: float = 0.0
var p1z: float = 0.0
var p1mv: int = 0
var p1fx: float = 1.0
var p1fz: float = 0.0
var p2x: float = 0.0
var p2z: float = 0.0
var p2mv: int = 0
var p2fx: float = 1.0
var p2fz: float = 0.0
var sw: Array = []
var bridged: Array = []
var st_st: Array = []
var coin_on: Array = []
var pass_list: Array = []
var hist: Array = []
var speed: float = 0.0
var train_e: int = 0
var train_s: float = 0.0
var steam: float = 100.0
var boost_t: float = 0.0
var brake_t: float = 0.0
var combo: int = 0
var combo_t: float = 0.0
var lvl_derails: int = 0
var respawn_e: int = 0
var events: Array = []
var sim_time: float = 0.0

func _f(k: String) -> float:
	return float(P[k])

func _i(k: String) -> int:
	return int(P[k])

func _ev(t: String, a: int = -1, b: int = 0) -> void:
	events.append({"t": t, "a": a, "b": b})

func _mult() -> int:
	return mini(_i("comboMax"), 1 + int(floor(float(combo) / _f("comboStep"))))

func _bump() -> void:
	var m0: int = _mult()
	combo += 1
	combo_t = _f("comboTime")
	if _mult() > m0:
		_ev("combo", _mult())

func _load_params() -> void:
	var txt: String = Marshalls.base64_to_utf8(RECIPE_B64)
	var parsed: Variant = JSON.parse_string(txt)
	var rec: Dictionary = {}
	if parsed is Dictionary:
		rec = parsed
	P = rec.get("params", {})
	TH = rec.get("theme", {})
	ASSET_IDS = rec.get("pantry_assets", [])
	LV = []
	var lvs: Array = P.get("levels", [])
	for d in lvs:
		LV.append(_build_level(d))

func _build_level(d: Dictionary) -> Dictionary:
	var nodes: Array = []
	var outs: Array = []
	var want: Array = []
	var dn: Array = d["nodes"]
	for n in dn:
		var na: Array = n
		nodes.append(Vector2(float(na[0]), float(na[1])))
		outs.append([])
		want.append(0)
	var edges: Array = []
	var stbye: Array = []
	var de: Array = d["edges"]
	for i in range(de.size()):
		var ea: Array = de[i]
		var a: Vector2 = nodes[int(ea[0])]
		var b: Vector2 = nodes[int(ea[1])]
		var ln: float = a.distance_to(b)
		edges.append({"a": int(ea[0]), "b": int(ea[1]), "gap": int(ea[2]), "len": ln, "ux": (b.x - a.x) / ln, "uz": (b.y - a.y) / ln})
		var oa: Array = outs[int(ea[0])]
		oa.append(i)
		stbye.append([])
	var dw: Dictionary = d.get("want", {})
	for k in dw.keys():
		want[int(str(k))] = int(dw[k])
	var stations: Array = []
	var ds: Array = d.get("stations", [])
	for i in range(ds.size()):
		var sa: Array = ds[i]
		stations.append({"e": int(sa[0]), "u": float(sa[1]), "kind": str(sa[2])})
		var sl: Array = stbye[int(sa[0])]
		sl.append(i)
	var coins: Array = []
	var dc: Array = d.get("coins", [])
	for c in dc:
		var ca: Array = c
		coins.append(Vector2(float(ca[0]), float(ca[1])))
	var inter: Array = []
	for i in range(nodes.size()):
		var oo: Array = outs[i]
		if oo.size() > 1:
			var nv: Vector2 = nodes[i]
			inter.append({"k": 0, "node": i, "e": -1, "x": nv.x, "z": nv.y})
	for i in range(edges.size()):
		var e: Dictionary = edges[i]
		if int(e["gap"]) == 1:
			var an: Vector2 = nodes[int(e["a"])]
			var el: float = float(e["len"])
			inter.append({"k": 1, "node": -1, "e": i, "x": an.x + float(e["ux"]) * el * 0.5, "z": an.y + float(e["uz"]) * el * 0.5})
	var x0: float = 1e9
	var x1: float = -1e9
	var z0: float = 1e9
	var z1: float = -1e9
	for n in nodes:
		var nv2: Vector2 = n
		x0 = minf(x0, nv2.x)
		x1 = maxf(x1, nv2.x)
		z0 = minf(z0, nv2.y)
		z1 = maxf(z1, nv2.y)
	var p1a: Array = d["p1"]
	var p2a: Array = d["p2"]
	return {"name": str(d["name"]), "time": float(d["time"]), "mul": float(d.get("speedMul", 1.0)), "goal": int(d["goal"]), "nodes": nodes, "edges": edges, "outs": outs, "want": want, "stations": stations, "stbye": stbye, "coins": coins, "inter": inter, "p1": Vector2(float(p1a[0]), float(p1a[1])), "p2": Vector2(float(p2a[0]), float(p2a[1])), "bx0": x0 - 6.0, "bx1": x1 + 10.0, "bz0": z0 - 7.0, "bz1": z1 + 9.0}

func _start_level(i: int) -> void:
	lvl = i
	L = LV[i]
	Ln = L["nodes"]
	Le = L["edges"]
	Lo = L["outs"]
	Lw = L["want"]
	Ls = L["stations"]
	Lsb = L["stbye"]
	Lc = L["coins"]
	Li = L["inter"]
	L_goal = int(L["goal"])
	L_mul = float(L["mul"])
	L_time = float(L["time"])
	L_name = str(L["name"])
	L_bx0 = float(L["bx0"])
	L_bx1 = float(L["bx1"])
	L_bz0 = float(L["bz0"])
	L_bz1 = float(L["bz1"])
	sw = []
	for k in range(Ln.size()):
		sw.append(0)
	bridged = []
	for k in range(Le.size()):
		bridged.append(0)
	st_st = []
	for k in range(Ls.size()):
		st_st.append(0)
	coin_on = []
	for k in range(Lc.size()):
		coin_on.append(1)
	pass_list = []
	hist = []
	time_left = L_time
	speed = 0.0
	train_e = 0
	train_s = 0.0
	phase = "ready"
	ready_t = _f("countdown")
	steam = _f("steamMax")
	boost_t = 0.0
	brake_t = 0.0
	combo = 0
	combo_t = 0.0
	lvl_derails = 0
	derail_t = 0.0
	lvl_start_score = score
	respawn_e = 0
	var pa: Vector2 = L["p1"]
	var pb: Vector2 = L["p2"]
	p1x = pa.x
	p1z = pa.y
	p2x = pb.x
	p2z = pb.y
	_ev("level", i)
	if is_inside_tree():
		_build_world()

func _reset_all() -> void:
	t_in1 = 0.0
	t_in2 = 0.0
	score = 0
	lives = _i("lives")
	stars = 0
	delivered = 0
	sim_time = 0.0
	_start_level(0)

func _train_pos() -> Dictionary:
	var E: Dictionary = Le[train_e]
	var a: Vector2 = Ln[int(E["a"])]
	var ux: float = float(E["ux"])
	var uz: float = float(E["uz"])
	return {"x": a.x + ux * train_s, "z": a.y + uz * train_s, "ux": ux, "uz": uz}

func _dist(ax: float, az: float, bx: float, bz: float) -> float:
	return Vector2(ax, az).distance_to(Vector2(bx, bz))

func _interact() -> void:
	var best: int = -1
	var bd: float = 1e9
	for i in range(Li.size()):
		var it: Dictionary = Li[i]
		if int(it["k"]) == 1 and int(bridged[int(it["e"])]) == 1:
			continue
		var d: float = _dist(p1x, p1z, float(it["x"]), float(it["z"]))
		if d <= _f("interactRange") and d < bd:
			bd = d
			best = i
	if best < 0:
		_ev("nothing")
		return
	var sel: Dictionary = Li[best]
	if int(sel["k"]) == 0:
		var nd: int = int(sel["node"])
		var oo: Array = Lo[nd]
		sw[nd] = (int(sw[nd]) + 1) % oo.size()
		score += _i("scoreFlip")
		_ev("flip", nd)
	else:
		bridged[int(sel["e"])] = 1
		score += _i("scoreBridge")
		_ev("lay", int(sel["e"]))

func _derail(why: String) -> void:
	phase = "derail"
	derail_t = 0.0
	reason = why
	lives -= 1
	lvl_derails += 1
	combo = 0
	combo_t = 0.0
	score = maxi(0, score - _i("derailPenalty"))
	speed = 0.0
	boost_t = 0.0
	brake_t = 0.0
	if why == "NO BRIDGE":
		respawn_e = train_e
	else:
		var c: int = train_e
		var h: Array = hist.duplicate()
		var ec: Dictionary = Le[c]
		var oc: Array = Lo[int(ec["a"])]
		while oc.size() < 2 and h.size() > 0:
			c = int(h.pop_back())
			ec = Le[c]
			oc = Lo[int(ec["a"])]
		ec = Le[c]
		oc = Lo[int(ec["a"])]
		if oc.size() >= 2 and h.size() > 0:
			c = int(h.pop_back())
		respawn_e = c
		hist = h
	_ev("derail")

func _arrive(n: int) -> void:
	if n == L_goal:
		_clear_level()
		return
	var o: Array = Lo[n]
	if o.size() == 0:
		_derail("END OF LINE")
		return
	var ne: int = 0
	if o.size() == 1:
		ne = int(o[0])
	else:
		ne = int(o[int(sw[n]) % o.size()])
	var E: Dictionary = Le[ne]
	if int(E["gap"]) == 1 and int(bridged[ne]) == 0:
		_derail("NO BRIDGE")
		return
	hist.append(train_e)
	train_e = ne
	train_s = 0.0

func _pass_station(i: int) -> void:
	if int(st_st[i]) != 0:
		return
	if speed > _f("hopSpeed"):
		st_st[i] = 2
		_ev("miss", i)
		return
	if pass_list.size() >= _i("capacity"):
		st_st[i] = 2
		_ev("full", i)
		return
	st_st[i] = 1
	pass_list.append(i)
	_bump()
	score += _i("scorePickup") * _mult()
	_ev("pickup", i)

func _advance(d: float) -> void:
	var E: Dictionary = Le[train_e]
	var s0: float = train_s
	train_s += d
	var sl: Array = Lsb[train_e]
	for k in sl:
		var si: int = int(k)
		var st: Dictionary = Ls[si]
		var us: float = float(st["u"]) * float(E["len"])
		if us > s0 and us <= train_s:
			_pass_station(si)

func _clear_level() -> void:
	var n: int = pass_list.size()
	phase = "clear"
	clear_t = 0.0
	delivered += n
	var tb: int = int(floor(time_left)) * _i("scoreTime")
	var cl: int = _i("scoreClean") if lvl_derails == 0 else 0
	score += n * _i("scoreDeliver") + _i("scoreClear") + tb + cl
	var st: int = 1 + (1 if lvl_derails == 0 else 0) + (1 if time_left >= L_time * 0.3 else 0)
	stars += st
	last_clear = {"n": n, "tb": tb, "cl": cl, "st": st}
	speed = 0.0
	_ev("clear", n, st)

func _next_level() -> void:
	if lvl + 1 >= LV.size():
		phase = "win"
		_ev("win")
		return
	lives = mini(_i("lives"), lives + _i("clearLife"))
	pass_list = []
	_start_level(lvl + 1)

func _sim_step(dt: float, c1: Dictionary, c2: Dictionary) -> void:
	sim_time += dt
	if ai_cd1 > 0.0:
		ai_cd1 -= dt
	if ai_cd2 > 0.0:
		ai_cd2 -= dt
	_move_players(dt, c1, c2)
	var a1: bool = bool(c1["act"])
	var a2: bool = bool(c2["act"])
	if phase == "win" or phase == "lose":
		if a1 or a2:
			if phase == "win":
				_reset_all()
			else:
				lives = _i("lives")
				score = lvl_start_score
				_start_level(lvl)
		return
	if a1:
		_interact()
	if phase == "ready":
		ready_t -= dt
		if ready_t <= 0.0:
			phase = "play"
			_ev("go")
		return
	if phase == "clear":
		clear_t += dt
		if clear_t >= _f("clearDelay"):
			_next_level()
		return
	time_left -= dt
	if time_left <= 0.0:
		time_left = 0.0
		reason = "TIME UP"
		phase = "lose"
		_ev("lose")
		return
	if combo_t > 0.0:
		combo_t -= dt
		if combo_t <= 0.0:
			combo = 0
	steam = minf(_f("steamMax"), steam + _f("steamRegen") * dt)
	if boost_t > 0.0:
		boost_t -= dt
	if brake_t > 0.0:
		brake_t -= dt
	if phase == "derail":
		derail_t += dt
		if derail_t >= _f("derailTime"):
			if lives <= 0:
				phase = "lose"
				_ev("lose")
				return
			phase = "play"
			train_e = respawn_e
			train_s = 0.0
			speed = 0.0
			_ev("respawn")
	else:
		var tp: Dictionary = _train_pos()
		if a2:
			if _dist(p2x, p2z, float(tp["x"]), float(tp["z"])) > _f("cabRange"):
				_ev("toofar")
			elif bool(c2["brake"]):
				if steam >= _f("brakeCost"):
					steam -= _f("brakeCost")
					brake_t = _f("brakeDur")
					boost_t = 0.0
					_ev("brake")
				else:
					_ev("nosteam")
			elif steam >= _f("boostCost"):
				steam -= _f("boostCost")
				boost_t = _f("boostDur")
				brake_t = 0.0
				_ev("boost")
			else:
				_ev("nosteam")
		var base: float = _f("trainSpeed") * L_mul
		var tgt: float = base
		if brake_t > 0.0:
			tgt = _f("brakeSpeed")
		elif boost_t > 0.0:
			tgt = _f("boostSpeed") * L_mul
		var da: float = _f("accel") * dt
		speed += maxf(-da, minf(da, tgt - speed))
		var rem: float = speed * dt
		var g: int = 0
		while g < 8 and rem > 0.0 and phase == "play":
			var ce: Dictionary = Le[train_e]
			var seg: float = float(ce["len"]) - train_s
			if rem < seg:
				_advance(rem)
				rem = 0.0
			else:
				_advance(seg)
				rem -= seg
				_arrive(int(ce["b"]))
			g += 1
	if phase == "play" or phase == "derail":
		var tp2: Dictionary = _train_pos()
		for i in range(Lc.size()):
			if int(coin_on[i]) == 0:
				continue
			var c: Vector2 = Lc[i]
			var who: int = -1
			if _dist(p1x, p1z, c.x, c.y) < _f("coinR"):
				who = 1
			elif _dist(p2x, p2z, c.x, c.y) < _f("coinR"):
				who = 2
			elif phase == "play" and _dist(float(tp2["x"]), float(tp2["z"]), c.x, c.y) < _f("coinR") + 0.4:
				who = 0
			if who >= 0:
				coin_on[i] = 0
				_bump()
				score += _i("scoreCoin") * _mult()
				_ev("coin", i, who)

# first pending need (flip switch / lay bridge) along the wanted route + distance to next waiting station
func _look_ahead(max_d: float) -> Dictionary:
	var e: int = train_e
	var d_start: float = -train_s
	var st_d: float = 1e9
	var g: int = 0
	while g < 40 and d_start < max_d:
		g += 1
		var E: Dictionary = Le[e]
		var sl: Array = Lsb[e]
		for k in sl:
			var si: int = int(k)
			if int(st_st[si]) == 0:
				var st: Dictionary = Ls[si]
				var dd: float = d_start + float(E["len"]) * float(st["u"])
				if dd >= 0.0 and dd < st_d:
					st_d = dd
		var d_end: float = d_start + float(E["len"])
		var n: int = int(E["b"])
		if n == L_goal:
			break
		var o: Array = Lo[n]
		if o.size() == 0:
			break
		var ne: int = 0
		if o.size() > 1:
			var w: int = int(Lw[n])
			if int(sw[n]) != w:
				var nv: Vector2 = Ln[n]
				return {"need": {"k": 0, "x": nv.x, "z": nv.y, "dist": d_end, "id": n}, "stD": st_d}
			ne = int(o[w])
		else:
			ne = int(o[0])
		var NE: Dictionary = Le[ne]
		if int(NE["gap"]) == 1 and int(bridged[ne]) == 0:
			var a: Vector2 = Ln[int(NE["a"])]
			var nl: float = float(NE["len"])
			return {"need": {"k": 1, "x": a.x + float(NE["ux"]) * nl * 0.5, "z": a.y + float(NE["uz"]) * nl * 0.5, "dist": d_end, "id": ne}, "stD": st_d}
		e = ne
		d_start = d_end
	return {"need": null, "stD": st_d}

func _steer(c: Dictionary, px: float, pz: float, tx: float, tz: float, stop: float) -> void:
	var d: float = _dist(px, pz, tx, tz)
	if d > stop:
		c["x"] = (tx - px) / d
		c["z"] = (tz - pz) / d

func _ai_p1() -> Dictionary:
	var c: Dictionary = {"x": 0.0, "z": 0.0, "act": false, "brake": false}
	var la: Dictionary = _look_ahead(140.0)
	var tp: Dictionary = _train_pos()
	if la["need"] != null:
		var nd: Dictionary = la["need"]
		_steer(c, p1x, p1z, float(nd["x"]), float(nd["z"]), 0.5)
		var d: float = _dist(p1x, p1z, float(nd["x"]), float(nd["z"]))
		if d <= _f("interactRange") * 0.7 and ai_cd1 <= 0.0 and phase != "clear":
			c["act"] = true
			ai_cd1 = 0.3
	else:
		_steer(c, p1x, p1z, float(tp["x"]) + float(tp["ux"]) * 9.0, float(tp["z"]) + float(tp["uz"]) * 9.0 + 2.5, 1.0)
	return c

func _ai_p2() -> Dictionary:
	var c: Dictionary = {"x": 0.0, "z": 0.0, "act": false, "brake": false}
	var tp: Dictionary = _train_pos()
	var la: Dictionary = _look_ahead(70.0)
	var tx: float = float(tp["x"]) - 1.5
	var tz: float = float(tp["z"]) + 3.4
	var bd: float = 1e9
	for i in range(Lc.size()):
		if int(coin_on[i]) == 0:
			continue
		var k: Vector2 = Lc[i]
		var dt2: float = _dist(k.x, k.y, float(tp["x"]), float(tp["z"]))
		var dp: float = _dist(k.x, k.y, p2x, p2z)
		if dt2 <= _f("cabRange") * 0.8 and dp < bd:
			bd = dp
			tx = k.x
			tz = k.y
	_steer(c, p2x, p2z, tx, tz, 0.5)
	if phase == "play" and ai_cd2 <= 0.0 and _dist(p2x, p2z, float(tp["x"]), float(tp["z"])) <= _f("cabRange") * 0.9:
		var nd: Variant = la["need"]
		if nd != null and brake_t <= 0.0 and steam >= _f("brakeCost"):
			var ndd: Dictionary = nd
			var t_t: float = float(ndd["dist"]) / maxf(speed, 2.0)
			var t_p: float = maxf(0.0, _dist(p1x, p1z, float(ndd["x"]), float(ndd["z"])) - _f("interactRange") * 0.7) / _f("p1Speed")
			if t_t < 6.0 and t_p + 0.9 > t_t:
				c["act"] = true
				c["brake"] = true
				ai_cd2 = 0.6
		if not bool(c["act"]):
			var far_ok: bool = true
			if nd != null:
				var nd2: Dictionary = nd
				far_ok = float(nd2["dist"]) > 34.0
			if far_ok and float(la["stD"]) > 20.0 and boost_t <= 0.0 and brake_t <= 0.0 and steam >= _f("boostCost") + 5.0:
				c["act"] = true
				ai_cd2 = 0.6
	return c


# ---------------------------------------------------------------------------
# scene, entities, input, visuals
# ---------------------------------------------------------------------------
var cam: Camera3D = null
var key_light: DirectionalLight3D = null
var rim_light: DirectionalLight3D = null
var floor_body: StaticBody3D = null
var floor_shape: CollisionShape3D = null
var floor_mesh: MeshInstance3D = null
var world_root: Node3D = null
var p1_body: CharacterBody3D = null
var p2_body: CharacterBody3D = null
var hero1: Dictionary = {}
var hero2: Dictionary = {}
var train_root: Node3D = null
var tilt: Node3D = null
var loco_v: Dictionary = {}
var train_yaw: float = 0.0
var _tpl: Dictionary = {}
var _gltf_keep: Array = []
var _mats: Dictionary = {}
var _glow_tex: GradientTexture2D = null
var rails_by_edge: Array = []
var gap_nodes: Array = []
var bridge_nodes: Array = []
var bridge_t: Array = []
var sw_objs: Array = []
var crit_list: Array = []
var coin_list: Array = []
var goal_pos: Vector3 = Vector3.ZERO
var fx_pool: Array = []
var puffs: Array = []
var pops: Array = []
var puff_t: float = 0.0
var shake: float = 0.0
var cam_x: float = 0.0
var cam_z: float = 0.0
var cam_d: float = 24.0
var t_anim: float = 0.0
var ai_on: bool = true
var t_in1: float = 0.0
var t_in2: float = 0.0
var prev_sp: bool = false
var prev_en: bool = false
var prev_tab: bool = false
var prev_r: bool = false
var pad_prev: Dictionary = {}
var banner_t: float = 0.0
var banner_text: String = ""
var banner_sub: String = ""
var hud_root: Control = null
var lbl_tl: Label = null
var lbl_score: Label = null
var lbl_hint: Label = null
var lbl_sub: Label = null
var lbl_banner: Label = null
var map_ctl: Control = null
var sfxr: Node = null
var voice_player: AudioStreamPlayer = null
var voice_cache: Dictionary = {}
var last_voice: float = -10.0
var seat_list: Array = [Vector2(-4.05, -0.35), Vector2(-4.05, 0.35), Vector2(-3.5, -0.35), Vector2(-3.5, 0.35), Vector2(-2.95, -0.35), Vector2(-2.95, 0.35)]

func _ready() -> void:
	_load_params()
	_setup_scene()
	_load_templates()
	_make_players()
	_make_train()
	_make_hud()
	_make_audio()
	_reset_all()

# ---- helpers ----
func _make_body(kind: String, shape: Shape3D, pos: Vector3, parent: Node) -> Node3D:
	var body: Node3D = null
	if kind == "char":
		body = CharacterBody3D.new()
	elif kind == "area":
		body = Area3D.new()
	else:
		body = StaticBody3D.new()
	var cs := CollisionShape3D.new()
	cs.shape = shape
	body.add_child(cs)
	body.position = pos
	parent.add_child(body)
	return body

func _mat(color: Color, emis: float = 0.0, rough: float = 0.8, metal: float = 0.0) -> StandardMaterial3D:
	var key: String = "%s_%s_%s_%s" % [color.to_html(), str(emis), str(rough), str(metal)]
	if _mats.has(key):
		return _mats[key]
	var m := StandardMaterial3D.new()
	m.albedo_color = color
	m.roughness = rough
	m.metallic = metal
	if emis > 0.0:
		m.emission_enabled = true
		m.emission = color
		m.emission_energy_multiplier = emis
	_mats[key] = m
	return m

func _box(parent: Node, size: Vector3, color: Color, pos: Vector3, rz: float = 0.0) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = size
	bm.material = _mat(color)
	mi.mesh = bm
	mi.position = pos
	mi.rotation.z = rz
	parent.add_child(mi)
	return mi

func _cyl(parent: Node, r: float, h: float, color: Color, pos: Vector3, rz: float = 0.0) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var cm := CylinderMesh.new()
	cm.top_radius = r
	cm.bottom_radius = r
	cm.height = h
	cm.radial_segments = 14
	cm.material = _mat(color)
	mi.mesh = cm
	mi.position = pos
	mi.rotation.z = rz
	parent.add_child(mi)
	return mi

func _sph(parent: Node, r: float, color: Color, pos: Vector3) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var sm := SphereMesh.new()
	sm.radius = r
	sm.height = r * 2.0
	sm.radial_segments = 12
	sm.rings = 8
	sm.material = _mat(color)
	mi.mesh = sm
	mi.position = pos
	parent.add_child(mi)
	return mi

func _yaw_of(ux: float, uz: float) -> float:
	return atan2(-uz, ux)

func _lerp_ang(a: float, b: float, k: float) -> float:
	var d: float = b - a
	while d > PI:
		d -= TAU
	while d < -PI:
		d += TAU
	return a + d * k

func _col(h: String) -> Color:
	return Color.from_string(h, Color(1, 1, 1, 1))

# ---- scene setup ----
func _setup_scene() -> void:
	var sky_c: Color = _col(str(TH.get("sky", "#fb923c")))
	var we := WorldEnvironment.new()
	var env := Environment.new()
	var sky := Sky.new()
	var psm := ProceduralSkyMaterial.new()
	psm.sky_top_color = Color(0.29, 0.23, 0.57)
	psm.sky_horizon_color = sky_c.lerp(Color(1.0, 0.8, 0.55), 0.35)
	psm.ground_horizon_color = psm.sky_horizon_color
	psm.ground_bottom_color = Color(0.45, 0.2, 0.1)
	psm.sun_angle_max = 25.0
	sky.sky_material = psm
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_energy = 0.5
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 1.12
	env.glow_enabled = true
	env.glow_intensity = 0.3
	env.fog_enabled = true
	env.fog_light_color = psm.sky_horizon_color
	env.fog_density = 0.002
	we.environment = env
	add_child(we)
	key_light = DirectionalLight3D.new()
	key_light.light_color = Color(1.0, 0.84, 0.63)
	key_light.light_energy = 1.0
	key_light.shadow_enabled = true
	key_light.directional_shadow_max_distance = 90.0
	add_child(key_light)
	key_light.rotation_degrees = Vector3(-52.0, 40.0, 0.0)
	rim_light = DirectionalLight3D.new()
	rim_light.light_color = Color(1.0, 0.54, 0.24)
	rim_light.light_energy = 0.7
	add_child(rim_light)
	rim_light.rotation_degrees = Vector3(-22.0, -150.0, 0.0)
	cam = Camera3D.new()
	cam.fov = 42.0
	cam.far = 800.0
	add_child(cam)
	cam.position = Vector3(0.0, 14.0, 24.0)
	cam.look_at(Vector3(0.0, 1.0, 0.0))
	cam.current = true
	var fb := BoxShape3D.new()
	fb.size = Vector3(200.0, 1.0, 100.0)
	floor_body = _make_body("static", fb, Vector3(0.0, -0.5, 0.0), self) as StaticBody3D
	floor_shape = floor_body.get_child(0) as CollisionShape3D
	floor_mesh = MeshInstance3D.new()
	var rm := PlaneMesh.new()
	rm.size = Vector2(300.0, 150.0)
	rm.material = _mat(Color(0.16, 0.64, 0.79), 0.9, 0.3, 0.1)
	floor_mesh.mesh = rm
	floor_mesh.position = Vector3(0.0, -4.7, 0.0)
	floor_body.add_child(floor_mesh)
	_glow_tex = GradientTexture2D.new()
	var gr := Gradient.new()
	gr.colors = PackedColorArray([Color(1, 1, 1, 1), Color(1, 1, 1, 0)])
	gr.offsets = PackedFloat32Array([0.0, 1.0])
	_glow_tex.gradient = gr
	_glow_tex.fill = GradientTexture2D.FILL_RADIAL
	_glow_tex.fill_from = Vector2(0.5, 0.5)
	_glow_tex.fill_to = Vector2(1.0, 0.5)
	_glow_tex.width = 64
	_glow_tex.height = 64

# ---- GLB templates (GLTFDocument/GLTFState held in _gltf_keep, freed in _exit_tree) ----
func _find_meshes(n: Node, out: Array) -> void:
	if n is MeshInstance3D:
		out.append(n)
	for c in n.get_children():
		_find_meshes(c, out)

func _find_ap(n: Node) -> AnimationPlayer:
	if n is AnimationPlayer:
		return n as AnimationPlayer
	for c in n.get_children():
		var r: AnimationPlayer = _find_ap(c)
		if r != null:
			return r
	return null

# imported pantry GLBs carry StaticBody3D colliders: keep them (shape stays set) but switch them off so they never push the players
func _strip_physics(n: Node) -> void:
	if n is CollisionObject3D:
		(n as CollisionObject3D).collision_layer = 0
		(n as CollisionObject3D).collision_mask = 0
	if n is CollisionShape3D:
		(n as CollisionShape3D).disabled = true
	for c in n.get_children():
		_strip_physics(c)

func _rel_xform(n: Node3D, root: Node3D) -> Transform3D:
	var xf: Transform3D = Transform3D.IDENTITY
	var cur: Node = n
	while cur != null and cur != root:
		if cur is Node3D:
			xf = (cur as Node3D).transform * xf
		cur = cur.get_parent()
	return xf

func _load_templates() -> void:
	for idv in ASSET_IDS:
		var id: String = str(idv)
		var path: String = "res://assets/%s.glb" % id
		if not FileAccess.file_exists(path):
			continue
		var doc := GLTFDocument.new()
		var state := GLTFState.new()
		_gltf_keep.append(doc)
		_gltf_keep.append(state)
		var err: int = doc.append_from_file(ProjectSettings.globalize_path(path), state)
		if err != OK:
			continue
		var n: Node = doc.generate_scene(state)
		if n == null:
			continue
		if not (n is Node3D):
			n.free()
			continue
		var root: Node3D = n as Node3D
		_strip_physics(root)
		var meshes: Array = []
		_find_meshes(root, meshes)
		var mn: Vector3 = Vector3(1e9, 1e9, 1e9)
		var mx: Vector3 = Vector3(-1e9, -1e9, -1e9)
		for m in meshes:
			var mi: MeshInstance3D = m
			var bb: AABB = mi.get_aabb()
			var xf: Transform3D = _rel_xform(mi, root)
			for ix in range(2):
				for iy in range(2):
					for iz in range(2):
						var corner: Vector3 = xf * (bb.position + Vector3(bb.size.x * float(ix), bb.size.y * float(iy), bb.size.z * float(iz)))
						mn = Vector3(minf(mn.x, corner.x), minf(mn.y, corner.y), minf(mn.z, corner.z))
						mx = Vector3(maxf(mx.x, corner.x), maxf(mx.y, corner.y), maxf(mx.z, corner.z))
		if meshes.size() == 0 or mx.y <= mn.y:
			root.free()
			continue
		var ap: AnimationPlayer = _find_ap(root)
		if ap != null:
			for an in ap.get_animation_list():
				var anim: Animation = ap.get_animation(an)
				if anim != null:
					anim.loop_mode = Animation.LOOP_NONE if str(an).to_lower().find("activate") >= 0 else Animation.LOOP_LINEAR
		_tpl[id] = {"node": root, "min": mn, "max": mx}

func _play(h: Dictionary, names: Array, spd: float = 1.0) -> void:
	var apv: Variant = h.get("ap", null)
	if apv == null:
		return
	var ap: AnimationPlayer = apv
	var found: String = ""
	var list: PackedStringArray = ap.get_animation_list()
	for nm in names:
		var want: String = str(nm)
		for an in list:
			if str(an).to_lower() == want:
				found = str(an)
				break
		if found == "":
			for an in list:
				if str(an).to_lower().find(want) >= 0:
					found = str(an)
					break
		if found != "":
			break
	if found == "":
		return
	ap.speed_scale = spd
	if str(h.get("cur", "")) != found:
		ap.play(found, 0.15)
		h["cur"] = found

func _visual(id: String, h: float, yaw: float, proc_kind: String, sy: float = 1.0, w: float = 0.0, tint: Color = Color(1, 1, 1, 1), tinted: bool = false) -> Dictionary:
	var root := Node3D.new()
	var d: Dictionary = {"root": root, "ap": null, "cur": ""}
	if _tpl.has(id):
		var T: Dictionary = _tpl[id]
		var model: Node3D = (T["node"] as Node3D).duplicate() as Node3D
		var mn: Vector3 = T["min"]
		var mx: Vector3 = T["max"]
		var s: float = 1.0
		if h > 0.0:
			s = h / maxf(0.01, mx.y - mn.y)
		elif w > 0.0:
			s = w / maxf(0.01, mx.x - mn.x)
		var wrap := Node3D.new()
		wrap.rotation.y = yaw
		root.add_child(wrap)
		wrap.add_child(model)
		model.scale = Vector3(s, s * sy, s)
		model.position = Vector3(-(mn.x + mx.x) * 0.5 * s, -mn.y * s * sy, -(mn.z + mx.z) * 0.5 * s)
		if tinted:
			var ms: Array = []
			_find_meshes(model, ms)
			for m in ms:
				var mi: MeshInstance3D = m
				if mi.mesh == null:
					continue
				for si in range(mi.mesh.get_surface_count()):
					var om: Material = mi.get_active_material(si)
					if om is StandardMaterial3D:
						var dm: StandardMaterial3D = (om as StandardMaterial3D).duplicate() as StandardMaterial3D
						dm.albedo_color = tint
						mi.set_surface_override_material(si, dm)
		d["ap"] = _find_ap(model)
		_play(d, ["idle"])
	else:
		root.add_child(_proc_for(proc_kind, tint))
	return d

func _proc_for(kind: String, tint: Color) -> Node3D:
	var g := Node3D.new()
	var wood: Color = Color(0.73, 0.51, 0.29)
	var dark: Color = Color(0.17, 0.15, 0.13)
	var red: Color = Color(0.76, 0.2, 0.12)
	if kind == "loco":
		_cyl(g, 0.5, 1.7, red, Vector3(0.35, 1.1, 0.0), PI / 2.0)
		_box(g, Vector3(0.9, 1.2, 1.15), red, Vector3(-0.75, 1.15, 0.0))
		_box(g, Vector3(1.05, 0.12, 1.3), dark, Vector3(-0.75, 1.8, 0.0))
	elif kind == "cow":
		var wh: Color = Color(0.96, 0.94, 0.9)
		_box(g, Vector3(0.9, 0.5, 0.45), wh, Vector3(0.0, 0.55, 0.0))
		_box(g, Vector3(0.32, 0.32, 0.34), wh, Vector3(0.55, 0.78, 0.0))
		_box(g, Vector3(0.28, 0.22, 0.38), Color(0.95, 0.7, 0.7), Vector3(0.74, 0.7, 0.0))
		_box(g, Vector3(0.3, 0.25, 0.47), Color(0.1, 0.1, 0.12), Vector3(-0.15, 0.62, 0.0))
		for lx in [-0.3, 0.3]:
			for lz in [-0.15, 0.15]:
				_box(g, Vector3(0.1, 0.35, 0.1), wh, Vector3(float(lx), 0.17, float(lz)))
	elif kind == "koala":
		var gc: Color = Color(0.55, 0.56, 0.6)
		_sph(g, 0.34, gc, Vector3(0.0, 0.42, 0.0))
		_sph(g, 0.26, gc, Vector3(0.1, 0.85, 0.0))
		_sph(g, 0.13, Color(0.79, 0.81, 0.84), Vector3(0.08, 1.0, -0.2))
		_sph(g, 0.13, Color(0.79, 0.81, 0.84), Vector3(0.08, 1.0, 0.2))
	elif kind == "hero":
		var cap := MeshInstance3D.new()
		var cm := CapsuleMesh.new()
		cm.radius = 0.3
		cm.height = 1.3
		cm.material = _mat(tint, 0.0, 0.55)
		cap.mesh = cm
		cap.position = Vector3(0.0, 0.75, 0.0)
		g.add_child(cap)
		_sph(g, 0.28, Color(0.95, 0.79, 0.63), Vector3(0.0, 1.5, 0.0))
		_box(g, Vector3(0.5, 0.14, 0.5), tint, Vector3(0.0, 1.75, 0.0))
	elif kind == "pad":
		_cyl(g, 0.6, 0.22, dark, Vector3(0.0, 0.11, 0.0))
		_cyl(g, 0.5, 0.1, Color(0.98, 0.8, 0.08), Vector3(0.0, 0.6, 0.0))
		_cyl(g, 0.12, 0.4, Color(0.88, 0.11, 0.28), Vector3(0.0, 0.35, 0.0))
	elif kind == "flag":
		_cyl(g, 0.07, 3.2, Color(0.8, 0.84, 0.87), Vector3(0.0, 1.6, 0.0))
		_box(g, Vector3(1.3, 0.8, 0.05), Color(0.94, 0.27, 0.27), Vector3(0.7, 2.8, 0.0))
		_box(g, Vector3(1.6, 0.22, 1.0), wood, Vector3(0.0, 0.11, 0.0))
	elif kind == "coin":
		var cn := _cyl(g, 0.38, 0.1, _col(str(TH.get("accent", "#fde047"))), Vector3.ZERO)
		cn.rotation.x = PI / 2.0
	elif kind == "bridge":
		_box(g, Vector3(2.0, 0.14, 2.0), wood, Vector3.ZERO)
		_box(g, Vector3(2.0, 0.35, 0.1), Color(0.48, 0.29, 0.13), Vector3(0.0, 0.3, 1.0))
		_box(g, Vector3(2.0, 0.35, 0.1), Color(0.48, 0.29, 0.13), Vector3(0.0, 0.3, -1.0))
	return g

func _proc_chassis() -> Node3D:
	var g := Node3D.new()
	var dark: Color = Color(0.17, 0.15, 0.13)
	_box(g, Vector3(4.6, 0.4, 1.5), dark, Vector3(0.2, 0.5, 0.0))
	_cyl(g, 0.2, 0.9, dark, Vector3(1.55, 1.15, 0.0))
	_cyl(g, 0.3, 0.2, dark, Vector3(1.55, 1.65, 0.0))
	_box(g, Vector3(0.9, 0.35, 1.5), Color(0.76, 0.2, 0.12), Vector3(2.65, 0.35, 0.0), -0.35)
	for wx in [-1.4, -0.4, 0.6, 1.6]:
		_cyl(g, 0.36, 0.14, Color(0.81, 0.84, 0.87), Vector3(float(wx), 0.36, 0.78), PI / 2.0)
		_cyl(g, 0.36, 0.14, Color(0.81, 0.84, 0.87), Vector3(float(wx), 0.36, -0.78), PI / 2.0)
	return g

func _proc_tender() -> Node3D:
	var g := Node3D.new()
	var dark: Color = Color(0.17, 0.15, 0.13)
	_box(g, Vector3(1.7, 0.7, 1.15), dark, Vector3(0.0, 0.7, 0.0))
	_box(g, Vector3(1.5, 0.15, 1.0), Color(0.08, 0.08, 0.1), Vector3(0.0, 1.1, 0.0))
	for wx in [-0.5, 0.5]:
		_cyl(g, 0.28, 0.14, Color(0.81, 0.84, 0.87), Vector3(float(wx), 0.3, 0.6), PI / 2.0)
		_cyl(g, 0.28, 0.14, Color(0.81, 0.84, 0.87), Vector3(float(wx), 0.3, -0.6), PI / 2.0)
	g.scale = Vector3(1.25, 1.25, 1.25)
	return g

# ---- persistent entities ----
func _make_players() -> void:
	var cap := CapsuleShape3D.new()
	cap.radius = 0.4
	cap.height = 1.6
	p1_body = _make_body("char", cap, Vector3.ZERO, self) as CharacterBody3D
	(p1_body.get_child(0) as CollisionShape3D).position.y = 0.8
	var cap2 := CapsuleShape3D.new()
	cap2.radius = 0.4
	cap2.height = 1.6
	p2_body = _make_body("char", cap2, Vector3.ZERO, self) as CharacterBody3D
	(p2_body.get_child(0) as CollisionShape3D).position.y = 0.8
	hero1 = _make_hero(p1_body, Color(0.22, 0.88, 1.0), Color(0.5, 0.91, 1.0), "P1")
	hero2 = _make_hero(p2_body, Color(1.0, 0.42, 0.84), Color(1.0, 0.63, 0.88), "P2")

func _make_hero(body: Node3D, ring_col: Color, tint: Color, label: String) -> Dictionary:
	var v: Dictionary = _visual("anim_hero_racer", 1.6, PI / 2.0, "hero", 1.0, 0.0, tint, true)
	var vr: Node3D = v["root"]
	body.add_child(vr)
	var ring := MeshInstance3D.new()
	var tm := TorusMesh.new()
	tm.inner_radius = 0.78
	tm.outer_radius = 0.9
	tm.material = _add_mat(ring_col, null)
	ring.mesh = tm
	ring.position = Vector3(0.0, 0.06, 0.0)
	body.add_child(ring)
	var lb := Label3D.new()
	lb.text = label
	lb.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	lb.no_depth_test = true
	lb.font_size = 56
	lb.pixel_size = 0.012
	lb.outline_size = 12
	lb.modulate = ring_col
	lb.position = Vector3(0.0, 2.5, 0.0)
	body.add_child(lb)
	v["yaw"] = 0.0
	v["y"] = 0.0
	return v

func _add_mat(color: Color, tex: Texture2D) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	m.albedo_color = color
	if tex != null:
		m.albedo_texture = tex
		m.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	return m

func _make_train() -> void:
	if has_node("TrainRoot"):
		var old_root: Node = get_node("TrainRoot")
		remove_child(old_root)
		old_root.free()
	train_root = Node3D.new()
	train_root.name = "TrainRoot"
	add_child(train_root)
	tilt = Node3D.new()
	train_root.add_child(tilt)
	loco_v = _visual("vehicle_train_locomotive", 2.3, 0.0, "loco")
	var lr: Node3D = loco_v["root"]
	lr.position = Vector3(0.2, 0.7, 0.0)
	tilt.add_child(lr)
	tilt.add_child(_proc_chassis())
	var td: Node3D = _proc_tender()
	td.position = Vector3(-3.5, 0.0, 0.0)
	tilt.add_child(td)

# ---- HUD ----
func _hud_box(pos: Vector2, size: Vector2, fs: int, col: Color, align: int) -> Label:
	var bg := ColorRect.new()
	bg.color = Color(0.125, 0.047, 0.157, 0.74)
	bg.position = pos
	bg.size = size
	hud_root.add_child(bg)
	var lb := Label.new()
	lb.position = Vector2(8.0, 3.0)
	lb.size = size - Vector2(16.0, 6.0)
	lb.horizontal_alignment = align
	lb.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	lb.clip_text = true
	lb.add_theme_font_size_override("font_size", fs)
	lb.add_theme_color_override("font_color", col)
	bg.add_child(lb)
	return lb

func _make_hud() -> void:
	var layer := CanvasLayer.new()
	add_child(layer)
	hud_root = Control.new()
	hud_root.size = Vector2(1280.0, 720.0)
	hud_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	layer.add_child(hud_root)
	lbl_tl = _hud_box(Vector2(12.0, 8.0), Vector2(156.0, 84.0), 13, Color(1.0, 0.9, 0.7), HORIZONTAL_ALIGNMENT_LEFT)
	lbl_score = _hud_box(Vector2(1092.0, 8.0), Vector2(176.0, 84.0), 22, Color(0.99, 0.88, 0.28), HORIZONTAL_ALIGNMENT_RIGHT)
	lbl_hint = _hud_box(Vector2(180.0, 8.0), Vector2(904.0, 46.0), 13, Color(1.0, 0.94, 0.55), HORIZONTAL_ALIGNMENT_CENTER)
	lbl_sub = _hud_box(Vector2(180.0, 58.0), Vector2(904.0, 34.0), 13, Color(1.0, 0.97, 0.93), HORIZONTAL_ALIGNMENT_CENTER)
	map_ctl = Control.new()
	map_ctl.position = Vector2(12.0, 626.0)
	map_ctl.size = Vector2(1256.0, 84.0)
	map_ctl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	map_ctl.draw.connect(_draw_map)
	hud_root.add_child(map_ctl)
	lbl_banner = Label.new()
	lbl_banner.position = Vector2(240.0, 180.0)
	lbl_banner.size = Vector2(800.0, 120.0)
	lbl_banner.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	lbl_banner.add_theme_font_size_override("font_size", 40)
	lbl_banner.add_theme_color_override("font_color", Color(0.99, 0.88, 0.28))
	lbl_banner.add_theme_color_override("font_outline_color", Color(0.3, 0.1, 0.05))
	lbl_banner.add_theme_constant_override("outline_size", 10)
	hud_root.add_child(lbl_banner)

func _make_audio() -> void:
	# the dummy audio driver of headless runs leaks playback objects at exit, so skip audio there
	if DisplayServer.get_name() == "headless":
		return
	voice_player = AudioStreamPlayer.new()
	add_child(voice_player)
	if ResourceLoader.exists("res://scripts/sfxr.gd"):
		var scr: Variant = load("res://scripts/sfxr.gd")
		if scr != null and scr is GDScript:
			var inst: Variant = (scr as GDScript).new()
			if inst is Node:
				sfxr = inst as Node
				add_child(sfxr)

func _sfx(kind: String) -> void:
	if sfxr != null and sfxr.has_method("play_sfx"):
		sfxr.call("play_sfx", kind)

func _say(clip: String) -> void:
	var now: float = Time.get_ticks_msec() / 1000.0
	if now - last_voice < 2.6 or voice_player == null:
		return
	var path: String = "res://voices/godot_vorbis/" + clip + ".ogg"
	if not voice_cache.has(clip):
		if FileAccess.file_exists(path):
			var st: AudioStreamOggVorbis = AudioStreamOggVorbis.load_from_file(ProjectSettings.globalize_path(path))
			voice_cache[clip] = st
		else:
			voice_cache[clip] = null
	var s: Variant = voice_cache[clip]
	if s != null:
		last_voice = now
		voice_player.stream = s as AudioStream
		voice_player.play()

# ---- world build (per level) ----
func _in_chasm(x: float, z: float) -> bool:
	for i in range(Le.size()):
		var E: Dictionary = Le[i]
		if int(E["gap"]) == 0:
			continue
		var a: Vector2 = Ln[int(E["a"])]
		var ux: float = float(E["ux"])
		var uz: float = float(E["uz"])
		var rx: float = x - a.x
		var rz: float = z - a.y
		var al: float = rx * ux + rz * uz
		var la: float = -rx * uz + rz * ux
		if al > 0.8 and al < float(E["len"]) - 0.8 and absf(la) < _f("chasmHalf"):
			return true
	return false

func _over_chasm(x: float, z: float) -> bool:
	for i in range(Le.size()):
		var E: Dictionary = Le[i]
		if int(E["gap"]) == 0:
			continue
		var a: Vector2 = Ln[int(E["a"])]
		var ux: float = float(E["ux"])
		var uz: float = float(E["uz"])
		var rx: float = x - a.x
		var rz: float = z - a.y
		var al: float = rx * ux + rz * uz
		var la: float = -rx * uz + rz * ux
		if al > 0.2 and al < float(E["len"]) - 0.2 and absf(la) < _f("chasmHalf") + 1.2:
			return true
	return false

func _pt_on(e: int, u: float, lat: float) -> Vector2:
	var E: Dictionary = Le[e]
	var a: Vector2 = Ln[int(E["a"])]
	var ln: float = float(E["len"])
	var ux: float = float(E["ux"])
	var uz: float = float(E["uz"])
	return Vector2(a.x + ux * ln * u - uz * lat, a.y + uz * ln * u + ux * lat)

func _tile_mesh(t: float, depth: float) -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var h: float = t * 0.5
	var faces: Array = [
		[Vector3(0, 1, 0), Vector3(-h, 0, -h), Vector3(h, 0, -h), Vector3(h, 0, h), Vector3(-h, 0, h)],
		[Vector3(0, 0, 1), Vector3(-h, 0, h), Vector3(h, 0, h), Vector3(h, -depth, h), Vector3(-h, -depth, h)],
		[Vector3(0, 0, -1), Vector3(h, 0, -h), Vector3(-h, 0, -h), Vector3(-h, -depth, -h), Vector3(h, -depth, -h)],
		[Vector3(1, 0, 0), Vector3(h, 0, h), Vector3(h, 0, -h), Vector3(h, -depth, -h), Vector3(h, -depth, h)],
		[Vector3(-1, 0, 0), Vector3(-h, 0, -h), Vector3(-h, 0, h), Vector3(-h, -depth, h), Vector3(-h, -depth, -h)]]
	for f in faces:
		var fa: Array = f
		var nrm: Vector3 = fa[0]
		var order: Array = [1, 2, 3, 1, 3, 4]
		for oi in order:
			var v: Vector3 = fa[int(oi)]
			var k: float = 0.28 + 0.72 * minf(1.0, (v.y + depth) / depth)
			st.set_normal(nrm)
			st.set_color(Color(k, k * 0.96, k * 0.92, 1.0))
			st.add_vertex(v)
	return st.commit()

func _ties(parent: Node, ln: float, color: Color, spacing: float) -> void:
	var n: int = maxi(1, int(floor(ln / spacing)))
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	var bm := BoxMesh.new()
	bm.size = Vector3(0.3, 0.1, 1.7)
	bm.material = _mat(color)
	mm.mesh = bm
	mm.instance_count = n
	for i in range(n):
		mm.set_instance_transform(i, Transform3D(Basis.IDENTITY, Vector3((float(i) + 0.5) * ln / float(n), 0.05, 0.0)))
	var mmi := MultiMeshInstance3D.new()
	mmi.multimesh = mm
	parent.add_child(mmi)

func _build_world() -> void:
	if world_root != null:
		remove_child(world_root)
		world_root.queue_free()
	world_root = Node3D.new()
	add_child(world_root)
	rails_by_edge = []
	gap_nodes = []
	bridge_nodes = []
	bridge_t = []
	sw_objs = []
	crit_list = []
	coin_list = []
	var steel: Color = Color(0.81, 0.84, 0.87)
	var wood: Color = Color(0.48, 0.29, 0.13)
	var wood2: Color = Color(0.73, 0.51, 0.29)
	var accent: Color = _col(str(TH.get("accent", "#fde047")))
	var tile: float = 2.0
	var x0: float = floorf((L_bx0 - 18.0) / tile) * tile
	var x1: float = L_bx1 + 40.0
	var z0: float = floorf((L_bz0 - 16.0) / tile) * tile
	var z1: float = L_bz1 + 26.0
	# collider floor + river
	var fbox: BoxShape3D = floor_shape.shape as BoxShape3D
	fbox.size = Vector3(x1 - x0 + 4.0, 1.0, z1 - z0 + 4.0)
	floor_body.position = Vector3((x0 + x1) * 0.5, -0.5, (z0 + z1) * 0.5)
	var rmesh: PlaneMesh = floor_mesh.mesh as PlaneMesh
	rmesh.size = Vector2(x1 - x0 + 40.0, z1 - z0 + 40.0)
	# canyon-holed ground tiles
	var pts: Array = []
	var gx: float = x0 + 1.0
	while gx < x1:
		var gz: float = z0 + 1.0
		while gz < z1:
			if not _in_chasm(gx, gz):
				pts.append(Vector2(gx, gz))
			gz += tile
		gx += tile
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.use_colors = true
	var tm: ArrayMesh = _tile_mesh(tile, 5.0)
	var tmat := StandardMaterial3D.new()
	tmat.vertex_color_use_as_albedo = true
	tmat.roughness = 0.95
	tm.surface_set_material(0, tmat)
	mm.mesh = tm
	mm.instance_count = pts.size()
	var gcol: Color = _col(str(TH.get("ground", "#b45309")))
	for i in range(pts.size()):
		var pv: Vector2 = pts[i]
		mm.set_instance_transform(i, Transform3D(Basis.IDENTITY, Vector3(pv.x, 0.0, pv.y)))
		var hsh: float = float((int(floor(pv.x)) * 73 + int(floor(pv.y)) * 131) & 15) / 15.0
		mm.set_instance_color(i, gcol * (0.93 + hsh * 0.14))
	var tiles := MultiMeshInstance3D.new()
	tiles.multimesh = mm
	world_root.add_child(tiles)
	# rails, ties, bridges, beacons
	for i in range(Le.size()):
		var E: Dictionary = Le[i]
		var a: Vector2 = Ln[int(E["a"])]
		var ln: float = float(E["len"])
		var g := Node3D.new()
		g.position = Vector3(a.x, 0.0, a.y)
		g.rotation.y = _yaw_of(float(E["ux"]), float(E["uz"]))
		world_root.add_child(g)
		var rails: Array = []
		gap_nodes.append(null)
		bridge_nodes.append(null)
		bridge_t.append(0.0)
		if int(E["gap"]) == 0:
			_box(g, Vector3(ln, 0.06, 2.0), Color(0.54, 0.35, 0.17), Vector3(ln * 0.5, 0.03, 0.0))
			_ties(g, ln, wood, 0.9)
			for rz in [-0.6, 0.6]:
				rails.append(_box(g, Vector3(ln, 0.12, 0.12), steel, Vector3(ln * 0.5, 0.16, float(rz))))
		else:
			var bg := Node3D.new()
			var nseg: int = maxi(2, int(round(ln / 2.2)))
			var sw_len: float = ln / float(nseg)
			_box(bg, Vector3(ln, 0.12, 2.0), wood2, Vector3(ln * 0.5, 0.0, 0.0))
			_ties(bg, ln, wood2, 0.9)
			for rz in [-0.6, 0.6]:
				_box(bg, Vector3(ln, 0.12, 0.12), steel, Vector3(ln * 0.5, 0.16, float(rz)))
			for k in range(nseg):
				var bv: Dictionary = _visual("landmark_wooden_bridge", 0.0, 0.0, "bridge", 0.55, sw_len * 0.95)
				var br: Node3D = bv["root"]
				br.position = Vector3((float(k) + 0.5) * sw_len, 0.05, 0.0)
				bg.add_child(br)
			bg.visible = false
			g.add_child(bg)
			bridge_nodes[i] = bg
			var gg := Node3D.new()
			var gm := MeshInstance3D.new()
			var pm := PlaneMesh.new()
			pm.size = Vector2(ln, 1.8)
			pm.material = _add_mat(Color(accent.r, accent.g, accent.b, 0.22), null)
			gm.mesh = pm
			gm.position = Vector3(ln * 0.5, 0.2, 0.0)
			gg.add_child(gm)
			_cyl(gg, 0.08, 2.6, accent, Vector3(ln * 0.5, 1.3, 2.4))
			var sign_n := _box(gg, Vector3(1.1, 0.75, 0.1), accent, Vector3(ln * 0.5, 2.8, 2.4))
			var rg := MeshInstance3D.new()
			var tm2 := TorusMesh.new()
			tm2.inner_radius = 0.93
			tm2.outer_radius = 1.0
			tm2.material = _add_mat(Color(accent.r, accent.g, accent.b, 0.7), null)
			rg.mesh = tm2
			rg.position = Vector3(ln * 0.5, 0.25, 0.0)
			var rr: float = _f("interactRange")
			rg.scale = Vector3(rr, 1.0, rr)
			gg.add_child(rg)
			gg.set_meta("sign", sign_n)
			gg.set_meta("ring", rg)
			g.add_child(gg)
			gap_nodes[i] = gg
		rails_by_edge.append(rails)
	# switches, buffer stops
	for i in range(Ln.size()):
		var n: Vector2 = Ln[i]
		var oo: Array = Lo[i]
		sw_objs.append(null)
		if oo.size() > 1:
			var e0: Dictionary = Le[int(oo[0])]
			var padv: Dictionary = _visual("anim_plat_spring_bounce", 0.8, 0.0, "pad")
			var pr: Node3D = padv["root"]
			pr.position = Vector3(n.x, 0.0, n.y + (-2.3 if float(e0["uz"]) > 0.0 else 2.3))
			world_root.add_child(pr)
			var arrow := MeshInstance3D.new()
			var cm := CylinderMesh.new()
			cm.top_radius = 0.0
			cm.bottom_radius = 0.4
			cm.height = 1.3
			cm.material = _mat(Color(0.49, 1.0, 0.42), 0.9)
			arrow.mesh = cm
			arrow.rotation.z = -PI / 2.0
			var arrow_root := Node3D.new()
			arrow_root.add_child(arrow)
			world_root.add_child(arrow_root)
			var ring := MeshInstance3D.new()
			var tm3 := TorusMesh.new()
			tm3.inner_radius = 0.93
			tm3.outer_radius = 1.0
			tm3.material = _add_mat(Color(0.49, 1.0, 0.42, 0.5), null)
			ring.mesh = tm3
			ring.position = Vector3(n.x, 0.22, n.y)
			var rr2: float = _f("interactRange")
			ring.scale = Vector3(rr2, 1.0, rr2)
			world_root.add_child(ring)
			sw_objs[i] = {"pad": padv, "arrow": arrow_root, "ring": ring}
		elif oo.size() == 0 and i != L_goal:
			var ein: Dictionary = {}
			for ee in Le:
				var ed: Dictionary = ee
				if int(ed["b"]) == i:
					ein = ed
			var bs := Node3D.new()
			bs.position = Vector3(n.x, 0.0, n.y)
			bs.rotation.y = _yaw_of(float(ein["ux"]), float(ein["uz"]))
			world_root.add_child(bs)
			_box(bs, Vector3(0.4, 1.0, 2.0), Color(0.76, 0.2, 0.12), Vector3(0.4, 0.5, 0.0))
			_box(bs, Vector3(0.42, 0.25, 2.02), Color(0.96, 0.94, 0.9), Vector3(0.4, 0.75, 0.0))
	# goal
	var gn: Vector2 = Ln[L_goal]
	var ge: Dictionary = {}
	for ee2 in Le:
		var ed2: Dictionary = ee2
		if int(ed2["b"]) == L_goal:
			ge = ed2
	var gux: float = float(ge["ux"])
	var guz: float = float(ge["uz"])
	var fv: Dictionary = _visual("plat_goal_flagpole", 4.6, 0.0, "flag")
	var fr: Node3D = fv["root"]
	fr.position = Vector3(gn.x + gux * 3.0, 0.0, gn.y + guz * 3.0 - 3.4)
	world_root.add_child(fr)
	var pg := Node3D.new()
	pg.position = Vector3(gn.x + gux * 7.0, 0.0, gn.y + guz * 7.0 + 3.6)
	world_root.add_child(pg)
	_cyl(pg, 0.09, 5.2, steel, Vector3(0.0, 2.6, 0.0))
	_box(pg, Vector3(2.2, 1.3, 0.06), Color(0.13, 0.77, 0.37), Vector3(1.15, 4.4, 0.0))
	_box(pg, Vector3(0.7, 0.65, 0.07), Color(0.96, 0.94, 0.9), Vector3(0.55, 4.7, 0.0))
	_box(pg, Vector3(0.7, 0.65, 0.07), Color(0.96, 0.94, 0.9), Vector3(1.65, 4.1, 0.0))
	_box(world_root, Vector3(7.0, 0.3, 4.0), wood2, Vector3(gn.x + gux * 4.5, 0.15, gn.y + guz * 4.5 + 0.5))
	goal_pos = Vector3(gn.x + gux * 4.5, 0.0, gn.y + guz * 4.5 + 2.2)
	# stations + critters
	for i in range(Ls.size()):
		var s: Dictionary = Ls[i]
		var E2: Dictionary = Le[int(s["e"])]
		var side: float = -1.0 if float(E2["ux"]) >= 0.0 else 1.0
		var p: Vector2 = _pt_on(int(s["e"]), float(s["u"]), 2.6 * side)
		_box(world_root, Vector3(2.6, 0.3, 1.9), wood2, Vector3(p.x, 0.15, p.y))
		_cyl(world_root, 0.06, 1.8, wood, Vector3(p.x - 1.0, 0.9, p.y - 0.7 * side))
		_box(world_root, Vector3(0.7, 0.45, 0.06), accent, Vector3(p.x - 1.0, 1.8, p.y - 0.7 * side))
		var kind: String = str(s["kind"])
		var cv: Dictionary = {}
		if kind == "cow":
			cv = _visual("anim_dairy_cow", 1.25, 0.0, "cow")
		else:
			cv = _visual("anim_koala_cute", 0.95, PI / 2.0, "koala")
		var cr: Node3D = cv["root"]
		cr.position = Vector3(p.x, 0.3, p.y)
		cr.rotation.y = _yaw_of(0.0, side)
		world_root.add_child(cr)
		crit_list.append({"v": cv, "st": 0, "t": 0.0, "x": p.x, "z": p.y, "slot": 0, "sx": p.x, "sy": 0.3, "sz": p.y, "k": 0})
	# coins
	for i in range(Lc.size()):
		var c: Vector2 = Lc[i]
		var kv: Dictionary = _visual("plat_star_coin", 0.85, 0.0, "coin")
		var kr: Node3D = kv["root"]
		kr.position = Vector3(c.x, 1.0, c.y)
		world_root.add_child(kr)
		coin_list.append(kv)
	# decor
	var rnd := RandomNumberGenerator.new()
	rnd.seed = 7 + lvl * 101
	var mesa_cols: Array = [Color(0.76, 0.25, 0.05), Color(0.71, 0.33, 0.04), Color(0.6, 0.2, 0.07), Color(0.85, 0.47, 0.02)]
	for i in range(34):
		var w: float = 8.0 + rnd.randf() * 18.0
		var h: float = 7.0 + rnd.randf() * 20.0
		var d: float = 8.0 + rnd.randf() * 14.0
		var mx: float = L_bx0 - 10.0 + rnd.randf() * (L_bx1 - L_bx0 + 60.0)
		var mz: float = L_bz0 - 24.0 - rnd.randf() * 40.0
		_box(world_root, Vector3(w, h, d), mesa_cols[i % 4], Vector3(mx, h * 0.5 - 1.0, mz))
	for i in range(70):
		var rx: float = L_bx0 + rnd.randf() * (L_bx1 - L_bx0)
		var rz2: float = (L_bz0 - 2.0 - rnd.randf() * 12.0) if rnd.randf() < 0.55 else (L_bz1 + 3.0 + rnd.randf() * 14.0)
		if _in_chasm(rx, rz2):
			continue
		if rnd.randf() < 0.5:
			var cg := Node3D.new()
			cg.position = Vector3(rx, 0.0, rz2)
			world_root.add_child(cg)
			var gc: Color = Color(0.25, 0.49, 0.23)
			_cyl(cg, 0.28, 2.2, gc, Vector3(0.0, 1.1, 0.0))
			_cyl(cg, 0.18, 0.9, gc, Vector3(0.5, 1.4, 0.0))
			_cyl(cg, 0.18, 0.7, gc, Vector3(-0.45, 1.0, 0.0))
		else:
			_sph(world_root, 0.4 + rnd.randf() * 0.5, Color(0.55, 0.29, 0.11), Vector3(rx, 0.3, rz2))
	if p1_body != null:
		p1_body.position = Vector3(p1x, 0.0, p1z)
		p2_body.position = Vector3(p2x, 0.0, p2z)

# ---------------------------------------------------------------------------
# input, players, loop
# ---------------------------------------------------------------------------
func _move_players(_dt: float, c1: Dictionary, c2: Dictionary) -> void:
	_move_one(p1_body, c1, _f("p1Speed"), 1)
	_move_one(p2_body, c2, _f("p2Speed"), 2)

func _move_one(body: CharacterBody3D, c: Dictionary, spd: float, which: int) -> void:
	if body == null:
		return
	var cx: float = float(c["x"])
	var cz: float = float(c["z"])
	var l: float = sqrt(cx * cx + cz * cz)
	if l > 1.0:
		cx /= l
		cz /= l
	var mv: int = 1 if l > 0.1 else 0
	body.velocity = Vector3(cx * spd, -2.0, cz * spd)
	body.move_and_slide()
	var nx: float = clampf(body.position.x, L_bx0, L_bx1)
	var nz: float = clampf(body.position.z, L_bz0, L_bz1)
	body.position = Vector3(nx, body.position.y, nz)
	if which == 1:
		p1x = nx
		p1z = nz
		p1mv = mv
		if mv == 1:
			p1fx = cx
			p1fz = cz
	else:
		p2x = nx
		p2z = nz
		p2mv = mv
		if mv == 1:
			p2fx = cx
			p2fz = cz

func _axis(neg: bool, pos: bool) -> float:
	return (1.0 if pos else 0.0) - (1.0 if neg else 0.0)

func _read_human() -> Dictionary:
	var k1l: bool = Input.is_key_pressed(KEY_A) or (Input.is_action_pressed("move_left") and not Input.is_key_pressed(KEY_LEFT))
	var k1r: bool = Input.is_key_pressed(KEY_D) or (Input.is_action_pressed("move_right") and not Input.is_key_pressed(KEY_RIGHT))
	var k1u: bool = Input.is_key_pressed(KEY_W) or (Input.is_action_pressed("move_forward") and not Input.is_key_pressed(KEY_UP))
	var k1d: bool = Input.is_key_pressed(KEY_S) or (Input.is_action_pressed("move_back") and not Input.is_key_pressed(KEY_DOWN))
	var c1: Dictionary = {"x": _axis(k1l, k1r), "z": _axis(k1u, k1d), "act": false, "brake": false}
	var c2: Dictionary = {"x": _axis(Input.is_key_pressed(KEY_LEFT), Input.is_key_pressed(KEY_RIGHT)), "z": _axis(Input.is_key_pressed(KEY_UP), Input.is_key_pressed(KEY_DOWN)), "act": false, "brake": false}
	var enter_key: bool = Input.is_key_pressed(KEY_ENTER) or Input.is_key_pressed(KEY_KP_ENTER)
	var sp: bool = Input.is_key_pressed(KEY_SPACE) or Input.is_action_pressed("jump") or (Input.is_action_pressed("ui_accept") and not enter_key)
	if sp and not prev_sp:
		c1["act"] = true
	prev_sp = sp
	if enter_key and not prev_en:
		c2["act"] = true
		c2["brake"] = Input.is_key_pressed(KEY_DOWN)
	prev_en = enter_key
	for d in Input.get_connected_joypads():
		var dev: int = int(d)
		var tg: Dictionary = c1 if dev % 2 == 0 else c2
		var ax: float = Input.get_joy_axis(dev, JOY_AXIS_LEFT_X)
		var az: float = Input.get_joy_axis(dev, JOY_AXIS_LEFT_Y)
		if absf(ax) < 0.18:
			ax = 0.0
		if absf(az) < 0.18:
			az = 0.0
		if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_LEFT):
			ax -= 1.0
		if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_RIGHT):
			ax += 1.0
		if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_UP):
			az -= 1.0
		if Input.is_joy_button_pressed(dev, JOY_BUTTON_DPAD_DOWN):
			az += 1.0
		tg["x"] = float(tg["x"]) + ax
		tg["z"] = float(tg["z"]) + az
		var a: bool = Input.is_joy_button_pressed(dev, JOY_BUTTON_A)
		var b: bool = Input.is_joy_button_pressed(dev, JOY_BUTTON_B) or Input.is_joy_button_pressed(dev, JOY_BUTTON_X)
		var was: bool = bool(pad_prev.get(dev, false))
		if (a or b) and not was:
			tg["act"] = true
			if dev % 2 == 1 and (b or az > 0.5):
				tg["brake"] = true
		pad_prev[dev] = a or b
	if absf(float(c1["x"])) > 0.01 or absf(float(c1["z"])) > 0.01 or bool(c1["act"]):
		t_in1 = sim_time
	if absf(float(c2["x"])) > 0.01 or absf(float(c2["z"])) > 0.01 or bool(c2["act"]):
		t_in2 = sim_time
	return {"c1": c1, "c2": c2}

func _ai_roles() -> Dictionary:
	if not ai_on:
		return {"r1": false, "r2": false}
	return {"r1": sim_time - t_in1 > 4.0, "r2": sim_time - t_in2 > 4.0}

func _physics_process(delta: float) -> void:
	var dt: float = minf(delta, 0.05)
	var hum: Dictionary = _read_human()
	var r: Dictionary = _ai_roles()
	var c1: Dictionary = hum["c1"]
	var c2: Dictionary = hum["c2"]
	var alive: bool = phase != "win" and phase != "lose"
	if bool(r["r1"]):
		c1 = _ai_p1() if alive else {"x": 0.0, "z": 0.0, "act": false, "brake": false}
	if bool(r["r2"]):
		c2 = _ai_p2() if alive else {"x": 0.0, "z": 0.0, "act": false, "brake": false}
	_sim_step(dt, c1, c2)

func _process(delta: float) -> void:
	var tab: bool = Input.is_key_pressed(KEY_TAB)
	if tab and not prev_tab:
		ai_on = not ai_on
		_pop(Vector3(p1x, 3.0, p1z), "AI BUDDY ON" if ai_on else "AI BUDDY OFF", Color(0.58, 0.77, 0.99))
	prev_tab = tab
	var rk: bool = Input.is_key_pressed(KEY_R)
	if rk and not prev_r:
		_reset_all()
	prev_r = rk
	var evs: Array = events.duplicate()
	events.clear()
	for e in evs:
		_on_event(e)
	if banner_t > 0.0:
		banner_t -= delta
	_update_visuals(delta)
	_update_hud()
	if hud_root != null:
		var vs: Vector2 = get_viewport().get_visible_rect().size
		hud_root.scale = Vector2(vs.x / 1280.0, vs.y / 720.0)
	if map_ctl != null:
		map_ctl.queue_redraw()

# ---------------------------------------------------------------------------
# events + vfx
# ---------------------------------------------------------------------------
func _fx_get(kind: String) -> Dictionary:
	for f in fx_pool:
		var fd: Dictionary = f
		if not bool(fd["on"]) and str(fd["kind"]) == kind:
			return fd
	var mi := MeshInstance3D.new()
	var m: StandardMaterial3D = null
	if kind == "ring":
		var tm := TorusMesh.new()
		tm.inner_radius = 0.92
		tm.outer_radius = 1.0
		m = _add_mat(Color(1, 1, 1, 1), null)
		tm.material = m
		mi.mesh = tm
	else:
		var qm := QuadMesh.new()
		qm.size = Vector2(1.0, 1.0)
		m = _add_mat(Color(1, 1, 1, 1), _glow_tex)
		qm.material = m
		mi.mesh = qm
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.visible = false
	add_child(mi)
	var f2: Dictionary = {"kind": kind, "node": mi, "mat": m, "on": false, "t": 0.0, "life": 1.0, "size": 1.0, "v": Vector3.ZERO, "col": Color(1, 1, 1, 1)}
	fx_pool.append(f2)
	return f2

func _fx_start(f: Dictionary, pos: Vector3, col: Color, size: float, life: float, v: Vector3 = Vector3.ZERO) -> void:
	f["on"] = true
	f["t"] = 0.0
	f["life"] = life
	f["size"] = size
	f["v"] = v
	f["col"] = col
	var mi: MeshInstance3D = f["node"]
	mi.position = pos
	mi.visible = true

func _burst(pos: Vector3, col: Color, size: float) -> void:
	_fx_start(_fx_get("star"), pos + Vector3(0.0, 0.5, 0.0), col, 3.2 * size, 0.55)
	_fx_start(_fx_get("ring"), pos + Vector3(0.0, 0.1, 0.0), col, 4.5 * size, 0.6)
	for i in range(8):
		var a: float = float(i) / 8.0 * TAU + pos.x
		_fx_start(_fx_get("glow"), pos + Vector3(0.0, 0.6, 0.0), col, 0.5 * size, 0.7, Vector3(cos(a) * 4.0 * size, 3.5 * size, sin(a) * 4.0 * size))

func _fx_update(dt: float) -> void:
	for f in fx_pool:
		var fd: Dictionary = f
		if not bool(fd["on"]):
			continue
		fd["t"] = float(fd["t"]) + dt
		var life: float = float(fd["life"])
		var u: float = float(fd["t"]) / life
		var mi: MeshInstance3D = fd["node"]
		var m: StandardMaterial3D = fd["mat"]
		var col: Color = fd["col"]
		if u >= 1.0:
			fd["on"] = false
			mi.visible = false
			continue
		var kind: String = str(fd["kind"])
		var size: float = float(fd["size"])
		if kind == "ring":
			var rr: float = size * (1.0 - pow(1.0 - u, 2.0))
			mi.scale = Vector3(rr, 1.0, rr)
		elif kind == "star":
			var rs: float = size * (0.5 + u)
			mi.scale = Vector3(rs, rs, 1.0)
		else:
			var v: Vector3 = fd["v"]
			mi.position += v * dt
			v.y -= 9.0 * dt
			fd["v"] = v
			var gs: float = size * (1.0 - u * 0.6)
			mi.scale = Vector3(gs, gs, 1.0)
		m.albedo_color = Color(col.r, col.g, col.b, 1.0 - u)
	for p in puffs:
		var pd: Dictionary = p
		if not bool(pd["on"]):
			continue
		pd["t"] = float(pd["t"]) + dt
		var pu: float = float(pd["t"]) / 1.1
		var pn: MeshInstance3D = pd["node"]
		if pu >= 1.0:
			pd["on"] = false
			pn.visible = false
			continue
		pn.position += Vector3(-dt * 0.4, dt * 1.6, 0.0)
		var ps: float = (0.6 + pu * 1.8) * float(pd["big"])
		pn.scale = Vector3(ps, ps, 1.0)
		var pm: StandardMaterial3D = pd["mat"]
		pm.albedo_color = Color(1, 1, 1, 0.7 * (1.0 - pu))
	for q in pops:
		var qd: Dictionary = q
		if not bool(qd["on"]):
			continue
		qd["t"] = float(qd["t"]) + dt
		var ql: Label3D = qd["node"]
		if float(qd["t"]) > 1.3:
			qd["on"] = false
			ql.visible = false
			continue
		var base: Vector3 = qd["pos"]
		ql.position = base + Vector3(0.0, float(qd["t"]) * 1.6, 0.0)
		var qc: Color = qd["col"]
		ql.modulate = Color(qc.r, qc.g, qc.b, clampf(2.2 - float(qd["t"]) * 1.6, 0.0, 1.0))

func _emit_puff(pos: Vector3, big: bool) -> void:
	var slot: Dictionary = {}
	for p in puffs:
		var pd: Dictionary = p
		if not bool(pd["on"]):
			slot = pd
			break
	if slot.is_empty():
		if puffs.size() >= 36:
			return
		var mi := MeshInstance3D.new()
		var qm := QuadMesh.new()
		qm.size = Vector2(1.0, 1.0)
		var m := StandardMaterial3D.new()
		m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		m.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
		m.albedo_texture = _glow_tex
		qm.material = m
		mi.mesh = qm
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mi.visible = false
		add_child(mi)
		slot = {"node": mi, "mat": m, "on": false, "t": 0.0, "big": 1.0}
		puffs.append(slot)
	slot["on"] = true
	slot["t"] = 0.0
	slot["big"] = 1.6 if big else 1.0
	var pn: MeshInstance3D = slot["node"]
	pn.position = pos
	pn.visible = true

func _pop(pos: Vector3, text: String, col: Color) -> void:
	var slot: Dictionary = {}
	for q in pops:
		var qd: Dictionary = q
		if not bool(qd["on"]):
			slot = qd
			break
	if slot.is_empty():
		if pops.size() >= 12:
			return
		var lb := Label3D.new()
		lb.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		lb.no_depth_test = true
		lb.font_size = 56
		lb.pixel_size = 0.012
		lb.outline_size = 12
		lb.visible = false
		add_child(lb)
		slot = {"node": lb, "on": false, "t": 0.0, "pos": Vector3.ZERO, "col": Color(1, 1, 1, 1)}
		pops.append(slot)
	slot["on"] = true
	slot["t"] = 0.0
	slot["pos"] = pos
	slot["col"] = col
	var ln: Label3D = slot["node"]
	ln.text = text
	ln.position = pos
	ln.visible = true

func _banner_set(text: String, sub: String, t: float) -> void:
	banner_text = text
	banner_sub = sub
	banner_t = t

func _on_event(e: Dictionary) -> void:
	var tp: Dictionary = _train_pos()
	var tpv: Vector3 = Vector3(float(tp["x"]), 0.0, float(tp["z"]))
	var a: int = int(e["a"])
	match str(e["t"]):
		"level":
			_banner_set("LEVEL %d - %s" % [lvl + 1, L_name.to_upper()], "Get ready...", _f("countdown"))
			_say("guide_coop_join" if lvl == 0 else "guide_follow")
		"go":
			_banner_set("GO!", "", 1.0)
			_sfx("jump")
			_say("race_go")
		"flip":
			var n: Vector2 = Ln[a]
			_burst(Vector3(n.x, 0.3, n.y), Color(0.49, 1.0, 0.42), 0.9)
			_sfx("stomp")
			_pop(Vector3(n.x, 1.6, n.y), "SWITCH!", Color(0.49, 1.0, 0.42))
			var so: Variant = sw_objs[a]
			if so != null:
				var sod: Dictionary = so
				var padv: Dictionary = sod["pad"]
				padv["cur"] = ""
				_play(padv, ["activate"])
		"lay":
			var E: Dictionary = Le[a]
			var an: Vector2 = Ln[int(E["a"])]
			var ln: float = float(E["len"])
			var bn: Node3D = bridge_nodes[a]
			bn.visible = true
			bridge_t[a] = 0.0
			for k in range(1, 4):
				_burst(Vector3(an.x + float(E["ux"]) * ln * float(k) / 4.0, 0.2, an.y + float(E["uz"]) * ln * float(k) / 4.0), Color(0.99, 0.88, 0.28), 0.8)
			_sfx("bank")
			_pop(Vector3(an.x + float(E["ux"]) * ln * 0.5, 1.8, an.y + float(E["uz"]) * ln * 0.5), "BRIDGE +%d" % _i("scoreBridge"), Color(0.99, 0.88, 0.28))
			_say("golf_nice_putt")
		"pickup":
			var c: Dictionary = crit_list[a]
			c["st"] = 1
			c["t"] = 0.0
			var cr: Node3D = (c["v"] as Dictionary)["root"]
			c["sx"] = cr.position.x
			c["sy"] = cr.position.y
			c["sz"] = cr.position.z
			c["slot"] = pass_list.find(a)
			_play(c["v"], ["jump", "wave", "idle"])
			var cx: float = float(c["x"])
			var cz: float = float(c["z"])
			_burst(Vector3(cx, 0.6, cz), Color(1, 1, 1), 0.8)
			_sfx("coin")
			var mm: int = _mult()
			_pop(Vector3(cx, 2.0, cz), "+%d%s" % [_i("scorePickup") * mm, (" x%d" % mm) if mm > 1 else ""], Color(1, 1, 1))
		"miss":
			_pop(tpv + Vector3(0.0, 3.0, 0.0), "TOO FAST!", Color(0.98, 0.44, 0.52))
			_sfx("bump")
		"full":
			_pop(tpv + Vector3(0.0, 3.0, 0.0), "TRAIN FULL", Color(0.98, 0.44, 0.52))
		"coin":
			var kv: Dictionary = coin_list[a]
			var kr: Node3D = kv["root"]
			_burst(Vector3(kr.position.x, 1.0, kr.position.z), Color(0.99, 0.88, 0.28), 0.45)
			_sfx("coin")
			_pop(Vector3(kr.position.x, 1.8, kr.position.z), "+%d" % (_i("scoreCoin") * _mult()), Color(0.99, 0.88, 0.28))
		"combo":
			_pop(tpv + Vector3(0.0, 3.8, 0.0), "COMBO x%d!" % a, Color(0.4, 0.91, 0.98))
			_fx_start(_fx_get("ring"), tpv + Vector3(0.0, 0.2, 0.0), Color(0.4, 0.91, 0.98), 6.0, 0.7)
			if a >= 3:
				_say("guide_celebrate")
		"boost":
			_burst(tpv + Vector3(0.0, 1.2, 0.0), Color(1, 1, 1), 1.1)
			for k in range(6):
				_emit_puff(tpv + Vector3(-float(tp["ux"]) * 1.5, 2.4, -float(tp["uz"]) * 1.5), true)
			_sfx("jump")
			_say("race_boost")
			_pop(tpv + Vector3(0.0, 3.4, 0.0), "STEAM BOOST!", Color(0.98, 0.57, 0.24))
		"brake":
			_burst(tpv + Vector3(0.0, 1.2, 0.0), Color(0.58, 0.77, 0.99), 0.9)
			_sfx("putt")
			_pop(tpv + Vector3(0.0, 3.4, 0.0), "WHISTLE - SLOW!", Color(0.58, 0.77, 0.99))
		"toofar":
			_pop(Vector3(p2x, 2.6, p2z), "TOO FAR FROM TRAIN", Color(0.98, 0.44, 0.52))
			_sfx("bump")
		"nosteam":
			_pop(Vector3(p2x, 2.6, p2z), "NO STEAM", Color(0.98, 0.44, 0.52))
			_sfx("bump")
		"nothing":
			_pop(Vector3(p1x, 2.6, p1z), "NOTHING HERE", Color(0.8, 0.84, 0.88))
			_sfx("bump")
		"derail":
			_burst(tpv + Vector3(0.0, 1.0, 0.0), Color(1.0, 0.35, 0.24), 2.0)
			shake = 1.0
			_sfx("bump")
			_say("race_bump")
			_banner_set("DERAILED!", reason + " - one life lost", _f("derailTime"))
		"respawn":
			_burst(tpv + Vector3(0.0, 1.0, 0.0), Color(0.49, 1.0, 0.42), 1.3)
			train_yaw = _yaw_of(float(tp["ux"]), float(tp["uz"]))
			_banner_set("", "", 0.0)
		"clear":
			var k2: int = 0
			for cc in crit_list:
				var cd: Dictionary = cc
				if int(cd["st"]) == 2:
					cd["st"] = 3
					cd["t"] = 0.0
					var rt: Node3D = (cd["v"] as Dictionary)["root"]
					cd["sx"] = rt.position.x
					cd["sy"] = rt.position.y
					cd["sz"] = rt.position.z
					cd["k"] = k2
					k2 += 1
			var cols: Array = [Color(0.99, 0.88, 0.28), Color(1.0, 0.42, 0.84), Color(0.22, 0.88, 1.0), Color(0.49, 1.0, 0.42), Color(0.98, 0.57, 0.24)]
			for i in range(5):
				_burst(Vector3(goal_pos.x - 2.0 + float(i), 0.5 + float(i % 2), goal_pos.z + float(i % 3) - 1.0), cols[i], 1.5)
			_sfx("victory")
			_say("race_win_player")
			var sub: String = "%d critters delivered  |  time bonus +%d" % [int(last_clear["n"]), int(last_clear["tb"])]
			if int(last_clear["cl"]) > 0:
				sub += "  |  clean run +%d" % int(last_clear["cl"])
			sub += "  |  %d stars" % int(last_clear["st"])
			_banner_set("LEVEL CLEAR!", sub, 99.0)
		"win":
			var cols2: Array = [Color(0.99, 0.88, 0.28), Color(1.0, 0.42, 0.84), Color(0.22, 0.88, 1.0), Color(0.49, 1.0, 0.42)]
			for i in range(8):
				_burst(Vector3(goal_pos.x - 4.0 + float(i), 1.0 + float(i % 3), goal_pos.z - 2.0 + float(i % 4)), cols2[i % 4], 1.8)
			_sfx("victory")
			_say("guide_party_win")
			_banner_set("YOU WIN!", "Final score %d  |  %d / %d stars  |  Space / Enter / R to play again" % [score, stars, LV.size() * 3], 999.0)
		"lose":
			_sfx("bump")
			_say("race_behind")
			_banner_set("TIME UP!" if reason == "TIME UP" else "OUT OF LIVES!", "Space / Enter = retry this level   |   R = restart", 999.0)
		_:
			pass

# ---------------------------------------------------------------------------
# per-frame visuals
# ---------------------------------------------------------------------------
func _seat_world(k: int) -> Vector3:
	var s: Vector2 = seat_list[k % seat_list.size()]
	return tilt.to_global(Vector3(s.x, 1.5, s.y))

func _update_visuals(dt: float) -> void:
	if world_root == null or tilt == null:
		return
	t_anim += dt
	var tp: Dictionary = _train_pos()
	var tx0: float = float(tp["x"])
	var tz0: float = float(tp["z"])
	var ux: float = float(tp["ux"])
	var uz: float = float(tp["uz"])
	train_yaw = _lerp_ang(train_yaw, _yaw_of(ux, uz), 1.0 - exp(-10.0 * dt))
	var px: float = tx0
	var pz: float = tz0
	var py: float = 0.0
	var roll: float = 0.0
	var pitch: float = 0.0
	if phase == "derail" or (phase == "lose" and reason != "TIME UP"):
		var u: float = minf(derail_t, 1.7)
		if reason == "NO BRIDGE":
			var fw: float = minf(u, 0.6) * 2.6
			px += ux * fw
			pz += uz * fw
			py = -u * u * 6.0
			pitch = -u * 0.8
			roll = u * 0.5
		else:
			roll = minf(u * 2.0, 1.0) * 1.25
			py = absf(sin(u * 7.0)) * 0.5 * exp(-u * 1.5)
		if phase == "derail" and int(floor(derail_t * 12.0)) != int(floor((derail_t - dt) * 12.0)):
			_emit_puff(Vector3(px, 1.2, pz), true)
	train_root.position = Vector3(px, py, pz)
	train_root.rotation.y = train_yaw
	tilt.rotation = Vector3(roll, 0.0, pitch)
	var lr: Node3D = loco_v["root"]
	lr.position.y = 0.7 + (absf(sin(t_anim * 16.0 * (speed / 5.0))) * 0.03 if speed > 0.5 else 0.0)
	_play(loco_v, ["chug", "idle"] if speed > 0.4 else ["idle"], maxf(0.6, speed / 4.0))
	puff_t += dt
	var rate: float = 0.05 if boost_t > 0.0 else 0.18
	if phase == "play" and puff_t > rate:
		puff_t = 0.0
		_emit_puff(Vector3(px + ux * 1.75, 2.6, pz + uz * 1.75), boost_t > 0.0)
	# heroes
	_update_hero(hero1, p1x, p1z, p1fx, p1fz, p1mv, dt)
	_update_hero(hero2, p2x, p2z, p2fx, p2fz, p2mv, dt)
	# world animation
	for i in range(coin_list.size()):
		var kv: Dictionary = coin_list[i]
		var kr: Node3D = kv["root"]
		kr.visible = int(coin_on[i]) == 1
		kr.rotation.y += dt * 2.6
		kr.position.y = 1.0 + sin(t_anim * 3.0 + float(i)) * 0.14
	for i in range(gap_nodes.size()):
		var gg: Variant = gap_nodes[i]
		if gg == null:
			continue
		var gn: Node3D = gg
		gn.visible = int(bridged[i]) == 0
		if gn.visible:
			var sg: Node3D = gn.get_meta("sign")
			var sc: float = 1.0 + sin(t_anim * 5.0) * 0.08
			sg.scale = Vector3(sc, sc, sc)
			sg.position.y = 2.8 + sin(t_anim * 3.0) * 0.15
			var rg: MeshInstance3D = gn.get_meta("ring")
			var rm: StandardMaterial3D = (rg.mesh as TorusMesh).material as StandardMaterial3D
			var ac: Color = rm.albedo_color
			rm.albedo_color = Color(ac.r, ac.g, ac.b, 0.45 + sin(t_anim * 4.0) * 0.3)
	for i in range(bridge_nodes.size()):
		var bv: Variant = bridge_nodes[i]
		if bv == null:
			continue
		var bn: Node3D = bv
		if not bn.visible:
			continue
		bridge_t[i] = float(bridge_t[i]) + dt
		var bu: float = minf(1.0, float(bridge_t[i]) / 0.5)
		var bk: float = 1.0 - pow(1.0 - bu, 3.0)
		bn.scale = Vector3(maxf(0.02, bk), 1.0, 1.0)
	for i in range(Ln.size()):
		var sov: Variant = sw_objs[i]
		if sov == null:
			continue
		var so: Dictionary = sov
		var oo: Array = Lo[i]
		var sel: int = int(sw[i]) % oo.size()
		var E: Dictionary = Le[int(oo[sel])]
		var n: Vector2 = Ln[i]
		var ar: Node3D = so["arrow"]
		ar.position = Vector3(n.x + float(E["ux"]) * 2.2, 1.1 + sin(t_anim * 5.0) * 0.12, n.y + float(E["uz"]) * 2.2)
		ar.rotation.y = _yaw_of(float(E["ux"]), float(E["uz"]))
		var pdv: Dictionary = so["pad"]
		var pap: Variant = pdv.get("ap", null)
		if pap != null and str(pdv.get("cur", "")).to_lower().find("activate") >= 0 and not (pap as AnimationPlayer).is_playing():
			pdv["cur"] = ""
			_play(pdv, ["idle"])
		var rmesh: MeshInstance3D = so["ring"]
		var rmat: StandardMaterial3D = (rmesh.mesh as TorusMesh).material as StandardMaterial3D
		var rc: Color = rmat.albedo_color
		rmat.albedo_color = Color(rc.r, rc.g, rc.b, 0.3 + sin(t_anim * 4.0 + float(i)) * 0.2)
		for k in range(oo.size()):
			var rl: Array = rails_by_edge[int(oo[k])]
			var mt: StandardMaterial3D = _mat(Color(0.81, 0.84, 0.87), 0.0, 0.35, 0.7) if k == sel else _mat(Color(0.42, 0.33, 0.27), 0.0, 0.8, 0.2)
			for r in rl:
				(r as MeshInstance3D).material_override = mt
	# critters
	for ci in range(crit_list.size()):
		var c: Dictionary = crit_list[ci]
		var cv: Dictionary = c["v"]
		var cr: Node3D = cv["root"]
		var stc: int = int(c["st"])
		if stc == 0:
			var near: bool = Vector2(float(c["x"]), float(c["z"])).distance_to(Vector2(tx0, tz0)) < 15.0
			_play(cv, ["wave", "jump", "idle"] if near else ["idle"])
		elif stc == 1:
			c["t"] = float(c["t"]) + dt
			var cu: float = minf(1.0, float(c["t"]) / 0.75)
			var ck: float = 1.0 - pow(1.0 - cu, 2.0)
			var sv: Vector3 = _seat_world(int(c["slot"]))
			cr.position = Vector3(float(c["sx"]) + (sv.x - float(c["sx"])) * ck, float(c["sy"]) + (sv.y - float(c["sy"])) * ck + sin(cu * PI) * 1.8, float(c["sz"]) + (sv.z - float(c["sz"])) * ck)
			cr.rotation.y = _lerp_ang(cr.rotation.y, train_yaw, 0.2)
			if cu >= 1.0:
				c["st"] = 2
				_play(cv, ["idle"])
		elif stc == 2:
			cr.position = _seat_world(int(c["slot"]))
			cr.rotation.y = train_yaw
		elif stc == 3:
			c["t"] = float(c["t"]) + dt
			var du: float = minf(1.0, float(c["t"]) / 0.9)
			var dk: float = 1.0 - pow(1.0 - du, 2.0)
			var kk: int = int(c["k"])
			var gx: float = goal_pos.x + float(kk % 3) * 1.3 - 1.3
			var gz: float = goal_pos.z + float(floori(float(kk) / 3.0)) * 1.2 - 0.4
			cr.position = Vector3(float(c["sx"]) + (gx - float(c["sx"])) * dk, float(c["sy"]) + (0.3 - float(c["sy"])) * dk + sin(du * PI) * 1.6, float(c["sz"]) + (gz - float(c["sz"])) * dk)
			if du >= 1.0:
				_play(cv, ["jump", "wave", "idle"])
				cr.position.y = 0.3 + absf(sin(t_anim * 6.0 + float(kk))) * 0.35
				cr.rotation.y += dt * 2.0
	# camera: frame train + both heroes
	var mnx: float = minf(tx0, minf(p1x, p2x))
	var mxx: float = maxf(tx0, maxf(p1x, p2x))
	var mnz: float = minf(tz0, minf(p1z, p2z))
	var mxz: float = maxf(tz0, maxf(p1z, p2z))
	var tx: float = (mnx + mxx) * 0.5 * 0.6 + tx0 * 0.4
	var tz: float = (mnz + mxz) * 0.5 * 0.6 + tz0 * 0.4
	var spread: float = maxf(mxx - mnx, (mxz - mnz) * 1.7)
	var dd: float = maxf(15.0, minf(44.0, 12.5 + spread * 0.62))
	var k3: float = 1.0 - exp(-3.2 * dt)
	cam_x += (tx - cam_x) * k3
	cam_z += (tz - cam_z) * k3
	cam_d += (dd - cam_d) * k3
	shake = maxf(0.0, shake - dt * 1.6)
	var sh: float = shake * shake * 0.5
	cam.position = Vector3(cam_x + (randf() - 0.5) * sh, cam_d * 0.52 + (randf() - 0.5) * sh, cam_z + cam_d * 0.85)
	cam.look_at(Vector3(cam_x, 1.2, cam_z - 3.0))
	_fx_update(dt)

func _update_hero(h: Dictionary, x: float, z: float, fx: float, fz: float, mv: int, dt: float) -> void:
	var hov: bool = _over_chasm(x, z)
	var target: float = 0.0
	if hov:
		target = 1.0 + sin(t_anim * 6.0) * 0.12
	h["y"] = float(h["y"]) + (target - float(h["y"])) * minf(1.0, dt * 12.0)
	h["yaw"] = _lerp_ang(float(h["yaw"]), _yaw_of(fx, fz), minf(1.0, dt * 14.0))
	var vr: Node3D = h["root"]
	vr.position.y = float(h["y"])
	vr.rotation.y = float(h["yaw"])
	if hov:
		_play(h, ["jump", "run", "walk"])
	elif mv == 1:
		_play(h, ["run", "walk"])
	else:
		_play(h, ["idle"])

# ---------------------------------------------------------------------------
# HUD + minimap
# ---------------------------------------------------------------------------
func _deadsel(n: int) -> bool:
	var o: Array = Lo[n]
	var e: int = int(o[int(sw[n]) % o.size()])
	for g in range(30):
		var E: Dictionary = Le[e]
		var b: int = int(E["b"])
		if b == L_goal:
			return false
		var ob: Array = Lo[b]
		if ob.size() == 0:
			return true
		if ob.size() > 1:
			return false
		e = int(ob[0])
	return false

func _update_hud() -> void:
	if lbl_tl == null:
		return
	var r: Dictionary = _ai_roles()
	var ai_txt: String = "AI off"
	if ai_on:
		if bool(r["r1"]) and bool(r["r2"]):
			ai_txt = "AI: P1+P2"
		elif bool(r["r1"]):
			ai_txt = "AI: P1"
		elif bool(r["r2"]):
			ai_txt = "AI: P2"
		else:
			ai_txt = "AI standby"
	lbl_tl.text = "CRITTER RAIL\nLV %d/%d  LIVES %d\n%s" % [lvl + 1, LV.size(), lives, ai_txt]
	var m: int = _mult()
	lbl_score.text = "%d\n%s" % [score, ("COMBO x%d (%d)" % [m, combo]) if combo > 0 else "no combo"]
	var filled: int = int(round(steam / _f("steamMax") * 10.0))
	var bar: String = "#".repeat(filled) + "-".repeat(10 - filled)
	lbl_sub.text = "TIME %d   ABOARD %d/%d   STEAM [%s]   %s" % [int(ceil(time_left)), pass_list.size(), _i("capacity"), bar, L_name]
	var line: String = "Run ahead on the rails: P1 Space flips switches and lays bridges, P2 stay by the train."
	if phase == "play":
		var la: Dictionary = _look_ahead(60.0)
		var nd: Variant = la["need"]
		if nd != null and int((nd as Dictionary)["k"]) == 1:
			line = "BRIDGE needed ahead - P1 stand on the glowing marker and press Space!"
		elif nd != null and int((nd as Dictionary)["k"]) == 0 and _deadsel(int((nd as Dictionary)["id"])):
			line = "This switch points to a DEAD END - P1 flip it with Space!"
		elif float(la["stD"]) < 24.0:
			line = "Critters ahead - P2 do not boost, keep speed under %d!" % int(_f("hopSpeed"))
		else:
			line = "Clear track: P2 Enter = steam boost, Down+Enter = brake whistle."
	elif phase == "derail":
		line = "Derailed! Fix the track, the train restarts at the last junction."
	elif phase == "clear":
		line = "Level complete!"
	elif phase == "win":
		line = "All canyons crossed - great teamwork!"
	elif phase == "lose":
		line = "Press Space or Enter to try this canyon again."
	lbl_hint.text = line + "\nP1 WASD+Space  |  P2 Arrows+Enter  |  Tab = AI buddy  |  R = reset"
	var bt: String = ""
	var bs: String = ""
	if phase == "ready":
		bt = "LEVEL %d - %s" % [lvl + 1, L_name.to_upper()]
		bs = "Starting in %d" % int(ceil(ready_t))
	elif banner_t > 0.0 and banner_text != "":
		bt = banner_text
		bs = banner_sub
	lbl_banner.text = (bt + "\n" + bs) if bt != "" else ""

func _mp(x: float, z: float) -> Vector2:
	var x0: float = L_bx0 + 6.0
	var x1: float = L_bx1 - 10.0
	var z0: float = L_bz0 + 7.0
	var z1: float = maxf(L_bz1 - 9.0, z0 + 8.0)
	return Vector2(16.0 + (x - x0) / (x1 - x0) * 1224.0, 14.0 + (z - z0) / (z1 - z0) * 56.0)

func _draw_map() -> void:
	if map_ctl == null or Le.size() == 0:
		return
	map_ctl.draw_rect(Rect2(Vector2.ZERO, Vector2(1256.0, 84.0)), Color(0.055, 0.03, 0.1, 0.72))
	for i in range(Le.size()):
		var E: Dictionary = Le[i]
		var a: Vector2 = Ln[int(E["a"])]
		var b: Vector2 = Ln[int(E["b"])]
		var pa: Vector2 = _mp(a.x, a.y)
		var pb: Vector2 = _mp(b.x, b.y)
		var col: Color = Color(0.99, 0.9, 0.54)
		var wd: float = 3.0
		var dashed: bool = false
		if int(E["gap"]) == 1:
			if int(bridged[i]) == 1:
				col = Color(0.85, 0.47, 0.02)
				wd = 5.0
			else:
				col = Color(0.97, 0.44, 0.44)
				dashed = true
		else:
			var oa: Array = Lo[int(E["a"])]
			if oa.size() > 1 and int(oa[int(sw[int(E["a"])]) % oa.size()]) != i:
				col = Color(0.49, 0.42, 0.32)
				wd = 2.0
		if dashed:
			map_ctl.draw_dashed_line(pa, pb, col, wd, 5.0)
		else:
			map_ctl.draw_line(pa, pb, col, wd)
	for i in range(Ln.size()):
		var n: Vector2 = Ln[i]
		var oo: Array = Lo[i]
		var pn: Vector2 = _mp(n.x, n.y)
		if oo.size() > 1:
			map_ctl.draw_circle(pn, 5.0, Color(0.49, 1.0, 0.42))
		elif oo.size() == 0:
			var rc: Color = Color(0.2, 0.83, 0.6) if i == L_goal else Color(0.94, 0.27, 0.27)
			map_ctl.draw_rect(Rect2(pn - Vector2(4.0, 4.0), Vector2(8.0, 8.0)), rc)
	for i in range(Ls.size()):
		var s: Dictionary = Ls[i]
		var p: Vector2 = _pt_on(int(s["e"]), float(s["u"]), 0.0)
		var pp: Vector2 = _mp(p.x, p.y)
		if int(st_st[i]) == 0:
			map_ctl.draw_circle(pp, 3.2, Color(1, 1, 1) if str(s["kind"]) == "cow" else Color(0.63, 0.66, 0.72))
		else:
			map_ctl.draw_arc(pp, 3.2, 0.0, TAU, 12, Color(0.58, 0.64, 0.72), 1.0)
	var tp: Dictionary = _train_pos()
	var tpm: Vector2 = _mp(float(tp["x"]), float(tp["z"]))
	map_ctl.draw_rect(Rect2(tpm - Vector2(5.0, 5.0), Vector2(10.0, 10.0)), Color(0.98, 0.57, 0.24))
	map_ctl.draw_circle(_mp(p1x, p1z), 4.5, Color(0.22, 0.88, 1.0))
	map_ctl.draw_circle(_mp(p2x, p2z), 4.5, Color(1.0, 0.42, 0.84))
	var la: Dictionary = _look_ahead(70.0)
	if la["need"] != null and phase != "clear":
		var nd: Dictionary = la["need"]
		map_ctl.draw_arc(_mp(float(nd["x"]), float(nd["z"])), 8.0 + sin(t_anim * 8.0) * 2.0, 0.0, TAU, 20, Color(0.99, 0.88, 0.28), 2.0)

# ---------------------------------------------------------------------------
func _exit_tree() -> void:
	if voice_player != null:
		voice_player.stop()
		voice_player.stream = null
	if sfxr != null and is_instance_valid(sfxr):
		sfxr.set_process(false)
		var sp: Variant = sfxr.get("_player")
		if sp != null and sp is AudioStreamPlayer:
			(sp as AudioStreamPlayer).stop()
			(sp as AudioStreamPlayer).stream = null
		remove_child(sfxr)
		sfxr.free()
	voice_cache.clear()
	for id in _tpl.keys():
		var T: Dictionary = _tpl[id]
		var nd: Node = T["node"]
		if nd != null and is_instance_valid(nd):
			if nd.get_parent() == null:
				nd.free()
	_tpl.clear()
	_gltf_keep.clear()
	_mats.clear()
	fx_pool.clear()
	puffs.clear()
	pops.clear()
	crit_list.clear()
	coin_list.clear()
	sw_objs.clear()
	rails_by_edge.clear()
	gap_nodes.clear()
	bridge_nodes.clear()
	hero1.clear()
	hero2.clear()
	loco_v.clear()
	pad_prev.clear()
	events.clear()
	LV.clear()
	_glow_tex = null
	sfxr = null
`;

function norm(recipe) {
  const r = recipe && typeof recipe === 'object' ? recipe : {};
  const params = Object.assign({}, DEFAULT_PARAMS, r.params && typeof r.params === 'object' ? r.params : {});
  if (!Array.isArray(params.levels) || params.levels.length === 0) params.levels = DEFAULT_PARAMS.levels;
  const id = String(r.id || 'train_track_blitz');
  return {
    id: id,
    title: String(r.title || 'Express Critter Rail'),
    genre: String(r.genre || id),
    tagline: String(r.tagline || ''),
    pantry_assets: Array.isArray(r.pantry_assets) && r.pantry_assets.length ? r.pantry_assets.slice(0, 10).map(String) : DEFAULT_ASSETS.slice(),
    theme: Object.assign({}, DEFAULT_THEME, r.theme && typeof r.theme === 'object' ? r.theme : {}),
    params: params
  };
}

function asciiJson(obj) {
  return JSON.stringify(obj).replace(/[\u0080-\uffff]/g, (c) => '\\u' + ('0000' + c.charCodeAt(0).toString(16)).slice(-4));
}

function escHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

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
    allowed_actions: ['move_vector', 'primary_action', 'p2_action', 'reset', 'p1_flip_or_bridge', 'p2_boost', 'p2_brake', 'toggle_ai_partner'],
    rollback_supported: false
  };
}

export function buildWeb(recipe) {
  const r = norm(recipe);
  const safeId = r.id.replace(/[^A-Za-z0-9_-]/g, '');
  const safeGenre = r.genre.replace(/[^A-Za-z0-9_-]/g, '');
  const html = WEB_HTML.split('__TITLE__').join(escHtml(r.title)).split('__ID__').join(safeId).split('__GENRE__').join(safeGenre);
  const json = asciiJson({ id: r.id, title: r.title, genre: r.genre, theme: r.theme, pantry_assets: r.pantry_assets, params: r.params })
    .replace(/<\/script/gi, '<\\/script');
  const js = WEB_JS.split('__RECIPE_JSON__').join(json);
  return { html: html, js: js };
}

export function buildGodot(recipe) {
  const r = norm(recipe);
  const json = asciiJson({ id: r.id, title: r.title, genre: r.genre, theme: r.theme, pantry_assets: r.pantry_assets, params: r.params });
  const b64 = btoa(json);
  const mainGd = GD_MAIN.split('__RECIPE_B64__').join(b64);
  return { mainGd: mainGd };
}
