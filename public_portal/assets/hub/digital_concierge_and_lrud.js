// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Wishsmith 10-Foot Calm TV LRUD Focus, Digital Concierge, Micro-Remix & Apple 4.7.5 Age-Ceiling Gate.
(function (r, f) {
  const api = f();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (r && typeof r === 'object') r.WishsmithConciergeLRUD = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const AGE_4_IDS = ['G02','G04','G05','G06','G07','G10','G12','G14','G16','G17','G18','G20'];
  const AGE_9_IDS = ['G01','G03','G08','G09','G11','G13','G15','G19'];
  const RANK = { '4+': 4, '9+': 9 };
  const CONCIERGE_PRESETS = {
    '5min_waiting_room': { id: '5min_waiting_room', label: '5-Min Waiting Room', subtitle: 'Silent-safe 1-hand quick play', lufsNote: '-23 LUFS / Silent-Safe', gameIds: ['G20','G17','G14','G05','G06','G02'] },
    couch_coop_2_4p: { id: 'couch_coop_2_4p', label: 'Couch Co-Op (2-4P)', subtitle: 'Shared-screen teamwork & tabletop', lufsNote: '-23 LUFS Family Mix', gameIds: ['G04','G12','G08','G13','G15'] },
    calm_wind_down: { id: 'calm_wind_down', label: 'Calm Wind-Down', subtitle: 'Zero-timer -23 LUFS sanctuaries', lufsNote: '-23 LUFS Calm Guarantee', gameIds: ['G20','G14','G02'] },
    weekend_campaign: { id: 'weekend_campaign', label: 'Weekend Campaign', subtitle: 'Deep multi-stage 3D campaigns', lufsNote: '20-25 Stage Campaigns', gameIds: ['G01','G07','G19','G18','G11'] }
  };
  const REMIX_BOUNDS = {
    gravity: { min: 0.5, max: 1.8, step: 0.05, def: 1.0, label: 'Gravity' },
    scale: { min: 0.7, max: 1.5, step: 0.05, def: 1.0, label: 'World Scale' },
    speedAssist: { min: 0.5, max: 1.5, step: 0.05, def: 1.0, label: 'Speed Assist' },
    palette: { min: 0, max: 5, step: 1, def: 0, label: 'Color Palette' }
  };
  const CALM_TOKENS = {
    focusTimingNormal: '220ms ease-out', focusTimingCalm: '0ms',
    ringColor: '#6ee7f9', ringShadow: '0 0 0 4px rgba(110,231,249,.28),0 10px 24px rgba(15,23,42,.38)'
  };
  const D = typeof document !== 'undefined' ? document : null;
  const W = typeof window !== 'undefined' ? window : null;
  const emit = (n, d) => { if (W && W.dispatchEvent && typeof CustomEvent === 'function') try { W.dispatchEvent(new CustomEvent(n, { detail: d })); } catch (_) {} };

  // Apple Guideline 4.7.5 Age-Ceiling Gate
  let ageCeil = '9+';
  const ageSubs = new Set();
  const inferAgeRating = (g) => (g && (g.ageRating === '4+' || g.ageRating === '9+') ? g.ageRating : (AGE_9_IDS.includes(String((g && (g.id || g.genreId)) || g || '').toUpperCase()) ? '9+' : '4+'));
  const formatAgeBadge = (x) => ((typeof x === 'string' && RANK[x] ? x : inferAgeRating(x)) === '9+' ? 'Ages 9+' : 'Ages 4+');
  const renderAgeBadgeHtml = (x) => { const r = typeof x === 'string' && RANK[x] ? x : inferAgeRating(x); return `<span class="ws-age-badge ws-age-${r === '9+' ? '9' : '4'}" data-age-rating="${r}" aria-label="${formatAgeBadge(r)}">${r}</span>`; };
  const isGameAllowedByAge = (g, c) => (RANK[inferAgeRating(g)] || 4) <= (RANK[c || ageCeil] || 9);
  const filterGamesByAge = (games, c) => (Array.isArray(games) ? games : []).filter((g) => isGameAllowedByAge(g, c || ageCeil));
  const createParentGateChallenge = (seed) => { const s = Number.isFinite(seed) ? Math.abs(seed | 0) : (Date.now() % 97), a = 3 + (s % 6), b = 4 + ((s * 3 + 2) % 5); return { prompt: `Parent Check: What is ${a} x ${b}?`, expected: a * b }; };

  function applyDomAgeFilter(rootEl, c) {
    const cap = c || ageCeil, sc = rootEl && rootEl.querySelectorAll ? rootEl : D;
    if (!sc) return 0;
    let v = 0;
    sc.querySelectorAll('[data-game-age]').forEach((el) => {
      const ok = isGameAllowedByAge({ ageRating: el.getAttribute('data-game-age') }, cap);
      el.hidden = !ok; el.style.display = ok ? '' : 'none'; if (ok) v++;
    });
    return v;
  }

  function setAgeCeiling(next, o = {}) {
    const t = next === '4+' ? '4+' : '9+';
    if (t === '9+' && ageCeil === '4+' && !o.parentVerified && (o.answer === undefined || Number(o.answer) !== Number(o.expected))) {
      return { ok: false, ceiling: ageCeil, reason: 'parent_gate_required' };
    }
    ageCeil = t;
    try { if (typeof localStorage !== 'undefined') localStorage.setItem('ws_age_ceiling', t); } catch (_) {}
    if (D) applyDomAgeFilter(D, t);
    emit('wishsmith:age-ceiling', { ceiling: t });
    ageSubs.forEach((fn) => { try { fn(t); } catch (_) {} });
    return { ok: true, ceiling: ageCeil };
  }

  // Zero-Telemetry Digital Concierge Matchmaker
  function matchConcierge(pid, games, o = {}) {
    const p = CONCIERGE_PRESETS[pid];
    if (!p) return { preset: null, gameIds: [], games: [] };
    const cap = o.ageCeiling || ageCeil;
    const gameIds = p.gameIds.filter((id) => isGameAllowedByAge(id, cap));
    if (!Array.isArray(games)) return { preset: p, gameIds, games: [] };
    const m = Object.create(null);
    for (const g of games) { const k = String(g.id || g.genreId || '').toUpperCase(); if (k) m[k] = g; }
    return { preset: p, gameIds, games: gameIds.map((id) => m[id]).filter((g) => g && isGameAllowedByAge(g, cap)) };
  }

  // 60 FPS Tactile Micro-Remix Sliders
  const remix = { gravity: 1.0, scale: 1.0, speedAssist: 1.0, palette: 0 };
  const remixSubs = new Set();
  const clampR = (k, v) => {
    const b = REMIX_BOUNDS[k]; if (!b) return v;
    const n = Number(v); if (!Number.isFinite(n)) return b.def;
    const s = Math.round((Math.max(b.min, Math.min(b.max, n)) - b.min) / b.step) * b.step + b.min;
    return k === 'palette' ? Math.round(s) : Math.round(s * 1e3) / 1e3;
  };
  const getMicroRemix = () => ({ ...remix });
  function setMicroRemix(patch) {
    if (!patch || typeof patch !== 'object') return getMicroRemix();
    let ch = false;
    for (const k of Object.keys(REMIX_BOUNDS)) if (k in patch) { const nx = clampR(k, patch[k]); if (nx !== remix[k]) { remix[k] = nx; ch = true; } }
    const snap = getMicroRemix();
    if (ch) { emit('wishsmith:micro-remix', snap); remixSubs.forEach((fn) => { try { fn(snap); } catch (_) {} }); }
    return snap;
  }

  function mountMicroRemixPanel(el) {
    if (!el || !D) return null;
    el.innerHTML = ''; const inputs = {};
    for (const [k, b] of Object.entries(REMIX_BOUNDS)) {
      const row = D.createElement('label'), lbl = D.createElement('span'), inp = D.createElement('input');
      row.className = 'ws-remix-row'; row.setAttribute('data-lrud-focusable', 'true');
      lbl.textContent = `${b.label}: ${remix[k]}`;
      Object.assign(inp, { type: 'range', min: String(b.min), max: String(b.max), step: String(b.step), value: String(remix[k]) });
      inp.setAttribute('aria-label', b.label);
      inp.addEventListener('input', () => { lbl.textContent = `${b.label}: ${setMicroRemix({ [k]: Number(inp.value) })[k]}`; });
      row.append(lbl, inp); el.appendChild(row); inputs[k] = inp;
    }
    return { inputs, getState: getMicroRemix };
  }

  // 2D Spatial TV/D-Pad Focus (@bbc/tv-lrud-spatial)
  function computeSpatialNext(cur, cands, dir) {
    if (!cur || !Array.isArray(cands) || !cands.length) return null;
    const cx = cur.left + cur.width * 0.5, cy = cur.top + cur.height * 0.5, hz = dir === 'left' || dir === 'right', sg = (dir === 'right' || dir === 'down') ? 1 : -1;
    let best = null, bestS = Infinity;
    for (const c of cands) {
      const r = c && c.rect; if (!r || (r.width <= 0 && r.height <= 0)) continue;
      const nx = r.left + r.width * 0.5, ny = r.top + r.height * 0.5;
      const p = hz ? (nx - cx) * sg : (ny - cy) * sg; if (p <= 1) continue;
      const o = hz ? Math.abs(ny - cy) : Math.abs(nx - cx);
      const ov = hz ? (r.top < cur.bottom && r.bottom > cur.top) : (r.left < cur.right && r.right > cur.left);
      const s = p + o * (ov ? 1.0 : 2.6) + Math.hypot(p, o) * 0.12;
      if (s < bestS) { bestS = s; best = c.node !== undefined ? c.node : c; }
    }
    return best;
  }

  function injectStyles() {
    if (!D || !D.head || D.getElementById('ws-lrud-calm-style')) return;
    const st = D.createElement('style'); st.id = 'ws-lrud-calm-style';
    st.textContent = `:root{--ws-lrud-timing:${CALM_TOKENS.focusTimingNormal}}[data-calm-mode="true"]{--ws-lrud-timing:${CALM_TOKENS.focusTimingCalm}}[data-lrud-focusable]{transition:transform var(--ws-lrud-timing),box-shadow var(--ws-lrud-timing)}[data-lrud-focusable]:focus,[data-lrud-focusable].ws-lrud-focused{outline:3px solid ${CALM_TOKENS.ringColor};outline-offset:3px;box-shadow:${CALM_TOKENS.ringShadow};transform:scale(1.02)}[data-calm-mode="true"] [data-lrud-focusable]:focus,[data-calm-mode="true"] [data-lrud-focusable].ws-lrud-focused{transform:none}.ws-age-badge{display:inline-flex;padding:2px 7px;border-radius:999px;font:700 11px/1.2 system-ui,sans-serif}.ws-age-4{background:#0f766e;color:#f0fdfa;border:1px solid #5eead4}.ws-age-9{background:#4338ca;color:#eef2ff;border:1px solid #a5b4fc}`;
    D.head.appendChild(st);
  }

  function createLrudController(o = {}) {
    const sel = o.selector || '[data-lrud-focusable]', rootEl = o.root || D;
    let calm = Boolean(o.calmMode), focused = null;
    injectStyles();
    const getVis = () => {
      if (!rootEl || !rootEl.querySelectorAll) return [];
      const out = [];
      rootEl.querySelectorAll(sel).forEach((el) => {
        if (el.hidden || el.disabled || el.getAttribute('aria-hidden') === 'true') return;
        const rect = el.getBoundingClientRect && el.getBoundingClientRect();
        if (rect && (rect.width > 0 || rect.height > 0)) out.push({ node: el, rect });
      });
      return out;
    };
    const setFocus = (el) => {
      if (!el) return null;
      if (focused && focused.classList) focused.classList.remove('ws-lrud-focused');
      focused = el; if (el.classList) el.classList.add('ws-lrud-focused');
      if (el.focus) { try { el.focus({ preventScroll: false }); } catch (_) { el.focus(); } }
      emit('wishsmith:lrud-focus', { element: el }); return el;
    };
    const moveFocus = (dir) => {
      const list = getVis(); if (!list.length) return null;
      const cur = focused || (D ? D.activeElement : null);
      const item = list.find((c) => c.node === cur);
      if (!item) return setFocus(list[0].node);
      const nx = computeSpatialNext(item.rect, list.filter((c) => c.node !== item.node), dir);
      return nx ? setFocus(nx) : item.node;
    };
    const setCalmMode = (v) => { calm = Boolean(v); if (D && D.documentElement) D.documentElement.setAttribute('data-calm-mode', calm ? 'true' : 'false'); };
    const onKey = (e) => {
      const dir = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[e.key];
      if (dir) { e.preventDefault(); moveFocus(dir); }
      else if ((e.key === 'Enter' || e.key === ' ') && focused && focused.tagName !== 'INPUT' && focused.click) { e.preventDefault(); focused.click(); }
    };
    if (o.bindKeyboard !== false && W && W.addEventListener) W.addEventListener('keydown', onKey);
    setCalmMode(calm);
    return {
      moveFocus, setFocus, setCalmMode, getFocused: () => focused, isCalmMode: () => calm,
      getTimingToken: () => (calm ? CALM_TOKENS.focusTimingCalm : CALM_TOKENS.focusTimingNormal),
      dispose: () => { if (W && W.removeEventListener) W.removeEventListener('keydown', onKey); }
    };
  }

  return Object.freeze({
    CONCIERGE_PRESETS, REMIX_BOUNDS, CALM_TOKENS, AGE_4_IDS, AGE_9_IDS,
    computeSpatialNext, createLrudController, matchConcierge, getMicroRemix, setMicroRemix,
    resetMicroRemix: () => setMicroRemix({ gravity: 1.0, scale: 1.0, speedAssist: 1.0, palette: 0 }),
    onMicroRemix: (fn) => { remixSubs.add(fn); return () => remixSubs.delete(fn); },
    mountMicroRemixPanel, inferAgeRating, formatAgeBadge, renderAgeBadgeHtml,
    isGameAllowedByAge, filterGamesByAge, createParentGateChallenge, setAgeCeiling,
    getAgeCeiling: () => ageCeil, onAgeCeiling: (fn) => { ageSubs.add(fn); return () => ageSubs.delete(fn); },
    applyDomAgeFilter
  });
});
