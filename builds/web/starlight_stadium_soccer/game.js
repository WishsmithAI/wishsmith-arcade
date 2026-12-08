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

  const CFG = {"id":"starlight_stadium_soccer","title":"Starlight Stadium Brawl","theme":{"bg":"#1e3a8a"}};
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const scoreBox = document.getElementById('score-box');
  const W = 1280, H = 720;

  let ball, players, blue = 0, red = 0, flashAlpha = 0, flashColor = '#fde047', prevPadBtn = false, keys = new Set();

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

  function kickoff() {
    ball = { x: 640, y: 375, vx: 0, vy: 0, r: 15 };
    players = [
      { x: 420, y: 375, vx: 0, vy: 0, team: 'blue', human: true, color: '#38bdf8' },
      { x: 300, y: 260, vx: 0, vy: 0, team: 'blue', human: false, color: '#60a5fa' },
      { x: 860, y: 375, vx: 0, vy: 0, team: 'red', human: false, color: '#ef4444' },
      { x: 960, y: 480, vx: 0, vy: 0, team: 'red', human: false, color: '#fb7185' },
    ];
    scoreBox.textContent = 'Blue ' + blue + ' - ' + red + ' Red';
  }

  function powerKick() {
    const p = players[0];
    const d = Math.hypot(ball.x - p.x, ball.y - p.y);
    if (d < 70) {
      const ang = Math.atan2(ball.y - p.y, ball.x - p.x);
      ball.vx = Math.cos(ang) * 620;
      ball.vy = Math.sin(ang) * 620;
      WS_SFX.play('boost');
      flashAlpha = 0.18;
      flashColor = '#38bdf8';
      if (window.WS_JUICE) {
        window.WS_JUICE.shake(5, 0.14);
        window.WS_JUICE.popup(ball.x, ball.y - 24, 'POWER KICK!', '#38bdf8');
      }
    }
  }

  window.addEventListener('keydown', (e) => {
    WS_SFX.unlock();
    keys.add(e.code);
    if (e.code === 'KeyR') { blue = 0; red = 0; flashAlpha = 0; kickoff(); }
    if (e.code === 'Space') powerKick();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));

  function step(dt) {
    const gp = pollGamepad();
    if (gp.justPressed) { WS_SFX.unlock(); powerKick(); }
    if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 1.4);

    for (const p of players) {
      let ax = 0, ay = 0;
      if (p.human) {
        if (keys.has('ArrowLeft') || keys.has('KeyA') || gp.left) ax -= 1;
        if (keys.has('ArrowRight') || keys.has('KeyD') || gp.right) ax += 1;
        if (keys.has('ArrowUp') || keys.has('KeyW') || gp.up) ay -= 1;
        if (keys.has('ArrowDown') || keys.has('KeyS') || gp.down) ay += 1;
        if (ax === 0 && gp.ax) ax = gp.ax;
        if (ay === 0 && gp.ay) ay = gp.ay;
      } else {
        ax = ball.x - p.x; ay = ball.y - p.y;
      }
      const len = Math.hypot(ax, ay);
      const sp = p.human ? 310 : 185;
      if (p.human ? len > 0.01 : len > 1) { p.x += (ax / len) * sp * dt; p.y += (ay / len) * sp * dt; }
      p.x = Math.max(130, Math.min(1150, p.x));
      p.y = Math.max(135, Math.min(615, p.y));

      const d = Math.hypot(ball.x - p.x, ball.y - p.y);
      if (d < 36 && d > 0.01) {
        const nx = (ball.x - p.x) / d, ny = (ball.y - p.y) / d;
        ball.x = p.x + nx * 36; ball.y = p.y + ny * 36;
        ball.vx = nx * 380; ball.vy = ny * 380;
        WS_SFX.play('putt');
        if (window.WS_JUICE) window.WS_JUICE.shake(2.5, 0.08);
      }
    }

    ball.x += ball.vx * dt; ball.y += ball.vy * dt;
    ball.vx *= Math.pow(0.982, dt * 60); ball.vy *= Math.pow(0.982, dt * 60);

    if (ball.y < 130 || ball.y > 620) { ball.vy *= -0.85; ball.y = Math.max(130, Math.min(620, ball.y)); WS_SFX.play('bank'); }
    if (ball.x < 120) {
      if (ball.y > 295 && ball.y < 455) {
        red++; WS_SFX.play('fail');
        flashAlpha = 0.28; flashColor = '#ef4444';
        if (window.WS_JUICE) {
          window.WS_JUICE.shake(7, 0.22);
          window.WS_JUICE.popup(150, ball.y, 'RED GOAL!', '#fb7185');
        }
        kickoff(); return;
      }
      ball.x = 120; ball.vx = Math.abs(ball.vx) * 0.85;
    }
    if (ball.x > 1160) {
      if (ball.y > 295 && ball.y < 455) {
        blue++; WS_SFX.play('victory');
        flashAlpha = 0.28; flashColor = '#fde047';
        if (window.WS_JUICE) {
          window.WS_JUICE.shake(8, 0.24);
          window.WS_JUICE.popup(1130, ball.y, 'GOAL!!', '#fde047');
          window.WS_JUICE.saveBest(blue);
        }
        kickoff(); return;
      }
      ball.x = 1160; ball.vx = -Math.abs(ball.vx) * 0.85;
    }
  }

  function draw(dt) {
    const shook = window.WS_JUICE ? window.WS_JUICE.beginFrame(ctx, dt || 0.016) : false;
    ctx.fillStyle = CFG.theme.bg || '#15803d';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 4;
    ctx.strokeRect(110, 120, 1060, 510);
    ctx.beginPath(); ctx.moveTo(640, 120); ctx.lineTo(640, 630); ctx.stroke();
    ctx.beginPath(); ctx.arc(640, 375, 72, 0, Math.PI * 2); ctx.stroke();

    // Goals
    ctx.fillStyle = 'rgba(56,189,248,0.3)'; ctx.fillRect(80, 295, 30, 160);
    ctx.fillStyle = 'rgba(239,68,68,0.3)'; ctx.fillRect(1170, 295, 30, 160);

    ctx.save();
    ctx.shadowColor = 'rgba(15,23,42,0.45)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 4;
    for (const p of players) {
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, 20, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = p.human ? '#fef08a' : '#0f172a'; ctx.lineWidth = 3; ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();

    const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, H * 0.36, W * 0.5, H * 0.5, W * 0.66);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(15,23,42,0.32)');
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
  kickoff();
  requestAnimationFrame(loop);
})();