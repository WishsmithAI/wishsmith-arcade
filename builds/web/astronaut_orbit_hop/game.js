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

  const CFG = {"id":"astronaut_orbit_hop","title":"Astronaut Orbit Hop","theme":{"sky_top":"#0f172a","sky_bottom":"#312e81","hill":"#4338ca","grass":"#38bdf8","dirt":"#1e1b4b","hero":"#f8fafc","critter":"#f472b6"},"platforms":[{"x":20,"y":540,"w":400,"h":180},{"x":490,"y":465,"w":220,"h":40},{"x":790,"y":395,"w":200,"h":36,"moveX":65,"speed":1.7},{"x":1110,"y":470,"w":320,"h":250},{"x":1510,"y":385,"w":200,"h":36,"moveX":70,"speed":1.9},{"x":1810,"y":430,"w":460,"h":290}],"coins":[[250,480],[300,460],[350,480],[575,405],[625,390],[885,335],[935,335],[1220,410],[1280,410],[1340,410],[1600,320],[1940,370],[2000,370]],"critters":[{"x":550,"y":433,"minX":505,"maxX":680,"speed":85},{"x":1220,"y":438,"minX":1135,"maxX":1395,"speed":100},{"x":1910,"y":398,"minX":1835,"maxX":2060,"speed":95}],"goal":[2150,430]};
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const scoreBox = document.getElementById('score-box');
  const subBox = document.getElementById('sub-box');
  const W = 1280, H = 720;

  // Mario-style game-feel constants
  const GRAVITY = 1580;
  const APEX_GRAVITY_MULT = 0.64;
  const JUMP_VEL = -645;
  const JUMP_CUT = 0.48;
  const COYOTE_TIME = 0.12;
  const JUMP_BUFFER = 0.12;
  const MOVE_ACCEL = 2400;
  const MAX_SPEED = 365;
  const STOMP_BOUNCE = -520;

  let player, platforms, coins, critters, particles, camX, scoreCoins, stomps, combo, won, time;
  let flashAlpha = 0;
  let flashColor = '#fde047';
  let prevPadJump = false;
  const keys = new Set();

  function pollGamepad() {
    const out = { ax: 0, ay: 0, up: false, left: false, right: false, action: false, justPressed: false, justReleased: false };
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
    const jumpHeld = out.action || out.up;
    out.justPressed = jumpHeld && !prevPadJump;
    out.justReleased = !jumpHeld && prevPadJump;
    prevPadJump = jumpHeld;
    return out;
  }

  function reset() {
    player = { x: 110, y: 460, vx: 0, vy: 0, w: 36, h: 48, onGround: false, coyote: 0, jumpBuf: 0, scaleX: 1, scaleY: 1, facing: 1 };
    platforms = CFG.platforms.map((p) => ({ ...p, baseX: p.x, baseY: p.y }));
    coins = CFG.coins.map((c) => ({ x: c[0], y: c[1], taken: false }));
    critters = CFG.critters.map((c) => ({ x: c.x, y: c.y, minX: c.minX, maxX: c.maxX, vx: c.speed || 95, w: 38, h: 32, alive: true }));
    particles = [];
    camX = 0;
    scoreCoins = 0;
    stomps = 0;
    combo = 0;
    won = false;
    time = 0;
    flashAlpha = 0;
    updateHud();
  }

  function updateHud() {
    scoreBox.textContent = 'Coins: ' + scoreCoins + '/' + coins.length + ' · Stomps: ' + stomps;
    subBox.textContent = won ? 'COURSE CLEAR! Press R to Play Again' : 'Reach the Golden Flag!';
  }

  function burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 70 + Math.random() * 210;
      particles.push({ x, y, vx: Math.cos(a)*sp, vy: Math.sin(a)*sp - 60, life: 0.55, color });
    }
  }

  window.addEventListener('keydown', (e) => {
    WS_SFX.unlock();
    if (!keys.has(e.code) && (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW')) {
      player.jumpBuf = JUMP_BUFFER;
    }
    keys.add(e.code);
    if (e.code === 'KeyR') reset();
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
    if ((e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') && player.vy < -180) {
      player.vy *= JUMP_CUT;
    }
  });

  function step(dt) {
    const gp = pollGamepad();
    if (gp.justPressed) {
      WS_SFX.unlock();
      player.jumpBuf = JUMP_BUFFER;
    }
    if (gp.justReleased && player.vy < -180) {
      player.vy *= JUMP_CUT;
    }
    if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 1.1);
    time += dt;
    // Update moving platforms
    for (const p of platforms) {
      if (p.moveX) {
        const oldX = p.x;
        p.x = p.baseX + Math.sin(time * (p.speed || 1.5)) * p.moveX;
        p.dx = p.x - oldX;
      } else {
        p.dx = 0;
      }
    }

    if (!won) {
      const moveL = keys.has('ArrowLeft') || keys.has('KeyA') || gp.left || gp.ax < -0.22;
      const moveR = keys.has('ArrowRight') || keys.has('KeyD') || gp.right || gp.ax > 0.22;
      if (moveL && !moveR) { player.vx = Math.max(-MAX_SPEED, player.vx - MOVE_ACCEL * dt); player.facing = -1; }
      else if (moveR && !moveL) { player.vx = Math.min(MAX_SPEED, player.vx + MOVE_ACCEL * dt); player.facing = 1; }
      else { player.vx *= Math.pow(0.78, dt * 60); if (Math.abs(player.vx) < 6) player.vx = 0; }

      if (player.onGround) player.coyote = COYOTE_TIME;
      else player.coyote = Math.max(0, player.coyote - dt);
      player.jumpBuf = Math.max(0, player.jumpBuf - dt);

      if (player.jumpBuf > 0 && player.coyote > 0) {
        player.vy = JUMP_VEL;
        player.onGround = false;
        player.coyote = 0;
        player.jumpBuf = 0;
        player.scaleX = 0.78;
        player.scaleY = 1.28;
        WS_SFX.play('jump');
        burst(player.x + player.w*0.5, player.y + player.h, '#e2e8f0', 6);
      }

      const gMult = Math.abs(player.vy) < 95 ? APEX_GRAVITY_MULT : 1.0;
      player.vy = Math.min(920, player.vy + GRAVITY * gMult * dt);

      // Horizontal move
      player.x += player.vx * dt;
      if (player.x < 10) player.x = 10;

      // Vertical move + platform landing
      const prevBottom = player.y + player.h;
      player.y += player.vy * dt;
      const wasGround = player.onGround;
      player.onGround = false;
      for (const p of platforms) {
        const overlapX = player.x + player.w > p.x + 4 && player.x < p.x + p.w - 4;
        if (overlapX && player.vy >= 0 && prevBottom <= p.y + 14 && player.y + player.h >= p.y) {
          player.y = p.y - player.h;
          player.vy = 0;
          player.onGround = true;
          player.x += p.dx || 0;
          if (!wasGround) { player.scaleX = 1.24; player.scaleY = 0.78; }
        }
      }

      // Respawn if fell off
      if (player.y > H + 120) { WS_SFX.play('fail'); reset(); return; }

      // Coins (with subtle magnet radius)
      const px = player.x + player.w * 0.5, py = player.y + player.h * 0.5;
      for (const c of coins) {
        if (c.taken) continue;
        const d = Math.hypot(px - c.x, py - c.y);
        if (d < 64) {
          c.x += (px - c.x) * Math.min(1, dt * 10);
          c.y += (py - c.y) * Math.min(1, dt * 10);
        }
        if (d < 30) {
          c.taken = true;
          scoreCoins++;
          combo = Math.min(8, combo + 1);
          WS_SFX.play('coin', 1 + combo * 0.06);
          burst(c.x, c.y, '#fde047', 10);
          if (combo >= 2) { flashAlpha = 0.14; flashColor = '#fde047'; }
          if (window.WS_JUICE) window.WS_JUICE.popup(c.x - camX, c.y - 14, '+' + (100 * combo), '#fde047');
          updateHud();
        }
      }

      // Patrolling critters (stomp from above!)
      for (const cr of critters) {
        if (!cr.alive) continue;
        cr.x += cr.vx * dt;
        if (cr.x < cr.minX) { cr.x = cr.minX; cr.vx = Math.abs(cr.vx); }
        if (cr.x > cr.maxX) { cr.x = cr.maxX; cr.vx = -Math.abs(cr.vx); }
        const hit = player.x < cr.x + cr.w && player.x + player.w > cr.x && player.y < cr.y + cr.h && player.y + player.h > cr.y;
        if (hit) {
          if (player.vy > 0 && player.y + player.h - player.vy * dt <= cr.y + 16) {
            cr.alive = false;
            player.vy = STOMP_BOUNCE;
            stomps++;
            WS_SFX.play('stomp');
            burst(cr.x + cr.w*0.5, cr.y + cr.h*0.5, '#fb7185', 14);
            flashAlpha = 0.18;
            flashColor = '#fb7185';
            if (window.WS_JUICE) {
              window.WS_JUICE.shake(6, 0.14);
              window.WS_JUICE.popup(cr.x - camX + 20, cr.y - 10, 'STOMP!', '#fb7185');
            }
            updateHud();
          } else {
            player.vx = -player.facing * 260;
            player.vy = -260;
            WS_SFX.play('bump');
          }
        }
      }

      // Goal flag
      const gx = CFG.goal[0], gy = CFG.goal[1];
      if (Math.hypot(px - gx, py - (gy - 40)) < 58) {
        won = true;
        WS_SFX.play('victory');
        burst(gx, gy - 50, '#fde047', 30);
        flashAlpha = 0.26;
        flashColor = '#fde047';
        if (window.WS_JUICE) {
          window.WS_JUICE.shake(7, 0.2);
          window.WS_JUICE.popup(gx - camX, gy - 80, 'COURSE CLEAR!', '#fde047');
          window.WS_JUICE.saveBest(scoreCoins * 100 + stomps * 150);
        }
        updateHud();
      }
    }

    // Relax squash & stretch
    player.scaleX += (1 - player.scaleX) * Math.min(1, dt * 12);
    player.scaleY += (1 - player.scaleY) * Math.min(1, dt * 12);

    // Camera lookahead
    const targetCam = Math.max(0, player.x - W * 0.36 + player.facing * 65);
    camX += (targetCam - camX) * Math.min(1, dt * 6.5);

    particles = particles.filter((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 400 * dt; p.life -= dt; return p.life > 0; });
  }

  function draw(dt) {
    const shook = window.WS_JUICE ? window.WS_JUICE.beginFrame(ctx, dt || 0.016) : false;
    const t = CFG.theme;
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, t.sky_top || '#38bdf8');
    grad.addColorStop(1, t.sky_bottom || '#e0f2fe');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Parallax hills & clouds
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    for (let i = 0; i < 7; i++) {
      const cx = ((i * 310 - camX * 0.25) % (W + 300) + W + 300) % (W + 300) - 120;
      ctx.beginPath(); ctx.arc(cx, 110 + (i%3)*35, 36, 0, Math.PI*2); ctx.arc(cx+32, 110+(i%3)*35, 28, 0, Math.PI*2); ctx.fill();
    }
    ctx.fillStyle = t.hill || '#86efac';
    for (let i = 0; i < 6; i++) {
      const hx = ((i * 420 - camX * 0.4) % (W + 420) + W + 420) % (W + 420) - 160;
      ctx.beginPath(); ctx.arc(hx, H + 40, 210, Math.PI, 0); ctx.fill();
    }

    ctx.save();
    ctx.translate(-camX, 0);

    // Platforms with soft drop-shadow
    for (const p of platforms) {
      ctx.save();
      ctx.shadowColor = 'rgba(15,23,42,0.32)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 6;
      ctx.fillStyle = t.dirt || '#92400e';
      ctx.fillRect(p.x, p.y + 10, p.w, p.h - 10);
      ctx.restore();
      ctx.fillStyle = p.moveX ? '#f59e0b' : (t.grass || '#22c55e');
      ctx.fillRect(p.x, p.y, p.w, 14);
    }

    // Coins
    for (const c of coins) {
      if (c.taken) continue;
      const bob = Math.sin(time * 4 + c.x * 0.02) * 5;
      ctx.save();
      ctx.shadowColor = 'rgba(250,204,21,0.55)';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#facc15';
      ctx.beginPath(); ctx.arc(c.x, c.y + bob, 13, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3; ctx.stroke();
    }

    // Critters (Real Pantry Sprite or stylized fallback)
    for (const cr of critters) {
      if (!cr.alive) continue;
      ctx.save();
      ctx.shadowColor = 'rgba(15,23,42,0.28)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 4;
      const drewCr = window.WS_SPRITES?.draw(ctx, 1, cr.x + cr.w * 0.5, cr.y + cr.h * 0.45, 58, cr.vx < 0, Math.sin(time * 8 + cr.x) * 2);
      if (!drewCr) {
        ctx.fillStyle = t.critter || '#e11d48';
        ctx.beginPath(); ctx.roundRect(cr.x, cr.y, cr.w, cr.h, 10); ctx.fill();
        ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cr.x + 8, cr.y + 8, 7, 7);
        ctx.fillRect(cr.x + 23, cr.y + 8, 7, 7);
      }
      ctx.restore();
    }

    // Goal Flag
    const gx = CFG.goal[0], gy = CFG.goal[1];
    ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx, gy - 110); ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.moveTo(gx, gy - 110); ctx.lineTo(gx + 54, gy - 88); ctx.lineTo(gx, gy - 66); ctx.closePath(); ctx.fill();

    // Player (Real Pantry Hero Sprite with squash & stretch around feet!)
    ctx.save();
    ctx.translate(player.x + player.w * 0.5, player.y + player.h);
    ctx.scale(player.scaleX, player.scaleY);
    ctx.shadowColor = 'rgba(15,23,42,0.32)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
    const drewHero = window.WS_SPRITES?.draw(ctx, 0, 0, -player.h * 0.55, 68, player.facing < 0, 0);
    if (!drewHero) {
      ctx.fillStyle = t.hero || '#2563eb';
      ctx.beginPath(); ctx.roundRect(-player.w*0.5, -player.h, player.w, player.h, 8); ctx.fill();
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(-player.w*0.5, -player.h, player.w, 12);
      ctx.fillStyle = '#ffffff';
      const ex = player.facing > 0 ? 4 : -10;
      ctx.fillRect(ex, -player.h + 18, 7, 7);
    }
    ctx.restore();

    for (const pt of particles) {
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = Math.max(0, pt.life * 1.8);
      ctx.fillRect(pt.x - 3, pt.y - 3, 6, 6);
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // Subtle vignette + combo/goal flash feedback
    const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, H * 0.36, W * 0.5, H * 0.5, W * 0.65);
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
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    step(dt);
    draw(dt);
    requestAnimationFrame(loop);
  }
  reset();
  requestAnimationFrame(loop);
})();