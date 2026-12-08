// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// MIT License - Wishsmith
// Express Critter Rail - generated web game (Three.js). Fixed 1/60 s rail sim shared with the Godot build.
import * as THREE from './toybox_juice/vendor/three.module.js';
import { GLTFLoader } from './toybox_juice/vendor/GLTFLoader.js';
import * as SkeletonUtils from './toybox_juice/vendor/SkeletonUtils.js';

const RECIPE = {"id":"train_track_blitz","title":"Express Critter Rail","genre":"train_track_blitz","theme":{"sky":"#fb923c","ground":"#b45309","accent":"#fde047"},"pantry_assets":["vehicle_train_locomotive","landmark_wooden_bridge","anim_dairy_cow","anim_koala_cute","anim_hero_racer","anim_plat_spring_bounce","plat_goal_flagpole","plat_star_coin"],"params":{"trainSpeed":4.6,"boostSpeed":9.2,"brakeSpeed":1.6,"accel":10,"hopSpeed":7,"boostDur":1.3,"brakeDur":2.2,"steamMax":100,"steamRegen":11,"boostCost":35,"brakeCost":22,"cabRange":9,"p1Speed":9.5,"p2Speed":8.5,"interactRange":4.2,"coinR":1.4,"lives":3,"countdown":2.5,"derailTime":2.4,"derailPenalty":200,"clearLife":1,"clearDelay":3.6,"scoreCoin":50,"scorePickup":150,"scoreDeliver":300,"scoreFlip":10,"scoreBridge":60,"scoreClear":500,"scoreTime":5,"scoreClean":300,"comboTime":4,"comboStep":3,"comboMax":5,"capacity":6,"chasmHalf":3.2,"levels":[{"name":"Sunrise Siding","time":55,"speedMul":1,"goal":6,"nodes":[[0,2],[24,2],[36,2],[60,-2],[84,-14],[86,-2],[110,4]],"edges":[[0,1,0],[1,2,1],[2,3,0],[3,4,0],[3,5,0],[5,6,0]],"want":{"3":1},"stations":[[0,0.55,"cow"],[2,0.5,"koala"],[3,0.7,"cow"],[4,0.45,"koala"],[5,0.6,"cow"]],"coins":[[7.2,2],[16.8,2],[12,-2.2],[30,2],[30,6],[43.2,0.8],[52.8,-0.8],[47.3,-4.1],[68.4,-6.2],[76.8,-10.4],[67.8,-2],[78.2,-2],[73,-6.2],[93.2,-0.2],[102.8,2.2],[97,5.1]],"p1":[4,5.5],"p2":[0.5,5.5]},{"name":"Switchback Mesa","time":70,"speedMul":1.1,"goal":13,"nodes":[[0,0],[20,0],[34,0],[56,-6],[76,6],[76,-16],[88,6],[100,-16],[118,-2],[136,-2],[160,-14],[160,2],[174,2],[196,2]],"edges":[[0,1,0],[1,2,1],[2,3,0],[3,4,0],[3,5,0],[4,6,1],[6,8,0],[5,7,0],[7,8,0],[8,9,0],[9,10,0],[9,11,0],[11,12,1],[12,13,0]],"want":{"3":1,"9":1},"stations":[[0,0.5,"cow"],[2,0.5,"koala"],[3,0.5,"cow"],[4,0.5,"koala"],[7,0.5,"cow"],[8,0.5,"koala"],[10,0.7,"cow"],[11,0.5,"koala"],[13,0.6,"cow"]],"coins":[[6,0],[14,0],[10,-4.2],[27,0],[27,4],[40.6,-1.8],[49.4,-4.2],[43.9,-7.1],[62,-2.4],[70,2.4],[63.8,3.6],[62,-9],[70,-13],[64.1,-14.8],[82,6],[82,10],[97,3.6],[109,0.4],[101.9,-2.1],[83.2,-16],[92.8,-16],[88,-11.8],[105.4,-11.8],[112.6,-6.2],[111.6,-12.3],[123.4,-2],[130.6,-2],[127,2.2],[144.4,-6.2],[152.8,-10.4],[143.2,-0.8],[152.8,0.8],[147.3,4.1],[167,2],[167,-2],[180.6,2],[189.4,2],[185,6.2]],"p1":[4,3.5],"p2":[0.5,3.5]},{"name":"Boomtown Gorge","time":80,"speedMul":1.2,"goal":17,"nodes":[[0,4],[18,4],[30,4],[50,0],[70,0],[66,-12],[82,0],[104,-6],[124,6],[124,-14],[136,6],[146,-14],[158,-2],[178,-2],[200,-12],[200,4],[212,4],[234,4]],"edges":[[0,1,0],[1,2,1],[2,3,0],[3,4,0],[3,5,0],[4,6,1],[6,7,0],[7,8,0],[7,9,0],[8,10,1],[10,12,0],[9,11,0],[11,12,0],[12,13,0],[13,14,0],[13,15,0],[15,16,1],[16,17,0]],"want":{"3":0,"7":0,"13":1},"stations":[[0,0.5,"koala"],[2,0.5,"cow"],[3,0.5,"cow"],[6,0.5,"koala"],[7,0.6,"cow"],[10,0.5,"koala"],[12,0.5,"cow"],[14,0.6,"koala"],[15,0.5,"cow"],[17,0.5,"koala"]],"coins":[[5.4,4],[12.6,4],[9,-0.2],[24,4],[24,8],[36,2.8],[44,1.2],[39.2,-2.1],[56,0],[64,0],[60,4.2],[55.6,-4.2],[61.2,-8.4],[76,0],[76,4],[88.6,-1.8],[97.4,-4.2],[91.9,-7.1],[110,-2.4],[118,2.4],[111.8,3.6],[110,-8.4],[118,-11.6],[112.4,-13.9],[130,6],[130,10],[142.6,3.6],[151.4,0.4],[145.6,-1.9],[130.6,-14],[139.4,-14],[135,-9.8],[149.6,-10.4],[154.4,-5.6],[155,-11],[164,-2],[172,-2],[168,2.2],[185.7,-5.5],[193.4,-9],[184.6,-0.2],[193.4,2.2],[187.9,5.1],[206,4],[206,0],[218.6,4],[227.4,4],[223,8.2]],"p1":[4,7.5],"p2":[0.5,7.5]},{"name":"Canyon Express","time":88,"speedMul":1.3,"goal":21,"nodes":[[0,0],[16,0],[27,0],[44,-4],[62,-4],[58,8],[72,-4],[92,4],[112,4],[104,-10],[124,4],[134,4],[152,-4],[172,-4],[168,8],[184,-4],[204,0],[216,0],[236,-6],[236,6],[252,6],[272,6]],"edges":[[0,1,0],[1,2,1],[2,3,0],[3,4,0],[3,5,0],[4,6,1],[6,7,0],[7,8,0],[7,9,0],[8,10,1],[10,11,0],[11,12,0],[12,13,0],[13,14,0],[13,15,0],[15,16,1],[16,17,0],[17,18,0],[17,19,0],[19,20,1],[20,21,0]],"want":{"3":0,"7":0,"13":1,"17":1},"stations":[[0,0.5,"cow"],[2,0.5,"koala"],[3,0.5,"cow"],[6,0.5,"koala"],[7,0.5,"cow"],[10,0.5,"koala"],[11,0.5,"cow"],[12,0.5,"koala"],[14,0.5,"cow"],[16,0.5,"koala"],[18,0.5,"cow"],[20,0.5,"koala"]],"coins":[[4.8,0],[11.2,0],[8,-4.2],[21.5,0],[21.5,4],[32.1,-1.2],[38.9,-2.8],[34.5,-6.1],[49.4,-4],[56.6,-4],[53,0.2],[48.9,0.2],[53.8,4.4],[67,-4],[67,0],[78,-1.6],[86,1.6],[83.6,-3.9],[98,4],[106,4],[102,8.2],[96.2,-0.9],[100.4,-5.8],[118,4],[118,8],[127,4],[131,4],[129,-0.2],[139.4,1.6],[146.6,-1.6],[144.7,3.8],[158,-4],[166,-4],[162,-8.2],[170.6,0.2],[169.2,4.4],[175.6,-4],[180.4,-4],[178,-8.2],[194,-2],[193.2,1.9],[207.6,0],[212.4,0],[210,-4.2],[223,-2.1],[230,-4.2],[222,1.8],[230,4.2],[227.2,-1],[244,6],[244,10],[258,6],[266,6],[262,1.8]],"p1":[4,3.5],"p2":[0.5,3.5]}]}};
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
