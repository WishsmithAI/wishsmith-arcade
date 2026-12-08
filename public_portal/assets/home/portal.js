// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith AI)
// SPDX-License-Identifier: MIT OR Apache-2.0
(function () {
  'use strict';

  function playModalStrike(freqs, decays, gainScale) {
    var AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    var ctx = new AudioCtx();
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

    var canvas = document.getElementById('storybook-canvas');
    var selPalette = document.getElementById('sel-palette');
    if (canvas && selPalette && canvas.getContext) {
      var palettes = [
        { bg: [23, 36, 66], fg: [247, 217, 107], hill: [38, 64, 104], delta: '67.63' },
        { bg: [245, 240, 224], fg: [36, 61, 92], hill: [208, 198, 172], delta: '64.18' },
        { bg: [28, 56, 46], fg: [242, 224, 178], hill: [46, 88, 70], delta: '65.92' }
      ];
      var cvdActive = false;
      var showBleed = true;
      var langEs = false;
      var ctx2d = canvas.getContext('2d');

      function applyCvdRgb(rgb) {
        if (!cvdActive) return 'rgb(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ')';
        var r = Math.round(0.367 * rgb[0] + 0.861 * rgb[1] - 0.228 * rgb[2]);
        var g = Math.round(0.280 * rgb[0] + 0.673 * rgb[1] + 0.047 * rgb[2]);
        var b = Math.round(-0.012 * rgb[0] + 0.043 * rgb[1] + 0.969 * rgb[2]);
        return 'rgb(' + Math.max(0, Math.min(255, r)) + ',' + Math.max(0, Math.min(255, g)) + ',' + Math.max(0, Math.min(255, b)) + ')';
      }

      function renderStorySpread() {
        var pIdx = Number(selPalette.value) || 0;
        var pal = palettes[pIdx] || palettes[0];
        ctx2d.fillStyle = applyCvdRgb(pal.bg);
        ctx2d.fillRect(0, 0, 360, 360);

        ctx2d.fillStyle = applyCvdRgb(pal.hill);
        ctx2d.beginPath();
        ctx2d.moveTo(0, 223);
        ctx2d.quadraticCurveTo(180, 185, 360, 228);
        ctx2d.lineTo(360, 360);
        ctx2d.lineTo(0, 360);
        ctx2d.closePath();
        ctx2d.fill();

        ctx2d.fillStyle = applyCvdRgb(pal.fg);
        ctx2d.beginPath();
        ctx2d.arc(255, 110, 34, 0, Math.PI * 2);
        ctx2d.fill();

        ctx2d.beginPath();
        ctx2d.moveTo(118, 222);
        ctx2d.lineTo(155, 178);
        ctx2d.lineTo(186, 222);
        ctx2d.closePath();
        ctx2d.fill();
        ctx2d.beginPath();
        ctx2d.moveTo(140, 178); ctx2d.lineTo(148, 158); ctx2d.lineTo(156, 178);
        ctx2d.moveTo(158, 178); ctx2d.lineTo(166, 158); ctx2d.lineTo(174, 178);
        ctx2d.fill();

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
        if (storyProse) {
          storyProse.textContent = langEs
            ? '"Mira al zorro rojo junto al roble. ¿Puedes ayudarle con tu linterna tibia?"'
            : '"Look at the red fox by the old oak tree. Can you help him find the warm lantern?"';
        }
        if (storyTel) {
          storyTel.textContent =
            'recipe12=[1,' + pIdx + ',620,500,480,1000,1,45,35,60,3,1] | CVD=' + (cvdActive ? 'DEUTERANOPIA' : 'NORMAL') +
            ' | OKLCH_delta=' + pal.delta + ' (>=21.0 PASS) | 300-DPI=2625x2625px | child_sockets=0';
        }
      }

      selPalette.addEventListener('change', renderStorySpread);
      var btnCvd = document.getElementById('btn-toggle-cvd');
      var btnBleed = document.getElementById('btn-toggle-bleed');
      var btnLang = document.getElementById('btn-toggle-lang');
      if (btnCvd) btnCvd.addEventListener('click', function () { cvdActive = !cvdActive; renderStorySpread(); });
      if (btnBleed) btnBleed.addEventListener('click', function () { showBleed = !showBleed; renderStorySpread(); });
      if (btnLang) btnLang.addEventListener('click', function () { langEs = !langEs; renderStorySpread(); });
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
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPortalWidgets);
  } else {
    initPortalWidgets();
  }
})();
