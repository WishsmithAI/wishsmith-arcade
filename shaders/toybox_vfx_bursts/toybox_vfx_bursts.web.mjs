// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// MIT License - Wishsmith
// Toybox VFX Bursts - Three.js (WebGL2) twin of toybox_vfx_bursts.gdshader.
// ZERO imports: pass the THREE namespace in. Fully procedural, no textures.
//
// Exports:
//   BURST_KINDS, BURST_MODES, EASINGS, ease(name, t)
//   createBurstMaterial(THREE, opts)      -> ShaderMaterial (additive, transparent, depthWrite off)
//   createBurstMesh(THREE, opts)          -> Mesh (billboarded quad, billboard done in the vertex shader)
//   createBurstSystem(THREE, scene, opts) -> { spawn, spawnGoal, spawnJump, spawnCoin, spawnHit, update, clear, activeCount, dispose }
//   squashFlashObject(object3d, t, opts)  -> object3d (squash/stretch scale + white emissive flash)

export const BURST_KINDS = ['starburst', 'ring', 'squash_flash', 'coin_sparkle'];
export const BURST_MODES = { starburst: 0, ring: 1, squash_flash: 2, coin_sparkle: 3 };
export const EASINGS = ['out_expo', 'out_cubic', 'out_back', 'out_elastic', 'linear'];

// ---------------------------------------------------------------------------
// Easing (JS mirror of the shader curves, index = shader ease_mode)
// ---------------------------------------------------------------------------
function outExpo(x) { return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x); }
function outCubic(x) { const f = 1 - x; return 1 - f * f * f; }
function outBack(x) { const c1 = 1.70158; const c3 = c1 + 1; const f = x - 1; return 1 + c3 * f * f * f + c1 * f * f; }
function outElastic(x) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  return Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1;
}
function linear(x) { return x; }
const EASE_FNS = [outExpo, outCubic, outBack, outElastic, linear];

function easeIndex(name) {
  if (typeof name === 'number') return Math.max(0, Math.min(EASE_FNS.length - 1, name | 0));
  const i = EASINGS.indexOf(name);
  return i < 0 ? 0 : i;
}

/** ease('out_expo', t) - t is clamped to 0..1. Accepts a name or the shader index. */
export function ease(name, t) {
  const x = t < 0 ? 0 : t > 1 ? 1 : t;
  return EASE_FNS[easeIndex(name)](x);
}

function kindToMode(kind) {
  if (typeof kind === 'number') return Math.max(0, Math.min(3, kind | 0));
  const m = BURST_MODES[kind];
  return m === undefined ? 0 : m;
}

// ---------------------------------------------------------------------------
// GLSL (same maths as the .gdshader; written GLSL1-style, three.js upgrades it to WebGL2)
// ---------------------------------------------------------------------------
const VERT = /* glsl */ `
uniform vec2 uSize;
uniform float uBillboard;
varying vec2 vUv;

void main() {
  vUv = uv;
  if (uBillboard > 0.5) {
    // Billboard: take the node origin in view space, then offset the quad corner
    // along the camera's own X/Y axes (view space X/Y), re-applying the node scale.
    vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    vec2 s = vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz)) * uSize;
    mv.xy += position.xy * s;
    gl_Position = projectionMatrix * mv;
  } else {
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position * vec3(uSize, 1.0), 1.0);
  }
}
`;

const FRAG = /* glsl */ `
#define TAU 6.28318530718
#define PI 3.14159265359

uniform int uMode;
uniform float uProgress;
uniform int uEase;
uniform float uFadePower;
uniform float uIntensity;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform int uRayCount;
uniform float uRingThickness;
uniform float uSoftness;
uniform float uSpin;
uniform float uAutoPlay;
uniform float uAutoLoop;
uniform float uAutoDuration;
uniform float uAutoOffset;
uniform float uTime;
varying vec2 vUv;

float easeOutExpo(float x) { return x >= 1.0 ? 1.0 : 1.0 - pow(2.0, -10.0 * x); }
float easeOutCubic(float x) { float f = 1.0 - x; return 1.0 - f * f * f; }
float easeOutBack(float x) { float c1 = 1.70158; float c3 = c1 + 1.0; float f = x - 1.0; return 1.0 + c3 * f * f * f + c1 * f * f; }
float easeOutElastic(float x) {
  if (x <= 0.0) return 0.0;
  if (x >= 1.0) return 1.0;
  float c4 = TAU / 3.0;
  return pow(2.0, -10.0 * x) * sin((x * 10.0 - 0.75) * c4) + 1.0;
}
float applyEase(int m, float x) {
  if (m == 0) return easeOutExpo(x);
  if (m == 1) return easeOutCubic(x);
  if (m == 2) return easeOutBack(x);
  if (m == 3) return easeOutElastic(x);
  return x;
}

vec2 rot2(vec2 p, float a) {
  float c = cos(a);
  float s = sin(a);
  return vec2(c * p.x - s * p.y, s * p.x + c * p.y);
}

vec2 fxStarburst(vec2 p, float t, float e, float fade) {
  float r = length(p);
  float a = atan(p.y, p.x) + uSpin * TAU * t;
  float n = float(uRayCount);
  float sharp = mix(14.0, 1.5, uSoftness);
  float rays = pow(0.5 + 0.5 * cos(a * n), sharp);
  float raysShort = pow(0.5 + 0.5 * cos(a * n * 2.0 + PI), sharp * 1.6) * 0.55;
  float len = mix(0.15, 0.97, e);
  float taper = clamp(1.0 - r / len, 0.0, 1.0);
  float taperS = clamp(1.0 - r / (len * 0.55), 0.0, 1.0);
  float core = exp(-r * r * mix(70.0, 14.0, e)) * (1.0 - t);
  float m = max(rays * taper, raysShort * taperS) + core;
  float heat = clamp(core * 1.3 + (1.0 - clamp(r / len, 0.0, 1.0)) * 0.45, 0.0, 1.0);
  return vec2(clamp(m, 0.0, 1.0) * fade, heat);
}

vec2 fxRing(vec2 p, float t, float e, float fade) {
  float r = length(p);
  float big = mix(0.08, 0.9, e);
  float hw = max(uRingThickness * mix(1.0, 0.3, t) * 0.5, 0.004);
  float d = abs(r - big);
  float edge = mix(0.004, hw, uSoftness);
  float ring = 1.0 - smoothstep(hw - edge, hw, d);
  float halo = exp(-d * d / (hw * hw * 6.0 + 0.0001)) * 0.45;
  float d2 = abs(r - big * 0.72);
  float echo = (1.0 - smoothstep(hw * 0.2, hw * 0.8, d2)) * 0.45 * (1.0 - e);
  float fill = (1.0 - smoothstep(0.0, big, r)) * 0.2 * (1.0 - e);
  float m = ring + halo + echo + fill;
  float heat = clamp(1.0 - d / hw, 0.0, 1.0) * 0.85 + fill;
  return vec2(clamp(m, 0.0, 1.0) * fade, clamp(heat, 0.0, 1.0));
}

vec2 fxSquashFlash(vec2 p, float t, float e, float fade) {
  float osc = exp(-6.0 * t) * cos(t * 18.0);
  float sx = 1.0 + 0.6 * osc;
  float sy = 1.0 - 0.5 * osc;
  vec2 q = vec2(p.x / sx, p.y / sy);
  float rq = length(q);
  float discR = mix(0.3, 0.66, e);
  float disc = 1.0 - smoothstep(discR * (1.0 - 0.85 * uSoftness) - 0.01, discR, rq);
  float core = exp(-rq * rq * mix(34.0, 9.0, t));
  float streak = exp(-abs(p.y) * mix(36.0, 90.0, t)) * (1.0 - smoothstep(0.0, 1.0, abs(p.x))) * (1.0 - t);
  float m = disc * 0.75 + core + streak * 0.8;
  float heat = clamp(core + streak * 0.6 + disc * 0.3, 0.0, 1.0);
  return vec2(clamp(m, 0.0, 1.0) * fade, heat);
}

vec2 fxCoinSparkle(vec2 p, float t, float e, float fade) {
  float r = length(p);
  vec2 pr = rot2(p, uSpin * TAU * t);
  float pulse = (1.0 - t) * smoothstep(0.0, 0.12, t);
  float len = mix(0.2, 0.95, e);
  float wid = mix(70.0, 20.0, uSoftness);
  float hz = exp(-abs(pr.y) * wid) * (1.0 - smoothstep(0.0, len, abs(pr.x)));
  float vt = exp(-abs(pr.x) * wid) * (1.0 - smoothstep(0.0, len, abs(pr.y)));
  vec2 pd = rot2(pr, PI * 0.25);
  float wid2 = wid * 1.7;
  float hz2 = exp(-abs(pd.y) * wid2) * (1.0 - smoothstep(0.0, len * 0.5, abs(pd.x)));
  float vt2 = exp(-abs(pd.x) * wid2) * (1.0 - smoothstep(0.0, len * 0.5, abs(pd.y)));
  float star = max(max(hz, vt), max(hz2, vt2) * 0.6);
  float core = exp(-r * r * mix(120.0, 40.0, uSoftness));
  float dots = 0.0;
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float h = fract(sin(fi * 12.9898 + 4.1) * 43758.5453);
    float ang = TAU * (fi / 6.0 + h * 0.2) + uSpin * TAU * t * 0.5;
    float rad = (0.3 + 0.5 * h) * e;
    vec2 c = vec2(cos(ang), sin(ang)) * rad;
    float tw = 0.5 + 0.5 * sin(t * TAU * (2.0 + h * 3.0) + fi * 1.7);
    vec2 dv = p - c;
    dots += exp(-dot(dv, dv) * mix(900.0, 250.0, uSoftness)) * tw * (1.0 - t);
  }
  float m = (star + core) * pulse + dots * 0.9;
  float heat = clamp(core * pulse + star * pulse * 0.4 + dots * 0.5, 0.0, 1.0);
  return vec2(clamp(m, 0.0, 1.0) * mix(1.0, fade, 0.5), heat);
}

void main() {
  float t = clamp(uProgress, 0.0, 1.0);
  if (uAutoPlay > 0.5) {
    float x = (uTime + uAutoOffset) / max(uAutoDuration, 0.001);
    t = uAutoLoop > 0.5 ? fract(x) : clamp(x, 0.0, 1.0);
  }
  float e = applyEase(uEase, t);
  float fade = pow(1.0 - t, uFadePower);
  vec2 p = vec2(vUv.x * 2.0 - 1.0, vUv.y * 2.0 - 1.0);

  vec2 res;
  if (uMode == 0) res = fxStarburst(p, t, e, fade);
  else if (uMode == 1) res = fxRing(p, t, e, fade);
  else if (uMode == 2) res = fxSquashFlash(p, t, e, fade);
  else res = fxCoinSparkle(p, t, e, fade);

  float edge = 1.0 - smoothstep(0.88, 1.0, max(abs(p.x), abs(p.y)));
  float m = res.x * edge;
  if (m < 0.003) discard;
  vec3 col = mix(uColorA, uColorB, res.y) * uIntensity;
  gl_FragColor = vec4(col, clamp(m, 0.0, 1.0));
  #include <colorspace_fragment>
}
`;

// ---------------------------------------------------------------------------
// Per-kind defaults (shape, timing, colors)
// ---------------------------------------------------------------------------
const KIND_DEFAULTS = {
  starburst: { duration: 0.55, size: 2.0, colorA: 0xff9e1f, colorB: 0xfff7cc, intensity: 2.0, rayCount: 12, ringThickness: 0.14, softness: 0.35, spin: 0.25, ease: 0, fadePower: 1.5 },
  ring: { duration: 0.6, size: 2.4, colorA: 0x38d6ff, colorB: 0xe8fbff, intensity: 2.0, rayCount: 12, ringThickness: 0.16, softness: 0.4, spin: 0.0, ease: 0, fadePower: 1.4 },
  squash_flash: { duration: 0.4, size: 1.6, colorA: 0xffd24a, colorB: 0xffffff, intensity: 2.2, rayCount: 12, ringThickness: 0.14, softness: 0.45, spin: 0.0, ease: 1, fadePower: 1.6 },
  coin_sparkle: { duration: 0.5, size: 1.2, colorA: 0xffc933, colorB: 0xffffff, intensity: 2.4, rayCount: 12, ringThickness: 0.14, softness: 0.35, spin: 0.35, ease: 2, fadePower: 1.2 },
};

function pickKindDefaults(kind) {
  const names = BURST_KINDS;
  const k = typeof kind === 'number' ? names[Math.max(0, Math.min(3, kind | 0))] : kind;
  return KIND_DEFAULTS[k] || KIND_DEFAULTS.starburst;
}

function num(v, fallback) { return typeof v === 'number' && !Number.isNaN(v) ? v : fallback; }

// Writes opts (merged over base defaults) into a material's uniforms. No allocation except Color.set parsing.
function applyToUniforms(u, base, o) {
  u.uProgress.value = num(o.progress, 0);
  u.uEase.value = easeIndex(o.ease !== undefined ? o.ease : base.ease);
  u.uFadePower.value = num(o.fadePower, base.fadePower);
  u.uIntensity.value = num(o.intensity, base.intensity);
  u.uColorA.value.set(o.colorA !== undefined ? o.colorA : o.color !== undefined ? o.color : base.colorA);
  u.uColorB.value.set(o.colorB !== undefined ? o.colorB : base.colorB);
  u.uRayCount.value = Math.max(3, Math.min(32, Math.round(num(o.rayCount, base.rayCount))));
  u.uRingThickness.value = num(o.ringThickness, base.ringThickness);
  u.uSoftness.value = Math.max(0, Math.min(1, num(o.softness, base.softness)));
  u.uSpin.value = num(o.spin, base.spin);
  u.uAutoPlay.value = o.autoPlay ? 1 : 0;
  u.uAutoLoop.value = o.loop === false ? 0 : 1;
  u.uAutoDuration.value = num(o.duration, base.duration);
  u.uAutoOffset.value = num(o.autoOffset, 0);
  u.uBillboard.value = o.billboard === false ? 0 : 1;
}

// ---------------------------------------------------------------------------
// createBurstMaterial
// ---------------------------------------------------------------------------
/**
 * opts: kind ('starburst'|'ring'|'squash_flash'|'coin_sparkle') or mode (0..3), progress (0..1),
 *       colorA, colorB (hex number / css string / THREE.Color), intensity, rayCount, ringThickness,
 *       softness (0..1), spin (turns per burst), ease (name or index), fadePower,
 *       autoPlay (bool), loop (bool, default true), duration (seconds, used by autoPlay),
 *       autoOffset (seconds), billboard (bool, default true).
 * The returned material has helpers on userData:
 *   setProgress(t), setKind(kind), tick(dt) (advances uTime for autoPlay).
 */
export function createBurstMaterial(THREE, opts = {}) {
  const o = opts || {};
  const kind = o.kind !== undefined ? o.kind : o.mode !== undefined ? o.mode : 'starburst';
  const base = pickKindDefaults(kind);
  const uniforms = {
    uMode: { value: kindToMode(kind) },
    uProgress: { value: 0 },
    uEase: { value: 0 },
    uFadePower: { value: 1.5 },
    uIntensity: { value: 2 },
    uColorA: { value: new THREE.Color() },
    uColorB: { value: new THREE.Color() },
    uRayCount: { value: 12 },
    uRingThickness: { value: 0.14 },
    uSoftness: { value: 0.35 },
    uSpin: { value: 0.25 },
    uAutoPlay: { value: 0 },
    uAutoLoop: { value: 1 },
    uAutoDuration: { value: 0.6 },
    uAutoOffset: { value: 0 },
    uTime: { value: 0 },
    uSize: { value: new THREE.Vector2(1, 1) },
    uBillboard: { value: 1 },
  };
  applyToUniforms(uniforms, base, o);

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    depthWrite: false,
    depthTest: o.depthTest !== false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
    fog: false,
    lights: false,
  });
  material.name = 'ToyboxVfxBurst';
  material.userData.setProgress = (t) => { uniforms.uProgress.value = t < 0 ? 0 : t > 1 ? 1 : t; };
  material.userData.setKind = (k) => { uniforms.uMode.value = kindToMode(k); };
  material.userData.tick = (dt) => { uniforms.uTime.value += dt; };
  material.userData.burstKind = typeof kind === 'number' ? BURST_KINDS[kindToMode(kind)] : kind;
  return material;
}

// ---------------------------------------------------------------------------
// createBurstMesh
// ---------------------------------------------------------------------------
/**
 * Billboarded quad. Billboarding happens in the vertex shader (no per-frame lookAt, so it also works
 * inside instanced/pooled use). opts = createBurstMaterial opts plus:
 *   size (world units, default per kind), position (Vector3-like), geometry (reuse a shared PlaneGeometry),
 *   renderOrder (default 10), material (reuse a material instead of creating one).
 * mesh.userData.setProgress(t) forwards to the material. Set billboard:false for a flat quad (then rotate it).
 */
export function createBurstMesh(THREE, opts = {}) {
  const o = opts || {};
  const kind = o.kind !== undefined ? o.kind : o.mode !== undefined ? o.mode : 'starburst';
  const base = pickKindDefaults(kind);
  const material = o.material || createBurstMaterial(THREE, o);
  const geometry = o.geometry || new THREE.PlaneGeometry(1, 1);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'ToyboxVfxBurstMesh';
  mesh.frustumCulled = false; // the vertex shader moves the corners, the 1x1 bounds can be wrong
  mesh.renderOrder = num(o.renderOrder, 10);
  const size = num(o.size, base.size);
  material.uniforms.uSize.value.set(size, size);
  if (o.position) {
    const p = o.position;
    if (Array.isArray(p)) mesh.position.set(p[0], p[1], p[2]);
    else mesh.position.set(p.x, p.y, p.z);
  }
  mesh.userData.setProgress = material.userData.setProgress;
  mesh.userData.isBurstMesh = true;
  return mesh;
}

// ---------------------------------------------------------------------------
// createBurstSystem (pooled)
// ---------------------------------------------------------------------------
// Preset recipes: each entry is a list of spawn steps relative to the preset origin.
const GOAL_STEPS = [
  { kind: 'starburst', delay: 0.0, size: 5.5, colorA: 0xffb21f, colorB: 0xfffbe0, intensity: 2.6, rayCount: 14, duration: 0.9, spin: 0.2 },
  { kind: 'ring', delay: 0.0, size: 6.5, colorA: 0xffd24a, colorB: 0xffffff, intensity: 2.2, duration: 0.8 },
  { kind: 'ring', delay: 0.12, size: 8.5, colorA: 0x4be3ff, colorB: 0xe8fbff, intensity: 2.0, ringThickness: 0.1, duration: 0.9 },
  { kind: 'squash_flash', delay: 0.0, size: 3.2, colorA: 0xfff2a8, colorB: 0xffffff, intensity: 2.6, duration: 0.45 },
  { kind: 'coin_sparkle', delay: 0.18, size: 2.2, ox: -1.6, oy: 1.2, duration: 0.55 },
  { kind: 'coin_sparkle', delay: 0.26, size: 1.8, ox: 1.7, oy: 0.8, duration: 0.55, colorA: 0xff7ad9 },
  { kind: 'coin_sparkle', delay: 0.34, size: 1.6, ox: 0.2, oy: 2.0, duration: 0.55, colorA: 0x7affc9 },
];
const JUMP_STEPS = [
  { kind: 'ring', delay: 0.0, size: 2.2, colorA: 0xbfe8ff, colorB: 0xffffff, intensity: 1.5, ringThickness: 0.2, softness: 0.55, duration: 0.38, flat: true },
  { kind: 'squash_flash', delay: 0.0, size: 1.1, colorA: 0xdff6ff, colorB: 0xffffff, intensity: 1.4, duration: 0.26 },
];
const COIN_STEPS = [
  { kind: 'coin_sparkle', delay: 0.0, size: 1.5, duration: 0.5 },
  { kind: 'ring', delay: 0.0, size: 1.2, colorA: 0xffd24a, colorB: 0xffffff, intensity: 1.6, ringThickness: 0.12, duration: 0.35 },
];
const HIT_STEPS = [
  { kind: 'squash_flash', delay: 0.0, size: 2.6, colorA: 0xffe14a, colorB: 0xffffff, intensity: 2.8, duration: 0.3 },
  { kind: 'starburst', delay: 0.0, size: 3.0, colorA: 0xff5a3a, colorB: 0xfff0b0, intensity: 2.4, rayCount: 8, softness: 0.2, duration: 0.4, spin: 0.1 },
];

function toXYZ(position, out) {
  if (!position) { out.x = 0; out.y = 0; out.z = 0; return out; }
  if (Array.isArray(position)) { out.x = position[0]; out.y = position[1]; out.z = position[2]; return out; }
  out.x = position.x; out.y = position.y; out.z = position.z;
  return out;
}

/**
 * opts: poolSize (default 32), renderOrder (default 10), scale (global size multiplier, default 1).
 * Returns { spawn(kind, position, opts), spawnGoal, spawnJump, spawnCoin, spawnHit, update(dt),
 *           clear(), activeCount(), poolSize, dispose() }.
 * All meshes are created up front and reused; update() and spawn() do not allocate per burst
 * (apart from parsing a css-string color if you pass one). If every slot is busy the OLDEST active
 * burst is recycled, so spawning never fails and never grows the pool.
 */
export function createBurstSystem(THREE, scene, opts = {}) {
  const o = opts || {};
  const poolSize = Math.max(1, Math.round(num(o.poolSize, 32)));
  const globalScale = num(o.scale, 1);
  const geometry = new THREE.PlaneGeometry(1, 1);
  const slots = new Array(poolSize);
  for (let i = 0; i < poolSize; i++) {
    const mesh = createBurstMesh(THREE, { kind: 'starburst', geometry, renderOrder: num(o.renderOrder, 10) });
    mesh.visible = false;
    if (scene) scene.add(mesh);
    slots[i] = { mesh, material: mesh.material, active: false, age: 0, delay: 0, duration: 1, serial: 0, flat: false };
  }
  let serial = 0;
  let active = 0;
  let disposed = false;
  const tmp = { x: 0, y: 0, z: 0 };

  function acquire() {
    let oldest = null;
    for (let i = 0; i < poolSize; i++) {
      const s = slots[i];
      if (!s.active) return s;
      if (oldest === null || s.serial < oldest.serial) oldest = s;
    }
    return oldest; // recycle the oldest burst
  }

  function spawn(kind, position, sopts) {
    if (disposed) return null;
    const so = sopts || {};
    const base = pickKindDefaults(kind);
    const slot = acquire();
    if (!slot.active) active++;
    const u = slot.material.uniforms;
    u.uMode.value = kindToMode(kind);
    applyToUniforms(u, base, so);
    u.uAutoPlay.value = 0; // pooled bursts are always driven by update()
    u.uProgress.value = 0;
    const size = num(so.size, base.size) * globalScale;
    u.uSize.value.set(size, size);
    const mesh = slot.mesh;
    toXYZ(position, tmp);
    mesh.position.set(tmp.x + num(so.ox, 0), tmp.y + num(so.oy, 0), tmp.z + num(so.oz, 0));
    slot.flat = !!so.flat;
    if (slot.flat) {
      u.uBillboard.value = 0;
      mesh.rotation.set(-Math.PI / 2, 0, 0);
    } else {
      mesh.rotation.set(0, 0, 0);
    }
    slot.age = 0;
    slot.delay = num(so.delay, 0);
    slot.duration = Math.max(0.05, num(so.duration, base.duration));
    slot.serial = ++serial;
    slot.active = true;
    mesh.visible = slot.delay <= 0;
    return mesh;
  }

  function preset(steps, position, popts) {
    const po = popts || {};
    const sizeMul = num(po.scale, 1);
    const ix = num(po.intensity, 1);
    let first = null;
    for (let i = 0; i < steps.length; i++) {
      const st = steps[i];
      // build the per-step options without cloning the step object (reuse a scratch)
      PRESET_SCRATCH.kind = st.kind;
      PRESET_SCRATCH.delay = st.delay;
      PRESET_SCRATCH.size = st.size * sizeMul;
      PRESET_SCRATCH.colorA = po.colorA !== undefined ? po.colorA : st.colorA;
      PRESET_SCRATCH.colorB = po.colorB !== undefined ? po.colorB : st.colorB;
      PRESET_SCRATCH.intensity = st.intensity !== undefined ? st.intensity * ix : undefined;
      PRESET_SCRATCH.rayCount = st.rayCount;
      PRESET_SCRATCH.ringThickness = st.ringThickness;
      PRESET_SCRATCH.softness = st.softness;
      PRESET_SCRATCH.spin = st.spin;
      PRESET_SCRATCH.duration = st.duration;
      PRESET_SCRATCH.flat = st.flat;
      PRESET_SCRATCH.ox = (st.ox || 0) * sizeMul;
      PRESET_SCRATCH.oy = (st.oy || 0) * sizeMul;
      PRESET_SCRATCH.oz = 0;
      const m = spawn(st.kind, position, PRESET_SCRATCH);
      if (first === null) first = m;
    }
    return first;
  }
  const PRESET_SCRATCH = {};

  function update(dt) {
    if (disposed || active === 0) return;
    for (let i = 0; i < poolSize; i++) {
      const s = slots[i];
      if (!s.active) continue;
      s.age += dt;
      const local = s.age - s.delay;
      if (local < 0) continue;
      if (local >= s.duration) {
        s.active = false;
        s.mesh.visible = false;
        active--;
        continue;
      }
      s.mesh.visible = true;
      s.material.uniforms.uProgress.value = local / s.duration;
    }
  }

  function clear() {
    for (let i = 0; i < poolSize; i++) {
      slots[i].active = false;
      slots[i].mesh.visible = false;
    }
    active = 0;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    for (let i = 0; i < poolSize; i++) {
      const s = slots[i];
      if (s.mesh.parent) s.mesh.parent.remove(s.mesh);
      s.material.dispose();
    }
    geometry.dispose();
    active = 0;
  }

  return {
    poolSize,
    spawn,
    spawnGoal: (position, popts) => preset(GOAL_STEPS, position, popts),
    spawnJump: (position, popts) => preset(JUMP_STEPS, position, popts),
    spawnCoin: (position, popts) => preset(COIN_STEPS, position, popts),
    spawnHit: (position, popts) => preset(HIT_STEPS, position, popts),
    update,
    clear,
    activeCount: () => active,
    dispose,
  };
}

// ---------------------------------------------------------------------------
// squashFlashObject
// ---------------------------------------------------------------------------
/**
 * Squash/stretch + white emissive flash on any Object3D for t in 0..1 (call each frame while animating).
 * - Scale is relative to the scale the object had on the first call (stored in userData.__burstFx).
 * - Volume-ish preserving: y gets the opposite of x/z. t=0 punches wide+short, then rebounds tall+thin, settles.
 * - Flash: emissive blends toward white and emissiveIntensity toward `flash` on materials that have `emissive`.
 *   Materials are cloned once on the first call (opts.cloneMaterials !== false) so a shared material
 *   does not flash every object that uses it. At t>=1 (or t<=0) the original scale and emissive are restored exactly.
 * opts: amount (default 0.35), flash (peak emissiveIntensity, default 1.5), wobble (oscillations, default 2.5), cloneMaterials.
 */
export function squashFlashObject(object3d, t, opts = {}) {
  if (!object3d) return object3d;
  const o = opts || {};
  let fx = object3d.userData.__burstFx;
  if (!fx) {
    fx = { sx: object3d.scale.x, sy: object3d.scale.y, sz: object3d.scale.z, mats: [], saved: [] };
    const clone = o.cloneMaterials !== false;
    object3d.traverse((child) => {
      const m = child.material;
      if (!m) return;
      const list = Array.isArray(m) ? m : [m];
      for (let i = 0; i < list.length; i++) {
        let mat = list[i];
        if (!mat || !mat.emissive) continue;
        if (clone && typeof mat.clone === 'function') {
          mat = mat.clone();
          if (Array.isArray(m)) m[i] = mat; else child.material = mat;
        }
        fx.mats.push(mat);
        fx.saved.push({ r: mat.emissive.r, g: mat.emissive.g, b: mat.emissive.b, i: mat.emissiveIntensity === undefined ? 1 : mat.emissiveIntensity });
      }
    });
    object3d.userData.__burstFx = fx;
  }
  const x = t < 0 ? 0 : t > 1 ? 1 : t;
  if (x <= 0 || x >= 1) {
    object3d.scale.set(fx.sx, fx.sy, fx.sz);
    for (let i = 0; i < fx.mats.length; i++) {
      const s = fx.saved[i];
      fx.mats[i].emissive.setRGB(s.r, s.g, s.b);
      fx.mats[i].emissiveIntensity = s.i;
    }
    return object3d;
  }
  const amount = num(o.amount, 0.35);
  const wobble = num(o.wobble, 2.5);
  const k = Math.exp(-5 * x) * Math.cos(x * wobble * 2 * Math.PI); // +1 at start, damped
  const sy = 1 - amount * k;          // short first, tall on rebound
  const sxz = 1 + amount * 0.6 * k;   // wide first, thin on rebound
  object3d.scale.set(fx.sx * sxz, fx.sy * sy, fx.sz * sxz);
  const f = Math.pow(1 - x, 2.2); // 1 -> 0 flash envelope
  const peak = num(o.flash, 1.5);
  for (let i = 0; i < fx.mats.length; i++) {
    const s = fx.saved[i];
    // blend from the original emissive toward white, and lift the intensity toward `peak`
    fx.mats[i].emissive.setRGB(s.r + (1 - s.r) * f, s.g + (1 - s.g) * f, s.b + (1 - s.b) * f);
    fx.mats[i].emissiveIntensity = s.i + (Math.max(peak, s.i) - s.i) * f;
  }
  return object3d;
}
