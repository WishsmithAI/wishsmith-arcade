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

  const CFG = {"id":"bakery_pantry_sokoban","title":"Cozy Bakery Crate Sokoban","theme":{"bg":"#1c1917","wall":"#78350f","floor":"#292524"},"levels":[["########","#.T..T.#","#..BB..#","#..P...#","#......#","########"],["#########","#..T.T..#","#.B.P.B.#","#...B...#","#...T...#","#########"]]};
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const scoreBox = document.getElementById('score-box');
  const subBox = document.getElementById('sub-box');
  const W = 1280, H = 720, TILE = 68;

  let lvlIdx = 0, grid = [], player = { r: 1, c: 1 }, boxes = [], targets = [], history = [], moves = 0, allDone = false;

  function loadLevel(idx) {
    lvlIdx = idx;
    grid = CFG.levels[idx];
    boxes = []; targets = []; history = []; moves = 0;
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        const ch = grid[r][c];
        if (ch === 'P') player = { r, c };
        if (ch === 'B') boxes.push({ r, c });
        if (ch === 'T') targets.push({ r, c });
      }
    }
    updateHud();
  }

  function updateHud() {
    scoreBox.textContent = 'Level ' + (lvlIdx + 1) + '/' + CFG.levels.length + ' · Moves: ' + moves;
    subBox.textContent = allDone ? 'ALL PUZZLES SOLVED! Press R to Replay' : 'Push all wooden crates onto green pads!';
  }

  function tryMove(dr, dc) {
    if (allDone) return;
    WS_SFX.unlock();
    const nr = player.r + dr, nc = player.c + dc;
    if (grid[nr][nc] === '#') return;
    const bIdx = boxes.findIndex((b) => b.r === nr && b.c === nc);
    if (bIdx >= 0) {
      const br = nr + dr, bc = nc + dc;
      if (grid[br][bc] === '#' || boxes.some((b) => b.r === br && b.c === bc)) return;
      history.push({ p: { ...player }, boxes: boxes.map((b) => ({ ...b })) });
      boxes[bIdx].r = br; boxes[bIdx].c = bc;
      WS_SFX.play('putt');
    } else {
      history.push({ p: { ...player }, boxes: boxes.map((b) => ({ ...b })) });
      WS_SFX.play('bank');
    }
    player.r = nr; player.c = nc; moves++;
    const solved = targets.every((t) => boxes.some((b) => b.r === t.r && b.c === t.c));
    if (solved) {
      WS_SFX.play('victory');
      if (lvlIdx + 1 < CFG.levels.length) loadLevel(lvlIdx + 1);
      else { allDone = true; updateHud(); }
    } else {
      updateHud();
    }
  }

  window.addEventListener('keydown', (e) => {
    if (e.code === 'ArrowUp' || e.code === 'KeyW') tryMove(-1, 0);
    if (e.code === 'ArrowDown' || e.code === 'KeyS') tryMove(1, 0);
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') tryMove(0, -1);
    if (e.code === 'ArrowRight' || e.code === 'KeyD') tryMove(0, 1);
    if (e.code === 'KeyZ' && history.length > 0) {
      const prev = history.pop();
      player = prev.p; boxes = prev.boxes; moves = Math.max(0, moves - 1); updateHud();
    }
    if (e.code === 'KeyR') { allDone = false; loadLevel(allDone ? 0 : lvlIdx); }
  });

  function draw() {
    const t = CFG.theme;
    ctx.fillStyle = t.bg || '#0f172a';
    ctx.fillRect(0, 0, W, H);
    const ox = Math.floor((W - grid[0].length * TILE) * 0.5);
    const oy = Math.floor((H - grid.length * TILE) * 0.5) + 12;

    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        const x = ox + c * TILE, y = oy + r * TILE;
        ctx.fillStyle = grid[r][c] === '#' ? (t.wall || '#475569') : (t.floor || '#1e293b');
        ctx.fillRect(x, y, TILE - 2, TILE - 2);
      }
    }
    for (const tg of targets) {
      ctx.fillStyle = '#22c55e';
      ctx.beginPath(); ctx.arc(ox + tg.c * TILE + TILE*0.5, oy + tg.r * TILE + TILE*0.5, 16, 0, Math.PI * 2); ctx.fill();
    }
    for (const b of boxes) {
      const onT = targets.some((tg) => tg.r === b.r && tg.c === b.c);
      ctx.fillStyle = onT ? '#facc15' : '#b45309';
      ctx.beginPath(); ctx.roundRect(ox + b.c * TILE + 8, oy + b.r * TILE + 8, TILE - 18, TILE - 18, 8); ctx.fill();
      ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 3; ctx.stroke();
    }
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.arc(ox + player.c * TILE + TILE*0.5, oy + player.r * TILE + TILE*0.5, 22, 0, Math.PI * 2); ctx.fill();
  }

  function loop() { draw(); requestAnimationFrame(loop); }
  loadLevel(0);
  requestAnimationFrame(loop);
})();