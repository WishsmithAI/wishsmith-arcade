// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// G20 Offline -18 LUFS / -1.0 dBFS Brickwall WebAudio Voice & Hub NPC Audio Bank.
// 100% clean-room MIT/Apache-2.0 WebAudio synthesis + strictly local offline Web Speech API
// progressive enhancement. Zero external sockets, zero copyleft TTS/G2P dependencies.
// General wellness & inclusive educational play framing only.

import { clamp, evaluateHubNpcDialogue } from './campaign_cartridge_abi_v1.js';

const TRUE_PEAK_DBFS = -1.0;
const TRUE_PEAK_LINEAR = Math.pow(10, TRUE_PEAK_DBFS / 20); // 0.891250938...
const INTEGRATED_TARGET_LUFS = -18.0;

// Warm C-major pentatonic scale across two gentle octaves (no harsh high frequencies)
const PENTATONIC_SCALE_HZ = Object.freeze([
  261.63, 293.66, 329.63, 392.0, 440.0,
  523.25, 587.33, 659.25, 783.99, 880.0
]);

// Gentle vowel formant pairs (F1, F2 in Hz) for warm offline prosodic hums
const VOWEL_FORMANTS = Object.freeze({
  a: [720, 1180],
  e: [520, 1840],
  i: [340, 2240],
  o: [480, 920],
  u: [350, 760]
});

// Mode-calibrated gain, lowpass warmth, and local speech cadence
export const VOICE_BANK_MODE_PROFILES = Object.freeze({
  calm: Object.freeze({
    id: 'calm',
    outGain: 0.078,
    whisperGain: 0.038,
    lowpassHz: 4600,
    speechRate: 0.86,
    speechPitch: 1.0,
    speechVolume: 0.58,
    syllableStepS: 0.135,
    integratedTargetLufs: -18.0,
    truePeakDbfs: -1.0
  }),
  standard: Object.freeze({
    id: 'standard',
    outGain: 0.105,
    whisperGain: 0.052,
    lowpassHz: 7600,
    speechRate: 0.94,
    speechPitch: 1.02,
    speechVolume: 0.7,
    syllableStepS: 0.115,
    integratedTargetLufs: -16.5,
    truePeakDbfs: -1.0
  }),
  arcade: Object.freeze({
    id: 'arcade',
    outGain: 0.128,
    whisperGain: 0.064,
    lowpassHz: 10200,
    speechRate: 1.0,
    speechPitch: 1.05,
    speechVolume: 0.78,
    syllableStepS: 0.095,
    integratedTargetLufs: -15.5,
    truePeakDbfs: -1.0
  })
});

// Distinct warm vocal timbre profiles for Wishsmith Hub NPCs & G20 Tidepool Guide
export const HUB_NPC_VOICE_PROFILES = Object.freeze({
  voxel_village_elder: Object.freeze({
    id: 'voxel_village_elder',
    baseHz: 261.63,
    waveform: 'triangle',
    pitchShift: 0.92,
    cadenceMs: 145
  }),
  warp_room_guide: Object.freeze({
    id: 'warp_room_guide',
    baseHz: 329.63,
    waveform: 'sine',
    pitchShift: 1.02,
    cadenceMs: 125
  }),
  carrier_deck_officer: Object.freeze({
    id: 'carrier_deck_officer',
    baseHz: 293.66,
    waveform: 'triangle',
    pitchShift: 0.96,
    cadenceMs: 120
  }),
  tidepool_guide: Object.freeze({
    id: 'tidepool_guide',
    baseHz: 392.0,
    waveform: 'sine',
    pitchShift: 1.04,
    cadenceMs: 140
  })
});

const TIDEPOOL_GUIDE_LINES = Object.freeze({
  en: {
    start: 'Tidepool Guide: Welcome to Calm Discovery Island! Tap any word or glowing stone at your own pace.',
    discover: 'Tidepool Guide: Wonderful discovery! Try building a two-word phrase on the strip together.',
    cairn: 'Tidepool Guide: Your pastel stone cairn is growing taller and steadier—great teamwork!',
    celebrate: 'Tidepool Guide: We did it together! Enjoy the gentle ocean breeze and lanterns.'
  },
  es: {
    start: 'Guía de la Poza: ¡Bienvenido a la Isla de Calma! Toca cualquier palabra o piedra brillante a tu ritmo.',
    discover: 'Guía de la Poza: ¡Qué gran descubrimiento! Intenta armar una frase juntos en la barra.',
    cairn: 'Guía de la Poza: ¡Tu torre de piedras de colores crece firme y bonita—muy bien hecho!',
    celebrate: 'Guía de la Poza: ¡Lo logramos juntos! Disfruta la brisa suave del mar y los faroles.'
  }
});

export const VOICE_BANK_SPEC = Object.freeze({
  integratedTargetLufs: INTEGRATED_TARGET_LUFS,
  truePeakCeilingDbfs: TRUE_PEAK_DBFS,
  truePeakLinear: Number(TRUE_PEAK_LINEAR.toFixed(6)),
  networkSockets: 0,
  externalRequests: 0,
  offlineOnly: true,
  license: 'MIT OR Apache-2.0'
});

function buildBrickwallSoftClipCurve(samples = 1024) {
  const curve = new Float32Array(samples);
  const ceil = TRUE_PEAK_LINEAR;
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / (samples - 1) - 1;
    // Smooth tanh soft-clip strictly bounded within [-0.89125, +0.89125] (-1.0 dBFS)
    curve[i] = ceil * Math.tanh(x * 1.45);
  }
  return curve;
}

function normalizeMode(mode) {
  const m = String(mode || 'calm').toLowerCase();
  return VOICE_BANK_MODE_PROFILES[m] ? m : 'calm';
}

function extractSyllableVowels(text) {
  const clean = String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  const matches = clean.match(/[aeiou]+/g);
  if (!matches || matches.length === 0) return ['a'];
  return matches.slice(0, 6).map((cluster) => cluster[0]);
}

function nearestPentatonicIndex(freqHz) {
  let best = 3;
  let bestDiff = Infinity;
  for (let i = 0; i < PENTATONIC_SCALE_HZ.length; i++) {
    const d = Math.abs(PENTATONIC_SCALE_HZ[i] - freqHz);
    if (d < bestDiff) {
      bestDiff = d;
      best = i;
    }
  }
  return best;
}

function resolveNpcDialogueText(npcId, lineOrDeeds, lang = 'en') {
  const activeLang = lang === 'es' ? 'es' : 'en';
  if (typeof lineOrDeeds === 'string' && lineOrDeeds.trim().length > 0) {
    return { knot: 'custom', text: lineOrDeeds.trim() };
  }
  const deeds = lineOrDeeds && typeof lineOrDeeds === 'object' ? lineOrDeeds : {};
  if (npcId === 'tidepool_guide') {
    const bank = TIDEPOOL_GUIDE_LINES[activeLang] || TIDEPOOL_GUIDE_LINES.en;
    if (deeds.celebrated) return { knot: 'celebrate', text: bank.celebrate };
    if (Number(deeds.cairnHeight || 0) >= 3) return { knot: 'cairn', text: bank.cairn };
    if (Number(deeds.discoveries || 0) >= 2) return { knot: 'discover', text: bank.discover };
    return { knot: 'start', text: bank.start };
  }
  return evaluateHubNpcDialogue(npcId, deeds, activeLang);
}

/**
 * Creates a clean-room offline -18 LUFS / -1.0 dBFS brickwall WebAudio voice & chime bank.
 */
export function createLufs18VoiceBank(opts = {}) {
  let ctx = null;
  let busIn = null;
  let warmthFilter = null;
  let compressor = null;
  let brickwallShaper = null;
  let masterOut = null;

  let mode = normalizeMode(opts.mode || 'calm');
  let muted = Boolean(opts.muted);
  let whisperMode = Boolean(opts.whisperMode);
  let voiceEnabled = opts.voiceEnabled !== false;
  let userGestureUnlocked = Boolean(opts.assumeGestureUnlocked);
  let spokenCount = 0;
  let chimeCount = 0;
  let npcLinesSpoken = 0;
  let lastSpokenAt = 0;
  let lastSpokenText = '';

  function currentProfile() {
    return VOICE_BANK_MODE_PROFILES[mode] || VOICE_BANK_MODE_PROFILES.calm;
  }

  function computeTargetOutGain() {
    if (muted) return 0.0001;
    const prof = currentProfile();
    return whisperMode ? prof.whisperGain : prof.outGain;
  }

  function ensureGraph() {
    if (typeof window === 'undefined') return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        ctx = new AC();
        const now = ctx.currentTime;

        busIn = ctx.createGain();
        busIn.gain.setValueAtTime(1.0, now);

        warmthFilter = ctx.createBiquadFilter();
        warmthFilter.type = 'lowpass';
        warmthFilter.frequency.setValueAtTime(currentProfile().lowpassHz, now);
        warmthFilter.Q.setValueAtTime(0.65, now);

        // -18 dB threshold leveling compressor for predictable calm loudness
        compressor = ctx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-18.0, now);
        compressor.knee.setValueAtTime(10.0, now);
        compressor.ratio.setValueAtTime(12.0, now);
        compressor.attack.setValueAtTime(0.003, now);
        compressor.release.setValueAtTime(0.20, now);

        // -1.0 dBFS true-peak brickwall soft-clipper (never exceeds +/- 0.89125)
        brickwallShaper = ctx.createWaveShaper();
        brickwallShaper.curve = buildBrickwallSoftClipCurve(1024);
        brickwallShaper.oversample = '2x';

        masterOut = ctx.createGain();
        masterOut.gain.setValueAtTime(computeTargetOutGain(), now);

        busIn.connect(warmthFilter);
        warmthFilter.connect(compressor);
        compressor.connect(brickwallShaper);
        brickwallShaper.connect(masterOut);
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

  function noteUserGesture() {
    userGestureUnlocked = true;
    ensureGraph();
  }

  function setMode(nextMode) {
    mode = normalizeMode(nextMode);
    if (ctx && masterOut && warmthFilter) {
      const now = ctx.currentTime;
      const prof = currentProfile();
      warmthFilter.frequency.setTargetAtTime(prof.lowpassHz, now, 0.08);
      masterOut.gain.setTargetAtTime(computeTargetOutGain(), now, 0.06);
    }
    return mode;
  }

  function setMuted(v) {
    muted = Boolean(v);
    if (ctx && masterOut) {
      masterOut.gain.setTargetAtTime(computeTargetOutGain(), ctx.currentTime, 0.05);
    }
    if (muted && typeof window !== 'undefined' && window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); } catch (_e) {}
    }
  }

  function setWhisperMode(v) {
    whisperMode = Boolean(v);
    if (ctx && masterOut) {
      masterOut.gain.setTargetAtTime(computeTargetOutGain(), ctx.currentTime, 0.07);
    }
  }

  function setVoiceEnabled(v) {
    voiceEnabled = Boolean(v);
    if (!voiceEnabled && typeof window !== 'undefined' && window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); } catch (_e) {}
    }
  }

  // Schedules a warm marimba chime + subtle formant vowel resonance
  function scheduleProsodicSyllable(ac, startTime, freqHz, vowelKey, durS, amp = 0.24, waveType = 'sine') {
    const f = clamp(Number(freqHz) || 392, 165, 1050);

    // 1. Marimba fundamental
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = waveType;
    osc.frequency.setValueAtTime(f, startTime);
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(amp, startTime + 0.016);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + durS);
    osc.connect(g);
    g.connect(busIn);
    osc.start(startTime);
    osc.stop(startTime + durS + 0.04);

    // 2. Soft octave wooden overtone
    const over = ac.createOscillator();
    const gOver = ac.createGain();
    over.type = 'triangle';
    over.frequency.setValueAtTime(f * 2.0, startTime);
    gOver.gain.setValueAtTime(0.0001, startTime);
    gOver.gain.linearRampToValueAtTime(amp * 0.24, startTime + 0.012);
    gOver.gain.exponentialRampToValueAtTime(0.0001, startTime + durS * 0.45);
    over.connect(gOver);
    gOver.connect(busIn);
    over.start(startTime);
    over.stop(startTime + durS * 0.5 + 0.04);

    // 3. Gentle vowel-formant vocal hum (gives each bilingual word a distinct prosodic contour)
    const [f1, f2] = VOWEL_FORMANTS[vowelKey] || VOWEL_FORMANTS.a;
    const humOsc = ac.createOscillator();
    humOsc.type = 'triangle';
    humOsc.frequency.setValueAtTime(f * 0.5, startTime);

    const bp1 = ac.createBiquadFilter();
    bp1.type = 'bandpass';
    bp1.frequency.setValueAtTime(f1, startTime);
    bp1.Q.setValueAtTime(4.2, startTime);

    const bp2 = ac.createBiquadFilter();
    bp2.type = 'bandpass';
    bp2.frequency.setValueAtTime(f2, startTime);
    bp2.Q.setValueAtTime(5.0, startTime);

    const humGain = ac.createGain();
    humGain.gain.setValueAtTime(0.0001, startTime);
    humGain.gain.linearRampToValueAtTime(amp * 0.16, startTime + 0.025);
    humGain.gain.exponentialRampToValueAtTime(0.0001, startTime + durS * 0.85);

    humOsc.connect(bp1);
    humOsc.connect(bp2);
    bp1.connect(humGain);
    bp2.connect(humGain);
    humGain.connect(busIn);
    humOsc.start(startTime);
    humOsc.stop(startTime + durS + 0.04);
  }

  function playProsodicCadence(text, baseHz = 392, lang = 'en', optsCadence = {}) {
    chimeCount++;
    if (muted) return false;
    const ac = ensureGraph();
    if (!ac || !busIn) return false;

    const prof = currentProfile();
    const vowels = extractSyllableVowels(text);
    const isQuestion = /[?¿]/.test(String(text || ''));
    const isExclaim = /[!¡]/.test(String(text || ''));
    const baseIdx = nearestPentatonicIndex(baseHz);
    const stepS = optsCadence.stepS || prof.syllableStepS;
    const waveType = optsCadence.waveform || 'sine';
    const now = ac.currentTime + (optsCadence.delayS || 0);

    vowels.forEach((v, idx) => {
      let scaleOffset = 0;
      if (isQuestion) {
        scaleOffset = idx === vowels.length - 1 ? 2 : idx % 2;
      } else if (isExclaim) {
        scaleOffset = idx === vowels.length - 1 ? 3 : (idx % 2 === 0 ? 0 : 1);
      } else if (lang === 'es') {
        // Gentle penultimate stress contour common in Spanish prosody
        scaleOffset = idx === Math.max(0, vowels.length - 2) ? 1 : 0;
      } else {
        scaleOffset = idx === 0 ? 1 : 0;
      }
      const noteIdx = clamp(baseIdx + scaleOffset, 0, PENTATONIC_SCALE_HZ.length - 1);
      const dur = idx === vowels.length - 1 ? 0.36 : 0.24;
      scheduleProsodicSyllable(ac, now + idx * stepS, PENTATONIC_SCALE_HZ[noteIdx], v, dur, 0.24, waveType);
    });
    return true;
  }

  function getLocalOfflineVoices() {
    if (typeof window === 'undefined' || !window.speechSynthesis) return [];
    try {
      const all = typeof window.speechSynthesis.getVoices === 'function'
        ? window.speechSynthesis.getVoices()
        : [];
      // Strictly filter for local offline voices only (zero network/remote TTS)
      return all.filter((v) => v && v.localService !== false);
    } catch (_e) {
      return [];
    }
  }

  function speakOfflineWebSpeech(text, lang = 'en', pitchMult = 1.0) {
    if (muted || !voiceEnabled) return false;
    if (typeof window === 'undefined' || !window.speechSynthesis || typeof window.SpeechSynthesisUtterance !== 'function') {
      return false;
    }
    if (!userGestureUnlocked && opts.requireGesture !== false) {
      // Progressive gate: wait for user gesture unless explicitly unlocked
      return false;
    }
    try {
      const synth = window.speechSynthesis;
      const allVoices = typeof synth.getVoices === 'function' ? synth.getVoices() : [];
      const localVoices = allVoices.filter((v) => v && v.localService !== false);
      const isEs = lang === 'es';
      const preferredTags = isEs ? ['es-mx', 'es-us', 'es-419', 'es'] : ['en-us', 'en'];

      let matched = null;
      for (const tag of preferredTags) {
        matched = localVoices.find((v) => String(v.lang || '').toLowerCase().startsWith(tag));
        if (matched) break;
      }
      // If voices are populated and zero local offline voices exist, stay silent on Web Speech (use WebAudio chime only)
      if (allVoices.length > 0 && localVoices.length === 0) {
        return false;
      }

      const prof = currentProfile();
      synth.cancel();
      const utt = new window.SpeechSynthesisUtterance(String(text));
      utt.lang = isEs ? 'es-MX' : 'en-US';
      utt.rate = prof.speechRate;
      utt.pitch = clamp(prof.speechPitch * pitchMult, 0.75, 1.35);
      utt.volume = whisperMode ? prof.speechVolume * 0.55 : prof.speechVolume;
      if (matched) utt.voice = matched;
      synth.speak(utt);
      return true;
    } catch (_e) {
      return false;
    }
  }

  function speakAacEntry(entry, lang = 'en', overrideMode) {
    if (!entry) return { ok: false, spokenText: '', speechUsed: false, chimePlayed: false };
    if (overrideMode) setMode(overrideMode);
    const activeLang = lang === 'es' ? 'es' : 'en';
    const text = typeof entry === 'string'
      ? entry
      : (activeLang === 'es' ? (entry.es || entry.en || '') : (entry.en || entry.es || ''));
    const toneHz = typeof entry === 'object' && entry.toneHz ? entry.toneHz : 440.0;

    const chimePlayed = playProsodicCadence(text, toneHz, activeLang);
    const speechUsed = speakOfflineWebSpeech(text, activeLang, 1.0);
    spokenCount++;
    lastSpokenAt = Date.now();
    lastSpokenText = text;

    return {
      ok: true,
      lang: activeLang,
      mode,
      spokenText: text,
      chimePlayed,
      speechUsed,
      lufsTarget: currentProfile().integratedTargetLufs,
      truePeakDbfs: TRUE_PEAK_DBFS
    };
  }

  function speakSentenceStrip(entries = [], lang = 'en', overrideMode) {
    if (overrideMode) setMode(overrideMode);
    const activeLang = lang === 'es' ? 'es' : 'en';
    const list = Array.isArray(entries) ? entries.filter(Boolean) : [];
    if (list.length === 0) {
      return { ok: false, spokenText: '', wordCount: 0, speechUsed: false, chimePlayed: false };
    }
    const words = list.map((item) => (
      typeof item === 'string'
        ? item
        : (activeLang === 'es' ? (item.es || item.en || '') : (item.en || item.es || ''))
    )).filter(Boolean);
    const sentence = words.join(' ');

    // Play a smooth ascending pentatonic phrase across up to 5 words
    let chimePlayed = false;
    const stepDelay = currentProfile().syllableStepS * 1.4;
    list.slice(0, 5).forEach((item, idx) => {
      const hz = (typeof item === 'object' && item.toneHz)
        ? item.toneHz
        : PENTATONIC_SCALE_HZ[(2 + idx) % PENTATONIC_SCALE_HZ.length];
      if (playProsodicCadence(words[idx] || 'a', hz, activeLang, { delayS: idx * stepDelay })) {
        chimePlayed = true;
      }
    });

    const speechUsed = speakOfflineWebSpeech(sentence, activeLang, 1.0);
    spokenCount++;
    lastSpokenAt = Date.now();
    lastSpokenText = sentence;

    return {
      ok: true,
      lang: activeLang,
      mode,
      wordCount: words.length,
      spokenText: sentence,
      chimePlayed,
      speechUsed,
      lufsTarget: currentProfile().integratedTargetLufs,
      truePeakDbfs: TRUE_PEAK_DBFS
    };
  }

  function speakHubNpcLine(npcId = 'tidepool_guide', lineOrDeeds = null, lang = 'en', overrideMode) {
    if (overrideMode) setMode(overrideMode);
    const activeLang = lang === 'es' ? 'es' : 'en';
    const resolved = resolveNpcDialogueText(npcId, lineOrDeeds, activeLang);
    const npcProf = HUB_NPC_VOICE_PROFILES[npcId] || HUB_NPC_VOICE_PROFILES.tidepool_guide;

    // Warm 3-syllable NPC motif chime (never noisy or jarring)
    const chimePlayed = playProsodicCadence(resolved.text.slice(0, 24), npcProf.baseHz, activeLang, {
      waveform: npcProf.waveform,
      stepS: npcProf.cadenceMs / 1000
    });
    const speechUsed = speakOfflineWebSpeech(resolved.text, activeLang, npcProf.pitchShift);
    npcLinesSpoken++;
    spokenCount++;
    lastSpokenAt = Date.now();
    lastSpokenText = resolved.text;

    return {
      ok: true,
      npcId: npcProf.id,
      knot: resolved.knot,
      lang: activeLang,
      mode,
      text: resolved.text,
      chimePlayed,
      speechUsed,
      lufsTarget: currentProfile().integratedTargetLufs,
      truePeakDbfs: TRUE_PEAK_DBFS
    };
  }

  function getVoiceBankMetrics() {
    const prof = currentProfile();
    const localVoices = getLocalOfflineVoices();
    return {
      integratedTargetLufs: prof.integratedTargetLufs,
      truePeakCeilingDbfs: TRUE_PEAK_DBFS,
      truePeakLinear: Number(TRUE_PEAK_LINEAR.toFixed(6)),
      networkSockets: 0,
      externalRequests: 0,
      offlineOnly: true,
      mode,
      whisperMode,
      muted,
      voiceEnabled,
      userGestureUnlocked,
      spokenCount,
      chimeCount,
      npcLinesSpoken,
      speechApiAvailable: typeof window !== 'undefined' && Boolean(window.speechSynthesis),
      localOfflineVoicesCount: localVoices.length,
      lastSpokenAt,
      lastSpokenText
    };
  }

  function dispose() {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); } catch (_e) {}
    }
    try { if (ctx && ctx.state !== 'closed') Promise.resolve(ctx.close()).catch(() => {}); } catch (_e) {}
    ctx = null;
    busIn = null;
    warmthFilter = null;
    compressor = null;
    brickwallShaper = null;
    masterOut = null;
  }

  return {
    noteUserGesture,
    setMode,
    getMode: () => mode,
    setMuted,
    isMuted: () => muted,
    setWhisperMode,
    isWhisperMode: () => whisperMode,
    setVoiceEnabled,
    isVoiceEnabled: () => voiceEnabled,
    playProsodicCadence,
    speakAacEntry,
    speakSentenceStrip,
    speakHubNpcLine,
    getVoiceBankMetrics,
    dispose
  };
}

// Shared default singleton for direct functional imports
let defaultVoiceBank = null;
function getDefaultVoiceBank() {
  if (!defaultVoiceBank) {
    defaultVoiceBank = createLufs18VoiceBank({ mode: 'calm', assumeGestureUnlocked: false });
  }
  return defaultVoiceBank;
}

export function speakAacEntry(entry, lang = 'en', mode = 'calm') {
  return getDefaultVoiceBank().speakAacEntry(entry, lang, mode);
}

export function speakSentenceStrip(entries, lang = 'en', mode = 'calm') {
  return getDefaultVoiceBank().speakSentenceStrip(entries, lang, mode);
}

export function speakHubNpcLine(npcId, line, lang = 'en', mode = 'calm') {
  return getDefaultVoiceBank().speakHubNpcLine(npcId, line, lang, mode);
}

export function getVoiceBankMetrics() {
  return getDefaultVoiceBank().getVoiceBankMetrics();
}

export default {
  VOICE_BANK_SPEC,
  VOICE_BANK_MODE_PROFILES,
  HUB_NPC_VOICE_PROFILES,
  createLufs18VoiceBank,
  speakAacEntry,
  speakSentenceStrip,
  speakHubNpcLine,
  getVoiceBankMetrics
};
