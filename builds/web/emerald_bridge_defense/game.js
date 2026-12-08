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

  const CFG = {"id":"emerald_bridge_defense","title":"Emerald River Crossing TD","theme":{"bg":"#064e3b","road":"#0284c7"},"path":[[80,220],[400,220],[560,480],[860,480],[980,240],[1160,240]],"pads":[[260,320],[490,320],[700,380],[820,360],[1040,350],[700,180]]};
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const scoreBox = document.getElementById('score-box');
  const subBox = document.getElementById('sub-box');
  const W = 1280, H = 720;

  const TOWERS = [
    { name: 'Archer', cost: 50, range: 210, dmg: 18, rate: 0.55, color: '#38bdf8' },
    { name: 'Cannon', cost: 75, range: 175, dmg: 38, rate: 1.15, color: '#f97316' },
    { name: 'Frost', cost: 65, range: 190, dmg: 12, rate: 0.75, slow: 0.5, color: '#a855f7' },
  ];

  let gold, lives, wave, selectedPad, selectedType, pads, enemies, bullets, spawnTimer, toSpawn, won;

  function reset() {
    gold = 120;
    lives = 10;
    wave = 1;
    selectedPad = 0;
    selectedType = 0;
    pads = CFG.pads.map((p) => ({ x: p[0], y: p[1], tower: null, cd: 0 }));
    enemies = [];
    bullets = [];
    toSpawn = 6;
    spawnTimer = 0.6;
    won = false;
    updateHud();
  }

  function updateHud() {
    scoreBox.textContent = 'Gold: ' + gold + ' · Lives: ' + lives + ' · Selected: ' + TOWERS[selectedType].name;
    subBox.textContent = won ? 'KEEP SAVED! Press R to Replay' : (lives <= 0 ? 'KEEP BREACHED! Press R' : 'Wave ' + wave + ' / 5');
  }

  function placeTower(padIdx) {
    const pad = pads[padIdx];
    const spec = TOWERS[selectedType];
    if (!pad || pad.tower || gold < spec.cost) return;
    gold -= spec.cost;
    pad.tower = { ...spec };
    WS_SFX.play('putt');
    updateHud();
  }

  window.addEventListener('keydown', (e) => {
    WS_SFX.unlock();
    if (e.code === 'ArrowRight' || e.code === 'KeyD') selectedPad = (selectedPad + 1) % pads.length;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') selectedPad = (selectedPad - 1 + pads.length) % pads.length;
    if (e.code === 'Digit1') { selectedType = 0; updateHud(); }
    if (e.code === 'Digit2') { selectedType = 1; updateHud(); }
    if (e.code === 'Digit3') { selectedType = 2; updateHud(); }
    if (e.code === 'Space' || e.code === 'KeyE') placeTower(selectedPad);
    if (e.code === 'KeyR') reset();
  });

  canvas.addEventListener('pointerdown', (e) => {
    WS_SFX.unlock();
    const rect = canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * (W / rect.width);
    const my = (e.clientY - rect.top) * (H / rect.height);
    pads.forEach((p, i) => { if (Math.hypot(p.x - mx, p.y - my) < 36) { selectedPad = i; placeTower(i); } });
  });

  function step(dt) {
    if (won || lives <= 0) return;
    if (toSpawn > 0) {
      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        const hp = 35 + wave * 22;
        enemies.push({ x: CFG.path[0][0], y: CFG.path[0][1], wp: 1, hp, maxHp: hp, speed: 78 + wave * 9, slowT: 0 });
        toSpawn--;
        spawnTimer = 1.15;
      }
    } else if (enemies.length === 0) {
      if (wave < 5) { wave++; toSpawn = 5 + wave * 2; spawnTimer = 1.2; gold += 45; WS_SFX.play('coin'); updateHud(); }
      else { won = true; WS_SFX.play('victory'); updateHud(); }
    }

    for (let i = enemies.length - 1; i >= 0; i--) {
      const en = enemies[i];
      if (en.slowT > 0) en.slowT -= dt;
      const target = CFG.path[en.wp];
      const dx = target[0] - en.x, dy = target[1] - en.y;
      const d = Math.hypot(dx, dy);
      const sp = en.speed * (en.slowT > 0 ? 0.5 : 1.0);
      if (d < 8) {
        en.wp++;
        if (en.wp >= CFG.path.length) {
          enemies.splice(i, 1);
          lives = Math.max(0, lives - 1);
          WS_SFX.play('fail');
          updateHud();
        }
      } else {
        en.x += (dx / d) * sp * dt;
        en.y += (dy / d) * sp * dt;
      }
    }

    for (const p of pads) {
      if (!p.tower) continue;
      p.cd = Math.max(0, p.cd - dt);
      if (p.cd <= 0) {
        const target = enemies.find((e) => Math.hypot(e.x - p.x, e.y - p.y) <= p.tower.range);
        if (target) {
          bullets.push({ x: p.x, y: p.y, target, dmg: p.tower.dmg, slow: p.tower.slow || 0, color: p.tower.color });
          p.cd = p.tower.rate;
          WS_SFX.play('bank');
        }
      }
    }

    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      if (!enemies.includes(b.target)) { bullets.splice(i, 1); continue; }
      const dx = b.target.x - b.x, dy = b.target.y - b.y;
      const d = Math.hypot(dx, dy);
      if (d < 16) {
        b.target.hp -= b.dmg;
        if (b.slow) b.target.slowT = 2.0;
        if (b.target.hp <= 0) {
          enemies.splice(enemies.indexOf(b.target), 1);
          gold += 18;
          WS_SFX.play('stomp');
          updateHud();
        }
        bullets.splice(i, 1);
      } else {
        b.x += (dx / d) * 460 * dt;
        b.y += (dy / d) * 460 * dt;
      }
    }
  }

  function draw() {
    const t = CFG.theme;
    ctx.fillStyle = t.bg || '#14532d';
    ctx.fillRect(0, 0, W, H);

    // Road path
    ctx.strokeStyle = t.road || '#a16207';
    ctx.lineWidth = 54;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    CFG.path.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
    ctx.stroke();

    // Keep at end of path
    const end = CFG.path[CFG.path.length - 1];
    ctx.fillStyle = '#475569';
    ctx.fillRect(end[0] - 28, end[1] - 42, 56, 84);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(end[0] - 12, end[1] - 12, 24, 24);

    // Build pads & towers
    pads.forEach((p, i) => {
      ctx.fillStyle = p.tower ? p.tower.color : '#334155';
      ctx.beginPath(); ctx.arc(p.x, p.y, 26, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = i === selectedPad ? '#fde047' : '#94a3b8';
      ctx.lineWidth = i === selectedPad ? 4 : 2;
      ctx.stroke();
    });

    // Enemies
    for (const en of enemies) {
      ctx.fillStyle = en.slowT > 0 ? '#60a5fa' : '#ef4444';
      ctx.beginPath(); ctx.arc(en.x, en.y, 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(en.x - 16, en.y - 24, 32, 5);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(en.x - 16, en.y - 24, 32 * Math.max(0, en.hp / en.maxHp), 5);
    }

    for (const b of bullets) {
      ctx.fillStyle = b.color;
      ctx.beginPath(); ctx.arc(b.x, b.y, 6, 0, Math.PI * 2); ctx.fill();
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