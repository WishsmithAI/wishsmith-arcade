// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// crt_arcade_bezel.web.mjs - retro toybox arcade screen (MIT, original).
// Zero-dependency ES module. Pass the THREE namespace in; nothing is imported
// and nothing touches the DOM at import time.
//
// Barrel curvature, phosphor RGB subpixel grille, vignette, gentle scanline
// pulse, rounded bezel mask with soft glow. GLSL ES 3.00 (WebGL2). Same
// uniform meanings as crt_arcade_bezel.gdshader.

export const CRT_BEZEL_DEFAULTS = Object.freeze({
  map: null,
  aspect: 1280 / 720,
  curvature: 0.12,
  grilleStrength: 0.35,
  grilleCells: 320,
  scanlineDensity: 240,
  scanlineStrength: 0.25,
  scanlinePulse: 0.30,
  scanlinePulseSpeed: 1.4,
  scanlineScroll: 0.35,
  vignette: 0.55,
  bezelRadius: 0.16,
  bezelInset: 0.04,
  bezelSoftness: 0.012,
  bezelGlow: 0.6,
  bezelGlowFalloff: 9.0,
  bezelColor: 0x120f17,
  bezelOpacity: 1.0,
  tint: 0xfff5e6,
  brightness: 1.15,
  srgbOutput: true,
});

export const CRT_BEZEL_VERTEX = `
out vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const CRT_BEZEL_FRAGMENT = `
precision highp float;
in vec2 vUv;
layout(location = 0) out highp vec4 outColor;

uniform sampler2D map;
uniform float uTime;
uniform float uAspect;
uniform float uCurvature;
uniform float uGrilleStrength;
uniform float uGrilleCells;
uniform float uScanDensity;
uniform float uScanStrength;
uniform float uScanPulse;
uniform float uScanPulseSpeed;
uniform float uScanScroll;
uniform float uVignette;
uniform float uBezelRadius;
uniform float uBezelInset;
uniform float uBezelSoft;
uniform float uBezelGlow;
uniform float uBezelGlowFalloff;
uniform vec3 uBezelColor;
uniform float uBezelOpacity;
uniform vec3 uTint;
uniform float uBrightness;
uniform float uSrgbOut;

const float TAU = 6.28318530718;

float triPeak(float phase, float center) {
  float d = abs(phase - center);
  d = min(d, 1.0 - d);
  return clamp(1.0 - d * 3.0, 0.0, 1.0);
}

float roundedBoxSdf(vec2 p, vec2 halfSize, float r) {
  vec2 q = abs(p) - halfSize + vec2(r);
  return length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - r;
}

vec3 linearToSrgb(vec3 c) {
  c = max(c, vec3(0.0));
  vec3 lo = c * 12.92;
  vec3 hi = 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055;
  return mix(lo, hi, step(vec3(0.0031308), c));
}

void main() {
  vec2 c = vUv * 2.0 - 1.0;
  vec2 warped = c * (1.0 + uCurvature * (c.yx * c.yx));
  vec2 uv2 = warped * 0.5 + 0.5;

  vec2 p = warped * vec2(uAspect, 1.0);
  vec2 halfSize = vec2(uAspect, 1.0) - vec2(uBezelInset * 2.0);
  float r = min(uBezelRadius * 2.0, min(halfSize.x, halfSize.y));
  float d = roundedBoxSdf(p, halfSize, r);
  float screenMask = 1.0 - smoothstep(-uBezelSoft, uBezelSoft, d);

  vec2 suv = clamp(uv2, vec2(0.0), vec2(1.0));
  vec3 src = texture(map, suv).rgb;

  float phase = fract(suv.x * uGrilleCells);
  vec3 peaks = vec3(triPeak(phase, 1.0 / 6.0), triPeak(phase, 0.5), triPeak(phase, 5.0 / 6.0));
  vec3 grille = mix(vec3(1.0), peaks * 3.0, uGrilleStrength) / (1.0 + 2.0 * uGrilleStrength);
  vec3 col = src * grille;

  float line = 0.5 + 0.5 * sin((suv.y * uScanDensity + uTime * uScanScroll) * TAU);
  float pulse = 1.0 + uScanPulse * sin(uTime * uScanPulseSpeed * TAU * 0.5);
  col *= 1.0 - clamp(uScanStrength * pulse, 0.0, 1.0) * (1.0 - line);

  float vig = 1.0 - uVignette * dot(c, c) * 0.5;
  col *= clamp(vig, 0.0, 1.0);

  col *= uTint * uBrightness;

  float inner = exp(-max(-d, 0.0) * uBezelGlowFalloff * 2.0) * screenMask;
  col += uTint * inner * uBezelGlow * 0.12;
  float halo = exp(-max(d, 0.0) * uBezelGlowFalloff) * (1.0 - screenMask);
  vec3 bezel = uBezelColor + uTint * halo * uBezelGlow * 0.35;

  vec3 outc = mix(bezel, col, screenMask);
  float a = mix(uBezelOpacity, 1.0, screenMask);
  if (uSrgbOut > 0.5) outc = linearToSrgb(outc);
  outColor = vec4(outc, a);
}
`;

function pick(opts, key) {
  return opts && opts[key] !== undefined ? opts[key] : CRT_BEZEL_DEFAULTS[key];
}

function makeColor(THREE, value) {
  const c = new THREE.Color();
  if (value && typeof value === 'object' && 'r' in value) {
    c.copy ? c.copy(value) : (c.r = value.r, c.g = value.g, c.b = value.b);
  } else {
    c.set(value);
  }
  return c;
}

/**
 * Build the CRT bezel material.
 * @param {object} THREE three namespace (vendored three.module.js)
 * @param {object} [opts] see CRT_BEZEL_DEFAULTS; `map` is the source texture
 *   (e.g. a WebGLRenderTarget's .texture). Colors accept hex or THREE.Color.
 * @returns {THREE.ShaderMaterial} with material.userData.update(dt) attached
 */
export function createCrtBezelMaterial(THREE, opts = {}) {
  const uniforms = {
    map: { value: opts.map !== undefined ? opts.map : CRT_BEZEL_DEFAULTS.map },
    uTime: { value: 0 },
    uAspect: { value: pick(opts, 'aspect') },
    uCurvature: { value: pick(opts, 'curvature') },
    uGrilleStrength: { value: pick(opts, 'grilleStrength') },
    uGrilleCells: { value: pick(opts, 'grilleCells') },
    uScanDensity: { value: pick(opts, 'scanlineDensity') },
    uScanStrength: { value: pick(opts, 'scanlineStrength') },
    uScanPulse: { value: pick(opts, 'scanlinePulse') },
    uScanPulseSpeed: { value: pick(opts, 'scanlinePulseSpeed') },
    uScanScroll: { value: pick(opts, 'scanlineScroll') },
    uVignette: { value: pick(opts, 'vignette') },
    uBezelRadius: { value: pick(opts, 'bezelRadius') },
    uBezelInset: { value: pick(opts, 'bezelInset') },
    uBezelSoft: { value: pick(opts, 'bezelSoftness') },
    uBezelGlow: { value: pick(opts, 'bezelGlow') },
    uBezelGlowFalloff: { value: pick(opts, 'bezelGlowFalloff') },
    uBezelColor: { value: makeColor(THREE, pick(opts, 'bezelColor')) },
    uBezelOpacity: { value: pick(opts, 'bezelOpacity') },
    uTint: { value: makeColor(THREE, pick(opts, 'tint')) },
    uBrightness: { value: pick(opts, 'brightness') },
    uSrgbOut: { value: pick(opts, 'srgbOutput') ? 1 : 0 },
  };

  const material = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3 !== undefined ? THREE.GLSL3 : '300 es',
    uniforms,
    vertexShader: CRT_BEZEL_VERTEX,
    fragmentShader: CRT_BEZEL_FRAGMENT,
    depthTest: false,
    depthWrite: false,
    transparent: pick(opts, 'bezelOpacity') < 1,
    toneMapped: false,
  });
  material.userData = material.userData || {};
  material.userData.update = (dt) => update(material, dt);
  return material;
}

/** Advance the scanline clock. Call once per frame with delta seconds. */
export function update(material, dt) {
  if (!material || !material.uniforms || !material.uniforms.uTime) return;
  const step = Number.isFinite(dt) ? dt : 0;
  // Wrap so long sessions keep float precision for the sin() terms.
  material.uniforms.uTime.value = (material.uniforms.uTime.value + step) % 3600;
}
export { update as updateCrtBezel };

/** Swap the source texture (e.g. after resizing a render target). */
export function setCrtMap(material, texture) {
  if (material && material.uniforms && material.uniforms.map) material.uniforms.map.value = texture;
}

/**
 * Fullscreen post helper: a 2x2 plane + orthographic camera that renders the
 * material over the whole canvas. Returns { scene, camera, mesh, render }.
 * render(renderer) draws the quad to the current render target (the canvas).
 */
export function createCrtPostQuad(THREE, material) {
  const geometry = new THREE.PlaneGeometry(2, 2);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(mesh);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  return {
    scene,
    camera,
    mesh,
    render(renderer) {
      renderer.render(scene, camera);
    },
    dispose() {
      geometry.dispose();
      if (material && material.dispose) material.dispose();
    },
  };
}
