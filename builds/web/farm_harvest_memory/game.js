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

  const CFG = {"id":"farm_harvest_memory","title":"Farm Harvest Memory Match","theme":{"bg":"#451a03"},"symbols":["CARROT","CHEESE","APPLE","CORN","BREAD","MILK"]};
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const scoreBox = document.getElementById('score-box');
  const subBox = document.getElementById('sub-box');
  const W = 1280, H = 720;
  const CARD_COLORS = ['#38bdf8', '#4ade80', '#facc15', '#f472b6', '#fb923c', '#c084fc'];

  let cards = [], cur = 0, first = -1, second = -1, lockT = 0, pairs = 0, flips = 0;

  function reset() {
    const deck = [];
    CFG.symbols.forEach((sym, i) => { deck.push({ sym, col: CARD_COLORS[i % 6] }); deck.push({ sym, col: CARD_COLORS[i % 6] }); });
    for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    cards = deck.map((d, idx) => ({ ...d, idx, open: false, matched: false }));
    cur = 0; first = -1; second = -1; lockT = 0; pairs = 0; flips = 0;
    updateHud();
  }

  function updateHud() {
    scoreBox.textContent = 'Pairs: ' + pairs + ' / ' + CFG.symbols.length + ' · Flips: ' + flips;
    subBox.textContent = pairs >= CFG.symbols.length ? 'ALL PAIRS MATCHED! Press R to Play Again!' : 'Find matching pairs!';
  }

  function flip(idx) {
    WS_SFX.unlock();
    if (lockT > 0 || !cards[idx] || cards[idx].open || cards[idx].matched) return;
    cards[idx].open = true;
    flips++;
    WS_SFX.play('putt');
    if (first < 0) { first = idx; }
    else {
      second = idx;
      if (cards[first].sym === cards[second].sym) {
        cards[first].matched = true;
        cards[second].matched = true;
        pairs++;
        first = -1; second = -1;
        WS_SFX.play(pairs >= CFG.symbols.length ? 'victory' : 'coin');
      } else {
        lockT = 0.7;
        WS_SFX.play('bank');
      }
    }
    updateHud();
  }

  window.addEventListener('keydown', (e) => {
    if (e.code === 'ArrowRight' || e.code === 'KeyD') cur = (cur + 1) % 12;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') cur = (cur + 11) % 12;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') cur = (cur + 4) % 12;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') cur = (cur + 8) % 12;
    if (e.code === 'Space' || e.code === 'KeyE') flip(cur);
    if (e.code === 'KeyR') reset();
  });

  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * (W / rect.width);
    const my = (e.clientY - rect.top) * (H / rect.height);
    for (let i = 0; i < 12; i++) {
      const c = i % 4, r = Math.floor(i / 4);
      const x = 310 + c * 170, y = 135 + r * 165;
      if (mx >= x && mx <= x + 145 && my >= y && my <= y + 140) { cur = i; flip(i); }
    }
  });

  function step(dt) {
    if (lockT > 0) {
      lockT -= dt;
      if (lockT <= 0 && first >= 0 && second >= 0) {
        cards[first].open = false;
        cards[second].open = false;
        first = -1; second = -1;
      }
    }
  }

  function draw() {
    ctx.fillStyle = CFG.theme.bg || '#0f172a';
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 12; i++) {
      const card = cards[i];
      const c = i % 4, r = Math.floor(i / 4);
      const x = 310 + c * 170, y = 135 + r * 165;
      ctx.fillStyle = (card.open || card.matched) ? card.col : '#1e293b';
      ctx.beginPath(); ctx.roundRect(x, y, 145, 140, 14); ctx.fill();
      ctx.strokeStyle = i === cur ? '#fde047' : '#334155';
      ctx.lineWidth = i === cur ? 5 : 2;
      ctx.stroke();
      ctx.fillStyle = (card.open || card.matched) ? '#0f172a' : '#64748b';
      ctx.font = 'bold 24px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText((card.open || card.matched) ? card.sym : '?', x + 72, y + 78);
    }
  }

  let last = performance.now();
  function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; step(dt); draw(); requestAnimationFrame(loop); }
  reset();
  requestAnimationFrame(loop);
})();