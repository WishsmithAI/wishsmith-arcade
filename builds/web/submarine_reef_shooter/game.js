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

  const CFG = {"id":"submarine_reef_shooter","title":"Yellow Sub Reef Patrol","theme":{"bg":"#083344","star":"#67e8f9","hero":"#facc15"}};
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const scoreBox = document.getElementById('score-box');
  const subBox = document.getElementById('sub-box');
  const W = 1280, H = 720;

  let ship, stars, lasers, enemies, particles, score, shields, wave, fireCd, spawnT, keys = new Set();

  function reset() {
    ship = { x: 640, y: 580, speed: 390 };
    stars = Array.from({ length: 70 }, () => ({ x: Math.random() * W, y: Math.random() * H, s: 1 + Math.random() * 2.5 }));
    lasers = [];
    enemies = [];
    particles = [];
    score = 0;
    shields = 5;
    wave = 1;
    fireCd = 0;
    spawnT = 0.4;
    updateHud();
  }

  function updateHud() {
    scoreBox.textContent = 'Score: ' + score + ' · Shields: ' + shields;
    subBox.textContent = shields <= 0 ? 'SHIELDS DOWN! Press R to Launch Again' : 'Wave ' + wave + ' · Defend the Star Sector!';
  }

  function boom(x, y, col, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 220;
      particles.push({ x, y, vx: Math.cos(a)*sp, vy: Math.sin(a)*sp, life: 0.45, color: col });
    }
  }

  window.addEventListener('keydown', (e) => {
    WS_SFX.unlock();
    keys.add(e.code);
    if (e.code === 'KeyR') reset();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));

  function step(dt) {
    for (const s of stars) { s.y += s.s * 75 * dt; if (s.y > H) { s.y = 0; s.x = Math.random() * W; } }
    if (shields <= 0) return;

    let dx = 0, dy = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) dx -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) dx += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW')) dy -= 1;
    if (keys.has('ArrowDown') || keys.has('KeyS')) dy += 1;
    const len = Math.hypot(dx, dy);
    if (len > 0) {
      ship.x = Math.max(45, Math.min(W - 45, ship.x + (dx / len) * ship.speed * dt));
      ship.y = Math.max(110, Math.min(H - 65, ship.y + (dy / len) * ship.speed * dt));
    }

    fireCd = Math.max(0, fireCd - dt);
    if ((keys.has('Space') || keys.has('KeyE')) && fireCd <= 0) {
      lasers.push({ x: ship.x - 12, y: ship.y - 20, vy: -720 });
      lasers.push({ x: ship.x + 12, y: ship.y - 20, vy: -720 });
      fireCd = 0.16;
      WS_SFX.play('jump');
    }

    spawnT -= dt;
    if (spawnT <= 0) {
      enemies.push({ x: 80 + Math.random() * (W - 160), y: 60, vx: (Math.random() - 0.5) * 110, vy: 95 + wave * 14, hp: 1 });
      spawnT = Math.max(0.35, 1.0 - wave * 0.08);
    }

    for (const l of lasers) l.y += l.vy * dt;
    lasers = lasers.filter((l) => l.y > -20);

    for (let i = enemies.length - 1; i >= 0; i--) {
      const en = enemies[i];
      en.x += en.vx * dt; en.y += en.vy * dt;
      if (en.x < 40 || en.x > W - 40) en.vx *= -1;
      let hit = false;
      for (let j = lasers.length - 1; j >= 0; j--) {
        if (Math.hypot(lasers[j].x - en.x, lasers[j].y - en.y) < 26) {
          lasers.splice(j, 1);
          hit = true;
          break;
        }
      }
      if (hit) {
        enemies.splice(i, 1);
        score += 100;
        wave = 1 + Math.floor(score / 800);
        WS_SFX.play('stomp');
        boom(en.x, en.y, '#facc15', 12);
        updateHud();
      } else if (en.y > H + 20 || Math.hypot(en.x - ship.x, en.y - ship.y) < 34) {
        enemies.splice(i, 1);
        shields = Math.max(0, shields - 1);
        WS_SFX.play('fail');
        boom(ship.x, ship.y, '#ef4444', 14);
        updateHud();
      }
    }
    particles = particles.filter((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; return p.life > 0; });
  }

  function draw() {
    ctx.fillStyle = CFG.theme.bg || '#020617';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#e2e8f0';
    for (const s of stars) ctx.fillRect(s.x, s.y, s.s, s.s);

    ctx.fillStyle = '#38bdf8';
    for (const l of lasers) ctx.fillRect(l.x - 3, l.y - 12, 6, 22);

    for (const en of enemies) {
      ctx.fillStyle = CFG.theme.enemy || '#f43f5e';
      ctx.beginPath(); ctx.moveTo(en.x, en.y + 18); ctx.lineTo(en.x - 20, en.y - 14); ctx.lineTo(en.x + 20, en.y - 14); ctx.closePath(); ctx.fill();
    }

    ctx.fillStyle = CFG.theme.ship || '#38bdf8';
    ctx.beginPath(); ctx.moveTo(ship.x, ship.y - 26); ctx.lineTo(ship.x - 22, ship.y + 18); ctx.lineTo(ship.x + 22, ship.y + 18); ctx.closePath(); ctx.fill();

    for (const p of particles) {
      ctx.fillStyle = p.color; ctx.globalAlpha = Math.max(0, p.life * 2);
      ctx.fillRect(p.x - 3, p.y - 3, 6, 6);
    }
    ctx.globalAlpha = 1;
  }

  let last = performance.now();
  function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; step(dt); draw(); requestAnimationFrame(loop); }
  reset();
  requestAnimationFrame(loop);
})();