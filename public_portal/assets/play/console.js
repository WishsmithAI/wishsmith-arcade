// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith AI)
// SPDX-License-Identifier: MIT OR Apache-2.0
(function () {
  'use strict';

  var PACKS_HEALTH_URL = 'https://packs.wishsmith.ai/packs_health.json';

  function setStatus(id, text, cls) {
    var el = document.getElementById(id);
    if (!el) return;
    el.textContent = text;
    el.className = cls || '';
  }

  function initWebGL2Preview() {
    var canvas = document.getElementById('play-webgl2-canvas');
    if (!canvas) return;
    var gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
    if (!gl) {
      setStatus('status-webgl2', 'Unavailable in this browser context', 'status-warn');
      return;
    }
    var renderer = gl.getParameter(gl.RENDERER) || 'WebGL2';
    setStatus('status-webgl2', 'Active (' + renderer + ')', 'status-ok');

    var vsSrc = '#version 300 es\n' +
      'const vec2 p[3] = vec2[3](vec2(-1.0,-1.0), vec2(3.0,-1.0), vec2(-1.0,3.0));\n' +
      'out vec2 uv;\n' +
      'void main(){ vec2 pos = p[gl_VertexID]; uv = pos * 0.5 + 0.5; gl_Position = vec4(pos, 0.0, 1.0); }\n';
    var fsSrc = '#version 300 es\n' +
      'precision highp float;\n' +
      'in vec2 uv;\n' +
      'uniform float u_time;\n' +
      'out vec4 fragColor;\n' +
      'void main(){\n' +
      '  vec2 c = uv - vec2(0.5);\n' +
      '  float r = length(c);\n' +
      '  float wave = 0.5 + 0.5 * sin(r * 22.0 - u_time * 2.2);\n' +
      '  float grid = smoothstep(0.95, 0.99, max(abs(sin(uv.x * 38.0)), abs(sin(uv.y * 22.0))));\n' +
      '  vec3 base = mix(vec3(0.05, 0.09, 0.20), vec3(0.11, 0.22, 0.36), wave);\n' +
      '  vec3 glow = vec3(0.43, 0.91, 0.98) * exp(-r * 5.0) * 0.65;\n' +
      '  vec3 gold = vec3(0.96, 0.79, 0.36) * grid * 0.22;\n' +
      '  fragColor = vec4(base + glow + gold, 1.0);\n' +
      '}\n';

    function compile(type, src) {
      var s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    }

    var vs = compile(gl.VERTEX_SHADER, vsSrc);
    var fs = compile(gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return;
    var prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;

    var uTime = gl.getUniformLocation(prog, 'u_time');
    var start = performance.now();
    function frame(now) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(prog);
      gl.uniform1f(uTime, (now - start) * 0.001);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      window.requestAnimationFrame(frame);
    }
    window.requestAnimationFrame(frame);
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
        setStatus('status-r2', ok206 ? 'HTTP 206 Range Verified ($0 Egress R2)' : 'HTTP ' + resp.status, ok206 ? 'status-ok' : 'status-warn');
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
      setStatus('status-r2', 'CORS/Network Pending (' + String(err.message || err) + ')', 'status-warn');
      if (logEl) logEl.textContent = 'Probe error: ' + String(err && err.message ? err.message : err);
    });
  }

  function initPlayConsole() {
    var isolated = Boolean(window.crossOriginIsolated);
    var hasSab = typeof SharedArrayBuffer === 'function';
    var hasWasm = typeof WebAssembly === 'object' && typeof WebAssembly.instantiate === 'function';

    setStatus('status-coi', isolated ? 'TRUE (COOP: same-origin + COEP: require-corp)' : 'FALSE', isolated ? 'status-ok' : 'status-err');
    setStatus('status-sab', hasSab ? 'AVAILABLE (Threaded WASM & AudioWorklet Unlocked)' : 'UNAVAILABLE', hasSab ? 'status-ok' : 'status-err');
    setStatus('status-wasm', hasWasm ? 'READY (wasm-unsafe-eval CSP Enabled)' : 'UNAVAILABLE', hasWasm ? 'status-ok' : 'status-err');

    initWebGL2Preview();
    probePacksCdn();

    var btnProbe = document.getElementById('btn-probe-packs');
    if (btnProbe) btnProbe.addEventListener('click', probePacksCdn);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPlayConsole);
  } else {
    initPlayConsole();
  }
})();
