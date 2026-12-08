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

  const CFG = {"id":"windmill_meadow_golf","title":"Windmill Meadow Mini-Golf","theme":{"bg_top":"#1e40af","bg_bottom":"#0f766e","scenery":"#166534","border":"#7c4a21","green":"#2f9e44","wall":"#b45309"},"holes":[{"name":"Clover Straightaway","par":2,"bounds":{"x":160,"y":170,"w":960,"h":380},"tee":[260,360],"cup":[990,360],"walls":[{"x":580,"y":170,"w":36,"h":145},{"x":580,"y":405,"w":36,"h":145}],"zones":[{"kind":"sand","x":690,"y":210,"w":110,"h":100}],"windmill":{"x":598,"y":360}},{"name":"Barn Bank-Shot","par":3,"bounds":{"x":160,"y":150,"w":960,"h":420},"tee":[250,470],"cup":[1010,240],"walls":[{"x":450,"y":290,"w":42,"h":280},{"x":760,"y":150,"w":42,"h":270}],"zones":[{"kind":"boost","x":540,"y":200,"w":150,"h":60,"dx":1,"dy":0},{"kind":"sand","x":850,"y":410,"w":150,"h":110}]},{"name":"Hilltop Windmill Finale","par":4,"bounds":{"x":140,"y":150,"w":1000,"h":420},"tee":[220,230],"cup":[1040,480],"walls":[{"x":420,"y":150,"w":36,"h":250},{"x":660,"y":310,"w":36,"h":260},{"x":860,"y":150,"w":36,"h":210}],"zones":[{"kind":"slope","x":480,"y":420,"w":150,"h":130,"dx":1,"dy":0},{"kind":"boost","x":720,"y":180,"w":110,"h":70,"dx":1,"dy":0.4}],"windmill":{"x":678,"y":230}}]};
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const holeSub = document.getElementById('hole-sub');
  const scoreBox = document.getElementById('score-box');
  const hintBox = document.getElementById('hint-box');

  const W = 1280, H = 720;
  const RESTITUTION = 0.86;
  const STOP_SPEED = 12;
  const CUP_CAPTURE_SPEED = 270;

  let holeIdx = 0;
  let strokes = 0;
  let totalStrokes = 0;
  let totalPar = 0;
  let courseDone = false;

  const ball = { x: 260, y: 360, vx: 0, vy: 0, r: 12 };
  let aimAngle = 0;
  let power = 0.55;
  let charging = false;
  let chargeDir = 1;
  let windmillPhase = 0;
  let celebrateTimer = 0;
  let flashAlpha = 0;
  let flashColor = '#fde047';
  let prevPadBtn = false;
  let prevPadUp = false;
  let particles = [];
  const keys = new Set();

  function pollGamepad() {
    const out = { ax: 0, ay: 0, up: false, left: false, right: false, action: false, justPressed: false, justReleased: false, upJustPressed: false };
    try {
      const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : null;
      const gp = pads ? Array.from(pads).find((p) => p && p.connected) : null;
      if (gp) {
        const rawX = gp.axes && gp.axes.length > 0 ? gp.axes[0] : 0;
        const rawY = gp.axes && gp.axes.length > 1 ? gp.axes[1] : 0;
        out.ax = Math.abs(rawX) > 0.22 ? rawX : 0;
        out.ay = Math.abs(rawY) > 0.22 ? rawY : 0;
        out.up = Boolean(gp.buttons?.[12]?.pressed);
        out.left = Boolean(gp.buttons?.[14]?.pressed);
        out.right = Boolean(gp.buttons?.[15]?.pressed);
        out.action = Boolean(gp.buttons?.[0]?.pressed || gp.buttons?.[1]?.pressed);
      }
    } catch {}
    out.justPressed = out.action && !prevPadBtn;
    out.justReleased = !out.action && prevPadBtn;
    out.upJustPressed = out.up && !prevPadUp;
    prevPadBtn = out.action;
    prevPadUp = out.up;
    return out;
  }

  function currentHole() { return CFG.holes[holeIdx] || CFG.holes[0]; }

  function loadHole(idx) {
    holeIdx = idx;
    const h = currentHole();
    ball.x = h.tee[0];
    ball.y = h.tee[1];
    ball.vx = 0;
    ball.vy = 0;
    aimAngle = Math.atan2(h.cup[1] - h.tee[1], h.cup[0] - h.tee[0]);
    strokes = 0;
    celebrateTimer = 0;
    updateHud();
  }

  function updateHud() {
    const h = currentHole();
    holeSub.textContent = courseDone
      ? 'Course Complete! Press R to Replay'
      : 'Hole ' + (holeIdx + 1) + '/' + CFG.holes.length + ' — ' + h.name + ' (Par ' + h.par + ')';
    scoreBox.textContent = courseDone
      ? 'Final: ' + totalStrokes + ' (Par ' + totalPar + ')'
      : 'Strokes: ' + strokes + ' · Total: ' + totalStrokes;
  }

  function spawnParticles(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 50 + Math.random() * 190;
      particles.push({ x, y, vx: Math.cos(a)*sp, vy: Math.sin(a)*sp, life: 0.7, color });
    }
  }

  function ballMoving() { return Math.hypot(ball.vx, ball.vy) > STOP_SPEED; }

  function shoot(pwr) {
    if (ballMoving() || celebrateTimer > 0 || courseDone) return;
    WS_SFX.unlock();
    const speed = 220 + Math.max(0.15, Math.min(1, pwr)) * 680;
    ball.vx = Math.cos(aimAngle) * speed;
    ball.vy = Math.sin(aimAngle) * speed;
    strokes++;
    totalStrokes++;
    WS_SFX.play('putt');
    spawnParticles(ball.x, ball.y, '#fef08a', 8);
    updateHud();
  }

  window.addEventListener('keydown', (e) => {
    WS_SFX.unlock();
    keys.add(e.code);
    if (e.code === 'KeyR') {
      if (courseDone) { totalStrokes = 0; totalPar = 0; courseDone = false; loadHole(0); }
      else { loadHole(holeIdx); }
    }
    if ((e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter') && !ballMoving() && !charging) {
      charging = true;
      power = 0.25;
      chargeDir = 1;
    }
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
    if ((e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter') && charging) {
      charging = false;
      shoot(power);
    }
  });

  let dragging = false;
  canvas.addEventListener('pointerdown', (e) => {
    WS_SFX.unlock();
    if (!ballMoving() && !courseDone) dragging = true;
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const rect = canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * (W / rect.width);
    const my = (e.clientY - rect.top) * (H / rect.height);
    aimAngle = Math.atan2(ball.y - my, ball.x - mx);
    power = Math.min(1, Math.hypot(ball.x - mx, ball.y - my) / 220);
  });
  canvas.addEventListener('pointerup', () => {
    if (dragging) { dragging = false; shoot(power); }
  });

  function resolveRect(rx, ry, rw, rh) {
    const cx = Math.max(rx, Math.min(ball.x, rx + rw));
    const cy = Math.max(ry, Math.min(ball.y, ry + rh));
    const dx = ball.x - cx, dy = ball.y - cy;
    const dist = Math.hypot(dx, dy);
    if (dist < ball.r && dist > 0.0001) {
      const nx = dx / dist, ny = dy / dist;
      ball.x = cx + nx * ball.r;
      ball.y = cy + ny * ball.r;
      const dot = ball.vx * nx + ball.vy * ny;
      if (dot < 0) {
        ball.vx = (ball.vx - 2 * dot * nx) * RESTITUTION;
        ball.vy = (ball.vy - 2 * dot * ny) * RESTITUTION;
        WS_SFX.play('bank');
        spawnParticles(cx, cy, '#ffffff', 5);
        window.WS_JUICE?.shake(4, 0.1);
      }
    }
  }

  function step(dt) {
    const gp = pollGamepad();
    if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 1.1);
    windmillPhase += dt * 1.65;
    if (keys.has('ArrowLeft') || keys.has('KeyA') || gp.left || gp.ax < -0.22) aimAngle -= dt * 2.1;
    if (keys.has('ArrowRight') || keys.has('KeyD') || gp.right || gp.ax > 0.22) aimAngle += dt * 2.1;
    if (keys.has('ArrowUp') || keys.has('KeyW') || gp.upJustPressed) {
      if (!ballMoving() && !charging) shoot(0.68);
    }
    if (gp.justPressed && !ballMoving() && !charging && !courseDone) {
      WS_SFX.unlock();
      charging = true;
      power = 0.25;
      chargeDir = 1;
    }
    if (gp.justReleased && charging) {
      charging = false;
      shoot(power);
    }
    if (charging) {
      power += chargeDir * dt * 1.15;
      if (power >= 1) { power = 1; chargeDir = -1; }
      if (power <= 0.15) { power = 0.15; chargeDir = 1; }
    }

    const h = currentHole();
    if (celebrateTimer > 0) {
      celebrateTimer -= dt;
      if (celebrateTimer <= 0) {
        totalPar += h.par;
        if (holeIdx + 1 < CFG.holes.length) loadHole(holeIdx + 1);
        else {
          courseDone = true;
          WS_SFX.play('victory');
          if (window.WS_JUICE) {
            window.WS_JUICE.popup(W * 0.5, H * 0.42, 'COURSE COMPLETE!', '#fde047');
            window.WS_JUICE.saveBest(Math.max(1, 50 - totalStrokes));
          }
          updateHud();
        }
      }
    }

    if (ballMoving()) {
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;

      // Surface friction & zones
      let friction = 0.986;
      for (const z of h.zones || []) {
        if (ball.x >= z.x && ball.x <= z.x + z.w && ball.y >= z.y && ball.y <= z.y + z.h) {
          if (z.kind === 'sand') friction = 0.93;
          else if (z.kind === 'ice') friction = 0.996;
          else if (z.kind === 'boost') {
            ball.vx += (z.dx || 1) * 520 * dt;
            ball.vy += (z.dy || 0) * 520 * dt;
            WS_SFX.play('boost');
          } else if (z.kind === 'slope') {
            ball.vx += (z.dx || 0) * 240 * dt;
            ball.vy += (z.dy || 1) * 240 * dt;
          }
        }
      }
      const damp = Math.pow(friction, dt * 60);
      ball.vx *= damp;
      ball.vy *= damp;

      // Course bounds
      const b = h.bounds;
      let banked = false;
      if (ball.x - ball.r < b.x) { ball.x = b.x + ball.r; ball.vx = Math.abs(ball.vx) * RESTITUTION; banked = true; }
      if (ball.x + ball.r > b.x + b.w) { ball.x = b.x + b.w - ball.r; ball.vx = -Math.abs(ball.vx) * RESTITUTION; banked = true; }
      if (ball.y - ball.r < b.y) { ball.y = b.y + ball.r; ball.vy = Math.abs(ball.vy) * RESTITUTION; banked = true; }
      if (ball.y + ball.r > b.y + b.h) { ball.y = b.y + b.h - ball.r; ball.vy = -Math.abs(ball.vy) * RESTITUTION; banked = true; }
      if (banked) {
        WS_SFX.play('bank');
        if (window.WS_JUICE) window.WS_JUICE.shake(3, 0.08);
      }

      for (const w of h.walls || []) resolveRect(w.x, w.y, w.w, w.h);

      // Moving windmill gate
      if (h.windmill) {
        const wm = h.windmill;
        const gateOpen = Math.sin(windmillPhase) > -0.15;
        if (!gateOpen) resolveRect(wm.x - 14, wm.y - 44, 28, 88);
      }

      // Cup capture
      const dCup = Math.hypot(ball.x - h.cup[0], ball.y - h.cup[1]);
      if (dCup < 20 && Math.hypot(ball.vx, ball.vy) < CUP_CAPTURE_SPEED) {
        ball.x = h.cup[0]; ball.y = h.cup[1];
        ball.vx = 0; ball.vy = 0;
        celebrateTimer = 1.25;
        flashAlpha = 0.24;
        flashColor = '#fde047';
        WS_SFX.play('hole');
        spawnParticles(h.cup[0], h.cup[1], '#fde047', 26);
        if (window.WS_JUICE) {
          window.WS_JUICE.shake(6, 0.18);
          window.WS_JUICE.popup(h.cup[0], h.cup[1] - 32, strokes === 1 ? 'HOLE IN ONE!!' : (strokes <= h.par ? 'BIRDIE / PAR!' : 'IN THE CUP!'), '#fde047');
        }
        hintBox.textContent = strokes === 1 ? 'HOLE IN ONE!!' : (strokes <= h.par ? 'Great Putt! Under/On Par!' : 'In the Cup!');
      } else if (Math.hypot(ball.vx, ball.vy) <= STOP_SPEED) {
        ball.vx = 0; ball.vy = 0;
      }
    }

    particles = particles.filter((p) => {
      p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      return p.life > 0;
    });
  }

  function draw(dt) {
    const shook = window.WS_JUICE ? window.WS_JUICE.beginFrame(ctx, dt || 0.016) : false;
    const t = CFG.theme;
    const h = currentHole();
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, t.bg_top || '#1e3a5f');
    grad.addColorStop(1, t.bg_bottom || '#0f2942');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Decorative surrounding hills / scenery + Pantry course-side props!
    ctx.fillStyle = t.scenery || '#1e4620';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(140 + i * 220, 690, 140, Math.PI, 0);
      ctx.fill();
    }
    window.WS_SPRITES?.draw(ctx, 0, 90, 560, 108, false, 0);
    window.WS_SPRITES?.draw(ctx, 1, 1185, 560, 108, true, Math.sin(windmillPhase * 2) * 3);

    // Course wood border & green fairway with clean drop-shadow
    const b = h.bounds;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = t.border || '#7c4a21';
    ctx.fillRect(b.x - 14, b.y - 14, b.w + 28, b.h + 28);
    ctx.restore();
    ctx.fillStyle = t.green || '#2f9e44';
    ctx.fillRect(b.x, b.y, b.w, b.h);

    // Checkerboard mowed turf stripes
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let sx = b.x; sx < b.x + b.w; sx += 64) {
      ctx.fillRect(sx, b.y, 32, b.h);
    }

    // Special zones (sand, ice, boost, slope)
    for (const z of h.zones || []) {
      if (z.kind === 'sand') ctx.fillStyle = '#e9c46a';
      else if (z.kind === 'ice') ctx.fillStyle = '#90e0ef';
      else if (z.kind === 'boost') ctx.fillStyle = '#f97316';
      else ctx.fillStyle = 'rgba(56,189,248,0.28)';
      ctx.fillRect(z.x, z.y, z.w, z.h);
      if (z.kind === 'boost' || z.kind === 'slope') {
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 20px system-ui';
        ctx.fillText(z.dx > 0 ? '>>>' : z.dy > 0 ? 'vvv' : '^^^', z.x + 12, z.y + z.h * 0.55);
      }
    }

    // Bumper walls
    ctx.fillStyle = t.wall || '#b45309';
    for (const w of h.walls || []) {
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.35)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 4;
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.restore();
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 2;
      ctx.strokeRect(w.x, w.y, w.w, w.h);
    }

    // Windmill obstacle
    if (h.windmill) {
      const wm = h.windmill;
      const gateOpen = Math.sin(windmillPhase) > -0.15;
      ctx.fillStyle = gateOpen ? 'rgba(34,197,94,0.35)' : '#ef4444';
      ctx.fillRect(wm.x - 14, wm.y - 44, 28, 88);
      ctx.save();
      ctx.translate(wm.x, wm.y);
      ctx.rotate(windmillPhase);
      ctx.fillStyle = '#f8fafc';
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.fillRect(-5, 0, 10, 58);
      }
      ctx.restore();
    }

    // Cup & flag
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(h.cup[0], h.cup[1], 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(h.cup[0], h.cup[1]);
    ctx.lineTo(h.cup[0], h.cup[1] - 52);
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(h.cup[0], h.cup[1] - 52);
    ctx.lineTo(h.cup[0] + 34, h.cup[1] - 40);
    ctx.lineTo(h.cup[0], h.cup[1] - 28);
    ctx.closePath();
    ctx.fill();

    // Aim line + power meter when stationary
    if (!ballMoving() && !courseDone && celebrateTimer <= 0) {
      const len = 45 + power * 110;
      ctx.strokeStyle = charging ? '#fde047' : 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(ball.x, ball.y);
      ctx.lineTo(ball.x + Math.cos(aimAngle) * len, ball.y + Math.sin(aimAngle) * len);
      ctx.stroke();
      ctx.setLineDash([]);
      if (charging) {
        ctx.fillStyle = 'rgba(15,23,42,0.75)';
        ctx.fillRect(ball.x - 32, ball.y + 20, 64, 8);
        ctx.fillStyle = power > 0.75 ? '#ef4444' : '#fde047';
        ctx.fillRect(ball.x - 30, ball.y + 22, 60 * power, 4);
      }
    }

    // Ball with soft drop shadow
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.arc(ball.x + 3, ball.y + 4, ball.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
    ctx.fill();

    // Particles
    for (const p of particles) {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillRect(p.x - 3, p.y - 3, 6, 6);
    }
    ctx.globalAlpha = 1;

    // Subtle vignette + cup flash
    const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, H * 0.36, W * 0.5, H * 0.5, W * 0.65);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(15,23,42,0.3)');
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
  loadHole(0);
  requestAnimationFrame(loop);
})();