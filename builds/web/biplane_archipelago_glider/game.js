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

  const CFG = {"id":"biplane_archipelago_glider","title":"Biplane Archipelago Glider","theme":{"sky_top":"#0369a1","sky_bot":"#fde68a"}};
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const scoreBox = document.getElementById('score-box');
  const W = 1280, H = 720;

  let glider, rings, clouds, score, combo, boostT, flashAlpha = 0, flashColor = '#fde047', prevPadBtn = false, keys = new Set();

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
    glider = { x: 240, y: 360, vy: 0 };
    rings = Array.from({ length: 5 }, (_, i) => ({ x: 520 + i * 260, y: 180 + Math.random() * 340, hit: false }));
    clouds = Array.from({ length: 8 }, (_, i) => ({ x: i * 190, y: 120 + (i % 4) * 140, r: 35 + (i % 3) * 14 }));
    score = 0; combo = 0; boostT = 0; flashAlpha = 0;
    scoreBox.textContent = 'Rings: 0 · Combo: 0x';
  }

  function triggerBoost() {
    boostT = 0.7;
    WS_SFX.play('boost');
    flashAlpha = 0.16;
    flashColor = '#38bdf8';
    if (window.WS_JUICE) {
      window.WS_JUICE.shake(4, 0.12);
      window.WS_JUICE.popup(glider.x + 20, glider.y - 24, 'THERMAL!', '#bae6fd');
    }
  }

  window.addEventListener('keydown', (e) => {
    WS_SFX.unlock();
    keys.add(e.code);
    if (e.code === 'Space') triggerBoost();
    if (e.code === 'KeyR') reset();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));

  function step(dt) {
    const gp = pollGamepad();
    if (gp.justPressed) { WS_SFX.unlock(); triggerBoost(); }
    if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 1.4);
    if (boostT > 0) boostT -= dt;
    const speed = boostT > 0 ? 460 : 285;
    const pitchUp = keys.has('ArrowUp') || keys.has('KeyW') || gp.up || gp.ay < -0.22;
    const pitchDown = keys.has('ArrowDown') || keys.has('KeyS') || gp.down || gp.ay > 0.22;
    if (pitchUp) glider.vy = Math.max(-310, glider.vy - 920 * dt);
    else if (pitchDown) glider.vy = Math.min(310, glider.vy + 920 * dt);
    else glider.vy *= Math.pow(0.88, dt * 60);
    glider.y = Math.max(95, Math.min(H - 95, glider.y + glider.vy * dt));

    for (const c of clouds) { c.x -= speed * 0.35 * dt; if (c.x < -80) c.x = W + 80; }
    for (const r of rings) {
      r.x -= speed * dt;
      if (!r.hit && Math.abs(r.x - glider.x) < 28 && Math.abs(r.y - glider.y) < 52) {
        r.hit = true;
        score++; combo++;
        WS_SFX.play('coin', 1 + Math.min(6, combo) * 0.08);
        flashAlpha = Math.min(0.26, 0.1 + combo * 0.02);
        flashColor = '#fde047';
        if (window.WS_JUICE) {
          window.WS_JUICE.shake(3 + Math.min(4, combo * 0.6), 0.12);
          window.WS_JUICE.popup(r.x, r.y - 26, combo > 1 ? 'RING ' + combo + 'x!' : '+1 RING', '#fde047');
          window.WS_JUICE.saveBest(score);
        }
        scoreBox.textContent = 'Rings: ' + score + ' · Combo: ' + combo + 'x';
      }
      if (r.x < -60) {
        if (!r.hit) combo = 0;
        r.x = W + 120;
        r.y = 160 + Math.random() * 380;
        r.hit = false;
      }
    }
  }

  function draw(dt) {
    const shook = window.WS_JUICE ? window.WS_JUICE.beginFrame(ctx, dt || 0.016) : false;
    const t = CFG.theme;
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, t.sky_top || '#0284c7');
    grad.addColorStop(1, t.sky_bot || '#bae6fd');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (const c of clouds) { ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2); ctx.fill(); }

    ctx.save();
    ctx.shadowColor = 'rgba(15,23,42,0.35)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
    for (const r of rings) {
      ctx.strokeStyle = r.hit ? '#4ade80' : '#facc15';
      ctx.lineWidth = 8;
      ctx.beginPath(); ctx.ellipse(r.x, r.y, 18, 46, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    ctx.translate(glider.x, glider.y);
    ctx.rotate(glider.vy * 0.0012);
    if (boostT > 0) {
      ctx.strokeStyle = 'rgba(253,224,71,0.75)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(-2, 0, 38, 22, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.shadowColor = 'rgba(15,23,42,0.45)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath(); ctx.moveTo(32, 0); ctx.lineTo(-24, -18); ctx.lineTo(-14, 0); ctx.lineTo(-24, 18); ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-14, -4, 24, 8);
    ctx.restore();

    const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, H * 0.36, W * 0.5, H * 0.5, W * 0.66);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(15,23,42,0.28)');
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