// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// MIT License - Wishsmith
// gamepad_lobby.mjs - drop-in 1-4 player couch co-op join/ready lobby + input mapper.
// Zero imports. Safe to import in node (no window/document/navigator needed).
//
// Exports:
//   KEY_SCHEMES, PLAYER_COLORS, GLYPH_SETS
//   applyDeadZone(x, y, dz)          pure radial dead-zone
//   detectGlyphSet(gamepadId)        'xbox' | 'playstation' | 'switch'
//   glyphFor(set, name)              pure glyph description (label + colors)
//   createInputMapper(opts)          pure polled input (keyboard sets + standard gamepads)
//   createLobbyState(opts)           pure join/ready/countdown state machine
//   createGamepadLobby(opts)         mapper + state + DOM overlay (DOM only on mount)
//
// Axis convention: x = +1 is right, y = +1 is DOWN (same as the Gamepad API and the screen).

const NEUTRAL = Object.freeze({ x: 0, y: 0, action: false, action2: false, pause: false });

function deepFreeze(o) {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const k of Object.keys(o)) deepFreeze(o[k]);
  }
  return o;
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function hasDom() {
  return typeof window !== 'undefined' && typeof document !== 'undefined';
}

function requireDom(fnName) {
  if (!hasDom()) {
    throw new Error('gamepad_lobby: ' + fnName + '() needs a DOM (window + document), but this environment has none.');
  }
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/**
 * Conflict-free keyboard schemes. Codes are KeyboardEvent.code values (layout independent).
 * P4 supports BOTH the numpad block (8/4/5/6 + Numpad0) AND TFGH + R as one scheme.
 */
export const KEY_SCHEMES = deepFreeze([
  {
    id: 'P1', name: 'WASD + Space',
    up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'],
    action: ['Space'], action2: ['KeyE'], pause: ['Escape'],
    hint: { move: 'WASD', action: 'Space', action2: 'E', pause: 'Esc' },
  },
  {
    id: 'P2', name: 'Arrows + Enter',
    up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'],
    action: ['Enter'], action2: ['ShiftRight'], pause: ['Backspace'],
    hint: { move: 'Arrows', action: 'Enter', action2: 'R-Shift', pause: 'Bksp' },
  },
  {
    id: 'P3', name: 'IJKL + U',
    up: ['KeyI'], down: ['KeyK'], left: ['KeyJ'], right: ['KeyL'],
    action: ['KeyU'], action2: ['KeyO'], pause: ['KeyP'],
    hint: { move: 'IJKL', action: 'U', action2: 'O', pause: 'P' },
  },
  {
    id: 'P4', name: 'Numpad 8456 + Num0  (or TFGH + R)',
    up: ['Numpad8', 'KeyT'], down: ['Numpad5', 'Numpad2', 'KeyG'],
    left: ['Numpad4', 'KeyF'], right: ['Numpad6', 'KeyH'],
    action: ['Numpad0', 'KeyR'], action2: ['NumpadAdd', 'KeyY'], pause: ['NumpadDecimal', 'KeyB'],
    hint: { move: 'Num 8456 / TFGH', action: 'Num0 / R', action2: 'Num+ / Y', pause: 'Num. / B' },
  },
]);

export const PLAYER_COLORS = Object.freeze(['#ff4d6d', '#4dabf7', '#51cf66', '#fcc419']);

/**
 * Glyph descriptions. south/east/west/north are the standard-mapping face buttons
 * (index 0/1/2/3). Colors are CSS strings: bg = circle fill, fg = symbol color.
 * Note the Switch layout: its bottom button is labelled B and its right button A.
 */
export const GLYPH_SETS = deepFreeze({
  xbox: {
    name: 'Xbox',
    south: { label: 'A', bg: '#3fae49', fg: '#ffffff' },
    east: { label: 'B', bg: '#e8423c', fg: '#ffffff' },
    west: { label: 'X', bg: '#2f7fd8', fg: '#ffffff' },
    north: { label: 'Y', bg: '#f0b429', fg: '#1a1a1a' },
    start: { label: 'Menu', bg: '#3a3f4b', fg: '#ffffff', pill: true },
  },
  playstation: {
    name: 'PlayStation',
    south: { label: '✕', bg: '#252a44', fg: '#7aa8ff' },
    east: { label: '○', bg: '#252a44', fg: '#ff6b81' },
    west: { label: '□', bg: '#252a44', fg: '#ff9de2' },
    north: { label: '△', bg: '#252a44', fg: '#5fe0b0' },
    start: { label: 'Options', bg: '#3a3f4b', fg: '#ffffff', pill: true },
  },
  switch: {
    name: 'Switch',
    south: { label: 'B', bg: '#3b3b44', fg: '#ffffff' },
    east: { label: 'A', bg: '#3b3b44', fg: '#ffffff' },
    west: { label: 'Y', bg: '#3b3b44', fg: '#ffffff' },
    north: { label: 'X', bg: '#3b3b44', fg: '#ffffff' },
    start: { label: '+', bg: '#3a3f4b', fg: '#ffffff', pill: true },
  },
});

const SEMANTIC_TO_FACE = { action: 'south', action2: 'east', pause: 'start', ready: 'south', leave: 'east' };

/** Detect the glyph family from a Gamepad.id string. Unknown pads fall back to 'xbox'. */
export function detectGlyphSet(gamepadId) {
  const id = String(gamepadId || '').toLowerCase();
  if (/xbox|xinput|microsoft|045e/.test(id)) return 'xbox';
  if (/dualsense|dualshock|playstation|sony|054c|ps[345]/.test(id)) return 'playstation';
  if (/nintendo|switch|joy-?con|pro controller|057e/.test(id)) return 'switch';
  if (/wireless controller/.test(id)) return 'playstation';
  return 'xbox';
}

/**
 * Pure glyph lookup. name: 'south'|'east'|'west'|'north'|'start' or the semantic
 * names 'action'|'action2'|'pause'|'ready'|'leave'.
 */
export function glyphFor(set, name) {
  const s = GLYPH_SETS[set] || GLYPH_SETS.xbox;
  const face = SEMANTIC_TO_FACE[name] || name;
  return s[face] || s.south;
}

/** Radial dead-zone with rescale so output ramps smoothly from 0 at the edge of the zone. */
export function applyDeadZone(x, y, dz) {
  const d = clamp(typeof dz === 'number' ? dz : 0.2, 0, 0.95);
  const ax = Number(x) || 0;
  const ay = Number(y) || 0;
  const mag = Math.hypot(ax, ay);
  if (mag <= d) return { x: 0, y: 0 };
  const scaled = Math.min(1, (mag - d) / (1 - d));
  return { x: (ax / mag) * scaled, y: (ay / mag) * scaled };
}

// ---------------------------------------------------------------------------
// Pure input mapper
// ---------------------------------------------------------------------------

function padButton(pad, i) {
  const b = pad && pad.buttons ? pad.buttons[i] : null;
  if (b === null || b === undefined) return false;
  if (typeof b === 'number') return b > 0.5;
  return !!b.pressed || (Number(b.value) || 0) > 0.5;
}

function readPad(pad, dz) {
  const axes = pad.axes || [];
  const stick = applyDeadZone(axes[0], axes[1], dz);
  let x = stick.x;
  let y = stick.y;
  const dx = (padButton(pad, 15) ? 1 : 0) - (padButton(pad, 14) ? 1 : 0);
  const dy = (padButton(pad, 13) ? 1 : 0) - (padButton(pad, 12) ? 1 : 0);
  if (dx !== 0 || dy !== 0) {
    const l = Math.hypot(dx, dy);
    x = dx / l;
    y = dy / l;
  }
  return {
    x, y,
    action: padButton(pad, 0),
    action2: padButton(pad, 1) || padButton(pad, 2),
    pause: padButton(pad, 9),
  };
}

function defaultGetGamepads() {
  if (typeof navigator !== 'undefined' && navigator && typeof navigator.getGamepads === 'function') {
    try { return navigator.getGamepads() || []; } catch (e) { return []; }
  }
  return [];
}

/** Strip vendor/product noise from a Gamepad.id for display. */
function cleanPadName(id) {
  let s = String(id || 'Controller');
  s = s.replace(/\(.*?\)/g, ' ').replace(/vendor:\s*\w+/ig, ' ').replace(/product:\s*\w+/ig, ' ');
  s = s.replace(/\s+/g, ' ').trim();
  if (!s) s = 'Controller';
  return s.length > 30 ? s.slice(0, 29) + '~' : s;
}

/**
 * Pure polled input (no DOM). opts:
 *   deadZone (0.2), keyboard (true), schemes (KEY_SCHEMES), requireStandard (false),
 *   getGamepads: () => array-like of Gamepad-shaped objects (default: navigator.getGamepads)
 * Feed keys with keyDown(code)/keyUp(code) (or attach(target) in a browser).
 */
export function createInputMapper(opts = {}) {
  const deadZone = clamp(typeof opts.deadZone === 'number' ? opts.deadZone : 0.2, 0, 0.95);
  const schemes = opts.schemes || KEY_SCHEMES;
  const keyboardOn = opts.keyboard !== false;
  const requireStandard = !!opts.requireStandard;
  const getPads = typeof opts.getGamepads === 'function' ? opts.getGamepads : defaultGetGamepads;

  const down = new Set();
  const latched = new Set();
  const prev = new Map();
  let snapshot = { devices: [], states: {}, pressed: {} };

  const boundKeys = new Set();
  for (const s of schemes) {
    for (const k of ['up', 'down', 'left', 'right', 'action', 'action2', 'pause']) {
      for (const c of s[k] || []) boundKeys.add(c);
    }
  }

  function anyDown(list) {
    for (const c of list || []) if (down.has(c)) return true;
    return false;
  }

  function anyLatched(list) {
    for (const c of list || []) if (latched.has(c)) return true;
    return false;
  }

  function readKeyboard(s) {
    let x = (anyDown(s.right) ? 1 : 0) - (anyDown(s.left) ? 1 : 0);
    let y = (anyDown(s.down) ? 1 : 0) - (anyDown(s.up) ? 1 : 0);
    if (x !== 0 && y !== 0) {
      x *= Math.SQRT1_2;
      y *= Math.SQRT1_2;
    }
    return { x, y, action: anyDown(s.action), action2: anyDown(s.action2), pause: anyDown(s.pause) };
  }

  function listPads() {
    const out = [];
    let raw;
    try { raw = getPads(); } catch (e) { raw = []; }
    if (!raw) return out;
    const n = raw.length || 0;
    for (let i = 0; i < n; i++) {
      const pad = raw[i];
      if (!pad || pad.connected === false) continue;
      if (requireStandard && pad.mapping !== 'standard') continue;
      const index = typeof pad.index === 'number' ? pad.index : i;
      out.push({ index, pad });
    }
    return out;
  }

  function getDevices() {
    const devices = [];
    if (keyboardOn) {
      for (let i = 0; i < schemes.length; i++) {
        devices.push({
          id: 'kb:' + schemes[i].id, type: 'keyboard', scheme: schemes[i].id, schemeIndex: i,
          label: 'Keyboard ' + schemes[i].name, glyphSet: 'keyboard', standard: true,
        });
      }
    }
    for (const e of listPads()) {
      const gid = e.pad.id || '';
      devices.push({
        id: 'pad:' + e.index, type: 'gamepad', index: e.index, gamepadId: gid,
        label: cleanPadName(gid), glyphSet: detectGlyphSet(gid), standard: e.pad.mapping === 'standard',
      });
    }
    return devices;
  }

  function readDevice(id) {
    if (typeof id !== 'string') return Object.assign({}, NEUTRAL);
    if (id.startsWith('kb:')) {
      if (!keyboardOn) return Object.assign({}, NEUTRAL);
      const s = schemes.find((q) => 'kb:' + q.id === id);
      return s ? readKeyboard(s) : Object.assign({}, NEUTRAL);
    }
    if (id.startsWith('pad:')) {
      const idx = Number(id.slice(4));
      for (const e of listPads()) if (e.index === idx) return readPad(e.pad, deadZone);
    }
    return Object.assign({}, NEUTRAL);
  }

  /** Sample every device once; computes edge-triggered `pressed` flags since the previous poll. */
  function poll() {
    const devices = getDevices();
    const states = {};
    const pressed = {};
    const seen = new Set();
    for (const d of devices) {
      const st = readDevice(d.id);
      states[d.id] = st;
      const p = prev.get(d.id) || NEUTRAL;
      let latchHit = { action: false, action2: false, pause: false };
      if (d.type === 'keyboard') {
        const s = schemes[d.schemeIndex];
        latchHit = { action: anyLatched(s.action), action2: anyLatched(s.action2), pause: anyLatched(s.pause) };
      }
      pressed[d.id] = {
        action: (st.action && !p.action) || latchHit.action,
        action2: (st.action2 && !p.action2) || latchHit.action2,
        pause: (st.pause && !p.pause) || latchHit.pause,
      };
      prev.set(d.id, st);
      seen.add(d.id);
    }
    for (const k of Array.from(prev.keys())) if (!seen.has(k)) prev.delete(k);
    latched.clear();
    snapshot = { devices, states, pressed };
    return snapshot;
  }

  return {
    deadZone,
    schemes,
    keyDown(code) {
      if (!down.has(code)) latched.add(code);
      down.add(code);
    },
    keyUp(code) { down.delete(code); },
    releaseAll() { down.clear(); },
    isBoundKey(code) { return boundKeys.has(code); },
    getDevices,
    read: readDevice,
    poll,
    getSnapshot() { return snapshot; },
    /** Edge flags for a device from the most recent poll(). */
    getPressed(id) { return snapshot.pressed[id] || { action: false, action2: false, pause: false }; },
    /** Re-baseline held buttons so already-held keys/buttons do not count as fresh presses. */
    prime() {
      latched.clear();
      for (const d of getDevices()) prev.set(d.id, readDevice(d.id));
    },
    /** Browser convenience: wire keydown/keyup/blur on a target (default window). Returns detach(). */
    attach(target) {
      const t = target || (typeof window !== 'undefined' ? window : null);
      if (!t || typeof t.addEventListener !== 'function') {
        throw new Error('gamepad_lobby: attach() needs an event target (window) but none is available.');
      }
      const kd = (e) => this.keyDown(e.code);
      const ku = (e) => this.keyUp(e.code);
      const bl = () => this.releaseAll();
      t.addEventListener('keydown', kd);
      t.addEventListener('keyup', ku);
      t.addEventListener('blur', bl);
      return () => {
        t.removeEventListener('keydown', kd);
        t.removeEventListener('keyup', ku);
        t.removeEventListener('blur', bl);
      };
    },
  };
}

// ---------------------------------------------------------------------------
// Pure lobby state machine
// ---------------------------------------------------------------------------

/**
 * Join / ready / countdown rules with no DOM and no timers (you drive it with tick(dt)).
 * opts: maxPlayers (4, 1..4), minPlayers (1), countdownSeconds (3).
 * Events: join, leave, ready, countdown, cancel, start. on(event, cb) returns an off() function.
 * Phases: 'lobby' -> 'countdown' -> 'started'. reopen()/reset() return to 'lobby'.
 */
export function createLobbyState(opts = {}) {
  const maxPlayers = clamp(Math.floor(opts.maxPlayers || 4), 1, 4);
  const minPlayers = clamp(Math.floor(opts.minPlayers || 1), 1, maxPlayers);
  const countdownSeconds = Math.max(0, typeof opts.countdownSeconds === 'number' ? opts.countdownSeconds : 3);

  const slots = new Array(maxPlayers).fill(null);
  const listeners = {};
  let phase = 'lobby';
  let countdownLeft = 0;
  let lastShown = 0;

  function emit(ev, payload) {
    const list = listeners[ev];
    if (!list) return;
    for (const cb of list.slice()) {
      try { cb(payload); } catch (e) { /* listener errors must not break the lobby */ }
    }
  }

  function snap(p) {
    return {
      index: p.index, id: p.id, name: p.name, color: p.color, deviceId: p.deviceId,
      device: Object.assign({}, p.device), ready: p.ready, glyphSet: p.glyphSet,
    };
  }

  function joined() {
    return slots.filter(Boolean);
  }

  function allReady() {
    const j = joined();
    return j.length >= minPlayers && j.every((p) => p.ready);
  }

  function findByDevice(id) {
    return slots.find((p) => p && p.deviceId === id) || null;
  }

  function startCountdown() {
    phase = 'countdown';
    countdownLeft = countdownSeconds;
    lastShown = Math.ceil(countdownLeft);
    if (countdownSeconds <= 0) {
      finishStart();
      return;
    }
    emit('countdown', { value: lastShown, seconds: countdownLeft });
  }

  function finishStart() {
    phase = 'started';
    countdownLeft = 0;
    emit('start', { players: joined().map(snap) });
  }

  function recheck() {
    if (phase === 'started') return;
    if (phase === 'countdown' && !allReady()) {
      phase = 'lobby';
      countdownLeft = 0;
      emit('cancel', {});
    } else if (phase === 'lobby' && allReady()) {
      startCountdown();
    }
  }

  const api = {
    maxPlayers, minPlayers, countdownSeconds,
    on(ev, cb) {
      if (typeof cb !== 'function') return () => {};
      (listeners[ev] = listeners[ev] || []).push(cb);
      return () => {
        const l = listeners[ev];
        if (l) { const i = l.indexOf(cb); if (i >= 0) l.splice(i, 1); }
      };
    },
    clearListeners() { for (const k of Object.keys(listeners)) delete listeners[k]; },
    /** Join a device into the lowest free slot. Returns the slot index or -1 (full / already joined / started). */
    join(deviceId, device) {
      if (phase === 'started') return -1;
      if (findByDevice(deviceId)) return -1;
      const index = slots.indexOf(null);
      if (index < 0) return -1;
      const dev = Object.assign({ id: deviceId }, device || {});
      const p = {
        index, id: 'P' + (index + 1), name: 'Player ' + (index + 1), color: PLAYER_COLORS[index],
        deviceId, device: dev, ready: false, glyphSet: dev.glyphSet || 'keyboard',
      };
      slots[index] = p;
      emit('join', { index, device: Object.assign({}, dev), player: snap(p) });
      recheck();
      return index;
    },
    leave(deviceId, reason) {
      if (phase === 'started') return false;
      const p = findByDevice(deviceId);
      if (!p) return false;
      slots[p.index] = null;
      emit('leave', { index: p.index, device: Object.assign({}, p.device), reason: reason || 'left' });
      recheck();
      return true;
    },
    leaveIndex(index, reason) {
      const p = slots[index];
      return p ? api.leave(p.deviceId, reason) : false;
    },
    setReady(deviceId, value) {
      if (phase === 'started') return false;
      const p = findByDevice(deviceId);
      if (!p) return false;
      const v = !!value;
      if (p.ready !== v) {
        p.ready = v;
        emit('ready', { index: p.index, ready: v, player: snap(p) });
      }
      recheck();
      return true;
    },
    toggleReady(deviceId) {
      const p = findByDevice(deviceId);
      return p ? api.setReady(deviceId, !p.ready) : false;
    },
    /**
     * Semantic press from a device. kind: 'action' (join, or toggle ready),
     * 'pause' (Start: toggle ready, never joins), 'action2' (unready, else leave).
     */
    press(deviceId, kind, device) {
      if (phase === 'started') return 'ignored';
      const p = findByDevice(deviceId);
      if (kind === 'action') {
        if (!p) return api.join(deviceId, device) >= 0 ? 'joined' : 'full';
        api.toggleReady(deviceId);
        return p.ready ? 'ready' : 'unready';
      }
      if (kind === 'pause') {
        if (!p) return 'ignored';
        api.toggleReady(deviceId);
        return p.ready ? 'ready' : 'unready';
      }
      if (kind === 'action2') {
        if (!p) return 'ignored';
        if (p.ready) { api.setReady(deviceId, false); return 'unready'; }
        api.leave(deviceId, 'left');
        return 'left';
      }
      return 'ignored';
    },
    /** Advance the countdown by dt seconds. */
    tick(dt) {
      if (phase !== 'countdown') return;
      countdownLeft -= Math.max(0, Number(dt) || 0);
      if (countdownLeft <= 0) {
        finishStart();
        return;
      }
      const shown = Math.ceil(countdownLeft);
      if (shown !== lastShown) {
        lastShown = shown;
        emit('countdown', { value: shown, seconds: countdownLeft });
      }
    },
    getPlayers() { return joined().map(snap); },
    getPlayer(index) { const p = slots[index]; return p ? snap(p) : null; },
    getPlayerByDevice(id) { const p = findByDevice(id); return p ? snap(p) : null; },
    getPhase() { return phase; },
    getCountdown() { return phase === 'countdown' ? Math.max(1, Math.ceil(countdownLeft)) : 0; },
    allReady,
    count() { return joined().length; },
    /** After a round: back to the lobby phase, joined players stay but un-ready. */
    reopen() {
      phase = 'lobby';
      countdownLeft = 0;
      for (const p of joined()) p.ready = false;
    },
    /** Remove everybody. */
    reset() {
      phase = 'lobby';
      countdownLeft = 0;
      for (let i = 0; i < slots.length; i++) slots[i] = null;
    },
  };
  return api;
}

// ---------------------------------------------------------------------------
// DOM overlay
// ---------------------------------------------------------------------------

const STYLE_ID = 'wsl-style';

const CSS = [
  '.wsl-root{position:absolute;inset:0;z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;',
  'background:radial-gradient(ellipse at 50% 30%,rgba(40,44,92,.94),rgba(10,12,28,.97));color:#f4f6ff;',
  'font-family:system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;box-sizing:border-box;padding:24px;overflow:hidden;user-select:none}',
  '.wsl-root.wsl-fixed{position:fixed}',
  '.wsl-root[hidden]{display:none}',
  '.wsl-root *{box-sizing:border-box}',
  '.wsl-title{margin:0;font-size:46px;font-weight:900;letter-spacing:.02em;text-shadow:0 4px 0 rgba(0,0,0,.35)}',
  '.wsl-sub{margin:8px 0 22px;font-size:18px;opacity:.8;text-align:center}',
  '.wsl-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:18px;width:100%;max-width:1180px}',
  '.wsl-card{--c:#888;position:relative;min-height:290px;border:4px solid var(--c);border-radius:22px;padding:16px 14px;',
  'background:linear-gradient(180deg,rgba(255,255,255,.07),rgba(255,255,255,.02));display:flex;flex-direction:column;align-items:center;gap:10px;',
  'transition:transform .15s ease,box-shadow .2s ease,opacity .2s ease}',
  '.wsl-card.wsl-empty{border-style:dashed;opacity:.62}',
  '.wsl-card.wsl-next{opacity:1;animation:wsl-pulse 1.4s ease-in-out infinite}',
  '.wsl-card.wsl-joined{background:linear-gradient(180deg,rgba(255,255,255,.14),rgba(255,255,255,.04))}',
  '.wsl-card.wsl-ready{transform:translateY(-6px) scale(1.03);box-shadow:0 0 0 3px rgba(255,255,255,.15),0 10px 36px var(--c)}',
  '.wsl-pn{font-size:34px;font-weight:900;color:var(--c);text-shadow:0 3px 0 rgba(0,0,0,.4)}',
  '.wsl-dev{font-size:15px;opacity:.85;text-align:center;min-height:20px;overflow-wrap:anywhere}',
  '.wsl-big{font-size:21px;font-weight:800;text-align:center;line-height:1.25;margin-top:auto;margin-bottom:auto}',
  '.wsl-badge{display:inline-block;border-radius:999px;padding:6px 18px;font-weight:900;font-size:20px;letter-spacing:.06em;background:rgba(255,255,255,.14)}',
  '.wsl-badge.wsl-on{background:#2fbf5b;color:#06240f;animation:wsl-pop .35s ease-out}',
  '.wsl-hints{display:flex;flex-direction:column;gap:8px;font-size:15px;margin-top:auto;width:100%}',
  '.wsl-hint{display:flex;align-items:center;gap:8px;justify-content:center}',
  '.wsl-glyph{--g:#3fae49;--t:#fff;display:inline-flex;align-items:center;justify-content:center;min-width:1.9em;height:1.9em;border-radius:50%;',
  'background:var(--g);color:var(--t);font-weight:900;font-size:16px;line-height:1;box-shadow:inset 0 -3px 0 rgba(0,0,0,.28)}',
  '.wsl-glyph.wsl-pill{border-radius:999px;padding:0 .7em;font-size:13px}',
  '.wsl-key{display:inline-block;min-width:1.9em;padding:3px 8px;border-radius:7px;background:#f4f6ff;color:#12142a;font-weight:800;font-size:14px;',
  'text-align:center;box-shadow:0 3px 0 rgba(0,0,0,.4)}',
  '.wsl-foot{margin-top:22px;font-size:15px;opacity:.85;text-align:center;min-height:44px;display:flex;flex-direction:column;gap:4px}',
  '.wsl-status{color:#ffe08a;min-height:20px}',
  '.wsl-count{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;',
  'background:rgba(8,10,24,.55)}',
  '.wsl-count[hidden]{display:none}',
  '.wsl-num{font-size:260px;font-weight:900;color:#fff;text-shadow:0 10px 0 rgba(0,0,0,.4),0 0 60px rgba(255,255,255,.45);animation:wsl-pop .5s ease-out}',
  '@keyframes wsl-pop{0%{transform:scale(1.8);opacity:0}60%{transform:scale(.94);opacity:1}100%{transform:scale(1)}}',
  '@keyframes wsl-pulse{0%,100%{box-shadow:0 0 0 0 rgba(255,255,255,0)}50%{box-shadow:0 0 22px 2px var(--c)}}',
  '@media (prefers-reduced-motion:reduce){.wsl-card,.wsl-num,.wsl-badge.wsl-on{animation:none!important;transition:none!important}}',
  '@media (max-width:980px){.wsl-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.wsl-num{font-size:160px}}',
].join('');

function ensureStyle(doc) {
  if (doc.getElementById(STYLE_ID)) return;
  const st = doc.createElement('style');
  st.id = STYLE_ID;
  st.textContent = CSS;
  (doc.head || doc.documentElement).appendChild(st);
}

function el(doc, tag, cls, text) {
  const e = doc.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined && text !== null) e.textContent = text;
  return e;
}

function clearEl(e) {
  while (e.firstChild) e.removeChild(e.firstChild);
}

function glyphEl(doc, set, name) {
  const g = glyphFor(set, name);
  const s = el(doc, 'span', 'wsl-glyph' + (g.pill ? ' wsl-pill' : ''), g.label);
  s.style.setProperty('--g', g.bg);
  s.style.setProperty('--t', g.fg);
  return s;
}

function keyEl(doc, text) {
  return el(doc, 'span', 'wsl-key', text);
}

function isTypingTarget(t) {
  if (!t || !t.tagName) return false;
  const n = String(t.tagName).toUpperCase();
  return n === 'INPUT' || n === 'TEXTAREA' || n === 'SELECT' || !!t.isContentEditable;
}

/**
 * Drop-in lobby. opts:
 *   maxPlayers (4), minPlayers (1), countdownSeconds (3), deadZone (0.2),
 *   title, subtitle, joinText ('Press Space / A to join'), closeOnStart (true), startOpen (true),
 *   autoLoop (true: internal requestAnimationFrame loop until you call update(dt) yourself),
 *   getGamepads, schemes, requireStandard, now,
 *   onJoin / onLeave / onReady / onStart / onPlayerReady callbacks (same as the on* methods).
 * Returns { mount, unmount, update, getPlayers, getInput, onReady, onStart, onJoin, onLeave, onPlayerReady,
 *           onCountdown, onCancel, isOpen, open, close, reopen, destroy, mapper, state }.
 * onReady(cb) / onStart(cb) fire when everyone is ready and the countdown ends: cb({ players }).
 */
export function createGamepadLobby(opts = {}) {
  const mapper = createInputMapper({
    deadZone: opts.deadZone, getGamepads: opts.getGamepads, schemes: opts.schemes, requireStandard: opts.requireStandard,
  });
  const state = createLobbyState({
    maxPlayers: opts.maxPlayers, minPlayers: opts.minPlayers, countdownSeconds: opts.countdownSeconds,
  });
  const closeOnStart = opts.closeOnStart !== false;
  const joinText = opts.joinText || 'Press Space / A to join';
  const nowFn = typeof opts.now === 'function' ? opts.now
    : () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());

  let open = opts.startOpen !== false;
  let destroyed = false;
  let dirty = true;
  let externalDriven = opts.autoLoop === false;
  let lastT = null;
  let statusText = '';
  let statusTtl = 0;
  let lastCountShown = 0;
  let lastDeviceKey = '';

  // DOM refs (only after mount)
  let doc = null;
  let rootEl = null;
  let cardEls = [];
  let footKeysEl = null;
  let footPadEl = null;
  let statusEl = null;
  let countEl = null;
  let titleEl = null;
  let subEl = null;
  let detach = null;
  let rafId = null;
  let timerId = null;

  const offs = [];
  if (typeof opts.onJoin === 'function') offs.push(state.on('join', opts.onJoin));
  if (typeof opts.onLeave === 'function') offs.push(state.on('leave', opts.onLeave));
  if (typeof opts.onReady === 'function') offs.push(state.on('start', opts.onReady));
  if (typeof opts.onStart === 'function') offs.push(state.on('start', opts.onStart));
  if (typeof opts.onPlayerReady === 'function') offs.push(state.on('ready', opts.onPlayerReady));

  for (const ev of ['join', 'leave', 'ready', 'countdown', 'cancel']) {
    state.on(ev, () => { dirty = true; });
  }
  state.on('start', () => {
    dirty = true;
    if (closeOnStart) open = false;
    applyVisibility();
  });

  function setStatus(text, ttl) {
    statusText = text;
    statusTtl = ttl || 4;
    dirty = true;
  }

  function applyVisibility() {
    if (rootEl) rootEl.hidden = !open;
  }

  function step(dtIn) {
    if (destroyed) return;
    let dt = dtIn;
    if (typeof dt !== 'number' || !isFinite(dt)) {
      const t = nowFn();
      dt = lastT === null ? 0 : (t - lastT) / 1000;
      lastT = t;
    } else {
      lastT = nowFn();
    }
    dt = clamp(dt, 0, 0.25);

    const snap = mapper.poll();

    const key = snap.devices.map((d) => d.id).join('|');
    if (key !== lastDeviceKey) {
      lastDeviceKey = key;
      dirty = true;
    }
    // Hot-unplug: drop players whose pad vanished.
    const present = new Set(snap.devices.map((d) => d.id));
    for (const p of state.getPlayers()) {
      if (!present.has(p.deviceId)) {
        if (state.leave(p.deviceId, 'disconnected')) {
          setStatus('Controller disconnected - ' + p.id + ' left the lobby', 5);
        }
      }
    }

    if (open) {
      for (const dev of snap.devices) {
        const pr = snap.pressed[dev.id];
        if (!pr) continue;
        if (pr.action) state.press(dev.id, 'action', dev);
        else if (pr.pause) state.press(dev.id, 'pause', dev);
        else if (pr.action2) state.press(dev.id, 'action2', dev);
      }
      state.tick(dt);
    }

    if (statusTtl > 0) {
      statusTtl -= dt;
      if (statusTtl <= 0) { statusText = ''; dirty = true; }
    }
    if (dirty && rootEl) render();
  }

  function render() {
    dirty = false;
    if (!doc || !rootEl) return;
    const devices = mapper.getSnapshot().devices;
    const pads = devices.filter((d) => d.type === 'gamepad');
    const nextFree = state.getPlayers().length < state.maxPlayers
      ? Array.from({ length: state.maxPlayers }, (_, i) => i).find((i) => !state.getPlayer(i)) : -1;

    for (let i = 0; i < cardEls.length; i++) {
      const c = cardEls[i];
      const p = state.getPlayer(i);
      c.root.style.setProperty('--c', PLAYER_COLORS[i]);
      clearEl(c.root);
      c.root.appendChild(el(doc, 'div', 'wsl-pn', 'P' + (i + 1)));
      if (!p) {
        c.root.className = 'wsl-card wsl-empty' + (i === nextFree ? ' wsl-next' : '');
        c.root.appendChild(el(doc, 'div', 'wsl-dev', ''));
        c.root.appendChild(el(doc, 'div', 'wsl-big', i === nextFree ? joinText : 'Waiting for player...'));
        if (i === nextFree) {
          const hints = el(doc, 'div', 'wsl-hints');
          const row = el(doc, 'div', 'wsl-hint');
          row.appendChild(glyphEl(doc, pads.length ? pads[0].glyphSet : 'xbox', 'action'));
          row.appendChild(el(doc, 'span', '', 'or your key'));
          hints.appendChild(row);
          c.root.appendChild(hints);
        }
        continue;
      }
      c.root.className = 'wsl-card wsl-joined' + (p.ready ? ' wsl-ready' : '');
      c.root.appendChild(el(doc, 'div', 'wsl-dev', p.device.label || p.deviceId));
      c.root.appendChild(el(doc, 'div', 'wsl-badge' + (p.ready ? ' wsl-on' : ''), p.ready ? 'READY!' : 'NOT READY'));
      const hints = el(doc, 'div', 'wsl-hints');
      const kb = p.device.type === 'keyboard';
      const scheme = kb ? mapper.schemes[p.device.schemeIndex] : null;
      const rowA = el(doc, 'div', 'wsl-hint');
      const rowB = el(doc, 'div', 'wsl-hint');
      if (kb && scheme) {
        rowA.appendChild(keyEl(doc, scheme.hint.action));
        rowB.appendChild(keyEl(doc, scheme.hint.action2));
      } else {
        rowA.appendChild(glyphEl(doc, p.glyphSet, 'action'));
        rowA.appendChild(el(doc, 'span', '', '/'));
        rowA.appendChild(glyphEl(doc, p.glyphSet, 'pause'));
        rowB.appendChild(glyphEl(doc, p.glyphSet, 'action2'));
      }
      rowA.appendChild(el(doc, 'span', '', p.ready ? 'Unready' : 'Ready up'));
      rowB.appendChild(el(doc, 'span', '', p.ready ? 'Unready' : 'Leave'));
      hints.appendChild(rowA);
      hints.appendChild(rowB);
      c.root.appendChild(hints);
    }

    footKeysEl.textContent = 'Keyboard: ' + mapper.schemes.map((s) => s.id + ' ' + s.hint.action).join('   ');
    footPadEl.textContent = pads.length
      ? 'Controllers: ' + pads.map((d) => d.label).join(', ')
      : 'No controller detected - press any button on a pad to wake it up';
    statusEl.textContent = statusText;

    const cv = state.getCountdown();
    if (cv > 0) {
      countEl.hidden = false;
      if (cv !== lastCountShown) {
        clearEl(countEl);
        countEl.appendChild(el(doc, 'div', 'wsl-num', String(cv)));
      }
    } else {
      countEl.hidden = true;
      clearEl(countEl);
    }
    lastCountShown = cv;
  }

  function loop() {
    if (destroyed || externalDriven || !rootEl) { rafId = null; timerId = null; return; }
    step();
    if (typeof requestAnimationFrame === 'function') rafId = requestAnimationFrame(loop);
    else timerId = setTimeout(loop, 16);
  }

  function startLoop() {
    if (externalDriven || rafId !== null || timerId !== null) return;
    lastT = null;
    if (typeof requestAnimationFrame === 'function') rafId = requestAnimationFrame(loop);
    else timerId = setTimeout(loop, 16);
  }

  function stopLoop() {
    if (rafId !== null && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafId);
    if (timerId !== null) clearTimeout(timerId);
    rafId = null;
    timerId = null;
  }

  function onKeyDown(e) {
    if (isTypingTarget(e.target)) return;
    mapper.keyDown(e.code);
    if (open && mapper.isBoundKey(e.code) && typeof e.preventDefault === 'function') e.preventDefault();
  }

  function onKeyUp(e) { mapper.keyUp(e.code); }
  function onBlur() { mapper.releaseAll(); }

  function onPadConnected(e) {
    const g = e && e.gamepad;
    setStatus('Controller connected: ' + cleanPadName(g ? g.id : ''), 4);
  }

  function onPadDisconnected(e) {
    const g = e && e.gamepad;
    setStatus('Controller disconnected: ' + cleanPadName(g ? g.id : ''), 5);
  }

  const api = {
    mapper,
    state,
    /** Build the overlay inside parentEl (position it with a positioned parent, or pass document.body). */
    mount(parentEl) {
      requireDom('mount');
      if (destroyed) throw new Error('gamepad_lobby: lobby was destroyed.');
      if (rootEl) api.unmount();
      doc = parentEl && parentEl.ownerDocument ? parentEl.ownerDocument : document;
      const parent = parentEl || doc.body;
      ensureStyle(doc);
      rootEl = el(doc, 'div', 'wsl-root' + (parent === doc.body ? ' wsl-fixed' : ''));
      rootEl.setAttribute('role', 'dialog');
      rootEl.setAttribute('aria-label', 'Couch co-op lobby');
      titleEl = el(doc, 'h1', 'wsl-title', opts.title || 'Couch Co-Op Lobby');
      subEl = el(doc, 'p', 'wsl-sub', opts.subtitle || 'Press your action key or A / Cross to join. Press again to ready up.');
      const grid = el(doc, 'div', 'wsl-grid');
      cardEls = [];
      for (let i = 0; i < state.maxPlayers; i++) {
        const c = el(doc, 'div', 'wsl-card wsl-empty');
        grid.appendChild(c);
        cardEls.push({ root: c });
      }
      const foot = el(doc, 'div', 'wsl-foot');
      footKeysEl = el(doc, 'div', '');
      footPadEl = el(doc, 'div', '');
      statusEl = el(doc, 'div', 'wsl-status');
      statusEl.setAttribute('aria-live', 'polite');
      foot.appendChild(footKeysEl);
      foot.appendChild(footPadEl);
      foot.appendChild(statusEl);
      countEl = el(doc, 'div', 'wsl-count');
      countEl.setAttribute('aria-live', 'assertive');
      countEl.hidden = true;
      rootEl.appendChild(titleEl);
      rootEl.appendChild(subEl);
      rootEl.appendChild(grid);
      rootEl.appendChild(foot);
      rootEl.appendChild(countEl);
      parent.appendChild(rootEl);

      const w = doc.defaultView || window;
      w.addEventListener('keydown', onKeyDown);
      w.addEventListener('keyup', onKeyUp);
      w.addEventListener('blur', onBlur);
      w.addEventListener('gamepadconnected', onPadConnected);
      w.addEventListener('gamepaddisconnected', onPadDisconnected);
      detach = () => {
        w.removeEventListener('keydown', onKeyDown);
        w.removeEventListener('keyup', onKeyUp);
        w.removeEventListener('blur', onBlur);
        w.removeEventListener('gamepadconnected', onPadConnected);
        w.removeEventListener('gamepaddisconnected', onPadDisconnected);
      };
      applyVisibility();
      mapper.prime();
      dirty = true;
      render();
      startLoop();
      return api;
    },
    unmount() {
      stopLoop();
      if (detach) { detach(); detach = null; }
      if (rootEl && rootEl.parentNode) rootEl.parentNode.removeChild(rootEl);
      rootEl = null;
      cardEls = [];
      mapper.releaseAll();
    },
    /** Advance one frame. Calling this yourself with dt (seconds) switches off the internal loop. */
    update(dt) {
      if (typeof dt === 'number') {
        externalDriven = true;
        stopLoop();
      }
      step(dt);
    },
    getPlayers() { return state.getPlayers(); },
    /** Live input for a player slot: { x, y, action, action2, pause, actionPressed, action2Pressed, pausePressed }. */
    getInput(playerIndex) {
      const p = state.getPlayer(playerIndex);
      if (!p) {
        return { x: 0, y: 0, action: false, action2: false, pause: false, actionPressed: false, action2Pressed: false, pausePressed: false };
      }
      const s = mapper.read(p.deviceId);
      const e = mapper.getPressed(p.deviceId);
      return {
        x: s.x, y: s.y, action: s.action, action2: s.action2, pause: s.pause,
        actionPressed: e.action, action2Pressed: e.action2, pausePressed: e.pause,
      };
    },
    /** Fires cb({ players }) when everybody is ready and the countdown has finished. Returns off(). */
    onReady(cb) { return state.on('start', cb); },
    onStart(cb) { return state.on('start', cb); },
    onJoin(cb) { return state.on('join', cb); },
    onLeave(cb) { return state.on('leave', cb); },
    onPlayerReady(cb) { return state.on('ready', cb); },
    onCountdown(cb) { return state.on('countdown', cb); },
    onCancel(cb) { return state.on('cancel', cb); },
    isOpen() { return open; },
    open() {
      if (destroyed) return;
      state.reopen();
      open = true;
      mapper.prime();
      dirty = true;
      applyVisibility();
      if (rootEl) render();
    },
    close() {
      open = false;
      applyVisibility();
    },
    /** Same as open(): new round, joined players stay but must ready up again. */
    reopen() { api.open(); },
    destroy() {
      if (destroyed) return;
      api.unmount();
      for (const off of offs) off();
      state.clearListeners();
      state.reset();
      destroyed = true;
      open = false;
    },
  };
  return api;
}

export default createGamepadLobby;
