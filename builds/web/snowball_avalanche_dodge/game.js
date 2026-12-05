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

  const CFG = {"id":"snowball_avalanche_dodge","title":"Snowball Avalanche Arena","theme":{"bg":"#0c4a6e","meteor":"#bae6fd"}};
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const scoreBox = document.getElementById('score-box');
  const subBox = document.getElementById('sub-box');
  const W = 1280, H = 720;

  let player, meteors, star, stars, alive, elapsed, dashT, keys = new Set();

  function spawnStar() { star = { x: 140 + Math.random() * (W - 280), y: 140 + Math.random() * (H - 260) }; }

  function reset() {
    player = { x: 640, y: 375, r: 18 };
    meteors = Array.from({ length: 6 }, (_, i) => ({
      x: i % 2 ? 120 : W - 120,
      y: 140 + i * 85,
      vx: (i % 2 ? 1 : -1) * (150 + i * 20),
      vy: (i % 3 ? 1 : -1) * (130 + i * 15),
      r: 22,
    }));
    stars = 0; alive = true; elapsed = 0; dashT = 0;
    spawnStar();
    subBox.textContent = 'Dodge bouncing meteors & grab golden stars!';
  }

  window.addEventListener('keydown', (e) => {
    WS_SFX.unlock();
    keys.add(e.code);
    if (e.code === 'Space' && alive && dashT <= 0) { dashT = 0.25; WS_SFX.play('boost'); }
    if (e.code === 'KeyR') reset();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));

  function step(dt) {
    if (!alive) return;
    elapsed += dt;
    if (dashT > 0) dashT -= dt;
    let dx = 0, dy = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) dx -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) dx += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW')) dy -= 1;
    if (keys.has('ArrowDown') || keys.has('KeyS')) dy += 1;
    const len = Math.hypot(dx, dy);
    const sp = dashT > 0 ? 540 : 310;
    if (len > 0) {
      player.x = Math.max(50, Math.min(W - 50, player.x + (dx / len) * sp * dt));
      player.y = Math.max(95, Math.min(H - 65, player.y + (dy / len) * sp * dt));
    }

    for (const m of meteors) {
      m.x += m.vx * dt; m.y += m.vy * dt;
      if (m.x < 50 || m.x > W - 50) { m.vx *= -1; WS_SFX.play('bank'); }
      if (m.y < 95 || m.y > H - 65) { m.vy *= -1; WS_SFX.play('bank'); }
      if (Math.hypot(m.x - player.x, m.y - player.y) < m.r + player.r - 4) {
        alive = false;
        WS_SFX.play('fail');
        subBox.textContent = 'METEOR HIT! Survived ' + elapsed.toFixed(1) + 's · Press R to Retry';
      }
    }

    if (Math.hypot(star.x - player.x, star.y - player.y) < 34) {
      stars++;
      WS_SFX.play('coin', 1 + Math.min(6, stars) * 0.08);
      spawnStar();
    }
    scoreBox.textContent = 'Stars: ' + stars + ' · Time: ' + elapsed.toFixed(1) + 's';
  }

  function draw() {
    ctx.fillStyle = CFG.theme.bg || '#090d16';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.arc(star.x, star.y, 15, 0, Math.PI * 2); ctx.fill();
    for (const m of meteors) {
      ctx.fillStyle = CFG.theme.meteor || '#f97316';
      ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3; ctx.stroke();
    }
    ctx.fillStyle = dashT > 0 ? '#fde047' : '#38bdf8';
    ctx.beginPath(); ctx.arc(player.x, player.y, player.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
  }

  let last = performance.now();
  function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; step(dt); draw(); requestAnimationFrame(loop); }
  reset();
  requestAnimationFrame(loop);
})();