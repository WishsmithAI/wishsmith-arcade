// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Wishsmith Toybox Juice — Wave 9 Visual Polish Helper (MIT License)
 * Zero-dependency Three.js ESM (pass THREE namespace in).
 * Upgrades renderer tone mapping, adds a warm back/rim DirectionalLight,
 * and provides a pooled additive GLSL billboard VFX burst system + floating sparkle motes.
 */

const BURST_VERT = /* glsl */ `
uniform vec2 uSize;
uniform float uBillboard;
varying vec2 vUv;

void main() {
  vUv = uv;
  if (uBillboard > 0.5) {
    vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    vec2 s = vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz)) * uSize;
    mv.xy += position.xy * s;
    gl_Position = projectionMatrix * mv;
  } else {
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position * vec3(uSize, 1.0), 1.0);
  }
}
`;

const BURST_FRAG = /* glsl */ `
#define TAU 6.28318530718
#define PI 3.14159265359

uniform int uMode;
uniform float uProgress;
uniform float uIntensity;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform float uRayCount;
uniform float uSpin;
varying vec2 vUv;

float easeOutExpo(float x) {
  return x >= 1.0 ? 1.0 : 1.0 - pow(2.0, -10.0 * x);
}

float easeOutCubic(float x) {
  float f = 1.0 - x;
  return 1.0 - f * f * f;
}

vec2 rot2(vec2 p, float a) {
  float c = cos(a);
  float s = sin(a);
  return vec2(c * p.x - s * p.y, s * p.x + c * p.y);
}

vec2 evalRing(vec2 p, float t, float e, float fade) {
  float r = length(p);
  float radius = mix(0.08, 0.88, e);
  float halfW = mix(0.085, 0.022, t);
  float d = abs(r - radius);
  float ring = 1.0 - smoothstep(halfW * 0.4, halfW, d);
  float halo = exp(-d * d / (halfW * halfW * 5.0 + 0.0001)) * 0.42;
  float echoD = abs(r - radius * 0.7);
  float echo = (1.0 - smoothstep(halfW * 0.2, halfW * 0.8, echoD)) * 0.4 * (1.0 - e);
  float m = (ring + halo + echo) * fade;
  float heat = clamp(1.0 - d / (halfW + 0.001), 0.0, 1.0) * 0.85;
  return vec2(clamp(m, 0.0, 1.0), heat);
}

vec2 evalStarburst(vec2 p, float t, float e, float fade) {
  float r = length(p);
  float ang = atan(p.y, p.x) + uSpin * TAU * t;
  float rays = pow(0.5 + 0.5 * cos(ang * uRayCount), 8.0);
  float subRays = pow(0.5 + 0.5 * cos(ang * uRayCount * 2.0 + PI), 14.0) * 0.48;
  float reach = mix(0.16, 0.96, e);
  float taper = clamp(1.0 - r / reach, 0.0, 1.0);
  float subTaper = clamp(1.0 - r / (reach * 0.58), 0.0, 1.0);
  float core = exp(-r * r * mix(65.0, 15.0, e)) * (1.0 - t);
  float m = (max(rays * taper, subRays * subTaper) + core) * fade;
  float heat = clamp(core * 1.25 + taper * 0.45, 0.0, 1.0);
  return vec2(clamp(m, 0.0, 1.0), heat);
}

vec2 evalCoinSparkle(vec2 p, float t, float e, float fade) {
  vec2 pr = rot2(p, uSpin * TAU * t);
  float r = length(p);
  float reach = mix(0.22, 0.92, e);
  float hz = exp(-abs(pr.y) * 44.0) * (1.0 - smoothstep(0.0, reach, abs(pr.x)));
  float vt = exp(-abs(pr.x) * 44.0) * (1.0 - smoothstep(0.0, reach, abs(pr.y)));
  vec2 pd = rot2(pr, PI * 0.25);
  float d1 = exp(-abs(pd.y) * 68.0) * (1.0 - smoothstep(0.0, reach * 0.55, abs(pd.x)));
  float d2 = exp(-abs(pd.x) * 68.0) * (1.0 - smoothstep(0.0, reach * 0.55, abs(pd.y)));
  float core = exp(-r * r * 72.0) * (1.0 - t * 0.7);
  float ringD = abs(r - mix(0.12, 0.78, e));
  float ring = exp(-ringD * ringD * 180.0) * 0.55 * (1.0 - t);
  float m = (max(max(hz, vt), max(d1, d2) * 0.7) + core + ring) * fade;
  float heat = clamp(core + max(hz, vt) * 0.65, 0.0, 1.0);
  return vec2(clamp(m, 0.0, 1.0), heat);
}

void main() {
  float t = clamp(uProgress, 0.0, 1.0);
  float e = uMode == 2 ? easeOutCubic(t) : easeOutExpo(t);
  float fade = pow(1.0 - t, 1.35);
  vec2 p = vUv * 2.0 - 1.0;

  vec2 res;
  if (uMode == 0) res = evalRing(p, t, e, fade);
  else if (uMode == 1) res = evalStarburst(p, t, e, fade);
  else res = evalCoinSparkle(p, t, e, fade);

  float edge = 1.0 - smoothstep(0.86, 1.0, max(abs(p.x), abs(p.y)));
  float alpha = res.x * edge;
  if (alpha < 0.004) discard;
  vec3 col = mix(uColorA, uColorB, res.y) * uIntensity;
  gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
  #include <colorspace_fragment>
}
`;

const MOTE_VERT = /* glsl */ `
attribute float aPhase;
attribute float aScale;
uniform float uTime;
uniform float uPointScale;
varying float vAlpha;

void main() {
  vec3 pos = position;
  pos.y += sin(uTime * 0.85 + aPhase) * 0.35;
  pos.x += cos(uTime * 0.55 + aPhase * 1.7) * 0.25;
  pos.z += sin(uTime * 0.48 + aPhase * 2.3) * 0.25;

  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  float twinkle = 0.45 + 0.55 * sin(uTime * 2.2 + aPhase * 4.1);
  vAlpha = twinkle * 0.42;
  gl_PointSize = clamp((aScale * uPointScale) / max(-mv.z, 1.0), 1.5, 14.0);
  gl_Position = projectionMatrix * mv;
}
`;

const MOTE_FRAG = /* glsl */ `
uniform vec3 uColor;
varying float vAlpha;

void main() {
  vec2 d = gl_PointCoord - vec2(0.5);
  float r2 = dot(d, d);
  if (r2 > 0.25) discard;
  float glow = exp(-r2 * 18.0);
  gl_FragColor = vec4(uColor, glow * vAlpha);
  #include <colorspace_fragment>
}
`;

function writePos(pos, out) {
  if (!pos) {
    out.x = 0;
    out.y = 0;
    out.z = 0;
    return;
  }
  if (Array.isArray(pos)) {
    out.x = Number(pos[0]) || 0;
    out.y = Number(pos[1]) || 0;
    out.z = Number(pos[2]) || 0;
    return;
  }
  out.x = Number(pos.x) || 0;
  out.y = Number(pos.y) || 0;
  out.z = Number(pos.z) || 0;
}

function clampPositive(val, fallback) {
  return typeof val === 'number' && Number.isFinite(val) && val > 0 ? val : fallback;
}

function createBurstMaterial(THREE) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uMode: { value: 0 },
      uProgress: { value: 0 },
      uIntensity: { value: 2.0 },
      uColorA: { value: new THREE.Color(0x38d6ff) },
      uColorB: { value: new THREE.Color(0xffffff) },
      uRayCount: { value: 6.0 },
      uSpin: { value: 0.22 },
      uSize: { value: new THREE.Vector2(1, 1) },
      uBillboard: { value: 1.0 },
    },
    vertexShader: BURST_VERT,
    fragmentShader: BURST_FRAG,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
    fog: false,
    lights: false,
  });
}

function createFloatingMotes(THREE, scene, opts) {
  const count = Math.max(8, Math.min(96, Math.round(clampPositive(opts.moteCount, 32))));
  const radius = clampPositive(opts.moteRadius, 14);
  const height = clampPositive(opts.moteHeight, 6);

  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const scales = new Float32Array(count);

  // Deterministic pseudo-random layout so motes frame the playfield cleanly
  for (let i = 0; i < count; i++) {
    const t = i / count;
    const h1 = Math.sin(i * 12.9898 + 1.23) * 43758.5453;
    const h2 = Math.sin(i * 78.233 + 4.56) * 24634.6345;
    const f1 = h1 - Math.floor(h1);
    const f2 = h2 - Math.floor(h2);
    const angle = t * Math.PI * 2 + f1 * 0.8;
    const dist = (0.25 + 0.75 * f2) * radius;
    positions[i * 3] = Math.cos(angle) * dist;
    positions[i * 3 + 1] = 0.6 + f1 * height;
    positions[i * 3 + 2] = Math.sin(angle) * dist;
    phases[i] = f1 * Math.PI * 2;
    scales[i] = 0.7 + f2 * 0.9;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geometry.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));

  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPointScale: { value: 48.0 },
      uColor: { value: new THREE.Color(opts.moteColor !== undefined ? opts.moteColor : 0xfff3c4) },
    },
    vertexShader: MOTE_VERT,
    fragmentShader: MOTE_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    fog: false,
    lights: false,
  });

  const points = new THREE.Points(geometry, material);
  points.name = 'Wave9SparkleMotes';
  points.frustumCulled = false;
  points.renderOrder = 5;
  if (scene) scene.add(points);

  return { points, geometry, material };
}

/**
 * Attaches Wave 9 visual polish to a Three.js scene/renderer/camera:
 * - Upgrades renderer toneMapping to ACESFilmicToneMapping (exposure default 1.06)
 * - Adds a warm back/rim DirectionalLight (intensity 0.55)
 * - Creates a fixed-size pooled additive GLSL billboard burst system (rings, 6-point starbursts, coin sparkles)
 * - Optionally adds subtle floating sparkle motes (opts.motes !== false)
 */
export function attachWave9Juice(THREE, scene, renderer, camera, opts = {}) {
  if (!THREE) {
    throw new Error('attachWave9Juice requires THREE namespace');
  }
  const o = opts || {};

  if (renderer) {
    if (THREE.ACESFilmicToneMapping !== undefined) {
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
    }
    renderer.toneMappingExposure = clampPositive(o.exposure, 1.06);
  }

  let rimLight = null;
  if (scene && typeof THREE.DirectionalLight === 'function') {
    const rimColor = o.rimColor !== undefined ? o.rimColor : 0xffe4b5;
    const rimIntensity = typeof o.rimIntensity === 'number' && Number.isFinite(o.rimIntensity)
      ? o.rimIntensity
      : 0.55;
    rimLight = new THREE.DirectionalLight(rimColor, rimIntensity);
    rimLight.name = 'Wave9RimLight';
    rimLight.position.set(-9, 10, -14);
    rimLight.castShadow = false;
    scene.add(rimLight);
  }

  const poolSize = Math.max(4, Math.min(64, Math.round(clampPositive(o.poolSize, 24))));
  const quadGeo = new THREE.PlaneGeometry(1, 1);
  const slots = new Array(poolSize);

  for (let i = 0; i < poolSize; i++) {
    const mat = createBurstMaterial(THREE);
    const mesh = new THREE.Mesh(quadGeo, mat);
    mesh.name = 'Wave9VfxBurst';
    mesh.visible = false;
    mesh.frustumCulled = false;
    mesh.renderOrder = 12;
    if (scene) scene.add(mesh);
    slots[i] = {
      mesh,
      mat,
      active: false,
      age: 0,
      duration: 0.5,
      serial: 0,
    };
  }

  const motes = o.motes !== false ? createFloatingMotes(THREE, scene, o) : null;

  let serial = 0;
  let activeCount = 0;
  let internalElapsed = 0;
  let disposed = false;
  const tmpPos = { x: 0, y: 0, z: 0 };

  function acquireSlot() {
    let oldest = slots[0];
    for (let i = 0; i < poolSize; i++) {
      const s = slots[i];
      if (!s.active) return s;
      if (s.serial < oldest.serial) oldest = s;
    }
    return oldest;
  }

  function spawnBurst(mode, pos, colorA, colorB, scale, duration, rayCount, spin, intensity) {
    if (disposed) return null;
    const s = acquireSlot();
    if (!s.active) activeCount++;

    writePos(pos, tmpPos);
    s.mesh.position.set(tmpPos.x, tmpPos.y, tmpPos.z);
    s.mesh.visible = true;

    const u = s.mat.uniforms;
    u.uMode.value = mode;
    u.uProgress.value = 0;
    u.uColorA.value.set(colorA);
    u.uColorB.value.set(colorB);
    u.uIntensity.value = intensity;
    u.uRayCount.value = rayCount;
    u.uSpin.value = spin;
    u.uBillboard.value = 1.0;

    const sz = clampPositive(scale, 1.0);
    u.uSize.value.set(sz, sz);

    s.age = 0;
    s.duration = clampPositive(duration, 0.5);
    s.serial = ++serial;
    s.active = true;
    return s.mesh;
  }

  function burstRing(pos, color = 0x38d6ff, scale = 1) {
    const s = clampPositive(scale, 1) * 2.2;
    return spawnBurst(0, pos, color, 0xffffff, s, 0.48, 6.0, 0.0, 2.0);
  }

  function burstStar(pos, color = 0xff9e1f, scale = 1) {
    const s = clampPositive(scale, 1) * 2.0;
    return spawnBurst(1, pos, color, 0xfff8dc, s, 0.52, 6.0, 0.25, 2.2);
  }

  function burstCoin(pos) {
    spawnBurst(2, pos, 0xffd24a, 0xffffff, 1.65, 0.45, 6.0, 0.35, 2.3);
    return spawnBurst(0, pos, 0xffe066, 0xffffff, 1.35, 0.34, 6.0, 0.0, 1.7);
  }

  function update(dt = 0.016, elapsed = undefined) {
    if (disposed) return;
    const step = typeof dt === 'number' && Number.isFinite(dt) && dt > 0 ? dt : 0;
    internalElapsed += step;
    const tNow = typeof elapsed === 'number' && Number.isFinite(elapsed) ? elapsed : internalElapsed;

    if (motes) {
      motes.material.uniforms.uTime.value = tNow;
    }

    if (activeCount === 0 || step <= 0) return;

    for (let i = 0; i < poolSize; i++) {
      const s = slots[i];
      if (!s.active) continue;
      s.age += step;
      if (s.age >= s.duration) {
        s.active = false;
        s.mesh.visible = false;
        s.mat.uniforms.uProgress.value = 1;
        activeCount--;
        continue;
      }
      s.mat.uniforms.uProgress.value = s.age / s.duration;
    }
  }

  function dispose() {
    if (disposed) return;
    disposed = true;

    if (rimLight) {
      if (rimLight.parent) rimLight.parent.remove(rimLight);
      if (typeof rimLight.dispose === 'function') rimLight.dispose();
      rimLight = null;
    }

    for (let i = 0; i < poolSize; i++) {
      const s = slots[i];
      if (s.mesh.parent) s.mesh.parent.remove(s.mesh);
      s.mat.dispose();
      s.active = false;
    }
    quadGeo.dispose();

    if (motes) {
      if (motes.points.parent) motes.points.parent.remove(motes.points);
      motes.geometry.dispose();
      motes.material.dispose();
    }

    activeCount = 0;
  }

  // Keep camera reference acknowledged if future view-dependent hooks are added
  void camera;

  return {
    burstRing,
    burstStar,
    burstCoin,
    update,
    dispose,
  };
}
