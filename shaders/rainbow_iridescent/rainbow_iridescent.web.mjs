// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// rainbow_iridescent.web.mjs
// View-angle thin-film rainbow pearl / soap-bubble iridescence with a soft rim.
// Original MIT code (Wishsmith shader pack). Zero dependencies, no imports,
// nothing touches the DOM at import time. Pass the three.js namespace in.
//
// GLSL ES 3.00 (WebGL2). Same maths and same parameter meanings as the
// companion rainbow_iridescent.gdshader (Godot 4.4+), so a look tuned in one
// engine transfers to the other.
//
//   import * as THREE from './toybox_juice/vendor/three.module.js';
//   import { createIridescentMaterial, updateIridescentMaterial }
//     from './rainbow_iridescent.web.mjs';
//   const mat = createIridescentMaterial(THREE, { filmThickness: 420 });
//   mesh.material = mat;
//   // each frame:  updateIridescentMaterial(mat, dt);

export const IRIDESCENT_VERSION = '1.0.0';

// ---- Parameter table -------------------------------------------------------
// [option key, uniform name, kind, default]
// kinds: 'f' float, 'c' colour, 'b' boolean sent as 0/1 float
export const IRIDESCENT_PARAMS = Object.freeze([
  ['baseColor', 'uBaseColor', 'c', '#eee8f5'],
  ['roughness', 'uRoughness', 'f', 0.14],
  ['metallic', 'uMetallic', 'f', 0.15],
  ['specular', 'uSpecular', 'f', 0.7],
  ['filmThickness', 'uFilmThickness', 'f', 420.0],
  ['filmThicknessVariation', 'uFilmThicknessVariation', 'f', 260.0],
  ['filmIor', 'uFilmIor', 'f', 1.33],
  ['iridescence', 'uIridescence', 'f', 0.9],
  ['filmSaturation', 'uFilmSaturation', 'f', 1.15],
  ['hueShift', 'uHueShift', 'f', 0.0],
  ['gravityDrain', 'uGravityDrain', 'f', 0.0],
  ['noiseScale', 'uNoiseScale', 'f', 2.2],
  ['noiseStrength', 'uNoiseStrength', 'f', 0.85],
  ['swirl', 'uSwirl', 'f', 0.7],
  ['swirlSpeed', 'uSwirlSpeed', 'f', 0.18],
  ['rimPower', 'uRimPower', 'f', 3.0],
  ['rimIntensity', 'uRimIntensity', 'f', 0.75],
  ['rimColor', 'uRimColor', 'c', '#d1ebff'],
  ['filmGlow', 'uFilmGlow', 'f', 0.35],
  ['bubbleMode', 'uBubbleMode', 'b', false],
  ['bubbleAlphaCenter', 'uBubbleAlphaCenter', 'f', 0.1],
  ['bubbleAlphaEdge', 'uBubbleAlphaEdge', 'f', 0.8],
  ['opacity', 'uOpacity', 'f', 1.0],
  ['lightColor', 'uLightColor', 'c', '#fff4e0'],
  ['ambientColor', 'uAmbientColor', 'c', '#3a3f55'],
]);

export const IRIDESCENT_DEFAULTS = Object.freeze(
  IRIDESCENT_PARAMS.reduce((acc, p) => {
    acc[p[0]] = p[3];
    return acc;
  }, { lightDirection: [0.4, 0.8, 0.5], baseAlpha: 1.0 })
);

// ---- GLSL ES 3.00 sources ---------------------------------------------------
// three.js adds the version line, precision, position/normal attributes and the
// matrix uniforms for ShaderMaterial, so none of those are declared here.
export const IRIDESCENT_VERTEX = /* glsl */ `
out vec3 vObjPos;
out vec3 vViewNormal;
out vec3 vViewPos;

void main() {
  vObjPos = position;
  vViewNormal = normalMatrix * normal;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vViewPos = mv.xyz;
  gl_Position = projectionMatrix * mv;
}
`;

export const IRIDESCENT_FRAGMENT = /* glsl */ `
in vec3 vObjPos;
in vec3 vViewNormal;
in vec3 vViewPos;

uniform float uTime;
uniform vec3 uBaseColor;
uniform float uBaseAlpha;
uniform float uRoughness;
uniform float uMetallic;
uniform float uSpecular;
uniform float uFilmThickness;
uniform float uFilmThicknessVariation;
uniform float uFilmIor;
uniform float uIridescence;
uniform float uFilmSaturation;
uniform float uHueShift;
uniform float uGravityDrain;
uniform float uNoiseScale;
uniform float uNoiseStrength;
uniform float uSwirl;
uniform float uSwirlSpeed;
uniform float uRimPower;
uniform float uRimIntensity;
uniform vec3 uRimColor;
uniform float uFilmGlow;
uniform float uBubbleMode;
uniform float uBubbleAlphaCenter;
uniform float uBubbleAlphaEdge;
uniform float uOpacity;
uniform vec3 uLightDir;
uniform vec3 uLightColor;
uniform vec3 uAmbientColor;

float hash31(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}

float valueNoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float n000 = hash31(i);
  float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
  float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
  float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
  float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
  float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
  float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
  float n111 = hash31(i + vec3(1.0, 1.0, 1.0));
  return mix(mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
             mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y), f.z);
}

float filmNoise(vec3 p, float t) {
  vec3 w = vec3(
    valueNoise(p + vec3(0.0, t, 0.0)),
    valueNoise(p.zxy + vec3(5.2, 0.0, t)),
    valueNoise(p.yzx + vec3(t, 9.1, 0.0)));
  p += (w - 0.5) * 2.0 * uSwirl;
  float n = valueNoise(p) * 0.65 + valueNoise(p * 2.07 + vec3(3.3, 1.7, t * 0.5)) * 0.35;
  return clamp(n, 0.0, 1.0);
}

vec3 thinFilm(float ndv, float d) {
  float n = max(uFilmIor, 1.0);
  float sinI2 = 1.0 - ndv * ndv;
  float cosT = sqrt(max(1.0 - sinI2 / (n * n), 0.0));
  float opd = 2.0 * n * d * cosT;
  const vec3 LAMBDA = vec3(650.0, 532.0, 450.0);
  vec3 phase = vec3(opd) / LAMBDA + vec3(uHueShift);
  vec3 c = 0.5 - 0.5 * cos(6.28318530718 * phase);
  float lum = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(vec3(lum), c, uFilmSaturation);
  return clamp(c, 0.0, 1.0);
}

void main() {
  vec3 n = normalize(vViewNormal);
  if (!gl_FrontFacing) n = -n;
  vec3 v = normalize(-vViewPos);
  float ndv = clamp(dot(n, v), 0.0, 1.0);
  float fres = pow(1.0 - ndv, uRimPower);

  float t = uTime * uSwirlSpeed;
  float noise = filmNoise(vObjPos * uNoiseScale, t);
  float d = uFilmThickness
          + uFilmThicknessVariation * (noise * 2.0 - 1.0) * uNoiseStrength
          + uGravityDrain * vObjPos.y;
  d = max(d, 0.0);

  vec3 film = thinFilm(ndv, d);
  float filmMix = uIridescence * (0.4 + 0.6 * smoothstep(0.0, 0.85, 1.0 - ndv));
  vec3 albedo = mix(uBaseColor, film, filmMix);

  float rim = fres * uRimIntensity * smoothstep(0.05, 0.5, 1.0 - ndv);
  vec3 emission = film * uFilmGlow * (0.35 + 0.65 * fres) * uIridescence + uRimColor * rim;

  // Simple key light (world-space direction, moved to view space here).
  vec3 l = normalize(mat3(viewMatrix) * uLightDir);
  float ndl = dot(n, l);
  float wrap = ndl * 0.5 + 0.5;
  wrap *= wrap;
  vec3 h = normalize(l + v);
  float shin = mix(6.0, 220.0, pow(1.0 - clamp(uRoughness, 0.0, 1.0), 2.0));
  float spec = pow(max(dot(n, h), 0.0), shin) * (shin + 8.0) * 0.04 * step(0.0, ndl);
  vec3 specCol = mix(vec3(1.0), film, uMetallic);

  vec3 diffuse = albedo * (uAmbientColor + uLightColor * wrap) * (1.0 - uMetallic * 0.6);
  vec3 col = diffuse + emission + specCol * uLightColor * spec * uSpecular;

  float a = uOpacity;
  if (uBubbleMode > 0.5) {
    float filmLum = dot(film, vec3(0.299, 0.587, 0.114));
    a = clamp(mix(uBubbleAlphaCenter, uBubbleAlphaEdge, clamp(fres * 1.4, 0.0, 1.0))
              + filmLum * 0.12 * uIridescence, 0.0, 1.0) * uOpacity;
  }
  gl_FragColor = vec4(col, a * uBaseAlpha);

  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

// ---- Helpers -----------------------------------------------------------------
function isObj(v) {
  return v !== null && typeof v === 'object';
}

function setColor(THREE, target, value) {
  if (Array.isArray(value)) {
    // [r, g, b] in linear working space, 0..1
    if (typeof target.setRGB === 'function') target.setRGB(value[0], value[1], value[2]);
    else target.set(value[0], value[1], value[2]);
  } else if (isObj(value) && (value.isColor || 'r' in value)) {
    if (typeof target.copy === 'function') target.copy(value);
    else target.set(value);
  } else {
    target.set(value); // hex number or CSS-style string
  }
  return target;
}

function setLightDirection(target, value) {
  let x = 0.4, y = 0.8, z = 0.5;
  if (Array.isArray(value)) {
    x = +value[0]; y = +value[1]; z = +value[2];
  } else if (isObj(value)) {
    x = +value.x; y = +value.y; z = +value.z;
  }
  const len = Math.sqrt(x * x + y * y + z * z) || 1;
  target.set(x / len, y / len, z / len);
  return target;
}

function applyParams(THREE, material, patch) {
  const u = material.uniforms;
  for (const [key, uname, kind] of IRIDESCENT_PARAMS) {
    if (!(key in patch) || patch[key] === undefined) continue;
    const v = patch[key];
    if (kind === 'c') setColor(THREE, u[uname].value, v);
    else if (kind === 'b') u[uname].value = v ? 1 : 0;
    else u[uname].value = +v;
  }
  if ('lightDirection' in patch && patch.lightDirection !== undefined) {
    setLightDirection(u.uLightDir.value, patch.lightDirection);
  }
  if ('baseAlpha' in patch && patch.baseAlpha !== undefined) {
    u.uBaseAlpha.value = +patch.baseAlpha;
  }
  if ('time' in patch && patch.time !== undefined) {
    u.uTime.value = +patch.time;
  }
  return material;
}

function syncBlendState(THREE, material, opts) {
  const bubble = material.uniforms.uBubbleMode.value > 0.5;
  const translucent = bubble
    || material.uniforms.uOpacity.value < 1
    || material.uniforms.uBaseAlpha.value < 1;
  material.transparent = translucent;
  material.depthWrite = opts && 'depthWrite' in opts ? !!opts.depthWrite : !translucent;
  if (opts && 'side' in opts && opts.side !== undefined) material.side = opts.side;
  else if (bubble && THREE.DoubleSide !== undefined) material.side = THREE.DoubleSide;
  else if (THREE.FrontSide !== undefined) material.side = THREE.FrontSide;
}

// ---- Public API ----------------------------------------------------------------

/**
 * Build the iridescent THREE.ShaderMaterial.
 *
 * opts keys (all optional, see IRIDESCENT_DEFAULTS; units match the Godot shader):
 *   baseColor, roughness, metallic, specular,
 *   filmThickness (nm), filmThicknessVariation (nm), filmIor, iridescence,
 *   filmSaturation, hueShift, gravityDrain (nm per object-space Y unit),
 *   noiseScale, noiseStrength, swirl, swirlSpeed,
 *   rimPower, rimIntensity, rimColor, filmGlow,
 *   bubbleMode (bool), bubbleAlphaCenter, bubbleAlphaEdge, opacity,
 *   lightDirection ([x,y,z] world space), lightColor, ambientColor,
 *   side, depthWrite, time.
 * Colours accept a hex number, a CSS-style string, a THREE.Color, or a linear
 * [r, g, b] array.
 */
export function createIridescentMaterial(THREE, opts = {}) {
  if (!THREE || typeof THREE.ShaderMaterial !== 'function') {
    throw new Error('createIridescentMaterial: pass the three.js namespace as the first argument');
  }
  const o = opts || {};
  const uniforms = { uTime: { value: 0 }, uBaseAlpha: { value: 1 } };
  for (const [, uname, kind] of IRIDESCENT_PARAMS) {
    uniforms[uname] = { value: kind === 'c' ? new THREE.Color() : 0 };
  }
  uniforms.uLightDir = { value: new THREE.Vector3(0.4, 0.8, 0.5) };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: IRIDESCENT_VERTEX,
    fragmentShader: IRIDESCENT_FRAGMENT,
  });
  material.name = 'WishsmithIridescent';

  // defaults first, then caller overrides
  applyParams(THREE, material, IRIDESCENT_DEFAULTS);
  applyParams(THREE, material, o);
  syncBlendState(THREE, material, o);
  material.userData.iridescent = { version: IRIDESCENT_VERSION, opts: o };
  return material;
}

/**
 * Change parameters after creation (same option keys as the factory).
 * Re-evaluates transparency / side when bubbleMode or opacity changes.
 */
export function setIridescentParams(THREE, material, patch = {}) {
  applyParams(THREE, material, patch);
  const kept = material.userData && material.userData.iridescent
    ? material.userData.iridescent.opts : {};
  syncBlendState(THREE, material, Object.assign({}, kept, patch));
  return material;
}

/**
 * Advance the swirl animation. Accepts one material or an array of them.
 * dt is seconds since the previous frame.
 */
export function updateIridescentMaterial(material, dt) {
  const step = Number.isFinite(dt) ? dt : 0;
  if (Array.isArray(material)) {
    for (const m of material) updateIridescentMaterial(m, step);
    return material;
  }
  if (material && material.uniforms && material.uniforms.uTime) {
    material.uniforms.uTime.value += step;
  }
  return material;
}

/**
 * Thickness-to-colour reference on the CPU (same maths as the shader's
 * thinFilm()). Handy for UI swatches and tests. Returns [r, g, b] in 0..1.
 */
export function sampleThinFilm(thicknessNm, cosView = 1, ior = 1.33, hueShift = 0, saturation = 1) {
  const n = Math.max(ior, 1);
  const sinI2 = 1 - cosView * cosView;
  const cosT = Math.sqrt(Math.max(1 - sinI2 / (n * n), 0));
  const opd = 2 * n * Math.max(thicknessNm, 0) * cosT;
  const lam = [650, 532, 450];
  const c = lam.map((l) => 0.5 - 0.5 * Math.cos(2 * Math.PI * (opd / l + hueShift)));
  const lum = c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114;
  return c.map((x) => Math.min(1, Math.max(0, lum + (x - lum) * saturation)));
}
