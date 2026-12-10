// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT
// Wishsmith 4-Seat Universal Input Bus: Gamepad Manager, Radial Deadzone (0.14/0.95),
// Fire OS/Android HID Normalizer, Pointer-Events Dual-Thumbsticks, Generic Diamond SVGs, Calm Rumble Mute & 0-Roll Shake.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root && typeof root === 'object') root.WishsmithInputBus = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const DEFAULT_INNER_DZ = 0.14;
  const DEFAULT_OUTER_DZ = 0.95;
  const MAX_SEATS = 4;

  function applyRadialDeadzone(x, y, inner = DEFAULT_INNER_DZ, outer = DEFAULT_OUTER_DZ) {
    const ix = Number.isFinite(x) ? x : 0, iy = Number.isFinite(y) ? y : 0;
    const mag = Math.hypot(ix, iy);
    if (mag <= inner || outer <= inner) return { x: 0, y: 0, magnitude: 0 };
    const norm = Math.min(1, (mag - inner) / (outer - inner));
    const s = norm / mag;
    return {
      x: Math.round(ix * s * 1e4) / 1e4,
      y: Math.round(iy * s * 1e4) / 1e4,
      magnitude: Math.round(norm * 1e4) / 1e4
    };
  }

  const trigNorm = (v) => (Number.isFinite(v) ? Math.max(0, Math.min(1, (v + 1) * 0.5)) : 0);
  const btnVal = (btns, i) => {
    const b = btns && btns[i];
    return !b ? 0 : (typeof b === 'number' ? b : (b.pressed ? Math.max(1, b.value || 1) : (b.value || 0)));
  };

  function isUsableGamepad(gp) {
    if (!gp || gp.connected === false) return false;
    const axLen = gp.axes ? gp.axes.length || 0 : 0;
    const btLen = gp.buttons ? gp.buttons.length || 0 : 0;
    return axLen > 0 || btLen > 0;
  }

  function normalizeGamepadState(gp, seat, dzIn = DEFAULT_INNER_DZ, dzOut = DEFAULT_OUTER_DZ) {
    const axes = (gp && gp.axes) || [];
    const btns = (gp && gp.buttons) || [];
    const id = String((gp && gp.id) || '').toLowerCase();
    const std = Boolean(gp && gp.mapping === 'standard');
    const hid = !std && (id.includes('fire') || id.includes('amazon') || id.includes('android') || id.includes('hid') || axes.length >= 6);

    let rx = axes[2] || 0, ry = axes[3] || 0;
    let lt = btnVal(btns, 6), rt = btnVal(btns, 7);
    if (!std && axes.length === 5 && btns.length >= 10) {
      rx = axes[4] || 0; ry = axes[3] || 0;
      const z = axes[2] || 0;
      lt = Math.max(lt, z > 0.08 ? z : 0);
      rt = Math.max(rt, z < -0.08 ? -z : 0);
    } else if (hid && axes.length >= 6) {
      if (id.includes('fire')) {
        rx = axes[2] || 0; ry = axes[5] || 0;
        lt = Math.max(lt, trigNorm(axes[3])); rt = Math.max(rt, trigNorm(axes[4]));
      } else {
        lt = Math.max(lt, trigNorm(axes[4])); rt = Math.max(rt, trigNorm(axes[5]));
      }
    }

    const left = applyRadialDeadzone(axes[0] || 0, axes[1] || 0, dzIn, dzOut);
    const right = applyRadialDeadzone(rx, ry, dzIn, dzOut);
    const hatX = !std && axes.length >= 8 ? (axes[6] || 0) : 0;
    const hatY = !std && axes.length >= 8 ? (axes[7] || 0) : 0;

    const south = btnVal(btns, 0) > 0.5, east = btnVal(btns, 1) > 0.5;
    const west = btnVal(btns, 2) > 0.5, north = btnVal(btns, 3) > 0.5;
    const lb = btnVal(btns, 4) > 0.5, rb = btnVal(btns, 5) > 0.5;
    const select = btnVal(btns, 8) > 0.5, start = btnVal(btns, 9) > 0.5;
    const l3 = btnVal(btns, 10) > 0.5, r3 = btnVal(btns, 11) > 0.5;
    const dpadUp = btnVal(btns, 12) > 0.5 || hatY < -0.5;
    const dpadDown = btnVal(btns, 13) > 0.5 || hatY > 0.5;
    const dpadLeft = btnVal(btns, 14) > 0.5 || hatX < -0.5;
    const dpadRight = btnVal(btns, 15) > 0.5 || hatX > 0.5;
    const ltClamped = Math.round(Math.max(0, Math.min(1, lt)) * 1000) / 1000;
    const rtClamped = Math.round(Math.max(0, Math.min(1, rt)) * 1000) / 1000;
    const ltPressed = ltClamped > 0.35, rtPressed = rtClamped > 0.35;

    return {
      connected: Boolean(gp && gp.connected !== false),
      seat, index: gp ? gp.index : -1, id: (gp && gp.id) || '',
      mapping: std ? 'standard' : (hid ? 'hid-normalized' : 'generic'),
      lx: left.x, ly: left.y, rx: right.x, ry: right.y,
      lt: ltClamped, rt: rtClamped,
      a: south, b: east, x: west, y: north,
      south, east, west, north, lb, rb, ltPressed, rtPressed, l3, r3,
      select, start, dpadUp, dpadDown, dpadLeft, dpadRight,
      buttons: {
        south, east, west, north, lb, rb, ltPressed, rtPressed, l3, r3,
        select, start, dpadUp, dpadDown, dpadLeft, dpadRight
      }
    };
  }

  function diamondSvg(active) {
    const pts = [['north',16,6],['east',26,16],['south',16,26],['west',6,16]];
    const body = pts.map(([k, cx, cy]) =>
      `<circle cx="${cx}" cy="${cy}" r="4.5" fill="${k === active ? '#6ee7f9' : 'none'}" stroke="${k === active ? '#f0fdfa' : '#94a3b8'}" stroke-width="1.8"/>`
    ).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="28" height="28" role="img" aria-label="Button ${active}">${body}</svg>`;
  }

  const FACE_BUTTON_SVGS = Object.freeze({
    south: diamondSvg('south'), east: diamondSvg('east'),
    west: diamondSvg('west'), north: diamondSvg('north')
  });

  const TOUCH_GESTURE_SVGS = Object.freeze({
    tap: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="28" height="28" role="img" aria-label="Tap"><circle cx="16" cy="14" r="7" fill="none" stroke="#6ee7f9" stroke-width="2"/><circle cx="16" cy="14" r="2.5" fill="#f0fdfa"/><path d="M16 17v9" stroke="#f0fdfa" stroke-width="2.2" stroke-linecap="round"/></svg>',
    drag: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="28" height="28" role="img" aria-label="Drag"><circle cx="10" cy="16" r="4" fill="#6ee7f9"/><path d="M14 16h11m-4-4 4 4-4 4" fill="none" stroke="#f0fdfa" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    twinStick: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 28" width="42" height="24" role="img" aria-label="Dual Thumbsticks"><circle cx="14" cy="14" r="9" fill="none" stroke="#94a3b8" stroke-width="1.8"/><circle cx="14" cy="14" r="4" fill="#6ee7f9"/><circle cx="34" cy="14" r="9" fill="none" stroke="#94a3b8" stroke-width="1.8"/><circle cx="34" cy="14" r="4" fill="#6ee7f9"/></svg>',
    hold: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="28" height="28" role="img" aria-label="Hold"><circle cx="16" cy="16" r="10" fill="none" stroke="#6ee7f9" stroke-width="2" stroke-dasharray="4 3"/><circle cx="16" cy="16" r="4.5" fill="#f0fdfa"/></svg>'
  });

  function computeZeroRollShake(trauma, timeSec = 0, opts = {}) {
    if (opts.calmMode) return { x: 0, y: 0, roll: 0 };
    const t = Math.max(0, Math.min(1, Number(trauma) || 0));
    if (t <= 0) return { x: 0, y: 0, roll: 0 };
    const sq = t * t;
    const maxPx = Number.isFinite(opts.maxOffsetPx) ? opts.maxOffsetPx : 8;
    const f = Number.isFinite(opts.frequency) ? opts.frequency : 38;
    const x = (Math.sin(timeSec * f) * 0.65 + Math.cos(timeSec * f * 1.73) * 0.35) * maxPx * sq;
    const y = (Math.cos(timeSec * f * 1.31) * 0.65 + Math.sin(timeSec * f * 2.11) * 0.35) * maxPx * sq;
    return { x: Math.round(x * 1000) / 1000, y: Math.round(y * 1000) / 1000, roll: 0 };
  }

  function createVirtualDualThumbsticks(container, opts = {}) {
    const rad = Number.isFinite(opts.radiusPx) ? opts.radiusPx : 46;
    const palmSize = Number.isFinite(opts.palmRejectPx) ? opts.palmRejectPx : 56;
    const palmRad = Number.isFinite(opts.palmRejectRadiusPx) ? opts.palmRejectRadiusPx : 120;
    const st = { lx: 0, ly: 0, rx: 0, ry: 0, visible: Boolean(opts.initialVisible) };
    const ptrs = { left: null, right: null };
    let rootEl = null;

    if (container && typeof document !== 'undefined') {
      rootEl = document.createElement('div');
      rootEl.className = 'ws-virtual-sticks';
      rootEl.style.cssText =
        `position:fixed;inset:0;pointer-events:none;z-index:40;display:${st.visible ? 'flex' : 'none'};justify-content:space-between;align-items:flex-end;` +
        'padding:0 calc(18px + env(safe-area-inset-right,0px)) calc(18px + env(safe-area-inset-bottom,0px)) calc(18px + env(safe-area-inset-left,0px));';

      for (const side of ['left', 'right']) {
        const pad = document.createElement('div');
        pad.setAttribute('data-stick', side);
        pad.style.cssText = `width:${rad * 2}px;height:${rad * 2}px;border-radius:50%;background:rgba(15,23,42,.36);border:2px solid rgba(110,231,249,.55);position:relative;pointer-events:auto;touch-action:none;user-select:none;`;
        const knob = document.createElement('div');
        knob.style.cssText = 'width:36px;height:36px;border-radius:50%;background:rgba(110,231,249,.75);position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);pointer-events:none;';
        pad.appendChild(knob);

        const update = (e) => {
          const r = pad.getBoundingClientRect();
          const dx = e.clientX - (r.left + r.width * 0.5), dy = e.clientY - (r.top + r.height * 0.5);
          const d = Math.hypot(dx, dy);
          if (d > palmRad && ptrs[side] === null) return false;
          const dz = applyRadialDeadzone(Math.max(-1, Math.min(1, dx / rad)), Math.max(-1, Math.min(1, dy / rad)));
          if (side === 'left') { st.lx = dz.x; st.ly = dz.y; } else { st.rx = dz.x; st.ry = dz.y; }
          const cd = Math.min(rad, d), a = Math.atan2(dy, dx);
          knob.style.transform = `translate(calc(-50% + ${Math.cos(a) * cd}px),calc(-50% + ${Math.sin(a) * cd}px))`;
          return true;
        };
        const reset = () => {
          ptrs[side] = null;
          if (side === 'left') { st.lx = 0; st.ly = 0; } else { st.rx = 0; st.ry = 0; }
          knob.style.transform = 'translate(-50%,-50%)';
        };
        pad.addEventListener('pointerdown', (e) => {
          if ((e.width && e.width > palmSize) || (e.height && e.height > palmSize) || ptrs[side] !== null) return;
          if (!update(e)) return;
          ptrs[side] = e.pointerId;
          if (pad.setPointerCapture) { try { pad.setPointerCapture(e.pointerId); } catch (_) {} }
        });
        pad.addEventListener('pointermove', (e) => { if (ptrs[side] === e.pointerId) update(e); });
        pad.addEventListener('pointerup', (e) => { if (ptrs[side] === e.pointerId) reset(); });
        pad.addEventListener('pointercancel', (e) => { if (ptrs[side] === e.pointerId) reset(); });
        rootEl.appendChild(pad);
      }
      container.appendChild(rootEl);
    }

    return {
      getState: () => ({ ...st }),
      setVisible: (v) => { st.visible = Boolean(v); if (rootEl) rootEl.style.display = st.visible ? 'flex' : 'none'; },
      dispose: () => { if (rootEl && rootEl.parentNode) rootEl.parentNode.removeChild(rootEl); rootEl = null; }
    };
  }

  function createInputBus(opts = {}) {
    const dzIn = Number.isFinite(opts.innerDeadzone) ? opts.innerDeadzone : DEFAULT_INNER_DZ;
    const dzOut = Number.isFinite(opts.outerDeadzone) ? opts.outerDeadzone : DEFAULT_OUTER_DZ;
    let calm = Boolean(opts.calmMode);
    const seatMap = [-1, -1, -1, -1];
    let sticks = null;

    const getPads = () => {
      if (typeof opts.getGamepads === 'function') return opts.getGamepads() || [];
      if (typeof navigator !== 'undefined' && navigator.getGamepads) return navigator.getGamepads() || [];
      return [];
    };
    const assign = (idx) => {
      const ex = seatMap.indexOf(idx);
      if (ex !== -1) return ex;
      const free = seatMap.indexOf(-1);
      if (free !== -1) seatMap[free] = idx;
      return free;
    };
    const release = (idx) => { const s = seatMap.indexOf(idx); if (s !== -1) seatMap[s] = -1; };
    const anyPad = () => Array.from(getPads()).some((p) => isUsableGamepad(p));

    function poll() {
      const pads = getPads();
      const usable = [];
      for (let i = 0; i < pads.length; i++) if (isUsableGamepad(pads[i])) usable.push(pads[i]);
      usable.sort((a, b) => (b.mapping === 'standard' ? 1 : 0) - (a.mapping === 'standard' ? 1 : 0));
      for (let i = 0; i < usable.length; i++) assign(usable[i].index);
      const seats = [];
      for (let s = 0; s < MAX_SEATS; s++) {
        const gp = seatMap[s] >= 0 ? pads[seatMap[s]] : null;
        if (!isUsableGamepad(gp)) { seatMap[s] = -1; seats.push(normalizeGamepadState(null, s, dzIn, dzOut)); }
        else seats.push(normalizeGamepadState(gp, s, dzIn, dzOut));
      }
      if (sticks && !seats[0].connected) {
        const vs = sticks.getState();
        if (vs.lx || vs.ly) { seats[0].lx = vs.lx; seats[0].ly = vs.ly; }
        if (vs.rx || vs.ry) { seats[0].rx = vs.rx; seats[0].ry = vs.ry; }
      }
      return seats;
    }

    function triggerRumble(seat, intensity, durationMs = 80) {
      if (calm) return { played: false, gain: 0.0, reason: 'calm_mode_muted' };
      const idx = seatMap[Math.max(0, Math.min(MAX_SEATS - 1, seat | 0))];
      const gp = idx >= 0 ? getPads()[idx] : null;
      const gain = Math.max(0, Math.min(1, Number(intensity) || 0));
      if (gp && gp.vibrationActuator && gp.vibrationActuator.playEffect) {
        try {
          gp.vibrationActuator.playEffect('dual-rumble', {
            startDelay: 0, duration: Math.max(10, Math.min(1000, durationMs)),
            weakMagnitude: gain * 0.6, strongMagnitude: gain
          });
          return { played: true, gain, reason: 'ok' };
        } catch (_) {}
      }
      return { played: false, gain: 0.0, reason: 'no_actuator' };
    }

    const onConn = (e) => { if (e && e.gamepad) assign(e.gamepad.index); if (sticks) sticks.setVisible(false); };
    const onDisc = (e) => { if (e && e.gamepad) release(e.gamepad.index); };
    const onTouch = () => { if (sticks && !anyPad()) sticks.setVisible(true); };

    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('gamepadconnected', onConn);
      window.addEventListener('gamepaddisconnected', onDisc);
      window.addEventListener('touchstart', onTouch, { passive: true });
    }
    if (opts.touchContainer) sticks = createVirtualDualThumbsticks(opts.touchContainer, { initialVisible: !anyPad() });

    return {
      poll, triggerRumble,
      setCalmMode: (c) => { calm = Boolean(c); },
      isCalmMode: () => calm,
      attachVirtualSticks: (el, vOpts) => {
        if (sticks) sticks.dispose();
        sticks = createVirtualDualThumbsticks(el, vOpts);
        if (anyPad()) sticks.setVisible(false);
        return sticks;
      },
      getSeatMap: () => seatMap.slice(),
      dispose: () => {
        if (typeof window !== 'undefined' && window.removeEventListener) {
          window.removeEventListener('gamepadconnected', onConn);
          window.removeEventListener('gamepaddisconnected', onDisc);
          window.removeEventListener('touchstart', onTouch);
        }
        if (sticks) { sticks.dispose(); sticks = null; }
      }
    };
  }

  let defaultBus = null;
  function getDefaultBus() {
    if (!defaultBus) defaultBus = createInputBus();
    return defaultBus;
  }

  return Object.freeze({
    DEFAULT_INNER_DZ, DEFAULT_OUTER_DZ, MAX_SEATS,
    FACE_BUTTON_SVGS, TOUCH_GESTURE_SVGS,
    applyRadialDeadzone, normalizeGamepadState, computeZeroRollShake,
    createVirtualDualThumbsticks, createInputBus, getDefaultBus,
    getSeats: () => getDefaultBus().poll()
  });
});
