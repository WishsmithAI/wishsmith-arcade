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

  const CFG = {"id":"castle_hall_bowl","title":"Royal Castle Hall Bowling","theme":{"bg":"#1e1b4b","lane":"#78350f","ball":"#facc15"}};
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const scoreBox = document.getElementById('score-box');
  const subBox = document.getElementById('sub-box');
  const W = 1280, H = 720;

  let ball, pins, frame, score, rolling, settleTimer, spin, keys = new Set();

  function setupPins() {
    pins = [];
    const rows = 4;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c <= r; c++) {
        pins.push({
          x: 640 + (c - r * 0.5) * 40,
          y: 230 - r * 34,
          vx: 0, vy: 0,
          r: 13,
          down: false,
        });
      }
    }
  }

  function resetBall() {
    ball = { x: 640, y: 610, vx: 0, vy: 0, r: 22 };
    rolling = false;
    settleTimer = 0;
  }

  function newGame() {
    frame = 1;
    score = 0;
    spin = 0;
    setupPins();
    resetBall();
    updateHud();
  }

  function updateHud() {
    const up = pins.filter((p) => !p.down).length;
    scoreBox.textContent = 'Score: ' + score + ' · Pins Up: ' + up;
    subBox.textContent = frame > 3 ? 'GAME COMPLETE! Final Score: ' + score + ' · Press R' : 'Frame ' + frame + ' / 3 · Spin: ' + (spin > 0 ? 'Right' : spin < 0 ? 'Left' : 'Straight');
  }

  function roll() {
    if (rolling || frame > 3) return;
    WS_SFX.unlock();
    rolling = true;
    ball.vx = spin * 28;
    ball.vy = -660;
    settleTimer = 2.4;
    WS_SFX.play('putt');
  }

  window.addEventListener('keydown', (e) => {
    WS_SFX.unlock();
    keys.add(e.code);
    if (e.code === 'KeyQ') { spin = Math.max(-3, spin - 1); updateHud(); }
    if (e.code === 'KeyE') { spin = Math.min(3, spin + 1); updateHud(); }
    if (e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') roll();
    if (e.code === 'KeyR') newGame();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));

  function collide(a, b, isBall) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const d = Math.hypot(dx, dy);
    const minD = a.r + b.r;
    if (d < minD && d > 0.001) {
      const nx = dx / d, ny = dy / d;
      const push = (minD - d) * 0.5;
      if (!isBall) { a.x -= nx * push; a.y -= ny * push; }
      b.x += nx * push; b.y += ny * push;
      const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
      const vn = rvx * nx + rvy * ny;
      if (vn < 0) {
        const imp = -1.65 * vn;
        b.vx += nx * imp; b.vy += ny * imp;
        if (!isBall) { a.vx -= nx * imp * 0.4; a.vy -= ny * imp * 0.4; }
        else { a.vx -= nx * imp * 0.14; a.vy -= ny * imp * 0.14; }
        if (!b.down) { b.down = true; score += 10; WS_SFX.play('bump'); updateHud(); }
      }
    }
  }

  function step(dt) {
    if (!rolling && frame <= 3) {
      if (keys.has('ArrowLeft') || keys.has('KeyA')) ball.x = Math.max(460, ball.x - 280 * dt);
      if (keys.has('ArrowRight') || keys.has('KeyD')) ball.x = Math.min(820, ball.x + 280 * dt);
      return;
    }
    if (rolling) {
      ball.vx += spin * 42 * dt;
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      if (ball.x < 455 || ball.x > 825) { ball.vx *= -0.35; ball.x = Math.max(455, Math.min(825, ball.x)); }
      for (const p of pins) collide(ball, p, true);
      for (let i = 0; i < pins.length; i++) {
        for (let j = i + 1; j < pins.length; j++) collide(pins[i], pins[j], false);
      }
      for (const p of pins) {
        p.x += p.vx * dt; p.y += p.vy * dt;
        p.vx *= Math.pow(0.92, dt * 60); p.vy *= Math.pow(0.92, dt * 60);
      }
      settleTimer -= dt;
      if (settleTimer <= 0 || ball.y < 60) {
        const downCount = pins.filter((p) => p.down).length;
        if (downCount === 10) { score += 20; WS_SFX.play('victory'); }
        frame++;
        setupPins();
        resetBall();
        updateHud();
      }
    }
  }

  function draw() {
    const t = CFG.theme;
    ctx.fillStyle = t.bg || '#1e1b4b';
    ctx.fillRect(0, 0, W, H);

    // Gutters & wooden lane
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(425, 80, 430, 590);
    ctx.fillStyle = t.lane || '#d97706';
    ctx.fillRect(445, 80, 390, 590);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    for (let x = 445; x < 835; x += 30) ctx.fillRect(x, 80, 14, 590);

    // Pins
    for (const p of pins) {
      ctx.fillStyle = p.down ? '#94a3b8' : '#ffffff';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 3; ctx.stroke();
    }

    // Aim guide
    if (!rolling && frame <= 3) {
      ctx.strokeStyle = 'rgba(254,240,138,0.7)';
      ctx.setLineDash([8, 8]);
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(ball.x, ball.y); ctx.lineTo(ball.x + spin * 30, 180); ctx.stroke();
      ctx.setLineDash([]);
    }

    // Ball
    ctx.fillStyle = t.ball || '#38bdf8';
    ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(ball.x - 5, ball.y - 6, 3, 0, Math.PI * 2); ctx.arc(ball.x + 5, ball.y - 6, 3, 0, Math.PI * 2); ctx.fill();
  }

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    step(dt);
    draw();
    requestAnimationFrame(loop);
  }
  newGame();
  requestAnimationFrame(loop);
})();