// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/*
 * Wishsmith Arcade — Couch Party Bar & Live Gamepad Tester
 * Clean-room MIT browser script (zero dependencies, zero external CDNs).
 */
(function (global) {
  'use strict';

  var ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  var BUTTON_SPECS = [
    { idx: 0, label: 'A', cls: 'face' },
    { idx: 1, label: 'B', cls: 'face' },
    { idx: 2, label: 'X', cls: 'face' },
    { idx: 3, label: 'Y', cls: 'face' },
    { idx: 4, label: 'LB', cls: 'bumper' },
    { idx: 5, label: 'RB', cls: 'bumper' },
    { idx: 6, label: 'LT', cls: 'trigger' },
    { idx: 7, label: 'RT', cls: 'trigger' },
    { idx: 8, label: 'Back', cls: 'meta' },
    { idx: 9, label: 'Start', cls: 'meta' },
    { idx: 10, label: 'L3', cls: 'meta' },
    { idx: 11, label: 'R3', cls: 'meta' },
    { idx: 12, label: 'Up', cls: 'dpad' },
    { idx: 13, label: 'Down', cls: 'dpad' },
    { idx: 14, label: 'Left', cls: 'dpad' },
    { idx: 15, label: 'Right', cls: 'dpad' }
  ];

  var state = {
    initialized: false,
    activeGameId: '',
    lastRoomCode: '',
    cup: { active: false, ids: [], index: 0 },
    testerOpen: false,
    rafId: 0,
    internalModalNav: false
  };

  var refs = {
    bar: null,
    statusEl: null,
    roomBtn: null,
    modalHud: null,
    cupPill: null,
    cupNextBtn: null,
    roomPill: null,
    gpModal: null,
    gpSummary: null,
    gpSlots: []
  };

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

  function shuffle(list) {
    var copy = list.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function pickFourVariedGames() {
    var games = getGames();
    var gameMap = Object.create(null);
    for (var i = 0; i < games.length; i++) {
      if (games[i] && games[i].id) gameMap[games[i].id] = games[i];
    }

    var coopIds = getCoopIds();
    var candidateIds = [];
    var seen = Object.create(null);

    for (var c = 0; c < coopIds.length; c++) {
      var cid = coopIds[c];
      if (cid && !seen[cid] && (!games.length || gameMap[cid])) {
        seen[cid] = true;
        candidateIds.push(cid);
      }
    }

    if (candidateIds.length < 4) {
      var extraIds = shuffle(Object.keys(gameMap));
      for (var e = 0; e < extraIds.length; e++) {
        var eid = extraIds[e];
        if (!seen[eid]) {
          seen[eid] = true;
          candidateIds.push(eid);
        }
      }
    }

    var pool = shuffle(candidateIds);
    var chosen = [];
    var usedGenres = Object.create(null);

    for (var p = 0; p < pool.length && chosen.length < 4; p++) {
      var id = pool[p];
      var genre = gameMap[id] && gameMap[id].genre ? gameMap[id].genre : '';
      if (!genre || !usedGenres[genre]) {
        if (genre) usedGenres[genre] = true;
        chosen.push(id);
      }
    }

    for (var f = 0; f < pool.length && chosen.length < 4; f++) {
      if (chosen.indexOf(pool[f]) === -1) {
        chosen.push(pool[f]);
      }
    }

    return chosen;
  }

  function generateRoomCode() {
    var code = '';
    for (var i = 0; i < 4; i++) {
      code += ROOM_ALPHABET.charAt(Math.floor(Math.random() * ROOM_ALPHABET.length));
    }
    return code;
  }

  function setStatus(text, isSuccess) {
    if (!refs.statusEl) return;
    refs.statusEl.textContent = text;
    refs.statusEl.classList.toggle('ok', Boolean(isSuccess));
  }

  function injectStyles() {
    if (document.getElementById('ws-party-hub-styles')) return;
    var style = document.createElement('style');
    style.id = 'ws-party-hub-styles';
    style.textContent = [
      '.ws-party-bar{max-width:1360px;margin:0 auto 16px;padding:12px 16px;background:linear-gradient(135deg,rgba(15,23,42,0.96),rgba(17,24,39,0.96));border:1px solid rgba(56,189,248,0.38);border-radius:14px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;box-shadow:0 10px 26px rgba(2,6,23,0.45);}',
      '.ws-pb-left{display:flex;flex-wrap:wrap;align-items:center;gap:10px;}',
      '.ws-pb-badge{font-size:12px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:#fef08a;background:rgba(250,204,21,0.14);border:1px solid rgba(250,204,21,0.35);padding:5px 10px;border-radius:999px;}',
      '.ws-pb-status{font-size:12px;color:#94a3b8;font-weight:600;}',
      '.ws-pb-status.ok{color:#4ade80;}',
      '.ws-pb-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center;}',
      '.ws-pb-btn{border-radius:10px;padding:8px 13px;font-size:12.5px;font-weight:800;cursor:pointer;border:1px solid #334155;background:#1e293b;color:#f8fafc;transition:transform .12s,border-color .12s,filter .12s;}',
      '.ws-pb-btn:hover{transform:translateY(-1px);filter:brightness(1.1);}',
      '.ws-pb-btn.cup{background:linear-gradient(90deg,#d97706,#eab308);color:#0f172a;border-color:#fde047;}',
      '.ws-pb-btn.room{background:rgba(56,189,248,0.18);color:#7dd3fc;border-color:rgba(56,189,248,0.65);}',
      '.ws-pb-btn.pad{background:rgba(34,197,94,0.16);color:#86efac;border-color:rgba(34,197,94,0.55);}',
      '.ws-modal-party-hud{display:inline-flex;flex-wrap:wrap;align-items:center;gap:6px;}',
      '.ws-cup-pill,.ws-room-pill{font-size:11px;font-weight:800;padding:5px 10px;border-radius:999px;display:none;align-items:center;gap:4px;}',
      '.ws-cup-pill{background:rgba(250,204,21,0.18);color:#fde047;border:1px solid rgba(250,204,21,0.5);}',
      '.ws-room-pill{background:rgba(56,189,248,0.18);color:#7dd3fc;border:1px solid rgba(56,189,248,0.55);}',
      '.ws-cup-next{display:none;background:linear-gradient(90deg,#0284c7,#6366f1);color:#fff;border:1px solid rgba(125,211,252,0.65);border-radius:8px;padding:6px 11px;font-size:11px;font-weight:800;cursor:pointer;}',
      '.ws-cup-next:hover{filter:brightness(1.12);}',
      '.ws-cup-pill.show,.ws-room-pill.show,.ws-cup-next.show{display:inline-flex;}',
      '#ws-gamepad-modal{position:fixed;inset:0;background:rgba(2,6,23,0.9);backdrop-filter:blur(6px);display:none;align-items:center;justify-content:center;z-index:1005;padding:18px;}',
      '#ws-gamepad-modal.open{display:flex;}',
      '.ws-gp-box{width:min(1060px,100%);max-height:92vh;overflow:auto;background:#0b1120;border:1px solid rgba(56,189,248,0.55);border-radius:16px;box-shadow:0 24px 60px rgba(0,0,0,0.7);}',
      '.ws-gp-head{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;padding:14px 18px;background:#0f172a;border-bottom:1px solid #1e293b;}',
      '.ws-gp-title{font-size:18px;font-weight:800;color:#fef08a;}',
      '.ws-gp-sub{font-size:12px;color:#94a3b8;margin-top:2px;}',
      '.ws-gp-grid{padding:16px;display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px;}',
      '.ws-gp-slot{background:#111827;border:1px solid #1f2937;border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:10px;transition:border-color .15s;}',
      '.ws-gp-slot.connected{border-color:#38bdf8;box-shadow:0 0 0 1px rgba(56,189,248,0.25);}',
      '.ws-gp-slot-top{display:flex;align-items:center;justify-content:space-between;gap:8px;}',
      '.ws-gp-slot-name{font-size:13px;font-weight:800;color:#f8fafc;}',
      '.ws-gp-slot-badge{font-size:10px;font-weight:800;padding:2px 8px;border-radius:999px;background:#1e293b;color:#94a3b8;border:1px solid #334155;}',
      '.ws-gp-slot.connected .ws-gp-slot-badge{background:rgba(34,197,94,0.18);color:#4ade80;border-color:rgba(34,197,94,0.45);}',
      '.ws-gp-pad-id{font-size:11px;color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-height:15px;}',
      '.ws-gp-sticks{display:flex;justify-content:space-around;gap:10px;align-items:center;}',
      '.ws-gp-stick-wrap{display:flex;flex-direction:column;align-items:center;gap:4px;}',
      '.ws-gp-stick{position:relative;width:66px;height:66px;border-radius:50%;background:#020617;border:1px solid #334155;overflow:hidden;}',
      '.ws-gp-stick::before,.ws-gp-stick::after{content:"";position:absolute;background:rgba(148,163,184,0.22);}',
      '.ws-gp-stick::before{left:50%;top:4px;bottom:4px;width:1px;transform:translateX(-50%);}',
      '.ws-gp-stick::after{top:50%;left:4px;right:4px;height:1px;transform:translateY(-50%);}',
      '.ws-gp-dot{position:absolute;width:12px;height:12px;border-radius:50%;background:#38bdf8;box-shadow:0 0 8px rgba(56,189,248,0.8);left:50%;top:50%;transform:translate(-50%,-50%);}',
      '.ws-gp-stick-lbl{font-size:10px;color:#94a3b8;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;}',
      '.ws-gp-btns{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;}',
      '.ws-gp-b{position:relative;overflow:hidden;font-size:10px;font-weight:800;text-align:center;padding:5px 3px;border-radius:6px;background:#0f172a;color:#94a3b8;border:1px solid #1e293b;}',
      '.ws-gp-b.on{background:rgba(56,189,248,0.28);color:#fef08a;border-color:#38bdf8;box-shadow:0 0 8px rgba(56,189,248,0.35);}',
      '.ws-gp-b-fill{position:absolute;left:0;bottom:0;top:0;width:0%;background:rgba(250,204,21,0.25);pointer-events:none;}',
      '.ws-gp-b span{position:relative;z-index:1;}'
    ].join('');
    document.head.appendChild(style);
  }

  function ensureModalHud() {
    var modal = document.getElementById('ws-player-modal');
    if (!modal) return null;
    var container = modal.querySelector('.pm-btns') || modal.querySelector('.pm-foot');
    if (!container) return null;

    var existing = document.getElementById('ws-modal-party-hud');
    if (existing) {
      refs.modalHud = existing;
      return existing;
    }

    var hud = document.createElement('div');
    hud.id = 'ws-modal-party-hud';
    hud.className = 'ws-modal-party-hud';

    var cupPill = document.createElement('span');
    cupPill.id = 'ws-cup-pill';
    cupPill.className = 'ws-cup-pill';

    var nextBtn = document.createElement('button');
    nextBtn.id = 'ws-cup-next-btn';
    nextBtn.type = 'button';
    nextBtn.className = 'ws-cup-next';
    nextBtn.textContent = 'Next Round \u2192';
    nextBtn.addEventListener('click', function () {
      nextCupRound();
    });

    var roomPill = document.createElement('span');
    roomPill.id = 'ws-room-pill';
    roomPill.className = 'ws-room-pill';

    hud.appendChild(cupPill);
    hud.appendChild(nextBtn);
    hud.appendChild(roomPill);
    container.insertBefore(hud, container.firstChild);

    refs.modalHud = hud;
    refs.cupPill = cupPill;
    refs.cupNextBtn = nextBtn;
    refs.roomPill = roomPill;
    return hud;
  }

  function syncModalHud() {
    ensureModalHud();
    if (refs.cupPill && refs.cupNextBtn) {
      if (state.cup.active && state.cup.ids.length > 0) {
        var total = state.cup.ids.length;
        var current = state.cup.index + 1;
        refs.cupPill.textContent = '\uD83C\uDFC6 Cup Round ' + current + ' / ' + total;
        refs.cupPill.classList.add('show');
        refs.cupNextBtn.textContent = current < total ? 'Next Round \u2192' : 'New 4-Round Cup \u2192';
        refs.cupNextBtn.classList.add('show');
      } else {
        refs.cupPill.classList.remove('show');
        refs.cupNextBtn.classList.remove('show');
      }
    }
    if (refs.roomPill) {
      if (state.lastRoomCode) {
        refs.roomPill.textContent = '\uD83D\uDD17 #room=' + state.lastRoomCode;
        refs.roomPill.classList.add('show');
      } else {
        refs.roomPill.classList.remove('show');
      }
    }
  }

  function openGameInModal(id) {
    state.activeGameId = id;
    state.internalModalNav = true;
    try {
      if (typeof global.openGame === 'function') {
        global.openGame(id);
      } else {
        var modal = document.getElementById('ws-player-modal');
        var iframe = document.getElementById('pm-iframe');
        var openTab = document.getElementById('pm-open-tab');
        var url = '../builds/web/' + id + '/index.html';
        if (openTab) openTab.href = url;
        if (iframe) iframe.src = url;
        if (modal) modal.classList.add('open');
      }
    } finally {
      state.internalModalNav = false;
    }
  }

  function wrapModalGlobals() {
    if (typeof global.openGame === 'function' && !global.openGame.__wsPartyWrapped) {
      var origOpen = global.openGame;
      var wrappedOpen = function (id) {
        state.activeGameId = id || '';
        if (!state.internalModalNav) {
          state.cup.active = false;
          state.lastRoomCode = '';
        }
        var res = origOpen.apply(this, arguments);
        syncModalHud();
        return res;
      };
      wrappedOpen.__wsPartyWrapped = true;
      global.openGame = wrappedOpen;
    }

    if (typeof global.closeGame === 'function' && !global.closeGame.__wsPartyWrapped) {
      var origClose = global.closeGame;
      var wrappedClose = function () {
        state.cup.active = false;
        state.lastRoomCode = '';
        state.activeGameId = '';
        var res = origClose.apply(this, arguments);
        syncModalHud();
        return res;
      };
      wrappedClose.__wsPartyWrapped = true;
      global.closeGame = wrappedClose;
    }
  }

  function startPartyCup() {
    var ids = pickFourVariedGames();
    if (!ids.length) {
      setStatus('No playable games loaded yet.', false);
      return null;
    }
    state.cup = { active: true, ids: ids, index: 0 };
    state.lastRoomCode = '';
    openGameInModal(ids[0]);
    syncModalHud();
    setStatus('Party Cup started: Round 1 / ' + ids.length + ' (' + ids[0] + ')', true);
    return ids.slice();
  }

  function nextCupRound() {
    if (!state.cup.active || !state.cup.ids.length) {
      return startPartyCup();
    }
    if (state.cup.index + 1 >= state.cup.ids.length) {
      return startPartyCup();
    }
    state.cup.index += 1;
    var nextId = state.cup.ids[state.cup.index];
    openGameInModal(nextId);
    if (state.lastRoomCode) {
      applyRoomHashToModal(nextId, state.lastRoomCode);
    }
    syncModalHud();
    setStatus('Party Cup: Round ' + (state.cup.index + 1) + ' / ' + state.cup.ids.length + ' (' + nextId + ')', true);
    return nextId;
  }

  function applyRoomHashToModal(gameId, code) {
    var roomUrl = '../builds/web/' + gameId + '/index.html#room=' + code;
    var iframe = document.getElementById('pm-iframe');
    var openTab = document.getElementById('pm-open-tab');
    if (iframe) iframe.src = roomUrl;
    if (openTab) openTab.href = roomUrl;
    return roomUrl;
  }

  function copyTextSafe(text) {
    try {
      if (global.navigator && global.navigator.clipboard && typeof global.navigator.clipboard.writeText === 'function') {
        global.navigator.clipboard.writeText(text).catch(function () {});
        return true;
      }
    } catch (_) {}
    return false;
  }

  function launchP2PRoom(preferredId, customCode) {
    var coopIds = getCoopIds();
    var games = getGames();
    var fallbackId = coopIds.length ? coopIds[0] : (games.length && games[0] ? games[0].id : '');
    var gameId = preferredId || state.activeGameId || fallbackId;
    if (!gameId) {
      setStatus('No game found for P2P Room.', false);
      return '';
    }

    var code = (typeof customCode === 'string' && /^[A-Z0-9]{4}$/.test(customCode))
      ? customCode
      : generateRoomCode();

    state.lastRoomCode = code;
    if (!state.cup.active) {
      state.cup.active = false;
    }

    openGameInModal(gameId);
    var roomUrl = applyRoomHashToModal(gameId, code);
    syncModalHud();

    var shareUrl = roomUrl;
    try {
      shareUrl = new URL(roomUrl, global.location.href).href;
    } catch (_) {}
    var copied = copyTextSafe(shareUrl);

    if (refs.roomBtn) {
      refs.roomBtn.textContent = '\uD83D\uDD17 P2P Room (#room=' + code + ')';
    }
    setStatus('Room #room=' + code + (copied ? ' copied to clipboard!' : ' active!'), true);
    return code;
  }

  function buildGamepadModal() {
    if (refs.gpModal) return refs.gpModal;
    var existing = document.getElementById('ws-gamepad-modal');
    if (existing) {
      refs.gpModal = existing;
      return existing;
    }

    var modal = document.createElement('div');
    modal.id = 'ws-gamepad-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Gamepad and Controller Tester');

    var box = document.createElement('div');
    box.className = 'ws-gp-box';

    var head = document.createElement('div');
    head.className = 'ws-gp-head';

    var headLeft = document.createElement('div');
    var title = document.createElement('div');
    title.className = 'ws-gp-title';
    title.textContent = '\uD83C\uDFAE Gamepad & Controller Tester';
    var sub = document.createElement('div');
    sub.className = 'ws-gp-sub';
    sub.id = 'ws-gp-summary';
    sub.textContent = '0 / 4 Pads Connected \u00B7 Plug in Xbox, DualSense, or USB controllers and press any button';
    headLeft.appendChild(title);
    headLeft.appendChild(sub);

    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'play-btn';
    closeBtn.id = 'ws-gp-close';
    closeBtn.textContent = '\u2715 Close (Esc)';
    closeBtn.addEventListener('click', closeGamepadTester);

    head.appendChild(headLeft);
    head.appendChild(closeBtn);

    var grid = document.createElement('div');
    grid.className = 'ws-gp-grid';

    refs.gpSlots = [];
    for (var s = 0; s < 4; s++) {
      var slot = document.createElement('div');
      slot.className = 'ws-gp-slot';

      var slotTop = document.createElement('div');
      slotTop.className = 'ws-gp-slot-top';
      var slotName = document.createElement('div');
      slotName.className = 'ws-gp-slot-name';
      slotName.textContent = 'Player ' + (s + 1);
      var slotBadge = document.createElement('div');
      slotBadge.className = 'ws-gp-slot-badge';
      slotBadge.textContent = 'Empty';
      slotTop.appendChild(slotName);
      slotTop.appendChild(slotBadge);

      var padIdEl = document.createElement('div');
      padIdEl.className = 'ws-gp-pad-id';
      padIdEl.textContent = 'Waiting for controller...';

      var sticks = document.createElement('div');
      sticks.className = 'ws-gp-sticks';
      var leftStick = createStickWidget('L');
      var rightStick = createStickWidget('R');
      sticks.appendChild(leftStick.wrap);
      sticks.appendChild(rightStick.wrap);

      var btnsWrap = document.createElement('div');
      btnsWrap.className = 'ws-gp-btns';
      var btnEls = [];
      for (var b = 0; b < BUTTON_SPECS.length; b++) {
        var spec = BUTTON_SPECS[b];
        var bEl = document.createElement('div');
        bEl.className = 'ws-gp-b ' + spec.cls;
        var fillEl = document.createElement('div');
        fillEl.className = 'ws-gp-b-fill';
        var txtEl = document.createElement('span');
        txtEl.textContent = spec.label;
        bEl.appendChild(fillEl);
        bEl.appendChild(txtEl);
        btnsWrap.appendChild(bEl);
        btnEls.push({ idx: spec.idx, el: bEl, fill: fillEl });
      }

      slot.appendChild(slotTop);
      slot.appendChild(padIdEl);
      slot.appendChild(sticks);
      slot.appendChild(btnsWrap);
      grid.appendChild(slot);

      refs.gpSlots.push({
        root: slot,
        badge: slotBadge,
        padId: padIdEl,
        leftStick: leftStick,
        rightStick: rightStick,
        buttons: btnEls
      });
    }

    box.appendChild(head);
    box.appendChild(grid);
    modal.appendChild(box);
    document.body.appendChild(modal);

    modal.addEventListener('click', function (ev) {
      if (ev.target === modal) closeGamepadTester();
    });

    refs.gpModal = modal;
    refs.gpSummary = sub;
    return modal;
  }

  function createStickWidget(label) {
    var wrap = document.createElement('div');
    wrap.className = 'ws-gp-stick-wrap';
    var pad = document.createElement('div');
    pad.className = 'ws-gp-stick';
    var dot = document.createElement('div');
    dot.className = 'ws-gp-dot';
    pad.appendChild(dot);
    var lbl = document.createElement('div');
    lbl.className = 'ws-gp-stick-lbl';
    lbl.textContent = label + ' 0.00, 0.00';
    wrap.appendChild(pad);
    wrap.appendChild(lbl);
    return { wrap: wrap, dot: dot, lbl: lbl, name: label };
  }

  function updateStick(widget, xRaw, yRaw) {
    var x = Number.isFinite(xRaw) ? Math.max(-1, Math.min(1, xRaw)) : 0;
    var y = Number.isFinite(yRaw) ? Math.max(-1, Math.min(1, yRaw)) : 0;
    var px = Math.round(x * 24);
    var py = Math.round(y * 24);
    widget.dot.style.transform = 'translate(calc(-50% + ' + px + 'px), calc(-50% + ' + py + 'px))';
    widget.lbl.textContent = widget.name + ' ' + x.toFixed(2) + ', ' + y.toFixed(2);
  }

  function pollGamepadsOnce() {
    var pads = [];
    try {
      if (global.navigator) {
        if (typeof global.navigator.getGamepads === 'function') {
          pads = global.navigator.getGamepads() || [];
        } else if (typeof global.navigator.webkitGetGamepads === 'function') {
          pads = global.navigator.webkitGetGamepads() || [];
        }
      }
    } catch (_) {
      pads = [];
    }

    var connectedCount = 0;
    for (var s = 0; s < refs.gpSlots.length; s++) {
      var slotRef = refs.gpSlots[s];
      var pad = null;
      try {
        pad = pads && pads[s] ? pads[s] : null;
      } catch (_) {
        pad = null;
      }

      if (pad && pad.connected) {
        connectedCount += 1;
        slotRef.root.classList.add('connected');
        slotRef.badge.textContent = 'Connected';
        slotRef.padId.textContent = String(pad.id || 'Standard Gamepad');

        var axes = Array.isArray(pad.axes) || (pad.axes && typeof pad.axes.length === 'number') ? pad.axes : [];
        updateStick(slotRef.leftStick, axes[0], axes[1]);
        updateStick(slotRef.rightStick, axes[2], axes[3]);

        var buttons = pad.buttons || [];
        for (var b = 0; b < slotRef.buttons.length; b++) {
          var bSpec = slotRef.buttons[b];
          var bObj = buttons[bSpec.idx];
          var val = bObj && Number.isFinite(bObj.value) ? Math.max(0, Math.min(1, bObj.value)) : 0;
          var isOn = Boolean(bObj && (bObj.pressed || val > 0.15));
          bSpec.el.classList.toggle('on', isOn);
          bSpec.fill.style.width = Math.round(val * 100) + '%';
        }
      } else {
        slotRef.root.classList.remove('connected');
        slotRef.badge.textContent = 'Empty';
        slotRef.padId.textContent = 'Waiting for controller...';
        updateStick(slotRef.leftStick, 0, 0);
        updateStick(slotRef.rightStick, 0, 0);
        for (var rb = 0; rb < slotRef.buttons.length; rb++) {
          slotRef.buttons[rb].el.classList.remove('on');
          slotRef.buttons[rb].fill.style.width = '0%';
        }
      }
    }

    if (refs.gpSummary) {
      refs.gpSummary.textContent = connectedCount + ' / 4 Pads Connected \u00B7 ' +
        (connectedCount > 0 ? 'Live polling at display refresh rate' : 'Plug in Xbox, DualSense, or USB controllers and press any button');
    }
  }

  function gamepadLoop() {
    if (!state.testerOpen) return;
    try {
      pollGamepadsOnce();
    } catch (_) {}
    if (typeof global.requestAnimationFrame === 'function') {
      state.rafId = global.requestAnimationFrame(gamepadLoop);
    }
  }

  function openGamepadTester() {
    buildGamepadModal();
    state.testerOpen = true;
    refs.gpModal.classList.add('open');
    try {
      pollGamepadsOnce();
    } catch (_) {}
    if (state.rafId && typeof global.cancelAnimationFrame === 'function') {
      global.cancelAnimationFrame(state.rafId);
    }
    if (typeof global.requestAnimationFrame === 'function') {
      state.rafId = global.requestAnimationFrame(gamepadLoop);
    }
  }

  function closeGamepadTester() {
    state.testerOpen = false;
    if (state.rafId && typeof global.cancelAnimationFrame === 'function') {
      global.cancelAnimationFrame(state.rafId);
      state.rafId = 0;
    }
    if (refs.gpModal) {
      refs.gpModal.classList.remove('open');
    }
  }

  function buildPartyBar() {
    var existing = document.getElementById('ws-party-bar');
    if (existing) {
      refs.bar = existing;
      return existing;
    }

    var bar = document.createElement('section');
    bar.id = 'ws-party-bar';
    bar.className = 'ws-party-bar';
    bar.setAttribute('aria-label', 'Couch Party & Gamepad Bar');

    var left = document.createElement('div');
    left.className = 'ws-pb-left';
    var badge = document.createElement('span');
    badge.className = 'ws-pb-badge';
    badge.textContent = '\uD83D\uDECB\uFE0F Couch Party & Gamepad Bar';
    var statusEl = document.createElement('span');
    statusEl.className = 'ws-pb-status';
    statusEl.textContent = 'Ready for 1-click couch co-op, P2P room codes, & controller checks';
    left.appendChild(badge);
    left.appendChild(statusEl);

    var actions = document.createElement('div');
    actions.className = 'ws-pb-actions';

    var cupBtn = document.createElement('button');
    cupBtn.type = 'button';
    cupBtn.className = 'ws-pb-btn cup';
    cupBtn.id = 'ws-btn-party-cup';
    cupBtn.textContent = '\uD83C\uDF89 Start 4-Round Party Cup';
    cupBtn.addEventListener('click', startPartyCup);

    var roomBtn = document.createElement('button');
    roomBtn.type = 'button';
    roomBtn.className = 'ws-pb-btn room';
    roomBtn.id = 'ws-btn-p2p-room';
    roomBtn.textContent = '\uD83D\uDD17 P2P Room (#room=XXXX)';
    roomBtn.addEventListener('click', function () {
      launchP2PRoom();
    });

    var padBtn = document.createElement('button');
    padBtn.type = 'button';
    padBtn.className = 'ws-pb-btn pad';
    padBtn.id = 'ws-btn-gamepad-tester';
    padBtn.textContent = '\uD83C\uDFAE Gamepad & Controller Tester';
    padBtn.addEventListener('click', openGamepadTester);

    actions.appendChild(cupBtn);
    actions.appendChild(roomBtn);
    actions.appendChild(padBtn);

    bar.appendChild(left);
    bar.appendChild(actions);

    var controls = document.querySelector('.controls');
    if (controls && controls.parentNode) {
      controls.parentNode.insertBefore(bar, controls);
    } else if (document.body) {
      document.body.insertBefore(bar, document.body.firstChild);
    }

    refs.bar = bar;
    refs.statusEl = statusEl;
    refs.roomBtn = roomBtn;
    return bar;
  }

  function init() {
    if (state.initialized) return;
    state.initialized = true;
    injectStyles();
    buildPartyBar();
    ensureModalHud();
    wrapModalGlobals();

    global.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && state.testerOpen) {
        closeGamepadTester();
      }
    });
  }

  global.WS_PARTY_HUB = {
    version: '1.0.0',
    init: init,
    startPartyCup: startPartyCup,
    nextCupRound: nextCupRound,
    launchP2PRoom: launchP2PRoom,
    openGamepadTester: openGamepadTester,
    closeGamepadTester: closeGamepadTester,
    generateRoomCode: generateRoomCode,
    getState: function () {
      return {
        initialized: state.initialized,
        activeGameId: state.activeGameId,
        lastRoomCode: state.lastRoomCode,
        testerOpen: state.testerOpen,
        cup: {
          active: state.cup.active,
          ids: state.cup.ids.slice(),
          index: state.cup.index
        }
      };
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
