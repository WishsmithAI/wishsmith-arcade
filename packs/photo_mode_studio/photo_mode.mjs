// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// photo_mode.mjs - zero-dependency Three.js in-game Photo Mode (MIT, original code).
//
//   import { attachPhotoMode } from './photo_mode.mjs';
//   const photo = attachPhotoMode(THREE, renderer, scene, camera, {
//     focus: { x: 0, y: 1, z: 0 },
//     caption: 'Greetings from the arcade',
//     onToggle: (on) => { paused = on; },
//   });
//   // in the game loop:  if (!photo.isActive()) update(dt);  renderer.render(scene, camera);
//
// Nothing here touches window / document at import time. Everything DOM related happens
// lazily inside attachPhotoMode()/toggle(), and every DOM access is guarded so the module
// is safe with mock objects in Node.

// ---------------------------------------------------------------------------------------
// Pure data + helpers (unit-testable in Node)
// ---------------------------------------------------------------------------------------

export const FILTER_NAMES = Object.freeze(['none', 'warm', 'cool', 'mono', 'dreamy', 'vivid', 'vintage']);
export const STICKER_NAMES = Object.freeze(['none', 'star', 'heart', 'crown', 'sparkle', 'moon', 'flower']);
export const FRAME_NAMES = Object.freeze(['postcard', 'polaroid', 'film', 'none']);
export const CORNER_NAMES = Object.freeze(['top-right', 'top-left', 'bottom-left', 'bottom-right']);

/** Pixels the host keeps free in the bottom-right corner for its own buttons. */
export const RESERVED_CORNER_PX = 14;

export const ORBIT_LIMITS = Object.freeze({
  minDist: 1.5,
  maxDist: 80,
  minPitch: -1.2,
  maxPitch: 1.45,
});

const FILTER_CSS_BASE = Object.freeze({
  none: 'none',
  warm: 'sepia(0.22) saturate(1.25) hue-rotate(-8deg) brightness(1.05)',
  cool: 'saturate(1.1) hue-rotate(14deg) brightness(1.02) contrast(1.05)',
  mono: 'grayscale(1) contrast(1.12)',
  dreamy: 'saturate(1.2) brightness(1.1) contrast(0.92)',
  vivid: 'saturate(1.55) contrast(1.1)',
  vintage: 'sepia(0.45) contrast(0.95) brightness(1.04) saturate(0.9)',
});

const STICKER_COLORS = Object.freeze({
  star: '#ffd23f',
  heart: '#ff4d6d',
  crown: '#ffc300',
  sparkle: '#fff3b0',
  moon: '#f1e9c9',
  flower: '#ff8fab',
});

/** Return `value` if it is one of `list`, else `fallback`. */
export function pickName(list, value, fallback) {
  const v = typeof value === 'string' ? value.trim().toLowerCase() : '';
  return list.indexOf(v) >= 0 ? v : fallback;
}

/** Step through a name list with wrap-around. dir is +1 or -1. */
export function cycleName(list, current, dir = 1) {
  const i = Math.max(0, list.indexOf(current));
  const n = list.length;
  return list[(((i + (dir < 0 ? -1 : 1)) % n) + n) % n];
}

function clampNum(v, lo, hi, fallback) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(hi, Math.max(lo, n));
}

/** CSS filter string for a preset. blurScale lets the export pass scale the dreamy blur. */
export function filterToCss(name, blurScale = 1) {
  const key = pickName(FILTER_NAMES, name, 'none');
  if (key === 'none') return 'none';
  if (key === 'dreamy') {
    const px = Math.round(clampNum(blurScale, 0.25, 8, 1) * 12) / 10;
    return 'blur(' + px + 'px) ' + FILTER_CSS_BASE.dreamy;
  }
  return FILTER_CSS_BASE[key];
}

/** Strip control characters, collapse whitespace, cap the length. */
export function sanitizeCaption(text, max = 60) {
  if (typeof text !== 'string') return '';
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    out += c < 32 || c === 127 ? ' ' : text[i];
  }
  out = out.replace(/\s+/g, ' ').trim();
  const cap = Math.max(0, Math.floor(max));
  return out.length > cap ? out.slice(0, cap).trim() : out;
}

function pad2(n) {
  return n < 10 ? '0' + n : String(n);
}

/** postcard-YYYYMMDD-HHMMSS.png (UTC, so it is deterministic in tests). */
export function postcardFilename(date, prefix = 'postcard') {
  const d = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date(0);
  const safe = String(prefix).replace(/[^A-Za-z0-9_-]/g, '') || 'postcard';
  return (
    safe + '-' +
    d.getUTCFullYear() + pad2(d.getUTCMonth() + 1) + pad2(d.getUTCDate()) + '-' +
    pad2(d.getUTCHours()) + pad2(d.getUTCMinutes()) + pad2(d.getUTCSeconds()) + '.png'
  );
}

/** Orbit state: { focus:{x,y,z}, yaw, pitch, dist }. Derive it from a camera position. */
export function orbitFromCamera(camPos, focus) {
  const f = { x: Number(focus && focus.x) || 0, y: Number(focus && focus.y) || 0, z: Number(focus && focus.z) || 0 };
  const dx = (Number(camPos && camPos.x) || 0) - f.x;
  const dy = (Number(camPos && camPos.y) || 0) - f.y;
  const dz = (Number(camPos && camPos.z) || 0) - f.z;
  let dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
  if (dist < 1e-4) {
    return { focus: f, yaw: 0, pitch: 0.2, dist: 8 };
  }
  const pitch = Math.asin(Math.max(-1, Math.min(1, dy / dist)));
  const yaw = Math.atan2(dx, dz);
  dist = clampNum(dist, ORBIT_LIMITS.minDist, ORBIT_LIMITS.maxDist, 8);
  return { focus: f, yaw, pitch: clampNum(pitch, ORBIT_LIMITS.minPitch, ORBIT_LIMITS.maxPitch, 0.2), dist };
}

/** Camera position for an orbit state. */
export function orbitToPosition(s) {
  const cp = Math.cos(s.pitch);
  return {
    x: s.focus.x + s.dist * Math.sin(s.yaw) * cp,
    y: s.focus.y + s.dist * Math.sin(s.pitch),
    z: s.focus.z + s.dist * Math.cos(s.yaw) * cp,
  };
}

/** Apply yaw/pitch deltas (radians) and a zoom factor (>1 = farther). Returns a new state. */
export function applyOrbitDelta(s, dYaw = 0, dPitch = 0, zoomFactor = 1, limits = ORBIT_LIMITS) {
  return {
    focus: { x: s.focus.x, y: s.focus.y, z: s.focus.z },
    yaw: s.yaw + (Number(dYaw) || 0),
    pitch: clampNum(s.pitch + (Number(dPitch) || 0), limits.minPitch, limits.maxPitch, s.pitch),
    dist: clampNum(s.dist * clampNum(zoomFactor, 0.05, 20, 1), limits.minDist, limits.maxDist, s.dist),
  };
}

/** Camera-space right / up unit vectors for an orbit state. */
export function orbitBasis(s) {
  const sy = Math.sin(s.yaw);
  const cy = Math.cos(s.yaw);
  const sp = Math.sin(s.pitch);
  const cp = Math.cos(s.pitch);
  return {
    right: { x: cy, y: 0, z: -sy },
    up: { x: -sy * sp, y: cp, z: -cy * sp },
  };
}

/** Slide the focus point in the camera plane. dx/dy are world units. */
export function panOrbit(s, dx = 0, dy = 0) {
  const b = orbitBasis(s);
  return {
    focus: {
      x: s.focus.x + b.right.x * dx + b.up.x * dy,
      y: s.focus.y + b.right.y * dx + b.up.y * dy,
      z: s.focus.z + b.right.z * dx + b.up.z * dy,
    },
    yaw: s.yaw,
    pitch: s.pitch,
    dist: s.dist,
  };
}

/** Fixed layout for the toolbar. Anchored to the top so the bottom-right corner stays free. */
export function toolbarLayout(opts = {}) {
  const top = clampNum(opts.top, 0, 600, 56);
  const reserve = RESERVED_CORNER_PX;
  return {
    position: 'fixed',
    top: top + 'px',
    left: '50%',
    transform: 'translateX(-50%)',
    maxWidth: 'calc(100vw - ' + (2 * (180 + reserve)) + 'px)',
    reservedRight: reserve,
    reservedBottom: reserve,
  };
}

/**
 * Describe the postcard composition without touching any canvas.
 * opts: width,height (photo size), frame, filter, sticker, corner, stickerPos {x,y} (0..1 in photo),
 *       caption, date.
 */
export function composePostcardPlan(opts = {}) {
  const o = opts || {};
  const w = Math.round(clampNum(o.width, 16, 8192, 1280));
  const h = Math.round(clampNum(o.height, 16, 8192, 720));
  const frame = pickName(FRAME_NAMES, o.frame, 'postcard');
  const filter = pickName(FILTER_NAMES, o.filter, 'none');
  const stickerName = pickName(STICKER_NAMES, o.sticker, 'none');
  const corner = pickName(CORNER_NAMES, o.corner, 'top-right');
  const caption = sanitizeCaption(o.caption);
  const base = Math.min(w, h);

  const m = Math.round(base * 0.045);
  let left = 0, right = 0, top = 0, bottom = 0, bg = '#fffaf0', ink = '#3a2e2a';
  if (frame === 'postcard') {
    left = right = top = m;
    bottom = m + (caption ? Math.round(base * 0.1) : 0);
  } else if (frame === 'polaroid') {
    left = right = top = Math.round(base * 0.05);
    bottom = Math.round(base * 0.18);
    bg = '#fdfdfb';
  } else if (frame === 'film') {
    top = Math.round(base * 0.08);
    bottom = Math.round(base * 0.08) + (caption ? Math.round(base * 0.06) : 0);
    left = right = Math.round(base * 0.02);
    bg = '#141414';
    ink = '#f2f2f2';
  }
  const outW = w + left + right;
  const outH = h + top + bottom;
  const photo = { x: left, y: top, w, h };

  let sticker = null;
  if (stickerName !== 'none') {
    const size = Math.round(base * 0.2);
    const pad = Math.round(size * 0.7);
    let nx;
    let ny;
    if (o.stickerPos && Number.isFinite(Number(o.stickerPos.x)) && Number.isFinite(Number(o.stickerPos.y))) {
      nx = clampNum(o.stickerPos.x, 0, 1, 0.85);
      ny = clampNum(o.stickerPos.y, 0, 1, 0.15);
    } else {
      const wantRight = corner.indexOf('right') >= 0;
      const wantBottom = corner.indexOf('bottom') >= 0;
      nx = wantRight ? (w - pad) / w : pad / w;
      ny = wantBottom ? (h - pad) / h : pad / h;
    }
    sticker = {
      name: stickerName,
      corner,
      size,
      cx: Math.round(photo.x + nx * w),
      cy: Math.round(photo.y + ny * h),
      color: STICKER_COLORS[stickerName],
    };
  }

  let captionPlan = null;
  if (caption) {
    const band = bottom;
    const inBand = band > 0;
    const size = inBand ? Math.max(10, Math.min(Math.round(base * 0.055), Math.round(band * 0.5))) : Math.max(10, Math.round(base * 0.05));
    captionPlan = {
      text: caption,
      size,
      font: frame === 'polaroid'
        ? '"Comic Sans MS", "Trebuchet MS", sans-serif'
        : 'Georgia, "Times New Roman", serif',
      x: Math.round(outW / 2),
      y: inBand ? Math.round(outH - band / 2) : Math.round(photo.y + photo.h - size * 1.2),
      maxWidth: Math.round(outW * 0.9),
      overlay: !inBand,
      color: inBand ? ink : '#ffffff',
    };
  }

  const date = o.date instanceof Date && !Number.isNaN(o.date.getTime()) ? o.date : null;
  return {
    width: outW,
    height: outH,
    photo,
    frame: { name: frame, margins: { left, right, top, bottom }, bg, ink },
    filter: { name: filter, css: filterToCss(filter, Math.max(1, w / 1000)) },
    sticker,
    caption: captionPlan,
    filename: postcardFilename(date || new Date(0)),
  };
}

/** In-place per-pixel fallback for browsers whose 2D context has no `filter` property. */
export function applyFilterPixels(data, name) {
  const key = pickName(FILTER_NAMES, name, 'none');
  if (key === 'none' || !data) return data;
  const n = data.length - (data.length % 4);
  const clamp = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);
  for (let i = 0; i < n; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    if (key === 'warm') {
      r = r * 1.08 + 8; g = g * 1.02 + 2; b = b * 0.88;
    } else if (key === 'cool') {
      r = r * 0.9; g = g * 1.0 + 2; b = b * 1.1 + 8;
    } else if (key === 'mono') {
      const c = (lum - 128) * 1.12 + 128;
      r = g = b = c;
    } else if (key === 'dreamy') {
      r = (r - 128) * 0.92 + 128 + 14; g = (g - 128) * 0.92 + 128 + 14; b = (b - 128) * 0.92 + 128 + 18;
    } else if (key === 'vivid') {
      r = lum + (r - lum) * 1.55; g = lum + (g - lum) * 1.55; b = lum + (b - lum) * 1.55;
      r = (r - 128) * 1.1 + 128; g = (g - 128) * 1.1 + 128; b = (b - 128) * 1.1 + 128;
    } else if (key === 'vintage') {
      const tr = r * 0.393 + g * 0.769 + b * 0.189;
      const tg = r * 0.349 + g * 0.686 + b * 0.168;
      const tb = r * 0.272 + g * 0.534 + b * 0.131;
      r = r * 0.55 + tr * 0.45; g = g * 0.55 + tg * 0.45; b = b * 0.55 + tb * 0.45;
    }
    data[i] = clamp(r);
    data[i + 1] = clamp(g);
    data[i + 2] = clamp(b);
  }
  return data;
}

/** Decode a data: URL into a Blob (fallback when canvas.toBlob is missing). */
export function dataUrlToBlob(url, BlobCtor) {
  const B = BlobCtor || (typeof Blob !== 'undefined' ? Blob : null);
  const s = String(url || '');
  const comma = s.indexOf(',');
  if (!B || !s.startsWith('data:') || comma < 0) return null;
  const meta = s.slice(5, comma);
  const mime = meta.split(';')[0] || 'application/octet-stream';
  const body = s.slice(comma + 1);
  if (meta.indexOf(';base64') < 0) return new B([decodeURIComponent(body)], { type: mime });
  const bin = (typeof atob === 'function' ? atob : (x) => Buffer.from(x, 'base64').toString('binary'))(body);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new B([bytes], { type: mime });
}

// ---------------------------------------------------------------------------------------
// Procedural stickers (2D canvas paths, no image files)
// ---------------------------------------------------------------------------------------

/** Draw one sticker centred on (cx, cy). Works with any CanvasRenderingContext2D-like object. */
export function drawSticker(ctx, name, cx, cy, size, color) {
  const key = pickName(STICKER_NAMES, name, 'none');
  if (key === 'none' || !ctx) return false;
  const r = size / 2;
  const fill = color || STICKER_COLORS[key];
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(2, size * 0.06);
  ctx.strokeStyle = 'rgba(40, 20, 30, 0.85)';
  ctx.fillStyle = fill;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
  ctx.shadowBlur = size * 0.08;
  ctx.shadowOffsetY = size * 0.03;

  if (key === 'star') {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rad = i % 2 === 0 ? r : r * 0.45;
      if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (key === 'heart') {
    ctx.beginPath();
    ctx.moveTo(0, r * 0.85);
    ctx.bezierCurveTo(-r * 1.25, r * 0.15, -r * 0.95, -r * 0.95, 0, -r * 0.35);
    ctx.bezierCurveTo(r * 0.95, -r * 0.95, r * 1.25, r * 0.15, 0, r * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (key === 'crown') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.9, r * 0.6);
    ctx.lineTo(-r * 0.95, -r * 0.5);
    ctx.lineTo(-r * 0.45, 0);
    ctx.lineTo(0, -r * 0.8);
    ctx.lineTo(r * 0.45, 0);
    ctx.lineTo(r * 0.95, -r * 0.5);
    ctx.lineTo(r * 0.9, r * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e63946';
    for (const px of [-0.95, 0, 0.95]) {
      ctx.beginPath();
      ctx.arc(px * r, (px === 0 ? -0.8 : -0.5) * r, r * 0.13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#4cc9f0';
    ctx.beginPath();
    ctx.arc(0, r * 0.25, r * 0.15, 0, Math.PI * 2);
    ctx.fill();
  } else if (key === 'sparkle') {
    const spike = (rad, inner) => {
      ctx.beginPath();
      ctx.moveTo(0, -rad);
      ctx.quadraticCurveTo(inner, -inner, rad, 0);
      ctx.quadraticCurveTo(inner, inner, 0, rad);
      ctx.quadraticCurveTo(-inner, inner, -rad, 0);
      ctx.quadraticCurveTo(-inner, -inner, 0, -rad);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };
    spike(r, r * 0.12);
    ctx.save();
    ctx.translate(r * 0.7, -r * 0.6);
    spike(r * 0.38, r * 0.05);
    ctx.restore();
    ctx.save();
    ctx.translate(-r * 0.7, r * 0.65);
    spike(r * 0.3, r * 0.04);
    ctx.restore();
  } else if (key === 'moon') {
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.9, Math.PI * 0.2, Math.PI * 1.8, false);
    ctx.arc(r * 0.35, -r * 0.05, r * 0.72, Math.PI * 1.7, Math.PI * 0.3, true);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (key === 'flower') {
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, r * 0.38, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
  return true;
}

function drawFrameDecor(ctx, plan) {
  const f = plan.frame;
  const m = f.margins;
  if (f.name === 'postcard') {
    ctx.save();
    ctx.strokeStyle = 'rgba(200, 60, 80, 0.55)';
    ctx.lineWidth = Math.max(1, Math.round(m.left * 0.14));
    ctx.setLineDash([m.left * 0.5, m.left * 0.35]);
    const inset = m.left * 0.5;
    ctx.strokeRect(inset, inset, plan.width - inset * 2, plan.height - inset * 2);
    ctx.restore();
  } else if (f.name === 'film') {
    ctx.save();
    ctx.fillStyle = '#f2f2f2';
    const holeW = Math.max(3, Math.round(m.top * 0.4));
    const holeH = Math.max(3, Math.round(m.top * 0.5));
    const step = Math.round(holeW * 2.2);
    for (let x = step / 2; x < plan.width - holeW; x += step) {
      ctx.fillRect(x, Math.round(m.top * 0.25), holeW, holeH);
      ctx.fillRect(x, plan.height - Math.round(m.top * 0.25) - holeH, holeW, holeH);
    }
    ctx.restore();
  }
}

/**
 * Composite a source canvas into a 2D context following a plan from composePostcardPlan().
 * Returns the context. Never throws on a missing `filter` property or a tainted canvas.
 */
export function renderPostcard(ctx, source, plan) {
  if (!ctx || !plan) return ctx;
  ctx.fillStyle = plan.frame.bg;
  ctx.fillRect(0, 0, plan.width, plan.height);

  const p = plan.photo;
  const nativeFilter = typeof ctx.filter === 'string';
  ctx.save();
  if (nativeFilter && plan.filter.css !== 'none') ctx.filter = plan.filter.css;
  if (source) ctx.drawImage(source, p.x, p.y, p.w, p.h);
  ctx.restore();
  if (!nativeFilter && plan.filter.name !== 'none' && typeof ctx.getImageData === 'function') {
    try {
      const img = ctx.getImageData(p.x, p.y, p.w, p.h);
      applyFilterPixels(img.data, plan.filter.name);
      ctx.putImageData(img, p.x, p.y);
    } catch (_err) {
      /* tainted canvas: leave the photo unfiltered */
    }
  }

  drawFrameDecor(ctx, plan);

  if (plan.caption && plan.caption.overlay) {
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(p.x, p.y + p.h - plan.caption.size * 2.2, p.w, plan.caption.size * 2.2);
    ctx.restore();
  }
  if (plan.sticker) {
    drawSticker(ctx, plan.sticker.name, plan.sticker.cx, plan.sticker.cy, plan.sticker.size, plan.sticker.color);
  }
  if (plan.caption) {
    const c = plan.caption;
    ctx.save();
    ctx.font = c.size + 'px ' + c.font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.color;
    if (c.overlay) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
      ctx.shadowBlur = Math.max(2, c.size * 0.2);
    }
    ctx.fillText(c.text, c.x, c.y, c.maxWidth);
    ctx.restore();
  }
  return ctx;
}

// ---------------------------------------------------------------------------------------
// attachPhotoMode
// ---------------------------------------------------------------------------------------

function isTypingTarget(t) {
  if (!t) return false;
  const tag = typeof t.tagName === 'string' ? t.tagName.toUpperCase() : '';
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || t.isContentEditable === true;
}

function safeCall(fn, a, b) {
  if (typeof fn !== 'function') return undefined;
  try {
    return fn(a, b);
  } catch (_err) {
    return undefined;
  }
}

function setCamPos(camera, p) {
  if (!camera) return;
  if (camera.position && typeof camera.position.set === 'function') camera.position.set(p.x, p.y, p.z);
  else camera.position = { x: p.x, y: p.y, z: p.z };
}

/**
 * Attach Photo Mode to a Three.js scene.
 * opts: focus {x,y,z} | getFocus(), caption, frame, filter, sticker, corner, onToggle(active),
 *       onSnapshot(result), onError(err), download (default true), restoreCamera (default true),
 *       exportMaxWidth (default 1920), toolbarTop (px), filenamePrefix, window, document.
 */
export function attachPhotoMode(THREE, renderer, scene, camera, opts = {}) {
  const o = opts || {};
  const win = o.window !== undefined ? o.window : typeof window !== 'undefined' ? window : null;
  const doc = o.document !== undefined
    ? o.document
    : typeof document !== 'undefined'
      ? document
      : (win && win.document) || null;

  const st = {
    active: false,
    disposed: false,
    filter: pickName(FILTER_NAMES, o.filter, 'none'),
    sticker: pickName(STICKER_NAMES, o.sticker, 'none'),
    frame: pickName(FRAME_NAMES, o.frame, 'postcard'),
    corner: pickName(CORNER_NAMES, o.corner, 'top-right'),
    caption: sanitizeCaption(o.caption),
    orbit: null,
    saved: null,
  };
  let ui = null;
  const cleanups = [];
  const timers = new Set();
  const pointers = new Map();
  let lastPinch = 0;

  const getCanvas = () => (renderer && renderer.domElement) || null;

  function getFocus() {
    const f = typeof o.getFocus === 'function' ? safeCall(o.getFocus) : o.focus;
    return f && Number.isFinite(Number(f.x)) ? f : { x: 0, y: 1, z: 0 };
  }

  function renderNow() {
    if (renderer && typeof renderer.render === 'function') {
      try {
        renderer.render(scene, camera);
      } catch (err) {
        safeCall(o.onError, err);
      }
    }
  }

  function applyCamera() {
    if (!st.orbit || !camera) return;
    setCamPos(camera, orbitToPosition(st.orbit));
    if (typeof camera.lookAt === 'function') camera.lookAt(st.orbit.focus.x, st.orbit.focus.y, st.orbit.focus.z);
    if (typeof camera.updateMatrixWorld === 'function') safeCall(() => camera.updateMatrixWorld(true));
    if (o.autoRender !== false) renderNow();
  }

  function setOrbit(next) {
    st.orbit = next;
    applyCamera();
  }

  function applyPreviewFilter() {
    const c = getCanvas();
    if (c && c.style) c.style.filter = st.active ? filterToCss(st.filter, 1) : '';
  }

  function listen(target, type, fn, options) {
    if (!target || typeof target.addEventListener !== 'function') return;
    target.addEventListener(type, fn, options);
    cleanups.push(() => {
      if (typeof target.removeEventListener === 'function') target.removeEventListener(type, fn, options);
    });
  }

  // ---- toolbar (lazy) ----
  function makeEl(tag, style, text) {
    const e = doc.createElement(tag);
    if (style && e.style) Object.assign(e.style, style);
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function ensureUI() {
    if (ui || !doc || typeof doc.createElement !== 'function') return ui;
    const layout = toolbarLayout({ top: o.toolbarTop });
    const root = makeEl('div', {
      position: layout.position,
      top: layout.top,
      left: layout.left,
      transform: layout.transform,
      maxWidth: layout.maxWidth,
      display: 'none',
      flexWrap: 'wrap',
      gap: '6px',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '8px 10px',
      background: 'rgba(20, 16, 30, 0.82)',
      border: '1px solid rgba(255, 255, 255, 0.25)',
      borderRadius: '12px',
      font: '13px system-ui, sans-serif',
      color: '#fff',
      zIndex: '2147483000',
      userSelect: 'none',
    });
    root.id = 'ws-photo-toolbar';
    if (typeof root.setAttribute === 'function') root.setAttribute('role', 'toolbar');

    const btnStyle = {
      font: 'inherit',
      color: '#fff',
      background: 'rgba(255, 255, 255, 0.14)',
      border: '1px solid rgba(255, 255, 255, 0.3)',
      borderRadius: '8px',
      padding: '5px 10px',
      cursor: 'pointer',
    };
    const mkBtn = (label, fn) => {
      const b = makeEl('button', btnStyle, label);
      if (typeof b.setAttribute === 'function') b.setAttribute('type', 'button');
      if (typeof b.addEventListener === 'function') b.addEventListener('click', fn);
      root.appendChild(b);
      return b;
    };

    const btnFilter = mkBtn('', () => setFilter(cycleName(FILTER_NAMES, st.filter, 1)));
    const btnSticker = mkBtn('', () => setSticker(cycleName(STICKER_NAMES, st.sticker, 1)));
    const btnFrame = mkBtn('', () => setFrame(cycleName(FRAME_NAMES, st.frame, 1)));
    const btnCorner = mkBtn('', () => setCorner(cycleName(CORNER_NAMES, st.corner, 1)));

    const input = makeEl('input', {
      font: 'inherit',
      color: '#111',
      background: '#fff',
      border: '1px solid rgba(0, 0, 0, 0.3)',
      borderRadius: '8px',
      padding: '5px 8px',
      width: '180px',
    });
    if (typeof input.setAttribute === 'function') {
      input.setAttribute('type', 'text');
      input.setAttribute('maxlength', '60');
      input.setAttribute('placeholder', 'Caption');
      input.setAttribute('aria-label', 'Postcard caption');
    }
    input.value = st.caption;
    if (typeof input.addEventListener === 'function') {
      input.addEventListener('input', () => {
        st.caption = sanitizeCaption(input.value);
      });
    }
    root.appendChild(input);

    const btnSave = mkBtn('Save PNG', () => {
      snapshot();
    });
    const btnClose = mkBtn('Close (P)', () => toggle(false));
    const status = makeEl('span', { minWidth: '60px', opacity: '0.85' }, '');
    if (typeof status.setAttribute === 'function') status.setAttribute('aria-live', 'polite');
    root.appendChild(status);

    // Keep typing / clicking inside the toolbar away from the game's own handlers.
    for (const type of ['keydown', 'keyup', 'pointerdown', 'wheel']) {
      if (typeof root.addEventListener === 'function') root.addEventListener(type, (e) => safeCall(() => e.stopPropagation()));
    }

    const host = o.parent || doc.body || doc.documentElement;
    if (host && typeof host.appendChild === 'function') host.appendChild(root);
    ui = { root, btnFilter, btnSticker, btnFrame, btnCorner, input, btnSave, btnClose, status, host };
    refreshUI();
    return ui;
  }

  function refreshUI() {
    if (!ui) return;
    ui.btnFilter.textContent = 'Filter: ' + st.filter;
    ui.btnSticker.textContent = 'Sticker: ' + st.sticker;
    ui.btnFrame.textContent = 'Frame: ' + st.frame;
    ui.btnCorner.textContent = 'Corner: ' + st.corner;
    const focused = !!doc && doc.activeElement === ui.input;
    if (!focused && ui.input.value !== st.caption) ui.input.value = st.caption;
  }

  function say(msg) {
    if (ui && ui.status) ui.status.textContent = msg;
  }

  // ---- public setters ----
  function setFilter(name) {
    st.filter = pickName(FILTER_NAMES, name, st.filter);
    applyPreviewFilter();
    refreshUI();
    return st.filter;
  }

  function setSticker(name, corner) {
    st.sticker = pickName(STICKER_NAMES, name, st.sticker);
    if (corner !== undefined) st.corner = pickName(CORNER_NAMES, corner, st.corner);
    refreshUI();
    return st.sticker;
  }

  function setFrame(name) {
    st.frame = pickName(FRAME_NAMES, name, st.frame);
    refreshUI();
    return st.frame;
  }

  function setCorner(name) {
    st.corner = pickName(CORNER_NAMES, name, st.corner);
    refreshUI();
    return st.corner;
  }

  function setCaption(text) {
    st.caption = sanitizeCaption(text);
    refreshUI();
    return st.caption;
  }

  // ---- toggle ----
  function toggle(force) {
    if (st.disposed) return false;
    const next = force === undefined ? !st.active : !!force;
    if (next === st.active) return st.active;
    if (next) {
      const pos = camera && camera.position ? { x: camera.position.x, y: camera.position.y, z: camera.position.z } : { x: 0, y: 3, z: 8 };
      st.saved = { pos, quat: camera && camera.quaternion && typeof camera.quaternion.clone === 'function' ? camera.quaternion.clone() : null };
      st.orbit = orbitFromCamera(pos, getFocus());
      st.active = true;
      ensureUI();
      if (ui && ui.root.style) ui.root.style.display = 'flex';
      const c = getCanvas();
      if (c && c.style) c.style.cursor = 'grab';
      applyPreviewFilter();
      refreshUI();
      say('');
    } else {
      st.active = false;
      pointers.clear();
      if (ui && ui.root.style) ui.root.style.display = 'none';
      const c = getCanvas();
      if (c && c.style) c.style.cursor = '';
      applyPreviewFilter();
      if (o.restoreCamera !== false && st.saved && camera) {
        setCamPos(camera, st.saved.pos);
        if (st.saved.quat && camera.quaternion && typeof camera.quaternion.copy === 'function') camera.quaternion.copy(st.saved.quat);
        if (typeof camera.updateMatrixWorld === 'function') safeCall(() => camera.updateMatrixWorld(true));
      }
      st.saved = null;
    }
    safeCall(o.onToggle, st.active);
    return st.active;
  }

  // ---- snapshot ----
  function triggerDownload(blob, filename) {
    const U = (win && win.URL) || (typeof URL !== 'undefined' ? URL : null);
    if (!doc || !U || typeof U.createObjectURL !== 'function') return false;
    const a = doc.createElement('a');
    const href = U.createObjectURL(blob);
    a.href = href;
    a.download = filename;
    if (a.style) a.style.display = 'none';
    const host = doc.body || doc.documentElement;
    if (host && typeof host.appendChild === 'function') host.appendChild(a);
    if (typeof a.click === 'function') a.click();
    if (host && typeof host.removeChild === 'function') safeCall(() => host.removeChild(a));
    const t = setTimeout(() => {
      timers.delete(t);
      safeCall(() => U.revokeObjectURL(href));
    }, 4000);
    timers.add(t);
    return true;
  }

  function snapshot(sopts = {}) {
    return new Promise((resolve) => {
      if (st.disposed || !doc || typeof doc.createElement !== 'function') {
        resolve(null);
        return;
      }
      try {
        renderNow();
        const src = getCanvas();
        let sw = Math.round(Number(src && src.width) || 1280);
        let sh = Math.round(Number(src && src.height) || 720);
        const maxW = clampNum(o.exportMaxWidth, 64, 8192, 1920);
        if (sw > maxW) {
          sh = Math.round((sh * maxW) / sw);
          sw = Math.round(maxW);
        }
        const now = new Date();
        const plan = composePostcardPlan({
          width: sw,
          height: sh,
          frame: sopts.frame || st.frame,
          filter: sopts.filter || st.filter,
          sticker: sopts.sticker || st.sticker,
          corner: sopts.corner || st.corner,
          stickerPos: sopts.stickerPos,
          caption: sopts.caption !== undefined ? sopts.caption : st.caption,
          date: now,
        });
        plan.filename = postcardFilename(now, o.filenamePrefix || 'postcard');
        const out = doc.createElement('canvas');
        out.width = plan.width;
        out.height = plan.height;
        const ctx = typeof out.getContext === 'function' ? out.getContext('2d') : null;
        if (!ctx) {
          resolve(null);
          return;
        }
        renderPostcard(ctx, src, plan);
        const finish = (blob) => {
          if (!blob) {
            safeCall(o.onError, new Error('photo_mode: could not encode PNG'));
            resolve(null);
            return;
          }
          let downloaded = false;
          if (sopts.download !== false && o.download !== false) downloaded = triggerDownload(blob, plan.filename);
          say(downloaded ? 'Saved ' + plan.filename : 'Captured');
          const result = { blob, plan, filename: plan.filename, downloaded };
          safeCall(o.onSnapshot, result);
          resolve(result);
        };
        if (typeof out.toBlob === 'function') out.toBlob(finish, 'image/png');
        else if (typeof out.toDataURL === 'function') finish(dataUrlToBlob(out.toDataURL('image/png')));
        else finish(null);
      } catch (err) {
        safeCall(o.onError, err);
        resolve(null);
      }
    });
  }

  // ---- input ----
  const STEP = 0.07;
  const onKey = (e) => {
    if (!e || st.disposed || isTypingTarget(e.target)) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const code = e.code || '';
    const key = typeof e.key === 'string' ? e.key.toLowerCase() : '';
    const stop = () => {
      safeCall(() => e.preventDefault());
      safeCall(() => e.stopPropagation());
    };
    if (code === 'KeyP' || key === 'p') {
      if (!e.repeat) toggle();
      stop();
      return;
    }
    if (!st.active || !st.orbit) return;
    const shift = !!e.shiftKey;
    const panStep = st.orbit.dist * 0.03;
    let handled = true;
    if (code === 'ArrowLeft' || key === 'arrowleft') setOrbit(shift ? panOrbit(st.orbit, -panStep, 0) : applyOrbitDelta(st.orbit, -STEP, 0, 1));
    else if (code === 'ArrowRight' || key === 'arrowright') setOrbit(shift ? panOrbit(st.orbit, panStep, 0) : applyOrbitDelta(st.orbit, STEP, 0, 1));
    else if (code === 'ArrowUp' || key === 'arrowup') setOrbit(shift ? panOrbit(st.orbit, 0, panStep) : applyOrbitDelta(st.orbit, 0, STEP, 1));
    else if (code === 'ArrowDown' || key === 'arrowdown') setOrbit(shift ? panOrbit(st.orbit, 0, -panStep) : applyOrbitDelta(st.orbit, 0, -STEP, 1));
    else if (key === '+' || key === '=' || code === 'PageUp') setOrbit(applyOrbitDelta(st.orbit, 0, 0, 0.9));
    else if (key === '-' || key === '_' || code === 'PageDown') setOrbit(applyOrbitDelta(st.orbit, 0, 0, 1.1));
    else if (code === 'KeyF') setFilter(cycleName(FILTER_NAMES, st.filter, shift ? -1 : 1));
    else if (code === 'KeyG') setSticker(cycleName(STICKER_NAMES, st.sticker, shift ? -1 : 1));
    else if (code === 'KeyC') snapshot();
    else if (code === 'Escape' || key === 'escape') toggle(false);
    else handled = false;
    if (handled) stop();
  };

  const onWheel = (e) => {
    if (!st.active || !st.orbit) return;
    const dy = Number(e.deltaY) || 0;
    setOrbit(applyOrbitDelta(st.orbit, 0, 0, Math.exp(dy * 0.0012)));
    safeCall(() => e.preventDefault());
  };

  const onPointerDown = (e) => {
    if (!st.active) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, pan: e.button === 1 || e.button === 2 || !!e.shiftKey });
    const c = getCanvas();
    if (c && typeof c.setPointerCapture === 'function') safeCall(() => c.setPointerCapture(e.pointerId));
    if (c && c.style) c.style.cursor = 'grabbing';
    if (pointers.size === 2) lastPinch = 0;
  };

  const onPointerMove = (e) => {
    if (!st.active || !st.orbit) return;
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    if (pointers.size >= 2) {
      const pts = Array.from(pointers.values());
      const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (lastPinch > 0 && d > 0) setOrbit(applyOrbitDelta(st.orbit, 0, 0, lastPinch / d));
      lastPinch = d;
      return;
    }
    if (p.pan) {
      const k = st.orbit.dist * 0.0015;
      setOrbit(panOrbit(st.orbit, -dx * k, dy * k));
    } else {
      setOrbit(applyOrbitDelta(st.orbit, -dx * 0.006, dy * 0.006, 1));
    }
  };

  const onPointerUp = (e) => {
    pointers.delete(e.pointerId);
    lastPinch = 0;
    const c = getCanvas();
    if (st.active && c && c.style && pointers.size === 0) c.style.cursor = 'grab';
  };

  const onContext = (e) => {
    if (st.active) safeCall(() => e.preventDefault());
  };

  const canvas = getCanvas();
  listen(win, 'keydown', onKey, true);
  listen(canvas, 'wheel', onWheel, { passive: false });
  listen(canvas, 'pointerdown', onPointerDown);
  listen(canvas, 'pointermove', onPointerMove);
  listen(canvas, 'pointerup', onPointerUp);
  listen(canvas, 'pointercancel', onPointerUp);
  listen(canvas, 'contextmenu', onContext);

  function dispose() {
    if (st.disposed) return;
    if (st.active) toggle(false);
    st.disposed = true;
    for (const fn of cleanups.splice(0)) safeCall(fn);
    for (const t of timers) clearTimeout(t);
    timers.clear();
    pointers.clear();
    if (ui) {
      const host = ui.host;
      if (ui.root && typeof ui.root.remove === 'function') safeCall(() => ui.root.remove());
      else if (host && typeof host.removeChild === 'function') safeCall(() => host.removeChild(ui.root));
      ui = null;
    }
    const c = getCanvas();
    if (c && c.style) {
      c.style.filter = '';
      c.style.cursor = '';
    }
  }

  return {
    toggle,
    isActive: () => st.active,
    setFilter,
    setSticker,
    snapshot,
    dispose,
    setFrame,
    setCorner,
    setCaption,
    getState: () => ({
      active: st.active,
      filter: st.filter,
      sticker: st.sticker,
      frame: st.frame,
      corner: st.corner,
      caption: st.caption,
      orbit: st.orbit ? { focus: { ...st.orbit.focus }, yaw: st.orbit.yaw, pitch: st.orbit.pitch, dist: st.orbit.dist } : null,
    }),
  };
}

export default attachPhotoMode;
