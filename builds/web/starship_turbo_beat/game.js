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

  const CFG = {"id":"starship_turbo_beat","title":"Starship Turbo 135 BPM","bpm":135,"theme":{"bg":"#312e81"}};
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const scoreBox = document.getElementById('score-box');
  const subBox = document.getElementById('sub-box');
  const W = 1280, H = 720;
  const HIT_Y = 580;
  const LANES = [460, 580, 700, 820];
  const LANE_COLORS = ['#38bdf8', '#4ade80', '#facc15', '#f472b6'];
  const LANE_LABELS = ['A / <', 'S / v', 'W / ^', 'D / >'];
  const PITCHES = [0.85, 1.0, 1.18, 1.35];

  let notes = [], score = 0, combo = 0, spawnT = 0, flash = [0, 0, 0, 0];

  function reset() {
    notes = [];
    score = 0;
    combo = 0;
    spawnT = 0.2;
    for (let i = 0; i < 4; i++) notes.push({ lane: i, y: 120 + i * 105, hit: false });
    updateHud();
  }

  function updateHud(judge) {
    scoreBox.textContent = 'Score: ' + score + ' · Combo: ' + combo + 'x';
    if (judge) subBox.textContent = judge;
  }

  function hitLane(lane) {
    WS_SFX.unlock();
    flash[lane] = 0.2;
    let best = null, bestD = 999;
    for (const n of notes) {
      if (!n.hit && n.lane === lane) {
        const d = Math.abs(n.y - HIT_Y);
        if (d < bestD) { bestD = d; best = n; }
      }
    }
    if (best && bestD < 58) {
      best.hit = true;
      const perf = bestD < 24;
      combo++;
      score += (perf ? 100 : 50) * Math.min(4, 1 + Math.floor(combo / 5));
      WS_SFX.play('coin', PITCHES[lane]);
      updateHud(perf ? 'PERFECT!!' : 'GOOD!');
    } else {
      combo = 0;
      WS_SFX.play('bank');
      updateHud('MISS');
    }
  }

  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') hitLane(0);
    if (e.code === 'KeyS' || e.code === 'ArrowDown') hitLane(1);
    if (e.code === 'KeyW' || e.code === 'ArrowUp') hitLane(2);
    if (e.code === 'KeyD' || e.code === 'ArrowRight') hitLane(3);
    if (e.code === 'KeyR') reset();
  });

  function step(dt) {
    const beatSec = 60 / CFG.bpm;
    spawnT -= dt;
    if (spawnT <= 0) {
      spawnT = beatSec;
      notes.push({ lane: Math.floor(Math.random() * 4), y: 60, hit: false });
    }
    for (let i = 0; i < 4; i++) flash[i] = Math.max(0, flash[i] - dt);
    for (const n of notes) n.y += 320 * dt;
    notes = notes.filter((n) => !n.hit && n.y < H + 30);
  }

  function draw() {
    const t = CFG.theme;
    ctx.fillStyle = t.bg || '#090d16';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#111827';
    ctx.fillRect(390, 60, 500, 600);

    // Lanes & hit bar
    ctx.fillStyle = 'rgba(250,204,21,0.25)';
    ctx.fillRect(390, HIT_Y - 18, 500, 36);

    LANES.forEach((lx, i) => {
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.beginPath(); ctx.moveTo(lx, 60); ctx.lineTo(lx, 660); ctx.stroke();
      ctx.fillStyle = flash[i] > 0 ? LANE_COLORS[i] : '#1e293b';
      ctx.beginPath(); ctx.arc(lx, HIT_Y, 26, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = LANE_COLORS[i]; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(LANE_LABELS[i], lx, HIT_Y + 46);
    });

    for (const n of notes) {
      ctx.fillStyle = LANE_COLORS[n.lane];
      ctx.beginPath(); ctx.roundRect(LANES[n.lane] - 32, n.y - 12, 64, 24, 10); ctx.fill();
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
  reset();
  requestAnimationFrame(loop);
})();