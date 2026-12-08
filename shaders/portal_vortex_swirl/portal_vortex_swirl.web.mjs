// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// MIT License - Wishsmith
// Portal Vortex Swirl - Three.js (WebGL2) twin of portal_vortex_swirl.gdshader.
// ZERO imports: pass the THREE namespace in. Fully procedural, no textures.
//
// Exports:
//   PORTAL_VORTEX_DEFAULTS
//   createPortalVortexMaterial(THREE, opts)  -> THREE.ShaderMaterial (additive by default)
//   updatePortalVortexMaterial(material, timeSeconds)
//   createPortalVortexMesh(THREE, opts)      -> Mesh (unit PlaneGeometry scaled by opts.size)
//   setPortalVortexParams(material, params)  -> material
//   disposePortalVortex(objectOrMaterial)
//
// Uniform names match the .gdshader exactly (snake_case, same defaults, same units),
// plus one extra: u_time (the Godot shader reads the built-in TIME instead).
// Colours: pass hex numbers, css strings, or THREE.Color. Hex input is converted to the
// linear working space, like `source_color` in Godot, and the fragment shader writes
// output colour space, so both engines look alike.
// Put it on a plane facing the camera; the disc is inscribed in the UV square.

export const PORTAL_VORTEX_DEFAULTS = {
  inner_color: 0x8cf2ff,
  outer_color: 0x7319f2,
  ring_color: 0xffffff,
  swirl_strength: 6.0,
  swirl_speed: 1.0,
  arm_count: 5,
  arm_sharpness: 2.0,
  noise_scale: 3.5,
  time_offset: 0.0,
  ring_radius: 0.8,
  ring_width: 0.07,
  chromatic_split: 0.018,
  edge_fade: 0.25,
  glow_intensity: 1.5,
  alpha: 1.0,
};

// camelCase option aliases -> uniform names
const ALIASES = {
  innerColor: 'inner_color', outerColor: 'outer_color', ringColor: 'ring_color',
  swirlStrength: 'swirl_strength', swirlSpeed: 'swirl_speed', armCount: 'arm_count',
  armSharpness: 'arm_sharpness', noiseScale: 'noise_scale', timeOffset: 'time_offset',
  ringRadius: 'ring_radius', ringWidth: 'ring_width', chromaticSplit: 'chromatic_split',
  edgeFade: 'edge_fade', glowIntensity: 'glow_intensity',
};
const COLOR_KEYS = ['inner_color', 'outer_color', 'ring_color'];

const VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const FRAG = /* glsl */ `
uniform vec3 inner_color;
uniform vec3 outer_color;
uniform vec3 ring_color;
uniform float swirl_strength;
uniform float swirl_speed;
uniform int arm_count;
uniform float arm_sharpness;
uniform float noise_scale;
uniform float time_offset;
uniform float ring_radius;
uniform float ring_width;
uniform float chromatic_split;
uniform float edge_fade;
uniform float glow_intensity;
uniform float alpha;
uniform float u_time;
varying vec2 vUv;

float pv_hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float pv_vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = pv_hash21(i);
  float b = pv_hash21(i + vec2(1.0, 0.0));
  float c = pv_hash21(i + vec2(0.0, 1.0));
  float d = pv_hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float pv_fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 3; i++) {
    v += a * pv_vnoise(p);
    p = p * 2.03 + vec2(17.1, 9.2);
    a *= 0.5;
  }
  return v / 0.875;
}

vec2 pv_rot(vec2 p, float a) {
  float c = cos(a);
  float s = sin(a);
  return vec2(c * p.x - s * p.y, s * p.x + c * p.y);
}

vec4 pv_portal(vec2 uv, float t) {
  vec2 p = (uv - vec2(0.5)) * 2.0;
  float r = length(p);
  if (r >= 1.0) {
    return vec4(0.0);
  }
  float inv = 1.0 - r;
  float tt = t * swirl_speed;

  float twist = swirl_strength * pow(inv, 1.6) + tt * (0.4 + 1.2 * inv);
  vec2 q = pv_rot(p, twist);

  float ang = atan(q.y, q.x);
  float arms = pow(0.5 + 0.5 * cos(ang * float(arm_count)), arm_sharpness);

  vec2 dir = q / max(r, 0.0001);
  float flow_r = r + tt * 0.18;
  vec2 np = q + dir * (flow_r - r) * smoothstep(0.0, 0.25, r);
  float n = pv_fbm(np * noise_scale);
  float body = clamp(arms * (0.45 + 1.1 * n), 0.0, 1.2);
  body *= smoothstep(0.0, 0.18, r) * 0.85 + 0.15;

  vec3 ic = inner_color;
  vec3 oc = outer_color;
  vec3 base = mix(ic, oc, pow(clamp(r, 0.0, 1.0), 0.8));
  vec3 col = base * (0.18 + 1.25 * body);
  float core = exp(-r * r * 38.0);
  float halo = exp(-r * 3.2) * 0.55;
  col += mix(ic, vec3(1.0), core) * (core * 1.1 + halo);

  float rr = ring_radius * (1.0 + 0.012 * sin(t * 2.6));
  float sparkle = 0.75 + 0.5 * pv_vnoise(q * 6.0 + vec2(tt, -tt));
  vec3 ring = vec3(0.0);
  for (int c = 0; c < 3; c++) {
    float off = (float(c) - 1.0) * chromatic_split;
    float d = abs(r - (rr + off)) / ring_width;
    float k = 1.0 - smoothstep(0.0, 1.0, d);
    ring[c] = pow(k, 1.5) * sparkle;
  }
  col += ring * ring_color * 1.3;

  float edge = 1.0 - smoothstep(1.0 - max(edge_fade, 0.001), 1.0, r);
  float cover = clamp((body + core + halo + max(ring.r, max(ring.g, ring.b))) * 3.0, 0.0, 1.0);
  return vec4(col * glow_intensity, alpha * edge * cover);
}

void main() {
  vec4 res = pv_portal(vUv, u_time + time_offset);
  gl_FragColor = vec4(res.rgb, clamp(res.a, 0.0, 1.0));
  #include <colorspace_fragment>
}
`;

function toColor(THREE, v, target) {
  if (v && v.isColor) return target.copy(v);
  if (Array.isArray(v)) return target.setRGB(v[0], v[1], v[2]);
  return target.set(v);
}

function normalizeParams(opts) {
  const out = {};
  const o = opts || {};
  for (const k of Object.keys(o)) {
    const name = ALIASES[k] || k;
    if (name in PORTAL_VORTEX_DEFAULTS) out[name] = o[k];
  }
  return out;
}

/** Writes any subset of parameters (snake_case or camelCase names) into the material uniforms. */
export function setPortalVortexParams(material, params) {
  const THREE = material.userData.THREE;
  const p = normalizeParams(params);
  const u = material.uniforms;
  for (const k of Object.keys(p)) {
    if (COLOR_KEYS.indexOf(k) >= 0) toColor(THREE, p[k], u[k].value);
    else if (k === 'arm_count') u[k].value = Math.max(1, Math.min(16, Math.round(Number(p[k]) || 1)));
    else u[k].value = Number(p[k]);
  }
  return material;
}

/**
 * Creates the portal material.
 * opts: any uniform name (snake_case) or camelCase alias (innerColor, swirlStrength, armCount, ...), plus
 *   additive (default true: AdditiveBlending; false: NormalBlending for a solid blended look),
 *   depthTest (default true), side (default THREE.DoubleSide).
 * Advance the animation with updatePortalVortexMaterial(material, timeSeconds) once per frame.
 */
export function createPortalVortexMaterial(THREE, opts = {}) {
  const o = opts || {};
  const uniforms = {
    inner_color: { value: new THREE.Color() },
    outer_color: { value: new THREE.Color() },
    ring_color: { value: new THREE.Color() },
    swirl_strength: { value: 0 },
    swirl_speed: { value: 0 },
    arm_count: { value: 5 },
    arm_sharpness: { value: 0 },
    noise_scale: { value: 0 },
    time_offset: { value: 0 },
    ring_radius: { value: 0 },
    ring_width: { value: 0 },
    chromatic_split: { value: 0 },
    edge_fade: { value: 0 },
    glow_intensity: { value: 0 },
    alpha: { value: 1 },
    u_time: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    depthWrite: false,
    depthTest: o.depthTest !== false,
    blending: o.additive === false ? THREE.NormalBlending : THREE.AdditiveBlending,
    side: o.side !== undefined ? o.side : THREE.DoubleSide,
    toneMapped: false,
    fog: false,
    lights: false,
  });
  material.name = 'PortalVortexSwirl';
  material.userData.THREE = THREE;
  setPortalVortexParams(material, PORTAL_VORTEX_DEFAULTS);
  setPortalVortexParams(material, o);
  return material;
}

/** Call once per frame with elapsed seconds (e.g. clock.getElapsedTime()). Returns the material. */
export function updatePortalVortexMaterial(material, timeSeconds) {
  if (material && material.uniforms && material.uniforms.u_time) {
    material.uniforms.u_time.value = Number(timeSeconds) || 0;
  }
  return material;
}

/**
 * Convenience mesh: a 1x1 PlaneGeometry (UV 0..1) scaled to opts.size (default 2) with the portal material.
 * opts.geometry reuses a shared geometry, opts.material reuses a material, opts.position is Vector3-like or [x,y,z].
 */
export function createPortalVortexMesh(THREE, opts = {}) {
  const o = opts || {};
  const material = o.material || createPortalVortexMaterial(THREE, o);
  const geometry = o.geometry || new THREE.PlaneGeometry(1, 1);
  const mesh = new THREE.Mesh(geometry, material);
  const s = o.size !== undefined ? o.size : 2;
  mesh.scale.set(s, s, 1);
  mesh.renderOrder = o.renderOrder !== undefined ? o.renderOrder : 5;
  mesh.name = 'PortalVortex';
  const pos = o.position;
  if (Array.isArray(pos)) mesh.position.set(pos[0], pos[1], pos[2]);
  else if (pos && typeof pos.x === 'number') mesh.position.set(pos.x, pos.y, pos.z);
  mesh.userData.ownsGeometry = !o.geometry;
  mesh.userData.ownsMaterial = !o.material;
  return mesh;
}

/**
 * Dispose guidance: the material owns only GLSL programs (no textures), so dispose() it when the portal is gone.
 * Pass a mesh made by createPortalVortexMesh to also free its geometry (shared geometry/material are left alone).
 */
export function disposePortalVortex(target) {
  if (!target) return;
  if (target.isMesh) {
    if (target.userData.ownsGeometry && target.geometry) target.geometry.dispose();
    if (target.userData.ownsMaterial && target.material) target.material.dispose();
    if (target.parent) target.parent.remove(target);
  } else if (target.dispose) {
    target.dispose();
  }
}
