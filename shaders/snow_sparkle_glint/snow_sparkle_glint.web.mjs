// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// MIT License - Wishsmith
// snow_sparkle_glint.web.mjs - Three.js (WebGL2) stylized alpine snow: wrapped diffuse with a
// cool shadow tint, a faint cool rim and view-dependent micro-facet glints that twinkle.
// Zero imports: pass the THREE namespace in as the first argument of the factory.
//
// Exports:
//   createSnowSparkleMaterial(THREE, opts)                  -> THREE.ShaderMaterial
//   updateSnowSparkleMaterial(material, timeSeconds, light) -> time + light helper
//   disposeSnowSparkleMaterial(material)                    -> dispose guidance in one call
//   SNOW_SPARKLE_DEFAULTS                                   -> default option values
//
// Look matches snow_sparkle_glint.gdshader: the uniform names, defaults and units are the same
// (snow_color, shadow_tint, wrap_amount, glint_*, facet_spread, twinkle_*, rim_*). The extra
// uniforms are the single directional light (light_dir, light_color), a flat ambient term
// (ambient_color) and the clock (time).
//
// Lighting model: the material does NOT read three's light uniforms. It uses ONE directional
// light supplied through the light_dir (pointing TOWARD the light, world space) and light_color
// uniforms; pass a THREE.DirectionalLight (or a plain vector) to updateSnowSparkleMaterial().
// It does not receive three shadow maps (the Godot version does, through ATTENUATION).
// Supports fog (scene.fog). Not supported: skinning, morph targets, instancing.
// Non-uniform object scale skews the world normal slightly (it uses the model matrix).

export const SNOW_SPARKLE_DEFAULTS = Object.freeze({
  snowColor: 0xedf5ff, // sRGB hex, same as Godot Color(0.93, 0.96, 1.0)
  shadowTint: 0x6b8fdb, // Color(0.42, 0.56, 0.86)
  wrapAmount: 0.5,
  glintColor: 0xe6f7ff, // Color(0.9, 0.97, 1.0)
  glintDensity: 0.55,
  glintSize: 0.07, // grid cell edge in world units
  glintIntensity: 4.0,
  glintSharpness: 50.0,
  facetSpread: 1.0,
  glintFadeDistance: 35.0,
  objectSpaceGlints: false,
  twinkleSpeed: 0.8,
  twinkleDepth: 0.6,
  rimColor: 0xb8dbff, // Color(0.72, 0.86, 1.0)
  rimBrightness: 0.45,
  rimPower: 3.0,
  lightDir: [0.47, 0.57, 0.62], // direction pointing TOWARD the light, world space
  lightColor: 0xffffff,
  lightIntensity: 1.0,
  ambientColor: 0x000000, // linear-ish flat ambient added under the lit term (times snow colour)
  ambientIntensity: 0.0,
  fog: true,
  side: null, // null = FrontSide
  name: 'snow_sparkle_glint',
});

// ---------------------------------------------------------------------------
// GLSL
// ---------------------------------------------------------------------------

const SNOW_VERT = /* glsl */ `
#include <common>
#include <fog_pars_vertex>
varying vec3 v_cell_pos;
varying vec3 v_world_pos;
varying vec3 v_world_normal;
uniform bool object_space_glints;
void main() {
  vec4 world_pos = modelMatrix * vec4( position, 1.0 );
  v_world_pos = world_pos.xyz;
  v_cell_pos = object_space_glints ? position : world_pos.xyz;
  mat3 m3 = mat3( modelMatrix );
  v_world_normal = normalize( transpose( inverse( m3 ) ) * normal );
  vec4 mvPosition = viewMatrix * world_pos;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}
`;

const SNOW_FRAG = /* glsl */ `
#include <common>
#include <fog_pars_fragment>
uniform vec3 snow_color;
uniform vec3 shadow_tint;
uniform float wrap_amount;
uniform vec3 glint_color;
uniform float glint_density;
uniform float glint_size;
uniform float glint_intensity;
uniform float glint_sharpness;
uniform float facet_spread;
uniform float glint_fade_distance;
uniform float twinkle_speed;
uniform float twinkle_depth;
uniform vec3 rim_color;
uniform float rim_brightness;
uniform float rim_power;
uniform vec3 light_dir;
uniform vec3 light_color;
uniform vec3 ambient_color;
uniform float time;
varying vec3 v_cell_pos;
varying vec3 v_world_pos;
varying vec3 v_world_normal;

// Dave Hoskins style hash: vec3 -> vec3 in [0,1). Identical to the gdshader.
vec3 ssg_hash33( vec3 p3 ) {
  p3 = fract( p3 * vec3( 0.1031, 0.1030, 0.0973 ) );
  p3 += dot( p3, p3.yxz + 33.33 );
  return fract( ( p3.xxy + p3.yxx ) * p3.zyx );
}

void main() {
  vec3 N = normalize( v_world_normal );
  #ifdef DOUBLE_SIDED
    if ( ! gl_FrontFacing ) N = -N;
  #endif
  vec3 L = normalize( light_dir );
  vec3 V = normalize( cameraPosition - v_world_pos );
  float ndl = dot( N, L );

  // Wrapped diffuse, softened, then pushed toward the shadow tint where unlit.
  float wrapped = clamp( ( ndl + wrap_amount ) / ( 1.0 + wrap_amount ), 0.0, 1.0 );
  float lit = smoothstep( 0.0, 1.0, wrapped );
  vec3 ramp = mix( shadow_tint, vec3( 1.0 ), lit );

  // Glint cell lookup (offset keeps flat surfaces at 0 off the cell boundary).
  vec3 p = v_cell_pos / max( glint_size, 0.0001 ) + vec3( 0.37, 0.5, 0.61 );
  vec3 cell = floor( p );
  vec3 local = fract( p );
  vec3 r1 = ssg_hash33( cell );
  vec3 r2 = ssg_hash33( cell + vec3( 41.7, 13.3, 27.1 ) );

  float has_facet = step( r1.x, glint_density );
  vec3 centre = vec3( 0.4 ) + 0.2 * r2;
  float d = length( local - centre ) / 0.4;
  float dot_mask = 1.0 - smoothstep( 0.1, 1.0, d );

  float phase = r2.y * 6.2831853;
  float rate = 0.6 + 0.8 * r2.z;
  float a = time * twinkle_speed * rate + phase;
  vec3 drift = 0.5 * vec3( sin( a ), sin( a * 1.3 + 2.0 ), cos( a * 0.7 + 4.0 ) );
  float pulse = 0.5 + 0.5 * sin( a * 3.0 + phase );
  float tw = mix( 1.0, pulse * pulse, twinkle_depth );

  vec3 rnd = normalize( r1.yzx * 2.0 - 1.0 + drift * min( twinkle_speed, 1.0 ) );
  rnd -= 2.0 * min( dot( rnd, N ), 0.0 ) * N;
  vec3 facet = normalize( mix( N, rnd, facet_spread ) );

  float dist = length( cameraPosition - v_world_pos );
  float fade = 1.0 - smoothstep( 0.5 * glint_fade_distance, glint_fade_distance, dist );
  float glint_mask = has_facet * dot_mask * tw * fade;

  // Micro-facet glint: facet normal against the light/view half vector.
  vec3 H = normalize( L + V );
  float lobe = pow( max( dot( facet, H ), 0.0 ), glint_sharpness );
  float facing = smoothstep( 0.0, 0.1, dot( facet, L ) ) * smoothstep( 0.0, 0.1, dot( facet, V ) );
  float reach = smoothstep( -0.15, 0.25, ndl );
  vec3 glint = glint_color * ( lobe * facing * reach * glint_mask * glint_intensity );

  // Cool rim, strongest on the lit side.
  float fres = pow( 1.0 - clamp( dot( N, V ), 0.0, 1.0 ), rim_power );
  float rim_mask = smoothstep( -0.3, 0.5, ndl );
  vec3 rim = rim_color * ( fres * rim_mask * rim_brightness );

  vec3 col = snow_color * ( ambient_color + ramp * light_color ) + ( glint + rim ) * light_color;
  gl_FragColor = vec4( col, 1.0 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}
`;

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------

function pick(opts, key) {
  return opts && opts[key] !== undefined ? opts[key] : SNOW_SPARKLE_DEFAULTS[key];
}

function setColor(THREE, v, target) {
  if (v && v.isColor) target.copy(v);
  else target.set(v);
  return target;
}

function setDir(THREE, v, target) {
  if (Array.isArray(v)) target.set(v[0], v[1], v[2]);
  else if (v && v.isVector3) target.copy(v);
  if (target.lengthSq() < 1e-8) target.set(0, 1, 0);
  return target.normalize();
}

/**
 * Create the snow material.
 * opts: see SNOW_SPARKLE_DEFAULTS (camelCase versions of the gdshader uniforms, plus lightDir,
 * lightColor, lightIntensity, ambientColor, ambientIntensity, fog, side, name).
 * Colours accept hex numbers, CSS strings or THREE.Color. Never throws on missing opts.
 */
export function createSnowSparkleMaterial(THREE, opts = {}) {
  opts = opts || {};
  const C = (key) => setColor(THREE, pick(opts, key), new THREE.Color());
  const lightColor = C('lightColor').multiplyScalar(pick(opts, 'lightIntensity'));
  const ambient = C('ambientColor').multiplyScalar(pick(opts, 'ambientIntensity'));

  const fogUniforms = THREE.UniformsLib && THREE.UniformsLib.fog ? THREE.UniformsLib.fog : {};
  const uniforms = THREE.UniformsUtils.merge([
    fogUniforms,
    {
      snow_color: { value: C('snowColor') },
      shadow_tint: { value: C('shadowTint') },
      wrap_amount: { value: pick(opts, 'wrapAmount') },
      glint_color: { value: C('glintColor') },
      glint_density: { value: pick(opts, 'glintDensity') },
      glint_size: { value: pick(opts, 'glintSize') },
      glint_intensity: { value: pick(opts, 'glintIntensity') },
      glint_sharpness: { value: pick(opts, 'glintSharpness') },
      facet_spread: { value: pick(opts, 'facetSpread') },
      glint_fade_distance: { value: pick(opts, 'glintFadeDistance') },
      object_space_glints: { value: !!pick(opts, 'objectSpaceGlints') },
      twinkle_speed: { value: pick(opts, 'twinkleSpeed') },
      twinkle_depth: { value: pick(opts, 'twinkleDepth') },
      rim_color: { value: C('rimColor') },
      rim_brightness: { value: pick(opts, 'rimBrightness') },
      rim_power: { value: pick(opts, 'rimPower') },
      light_dir: { value: setDir(THREE, pick(opts, 'lightDir'), new THREE.Vector3(0, 1, 0)) },
      light_color: { value: lightColor },
      ambient_color: { value: ambient },
      time: { value: 0 },
    },
  ]);

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: SNOW_VERT,
    fragmentShader: SNOW_FRAG,
    fog: !!pick(opts, 'fog'),
  });
  const side = pick(opts, 'side');
  if (side !== null && side !== undefined) material.side = side;
  material.name = pick(opts, 'name');
  material.userData.isSnowSparkle = true;
  // Scratch objects for updateSnowSparkleMaterial (the module imports nothing, so they are made here).
  material.userData.snowSparkle = {
    tmpA: new THREE.Vector3(),
    tmpB: new THREE.Vector3(),
    tmpColor: new THREE.Color(),
  };
  return material;
}

/**
 * Per-frame helper. Sets the clock and (optionally) the directional light.
 *   timeSeconds : elapsed seconds (e.g. clock.getElapsedTime())
 *   light       : optional. A THREE.DirectionalLight (direction = position -> target, colour and
 *                 intensity are copied), or a THREE.Vector3 / [x, y, z] that points TOWARD the light.
 * Returns the material for chaining. Safe to call with a non-snow material (does nothing).
 */
export function updateSnowSparkleMaterial(material, timeSeconds, light) {
  const m = material;
  if (!m || !m.uniforms || !m.uniforms.time || !m.userData || !m.userData.snowSparkle) return m;
  const u = m.uniforms;
  if (typeof timeSeconds === 'number' && isFinite(timeSeconds)) u.time.value = timeSeconds;
  if (light) {
    const s = m.userData.snowSparkle;
    if (light.isDirectionalLight) {
      light.getWorldPosition(s.tmpA);
      if (light.target && light.target.getWorldPosition) light.target.getWorldPosition(s.tmpB);
      else s.tmpB.set(0, 0, 0);
      s.tmpA.sub(s.tmpB);
      if (s.tmpA.lengthSq() < 1e-8) s.tmpA.set(0, 1, 0);
      u.light_dir.value.copy(s.tmpA).normalize();
      u.light_color.value.copy(light.color).multiplyScalar(light.intensity);
    } else if (Array.isArray(light)) {
      u.light_dir.value.set(light[0], light[1], light[2]);
      if (u.light_dir.value.lengthSq() < 1e-8) u.light_dir.value.set(0, 1, 0);
      u.light_dir.value.normalize();
    } else if (light.isVector3) {
      u.light_dir.value.copy(light);
      if (u.light_dir.value.lengthSq() < 1e-8) u.light_dir.value.set(0, 1, 0);
      u.light_dir.value.normalize();
    }
  }
  return m;
}

/**
 * Dispose the material. It owns no textures or geometry, so this is just material.dispose();
 * dispose geometries separately as usual. Share one material across many meshes - the glint field
 * is driven by world position (or object position), not by per-mesh state.
 */
export function disposeSnowSparkleMaterial(material) {
  if (material && typeof material.dispose === 'function') material.dispose();
}
