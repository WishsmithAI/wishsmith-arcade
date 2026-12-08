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

  const CFG = {"id":"emerald_temple_breakout","title":"Emerald Temple Breakout","theme":{"bg":"#064e3b","paddle":"#4ade80"}};
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const scoreBox = document.getElementById('score-box');
  const subBox = document.getElementById('sub-box');
  const W = 1280, H = 720;
  const COLORS = ['#ef4444', '#f97316', '#facc15', '#4ade80', '#38bdf8'];

  let paddle, ball, bricks, score, lives, combo, flashAlpha = 0, flashColor = '#fde047', prevPadBtn = false, keys = new Set();

  function pollGamepad() {
    const out = { ax: 0, ay: 0, up: false, down: false, left: false, right: false, action: false, justPressed: false };
    try {
      const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : null;
      const gp = pads ? Array.from(pads).find((p) => p && p.connected) : null;
      if (gp) {
        const rawX = gp.axes && gp.axes.length > 0 ? gp.axes[0] : 0;
        const rawY = gp.axes && gp.axes.length > 1 ? gp.axes[1] : 0;
        out.ax = Math.abs(rawX) > 0.22 ? rawX : 0;
        out.ay = Math.abs(rawY) > 0.22 ? rawY : 0;
        out.up = Boolean(gp.buttons?.[12]?.pressed);
        out.down = Boolean(gp.buttons?.[13]?.pressed);
        out.left = Boolean(gp.buttons?.[14]?.pressed);
        out.right = Boolean(gp.buttons?.[15]?.pressed);
        out.action = Boolean(gp.buttons?.[0]?.pressed || gp.buttons?.[1]?.pressed);
      }
    } catch {}
    out.justPressed = out.action && !prevPadBtn;
    prevPadBtn = out.action;
    return out;
  }

  function reset() {
    paddle = { x: 560, y: 630, w: 160, h: 18 };
    ball = { x: 640, y: 605, vx: 260, vy: -380, r: 11 };
    bricks = [];
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 11; c++) {
        bricks.push({ x: 115 + c * 96, y: 110 + r * 36, w: 88, h: 26, alive: true, color: COLORS[r] });
      }
    }
    score = 0; lives = 3; combo = 0; flashAlpha = 0;
    updateHud();
  }

  function updateHud() {
    const left = bricks.filter((b) => b.alive).length;
    scoreBox.textContent = 'Score: ' + score + ' · Lives: ' + lives;
    subBox.textContent = left === 0 ? 'BOARD CLEARED! Press R to Replay' : (lives <= 0 ? 'GAME OVER! Press R' : left + ' Bricks Remaining');
  }

  window.addEventListener('keydown', (e) => {
    WS_SFX.unlock();
    keys.add(e.code);
    if (e.code === 'KeyR') reset();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));

  function step(dt) {
    const gp = pollGamepad();
    if (gp.justPressed) WS_SFX.unlock();
    if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 1.5);
    if (lives <= 0 || bricks.every((b) => !b.alive)) return;

    let moveX = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA') || gp.left) moveX -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD') || gp.right) moveX += 1;
    if (moveX === 0 && gp.ax) moveX = gp.ax;
    if (moveX !== 0) paddle.x = Math.max(40, Math.min(W - 40 - paddle.w, paddle.x + moveX * 560 * dt));

    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    if (ball.x - ball.r < 30) { ball.x = 30 + ball.r; ball.vx = Math.abs(ball.vx); WS_SFX.play('bank'); }
    if (ball.x + ball.r > W - 30) { ball.x = W - 30 - ball.r; ball.vx = -Math.abs(ball.vx); WS_SFX.play('bank'); }
    if (ball.y - ball.r < 75) { ball.y = 75 + ball.r; ball.vy = Math.abs(ball.vy); WS_SFX.play('bank'); }

    if (ball.vy > 0 && ball.y + ball.r >= paddle.y && ball.y - ball.r <= paddle.y + paddle.h && ball.x >= paddle.x && ball.x <= paddle.x + paddle.w) {
      const hitPos = (ball.x - (paddle.x + paddle.w * 0.5)) / (paddle.w * 0.5);
      ball.vx = hitPos * 460;
      ball.vy = -Math.abs(ball.vy);
      combo = 0;
      WS_SFX.play('putt');
      if (window.WS_JUICE) window.WS_JUICE.shake(2.5, 0.07);
    }

    for (const b of bricks) {
      if (!b.alive) continue;
      if (ball.x + ball.r > b.x && ball.x - ball.r < b.x + b.w && ball.y + ball.r > b.y && ball.y - ball.r < b.y + b.h) {
        b.alive = false;
        ball.vy *= -1;
        combo++;
        const pts = 50 * Math.min(4, combo);
        score += pts;
        WS_SFX.play('coin', 0.9 + Math.min(8, combo) * 0.08);
        const cleared = bricks.every((x) => !x.alive);
        if (cleared) WS_SFX.play('victory');
        flashAlpha = cleared ? 0.3 : Math.min(0.22, 0.08 + combo * 0.02);
        flashColor = cleared ? '#4ade80' : b.color;
        if (window.WS_JUICE) {
          window.WS_JUICE.shake(cleared ? 8 : Math.min(6, 2.5 + combo * 0.5), cleared ? 0.24 : 0.1);
          window.WS_JUICE.popup(b.x + b.w * 0.5, b.y, cleared ? 'BOARD CLEARED!!' : (combo > 1 ? '+' + pts + ' (' + combo + 'x!)' : '+' + pts), cleared ? '#4ade80' : '#fde047');
          window.WS_JUICE.saveBest(score);
        }
        updateHud();
        break;
      }
    }

    if (ball.y > H + 20) {
      lives--;
      combo = 0;
      WS_SFX.play('fail');
      flashAlpha = 0.28;
      flashColor = '#ef4444';
      if (window.WS_JUICE) {
        window.WS_JUICE.shake(7, 0.2);
        window.WS_JUICE.popup(paddle.x + paddle.w * 0.5, paddle.y - 26, lives <= 0 ? 'GAME OVER!' : 'BALL LOST!', '#fb7185');
        if (lives <= 0) window.WS_JUICE.saveBest(score);
      }
      ball = { x: paddle.x + paddle.w * 0.5, y: paddle.y - 24, vx: 240, vy: -380, r: 11 };
      updateHud();
    }
  }

  function draw(dt) {
    const shook = window.WS_JUICE ? window.WS_JUICE.beginFrame(ctx, dt || 0.016) : false;
    ctx.fillStyle = CFG.theme.bg || '#090d16';
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.shadowColor = 'rgba(15,23,42,0.5)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 4;
    for (const b of bricks) {
      if (!b.alive) continue;
      ctx.fillStyle = b.color;
      ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 6); ctx.fill();
    }
    ctx.fillStyle = CFG.theme.paddle || '#38bdf8';
    ctx.beginPath(); ctx.roundRect(paddle.x, paddle.y, paddle.w, paddle.h, 8); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, H * 0.36, W * 0.5, H * 0.5, W * 0.66);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(2,6,23,0.4)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
    if (flashAlpha > 0) {
      ctx.fillStyle = flashColor;
      ctx.globalAlpha = flashAlpha;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    }

    if (window.WS_JUICE) window.WS_JUICE.endFrame(ctx, dt || 0.016, shook);
  }

  let last = performance.now();
  function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; step(dt); draw(dt); requestAnimationFrame(loop); }
  reset();
  requestAnimationFrame(loop);
})();