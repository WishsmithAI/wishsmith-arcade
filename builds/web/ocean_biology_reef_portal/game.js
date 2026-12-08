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

  const CFG = {"id":"ocean_biology_reef_portal","title":"Coral Reef Biology Portal","subject":"Ocean Biology","theme":{"bg":"#0c4a6e","ground":"#0284c7"},"stations":[{"label":"Symbiosis","x":370,"y":295,"question":"Which stinging reef home protects Clownfish from predators?","choices":["Sea Anemone","Kelp Forest","Driftwood Log"],"answer":0,"explain":"Clownfish have a special mucus coat so they can live safely inside sea anemones!"},{"label":"Reef Zones","x":655,"y":435,"question":"Why do shallow coral reefs need bright sunlight?","choices":["Coral algae make food from light","To melt ocean ice","To help crabs fly"],"answer":0,"explain":"Tiny algae inside coral polyps use sunlight for photosynthesis to feed the reef!"},{"label":"Marine Mammals","x":960,"y":295,"question":"How do Dolphins and Baby Whales breathe in the ocean?","choices":["Through fish gills","By surfacing for air with lungs","Through their fins"],"answer":1,"explain":"Dolphins and whales are marine mammals with lungs that breathe air through a blowhole!"}]};
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const scoreBox = document.getElementById('score-box');
  const subBox = document.getElementById('sub-box');
  const hintBox = document.getElementById('hint-box');
  const W = 1280, H = 720;

  let player = { x: 200, y: 420 };
  let stations = CFG.stations.map((s) => ({ ...s, solved: false }));
  let keys = new Set();

  function nearest() {
    let best = null, bd = 120;
    for (const s of stations) {
      const d = Math.hypot(player.x - s.x, player.y - s.y);
      if (d < bd) { bd = d; best = s; }
    }
    return best;
  }

  function updateHud() {
    const done = stations.filter((s) => s.solved).length;
    scoreBox.textContent = 'Stars: ' + done + ' / ' + stations.length;
    if (done >= stations.length) {
      subBox.textContent = 'PORTAL MASTERED! All ' + stations.length + ' ' + CFG.subject + ' stations complete!';
      return;
    }
    const n = nearest();
    if (n && !n.solved) {
      subBox.textContent = n.question;
      hintBox.textContent = n.choices.map((c, i) => '[' + (i + 1) + '] ' + c).join('   ·   ');
    } else {
      subBox.textContent = 'Walk to a glowing yellow ' + CFG.subject + ' station!';
      hintBox.textContent = 'WASD / Arrows: Walk · Keys 1 / 2 / 3: Answer Question';
    }
  }

  function answer(idx) {
    WS_SFX.unlock();
    const n = nearest();
    if (!n || n.solved) return;
    if (idx === n.answer) {
      n.solved = true;
      const done = stations.filter((s) => s.solved).length;
      WS_SFX.play(done >= stations.length ? 'victory' : 'coin');
      subBox.textContent = 'CORRECT! ' + (n.explain || 'Great job!');
    } else {
      WS_SFX.play('fail');
      subBox.textContent = 'Almost! Try another answer for: ' + n.question;
    }
    updateHud();
  }

  window.addEventListener('keydown', (e) => {
    WS_SFX.unlock();
    keys.add(e.code);
    if (e.code === 'Digit1') answer(0);
    if (e.code === 'Digit2') answer(1);
    if (e.code === 'Digit3') answer(2);
    if (e.code === 'KeyR') { stations.forEach((s) => { s.solved = false; }); player = { x: 200, y: 420 }; updateHud(); }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));

  function step(dt) {
    let dx = 0, dy = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) dx -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) dx += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW')) dy -= 1;
    if (keys.has('ArrowDown') || keys.has('KeyS')) dy += 1;
    const len = Math.hypot(dx, dy);
    if (len > 0) {
      player.x = Math.max(80, Math.min(W - 80, player.x + (dx / len) * 280 * dt));
      player.y = Math.max(140, Math.min(H - 90, player.y + (dy / len) * 280 * dt));
      updateHud();
    }
  }

  function draw() {
    const t = CFG.theme;
    ctx.fillStyle = t.bg || '#1e3a5f';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = t.ground || '#15803d';
    ctx.beginPath(); ctx.roundRect(70, 120, 1140, 510, 32); ctx.fill();

    for (const s of stations) {
      ctx.fillStyle = s.solved ? '#22c55e' : '#facc15';
      ctx.beginPath(); ctx.arc(s.x, s.y, 44, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 14px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(s.label, s.x, s.y + 5);
    }

    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.arc(player.x, player.y, 22, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.stroke();
  }

  let last = performance.now();
  function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; step(dt); draw(); requestAnimationFrame(loop); }
  updateHud();
  requestAnimationFrame(loop);
})();