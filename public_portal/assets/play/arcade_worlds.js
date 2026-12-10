// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Unified Three.js WebGL2 8-World Playable Deck with Virgin-Canvas Node Replacement, Gamepad/Touch Input, and #r= Remix Codec.

import { THREE, Showcase3DCore } from './showcase_3d_engine.js';
import { WORLDS_PACK_A } from './worlds_pack_a.js';
import { WORLDS_PACK_B } from './worlds_pack_b.js';
import { WORLD_VOXEL_FRONTIER_PS2 } from './kernels/voxel_survival_kernel.js';
import { WORLD_BRAMBLE_WARP_HUB_PS1 } from './kernels/corridor_platformer_kernel.js';
import { WORLD_SKYBRIDGE_ACE_WING_PS2 } from './kernels/aero_flight_kernel.js';
import { WORLD_CALM_AAC_SANCTUARY_G20, mountCalmAacDock } from './kernels/g20_calm_aac_hooks.js';
import { GENRES_G02_G18_WORLDS } from './kernels/genres_g02_g18_registry.js';
import * as ConsoleMemoryCard from './console_memory_card.js';
import * as Ps2RetroPipeline from './ps2_retro_pipeline.js';

const PACKS_ORIGIN = 'https://packs.wishsmith.ai';
const STAGE_W = 960;
const STAGE_H = 540;
const DEFAULT_SLUG = 'voxel_frontier_ps2';
let activeMemorySlot = 'slot_1';

const PREFERRED_ORDER = [
  'voxel_frontier_ps2',
  'bramble_warp_hub_ps1',
  'skybridge_ace_wing_ps2',
  'calm_aac_discovery_island',
  ...(Array.isArray(GENRES_G02_G18_WORLDS) ? GENRES_G02_G18_WORLDS.map((w) => w.slug) : []),
  'lantern_fox_reading_town',
  'skybridge_ik_mech_3d',
  'canyon_drift_kart',
  'castle_fortress_voxel',
  'clockwork_domino_foundry',
  'starlight_coop_joust',
  'math_quarry_fractions',
  'biology_food_web_lab'
];

// Combine PS1/PS2 Flagship Kernels + 16 Unified 3D Genres (G02..G18) + Legacy R&D Packs A & B
const rawCombined = [
  WORLD_VOXEL_FRONTIER_PS2,
  WORLD_BRAMBLE_WARP_HUB_PS1,
  WORLD_SKYBRIDGE_ACE_WING_PS2,
  WORLD_CALM_AAC_SANCTUARY_G20
]
  .concat(Array.isArray(GENRES_G02_G18_WORLDS) ? GENRES_G02_G18_WORLDS : [])
  .concat(Array.isArray(WORLDS_PACK_A) ? WORLDS_PACK_A : [])
  .concat(Array.isArray(WORLDS_PACK_B) ? WORLDS_PACK_B : []);

const bySlug = new Map();
const aliasToSlug = new Map();
aliasToSlug.set('bramble_isles_harbor_3d', 'lantern_fox_reading_town');

for (const w of rawCombined) {
  if (!w || !w.slug) continue;
  bySlug.set(w.slug, w);
  if (Array.isArray(w.aliases)) {
    for (const a of w.aliases) {
      if (a) aliasToSlug.set(String(a).trim(), w.slug);
    }
  }
}

const WORLDS = [];
for (const slug of PREFERRED_ORDER) {
  if (bySlug.has(slug)) WORLDS.push(bySlug.get(slug));
}
for (const w of rawCombined) {
  if (w && w.slug && !WORLDS.includes(w)) WORLDS.push(w);
}

function resolveSlug(slug) {
  const s = String(slug || '').trim();
  if (!s) return bySlug.has(DEFAULT_SLUG) ? DEFAULT_SLUG : (WORLDS[0] ? WORLDS[0].slug : DEFAULT_SLUG);
  if (bySlug.has(s)) return s;
  if (aliasToSlug.has(s) && bySlug.has(aliasToSlug.get(s))) return aliasToSlug.get(s);
  return bySlug.has(DEFAULT_SLUG) ? DEFAULT_SLUG : (WORLDS[0] ? WORLDS[0].slug : DEFAULT_SLUG);
}

// ============================================================================
// Procedural WebAudio Wrapper (delegates to Showcase3DCore.createAudioEngine)
// ============================================================================
function createDeckAudio() {
  let coreAudio = null;
  if (Showcase3DCore && typeof Showcase3DCore.createAudioEngine === 'function') {
    try {
      coreAudio = Showcase3DCore.createAudioEngine();
    } catch (_e) {
      coreAudio = null;
    }
  }

  let ac = null;
  let enabled = false;
  let comfort = false;
  const PENTATONIC = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0];

  function ensureAc() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        ac = new AC();
      } catch (_e) {
        return null;
      }
    }
    if (ac.state === 'suspended') {
      try {
        if (ac.state === 'suspended') Promise.resolve(ac.resume()).catch(() => {});
      } catch (_e) {}
    }
    return ac;
  }

  function playTone(freq, endFreq, dur, type, peak, delay) {
    if (!enabled) return;
    const ctx = ensureAc();
    if (!ctx) return;
    const now = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
    }
    const vol = (peak || 0.11) * (comfort ? 0.5 : 1.0);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function fallbackPlay(name, arg) {
    if (!enabled) return;
    if (name === 'marimbaNote') {
      const idx = Math.abs(Number(arg) || 0) % PENTATONIC.length;
      const f = PENTATONIC[idx];
      playTone(f, f * 1.004, 0.22, 'triangle', 0.14, 0);
      playTone(f * 2, f * 2, 0.08, 'sine', 0.04, 0);
    } else if (name === 'coin') {
      playTone(659.25, 659.25, 0.08, 'sine', 0.11, 0);
      playTone(987.77, 1046.5, 0.16, 'triangle', 0.12, 0.06);
    } else if (name === 'boost') {
      playTone(220, 620, 0.2, 'triangle', 0.1, 0);
      playTone(330, 880, 0.18, 'sine', 0.08, 0.04);
    } else if (name === 'jump') {
      playTone(260, 560, 0.14, 'triangle', 0.11, 0);
    } else if (name === 'putt' || name === 'place') {
      playTone(195, 115, 0.09, 'triangle', 0.13, 0);
    } else if (name === 'chime') {
      playTone(587.33, 587.33, 0.16, 'sine', 0.1, 0);
      playTone(880.0, 880.0, 0.22, 'triangle', 0.09, 0.05);
    } else if (name === 'victory') {
      playTone(523.25, 523.25, 0.12, 'triangle', 0.12, 0);
      playTone(659.25, 659.25, 0.12, 'triangle', 0.12, 0.1);
      playTone(783.99, 783.99, 0.14, 'triangle', 0.12, 0.2);
      playTone(1046.5, 1046.5, 0.34, 'sine', 0.13, 0.3);
    } else if (name === 'bump') {
      playTone(150, 75, 0.12, 'square', 0.06, 0);
    } else {
      playTone(440, 523.25, 0.12, 'sine', 0.08, 0);
    }
  }

  return {
    play(name, arg) {
      if (!enabled) return;
      if (coreAudio && typeof coreAudio.play === 'function') {
        try {
          coreAudio.play(name, arg);
          return;
        } catch (_e) {}
      }
      fallbackPlay(name, arg);
    },
    sfx(name, arg) {
      this.play(name, arg);
    },
    toggle() {
      enabled = !enabled;
      if (coreAudio) {
        try {
          if (typeof coreAudio.setEnabled === 'function') coreAudio.setEnabled(enabled);
          else if (typeof coreAudio.setMuted === 'function') coreAudio.setMuted(!enabled);
          else if (typeof coreAudio.toggle === 'function') coreAudio.toggle();
        } catch (_e) {}
      }
      if (enabled) {
        ensureAc();
        this.play('chime');
      }
      return enabled;
    },
    isEnabled() {
      return enabled;
    },
    setComfort(isCalm) {
      comfort = Boolean(isCalm);
      if (coreAudio && typeof coreAudio.setComfort === 'function') {
        try {
          coreAudio.setComfort(comfort);
        } catch (_e) {}
      }
    },
    unlock() {
      ensureAc();
    }
  };
}

// ============================================================================
// #r= Base64URL Remix Hash Codec (Zero eval, bounded sanitization)
// ============================================================================
function encodeBase64Url(str) {
  try {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  } catch (_e) {
    return '';
  }
}

function decodeBase64Url(b64) {
  try {
    let padded = String(b64).replace(/-/g, '+').replace(/_/g, '/');
    while (padded.length % 4) padded += '=';
    const bin = atob(padded);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  } catch (_e) {
    return '';
  }
}

function parseRemixHash(hashStr) {
  const clean = { theme: 0, speed: 1.0, title: '', pieces: null, stage: 1 };
  if (!hashStr) return clean;
  const m = String(hashStr).match(/#r=([A-Za-z0-9_-]+)/);
  if (!m) return clean;
  try {
    const obj = JSON.parse(decodeBase64Url(m[1]));
    if (obj && typeof obj === 'object') {
      if (typeof obj.theme === 'number' && isFinite(obj.theme)) {
        clean.theme = Math.max(0, Math.min(3, Math.floor(obj.theme)));
      }
      if (typeof obj.speed === 'number' && isFinite(obj.speed)) {
        clean.speed = Math.max(0.75, Math.min(1.4, Math.round(obj.speed * 100) / 100));
      }
      if (typeof obj.stage === 'number' && isFinite(obj.stage)) {
        clean.stage = Math.max(1, Math.min(12, Math.floor(obj.stage)));
      }
      if (typeof obj.title === 'string') {
        clean.title = obj.title.replace(/[^\w\s\-!?.,]/g, '').slice(0, 38).trim();
      }
      if (Array.isArray(obj.pieces)) {
        clean.pieces = obj.pieces.slice(0, 16);
      }
    }
  } catch (_e) {}
  return clean;
}

// ============================================================================
// Non-Blocking R2 Pack.json Loader (COEP-safe CORS)
// ============================================================================
const packCache = Object.create(null);

function fetchWorldPack(slug, onLoaded) {
  if (packCache[slug]) {
    if (onLoaded) onLoaded(packCache[slug]);
    return;
  }
  const url = PACKS_ORIGIN + '/games/' + encodeURIComponent(slug) + '/pack.json';
  fetch(url, { mode: 'cors' })
    .then((resp) => {
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      return resp.json();
    })
    .then((data) => {
      packCache[slug] = { ok: true, data };
      if (onLoaded) onLoaded(packCache[slug]);
    })
    .catch(() => {
      packCache[slug] = { ok: false, data: null };
      if (onLoaded) onLoaded(packCache[slug]);
    });
}

// ============================================================================
// Gamepad Poller (WishsmithInputBus 4-seat primary, Showcase3DCore fallback)
// ============================================================================
const GP_EDGE_BUTTONS = [
  'south', 'east', 'west', 'north', 'lb', 'rb', 'ltPressed', 'rtPressed',
  'l3', 'r3', 'select', 'start', 'dpadUp', 'dpadDown', 'dpadLeft', 'dpadRight'
];

function emptyGamepadState() {
  return {
    connected: false, id: '', lx: 0, ly: 0, rx: 0, ry: 0, lt: 0, rt: 0,
    ltPressed: false, rtPressed: false,
    a: false, b: false, x: false, y: false,
    south: false, east: false, west: false, north: false,
    lb: false, rb: false, l3: false, r3: false, select: false, start: false,
    dpadUp: false, dpadDown: false, dpadLeft: false, dpadRight: false,
    seats: []
  };
}

let preferredPrimarySeatIdx = -1;

function hasPadActivity(s) {
  if (!s || !s.connected) return false;
  return Boolean(
    Math.abs(s.lx || 0) > 0.05 || Math.abs(s.ly || 0) > 0.05 ||
    Math.abs(s.rx || 0) > 0.05 || Math.abs(s.ry || 0) > 0.05 ||
    (s.lt || 0) > 0.1 || (s.rt || 0) > 0.1 ||
    s.a || s.b || s.x || s.y || s.lb || s.rb || s.l3 || s.r3 ||
    s.select || s.start || s.dpadUp || s.dpadDown || s.dpadLeft || s.dpadRight
  );
}

function selectPrimarySeat(seats) {
  if (!Array.isArray(seats) || seats.length === 0) return null;
  const cur = preferredPrimarySeatIdx >= 0 ? seats[preferredPrimarySeatIdx] : null;
  if (!cur || !cur.connected || !hasPadActivity(cur)) {
    const activeIdx = seats.findIndex((x) => hasPadActivity(x));
    if (activeIdx >= 0) preferredPrimarySeatIdx = activeIdx;
  }
  if (preferredPrimarySeatIdx >= 0 && seats[preferredPrimarySeatIdx] && seats[preferredPrimarySeatIdx].connected) {
    return seats[preferredPrimarySeatIdx];
  }
  const stdSeat = seats.find((x) => x && x.connected && x.mapping === 'standard');
  if (stdSeat) return stdSeat;
  return seats.find((x) => x && x.connected) || seats[0];
}

function readGamepadState() {
  if (typeof window !== 'undefined' && window.WishsmithInputBus && typeof window.WishsmithInputBus.getSeats === 'function') {
    try {
      const seats = window.WishsmithInputBus.getSeats() || [];
      const s = selectPrimarySeat(seats);
      if (s) {
        return {
          connected: Boolean(s.connected),
          id: s.id || 'Gamepad',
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
          dpadRight: Boolean(s.dpadRight),
          seats
        };
      }
    } catch (_e) {}
  }
  if (Showcase3DCore && typeof Showcase3DCore.pollGamepad === 'function') {
    try {
      const gp = Showcase3DCore.pollGamepad();
      if (gp && typeof gp === 'object') {
        const merged = Object.assign(emptyGamepadState(), gp);
        merged.id = gp.id || gp.name || 'Gamepad';
        merged.seats = [merged];
        return merged;
      }
    } catch (_e) {}
  }
  return emptyGamepadState();
}

// ============================================================================
// Safe Offscreen WebGL2 Probe (NEVER taints the stage canvas!)
// ============================================================================
function probeWebGL2(_ignoredCanvas) {
  try {
    const probeCanvas = document.createElement('canvas');
    probeCanvas.width = 16;
    probeCanvas.height = 16;
    const gl = probeCanvas.getContext('webgl2', { antialias: false, alpha: false });
    if (!gl) return { ok: false, renderer: 'Unavailable', version: '' };
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    const version = gl.getParameter(gl.VERSION) || 'WebGL2';
    const lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    return { ok: true, renderer: String(renderer || 'WebGL2'), version: String(version) };
  } catch (_e) {
    return { ok: false, renderer: 'Unavailable', version: '' };
  }
}

// ============================================================================
// Unified Playable Deck Controller
// ============================================================================
const audio = createDeckAudio();
const keyState = Object.create(null);

let stageContainer = null;
let activeCanvas = null;
let activeWorldDef = null;
let activeInstance = null;
let rafId = null;
let lastFrameTs = 0;
let fpsAcc = 0;
let fpsFrames = 0;
let currentFps = 60;
let framesRendered = 0;
let webgl2Live = false;
let suspendedExternal = false;

let coop2P = false;
let comfortMode = false;
let stickX = 0;
let stickY = 0;
let pointerDown = false;
let pointerNdcX = 0;
let pointerNdcY = 0;
let pointerNormX = 0.5;
let pointerNormY = 0.5;
let prevGpBtns = Object.create(null);
let lastGpConnected = null;
let remixState = { theme: 0, speed: 1.0, title: '', pieces: null, stage: 1 };

let hudTelemetry = {
  stage: 1,
  maxStage: 3,
  stars: 0,
  scoreNum: 0,
  targetScreenPos: { x: 0.5, y: 0.5 }
};

let callbacks = {
  onHudUpdate: null,
  onWorldChanged: null,
  onStageComplete: null,
  onGamepadStatus: null,
  onActionRequest: null,
  onAudioChanged: null
};

let canvasListeners = [];
let globalListenersAttached = false;

function detachCanvasListeners() {
  for (const item of canvasListeners) {
    item.el.removeEventListener(item.type, item.fn);
  }
  canvasListeners = [];
}

function addCanvasListener(el, type, fn) {
  el.addEventListener(type, fn);
  canvasListeners.push({ el, type, fn });
}

function disposeActiveWorld() {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  detachCanvasListeners();
  if (activeInstance) {
    try {
      if (typeof activeInstance.dispose === 'function') activeInstance.dispose();
      else if (typeof activeInstance.destroy === 'function') activeInstance.destroy();
    } catch (_e) {}
    activeInstance = null;
  }
}

function replaceWithVirginCanvas(labelText) {
  if (!stageContainer) {
    stageContainer = document.getElementById('play-stage-container');
    if (!stageContainer) {
      const existing = document.getElementById('play-webgl2-canvas');
      stageContainer = existing ? existing.parentElement : null;
    }
  }
  if (!stageContainer) return null;

  const oldCanvas = stageContainer.querySelector('#play-webgl2-canvas');
  if (oldCanvas && oldCanvas.parentNode === stageContainer) {
    stageContainer.removeChild(oldCanvas);
  }

  const fresh = document.createElement('canvas');
  fresh.id = 'play-webgl2-canvas';
  fresh.className = 'console-viewport';
  fresh.width = STAGE_W;
  fresh.height = STAGE_H;
  fresh.setAttribute('aria-label', labelText || 'Three.js WebGL2 3D Viewport');

  // Insert as the first child of #play-stage-container so overlays remain on top
  stageContainer.insertBefore(fresh, stageContainer.firstChild);
  activeCanvas = fresh;
  return fresh;
}

function getPointerCoords(ev) {
  if (!activeCanvas) return { normX: 0.5, normY: 0.5, ndcX: 0, ndcY: 0 };
  const rect = activeCanvas.getBoundingClientRect();
  const normX = rect.width > 0 ? Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width)) : 0.5;
  const normY = rect.height > 0 ? Math.max(0, Math.min(1, (ev.clientY - rect.top) / rect.height)) : 0.5;
  return {
    normX,
    normY,
    ndcX: normX * 2 - 1,
    ndcY: -(normY * 2 - 1)
  };
}

function bindCanvasPointerEvents(canvas) {
  let lastDownTs = 0;
  function handleDown(ev) {
    const now = performance.now();
    if (now - lastDownTs < 45) return;
    lastDownTs = now;
    if (ev.cancelable) ev.preventDefault();
    pointerDown = true;
    const c = getPointerCoords(ev);
    pointerNormX = c.normX;
    pointerNormY = c.normY;
    pointerNdcX = c.ndcX;
    pointerNdcY = c.ndcY;
    const isRight = ev.button === 2;
    dispatchPointerDown(c.ndcX, c.ndcY, c.normX, c.normY, isRight);
  }
  addCanvasListener(canvas, 'pointerdown', handleDown);
  addCanvasListener(canvas, 'mousedown', handleDown);

  addCanvasListener(canvas, 'pointermove', (ev) => {
    const c = getPointerCoords(ev);
    pointerNormX = c.normX;
    pointerNormY = c.normY;
    pointerNdcX = c.ndcX;
    pointerNdcY = c.ndcY;
    if (activeInstance) {
      if (typeof activeInstance.onPointerMove === 'function') {
        activeInstance.onPointerMove(c.ndcX, c.ndcY, pointerDown, c.normX, c.normY);
      } else if (typeof activeInstance.onPointer === 'function') {
        activeInstance.onPointer(c.normX, c.normY, pointerDown, false, false);
      }
    }
  });

  addCanvasListener(canvas, 'pointerup', () => {
    pointerDown = false;
    if (activeInstance && typeof activeInstance.onPointerUp === 'function') {
      activeInstance.onPointerUp(pointerNdcX, pointerNdcY);
    }
  });

  addCanvasListener(canvas, 'pointerleave', () => {
    pointerDown = false;
  });

  addCanvasListener(canvas, 'contextmenu', (ev) => {
    ev.preventDefault();
  });
}

function dispatchPointerDown(ndcX, ndcY, normX, normY, isRight) {
  if (!activeInstance) return;
  if (typeof activeInstance.onPointerDown === 'function') {
    activeInstance.onPointerDown(ndcX, ndcY, normX, normY, Boolean(isRight));
  } else if (typeof activeInstance.onPointer === 'function') {
    activeInstance.onPointer(normX, normY, true, Boolean(isRight), true);
  }
}

function dispatchKeyAction(code) {
  if (code === 'KeyM') {
    const on = toggleAudio();
    if (typeof callbacks.onAudioChanged === 'function') callbacks.onAudioChanged(on);
    return;
  }
  if (!activeInstance) return;
  if (typeof activeInstance.onKeyDown === 'function') {
    activeInstance.onKeyDown(code);
  } else if (typeof activeInstance.onAction === 'function') {
    activeInstance.onAction(code);
  }
}

function attachGlobalKeyboard() {
  if (globalListenersAttached) return;
  globalListenersAttached = true;

  window.addEventListener('keydown', (ev) => {
    const tag = ev.target && ev.target.tagName ? ev.target.tagName.toUpperCase() : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(ev.code)) {
      ev.preventDefault();
    }
    const wasDown = Boolean(keyState[ev.code]);
    keyState[ev.code] = true;
    if (!wasDown) {
      dispatchKeyAction(ev.code);
    }
  });

  window.addEventListener('keyup', (ev) => {
    keyState[ev.code] = false;
  });

  window.addEventListener('blur', () => {
    for (const k of Object.keys(keyState)) keyState[k] = false;
    pointerDown = false;
    stickX = 0;
    stickY = 0;
  });
}

function buildWorldContext(canvas, worldDef) {
  return {
    canvas,
    width: STAGE_W,
    height: STAGE_H,
    audio,
    Audio: audio,
    sound: audio,
    THREE,
    Showcase3DCore,
    core: Showcase3DCore,
    engine: Showcase3DCore,
    remix: remixState,
    slug: worldDef.slug,
    memoryCard: {
      getActiveSlot: () => activeMemorySlot,
      loadSlot: (s) => ConsoleMemoryCard.loadSlot(s || activeMemorySlot),
      loadCampaignState: async (gameSlug) => {
        const slot = await ConsoleMemoryCard.loadSlot(activeMemorySlot);
        return (slot && slot.campaigns && slot.campaigns[gameSlug || worldDef.slug]) || null;
      },
      saveCampaignState: (a, b, c) => {
        if (c !== undefined) return ConsoleMemoryCard.saveCampaignState(a, b, c);
        if (typeof a === 'string' && b && typeof b === 'object') {
          return ConsoleMemoryCard.saveCampaignState(activeMemorySlot, a, b);
        }
        return ConsoleMemoryCard.saveCampaignState(activeMemorySlot, worldDef.slug, a || {});
      },
      exportWshMemoryCard: (s) => ConsoleMemoryCard.exportWshMemoryCard(s || activeMemorySlot),
      importWshMemoryCard: (txt) => ConsoleMemoryCard.importWshMemoryCard(txt)
    },
    ps2Pipeline: Ps2RetroPipeline,
    mountCalmAacDock,
    getCoop: () => coop2P,
    isCoop: () => coop2P,
    getComfort: () => comfortMode,
    isComfort: () => comfortMode,
    setHud(scoreTextOrObj, subText, extra) {
      let scoreStr = '';
      let subStr = '';
      let meta = extra;
      if (scoreTextOrObj && typeof scoreTextOrObj === 'object') {
        scoreStr = String(scoreTextOrObj.score != null ? scoreTextOrObj.score : '');
        subStr = String(scoreTextOrObj.sub != null ? scoreTextOrObj.sub : '');
        meta = scoreTextOrObj;
      } else {
        scoreStr = String(scoreTextOrObj != null ? scoreTextOrObj : '');
        subStr = String(subText != null ? subText : '');
      }
      if (meta && typeof meta === 'object') {
        if (typeof meta.stage === 'number') hudTelemetry.stage = meta.stage;
        if (typeof meta.maxStage === 'number') hudTelemetry.maxStage = meta.maxStage;
        if (typeof meta.stars === 'number') hudTelemetry.stars = meta.stars;
        if (typeof meta.scoreNum === 'number') hudTelemetry.scoreNum = meta.scoreNum;
        if (typeof meta.activeSlot === 'number') hudTelemetry.activeSlot = meta.activeSlot;
        if (meta.targetScreenPos) hudTelemetry.targetScreenPos = meta.targetScreenPos;
      }
      if (typeof callbacks.onHudUpdate === 'function') {
        callbacks.onHudUpdate(scoreStr, subStr, hudTelemetry);
      }
    },
    onHud(scoreTextOrObj, subText, extra) {
      this.setHud(scoreTextOrObj, subText, extra);
    },
    onStageComplete(info) {
      const payload = info || {};
      if (typeof payload.stage === 'number') hudTelemetry.stage = payload.stage;
      if (typeof payload.maxStage === 'number') hudTelemetry.maxStage = payload.maxStage;
      if (typeof payload.stars === 'number') hudTelemetry.stars = payload.stars;
      if (typeof payload.scoreNum === 'number') hudTelemetry.scoreNum = payload.scoreNum;
      if (typeof callbacks.onStageComplete === 'function') {
        callbacks.onStageComplete(payload);
      }
    },
    triggerVictory(info) {
      this.onStageComplete(info);
    },
    onActionRequest(actionId, payload) {
      if (typeof callbacks.onActionRequest === 'function') {
        callbacks.onActionRequest(actionId, payload);
      }
    },
    bootGodot4() {
      if (typeof callbacks.onActionRequest === 'function') {
        callbacks.onActionRequest('boot-godot4', { slug: worldDef.slug });
      }
    }
  };
}

function buildFrameInput(gp) {
  const discreteDpad = Boolean(activeWorldDef && activeWorldDef.usesDiscreteDpad);
  const kx = (keyState.ArrowRight || keyState.KeyD ? 1 : 0) - (keyState.ArrowLeft || keyState.KeyA ? 1 : 0);
  const ky = (keyState.ArrowUp || keyState.KeyW ? 1 : 0) - (keyState.ArrowDown || keyState.KeyS ? 1 : 0);
  const dpx = !discreteDpad && gp.connected ? ((gp.dpadRight ? 1 : 0) - (gp.dpadLeft ? 1 : 0)) : 0;
  const dpy = !discreteDpad && gp.connected ? ((gp.dpadUp ? 1 : 0) - (gp.dpadDown ? 1 : 0)) : 0;
  let ax = kx;
  let ay = ky;
  if (Math.abs(stickX) > 0.05 || Math.abs(stickY) > 0.05) {
    ax = stickX;
    ay = stickY;
  } else if (gp.connected && (Math.abs(gp.lx) > 0.14 || Math.abs(gp.ly) > 0.14)) {
    ax = gp.lx;
    ay = -gp.ly;
  } else if (dpx !== 0 || dpy !== 0) {
    ax = dpx;
    ay = dpy;
  }
  const gpLeft = Boolean(gp.connected && (gp.lx < -0.2 || (!discreteDpad && gp.dpadLeft)));
  const gpRight = Boolean(gp.connected && (gp.lx > 0.2 || (!discreteDpad && gp.dpadRight)));
  const gpUp = Boolean(gp.connected && (gp.ly < -0.2 || (!discreteDpad && gp.dpadUp)));
  const gpDown = Boolean(gp.connected && (gp.ly > 0.2 || (!discreteDpad && gp.dpadDown)));
  const p1Left = Boolean(keyState.KeyA || (!coop2P && keyState.ArrowLeft) || stickX < -0.2 || gpLeft);
  const p1Right = Boolean(keyState.KeyD || (!coop2P && keyState.ArrowRight) || stickX > 0.2 || gpRight);
  const p1Up = Boolean(keyState.KeyW || (!coop2P && keyState.ArrowUp) || stickY > 0.2 || gpUp);
  const p1Down = Boolean(keyState.KeyS || (!coop2P && keyState.ArrowDown) || stickY < -0.2 || gpDown);
  const s2 = gp.seats && gp.seats[1] && gp.seats[1].connected ? gp.seats[1] : null;
  const keysView = Object.assign(Object.create(null), keyState);
  keysView.has = (k) => Boolean(keyState[k]);
  const base = {
    keys: keysView,
    stick: { x: stickX, y: stickY },
    gamepad: gp,
    left: p1Left,
    right: p1Right,
    up: p1Up,
    down: p1Down,
    jump: Boolean(keyState.Space || gp.a),
    action: Boolean(keyState.Space || gp.a),
    attack: Boolean(gp.rtPressed || gp.x),
    secondary: Boolean(keyState.KeyQ || gp.b || gp.ltPressed),
    interact: Boolean(keyState.KeyE || gp.x),
    craft: Boolean(keyState.KeyC || gp.y),
    sprint: Boolean(keyState.ShiftLeft || keyState.ShiftRight || gp.l3),
    undo: Boolean(keyState.KeyZ),
    hint: Boolean(keyState.KeyH),
    enter: Boolean(keyState.Enter || gp.start),
    orbitLeft: Boolean(keyState.KeyQ || (gp.connected && gp.rx < -0.25)),
    orbitRight: Boolean(keyState.KeyE || (gp.connected && gp.rx > 0.25)),
    p2Left: Boolean(keyState.ArrowLeft || (s2 && (s2.lx < -0.2 || s2.dpadLeft))),
    p2Right: Boolean(keyState.ArrowRight || (s2 && (s2.lx > 0.2 || s2.dpadRight))),
    p2Up: Boolean(keyState.ArrowUp || (s2 && (s2.ly < -0.2 || s2.dpadUp))),
    p2Down: Boolean(keyState.ArrowDown || (s2 && (s2.ly > 0.2 || s2.dpadDown))),
    p2Action: Boolean(s2 && (s2.a || s2.x || s2.rtPressed)),
    ax: Math.max(-1, Math.min(1, ax)),
    ay: Math.max(-1, Math.min(1, ay)),
    coop: coop2P,
    comfort: comfortMode,
    pointer: {
      ndcX: pointerNdcX,
      ndcY: pointerNdcY,
      normX: pointerNormX,
      normY: pointerNormY,
      down: pointerDown
    }
  };
  // Also copy top-level key booleans for compatibility with worlds inspecting input.KeyW directly
  for (const k of Object.keys(keyState)) {
    base[k] = keyState[k];
  }
  return base;
}

function handleOverlayGamepadButton(btnName) {
  if (typeof document === 'undefined') return false;
  const ov = document.getElementById('play-victory-overlay');
  if (ov && !ov.hidden) {
    if (btnName === 'south' || btnName === 'start') {
      const nextBtn = document.getElementById('btn-victory-next');
      if (nextBtn) nextBtn.click();
      return true;
    }
    if (btnName === 'east') {
      const repBtn = document.getElementById('btn-victory-replay');
      if (repBtn) repBtn.click();
      return true;
    }
    return true;
  }
  const campfire = document.querySelector('.ws-campfire-overlay');
  if (campfire && (btnName === 'south' || btnName === 'start')) {
    const primary = campfire.querySelector('button.btn-primary, button');
    if (primary) primary.click();
    return true;
  }
  return false;
}

function dispatchGamepadButtonEdge(btnName, gp) {
  audio.unlock();
  if (handleOverlayGamepadButton(btnName)) return;
  if (!activeInstance) return;
  if (typeof activeInstance.onGamepadButton === 'function') {
    activeInstance.onGamepadButton(btnName, gp);
    return;
  }
  if (btnName === 'south') dispatchKeyAction('Space');
  else if (btnName === 'east') dispatchKeyAction('KeyQ');
  else if (btnName === 'west') dispatchKeyAction('KeyE');
  else if (btnName === 'north') dispatchKeyAction('KeyC');
  else if (btnName === 'start') dispatchKeyAction('Enter');
}

function startFrameLoop() {
  lastFrameTs = performance.now();
  fpsAcc = 0;
  fpsFrames = 0;

  function step(now) {
    if (suspendedExternal || !activeInstance) return;
    const rawDt = (now - lastFrameTs) / 1000;
    lastFrameTs = now;
    const dt = Math.max(0.001, Math.min(0.05, rawDt));

    fpsAcc += rawDt;
    fpsFrames++;
    if (fpsAcc >= 0.45) {
      currentFps = Math.round(fpsFrames / fpsAcc);
      fpsAcc = 0;
      fpsFrames = 0;
    }

    const gp = readGamepadState();
    if (gp.connected !== lastGpConnected) {
      lastGpConnected = gp.connected;
      if (typeof callbacks.onGamepadStatus === 'function') {
        callbacks.onGamepadStatus(gp.connected, gp.id);
      }
    }
    if (gp.connected) {
      for (let bi = 0; bi < GP_EDGE_BUTTONS.length; bi++) {
        const bName = GP_EDGE_BUTTONS[bi];
        const cur = Boolean(gp[bName]);
        if (cur && !prevGpBtns[bName]) dispatchGamepadButtonEdge(bName, gp);
        prevGpBtns[bName] = cur;
      }
    } else {
      for (let bi = 0; bi < GP_EDGE_BUTTONS.length; bi++) prevGpBtns[GP_EDGE_BUTTONS[bi]] = false;
    }

    const input = buildFrameInput(gp);
    try {
      if (typeof activeInstance.update === 'function') {
        activeInstance.update(dt, input, now * 0.001);
      } else if (typeof activeInstance.step === 'function') {
        activeInstance.step(dt, input);
      }
      if (typeof activeInstance.render === 'function') {
        activeInstance.render(now * 0.001);
      }
      framesRendered++;
    } catch (_e) {}

    rafId = requestAnimationFrame(step);
  }

  rafId = requestAnimationFrame(step);
}

function loadWorld(slug) {
  suspendedExternal = false;
  const resolved = resolveSlug(slug);
  const worldDef = bySlug.get(resolved) || WORLDS[0];
  if (!worldDef) return null;

  disposeActiveWorld();
  activeWorldDef = worldDef;
  framesRendered = 0;
  hudTelemetry = { stage: 1, maxStage: 3, stars: 0, scoreNum: 0, targetScreenPos: { x: 0.5, y: 0.5 } };

  // Virgin <canvas> Node Replacement guarantees a fresh WebGL2 context every world switch!
  const canvas = replaceWithVirginCanvas(worldDef.title + ' — Three.js WebGL2 3D Viewport');
  if (!canvas) return null;

  bindCanvasPointerEvents(canvas);
  const ctx = buildWorldContext(canvas, worldDef);

  try {
    activeInstance = worldDef.create(ctx);
    webgl2Live = true;
  } catch (err) {
    webgl2Live = false;
    activeInstance = null;
    if (typeof callbacks.onHudUpdate === 'function') {
      callbacks.onHudUpdate('3D Init Notice', String(err && err.message ? err.message : err), hudTelemetry);
    }
  }

  if (typeof callbacks.onWorldChanged === 'function') {
    callbacks.onWorldChanged(worldDef, null);
  }

  fetchWorldPack(worldDef.slug, (packRes) => {
    if (activeWorldDef && activeWorldDef.slug === worldDef.slug) {
      if (typeof callbacks.onWorldChanged === 'function') {
        callbacks.onWorldChanged(worldDef, packRes);
      }
    }
  });

  if (activeInstance) {
    startFrameLoop();
  }
  return worldDef;
}

function mount(opts) {
  const o = opts || {};
  callbacks.onHudUpdate = o.onHudUpdate || null;
  callbacks.onWorldChanged = o.onWorldChanged || null;
  callbacks.onStageComplete = o.onStageComplete || null;
  callbacks.onGamepadStatus = o.onGamepadStatus || null;
  callbacks.onActionRequest = o.onActionRequest || null;
  callbacks.onAudioChanged = o.onAudioChanged || null;

  stageContainer =
    o.stageContainer ||
    document.getElementById('play-stage-container') ||
    (o.webglCanvas ? o.webglCanvas.parentElement : null);

  remixState = parseRemixHash(window.location.hash || '');
  attachGlobalKeyboard();
  return loadWorld(o.initialSlug || DEFAULT_SLUG);
}

function resetWorld() {
  if (activeInstance && typeof activeInstance.reset === 'function') {
    activeInstance.reset();
    return;
  }
  if (activeWorldDef) loadWorld(activeWorldDef.slug);
}

function nextStage() {
  if (activeInstance && typeof activeInstance.nextStage === 'function') {
    activeInstance.nextStage();
  } else {
    resetWorld();
  }
}

function toggleAudio() {
  return audio.toggle();
}

function toggleCoop() {
  coop2P = !coop2P;
  if (activeInstance && typeof activeInstance.setCoop === 'function') {
    activeInstance.setCoop(coop2P);
  }
  audio.play('chime');
  return coop2P;
}

function toggleComfort() {
  comfortMode = !comfortMode;
  audio.setComfort(comfortMode);
  if (activeInstance && typeof activeInstance.setComfort === 'function') {
    activeInstance.setComfort(comfortMode);
  }
  return comfortMode;
}

function setMaterial(idx) {
  if (!activeInstance) return;
  if (typeof activeInstance.setMaterial === 'function') {
    activeInstance.setMaterial(idx);
  } else if (typeof activeInstance.onMaterial === 'function') {
    activeInstance.onMaterial(idx);
  } else if (typeof activeInstance.onAction === 'function') {
    activeInstance.onAction('Digit' + (Number(idx) + 1));
  }
}

function triggerAction(actionId) {
  if (actionId === 'boot-godot4') {
    if (typeof callbacks.onActionRequest === 'function') {
      callbacks.onActionRequest('boot-godot4', { slug: activeWorldDef ? activeWorldDef.slug : DEFAULT_SLUG });
    }
    return;
  }
  if (!activeInstance) return;
  if (typeof activeInstance.triggerAction === 'function') {
    activeInstance.triggerAction(actionId);
  } else if (typeof activeInstance.onAction === 'function') {
    activeInstance.onAction(actionId);
  } else if (typeof activeInstance.onKeyDown === 'function') {
    activeInstance.onKeyDown(actionId);
  }
}

function setPadKey(code, pressed) {
  const wasDown = Boolean(keyState[code]);
  keyState[code] = Boolean(pressed);
  if (pressed && !wasDown) {
    dispatchKeyAction(code);
  }
}

function setStick(dx, dy) {
  stickX = Math.max(-1, Math.min(1, Number(dx) || 0));
  stickY = Math.max(-1, Math.min(1, Number(dy) || 0));
}

function buildRemixUrl() {
  const slug = activeWorldDef ? activeWorldDef.slug : DEFAULT_SLUG;
  const info = getActiveRendererInfo();
  const payload = {
    v: 2,
    slug,
    theme: remixState.theme || 0,
    speed: remixState.speed || 1.0,
    stage: info.stage || 1
  };
  if (activeInstance && typeof activeInstance.getRemixPayload === 'function') {
    try {
      Object.assign(payload, activeInstance.getRemixPayload() || {});
    } catch (_e) {}
  }
  const encoded = encodeBase64Url(JSON.stringify(payload));
  const origin = window.location.origin || 'https://wishsmith.ai';
  const pathname = window.location.pathname || '/play/';
  return origin + pathname + '?game=' + encodeURIComponent(slug) + '#r=' + encoded;
}

function countMeshesFallback(instance) {
  if (!instance) return 0;
  if (typeof instance.getMeshCount === 'function') {
    try {
      return Number(instance.getMeshCount()) || 0;
    } catch (_e) {}
  }
  const sc = instance.scene;
  if (sc && typeof sc.traverse === 'function') {
    let n = 0;
    sc.traverse((obj) => {
      if (obj.isMesh || obj.isInstancedMesh || obj.isLine || obj.isPoints) n++;
    });
    return n;
  }
  return 0;
}

function getActiveRendererInfo() {
  let tel = null;
  if (activeInstance) {
    try {
      if (typeof activeInstance.getStats === 'function') tel = activeInstance.getStats();
      else if (typeof activeInstance.getTelemetry === 'function') tel = activeInstance.getTelemetry();
      else if (typeof activeInstance.getInfo === 'function') tel = activeInstance.getInfo();
      else if (typeof activeInstance.getState === 'function') tel = activeInstance.getState();
    } catch (_e) {
      tel = null;
    }
  }
  const meshCount = tel && typeof tel.meshCount === 'number' ? tel.meshCount : countMeshesFallback(activeInstance);
  const stage = tel && typeof tel.stage === 'number' ? tel.stage : hudTelemetry.stage;
  const maxStage = tel && typeof tel.maxStage === 'number' ? tel.maxStage : hudTelemetry.maxStage;
  const stars = tel && typeof tel.stars === 'number' ? tel.stars : hudTelemetry.stars;
  const scoreNum = tel && typeof tel.scoreNum === 'number' ? tel.scoreNum : hudTelemetry.scoreNum;
  const targetScreenPos = (tel && tel.targetScreenPos) || hudTelemetry.targetScreenPos || { x: 0.5, y: 0.5 };
  const isGl2 = tel && typeof tel.webgl2 === 'boolean' ? tel.webgl2 : webgl2Live;
  const renderCalls = tel && typeof tel.calls === 'number' ? tel.calls : (tel?.render?.calls ?? 0);
  const renderTris = tel && typeof tel.triangles === 'number' ? tel.triangles : (tel?.render?.triangles ?? 0);
  const memGeos = tel && typeof tel.geometries === 'number' ? tel.geometries : (tel?.memory?.geometries ?? 0);
  const memTex = tel && typeof tel.textures === 'number' ? tel.textures : (tel?.memory?.textures ?? 0);

  return {
    slug: activeWorldDef ? activeWorldDef.slug : DEFAULT_SLUG,
    title: activeWorldDef ? activeWorldDef.title : '',
    engine: 'three-webgl2',
    webgl2: isGl2,
    meshCount,
    fps: currentFps,
    framesRendered,
    stage,
    maxStage,
    stars,
    score: scoreNum,
    scoreNum,
    calls: renderCalls,
    triangles: renderTris,
    geometries: memGeos,
    textures: memTex,
    activeGlbCount: Number(tel?.activeGlbCount ?? 0),
    lexiconCount: Number(tel?.lexiconCount ?? activeWorldDef?.lexiconCount ?? 0),
    sensoryProfile: tel?.sensoryProfile ?? null,
    memory: { geometries: memGeos, textures: memTex },
    render: { calls: renderCalls, triangles: renderTris },
    targetScreenPos
  };
}

function triggerCanvasClick(normX, normY) {
  const nx = Math.max(0, Math.min(1, Number(normX)));
  const ny = Math.max(0, Math.min(1, Number(normY)));
  const ndcX = nx * 2 - 1;
  const ndcY = 1 - ny * 2;
  pointerNormX = nx;
  pointerNormY = ny;
  pointerNdcX = ndcX;
  pointerNdcY = ndcY;
  dispatchPointerDown(ndcX, ndcY, nx, ny, false);
  return { normX: nx, normY: ny, ndcX, ndcY };
}

function suspendForExternalEngine() {
  suspendedExternal = true;
  disposeActiveWorld();
  return replaceWithVirginCanvas('Godot 4.4.1 WASM 3D Viewport');
}

function resumeFromExternalEngine(slug) {
  suspendedExternal = false;
  return loadWorld(slug || (activeWorldDef ? activeWorldDef.slug : DEFAULT_SLUG));
}

export const WishsmithPlayableDeck = {
  WORLDS,
  resolveSlug,
  mount,
  loadWorld,
  resetWorld,
  nextStage,
  toggleAudio,
  toggleCoop,
  toggleComfort,
  setMaterial,
  triggerAction,
  setPadKey,
  setStick,
  buildRemixUrl,
  probeWebGL2,
  getActiveRendererInfo,
  triggerCanvasClick,
  suspendForExternalEngine,
  resumeFromExternalEngine,
  memoryCard: ConsoleMemoryCard,
  ps2Pipeline: Ps2RetroPipeline,
  mountCalmAacDock,
  getActiveMemorySlot: () => activeMemorySlot,
  setActiveMemorySlot: (slotId) => {
    if (ConsoleMemoryCard.MEMORY_CARD_SLOTS.includes(slotId)) activeMemorySlot = slotId;
    return activeMemorySlot;
  }
};

if (typeof window !== 'undefined') {
  window.WishsmithPlayableDeck = WishsmithPlayableDeck;
  window.dispatchEvent(new CustomEvent('wishsmith:deck-ready'));
}
