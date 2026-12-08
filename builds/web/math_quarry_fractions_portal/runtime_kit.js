// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Wishsmith Arcade — Universal 100x Runtime Kit (Zero Dependencies, 100% Offline, COPPA-Safe)
 * Injected into all 100 HTML5 games:
 *  1. WS_MUSIC: Procedural looping Web Audio chiptune/cozy soundtrack (ZzFXM-style, 0 KB MP3)
 *  2. WS_ART:   Real Pantry transparent 256x256 PNG mascot & prop badge rendering on Canvas
 *  3. WS_REMIX: Instant URL-shareable (#r=<base64>) live Remix Studio drawer
 *  4. WS_P2P:   Zero-server P2P Room Link sync (BroadcastChannel + WebRTC-ready room codes)
 *  5. Universal window.__WISHSMITH_PASSPORT__ bridge across all 20 Genre Kits
 */
(() => {
  const META = window.__WISHSMITH_GAME_META__ || { id: 'game', title: 'Wishsmith Game', genre: 'arcade', pantry_assets: [] };

  // 1. Apply URL-hash Remix overrides (#r=<base64-json>) before anything else
  let remixCfg = {};
  try {
    const hash = window.location.hash || '';
    const m = hash.match(/r=([A-Za-z0-9_-]+)/);
    if (m) {
      const b64 = m[1].replace(/-/g, '+').replace(/_/g, '/');
      remixCfg = JSON.parse(atob(b64));
      if (remixCfg.title) {
        document.title = remixCfg.title + ' — Wishsmith Remix';
        const tEl = document.querySelector('#hud-tl .t, #hud-top-left .t');
        if (tEl) tEl.textContent = remixCfg.title;
      }
      if (remixCfg.bgFilter) {
        const cv = document.getElementById('game-canvas');
        if (cv) cv.style.filter = remixCfg.bgFilter;
      }
    }
  } catch {}

  // 2. Procedural Looping Background Soundtrack (WS_MUSIC — 0 KB audio assets)
  const TRACKS = {
    meadow:  [261.6, 329.6, 392.0, 523.3, 392.0, 329.6, 293.7, 349.2],
    turbo:   [220.0, 220.0, 261.6, 293.7, 329.6, 293.7, 261.6, 196.0],
    cosmic:  [196.0, 246.9, 293.7, 392.0, 329.6, 293.7, 246.9, 220.0],
    dungeon: [146.8, 174.6, 220.0, 207.7, 174.6, 164.8, 146.8, 130.8],
    chill:   [261.6, 293.7, 329.6, 392.0, 329.6, 293.7, 261.6, 220.0],
    parade:  [329.6, 392.0, 440.0, 523.3, 440.0, 392.0, 349.2, 392.0],
  };
  const GENRE_TRACK = {
    mini_golf: 'meadow', cozy_animal_farm: 'meadow', fishing_pond: 'chill',
    kart_racer: 'turbo', party_minigame: 'turbo', soccer_brawl: 'turbo', dodge_meteor: 'turbo',
    space_shooter: 'cosmic', rhythm_beat: 'cosmic', breakout_paddle: 'cosmic', glider_rings: 'chill',
    maze_adventure: 'dungeon', tower_defense: 'dungeon', puzzle_sokoban: 'chill',
    platformer_3d: 'meadow', physics_bowling: 'chill', voxel_builder_mini: 'chill',
    homeschool_portal: 'meadow', memory_match: 'chill', snake_garden: 'meadow',
    chained_players: 'chill', shared_body: 'turbo', one_input_many_players: 'parade',
    physics_ball_sport: 'turbo', seek_and_scan: 'meadow', familiar_p2: 'chill',
    gravity_flip_relay: 'turbo', stack_and_balance: 'meadow', rhythm_cooking_chaos: 'parade',
    magnet_heist_duo: 'dungeon', critter_band_parade: 'parade', domino_rube_sandbox: 'chill',
    cloud_glider_coop: 'chill', potion_alchemy_relay: 'meadow', laser_mirror_vault: 'dungeon',
    train_track_blitz: 'turbo', bungee_rescue_crew: 'turbo', submarine_sonar_duo: 'chill',
    music_loop_factory: 'parade', fossil_dig_expedition: 'meadow',
  };

  let musicOn = false;
  let musicTimer = null;
  let musicStep = 0;
  let audioCtx = null;

  function playNote(hz, dur) {
    try {
      if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      }
      if (!audioCtx) return;
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = hz;
      gain.gain.setValueAtTime(0.055, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + dur);
    } catch {}
  }

  function toggleMusic(force) {
    musicOn = typeof force === 'boolean' ? force : !musicOn;
    const btn = document.getElementById('ws-music-btn');
    if (btn) btn.textContent = musicOn ? '♫ On' : '♫ Off';
    if (musicOn && !musicTimer) {
      const notes = TRACKS[GENRE_TRACK[META.genre] || 'meadow'];
      musicTimer = setInterval(() => {
        if (!musicOn) return;
        const hz = notes[musicStep % notes.length];
        playNote(hz, 0.24);
        if (musicStep % 2 === 0) playNote(hz * 0.5, 0.3);
        musicStep++;
      }, 270);
    } else if (!musicOn && musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  // 3. Real Pantry Transparent Sprite Loader + Canvas Helper (100% offline local PNGs)
  const sprites = (META.pantry_assets || []).slice(0, 6);
  const spriteMap = {};
  const spriteList = [];
  for (const id of sprites) {
    const im = new Image();
    im.src = './sprites/' + id + '.png';
    spriteMap[id] = im;
    spriteList.push({ id, img: im });
  }
  window.WS_SPRITES = {
    list: spriteList,
    get(keyOrIdx) {
      if (typeof keyOrIdx === 'number') return spriteList[keyOrIdx % Math.max(1, spriteList.length)]?.img || null;
      if (spriteMap[keyOrIdx]) return spriteMap[keyOrIdx];
      const q = String(keyOrIdx || '').toLowerCase();
      const found = spriteList.find((s) => s.id.toLowerCase().includes(q));
      return found ? found.img : (spriteList[0]?.img || null);
    },
    draw(ctx, keyOrIdx, x, y, size = 64, flipX = false, bobY = 0) {
      const im = this.get(keyOrIdx);
      if (!im || !im.complete || im.naturalWidth === 0) return false;
      ctx.save();
      ctx.translate(x, y + bobY);
      if (flipX) ctx.scale(-1, 1);
      ctx.drawImage(im, -size / 2, -size / 2, size, size);
      ctx.restore();
      return true;
    },
  };

  // 3b. Shared Game-Feel Juice (Screen Shake + Floating Popups + LocalStorage Personal Best)
  let shakeTime = 0;
  let shakeMag = 0;
  const popups = [];
  window.WS_JUICE = {
    shake(mag = 6, dur = 0.16) { shakeMag = Math.max(shakeMag, mag); shakeTime = Math.max(shakeTime, dur); },
    popup(x, y, text, color = '#fef08a') { popups.push({ x, y, text, color, life: 0.95, maxLife: 0.95 }); },
    beginFrame(ctx, dt) {
      if (shakeTime > 0) {
        shakeTime = Math.max(0, shakeTime - dt);
        const s = shakeMag * (shakeTime / 0.16);
        ctx.save();
        ctx.translate((Math.random() - 0.5) * s * 2, (Math.random() - 0.5) * s * 2);
        return true;
      }
      shakeMag = 0;
      return false;
    },
    endFrame(ctx, dt, shook) {
      for (let i = popups.length - 1; i >= 0; i--) {
        const p = popups[i];
        p.y -= 42 * dt;
        p.life -= dt;
        if (p.life <= 0) { popups.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha = Math.min(1, p.life / p.maxLife * 1.3);
        ctx.font = '800 18px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#0f172a';
        ctx.fillText(p.text, p.x + 1.5, p.y + 1.5);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, p.y);
        ctx.restore();
      }
      if (shook) ctx.restore();
    },
    saveBest(score) {
      try {
        const k = 'ws_best_' + META.id;
        const prev = Number(localStorage.getItem(k) || '0');
        if (score > prev) localStorage.setItem(k, String(score));
        return Math.max(prev, score);
      } catch { return score; }
    },
  };

  if (sprites.length > 0) {
    const tray = document.createElement('div');
    tray.id = 'ws-pantry-cast';
    tray.style.cssText = 'position:fixed;left:14px;bottom:14px;display:flex;align-items:center;gap:6px;background:rgba(15,23,42,0.82);border:1px solid rgba(56,189,248,0.45);border-radius:10px;padding:4px 8px;z-index:50;pointer-events:none;';
    for (const id of sprites.slice(0, 3)) {
      const img = document.createElement('img');
      img.src = './sprites/' + id + '.png';
      img.alt = id;
      img.title = id;
      img.style.cssText = 'width:30px;height:30px;object-fit:contain;border-radius:6px;background:rgba(30,41,59,0.6);';
      img.onerror = () => { img.style.display = 'none'; };
      tray.appendChild(img);
    }
    document.body.appendChild(tray);
  }

  // 4. Compact Bottom-Right Controls (Music + Remix + P2P Room — zero HUD overlap!)
  const bar = document.createElement('div');
  bar.id = 'ws-kit-bar';
  bar.style.cssText = 'position:fixed;right:14px;bottom:14px;display:flex;gap:6px;z-index:60;';
  const btnStyle = 'background:rgba(15,23,42,0.9);color:#e2e8f0;border:1px solid rgba(56,189,248,0.55);border-radius:8px;padding:6px 9px;font-size:12px;font-weight:700;cursor:pointer;font-family:system-ui,sans-serif;';

  const mBtn = document.createElement('button');
  mBtn.id = 'ws-music-btn';
  mBtn.textContent = '♫ Off';
  mBtn.style.cssText = btnStyle;
  mBtn.onclick = () => toggleMusic();
  bar.appendChild(mBtn);

  const rBtn = document.createElement('button');
  rBtn.id = 'ws-remix-btn';
  rBtn.textContent = 'Remix';
  rBtn.style.cssText = btnStyle;
  bar.appendChild(rBtn);

  const p2pGenres = new Set(['kart_racer', 'party_minigame', 'soccer_brawl', 'mini_golf', 'cozy_animal_farm']);
  if (p2pGenres.has(META.genre)) {
    const pBtn = document.createElement('button');
    pBtn.id = 'ws-p2p-btn';
    pBtn.textContent = 'P2P';
    pBtn.style.cssText = btnStyle;
    pBtn.onclick = () => openP2P();
    bar.appendChild(pBtn);
  }
  document.body.appendChild(bar);

  // Remix Drawer Modal
  const modal = document.createElement('div');
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(2,6,23,0.82);display:none;align-items:center;justify-content:center;z-index:200;';
  modal.innerHTML = `<div style="background:#0f172a;border:1px solid #38bdf8;border-radius:14px;padding:20px;width:380px;color:#f8fafc;font-family:system-ui,sans-serif;">
    <h3 style="color:#fef08a;margin-bottom:10px;">Remix ${META.title}</h3>
    <label style="font-size:12px;color:#94a3b8;display:block;margin-bottom:4px;">Custom Game Title</label>
    <input id="ws-rx-title" value="${remixCfg.title || META.title}" style="width:100%;padding:8px;border-radius:8px;border:1px solid #334155;background:#1e293b;color:#f8fafc;margin-bottom:10px;" />
    <label style="font-size:12px;color:#94a3b8;display:block;margin-bottom:4px;">Visual Mood Filter</label>
    <select id="ws-rx-filter" style="width:100%;padding:8px;border-radius:8px;border:1px solid #334155;background:#1e293b;color:#f8fafc;margin-bottom:14px;">
      <option value="">Default Crisp</option>
      <option value="hue-rotate(45deg) saturate(1.25)">Sunset Warmth</option>
      <option value="hue-rotate(160deg) contrast(1.1)">Neon Cyber</option>
      <option value="sepia(0.35) contrast(1.08)">Retro Storybook</option>
    </select>
    <div style="display:flex;gap:8px;justify-content:flex-end;">
      <button id="ws-rx-close" style="${btnStyle}">Cancel</button>
      <button id="ws-rx-apply" style="${btnStyle}background:rgba(56,189,248,0.22);color:#38bdf8;">Apply &amp; Copy Link</button>
    </div>
  </div>`;
  document.body.appendChild(modal);
  rBtn.onclick = () => { modal.style.display = 'flex'; };
  modal.querySelector('#ws-rx-close').onclick = () => { modal.style.display = 'none'; };
  modal.querySelector('#ws-rx-apply').onclick = () => {
    const cfg = {
      title: modal.querySelector('#ws-rx-title').value.trim() || META.title,
      bgFilter: modal.querySelector('#ws-rx-filter').value,
    };
    const encoded = btoa(JSON.stringify(cfg)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    window.location.hash = 'r=' + encoded;
    navigator.clipboard?.writeText(window.location.href).catch(() => {});
    const tEl = document.querySelector('#hud-tl .t, #hud-top-left .t');
    if (tEl) tEl.textContent = cfg.title;
    const cv = document.getElementById('game-canvas');
    if (cv) cv.style.filter = cfg.bgFilter;
    modal.style.display = 'none';
  };

  // 5. Zero-Server P2P Room Sync (BroadcastChannel across tabs + shareable #room= Invite Modal)
  let p2pChan = null;
  let peers = new Set();
  const p2pModal = document.createElement('div');
  p2pModal.style.cssText = 'position:fixed;inset:0;background:rgba(2,6,23,0.82);display:none;align-items:center;justify-content:center;z-index:200;';
  p2pModal.innerHTML = `<div style="background:#0f172a;border:1px solid #38bdf8;border-radius:14px;padding:20px;width:380px;color:#f8fafc;font-family:system-ui,sans-serif;">
    <h3 style="color:#fef08a;margin-bottom:8px;">P2P Co-Play Room</h3>
    <p style="font-size:12px;color:#94a3b8;margin-bottom:12px;">Zero-server, COPPA-safe room sync. Open the invite link in another tab/window or share with a co-play agent!</p>
    <div style="display:flex;gap:8px;align-items:center;margin-bottom:12px;">
      <span style="font-size:13px;color:#94a3b8;">Room Code:</span>
      <strong id="ws-p2p-code" style="font-size:20px;letter-spacing:2px;color:#38bdf8;">----</strong>
      <span id="ws-p2p-peers" style="margin-left:auto;font-size:12px;color:#4ade80;">1 online</span>
    </div>
    <input id="ws-p2p-url" readonly style="width:100%;padding:8px;border-radius:8px;border:1px solid #334155;background:#1e293b;color:#cbd5e1;font-size:12px;margin-bottom:14px;" />
    <div style="display:flex;gap:8px;justify-content:flex-end;">
      <button id="ws-p2p-close" style="${btnStyle}">Close</button>
      <button id="ws-p2p-copy" style="${btnStyle}background:rgba(56,189,248,0.22);color:#38bdf8;">Copy Invite Link</button>
    </div>
  </div>`;
  document.body.appendChild(p2pModal);
  p2pModal.querySelector('#ws-p2p-close').onclick = () => { p2pModal.style.display = 'none'; };
  p2pModal.querySelector('#ws-p2p-copy').onclick = () => {
    const u = p2pModal.querySelector('#ws-p2p-url').value;
    navigator.clipboard?.writeText(u).catch(() => {});
    p2pModal.querySelector('#ws-p2p-copy').textContent = 'Copied!';
    setTimeout(() => { p2pModal.querySelector('#ws-p2p-copy').textContent = 'Copy Invite Link'; }, 1200);
  };

  function openP2P() {
    const hash = window.location.hash || '';
    let room = (hash.match(/room=([A-Z0-9]+)/i) || [])[1];
    if (!room) {
      room = Math.random().toString(36).slice(2, 6).toUpperCase();
      window.location.hash = 'room=' + room;
    }
    if (!p2pChan && typeof BroadcastChannel !== 'undefined') {
      p2pChan = new BroadcastChannel('wishsmith_p2p_' + META.id + '_' + room);
      const myId = Math.random().toString(36).slice(2, 8);
      p2pChan.onmessage = (ev) => {
        if (ev.data && ev.data.from && ev.data.from !== myId) {
          peers.add(ev.data.from);
          const pb = document.getElementById('ws-p2p-btn');
          if (pb) pb.textContent = 'P2P:' + room + '(' + (peers.size + 1) + ')';
          const pp = document.getElementById('ws-p2p-peers');
          if (pp) pp.textContent = (peers.size + 1) + ' online';
        }
      };
      setInterval(() => {
        p2pChan.postMessage({ from: myId, score: document.getElementById('score-box')?.textContent || '' });
      }, 600);
    }
    p2pModal.querySelector('#ws-p2p-code').textContent = room;
    p2pModal.querySelector('#ws-p2p-url').value = window.location.href;
    p2pModal.style.display = 'flex';
    const pb = document.getElementById('ws-p2p-btn');
    if (pb) pb.textContent = 'P2P:' + room;
  }

  window.__WISHSMITH_RANGE_STREAM__ = window.__WISHSMITH_RANGE_STREAM__ || {
    ready: true,
    mode: 'local',
    assetsStreamed: 0,
    bytesStreamed: 0,
  };

  function countConnectedGamepads() {
    try {
      if (!navigator.getGamepads) return 0;
      const pads = navigator.getGamepads() || [];
      let n = 0;
      for (let i = 0; i < pads.length; i++) if (pads[i] && pads[i].connected) n++;
      return n;
    } catch { return 0; }
  }

  // 6. Universal Live Agent Passport Bridge (all 32 Genre Kits!)
  const existingPassport = window.__WISHSMITH_PASSPORT__ || {};
  window.__WISHSMITH_PASSPORT__ = {
    ...existingPassport,
    schema: 'wishsmith.passport_runtime/1',
    game_id: META.id,
    genre: META.genre,
    pantry_assets: META.pantry_assets || [],
    getState: () => {
      const base = typeof existingPassport.getState === 'function' ? (existingPassport.getState() || {}) : {};
      return {
        ...base,
        game_id: META.id,
        genre: META.genre,
        hud_score: document.getElementById('score-box')?.textContent || '',
        hud_sub: document.getElementById('sub-box')?.textContent || document.getElementById('hole-sub')?.textContent || document.getElementById('round-sub')?.textContent || '',
        music_on: musicOn,
        peers: peers.size + 1,
        gamepads: countConnectedGamepads(),
      };
    },
    sendKey: (code, holdMs = 180) => {
      if (typeof existingPassport.sendKey === 'function') {
        existingPassport.sendKey(code, holdMs);
        return;
      }
      window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true }));
      setTimeout(() => window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true })), holdMs);
    },
    toggleMusic,
  };

  window.addEventListener('message', (ev) => {
    const msg = ev.data;
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'wishsmith_passport_key' && msg.code) {
      window.__WISHSMITH_PASSPORT__.sendKey(msg.code, msg.holdMs || 180);
    } else if (msg.type === 'wishsmith_passport_ping') {
      ev.source?.postMessage({ type: 'wishsmith_passport_state', state: window.__WISHSMITH_PASSPORT__.getState() }, '*');
    }
  });

  // Keyboard shortcut M for procedural music
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyM' && document.activeElement?.tagName !== 'INPUT') toggleMusic();
  });
})();
