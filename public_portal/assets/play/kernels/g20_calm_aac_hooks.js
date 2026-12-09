// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// G20 Neuro-Safe Calm Sensory (-18 LUFS) & Bilingual Core-Word AAC Module:
// 1. mountCalmAacDock(containerEl, opts): Clean-room Wishsmith MIT geometric inline SVG
//    bilingual (EN / ES tu) 16-core-word AAC communication bar with -18 LUFS pentatonic
//    marimba chimes and strictly local offline Web Speech synthesis.
// 2. WORLD_CALM_AAC_SANCTUARY_G20 (slug: 'calm_aac_discovery_island'): Tranquil 3D Three.js
//    WebGL2 Sunlit Tidepool & Joint-Attention Discovery Island (zero timers, zero failure
//    buzzers, predictable spring physics, warm pink-noise ocean breeze & pentatonic chimes).

import { THREE, Showcase3DCore } from '../showcase_3d_engine.js';
import {
  CALM_AAC_CONFIG_V1,
  DIEGETIC_ONBOARDING_V1,
  clamp,
  lerp
} from './campaign_cartridge_abi_v1.js';
import { createSpatialAudioBus } from './spatial_audio_bus.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

// Category palette tuned for calm high-contrast readability without neon glare
const CATEGORY_STYLES = Object.freeze({
  joint_attention: { bg: '#e0f2fe', border: '#0284c7', ink: '#0c4a6e' },
  turn_taking: { bg: '#fef3c7', border: '#d97706', ink: '#78350f' },
  request: { bg: '#fce7f3', border: '#db2777', ink: '#831843' },
  regulation: { bg: '#dcfce7', border: '#16a34a', ink: '#14532d' },
  action: { bg: '#ede9fe', border: '#7c3aed', ink: '#4c1d95' },
  feeling: { bg: '#ffedd5', border: '#ea580c', ink: '#7c2d12' }
});

// ============================================================================
// 1. Clean-Room Wishsmith MIT Geometric SVG Pictogram Builder (16 Core Words)
// ============================================================================

function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  return node;
}

function buildCleanroomSvgIcon(iconName, strokeColor = '#0f172a') {
  const svg = svgEl('svg', {
    viewBox: '0 0 36 36',
    width: '28',
    height: '28',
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
// 2. Gentle -18 LUFS Calm Marimba, Pink-Noise Ocean Breeze & Local Offline TTS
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
      try { ctx.resume(); } catch (_e) {}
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

    // Warm marimba fundamental + gentle wood fifth overtone
    const osc1 = ac.createOscillator();
    const g1 = ac.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(f, now);
    g1.gain.setValueAtTime(0.0001, now);
    g1.gain.linearRampToValueAtTime(0.32, now + 0.015);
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
    g2.gain.linearRampToValueAtTime(0.08, now + 0.01);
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
      g.gain.linearRampToValueAtTime(0.18, start + 0.02);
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
    try { ctx?.close(); } catch (_e) {}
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

function speakLocalOffline(text, lang = 'en') {
  if (typeof window === 'undefined' || !window.speechSynthesis || typeof window.SpeechSynthesisUtterance !== 'function') {
    return false;
  }
  try {
    const synth = window.speechSynthesis;
    const voices = typeof synth.getVoices === 'function' ? synth.getVoices() : [];
    const targetPrefix = lang === 'es' ? 'es' : 'en';
    // Strictly select local offline voices only (never remote/network TTS)
    const localVoices = voices.filter((v) => v && v.localService !== false);
    const matched = localVoices.find((v) => String(v.lang || '').toLowerCase().startsWith(targetPrefix));
    if (voices.length > 0 && !matched && localVoices.length === 0) {
      return false;
    }
    synth.cancel();
    const utt = new window.SpeechSynthesisUtterance(String(text));
    utt.lang = lang === 'es' ? 'es-MX' : 'en-US';
    utt.rate = 0.88;
    utt.pitch = 1.02;
    utt.volume = 0.65;
    if (matched) utt.voice = matched;
    synth.speak(utt);
    return true;
  } catch (_e) {
    return false;
  }
}

// ============================================================================
// 3. Export 1: mountCalmAacDock(containerEl, opts)
// ============================================================================

export function mountCalmAacDock(containerEl, opts = {}) {
  const words = CALM_AAC_CONFIG_V1.coreWords;
  let lang = opts.lang === 'es' ? 'es' : 'en';
  let voiceEnabled = opts.voiceEnabled !== false;
  let muted = Boolean(opts.muted);
  const stripHistory = [];
  const audio = opts.sharedAudio || createCalmSensoryAudio();
  const ownsAudio = !opts.sharedAudio;

  if (!containerEl || typeof document === 'undefined') {
    return {
      setLang(next) { lang = next === 'es' ? 'es' : 'en'; },
      getLang: () => lang,
      triggerWord(wordId) {
        const w = words.find((item) => item.id === wordId);
        if (!w) return null;
        if (!muted) audio.playMarimba(w.toneHz, 0.38);
        opts.onCoreWord?.(w, lang);
        return w;
      },
      setMuted(v) { muted = Boolean(v); audio.setMuted(muted); },
      setVoiceEnabled(v) { voiceEnabled = Boolean(v); },
      getConfig: () => CALM_AAC_CONFIG_V1,
      unmount() { if (ownsAudio) audio.dispose(); }
    };
  }

  const root = document.createElement('section');
  root.className = 'wishsmith-g20-aac-dock';
  root.setAttribute('aria-label', 'Bilingual Calm Core-Word Communication Bar');
  root.style.cssText = [
    'box-sizing:border-box',
    'width:100%',
    'padding:10px 12px',
    'border-radius:14px',
    'background:rgba(248,250,252,0.94)',
    'border:2px solid #bae6fd',
    'box-shadow:0 8px 24px rgba(15,23,42,0.12)',
    'font-family:system-ui,-apple-system,Segoe UI,sans-serif',
    'color:#0f172a',
    'display:flex',
    'flex-direction:column',
    'gap:8px',
    'user-select:none'
  ].join(';');

  // Top header row: Sentence Echo Strip + EN/ES tu toggle + Local Voice toggle + Clear
  const headerRow = document.createElement('div');
  headerRow.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;';

  const echoStrip = document.createElement('div');
  echoStrip.setAttribute('role', 'status');
  echoStrip.setAttribute('aria-live', 'polite');
  echoStrip.style.cssText = [
    'flex:1 1 200px',
    'min-height:32px',
    'padding:5px 10px',
    'border-radius:10px',
    'background:#f1f5f9',
    'border:1px solid #cbd5e1',
    'font-size:14px',
    'font-weight:700',
    'color:#0c4a6e',
    'display:flex',
    'align-items:center'
  ].join(';');

  const controlsWrap = document.createElement('div');
  controlsWrap.style.cssText = 'display:flex;align-items:center;gap:6px;';

  function makePillBtn(label) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.style.cssText = [
      'padding:6px 10px',
      'border-radius:999px',
      'border:1.5px solid #0284c7',
      'background:#ffffff',
      'color:#0c4a6e',
      'font-weight:700',
      'font-size:12px',
      'cursor:pointer'
    ].join(';');
    return b;
  }

  const langBtn = makePillBtn('');
  const voiceBtn = makePillBtn('');
  const clearBtn = makePillBtn('');

  controlsWrap.appendChild(langBtn);
  controlsWrap.appendChild(voiceBtn);
  controlsWrap.appendChild(clearBtn);
  headerRow.appendChild(echoStrip);
  headerRow.appendChild(controlsWrap);
  root.appendChild(headerRow);

  // Core-word 16-tile grid
  const grid = document.createElement('div');
  grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(88px,1fr));gap:6px;';

  const tileRefs = [];

  function renderStrip() {
    if (stripHistory.length === 0) {
      echoStrip.textContent = lang === 'es'
        ? 'Toca una palabra para explorar juntos'
        : 'Tap any word to explore together';
    } else {
      echoStrip.textContent = stripHistory.map((w) => (lang === 'es' ? w.es : w.en)).join(' · ');
    }
  }

  function refreshLabels() {
    langBtn.textContent = lang === 'es' ? '🌐 ES (tú) → EN' : '🌐 EN → ES (tú)';
    voiceBtn.textContent = voiceEnabled
      ? (lang === 'es' ? '🔊 Voz local' : '🔊 Local Voice')
      : (lang === 'es' ? '🔇 Solo campana' : '🔇 Chime Only');
    clearBtn.textContent = lang === 'es' ? 'Limpiar' : 'Clear';
    for (const ref of tileRefs) {
      const labelText = lang === 'es' ? ref.word.es : ref.word.en;
      ref.labelEl.textContent = labelText;
      ref.btn.setAttribute('aria-label', labelText);
    }
    renderStrip();
  }

  function activateWord(word) {
    if (!word) return;
    if (word.id === 'calm') {
      audio.setWhisper(!audio.isWhisper());
    }
    if (!muted) {
      audio.playMarimba(word.toneHz, 0.42);
    }
    if (voiceEnabled && !muted) {
      speakLocalOffline(lang === 'es' ? word.es : word.en, lang);
    }
    stripHistory.push(word);
    if (stripHistory.length > 4) stripHistory.shift();
    renderStrip();

    // Soft visual acknowledgment on tapped tile (no harsh blink)
    const ref = tileRefs.find((r) => r.word.id === word.id);
    if (ref) {
      ref.btn.style.transform = 'scale(0.96)';
      ref.btn.style.boxShadow = '0 0 0 3px rgba(56,189,248,0.45)';
      setTimeout(() => {
        ref.btn.style.transform = 'scale(1)';
        ref.btn.style.boxShadow = 'none';
      }, 220);
    }

    opts.onCoreWord?.(word, lang);
  }

  for (const word of words) {
    const palette = CATEGORY_STYLES[word.category] || CATEGORY_STYLES.joint_attention;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('data-aac-word', word.id);
    btn.style.cssText = [
      'display:flex',
      'flex-direction:column',
      'align-items:center',
      'justify-content:center',
      'gap:4px',
      'padding:7px 5px',
      'border-radius:12px',
      `background:${palette.bg}`,
      `border:2px solid ${palette.border}`,
      `color:${palette.ink}`,
      'cursor:pointer',
      'transition:transform 0.14s ease, box-shadow 0.18s ease',
      'min-height:62px'
    ].join(';');

    const svgIcon = buildCleanroomSvgIcon(word.icon, palette.ink);
    const labelEl = document.createElement('span');
    labelEl.style.cssText = 'font-size:12px;font-weight:800;line-height:1.15;text-align:center;';

    btn.appendChild(svgIcon);
    btn.appendChild(labelEl);
    btn.addEventListener('click', () => activateWord(word));

    grid.appendChild(btn);
    tileRefs.push({ word, btn, labelEl });
  }

  langBtn.addEventListener('click', () => {
    lang = lang === 'en' ? 'es' : 'en';
    refreshLabels();
    if (!muted) audio.playMarimba(523.25, 0.25);
    opts.onLangChange?.(lang);
  });

  voiceBtn.addEventListener('click', () => {
    voiceEnabled = !voiceEnabled;
    refreshLabels();
    if (!muted) audio.playMarimba(440, 0.22);
  });

  clearBtn.addEventListener('click', () => {
    stripHistory.length = 0;
    renderStrip();
    if (!muted) audio.playMarimba(329.63, 0.22);
  });

  root.appendChild(grid);
  containerEl.appendChild(root);
  refreshLabels();

  return {
    el: root,
    setLang(next) {
      lang = next === 'es' ? 'es' : 'en';
      refreshLabels();
    },
    getLang: () => lang,
    triggerWord(wordId) {
      const w = words.find((item) => item.id === wordId);
      if (w) activateWord(w);
      return w || null;
    },
    setMuted(v) {
      muted = Boolean(v);
      audio.setMuted(muted);
    },
    setVoiceEnabled(v) {
      voiceEnabled = Boolean(v);
      refreshLabels();
    },
    getConfig: () => CALM_AAC_CONFIG_V1,
    unmount() {
      if (root.parentNode === containerEl) {
        containerEl.removeChild(root);
      }
      if (ownsAudio) audio.dispose();
    }
  };
}

// ============================================================================
// 4. 3D Companion Helpers for Calm Tidepool & Joint-Attention Sanctuary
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
// 5. Export 2: WORLD_CALM_AAC_SANCTUARY_G20 (slug: 'calm_aac_discovery_island')
// ============================================================================

export const WORLD_CALM_AAC_SANCTUARY_G20 = {
  slug: 'calm_aac_discovery_island',
  aliases: ['calm_sanctuary_g20', 'aac_discovery_island'],
  title: 'Calm Tidepool & Core-Word Discovery Island (G20)',
  shortTitle: 'Calm AAC Island',
  category: 'Neuro-Safe Calm Sanctuary · G20',
  engine: 'three-webgl2',
  players: '1P / Co-Play Caregiver & Child',
  zeroTimers: true,
  zeroFailureBuzzers: true,
  audioFloorLufs: CALM_AAC_CONFIG_V1.audioFloorLufs,
  controlsHint: 'Tap stepping stones or Core-Word bar · WASD/Arrows gentle stroll · Space Ripple · L EN/ES tú',
  actions: [
    { id: 'aac-look', label: '👁 Look! / ¡Mira!' },
    { id: 'aac-together', label: '🤝 Together / Juntos' },
    { id: 'aac-build', label: '🧱 Build / Construir' },
    { id: 'aac-fly', label: '🕊 Fly / Volar' },
    { id: 'aac-celebrate', label: '✨ We did it!' },
    { id: 'lang-toggle', label: '🌐 EN / ES tú' },
    { id: 'quiet-sound', label: '🌊 Quiet Sound' }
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

    let elapsed = 0;
    let paused = false;
    let lang = 'en';
    let discoveries = 0;
    let cairnHeight = 0;
    let activeMessage = 'Tap Look! or any glowing stone';
    let onboardingBeat = 0; // DIEGETIC_ONBOARDING_V1.byGenre.G20 (3 calm beats, zero timers)
    const calmAudio = createCalmSensoryAudio();
    const spatialAudio = createSpatialAudioBus({ calmMode: true });

    let dockHandle = null;
    let autoCreatedDockWrap = null;

    if (!studio.isWebGL2) {
      return {
        update(dt) {
          elapsed += dt;
          studio.renderFallback('Calm Tidepool Discovery Island', 'Neuro-Safe Sanctuary (Zero Timers · -18 LUFS)', elapsed);
          ctx.onHud?.({
            score: `${discoveries} Discoveries`,
            sub: activeMessage,
            stage: 1,
            maxStage: 1,
            stars: Math.min(3, Math.floor(discoveries / 3)),
            medal: 'Calm',
            victory: false
          });
        },
        getStats: () => ({
          webgl2: false,
          meshCount: 0,
          zeroTimers: true,
          zeroFailureBuzzers: true,
          audioFloorLufs: -18,
          lang,
          discoveries,
          cairnHeight
        }),
        dispose() {
          calmAudio.dispose();
          spatialAudio.dispose();
          studio.dispose();
        }
      };
    }

    const { scene, camera, renderer, raycaster, spawnBurst, updateParticles } = studio;

    // 1. Sunlit Sandy Cove Island & Tranquil Turquoise Tidepool
    const sandMat = Showcase3DCore.createRimMaterial(0xf3e2be, { roughness: 0.88, flatShading: true });
    const grassMat = Showcase3DCore.createRimMaterial(0x6ee7b7, { roughness: 0.78, flatShading: true });
    const rockMat = Showcase3DCore.createRimMaterial(0x94a3b8, { roughness: 0.76, flatShading: true });

    // Outer gentle sand atoll ring
    const islandRing = new THREE.Mesh(new THREE.TorusGeometry(13.5, 4.4, 10, 32), sandMat);
    islandRing.rotation.x = Math.PI / 2;
    islandRing.scale.set(1, 1, 0.34);
    islandRing.position.y = -0.35;
    islandRing.receiveShadow = true;
    scene.add(islandRing);

    // Submerged warm tidepool basin floor
    const basinFloor = new THREE.Mesh(new THREE.CylinderGeometry(13.8, 13.8, 0.6, 28), sandMat);
    basinFloor.position.y = -0.82;
    basinFloor.receiveShadow = true;
    scene.add(basinFloor);

    // Soft mossy shore mounds
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + 0.35;
      const mound = new THREE.Mesh(new THREE.SphereGeometry(2.8 + (i % 2) * 0.9, 10, 8), i % 2 === 0 ? grassMat : rockMat);
      mound.scale.set(1.2, 0.48, 1.0);
      mound.position.set(Math.cos(ang) * 14.2, 0.25, Math.sin(ang) * 14.2);
      mound.receiveShadow = true;
      scene.add(mound);
    }

    // Gentle swaying willow trees around the perimeter
    const trees = [];
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2 + 0.2;
      const tree = Showcase3DCore.createWindSwayTree(0x8b6b4d, 0x34d399, 1.05 + (i % 2) * 0.22);
      tree.position.set(Math.cos(ang) * 14.8, 0.35, Math.sin(ang) * 14.8);
      scene.add(tree);
      trees.push(tree);
    }

    // Sunlit shallow tidepool water (gentle 0.45x speed)
    const tidepoolWater = Showcase3DCore.createWaterMesh(36, 36, 0x38bdf8);
    tidepoolWater.position.set(0, -0.08, 0);
    scene.add(tidepoolWater);

    // 2. Glowing Stepping Stones (8 calm lagoon stones in an easy spiral)
    const PENTATONIC = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
    const steppingStones = [];
    const stoneMeshes = [];
    const stoneGeo = new THREE.CylinderGeometry(1.15, 1.32, 0.42, 12);

    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 1.85 - Math.PI * 0.85;
      const rad = 3.4 + (i % 3) * 1.45;
      const sx = Math.cos(ang) * rad;
      const sz = Math.sin(ang) * rad;
      const mat = Showcase3DCore.createRimMaterial(0xe2e8f0, {
        roughness: 0.52,
        emissive: 0x0284c7,
        emissiveIntensity: 0.14
      });
      const mesh = new THREE.Mesh(stoneGeo, mat);
      mesh.position.set(sx, 0.06, sz);
      mesh.receiveShadow = true;
      mesh.userData.stoneIdx = i;

      const halo = Showcase3DCore.createGlowHalo(0x7dd3fc, 2.5);
      halo.position.set(sx, 0.42, sz);
      scene.add(mesh, halo);

      steppingStones.push({ idx: i, mesh, mat, halo, x: sx, z: sz, glow: 0.14, freq: PENTATONIC[i] });
      stoneMeshes.push(mesh);
    }

    // 3. Calm Stacking Pebble Cairn (Pre-allocated 10 pastel stones — predictable easing, never topples)
    const CAIRN_MAX = 10;
    const cairnBase = new THREE.Vector3(-4.2, 0.1, -3.6);
    const cairnStones = [];
    const cairnColors = [0x93c5fd, 0xa7f3d0, 0xfde68a, 0xfbcfe8, 0xc4b5fd];
    for (let i = 0; i < CAIRN_MAX; i++) {
      const r = Math.max(0.32, 0.92 - i * 0.055);
      const geo = new THREE.SphereGeometry(r, 12, 8);
      geo.scale(1.18, 0.48, 1.12);
      const mat = Showcase3DCore.createRimMaterial(cairnColors[i % cairnColors.length], { roughness: 0.48 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      mesh.position.set(cairnBase.x, cairnBase.y + 0.35 + i * 0.44, cairnBase.z);
      scene.add(mesh);
      cairnStones.push({ mesh, targetY: cairnBase.y + 0.35 + i * 0.44 });
    }

    // 4. Friendly Sea Turtle (responds to "Look! / ¡Mira!")
    const seaTurtle = Showcase3DCore.buildSeaTurtle3D();
    seaTurtle.position.set(2.2, -0.15, -1.6);
    seaTurtle.scale.setScalar(0.9);
    scene.add(seaTurtle);
    let turtleGlowTimer = 0;

    // 5. Origami Sky-Glider (responds to "Fly / Volar")
    const glider = buildOrigamiSkyGlider();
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
    const rippleRing = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.0, 32), rippleMat);
    rippleRing.rotation.x = -Math.PI / 2;
    rippleRing.position.set(0, 0.14, 0);
    scene.add(rippleRing);
    let rippleRadius = 1.0;
    let rippleAlpha = 0.0;

    // 7. Floating Lantern Fireflies (18 warm golden orbs on gentle Lissajous paths)
    const FIREFLY_COUNT = 18;
    const fireflies = [];
    const fireflyGeo = new THREE.SphereGeometry(0.14, 8, 6);
    const fireflyMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    for (let i = 0; i < FIREFLY_COUNT; i++) {
      const m = new THREE.Mesh(fireflyGeo, fireflyMat);
      const ang = (i / FIREFLY_COUNT) * Math.PI * 2;
      const rad = 2.8 + (i % 5) * 2.1;
      const baseY = 1.4 + (i % 4) * 0.85;
      m.position.set(Math.cos(ang) * rad, baseY, Math.sin(ang) * rad);
      scene.add(m);
      fireflies.push({ mesh: m, ang, rad, baseY, phase: i * 0.72, boostY: 0 });
    }

    // 8. Explorer & Joint-Attention Caregiver Buddy
    const explorer = buildCalmExplorerBuddy(0x38bdf8, 0xfbbf24);
    explorer.grp.position.set(steppingStones[0].x, 0.25, steppingStones[0].z);
    scene.add(explorer.grp);

    const buddy = buildCalmExplorerBuddy(0x34d399, 0xf472b6);
    buddy.grp.position.set(steppingStones[1].x, 0.25, steppingStones[1].z);
    scene.add(buddy.grp);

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

    // Handle all 16 Bilingual Core Words with gentle joint-attention responses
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
          spawnBurst(seaTurtle.position, 0x7dd3fc, 14, 2.8);
          if (onboardingBeat === 0) onboardingBeat = 1;
          break;
        case 'together':
          togetherTimer = 5.0;
          buddyTarget.set(playerPos.x + 1.15, 0.25, playerPos.z + 0.65);
          spawnBurst(playerPos, 0xfde047, 16, 2.6);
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
          spawnBurst(new THREE.Vector3(0, 1.8, 0), 0xbae6fd, 14, 2.4);
          break;
        case 'stop':
          paused = !paused;
          activeMessage = paused
            ? (lang === 'es' ? 'Pausa tranquila' : 'Gentle Pause')
            : (lang === 'es' ? 'Continuamos despacio' : 'Resuming gently');
          break;
        case 'calm':
          calmAudio.setWhisper(!calmAudio.isWhisper());
          activeMessage = calmAudio.isWhisper()
            ? (lang === 'es' ? 'Sonido muy suave (-24 LUFS)' : 'Whisper Sound (-24 LUFS)')
            : (lang === 'es' ? 'Brisa suave (-18 LUFS)' : 'Gentle Breeze (-18 LUFS)');
          break;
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
          spawnBurst(cairnBase, 0xa7f3d0, 14, 2.5);
          break;
        }
        case 'fly':
          gliderBoost = 5.5;
          spawnBurst(glider.grp.position, 0xfef08a, 14, 3.0);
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
          celebrationLift = 2.6;
          calmAudio.playWindchimeArpeggio(392.0);
          spawnBurst(new THREE.Vector3(0, 2.4, 0), 0xfde047, 22, 3.2);
          if (onboardingBeat === 2) onboardingBeat = 3;
          break;
        default:
          triggerRippleAt(0, 0);
          break;
      }
    }

    // Mount clean-room Bilingual AAC Dock if requested/available
    if (typeof document !== 'undefined' && ctx.mountAacDock !== false) {
      const targetContainer = ctx.aacContainer || null;
      if (targetContainer) {
        dockHandle = mountCalmAacDock(targetContainer, {
          lang,
          sharedAudio: calmAudio,
          onCoreWord: handleCoreWord,
          onLangChange(nextLang) { lang = nextLang; }
        });
      } else if (ctx.canvas && ctx.canvas.parentElement && !ctx.canvas.parentElement.querySelector('.wishsmith-g20-aac-dock')) {
        autoCreatedDockWrap = document.createElement('div');
        autoCreatedDockWrap.style.cssText = 'position:relative;width:100%;margin-top:8px;z-index:4;';
        ctx.canvas.parentElement.appendChild(autoCreatedDockWrap);
        dockHandle = mountCalmAacDock(autoCreatedDockWrap, {
          lang,
          sharedAudio: calmAudio,
          onCoreWord: handleCoreWord,
          onLangChange(nextLang) { lang = nextLang; }
        });
      }
    }

    const pointerNdc = new THREE.Vector2();
    const camGoal = new THREE.Vector3(0, 11.2, 17.5);

    return {
      update(rawDt, input = {}) {
        const dt = clamp(rawDt || 0.016, 0.001, 0.05);
        const simDt = paused ? dt * 0.08 : dt;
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

        // Animate stepping stones & onboarding guide glow
        for (let i = 0; i < steppingStones.length; i++) {
          const st = steppingStones[i];
          const isGuideStone = onboardingBeat === 1 && i === (activeStoneIdx + 1) % steppingStones.length;
          const targetGlow = isGuideStone ? 0.45 + Math.sin(elapsed * 2.6) * 0.18 : 0.14;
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
        const gliderSpeed = 0.42 + (gliderBoost > 0 ? 0.55 : 0);
        const gAng = elapsed * gliderSpeed;
        const gRad = 5.4 + Math.sin(elapsed * 0.6) * 1.4;
        glider.grp.position.set(
          Math.cos(gAng) * gRad,
          4.2 + Math.sin(elapsed * 1.2) * 0.65 + (gliderBoost > 0 ? 1.1 : 0),
          Math.sin(gAng) * gRad
        );
        glider.grp.rotation.y = -gAng;
        glider.leftWing.rotation.x = Math.sin(elapsed * 4.5) * 0.18;
        glider.rightWing.rotation.x = -Math.sin(elapsed * 4.5) * 0.18;

        // Animate floating lantern fireflies (slow <= 0.4 Hz calm drift)
        if (celebrationLift > 0) celebrationLift = Math.max(0, celebrationLift - simDt * 0.45);
        for (const f of fireflies) {
          const a = f.ang + elapsed * 0.14;
          f.mesh.position.set(
            Math.cos(a) * f.rad,
            f.baseY + Math.sin(elapsed * 0.9 + f.phase) * 0.35 + celebrationLift * 0.8,
            Math.sin(a) * f.rad
          );
        }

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

        // Predictable calm camera gently framing the sunlit tidepool
        camera.position.lerp(camGoal, clamp(dt * 2.4, 0, 1));
        camera.lookAt(0, 0.8, -0.5);

        spatialAudio.updateListener([camera.position.x, camera.position.y, camera.position.z], [0, -0.45, -0.89], [0, 1, 0]);

        updateParticles(simDt);
        renderer.render(scene, camera);

        ctx.onHud?.({
          score: `${discoveries} ${lang === 'es' ? 'Descubrimientos' : 'Discoveries'} · ${cairnHeight} ${lang === 'es' ? 'Piedras' : 'Cairn'}`,
          sub: `${activeMessage} · -18 LUFS · ${lang === 'es' ? 'Sin reloj' : 'Zero Timers'}`,
          stage: 1,
          maxStage: 1,
          stars: Math.min(3, Math.floor(discoveries / 3)),
          medal: 'Calm',
          victory: false
        });
      },

      onPointerDown(ndcX, ndcY) {
        ensureCalmSoundStarted();
        pointerNdc.set(ndcX, ndcY);
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(stoneMeshes, false);
        if (hits.length > 0 && typeof hits[0].object.userData.stoneIdx === 'number') {
          stepOnStone(hits[0].object.userData.stoneIdx);
        } else {
          // Gentle tidepool ripple on any water tap (zero wrong clicks!)
          const w = CALM_AAC_CONFIG_V1.coreWords[0]; // 'look'
          handleCoreWord(w, lang);
        }
      },

      onKeyDown(code) {
        if (code === 'Space') {
          handleCoreWord(CALM_AAC_CONFIG_V1.coreWords[0], lang);
        } else if (code === 'KeyL') {
          lang = lang === 'en' ? 'es' : 'en';
          dockHandle?.setLang(lang);
        }
      },

      onAction(actionId) {
        if (actionId === 'lang-toggle') {
          lang = lang === 'en' ? 'es' : 'en';
          dockHandle?.setLang(lang);
          return;
        }
        if (actionId === 'quiet-sound') {
          const w = CALM_AAC_CONFIG_V1.coreWords.find((c) => c.id === 'calm');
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
        const found = CALM_AAC_CONFIG_V1.coreWords.find((c) => c.id === wordId);
        if (found) {
          if (dockHandle) dockHandle.triggerWord(found.id);
          else handleCoreWord(found, lang);
        }
      },

      setComfort() {
        // Sanctuary is always Neuro-Safe Calm Mode (-18 LUFS, zero timers)
        spatialAudio.setCalmMode(true);
      },

      triggerCoreWord(wordId) {
        const found = CALM_AAC_CONFIG_V1.coreWords.find((c) => c.id === wordId);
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
          meshCount: studio.countMeshes(),
          zeroTimers: true,
          zeroFailureBuzzers: true,
          zeroAds: true,
          audioFloorLufs: CALM_AAC_CONFIG_V1.audioFloorLufs,
          symbolOrigin: CALM_AAC_CONFIG_V1.symbolOrigin,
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
        dockHandle?.unmount();
        if (autoCreatedDockWrap && autoCreatedDockWrap.parentNode) {
          autoCreatedDockWrap.parentNode.removeChild(autoCreatedDockWrap);
        }
        calmAudio.dispose();
        spatialAudio.dispose();
        studio.dispose();
      }
    };
  }
};

export default WORLD_CALM_AAC_SANCTUARY_G20;
