// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// MIT License - Wishsmith
// music_themes.mjs - zero-dependency procedural chiptune/lofi theme engine (Web Audio).
// Six looping, original themes. No samples, no fetch, no imports. Never throws.
//
//   playTheme(name, opts?)   stopTheme(fadeSeconds?)   setIntensity(0..1)   setVolume(0..1)
//   listThemes()             getThemeInfo(name)        getBeatInfo()        attach(ctx?, dest?)
//   renderThemeEvents(name, bars)  -> pure, deterministic note-event array (for tests / visuals)
//
// Pattern notation (spaces are ignored, 16 chars = one bar of 16th notes):
//   bass : 1 root, 3 third, 5 fifth, 7 seventh, 8 octave, 2/4/6 passing (root+2/+5/+9),
//          L low root, v low fifth, '-' hold, '.' rest
//   arp  : digits/letters = chord-tone index (wraps up an octave every chord-size), '.' rest
//   lead : scale degrees 0-9,a-h (=10..17), Z/Y/X = -1/-2/-3, '-' hold, '.' rest
//   pad  : x = chord hit
//   drums: x normal, X accent, g ghost, o open hat (hat lane only)

const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  harmonic_minor: [0, 2, 3, 5, 7, 8, 11],
  minor_pent: [0, 3, 5, 7, 10],
  major_pent: [0, 2, 4, 7, 9],
};

const CHORDS = {
  maj: [0, 4, 7],
  min: [0, 3, 7],
  dim: [0, 3, 6],
  sus2: [0, 2, 7],
  sus4: [0, 5, 7],
  dom7: [0, 4, 7, 10],
  maj7: [0, 4, 7, 11],
  min7: [0, 3, 7, 10],
  min9: [0, 3, 7, 10, 14],
  add9: [0, 4, 7, 14],
};

const LAYER_NAMES = ['base', 'drums', 'arp', 'lead'];
const VOICE_LAYER = { pad: 0, bass: 0, kick: 1, snare: 1, hat: 1, ohat: 1, arp: 2, lead: 3 };
const VOICE_ORDER = ['pad', 'bass', 'kick', 'snare', 'hat', 'ohat', 'arp', 'lead'];
const DEFAULT_LAYERS = { drums: [0.12, 0.32], arp: [0.38, 0.58], lead: [0.64, 0.84] };
const NOTE_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const STEPS = 16;

const THEMES = {
  // ---------------------------------------------------------------- sunny_meadow
  sunny_meadow: {
    title: 'Sunny Meadow',
    vibe: 'bright, bouncy, picnic-in-the-sun platformer',
    kit: 'platformer / farm / collect-a-thon',
    bpm: 112, root: 55, scale: 'major', swing: 0.1, bars: 8, cpb: 1,
    prog: [
      [0, 'maj7'], [9, 'min'], [5, 'maj'], [7, 'maj'],
      [0, 'maj'], [4, 'min'], [5, 'maj7'], [7, 'sus4'],
    ],
    pad: { pats: ['x... .... .... ....'] },
    bass: { pats: ['1--- ..5. 1--- ..3.', '1.1. ..5. 8.5. 3.5.'] },
    arp: { pats: ['0.1. 2.1. 0.1. 2.3.', '2.1. 0.1. 2.3. 4.3.'] },
    lead: [
      '4--- 2-0- 2--- 4-7-',
      '5--- 7-9- 7--- 5-4-',
      '7--- 5-3- 5--- 3---',
      '6--- 4-2- 4-6- 8---',
      '7--- 9-7- 9--- b-9-',
      'b--- 9-7- 6--- 4-2-',
      '5-7- 8--- 7-5- 3---',
      '4--- 6-4- 2--- ....',
    ],
    drums: {
      kick: ['x... .... x... ....', 'x... ..x. x... ....'],
      snare: ['.... x... .... x...'],
      hat: ['x.x. x.x. x.x. x.x.', 'x.xg x.x. x.xg x.x.'],
      fill: { snare: '.... x... x.x. xxxx' },
    },
    inst: {
      pad: { wave: 'triangle', gain: 0.07, a: 0.25, d: 0.3, s: 0.7, r: 0.6, oct: 0, cut: 2600, gate: 0.98 },
      bass: { wave: 'triangle', gain: 0.34, a: 0.005, d: 0.12, s: 0.6, r: 0.08, oct: -1, gate: 0.9 },
      arp: { wave: 'pulse', duty: 0.25, gain: 0.1, a: 0.003, d: 0.08, s: 0.25, r: 0.05, oct: 1, cut: 4200, fenv: 3000, ftau: 0.06, gate: 0.7 },
      lead: { wave: 'square', gain: 0.13, a: 0.012, d: 0.1, s: 0.7, r: 0.09, oct: 0, cut: 6000, vib: [5.5, 12, 0.25], gate: 0.95 },
    },
    kitv: {
      kick: { f0: 140, f1: 50, sw: 0.07, len: 0.22, g: 0.55 },
      snare: { hp: 1800, len: 0.14, g: 0.34, tone: 0.3, tf: 200 },
      hat: { hp: 7800, len: 0.035, olen: 0.18, g: 0.14 },
    },
  },

  // ---------------------------------------------------------------- turbo_kart
  turbo_kart: {
    title: 'Turbo Kart',
    vibe: 'driving, urgent, saw-lead racing anthem',
    kit: 'kart racer / runner / dodge',
    bpm: 156, root: 52, scale: 'minor', swing: 0, bars: 8, cpb: 1,
    prog: [
      [0, 'min'], [8, 'maj'], [10, 'maj'], [7, 'dom7'],
      [0, 'min'], [3, 'maj'], [8, 'maj'], [10, 'maj'],
    ],
    pad: { pats: ['..x. ..x. ..x. ..x.'], len: 2 },
    bass: { pats: ['1.8. 1.8. 1.8. 1.8.', '1.8. 1.8. 1.8. 5.4.'] },
    arp: { pats: ['0.2. 4.2. 0.2. 4.2.', '0.1.2.1.0.1.2.1.'] },
    lead: [
      '7-.7 9-7- 4-.4 7-9-',
      '9-.9 7-5- 7-.7 9---',
      'a-.a 8-6- 8-.8 a-8-',
      '8-.8 b-8- 4-.4 8---',
      '9-b- e--b 9-7- 9---',
      'b-9- b-d- e--d b---',
      '9-b- d--9 b-9- 7-9-',
      'a-8- a-c- e--c a-8-',
    ],
    drums: {
      kick: ['x... x... x... x...', 'x... x... x... x..x'],
      snare: ['.... x... .... x...'],
      hat: ['..o. ..o. ..o. ..o.', '..o. x.x. ..o. x.xx'],
      fill: { snare: '.... x... xxxx xxxX', kick: 'x... x... x... ....' },
    },
    inst: {
      pad: { wave: 'saw', gain: 0.045, a: 0.004, d: 0.12, s: 0.35, r: 0.1, oct: 0, cut: 2200, gate: 0.9 },
      bass: { wave: 'saw', gain: 0.26, a: 0.003, d: 0.07, s: 0.5, r: 0.04, oct: -1, cut: 900, fenv: 1500, ftau: 0.05, gate: 0.6 },
      arp: { wave: 'pulse', duty: 0.125, gain: 0.085, a: 0.002, d: 0.05, s: 0.3, r: 0.03, oct: 1, cut: 6000, gate: 0.55 },
      lead: { wave: 'saw', gain: 0.1, a: 0.006, d: 0.08, s: 0.75, r: 0.05, oct: 0, cut: 5200, fenv: 2500, ftau: 0.08, vib: [6.5, 14, 0.2], gate: 0.9 },
    },
    kitv: {
      kick: { f0: 170, f1: 46, sw: 0.06, len: 0.2, g: 0.62 },
      snare: { hp: 2200, len: 0.13, g: 0.36, tone: 0.2, tf: 220 },
      hat: { hp: 8500, len: 0.03, olen: 0.12, g: 0.13 },
    },
  },

  // ---------------------------------------------------------------- cozy_puzzle
  cozy_puzzle: {
    title: 'Cozy Puzzle',
    vibe: 'lofi, warm, swung, rainy-afternoon thinking music',
    kit: 'puzzle / sokoban / memory / pantry builder',
    bpm: 78, root: 50, scale: 'dorian', swing: 0.3, bars: 8, cpb: 1,
    prog: [
      [0, 'min7'], [5, 'dom7'], [10, 'maj7'], [3, 'maj7'],
      [0, 'min7'], [7, 'min7'], [5, 'dom7'], [10, 'maj7'],
    ],
    pad: { pats: ['x... .... .... ....'] },
    bass: { pats: ['1--- ---- ..5- 3---', '1--- ..1. ---- 5.3.'] },
    arp: { pats: ['0..2 ..1. 3..2 ..1.', '0..1 ..2. 3... 2.1.'] },
    lead: [
      '4--- ..2- 4--- 6-4-',
      '5--- ---- 3--- 2-3-',
      'a--- ..8- 6--- ....',
      '4--- 6-8- a--- 8-6-',
      '7--- ..9- 7--- 6-4-',
      '8--- a-8- 6--- 4---',
      '7--- 5-3- 5--- 7-9-',
      '8--- 6-4- 6--- ....',
    ],
    drums: {
      kick: ['x... .... ..x. ....', 'x... .... ..x. ..x.'],
      snare: ['.... x... .... x..g'],
      hat: ['x.x. x.x. x.x. x.xg'],
      fill: { snare: '.... x... .g.x .x.x' },
    },
    inst: {
      pad: { wave: 'sine', gain: 0.08, a: 0.35, d: 0.4, s: 0.7, r: 0.9, oct: 0, cut: 1800, detune: 7, gate: 0.99 },
      bass: { wave: 'sine', gain: 0.4, a: 0.01, d: 0.2, s: 0.7, r: 0.15, oct: -1, cut: 700, gate: 0.95 },
      arp: { wave: 'triangle', gain: 0.14, a: 0.004, d: 0.35, s: 0.1, r: 0.25, oct: 1, cut: 2200, fenv: 1800, ftau: 0.12, gate: 1.4 },
      lead: { wave: 'triangle', gain: 0.12, a: 0.03, d: 0.2, s: 0.65, r: 0.25, oct: 0, cut: 2600, vib: [4.2, 9, 0.4], gate: 0.97 },
    },
    kitv: {
      kick: { f0: 105, f1: 42, sw: 0.09, len: 0.3, g: 0.6 },
      snare: { hp: 900, len: 0.2, g: 0.2, tone: 0.45, tf: 170 },
      hat: { hp: 6000, len: 0.04, olen: 0.15, g: 0.08 },
    },
  },

  // ---------------------------------------------------------------- boss_bounce
  boss_bounce: {
    title: 'Boss Bounce',
    vibe: 'menacing but playful, staccato harmonic-minor boss arena',
    kit: 'boss fight / shooter / bumper arena',
    bpm: 138, root: 45, scale: 'harmonic_minor', swing: 0.06, bars: 8, cpb: 1,
    prog: [
      [0, 'min'], [0, 'min'], [8, 'maj'], [7, 'dom7'],
      [0, 'min'], [5, 'min'], [2, 'dim'], [7, 'dom7'],
    ],
    pad: { pats: ['x... .... x... ....'], len: 3 },
    bass: { pats: ['1..1 ..8. 1..1 ..5.', '1.1. 8.1. 1.1. 8.5.'] },
    arp: { pats: ['0.1. 2.1. 0.1. 2.1.', '0.2. 1.2. 0.2. 3.2.'] },
    lead: [
      '7.7. 9.7. b.9. 7...',
      '4.7. 9.b. 9.7. 4...',
      '9.7. 5.7. 9.b. 9...',
      '6.8. a.8. 6.4. 6...',
      '7.9. b.d. c.b. 9...',
      'a.c. e.c. a.7. 5...',
      '8.a. c.a. 8.5. 3...',
      '6.8. a.c. d.c. 8...',
    ],
    drums: {
      kick: ['x..x ..x. x..x ..x.', 'x..x ..x. x.x. ..xx'],
      snare: ['.... x... .... x...', '.... x... ..g. x..g'],
      hat: ['x.xx x.xx x.xx x.xx', 'xxxx xxxx xxxx xxXx'],
      fill: { snare: 'x.x. x.x. xxxx xxxX', kick: 'x..x ..x. x... ....' },
    },
    inst: {
      pad: { wave: 'saw', gain: 0.045, a: 0.01, d: 0.15, s: 0.4, r: 0.12, oct: 1, cut: 1800, gate: 0.85 },
      bass: { wave: 'square', gain: 0.24, a: 0.003, d: 0.08, s: 0.55, r: 0.05, oct: 0, cut: 700, fenv: 1400, ftau: 0.04, gate: 0.6 },
      arp: { wave: 'pulse', duty: 0.125, gain: 0.08, a: 0.002, d: 0.05, s: 0.3, r: 0.03, oct: 2, cut: 5200, gate: 0.5 },
      lead: { wave: 'pulse', duty: 0.25, gain: 0.12, a: 0.004, d: 0.07, s: 0.6, r: 0.04, oct: 1, cut: 5600, gate: 0.55 },
    },
    kitv: {
      kick: { f0: 190, f1: 40, sw: 0.08, len: 0.26, g: 0.68 },
      snare: { hp: 2600, len: 0.15, g: 0.4, tone: 0.15, tf: 240 },
      hat: { hp: 9000, len: 0.028, olen: 0.1, g: 0.12 },
    },
  },

  // ---------------------------------------------------------------- lantern_night
  lantern_night: {
    title: 'Lantern Night',
    vibe: 'dreamy, glowing, pentatonic bells under a quiet sky',
    kit: 'night garden / fishing / hide-and-seek / stargazing',
    bpm: 84, root: 57, scale: 'minor_pent', swing: 0.12, bars: 8, cpb: 1,
    prog: [
      [0, 'min7'], [8, 'maj7'], [3, 'maj'], [10, 'add9'],
      [0, 'min7'], [5, 'min7'], [8, 'maj7'], [7, 'sus4'],
    ],
    pad: { pats: ['x... .... .... ....'] },
    bass: { pats: ['1--- ---- ---- 5---', '1--- ---- 5--- ----'] },
    arp: { pats: ['0.1. 2.3. 4.3. 2.1.', '0.2. 1.3. 2.4. 3.1.'] },
    lead: [
      '3--- ---- 4--- 3-1-',
      '2--- ---- 1--- 0---',
      '3--- ..4- 5--- 4-3-',
      '2--- ---- 3--- 2-1-',
      '5--- ..7- 8--- 7-5-',
      '7--- ---- 5--- 3-2-',
      '5--- 3-1- 3--- 5-7-',
      '8--- ---- 7--- 5---',
    ],
    drums: {
      kick: ['x... .... .... ....', 'x... .... ..x. ....'],
      snare: ['.... .... x... ....'],
      hat: ['..x. ..x. ..x. ..xg'],
      fill: { snare: '.... .... x... x.xx' },
    },
    inst: {
      pad: { wave: 'sine', gain: 0.075, a: 0.6, d: 0.5, s: 0.75, r: 1.2, oct: 0, cut: 1600, detune: 9, gate: 0.99 },
      bass: { wave: 'sine', gain: 0.36, a: 0.02, d: 0.3, s: 0.75, r: 0.3, oct: -1, cut: 600, gate: 0.98 },
      arp: { wave: 'sine', gain: 0.13, a: 0.003, d: 0.5, s: 0.05, r: 0.5, oct: 1, cut: 4000, fenv: 2500, ftau: 0.2, gate: 1.6 },
      lead: { wave: 'triangle', gain: 0.13, a: 0.01, d: 0.6, s: 0.25, r: 0.6, oct: 0, cut: 3500, fenv: 1500, ftau: 0.3, vib: [4.8, 10, 0.5], gate: 1.2 },
    },
    kitv: {
      kick: { f0: 95, f1: 40, sw: 0.1, len: 0.32, g: 0.5 },
      snare: { hp: 1200, len: 0.1, g: 0.16, tone: 0.55, tf: 330 },
      hat: { hp: 6800, len: 0.05, olen: 0.2, g: 0.07 },
    },
  },

  // ---------------------------------------------------------------- parade_march
  parade_march: {
    title: 'Parade March',
    vibe: 'brassy oom-pah march, strutting and cheerful',
    kit: 'parade / conga line / party / rhythm follow-the-leader',
    bpm: 120, root: 58, scale: 'major', swing: 0, bars: 8, cpb: 1,
    prog: [
      [0, 'maj'], [0, 'maj'], [5, 'maj'], [7, 'dom7'],
      [0, 'maj'], [9, 'min'], [5, 'maj'], [7, 'dom7'],
    ],
    pad: { pats: ['..x. ..x. ..x. ..x.'], len: 2 },
    bass: { pats: ['1-.. 5-.. 1-.. 5-..', '1-.. 5-.. 1-.. 5-8.'] },
    arp: { pats: ['0.2. 3.2. 0.2. 3.5.', '..0. ..2. ..3. ..2.'] },
    lead: [
      '0--2 4-.4 7--- 4-2-',
      '2-.4 7-.9 7--- 4---',
      '5--5 7-.7 9--- 7-5-',
      '6-.6 8-.8 a--- 8-6-',
      '7--7 9-.9 b--- 9-7-',
      '9--7 5-.5 7--- 9---',
      '7--5 3-.3 5--- 7-9-',
      '8-6- 4-2- 4--- ....',
    ],
    drums: {
      kick: ['x... x... x... x...'],
      snare: ['X.xg x.xg X.xg x.xx', 'x.xx x.xg x.xx x.xx'],
      hat: ['o... .... o... ....', 'o... ..x. o... ..x.'],
      fill: { snare: 'x.xx x.xx xxxx xxXX' },
    },
    inst: {
      pad: { wave: 'square', gain: 0.045, a: 0.004, d: 0.08, s: 0.35, r: 0.06, oct: 0, cut: 2000, gate: 0.8 },
      bass: { wave: 'triangle', gain: 0.4, a: 0.004, d: 0.08, s: 0.6, r: 0.05, oct: -1, gate: 0.75 },
      arp: { wave: 'pulse', duty: 0.25, gain: 0.08, a: 0.002, d: 0.06, s: 0.2, r: 0.03, oct: 1, cut: 5200, gate: 0.5 },
      lead: { wave: 'saw', gain: 0.1, a: 0.01, d: 0.1, s: 0.75, r: 0.07, oct: 0, cut: 3600, fenv: 1800, ftau: 0.1, vib: [5.2, 10, 0.3], gate: 0.95 },
    },
    kitv: {
      kick: { f0: 130, f1: 52, sw: 0.06, len: 0.2, g: 0.6 },
      snare: { hp: 2000, len: 0.1, g: 0.3, tone: 0.2, tf: 230 },
      hat: { hp: 7200, len: 0.05, olen: 0.3, g: 0.12 },
    },
  },
};

const THEME_ORDER = ['sunny_meadow', 'turbo_kart', 'cozy_puzzle', 'boss_bounce', 'lantern_night', 'parade_march'];

// ---------------------------------------------------------------------------
// Pure note-event generation (deterministic, no audio)
// ---------------------------------------------------------------------------

const strip = (s) => String(s).replace(/\s+/g, '');
const midiToFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const DRUM_VEL = { x: 0.8, X: 1, g: 0.4, o: 0.8 };
const STEP_VEL = [1, 0.7, 0.85, 0.7];

function degreeOfChar(c) {
  if (c >= '0' && c <= '9') return c.charCodeAt(0) - 48;
  if (c >= 'a' && c <= 'h') return 10 + c.charCodeAt(0) - 97;
  if (c === 'Z') return -1;
  if (c === 'Y') return -2;
  if (c === 'X') return -3;
  return null;
}

function chordTones(th, idx) {
  const [r, type] = th.prog[idx];
  return { r, iv: CHORDS[type] || CHORDS.maj };
}

// Parse a 16-char melodic pattern into [{step, sym, len}] (len counts trailing '-').
function parseNotes(pat) {
  const p = strip(pat);
  const out = [];
  for (let s = 0; s < p.length; s++) {
    const c = p[s];
    if (c === '.' || c === '-') continue;
    let len = 1;
    while (s + len < p.length && p[s + len] === '-') len++;
    out.push({ step: s, sym: c, len });
  }
  return out;
}

function genEvents(th, bars) {
  const stepDur = 60 / th.bpm / 4;
  const scale = SCALES[th.scale] || SCALES.major;
  const n = scale.length;
  const loopBars = th.bars;
  const cpb = th.cpb || 1;
  const ev = [];
  const swingOf = (s) => (s % 2 === 1 ? th.swing * stepDur : 0);
  const push = (b, s, voice, midi, durSteps, vel, gate) => {
    const t = (b * STEPS + s) * stepDur + swingOf(s);
    ev.push({
      t,
      beat: (b * STEPS + s) / 4,
      bar: b,
      step: s,
      voice,
      layer: VOICE_LAYER[voice],
      midi,
      freq: midi == null ? 0 : midiToFreq(midi),
      dur: durSteps * stepDur * gate,
      vel,
    });
  };
  const chordIdx = (b, s) => (b % loopBars) * cpb + Math.floor((s * cpb) / STEPS);

  for (let b = 0; b < bars; b++) {
    const lb = b % loopBars;
    const last = lb === loopBars - 1;

    // pad
    {
      const pat = strip(th.pad.pats[lb % th.pad.pats.length]);
      const hits = [];
      for (let s = 0; s < STEPS; s++) if (pat[s] === 'x') hits.push(s);
      hits.forEach((s, i) => {
        const next = i + 1 < hits.length ? hits[i + 1] : STEPS;
        const slotEnd = (Math.floor((s * cpb) / STEPS) + 1) * (STEPS / cpb);
        let len = Math.min(next, slotEnd) - s;
        if (th.pad.len) len = Math.min(len, th.pad.len);
        const { r, iv } = chordTones(th, chordIdx(b, s));
        const base = th.root + 12 * th.inst.pad.oct + r;
        for (const k of iv) push(b, s, 'pad', base + k, len, 0.85, th.inst.pad.gate);
      });
    }

    // bass
    for (const nt of parseNotes(th.bass.pats[lb % th.bass.pats.length])) {
      const { r, iv } = chordTones(th, chordIdx(b, nt.step));
      const base = th.root + 12 * th.inst.bass.oct + r;
      const off = {
        '1': 0, '3': iv[1], '5': iv[2], '7': iv[3] === undefined ? 10 : iv[3], '8': 12,
        '2': 2, '4': 5, '6': 9, L: -12, v: iv[2] - 12,
      }[nt.sym];
      if (off === undefined) continue;
      push(b, nt.step, 'bass', base + off, nt.len, STEP_VEL[nt.step % 4], th.inst.bass.gate);
    }

    // arp
    for (const nt of parseNotes(th.arp.pats[lb % th.arp.pats.length])) {
      const { r, iv } = chordTones(th, chordIdx(b, nt.step));
      const idx = degreeOfChar(nt.sym);
      if (idx === null) continue;
      const m = iv.length;
      const base = th.root + 12 * th.inst.arp.oct + r;
      const midi = base + iv[((idx % m) + m) % m] + 12 * Math.floor(idx / m);
      push(b, nt.step, 'arp', midi, nt.len, STEP_VEL[nt.step % 4], th.inst.arp.gate);
    }

    // lead
    for (const nt of parseNotes(th.lead[lb])) {
      const d = degreeOfChar(nt.sym);
      if (d === null) continue;
      const midi = th.root + 12 * th.inst.lead.oct + 12 * Math.floor(d / n) + scale[((d % n) + n) % n];
      push(b, nt.step, 'lead', midi, nt.len, STEP_VEL[nt.step % 4], th.inst.lead.gate);
    }

    // drums
    const lane = (key, voiceFor) => {
      const pats = th.drums[key];
      let pat = strip(pats[lb % pats.length]);
      if (last && th.drums.fill && th.drums.fill[key]) pat = strip(th.drums.fill[key]);
      for (let s = 0; s < STEPS; s++) {
        const c = pat[s];
        if (!c || c === '.') continue;
        const vel = DRUM_VEL[c];
        if (vel === undefined) continue;
        push(b, s, voiceFor(c), null, 1, vel, 1);
      }
    };
    lane('kick', () => 'kick');
    lane('snare', () => 'snare');
    lane('hat', (c) => (c === 'o' ? 'ohat' : 'hat'));
  }

  ev.sort((a, b) => a.t - b.t || VOICE_ORDER.indexOf(a.voice) - VOICE_ORDER.indexOf(b.voice) || (a.midi || 0) - (b.midi || 0));
  return ev;
}

const _loopCache = {};
function loopEvents(name) {
  if (!_loopCache[name]) _loopCache[name] = genEvents(THEMES[name], THEMES[name].bars);
  return _loopCache[name];
}

/** Pure + deterministic. Returns an array of note events (sorted by time) for `bars` bars (default: one loop).
 *  event = { t, beat, bar, step, voice, layer, midi, freq, dur, vel }  (t/dur in seconds; drums have midi null) */
export function renderThemeEvents(name, bars) {
  try {
    const th = THEMES[name];
    if (!th) return [];
    const n = Number.isFinite(bars) && bars > 0 ? Math.floor(bars) : th.bars;
    return genEvents(th, n);
  } catch (e) {
    return [];
  }
}

export function listThemes() {
  return THEME_ORDER.slice();
}

function loopSecondsOf(th) {
  return (th.bars * STEPS * 60) / th.bpm / 4;
}

export function getThemeInfo(name) {
  try {
    const th = THEMES[name];
    if (!th) return null;
    return {
      name,
      title: th.title,
      bpm: th.bpm,
      key: NOTE_NAMES[th.root % 12],
      scale: th.scale,
      vibe: th.vibe,
      kit: th.kit,
      swing: th.swing,
      bars: th.bars,
      beatsPerBar: 4,
      secondsPerBeat: 60 / th.bpm,
      loopSeconds: loopSecondsOf(th),
      layers: LAYER_NAMES.slice(),
    };
  } catch (e) {
    return null;
  }
}

/** Plain-data copy of a theme definition (used by tooling that mirrors the data in other engines). */
export function getThemeData(name) {
  const th = THEMES[name];
  return th ? JSON.parse(JSON.stringify(th)) : null;
}

/** Returns a list of human-readable problems (empty array when every theme is well-formed). */
export function validateThemes() {
  const bad = [];
  const chk16 = (nm, label, pat) => {
    if (strip(pat).length !== STEPS) bad.push(nm + ': ' + label + ' pattern is not 16 steps: ' + pat);
  };
  for (const nm of THEME_ORDER) {
    const th = THEMES[nm];
    if (!th) { bad.push('missing ' + nm); continue; }
    if (th.prog.length !== th.bars * (th.cpb || 1)) bad.push(nm + ': prog length mismatch');
    if (th.lead.length !== th.bars) bad.push(nm + ': lead bar count mismatch');
    th.lead.forEach((p) => chk16(nm, 'lead', p));
    th.pad.pats.forEach((p) => chk16(nm, 'pad', p));
    th.bass.pats.forEach((p) => chk16(nm, 'bass', p));
    th.arp.pats.forEach((p) => chk16(nm, 'arp', p));
    for (const k of ['kick', 'snare', 'hat']) th.drums[k].forEach((p) => chk16(nm, k, p));
    if (th.drums.fill) for (const k of Object.keys(th.drums.fill)) chk16(nm, 'fill.' + k, th.drums.fill[k]);
    th.prog.forEach(([, t]) => { if (!CHORDS[t]) bad.push(nm + ': unknown chord ' + t); });
    if (!SCALES[th.scale]) bad.push(nm + ': unknown scale');
  }
  return bad;
}

// ---------------------------------------------------------------------------
// Web Audio engine (lazy, never throws, silent no-op when no AudioContext)
// ---------------------------------------------------------------------------

const S = {
  ctx: null,
  dest: null,
  master: null,
  comp: null,
  vol: 0.8,
  intensity: 0.8,
  sessions: [],
  cur: null,
  timer: null,
  failed: false,
  noise: null,
  noiseCtr: 0,
  pulse: {},
  virtual: null,
  unlock: false,
};

function layerTarget(th, layer, x) {
  if (layer === 0) return 1;
  const r = (th.layers && th.layers[LAYER_NAMES[layer]]) || DEFAULT_LAYERS[LAYER_NAMES[layer]];
  const u = clamp01((x - r[0]) / (r[1] - r[0]));
  return u * u * (3 - 2 * u);
}

function installUnlock() {
  if (S.unlock) return;
  S.unlock = true;
  try {
    const g = globalThis;
    if (typeof g.addEventListener !== 'function') return;
    const evs = ['pointerdown', 'keydown', 'touchstart', 'click'];
    const handler = () => {
      try {
        if (S.ctx && S.ctx.state === 'suspended') S.ctx.resume().catch(() => {});
        if (S.ctx && S.ctx.state === 'running') {
          evs.forEach((e) => g.removeEventListener(e, handler, true));
          S.unlock = false;
        }
      } catch (e) { /* ignore */ }
    };
    evs.forEach((e) => g.addEventListener(e, handler, true));
  } catch (e) { /* ignore */ }
}

function buildGraph(ctx, dest) {
  S.master = ctx.createGain();
  S.master.gain.value = S.vol;
  S.comp = ctx.createDynamicsCompressor();
  try {
    S.comp.threshold.value = -12;
    S.comp.knee.value = 10;
    S.comp.ratio.value = 12;
    S.comp.attack.value = 0.003;
    S.comp.release.value = 0.2;
  } catch (e) { /* ignore */ }
  S.master.connect(S.comp);
  S.comp.connect(dest || ctx.destination);
  // deterministic noise buffer (1 second)
  const len = Math.max(1, Math.floor(ctx.sampleRate));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let seed = 12345;
  for (let i = 0; i < len; i++) {
    seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
    d[i] = ((seed >>> 8) / 8388608) - 1;
  }
  S.noise = buf;
  S.pulse = {};
}

function ensureCtx() {
  if (S.ctx) return S.ctx;
  if (S.failed) return null;
  try {
    const Ctor = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (typeof Ctor !== 'function') { S.failed = true; return null; }
    const ctx = new Ctor();
    S.ctx = ctx;
    buildGraph(ctx, S.dest);
    installUnlock();
    return ctx;
  } catch (e) {
    S.ctx = null;
    S.failed = true;
    return null;
  }
}

function resumeCtx() {
  try {
    if (S.ctx && S.ctx.state === 'suspended') {
      const p = S.ctx.resume();
      if (p && p.catch) p.catch(() => {});
    }
  } catch (e) { /* ignore */ }
}

/** Optionally hand the engine your own AudioContext (and destination node). Returns true when audio is available. */
export function attach(audioContext, destination) {
  try {
    if (audioContext && audioContext !== S.ctx) {
      stopAll(0);
      S.ctx = audioContext;
      S.dest = destination || null;
      S.failed = false;
      buildGraph(audioContext, S.dest);
      installUnlock();
      resumeCtx();
    } else if (!audioContext) {
      ensureCtx();
      resumeCtx();
    }
    return !!S.ctx;
  } catch (e) {
    S.ctx = null;
    S.failed = true;
    return false;
  }
}

export function isAudioActive() {
  return !!S.ctx;
}

function getPulse(duty) {
  const key = String(duty);
  if (S.pulse[key]) return S.pulse[key];
  const H = 48;
  const real = new Float32Array(H + 1);
  const imag = new Float32Array(H + 1);
  for (let k = 1; k <= H; k++) real[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty);
  const w = S.ctx.createPeriodicWave(real, imag);
  S.pulse[key] = w;
  return w;
}

function envPoints(a, d, s, r, dur) {
  a = Math.max(0.002, a);
  d = Math.max(0.002, d);
  const pts = [[0, 0]];
  let lv;
  if (dur <= a) {
    lv = dur / a;
    pts.push([dur, lv]);
  } else if (dur <= a + d) {
    lv = 1 + (s - 1) * ((dur - a) / d);
    pts.push([a, 1], [dur, lv]);
  } else {
    lv = s;
    pts.push([a, 1], [a + d, s], [dur, s]);
  }
  pts.push([dur + Math.max(0.01, r), 0]);
  return pts;
}

function playNote(sess, inst, freq, when, dur, vel) {
  const ctx = S.ctx;
  const peak = inst.gain * vel;
  const g = ctx.createGain();
  const pts = envPoints(inst.a, inst.d, inst.s, inst.r, dur);
  g.gain.setValueAtTime(0, when);
  for (let i = 1; i < pts.length; i++) g.gain.linearRampToValueAtTime(pts[i][1] * peak, when + pts[i][0]);
  let head = g;
  let filt = null;
  if (inst.cut && inst.cut < 15000) {
    filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.Q.value = inst.q || 0.8;
    if (inst.fenv) {
      filt.frequency.setValueAtTime(inst.cut + inst.fenv, when);
      filt.frequency.setTargetAtTime(inst.cut, when, inst.ftau || 0.08);
    } else {
      filt.frequency.setValueAtTime(inst.cut, when);
    }
    filt.connect(g);
    head = filt;
  }
  g.connect(sess.bus[inst.layer]);
  const end = when + pts[pts.length - 1][0] + 0.05;
  const count = inst.detune ? 2 : 1;
  const oscs = [];
  for (let k = 0; k < count; k++) {
    const o = ctx.createOscillator();
    if (inst.wave === 'pulse') o.setPeriodicWave(getPulse(inst.duty || 0.5));
    else o.type = inst.wave === 'saw' ? 'sawtooth' : inst.wave;
    o.frequency.setValueAtTime(freq, when);
    if (count === 2) o.detune.setValueAtTime(k === 0 ? -inst.detune : inst.detune, when);
    if (count === 2) {
      const hg = ctx.createGain();
      hg.gain.value = 0.5;
      o.connect(hg);
      hg.connect(head);
    } else {
      o.connect(head);
    }
    o.start(when);
    o.stop(end);
    oscs.push(o);
  }
  if (inst.vib && dur > 0.25) {
    const lfo = ctx.createOscillator();
    const lg = ctx.createGain();
    lfo.frequency.value = inst.vib[0];
    lg.gain.setValueAtTime(0, when);
    lg.gain.setValueAtTime(0, when + inst.vib[2]);
    lg.gain.linearRampToValueAtTime(inst.vib[1], when + inst.vib[2] + 0.2);
    lfo.connect(lg);
    oscs.forEach((o) => lg.connect(o.detune));
    lfo.start(when);
    lfo.stop(end);
  }
}

function noiseSrc(when, len) {
  const ctx = S.ctx;
  const src = ctx.createBufferSource();
  src.buffer = S.noise;
  src.loop = true;
  S.noiseCtr = (S.noiseCtr + 1) % 97;
  src.start(when, (S.noiseCtr * 0.0097) % 0.9);
  src.stop(when + len + 0.05);
  return src;
}

function playDrum(sess, th, voice, when, vel) {
  const ctx = S.ctx;
  const bus = sess.bus[1];
  const kit = th.kitv;
  if (voice === 'kick') {
    const k = kit.kick;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(k.f0, when);
    o.frequency.exponentialRampToValueAtTime(k.f1, when + k.sw);
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(k.g * vel, when + 0.002);
    g.gain.exponentialRampToValueAtTime(0.001, when + k.len);
    o.connect(g);
    g.connect(bus);
    o.start(when);
    o.stop(when + k.len + 0.03);
  } else if (voice === 'snare') {
    const k = kit.snare;
    const src = noiseSrc(when, k.len);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = k.hp;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(k.g * vel, when);
    ng.gain.exponentialRampToValueAtTime(0.001, when + k.len);
    src.connect(hp);
    hp.connect(ng);
    ng.connect(bus);
    const o = ctx.createOscillator();
    const tg = ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(k.tf, when);
    o.frequency.exponentialRampToValueAtTime(k.tf * 0.55, when + k.len * 0.7);
    tg.gain.setValueAtTime(k.g * k.tone * vel, when);
    tg.gain.exponentialRampToValueAtTime(0.001, when + k.len * 0.7);
    o.connect(tg);
    tg.connect(bus);
    o.start(when);
    o.stop(when + k.len + 0.03);
  } else {
    const k = kit.hat;
    const len = voice === 'ohat' ? k.olen : k.len;
    const src = noiseSrc(when, len);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = k.hp;
    const g = ctx.createGain();
    g.gain.setValueAtTime(k.g * vel, when);
    g.gain.exponentialRampToValueAtTime(0.001, when + len);
    src.connect(hp);
    hp.connect(g);
    g.connect(bus);
  }
}

function scheduleEvent(sess, ev, when) {
  const th = sess.th;
  if (sess.target[ev.layer] < 0.01) return;
  if (ev.voice === 'kick' || ev.voice === 'snare' || ev.voice === 'hat' || ev.voice === 'ohat') {
    playDrum(sess, th, ev.voice, when, ev.vel);
  } else {
    const inst = sess.inst[ev.voice];
    playNote(sess, inst, ev.freq, when, Math.max(0.03, ev.dur), ev.vel);
  }
}

function tick() {
  try {
    const ctx = S.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    const look = typeof document !== 'undefined' && document.hidden ? 1.5 : 0.12;
    for (const sess of S.sessions) {
      if (sess.stopping) continue;
      const evs = sess.events;
      const loopDur = sess.loopDur;
      // fast-forward after a long stall (keeps beat alignment)
      if (sess.loopStart + loopDur < now - 1) {
        const skip = Math.floor((now - sess.loopStart) / loopDur);
        sess.loopStart += skip * loopDur;
        sess.idx = 0;
      }
      let guard = 0;
      while (guard++ < 4000) {
        const ev = evs[sess.idx];
        const when = sess.loopStart + ev.t;
        if (when >= now + look) break;
        if (when >= now - 0.03) scheduleEvent(sess, ev, when);
        sess.idx++;
        if (sess.idx >= evs.length) {
          sess.idx = 0;
          sess.loopStart += loopDur;
        }
      }
    }
  } catch (e) { /* never throw out of the timer */ }
}

function ensureTimer() {
  if (S.timer || !S.ctx) return;
  try {
    S.timer = setInterval(tick, 25);
  } catch (e) { /* ignore */ }
}

function dropSession(sess) {
  try {
    sess.stopping = true;
    sess.out.disconnect();
  } catch (e) { /* ignore */ }
  S.sessions = S.sessions.filter((s) => s !== sess);
  if (!S.sessions.length && S.timer) {
    clearInterval(S.timer);
    S.timer = null;
  }
}

function fadeOutSession(sess, fade) {
  try {
    sess.stopping = true;
    const ctx = S.ctx;
    const t = ctx.currentTime;
    sess.out.gain.cancelScheduledValues(t);
    sess.out.gain.setValueAtTime(sess.out.gain.value, t);
    sess.out.gain.linearRampToValueAtTime(0, t + Math.max(0.02, fade));
    setTimeout(() => dropSession(sess), Math.max(0.02, fade) * 1000 + 400);
  } catch (e) {
    dropSession(sess);
  }
}

function stopAll(fade) {
  try {
    S.virtual = null;
    S.cur = null;
    if (!S.ctx) { S.sessions = []; return; }
    for (const s of S.sessions.slice()) {
      if (fade > 0) fadeOutSession(s, fade);
      else dropSession(s);
    }
  } catch (e) { /* ignore */ }
}

/** Start a theme. Returns true when the theme is accepted (audible, or running on the silent beat clock). */
export function playTheme(name, opts) {
  try {
    const th = THEMES[name];
    if (!th) return false;
    const o = opts || {};
    if (Number.isFinite(o.intensity)) S.intensity = clamp01(o.intensity);
    if (Number.isFinite(o.volume)) setVolume(o.volume);
    if (S.cur && S.cur.name === name && !S.cur.stopping) {
      setIntensity(S.intensity);
      return true;
    }
    const ctx = ensureCtx();
    if (!ctx || !S.master) {
      // silent mode: keep a virtual beat clock so beat-synced visuals still work
      S.virtual = { name, t0: Date.now() };
      S.cur = null;
      return true;
    }
    resumeCtx();
    const fadeIn = Number.isFinite(o.fadeIn) ? Math.max(0, o.fadeIn) : 0.35;
    const cross = Number.isFinite(o.crossfade) ? Math.max(0, o.crossfade) : 0.6;
    for (const s of S.sessions.slice()) if (!s.stopping) fadeOutSession(s, cross);

    const now = ctx.currentTime;
    const sess = {
      name,
      th,
      events: loopEvents(name),
      loopDur: loopSecondsOf(th),
      t0: now + 0.08,
      loopStart: now + 0.08,
      idx: 0,
      stopping: false,
      out: ctx.createGain(),
      bus: [],
      target: [1, 0, 0, 0],
      inst: {},
    };
    for (const v of ['pad', 'bass', 'arp', 'lead']) sess.inst[v] = Object.assign({ layer: VOICE_LAYER[v] }, th.inst[v]);
    sess.out.gain.setValueAtTime(0, now);
    sess.out.gain.linearRampToValueAtTime(1, now + 0.08 + Math.max(0.001, fadeIn));
    sess.out.connect(S.master);
    for (let l = 0; l < 4; l++) {
      const b = ctx.createGain();
      sess.target[l] = layerTarget(th, l, S.intensity);
      b.gain.value = sess.target[l];
      b.connect(sess.out);
      sess.bus.push(b);
    }
    S.sessions.push(sess);
    S.cur = sess;
    S.virtual = null;
    ensureTimer();
    tick();
    return true;
  } catch (e) {
    return false;
  }
}

/** Fade out and stop the current theme (default 0.8 s). */
export function stopTheme(fadeSeconds) {
  try {
    const f = Number.isFinite(fadeSeconds) ? Math.max(0, fadeSeconds) : 0.8;
    stopAll(f);
  } catch (e) { /* ignore */ }
}

/** 0..1. Smoothly fades layers in: base (pad+bass) always, then drums, arp, lead. */
export function setIntensity(x) {
  try {
    if (!Number.isFinite(x)) return;
    S.intensity = clamp01(x);
    if (!S.ctx) return;
    const now = S.ctx.currentTime;
    for (const sess of S.sessions) {
      if (sess.stopping) continue;
      for (let l = 0; l < 4; l++) {
        sess.target[l] = layerTarget(sess.th, l, S.intensity);
        sess.bus[l].gain.cancelScheduledValues(now);
        sess.bus[l].gain.setTargetAtTime(sess.target[l], now, 0.15);
      }
    }
  } catch (e) { /* ignore */ }
}

/** 0..1 master volume (applied before the soft limiter). */
export function setVolume(x) {
  try {
    if (!Number.isFinite(x)) return;
    S.vol = clamp01(x);
    if (S.master && S.ctx) {
      const now = S.ctx.currentTime;
      S.master.gain.cancelScheduledValues(now);
      S.master.gain.setTargetAtTime(S.vol, now, 0.04);
    }
  } catch (e) { /* ignore */ }
}

/** Beat-sync info for visuals. Poll it from requestAnimationFrame.
 *  { playing, audible, theme, bpm, time, beat, bar, beatInBar, step, phase, barPhase, loopPhase, intensity, volume } */
export function getBeatInfo() {
  const none = {
    playing: false, audible: false, theme: null, bpm: 0, time: 0, beat: 0, bar: 0, beatInBar: 0,
    step: 0, phase: 0, barPhase: 0, loopPhase: 0, intensity: S.intensity, volume: S.vol,
  };
  try {
    let name = null;
    let t = 0;
    let audible = false;
    if (S.cur && S.ctx && !S.cur.stopping) {
      name = S.cur.name;
      const lat = (S.ctx.outputLatency || S.ctx.baseLatency || 0);
      t = S.ctx.currentTime - lat - S.cur.t0;
      audible = true;
    } else if (S.virtual) {
      name = S.virtual.name;
      t = (Date.now() - S.virtual.t0) / 1000;
    } else {
      return none;
    }
    const th = THEMES[name];
    if (t < 0) t = 0;
    const spb = 60 / th.bpm;
    const beatF = t / spb;
    const beat = Math.floor(beatF);
    const loopDur = loopSecondsOf(th);
    return {
      playing: true,
      audible,
      theme: name,
      bpm: th.bpm,
      time: t,
      beat,
      bar: Math.floor(beat / 4),
      beatInBar: beat % 4,
      step: Math.floor(beatF * 4) % 4,
      phase: beatF - beat,
      barPhase: (beatF % 4) / 4,
      loopPhase: (t % loopDur) / loopDur,
      intensity: S.intensity,
      volume: S.vol,
    };
  } catch (e) {
    return none;
  }
}

export default {
  playTheme, stopTheme, setIntensity, setVolume, listThemes, getThemeInfo, getBeatInfo,
  attach, renderThemeEvents, isAudioActive, getThemeData, validateThemes,
};
