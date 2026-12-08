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

  const CFG = {"id":"axolotl_lagoon_sanctuary","title":"Axolotl Lagoon Sanctuary","theme":{"meadow":"#0f766e","pasture":"#5eead4"},"animals":[{"name":"Rosie Axolotl","species":"axolotl","color":"#f472b6","spot":"#fbcfe8","x":410,"y":270},{"name":"Mochi Capybara","species":"capybara","color":"#b45309","spot":"#78350f","x":760,"y":255},{"name":"Dewdrop Frog","species":"rain_frog","color":"#84cc16","spot":"#3f6212","x":630,"y":465},{"name":"Lagoon Turtle","species":"turtle","color":"#16a34a","spot":"#854d0e","x":930,"y":410}]};
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const scoreBox = document.getElementById('score-box');
  const subBox = document.getElementById('sub-box');
  const W = 1280, H = 720;

  let player, animals, plots, particles, hearts, harvest;
  let flashAlpha = 0;
  let flashColor = '#f472b6';
  let prevPadBtn = false;
  const keys = new Set();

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
    player = { x: 260, y: 380, speed: 260 };
    animals = CFG.animals.map((a) => ({ ...a, tx: a.x, ty: a.y, wait: 1.5, happy: 0 }));
    plots = [];
    for (let i = 0; i < 6; i++) {
      plots.push({ x: 240 + (i % 3) * 115, y: 470 + Math.floor(i / 3) * 90, stage: 0 });
    }
    particles = [];
    hearts = 0;
    harvest = 0;
    flashAlpha = 0;
    updateHud();
  }

  function updateHud() {
    scoreBox.textContent = 'Hearts: ' + hearts + ' · Harvest: ' + harvest;
  }

  function burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 40 + Math.random() * 130;
      particles.push({ x, y, vx: Math.cos(a)*sp, vy: Math.sin(a)*sp - 40, life: 0.7, color });
    }
  }

  function interact() {
    WS_SFX.unlock();
    for (const a of animals) {
      if (Math.hypot(player.x - a.x, player.y - a.y) < 75) {
        a.happy = 2.0;
        hearts++;
        flashAlpha = 0.16;
        flashColor = '#f472b6';
        WS_SFX.play('coin', 1.15);
        burst(a.x, a.y - 18, '#f472b6', 12);
        if (window.WS_JUICE) {
          window.WS_JUICE.popup(a.x, a.y - 42, '+1 Heart!', '#f472b6');
          window.WS_JUICE.shake(3, 0.1);
          window.WS_JUICE.saveBest(hearts + harvest * 3);
        }
        subBox.textContent = a.name + ' loves you! (+1 Heart)';
        updateHud();
        return;
      }
    }
    for (const p of plots) {
      if (Math.hypot(player.x - (p.x + 42), player.y - (p.y + 30)) < 70) {
        p.stage++;
        if (p.stage >= 3) {
          p.stage = 0;
          harvest++;
          flashAlpha = 0.2;
          flashColor = '#fde047';
          WS_SFX.play('victory');
          burst(p.x + 42, p.y + 20, '#facc15', 14);
          if (window.WS_JUICE) {
            window.WS_JUICE.popup(p.x + 42, p.y - 8, '+1 Harvest!', '#fde047');
            window.WS_JUICE.shake(4, 0.12);
            window.WS_JUICE.saveBest(hearts + harvest * 3);
          }
          subBox.textContent = 'Fresh Harvest Collected! (+1 Basket)';
        } else {
          WS_SFX.play('jump');
          burst(p.x + 42, p.y + 20, '#38bdf8', 7);
          subBox.textContent = p.stage === 1 ? 'Watered seedlings!' : 'Crops are blooming!';
        }
        updateHud();
        return;
      }
    }
  }

  window.addEventListener('keydown', (e) => {
    WS_SFX.unlock();
    keys.add(e.code);
    if (e.code === 'Space' || e.code === 'KeyE') interact();
    if (e.code === 'KeyR') reset();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));

  function step(dt) {
    const gp = pollGamepad();
    if (gp.justPressed) interact();
    if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 1.1);
    let ax = 0, ay = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA') || gp.left) ax -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD') || gp.right) ax += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW') || gp.up) ay -= 1;
    if (keys.has('ArrowDown') || keys.has('KeyS') || gp.down) ay += 1;
    if (gp.ax !== 0) ax += gp.ax;
    if (gp.ay !== 0) ay += gp.ay;
    const len = Math.hypot(ax, ay);
    if (len > 0) {
      player.x = Math.max(70, Math.min(W - 70, player.x + (ax / len) * player.speed * dt));
      player.y = Math.max(120, Math.min(H - 70, player.y + (ay / len) * player.speed * dt));
    }

    for (const a of animals) {
      if (a.happy > 0) a.happy -= dt;
      const d = Math.hypot(a.tx - a.x, a.ty - a.y);
      if (d < 10) {
        a.wait -= dt;
        if (a.wait <= 0) {
          a.tx = 320 + Math.random() * 760;
          a.ty = 190 + Math.random() * 380;
          a.wait = 1.5 + Math.random() * 2.5;
        }
      } else {
        a.x += ((a.tx - a.x) / d) * 62 * dt;
        a.y += ((a.ty - a.y) / d) * 62 * dt;
      }
    }
    particles = particles.filter((pt) => { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt; return pt.life > 0; });
  }

  let animTime = 0;
  function draw(dt) {
    animTime += dt || 0.016;
    const shook = window.WS_JUICE ? window.WS_JUICE.beginFrame(ctx, dt || 0.016) : false;
    const t = CFG.theme;
    ctx.fillStyle = t.meadow || '#4ade80';
    ctx.fillRect(0, 0, W, H);
    // Warm sunlit pasture patch with soft drop-shadow
    ctx.save();
    ctx.shadowColor = 'rgba(6,78,59,0.28)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = t.pasture || '#86efac';
    ctx.beginPath(); ctx.roundRect(120, 120, 1040, 520, 36); ctx.fill();
    ctx.restore();

    // Cozy Red Barn
    ctx.save();
    ctx.shadowColor = 'rgba(15,23,42,0.3)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(140, 145, 160, 110);
    ctx.restore();
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath(); ctx.moveTo(125, 145); ctx.lineTo(220, 95); ctx.lineTo(315, 145); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(195, 200, 50, 55);

    // Crop Plots
    for (const p of plots) {
      const nearPlot = Math.hypot(player.x - (p.x + 42), player.y - (p.y + 30)) < 70;
      ctx.save();
      ctx.shadowColor = 'rgba(15,23,42,0.28)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 4;
      ctx.fillStyle = '#78350f';
      ctx.beginPath(); ctx.roundRect(p.x, p.y, 88, 60, 10); ctx.fill();
      ctx.restore();
      if (nearPlot) {
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.roundRect(p.x - 2, p.y - 2, 92, 64, 12); ctx.stroke();
      }
      if (p.stage === 1) {
        ctx.fillStyle = '#22c55e';
        ctx.beginPath(); ctx.arc(p.x + 44, p.y + 30, 14, 0, Math.PI * 2); ctx.fill();
      } else if (p.stage === 2) {
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.arc(p.x + 44, p.y + 30, 20, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Living Animals (Real Pantry Transparent PNG Sprites + bouncy animation!)
    for (let idx = 0; idx < animals.length; idx++) {
      const a = animals[idx];
      const nearAnimal = Math.hypot(player.x - a.x, player.y - a.y) < 75;
      const bob = Math.sin(animTime * (a.happy > 0 ? 11 : 4.5) + idx * 1.7) * (a.happy > 0 ? 7 : 3);
      const flip = a.tx < a.x;
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath(); ctx.ellipse(a.x, a.y + 24, 28, 10, 0, 0, Math.PI * 2); ctx.fill();
      if (nearAnimal) {
        ctx.strokeStyle = 'rgba(244,114,182,0.85)';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(a.x, a.y + 24, 34, 14, 0, 0, Math.PI * 2); ctx.stroke();
      }
      const drewSprite = window.WS_SPRITES?.draw(ctx, a.species || idx, a.x, a.y - 4, 78, flip, bob);
      if (!drewSprite) {
        ctx.fillStyle = a.color;
        ctx.beginPath(); ctx.arc(a.x, a.y + bob, 22, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = a.spot;
        ctx.beginPath(); ctx.arc(a.x - 8, a.y - 6 + bob, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(a.x + 4, a.y - 5 + bob, 4, 4);
        ctx.fillRect(a.x + 12, a.y - 5 + bob, 4, 4);
      }
      ctx.fillStyle = 'rgba(15,23,42,0.72)';
      ctx.beginPath(); ctx.roundRect(a.x - 52, a.y - 56, 104, 18, 9); ctx.fill();
      ctx.fillStyle = a.happy > 0 ? '#fbcfe8' : '#f8fafc';
      ctx.font = 'bold 11px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(a.happy > 0 ? '♥ ' + a.name : a.name, a.x, a.y - 43);
    }

    // Farmer Player
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath(); ctx.ellipse(player.x, player.y + 20, 20, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.shadowColor = 'rgba(15,23,42,0.3)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = '#2563eb';
    ctx.beginPath(); ctx.arc(player.x, player.y, 20, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#fde047';
    ctx.beginPath(); ctx.ellipse(player.x, player.y - 12, 22, 8, 0, 0, Math.PI * 2); ctx.fill();

    for (const pt of particles) {
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = Math.max(0, pt.life * 1.4);
      ctx.fillRect(pt.x - 3, pt.y - 3, 6, 6);
    }
    ctx.globalAlpha = 1;

    // Subtle sunlit vignette + heart/harvest flash
    const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, H * 0.36, W * 0.5, H * 0.5, W * 0.65);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(6,78,59,0.28)');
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