// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// MIT License - Wishsmith
// hologram_scanline.web.mjs - Three.js (WebGL2) twin of hologram_scanline.gdshader.
// Zero imports: pass the THREE namespace in as the first argument.
//
// Exports:
//   createHologramMaterial(THREE, opts = {})   -> THREE.ShaderMaterial (additive, transparent, depthWrite off)
//   updateHologramMaterial(material, timeSeconds)  drive the animation (call once per frame)
//   setHologramParams(material, params)        change uniforms later (snake_case or camelCase keys)
//   applyHologramToObject(THREE, root, opts)   -> { material, restore() } swap every mesh under root
//   HOLOGRAM_DEFAULTS                          default values, identical to the .gdshader
//
// Uniform names, defaults and units are identical to the .gdshader (snake_case):
//   colors   : tint_color rim_color pulse_color                      (sRGB, like source_color)
//   fresnel  : rim_power rim_strength fill_amount
//   scanlines: scan_density scan_speed scan_sharpness scan_strength  (world-space Y)
//   pulse    : pulse_speed pulse_width pulse_intensity pulse_gap pulse_base_y pulse_height  (object-space Y)
//   flicker  : flicker_amount flicker_rate
//   output   : alpha intensity time_offset
// Plus the driver uniform `time` (seconds) which updateHologramMaterial sets (Godot uses TIME).
//
// Supports SkinnedMesh and InstancedMesh. Does not use scene lights or fog.
// Dispose: material.dispose() when done; it owns no textures or geometry.

export const HOLOGRAM_DEFAULTS = Object.freeze({
  tint_color: [0.1, 0.7, 1.0],
  rim_color: [0.55, 0.95, 1.0],
  pulse_color: [0.7, 1.0, 1.0],
  rim_power: 3.0,
  rim_strength: 1.6,
  fill_amount: 0.35,
  scan_density: 22.0,
  scan_speed: 0.6,
  scan_sharpness: 6.0,
  scan_strength: 0.75,
  pulse_speed: 1.4,
  pulse_width: 0.18,
  pulse_intensity: 0.8,
  pulse_gap: 1.2,
  pulse_base_y: 0.0,
  pulse_height: 2.0,
  flicker_amount: 0.12,
  flicker_rate: 14.0,
  alpha: 0.85,
  intensity: 1.4,
  time_offset: 0.0,
});

const COLOR_KEYS = ['tint_color', 'rim_color', 'pulse_color'];

function camelToSnake(k) {
  return k.replace(/[A-Z]/g, (c) => '_' + c.toLowerCase());
}

function setColor(target, v) {
  if (v && v.isColor) target.copy(v);
  else if (Array.isArray(v)) target.setRGB(v[0], v[1], v[2], 'srgb'); // 'srgb' is THREE.SRGBColorSpace
  else target.set(v); // hex number or css string; three converts sRGB to linear
}

const VERT = /* glsl */ `
varying vec3 v_world;
varying float v_local_y;
varying vec3 v_normal;
varying vec3 v_view;

#include <common>
#include <skinning_pars_vertex>

void main() {
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  #include <project_vertex>

  vec4 wp = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    wp = instanceMatrix * wp;
  #endif
  v_world = (modelMatrix * wp).xyz;
  v_local_y = transformed.y;
  v_normal = normalize(transformedNormal);
  v_view = -mvPosition.xyz;
}
`;

const FRAG = /* glsl */ `
uniform vec3 tint_color;
uniform vec3 rim_color;
uniform vec3 pulse_color;
uniform float rim_power;
uniform float rim_strength;
uniform float fill_amount;
uniform float scan_density;
uniform float scan_speed;
uniform float scan_sharpness;
uniform float scan_strength;
uniform float pulse_speed;
uniform float pulse_width;
uniform float pulse_intensity;
uniform float pulse_gap;
uniform float pulse_base_y;
uniform float pulse_height;
uniform float flicker_amount;
uniform float flicker_rate;
uniform float alpha;
uniform float intensity;
uniform float time_offset;
uniform float time;

varying vec3 v_world;
varying float v_local_y;
varying vec3 v_normal;
varying vec3 v_view;

float hash11(float p) {
  p = fract(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}

float flicker_factor(float t) {
  float id = floor(t * flicker_rate);
  float h = hash11(id);
  float h2 = hash11(id + 17.0);
  float dip = step(0.82, h) * (0.45 + 0.55 * h2);
  float shimmer = 0.5 + 0.5 * sin(t * 47.0 + sin(t * 11.0) * 2.0);
  return clamp(1.0 - flicker_amount * (0.4 * shimmer + 0.9 * dip), 0.0, 1.0);
}

float pulse_band(float local_y, float t) {
  float travel = pulse_height + 2.0 * pulse_width;
  float cycle = travel / pulse_speed + pulse_gap;
  float ph = mod(t, cycle);
  float head = ph * pulse_speed - pulse_width;
  float d = local_y - pulse_base_y - head;
  float w = pulse_width * mix(2.0, 0.5, step(0.0, d));
  return exp(-(d * d) / (w * w));
}

void main() {
  float t = time + time_offset;
  float ndv = abs(dot(normalize(v_normal), normalize(v_view)));
  float fres = pow(1.0 - clamp(ndv, 0.0, 1.0), rim_power);

  float phase = (v_world.y - t * scan_speed) * scan_density;
  float lines = pow(0.5 + 0.5 * cos(6.28318530718 * phase), scan_sharpness);

  float pulse = pulse_band(v_local_y, t) * pulse_intensity;

  float body = fill_amount * mix(1.0 - scan_strength, 1.0, lines);
  vec3 col = tint_color * body;
  col += tint_color * lines * scan_strength * 0.55;
  col += rim_color * fres * rim_strength;
  col += pulse_color * pulse * (0.3 + 0.7 * lines + 0.6 * fres);

  col *= intensity * flicker_factor(t);
  gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));

  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

/**
 * Create the hologram material. opts may use snake_case or camelCase uniform names
 * (rimPower or rim_power), colours as hex number / css string / THREE.Color / [r,g,b] sRGB 0..1.
 * Extra opts: side (default THREE.DoubleSide, like cull_disabled), depthTest (default true),
 * name, toneMapped (default true).
 */
export function createHologramMaterial(THREE, opts = {}) {
  const o = opts || {};
  const uniforms = { time: { value: 0 } };
  for (const key of Object.keys(HOLOGRAM_DEFAULTS)) {
    if (COLOR_KEYS.includes(key)) {
      const c = new THREE.Color();
      setColor(c, HOLOGRAM_DEFAULTS[key]);
      uniforms[key] = { value: c };
    } else {
      uniforms[key] = { value: HOLOGRAM_DEFAULTS[key] };
    }
  }
  const material = new THREE.ShaderMaterial({
    name: o.name || 'hologram_scanline',
    uniforms,
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: o.depthTest !== false,
    side: o.side !== undefined && o.side !== null ? o.side : THREE.DoubleSide,
    toneMapped: o.toneMapped !== false,
    fog: false,
    lights: false,
  });
  material.userData.isHologramScanline = true;
  setHologramParams(material, o);
  return material;
}

/** Set uniforms after creation. Unknown keys are ignored. Returns the material. */
export function setHologramParams(material, params) {
  if (!material || !material.uniforms || !params) return material;
  for (const k of Object.keys(params)) {
    const key = HOLOGRAM_DEFAULTS[k] !== undefined ? k : camelToSnake(k);
    if (HOLOGRAM_DEFAULTS[key] === undefined) continue;
    const v = params[k];
    if (v === undefined || v === null) continue;
    const u = material.uniforms[key];
    if (COLOR_KEYS.includes(key)) setColor(u.value, v);
    else if (typeof v === 'number' && Number.isFinite(v)) u.value = v;
  }
  return material;
}

/** Drive the animation: call once per frame with elapsed seconds (e.g. clock.getElapsedTime()). */
export function updateHologramMaterial(material, timeSeconds) {
  if (!material) return material;
  if (material.uniforms && material.uniforms.time) {
    material.uniforms.time.value = Number.isFinite(timeSeconds) ? timeSeconds : 0;
  }
  return material;
}

/**
 * Convenience: replace the material of every mesh under root with ONE shared hologram material.
 * Returns { material, restore }. restore() puts the original materials back (does not dispose them).
 */
export function applyHologramToObject(THREE, root, opts = {}) {
  const material = createHologramMaterial(THREE, opts);
  const saved = [];
  root.traverse((n) => {
    if (n.isMesh) {
      saved.push([n, n.material]);
      n.material = material;
    }
  });
  return {
    material,
    restore() {
      for (const [n, m] of saved) n.material = m;
      saved.length = 0;
    },
  };
}
