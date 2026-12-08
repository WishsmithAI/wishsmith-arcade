// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
// MIT License - Wishsmith
// Upside-Down Barn Relay (gravity_flip_relay) - dual-target co-op puzzle-platformer kit.
// Exports: buildPassport(recipe), buildWeb(recipe) -> { html, js }, buildGodot(recipe) -> { mainGd }.
// Each player flips their OWN gravity (P1 Space, P2 Enter) to walk on the barn floor or ceiling.
// Paired pressure pads open gates / grow bridges so the partner can cross; both must reach the exit.
// Level data and all tuning numbers live in recipe.params (defaults are built in below).

const DEFAULT_PARAMS = {
  "corridor_w": 26,
  "corridor_h": 8,
  "player_h": 1.5,
  "player_hw": 0.3,
  "speed": 6,
  "accel": 48,
  "air_accel": 26,
  "gravity": 38,
  "flip_kick": 3,
  "spring_v": 14,
  "spring_land": 4.2,
  "coyote": 0.1,
  "flip_buffer": 0.14,
  "pad_radius": 0.7,
  "pad_grace": 0.35,
  "respawn_delay": 0.9,
  "invuln": 1.2,
  "lives": 4,
  "coin_value": 100,
  "chest_value": 500,
  "relay_value": 400,
  "combo_window": 3,
  "combo_max": 8,
  "clear_value": 1000,
  "time_bonus_per_s": 10,
  "life_bonus": 100,
  "exit_hold": 0.5,
  "stages": [
    {
      "name": "Hay Loft Hello",
      "tip": "Flip gravity to dodge the beams!",
      "par": 35,
      "spawn": [
        [
          1.2,
          1
        ],
        [
          2.2,
          -1
        ]
      ],
      "exit": 23.2,
      "lasers": [
        {
          "x": 6.5,
          "lane": "F",
          "h": 3.6
        },
        {
          "x": 10.5,
          "lane": "C",
          "h": 3.6
        },
        {
          "x": 14.5,
          "lane": "F",
          "h": 3.6
        },
        {
          "x": 19.5,
          "lane": "C",
          "h": 3.6
        }
      ],
      "floor": [
        [
          0,
          15.5
        ],
        [
          17.2,
          26
        ]
      ],
      "ceil": [
        [
          0,
          26
        ]
      ],
      "coins": [
        [
          3.4,
          "F"
        ],
        [
          4.2,
          "C"
        ],
        [
          5.25,
          4
        ],
        [
          8.5,
          "F"
        ],
        [
          9.5,
          "F"
        ],
        [
          8.4,
          "C"
        ],
        [
          12.5,
          "C"
        ],
        [
          12.2,
          "F"
        ],
        [
          16.2,
          "C"
        ],
        [
          17.8,
          4
        ],
        [
          21.8,
          "F"
        ],
        [
          22.6,
          "F"
        ],
        [
          21.5,
          "C"
        ]
      ],
      "chest": [
        12,
        "F"
      ],
      "links": []
    },
    {
      "name": "First Relay",
      "tip": "One holds the pad - one crosses the gate!",
      "par": 45,
      "spawn": [
        [
          1.2,
          1
        ],
        [
          2.2,
          -1
        ]
      ],
      "exit": 23.2,
      "lasers": [
        {
          "x": 5.5,
          "lane": "F",
          "h": 3.6
        },
        {
          "x": 20,
          "lane": "C",
          "h": 3.6
        }
      ],
      "coins": [
        [
          3.2,
          "F"
        ],
        [
          3.4,
          "C"
        ],
        [
          4.4,
          4
        ],
        [
          7,
          "C"
        ],
        [
          7.8,
          "F"
        ],
        [
          10.6,
          "F"
        ],
        [
          10.8,
          "C"
        ],
        [
          14.8,
          "C"
        ],
        [
          15.4,
          "F"
        ],
        [
          18.2,
          "C"
        ],
        [
          18.9,
          4
        ],
        [
          21.8,
          "F"
        ],
        [
          22.6,
          "F"
        ]
      ],
      "chest": [
        7,
        "F"
      ],
      "links": [
        {
          "id": "L1",
          "kind": "gate",
          "x": 13,
          "starter": 1,
          "a": {
            "x": 9,
            "lane": "F"
          },
          "b": {
            "x": 16.5,
            "lane": "C"
          }
        }
      ]
    },
    {
      "name": "Spring Chicken",
      "tip": "Spring pads launch you over pits and beams!",
      "par": 55,
      "spawn": [
        [
          1.2,
          1
        ],
        [
          2.2,
          -1
        ]
      ],
      "exit": 23.2,
      "lasers": [
        {
          "x": 9.2,
          "lane": "C",
          "h": 3.6
        },
        {
          "x": 22,
          "lane": "F",
          "h": 3.6
        }
      ],
      "floor": [
        [
          0,
          8
        ],
        [
          10.4,
          26
        ]
      ],
      "ceil": [
        [
          0,
          26
        ]
      ],
      "springs": [
        {
          "x": 6.4,
          "lane": "F"
        }
      ],
      "coins": [
        [
          3.4,
          "F"
        ],
        [
          3.6,
          "C"
        ],
        [
          8.6,
          2.6
        ],
        [
          9.2,
          3.2
        ],
        [
          10,
          2.6
        ],
        [
          12,
          "F"
        ],
        [
          12.6,
          "C"
        ],
        [
          14.4,
          "C"
        ],
        [
          14.8,
          "F"
        ],
        [
          17.6,
          "F"
        ],
        [
          17.8,
          "C"
        ],
        [
          21,
          "C"
        ],
        [
          23.8,
          "C"
        ]
      ],
      "chest": [
        8.8,
        4
      ],
      "links": [
        {
          "id": "L1",
          "kind": "gate",
          "x": 16,
          "starter": 2,
          "a": {
            "x": 13,
            "lane": "C"
          },
          "b": {
            "x": 19.5,
            "lane": "F"
          }
        }
      ]
    },
    {
      "name": "Bridge Builders",
      "tip": "Hold the pad to grow a bridge over the void!",
      "par": 70,
      "spawn": [
        [
          1,
          1
        ],
        [
          1.4,
          -1
        ]
      ],
      "exit": 23.2,
      "lasers": [
        {
          "x": 5,
          "lane": "F",
          "h": 1.3
        },
        {
          "x": 5,
          "lane": "C",
          "h": 3.6
        }
      ],
      "floor": [
        [
          0,
          10
        ],
        [
          14,
          26
        ]
      ],
      "ceil": [
        [
          0,
          10
        ],
        [
          14,
          26
        ]
      ],
      "springs": [
        {
          "x": 3,
          "lane": "F"
        }
      ],
      "coins": [
        [
          2,
          "F"
        ],
        [
          5,
          3
        ],
        [
          7.6,
          "F"
        ],
        [
          8,
          "C"
        ],
        [
          11,
          "F"
        ],
        [
          12,
          "F"
        ],
        [
          13,
          "F"
        ],
        [
          15.2,
          "C"
        ],
        [
          16.2,
          "F"
        ],
        [
          17,
          "C"
        ],
        [
          20.4,
          "F"
        ],
        [
          20.8,
          "C"
        ],
        [
          23.6,
          "F"
        ]
      ],
      "chest": [
        7.6,
        "C"
      ],
      "links": [
        {
          "id": "L1",
          "kind": "bridge",
          "lane": "F",
          "x0": 10,
          "x1": 14,
          "starter": 2,
          "a": {
            "x": 8.4,
            "lane": "F"
          },
          "b": {
            "x": 15.6,
            "lane": "C"
          }
        },
        {
          "id": "L2",
          "kind": "gate",
          "x": 19,
          "starter": 1,
          "a": {
            "x": 16.4,
            "lane": "F"
          },
          "b": {
            "x": 21.8,
            "lane": "C"
          }
        }
      ]
    },
    {
      "name": "Grand Barn Finale",
      "tip": "Everything at once - relay like champions!",
      "par": 90,
      "spawn": [
        [
          1,
          1
        ],
        [
          1,
          -1
        ]
      ],
      "exit": 23.2,
      "lasers": [
        {
          "x": 4.6,
          "lane": "F",
          "h": 1.3
        },
        {
          "x": 4.6,
          "lane": "C",
          "h": 1.3
        },
        {
          "x": 15.6,
          "lane": "C",
          "h": 3.6
        }
      ],
      "floor": [
        [
          0,
          14.3
        ],
        [
          16.8,
          18.5
        ],
        [
          21.5,
          26
        ]
      ],
      "ceil": [
        [
          0,
          18.5
        ],
        [
          21.5,
          26
        ]
      ],
      "springs": [
        {
          "x": 2.7,
          "lane": "F"
        },
        {
          "x": 2.7,
          "lane": "C"
        },
        {
          "x": 12.9,
          "lane": "F"
        }
      ],
      "coins": [
        [
          1.8,
          "F"
        ],
        [
          1.8,
          "C"
        ],
        [
          5,
          2.8
        ],
        [
          4.4,
          5.2
        ],
        [
          7,
          "F"
        ],
        [
          7,
          "C"
        ],
        [
          11,
          "F"
        ],
        [
          11,
          "C"
        ],
        [
          15.5,
          2.4
        ],
        [
          17.4,
          "F"
        ],
        [
          17.6,
          "C"
        ],
        [
          20,
          3
        ],
        [
          22.5,
          "F"
        ],
        [
          24.2,
          "C"
        ]
      ],
      "chest": [
        15,
        3.3
      ],
      "links": [
        {
          "id": "L1",
          "kind": "gate",
          "x": 9.5,
          "starter": 1,
          "a": {
            "x": 7,
            "lane": "C"
          },
          "b": {
            "x": 11,
            "lane": "F"
          }
        },
        {
          "id": "L2",
          "kind": "bridge",
          "lane": "F",
          "x0": 18.5,
          "x1": 21.5,
          "starter": 2,
          "a": {
            "x": 17.4,
            "lane": "C"
          },
          "b": {
            "x": 22.4,
            "lane": "C"
          }
        }
      ]
    }
  ]
};
const DEFAULT_THEME = { sky: '#fcd34d', ground: '#9a5b2b', accent: '#f43f5e' };
const DEFAULT_ASSETS = ["anim_hero_adventurer","anim_hero_racer","anim_plat_spring_bounce","plat_star_coin","plat_goal_flagpole","party_balloon_arch","anim_party_treasure_chest"];

// Shared fixed-step simulation (identical text is embedded into game.js).
const SIM_CORE = String.raw`// ===== SIM_CORE_BEGIN =====
// Deterministic fixed-step simulation: gravity-flip corridor, pads, gates, bridges, lasers, springs, AI partner.
function createSim(P, emit) {
  var H = P.corridor_h, W = P.corridor_w, HH = P.player_h * 0.5, HW = P.player_hw;
  var CELL = 0.5, NC = Math.floor(W / CELL);
  var NN = NC * 2;
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function ev(name, data) { if (emit) emit(name, data || {}); }
  function laneOf(g) { return g === 1 ? 0 : 1; }
  function mk(i) {
    return { i: i, x: 1, cy: HH, vx: 0, vy: 0, g: 1, grounded: true, coyote: 0, flipBuf: 0, facing: 1,
      dead: false, deadT: 0, invuln: 0, springCd: 0, pressing: -1, inExit: false, safe: [], safeT: 0,
      flipAnim: 0, landSquash: 0, lastFlipT: -9, spawn: [1, 1], deaths: 0 };
  }
  var sim = { P: P, t: 0, stageIdx: 0, phase: 'play', phaseT: 0, score: 0, combo: 0, comboT: 0, lives: P.lives,
    stageT: 0, stageScore0: 0, exitT: 0, st: null, pl: [mk(0), mk(1)], links: [], pads: [], springs: [], lasers: [],
    coins: [], chest: null, segs: [[], []], retries: 0, maxCombo: 0, relays: 0, clears: 0, deaths: 0, status: '',
    coinsGot: 0, W: W, H: H, HH: HH, HW: HW, CELL: CELL, NC: NC, lastClear: null };
  var ai = [{ wait: 0, springDir: 0, tx: 0, ax: 0, flip: false, t: 0, key: '' }, { wait: 0, springDir: 0, tx: 0, ax: 0, flip: false, t: 0, key: '' }];
  sim.ai = ai;

  // ---------- stage loading ----------
  function loadStage(i) {
    var s = P.stages[i];
    sim.st = s; sim.stageIdx = i; sim.phase = 'play'; sim.phaseT = 0; sim.stageT = 0; sim.exitT = 0;
    sim.stageScore0 = sim.score; sim.lives = P.lives;
    sim.segs = [(s.floor || [[0, W]]).map(function (q) { return [q[0], q[1]]; }), (s.ceil || [[0, W]]).map(function (q) { return [q[0], q[1]]; })];
    sim.lasers = (s.lasers || []).map(function (l) { var h = l.h || 4.2; return { x: l.x, lane: l.lane === 'C' ? 1 : 0, h: h, low: h < 1.8, flash: 0 }; });
    sim.springs = (s.springs || []).map(function (q) { return { x: q.x, lane: q.lane === 'C' ? 1 : 0, pulse: 0 }; });
    sim.pads = []; sim.links = [];
    (s.links || []).forEach(function (L, k) {
      var link = { id: L.id, k: k, kind: L.kind, starter: L.starter || 1, holdT: 0, open: false, openAmt: 0, passed: [false, false], done: false, lane: 0 };
      if (L.kind === 'gate') { link.gx = L.x; link.x0 = L.x - 0.45; link.x1 = L.x + 0.45; }
      else { link.lane = L.lane === 'C' ? 1 : 0; link.x0 = L.x0; link.x1 = L.x1; link.gx = (L.x0 + L.x1) * 0.5; }
      var pa = { x: L.a.x, lane: L.a.lane === 'C' ? 1 : 0, link: k, role: 'A', pressed: false, glow: 0, idx: sim.pads.length };
      sim.pads.push(pa);
      var pb = { x: L.b.x, lane: L.b.lane === 'C' ? 1 : 0, link: k, role: 'B', pressed: false, glow: 0, idx: sim.pads.length };
      sim.pads.push(pb);
      link.a = pa; link.b = pb;
      sim.links.push(link);
    });
    sim.coins = (s.coins || []).map(function (c) {
      var lane = (c[1] === 'F') ? 0 : (c[1] === 'C' ? 1 : -1);
      var y = lane === 0 ? 0.95 : (lane === 1 ? H - 0.95 : c[1]);
      return { x: c[0], y: y, lane: lane, taken: false, kind: 'coin', pop: 0 };
    });
    sim.chest = s.chest ? { x: s.chest[0], y: (s.chest[1] === 'F' ? 0.75 : (s.chest[1] === 'C' ? H - 0.75 : s.chest[1])), lane: s.chest[1] === 'F' ? 0 : (s.chest[1] === 'C' ? 1 : -1), taken: false, kind: 'chest', pop: 0 } : null;
    sim.exitX = s.exit;
    for (var n = 0; n < 2; n++) {
      var p = sim.pl[n];
      p.x = s.spawn[n][0]; p.g = s.spawn[n][1]; p.cy = p.g === 1 ? HH : H - HH; p.vx = 0; p.vy = 0;
      p.grounded = true; p.coyote = 0; p.flipBuf = 0; p.dead = false; p.deadT = 0; p.invuln = 0.6; p.springCd = 0;
      p.pressing = -1; p.inExit = false; p.safe = []; p.safeT = 0; p.facing = 1; p.spawn = [s.spawn[n][0], s.spawn[n][1]];
      ai[n].wait = 0; ai[n].springDir = 0; ai[n].t = 0; ai[n].ax = 0; ai[n].flip = false;
    }
    ev('stage_start', { stage: i, name: s.name });
  }
  sim.loadStage = loadStage;

  function resetRun() {
    sim.score = 0; sim.combo = 0; sim.comboT = 0; sim.maxCombo = 0; sim.relays = 0; sim.clears = 0; sim.deaths = 0; sim.coinsGot = 0; sim.t = 0; sim.retries = 0;
    loadStage(0);
  }
  sim.resetRun = resetRun;

  // ---------- geometry helpers ----------
  function solidPoint(lane, x) {
    var seg = sim.segs[lane];
    for (var i = 0; i < seg.length; i++) if (x >= seg[i][0] && x <= seg[i][1]) return true;
    for (var k = 0; k < sim.links.length; k++) {
      var L = sim.links[k];
      if (L.kind === 'bridge' && L.lane === lane && L.open && x >= L.x0 && x <= L.x1) return true;
    }
    return false;
  }
  function supportedAt(lane, x) {
    return solidPoint(lane, x) || solidPoint(lane, x - HW + 0.06) || solidPoint(lane, x + HW - 0.06);
  }
  function fullySolid(lane, a, b) { return solidPoint(lane, a) && solidPoint(lane, (a + b) * 0.5) && solidPoint(lane, b); }
  sim.solidPoint = solidPoint;

  // ---------- player update ----------
  function die(p, why) {
    if (p.dead || p.invuln > 0) return;
    p.dead = true; p.deadT = P.respawn_delay; p.deaths++; sim.deaths++;
    sim.combo = 0; sim.comboT = 0;
    sim.lives--;
    ev('death', { i: p.i, why: why, x: p.x, y: p.cy });
    if (sim.lives <= 0 && sim.phase === 'play') { sim.phase = 'retry'; sim.phaseT = 0; ev('retry', {}); }
  }
  function respawn(p) {
    var rec = null;
    if (p.safe.length > 0) rec = p.safe[Math.max(0, p.safe.length - 4)];
    var rx = rec ? rec.x : p.spawn[0], rg = rec ? rec.g : p.spawn[1];
    p.x = rx; p.g = rg; p.cy = rg === 1 ? HH : H - HH; p.vx = 0; p.vy = 0; p.grounded = true; p.dead = false;
    p.invuln = P.invuln; p.coyote = 0; p.flipBuf = 0; p.springCd = 0.3; p.safe = p.safe.slice(0, Math.max(0, p.safe.length - 3));
    ev('respawn', { i: p.i, x: p.x, g: p.g });
  }
  function nearHazard(lane, x) {
    for (var i = 0; i < sim.lasers.length; i++) { var l = sim.lasers[i]; if (l.lane === lane && Math.abs(l.x - x) < 1.4) return true; }
    for (var j = 0; j < sim.springs.length; j++) { var s = sim.springs[j]; if (s.lane === lane && Math.abs(s.x - x) < 1.0) return true; }
    for (var k = 0; k < sim.links.length; k++) { var L = sim.links[k]; if (L.kind === 'gate' && Math.abs(L.gx - x) < 1.2) return true; }
    return false;
  }

  function updatePlayer(p, inp, dt) {
    if (p.dead) { p.deadT -= dt; if (p.deadT <= 0) respawn(p); return; }
    var playing = sim.phase === 'play';
    var ax = playing ? clamp(inp.ax, -1, 1) : 0;
    p.invuln = Math.max(0, p.invuln - dt);
    p.springCd = Math.max(0, p.springCd - dt);
    p.flipAnim = Math.max(0, p.flipAnim - dt);
    p.landSquash = Math.max(0, p.landSquash - dt);
    p.coyote = p.grounded ? P.coyote : Math.max(0, p.coyote - dt);
    p.flipBuf = Math.max(0, p.flipBuf - dt);
    if (inp.flip && playing) p.flipBuf = P.flip_buffer;
    if (p.flipBuf > 0 && (p.grounded || p.coyote > 0)) {
      p.g = -p.g; p.grounded = false; p.coyote = 0; p.flipBuf = 0;
      p.vy = -p.g * P.flip_kick; p.flipAnim = 0.5; p.lastFlipT = sim.t;
      ev('flip', { i: p.i, x: p.x, y: p.cy, g: p.g });
    }
    // horizontal
    var acc = p.grounded ? P.accel : P.air_accel;
    p.vx += clamp(ax * P.speed - p.vx, -acc * dt, acc * dt);
    if (ax !== 0) p.facing = ax > 0 ? 1 : -1;
    var nx = clamp(p.x + p.vx * dt, HW, W - HW);
    for (var gi = 0; gi < sim.links.length; gi++) {
      var L = sim.links[gi];
      if (L.kind !== 'gate' || L.open) continue;
      var half = 0.15 + HW;
      if (Math.abs(nx - L.gx) < half) {
        if (Math.abs(p.vx) > 2.0) ev('bump', { i: p.i, x: L.gx, y: p.cy });
        nx = p.x <= L.gx ? L.gx - half : L.gx + half; p.vx = 0;
      }
    }
    p.x = nx;
    var lane = laneOf(p.g);
    // vertical
    if (p.grounded) {
      if (!supportedAt(lane, p.x)) p.grounded = false;
      else { p.vy = 0; p.cy = p.g === 1 ? HH : H - HH; }
    }
    if (!p.grounded) {
      var prevFeet = p.cy - p.g * HH;
      p.vy -= p.g * P.gravity * dt;
      p.cy += p.vy * dt;
      var feet = p.cy - p.g * HH;
      var surf = p.g === 1 ? 0 : H;
      var crossed = p.g === 1 ? (prevFeet >= surf - 0.06 && feet <= surf) : (prevFeet <= surf + 0.06 && feet >= surf);
      if (crossed && p.vy * p.g <= 0 && supportedAt(lane, p.x)) {
        var imp = Math.abs(p.vy);
        p.cy = p.g === 1 ? HH : H - HH; p.vy = 0; p.grounded = true;
        p.landSquash = 0.22;
        ev('land', { i: p.i, x: p.x, y: surf, g: p.g, impact: imp });
      }
      if (p.cy < -3.6 || p.cy > H + 3.6) die(p, 'fall');
    }
    // springs
    if (p.grounded && p.springCd <= 0) {
      for (var si = 0; si < sim.springs.length; si++) {
        var sp = sim.springs[si];
        if (sp.lane === lane && Math.abs(p.x - sp.x) < 0.55) {
          p.vy = p.g * P.spring_v; p.grounded = false; p.springCd = 0.35; p.coyote = 0; sp.pulse = 1;
          ev('spring', { i: p.i, x: sp.x, g: p.g });
        }
      }
    }
    // lasers
    if (!p.dead) {
      for (var li = 0; li < sim.lasers.length; li++) {
        var ls = sim.lasers[li];
        var y0 = ls.lane === 0 ? 0 : H - ls.h, y1 = ls.lane === 0 ? ls.h : H;
        if (Math.abs(p.x - ls.x) < 0.12 + HW - 0.05 && p.cy + HH > y0 && p.cy - HH < y1) { ls.flash = 1; die(p, 'zap'); break; }
      }
    }
    // pad pressing
    p.pressing = -1;
    if (p.grounded && !p.dead) {
      for (var pi = 0; pi < sim.pads.length; pi++) {
        var pd = sim.pads[pi];
        if (pd.lane === lane && Math.abs(p.x - pd.x) < P.pad_radius) { p.pressing = pi; break; }
      }
    }
    // safe respawn records
    if (p.grounded && !p.dead) {
      p.safeT -= dt;
      if (p.safeT <= 0) {
        p.safeT = 0.3;
        if (!nearHazard(lane, p.x) && fullySolid(lane, p.x - 0.5, p.x + 0.5)) {
          p.safe.push({ x: p.x, g: p.g });
          if (p.safe.length > 12) p.safe.shift();
        }
      }
    }
    p.inExit = p.grounded && !p.dead && p.x >= sim.exitX;
  }

  // ---------- scoring ----------
  function addScore(v, why, x, y) {
    sim.score += v;
    ev('score', { v: v, why: why, x: x, y: y });
  }
  function collect(p) {
    var list = sim.coins;
    for (var i = 0; i <= list.length; i++) {
      var c = i < list.length ? list[i] : sim.chest;
      if (!c || c.taken) continue;
      if (Math.abs(p.x - c.x) < 0.75 && Math.abs(p.cy - c.y) < 1.15) {
        c.taken = true;
        if (c.kind === 'chest') {
          addScore(P.chest_value, 'chest', c.x, c.y);
          ev('chest', { i: p.i, x: c.x, y: c.y });
        } else {
          sim.combo = Math.min(P.combo_max, sim.combo + 1); sim.comboT = P.combo_window;
          if (sim.combo > sim.maxCombo) sim.maxCombo = sim.combo;
          sim.coinsGot++;
          addScore(P.coin_value * sim.combo, 'coin', c.x, c.y);
          ev('coin', { i: p.i, x: c.x, y: c.y, combo: sim.combo });
        }
      }
    }
  }

  // ---------- main step ----------
  function step(dt, inp) {
    sim.t += dt; sim.phaseT += dt;
    var playing = sim.phase === 'play';
    if (playing) sim.stageT += dt;
    if (sim.comboT > 0) { sim.comboT -= dt; if (sim.comboT <= 0) sim.combo = 0; }
    // links
    for (var pi = 0; pi < sim.pads.length; pi++) sim.pads[pi].pressed = false;
    for (var n = 0; n < 2; n++) { var pr = sim.pl[n].pressing; if (pr >= 0) sim.pads[pr].pressed = true; }
    for (var k = 0; k < sim.links.length; k++) {
      var L = sim.links[k];
      var was = L.open;
      if (L.a.pressed || L.b.pressed) L.holdT = P.pad_grace; else L.holdT = Math.max(0, L.holdT - dt);
      L.open = L.holdT > 0;
      L.openAmt += ((L.open ? 1 : 0) - L.openAmt) * Math.min(1, dt * 10);
      L.a.glow += ((L.a.pressed ? 1 : 0) - L.a.glow) * Math.min(1, dt * 14);
      L.b.glow += ((L.b.pressed ? 1 : 0) - L.b.glow) * Math.min(1, dt * 14);
      if (L.open && !was) ev('link_open', { k: k, kind: L.kind, x: L.gx });
      if (!L.open && was) ev('link_close', { k: k, kind: L.kind, x: L.gx });
    }
    for (var sx = 0; sx < sim.springs.length; sx++) sim.springs[sx].pulse = Math.max(0, sim.springs[sx].pulse - dt * 3);
    for (var lx = 0; lx < sim.lasers.length; lx++) sim.lasers[lx].flash = Math.max(0, sim.lasers[lx].flash - dt * 4);
    // players
    for (var i = 0; i < 2; i++) updatePlayer(sim.pl[i], inp[i], dt);
    if (playing) {
      for (var j = 0; j < 2; j++) if (!sim.pl[j].dead) collect(sim.pl[j]);
      // relay passes
      for (var q = 0; q < sim.links.length; q++) {
        var LK = sim.links[q];
        for (var m = 0; m < 2; m++) {
          var pm = sim.pl[m];
          if (!LK.passed[m] && !pm.dead && pm.x > LK.x1 + 0.05 && pm.cy > -2 && pm.cy < H + 2) {
            LK.passed[m] = true;
            if (LK.open) { addScore(P.relay_value / 4, 'cross', LK.gx, 4); ev('cross', { i: m, k: q, x: LK.gx }); }
          }
        }
        if (!LK.done && LK.passed[0] && LK.passed[1]) {
          LK.done = true; sim.relays++;
          addScore(P.relay_value, 'relay', LK.gx, 4);
          sim.combo = Math.min(P.combo_max, sim.combo + 2); sim.comboT = P.combo_window; if (sim.combo > sim.maxCombo) sim.maxCombo = sim.combo;
          ev('relay', { k: q, x: LK.gx });
        }
      }
      // exit
      if (sim.pl[0].inExit && sim.pl[1].inExit) sim.exitT += dt; else sim.exitT = 0;
      if (sim.exitT >= P.exit_hold) {
        var par = sim.st.par || 60;
        var tb = Math.max(0, Math.round((par - sim.stageT) * P.time_bonus_per_s));
        var lb = Math.max(0, sim.lives) * P.life_bonus;
        var gain = P.clear_value + tb + lb;
        sim.lastClear = { stage: sim.stageIdx, gain: gain, timeBonus: tb, lifeBonus: lb, time: sim.stageT };
        addScore(gain, 'clear', sim.exitX, 4);
        sim.phase = 'clear'; sim.phaseT = 0; sim.clears++;
        ev('stage_clear', { stage: sim.stageIdx, gain: gain, last: sim.stageIdx >= P.stages.length - 1 });
      }
    } else if (sim.phase === 'clear') {
      var lastStage = sim.stageIdx >= P.stages.length - 1;
      if (lastStage) { if (sim.phaseT > 2.4) { sim.phase = 'finale'; sim.phaseT = 0; ev('finale', { score: sim.score }); } }
      else if (sim.phaseT > 3.0) loadStage(sim.stageIdx + 1);
    } else if (sim.phase === 'retry') {
      if (sim.phaseT > 2.0) { sim.score = sim.stageScore0; sim.combo = 0; sim.retries++; loadStage(sim.stageIdx); ev('retry_go', {}); }
    }
  }
  sim.step = step;

  // ---------- AI partner: grid planner ----------
  var standCache = null, standStamp = -1;
  function standable(lane, ci) {
    var x = (ci + 0.5) * CELL;
    if (ci < 0 || ci >= NC) return false;
    if (!fullySolid(lane, x - 0.35, x + 0.35)) return false;
    var i;
    for (i = 0; i < sim.lasers.length; i++) { var l = sim.lasers[i]; if (l.lane === lane && Math.abs(l.x - x) < 1.1) return false; }
    for (i = 0; i < sim.springs.length; i++) { var s = sim.springs[i]; if (s.lane === lane && Math.abs(s.x - x) < 0.85) return false; }
    for (i = 0; i < sim.links.length; i++) { var L = sim.links[i]; if (L.kind === 'gate' && !L.open && Math.abs(L.gx - x) < 1.0) return false; }
    return true;
  }
  function coinNear(lane, x) {
    for (var i = 0; i < sim.coins.length; i++) { var c = sim.coins[i]; if (!c.taken && c.lane === lane && Math.abs(c.x - x) < 0.5) return true; }
    return false;
  }
  function blockedBetween(lane, xa, xb) {
    var lo = Math.min(xa, xb), hi = Math.max(xa, xb), i;
    for (i = 0; i < sim.lasers.length; i++) { var l = sim.lasers[i]; if (l.lane === lane && !l.low && l.x > lo - 0.3 && l.x < hi + 0.3) return true; }
    for (i = 0; i < sim.links.length; i++) { var L = sim.links[i]; if (L.kind === 'gate' && !L.open && L.gx > lo - 0.4 && L.gx < hi + 0.4) return true; }
    return false;
  }
  // returns { dist[], prev[], via[] } from start node
  function dijkstra(start) {
    var st = [new Array(NC), new Array(NC)];
    var ln, ci;
    for (ln = 0; ln < 2; ln++) for (ci = 0; ci < NC; ci++) st[ln][ci] = standable(ln, ci);
    var dist = new Array(NN), prev = new Array(NN), kind = new Array(NN), done = new Array(NN);
    for (var q = 0; q < NN; q++) { dist[q] = 1e9; prev[q] = -1; kind[q] = ''; done[q] = false; }
    dist[start] = 0;
    for (;;) {
      var u = -1, best = 1e9;
      for (var w = 0; w < NN; w++) if (!done[w] && dist[w] < best) { best = dist[w]; u = w; }
      if (u < 0) break;
      done[u] = true;
      var lane = u >= NC ? 1 : 0, c = u - lane * NC;
      var relax = function (v, cost, k) { if (dist[u] + cost < dist[v]) { dist[v] = dist[u] + cost; prev[v] = u; kind[v] = k; } };
      for (var d = -1; d <= 1; d += 2) {
        var c2 = c + d;
        if (c2 < 0 || c2 >= NC) continue;
        if (st[lane][c2]) {
          relax(lane * NC + c2, coinNear(lane, (c2 + 0.5) * CELL) ? 0.45 : 1.0, 'walk');
        } else {
          // spring hop edge
          var x2 = (c2 + 0.5) * CELL;
          for (var si = 0; si < sim.springs.length; si++) {
            var sp = sim.springs[si];
            if (sp.lane !== lane || Math.abs(sp.x - x2) >= 0.85) continue;
            if ((sp.x - (c + 0.5) * CELL) * d <= 0) continue;
            var tx = sp.x + d * P.spring_land, lc = Math.floor(tx / CELL), found = -1;
            for (var off = 0; off <= 3 && found < 0; off++) {
              if (st[lane][lc + off]) found = lc + off; else if (st[lane][lc - off]) found = lc - off;
            }
            if (found >= 0 && !blockedBetween(lane, sp.x, (found + 0.5) * CELL)) relax(lane * NC + found, 3.0, 'spring');
          }
        }
      }
      if (st[1 - lane][c]) relax((1 - lane) * NC + c, 5.0, 'flip');
    }
    return { dist: dist, prev: prev, kind: kind, st: st };
  }
  function nodeOf(p) {
    return laneOf(p.g) * NC + clamp(Math.floor(p.x / CELL), 0, NC - 1);
  }
  // goal: {x, tol, lane} -> best reachable goal node or -1
  function pickGoal(D, goal) {
    var bestN = -1, bestD = 1e9;
    for (var ln = 0; ln < 2; ln++) {
      if (goal.lane !== undefined && goal.lane !== null && goal.lane !== ln) continue;
      for (var ci = 0; ci < NC; ci++) {
        var x = (ci + 0.5) * CELL;
        if (Math.abs(x - goal.x) > goal.tol) continue;
        var n = ln * NC + ci;
        var cost = D.dist[n] + Math.abs(x - goal.x) * 0.3;
        if (cost < bestD) { bestD = cost; bestN = n; }
      }
    }
    return bestD < 1e8 ? bestN : -1;
  }
  function padGoal(pad) { return { x: pad.x, tol: 0.36, lane: pad.lane, pad: pad }; }

  // decide what the AI for player i wants right now
  function aiGoal(i) {
    var me = sim.pl[i], ot = sim.pl[1 - i], a = ai[i];
    for (var k = 0; k < sim.links.length; k++) {
      var L = sim.links[k];
      var pm = me.x > L.x1 + 0.05, po = ot.x > L.x1 + 0.05;
      if (pm && po) continue;
      var onA = me.pressing === L.a.idx, otherOnB = ot.pressing === L.b.idx;
      var inBand = me.x >= L.x0 && me.x <= L.x1 + 0.05;
      a.key = L.id;
      if (!pm && !po) {
        var shareA = onA && ot.pressing === L.a.idx && L.starter - 1 !== i;
        if (inBand || (L.open && (!onA || shareA))) { a.wait = 0; return { x: L.b.x, tol: 0.36, lane: L.b.lane, why: 'cross' }; }
        if (onA) return { x: L.a.x, tol: 0.36, lane: L.a.lane, why: 'hold_a', hold: true };
        if (L.starter - 1 === i || a.wait > 6.0) return Object.assign(padGoal(L.a), { why: 'to_a' });
        return { x: L.a.x - 1.8, tol: 0.4, lane: null, why: 'wait', waiting: true };
      }
      if (pm && !po) {
        return Object.assign(padGoal(L.b), { why: 'hold_b', hold: true });
      }
      // other is past, I am before
      if (onA) {
        if (otherOnB) return { x: L.x1 + 1.2, tol: 0.5, lane: null, why: 'release' };
        return { x: L.a.x, tol: 0.36, lane: L.a.lane, why: 'hold_a2', hold: true };
      }
      if (L.open || inBand) return { x: L.x1 + 1.2, tol: 0.5, lane: null, why: 'cross2' };
      return { x: L.a.x - 1.8, tol: 0.4, lane: null, why: 'wait2', waiting: true };
    }
    a.key = 'exit';
    return { x: sim.exitX + 0.9, tol: 0.8, lane: null, why: 'exit' };
  }

  function seek(dx, vx) {
    var ad = Math.abs(dx);
    if (ad < 0.04 && Math.abs(vx) < 0.6) return 0;
    var v = Math.min(P.speed, Math.sqrt(2 * 14 * Math.max(0, ad - 0.02)));
    var want = (dx > 0 ? 1 : -1) * v;
    return clamp((want - vx) / (P.accel * 0.06), -1, 1);
  }
  // returns {ax, flip}
  function aiStep(i, dt) {
    var me = sim.pl[i], a = ai[i];
    a.t -= dt;
    if (a.t > 0) return { ax: a.ax, flip: false };
    a.t = 0.04;
    if (me.dead || sim.phase !== 'play') { a.ax = 0; return { ax: 0, flip: false }; }
    if (!me.grounded) {
      a.ax = a.springDir !== 0 ? clamp((a.tx - me.x) * 1.5, -1, 1) : 0;
      return { ax: a.ax, flip: false };
    }
    a.springDir = 0;
    var goal = aiGoal(i);
    if (goal.waiting) a.wait += 0.04; else if (goal.why !== 'to_a') a.wait = Math.max(0, a.wait - 0.04);
    var lane = laneOf(me.g);
    var c0 = clamp(Math.floor(me.x / CELL), 0, NC - 1);
    // find nearest standable start cell on this lane
    var D0 = null, startN = -1;
    for (var off = 0; off <= 4 && startN < 0; off++) {
      var cands = off === 0 ? [c0] : [c0 + off, c0 - off];
      for (var q = 0; q < cands.length; q++) {
        var cc = cands[q];
        if (cc >= 0 && cc < NC && standable(lane, cc)) { startN = lane * NC + cc; break; }
      }
    }
    if (startN < 0) { a.ax = 0; return { ax: 0, flip: false }; }
    D0 = dijkstra(startN);
    var gn = pickGoal(D0, goal);
    if (gn < 0) { a.ax = 0; return { ax: 0, flip: false }; }
    var gx = ((gn % NC) + 0.5) * CELL;
    if (gn === startN) {
      // at goal cell: fine-tune on the exact target
      var fx = goal.hold ? goal.x : gx;
      var dx = fx - me.x;
      a.ax = seek(dx, me.vx);
      return { ax: a.ax, flip: false };
    }
    // walk the path back to first step
    var n = gn, nxt = gn;
    while (D0.prev[n] !== startN && D0.prev[n] >= 0) { n = D0.prev[n]; }
    nxt = n;
    var k = D0.kind[nxt];
    var nx = ((nxt % NC) + 0.5) * CELL, sxc = ((startN % NC) + 0.5) * CELL;
    if (k === 'walk') {
      a.ax = clamp((nx - me.x) * 8, -1, 1);
      if (Math.abs(nx - me.x) < 0.05) a.ax = nx > me.x ? 0.3 : -0.3;
    } else if (k === 'flip') {
      var ddx = sxc - me.x;
      if (Math.abs(ddx) < 0.12 && Math.abs(me.vx) < 0.9) { a.ax = 0; return { ax: 0, flip: true }; }
      a.ax = seek(ddx, me.vx);
    } else if (k === 'spring') {
      var dir = nx > sxc ? 1 : -1;
      a.springDir = dir; a.tx = nx; a.ax = dir;
    }
    return { ax: a.ax, flip: false };
  }
  sim.aiStep = aiStep;

  // ---------- status line for the HUD ----------
  function statusText() {
    if (sim.phase === 'clear') return sim.stageIdx >= P.stages.length - 1 ? 'BARN SAVED!' : 'STAGE CLEAR!';
    if (sim.phase === 'finale') return 'ALL STAGES CLEARED!';
    if (sim.phase === 'retry') return 'Lives out - retry stage';
    for (var k = 0; k < sim.links.length; k++) {
      var L = sim.links[k];
      var p0 = sim.pl[0].x > L.x1 + 0.05, p1 = sim.pl[1].x > L.x1 + 0.05;
      if (p0 && p1) continue;
      if (L.open && (!p0 || !p1)) return L.kind === 'gate' ? 'Gate open - cross now!' : 'Bridge out - cross now!';
      if (p0 || p1) return 'Hold the far pad for your partner';
      return 'Stand on a glowing pad';
    }
    return sim.st.tip || '';
  }
  sim.statusText = statusText;
  sim.reachable = function () { return true; };
  loadStage(0);
  return sim;
}
// ===== SIM_CORE_END =====
`;

const GAME_JS_SRC = String.raw`// MIT License - Wishsmith
// Upside-Down Barn Relay - generated web target (Three.js). Two players flip their OWN gravity.
import * as THREE from './toybox_juice/vendor/three.module.js';
import { GLTFLoader } from './toybox_juice/vendor/GLTFLoader.js';
import * as SkeletonUtils from './toybox_juice/vendor/SkeletonUtils.js';

const P = __PARAMS__;
const THEME = __THEME__;
const GAME_ID = __GAME_ID__;
const GENRE = __GENRE__;
const BOTH_BOTS = typeof location !== 'undefined' && location.search.indexOf('bots=1') >= 0;

// ---------- passport (set synchronously, before anything async) ----------
let sim = null;
let aiOn = true;
const keys = new Set();
const pending = [false, false];
function sendKey(code, holdMs) {
  try {
    window.dispatchEvent(new KeyboardEvent('keydown', { code: code, key: code, bubbles: true }));
    setTimeout(function () { window.dispatchEvent(new KeyboardEvent('keyup', { code: code, key: code, bubbles: true })); }, Math.max(0, holdMs || 80));
  } catch (e) { /* ignore */ }
}
function passportState() {
  const out = { score: 0, time: 0, ai_helper: aiOn, phase: 'boot', won: false, lost: false };
  if (!sim) return out;
  const pl = sim.pl;
  function pj(p) { return { x: +p.x.toFixed(3), y: +p.cy.toFixed(3), z: p.i === 0 ? 0.45 : -0.45, gravity: p.g, grounded: p.grounded, dead: p.dead, in_exit: p.inExit, on_pad: p.pressing >= 0 }; }
  out.score = sim.score; out.time = +sim.t.toFixed(2); out.phase = sim.phase;
  out.won = sim.phase === 'finale' || (sim.phase === 'clear' && sim.stageIdx >= P.stages.length - 1);
  out.lost = sim.phase === 'retry';
  out.stage = sim.stageIdx + 1; out.stage_count = P.stages.length; out.stage_name = sim.st.name;
  out.combo = sim.combo; out.lives = sim.lives; out.relays = sim.relays; out.deaths = sim.deaths;
  out.p1 = pj(pl[0]); out.p2 = pj(pl[1]);
  out.links_open = sim.links.map(function (l) { return l.open; });
  return out;
}
window.__WISHSMITH_PASSPORT__ = Object.assign(window.__WISHSMITH_PASSPORT__ || {}, {
  schema: 'wishsmith.passport_runtime/1', game_id: GAME_ID, genre: GENRE, getState: passportState, sendKey: sendKey,
});

//__SIM_CORE__

// ---------- DOM refs + throttled HUD ----------
const $ = function (id) { return document.getElementById(id); };
const hud = { tl: $('hud-tl'), score: $('score-box'), sub: $('sub-box'), hint: $('hint-box') };
const hudCache = { tl: '', score: '', sub: '', hint: '' };
function setHud(k, html) { if (hudCache[k] !== html && hud[k]) { hudCache[k] = html; hud[k].innerHTML = html; } }

// ---------- audio ----------
let actx = null, master = null;
function unlockAudio() {
  try {
    if (!actx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      actx = new AC(); master = actx.createGain(); master.gain.value = 0.32; master.connect(actx.destination);
    }
    if (actx.state === 'suspended') { const r = actx.resume(); if (r && r.catch) r.catch(function () {}); }
  } catch (e) { actx = null; }
}
function tone(f0, f1, dur, type, vol, delay) {
  if (!actx) return;
  try {
    const t0 = actx.currentTime + (delay || 0);
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t0);
    o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || 0.3, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.03);
  } catch (e) { /* ignore */ }
}
function noise(dur, vol, hp, delay) {
  if (!actx) return;
  try {
    const t0 = actx.currentTime + (delay || 0);
    const n = Math.floor(actx.sampleRate * dur), buf = actx.createBuffer(1, n, actx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = actx.createBufferSource(); s.buffer = buf;
    const f = actx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp || 500;
    const g = actx.createGain(); g.gain.value = vol || 0.2;
    s.connect(f); f.connect(g); g.connect(master); s.start(t0);
  } catch (e) { /* ignore */ }
}
const SFX = {
  flip: function (pi) { const b = pi === 0 ? 1 : 1.18; tone(260 * b, 980 * b, 0.22, 'triangle', 0.26); noise(0.12, 0.08, 2500); },
  land: function () { tone(130, 60, 0.12, 'sine', 0.3); },
  coin: function (c) { const b = 700 * Math.pow(1.0595, Math.min(12, c * 1.5)); tone(b, b * 1.5, 0.09, 'square', 0.14); tone(b * 1.5, b * 2, 0.12, 'square', 0.12, 0.07); },
  chest: function () { [523, 659, 784, 1046, 1318].forEach(function (f, i) { tone(f, f * 1.01, 0.16, 'triangle', 0.22, i * 0.07); }); },
  spring: function () { tone(180, 760, 0.28, 'square', 0.2); tone(760, 300, 0.2, 'sine', 0.16, 0.12); },
  pad_on: function () { tone(420, 640, 0.07, 'square', 0.14); },
  pad_off: function () { tone(520, 300, 0.07, 'square', 0.1); },
  open: function () { tone(220, 880, 0.35, 'sawtooth', 0.1); tone(440, 1320, 0.3, 'sine', 0.14, 0.05); },
  close: function () { tone(500, 90, 0.25, 'sawtooth', 0.14); },
  zap: function () { noise(0.28, 0.3, 300); tone(900, 80, 0.3, 'sawtooth', 0.2); },
  fall: function () { tone(700, 90, 0.5, 'sine', 0.2); },
  bump: function () { tone(150, 80, 0.1, 'square', 0.18); },
  respawn: function () { tone(300, 900, 0.2, 'sine', 0.18); tone(600, 1500, 0.15, 'triangle', 0.1, 0.1); },
  relay: function () { [659, 784, 988, 1318].forEach(function (f, i) { tone(f, f, 0.18, 'triangle', 0.22, i * 0.08); }); },
  clear: function () { [523, 659, 784, 1046, 784, 1046, 1318].forEach(function (f, i) { tone(f, f * 1.005, 0.2, 'square', 0.16, i * 0.09); }); },
  finale: function () { for (let i = 0; i < 10; i++) tone(392 * Math.pow(1.122, i), 392 * Math.pow(1.122, i + 1), 0.16, 'triangle', 0.2, i * 0.08); },
};
function sfx(name, a) { try { if (SFX[name]) SFX[name](a); } catch (e) { /* ignore */ } }
const barkLast = {}; let barkAny = -9;
function bark(clip) {
  try {
    const now = performance.now() / 1000;
    if (now - (barkLast[clip] || -99) < 3.0 || now - barkAny < 1.4) return;
    barkLast[clip] = now; barkAny = now;
    const a = new Audio('./voices/opus/' + clip + '.ogg');
    a.volume = 0.9; a.onerror = function () {};
    const p = a.play(); if (p && p.catch) p.catch(function () {});
  } catch (e) { /* ignore */ }
}

// ---------- renderer / scene ----------
const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.setSize(1280, 720, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(new THREE.Color(THEME.sky).multiplyScalar(0.55).getHex(), 38, 90);
const camera = new THREE.PerspectiveCamera(36, 1280 / 720, 0.1, 200);
const CAM_BASE = new THREE.Vector3(P.corridor_w * 0.5, 4.5, 27.5), CAM_LOOK = new THREE.Vector3(P.corridor_w * 0.5, 3.9, 0);
camera.position.copy(CAM_BASE); camera.lookAt(CAM_LOOK);

function rng(seed) { let s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function canvasTex(w, h, draw, rx, ry) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (rx) t.repeat.set(rx, ry || 1);
  t.anisotropy = 4; return t;
}
function woodTex(base, shade, boards, seed, rx, ry) {
  return canvasTex(256, 256, function (g, w, h) {
    const r = rng(seed); g.fillStyle = base; g.fillRect(0, 0, w, h);
    const bw = w / boards;
    for (let i = 0; i < boards; i++) {
      const v = (r() - 0.5) * 36;
      g.fillStyle = 'rgba(' + (v > 0 ? '255,230,190,' : '20,8,0,') + Math.abs(v) / 120 + ')'; g.fillRect(i * bw, 0, bw, h);
      g.fillStyle = shade; g.fillRect(i * bw, 0, 3, h);
      for (let k = 0; k < 9; k++) { g.strokeStyle = 'rgba(40,18,6,' + (0.1 + r() * 0.16) + ')'; g.lineWidth = 1 + r() * 1.4; g.beginPath(); const x = i * bw + 6 + r() * (bw - 12); g.moveTo(x, 0); g.bezierCurveTo(x + 5, h * 0.3, x - 5, h * 0.6, x + 2, h); g.stroke(); }
      g.fillStyle = 'rgba(30,14,4,0.55)'; g.beginPath(); g.arc(i * bw + bw * 0.5, 14, 2.2, 0, 6.3); g.arc(i * bw + bw * 0.5, h - 14, 2.2, 0, 6.3); g.fill();
    }
  }, rx, ry);
}
function gradTex(stops, w, h, vertical) {
  return canvasTex(w, h, function (g, ww, hh) { const gr = vertical ? g.createLinearGradient(0, 0, 0, hh) : g.createLinearGradient(0, 0, ww, 0); stops.forEach(function (s) { gr.addColorStop(s[0], s[1]); }); g.fillStyle = gr; g.fillRect(0, 0, ww, hh); });
}
scene.background = gradTex([[0, '#2a1608'], [0.5, '#4a2a12'], [1, '#1a0d05']], 8, 256, true);

// lights
const hemi = new THREE.HemisphereLight(0xfff0cf, 0x4a2b18, 1.15); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffd9a0, 2.4);
sun.position.set(6, 22, 15); sun.target.position.set(P.corridor_w * 0.5, 3, 0);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
const sc = sun.shadow.camera; sc.left = -20; sc.right = 20; sc.top = 14; sc.bottom = -14; sc.near = 1; sc.far = 70; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
scene.add(sun); scene.add(sun.target);
const fill = new THREE.PointLight(0xffb060, 36, 40, 1.6); fill.position.set(P.corridor_w * 0.5, 4, 9); scene.add(fill);

// ---------- static barn backdrop ----------
const W = P.corridor_w, H = P.corridor_h, CX = W * 0.5;
const backTex = woodTex('#7b3b1c', 'rgba(25,10,2,0.6)', 8, 11, 22, 7);
const back = new THREE.Mesh(new THREE.PlaneGeometry(70, 30), new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.95, color: 0xb0a090 }));
back.position.set(CX, 4, -4); back.receiveShadow = true; scene.add(back);
const sideMat = new THREE.MeshStandardMaterial({ color: 0x3b1f0e, roughness: 0.9 });
const beamMat = new THREE.MeshStandardMaterial({ color: 0x5a3216, roughness: 0.85, map: woodTex('#6b3a1a', 'rgba(20,8,0,0.6)', 3, 5, 6, 1) });
const decor = new THREE.Group(); scene.add(decor);
(function buildDecor() {
  for (let i = 0; i < 6; i++) { // vertical posts behind corridor
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.7, 22, 0.7), beamMat); post.position.set(-2 + i * 6.2, 4, -3.4); post.castShadow = true; post.receiveShadow = true; decor.add(post);
  }
  for (let j = 0; j < 2; j++) { const b = new THREE.Mesh(new THREE.BoxGeometry(44, 0.7, 0.8), beamMat); b.position.set(CX, 10.7 + j * 1.8, -3.2); b.castShadow = true; decor.add(b); }
  for (let i = 0; i < 5; i++) { // rafters (diagonals)
    const d = new THREE.Mesh(new THREE.BoxGeometry(0.4, 6.4, 0.5), beamMat); d.position.set(1 + i * 6.2, 12.2, -3.0); d.rotation.z = (i % 2 ? 1 : -1) * 0.7; decor.add(d);
  }
  // windows with bright warm light
  const winMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(THEME.sky).multiplyScalar(1.5) });
  for (let i = 0; i < 3; i++) {
    const wf = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.6, 0.3), beamMat); wf.position.set(4 + i * 9, 12.4, -3.8); decor.add(wf);
    const wl = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 3.0), winMat); wl.position.set(4 + i * 9, 12.4, -3.6); decor.add(wl);
  }
  // hay bales below the floor slab
  const hay = new THREE.MeshStandardMaterial({ map: canvasTex(64, 64, function (g, w, h) { g.fillStyle = '#d9a73a'; g.fillRect(0, 0, w, h); const r = rng(5); for (let i = 0; i < 60; i++) { g.strokeStyle = r() > 0.5 ? '#f3cf6a' : '#a97a1f'; g.beginPath(); g.moveTo(r() * w, r() * h); g.lineTo(r() * w, r() * h); g.stroke(); } g.fillStyle = '#6b4a14'; g.fillRect(0, h * 0.3, w, 3); g.fillRect(0, h * 0.7, w, 3); }), roughness: 1 });
  const r2 = rng(77);
  for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(2.2 + r2() * 0.8, 1.4, 1.6), hay); b.position.set(1.5 + i * 3.1 + r2(), -2.6 - (i % 2) * 0.1, -1.2 - r2() * 1.2); b.rotation.y = (r2() - 0.5) * 0.3; b.castShadow = true; b.receiveShadow = true; decor.add(b); }
})();
// hanging lanterns (swaying)
const lanterns = [];
(function () {
  const lm = new THREE.MeshStandardMaterial({ color: 0xffc766, emissive: 0xffa030, emissiveIntensity: 1.6 });
  for (let i = 0; i < 4; i++) {
    const gp = new THREE.Group(); gp.position.set(3 + i * 7.2, 10.3, -2.2);
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.6, 6), new THREE.MeshBasicMaterial({ color: 0x2a1a0c })); rope.position.y = -0.8; gp.add(rope);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), lm); lamp.position.y = -1.8; lamp.scale.y = 1.25; gp.add(lamp);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.26, 10), new THREE.MeshStandardMaterial({ color: 0x2b2b2b })); cap.position.y = -1.42; gp.add(cap);
    scene.add(gp); lanterns.push(gp);
  }
})();
// light shafts + dust motes
const shafts = [];
(function () {
  const st = gradTex([[0, 'rgba(255,230,160,0.55)'], [1, 'rgba(255,230,160,0)']], 4, 128, true);
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 15), new THREE.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.35 }));
    m.position.set(5 + i * 8.5, 5.4, -2.5); m.rotation.z = -0.32; scene.add(m); shafts.push(m);
  }
})();
const MOTES = 140, moteGeo = new THREE.BufferGeometry(), motePos = new Float32Array(MOTES * 3), moteVel = [];
{ const r = rng(9); for (let i = 0; i < MOTES; i++) { motePos[i * 3] = r() * W; motePos[i * 3 + 1] = -1 + r() * 11; motePos[i * 3 + 2] = -1.5 + r() * 4; moteVel.push([(r() - 0.5) * 0.25, 0.05 + r() * 0.2, r()]); } }
moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
const motes = new THREE.Points(moteGeo, new THREE.PointsMaterial({ color: 0xffeab0, size: 0.09, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(motes);

// ---------- GLB asset slots ----------
const ASSET_IDS = __ASSETS__;
const assets = {}; const slots = [];
const loader = new GLTFLoader();
function pickClip(clips, names) {
  for (let n = 0; n < names.length; n++) for (let i = 0; i < clips.length; i++) if (clips[i].name.toLowerCase().indexOf(names[n]) >= 0) return clips[i];
  return null;
}
function makeSlot(id, targetH, fallback, opt) {
  const root = new THREE.Group(); root.add(fallback);
  const s = { id: id, root: root, fallback: fallback, targetH: targetH, opt: opt || {}, model: null, mixer: null, act: {}, cur: '', filled: false };
  slots.push(s); if (assets[id]) fillSlot(s); return s;
}
function fillSlot(s) {
  const a = assets[s.id]; if (!a || s.filled) return; s.filled = true;
  try {
    const model = SkeletonUtils.clone(a.scene);
    if (s.opt.rotZ) { model.rotation.z = s.opt.rotZ; }
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model), size = new THREE.Vector3(), ctr = new THREE.Vector3();
    box.getSize(size); box.getCenter(ctr);
    const ref = s.opt.byWidth ? Math.max(size.x, 0.01) : Math.max(size.y, 0.01);
    const sc2 = s.targetH / ref;
    model.scale.setScalar(sc2);
    model.position.set(-ctr.x * sc2, -box.min.y * sc2, -ctr.z * sc2);
    model.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const holder = new THREE.Group(); holder.add(model);
    if (s.opt.yaw) holder.rotation.y = s.opt.yaw;
    s.root.remove(s.fallback); s.root.add(holder); s.model = holder;
    const clips = a.animations || [];
    if (clips.length) {
      s.mixer = new THREE.AnimationMixer(model);
      const defs = { idle: ['idle'], walk: ['walk'], run: ['run', 'walk'], jump: ['jump'], activate: ['activate', 'wave'] };
      Object.keys(defs).forEach(function (k) { const c = pickClip(clips, defs[k]); if (c) { const ac = s.mixer.clipAction(c); if (k === 'activate') { ac.setLoop(THREE.LoopOnce, 1); ac.clampWhenFinished = true; } s.act[k] = ac; } });
      play(s, 'idle', 0);
    }
  } catch (e) { s.filled = false; }
}
function play(s, name, fade) {
  if (!s.mixer || !s.act[name] || s.cur === name) return;
  const n = s.act[name], o = s.act[s.cur];
  n.reset().play(); if (o) { n.crossFadeFrom(o, fade === undefined ? 0.18 : fade, false); }
  s.cur = name;
}
function playOnce(s, name) {
  if (!s.mixer || !s.act[name]) return;
  const a = s.act[name]; a.reset().play();
}
ASSET_IDS.forEach(function (id) {
  loader.loadAsync('./assets/' + id + '.glb').then(function (g) {
    assets[id] = g;
    for (let i = 0; i < slots.length; i++) if (slots[i].id === id) fillSlot(slots[i]);
  }).catch(function () { /* missing asset: procedural fallback stays */ });
});

// ---------- characters ----------
const PCOL = [0x38bdf8, 0xfb923c];
function critter(col) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: col, roughness: 0.55 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.55, 6, 12), m); body.position.y = 0.62; body.castShadow = true; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), m); head.position.y = 1.2; head.castShadow = true; g.add(head);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.3, 10), new THREE.MeshStandardMaterial({ color: 0xfacc15 })); cap.position.y = 1.58; g.add(cap);
  const wm = new THREE.MeshBasicMaterial({ color: 0xffffff }), bm = new THREE.MeshBasicMaterial({ color: 0x111111 });
  for (let s = -1; s <= 1; s += 2) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), wm); e.position.set(s * 0.13, 1.24, 0.28); g.add(e); const pp = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), bm); pp.position.set(s * 0.13, 1.24, 0.35); g.add(pp); }
  return g;
}
function tagSprite(text, color) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 48;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false }));
  sp.scale.set(1.5, 0.56, 1); sp.renderOrder = 20;
  sp.userData = { c: c, t: t, text: '', color: color };
  setTag(sp, text); return sp;
}
function setTag(sp, text) {
  if (sp.userData.text === text) return; sp.userData.text = text;
  const c = sp.userData.c, g = c.getContext('2d'); g.clearRect(0, 0, 128, 48);
  g.fillStyle = 'rgba(15,23,42,0.82)'; g.beginPath(); g.roundRect(4, 6, 120, 36, 14); g.fill();
  g.lineWidth = 3; g.strokeStyle = sp.userData.color; g.stroke();
  g.fillStyle = '#ffffff'; g.font = 'bold 22px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 64, 25);
  sp.userData.t.needsUpdate = true;
}
const heroes = [];
['anim_hero_adventurer', 'anim_hero_racer'].forEach(function (id, i) {
  const outer = new THREE.Group(), inner = new THREE.Group();
  outer.add(inner);
  const slot = makeSlot(id, 1.9, critter(PCOL[i]), {});
  inner.add(slot.root);
  scene.add(outer);
  const tag = tagSprite(i === 0 ? 'P1' : 'P2', i === 0 ? '#38bdf8' : '#fb923c'); scene.add(tag);
  heroes.push({ outer: outer, inner: inner, slot: slot, tag: tag, rotX: i === 1 ? Math.PI : 0, yaw: Math.PI / 2, sx: 1, sy: 1, dustT: 0, vis: 1, lastG: i === 1 ? -1 : 1 });
});

// ---------- level (rebuilt per stage) ----------
let lvl = null;
const LINK_COL = [0x22d3ee, 0xf472b6, 0xa3e635];
const floorTex = woodTex('#a56a34', 'rgba(25,10,2,0.65)', 5, 21, 1, 1);
const addMat = function (c, o) { return new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending }); };
function disposeGroup(g) { g.traverse(function (o) { if (o.geometry) o.geometry.dispose(); }); }
function surf(lane, g) { g.position.y = lane === 1 ? H : 0; if (lane === 1) g.rotation.x = Math.PI; return g; }
function gaps(segs) {
  const out = []; let cur = 0;
  segs.slice().sort(function (a, b) { return a[0] - b[0]; }).forEach(function (s) { if (s[0] > cur + 0.01) out.push([cur, s[0]]); cur = Math.max(cur, s[1]); });
  if (cur < W - 0.01) out.push([cur, W]);
  return out;
}
function buildLevel() {
  if (lvl) { scene.remove(lvl.group); disposeGroup(lvl.group); for (let i = slots.length - 1; i >= 0; i--) if (slots[i].level) slots.splice(i, 1); }
  const group = new THREE.Group(); scene.add(group);
  lvl = { group: group, gates: [], bridges: [], lasers: [], pads: [], springs: [], coins: [], chest: null, exits: [], lines: [], voidFx: [] };
  const mk = function (geo, mat, x, y, z) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; group.add(m); return m; };
  // slabs
  for (let lane = 0; lane < 2; lane++) {
    sim.segs[lane].forEach(function (s, idx) {
      const w = s[1] - s[0], tex = floorTex.clone(); tex.needsUpdate = true; tex.repeat.set(Math.max(1, w / 3), 1);
      const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, color: lane === 0 ? 0xffffff : 0xd8c0a8 });
      const y = lane === 0 ? -0.6 : H + 0.6;
      mk(new THREE.BoxGeometry(w, 1.2, 3.2), mat, (s[0] + s[1]) * 0.5, y, 0);
      mk(new THREE.BoxGeometry(w, 0.14, 0.5), new THREE.MeshStandardMaterial({ color: new THREE.Color(THEME.accent).multiplyScalar(0.8), roughness: 0.6 }), (s[0] + s[1]) * 0.5, lane === 0 ? 0.0 : H, 1.45);
    });
    gaps(sim.segs[lane]).forEach(function (gp) {
      const w = gp[1] - gp[0], y = lane === 0 ? -0.6 : H + 0.6;
      mk(new THREE.BoxGeometry(w, 1.2, 0.3), new THREE.MeshBasicMaterial({ color: 0x0a0503 }), (gp[0] + gp[1]) * 0.5, y, -1.5);
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.9), new THREE.MeshBasicMaterial({ map: gradTex([[0, 'rgba(255,90,40,0.0)'], [1, 'rgba(255,90,40,0.7)']], 4, 64, true), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      glow.position.set((gp[0] + gp[1]) * 0.5, lane === 0 ? -0.55 : H + 0.55, -1.3); if (lane === 1) glow.rotation.z = Math.PI; group.add(glow);
      [gp[0], gp[1]].forEach(function (ex) { mk(new THREE.BoxGeometry(0.1, 1.2, 3.22), new THREE.MeshStandardMaterial({ color: 0xfacc15 }), ex + (ex === gp[0] ? 0.05 : -0.05), y, 0); });
    });
  }
  // exit
  const ex0 = sim.exitX;
  for (let lane = 0; lane < 2; lane++) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(W - ex0, 0.3), new THREE.MeshBasicMaterial({ map: canvasTex(128, 16, function (g, w, h) { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#111111'; g.fillRect(i * 8, 0, 8, h); } }, (W - ex0) * 1.2, 1), transparent: true, opacity: 0.95 }));
    strip.position.set((ex0 + W) * 0.5, lane === 0 ? 0.02 : H - 0.02, 1.2); strip.rotation.x = lane === 0 ? -Math.PI / 2 : Math.PI / 2; group.add(strip);
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(W - ex0, 5), new THREE.MeshBasicMaterial({ map: gradTex([[0, 'rgba(120,255,160,0.0)'], [1, 'rgba(120,255,160,0.5)']], 4, 64, true), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    beam.position.set((ex0 + W) * 0.5, lane === 0 ? 2.5 : H - 2.5, -0.2); if (lane === 0) beam.rotation.z = Math.PI; group.add(beam);
    const fp = new THREE.Group(); fp.position.set(W - 1.7, 0, lane === 0 ? -0.4 : 0.4);
    const pole = new THREE.Group();
    const fb = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.0, 8), new THREE.MeshStandardMaterial({ color: 0xf1f5f9 })); fb.position.y = 1.5; pole.add(fb);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.7), new THREE.MeshStandardMaterial({ color: 0xfacc15, side: THREE.DoubleSide })); flag.position.set(0.55, 2.6, 0); pole.add(flag);
    fp.add(pole); lvl.exits.push({ flag: flag });
    const fs = makeSlot('plat_goal_flagpole', 3.4, fp, { rotZ: Math.PI / 2 }); fs.level = true;
    surf(lane, fs.root); fs.root.position.x = W - 1.7; fs.root.position.z = lane === 0 ? -0.4 : 0.4; group.add(fs.root);
  }
  const arch = makeSlot('party_balloon_arch', 4.8, new THREE.Group(), { rotZ: -Math.PI / 2 }); arch.level = true; arch.root.position.set(W - 2.3, 0, -2.3); group.add(arch.root);
  // lasers
  sim.lasers.forEach(function (l) {
    const g = new THREE.Group(); g.position.x = l.x;
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.7), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5, roughness: 0.4 })); base.position.y = 0.21; base.castShadow = true; g.add(base);
    const col = l.low ? 0xfbbf24 : 0xff3b5c;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, l.h, 8), new THREE.MeshBasicMaterial({ color: col })); beam.position.y = l.h * 0.5; g.add(beam);
    const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, l.h, 10, 1, true), addMat(col, 0.28)); glow.position.y = l.h * 0.5; g.add(glow);
    const node = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.6 })); node.position.y = l.h; g.add(node);
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, l.h, 6), new THREE.MeshStandardMaterial({ color: 0x1e293b })); stand.position.set(0, l.h * 0.5, -0.25); g.add(stand);
    surf(l.lane, g); group.add(g); lvl.lasers.push({ g: g, beam: beam, glow: glow, node: node, l: l });
  });
  // gates + bridges + pads
  sim.links.forEach(function (L, k) {
    const col = LINK_COL[k % LINK_COL.length];
    if (L.kind === 'gate') {
      const g = new THREE.Group(); g.position.x = L.gx;
      [0, 1].forEach(function (lane) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.55, 0.9), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.5, roughness: 0.4 })); post.position.y = lane === 0 ? 0.28 : H - 0.28; post.castShadow = true; g.add(post);
      });
      const fieldH = H - 1.1;
      const field = new THREE.Mesh(new THREE.BoxGeometry(0.16, fieldH, 1.1), addMat(0xff3355, 0.55)); field.position.y = H * 0.5; g.add(field);
      const core = new THREE.Mesh(new THREE.BoxGeometry(0.05, fieldH, 0.9), new THREE.MeshBasicMaterial({ color: 0xffffff })); core.position.y = H * 0.5; g.add(core);
      group.add(g); lvl.gates.push({ g: g, field: field, core: core, L: L, col: col, fieldH: fieldH });
    } else {
      const w = L.x1 - L.x0;
      const m = new THREE.Mesh(new THREE.BoxGeometry(1, 0.22, 2.0), new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: col, emissiveIntensity: 0.9, roughness: 0.4, map: woodTex('#e9b84a', 'rgba(60,30,0,0.6)', 6, 3, Math.max(1, w), 1) }));
      m.position.set(L.x0, L.lane === 0 ? -0.11 : H + 0.11, 0); m.castShadow = true; m.receiveShadow = true; group.add(m);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(1, 0.06, 0.06), addMat(col, 0.9)); rail.position.set(L.x0, L.lane === 0 ? 0.06 : H - 0.06, 1.0); group.add(rail);
      lvl.bridges.push({ m: m, rail: rail, L: L, w: w });
    }
    [L.a, L.b].forEach(function (pd) {
      const g = new THREE.Group(); g.position.x = pd.x;
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.16, 1.7), new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.5 })); base.position.y = 0.08; base.receiveShadow = true; g.add(base);
      const plate = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.16, 1.4), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.4, roughness: 0.3 })); plate.position.y = 0.2; plate.castShadow = true; g.add(plate);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 6, 24), addMat(col, 0.8)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.32; g.add(ring);
      const col2 = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 3.2, 20, 1, true), new THREE.MeshBasicMaterial({ map: gradTex([[0, 'rgba(255,255,255,0.0)'], [1, 'rgba(255,255,255,0.9)']], 4, 64, true), color: col, transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); col2.position.y = 1.7; col2.rotation.y = 0; g.add(col2);
      surf(pd.lane, g); group.add(g); lvl.pads.push({ g: g, plate: plate, ring: ring, beam: col2, pd: pd, col: col });
    });
    // dashed link line A -> gate -> B
    const ptA = new THREE.Vector3(L.a.x, L.a.lane === 0 ? 0.9 : H - 0.9, -0.9), ptB = new THREE.Vector3(L.b.x, L.b.lane === 0 ? 0.9 : H - 0.9, -0.9), ptM = new THREE.Vector3(L.gx, H * 0.5 + (k % 2 ? 1.2 : -1.2), -0.9);
    const curve = new THREE.QuadraticBezierCurve3(ptA, ptM.clone().multiplyScalar(2).sub(ptA.clone().add(ptB).multiplyScalar(0.5)), ptB);
    const lg = new THREE.BufferGeometry().setFromPoints(curve.getPoints(40));
    const line = new THREE.Line(lg, new THREE.LineDashedMaterial({ color: col, dashSize: 0.28, gapSize: 0.22, transparent: true, opacity: 0.6 }));
    line.computeLineDistances(); group.add(line); lvl.lines.push(line);
  });
  // springs
  sim.springs.forEach(function (s) {
    const g = new THREE.Group();
    const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 0.45, 12), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 })); coil.position.y = 0.3; coil.castShadow = true; g.add(coil);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.12, 16), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 })); disc.position.y = 0.6; g.add(disc);
    const sl = makeSlot('anim_plat_spring_bounce', 1.25, g, { byWidth: true }); sl.level = true;
    surf(s.lane, sl.root); sl.root.position.x = s.x; group.add(sl.root); lvl.springs.push({ slot: sl, s: s });
  });
  // coins + chest
  const addPick = function (c, isChest) {
    const g = new THREE.Group();
    if (isChest) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.7, 0.7), new THREE.MeshStandardMaterial({ color: 0x92400e })); b.position.y = 0.35; g.add(b);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.3, 0.76), new THREE.MeshStandardMaterial({ color: 0xfacc15 })); lid.position.y = 0.8; g.add(lid);
    } else {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.09, 18), new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 0.7, metalness: 0.6, roughness: 0.3 })); m.rotation.x = Math.PI / 2; m.castShadow = true; g.add(m);
    }
    const sl = makeSlot(isChest ? 'anim_party_treasure_chest' : 'plat_star_coin', isChest ? 1.0 : 0.8, g, {}); sl.level = true;
    const yy = isChest && c.lane >= 0 ? (c.lane === 0 ? 0.0 : H) : c.y;
    sl.root.position.set(c.x, isChest && c.lane >= 0 ? yy : c.y, 0);
    if (isChest && c.lane === 1) { sl.root.rotation.x = Math.PI; }
    group.add(sl.root);
    return { slot: sl, c: c, base: sl.root.position.y, chest: isChest };
  };
  sim.coins.forEach(function (c) { lvl.coins.push(addPick(c, false)); });
  if (sim.chest) lvl.chest = addPick(sim.chest, true);
  // spawn markers
  for (let i = 0; i < 2; i++) {
    const sp = sim.st.spawn[i], ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.7, 24), new THREE.MeshBasicMaterial({ color: PCOL[i], transparent: true, opacity: 0.6, side: THREE.DoubleSide }));
    ring.position.set(sp[0], sp[1] === 1 ? 0.03 : H - 0.03, 0); ring.rotation.x = Math.PI / 2; group.add(ring);
  }
}

// ---------- particles + confetti + popups ----------
const NP = 700, pPos = new Float32Array(NP * 3), pCol = new Float32Array(NP * 3);
const pool = []; for (let i = 0; i < NP; i++) pool.push({ x: 0, y: -50, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 1, r: 1, g: 1, b: 1, grav: 0 });
const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
const pPoints = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 0.22, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
pPoints.frustumCulled = false; scene.add(pPoints);
let pHead = 0;
const tmpC = new THREE.Color();
function burst(x, y, z, n, color, speed, grav, life) {
  tmpC.set(color);
  for (let i = 0; i < n; i++) {
    const p = pool[pHead]; pHead = (pHead + 1) % NP;
    const a = Math.random() * 6.283, e = (Math.random() - 0.3) * 2, s = speed * (0.35 + Math.random() * 0.8);
    p.x = x; p.y = y; p.z = z; p.vx = Math.cos(a) * s; p.vy = Math.sin(e) * s * 0.9 + speed * 0.15; p.vz = Math.sin(a) * s * 0.4;
    p.max = p.life = (life || 0.6) * (0.6 + Math.random() * 0.6); p.grav = grav === undefined ? 6 : grav; p.r = tmpC.r; p.g = tmpC.g; p.b = tmpC.b;
  }
}
function updateParticles(dt) {
  for (let i = 0; i < NP; i++) {
    const p = pool[i];
    if (p.life > 0) {
      p.life -= dt; p.vy -= p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      const f = Math.max(0, p.life / p.max);
      pPos[i * 3] = p.x; pPos[i * 3 + 1] = p.y; pPos[i * 3 + 2] = p.z; pCol[i * 3] = p.r * f; pCol[i * 3 + 1] = p.g * f; pCol[i * 3 + 2] = p.b * f;
    } else { pPos[i * 3 + 1] = -60; }
  }
  pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true;
}
const NCF = 220, conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.22, 0.34), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), NCF);
conf.frustumCulled = false; conf.count = 0; scene.add(conf);
const cfd = []; for (let i = 0; i < NCF; i++) cfd.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vr: 0, rx: 0, rz: 0, life: 0 });
const cfM = new THREE.Matrix4(), cfE = new THREE.Euler(), cfQ = new THREE.Quaternion(), cfS = new THREE.Vector3(1, 1, 1), cfP = new THREE.Vector3(), cfCol = new THREE.Color();
const CF_COLS = [0xfacc15, 0xf472b6, 0x22d3ee, 0xa3e635, 0xfb923c, 0xffffff, 0xa78bfa];
let cfActive = 0;
function confetti(n, x, y) {
  conf.count = NCF;
  for (let k = 0; k < n; k++) {
    const i = cfActive % NCF; cfActive++;
    const c = cfd[i]; c.x = x + (Math.random() - 0.5) * 3; c.y = y + Math.random() * 1.5; c.z = (Math.random() - 0.5) * 2;
    c.vx = (Math.random() - 0.5) * 9; c.vy = 5 + Math.random() * 9; c.vr = (Math.random() - 0.5) * 12; c.rx = Math.random() * 6; c.rz = Math.random() * 6; c.life = 2.6 + Math.random() * 1.6;
    cfCol.set(CF_COLS[(Math.random() * CF_COLS.length) | 0]); conf.setColorAt(i, cfCol);
  }
  if (conf.instanceColor) conf.instanceColor.needsUpdate = true;
}
function updateConfetti(dt) {
  if (conf.count === 0) return;
  let alive = 0;
  for (let i = 0; i < NCF; i++) {
    const c = cfd[i];
    if (c.life > 0) { alive++; c.life -= dt; c.vy -= 9 * dt; c.vx *= 0.995; c.x += c.vx * dt; c.y += c.vy * dt; c.rx += c.vr * dt; c.rz += c.vr * 0.6 * dt; }
    if (c.life > 0) { cfE.set(c.rx, 0, c.rz); cfQ.setFromEuler(cfE); cfP.set(c.x, c.y, c.z); cfM.compose(cfP, cfQ, cfS); } else { cfM.makeScale(0, 0, 0); }
    conf.setMatrixAt(i, cfM);
  }
  conf.instanceMatrix.needsUpdate = true;
  if (alive === 0) conf.count = 0;
}
const popups = [];
for (let i = 0; i < 8; i++) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false })); s.scale.set(3.4, 0.85, 1); s.visible = false; s.renderOrder = 30; scene.add(s);
  popups.push({ s: s, c: c, t: t, life: 0, vy: 0 });
}
let popHead = 0;
function popup(x, y, text, color) {
  const p = popups[popHead]; popHead = (popHead + 1) % popups.length;
  const g = p.c.getContext('2d'); g.clearRect(0, 0, 256, 64);
  g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 7; g.strokeStyle = 'rgba(20,10,0,0.85)'; g.strokeText(text, 128, 34); g.fillStyle = color || '#fde047'; g.fillText(text, 128, 34);
  p.t.needsUpdate = true; p.s.position.set(x, y, 1.2); p.s.visible = true; p.life = 1.1; p.vy = 2.2;
}
function updatePopups(dt) {
  for (let i = 0; i < popups.length; i++) {
    const p = popups[i]; if (p.life <= 0) continue;
    p.life -= dt; p.s.position.y += p.vy * dt; p.vy *= 0.96; p.s.material.opacity = Math.min(1, p.life * 2.2);
    const sc3 = 1 + Math.max(0, p.life - 0.9) * 3; p.s.scale.set(3.4 * sc3, 0.85 * sc3, 1);
    if (p.life <= 0) p.s.visible = false;
  }
}
// big banner
const banner = (function () {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false })); s.scale.set(15, 3.75, 1); s.position.set(CX, 5.6, 3); s.visible = false; s.renderOrder = 40; scene.add(s);
  return { s: s, c: c, t: t, life: 0, max: 1, text: '', sub: '' };
})();
function showBanner(text, sub, secs, color) {
  const g = banner.c.getContext('2d'); g.clearRect(0, 0, 1024, 256);
  g.font = 'bold 92px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 16; g.strokeStyle = 'rgba(40,15,0,0.9)'; g.strokeText(text, 512, 100); g.fillStyle = color || '#fde047'; g.fillText(text, 512, 100);
  g.font = 'bold 44px sans-serif'; g.lineWidth = 9; g.strokeText(sub || '', 512, 192); g.fillStyle = '#ffffff'; g.fillText(sub || '', 512, 192);
  banner.t.needsUpdate = true; banner.life = secs; banner.max = secs; banner.s.visible = true;
}
function updateBanner(dt) {
  if (banner.life <= 0) return; banner.life -= dt;
  const k = banner.life / banner.max, pop = Math.min(1, (1 - k) * 8);
  banner.s.material.opacity = Math.min(1, banner.life * 2.5);
  const sc4 = 0.7 + 0.3 * pop + Math.sin((1 - k) * 12) * 0.01; banner.s.scale.set(15 * sc4, 3.75 * sc4, 1);
  if (banner.life <= 0) banner.s.visible = false;
}

// ---------- sim + events ----------
const evq = [];
sim = createSim(P, function (n, d) { evq.push([n, d]); });
buildLevel(); evq.length = 0;
let shake = 0, zoomPunch = 0, firstSpring = true, relayBarkToggle = false, started = false;
function shakeIt(v) { shake = Math.max(shake, v); }
function handleEvents() {
  for (let q = 0; q < evq.length; q++) {
    const n = evq[q][0], d = evq[q][1];
    if (n === 'stage_start') {
      buildLevel();
      showBanner('STAGE ' + (sim.stageIdx + 1), sim.st.name, 2.3, '#fde047');
      if (sim.stageIdx === 0) bark('guide_coop_join');
    } else if (n === 'flip') {
      sfx('flip', d.i); shakeIt(0.05); const h = heroes[d.i]; h.sy = 1.35; h.sx = 0.8;
      burst(d.x, d.y, 0.4, 14, PCOL[d.i], 4, 0, 0.45);
    } else if (n === 'land') {
      const h = heroes[d.i]; const imp = Math.min(1, d.impact / 20);
      h.sy = 0.78 - imp * 0.1; h.sx = 1.22 + imp * 0.1;
      burst(d.x, d.y + (d.g === 1 ? 0.05 : -0.05), 0.4, 8, 0xe7d3b0, 2.4, d.g === 1 ? 5 : -5, 0.4);
      if (d.impact > 7) { sfx('land'); shakeIt(0.04 + imp * 0.12); }
    } else if (n === 'spring') {
      sfx('spring'); shakeIt(0.12);
      lvl.springs.forEach(function (sp) { if (Math.abs(sp.s.x - d.x) < 0.2) playOnce(sp.slot, 'activate'); });
      burst(d.x, d.g === 1 ? 0.6 : H - 0.6, 0.5, 18, 0xfde047, 5, 0, 0.5);
      const h = heroes[d.i]; h.sy = 1.4; h.sx = 0.75;
      if (firstSpring) { firstSpring = false; bark('race_boost'); }
    } else if (n === 'coin') {
      sfx('coin', d.combo); burst(d.x, d.y, 0.6, 12, 0xfde047, 3.4, 3, 0.5);
      popup(d.x, d.y + 0.9, '+' + (P.coin_value * d.combo), d.combo >= 4 ? '#f472b6' : '#fde047');
      lvl.coins.forEach(function (c) { if (c.c.taken) c.slot.root.visible = false; });
      if (d.combo === P.combo_max) bark('golf_nice_putt');
    } else if (n === 'chest') {
      sfx('chest'); burst(d.x, d.y, 0.6, 32, 0xfacc15, 6, 4, 0.8); popup(d.x, d.y + 1.2, 'TREASURE +' + P.chest_value, '#fb923c'); shakeIt(0.1);
      if (lvl.chest) playOnce(lvl.chest.slot, 'activate');
    } else if (n === 'link_open') { sfx('open'); shakeIt(0.06); }
    else if (n === 'link_close') { sfx('close'); }
    else if (n === 'cross') { popup(d.x, 5.4, '+' + (P.relay_value / 4), '#67e8f9'); }
    else if (n === 'relay') {
      sfx('relay'); popup(d.x, 4.3, 'RELAY! +' + P.relay_value, '#f0abfc'); confetti(40, d.x, 4); shakeIt(0.14);
      const lk = sim.links[d.k]; bark(lk && lk.kind === 'bridge' ? 'guide_fetch' : 'guide_follow');
    } else if (n === 'bump') { sfx('bump'); burst(d.x, d.y, 0.8, 8, 0xff6b81, 3, 0, 0.3); }
    else if (n === 'death') {
      sfx(d.why === 'zap' ? 'zap' : 'fall'); shakeIt(0.35); burst(d.x, Math.max(-1, Math.min(H + 1, d.y)), 0.4, 36, d.why === 'zap' ? 0xff4d6d : 0xfbbf24, 7, 4, 0.8);
      popup(d.x, Math.max(1.5, Math.min(H - 1.5, d.y)), d.why === 'zap' ? 'ZAP!' : 'OOPS!', '#fb7185'); bark('race_bump');
    } else if (n === 'respawn') { sfx('respawn'); burst(d.x, d.g === 1 ? 0.8 : H - 0.8, 0.4, 20, 0x86efac, 3.5, 0, 0.6); }
    else if (n === 'stage_clear') {
      sfx('clear'); confetti(120, CX, 4); shakeIt(0.2); zoomPunch = 1;
      const lc = sim.lastClear;
      showBanner(d.last ? 'BARN SAVED!' : 'STAGE CLEAR!', '+' + d.gain + '  (time bonus ' + lc.timeBonus + ')', 3.0, '#86efac');
      bark(d.last ? 'guide_party_win' : 'guide_celebrate');
    } else if (n === 'finale') {
      sfx('finale'); confetti(220, CX, 5); setTimeout(function () { confetti(180, CX * 0.6, 5); }, 700); setTimeout(function () { confetti(180, CX * 1.4, 5); }, 1300);
      showBanner('YOU DID IT!', 'Final score ' + sim.score + '  -  press R to play again', 60, '#fde047'); bark('guide_party_win');
    } else if (n === 'retry') { showBanner('OUT OF LIVES', 'Retrying the stage...', 2.0, '#fb7185'); }
    else if (n === 'retry_go') { /* stage_start follows */ }
  }
  evq.length = 0;
}

// ---------- input ----------
const FLIP_KEYS = [['Space'], ['Enter', 'NumpadEnter']];
function noteHuman2() { if (aiOn) { aiOn = false; } }
window.addEventListener('keydown', function (e) {
  unlockAudio(); started = true;
  const c = e.code;
  if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter'].indexOf(c) >= 0 && e.cancelable) e.preventDefault();
  if (c === 'KeyR') { if (!e.repeat) { sim.resetRun(); } return; }
  if (c === 'KeyH') { if (!e.repeat) { aiOn = !aiOn; } return; }
  if (!keys.has(c)) {
    if (c === 'Space') pending[0] = true;
    if (c === 'Enter' || c === 'NumpadEnter') { pending[1] = true; noteHuman2(); }
    if (c === 'ArrowLeft' || c === 'ArrowRight') noteHuman2();
  }
  keys.add(c);
});
window.addEventListener('keyup', function (e) { keys.delete(e.code); });
window.addEventListener('blur', function () { keys.clear(); });
window.addEventListener('pointerdown', unlockAudio);
const padPrev = [false, false];
function readPads(inp) {
  let pads = [];
  try { pads = navigator.getGamepads ? navigator.getGamepads() : []; } catch (e) { pads = []; }
  for (let i = 0; i < 2; i++) {
    const gp = pads && pads[i]; if (!gp || !gp.connected) continue;
    let ax = gp.axes && gp.axes.length ? gp.axes[0] : 0; if (Math.abs(ax) < 0.2) ax = 0;
    if (gp.buttons && gp.buttons[14] && gp.buttons[14].pressed) ax = -1;
    if (gp.buttons && gp.buttons[15] && gp.buttons[15].pressed) ax = 1;
    const a = !!(gp.buttons && gp.buttons[0] && gp.buttons[0].pressed);
    if (a && !padPrev[i]) { pending[i] = true; unlockAudio(); if (i === 1) noteHuman2(); }
    padPrev[i] = a;
    if (ax !== 0) { inp[i].ax = ax; if (i === 1) noteHuman2(); }
  }
}

// ---------- visuals per frame ----------
function updateHeroes(dt, t) {
  for (let i = 0; i < 2; i++) {
    const p = sim.pl[i], h = heroes[i];
    const feetY = p.cy - p.g * sim.HH;
    h.outer.position.set(p.x, feetY, i === 0 ? 0.45 : -0.45);
    const wantX = p.g === -1 ? Math.PI : 0;
    h.rotX += (wantX - h.rotX) * Math.min(1, dt * 11);
    h.outer.rotation.x = h.rotX;
    const wantYaw = (p.facing > 0 ? 1 : -1) * Math.PI / 2;
    h.yaw += (wantYaw - h.yaw) * Math.min(1, dt * 14);
    h.inner.rotation.y = h.yaw;
    h.sx += (1 - h.sx) * Math.min(1, dt * 10); h.sy += (1 - h.sy) * Math.min(1, dt * 10);
    const celebrate = (sim.phase === 'clear' || sim.phase === 'finale') ? Math.abs(Math.sin(t * 7 + i)) * 0.14 : 0;
    const vis = p.dead ? 0.0001 : 1; h.vis += (vis - h.vis) * Math.min(1, dt * 18);
    h.inner.scale.set(h.sx * h.vis, (h.sy + celebrate) * h.vis, h.sx * h.vis);
    h.outer.visible = h.vis > 0.01;
    if (p.invuln > 0 && !p.dead) h.outer.visible = h.vis > 0.01 && (Math.floor(t * 18) % 2 === 0 || p.invuln > P.invuln - 0.15);
    // animation state
    const sp = Math.abs(p.vx);
    const st = !p.grounded ? 'jump' : (sp > 3.4 ? 'run' : (sp > 0.5 ? 'walk' : 'idle'));
    play(h.slot, h.slot.act[st] ? st : (st === 'run' ? 'walk' : 'idle'));
    if (h.slot.mixer && (st === 'run' || st === 'walk') && h.slot.act[st]) h.slot.act[st].timeScale = Math.max(0.6, sp / 4.2);
    // dust while running
    h.dustT -= dt;
    if (p.grounded && sp > 3 && h.dustT <= 0) { h.dustT = 0.1; burst(p.x - p.facing * 0.2, feetY + (p.g === 1 ? 0.06 : -0.06), 0.4 + (i === 0 ? 0.1 : -0.1), 2, 0xd9c7a3, 1.2, p.g === 1 ? 2 : -2, 0.35); }
    // tag
    const headY = p.cy + p.g * (sim.HH + 0.62);
    h.tag.position.set(p.x, headY, (i === 0 ? 0.45 : -0.45) + 0.3);
    h.tag.visible = !p.dead;
    setTag(h.tag, i === 0 ? 'P1' : (aiOn ? 'P2 AI' : 'P2'));
  }
}
function updateLevel(dt, t) {
  if (!lvl) return;
  lvl.gates.forEach(function (gt) {
    const o = gt.L.openAmt, field = gt.field, core = gt.core;
    const sc5 = Math.max(0.001, 1 - o); field.scale.y = sc5; core.scale.y = sc5;
    field.material.color.setHex(gt.L.open ? 0x4ade80 : 0xff3355);
    field.material.opacity = (0.35 + 0.2 * Math.sin(t * 30 + gt.g.position.x)) * (o > 0.98 ? 0 : 1);
    field.visible = o < 0.98; core.visible = o < 0.98;
    field.scale.x = 1 + 0.4 * Math.sin(t * 40);
  });
  lvl.bridges.forEach(function (b) {
    const o = b.L.openAmt, w = Math.max(0.001, b.w * Math.min(1, o * 1.05));
    b.m.scale.x = w; b.m.position.x = b.L.x0 + w * 0.5; b.m.visible = o > 0.02;
    b.rail.scale.x = w; b.rail.position.x = b.L.x0 + w * 0.5; b.rail.visible = o > 0.02;
  });
  lvl.pads.forEach(function (pd) {
    const gl = pd.pd.glow; pd.plate.position.y = 0.2 - gl * 0.08;
    pd.plate.material.emissiveIntensity = 0.35 + gl * 1.8 + 0.12 * Math.sin(t * 4 + pd.pd.x);
    pd.ring.scale.setScalar(1 + 0.08 * Math.sin(t * 5 + pd.pd.x) + gl * 0.25); pd.ring.material.opacity = 0.5 + gl * 0.5;
    pd.beam.material.opacity = gl * 0.55;
  });
  lvl.lasers.forEach(function (ls) {
    const f = 0.8 + 0.2 * Math.sin(t * 38 + ls.l.x * 3);
    ls.glow.material.opacity = (0.22 + ls.l.flash * 0.6) * f; ls.beam.scale.x = ls.beam.scale.z = 0.85 + 0.3 * f + ls.l.flash;
    ls.node.material.emissiveIntensity = 1.2 + f;
  });
  lvl.springs.forEach(function (sp) { const k = sp.s.pulse; sp.slot.root.scale.set(1 + k * 0.12, 1 - k * 0.25, 1 + k * 0.12); });
  lvl.coins.forEach(function (c) {
    if (c.c.taken) return; const s = c.slot.root; s.rotation.y = t * 3 + c.c.x; s.position.y = c.base + Math.sin(t * 3 + c.c.x * 1.7) * 0.1;
  });
  if (lvl.chest && !lvl.chest.c.taken) { const s = lvl.chest.slot.root; s.position.y = lvl.chest.base + (lvl.chest.c.lane < 0 ? Math.sin(t * 2.5) * 0.12 : 0); s.scale.setScalar(1 + 0.04 * Math.sin(t * 4)); }
  if (lvl.chest && lvl.chest.c.taken) { lvl.chest.slot.root.scale.multiplyScalar(0.96); }
  lvl.exits.forEach(function (e) { e.flag.rotation.y = Math.sin(t * 5) * 0.4; });
}
const camTmp = new THREE.Vector3();
function updateCamera(dt, t) {
  const mx = (sim.pl[0].x + sim.pl[1].x) * 0.5;
  shake = Math.max(0, shake - dt * 1.4); zoomPunch = Math.max(0, zoomPunch - dt * 1.2);
  const sx = (Math.random() - 0.5) * shake * 1.6, sy = (Math.random() - 0.5) * shake * 1.2;
  camera.position.set(CAM_BASE.x + (mx - CX) * 0.06 + Math.sin(t * 0.35) * 0.18 + sx, CAM_BASE.y + Math.sin(t * 0.5) * 0.1 + sy, CAM_BASE.z - zoomPunch * 1.2);
  camTmp.set(CAM_LOOK.x + (mx - CX) * 0.1, CAM_LOOK.y, 0); camera.lookAt(camTmp);
}
function updateAmbient(dt, t) {
  lanterns.forEach(function (l, i) { l.rotation.z = Math.sin(t * 1.1 + i * 1.7) * 0.07; });
  shafts.forEach(function (s, i) { s.material.opacity = 0.26 + 0.1 * Math.sin(t * 0.6 + i * 2); });
  for (let i = 0; i < MOTES; i++) {
    const v = moteVel[i]; motePos[i * 3] += (v[0] + Math.sin(t * 0.7 + i) * 0.08) * dt; motePos[i * 3 + 1] += v[1] * dt;
    if (motePos[i * 3 + 1] > 11) { motePos[i * 3 + 1] = -1.5; }
    if (motePos[i * 3] > W + 1) motePos[i * 3] = -1; if (motePos[i * 3] < -1) motePos[i * 3] = W + 1;
  }
  moteGeo.attributes.position.needsUpdate = true;
}
function updateHudNow() {
  const st = sim.st;
  setHud('tl', '<b class="t">Upside-Down Barn Relay</b><span class="s">Stage ' + (sim.stageIdx + 1) + '/' + P.stages.length + ' - ' + st.name + '</span>');
  setHud('score', '<b class="t">SCORE ' + sim.score + '</b><span class="s">Combo x' + Math.max(1, sim.combo) + ' | Lives ' + Math.max(0, sim.lives) + ' | ' + Math.floor(sim.stageT) + 's</span>');
  setHud('sub', '<b>' + sim.statusText() + '</b>');
  setHud('hint', 'AI partner: ' + (aiOn ? 'ON' : 'OFF') + ' (H) | P1: A/D + SPACE flips | P2: Left/Right + ENTER flips | R: restart');
}

// ---------- main loop ----------
const STEP = 1 / 120;
let acc = 0, last = performance.now(), tAbs = 0, hudT = 0;
const inp = [{ ax: 0, flip: false }, { ax: 0, flip: false }];
function frame(now) {
  const dt = Math.min(1 / 20, Math.max(0, (now - last) / 1000)); last = now; tAbs += dt; acc += dt;
  let steps = 0;
  while (acc >= STEP && steps < 12) {
    inp[0].ax = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0);
    inp[1].ax = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0);
    inp[0].flip = false; inp[1].flip = false;
    readPads(inp);
    if (pending[0]) { inp[0].flip = true; pending[0] = false; }
    if (pending[1]) { inp[1].flip = true; pending[1] = false; }
    if (BOTH_BOTS) { const a0 = sim.aiStep(0, STEP); inp[0].ax = a0.ax; inp[0].flip = a0.flip; }
    if (aiOn) { const a1 = sim.aiStep(1, STEP); inp[1].ax = a1.ax; inp[1].flip = a1.flip; }
    sim.step(STEP, inp);
    acc -= STEP; steps++;
  }
  if (steps >= 12) acc = 0;
  handleEvents();
  updateHeroes(dt, tAbs);
  updateLevel(dt, tAbs);
  for (let i = 0; i < slots.length; i++) if (slots[i].mixer) slots[i].mixer.update(dt);
  updateParticles(dt); updateConfetti(dt); updatePopups(dt); updateBanner(dt);
  updateAmbient(dt, tAbs); updateCamera(dt, tAbs);
  hudT -= dt; if (hudT <= 0) { hudT = 0.1; updateHudNow(); }
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
updateHudNow();
showBanner('STAGE 1', sim.st.name, 2.4, '#fde047');
requestAnimationFrame(frame);
`;

const MAIN_GD_SRC = String.raw`# MIT License - Wishsmith
extends Node3D
## __GAME_TITLE__ - Godot 4.4 target. Each player flips their OWN gravity (P1 Space, P2 Enter).
## Paired pads open gates / grow bridges; both players must reach the exit.

const PARAMS_JSON := """__PARAMS_JSON__"""
const SKY_HEX := "__THEME_SKY__"
const GROUND_HEX := "__THEME_GROUND__"
const ACCENT_HEX := "__THEME_ACCENT__"
const GAME_TITLE := "__GAME_TITLE__"
const CELL: float = 0.5

# set true by test harnesses to let the AI drive both players
var debug_ai_both: bool = false

var P: Dictionary = {}
var H: float = 8.0
var W: float = 26.0
var HH: float = 0.75
var HW: float = 0.3
var NC: int = 52
var NN: int = 104

var sfx = null
var ai_on: bool = true
var human2_seen: bool = false

# ---------- inner data classes ----------
class Pl extends RefCounted:
	var i: int = 0
	var body: CharacterBody3D
	var vis: Node3D
	var inner: Node3D
	var fallback: Node3D
	var model: Node3D
	var anim: AnimationPlayer
	var tag: Label3D
	var x: float = 1.0
	var cy: float = 0.75
	var vx: float = 0.0
	var vy: float = 0.0
	var g: int = 1
	var grounded: bool = true
	var coyote: float = 0.0
	var flip_buf: float = 0.0
	var facing: int = 1
	var dead: bool = false
	var dead_t: float = 0.0
	var invuln: float = 0.0
	var spring_cd: float = 0.0
	var pressing: int = -1
	var in_exit: bool = false
	var safe: Array = []
	var safe_t: float = 0.0
	var spawn_x: float = 1.0
	var spawn_g: int = 1
	var rot_x: float = 0.0
	var yaw: float = 1.5708
	var sx: float = 1.0
	var sy: float = 1.0
	var anim_cur: String = ""
	var dust_t: float = 0.0
	var key_prev_flip: bool = false
	var pad_prev_flip: bool = false

class Pad extends RefCounted:
	var x: float = 0.0
	var lane: int = 0
	var link: int = 0
	var role: String = "A"
	var pressed: bool = false
	var glow: float = 0.0
	var idx: int = 0
	var node: Node3D
	var plate: MeshInstance3D
	var beam: MeshInstance3D

class Link extends RefCounted:
	var id: String = ""
	var k: int = 0
	var kind: String = "gate"
	var starter: int = 1
	var hold_t: float = 0.0
	var open: bool = false
	var open_amt: float = 0.0
	var passed: Array = [false, false]
	var done: bool = false
	var lane: int = 0
	var gx: float = 0.0
	var x0: float = 0.0
	var x1: float = 0.0
	var a: Pad
	var b: Pad
	var wall_shape: CollisionShape3D
	var field: MeshInstance3D
	var bridge_node: Node3D
	var bridge_shape: CollisionShape3D

class Laser extends RefCounted:
	var x: float = 0.0
	var lane: int = 0
	var h: float = 3.6
	var low: bool = false
	var flash: float = 0.0
	var node: Node3D

class Spring extends RefCounted:
	var x: float = 0.0
	var lane: int = 0
	var pulse: float = 0.0
	var node: Node3D
	var anim: AnimationPlayer

class Pick extends RefCounted:
	var x: float = 0.0
	var y: float = 0.0
	var lane: int = -1
	var taken: bool = false
	var kind: String = "coin"
	var node: Node3D
	var base_y: float = 0.0
	var anim: AnimationPlayer

class AiS extends RefCounted:
	var wait: float = 0.0
	var spring_dir: int = 0
	var tx: float = 0.0
	var ax: float = 0.0
	var t: float = 0.0

# ---------- game state ----------
var pl: Array = []
var links: Array = []
var pads: Array = []
var lasers: Array = []
var springs: Array = []
var coins: Array = []
var chest: Pick = null
var seg_floor: Array = []
var seg_ceil: Array = []
var ai: Array = []
var stages: Array = []
var stage_idx: int = 0
var st: Dictionary = {}
var phase: String = "play"
var phase_t: float = 0.0
var score: int = 0
var combo: int = 0
var combo_t: float = 0.0
var max_combo: int = 0
var lives: int = 4
var stage_t: float = 0.0
var stage_score0: int = 0
var exit_t: float = 0.0
var exit_x: float = 23.2
var relays: int = 0
var deaths: int = 0
var sim_t: float = 0.0
var last_clear_tb: int = 0
var first_spring: bool = true

# ---------- scene refs ----------
var level_root: Node3D = null
var cam: Camera3D
var hud_title: Label
var hud_score: Label
var hud_sub: Label
var hud_hint: Label
var banner: Label
var banner_t: float = 0.0
var shake: float = 0.0
var bark_player: AudioStreamPlayer
var bark_last: Dictionary = {}
var bark_any: float = -9.0
var popups: Array = []
var pop_head: int = 0
var lanterns: Array = []
var hud_cache_sub: String = ""
var pending_flip: Array = [false, false]
var pad_prev: Array = [false, false]

# ---------- planner scratch ----------
var st_ok: PackedByteArray = PackedByteArray()
var dist: PackedFloat32Array = PackedFloat32Array()
var prev_n: PackedInt32Array = PackedInt32Array()
var kind_n: PackedStringArray = PackedStringArray()
var done_n: PackedByteArray = PackedByteArray()

func pf(k: String, d: float) -> float:
	return float(P.get(k, d))

func _ready() -> void:
	var parsed: Variant = JSON.parse_string(PARAMS_JSON)
	if parsed is Dictionary:
		P = parsed
	H = pf("corridor_h", 8.0)
	W = pf("corridor_w", 26.0)
	HH = pf("player_h", 1.5) * 0.5
	HW = pf("player_hw", 0.3)
	NC = int(floor(W / CELL))
	NN = NC * 2
	stages = P.get("stages", []) as Array
	var sfx_script = load("res://scripts/sfxr.gd")
	if sfx_script:
		sfx = sfx_script.new()
		add_child(sfx)
	bark_player = AudioStreamPlayer.new()
	add_child(bark_player)
	_setup_environment()
	_build_backdrop()
	_build_hud()
	for i in range(2):
		pl.append(_make_player(i))
		ai.append(AiS.new())
	_reset_run()
	_mark_visuals_grounding(self)

func _mark_visuals_grounding(n: Node) -> void:
	if n is MeshInstance3D:
		n.set_meta("allow_float", true)
		n.set_meta("allow_buried", true)
	for ch in n.get_children():
		if ch is CharacterBody3D:
			continue
		_mark_visuals_grounding(ch)

func _color(hex: String, fallback: Color) -> Color:
	if Color.html_is_valid(hex):
		return Color.html(hex)
	return fallback

# ---------------- environment ----------------
func _setup_environment() -> void:
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	var sky := Sky.new()
	var sm := ProceduralSkyMaterial.new()
	var sky_c: Color = _color(SKY_HEX, Color("#fcd34d"))
	sm.sky_top_color = sky_c.darkened(0.5)
	sm.sky_horizon_color = sky_c
	sm.ground_bottom_color = Color("#2a1608")
	sm.ground_horizon_color = Color("#6b3a1a")
	sky.sky_material = sm
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_energy = 1.1
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	env.glow_enabled = true
	env.glow_intensity = 0.6
	var we := WorldEnvironment.new()
	we.environment = env
	add_child(we)
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-52, 20, 0)
	sun.light_energy = 1.5
	sun.light_color = Color("#ffd9a0")
	sun.shadow_enabled = true
	add_child(sun)
	var fill := OmniLight3D.new()
	fill.position = Vector3(W * 0.5, 4.0, 9.0)
	fill.light_color = Color("#ffb060")
	fill.light_energy = 1.2
	fill.omni_range = 40.0
	add_child(fill)
	cam = Camera3D.new()
	cam.fov = 36.0
	cam.current = true
	add_child(cam)
	cam.position = Vector3(W * 0.5, 4.5, 27.5)
	cam.look_at(Vector3(W * 0.5, 3.9, 0.0))

func _mat(col: Color, rough: float = 0.85, emis: float = 0.0) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = col
	m.roughness = rough
	if emis > 0.0:
		m.emission_enabled = true
		m.emission = col
		m.emission_energy_multiplier = emis
	return m

func _add_shape(body: CollisionObject3D, shape: Shape3D) -> CollisionShape3D:
	var cs := CollisionShape3D.new()
	cs.shape = shape
	body.add_child(cs)
	return cs

func _box_mesh(parent: Node, size: Vector3, pos: Vector3, mat: Material) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = size
	mi.mesh = bm
	mi.material_override = mat
	mi.position = pos
	mi.set_meta("allow_float", true)
	mi.set_meta("allow_buried", true)
	parent.add_child(mi)
	return mi

func _build_backdrop() -> void:
	var back := MeshInstance3D.new()
	var qm := QuadMesh.new()
	qm.size = Vector2(70, 30)
	back.mesh = qm
	back.material_override = _mat(Color("#6b3418"), 0.95)
	back.position = Vector3(W * 0.5, 4.0, -4.0)
	add_child(back)
	var beam_mat := _mat(Color("#4a2a12"), 0.9)
	for i in range(6):
		_box_mesh(self, Vector3(0.7, 22.0, 0.7), Vector3(-2.0 + float(i) * 6.2, 4.0, -3.4), beam_mat)
	for j in range(2):
		_box_mesh(self, Vector3(44.0, 0.7, 0.8), Vector3(W * 0.5, 10.7 + float(j) * 1.8, -3.2), beam_mat)
	var win_mat := _mat(_color(SKY_HEX, Color("#fcd34d")), 0.5, 2.0)
	for i in range(3):
		_box_mesh(self, Vector3(3.0, 3.0, 0.1), Vector3(4.0 + float(i) * 9.0, 12.4, -3.7), win_mat)
	var hay_mat := _mat(Color("#d9a73a"), 1.0)
	for i in range(9):
		_box_mesh(self, Vector3(2.4, 1.4, 1.6), Vector3(1.5 + float(i) * 3.1, -2.6, -1.4 - float(i % 3) * 0.5), hay_mat)
	var lamp_mat := _mat(Color("#ffc766"), 0.4, 2.5)
	for i in range(4):
		var holder := Node3D.new()
		holder.position = Vector3(3.0 + float(i) * 7.2, 10.3, -2.2)
		add_child(holder)
		var rope := _box_mesh(holder, Vector3(0.06, 1.6, 0.06), Vector3(0, -0.8, 0), _mat(Color("#2a1a0c")))
		rope.name = "Rope"
		var lamp := MeshInstance3D.new()
		var sp := SphereMesh.new()
		sp.radius = 0.34
		sp.height = 0.85
		lamp.mesh = sp
		lamp.material_override = lamp_mat
		lamp.position = Vector3(0, -1.8, 0)
		holder.add_child(lamp)
		lanterns.append(holder)

# ---------------- HUD ----------------
func _mk_label(size: int, col: Color) -> Label:
	var l := Label.new()
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", col)
	l.add_theme_color_override("font_outline_color", Color(0.1, 0.04, 0.0, 0.9))
	l.add_theme_constant_override("outline_size", 6)
	return l

func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	var root := Control.new()
	root.set_anchors_preset(Control.PRESET_FULL_RECT)
	root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	cl.add_child(root)
	hud_title = _mk_label(20, Color("#fde047"))
	hud_title.position = Vector2(16, 8)
	root.add_child(hud_title)
	hud_sub = _mk_label(20, Color("#fde68a"))
	hud_sub.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	root.add_child(hud_sub)
	hud_score = _mk_label(20, Color("#fde047"))
	hud_score.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	root.add_child(hud_score)
	hud_hint = _mk_label(15, Color("#fed7aa"))
	hud_hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	root.add_child(hud_hint)
	banner = _mk_label(64, Color("#fde047"))
	banner.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	banner.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	banner.visible = false
	root.add_child(banner)
	for i in range(8):
		var p := Label3D.new()
		p.font_size = 96
		p.pixel_size = 0.012
		p.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		p.no_depth_test = true
		p.outline_size = 18
		p.visible = false
		add_child(p)
		popups.append({"n": p, "life": 0.0, "vy": 0.0})

func _show_banner(text: String, secs: float, col: Color) -> void:
	banner.text = text
	banner.add_theme_color_override("font_color", col)
	banner.visible = true
	banner_t = secs

func _popup(x: float, y: float, text: String, col: Color) -> void:
	var d: Dictionary = popups[pop_head]
	pop_head = (pop_head + 1) % popups.size()
	var p: Label3D = d["n"]
	p.text = text
	p.modulate = col
	p.position = Vector3(x, y, 1.2)
	p.visible = true
	d["life"] = 1.1
	d["vy"] = 2.2

func _layout_hud() -> void:
	var vs: Vector2 = get_viewport().get_visible_rect().size
	hud_sub.position = Vector2(vs.x * 0.5 - 220.0, 10.0)
	hud_sub.size = Vector2(440.0, 30.0)
	hud_score.position = Vector2(vs.x - 340.0, 8.0)
	hud_score.size = Vector2(324.0, 60.0)
	hud_hint.position = Vector2(0.0, vs.y - 34.0)
	hud_hint.size = Vector2(vs.x, 28.0)
	banner.position = Vector2(vs.x * 0.5 - 420.0, vs.y * 0.5 - 130.0)
	banner.size = Vector2(840.0, 200.0)

func _update_hud() -> void:
	_layout_hud()
	hud_title.text = "%s\nStage %d/%d - %s" % [GAME_TITLE, stage_idx + 1, stages.size(), str(st.get("name", ""))]
	hud_score.text = "SCORE %d\nCombo x%d | Lives %d | %ds" % [score, maxi(1, combo), maxi(0, lives), int(stage_t)]
	hud_sub.text = _status_text()
	hud_hint.text = "AI partner: %s (H) | P1: A/D + SPACE flips | P2: Left/Right + ENTER flips | R: restart" % ("ON" if ai_on else "OFF")

# ---------------- assets ----------------
func _load_glb(id: String) -> Node3D:
	var path: String = "res://assets/%s.glb" % id
	if not FileAccess.file_exists(path):
		return null
	var doc := GLTFDocument.new()
	var state := GLTFState.new()
	var err: int = doc.append_from_file(ProjectSettings.globalize_path(path), state)
	if err != OK:
		var bytes: PackedByteArray = FileAccess.get_file_as_bytes(path)
		if bytes.size() == 0:
			return null
		state = GLTFState.new()
		err = doc.append_from_buffer(bytes, "", state)
		if err != OK:
			return null
	var scn: Node = doc.generate_scene(state)
	if scn == null:
		return null
	_disable_physics(scn)
	if scn is Node3D:
		return scn as Node3D
	scn.queue_free()
	return null

## Imported GLBs may carry their own collision bodies; they are visual only here.
func _disable_physics(n: Node) -> void:
	if n is CollisionObject3D:
		var co: CollisionObject3D = n as CollisionObject3D
		co.collision_layer = 0
		co.collision_mask = 0
	for c in n.get_children():
		_disable_physics(c)

func _collect_aabb(n: Node, xf: Transform3D, acc: Array) -> void:
	var cur: Transform3D = xf
	if n is Node3D:
		cur = xf * (n as Node3D).transform
	if n is MeshInstance3D:
		var bb: AABB = cur * (n as MeshInstance3D).get_aabb()
		if acc.is_empty():
			acc.append(bb)
		else:
			acc[0] = (acc[0] as AABB).merge(bb)
	for c in n.get_children():
		_collect_aabb(c, cur, acc)

func _find_anim_player(n: Node) -> AnimationPlayer:
	if n is AnimationPlayer:
		return n as AnimationPlayer
	for c in n.get_children():
		var r: AnimationPlayer = _find_anim_player(c)
		if r != null:
			return r
	return null

## Loads a GLB, scales to target height (or width), grounds feet at y = 0 and parents it under holder.
func _attach_model(holder: Node3D, id: String, target: float, by_width: bool, rot_z: float) -> Dictionary:
	var out: Dictionary = {"model": null, "anim": null}
	var node: Node3D = _load_glb(id)
	if node == null:
		return out
	var wrap := Node3D.new()
	wrap.add_child(node)
	node.rotation.z = rot_z
	var acc: Array = []
	_collect_aabb(node, Transform3D.IDENTITY, acc)
	var have: bool = not acc.is_empty()
	var mn := Vector3.ZERO
	var mx := Vector3.ZERO
	if have:
		var bb: AABB = acc[0]
		mn = bb.position
		mx = bb.position + bb.size
	if have:
		var size: Vector3 = mx - mn
		var ref: float = maxf(size.x if by_width else size.y, 0.01)
		var sc: float = target / ref
		wrap.scale = Vector3.ONE * sc
		var ctr: Vector3 = (mn + mx) * 0.5
		node.position = Vector3(-ctr.x, -mn.y, -ctr.z)
	holder.add_child(wrap)
	_mark_visuals_grounding(wrap)
	wrap.set_meta("allow_float", true)
	wrap.set_meta("allow_buried", true)
	wrap.set_meta("wishsmith_entity", true)
	out["model"] = wrap
	out["anim"] = _find_anim_player(node)
	return out

func _play_anim(ap: AnimationPlayer, names: Array, loop: bool) -> String:
	if ap == null:
		return ""
	for want in names:
		var w: String = str(want).to_lower()
		for a in ap.get_animation_list():
			var an: String = str(a)
			if an.to_lower().find(w) >= 0:
				var anim: Animation = ap.get_animation(an)
				if anim != null and loop:
					anim.loop_mode = Animation.LOOP_LINEAR
				if ap.current_animation != an:
					ap.play(an, 0.15)
				return an
	return ""

# ---------------- characters ----------------
func _make_player(i: int) -> Pl:
	var p := Pl.new()
	p.i = i
	p.body = CharacterBody3D.new()
	p.body.collision_layer = 2
	p.body.collision_mask = 1
	p.body.axis_lock_linear_z = true
	p.body.motion_mode = CharacterBody3D.MOTION_MODE_GROUNDED
	p.body.floor_max_angle = deg_to_rad(50.0)
	var cap := CapsuleShape3D.new()
	cap.radius = HW
	cap.height = HH * 2.0
	_add_shape(p.body, cap)
	add_child(p.body)
	p.vis = Node3D.new()
	add_child(p.vis)
	p.inner = Node3D.new()
	p.vis.add_child(p.inner)
	var col: Color = Color("#38bdf8") if i == 0 else Color("#fb923c")
	p.fallback = _critter(col)
	p.inner.add_child(p.fallback)
	var id: String = "anim_hero_adventurer" if i == 0 else "anim_hero_racer"
	var res: Dictionary = _attach_model(p.inner, id, 1.9, false, 0.0)
	if res["model"] != null:
		p.model = res["model"]
		p.fallback.visible = false
		p.anim = res["anim"]
	p.tag = Label3D.new()
	p.tag.text = "P1" if i == 0 else "P2 AI"
	p.tag.font_size = 64
	p.tag.pixel_size = 0.012
	p.tag.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	p.tag.no_depth_test = true
	p.tag.modulate = col
	p.tag.outline_size = 14
	add_child(p.tag)
	return p

func _critter(col: Color) -> Node3D:
	var g := Node3D.new()
	var body := MeshInstance3D.new()
	var cm := CapsuleMesh.new()
	cm.radius = 0.34
	cm.height = 1.25
	body.mesh = cm
	body.material_override = _mat(col, 0.55)
	body.position = Vector3(0, 0.62, 0)
	g.add_child(body)
	var head := MeshInstance3D.new()
	var sm := SphereMesh.new()
	sm.radius = 0.32
	sm.height = 0.64
	head.mesh = sm
	head.material_override = _mat(col, 0.55)
	head.position = Vector3(0, 1.2, 0)
	g.add_child(head)
	for s in [-1.0, 1.0]:
		var e := MeshInstance3D.new()
		var es := SphereMesh.new()
		es.radius = 0.09
		es.height = 0.18
		e.mesh = es
		e.material_override = _mat(Color.WHITE, 0.3)
		e.position = Vector3(s * 0.13, 1.24, 0.28)
		g.add_child(e)
	return g

# ---------------- run / stage loading ----------------
func _reset_run() -> void:
	score = 0
	combo = 0
	combo_t = 0.0
	max_combo = 0
	relays = 0
	deaths = 0
	sim_t = 0.0
	_load_stage(0)

func _seg_array(v: Variant, def: Array) -> Array:
	var out: Array = []
	var src: Array = def
	if v is Array:
		src = v
	for q in src:
		var qa: Array = q
		out.append([float(qa[0]), float(qa[1])])
	return out

func _lane_of_str(s: Variant, def: int) -> int:
	if str(s) == "F":
		return 0
	if str(s) == "C":
		return 1
	return def

func _load_stage(idx: int) -> void:
	stage_idx = idx
	st = stages[idx] as Dictionary
	phase = "play"
	phase_t = 0.0
	stage_t = 0.0
	exit_t = 0.0
	stage_score0 = score
	lives = int(pf("lives", 4.0))
	seg_floor = _seg_array(st.get("floor", null), [[0.0, W]])
	seg_ceil = _seg_array(st.get("ceil", null), [[0.0, W]])
	exit_x = float(st.get("exit", 23.2))
	lasers = []
	for lv in (st.get("lasers", []) as Array):
		var ld: Dictionary = lv
		var l := Laser.new()
		l.x = float(ld["x"])
		l.lane = _lane_of_str(ld["lane"], 0)
		l.h = float(ld.get("h", 3.6))
		l.low = l.h < 1.8
		lasers.append(l)
	springs = []
	for sv in (st.get("springs", []) as Array):
		var sd: Dictionary = sv
		var s := Spring.new()
		s.x = float(sd["x"])
		s.lane = _lane_of_str(sd["lane"], 0)
		springs.append(s)
	pads = []
	links = []
	var k: int = 0
	for lv in (st.get("links", []) as Array):
		var ld: Dictionary = lv
		var L := Link.new()
		L.id = str(ld["id"])
		L.k = k
		L.kind = str(ld["kind"])
		L.starter = int(ld.get("starter", 1))
		if L.kind == "gate":
			L.gx = float(ld["x"])
			L.x0 = L.gx - 0.45
			L.x1 = L.gx + 0.45
		else:
			L.lane = _lane_of_str(ld["lane"], 0)
			L.x0 = float(ld["x0"])
			L.x1 = float(ld["x1"])
			L.gx = (L.x0 + L.x1) * 0.5
		var ad: Dictionary = ld["a"]
		var bd: Dictionary = ld["b"]
		var pa := Pad.new()
		pa.x = float(ad["x"])
		pa.lane = _lane_of_str(ad["lane"], 0)
		pa.link = k
		pa.role = "A"
		pa.idx = pads.size()
		pads.append(pa)
		var pb := Pad.new()
		pb.x = float(bd["x"])
		pb.lane = _lane_of_str(bd["lane"], 0)
		pb.link = k
		pb.role = "B"
		pb.idx = pads.size()
		pads.append(pb)
		L.a = pa
		L.b = pb
		links.append(L)
		k += 1
	coins = []
	for cv in (st.get("coins", []) as Array):
		var ca: Array = cv
		var c := Pick.new()
		c.x = float(ca[0])
		var ls: String = str(ca[1])
		if ls == "F":
			c.lane = 0
			c.y = 0.95
		elif ls == "C":
			c.lane = 1
			c.y = H - 0.95
		else:
			c.lane = -1
			c.y = float(ca[1])
		coins.append(c)
	chest = null
	if st.has("chest"):
		var cha: Array = st["chest"]
		var ch := Pick.new()
		ch.kind = "chest"
		ch.x = float(cha[0])
		var cls: String = str(cha[1])
		if cls == "F":
			ch.lane = 0
			ch.y = 0.75
		elif cls == "C":
			ch.lane = 1
			ch.y = H - 0.75
		else:
			ch.lane = -1
			ch.y = float(cha[1])
		chest = ch
	_build_level()
	var spawn: Array = st["spawn"]
	for n in range(2):
		var p: Pl = pl[n]
		var sp: Array = spawn[n]
		p.spawn_x = float(sp[0])
		p.spawn_g = int(sp[1])
		p.x = p.spawn_x
		p.g = p.spawn_g
		p.cy = HH if p.g == 1 else H - HH
		p.vx = 0.0
		p.vy = 0.0
		p.grounded = true
		p.coyote = 0.0
		p.flip_buf = 0.0
		p.dead = false
		p.dead_t = 0.0
		p.invuln = 0.6
		p.spring_cd = 0.0
		p.pressing = -1
		p.in_exit = false
		p.safe = []
		p.safe_t = 0.0
		p.facing = 1
		p.body.up_direction = Vector3(0, float(p.g), 0)
		p.body.velocity = Vector3.ZERO
		p.body.position = Vector3(p.x, p.cy, 0.0)
		p.rot_x = 0.0 if p.g == 1 else PI
		var a: AiS = ai[n]
		a.wait = 0.0
		a.spring_dir = 0
		a.t = 0.0
		a.ax = 0.0
	_ev("stage_start", {"stage": idx})

func _gaps(segs: Array) -> Array:
	var out: Array = []
	var cur: float = 0.0
	var sorted: Array = segs.duplicate()
	sorted.sort_custom(func(a, b): return a[0] < b[0])
	for s in sorted:
		if float(s[0]) > cur + 0.01:
			out.append([cur, float(s[0])])
		cur = maxf(cur, float(s[1]))
	if cur < W - 0.01:
		out.append([cur, W])
	return out

func _static_box(parent: Node, size: Vector3, pos: Vector3) -> StaticBody3D:
	var sb := StaticBody3D.new()
	sb.position = pos
	sb.collision_layer = 1
	sb.collision_mask = 0
	var bs := BoxShape3D.new()
	bs.size = size
	_add_shape(sb, bs)
	parent.add_child(sb)
	return sb

func _build_level() -> void:
	if level_root != null:
		remove_child(level_root)
		level_root.queue_free()
	level_root = Node3D.new()
	add_child(level_root)
	var wood := _mat(_color(GROUND_HEX, Color("#9a5b2b")), 0.9)
	var ceil_wood := _mat(_color(GROUND_HEX, Color("#9a5b2b")).darkened(0.15), 0.9)
	var trim := _mat(_color(ACCENT_HEX, Color("#f43f5e")), 0.6)
	var hazard := _mat(Color("#facc15"), 0.6)
	var dark := _mat(Color("#0a0503"), 1.0)
	# end walls
	_static_box(level_root, Vector3(1.0, H + 6.0, 4.0), Vector3(-0.5, H * 0.5, 0.0))
	_static_box(level_root, Vector3(1.0, H + 6.0, 4.0), Vector3(W + 0.5, H * 0.5, 0.0))
	for lane in range(2):
		var segs: Array = seg_floor if lane == 0 else seg_ceil
		for s in segs:
			var x0: float = float(s[0])
			var x1: float = float(s[1])
			var w: float = x1 - x0
			var cy: float = -0.75 if lane == 0 else H + 0.75
			var sb := _static_box(level_root, Vector3(w, 1.5, 3.2), Vector3((x0 + x1) * 0.5, cy, 0.0))
			_box_mesh(sb, Vector3(w, 1.5, 3.2), Vector3.ZERO, wood if lane == 0 else ceil_wood)
			_box_mesh(level_root, Vector3(w, 0.14, 0.5), Vector3((x0 + x1) * 0.5, 0.0 if lane == 0 else H, 1.45), trim)
		for gp in _gaps(segs):
			var g0: float = float(gp[0])
			var g1: float = float(gp[1])
			var cyg: float = -0.75 if lane == 0 else H + 0.75
			_box_mesh(level_root, Vector3(g1 - g0, 1.5, 0.3), Vector3((g0 + g1) * 0.5, cyg, -1.5), dark)
			_box_mesh(level_root, Vector3(0.1, 1.5, 3.22), Vector3(g0 + 0.05, cyg, 0.0), hazard)
			_box_mesh(level_root, Vector3(0.1, 1.5, 3.22), Vector3(g1 - 0.05, cyg, 0.0), hazard)
	# exit markers
	var exit_mat := _mat(Color("#86efac"), 0.4, 1.4)
	for lane in range(2):
		var ey: float = 0.03 if lane == 0 else H - 0.03
		_box_mesh(level_root, Vector3(W - exit_x, 0.05, 1.6), Vector3((exit_x + W) * 0.5, ey, 1.2), exit_mat)
		var holder := Node3D.new()
		holder.position = Vector3(W - 1.7, 0.0 if lane == 0 else H, -0.4 if lane == 0 else 0.4)
		if lane == 1:
			holder.rotation.x = PI
		level_root.add_child(holder)
		var pole := _box_mesh(holder, Vector3(0.12, 3.0, 0.12), Vector3(0, 1.5, 0), _mat(Color("#f1f5f9")))
		var flag := _box_mesh(holder, Vector3(1.0, 0.65, 0.05), Vector3(0.55, 2.6, 0), _mat(Color("#facc15"), 0.5, 0.6))
		var res: Dictionary = _attach_model(holder, "plat_goal_flagpole", 3.4, false, PI / 2.0)
		if res["model"] != null:
			pole.visible = false
			flag.visible = false
	var arch_holder := Node3D.new()
	arch_holder.position = Vector3(W - 2.3, 0.0, -2.3)
	level_root.add_child(arch_holder)
	_attach_model(arch_holder, "party_balloon_arch", 4.8, false, -PI / 2.0)
	# lasers
	for lv in lasers:
		var l: Laser = lv
		var g := Node3D.new()
		g.position = Vector3(l.x, 0.0 if l.lane == 0 else H, 0.0)
		if l.lane == 1:
			g.rotation.x = PI
		level_root.add_child(g)
		var col: Color = Color("#fbbf24") if l.low else Color("#ff3b5c")
		_box_mesh(g, Vector3(0.62, 0.42, 0.7), Vector3(0, 0.21, 0), _mat(Color("#334155"), 0.4))
		var beam := MeshInstance3D.new()
		var cm := CylinderMesh.new()
		cm.top_radius = 0.07
		cm.bottom_radius = 0.07
		cm.height = l.h
		beam.mesh = cm
		beam.material_override = _mat(col, 0.3, 3.0)
		beam.position = Vector3(0, l.h * 0.5, 0)
		g.add_child(beam)
		var node := MeshInstance3D.new()
		var sm := SphereMesh.new()
		sm.radius = 0.2
		sm.height = 0.4
		node.mesh = sm
		node.material_override = _mat(col, 0.3, 3.0)
		node.position = Vector3(0, l.h, 0)
		g.add_child(node)
		l.node = g
	# links: gates / bridges / pads
	var pal: Array = [Color("#22d3ee"), Color("#f472b6"), Color("#a3e635")]
	for lv in links:
		var L: Link = lv
		var col: Color = pal[L.k % pal.size()]
		if L.kind == "gate":
			var sb := _static_box(level_root, Vector3(0.3, H + 2.0, 3.0), Vector3(L.gx, H * 0.5, 0.0))
			L.wall_shape = sb.get_child(0) as CollisionShape3D
			for lane in range(2):
				_box_mesh(level_root, Vector3(0.6, 0.55, 0.9), Vector3(L.gx, 0.28 if lane == 0 else H - 0.28, 0.0), _mat(col, 0.4, 0.6))
			var fm := _mat(Color("#ff3355"), 0.3, 2.2)
			fm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
			fm.albedo_color = Color(1.0, 0.2, 0.33, 0.55)
			L.field = _box_mesh(level_root, Vector3(0.16, H - 1.1, 1.1), Vector3(L.gx, H * 0.5, 0.0), fm)
		else:
			var w: float = L.x1 - L.x0
			var by: float = -0.11 if L.lane == 0 else H + 0.11
			var holder := Node3D.new()
			holder.position = Vector3(L.x0, 0.0, 0.0)
			level_root.add_child(holder)
			var bsb := StaticBody3D.new()
			bsb.collision_layer = 1
			bsb.collision_mask = 0
			var bs := BoxShape3D.new()
			bs.size = Vector3(w, 0.22, 3.0)
			L.bridge_shape = _add_shape(bsb, bs)
			bsb.position = Vector3(w * 0.5, by, 0.0)
			_box_mesh(bsb, Vector3(w, 0.22, 2.0), Vector3.ZERO, _mat(Color("#fde047"), 0.4, 0.8))
			holder.add_child(bsb)
			L.bridge_node = holder
		for pd in [L.a, L.b]:
			var pad: Pad = pd
			var g := Node3D.new()
			g.position = Vector3(pad.x, 0.0 if pad.lane == 0 else H, 0.0)
			if pad.lane == 1:
				g.rotation.x = PI
			level_root.add_child(g)
			_box_mesh(g, Vector3(1.7, 0.16, 1.7), Vector3(0, 0.08, 0), _mat(Color("#1f2937"), 0.5))
			pad.plate = _box_mesh(g, Vector3(1.4, 0.16, 1.4), Vector3(0, 0.2, 0), _mat(col, 0.3, 0.5))
			var bm := MeshInstance3D.new()
			var cyl := CylinderMesh.new()
			cyl.top_radius = 0.62
			cyl.bottom_radius = 0.62
			cyl.height = 3.2
			bm.mesh = cyl
			var bmat := _mat(col, 0.3, 1.5)
			bmat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
			bmat.albedo_color = Color(col.r, col.g, col.b, 0.0)
			bm.material_override = bmat
			bm.position = Vector3(0, 1.7, 0)
			g.add_child(bm)
			pad.beam = bm
			pad.node = g
	# springs
	for sv in springs:
		var s: Spring = sv
		var g := Node3D.new()
		g.position = Vector3(s.x, 0.0 if s.lane == 0 else H, 0.0)
		if s.lane == 1:
			g.rotation.x = PI
		level_root.add_child(g)
		var coil := _box_mesh(g, Vector3(0.7, 0.45, 0.7), Vector3(0, 0.3, 0), _mat(Color("#ef4444"), 0.4))
		var disc := _box_mesh(g, Vector3(1.2, 0.12, 1.2), Vector3(0, 0.6, 0), _mat(Color("#facc15"), 0.4))
		var res: Dictionary = _attach_model(g, "anim_plat_spring_bounce", 1.25, true, 0.0)
		if res["model"] != null:
			coil.visible = false
			disc.visible = false
			s.anim = res["anim"]
			_play_anim(s.anim, ["idle"], true)
		s.node = g
	# pickups
	var all_picks: Array = coins.duplicate()
	if chest != null:
		all_picks.append(chest)
	for pv in all_picks:
		var c: Pick = pv
		var g := Node3D.new()
		g.position = Vector3(c.x, c.y, 0.0)
		level_root.add_child(g)
		var is_chest: bool = c.kind == "chest"
		if is_chest and c.lane >= 0:
			g.position.y = 0.0 if c.lane == 0 else H
			if c.lane == 1:
				g.rotation.x = PI
		var fb := MeshInstance3D.new()
		if is_chest:
			var bm := BoxMesh.new()
			bm.size = Vector3(1.0, 0.8, 0.7)
			fb.mesh = bm
			fb.position = Vector3(0, 0.4, 0)
			fb.material_override = _mat(Color("#92400e"), 0.6)
		else:
			var cm := CylinderMesh.new()
			cm.top_radius = 0.34
			cm.bottom_radius = 0.34
			cm.height = 0.09
			fb.mesh = cm
			fb.rotation.x = PI / 2.0
			fb.material_override = _mat(Color("#facc15"), 0.3, 1.0)
		g.add_child(fb)
		var res: Dictionary = _attach_model(g, "anim_party_treasure_chest" if is_chest else "plat_star_coin", 1.0 if is_chest else 0.8, false, 0.0)
		if res["model"] != null:
			fb.visible = false
			c.anim = res["anim"]
		c.node = g
		c.base_y = g.position.y

# ---------------- events (juice) ----------------
func _burst(pos: Vector3, col: Color, n: int, speed: float, life: float) -> void:
	var cp := CPUParticles3D.new()
	cp.one_shot = true
	cp.amount = n
	cp.lifetime = life
	cp.explosiveness = 1.0
	cp.direction = Vector3(0, 1, 0)
	cp.spread = 180.0
	cp.initial_velocity_min = speed * 0.4
	cp.initial_velocity_max = speed
	cp.gravity = Vector3(0, -6.0, 0)
	var sm := SphereMesh.new()
	sm.radius = 0.07
	sm.height = 0.14
	cp.mesh = sm
	cp.material_override = _mat(col, 0.3, 2.0)
	cp.position = pos
	add_child(cp)
	cp.emitting = true
	get_tree().create_timer(life + 0.2).timeout.connect(cp.queue_free)

func _confetti(n: int, x: float, y: float) -> void:
	var cols: Array = [Color("#facc15"), Color("#f472b6"), Color("#22d3ee"), Color("#a3e635"), Color("#fb923c")]
	for c in cols:
		var cp := CPUParticles3D.new()
		cp.one_shot = true
		cp.amount = maxi(4, int(float(n) / 5.0))
		cp.lifetime = 3.2
		cp.explosiveness = 0.9
		cp.direction = Vector3(0, 1, 0)
		cp.spread = 70.0
		cp.initial_velocity_min = 5.0
		cp.initial_velocity_max = 12.0
		cp.gravity = Vector3(0, -9.0, 0)
		cp.angular_velocity_min = -300.0
		cp.angular_velocity_max = 300.0
		var qm := QuadMesh.new()
		qm.size = Vector2(0.22, 0.34)
		cp.mesh = qm
		var m := _mat(c, 0.5, 1.2)
		m.cull_mode = BaseMaterial3D.CULL_DISABLED
		cp.material_override = m
		cp.position = Vector3(x, y, 0.5)
		add_child(cp)
		cp.emitting = true
		get_tree().create_timer(3.6).timeout.connect(cp.queue_free)

func _sfx(kind: String) -> void:
	if sfx:
		sfx.play_sfx(kind)

func _bark(clip: String) -> void:
	var now: float = Time.get_ticks_msec() / 1000.0
	if now - float(bark_last.get(clip, -99.0)) < 3.0 or now - bark_any < 1.4:
		return
	var path: String = "res://voices/godot_vorbis/" + clip + ".ogg"
	if not FileAccess.file_exists(path):
		return
	var stream: AudioStreamOggVorbis = AudioStreamOggVorbis.load_from_file(ProjectSettings.globalize_path(path))
	if stream == null:
		return
	bark_last[clip] = now
	bark_any = now
	bark_player.stream = stream
	bark_player.play()

func _ev(n: String, d: Dictionary) -> void:
	match n:
		"stage_start":
			_show_banner("STAGE %d\n%s" % [stage_idx + 1, str(st.get("name", ""))], 2.3, Color("#fde047"))
			if stage_idx == 0:
				_bark("guide_coop_join")
		"flip":
			_sfx("jump")
			shake = maxf(shake, 0.05)
			var p: Pl = pl[int(d["i"])]
			p.sy = 1.35
			p.sx = 0.8
			_burst(Vector3(float(d["x"]), float(d["y"]), 0.4), Color("#38bdf8") if int(d["i"]) == 0 else Color("#fb923c"), 14, 4.0, 0.45)
		"land":
			var p2: Pl = pl[int(d["i"])]
			var imp: float = minf(1.0, float(d["impact"]) / 20.0)
			p2.sy = 0.78 - imp * 0.1
			p2.sx = 1.22 + imp * 0.1
			_burst(Vector3(float(d["x"]), float(d["y"]), 0.4), Color("#e7d3b0"), 8, 2.4, 0.4)
			if float(d["impact"]) > 7.0:
				_sfx("putt")
				shake = maxf(shake, 0.04 + imp * 0.12)
		"spring":
			_sfx("stomp")
			shake = maxf(shake, 0.12)
			for sv in springs:
				var s: Spring = sv
				if absf(s.x - float(d["x"])) < 0.2 and s.anim != null:
					_play_anim(s.anim, ["activate"], false)
			_burst(Vector3(float(d["x"]), 0.6 if int(d["g"]) == 1 else H - 0.6, 0.5), Color("#fde047"), 18, 5.0, 0.5)
			if first_spring:
				first_spring = false
				_bark("race_boost")
		"coin":
			_sfx("coin")
			_burst(Vector3(float(d["x"]), float(d["y"]), 0.6), Color("#fde047"), 12, 3.4, 0.5)
			_popup(float(d["x"]), float(d["y"]) + 0.9, "+%d" % (int(pf("coin_value", 100.0)) * int(d["combo"])), Color("#f472b6") if int(d["combo"]) >= 4 else Color("#fde047"))
			if int(d["combo"]) == int(pf("combo_max", 8.0)):
				_bark("golf_nice_putt")
		"chest":
			_sfx("victory")
			_burst(Vector3(float(d["x"]), float(d["y"]), 0.6), Color("#facc15"), 32, 6.0, 0.8)
			_popup(float(d["x"]), float(d["y"]) + 1.2, "TREASURE +%d" % int(pf("chest_value", 500.0)), Color("#fb923c"))
			if chest != null and chest.anim != null:
				_play_anim(chest.anim, ["activate"], false)
		"link_open":
			_sfx("bank")
			shake = maxf(shake, 0.06)
		"link_close":
			_sfx("bump")
		"cross":
			_popup(float(d["x"]), 5.4, "+%d" % int(pf("relay_value", 400.0) / 4.0), Color("#67e8f9"))
		"relay":
			_sfx("victory")
			_popup(float(d["x"]), 4.3, "RELAY! +%d" % int(pf("relay_value", 400.0)), Color("#f0abfc"))
			_confetti(40, float(d["x"]), 4.0)
			shake = maxf(shake, 0.14)
			var lk: Link = links[int(d["k"])]
			_bark("guide_fetch" if lk.kind == "bridge" else "guide_follow")
		"bump":
			_sfx("bump")
			_burst(Vector3(float(d["x"]), float(d["y"]), 0.8), Color("#ff6b81"), 8, 3.0, 0.3)
		"death":
			_sfx("bump")
			shake = maxf(shake, 0.35)
			var dy: float = clampf(float(d["y"]), -1.0, H + 1.0)
			_burst(Vector3(float(d["x"]), dy, 0.4), Color("#ff4d6d") if str(d["why"]) == "zap" else Color("#fbbf24"), 36, 7.0, 0.8)
			_popup(float(d["x"]), clampf(float(d["y"]), 1.5, H - 1.5), "ZAP!" if str(d["why"]) == "zap" else "OOPS!", Color("#fb7185"))
			_bark("race_bump")
		"respawn":
			_sfx("coin")
			_burst(Vector3(float(d["x"]), 0.8 if int(d["g"]) == 1 else H - 0.8, 0.4), Color("#86efac"), 20, 3.5, 0.6)
		"stage_clear":
			_sfx("victory")
			_confetti(120, W * 0.5, 4.0)
			shake = maxf(shake, 0.2)
			_show_banner(("BARN SAVED!" if bool(d["last"]) else "STAGE CLEAR!") + "\n+%d" % int(d["gain"]), 3.0, Color("#86efac"))
			_bark("guide_party_win" if bool(d["last"]) else "guide_celebrate")
		"finale":
			_sfx("victory")
			_confetti(220, W * 0.5, 5.0)
			_show_banner("YOU DID IT!\nFinal score %d - press R" % score, 60.0, Color("#fde047"))
			_bark("guide_party_win")
		"retry":
			_show_banner("OUT OF LIVES\nRetrying the stage...", 2.0, Color("#fb7185"))

# ---------------- geometry helpers ----------------
func _solid_point(lane: int, x: float) -> bool:
	var segs: Array = seg_floor if lane == 0 else seg_ceil
	for s in segs:
		if x >= float(s[0]) and x <= float(s[1]):
			return true
	for lv in links:
		var L: Link = lv
		if L.kind == "bridge" and L.lane == lane and L.open and x >= L.x0 and x <= L.x1:
			return true
	return false

func _fully_solid(lane: int, a: float, b: float) -> bool:
	return _solid_point(lane, a) and _solid_point(lane, (a + b) * 0.5) and _solid_point(lane, b)

func _near_hazard(lane: int, x: float) -> bool:
	for lv in lasers:
		var l: Laser = lv
		if l.lane == lane and absf(l.x - x) < 1.4:
			return true
	for sv in springs:
		var s: Spring = sv
		if s.lane == lane and absf(s.x - x) < 1.0:
			return true
	for lv in links:
		var L: Link = lv
		if L.kind == "gate" and absf(L.gx - x) < 1.2:
			return true
	return false

# ---------------- player logic ----------------
func _die(p: Pl, why: String) -> void:
	if p.dead or p.invuln > 0.0:
		return
	p.dead = true
	p.dead_t = pf("respawn_delay", 0.9)
	deaths += 1
	combo = 0
	combo_t = 0.0
	lives -= 1
	_ev("death", {"i": p.i, "why": why, "x": p.x, "y": p.cy})
	if lives <= 0 and phase == "play":
		phase = "retry"
		phase_t = 0.0
		_ev("retry", {})

func _respawn(p: Pl) -> void:
	var rx: float = p.spawn_x
	var rg: int = p.spawn_g
	if p.safe.size() > 0:
		var rec: Vector2 = p.safe[maxi(0, p.safe.size() - 4)]
		rx = rec.x
		rg = int(rec.y)
	p.x = rx
	p.g = rg
	p.cy = HH if rg == 1 else H - HH
	p.vx = 0.0
	p.vy = 0.0
	p.grounded = true
	p.dead = false
	p.invuln = pf("invuln", 1.2)
	p.coyote = 0.0
	p.flip_buf = 0.0
	p.spring_cd = 0.3
	p.body.up_direction = Vector3(0, float(p.g), 0)
	p.body.velocity = Vector3.ZERO
	p.body.position = Vector3(p.x, p.cy, 0.0)
	if p.safe.size() > 3:
		p.safe = p.safe.slice(0, p.safe.size() - 3)
	else:
		p.safe = []
	_ev("respawn", {"i": p.i, "x": p.x, "g": p.g})

func _update_player(p: Pl, ax_in: float, flip_in: bool, dt: float) -> void:
	if p.dead:
		p.dead_t -= dt
		if p.dead_t <= 0.0:
			_respawn(p)
		return
	var playing: bool = phase == "play"
	var ax: float = clampf(ax_in, -1.0, 1.0) if playing else 0.0
	p.invuln = maxf(0.0, p.invuln - dt)
	p.spring_cd = maxf(0.0, p.spring_cd - dt)
	p.coyote = pf("coyote", 0.1) if p.grounded else maxf(0.0, p.coyote - dt)
	p.flip_buf = maxf(0.0, p.flip_buf - dt)
	if flip_in and playing:
		p.flip_buf = pf("flip_buffer", 0.14)
	if p.flip_buf > 0.0 and (p.grounded or p.coyote > 0.0):
		p.g = -p.g
		p.grounded = false
		p.coyote = 0.0
		p.flip_buf = 0.0
		p.vy = -float(p.g) * pf("flip_kick", 3.0)
		p.body.up_direction = Vector3(0, float(p.g), 0)
		_ev("flip", {"i": p.i, "x": p.x, "y": p.cy, "g": p.g})
	var acc: float = pf("accel", 48.0) if p.grounded else pf("air_accel", 26.0)
	var speed: float = pf("speed", 6.0)
	p.vx += clampf(ax * speed - p.vx, -acc * dt, acc * dt)
	if ax != 0.0:
		p.facing = 1 if ax > 0.0 else -1
	var lane: int = 0 if p.g == 1 else 1
	# gravity along -g
	if p.grounded:
		p.vy = -float(p.g) * 2.0
	else:
		p.vy -= float(p.g) * pf("gravity", 38.0) * dt
	p.body.velocity = Vector3(p.vx, p.vy, 0.0)
	p.body.move_and_slide()
	p.x = p.body.position.x
	p.cy = p.body.position.y
	p.vx = p.body.velocity.x
	var was_grounded: bool = p.grounded
	p.grounded = p.body.is_on_floor()
	if p.grounded:
		var imp: float = absf(p.vy)
		p.vy = 0.0
		if not was_grounded:
			_ev("land", {"i": p.i, "x": p.x, "y": 0.0 if p.g == 1 else H, "g": p.g, "impact": imp})
	else:
		p.vy = p.body.velocity.y
	if p.cy < -3.6 or p.cy > H + 3.6:
		_die(p, "fall")
	# springs
	if p.grounded and p.spring_cd <= 0.0:
		for sv in springs:
			var sp: Spring = sv
			if sp.lane == lane and absf(p.x - sp.x) < 0.55:
				p.vy = float(p.g) * pf("spring_v", 14.0)
				p.grounded = false
				p.spring_cd = 0.35
				p.coyote = 0.0
				sp.pulse = 1.0
				_ev("spring", {"i": p.i, "x": sp.x, "g": p.g})
	# lasers
	if not p.dead:
		for lv in lasers:
			var ls: Laser = lv
			var y0: float = 0.0 if ls.lane == 0 else H - ls.h
			var y1: float = ls.h if ls.lane == 0 else H
			if absf(p.x - ls.x) < 0.12 + HW - 0.05 and p.cy + HH > y0 and p.cy - HH < y1:
				ls.flash = 1.0
				_die(p, "zap")
				break
	# pads
	p.pressing = -1
	if p.grounded and not p.dead:
		for pdv in pads:
			var pd: Pad = pdv
			if pd.lane == lane and absf(p.x - pd.x) < pf("pad_radius", 0.7):
				p.pressing = pd.idx
				break
	# safe records
	if p.grounded and not p.dead:
		p.safe_t -= dt
		if p.safe_t <= 0.0:
			p.safe_t = 0.3
			if not _near_hazard(lane, p.x) and _fully_solid(lane, p.x - 0.5, p.x + 0.5):
				p.safe.append(Vector2(p.x, float(p.g)))
				if p.safe.size() > 12:
					p.safe.pop_front()
	p.in_exit = p.grounded and not p.dead and p.x >= exit_x
	if p.dead:
		p.body.velocity = Vector3.ZERO

func _add_score(v: int, _why: String) -> void:
	score += v

func _collect(p: Pl) -> void:
	var list: Array = coins.duplicate()
	if chest != null:
		list.append(chest)
	for cv in list:
		var c: Pick = cv
		if c.taken:
			continue
		if absf(p.x - c.x) < 0.75 and absf(p.cy - c.y) < 1.15:
			c.taken = true
			if c.node != null:
				c.node.visible = false
			if c.kind == "chest":
				_add_score(int(pf("chest_value", 500.0)), "chest")
				_ev("chest", {"i": p.i, "x": c.x, "y": c.y})
			else:
				combo = mini(int(pf("combo_max", 8.0)), combo + 1)
				combo_t = pf("combo_window", 3.0)
				max_combo = maxi(max_combo, combo)
				_add_score(int(pf("coin_value", 100.0)) * combo, "coin")
				_ev("coin", {"i": p.i, "x": c.x, "y": c.y, "combo": combo})

# ---------------- main physics step ----------------
func _physics_process(delta: float) -> void:
	var dt: float = minf(delta, 1.0 / 20.0)
	if stages.is_empty():
		return
	sim_t += dt
	phase_t += dt
	var playing: bool = phase == "play"
	if playing:
		stage_t += dt
	if combo_t > 0.0:
		combo_t -= dt
		if combo_t <= 0.0:
			combo = 0
	# links
	for pdv in pads:
		var pd0: Pad = pdv
		pd0.pressed = false
	for n in range(2):
		var pr: int = (pl[n] as Pl).pressing
		if pr >= 0:
			(pads[pr] as Pad).pressed = true
	for lv in links:
		var L: Link = lv
		var was: bool = L.open
		if L.a.pressed or L.b.pressed:
			L.hold_t = pf("pad_grace", 0.35)
		else:
			L.hold_t = maxf(0.0, L.hold_t - dt)
		L.open = L.hold_t > 0.0
		L.open_amt += ((1.0 if L.open else 0.0) - L.open_amt) * minf(1.0, dt * 10.0)
		L.a.glow += ((1.0 if L.a.pressed else 0.0) - L.a.glow) * minf(1.0, dt * 14.0)
		L.b.glow += ((1.0 if L.b.pressed else 0.0) - L.b.glow) * minf(1.0, dt * 14.0)
		if L.kind == "gate" and L.wall_shape != null:
			L.wall_shape.disabled = L.open
		if L.kind == "bridge" and L.bridge_shape != null:
			L.bridge_shape.disabled = not L.open
		if L.open and not was:
			_ev("link_open", {"k": L.k, "kind": L.kind, "x": L.gx})
		if not L.open and was:
			_ev("link_close", {"k": L.k, "kind": L.kind, "x": L.gx})
	for sv in springs:
		var s: Spring = sv
		s.pulse = maxf(0.0, s.pulse - dt * 3.0)
	for lv in lasers:
		var l: Laser = lv
		l.flash = maxf(0.0, l.flash - dt * 4.0)
	# inputs
	var inp: Array = _gather_input(dt)
	for i in range(2):
		var cmd: Array = inp[i]
		_update_player(pl[i], float(cmd[0]), bool(cmd[1]), dt)
	if playing:
		for j in range(2):
			if not (pl[j] as Pl).dead:
				_collect(pl[j])
		for q in range(links.size()):
			var LK: Link = links[q]
			for m in range(2):
				var pm: Pl = pl[m]
				if not bool(LK.passed[m]) and not pm.dead and pm.x > LK.x1 + 0.05 and pm.cy > -2.0 and pm.cy < H + 2.0:
					LK.passed[m] = true
					if LK.open:
						_add_score(int(pf("relay_value", 400.0) / 4.0), "cross")
						_ev("cross", {"i": m, "k": q, "x": LK.gx})
			if not LK.done and bool(LK.passed[0]) and bool(LK.passed[1]):
				LK.done = true
				relays += 1
				_add_score(int(pf("relay_value", 400.0)), "relay")
				combo = mini(int(pf("combo_max", 8.0)), combo + 2)
				combo_t = pf("combo_window", 3.0)
				max_combo = maxi(max_combo, combo)
				_ev("relay", {"k": q, "x": LK.gx})
		if (pl[0] as Pl).in_exit and (pl[1] as Pl).in_exit:
			exit_t += dt
		else:
			exit_t = 0.0
		if exit_t >= pf("exit_hold", 0.5):
			var par: float = float(st.get("par", 60))
			var tb: int = maxi(0, int(round((par - stage_t) * pf("time_bonus_per_s", 10.0))))
			var lb: int = maxi(0, lives) * int(pf("life_bonus", 100.0))
			var gain: int = int(pf("clear_value", 1000.0)) + tb + lb
			last_clear_tb = tb
			_add_score(gain, "clear")
			phase = "clear"
			phase_t = 0.0
			_ev("stage_clear", {"stage": stage_idx, "gain": gain, "last": stage_idx >= stages.size() - 1})
			if debug_ai_both:
				print("SELFTEST stage_clear ", stage_idx + 1, " time=", snappedf(stage_t, 0.1), " deaths=", deaths, " score=", score)
	elif phase == "clear":
		var last_stage: bool = stage_idx >= stages.size() - 1
		if last_stage:
			if phase_t > 2.4:
				phase = "finale"
				phase_t = 0.0
				_ev("finale", {"score": score})
				if debug_ai_both:
					print("SELFTEST finale score=", score)
		elif phase_t > 3.0:
			_load_stage(stage_idx + 1)
	elif phase == "retry":
		if phase_t > 2.0:
			score = stage_score0
			combo = 0
			_load_stage(stage_idx)

# ---------------- input ----------------
func _gather_input(dt: float) -> Array:
	var ax0: float = 0.0
	var ax1: float = 0.0
	var fl0: bool = false
	var fl1: bool = false
	# keyboard
	if Input.is_physical_key_pressed(KEY_D):
		ax0 += 1.0
	if Input.is_physical_key_pressed(KEY_A):
		ax0 -= 1.0
	if InputMap.has_action("move_left") and InputMap.has_action("move_right"):
		var bot_ax: float = Input.get_axis("move_left", "move_right")
		if absf(bot_ax) > 0.2 and ax0 == 0.0 and not (Input.is_physical_key_pressed(KEY_LEFT) or Input.is_physical_key_pressed(KEY_RIGHT)):
			ax0 = bot_ax
	if InputMap.has_action("move_forward") and Input.is_action_pressed("move_forward") and not Input.is_physical_key_pressed(KEY_W) and not Input.is_physical_key_pressed(KEY_UP):
		ax0 = 1.0
	if Input.is_physical_key_pressed(KEY_RIGHT):
		ax1 += 1.0
	if Input.is_physical_key_pressed(KEY_LEFT):
		ax1 -= 1.0
	var k0: bool = Input.is_physical_key_pressed(KEY_SPACE)
	var k1: bool = Input.is_physical_key_pressed(KEY_ENTER) or Input.is_physical_key_pressed(KEY_KP_ENTER)
	var p0: Pl = pl[0]
	var p1: Pl = pl[1]
	if k0 and not p0.key_prev_flip:
		fl0 = true
	if k1 and not p1.key_prev_flip:
		fl1 = true
	p0.key_prev_flip = k0
	p1.key_prev_flip = k1
	if ax1 != 0.0 or k1:
		human2_seen = true
	# joypads
	var pads_c: Array = Input.get_connected_joypads()
	for idx in range(mini(2, pads_c.size())):
		var jid: int = int(pads_c[idx])
		var jx: float = Input.get_joy_axis(jid, JOY_AXIS_LEFT_X)
		if absf(jx) < 0.2:
			jx = 0.0
		if Input.is_joy_button_pressed(jid, JOY_BUTTON_DPAD_LEFT):
			jx = -1.0
		if Input.is_joy_button_pressed(jid, JOY_BUTTON_DPAD_RIGHT):
			jx = 1.0
		var a: bool = Input.is_joy_button_pressed(jid, JOY_BUTTON_A)
		if idx == 0:
			if jx != 0.0:
				ax0 = jx
			if a and not bool(pad_prev[0]):
				fl0 = true
			pad_prev[0] = a
		else:
			if jx != 0.0:
				ax1 = jx
				human2_seen = true
			if a and not bool(pad_prev[1]):
				fl1 = true
				human2_seen = true
			pad_prev[1] = a
	if human2_seen and ai_on and not debug_ai_both:
		ai_on = false
	if debug_ai_both:
		var c0: Array = _ai_step(0, dt)
		ax0 = float(c0[0])
		fl0 = bool(c0[1])
	if ai_on or debug_ai_both:
		var c1: Array = _ai_step(1, dt)
		ax1 = float(c1[0])
		fl1 = bool(c1[1])
	return [[ax0, fl0], [ax1, fl1]]

func _unhandled_key_input(event: InputEvent) -> void:
	if event is InputEventKey:
		var ke: InputEventKey = event
		if ke.pressed and not ke.echo:
			if ke.physical_keycode == KEY_R:
				_reset_run()
			elif ke.physical_keycode == KEY_H:
				ai_on = not ai_on
				human2_seen = not ai_on

# ---------------- AI partner (grid planner) ----------------
func _standable(lane: int, ci: int) -> bool:
	if ci < 0 or ci >= NC:
		return false
	var x: float = (float(ci) + 0.5) * CELL
	if not _fully_solid(lane, x - 0.35, x + 0.35):
		return false
	for lv in lasers:
		var l: Laser = lv
		if l.lane == lane and absf(l.x - x) < 1.1:
			return false
	for sv in springs:
		var s: Spring = sv
		if s.lane == lane and absf(s.x - x) < 0.85:
			return false
	for lv in links:
		var L: Link = lv
		if L.kind == "gate" and not L.open and absf(L.gx - x) < 1.0:
			return false
	return true

func _coin_near(lane: int, x: float) -> bool:
	for cv in coins:
		var c: Pick = cv
		if not c.taken and c.lane == lane and absf(c.x - x) < 0.5:
			return true
	return false

func _blocked_between(lane: int, xa: float, xb: float) -> bool:
	var lo: float = minf(xa, xb)
	var hi: float = maxf(xa, xb)
	for lv in lasers:
		var l: Laser = lv
		if l.lane == lane and not l.low and l.x > lo - 0.3 and l.x < hi + 0.3:
			return true
	for lv in links:
		var L: Link = lv
		if L.kind == "gate" and not L.open and L.gx > lo - 0.4 and L.gx < hi + 0.4:
			return true
	return false

func _relax(u: int, v: int, cost: float, kind: String) -> void:
	if dist[u] + cost < dist[v]:
		dist[v] = dist[u] + cost
		prev_n[v] = u
		kind_n[v] = kind

func _dijkstra(start: int) -> void:
	st_ok.resize(NN)
	dist.resize(NN)
	prev_n.resize(NN)
	kind_n.resize(NN)
	done_n.resize(NN)
	for ln in range(2):
		for ci in range(NC):
			st_ok[ln * NC + ci] = 1 if _standable(ln, ci) else 0
	for q in range(NN):
		dist[q] = 1e9
		prev_n[q] = -1
		kind_n[q] = ""
		done_n[q] = 0
	dist[start] = 0.0
	while true:
		var u: int = -1
		var best: float = 1e9
		for w in range(NN):
			if done_n[w] == 0 and dist[w] < best:
				best = dist[w]
				u = w
		if u < 0:
			break
		done_n[u] = 1
		var lane: int = 1 if u >= NC else 0
		var c: int = u - lane * NC
		for d: int in [-1, 1]:
			var c2: int = c + d
			if c2 < 0 or c2 >= NC:
				continue
			if st_ok[lane * NC + c2] == 1:
				_relax(u, lane * NC + c2, 0.45 if _coin_near(lane, (float(c2) + 0.5) * CELL) else 1.0, "walk")
			else:
				var x2: float = (float(c2) + 0.5) * CELL
				for sv in springs:
					var sp: Spring = sv
					if sp.lane != lane or absf(sp.x - x2) >= 0.85:
						continue
					if (sp.x - (float(c) + 0.5) * CELL) * float(d) <= 0.0:
						continue
					var tx: float = sp.x + float(d) * pf("spring_land", 4.2)
					var lc: int = int(floor(tx / CELL))
					var found: int = -1
					for off in range(4):
						if found >= 0:
							break
						if lc + off >= 0 and lc + off < NC and st_ok[lane * NC + lc + off] == 1:
							found = lc + off
						elif lc - off >= 0 and lc - off < NC and st_ok[lane * NC + lc - off] == 1:
							found = lc - off
					if found >= 0 and not _blocked_between(lane, sp.x, (float(found) + 0.5) * CELL):
						_relax(u, lane * NC + found, 3.0, "spring")
		if st_ok[(1 - lane) * NC + c] == 1:
			_relax(u, (1 - lane) * NC + c, 5.0, "flip")

func _pick_goal(gx: float, tol: float, glane: int) -> int:
	var best_n: int = -1
	var best_d: float = 1e9
	for ln in range(2):
		if glane >= 0 and glane != ln:
			continue
		for ci in range(NC):
			var x: float = (float(ci) + 0.5) * CELL
			if absf(x - gx) > tol:
				continue
			var n: int = ln * NC + ci
			var cost: float = dist[n] + absf(x - gx) * 0.3
			if cost < best_d:
				best_d = cost
				best_n = n
	return best_n if best_d < 1e8 else -1

func _goal(x: float, tol: float, lane: int, why: String, hold: bool = false, waiting: bool = false) -> Dictionary:
	return {"x": x, "tol": tol, "lane": lane, "why": why, "hold": hold, "waiting": waiting}

func _ai_goal(i: int) -> Dictionary:
	var me: Pl = pl[i]
	var ot: Pl = pl[1 - i]
	var a: AiS = ai[i]
	for lv in links:
		var L: Link = lv
		var pm: bool = me.x > L.x1 + 0.05
		var po: bool = ot.x > L.x1 + 0.05
		if pm and po:
			continue
		var on_a: bool = me.pressing == L.a.idx
		var other_on_b: bool = ot.pressing == L.b.idx
		var in_band: bool = me.x >= L.x0 and me.x <= L.x1 + 0.05
		if not pm and not po:
			var share_a: bool = on_a and ot.pressing == L.a.idx and L.starter - 1 != i
			if in_band or (L.open and (not on_a or share_a)):
				a.wait = 0.0
				return _goal(L.b.x, 0.36, L.b.lane, "cross")
			if on_a:
				return _goal(L.a.x, 0.36, L.a.lane, "hold_a", true)
			if L.starter - 1 == i or a.wait > 6.0:
				return _goal(L.a.x, 0.36, L.a.lane, "to_a")
			return _goal(L.a.x - 1.8, 0.4, -1, "wait", false, true)
		if pm and not po:
			return _goal(L.b.x, 0.36, L.b.lane, "hold_b", true)
		if on_a:
			if other_on_b:
				return _goal(L.x1 + 1.2, 0.5, -1, "release")
			return _goal(L.a.x, 0.36, L.a.lane, "hold_a2", true)
		if L.open or in_band:
			return _goal(L.x1 + 1.2, 0.5, -1, "cross2")
		return _goal(L.a.x - 1.8, 0.4, -1, "wait2", false, true)
	return _goal(exit_x + 0.9, 0.8, -1, "exit")

func _seek(dx: float, vx: float) -> float:
	var ad: float = absf(dx)
	if ad < 0.04 and absf(vx) < 0.6:
		return 0.0
	var v: float = minf(pf("speed", 6.0), sqrt(2.0 * 14.0 * maxf(0.0, ad - 0.02)))
	var want: float = (1.0 if dx > 0.0 else -1.0) * v
	return clampf((want - vx) / (pf("accel", 48.0) * 0.06), -1.0, 1.0)

func _ai_step(i: int, dt: float) -> Array:
	var me: Pl = pl[i]
	var a: AiS = ai[i]
	a.t -= dt
	if a.t > 0.0:
		return [a.ax, false]
	a.t = 0.04
	if me.dead or phase != "play":
		a.ax = 0.0
		return [0.0, false]
	if not me.grounded:
		a.ax = clampf((a.tx - me.x) * 1.5, -1.0, 1.0) if a.spring_dir != 0 else 0.0
		return [a.ax, false]
	a.spring_dir = 0
	var goal: Dictionary = _ai_goal(i)
	if bool(goal["waiting"]):
		a.wait += 0.04
	elif str(goal["why"]) != "to_a":
		a.wait = maxf(0.0, a.wait - 0.04)
	var lane: int = 0 if me.g == 1 else 1
	var c0: int = clampi(int(floor(me.x / CELL)), 0, NC - 1)
	var start_n: int = -1
	for off in range(5):
		if start_n >= 0:
			break
		var cands: Array = [c0] if off == 0 else [c0 + off, c0 - off]
		for cc in cands:
			var ci: int = int(cc)
			if ci >= 0 and ci < NC and _standable(lane, ci):
				start_n = lane * NC + ci
				break
	if start_n < 0:
		a.ax = 0.0
		return [0.0, false]
	_dijkstra(start_n)
	var gn: int = _pick_goal(float(goal["x"]), float(goal["tol"]), int(goal["lane"]))
	if gn < 0:
		a.ax = 0.0
		return [0.0, false]
	var gx: float = (float(gn % NC) + 0.5) * CELL
	if gn == start_n:
		var fx: float = float(goal["x"]) if bool(goal["hold"]) else gx
		a.ax = _seek(fx - me.x, me.vx)
		return [a.ax, false]
	var n: int = gn
	while prev_n[n] != start_n and prev_n[n] >= 0:
		n = prev_n[n]
	var nxt: int = n
	var k: String = kind_n[nxt]
	var nx: float = (float(nxt % NC) + 0.5) * CELL
	var sxc: float = (float(start_n % NC) + 0.5) * CELL
	if k == "walk":
		a.ax = clampf((nx - me.x) * 8.0, -1.0, 1.0)
		if absf(nx - me.x) < 0.05:
			a.ax = 0.3 if nx > me.x else -0.3
	elif k == "flip":
		var ddx: float = sxc - me.x
		if absf(ddx) < 0.12 and absf(me.vx) < 0.9:
			a.ax = 0.0
			return [0.0, true]
		a.ax = _seek(ddx, me.vx)
	elif k == "spring":
		var dir: int = 1 if nx > sxc else -1
		a.spring_dir = dir
		a.tx = nx
		a.ax = float(dir)
	return [a.ax, false]

func _status_text() -> String:
	if phase == "clear":
		return "BARN SAVED!" if stage_idx >= stages.size() - 1 else "STAGE CLEAR!"
	if phase == "finale":
		return "ALL STAGES CLEARED!"
	if phase == "retry":
		return "Lives out - retry stage"
	for lv in links:
		var L: Link = lv
		var p0: bool = (pl[0] as Pl).x > L.x1 + 0.05
		var p1: bool = (pl[1] as Pl).x > L.x1 + 0.05
		if p0 and p1:
			continue
		if L.open and (not p0 or not p1):
			return "Gate open - cross now!" if L.kind == "gate" else "Bridge out - cross now!"
		if p0 or p1:
			return "Hold the far pad for your partner"
		return "Stand on a glowing pad"
	return str(st.get("tip", ""))

# ---------------- visuals ----------------
func _process(delta: float) -> void:
	if stages.is_empty() or level_root == null:
		return
	var t: float = float(Time.get_ticks_msec()) / 1000.0
	# players
	for i in range(2):
		var p: Pl = pl[i]
		var feet: float = p.cy - float(p.g) * HH
		var zoff: float = 0.45 if i == 0 else -0.45
		p.vis.position = Vector3(p.x, feet, zoff)
		var want_x: float = PI if p.g == -1 else 0.0
		p.rot_x += (want_x - p.rot_x) * minf(1.0, delta * 11.0)
		p.vis.rotation.x = p.rot_x
		var want_yaw: float = (1.0 if p.facing > 0 else -1.0) * PI / 2.0
		p.yaw += (want_yaw - p.yaw) * minf(1.0, delta * 14.0)
		p.inner.rotation.y = p.yaw
		p.sx += (1.0 - p.sx) * minf(1.0, delta * 10.0)
		p.sy += (1.0 - p.sy) * minf(1.0, delta * 10.0)
		var cel: float = 0.0
		if phase == "clear" or phase == "finale":
			cel = absf(sin(t * 7.0 + float(i))) * 0.14
		p.inner.scale = Vector3(p.sx, p.sy + cel, p.sx)
		var show: bool = not p.dead
		if p.invuln > 0.0 and not p.dead:
			show = int(t * 18.0) % 2 == 0 or p.invuln > pf("invuln", 1.2) - 0.15
		p.vis.visible = show
		p.tag.visible = not p.dead
		p.tag.position = Vector3(p.x, p.cy + float(p.g) * (HH + 0.62), zoff + 0.3)
		p.tag.text = "P1" if i == 0 else ("P2 AI" if ai_on else "P2")
		var spd: float = absf(p.vx)
		if p.anim != null:
			if not p.grounded:
				_play_anim(p.anim, ["jump"], true)
			elif spd > 3.4:
				var an: String = _play_anim(p.anim, ["run", "walk"], true)
				if an != "":
					p.anim.speed_scale = maxf(0.6, spd / 4.2)
			elif spd > 0.5:
				_play_anim(p.anim, ["walk"], true)
				p.anim.speed_scale = 1.0
			else:
				_play_anim(p.anim, ["idle"], true)
				p.anim.speed_scale = 1.0
		p.dust_t -= delta
		if p.grounded and spd > 3.0 and p.dust_t <= 0.0:
			p.dust_t = 0.12
			_burst(Vector3(p.x, feet + (0.06 if p.g == 1 else -0.06), zoff), Color("#d9c7a3"), 3, 1.2, 0.35)
	# level visuals
	for lv in links:
		var L: Link = lv
		if L.field != null:
			L.field.visible = L.open_amt < 0.98
			L.field.scale.y = maxf(0.001, 1.0 - L.open_amt)
		if L.bridge_node != null:
			L.bridge_node.scale.x = maxf(0.001, minf(1.0, L.open_amt * 1.05))
			L.bridge_node.visible = L.open_amt > 0.02
		for pd in [L.a, L.b]:
			var pad: Pad = pd
			if pad.plate != null:
				pad.plate.position.y = 0.2 - pad.glow * 0.08
				var bm: StandardMaterial3D = pad.beam.material_override as StandardMaterial3D
				bm.albedo_color.a = pad.glow * 0.5
	for sv in springs:
		var s: Spring = sv
		if s.node != null:
			s.node.scale = Vector3(1.0 + s.pulse * 0.12, 1.0 - s.pulse * 0.25, 1.0 + s.pulse * 0.12)
	var all_picks: Array = coins.duplicate()
	if chest != null:
		all_picks.append(chest)
	for pv in all_picks:
		var c: Pick = pv
		if c.node == null or c.taken:
			continue
		if c.kind == "coin":
			c.node.rotation.y = t * 3.0 + c.x
			c.node.position.y = c.base_y + sin(t * 3.0 + c.x * 1.7) * 0.1
	for i in range(lanterns.size()):
		(lanterns[i] as Node3D).rotation.z = sin(t * 1.1 + float(i) * 1.7) * 0.07
	# popups
	for d in popups:
		var life: float = float(d["life"])
		if life > 0.0:
			life -= delta
			var n: Label3D = d["n"]
			n.position.y += float(d["vy"]) * delta
			d["vy"] = float(d["vy"]) * 0.96
			d["life"] = life
			var col: Color = n.modulate
			col.a = minf(1.0, life * 2.2)
			n.modulate = col
			if life <= 0.0:
				n.visible = false
	# banner
	if banner_t > 0.0:
		banner_t -= delta
		if banner_t <= 0.0:
			banner.visible = false
	# camera
	shake = maxf(0.0, shake - delta * 1.4)
	var mx: float = ((pl[0] as Pl).x + (pl[1] as Pl).x) * 0.5
	var base := Vector3(W * 0.5 + (mx - W * 0.5) * 0.06 + sin(t * 0.35) * 0.18, 4.5 + sin(t * 0.5) * 0.1, 27.5)
	base += Vector3(randf_range(-1.0, 1.0) * shake * 0.8, randf_range(-1.0, 1.0) * shake * 0.6, 0.0)
	cam.position = base
	cam.look_at(Vector3(W * 0.5 + (mx - W * 0.5) * 0.1, 3.9, 0.0))
	_update_hud()
`;

function resolve(recipe) {
  const r = recipe || {};
  const rp = (r.params && typeof r.params === 'object') ? r.params : {};
  const params = Object.assign({}, DEFAULT_PARAMS, rp);
  if (!Array.isArray(params.stages) || params.stages.length === 0) params.stages = DEFAULT_PARAMS.stages;
  const theme = Object.assign({}, DEFAULT_THEME, r.theme || {});
  const assets = Array.isArray(r.pantry_assets) && r.pantry_assets.length ? r.pantry_assets : DEFAULT_ASSETS;
  const known = DEFAULT_ASSETS;
  return {
    id: r.id || 'gravity_flip_relay',
    genre: r.genre || 'gravity_flip_relay',
    title: String(r.title || 'Upside-Down Barn Relay').replace(/[<>&"]/g, ''),
    params: params,
    theme: theme,
    assets: assets.filter(function (a) { return known.indexOf(a) >= 0; }),
  };
}

function jsonForScript(v) {
  return JSON.stringify(v).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}

export function buildPassport(recipe) {
  const r = resolve(recipe);
  return {
    schema: 'wishsmith.passport_hook/1',
    game_id: r.id,
    genre: r.genre,
    mode: 'dual_loop_realtime',
    ws_port_default: 47812,
    telemetry_hz: 2,
    reflex_hz: 60,
    allowed_actions: ['move_vector', 'primary_action', 'p2_action', 'reset', 'p1_flip_gravity', 'p2_flip_gravity', 'toggle_ai_partner'],
    rollback_supported: false,
  };
}

export function buildWeb(recipe) {
  const r = resolve(recipe);
  const title = r.title;
  const html = [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<meta name="wishsmith-kid-safe" content="true">',
    '<link rel="icon" href="data:,">',
    '<title>' + title + '</title>',
    '<style>',
    '* { box-sizing: border-box; margin: 0; padding: 0; }',
    'html, body { width: 100%; height: 100%; overflow: hidden; background: #120a05; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; color: #fff7ed; }',
    'body { display: flex; align-items: center; justify-content: center; }',
    '#stage { position: relative; flex: none; width: 1280px; height: 720px; overflow: hidden; background: #120a05; }',
    '#game-canvas { position: absolute; left: 0; top: 0; width: 1280px; height: 720px; display: block; }',
    '[data-hud] { position: absolute; z-index: 5; background: rgba(28,14,6,0.84); border: 2px solid rgba(251,191,36,0.75); border-radius: 12px; overflow: hidden; white-space: nowrap; pointer-events: none; text-overflow: clip; }',
    '#hud-tl { left: 16px; top: 12px; width: 360px; height: 64px; padding: 6px 14px; }',
    '#sub-box { left: 392px; top: 12px; width: 496px; height: 64px; padding: 0 14px; display: flex; align-items: center; justify-content: center; font-size: 19px; color: #fde68a; border-color: rgba(125,211,252,0.8); text-align: center; }',
    '#score-box { right: 16px; top: 12px; width: 376px; height: 64px; padding: 6px 14px; text-align: right; border-color: rgba(250,204,21,0.9); }',
    '#hint-box { left: 180px; right: 196px; bottom: 10px; height: 34px; padding: 0 14px; display: flex; align-items: center; justify-content: center; font-size: 13px; color: #fed7aa; background: rgba(28,14,6,0.8); border-radius: 10px; border-width: 1px; }',
    '.t { display: block; font-size: 19px; font-weight: 800; color: #fde047; line-height: 22px; }',
    '.s { display: block; font-size: 14px; color: #fed7aa; line-height: 18px; }',
    '</style>',
    '</head>',
    '<body>',
    '<div id="stage">',
    '<canvas id="game-canvas" width="1280" height="720"></canvas>',
    '<div id="hud-tl" data-hud="true"><b class="t">' + title + '</b><span class="s">Stage 1</span></div>',
    '<div id="sub-box" data-hud="true"><b>Flip gravity!</b></div>',
    '<div id="score-box" data-hud="true"><b class="t">SCORE 0</b><span class="s">Combo x1 | Lives 4</span></div>',
    '<div id="hint-box" data-hud="true">AI partner: ON (H) | P1: A/D + SPACE flips | P2: Left/Right + ENTER flips | R: restart</div>',
    '</div>',
    '<script>',
    'window.__WISHSMITH_PASSPORT__ = window.__WISHSMITH_PASSPORT__ || { schema: "wishsmith.passport_runtime/1", game_id: ' + jsonForScript(r.id) + ', genre: ' + jsonForScript(r.genre) + ',',
    '  getState: function () { return { score: 0, time: 0, phase: "boot", ai_helper: true }; },',
    '  sendKey: function (code, holdMs) { try { window.dispatchEvent(new KeyboardEvent("keydown", { code: code, key: code })); setTimeout(function () { window.dispatchEvent(new KeyboardEvent("keyup", { code: code, key: code })); }, holdMs || 80); } catch (e) {} } };',
    '</script>',
    '<script type="module" src="./game.js"></script>',
    '</body>',
    '</html>',
    '',
  ].join('\n');
  const js = GAME_JS_SRC
    .split('__PARAMS__').join(jsonForScript(r.params))
    .split('__THEME__').join(jsonForScript(r.theme))
    .split('__GAME_ID__').join(jsonForScript(r.id))
    .split('__GENRE__').join(jsonForScript(r.genre))
    .split('__ASSETS__').join(jsonForScript(r.assets))
    .split('//__SIM_CORE__').join(SIM_CORE);
  return { html, js };
}

export function buildGodot(recipe) {
  const r = resolve(recipe);
  const mainGd = MAIN_GD_SRC
    .split('__PARAMS_JSON__').join(JSON.stringify(r.params))
    .split('__THEME_SKY__').join(String(r.theme.sky))
    .split('__THEME_GROUND__').join(String(r.theme.ground))
    .split('__THEME_ACCENT__').join(String(r.theme.accent))
    .split('__GAME_TITLE__').join(r.title);
  return { mainGd };
}
