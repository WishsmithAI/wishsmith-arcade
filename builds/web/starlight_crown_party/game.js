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

  const CFG = {"id":"starlight_crown_party","title":"Starlight Crown Party Medley","theme":{"bg_top":"#312e81","bg_bottom":"#0f172a","arena":"#1e1b4b"},"contestants":[{"name":"You","color":"#38bdf8"},{"name":"Sir Clank","color":"#fb923c"},{"name":"Arcana","color":"#c084fc"},{"name":"Shade","color":"#4ade80"}]};
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const roundSub = document.getElementById('round-sub');
  const scoreBox = document.getElementById('score-box');
  const W = 1280, H = 720;
  const CX = 640, CY = 375;

  const ROUNDS = [
    { name: 'Coin Dash Arena', duration: 15, desc: 'Grab gold coins & mega-stars!' },
    { name: 'Falling Tile Survival', duration: 15, desc: 'Avoid shaking tiles before they drop!' },
    { name: 'Bumper Ring Knockout', duration: 15, desc: 'Dash-bump rivals off the sky ring!' },
    { name: 'Star Sprint Finale', duration: 15, desc: 'Grab the crown stars for 3x points!' },
  ];

  let roundIdx = 0;
  let phase = 'play'; // play | podium
  let roundTimer = 15;
  let players = [];
  let items = [];
  let tiles = [];
  let particles = [];
  let flashAlpha = 0;
  let flashColor = '#fde047';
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

  function triggerDash() {
    if (phase !== 'play') return;
    const h = players[0];
    if (h && h.alive && h.dashCd <= 0) {
      const sp = Math.hypot(h.vx, h.vy);
      const dx = sp > 10 ? h.vx / sp : 1;
      const dy = sp > 10 ? h.vy / sp : 0;
      h.vx = dx * 560;
      h.vy = dy * 560;
      h.dashCd = 0.85;
      flashAlpha = 0.14;
      flashColor = '#38bdf8';
      WS_SFX.play('boost');
      burst(h.x, h.y, '#38bdf8', 8);
      if (window.WS_JUICE) window.WS_JUICE.shake(4, 0.1);
    }
  }

  function initMedley() {
    roundIdx = 0;
    phase = 'play';
    flashAlpha = 0;
    players = CFG.contestants.map((c, i) => ({
      id: i,
      name: c.name,
      color: c.color,
      isHuman: i === 0,
      score: 0,
      x: CX + (i % 2 ? 120 : -120),
      y: CY + (i < 2 ? -90 : 90),
      vx: 0, vy: 0,
      dashCd: 0,
      alive: true,
    }));
    startRound(0);
  }

  function startRound(idx) {
    roundIdx = idx;
    roundTimer = ROUNDS[idx].duration;
    items = [];
    tiles = [];
    players.forEach((p, i) => {
      p.x = CX + (i % 2 ? 140 : -140);
      p.y = CY + (i < 2 ? -95 : 95);
      p.vx = 0; p.vy = 0; p.alive = true; p.dashCd = 0;
    });
    if (idx === 0 || idx === 3) {
      for (let i = 0; i < 12; i++) spawnItem(idx === 3);
    } else if (idx === 1) {
      for (let gx = 0; gx < 6; gx++) {
        for (let gy = 0; gy < 4; gy++) {
          tiles.push({ x: CX - 240 + gx * 80, y: CY - 160 + gy * 80, w: 76, h: 76, state: 'solid', timer: 1.5 + Math.random() * 8 });
        }
      }
    }
    WS_SFX.play('go');
    updateHud();
  }

  function spawnItem(isStar) {
    items.push({
      x: CX - 290 + Math.random() * 580,
      y: CY - 170 + Math.random() * 340,
      value: isStar ? 3 : 1,
      star: isStar,
    });
  }

  function burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 60 + Math.random() * 190;
      particles.push({ x, y, vx: Math.cos(a)*sp, vy: Math.sin(a)*sp, life: 0.5, color });
    }
  }

  function updateHud() {
    if (phase === 'podium') {
      const sorted = [...players].sort((a, b) => b.score - a.score);
      roundSub.textContent = 'PODIUM! Winner: ' + sorted[0].name + ' (' + sorted[0].score + ' pts) · Press R to Replay';
      scoreBox.textContent = sorted.map((p) => p.name + ':' + p.score).join(' | ');
    } else {
      const r = ROUNDS[roundIdx];
      roundSub.textContent = 'Round ' + (roundIdx + 1) + '/4: ' + r.name + ' — ' + r.desc;
      scoreBox.textContent = 'Time: ' + Math.ceil(roundTimer) + 's · ' + players.map((p) => p.name + ':' + p.score).join(' · ');
    }
  }

  window.addEventListener('keydown', (e) => {
    WS_SFX.unlock();
    keys.add(e.code);
    if (e.code === 'KeyR') initMedley();
    if (e.code === 'Space' || e.code === 'KeyE') triggerDash();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));

  function step(dt) {
    const gp = pollGamepad();
    if (gp.justPressed) { WS_SFX.unlock(); triggerDash(); }
    if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 1.1);
    if (phase !== 'play') return;
    roundTimer -= dt;
    if (roundTimer <= 0) {
      if (roundIdx + 1 < ROUNDS.length) startRound(roundIdx + 1);
      else {
        phase = 'podium';
        WS_SFX.play('victory');
        if (window.WS_JUICE && players[0]) window.WS_JUICE.saveBest(players[0].score);
        updateHud();
      }
      return;
    }

    // Update falling tiles (Round 2)
    if (roundIdx === 1) {
      for (const tl of tiles) {
        tl.timer -= dt;
        if (tl.state === 'solid' && tl.timer < 1.2) tl.state = 'shake';
        if (tl.state === 'shake' && tl.timer <= 0) { tl.state = 'gone'; WS_SFX.play('bump'); }
      }
    }

    // Move players (human + 3 AI rivals)
    for (const p of players) {
      if (!p.alive) continue;
      p.dashCd = Math.max(0, p.dashCd - dt);
      let ax = 0, ay = 0;
      if (p.isHuman) {
        if (keys.has('ArrowLeft') || keys.has('KeyA') || gp.left) ax -= 1;
        if (keys.has('ArrowRight') || keys.has('KeyD') || gp.right) ax += 1;
        if (keys.has('ArrowUp') || keys.has('KeyW') || gp.up) ay -= 1;
        if (keys.has('ArrowDown') || keys.has('KeyS') || gp.down) ay += 1;
        if (gp.ax !== 0) ax += gp.ax;
        if (gp.ay !== 0) ay += gp.ay;
      } else {
        // Smart rival AI per round
        if ((roundIdx === 0 || roundIdx === 3) && items.length > 0) {
          let best = items[0], bestD = 1e9;
          for (const it of items) {
            const d = Math.hypot(it.x - p.x, it.y - p.y);
            if (d < bestD) { bestD = d; best = it; }
          }
          ax = best.x - p.x; ay = best.y - p.y;
        } else if (roundIdx === 1) {
          const safe = tiles.find((t) => t.state === 'solid');
          if (safe) { ax = (safe.x + 38) - p.x; ay = (safe.y + 38) - p.y; }
        } else {
          const target = players[(p.id + 1) % players.length];
          ax = target.x - p.x; ay = target.y - p.y;
        }
      }
      const len = Math.hypot(ax, ay);
      if (len > 0.01) {
        const sp = p.isHuman ? 285 : (210 + p.id * 16);
        p.vx += ((ax / len) * sp - p.vx) * Math.min(1, dt * 7);
        p.vy += ((ay / len) * sp - p.vy) * Math.min(1, dt * 7);
      } else {
        p.vx *= Math.pow(0.84, dt * 60);
        p.vy *= Math.pow(0.84, dt * 60);
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (roundIdx === 2) {
        // Bumper ring knockout check
        if (Math.hypot(p.x - CX, p.y - CY) > 250) {
          p.alive = false;
          WS_SFX.play('fail');
          burst(p.x, p.y, p.color, 18);
          if (window.WS_JUICE) {
            window.WS_JUICE.shake(7, 0.16);
            window.WS_JUICE.popup(p.x, p.y - 24, 'OUT!', '#fb7185');
          }
          players.filter((o) => o.alive).forEach((o) => { o.score += 2; });
        }
      } else {
        p.x = Math.max(CX - 330, Math.min(CX + 330, p.x));
        p.y = Math.max(CY - 195, Math.min(CY + 195, p.y));
      }

      if (roundIdx === 1) {
        const onSafe = tiles.some((t) => t.state !== 'gone' && p.x >= t.x && p.x <= t.x + t.w && p.y >= t.y && p.y <= t.y + t.h);
        if (!onSafe) {
          p.alive = false;
          WS_SFX.play('fail');
          if (window.WS_JUICE) {
            window.WS_JUICE.shake(6, 0.14);
            window.WS_JUICE.popup(p.x, p.y - 24, 'FELL!', '#fb7185');
          }
          players.filter((o) => o.alive).forEach((o) => { o.score += 2; });
        }
      }
    }

    // Player-to-player bump collisions
    for (let i = 0; i < players.length; i++) {
      for (let j = i + 1; j < players.length; j++) {
        const a = players[i], b = players[j];
        if (!a.alive || !b.alive) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        if (d < 40 && d > 0.01) {
          const nx = dx / d, ny = dy / d;
          const force = roundIdx === 2 ? 320 : 180;
          a.vx -= nx * force; a.vy -= ny * force;
          b.vx += nx * force; b.vy += ny * force;
          WS_SFX.play('bump');
          if (window.WS_JUICE) window.WS_JUICE.shake(roundIdx === 2 ? 6 : 3, 0.12);
        }
      }
    }

    // Collect items
    if (roundIdx === 0 || roundIdx === 3) {
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        for (const p of players) {
          if (p.alive && Math.hypot(p.x - it.x, p.y - it.y) < 30) {
            p.score += it.value;
            WS_SFX.play('coin', it.star ? 1.35 : 1.0);
            burst(it.x, it.y, '#fde047', 10);
            if (p.isHuman) {
              flashAlpha = 0.16;
              flashColor = it.star ? '#fde047' : '#38bdf8';
              if (window.WS_JUICE) window.WS_JUICE.popup(it.x, it.y - 16, '+' + it.value, it.star ? '#fde047' : '#fbbf24');
            }
            items.splice(i, 1);
            spawnItem(roundIdx === 3);
            break;
          }
        }
      }
    }

    particles = particles.filter((pt) => { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt; return pt.life > 0; });
    updateHud();
  }

  function draw(dt) {
    const shook = window.WS_JUICE ? window.WS_JUICE.beginFrame(ctx, dt || 0.016) : false;
    const t = CFG.theme;
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, t.bg_top || '#312e81');
    grad.addColorStop(1, t.bg_bottom || '#1e1b4b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Arena floor with crisp drop-shadow
    if (roundIdx === 2) {
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 20;
      ctx.shadowOffsetY = 8;
      ctx.fillStyle = t.arena || '#334155';
      ctx.beginPath(); ctx.arc(CX, CY, 250, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = '#facc15'; ctx.lineWidth = 6; ctx.stroke();
    } else if (roundIdx === 1) {
      for (const tl of tiles) {
        if (tl.state === 'gone') continue;
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.35)';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetY = 5;
        ctx.fillStyle = tl.state === 'shake' ? '#f97316' : (t.arena || '#10b981');
        const jx = tl.state === 'shake' ? (Math.random() - 0.5) * 5 : 0;
        ctx.fillRect(tl.x + jx, tl.y, tl.w, tl.h);
        ctx.restore();
      }
    } else {
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 20;
      ctx.shadowOffsetY = 8;
      ctx.fillStyle = t.arena || '#1e293b';
      ctx.beginPath(); ctx.roundRect(CX - 350, CY - 215, 700, 430, 24); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4; ctx.stroke();
    }

    // Items
    for (const it of items) {
      ctx.save();
      ctx.shadowColor = it.star ? 'rgba(253,224,71,0.65)' : 'rgba(245,158,11,0.45)';
      ctx.shadowBlur = 10;
      ctx.fillStyle = it.star ? '#fde047' : '#f59e0b';
      ctx.beginPath(); ctx.arc(it.x, it.y, it.star ? 16 : 11, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Contestants
    for (const p of players) {
      if (!p.alive) continue;
      ctx.save();
      ctx.shadowColor = 'rgba(15,23,42,0.45)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 4;
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, 20, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = p.isHuman ? '#ffffff' : '#0f172a';
      ctx.lineWidth = p.isHuman ? 4 : 2;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(p.name, p.x, p.y - 26);
    }

    for (const pt of particles) {
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = Math.max(0, pt.life * 2);
      ctx.fillRect(pt.x - 3, pt.y - 3, 6, 6);
    }
    ctx.globalAlpha = 1;

    // Subtle vignette + score/dash flash
    const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, H * 0.36, W * 0.5, H * 0.5, W * 0.65);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(15,23,42,0.34)');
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
  initMedley();
  requestAnimationFrame(loop);
})();