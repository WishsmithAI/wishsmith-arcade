// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
(() => {
  
const WS_SFX = (() => {
  let ctx = null;
  function getCtx() {
    if (!ctx && (window.AudioContext || window.webkitAudioContext)) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch {}
    }
    if (ctx && ctx.state === 'suspended') { try { ctx.resume(); } catch {} }
    return ctx;
  }
  function zzfx(v=1,r=.05,f=220,a=0,s=0,l=.1,t=0,h=1,d=0,p=0,k=0,q=0,m=0,n=0,b=0,x=0,e=0,w=1,y=0,z=0) {
    const ac = getCtx();
    if (!ac) return;
    try {
      const sr = 44100, PI2 = Math.PI * 2;
      f *= (1 + (Math.random()*2-1)*r) * PI2 / sr;
      a = a*sr + 9; s *= sr; l *= sr; e *= sr; y *= sr;
      d *= 500 * PI2 / sr / sr; p *= 500 * PI2 / sr / sr / sr;
      k *= PI2 / sr; q *= sr;
      const len = Math.min(sr * 2, (a + y + s + l + e) | 0);
      if (len <= 0) return;
      const buf = ac.createBuffer(1, len, sr);
      const data = buf.getChannelData(0);
      let c = 0, u = 0, g = 0, j = 0, o = 1, F = 0;
      for (let i = 0; i < len; i++) {
        if (++j >= 0) {
          c += f * (1 + (b ? Math.sin(i * b) * 0.2 : 0));
          f += d += p;
          if (q && ++g > q) { f += k; q = 0; }
        }
        let sample = t===0 ? Math.sin(c)
          : t===1 ? (c%PI2 < Math.PI ? 1 : -1)
          : t===2 ? 1 - 2 * ((c/PI2)%1)
          : t===3 ? (Math.random()*2-1)
          : Math.sin(c*c*0.02);
        if (n) sample = sample*(1-n) + (Math.random()*2-1)*n;
        const env = i < a ? i/a : i < a+y ? 1 - (i-a)/y*(1-w) : i < a+y+s ? w : i < len-e ? (len-e-i)/Math.max(1,l)*w : 0;
        data[i] = Math.max(-1, Math.min(1, sample * env * v * 0.35));
      }
      const src = ac.createBufferSource();
      src.buffer = buf;
      src.connect(ac.destination);
      src.start();
    } catch {}
  }
  const PRESETS = {
    putt:     () => zzfx(0.9, 0.04, 180, 0.005, 0.03, 0.09, 0, 1, -8, 0, 0, 0, 0, 0.15),
    bank:     () => zzfx(0.7, 0.05, 340, 0.002, 0.02, 0.06, 1, 1, -6),
    hole:     () => { zzfx(0.8, 0.02, 523, 0.01, 0.06, 0.12, 0); setTimeout(()=>zzfx(0.8,0.02,659,0.01,0.06,0.14,0),85); setTimeout(()=>zzfx(0.9,0.02,784,0.01,0.08,0.22,0),170); },
    jump:     () => zzfx(0.8, 0.04, 240, 0.005, 0.04, 0.11, 2, 1, 14),
    stomp:    () => zzfx(0.9, 0.04, 160, 0.004, 0.04, 0.12, 1, 1, 18, 0, 0, 0, 0, 0.2),
    coin:     (pitch=1) => zzfx(0.75, 0.02, 740*pitch, 0.004, 0.04, 0.12, 1, 1, 0, 0, 260, 0.04),
    boost:    () => zzfx(0.85, 0.05, 300, 0.01, 0.08, 0.16, 2, 1, 22),
    bump:     () => zzfx(0.85, 0.05, 130, 0.003, 0.03, 0.1, 3, 1, -10),
    countdown:() => zzfx(0.7, 0.01, 440, 0.005, 0.05, 0.08, 1),
    go:       () => zzfx(0.9, 0.01, 880, 0.005, 0.08, 0.18, 1),
    fail:     () => zzfx(0.75, 0.04, 210, 0.01, 0.06, 0.22, 2, 1, -12),
    victory:  () => { [523,659,784,1046].forEach((hz,i)=>setTimeout(()=>zzfx(0.85,0.02,hz,0.01,0.07,0.18,1),i*95)); },
  };
  return { play: (name, arg) => { if (PRESETS[name]) PRESETS[name](arg); }, unlock: getCtx };
})();

  const CFG = {"id":"autumn_orchard_maze","title":"Autumn Orchard Hedge Maze","theme":{"bg":"#451a03","wall":"#d97706","floor":"#1c1917"},"grid":["###############","#P....#K.....E#","#.###.#.#####.#","#.#...#.....#.#","#.#.#####.#.#.#","#...#..K..#...#","###.#.###.#.###","#K..#.....#...#","###############"]};
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const scoreBox = document.getElementById('score-box');
  const subBox = document.getElementById('sub-box');
  const W = 1280, H = 720;
  const ROWS = CFG.grid.length, COLS = CFG.grid[0].length;
  const TILE = 54;
  const OX = Math.floor((W - COLS * TILE) * 0.5);
  const OY = Math.floor((H - ROWS * TILE) * 0.5) + 12;

  let player, mazeKeys, exitCell, crumbs, won, keys = new Set();

  function reset() {
    mazeKeys = [];
    crumbs = [];
    won = false;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const ch = CFG.grid[r][c];
        if (ch === 'P') player = { x: OX + c * TILE + TILE*0.5, y: OY + r * TILE + TILE*0.5, r: 15 };
        if (ch === 'K') mazeKeys.push({ x: OX + c * TILE + TILE*0.5, y: OY + r * TILE + TILE*0.5, taken: false });
        if (ch === 'E') exitCell = { x: OX + c * TILE + TILE*0.5, y: OY + r * TILE + TILE*0.5 };
      }
    }
    updateHud();
  }

  function updateHud() {
    const got = mazeKeys.filter((k) => k.taken).length;
    scoreBox.textContent = 'Keys: ' + got + ' / ' + mazeKeys.length;
    subBox.textContent = won ? 'MAZE ESCAPED! Press R to Replay' : (got >= mazeKeys.length ? 'EXIT UNLOCKED! Head to the Golden Gate!' : 'Collect all Gold Keys to unlock the Exit!');
  }

  function isWall(px, py) {
    const c = Math.floor((px - OX) / TILE);
    const r = Math.floor((py - OY) / TILE);
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return true;
    return CFG.grid[r][c] === '#';
  }

  function canMove(nx, ny) {
    const rad = player.r;
    return !isWall(nx - rad, ny - rad) && !isWall(nx + rad, ny - rad) && !isWall(nx - rad, ny + rad) && !isWall(nx + rad, ny + rad);
  }

  window.addEventListener('keydown', (e) => {
    WS_SFX.unlock();
    keys.add(e.code);
    if (e.code === 'KeyR') reset();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));

  function step(dt) {
    if (won) return;
    let dx = 0, dy = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) dx -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) dx += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW')) dy -= 1;
    if (keys.has('ArrowDown') || keys.has('KeyS')) dy += 1;
    const len = Math.hypot(dx, dy);
    if (len > 0) {
      const sp = 235;
      const nx = player.x + (dx / len) * sp * dt;
      const ny = player.y + (dy / len) * sp * dt;
      if (canMove(nx, player.y)) player.x = nx;
      if (canMove(player.x, ny)) player.y = ny;
      if (crumbs.length === 0 || Math.hypot(crumbs[crumbs.length - 1][0] - player.x, crumbs[crumbs.length - 1][1] - player.y) > 28) {
        crumbs.push([player.x, player.y]);
        if (crumbs.length > 80) crumbs.shift();
      }
    }
    for (const k of mazeKeys) {
      if (!k.taken && Math.hypot(player.x - k.x, player.y - k.y) < 28) {
        k.taken = true;
        WS_SFX.play('coin', 1.25);
        updateHud();
      }
    }
    const allGot = mazeKeys.every((k) => k.taken);
    if (allGot && Math.hypot(player.x - exitCell.x, player.y - exitCell.y) < 30) {
      won = true;
      WS_SFX.play('victory');
      updateHud();
    }
  }

  function draw() {
    const t = CFG.theme;
    ctx.fillStyle = t.bg || '#0f172a';
    ctx.fillRect(0, 0, W, H);
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const x = OX + c * TILE, y = OY + r * TILE;
        if (CFG.grid[r][c] === '#') {
          ctx.fillStyle = t.wall || '#166534';
          ctx.fillRect(x, y, TILE, TILE);
          ctx.strokeStyle = 'rgba(255,255,255,0.12)';
          ctx.strokeRect(x, y, TILE, TILE);
        } else {
          ctx.fillStyle = t.floor || '#1e293b';
          ctx.fillRect(x, y, TILE, TILE);
        }
      }
    }
    ctx.fillStyle = 'rgba(56,189,248,0.45)';
    for (const cr of crumbs) { ctx.beginPath(); ctx.arc(cr[0], cr[1], 4, 0, Math.PI * 2); ctx.fill(); }

    const unlocked = mazeKeys.every((k) => k.taken);
    ctx.fillStyle = unlocked ? '#22c55e' : '#ef4444';
    ctx.beginPath(); ctx.roundRect(exitCell.x - 18, exitCell.y - 18, 36, 36, 8); ctx.fill();

    for (const k of mazeKeys) {
      if (k.taken) continue;
      ctx.fillStyle = '#facc15';
      ctx.beginPath(); ctx.arc(k.x, k.y, 12, 0, Math.PI * 2); ctx.fill();
    }

    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.arc(player.x, player.y, player.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
  }

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    step(dt);
    draw();
    requestAnimationFrame(loop);
  }
  reset();
  requestAnimationFrame(loop);
})();