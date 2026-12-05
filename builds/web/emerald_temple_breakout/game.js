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

  let paddle, ball, bricks, score, lives, combo, keys = new Set();

  function reset() {
    paddle = { x: 560, y: 630, w: 160, h: 18 };
    ball = { x: 640, y: 605, vx: 260, vy: -380, r: 11 };
    bricks = [];
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 11; c++) {
        bricks.push({ x: 115 + c * 96, y: 110 + r * 36, w: 88, h: 26, alive: true, color: COLORS[r] });
      }
    }
    score = 0; lives = 3; combo = 0;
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
    if (lives <= 0 || bricks.every((b) => !b.alive)) return;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) paddle.x = Math.max(40, paddle.x - 560 * dt);
    if (keys.has('ArrowRight') || keys.has('KeyD')) paddle.x = Math.min(W - 40 - paddle.w, paddle.x + 560 * dt);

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
    }

    for (const b of bricks) {
      if (!b.alive) continue;
      if (ball.x + ball.r > b.x && ball.x - ball.r < b.x + b.w && ball.y + ball.r > b.y && ball.y - ball.r < b.y + b.h) {
        b.alive = false;
        ball.vy *= -1;
        combo++;
        score += 50 * Math.min(4, combo);
        WS_SFX.play('coin', 0.9 + Math.min(8, combo) * 0.08);
        if (bricks.every((x) => !x.alive)) WS_SFX.play('victory');
        updateHud();
        break;
      }
    }

    if (ball.y > H + 20) {
      lives--;
      WS_SFX.play('fail');
      ball = { x: paddle.x + paddle.w * 0.5, y: paddle.y - 24, vx: 240, vy: -380, r: 11 };
      updateHud();
    }
  }

  function draw() {
    ctx.fillStyle = CFG.theme.bg || '#090d16';
    ctx.fillRect(0, 0, W, H);
    for (const b of bricks) {
      if (!b.alive) continue;
      ctx.fillStyle = b.color;
      ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 6); ctx.fill();
    }
    ctx.fillStyle = CFG.theme.paddle || '#38bdf8';
    ctx.beginPath(); ctx.roundRect(paddle.x, paddle.y, paddle.w, paddle.h, 8); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2); ctx.fill();
  }

  let last = performance.now();
  function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; step(dt); draw(); requestAnimationFrame(loop); }
  reset();
  requestAnimationFrame(loop);
})();