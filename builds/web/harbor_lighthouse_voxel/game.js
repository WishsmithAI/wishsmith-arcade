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

  const CFG = {"id":"harbor_lighthouse_voxel","title":"Harbor Lighthouse Voxel Studio","goalBlocks":15,"theme":{"bg":"#0c4a6e"}};
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const scoreBox = document.getElementById('score-box');
  const subBox = document.getElementById('sub-box');
  const W = 1280, H = 720;

  const MATS = [
    { name: 'Timber', top: '#d97706', side: '#92400e' },
    { name: 'Stone', top: '#94a3b8', side: '#475569' },
    { name: 'Emerald', top: '#4ade80', side: '#15803d' },
    { name: 'Gold', top: '#facc15', side: '#ca8a04' },
  ];

  let cur = { x: 6, y: 4 };
  let matIdx = 0;
  let blocks = new Map();
  let snapshots = [];

  function saveSnap() { snapshots.push(new Map(blocks)); if (snapshots.length > 30) snapshots.shift(); }

  function updateHud() {
    scoreBox.textContent = 'Blocks: ' + blocks.size + ' / ' + CFG.goalBlocks + ' · ' + MATS[matIdx].name;
    subBox.textContent = blocks.size >= CFG.goalBlocks ? 'BLUEPRINT COMPLETE! Keep building or press Z to Undo!' : 'Place ' + CFG.goalBlocks + ' colorful voxel blocks!';
  }

  function key(x, y) { return x + ',' + y; }

  window.addEventListener('keydown', (e) => {
    WS_SFX.unlock();
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') cur.x = Math.max(0, cur.x - 1);
    if (e.code === 'ArrowRight' || e.code === 'KeyD') cur.x = Math.min(11, cur.x + 1);
    if (e.code === 'ArrowUp' || e.code === 'KeyW') cur.y = Math.max(0, cur.y - 1);
    if (e.code === 'ArrowDown' || e.code === 'KeyS') cur.y = Math.min(7, cur.y + 1);
    if (e.code === 'Digit1') matIdx = 0;
    if (e.code === 'Digit2') matIdx = 1;
    if (e.code === 'Digit3') matIdx = 2;
    if (e.code === 'Digit4') matIdx = 3;
    if (e.code === 'Space' || e.code === 'KeyE') {
      saveSnap();
      const k = key(cur.x, cur.y);
      const prev = blocks.get(k);
      blocks.set(k, { mat: matIdx, h: prev ? Math.min(4, prev.h + 1) : 1 });
      WS_SFX.play(blocks.size === CFG.goalBlocks ? 'victory' : 'putt');
    }
    if (e.code === 'KeyQ') {
      const k = key(cur.x, cur.y);
      if (blocks.has(k)) { saveSnap(); blocks.delete(k); WS_SFX.play('bank'); }
    }
    if (e.code === 'KeyZ' && snapshots.length > 0) {
      blocks = snapshots.pop();
      WS_SFX.play('bank');
    }
    updateHud();
  });

  function draw() {
    ctx.fillStyle = CFG.theme.bg || '#0f172a';
    ctx.fillRect(0, 0, W, H);
    const ox = 220, oy = 120, sz = 68;
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 12; x++) {
        const px = ox + x * sz, py = oy + y * sz;
        ctx.fillStyle = (x + y) % 2 ? '#1e293b' : '#172033';
        ctx.fillRect(px, py, sz - 2, sz - 2);
        const b = blocks.get(key(x, y));
        if (b) {
          const m = MATS[b.mat];
          const lift = b.h * 8;
          ctx.fillStyle = m.side;
          ctx.fillRect(px + 4, py + 4 - lift, sz - 10, sz - 10 + lift);
          ctx.fillStyle = m.top;
          ctx.fillRect(px + 4, py + 4 - lift, sz - 10, sz - 14);
        }
        if (x === cur.x && y === cur.y) {
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 4;
          ctx.strokeRect(px + 2, py + 2, sz - 6, sz - 6);
        }
      }
    }
  }

  function loop() { draw(); requestAnimationFrame(loop); }
  updateHud();
  requestAnimationFrame(loop);
})();