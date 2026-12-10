// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Chrono-Feel v1.0 (<=12KB): 14-Param Kinematics, Breadcrumbs, Seat 2-4 Drop-In, Lydian Combo & Mercy Assist.
export const CHRONO_FEEL_PARAM_KEYS = Object.freeze([
'accelMs','decelMs','coyoteMs','inputBufferMs','jumpCutMultiplier',
'apexGravityScale','apexVyThreshold','hitStopMs','squashStretchAmp',
'cameraLeadSec','cameraDampHz','breadcrumbMagnetRadius','mercyAssistScale','comboPitchStep'
]);
export const CHRONO_FEEL_PARAM_BOUNDS = Object.freeze({
accelMs:[45,190],decelMs:[35,160],coyoteMs:[90,145],inputBufferMs:[100,145],
jumpCutMultiplier:[1.6,3.2],apexGravityScale:[0.42,0.78],apexVyThreshold:[0.9,3.2],
hitStopMs:[0,55],squashStretchAmp:[0,0.24],cameraLeadSec:[0.12,0.45],
cameraDampHz:[4.5,12],breadcrumbMagnetRadius:[1.4,3.8],mercyAssistScale:[1.1,1.55],comboPitchStep:[1,2]
});
export const DEFAULT_CHRONO_FEEL_VECTOR_V1 = Object.freeze({
accelMs:95,decelMs:70,coyoteMs:115,inputBufferMs:120,jumpCutMultiplier:2.35,apexGravityScale:0.54,
apexVyThreshold:1.85,hitStopMs:42,squashStretchAmp:0.16,cameraLeadSec:0.24,cameraDampHz:7.5,
breadcrumbMagnetRadius:2.35,mercyAssistScale:1.28,comboPitchStep:1
});
export const MULTI_AVATAR_COOP_GENRES = Object.freeze(new Set(['G04','G08','G09','G12','G13','G15']));
export const CALM_HARMONY_GENRES = Object.freeze(new Set(['G14','G20']));
export const LYDIAN_PENTATONIC_HZ = Object.freeze([261.63,293.66,329.63,369.99,392,440,493.88,523.25]);
const cl = (v,a,b) => (v < a ? a : v > b ? b : v);
export function normalizeChronoFeelVector(raw = {}, isCalmHarmony = false) {
const out = {};
for (const k of CHRONO_FEEL_PARAM_KEYS) {
const [lo, hi] = CHRONO_FEEL_PARAM_BOUNDS[k];
const v = Number.isFinite(Number(raw[k])) ? Number(raw[k]) : DEFAULT_CHRONO_FEEL_VECTOR_V1[k];
out[k] = cl(v, lo, hi);
}
if (isCalmHarmony) { out.hitStopMs = 0; out.squashStretchAmp = Math.min(out.squashStretchAmp, 0.08); out.cameraDampHz = Math.min(out.cameraDampHz, 6.2); }
return out;
}
export function vectorArrayToObject(arr = [], isCalmHarmony = false) {
const raw = {};
for (let i = 0; i < CHRONO_FEEL_PARAM_KEYS.length; i++) {
const k = CHRONO_FEEL_PARAM_KEYS[i], [lo, hi] = CHRONO_FEEL_PARAM_BOUNDS[k];
raw[k] = lo + cl(Number.isFinite(Number(arr[i])) ? Number(arr[i]) : 0.5, 0, 1) * (hi - lo);
}
return normalizeChronoFeelVector(raw, isCalmHarmony);
}
export function readCouchSeatInputs() {
const o = [null, null, null];
if (typeof window !== 'undefined' && window.WishsmithInputBus?.getSeats) {
try {
const bs = window.WishsmithInputBus.getSeats();
for (let i = 1; i <= 3; i++) { const s = bs[i]; if (s?.connected) o[i - 1] = { mx: s.lx || 0, mz: s.ly || 0, south: !!s.south, action: !!(s.east || s.west), join: !!s.south }; }
return o;
} catch (_e) {}
}
if (typeof navigator !== 'undefined' && navigator.getGamepads) {
const ps = navigator.getGamepads() || [];
for (let i = 1; i <= 3; i++) {
const g = ps[i]; if (!g?.connected) continue;
const ax = Math.abs(g.axes?.[0] || 0) > 0.14 ? g.axes[0] : 0, ay = Math.abs(g.axes?.[1] || 0) > 0.14 ? g.axes[1] : 0, so = !!g.buttons?.[0]?.pressed;
o[i - 1] = { mx: ax, mz: ay, south: so, action: !!(g.buttons?.[1]?.pressed || g.buttons?.[2]?.pressed), join: so };
}
}
return o;
}
export function createChronoFeelController({ genreId = 'G01', vector = null, calmMode = false } = {}) {
const isCalmHarmony = CALM_HARMONY_GENRES.has(genreId);
const coopModeType = MULTI_AVATAR_COOP_GENRES.has(genreId) ? 'multi_avatar' : 'costar_spark';
let vec = normalizeChronoFeelVector(vector || DEFAULT_CHRONO_FEEL_VECTOR_V1, isCalmHarmony || calmMode);
let calm = Boolean(calmMode || isCalmHarmony);
let coyoteMs = 0, bufMs = 0, hitStopMs = 0, squash = 0, combo = 0, lastComboSec = -99, lastFlashSec = -99;
let misses = 0, hardcore = false, starGoal = false, starCombo = false, starRelic = false, breadcrumbs = [];
const seats = [2, 3, 4].map((seat) => ({ seat, active: false, x: 0, y: 0.9, z: 0, vx: 0, vz: 0, bubbleTimer: 0, rescued: 0, assists: 0 }));
const mercyScale = () => (hardcore || isCalmHarmony ? 1 : misses >= 3 ? vec.mercyAssistScale : 1);
function stepHorizontal(vel, axis, maxSpeed, dt) {
const tgt = cl(axis, -1, 1) * maxSpeed, tau = Math.abs(axis) > 0.05 ? vec.accelMs : vec.decelMs;
const next = vel + (tgt - vel) * (1 - Math.exp((-dt * 1000) / Math.max(16, tau)));
return Math.abs(axis) <= 0.05 && Math.abs(next) < 0.08 ? 0 : next;
}
function stepVertical({ y, vy, grounded, jumpPressed, jumpHeld, jumpSpeed = 10.5, gravity = 28, dt = 1 / 60 }) {
const dm = dt * 1000, ms = mercyScale();
coyoteMs = grounded ? vec.coyoteMs * ms : Math.max(0, coyoteMs - dm);
bufMs = jumpPressed ? vec.inputBufferMs * ms : Math.max(0, bufMs - dm);
let jumped = false, rescuedByGrace = false;
if (bufMs > 0 && coyoteMs > 0) {
rescuedByGrace = !grounded || bufMs < vec.inputBufferMs * ms;
vy = jumpSpeed; grounded = false; coyoteMs = 0; bufMs = 0; squash = Math.max(squash, vec.squashStretchAmp); jumped = true;
}
if (!grounded) {
let g = gravity;
if (Math.abs(vy) <= vec.apexVyThreshold) g *= vec.apexGravityScale;
else if (vy > 0 && !jumpHeld) g *= vec.jumpCutMultiplier;
else if (vy < 0) g *= 1.38;
vy -= g * dt; y += vy * dt;
}
return { y, vy, grounded, jumped, rescuedByGrace };
}
function triggerImpact(ms = vec.hitStopMs) {
if (calm || isCalmHarmony) return { frozenMs: 0, flashAllowed: false };
hitStopMs = Math.max(hitStopMs, cl(ms, 0, 55));
squash = Math.max(squash, vec.squashStretchAmp);
return { frozenMs: hitStopMs, flashAllowed: true };
}
function consumeStepDt(rawDt, nowSec = 0) {
const dt = cl(Number(rawDt) || 1 / 60, 0.001, 0.05);
squash = Math.max(0, squash - dt * 5.2);
if (hitStopMs > 0) { hitStopMs = Math.max(0, hitStopMs - dt * 1000); return { simDt: dt * 0.05, frozen: true, nowSec }; }
return { simDt: dt, frozen: false, nowSec };
}
function getSquashScale() {
const sy = 1 + (calm ? Math.min(squash, 0.06) : squash), sxz = 1 / Math.sqrt(Math.max(0.5, sy));
return { x: sxz, y: sy, z: sxz };
}
function stepLeadCamera(camPos, lookPos, heroPos, heroVel, off, dt, occluderFn = null) {
const lx = heroPos.x + (heroVel.x || 0) * vec.cameraLeadSec, ly = (heroPos.y || 0) + 1.1, lz = heroPos.z + (heroVel.z || 0) * vec.cameraLeadSec;
let pull = 1;
if (typeof occluderFn === 'function') { const f = occluderFn(heroPos, off); if (Number.isFinite(f) && f > 0.2 && f < 1) pull = f; }
const k = 1 - Math.exp(-vec.cameraDampHz * dt);
camPos.x += (lx + off.x * pull - camPos.x) * k; camPos.y += (ly + off.y * pull - camPos.y) * k; camPos.z += (lz + off.z * pull - camPos.z) * k;
lookPos.x += (lx - lookPos.x) * k; lookPos.y += (ly - lookPos.y) * k; lookPos.z += (lz - lookPos.z) * k;
return { rollRad: 0 };
}
function initBreadcrumbs(origin = { x: 0, y: 0.7, z: 0 }, fwd = { x: 0, z: -1 }) {
const len = Math.hypot(fwd.x || 0, fwd.z || -1) || 1, dx = (fwd.x || 0) / len, dz = (fwd.z || -1) / len;
breadcrumbs = [1.25, 2.35, 3.45].map((d, i) => ({ id: i, x: origin.x + dx * d, y: (origin.y || 0.7) + 0.22 * Math.sin(i + 1), z: origin.z + dz * d, collected: false, pulse: i }));
return breadcrumbs;
}
function triggerComboEvent(nowSec = 0) {
combo = (nowSec - lastComboSec <= 1.8) ? Math.min(24, combo + 1) : 1;
lastComboSec = nowSec;
if (combo >= 4) starCombo = true;
const idx = Math.min(LYDIAN_PENTATONIC_HZ.length - 1, Math.floor((combo - 1) * vec.comboPitchStep));
const flashAllowed = !calm && !isCalmHarmony && (nowSec - lastFlashSec >= 0.52);
if (flashAllowed) lastFlashSec = nowSec;
return { combo, freqHz: LYDIAN_PENTATONIC_HZ[idx], lufsFloor: calm || isCalmHarmony ? -23 : -17, flashAllowed };
}
function stepBreadcrumbs(heroPos, dt, nowSec = 0) {
const magR = vec.breadcrumbMagnetRadius * mercyScale();
let hits = 0;
for (const b of breadcrumbs) {
if (b.collected) continue;
b.pulse += dt * 3.8;
let tx = heroPos.x, tz = heroPos.z, minD = Math.hypot(b.x - tx, b.z - tz);
for (const s of seats) { if (!s.active) continue; const d = Math.hypot(b.x - s.x, b.z - s.z); if (d < minD) { minD = d; tx = s.x; tz = s.z; } }
if (minD < magR) { const p = Math.min(1, dt * (7.5 + (magR - minD) * 4.2)); b.x += (tx - b.x) * p; b.z += (tz - b.z) * p; }
if (minD < 0.78) { b.collected = true; hits++; triggerComboEvent(nowSec); }
}
return hits;
}
function stepCouchSeats(seatInputs = null, p1 = { x: 0, y: 0.8, z: 0 }, dt = 1 / 60) {
const inputs = seatInputs || readCouchSeatInputs();
let activeCount = 0;
for (let i = 0; i < seats.length; i++) {
const s = seats[i], inp = inputs[i];
if (!inp) continue;
if (!s.active && (inp.south || inp.join || Math.abs(inp.mx || 0) > 0.2 || Math.abs(inp.mz || 0) > 0.2)) {
s.active = true; s.x = p1.x + (i - 1) * 1.35; s.y = (p1.y || 0.8) + (coopModeType === 'costar_spark' ? 0.85 : 0); s.z = p1.z + 1.1;
}
if (!s.active) continue;
activeCount++;
const spd = coopModeType === 'costar_spark' ? 11.5 : 9.2;
s.vx = stepHorizontal(s.vx, inp.mx || 0, spd, dt); s.vz = stepHorizontal(s.vz, inp.mz || 0, spd, dt);
s.x += s.vx * dt; s.z += s.vz * dt;
if (coopModeType === 'costar_spark') s.y = (p1.y || 0.8) + 0.9 + Math.sin(s.bubbleTimer * 4 + i) * 0.2;
const dist = Math.hypot(s.x - p1.x, s.z - p1.z);
if (dist > 11.5) {
s.bubbleTimer += dt;
if (s.bubbleTimer >= 2.1 || dist > 16) {
s.x += (p1.x - s.x) * Math.min(1, dt * 6.5); s.z += (p1.z - s.z) * Math.min(1, dt * 6.5);
if (dist < 2.2) { s.bubbleTimer = 0; s.rescued++; }
}
} else s.bubbleTimer = Math.max(0, s.bubbleTimer - dt * 2);
if (inp.south || inp.action) s.assists++;
}
return { activeCount, mode: coopModeType, seats };
}
return {
genreId, isCalmHarmony, coopModeType,
getVector: () => ({ ...vec }),
setVector: (v) => { vec = normalizeChronoFeelVector(v, calm || isCalmHarmony); },
setCalmMode: (v) => { calm = Boolean(v || isCalmHarmony); vec = normalizeChronoFeelVector(vec, calm); },
setHardcoreRelic: (v) => { hardcore = Boolean(v); },
recordFailure: () => { if (!isCalmHarmony) misses++; return mercyScale(); },
recordCheckpointClear: () => { misses = 0; starGoal = true; },
awardHiddenRelic: () => { starRelic = true; },
getCrestStars: () => ({ goal: starGoal, combo: starCombo, relic: starRelic, count: (starGoal ? 1 : 0) + (starCombo ? 1 : 0) + (starRelic ? 1 : 0) }),
getBreadcrumbs: () => breadcrumbs, getSeats: () => seats,
stepHorizontal, stepVertical, triggerImpact, consumeStepDt, getSquashScale,
stepLeadCamera, initBreadcrumbs, stepBreadcrumbs, stepCouchSeats, triggerComboEvent
};
}
export function attachChronoFeelStageVisuals(THREE, scene, ctrl, { accentHex = 0xfbbf24, sparkHex = 0x38bdf8 } = {}) {
const geoGem = new THREE.OctahedronGeometry(0.28, 0);
const matGem = new THREE.MeshStandardMaterial({ color: accentHex, emissive: accentHex, emissiveIntensity: 0.55, roughness: 0.25 });
const crumbsInst = new THREE.InstancedMesh(geoGem, matGem, 3); crumbsInst.frustumCulled = false;
const geoSpark = new THREE.OctahedronGeometry(0.32, 1);
const matSpark = new THREE.MeshStandardMaterial({ color: sparkHex, emissive: sparkHex, emissiveIntensity: 0.65, roughness: 0.2 });
const seatsInst = new THREE.InstancedMesh(geoSpark, matSpark, 3); seatsInst.frustumCulled = false;
scene.add(crumbsInst); scene.add(seatsInst);
const dummy = new THREE.Object3D();
function sync() {
const bs = ctrl.getBreadcrumbs();
for (let i = 0; i < 3; i++) {
const b = bs[i];
if (!b || b.collected) { dummy.position.set(0, -99, 0); dummy.scale.setScalar(0.001); }
else { dummy.position.set(b.x, b.y + Math.sin(b.pulse) * 0.14, b.z); dummy.rotation.set(0, b.pulse, 0); dummy.scale.setScalar(1); }
dummy.updateMatrix(); crumbsInst.setMatrixAt(i, dummy.matrix);
}
crumbsInst.instanceMatrix.needsUpdate = true;
const ss = ctrl.getSeats();
for (let i = 0; i < 3; i++) {
const s = ss[i];
if (!s || !s.active) { dummy.position.set(0, -99, 0); dummy.scale.setScalar(0.001); }
else { dummy.position.set(s.x, s.y, s.z); dummy.rotation.set(0, s.assists * 0.4, 0); dummy.scale.setScalar(1); }
dummy.updateMatrix(); seatsInst.setMatrixAt(i, dummy.matrix);
}
seatsInst.instanceMatrix.needsUpdate = true;
}
sync();
return { sync, dispose() { scene.remove(crumbsInst); scene.remove(seatsInst); geoGem.dispose(); matGem.dispose(); geoSpark.dispose(); matSpark.dispose(); } };
}
export function registerHeadlessStepHook(stepFn) { if (typeof window !== 'undefined') window.__wishsmithStepHeadless = stepFn; }
