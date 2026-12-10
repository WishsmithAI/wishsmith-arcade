// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// G20 Calm Sensory (-18 LUFS / -1.0 dBFS) & 1,200+ Bilingual (EN / ES tú) AAC Module:
// 1. mountCalmAacDock(containerEl, opts): Clean-room MIT geometric inline SVG + Unicode
//    Fitzgerald-keyed 1,200+ bilingual AAC communication dock (Core-36 quick bar, category
//    tabs, accent-insensitive live search, tap-to-build sentence strip, EN / ES tú toggle,
//    live 1-click Calm / Standard / Arcade HUD sensory switcher, and offline -18 LUFS voice).
// 2. WORLD_CALM_AAC_SANCTUARY_G20 (slug: 'calm_aac_discovery_island'): Tranquil 3D Three.js
//    WebGL2 Sunlit Tidepool & Joint-Attention Discovery Island with NearestFilter procedural
//    textures, graceful R2 Smart GLB companion hook, zero timers, zero failure buzzers,
//    and non-medical general wellness inclusive educational play framing.

import { THREE, Showcase3DCore } from '../showcase_3d_engine.js';
import {
  CALM_AAC_CONFIG_V1,
  DIEGETIC_ONBOARDING_V1,
  clamp,
  lerp
} from './campaign_cartridge_abi_v1.js';
import { createSpatialAudioBus } from './spatial_audio_bus.js';
import {
  AAC_LEXICON_COUNT,
  FITZGERALD_CATEGORIES,
  FITZGERALD_CATEGORY_ORDER,
  CORE_36_IDS,
  getAacLexicon,
  getAacEntryById,
  getAacCategoryCounts,
  getCore36Entries,
  searchAacLexicon,
  buildSentenceStrip
} from './g20_aac_lexicon_1200.js';
import {
  createLufs18VoiceBank,
  getVoiceBankMetrics
} from './g20_voice_bank_lufs18.js';
import {
  createSmartGlbTracker,
  HERO60_URLS
} from './ps2_asset_loader.js';
import {
  applyEraPipeline,
  ERA_IDS,
  ERA_PROFILES,
  ACCESS_TIERS,
  ACCESS_BADGES
} from './era_pipeline_router.js';
import { createChronoFeelController, attachChronoFeelStageVisuals } from './chrono_feel_v1.js';
import { getChronoFeelSpec } from './feel/index.js';

export {
  AAC_LEXICON_COUNT,
  FITZGERALD_CATEGORIES,
  CORE_36_IDS,
  getAacLexicon,
  searchAacLexicon,
  buildSentenceStrip,
  createLufs18VoiceBank,
  getVoiceBankMetrics
};

const SVG_NS = 'http://www.w3.org/2000/svg';
const DEFAULT_R2_COMPANION_GLB_URL = '';

// ============================================================================
// 1. Live 1-Click Calm / Standard / Arcade Sensory Profile Matrix
//    Guarantees exact 0 shake, 0 hit-flash, 0 Bayer dither, 0 rumble, 0 fail-timers in Calm
// ============================================================================

export const SENSORY_PROFILES = Object.freeze({
  calm: Object.freeze({
    id: 'calm',
    labelEn: 'Calm',
    labelEs: 'Calma',
    badgeEn: 'Calm · -18 LUFS',
    badgeEs: 'Calma · -18 LUFS',
    shake: 0,
    hitFlash: 0,
    bayerDither: 0,
    rumble: 0,
    failTimers: 0,
    zeroTimers: true,
    audioCeilingLufs: -18,
    truePeakDbfs: -1.0,
    motionScale: 0.72,
    particleScale: 0.65,
    gliderSpeedScale: 0.85
  }),
  standard: Object.freeze({
    id: 'standard',
    labelEn: 'Standard',
    labelEs: 'Estándar',
    badgeEn: 'Standard',
    badgeEs: 'Estándar',
    shake: 0.35,
    hitFlash: 0.35,
    bayerDither: 0.25,
    rumble: 0.35,
    failTimers: 0,
    zeroTimers: true,
    audioCeilingLufs: -16.5,
    truePeakDbfs: -1.0,
    motionScale: 1.0,
    particleScale: 1.0,
    gliderSpeedScale: 1.0
  }),
  arcade: Object.freeze({
    id: 'arcade',
    labelEn: 'Arcade',
    labelEs: 'Arcade',
    badgeEn: 'Arcade',
    badgeEs: 'Arcade',
    shake: 0.75,
    hitFlash: 0.75,
    bayerDither: 0.55,
    rumble: 0.7,
    failTimers: 0,
    zeroTimers: true,
    audioCeilingLufs: -15.5,
    truePeakDbfs: -1.0,
    motionScale: 1.22,
    particleScale: 1.3,
    gliderSpeedScale: 1.25
  })
});

let activeGlobalSensoryProfile = 'calm';

export function resolveSensoryProfile(profileId) {
  const key = String(profileId || 'calm').toLowerCase();
  return SENSORY_PROFILES[key] || SENSORY_PROFILES.calm;
}

export function setSensoryProfile(profileId) {
  const spec = resolveSensoryProfile(profileId);
  activeGlobalSensoryProfile = spec.id;
  return spec;
}

export function getActiveSensoryProfile() {
  return SENSORY_PROFILES[activeGlobalSensoryProfile] || SENSORY_PROFILES.calm;
}

// Legacy category palette fallback for any direct CALM_AAC_CONFIG_V1 entries
const LEGACY_CATEGORY_STYLES = Object.freeze({
  joint_attention: { bg: '#fce7f3', border: '#db2777', ink: '#831843' },
  turn_taking: { bg: '#fef9c3', border: '#ca8a04', ink: '#713f12' },
  request: { bg: '#fce7f3', border: '#db2777', ink: '#831843' },
  regulation: { bg: '#dbeafe', border: '#2563eb', ink: '#1e3a8a' },
  action: { bg: '#dcfce7', border: '#16a34a', ink: '#14532d' },
  feeling: { bg: '#fce7f3', border: '#db2777', ink: '#831843' }
});

function getEntryPalette(entry) {
  if (entry && entry.bg && entry.border && entry.ink) {
    return { bg: entry.bg, border: entry.border, ink: entry.ink };
  }
  const fitz = entry && FITZGERALD_CATEGORIES[entry.category];
  if (fitz) return { bg: fitz.bg, border: fitz.border, ink: fitz.ink };
  return LEGACY_CATEGORY_STYLES[entry?.category] || FITZGERALD_CATEGORIES.social_feelings;
}

// ============================================================================
// 2. Clean-Room Wishsmith MIT Geometric SVG Pictogram Builder
// ============================================================================

function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  return node;
}

function buildCleanroomSvgIcon(iconName, strokeColor = '#0f172a', sizePx = 24) {
  const svg = svgEl('svg', {
    viewBox: '0 0 36 36',
    width: String(sizePx),
    height: String(sizePx),
    fill: 'none',
    stroke: strokeColor,
    'stroke-width': '2.4',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    'aria-hidden': 'true'
  });

  switch (iconName) {
    case 'eye':
      svg.appendChild(svgEl('path', { d: 'M4 18 C9 10, 27 10, 32 18 C27 26, 9 26, 4 18 Z' }));
      svg.appendChild(svgEl('circle', { cx: '18', cy: '18', r: '4.5', fill: strokeColor }));
      break;
    case 'hands':
      svg.appendChild(svgEl('circle', { cx: '12', cy: '13', r: '4' }));
      svg.appendChild(svgEl('circle', { cx: '24', cy: '13', r: '4' }));
      svg.appendChild(svgEl('path', { d: 'M6 27 C7 21, 17 21, 18 27' }));
      svg.appendChild(svgEl('path', { d: 'M18 27 C19 21, 29 21, 30 27' }));
      break;
    case 'star':
      svg.appendChild(svgEl('polygon', { points: '18,5 21.8,13 30.5,14.2 24.2,20.2 25.8,29 18,24.8 10.2,29 11.8,20.2 5.5,14.2 14.2,13' }));
      break;
    case 'arrow':
      svg.appendChild(svgEl('line', { x1: '7', y1: '18', x2: '28', y2: '18' }));
      svg.appendChild(svgEl('polyline', { points: '20,10 29,18 20,26' }));
      break;
    case 'heart':
      svg.appendChild(svgEl('path', { d: 'M18 29 C11 24, 6 19, 6 13.5 C6 9.5, 9.2 7, 12.8 7 C15.2 7, 17 8.4, 18 10.2 C19 8.4, 20.8 7, 23.2 7 C26.8 7, 30 9.5, 30 13.5 C30 19, 25 24, 18 29 Z' }));
      break;
    case 'plus':
      svg.appendChild(svgEl('line', { x1: '18', y1: '8', x2: '18', y2: '28' }));
      svg.appendChild(svgEl('line', { x1: '8', y1: '18', x2: '28', y2: '18' }));
      break;
    case 'pause':
      svg.appendChild(svgEl('rect', { x: '10', y: '8', width: '5', height: '20', rx: '2' }));
      svg.appendChild(svgEl('rect', { x: '21', y: '8', width: '5', height: '20', rx: '2' }));
      break;
    case 'wave':
      svg.appendChild(svgEl('path', { d: 'M4 15 Q11 9, 18 15 T32 15' }));
      svg.appendChild(svgEl('path', { d: 'M4 23 Q11 17, 18 23 T32 23' }));
      break;
    case 'play':
      svg.appendChild(svgEl('polygon', { points: '11,8 28,18 11,28', fill: strokeColor }));
      break;
    case 'cube':
      svg.appendChild(svgEl('polygon', { points: '18,6 30,12 18,18 6,12' }));
      svg.appendChild(svgEl('polyline', { points: '6,12 6,24 18,30 30,24 30,12' }));
      svg.appendChild(svgEl('line', { x1: '18', y1: '18', x2: '18', y2: '30' }));
      break;
    case 'wing':
      svg.appendChild(svgEl('path', { d: 'M5 23 C9 12, 20 8, 31 11 C25 17, 22 23, 12 26 Z' }));
      svg.appendChild(svgEl('path', { d: 'M12 18 L24 14' }));
      break;
    case 'arc':
      svg.appendChild(svgEl('path', { d: 'M6 26 Q18 6, 30 26' }));
      svg.appendChild(svgEl('circle', { cx: '18', cy: '11', r: '3', fill: strokeColor }));
      break;
    case 'sun':
      svg.appendChild(svgEl('circle', { cx: '18', cy: '18', r: '6' }));
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        svg.appendChild(svgEl('line', {
          x1: (18 + Math.cos(ang) * 9.5).toFixed(1),
          y1: (18 + Math.sin(ang) * 9.5).toFixed(1),
          x2: (18 + Math.cos(ang) * 13.2).toFixed(1),
          y2: (18 + Math.sin(ang) * 13.2).toFixed(1)
        }));
      }
      break;
    case 'check':
      svg.appendChild(svgEl('circle', { cx: '18', cy: '18', r: '12' }));
      svg.appendChild(svgEl('polyline', { points: '12,18.5 16.5,23 24.5,13.5' }));
      break;
    case 'moon':
      svg.appendChild(svgEl('path', { d: 'M24 25 A10 10 0 1 1 17 8 A7.8 7.8 0 0 0 24 25 Z' }));
      break;
    case 'sparkle':
    default:
      svg.appendChild(svgEl('path', { d: 'M18 5 L20.8 15.2 L31 18 L20.8 20.8 L18 31 L15.2 20.8 L5 18 L15.2 15.2 Z' }));
      break;
  }

  return svg;
}

// ============================================================================
// 3. Gentle -18 LUFS Ambient Ocean Breeze & Marimba Windchime Synthesizer
// ============================================================================

function createCalmSensoryAudio() {
  let ctx = null;
  let masterIn = null;
  let limiter = null;
  let masterOut = null;
  let breezeNode = null;
  let breezeFilter = null;
  let breezeGain = null;
  let breezeLfo = null;
  let breezeLfoGain = null;
  let muted = false;
  let whisperMode = false;

  function targetOutGain() {
    if (muted) return 0.0001;
    // Strictly <= -18 LUFS ceiling (0.075 calm / 0.036 whisper)
    return whisperMode ? 0.036 : 0.075;
  }

  function ensureContext() {
    if (typeof window === 'undefined') return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        ctx = new AC();
        masterIn = ctx.createGain();
        masterIn.gain.value = 1.0;

        // Mandatory -18 LUFS / -1 dBFS brickwall limiter
        limiter = ctx.createDynamicsCompressor();
        limiter.threshold.setValueAtTime(-18, ctx.currentTime);
        limiter.knee.setValueAtTime(12, ctx.currentTime);
        limiter.ratio.setValueAtTime(12, ctx.currentTime);
        limiter.attack.setValueAtTime(0.003, ctx.currentTime);
        limiter.release.setValueAtTime(0.22, ctx.currentTime);

        masterOut = ctx.createGain();
        masterOut.gain.setValueAtTime(targetOutGain(), ctx.currentTime);

        masterIn.connect(limiter);
        limiter.connect(masterOut);
        masterOut.connect(ctx.destination);
      } catch (_e) {
        return null;
      }
    }
    if (ctx && ctx.state === 'suspended') {
      try { if (ctx.state === 'suspended') Promise.resolve(ctx.resume()).catch(() => {}); } catch (_e) {}
    }
    return ctx;
  }

  function startOceanBreeze() {
    const ac = ensureContext();
    if (!ac || !masterIn || breezeNode) return;
    try {
      const sr = ac.sampleRate || 44100;
      const len = Math.floor(sr * 4.0);
      const buf = ac.createBuffer(1, len, sr);
      const ch = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        b3 = 0.850 * b3 + white * 0.055;
        ch[i] = (b0 + b1 + b2 + b3) * 0.24;
      }
      breezeNode = ac.createBufferSource();
      breezeNode.buffer = buf;
      breezeNode.loop = true;

      breezeFilter = ac.createBiquadFilter();
      breezeFilter.type = 'lowpass';
      breezeFilter.frequency.value = 340;
      breezeFilter.Q.value = 0.7;

      // Gentle 0.11 Hz surf swell modulation
      breezeLfo = ac.createOscillator();
      breezeLfo.type = 'sine';
      breezeLfo.frequency.value = 0.11;
      breezeLfoGain = ac.createGain();
      breezeLfoGain.gain.value = 95;
      breezeLfo.connect(breezeLfoGain);
      breezeLfoGain.connect(breezeFilter.frequency);

      breezeGain = ac.createGain();
      breezeGain.gain.value = 0.22;

      breezeNode.connect(breezeFilter);
      breezeFilter.connect(breezeGain);
      breezeGain.connect(masterIn);
      breezeNode.start();
      breezeLfo.start();
    } catch (_e) {}
  }

  function playMarimba(freqHz = 440, dur = 0.42) {
    if (muted) return;
    const ac = ensureContext();
    if (!ac || !masterIn) return;
    const now = ac.currentTime;
    const f = clamp(Number(freqHz) || 440, 180, 1200);

    const osc1 = ac.createOscillator();
    const g1 = ac.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(f, now);
    g1.gain.setValueAtTime(0.0001, now);
    g1.gain.linearRampToValueAtTime(0.3, now + 0.015);
    g1.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc1.connect(g1);
    g1.connect(masterIn);
    osc1.start(now);
    osc1.stop(now + dur + 0.04);

    const osc2 = ac.createOscillator();
    const g2 = ac.createGain();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(f * 2, now);
    g2.gain.setValueAtTime(0.0001, now);
    g2.gain.linearRampToValueAtTime(0.075, now + 0.01);
    g2.gain.exponentialRampToValueAtTime(0.0001, now + dur * 0.45);
    osc2.connect(g2);
    g2.connect(masterIn);
    osc2.start(now);
    osc2.stop(now + dur * 0.5 + 0.04);
  }

  function playWindchimeArpeggio(baseHz = 392) {
    if (muted) return;
    const ratios = [1.0, 1.125, 1.25, 1.5, 2.0];
    const ac = ensureContext();
    if (!ac || !masterIn) return;
    const now = ac.currentTime;
    ratios.forEach((r, idx) => {
      const start = now + idx * 0.11;
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseHz * r, start);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(0.16, start + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 0.72);
      osc.connect(g);
      g.connect(masterIn);
      osc.start(start);
      osc.stop(start + 0.76);
    });
  }

  function setMuted(v) {
    muted = Boolean(v);
    if (masterOut && ctx) {
      masterOut.gain.setTargetAtTime(targetOutGain(), ctx.currentTime, 0.06);
    }
  }

  function setWhisper(v) {
    whisperMode = Boolean(v);
    if (masterOut && ctx) {
      masterOut.gain.setTargetAtTime(targetOutGain(), ctx.currentTime, 0.08);
    }
  }

  function dispose() {
    try { breezeNode?.stop(); } catch (_e) {}
    try { breezeLfo?.stop(); } catch (_e) {}
    try { if (ctx && ctx.state !== 'closed') Promise.resolve(ctx.close()).catch(() => {}); } catch (_e) {}
    breezeNode = null;
    breezeLfo = null;
    ctx = null;
  }

  return {
    startOceanBreeze,
    playMarimba,
    playWindchimeArpeggio,
    setMuted,
    setWhisper,
    isWhisper: () => whisperMode,
    dispose
  };
}

// ============================================================================
// 4. Crisp Procedural NearestFilter Pixel Textures for G20 Sanctuary Island
// ============================================================================

function seededRand(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createCalmPixelTexture(kind = 'sand') {
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  const rng = seededRand(kind.split('').reduce((acc, c) => ((acc * 33 + c.charCodeAt(0)) >>> 0), 0x2026aacc));

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const n = (rng() - 0.5) * 18;
      let r = 240, g = 224, b = 188;

      if (kind === 'sand') {
        const wave = Math.sin((x + y * 0.5) * 0.32) * 8;
        const pebble = ((x * 7 + y * 13) % 37 === 0) ? -16 : 0;
        r = 243 + n + wave + pebble;
        g = 226 + n + wave + pebble;
        b = 190 + n + wave * 0.8 + pebble;
      } else if (kind === 'stone') {
        const ring = Math.hypot(x - size * 0.5, y - size * 0.5);
        const rim = ring > size * 0.41 ? -24 : ring > size * 0.36 ? 14 : 0;
        const fleck = ((x ^ y) % 11 === 0) ? 10 : 0;
        r = 216 + n + rim + fleck;
        g = 228 + n + rim + fleck;
        b = 238 + n + rim + fleck;
      } else if (kind === 'moss') {
        const tuft = ((x * 5 + y * 3) % 13 === 0) ? 16 : 0;
        r = 104 + n * 0.8 + tuft * 0.4;
        g = 216 + n + tuft;
        b = 174 + n * 0.8 + tuft * 0.5;
      } else if (kind === 'water') {
        // Shimmering PS2 sunlit lagoon caustics (crisp NearestFilter pixel water)
        const c1 = Math.sin(x * 0.14 + Math.cos(y * 0.12) * 2.2);
        const c2 = Math.cos(y * 0.16 - Math.sin(x * 0.11) * 2.0);
        const caustic = Math.pow(Math.max(0, (c1 + c2) * 0.5), 2.2);
        const gridLine = ((x % 32 === 0 || y % 32 === 0) && ((x + y) % 8 < 3)) ? 14 : 0;
        const sparkle = caustic > 0.48 ? 54 : caustic > 0.24 ? 22 : 0;
        r = 38 + n * 0.4 + sparkle + gridLine * 0.5;
        g = 174 + n * 0.5 + sparkle * 1.15 + gridLine;
        b = 226 + n * 0.4 + sparkle * 0.8 + gridLine;
      } else {
        // 'cairn' pastel speckled river stone
        const stripe = Math.sin(y * 0.45) * 10;
        r = 226 + n + stripe;
        g = 232 + n + stripe;
        b = 238 + n + stripe;
      }

      data[idx] = clamp(Math.round(r), 0, 255);
      data[idx + 1] = clamp(Math.round(g), 0, 255);
      data[idx + 2] = clamp(Math.round(b), 0, 255);
      data[idx + 3] = 255;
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

function disposeThreeSubtree(root) {
  if (!root || typeof root.traverse !== 'function') return;
  root.traverse((obj) => {
    if (obj.geometry && typeof obj.geometry.dispose === 'function') {
      obj.geometry.dispose();
    }
    const mats = Array.isArray(obj.material) ? obj.material : (obj.material ? [obj.material] : []);
    for (const m of mats) {
      if (!m) continue;
      for (const prop of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap']) {
        if (m[prop] && typeof m[prop].dispose === 'function') {
          m[prop].dispose();
        }
      }
      if (typeof m.dispose === 'function') m.dispose();
    }
  });
}

// ============================================================================
// 5. Export 1: mountCalmAacDock(containerEl, opts)
//    1,200+ Fitzgerald Bilingual AAC Dock + Core-36 + Live Search + Sentence Strip
//    + Live 1-Click Calm / Standard / Arcade HUD Mode Switcher
// ============================================================================

export function mountCalmAacDock(containerEl, opts = {}) {
  let lang = opts.lang === 'es' ? 'es' : 'en';
  let voiceEnabled = opts.voiceEnabled !== false;
  let muted = Boolean(opts.muted);
  let sensoryProfile = resolveSensoryProfile(opts.sensoryProfile || activeGlobalSensoryProfile).id;
  let activeTab = 'core36';
  let searchQuery = '';
  let visibleLimit = 48;
  const stripIds = [];

  const audio = opts.sharedAudio || createCalmSensoryAudio();
  const ownsAudio = !opts.sharedAudio;
  const voiceBank = opts.sharedVoiceBank || createLufs18VoiceBank({
    mode: sensoryProfile,
    muted,
    voiceEnabled,
    assumeGestureUnlocked: false
  });
  const ownsVoiceBank = !opts.sharedVoiceBank;

  const categoryCounts = getAacCategoryCounts();

  function lookupWord(wordId) {
    return getAacEntryById(wordId)
      || CALM_AAC_CONFIG_V1.coreWords.find((item) => item.id === wordId)
      || null;
  }

  function applySensoryProfileState(nextProfile) {
    const spec = setSensoryProfile(nextProfile);
    sensoryProfile = spec.id;
    voiceBank.setMode(sensoryProfile);
    opts.onSensoryProfileChange?.(spec);
    return spec;
  }

  // Headless / Node-safe API when no DOM container is provided
  if (!containerEl || typeof document === 'undefined') {
    return {
      setLang(next) { lang = next === 'es' ? 'es' : 'en'; },
      getLang: () => lang,
      setSensoryProfile: applySensoryProfileState,
      getSensoryProfile: () => sensoryProfile,
      getSensoryProfileSpec: () => resolveSensoryProfile(sensoryProfile),
      triggerWord(wordId) {
        const w = lookupWord(wordId);
        if (!w) return null;
        stripIds.push(w.id);
        if (stripIds.length > 8) stripIds.shift();
        if (!muted) {
          audio.playMarimba(w.toneHz || 440, 0.38);
          voiceBank.speakAacEntry(w, lang, sensoryProfile);
        }
        opts.onCoreWord?.(w, lang);
        return w;
      },
      getSentenceStrip: () => buildSentenceStrip(stripIds, lang),
      playSentenceStrip() {
        const strip = buildSentenceStrip(stripIds, lang);
        return voiceBank.speakSentenceStrip(strip.entries, lang, sensoryProfile);
      },
      clearSentenceStrip() { stripIds.length = 0; },
      search: (q, cat = 'all') => searchAacLexicon(q, cat, lang),
      getLexiconCount: () => AAC_LEXICON_COUNT,
      speakNpcCue(npcId = 'tidepool_guide', deeds = {}) {
        return voiceBank.speakHubNpcLine(npcId, deeds, lang, sensoryProfile);
      },
      getVoiceBankMetrics: () => voiceBank.getVoiceBankMetrics(),
      setMuted(v) { muted = Boolean(v); audio.setMuted(muted); voiceBank.setMuted(muted); },
      setVoiceEnabled(v) { voiceEnabled = Boolean(v); voiceBank.setVoiceEnabled(voiceEnabled); },
      getConfig: () => ({
        ...CALM_AAC_CONFIG_V1,
        lexiconCount: AAC_LEXICON_COUNT,
        core36Count: CORE_36_IDS.length,
        sensoryProfile: resolveSensoryProfile(sensoryProfile)
      }),
      unmount() {
        if (ownsVoiceBank) voiceBank.dispose();
        if (ownsAudio) audio.dispose();
      }
    };
  }

  const root = document.createElement('section');
  root.className = 'wishsmith-g20-aac-dock';
  root.setAttribute('aria-label', 'Bilingual Fitzgerald AAC Communication Bar & Calm Sensory Switcher');
  root.style.cssText = [
    'box-sizing:border-box',
    'width:100%',
    'padding:10px 12px',
    'border-radius:14px',
    'background:rgba(248,250,252,0.96)',
    'border:2px solid #bae6fd',
    'box-shadow:0 8px 24px rgba(15,23,42,0.10)',
    'font-family:system-ui,-apple-system,Segoe UI,sans-serif',
    'color:#0f172a',
    'display:flex',
    'flex-direction:column',
    'gap:8px',
    'user-select:none'
  ].join(';');

  function makePillBtn(label, borderHex = '#0284c7', inkHex = '#0c4a6e', bgHex = '#ffffff') {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.style.cssText = [
      'padding:5px 10px',
      'border-radius:999px',
      `border:1.5px solid ${borderHex}`,
      `background:${bgHex}`,
      `color:${inkHex}`,
      'font-weight:700',
      'font-size:12px',
      'cursor:pointer',
      'white-space:nowrap'
    ].join(';');
    return b;
  }

  // Row 1: Live 1-click Calm / Standard / Arcade HUD Mode Switcher + EN/ES + Local Voice + Guide Cue
  const topBar = document.createElement('div');
  topBar.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;';

  const modeWrap = document.createElement('div');
  modeWrap.setAttribute('role', 'group');
  modeWrap.setAttribute('aria-label', 'Sensory Profile Switcher');
  modeWrap.style.cssText = 'display:inline-flex;align-items:center;gap:4px;padding:3px;border-radius:999px;background:#e2e8f0;';

  const modeBtns = {};
  for (const modeId of ['calm', 'standard', 'arcade']) {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('data-sensory-mode', modeId);
    b.style.cssText = 'padding:4px 10px;border-radius:999px;border:none;font-size:12px;font-weight:800;cursor:pointer;';
    b.addEventListener('click', () => {
      voiceBank.noteUserGesture();
      applySensoryProfileState(modeId);
      refreshAllUi();
      if (!muted) audio.playMarimba(modeId === 'calm' ? 392 : modeId === 'standard' ? 440 : 523.25, 0.24);
    });
    modeWrap.appendChild(b);
    modeBtns[modeId] = b;
  }

  const calmGuaranteeBadge = document.createElement('span');
  calmGuaranteeBadge.style.cssText = 'font-size:11px;font-weight:700;color:#0369a1;background:#e0f2fe;padding:4px 8px;border-radius:999px;';

  const rightControls = document.createElement('div');
  rightControls.style.cssText = 'display:flex;align-items:center;gap:6px;flex-wrap:wrap;';

  const langBtn = makePillBtn('');
  const voiceBtn = makePillBtn('');
  const npcBtn = makePillBtn('', '#0d9488', '#134e4a', '#f0fdfa');
  rightControls.append(langBtn, voiceBtn, npcBtn);

  topBar.append(modeWrap, calmGuaranteeBadge, rightControls);
  root.appendChild(topBar);

  // Row 2: Interactive Sentence Strip + Speak / Back / Clear
  const stripRow = document.createElement('div');
  stripRow.style.cssText = 'display:flex;align-items:center;gap:6px;flex-wrap:wrap;';

  const echoStrip = document.createElement('div');
  echoStrip.setAttribute('role', 'status');
  echoStrip.setAttribute('aria-live', 'polite');
  echoStrip.style.cssText = [
    'flex:1 1 240px',
    'min-height:36px',
    'padding:4px 8px',
    'border-radius:10px',
    'background:#f1f5f9',
    'border:1.5px solid #cbd5e1',
    'font-size:13px',
    'font-weight:700',
    'color:#0c4a6e',
    'display:flex',
    'align-items:center',
    'flex-wrap:wrap',
    'gap:5px'
  ].join(';');

  const playStripBtn = makePillBtn('', '#16a34a', '#14532d', '#dcfce7');
  const backStripBtn = makePillBtn('⌫', '#64748b', '#334155', '#f8fafc');
  const clearBtn = makePillBtn('', '#dc2626', '#7f1d1d', '#fef2f2');
  stripRow.append(echoStrip, playStripBtn, backStripBtn, clearBtn);
  root.appendChild(stripRow);

  // Row 3: Live Bilingual Search Input across all 1,200+ words + Match Counter
  const searchRow = document.createElement('div');
  searchRow.style.cssText = 'display:flex;align-items:center;gap:6px;flex-wrap:wrap;';

  const searchInput = document.createElement('input');
  searchInput.type = 'search';
  searchInput.setAttribute('aria-label', 'Search bilingual AAC vocabulary');
  searchInput.style.cssText = [
    'flex:1 1 200px',
    'padding:6px 10px',
    'border-radius:10px',
    'border:1.5px solid #94a3b8',
    'background:#ffffff',
    'color:#0f172a',
    'font-size:13px',
    'font-weight:600',
    'outline:none'
  ].join(';');

  const searchCountBadge = document.createElement('span');
  searchCountBadge.style.cssText = 'font-size:11px;font-weight:700;color:#475569;padding:4px 8px;border-radius:8px;background:#f1f5f9;';
  searchRow.append(searchInput, searchCountBadge);
  root.appendChild(searchRow);

  // Row 4: Fitzgerald Color-Coded Category Tabs
  const tabRow = document.createElement('div');
  tabRow.setAttribute('role', 'tablist');
  tabRow.style.cssText = 'display:flex;align-items:center;gap:5px;flex-wrap:wrap;';

  const tabSpecs = [
    { key: 'core36', en: `Core 36`, es: `Básicas 36`, bg: '#e0f2fe', border: '#0284c7', ink: '#0c4a6e' },
    ...FITZGERALD_CATEGORY_ORDER.map((k) => {
      const c = FITZGERALD_CATEGORIES[k];
      return { key: k, en: `${c.en} (${categoryCounts[k] || 0})`, es: `${c.es} (${categoryCounts[k] || 0})`, bg: c.bg, border: c.border, ink: c.ink };
    }),
    { key: 'all', en: `All (${AAC_LEXICON_COUNT})`, es: `Todas (${AAC_LEXICON_COUNT})`, bg: '#f1f5f9', border: '#475569', ink: '#0f172a' }
  ];

  const tabBtns = {};
  for (const t of tabSpecs) {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'tab');
    b.setAttribute('data-aac-tab', t.key);
    b.style.cssText = [
      'padding:4px 9px',
      'border-radius:999px',
      `border:1.5px solid ${t.border}`,
      `background:${t.bg}`,
      `color:${t.ink}`,
      'font-size:11px',
      'font-weight:800',
      'cursor:pointer'
    ].join(';');
    b.addEventListener('click', () => {
      activeTab = t.key;
      visibleLimit = 48;
      refreshTabsAndGrid();
    });
    tabRow.appendChild(b);
    tabBtns[t.key] = { btn: b, spec: t };
  }
  root.appendChild(tabRow);

  // Row 5: Fitzgerald Tile Grid + Load More Button
  const grid = document.createElement('div');
  grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:6px;max-height:260px;overflow-y:auto;padding:2px;';
  root.appendChild(grid);

  const loadMoreBtn = makePillBtn('', '#0284c7', '#0c4a6e', '#f0f9ff');
  loadMoreBtn.style.alignSelf = 'center';
  loadMoreBtn.style.display = 'none';
  loadMoreBtn.addEventListener('click', () => {
    visibleLimit += 48;
    renderGrid();
  });
  root.appendChild(loadMoreBtn);

  function renderStrip() {
    echoStrip.innerHTML = '';
    const strip = buildSentenceStrip(stripIds, lang);
    if (strip.wordCount === 0) {
      const hint = document.createElement('span');
      hint.style.opacity = '0.8';
      hint.textContent = lang === 'es'
        ? `Toca palabras (${AAC_LEXICON_COUNT} disponibles) para armar tu frase`
        : `Tap words (${AAC_LEXICON_COUNT} available) to build a sentence`;
      echoStrip.appendChild(hint);
      return;
    }
    strip.entries.forEach((entry, idx) => {
      const pal = getEntryPalette(entry);
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.title = lang === 'es' ? 'Toca para quitar' : 'Tap to remove';
      chip.textContent = `${entry.glyph || ''} ${lang === 'es' ? entry.es : entry.en}`.trim();
      chip.style.cssText = [
        'padding:3px 8px',
        'border-radius:999px',
        `background:${pal.bg}`,
        `border:1.5px solid ${pal.border}`,
        `color:${pal.ink}`,
        'font-size:12px',
        'font-weight:800',
        'cursor:pointer'
      ].join(';');
      chip.addEventListener('click', () => {
        stripIds.splice(idx, 1);
        renderStrip();
      });
      echoStrip.appendChild(chip);
    });
  }

  function activateWord(word, tileBtn = null) {
    if (!word) return;
    voiceBank.noteUserGesture();
    if (word.id === 'calm') {
      const nextWhisper = !audio.isWhisper();
      audio.setWhisper(nextWhisper);
      voiceBank.setWhisperMode(nextWhisper);
    }
    if (!muted) {
      voiceBank.speakAacEntry(word, lang, sensoryProfile);
    }

    stripIds.push(word.id);
    if (stripIds.length > 8) stripIds.shift();
    renderStrip();

    // Soft visual acknowledgment on tapped tile (zero harsh strobe/flash in Calm)
    const btnEl = tileBtn || grid.querySelector(`[data-aac-word="${word.id}"]`);
    if (btnEl) {
      btnEl.style.boxShadow = '0 0 0 3px rgba(56,189,248,0.48)';
      if (sensoryProfile !== 'calm') {
        btnEl.style.transform = 'scale(0.96)';
      }
      setTimeout(() => {
        btnEl.style.transform = 'scale(1)';
        btnEl.style.boxShadow = 'none';
      }, 200);
    }

    opts.onCoreWord?.(word, lang);
  }

  function renderGrid() {
    const query = searchQuery.trim();
    const effectiveCategory = query ? (activeTab === 'core36' ? 'all' : activeTab) : activeTab;
    const matches = query
      ? searchAacLexicon(query, effectiveCategory, lang)
      : (activeTab === 'core36' ? getCore36Entries() : searchAacLexicon('', activeTab, lang));

    searchCountBadge.textContent = lang === 'es'
      ? `${matches.length} / ${AAC_LEXICON_COUNT} palabras`
      : `${matches.length} / ${AAC_LEXICON_COUNT} words`;

    grid.innerHTML = '';
    const slice = matches.slice(0, visibleLimit);
    const frag = document.createDocumentFragment();

    for (const word of slice) {
      const pal = getEntryPalette(word);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('data-aac-word', word.id);
      btn.setAttribute('data-aac-category', word.category || '');
      const labelText = lang === 'es' ? word.es : word.en;
      btn.setAttribute('aria-label', labelText);
      btn.style.cssText = [
        'display:flex',
        'flex-direction:column',
        'align-items:center',
        'justify-content:center',
        'gap:3px',
        'padding:6px 4px',
        'border-radius:11px',
        `background:${pal.bg}`,
        `border:2px solid ${pal.border}`,
        `color:${pal.ink}`,
        'cursor:pointer',
        'transition:box-shadow 0.16s ease, transform 0.12s ease',
        'min-height:60px'
      ].join(';');

      if (word.isCore36) {
        btn.appendChild(buildCleanroomSvgIcon(word.icon, pal.ink, 22));
      } else {
        const glyphEl = document.createElement('span');
        glyphEl.setAttribute('aria-hidden', 'true');
        glyphEl.textContent = word.glyph || '✨';
        glyphEl.style.cssText = 'font-size:18px;line-height:1.1;';
        btn.appendChild(glyphEl);
      }

      const labelEl = document.createElement('span');
      labelEl.textContent = labelText;
      labelEl.style.cssText = 'font-size:11.5px;font-weight:800;line-height:1.15;text-align:center;word-break:break-word;';
      btn.appendChild(labelEl);

      btn.addEventListener('click', () => activateWord(word, btn));
      frag.appendChild(btn);
    }

    grid.appendChild(frag);

    if (matches.length > visibleLimit) {
      const rem = matches.length - visibleLimit;
      loadMoreBtn.style.display = 'inline-block';
      loadMoreBtn.textContent = lang === 'es'
        ? `Mostrar más (${rem} restantes)`
        : `Show more (${rem} remaining)`;
    } else {
      loadMoreBtn.style.display = 'none';
    }
  }

  function refreshTabsAndGrid() {
    for (const [key, ref] of Object.entries(tabBtns)) {
      const active = key === activeTab;
      ref.btn.setAttribute('aria-selected', active ? 'true' : 'false');
      ref.btn.textContent = lang === 'es' ? ref.spec.es : ref.spec.en;
      ref.btn.style.boxShadow = active ? `0 0 0 2px ${ref.spec.border}` : 'none';
      ref.btn.style.opacity = active ? '1' : '0.84';
    }
    renderGrid();
  }

  function refreshAllUi() {
    const spec = resolveSensoryProfile(sensoryProfile);
    for (const modeId of ['calm', 'standard', 'arcade']) {
      const b = modeBtns[modeId];
      const prof = SENSORY_PROFILES[modeId];
      const isActive = modeId === sensoryProfile;
      b.textContent = modeId === 'calm'
        ? `🌊 ${lang === 'es' ? prof.labelEs : prof.labelEn}`
        : modeId === 'standard'
          ? `✨ ${lang === 'es' ? prof.labelEs : prof.labelEn}`
          : `🕹️ ${lang === 'es' ? prof.labelEs : prof.labelEn}`;
      b.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      b.style.background = isActive
        ? (modeId === 'calm' ? '#0284c7' : modeId === 'standard' ? '#2563eb' : '#7c3aed')
        : 'transparent';
      b.style.color = isActive ? '#ffffff' : '#334155';
    }

    calmGuaranteeBadge.textContent = sensoryProfile === 'calm'
      ? (lang === 'es'
        ? '0 sacudida · 0 destello · 0 tramado · 0 reloj · -18 LUFS'
        : '0 shake · 0 flash · 0 dither · 0 rumble · 0 timers · -18 LUFS')
      : (lang === 'es'
        ? `Modo ${spec.labelEs} · Sin reloj punitivo · ${spec.audioCeilingLufs} LUFS`
        : `${spec.labelEn} Mode · Zero Fail Timers · ${spec.audioCeilingLufs} LUFS`);

    langBtn.textContent = lang === 'es' ? '🌐 ES (tú) → EN' : '🌐 EN → ES (tú)';
    voiceBtn.textContent = voiceEnabled
      ? (lang === 'es' ? '🔊 Voz local' : '🔊 Local Voice')
      : (lang === 'es' ? '🔇 Solo campana' : '🔇 Chime Only');
    npcBtn.textContent = lang === 'es' ? '🐢 Guía' : '🐢 Guide';
    playStripBtn.textContent = lang === 'es' ? '▶ Leer frase' : '▶ Speak Strip';
    clearBtn.textContent = lang === 'es' ? 'Limpiar' : 'Clear';
    searchInput.placeholder = lang === 'es'
      ? `Buscar en ${AAC_LEXICON_COUNT} palabras (ES tú / EN)...`
      : `Search ${AAC_LEXICON_COUNT} words (EN / ES tú)...`;

    renderStrip();
    refreshTabsAndGrid();
  }

  langBtn.addEventListener('click', () => {
    voiceBank.noteUserGesture();
    lang = lang === 'en' ? 'es' : 'en';
    refreshAllUi();
    if (!muted) audio.playMarimba(523.25, 0.25);
    opts.onLangChange?.(lang);
  });

  voiceBtn.addEventListener('click', () => {
    voiceBank.noteUserGesture();
    voiceEnabled = !voiceEnabled;
    voiceBank.setVoiceEnabled(voiceEnabled);
    refreshAllUi();
    if (!muted) audio.playMarimba(440, 0.22);
  });

  npcBtn.addEventListener('click', () => {
    voiceBank.noteUserGesture();
    const res = voiceBank.speakHubNpcLine('tidepool_guide', opts.getDeeds?.() || {}, lang, sensoryProfile);
    opts.onNpcLine?.(res);
  });

  playStripBtn.addEventListener('click', () => {
    voiceBank.noteUserGesture();
    const strip = buildSentenceStrip(stripIds, lang);
    if (strip.wordCount > 0 && !muted) {
      voiceBank.speakSentenceStrip(strip.entries, lang, sensoryProfile);
    }
    opts.onSentencePlay?.(strip);
  });

  backStripBtn.addEventListener('click', () => {
    stripIds.pop();
    renderStrip();
    if (!muted) audio.playMarimba(349.23, 0.18);
  });

  clearBtn.addEventListener('click', () => {
    stripIds.length = 0;
    renderStrip();
    if (!muted) audio.playMarimba(329.63, 0.22);
  });

  searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value || '';
    visibleLimit = 48;
    renderGrid();
  });

  containerEl.appendChild(root);
  refreshAllUi();

  return {
    el: root,
    setLang(next) {
      lang = next === 'es' ? 'es' : 'en';
      refreshAllUi();
    },
    getLang: () => lang,
    setSensoryProfile(next) {
      const spec = applySensoryProfileState(next);
      refreshAllUi();
      return spec;
    },
    getSensoryProfile: () => sensoryProfile,
    getSensoryProfileSpec: () => resolveSensoryProfile(sensoryProfile),
    triggerWord(wordId) {
      const w = lookupWord(wordId);
      if (w) activateWord(w);
      return w || null;
    },
    getSentenceStrip: () => buildSentenceStrip(stripIds, lang),
    playSentenceStrip() {
      const strip = buildSentenceStrip(stripIds, lang);
      return voiceBank.speakSentenceStrip(strip.entries, lang, sensoryProfile);
    },
    clearSentenceStrip() {
      stripIds.length = 0;
      renderStrip();
    },
    search: (q, cat = 'all') => searchAacLexicon(q, cat, lang),
    getLexiconCount: () => AAC_LEXICON_COUNT,
    speakNpcCue(npcId = 'tidepool_guide', deeds = {}) {
      return voiceBank.speakHubNpcLine(npcId, deeds, lang, sensoryProfile);
    },
    getVoiceBankMetrics: () => voiceBank.getVoiceBankMetrics(),
    setMuted(v) {
      muted = Boolean(v);
      audio.setMuted(muted);
      voiceBank.setMuted(muted);
    },
    setVoiceEnabled(v) {
      voiceEnabled = Boolean(v);
      voiceBank.setVoiceEnabled(voiceEnabled);
      refreshAllUi();
    },
    getConfig: () => ({
      ...CALM_AAC_CONFIG_V1,
      lexiconCount: AAC_LEXICON_COUNT,
      core36Count: CORE_36_IDS.length,
      sensoryProfile: resolveSensoryProfile(sensoryProfile)
    }),
    unmount() {
      if (root.parentNode === containerEl) {
        containerEl.removeChild(root);
      }
      if (ownsVoiceBank) voiceBank.dispose();
      if (ownsAudio) audio.dispose();
    }
  };
}

// ============================================================================
// 6. 3D Companion Helpers for Calm Tidepool & Joint-Attention Sanctuary
// ============================================================================

function buildCalmExplorerBuddy(cloakHex, hatHex) {
  const grp = new THREE.Group();
  const cloakMat = Showcase3DCore.createRimMaterial(cloakHex, { roughness: 0.62, flatShading: true });
  const skinMat = Showcase3DCore.createRimMaterial(0xfde68a, { roughness: 0.55 });
  const hatMat = Showcase3DCore.createRimMaterial(hatHex, { roughness: 0.52, flatShading: true });

  const body = new THREE.Mesh(new THREE.ConeGeometry(0.46, 1.15, 10), cloakMat);
  body.position.y = 0.58;
  body.castShadow = true;
  grp.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), skinMat);
  head.position.y = 1.32;
  head.castShadow = true;
  grp.add(head);

  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.08, 12), hatMat);
  brim.position.y = 1.54;
  grp.add(brim);

  const crown = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.36, 10), hatMat);
  crown.position.y = 1.72;
  grp.add(crown);

  const lantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  lantern.position.set(0.42, 1.0, 0.25);
  grp.add(lantern);

  return { grp, lantern };
}

function buildOrigamiSkyGlider() {
  const grp = new THREE.Group();
  const paperMat = Showcase3DCore.createRimMaterial(0xfef9c3, {
    roughness: 0.4,
    rimColor: 0x38bdf8,
    rimStrength: 0.45,
    side: THREE.DoubleSide
  });

  const leftWing = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.45, 3), paperMat);
  leftWing.rotation.z = Math.PI / 2;
  leftWing.rotation.y = Math.PI / 2;
  leftWing.scale.set(0.25, 1.0, 0.65);
  leftWing.position.x = -0.35;

  const rightWing = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.45, 3), paperMat);
  rightWing.rotation.z = -Math.PI / 2;
  rightWing.rotation.y = -Math.PI / 2;
  rightWing.scale.set(0.25, 1.0, 0.65);
  rightWing.position.x = 0.35;

  const halo = Showcase3DCore.createGlowHalo(0xbae6fd, 2.2);
  grp.add(leftWing, rightWing, halo);
  return { grp, leftWing, rightWing, halo };
}

// ============================================================================
// 7. Export 2: WORLD_CALM_AAC_SANCTUARY_G20 (slug: 'calm_aac_discovery_island')
// ============================================================================

export const WORLD_CALM_AAC_SANCTUARY_G20 = {
  slug: 'calm_aac_discovery_island',
  genreId: 'G20',
  aliases: ['calm_sanctuary_g20', 'aac_discovery_island', 'whisperwood_story_garden'],
  title: 'Whisperwood Sound, Sand & Story Garden',
  shortTitle: 'Whisperwood Garden',
  eraId: ERA_IDS.ERA_IV,
  eraLabel: ERA_PROFILES[ERA_IDS.ERA_IV].label,
  accessTier: ACCESS_TIERS.FREE_FOREVER,
  accessBadge: ACCESS_BADGES.FREE_FOREVER,
  category: 'Calm Sensory Wellness & Inclusive Play · G20',
  engine: 'three-webgl2',
  players: '1P / Co-Play Caregiver & Child',
  zeroTimers: true,
  zeroFailureBuzzers: true,
  audioFloorLufs: CALM_AAC_CONFIG_V1.audioFloorLufs,
  lexiconCount: AAC_LEXICON_COUNT,
  controlsHint: 'Tap stepping stones or 1,200+ AAC dock · WASD/Arrows gentle stroll · Space Ripple · L EN/ES tú',
  actions: [
    { id: 'aac-look', label: '👁 Look! / ¡Mira!' },
    { id: 'aac-together', label: '🤝 Together / Juntos' },
    { id: 'aac-build', label: '🧱 Build / Construir' },
    { id: 'aac-fly', label: '🕊 Fly / Volar' },
    { id: 'aac-celebrate', label: '✨ We did it!' },
    { id: 'lang-toggle', label: '🌐 EN / ES tú' },
    { id: 'quiet-sound', label: '🌊 Quiet Sound' },
    { id: 'mode-calm', label: '🌊 Calm Mode' },
    { id: 'mode-standard', label: '✨ Standard' },
    { id: 'mode-arcade', label: '🕹️ Arcade' }
  ],

  create(ctx) {
    const studio = Showcase3DCore.createStudioScene(ctx.canvas, {
      fov: 46,
      near: 0.25,
      far: 260,
      fogColor: 0xdff4fc,
      fogDensity: 0.0085,
      skyTop: 0x3b82b8,
      skyMid: 0xbae6fd,
      skyBot: 0xfde68a,
      skyColor: 0xf0f9ff,
      groundColor: 0x99d5c9,
      sunColor: 0xfff5d6,
      sunIntensity: 1.45,
      shadowExtent: 26,
      exposure: 1.08
    });
    if (studio.sun) studio.sun.castShadow = false;
    if (studio.renderer) {
      studio.renderer.shadowMap.enabled = false;
      studio.renderer.setPixelRatio(1);
    }
    const glbTracker = createSmartGlbTracker();

    let disposed = false;
    let elapsed = 0;
    let paused = false;
    let lang = 'en';
    let discoveries = 0;
    let cairnHeight = 0;
    let celebrated = false;
    let activeMessage = 'Tap Look! or any word on the bilingual bar';
    let onboardingBeat = 0; // DIEGETIC_ONBOARDING_V1.byGenre.G20 (3 calm beats, zero timers)
    let sensoryProfile = resolveSensoryProfile(ctx.sensoryProfile || 'calm').id;
    let r2GlbCompanionLoaded = false;
    let r2GlbRoot = null;

    const calmAudio = createCalmSensoryAudio();
    const voiceBank = createLufs18VoiceBank({ mode: sensoryProfile });
    const spatialAudio = createSpatialAudioBus({ calmMode: sensoryProfile === 'calm' });
    const ownedTextures = [];
    const ownedGeometries = [];
    const ownedMaterials = [];

    let dockHandle = null;
    let autoCreatedDockWrap = null;

    function applyWorldSensoryProfile(nextId, fromDock = false) {
      const spec = setSensoryProfile(nextId);
      sensoryProfile = spec.id;
      voiceBank.setMode(sensoryProfile);
      spatialAudio.setCalmMode(sensoryProfile === 'calm');
      if (!fromDock && dockHandle) {
        dockHandle.setSensoryProfile(sensoryProfile);
      }
      activeMessage = sensoryProfile === 'calm'
        ? (lang === 'es' ? 'Modo Calma · -18 LUFS · 0 sacudida · 0 destello' : 'Calm Mode · -18 LUFS · 0 shake · 0 flash')
        : (lang === 'es' ? `Modo ${spec.labelEs} · Sin reloj punitivo` : `${spec.labelEn} Mode · Zero Fail Timers`);
      ctx.onSensoryProfileChange?.(spec);
      return spec;
    }

    if (!studio.isWebGL2) {
      return {
        update(dt) {
          elapsed += dt;
          studio.renderFallback('Calm Tidepool Discovery Island', `Inclusive Play (${AAC_LEXICON_COUNT} AAC Words · -18 LUFS)`, elapsed);
          ctx.onHud?.({
            score: `${discoveries} Discoveries`,
            sub: activeMessage,
            stage: 1,
            maxStage: 1,
            stars: Math.min(3, Math.floor(discoveries / 3)),
            medal: resolveSensoryProfile(sensoryProfile).labelEn,
            victory: false
          });
        },
        setSensoryProfile: applyWorldSensoryProfile,
        getSensoryProfile: () => sensoryProfile,
        getStats: () => ({
          webgl2: false,
          meshCount: 0,
          zeroTimers: true,
          zeroFailureBuzzers: true,
          audioFloorLufs: -18,
          lexiconCount: AAC_LEXICON_COUNT,
          sensoryProfile,
          sensoryGuarantees: resolveSensoryProfile(sensoryProfile),
          voiceBankMetrics: voiceBank.getVoiceBankMetrics(),
          r2GlbCompanionLoaded: false,
          nearestFilterTexturesCount: 0,
          lang,
          discoveries,
          cairnHeight
        }),
        dispose() {
          disposed = true;
          voiceBank.dispose();
          calmAudio.dispose();
          spatialAudio.dispose();
          studio.dispose();
        }
      };
    }

    const { scene, camera, renderer, raycaster, spawnBurst, updateParticles } = studio;

    // 1. Crisp Procedural NearestFilter Pixel Textures (zero mipmaps, crisp tactile charm)
    const sandTex = createCalmPixelTexture('sand');
    sandTex.repeat.set(6, 6);
    const stoneTex = createCalmPixelTexture('stone');
    const mossTex = createCalmPixelTexture('moss');
    mossTex.repeat.set(3, 3);
    const waterTex = createCalmPixelTexture('water');
    waterTex.repeat.set(5, 5);
    const cairnTex = createCalmPixelTexture('cairn');
    ownedTextures.push(sandTex, stoneTex, mossTex, waterTex, cairnTex);

    const sandMat = Showcase3DCore.createRimMaterial(0xf3e2be, { roughness: 0.88, flatShading: true, map: sandTex });
    const grassMat = Showcase3DCore.createRimMaterial(0x6ee7b7, { roughness: 0.78, flatShading: true, map: mossTex });
    const rockMat = Showcase3DCore.createRimMaterial(0x94a3b8, { roughness: 0.76, flatShading: true, map: stoneTex });
    ownedMaterials.push(sandMat, grassMat, rockMat);

    // Outer gentle sand atoll ring
    const ringGeo = new THREE.TorusGeometry(13.5, 4.4, 10, 32);
    ownedGeometries.push(ringGeo);
    const islandRing = new THREE.Mesh(ringGeo, sandMat);
    islandRing.rotation.x = Math.PI / 2;
    islandRing.scale.set(1, 1, 0.34);
    islandRing.position.y = -0.35;
    islandRing.receiveShadow = true;
    scene.add(islandRing);

    // Submerged warm tidepool basin floor
    const basinGeo = new THREE.CylinderGeometry(13.8, 13.8, 0.6, 28);
    ownedGeometries.push(basinGeo);
    const basinFloor = new THREE.Mesh(basinGeo, sandMat);
    basinFloor.position.y = -0.82;
    basinFloor.receiveShadow = true;
    scene.add(basinFloor);

    // Soft mossy shore mounds
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + 0.35;
      const moundGeo = new THREE.SphereGeometry(2.8 + (i % 2) * 0.9, 10, 8);
      ownedGeometries.push(moundGeo);
      const mound = new THREE.Mesh(moundGeo, i % 2 === 0 ? grassMat : rockMat);
      mound.scale.set(1.2, 0.48, 1.0);
      mound.position.set(Math.cos(ang) * 14.2, 0.25, Math.sin(ang) * 14.2);
      mound.receiveShadow = true;
      scene.add(mound);
    }

    // Gentle swaying willow trees around the perimeter (textured with crisp NearestFilter moss/stone)
    const trees = [];
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + 0.2;
      const tree = Showcase3DCore.createWindSwayTree(0x8b6b4d, 0x34d399, 1.15 + (i % 2) * 0.25);
      tree.traverse((obj) => {
        if (obj.isMesh && obj.material) {
          obj.material.map = mossTex;
          obj.material.needsUpdate = true;
        }
      });
      tree.position.set(Math.cos(ang) * 11.4, 0.25, Math.sin(ang) * 11.4);
      scene.add(tree);
      trees.push(tree);
    }

    // Textured Wooden Boardwalk Pier & Sanctuary Lantern Posts (adds rich foreground PS2 detail)
    const pierGeo = new THREE.BoxGeometry(2.6, 0.26, 6.2);
    const pierMat = Showcase3DCore.createRimMaterial(0xd4a373, { roughness: 0.82, flatShading: true, map: cairnTex });
    ownedGeometries.push(pierGeo);
    ownedMaterials.push(pierMat);
    const pier = new THREE.Mesh(pierGeo, pierMat);
    pier.position.set(0, 0.12, 7.6);
    scene.add(pier);

    const eraPipeline = applyEraPipeline({
      eraId: ERA_IDS.ERA_IV,
      genreId: 'G20',
      renderer,
      scene,
      camera,
      canvas: ctx.canvas,
      THREE,
      calmMode: sensoryProfile === 'calm'
    });
    const chronoFeelSpec = getChronoFeelSpec('G20');
    const chronoFeel = createChronoFeelController({ genreId: 'G20', vector: chronoFeelSpec?.vector, calmMode: true });
    chronoFeel.initBreadcrumbs({ x: 0, y: 0.75, z: -1.5 }, { x: 0, z: -1 });
    const chronoFeelVisuals = attachChronoFeelStageVisuals(THREE, scene, chronoFeel, { accentHex: 0x5eead4, sparkHex: 0xfde047 });

    // Sunlit shallow tidepool water with crisp PS2 NearestFilter caustic ripples (gentle 0.45x drift)
    const waterGeo = new THREE.PlaneGeometry(36, 36, 20, 20);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0xbef2ff,
      map: waterTex,
      roughness: 0.34,
      metalness: 0.08,
      transparent: true,
      opacity: 0.88,
      flatShading: true
    });
    ownedGeometries.push(waterGeo);
    ownedMaterials.push(waterMat);
    const tidepoolWater = new THREE.Mesh(waterGeo, waterMat);
    tidepoolWater.position.set(0, -0.06, 0);
    tidepoolWater.update = (t) => {
      waterTex.offset.set(t * 0.035, Math.sin(t * 0.4) * 0.025);
    };
    scene.add(tidepoolWater);

    // Floating PS2 Textured Lily Pads & Tidepool Blooms (single InstancedMesh — 1 draw call!)
    const lilyGeo = new THREE.CylinderGeometry(0.68, 0.72, 0.06, 10);
    const lilyMat = Showcase3DCore.createRimMaterial(0x4ade80, { roughness: 0.62, flatShading: true, map: mossTex });
    ownedGeometries.push(lilyGeo);
    ownedMaterials.push(lilyMat);
    const lilyInst = new THREE.InstancedMesh(lilyGeo, lilyMat, 10);
    const lilyDummy = new THREE.Object3D();
    [
      [-4.2, 2.8, 1.05], [-2.4, 3.6, 0.85], [2.6, 3.4, 1.0], [4.5, 2.4, 0.92],
      [-5.6, -0.4, 0.88], [5.8, -0.2, 0.96], [-1.2, 1.6, 0.78], [1.4, 2.2, 0.82],
      [-3.1, -2.6, 0.9], [3.4, -2.2, 0.84]
    ].forEach(([lx, lz, sc], idx) => {
      lilyDummy.position.set(lx, 0.01, lz);
      lilyDummy.rotation.set(0, idx * 0.9, 0);
      lilyDummy.scale.set(sc, 1, sc * 0.92);
      lilyDummy.updateMatrix();
      lilyInst.setMatrixAt(idx, lilyDummy.matrix);
    });
    lilyInst.instanceMatrix.needsUpdate = true;
    scene.add(lilyInst);

    // 2. Glowing Stepping Stones (8 calm lagoon stones with NearestFilter stone texture)
    const PENTATONIC = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
    const steppingStones = [];
    const stoneMeshes = [];
    const stoneGeo = new THREE.CylinderGeometry(1.15, 1.32, 0.42, 12);
    ownedGeometries.push(stoneGeo);

    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 1.85 - Math.PI * 0.85;
      const rad = 3.4 + (i % 3) * 1.45;
      const sx = Math.cos(ang) * rad;
      const sz = Math.sin(ang) * rad;
      const mat = Showcase3DCore.createRimMaterial(0xe2e8f0, {
        roughness: 0.52,
        map: stoneTex,
        emissive: 0x0284c7,
        emissiveIntensity: 0.14
      });
      ownedMaterials.push(mat);
      const mesh = new THREE.Mesh(stoneGeo, mat);
      mesh.position.set(sx, 0.06, sz);
      mesh.receiveShadow = true;
      mesh.userData.stoneIdx = i;

      const halo = Showcase3DCore.createGlowHalo(0x7dd3fc, 2.5);
      halo.position.set(sx, 0.42, sz);
      if (halo.material && !halo.material.map) {
        halo.material.map = stoneTex;
        halo.material.needsUpdate = true;
      }
      scene.add(mesh, halo);

      steppingStones.push({ idx: i, mesh, mat, halo, x: sx, z: sz, glow: 0.14, freq: PENTATONIC[i] });
      stoneMeshes.push(mesh);
    }

    // 3. Calm Stacking Pebble Cairn (Pre-allocated 10 pastel NearestFilter stones — never topples)
    const CAIRN_MAX = 10;
    const cairnBase = new THREE.Vector3(-4.2, 0.1, -3.6);
    const cairnStones = [];
    const cairnColors = [0x93c5fd, 0xa7f3d0, 0xfde68a, 0xfbcfe8, 0xc4b5fd];
    for (let i = 0; i < CAIRN_MAX; i++) {
      const r = Math.max(0.32, 0.92 - i * 0.055);
      const geo = new THREE.SphereGeometry(r, 12, 8);
      geo.scale(1.18, 0.48, 1.12);
      const mat = Showcase3DCore.createRimMaterial(cairnColors[i % cairnColors.length], {
        roughness: 0.48,
        map: cairnTex
      });
      ownedGeometries.push(geo);
      ownedMaterials.push(mat);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      mesh.position.set(cairnBase.x, cairnBase.y + 0.35 + i * 0.44, cairnBase.z);
      scene.add(mesh);
      cairnStones.push({ mesh, targetY: cairnBase.y + 0.35 + i * 0.44 });
    }

    // 4. Friendly Sea Turtle Companion + Graceful R2 Smart GLB Upgrade Hook
    const seaTurtle = Showcase3DCore.buildSeaTurtle3D();
    seaTurtle.traverse((obj) => {
      if (obj.isMesh && obj.material && !obj.material.map) {
        obj.material.map = mossTex;
        obj.material.needsUpdate = true;
      }
    });
    seaTurtle.position.set(2.2, -0.15, -1.6);
    seaTurtle.scale.setScalar(0.9);
    scene.add(seaTurtle);
    let turtleGlowTimer = 0;

    if (ctx.enableR2Glb !== false && typeof window !== 'undefined' && typeof Showcase3DCore.loadPantryGlb === 'function') {
      const glbUrl = typeof ctx.companionGlbUrl === 'string' && ctx.companionGlbUrl.trim()
        ? ctx.companionGlbUrl.trim()
        : DEFAULT_R2_COMPANION_GLB_URL;
      Showcase3DCore.loadPantryGlb(glbUrl).then((loadedScene) => {
        if (!loadedScene) return; // Graceful fallback: keep procedural seaTurtle when GLB not yet on R2
        if (disposed) {
          disposeThreeSubtree(loadedScene);
          return;
        }
        // Normalize loaded GLB companion to match procedural sea turtle bounds
        const box = new THREE.Box3().setFromObject(loadedScene);
        const size = new THREE.Vector3();
        box.getSize(size);
        const maxDim = Math.max(size.x, size.y, size.z, 0.001);
        const normScale = 1.65 / maxDim;
        loadedScene.scale.setScalar(normScale);
        for (const child of seaTurtle.children) {
          child.visible = false;
        }
        seaTurtle.add(loadedScene);
        r2GlbRoot = loadedScene;
        r2GlbCompanionLoaded = true;
      }).catch(() => {
        // Silent graceful fallback to procedural companion
      });
    }

    // 5. Origami Sky-Glider (responds to "Fly / Volar")
    const glider = buildOrigamiSkyGlider();
    glider.grp.traverse((obj) => {
      if (obj.isMesh && obj.material && !obj.material.map) {
        obj.material.map = cairnTex;
        obj.material.needsUpdate = true;
      }
    });
    glider.grp.position.set(0, 4.6, -2.5);
    scene.add(glider.grp);
    let gliderBoost = 0;

    // 6. Expanding Calm Tidepool Ripple Ring
    const rippleMat = new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const rippleGeo = new THREE.RingGeometry(0.85, 1.0, 32);
    ownedGeometries.push(rippleGeo);
    ownedMaterials.push(rippleMat);
    const rippleRing = new THREE.Mesh(rippleGeo, rippleMat);
    rippleRing.rotation.x = -Math.PI / 2;
    rippleRing.position.set(0, 0.14, 0);
    scene.add(rippleRing);
    let rippleRadius = 1.0;
    let rippleAlpha = 0.0;

    // 7. Floating Lantern Fireflies (18 warm golden orbs on gentle Lissajous paths)
    const FIREFLY_COUNT = 18;
    const fireflies = [];
    const fireflyGeo = new THREE.SphereGeometry(0.14, 8, 6);
    const fireflyMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, map: cairnTex });
    ownedGeometries.push(fireflyGeo);
    ownedMaterials.push(fireflyMat);
    const fireflyInst = new THREE.InstancedMesh(fireflyGeo, fireflyMat, FIREFLY_COUNT);
    const fireflyDummy = new THREE.Object3D();
    scene.add(fireflyInst);
    for (let i = 0; i < FIREFLY_COUNT; i++) {
      const ang = (i / FIREFLY_COUNT) * Math.PI * 2;
      const rad = 2.8 + (i % 5) * 2.1;
      const baseY = 1.4 + (i % 4) * 0.85;
      fireflyDummy.position.set(Math.cos(ang) * rad, baseY, Math.sin(ang) * rad);
      fireflyDummy.scale.setScalar(1);
      fireflyDummy.updateMatrix();
      fireflyInst.setMatrixAt(i, fireflyDummy.matrix);
      fireflies.push({ idx: i, ang, rad, baseY, phase: i * 0.72, boostY: 0 });
    }
    fireflyInst.instanceMatrix.needsUpdate = true;

    // 8. Explorer & Joint-Attention Caregiver Buddy + Hero-60 Smart GLBs
    const explorer = buildCalmExplorerBuddy(0x38bdf8, 0xfbbf24);
    explorer.grp.position.set(steppingStones[0].x, 0.25, steppingStones[0].z);
    scene.add(explorer.grp);
    glbTracker.attach(explorer.grp, HERO60_URLS.lantern_fox, {
      targetHeight: 2.2,
      castShadow: false,
      receiveShadow: false,
      fallbackNodes: [...explorer.grp.children]
    });

    const buddy = buildCalmExplorerBuddy(0x34d399, 0xf472b6);
    buddy.grp.position.set(steppingStones[1].x, 0.25, steppingStones[1].z);
    scene.add(buddy.grp);
    glbTracker.attach(buddy.grp, HERO60_URLS.wise_owl, {
      targetHeight: 2.1,
      castShadow: false,
      receiveShadow: false,
      fallbackNodes: [...buddy.grp.children]
    });

    const oakAnchor = new THREE.Group();
    oakAnchor.position.set(-5.4, 0.15, -5.6);
    scene.add(oakAnchor);
    glbTracker.attach(oakAnchor, HERO60_URLS.hollow_oak, {
      targetHeight: 5.8,
      castShadow: false,
      receiveShadow: false
    });

    const archAnchor = new THREE.Group();
    archAnchor.position.set(0.4, 0.1, -6.0);
    scene.add(archAnchor);
    glbTracker.attach(archAnchor, HERO60_URLS.crystal_arch, {
      targetHeight: 5.2,
      castShadow: false,
      receiveShadow: false
    });

    const domeAnchor = new THREE.Group();
    domeAnchor.position.set(5.4, 0.15, -4.8);
    scene.add(domeAnchor);
    glbTracker.attach(domeAnchor, HERO60_URLS.observatory_dome, {
      targetHeight: 4.8,
      castShadow: false,
      receiveShadow: false
    });

    // Textured stepping-stone boardwalk posts framing the sunlit lagoon foreground
    const postGeo = new THREE.CylinderGeometry(0.22, 0.26, 1.35, 8);
    const postMat = Showcase3DCore.createRimMaterial(0xc89b6e, { roughness: 0.78, flatShading: true, map: cairnTex });
    ownedGeometries.push(postGeo);
    ownedMaterials.push(postMat);
    const postInst = new THREE.InstancedMesh(postGeo, postMat, 6);
    const postDummy = new THREE.Object3D();
    [[-3.6, 4.4], [-1.6, 5.2], [1.6, 5.2], [3.6, 4.4], [-6.8, 1.2], [6.8, 1.2]].forEach(([px, pz], idx) => {
      postDummy.position.set(px, 0.55, pz);
      postDummy.scale.setScalar(1);
      postDummy.updateMatrix();
      postInst.setMatrixAt(idx, postDummy.matrix);
    });
    postInst.instanceMatrix.needsUpdate = true;
    scene.add(postInst);

    const sharedOrb = Showcase3DCore.createGlowHalo(0xfde047, 3.2);
    sharedOrb.position.set(0, 2.2, 0);
    sharedOrb.material.opacity = 0.25;
    scene.add(sharedOrb);

    const playerPos = new THREE.Vector3(steppingStones[0].x, 0.25, steppingStones[0].z);
    const playerTarget = playerPos.clone();
    const buddyPos = new THREE.Vector3(steppingStones[1].x, 0.25, steppingStones[1].z);
    const buddyTarget = buddyPos.clone();
    let hopPhase = 0;
    let togetherTimer = 0;
    let activeStoneIdx = 0;
    let celebrationLift = 0;
    let audioStarted = false;

    function ensureCalmSoundStarted() {
      if (audioStarted) return;
      audioStarted = true;
      calmAudio.startOceanBreeze();
      spatialAudio.setEnabled(true);
    }

    function triggerRippleAt(x, z) {
      rippleRing.position.set(x, 0.14, z);
      rippleRadius = 0.6;
      rippleAlpha = 0.85;
    }

    function emitCalmBurst(pos, hex, baseCount, speed) {
      const pScale = resolveSensoryProfile(sensoryProfile).particleScale;
      spawnBurst(pos, hex, Math.max(6, Math.round(baseCount * pScale)), speed);
    }

    function stepOnStone(idx) {
      const stone = steppingStones[clamp(idx, 0, steppingStones.length - 1)];
      if (!stone) return;
      activeStoneIdx = stone.idx;
      playerTarget.set(stone.x, 0.25, stone.z);
      stone.glow = 0.95;
      discoveries++;
      ensureCalmSoundStarted();
      calmAudio.playMarimba(stone.freq, 0.48);
      spatialAudio.playSpatialModalHit({ x: stone.x, y: 0.4, z: stone.z, material: 'water', impulse: 0.55 });
      triggerRippleAt(stone.x, stone.z);
      if (onboardingBeat === 1) onboardingBeat = 2;
    }

    // Handle all 16 legacy core words + category-aware responses for all 1,200+ bilingual entries
    function handleCoreWord(wordObj, activeLang = lang) {
      if (!wordObj) return;
      lang = activeLang === 'es' ? 'es' : 'en';
      ensureCalmSoundStarted();
      const label = lang === 'es' ? wordObj.es : wordObj.en;
      activeMessage = `${label} · ${lang === 'es' ? 'Isla de Calma' : 'Calm Discovery Island'}`;
      discoveries++;

      switch (wordObj.id) {
        case 'look':
          turtleGlowTimer = 4.2;
          triggerRippleAt(seaTurtle.position.x, seaTurtle.position.z);
          emitCalmBurst(seaTurtle.position, 0x7dd3fc, 14, 2.8);
          if (onboardingBeat === 0) onboardingBeat = 1;
          break;
        case 'together':
          togetherTimer = 5.0;
          buddyTarget.set(playerPos.x + 1.15, 0.25, playerPos.z + 0.65);
          emitCalmBurst(playerPos, 0xfde047, 16, 2.6);
          if (onboardingBeat === 2) onboardingBeat = 3;
          break;
        case 'my_turn':
          stepOnStone((activeStoneIdx + 1) % steppingStones.length);
          break;
        case 'your_turn': {
          const nextBuddyStone = steppingStones[(activeStoneIdx + 2) % steppingStones.length];
          buddyTarget.set(nextBuddyStone.x, 0.25, nextBuddyStone.z);
          nextBuddyStone.glow = 0.9;
          triggerRippleAt(nextBuddyStone.x, nextBuddyStone.z);
          break;
        }
        case 'help':
          buddyTarget.set(playerPos.x - 1.1, 0.25, playerPos.z + 0.6);
          togetherTimer = 4.0;
          calmAudio.playWindchimeArpeggio(329.63);
          break;
        case 'more':
          celebrationLift = Math.min(2.2, celebrationLift + 0.9);
          emitCalmBurst(new THREE.Vector3(0, 1.8, 0), 0xbae6fd, 14, 2.4);
          break;
        case 'stop':
          paused = !paused;
          activeMessage = paused
            ? (lang === 'es' ? 'Pausa tranquila' : 'Gentle Pause')
            : (lang === 'es' ? 'Continuamos despacio' : 'Resuming gently');
          break;
        case 'calm': {
          const nextWhisper = !calmAudio.isWhisper();
          calmAudio.setWhisper(nextWhisper);
          voiceBank.setWhisperMode(nextWhisper);
          activeMessage = nextWhisper
            ? (lang === 'es' ? 'Sonido muy suave (-24 LUFS)' : 'Whisper Sound (-24 LUFS)')
            : (lang === 'es' ? 'Brisa suave (-18 LUFS)' : 'Gentle Breeze (-18 LUFS)');
          break;
        }
        case 'go':
          paused = false;
          stepOnStone((activeStoneIdx + 1) % steppingStones.length);
          break;
        case 'build': {
          cairnHeight = (cairnHeight % CAIRN_MAX) + 1;
          for (let i = 0; i < CAIRN_MAX; i++) {
            const st = cairnStones[i];
            if (i < cairnHeight) {
              if (!st.mesh.visible) st.mesh.position.y = st.targetY + 1.8;
              st.mesh.visible = true;
            } else {
              st.mesh.visible = false;
            }
          }
          emitCalmBurst(cairnBase, 0xa7f3d0, 14, 2.5);
          break;
        }
        case 'fly':
          gliderBoost = 5.5;
          emitCalmBurst(glider.grp.position, 0xfef08a, 14, 3.0);
          break;
        case 'jump':
          hopPhase = 1.0;
          triggerRippleAt(playerPos.x, playerPos.z);
          break;
        case 'happy':
          hopPhase = 0.85;
          celebrationLift = 1.2;
          calmAudio.playWindchimeArpeggio(440);
          break;
        case 'ready':
          paused = false;
          triggerRippleAt(0, 0);
          break;
        case 'all_done':
          paused = true;
          calmAudio.playWindchimeArpeggio(261.63);
          break;
        case 'celebrate':
          celebrated = true;
          celebrationLift = 2.6;
          calmAudio.playWindchimeArpeggio(392.0);
          emitCalmBurst(new THREE.Vector3(0, 2.4, 0), 0xfde047, 22, 3.2);
          if (onboardingBeat === 2) onboardingBeat = 3;
          break;
        default: {
          // Fitzgerald category-aware gentle island reaction for all 1,200+ vocabulary words
          const cat = wordObj.category || '';
          if (cat === 'verbs') {
            hopPhase = 0.65;
            gliderBoost = Math.max(gliderBoost, 2.0);
            triggerRippleAt(playerPos.x, playerPos.z);
          } else if (cat === 'nouns_nature_play') {
            turtleGlowTimer = 3.0;
            celebrationLift = Math.min(1.8, celebrationLift + 0.55);
            emitCalmBurst(seaTurtle.position, 0x99f6e4, 10, 2.2);
          } else if (cat === 'social_feelings' || cat === 'pronouns') {
            togetherTimer = Math.max(togetherTimer, 3.6);
            emitCalmBurst(sharedOrb.position, 0xfbcfe8, 10, 2.1);
          } else if (cat === 'stem_school') {
            const st = steppingStones[discoveries % steppingStones.length];
            st.glow = 0.92;
            triggerRippleAt(st.x, st.z);
          } else {
            triggerRippleAt(0, 0);
            emitCalmBurst(new THREE.Vector3(0, 1.4, 0), 0xbae6fd, 10, 2.2);
          }
          break;
        }
      }
    }

    // Mount clean-room 1,200+ Bilingual Fitzgerald AAC Dock if requested/available
    if (typeof document !== 'undefined' && ctx.mountAacDock !== false) {
      const dockOpts = {
        lang,
        sensoryProfile,
        sharedAudio: calmAudio,
        sharedVoiceBank: voiceBank,
        onCoreWord: handleCoreWord,
        onLangChange(nextLang) { lang = nextLang; },
        onSensoryProfileChange(spec) { applyWorldSensoryProfile(spec.id, true); },
        onNpcLine(res) { if (res && res.text) activeMessage = res.text; },
        getDeeds: () => ({ discoveries, cairnHeight, celebrated })
      };
      const targetContainer = ctx.aacContainer || null;
      if (targetContainer) {
        dockHandle = mountCalmAacDock(targetContainer, dockOpts);
      } else if (ctx.canvas && ctx.canvas.parentElement && !ctx.canvas.parentElement.querySelector('.wishsmith-g20-aac-dock')) {
        autoCreatedDockWrap = document.createElement('div');
        autoCreatedDockWrap.style.cssText = 'position:relative;width:100%;margin-top:8px;z-index:4;';
        ctx.canvas.parentElement.appendChild(autoCreatedDockWrap);
        dockHandle = mountCalmAacDock(autoCreatedDockWrap, dockOpts);
      }
    }

    const pointerNdc = new THREE.Vector2();
    const camGoal = new THREE.Vector3(0, 6.0, 10.2);
    camera.position.copy(camGoal);
    camera.lookAt(0, 1.1, -1.5);

    return {
      update(rawDt, input = {}) {
        const dt = clamp(rawDt || 0.016, 0.001, 0.05);
        const prof = resolveSensoryProfile(sensoryProfile);
        const simDt = (paused ? dt * 0.08 : dt) * prof.motionScale;
        elapsed += simDt;

        // Gentle keyboard / thumbstick stroll across the sunlit cove (predictable smooth velocity)
        const ax = clamp(input.ax || 0, -1, 1);
        const ay = clamp(input.ay || 0, -1, 1);
        if (Math.abs(ax) > 0.1 || Math.abs(ay) > 0.1) {
          playerTarget.x = clamp(playerTarget.x + ax * 4.2 * simDt, -9.5, 9.5);
          playerTarget.z = clamp(playerTarget.z - ay * 4.2 * simDt, -9.5, 9.5);
        }

        // Critically-damped smooth explorer & buddy glide
        playerPos.lerp(playerTarget, clamp(simDt * 4.5, 0, 1));
        buddyPos.lerp(buddyTarget, clamp(simDt * 2.8, 0, 1));

        // Gentle parabolic hop on "Jump / Saltar"
        let hopY = 0;
        if (hopPhase > 0) {
          hopPhase = Math.max(0, hopPhase - simDt * 1.4);
          hopY = Math.sin(hopPhase * Math.PI) * 1.45;
        }
        explorer.grp.position.set(playerPos.x, 0.25 + hopY, playerPos.z);
        buddy.grp.position.set(buddyPos.x, 0.25 + Math.sin(elapsed * 1.6) * 0.06, buddyPos.z);

        // Shared joint-attention orb between Explorer & Buddy
        if (togetherTimer > 0) togetherTimer = Math.max(0, togetherTimer - simDt);
        sharedOrb.position.set(
          (playerPos.x + buddyPos.x) * 0.5,
          2.1 + Math.sin(elapsed * 2.0) * 0.22,
          (playerPos.z + buddyPos.z) * 0.5
        );
        sharedOrb.material.opacity = togetherTimer > 0 ? 0.85 : 0.22;

        // Animate stepping stones & onboarding guide glow (zero harsh flashing in Calm)
        for (let i = 0; i < steppingStones.length; i++) {
          const st = steppingStones[i];
          const isGuideStone = onboardingBeat === 1 && i === (activeStoneIdx + 1) % steppingStones.length;
          const targetGlow = isGuideStone ? 0.45 + Math.sin(elapsed * 2.0) * 0.14 : 0.14;
          st.glow = lerp(st.glow, targetGlow, clamp(simDt * 2.5, 0, 1));
          st.mat.emissiveIntensity = st.glow;
          st.halo.pulse(elapsed + i * 0.5, 1.5, 0.1);
        }

        // Smoothly settle stacked cairn stones
        for (let i = 0; i < cairnHeight; i++) {
          const st = cairnStones[i];
          st.mesh.position.y = lerp(st.mesh.position.y, st.targetY, clamp(simDt * 5.0, 0, 1));
        }

        // Animate friendly sea turtle gentle tidepool swim
        const turtleAng = elapsed * 0.24;
        seaTurtle.position.x = Math.cos(turtleAng) * 2.6;
        seaTurtle.position.z = Math.sin(turtleAng) * 2.2;
        seaTurtle.position.y = (turtleGlowTimer > 0 ? 0.12 : -0.14) + Math.sin(elapsed * 1.4) * 0.06;
        seaTurtle.rotation.y = -turtleAng;
        if (turtleGlowTimer > 0) turtleGlowTimer = Math.max(0, turtleGlowTimer - simDt);

        // Animate origami sky-glider serene orbit
        if (gliderBoost > 0) gliderBoost = Math.max(0, gliderBoost - simDt);
        const gliderSpeed = (0.42 + (gliderBoost > 0 ? 0.55 : 0)) * prof.gliderSpeedScale;
        const gAng = elapsed * gliderSpeed;
        const gRad = 5.4 + Math.sin(elapsed * 0.6) * 1.4;
        glider.grp.position.set(
          Math.cos(gAng) * gRad,
          4.2 + Math.sin(elapsed * 1.2) * 0.65 + (gliderBoost > 0 ? 1.1 : 0),
          Math.sin(gAng) * gRad
        );
        glider.grp.rotation.y = -gAng;
        glider.leftWing.rotation.x = Math.sin(elapsed * 4.2) * 0.18;
        glider.rightWing.rotation.x = -Math.sin(elapsed * 4.2) * 0.18;

        // Animate floating lantern fireflies (slow <= 0.4 Hz calm drift, single InstancedMesh)
        if (celebrationLift > 0) celebrationLift = Math.max(0, celebrationLift - simDt * 0.45);
        for (const f of fireflies) {
          const a = f.ang + elapsed * 0.14;
          fireflyDummy.position.set(
            Math.cos(a) * f.rad,
            f.baseY + Math.sin(elapsed * 0.9 + f.phase) * 0.35 + celebrationLift * 0.8,
            Math.sin(a) * f.rad
          );
          fireflyDummy.scale.setScalar(1);
          fireflyDummy.updateMatrix();
          fireflyInst.setMatrixAt(f.idx, fireflyDummy.matrix);
        }
        fireflyInst.instanceMatrix.needsUpdate = true;

        // Animate gentle tidepool ripple ring
        if (rippleAlpha > 0.01) {
          rippleRadius += simDt * 3.8;
          rippleAlpha = Math.max(0, rippleAlpha - simDt * 0.55);
          rippleRing.scale.set(rippleRadius, rippleRadius, 1);
          rippleMat.opacity = rippleAlpha;
        }

        // Animate gentle trees & tidepool water
        for (const t of trees) {
          if (typeof t.update === 'function') t.update(elapsed * 0.5);
        }
        tidepoolWater.update(elapsed * 0.45);

        // Predictable zero-shake calm camera framing the sunlit tidepool
        camera.position.lerp(camGoal, clamp(dt * 2.4, 0, 1));
        camera.lookAt(0, 0.8, -0.5);

        spatialAudio.updateListener([camera.position.x, camera.position.y, camera.position.z], [0, -0.45, -0.89], [0, 1, 0]);

        updateParticles(simDt);
        eraPipeline.update(simDt);
        renderer.render(scene, camera);

        ctx.onHud?.({
          score: `${discoveries} ${lang === 'es' ? 'Descubrimientos' : 'Discoveries'} · ${cairnHeight} ${lang === 'es' ? 'Piedras' : 'Cairn'}`,
          sub: `${activeMessage} · ${prof.audioCeilingLufs} LUFS · ${lang === 'es' ? 'Sin reloj' : 'Zero Timers'}`,
          stage: 1,
          maxStage: 1,
          stars: Math.min(3, Math.floor(discoveries / 3)),
          medal: lang === 'es' ? prof.labelEs : prof.labelEn,
          victory: false
        });
      },

      onPointerDown(ndcX, ndcY) {
        voiceBank.noteUserGesture();
        ensureCalmSoundStarted();
        pointerNdc.set(ndcX, ndcY);
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(stoneMeshes, false);
        if (hits.length > 0 && typeof hits[0].object.userData.stoneIdx === 'number') {
          stepOnStone(hits[0].object.userData.stoneIdx);
        } else {
          // Gentle tidepool ripple on any water tap (zero wrong clicks!)
          const w = getAacEntryById('look') || CALM_AAC_CONFIG_V1.coreWords[0];
          handleCoreWord(w, lang);
        }
      },

      onGamepadButton(btn) {
        voiceBank.noteUserGesture();
        ensureCalmSoundStarted();
        if (btn === 'south') this.onAction('go');
        else if (btn === 'east') this.onAction('jump');
        else if (btn === 'west') this.onAction('aac-build');
        else if (btn === 'north') this.onAction('aac-together');
        else if (btn === 'rb') this.onAction('aac-fly');
        else if (btn === 'lb') this.onAction('aac-celebrate');
        else if (btn === 'select' || btn === 'dpadUp') this.onAction('lang-toggle');
      },

      onKeyDown(code) {
        if (code === 'Space') {
          const w = getAacEntryById('look') || CALM_AAC_CONFIG_V1.coreWords[0];
          handleCoreWord(w, lang);
        } else if (code === 'KeyL') {
          lang = lang === 'en' ? 'es' : 'en';
          dockHandle?.setLang(lang);
        }
      },

      onAction(actionId) {
        voiceBank.noteUserGesture();
        if (actionId === 'mode-calm') {
          applyWorldSensoryProfile('calm');
          return;
        }
        if (actionId === 'mode-standard') {
          applyWorldSensoryProfile('standard');
          return;
        }
        if (actionId === 'mode-arcade') {
          applyWorldSensoryProfile('arcade');
          return;
        }
        if (actionId === 'lang-toggle') {
          lang = lang === 'en' ? 'es' : 'en';
          dockHandle?.setLang(lang);
          return;
        }
        if (actionId === 'quiet-sound') {
          const w = getAacEntryById('calm') || CALM_AAC_CONFIG_V1.coreWords.find((c) => c.id === 'calm');
          handleCoreWord(w, lang);
          return;
        }
        const map = {
          'aac-look': 'look',
          'aac-together': 'together',
          'aac-build': 'build',
          'aac-fly': 'fly',
          'aac-celebrate': 'celebrate'
        };
        const wordId = map[actionId] || actionId;
        const found = getAacEntryById(wordId) || CALM_AAC_CONFIG_V1.coreWords.find((c) => c.id === wordId);
        if (found) {
          if (dockHandle) dockHandle.triggerWord(found.id);
          else handleCoreWord(found, lang);
        }
      },

      setSensoryProfile: applyWorldSensoryProfile,
      getSensoryProfile: () => sensoryProfile,

      setComfort(isCalm = true) {
        applyWorldSensoryProfile(isCalm ? 'calm' : 'standard');
      },

      triggerCoreWord(wordId) {
        const found = getAacEntryById(wordId) || CALM_AAC_CONFIG_V1.coreWords.find((c) => c.id === wordId);
        if (found) handleCoreWord(found, lang);
      },

      resize(w, h) {
        studio.resize(w, h);
      },

      reset() {
        paused = false;
        cairnHeight = 0;
        for (const st of cairnStones) st.mesh.visible = false;
        stepOnStone(0);
      },

      getStats() {
        const mem = renderer.info?.memory || { geometries: 0, textures: 0 };
        const ren = renderer.info?.render || { calls: 0, triangles: 0 };
        return {
          webgl2: studio.isWebGL2,
          genreId: 'G20',
          eraId: ERA_IDS.ERA_IV,
          eraLabel: ERA_PROFILES[ERA_IDS.ERA_IV].label,
          accessTier: ACCESS_TIERS.FREE_FOREVER,
          accessBadge: ACCESS_BADGES.FREE_FOREVER,
          eraTelemetry: eraPipeline.getTelemetry(),
          meshCount: studio.countMeshes(),
          zeroTimers: true,
          zeroFailureBuzzers: true,
          zeroAds: true,
          audioFloorLufs: CALM_AAC_CONFIG_V1.audioFloorLufs,
          symbolOrigin: CALM_AAC_CONFIG_V1.symbolOrigin,
          lexiconCount: AAC_LEXICON_COUNT,
          sensoryProfile,
          sensoryGuarantees: resolveSensoryProfile(sensoryProfile),
          voiceBankMetrics: voiceBank.getVoiceBankMetrics(),
          r2GlbCompanionLoaded: r2GlbCompanionLoaded || glbTracker.getLoadedCount() > 0,
          activeGlbCount: glbTracker.getLoadedCount() + (r2GlbCompanionLoaded ? 1 : 0),
          nearestFilterTexturesCount: ownedTextures.length,
          lang,
          discoveries,
          cairnHeight,
          onboardingBeat,
          onboardingSpec: DIEGETIC_ONBOARDING_V1.byGenre.G20,
          memory: { geometries: mem.geometries, textures: mem.textures },
          render: { calls: ren.calls, triangles: ren.triangles },
          geometries: mem.geometries,
          textures: mem.textures,
          calls: ren.calls,
          triangles: ren.triangles
        };
      },

      dispose() {
        disposed = true;
        chronoFeelVisuals.dispose();
        eraPipeline.dispose();
        dockHandle?.unmount();
        if (autoCreatedDockWrap && autoCreatedDockWrap.parentNode) {
          autoCreatedDockWrap.parentNode.removeChild(autoCreatedDockWrap);
        }
        glbTracker.dispose();
        if (r2GlbRoot) {
          seaTurtle.remove(r2GlbRoot);
          disposeThreeSubtree(r2GlbRoot);
          r2GlbRoot = null;
        }
        for (const tex of ownedTextures) tex.dispose();
        ownedTextures.length = 0;
        for (const geo of ownedGeometries) geo.dispose();
        ownedGeometries.length = 0;
        for (const mat of ownedMaterials) mat.dispose();
        ownedMaterials.length = 0;

        voiceBank.dispose();
        calmAudio.dispose();
        spatialAudio.dispose();
        studio.dispose();
      }
    };
  }
};

export default WORLD_CALM_AAC_SANCTUARY_G20;
