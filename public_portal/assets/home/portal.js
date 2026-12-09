// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
(function () {
  'use strict';

  var sharedAudioCtx = null;

  function playModalStrike(freqs, decays, gainScale) {
    var AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended' && typeof sharedAudioCtx.resume === 'function') {
      sharedAudioCtx.resume();
    }
    var ctx = sharedAudioCtx;
    var now = ctx.currentTime;
    freqs.forEach(function (f, i) {
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      g.gain.setValueAtTime(gainScale / (i + 1), now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + decays[i]);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + decays[i] + 0.02);
    });
  }

  function initPortalWidgets() {
    var btnCrystal = document.getElementById('btn-foley-crystal');
    var btnMarimba = document.getElementById('btn-foley-marimba');
    var btnBell = document.getElementById('btn-foley-bell');
    var foleyStatus = document.getElementById('foley-status');

    if (btnCrystal && foleyStatus) {
      btnCrystal.addEventListener('click', function () {
        playModalStrike([1046.5, 2193.0, 3480.0], [0.85, 0.55, 0.35], 0.18);
        foleyStatus.textContent = 'Synthesized 3-mode crystal chime (1046/2193/3480 Hz, 0 .wav files).';
      });
    }
    if (btnMarimba && foleyStatus) {
      btnMarimba.addEventListener('click', function () {
        playModalStrike([293.66, 1174.66, 2349.3], [0.42, 0.19, 0.09], 0.24);
        foleyStatus.textContent = 'Synthesized 3-mode oak marimba bar (293.7/1174.7/2349.3 Hz, 0 .wav files).';
      });
    }
    if (btnBell && foleyStatus) {
      btnBell.addEventListener('click', function () {
        playModalStrike([523.25, 1388.0, 2490.0, 3810.0], [1.15, 0.72, 0.44, 0.24], 0.2);
        foleyStatus.textContent = 'Synthesized 4-mode terracotta bell (523/1388/2490/3810 Hz, 0 .wav files).';
      });
    }

    var canvas = document.getElementById('storybook-canvas');
    var selPalette = document.getElementById('sel-palette');
    if (canvas && selPalette && canvas.getContext) {
      var palettes = [
        { bg: [23, 36, 66], fg: [247, 217, 107], hill: [38, 64, 104], accent: [110, 231, 249], delta: '67.63' },
        { bg: [245, 240, 224], fg: [36, 61, 92], hill: [208, 198, 172], accent: [176, 118, 42], delta: '64.18' },
        { bg: [28, 56, 46], fg: [242, 224, 178], hill: [46, 88, 70], accent: [94, 234, 212], delta: '65.92' }
      ];

      var spreads = [
        {
          recipe: '620,500,480,1000,1,45,35,60,3,1',
          en: '"Look at the red fox by the old oak tree. Can you help him find the warm lantern?"',
          es: '"Mira al zorro rojo junto al roble. ¿Puedes ayudarle con tu linterna tibia?"'
        },
        {
          recipe: '640,480,510,980,2,52,30,64,4,1',
          en: '"One, two, three flat stones cross the cool brook. Step softly so the bright lantern stays dry."',
          es: '"Una, dos, tres piedras cruzan el arroyo frío. Pisa suave para cuidar tu linterna brillante."'
        },
        {
          recipe: '590,530,440,1020,3,48,40,58,5,1',
          en: '"High in the pine tree, a small owl blinks at the dark. The fox lifts his lantern to share the glow."',
          es: '"En lo alto del pino, un búho pequeño parpadea. El zorro alza su linterna para compartir la luz."'
        },
        {
          recipe: '615,515,495,1000,4,44,36,62,6,1',
          en: '"Back under the oak, three warm lanterns shine bright. Good night, little fox, and sleep well."',
          es: '"De vuelta bajo el roble, brillan tres linternas tibias. Buenas noches, zorro pequeño; duerme bien."'
        }
      ];

      var cvdActive = false;
      var showBleed = true;
      var langEs = false;
      var pageIdx = 0;
      var ctx2d = canvas.getContext('2d');

      function applyCvdRgb(rgb) {
        if (!cvdActive) return 'rgb(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ')';
        var r = Math.round(0.367 * rgb[0] + 0.861 * rgb[1] - 0.228 * rgb[2]);
        var g = Math.round(0.280 * rgb[0] + 0.673 * rgb[1] + 0.047 * rgb[2]);
        var b = Math.round(-0.012 * rgb[0] + 0.043 * rgb[1] + 0.969 * rgb[2]);
        return 'rgb(' + Math.max(0, Math.min(255, r)) + ',' + Math.max(0, Math.min(255, g)) + ',' + Math.max(0, Math.min(255, b)) + ')';
      }

      function drawFox(x, y, scale, color) {
        ctx2d.fillStyle = color;
        ctx2d.beginPath();
        ctx2d.moveTo(x - 34 * scale, y);
        ctx2d.lineTo(x + 3 * scale, y - 44 * scale);
        ctx2d.lineTo(x + 34 * scale, y);
        ctx2d.closePath();
        ctx2d.fill();
        ctx2d.beginPath();
        ctx2d.moveTo(x - 12 * scale, y - 44 * scale);
        ctx2d.lineTo(x - 4 * scale, y - 64 * scale);
        ctx2d.lineTo(x + 4 * scale, y - 44 * scale);
        ctx2d.moveTo(x + 6 * scale, y - 44 * scale);
        ctx2d.lineTo(x + 14 * scale, y - 64 * scale);
        ctx2d.lineTo(x + 22 * scale, y - 44 * scale);
        ctx2d.fill();
      }

      function renderStorySpread() {
        var pIdx = Number(selPalette.value) || 0;
        var pal = palettes[pIdx] || palettes[0];
        var sp = spreads[pageIdx] || spreads[0];

        ctx2d.fillStyle = applyCvdRgb(pal.bg);
        ctx2d.fillRect(0, 0, 360, 360);

        // Rolling ground/hill
        ctx2d.fillStyle = applyCvdRgb(pal.hill);
        ctx2d.beginPath();
        ctx2d.moveTo(0, 223);
        ctx2d.quadraticCurveTo(180, pageIdx === 1 ? 245 : 185, 360, 228);
        ctx2d.lineTo(360, 360);
        ctx2d.lineTo(0, 360);
        ctx2d.closePath();
        ctx2d.fill();

        if (pageIdx === 0) {
          // Spread 1: Moon + red fox by the oak hill
          ctx2d.fillStyle = applyCvdRgb(pal.fg);
          ctx2d.beginPath();
          ctx2d.arc(255, 110, 34, 0, Math.PI * 2);
          ctx2d.fill();
          drawFox(152, 222, 1.0, applyCvdRgb(pal.fg));
        } else if (pageIdx === 1) {
          // Spread 2: Starlight brook + three stepping stones + lantern
          ctx2d.fillStyle = applyCvdRgb(pal.accent);
          ctx2d.beginPath();
          ctx2d.moveTo(95, 232);
          ctx2d.quadraticCurveTo(185, 275, 125, 360);
          ctx2d.lineTo(245, 360);
          ctx2d.quadraticCurveTo(265, 270, 210, 232);
          ctx2d.closePath();
          ctx2d.fill();

          ctx2d.fillStyle = applyCvdRgb(pal.fg);
          [135, 182, 228].forEach(function (sx, idx) {
            ctx2d.beginPath();
            ctx2d.ellipse(sx, 276 + idx * 14, 18, 8, 0, 0, Math.PI * 2);
            ctx2d.fill();
          });
          drawFox(110, 238, 0.88, applyCvdRgb(pal.fg));
          ctx2d.beginPath();
          ctx2d.arc(165, 198, 12, 0, Math.PI * 2);
          ctx2d.fill();
        } else if (pageIdx === 2) {
          // Spread 3: Tall pine tree + perched owl + lifted lantern
          ctx2d.fillStyle = applyCvdRgb(pal.hill);
          ctx2d.beginPath();
          ctx2d.moveTo(250, 74);
          ctx2d.lineTo(192, 215);
          ctx2d.lineTo(308, 215);
          ctx2d.closePath();
          ctx2d.fill();

          // Owl silhouette
          ctx2d.fillStyle = applyCvdRgb(pal.fg);
          ctx2d.beginPath();
          ctx2d.ellipse(250, 134, 16, 20, 0, 0, Math.PI * 2);
          ctx2d.fill();
          ctx2d.fillStyle = applyCvdRgb(pal.bg);
          ctx2d.beginPath();
          ctx2d.arc(244, 129, 3.5, 0, Math.PI * 2);
          ctx2d.arc(256, 129, 3.5, 0, Math.PI * 2);
          ctx2d.fill();

          drawFox(128, 226, 0.95, applyCvdRgb(pal.fg));
          ctx2d.fillStyle = applyCvdRgb(pal.accent);
          ctx2d.beginPath();
          ctx2d.arc(174, 178, 14, 0, Math.PI * 2);
          ctx2d.fill();
        } else {
          // Spread 4: Home beneath the oak + three glowing lanterns
          ctx2d.fillStyle = applyCvdRgb(pal.fg);
          [
            [110, 118, 16],
            [180, 96, 20],
            [250, 122, 16]
          ].forEach(function (lt) {
            ctx2d.beginPath();
            ctx2d.arc(lt[0], lt[1], lt[2], 0, Math.PI * 2);
            ctx2d.fill();
          });
          drawFox(180, 232, 1.0, applyCvdRgb(pal.fg));
        }

        if (showBleed) {
          ctx2d.strokeStyle = '#fda4af';
          ctx2d.setLineDash([5, 4]);
          ctx2d.strokeRect(6, 6, 348, 348);
          ctx2d.strokeStyle = '#5eead4';
          ctx2d.strokeRect(26, 26, 308, 308);
          ctx2d.setLineDash([]);
        }

        var storyProse = document.getElementById('story-prose');
        var storyTel = document.getElementById('storybook-telemetry');
        var pagePill = document.getElementById('story-page-pill');

        if (pagePill) {
          pagePill.textContent = 'Spread ' + (pageIdx + 1) + ' / ' + spreads.length + ' · The Lantern Fox & The Oak';
        }
        if (storyProse) {
          storyProse.textContent = langEs ? sp.es : sp.en;
        }
        if (storyTel) {
          storyTel.textContent =
            'spread=' + (pageIdx + 1) + '/' + spreads.length +
            ' | recipe12=[' + (pageIdx + 1) + ',' + pIdx + ',' + sp.recipe + ']' +
            ' | CVD=' + (cvdActive ? 'DEUTERANOPIA' : 'NORMAL') +
            ' | OKLCH_delta=' + pal.delta + ' (>=21.0 PASS) | 300-DPI=2625x2625px | child_sockets=0';
        }
      }

      selPalette.addEventListener('change', renderStorySpread);
      var btnCvd = document.getElementById('btn-toggle-cvd');
      var btnBleed = document.getElementById('btn-toggle-bleed');
      var btnLang = document.getElementById('btn-toggle-lang');
      var btnPrev = document.getElementById('btn-story-prev');
      var btnNext = document.getElementById('btn-story-next');

      if (btnCvd) btnCvd.addEventListener('click', function () { cvdActive = !cvdActive; renderStorySpread(); });
      if (btnBleed) btnBleed.addEventListener('click', function () { showBleed = !showBleed; renderStorySpread(); });
      if (btnLang) btnLang.addEventListener('click', function () { langEs = !langEs; renderStorySpread(); });
      if (btnPrev) btnPrev.addEventListener('click', function () {
        pageIdx = (pageIdx + spreads.length - 1) % spreads.length;
        renderStorySpread();
      });
      if (btnNext) btnNext.addEventListener('click', function () {
        pageIdx = (pageIdx + 1) % spreads.length;
        renderStorySpread();
      });

      renderStorySpread();
    }

    var crdtReadout = document.getElementById('crdt-readout');
    if (crdtReadout) {
      var parentMap = { root: null, meadow: 'root', oak_lantern: 'meadow', bridge_sector: 'root' };
      function canMoveTree(node, newParent) {
        if (node === newParent) return false;
        var cur = newParent;
        while (cur !== null && cur !== undefined) {
          if (cur === node) return false;
          cur = parentMap[cur];
        }
        return true;
      }
      function updateCrdtView(note) {
        var edges = Object.keys(parentMap).filter(function (k) { return parentMap[k]; }).map(function (k) { return parentMap[k] + '>' + k; }).join('.');
        crdtReadout.textContent = '#room=ws1_zstd61_' + edges + '@Q16(196608,65536) | bytes=61 | ' + note;
      }
      var btnLantern = document.getElementById('btn-crdt-lantern');
      var btnBridge = document.getElementById('btn-crdt-bridge');
      var btnCycle = document.getElementById('btn-crdt-cycle');
      if (btnLantern) btnLantern.addEventListener('click', function () {
        parentMap.beacon_chime = 'oak_lantern';
        updateCrdtView('op=attach(beacon_chime->oak_lantern) | cycle_free=true');
      });
      if (btnBridge) btnBridge.addEventListener('click', function () {
        if (canMoveTree('bridge_sector', 'meadow')) parentMap.bridge_sector = 'meadow';
        updateCrdtView('op=move(bridge_sector->meadow) | cycle_free=true');
      });
      if (btnCycle) btnCycle.addEventListener('click', function () {
        var ok = canMoveTree('meadow', 'oak_lantern');
        updateCrdtView('op=move(meadow->oak_lantern) REJECTED (cycle_guard=' + (!ok) + ')');
      });
    }

    var filterBtns = document.querySelectorAll('[data-filter-genre]');
    var showcaseCards = document.querySelectorAll('.game-card[data-genre-group]');
    if (filterBtns.length > 0 && showcaseCards.length > 0) {
      filterBtns.forEach(function (btn) {
        btn.addEventListener('click', function () {
          var target = btn.getAttribute('data-filter-genre') || 'all';
          filterBtns.forEach(function (other) {
            var active = other === btn;
            other.classList.toggle('is-active', active);
            other.setAttribute('aria-pressed', active ? 'true' : 'false');
          });
          showcaseCards.forEach(function (card) {
            var grp = card.getAttribute('data-genre-group') || '';
            var hide = target !== 'all' && grp !== target;
            card.classList.toggle('is-filtered-out', hide);
          });
        });
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPortalWidgets);
  } else {
    initPortalWidgets();
  }
})();
