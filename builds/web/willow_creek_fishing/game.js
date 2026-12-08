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

  const CFG = {"id":"willow_creek_fishing","title":"Willow Creek Fishing Pond","theme":{"sky":"#38bdf8","water_top":"#0284c7","water_bot":"#0c4a6e"},"species":[{"name":"Sunny Goldfish","pts":10,"color":"#fb923c"},{"name":"Rainbow Trout","pts":25,"color":"#38bdf8"},{"name":"Golden Koi","pts":40,"color":"#facc15"},{"name":"Axolotl Friend","pts":65,"color":"#f472b6"},{"name":"Starlight Carp","pts":90,"color":"#c084fc"}]};
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const scoreBox = document.getElementById('score-box');
  const subBox = document.getElementById('sub-box');
  const W = 1280, H = 720;

  let dockX = 640, state = 'idle', waitT = 0, bobX = 640, bobY = 380, caught = 0, points = 0, t = 0;
  let shadows = [];
  const keys = new Set();

  for (let i = 0; i < 6; i++) {
    shadows.push({ x: 220 + i * 165, y: 270 + (i % 3) * 90, vx: (i % 2 ? 1 : -1) * (40 + i * 8) });
  }

  function action() {
    WS_SFX.unlock();
    if (state === 'idle') {
      state = 'waiting';
      bobX = dockX + (Math.random() - 0.5) * 80;
      bobY = 300 + Math.random() * 140;
      waitT = 1.2 + Math.random() * 1.8;
      WS_SFX.play('putt');
      subBox.textContent = 'Bobber in the water... wait for a bite!';
    } else if (state === 'bite') {
      const fish = CFG.species[Math.floor(Math.random() * CFG.species.length)];
      caught++;
      points += fish.pts;
      state = 'idle';
      WS_SFX.play('victory');
      scoreBox.textContent = 'Caught: ' + caught + ' · Points: ' + points;
      subBox.textContent = 'CAUGHT A ' + fish.name.toUpperCase() + '! (+' + fish.pts + ' pts) Press SPACE to Cast Again!';
    } else if (state === 'waiting') {
      state = 'idle';
      WS_SFX.play('bank');
      subBox.textContent = 'Reeled in early! Press SPACE to cast again.';
    }
  }

  window.addEventListener('keydown', (e) => {
    WS_SFX.unlock();
    keys.add(e.code);
    if (e.code === 'Space' || e.code === 'KeyE') action();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  canvas.addEventListener('pointerdown', action);

  function step(dt) {
    t += dt;
    if (state === 'idle') {
      if (keys.has('ArrowLeft') || keys.has('KeyA')) dockX = Math.max(360, dockX - 240 * dt);
      if (keys.has('ArrowRight') || keys.has('KeyD')) dockX = Math.min(920, dockX + 240 * dt);
    }
    for (const s of shadows) {
      s.x += s.vx * dt;
      if (s.x < 140 || s.x > W - 140) s.vx *= -1;
    }
    if (state === 'waiting') {
      waitT -= dt;
      if (waitT <= 0) {
        state = 'bite';
        waitT = 2.2;
        WS_SFX.play('coin', 1.4);
        subBox.textContent = 'SPLASH!! BITE! PRESS SPACE NOW!!';
      }
    } else if (state === 'bite') {
      waitT -= dt;
      if (waitT <= 0) {
        state = 'idle';
        WS_SFX.play('fail');
        subBox.textContent = 'The fish got away! Press SPACE to cast again.';
      }
    }
  }

  function draw() {
    const th = CFG.theme;
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, th.sky || '#38bdf8');
    grad.addColorStop(0.28, th.water_top || '#0284c7');
    grad.addColorStop(1, th.water_bot || '#0c4a6e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Swimming fish silhouettes
    ctx.fillStyle = 'rgba(15,23,42,0.28)';
    for (const s of shadows) {
      ctx.beginPath(); ctx.ellipse(s.x, s.y, 26, 10, 0, 0, Math.PI * 2); ctx.fill();
    }

    // Wooden dock
    ctx.fillStyle = '#92400e';
    ctx.fillRect(320, 560, 640, 160);
    ctx.fillStyle = '#78350f';
    for (let x = 320; x < 960; x += 40) ctx.fillRect(x, 560, 4, 160);

    // Angler
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath(); ctx.arc(dockX, 585, 22, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(dockX + 12, 575); ctx.lineTo(dockX + 45, 515); ctx.stroke();

    if (state !== 'idle') {
      const by = bobY + (state === 'bite' ? Math.sin(t * 28) * 9 : Math.sin(t * 4) * 3);
      ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(dockX + 45, 515); ctx.lineTo(bobX, by); ctx.stroke();
      ctx.strokeStyle = state === 'bite' ? '#fde047' : 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.arc(bobX, by, 18 + (t * 24) % 24, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.arc(bobX, by, 10, 0, Math.PI * 2); ctx.fill();
    }
  }

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    step(dt);
    draw();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();