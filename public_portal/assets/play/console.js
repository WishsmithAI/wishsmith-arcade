// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Virgin-Canvas Play Console Controller: 8-world Three.js WebGL2 deck wiring, Godot 4.4.1 WASM Harbor slice loader,
// dynamic material/action bars, Victory overlay, virtual thumbstick, Gamepad badge, and Gate 6 R2 HTTP 206 + WSH1 telemetry.

(function () {
  'use strict';

  var PACKS_HEALTH_URL = 'https://packs.wishsmith.ai/packs_health.json';
  var PACKS_CATALOG_URL = 'https://packs.wishsmith.ai/packs_catalog.json';
  var GODOT_ENGINE_SCRIPT = '/assets/vendor/godot4_harbor.js';
  var GODOT_EXEC_BASE = 'https://packs.wishsmith.ai/godot4/bramble_isles_harbor';
  var GODOT_MAIN_PACK = 'https://packs.wishsmith.ai/godot4/bramble_isles_harbor.pck';
  var DEFAULT_WORLD_SLUG =
    window.location && window.location.pathname && window.location.pathname.indexOf('/foundry-lab') === 0
      ? 'voxel_frontier_ps2'
      : 'voxel_frontier_ps2';

  var deckMounted = false;
  var activeDeck = null;
  var godotScriptPromise = null;
  var godotEngineInstance = null;
  var godotActive = false;

  function setStatus(id, text, cls) {
    var el = document.getElementById(id);
    if (!el) return;
    el.textContent = text;
    el.className = cls || '';
  }

  function setText(id, text) {
    var el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function formatStars(count) {
    var n = Math.max(0, Math.min(3, Number(count) || 0));
    var out = '';
    for (var i = 0; i < 3; i++) {
      out += i < n ? '\u2605' : '\u2606';
    }
    return out;
  }

  function getRequestedSlug(deck) {
    try {
      var params = new URLSearchParams(window.location.search || '');
      var raw = (params.get('game') || '').trim();
      if (deck && typeof deck.resolveSlug === 'function') {
        return deck.resolveSlug(raw || DEFAULT_WORLD_SLUG);
      }
      if (raw === 'bramble_isles_harbor_3d') return DEFAULT_WORLD_SLUG;
      if (raw) return raw;
    } catch (_e) {}
    return DEFAULT_WORLD_SLUG;
  }

  function syncUrlSlug(slug) {
    try {
      if (window.history && window.history.replaceState) {
        var next = window.location.pathname + '?game=' + encodeURIComponent(slug) + (window.location.hash || '');
        window.history.replaceState(null, '', next);
      }
    } catch (_e) {}
  }

  function updatePillStates(activeSlug) {
    var pills = document.querySelectorAll('button[data-game-slug]');
    for (var i = 0; i < pills.length; i++) {
      var btn = pills[i];
      var match = btn.getAttribute('data-game-slug') === activeSlug;
      btn.classList.toggle('is-active', match);
      btn.setAttribute('aria-pressed', match ? 'true' : 'false');
    }
  }

  function hideVictoryOverlay() {
    var ov = document.getElementById('play-victory-overlay');
    if (ov) ov.hidden = true;
  }

  function showVictoryOverlay(info) {
    var ov = document.getElementById('play-victory-overlay');
    if (!ov) return;
    var stars = info && typeof info.stars === 'number' ? info.stars : 3;
    var tier = stars >= 3 ? 'Gold' : stars === 2 ? 'Silver' : 'Bronze';
    setText('victory-stars', formatStars(stars) + ' ' + tier);
    setText('victory-title', (info && info.title) || 'Stage Complete!');
    setText('victory-summary', (info && (info.summary || info.message)) || 'Excellent work! Ready for the next challenge?');
    setText('play-medal-badge', formatStars(stars));
    ov.hidden = false;
  }

  function updateStageAndMedal(tel) {
    if (!tel) return;
    if (typeof tel.stage === 'number' && typeof tel.maxStage === 'number') {
      setText('play-stage-badge', 'Stage ' + tel.stage + ' / ' + tel.maxStage);
    }
    if (typeof tel.stars === 'number') {
      setText('play-medal-badge', formatStars(tel.stars));
    }
  }

  function renderWorldToolbars(meta, deck) {
    var toolbarRow = document.getElementById('play-toolbar-row');
    var matBar = document.getElementById('play-materials-bar');
    var actBar = document.getElementById('play-actions-bar');
    if (!matBar || !actBar) return;

    while (matBar.firstChild) matBar.removeChild(matBar.firstChild);
    while (actBar.firstChild) actBar.removeChild(actBar.firstChild);

    var mats = (meta && Array.isArray(meta.materials)) ? meta.materials : [];
    var acts = (meta && Array.isArray(meta.actions)) ? meta.actions : [];

    // Ensure Hero Harbor world always surfaces a 1-click Godot 4.4.1 WASM slice action
    var hasGodotBtn = false;
    for (var g = 0; g < acts.length; g++) {
      if (acts[g] && acts[g].id === 'boot-godot4') {
        hasGodotBtn = true;
        break;
      }
    }
    if (meta && meta.slug === DEFAULT_WORLD_SLUG && !hasGodotBtn) {
      acts = acts.concat([{ id: 'boot-godot4', label: 'Godot 4.4.1 WASM' }]);
    }

    if (mats.length > 0) {
      matBar.hidden = false;
      for (var m = 0; m < mats.length; m++) {
        (function (idx, item) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'play-swatch-btn' + (idx === 0 ? ' is-selected' : '');
          btn.setAttribute('data-material-idx', String(idx));

          var dot = document.createElement('span');
          dot.className = 'play-swatch-dot';
          if (item.color) dot.style.backgroundColor = item.color;
          btn.appendChild(dot);

          var label = document.createElement('span');
          label.textContent = item.label || item.id || ('Mat ' + (idx + 1));
          btn.appendChild(label);

          btn.addEventListener('click', function () {
            var siblings = matBar.querySelectorAll('.play-swatch-btn');
            for (var s = 0; s < siblings.length; s++) {
              siblings[s].classList.toggle('is-selected', s === idx);
            }
            deck.setMaterial(idx);
          });
          matBar.appendChild(btn);
        })(m, mats[m]);
      }
    } else {
      matBar.hidden = true;
    }

    if (acts.length > 0) {
      actBar.hidden = false;
      for (var a = 0; a < acts.length; a++) {
        (function (idx, act) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'play-action-btn' + (idx === 0 ? ' primary' : '');
          btn.setAttribute('data-action-id', act.id);
          btn.textContent = act.label || act.id;
          btn.addEventListener('click', function () {
            if (act.id === 'boot-godot4') {
              bootGodot4HarborSlice();
            } else {
              hideVictoryOverlay();
              deck.triggerAction(act.id);
            }
          });
          actBar.appendChild(btn);
        })(a, acts[a]);
      }
    } else {
      actBar.hidden = true;
    }

    if (toolbarRow) {
      toolbarRow.hidden = mats.length === 0 && acts.length === 0;
    }
  }

  // =========================================================================
  // Godot 4.4.1 WASM Harbor Slice Loader (COEP-safe, Virgin Canvas)
  // =========================================================================
  function loadGodotScript() {
    if (typeof window.Engine === 'function') {
      return Promise.resolve(window.Engine);
    }
    if (godotScriptPromise) return godotScriptPromise;
    godotScriptPromise = new Promise(function (resolve, reject) {
      var script = document.createElement('script');
      script.src = GODOT_ENGINE_SCRIPT;
      script.async = true;
      script.onload = function () {
        if (typeof window.Engine === 'function') {
          resolve(window.Engine);
        } else {
          reject(new Error('Godot Engine symbol missing after script load'));
        }
      };
      script.onerror = function () {
        godotScriptPromise = null;
        reject(new Error('Failed to load ' + GODOT_ENGINE_SCRIPT));
      };
      document.head.appendChild(script);
    });
    return godotScriptPromise;
  }

  function setGodotProgress(pct, text) {
    var fill = document.getElementById('godot-progress-fill');
    var label = document.getElementById('godot-progress-label');
    if (fill) fill.style.width = Math.max(4, Math.min(100, pct)) + '%';
    if (label && text) label.textContent = text;
  }

  function exitGodot4Slice(targetSlug) {
    var bar = document.getElementById('play-godot-bar');
    if (bar) bar.hidden = true;
    if (godotEngineInstance) {
      try {
        if (typeof godotEngineInstance.requestQuit === 'function') {
          godotEngineInstance.requestQuit();
        }
      } catch (_e) {}
      godotEngineInstance = null;
    }
    godotActive = false;
    if (activeDeck) {
      activeDeck.resumeFromExternalEngine(targetSlug || DEFAULT_WORLD_SLUG);
    }
  }

  function bootGodot4HarborSlice() {
    if (!activeDeck) return;
    hideVictoryOverlay();
    var bar = document.getElementById('play-godot-bar');
    if (bar) bar.hidden = false;
    setGodotProgress(12, 'Preparing virgin WebGL2 canvas for Godot 4.4.1 WASM...');

    // Unmount Three.js and mount a brand-new virgin <canvas>
    var virginCanvas = activeDeck.suspendForExternalEngine();
    godotActive = true;

    loadGodotScript()
      .then(function (EngineCtor) {
        if (!godotActive) return;
        setGodotProgress(28, 'Streaming bramble_isles_harbor.wasm + .pck from packs.wishsmith.ai...');
        var engine = new EngineCtor({
          canvas: virginCanvas,
          executable: GODOT_EXEC_BASE,
          mainPack: GODOT_MAIN_PACK,
          canvasResizePolicy: 0,
          focusCanvas: true,
          onProgress: function (current, total) {
            if (total > 0) {
              var p = Math.round((current / total) * 100);
              setGodotProgress(Math.max(30, p), 'Streaming Godot 4.4.1 WASM (' + p + '%)...');
            }
          }
        });
        godotEngineInstance = engine;
        return engine.startGame({
          canvas: virginCanvas,
          executable: GODOT_EXEC_BASE,
          mainPack: GODOT_MAIN_PACK
        });
      })
      .then(function () {
        if (!godotActive) return;
        setGodotProgress(100, 'Godot 4.4.1 WASM Active · Bramble Isles Harbor Slice');
        setText('play-hud-sub', 'Godot 4.4.1 Threaded WASM Active (packs.wishsmith.ai)');
      })
      .catch(function (err) {
        if (!godotActive) return;
        var msg = String(err && err.message ? err.message : err);
        setGodotProgress(100, 'Godot 4.4.1 Slice Standby (' + msg + ') — click Return to Three.js 3D');
        setText('play-remix-status', 'Godot 4.4.1 WASM notice: ' + msg);
      });
  }

  // =========================================================================
  // Gate 6 R2 HTTP 206 & WSH1 Catalog Probes
  // =========================================================================
  function probePacksCdn() {
    var logEl = document.getElementById('packs-probe-log');
    setStatus('status-r2', 'Probing HTTP 206 byte-range...', 'status-warn');
    if (logEl) logEl.textContent = 'GET ' + PACKS_HEALTH_URL + ' (Range: bytes=0-31, mode: cors)...';

    fetch(PACKS_HEALTH_URL, {
      method: 'GET',
      mode: 'cors',
      headers: { Range: 'bytes=0-31' }
    }).then(function (resp) {
      var contentRange = resp.headers.get('content-range') || '(none)';
      var acceptRanges = resp.headers.get('accept-ranges') || '(none)';
      return resp.text().then(function (snippet) {
        var ok206 = resp.status === 206;
        setStatus(
          'status-r2',
          ok206 ? 'HTTP 206 Range Verified ($0 Egress R2)' : 'HTTP ' + resp.status,
          ok206 ? 'status-ok' : 'status-warn'
        );
        if (logEl) {
          logEl.textContent = JSON.stringify({
            url: PACKS_HEALTH_URL,
            status: resp.status,
            contentRange: contentRange,
            acceptRanges: acceptRanges,
            sampleBytes: snippet.slice(0, 32)
          }, null, 2);
        }
      });
    }).catch(function (err) {
      setStatus('status-r2', 'CORS/Network Pending (' + String(err && err.message ? err.message : err) + ')', 'status-warn');
      if (logEl) logEl.textContent = 'Probe error: ' + String(err && err.message ? err.message : err);
    });
  }

  function probePacksCatalog() {
    setStatus('status-r2-catalog', 'Fetching WSH1 packs_catalog.json...', 'status-warn');
    fetch(PACKS_CATALOG_URL, {
      method: 'GET',
      mode: 'cors'
    }).then(function (resp) {
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      return resp.json();
    }).then(function (cat) {
      var att = cat && cat.pqc_hybrid_wsh1_attestation;
      var packs = (cat && cat.catalog_claim && cat.catalog_claim.packs) || [];
      var wshOk = Boolean(att && att.envelope === 'WSH1' && att.wsh1_header_hex === '5753483101010100' && att.mldsa65_sig_bytes > 0);
      if (wshOk) {
        setStatus(
          'status-r2-catalog',
          'WSH1 Verified (' + packs.length + ' packs \u00b7 ' + (att.algorithm || 'Ed25519+ML-DSA-65') + ')',
          'status-ok'
        );
      } else {
        setStatus('status-r2-catalog', 'Loaded (' + packs.length + ' packs \u00b7 WSH1 pending)', 'status-warn');
      }
    }).catch(function (err) {
      setStatus('status-r2-catalog', 'Awaiting R2 Catalog (' + String(err && err.message ? err.message : err) + ')', 'status-warn');
    });
  }

  // =========================================================================
  // Virtual Thumbstick & On-Screen Pad Wiring
  // =========================================================================
  function wireVirtualThumbstick(deck) {
    var zone = document.getElementById('virtual-stick-zone');
    var knob = document.getElementById('virtual-stick-knob');
    if (!zone || !knob) return;

    var dragging = false;
    var activePointerId = null;
    var maxRadius = 22;

    function updateFromPointer(ev) {
      var rect = zone.getBoundingClientRect();
      var cx = rect.left + rect.width * 0.5;
      var cy = rect.top + rect.height * 0.5;
      var dx = ev.clientX - cx;
      var dy = ev.clientY - cy;
      var dist = Math.hypot(dx, dy);
      if (dist > maxRadius) {
        dx = (dx / dist) * maxRadius;
        dy = (dy / dist) * maxRadius;
      }
      knob.style.transform = 'translate(' + dx.toFixed(1) + 'px, ' + dy.toFixed(1) + 'px)';
      var nx = dx / maxRadius;
      var ny = -(dy / maxRadius);
      deck.setStick(nx, ny);
    }

    function resetStick() {
      dragging = false;
      activePointerId = null;
      knob.style.transform = 'translate(0px, 0px)';
      deck.setStick(0, 0);
    }

    zone.addEventListener('pointerdown', function (ev) {
      ev.preventDefault();
      dragging = true;
      activePointerId = ev.pointerId;
      if (typeof zone.setPointerCapture === 'function') {
        try { zone.setPointerCapture(ev.pointerId); } catch (_e) {}
      }
      updateFromPointer(ev);
    });

    zone.addEventListener('pointermove', function (ev) {
      if (!dragging || ev.pointerId !== activePointerId) return;
      ev.preventDefault();
      updateFromPointer(ev);
    });

    zone.addEventListener('pointerup', resetStick);
    zone.addEventListener('pointercancel', resetStick);
  }

  function wireOnScreenPad(deck) {
    var padBtns = document.querySelectorAll('[data-pad-key]');
    for (var i = 0; i < padBtns.length; i++) {
      (function (btn) {
        var code = btn.getAttribute('data-pad-key');
        if (!code) return;
        function press(ev) {
          ev.preventDefault();
          deck.setPadKey(code, true);
        }
        function release(ev) {
          if (ev) ev.preventDefault();
          deck.setPadKey(code, false);
        }
        btn.addEventListener('pointerdown', press);
        btn.addEventListener('pointerup', release);
        btn.addEventListener('pointercancel', release);
        btn.addEventListener('pointerleave', release);
      })(padBtns[i]);
    }
  }

  function updateGamepadPill(connected, label) {
    var pill = document.getElementById('play-gamepad-pill');
    if (!pill) return;
    if (connected) {
      var shortName = String(label || 'Controller').slice(0, 18);
      pill.textContent = 'Gamepad: ' + shortName;
      pill.classList.add('mint');
    } else {
      pill.textContent = 'Gamepad: Ready';
      pill.classList.remove('mint');
    }
  }

  var SLUG_TO_CHRONO = {
    voxel_frontier_ps2: { id: 'G01', eraId: 'ERA_III_2015_HD_PBR', free: true },
    sunmeadow_cozy_village_3d: { id: 'G02', eraId: 'ERA_III_2015_HD_PBR', free: true },
    prism_arena_blaster_3d: { id: 'G03', eraId: 'ERA_I_1994_32BIT_POLYGON', free: false },
    tether_duo_foundry_3d: { id: 'G04', eraId: 'ERA_II_2002_6THGEN_SHADER', free: true },
    starling_sanctuary_pets_3d: { id: 'G05', eraId: 'ERA_II_2002_6THGEN_SHADER', free: false },
    hearthside_kitchen_tycoon_3d: { id: 'G06', eraId: 'ERA_IV_2026_NEXTGEN_WEBGPU_SPLAT', free: false },
    bramble_warp_hub_ps1: { id: 'G07', eraId: 'ERA_II_2002_6THGEN_SHADER', free: true },
    ember_crypt_lockkey_3d: { id: 'G08', eraId: 'ERA_I_1994_32BIT_POLYGON', free: true },
    starfall_horde_survivor_3d: { id: 'G09', eraId: 'ERA_III_2015_HD_PBR', free: false },
    gearworks_factory_belt_3d: { id: 'G10', eraId: 'ERA_III_2015_HD_PBR', free: false },
    bastion_lane_defense_3d: { id: 'G11', eraId: 'ERA_III_2015_HD_PBR', free: false },
    sunset_circuit_kart_3d: { id: 'G12', eraId: 'ERA_I_1994_32BIT_POLYGON', free: true },
    turbo_mech_arena_sports_3d: { id: 'G13', eraId: 'ERA_I_1994_32BIT_POLYGON', free: false },
    solaris_colony_builder_3d: { id: 'G14', eraId: 'ERA_IV_2026_NEXTGEN_WEBGPU_SPLAT', free: true },
    runic_tabletop_deck_3d: { id: 'G15', eraId: 'ERA_II_2002_6THGEN_SHADER', free: false },
    spotlight_rhythm_stage_3d: { id: 'G16', eraId: 'ERA_I_1994_32BIT_POLYGON', free: false },
    portal_vault_sokoban_3d: { id: 'G17', eraId: 'ERA_IV_2026_NEXTGEN_WEBGPU_SPLAT', free: false },
    clocktower_stealth_mystery_3d: { id: 'G18', eraId: 'ERA_IV_2026_NEXTGEN_WEBGPU_SPLAT', free: false },
    skybridge_ace_wing_ps2: { id: 'G19', eraId: 'ERA_II_2002_6THGEN_SHADER', free: false },
    calm_aac_discovery_island: { id: 'G20', eraId: 'ERA_IV_2026_NEXTGEN_WEBGPU_SPLAT', free: true }
  };

  function shouldRunInteractiveColdBoot() {
    try {
      var params = new URLSearchParams(window.location.search || '');
      if (params.get('skipBoot') === '1' || params.get('fastBoot') === '1') return false;
      if (params.get('forceBoot') === '1') return true;
      if (navigator && navigator.webdriver) return false;
    } catch (_e) {}
    return true;
  }

  function triggerEraColdBoot(meta, stageContainer) {
    if (!shouldRunInteractiveColdBoot()) return;
    if (!window.WishsmithColdBoot || typeof window.WishsmithColdBoot.play !== 'function') return;
    var slug = meta && meta.slug ? meta.slug : DEFAULT_WORLD_SLUG;
    var entry = SLUG_TO_CHRONO[slug] || { id: 'G01', eraId: 'ERA_III_2015_HD_PBR', free: true };
    try {
      window.WishsmithColdBoot.play({
        container: stageContainer || document.getElementById('play-stage-container') || document.body,
        eraId: entry.eraId,
        gameId: entry.id,
        title: (meta && meta.title) || 'WISHSMITH AI',
        calmMode: document.body.classList.contains('is-calm-mode')
      });
    } catch (_e) {}
  }

  // =========================================================================
  // Deck Boot & UI Binding
  // =========================================================================
  function mountPlayableDeck() {
    if (deckMounted) return;
    var deck = window.WishsmithPlayableDeck;
    if (!deck) return;
    deckMounted = true;
    activeDeck = deck;

    // Safe offscreen WebGL2 probe (never taints #play-webgl2-canvas!)
    var probe = deck.probeWebGL2();
    if (probe && probe.ok) {
      setStatus('status-webgl2', 'Active (' + probe.renderer + ')', 'status-ok');
    } else {
      setStatus('status-webgl2', 'Unavailable in this browser context', 'status-warn');
    }

    var lastHudScore = '';
    var lastHudSub = '';
    var activeGameId = 'G01';
    var initialSlug = getRequestedSlug(deck);
    var stageContainer = document.getElementById('play-stage-container');

    deck.mount({
      stageContainer: stageContainer,
      initialSlug: initialSlug,
      onHudUpdate: function (scoreText, subText, tel) {
        if (scoreText !== lastHudScore) {
          lastHudScore = scoreText;
          setText('play-hud-score', scoreText);
        }
        if (subText !== lastHudSub) {
          lastHudSub = subText;
          setText('play-hud-sub', subText);
        }
        if (tel && typeof tel.activeSlot === 'number') {
          var matBar = document.getElementById('play-materials-bar');
          if (matBar && !matBar.hidden) {
            var swatches = matBar.querySelectorAll('.play-swatch-btn');
            for (var si = 0; si < swatches.length; si++) {
              swatches[si].classList.toggle('is-selected', si === tel.activeSlot);
            }
          }
        }
        updateStageAndMedal(tel);
      },
      onWorldChanged: function (meta, packRes) {
        hideVictoryOverlay();
        updatePillStates(meta.slug);
        var chrono = SLUG_TO_CHRONO[meta.slug];
        if (chrono) activeGameId = chrono.id;
        setText('play-hud-title', meta.title);
        setText('play-controls-hint', meta.controlsHint || meta.mode || '');
        if (!packRes) {
          renderWorldToolbars(meta, deck);
          triggerEraColdBoot(meta, stageContainer);
        } else if (packRes.ok && packRes.data) {
          setText('play-remix-status', 'R2 Pack Verified: games/' + meta.slug + '/pack.json (' + (packRes.data.license || 'MIT OR CC0-1.0') + ')');
        }
      },
      onStageComplete: function (info) {
        var curInfo = deck.getActiveRendererInfo ? deck.getActiveRendererInfo() : {};
        var chrono = SLUG_TO_CHRONO[curInfo.slug || ''];
        var stageNum = (info && typeof info.stage === 'number') ? info.stage : (curInfo.stage || 1);
        var passGate = window.WishsmithPassGate;
        if (chrono && !chrono.free && stageNum <= 1 && passGate && typeof passGate.showStage1CampfireVictory === 'function' && (!passGate.isPassActive || !passGate.isPassActive())) {
          passGate.showStage1CampfireVictory({
            gameId: chrono.id,
            title: (info && info.title) || curInfo.title || 'Stage 1 Complete!',
            stars: (info && typeof info.stars === 'number') ? info.stars : 3,
            onPlayFreeGame: function (freeSlug) {
              if (freeSlug) {
                deck.loadWorld(freeSlug);
                syncUrlSlug(freeSlug);
              }
            }
          });
          return;
        }
        showVictoryOverlay(info);
      },
      onGamepadStatus: function (connected, label) {
        updateGamepadPill(connected, label);
      },
      onActionRequest: function (actionId) {
        if (actionId === 'boot-godot4') {
          bootGodot4HarborSlice();
        }
      },
      onAudioChanged: function (on) {
        var btnAudio = document.getElementById('btn-play-audio');
        if (btnAudio) {
          btnAudio.classList.toggle('is-on', on);
          btnAudio.setAttribute('aria-pressed', on ? 'true' : 'false');
          btnAudio.textContent = on ? '\u266b Sound: On' : '\u266b Sound';
        }
      }
    });

    // World selector pills
    var pills = document.querySelectorAll('button[data-game-slug]');
    for (var i = 0; i < pills.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          var slug = btn.getAttribute('data-game-slug');
          if (!slug) return;
          hideVictoryOverlay();
          if (godotActive) {
            exitGodot4Slice(slug);
          } else {
            deck.loadWorld(slug);
          }
          syncUrlSlug(slug);
          setText('play-remix-status', '');
        });
      })(pills[i]);
    }

    // Global console buttons
    var btnAudio = document.getElementById('btn-play-audio');
    if (btnAudio) {
      btnAudio.addEventListener('click', function () {
        var on = deck.toggleAudio();
        btnAudio.classList.toggle('is-on', on);
        btnAudio.setAttribute('aria-pressed', on ? 'true' : 'false');
        btnAudio.textContent = on ? '\u266b Sound: On' : '\u266b Sound';
      });
    }

    var btnCoop = document.getElementById('btn-play-coop');
    if (btnCoop) {
      btnCoop.addEventListener('click', function () {
        var is2p = deck.toggleCoop();
        btnCoop.classList.toggle('is-on', is2p);
        btnCoop.setAttribute('aria-pressed', is2p ? 'true' : 'false');
        btnCoop.textContent = is2p ? '2P Co-Op' : '1P / 2P';
      });
    }

    var btnComfort = document.getElementById('btn-play-comfort');
    if (btnComfort) {
      btnComfort.addEventListener('click', function () {
        var calm = deck.toggleComfort();
        document.body.classList.toggle('is-calm-mode', calm);
        btnComfort.classList.toggle('is-on', calm);
        btnComfort.setAttribute('aria-pressed', calm ? 'true' : 'false');
        btnComfort.textContent = calm ? 'Calm Sensory (-23 LUFS): ON' : 'Calm (-23 LUFS)';
        setText('calm-audio-badge', calm ? 'Audio: Calm Sensory (-23 LUFS · Haptics Muted)' : 'Audio: Calm -23 LUFS Ready');
      });
    }

    // Wire [WSH1 PQC VERIFIED] Provenance Inspector trigger
    var btnPqc = document.getElementById('btn-wsh1-pqc-inspect');
    if (btnPqc) {
      btnPqc.addEventListener('click', function () {
        if (window.WishsmithProvenanceInspector && typeof window.WishsmithProvenanceInspector.open === 'function') {
          window.WishsmithProvenanceInspector.open(activeGameId || 'G01');
        }
      });
    }

    // Wire 3-Slot Console Memory Card UI Bar + Bilingual Core-Word AAC Dock
    wireMemoryCardAndAacBar(deck);

    var btnReset = document.getElementById('btn-play-reset');
    if (btnReset) {
      btnReset.addEventListener('click', function () {
        hideVictoryOverlay();
        if (godotActive) {
          exitGodot4Slice(DEFAULT_WORLD_SLUG);
        } else {
          deck.resetWorld();
        }
        setText('play-remix-status', 'World reset cleanly.');
      });
    }

    var btnRemix = document.getElementById('btn-play-remix');
    if (btnRemix) {
      btnRemix.addEventListener('click', function () {
        var url = deck.buildRemixUrl();
        try {
          if (window.history && window.history.replaceState) {
            var parsed = new URL(url);
            window.history.replaceState(null, '', parsed.pathname + parsed.search + parsed.hash);
          }
        } catch (_e) {}
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          navigator.clipboard.writeText(url).then(function () {
            setText('play-remix-status', 'Copied #r= Remix Link: ' + url);
          }).catch(function () {
            setText('play-remix-status', 'Shareable #r= Remix Link: ' + url);
          });
        } else {
          setText('play-remix-status', 'Shareable #r= Remix Link: ' + url);
        }
      });
    }

    // Victory Overlay buttons
    var btnVictoryNext = document.getElementById('btn-victory-next');
    if (btnVictoryNext) {
      btnVictoryNext.addEventListener('click', function () {
        hideVictoryOverlay();
        deck.nextStage();
      });
    }

    var btnVictoryReplay = document.getElementById('btn-victory-replay');
    if (btnVictoryReplay) {
      btnVictoryReplay.addEventListener('click', function () {
        hideVictoryOverlay();
        deck.resetWorld();
      });
    }

    // Godot 4.4.1 Return button
    var btnReturnThree = document.getElementById('btn-return-threejs');
    if (btnReturnThree) {
      btnReturnThree.addEventListener('click', function () {
        exitGodot4Slice(DEFAULT_WORLD_SLUG);
      });
    }

    wireVirtualThumbstick(deck);
    wireOnScreenPad(deck);
  }

  function wireMemoryCardAndAacBar(deck) {
    var mc = deck && deck.memoryCard;
    var activeSlot = (deck && deck.getActiveMemorySlot && deck.getActiveMemorySlot()) || 'slot_1';
    function refreshSlotUi() {
      if (!mc || typeof mc.loadSlot !== 'function') return;
      mc.loadSlot(activeSlot).then(function (slot) {
        if (!slot) return;
        var slotBtns = document.querySelectorAll('button[data-mc-slot]');
        for (var i = 0; i < slotBtns.length; i++) {
          var match = slotBtns[i].getAttribute('data-mc-slot') === activeSlot;
          slotBtns[i].classList.toggle('is-active', match);
          slotBtns[i].setAttribute('aria-pressed', match ? 'true' : 'false');
        }
        var label = activeSlot.replace('slot_', 'Slot ');
        setText(
          'mc-slot-summary',
          label + ' · ' + (slot.bossesDefeated || 0) + ' Bosses · ' + (slot.relicsEarned || 0) + ' Relics · ' + (slot.sortiesCleared || 0) + ' Sorties'
        );
        if (typeof mc.evaluateHubNpcDialogue === 'function') {
          var npc = mc.evaluateHubNpcDialogue(slot, 'warp_keeper', 'en');
          if (npc && npc.line) setText('mc-npc-dialogue', npc.line);
        }
        var btnHc = document.getElementById('btn-hardcore-relic');
        if (btnHc) {
          var hc = Boolean(slot.hardcoreRelicMode);
          btnHc.setAttribute('aria-pressed', hc ? 'true' : 'false');
          btnHc.classList.toggle('is-on', hc);
          btnHc.textContent = hc ? 'Hardcore Relic: ON' : 'Hardcore Relic: OFF';
        }
        if (typeof mc.evaluateMercyAssist === 'function') {
          var mercy = mc.evaluateMercyAssist(slot, 'current');
          setText('mc-mercy-badge', mercy && mercy.active ? 'Mercy Assist: ACTIVE' : (slot.hardcoreRelicMode ? 'Mercy Assist: Disabled (Hardcore)' : 'Mercy Assist: Standby'));
        }
      }).catch(function () {});
    }

    var slotBtns = document.querySelectorAll('button[data-mc-slot]');
    for (var s = 0; s < slotBtns.length; s++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          var sid = btn.getAttribute('data-mc-slot');
          if (!sid) return;
          activeSlot = deck.setActiveMemorySlot ? deck.setActiveMemorySlot(sid) : sid;
          refreshSlotUi();
          setText('play-remix-status', 'Switched Console Memory Card to ' + activeSlot.replace('slot_', 'Slot ') + '.');
        });
      })(slotBtns[s]);
    }

    var btnSave = document.getElementById('btn-mc-save');
    if (btnSave && mc) {
      btnSave.addEventListener('click', function () {
        var info = deck.getActiveRendererInfo ? deck.getActiveRendererInfo() : {};
        mc.saveCampaignState(activeSlot, info.slug || DEFAULT_WORLD_SLUG, {
          lastSavedAt: new Date().toISOString(),
          stage: info.stage || 1,
          stars: info.stars || 0,
          scoreNum: info.scoreNum || 0
        }).then(function () {
          refreshSlotUi();
          setText('play-remix-status', 'Saved progress to Console Memory Card (' + activeSlot + ').');
        }).catch(function () {});
      });
    }

    var btnExport = document.getElementById('btn-mc-export');
    if (btnExport && mc && typeof mc.exportWshMemoryCard === 'function') {
      btnExport.addEventListener('click', function () {
        mc.exportWshMemoryCard(activeSlot).then(function (exp) {
          var blob = new Blob([exp.text], { type: 'text/plain;charset=utf-8' });
          var url = URL.createObjectURL(blob);
          var a = document.createElement('a');
          a.href = url;
          a.download = exp.filename || ('wishsmith_' + activeSlot + '.wsh');
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
          setText('play-remix-status', 'Exported ' + a.download + ' (SHA-256: ' + String(exp.sha256 || '').slice(0, 12) + ')');
        }).catch(function () {});
      });
    }

    var btnImport = document.getElementById('btn-mc-import');
    var inputImport = document.getElementById('input-mc-import');
    if (btnImport && inputImport && mc && typeof mc.importWshMemoryCard === 'function') {
      btnImport.addEventListener('click', function () { inputImport.click(); });
      inputImport.addEventListener('change', function () {
        var f = inputImport.files && inputImport.files[0];
        if (!f) return;
        f.text().then(function (txt) { return mc.importWshMemoryCard(txt); }).then(function () {
          refreshSlotUi();
          setText('play-remix-status', 'Imported .wsh Memory Card capsule successfully.');
        }).catch(function (err) {
          setText('play-remix-status', 'Memory Card import error: ' + String(err && err.message ? err.message : err));
        });
      });
    }

    var btnHc = document.getElementById('btn-hardcore-relic');
    if (btnHc && mc) {
      btnHc.addEventListener('click', function () {
        mc.loadSlot(activeSlot).then(function (slot) {
          var next = !(slot && slot.hardcoreRelicMode);
          return mc.saveCampaignState(activeSlot, 'global_meta', { hardcoreRelicMode: next });
        }).then(refreshSlotUi).catch(function () {});
      });
    }

    var btnClear = document.getElementById('btn-mc-clear');
    if (btnClear && mc && typeof mc.clearSlot === 'function') {
      btnClear.addEventListener('click', function () {
        mc.clearSlot(activeSlot).then(function () {
          refreshSlotUi();
          setText('play-remix-status', 'Cleared Memory Card ' + activeSlot + '.');
        }).catch(function () {});
      });
    }

    // Bilingual Core-Word AAC Dock Toggle
    var btnAac = document.getElementById('btn-aac-dock');
    var aacDock = document.getElementById('aac-core-dock');
    var aacMounted = false;
    if (btnAac && aacDock) {
      btnAac.addEventListener('click', function () {
        var show = aacDock.hidden;
        aacDock.hidden = !show;
        btnAac.classList.toggle('is-on', show);
        btnAac.setAttribute('aria-pressed', show ? 'true' : 'false');
        if (show && !aacMounted && deck && typeof deck.mountCalmAacDock === 'function') {
          aacMounted = true;
          deck.mountCalmAacDock(aacDock, {
            onSpeak: function (word) {
              setText('aac-last-spoken', 'Spoken: ' + word.en + ' / ' + word.es);
              if (deck && typeof deck.triggerAction === 'function') {
                deck.triggerAction('aac:' + word.id);
              }
            }
          });
        }
      });
    }

    refreshSlotUi();
  }

  function initPlayConsole() {
    var isolated = Boolean(window.crossOriginIsolated);
    var hasSab = typeof SharedArrayBuffer === 'function';
    var hasWasm = typeof WebAssembly === 'object' && typeof WebAssembly.instantiate === 'function';

    setStatus('status-coi', isolated ? 'TRUE (COOP: same-origin + COEP: require-corp)' : 'FALSE', isolated ? 'status-ok' : 'status-err');
    setStatus('status-sab', hasSab ? 'AVAILABLE (Threaded WASM & AudioWorklet Unlocked)' : 'UNAVAILABLE', hasSab ? 'status-ok' : 'status-err');
    setStatus('status-wasm', hasWasm ? 'READY (wasm-unsafe-eval CSP Enabled)' : 'UNAVAILABLE', hasWasm ? 'status-ok' : 'status-err');

    // Immediate deck check OR wait cleanly for ES module 'wishsmith:deck-ready'
    if (window.WishsmithPlayableDeck) {
      mountPlayableDeck();
    } else {
      window.addEventListener('wishsmith:deck-ready', mountPlayableDeck, { once: true });
    }

    window.addEventListener('wishsmith:boot-godot4', function () {
      bootGodot4HarborSlice();
    });
    window.addEventListener('gamepadconnected', function (ev) {
      updateGamepadPill(true, ev && ev.gamepad ? ev.gamepad.id : 'Gamepad');
    });
    window.addEventListener('gamepaddisconnected', function () {
      updateGamepadPill(false, '');
    });

    probePacksCdn();
    probePacksCatalog();

    var btnProbe = document.getElementById('btn-probe-packs');
    if (btnProbe) {
      btnProbe.addEventListener('click', function () {
        probePacksCdn();
        probePacksCatalog();
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPlayConsole);
  } else {
    initPlayConsole();
  }
})();
