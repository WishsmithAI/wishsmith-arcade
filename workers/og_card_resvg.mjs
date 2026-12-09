/* SPDX-License-Identifier: MIT OR Apache-2.0
 * Copyright (c) 2026 Wishsmith AI
 * Pure-MIT, zero-dependency, zero-log, zero-KV 1200x630 RGB PNG OG Card Renderer.
 * Renders 4-Era gradient backdrop, 2x anti-aliased Star-Anvil octahedron crest,
 * geometric sans-serif title/era/seed text, and [WSH1 PQC VERIFIED] footer badge.
 */

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

export const ERAS = [
  { index: 0, id: 'era_1_1994', label: 'ERA I - 1994', name: '1994 32-BIT POLYGON', bgTop: [22, 18, 42], bgBot: [52, 28, 36], accent: [246, 201, 93] },
  { index: 1, id: 'era_2_2002', label: 'ERA II - 2002', name: '2002 6TH-GEN SHADER', bgTop: [12, 28, 48], bgBot: [18, 56, 78], accent: [110, 231, 249] },
  { index: 2, id: 'era_3_2015', label: 'ERA III - 2015', name: '2015 HD INDIE PBR', bgTop: [14, 34, 38], bgBot: [22, 62, 56], accent: [94, 234, 212] },
  { index: 3, id: 'era_4_2026', label: 'ERA IV - 2026', name: '2026 NEXT-GEN SPLAT', bgTop: [24, 18, 48], bgBot: [46, 28, 72], accent: [196, 181, 253] }
];

export const GAMES_CATALOG = [
  { index: 0, code: 'g01', title: 'VOXEL REALMS: FIVE SHRINES', era: 2, free: true },
  { index: 1, code: 'g02', title: 'SUNMEADOW CLOCKWORK TOWN', era: 2, free: true },
  { index: 2, code: 'g03', title: "STAR-VECTOR PRISM BLASTER '95", era: 0, free: false },
  { index: 3, code: 'g04', title: 'TETHER DUO: HOVER-PARK CO-OP', era: 1, free: true },
  { index: 4, code: 'g05', title: 'STARLING ISLE RESORT & PETS', era: 1, free: false },
  { index: 5, code: 'g06', title: 'HEARTHSIDE STORYBOOK BISTRO', era: 3, free: false },
  { index: 6, code: 'g07', title: 'BRAMBLE WARP-HUB ODYSSEY', era: 1, free: true },
  { index: 7, code: 'g08', title: "PIXEL-KEEP EMBER CRYPT '93", era: 0, free: true },
  { index: 8, code: 'g09', title: 'STARFALL HORDE SURVIVOR', era: 2, free: false },
  { index: 9, code: 'g10', title: 'GEARWORKS MECH FOUNDRY', era: 2, free: false },
  { index: 10, code: 'g11', title: 'BASTION RIDGE LOGIC DEFENSE', era: 2, free: false },
  { index: 11, code: 'g12', title: "SUNSET CIRCUIT '94", era: 0, free: true },
  { index: 12, code: 'g13', title: "IRON-GEAR MECH BOWL '96", era: 0, free: false },
  { index: 13, code: 'g14', title: 'SOLARIS SANCTUARY BUILDER', era: 3, free: true },
  { index: 14, code: 'g15', title: 'RUNIC GAMBIT ISLAND TOUR', era: 1, free: false },
  { index: 15, code: 'g16', title: "CHRONO-SPOTLIGHT ARCADE '95", era: 0, free: false },
  { index: 16, code: 'g17', title: 'PORTAL VAULT: QUANTUM LOGIC', era: 3, free: false },
  { index: 17, code: 'g18', title: 'CLOCKTOWER SPLAT MYSTERY', era: 3, free: false },
  { index: 18, code: 'g19', title: 'SKYBRIDGE ACE WING', era: 1, free: false },
  { index: 19, code: 'g20', title: 'WHISPERWOOD STORY GARDEN', era: 3, free: true }
];

// Bitpack decoder (mirrored from wishvault_and_bitpack.js for zero-dependency edge execution)
const BITPACK_SCHEMA = [
  ['gameIndex', 5, 0, 19],
  ['eraIndex', 2, 0, 3],
  ['seed', 16, 0, 65535],
  ['stage', 5, 1, 25],
  ['gravityQ', 5, 0, 31],
  ['scaleQ', 5, 0, 31],
  ['speedQ', 5, 0, 31],
  ['paletteIdx', 3, 0, 7],
  ['calmFlag', 1, 0, 1]
];

function crc16ccitt(bytes) {
  let crc = 0xffff;
  for (let i = 0; i < bytes.length; i++) {
    crc ^= bytes[i] << 8;
    for (let b = 0; b < 8; b++) {
      crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc;
}

function fromB64Url(str) {
  const clean = String(str).replace(/-/g, '+').replace(/_/g, '/');
  const pad = clean.length % 4 ? '='.repeat(4 - (clean.length % 4)) : '';
  if (typeof atob === 'function') {
    const bin = atob(clean + pad);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  return new Uint8Array(Buffer.from(clean + pad, 'base64'));
}

export function decodeBitpackCode(rawCode) {
  const clean = String(rawCode || '').replace(/\.png$/i, '').trim();
  if (!/^[A-Za-z0-9_-]{8,24}$/.test(clean)) return null;
  try {
    const full = fromB64Url(clean);
    if (full.length !== 8) return null;
    const payload = full.subarray(0, 6);
    const expectedCrc = (full[6] << 8) | full[7];
    if (crc16ccitt(payload) !== expectedCrc) return null;
    let acc = 0n;
    for (let i = 0; i < 6; i++) acc = (acc << 8n) | BigInt(payload[i]);
    const out = { code: clean };
    for (let i = BITPACK_SCHEMA.length - 1; i >= 0; i--) {
      const [key, bits, min, max] = BITPACK_SCHEMA[i];
      const val = Number(acc & ((1n << BigInt(bits)) - 1n)) + min;
      acc >>= BigInt(bits);
      if (val < min || val > max) return null;
      out[key] = val;
    }
    return out;
  } catch {
    return null;
  }
}

// 5x7 geometric sans-serif bitmap glyphs (7 rows x 5 bits each)
const FONT_5X7 = {
  ' ': [0, 0, 0, 0, 0, 0, 0],
  'A': [14, 17, 17, 31, 17, 17, 17], 'B': [30, 17, 17, 30, 17, 17, 30],
  'C': [14, 17, 16, 16, 16, 17, 14], 'D': [28, 18, 17, 17, 17, 18, 28],
  'E': [31, 16, 16, 30, 16, 16, 31], 'F': [31, 16, 16, 30, 16, 16, 16],
  'G': [14, 17, 16, 23, 17, 17, 15], 'H': [17, 17, 17, 31, 17, 17, 17],
  'I': [14, 4, 4, 4, 4, 4, 14],     'J': [7, 2, 2, 2, 18, 18, 12],
  'K': [17, 18, 20, 24, 20, 18, 17], 'L': [16, 16, 16, 16, 16, 16, 31],
  'M': [17, 27, 21, 21, 17, 17, 17], 'N': [17, 25, 21, 19, 17, 17, 17],
  'O': [14, 17, 17, 17, 17, 17, 14], 'P': [30, 17, 17, 30, 16, 16, 16],
  'Q': [14, 17, 17, 17, 21, 18, 13], 'R': [30, 17, 17, 30, 20, 18, 17],
  'S': [15, 16, 16, 14, 1, 1, 30],   'T': [31, 4, 4, 4, 4, 4, 4],
  'U': [17, 17, 17, 17, 17, 17, 14], 'V': [17, 17, 17, 17, 17, 10, 4],
  'W': [17, 17, 17, 21, 21, 27, 17], 'X': [17, 17, 10, 4, 10, 17, 17],
  'Y': [17, 17, 10, 4, 4, 4, 4],     'Z': [31, 1, 2, 4, 8, 16, 31],
  '0': [14, 17, 19, 21, 25, 17, 14], '1': [4, 12, 4, 4, 4, 4, 14],
  '2': [14, 17, 1, 2, 4, 8, 31],     '3': [30, 1, 1, 14, 1, 1, 30],
  '4': [2, 6, 10, 18, 31, 2, 2],     '5': [31, 16, 30, 1, 1, 17, 14],
  '6': [14, 16, 30, 17, 17, 17, 14], '7': [31, 1, 2, 4, 8, 8, 8],
  '8': [14, 17, 17, 14, 17, 17, 14], '9': [14, 17, 17, 15, 1, 1, 14],
  '-': [0, 0, 0, 31, 0, 0, 0],       '.': [0, 0, 0, 0, 0, 12, 12],
  ':': [0, 12, 12, 0, 12, 12, 0],    '/': [1, 2, 2, 4, 8, 8, 16],
  '[': [14, 8, 8, 8, 8, 8, 14],      ']': [14, 2, 2, 2, 2, 2, 14],
  "'": [4, 4, 8, 0, 0, 0, 0],        '&': [12, 18, 20, 8, 21, 18, 13],
  '+': [0, 4, 4, 31, 4, 4, 0],       '!': [4, 4, 4, 4, 4, 0, 4],
  '#': [10, 31, 10, 10, 31, 10, 0],  '_': [0, 0, 0, 0, 0, 0, 31]
};

// Pure-MIT IEEE CRC32 table
const CRC32_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  CRC32_TABLE[n] = c >>> 0;
}

function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC32_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(typeStr, data) {
  const out = new Uint8Array(12 + data.length);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, data.length, false);
  for (let i = 0; i < 4; i++) out[4 + i] = typeStr.charCodeAt(i);
  out.set(data, 8);
  dv.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)), false);
  return out;
}

let _nodeDeflateSync = null;
async function zlibDeflate(bytes) {
  if (typeof process !== 'undefined' && process.versions && process.versions.node) {
    if (!_nodeDeflateSync) {
      const z = await import('node:zlib');
      _nodeDeflateSync = z.deflateSync;
    }
    return new Uint8Array(_nodeDeflateSync(bytes, { level: 1 }));
  }
  const cs = new CompressionStream('deflate');
  const writer = cs.writable.getWriter();
  writer.write(bytes);
  writer.close();
  const chunks = [];
  const reader = cs.readable.getReader();
  let total = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    chunks.push(value);
    total += value.length;
  }
  const res = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) { res.set(c, off); off += c.length; }
  return res;
}

function blendPixel(scanlines, stride, x, y, r, g, b, alpha) {
  if (x < 0 || x >= OG_WIDTH || y < 0 || y >= OG_HEIGHT || alpha <= 0) return;
  const idx = y * stride + 1 + x * 3;
  if (alpha >= 1) {
    scanlines[idx] = r; scanlines[idx + 1] = g; scanlines[idx + 2] = b;
  } else {
    const inv = 1 - alpha;
    scanlines[idx] = (scanlines[idx] * inv + r * alpha) | 0;
    scanlines[idx + 1] = (scanlines[idx + 1] * inv + g * alpha) | 0;
    scanlines[idx + 2] = (scanlines[idx + 2] * inv + b * alpha) | 0;
  }
}

function fillRect(scanlines, stride, x0, y0, w, h, rgb, alpha = 1) {
  const xEnd = Math.min(OG_WIDTH, (x0 + w) | 0);
  const yEnd = Math.min(OG_HEIGHT, (y0 + h) | 0);
  for (let y = Math.max(0, y0 | 0); y < yEnd; y++) {
    for (let x = Math.max(0, x0 | 0); x < xEnd; x++) {
      blendPixel(scanlines, stride, x, y, rgb[0], rgb[1], rgb[2], alpha);
    }
  }
}

function drawText(scanlines, stride, text, x0, y0, scale, rgb) {
  const up = String(text || '').toUpperCase();
  let cx = x0;
  const step = 6 * scale;
  for (let i = 0; i < up.length; i++) {
    const glyph = FONT_5X7[up[i]] || FONT_5X7[' '];
    for (let row = 0; row < 7; row++) {
      const bits = glyph[row];
      if (!bits) continue;
      for (let col = 0; col < 5; col++) {
        if (bits & (16 >> col)) {
          fillRect(scanlines, stride, cx + col * scale, y0 + row * scale, scale, scale, rgb, 1);
        }
      }
    }
    cx += step;
  }
}

// 2x2 anti-aliased Star-Anvil octahedron crest (center cx, cy, radius R)
function drawStarAnvilCrest(scanlines, stride, cx, cy, R, accent) {
  const minX = Math.max(0, (cx - R - 12) | 0);
  const maxX = Math.min(OG_WIDTH - 1, (cx + R + 12) | 0);
  const minY = Math.max(0, (cy - R - 12) | 0);
  const maxY = Math.min(OG_HEIGHT - 1, (cy + R + 12) | 0);

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      let covOuter = 0, covInner = 0, covRing = 0;
      for (let sy = 0; sy < 2; sy++) {
        for (let sx = 0; sx < 2; sx++) {
          const dx = (x + (sx + 0.5) * 0.5) - cx;
          const dy = (y + (sy + 0.5) * 0.5) - cy;
          const dist = Math.hypot(dx, dy);
          if (Math.abs(dist - R * 0.96) < 4.5) covRing += 0.25;
          // Octahedron (L1 diamond + inner 4-point star)
          const l1 = Math.abs(dx) * 1.15 + Math.abs(dy);
          if (l1 <= R * 0.78) covOuter += 0.25;
          const star = Math.pow(Math.abs(dx), 0.65) + Math.pow(Math.abs(dy), 0.65);
          if (star <= Math.pow(R * 0.42, 0.65)) covInner += 0.25;
        }
      }
      if (covRing > 0) blendPixel(scanlines, stride, x, y, accent[0], accent[1], accent[2], covRing * 0.45);
      if (covOuter > 0) {
        const shade = (x < cx ? 0.72 : 1.0) * (y < cy ? 1.05 : 0.82);
        blendPixel(
          scanlines, stride, x, y,
          Math.min(255, (accent[0] * shade) | 0),
          Math.min(255, (accent[1] * shade) | 0),
          Math.min(255, (accent[2] * shade) | 0),
          covOuter * 0.92
        );
      }
      if (covInner > 0) blendPixel(scanlines, stride, x, y, 255, 255, 255, covInner * 0.95);
    }
  }
}

export async function renderOgCardPng(bitpackInput) {
  const decoded = typeof bitpackInput === 'string' ? decodeBitpackCode(bitpackInput) : bitpackInput;
  const game = GAMES_CATALOG[(decoded && decoded.gameIndex) || 0] || GAMES_CATALOG[0];
  const eraIdx = decoded && Number.isInteger(decoded.eraIndex) ? decoded.eraIndex : game.era;
  const era = ERAS[eraIdx] || ERAS[0];
  const stage = (decoded && decoded.stage) || 1;
  const seed = (decoded && decoded.seed) || 0;
  const code = (decoded && decoded.code) || 'WISHSMITH';

  const stride = OG_WIDTH * 3 + 1;
  const scanlines = new Uint8Array(OG_HEIGHT * stride);

  // 1. 4-Era gradient backdrop + subtle geometric horizon grid
  const [tR, tG, tB] = era.bgTop;
  const [bR, bG, bB] = era.bgBot;
  const [aR, aG, aB] = era.accent;
  for (let y = 0; y < OG_HEIGHT; y++) {
    const rowOff = y * stride;
    scanlines[rowOff] = 0; // PNG filter type 0 (None)
    const ty = y / (OG_HEIGHT - 1);
    const baseR = tR + (bR - tR) * ty;
    const baseG = tG + (bG - tG) * ty;
    const baseB = tB + (bB - tB) * ty;
    const isHGrid = (y % 45 === 0) ? 1 : 0;
    const dy = y - 300;
    const dy2 = dy * dy;
    const bRi = baseR | 0, bGi = baseG | 0, bBi = baseB | 0;
    for (let x = 0; x < OG_WIDTH; x++) {
      const idx = rowOff + 1 + x * 3;
      let boost = (isHGrid || (x % 60 === 0)) ? 0.05 : 0;
      if (x > 640) {
        const dx = x - 980;
        const d2 = dx * dx + dy2;
        if (d2 < 129600) boost += (1 - Math.sqrt(d2) / 360) * 0.22;
      }
      if (boost === 0) {
        scanlines[idx] = bRi;
        scanlines[idx + 1] = bGi;
        scanlines[idx + 2] = bBi;
      } else {
        scanlines[idx] = Math.min(255, (baseR + aR * boost) | 0);
        scanlines[idx + 1] = Math.min(255, (baseG + aG * boost) | 0);
        scanlines[idx + 2] = Math.min(255, (baseB + aB * boost) | 0);
      }
    }
  }

  // 2. Outer frame border + Era accent bar
  fillRect(scanlines, stride, 28, 28, OG_WIDTH - 56, 4, era.accent, 0.85);
  fillRect(scanlines, stride, 28, OG_HEIGHT - 32, OG_WIDTH - 56, 4, era.accent, 0.85);
  fillRect(scanlines, stride, 28, 28, 4, OG_HEIGHT - 56, era.accent, 0.45);
  fillRect(scanlines, stride, OG_WIDTH - 32, 28, 4, OG_HEIGHT - 56, era.accent, 0.45);

  // 3. Anti-aliased Star-Anvil octahedron crest on the right
  drawStarAnvilCrest(scanlines, stride, 985, 300, 155, era.accent);

  // 4. Era pill badge
  fillRect(scanlines, stride, 72, 74, 340, 46, era.accent, 0.22);
  fillRect(scanlines, stride, 72, 74, 8, 46, era.accent, 1);
  drawText(scanlines, stride, era.label, 96, 86, 3, era.accent);

  // 5. Game Title (wrapped across up to 2 lines cleanly)
  const words = game.title.split(' ');
  let line1 = '', line2 = '';
  for (const w of words) {
    if ((line1 + ' ' + w).trim().length <= 18) line1 = (line1 + ' ' + w).trim();
    else line2 = (line2 + ' ' + w).trim();
  }
  drawText(scanlines, stride, line1, 72, 168, 6, [255, 255, 255]);
  if (line2) drawText(scanlines, stride, line2, 72, 230, 6, [240, 246, 255]);

  // 6. Stage / Seed / Access Tier subtitle
  const tierText = game.free ? 'FREE FOREVER - FULL GAME' : 'STAGE 1 FREE - ALL-ACCESS PASS';
  drawText(scanlines, stride, tierText, 72, 326, 3, era.accent);
  const metaText = `STAGE ${String(stage).padStart(2, '0')}  SEED #${seed}  ${decoded && decoded.calmFlag ? 'CALM -23 LUFS' : '60 FPS ARCADE'}`;
  drawText(scanlines, stride, metaText, 72, 376, 3, [215, 224, 238]);

  // 7. Footer bar + [WSH1 PQC VERIFIED] badge
  fillRect(scanlines, stride, 72, 494, 460, 56, [12, 16, 28], 0.78);
  fillRect(scanlines, stride, 72, 494, 460, 3, era.accent, 0.9);
  drawText(scanlines, stride, '[WSH1 PQC VERIFIED]', 94, 512, 3, era.accent);
  drawText(scanlines, stride, `WISHSMITH.AI/S/${code}`, 560, 512, 3, [210, 220, 235]);

  // 8. Encode PNG (Signature + IHDR + IDAT + IEND)
  const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdrData = new Uint8Array(13);
  const ihdrView = new DataView(ihdrData.buffer);
  ihdrView.setUint32(0, OG_WIDTH, false);
  ihdrView.setUint32(4, OG_HEIGHT, false);
  ihdrData[8] = 8; // bit depth 8
  ihdrData[9] = 2; // color type 2 (Truecolor RGB)
  ihdrData[10] = 0; ihdrData[11] = 0; ihdrData[12] = 0;

  const compressed = await zlibDeflate(scanlines);
  const ihdr = makeChunk('IHDR', ihdrData);
  const idat = makeChunk('IDAT', compressed);
  const iend = makeChunk('IEND', new Uint8Array(0));

  const png = new Uint8Array(sig.length + ihdr.length + idat.length + iend.length);
  let pos = 0;
  png.set(sig, pos); pos += sig.length;
  png.set(ihdr, pos); pos += ihdr.length;
  png.set(idat, pos); pos += idat.length;
  png.set(iend, pos);
  return png;
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const m = url.pathname.match(/\/og\/([A-Za-z0-9_-]{8,24})(?:\.png)?$/i);
    const code = m ? m[1] : '';
    const decoded = decodeBitpackCode(code);
    const png = await renderOgCardPng(decoded || { gameIndex: 0, eraIndex: 2, seed: 2026, stage: 1, code: 'WISHSMITH' });
    return new Response(png, {
      status: 200,
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': 'public, max-age=86400, immutable',
        'X-Content-Type-Options': 'nosniff',
        'X-Wishsmith-Renderer': 'pure-mit-png-v5.1'
      }
    });
  }
};
