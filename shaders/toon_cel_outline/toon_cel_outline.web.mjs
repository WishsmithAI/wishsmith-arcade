// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// MIT License - Wishsmith
// toon_cel_outline.web.mjs - Three.js (WebGL2) 3-band toon ramp + rim light + inverted-hull outline.
// Zero imports: pass the THREE namespace in as the first argument of every factory.
//
// Exports:
//   createToonMaterial(THREE, opts)          -> THREE.ShaderMaterial (toon surface)
//   createOutlineMaterial(THREE, opts)       -> THREE.ShaderMaterial (hull, BackSide)
//   createOutlineMesh(THREE, mesh, opts)     -> outline Mesh/SkinnedMesh child (or null)
//   applyToonToObject(THREE, root, opts)     -> { toonMaterials, outlines, meshes }
//   removeToonFromObject(THREE, root, opts)  -> restores original materials, removes outlines
//   updateToon(target, state)                -> light / time / ambient helper
//   updateLight(material, light, opts)       -> set the directional-light uniforms
//   disposeToon(target)                      -> dispose toon/outline materials + owned geometry
//   disposeOutlineMesh(outline)              -> dispose one outline mesh
//   TOON_DEFAULTS                            -> default option values
//
// Lighting model: the toon material does NOT use three's light uniforms. It reads one
// directional light direction/colour from its own uniforms (uLightDir, uLightColor), which
// updateLight()/updateToon() fill from a THREE.DirectionalLight (or a plain vector).
// It does not receive three shadow maps (documented caveat in README.md).
// Skinning is supported for both the toon pass and the outline pass. Morph targets and
// InstancedMesh are not (outline skips instanced meshes).

export const TOON_DEFAULTS = Object.freeze({
  color: 0xffffff,
  map: null,
  opacity: 1,
  transparent: false,
  side: null, // null = FrontSide
  band1: 0.12,
  band2: 0.62,
  smoothness: 0.015,
  midLevel: 0.55,
  shadowTint: 0x6b619e,
  specColor: 0xffffff,
  specSize: 0.04,
  specSmooth: 0.01,
  specStrength: 0.6,
  rimColor: 0xd9ebff,
  rimAmount: 0.62,
  rimSmooth: 0.05,
  rimStrength: 0.7,
  rimLightBias: 0.7,
  emissive: 0x000000,
  emissiveIntensity: 0,
  ambient: 0x000000,
  lightDir: [0.4, 0.8, 0.45], // direction pointing TOWARD the light, world space
  lightColor: 0xffffff,
  outlineColor: 0x0f0a1a,
  outlineWidth: 2.5, // CSS pixels
  outlineWobble: 0, // 0..1 hand-drawn boil amount
  smoothNormals: true,
});

// ---------------------------------------------------------------------------
// GLSL
// ---------------------------------------------------------------------------

const TOON_VERT = /* glsl */ `
#include <common>
#include <color_pars_vertex>
#include <skinning_pars_vertex>
varying vec3 vWorldNormal;
varying vec3 vWorldPos;
varying vec2 vUv;
void main() {
  vUv = uv;
  vec3 objectNormal = vec3( normal );
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  vec3 transformed = vec3( position );
  #include <skinning_vertex>
  #include <color_vertex>
  vec4 worldPos = modelMatrix * vec4( transformed, 1.0 );
  vWorldPos = worldPos.xyz;
  mat3 m3 = mat3( modelMatrix );
  vWorldNormal = normalize( transpose( inverse( m3 ) ) * objectNormal );
  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`;

const TOON_FRAG = /* glsl */ `
#include <common>
#include <color_pars_fragment>
uniform vec3 uColor;
uniform float uOpacity;
uniform sampler2D uMap;
uniform float uAlphaTest;
uniform vec3 uShadowTint;
uniform vec3 uLightDir;
uniform vec3 uLightColor;
uniform vec3 uAmbient;
uniform vec3 uEmissive;
uniform float uBand1;
uniform float uBand2;
uniform float uSmooth;
uniform float uMidLevel;
uniform vec3 uSpecColor;
uniform float uSpecSize;
uniform float uSpecSmooth;
uniform float uSpecStrength;
uniform vec3 uRimColor;
uniform float uRimAmount;
uniform float uRimSmooth;
uniform float uRimStrength;
uniform float uRimLightBias;
varying vec3 vWorldNormal;
varying vec3 vWorldPos;
varying vec2 vUv;
void main() {
  vec4 diffuseColor = vec4( uColor, uOpacity );
  #ifdef USE_TOON_MAP
    diffuseColor *= texture2D( uMap, vUv );
  #endif
  #include <color_fragment>
  if ( diffuseColor.a < uAlphaTest ) discard;

  vec3 N = normalize( vWorldNormal );
  #ifdef DOUBLE_SIDED
    if ( ! gl_FrontFacing ) N = -N;
  #endif
  vec3 L = normalize( uLightDir );
  vec3 V = normalize( cameraPosition - vWorldPos );

  float ndl = dot( N, L );
  float x = clamp( ndl, 0.0, 1.0 );
  float s1 = smoothstep( uBand1 - uSmooth, uBand1 + uSmooth, x );
  float s2 = smoothstep( uBand2 - uSmooth, uBand2 + uSmooth, x );
  float level = uMidLevel * s1 + ( 1.0 - uMidLevel ) * s2;
  vec3 ramp = mix( uShadowTint, vec3( 1.0 ), level );

  vec3 H = normalize( L + V );
  float sp = smoothstep( 1.0 - uSpecSize - uSpecSmooth, 1.0 - uSpecSize + uSpecSmooth, dot( N, H ) );
  sp *= step( 0.0, ndl ) * step( 0.0001, uSpecSize );

  float fres = 1.0 - clamp( dot( N, V ), 0.0, 1.0 );
  float litMask = mix( 1.0, smoothstep( -0.25, 0.35, ndl ), uRimLightBias );
  float rim = smoothstep( uRimAmount - uRimSmooth, uRimAmount + uRimSmooth, fres ) * litMask;

  vec3 col = diffuseColor.rgb * ( uAmbient + ramp * uLightColor );
  col += ( uSpecColor * sp * uSpecStrength + uRimColor * rim * uRimStrength ) * uLightColor;
  col += uEmissive;

  gl_FragColor = vec4( col, diffuseColor.a );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const HULL_VERT = /* glsl */ `
#include <common>
#include <skinning_pars_vertex>
uniform float uWidth;
uniform vec2 uResolution;
uniform float uTime;
uniform float uWobble;
uniform float uNormalSign;
#ifdef USE_OUTLINE_NORMAL
  attribute vec3 outlineNormal;
#endif
void main() {
  #ifdef USE_OUTLINE_NORMAL
    vec3 objectNormal = outlineNormal;
  #else
    vec3 objectNormal = vec3( normal );
  #endif
  objectNormal *= uNormalSign;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  vec3 transformed = vec3( position );
  #include <skinning_vertex>
  vec4 clip = projectionMatrix * modelViewMatrix * vec4( transformed, 1.0 );
  vec3 nView = normalize( normalMatrix * objectNormal );
  vec2 pd = ( projectionMatrix * vec4( nView, 0.0 ) ).xy * uResolution;
  float len = length( pd );
  if ( len > 0.00001 ) {
    float wob = 1.0 + uWobble * sin( uTime * 9.0 + dot( position, vec3( 12.9898, 78.233, 37.719 ) ) );
    clip.xy += ( pd / len ) * ( uWidth * wob * 2.0 / uResolution ) * clip.w;
  }
  gl_Position = clip;
}
`;

const HULL_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
void main() {
  gl_FragColor = vec4( uColor, uOpacity );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------

function pick(opts, key) {
  return opts && opts[key] !== undefined ? opts[key] : TOON_DEFAULTS[key];
}

function toColor(THREE, v, target) {
  const c = target || new THREE.Color();
  if (v && v.isColor) c.copy(v);
  else c.set(v);
  return c;
}

function toVec3(THREE, v, target) {
  const t = target || new THREE.Vector3();
  if (Array.isArray(v)) t.set(v[0], v[1], v[2]);
  else if (v && v.isVector3) t.copy(v);
  else t.set(0.4, 0.8, 0.45);
  if (t.lengthSq() < 1e-8) t.set(0, 1, 0);
  return t.normalize();
}

/**
 * Toon (cel) surface material.
 * opts: see TOON_DEFAULTS. Extra: skinning is automatic when used on a SkinnedMesh.
 * The returned ShaderMaterial exposes friendly setters via material.userData.toon:
 *   setLight(lightOrDir, opts), setAmbient(color), setTime(t)
 */
export function createToonMaterial(THREE, opts = {}) {
  const map = opts.map !== undefined ? opts.map : TOON_DEFAULTS.map;
  const uniforms = {
    uColor: { value: toColor(THREE, pick(opts, 'color')) },
    uOpacity: { value: pick(opts, 'opacity') },
    uMap: { value: map },
    uAlphaTest: { value: opts.alphaTest || 0 },
    uShadowTint: { value: toColor(THREE, pick(opts, 'shadowTint')) },
    uLightDir: { value: toVec3(THREE, pick(opts, 'lightDir')) },
    uLightColor: { value: toColor(THREE, pick(opts, 'lightColor')) },
    uAmbient: { value: toColor(THREE, pick(opts, 'ambient')) },
    uEmissive: {
      value: toColor(THREE, pick(opts, 'emissive')).multiplyScalar(pick(opts, 'emissiveIntensity')),
    },
    uBand1: { value: pick(opts, 'band1') },
    uBand2: { value: pick(opts, 'band2') },
    uSmooth: { value: pick(opts, 'smoothness') },
    uMidLevel: { value: pick(opts, 'midLevel') },
    uSpecColor: { value: toColor(THREE, pick(opts, 'specColor')) },
    uSpecSize: { value: pick(opts, 'specSize') },
    uSpecSmooth: { value: pick(opts, 'specSmooth') },
    uSpecStrength: { value: pick(opts, 'specStrength') },
    uRimColor: { value: toColor(THREE, pick(opts, 'rimColor')) },
    uRimAmount: { value: pick(opts, 'rimAmount') },
    uRimSmooth: { value: pick(opts, 'rimSmooth') },
    uRimStrength: { value: pick(opts, 'rimStrength') },
    uRimLightBias: { value: pick(opts, 'rimLightBias') },
  };
  const defines = {};
  if (map) defines.USE_TOON_MAP = '';
  const material = new THREE.ShaderMaterial({
    uniforms,
    defines,
    vertexShader: TOON_VERT,
    fragmentShader: TOON_FRAG,
    transparent: !!pick(opts, 'transparent'),
    vertexColors: !!opts.vertexColors,
  });
  const side = pick(opts, 'side');
  if (side !== null && side !== undefined) material.side = side;
  if (opts.name) material.name = opts.name;
  material.userData.isToon = true;
  material.userData.toon = {
    setLight: (light, o) => updateLight(material, light, o),
    setAmbient: (c) => {
      toColor(THREE, c, material.uniforms.uAmbient.value);
    },
    setTime: () => {},
  };
  return material;
}

/** Hull outline material (BackSide, unshaded, constant pixel width). */
export function createOutlineMaterial(THREE, opts = {}) {
  const useSmooth = !!opts.useOutlineNormalAttribute;
  const uniforms = {
    uColor: { value: toColor(THREE, pick(opts, 'outlineColor')) },
    uOpacity: { value: opts.outlineOpacity !== undefined ? opts.outlineOpacity : 1 },
    uWidth: { value: pick(opts, 'outlineWidth') }, // device px, scaled in onBeforeRender
    uResolution: { value: new THREE.Vector2(1280, 720) },
    uTime: { value: 0 },
    uWobble: { value: pick(opts, 'outlineWobble') },
    uNormalSign: { value: opts.normalSign !== undefined ? opts.normalSign : opts.inverted ? -1 : 1 },
  };
  const defines = {};
  if (useSmooth) defines.USE_OUTLINE_NORMAL = '';
  const material = new THREE.ShaderMaterial({
    uniforms,
    defines,
    vertexShader: HULL_VERT,
    fragmentShader: HULL_FRAG,
    side: opts.inverted ? THREE.FrontSide : THREE.BackSide,
    transparent: uniforms.uOpacity.value < 1,
    // push the hull slightly away from the camera so it never z-fights the toon surface
    // (happens on double-sided / inconsistently wound meshes)
    polygonOffset: true,
    polygonOffsetFactor: 2,
    polygonOffsetUnits: 4,
  });
  material.userData.isToonOutline = true;
  material.userData.cssWidth = uniforms.uWidth.value;
  return material;
}

/**
 * Angle-weighted smooth normals welded by position, plus winding diagnostics.
 * Returns { normals: BufferAttribute, volume, agree, disagree } where volume is the signed
 * volume of the triangle soup (negative = triangles wound inside-out) and agree/disagree count
 * triangles whose winding normal matches / opposes the geometry normal attribute.
 */
function analyzeGeometry(THREE, geometry) {
  const pos = geometry.getAttribute('position');
  const count = pos.count;
  geometry.computeBoundingSphere();
  const r = geometry.boundingSphere ? geometry.boundingSphere.radius : 1;
  const q = 1 / Math.max(r * 1e-4, 1e-7);
  const keyToSlot = new Map();
  const slotOf = new Int32Array(count);
  let slots = 0;
  for (let i = 0; i < count; i++) {
    const k =
      Math.round(pos.getX(i) * q) + '_' + Math.round(pos.getY(i) * q) + '_' + Math.round(pos.getZ(i) * q);
    let s = keyToSlot.get(k);
    if (s === undefined) {
      s = slots++;
      keyToSlot.set(k, s);
    }
    slotOf[i] = s;
  }
  const acc = new Float32Array(slots * 3);
  const ctr = new THREE.Vector3();
  if (geometry.boundingBox === null) geometry.computeBoundingBox();
  geometry.boundingBox.getCenter(ctr);
  let volume = 0;
  let agree = 0;
  let disagree = 0;
  const nAttr = geometry.getAttribute('normal');
  const index = geometry.getIndex();
  const triCount = index ? index.count / 3 : count / 3;
  const p0 = new THREE.Vector3();
  const p1 = new THREE.Vector3();
  const p2 = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const fn = new THREE.Vector3();
  const corner = [p0, p1, p2];
  for (let t = 0; t < triCount; t++) {
    const ids = [
      index ? index.getX(t * 3) : t * 3,
      index ? index.getX(t * 3 + 1) : t * 3 + 1,
      index ? index.getX(t * 3 + 2) : t * 3 + 2,
    ];
    p0.fromBufferAttribute(pos, ids[0]);
    p1.fromBufferAttribute(pos, ids[1]);
    p2.fromBufferAttribute(pos, ids[2]);
    e1.subVectors(p1, p0);
    e2.subVectors(p2, p0);
    fn.crossVectors(e1, e2);
    // signed volume about the bbox centre (negative = triangles wound inside-out)
    volume += ((p0.x - ctr.x) * fn.x + (p0.y - ctr.y) * fn.y + (p0.z - ctr.z) * fn.z) / 6;
    if (fn.lengthSq() < 1e-20) continue; // degenerate
    fn.normalize();
    if (nAttr) {
      const d = fn.x * nAttr.getX(ids[0]) + fn.y * nAttr.getY(ids[0]) + fn.z * nAttr.getZ(ids[0]);
      if (d >= 0) agree++;
      else disagree++;
    }
    for (let k = 0; k < 3; k++) {
      // angle weighting: each corner contributes its face normal scaled by the corner angle
      e1.subVectors(corner[(k + 1) % 3], corner[k]).normalize();
      e2.subVectors(corner[(k + 2) % 3], corner[k]).normalize();
      const w = Math.acos(Math.min(1, Math.max(-1, e1.dot(e2))));
      const sl = slotOf[ids[k]] * 3;
      acc[sl] += fn.x * w;
      acc[sl + 1] += fn.y * w;
      acc[sl + 2] += fn.z * w;
    }
  }
  const out = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const s = slotOf[i] * 3;
    let x = acc[s];
    let y = acc[s + 1];
    let z = acc[s + 2];
    const l = Math.hypot(x, y, z) || 1;
    out[i * 3] = x / l;
    out[i * 3 + 1] = y / l;
    out[i * 3 + 2] = z / l;
  }
  return { normals: new THREE.BufferAttribute(out, 3), volume, agree, disagree };
}

/**
 * Create an inverted-hull outline for `mesh` and add it as a child of `mesh`.
 * - Regular Mesh and SkinnedMesh are supported (the skinned hull shares the skeleton).
 * - InstancedMesh / BatchedMesh are not supported: returns null.
 * - Morph targets are ignored by the hull.
 * opts: outlineColor, outlineWidth (CSS px), outlineWobble, smoothNormals, outlineOpacity,
 *       inverted (true|false to override the automatic inside-out-winding detection).
 */
export function createOutlineMesh(THREE, mesh, opts = {}) {
  if (!mesh || !mesh.isMesh || mesh.isInstancedMesh || mesh.isBatchedMesh) return null;
  if (!mesh.geometry || !mesh.geometry.getAttribute('position')) return null;
  const wantSmooth = pick(opts, 'smoothNormals') !== false;
  let geometry = mesh.geometry;
  let ownsGeometry = false;
  const info = analyzeGeometry(THREE, mesh.geometry);
  // Some generated assets are wound inside-out (and drawn DoubleSide). Detect that from the
  // signed volume so the hull still lands on the far side. opts.inverted = true|false overrides.
  const bb = mesh.geometry.boundingBox;
  const boxVol = bb ? Math.max((bb.max.x - bb.min.x) * (bb.max.y - bb.min.y) * (bb.max.z - bb.min.z), 1e-12) : 1;
  let inverted = info.volume < -0.02 * boxVol;
  if (opts.inverted === true || opts.inverted === false) inverted = opts.inverted;
  let normalSign = inverted ? -1 : 1;
  if (wantSmooth) {
    geometry = mesh.geometry.clone();
    geometry.setAttribute('outlineNormal', info.normals);
    ownsGeometry = true;
  } else {
    // attribute normals: outward iff (they agree with the winding) === (winding is outward)
    normalSign = (info.agree >= info.disagree) === !inverted ? 1 : -1;
  }
  const material = createOutlineMaterial(THREE, { ...opts, useOutlineNormalAttribute: wantSmooth, inverted, normalSign });
  let outline;
  if (mesh.isSkinnedMesh) {
    outline = new THREE.SkinnedMesh(geometry, material);
    outline.bindMode = mesh.bindMode;
    outline.bind(mesh.skeleton, mesh.bindMatrix);
  } else {
    outline = new THREE.Mesh(geometry, material);
  }
  outline.name = (mesh.name || 'mesh') + '_outline';
  outline.frustumCulled = mesh.frustumCulled;
  outline.castShadow = false;
  outline.receiveShadow = false;
  outline.renderOrder = mesh.renderOrder;
  outline.userData.isToonOutline = true;
  outline.userData.ownsGeometry = ownsGeometry;
  outline.userData.invertedWinding = inverted;
  const px = new THREE.Vector2();
  outline.onBeforeRender = function (renderer) {
    renderer.getDrawingBufferSize(px);
    const u = material.uniforms;
    u.uResolution.value.copy(px);
    u.uWidth.value = material.userData.cssWidth * renderer.getPixelRatio();
  };
  mesh.add(outline);
  return outline;
}

function eachMaterial(obj, fn) {
  if (!obj) return;
  if (obj.isMaterial) {
    fn(obj);
    return;
  }
  const visit = (o) => {
    if (!o.isMesh) return;
    const m = o.material;
    if (Array.isArray(m)) m.forEach((x) => x && fn(x));
    else if (m) fn(m);
  };
  if (obj.traverse) obj.traverse(visit);
  else visit(obj);
}

/**
 * Swap every mesh material under `root` for a toon material (keeping color/map/opacity/side)
 * and add outlines. opts: all TOON_DEFAULTS keys plus
 *   outline: true|false (default true), outlineTransparent: false (skip see-through materials),
 *   light: THREE.DirectionalLight (applied immediately), keepOriginal: true,
 *   onlyMesh: (mesh) => boolean filter, noOutlineNames: [substring,...]
 * Returns { toonMaterials, outlines, meshes }.
 */
export function applyToonToObject(THREE, root, opts = {}) {
  const result = { toonMaterials: [], outlines: [], meshes: [] };
  if (!root) return result;
  const cache = new Map();
  const wantOutline = opts.outline !== false;
  const targets = [];
  root.traverse((o) => {
    if (!o.isMesh || o.userData.isToonOutline) return;
    if (opts.onlyMesh && !opts.onlyMesh(o)) return;
    if (o.children.some((c) => c.userData && c.userData.isToonOutline)) return; // already toon-ified
    targets.push(o);
  });

  const convert = (src) => {
    if (!src) return src;
    if (src.userData && src.userData.isToon) return src;
    let t = cache.get(src);
    if (!t) {
      const o = { ...opts };
      if (src.color && src.color.isColor) o.color = src.color;
      o.map = src.map || null;
      o.opacity = src.opacity !== undefined ? src.opacity : 1;
      o.transparent = !!src.transparent;
      o.alphaTest = src.alphaTest || 0;
      o.vertexColors = !!src.vertexColors;
      o.side = src.side !== undefined ? src.side : null;
      if (src.emissive && src.emissive.isColor) {
        o.emissive = src.emissive;
        o.emissiveIntensity = src.emissiveIntensity !== undefined ? src.emissiveIntensity : 1;
      }
      o.name = src.name;
      t = createToonMaterial(THREE, o);
      cache.set(src, t);
      result.toonMaterials.push(t);
    }
    return t;
  };

  for (const mesh of targets) {
    const orig = mesh.material;
    if (opts.keepOriginal !== false && !mesh.userData.toonOriginalMaterial) {
      mesh.userData.toonOriginalMaterial = orig;
    }
    mesh.material = Array.isArray(orig) ? orig.map(convert) : convert(orig);
    result.meshes.push(mesh);
    if (wantOutline && !(mesh.userData && mesh.userData.noOutline)) {
      const srcMats = Array.isArray(orig) ? orig : [orig];
      const seeThrough = srcMats.some((m) => m && (m.transparent || m.opacity < 1) && !m.alphaTest);
      const skipByName = (opts.noOutlineNames || []).some((n) => (mesh.name || '').indexOf(n) >= 0);
      if (!skipByName && (!seeThrough || opts.outlineTransparent)) {
        const ol = createOutlineMesh(THREE, mesh, opts);
        if (ol) result.outlines.push(ol);
      }
    }
  }
  if (opts.light) updateToon(root, { light: opts.light, ambient: opts.ambient });
  return result;
}

/** Undo applyToonToObject: restore materials, remove + dispose outlines. */
export function removeToonFromObject(THREE, root, opts = {}) {
  if (!root) return;
  const outlines = [];
  root.traverse((o) => {
    if (o.userData && o.userData.isToonOutline) outlines.push(o);
  });
  for (const ol of outlines) disposeOutlineMesh(ol);
  root.traverse((o) => {
    if (o.isMesh && o.userData && o.userData.toonOriginalMaterial) {
      eachMaterial(o.material, (m) => {
        if (m.userData && m.userData.isToon) m.dispose();
      });
      o.material = o.userData.toonOriginalMaterial;
      delete o.userData.toonOriginalMaterial;
    }
  });
}

/**
 * Set the directional light uniforms of a toon material.
 * `light` may be a THREE.DirectionalLight (direction = position - target.position, colour
 * = light.color * clamp(intensity / 2, 0, 1.5)), a Vector3 / [x,y,z] direction toward the
 * light, or { direction, color, intensity }.
 */
export function updateLight(material, light, opts = {}) {
  if (!material || !material.uniforms || !material.uniforms.uLightDir) return material;
  const u = material.uniforms;
  if (!light) return material;
  if (light.isDirectionalLight) {
    light.updateWorldMatrix(true, false);
    const target = light.target;
    if (target) target.updateWorldMatrix(true, false);
    const e = light.matrixWorld.elements;
    let dx = e[12];
    let dy = e[13];
    let dz = e[14];
    if (target) {
      const t = target.matrixWorld.elements;
      dx -= t[12];
      dy -= t[13];
      dz -= t[14];
    }
    const l = Math.hypot(dx, dy, dz) || 1;
    u.uLightDir.value.set(dx / l, dy / l, dz / l);
    const k = Math.min(Math.max((opts.intensityScale !== undefined ? opts.intensityScale : 0.5) * light.intensity, 0), 1.5);
    u.uLightColor.value.copy(light.color).multiplyScalar(k);
    return material;
  }
  const V = u.uLightDir.value;
  if (Array.isArray(light)) {
    V.set(light[0], light[1], light[2]);
  } else if (light.isVector3) {
    V.copy(light);
  } else if (light.direction) {
    const d = light.direction;
    if (Array.isArray(d)) V.set(d[0], d[1], d[2]);
    else V.set(d.x, d.y, d.z);
    if (light.color !== undefined) {
      const c = light.color;
      if (c && c.isColor) u.uLightColor.value.copy(c);
      else u.uLightColor.value.set(c);
      if (light.intensity !== undefined) u.uLightColor.value.multiplyScalar(light.intensity);
    }
  }
  if (V.lengthSq() < 1e-8) V.set(0, 1, 0);
  V.normalize();
  return material;
}

/**
 * Per-frame helper. `target` = toon material, outline material, Mesh, or any Object3D root.
 * `state` may be:
 *   a number                       -> time in seconds (drives outline wobble)
 *   a THREE.DirectionalLight / Vector3 / array -> light
 *   { light, time, ambient, outlineColor, outlineWidth, wobble, intensityScale }
 */
export function updateToon(target, state) {
  if (!target) return;
  let light = null;
  let time;
  let extra = {};
  if (typeof state === 'number') {
    time = state;
  } else if (state && (state.isDirectionalLight || state.isVector3 || Array.isArray(state))) {
    light = state;
  } else if (state && typeof state === 'object') {
    light = state.light || (state.direction ? state : null);
    time = state.time;
    extra = state;
  }
  eachMaterial(target, (m) => {
    if (!m.uniforms) return;
    if (m.userData && m.userData.isToon) {
      if (light) updateLight(m, light, extra);
      if (extra.ambient !== undefined && m.uniforms.uAmbient) {
        const a = extra.ambient;
        if (a && a.isColor) m.uniforms.uAmbient.value.copy(a);
        else m.uniforms.uAmbient.value.set(a);
      }
      if (extra.shadowTint !== undefined) {
        const a = extra.shadowTint;
        if (a && a.isColor) m.uniforms.uShadowTint.value.copy(a);
        else m.uniforms.uShadowTint.value.set(a);
      }
    } else if (m.userData && m.userData.isToonOutline) {
      if (time !== undefined) m.uniforms.uTime.value = time;
      if (extra.outlineColor !== undefined) {
        const a = extra.outlineColor;
        if (a && a.isColor) m.uniforms.uColor.value.copy(a);
        else m.uniforms.uColor.value.set(a);
      }
      if (extra.outlineWidth !== undefined) m.userData.cssWidth = extra.outlineWidth;
      if (extra.wobble !== undefined) m.uniforms.uWobble.value = extra.wobble;
    }
  });
  // Outline meshes are children, so eachMaterial() on a root already reaches them.
}

/** Dispose one outline mesh (removes it from its parent; frees its material and owned geometry). */
export function disposeOutlineMesh(outline) {
  if (!outline) return;
  if (outline.parent) outline.parent.remove(outline);
  if (outline.material && outline.material.dispose) outline.material.dispose();
  if (outline.userData && outline.userData.ownsGeometry && outline.geometry) outline.geometry.dispose();
}

/**
 * Dispose toon/outline materials (and owned outline geometry) under a material, mesh or root.
 * Textures are NOT disposed (they are shared with the original materials).
 */
export function disposeToon(target) {
  if (!target) return;
  if (target.isMaterial) {
    target.dispose();
    return;
  }
  const outlines = [];
  const toons = [];
  const visit = (o) => {
    if (o.userData && o.userData.isToonOutline && o.isMesh) outlines.push(o);
    else if (o.isMesh) {
      eachMaterial(o, (m) => {
        if (m.userData && m.userData.isToon) toons.push(m);
      });
    }
  };
  if (target.traverse) target.traverse(visit);
  else visit(target);
  for (const ol of outlines) disposeOutlineMesh(ol);
  for (const m of toons) m.dispose();
}
