// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/* MIT License - Wishsmith
 * remix_studio.js - Zero-dependency Arcade Interactive Remix Studio drawer.
 * Classic browser script (IIFE) mounting window.WS_REMIX_DRAWER.
 */
(function () {
  'use strict';

  if (window.WS_REMIX_DRAWER && window.WS_REMIX_DRAWER._mounted) return;

  var REMIX_VERSION = 1;
  var MAX_PRESETS_PER_REMIX = 8;
  var MAX_HASH_CHARS = 1024;
  var PRESETS_URL = './remix_presets.json';
  var B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  var B64_REV = (function () {
    var map = Object.create(null);
    for (var i = 0; i < B64.length; i++) map[B64.charAt(i)] = i;
    return map;
  })();

  var ICON_MAP = {
    feather: '\uD83E\uDEB6',
    mini_giant: '\uD83D\uDC1C',
    spring: '\uD83C\uDF00',
    disco_ball: '\uD83E\uDEA9',
    mirror: '\uD83E\uDE9E',
    big_head: '\uD83D\uDDFF',
    moon: '\uD83C\uDF19',
    rocket: '\uD83D\uDE80',
    snail: '\uD83D\uDC0C',
    big_critter: '\uD83E\uDD96',
    trampoline: '\uD83E\uDD98',
    rubber_wall: '\uD83C\uDFC0',
    coin: '\uD83E\uDE99',
    ghost: '\uD83D\uDC7B',
    rainbow: '\uD83C\uDF08',
    chipmunk: '\uD83D\uDC3F\uFE0F',
    stopwatch: '\u23F1\uFE0F',
    cannon: '\uD83D\uDCA5',
    small_box: '\uD83D\uDCE6',
    big_box: '\uD83C\uDFDF\uFE0F',
    swap_arrows: '\uD83D\uDD00',
    confetti: '\uD83C\uDF89',
    crescent: '\u2728',
    anvil: '\u2693'
  };

  var CATEGORY_LABELS = {
    all: 'All',
    physics: 'Physics',
    scale: 'Scale',
    visual: 'Visual',
    rules: 'Rules',
    audio: 'Audio'
  };

  // -------------------------------------------------------------------------
  // UTF-8 + Base64URL Codec (compatible with remix_mutators.mjs)
  // -------------------------------------------------------------------------

  function utf8ToBytes(str) {
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(str);
    }
    var bytes = [];
    for (var i = 0; i < str.length; i++) {
      var code = str.charCodeAt(i);
      if (code < 0x80) {
        bytes.push(code);
      } else if (code < 0x800) {
        bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
      } else if (code >= 0xd800 && code <= 0xdbff && i + 1 < str.length) {
        var next = str.charCodeAt(++i);
        var cp = 0x10000 + (((code & 0x3ff) << 10) | (next & 0x3ff));
        bytes.push(
          0xf0 | (cp >> 18),
          0x80 | ((cp >> 12) & 0x3f),
          0x80 | ((cp >> 6) & 0x3f),
          0x80 | (cp & 0x3f)
        );
      } else {
        bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
      }
    }
    return bytes;
  }

  function bytesToUtf8(bytes) {
    if (typeof TextDecoder !== 'undefined') {
      return new TextDecoder().decode(new Uint8Array(bytes));
    }
    var out = '';
    for (var i = 0; i < bytes.length; i++) {
      var b0 = bytes[i];
      if (b0 < 0x80) {
        out += String.fromCharCode(b0);
      } else if ((b0 & 0xe0) === 0xc0 && i + 1 < bytes.length) {
        out += String.fromCharCode(((b0 & 0x1f) << 6) | (bytes[++i] & 0x3f));
      } else if ((b0 & 0xf0) === 0xe0 && i + 2 < bytes.length) {
        out += String.fromCharCode(
          ((b0 & 0x0f) << 12) | ((bytes[++i] & 0x3f) << 6) | (bytes[++i] & 0x3f)
        );
      } else if ((b0 & 0xf8) === 0xf0 && i + 3 < bytes.length) {
        var cp =
          ((b0 & 0x07) << 18) |
          ((bytes[++i] & 0x3f) << 12) |
          ((bytes[++i] & 0x3f) << 6) |
          (bytes[++i] & 0x3f);
        cp -= 0x10000;
        out += String.fromCharCode(0xd800 + (cp >> 10), 0xdc00 + (cp & 0x3ff));
      } else {
        return null;
      }
    }
    return out;
  }

  function bytesToBase64Url(bytes) {
    var out = '';
    var n = bytes.length;
    for (var i = 0; i < n; i += 3) {
      var b0 = bytes[i];
      var has1 = i + 1 < n;
      var has2 = i + 2 < n;
      var b1 = has1 ? bytes[i + 1] : 0;
      var b2 = has2 ? bytes[i + 2] : 0;
      out += B64.charAt(b0 >> 2);
      out += B64.charAt(((b0 & 3) << 4) | (b1 >> 4));
      if (has1) out += B64.charAt(((b1 & 15) << 2) | (b2 >> 6));
      if (has2) out += B64.charAt(b2 & 63);
    }
    return out;
  }

  function base64UrlToBytes(text) {
    if (typeof text !== 'string' || text.length === 0 || text.length % 4 === 1) return null;
    var out = [];
    var n = text.length;
    for (var i = 0; i < n; i += 4) {
      var c0 = B64_REV[text.charAt(i)];
      var c1 = B64_REV[text.charAt(i + 1)];
      if (c0 === undefined || c1 === undefined) return null;
      var hasC2 = i + 2 < n;
      var hasC3 = i + 3 < n;
      var c2 = hasC2 ? B64_REV[text.charAt(i + 2)] : 0;
      var c3 = hasC3 ? B64_REV[text.charAt(i + 3)] : 0;
      if (c2 === undefined || c3 === undefined) return null;
      out.push((c0 << 2) | (c1 >> 4));
      if (hasC2) out.push(((c1 & 15) << 4) | (c2 >> 2));
      if (hasC3) out.push(((c2 & 3) << 6) | c3);
    }
    if (bytesToBase64Url(out) !== text) return null;
    return out;
  }

  function encodeState(state) {
    var src = state && typeof state === 'object' ? state : { v: REMIX_VERSION, presets: [] };
    var presets = Array.isArray(src.presets) ? src.presets.slice(0, MAX_PRESETS_PER_REMIX) : [];
    var json = '{"v":' + REMIX_VERSION + ',"p":' + JSON.stringify(presets);
    if (typeof src.seed === 'number' && isFinite(src.seed)) {
      json += ',"s":' + String(Math.floor(src.seed));
    }
    if (src.params && typeof src.params === 'object' && !Array.isArray(src.params)) {
      var pKeys = Object.keys(src.params);
      if (pKeys.length) {
        var pairs = [];
        for (var i = 0; i < pKeys.length; i++) {
          pairs.push(JSON.stringify(pKeys[i]) + ':' + JSON.stringify(src.params[pKeys[i]]));
        }
        json += ',"o":{' + pairs.join(',') + '}';
      }
    }
    json += '}';
    var token = bytesToBase64Url(utf8ToBytes(json));
    if (token.length + 3 > MAX_HASH_CHARS) {
      throw new RangeError('remix: encoded state exceeds max hash length');
    }
    return '#r=' + token;
  }

  function decodeHash(hashOrUrl) {
    if (typeof hashOrUrl !== 'string') return { ok: false, error: 'input must be a string' };
    var hashIdx = hashOrUrl.indexOf('#');
    var frag = hashIdx >= 0 ? hashOrUrl.slice(hashIdx + 1) : hashOrUrl;
    var parts = frag.split('&');
    var token = null;
    for (var i = 0; i < parts.length; i++) {
      if (parts[i].slice(0, 2) === 'r=') {
        token = parts[i].slice(2);
        break;
      }
    }
    if (!token) return { ok: false, error: 'no r= parameter' };
    var bytes = base64UrlToBytes(token);
    if (!bytes) return { ok: false, error: 'invalid base64url token' };
    var json = bytesToUtf8(bytes);
    if (json === null) return { ok: false, error: 'invalid utf-8 payload' };
    var raw;
    try {
      raw = JSON.parse(json);
    } catch (e) {
      return { ok: false, error: 'invalid JSON payload' };
    }
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return { ok: false, error: 'payload must be an object' };
    }
    var list = Array.isArray(raw.p) ? raw.p : Array.isArray(raw.presets) ? raw.presets : null;
    if (raw.v !== REMIX_VERSION || !list) {
      return { ok: false, error: 'unsupported remix payload' };
    }
    var out = { v: REMIX_VERSION, presets: list.slice(0, MAX_PRESETS_PER_REMIX) };
    if (typeof raw.s === 'number') out.seed = raw.s;
    if (raw.o && typeof raw.o === 'object') out.params = raw.o;
    return { ok: true, state: out };
  }

  // -------------------------------------------------------------------------
  // State & Catalog
  // -------------------------------------------------------------------------

  var presets = [];
  var presetById = Object.create(null);
  var categories = [];
  var activeCategory = 'all';
  var activePresets = [];
  var currentGameId = '';
  var drawerOpen = false;
  var loadError = '';
  var loadingCatalog = false;
  var statusText = '';
  var statusTimer = null;

  var els = {
    modal: null,
    box: null,
    head: null,
    btns: null,
    iframe: null,
    openTab: null,
    toggleBtn: null,
    drawer: null,
    activeList: null,
    status: null,
    cats: null,
    grid: null,
    applyBtn: null,
    copyBtn: null,
    resetBtn: null
  };

  function resolveGameIdFromDom() {
    if (currentGameId) return currentGameId;
    var candidates = [
      els.iframe ? els.iframe.getAttribute('src') : '',
      els.openTab ? els.openTab.getAttribute('href') : ''
    ];
    for (var i = 0; i < candidates.length; i++) {
      var val = candidates[i] || '';
      var match = val.match(/builds\/web\/([^\/?#]+)\/index\.html/);
      if (match && match[1]) {
        currentGameId = match[1];
        return currentGameId;
      }
    }
    return '';
  }

  function buildGameUrl(gameId, presetIds) {
    if (!gameId) return '';
    var base = '../builds/web/' + gameId + '/index.html';
    if (!presetIds || !presetIds.length) return base;
    return base + encodeState({ v: REMIX_VERSION, presets: presetIds });
  }

  function getRemixUrl() {
    var gid = resolveGameIdFromDom();
    if (!gid) {
      return activePresets.length ? encodeState({ v: REMIX_VERSION, presets: activePresets }) : window.location.href;
    }
    var rel = buildGameUrl(gid, activePresets);
    try {
      return new URL(rel, window.location.href).href;
    } catch (e) {
      return rel;
    }
  }

  function setStatus(msg, ttlMs) {
    statusText = msg || '';
    if (els.status) els.status.textContent = statusText;
    if (statusTimer) {
      clearTimeout(statusTimer);
      statusTimer = null;
    }
    if (statusText && ttlMs !== 0) {
      statusTimer = setTimeout(function () {
        statusText = '';
        if (els.status) els.status.textContent = '';
        statusTimer = null;
      }, ttlMs || 2600);
    }
  }

  function isConflicting(aId, bId) {
    var a = presetById[aId];
    var b = presetById[bId];
    if (!a || !b) return false;
    var ac = Array.isArray(a.conflicts) ? a.conflicts : [];
    var bc = Array.isArray(b.conflicts) ? b.conflicts : [];
    return ac.indexOf(bId) >= 0 || bc.indexOf(aId) >= 0;
  }

  function findActiveConflicts(id) {
    var clashes = [];
    for (var i = 0; i < activePresets.length; i++) {
      if (activePresets[i] !== id && isConflicting(id, activePresets[i])) {
        clashes.push(activePresets[i]);
      }
    }
    return clashes;
  }

  function reloadGameWithActivePresets() {
    var gid = resolveGameIdFromDom();
    if (!gid || !els.iframe) return false;
    var targetUrl = buildGameUrl(gid, activePresets);
    if (els.openTab) {
      els.openTab.setAttribute('href', targetUrl);
      els.openTab.href = targetUrl;
    }

    var prevSrc = els.iframe.getAttribute('src') || '';
    var prevBase = prevSrc.split('#')[0];
    var nextBase = targetUrl.split('#')[0];

    els.iframe.setAttribute('src', targetUrl);
    if (prevBase === nextBase) {
      try {
        if (els.iframe.contentWindow && els.iframe.contentWindow.location) {
          els.iframe.contentWindow.location.hash = targetUrl.indexOf('#') >= 0 ? targetUrl.slice(targetUrl.indexOf('#')) : '';
          els.iframe.contentWindow.location.reload();
        }
      } catch (e) {
        els.iframe.src = 'about:blank';
        setTimeout(function () {
          if (els.iframe) els.iframe.src = targetUrl;
        }, 16);
      }
    }
    return true;
  }

  // -------------------------------------------------------------------------
  // Styles
  // -------------------------------------------------------------------------

  function injectStyles() {
    if (document.getElementById('ws-remix-studio-style')) return;
    var style = document.createElement('style');
    style.id = 'ws-remix-studio-style';
    style.textContent = [
      '#ws-player-modal .pm-box { max-height:calc(100vh - 24px); overflow-y:auto; }',
      '#ws-remix-toggle { display:inline-flex; align-items:center; gap:6px; background:linear-gradient(135deg,rgba(56,189,248,0.18),rgba(168,85,247,0.22)); color:#e0f2fe; border:1px solid rgba(56,189,248,0.55); border-radius:8px; padding:6px 11px; font-size:11.5px; font-weight:800; cursor:pointer; transition:filter .15s, border-color .15s, box-shadow .15s; }',
      '#ws-remix-toggle:hover { filter:brightness(1.15); border-color:#facc15; color:#fef08a; }',
      '#ws-remix-toggle.is-open { border-color:#38bdf8; box-shadow:0 0 0 2px rgba(56,189,248,0.24); }',
      '#ws-remix-toggle.has-active { background:linear-gradient(135deg,rgba(14,165,233,0.34),rgba(168,85,247,0.38)); border-color:#facc15; color:#fef08a; }',
      '#ws-remix-toggle .ws-rmx-count { background:#facc15; color:#0f172a; border-radius:999px; padding:1px 6px; font-size:10px; font-weight:900; line-height:1.3; }',
      '#ws-remix-drawer { background:linear-gradient(180deg,#0f172a,#090f1d); border-bottom:1px solid #1e293b; padding:12px 16px 14px; color:#f8fafc; }',
      '#ws-remix-drawer[hidden] { display:none; }',
      '.ws-rmx-bar { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:10px; margin-bottom:10px; }',
      '.ws-rmx-bar-left { display:flex; flex-wrap:wrap; align-items:center; gap:8px; min-width:0; flex:1; }',
      '.ws-rmx-heading { font-size:13px; font-weight:800; color:#fef08a; letter-spacing:0.01em; white-space:nowrap; }',
      '.ws-rmx-active-list { display:flex; flex-wrap:wrap; align-items:center; gap:5px; }',
      '.ws-rmx-empty { font-size:11.5px; color:#94a3b8; }',
      '.ws-rmx-pill { display:inline-flex; align-items:center; gap:5px; background:rgba(56,189,248,0.18); color:#7dd3fc; border:1px solid rgba(56,189,248,0.45); border-radius:999px; padding:3px 9px; font-size:11px; font-weight:700; cursor:pointer; }',
      '.ws-rmx-pill:hover { background:rgba(248,113,113,0.2); border-color:#f87171; color:#fecaca; }',
      '.ws-rmx-status { font-size:11px; color:#facc15; font-weight:600; min-height:14px; }',
      '.ws-rmx-actions { display:flex; flex-wrap:wrap; gap:6px; align-items:center; }',
      '.ws-rmx-act { background:#1e293b; color:#e2e8f0; border:1px solid #334155; border-radius:7px; padding:5px 10px; font-size:11px; font-weight:700; cursor:pointer; transition:border-color .15s, color .15s, background .15s; }',
      '.ws-rmx-act:hover { border-color:#38bdf8; color:#7dd3fc; }',
      '.ws-rmx-act.primary { background:rgba(34,197,94,0.2); color:#86efac; border-color:rgba(34,197,94,0.55); }',
      '.ws-rmx-act.primary:hover { background:rgba(34,197,94,0.3); color:#bbf7d0; border-color:#4ade80; }',
      '.ws-rmx-act.danger:hover { border-color:#f87171; color:#fecaca; }',
      '.ws-rmx-cats { display:flex; flex-wrap:wrap; gap:6px; margin-bottom:10px; }',
      '.ws-rmx-cat { background:#111827; color:#94a3b8; border:1px solid #1f2937; border-radius:999px; padding:4px 11px; font-size:11px; font-weight:700; cursor:pointer; }',
      '.ws-rmx-cat:hover, .ws-rmx-cat.active { background:rgba(56,189,248,0.18); color:#38bdf8; border-color:#38bdf8; }',
      '.ws-rmx-grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(176px, 1fr)); gap:8px; max-height:216px; overflow-y:auto; padding-right:2px; }',
      '.ws-rmx-card { text-align:left; background:#111827; border:1px solid #1f2937; border-radius:10px; padding:8px 10px; color:#e2e8f0; cursor:pointer; display:flex; flex-direction:column; gap:3px; transition:transform .12s, border-color .15s, background .15s; }',
      '.ws-rmx-card:hover { transform:translateY(-1px); border-color:rgba(56,189,248,0.65); background:#162033; }',
      '.ws-rmx-card.is-active { background:linear-gradient(135deg,rgba(14,165,233,0.22),rgba(168,85,247,0.2)); border-color:#38bdf8; box-shadow:inset 0 0 0 1px rgba(56,189,248,0.35); }',
      '.ws-rmx-card.is-conflict { border-style:dashed; border-color:rgba(250,204,21,0.45); opacity:0.86; }',
      '.ws-rmx-card-top { display:flex; align-items:center; justify-content:space-between; gap:6px; }',
      '.ws-rmx-card-name { font-size:12px; font-weight:800; color:#f8fafc; display:flex; align-items:center; gap:5px; }',
      '.ws-rmx-card.is-active .ws-rmx-card-name { color:#fef08a; }',
      '.ws-rmx-card-cat { font-size:9.5px; text-transform:uppercase; font-weight:800; letter-spacing:0.04em; color:#38bdf8; background:rgba(56,189,248,0.12); padding:2px 6px; border-radius:999px; }',
      '.ws-rmx-card-desc { font-size:10.5px; color:#94a3b8; line-height:1.35; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }',
      '.ws-rmx-msg { font-size:12px; color:#94a3b8; padding:12px 4px; }'
    ].join('\n');
    document.head.appendChild(style);
  }

  // -------------------------------------------------------------------------
  // Rendering
  // -------------------------------------------------------------------------

  function renderToggleButton() {
    if (!els.toggleBtn) return;
    els.toggleBtn.textContent = '';
    var label = document.createTextNode('\uD83C\uDF9B\uFE0F Remix Studio');
    els.toggleBtn.appendChild(label);
    if (activePresets.length > 0) {
      var badge = document.createElement('span');
      badge.className = 'ws-rmx-count';
      badge.textContent = String(activePresets.length);
      els.toggleBtn.appendChild(badge);
    }
    els.toggleBtn.classList.toggle('is-open', drawerOpen);
    els.toggleBtn.classList.toggle('has-active', activePresets.length > 0);
    els.toggleBtn.setAttribute('aria-expanded', drawerOpen ? 'true' : 'false');
  }

  function renderActiveList() {
    if (!els.activeList) return;
    els.activeList.textContent = '';
    if (!activePresets.length) {
      var empty = document.createElement('span');
      empty.className = 'ws-rmx-empty';
      empty.textContent = 'Classic mode (no mutators active)';
      els.activeList.appendChild(empty);
      return;
    }
    for (var i = 0; i < activePresets.length; i++) {
      (function (id) {
        var preset = presetById[id];
        var pill = document.createElement('button');
        pill.type = 'button';
        pill.className = 'ws-rmx-pill';
        pill.title = 'Click to remove ' + (preset ? preset.name : id);
        var icon = preset && ICON_MAP[preset.icon] ? ICON_MAP[preset.icon] + ' ' : '';
        pill.textContent = icon + (preset ? preset.name : id) + ' \u00D7';
        pill.addEventListener('click', function () {
          togglePreset(id);
        });
        els.activeList.appendChild(pill);
      })(activePresets[i]);
    }
  }

  function renderCategories() {
    if (!els.cats) return;
    els.cats.textContent = '';

    var counts = Object.create(null);
    for (var i = 0; i < presets.length; i++) {
      var cat = presets[i].category || 'other';
      counts[cat] = (counts[cat] || 0) + 1;
    }

    var list = ['all'].concat(categories);
    for (var j = 0; j < list.length; j++) {
      (function (catKey) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ws-rmx-cat' + (activeCategory === catKey ? ' active' : '');
        btn.setAttribute('role', 'tab');
        btn.setAttribute('aria-selected', activeCategory === catKey ? 'true' : 'false');
        var label = CATEGORY_LABELS[catKey] || (catKey.charAt(0).toUpperCase() + catKey.slice(1));
        var cnt = catKey === 'all' ? presets.length : (counts[catKey] || 0);
        btn.textContent = label + ' (' + cnt + ')';
        btn.addEventListener('click', function () {
          activeCategory = catKey;
          renderCategories();
          renderGrid();
        });
        els.cats.appendChild(btn);
      })(list[j]);
    }
  }

  function renderGrid() {
    if (!els.grid) return;
    els.grid.textContent = '';

    if (loadingCatalog) {
      var loadingEl = document.createElement('div');
      loadingEl.className = 'ws-rmx-msg';
      loadingEl.textContent = 'Loading remix mutators...';
      els.grid.appendChild(loadingEl);
      return;
    }

    if (loadError) {
      var errEl = document.createElement('div');
      errEl.className = 'ws-rmx-msg';
      errEl.textContent = loadError;
      els.grid.appendChild(errEl);
      return;
    }

    var filtered = [];
    for (var i = 0; i < presets.length; i++) {
      if (activeCategory === 'all' || presets[i].category === activeCategory) {
        filtered.push(presets[i]);
      }
    }

    for (var j = 0; j < filtered.length; j++) {
      (function (p) {
        var isActive = activePresets.indexOf(p.id) >= 0;
        var clashes = isActive ? [] : findActiveConflicts(p.id);
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ws-rmx-card' + (isActive ? ' is-active' : '') + (clashes.length ? ' is-conflict' : '');
        btn.setAttribute('data-preset-id', p.id);
        btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
        if (clashes.length) {
          var names = clashes.map(function (cid) {
            return presetById[cid] ? presetById[cid].name : cid;
          });
          btn.title = p.description + ' (Replaces: ' + names.join(', ') + ')';
        } else {
          btn.title = p.description || p.name;
        }

        var top = document.createElement('div');
        top.className = 'ws-rmx-card-top';

        var nameSpan = document.createElement('span');
        nameSpan.className = 'ws-rmx-card-name';
        var icon = ICON_MAP[p.icon] || '\uD83C\uDF9B\uFE0F';
        nameSpan.textContent = (isActive ? '\u2713 ' : '') + icon + ' ' + p.name;

        var catSpan = document.createElement('span');
        catSpan.className = 'ws-rmx-card-cat';
        catSpan.textContent = p.category || 'remix';

        top.appendChild(nameSpan);
        top.appendChild(catSpan);

        var desc = document.createElement('div');
        desc.className = 'ws-rmx-card-desc';
        desc.textContent = p.description || '';

        btn.appendChild(top);
        btn.appendChild(desc);

        btn.addEventListener('click', function () {
          togglePreset(p.id);
        });

        els.grid.appendChild(btn);
      })(filtered[j]);
    }
  }

  function renderAll() {
    if (els.drawer) els.drawer.hidden = !drawerOpen;
    renderToggleButton();
    renderActiveList();
    renderCategories();
    renderGrid();
  }

  // -------------------------------------------------------------------------
  // Actions
  // -------------------------------------------------------------------------

  function togglePreset(id) {
    var preset = presetById[id];
    if (!preset) return;

    var idx = activePresets.indexOf(id);
    if (idx >= 0) {
      activePresets.splice(idx, 1);
      setStatus('Removed ' + preset.name);
    } else {
      var clashes = findActiveConflicts(id);
      if (clashes.length) {
        activePresets = activePresets.filter(function (aid) {
          return clashes.indexOf(aid) < 0;
        });
        var clashNames = clashes.map(function (cid) {
          return presetById[cid] ? presetById[cid].name : cid;
        });
        setStatus('Swapped ' + clashNames.join(', ') + ' \u2192 ' + preset.name);
      } else if (activePresets.length >= MAX_PRESETS_PER_REMIX) {
        setStatus('Max ' + MAX_PRESETS_PER_REMIX + ' mutators active at once');
        return;
      } else {
        setStatus('Activated ' + preset.name);
      }
      activePresets.push(id);
    }

    renderAll();
    reloadGameWithActivePresets();
  }

  function setActivePresets(ids, opts) {
    var list = Array.isArray(ids) ? ids : [];
    var next = [];
    for (var i = 0; i < list.length && next.length < MAX_PRESETS_PER_REMIX; i++) {
      var id = list[i];
      if (!presetById[id] || next.indexOf(id) >= 0) continue;
      var clash = false;
      for (var j = 0; j < next.length; j++) {
        if (isConflicting(id, next[j])) {
          clash = true;
          break;
        }
      }
      if (!clash) next.push(id);
    }
    activePresets = next;
    renderAll();
    if (!opts || opts.reload !== false) {
      reloadGameWithActivePresets();
    }
    return activePresets.slice();
  }

  function resetMutators(opts) {
    activePresets = [];
    setStatus('Reset to Classic mode');
    renderAll();
    if (!opts || opts.reload !== false) {
      reloadGameWithActivePresets();
    }
  }

  function applyAndReload() {
    renderAll();
    if (reloadGameWithActivePresets()) {
      setStatus(activePresets.length ? 'Applied ' + activePresets.length + ' mutator(s)' : 'Reloaded Classic mode');
    }
  }

  function copyRemixUrl() {
    var url = getRemixUrl();
    var onSuccess = function () {
      if (els.copyBtn) {
        els.copyBtn.textContent = 'Copied!';
        setTimeout(function () {
          if (els.copyBtn) els.copyBtn.textContent = 'Copy Remix URL';
        }, 1400);
      }
      setStatus('Remix URL copied');
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(onSuccess, function () {
        fallbackCopyText(url, onSuccess);
      });
    } else {
      fallbackCopyText(url, onSuccess);
    }
  }

  function fallbackCopyText(text, done) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      if (done) done();
    } catch (e) {
      setStatus('Copy failed');
    }
  }

  function openDrawer() {
    drawerOpen = true;
    renderAll();
  }

  function closeDrawer() {
    drawerOpen = false;
    renderAll();
  }

  function toggleDrawer() {
    drawerOpen = !drawerOpen;
    renderAll();
  }

  // -------------------------------------------------------------------------
  // Catalog Fetch
  // -------------------------------------------------------------------------

  function loadCatalog() {
    if (typeof fetch !== 'function') {
      loadError = 'Fetch API unavailable in this browser.';
      renderAll();
      return Promise.resolve([]);
    }
    loadingCatalog = true;
    loadError = '';
    renderAll();

    return fetch(PRESETS_URL)
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        var list = Array.isArray(data) ? data : (data && Array.isArray(data.presets) ? data.presets : []);
        presets = list;
        presetById = Object.create(null);
        for (var i = 0; i < presets.length; i++) {
          presetById[presets[i].id] = presets[i];
        }
        if (data && Array.isArray(data.categories) && data.categories.length) {
          categories = data.categories.slice();
        } else {
          var seen = Object.create(null);
          categories = [];
          for (var j = 0; j < presets.length; j++) {
            var c = presets[j].category;
            if (c && !seen[c]) {
              seen[c] = true;
              categories.push(c);
            }
          }
        }
        loadingCatalog = false;
        loadError = '';
        renderAll();
        return presets.slice();
      })
      .catch(function (err) {
        loadingCatalog = false;
        loadError = 'Could not load ./remix_presets.json (' + (err && err.message ? err.message : 'fetch error') + ')';
        renderAll();
        return [];
      });
  }

  // -------------------------------------------------------------------------
  // DOM Mount + openGame / closeGame Hooks
  // -------------------------------------------------------------------------

  function buildDrawerDom() {
    var drawer = document.createElement('section');
    drawer.id = 'ws-remix-drawer';
    drawer.setAttribute('aria-label', 'Remix Studio');
    drawer.hidden = !drawerOpen;

    var bar = document.createElement('div');
    bar.className = 'ws-rmx-bar';

    var barLeft = document.createElement('div');
    barLeft.className = 'ws-rmx-bar-left';

    var heading = document.createElement('span');
    heading.className = 'ws-rmx-heading';
    heading.textContent = '\uD83C\uDF9B\uFE0F Remix Studio';

    var activeList = document.createElement('div');
    activeList.id = 'ws-rmx-active-list';
    activeList.className = 'ws-rmx-active-list';

    var status = document.createElement('span');
    status.id = 'ws-rmx-status';
    status.className = 'ws-rmx-status';

    barLeft.appendChild(heading);
    barLeft.appendChild(activeList);
    barLeft.appendChild(status);

    var actions = document.createElement('div');
    actions.className = 'ws-rmx-actions';

    var applyBtn = document.createElement('button');
    applyBtn.type = 'button';
    applyBtn.id = 'ws-rmx-apply';
    applyBtn.className = 'ws-rmx-act primary';
    applyBtn.textContent = 'Apply & Reload';
    applyBtn.addEventListener('click', applyAndReload);

    var copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.id = 'ws-rmx-copy';
    copyBtn.className = 'ws-rmx-act';
    copyBtn.textContent = 'Copy Remix URL';
    copyBtn.addEventListener('click', copyRemixUrl);

    var resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.id = 'ws-rmx-reset';
    resetBtn.className = 'ws-rmx-act danger';
    resetBtn.textContent = 'Reset Mutators';
    resetBtn.addEventListener('click', function () {
      resetMutators({ reload: true });
    });

    actions.appendChild(applyBtn);
    actions.appendChild(copyBtn);
    actions.appendChild(resetBtn);

    bar.appendChild(barLeft);
    bar.appendChild(actions);

    var cats = document.createElement('div');
    cats.id = 'ws-rmx-cats';
    cats.className = 'ws-rmx-cats';
    cats.setAttribute('role', 'tablist');

    var grid = document.createElement('div');
    grid.id = 'ws-rmx-grid';
    grid.className = 'ws-rmx-grid';

    drawer.appendChild(bar);
    drawer.appendChild(cats);
    drawer.appendChild(grid);

    els.drawer = drawer;
    els.activeList = activeList;
    els.status = status;
    els.cats = cats;
    els.grid = grid;
    els.applyBtn = applyBtn;
    els.copyBtn = copyBtn;
    els.resetBtn = resetBtn;

    return drawer;
  }

  function wrapWindowGameHandlers() {
    if (typeof window.openGame === 'function' && !window.openGame._wsRemixWrapped) {
      var origOpen = window.openGame;
      var wrappedOpen = function (id) {
        var switchingGame = currentGameId !== id;
        currentGameId = id || '';
        if (switchingGame && activePresets.length) {
          activePresets = [];
          setStatus('');
        }
        var res = origOpen.apply(this, arguments);
        renderAll();
        return res;
      };
      wrappedOpen._wsRemixWrapped = true;
      window.openGame = wrappedOpen;
    }

    if (typeof window.closeGame === 'function' && !window.closeGame._wsRemixWrapped) {
      var origClose = window.closeGame;
      var wrappedClose = function () {
        var res = origClose.apply(this, arguments);
        drawerOpen = false;
        activePresets = [];
        currentGameId = '';
        setStatus('');
        renderAll();
        return res;
      };
      wrappedClose._wsRemixWrapped = true;
      window.closeGame = wrappedClose;
    }
  }

  function mount() {
    var modal = document.getElementById('ws-player-modal');
    if (!modal) return false;
    var box = modal.querySelector('.pm-box');
    var head = modal.querySelector('.pm-head');
    var btns = modal.querySelector('.pm-btns');
    if (!box || !head || !btns) return false;

    injectStyles();

    els.modal = modal;
    els.box = box;
    els.head = head;
    els.btns = btns;
    els.iframe = document.getElementById('pm-iframe');
    els.openTab = document.getElementById('pm-open-tab');

    if (!document.getElementById('ws-remix-toggle')) {
      var toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.id = 'ws-remix-toggle';
      toggleBtn.addEventListener('click', toggleDrawer);
      btns.insertBefore(toggleBtn, btns.firstChild);
      els.toggleBtn = toggleBtn;
    } else {
      els.toggleBtn = document.getElementById('ws-remix-toggle');
    }

    if (!document.getElementById('ws-remix-drawer')) {
      head.insertAdjacentElement('afterend', buildDrawerDom());
    }

    wrapWindowGameHandlers();
    renderAll();
    return true;
  }

  var catalogPromise = null;

  function boot() {
    mount();
    wrapWindowGameHandlers();
    if (!catalogPromise) {
      catalogPromise = loadCatalog();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  window.WS_REMIX_DRAWER = {
    version: '1.0.0',
    _mounted: true,
    get ready() {
      return catalogPromise || Promise.resolve([]);
    },
    getPresets: function () {
      return presets.slice();
    },
    getActivePresets: function () {
      return activePresets.slice();
    },
    setActivePresets: setActivePresets,
    togglePreset: togglePreset,
    reset: resetMutators,
    apply: applyAndReload,
    open: openDrawer,
    close: closeDrawer,
    toggle: toggleDrawer,
    isOpen: function () {
      return drawerOpen;
    },
    encodeState: encodeState,
    decodeHash: decodeHash,
    buildGameUrl: buildGameUrl,
    getRemixUrl: getRemixUrl,
    reloadCatalog: loadCatalog
  };
})();
