// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/*
 * Wishsmith Arcade — Hub Accessibility & Daily Challenge Bar
 * Clean-room MIT browser script (zero dependencies, zero external URLs).
 */
(function (global) {
  'use strict';

  if (global.WS_ACCESSIBILITY_BAR && global.WS_ACCESSIBILITY_BAR._mounted) {
    return;
  }

  var PREFS_KEY = 'ws_a11y_prefs_v1';
  var STREAK_KEY = 'ws_daily_streak_v1';
  var STYLE_ID = 'ws-a11y-style';
  var BAR_ID = 'ws-a11y-bar';

  var TOGGLE_SPECS = [
    {
      key: 'colorblind',
      label: 'Colorblind Palette',
      className: 'ws-a11y-colorblind',
      icon: '\uD83C\uDFA8'
    },
    {
      key: 'highContrast',
      label: 'High Contrast',
      className: 'ws-a11y-high-contrast',
      icon: '\u25D0'
    },
    {
      key: 'reducedMotion',
      label: 'Reduced Motion',
      className: 'ws-a11y-reduced-motion',
      icon: '\u23F8'
    },
    {
      key: 'largeText',
      label: 'Large Text',
      className: 'ws-a11y-large-text',
      icon: '\uD83D\uDD24'
    }
  ];

  var DEFAULT_PREFS = {
    colorblind: false,
    highContrast: false,
    reducedMotion: false,
    largeText: false
  };

  var state = {
    initialized: false,
    prefs: {
      colorblind: false,
      highContrast: false,
      reducedMotion: false,
      largeText: false
    },
    daily: null
  };

  var refs = {
    bar: null,
    dateEl: null,
    titleEl: null,
    streakEl: null,
    playBtn: null,
    toggleBtns: Object.create(null)
  };

  function safeStorageGet(key) {
    try {
      if (global.localStorage && typeof global.localStorage.getItem === 'function') {
        return global.localStorage.getItem(key);
      }
    } catch (_) {}
    return null;
  }

  function safeStorageSet(key, val) {
    try {
      if (global.localStorage && typeof global.localStorage.setItem === 'function') {
        global.localStorage.setItem(key, val);
        return true;
      }
    } catch (_) {}
    return false;
  }

  function getGames() {
    try {
      if (typeof GAMES !== 'undefined' && Array.isArray(GAMES)) return GAMES;
    } catch (_) {}
    return Array.isArray(global.GAMES) ? global.GAMES : [];
  }

  function getCoopIds() {
    try {
      if (typeof COOP_IDS !== 'undefined' && Array.isArray(COOP_IDS)) return COOP_IDS;
    } catch (_) {}
    return Array.isArray(global.COOP_IDS) ? global.COOP_IDS : [];
  }

  function formatTitleFromId(id) {
    return String(id || '')
      .replace(/_/g, ' ')
      .replace(/\b[a-z]/g, function (c) { return c.toUpperCase(); });
  }

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function getUtcDateString(dateInput) {
    if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
      return dateInput;
    }
    var d = dateInput instanceof Date ? dateInput : new Date();
    if (isNaN(d.getTime())) d = new Date();
    return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate());
  }

  function previousUtcDateString(dateStr) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(getUtcDateString(dateStr));
    if (!m) return '';
    var ts = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) - 86400000;
    return getUtcDateString(new Date(ts));
  }

  function imul32(a, b) {
    if (typeof Math.imul === 'function') return Math.imul(a, b);
    var ah = (a >>> 16) & 0xffff;
    var al = a & 0xffff;
    var bh = (b >>> 16) & 0xffff;
    var bl = b & 0xffff;
    return ((al * bl) + (((ah * bl + al * bh) << 16) >>> 0)) | 0;
  }

  function hashString32(str) {
    var s = String(str || '');
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = imul32(h, 16777619);
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = imul32(a ^ (a >>> 15), 1 | a);
      t = (t + imul32(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function buildCandidatePool() {
    var games = getGames();
    var gameMap = Object.create(null);
    for (var i = 0; i < games.length; i++) {
      if (games[i] && games[i].id) {
        gameMap[games[i].id] = games[i];
      }
    }

    var coopIds = getCoopIds();
    var pool = [];
    var seen = Object.create(null);

    for (var c = 0; c < coopIds.length; c++) {
      var cid = coopIds[c];
      if (!cid || seen[cid]) continue;
      seen[cid] = true;
      if (gameMap[cid]) {
        pool.push(gameMap[cid]);
      } else if (games.length === 0) {
        pool.push({ id: cid, title: formatTitleFromId(cid), genre: 'co_op' });
      }
    }

    if (pool.length === 0 && games.length > 0) {
      for (var g = 0; g < games.length; g++) {
        if (games[g] && games[g].id && !seen[games[g].id]) {
          seen[games[g].id] = true;
          pool.push(games[g]);
        }
      }
    }

    return pool;
  }

  function getDailyChallenge(dateInput) {
    var dateStr = getUtcDateString(dateInput);
    var pool = buildCandidatePool();
    if (pool.length === 0) return null;

    var seed = hashString32('ws-daily-challenge:' + dateStr);
    var rng = mulberry32(seed);
    var index = Math.floor(rng() * pool.length);
    var game = pool[index];

    return {
      date: dateStr,
      seed: seed,
      index: index,
      poolSize: pool.length,
      id: game.id,
      title: game.title || formatTitleFromId(game.id),
      genre: game.genre || '',
      game: game
    };
  }

  function readStreakRaw() {
    var raw = safeStorageGet(STREAK_KEY);
    if (!raw) return { count: 0, lastDate: '' };
    try {
      var parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        var count = Number(parsed.count);
        var lastDate = typeof parsed.lastDate === 'string' ? parsed.lastDate : '';
        return {
          count: isFinite(count) && count > 0 ? Math.floor(count) : 0,
          lastDate: /^\d{4}-\d{2}-\d{2}$/.test(lastDate) ? lastDate : ''
        };
      }
    } catch (_) {}
    return { count: 0, lastDate: '' };
  }

  function getStreak(dateInput) {
    var today = getUtcDateString(dateInput);
    var yesterday = previousUtcDateString(today);
    var raw = readStreakRaw();
    var playedToday = raw.lastDate === today;
    var activeCount = (raw.lastDate === today || raw.lastDate === yesterday) ? raw.count : 0;
    return {
      count: activeCount,
      lastDate: raw.lastDate,
      playedToday: playedToday,
      today: today
    };
  }

  function recordPlay(dateInput) {
    var today = getUtcDateString(dateInput);
    var yesterday = previousUtcDateString(today);
    var raw = readStreakRaw();
    var nextCount;

    if (raw.lastDate === today) {
      nextCount = Math.max(1, raw.count);
    } else if (raw.lastDate === yesterday) {
      nextCount = Math.max(0, raw.count) + 1;
    } else {
      nextCount = 1;
    }

    safeStorageSet(STREAK_KEY, JSON.stringify({
      count: nextCount,
      lastDate: today
    }));

    syncDailyUi(today);
    return getStreak(today);
  }

  function loadPrefs() {
    var next = {
      colorblind: DEFAULT_PREFS.colorblind,
      highContrast: DEFAULT_PREFS.highContrast,
      reducedMotion: DEFAULT_PREFS.reducedMotion,
      largeText: DEFAULT_PREFS.largeText
    };
    var raw = safeStorageGet(PREFS_KEY);
    if (raw) {
      try {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          for (var i = 0; i < TOGGLE_SPECS.length; i++) {
            var k = TOGGLE_SPECS[i].key;
            if (typeof parsed[k] === 'boolean') {
              next[k] = parsed[k];
            }
          }
        }
      } catch (_) {}
    }
    state.prefs = next;
    return next;
  }

  function savePrefs() {
    safeStorageSet(PREFS_KEY, JSON.stringify(state.prefs));
  }

  function applyPrefs() {
    var root = document.documentElement;
    for (var i = 0; i < TOGGLE_SPECS.length; i++) {
      var spec = TOGGLE_SPECS[i];
      var on = !!state.prefs[spec.key];
      if (root && root.classList) {
        if (on) root.classList.add(spec.className);
        else root.classList.remove(spec.className);
      }
      var btn = refs.toggleBtns[spec.key];
      if (btn) {
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        if (btn.classList) {
          if (on) btn.classList.add('is-on');
          else btn.classList.remove('is-on');
        }
      }
    }
  }

  function setPref(key, value) {
    if (!Object.prototype.hasOwnProperty.call(DEFAULT_PREFS, key)) return false;
    state.prefs[key] = !!value;
    savePrefs();
    applyPrefs();
    return state.prefs[key];
  }

  function togglePref(key) {
    if (!Object.prototype.hasOwnProperty.call(DEFAULT_PREFS, key)) return false;
    return setPref(key, !state.prefs[key]);
  }

  function resetPrefs() {
    for (var i = 0; i < TOGGLE_SPECS.length; i++) {
      state.prefs[TOGGLE_SPECS[i].key] = false;
    }
    savePrefs();
    applyPrefs();
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '#' + BAR_ID + '{max-width:1360px;margin:0 auto 16px;padding:11px 16px;background:linear-gradient(135deg,rgba(15,23,42,0.96),rgba(17,24,39,0.96));border:1px solid rgba(56,189,248,0.36);border-radius:14px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;box-shadow:0 10px 24px rgba(2,6,23,0.42);}',
      '.ws-a11y-daily{display:flex;flex-wrap:wrap;align-items:center;gap:10px;}',
      '.ws-a11y-date{font-size:11px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;padding:4px 10px;border-radius:999px;background:rgba(56,189,248,0.16);color:#7dd3fc;border:1px solid rgba(56,189,248,0.45);}',
      '.ws-a11y-daily-title{font-size:14px;font-weight:800;color:#fef08a;}',
      '.ws-a11y-streak{font-size:11.5px;font-weight:700;padding:4px 10px;border-radius:999px;background:rgba(250,204,21,0.14);color:#fde047;border:1px solid rgba(250,204,21,0.38);}',
      '.ws-a11y-streak.done{background:rgba(34,197,94,0.18);color:#86efac;border-color:rgba(34,197,94,0.5);}',
      '.ws-a11y-play{border:1px solid rgba(250,204,21,0.55);border-radius:10px;padding:7px 13px;font-size:12.5px;font-weight:800;cursor:pointer;background:linear-gradient(90deg,#0284c7,#6366f1);color:#ffffff;transition:transform .12s,filter .12s;}',
      '.ws-a11y-play:hover{transform:translateY(-1px);filter:brightness(1.1);}',
      '.ws-a11y-play:disabled{opacity:0.55;cursor:not-allowed;transform:none;}',
      '.ws-a11y-toggles{display:flex;flex-wrap:wrap;align-items:center;gap:7px;}',
      '.ws-a11y-toggle{border-radius:999px;padding:6px 12px;font-size:12px;font-weight:700;cursor:pointer;background:#111827;color:#cbd5e1;border:1px solid #334155;transition:transform .12s,border-color .12s,background-color .12s,color .12s;}',
      '.ws-a11y-toggle:hover{border-color:#38bdf8;color:#f8fafc;}',
      '.ws-a11y-toggle.is-on{background:rgba(56,189,248,0.24);color:#fef08a;border-color:#38bdf8;box-shadow:0 0 0 1px rgba(56,189,248,0.28);}',
      '.ws-a11y-toggle:focus-visible,.ws-a11y-play:focus-visible{outline:2px solid #facc15;outline-offset:2px;}',

      /* Colorblind Palette (Okabe-Ito friendly high-clarity contrast + pill outlines) */
      'html.ws-a11y-colorblind{--accent:#56B4E9;--gold:#E69F00;--ok:#009E73;}',
      'html.ws-a11y-colorblind .card .shot img,html.ws-a11y-colorblind .coop-card img,html.ws-a11y-colorblind .hero-gif{filter:contrast(1.08) saturate(1.1);}',
      'html.ws-a11y-colorblind .pill{background:rgba(0,158,115,0.2);color:#56B4E9;border:2px solid #009E73;}',
      'html.ws-a11y-colorblind .pill.pad-on{background:rgba(0,114,178,0.28);color:#F0E442;border:2px solid #56B4E9;}',
      'html.ws-a11y-colorblind .badge{background:rgba(0,114,178,0.24);color:#56B4E9;border:1.5px solid #56B4E9;}',
      'html.ws-a11y-colorblind .qa{color:#009E73;border:1.5px solid #009E73;border-radius:999px;padding:2px 7px;}',
      'html.ws-a11y-colorblind .coop-card .w8{background:rgba(230,159,0,0.22);color:#F0E442;border:1.5px solid #E69F00;}',
      'html.ws-a11y-colorblind .coop-card .w10{background:rgba(0,158,115,0.22);color:#56B4E9;border:1.5px solid #009E73;}',
      'html.ws-a11y-colorblind .tab.active,html.ws-a11y-colorblind .tab:hover{background:rgba(0,114,178,0.28);color:#F0E442;border-color:#56B4E9;}',
      'html.ws-a11y-colorblind .ws-a11y-date{background:rgba(0,114,178,0.28);color:#56B4E9;border:2px solid #56B4E9;}',
      'html.ws-a11y-colorblind .ws-a11y-streak{background:rgba(230,159,0,0.2);color:#F0E442;border:2px solid #E69F00;}',
      'html.ws-a11y-colorblind .ws-a11y-streak.done{background:rgba(0,158,115,0.25);color:#F0E442;border:2px solid #009E73;}',
      'html.ws-a11y-colorblind .ws-a11y-play{background:linear-gradient(90deg,#0072B2,#009E73);border:2px solid #F0E442;color:#ffffff;}',
      'html.ws-a11y-colorblind .ws-a11y-toggle.is-on{background:rgba(0,114,178,0.34);color:#F0E442;border:2px solid #56B4E9;}',

      /* High Contrast */
      'html.ws-a11y-high-contrast{--bg:#000000;--card:#050505;--border:#ffffff;--text:#ffffff;--muted:#e2e8f0;--accent:#38bdf8;--gold:#fde047;--ok:#4ade80;}',
      'html.ws-a11y-high-contrast body{background:#000000;color:#ffffff;}',
      'html.ws-a11y-high-contrast #' + BAR_ID + ',html.ws-a11y-high-contrast .coop-hero,html.ws-a11y-high-contrast .card,html.ws-a11y-high-contrast .coop-card,html.ws-a11y-high-contrast .ws-party-bar,html.ws-a11y-high-contrast .pm-box{background:#000000 !important;border:2px solid #ffffff !important;box-shadow:none !important;}',
      'html.ws-a11y-high-contrast .sub,html.ws-a11y-high-contrast p,html.ws-a11y-high-contrast .coop-top p,html.ws-a11y-high-contrast .pm-meta{color:#f8fafc;}',
      'html.ws-a11y-high-contrast button,html.ws-a11y-high-contrast a.embed-btn,html.ws-a11y-high-contrast a.mini-open,html.ws-a11y-high-contrast input{border:2px solid #ffffff !important;}',
      'html.ws-a11y-high-contrast .ws-a11y-toggle.is-on{background:#fde047;color:#000000;border-color:#ffffff !important;}',
      'html.ws-a11y-high-contrast :focus-visible{outline:3px solid #fde047 !important;outline-offset:2px;}',

      /* Reduced Motion */
      'html.ws-a11y-reduced-motion *,html.ws-a11y-reduced-motion *::before,html.ws-a11y-reduced-motion *::after{transition:none !important;animation:none !important;scroll-behavior:auto !important;}',
      'html.ws-a11y-reduced-motion .card:hover,html.ws-a11y-reduced-motion .coop-card:hover,html.ws-a11y-reduced-motion .ws-pb-btn:hover,html.ws-a11y-reduced-motion .ws-a11y-play:hover,html.ws-a11y-reduced-motion .ws-a11y-toggle:hover{transform:none !important;}',

      /* Large Text */
      'html.ws-a11y-large-text{font-size:112%;}',
      'html.ws-a11y-large-text body{font-size:1.12rem;}',
      'html.ws-a11y-large-text .sub,html.ws-a11y-large-text .coop-top p,html.ws-a11y-large-text .card p,html.ws-a11y-large-text .tab,html.ws-a11y-large-text .pill,html.ws-a11y-large-text .play-btn,html.ws-a11y-large-text .embed-btn,html.ws-a11y-large-text .mini-play,html.ws-a11y-large-text .mini-open,html.ws-a11y-large-text .ws-a11y-toggle,html.ws-a11y-large-text .ws-a11y-play{font-size:1em;}'
    ].join('');
    (document.head || document.documentElement).appendChild(style);
  }

  function syncDailyUi(dateInput) {
    var daily = getDailyChallenge(dateInput);
    state.daily = daily;
    var streak = getStreak(dateInput);

    if (refs.dateEl) {
      refs.dateEl.textContent = 'DAILY \u00B7 ' + streak.today;
    }
    if (refs.titleEl) {
      refs.titleEl.textContent = daily ? daily.title : 'Daily Challenge';
    }
    if (refs.streakEl) {
      var suffix = streak.count === 1 ? 'day' : 'days';
      refs.streakEl.textContent = '\uD83D\uDD25 Streak: ' + streak.count + ' ' + suffix + (streak.playedToday ? ' \u00B7 \u2713 Played' : '');
      if (refs.streakEl.classList) {
        if (streak.playedToday) refs.streakEl.classList.add('done');
        else refs.streakEl.classList.remove('done');
      }
    }
    if (refs.playBtn) {
      refs.playBtn.disabled = !daily;
    }
    return daily;
  }

  function playDailyChallenge(dateInput) {
    var daily = getDailyChallenge(dateInput);
    if (!daily) return null;
    recordPlay(daily.date);
    if (typeof global.openGame === 'function') {
      global.openGame(daily.id);
    } else {
      var modal = document.getElementById('ws-player-modal');
      var iframe = document.getElementById('pm-iframe');
      var openTab = document.getElementById('pm-open-tab');
      var url = '../builds/web/' + daily.id + '/index.html';
      if (openTab) openTab.href = url;
      if (iframe) iframe.src = url;
      if (modal && modal.classList) modal.classList.add('open');
    }
    return daily;
  }

  function buildBar() {
    var existing = document.getElementById(BAR_ID);
    if (existing) {
      refs.bar = existing;
      return existing;
    }

    var bar = document.createElement('section');
    bar.id = BAR_ID;
    bar.className = 'ws-a11y-bar';
    bar.setAttribute('aria-label', 'Daily Challenge and Accessibility Controls');

    var dailyWrap = document.createElement('div');
    dailyWrap.className = 'ws-a11y-daily';

    var dateEl = document.createElement('span');
    dateEl.id = 'ws-a11y-daily-date';
    dateEl.className = 'ws-a11y-date';

    var titleEl = document.createElement('span');
    titleEl.id = 'ws-a11y-daily-title';
    titleEl.className = 'ws-a11y-daily-title';

    var streakEl = document.createElement('span');
    streakEl.id = 'ws-a11y-daily-streak';
    streakEl.className = 'ws-a11y-streak';

    var playBtn = document.createElement('button');
    playBtn.id = 'ws-a11y-daily-play';
    playBtn.type = 'button';
    playBtn.className = 'ws-a11y-play';
    playBtn.textContent = '\u26A1 Play Daily Challenge';
    playBtn.addEventListener('click', function () {
      playDailyChallenge();
    });

    dailyWrap.appendChild(dateEl);
    dailyWrap.appendChild(titleEl);
    dailyWrap.appendChild(streakEl);
    dailyWrap.appendChild(playBtn);

    var togglesWrap = document.createElement('div');
    togglesWrap.className = 'ws-a11y-toggles';
    togglesWrap.setAttribute('role', 'group');
    togglesWrap.setAttribute('aria-label', 'Accessibility Preferences');

    for (var i = 0; i < TOGGLE_SPECS.length; i++) {
      (function (spec) {
        var btn = document.createElement('button');
        btn.id = 'ws-a11y-toggle-' + spec.key;
        btn.type = 'button';
        btn.className = 'ws-a11y-toggle';
        btn.setAttribute('data-a11y-toggle', spec.key);
        btn.setAttribute('aria-pressed', 'false');
        btn.textContent = spec.icon + ' ' + spec.label;
        btn.addEventListener('click', function () {
          togglePref(spec.key);
        });
        refs.toggleBtns[spec.key] = btn;
        togglesWrap.appendChild(btn);
      })(TOGGLE_SPECS[i]);
    }

    bar.appendChild(dailyWrap);
    bar.appendChild(togglesWrap);

    var coopHero = document.querySelector('.coop-hero');
    var controls = document.querySelector('.controls');
    if (coopHero && coopHero.parentNode) {
      coopHero.parentNode.insertBefore(bar, coopHero);
    } else if (controls && controls.parentNode) {
      controls.parentNode.insertBefore(bar, controls);
    } else if (document.body) {
      document.body.insertBefore(bar, document.body.firstChild);
    }

    refs.bar = bar;
    refs.dateEl = dateEl;
    refs.titleEl = titleEl;
    refs.streakEl = streakEl;
    refs.playBtn = playBtn;
    return bar;
  }

  function init() {
    if (state.initialized) return;
    state.initialized = true;
    loadPrefs();
    injectStyles();
    buildBar();
    applyPrefs();
    syncDailyUi();
  }

  global.WS_ACCESSIBILITY_BAR = {
    _mounted: true,
    version: '1.0.0',
    PREFS_KEY: PREFS_KEY,
    STREAK_KEY: STREAK_KEY,
    init: init,
    getUtcDateString: getUtcDateString,
    hashString32: hashString32,
    mulberry32: mulberry32,
    getDailyChallenge: getDailyChallenge,
    getStreak: getStreak,
    recordPlay: recordPlay,
    playDailyChallenge: playDailyChallenge,
    getPrefs: function () {
      return {
        colorblind: state.prefs.colorblind,
        highContrast: state.prefs.highContrast,
        reducedMotion: state.prefs.reducedMotion,
        largeText: state.prefs.largeText
      };
    },
    setPref: setPref,
    togglePref: togglePref,
    resetPrefs: resetPrefs
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  }
})(typeof window !== 'undefined' ? window : this);
