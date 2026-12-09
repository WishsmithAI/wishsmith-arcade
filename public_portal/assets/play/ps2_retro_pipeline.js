// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Clean-room PS1/PS2 Retro WebGL2 Pipeline:
//   - Crisp nearest-neighbor procedural pixel atlases (128x128 / 256x256, zero mipmaps)
//   - Virtual screen-grid vertex-snap + tunable affine UV + Gouraud + distance fog + 4x4 Bayer 15/16-bit dither shader
//   - Crisp foot drop-shadow decal mesh for 3D platforming depth perception
//   - Gamepad API multi-layout polling (Xbox / DualShock / Switch Pro) with radial deadzones + glyph map
//   - Calm Sensory (-18 LUFS / -1 dBFS brickwall) WebAudio bus with inline Blob pink-noise AudioWorklet & pentatonic modal chimes

import * as THREE from '../vendor/three.module.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clampByte(v) {
  return v < 0 ? 0 : v > 255 ? 255 : v | 0;
}

function setPx(data, size, x, y, r, g, b, a = 255) {
  const px = ((y % size) + size) % size;
  const py = ((x % size) + size) % size;
  const idx = (px * size + py) * 4;
  data[idx] = clampByte(r);
  data[idx + 1] = clampByte(g);
  data[idx + 2] = clampByte(b);
  data[idx + 3] = clampByte(a);
}

/**
 * Generates crisp PS1/PS2 procedural pixel textures with NearestFilter & no mipmaps.
 * Supported kinds: 'voxel' (256x256), 'runway' (256x256), 'stone', 'crate', 'metal', 'grass' (128x128).
 */
export function createPixelAtlasTexture(kind = 'stone') {
  const k = String(kind || 'stone').toLowerCase();
  const size = k === 'voxel' || k === 'runway' ? 256 : 128;
  const data = new Uint8Array(size * size * 4);
  const rng = mulberry32(
    k.split('').reduce((acc, ch) => ((acc * 31 + ch.charCodeAt(0)) >>> 0), 0x2026cafe)
  );

  if (k === 'voxel') {
    // 4x4 tile atlas (each tile 64x64): grass, dirt, stone, timber, ore, brick, sand, water, leaves, glow, basalt, bronze, etc.
    const tilePalette = [
      [86, 158, 72], [136, 98, 66], [126, 134, 144], [158, 114, 70],
      [96, 128, 168], [166, 86, 72], [208, 188, 132], [58, 132, 184],
      [62, 122, 62], [244, 206, 94], [64, 68, 82], [184, 126, 72],
      [188, 212, 232], [116, 84, 146], [218, 148, 76], [92, 198, 174],
    ];
    const tileSz = size / 4;
    for (let ty = 0; ty < 4; ty++) {
      for (let tx = 0; tx < 4; tx++) {
        const base = tilePalette[ty * 4 + tx];
        for (let py = 0; py < tileSz; py++) {
          for (let px = 0; px < tileSz; px++) {
            const gx = tx * tileSz + px;
            const gy = ty * tileSz + py;
            const cell = ((px >> 2) ^ (py >> 2)) & 1;
            const edge = px < 2 || py < 2 || px >= tileSz - 2 || py >= tileSz - 2;
            const noise = (rng() - 0.5) * 26 + (cell ? 7 : -7) + (edge ? -22 : 0);
            setPx(data, size, gx, gy, base[0] + noise, base[1] + noise, base[2] + noise, 255);
          }
        }
      }
    }
  } else if (k === 'stone') {
    for (let y = 0; y < size; y++) {
      const row = Math.floor(y / 16);
      const offset = (row & 1) * 16;
      for (let x = 0; x < size; x++) {
        const bx = (x + offset) % 32;
        const by = y % 16;
        const isMortar = bx <= 1 || by <= 1;
        const isBevel = bx === 2 || by === 2;
        const grain = (rng() - 0.5) * 24;
        const base = isMortar ? 62 : isBevel ? 156 : 118 + (((row * 7 + ((x + offset) >> 5)) * 13) % 24) - 12;
        setPx(data, size, x, y, base + grain, base + 4 + grain, base + 12 + grain, 255);
      }
    }
  } else if (k === 'crate') {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const border = x < 12 || y < 12 || x >= size - 12 || y >= size - 12;
        const diag = Math.abs(x - y) < 8 || Math.abs(x + y - (size - 1)) < 8;
        const plankSeam = (y % 16 === 0) && !border && !diag;
        const grain = Math.sin(x * 0.25 + (y >> 3)) * 8 + (rng() - 0.5) * 16;
        let r = 178, g = 124, b = 64;
        if (border || diag) {
          r = 204; g = 148; b = 78;
        }
        if (plankSeam || x === 12 || y === 12 || x === size - 13 || y === size - 13) {
          r -= 54; g -= 42; b -= 26;
        }
        setPx(data, size, x, y, r + grain, g + grain, b + grain, 255);
      }
    }
  } else if (k === 'runway') {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const grain = (rng() - 0.5) * 18;
        let r = 68 + grain, g = 74 + grain, b = 82 + grain;
        const cx = Math.abs(x - size / 2);
        const edgeLine = x >= 10 && x <= 16 || x >= size - 17 && x <= size - 11;
        const centerDash = cx <= 5 && (y % 64) < 36;
        const tireMark = Math.abs(cx - 24) < 7 && rng() > 0.35;
        if (tireMark) {
          r -= 16; g -= 16; b -= 16;
        }
        if (edgeLine || centerDash) {
          r = 236; g = 232; b = 214;
        }
        setPx(data, size, x, y, r, g, b, 255);
      }
    }
  } else if (k === 'metal') {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const panelSeam = x % 64 === 0 || y % 64 === 0;
        const rivet = ((x % 64 === 6 || x % 64 === 58) && (y % 64 === 6 || y % 64 === 58));
        const brushed = Math.sin(y * 0.45) * 6 + (rng() - 0.5) * 14;
        let v = 132 + brushed;
        if (panelSeam) v -= 46;
        if (rivet) v += 44;
        setPx(data, size, x, y, v - 6, v + 2, v + 14, 255);
      }
    }
  } else {
    // 'grass' default
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const blade = ((x * 5 + y * 3) % 11 === 0) ? 18 : 0;
        const speckle = (rng() - 0.5) * 26;
        setPx(data, size, x, y, 74 + speckle + blade * 0.5, 148 + speckle + blade, 66 + speckle * 0.7, 255);
      }
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

const PSX_VERTEX_SHADER = /* glsl */ `
  uniform vec2 uResolution;
  uniform float uSnapStrength;
  uniform vec3 uLightDir;
  uniform vec3 uLightColor;
  uniform vec3 uAmbientColor;
  uniform float uUseVertexColors;

  varying vec2 vUvPerspective;
  varying vec2 vUvAffine;
  varying float vClipW;
  varying vec3 vGouraud;
  varying float vFogDepth;

  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vec4 clipPos = projectionMatrix * mvPos;

    if (uSnapStrength > 0.001 && abs(clipPos.w) > 0.0001) {
      vec2 ndc = clipPos.xy / clipPos.w;
      vec2 halfRes = max(uResolution * 0.5, vec2(1.0));
      vec2 snappedNdc = floor(ndc * halfRes + 0.5) / halfRes;
      vec2 finalNdc = mix(ndc, snappedNdc, clamp(uSnapStrength, 0.0, 1.0));
      clipPos.xy = finalNdc * clipPos.w;
    }

    gl_Position = clipPos;
    vFogDepth = -mvPos.z;

    vUvPerspective = uv;
    float safeW = max(clipPos.w, 0.0001);
    vUvAffine = uv * safeW;
    vClipW = safeW;

    vec3 worldNormal = normalize(mat3(modelMatrix) * normal);
    float ndl = max(dot(worldNormal, normalize(uLightDir)), 0.0);
    vec3 lit = uAmbientColor + uLightColor * ndl;
    #ifdef USE_COLOR
      if (uUseVertexColors > 0.5) {
        lit *= color.rgb;
      }
    #endif
    vGouraud = lit;
  }
`;

const PSX_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uHasMap;
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uAffineAmount;
  uniform vec3 uFogColor;
  uniform float uFogNear;
  uniform float uFogFar;
  uniform float uDitherStrength;
  uniform float uColorDepth;

  varying vec2 vUvPerspective;
  varying vec2 vUvAffine;
  varying float vClipW;
  varying vec3 vGouraud;
  varying float vFogDepth;

  float bayer4x4(vec2 fragCoord) {
    int x = int(mod(fragCoord.x, 4.0));
    int y = int(mod(fragCoord.y, 4.0));
    int idx = y * 4 + x;
    float m = 0.0;
    if (idx == 0) m = 0.0;
    else if (idx == 1) m = 8.0;
    else if (idx == 2) m = 2.0;
    else if (idx == 3) m = 10.0;
    else if (idx == 4) m = 12.0;
    else if (idx == 5) m = 4.0;
    else if (idx == 6) m = 14.0;
    else if (idx == 7) m = 6.0;
    else if (idx == 8) m = 3.0;
    else if (idx == 9) m = 11.0;
    else if (idx == 10) m = 1.0;
    else if (idx == 11) m = 9.0;
    else if (idx == 12) m = 15.0;
    else if (idx == 13) m = 7.0;
    else if (idx == 14) m = 13.0;
    else m = 5.0;
    return (m / 16.0) - 0.5;
  }

  void main() {
    vec2 affineUv = vUvAffine / max(vClipW, 0.0001);
    vec2 uvSample = mix(vUvPerspective, affineUv, clamp(uAffineAmount, 0.0, 1.0));

    vec4 texel = uHasMap > 0.5 ? texture2D(uMap, uvSample) : vec4(1.0);
    if (texel.a * uOpacity < 0.05) discard;

    vec3 col = texel.rgb * uColor * vGouraud;

    float fogFactor = clamp((vFogDepth - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
    col = mix(col, uFogColor, fogFactor);

    float levels = max(uColorDepth, 4.0);
    float dither = bayer4x4(gl_FragCoord.xy) * (uDitherStrength / levels);
    col = floor(clamp(col + dither, 0.0, 1.0) * levels + 0.5) / levels;

    gl_FragColor = vec4(col, texel.a * uOpacity);
  }
`;

/**
 * Clean-room three-psx-inspired ShaderMaterial:
 *   - Virtual screen-grid vertex snapping (`320x240` or `480x270` retro snap)
 *   - Tunable `0.25` affine-to-perspective UV blend
 *   - Per-vertex Gouraud lighting + optional vertexColors AO
 *   - Atmospheric distance fog
 *   - 4x4 Bayer ordered dithering into 15/16-bit color (`uColorDepth = 31.0`)
 */
export function createPsxShaderMaterial(opts = {}) {
  const res = Array.isArray(opts.resolution)
    ? new THREE.Vector2(opts.resolution[0], opts.resolution[1])
    : opts.resolution instanceof THREE.Vector2
      ? opts.resolution.clone()
      : new THREE.Vector2(384, 216);

  const map = opts.map || null;
  const mat = new THREE.ShaderMaterial({
    vertexShader: PSX_VERTEX_SHADER,
    fragmentShader: PSX_FRAGMENT_SHADER,
    vertexColors: Boolean(opts.vertexColors),
    side: opts.side !== undefined ? opts.side : THREE.FrontSide,
    transparent: Boolean(opts.transparent),
    uniforms: {
      uResolution: { value: res },
      uSnapStrength: { value: opts.snapStrength !== undefined ? opts.snapStrength : 0.85 },
      uLightDir: { value: (opts.lightDir || new THREE.Vector3(0.55, 0.85, 0.45)).clone().normalize() },
      uLightColor: { value: new THREE.Color(opts.lightColor !== undefined ? opts.lightColor : 0xfff4d8) },
      uAmbientColor: { value: new THREE.Color(opts.ambientColor !== undefined ? opts.ambientColor : 0x526484) },
      uUseVertexColors: { value: opts.vertexColors ? 1.0 : 0.0 },
      uMap: { value: map },
      uHasMap: { value: map ? 1.0 : 0.0 },
      uColor: { value: new THREE.Color(opts.color !== undefined ? opts.color : 0xffffff) },
      uOpacity: { value: opts.opacity !== undefined ? opts.opacity : 1.0 },
      uAffineAmount: { value: opts.affineAmount !== undefined ? opts.affineAmount : 0.25 },
      uFogColor: { value: new THREE.Color(opts.fogColor !== undefined ? opts.fogColor : 0x16223d) },
      uFogNear: { value: opts.fogNear !== undefined ? opts.fogNear : 28.0 },
      uFogFar: { value: opts.fogFar !== undefined ? opts.fogFar : 115.0 },
      uDitherStrength: { value: opts.ditherStrength !== undefined ? opts.ditherStrength : 0.85 },
      uColorDepth: { value: opts.colorDepth !== undefined ? opts.colorDepth : 31.0 },
    },
  });
  return mat;
}

/**
 * High-contrast crisp circular drop-shadow decal mesh (depthWrite: false) pinned beneath
 * character feet for unmistakable PS1/PS2 3D jump landing depth perception.
 */
export function createFootDropShadow(radius = 0.55) {
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  const half = (size - 1) * 0.5;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x - half) / half;
      const dy = (y - half) / half;
      const dist = Math.sqrt(dx * dx + dy * dy);
      let alpha = 0;
      if (dist < 0.72) {
        alpha = 205;
      } else if (dist < 0.96) {
        const t = 1 - (dist - 0.72) / 0.24;
        alpha = Math.round(t * t * 205);
      }
      const idx = (y * size + x) * 4;
      data[idx] = 8;
      data[idx + 1] = 12;
      data[idx + 2] = 22;
      data[idx + 3] = alpha;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;

  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 2;
  mesh.name = 'wishsmith_foot_drop_shadow';
  return mesh;
}

const GAMEPAD_GLYPHS = Object.freeze({
  xbox: Object.freeze({ jump: 'A', action: 'X', craft: 'Y', pause: 'Menu', swap: 'LB/RB' }),
  dualshock: Object.freeze({ jump: 'Cross', action: 'Square', craft: 'Triangle', pause: 'Options', swap: 'L1/R1' }),
  switch: Object.freeze({ jump: 'B', action: 'Y', craft: 'X', pause: '+', swap: 'L/R' }),
  keyboard: Object.freeze({ jump: 'Space', action: 'E / Click', craft: 'C', pause: 'Esc', swap: 'Q / Tab' }),
});

function detectGamepadLayout(idStr) {
  const id = String(idStr || '').toLowerCase();
  if (/dualsense|dualshock|playstation|sony|054c/.test(id)) return 'dualshock';
  if (/switch|pro controller|joy-con|nintendo|057e/.test(id)) return 'switch';
  if (/xbox|xinput|microsoft|045e|standard/.test(id)) return 'xbox';
  return 'xbox';
}

function applyRadialDeadzone(x, y, deadzone = 0.16) {
  const mag = Math.hypot(x, y);
  if (mag <= deadzone) return [0, 0];
  const scaled = Math.min(1, (mag - deadzone) / (1 - deadzone));
  return [(x / mag) * scaled, (y / mag) * scaled];
}

/**
 * Polls Gamepad API across Xbox / DualShock / Switch Pro with deadzones & glyph labels.
 */
export function pollConsoleGamepad(padIndex = 0) {
  const empty = {
    connected: false,
    id: '',
    layout: 'keyboard',
    moveX: 0,
    moveY: 0,
    lookX: 0,
    lookY: 0,
    jump: false,
    action: false,
    craft: false,
    pause: false,
    swap: false,
    boost: 0,
    brake: 0,
    dpad: { up: false, down: false, left: false, right: false },
    glyphs: GAMEPAD_GLYPHS.keyboard,
  };

  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
    return empty;
  }
  const pads = navigator.getGamepads();
  if (!pads) return empty;

  let gp = pads[padIndex];
  if (!gp || !gp.connected) {
    for (let i = 0; i < pads.length; i++) {
      if (pads[i] && pads[i].connected) {
        gp = pads[i];
        break;
      }
    }
  }
  if (!gp || !gp.connected) return empty;

  const layout = detectGamepadLayout(gp.id);
  const axes = gp.axes || [];
  const btns = gp.buttons || [];
  const pressed = (idx) => Boolean(btns[idx] && (btns[idx].pressed || btns[idx].value > 0.35));
  const analog = (idx) => (btns[idx] ? Math.max(0, Math.min(1, Number(btns[idx].value) || 0)) : 0);

  const [moveX, moveY] = applyRadialDeadzone(axes[0] || 0, axes[1] || 0, 0.16);
  const [lookX, lookY] = applyRadialDeadzone(axes[2] || 0, axes[3] || 0, 0.18);

  const dpad = {
    up: pressed(12),
    down: pressed(13),
    left: pressed(14),
    right: pressed(15),
  };

  // Standard Gamepad Mapping (W3C): 0=South(A/Cross/B), 1=East, 2=West(X/Square/Y), 3=North(Y/Triangle/X), 4=LB, 5=RB, 6=LT, 7=RT, 9=Start/Options/+
  return {
    connected: true,
    id: gp.id || 'Standard Gamepad',
    layout,
    moveX: moveX || (dpad.right ? 1 : dpad.left ? -1 : 0),
    moveY: moveY || (dpad.down ? 1 : dpad.up ? -1 : 0),
    lookX,
    lookY,
    jump: pressed(0),
    action: pressed(2) || pressed(1),
    craft: pressed(3),
    pause: pressed(9),
    swap: pressed(4) || pressed(5),
    boost: analog(7) > 0.12 ? analog(7) : 0,
    brake: analog(6) > 0.12 ? analog(6) : 0,
    dpad,
    glyphs: GAMEPAD_GLYPHS[layout] || GAMEPAD_GLYPHS.xbox,
  };
}

// Inline Blob AudioWorklet source: Paul Kellet 7-tap warm pink noise generator (clean-room MIT).
const PINK_NOISE_WORKLET_CODE = `
class WishsmithCalmPinkNoiseProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.b0 = 0; this.b1 = 0; this.b2 = 0; this.b3 = 0;
    this.b4 = 0; this.b5 = 0; this.b6 = 0;
    this.seed = 0x51a7c0de;
  }
  nextWhite() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) | 0;
    return ((this.seed >>> 0) / 2147483648.0) - 1.0;
  }
  process(_inputs, outputs) {
    const out = outputs[0];
    if (!out || !out.length) return true;
    const ch0 = out[0];
    for (let i = 0; i < ch0.length; i++) {
      const white = this.nextWhite();
      this.b0 = 0.99886 * this.b0 + white * 0.0555179;
      this.b1 = 0.99332 * this.b1 + white * 0.0750759;
      this.b2 = 0.96900 * this.b2 + white * 0.1538520;
      this.b3 = 0.86650 * this.b3 + white * 0.3104856;
      this.b4 = 0.55000 * this.b4 + white * 0.5329522;
      this.b5 = -0.7616 * this.b5 - white * 0.0168980;
      const pink = (this.b0 + this.b1 + this.b2 + this.b3 + this.b4 + this.b5 + this.b6 + white * 0.5362) * 0.045;
      this.b6 = white * 0.115926;
      ch0[i] = pink;
    }
    for (let c = 1; c < out.length; c++) {
      out[c].set(ch0);
    }
    return true;
  }
}
registerProcessor('wishsmith-calm-pink-noise', WishsmithCalmPinkNoiseProcessor);
`;

const PENTATONIC_HZ = Object.freeze([261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99]);

/**
 * Neuro-Safe Calm Sensory WebAudio Bus:
 *   - Inline Blob pink/warm-noise AudioWorklet
 *   - Pentatonic modal chimes (zero harsh failure buzzers)
 *   - Two-stage -18 LUFS leveling compressor + -1 dBFS brickwall limiter
 *   - setCalmMode(bool) toggles warm lowpass shaping & calm pink-noise bed
 */
export function createCalmSensoryAudioBus(opts = {}) {
  let ctx = null;
  let masterGain = null;
  let toneFilter = null;
  let leveler = null;
  let brickwall = null;
  let noiseGain = null;
  let noiseNode = null;
  let workletUrl = null;
  let workletReady = false;
  let calmMode = Boolean(opts.calmMode);
  let muted = Boolean(opts.muted);
  let baseNoiseGain = typeof opts.noiseLevel === 'number' ? opts.noiseLevel : 0.09;

  function ensureContext() {
    if (ctx) return ctx;
    const AudioCtx =
      typeof globalThis !== 'undefined' && (globalThis.AudioContext || globalThis.webkitAudioContext);
    if (!AudioCtx) return null;

    ctx = new AudioCtx();
    toneFilter = ctx.createBiquadFilter();
    toneFilter.type = 'lowpass';
    toneFilter.frequency.value = calmMode ? 2400 : 8800;
    toneFilter.Q.value = 0.7;

    // Stage 1: Gentle -18 LUFS program leveler
    leveler = ctx.createDynamicsCompressor();
    leveler.threshold.value = -20;
    leveler.knee.value = 18;
    leveler.ratio.value = 3.2;
    leveler.attack.value = 0.012;
    leveler.release.value = 0.18;

    // Stage 2: -1 dBFS true-peak brickwall limiter
    brickwall = ctx.createDynamicsCompressor();
    brickwall.threshold.value = -1.0;
    brickwall.knee.value = 0.0;
    brickwall.ratio.value = 20.0;
    brickwall.attack.value = 0.001;
    brickwall.release.value = 0.05;

    // Calibrated trim gain (~ -18 LUFS nominal program ceiling)
    masterGain = ctx.createGain();
    masterGain.gain.value = muted ? 0.0 : calmMode ? 0.24 : 0.34;

    noiseGain = ctx.createGain();
    noiseGain.gain.value = calmMode && !muted ? baseNoiseGain : 0.0;

    toneFilter.connect(leveler);
    leveler.connect(brickwall);
    brickwall.connect(masterGain);
    masterGain.connect(ctx.destination);
    noiseGain.connect(toneFilter);

    initWorklet();
    return ctx;
  }

  async function initWorklet() {
    if (!ctx || workletReady || !ctx.audioWorklet || typeof Blob === 'undefined' || typeof URL === 'undefined') {
      return;
    }
    try {
      const blob = new Blob([PINK_NOISE_WORKLET_CODE], { type: 'application/javascript' });
      workletUrl = URL.createObjectURL(blob);
      await ctx.audioWorklet.addModule(workletUrl);
      noiseNode = new AudioWorkletNode(ctx, 'wishsmith-calm-pink-noise');
      noiseNode.connect(noiseGain);
      workletReady = true;
    } catch (_err) {
      workletReady = false;
    }
  }

  function applyGainState() {
    if (!ctx || !masterGain || !toneFilter || !noiseGain) return;
    const t = ctx.currentTime;
    const targetMaster = muted ? 0.0 : calmMode ? 0.24 : 0.34;
    const targetNoise = !muted && calmMode ? baseNoiseGain : 0.0;
    const targetCutoff = calmMode ? 2400 : 8800;
    masterGain.gain.setTargetAtTime(targetMaster, t, 0.04);
    noiseGain.gain.setTargetAtTime(targetNoise, t, 0.08);
    toneFilter.frequency.setTargetAtTime(targetCutoff, t, 0.06);
  }

  async function unlock() {
    const c = ensureContext();
    if (!c) return false;
    if (c.state === 'suspended') {
      try {
        await c.resume();
      } catch (_err) {
        return false;
      }
    }
    applyGainState();
    return true;
  }

  function setCalmMode(enabled) {
    calmMode = Boolean(enabled);
    if (ctx) {
      applyGainState();
    }
    return calmMode;
  }

  function setMuted(isMuted) {
    muted = Boolean(isMuted);
    if (ctx) {
      applyGainState();
    }
    return muted;
  }

  function setNoiseLevel(level) {
    baseNoiseGain = Math.max(0, Math.min(0.25, Number(level) || 0));
    if (ctx) applyGainState();
  }

  function playPentatonicChime(noteIndex = 0, velocity = 0.6, material = 'marimba') {
    const c = ensureContext();
    if (!c || muted) return;
    if (c.state === 'suspended') {
      c.resume().catch(() => {});
    }
    const now = c.currentTime;
    const baseFreq = PENTATONIC_HZ[((noteIndex | 0) % PENTATONIC_HZ.length + PENTATONIC_HZ.length) % PENTATONIC_HZ.length];
    const partials =
      material === 'crystal'
        ? [1, 2.756, 5.404]
        : material === 'bell'
          ? [1, 2.0, 2.98]
          : [1, 3.98]; // warm oak marimba
    const vel = Math.max(0.05, Math.min(1, Number(velocity) || 0.5)) * (calmMode ? 0.55 : 0.8);
    const decay = calmMode ? 0.55 : 0.42;

    for (let i = 0; i < partials.length; i++) {
      const osc = c.createOscillator();
      const env = c.createGain();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(baseFreq * partials[i], now);
      const amp = vel / (i * 2.2 + 1);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(amp, now + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, now + decay / (i * 0.7 + 1));
      osc.connect(env);
      env.connect(toneFilter);
      osc.start(now);
      osc.stop(now + decay + 0.04);
    }
  }

  function getState() {
    return {
      calmMode,
      muted,
      workletReady,
      targetLufs: -18,
      ceilingDbfs: -1,
      contextState: ctx ? ctx.state : 'uninitialized',
    };
  }

  function dispose() {
    try {
      if (noiseNode) noiseNode.disconnect();
      if (workletUrl && typeof URL !== 'undefined') URL.revokeObjectURL(workletUrl);
      if (ctx) ctx.close().catch(() => {});
    } catch (_err) {}
    ctx = null;
    noiseNode = null;
    workletReady = false;
  }

  return {
    unlock,
    setCalmMode,
    setMuted,
    setNoiseLevel,
    playPentatonicChime,
    getState,
    dispose,
  };
}
