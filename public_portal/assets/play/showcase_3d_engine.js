// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Wishsmith Console-Grade Three.js WebGL2 3D Engine: PBR studio scenes, stylized GLSL shaders, articulated 3D rigs, modal foley audio, and COEP-safe GLB pantry loader.

import * as THREE from '../vendor/three.module.js';
import { GLTFLoader } from '../vendor/GLTFLoader.js';

export { THREE, GLTFLoader };

// ============================================================================
// 1. Procedural Adaptive Synth & Modal Collision Foley Audio Engine
// ============================================================================

const PENTATONIC_HZ = [
  261.63, 293.66, 329.63, 392.0, 440.0,
  523.25, 587.33, 659.25, 783.99, 880.0,
  1046.5
];

const DORIAN_GROOVE = [
  [293.66, 146.83], [349.23, 0], [440.0, 146.83], [523.25, 0],
  [587.33, 196.0],  [523.25, 0], [440.0, 164.81], [329.63, 0],
  [293.66, 146.83], [440.0, 0],  [523.25, 174.61], [659.25, 0],
  [587.33, 196.0],  [440.0, 0],  [392.0, 164.81], [329.63, 0]
];

export function createAudioEngine() {
  let ctx = null;
  let masterGain = null;
  let compressor = null;
  let noiseBuffer = null;
  let enabled = false;
  let comfort = false;
  let grooveTimer = null;
  let grooveStep = 0;

  function targetGain() {
    // Strictly capped <= 0.14 (-18 LUFS target) and gentler in Comfort Mode.
    return comfort ? 0.085 : 0.135;
  }

  function ensureContext() {
    if (typeof window === 'undefined') return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        ctx = new AC();
        compressor = ctx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-20, ctx.currentTime);
        compressor.knee.setValueAtTime(16, ctx.currentTime);
        compressor.ratio.setValueAtTime(6, ctx.currentTime);
        compressor.attack.setValueAtTime(0.004, ctx.currentTime);
        compressor.release.setValueAtTime(0.18, ctx.currentTime);

        masterGain = ctx.createGain();
        masterGain.gain.setValueAtTime(targetGain(), ctx.currentTime);
        masterGain.connect(compressor);
        compressor.connect(ctx.destination);

        // Pre-build 0.6s white noise buffer for modal clacks, splashes, and whooshes
        const sr = ctx.sampleRate || 44100;
        const len = Math.floor(sr * 0.6);
        noiseBuffer = ctx.createBuffer(1, len, sr);
        const data = noiseBuffer.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = Math.random() * 2 - 1;
        }
      } catch (_) {
        return null;
      }
    }
    if (ctx && ctx.state === 'suspended') {
      try { if (ctx.state === 'suspended') Promise.resolve(ctx.resume()).catch(() => {}); } catch (_) {}
    }
    return ctx;
  }

  function scheduleTone(freq, endFreq, dur, type, peak, delay) {
    if (!enabled) return;
    const ac = ensureContext();
    if (!ac || !masterGain) return;
    const now = ac.currentTime + (delay || 0);
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(Math.max(40, freq), now);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
    }
    const safePeak = Math.min(0.65, Math.max(0.001, peak || 0.25));
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(safePeak, now + Math.min(0.014, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.03);
  }

  function scheduleNoise(dur, filterType, freqStart, freqEnd, q, peak, delay) {
    if (!enabled) return;
    const ac = ensureContext();
    if (!ac || !masterGain || !noiseBuffer) return;
    const now = ac.currentTime + (delay || 0);
    const src = ac.createBufferSource();
    src.buffer = noiseBuffer;
    const flt = ac.createBiquadFilter();
    flt.type = filterType || 'bandpass';
    flt.frequency.setValueAtTime(Math.max(80, freqStart), now);
    if (freqEnd && freqEnd !== freqStart) {
      flt.frequency.exponentialRampToValueAtTime(Math.max(80, freqEnd), now + dur);
    }
    flt.Q.setValueAtTime(q || 2.2, now);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(Math.min(0.55, peak || 0.2), now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(masterGain);
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  function startGroove() {
    if (grooveTimer || typeof window === 'undefined') return;
    grooveTimer = window.setInterval(() => {
      if (!enabled) return;
      const pair = DORIAN_GROOVE[grooveStep % DORIAN_GROOVE.length];
      grooveStep++;
      const lead = pair[0];
      const bass = pair[1];
      const padVol = comfort ? 0.09 : 0.14;
      scheduleTone(lead, lead, 0.36, 'sine', padVol, 0);
      scheduleTone(lead * 1.5, lead * 1.5, 0.22, 'triangle', padVol * 0.35, 0.01);
      if (bass > 0) {
        scheduleTone(bass, bass * 0.995, 0.44, 'triangle', padVol * 0.85, 0);
      }
    }, 340);
  }

  function stopGroove() {
    if (grooveTimer && typeof window !== 'undefined') {
      window.clearInterval(grooveTimer);
      grooveTimer = null;
    }
  }

  function play(name, arg) {
    if (!enabled) return;
    const vel = typeof arg === 'number' && Number.isFinite(arg) ? arg : 1;
    const v = Math.min(1.3, Math.max(0.25, vel));
    switch (name) {
      case 'woodClack':
        scheduleNoise(0.06, 'bandpass', 1400, 620, 3.2, 0.35 * v, 0);
        scheduleTone(410 * (0.94 + Math.random() * 0.12), 240, 0.065, 'triangle', 0.32 * v, 0);
        scheduleTone(860, 520, 0.04, 'sine', 0.18 * v, 0);
        break;
      case 'crystalChime':
        scheduleTone(783.99, 786, 0.42, 'sine', 0.28, 0);
        scheduleTone(1046.5, 1052, 0.48, 'sine', 0.24, 0.045);
        scheduleTone(1567.98, 1574, 0.55, 'triangle', 0.15, 0.09);
        break;
      case 'marimbaNote': {
        const idx = Math.abs(Math.floor(typeof arg === 'number' ? arg : 0)) % PENTATONIC_HZ.length;
        const f = PENTATONIC_HZ[idx];
        scheduleTone(f, f * 0.998, 0.28, 'sine', 0.34, 0);
        scheduleTone(f * 4, f * 3.98, 0.065, 'triangle', 0.14, 0);
        break;
      }
      case 'turboWhoosh':
        scheduleNoise(0.36, 'bandpass', 420, 2600, 1.8, 0.32, 0);
        scheduleTone(220, 640, 0.32, 'sawtooth', 0.14, 0);
        scheduleTone(440, 880, 0.28, 'triangle', 0.18, 0.03);
        break;
      case 'kartPurr': {
        const pitch = 78 + Math.min(1.6, Math.max(0, vel)) * 92;
        scheduleTone(pitch, pitch * 1.08, 0.12, 'sawtooth', 0.11, 0);
        scheduleTone(pitch * 0.5, pitch * 0.52, 0.13, 'triangle', 0.14, 0);
        break;
      }
      case 'bellToll':
        scheduleTone(293.66, 293.2, 1.35, 'sine', 0.34, 0);
        scheduleTone(587.33, 586.5, 1.05, 'sine', 0.22, 0.01);
        scheduleTone(704.0, 702.0, 0.85, 'triangle', 0.14, 0.015);
        scheduleTone(1174.66, 1170, 0.65, 'sine', 0.12, 0.02);
        break;
      case 'splash':
        scheduleNoise(0.26, 'bandpass', 900, 2400, 1.5, 0.28 * v, 0);
        scheduleTone(320, 560, 0.14, 'sine', 0.16 * v, 0.03);
        scheduleTone(480, 720, 0.12, 'sine', 0.12 * v, 0.08);
        break;
      case 'putt':
        scheduleNoise(0.04, 'bandpass', 1800, 900, 4.0, 0.24 * v, 0);
        scheduleTone(290, 180, 0.055, 'triangle', 0.26 * v, 0);
        break;
      case 'coin':
        scheduleTone(987.77, 987.77, 0.09, 'sine', 0.24, 0);
        scheduleTone(1318.51, 1322.0, 0.28, 'sine', 0.26, 0.075);
        break;
      case 'jump':
        scheduleTone(260, 580, 0.19, 'triangle', 0.24, 0);
        scheduleTone(520, 820, 0.12, 'sine', 0.12, 0.04);
        break;
      case 'bump':
        scheduleTone(145, 62, 0.13, 'triangle', 0.32 * v, 0);
        scheduleNoise(0.08, 'lowpass', 380, 140, 1.2, 0.22 * v, 0);
        break;
      case 'victory':
        scheduleTone(523.25, 523.25, 0.22, 'triangle', 0.26, 0);
        scheduleTone(659.25, 659.25, 0.22, 'triangle', 0.26, 0.11);
        scheduleTone(783.99, 783.99, 0.25, 'triangle', 0.28, 0.22);
        scheduleTone(1046.5, 1052.0, 0.65, 'sine', 0.32, 0.34);
        scheduleTone(783.99, 783.99, 0.6, 'sine', 0.18, 0.34);
        break;
      default:
        scheduleTone(440, 520, 0.12, 'sine', 0.2, 0);
        break;
    }
  }

  function setOn(val) {
    enabled = Boolean(val);
    if (enabled) {
      ensureContext();
      if (masterGain && ctx) {
        masterGain.gain.setTargetAtTime(targetGain(), ctx.currentTime, 0.04);
      }
      startGroove();
    } else {
      stopGroove();
    }
    return enabled;
  }

  function toggle() {
    return setOn(!enabled);
  }

  function isOn() {
    return enabled;
  }

  function setComfort(val) {
    comfort = Boolean(val);
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(targetGain(), ctx.currentTime, 0.05);
    }
  }

  function dispose() {
    stopGroove();
    enabled = false;
  }

  return { toggle, setOn, isOn, setComfort, play, dispose };
}

// ============================================================================
// 2. Stylized 3D Shaders, Rim Materials, Water, Glow Halo, & Wind-Sway Trees
// ============================================================================

export function createRimMaterial(colorHex, opts = {}) {
  const baseColor = new THREE.Color(colorHex != null ? colorHex : 0xffffff);
  const rimColor = new THREE.Color(opts.rimColor != null ? opts.rimColor : 0xfff3d1);
  const rimStrength = opts.rimStrength != null ? opts.rimStrength : 0.28;
  const mat = new THREE.MeshStandardMaterial({
    color: baseColor,
    roughness: opts.roughness != null ? opts.roughness : 0.48,
    metalness: opts.metalness != null ? opts.metalness : 0.08,
    emissive: new THREE.Color(opts.emissive != null ? opts.emissive : 0x000000),
    emissiveIntensity: opts.emissiveIntensity != null ? opts.emissiveIntensity : 0.0,
    flatShading: Boolean(opts.flatShading),
    transparent: Boolean(opts.transparent),
    opacity: opts.opacity != null ? opts.opacity : 1.0,
    side: opts.side != null ? opts.side : THREE.FrontSide
  });

  mat.onBeforeCompile = (shader) => {
    if (!shader.fragmentShader.includes('#include <dithering_fragment>')) return;
    shader.uniforms.uRimColor = { value: rimColor };
    shader.uniforms.uRimStrength = { value: rimStrength };
    shader.fragmentShader =
      'uniform vec3 uRimColor;\nuniform float uRimStrength;\n' +
      shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        `
        vec3 rimViewDir = normalize(vViewPosition);
        float rimNdotV = clamp(dot(normalize(normal), rimViewDir), 0.0, 1.0);
        float rimFactor = pow(1.0 - rimNdotV, 2.6) * uRimStrength;
        gl_FragColor.rgb += uRimColor * rimFactor;
        #include <dithering_fragment>
        `
      );
  };
  return mat;
}

export function createWaterMesh(width = 180, depth = 180, colorHex = 0x1685b8) {
  const segX = Math.min(84, Math.max(28, Math.round(width * 0.45)));
  const segZ = Math.min(84, Math.max(28, Math.round(depth * 0.45)));
  const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geo.rotateX(-Math.PI / 2);

  const deepColor = new THREE.Color(colorHex).multiplyScalar(0.55);
  const shallowColor = new THREE.Color(colorHex).lerp(new THREE.Color(0x52e5d6), 0.42);
  const foamColor = new THREE.Color(0xeafcff);

  const uniforms = {
    uTime: { value: 0 },
    uDeepColor: { value: deepColor },
    uShallowColor: { value: shallowColor },
    uFoamColor: { value: foamColor },
    uSunDir: { value: new THREE.Vector3(0.55, 0.72, 0.42).normalize() }
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    vertexShader: `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying float vCrest;
      varying vec3 vNormalApprox;

      void main() {
        vec3 p = position;
        float t = uTime;
        // 3 Gerstner-inspired wave octaves
        float w1 = sin(p.x * 0.16 + p.z * 0.09 + t * 1.45) * 0.24;
        float w2 = cos(p.x * 0.08 - p.z * 0.19 + t * 1.15) * 0.18;
        float w3 = sin((p.x + p.z) * 0.29 - t * 2.05) * 0.09;
        p.y += w1 + w2 + w3;
        p.x += cos(p.x * 0.16 + t * 1.45) * 0.09;
        p.z += sin(p.z * 0.19 + t * 1.15) * 0.08;

        float dx = cos(p.x * 0.16 + p.z * 0.09 + t * 1.45) * 0.04 + cos((p.x + p.z) * 0.29 - t * 2.05) * 0.025;
        float dz = -sin(p.x * 0.08 - p.z * 0.19 + t * 1.15) * 0.035 + cos((p.x + p.z) * 0.29 - t * 2.05) * 0.025;
        vNormalApprox = normalize(vec3(-dx, 1.0, -dz));
        vCrest = clamp((w1 + w2 + w3 + 0.35) / 0.85, 0.0, 1.0);

        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uFoamColor;
      uniform vec3 uSunDir;
      varying vec3 vWorldPos;
      varying float vCrest;
      varying vec3 vNormalApprox;

      vec2 hash2(vec2 p) {
        p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
        return fract(sin(p) * 43758.5453);
      }

      float voronoi(vec2 x) {
        vec2 n = floor(x);
        vec2 f = fract(x);
        float md = 8.0;
        for (int j = -1; j <= 1; j++) {
          for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j));
            vec2 o = hash2(n + g);
            o = 0.5 + 0.45 * sin(uTime * 1.1 + 6.2831 * o);
            vec2 r = g + o - f;
            float d = dot(r, r);
            md = min(md, d);
          }
        }
        return sqrt(md);
      }

      void main() {
        vec3 N = normalize(vNormalApprox);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);

        float cell = voronoi(vWorldPos.xz * 0.22 + vec2(uTime * 0.14, -uTime * 0.09));
        float shimmer = smoothstep(0.56, 0.92, cell);
        float radialShallow = 1.0 - smoothstep(10.0, 48.0, length(vWorldPos.xz));

        vec3 col = mix(uDeepColor, uShallowColor, clamp(vCrest * 0.62 + radialShallow * 0.48, 0.0, 1.0));
        col = mix(col, uFoamColor, clamp(shimmer * 0.22 + pow(vCrest, 3.0) * 0.25, 0.0, 0.62));

        // Crisp sun specular sparkle
        vec3 H = normalize(uSunDir + V);
        float spec = pow(max(dot(N, H), 0.0), 54.0);
        col += vec3(1.0, 0.97, 0.86) * spec * 0.85;
        col += vec3(0.55, 0.84, 0.98) * fresnel * 0.28;

        gl_FragColor = vec4(col, 0.92);
      }
    `
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = false;
  mesh.update = (t) => {
    uniforms.uTime.value = t;
  };
  return mesh;
}

const glowTextureCache = new Map();

function getRadialGlowTexture(hexKey) {
  if (glowTextureCache.has(hexKey)) return glowTextureCache.get(hexKey);
  if (typeof document === 'undefined') return null;
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const col = new THREE.Color(hexKey);
  const r = Math.round(col.r * 255);
  const g = Math.round(col.g * 255);
  const b = Math.round(col.b * 255);
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0.0, `rgba(255,255,255,0.95)`);
  grad.addColorStop(0.24, `rgba(${r},${g},${b},0.78)`);
  grad.addColorStop(0.58, `rgba(${r},${g},${b},0.22)`);
  grad.addColorStop(1.0, `rgba(${r},${g},${b},0.0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  glowTextureCache.set(hexKey, tex);
  return tex;
}

export function createGlowHalo(colorHex = 0xfbbf24, radius = 2.2) {
  const hexKey = new THREE.Color(colorHex).getHex();
  const tex = getRadialGlowTexture(hexKey);
  const mat = new THREE.SpriteMaterial({
    map: tex,
    color: 0xffffff,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(radius, radius, 1);
  sprite.userData.baseRadius = radius;
  sprite.pulse = (t, speed = 2.8, amp = 0.14) => {
    const s = radius * (1 + Math.sin(t * speed) * amp);
    sprite.scale.set(s, s, 1);
  };
  return sprite;
}

export function createWindSwayTree(trunkHex = 0x7c4d2b, leafHex = 0x2e8b57, scale = 1.0) {
  const group = new THREE.Group();
  const trunkMat = createRimMaterial(trunkHex, { roughness: 0.85, rimStrength: 0.14 });
  const leafMat1 = createRimMaterial(leafHex, { roughness: 0.62, rimColor: 0xffe8a3, rimStrength: 0.34, flatShading: true });
  const leafMat2 = createRimMaterial(new THREE.Color(leafHex).offsetHSL(0.03, 0.06, 0.08).getHex(), {
    roughness: 0.58,
    rimColor: 0xfff2be,
    rimStrength: 0.38,
    flatShading: true
  });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 2.3, 7), trunkMat);
  trunk.position.y = 1.15;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  group.add(trunk);

  const rootFlare = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.45, 7), trunkMat);
  rootFlare.position.y = 0.22;
  rootFlare.castShadow = true;
  group.add(rootFlare);

  const canopy = new THREE.Group();
  canopy.position.y = 2.25;

  const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.18, 1), leafMat1);
  c1.scale.set(1.1, 0.88, 1.05);
  c1.position.set(0, 0.32, 0);
  c1.castShadow = true;
  c1.receiveShadow = true;
  canopy.add(c1);

  const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.86, 1), leafMat2);
  c2.position.set(0.62, 0.72, 0.32);
  c2.castShadow = true;
  canopy.add(c2);

  const c3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.76, 1), leafMat2);
  c3.position.set(-0.56, 0.86, -0.26);
  c3.castShadow = true;
  canopy.add(c3);

  const c4 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.62, 1), leafMat1);
  c4.position.set(0.06, 1.32, 0.04);
  c4.castShadow = true;
  canopy.add(c4);

  group.add(canopy);
  group.scale.setScalar(scale);

  const phase = Math.random() * Math.PI * 2;
  const speed = 1.25 + Math.random() * 0.55;
  group.userData.sway = { phase, speed, amp: 0.055, canopy };
  group.update = (t) => {
    canopy.rotation.z = Math.sin(t * speed + phase) * 0.055;
    canopy.rotation.x = Math.cos(t * speed * 0.78 + phase) * 0.035;
  };
  return group;
}

// ============================================================================
// 3. Articulated Procedural 3D Character & Vehicle Rigs
// ============================================================================

function enableShadows(root) {
  root.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  return root;
}

export function buildArticulatedFox() {
  const root = new THREE.Group();
  const furMat = createRimMaterial(0xeb6c25, { roughness: 0.55, rimColor: 0xffd79b, rimStrength: 0.4 });
  const creamMat = createRimMaterial(0xfff4df, { roughness: 0.62, rimStrength: 0.25 });
  const darkMat = createRimMaterial(0x271d1a, { roughness: 0.42, rimStrength: 0.15 });
  const scarfMat = createRimMaterial(0x14b8a6, { roughness: 0.5, rimColor: 0x99f6e4, rimStrength: 0.35 });

  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.62;
  root.add(bodyPivot);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.54, 1.02), furMat);
  bodyPivot.add(torso);

  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44, 0.34), creamMat);
  chest.position.set(0, -0.04, 0.44);
  bodyPivot.add(chest);

  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.09, 8, 16), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.set(0, 0.22, 0.42);
  bodyPivot.add(scarf);

  const head = new THREE.Group();
  head.position.set(0, 0.48, 0.56);
  bodyPivot.add(head);

  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.54, 0.62), furMat);
  head.add(skull);

  const cheekL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.4), creamMat);
  cheekL.position.set(-0.31, -0.1, 0.08);
  head.add(cheekL);
  const cheekR = cheekL.clone();
  cheekR.position.x = 0.31;
  head.add(cheekR);

  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.44, 6), creamMat);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, -0.06, 0.46);
  head.add(snout);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), darkMat);
  nose.position.set(0, -0.03, 0.67);
  head.add(nose);

  const eyeGeo = new THREE.SphereGeometry(0.065, 10, 8);
  const eyeL = new THREE.Mesh(eyeGeo, darkMat);
  eyeL.position.set(-0.2, 0.06, 0.3);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.2;
  head.add(eyeL, eyeR);

  const earGeo = new THREE.ConeGeometry(0.16, 0.42, 4);
  const earL = new THREE.Mesh(earGeo, furMat);
  earL.position.set(-0.22, 0.42, -0.02);
  earL.rotation.z = 0.16;
  const earR = earL.clone();
  earR.position.x = 0.22;
  earR.rotation.z = -0.16;
  head.add(earL, earR);

  // Articulated fluffy tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.08, -0.52);
  bodyPivot.add(tailPivot);

  const tailBase = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.88, 7), furMat);
  tailBase.rotation.x = -Math.PI * 0.62;
  tailBase.position.set(0, 0.12, -0.34);
  tailPivot.add(tailBase);

  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.2, 9, 8), creamMat);
  tailTip.position.set(0, 0.26, -0.72);
  tailPivot.add(tailTip);

  // 4 Articulated legs with dark paws
  const legCoords = [
    [-0.22, 0.5, 0.34],
    [0.22, 0.5, 0.34],
    [-0.22, 0.5, -0.34],
    [0.22, 0.5, -0.34]
  ];
  const legs = legCoords.map(([lx, ly, lz]) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(lx, ly, lz);
    const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.075, 0.46, 7), furMat);
    limb.position.y = -0.22;
    const paw = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.2), darkMat);
    paw.position.set(0, -0.44, 0.04);
    legPivot.add(limb, paw);
    root.add(legPivot);
    return legPivot;
  });

  root.userData.parts = { bodyPivot, head, tailPivot, legs, earL, earR };
  root.animate = (t, speed = 0) => {
    const stride = Math.min(1, speed / 5.5);
    const freq = 9.5;
    legs[0].rotation.x = Math.sin(t * freq) * 0.72 * stride;
    legs[3].rotation.x = Math.sin(t * freq) * 0.72 * stride;
    legs[1].rotation.x = -Math.sin(t * freq) * 0.72 * stride;
    legs[2].rotation.x = -Math.sin(t * freq) * 0.72 * stride;
    bodyPivot.position.y = 0.62 + Math.abs(Math.sin(t * freq)) * 0.09 * stride + Math.sin(t * 3.1) * 0.025;
    tailPivot.rotation.y = Math.sin(t * (4.5 + stride * 6.0)) * (0.35 + stride * 0.25);
    tailPivot.rotation.x = Math.sin(t * 3.0) * 0.1;
    head.rotation.z = Math.sin(t * 2.2) * 0.05;
  };
  return enableShadows(root);
}

export function buildArticulatedKnight(capeHex = 0x2563eb) {
  const root = new THREE.Group();
  const steelMat = createRimMaterial(0xcbd5e1, { roughness: 0.3, metalness: 0.58, rimColor: 0xffffff, rimStrength: 0.35 });
  const darkSteel = createRimMaterial(0x334155, { roughness: 0.4, metalness: 0.5 });
  const goldMat = createRimMaterial(0xfbbf24, { roughness: 0.28, metalness: 0.72, emissive: 0x3b2300, emissiveIntensity: 0.2 });
  const capeMat = createRimMaterial(capeHex, { roughness: 0.65, side: THREE.DoubleSide, rimStrength: 0.3 });
  const visorGlow = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

  const torsoPivot = new THREE.Group();
  torsoPivot.position.y = 0.85;
  root.add(torsoPivot);

  const cuirass = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.31, 0.74, 8), steelMat);
  torsoPivot.add(cuirass);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.12, 8), goldMat);
  belt.position.y = -0.24;
  torsoPivot.add(belt);

  const helm = new THREE.Group();
  helm.position.set(0, 0.62, 0);
  torsoPivot.add(helm);

  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), steelMat);
  helm.add(dome);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.16), darkSteel);
  visor.position.set(0, 0.02, 0.26);
  helm.add(visor);

  const slit = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.18), visorGlow);
  slit.position.set(0, 0.02, 0.27);
  helm.add(slit);

  const plume = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.44, 6), capeMat);
  plume.position.set(0, 0.38, -0.06);
  plume.rotation.x = -0.45;
  helm.add(plume);

  // Flowing articulated cape
  const capePivot = new THREE.Group();
  capePivot.position.set(0, 0.3, -0.3);
  torsoPivot.add(capePivot);
  const cape = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.88, 0.06), capeMat);
  cape.position.set(0, -0.42, -0.06);
  cape.rotation.x = 0.2;
  capePivot.add(cape);

  // Left arm + shield
  const armL = new THREE.Group();
  armL.position.set(-0.44, 0.24, 0);
  const pauldronL = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), goldMat);
  const forearmL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.44, 7), steelMat);
  forearmL.position.y = -0.24;
  const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.24, 0.08, 6), capeMat);
  shield.rotation.z = Math.PI / 2;
  shield.position.set(-0.14, -0.26, 0.16);
  const shieldRim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 6, 6), goldMat);
  shieldRim.rotation.y = Math.PI / 2;
  shieldRim.position.set(-0.18, -0.26, 0.16);
  armL.add(pauldronL, forearmL, shield, shieldRim);
  torsoPivot.add(armL);

  // Right arm + glowing lantern baton
  const armR = new THREE.Group();
  armR.position.set(0.44, 0.24, 0);
  const pauldronR = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), goldMat);
  const forearmR = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.44, 7), steelMat);
  forearmR.position.y = -0.24;
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.14), goldMat);
  blade.position.set(0, -0.18, 0.34);
  blade.rotation.x = Math.PI * 0.36;
  armR.add(pauldronR, forearmR, blade);
  torsoPivot.add(armR);

  // Legs
  const legL = new THREE.Group();
  legL.position.set(-0.17, 0.52, 0);
  const bootL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.5, 0.26), darkSteel);
  bootL.position.y = -0.25;
  legL.add(bootL);
  const legR = legL.clone();
  legR.position.x = 0.17;
  root.add(legL, legR);

  root.userData.parts = { torsoPivot, helm, capePivot, armL, armR, legL, legR };
  root.animate = (t, speed = 0) => {
    const stride = Math.min(1, speed / 5.0);
    legL.rotation.x = Math.sin(t * 8.5) * 0.65 * stride;
    legR.rotation.x = -Math.sin(t * 8.5) * 0.65 * stride;
    armR.rotation.x = -Math.sin(t * 8.5) * 0.45 * stride;
    armL.rotation.x = Math.sin(t * 8.5) * 0.3 * stride;
    capePivot.rotation.x = 0.18 + stride * 0.42 + Math.sin(t * 6.5) * (0.08 + stride * 0.12);
    torsoPivot.position.y = 0.85 + Math.abs(Math.sin(t * 8.5)) * 0.07 * stride;
  };
  return enableShadows(root);
}

export function buildArticulatedMage(robeHex = 0x7c3aed) {
  const root = new THREE.Group();
  const robeMat = createRimMaterial(robeHex, { roughness: 0.62, rimColor: 0xe9d5ff, rimStrength: 0.42 });
  const trimMat = createRimMaterial(0xfbbf24, { roughness: 0.35, metalness: 0.65 });
  const woodMat = createRimMaterial(0x78350f, { roughness: 0.8 });
  const crystalMat = createRimMaterial(0x38bdf8, {
    roughness: 0.15,
    metalness: 0.2,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.9
  });

  const body = new THREE.Group();
  body.position.y = 0.72;
  root.add(body);

  const gown = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.32, 10), robeMat);
  gown.position.y = -0.04;
  body.add(gown);

  const sash = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.055, 8, 14), trimMat);
  sash.rotation.x = Math.PI / 2;
  sash.position.y = 0.08;
  body.add(sash);

  const head = new THREE.Group();
  head.position.set(0, 0.74, 0);
  body.add(head);

  const face = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), createRimMaterial(0x1e1b4b, { roughness: 0.5 }));
  head.add(face);

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
  const eL = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), eyeMat);
  eL.position.set(-0.09, 0.02, 0.21);
  const eR = eL.clone();
  eR.position.x = 0.09;
  head.add(eL, eR);

  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.58, 0.06, 12), robeMat);
  brim.position.y = 0.19;
  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.78, 10), robeMat);
  hatCone.position.set(0, 0.56, -0.05);
  hatCone.rotation.x = -0.18;
  const hatBand = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.045, 7, 14), trimMat);
  hatBand.rotation.x = Math.PI / 2;
  hatBand.position.y = 0.24;
  head.add(brim, hatCone, hatBand);

  const staffPivot = new THREE.Group();
  staffPivot.position.set(0.46, 0.15, 0.16);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.55, 7), woodMat);
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), crystalMat);
  crystal.position.y = 0.86;
  const halo = createGlowHalo(0x38bdf8, 0.95);
  halo.position.y = 0.86;
  staffPivot.add(pole, crystal, halo);
  body.add(staffPivot);

  root.userData.parts = { body, head, staffPivot, crystal, halo };
  root.animate = (t, speed = 0) => {
    body.position.y = 0.74 + Math.sin(t * 3.6) * 0.07;
    crystal.rotation.y = t * 2.4;
    staffPivot.rotation.x = 0.15 + Math.min(0.4, speed * 0.06) + Math.sin(t * 4.0) * 0.08;
    halo.pulse(t, 4.2, 0.16);
  };
  return enableShadows(root);
}

export function buildIkMechGlider() {
  const root = new THREE.Group();
  const hullMat = createRimMaterial(0xf8fafc, { roughness: 0.28, metalness: 0.35, rimColor: 0xbae6fd, rimStrength: 0.45 });
  const coralMat = createRimMaterial(0xf97316, { roughness: 0.36, metalness: 0.22, rimColor: 0xffedd5, rimStrength: 0.4 });
  const cobaltMat = createRimMaterial(0x1d4ed8, { roughness: 0.34, metalness: 0.45 });
  const glassMat = createRimMaterial(0x38bdf8, {
    roughness: 0.12,
    metalness: 0.85,
    emissive: 0x0284c7,
    emissiveIntensity: 0.55
  });
  const plasmaMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9 });

  // Central aerodynamic fuselage
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.54, 2.75, 8), hullMat);
  body.rotation.x = Math.PI / 2;
  body.scale.set(1.0, 1.0, 0.72);
  root.add(body);

  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.38, 1.75), cobaltMat);
  spine.position.set(0, 0.16, -0.22);
  root.add(spine);

  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), glassMat);
  canopy.scale.set(0.88, 0.56, 1.68);
  canopy.position.set(0, 0.28, 0.35);
  root.add(canopy);

  // Articulated IK Wing Assemblies (Left & Right)
  function makeWing(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.46, 0.04, -0.05);

    const joint = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), coralMat);
    shoulder.add(joint);

    const innerWing = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.11, 0.92), hullMat);
    innerWing.position.set(side * 0.74, 0, -0.14);
    innerWing.rotation.y = -side * 0.18;
    shoulder.add(innerWing);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.13, 0.24), coralMat);
    stripe.position.set(side * 0.74, 0.01, 0.16);
    stripe.rotation.y = -side * 0.18;
    shoulder.add(stripe);

    const outerPivot = new THREE.Group();
    outerPivot.position.set(side * 1.4, 0, -0.26);
    const outerWing = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 0.62), cobaltMat);
    outerWing.position.set(side * 0.55, 0, -0.1);
    outerWing.rotation.y = -side * 0.28;
    const wingTipGlow = createGlowHalo(0x38bdf8, 0.75);
    wingTipGlow.position.set(side * 1.15, 0.04, -0.26);
    outerPivot.add(outerWing, wingTipGlow);
    shoulder.add(outerPivot);

    return { shoulder, outerPivot, wingTipGlow };
  }

  const wingL = makeWing(-1);
  const wingR = makeWing(1);
  root.add(wingL.shoulder, wingR.shoulder);

  // Twin V-Tail Stabilizers
  const finGeo = new THREE.BoxGeometry(0.1, 0.68, 0.66);
  const finL = new THREE.Mesh(finGeo, coralMat);
  finL.position.set(-0.34, 0.34, -1.16);
  finL.rotation.z = 0.42;
  const finR = finL.clone();
  finR.position.x = 0.34;
  finR.rotation.z = -0.42;
  root.add(finL, finR);

  // Twin Plasma Thrusters
  const thrusters = [];
  for (const side of [-1, 1]) {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.72, 10), cobaltMat);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(side * 0.38, -0.08, -1.08);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.92, 8), plasmaMat);
    flame.rotation.x = -Math.PI / 2;
    flame.position.set(side * 0.38, -0.08, -1.78);
    const halo = createGlowHalo(0x38bdf8, 1.15);
    halo.position.set(side * 0.38, -0.08, -1.48);
    root.add(pod, flame, halo);
    thrusters.push({ flame, halo });
  }

  // Retractable articulated IK legs underneath
  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.52, 0.24), cobaltMat);
  legL.position.set(-0.28, -0.34, -0.35);
  legL.rotation.x = 0.65;
  const legR = legL.clone();
  legR.position.x = 0.28;
  root.add(legL, legR);

  root.userData.parts = { wingL, wingR, thrusters, legL, legR };
  root.animate = (t, boost = 0, bank = 0) => {
    const flap = Math.sin(t * 4.4) * 0.06;
    wingL.shoulder.rotation.z = flap - bank * 0.22;
    wingR.shoulder.rotation.z = -flap - bank * 0.22;
    wingL.outerPivot.rotation.z = flap * 1.4 - boost * 0.28;
    wingR.outerPivot.rotation.z = -flap * 1.4 + boost * 0.28;
    const fScale = 0.85 + boost * 1.15 + Math.sin(t * 28) * 0.14;
    for (const th of thrusters) {
      th.flame.scale.set(1, fScale, 1);
      th.halo.pulse(t, 12, 0.18);
    }
  };
  return enableShadows(root);
}

export function buildArcadeKart3D(bodyHex = 0xef4444, accentHex = 0xfacc15) {
  const root = new THREE.Group();
  const bodyMat = createRimMaterial(bodyHex, { roughness: 0.3, metalness: 0.25, rimColor: 0xffffff, rimStrength: 0.4 });
  const accentMat = createRimMaterial(accentHex, { roughness: 0.32, metalness: 0.35 });
  const darkMat = createRimMaterial(0x1e293b, { roughness: 0.65, metalness: 0.2 });
  const chromeMat = createRimMaterial(0xe2e8f0, { roughness: 0.18, metalness: 0.85 });

  const chassis = new THREE.Group();
  chassis.position.y = 0.42;
  root.add(chassis);

  // Lower tub + tapered nose
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.34, 1.95), bodyMat);
  chassis.add(base);

  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.26, 0.68), accentMat);
  nose.position.set(0, -0.02, 1.12);
  chassis.add(nose);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.37, 1.98), accentMat);
  stripe.position.set(0, 0.02, 0.04);
  chassis.add(stripe);

  // Side pods
  const podGeo = new THREE.BoxGeometry(0.28, 0.26, 1.05);
  const podL = new THREE.Mesh(podGeo, accentMat);
  podL.position.set(-0.68, -0.02, 0.02);
  const podR = podL.clone();
  podR.position.x = 0.68;
  chassis.add(podL, podR);

  // Driver seat + stylized helmet
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.48, 0.56), darkMat);
  seat.position.set(0, 0.28, -0.24);
  chassis.add(seat);

  const driverBody = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.44, 8), bodyMat);
  driverBody.position.set(0, 0.48, -0.12);
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.27, 12, 10), accentMat);
  helmet.position.set(0, 0.82, -0.1);
  const goggles = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.13, 0.18), darkMat);
  goggles.position.set(0, 0.82, 0.12);
  chassis.add(driverBody, helmet, goggles);

  // Rear aero spoiler
  const strutL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 0.14), darkMat);
  strutL.position.set(-0.42, 0.36, -0.88);
  const strutR = strutL.clone();
  strutR.position.x = 0.42;
  const wing = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.1, 0.34), bodyMat);
  wing.position.set(0, 0.6, -0.92);
  wing.rotation.x = 0.16;
  chassis.add(strutL, strutR, wing);

  // Dual exhaust pipes + boost flames
  const flames = [];
  const flameMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9 });
  for (const s of [-1, 1]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.46, 8), chromeMat);
    pipe.rotation.x = Math.PI * 0.42;
    pipe.position.set(s * 0.34, 0.22, -1.04);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.65, 7), flameMat);
    flame.rotation.x = -Math.PI / 2;
    flame.position.set(s * 0.34, 0.22, -1.48);
    flame.visible = false;
    chassis.add(pipe, flame);
    flames.push(flame);
  }

  // 4 chunky treaded wheels (front wheels steer)
  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.28, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.3, 8);
  hubGeo.rotateZ(Math.PI / 2);

  const wheelPositions = [
    { x: -0.78, y: 0.32, z: 0.78, front: true },
    { x: 0.78, y: 0.32, z: 0.78, front: true },
    { x: -0.82, y: 0.34, z: -0.68, front: false },
    { x: 0.82, y: 0.34, z: -0.68, front: false }
  ];
  const wheels = wheelPositions.map((wp) => {
    const pivot = new THREE.Group();
    pivot.position.set(wp.x, wp.y, wp.z);
    const spin = new THREE.Group();
    const tire = new THREE.Mesh(wheelGeo, darkMat);
    const hub = new THREE.Mesh(hubGeo, accentMat);
    spin.add(tire, hub);
    pivot.add(spin);
    root.add(pivot);
    return { pivot, spin, front: wp.front };
  });

  root.userData.parts = { chassis, wheels, flames, helmet };
  root.animate = (dt, speed = 0, steer = 0, boostLevel = 0) => {
    for (const w of wheels) {
      w.spin.rotation.x += speed * dt * 1.45;
      if (w.front) w.pivot.rotation.y = steer * 0.42;
    }
    chassis.rotation.z = -steer * 0.14;
    helmet.rotation.y = steer * 0.35;
    for (const fl of flames) {
      fl.visible = boostLevel > 0.05;
      if (fl.visible) {
        fl.scale.set(1, 0.6 + boostLevel * 1.4 + Math.random() * 0.3, 1);
      }
    }
  };
  return enableShadows(root);
}

export function buildQuarryDumpTruck3D() {
  const root = new THREE.Group();
  const yellowMat = createRimMaterial(0xf59e0b, { roughness: 0.36, metalness: 0.25, rimColor: 0xfef3c7, rimStrength: 0.35 });
  const steelMat = createRimMaterial(0x475569, { roughness: 0.5, metalness: 0.45 });
  const tireMat = createRimMaterial(0x1e293b, { roughness: 0.85 });
  const glassMat = createRimMaterial(0x7dd3fc, { roughness: 0.12, metalness: 0.7 });

  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.36, 3.0), steelMat);
  frame.position.y = 0.58;
  root.add(frame);

  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.04, 1.05), yellowMat);
  cab.position.set(0, 1.18, 0.96);
  root.add(cab);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.46, 0.08), glassMat);
  windshield.position.set(0, 1.32, 1.49);
  root.add(windshield);

  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.13, 0.2, 8),
    createRimMaterial(0xfbbf24, { emissive: 0xf59e0b, emissiveIntensity: 0.9 })
  );
  beacon.position.set(0, 1.8, 1.02);
  root.add(beacon);

  const bed = new THREE.Group();
  bed.position.set(0, 0.82, -1.25);
  const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.2, 1.86), yellowMat);
  bedFloor.position.set(0, 0.1, 0.82);
  const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 1.86), yellowMat);
  sideL.position.set(-0.72, 0.46, 0.82);
  const sideR = sideL.clone();
  sideR.position.x = 0.72;
  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.76, 0.16), yellowMat);
  frontWall.position.set(0, 0.48, 1.68);
  bed.add(bedFloor, sideL, sideR, frontWall);
  root.add(bed);

  const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.34, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheels = [];
  for (const wz of [1.02, -0.32, -1.08]) {
    for (const wx of [-0.82, 0.82]) {
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.position.set(wx, 0.42, wz);
      root.add(w);
      wheels.push(w);
    }
  }

  root.userData.parts = { bed, wheels, beacon };
  root.animate = (dt, speed = 0, tilt = 0) => {
    for (const w of wheels) w.rotation.x += speed * dt * 1.2;
    bed.rotation.x = THREE.MathUtils.lerp(bed.rotation.x, -tilt * 0.55, Math.min(1, dt * 6));
  };
  return enableShadows(root);
}

export function buildSeaTurtle3D() {
  const root = new THREE.Group();
  const shellMat = createRimMaterial(0x15803d, { roughness: 0.45, rimColor: 0x86efac, rimStrength: 0.35, flatShading: true });
  const skinMat = createRimMaterial(0x4ade80, { roughness: 0.55, rimColor: 0xdcfce7, rimStrength: 0.3 });
  const bellyMat = createRimMaterial(0xfde68a, { roughness: 0.6 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 8), shellMat);
  shell.scale.set(0.92, 0.48, 1.18);
  shell.position.y = 0.14;
  root.add(shell);

  const plastron = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.44, 0.14, 10), bellyMat);
  plastron.scale.set(0.95, 1, 1.18);
  plastron.position.y = -0.02;
  root.add(plastron);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), skinMat);
  head.scale.set(0.88, 0.78, 1.18);
  head.position.set(0, 0.08, 0.84);
  root.add(head);

  const eL = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), eyeMat);
  eL.position.set(-0.14, 0.14, 0.96);
  const eR = eL.clone();
  eR.position.x = 0.14;
  root.add(eL, eR);

  function makeFlipper(side, front) {
    const p = new THREE.Group();
    p.position.set(side * (front ? 0.5 : 0.36), 0.02, front ? 0.36 : -0.52);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(front ? 0.76 : 0.44, 0.08, front ? 0.3 : 0.22), skinMat);
    blade.position.set(side * (front ? 0.34 : 0.18), 0, front ? 0.04 : -0.1);
    blade.rotation.y = -side * (front ? 0.25 : 0.55);
    p.add(blade);
    root.add(p);
    return p;
  }

  const flippers = [
    makeFlipper(-1, true),
    makeFlipper(1, true),
    makeFlipper(-1, false),
    makeFlipper(1, false)
  ];

  root.userData.parts = { shell, head, flippers };
  root.animate = (t) => {
    const f = Math.sin(t * 3.4);
    flippers[0].rotation.z = f * 0.42;
    flippers[1].rotation.z = -f * 0.42;
    flippers[2].rotation.z = -f * 0.24;
    flippers[3].rotation.z = f * 0.24;
    head.rotation.y = Math.sin(t * 1.8) * 0.12;
  };
  return enableShadows(root);
}

export function buildClownfish3D() {
  const root = new THREE.Group();
  const orangeMat = createRimMaterial(0xf97316, { roughness: 0.38, rimColor: 0xffedd5, rimStrength: 0.42 });
  const whiteMat = createRimMaterial(0xf8fafc, { roughness: 0.42 });
  const blackMat = createRimMaterial(0x0f172a, { roughness: 0.45 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), orangeMat);
  body.scale.set(0.62, 0.88, 1.38);
  root.add(body);

  // Crisp white & black vertical stripes
  const stripe1 = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.28, 0.14, 12), whiteMat);
  stripe1.rotation.x = Math.PI / 2;
  stripe1.scale.set(1.0, 1.0, 1.36);
  stripe1.position.z = 0.24;
  const stripe2 = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.26, 0.16, 12), whiteMat);
  stripe2.rotation.x = Math.PI / 2;
  stripe2.scale.set(1.0, 1.0, 1.38);
  stripe2.position.z = -0.06;
  root.add(stripe1, stripe2);

  const dorsal = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.56), orangeMat);
  dorsal.position.set(0, 0.36, -0.04);
  root.add(dorsal);

  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), blackMat);
  eyeL.position.set(-0.18, 0.08, 0.42);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.18;
  root.add(eyeL, eyeR);

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0, -0.54);
  const tailFin = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.38, 4), orangeMat);
  tailFin.rotation.x = Math.PI / 2;
  tailFin.scale.set(0.26, 1, 1);
  tailFin.position.z = -0.16;
  tailPivot.add(tailFin);
  root.add(tailPivot);

  root.userData.parts = { body, tailPivot };
  root.animate = (t) => {
    tailPivot.rotation.y = Math.sin(t * 9.5) * 0.48;
    root.rotation.y += Math.sin(t * 3.0) * 0.002;
  };
  return enableShadows(root);
}

// ============================================================================
// 4. COEP-Safe Pantry GLB Loader & Gamepad Polling
// ============================================================================

const glbCache = new Map();
let sharedGltfLoader = null;

export function loadPantryGlb(url) {
  if (!url || typeof url !== 'string') return Promise.resolve(null);
  if (glbCache.has(url)) {
    return glbCache.get(url).then((scene) => (scene ? scene.clone(true) : null));
  }
  if (!sharedGltfLoader) {
    sharedGltfLoader = new GLTFLoader();
    if (typeof sharedGltfLoader.setCrossOrigin === 'function') {
      sharedGltfLoader.setCrossOrigin('anonymous');
    }
  }
  const promise = new Promise((resolve) => {
    try {
      sharedGltfLoader.load(
        url,
        (gltf) => {
          const root = gltf && gltf.scene ? gltf.scene : null;
          if (root) enableShadows(root);
          resolve(root);
        },
        undefined,
        () => resolve(null)
      );
    } catch (_) {
      resolve(null);
    }
  });
  glbCache.set(url, promise);
  return promise.then((scene) => (scene ? scene.clone(true) : null));
}

let _lastActiveSeatIdx = -1;
function _seatActive(s) {
  return Boolean(
    s && s.connected && (
      Math.abs(s.lx || 0) > 0.05 || Math.abs(s.ly || 0) > 0.05 ||
      Math.abs(s.rx || 0) > 0.05 || Math.abs(s.ry || 0) > 0.05 ||
      (s.lt || 0) > 0.1 || (s.rt || 0) > 0.1 ||
      s.a || s.b || s.x || s.y || s.lb || s.rb || s.l3 || s.r3 ||
      s.select || s.start || s.dpadUp || s.dpadDown || s.dpadLeft || s.dpadRight
    )
  );
}

export function pollGamepad() {
  if (typeof window !== 'undefined' && window.WishsmithInputBus && typeof window.WishsmithInputBus.getSeats === 'function') {
    try {
      const seats = window.WishsmithInputBus.getSeats() || [];
      const cur = _lastActiveSeatIdx >= 0 ? seats[_lastActiveSeatIdx] : null;
      if (!cur || !cur.connected || !_seatActive(cur)) {
        const ai = seats.findIndex((x) => _seatActive(x));
        if (ai >= 0) _lastActiveSeatIdx = ai;
      }
      const s = (_lastActiveSeatIdx >= 0 && seats[_lastActiveSeatIdx]?.connected ? seats[_lastActiveSeatIdx] : null)
        || seats.find((x) => x && x.connected && x.mapping === 'standard')
        || seats.find((x) => x && x.connected)
        || seats[0];
      if (s) {
        return {
          connected: Boolean(s.connected),
          name: s.id || '',
          id: s.id || '',
          lx: Number(s.lx || 0),
          ly: Number(s.ly || 0),
          rx: Number(s.rx || 0),
          ry: Number(s.ry || 0),
          lt: Number(s.lt || 0),
          rt: Number(s.rt || 0),
          ltPressed: Boolean(s.ltPressed),
          rtPressed: Boolean(s.rtPressed),
          a: Boolean(s.a),
          b: Boolean(s.b),
          x: Boolean(s.x),
          y: Boolean(s.y),
          south: Boolean(s.south),
          east: Boolean(s.east),
          west: Boolean(s.west),
          north: Boolean(s.north),
          lb: Boolean(s.lb),
          rb: Boolean(s.rb),
          l3: Boolean(s.l3),
          r3: Boolean(s.r3),
          select: Boolean(s.select),
          start: Boolean(s.start),
          dpadUp: Boolean(s.dpadUp),
          dpadDown: Boolean(s.dpadDown),
          dpadLeft: Boolean(s.dpadLeft),
          dpadRight: Boolean(s.dpadRight)
        };
      }
    } catch (_) {}
  }
  const state = {
    connected: false,
    name: '',
    id: '',
    lx: 0,
    ly: 0,
    rx: 0,
    ry: 0,
    lt: 0,
    rt: 0,
    ltPressed: false,
    rtPressed: false,
    a: false,
    b: false,
    x: false,
    y: false,
    south: false,
    east: false,
    west: false,
    north: false,
    lb: false,
    rb: false,
    l3: false,
    r3: false,
    select: false,
    start: false,
    dpadUp: false,
    dpadDown: false,
    dpadLeft: false,
    dpadRight: false
  };
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
    return state;
  }
  let pads = [];
  try {
    pads = navigator.getGamepads() || [];
  } catch (_) {
    return state;
  }
  const dz = (v) => (Math.abs(v || 0) < 0.14 ? 0 : v);
  for (let i = 0; i < pads.length; i++) {
    const gp = pads[i];
    if (!gp || !gp.connected) continue;
    state.connected = true;
    state.name = gp.id || 'Gamepad';
    state.id = state.name;
    const ax = gp.axes || [];
    const btn = gp.buttons || [];
    const val = (idx) => {
      const b = btn[idx];
      return !b ? 0 : (typeof b === 'number' ? b : (b.pressed ? Math.max(1, b.value || 1) : (b.value || 0)));
    };
    const pressed = (idx) => val(idx) > 0.5;
    state.lx = Math.max(-1, Math.min(1, dz(ax[0])));
    state.ly = Math.max(-1, Math.min(1, dz(ax[1])));
    state.rx = dz(ax[2]);
    state.ry = dz(ax[3]);
    state.lt = Math.max(0, Math.min(1, val(6)));
    state.rt = Math.max(0, Math.min(1, val(7)));
    state.ltPressed = state.lt > 0.35;
    state.rtPressed = state.rt > 0.35;
    state.a = state.south = pressed(0);
    state.b = state.east = pressed(1);
    state.x = state.west = pressed(2);
    state.y = state.north = pressed(3);
    state.lb = pressed(4);
    state.rb = pressed(5);
    state.select = pressed(8);
    state.start = pressed(9);
    state.l3 = pressed(10);
    state.r3 = pressed(11);
    state.dpadUp = pressed(12);
    state.dpadDown = pressed(13);
    state.dpadLeft = pressed(14);
    state.dpadRight = pressed(15);
    break;
  }
  return state;
}

// ============================================================================
// 5. Studio WebGL2 Scene Factory (with Sky Dome, Particles, & Rich 2.5D Fallback)
// ============================================================================

function createGradientSkyDome(topHex, midHex, botHex) {
  const uniforms = {
    uTop: { value: new THREE.Color(topHex) },
    uMid: { value: new THREE.Color(midHex) },
    uBot: { value: new THREE.Color(botHex) },
    uSunDir: { value: new THREE.Vector3(0.45, 0.58, -0.68).normalize() }
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uBot;
      uniform vec3 uSunDir;
      varying vec3 vDir;
      void main() {
        float h = clamp(vDir.y, -1.0, 1.0);
        vec3 col = h >= 0.0
          ? mix(uMid, uTop, pow(h, 0.62))
          : mix(uMid, uBot, clamp(-h * 2.2, 0.0, 1.0));
        float sunAmt = max(dot(normalize(vDir), normalize(uSunDir)), 0.0);
        col += vec3(1.0, 0.94, 0.78) * pow(sunAmt, 36.0) * 0.65;
        col += vec3(1.0, 0.85, 0.6) * pow(sunAmt, 6.0) * 0.16;
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(260, 24, 16), mat);
  mesh.frustumCulled = false;
  mesh.setColors = (tHex, mHex, bHex) => {
    uniforms.uTop.value.set(tHex);
    uniforms.uMid.value.set(mHex);
    uniforms.uBot.value.set(bHex);
  };
  return mesh;
}

function createBurstParticleSystem(scene) {
  const MAX = 320;
  const positions = new Float32Array(MAX * 3);
  const colors = new Float32Array(MAX * 3);
  const vel = new Float32Array(MAX * 3);
  const life = new Float32Array(MAX);
  const maxLife = new Float32Array(MAX);

  for (let i = 0; i < MAX; i++) {
    positions[i * 3 + 1] = -9999;
    life[i] = 0;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.PointsMaterial({
    size: 0.42,
    vertexColors: true,
    transparent: true,
    opacity: 0.94,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  scene.add(points);

  let cursor = 0;
  const tmpColor = new THREE.Color();

  function spawnBurst(pos, colorHex = 0xfbbf24, count = 18, speed = 6.5) {
    tmpColor.set(colorHex);
    const px = pos ? (pos.x || 0) : 0;
    const py = pos ? (pos.y || 0) : 0;
    const pz = pos ? (pos.z || 0) : 0;
    const n = Math.min(64, Math.max(1, count));
    for (let i = 0; i < n; i++) {
      const idx = cursor;
      cursor = (cursor + 1) % MAX;
      const theta = Math.random() * Math.PI * 2;
      const up = 0.28 + Math.random() * 0.92;
      const spd = speed * (0.45 + Math.random() * 0.75);
      positions[idx * 3] = px + (Math.random() - 0.5) * 0.35;
      positions[idx * 3 + 1] = py + (Math.random() - 0.5) * 0.35;
      positions[idx * 3 + 2] = pz + (Math.random() - 0.5) * 0.35;
      vel[idx * 3] = Math.cos(theta) * spd * 0.7;
      vel[idx * 3 + 1] = up * spd;
      vel[idx * 3 + 2] = Math.sin(theta) * spd * 0.7;
      colors[idx * 3] = Math.min(1, tmpColor.r * (0.85 + Math.random() * 0.3));
      colors[idx * 3 + 1] = Math.min(1, tmpColor.g * (0.85 + Math.random() * 0.3));
      colors[idx * 3 + 2] = Math.min(1, tmpColor.b * (0.85 + Math.random() * 0.3));
      maxLife[idx] = 0.45 + Math.random() * 0.45;
      life[idx] = maxLife[idx];
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
  }

  function update(dt) {
    let dirty = false;
    for (let i = 0; i < MAX; i++) {
      if (life[i] <= 0) continue;
      dirty = true;
      life[i] -= dt;
      if (life[i] <= 0) {
        positions[i * 3 + 1] = -9999;
      } else {
        vel[i * 3 + 1] -= 12.5 * dt;
        positions[i * 3] += vel[i * 3] * dt;
        positions[i * 3 + 1] += vel[i * 3 + 1] * dt;
        positions[i * 3 + 2] += vel[i * 3 + 2] * dt;
      }
    }
    if (dirty) geo.attributes.position.needsUpdate = true;
  }

  points.update = update;
  points.spawnBurst = spawnBurst;
  return { points, spawnBurst, update };
}

function createRich25DFallback(canvas) {
  const ctx = canvas ? canvas.getContext('2d') : null;
  function renderFallback(title = 'Wishsmith 3D', subtitle = 'Interactive 2.5D Fallback', t = 0) {
    if (!ctx || !canvas) return;
    const w = canvas.width || 960;
    const h = canvas.height || 540;
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(0.55, '#1d4ed8');
    grad.addColorStop(1, '#0d9488');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Animated parallax hills
    for (let layer = 0; layer < 3; layer++) {
      ctx.fillStyle = layer === 0 ? '#1e3a5f' : layer === 1 ? '#134e4a' : '#0f766e';
      ctx.beginPath();
      ctx.moveTo(0, h);
      const base = h * (0.62 + layer * 0.1);
      for (let x = 0; x <= w; x += 24) {
        const y = base + Math.sin(x * 0.008 + t * (0.5 + layer * 0.35) + layer * 2) * (18 + layer * 8);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 28px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, w / 2, h * 0.42);
    ctx.fillStyle = '#bae6fd';
    ctx.font = '500 16px system-ui, sans-serif';
    ctx.fillText(subtitle, w / 2, h * 0.5);
  }
  return {
    isWebGL2: false,
    gl: null,
    fallbackCtx: ctx,
    renderFallback,
    countMeshes: () => 0,
    setFog: () => {},
    spawnBurst: () => {},
    resize: () => {},
    dispose: () => {}
  };
}

export function createStudioScene(canvas, opts = {}) {
  if (!canvas || typeof canvas.getContext !== 'function') {
    return createRich25DFallback(canvas);
  }

  let gl = null;
  try {
    gl = canvas.getContext('webgl2', {
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true
    });
  } catch (_) {
    gl = null;
  }

  if (!gl) {
    return createRich25DFallback(canvas);
  }

  const width = opts.width || (canvas.clientWidth > 64 ? canvas.clientWidth : (canvas.width || 960));
  const height = opts.height || (canvas.clientHeight > 64 ? canvas.clientHeight : (canvas.height || 540));

  const renderer = new THREE.WebGLRenderer({
    canvas,
    context: gl,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true
  });
  renderer.setPixelRatio(Math.min(typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1, opts.maxPixelRatio || 1.75));
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = opts.exposure != null ? opts.exposure : 1.12;
  if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) {
    renderer.outputColorSpace = THREE.SRGBColorSpace;
  }

  const scene = new THREE.Scene();
  const fogHex = opts.fogColor != null ? opts.fogColor : 0x9bd6f2;
  const fogDensity = opts.fogDensity != null ? opts.fogDensity : 0.0065;
  scene.background = new THREE.Color(fogHex);
  scene.fog = new THREE.FogExp2(fogHex, fogDensity);

  const camera = new THREE.PerspectiveCamera(
    opts.fov != null ? opts.fov : 50,
    width / Math.max(1, height),
    opts.near != null ? opts.near : 0.25,
    opts.far != null ? opts.far : 420
  );
  camera.position.set(0, 14, 22);

  const hemi = new THREE.HemisphereLight(
    opts.skyColor != null ? opts.skyColor : 0xe0f2fe,
    opts.groundColor != null ? opts.groundColor : 0x4b5c42,
    opts.hemiIntensity != null ? opts.hemiIntensity : 0.95
  );
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(
    opts.sunColor != null ? opts.sunColor : 0xfff1d2,
    opts.sunIntensity != null ? opts.sunIntensity : 1.78
  );
  sun.position.set(22, 34, 18);
  sun.castShadow = true;
  sun.shadow.mapSize.width = 1024;
  sun.shadow.mapSize.height = 1024;
  const ext = opts.shadowExtent || 34;
  sun.shadow.camera.left = -ext;
  sun.shadow.camera.right = ext;
  sun.shadow.camera.top = ext;
  sun.shadow.camera.bottom = -ext;
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 115;
  sun.shadow.bias = -0.0005;
  if ('normalBias' in sun.shadow) sun.shadow.normalBias = 0.03;
  scene.add(sun);

  const skyDome = createGradientSkyDome(
    opts.skyTop != null ? opts.skyTop : 0x1d6fb8,
    opts.skyMid != null ? opts.skyMid : 0x9ad8f5,
    opts.skyBot != null ? opts.skyBot : 0x225a7a
  );
  scene.add(skyDome);

  const raycaster = new THREE.Raycaster();
  const particleSys = createBurstParticleSystem(scene);

  function setFog(hex, density) {
    if (hex != null) {
      scene.background = new THREE.Color(hex);
      if (scene.fog) scene.fog.color.set(hex);
    }
    if (density != null && scene.fog) {
      scene.fog.density = density;
    }
  }

  function countMeshes() {
    let n = 0;
    scene.traverse((obj) => {
      if (obj.isMesh && obj.visible) {
        n += obj.isInstancedMesh ? Math.max(1, obj.count) : 1;
      }
    });
    return n;
  }

  function resize(w, h) {
    const rw = Math.max(64, w || canvas.clientWidth || 960);
    const rh = Math.max(64, h || canvas.clientHeight || 540);
    renderer.setSize(rw, rh, false);
    camera.aspect = rw / rh;
    camera.updateProjectionMatrix();
  }

  function dispose() {
    scene.traverse((obj) => {
      if (obj.geometry && typeof obj.geometry.dispose === 'function') {
        obj.geometry.dispose();
      }
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m.map && !glowTextureCache.has(m.map) && typeof m.map.dispose === 'function') {
            // Leave cached glow textures alive across world switches
            let isCached = false;
            for (const cached of glowTextureCache.values()) {
              if (cached === m.map) { isCached = true; break; }
            }
            if (!isCached) m.map.dispose();
          }
          if (typeof m.dispose === 'function') m.dispose();
        }
      }
    });
    scene.clear();
    renderer.dispose();
  }

  return {
    renderer,
    scene,
    camera,
    sun,
    hemi,
    skyDome,
    raycaster,
    isWebGL2: true,
    gl,
    particles: particleSys.points,
    spawnBurst: particleSys.spawnBurst,
    updateParticles: particleSys.update,
    setFog,
    countMeshes,
    resize,
    dispose
  };
}

export const Showcase3DCore = {
  THREE,
  GLTFLoader,
  createAudioEngine,
  createStudioScene,
  createWaterMesh,
  createGlowHalo,
  createWindSwayTree,
  createRimMaterial,
  buildArticulatedFox,
  buildArticulatedKnight,
  buildArticulatedMage,
  buildIkMechGlider,
  buildArcadeKart3D,
  buildQuarryDumpTruck3D,
  buildSeaTurtle3D,
  buildClownfish3D,
  loadPantryGlb,
  pollGamepad
};

if (typeof window !== 'undefined') {
  window.Wishsmith3DCore = Showcase3DCore;
}
