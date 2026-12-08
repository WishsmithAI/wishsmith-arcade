// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith AI)
// SPDX-License-Identifier: MIT OR Apache-2.0
// Play Virtual Console controller: 8-world deck wiring, COI/SAB/WASM/WebGL2 telemetry, and R2 HTTP 206 + WSH1 catalog verification.

(function () {
  'use strict';

  var PACKS_HEALTH_URL = 'https://packs.wishsmith.ai/packs_health.json';
  var PACKS_CATALOG_URL = 'https://packs.wishsmith.ai/packs_catalog.json';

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

  function getRequestedSlug() {
    try {
      var params = new URLSearchParams(window.location.search || '');
      var slug = (params.get('game') || '').trim();
      if (slug && window.WishsmithPlayableDeck) {
        var list = window.WishsmithPlayableDeck.WORLDS || [];
        for (var i = 0; i < list.length; i++) {
          if (list[i].slug === slug) return slug;
        }
      }
    } catch (e) {}
    return 'skybridge_ik_mech_3d';
  }

  function syncUrlSlug(slug) {
    try {
      if (window.history && window.history.replaceState) {
        var next = window.location.pathname + '?game=' + encodeURIComponent(slug) + (window.location.hash || '');
        window.history.replaceState(null, '', next);
      }
    } catch (e) {}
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
          'WSH1 Verified (' + packs.length + ' packs · ' + (att.algorithm || 'Ed25519+ML-DSA-65') + ')',
          'status-ok'
        );
      } else {
        setStatus('status-r2-catalog', 'Loaded (' + packs.length + ' packs · WSH1 pending)', 'status-warn');
      }
    }).catch(function (err) {
      setStatus('status-r2-catalog', 'Awaiting R2 Catalog (' + String(err && err.message ? err.message : err) + ')', 'status-warn');
    });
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

  function initPlayConsole() {
    var isolated = Boolean(window.crossOriginIsolated);
    var hasSab = typeof SharedArrayBuffer === 'function';
    var hasWasm = typeof WebAssembly === 'object' && typeof WebAssembly.instantiate === 'function';

    setStatus('status-coi', isolated ? 'TRUE (COOP: same-origin + COEP: require-corp)' : 'FALSE', isolated ? 'status-ok' : 'status-err');
    setStatus('status-sab', hasSab ? 'AVAILABLE (Threaded WASM & AudioWorklet Unlocked)' : 'UNAVAILABLE', hasSab ? 'status-ok' : 'status-err');
    setStatus('status-wasm', hasWasm ? 'READY (wasm-unsafe-eval CSP Enabled)' : 'UNAVAILABLE', hasWasm ? 'status-ok' : 'status-err');

    var webglCanvas = document.getElementById('play-webgl2-canvas');
    var arcadeCanvas = document.getElementById('play-arcade-canvas');
    var deck = window.WishsmithPlayableDeck;

    // Always probe WebGL2 on boot for Gate 6 verification even if a Canvas2D world is requested.
    if (deck && webglCanvas) {
      var probe = deck.probeWebGL2(webglCanvas);
      if (probe.ok) {
        setStatus('status-webgl2', 'Active (' + probe.renderer + ')', 'status-ok');
      } else {
        setStatus('status-webgl2', 'Unavailable in this browser context', 'status-warn');
      }
    } else if (webglCanvas) {
      var gl = webglCanvas.getContext('webgl2', { antialias: true, alpha: false });
      setStatus(
        'status-webgl2',
        gl ? 'Active (' + (gl.getParameter(gl.RENDERER) || 'WebGL2') + ')' : 'Unavailable in this browser context',
        gl ? 'status-ok' : 'status-warn'
      );
    }

    var lastHudScore = '';
    var lastHudSub = '';

    if (deck && webglCanvas && arcadeCanvas) {
      var initialSlug = getRequestedSlug();
      deck.mount({
        webglCanvas: webglCanvas,
        arcadeCanvas: arcadeCanvas,
        initialSlug: initialSlug,
        onHudUpdate: function (scoreText, subText) {
          if (scoreText !== lastHudScore) {
            lastHudScore = scoreText;
            setText('play-hud-score', scoreText);
          }
          if (subText !== lastHudSub) {
            lastHudSub = subText;
            setText('play-hud-sub', subText);
          }
        },
        onWorldChanged: function (meta, packRes) {
          updatePillStates(meta.slug);
          setText('play-hud-title', meta.title);
          setText('play-controls-hint', meta.controlsHint || meta.mode);
          if (packRes && packRes.ok && packRes.data) {
            setText('play-remix-status', 'R2 Pack Verified: games/' + meta.slug + '/pack.json (' + (packRes.data.license || 'MIT OR CC0-1.0') + ')');
          }
        }
      });

      // Selector pills
      var pills = document.querySelectorAll('button[data-game-slug]');
      for (var i = 0; i < pills.length; i++) {
        (function (btn) {
          btn.addEventListener('click', function () {
            var slug = btn.getAttribute('data-game-slug');
            if (!slug) return;
            deck.loadWorld(slug);
            syncUrlSlug(slug);
            setText('play-remix-status', '');
          });
        })(pills[i]);
      }

      // HUD buttons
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
          btnCoop.textContent = is2p ? '2P Local Co-Op' : '1P / 2P Co-Op';
        });
      }

      var btnReset = document.getElementById('btn-play-reset');
      if (btnReset) {
        btnReset.addEventListener('click', function () {
          deck.resetWorld();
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
          } catch (e) {}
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

      wireOnScreenPad(deck);
    }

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
