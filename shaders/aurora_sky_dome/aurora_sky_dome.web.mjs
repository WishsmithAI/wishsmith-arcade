// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// Aurora Sky Dome - web twin of aurora_sky_dome.gdshader.
// Original MIT code (Wishsmith Wave 11 shader pack). Zero imports, zero dependencies, no DOM access
// at import time. Pass the THREE namespace (the vendored three.module.js) as the first argument.
//
//   const dome = createAuroraSkyDome(THREE, { intensity: 1.3 });
//   scene.add(dome);
//   // each frame:  update(dome, dt, camera);
//
// The dome is a large BackSide sphere with a ShaderMaterial (GLSL ES 3.00 via WebGL2: three adds
// the version header and maps `varying` / `gl_FragColor` for you). depthWrite is off and the mesh
// renders first (renderOrder -1000), so the rest of the scene always paints over it.

export const AURORA_VERTEX_SHADER = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
}
`;

export const AURORA_FRAGMENT_SHADER = /* glsl */ `
precision highp float;
varying vec3 vDir;

uniform float uTime;
uniform vec3 uHorizon;
uniform vec3 uZenith;
uniform vec3 uGround;
uniform float uGradientPower;
uniform vec3 uRibbonA;
uniform vec3 uRibbonB;
uniform float uIntensity;
uniform float uSpeed;
uniform float uHeight;
uniform float uGap;
uniform float uWidth;
uniform float uStarDensity;
uniform float uStarBrightness;
uniform float uTwinkle;

float hash13(vec3 p) {
  return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453);
}

float vnoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  vec3 u = f * f * (3.0 - 2.0 * f);
  float n000 = hash13(i);
  float n100 = hash13(i + vec3(1.0, 0.0, 0.0));
  float n010 = hash13(i + vec3(0.0, 1.0, 0.0));
  float n110 = hash13(i + vec3(1.0, 1.0, 0.0));
  float n001 = hash13(i + vec3(0.0, 0.0, 1.0));
  float n101 = hash13(i + vec3(1.0, 0.0, 1.0));
  float n011 = hash13(i + vec3(0.0, 1.0, 1.0));
  float n111 = hash13(i + vec3(1.0, 1.0, 1.0));
  return mix(mix(mix(n000, n100, u.x), mix(n010, n110, u.x), u.y),
             mix(mix(n001, n101, u.x), mix(n011, n111, u.x), u.y), u.z);
}

float fbm3(vec3 p) {
  float a = 0.5;
  float s = 0.0;
  for (int i = 0; i < 3; i++) {
    s += a * vnoise(p);
    p = p * 2.03 + vec3(7.1, 3.7, 1.3);
    a *= 0.5;
  }
  return s / 0.875;
}

float ribbon(vec2 circ, float e, float t, float seed, float center, float width) {
  float wob = fbm3(vec3(circ * 1.6, t * 0.18 + seed)) - 0.5;
  float fold = sin(dot(circ, vec2(1.7, 0.9)) * 2.2 + t * 0.35 + seed * 3.0);
  float c = center + wob * 0.42 + fold * 0.035;
  float u = e - c;
  float lower = exp(-(u * u) / (width * width * 0.09));
  float upper = exp(-pow(max(u, 0.0) / (width * 1.05), 1.4));
  float prof = u < 0.0 ? lower : upper;
  float rays = vnoise(vec3(circ * 11.0, t * 0.55 + seed * 5.0));
  rays = 0.35 + 0.95 * rays * rays;
  float shimmer = 0.8 + 0.2 * sin(t * 1.7 + seed * 11.0 + dot(circ, vec2(5.0, 3.0)));
  return prof * rays * shimmer;
}

float starLayer(vec3 d, float scale, float density, float t, float twSpeed, float seed) {
  vec3 p = d * scale;
  vec3 id = floor(p);
  vec3 f = fract(p) - 0.5;
  float h = hash13(id + seed);
  vec3 off = (vec3(hash13(id + 1.7 + seed), hash13(id + 3.1 + seed), hash13(id + 5.3 + seed)) - 0.5) * 0.7;
  float present = step(1.0 - density * 0.30, h);
  float dist = length(f - off);
  float size = mix(0.05, 0.15, hash13(id + 9.1 + seed));
  float core = smoothstep(size, 0.0, dist);
  float tw = 0.62 + 0.38 * sin(t * twSpeed + h * 61.0);
  return present * core * core * tw * (0.5 + hash13(id + 13.7));
}

void main() {
  vec3 d = normalize(vDir);
  float e = d.y;
  float t = uTime * uSpeed;

  float up = clamp(e, 0.0, 1.0);
  vec3 col = mix(uHorizon, uZenith, pow(up, uGradientPower));
  col = mix(col, uGround, smoothstep(0.0, -0.35, e));

  vec2 circ = d.xz / max(length(d.xz), 0.0001);
  float fade = smoothstep(0.0, 0.12, e);
  float a = ribbon(circ, e, t, 0.0, uHeight, uWidth) * fade;
  float b = ribbon(circ.yx * vec2(-1.0, 1.0), e, t * 0.7 + 3.0, 1.0, uHeight + uGap, uWidth * 1.15) * fade;
  vec3 tintA = mix(uRibbonA, uRibbonA.gbr * 0.6 + vec3(0.1), smoothstep(0.0, 0.5, e - uHeight));
  vec3 tintB = mix(uRibbonB, uRibbonB.brg * 0.7 + vec3(0.1), smoothstep(0.0, 0.5, e - uHeight - uGap));
  col += (tintA * a + tintB * b) * uIntensity;

  float ang = uTime * 0.02;
  float cs = cos(ang);
  float sn = sin(ang);
  vec3 sd = vec3(d.x * cs - d.z * sn, d.y, d.x * sn + d.z * cs);
  float st = starLayer(sd, 38.0, uStarDensity, uTime, uTwinkle, 0.0)
           + 0.7 * starLayer(sd, 71.0, uStarDensity, uTime, uTwinkle * 1.3, 17.0);
  float starFade = smoothstep(0.0, 0.25, e) * (1.0 - clamp((a + b) * uIntensity * 0.7, 0.0, 0.9));
  col += vec3(0.85, 0.92, 1.0) * st * uStarBrightness * starFade;

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export const AURORA_DEFAULTS = Object.freeze({
  horizon: '#1c2a52',
  zenith: '#04060f',
  ground: '#03050a',
  gradientPower: 0.65,
  ribbonA: '#2fff8c',
  ribbonB: '#b347ff',
  intensity: 1.3,
  speed: 1.0,
  height: 0.34,
  gap: 0.20,
  width: 0.20,
  starDensity: 0.5,
  starBrightness: 2.0,
  twinkleSpeed: 3.0,
  radius: 400,
  widthSegments: 48,
  heightSegments: 32,
});

function pick(opts, key) {
  return opts && opts[key] !== undefined && opts[key] !== null ? opts[key] : AURORA_DEFAULTS[key];
}

function makeColor(THREE, value) {
  const c = new THREE.Color();
  c.set(value);
  return c;
}

/**
 * Build the sky dome mesh.
 * opts (all optional): horizon, zenith, ground, ribbonA, ribbonB (hex string / number / THREE.Color),
 * gradientPower, intensity, speed, height, gap, width, starDensity, starBrightness, twinkleSpeed,
 * radius (keep camera.far above this), widthSegments, heightSegments.
 * Returns a THREE.Mesh; its userData.time / userData.timeScale drive animation via update().
 */
export function createAuroraSkyDome(THREE, opts) {
  const o = opts || {};
  const uniforms = {
    uTime: { value: 0 },
    uHorizon: { value: makeColor(THREE, pick(o, 'horizon')) },
    uZenith: { value: makeColor(THREE, pick(o, 'zenith')) },
    uGround: { value: makeColor(THREE, pick(o, 'ground')) },
    uGradientPower: { value: pick(o, 'gradientPower') },
    uRibbonA: { value: makeColor(THREE, pick(o, 'ribbonA')) },
    uRibbonB: { value: makeColor(THREE, pick(o, 'ribbonB')) },
    uIntensity: { value: pick(o, 'intensity') },
    uSpeed: { value: pick(o, 'speed') },
    uHeight: { value: pick(o, 'height') },
    uGap: { value: pick(o, 'gap') },
    uWidth: { value: pick(o, 'width') },
    uStarDensity: { value: pick(o, 'starDensity') },
    uStarBrightness: { value: pick(o, 'starBrightness') },
    uTwinkle: { value: pick(o, 'twinkleSpeed') },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: AURORA_VERTEX_SHADER,
    fragmentShader: AURORA_FRAGMENT_SHADER,
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    fog: false,
  });

  const geometry = new THREE.SphereGeometry(
    pick(o, 'radius'), pick(o, 'widthSegments'), pick(o, 'heightSegments'));
  const dome = new THREE.Mesh(geometry, material);
  dome.name = 'AuroraSkyDome';
  dome.renderOrder = -1000;
  dome.frustumCulled = false;
  dome.userData.time = 0;
  dome.userData.timeScale = 1;
  dome.userData.isAuroraSkyDome = true;
  return dome;
}

/**
 * Advance the dome clock (dt in seconds). If a camera is passed the dome is re-centred on it so the
 * sky never parallaxes. Safe to call with any object that is not a dome (it is ignored).
 */
export function update(dome, dt, camera) {
  if (!dome || !dome.userData || !dome.userData.isAuroraSkyDome) return dome;
  const step = (typeof dt === 'number' && isFinite(dt) ? dt : 0) * (dome.userData.timeScale || 1);
  dome.userData.time += step;
  dome.material.uniforms.uTime.value = dome.userData.time;
  if (camera && camera.position && dome.position) {
    dome.position.x = camera.position.x;
    dome.position.y = camera.position.y;
    dome.position.z = camera.position.z;
  }
  return dome;
}

/** Free the GPU resources of a dome built by createAuroraSkyDome. */
export function disposeAuroraSkyDome(dome) {
  if (!dome) return;
  if (dome.geometry && dome.geometry.dispose) dome.geometry.dispose();
  if (dome.material && dome.material.dispose) dome.material.dispose();
}

export default createAuroraSkyDome;
