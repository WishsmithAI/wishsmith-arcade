// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith AI)
// SPDX-License-Identifier: MIT OR Apache-2.0
// Clean-room, zero-dependency, 60 FPS interactive 8-world Playable Deck (WebGL2 + Canvas2D + Procedural WebAudio).

(function () {
  'use strict';

  var PACKS_ORIGIN = 'https://packs.wishsmith.ai';
  var W = 960;
  var H = 540;

  var WORLDS = [
    {
      slug: 'skybridge_ik_mech_3d',
      title: 'Skybridge IK Mech & Coral Glider 3D',
      engine: 'webgl2',
      mode: 'WebGL2 #version 300 es',
      controlsHint: 'WASD / Arrows or Mouse steer · Space Boost · Q Theme',
      sprites: ['vehicle_airship_cozy', 'prop_flag_beacon']
    },
    {
      slug: 'castle_fortress_voxel',
      title: 'Castle Fortress Voxel Architect',
      engine: 'canvas2d',
      mode: 'Isometric 12×8 · 4 Materials',
      controlsHint: 'Click or WASD + Space build · Q remove · 1-4 material · Z undo',
      sprites: ['voxel_brick', 'medieval_castle_blue']
    },
    {
      slug: 'canyon_drift_kart',
      title: 'Canyon Drift Turbo Kart',
      engine: 'canvas2d',
      mode: '3-Lap Circuit · Boost Pads',
      controlsHint: 'W/Up gas · A/D steer · Space drift-boost · Mouse steers',
      sprites: ['vehicle_kart_racer', 'vehicle_kart_green', 'vehicle_kart_purple', 'race_boost_pad']
    },
    {
      slug: 'starlight_coop_joust',
      title: 'Couch Co-Op Starlight Rescue',
      engine: 'canvas2d',
      mode: '1P Buddy AI / 2P Local Co-Op',
      controlsHint: 'P1 WASD · P2 Arrows (2P mode) · Space tether pulse',
      sprites: ['char_knight', 'char_mage', 'plat_star_coin']
    },
    {
      slug: 'clockwork_domino_foundry',
      title: 'Clockwork Domino Contraption',
      engine: 'canvas2d',
      mode: 'Physics Chain · Golden Bell',
      controlsHint: 'Click place domino · Q cycle piece/undo · Space/Enter launch marble',
      sprites: ['plat_spring_bumper', 'prop_flag_beacon']
    },
    {
      slug: 'math_quarry_fractions',
      title: 'Math Quarry Fractions Lab',
      engine: 'canvas2d',
      mode: 'STEM Grades 2–6 · Fraction Bridge',
      controlsHint: 'Click slab or keys 1–6 add · Q/Z undo · H hint ruler',
      sprites: ['platform_stone']
    },
    {
      slug: 'biology_food_web_lab',
      title: 'Reef & Meadow Food-Web Lab',
      engine: 'canvas2d',
      mode: 'STEM Grades 3–8 · 30s Equilibrium',
      controlsHint: 'Left/Right sunlight · Up/Down nutrients · Space seed · Q biome',
      sprites: ['animal_clownfish', 'animal_turtle']
    },
    {
      slug: 'lantern_fox_reading_town',
      title: 'Lantern Fox Bilingual Reading',
      engine: 'canvas2d',
      mode: 'Grades K–3 · EN/ES (tú) Dolch · OKLCH',
      controlsHint: 'Click word stone or WASD/Arrows · Q/L flip EN ↔ ES (tú)',
      sprites: ['animal_fox']
    }
  ];

  // =========================================================================
  // Procedural WebAudio Engine (0 KB Audio Blobs)
  // =========================================================================
  var SoundEngine = (function () {
    var ctx = null;
    var enabled = false;
    var musicTimer = null;
    var step = 0;
    var melody = [261.63, 329.63, 392.0, 523.25, 440.0, 392.0, 329.63, 293.66];

    function ensureCtx() {
      if (!ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        try {
          ctx = new AC();
        } catch (e) {
          return null;
        }
      }
      if (ctx.state === 'suspended') {
        try { ctx.resume(); } catch (e) {}
      }
      return ctx;
    }

    function playTone(freq, endFreq, dur, type, gainPeak, delay) {
      if (!enabled) return;
      var ac = ensureCtx();
      if (!ac) return;
      var now = ac.currentTime + (delay || 0);
      var osc = ac.createOscillator();
      var gain = ac.createGain();
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq && endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + dur);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak || 0.12, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    function sfx(name) {
      if (!enabled) return;
      if (name === 'putt') {
        playTone(190, 110, 0.09, 'triangle', 0.14);
      } else if (name === 'coin') {
        playTone(659.25, 659.25, 0.08, 'sine', 0.11, 0);
        playTone(987.77, 1046.5, 0.16, 'triangle', 0.12, 0.06);
      } else if (name === 'boost') {
        playTone(220, 660, 0.22, 'sawtooth', 0.07, 0);
        playTone(330, 880, 0.20, 'triangle', 0.08, 0.04);
      } else if (name === 'jump') {
        playTone(240, 540, 0.14, 'triangle', 0.11);
      } else if (name === 'chime') {
        playTone(587.33, 587.33, 0.18, 'sine', 0.10, 0);
        playTone(880.0, 880.0, 0.26, 'triangle', 0.09, 0.05);
      } else if (name === 'victory') {
        playTone(523.25, 523.25, 0.12, 'triangle', 0.12, 0);
        playTone(659.25, 659.25, 0.12, 'triangle', 0.12, 0.10);
        playTone(783.99, 783.99, 0.14, 'triangle', 0.12, 0.20);
        playTone(1046.5, 1046.5, 0.32, 'sine', 0.13, 0.30);
      } else if (name === 'bump') {
        playTone(150, 75, 0.12, 'square', 0.07);
      }
    }

    function startMusic() {
      stopMusic();
      musicTimer = window.setInterval(function () {
        if (!enabled) return;
        var note = melody[step % melody.length];
        var bass = step % 4 === 0 ? note * 0.5 : 0;
        playTone(note, note * 1.002, 0.26, 'triangle', 0.028, 0);
        if (bass > 60) {
          playTone(bass, bass, 0.34, 'sine', 0.025, 0);
        }
        step++;
      }, 340);
    }

    function stopMusic() {
      if (musicTimer !== null) {
        window.clearInterval(musicTimer);
        musicTimer = null;
      }
    }

    function toggle() {
      enabled = !enabled;
      if (enabled) {
        ensureCtx();
        sfx('chime');
        startMusic();
      } else {
        stopMusic();
      }
      return enabled;
    }

    return {
      sfx: sfx,
      toggle: toggle,
      isEnabled: function () { return enabled; }
    };
  })();

  // =========================================================================
  // COEP-Safe R2 Pantry Sprite & Pack.json Loader
  // =========================================================================
  var spriteCache = Object.create(null);
  var packCache = Object.create(null);

  function loadSprite(id) {
    if (!id) return null;
    if (spriteCache[id]) return spriteCache[id];
    var entry = { img: null, ready: false, failed: false };
    var img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = function () {
      entry.img = img;
      entry.ready = true;
    };
    img.onerror = function () {
      entry.failed = true;
    };
    img.src = PACKS_ORIGIN + '/sprites/' + encodeURIComponent(id) + '.png';
    spriteCache[id] = entry;
    return entry;
  }

  function preloadWorldSprites(worldMeta) {
    if (!worldMeta || !worldMeta.sprites) return;
    for (var i = 0; i < worldMeta.sprites.length; i++) {
      loadSprite(worldMeta.sprites[i]);
    }
  }

  function drawSpriteOrFallback(ctx, spriteId, cx, cy, w, h, fallbackFn, angle) {
    var entry = spriteCache[spriteId] || loadSprite(spriteId);
    if (entry && entry.ready && entry.img) {
      ctx.save();
      ctx.translate(cx, cy);
      if (angle) ctx.rotate(angle);
      ctx.drawImage(entry.img, -w * 0.5, -h * 0.5, w, h);
      ctx.restore();
      return true;
    }
    if (fallbackFn) {
      ctx.save();
      ctx.translate(cx, cy);
      if (angle) ctx.rotate(angle);
      fallbackFn(ctx, w, h);
      ctx.restore();
    }
    return false;
  }

  function fetchWorldPack(slug, onLoaded) {
    if (packCache[slug]) {
      if (onLoaded) onLoaded(packCache[slug]);
      return;
    }
    var url = PACKS_ORIGIN + '/games/' + encodeURIComponent(slug) + '/pack.json';
    fetch(url, { mode: 'cors' })
      .then(function (resp) {
        if (!resp.ok) throw new Error('HTTP ' + resp.status);
        return resp.json();
      })
      .then(function (data) {
        packCache[slug] = { ok: true, data: data };
        if (onLoaded) onLoaded(packCache[slug]);
      })
      .catch(function () {
        packCache[slug] = { ok: false, data: null };
        if (onLoaded) onLoaded(packCache[slug]);
      });
  }

  // =========================================================================
  // #r= Remix Hash Codec (Zero eval, bounded sanitization)
  // =========================================================================
  function encodeBase64Url(str) {
    try {
      var bytes = new TextEncoder().encode(str);
      var bin = '';
      for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    } catch (e) {
      return '';
    }
  }

  function decodeBase64Url(b64) {
    try {
      var padded = b64.replace(/-/g, '+').replace(/_/g, '/');
      while (padded.length % 4) padded += '=';
      var bin = atob(padded);
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return new TextDecoder().decode(bytes);
    } catch (e) {
      return '';
    }
  }

  function parseRemixHash(hashStr) {
    var clean = { theme: 0, speed: 1.0, title: '' };
    if (!hashStr) return clean;
    var m = String(hashStr).match(/#r=([A-Za-z0-9_-]+)/);
    if (!m) return clean;
    try {
      var obj = JSON.parse(decodeBase64Url(m[1]));
      if (obj && typeof obj === 'object') {
        if (typeof obj.theme === 'number' && isFinite(obj.theme)) {
          clean.theme = Math.max(0, Math.min(3, Math.floor(obj.theme)));
        }
        if (typeof obj.speed === 'number' && isFinite(obj.speed)) {
          clean.speed = Math.max(0.75, Math.min(1.4, Math.round(obj.speed * 100) / 100));
        }
        if (typeof obj.title === 'string') {
          clean.title = obj.title.replace(/[^\w\s\-!?.,]/g, '').slice(0, 38).trim();
        }
      }
    } catch (e) {}
    return clean;
  }

  // Shared drawing helpers
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawBanner(ctx, text, subtext, accent) {
    ctx.save();
    ctx.fillStyle = 'rgba(10, 16, 32, 0.86)';
    roundRect(ctx, W * 0.5 - 240, 18, 480, 62, 12);
    ctx.fill();
    ctx.strokeStyle = accent || '#f6c95d';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = accent || '#f6c95d';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(text, W * 0.5, 44);
    ctx.fillStyle = '#d9e3f8';
    ctx.font = '13px ui-monospace, monospace';
    ctx.fillText(subtext || '', W * 0.5, 66);
    ctx.restore();
  }

  // =========================================================================
  // WORLD 1: skybridge_ik_mech_3d (Real WebGL2 #version 300 es 3D Glider)
  // =========================================================================
  function createSkybridgeWorld(engine) {
    var gl = null;
    var prog = null;
    var locs = null;
    var webglReady = false;
    var yaw = 0;
    var pitch = 0;
    var boost = 0;
    var dist = 0;
    var beacons = 0;
    var streak = 0;
    var ring = { x: 0.15, y: 0.05, z: 1.0 };
    var flash = 0;
    var themeIdx = 0;

    var vsSrc =
      '#version 300 es\n' +
      'const vec2 p[3] = vec2[3](vec2(-1.0,-1.0), vec2(3.0,-1.0), vec2(-1.0,3.0));\n' +
      'out vec2 v_uv;\n' +
      'void main(){ vec2 pos = p[gl_VertexID]; v_uv = pos * 0.5 + 0.5; gl_Position = vec4(pos, 0.0, 1.0); }\n';

    var fsSrc =
      '#version 300 es\n' +
      'precision highp float;\n' +
      'in vec2 v_uv;\n' +
      'uniform float u_time;\n' +
      'uniform vec2 u_res;\n' +
      'uniform vec2 u_steer;\n' +
      'uniform float u_boost;\n' +
      'uniform float u_theme;\n' +
      'uniform vec3 u_ring;\n' +
      'uniform float u_flash;\n' +
      'out vec4 fragColor;\n' +
      'float hash21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }\n' +
      'void main(){\n' +
      '  vec2 uv = (v_uv - 0.5) * vec2(u_res.x / u_res.y, 1.0);\n' +
      '  float bank = -u_steer.x * 0.32;\n' +
      '  float cb = cos(bank), sb = sin(bank);\n' +
      '  vec2 p = mat2(cb, -sb, sb, cb) * uv;\n' +
      '  float horizon = -0.05 - u_steer.y * 0.30;\n' +
      '  vec3 skyTop = mix(vec3(0.04, 0.09, 0.22), vec3(0.11, 0.06, 0.24), mod(u_theme, 2.0));\n' +
      '  vec3 skyHor = mix(vec3(0.16, 0.42, 0.56), vec3(0.88, 0.44, 0.36), clamp(u_theme * 0.35, 0.0, 1.0));\n' +
      '  vec3 col = mix(skyHor, skyTop, clamp((p.y - horizon) * 1.9 + 0.15, 0.0, 1.0));\n' +
      '  vec2 sunPos = vec2(-u_steer.x * 0.45, horizon + 0.24);\n' +
      '  float sunD = length(p - sunPos);\n' +
      '  col += vec3(1.0, 0.82, 0.45) * exp(-sunD * 7.0) * 0.85;\n' +
      '  col += vec3(0.42, 0.92, 0.98) * exp(-abs(p.y - horizon) * 14.0) * 0.32;\n' +
      '  if (p.y < horizon) {\n' +
      '    float depth = 0.28 / max(0.012, horizon - p.y);\n' +
      '    float gx = p.x * depth + u_steer.x * 2.2;\n' +
      '    float gz = depth + u_time * (2.6 + u_boost * 4.5);\n' +
      '    float bridgeMask = smoothstep(1.35, 1.15, abs(gx));\n' +
      '    float canyonWave = 0.5 + 0.5 * sin(gx * 1.6 + sin(gz * 0.45) * 1.5);\n' +
      '    vec3 seaCol = mix(vec3(0.05, 0.16, 0.30), vec3(0.14, 0.42, 0.48), canyonWave);\n' +
      '    float rail = smoothstep(0.09, 0.02, abs(abs(gx) - 1.12));\n' +
      '    float plank = smoothstep(0.84, 0.98, abs(sin(gz * 3.14159)));\n' +
      '    float centerLine = smoothstep(0.08, 0.01, abs(gx)) * smoothstep(0.2, 0.8, sin(gz * 2.5));\n' +
      '    vec3 bridgeCol = vec3(0.10, 0.18, 0.34) + vec3(0.28, 0.78, 0.92) * plank * 0.35 + vec3(0.96, 0.79, 0.36) * (rail + centerLine) * 0.75;\n' +
      '    float fog = exp(-depth * 0.085);\n' +
      '    col = mix(skyHor, mix(seaCol, bridgeCol, bridgeMask), fog);\n' +
      '  } else {\n' +
      '    vec2 sg = floor((p + vec2(u_steer.x * 0.3, 0.0)) * 55.0);\n' +
      '    float star = step(0.992, hash21(sg)) * smoothstep(horizon, horizon + 0.35, p.y);\n' +
      '    col += vec3(0.85, 0.95, 1.0) * star * (0.6 + 0.4 * sin(u_time * 3.0 + sg.x));\n' +
      '  }\n' +
      '  float rz = max(0.08, u_ring.z);\n' +
      '  vec2 ringCenter = vec2((u_ring.x - u_steer.x * 0.65) / rz, (u_ring.y - u_steer.y * 0.55) / rz + horizon * 0.3);\n' +
      '  float ringRad = 0.24 / rz;\n' +
      '  float ringD = abs(length(p - ringCenter) - ringRad);\n' +
      '  float ringGlow = exp(-ringD * (26.0 * rz)) * smoothstep(2.4, 0.15, rz);\n' +
      '  vec3 ringCol = mix(vec3(0.36, 0.94, 0.84), vec3(0.99, 0.80, 0.32), 0.5 + 0.5 * sin(u_time * 5.0));\n' +
      '  col += ringCol * ringGlow * 1.35;\n' +
      '  vec2 glPos = uv - vec2(u_steer.x * 0.12, -0.27 + u_steer.y * 0.08);\n' +
      '  vec2 gp = mat2(cb, sb, -sb, cb) * glPos;\n' +
      '  float wing = smoothstep(0.016, 0.004, abs(gp.y + abs(gp.x) * 0.28)) * step(abs(gp.x), 0.16);\n' +
      '  float core = smoothstep(0.032, 0.010, length(gp * vec2(1.4, 1.8)));\n' +
      '  float thruster = exp(-length(gp - vec2(0.0, -0.02)) * 28.0) * (0.6 + u_boost * 1.4);\n' +
      '  col = mix(col, vec3(0.96, 0.82, 0.42), clamp(wing + core * 0.9, 0.0, 1.0));\n' +
      '  col += vec3(0.42, 0.94, 1.0) * thruster;\n' +
      '  float warp = smoothstep(0.45, 0.95, length(uv)) * u_boost * 0.35;\n' +
      '  col += vec3(0.43, 0.91, 0.98) * warp + vec3(0.98, 0.85, 0.42) * u_flash * 0.45;\n' +
      '  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);\n' +
      '}\n';

    function initGl() {
      var probe = engine.probeWebGL2();
      if (!probe.ok || !probe.gl) {
        webglReady = false;
        return;
      }
      gl = probe.gl;
      if (prog) {
        webglReady = true;
        return;
      }
      function compile(type, src) {
        var s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) return null;
        return s;
      }
      var vs = compile(gl.VERTEX_SHADER, vsSrc);
      var fs = compile(gl.FRAGMENT_SHADER, fsSrc);
      if (!vs || !fs) return;
      prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
      locs = {
        time: gl.getUniformLocation(prog, 'u_time'),
        res: gl.getUniformLocation(prog, 'u_res'),
        steer: gl.getUniformLocation(prog, 'u_steer'),
        boost: gl.getUniformLocation(prog, 'u_boost'),
        theme: gl.getUniformLocation(prog, 'u_theme'),
        ring: gl.getUniformLocation(prog, 'u_ring'),
        flash: gl.getUniformLocation(prog, 'u_flash')
      };
      webglReady = true;
    }

    function spawnRing() {
      ring.x = (Math.random() - 0.5) * 0.95;
      ring.y = (Math.random() - 0.5) * 0.42;
      ring.z = 2.15;
    }

    return {
      usesWebGL2: function () {
        initGl();
        return webglReady;
      },
      reset: function () {
        initGl();
        yaw = 0;
        pitch = 0;
        boost = 0;
        dist = 0;
        beacons = 0;
        streak = 0;
        flash = 0;
        themeIdx = engine.remix.theme || 0;
        ring = { x: 0.12, y: 0.04, z: 1.85 };
      },
      onAction: function (code) {
        if (code === 'Space') {
          boost = 1.0;
          SoundEngine.sfx('boost');
        } else if (code === 'KeyQ') {
          themeIdx = (themeIdx + 1) % 4;
          SoundEngine.sfx('chime');
        }
      },
      onPointer: function (nx, ny, isDown) {
        if (isDown) {
          yaw = clamp((nx - 0.5) * 2.0, -1, 1);
          pitch = clamp((0.5 - ny) * 2.0, -1, 1);
        }
      },
      update: function (dt, keys) {
        var speedMult = engine.remix.speed || 1.0;
        var sx = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
        var sy = (keys.ArrowUp || keys.KeyW ? 1 : 0) - (keys.ArrowDown || keys.KeyS ? 1 : 0);
        if (sx !== 0) yaw = clamp(yaw + sx * dt * 2.1, -1, 1);
        else yaw *= Math.pow(0.18, dt);
        if (sy !== 0) pitch = clamp(pitch + sy * dt * 1.9, -1, 1);
        else pitch *= Math.pow(0.18, dt);

        if (keys.Space) boost = clamp(boost + dt * 2.2, 0, 1);
        else boost = Math.max(0, boost - dt * 1.5);

        flash = Math.max(0, flash - dt * 2.4);
        var vel = (0.72 + boost * 0.95) * speedMult;
        dist += vel * dt * 42;
        ring.z -= vel * dt;

        if (ring.z <= 0.18) {
          var dx = ring.x - yaw * 0.65;
          var dy = ring.y - pitch * 0.55;
          if (Math.hypot(dx, dy) < 0.36) {
            beacons++;
            streak++;
            flash = 1.0;
            SoundEngine.sfx(beacons % 5 === 0 ? 'victory' : 'coin');
          } else {
            streak = 0;
            SoundEngine.sfx('bump');
          }
          spawnRing();
        }

        engine.setHud(
          'Beacons: ' + beacons + ' · Streak: ' + streak + ' · Distance: ' + Math.floor(dist) + 'm',
          (webglReady ? 'WebGL2 #version 300 es Live' : '2D Fallback') + (boost > 0.2 ? ' · TURBO BOOST' : ' · Fly through glowing rings')
        );
      },
      renderWebGL2: function (tSec) {
        if (!webglReady || !gl || !prog || !locs) return;
        gl.viewport(0, 0, engine.webglCanvas.width, engine.webglCanvas.height);
        gl.useProgram(prog);
        gl.uniform1f(locs.time, tSec);
        gl.uniform2f(locs.res, engine.webglCanvas.width, engine.webglCanvas.height);
        gl.uniform2f(locs.steer, yaw, pitch);
        gl.uniform1f(locs.boost, boost);
        gl.uniform1f(locs.theme, themeIdx);
        gl.uniform3f(locs.ring, ring.x, ring.y, ring.z);
        gl.uniform1f(locs.flash, flash);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      render2D: function (ctx) {
        // Fallback only if WebGL2 context unavailable
        ctx.fillStyle = '#0c1830';
        ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = '#6ee7f9';
        ctx.lineWidth = 4;
        var rx = W * 0.5 + (ring.x - yaw * 0.65) * 320 / Math.max(0.25, ring.z);
        var ry = H * 0.5 - (ring.y - pitch * 0.55) * 240 / Math.max(0.25, ring.z);
        ctx.beginPath();
        ctx.arc(rx, ry, 70 / Math.max(0.25, ring.z), 0, Math.PI * 2);
        ctx.stroke();
        drawBanner(ctx, 'Skybridge Glider (2D Fallback)', 'Beacons: ' + beacons + ' · Steer into cyan rings', '#6ee7f9');
      }
    };
  }

  // =========================================================================
  // WORLD 2: castle_fortress_voxel (Isometric 3D Stacked Voxel Architect)
  // =========================================================================
  function createVoxelWorld(engine) {
    var COLS = 12;
    var ROWS = 8;
    var MAX_H = 4;
    var TILE_W = 58;
    var TILE_H = 29;
    var BLOCK_H = 26;
    var ORIGIN_X = W * 0.5;
    var ORIGIN_Y = 178;

    var MATERIALS = [
      { id: 1, name: 'Timber', top: '#d99a54', left: '#a66b32', right: '#804f22' },
      { id: 2, name: 'Stone', top: '#a7b6ce', left: '#7585a0', right: '#586780' },
      { id: 3, name: 'Emerald', top: '#4de0b5', left: '#24a887', right: '#177c64' },
      { id: 4, name: 'Lantern Gold', top: '#ffd86b', left: '#dca232', right: '#b07b1a' }
    ];

    var grid = [];
    var undoStack = [];
    var curX = 5;
    var curY = 3;
    var matIdx = 1; // Stone default
    var totalBlocks = 0;
    var celebrated = false;
    var moveCooldown = 0;

    function cloneGrid() {
      var snap = [];
      for (var y = 0; y < ROWS; y++) {
        snap.push([]);
        for (var x = 0; x < COLS; x++) snap[y].push(grid[y][x].slice());
      }
      return snap;
    }

    function pushUndo() {
      undoStack.push(cloneGrid());
      if (undoStack.length > 30) undoStack.shift();
    }

    function countBlocks() {
      var n = 0;
      for (var y = 0; y < ROWS; y++) {
        for (var x = 0; x < COLS; x++) n += grid[y][x].length;
      }
      totalBlocks = n;
      if (totalBlocks >= 16 && !celebrated) {
        celebrated = true;
        SoundEngine.sfx('victory');
      }
    }

    function isoToScreen(gx, gy, gz) {
      return {
        x: ORIGIN_X + (gx - gy) * (TILE_W * 0.5),
        y: ORIGIN_Y + (gx + gy) * (TILE_H * 0.5) - gz * BLOCK_H
      };
    }

    function screenToIso(sx, sy) {
      var dx = sx - ORIGIN_X;
      var dy = sy - ORIGIN_Y;
      var gx = Math.floor((dx / (TILE_W * 0.5) + dy / (TILE_H * 0.5)) * 0.5);
      var gy = Math.floor((dy / (TILE_H * 0.5) - dx / (TILE_W * 0.5)) * 0.5);
      return { x: gx, y: gy };
    }

    function placeAt(x, y) {
      if (x < 0 || x >= COLS || y < 0 || y >= ROWS) return;
      var col = grid[y][x];
      if (col.length >= MAX_H) {
        SoundEngine.sfx('bump');
        return;
      }
      pushUndo();
      col.push(matIdx);
      countBlocks();
      SoundEngine.sfx('putt');
    }

    function removeAt(x, y) {
      if (x < 0 || x >= COLS || y < 0 || y >= ROWS) return;
      var col = grid[y][x];
      if (col.length === 0) return;
      pushUndo();
      col.pop();
      countBlocks();
      SoundEngine.sfx('jump');
    }

    function undo() {
      if (undoStack.length === 0) return;
      grid = undoStack.pop();
      countBlocks();
      SoundEngine.sfx('chime');
    }

    function drawVoxel(ctx, gx, gy, gz, mat) {
      var p = isoToScreen(gx, gy, gz);
      var hw = TILE_W * 0.5;
      var hh = TILE_H * 0.5;

      // Top face
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - BLOCK_H);
      ctx.lineTo(p.x + hw, p.y + hh - BLOCK_H);
      ctx.lineTo(p.x, p.y + TILE_H - BLOCK_H);
      ctx.lineTo(p.x - hw, p.y + hh - BLOCK_H);
      ctx.closePath();
      ctx.fillStyle = mat.top;
      ctx.fill();
      ctx.strokeStyle = 'rgba(10, 16, 32, 0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Left face
      ctx.beginPath();
      ctx.moveTo(p.x - hw, p.y + hh - BLOCK_H);
      ctx.lineTo(p.x, p.y + TILE_H - BLOCK_H);
      ctx.lineTo(p.x, p.y + TILE_H);
      ctx.lineTo(p.x - hw, p.y + hh);
      ctx.closePath();
      ctx.fillStyle = mat.left;
      ctx.fill();
      ctx.stroke();

      // Right face
      ctx.beginPath();
      ctx.moveTo(p.x + hw, p.y + hh - BLOCK_H);
      ctx.lineTo(p.x, p.y + TILE_H - BLOCK_H);
      ctx.lineTo(p.x, p.y + TILE_H);
      ctx.lineTo(p.x + hw, p.y + hh);
      ctx.closePath();
      ctx.fillStyle = mat.right;
      ctx.fill();
      ctx.stroke();
    }

    return {
      reset: function () {
        grid = [];
        for (var y = 0; y < ROWS; y++) {
          var row = [];
          for (var x = 0; x < COLS; x++) row.push([]);
          grid.push(row);
        }
        // Starter castle gateway towers
        grid[2][4] = [1, 1];
        grid[2][7] = [1, 1];
        grid[5][4] = [1];
        grid[5][7] = [1];
        grid[2][5] = [3];
        grid[2][6] = [3];
        undoStack = [];
        curX = 5;
        curY = 4;
        matIdx = 1;
        celebrated = false;
        countBlocks();
      },
      onAction: function (code) {
        if (code === 'Space') placeAt(curX, curY);
        else if (code === 'KeyQ') removeAt(curX, curY);
        else if (code === 'KeyZ') undo();
        else if (code === 'Digit1') { matIdx = 0; SoundEngine.sfx('chime'); }
        else if (code === 'Digit2') { matIdx = 1; SoundEngine.sfx('chime'); }
        else if (code === 'Digit3') { matIdx = 2; SoundEngine.sfx('chime'); }
        else if (code === 'Digit4') { matIdx = 3; SoundEngine.sfx('chime'); }
      },
      onPointer: function (nx, ny, isDown, isRight, isClick) {
        var sx = nx * W;
        var sy = ny * H;
        // Material palette strip at bottom-left
        if (isClick && sy >= H - 56 && sx >= 18 && sx <= 520) {
          var idx = Math.floor((sx - 18) / 118);
          if (idx >= 0 && idx < 4) {
            matIdx = idx;
            SoundEngine.sfx('chime');
            return;
          }
          if (sx >= 490 && sx <= 590) {
            undo();
            return;
          }
        }
        if (isClick && sy >= H - 56 && sx >= 510 && sx <= 615) {
          undo();
          return;
        }
        var cell = screenToIso(sx, sy);
        if (cell.x >= 0 && cell.x < COLS && cell.y >= 0 && cell.y < ROWS) {
          curX = cell.x;
          curY = cell.y;
          if (isClick) {
            if (isRight) removeAt(curX, curY);
            else placeAt(curX, curY);
          }
        }
      },
      update: function (dt, keys) {
        moveCooldown = Math.max(0, moveCooldown - dt);
        if (moveCooldown <= 0) {
          var dx = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
          var dy = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0);
          if (dx !== 0 || dy !== 0) {
            curX = clamp(curX + dx, 0, COLS - 1);
            curY = clamp(curY + dy, 0, ROWS - 1);
            moveCooldown = 0.14;
          }
        }
        engine.setHud(
          'Blocks: ' + totalBlocks + ' / 16 Blueprint' + (totalBlocks >= 16 ? ' (COMPLETE!)' : ''),
          'Material: ' + MATERIALS[matIdx].name + ' · Undo stack: ' + undoStack.length + '/30'
        );
      },
      render2D: function (ctx) {
        var bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#0f1b38');
        bg.addColorStop(1, '#152e42');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        drawSpriteOrFallback(ctx, 'medieval_castle_blue', 865, 92, 92, 92, null, 0);

        // Draw isometric base grid + stacked blocks back-to-front
        for (var y = 0; y < ROWS; y++) {
          for (var x = 0; x < COLS; x++) {
            var p = isoToScreen(x, y, 0);
            var hw = TILE_W * 0.5;
            var hh = TILE_H * 0.5;
            var isBlue = (x >= 4 && x <= 7 && (y === 2 || y === 5)) || ((x === 4 || x === 7) && y >= 2 && y <= 5);
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x + hw, p.y + hh);
            ctx.lineTo(p.x, p.y + TILE_H);
            ctx.lineTo(p.x - hw, p.y + hh);
            ctx.closePath();
            ctx.fillStyle = (x + y) % 2 === 0 ? '#1c374f' : '#182f46';
            if (isBlue) ctx.fillStyle = '#20455e';
            ctx.fill();
            ctx.strokeStyle = x === curX && y === curY ? '#f6c95d' : 'rgba(110, 231, 249, 0.22)';
            ctx.lineWidth = x === curX && y === curY ? 2.5 : 1;
            ctx.stroke();

            var col = grid[y][x];
            for (var z = 0; z < col.length; z++) {
              drawVoxel(ctx, x, y, z, MATERIALS[col[z]]);
            }
            if (x === curX && y === curY && col.length < MAX_H) {
              var topP = isoToScreen(x, y, col.length);
              ctx.beginPath();
              ctx.moveTo(topP.x, topP.y);
              ctx.lineTo(topP.x + hw, topP.y + hh);
              ctx.lineTo(topP.x, topP.y + TILE_H);
              ctx.lineTo(topP.x - hw, topP.y + hh);
              ctx.closePath();
              ctx.strokeStyle = '#f6c95d';
              ctx.lineWidth = 2;
              ctx.stroke();
            }
          }
        }

        // Bottom material selector bar
        for (var m = 0; m < MATERIALS.length; m++) {
          var bx = 18 + m * 118;
          var by = H - 52;
          ctx.fillStyle = m === matIdx ? '#243a66' : 'rgba(12, 20, 38, 0.85)';
          roundRect(ctx, bx, by, 110, 38, 8);
          ctx.fill();
          ctx.strokeStyle = m === matIdx ? '#f6c95d' : '#2f4575';
          ctx.lineWidth = m === matIdx ? 2 : 1;
          ctx.stroke();
          ctx.fillStyle = MATERIALS[m].top;
          ctx.fillRect(bx + 10, by + 11, 16, 16);
          ctx.fillStyle = '#f4f6fb';
          ctx.font = 'bold 12px system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText((m + 1) + ' ' + MATERIALS[m].name, bx + 32, by + 23);
        }

        // Undo pill
        ctx.fillStyle = 'rgba(12, 20, 38, 0.85)';
        roundRect(ctx, 510, H - 52, 96, 38, 8);
        ctx.fill();
        ctx.strokeStyle = '#6ee7f9';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#6ee7f9';
        ctx.font = 'bold 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Undo (Z)', 558, H - 29);

        if (totalBlocks >= 16) {
          drawBanner(ctx, 'Castle Fortress Blueprint Complete!', '16+ Voxels Built — Keep designing freely!', '#5eead4');
        }
      }
    };
  }

  // =========================================================================
  // WORLD 3: canyon_drift_kart (Drift Racer + Boost Pads + 2 AI Rivals)
  // =========================================================================
  function createKartWorld(engine) {
    var CX = W * 0.5;
    var CY = H * 0.52;
    var RX = 355;
    var RY = 185;
    var TRACK_W = 86;

    var player = null;
    var rivals = [];
    var pads = [0.25, 1.85, 3.45, 5.05];
    var particles = [];
    var raceTime = 0;
    var finished = false;

    function trackPoint(theta, offset) {
      var wobble = Math.sin(theta * 2) * 26;
      var rx = RX + wobble + (offset || 0);
      var ry = RY - Math.cos(theta * 2) * 14 + (offset || 0);
      return {
        x: CX + Math.cos(theta) * rx,
        y: CY + Math.sin(theta) * ry
      };
    }

    function trackAngle(theta) {
      var p1 = trackPoint(theta, 0);
      var p2 = trackPoint(theta + 0.03, 0);
      return Math.atan2(p2.y - p1.y, p2.x - p1.x);
    }

    function resetRace() {
      var start = trackPoint(0, 0);
      player = {
        x: start.x,
        y: start.y,
        angle: trackAngle(0),
        speed: 0,
        boostTimer: 0,
        driftCharge: 0,
        lap: 1,
        progress: 0,
        lastTheta: 0
      };
      rivals = [
        { theta: 0.06, lane: -20, baseSpeed: 0.68, lap: 1, sprite: 'vehicle_kart_green', color: '#4ade80' },
        { theta: -0.04, lane: 20, baseSpeed: 0.61, lap: 1, sprite: 'vehicle_kart_purple', color: '#c084fc' }
      ];
      particles = [];
      raceTime = 0;
      finished = false;
    }

    return {
      reset: resetRace,
      onAction: function (code) {
        if (code === 'Space' && player && !finished) {
          player.boostTimer = Math.max(player.boostTimer, 0.55);
          SoundEngine.sfx('boost');
        }
      },
      onPointer: function (nx, ny, isDown) {
        if (!isDown || !player || finished) return;
        var tx = nx * W;
        var ty = ny * H;
        var desired = Math.atan2(ty - player.y, tx - player.x);
        var diff = Math.atan2(Math.sin(desired - player.angle), Math.cos(desired - player.angle));
        player.angle += clamp(diff, -0.09, 0.09);
        player.speed = Math.min(290, player.speed + 9);
      },
      update: function (dt, keys) {
        if (!player) resetRace();
        var mult = engine.remix.speed || 1.0;
        if (!finished) raceTime += dt;

        var accel = (keys.ArrowUp || keys.KeyW ? 1 : 0) - (keys.ArrowDown || keys.KeyS ? 0.65 : 0);
        var steer = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
        var drifting = Boolean(keys.Space);

        // Gentle auto-cruise assist when steering so players get moving fast
        if (accel === 0 && steer !== 0 && player.speed < 120) accel = 0.55;

        var maxSpd = (player.boostTimer > 0 ? 355 : 255) * mult;
        player.speed += accel * 290 * dt;
        player.speed *= Math.pow(0.45, dt);
        player.speed = clamp(player.speed, -85, maxSpd);

        var turnRate = drifting ? 3.55 : 2.55;
        if (Math.abs(player.speed) > 15) {
          player.angle += steer * turnRate * dt * (player.speed >= 0 ? 1 : -1);
        }
        if (drifting && Math.abs(steer) > 0 && player.speed > 95) {
          player.driftCharge += dt;
          particles.push({ x: player.x, y: player.y, life: 0.45, col: '#f6c95d' });
        } else if (player.driftCharge > 0.45) {
          player.boostTimer = 0.7;
          player.driftCharge = 0;
          SoundEngine.sfx('boost');
        } else {
          player.driftCharge = 0;
        }

        player.boostTimer = Math.max(0, player.boostTimer - dt);
        player.x = clamp(player.x + Math.cos(player.angle) * player.speed * dt, 30, W - 30);
        player.y = clamp(player.y + Math.sin(player.angle) * player.speed * dt, 30, H - 30);

        // Track offroad damping & lap progress
        var theta = Math.atan2((player.y - CY) / RY, (player.x - CX) / RX);
        if (theta < 0) theta += Math.PI * 2;
        var centerP = trackPoint(theta, 0);
        var distFromCenter = Math.hypot(player.x - centerP.x, player.y - centerP.y);
        if (distFromCenter > TRACK_W * 0.62) {
          player.speed *= Math.pow(0.28, dt);
        }

        // Check boost pads
        for (var i = 0; i < pads.length; i++) {
          var pp = trackPoint(pads[i], 0);
          if (Math.hypot(player.x - pp.x, player.y - pp.y) < 34 && player.boostTimer < 0.2) {
            player.boostTimer = 0.9;
            SoundEngine.sfx('boost');
          }
        }

        // Lap crossing detection
        var dTheta = theta - player.lastTheta;
        if (dTheta < -Math.PI) {
          player.lap++;
          SoundEngine.sfx(player.lap > 3 ? 'victory' : 'coin');
          if (player.lap > 3 && !finished) {
            finished = true;
            player.lap = 3;
          }
        } else if (dTheta > Math.PI) {
          player.lap = Math.max(1, player.lap - 1);
        }
        player.lastTheta = theta;
        player.progress = (player.lap - 1) * Math.PI * 2 + theta;

        // Update AI rivals
        var place = 1;
        for (var r = 0; r < rivals.length; r++) {
          var rv = rivals[r];
          rv.theta += rv.baseSpeed * mult * dt;
          if (rv.theta >= Math.PI * 2) {
            rv.theta -= Math.PI * 2;
            rv.lap++;
          }
          var rvProg = (rv.lap - 1) * Math.PI * 2 + rv.theta;
          if (rvProg > player.progress) place++;
        }

        for (var k = particles.length - 1; k >= 0; k--) {
          particles[k].life -= dt;
          if (particles[k].life <= 0) particles.splice(k, 1);
        }

        var placeStr = place === 1 ? '1st' : place === 2 ? '2nd' : '3rd';
        engine.setHud(
          'Lap ' + player.lap + '/3 · Position: ' + placeStr + ' / 3 · ' + raceTime.toFixed(1) + 's',
          player.boostTimer > 0 ? 'TURBO BOOST ACTIVE!' : 'Hit cyan boost pads & hold Space in turns to drift'
        );
      },
      render2D: function (ctx) {
        // Canyon desert floor
        var bg = ctx.createRadialGradient(CX, CY, 40, CX, CY, 540);
        bg.addColorStop(0, '#7c3a24');
        bg.addColorStop(1, '#3d1b16');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Track outer border, asphalt, and center dashed stripe
        ctx.save();
        ctx.beginPath();
        for (var i = 0; i <= 120; i++) {
          var pt = trackPoint((i / 120) * Math.PI * 2, 0);
          if (i === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.closePath();
        ctx.strokeStyle = '#f6c95d';
        ctx.lineWidth = TRACK_W + 10;
        ctx.stroke();
        ctx.strokeStyle = '#252c3e';
        ctx.lineWidth = TRACK_W;
        ctx.stroke();
        ctx.setLineDash([14, 14]);
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();

        // Checkered Finish Line at theta = 0
        var fl = trackPoint(0, 0);
        for (var c = -4; c < 4; c++) {
          ctx.fillStyle = c % 2 === 0 ? '#f8fafc' : '#0f172a';
          ctx.fillRect(fl.x - 42 + (c + 4) * 10.5, fl.y - 6, 10.5, 12);
        }

        // Boost pads
        for (var p = 0; p < pads.length; p++) {
          var pp = trackPoint(pads[p], 0);
          var pa = trackAngle(pads[p]);
          drawSpriteOrFallback(ctx, 'race_boost_pad', pp.x, pp.y, 44, 44, function (c2) {
            c2.fillStyle = '#38bdf8';
            roundRect(c2, -16, -12, 32, 24, 5);
            c2.fill();
            c2.fillStyle = '#f8fafc';
            c2.beginPath();
            c2.moveTo(-4, -7);
            c2.lineTo(9, 0);
            c2.lineTo(-4, 7);
            c2.fill();
          }, pa);
        }

        // Drift sparks
        for (var s = 0; s < particles.length; s++) {
          ctx.fillStyle = particles[s].col;
          ctx.globalAlpha = particles[s].life * 2;
          ctx.beginPath();
          ctx.arc(particles[s].x, particles[s].y, 4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Rival karts
        for (var r = 0; r < rivals.length; r++) {
          var rv = rivals[r];
          var rp = trackPoint(rv.theta, rv.lane);
          var ra = trackAngle(rv.theta);
          drawSpriteOrFallback(ctx, rv.sprite, rp.x, rp.y, 46, 46, function (c2) {
            c2.fillStyle = rv.color;
            roundRect(c2, -16, -10, 32, 20, 6);
            c2.fill();
          }, ra);
        }

        // Player kart
        if (player) {
          drawSpriteOrFallback(ctx, 'vehicle_kart_racer', player.x, player.y, 50, 50, function (c2) {
            c2.fillStyle = '#f6c95d';
            roundRect(c2, -18, -11, 36, 22, 6);
            c2.fill();
            c2.fillStyle = '#0f172a';
            c2.fillRect(4, -7, 8, 14);
          }, player.angle);
        }

        if (finished) {
          drawBanner(ctx, 'Canyon Drift Finish! ' + raceTime.toFixed(2) + 's', 'Press Reset World to race again!', '#5eead4');
        }
      }
    };
  }

  // =========================================================================
  // WORLD 4: starlight_coop_joust (1P+Buddy AI or Local 2P WASD + Arrows)
  // =========================================================================
  function createCoopWorld(engine) {
    var p1 = null;
    var p2 = null;
    var crystals = [];
    var wisps = [];
    var score = 0;
    var pulseTimer = 0;
    var shieldFlash = 0;

    function spawnCrystal() {
      return {
        x: 90 + Math.random() * (W - 180),
        y: 80 + Math.random() * (H - 160),
        phase: Math.random() * Math.PI * 2
      };
    }

    function spawnWisp(idx) {
      var a = (idx / 4) * Math.PI * 2;
      return {
        x: W * 0.5 + Math.cos(a) * 300,
        y: H * 0.5 + Math.sin(a) * 160,
        vx: Math.cos(a + 1.3) * 95,
        vy: Math.sin(a + 1.3) * 95
      };
    }

    function distToSegment(px, py, x1, y1, x2, y2) {
      var l2 = (x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1);
      if (l2 === 0) return Math.hypot(px - x1, py - y1);
      var t = clamp(((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2, 0, 1);
      return Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1)));
    }

    return {
      reset: function () {
        p1 = { x: W * 0.38, y: H * 0.5, vx: 0, vy: 0 };
        p2 = { x: W * 0.62, y: H * 0.5, vx: 0, vy: 0 };
        crystals = [];
        for (var i = 0; i < 6; i++) crystals.push(spawnCrystal());
        wisps = [];
        for (var w = 0; w < 4; w++) wisps.push(spawnWisp(w));
        score = 0;
        pulseTimer = 0;
        shieldFlash = 0;
      },
      onAction: function (code) {
        if (code === 'Space') {
          pulseTimer = 0.45;
          SoundEngine.sfx('chime');
        }
      },
      onPointer: function (nx, ny, isDown) {
        if (!isDown || !p1) return;
        var tx = nx * W;
        var ty = ny * H;
        var dx = tx - p1.x;
        var dy = ty - p1.y;
        var d = Math.hypot(dx, dy);
        if (d > 8) {
          p1.x = clamp(p1.x + (dx / d) * 6, 40, W - 40);
          p1.y = clamp(p1.y + (dy / d) * 6, 40, H - 40);
        }
      },
      update: function (dt, keys) {
        var spd = 250 * (engine.remix.speed || 1.0);
        var is2P = engine.coop2P;

        // P1 movement: WASD (plus Arrows when in 1P mode)
        var p1x = (keys.KeyD || (!is2P && keys.ArrowRight) ? 1 : 0) - (keys.KeyA || (!is2P && keys.ArrowLeft) ? 1 : 0);
        var p1y = (keys.KeyS || (!is2P && keys.ArrowDown) ? 1 : 0) - (keys.KeyW || (!is2P && keys.ArrowUp) ? 1 : 0);
        p1.x = clamp(p1.x + p1x * spd * dt, 38, W - 38);
        p1.y = clamp(p1.y + p1y * spd * dt, 38, H - 38);

        if (is2P) {
          var p2x = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0);
          var p2y = (keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0);
          p2.x = clamp(p2.x + p2x * spd * dt, 38, W - 38);
          p2.y = clamp(p2.y + p2y * spd * dt, 38, H - 38);
        } else {
          // Smart Buddy AI: flanks nearest crystal opposite P1 so tether sweeps it!
          var best = crystals[0];
          var bestD = 99999;
          for (var c = 0; c < crystals.length; c++) {
            var cd = Math.hypot(crystals[c].x - p2.x, crystals[c].y - p2.y);
            if (cd < bestD) { bestD = cd; best = crystals[c]; }
          }
          if (best) {
            var gx = clamp(best.x + (best.x - p1.x) * 0.28, 50, W - 50);
            var gy = clamp(best.y + (best.y - p1.y) * 0.28, 50, H - 50);
            var dx = gx - p2.x;
            var dy = gy - p2.y;
            var d = Math.hypot(dx, dy) || 1;
            p2.x = clamp(p2.x + (dx / d) * Math.min(d, spd * 0.82 * dt), 38, W - 38);
            p2.y = clamp(p2.y + (dy / d) * Math.min(d, spd * 0.82 * dt), 38, H - 38);
          }
        }

        // Elastic Starlight Tether constraint
        var tdx = p2.x - p1.x;
        var tdy = p2.y - p1.y;
        var td = Math.hypot(tdx, tdy) || 1;
        if (td > 290) {
          var pull = (td - 290) * 0.5;
          p1.x += (tdx / td) * pull * 0.4;
          p1.y += (tdy / td) * pull * 0.4;
          p2.x -= (tdx / td) * pull * 0.4;
          p2.y -= (tdy / td) * pull * 0.4;
        }

        pulseTimer = Math.max(0, pulseTimer - dt);
        shieldFlash = Math.max(0, shieldFlash - dt);

        // Collect crystals with either knight OR sweeping the glowing tether
        var hitRadius = pulseTimer > 0 ? 44 : 26;
        for (var i = 0; i < crystals.length; i++) {
          var cr = crystals[i];
          cr.phase += dt * 4;
          if (distToSegment(cr.x, cr.y, p1.x, p1.y, p2.x, p2.y) < hitRadius) {
            score += pulseTimer > 0 ? 2 : 1;
            crystals[i] = spawnCrystal();
            SoundEngine.sfx(score % 10 === 0 ? 'victory' : 'coin');
          }
        }

        // Shadow Wisps (foe-only #5B357E)
        for (var w = 0; w < wisps.length; w++) {
          var sp = wisps[w];
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          if (sp.x < 32 || sp.x > W - 32) sp.vx *= -1;
          if (sp.y < 32 || sp.y > H - 32) sp.vy *= -1;

          var dSeg = distToSegment(sp.x, sp.y, p1.x, p1.y, p2.x, p2.y);
          if (pulseTimer > 0 && dSeg < 68) {
            // Tether pulse repels shadow wisps safely!
            var mx = (p1.x + p2.x) * 0.5;
            var my = (p1.y + p2.y) * 0.5;
            var rdx = sp.x - mx;
            var rdy = sp.y - my;
            var rd = Math.hypot(rdx, rdy) || 1;
            sp.vx = (rdx / rd) * 145;
            sp.vy = (rdy / rd) * 145;
            score += 1;
            SoundEngine.sfx('boost');
          } else if (Math.hypot(sp.x - p1.x, sp.y - p1.y) < 30 || Math.hypot(sp.x - p2.x, sp.y - p2.y) < 30) {
            sp.vx *= -1;
            sp.vy *= -1;
            shieldFlash = 0.35;
            SoundEngine.sfx('bump');
          }
        }

        engine.setHud(
          'Starlight Crystals: ' + score + ' · Mode: ' + (is2P ? '2P Local Co-Op (WASD + Arrows)' : '1P + Buddy AI'),
          'Sweep the glowing tether across crystals · Press Space to pulse-repel wisps'
        );
      },
      render2D: function (ctx) {
        var bg = ctx.createRadialGradient(W * 0.5, H * 0.5, 60, W * 0.5, H * 0.5, 560);
        bg.addColorStop(0, '#182447');
        bg.addColorStop(1, '#090e1f');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Courtyard ring
        ctx.strokeStyle = 'rgba(110, 231, 249, 0.16)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(W * 0.5, H * 0.5, 220, 0, Math.PI * 2);
        ctx.stroke();

        // Starlight Tether
        ctx.save();
        ctx.strokeStyle = pulseTimer > 0 ? '#f6c95d' : '#6ee7f9';
        ctx.lineWidth = pulseTimer > 0 ? 9 : 4;
        ctx.shadowColor = pulseTimer > 0 ? '#f6c95d' : '#6ee7f9';
        ctx.shadowBlur = pulseTimer > 0 ? 22 : 12;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
        ctx.restore();

        // Crystals
        for (var i = 0; i < crystals.length; i++) {
          var cr = crystals[i];
          var bob = Math.sin(cr.phase) * 4;
          drawSpriteOrFallback(ctx, 'plat_star_coin', cr.x, cr.y + bob, 36, 36, function (c2) {
            c2.fillStyle = '#fde047';
            c2.beginPath();
            c2.moveTo(0, -14);
            c2.lineTo(12, 0);
            c2.lineTo(0, 14);
            c2.lineTo(-12, 0);
            c2.closePath();
            c2.fill();
          }, 0);
        }

        // Shadow Wisps (#5B357E foe-only color)
        for (var w = 0; w < wisps.length; w++) {
          var sp = wisps[w];
          ctx.save();
          ctx.fillStyle = '#5B357E';
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 17, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#c084fc';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(sp.x - 6, sp.y - 4, 4, 4);
          ctx.fillRect(sp.x + 2, sp.y - 4, 4, 4);
          ctx.restore();
        }

        // Knights P1 & P2
        drawSpriteOrFallback(ctx, 'char_knight', p1.x, p1.y, 52, 52, function (c2) {
          c2.fillStyle = '#f6c95d';
          c2.beginPath();
          c2.arc(0, 0, 18, 0, Math.PI * 2);
          c2.fill();
        }, 0);
        drawSpriteOrFallback(ctx, 'char_mage', p2.x, p2.y, 52, 52, function (c2) {
          c2.fillStyle = '#5eead4';
          c2.beginPath();
          c2.arc(0, 0, 18, 0, Math.PI * 2);
          c2.fill();
        }, 0);

        ctx.fillStyle = '#f6c95d';
        ctx.font = 'bold 12px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('P1', p1.x, p1.y - 30);
        ctx.fillStyle = '#5eead4';
        ctx.fillText(engine.coop2P ? 'P2' : 'BUDDY AI', p2.x, p2.y - 30);
      }
    };
  }

  // =========================================================================
  // WORLD 5: clockwork_domino_foundry (Interactive Physics Chain-Reaction)
  // =========================================================================
  function createDominoWorld(engine) {
    var pieces = [];
    var marble = null;
    var running = false;
    var bellRung = false;
    var bellSwing = 0;
    var placeType = 'domino'; // 'domino' or 'spring'
    var curX = 320;
    var curY = 270;
    var toppledCount = 0;

    var LAUNCHER = { x: 86, y: 270 };
    var BELL = { x: 865, y: 270, r: 34 };

    function loadStarterChain() {
      pieces = [
        { type: 'domino', x: 185, y: 270, toppled: false, fall: 0 },
        { type: 'domino', x: 245, y: 270, toppled: false, fall: 0 },
        { type: 'spring', x: 325, y: 270, bounce: 0 },
        { type: 'domino', x: 430, y: 270, toppled: false, fall: 0 },
        { type: 'domino', x: 495, y: 270, toppled: false, fall: 0 },
        { type: 'domino', x: 560, y: 270, toppled: false, fall: 0 },
        { type: 'spring', x: 650, y: 270, bounce: 0 },
        { type: 'domino', x: 755, y: 270, toppled: false, fall: 0 }
      ];
      stopMarble();
    }

    function stopMarble() {
      running = false;
      bellRung = false;
      bellSwing = 0;
      toppledCount = 0;
      marble = { x: LAUNCHER.x + 22, y: LAUNCHER.y, vx: 0, vy: 0 };
      for (var i = 0; i < pieces.length; i++) {
        pieces[i].toppled = false;
        pieces[i].fall = 0;
        pieces[i].bounce = 0;
      }
    }

    function launchMarble() {
      stopMarble();
      running = true;
      marble.vx = 250 * (engine.remix.speed || 1.0);
      marble.vy = 0;
      SoundEngine.sfx('putt');
    }

    function addPiece(x, y) {
      if (running) stopMarble();
      x = clamp(Math.round(x / 20) * 20, 140, 800);
      y = clamp(Math.round(y / 20) * 20, 90, 440);
      // If clicking on existing piece, toggle its type
      for (var i = 0; i < pieces.length; i++) {
        if (Math.hypot(pieces[i].x - x, pieces[i].y - y) < 24) {
          pieces[i].type = pieces[i].type === 'domino' ? 'spring' : 'domino';
          SoundEngine.sfx('chime');
          return;
        }
      }
      if (pieces.length < 36) {
        pieces.push({ type: placeType, x: x, y: y, toppled: false, fall: 0, bounce: 0 });
        SoundEngine.sfx('putt');
      }
    }

    function removeNearest(x, y) {
      if (running) stopMarble();
      for (var i = pieces.length - 1; i >= 0; i--) {
        if (Math.hypot(pieces[i].x - x, pieces[i].y - y) < 30) {
          pieces.splice(i, 1);
          SoundEngine.sfx('jump');
          return;
        }
      }
    }

    return {
      reset: loadStarterChain,
      onAction: function (code) {
        if (code === 'Space' || code === 'Enter') {
          launchMarble();
        } else if (code === 'KeyQ') {
          placeType = placeType === 'domino' ? 'spring' : 'domino';
          SoundEngine.sfx('chime');
        }
      },
      onPointer: function (nx, ny, isDown, isRight, isClick) {
        var sx = nx * W;
        var sy = ny * H;
        curX = sx;
        curY = sy;
        if (!isClick) return;
        // On-canvas Launch button
        if (sx >= 24 && sx <= 194 && sy >= H - 54 && sy <= H - 14) {
          launchMarble();
          return;
        }
        // Toggle piece type button
        if (sx >= 208 && sx <= 394 && sy >= H - 54 && sy <= H - 14) {
          placeType = placeType === 'domino' ? 'spring' : 'domino';
          SoundEngine.sfx('chime');
          return;
        }
        if (isRight) removeNearest(sx, sy);
        else addPiece(sx, sy);
      },
      update: function (dt, keys) {
        var move = 240 * dt;
        curX = clamp(curX + ((keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0)) * move, 140, 800);
        curY = clamp(curY + ((keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0)) * move, 90, 440);

        if (bellSwing > 0) bellSwing = Math.max(0, bellSwing - dt * 1.4);

        if (running) {
          marble.x += marble.vx * dt;
          marble.y += marble.vy * dt;
          marble.vx *= Math.pow(0.86, dt);
          marble.vy *= Math.pow(0.86, dt);

          // Bounce off blueprint walls
          if (marble.y < 60 || marble.y > H - 70) { marble.vy *= -0.9; SoundEngine.sfx('bump'); }
          if (marble.x < 50 || marble.x > W - 30) { marble.vx *= -0.7; }

          // Piece interactions
          for (var i = 0; i < pieces.length; i++) {
            var pc = pieces[i];
            if (pc.bounce > 0) pc.bounce = Math.max(0, pc.bounce - dt * 3);
            if (pc.type === 'domino') {
              if (!pc.toppled && Math.hypot(marble.x - pc.x, marble.y - pc.y) < 28) {
                pc.toppled = true;
                toppledCount++;
                marble.vx = Math.max(marble.vx, 215);
                SoundEngine.sfx('putt');
              }
              if (pc.toppled && pc.fall < 1) {
                pc.fall = Math.min(1, pc.fall + dt * 4.5);
                // Chain topple neighboring dominoes
                if (pc.fall > 0.45) {
                  for (var j = 0; j < pieces.length; j++) {
                    var nxt = pieces[j];
                    if (nxt.type === 'domino' && !nxt.toppled && nxt.x > pc.x && nxt.x - pc.x < 78 && Math.abs(nxt.y - pc.y) < 42) {
                      nxt.toppled = true;
                      toppledCount++;
                      SoundEngine.sfx('putt');
                    }
                  }
                }
              }
            } else if (pc.type === 'spring') {
              if (Math.hypot(marble.x - pc.x, marble.y - pc.y) < 32 && pc.bounce <= 0.1) {
                pc.bounce = 1;
                var toBellX = BELL.x - pc.x;
                var toBellY = BELL.y - pc.y;
                var bd = Math.hypot(toBellX, toBellY) || 1;
                marble.vx = (toBellX / bd) * 320;
                marble.vy = (toBellY / bd) * 320;
                SoundEngine.sfx('chime');
              }
            }
          }

          // Check Golden Bell
          if (!bellRung && Math.hypot(marble.x - BELL.x, marble.y - BELL.y) < BELL.r + 14) {
            bellRung = true;
            bellSwing = 1.0;
            SoundEngine.sfx('victory');
          }
          if (Math.hypot(marble.vx, marble.vy) < 12) running = false;
        }

        engine.setHud(
          'Pieces: ' + pieces.length + ' · Toppled: ' + toppledCount + (bellRung ? ' · GOLDEN BELL RUNG!' : ''),
          'Active tool: ' + (placeType === 'domino' ? 'Brass Domino' : 'Chime Spring') + ' · Click canvas to place, Space to launch'
        );
      },
      render2D: function (ctx) {
        // Blueprint foundry grid
        ctx.fillStyle = '#111d36';
        ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = 'rgba(110, 231, 249, 0.1)';
        ctx.lineWidth = 1;
        for (var gx = 0; gx < W; gx += 40) {
          ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke();
        }
        for (var gy = 0; gy < H; gy += 40) {
          ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
        }

        // Starter Marble Launcher
        ctx.fillStyle = '#334155';
        roundRect(ctx, LAUNCHER.x - 36, LAUNCHER.y - 26, 62, 52, 10);
        ctx.fill();
        ctx.strokeStyle = '#f6c95d';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#f6c95d';
        ctx.font = 'bold 11px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('START', LAUNCHER.x - 5, LAUNCHER.y + 4);

        // Golden Bell Goal
        ctx.save();
        ctx.translate(BELL.x, BELL.y);
        ctx.rotate(Math.sin(bellSwing * 22) * bellSwing * 0.35);
        ctx.fillStyle = bellRung ? '#fde047' : '#d99a32';
        ctx.beginPath();
        ctx.arc(0, 0, BELL.r, Math.PI, 0);
        ctx.lineTo(BELL.r + 6, 22);
        ctx.lineTo(-BELL.r - 6, 22);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 11px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('BELL', 0, 8);
        ctx.restore();

        // Dominoes & Springs
        for (var i = 0; i < pieces.length; i++) {
          var pc = pieces[i];
          if (pc.type === 'domino') {
            ctx.save();
            ctx.translate(pc.x, pc.y + 18);
            ctx.rotate(pc.fall * 1.42);
            ctx.fillStyle = pc.toppled ? '#5eead4' : '#f6c95d';
            roundRect(ctx, -7, -38, 14, 38, 3);
            ctx.fill();
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 1.5;
            ctx.stroke();
            ctx.restore();
          } else {
            var sc = 1 + pc.bounce * 0.25;
            drawSpriteOrFallback(ctx, 'plat_spring_bumper', pc.x, pc.y, 44 * sc, 44 * sc, function (c2) {
              c2.fillStyle = '#38bdf8';
              c2.beginPath();
              c2.arc(0, 0, 18, 0, Math.PI * 2);
              c2.fill();
              c2.strokeStyle = '#f8fafc';
              c2.lineWidth = 2;
              c2.stroke();
            }, 0);
          }
        }

        // Brass Marble
        if (marble) {
          var mg = ctx.createRadialGradient(marble.x - 4, marble.y - 4, 2, marble.x, marble.y, 13);
          mg.addColorStop(0, '#fef9c3');
          mg.addColorStop(1, '#d97706');
          ctx.fillStyle = mg;
          ctx.beginPath();
          ctx.arc(marble.x, marble.y, 12, 0, Math.PI * 2);
          ctx.fill();
        }

        // On-canvas action buttons
        ctx.fillStyle = '#1f4068';
        roundRect(ctx, 24, H - 54, 170, 40, 8);
        ctx.fill();
        ctx.strokeStyle = '#5eead4';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#5eead4';
        ctx.font = 'bold 13px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('▶ Launch Marble', 109, H - 30);

        ctx.fillStyle = '#1a284a';
        roundRect(ctx, 208, H - 54, 186, 40, 8);
        ctx.fill();
        ctx.strokeStyle = '#f6c95d';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#f6c95d';
        ctx.fillText('Tool: ' + (placeType === 'domino' ? 'Domino (Q)' : 'Spring (Q)'), 301, H - 30);

        if (bellRung) {
          drawBanner(ctx, 'Golden Bell Rung! Chain Reaction Success!', 'Add more pieces & relaunch for bigger cascades!', '#f6c95d');
        }
      }
    };
  }

  // =========================================================================
  // WORLD 6: math_quarry_fractions (Grades 2-6 Visual Fraction Bridge Lab)
  // =========================================================================
  function createFractionsWorld(engine) {
    var TARGETS = [
      { n: 3, d: 4 },
      { n: 5, d: 6 },
      { n: 7, d: 8 },
      { n: 2, d: 3 },
      { n: 5, d: 8 },
      { n: 11, d: 12 },
      { n: 7, d: 12 },
      { n: 1, d: 2 }
    ];
    var SLABS = [
      { n: 1, d: 2, col: '#f6c95d' },
      { n: 1, d: 3, col: '#5eead4' },
      { n: 1, d: 4, col: '#6ee7f9' },
      { n: 1, d: 6, col: '#c084fc' },
      { n: 1, d: 8, col: '#fb923c' },
      { n: 1, d: 12, col: '#f472b6' }
    ];

    var roundIdx = 0;
    var streak = 0;
    var placed = [];
    var selSlab = 0;
    var showHint = true;
    var cartX = 100;
    var solvedTimer = 0;
    var shakeTimer = 0;

    function gcd(a, b) { return b === 0 ? a : gcd(b, a % b); }
    function sumFractions(list) {
      var num = 0;
      var den = 24; // LCM of 2,3,4,6,8,12
      for (var i = 0; i < list.length; i++) {
        num += (den / list[i].d) * list[i].n;
      }
      var g = gcd(num, den);
      return { n: num / g, d: den / g, val24: num };
    }

    function targetVal24() {
      var t = TARGETS[roundIdx % TARGETS.length];
      return (24 / t.d) * t.n;
    }

    function addSlab(idx) {
      if (solvedTimer > 0) return;
      var slab = SLABS[idx];
      if (!slab) return;
      var nextSum = sumFractions(placed.concat([slab]));
      var tgt = targetVal24();
      if (nextSum.val24 > tgt) {
        shakeTimer = 0.4;
        SoundEngine.sfx('bump');
        return;
      }
      placed.push(slab);
      if (nextSum.val24 === tgt) {
        streak++;
        solvedTimer = 1.8;
        cartX = 110;
        SoundEngine.sfx('victory');
      } else {
        SoundEngine.sfx('putt');
      }
    }

    function popSlab() {
      if (solvedTimer > 0 || placed.length === 0) return;
      placed.pop();
      SoundEngine.sfx('jump');
    }

    return {
      reset: function () {
        roundIdx = 0;
        streak = 0;
        placed = [];
        selSlab = 0;
        showHint = true;
        solvedTimer = 0;
        shakeTimer = 0;
        cartX = 110;
      },
      onAction: function (code) {
        if (code === 'Space') addSlab(selSlab);
        else if (code === 'KeyQ' || code === 'KeyZ') popSlab();
        else if (code === 'KeyH') { showHint = !showHint; SoundEngine.sfx('chime'); }
        else if (code === 'ArrowRight' || code === 'KeyD') selSlab = (selSlab + 1) % SLABS.length;
        else if (code === 'ArrowLeft' || code === 'KeyA') selSlab = (selSlab + SLABS.length - 1) % SLABS.length;
        else if (code.indexOf('Digit') === 0) {
          var idx = parseInt(code.slice(5), 10) - 1;
          if (idx >= 0 && idx < SLABS.length) {
            selSlab = idx;
            addSlab(idx);
          }
        }
      },
      onPointer: function (nx, ny, isDown, isRight, isClick) {
        if (!isClick) return;
        var sx = nx * W;
        var sy = ny * H;
        // Slab tray at bottom
        if (sy >= 390 && sy <= 485) {
          for (var i = 0; i < SLABS.length; i++) {
            var bx = 95 + i * 130;
            if (sx >= bx && sx <= bx + 114) {
              selSlab = i;
              addSlab(i);
              return;
            }
          }
        }
        // Clicking bridge pops last stone
        if (sy >= 230 && sy <= 320 && placed.length > 0) {
          popSlab();
        }
      },
      update: function (dt) {
        shakeTimer = Math.max(0, shakeTimer - dt);
        if (solvedTimer > 0) {
          cartX += 440 * dt;
          solvedTimer -= dt;
          if (solvedTimer <= 0) {
            roundIdx++;
            placed = [];
            cartX = 110;
          }
        }
        var tgt = TARGETS[roundIdx % TARGETS.length];
        var cur = sumFractions(placed);
        engine.setHud(
          'Target Bridge: ' + tgt.n + '/' + tgt.d + ' · Built: ' + cur.n + '/' + cur.d + ' · Streak: ' + streak,
          'Click fraction slabs below (or keys 1–6) to bridge the quarry without overflowing!'
        );
      },
      render2D: function (ctx) {
        var bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#162444');
        bg.addColorStop(1, '#261d34');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        var tgt = TARGETS[roundIdx % TARGETS.length];
        var cur = sumFractions(placed);
        var BRIDGE_X = 160;
        var BRIDGE_W = 640; // represents 1 whole
        var BRIDGE_Y = 265;
        var tgtW = BRIDGE_W * (tgt.n / tgt.d);

        // Quarry cliffs
        ctx.fillStyle = '#475569';
        ctx.fillRect(0, BRIDGE_Y, BRIDGE_X, H - BRIDGE_Y);
        ctx.fillRect(BRIDGE_X + tgtW, BRIDGE_Y, W - (BRIDGE_X + tgtW), H - BRIDGE_Y);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(BRIDGE_X, BRIDGE_Y + 90, tgtW, 80);

        // Target gap ruler
        ctx.strokeStyle = '#f6c95d';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.strokeRect(BRIDGE_X, BRIDGE_Y, tgtW, 56);
        ctx.setLineDash([]);

        if (showHint) {
          for (var t = 1; t < tgt.d; t++) {
            var tx = BRIDGE_X + (BRIDGE_W / tgt.d) * t;
            if (tx <= BRIDGE_X + tgtW + 1) {
              ctx.strokeStyle = 'rgba(246, 201, 93, 0.45)';
              ctx.beginPath();
              ctx.moveTo(tx, BRIDGE_Y - 12);
              ctx.lineTo(tx, BRIDGE_Y + 56);
              ctx.stroke();
            }
          }
        }

        // Placed stone fraction slabs
        var shake = shakeTimer > 0 ? Math.sin(shakeTimer * 48) * 6 : 0;
        var cursorX = BRIDGE_X + shake;
        for (var i = 0; i < placed.length; i++) {
          var sl = placed[i];
          var sw = BRIDGE_W * (sl.n / sl.d);
          ctx.fillStyle = sl.col;
          roundRect(ctx, cursorX + 2, BRIDGE_Y + 4, sw - 4, 48, 6);
          ctx.fill();
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = '#0f172a';
          ctx.font = 'bold 16px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(sl.n + '/' + sl.d, cursorX + sw * 0.5, BRIDGE_Y + 34);
          cursorX += sw;
        }

        // Quarry explorer cart
        ctx.fillStyle = '#f6c95d';
        roundRect(ctx, cartX - 24, BRIDGE_Y - 34, 48, 28, 6);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(cartX - 12, BRIDGE_Y - 4, 7, 0, Math.PI * 2);
        ctx.arc(cartX + 12, BRIDGE_Y - 4, 7, 0, Math.PI * 2);
        ctx.fill();

        // Header prompt
        drawBanner(
          ctx,
          'Bridge the Quarry Gap: Target = ' + tgt.n + '/' + tgt.d,
          'Current Sum: ' + cur.n + '/' + cur.d + ' · Streak: ' + streak + (shakeTimer > 0 ? ' · Too wide! Try a smaller fraction.' : ''),
          shakeTimer > 0 ? '#fda4af' : '#f6c95d'
        );

        // Fraction slab tray
        for (var s = 0; s < SLABS.length; s++) {
          var bx = 95 + s * 130;
          var by = 400;
          ctx.fillStyle = s === selSlab ? '#253966' : '#131d36';
          roundRect(ctx, bx, by, 114, 74, 10);
          ctx.fill();
          ctx.strokeStyle = s === selSlab ? '#f6c95d' : SLABS[s].col;
          ctx.lineWidth = s === selSlab ? 3 : 1.5;
          ctx.stroke();
          ctx.fillStyle = SLABS[s].col;
          ctx.font = 'bold 24px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(SLABS[s].n + '/' + SLABS[s].d, bx + 57, by + 40);
          ctx.fillStyle = '#cbd5e1';
          ctx.font = '11px ui-monospace, monospace';
          ctx.fillText('Key ' + (s + 1), bx + 57, by + 62);
        }
      }
    };
  }

  // =========================================================================
  // WORLD 7: biology_food_web_lab (Grades 3-8 Reef & Meadow Ecosystem Sim)
  // =========================================================================
  function createBiologyWorld(engine) {
    var sunlight = 65;
    var nutrients = 60;
    var producers = 58;
    var herbivores = 46;
    var predators = 32;
    var eqSeconds = 0;
    var badgeEarned = false;
    var biome = 'reef'; // 'reef' or 'meadow'
    var history = [];
    var histTimer = 0;
    var animTime = 0;

    return {
      reset: function () {
        sunlight = 65;
        nutrients = 60;
        producers = 58;
        herbivores = 46;
        predators = 32;
        eqSeconds = 0;
        badgeEarned = false;
        history = [];
        histTimer = 0;
      },
      onAction: function (code) {
        if (code === 'Space') {
          producers = clamp(producers + 12, 5, 100);
          SoundEngine.sfx('chime');
        } else if (code === 'KeyQ') {
          biome = biome === 'reef' ? 'meadow' : 'reef';
          SoundEngine.sfx('jump');
        }
      },
      onPointer: function (nx, ny, isDown, isRight, isClick) {
        if (!isDown && !isClick) return;
        var sx = nx * W;
        var sy = ny * H;
        // Sunlight slider (x: 40..360, y: 430..465)
        if (sx >= 30 && sx <= 370 && sy >= 415 && sy <= 468) {
          sunlight = clamp(Math.round(((sx - 40) / 320) * 80 + 20), 20, 100);
        }
        // Nutrients slider (x: 40..360, y: 472..525)
        if (sx >= 30 && sx <= 370 && sy >= 472 && sy <= 528) {
          nutrients = clamp(Math.round(((sx - 40) / 320) * 80 + 20), 20, 100);
        }
        if (isClick && sx >= 400 && sx <= 560 && sy >= 435 && sy <= 485) {
          producers = clamp(producers + 12, 5, 100);
          SoundEngine.sfx('chime');
        }
        if (isClick && sx >= 575 && sx <= 740 && sy >= 435 && sy <= 485) {
          biome = biome === 'reef' ? 'meadow' : 'reef';
          SoundEngine.sfx('jump');
        }
      },
      update: function (dt, keys) {
        animTime += dt;
        var ds = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
        var dn = (keys.ArrowUp || keys.KeyW ? 1 : 0) - (keys.ArrowDown || keys.KeyS ? 1 : 0);
        sunlight = clamp(sunlight + ds * 38 * dt, 20, 100);
        nutrients = clamp(nutrients + dn * 38 * dt, 20, 100);

        // Smooth trophic dynamics
        var growthFactor = (sunlight * 0.55 + nutrients * 0.45) / 100;
        var dProd = (growthFactor * 28 * (1 - producers / 108) - herbivores * 0.34) * dt;
        var dHerb = (producers * 0.25 - predators * 0.38 - 4.5) * dt;
        var dPred = (herbivores * 0.22 - predators * 0.30 - 1.5) * dt;

        producers = clamp(producers + dProd, 4, 100);
        herbivores = clamp(herbivores + dHerb, 4, 100);
        predators = clamp(predators + dPred, 4, 100);

        var balanced = producers >= 35 && producers <= 80 && herbivores >= 25 && herbivores <= 70 && predators >= 18 && predators <= 58;
        if (balanced) {
          eqSeconds = Math.min(30, eqSeconds + dt);
          if (eqSeconds >= 30 && !badgeEarned) {
            badgeEarned = true;
            SoundEngine.sfx('victory');
          }
        } else {
          eqSeconds = Math.max(0, eqSeconds - dt * 0.5);
        }

        histTimer += dt;
        if (histTimer >= 0.25) {
          histTimer = 0;
          history.push({ p: producers, h: herbivores, a: predators });
          if (history.length > 70) history.shift();
        }

        engine.setHud(
          'Equilibrium: ' + eqSeconds.toFixed(1) + 's / 30s' + (badgeEarned ? ' (BADGE EARNED!)' : ''),
          'Biome: ' + (biome === 'reef' ? 'Coral Reef' : 'Sunlit Meadow') + ' · Sun ' + Math.round(sunlight) + '% · Nutrients ' + Math.round(nutrients) + '%'
        );
      },
      render2D: function (ctx) {
        var bg = ctx.createLinearGradient(0, 0, 0, H);
        if (biome === 'reef') {
          bg.addColorStop(0, '#0c3558');
          bg.addColorStop(1, '#091b33');
        } else {
          bg.addColorStop(0, '#173d3a');
          bg.addColorStop(1, '#0e1f26');
        }
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Left Living Biome Viewport
        ctx.fillStyle = 'rgba(7, 16, 30, 0.45)';
        roundRect(ctx, 26, 24, 520, 368, 12);
        ctx.fill();
        ctx.strokeStyle = '#2a4a72';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Producers (Kelp or Meadow Grass)
        var nProd = Math.max(2, Math.floor(producers / 7));
        for (var i = 0; i < nProd; i++) {
          var kx = 54 + (i * 470) / nProd;
          var sway = Math.sin(animTime * 2.2 + i) * 9;
          ctx.strokeStyle = biome === 'reef' ? '#34d399' : '#84cc16';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.moveTo(kx, 386);
          ctx.quadraticCurveTo(kx + sway, 325, kx + sway * 1.4, 275 - (i % 3) * 18);
          ctx.stroke();
        }

        // Herbivores
        var nHerb = Math.max(1, Math.floor(herbivores / 11));
        for (var h = 0; h < nHerb; h++) {
          var hx = 75 + ((animTime * 36 + h * 92) % 420);
          var hy = 195 + Math.sin(animTime * 2 + h) * 32 + (h % 2) * 36;
          drawSpriteOrFallback(ctx, 'animal_clownfish', hx, hy, 40, 40, function (c2) {
            c2.fillStyle = '#fb923c';
            c2.beginPath(); c2.ellipse(0, 0, 14, 9, 0, 0, Math.PI * 2); c2.fill();
          }, 0);
        }

        // Apex Predators
        var nPred = Math.max(1, Math.floor(predators / 13));
        for (var a = 0; a < nPred; a++) {
          var ax = 500 - ((animTime * 52 + a * 135) % 430);
          var ay = 86 + Math.cos(animTime * 1.6 + a) * 24 + (a % 2) * 24;
          drawSpriteOrFallback(ctx, 'animal_turtle', ax, ay, 48, 48, function (c2) {
            c2.fillStyle = '#38bdf8';
            c2.beginPath(); c2.ellipse(0, 0, 18, 11, 0, 0, Math.PI * 2); c2.fill();
          }, 0);
        }

        // Right Trophic Pyramid & Live Sparkline Panel
        ctx.fillStyle = 'rgba(13, 21, 42, 0.85)';
        roundRect(ctx, 566, 24, 368, 368, 12);
        ctx.fill();
        ctx.strokeStyle = '#2a3a64';
        ctx.stroke();

        var bars = [
          { label: 'Apex Swimmers', val: predators, col: '#38bdf8', lo: 18, hi: 58 },
          { label: 'Herbivores', val: herbivores, col: '#fb923c', lo: 25, hi: 70 },
          { label: 'Producers (Kelp/Grass)', val: producers, col: '#34d399', lo: 35, hi: 80 }
        ];
        for (var b = 0; b < bars.length; b++) {
          var by = 52 + b * 66;
          var br = bars[b];
          ctx.fillStyle = '#e2e8f0';
          ctx.font = 'bold 13px system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText(br.label + ': ' + Math.round(br.val), 586, by);
          ctx.fillStyle = '#1e293b';
          roundRect(ctx, 586, by + 10, 326, 20, 6);
          ctx.fill();
          // Healthy green zone marker
          ctx.fillStyle = 'rgba(94, 234, 212, 0.22)';
          ctx.fillRect(586 + (br.lo / 100) * 326, by + 8, ((br.hi - br.lo) / 100) * 326, 24);
          ctx.fillStyle = br.col;
          roundRect(ctx, 586, by + 10, (br.val / 100) * 326, 20, 6);
          ctx.fill();
        }

        // Sparkline
        ctx.strokeStyle = '#334155';
        ctx.strokeRect(586, 254, 326, 118);
        var keysH = [['p', '#34d399'], ['h', '#fb923c'], ['a', '#38bdf8']];
        for (var ki = 0; ki < keysH.length; ki++) {
          ctx.beginPath();
          ctx.strokeStyle = keysH[ki][1];
          ctx.lineWidth = 2;
          for (var hi = 0; hi < history.length; hi++) {
            var px = 588 + (hi / 70) * 322;
            var py = 368 - (history[hi][keysH[ki][0]] / 100) * 108;
            if (hi === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }

        // Controls Bar: Sliders + Buttons
        function drawSlider(label, val, y, col) {
          ctx.fillStyle = '#e2e8f0';
          ctx.font = 'bold 12px ui-monospace, monospace';
          ctx.textAlign = 'left';
          ctx.fillText(label + ': ' + Math.round(val) + '%', 40, y - 6);
          ctx.fillStyle = '#1e293b';
          roundRect(ctx, 40, y, 320, 14, 7);
          ctx.fill();
          var pct = (val - 20) / 80;
          ctx.fillStyle = col;
          roundRect(ctx, 40, y, pct * 320, 14, 7);
          ctx.fill();
        }
        drawSlider('Sunlight (←/→ or Drag)', sunlight, 444, '#f6c95d');
        drawSlider('Nutrients (↑/↓ or Drag)', nutrients, 498, '#5eead4');

        ctx.fillStyle = '#1d3c52';
        roundRect(ctx, 400, 435, 160, 48, 8);
        ctx.fill();
        ctx.strokeStyle = '#34d399';
        ctx.stroke();
        ctx.fillStyle = '#34d399';
        ctx.font = 'bold 13px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Seed Pulse (Space)', 480, 464);

        ctx.fillStyle = '#1d2d52';
        roundRect(ctx, 575, 435, 165, 48, 8);
        ctx.fill();
        ctx.strokeStyle = '#6ee7f9';
        ctx.stroke();
        ctx.fillStyle = '#6ee7f9';
        ctx.fillText('Flip Biome (Q)', 657, 464);

        if (badgeEarned) {
          drawBanner(ctx, '30-Second Ecosystem Equilibrium Badge!', 'Balanced Food Web Mastered!', '#5eead4');
        }
      }
    };
  }

  // =========================================================================
  // WORLD 8: lantern_fox_reading_town (Grades K-3 Bilingual EN/ES tú Dolch)
  // =========================================================================
  function createReadingWorld(engine) {
    var ROUNDS = [
      {
        enPrompt: 'Can you guide the fox to the warm lantern?',
        esPrompt: '¿Puedes guiar al zorro hacia la linterna cálida?',
        enTarget: 'warm', esTarget: 'cálida',
        enDistractors: ['cold', 'dark', 'fast'],
        esDistractors: ['fría', 'gris', 'alta']
      },
      {
        enPrompt: 'Look up! Help the fox find the bright star.',
        esPrompt: '¡Mira arriba! Ayuda al zorro a encontrar la estrella.',
        enTarget: 'star', esTarget: 'estrella',
        enDistractors: ['rock', 'pond', 'leaf'],
        esDistractors: ['roca', 'lago', 'hoja']
      },
      {
        enPrompt: 'The little fox wants to rest by the old oak tree.',
        esPrompt: 'El zorrito quiere descansar junto al gran árbol.',
        enTarget: 'tree', esTarget: 'árbol',
        enDistractors: ['bell', 'boat', 'door'],
        esDistractors: ['nube', 'bote', 'flor']
      },
      {
        enPrompt: 'Come play with your new woodland friend!',
        esPrompt: '¡Ven a jugar con tu nuevo amigo del bosque!',
        enTarget: 'friend', esTarget: 'amigo',
        enDistractors: ['sleep', 'cloud', 'stone'],
        esDistractors: ['sueño', 'piedra', 'viento']
      },
      {
        enPrompt: 'Follow the golden path all the way home.',
        esPrompt: 'Sigue el camino dorado de regreso a casa.',
        enTarget: 'home', esTarget: 'casa',
        enDistractors: ['jump', 'wind', 'blue'],
        esDistractors: ['salta', 'azul', 'luna']
      }
    ];

    var STONE_POS = [
      { x: 220, y: 230 },
      { x: 740, y: 230 },
      { x: 250, y: 410 },
      { x: 710, y: 410 }
    ];

    var fox = { x: W * 0.5, y: 325, tx: W * 0.5, ty: 325 };
    var lang = 'en'; // 'en' or 'es'
    var roundIdx = 0;
    var lanternsLit = 0;
    var stones = [];
    var feedback = '';
    var feedbackTimer = 0;

    function setupRound() {
      var r = ROUNDS[roundIdx % ROUNDS.length];
      var items = [
        { en: r.enTarget, es: r.esTarget, correct: true },
        { en: r.enDistractors[0], es: r.esDistractors[0], correct: false },
        { en: r.enDistractors[1], es: r.esDistractors[1], correct: false },
        { en: r.enDistractors[2], es: r.esDistractors[2], correct: false }
      ];
      // Deterministic shuffle per round
      for (var i = items.length - 1; i > 0; i--) {
        var j = (roundIdx * 3 + i * 7) % (i + 1);
        var tmp = items[i]; items[i] = items[j]; items[j] = tmp;
      }
      stones = [];
      for (var k = 0; k < 4; k++) {
        stones.push({
          x: STONE_POS[k].x,
          y: STONE_POS[k].y,
          en: items[k].en,
          es: items[k].es,
          correct: items[k].correct
        });
      }
      fox.x = W * 0.5;
      fox.y = 325;
      fox.tx = fox.x;
      fox.ty = fox.y;
    }

    function flipLanguage() {
      lang = lang === 'en' ? 'es' : 'en';
      SoundEngine.sfx('chime');
    }

    return {
      reset: function () {
        roundIdx = 0;
        lanternsLit = 0;
        lang = 'en';
        feedback = '';
        feedbackTimer = 0;
        setupRound();
      },
      onAction: function (code) {
        if (code === 'KeyQ' || code === 'KeyL') flipLanguage();
        else if (code === 'Space') {
          // Guide fox toward closest stone
          var best = stones[0];
          var bd = 99999;
          for (var i = 0; i < stones.length; i++) {
            var d = Math.hypot(stones[i].x - fox.x, stones[i].y - fox.y);
            if (d < bd) { bd = d; best = stones[i]; }
          }
          if (best) { fox.tx = best.x; fox.ty = best.y; }
        }
      },
      onPointer: function (nx, ny, isDown, isRight, isClick) {
        if (!isClick) return;
        var sx = nx * W;
        var sy = ny * H;
        // Language flip pill (top-right)
        if (sx >= W - 185 && sx <= W - 20 && sy >= 18 && sy <= 62) {
          flipLanguage();
          return;
        }
        fox.tx = clamp(sx, 70, W - 70);
        fox.ty = clamp(sy, 145, H - 55);
      },
      update: function (dt, keys) {
        var spd = 285 * (engine.remix.speed || 1.0);
        var kx = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
        var ky = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0);
        if (kx !== 0 || ky !== 0) {
          fox.x = clamp(fox.x + kx * spd * dt, 70, W - 70);
          fox.y = clamp(fox.y + ky * spd * dt, 145, H - 55);
          fox.tx = fox.x;
          fox.ty = fox.y;
        } else {
          var dx = fox.tx - fox.x;
          var dy = fox.ty - fox.y;
          var d = Math.hypot(dx, dy);
          if (d > 4) {
            fox.x += (dx / d) * Math.min(d, spd * dt);
            fox.y += (dy / d) * Math.min(d, spd * dt);
          }
        }

        feedbackTimer = Math.max(0, feedbackTimer - dt);

        // Check word stone arrival
        for (var i = 0; i < stones.length; i++) {
          var st = stones[i];
          if (Math.hypot(fox.x - st.x, fox.y - st.y) < 54) {
            if (st.correct) {
              lanternsLit++;
              roundIdx++;
              feedback = lang === 'en' ? 'Lantern Lit! Great reading!' : '¡Linterna encendida! ¡Muy bien!';
              feedbackTimer = 1.6;
              SoundEngine.sfx(lanternsLit % 3 === 0 ? 'victory' : 'coin');
              setupRound();
              break;
            } else {
              feedback = lang === 'en' ? 'Try another glowing word stone!' : '¡Prueba otra piedra iluminada!';
              feedbackTimer = 1.1;
              fox.x = W * 0.5;
              fox.y = 325;
              fox.tx = fox.x;
              fox.ty = fox.y;
              SoundEngine.sfx('bump');
              break;
            }
          }
        }

        engine.setHud(
          'Lanterns Lit: ' + lanternsLit + ' · Language: ' + (lang === 'en' ? 'English (EN)' : 'Español (tú)'),
          'Click or walk to the matching Dolch sight-word stone · Press Q/L to flip EN ↔ ES'
        );
      },
      render2D: function (ctx) {
        // High-contrast OKLCH twilight lantern town palette
        var bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#141b3a');
        bg.addColorStop(1, '#1d2b4f');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Lantern garland along the clearing
        ctx.strokeStyle = 'rgba(246, 201, 93, 0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(40, 126);
        ctx.quadraticCurveTo(W * 0.5, 162, W - 40, 126);
        ctx.stroke();
        for (var l = 0; l < 7; l++) {
          var lx = 110 + l * 124;
          var lit = l < (lanternsLit % 7 || (lanternsLit > 0 ? 7 : 0));
          ctx.fillStyle = lit ? '#fde047' : '#334155';
          ctx.beginPath();
          ctx.arc(lx, 140 + Math.sin((l / 6) * Math.PI) * 14, 9, 0, Math.PI * 2);
          ctx.fill();
        }

        // Story prompt bar
        var r = ROUNDS[roundIdx % ROUNDS.length];
        ctx.fillStyle = 'rgba(11, 16, 32, 0.92)';
        roundRect(ctx, 24, 18, W - 220, 74, 12);
        ctx.fill();
        ctx.strokeStyle = '#f6c95d';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#f6c95d';
        ctx.font = 'bold 19px system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(lang === 'en' ? r.enPrompt : r.esPrompt, 42, 50);
        ctx.fillStyle = '#5eead4';
        ctx.font = '13px ui-monospace, monospace';
        ctx.fillText(
          feedbackTimer > 0 ? feedback : (lang === 'en' ? 'Guide the Lantern Fox to the matching word stone.' : 'Guía al Zorro Linterna hacia la palabra correcta.'),
          42, 76
        );

        // EN <-> ES flip pill
        ctx.fillStyle = '#1f3660';
        roundRect(ctx, W - 184, 22, 160, 44, 10);
        ctx.fill();
        ctx.strokeStyle = '#5eead4';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#f4f6fb';
        ctx.font = 'bold 14px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(lang === 'en' ? 'EN → ES (tú)' : 'ES (tú) → EN', W - 104, 49);

        // Word Stones
        for (var i = 0; i < stones.length; i++) {
          var st = stones[i];
          var label = lang === 'en' ? st.en : st.es;
          ctx.fillStyle = '#24355e';
          roundRect(ctx, st.x - 86, st.y - 34, 172, 68, 16);
          ctx.fill();
          ctx.strokeStyle = '#6ee7f9';
          ctx.lineWidth = 2.5;
          ctx.stroke();
          ctx.fillStyle = '#fef08a';
          ctx.font = 'bold 24px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(label, st.x, st.y + 8);
        }

        // Lantern Fox
        drawSpriteOrFallback(ctx, 'animal_fox', fox.x, fox.y, 70, 70, function (c2) {
          c2.fillStyle = '#f97316';
          c2.beginPath(); c2.arc(0, 0, 24, 0, Math.PI * 2); c2.fill();
          c2.fillStyle = '#fef3c7';
          c2.beginPath(); c2.arc(0, 8, 12, 0, Math.PI * 2); c2.fill();
        }, 0);
      }
    };
  }

  // =========================================================================
  // Master Deck Runtime Controller
  // =========================================================================
  var Deck = (function () {
    var webglCanvas = null;
    var arcadeCanvas = null;
    var ctx2d = null;
    var cachedGl = null;
    var cachedGlRenderer = '';
    var probedGl = false;

    var keys = Object.create(null);
    var activeSlug = 'skybridge_ik_mech_3d';
    var activeWorld = null;
    var worldMap = Object.create(null);
    var rafId = null;
    var lastNow = 0;
    var startNow = 0;
    var onHudUpdate = null;
    var onWorldChanged = null;
    var pointerDown = false;

    var engine = {
      webglCanvas: null,
      arcadeCanvas: null,
      coop2P: false,
      remix: { theme: 0, speed: 1.0, title: '' },
      probeWebGL2: function (canvasOverride) {
        var c = canvasOverride || webglCanvas;
        if (!c) return { ok: false, renderer: 'No canvas', gl: null };
        if (probedGl) return { ok: Boolean(cachedGl), renderer: cachedGlRenderer, gl: cachedGl };
        probedGl = true;
        try {
          cachedGl = c.getContext('webgl2', { antialias: true, alpha: false });
        } catch (e) {
          cachedGl = null;
        }
        if (cachedGl) {
          cachedGlRenderer = String(cachedGl.getParameter(cachedGl.RENDERER) || 'WebGL2');
          return { ok: true, renderer: cachedGlRenderer, gl: cachedGl };
        }
        cachedGlRenderer = 'Unavailable';
        return { ok: false, renderer: cachedGlRenderer, gl: null };
      },
      setHud: function (scoreText, subText) {
        if (onHudUpdate) onHudUpdate(scoreText, subText);
      }
    };

    function getWorldMeta(slug) {
      for (var i = 0; i < WORLDS.length; i++) {
        if (WORLDS[i].slug === slug) return WORLDS[i];
      }
      return WORLDS[0];
    }

    function ensureWorldsCreated() {
      if (worldMap.skybridge_ik_mech_3d) return;
      worldMap.skybridge_ik_mech_3d = createSkybridgeWorld(engine);
      worldMap.castle_fortress_voxel = createVoxelWorld(engine);
      worldMap.canyon_drift_kart = createKartWorld(engine);
      worldMap.starlight_coop_joust = createCoopWorld(engine);
      worldMap.clockwork_domino_foundry = createDominoWorld(engine);
      worldMap.math_quarry_fractions = createFractionsWorld(engine);
      worldMap.biology_food_web_lab = createBiologyWorld(engine);
      worldMap.lantern_fox_reading_town = createReadingWorld(engine);
    }

    function loadWorld(slug) {
      ensureWorldsCreated();
      var meta = getWorldMeta(slug);
      activeSlug = meta.slug;
      activeWorld = worldMap[activeSlug];
      preloadWorldSprites(meta);
      activeWorld.reset();

      var useGl = meta.engine === 'webgl2' && activeWorld.usesWebGL2 && activeWorld.usesWebGL2();
      if (webglCanvas && arcadeCanvas) {
        webglCanvas.hidden = !useGl;
        arcadeCanvas.hidden = useGl;
      }

      fetchWorldPack(activeSlug, function (res) {
        if (onWorldChanged) onWorldChanged(meta, res);
      });
      if (onWorldChanged) onWorldChanged(meta, packCache[activeSlug] || null);
      return meta;
    }

    function resetWorld() {
      if (activeWorld) {
        activeWorld.reset();
        SoundEngine.sfx('chime');
      }
    }

    function setPadKey(code, isDown) {
      var wasDown = Boolean(keys[code]);
      keys[code] = Boolean(isDown);
      if (isDown && !wasDown && activeWorld && activeWorld.onAction) {
        activeWorld.onAction(code);
      }
    }

    function bindCanvasPointer(canvas) {
      if (!canvas) return;
      function normCoords(ev) {
        var rect = canvas.getBoundingClientRect();
        return {
          nx: clamp((ev.clientX - rect.left) / Math.max(1, rect.width), 0, 1),
          ny: clamp((ev.clientY - rect.top) / Math.max(1, rect.height), 0, 1)
        };
      }
      canvas.addEventListener('pointerdown', function (ev) {
        pointerDown = true;
        var pt = normCoords(ev);
        if (activeWorld && activeWorld.onPointer) {
          activeWorld.onPointer(pt.nx, pt.ny, true, ev.button === 2, true);
        }
      });
      canvas.addEventListener('pointermove', function (ev) {
        var pt = normCoords(ev);
        if (activeWorld && activeWorld.onPointer) {
          activeWorld.onPointer(pt.nx, pt.ny, pointerDown, false, false);
        }
      });
      window.addEventListener('pointerup', function () { pointerDown = false; });
      canvas.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
    }

    function tick(now) {
      if (!startNow) startNow = now;
      var dt = lastNow ? Math.min(0.05, (now - lastNow) * 0.001) : 0.016;
      lastNow = now;

      if (activeWorld) {
        activeWorld.update(dt, keys);
        if (webglCanvas && !webglCanvas.hidden && activeWorld.renderWebGL2) {
          activeWorld.renderWebGL2((now - startNow) * 0.001);
        } else if (ctx2d && activeWorld.render2D) {
          activeWorld.render2D(ctx2d);
        }
      }
      rafId = window.requestAnimationFrame(tick);
    }

    function mount(opts) {
      webglCanvas = opts.webglCanvas;
      arcadeCanvas = opts.arcadeCanvas;
      engine.webglCanvas = webglCanvas;
      engine.arcadeCanvas = arcadeCanvas;
      onHudUpdate = opts.onHudUpdate || null;
      onWorldChanged = opts.onWorldChanged || null;
      engine.remix = parseRemixHash(window.location.hash);

      if (arcadeCanvas) {
        ctx2d = arcadeCanvas.getContext('2d');
      }
      bindCanvasPointer(webglCanvas);
      bindCanvasPointer(arcadeCanvas);

      window.addEventListener('keydown', function (ev) {
        if (ev.target && /INPUT|TEXTAREA|SELECT/.test(ev.target.tagName)) return;
        var code = ev.code;
        if (/^(ArrowUp|ArrowDown|ArrowLeft|ArrowRight|Space)$/.test(code)) {
          ev.preventDefault();
        }
        setPadKey(code, true);
      });
      window.addEventListener('keyup', function (ev) {
        setPadKey(ev.code, false);
      });

      if (rafId === null) {
        rafId = window.requestAnimationFrame(tick);
      }
      return loadWorld(opts.initialSlug || 'skybridge_ik_mech_3d');
    }

    function buildRemixUrl() {
      engine.remix.theme = (engine.remix.theme + 1) % 4;
      var payload = {
        slug: activeSlug,
        theme: engine.remix.theme,
        speed: engine.remix.speed || 1.0,
        title: getWorldMeta(activeSlug).title
      };
      var token = encodeBase64Url(JSON.stringify(payload));
      var base = window.location.origin + window.location.pathname;
      return base + '?game=' + encodeURIComponent(activeSlug) + '#r=' + token;
    }

    return {
      WORLDS: WORLDS,
      probeWebGL2: engine.probeWebGL2,
      mount: mount,
      loadWorld: loadWorld,
      resetWorld: resetWorld,
      toggleAudio: function () { return SoundEngine.toggle(); },
      toggleCoop: function () {
        engine.coop2P = !engine.coop2P;
        SoundEngine.sfx('chime');
        return engine.coop2P;
      },
      setPadKey: setPadKey,
      parseRemixHash: parseRemixHash,
      buildRemixUrl: buildRemixUrl,
      getState: function () {
        return {
          slug: activeSlug,
          audioEnabled: SoundEngine.isEnabled(),
          coop2P: engine.coop2P,
          remix: engine.remix
        };
      }
    };
  })();

  window.WishsmithPlayableDeck = Deck;
})();
