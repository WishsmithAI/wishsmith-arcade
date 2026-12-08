// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// MIT License - Wishsmith
// lava_magma_flow.web.mjs - zero-import ES module. Pass the THREE namespace in.
//
// Glowing magma fissure veins over a dark cooled crust for Three.js (WebGL2, ShaderMaterial).
// Same look as lava_magma_flow.gdshader: uniform names, defaults and units are identical
// (snake_case, colours are sRGB in the options and linear inside the shader).
//
//   * createMagmaMaterial(THREE, opts = {})    -> THREE.ShaderMaterial
//   * updateMagmaMaterial(material, seconds)   -> call once per frame
//   * setMagmaParams(material, params)         -> change options at runtime
//   * disposeMagmaMaterial(material)           -> free GPU program
//   * MAGMA_DEFAULTS                           -> default option values
//
// Options may be given camelCase (crustColor, magmaHot, flowSpeedA ...) or exactly like the
// Godot uniform (crust_color, magma_hot, flow_speed_a ...). Colours accept a hex string,
// number, THREE.Color or [r, g, b] (sRGB 0..1).
//
// The output is HDR-ish linear colour; tone mapping and sRGB conversion are applied with the
// stock three chunks, so renderer.toneMapping = THREE.ACESFilmicToneMapping makes the veins
// bloom to yellow-white at emission_strength 2+. The web build lights the crust with three
// web-only extras (light_direction, light_color, ambient_color); in Godot the engine does it.
//
// Dispose: call disposeMagmaMaterial(material) when the material is no longer used. The
// material owns no textures, so geometry/mesh disposal stays with you.

const GLSL_TYPE = { f: 'float', i: 'int', c: 'vec3', v2: 'vec2', v3: 'vec3' };

// [uniform name, camelCase option, type, default]
const PARAMS = [
  ['crust_color', 'crustColor', 'c', '#1b1210'],
  ['crust_variation', 'crustVariation', 'f', 0.6],
  ['roughness', 'roughness', 'f', 0.85],
  ['magma_cool', 'magmaCool', 'c', '#e8300a'],
  ['magma_hot', 'magmaHot', 'c', '#ffd24a'],
  ['emission_strength', 'emissionStrength', 'f', 2.4],
  ['layer_b_strength', 'layerBStrength', 'f', 0.8],
  ['halo_strength', 'haloStrength', 'f', 0.35],
  ['pulse_strength', 'pulseStrength', 'f', 0.3],
  ['pulse_speed', 'pulseSpeed', 'f', 0.6],
  ['mapping_mode', 'mappingMode', 'i', 0],
  ['flow_speed_a', 'flowSpeedA', 'f', 0.06],
  ['flow_speed_b', 'flowSpeedB', 'f', 0.045],
  ['flow_direction_a', 'flowDirectionA', 'v2', [1.0, 0.3]],
  ['flow_direction_b', 'flowDirectionB', 'v2', [-0.45, 1.0]],
  ['time_offset', 'timeOffset', 'f', 0.0],
  ['vein_scale', 'veinScale', 'f', 4.0],
  ['vein_width', 'veinWidth', 'f', 0.045],
  ['vein_sharpness', 'veinSharpness', 'f', 0.65],
  ['ripple_amplitude', 'rippleAmplitude', 'f', 0.02],
  ['ripple_frequency', 'rippleFrequency', 'f', 3.0],
  ['ripple_speed', 'rippleSpeed', 'f', 1.0],
  ['ripple_up_mix', 'rippleUpMix', 'f', 0.0],
  ['ripple_heat', 'rippleHeat', 'f', 0.25],
  // web-only lighting for the crust (Godot lights through the engine)
  ['light_direction', 'lightDirection', 'v3', [0.4, 0.8, 0.35]],
  ['light_color', 'lightColor', 'c', '#fff0dc'],
  ['ambient_color', 'ambientColor', 'c', '#2a1c1a'],
];

const BY_KEY = new Map();
for (const p of PARAMS) {
  BY_KEY.set(p[0], p);
  BY_KEY.set(p[1], p);
}

/** Default option values keyed by the Godot uniform name. */
export const MAGMA_DEFAULTS = (() => {
  const d = {};
  for (const p of PARAMS) d[p[0]] = Array.isArray(p[3]) ? p[3].slice() : p[3];
  return d;
})();

const NOISE_GLSL = `
float lm_hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float lm_noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = lm_hash(i);
  float b = lm_hash(i + vec2(1.0, 0.0));
  float c = lm_hash(i + vec2(0.0, 1.0));
  float d = lm_hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float lm_fbm(vec2 p) {
  mat2 rot = mat2(vec2(1.6, 1.2), vec2(-1.2, 1.6));
  float amp = 0.5;
  float sum = 0.0;
  for (int i = 0; i < 3; i++) {
    sum += amp * lm_noise(p);
    p = rot * p + vec2(17.1, 9.3);
    amp *= 0.5;
  }
  return sum / 0.875;
}
float lm_contour(float n) {
  return abs(n - 0.5) * 2.0;
}
float lm_vein(float d, float width, float sharp) {
  float soft = mix(0.9, 0.05, sharp) * width;
  return 1.0 - smoothstep(max(width - soft, 0.0), width + soft, d);
}
`;

function uniformDecls() {
  let s = 'uniform float u_time;\n';
  for (const p of PARAMS) s += 'uniform ' + GLSL_TYPE[p[2]] + ' ' + p[0] + ';\n';
  return s;
}

const VERT = () => `
${uniformDecls()}
varying vec3 v_world;
varying vec2 v_uv;
varying vec3 v_normal;
varying float v_lift;
void main() {
  float t = u_time * ripple_speed + time_offset;
  vec3 p = position * ripple_frequency;
  float w = sin(p.x + p.z * 0.63 + t) * 0.5
          + sin(p.y * 1.31 - p.x * 0.47 + t * 1.37 + 1.7) * 0.3
          + sin(p.z * 1.73 + p.y * 0.81 - t * 0.83 + 4.1) * 0.2;
  vec3 dir = mix(normal, vec3(0.0, 1.0, 0.0), ripple_up_mix);
  vec3 displaced = position + dir * (w * ripple_amplitude);
  v_lift = clamp(w * 0.5 + 0.5, 0.0, 1.0);
  vec4 wp = modelMatrix * vec4(displaced, 1.0);
  v_world = wp.xyz;
  v_uv = uv;
  v_normal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const FRAG = () => `
${uniformDecls()}
varying vec3 v_world;
varying vec2 v_uv;
varying vec3 v_normal;
varying float v_lift;
${NOISE_GLSL}
void main() {
  float t = u_time + time_offset;
  vec2 base = (mapping_mode == 1) ? v_world.xz : v_uv;
  vec2 p = base * vein_scale;

  vec2 pa = p + normalize(flow_direction_a + vec2(0.0001)) * (t * flow_speed_a * vein_scale);
  mat2 rb = mat2(vec2(0.8, 0.6), vec2(-0.6, 0.8));
  vec2 pb = (rb * p) * 1.37 + normalize(flow_direction_b + vec2(0.0001)) * (t * flow_speed_b * vein_scale) + vec2(31.7, 12.9);

  float da = lm_contour(lm_fbm(pa));
  float db = lm_contour(lm_fbm(pb));
  float va = lm_vein(da, vein_width, vein_sharpness);
  float vb = lm_vein(db, vein_width, vein_sharpness) * layer_b_strength;
  float vein = 1.0 - (1.0 - va) * (1.0 - vb);

  float ha = 1.0 - smoothstep(0.0, vein_width * 4.0, da);
  float hb = 1.0 - smoothstep(0.0, vein_width * 4.0, db);
  float halo = max(ha, hb * layer_b_strength);

  float pn = lm_noise(p * 0.6 + vec2(t * pulse_speed * 0.3, -t * pulse_speed * 0.2));
  float pulse = mix(1.0, 0.55 + 0.9 * pn, pulse_strength);

  float heat = clamp(vein * pulse + v_lift * ripple_heat * vein, 0.0, 1.0);
  vec3 lava = mix(magma_cool, magma_hot, smoothstep(0.4, 1.0, heat));

  float mott = lm_fbm(p * 3.1 + vec2(7.7, 3.3));
  vec3 crust = crust_color * mix(1.0, 0.45 + 1.1 * mott, crust_variation);
  vec3 albedo = mix(crust, lava * 0.04, heat);
  float rough = mix(roughness, 0.3, heat);

  // cheap crust lighting: wrapped lambert + blinn highlight
  vec3 n = normalize(v_normal);
  if (!gl_FrontFacing) n = -n;
  vec3 l = normalize(light_direction);
  vec3 v = normalize(cameraPosition - v_world);
  float ndl = max(dot(n, l), 0.0);
  float spec = pow(max(dot(n, normalize(l + v)), 0.0), mix(96.0, 6.0, rough)) * (1.0 - rough) * mix(0.3, 0.6, heat);
  vec3 lit = albedo * (ambient_color + light_color * ndl) + light_color * spec * ndl;

  vec3 glow = lava * heat;
  glow += magma_cool * halo * halo * halo_strength * 0.35 * pulse;
  vec3 color = lit + glow * emission_strength;

  gl_FragColor = vec4(color, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

function makeValue(THREE, p) {
  const t = p[2];
  if (t === 'c') return new THREE.Color();
  if (t === 'v2') return new THREE.Vector2();
  if (t === 'v3') return new THREE.Vector3();
  return 0;
}

function writeUniform(THREE, u, p, value) {
  const t = p[2];
  if (t === 'f') {
    u.value = Number(value);
  } else if (t === 'i') {
    u.value = Math.round(Number(value));
  } else if (t === 'c') {
    if (Array.isArray(value)) u.value.setRGB(value[0], value[1], value[2], THREE.SRGBColorSpace);
    else u.value.set(value);
  } else if (t === 'v2') {
    const a = Array.isArray(value) ? value : [value.x, value.y];
    u.value.set(a[0], a[1]);
  } else if (t === 'v3') {
    const a = Array.isArray(value) ? value : [value.x, value.y, value.z];
    u.value.set(a[0], a[1], a[2]);
  }
}

export function createMagmaMaterial(THREE, opts = {}) {
  const uniforms = { u_time: { value: 0 } };
  for (const p of PARAMS) uniforms[p[0]] = { value: makeValue(THREE, p) };
  const merged = Object.assign({}, MAGMA_DEFAULTS);
  for (const k of Object.keys(opts || {})) {
    const p = BY_KEY.get(k);
    if (p && opts[k] !== undefined) merged[p[0]] = opts[k];
  }
  for (const p of PARAMS) writeUniform(THREE, uniforms[p[0]], p, merged[p[0]]);

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: VERT(),
    fragmentShader: FRAG(),
    side: opts && opts.side !== undefined ? opts.side : THREE.FrontSide,
  });
  material.name = 'lava_magma_flow';
  material.userData.THREE = THREE;
  material.userData.isMagmaMaterial = true;
  if (opts && opts.timeSeconds !== undefined) uniforms.u_time.value = Number(opts.timeSeconds) || 0;
  return material;
}

/** Drive the animation. Call once per frame with elapsed seconds. */
export function updateMagmaMaterial(material, timeSeconds) {
  const t = Number(timeSeconds);
  if (!material || !material.uniforms || !material.uniforms.u_time) return false;
  if (!Number.isFinite(t)) throw new TypeError('updateMagmaMaterial: timeSeconds must be a finite number');
  material.uniforms.u_time.value = t;
  return true;
}

/** Change any option at runtime. Returns the number of options applied. */
export function setMagmaParams(material, params = {}) {
  if (!material || !material.uniforms) return 0;
  const THREE = material.userData.THREE;
  let n = 0;
  for (const k of Object.keys(params)) {
    const p = BY_KEY.get(k);
    if (p && params[k] !== undefined && material.uniforms[p[0]]) {
      writeUniform(THREE, material.uniforms[p[0]], p, params[k]);
      n++;
    }
  }
  return n;
}

export function disposeMagmaMaterial(material) {
  if (material && typeof material.dispose === 'function') material.dispose();
}
