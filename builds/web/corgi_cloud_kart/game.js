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

  const CFG = {"id":"corgi_cloud_kart","title":"Corgi Cloud Kart GP","theme":{"grass":"#38bdf8","road":"#334155","curb":"#fbbf24"},"waypoints":[[280,175],[980,175],[1100,355],[980,545],[640,485],[280,545],[175,360]],"boosts":[[630,175],[460,515],[820,515]],"laps":3};
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const subBox = document.getElementById('sub-box');
  const scoreBox = document.getElementById('score-box');
  const W = 1280, H = 720;
  const WPS = CFG.waypoints;

  let karts = [];
  let particles = [];
  let raceTime = 0;
  let finished = false;
  let flashAlpha = 0;
  let flashColor = '#fde047';
  let prevPadBtn = false;
  const keys = new Set();

  function pollGamepad() {
    const out = { ax: 0, ay: 0, up: false, down: false, left: false, right: false, action: false, justPressed: false, justReleased: false };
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
    out.justReleased = !out.action && prevPadBtn;
    prevPadBtn = out.action;
    return out;
  }

  function initRace() {
    raceTime = 0;
    finished = false;
    flashAlpha = 0;
    particles = [];
    const cols = ['#38bdf8', '#ef4444', '#facc15', '#4ade80'];
    const names = ['You', 'Turbo', 'Blaze', 'Sprout'];
    const p0 = WPS[0], p1 = WPS[1];
    const startAng = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
    karts = cols.map((color, i) => ({
      name: names[i],
      color,
      isHuman: i === 0,
      x: p0[0] - Math.cos(startAng) * (i * 28) + (i % 2 ? 18 : -18),
      y: p0[1] - Math.sin(startAng) * (i * 28) + (i % 2 ? -16 : 16),
      angle: startAng,
      speed: 0,
      wp: 1,
      lap: 1,
      driftCharge: 0,
      boostTimer: 0,
      aiSpeed: 245 + i * 16,
      progress: 0,
    }));
  }

  // Live Passport Dual-Loop hook for Session 4
  window.__WISHSMITH_PASSPORT__ = {
    getTelemetry: () => ({
      raceTime: Number(raceTime.toFixed(2)),
      finished,
      karts: karts.map((k) => ({ name: k.name, x: Math.round(k.x), y: Math.round(k.y), lap: k.lap, speed: Math.round(k.speed) })),
    }),
    triggerBoost: (idx = 0) => { if (karts[idx]) { karts[idx].boostTimer = 0.85; WS_SFX.play('boost'); } },
  };

  function spark(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 40 + Math.random() * 140;
      particles.push({ x, y, vx: Math.cos(a)*sp, vy: Math.sin(a)*sp, life: 0.38, color });
    }
  }

  function releaseDriftBoost() {
    if (karts[0] && karts[0].driftCharge > 0.45) {
      karts[0].boostTimer = 0.9;
      karts[0].driftCharge = 0;
      flashAlpha = 0.24;
      flashColor = '#fde047';
      WS_SFX.play('boost');
      spark(karts[0].x, karts[0].y, '#fde047', 16);
      if (window.WS_JUICE) {
        window.WS_JUICE.shake(5, 0.14);
        window.WS_JUICE.popup(karts[0].x, karts[0].y - 26, 'DRIFT BOOST!', '#fde047');
      }
    }
  }

  window.addEventListener('keydown', (e) => {
    WS_SFX.unlock();
    keys.add(e.code);
    if (e.code === 'KeyR') initRace();
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space' || e.code === 'ShiftLeft') {
      releaseDriftBoost();
    }
    keys.delete(e.code);
  });

  function step(dt) {
    const gp = pollGamepad();
    if (gp.justPressed) WS_SFX.unlock();
    if (gp.justReleased) releaseDriftBoost();
    if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 1.1);
    if (!finished) raceTime += dt;
    for (const k of karts) {
      if (k.boostTimer > 0) k.boostTimer -= dt;
      const targetWp = WPS[k.wp];
      const dx = targetWp[0] - k.x, dy = targetWp[1] - k.y;
      if (Math.hypot(dx, dy) < 88) {
        k.wp = (k.wp + 1) % WPS.length;
        if (k.wp === 1) {
          k.lap++;
          if (k.isHuman) {
            WS_SFX.play('coin', 1.2);
            flashAlpha = 0.22;
            flashColor = '#38bdf8';
            if (k.lap > CFG.laps) {
              finished = true;
              WS_SFX.play('victory');
              if (window.WS_JUICE) {
                window.WS_JUICE.shake(7, 0.2);
                window.WS_JUICE.popup(k.x, k.y - 34, 'FINISH!!', '#fde047');
                window.WS_JUICE.saveBest(Math.max(1, Math.round(10000 / Math.max(1, raceTime))));
              }
            } else if (window.WS_JUICE) {
              window.WS_JUICE.shake(4, 0.12);
              window.WS_JUICE.popup(k.x, k.y - 30, 'LAP ' + k.lap + '!', '#38bdf8');
            }
          }
        }
      }

      if (k.isHuman && !finished) {
        const accel = keys.has('ArrowUp') || keys.has('KeyW') || gp.up || gp.ay < -0.22;
        const brake = keys.has('ArrowDown') || keys.has('KeyS') || gp.down || gp.ay > 0.22;
        const left = keys.has('ArrowLeft') || keys.has('KeyA') || gp.left || gp.ax < -0.22;
        const right = keys.has('ArrowRight') || keys.has('KeyD') || gp.right || gp.ax > 0.22;
        const drift = keys.has('Space') || keys.has('ShiftLeft') || gp.action;
        const maxSp = k.boostTimer > 0 ? 445 : 315;
        if (accel) k.speed = Math.min(maxSp, k.speed + 360 * dt);
        else if (brake) k.speed = Math.max(-90, k.speed - 380 * dt);
        else k.speed *= Math.pow(0.96, dt * 60);

        const turnRate = drift ? 3.5 : 2.65;
        if (left) k.angle -= turnRate * dt;
        if (right) k.angle += turnRate * dt;
        if (drift && (left || right) && k.speed > 150) {
          k.driftCharge = Math.min(1.2, k.driftCharge + dt);
          if (Math.random() < 0.4) spark(k.x, k.y, k.driftCharge > 0.45 ? '#fde047' : '#38bdf8', 2);
        } else if (!drift) {
          k.driftCharge = 0;
        }
      } else {
        const desired = Math.atan2(dy, dx);
        let diff = desired - k.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        k.angle += Math.max(-3.2 * dt, Math.min(3.2 * dt, diff));
        const maxSp = k.boostTimer > 0 ? k.aiSpeed + 110 : k.aiSpeed;
        k.speed = Math.min(maxSp, k.speed + 260 * dt);
      }

      k.x += Math.cos(k.angle) * k.speed * dt;
      k.y += Math.sin(k.angle) * k.speed * dt;
      k.x = Math.max(50, Math.min(W - 50, k.x));
      k.y = Math.max(85, Math.min(H - 65, k.y));

      for (const bp of CFG.boosts) {
        if (Math.hypot(k.x - bp[0], k.y - bp[1]) < 34 && k.boostTimer <= 0.1) {
          k.boostTimer = 0.75;
          if (k.isHuman) {
            WS_SFX.play('boost');
            flashAlpha = 0.2;
            flashColor = '#fb923c';
            if (window.WS_JUICE) {
              window.WS_JUICE.shake(6, 0.18);
              window.WS_JUICE.popup(k.x, k.y - 28, 'TURBO BOOST!', '#fde047');
            }
          }
          spark(k.x, k.y, '#fb923c', 12);
        }
      }
      k.progress = k.lap * 1000 + k.wp * 100 - Math.hypot(dx, dy) * 0.1;
    }

    particles = particles.filter((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; return p.life > 0; });

    const rank = [...karts].sort((a, b) => b.progress - a.progress).findIndex((k) => k.isHuman) + 1;
    const ord = ['1st', '2nd', '3rd', '4th'][rank - 1] || '1st';
    scoreBox.textContent = ord + ' / 4 · ' + raceTime.toFixed(1) + 's';
    subBox.textContent = finished
      ? 'FINISH! Placed ' + ord + ' in ' + raceTime.toFixed(1) + 's · Press R to Race Again'
      : 'Lap ' + Math.min(CFG.laps, karts[0].lap) + ' / ' + CFG.laps + (karts[0].boostTimer > 0 ? ' · TURBO BOOST!!' : '');
  }

  function draw(dt) {
    const shook = window.WS_JUICE ? window.WS_JUICE.beginFrame(ctx, dt || 0.016) : false;
    const t = CFG.theme;
    ctx.fillStyle = t.grass || '#15803d';
    ctx.fillRect(0, 0, W, H);
    // Center infield Pantry mascot spectators!
    window.WS_SPRITES?.draw(ctx, 0, 560, 360, 84, false, Math.sin(raceTime * 4) * 3);
    window.WS_SPRITES?.draw(ctx, 1, 720, 360, 84, true, Math.cos(raceTime * 4) * 3);

    // Draw closed circuit asphalt + curbs
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    WPS.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
    ctx.closePath();
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.4)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    ctx.strokeStyle = t.curb || '#ef4444';
    ctx.lineWidth = 114;
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = t.road || '#334155';
    ctx.lineWidth = 96;
    ctx.stroke();
    ctx.setLineDash([20, 18]);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.setLineDash([]);

    // Start/Finish checkered strip
    const s = WPS[0];
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(s[0] - 8, s[1] - 48, 16, 96);
    ctx.fillStyle = '#0f172a';
    for (let y = -48; y < 48; y += 16) ctx.fillRect(s[0] - 8 + ((y/16)%2 ? 8 : 0), s[1] + y, 8, 8);

    // Turbo boost pads
    for (const bp of CFG.boosts) {
      ctx.save();
      ctx.shadowColor = 'rgba(249,115,22,0.55)';
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#f97316';
      ctx.beginPath(); ctx.roundRect(bp[0] - 24, bp[1] - 18, 48, 36, 8); ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 18px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('>>', bp[0], bp[1] + 6);
    }

    // Karts
    for (const k of karts) {
      ctx.save();
      ctx.translate(k.x, k.y);
      ctx.rotate(k.angle);
      if (k.boostTimer > 0) {
        ctx.strokeStyle = 'rgba(253,224,71,0.75)';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(-2, 0, 25, 18, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.shadowColor = 'rgba(15,23,42,0.45)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 4;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-16, -15, 10, 5); ctx.fillRect(6, -15, 10, 5);
      ctx.fillRect(-16, 10, 10, 5); ctx.fillRect(6, 10, 10, 5);
      ctx.fillStyle = k.color;
      ctx.beginPath(); ctx.roundRect(-18, -12, 36, 24, 6); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    for (const p of particles) {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.max(0, p.life * 2.5);
      ctx.fillRect(p.x - 3, p.y - 3, 6, 6);
    }
    ctx.globalAlpha = 1;

    // Subtle vignette + boost/lap flash feedback
    const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, H * 0.35, W * 0.5, H * 0.5, W * 0.65);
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
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    step(dt);
    draw(dt);
    requestAnimationFrame(loop);
  }
  initRace();
  requestAnimationFrame(loop);
})();