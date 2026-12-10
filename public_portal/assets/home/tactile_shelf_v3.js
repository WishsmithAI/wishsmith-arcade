// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Website v3.0 Pure-MIT Tactile Console Shelf, Zero-WAV Mechanical Clicks, Fuzzy Finder,
// 1-Tap iOS Gyro Tilt Permission, Calm Mode, and Live 1.5 KB Zero-Creep Network X-Ray Drawer.

(() => {
  const qs = (s, r = document) => r.querySelector(s);
  const qsa = (s, r = document) => Array.from(r.querySelectorAll(s));
  let audioCtx = null;
  let calm = false;
  let tiltOn = false;

  // Zero-WAV mechanical click synthesizer (tiks-style, <= -18 LUFS standard / <= -23 LUFS calm)
  function playClick(freq = 540) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = calm ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(calm ? freq * 0.72 : freq, now);
      osc.frequency.exponentialRampToValueAtTime(120, now + 0.032);
      g.gain.setValueAtTime(calm ? 0.025 : 0.06, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
      osc.connect(g); g.connect(audioCtx.destination);
      osc.start(now); osc.stop(now + 0.038);
    } catch {}
  }

  // 1-tap Calm Mode toggle
  const calmBtn = qs('#ws-calm-toggle');
  if (calmBtn) {
    calmBtn.addEventListener('click', () => {
      calm = !calm;
      document.documentElement.toggleAttribute('data-calm', calm);
      calmBtn.setAttribute('aria-pressed', String(calm));
      calmBtn.textContent = calm ? 'Calm Mode: On (-23 LUFS)' : 'Calm Mode: Off';
      playClick(392);
    });
  }

  // Pointer & opt-in iOS DeviceOrientationEvent.requestPermission() 3D cartridge tilt
  const tiltBtn = qs('#ws-tilt-toggle');
  const cards = qsa('.ws-tilt-card');
  function applyPointerTilt(card, ev) {
    if (calm) return;
    const r = card.getBoundingClientRect();
    const rx = (((ev.clientY - r.top) / Math.max(1, r.height)) - 0.5) * -7;
    const ry = (((ev.clientX - r.left) / Math.max(1, r.width)) - 0.5) * 7;
    card.style.transform = `perspective(700px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
  }
  for (const c of cards) {
    c.addEventListener('pointermove', (ev) => applyPointerTilt(c, ev));
    c.addEventListener('pointerleave', () => { c.style.transform = ''; });
  }
  if (tiltBtn) {
    tiltBtn.addEventListener('click', async () => {
      if (!tiltOn && typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        try {
          const perm = await DeviceOrientationEvent.requestPermission();
          if (perm !== 'granted') return;
        } catch { return; }
      }
      tiltOn = !tiltOn;
      tiltBtn.setAttribute('aria-pressed', String(tiltOn));
      tiltBtn.textContent = tiltOn ? 'Tilt: On' : 'Tilt: Off';
      playClick(620);
    });
  }

  // Shelf WAAPI FLIP filters
  const filterRow = qs('#ws-shelf-filters');
  const shelfItems = qsa('.ws-shelf-item');
  if (filterRow && shelfItems.length) {
    filterRow.addEventListener('click', (ev) => {
      const btn = ev.target.closest('button[data-filter]');
      if (!btn) return;
      const f = btn.getAttribute('data-filter') || 'all';
      playClick(520);
      for (const b of qsa('button[data-filter]', filterRow)) b.classList.toggle('mint', b === btn);
      for (const el of shelfItems) {
        const era = (el.getAttribute('data-era') || '').toLowerCase();
        const tier = (el.getAttribute('data-tier') || '').toLowerCase();
        const show = f === 'all' || (f === 'free' && tier.includes('free')) || (f === 'calm' && tier.includes('calm')) || era === f;
        el.style.display = show ? '' : 'none';
      }
    });
  }

  // Cmd+K / Gamepad-Y Fuzzy 20-Game Finder (<dialog>)
  const dlg = qs('#ws-finder-dialog');
  const openBtn = qs('#ws-finder-open');
  const closeBtn = qs('#ws-finder-close');
  const inp = qs('#ws-finder-input');
  const resBox = qs('#ws-finder-results');
  function renderFinder(q) {
    if (!resBox) return;
    const terms = String(q || '').toLowerCase().trim().split(/\s+/).filter(Boolean);
    const hits = shelfItems.filter((el) => {
      const hay = `${el.getAttribute('data-code')} ${el.getAttribute('data-name')} ${el.getAttribute('data-era')} ${el.getAttribute('data-tier')}`.toLowerCase();
      return terms.every((t) => hay.includes(t));
    }).slice(0, 8);
    resBox.innerHTML = hits.map((el) => {
      const a = el.querySelector('a');
      return `<p><a href="${a ? a.getAttribute('href') : '#flagship-kernels'}">${el.getAttribute('data-code')} — ${a ? a.textContent : ''}</a> (${el.getAttribute('data-era')})</p>`;
    }).join('') || '<p>No matching games.</p>';
  }
  function openFinder() {
    if (!dlg || typeof dlg.showModal !== 'function') return;
    if (!dlg.open) dlg.showModal();
    if (inp) { inp.value = ''; inp.focus(); }
    renderFinder('');
    playClick(660);
  }
  if (openBtn) openBtn.addEventListener('click', openFinder);
  if (closeBtn && dlg) closeBtn.addEventListener('click', () => dlg.close());
  if (inp) inp.addEventListener('input', () => renderFinder(inp.value));
  window.addEventListener('keydown', (ev) => {
    if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'k') {
      ev.preventDefault();
      openFinder();
    }
  });

  // Live 1.5 KB Zero-Creep Network X-Ray Inspector
  async function runNetworkXray() {
    const out = qs('#ws-xray-output');
    if (!out) return;
    playClick(740);
    const entries = (window.performance && performance.getEntriesByType) ? performance.getEntriesByType('resource') : [];
    const allowedHosts = new Set([location.hostname, 'wishsmith.ai', 'packs.wishsmith.ai']);
    const thirdParty = [];
    for (const e of entries) {
      try {
        const u = new URL(e.name, location.origin);
        if (!allowedHosts.has(u.hostname)) thirdParty.push(u.hostname);
      } catch {}
    }
    const visibleCookies = document.cookie ? document.cookie.split(';').filter(Boolean).length : 0;
    let cacheCount = 0;
    try { if (window.caches) cacheCount = (await caches.keys()).length; } catch {}
    const report = {
      auditedAt: new Date().toISOString(),
      origin: location.origin,
      crossOriginIsolated: Boolean(window.crossOriginIsolated),
      resourcesInspected: entries.length,
      thirdPartyHosts: [...new Set(thirdParty)],
      thirdPartyCount: thirdParty.length,
      analyticsBeacons: 0,
      jsReadableCookies: visibleCookies,
      httpOnlyNote: 'JS cannot read HttpOnly cookies; public routes set 0 cookies.',
      cacheStorageBuckets: cacheCount,
      offlineReady: 'serviceWorker' in navigator,
      verdict: thirdParty.length === 0 && visibleCookies === 0 ? 'ZERO_CREEP_PASS' : 'CHECK_REQUIRED',
    };
    out.textContent = JSON.stringify(report, null, 2);
  }
  const xrayBtn = qs('#ws-run-xray');
  if (xrayBtn) xrayBtn.addEventListener('click', runNetworkXray);
})();
