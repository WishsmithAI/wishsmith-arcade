// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// MIT License - Wishsmith
// assist_kit.mjs - zero-dependency accessibility assist bar for Wishsmith browser games.
//
//   import { attachAccessibilityAssist } from './assist_kit.mjs';
//   const assist = attachAccessibilityAssist({ theme: { sky: '#7ec8ff', accent: '#ffb400' } });
//   dt *= assist.getTimeScale();                   // 0.7 when the slower-game assist is on
//   shake *= assist.isReducedMotion() ? 0 : 1;     // zero screenshake in reduced-motion mode
//
// Nothing touches the DOM at import time. Every browser API (document, window, localStorage,
// matchMedia) is reached through guarded lookups, so a tiny stub DOM is enough to run it in node.

/** The 8 Okabe-Ito colorblind-safe colours, in canonical order. */
export const OKABE_ITO = Object.freeze([
  Object.freeze({ id: 'black', name: 'Black', hex: '#000000' }),
  Object.freeze({ id: 'orange', name: 'Orange', hex: '#E69F00' }),
  Object.freeze({ id: 'sky', name: 'Sky blue', hex: '#56B4E9' }),
  Object.freeze({ id: 'green', name: 'Bluish green', hex: '#009E73' }),
  Object.freeze({ id: 'yellow', name: 'Yellow', hex: '#F0E442' }),
  Object.freeze({ id: 'blue', name: 'Blue', hex: '#0072B2' }),
  Object.freeze({ id: 'vermillion', name: 'Vermillion', hex: '#D55E00' }),
  Object.freeze({ id: 'purple', name: 'Reddish purple', hex: '#CC79A7' }),
]);

export const TIME_SCALE_ASSIST = 0.7;
export const HUD_SCALE_LARGE = 1.25;
export const SETTING_KEYS = Object.freeze(['colorblind', 'highContrast', 'reducedMotion', 'slowMo', 'largeHud']);

const LABELS = {
  colorblind: 'Colorblind palette',
  highContrast: 'High-contrast HUD',
  reducedMotion: 'Reduced motion',
  slowMo: 'Slower game (0.7x)',
  largeHud: 'Large HUD (1.25x)',
};

const HUD_ORIGINS = { 'hud-tl': 'top left', 'score-box': 'top right', 'sub-box': 'top right', 'hint-box': 'top center' };

// ---------------------------------------------------------------------------------------------
// Pure colour helpers (no DOM)
// ---------------------------------------------------------------------------------------------

function clamp255(v) {
  v = Number(v);
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(255, Math.round(v)));
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r, g, b) {
  const h = (v) => clamp255(v).toString(16).padStart(2, '0');
  return ('#' + h(r) + h(g) + h(b)).toUpperCase();
}

/** Parse many colour shapes into [r,g,b] (0-255) or null. Objects with r,g,b use 0..1 (THREE.Color). */
export function parseColor(c) {
  if (c == null) return null;
  if (typeof c === 'number') return Number.isFinite(c) ? [(c >> 16) & 255, (c >> 8) & 255, c & 255] : null;
  if (typeof c === 'string') {
    const s = c.trim().toLowerCase();
    let m = /^(?:#|0x)([0-9a-f]{6})(?:[0-9a-f]{2})?$/.exec(s);
    if (m) return hexToRgb('#' + m[1]);
    m = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/.exec(s);
    if (m) return [parseInt(m[1] + m[1], 16), parseInt(m[2] + m[2], 16), parseInt(m[3] + m[3], 16)];
    m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(s);
    if (m) return [clamp255(m[1]), clamp255(m[2]), clamp255(m[3])];
    return null;
  }
  if (Array.isArray(c)) return c.length >= 3 ? [clamp255(c[0]), clamp255(c[1]), clamp255(c[2])] : null;
  if (typeof c === 'object') {
    if (typeof c.getHex === 'function') {
      try { return parseColor(c.getHex()); } catch (e) { /* fall through */ }
    }
    if ('r' in c && 'g' in c && 'b' in c) {
      const mx = Math.max(c.r, c.g, c.b);
      const k = mx <= 1 ? 255 : 1;
      return [clamp255(c.r * k), clamp255(c.g * k), clamp255(c.b * k)];
    }
  }
  return null;
}

function srgbToLinear(v) {
  v /= 255;
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

function labF(t) {
  return t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
}

function rgbToLab(rgb) {
  const r = srgbToLinear(rgb[0]), g = srgbToLinear(rgb[1]), b = srgbToLinear(rgb[2]);
  const x = (r * 0.4124564 + g * 0.3575761 + b * 0.1804375) / 0.95047;
  const y = r * 0.2126729 + g * 0.7151522 + b * 0.072175;
  const z = (r * 0.0193339 + g * 0.119192 + b * 0.9503041) / 1.08883;
  const fx = labF(x), fy = labF(y), fz = labF(z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

const NEUTRAL_CHROMA = 8;
const PALETTE_LAB = OKABE_ITO.map((p) => rgbToLab(hexToRgb(p.hex)));

/** Nearest Okabe-Ito slot (CIE76 distance). Returns { index, id, name, hex, distance } or null. */
export function nearestPaletteSlot(color, opts = {}) {
  const rgb = parseColor(color);
  if (!rgb) return null;
  const includeBlack = !opts || opts.includeBlack !== false;
  const lab = rgbToLab(rgb);
  // Okabe-Ito has no white/grey: with keepNeutrals, low-chroma colours report slot -1 and map to themselves.
  if (opts && opts.keepNeutrals && Math.hypot(lab[1], lab[2]) < NEUTRAL_CHROMA) {
    return { index: -1, id: 'neutral', name: 'Neutral', hex: rgbToHex(rgb[0], rgb[1], rgb[2]), distance: 0 };
  }
  let best = -1, bestD = Infinity;
  for (let i = includeBlack ? 0 : 1; i < PALETTE_LAB.length; i++) {
    const p = PALETTE_LAB[i];
    const d = Math.hypot(lab[0] - p[0], lab[1] - p[1], lab[2] - p[2]);
    if (d < bestD) { bestD = d; best = i; }
  }
  const slot = OKABE_ITO[best];
  return { index: best, id: slot.id, name: slot.name, hex: slot.hex, distance: bestD };
}

/** Map any theme colour to its nearest palette colour. Strings -> '#RRGGBB', numbers -> number. */
export function mapColor(color, opts = {}) {
  const slot = nearestPaletteSlot(color, opts);
  if (!slot || slot.index < 0) return color;
  if (typeof color === 'number') return parseInt(slot.hex.slice(1), 16);
  return slot.hex;
}

// ---------------------------------------------------------------------------------------------
// Small guarded DOM helpers (work with a minimal stub DOM)
// ---------------------------------------------------------------------------------------------

function addClass(el, cls) {
  if (!el) return;
  try {
    if (el.classList && el.classList.add) { el.classList.add(cls); return; }
    const cur = String(el.className || '');
    if (!cur.split(/\s+/).includes(cls)) el.className = (cur + ' ' + cls).trim();
  } catch (e) { /* ignore */ }
}

function removeClass(el, cls) {
  if (!el) return;
  try {
    if (el.classList && el.classList.remove) { el.classList.remove(cls); return; }
    el.className = String(el.className || '').split(/\s+/).filter((c) => c && c !== cls).join(' ');
  } catch (e) { /* ignore */ }
}

function setVar(el, name, value) {
  try {
    if (el && el.style && typeof el.style.setProperty === 'function') el.style.setProperty(name, String(value));
    else if (el && el.style) el.style[name] = String(value);
  } catch (e) { /* ignore */ }
}

function setAttr(el, name, value) {
  try { if (el && el.setAttribute) el.setAttribute(name, String(value)); } catch (e) { /* ignore */ }
}

function on(target, type, fn, opts) {
  try { if (target && target.addEventListener) { target.addEventListener(type, fn, opts); return () => { try { target.removeEventListener(type, fn, opts); } catch (e) { /* ignore */ } }; } } catch (e) { /* ignore */ }
  return () => {};
}

function removeNode(el) {
  try {
    if (!el) return;
    if (typeof el.remove === 'function') el.remove();
    else if (el.parentNode && el.parentNode.removeChild) el.parentNode.removeChild(el);
  } catch (e) { /* ignore */ }
}

function safeCall(fn, ...args) {
  try { return fn(...args); } catch (e) { return undefined; }
}

const STYLE_TEXT = [
  '.wsa-root{position:fixed;right:12px;bottom:12px;z-index:2147483000;font:600 12px/1.3 system-ui,sans-serif;color:#fff;pointer-events:none;}',
  '.wsa-launch{pointer-events:auto;cursor:pointer;float:right;padding:5px 10px;border:2px solid #fff;border-radius:8px;background:#101820;color:#fff;font:inherit;opacity:.8;}',
  '.wsa-launch:hover,.wsa-launch:focus{opacity:1;outline:3px solid #F0E442;outline-offset:2px;}',
  '.wsa-panel{pointer-events:auto;position:absolute;right:0;bottom:44px;width:232px;padding:8px;border:2px solid #fff;border-radius:10px;background:rgba(10,16,24,.94);box-sizing:border-box;}',
  '.wsa-panel[hidden]{display:none;}',
  '.wsa-title{margin:0 0 6px;font-size:12px;letter-spacing:.5px;color:#F0E442;}',
  '.wsa-toggle{display:block;width:100%;margin:4px 0;padding:6px 8px;text-align:left;cursor:pointer;border:2px solid #56B4E9;border-radius:6px;background:#16222e;color:#fff;font:inherit;}',
  '.wsa-toggle[aria-checked="true"]{background:#0072B2;border-color:#F0E442;}',
  '.wsa-toggle:focus{outline:3px solid #F0E442;outline-offset:1px;}',
  '.wsa-hint{margin:6px 0 0;font-size:11px;opacity:.8;}',
  '.wsa-hc{border:3px solid #fff !important;outline:2px solid #000 !important;background-color:rgba(0,0,0,.92) !important;color:#fff !important;}',
  '.wsa-reduced *{animation-duration:.001ms !important;animation-iteration-count:1 !important;transition-duration:.001ms !important;scroll-behavior:auto !important;}',
].join('\n');

// ---------------------------------------------------------------------------------------------
// attachAccessibilityAssist
// ---------------------------------------------------------------------------------------------

/**
 * @param {object} [opts]
 * @param {object}  [opts.document]      override document (tests)
 * @param {object}  [opts.window]        override window (tests)
 * @param {object}  [opts.storage]       override storage (getItem/setItem/removeItem)
 * @param {string}  [opts.storageKey]    default 'wishsmith.assist.v1'
 * @param {string}  [opts.hotkey]        KeyboardEvent.code that shows/hides the bar, default 'KeyH' ('' disables)
 * @param {string}  [opts.hudSelector]   default '[data-hud="true"]'
 * @param {object}  [opts.theme]         { name: colour } mapped into CSS variables --assist-theme-<name>
 * @param {object}  [opts.defaults]      initial values for settings with nothing stored
 * @param {boolean} [opts.ui]            false = no DOM bar (settings API only)
 * @param {boolean} [opts.open]          start with the panel open
 * @param {Function}[opts.onChange]      (settings, changedKeys) => void
 * @param {object}  [opts.mount]         parent element for the bar (default document.body)
 */
export function attachAccessibilityAssist(opts = {}) {
  opts = opts || {};
  const doc = opts.document !== undefined ? opts.document : (typeof document !== 'undefined' ? document : null);
  const win = opts.window !== undefined ? opts.window : (typeof window !== 'undefined' ? window : null);
  const storageKey = opts.storageKey || 'wishsmith.assist.v1';
  const hotkey = opts.hotkey === undefined ? 'KeyH' : opts.hotkey;
  const hudSelector = opts.hudSelector || '[data-hud="true"]';
  const root = doc && (doc.documentElement || doc.body) ? (doc.documentElement || doc.body) : null;

  // Replace any earlier instance cleanly.
  try {
    const prev = win && win.__WISHSMITH_ASSIST__;
    if (prev && typeof prev.destroy === 'function') prev.destroy();
  } catch (e) { /* ignore */ }

  // ---- storage (guarded: localStorage may throw or be missing) ----
  let storage = null;
  try { storage = opts.storage !== undefined ? opts.storage : (win && win.localStorage) || null; } catch (e) { storage = null; }
  const memory = {};
  const store = {
    get(k) { try { if (storage) return storage.getItem(k); } catch (e) { /* fall to memory */ } return Object.prototype.hasOwnProperty.call(memory, k) ? memory[k] : null; },
    set(k, v) { memory[k] = v; try { if (storage) storage.setItem(k, v); } catch (e) { /* memory only */ } },
    del(k) { delete memory[k]; try { if (storage) storage.removeItem(k); } catch (e) { /* ignore */ } },
  };

  // ---- OS reduced-motion preference ----
  let mq = null;
  let osReduced = false;
  try {
    if (win && typeof win.matchMedia === 'function') {
      mq = win.matchMedia('(prefers-reduced-motion: reduce)');
      osReduced = !!(mq && mq.matches);
    }
  } catch (e) { mq = null; }

  // ---- settings ----
  const settings = { colorblind: false, highContrast: false, reducedMotion: osReduced, slowMo: false, largeHud: false };
  const explicit = new Set();
  if (opts.defaults && typeof opts.defaults === 'object') {
    for (const k of SETTING_KEYS) if (typeof opts.defaults[k] === 'boolean') { settings[k] = opts.defaults[k]; }
  }
  try {
    const raw = store.get(storageKey);
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved && typeof saved === 'object') {
        for (const k of SETTING_KEYS) if (typeof saved[k] === 'boolean') { settings[k] = saved[k]; explicit.add(k); }
      }
    }
  } catch (e) { /* corrupt storage: ignore */ }

  const subs = new Set();
  const cleanups = [];
  const touched = new Map(); // HUD element -> original inline styles
  let destroyed = false;
  let panelOpen = false;
  let uiEls = null; // { wrap, launch, panel, buttons:{} }

  function persist() {
    const out = {};
    for (const k of explicit) out[k] = settings[k];
    store.set(storageKey, JSON.stringify(out));
  }

  function snapshot() { return { ...settings }; }

  function hudElements() {
    if (!doc || typeof doc.querySelectorAll !== 'function') return [];
    try { return Array.from(doc.querySelectorAll(hudSelector) || []); } catch (e) { return []; }
  }

  function applyHud() {
    const scale = settings.largeHud ? HUD_SCALE_LARGE : 1;
    const seen = new Set();
    for (const el of hudElements()) {
      if (!el || !el.style) continue;
      seen.add(el);
      if (!touched.has(el)) {
        touched.set(el, { transform: el.style.transform || '', transformOrigin: el.style.transformOrigin || '', border: el.style.border || '' });
      }
      const orig = touched.get(el);
      if (settings.highContrast) {
        addClass(el, 'wsa-hc');
        el.style.border = '3px solid #ffffff';
        setAttr(el, 'data-assist-contrast', 'high');
      } else {
        removeClass(el, 'wsa-hc');
        el.style.border = orig.border;
        try { if (el.removeAttribute) el.removeAttribute('data-assist-contrast'); } catch (e) { /* ignore */ }
      }
      if (settings.largeHud) {
        const id = String(el.id || '');
        el.style.transformOrigin = HUD_ORIGINS[id] || 'top left';
        el.style.transform = (orig.transform ? orig.transform + ' ' : '') + 'scale(' + scale + ')';
      } else {
        el.style.transform = orig.transform;
        el.style.transformOrigin = orig.transformOrigin;
      }
    }
  }

  function restoreHud() {
    for (const [el, orig] of touched) {
      removeClass(el, 'wsa-hc');
      try {
        el.style.border = orig.border;
        el.style.transform = orig.transform;
        el.style.transformOrigin = orig.transformOrigin;
        if (el.removeAttribute) el.removeAttribute('data-assist-contrast');
      } catch (e) { /* ignore */ }
    }
    touched.clear();
  }

  function mapTheme(theme) {
    const out = {};
    if (!theme || typeof theme !== 'object') return out;
    for (const k of Object.keys(theme)) out[k] = settings.colorblind ? mapColor(theme[k]) : theme[k];
    return out;
  }

  function applyCss() {
    if (!root) return;
    OKABE_ITO.forEach((p, i) => { setVar(root, '--assist-pal-' + i, p.hex); setVar(root, '--assist-' + p.id, p.hex); });
    setVar(root, '--assist-hud-scale', settings.largeHud ? HUD_SCALE_LARGE : 1);
    setVar(root, '--assist-time-scale', settings.slowMo ? TIME_SCALE_ASSIST : 1);
    setVar(root, '--assist-motion', settings.reducedMotion ? 0 : 1);
    setVar(root, '--assist-hud-border', settings.highContrast ? '3px solid #ffffff' : 'none');
    const theme = mapTheme(opts.theme);
    for (const k of Object.keys(theme)) {
      const v = theme[k];
      setVar(root, '--assist-theme-' + k, typeof v === 'number' ? '#' + v.toString(16).padStart(6, '0') : v);
    }
    if (settings.colorblind) { addClass(root, 'wsa-cb'); setAttr(root, 'data-assist-palette', 'okabe-ito'); }
    else { removeClass(root, 'wsa-cb'); try { if (root.removeAttribute) root.removeAttribute('data-assist-palette'); } catch (e) { /* ignore */ } }
    if (settings.reducedMotion) addClass(root, 'wsa-reduced'); else removeClass(root, 'wsa-reduced');
  }

  function syncUi() {
    if (!uiEls) return;
    for (const k of SETTING_KEYS) {
      const b = uiEls.buttons[k];
      if (!b) continue;
      setAttr(b, 'aria-checked', settings[k] ? 'true' : 'false');
      b.textContent = LABELS[k] + ': ' + (settings[k] ? 'ON' : 'OFF');
    }
    setAttr(uiEls.launch, 'aria-expanded', panelOpen ? 'true' : 'false');
    if (uiEls.panel) uiEls.panel.hidden = !panelOpen;
  }

  function applyAll() {
    applyCss();
    applyHud();
    syncUi();
  }

  function emit(changed) {
    const snap = snapshot();
    for (const fn of Array.from(subs)) safeCall(fn, snap, changed);
    if (typeof opts.onChange === 'function') safeCall(opts.onChange, snap, changed);
  }

  function setOne(key, value) {
    if (!SETTING_KEYS.includes(key)) return false;
    const v = !!value;
    explicit.add(key);
    if (settings[key] === v) return false;
    settings[key] = v;
    return true;
  }

  function set(keyOrObj, value) {
    if (destroyed) return snapshot();
    const changed = [];
    if (keyOrObj && typeof keyOrObj === 'object') {
      for (const k of Object.keys(keyOrObj)) if (setOne(k, keyOrObj[k])) changed.push(k);
    } else if (setOne(keyOrObj, value)) {
      changed.push(keyOrObj);
    }
    persist();
    if (changed.length) { applyAll(); emit(changed); }
    return snapshot();
  }

  function subscribe(fn) {
    if (typeof fn !== 'function') return () => {};
    subs.add(fn);
    return () => { subs.delete(fn); };
  }

  function setPanelOpen(open) {
    panelOpen = !!open;
    syncUi();
    if (!uiEls) return;
    try {
      if (panelOpen) { const first = uiEls.buttons[SETTING_KEYS[0]]; if (first && first.focus) first.focus(); }
      else if (uiEls.launch && uiEls.launch.focus) { /* keep focus off game keys */ if (doc && doc.activeElement && doc.activeElement.blur) doc.activeElement.blur(); }
    } catch (e) { /* ignore */ }
  }

  // ---- UI ----
  function buildUi() {
    if (opts.ui === false || !doc || typeof doc.createElement !== 'function') return;
    const parent = opts.mount || doc.body || doc.documentElement;
    if (!parent || typeof parent.appendChild !== 'function') return;
    try {
      const style = doc.createElement('style');
      style.textContent = STYLE_TEXT;
      setAttr(style, 'data-wsa', 'style');
      (doc.head || parent).appendChild(style);

      const wrap = doc.createElement('div');
      wrap.className = 'wsa-root';
      wrap.id = 'wsa-root';
      setAttr(wrap, 'role', 'region');
      setAttr(wrap, 'aria-label', 'Accessibility assist');

      const launch = doc.createElement('button');
      launch.className = 'wsa-launch';
      launch.textContent = 'Assist' + (hotkey ? ' [' + hotkey.replace(/^Key/, '') + ']' : '');
      setAttr(launch, 'type', 'button');
      setAttr(launch, 'aria-controls', 'wsa-panel');
      setAttr(launch, 'aria-expanded', 'false');

      const panel = doc.createElement('div');
      panel.className = 'wsa-panel';
      panel.id = 'wsa-panel';
      setAttr(panel, 'role', 'group');
      setAttr(panel, 'aria-label', 'Assist options');
      panel.hidden = true;

      const title = doc.createElement('p');
      title.className = 'wsa-title';
      title.textContent = 'ASSIST OPTIONS';
      panel.appendChild(title);

      const buttons = {};
      for (const k of SETTING_KEYS) {
        const b = doc.createElement('button');
        b.className = 'wsa-toggle';
        setAttr(b, 'type', 'button');
        setAttr(b, 'role', 'switch');
        setAttr(b, 'data-assist', k);
        buttons[k] = b;
        panel.appendChild(b);
        cleanups.push(on(b, 'click', (ev) => {
          set(k, !settings[k]);
          // A mouse click must not leave focus here, or the game's Space/Enter would re-toggle it.
          try { if (ev && ev.detail > 0 && b.blur) b.blur(); } catch (e) { /* ignore */ }
        }));
      }

      const hint = doc.createElement('p');
      hint.className = 'wsa-hint';
      hint.textContent = 'Esc closes' + (hotkey ? ', ' + hotkey.replace(/^Key/, '') + ' toggles' : '') + '. Tab moves between options.';
      panel.appendChild(hint);

      // Keep keys typed inside the bar away from the game (Tab/Space/Enter are game controls).
      const stop = (ev) => {
        if (ev && ev.type === 'keydown' && ev.code === 'Escape') { setPanelOpen(false); }
        try { if (ev && ev.stopPropagation) ev.stopPropagation(); } catch (e) { /* ignore */ }
      };
      cleanups.push(on(wrap, 'keydown', stop));
      cleanups.push(on(wrap, 'keyup', stop));
      cleanups.push(on(launch, 'click', (ev) => {
        setPanelOpen(!panelOpen);
        try { if (!panelOpen && ev && ev.detail > 0 && launch.blur) launch.blur(); } catch (e) { /* ignore */ }
      }));

      wrap.appendChild(panel);
      wrap.appendChild(launch);
      parent.appendChild(wrap);
      uiEls = { wrap, launch, panel, style, buttons };
    } catch (e) { uiEls = null; }
  }

  function onHotkey(ev) {
    if (destroyed || !hotkey || !ev || ev.code !== hotkey || ev.repeat) return;
    if (ev.ctrlKey || ev.altKey || ev.metaKey) return;
    const t = ev.target;
    const tag = t && t.tagName ? String(t.tagName).toUpperCase() : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
    try { if (ev.preventDefault) ev.preventDefault(); } catch (e) { /* ignore */ }
    setPanelOpen(!panelOpen);
  }

  // ---- go ----
  buildUi();
  if (hotkey && win) cleanups.push(on(win, 'keydown', onHotkey, true));
  if (mq && typeof mq.addEventListener === 'function') {
    cleanups.push(on(mq, 'change', (ev) => {
      osReduced = !!(ev && ev.matches);
      if (!explicit.has('reducedMotion') && settings.reducedMotion !== osReduced) {
        settings.reducedMotion = osReduced;
        applyAll();
        emit(['reducedMotion']);
      }
    }));
  }
  panelOpen = !!opts.open;
  applyAll();

  const api = {
    getSettings: snapshot,
    set,
    subscribe,
    getTimeScale: () => (settings.slowMo ? TIME_SCALE_ASSIST : 1),
    isReducedMotion: () => !!settings.reducedMotion,
    getPalette: () => OKABE_ITO.map((p) => p.hex),
    mapColor: (color, o) => mapColor(color, o),
    // extras
    getPaletteSlots: () => OKABE_ITO.map((p) => ({ ...p })),
    nearestSlot: (color, o) => nearestPaletteSlot(color, o),
    themeColor: (color) => (settings.colorblind ? mapColor(color) : color),
    mapTheme,
    getShakeScale: () => (settings.reducedMotion ? 0 : 1),
    getHudScale: () => (settings.largeHud ? HUD_SCALE_LARGE : 1),
    isHighContrast: () => !!settings.highContrast,
    isColorblind: () => !!settings.colorblind,
    refresh: () => { if (!destroyed) applyAll(); },
    setPanelOpen: (open) => { if (!destroyed) setPanelOpen(open); },
    isPanelOpen: () => panelOpen,
    reset() {
      if (destroyed) return snapshot();
      explicit.clear();
      store.del(storageKey);
      const before = snapshot();
      Object.assign(settings, { colorblind: false, highContrast: false, reducedMotion: osReduced, slowMo: false, largeHud: false });
      const changed = SETTING_KEYS.filter((k) => before[k] !== settings[k]);
      applyAll();
      if (changed.length) emit(changed);
      return snapshot();
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      for (const fn of cleanups.splice(0)) safeCall(fn);
      restoreHud();
      if (root) {
        removeClass(root, 'wsa-cb');
        removeClass(root, 'wsa-reduced');
        try { if (root.removeAttribute) root.removeAttribute('data-assist-palette'); } catch (e) { /* ignore */ }
      }
      if (uiEls) { removeNode(uiEls.wrap); removeNode(uiEls.style); uiEls = null; }
      subs.clear();
      try { if (win && win.__WISHSMITH_ASSIST__ === api) delete win.__WISHSMITH_ASSIST__; } catch (e) { /* ignore */ }
    },
  };

  try { if (win) win.__WISHSMITH_ASSIST__ = api; } catch (e) { /* ignore */ }
  return api;
}

export default attachAccessibilityAssist;
