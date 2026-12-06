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
  };
  const GENRE_TRACK = {
    mini_golf: 'meadow', cozy_animal_farm: 'meadow', fishing_pond: 'chill',
    kart_racer: 'turbo', party_minigame: 'turbo', soccer_brawl: 'turbo', dodge_meteor: 'turbo',
    space_shooter: 'cosmic', rhythm_beat: 'cosmic', breakout_paddle: 'cosmic', glider_rings: 'chill',
    maze_adventure: 'dungeon', tower_defense: 'dungeon', puzzle_sokoban: 'chill',
    platformer_3d: 'meadow', physics_bowling: 'chill', voxel_builder_mini: 'chill',
    homeschool_portal: 'meadow', memory_match: 'chill', snake_garden: 'meadow',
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

  // 3. Real Pantry Transparent Sprite Mascot Badge (100% offline local PNGs)
  const sprites = (META.pantry_assets || []).slice(0, 3);
  if (sprites.length > 0) {
    const tray = document.createElement('div');
    tray.id = 'ws-pantry-cast';
    tray.style.cssText = 'position:fixed;left:14px;bottom:14px;display:flex;align-items:center;gap:6px;background:rgba(15,23,42,0.82);border:1px solid rgba(56,189,248,0.45);border-radius:10px;padding:4px 8px;z-index:50;pointer-events:none;';
    for (const id of sprites) {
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

  // 5. Zero-Server P2P Room Sync (BroadcastChannel across tabs + shareable #room= code)
  let p2pChan = null;
  let peers = new Set();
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
        }
      };
      setInterval(() => {
        p2pChan.postMessage({ from: myId, score: document.getElementById('score-box')?.textContent || '' });
      }, 600);
    }
    navigator.clipboard?.writeText(window.location.href).catch(() => {});
    const pb = document.getElementById('ws-p2p-btn');
    if (pb) pb.textContent = 'P2P:' + room;
  }

  // 6. Universal Live Agent Passport Bridge (all 20 Genre Kits!)
  const existingPassport = window.__WISHSMITH_PASSPORT__ || {};
  window.__WISHSMITH_PASSPORT__ = {
    ...existingPassport,
    schema: 'wishsmith.passport_runtime/1',
    game_id: META.id,
    genre: META.genre,
    pantry_assets: META.pantry_assets || [],
    getState: () => ({
      game_id: META.id,
      genre: META.genre,
      hud_score: document.getElementById('score-box')?.textContent || '',
      hud_sub: document.getElementById('sub-box')?.textContent || document.getElementById('hole-sub')?.textContent || document.getElementById('round-sub')?.textContent || '',
      music_on: musicOn,
      peers: peers.size + 1,
    }),
    sendKey: (code, holdMs = 180) => {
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
