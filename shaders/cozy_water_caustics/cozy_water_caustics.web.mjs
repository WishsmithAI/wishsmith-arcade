// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// MIT License - Wishsmith
// cozy_water_caustics.web.mjs - zero-import ES module. Pass the THREE namespace in.
//
// Cozy stylized water for Three.js (WebGL2, tested against r180+; ShaderMaterial based):
//   * createWaterMaterial(THREE, opts)         transparent water ShaderMaterial
//   * createWaterMesh(THREE, opts)             flat plane (many segments) + water material
//   * createCausticsFloorMaterial(THREE, opts) seabed / pool floor lit by the SAME caustic web
//   * createCausticsFloorMesh(THREE, opts)     convenience plane for the floor material
//   * createShoreDistanceTexture(THREE, opts)  bake a shore distance mask from a JS function
//   * updateWater(target, timeSeconds)         drive the animation (call once per frame)
//   * setWaterPalette(target, palette)         swap colors (preset name or color object)
//   * setWaterParams(target, params)           change any documented option at runtime
//   * setWaterDepthTexture(target, tex, o)     OPTIONAL depth-buffer shoreline (see README)
//   * disposeWaterMaterial / disposeWaterMesh / disposeWater
//
// No depth buffer or extra render target is needed by default: the shoreline (foam, depth tint,
// edge fade) comes from a shore distance field that is either analytic (box / circle) or baked
// into a tiny mask texture. All waves and caustics are evaluated in WORLD XZ, so water and floor
// line up and tiles are seamless.

const SRGB = 'srgb';

// ------------------------------------------------------------------------------------------
// Parameter table: [uniformName, type, defaultValue, kind]
//   type: f float | c color | v2 | v3 | v3n (normalized vec3) | v4
//   kind: b both materials | w water only | f floor only
// ------------------------------------------------------------------------------------------
const PARAMS = {
  // shared
  timeScale:          ['uTimeScale', 'f', 1.0, 'b'],
  shallowColor:       ['uShallow', 'c', '#80e3d4', 'b'],
  deepColor:          ['uDeep', 'c', '#1e6e99', 'b'],
  causticColor:       ['uCausticColor', 'c', '#eaffff', 'b'],
  sunColor:           ['uSunColor', 'c', '#fff5d6', 'b'],
  sunDirection:       ['uSunDir', 'v3n', [0.4, 0.8, 0.3], 'b'],
  causticScale:       ['uCausticScale', 'f', 0.9, 'b'],
  causticSpeed:       ['uCausticSpeed', 'f', 0.35, 'b'],
  causticDirA:        ['uCausticDirA', 'v2', [0.9, 0.3], 'b'],
  causticDirB:        ['uCausticDirB', 'v2', [-0.55, 0.8], 'b'],
  causticLayerRatio:  ['uCausticRatio', 'f', 1.3, 'b'],
  causticSharpness:   ['uCausticSharp', 'f', 1.6, 'b'],
  edgeFade:           ['uEdgeFade', 'f', 0.35, 'b'],
  shapeCenter:        ['uShapeCenter', 'v2', [0, 0], 'b'],
  shapeHalfExtents:   ['uShapeHalf', 'v2', [8, 8], 'b'],
  shoreMaxDistance:   ['uShoreMaxDist', 'f', 4.0, 'b'],
  shoreMapRect:       ['uShoreRect', 'v4', [-10, -10, 20, 20], 'b'],
  // water
  bobHeight:          ['uBobHeight', 'f', 0.06, 'w'],
  bobSpeed:           ['uBobSpeed', 'f', 1.0, 'w'],
  bobFrequency:       ['uBobFreq', 'f', 1.0, 'w'],
  detailRipple:       ['uDetail', 'f', 0.5, 'w'],
  surfaceCaustic:     ['uSurfaceCaustic', 'f', 0.18, 'w'],
  foamColor:          ['uFoam', 'c', '#ffffff', 'w'],
  foamWidth:          ['uFoamWidth', 'f', 0.7, 'w'],
  foamBreakup:        ['uFoamBreakup', 'f', 0.6, 'w'],
  foamCutoff:         ['uFoamCutoff', 'f', 0.32, 'w'],
  foamSoftness:       ['uFoamSoft', 'f', 0.2, 'w'],
  foamOpacity:        ['uFoamOpacity', 'f', 0.95, 'w'],
  foamNoiseScale:     ['uFoamNoise', 'f', 2.2, 'w'],
  foamPulseSpeed:     ['uFoamPulse', 'f', 1.4, 'w'],
  skyTop:             ['uSkyTop', 'c', '#9fd8ff', 'w'],
  skyHorizon:         ['uSkyHorizon', 'c', '#e6f6ff', 'w'],
  fresnelPower:       ['uFresnelPower', 'f', 3.0, 'w'],
  fresnelStrength:    ['uFresnelStrength', 'f', 0.7, 'w'],
  glintPower:         ['uGlintPower', 'f', 220.0, 'w'],
  glintStrength:      ['uGlintStrength', 'f', 1.4, 'w'],
  glintSparkle:       ['uGlintSparkle', 'f', 0.6, 'w'],
  shallowAlpha:       ['uShallowAlpha', 'f', 0.55, 'w'],
  deepAlpha:          ['uDeepAlpha', 'f', 0.92, 'w'],
  opacity:            ['uOpacity', 'f', 1.0, 'w'],
  depthBase:          ['uDepthBase', 'f', 0.3, 'w'],
  shoreGradient:      ['uShoreGradient', 'f', 3.0, 'w'],
  depthAbsorption:    ['uDepthAbsorb', 'f', 0.6, 'w'],
  // floor
  baseColor:          ['uBaseColor', 'c', '#d8c8a0', 'f'],
  waterLevel:         ['uWaterLevel', 'f', 0.0, 'f'],
  floorAbsorption:    ['uFloorAbsorb', 'f', 0.6, 'f'],
  tintAmount:         ['uTintAmount', 'f', 0.9, 'f'],
  mapRepeat:          ['uMapRepeat', 'v2', [1, 1], 'f'],
  causticStrength:    ['uCausticStrength', 'f', 1.0, 'f'],
  causticDepthFalloff: ['uCausticFalloff', 'f', 0.35, 'f'],
};

const GLSL_TYPE = { f: 'float', c: 'vec3', v2: 'vec2', v3: 'vec3', v3n: 'vec3', v4: 'vec4' };

/** Default option values for the water material (and shared floor options). */
export const WATER_DEFAULTS = (() => {
  const d = {};
  for (const k of Object.keys(PARAMS)) if (PARAMS[k][3] !== 'f') d[k] = PARAMS[k][2];
  d.shape = 'none'; // 'none' | 'box' | 'circle' | 'map'
  d.shapeMode = 'pond'; // 'pond' = water inside the shape, 'island' = shape is land
  d.quality = 'high'; // 'high' | 'low' (low swaps the 2nd Voronoi layer for a cheap sine layer)
  d.fog = false;
  return d;
})();

/** Ready-made palettes. Keys: shallow, deep, foam, skyTop, skyHorizon, sun, caustic. */
export const WATER_PALETTES = {
  cozyPond:  { shallow: '#80e3d4', deep: '#1e6e99', foam: '#ffffff', skyTop: '#9fd8ff', skyHorizon: '#e6f6ff', sun: '#fff5d6', caustic: '#eaffff' },
  tropical:  { shallow: '#5ff2d0', deep: '#0b6fb8', foam: '#ffffff', skyTop: '#6fc8ff', skyHorizon: '#d8fbff', sun: '#fffbe0', caustic: '#f4ffff' },
  mintLagoon: { shallow: '#a8f5c8', deep: '#2f9a9c', foam: '#f6fff8', skyTop: '#a8e8e0', skyHorizon: '#eafff4', sun: '#fff8dc', caustic: '#f0fff8' },
  sunsetBay: { shallow: '#ffb48a', deep: '#5a3f9a', foam: '#fff3e6', skyTop: '#ff9f7a', skyHorizon: '#ffd9a8', sun: '#ffc27a', caustic: '#ffe6c8' },
  twilight:  { shallow: '#5b8fd6', deep: '#17224f', foam: '#d8e6ff', skyTop: '#2a3a7a', skyHorizon: '#7f8fd0', sun: '#b8c8ff', caustic: '#9fc0ff' },
  swampy:    { shallow: '#9ccf6a', deep: '#2f5a3a', foam: '#e8f2c8', skyTop: '#a8c890', skyHorizon: '#e0ecb8', sun: '#f6f0b0', caustic: '#d8f0a0' },
};

const PALETTE_TO_PARAM = {
  shallow: 'shallowColor', deep: 'deepColor', foam: 'foamColor', skyTop: 'skyTop',
  skyHorizon: 'skyHorizon', sun: 'sunColor', caustic: 'causticColor',
};

// ------------------------------------------------------------------------------------------
// GLSL (GLSL ES 1.00 style, valid under WebGL2 because ShaderMaterial converts it)
// ------------------------------------------------------------------------------------------

function uniformDecls(kind) {
  let s = 'uniform float uTime;\n';
  for (const k of Object.keys(PARAMS)) {
    const [u, t, , kd] = PARAMS[k];
    if (kd === 'b' || kd === kind) s += 'uniform ' + GLSL_TYPE[t] + ' ' + u + ';\n';
  }
  s += 'uniform float uShape;\nuniform float uShapeIsland;\nuniform sampler2D uShoreMap;\n';
  return s;
}

/** Caustic + noise GLSL functions. Needs the shared uniforms (see uniformDecls). Exported for reuse. */
export const CAUSTICS_GLSL = `
vec2 cwHash22(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return fract(sin(p) * 43758.5453);
}
float cwNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = cwHash22(i).x;
  float b = cwHash22(i + vec2(1.0, 0.0)).x;
  float c = cwHash22(i + vec2(0.0, 1.0)).x;
  float d = cwHash22(i + vec2(1.0, 1.0)).x;
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
float cwWeb(vec2 p, float t) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  float d1 = 8.0;
  float d2 = 8.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(float(x), float(y));
      vec2 o = cwHash22(i + g);
      o = 0.5 + 0.5 * sin(t + 6.2831853 * o);
      float d = length(g + o - f);
      if (d < d1) { d2 = d1; d1 = d; }
      else if (d < d2) { d2 = d; }
    }
  }
  return d2 - d1;
}
// Two scrolling layers (different directions + scales) -> classic caustic web in 0..1.
float cwCaustics(vec2 xz, float t) {
  vec2 p1 = xz * uCausticScale + uCausticDirA * t;
  vec2 p2 = (mat2(0.8, 0.6, -0.6, 0.8) * xz) * uCausticScale * uCausticRatio + uCausticDirB * t;
  float a = 1.0 - smoothstep(0.0, 0.22, cwWeb(p1, t * 0.9));
  float b;
  #ifdef CW_CHEAP
    vec2 q = p2 + 0.35 * vec2(sin(p2.y * 1.7 + t), sin(p2.x * 1.9 - t * 1.2));
    float s = abs(sin(q.x * 3.14159) * sin(q.y * 3.14159));
    b = 1.0 - smoothstep(0.0, 0.35, s);
  #else
    b = 1.0 - smoothstep(0.0, 0.22, cwWeb(p2, t * 1.1 + 3.0));
  #endif
  float c = mix(0.5 * (a + b), sqrt(a * b), 0.6);
  return pow(clamp(c, 0.0, 1.0), uCausticSharp);
}
`;

/** Shore distance GLSL: positive inside the water, 0 at the shore, negative on land. */
export const SHORE_GLSL = `
float cwShoreDist(vec2 xz) {
  if (uShape < 0.5) return 1000.0;
  if (uShape < 1.5) {
    vec2 q = abs(xz - uShapeCenter) - uShapeHalf;
    float sdf = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
    return uShapeIsland > 0.5 ? sdf : -sdf;
  }
  if (uShape < 2.5) {
    vec2 q = (xz - uShapeCenter) / max(uShapeHalf, vec2(0.0001));
    float sdf = (length(q) - 1.0) * min(uShapeHalf.x, uShapeHalf.y);
    return uShapeIsland > 0.5 ? sdf : -sdf;
  }
  vec2 uv = (xz - uShoreRect.xy) / max(uShoreRect.zw, vec2(0.0001));
  return texture2D(uShoreMap, uv).r * uShoreMaxDist;
}
`;

const WATER_VERT = () => `
${uniformDecls('w')}
varying vec3 vWorldPos;
varying vec2 vSlope;
#include <fog_pars_vertex>
void cwWave(vec2 p, float t, vec2 k, float amp, float w, float phase, inout vec3 r) {
  float s = k.x * p.x + k.y * p.y + w * t + phase;
  r.x += amp * sin(s);
  r.y += amp * k.x * cos(s);
  r.z += amp * k.y * cos(s);
}
// Gentle bob: 3 sines with different headings. Returns (height, dh/dx, dh/dz) - analytic slope.
vec3 cwBob(vec2 p, float t) {
  vec3 r = vec3(0.0);
  cwWave(p, t, vec2(0.85, 0.35) * uBobFreq, uBobHeight * 0.55, 1.10 * uBobSpeed, 0.0, r);
  cwWave(p, t, vec2(-0.40, 0.95) * uBobFreq * 1.7, uBobHeight * 0.30, 1.55 * uBobSpeed, 1.7, r);
  cwWave(p, t, vec2(0.60, -0.80) * uBobFreq * 2.9, uBobHeight * 0.15, 2.10 * uBobSpeed, 4.1, r);
  return r;
}
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vec3 w = cwBob(wp.xz, uTime * uTimeScale);
  wp.y += w.x;
  vSlope = w.yz;
  vWorldPos = wp.xyz;
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}
`;

const WATER_FRAG = () => `
${uniformDecls('w')}
uniform sampler2D uDepthTex;
uniform vec2 uResolution;
uniform vec2 uCamNearFar;
varying vec3 vWorldPos;
varying vec2 vSlope;
#include <common>
#include <packing>
#include <fog_pars_fragment>
${CAUSTICS_GLSL}
${SHORE_GLSL}
void cwRipple(vec2 p, float t, vec2 k, float amp, float w, float phase, inout vec3 r) {
  float s = k.x * p.x + k.y * p.y + w * t + phase;
  r.y += amp * k.x * cos(s);
  r.z += amp * k.y * cos(s);
}
void main() {
  float t = uTime * uTimeScale;
  vec3 wp = vWorldPos;

  // normal: analytic bob slope + small high-frequency ripple
  vec3 rip = vec3(0.0);
  cwRipple(wp.xz, t, vec2(4.7, 2.1), 0.012, 2.3, 0.7, rip);
  cwRipple(wp.xz, t, vec2(-2.9, 5.3), 0.010, 2.9, 2.2, rip);
  vec3 n = normalize(vec3(-(vSlope.x + rip.y * uDetail), 1.0, -(vSlope.y + rip.z * uDetail)));
  bool under = !gl_FrontFacing;
  if (under) n = -n;
  vec3 V = normalize(cameraPosition - wp);
  vec3 S = normalize(uSunDir);

  // shore distance (analytic / mask) or optional depth-buffer thickness
  float d = cwShoreDist(wp.xz);
  #ifdef USE_DEPTH_TEX
    vec2 suv = gl_FragCoord.xy / uResolution;
    float sceneZ = perspectiveDepthToViewZ(texture2D(uDepthTex, suv).x, uCamNearFar.x, uCamNearFar.y);
    float surfZ = (viewMatrix * vec4(wp, 1.0)).z;
    d = max(surfZ - sceneZ, 0.0);
  #endif

  float depth01 = clamp(uDepthBase + (1.0 - uDepthBase) * smoothstep(0.0, max(uShoreGradient, 0.0001), d), 0.0, 1.0);
  vec3 col = mix(uShallow, uDeep, depth01);
  col *= 0.86 + 0.14 * max(dot(n, S), 0.0);

  // surface caustic shimmer (same web as the floor)
  float cs = cwCaustics(wp.xz, t * uCausticSpeed + 7.3);
  col += uCausticColor * cs * uSurfaceCaustic * (1.0 - 0.5 * depth01);

  // fresnel sky tint
  float fres = pow(1.0 - clamp(dot(n, V), 0.0, 1.0), uFresnelPower);
  vec3 sky = mix(uSkyTop, uSkyHorizon, fres);
  col = mix(col, sky, fres * uFresnelStrength);

  // cheap sun glint
  vec3 R = reflect(-V, n);
  float glint = pow(max(dot(R, S), 0.0), uGlintPower);
  float spark = smoothstep(0.35, 0.8, cwNoise(wp.xz * 9.0 + vec2(t * 1.3, -t * 0.9)));
  glint *= mix(1.0, spark * 1.6, uGlintSparkle);
  col += uSunColor * glint * uGlintStrength;

  // shore foam
  float pulse = 0.5 + 0.5 * sin(t * uFoamPulse + wp.x * 0.6 + wp.z * 0.45);
  float width = max(uFoamWidth * (1.0 + 0.3 * pulse), 0.0001);
  float foamLine = 1.0 - clamp(d / width, 0.0, 1.0);
  float fn = 0.6 * cwNoise(wp.xz * uFoamNoise + vec2(t * 0.15, -t * 0.10))
           + 0.4 * cwNoise(wp.xz * uFoamNoise * 2.3 + vec2(-t * 0.20, t * 0.12));
  float fval = foamLine - (1.0 - fn) * uFoamBreakup;
  float foam = smoothstep(uFoamCutoff, uFoamCutoff + uFoamSoft, fval) * uFoamOpacity;
  if (d < 0.0) foam = 0.0;
  col = mix(col, uFoam, foam);

  // alpha
  float alpha = mix(uShallowAlpha, uDeepAlpha, depth01);
  alpha = max(alpha, fres * uFresnelStrength * 0.8);
  alpha *= smoothstep(0.0, max(uEdgeFade, 0.0001), d);
  alpha = max(alpha, foam);
  alpha = max(alpha, clamp(glint * uGlintStrength, 0.0, 1.0) * step(0.0, d));
  if (under) { col = mix(col, uDeep, 0.6); alpha = 0.55 * smoothstep(0.0, max(uEdgeFade, 0.0001), d); }

  gl_FragColor = vec4(col, clamp(alpha * uOpacity, 0.0, 1.0));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}
`;

const FLOOR_VERT = () => `
${uniformDecls('f')}
varying vec3 vWorldPos;
varying vec3 vNormalW;
varying vec2 vUv;
#include <fog_pars_vertex>
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  vUv = uv;
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}
`;

const FLOOR_FRAG = () => `
${uniformDecls('f')}
uniform sampler2D uMap;
varying vec3 vWorldPos;
varying vec3 vNormalW;
varying vec2 vUv;
#include <common>
#include <fog_pars_fragment>
${CAUSTICS_GLSL}
${SHORE_GLSL}
void main() {
  float t = uTime * uTimeScale;
  vec3 base = uBaseColor;
  #ifdef USE_FLOOR_MAP
    base *= texture2D(uMap, vUv * uMapRepeat).rgb;
  #endif
  vec3 n = normalize(vNormalW);
  if (!gl_FrontFacing) n = -n;
  vec3 S = normalize(uSunDir);
  vec3 col = base * (0.55 + 0.45 * max(dot(n, S), 0.0));

  float depth = uWaterLevel - vWorldPos.y;
  float d = cwShoreDist(vWorldPos.xz);
  float wet = smoothstep(0.0, 0.06, depth) * smoothstep(0.0, max(uEdgeFade, 0.0001), d);
  float d01 = 1.0 - exp(-max(depth, 0.0) * uFloorAbsorb);
  vec3 tint = mix(uShallow, uDeep, d01);
  col = mix(col, mix(col * 0.9, tint, d01 * 0.75), wet * uTintAmount);

  float c = cwCaustics(vWorldPos.xz, t * uCausticSpeed);
  col += uCausticColor * c * uCausticStrength * exp(-max(depth, 0.0) * uCausticFalloff) * wet;

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}
`;

// ------------------------------------------------------------------------------------------
// helpers
// ------------------------------------------------------------------------------------------

function makeValue(THREE, type) {
  switch (type) {
    case 'f': return 0;
    case 'c': return new THREE.Color();
    case 'v2': return new THREE.Vector2();
    case 'v4': return new THREE.Vector4();
    default: return new THREE.Vector3();
  }
}

function applyParam(u, type, v) {
  if (v === undefined || v === null) return false;
  if (type === 'f') { u.value = Number(v); return true; }
  if (type === 'c') {
    if (v.isColor) u.value.copy(v);
    else if (Array.isArray(v)) u.value.setRGB(v[0], v[1], v[2], SRGB);
    else u.value.set(v);
    return true;
  }
  if (Array.isArray(v)) u.value.fromArray(v);
  else u.value.copy(v);
  if (type === 'v3n') u.value.normalize();
  return true;
}

function collectMaterials(target, out = []) {
  if (!target) return out;
  if (Array.isArray(target)) { target.forEach((t) => collectMaterials(t, out)); return out; }
  if (target.isMaterial) {
    if (target.userData && target.userData.waterKind) out.push(target);
    return out;
  }
  if (target.isObject3D) {
    if (target.material) collectMaterials(target.material, out);
    if (typeof target.traverse === 'function') {
      target.traverse((o) => { if (o !== target && o.material) collectMaterials(o.material, out); });
    }
  }
  return out;
}

function whiteTexture(THREE) {
  const tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  tex.needsUpdate = true;
  return tex;
}

function setShape(mat, shape, mode) {
  const u = mat.uniforms;
  if (shape !== undefined) u.uShape.value = { none: 0, box: 1, circle: 2, map: 3 }[shape] ?? 0;
  if (mode !== undefined) u.uShapeIsland.value = mode === 'island' ? 1 : 0;
}

function setShoreMap(mat, shoreMap) {
  if (!shoreMap) return;
  const tex = shoreMap.isTexture ? shoreMap : shoreMap.texture;
  if (tex) mat.uniforms.uShoreMap.value = tex;
  if (!shoreMap.isTexture) {
    if (shoreMap.rect) applyParam(mat.uniforms.uShoreRect, 'v4', shoreMap.rect);
    if (shoreMap.maxDistance !== undefined) mat.uniforms.uShoreMaxDist.value = shoreMap.maxDistance;
  }
}

function setQuality(mat, quality) {
  const low = quality === 'low';
  const has = mat.defines && mat.defines.CW_CHEAP !== undefined;
  if (low && !has) { mat.defines = Object.assign({}, mat.defines, { CW_CHEAP: '' }); mat.needsUpdate = true; }
  if (!low && has) { const dd = Object.assign({}, mat.defines); delete dd.CW_CHEAP; mat.defines = dd; mat.needsUpdate = true; }
}

function buildMaterial(THREE, kind, opts) {
  const o = Object.assign({}, opts || {});
  if (o.palette) {
    const p = typeof o.palette === 'string' ? WATER_PALETTES[o.palette] : o.palette;
    if (p) for (const k of Object.keys(p)) if (PALETTE_TO_PARAM[k] && o[PALETTE_TO_PARAM[k]] === undefined) o[PALETTE_TO_PARAM[k]] = p[k];
  }
  const uniforms = { uTime: { value: 0 }, uShape: { value: 0 }, uShapeIsland: { value: 0 } };
  for (const k of Object.keys(PARAMS)) {
    const [u, t, def, kd] = PARAMS[k];
    if (kd !== 'b' && kd !== kind) continue;
    uniforms[u] = { value: makeValue(THREE, t) };
    applyParam(uniforms[u], t, def);
  }
  const owned = [];
  const blank = whiteTexture(THREE);
  owned.push(blank);
  uniforms.uShoreMap = { value: blank };
  if (kind === 'w') {
    uniforms.uDepthTex = { value: null };
    uniforms.uResolution = { value: new THREE.Vector2(1, 1) };
    uniforms.uCamNearFar = { value: new THREE.Vector2(0.1, 1000) };
  } else {
    uniforms.uMap = { value: blank };
  }
  const useFog = !!o.fog;
  if (useFog && THREE.UniformsLib && THREE.UniformsLib.fog && THREE.UniformsUtils) {
    Object.assign(uniforms, THREE.UniformsUtils.clone(THREE.UniformsLib.fog));
  }
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: kind === 'w' ? WATER_VERT() : FLOOR_VERT(),
    fragmentShader: kind === 'w' ? WATER_FRAG() : FLOOR_FRAG(),
    transparent: kind === 'w',
    depthWrite: kind !== 'w',
    side: kind === 'w' ? THREE.DoubleSide : (o.side !== undefined ? o.side : THREE.FrontSide),
    fog: useFog,
  });
  mat.userData = { waterKind: kind === 'w' ? 'water' : 'floor', ownedTextures: owned };
  mat.name = kind === 'w' ? 'CozyWaterMaterial' : 'CausticsFloorMaterial';
  if (o.side !== undefined) mat.side = o.side;
  if (kind === 'f' && o.map) {
    uniforms.uMap.value = o.map;
    mat.defines = Object.assign({}, mat.defines, { USE_FLOOR_MAP: '' });
  }
  // apply all user options through the same path as setWaterParams
  const shape = o.shape !== undefined ? o.shape : (o.shoreMap ? 'map' : 'none');
  setShape(mat, shape, o.shapeMode);
  setShoreMap(mat, o.shoreMap);
  setQuality(mat, o.quality);
  for (const k of Object.keys(PARAMS)) {
    const [u, t, , kd] = PARAMS[k];
    if (kd !== 'b' && kd !== kind) continue;
    if (o[k] !== undefined) applyParam(uniforms[u], t, o[k]);
  }
  return mat;
}

// ------------------------------------------------------------------------------------------
// public API
// ------------------------------------------------------------------------------------------

/**
 * Transparent water ShaderMaterial (DoubleSide, depthWrite false).
 * Needs a flat plane lying on world XZ (see createWaterMesh). opts: see README parameter table.
 */
export function createWaterMaterial(THREE, opts = {}) {
  return buildMaterial(THREE, 'w', opts);
}

/**
 * Plane + water material. opts.size (number or [x, z]) default 20, opts.segments (number or
 * [x, z]) default 96, opts.position [x, y, z], opts.material to reuse an existing water material,
 * plus every createWaterMaterial option.
 */
export function createWaterMesh(THREE, opts = {}) {
  const size = Array.isArray(opts.size) ? opts.size : [opts.size || 20, opts.size || 20];
  const segs = Array.isArray(opts.segments) ? opts.segments : [opts.segments || 96, opts.segments || 96];
  const geo = new THREE.PlaneGeometry(size[0], size[1], Math.max(1, segs[0] | 0), Math.max(1, segs[1] | 0));
  geo.rotateX(-Math.PI / 2);
  const material = opts.material || createWaterMaterial(THREE, opts);
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = 'CozyWater';
  mesh.renderOrder = 2;
  mesh.frustumCulled = false; // vertices bob above the static bounding box
  if (Array.isArray(opts.position)) mesh.position.fromArray(opts.position);
  mesh.userData.waterKind = 'water';
  return mesh;
}

/**
 * Floor / seabed material lit by the same caustic web as the water. opts: baseColor, map,
 * waterLevel (world Y of the water surface), causticStrength, causticDepthFalloff, floorAbsorption,
 * tintAmount, mapRepeat, plus the shared caustic / palette / shape options (use the SAME values as
 * the water so the web and the pond outline line up).
 */
export function createCausticsFloorMaterial(THREE, opts = {}) {
  return buildMaterial(THREE, 'f', opts);
}

/** Convenience: horizontal plane with the caustics floor material. opts.size, opts.position. */
export function createCausticsFloorMesh(THREE, opts = {}) {
  const size = Array.isArray(opts.size) ? opts.size : [opts.size || 30, opts.size || 30];
  const geo = new THREE.PlaneGeometry(size[0], size[1], 1, 1);
  geo.rotateX(-Math.PI / 2);
  const material = opts.material || createCausticsFloorMaterial(THREE, opts);
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = 'CausticsFloor';
  if (Array.isArray(opts.position)) mesh.position.fromArray(opts.position);
  mesh.userData.waterKind = 'floor';
  return mesh;
}

/**
 * Bake a shore distance mask. distanceAt(x, z) returns the distance in world units from that
 * point to the shore (>= 0 in water, <= 0 on land / outside). opts: size (texels, default 128),
 * rect [minX, minZ, sizeX, sizeZ] (default [-10,-10,20,20]), maxDistance (default 4).
 * Returns { texture, rect, maxDistance } - pass it as opts.shoreMap (shape becomes 'map').
 */
export function createShoreDistanceTexture(THREE, opts = {}) {
  const w = Array.isArray(opts.size) ? opts.size[0] : (opts.size || 128);
  const h = Array.isArray(opts.size) ? opts.size[1] : (opts.size || 128);
  const rect = opts.rect || [-10, -10, 20, 20];
  const maxDistance = opts.maxDistance || 4;
  const fn = opts.distanceAt || (() => maxDistance);
  const data = new Uint8Array(w * h * 4);
  for (let j = 0; j < h; j++) {
    const z = rect[1] + ((j + 0.5) / h) * rect[3];
    for (let i = 0; i < w; i++) {
      const x = rect[0] + ((i + 0.5) / w) * rect[2];
      const v = Math.max(0, Math.min(1, fn(x, z) / maxDistance));
      const p = (j * w + i) * 4;
      data[p] = Math.round(v * 255);
      data[p + 1] = data[p];
      data[p + 2] = data[p];
      data[p + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(data, w, h);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.needsUpdate = true;
  return { texture, rect: rect.slice(), maxDistance };
}

/** Advance the animation. target: water/floor material, a mesh using one, or a group of them. */
export function updateWater(target, timeSeconds) {
  const mats = collectMaterials(target);
  for (let i = 0; i < mats.length; i++) mats[i].uniforms.uTime.value = timeSeconds;
  return mats.length;
}

/**
 * Change the palette. palette: preset name (see WATER_PALETTES) or an object with any of
 * shallow, deep, foam, skyTop, skyHorizon, sun, caustic (hex string / number / THREE.Color /
 * [r,g,b] sRGB floats). Works on water and floor materials. Returns number of materials touched.
 */
export function setWaterPalette(target, palette) {
  const p = typeof palette === 'string' ? WATER_PALETTES[palette] : palette;
  if (!p) return 0;
  const params = {};
  for (const k of Object.keys(p)) if (PALETTE_TO_PARAM[k]) params[PALETTE_TO_PARAM[k]] = p[k];
  return setWaterParams(target, params);
}

/**
 * Change any option after creation (same names as the constructor options, incl. shape,
 * shapeMode, shoreMap and quality). Unknown keys are ignored. Returns materials touched.
 */
export function setWaterParams(target, params = {}) {
  const mats = collectMaterials(target);
  for (const mat of mats) {
    const kind = mat.userData.waterKind === 'water' ? 'w' : 'f';
    for (const k of Object.keys(params)) {
      const def = PARAMS[k];
      if (!def || (def[3] !== 'b' && def[3] !== kind)) continue;
      applyParam(mat.uniforms[def[0]], def[1], params[k]);
    }
    if (params.shape !== undefined || params.shapeMode !== undefined) setShape(mat, params.shape, params.shapeMode);
    if (params.shoreMap) {
      setShoreMap(mat, params.shoreMap);
      if (params.shape === undefined) setShape(mat, 'map');
    }
    if (params.quality !== undefined) setQuality(mat, params.quality);
  }
  return mats.length;
}

/**
 * OPTIONAL depth-buffer shoreline. Render the scene WITHOUT the water into a WebGLRenderTarget that
 * has a depthTexture, then pass that depthTexture here. o: { camera, width, height } (pixel size of
 * the buffer you draw the water into, i.e. drawing buffer size) or { near, far, width, height }.
 * Pass null as the texture to switch back to the analytic / mask shoreline. Perspective cameras only.
 */
export function setWaterDepthTexture(target, depthTexture, o = {}) {
  const mats = collectMaterials(target).filter((m) => m.userData.waterKind === 'water');
  for (const mat of mats) {
    const u = mat.uniforms;
    const on = !!depthTexture;
    u.uDepthTex.value = depthTexture || null;
    const near = o.camera ? o.camera.near : (o.near !== undefined ? o.near : u.uCamNearFar.value.x);
    const far = o.camera ? o.camera.far : (o.far !== undefined ? o.far : u.uCamNearFar.value.y);
    u.uCamNearFar.value.set(near, far);
    if (o.width && o.height) u.uResolution.value.set(o.width, o.height);
    const has = mat.defines && mat.defines.USE_DEPTH_TEX !== undefined;
    if (on && !has) { mat.defines = Object.assign({}, mat.defines, { USE_DEPTH_TEX: '' }); mat.needsUpdate = true; }
    if (!on && has) { const dd = Object.assign({}, mat.defines); delete dd.USE_DEPTH_TEX; mat.defines = dd; mat.needsUpdate = true; }
  }
  return mats.length;
}

/** Dispose a water / floor material (and the 1x1 helper texture it owns). */
export function disposeWaterMaterial(material) {
  if (!material) return;
  const owned = material.userData && material.userData.ownedTextures;
  if (owned) owned.forEach((t) => t.dispose());
  if (material.userData) material.userData.ownedTextures = [];
  if (typeof material.dispose === 'function') material.dispose();
}

/** Dispose a mesh made by createWaterMesh / createCausticsFloorMesh (geometry + material). */
export function disposeWaterMesh(mesh) {
  if (!mesh) return;
  if (mesh.parent) mesh.parent.remove(mesh);
  if (mesh.geometry) mesh.geometry.dispose();
  const m = mesh.material;
  if (Array.isArray(m)) m.forEach(disposeWaterMaterial);
  else disposeWaterMaterial(m);
}

/** Dispose anything: material, mesh, or a group of them (shared shoreMap textures are NOT disposed). */
export function disposeWater(target) {
  if (!target) return;
  if (target.isMaterial) { disposeWaterMaterial(target); return; }
  if (target.isObject3D) {
    const kids = [];
    target.traverse((o) => { if (o.userData && o.userData.waterKind) kids.push(o); });
    kids.forEach(disposeWaterMesh);
  }
}
