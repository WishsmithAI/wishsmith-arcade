// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// MIT License - Wishsmith
// stylized_wind_foliage.web.mjs
//
// Zero-import Three.js (WebGL2) companion of stylized_wind_foliage.gdshader.
// THREE is always passed in as the first argument.
//
//   createFoliageMaterial(THREE, opts)        -> MeshStandardMaterial with wind + translucency
//   applyWindToMaterial(THREE, material, opts)-> patch an existing lit material (keeps PBR + shadows)
//   createFoliageDepthMaterials(THREE, mat)   -> { depth, distance } swaying shadow casters
//   attachFoliageShadows(target, opts)        -> sets castShadow + customDepthMaterial/customDistanceMaterial
//   updateWind(target, timeSeconds)           -> call once per frame
//   setWindParams(target, params)             -> change any parameter live
//   setGust(target, {direction, speed, wavelength, strength, sharpness})
//   triggerGustBurst(target, {amount, duration})
//   createBladeGeometry(THREE, opts), createGrassBlades(THREE, opts) -> ready-made InstancedMesh meadow
//   disposeFoliageMaterial(material), disposeFoliage(target)
//
// "target" may be a material, a mesh / group (traversed), a wind state, or an array of those.
// Works on Mesh, InstancedMesh (instanceMatrix) and anything using the standard vertex chunks.

const TAU = Math.PI * 2;
const SLOT = Symbol.for('wishsmith.stylized_wind_foliage');
const PATCH_VERSION = 'wf1';

// ---------------------------------------------------------------------------
// Parameter table. One row per parameter:
//   key (JS option), u (uniform name), t (type), d (default), s (stage: v vertex, f fragment)
// ---------------------------------------------------------------------------
const MASK_MODES = { height: 0, color: 1, vertexcolor: 1, uv: 2, attribute: 3, windmask: 3 };

export const FOLIAGE_PARAMS = [
  // bend mask
  { key: 'maskMode', u: 'uWfMaskMode', t: 'mask', d: 'height', s: 'v' },
  { key: 'maskInvert', u: 'uWfMaskInvert', t: 'b', d: false, s: 'v' },
  { key: 'bendHeight', u: 'uWfBendHeight', t: 'f', d: 2.0, s: 'v' },
  { key: 'heightOffset', u: 'uWfHeightOffset', t: 'f', d: 0.0, s: 'v' },
  { key: 'bendStart', u: 'uWfBendStart', t: 'f', d: 0.0, s: 'v' },
  { key: 'bendPower', u: 'uWfBendPower', t: 'f', d: 1.6, s: 'v' },
  { key: 'droop', u: 'uWfDroop', t: 'f', d: 0.7, s: 'v' },
  // wind
  { key: 'windDirection', u: 'uWfWindDir', t: 'v2', d: [1, 0.25], s: 'v' },
  { key: 'windStrength', u: 'uWfWindStrength', t: 'f', d: 1.0, s: 'v' },
  { key: 'phaseRandom', u: 'uWfPhaseRandom', t: 'f', d: 1.0, s: 'v' },
  { key: 'lean', u: 'uWfLean', t: 'f', d: 0.04, s: 'v' },
  { key: 'swayAmplitude', u: 'uWfSwayAmp', t: 'f', d: 0.05, s: 'v' },
  { key: 'swaySpeed', u: 'uWfSwaySpeed', t: 'f', d: 1.1, s: 'v' },
  { key: 'swayPhaseScale', u: 'uWfSwayPhase', t: 'f', d: 0.25, s: 'v' },
  { key: 'flutterAmplitude', u: 'uWfFlutterAmp', t: 'f', d: 0.012, s: 'v' },
  { key: 'flutterSpeed', u: 'uWfFlutterSpeed', t: 'f', d: 7.5, s: 'v' },
  { key: 'flutterScale', u: 'uWfFlutterScale', t: 'f', d: 4.0, s: 'v' },
  // gust wave
  { key: 'gustDirection', u: 'uWfGustDir', t: 'v2', d: [1, 0.25], s: 'v' },
  { key: 'gustSpeed', u: 'uWfGustSpeed', t: 'f', d: 4.5, s: 'v' },
  { key: 'gustWavelength', u: 'uWfGustWavelength', t: 'f', d: 22.0, s: 'v' },
  { key: 'gustStrength', u: 'uWfGustStrength', t: 'f', d: 0.22, s: 'v' },
  { key: 'gustSharpness', u: 'uWfGustSharp', t: 'f', d: 2.5, s: 'v' },
  { key: 'gustFlutterBoost', u: 'uWfGustFlutter', t: 'f', d: 2.5, s: 'v' },
  { key: 'gustTint', u: 'uWfGustTint', t: 'f', d: 0.3, s: 'f' },
  { key: 'gustColor', u: 'uWfGustColor', t: 'c', d: 0xfff299, s: 'f' },
  // surface gradient
  { key: 'gradientAmount', u: 'uWfGradient', t: 'f', d: 0.0, s: 'f' },
  { key: 'baseTint', u: 'uWfBaseTint', t: 'c', d: 0x386b1f, s: 'f' },
  { key: 'tipTint', u: 'uWfTipTint', t: 'c', d: 0xc7f261, s: 'f' },
  { key: 'tintVariation', u: 'uWfTintVar', t: 'f', d: 0.12, s: 'f' },
  // translucency
  { key: 'wrap', u: 'uWfWrap', t: 'f', d: 0.35, s: 'f' },
  { key: 'sssColor', u: 'uWfSssColor', t: 'c', d: 0x8cf233, s: 'f' },
  { key: 'sssStrength', u: 'uWfSssStrength', t: 'f', d: 1.4, s: 'f' },
  { key: 'sssPower', u: 'uWfSssPower', t: 'f', d: 3.0, s: 'f' },
  { key: 'sssDistortion', u: 'uWfSssDistortion', t: 'f', d: 0.35, s: 'f' },
  { key: 'sssTipBias', u: 'uWfSssTip', t: 'f', d: 0.0, s: 'f' },
];

const PARAM_BY_KEY = new Map(FOLIAGE_PARAMS.map((p) => [p.key, p]));

export const FOLIAGE_PRESETS = {
  grass: {
    maskMode: 'uv', bendHeight: 1.0, bendStart: 0.0, bendPower: 1.7, droop: 0.7,
    lean: 0.08, swayAmplitude: 0.09, swaySpeed: 1.7, swayPhaseScale: 0.3,
    flutterAmplitude: 0.016, flutterSpeed: 9.0, flutterScale: 6.0,
    gustSpeed: 5.0, gustWavelength: 18.0, gustStrength: 0.4, gustSharpness: 2.2,
    gradientAmount: 1.0, baseTint: 0x2f5d1a, tipTint: 0xbdf05a, tintVariation: 0.2,
    wrap: 0.3, sssStrength: 1.8, sssPower: 2.6, sssTipBias: 0.75,
  },
  tree: {
    maskMode: 'height', bendHeight: 6.0, bendStart: 0.35, bendPower: 1.8, droop: 0.4,
    lean: 0.008, swayAmplitude: 0.018, swaySpeed: 0.8, swayPhaseScale: 0.12,
    flutterAmplitude: 0.006, flutterSpeed: 8.0, flutterScale: 3.0,
    gustSpeed: 5.5, gustWavelength: 30.0, gustStrength: 0.07, gustSharpness: 2.0,
    gradientAmount: 0.0, tintVariation: 0.1, wrap: 0.4, sssStrength: 1.5, sssPower: 3.0,
  },
  bush: {
    maskMode: 'height', bendHeight: 1.6, bendStart: 0.1, bendPower: 1.5, droop: 0.5,
    lean: 0.02, swayAmplitude: 0.035, swaySpeed: 1.2, flutterAmplitude: 0.014,
    flutterSpeed: 9.0, flutterScale: 5.0, gustStrength: 0.14, gustWavelength: 20.0,
    tintVariation: 0.14, wrap: 0.4, sssStrength: 1.3,
  },
  flower: {
    maskMode: 'height', bendHeight: 0.7, bendStart: 0.1, bendPower: 1.4, droop: 0.8,
    lean: 0.06, swayAmplitude: 0.08, swaySpeed: 1.9, flutterAmplitude: 0.02,
    flutterSpeed: 10.0, gustStrength: 0.3, gustWavelength: 16.0, tintVariation: 0.2,
    wrap: 0.35, sssStrength: 1.6,
  },
};

// ---------------------------------------------------------------------------
// GLSL (WebGL2 / GLSL ES 3.00 through three's chunk system)
// ---------------------------------------------------------------------------
function glslType(t) {
  if (t === 'v2') return 'vec2';
  if (t === 'c') return 'vec3';
  return 'float';
}

function uniformDecls(stage) {
  return FOLIAGE_PARAMS.filter((p) => p.s === stage)
    .map((p) => 'uniform ' + glslType(p.t) + ' ' + p.u + ';')
    .join('\n');
}

const GLSL_HASH_AND_DIR = `
float wfHash( vec2 p ) {
	return fract( sin( dot( p, vec2( 12.37, 78.91 ) ) ) * 14375.3167 );
}
vec2 wfSafeDir( vec2 d ) {
	float l = length( d );
	return ( l < 0.0001 ) ? vec2( 1.0, 0.0 ) : d / l;
}
`;

// Mirrors wind_offset() in the .gdshader. Returns a WORLD space displacement.
const GLSL_WIND_FN = `
vec3 wfWindOffset( float t, vec3 wpos, vec3 lpos, float mask, float hVertex, float refH, float rnd, out float gustOut ) {
	vec2 wd = wfSafeDir( uWfWindDir );
	vec2 gd = wfSafeDir( uWfGustDir );
	vec2 wperp = vec2( - wd.y, wd.x );
	vec2 gperp = vec2( - gd.y, gd.x );
	float ph = rnd * 6.28318530718 * uWfPhaseRandom;

	float alongPhase = dot( wpos.xz, wd ) * uWfSwayPhase;
	float s1 = sin( t * uWfSwaySpeed + ph + alongPhase );
	float s2 = sin( t * uWfSwaySpeed * 0.73 + ph * 1.9 + 1.3 );
	float primAlong = uWfLean + s1 * uWfSwayAmp;
	float primAcross = s2 * uWfSwayAmp * 0.45;

	float wl = max( uWfGustWavelength, 0.01 );
	float gx = dot( wpos.xz, gd );
	float gz = dot( wpos.xz, gperp );
	float lateral = 0.5 + 0.5 * sin( gz / ( wl * 1.7 ) + t * 0.31 );
	float gphase = ( gx - t * uWfGustSpeed ) / wl + lateral * 0.35;
	float crest = pow( 0.5 + 0.5 * sin( 6.28318530718 * gphase ), max( uWfGustSharp, 0.01 ) );
	float envelope = 0.6 + 0.4 * sin( 6.28318530718 * ( gx - t * uWfGustSpeed ) / ( wl * 3.1 ) + 0.8 );
	float gust = crest * ( 0.7 + 0.3 * lateral ) * envelope;
	gustOut = clamp( gust, 0.0, 1.0 );
	float swirl = sin( 6.28318530718 * gphase + ph ) * 0.2;

	vec2 off = wd * primAlong + wperp * primAcross;
	off += gd * ( gust * uWfGustStrength ) + gperp * ( gust * uWfGustStrength * swirl );
	off *= mask * refH;

	float fp = t * uWfFlutterSpeed + ( lpos.x + lpos.z * 1.3 + lpos.y * 0.7 ) * uWfFlutterScale + ph * 3.1;
	float f1 = sin( fp );
	float f2 = sin( fp * 1.37 + 2.1 );
	float fl = uWfFlutterAmp * ( 1.0 + gust * uWfGustFlutter ) * mask * refH;
	vec2 foff = ( wd * f1 + wperp * f2 ) * fl;

	float d = length( off );
	float hv = max( hVertex, 0.05 * refH );
	float drop = min( d * d / ( 2.0 * hv ), d * 0.9 ) * uWfDroop;

	vec3 result = vec3( off.x + foff.x, f2 * fl * 0.5 - drop, off.y + foff.y );
	return result * uWfWindStrength;
}
`;

function vertexHead(withVaryings) {
  return [
    '// --- stylized_wind_foliage (vertex) ---',
    'uniform float uWfTime;',
    uniformDecls('v'),
    'attribute float windMask;',
    withVaryings ? 'varying float vWfMask;\nvarying float vWfGust;\nvarying float vWfRand;' : '',
    GLSL_HASH_AND_DIR,
    GLSL_WIND_FN,
  ].join('\n');
}

function vertexBody(withVaryings) {
  return `
{
	vec3 wfPivot = modelMatrix[ 3 ].xyz;
	mat3 wfM = mat3( modelMatrix );
	vec4 wfLocal = vec4( transformed, 1.0 );
	#ifdef USE_INSTANCING
		wfM = wfM * mat3( instanceMatrix );
		wfLocal = instanceMatrix * wfLocal;
		wfPivot = ( modelMatrix * vec4( instanceMatrix[ 3 ].xyz, 1.0 ) ).xyz;
	#endif
	vec3 wfWorld = ( modelMatrix * wfLocal ).xyz;
	float wfScaleY = length( wfM[ 1 ] );
	float wfRaw = ( position.y + uWfHeightOffset ) / max( uWfBendHeight, 0.0001 );
	if ( uWfMaskMode > 0.5 && uWfMaskMode < 1.5 ) {
		#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
			wfRaw = color.r;
		#endif
	} else if ( uWfMaskMode > 1.5 && uWfMaskMode < 2.5 ) {
		wfRaw = uv.y;
	} else if ( uWfMaskMode > 2.5 ) {
		wfRaw = windMask;
	}
	if ( uWfMaskInvert > 0.5 ) wfRaw = 1.0 - wfRaw;
	wfRaw = clamp( wfRaw, 0.0, 1.0 );
	float wfMask = clamp( ( wfRaw - uWfBendStart ) / max( 1.0 - uWfBendStart, 0.0001 ), 0.0, 1.0 );
	wfMask = pow( wfMask, max( uWfBendPower, 0.05 ) );
	float wfRnd = wfHash( wfPivot.xz + wfPivot.y * 0.37 );
	float wfRef = uWfBendHeight * wfScaleY;
	float wfGustOut = 0.0;
	vec3 wfOff = wfWindOffset( uWfTime, wfWorld, transformed, wfMask, wfRaw * wfRef, wfRef, wfRnd, wfGustOut );
	transformed += inverse( wfM ) * wfOff;
${withVaryings ? '\tvWfMask = wfRaw;\n\tvWfGust = wfGustOut * wfMask * clamp( uWfWindStrength, 0.0, 1.0 );\n\tvWfRand = wfRnd;' : ''}
}
`;
}

function fragmentHead(translucency) {
  const lines = [
    '// --- stylized_wind_foliage (fragment) ---',
    uniformDecls('f'),
    'varying float vWfMask;',
    'varying float vWfGust;',
    'varying float vWfRand;',
  ];
  if (translucency) {
    lines.push(`
vec3 wfFoliageLight( const in IncidentLight dl, const in vec3 N, const in vec3 V, const in vec3 albedo ) {
	float ndl = dot( N, dl.direction );
	float wrapped = saturate( ( ndl + uWfWrap ) / ( 1.0 + uWfWrap ) );
	float extra = max( wrapped - saturate( ndl ), 0.0 );
	vec3 H = normalize( dl.direction + N * uWfSssDistortion );
	float vdh = pow( saturate( dot( V, - H ) ), max( uWfSssPower, 0.01 ) );
	float behind = 1.0 - smoothstep( - 0.25, 0.35, ndl );
	float thin = mix( 1.0, 0.25 + 0.75 * vWfMask, uWfSssTip );
	vec3 sss = uWfSssColor * albedo * ( vdh * behind * uWfSssStrength * thin );
	return dl.color * RECIPROCAL_PI * ( albedo * extra + sss );
}`);
  }
  return lines.join('\n');
}

const GLSL_COLOR_TAIL = `
{
	vec3 wfTint = mix( vec3( 1.0 ), mix( uWfBaseTint, uWfTipTint, vWfMask ), uWfGradient );
	float wfShade = 1.0 + ( vWfRand - 0.5 ) * 2.0 * uWfTintVar;
	diffuseColor.rgb *= wfTint * wfShade;
	diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * uWfGustColor * 1.4, clamp( vWfGust * uWfGustTint, 0.0, 1.0 ) );
}
`;

const RE_DIRECT_CALL =
  'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';

function includeToken(name) {
  return '#include <' + name + '>';
}

// replace the first "#include <name>" with fn(token); returns [newSource, found]
function patchInclude(src, name, fn) {
  const token = includeToken(name);
  const idx = src.indexOf(token);
  if (idx < 0) return [src, false];
  return [src.slice(0, idx) + fn(token) + src.slice(idx + token.length), true];
}

// Patches a shader object in place. Returns a report of what was injected.
function injectWind(THREE, shader, state, opts) {
  const report = { vertex: false, fragment: false, sss: 'none', uniforms: 0 };
  for (const name of Object.keys(state.uniforms)) {
    shader.uniforms[name] = state.uniforms[name];
    report.uniforms++;
  }

  // ---- vertex
  const withVaryings = !opts.depthOnly;
  let vs = shader.vertexShader;
  let ok1;
  let ok2;
  [vs, ok1] = patchInclude(vs, 'common', (t) => t + '\n' + vertexHead(withVaryings));
  [vs, ok2] = patchInclude(vs, 'begin_vertex', (t) => t + '\n' + vertexBody(withVaryings));
  if (ok1 && ok2) {
    shader.vertexShader = vs;
    report.vertex = true;
  }
  if (opts.depthOnly) return report;
  if (!report.vertex) return report; // varyings would be unwritten; leave the fragment alone

  // ---- fragment
  let fs = shader.fragmentShader;
  let okA;
  let okB;
  [fs, okA] = patchInclude(fs, 'common', (t) => t + '\n' + fragmentHead(opts.translucency));
  [fs, okB] = patchInclude(fs, 'color_fragment', (t) => t + '\n' + GLSL_COLOR_TAIL);
  if (okA && okB) {
    report.fragment = true;
    if (opts.translucency) {
      const chunk = THREE && THREE.ShaderChunk && THREE.ShaderChunk.lights_fragment_begin;
      if (chunk && chunk.indexOf(RE_DIRECT_CALL) >= 0 && fs.indexOf(includeToken('lights_fragment_begin')) >= 0) {
        const extra = '\n\t\treflectedLight.directDiffuse += wfFoliageLight( directLight, geometryNormal, geometryViewDir, diffuseColor.rgb );';
        const patched = chunk.split(RE_DIRECT_CALL).join(RE_DIRECT_CALL + extra);
        [fs] = patchInclude(fs, 'lights_fragment_begin', () => patched);
        report.sss = 'per-light';
      }
    }
    shader.fragmentShader = fs;
  }
  return report;
}

// ---------------------------------------------------------------------------
// Wind state (the uniform set shared by a material and its shadow materials)
// ---------------------------------------------------------------------------
function toXZ(v) {
  if (Array.isArray(v)) return [Number(v[0]), Number(v[1])];
  if (typeof v === 'number') return [Math.cos(v), Math.sin(v)]; // angle in radians about +Y
  if (v && typeof v === 'object') {
    const x = v.x !== undefined ? v.x : 0;
    const z = v.z !== undefined ? v.z : v.y !== undefined ? v.y : 0;
    return [Number(x), Number(z)];
  }
  throw new TypeError('wind direction must be [x, z], {x, z} or an angle in radians');
}

function writeParam(state, def, value) {
  const u = state.uniforms[def.u];
  switch (def.t) {
    case 'f': {
      const n = Number(value);
      if (!Number.isFinite(n)) throw new TypeError('foliage parameter "' + def.key + '" must be a finite number');
      u.value = n;
      if (def.key === 'gustStrength') state.gustBase = n;
      break;
    }
    case 'b':
      u.value = value ? 1 : 0;
      break;
    case 'mask': {
      let n;
      if (typeof value === 'string') {
        n = MASK_MODES[value.toLowerCase().replace(/[^a-z]/g, '')];
        if (n === undefined) throw new TypeError('unknown maskMode "' + value + '" (height | color | uv | attribute)');
      } else {
        n = Number(value);
      }
      u.value = n;
      break;
    }
    case 'v2': {
      const xz = toXZ(value);
      u.value.set(xz[0], xz[1]);
      break;
    }
    case 'c':
      if (Array.isArray(value)) u.value.setRGB(value[0], value[1], value[2]);
      else u.value.set(value);
      break;
    default:
      break;
  }
  state.params[def.key] = value;
}

function isState(o) {
  return !!(o && o.isWindState === true);
}

export function createWindState(THREE, opts = {}) {
  const preset = opts.preset !== undefined && opts.preset !== null ? opts.preset : null;
  if (preset !== null && !FOLIAGE_PRESETS[preset]) {
    throw new Error('unknown foliage preset "' + preset + '" (' + Object.keys(FOLIAGE_PRESETS).join(', ') + ')');
  }
  const state = {
    isWindState: true,
    THREE,
    uniforms: { uWfTime: { value: 0 } },
    params: {},
    time: 0,
    gustBase: 0,
    burst: null,
  };
  for (const p of FOLIAGE_PARAMS) {
    let initial = 0;
    if (p.t === 'v2') initial = new THREE.Vector2();
    else if (p.t === 'c') initial = new THREE.Color();
    state.uniforms[p.u] = { value: initial };
  }
  const merged = {};
  for (const p of FOLIAGE_PARAMS) merged[p.key] = p.d;
  if (preset) Object.assign(merged, FOLIAGE_PRESETS[preset]);
  for (const k of Object.keys(opts)) if (PARAM_BY_KEY.has(k) && opts[k] !== undefined) merged[k] = opts[k];
  for (const p of FOLIAGE_PARAMS) writeParam(state, p, merged[p.key]);
  return state;
}

function getSlot(material) {
  return material ? material[SLOT] : undefined;
}

export function getFoliageInfo(material) {
  return getSlot(material) || null;
}

function collectStates(target, out) {
  if (target === null || target === undefined) return out;
  if (Array.isArray(target) || target instanceof Set) {
    for (const t of target) collectStates(t, out);
    return out;
  }
  if (isState(target)) {
    out.add(target);
    return out;
  }
  const slot = getSlot(target);
  if (slot) {
    out.add(slot.state);
    return out;
  }
  if (typeof target.traverse === 'function') {
    target.traverse((o) => {
      if (o.material) collectStates(o.material, out);
    });
    return out;
  }
  if (target.material) collectStates(target.material, out);
  return out;
}

export function setWindParams(target, params) {
  const states = collectStates(target, new Set());
  for (const state of states) {
    for (const k of Object.keys(params || {})) {
      const def = PARAM_BY_KEY.get(k);
      if (def && params[k] !== undefined) writeParam(state, def, params[k]);
    }
  }
  return states.size;
}

export function setGust(target, g = {}) {
  const p = {};
  if (g.direction !== undefined) p.gustDirection = g.direction;
  if (g.speed !== undefined) p.gustSpeed = g.speed;
  if (g.wavelength !== undefined) p.gustWavelength = g.wavelength;
  if (g.strength !== undefined) p.gustStrength = g.strength;
  if (g.sharpness !== undefined) p.gustSharpness = g.sharpness;
  return setWindParams(target, p);
}

// A short, smooth extra gust on top of gustStrength (starts at the next updateWind time).
export function triggerGustBurst(target, burst = {}) {
  const amount = burst.amount !== undefined ? Number(burst.amount) : 0.5;
  const duration = Math.max(0.05, burst.duration !== undefined ? Number(burst.duration) : 2.5);
  const states = collectStates(target, new Set());
  for (const state of states) state.burst = { start: null, amount, duration };
  return states.size;
}

export function updateWind(target, timeSeconds) {
  const t = Number(timeSeconds);
  if (!Number.isFinite(t)) throw new TypeError('updateWind: timeSeconds must be a finite number');
  const states = collectStates(target, new Set());
  for (const state of states) {
    state.time = t;
    state.uniforms.uWfTime.value = t;
    const b = state.burst;
    let gust = state.gustBase;
    if (b) {
      if (b.start === null) b.start = t;
      const u = (t - b.start) / b.duration;
      if (u >= 1 || u < 0) {
        state.burst = null;
      } else {
        const s = Math.sin(Math.PI * u);
        gust += b.amount * s * s;
      }
    }
    state.uniforms.uWfGustStrength.value = gust;
  }
  return states.size;
}

// ---------------------------------------------------------------------------
// Material patching
// ---------------------------------------------------------------------------
function makeDepthMaterials(THREE, state, source) {
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  const distance = new THREE.MeshDistanceMaterial();
  for (const m of [depth, distance]) {
    m.side = source.side;
    if (source.map) m.map = source.map;
    if (source.alphaMap) m.alphaMap = source.alphaMap;
    m.alphaTest = source.alphaTest || 0;
    m.onBeforeCompile = (shader) => {
      injectWind(THREE, shader, state, { depthOnly: true, translucency: false });
    };
    m.customProgramCacheKey = () => PATCH_VERSION + '-depth';
    Object.defineProperty(m, SLOT, {
      value: { state, role: m.isMeshDistanceMaterial ? 'distance' : 'depth' },
      enumerable: false, configurable: true, writable: true,
    });
  }
  return { depth, distance };
}

export function applyWindToMaterial(THREE, material, opts = {}) {
  if (!material || material.isMaterial !== true) {
    throw new TypeError('applyWindToMaterial: expected a THREE.Material');
  }
  const existing = getSlot(material);
  if (existing) {
    setWindParams(existing.state, opts);
    return material;
  }
  let state;
  if (opts.windState) {
    state = opts.windState;
    setWindParams(state, opts);
  } else {
    state = createWindState(THREE, opts);
  }
  const translucency = opts.translucency !== false;

  const wantsColorMask = state.uniforms.uWfMaskMode.value === 1;
  if (wantsColorMask && !material.vertexColors) {
    material.vertexColors = true;
  }

  const prev = material.onBeforeCompile;
  const slot = {
    state,
    translucency,
    patch: { vertex: false, fragment: false, sss: 'none', uniforms: 0 },
    depthMaterial: null,
    distanceMaterial: null,
    role: 'main',
  };
  Object.defineProperty(material, SLOT, { value: slot, enumerable: false, configurable: true, writable: true });

  material.onBeforeCompile = function (shader, renderer) {
    if (typeof prev === 'function') prev.call(this, shader, renderer);
    slot.patch = injectWind(THREE, shader, state, { depthOnly: false, translucency });
  };
  material.customProgramCacheKey = function () {
    return PATCH_VERSION + '-' + (translucency ? 't' : 'n');
  };
  const depths = makeDepthMaterials(THREE, state, material);
  slot.depthMaterial = depths.depth;
  slot.distanceMaterial = depths.distance;
  material.needsUpdate = true;
  return material;
}

export function createFoliageDepthMaterials(THREE, material) {
  const slot = getSlot(material);
  if (!slot) throw new Error('createFoliageDepthMaterials: material has no wind patch (use applyWindToMaterial first)');
  // Refresh the alpha-test related state, then return the pair.
  for (const m of [slot.depthMaterial, slot.distanceMaterial]) {
    m.side = material.side;
    m.map = material.map || null;
    m.alphaMap = material.alphaMap || null;
    m.alphaTest = material.alphaTest || 0;
    m.needsUpdate = true;
  }
  return { depth: slot.depthMaterial, distance: slot.distanceMaterial };
}

// Makes shadows sway too: sets castShadow/receiveShadow and the custom depth materials.
export function attachFoliageShadows(target, opts = {}) {
  const cast = opts.cast !== false;
  const receive = opts.receive !== false;
  let count = 0;
  const visit = (o) => {
    const mat = Array.isArray(o.material) ? o.material[0] : o.material;
    const slot = getSlot(mat);
    if (!slot || !(o.isMesh || o.isInstancedMesh)) return;
    o.castShadow = cast;
    o.receiveShadow = receive;
    if (cast) {
      o.customDepthMaterial = slot.depthMaterial;
      o.customDistanceMaterial = slot.distanceMaterial;
    } else {
      o.customDepthMaterial = undefined;
      o.customDistanceMaterial = undefined;
    }
    count++;
  };
  if (target && typeof target.traverse === 'function') target.traverse(visit);
  else if (Array.isArray(target)) for (const o of target) attachFoliageShadows(o, opts);
  else if (target) visit(target);
  return count;
}

export function createFoliageMaterial(THREE, opts = {}) {
  const hasAlphaTex = !!(opts.map || opts.alphaMap);
  const Cls = opts.materialClass || THREE.MeshStandardMaterial;
  const params = {
    color: opts.color !== undefined ? opts.color : 0xffffff,
    side: opts.side !== undefined ? opts.side : THREE.DoubleSide,
    alphaTest: opts.alphaTest !== undefined ? opts.alphaTest : hasAlphaTex ? 0.5 : 0,
    transparent: !!opts.transparent,
  };
  if (Cls === THREE.MeshStandardMaterial || Cls === THREE.MeshPhysicalMaterial) {
    params.roughness = opts.roughness !== undefined ? opts.roughness : 0.85;
    params.metalness = opts.metalness !== undefined ? opts.metalness : 0.0;
  }
  for (const k of ['map', 'alphaMap', 'normalMap', 'emissive', 'emissiveIntensity', 'flatShading', 'envMapIntensity', 'vertexColors']) {
    if (opts[k] !== undefined) params[k] = opts[k];
  }
  const material = new Cls(params);
  return applyWindToMaterial(THREE, material, opts);
}

// ---------------------------------------------------------------------------
// Grass blades demo asset
// ---------------------------------------------------------------------------
// Unit-height blade. uv.y = 0 at the root and 1 at the tip (feeds maskMode 'uv').
export function createBladeGeometry(THREE, opts = {}) {
  const segments = Math.max(1, Math.floor(opts.segments !== undefined ? opts.segments : 4));
  const width = opts.width !== undefined ? opts.width : 0.06;
  const curve = opts.curve !== undefined ? opts.curve : 0.18;
  const pos = [];
  const nor = [];
  const uvs = [];
  const idx = [];
  for (let i = 0; i < segments; i++) {
    const v = i / segments;
    const w = width * (1 - Math.pow(v, 1.5) * 0.85) * 0.5;
    const z = curve * v * v;
    const slope = 2 * curve * v;
    for (const side of [-1, 1]) {
      pos.push(side * w, v, z);
      const n = new THREE.Vector3(side * 0.45, slope, 1).normalize();
      nor.push(n.x, n.y, n.z);
      uvs.push(side < 0 ? 0 : 1, v);
    }
  }
  // tip
  pos.push(0, 1, curve);
  const tn = new THREE.Vector3(0, 2 * curve, 1).normalize();
  nor.push(tn.x, tn.y, tn.z);
  uvs.push(0.5, 1);
  for (let i = 0; i < segments - 1; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    idx.push(a, b, c, b, d, c);
  }
  const last = (segments - 1) * 2;
  idx.push(last, last + 1, segments * 2);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}

function makeRng(seed) {
  let s = (Math.floor(seed) >>> 0) || 0x9e3779b9;
  return function rng() {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

function range2(v, fallback) {
  if (Array.isArray(v)) return [Number(v[0]), Number(v[1] !== undefined ? v[1] : v[0])];
  if (typeof v === 'number') return [v, v];
  return fallback;
}

export function createGrassBlades(THREE, opts = {}) {
  const count = Math.max(1, Math.floor(opts.count !== undefined ? opts.count : 20000));
  let areaW = 40;
  let areaD = 40;
  if (typeof opts.area === 'number') { areaW = opts.area; areaD = opts.area; }
  else if (opts.area) {
    areaW = opts.area.width !== undefined ? opts.area.width : areaW;
    areaD = opts.area.depth !== undefined ? opts.area.depth : areaD;
  }
  const center = opts.center || [0, 0, 0];
  const hRange = range2(opts.height, [0.45, 0.95]);
  const wScale = range2(opts.widthScale, [0.8, 1.35]);
  const rng = makeRng(opts.seed !== undefined ? opts.seed : 1);
  const heightAt = typeof opts.heightAt === 'function' ? opts.heightAt : null;
  const maskAt = typeof opts.maskAt === 'function' ? opts.maskAt : null;
  const tiltMax = opts.tilt !== undefined ? opts.tilt : 0.12;

  const geometry = opts.geometry || createBladeGeometry(THREE, opts);
  let material = opts.materialInstance || null;
  if (!material) {
    material = createFoliageMaterial(THREE, Object.assign({ preset: 'grass', roughness: 0.8 }, opts.material || {}));
  } else if (!getSlot(material)) {
    applyWindToMaterial(THREE, material, Object.assign({ preset: 'grass' }, opts.material || {}));
  }

  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.name = opts.name || 'GrassBlades';
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const zero = new THREE.Matrix4().makeScale(0, 0, 0);

  const cols = Math.max(1, Math.ceil(Math.sqrt((count * areaW) / areaD)));
  const rows = Math.max(1, Math.ceil(count / cols));
  let hidden = 0;
  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < count; i++) {
    let x;
    let z;
    let placed = false;
    if (maskAt) {
      for (let tries = 0; tries < 8 && !placed; tries++) {
        x = (rng() - 0.5) * areaW;
        z = (rng() - 0.5) * areaD;
        if (rng() < maskAt(center[0] + x, center[2] + z)) placed = true;
      }
    } else {
      const cx = i % cols;
      const cz = Math.floor(i / cols);
      x = ((cx + rng()) / cols - 0.5) * areaW;
      z = ((cz + rng()) / rows - 0.5) * areaD;
      placed = true;
    }
    if (!placed) {
      mesh.setMatrixAt(i, zero);
      hidden++;
      continue;
    }
    const wx = center[0] + x;
    const wz = center[2] + z;
    const y = center[1] + (heightAt ? heightAt(wx, wz) : 0);
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    p.set(wx, y, wz);
    e.set((rng() - 0.5) * 2 * tiltMax, rng() * TAU, (rng() - 0.5) * 2 * tiltMax, 'YXZ');
    q.setFromEuler(e);
    const h = hRange[0] + rng() * (hRange[1] - hRange[0]);
    const w = wScale[0] + rng() * (wScale[1] - wScale[0]);
    s.set(w, h, w);
    m4.compose(p, q, s);
    mesh.setMatrixAt(i, m4);
  }
  mesh.instanceMatrix.needsUpdate = true;
  mesh.frustumCulled = opts.frustumCulled === true; // wind moves tips outside the static bounds
  mesh.receiveShadow = opts.receiveShadow !== false;
  mesh.castShadow = false;
  if (opts.castShadow === true) attachFoliageShadows(mesh, { cast: true, receive: mesh.receiveShadow });
  else attachFoliageShadows(mesh, { cast: false, receive: mesh.receiveShadow });

  mesh.userData.foliage = {
    kind: 'grass',
    count,
    hidden,
    area: { width: areaW, depth: areaD },
    center: center.slice(),
    height: hRange,
    groundMin: Number.isFinite(minY) ? minY : center[1],
    groundMax: Number.isFinite(maxY) ? maxY : center[1],
  };
  return mesh;
}

// ---------------------------------------------------------------------------
// Dispose helpers
// ---------------------------------------------------------------------------
export function disposeFoliageMaterial(material, opts = {}) {
  if (Array.isArray(material)) {
    for (const m of material) disposeFoliageMaterial(m, opts);
    return;
  }
  if (!material) return;
  const slot = getSlot(material);
  if (slot) {
    if (slot.depthMaterial) slot.depthMaterial.dispose();
    if (slot.distanceMaterial) slot.distanceMaterial.dispose();
    slot.depthMaterial = null;
    slot.distanceMaterial = null;
  }
  if (opts.textures) {
    for (const k of ['map', 'alphaMap', 'normalMap']) {
      if (material[k] && typeof material[k].dispose === 'function') material[k].dispose();
    }
  }
  material.dispose();
}

export function disposeFoliage(target, opts = {}) {
  const disposeGeometry = opts.geometry !== false;
  const seenMat = new Set();
  const seenGeo = new Set();
  const visit = (o) => {
    if (o.customDepthMaterial) o.customDepthMaterial = undefined;
    if (o.customDistanceMaterial) o.customDistanceMaterial = undefined;
    if (o.material) {
      const list = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of list) {
        if (!seenMat.has(m)) {
          seenMat.add(m);
          disposeFoliageMaterial(m, opts);
        }
      }
    }
    if (disposeGeometry && o.geometry && !seenGeo.has(o.geometry)) {
      seenGeo.add(o.geometry);
      o.geometry.dispose();
    }
    if (o.isInstancedMesh && typeof o.dispose === 'function') o.dispose();
  };
  const run = (t) => {
    if (!t) return;
    if (Array.isArray(t)) { for (const x of t) run(x); return; }
    if (typeof t.traverse === 'function') t.traverse(visit);
    else if (t.isMaterial) disposeFoliageMaterial(t, opts);
  };
  run(target);
  return { materials: seenMat.size, geometries: seenGeo.size };
}
