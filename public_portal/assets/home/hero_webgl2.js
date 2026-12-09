// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith AI)
// SPDX-License-Identifier: MIT OR Apache-2.0
(function () {
  'use strict';

  var BIOMES = {
    starlight: {
      id: 0,
      label: 'Starlight Foundry',
      playUrl: '/play/?game=skybridge_ik_mech_3d',
      skyTop: [0.03, 0.05, 0.14],
      skyBot: [0.11, 0.19, 0.36],
      water: [0.04, 0.11, 0.24],
      island: [0.18, 0.24, 0.38],
      crystal: [0.43, 0.91, 0.98],
      lantern: [0.98, 0.80, 0.34]
    },
    coral: {
      id: 1,
      label: 'Coral Glider Reef',
      playUrl: '/play/?game=biology_food_web_lab',
      skyTop: [0.04, 0.15, 0.24],
      skyBot: [0.14, 0.42, 0.48],
      water: [0.05, 0.28, 0.36],
      island: [0.22, 0.34, 0.38],
      crystal: [0.99, 0.56, 0.64],
      lantern: [0.37, 0.93, 0.84]
    },
    oak: {
      id: 2,
      label: 'Golden Oak Sanctuary',
      playUrl: '/play/?game=lantern_fox_reading_town',
      skyTop: [0.08, 0.12, 0.16],
      skyBot: [0.34, 0.26, 0.16],
      water: [0.09, 0.17, 0.16],
      island: [0.24, 0.30, 0.20],
      crystal: [0.96, 0.79, 0.36],
      lantern: [1.0, 0.66, 0.28]
    }
  };

  var VERT_SRC = [
    '#version 300 es',
    'precision highp float;',
    'out vec2 vUv;',
    'void main() {',
    '  vec2 p = vec2((gl_VertexID == 1) ? 3.0 : -1.0, (gl_VertexID == 2) ? 3.0 : -1.0);',
    '  vUv = p * 0.5 + 0.5;',
    '  gl_Position = vec4(p, 0.0, 1.0);',
    '}'
  ].join('\n');

  var FRAG_SRC = [
    '#version 300 es',
    'precision highp float;',
    'in vec2 vUv;',
    'out vec4 fragColor;',
    'uniform vec2 uRes;',
    'uniform float uTime;',
    'uniform vec2 uOrbit;',
    'uniform vec3 uSkyTop;',
    'uniform vec3 uSkyBot;',
    'uniform vec3 uWater;',
    'uniform vec3 uIsland;',
    'uniform vec3 uCrystal;',
    'uniform vec3 uLantern;',
    'uniform float uBiomeId;',
    '',
    'mat2 rot2(float a) {',
    '  float c = cos(a), s = sin(a);',
    '  return mat2(c, -s, s, c);',
    '}',
    '',
    'float hash21(vec2 p) {',
    '  p = fract(p * vec2(123.34, 456.21));',
    '  p += dot(p, p + 45.32);',
    '  return fract(p.x * p.y);',
    '}',
    '',
    'float sdBox(vec3 p, vec3 b) {',
    '  vec3 q = abs(p) - b;',
    '  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0);',
    '}',
    '',
    'float sdOcta(vec3 p, float s) {',
    '  p = abs(p);',
    '  return (p.x + p.y + p.z - s) * 0.57735027;',
    '}',
    '',
    'vec2 opU(vec2 a, vec2 b) { return (a.x < b.x) ? a : b; }',
    '',
    'vec3 lanternPos(int idx, float t) {',
    '  float fi = float(idx);',
    '  float ang = t * (0.55 + fi * 0.14) + fi * 2.0943951;',
    '  float rad = 2.05 + 0.25 * sin(t * 0.8 + fi * 1.7);',
    '  float y = 0.55 + 0.32 * sin(t * 1.3 + fi * 2.1);',
    '  return vec3(cos(ang) * rad, y, sin(ang) * rad);',
    '}',
    '',
    'vec2 mapScene(vec3 p) {',
    '  float bob = sin(uTime * 0.9) * 0.07;',
    '  vec3 q = p - vec3(0.0, bob, 0.0);',
    '',
    '  // Stepped floating voxel-crystal island base',
    '  float baseTop = sdBox(q - vec3(0.0, 0.0, 0.0), vec3(1.22, 0.18, 1.22)) - 0.04;',
    '  float baseMid = sdBox(q - vec3(0.0, -0.26, 0.0), vec3(0.92, 0.18, 0.92)) - 0.04;',
    '  float baseBot = sdBox(q - vec3(0.0, -0.54, 0.0), vec3(0.56, 0.20, 0.56)) - 0.03;',
    '  float baseTip = sdOcta(q - vec3(0.0, -0.82, 0.0), 0.42);',
    '  float island = min(min(baseTop, baseMid), min(baseBot, baseTip));',
    '',
    '  // Terraced sanctuary steps & side monolith blocks',
    '  float terrace = sdBox(q - vec3(-0.36, 0.26, -0.25), vec3(0.52, 0.12, 0.48)) - 0.02;',
    '  float archL = sdBox(q - vec3(-0.62, 0.62, -0.45), vec3(0.11, 0.34, 0.11)) - 0.015;',
    '  float archR = sdBox(q - vec3(-0.10, 0.62, -0.45), vec3(0.11, 0.34, 0.11)) - 0.015;',
    '  float archTop = sdBox(q - vec3(-0.36, 0.96, -0.45), vec3(0.39, 0.09, 0.13)) - 0.015;',
    '  island = min(island, min(terrace, min(min(archL, archR), archTop)));',
    '',
    '  // Floating satellite voxel islets',
    '  vec3 s1 = q - vec3(1.55, 0.15 + 0.12 * sin(uTime * 1.1), -0.65);',
    '  vec3 s2 = q - vec3(-1.48, -0.10 + 0.10 * cos(uTime * 0.95), 0.78);',
    '  island = min(island, min(sdBox(s1, vec3(0.24, 0.14, 0.24)) - 0.02, sdBox(s2, vec3(0.20, 0.12, 0.20)) - 0.02));',
    '',
    '  vec2 res = vec2(island, 1.0);',
    '',
    '  // Central spinning crystal spire & side shards',
    '  vec3 cp = q - vec3(0.34, 0.78 + 0.09 * sin(uTime * 1.5), 0.18);',
    '  cp.xz = rot2(uTime * 0.45) * cp.xz;',
    '  float spire = sdOcta(cp * vec3(1.55, 0.68, 1.55), 0.62) * 0.65;',
    '  vec3 cp2 = q - vec3(-0.36, 0.56, -0.45);',
    '  cp2.xz = rot2(-uTime * 0.7) * cp2.xz;',
    '  float gem = sdOcta(cp2 * vec3(1.2, 0.9, 1.2), 0.22) * 0.8;',
    '  vec3 cp3 = q - vec3(0.66, 0.44, -0.42);',
    '  cp3.xz = rot2(0.4) * cp3.xz;',
    '  float shard = sdOcta(cp3 * vec3(1.8, 0.75, 1.8), 0.34) * 0.65;',
    '  res = opU(res, vec2(min(spire, min(gem, shard)), 2.0));',
    '',
    '  // Three orbiting golden lantern beacons',
    '  float dL = 1e5;',
    '  for (int i = 0; i < 3; i++) {',
    '    vec3 lp = lanternPos(i, uTime);',
    '    dL = min(dL, length(p - lp) - 0.10);',
    '  }',
    '  res = opU(res, vec2(dL, 3.0));',
    '  return res;',
    '}',
    '',
    'vec3 calcNormal(vec3 p) {',
    '  vec2 e = vec2(0.0025, -0.0025);',
    '  return normalize(',
    '    e.xyy * mapScene(p + e.xyy).x +',
    '    e.yyx * mapScene(p + e.yyx).x +',
    '    e.yxy * mapScene(p + e.yxy).x +',
    '    e.xxx * mapScene(p + e.xxx).x',
    '  );',
    '}',
    '',
    'vec3 renderSky(vec3 rd) {',
    '  float h = clamp(rd.y * 0.95 + 0.18, 0.0, 1.0);',
    '  vec3 col = mix(uSkyBot, uSkyTop, pow(h, 0.72));',
    '  // Horizon atmospheric glow',
    '  float hor = exp(-abs(rd.y) * 9.5);',
    '  col += mix(uCrystal, uLantern, 0.5) * hor * 0.24;',
    '  // Starlight field',
    '  if (rd.y > 0.02) {',
    '    vec2 sg = floor(rd.xz / (rd.y + 0.18) * 34.0);',
    '    float st = hash21(sg);',
    '    if (st > 0.972) {',
    '      float tw = 0.55 + 0.45 * sin(uTime * 3.0 + st * 90.0);',
    '      float starMask = smoothstep(0.05, 0.35, rd.y) * (1.0 - 0.35 * step(1.5, uBiomeId));',
    '      col += vec3(0.95, 0.97, 1.0) * tw * starMask * 0.85;',
    '    }',
    '  }',
    '  return col;',
    '}',
    '',
    'void main() {',
    '  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;',
    '  float yaw = uTime * 0.22 + uOrbit.x * 1.45;',
    '  float pitch = clamp(0.24 + uOrbit.y * 0.55, -0.04, 0.72);',
    '  float dist = 4.95;',
    '  vec3 ro = vec3(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch)) * dist + vec3(0.0, 0.22, 0.0);',
    '  vec3 ta = vec3(0.0, 0.12, 0.0);',
    '  vec3 ww = normalize(ta - ro);',
    '  vec3 uu = normalize(cross(ww, vec3(0.0, 1.0, 0.0)));',
    '  vec3 vv = cross(uu, ww);',
    '  vec3 rd = normalize(uv.x * uu + uv.y * vv + 1.55 * ww);',
    '',
    '  vec3 col = renderSky(rd);',
    '  float waterY = -1.28;',
    '  float tWater = (rd.y < -0.002) ? (waterY - ro.y) / rd.y : 1e5;',
    '',
    '  // Raymarch solid diorama',
    '  float t = 0.0;',
    '  float matId = -1.0;',
    '  float lanternGlow = 0.0;',
    '  for (int i = 0; i < 58; i++) {',
    '    vec3 p = ro + rd * t;',
    '    vec2 h = mapScene(p);',
    '    if (h.x < 0.0025) {',
    '      matId = h.y;',
    '      break;',
    '    }',
    '    t += h.x * 0.92;',
    '    if (t > 14.0 || t > tWater) break;',
    '  }',
    '',
    '  // Additive volumetric halo for orbiting lanterns',
    '  for (int i = 0; i < 3; i++) {',
    '    vec3 lp = lanternPos(i, uTime);',
    '    vec3 toL = lp - ro;',
    '    float proj = max(dot(toL, rd), 0.0);',
    '    if (proj < min(t, tWater) + 0.35) {',
    '      float dRay = length(toL - rd * proj);',
    '      lanternGlow += 0.015 / (dRay * dRay + 0.022);',
    '    }',
    '  }',
    '',
    '  vec3 sunDir = normalize(vec3(0.55, 0.78, -0.42));',
    '',
    '  if (matId > 0.0 && t < tWater) {',
    '    vec3 p = ro + rd * t;',
    '    vec3 n = calcNormal(p);',
    '    float diff = max(dot(n, sunDir), 0.0);',
    '    float rim = pow(1.0 - max(dot(n, -rd), 0.0), 3.0);',
    '    float ao = clamp(0.45 + 0.55 * n.y, 0.25, 1.0);',
    '',
    '    vec3 lLight = vec3(0.0);',
    '    for (int i = 0; i < 3; i++) {',
    '      vec3 lp = lanternPos(i, uTime);',
    '      vec3 ld = lp - p;',
    '      float ldist = length(ld);',
    '      float att = 1.0 / (1.0 + 0.65 * ldist * ldist);',
    '      lLight += uLantern * max(dot(n, ld / max(ldist, 0.001)), 0.0) * att * 0.95;',
    '    }',
    '',
    '    if (matId < 1.5) {',
    '      // Stylized voxel island stone/moss',
    '      float topCap = smoothstep(0.55, 0.85, n.y);',
    '      vec3 baseC = mix(uIsland * 0.72, uIsland * 1.25 + uCrystal * 0.14, topCap);',
    '      col = baseC * (0.32 * ao + 0.75 * diff) + lLight * 0.75 + uCrystal * rim * 0.24;',
    '    } else if (matId < 2.5) {',
    '      // Luminous crystal spire',
    '      vec3 refD = reflect(rd, n);',
    '      float spec = pow(max(dot(refD, sunDir), 0.0), 28.0);',
    '      col = uCrystal * (0.48 + 0.58 * diff + 0.85 * rim) + vec3(1.0) * spec * 0.7 + lLight * 0.5;',
    '    } else {',
    '      // Orbiting golden lantern core',
    '      col = uLantern * 1.65 + vec3(0.35);',
    '    }',
    '    float fog = 1.0 - exp(-0.009 * t * t);',
    '    col = mix(col, uSkyBot, clamp(fog, 0.0, 0.75));',
    '  } else if (tWater < 45.0) {',
    '    // Shimmering reflective ocean horizon',
    '    vec3 wp = ro + rd * tWater;',
    '    float w1 = sin(wp.x * 2.8 + uTime * 1.8) * cos(wp.z * 2.4 - uTime * 1.4);',
    '    float w2 = sin(wp.x * 6.5 - wp.z * 5.2 + uTime * 2.6) * 0.35;',
    '    vec3 wn = normalize(vec3((w1 + w2) * 0.065, 1.0, (w1 - w2) * 0.065));',
    '    vec3 refl = reflect(rd, wn);',
    '    float fres = 0.12 + 0.88 * pow(1.0 - max(dot(-rd, wn), 0.0), 4.0);',
    '    vec3 skyR = renderSky(refl);',
    '    // Crystal & lantern water shimmer',
    '    float islDist = length(wp.xz);',
    '    float glowR = exp(-islDist * 0.42) * 0.55;',
    '    vec3 waterCol = mix(uWater, skyR, fres);',
    '    waterCol += uCrystal * glowR * (0.6 + 0.4 * w1) + uLantern * exp(-abs(islDist - 2.0) * 1.4) * 0.32;',
    '    float wFog = 1.0 - exp(-0.0038 * tWater * tWater);',
    '    col = mix(waterCol, uSkyBot, clamp(wFog, 0.0, 0.92));',
    '  }',
    '',
    '  col += uLantern * lanternGlow * 0.38;',
    '  // Subtle vignette & ACES-like tone map',
    '  vec2 qv = vUv * (1.0 - vUv);',
    '  col *= 0.84 + 0.16 * pow(16.0 * qv.x * qv.y, 0.25);',
    '  col = col / (col + vec3(0.85));',
    '  col = pow(max(col, 0.0), vec3(0.88));',
    '  fragColor = vec4(col, 1.0);',
    '}'
  ].join('\n');

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpVec3(out, cur, dst, t) {
    out[0] = lerp(cur[0], dst[0], t);
    out[1] = lerp(cur[1], dst[1], t);
    out[2] = lerp(cur[2], dst[2], t);
  }

  function compileShader(gl, type, src) {
    var sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  function createProgram(gl, vsSrc, fsSrc) {
    var vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
    var fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;
    var prog = gl.createProgram();
    if (!prog) return null;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      return null;
    }
    return prog;
  }

  function rgbCss(v, alpha) {
    var r = Math.round(Math.max(0, Math.min(255, v[0] * 255)));
    var g = Math.round(Math.max(0, Math.min(255, v[1] * 255)));
    var b = Math.round(Math.max(0, Math.min(255, v[2] * 255)));
    return alpha === undefined
      ? 'rgb(' + r + ',' + g + ',' + b + ')'
      : 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
  }

  function initHeroDiorama() {
    var canvas = document.getElementById('hero-webgl2-canvas');
    if (!canvas) return;
    var fpsPill = document.getElementById('hero-fps-pill');
    var fullscreenLink = document.getElementById('hero-fullscreen-link');
    var biomeButtons = document.querySelectorAll('[data-hero-biome]');

    var targetBiome = BIOMES.starlight;
    var cur = {
      skyTop: targetBiome.skyTop.slice(),
      skyBot: targetBiome.skyBot.slice(),
      water: targetBiome.water.slice(),
      island: targetBiome.island.slice(),
      crystal: targetBiome.crystal.slice(),
      lantern: targetBiome.lantern.slice(),
      biomeId: targetBiome.id
    };

    var gl = null;
    try {
      gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    } catch (_err) {
      gl = null;
    }

    var prog = gl ? createProgram(gl, VERT_SRC, FRAG_SRC) : null;
    var modeLabel = prog ? 'WebGL2' : 'Canvas2D';
    var vao = null;
    var loc = null;
    var ctx2d = null;

    if (gl && prog) {
      vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.useProgram(prog);
      loc = {
        uRes: gl.getUniformLocation(prog, 'uRes'),
        uTime: gl.getUniformLocation(prog, 'uTime'),
        uOrbit: gl.getUniformLocation(prog, 'uOrbit'),
        uSkyTop: gl.getUniformLocation(prog, 'uSkyTop'),
        uSkyBot: gl.getUniformLocation(prog, 'uSkyBot'),
        uWater: gl.getUniformLocation(prog, 'uWater'),
        uIsland: gl.getUniformLocation(prog, 'uIsland'),
        uCrystal: gl.getUniformLocation(prog, 'uCrystal'),
        uLantern: gl.getUniformLocation(prog, 'uLantern'),
        uBiomeId: gl.getUniformLocation(prog, 'uBiomeId')
      };
    } else {
      ctx2d = canvas.getContext('2d');
    }

    var currentFps = 60;

    function updateFpsPill() {
      if (fpsPill) {
        fpsPill.textContent = currentFps + ' FPS · ' + modeLabel + ' · ' + targetBiome.label;
      }
    }

    var orbitOffset = { x: 0, y: 0 };
    var hoverParallax = { x: 0, y: 0 };
    var orbitVel = { x: 0, y: 0 };
    var orbitCur = { x: 0, y: 0 };
    var dragging = false;
    var lastPtr = { x: 0, y: 0 };

    function setBiome(key) {
      if (!BIOMES[key]) return;
      targetBiome = BIOMES[key];
      for (var i = 0; i < biomeButtons.length; i++) {
        var btn = biomeButtons[i];
        var active = btn.getAttribute('data-hero-biome') === key;
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        if (active) {
          btn.classList.add('is-active');
        } else {
          btn.classList.remove('is-active');
        }
      }
      if (fullscreenLink && targetBiome.playUrl) {
        fullscreenLink.setAttribute('href', targetBiome.playUrl);
      }
      updateFpsPill();
    }

    for (var b = 0; b < biomeButtons.length; b++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          setBiome(btn.getAttribute('data-hero-biome'));
        });
      })(biomeButtons[b]);
    }

    function updateHoverParallax(clientX, clientY) {
      var rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var nx = ((clientX - rect.left) / rect.width) * 2 - 1;
      var ny = ((clientY - rect.top) / rect.height) * 2 - 1;
      hoverParallax.x = nx * 0.35;
      hoverParallax.y = -ny * 0.22;
    }

    canvas.addEventListener('pointerdown', function (ev) {
      dragging = true;
      orbitVel.x = 0;
      orbitVel.y = 0;
      lastPtr.x = ev.clientX;
      lastPtr.y = ev.clientY;
      if (typeof canvas.setPointerCapture === 'function') {
        try {
          canvas.setPointerCapture(ev.pointerId);
        } catch (_e) {
          // ignore
        }
      }
    });

    function endDrag(ev) {
      if (!dragging) return;
      dragging = false;
      if (ev && typeof canvas.releasePointerCapture === 'function') {
        try {
          canvas.releasePointerCapture(ev.pointerId);
        } catch (_e) {
          // ignore
        }
      }
    }

    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);

    canvas.addEventListener('pointermove', function (ev) {
      if (dragging) {
        var rect = canvas.getBoundingClientRect();
        var dx = (ev.clientX - lastPtr.x) / Math.max(rect.width, 1);
        var dy = (ev.clientY - lastPtr.y) / Math.max(rect.height, 1);
        lastPtr.x = ev.clientX;
        lastPtr.y = ev.clientY;
        orbitOffset.x += dx * 2.6;
        orbitOffset.y = Math.max(-0.55, Math.min(0.65, orbitOffset.y - dy * 1.55));
        orbitVel.x = lerp(orbitVel.x, dx * 2.0, 0.55);
        orbitVel.y = lerp(orbitVel.y, -dy * 1.15, 0.55);
      } else {
        updateHoverParallax(ev.clientX, ev.clientY);
      }
    });

    canvas.addEventListener('touchmove', function (ev) {
      if (!dragging && ev.touches && ev.touches.length > 0) {
        updateHoverParallax(ev.touches[0].clientX, ev.touches[0].clientY);
      }
    }, { passive: true });

    function syncSize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      var rect = canvas.getBoundingClientRect();
      var w = Math.max(320, Math.round((rect.width || 720) * dpr));
      var h = Math.max(200, Math.round((rect.height || 420) * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      if (gl && prog) {
        gl.viewport(0, 0, canvas.width, canvas.height);
      }
    }

    function renderFallback2D(t) {
      if (!ctx2d) return;
      var w = canvas.width;
      var h = canvas.height;
      var horiz = h * 0.64;

      var skyGrad = ctx2d.createLinearGradient(0, 0, 0, horiz);
      skyGrad.addColorStop(0, rgbCss(cur.skyTop));
      skyGrad.addColorStop(1, rgbCss(cur.skyBot));
      ctx2d.fillStyle = skyGrad;
      ctx2d.fillRect(0, 0, w, horiz);

      var seaGrad = ctx2d.createLinearGradient(0, horiz, 0, h);
      seaGrad.addColorStop(0, rgbCss(cur.skyBot));
      seaGrad.addColorStop(1, rgbCss(cur.water));
      ctx2d.fillStyle = seaGrad;
      ctx2d.fillRect(0, horiz, w, h - horiz);

      // Stars
      ctx2d.fillStyle = 'rgba(244,246,251,0.75)';
      for (var s = 0; s < 36; s++) {
        var sx = ((s * 97.3) % 1) * w;
        var sy = ((s * 53.7) % 1) * horiz * 0.85;
        ctx2d.fillRect(sx, sy, 2, 2);
      }

      var cx = w * 0.5 + orbitCur.x * 38;
      var cy = h * 0.52 + Math.sin(t * 1.1) * 7 + orbitCur.y * 18;

      // Floating island polygon
      ctx2d.fillStyle = rgbCss(cur.island);
      ctx2d.beginPath();
      ctx2d.moveTo(cx - 110, cy);
      ctx2d.lineTo(cx, cy - 36);
      ctx2d.lineTo(cx + 110, cy);
      ctx2d.lineTo(cx + 68, cy + 54);
      ctx2d.lineTo(cx, cy + 88);
      ctx2d.lineTo(cx - 68, cy + 54);
      ctx2d.closePath();
      ctx2d.fill();

      // Crystal spire
      ctx2d.fillStyle = rgbCss(cur.crystal);
      ctx2d.beginPath();
      ctx2d.moveTo(cx + 14, cy - 115);
      ctx2d.lineTo(cx + 52, cy - 22);
      ctx2d.lineTo(cx + 14, cy + 4);
      ctx2d.lineTo(cx - 24, cy - 22);
      ctx2d.closePath();
      ctx2d.fill();

      // Orbiting lanterns
      for (var i = 0; i < 3; i++) {
        var ang = t * (0.7 + i * 0.15) + i * 2.094;
        var lx = cx + Math.cos(ang) * 155;
        var ly = cy - 26 + Math.sin(ang * 1.4) * 32;
        ctx2d.fillStyle = rgbCss(cur.lantern, 0.3);
        ctx2d.beginPath();
        ctx2d.arc(lx, ly, 16, 0, Math.PI * 2);
        ctx2d.fill();
        ctx2d.fillStyle = rgbCss(cur.lantern);
        ctx2d.beginPath();
        ctx2d.arc(lx, ly, 6, 0, Math.PI * 2);
        ctx2d.fill();
      }
    }

    var startMs = performance.now();
    var fpsFrames = 0;
    var fpsLastMs = startMs;

    function tick(nowMs) {
      syncSize();
      var t = (nowMs - startMs) * 0.001;
      if (!dragging) {
        orbitOffset.x += orbitVel.x;
        orbitOffset.y = Math.max(-0.55, Math.min(0.65, orbitOffset.y + orbitVel.y));
        orbitVel.x *= 0.92;
        orbitVel.y *= 0.92;
        if (Math.abs(orbitVel.x) < 0.0002) orbitVel.x = 0;
        if (Math.abs(orbitVel.y) < 0.0002) orbitVel.y = 0;
      }
      var targetX = orbitOffset.x + hoverParallax.x;
      var targetY = Math.max(-0.55, Math.min(0.65, orbitOffset.y + hoverParallax.y));
      orbitCur.x = lerp(orbitCur.x, targetX, dragging ? 0.24 : 0.10);
      orbitCur.y = lerp(orbitCur.y, targetY, dragging ? 0.24 : 0.10);

      lerpVec3(cur.skyTop, cur.skyTop, targetBiome.skyTop, 0.06);
      lerpVec3(cur.skyBot, cur.skyBot, targetBiome.skyBot, 0.06);
      lerpVec3(cur.water, cur.water, targetBiome.water, 0.06);
      lerpVec3(cur.island, cur.island, targetBiome.island, 0.06);
      lerpVec3(cur.crystal, cur.crystal, targetBiome.crystal, 0.06);
      lerpVec3(cur.lantern, cur.lantern, targetBiome.lantern, 0.06);
      cur.biomeId = lerp(cur.biomeId, targetBiome.id, 0.08);

      if (gl && prog && loc) {
        gl.useProgram(prog);
        gl.bindVertexArray(vao);
        gl.uniform2f(loc.uRes, canvas.width, canvas.height);
        gl.uniform1f(loc.uTime, t);
        gl.uniform2f(loc.uOrbit, orbitCur.x, orbitCur.y);
        gl.uniform3fv(loc.uSkyTop, cur.skyTop);
        gl.uniform3fv(loc.uSkyBot, cur.skyBot);
        gl.uniform3fv(loc.uWater, cur.water);
        gl.uniform3fv(loc.uIsland, cur.island);
        gl.uniform3fv(loc.uCrystal, cur.crystal);
        gl.uniform3fv(loc.uLantern, cur.lantern);
        gl.uniform1f(loc.uBiomeId, cur.biomeId);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      } else {
        renderFallback2D(t);
      }

      fpsFrames += 1;
      if (nowMs - fpsLastMs >= 600) {
        currentFps = Math.max(1, Math.round((fpsFrames * 1000) / (nowMs - fpsLastMs)));
        fpsFrames = 0;
        fpsLastMs = nowMs;
        updateFpsPill();
      }
      window.requestAnimationFrame(tick);
    }

    updateFpsPill();
    window.requestAnimationFrame(tick);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initHeroDiorama);
  } else {
    initHeroDiorama();
  }
})();
