// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// paper_craft_fold.web.mjs
// Crisp origami / cardboard faceted look for Three.js (WebGL2, GLSL ES 3.00).
// MIT-licensed original work (Wishsmith studio pack, wave 11).
//
// Zero dependencies, no imports, no DOM access at import time.
// Pass the three.module.js namespace in as the first argument:
//
//   import * as THREE from './toybox_juice/vendor/three.module.js';
//   import { createPaperCraftMaterial, updatePaperCraftMaterial } from './paper_craft_fold.web.mjs';
//   const mat = createPaperCraftMaterial(THREE, { paperColor: '#eadcbc' });
//   mesh.material = mat;
//   // in the frame loop:
//   updatePaperCraftMaterial(mat, dt);
//
// Uniform meanings match paper_craft_fold.gdshader (snake_case there,
// uCamelCase here). Lighting is self-contained: one directional light
// (uLightDir, world space, pointing toward the light) plus an ambient term,
// so the material does not depend on scene lights.

export const PAPER_CRAFT_DEFAULTS = Object.freeze({
  paperColor: '#eddfbd',
  paperColorB: '#d1b284',
  creaseColor: '#4d331f',
  creaseWidth: 1.6,
  creaseStrength: 0.85,
  foldCross: 0.6,
  edgeDarken: 0.3,
  facetTint: 0.35,
  facetContrast: 1.15,
  toonSoftness: 0.22,
  paperLift: 0.06,
  foldBandScale: 2.5,
  foldBandStrength: 0.45,
  foldBandDir: [0.4, 1.0, 0.2],
  foldBandOffset: 0.0,
  bandDrift: 0.0,
  grainScale: 90.0,
  grainStrength: 0.22,
  fiberStrength: 0.35,
  lightDir: [0.5, 0.85, 0.6],
  lightColor: '#fff3e0',
  ambientColor: '#6d6a74',
  toneMapped: true,
});

export const PAPER_CRAFT_VERTEX = `
out vec3 vViewPos;
out vec3 vObjPos;
out vec3 vViewNormal;
void main() {
  vObjPos = position;
  vViewNormal = normalMatrix * normal;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vViewPos = mv.xyz;
  gl_Position = projectionMatrix * mv;
}
`;

export const PAPER_CRAFT_FRAGMENT = `
in vec3 vViewPos;
in vec3 vObjPos;
in vec3 vViewNormal;

uniform vec3 uPaperColor;
uniform vec3 uPaperColorB;
uniform vec3 uCreaseColor;
uniform float uCreaseWidth;
uniform float uCreaseStrength;
uniform float uFoldCross;
uniform float uEdgeDarken;
uniform float uFacetTint;
uniform float uFacetContrast;
uniform float uToonSoftness;
uniform float uPaperLift;
uniform float uFoldBandScale;
uniform float uFoldBandStrength;
uniform vec3 uFoldBandDir;
uniform float uFoldBandOffset;
uniform float uGrainScale;
uniform float uGrainStrength;
uniform float uFiberStrength;
uniform vec3 uLightDir;
uniform vec3 uLightColor;
uniform vec3 uAmbientColor;

float pcfHash13(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}

float pcfVnoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float n000 = pcfHash13(i);
  float n100 = pcfHash13(i + vec3(1.0, 0.0, 0.0));
  float n010 = pcfHash13(i + vec3(0.0, 1.0, 0.0));
  float n110 = pcfHash13(i + vec3(1.0, 1.0, 0.0));
  float n001 = pcfHash13(i + vec3(0.0, 0.0, 1.0));
  float n101 = pcfHash13(i + vec3(1.0, 0.0, 1.0));
  float n011 = pcfHash13(i + vec3(0.0, 1.0, 1.0));
  float n111 = pcfHash13(i + vec3(1.0, 1.0, 1.0));
  return mix(
    mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
    mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y),
    f.z);
}

// Anti-aliased crease at every integer value of phase; pxWidth in screen pixels.
float pcfFoldLine(float phase, float pxWidth) {
  float fw = max(fwidth(phase), 0.00001);
  float distPx = abs(fract(phase + 0.5) - 0.5) / fw;
  float line = 1.0 - smoothstep(pxWidth * 0.5, pxWidth * 0.5 + 1.0, distPx);
  return line * (1.0 - smoothstep(0.2, 0.5, fw));
}

void main() {
  // flat facet normal (view space) from screen-space derivatives
  vec3 dpx = dFdx(vViewPos);
  vec3 dpy = dFdy(vViewPos);
  vec3 faceN = normalize(cross(dpx, dpy));
  faceN = faceforward(faceN, vViewPos, faceN);

  // view-independent facet id from the object-space normal
  vec3 odx = dFdx(vObjPos);
  vec3 ody = dFdy(vObjPos);
  vec3 objN = abs(normalize(cross(odx, ody)));
  float facetId = pcfHash13(floor(objN * 7.0 + 0.5) + vec3(3.7, 1.3, 9.1));

  // fold geometry: two crossing pleat directions in object space
  vec3 bdir = normalize(uFoldBandDir + vec3(0.0001));
  vec3 upRef = abs(bdir.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
  vec3 bdir2 = normalize(cross(bdir, upRef) * 1.2 + bdir * 0.8);
  float bphase = dot(vObjPos, bdir) * uFoldBandScale + uFoldBandOffset;
  float bphase2 = dot(vObjPos, bdir2) * uFoldBandScale;
  float hasFolds = step(0.0001, uFoldBandScale);

  // crease lines (pixel-width controlled) + facet corner darkening
  float line1 = pcfFoldLine(bphase, uCreaseWidth);
  float line2 = pcfFoldLine(bphase2, uCreaseWidth) * uFoldCross;
  float crease = max(line1, line2) * hasFolds * uCreaseStrength;
  float nLen = length(vViewNormal);
  float dev = nLen > 0.001 ? 1.0 - abs(dot(faceN, vViewNormal / nLen)) : 0.0;
  float corner = smoothstep(0.01, 0.12, dev) * uEdgeDarken;

  // two-tone fold bands
  float tri = abs(fract(bphase) - 0.5) * 2.0;
  float band = smoothstep(0.30, 0.70, tri);
  float tone = clamp(band * uFoldBandStrength + (facetId - 0.5) * uFacetTint, 0.0, 1.0);
  vec3 base = mix(uPaperColor, uPaperColorB, tone);

  // paper tooth + stretched fibres
  vec3 gp = vObjPos * uGrainScale;
  float tooth = pcfVnoise(gp) * 0.65 + pcfVnoise(gp * 2.3 + 11.0) * 0.35;
  float ang = facetId * 6.2831853;
  float ca = cos(ang);
  float sa = sin(ang);
  vec3 fp = vec3(gp.x * ca - gp.z * sa, gp.y, gp.x * sa + gp.z * ca);
  float fiber = pcfVnoise(vec3(fp.x * 0.08, fp.y * 0.08, fp.z * 1.6));
  fiber = smoothstep(0.45, 0.85, fiber);
  float grain = (tooth - 0.5) * uGrainStrength + (fiber - 0.35) * uFiberStrength * 0.5;
  base *= 1.0 + grain;

  base *= 1.0 - corner;
  base = mix(base, uCreaseColor, crease);
  base = clamp(base, vec3(0.0), vec3(1.0));

  // soft toon-ish ramp
  vec3 L = normalize((viewMatrix * vec4(normalize(uLightDir), 0.0)).xyz);
  float ndl = clamp(dot(faceN, L), 0.0, 1.0);
  float soft = smoothstep(0.5 - uToonSoftness, 0.5 + uToonSoftness, ndl);
  float ramp = mix(ndl, soft, 0.6);
  float shade = clamp(0.5 + (ramp - 0.5) * uFacetContrast, 0.0, 1.5);

  vec3 lit = base * (uAmbientColor + uLightColor * shade) + base * uPaperLift;
  gl_FragColor = vec4(lit, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

function toColor(THREE, target, value) {
  if (value && value.isColor) {
    target.copy(value);
  } else if (Array.isArray(value)) {
    if (typeof target.setRGB === 'function') target.setRGB(value[0], value[1], value[2]);
    else { target.r = value[0]; target.g = value[1]; target.b = value[2]; }
  } else {
    target.set(value);
  }
  return target;
}

function toVec3(THREE, target, value) {
  if (Array.isArray(value)) target.set(value[0], value[1], value[2]);
  else if (value && typeof value.x === 'number') target.set(value.x, value.y, value.z);
  return target;
}

const NUMERIC_UNIFORMS = {
  creaseWidth: 'uCreaseWidth',
  creaseStrength: 'uCreaseStrength',
  foldCross: 'uFoldCross',
  edgeDarken: 'uEdgeDarken',
  facetTint: 'uFacetTint',
  facetContrast: 'uFacetContrast',
  toonSoftness: 'uToonSoftness',
  paperLift: 'uPaperLift',
  foldBandScale: 'uFoldBandScale',
  foldBandStrength: 'uFoldBandStrength',
  foldBandOffset: 'uFoldBandOffset',
  grainScale: 'uGrainScale',
  grainStrength: 'uGrainStrength',
  fiberStrength: 'uFiberStrength',
};
const COLOR_UNIFORMS = {
  paperColor: 'uPaperColor',
  paperColorB: 'uPaperColorB',
  creaseColor: 'uCreaseColor',
  lightColor: 'uLightColor',
  ambientColor: 'uAmbientColor',
};
const VEC3_UNIFORMS = {
  foldBandDir: 'uFoldBandDir',
  lightDir: 'uLightDir',
};

/**
 * Apply option values to an existing paper-craft material. Unknown keys are
 * ignored; only keys present in `opts` are touched.
 */
export function setPaperCraftOptions(THREE, material, opts) {
  const u = material.uniforms;
  const o = opts || {};
  for (const k of Object.keys(NUMERIC_UNIFORMS)) {
    if (o[k] !== undefined) u[NUMERIC_UNIFORMS[k]].value = Number(o[k]);
  }
  for (const k of Object.keys(COLOR_UNIFORMS)) {
    if (o[k] !== undefined) toColor(THREE, u[COLOR_UNIFORMS[k]].value, o[k]);
  }
  for (const k of Object.keys(VEC3_UNIFORMS)) {
    if (o[k] !== undefined) toVec3(THREE, u[VEC3_UNIFORMS[k]].value, o[k]);
  }
  if (o.bandDrift !== undefined && material.userData) material.userData.bandDrift = Number(o.bandDrift);
  return material;
}

/**
 * Create the faceted paper / cardboard ShaderMaterial.
 * @param {object} THREE  the three.module.js namespace
 * @param {object} [opts] see PAPER_CRAFT_DEFAULTS
 */
export function createPaperCraftMaterial(THREE, opts) {
  if (!THREE || typeof THREE.ShaderMaterial !== 'function') {
    throw new Error('createPaperCraftMaterial: pass the THREE namespace as the first argument');
  }
  const o = Object.assign({}, PAPER_CRAFT_DEFAULTS, opts || {});
  const uniforms = {
    uPaperColor: { value: new THREE.Color() },
    uPaperColorB: { value: new THREE.Color() },
    uCreaseColor: { value: new THREE.Color() },
    uCreaseWidth: { value: 1.6 },
    uCreaseStrength: { value: 0.85 },
    uFoldCross: { value: 0.6 },
    uEdgeDarken: { value: 0.3 },
    uFacetTint: { value: 0.35 },
    uFacetContrast: { value: 1.15 },
    uToonSoftness: { value: 0.22 },
    uPaperLift: { value: 0.06 },
    uFoldBandScale: { value: 2.5 },
    uFoldBandStrength: { value: 0.45 },
    uFoldBandDir: { value: new THREE.Vector3(0.4, 1.0, 0.2) },
    uFoldBandOffset: { value: 0.0 },
    uGrainScale: { value: 90.0 },
    uGrainStrength: { value: 0.22 },
    uFiberStrength: { value: 0.35 },
    uLightDir: { value: new THREE.Vector3(0.5, 0.85, 0.6) },
    uLightColor: { value: new THREE.Color() },
    uAmbientColor: { value: new THREE.Color() },
    uTime: { value: 0.0 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: PAPER_CRAFT_VERTEX,
    fragmentShader: PAPER_CRAFT_FRAGMENT,
    side: o.side !== undefined ? o.side : THREE.FrontSide,
    toneMapped: o.toneMapped !== false,
  });
  // Direct assignment keeps these stable even for minimal THREE builds.
  if (!material.uniforms) material.uniforms = uniforms;
  if (!material.userData) material.userData = {};
  material.userData.paperCraft = true;
  material.userData.bandDrift = 0;
  material.userData.baseFoldBandOffset = 0;
  setPaperCraftOptions(THREE, material, o);
  material.userData.baseFoldBandOffset = material.uniforms.uFoldBandOffset.value;
  material.name = 'PaperCraftFold';
  // convenience: material.userData.update(dt)
  material.userData.update = function (dt) { return updatePaperCraftMaterial(material, dt); };
  return material;
}

/**
 * Advance the material clock. Only visible if bandDrift != 0: the fold bands
 * slowly slide across the object (handy for a "paper marquee" effect).
 */
export function updatePaperCraftMaterial(material, dt) {
  if (!material || !material.uniforms) return material;
  const step = typeof dt === 'number' && isFinite(dt) ? dt : 0;
  const u = material.uniforms;
  u.uTime.value += step;
  const ud = material.userData || {};
  const drift = ud.bandDrift || 0;
  if (drift !== 0) {
    u.uFoldBandOffset.value = (ud.baseFoldBandOffset || 0) + u.uTime.value * drift;
  }
  return material;
}

export { updatePaperCraftMaterial as update };

export default createPaperCraftMaterial;
