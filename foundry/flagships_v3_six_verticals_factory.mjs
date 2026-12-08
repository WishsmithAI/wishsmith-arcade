#!/usr/bin/env node
// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Wishsmith Arcade — Pillar 3: All 6 Complete Flagship Vertical Productions Factory (v3)
 * (`foundry/flagships_v3_six_verticals_factory.mjs`)
 *
 * Pure Node.js built-ins (zero external npm dependencies, zero network URLs):
 * Deterministically compiles all 6 self-contained playable HTML5/WebGL2/Canvas Flagships
 * (`< 96 KB` each), the 6-Wing `index.html` launcher, and 3 standalone `< 40 KB`
 * `.metastream.json` + bilingual `_en_es.vtt` episode tracks into `site/flagships_v3/`.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { BOOK1_LANTERN_FOX_24P } from '../../wishsmith-forge/packages/storybook-companion/flagship_book1_lantern_fox.mjs';
import {
  OCULUS_15_VISEMES,
  alignPhonemesTo15Visemes,
  englishCleanroomG2p,
  spanishCleanroomG2p,
} from '../../wishsmith-forge/packages/storybook-companion/spanish_cleanroom_g2p.mjs';
import {
  MAX_LORO_ROOM_HASH_BYTES,
  WISHSHOW_ROUND_FORMATS,
  encodeLoroRoomBuzzerHash,
} from './show_and_genre_worlds_factory.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
export const ARCADE_ROOT = resolve(__dirname, '..');
export const FLAGSHIPS_V3_OUT_DIR = join(ARCADE_ROOT, 'site', 'flagships_v3');
export const FLAGSHIPS_V3_EPISODES_DIR = join(FLAGSHIPS_V3_OUT_DIR, 'episodes');
export const MAX_FLAGSHIP_HTML_BYTES = 96 * 1024; // 98,304 B
export const MAX_METASTREAM_BYTES = 40 * 1024;    // 40,960 B

export const PALEOPARK_7_GENERA = Object.freeze([
  'Tyrannosaurus',
  'Triceratops',
  'Velociraptor',
  'Brachiosaurus',
  'Stegosaurus',
  'Ankylosaurus',
  'Pteranodon',
]);

export const HOMESCHOOL_5_LABS = Object.freeze([
  { id: 'lab1_projectile_pendulum', name: 'Lab 1: Projectile & Pendulum Lab' },
  { id: 'lab2_gray_scott_coral', name: 'Lab 2: Gray-Scott Coral Ecology' },
  { id: 'lab3_voxel_fractions', name: 'Lab 3: Voxel Fractions Quarry' },
  { id: 'lab4_logic_gears', name: 'Lab 4: Logic & Gear Contraptions' },
  { id: 'lab5_bilingual_acoustics', name: 'Lab 5: Bilingual Acoustics & Reading' },
]);

export const FLAGSHIPS_V3_MANIFEST = Object.freeze([
  {
    id: '01_book1_lantern_fox_bilingual',
    file: '01_book1_lantern_fox_bilingual.html',
    wing: 'Wing 1 — Living Literature',
    title: 'The Lantern Fox & The Old Oak (24p Bilingual)',
    badge: '24P EN/ES TÚ + 15-VISEME',
    accent: '#f59e0b',
    summary: 'Complete 24-page interactive bilingual talking storybook with L1-L3 Dolch toggle, branching kindness choices, 15-viseme portrait, WebAudio formant karaoke, and OKLCH spreads.',
  },
  {
    id: '02_wishshow_party_120_edition',
    file: '02_wishshow_party_120_edition.html',
    wing: 'Wing 2 — Living-Room Party Show',
    title: 'WishShow Party 120 Edition',
    badge: '7 ROUNDS · 120 PROMPTS · #ROOM=',
    accent: '#fbbf24',
    summary: '7-round 3D TV game show with 120 clean-room family prompts, 24-peg ratcheting wheel, lockout buzzers, survey, price slider, sketch clue, finale wager, and <=61B Loro #room= QR sync.',
  },
  {
    id: '03_cartoon_miniseries_3ep_player',
    file: '03_cartoon_miniseries_3ep_player.html',
    wing: 'Wing 3 — 3D Animated Mini-Series',
    title: 'Wishsmith 3-Episode Cartoon Mini-Series',
    badge: '3 EPISODES · METASTREAM + VTT',
    accent: '#f472b6',
    summary: '3 complete voiced 3D animated episodes with Metastream shot-reverse-shot auto-cuts, 15-viseme lip-sync, bilingual EN/ES tú captions, .vtt download, and <40KB .metastream.json replay export.',
  },
  {
    id: '04_snapbrick_3sector_campaign',
    file: '04_snapbrick_3sector_campaign.html',
    wing: 'Wing 4 — Snap-Block Co-Op Action',
    title: 'SnapBrick 3-Sector Co-Op Campaign',
    badge: '3 SECTORS · 2P CO-OP · 12-FPS',
    accent: '#38bdf8',
    summary: '3-sector 2P local co-op campaign (Orbital Stud Dock, Telekinetic Chasm, Clockwork Core Boss) with rounded Peg-Pals, 3-hit energy-foil smear parries, stud-bridges, and B-key 12-FPS mode.',
  },
  {
    id: '05_shiftmech_paleopark_full_sim',
    file: '05_shiftmech_paleopark_full_sim.html',
    wing: 'Wing 5 — Robotics & Paleo-Sanctuary',
    title: 'Shift-Mech & 7-Genus Paleo-Sanctuary Sim',
    badge: '24-TICK URDF · 7 GENERA · IK',
    accent: '#34d399',
    summary: '24-tick Truck/Jet-to-Biped URDF Shift-Mech with 2-bone FABRIK IK ranger patrol managing 7 scientific dinosaur genera with live nutrition, herd, and paddock-integrity FSMs.',
  },
  {
    id: '06_homeschool_5lab_stem_suite',
    file: '06_homeschool_5lab_stem_suite.html',
    wing: 'Wing 6 — Adaptive Homeschool STEM',
    title: 'Homeschool 5-Lab Adaptive STEM Suite',
    badge: '5 LABS · GLICKO-2 · 0-SOCKET',
    accent: '#a78bfa',
    summary: '5 interactive STEM & physics labs (Projectile/Pendulum, Gray-Scott Coral, Voxel Fractions, Logic/Gears, Bilingual Acoustics) powered by Glicko-2 (0.75 win target) with strict 0-socket COPPA airgap.',
  },
]);

// ============================================================================
// Shared Clean-Room Shell Helpers
// ============================================================================

function safeInlineJson(obj) {
  return JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

const SHARED_BASE_CSS = `
:root{--bg:#0b1020;--panel:#131b31;--panel2:#1b2644;--ink:#f3f6ff;--muted:#9fb0d6;--border:#2b3a66;--good:#34d399;--warn:#fbbf24;--foe:#5B357E;}
*{box-sizing:border-box;}
html,body{margin:0;padding:0;background:var(--bg);color:var(--ink);font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;min-height:100vh;}
button,select,input{font:inherit;color:var(--ink);}
button{background:var(--panel2);border:1px solid var(--border);border-radius:10px;padding:7px 12px;cursor:pointer;font-weight:600;transition:transform .08s,background .15s;}
button:hover{background:#25345e;}
button:active{transform:translateY(1px);}
button.primary{background:var(--accent,#38bdf8);color:#08101f;border-color:transparent;}
button.active{outline:2px solid var(--accent,#38bdf8);background:#243563;}
.topbar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;background:var(--panel);border-bottom:1px solid var(--border);}
.brand{display:flex;align-items:center;gap:10px;font-weight:800;letter-spacing:.2px;}
.pill{display:inline-block;padding:3px 9px;border-radius:999px;font-size:12px;font-weight:700;background:#1e2b4f;border:1px solid var(--border);color:var(--accent,#38bdf8);}
.wrap{max-width:1280px;margin:0 auto;padding:12px;display:grid;gap:12px;}
.card{background:var(--panel);border:1px solid var(--border);border-radius:14px;padding:12px;}
canvas{display:block;width:100%;border-radius:12px;background:#070c18;border:1px solid var(--border);}
.row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;}
.muted{color:var(--muted);font-size:13px;}
.mono{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;}
`;

// ============================================================================
// 1. Flagship 01: 24-Page Bilingual Lantern Fox Interactive Talking Storybook
// ============================================================================

function compileFlagship01Book1Html() {
  const visemeIndex = Object.fromEntries(OCULUS_15_VISEMES.map((v, i) => [v, i]));
  const compactPages = BOOK1_LANTERN_FOX_24P.pages.map((p) => ({
    n: p.page_number,
    r: p.role === 'foe' ? 1 : 0,
    s: p.scene,
    ax: p.accent_hex,
    he: p.heading_en,
    hs: p.heading_es,
    l: [
      [p.levels.L1.en, p.levels.L1.es],
      [p.levels.L2.en, p.levels.L2.es],
      [p.levels.L3.en, p.levels.L3.es],
    ],
    ch: p.choices.map((c) => [c.id, c.label_en, c.label_es, c.kindness_points]),
    rc: p.painting_recipe_12,
    dt: p.oklch_deuteranopia_delta,
    ke: p.karaoke_en.tokens.map((t) => [t.word, t.start_ms, t.end_ms]),
    ks: p.karaoke_es.tokens.map((t) => [t.word, t.start_ms, t.end_ms]),
    ve: p.karaoke_en.visemes.map((v) => [visemeIndex[v.viseme] ?? 0, Math.round(v.start_ms), Math.round(v.end_ms)]),
    vs: p.karaoke_es.visemes.map((v) => [visemeIndex[v.viseme] ?? 0, Math.round(v.start_ms), Math.round(v.end_ms)]),
  }));

  const payload = {
    titleEn: BOOK1_LANTERN_FOX_24P.title_en,
    titleEs: BOOK1_LANTERN_FOX_24P.title_es,
    visemes: OCULUS_15_VISEMES,
    foeHex: BOOK1_LANTERN_FOX_24P.foe_only_hex,
    pages: compactPages,
  };

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Book #1: The Lantern Fox &amp; The Old Oak (24p Bilingual)</title>
<style>
:root{--accent:#f59e0b;}
${SHARED_BASE_CSS}
.book-grid{display:grid;grid-template-columns:1.55fr 1fr;gap:12px;}
@media(max-width:920px){.book-grid{grid-template-columns:1fr;}}
.karaoke-box{min-height:92px;padding:12px;border-radius:12px;background:#0c1428;border:1px solid var(--border);font-size:21px;line-height:1.55;}
.kw{display:inline-block;padding:2px 5px;border-radius:6px;margin:0 2px;transition:background .1s,color .1s;}
.kw.lit{background:#f59e0b;color:#0a0f1c;font-weight:800;}
.choice-btn{width:100%;text-align:left;padding:10px 12px;margin-top:6px;background:#162447;border:1px solid #35508c;}
.choice-btn.picked{border-color:#34d399;background:#11362c;}
.portrait-row{display:flex;gap:12px;align-items:center;}
</style>
</head>
<body>
<div class="topbar" data-hud="true">
  <div class="brand">
    <a href="index.html" style="color:var(--accent);text-decoration:none">&larr; Gallery</a>
    <span>Book #1: The Lantern Fox &amp; The Old Oak</span>
    <span class="pill" id="badge">24 PAGES · EN / ES TÚ</span>
  </div>
  <div class="row">
    <button id="btnLang" class="primary">Lang: EN</button>
    <button id="btnL1">L1</button>
    <button id="btnL2" class="active">L2</button>
    <button id="btnL3">L3</button>
    <button id="btnSpeak" class="primary">&#9654; Read Aloud</button>
    <span class="pill" id="hudKind">Kindness: 0</span>
    <span class="pill">0-SOCKET AIRGAP</span>
  </div>
</div>

<div class="wrap">
  <div class="book-grid">
    <div class="card">
      <div class="row" style="justify-content:space-between;margin-bottom:8px;">
        <strong id="pageHeading">1. The Red Fox at Dusk</strong>
        <span class="muted mono" id="recipeMeta">OKLCH dE >= 21.0</span>
      </div>
      <canvas id="spreadCanvas" width="760" height="440"></canvas>
      <div class="row" style="justify-content:space-between;margin-top:10px;">
        <button id="btnPrev">&larr; Prev Page</button>
        <div class="row">
          <input id="pageSlider" type="range" min="1" max="24" value="1" style="width:200px">
          <span class="mono" id="pageNum">1 / 24</span>
        </div>
        <button id="btnNext">Next Page &rarr;</button>
      </div>
    </div>

    <div class="card" style="display:flex;flex-direction:column;gap:10px;">
      <div class="portrait-row">
        <canvas id="portraitCanvas" width="148" height="148" style="width:148px;height:148px;flex:none;"></canvas>
        <div>
          <div style="font-weight:800;font-size:15px;">Lantern Fox Narrator</div>
          <div class="muted">15-Viseme Lip-Sync Portrait</div>
          <div class="pill mono" id="visemeTag" style="margin-top:6px;">viseme: sil</div>
          <div class="muted" id="levelNote" style="margin-top:6px;">Dolch L2 · LatAm ES tú</div>
        </div>
      </div>

      <div class="karaoke-box" id="karaokeBox"></div>
      <div class="muted" id="subText"></div>

      <div id="choicePanel" style="display:none;border-top:1px solid var(--border);padding-top:8px;">
        <strong style="color:var(--good);" id="choiceTitle">Kindness Choice</strong>
        <div id="choiceList"></div>
      </div>

      <div class="muted" style="margin-top:auto;font-size:12px;">
        Keys: &larr;/&rarr; turn pages &middot; Space Read Aloud karaoke &middot; L toggle EN/ES &middot; 1/2/3 reading level.
      </div>
    </div>
  </div>
</div>

<script>
const BOOK = ${safeInlineJson(payload)};
const PALETTES = [
  {bg:'#172442', fg:'#f7d96b', mid:'#27416e'},
  {bg:'#f5f0e0', fg:'#243d5c', mid:'#dfd3b6'},
  {bg:'#1c382e', fg:'#f2e0b3', mid:'#2d5747'},
  {bg:'#edf5fa', fg:'#2e2657', mid:'#cbe0ee'},
  {bg:'#29213d', fg:'#c2ebf5', mid:'#3e315c'},
  {bg:'#f2e6d1', fg:'#47291a', mid:'#d8c2a0'},
  {bg:'#1a3047', fg:'#f5c79e', mid:'#2b4e70'}
];
const FORMANTS = {
  sil:[0,0], PP:[300,900], FF:[400,1500], TH:[420,1600], DD:[380,1750],
  kk:[350,1400], CH:[420,2100], SS:[460,2400], nn:[340,1450], RR:[480,1350],
  aa:[730,1150], E:[530,1850], I:[310,2250], O:[480,850], U:[330,760]
};

let pageIdx = 0;
let lang = 'en';
let levelIdx = 1; // 0=L1, 1=L2, 2=L3
let kindness = 0;
const pickedChoices = {};
let speaking = false;
let speakStartPerf = 0;
let activeViseme = 'sil';
let activeWordIdx = -1;
let audioCtx = null;

const spreadCv = document.getElementById('spreadCanvas');
const sctx = spreadCv.getContext('2d');
const portCv = document.getElementById('portraitCanvas');
const pctx = portCv.getContext('2d');

function ensureAudio() {
  if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
}

function playFormantSyllable(viseme, durSec, pitchHz) {
  if (!audioCtx || viseme === 'sil') return;
  const f = FORMANTS[viseme] || [500, 1400];
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const filt = audioCtx.createBiquadFilter();
  const gain = audioCtx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(pitchHz, now);
  osc.frequency.linearRampToValueAtTime(pitchHz * 1.06, now + durSec * 0.5);
  filt.type = 'bandpass';
  filt.frequency.setValueAtTime(f[0] + (f[1] - f[0]) * 0.35, now);
  filt.Q.value = 3.2;
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.065, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, now + Math.max(0.06, durSec));
  osc.connect(filt); filt.connect(gain); gain.connect(audioCtx.destination);
  osc.start(now); osc.stop(now + Math.max(0.07, durSec + 0.01));
}

function getPage() { return BOOK.pages[pageIdx]; }

function buildActiveWords(pg) {
  if (levelIdx === 1) {
    return (lang === 'en' ? pg.ke : pg.ks).map((t) => ({ word: t[0], s: t[1], e: t[2] }));
  }
  const text = pg.l[levelIdx][lang === 'en' ? 0 : 1];
  const words = text.split(/\\s+/).filter(Boolean);
  let cur = 60;
  return words.map((w) => {
    const dur = Math.max(160, Math.min(480, 110 + w.length * 36));
    const item = { word: w, s: cur, e: cur + dur };
    cur += dur + 45;
    return item;
  });
}

function renderKaraokeWords(litIdx) {
  const pg = getPage();
  const box = document.getElementById('karaokeBox');
  const words = buildActiveWords(pg);
  box.innerHTML = words.map((w, i) =>
    '<span class="kw' + (i === litIdx ? ' lit' : '') + '">' + w.word.replace(/</g,'&lt;') + '</span>'
  ).join(' ');
  const altText = pg.l[levelIdx][lang === 'en' ? 1 : 0];
  document.getElementById('subText').textContent = (lang === 'en' ? 'ES (tú): ' : 'EN: ') + altText;
}

function renderChoices(pg) {
  const panel = document.getElementById('choicePanel');
  const list = document.getElementById('choiceList');
  if (!pg.ch || pg.ch.length === 0) {
    panel.style.display = 'none';
    return;
  }
  panel.style.display = 'block';
  document.getElementById('choiceTitle').textContent = lang === 'en' ? 'Branching Kindness Choice' : 'Elección Amable';
  list.innerHTML = '';
  pg.ch.forEach((c) => {
    const btn = document.createElement('button');
    btn.className = 'choice-btn' + (pickedChoices[pg.n] === c[0] ? ' picked' : '');
    btn.textContent = (lang === 'en' ? c[1] : c[2]) + ' (+' + c[3] + ')';
    btn.onclick = () => {
      if (!pickedChoices[pg.n]) kindness += c[3];
      pickedChoices[pg.n] = c[0];
      document.getElementById('hudKind').textContent = 'Kindness: ' + kindness;
      renderChoices(pg);
      ensureAudio();
      playFormantSyllable('aa', 0.14, 340);
      playFormantSyllable('I', 0.18, 440);
    };
    list.appendChild(btn);
  });
}

function drawSpread(t) {
  const pg = getPage();
  const pal = PALETTES[pg.rc[1] % PALETTES.length];
  const W = spreadCv.width, H = spreadCv.height;
  const horizon = H * (pg.rc[2] / 1000);
  const fx = W * (pg.rc[3] / 1000);
  const fy = H * (pg.rc[4] / 1000);

  // Sky / backdrop
  const grad = sctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, pal.bg);
  grad.addColorStop(1, pal.mid);
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, W, H);

  // Stars or morning rays
  for (let i = 0; i < 28; i++) {
    const sx = ((i * 97 + pg.n * 43) % W);
    const sy = ((i * 53 + pg.n * 29) % Math.max(80, horizon - 20));
    const tw = 1.5 + Math.sin(t * 2.5 + i) * 1.1;
    sctx.fillStyle = pal.fg;
    sctx.globalAlpha = 0.55;
    sctx.beginPath(); sctx.arc(sx, sy, Math.max(0.8, tw), 0, Math.PI * 2); sctx.fill();
  }
  sctx.globalAlpha = 1;

  // Rolling ground hill
  sctx.fillStyle = pal.mid;
  sctx.beginPath();
  sctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 40) {
    const y = horizon + Math.sin(x * 0.008 + pg.n) * 24;
    sctx.lineTo(x, y);
  }
  sctx.lineTo(W, H);
  sctx.closePath();
  sctx.fill();

  // Old Oak Tree silhouette
  const oakX = pg.n >= 16 ? W * 0.68 : W * 0.78;
  sctx.fillStyle = '#3b2416';
  sctx.fillRect(oakX - 24, horizon - 125, 48, 155);
  sctx.fillStyle = pg.n >= 17 ? '#b5892b' : '#264d36';
  for (let k = -2; k <= 2; k++) {
    sctx.beginPath();
    sctx.arc(oakX + k * 34, horizon - 135 + Math.abs(k) * 12, 48, 0, Math.PI * 2);
    sctx.fill();
  }

  // Pond / Bridge scene accents
  if (pg.s.includes('pond')) {
    sctx.fillStyle = '#24668c';
    sctx.beginPath(); sctx.ellipse(W * 0.34, horizon + 55, 130, 32, 0, 0, Math.PI * 2); sctx.fill();
  }
  if (pg.s.includes('bridge') || pg.r === 1) {
    sctx.fillStyle = '#6e4726';
    sctx.fillRect(W * 0.2, horizon + 12, W * 0.45, 20);
  }

  // Foe-only #5B357E shadow gust on foe pages (13 & 14)
  if (pg.r === 1) {
    sctx.save();
    sctx.fillStyle = BOOK.foeHex;
    sctx.globalAlpha = 0.78;
    for (let s = 0; s < 5; s++) {
      const ox = W * 0.54 + Math.sin(t * 2 + s) * 24;
      const oy = horizon - 40 - s * 16;
      sctx.beginPath(); sctx.ellipse(ox, oy, 72 - s * 8, 22, Math.sin(t + s) * 0.2, 0, Math.PI * 2); sctx.fill();
    }
    sctx.restore();
  }

  // Lantern Fox Hero + Glowing Lantern
  const bob = Math.sin(t * 3.1) * 4;
  const foxX = Math.max(120, Math.min(W - 180, fx * 0.72));
  const foxY = horizon + 20 + bob;

  // Lantern warm radial aura
  const lanX = foxX + 54, lanY = foxY - 26 + Math.sin(t * 4) * 3;
  const glow = sctx.createRadialGradient(lanX, lanY, 4, lanX, lanY, 92 + Math.sin(t * 5) * 8);
  glow.addColorStop(0, 'rgba(255,224,118,0.92)');
  glow.addColorStop(0.45, 'rgba(245,158,11,0.34)');
  glow.addColorStop(1, 'rgba(245,158,11,0)');
  sctx.fillStyle = glow;
  sctx.beginPath(); sctx.arc(lanX, lanY, 100, 0, Math.PI * 2); sctx.fill();

  // Fox body, tail, ears, scarf
  sctx.fillStyle = '#d95b26';
  sctx.beginPath(); sctx.ellipse(foxX, foxY, 34, 24, 0, 0, Math.PI * 2); sctx.fill();
  sctx.beginPath(); sctx.ellipse(foxX - 38, foxY + 4, 28, 12, -0.35, 0, Math.PI * 2); sctx.fill();
  sctx.fillStyle = '#fff3d6';
  sctx.beginPath(); sctx.arc(foxX - 58, foxY - 4, 8, 0, Math.PI * 2); sctx.fill();
  // Head
  sctx.fillStyle = '#e6672e';
  sctx.beginPath(); sctx.arc(foxX + 12, foxY - 30, 21, 0, Math.PI * 2); sctx.fill();
  sctx.beginPath(); sctx.moveTo(foxX - 2, foxY - 46); sctx.lineTo(foxX + 4, foxY - 68); sctx.lineTo(foxX + 12, foxY - 48); sctx.fill();
  sctx.beginPath(); sctx.moveTo(foxX + 14, foxY - 48); sctx.lineTo(foxX + 24, foxY - 68); sctx.lineTo(foxX + 29, foxY - 45); sctx.fill();
  sctx.fillStyle = '#111827';
  sctx.beginPath(); sctx.arc(foxX + 20, foxY - 33, 3.2, 0, Math.PI * 2); sctx.fill();

  // Lantern box
  sctx.strokeStyle = '#fbbf24'; sctx.lineWidth = 3;
  sctx.beginPath(); sctx.moveTo(foxX + 28, foxY - 8); sctx.lineTo(lanX, lanY - 12); sctx.stroke();
  sctx.fillStyle = '#fde68a';
  sctx.fillRect(lanX - 9, lanY - 10, 18, 22);
  sctx.strokeStyle = '#92400e'; sctx.lineWidth = 2;
  sctx.strokeRect(lanX - 9, lanY - 10, 18, 22);

  // Page footer badge inside canvas
  sctx.fillStyle = 'rgba(8,14,28,0.68)';
  sctx.fillRect(14, H - 36, 330, 24);
  sctx.fillStyle = pal.fg;
  sctx.font = 'bold 12px ui-monospace,monospace';
  sctx.fillText('OKLCH dE=' + pg.dt.toFixed(1) + ' | Recipe12[' + pg.rc.slice(0,4).join(',') + '] | ' + (pg.r ? 'FOE #5B357E' : 'SAFE'), 22, H - 20);
}

function drawPortrait(viseme) {
  const W = portCv.width, H = portCv.height;
  pctx.fillStyle = '#13203d';
  pctx.fillRect(0, 0, W, H);
  // Fox portrait face
  pctx.fillStyle = '#e06328';
  pctx.beginPath(); pctx.arc(74, 80, 48, 0, Math.PI * 2); pctx.fill();
  // Ears
  pctx.beginPath(); pctx.moveTo(32, 46); pctx.lineTo(42, 12); pctx.lineTo(62, 38); pctx.fill();
  pctx.beginPath(); pctx.moveTo(86, 38); pctx.lineTo(106, 12); pctx.lineTo(116, 46); pctx.fill();
  // Cheeks
  pctx.fillStyle = '#fdf3dc';
  pctx.beginPath(); pctx.ellipse(74, 96, 36, 24, 0, 0, Math.PI * 2); pctx.fill();
  // Eyes
  pctx.fillStyle = '#0f172a';
  pctx.beginPath(); pctx.arc(56, 68, 5, 0, Math.PI * 2); pctx.arc(92, 68, 5, 0, Math.PI * 2); pctx.fill();
  // Nose
  pctx.beginPath(); pctx.ellipse(74, 84, 7, 5, 0, 0, Math.PI * 2); pctx.fill();

  // 15-viseme mouth geometry
  const openMap = {sil:2, PP:2, FF:4, TH:7, DD:9, kk:10, CH:8, SS:5, nn:7, RR:8, aa:18, E:13, I:10, O:15, U:12};
  const wideMap = {sil:18, PP:20, FF:22, TH:20, DD:18, kk:17, CH:14, SS:24, nn:18, RR:15, aa:22, E:26, I:25, O:14, U:10};
  const mh = openMap[viseme] || 4;
  const mw = wideMap[viseme] || 18;
  pctx.fillStyle = '#4c1122';
  pctx.beginPath(); pctx.ellipse(74, 102, mw * 0.5, mh * 0.5, 0, 0, Math.PI * 2); pctx.fill();
  if (viseme === 'FF' || viseme === 'TH' || viseme === 'SS') {
    pctx.fillStyle = '#ffffff';
    pctx.fillRect(74 - mw * 0.36, 102 - mh * 0.35, mw * 0.72, 3);
  }
  document.getElementById('visemeTag').textContent = 'viseme: ' + viseme;
}

function stopReading() {
  speaking = false;
  activeViseme = 'sil';
  activeWordIdx = -1;
  renderKaraokeWords(-1);
  drawPortrait('sil');
  document.getElementById('btnSpeak').textContent = '\\u25B6 Read Aloud';
}

function startReading() {
  ensureAudio();
  if (speaking) { stopReading(); return; }
  speaking = true;
  speakStartPerf = performance.now();
  lastPlayedWord = -1;
  document.getElementById('btnSpeak').textContent = '\\u25A0 Stop';
}

let lastPlayedWord = -1;

function syncPageUI() {
  stopReading();
  const pg = getPage();
  document.getElementById('pageHeading').textContent = lang === 'en' ? pg.he : pg.hs;
  document.getElementById('recipeMeta').textContent = 'OKLCH dE=' + pg.dt.toFixed(1) + ' · Page ' + pg.n + '/24';
  document.getElementById('pageNum').textContent = pg.n + ' / 24';
  document.getElementById('pageSlider').value = pg.n;
  document.getElementById('btnLang').textContent = lang === 'en' ? 'Lang: EN' : 'Idioma: ES (tú)';
  ['btnL1','btnL2','btnL3'].forEach((id, i) => document.getElementById(id).classList.toggle('active', i === levelIdx));
  document.getElementById('levelNote').textContent = 'Dolch L' + (levelIdx + 1) + ' · LatAm ES tú';
  renderKaraokeWords(-1);
  renderChoices(pg);
  drawPortrait('sil');
}

document.getElementById('btnPrev').onclick = () => { if (pageIdx > 0) { pageIdx--; syncPageUI(); } };
document.getElementById('btnNext').onclick = () => { if (pageIdx < BOOK.pages.length - 1) { pageIdx++; syncPageUI(); } };
document.getElementById('pageSlider').oninput = (e) => { pageIdx = Math.max(0, Math.min(23, Number(e.target.value) - 1)); syncPageUI(); };
document.getElementById('btnLang').onclick = () => { lang = lang === 'en' ? 'es' : 'en'; syncPageUI(); };
document.getElementById('btnL1').onclick = () => { levelIdx = 0; syncPageUI(); };
document.getElementById('btnL2').onclick = () => { levelIdx = 1; syncPageUI(); };
document.getElementById('btnL3').onclick = () => { levelIdx = 2; syncPageUI(); };
document.getElementById('btnSpeak').onclick = startReading;

window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') { if (pageIdx < 23) { pageIdx++; syncPageUI(); } }
  else if (e.key === 'ArrowLeft') { if (pageIdx > 0) { pageIdx--; syncPageUI(); } }
  else if (e.key === ' ') { e.preventDefault(); startReading(); }
  else if (e.key.toLowerCase() === 'l') { lang = lang === 'en' ? 'es' : 'en'; syncPageUI(); }
  else if (e.key === '1') { levelIdx = 0; syncPageUI(); }
  else if (e.key === '2') { levelIdx = 1; syncPageUI(); }
  else if (e.key === '3') { levelIdx = 2; syncPageUI(); }
});

function tick(now) {
  drawSpread(now * 0.001);
  if (speaking) {
    const pg = getPage();
    const elapsed = now - speakStartPerf;
    const words = buildActiveWords(pg);
    const visFrames = lang === 'en' ? pg.ve : pg.vs;
    let wIdx = -1;
    for (let i = 0; i < words.length; i++) {
      if (elapsed >= words[i].s && elapsed <= words[i].e + 35) { wIdx = i; break; }
    }
    if (wIdx !== activeWordIdx) {
      activeWordIdx = wIdx;
      renderKaraokeWords(wIdx);
      if (wIdx >= 0 && wIdx !== lastPlayedWord) {
        lastPlayedWord = wIdx;
        const vCur = visFrames.find((vf) => elapsed >= vf[1] && elapsed <= vf[2]);
        const vName = vCur ? BOOK.visemes[vCur[0]] : 'aa';
        playFormantSyllable(vName, (words[wIdx].e - words[wIdx].s) / 1000, lang === 'en' ? 235 + (wIdx % 4) * 18 : 255 + (wIdx % 4) * 16);
      }
    }
    let vis = 'sil';
    for (let i = 0; i < visFrames.length; i++) {
      if (elapsed >= visFrames[i][1] && elapsed <= visFrames[i][2]) { vis = BOOK.visemes[visFrames[i][0]]; break; }
    }
    if (vis !== activeViseme) {
      activeViseme = vis;
      drawPortrait(vis);
    }
    const maxEnd = words.length ? words[words.length - 1].e + 220 : 500;
    if (elapsed > maxEnd) stopReading();
  }
  requestAnimationFrame(tick);
}

syncPageUI();
requestAnimationFrame(tick);
</script>
</body>
</html>`;
}

// ============================================================================
// 2. Flagship 02: WishShow Party 120 Edition (7 Rounds, 120 Prompts, #room= CRDT)
// ============================================================================

function buildWishShow120Prompts() {
  const prompts = [];
  let id = 1;
  const add = (round, cat, q, a, extra = {}) => {
    prompts.push({ id: id++, r: round, c: cat, q, a, ...extra });
  };

  // Round 0: trivia_grid (20 prompts)
  const trivia = [
    ['Nature', 'Which planet is famous for its wide icy rings?', 'Saturn'],
    ['Nature', 'What gas do green trees release during sunlight?', 'Oxygen'],
    ['Nature', 'How many legs does a garden spider have?', 'Eight'],
    ['Nature', 'Which bird can hover backward near blossoms?', 'Hummingbird'],
    ['Science', 'At what Celsius temperature does pure water freeze?', 'Zero degrees'],
    ['Science', 'What instrument measures air pressure in weather?', 'Barometer'],
    ['Science', 'Which metal stays liquid at ordinary room warmth?', 'Mercury'],
    ['Science', 'What is the hardest naturally occurring mineral?', 'Diamond'],
    ['World', 'Which ocean lies between Asia and the Americas?', 'Pacific Ocean'],
    ['World', 'What is the largest hot desert on Earth?', 'Sahara'],
    ['World', 'Which river winds through Egypt to the sea?', 'Nile River'],
    ['World', 'On which continent do wild kangaroos live?', 'Australia'],
    ['Music', 'How many strings are on a standard violin?', 'Four'],
    ['Music', 'Which brass instrument uses a sliding tube?', 'Trombone'],
    ['Music', 'What Italian word tells musicians to play softly?', 'Piano'],
    ['Music', 'How many black keys sit in one piano octave?', 'Five'],
    ['Space', 'What is the closest star to our planet Earth?', 'The Sun'],
    ['Space', 'Which red rocky neighbor orbits beyond Earth?', 'Mars'],
    ['Space', 'What pulls ocean tides up and down each day?', 'Lunar gravity'],
    ['Space', 'What is a group of billions of stars called?', 'Galaxy'],
  ];
  for (const [c, q, a] of trivia) add(0, c, q, a);

  // Round 1: prize_wheel_ratchet (20 prompts)
  const wheel = [
    ['Phrase', 'Fill in the sunny motto: Early bird catches the ____', 'Worm'],
    ['Phrase', 'Complete the teamwork saying: Many hands make light ____', 'Work'],
    ['Animal', 'Unscramble this ocean mammal: H-A-W-L-E', 'Whale'],
    ['Animal', 'Unscramble this striped runner: E-B-R-A-Z', 'Zebra'],
    ['Kitchen', 'What yellow fruit curves like a crescent moon?', 'Banana'],
    ['Kitchen', 'Which crunchy orange root grows underground?', 'Carrot'],
    ['Color', 'Mix blue and yellow paint to create which color?', 'Green'],
    ['Color', 'Mix red and blue paint to create which color?', 'Purple'],
    ['Weather', 'What colorful arc shines after rain meets sunlight?', 'Rainbow'],
    ['Weather', 'Frozen crystal flakes falling in winter are called what?', 'Snow'],
    ['Place', 'Where do ships tie up safely along a coast?', 'Harbor'],
    ['Place', 'What tall tower guides boats away from rocks at night?', 'Lighthouse'],
    ['Hobby', 'What paper craft folds cranes without scissors?', 'Origami'],
    ['Hobby', 'What board game uses knights, rooks, and pawns?', 'Chess'],
    ['Riddle', 'I have hands on my face yet cannot clap. What am I?', 'Clock'],
    ['Riddle', 'I have keys yet open zero doors. What am I?', 'Keyboard'],
    ['Riddle', 'The more you take away, the larger I grow. What am I?', 'Hole'],
    ['Riddle', 'I travel the globe while staying in a corner. What am I?', 'Stamp'],
    ['Math', 'What is seven multiplied by eight?', 'Fifty-six'],
    ['Math', 'How many sides does a regular hexagon have?', 'Six'],
  ];
  for (const [c, q, a] of wheel) add(1, c, q, a);

  // Round 2: lightning_buzzer_lockout (20 prompts)
  const lightning = [
    ['Fast Fact', 'First to buzz: Name the tallest land animal.', 'Giraffe'],
    ['Fast Fact', 'First to buzz: How many minutes fill one hour?', 'Sixty'],
    ['Fast Fact', 'First to buzz: Which month has only 28 or 29 days?', 'February'],
    ['Fast Fact', 'First to buzz: What shape has three straight sides?', 'Triangle'],
    ['Fast Fact', 'First to buzz: Which insect makes golden honey?', 'Honeybee'],
    ['Fast Fact', 'First to buzz: What season follows autumn?', 'Winter'],
    ['Fast Fact', 'First to buzz: Name the baby of a sheep.', 'Lamb'],
    ['Fast Fact', 'First to buzz: What color is an emerald gem?', 'Green'],
    ['Fast Fact', 'First to buzz: How many continents exist on Earth?', 'Seven'],
    ['Fast Fact', 'First to buzz: What organ pumps blood through your body?', 'Heart'],
    ['Fast Fact', 'First to buzz: Which direction does the sun rise?', 'East'],
    ['Fast Fact', 'First to buzz: Name the fastest land sprinter cat.', 'Cheetah'],
    ['Fast Fact', 'First to buzz: How many cents make one quarter?', 'Twenty-five'],
    ['Fast Fact', 'First to buzz: What tree produces acorns?', 'Oak'],
    ['Fast Fact', 'First to buzz: Which metal attracts iron clips?', 'Magnet'],
    ['Fast Fact', 'First to buzz: What frozen treat sits on a wooden stick?', 'Popsicle'],
    ['Fast Fact', 'First to buzz: Name the opposite of ancient.', 'Modern'],
    ['Fast Fact', 'First to buzz: How many days are in a leap year?', '366'],
    ['Fast Fact', 'First to buzz: Which cloud type brings thunderstorms?', 'Cumulonimbus'],
    ['Fast Fact', 'First to buzz: What tool shows north using Earth magnetism?', 'Compass'],
  ];
  for (const [c, q, a] of lightning) add(2, c, q, a);

  // Round 3: family_consensus_survey (15 prompts)
  const survey = [
    ['Home', 'Name a favorite Saturday morning breakfast.', 'Pancakes / Eggs / Oatmeal / Waffles'],
    ['Outdoors', 'Name something families pack for a picnic.', 'Blanket / Sandwiches / Fruit / Water'],
    ['Games', 'Name a classic living-room rainy-day activity.', 'Board games / Puzzles / Reading / Drawing'],
    ['Seasons', 'Name a sound you hear in summer.', 'Crickets / Birds / Waves / Thunder'],
    ['Pets', 'Name a popular household companion animal.', 'Dog / Cat / Goldfish / Hamster'],
    ['Travel', 'Name something you never forget on a road trip.', 'Snacks / Map / Jacket / Music'],
    ['School', 'Name a supply kept inside a backpack.', 'Pencil / Notebook / Eraser / Ruler'],
    ['Fruit', 'Name a red fruit found at the market.', 'Apple / Strawberry / Cherry / Watermelon'],
    ['Music', 'Name an instrument kids often learn first.', 'Piano / Recorder / Guitar / Drums'],
    ['Park', 'Name something kids climb or ride at a playground.', 'Swings / Slide / Monkey bars / Seesaw'],
    ['Sky', 'Name something you can spot in the night sky.', 'Moon / Stars / Planets / Shooting star'],
    ['Kitchen', 'Name a smell that makes a kitchen feel cozy.', 'Baking bread / Cinnamon / Soup / Cookies'],
    ['Art', 'Name something used to paint a picture.', 'Brush / Watercolor / Paper / Palette'],
    ['Ocean', 'Name a creature living in a tide pool.', 'Crab / Starfish / Snail / Anemone'],
    ['Winter', 'Name something you wear on a snowy walk.', 'Coat / Mittens / Scarf / Boots'],
  ];
  for (const [c, q, a] of survey) add(3, c, q, a);

  // Round 4: price_estimate_slider (15 prompts)
  const prices = [
    ['Gear', 'Estimate: Wooden chess & checkers set ($)', '28', 28],
    ['Gear', 'Estimate: Beginner acoustic ukulele ($)', '45', 45],
    ['Gear', 'Estimate: Backyard bird feeder with seed mix ($)', '24', 24],
    ['Kitchen', 'Estimate: Cast-iron skillet pan ($)', '36', 36],
    ['Kitchen', 'Estimate: Stainless electric kettle ($)', '42', 42],
    ['Outdoors', 'Estimate: Insulated family picnic basket ($)', '54', 54],
    ['Outdoors', 'Estimate: Kids stargazing binoculars ($)', '38', 38],
    ['Science', 'Estimate: Tabletop brass globe ($)', '49', 49],
    ['Science', 'Estimate: Pocket brass prism & lens kit ($)', '31', 31],
    ['Art', 'Estimate: 36-pan watercolor paint box ($)', '22', 22],
    ['Art', 'Estimate: Tabletop wooden easel ($)', '34', 34],
    ['Music', 'Estimate: Hand-tuned wooden xylophone ($)', '58', 58],
    ['Home', 'Estimate: Cozy woven throw blanket ($)', '44', 44],
    ['Sports', 'Estimate: Nylon backyard badminton set ($)', '39', 39],
    ['Garden', 'Estimate: Heirloom herb windowsill planter ($)', '27', 27],
  ];
  for (const [c, q, a, val] of prices) add(4, c, q, '$' + a, { v: val });

  // Round 5: charade_sketch_clue (15 prompts)
  const sketch = [
    ['Act/Draw', 'Sketch or act without words: Penguin sliding on ice', 'Penguin'],
    ['Act/Draw', 'Sketch or act without words: Astronaut floating in orbit', 'Astronaut'],
    ['Act/Draw', 'Sketch or act without words: Chef flipping a pancake', 'Chef'],
    ['Act/Draw', 'Sketch or act without words: Sailing ship in a breeze', 'Sailboat'],
    ['Act/Draw', 'Sketch or act without words: Violinist playing a solo', 'Violinist'],
    ['Act/Draw', 'Sketch or act without words: Squirrel burying an acorn', 'Squirrel'],
    ['Act/Draw', 'Sketch or act without words: Lighthouse beam spinning', 'Lighthouse'],
    ['Act/Draw', 'Sketch or act without words: Hot air balloon rising', 'Hot Air Balloon'],
    ['Act/Draw', 'Sketch or act without words: Kangaroo hopping across a meadow', 'Kangaroo'],
    ['Act/Draw', 'Sketch or act without words: Gardener watering sunflowers', 'Gardener'],
    ['Act/Draw', 'Sketch or act without words: Butterfly emerging from chrysalis', 'Butterfly'],
    ['Act/Draw', 'Sketch or act without words: Train chugging over a mountain bridge', 'Train'],
    ['Act/Draw', 'Sketch or act without words: Octopus juggling seashells', 'Octopus'],
    ['Act/Draw', 'Sketch or act without words: Baker frosting a birthday cake', 'Baker'],
    ['Act/Draw', 'Sketch or act without words: Campfire crackling under stars', 'Campfire'],
  ];
  for (const [c, q, a] of sketch) add(5, c, q, a);

  // Round 6: grand_finale_wager (15 prompts)
  const finale = [
    ['Finale', 'Final Wager: Which scientist formulated the three laws of motion?', 'Isaac Newton'],
    ['Finale', 'Final Wager: What is the chemical symbol for table salt?', 'NaCl'],
    ['Finale', 'Final Wager: Which mountain range separates Europe and Asia?', 'Ural Mountains'],
    ['Finale', 'Final Wager: How many degrees are inside every flat triangle?', '180 degrees'],
    ['Finale', 'Final Wager: Which composer wrote the Moonlight Sonata?', 'Ludwig van Beethoven'],
    ['Finale', 'Final Wager: What layer of Earth sits between crust and core?', 'Mantle'],
    ['Finale', 'Final Wager: Which Greek island city inspired the ancient Olympics?', 'Olympia'],
    ['Finale', 'Final Wager: What is the largest moon orbiting Saturn?', 'Titan'],
    ['Finale', 'Final Wager: Which process turns water vapor back into liquid droplets?', 'Condensation'],
    ['Finale', 'Final Wager: Name the pigment that gives plant leaves their green color.', 'Chlorophyll'],
    ['Finale', 'Final Wager: What prime number comes right after nineteen?', 'Twenty-three'],
    ['Finale', 'Final Wager: Which ocean current warms western Europe?', 'Gulf Stream'],
    ['Finale', 'Final Wager: What ancient library stood in Egypt beside the Mediterranean?', 'Alexandria'],
    ['Finale', 'Final Wager: How many bones are in an adult human skeleton?', '206'],
    ['Finale', 'Final Wager: Which astronomer discovered Jupiter four largest moons?', 'Galileo Galilei'],
  ];
  for (const [c, q, a] of finale) add(6, c, q, a);

  return Object.freeze(prompts);
}

export const WISHSHOW_120_PROMPTS = buildWishShow120Prompts();

function compileFlagship02WishShowHtml() {
  const initialRoomHash = encodeLoroRoomBuzzerHash({
    roomId: 0x57534831,
    roundIndex: 0,
    lamportClock: 1,
    buzzerMask: 0,
    winnerSeat: 255,
    scores: [100, 100, 100, 100],
    wager: 50,
  });

  const payload = {
    rounds: [
      { idx: 0, slug: WISHSHOW_ROUND_FORMATS[0], name: '1. Trivia Grid' },
      { idx: 1, slug: WISHSHOW_ROUND_FORMATS[1], name: '2. 24-Peg Prize Wheel' },
      { idx: 2, slug: WISHSHOW_ROUND_FORMATS[2], name: '3. Lightning Buzzer' },
      { idx: 3, slug: WISHSHOW_ROUND_FORMATS[3], name: '4. Family Survey' },
      { idx: 4, slug: WISHSHOW_ROUND_FORMATS[4], name: '5. Price Slider' },
      { idx: 5, slug: WISHSHOW_ROUND_FORMATS[5], name: '6. Sketch Clue' },
      { idx: 6, slug: WISHSHOW_ROUND_FORMATS[6], name: '7. Grand Finale Wager' },
    ],
    prompts: WISHSHOW_120_PROMPTS,
    initialHash: initialRoomHash,
    maxHashBytes: MAX_LORO_ROOM_HASH_BYTES,
  };

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>WishShow Party 120 Edition — 7-Round 3D TV Game Show</title>
<style>
:root{--accent:#fbbf24;}
${SHARED_BASE_CSS}
.show-grid{display:grid;grid-template-columns:1.5fr 1fr;gap:12px;}
@media(max-width:960px){.show-grid{grid-template-columns:1fr;}}
.seat-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;}
.seat{background:#152243;border:2px solid var(--border);border-radius:10px;padding:8px;text-align:center;}
.seat.buzzed{border-color:#fbbf24;background:#3a2f14;}
.prompt-box{background:#0b1328;border:1px solid var(--border);border-radius:12px;padding:12px;min-height:110px;}
</style>
</head>
<body>
<div class="topbar" data-hud="true">
  <div class="brand">
    <a href="index.html" style="color:var(--accent);text-decoration:none">&larr; Gallery</a>
    <span>WishShow Party 120 Edition</span>
    <span class="pill" id="promptCounter">120 PROMPTS · 7 ROUNDS</span>
  </div>
  <div class="row">
    <span class="pill mono" id="roomHashBadge">${initialRoomHash}</span>
    <span class="pill">0-SERVER CRDT</span>
  </div>
</div>

<div class="wrap">
  <div class="row" id="roundTabs"></div>

  <div class="show-grid">
    <div class="card">
      <canvas id="stageCanvas" width="760" height="400"></canvas>
      <div class="row" style="margin-top:10px;justify-content:space-between;">
        <div class="row">
          <button id="btnSpin" class="primary">Spin 24-Peg Wheel / Next Prompt</button>
          <button id="btnReveal">Reveal Answer</button>
          <button id="btnAward">+100 Award Winner</button>
        </div>
        <div class="row">
          <button id="btnClearSketch" style="display:none;">Clear Sketch</button>
          <span class="muted mono" id="wheelVal">Wheel: $250</span>
        </div>
      </div>
      <div class="seat-grid" id="seatGrid" style="margin-top:10px;"></div>
    </div>

    <div class="card" style="display:flex;flex-direction:column;gap:10px;">
      <div class="row" style="justify-content:space-between;">
        <strong id="roundTitle">1. Trivia Grid</strong>
        <span class="pill mono" id="promptMeta">Prompt #1 / 120</span>
      </div>
      <div class="prompt-box">
        <div class="muted" id="promptCat">Category</div>
        <div id="promptQ" style="font-size:19px;font-weight:700;margin-top:6px;"></div>
        <div id="promptA" style="margin-top:10px;color:var(--good);font-weight:700;display:none;"></div>
      </div>

      <div id="sliderBox" style="display:none;">
        <div class="row" style="justify-content:space-between;">
          <span id="sliderLabel">Estimate / Wager:</span>
          <strong class="mono" id="sliderVal">$50</strong>
        </div>
        <input id="valSlider" type="range" min="10" max="200" value="50" style="width:100%">
      </div>

      <div class="card" style="background:#0d152a;padding:10px;">
        <div class="row" style="justify-content:space-between;align-items:flex-start;">
          <div>
            <strong style="font-size:13px;">Phone Buzzer #room= QR Join</strong>
            <div class="muted" style="font-size:12px;">Loro binary+CRC8 CRDT (&lt;= 61 B)</div>
            <div class="mono" id="hashStats" style="font-size:11px;margin-top:4px;color:var(--accent);"></div>
            <button id="btnSimJoin" style="margin-top:6px;font-size:12px;">Simulate Phone Buzz Merge</button>
          </div>
          <canvas id="qrCanvas" width="96" height="96" style="width:96px;height:96px;flex:none;background:#fff;"></canvas>
        </div>
      </div>

      <div class="muted" style="font-size:12px;margin-top:auto;">
        Keys: 1-7 Round &middot; Space Spin/Next &middot; Q/W/E/R Seats 1-4 Buzz &middot; A/D Adjust Slider.
      </div>
    </div>
  </div>
</div>

<script>
const SHOW = ${safeInlineJson(payload)};
const WHEEL_SLOTS = [100,250,150,400,200,500,150,300,100,350,250,600,150,200,450,100,300,250,550,200,150,400,350,750];
const SEAT_NAMES = ['Seat 1 (Q)', 'Seat 2 (W)', 'Seat 3 (E)', 'Seat 4 (R)'];
const SEAT_COLORS = ['#38bdf8', '#f59e0b', '#34d399', '#f472b6'];

const state = {
  roomId: 0x57534831,
  roundIndex: 0,
  lamportClock: 1,
  buzzerMask: 0,
  winnerSeat: 255,
  scores: [100, 100, 100, 100],
  wager: 50,
  promptIdxByRound: [0,0,0,0,0,0,0],
  revealed: false,
  wheelAngle: 0,
  wheelVel: 0,
  lastPeg: -1,
  sketchStrokes: [],
  drawing: false
};

let audioCtx = null;
function ensureAudio() {
  if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
}
function playTone(freq, dur, type='triangle', vol=0.07) {
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  const o = audioCtx.createOscillator(), g = audioCtx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, now);
  g.gain.setValueAtTime(vol, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + dur);
  o.connect(g); g.connect(audioCtx.destination);
  o.start(now); o.stop(now + dur + 0.01);
}
function playHostStinger(kind) {
  ensureAudio();
  if (kind === 'buzz') { playTone(520, 0.12, 'sawtooth', 0.08); playTone(780, 0.16, 'triangle', 0.07); }
  else if (kind === 'win') { [523,659,784,1046].forEach((f,i)=>setTimeout(()=>playTone(f,0.14,'triangle',0.07), i*65)); }
  else if (kind === 'peg') { playTone(920, 0.025, 'square', 0.035); }
  else { playTone(392, 0.09, 'triangle', 0.06); playTone(523, 0.12, 'triangle', 0.06); }
}

// Compact 22-byte binary + CRC8 Loro #room= encoder (matches factory codec)
function crc8(bytes, len) {
  let c = 0;
  for (let i = 0; i < len; i++) {
    c ^= bytes[i] & 255;
    for (let b = 0; b < 8; b++) c = (c & 128) ? (((c << 1) ^ 7) & 255) : ((c << 1) & 255);
  }
  return c & 255;
}
function encodeRoomHash() {
  const b = new Uint8Array(22);
  const dv = new DataView(b.buffer);
  dv.setUint32(0, state.roomId >>> 0, false);
  dv.setUint8(4, state.roundIndex & 7);
  dv.setUint32(5, state.lamportClock >>> 0, false);
  dv.setUint8(9, state.buzzerMask & 255);
  dv.setUint8(10, state.winnerSeat & 255);
  for (let i = 0; i < 4; i++) dv.setUint16(11 + i * 2, Math.max(0, Math.min(65535, state.scores[i])), false);
  dv.setUint16(19, Math.max(0, Math.min(65535, state.wager)), false);
  b[21] = crc8(b, 21);
  let bin = '';
  for (let i = 0; i < b.length; i++) bin += String.fromCharCode(b[i]);
  const b64 = btoa(bin).replace(/\\+/g,'-').replace(/\\//g,'_').replace(/=+$/,'');
  return '#room=' + b64;
}

function drawQrMatrix(hashStr) {
  const cv = document.getElementById('qrCanvas');
  const ctx = cv.getContext('2d');
  const N = 16, cell = cv.width / N;
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.fillStyle = '#090f1f';
  let h = 2166136261;
  for (let i = 0; i < hashStr.length; i++) h = Math.imul(h ^ hashStr.charCodeAt(i), 16777619);
  const finder = (ox, oy) => {
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      if (x===0||y===0||x===3||y===3||(x>=1&&x<=2&&y>=1&&y<=2)) ctx.fillRect((ox+x)*cell, (oy+y)*cell, cell, cell);
    }
  };
  finder(1,1); finder(11,1); finder(1,11);
  for (let y = 1; y < N - 1; y++) {
    for (let x = 1; x < N - 1; x++) {
      if ((x < 5 && y < 5) || (x > 10 && y < 5) || (x < 5 && y > 10)) continue;
      h = Math.imul(h ^ (x * 31 + y * 17), 16777619);
      if ((h >>> 24) & 1) ctx.fillRect(x * cell, y * cell, cell, cell);
    }
  }
}

function getRoundPrompts(r) {
  return SHOW.prompts.filter((p) => p.r === r);
}
function getCurrentPrompt() {
  const list = getRoundPrompts(state.roundIndex);
  const idx = state.promptIdxByRound[state.roundIndex] % list.length;
  return list[idx];
}

function syncRoomAndUI() {
  const hash = encodeRoomHash();
  try { history.replaceState(null, '', hash); } catch {}
  document.getElementById('roomHashBadge').textContent = hash;
  document.getElementById('hashStats').textContent = hash.length + ' B <= ' + SHOW.maxHashBytes + ' B · clock=' + state.lamportClock;
  drawQrMatrix(hash);

  const rInfo = SHOW.rounds[state.roundIndex];
  const p = getCurrentPrompt();
  document.getElementById('roundTitle').textContent = rInfo.name;
  document.getElementById('promptMeta').textContent = 'Prompt #' + p.id + ' / ' + SHOW.prompts.length;
  document.getElementById('promptCat').textContent = p.c + ' · ' + rInfo.slug;
  document.getElementById('promptQ').textContent = p.q;
  const ansEl = document.getElementById('promptA');
  ansEl.textContent = 'Answer: ' + p.a;
  ansEl.style.display = state.revealed ? 'block' : 'none';

  const showSlider = state.roundIndex === 4 || state.roundIndex === 6;
  document.getElementById('sliderBox').style.display = showSlider ? 'block' : 'none';
  document.getElementById('sliderLabel').textContent = state.roundIndex === 4 ? 'Price Estimate ($):' : 'Finale Wager ($):';
  document.getElementById('sliderVal').textContent = '$' + state.wager;
  document.getElementById('valSlider').value = state.wager;
  document.getElementById('btnClearSketch').style.display = state.roundIndex === 5 ? 'inline-block' : 'none';

  const tabs = document.getElementById('roundTabs');
  tabs.innerHTML = '';
  SHOW.rounds.forEach((rd) => {
    const b = document.createElement('button');
    b.textContent = rd.name;
    if (rd.idx === state.roundIndex) b.className = 'active';
    b.onclick = () => { state.roundIndex = rd.idx; state.revealed = false; state.winnerSeat = 255; state.buzzerMask = 0; state.lamportClock++; playHostStinger('next'); syncRoomAndUI(); };
    tabs.appendChild(b);
  });

  const sg = document.getElementById('seatGrid');
  sg.innerHTML = '';
  SEAT_NAMES.forEach((name, idx) => {
    const div = document.createElement('div');
    div.className = 'seat' + (state.winnerSeat === idx ? ' buzzed' : '');
    div.innerHTML = '<div style="font-size:12px;color:' + SEAT_COLORS[idx] + ';font-weight:800;">' + name + '</div>' +
      '<div class="mono" style="font-size:20px;font-weight:800;margin:4px 0;">$' + state.scores[idx] + '</div>' +
      '<button data-seat="' + idx + '" style="font-size:11px;padding:4px 8px;">Buzz</button>';
    div.querySelector('button').onclick = () => buzzSeat(idx);
    sg.appendChild(div);
  });
}

function buzzSeat(seatIdx) {
  state.buzzerMask |= (1 << seatIdx);
  if (state.winnerSeat === 255) state.winnerSeat = seatIdx;
  state.lamportClock++;
  playHostStinger('buzz');
  syncRoomAndUI();
}

document.getElementById('btnSpin').onclick = () => {
  ensureAudio();
  if (state.roundIndex === 1) {
    state.wheelVel = 0.28 + Math.random() * 0.16;
  }
  state.promptIdxByRound[state.roundIndex]++;
  state.revealed = false;
  state.winnerSeat = 255;
  state.buzzerMask = 0;
  state.sketchStrokes = [];
  state.lamportClock++;
  playHostStinger('next');
  syncRoomAndUI();
};
document.getElementById('btnReveal').onclick = () => {
  state.revealed = !state.revealed;
  playHostStinger('win');
  syncRoomAndUI();
};
document.getElementById('btnAward').onclick = () => {
  const s = state.winnerSeat < 4 ? state.winnerSeat : 0;
  const delta = state.roundIndex === 6 ? state.wager : (state.roundIndex === 1 ? WHEEL_SLOTS[Math.floor(((state.wheelAngle % (Math.PI*2)) + Math.PI*2) % (Math.PI*2) / (Math.PI*2) * 24) % 24] : 100);
  state.scores[s] += delta;
  state.lamportClock++;
  playHostStinger('win');
  syncRoomAndUI();
};
document.getElementById('valSlider').oninput = (e) => {
  state.wager = Number(e.target.value);
  state.lamportClock++;
  syncRoomAndUI();
};
document.getElementById('btnSimJoin').onclick = () => {
  const seat = (state.lamportClock) % 4;
  buzzSeat(seat);
};
document.getElementById('btnClearSketch').onclick = () => { state.sketchStrokes = []; };

// Sketch clue drawing directly on stage canvas in Round 5
const stageCv = document.getElementById('stageCanvas');
const sctx = stageCv.getContext('2d');
stageCv.addEventListener('pointerdown', (e) => {
  if (state.roundIndex !== 5) return;
  state.drawing = true;
  const r = stageCv.getBoundingClientRect();
  state.sketchStrokes.push([[(e.clientX - r.left) * stageCv.width / r.width, (e.clientY - r.top) * stageCv.height / r.height]]);
});
stageCv.addEventListener('pointermove', (e) => {
  if (!state.drawing || state.roundIndex !== 5) return;
  const r = stageCv.getBoundingClientRect();
  state.sketchStrokes[state.sketchStrokes.length - 1].push([(e.clientX - r.left) * stageCv.width / r.width, (e.clientY - r.top) * stageCv.height / r.height]);
});
window.addEventListener('pointerup', () => { state.drawing = false; });

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k >= '1' && k <= '7') { state.roundIndex = Number(k) - 1; state.revealed = false; state.winnerSeat = 255; state.lamportClock++; syncRoomAndUI(); }
  else if (k === ' ') { e.preventDefault(); document.getElementById('btnSpin').click(); }
  else if (k === 'q') buzzSeat(0);
  else if (k === 'w') buzzSeat(1);
  else if (k === 'e') buzzSeat(2);
  else if (k === 'r') buzzSeat(3);
  else if (k === 'a') { state.wager = Math.max(10, state.wager - 10); syncRoomAndUI(); }
  else if (k === 'd') { state.wager = Math.min(200, state.wager + 10); syncRoomAndUI(); }
});

function drawStage(t) {
  const W = stageCv.width, H = stageCv.height;
  // 3D studio backdrop + volumetric spotlights
  const g = sctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0a1026'); g.addColorStop(0.65, '#192652'); g.addColorStop(1, '#090e1d');
  sctx.fillStyle = g; sctx.fillRect(0, 0, W, H);

  for (let i = 0; i < 4; i++) {
    const sx = 110 + i * 180;
    const sweep = Math.sin(t * 1.4 + i * 1.3) * 90;
    const cone = sctx.createLinearGradient(sx, 0, sx + sweep, H * 0.85);
    cone.addColorStop(0, 'rgba(251,191,36,0.22)');
    cone.addColorStop(1, 'rgba(251,191,36,0)');
    sctx.fillStyle = cone;
    sctx.beginPath(); sctx.moveTo(sx, 0); sctx.lineTo(sx + sweep - 55, H); sctx.lineTo(sx + sweep + 55, H); sctx.closePath(); sctx.fill();
  }

  // Perspective floor grid
  sctx.strokeStyle = 'rgba(100,150,255,0.22)'; sctx.lineWidth = 1;
  for (let y = 260; y <= H; y += 22) { sctx.beginPath(); sctx.moveTo(0, y); sctx.lineTo(W, y); sctx.stroke(); }
  for (let x = -4; x <= 4; x++) { sctx.beginPath(); sctx.moveTo(W/2 + x * 45, 260); sctx.lineTo(W/2 + x * 165, H); sctx.stroke(); }

  if (state.roundIndex === 5) {
    // Sketch Clue easel board
    sctx.fillStyle = '#fdfcf6';
    sctx.fillRect(140, 28, 480, 235);
    sctx.strokeStyle = '#fbbf24'; sctx.lineWidth = 4;
    sctx.strokeRect(140, 28, 480, 235);
    sctx.strokeStyle = '#1e293b'; sctx.lineWidth = 4; sctx.lineCap = 'round';
    for (const stroke of state.sketchStrokes) {
      sctx.beginPath();
      stroke.forEach((pt, idx) => idx === 0 ? sctx.moveTo(pt[0], pt[1]) : sctx.lineTo(pt[0], pt[1]));
      sctx.stroke();
    }
    sctx.fillStyle = '#64748b'; sctx.font = 'bold 13px sans-serif';
    sctx.fillText('Draw your clue here with mouse or touch!', 250, 50);
  } else {
    // 24-Peg Ratcheting Prize Wheel
    if (state.wheelVel > 0.0005) {
      state.wheelAngle += state.wheelVel;
      state.wheelVel *= 0.985;
      const peg = Math.floor(((state.wheelAngle % (Math.PI * 2)) + Math.PI * 2) / (Math.PI * 2) * 24) % 24;
      if (peg !== state.lastPeg) {
        state.lastPeg = peg;
        playHostStinger('peg');
        document.getElementById('wheelVal').textContent = 'Wheel: $' + WHEEL_SLOTS[peg];
      }
    }
    const cx = W * 0.5, cy = 152, rad = 118;
    const step = (Math.PI * 2) / 24;
    for (let i = 0; i < 24; i++) {
      const a0 = state.wheelAngle + i * step;
      const a1 = a0 + step;
      sctx.fillStyle = ['#1d4ed8','#d97706','#059669','#db2777','#7c3aed','#0284c7'][i % 6];
      sctx.beginPath(); sctx.moveTo(cx, cy); sctx.arc(cx, cy, rad, a0, a1); sctx.closePath(); sctx.fill();
      // Outer ratchet peg
      const px = cx + Math.cos(a0) * (rad - 6), py = cy + Math.sin(a0) * (rad - 6);
      sctx.fillStyle = '#fef3c7';
      sctx.beginPath(); sctx.arc(px, py, 3, 0, Math.PI * 2); sctx.fill();
    }
    sctx.fillStyle = '#0f172a'; sctx.beginPath(); sctx.arc(cx, cy, 26, 0, Math.PI * 2); sctx.fill();
    sctx.fillStyle = '#fbbf24'; sctx.font = 'bold 12px monospace'; sctx.textAlign = 'center';
    sctx.fillText('24-PEG', cx, cy + 4); sctx.textAlign = 'left';
    // Top clapper pointer
    sctx.fillStyle = '#fbbf24';
    sctx.beginPath(); sctx.moveTo(cx, cy - rad - 12); sctx.lineTo(cx - 10, cy - rad - 28); sctx.lineTo(cx + 10, cy - rad - 28); sctx.closePath(); sctx.fill();
  }

  // 4 3D Contestant Podiums
  for (let i = 0; i < 4; i++) {
    const px = 110 + i * 155, py = 296;
    const lit = state.winnerSeat === i;
    sctx.fillStyle = lit ? '#fbbf24' : '#1e2c52';
    sctx.fillRect(px, py, 94, 78);
    sctx.strokeStyle = SEAT_COLORS[i]; sctx.lineWidth = lit ? 4 : 2;
    sctx.strokeRect(px, py, 94, 78);
    sctx.fillStyle = lit ? '#0a0f1d' : '#f8fafc';
    sctx.font = 'bold 14px monospace';
    sctx.fillText('P' + (i + 1) + ' $' + state.scores[i], px + 10, py + 44);
  }
}

syncRoomAndUI();
function loop(now) { drawStage(now * 0.001); requestAnimationFrame(loop); }
requestAnimationFrame(loop);
</script>
</body>
</html>`;
}

// ============================================================================
// 3. Flagship 03: 3-Episode Voiced 3D Cartoon Mini-Series + Metastream + VTT
// ============================================================================

function compileEpisodeMetastream(epSpec) {
  let cursorMs = 0;
  const beats = epSpec.lines.map((line, idx) => {
    const enG2p = englishCleanroomG2p(line.en);
    const esG2p = spanishCleanroomG2p(line.es, { register: 'latam_tu', strict: true });
    let wCur = 40;
    const enWords = enG2p.tokens.map((t) => {
      const d = Math.max(130, 85 + t.ipa.length * 36);
      const o = { word: t.word, ipa: t.ipa, start_ms: wCur, end_ms: wCur + d };
      wCur += d + 35;
      return o;
    });
    const esWords = esG2p.tokens.map((t) => {
      const d = Math.max(130, 85 + t.ipa.length * 36);
      return { word: t.word, ipa: t.ipa, start_ms: 0, end_ms: d };
    });
    const visEn = alignPhonemesTo15Visemes(enWords).map((v) => [
      v.viseme,
      Math.round(v.start_ms),
      Math.round(v.end_ms),
    ]);
    const durMs = Math.max(2400, wCur + 320);
    const startMs = cursorMs;
    const endMs = cursorMs + durMs;
    cursorMs = endMs + 180;
    return {
      beat: idx + 1,
      start_ms: startMs,
      end_ms: endMs,
      speaker: line.sp,
      shot: line.shot,
      cam: line.cam,
      en: line.en,
      es: line.es,
      es_token_count: esWords.length,
      visemes: visEn,
    };
  });

  return {
    schema: 'wishsmith.metastream_episode/1',
    spdx_license: 'MIT OR Apache-2.0',
    id: epSpec.id,
    short_id: epSpec.shortId,
    title_en: epSpec.titleEn,
    title_es: epSpec.titleEs,
    setting: epSpec.setting,
    palette: epSpec.palette,
    duration_ms: cursorMs,
    oculus_15_visemes: OCULUS_15_VISEMES,
    cast: epSpec.cast,
    beats,
  };
}

function msToVttTime(ms) {
  const total = Math.max(0, Math.round(ms));
  const h = Math.floor(total / 3600000);
  const m = Math.floor((total % 3600000) / 60000);
  const s = Math.floor((total % 60000) / 1000);
  const rem = total % 1000;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(rem).padStart(3, '0')}`;
}

function buildEpisodeBilingualVtt(meta) {
  const lines = ['WEBVTT', `NOTE ${meta.title_en} / ${meta.title_es} (EN + LatAm ES tu)`, ''];
  for (const b of meta.beats) {
    lines.push(`${b.beat}`);
    lines.push(`${msToVttTime(b.start_ms)} --> ${msToVttTime(b.end_ms)}`);
    lines.push(`${b.speaker}: ${b.en}`);
    lines.push(`[ES] ${b.es}`);
    lines.push('');
  }
  return lines.join('\n');
}

const RAW_EPISODE_SPECS = Object.freeze([
  {
    id: 'ep01_clockwork_acorn',
    shortId: 'ep01',
    titleEn: 'Ep 1: The Clockwork Acorn',
    titleEs: 'Ep 1: La Bellota de Cuerda',
    setting: 'autumn_workshop',
    palette: ['#1a2540', '#f59e0b', '#34d399'],
    cast: [
      { name: 'Pip', role: 'Tinker Fox', color: '#ea580c', x: -1.4 },
      { name: 'Mina', role: 'Clockwork Owl', color: '#38bdf8', x: 1.4 },
    ],
    lines: [
      { sp: 'Pip', shot: 'wide_establishing', cam: [0, 2.2, 6.2], en: 'Mina, listen! This brass acorn ticks like a tiny sunrise clock.', es: '¡Mina, escucha! Esta bellota de latón suena como un reloj pequeño.' },
      { sp: 'Mina', shot: 'ots_right', cam: [1.8, 1.8, 4.1], en: 'Hold it steady, Pip. One loose gear can stall the whole oak chime.', es: 'Sostenla firme, Pip. Un engrane suelto detiene la campana del roble.' },
      { sp: 'Pip', shot: 'closeup_speaker', cam: [-1.1, 1.6, 3.0], en: 'I turned the copper key twice and golden sparks danced on the bench!', es: 'Giré la llave de cobre dos veces y saltaron chispas doradas en la mesa.' },
      { sp: 'Mina', shot: 'ots_left', cam: [-1.7, 1.8, 4.0], en: 'That means the woodland sundial is waking up right on schedule.', es: 'Eso significa que el reloj del bosque despierta justo a tiempo.' },
      { sp: 'Pip', shot: 'two_shot_react', cam: [0, 1.7, 4.4], en: 'Let us place the clockwork acorn inside the oak lantern dome.', es: 'Coloquemos la bellota de cuerda dentro de la cúpula del roble.' },
      { sp: 'Mina', shot: 'hero_dolly', cam: [0, 2.4, 5.4], en: 'Hear that melody? Every lantern across the valley glows warm tonight!', es: '¿Escuchas esa melodía? Cada linterna del valle brilla tibia esta noche.' },
    ],
  },
  {
    id: 'ep02_coral_reef_mystery',
    shortId: 'ep02',
    titleEn: 'Ep 2: Mystery at Coral Reef',
    titleEs: 'Ep 2: Misterio en el Arrecife de Coral',
    setting: 'coral_lagoon',
    palette: ['#0a2540', '#22d3ee', '#fb7185'],
    cast: [
      { name: 'Coral', role: 'Reef Otter', color: '#fb923c', x: -1.35 },
      { name: 'Tide', role: 'Sea Turtle', color: '#2dd4bf', x: 1.35 },
    ],
    lines: [
      { sp: 'Coral', shot: 'wide_establishing', cam: [0, 2.0, 6.4], en: 'The silver pearl lanterns went dim along the northern coral arch!', es: 'Las linternas de perla se apagaron junto al arco norte del coral.' },
      { sp: 'Tide', shot: 'ots_right', cam: [1.7, 1.7, 4.2], en: 'Look at these bubble trails, Coral. Someone borrowed the glowing shells.', es: 'Mira estas burbujas, Coral. Alguien tomó prestadas las conchas brillantes.' },
      { sp: 'Coral', shot: 'closeup_speaker', cam: [-1.1, 1.6, 3.1], en: 'Follow the gentle current past the kelp meadow. Stay close to me!', es: 'Sigue la corriente suave junto al bosque de algas. Quédate cerca de mí.' },
      { sp: 'Tide', shot: 'ots_left', cam: [-1.6, 1.7, 4.0], en: 'Aha! Baby seahorses lined the shells around their cozy sand cradle.', es: '¡Ajá! Los caballitos de mar pusieron las conchas alrededor de su cuna.' },
      { sp: 'Coral', shot: 'two_shot_react', cam: [0, 1.6, 4.3], en: 'They only wanted a nightlight! We can share two shells with them.', es: 'Solo querían una luz nocturna. Tú y yo podemos compartir dos conchas.' },
      { sp: 'Tide', shot: 'hero_dolly', cam: [0, 2.2, 5.5], en: 'Now the whole coral reef sparkles and every little swimmer sleeps safe.', es: 'Ahora todo el arrecife brilla y cada pececito duerme seguro.' },
    ],
  },
  {
    id: 'ep03_starlight_talent_show',
    shortId: 'ep03',
    titleEn: 'Ep 3: The Starlight Talent Show',
    titleEs: 'Ep 3: El Concurso de Luz Estelar',
    setting: 'starlight_amphitheater',
    palette: ['#181336', '#c084fc', '#fde047'],
    cast: [
      { name: 'Luma', role: 'Violin Fox', color: '#f472b6', x: -1.4 },
      { name: 'Bram', role: 'Drum Bear', color: '#a78bfa', x: 1.4 },
    ],
    lines: [
      { sp: 'Luma', shot: 'wide_establishing', cam: [0, 2.3, 6.5], en: 'Welcome to the Starlight Stage! My paws feel a tiny bit nervous.', es: '¡Bienvenidos al Escenario Estelar! Mis patitas sienten un poco de nervios.' },
      { sp: 'Bram', shot: 'ots_right', cam: [1.8, 1.8, 4.1], en: 'Take one calm breath, Luma. You practiced that violin song all week.', es: 'Respira con calma, Luma. Tú practicaste esa canción de violín toda la semana.' },
      { sp: 'Luma', shot: 'closeup_speaker', cam: [-1.1, 1.6, 3.0], en: 'What if we play together? Your warm drum beat keeps my notes steady.', es: '¿Y si tocamos juntos? Tu tambor tibio mantiene firmes mis notas.' },
      { sp: 'Bram', shot: 'ots_left', cam: [-1.7, 1.8, 4.0], en: 'Count to four and lift your bow. Let the starlight carry our duet!', es: 'Cuenta hasta cuatro y alza tu arco. Deja que las estrellas guíen el dúo.' },
      { sp: 'Luma', shot: 'two_shot_react', cam: [0, 1.7, 4.4], en: 'Look! Fireflies are dancing in rhythm right above the wooden bleachers!', es: '¡Mira! Las luciérnagas bailan al ritmo sobre las gradas de madera.' },
      { sp: 'Bram', shot: 'hero_dolly', cam: [0, 2.4, 5.6], en: 'Take a bow, friend! Sharing the stage made the brightest encore ever.', es: 'Saluda al público, amiga. Compartir el escenario creó el mejor final.' },
    ],
  },
]);

export const MINISERIES_3_EPISODES = Object.freeze(
  RAW_EPISODE_SPECS.map((spec) => {
    const metastream = compileEpisodeMetastream(spec);
    const vtt = buildEpisodeBilingualVtt(metastream);
    return Object.freeze({
      id: spec.id,
      shortId: spec.shortId,
      metastreamFile: `${spec.id}.metastream.json`,
      vttFile: `${spec.shortId}_en_es.vtt`,
      metastream,
      vtt,
    });
  })
);

function compileFlagship03CartoonPlayerHtml() {
  const payload = {
    episodes: MINISERIES_3_EPISODES.map((ep) => ep.metastream),
  };

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Wishsmith 3-Episode Voiced 3D Cartoon Mini-Series</title>
<style>
:root{--accent:#f472b6;}
${SHARED_BASE_CSS}
.ep-grid{display:grid;grid-template-columns:1.6fr 1fr;gap:12px;}
@media(max-width:940px){.ep-grid{grid-template-columns:1fr;}}
.caption-bar{background:rgba(7,11,24,0.92);border:1px solid var(--border);border-radius:10px;padding:10px 14px;min-height:68px;}
</style>
</head>
<body>
<div class="topbar" data-hud="true">
  <div class="brand">
    <a href="index.html" style="color:var(--accent);text-decoration:none">&larr; Gallery</a>
    <span>3-Episode 3D Cartoon Mini-Series</span>
    <span class="pill" id="shotPill">METASTREAM: wide_establishing</span>
  </div>
  <div class="row">
    <button id="btnPlay" class="primary">&#9654; Play Episode</button>
    <button id="btnLang">Subtitles: EN + ES (tú)</button>
    <button id="btnDlVtt">Download .vtt</button>
    <button id="btnDlMeta">Export .metastream.json</button>
  </div>
</div>

<div class="wrap">
  <div class="row" id="epTabs"></div>
  <div class="ep-grid">
    <div class="card">
      <canvas id="stage3d" width="780" height="420"></canvas>
      <div class="row" style="margin-top:8px;justify-content:space-between;">
        <input id="scrub" type="range" min="0" max="1000" value="0" style="flex:1;">
        <span class="mono" id="timeLbl">00:00 / 00:18</span>
      </div>
      <div class="caption-bar" style="margin-top:8px;">
        <div id="capSpeaker" style="font-weight:800;color:var(--accent);font-size:13px;"></div>
        <div id="capEn" style="font-size:17px;font-weight:600;margin-top:2px;"></div>
        <div id="capEs" class="muted" style="font-size:14px;margin-top:2px;"></div>
      </div>
    </div>

    <div class="card" style="display:flex;flex-direction:column;gap:10px;">
      <strong id="epTitle">Ep 1: The Clockwork Acorn</strong>
      <div class="row">
        <span class="pill mono" id="visPill">viseme: sil</span>
        <span class="pill mono" id="metaSizePill">metastream: &lt;40 KB</span>
      </div>
      <div id="beatList" style="display:flex;flex-direction:column;gap:6px;max-height:360px;overflow:auto;"></div>
      <div class="muted" style="font-size:12px;margin-top:auto;">
        Keys: Space Play/Pause &middot; 1-3 Episode &middot; C Next Metastream Cut &middot; V Download .vtt &middot; E Export Replay.
      </div>
    </div>
  </div>
</div>

<script>
const SERIES = ${safeInlineJson(payload)};
const FORMANTS = {
  sil:[0,0], PP:[300,900], FF:[400,1500], TH:[420,1600], DD:[380,1750],
  kk:[350,1400], CH:[420,2100], SS:[460,2400], nn:[340,1450], RR:[480,1350],
  aa:[730,1150], E:[530,1850], I:[310,2250], O:[480,850], U:[330,760]
};

let epIdx = 0;
let playing = false;
let playTimeMs = 0;
let lastFrame = performance.now();
let subMode = 0; // 0=Both, 1=EN, 2=ES
let lastBeatSpoken = -1;
let lastVisKey = '';
let camCur = [0, 2.2, 6.2];
let audioCtx = null;

const cv = document.getElementById('stage3d');
const ctx = cv.getContext('2d');

function ensureAudio() {
  if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
}

function voicePulse(vis, speakerIdx) {
  if (!audioCtx || vis === 'sil') return;
  const f = FORMANTS[vis] || [520, 1450];
  const now = audioCtx.currentTime;
  const o = audioCtx.createOscillator(), fl = audioCtx.createBiquadFilter(), g = audioCtx.createGain();
  o.type = 'sawtooth';
  const base = speakerIdx === 0 ? 250 : 195;
  o.frequency.setValueAtTime(base + (f[0] % 45), now);
  fl.type = 'bandpass'; fl.frequency.setValueAtTime(f[0] + 280, now); fl.Q.value = 3.0;
  g.gain.setValueAtTime(0.001, now);
  g.gain.linearRampToValueAtTime(0.045, now + 0.015);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
  o.connect(fl); fl.connect(g); g.connect(audioCtx.destination);
  o.start(now); o.stop(now + 0.095);
}

function curEp() { return SERIES.episodes[epIdx]; }

function msToClock(ms) {
  const s = Math.floor(ms / 1000);
  return String(Math.floor(s / 60)).padStart(2,'0') + ':' + String(s % 60).padStart(2,'0');
}
function msToVtt(ms) {
  const t = Math.max(0, Math.round(ms));
  const h = Math.floor(t/3600000), m = Math.floor((t%3600000)/60000), s = Math.floor((t%60000)/1000), r = t%1000;
  return String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')+':'+String(s).padStart(2,'0')+'.'+String(r).padStart(3,'0');
}

function downloadBlob(filename, text, mime) {
  const blob = new Blob([text], { type: mime });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 500);
}

function getActiveBeat(ep, ms) {
  for (let i = 0; i < ep.beats.length; i++) {
    if (ms >= ep.beats[i].start_ms && ms <= ep.beats[i].end_ms + 180) return ep.beats[i];
  }
  return ep.beats[ep.beats.length - 1];
}

function project3D(x, y, z, cam) {
  const dx = x - cam[0], dy = y - cam[1], dz = z - cam[2];
  const depth = Math.max(0.6, -dz);
  const f = 430 / depth;
  return [cv.width * 0.5 + dx * f, cv.height * 0.58 - dy * f, f];
}

function drawCharacter3D(ch, isTalking, viseme, t, cam) {
  const bob = Math.sin(t * 3 + ch.x) * 0.06 + (isTalking ? Math.abs(Math.sin(t * 9)) * 0.05 : 0);
  const [bx, by, sc] = project3D(ch.x, 0.7 + bob, 0, cam);
  const [hx, hy, hsc] = project3D(ch.x, 1.55 + bob, 0, cam);

  // Shadow on floor
  const [sx, sy] = project3D(ch.x, 0, 0, cam);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(sx, sy, sc * 0.42, sc * 0.14, 0, 0, Math.PI * 2); ctx.fill();

  // Capsule torso
  ctx.fillStyle = ch.color;
  ctx.beginPath(); ctx.ellipse(bx, by, sc * 0.34, sc * 0.52, 0, 0, Math.PI * 2); ctx.fill();

  // Head
  ctx.fillStyle = ch.color;
  ctx.beginPath(); ctx.arc(hx, hy, hsc * 0.34, 0, Math.PI * 2); ctx.fill();
  // Ears / crest
  ctx.beginPath(); ctx.arc(hx - hsc * 0.22, hy - hsc * 0.28, hsc * 0.13, 0, Math.PI * 2);
  ctx.arc(hx + hsc * 0.22, hy - hsc * 0.28, hsc * 0.13, 0, Math.PI * 2); ctx.fill();

  // Eyes
  ctx.fillStyle = '#0f172a';
  ctx.beginPath(); ctx.arc(hx - hsc * 0.11, hy - hsc * 0.04, Math.max(2, hsc * 0.05), 0, Math.PI * 2);
  ctx.arc(hx + hsc * 0.11, hy - hsc * 0.04, Math.max(2, hsc * 0.05), 0, Math.PI * 2); ctx.fill();

  // 15-viseme mouth
  const jaw = {sil:0.03,PP:0.03,FF:0.06,TH:0.09,DD:0.11,kk:0.12,CH:0.10,SS:0.07,nn:0.09,RR:0.10,aa:0.20,E:0.14,I:0.11,O:0.16,U:0.13}[viseme] || 0.04;
  ctx.fillStyle = '#3b0c1b';
  ctx.beginPath();
  ctx.ellipse(hx, hy + hsc * 0.13, hsc * 0.12, Math.max(2, hsc * (isTalking ? jaw : 0.03)), 0, 0, Math.PI * 2);
  ctx.fill();

  // Nameplate
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(ch.name + (isTalking ? ' *' : ''), hx, hy - hsc * 0.45);
  ctx.textAlign = 'left';
}

function drawScene(t, ep, beat, vis) {
  const W = cv.width, H = cv.height;
  // Interpolate Metastream camera cut
  for (let i = 0; i < 3; i++) camCur[i] += (beat.cam[i] - camCur[i]) * 0.12;

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, ep.palette[0]);
  bg.addColorStop(1, '#070b18');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

  // Perspective stage floor
  const [flL, flY] = project3D(-6, 0, -2, camCur);
  const [flR] = project3D(6, 0, -2, camCur);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fillRect(0, flY, W, H - flY);
  ctx.strokeStyle = ep.palette[1]; ctx.globalAlpha = 0.25;
  for (let gx = -5; gx <= 5; gx++) {
    const p0 = project3D(gx, 0, -3, camCur), p1 = project3D(gx, 0, 2.5, camCur);
    ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Setting prop centerpiece
  const [px, py, psc] = project3D(0, 1.1, -1.6, camCur);
  ctx.fillStyle = ep.palette[1];
  ctx.globalAlpha = 0.85;
  if (ep.setting === 'autumn_workshop') {
    ctx.beginPath(); ctx.arc(px, py, psc * 0.42, 0, Math.PI * 2); ctx.fill();
  } else if (ep.setting === 'coral_lagoon') {
    ctx.beginPath(); ctx.arc(px, py + 14, psc * 0.52, Math.PI, 0); ctx.lineWidth = 10; ctx.strokeStyle = ep.palette[2]; ctx.stroke();
  } else {
    for (let k = 0; k < 7; k++) {
      const a = t + k * 0.9;
      ctx.beginPath(); ctx.arc(px + Math.cos(a) * psc * 0.6, py + Math.sin(a * 1.4) * psc * 0.25, 6, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  // Draw cast
  ep.cast.forEach((ch) => {
    drawCharacter3D(ch, ch.name === beat.speaker, vis, t, camCur);
  });

  // Shot overlay tag
  ctx.fillStyle = 'rgba(8,12,26,0.72)'; ctx.fillRect(12, 12, 270, 24);
  ctx.fillStyle = ep.palette[2]; ctx.font = 'bold 12px monospace';
  ctx.fillText('SHOT: ' + beat.shot + ' | BEAT ' + beat.beat + '/' + ep.beats.length, 20, 28);
}

function syncEpisodeUI() {
  const ep = curEp();
  document.getElementById('epTitle').textContent = ep.title_en + ' / ' + ep.title_es;
  const metaBytes = new TextEncoder().encode(JSON.stringify(ep)).length;
  document.getElementById('metaSizePill').textContent = 'metastream: ' + metaBytes + ' B (<40KB)';

  const tabs = document.getElementById('epTabs');
  tabs.innerHTML = '';
  SERIES.episodes.forEach((e, idx) => {
    const b = document.createElement('button');
    b.textContent = e.title_en;
    if (idx === epIdx) b.className = 'active';
    b.onclick = () => { epIdx = idx; playTimeMs = 0; lastBeatSpoken = -1; syncEpisodeUI(); };
    tabs.appendChild(b);
  });

  const bl = document.getElementById('beatList');
  bl.innerHTML = '';
  ep.beats.forEach((b) => {
    const btn = document.createElement('button');
    btn.style.textAlign = 'left'; btn.style.fontSize = '12px';
    btn.textContent = '#' + b.beat + ' [' + b.shot + '] ' + b.speaker + ': ' + b.en.slice(0, 44) + '...';
    btn.onclick = () => { playTimeMs = b.start_ms + 10; lastBeatSpoken = -1; };
    bl.appendChild(btn);
  });
}

document.getElementById('btnPlay').onclick = () => {
  ensureAudio();
  playing = !playing;
  document.getElementById('btnPlay').textContent = playing ? '\\u25A0 Pause' : '\\u25B6 Play Episode';
};
document.getElementById('btnLang').onclick = () => {
  subMode = (subMode + 1) % 3;
  document.getElementById('btnLang').textContent = ['Subtitles: EN + ES (tú)', 'Subtitles: EN only', 'Subtitles: ES (tú) only'][subMode];
};
document.getElementById('scrub').oninput = (e) => {
  playTimeMs = (Number(e.target.value) / 1000) * curEp().duration_ms;
};
document.getElementById('btnDlMeta').onclick = () => {
  const ep = curEp();
  downloadBlob(ep.id + '.metastream.json', JSON.stringify(ep, null, 2), 'application/json');
};
document.getElementById('btnDlVtt').onclick = () => {
  const ep = curEp();
  const lines = ['WEBVTT', 'NOTE ' + ep.title_en, ''];
  ep.beats.forEach((b) => {
    lines.push(String(b.beat));
    lines.push(msToVtt(b.start_ms) + ' --> ' + msToVtt(b.end_ms));
    lines.push(b.speaker + ': ' + b.en);
    lines.push('[ES] ' + b.es);
    lines.push('');
  });
  downloadBlob(ep.short_id + '_en_es.vtt', lines.join('\\n'), 'text/vtt');
};

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === ' ') { e.preventDefault(); document.getElementById('btnPlay').click(); }
  else if (k === '1' || k === '2' || k === '3') { epIdx = Number(k) - 1; playTimeMs = 0; syncEpisodeUI(); }
  else if (k === 'c') { const ep = curEp(); const b = getActiveBeat(ep, playTimeMs); playTimeMs = (b.beat < ep.beats.length ? ep.beats[b.beat].start_ms : 0) + 10; }
  else if (k === 'v') document.getElementById('btnDlVtt').click();
  else if (k === 'e') document.getElementById('btnDlMeta').click();
});

function tick(now) {
  const dt = Math.min(80, now - lastFrame);
  lastFrame = now;
  const ep = curEp();
  if (playing) {
    playTimeMs += dt;
    if (playTimeMs >= ep.duration_ms) { playTimeMs = 0; playing = false; document.getElementById('btnPlay').textContent = '\\u25B6 Play Episode'; }
  }
  const beat = getActiveBeat(ep, playTimeMs);
  const localMs = playTimeMs - beat.start_ms;
  let vis = 'sil';
  for (let i = 0; i < beat.visemes.length; i++) {
    if (localMs >= beat.visemes[i][1] && localMs <= beat.visemes[i][2]) { vis = beat.visemes[i][0]; break; }
  }
  if (playing) {
    const vk = beat.beat + ':' + Math.floor(localMs / 110);
    if (vk !== lastVisKey && vis !== 'sil') {
      lastVisKey = vk;
      const spIdx = ep.cast.findIndex((c) => c.name === beat.speaker);
      voicePulse(vis, Math.max(0, spIdx));
    }
  }
  document.getElementById('shotPill').textContent = 'METASTREAM: ' + beat.shot;
  document.getElementById('visPill').textContent = 'viseme: ' + vis;
  document.getElementById('scrub').value = Math.round((playTimeMs / Math.max(1, ep.duration_ms)) * 1000);
  document.getElementById('timeLbl').textContent = msToClock(playTimeMs) + ' / ' + msToClock(ep.duration_ms);
  document.getElementById('capSpeaker').textContent = beat.speaker + ' (' + beat.shot + ')';
  document.getElementById('capEn').textContent = subMode !== 2 ? beat.en : '';
  document.getElementById('capEs').textContent = subMode !== 1 ? beat.es : '';

  drawScene(now * 0.001, ep, beat, vis);
  requestAnimationFrame(tick);
}

syncEpisodeUI();
requestAnimationFrame(tick);
</script>
</body>
</html>`;
}

// ============================================================================
// 4. Flagship 04: SnapBrick 3-Sector 2P Local Co-Op Campaign
// ============================================================================

function compileFlagship04SnapBrickHtml() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>SnapBrick 3-Sector 2P Co-Op Campaign</title>
<style>
:root{--accent:#38bdf8;}
${SHARED_BASE_CSS}
</style>
</head>
<body>
<div class="topbar" data-hud="true">
  <div class="brand">
    <a href="index.html" style="color:var(--accent);text-decoration:none">&larr; Gallery</a>
    <span>SnapBrick 3-Sector Co-Op</span>
    <span class="pill" id="secBadge">Sector 1: Orbital Stud Dock</span>
  </div>
  <div class="row">
    <button id="btnS1" class="active">Sector 1</button>
    <button id="btnS2">Sector 2</button>
    <button id="btnS3">Sector 3</button>
    <button id="btnCoop">P2: AI Buddy</button>
    <button id="btnBrick">B: 12-FPS Brickfilm OFF</button>
    <span class="pill mono" id="studHud">Studs: 0 | Combo: 0</span>
  </div>
</div>

<div class="wrap">
  <div class="card">
    <canvas id="gameCv" width="1040" height="520"></canvas>
    <div class="row" style="justify-content:space-between;margin-top:8px;">
      <div class="muted" id="goalText">Objective: Parry dock sentries (Space 3-hit energy-foil) &amp; hold E to build telekinetic stud-bridge!</div>
      <div class="muted">P1: WASD + Space (Parry) + E (Bridge) &middot; P2: Arrows + Enter + Shift (or Gamepad) &middot; B: 12-FPS Brickfilm</div>
    </div>
  </div>
</div>

<script>
const SECTORS = [
  { id: 0, name: 'Sector 1: Orbital Stud Dock', bg: '#0c1932', gapX: 520, gapW: 150, boss: false, goal: 'Parry dock sentries with 3-hit energy-foil smears & snap the orbital stud-bridge (hold E)!' },
  { id: 1, name: 'Sector 2: Telekinetic Chasm', bg: '#161335', gapX: 430, gapW: 220, boss: false, goal: 'Levitate floating snap-studs (hold E) to span the wide Telekinetic Chasm while deflecting prism drones!' },
  { id: 2, name: 'Sector 3: Clockwork Core Boss', bg: '#211229', gapX: 460, gapW: 120, boss: true, goal: 'Parry the Clockwork Core Boss energy orbs with 3-hit smears & snap the overload bridge!' }
];

const cv = document.getElementById('gameCv');
const ctx = cv.getContext('2d');
const keys = {};
let sectorIdx = 0;
let brickfilm12Fps = false;
let p2Human = false;
let studsCollected = 0;
let totalTime = 0;
let lastTs = performance.now();
let audioCtx = null;

function beep(f, d=0.07, t='triangle') {
  if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (!audioCtx) return;
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const now = audioCtx.currentTime, o = audioCtx.createOscillator(), g = audioCtx.createGain();
  o.type = t; o.frequency.setValueAtTime(f, now);
  g.gain.setValueAtTime(0.05, now); g.gain.exponentialRampToValueAtTime(0.001, now + d);
  o.connect(g); g.connect(audioCtx.destination); o.start(now); o.stop(now + d + 0.01);
}

function makePegPal(id, x, y, color, foil) {
  return { id, x, y, vx: 0, vy: 0, facing: 1, color, foil, combo: 0, swingT: 0, building: false, hp: 5 };
}

let p1, p2, bridgeProg, sentries, studs, sparks, bossHp, bossOrbTimer, orbs, sectorCleared;

function loadSector(idx) {
  sectorIdx = idx;
  const s = SECTORS[idx];
  p1 = makePegPal(1, 140, 270, '#38bdf8', '#7dd3fc');
  p2 = makePegPal(2, 140, 340, '#f59e0b', '#fde047');
  bridgeProg = 0;
  sectorCleared = false;
  sparks = [];
  orbs = [];
  bossHp = s.boss ? 9 : 0;
  bossOrbTimer = 1.4;
  sentries = s.boss ? [] : [
    { x: 340, y: 210, hp: 3, cd: 1.5, phase: 0 },
    { x: 780, y: 240, hp: 3, cd: 2.1, phase: 1.4 },
    { x: 840, y: 360, hp: 3, cd: 1.8, phase: 2.8 }
  ];
  studs = [];
  for (let i = 0; i < 14; i++) {
    studs.push({ x: 220 + (i % 7) * 110, y: 160 + Math.floor(i / 7) * 210, got: false, col: i % 3 === 0 ? '#38bdf8' : '#fbbf24' });
  }
  document.getElementById('secBadge').textContent = s.name;
  document.getElementById('goalText').textContent = 'Objective: ' + s.goal;
  ['btnS1','btnS2','btnS3'].forEach((id, i) => document.getElementById(id).classList.toggle('active', i === idx));
}

function triggerFoilSwing(pl) {
  if (pl.swingT > 0.08) return;
  pl.combo = (pl.combo % 3) + 1;
  pl.swingT = 0.24;
  beep(360 + pl.combo * 140, 0.08, 'sawtooth');

  // Check sentry hits
  for (const sn of sentries) {
    if (sn.hp <= 0) continue;
    if (Math.hypot(sn.x - pl.x, sn.y - pl.y) < 88) {
      sn.hp -= (pl.combo === 3 ? 2 : 1);
      for (let k = 0; k < 7; k++) sparks.push({ x: sn.x, y: sn.y, vx: (Math.random()-0.5)*240, vy: (Math.random()-0.5)*240, life: 0.4, col: pl.foil });
      if (sn.hp <= 0) studsCollected += 5;
    }
  }
  // Parry boss orbs back into the Clockwork Core Boss
  for (const ob of orbs) {
    if (!ob.reflected && Math.hypot(ob.x - pl.x, ob.y - pl.y) < 86) {
      ob.reflected = true;
      ob.vx = Math.abs(ob.vx) * 1.45;
      ob.vy *= -0.4;
      beep(880, 0.11, 'triangle');
      for (let k = 0; k < 9; k++) sparks.push({ x: ob.x, y: ob.y, vx: (Math.random()-0.5)*280, vy: (Math.random()-0.5)*280, life: 0.45, col: '#fde047' });
    }
  }
  // Direct boss strike if close
  if (SECTORS[sectorIdx].boss && bossHp > 0 && Math.hypot(860 - pl.x, 260 - pl.y) < 120) {
    bossHp = Math.max(0, bossHp - 1);
    beep(620, 0.1, 'square');
  }
}

function pollGamepads() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  const res = [{ dx: 0, dy: 0, atk: false, bld: false }, { dx: 0, dy: 0, atk: false, bld: false }];
  for (let i = 0; i < 2; i++) {
    const gp = pads && pads[i];
    if (!gp) continue;
    if (Math.abs(gp.axes[0] || 0) > 0.25) res[i].dx = gp.axes[0];
    if (Math.abs(gp.axes[1] || 0) > 0.25) res[i].dy = gp.axes[1];
    res[i].atk = !!(gp.buttons[0] && gp.buttons[0].pressed);
    res[i].bld = !!(gp.buttons[2] && gp.buttons[2].pressed);
  }
  return res;
}

function update(dt) {
  totalTime += dt;
  const sec = SECTORS[sectorIdx];
  const gp = pollGamepads();

  // P1 controls
  let dx1 = (keys['d'] ? 1 : 0) - (keys['a'] ? 1 : 0) + gp[0].dx;
  let dy1 = (keys['s'] ? 1 : 0) - (keys['w'] ? 1 : 0) + gp[0].dy;
  p1.building = !!(keys['e'] || gp[0].bld);
  if (gp[0].atk) triggerFoilSwing(p1);

  // P2 controls (Human or Co-Op AI Buddy)
  let dx2 = 0, dy2 = 0;
  if (p2Human) {
    dx2 = (keys['arrowright'] ? 1 : 0) - (keys['arrowleft'] ? 1 : 0) + gp[1].dx;
    dy2 = (keys['arrowdown'] ? 1 : 0) - (keys['arrowup'] ? 1 : 0) + gp[1].dy;
    p2.building = !!(keys['shift'] || gp[1].bld);
    if (gp[1].atk) triggerFoilSwing(p2);
  } else {
    const tx = bridgeProg < 1 ? sec.gapX - 42 : p1.x - 45;
    const ty = bridgeProg < 1 ? 260 : p1.y + 42;
    const dist = Math.hypot(tx - p2.x, ty - p2.y);
    if (dist > 14) { dx2 = (tx - p2.x) / dist; dy2 = (ty - p2.y) / dist; }
    p2.building = bridgeProg < 1 && Math.abs(p2.x - (sec.gapX - 42)) < 65;
    if (sentries.some((sn) => sn.hp > 0 && Math.hypot(sn.x - p2.x, sn.y - p2.y) < 82)) triggerFoilSwing(p2);
  }

  const movePal = (pl, dx, dy) => {
    const len = Math.hypot(dx, dy) || 1;
    const sp = 215;
    const nx = pl.x + (dx / (len > 1 ? len : 1)) * sp * dt;
    const ny = pl.y + (dy / (len > 1 ? len : 1)) * sp * dt;
    if (Math.abs(dx) > 0.05) pl.facing = dx > 0 ? 1 : -1;
    // Block chasm crossing until stud-bridge >= 95%
    const inChasm = nx > sec.gapX - 10 && nx < sec.gapX + sec.gapW + 10;
    const onBridgeBand = ny > 215 && ny < 315 && bridgeProg >= 0.95;
    if (!inChasm || onBridgeBand) pl.x = Math.max(40, Math.min(cv.width - 40, nx));
    pl.y = Math.max(90, Math.min(cv.height - 45, ny));
    pl.swingT = Math.max(0, pl.swingT - dt);
  };
  movePal(p1, dx1, dy1);
  movePal(p2, dx2, dy2);

  // Telekinetic Stud-Bridge assembly
  const buildSpeed = (p1.building ? 0.55 : 0) + (p2.building ? 0.45 : 0);
  if (buildSpeed > 0 && bridgeProg < 1) {
    bridgeProg = Math.min(1, bridgeProg + buildSpeed * dt);
    if (bridgeProg >= 1) beep(740, 0.18, 'triangle');
  }

  // Collect loose snap-studs
  for (const st of studs) {
    if (st.got) continue;
    if (Math.hypot(st.x - p1.x, st.y - p1.y) < 34 || Math.hypot(st.x - p2.x, st.y - p2.y) < 34) {
      st.got = true; studsCollected += 1; beep(660, 0.05, 'sine');
    }
  }

  // Sentries patrol
  for (const sn of sentries) {
    if (sn.hp <= 0) continue;
    sn.phase += dt * 1.9;
    sn.y += Math.sin(sn.phase) * 45 * dt;
  }

  // Sector 3 Clockwork Core Boss orbs
  if (sec.boss && bossHp > 0) {
    bossOrbTimer -= dt;
    if (bossOrbTimer <= 0) {
      bossOrbTimer = 1.6;
      const ang = Math.atan2(p1.y - 260, p1.x - 860);
      orbs.push({ x: 820, y: 260, vx: Math.cos(ang) * 230, vy: Math.sin(ang) * 230, reflected: false });
    }
  }
  for (let i = orbs.length - 1; i >= 0; i--) {
    const ob = orbs[i];
    ob.x += ob.vx * dt; ob.y += ob.vy * dt;
    if (ob.reflected && Math.hypot(ob.x - 860, ob.y - 260) < 62) {
      bossHp = Math.max(0, bossHp - 2);
      orbs.splice(i, 1);
      beep(520, 0.14, 'square');
      continue;
    }
    if (ob.x < 0 || ob.x > cv.width || ob.y < 0 || ob.y > cv.height) orbs.splice(i, 1);
  }

  for (let i = sparks.length - 1; i >= 0; i--) {
    const sp = sparks[i];
    sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.life -= dt;
    if (sp.life <= 0) sparks.splice(i, 1);
  }

  const allDown = sec.boss ? bossHp <= 0 : sentries.every((sn) => sn.hp <= 0);
  if (bridgeProg >= 1 && allDown && !sectorCleared) {
    sectorCleared = true;
    beep(880, 0.22, 'triangle');
  }
  document.getElementById('studHud').textContent = 'Studs: ' + studsCollected + ' | Combo: ' + p1.combo + '/3 | Bridge: ' + Math.round(bridgeProg * 100) + '%';
}

function drawRoundedPegPal(pl, animT) {
  const walk = Math.sin(animT * 10 + pl.id) * 3;
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(pl.x, pl.y + 24, 18, 7, 0, 0, Math.PI * 2); ctx.fill();
  // Rounded-capsule Peg-Pal body (zero minifigure trade-dress)
  ctx.fillStyle = pl.color;
  ctx.beginPath();
  ctx.roundRect(pl.x - 14, pl.y - 12 + walk * 0.4, 28, 34, 14);
  ctx.fill();
  // Spherical head + top peg stud
  ctx.fillStyle = '#fde68a';
  ctx.beginPath(); ctx.arc(pl.x, pl.y - 22 + walk * 0.3, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = pl.color;
  ctx.fillRect(pl.x - 5, pl.y - 38 + walk * 0.3, 10, 5);
  // Eyes
  ctx.fillStyle = '#0f172a';
  ctx.beginPath(); ctx.arc(pl.x + pl.facing * 4, pl.y - 24, 2.5, 0, Math.PI * 2); ctx.fill();

  // Energy-foil & 3-hit smear arc
  if (pl.swingT > 0) {
    ctx.save();
    ctx.strokeStyle = pl.foil;
    ctx.lineWidth = 6 + pl.combo * 3;
    ctx.globalAlpha = 0.85;
    const baseA = pl.facing > 0 ? -0.9 : Math.PI - 0.9;
    ctx.beginPath();
    ctx.arc(pl.x, pl.y - 6, 46 + pl.combo * 6, baseA, baseA + 1.85);
    ctx.stroke();
    ctx.restore();
  } else {
    ctx.strokeStyle = pl.foil; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(pl.x + pl.facing * 12, pl.y); ctx.lineTo(pl.x + pl.facing * 36, pl.y - 22); ctx.stroke();
  }
}

function render() {
  const sec = SECTORS[sectorIdx];
  // Live 12-FPS Brickfilm time quantization when enabled
  const animT = brickfilm12Fps ? Math.floor(totalTime * 12) / 12 : totalTime;

  ctx.fillStyle = sec.bg;
  ctx.fillRect(0, 0, cv.width, cv.height);

  // Snap-plate deck floor
  ctx.fillStyle = '#1b2b4a';
  ctx.fillRect(20, 72, sec.gapX - 20, cv.height - 96);
  ctx.fillRect(sec.gapX + sec.gapW, 72, cv.width - (sec.gapX + sec.gapW) - 20, cv.height - 96);
  // Stud bumps across floor
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  for (let x = 44; x < cv.width - 30; x += 36) {
    if (x > sec.gapX - 10 && x < sec.gapX + sec.gapW + 10) continue;
    for (let y = 96; y < cv.height - 36; y += 36) {
      ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Chasm energy glow
  ctx.fillStyle = '#050814';
  ctx.fillRect(sec.gapX, 72, sec.gapW, cv.height - 96);

  // Telekinetic Stud-Bridge bricks snapping into place
  const tiles = 6;
  const builtTiles = Math.floor(bridgeProg * tiles);
  for (let i = 0; i < tiles; i++) {
    const tx = sec.gapX + (i / tiles) * sec.gapW + 3;
    const tw = sec.gapW / tiles - 6;
    const snapped = i < builtTiles;
    const floatY = snapped ? 226 : 226 + Math.sin(animT * 5 + i) * 55;
    ctx.fillStyle = snapped ? '#38bdf8' : 'rgba(56,189,248,0.28)';
    ctx.fillRect(tx, floatY, tw, 76);
    ctx.strokeStyle = '#bae6fd'; ctx.strokeRect(tx, floatY, tw, 76);
  }

  // Loose studs
  for (const st of studs) {
    if (st.got) continue;
    const bob = Math.sin(animT * 6 + st.x) * 3;
    ctx.fillStyle = st.col;
    ctx.beginPath(); ctx.arc(st.x, st.y + bob, 8, 0, Math.PI * 2); ctx.fill();
  }

  // Sentries
  for (const sn of sentries) {
    if (sn.hp <= 0) continue;
    ctx.fillStyle = '#5B357E';
    ctx.beginPath(); ctx.arc(sn.x, sn.y, 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f87171';
    ctx.fillRect(sn.x - 16, sn.y - 30, 32 * (sn.hp / 3), 5);
  }

  // Clockwork Core Boss (Sector 3)
  if (sec.boss) {
    ctx.save();
    ctx.translate(860, 260);
    ctx.rotate(animT * 1.4);
    ctx.fillStyle = bossHp > 0 ? '#5B357E' : '#34d399';
    for (let g = 0; g < 8; g++) {
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(36, -10, 22, 20);
    }
    ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 13px monospace';
    ctx.fillText('CLOCKWORK CORE HP: ' + bossHp + '/9', 775, 190);
  }

  for (const ob of orbs) {
    ctx.fillStyle = ob.reflected ? '#34d399' : '#f472b6';
    ctx.beginPath(); ctx.arc(ob.x, ob.y, 10, 0, Math.PI * 2); ctx.fill();
  }
  for (const sp of sparks) {
    ctx.fillStyle = sp.col;
    ctx.fillRect(sp.x - 3, sp.y - 3, 6, 6);
  }

  drawRoundedPegPal(p1, animT);
  drawRoundedPegPal(p2, animT);

  if (brickfilm12Fps) {
    ctx.fillStyle = 'rgba(251,191,36,0.9)'; ctx.font = 'bold 13px monospace';
    ctx.fillText('12-FPS BRICKFILM MODE [floor(t*12)/12]', 16, 28);
  }
  if (sectorCleared) {
    ctx.fillStyle = 'rgba(16,185,129,0.92)';
    ctx.fillRect(310, 20, 420, 38);
    ctx.fillStyle = '#04120e'; ctx.font = 'bold 16px sans-serif';
    ctx.fillText(sectorIdx < 2 ? 'SECTOR CLEARED! Click Next Sector ->' : 'CAMPAIGN VICTORY! Clockwork Core Repaired!', 332, 44);
  }
}

document.getElementById('btnS1').onclick = () => loadSector(0);
document.getElementById('btnS2').onclick = () => loadSector(1);
document.getElementById('btnS3').onclick = () => loadSector(2);
document.getElementById('btnCoop').onclick = () => {
  p2Human = !p2Human;
  document.getElementById('btnCoop').textContent = p2Human ? 'P2: Human (Arrows)' : 'P2: AI Buddy';
};
document.getElementById('btnBrick').onclick = () => {
  brickfilm12Fps = !brickfilm12Fps;
  document.getElementById('btnBrick').textContent = 'B: 12-FPS Brickfilm ' + (brickfilm12Fps ? 'ON' : 'OFF');
  document.getElementById('btnBrick').classList.toggle('active', brickfilm12Fps);
};

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  keys[k] = true;
  if (k === ' ') { e.preventDefault(); triggerFoilSwing(p1); }
  else if (k === 'enter') triggerFoilSwing(p2);
  else if (k === 'b') document.getElementById('btnBrick').click();
  else if (k === '1') loadSector(0);
  else if (k === '2') loadSector(1);
  else if (k === '3') loadSector(2);
});
window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });

loadSector(0);
function loop(now) {
  const dt = Math.min(0.05, (now - lastTs) / 1000);
  lastTs = now;
  update(dt);
  render();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
</script>
</body>
</html>`;
}

// ============================================================================
// 5. Flagship 05: Transforming URDF Shift-Mech & 7-Genus Paleo-Sanctuary Sim
// ============================================================================

function compileFlagship05ShiftMechPaleoHtml() {
  const generaData = [
    { genus: 'Tyrannosaurus', diet: 'Carnivore', col: '#ef4444', px: 190, py: 150, herd: 1, nut: 86, fence: 94 },
    { genus: 'Triceratops', diet: 'Herbivore', col: '#f59e0b', px: 420, py: 145, herd: 4, nut: 92, fence: 98 },
    { genus: 'Velociraptor', diet: 'Insect/Meat', col: '#eab308', px: 660, py: 150, herd: 5, nut: 80, fence: 90 },
    { genus: 'Brachiosaurus', diet: 'Canopy Herb', col: '#34d399', px: 860, py: 170, herd: 3, nut: 95, fence: 99 },
    { genus: 'Stegosaurus', diet: 'Fern Herb', col: '#38bdf8', px: 220, py: 380, herd: 3, nut: 88, fence: 96 },
    { genus: 'Ankylosaurus', diet: 'Shrub Herb', col: '#a78bfa', px: 520, py: 390, herd: 2, nut: 91, fence: 100 },
    { genus: 'Pteranodon', diet: 'Piscivore', col: '#f472b6', px: 820, py: 375, herd: 4, nut: 84, fence: 95 },
  ];

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Shift-Mech URDF &amp; 7-Genus Paleo-Sanctuary Sim</title>
<style>
:root{--accent:#34d399;}
${SHARED_BASE_CSS}
.sim-grid{display:grid;grid-template-columns:1.6fr 1fr;gap:12px;}
@media(max-width:960px){.sim-grid{grid-template-columns:1fr;}}
.g-row{display:flex;justify-content:space-between;align-items:center;padding:6px 8px;border-radius:8px;background:#0e172c;border:1px solid var(--border);font-size:12px;cursor:pointer;}
.g-row.sel{border-color:#34d399;background:#133229;}
</style>
</head>
<body>
<div class="topbar" data-hud="true">
  <div class="brand">
    <a href="index.html" style="color:var(--accent);text-decoration:none">&larr; Gallery</a>
    <span>Shift-Mech URDF &amp; 7-Genus Paleo-Sanctuary</span>
    <span class="pill mono" id="morphPill">URDF MODE: BIPED (24/24 ticks)</span>
  </div>
  <div class="row">
    <button id="btnTruck">Truck</button>
    <button id="btnJet">Jet</button>
    <button id="btnBiped" class="active">Biped (FABRIK IK)</button>
    <button id="btnFeed" class="primary">F: Botanical Feed</button>
    <button id="btnRepair">R: Repair Paddock</button>
  </div>
</div>

<div class="wrap">
  <div class="sim-grid">
    <div class="card">
      <canvas id="simCv" width="980" height="510"></canvas>
      <div class="muted" style="margin-top:8px;">
        WASD/Arrows: Patrol Ranger Shift-Mech &middot; T: Cycle 24-Tick Truck/Jet/Biped URDF Fold &middot; 1-7: Focus Genus &middot; F: Feed &middot; R: Repair Paddock.
      </div>
    </div>

    <div class="card" style="display:flex;flex-direction:column;gap:8px;">
      <div class="row" style="justify-content:space-between;">
        <strong>7 Scientific Dinosaur Genera FSMs</strong>
        <span class="pill mono" id="ikReadout">FABRIK 2-Bone OK</span>
      </div>
      <div id="genusList" style="display:flex;flex-direction:column;gap:6px;"></div>
      <div class="card" style="background:#0c1428;padding:10px;margin-top:auto;">
        <strong style="font-size:13px;" id="focusName">Focus: Tyrannosaurus</strong>
        <div class="muted mono" id="focusFsm" style="margin-top:4px;font-size:12px;"></div>
      </div>
    </div>
  </div>
</div>

<script>
const GENERA = ${safeInlineJson(generaData)}.map((g, idx) => ({
  ...g, idx, x: g.px, y: g.py, ang: idx * 0.9, fsm: 'GRAZING'
}));

const cv = document.getElementById('simCv');
const ctx = cv.getContext('2d');
const keys = {};
let focusIdx = 0;

// URDF Shift-Mech state: 24-tick morph between 0=TRUCK, 1=JET, 2=BIPED
const mech = {
  x: 490, y: 265, vx: 0, vy: 0,
  modeTarget: 2, // 0=Truck, 1=Jet, 2=Biped
  morphTicks: 24, // 0..24 ticks
  stridePhase: 0
};

// 2-Bone Analytical/Iterative FABRIK IK solver for Shift-Mech legs
function solve2BoneFabrik(root, target, l1, l2) {
  let p0 = [root[0], root[1]];
  let p1 = [root[0], root[1] + l1];
  let p2 = [root[0], root[1] + l1 + l2];
  for (let it = 0; it < 4; it++) {
    // Forward pass from foot target
    p2 = [target[0], target[1]];
    let dx = p1[0] - p2[0], dy = p1[1] - p2[1], d = Math.hypot(dx, dy) || 1;
    p1 = [p2[0] + (dx / d) * l2, p2[1] + (dy / d) * l2];
    dx = p0[0] - p1[0]; dy = p0[1] - p1[1]; d = Math.hypot(dx, dy) || 1;
    p0 = [p1[0] + (dx / d) * l1, p1[1] + (dy / d) * l1];
    // Backward pass from hip root
    p0 = [root[0], root[1]];
    dx = p1[0] - p0[0]; dy = p1[1] - p0[1]; d = Math.hypot(dx, dy) || 1;
    p1 = [p0[0] + (dx / d) * l1, p0[1] + (dy / d) * l1];
    dx = p2[0] - p1[0]; dy = p2[1] - p1[1]; d = Math.hypot(dx, dy) || 1;
    p2 = [p1[0] + (dx / d) * l2, p1[1] + (dy / d) * l2];
  }
  return [p0, p1, p2];
}

function setMode(m) {
  mech.modeTarget = m;
  ['btnTruck','btnJet','btnBiped'].forEach((id, i) => document.getElementById(id).classList.toggle('active', i === m));
}

function feedFocused() {
  const g = GENERA[focusIdx];
  g.nut = Math.min(100, g.nut + 22);
  g.fsm = 'GRAZING';
}
function repairFocused() {
  const g = GENERA[focusIdx];
  g.fence = 100;
  g.fsm = 'PATROLLING';
}

let accum = 0, lastTs = performance.now();
function fixedTick(dt) {
  // 24-tick URDF morph progression
  const targetTick = mech.modeTarget === 2 ? 24 : (mech.modeTarget === 1 ? 12 : 0);
  if (mech.morphTicks < targetTick) mech.morphTicks = Math.min(targetTick, mech.morphTicks + 1);
  else if (mech.morphTicks > targetTick) mech.morphTicks = Math.max(targetTick, mech.morphTicks - 1);

  const dx = (keys['d'] || keys['arrowright'] ? 1 : 0) - (keys['a'] || keys['arrowleft'] ? 1 : 0);
  const dy = (keys['s'] || keys['arrowdown'] ? 1 : 0) - (keys['w'] || keys['arrowup'] ? 1 : 0);
  const speed = mech.modeTarget === 1 ? 260 : (mech.modeTarget === 0 ? 195 : 145);
  if (dx || dy) {
    const l = Math.hypot(dx, dy);
    mech.x = Math.max(50, Math.min(cv.width - 50, mech.x + (dx / l) * speed * dt));
    mech.y = Math.max(50, Math.min(cv.height - 50, mech.y + (dy / l) * speed * dt));
    mech.stridePhase += dt * 7.5;
  } else {
    // Gentle autonomous ranger patrol orbit near focused paddock
    const fg = GENERA[focusIdx];
    const tx = fg.px + Math.cos(performance.now() * 0.0008) * 58;
    const ty = fg.py + Math.sin(performance.now() * 0.0008) * 44;
    mech.x += (tx - mech.x) * 0.03;
    mech.y += (ty - mech.y) * 0.03;
    mech.stridePhase += dt * 3.5;
  }

  // Update 7-genus ecological nutrition / herd / paddock-integrity FSMs
  for (const g of GENERA) {
    g.ang += dt * (g.genus === 'Pteranodon' ? 1.6 : 0.7);
    g.x = g.px + Math.cos(g.ang) * (g.genus === 'Pteranodon' ? 54 : 34);
    g.y = g.py + Math.sin(g.ang * 1.2) * 24;
    g.nut = Math.max(15, g.nut - dt * 0.65);
    g.fence = Math.max(40, g.fence - dt * (g.nut < 45 ? 1.1 : 0.12));
    if (g.fence < 70) g.fsm = 'ALERT';
    else if (g.nut < 50) g.fsm = 'HUNGRY';
    else if (Math.hypot(mech.x - g.x, mech.y - g.y) < 90) g.fsm = 'PATROLLING';
    else g.fsm = 'GRAZING';
  }
}

function renderSidebar() {
  const list = document.getElementById('genusList');
  list.innerHTML = '';
  GENERA.forEach((g, idx) => {
    const row = document.createElement('div');
    row.className = 'g-row' + (idx === focusIdx ? ' sel' : '');
    row.innerHTML = '<div><strong style="color:' + g.col + '">' + (idx+1) + '. ' + g.genus + '</strong> <span class="muted">(' + g.diet + ')</span></div>' +
      '<div class="mono">Nut:' + Math.round(g.nut) + '% | Fence:' + Math.round(g.fence) + '% | ' + g.fsm + '</div>';
    row.onclick = () => { focusIdx = idx; };
    list.appendChild(row);
  });
  const fg = GENERA[focusIdx];
  document.getElementById('focusName').textContent = 'Focus: ' + fg.genus + ' (' + fg.diet + ')';
  document.getElementById('focusFsm').textContent = 'FSM=' + fg.fsm + ' | Herd=' + fg.herd + ' | Nutrition=' + Math.round(fg.nut) + '% | Paddock=' + Math.round(fg.fence) + '%';
  const modeLbl = mech.morphTicks >= 20 ? 'BIPED' : (mech.morphTicks >= 8 ? 'JET' : 'TRUCK');
  document.getElementById('morphPill').textContent = 'URDF MODE: ' + modeLbl + ' (' + mech.morphTicks + '/24 ticks)';
}

function renderCanvas() {
  const W = cv.width, H = cv.height;
  ctx.fillStyle = '#0c1c1b'; ctx.fillRect(0, 0, W, H);
  // Park grid trails
  ctx.strokeStyle = 'rgba(52,211,153,0.14)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 265); ctx.lineTo(W, 265); ctx.moveTo(320, 0); ctx.lineTo(320, H); ctx.moveTo(680, 0); ctx.lineTo(680, H); ctx.stroke();

  // Draw 7 Genus Paddocks & Entities
  for (const g of GENERA) {
    const sel = g.idx === focusIdx;
    ctx.strokeStyle = g.fence < 75 ? '#ef4444' : (sel ? '#34d399' : '#2f524c');
    ctx.lineWidth = sel ? 3 : 1.5;
    ctx.beginPath(); ctx.ellipse(g.px, g.py, 92, 62, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(20,46,40,0.45)'; ctx.fill();

    // Dino silhouette
    ctx.fillStyle = g.col;
    ctx.beginPath(); ctx.ellipse(g.x, g.y, 18, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(g.x + 16, g.y - 8, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 11px monospace';
    ctx.fillText(g.genus, g.px - 44, g.py - 44);
    ctx.fillStyle = '#9fb0d6'; ctx.font = '10px monospace';
    ctx.fillText(g.fsm + ' ' + Math.round(g.nut) + '%', g.px - 36, g.py + 52);
  }

  // Draw Transforming URDF Shift-Mech (0..24 ticks)
  const k = mech.morphTicks / 24; // 0=Truck, 0.5=Jet, 1=Biped
  const mx = mech.x, my = mech.y;
  ctx.save();
  if (k > 0.65) {
    // 2-Bone FABRIK IK legs in Biped mode
    const liftL = Math.max(0, Math.sin(mech.stridePhase)) * 12;
    const liftR = Math.max(0, Math.sin(mech.stridePhase + Math.PI)) * 12;
    const legL = solve2BoneFabrik([mx - 10, my + 8], [mx - 14 + Math.cos(mech.stridePhase) * 14, my + 44 - liftL], 21, 21);
    const legR = solve2BoneFabrik([mx + 10, my + 8], [mx + 14 + Math.cos(mech.stridePhase + Math.PI) * 14, my + 44 - liftR], 21, 21);
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (const leg of [legL, legR]) {
      ctx.beginPath(); ctx.moveTo(leg[0][0], leg[0][1]); ctx.lineTo(leg[1][0], leg[1][1]); ctx.lineTo(leg[2][0], leg[2][1]); ctx.stroke();
    }
    document.getElementById('ikReadout').textContent = 'FABRIK L=(' + Math.round(legL[1][0]) + ',' + Math.round(legL[1][1]) + ')';
  }
  // Jet wings unfold around mid-morph (tick 12)
  const wingSpan = Math.sin(k * Math.PI) * 46;
  if (wingSpan > 4) {
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(mx, my - 6); ctx.lineTo(mx - wingSpan, my + 10); ctx.lineTo(mx + wingSpan, my + 10); ctx.closePath(); ctx.fill();
  }
  // Chassis / Torso morph
  const wBody = 44 - k * 14, hBody = 22 + k * 18;
  ctx.fillStyle = '#34d399';
  ctx.fillRect(mx - wBody / 2, my - hBody / 2, wBody, hBody);
  ctx.strokeStyle = '#ecfdf5'; ctx.lineWidth = 2;
  ctx.strokeRect(mx - wBody / 2, my - hBody / 2, wBody, hBody);
  // Head visor
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(mx - 8, my - hBody / 2 - 7 * k, 16, 6);
  ctx.restore();
}

document.getElementById('btnTruck').onclick = () => setMode(0);
document.getElementById('btnJet').onclick = () => setMode(1);
document.getElementById('btnBiped').onclick = () => setMode(2);
document.getElementById('btnFeed').onclick = feedFocused;
document.getElementById('btnRepair').onclick = repairFocused;

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  keys[k] = true;
  if (k === 't') setMode((mech.modeTarget + 1) % 3);
  else if (k === 'f') feedFocused();
  else if (k === 'r') repairFocused();
  else if (k >= '1' && k <= '7') focusIdx = Number(k) - 1;
});
window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });

function loop(now) {
  const dt = Math.min(0.05, (now - lastTs) / 1000);
  lastTs = now;
  accum += dt;
  while (accum >= 1 / 60) { fixedTick(1 / 60); accum -= 1 / 60; }
  renderCanvas();
  renderSidebar();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
</script>
</body>
</html>`;
}

// ============================================================================
// 6. Flagship 06: 5-Lab Adaptive Homeschool STEM & Physics Suite (Glicko-2)
// ============================================================================

function compileFlagship06HomeschoolStemHtml() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Homeschool 5-Lab Adaptive STEM &amp; Physics Suite</title>
<style>
:root{--accent:#a78bfa;}
${SHARED_BASE_CSS}
.lab-grid{display:grid;grid-template-columns:1.55fr 1fr;gap:12px;}
@media(max-width:960px){.lab-grid{grid-template-columns:1fr;}}
.ctrl-row{display:flex;justify-content:space-between;align-items:center;gap:10px;margin:6px 0;}
</style>
</head>
<body>
<div class="topbar" data-hud="true">
  <div class="brand">
    <a href="index.html" style="color:var(--accent);text-decoration:none">&larr; Gallery</a>
    <span>Homeschool 5-Lab Adaptive STEM Suite</span>
    <span class="pill">COPPA AIRGAP: 0 SOCKETS</span>
  </div>
  <div class="row">
    <span class="pill mono" id="glickoBadge">Glicko-2 R=1500 RD=200 P=0.75</span>
  </div>
</div>

<div class="wrap">
  <div class="row" id="labTabs"></div>
  <div class="lab-grid">
    <div class="card">
      <canvas id="labCv" width="760" height="430"></canvas>
      <div class="row" style="margin-top:8px;justify-content:space-between;">
        <span class="muted" id="labStatus">Interactive offline STEM sandbox</span>
        <button id="btnCheck" class="primary">Check Adaptive Challenge</button>
      </div>
    </div>

    <div class="card" style="display:flex;flex-direction:column;gap:10px;">
      <strong id="labTitle">Lab 1: Projectile &amp; Pendulum Lab</strong>
      <div id="challengePrompt" class="card" style="background:#0d152a;font-size:14px;"></div>
      <div id="controlsBox"></div>
      <div class="card" style="background:#0d152a;margin-top:auto;">
        <strong style="font-size:13px;">Glicko-2 Adaptive Engine (Target Win Prob = 0.75)</strong>
        <div class="mono muted" id="glickoDetail" style="font-size:12px;margin-top:4px;"></div>
        <div id="feedbackBox" style="margin-top:6px;font-weight:700;font-size:13px;"></div>
      </div>
    </div>
  </div>
</div>

<script>
const LABS = ${safeInlineJson(HOMESCHOOL_5_LABS)};
const cv = document.getElementById('labCv');
const ctx = cv.getContext('2d');

// Clean-room Mark Glickman Glicko-2 Adaptive Difficulty Engine (target win prob = 0.75)
const GLICKO_SCALE = 173.7178;
const TARGET_WIN_PROB = 0.75;
const learner = { rating: 1500, rd: 200, sigma: 0.06, attempts: 0, wins: 0 };

function glickoG(phi) { return 1 / Math.sqrt(1 + (3 * phi * phi) / (Math.PI * Math.PI)); }
function glickoE(mu, muJ, phiJ) { return 1 / (1 + Math.exp(-glickoG(phiJ) * (mu - muJ))); }

// Choose opponent/item difficulty muJ so E(mu, muJ, phiJ) === 0.75
function targetChallengeDifficulty(rating, rd) {
  const mu = (rating - 1500) / GLICKO_SCALE;
  const phiJ = 80 / GLICKO_SCALE;
  const gVal = glickoG(phiJ);
  const logit = Math.log(TARGET_WIN_PROB / (1 - TARGET_WIN_PROB));
  const muJ = mu - logit / gVal;
  return { muJ, itemRating: 1500 + muJ * GLICKO_SCALE, phiJ, expectedP: glickoE(mu, muJ, phiJ) };
}

function updateGlicko2(won) {
  const mu = (learner.rating - 1500) / GLICKO_SCALE;
  const phi = learner.rd / GLICKO_SCALE;
  const { muJ, phiJ } = targetChallengeDifficulty(learner.rating, learner.rd);
  const gVal = glickoG(phiJ);
  const E = glickoE(mu, muJ, phiJ);
  const v = 1 / (gVal * gVal * E * (1 - E));
  const delta = v * gVal * ((won ? 1 : 0) - E);
  const phiStar = Math.sqrt(phi * phi + learner.sigma * learner.sigma);
  const phiPrime = 1 / Math.sqrt(1 / (phiStar * phiStar) + 1 / v);
  const muPrime = mu + phiPrime * phiPrime * gVal * ((won ? 1 : 0) - E);
  learner.rating = Math.max(900, Math.min(2200, 1500 + muPrime * GLICKO_SCALE));
  learner.rd = Math.max(45, Math.min(350, phiPrime * GLICKO_SCALE));
  learner.sigma = Math.max(0.03, Math.min(0.12, learner.sigma * (Math.abs(delta) > 1.2 ? 1.03 : 0.99)));
  learner.attempts++;
  if (won) learner.wins++;
  syncGlickoHud();
}

let labIdx = 0;
let tSec = 0;
let audioCtx = null;

// Lab 1: Projectile & Pendulum
const lab1 = { angle: 42, vel: 68, pendLen: 1.4, targetX: 460 };
// Lab 2: Gray-Scott Coral Reaction-Diffusion (compact 64x40 grid)
const GW = 64, GH = 40;
let gsU = new Float32Array(GW * GH).fill(1), gsV = new Float32Array(GW * GH).fill(0);
let gsU2 = new Float32Array(GW * GH), gsV2 = new Float32Array(GW * GH);
const lab2 = { feed: 0.037, kill: 0.060, targetBand: 'coral' };
function seedCoral() {
  gsU.fill(1); gsV.fill(0);
  for (let y = 15; y < 25; y++) for (let x = 27; x < 37; x++) {
    gsU[y * GW + x] = 0.5; gsV[y * GW + x] = 0.25 + ((x + y) % 3) * 0.05;
  }
}
seedCoral();
function stepGrayScott() {
  const Du = 0.16, Dv = 0.08, F = lab2.feed, k = lab2.kill;
  for (let y = 1; y < GH - 1; y++) {
    for (let x = 1; x < GW - 1; x++) {
      const i = y * GW + x;
      const u = gsU[i], v = gsV[i];
      const lapU = gsU[i-1] + gsU[i+1] + gsU[i-GW] + gsU[i+GW] - 4 * u;
      const lapV = gsV[i-1] + gsV[i+1] + gsV[i-GW] + gsV[i+GW] - 4 * v;
      const uvv = u * v * v;
      gsU2[i] = Math.max(0, Math.min(1, u + (Du * lapU - uvv + F * (1 - u))));
      gsV2[i] = Math.max(0, Math.min(1, v + (Dv * lapV + uvv - (F + k) * v)));
    }
  }
  const tu = gsU; gsU = gsU2; gsU2 = tu;
  const tv = gsV; gsV = gsV2; gsV2 = tv;
}

// Lab 3: Voxel Fractions Quarry (12 blocks)
const lab3 = { selected: new Array(12).fill(false), targetNum: 3, targetDen: 4 };
lab3.selected[0] = lab3.selected[1] = lab3.selected[2] = true;

// Lab 4: Logic & Gear Contraptions
const lab4 = { inA: 1, inB: 0, gate: 'XOR', teeth1: 12, teeth2: 24, targetOut: 1 };

// Lab 5: Bilingual Acoustics & Reading
const LAB5_WORDS = [
  { en: 'Resonance: a vibrating wave amplifies at a matching frequency.', es: 'Resonancia: una onda vibrante crece con una frecuencia igual.', hz: 440 },
  { en: 'Amplitude: taller sound waves carry louder acoustic energy.', es: 'Amplitud: las ondas más altas llevan un sonido más fuerte.', hz: 330 },
  { en: 'Harmonic: whole-number multiples shape every musical tone.', es: 'Armónico: los múltiplos enteros dan timbre a cada nota musical.', hz: 528 }
];
const lab5 = { freq: 440, harm: 3, wordIdx: 0, lang: 'en' };

function syncGlickoHud() {
  const ch = targetChallengeDifficulty(learner.rating, learner.rd);
  document.getElementById('glickoBadge').textContent = 'Glicko-2 R=' + Math.round(learner.rating) + ' RD=' + Math.round(learner.rd) + ' P=' + ch.expectedP.toFixed(2);
  document.getElementById('glickoDetail').textContent = 'Item Rating=' + Math.round(ch.itemRating) + ' | Target P_win=' + ch.expectedP.toFixed(2) + ' | Sigma=' + learner.sigma.toFixed(3) + ' | Mastery ' + learner.wins + '/' + learner.attempts;
}

function renderLabControls() {
  const box = document.getElementById('controlsBox');
  const chBox = document.getElementById('challengePrompt');
  document.getElementById('labTitle').textContent = LABS[labIdx].name;
  box.innerHTML = '';

  if (labIdx === 0) {
    chBox.textContent = 'Challenge: Land the ballistic arc near target x=' + lab1.targetX + 'm (within 35m) & inspect pendulum period T = 2*pi*sqrt(L/g).';
    box.innerHTML =
      '<div class="ctrl-row"><span>Launch Angle: <b id="vAng">' + lab1.angle + '°</b></span><input id="rAng" type="range" min="15" max="75" value="' + lab1.angle + '"></div>' +
      '<div class="ctrl-row"><span>Speed (m/s): <b id="vVel">' + lab1.vel + '</b></span><input id="rVel" type="range" min="35" max="95" value="' + lab1.vel + '"></div>' +
      '<div class="ctrl-row"><span>Pendulum L (m): <b id="vLen">' + lab1.pendLen.toFixed(1) + '</b></span><input id="rLen" type="range" min="5" max="30" value="' + Math.round(lab1.pendLen * 10) + '"></div>';
    document.getElementById('rAng').oninput = (e) => { lab1.angle = Number(e.target.value); document.getElementById('vAng').textContent = lab1.angle + '°'; };
    document.getElementById('rVel').oninput = (e) => { lab1.vel = Number(e.target.value); document.getElementById('vVel').textContent = lab1.vel; };
    document.getElementById('rLen').oninput = (e) => { lab1.pendLen = Number(e.target.value) / 10; document.getElementById('vLen').textContent = lab1.pendLen.toFixed(1); };
  } else if (labIdx === 1) {
    chBox.textContent = 'Challenge: Tune Gray-Scott feed F (0.030-0.045) & kill k (0.056-0.064) to sustain living branching coral stripes!';
    box.innerHTML =
      '<div class="ctrl-row"><span>Feed F: <b id="vF">' + lab2.feed.toFixed(3) + '</b></span><input id="rF" type="range" min="15" max="65" value="' + Math.round(lab2.feed * 1000) + '"></div>' +
      '<div class="ctrl-row"><span>Kill k: <b id="vK">' + lab2.kill.toFixed(3) + '</b></span><input id="rK" type="range" min="45" max="72" value="' + Math.round(lab2.kill * 1000) + '"></div>' +
      '<button id="btnReseed">Reseed Coral Colony</button>';
    document.getElementById('rF').oninput = (e) => { lab2.feed = Number(e.target.value) / 1000; document.getElementById('vF').textContent = lab2.feed.toFixed(3); };
    document.getElementById('rK').oninput = (e) => { lab2.kill = Number(e.target.value) / 1000; document.getElementById('vK').textContent = lab2.kill.toFixed(3); };
    document.getElementById('btnReseed').onclick = seedCoral;
  } else if (labIdx === 2) {
    chBox.textContent = 'Challenge: Click voxels in the 12-block quarry so the lit fraction equals ' + lab3.targetNum + '/' + lab3.targetDen + '!';
    const cnt = lab3.selected.filter(Boolean).length;
    box.innerHTML = '<div class="mono">Carved Fraction: ' + cnt + ' / 12</div><button id="btnClearVox" style="margin-top:6px;">Reset Quarry</button>';
    document.getElementById('btnClearVox').onclick = () => { lab3.selected.fill(false); renderLabControls(); };
  } else if (labIdx === 3) {
    chBox.textContent = 'Challenge: Configure inputs A/B and logic gate so Output=' + lab4.targetOut + ' and gear ratio is 2:1!';
    box.innerHTML =
      '<div class="row"><button id="bA">Input A: ' + lab4.inA + '</button><button id="bB">Input B: ' + lab4.inB + '</button><button id="bGate">Gate: ' + lab4.gate + '</button></div>' +
      '<div class="ctrl-row"><span>Driven Gear Teeth: <b id="vT2">' + lab4.teeth2 + '</b></span><input id="rT2" type="range" min="12" max="36" step="6" value="' + lab4.teeth2 + '"></div>';
    document.getElementById('bA').onclick = () => { lab4.inA ^= 1; renderLabControls(); };
    document.getElementById('bB').onclick = () => { lab4.inB ^= 1; renderLabControls(); };
    document.getElementById('bGate').onclick = () => { const g = ['AND','OR','XOR','NOT']; lab4.gate = g[(g.indexOf(lab4.gate)+1)%g.length]; renderLabControls(); };
    document.getElementById('rT2').oninput = (e) => { lab4.teeth2 = Number(e.target.value); document.getElementById('vT2').textContent = lab4.teeth2; };
  } else {
    const w = LAB5_WORDS[lab5.wordIdx];
    chBox.textContent = 'Challenge: Match the target resonant tone (' + w.hz + ' Hz within 25 Hz) & read the bilingual acoustics card!';
    box.innerHTML =
      '<div class="ctrl-row"><span>Frequency: <b id="vHz">' + lab5.freq + ' Hz</b></span><input id="rHz" type="range" min="220" max="660" value="' + lab5.freq + '"></div>' +
      '<div class="ctrl-row"><span>Harmonics: <b id="vHm">' + lab5.harm + '</b></span><input id="rHm" type="range" min="1" max="5" value="' + lab5.harm + '"></div>' +
      '<div class="row"><button id="bTone" class="primary">Play Tone</button><button id="bLang5">Lang: ' + lab5.lang.toUpperCase() + '</button></div>' +
      '<div class="muted" style="margin-top:8px;">' + (lab5.lang === 'en' ? w.en : w.es) + '</div>';
    document.getElementById('rHz').oninput = (e) => { lab5.freq = Number(e.target.value); document.getElementById('vHz').textContent = lab5.freq + ' Hz'; };
    document.getElementById('rHm').oninput = (e) => { lab5.harm = Number(e.target.value); document.getElementById('vHm').textContent = lab5.harm; };
    document.getElementById('bLang5').onclick = () => { lab5.lang = lab5.lang === 'en' ? 'es' : 'en'; renderLabControls(); };
    document.getElementById('bTone').onclick = () => {
      if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (!audioCtx) return;
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      for (let h = 1; h <= lab5.harm; h++) {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.frequency.setValueAtTime(lab5.freq * h, now);
        g.gain.setValueAtTime(0.05 / h, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        o.connect(g); g.connect(audioCtx.destination); o.start(now); o.stop(now + 0.47);
      }
    };
  }
}

function evalLogic() {
  if (lab4.gate === 'AND') return lab4.inA & lab4.inB;
  if (lab4.gate === 'OR') return lab4.inA | lab4.inB;
  if (lab4.gate === 'XOR') return lab4.inA ^ lab4.inB;
  return lab4.inA ? 0 : 1;
}

document.getElementById('btnCheck').onclick = () => {
  let ok = false;
  if (labIdx === 0) {
    const rad = lab1.angle * Math.PI / 180;
    const range = (lab1.vel * lab1.vel * Math.sin(2 * rad)) / 9.81;
    ok = Math.abs(range - lab1.targetX) <= 35;
    if (ok) lab1.targetX = 240 + Math.floor((learner.attempts * 73) % 340);
  } else if (labIdx === 1) {
    ok = lab2.feed >= 0.030 && lab2.feed <= 0.045 && lab2.kill >= 0.056 && lab2.kill <= 0.064;
  } else if (labIdx === 2) {
    const cnt = lab3.selected.filter(Boolean).length;
    ok = cnt * lab3.targetDen === lab3.targetNum * 12;
    if (ok) {
      const pairs = [[1,2],[2,3],[3,4],[1,3],[5,6]];
      const nxt = pairs[(learner.wins + 1) % pairs.length];
      lab3.targetNum = nxt[0]; lab3.targetDen = nxt[1];
    }
  } else if (labIdx === 3) {
    ok = evalLogic() === lab4.targetOut && lab4.teeth2 === lab4.teeth1 * 2;
    if (ok) lab4.targetOut ^= 1;
  } else {
    const w = LAB5_WORDS[lab5.wordIdx];
    ok = Math.abs(lab5.freq - w.hz) <= 25;
    if (ok) lab5.wordIdx = (lab5.wordIdx + 1) % LAB5_WORDS.length;
  }
  updateGlicko2(ok);
  const fb = document.getElementById('feedbackBox');
  fb.style.color = ok ? '#34d399' : '#fbbf24';
  fb.textContent = ok ? 'Mastery verified! Glicko-2 scaled next challenge.' : 'Close! Adjust your parameters and test again.';
  renderLabControls();
};

cv.addEventListener('click', (e) => {
  if (labIdx !== 2) return;
  const r = cv.getBoundingClientRect();
  const x = (e.clientX - r.left) * cv.width / r.width;
  const y = (e.clientY - r.top) * cv.height / r.height;
  for (let i = 0; i < 12; i++) {
    const col = i % 4, row = Math.floor(i / 4);
    const bx = 160 + col * 110, by = 80 + row * 95;
    if (x >= bx && x <= bx + 90 && y >= by && y <= by + 75) {
      lab3.selected[i] = !lab3.selected[i];
      renderLabControls();
      break;
    }
  }
});

function buildTabs() {
  const tabs = document.getElementById('labTabs');
  tabs.innerHTML = '';
  LABS.forEach((l, i) => {
    const b = document.createElement('button');
    b.textContent = l.name;
    if (i === labIdx) b.className = 'active';
    b.onclick = () => { labIdx = i; buildTabs(); renderLabControls(); };
    tabs.appendChild(b);
  });
}

function drawLab(t) {
  const W = cv.width, H = cv.height;
  ctx.fillStyle = '#091022'; ctx.fillRect(0, 0, W, H);

  if (labIdx === 0) {
    // Projectile trajectory + Pendulum
    ctx.strokeStyle = '#334155'; ctx.beginPath(); ctx.moveTo(40, H - 50); ctx.lineTo(W - 30, H - 50); ctx.stroke();
    const rad = lab1.angle * Math.PI / 180;
    const vx = lab1.vel * Math.cos(rad), vy = lab1.vel * Math.sin(rad);
    const tFlight = (2 * vy) / 9.81;
    const range = vx * tFlight;
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3;
    ctx.beginPath();
    for (let s = 0; s <= 40; s++) {
      const ts = (s / 40) * tFlight;
      const px = 60 + vx * ts * 0.9;
      const py = (H - 50) - (vy * ts - 0.5 * 9.81 * ts * ts) * 0.9;
      s === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.stroke();
    // Target pad
    const tx = 60 + lab1.targetX * 0.9;
    ctx.fillStyle = '#fbbf24'; ctx.fillRect(tx - 18, H - 56, 36, 10);
    // Live Pendulum top-right
    const T = 2 * Math.PI * Math.sqrt(lab1.pendLen / 9.81);
    const theta = 0.52 * Math.cos((2 * Math.PI / T) * t);
    const ox = W - 135, oy = 48, plen = 55 + lab1.pendLen * 32;
    const bx = ox + Math.sin(theta) * plen, by = oy + Math.cos(theta) * plen;
    ctx.strokeStyle = '#a78bfa'; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(bx, by); ctx.stroke();
    ctx.fillStyle = '#a78bfa'; ctx.beginPath(); ctx.arc(bx, by, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 13px monospace';
    ctx.fillText('Range=' + range.toFixed(1) + 'm | Target=' + lab1.targetX + 'm | Pendulum T=' + T.toFixed(2) + 's', 22, 28);
  } else if (labIdx === 1) {
    for (let s = 0; s < 5; s++) stepGrayScott();
    const cw = W / GW, ch = H / GH;
    for (let y = 0; y < GH; y++) {
      for (let x = 0; x < GW; x++) {
        const v = gsV[y * GW + x];
        const r = Math.min(255, Math.floor(30 + v * 480));
        const g = Math.min(255, Math.floor(55 + v * 280));
        const b = Math.min(255, Math.floor(110 + (1 - v) * 110));
        ctx.fillStyle = 'rgb(' + r + ',' + g + ',' + b + ')';
        ctx.fillRect(x * cw, y * ch, cw + 1, ch + 1);
      }
    }
    ctx.fillStyle = 'rgba(8,14,28,0.72)'; ctx.fillRect(14, 12, 340, 24);
    ctx.fillStyle = '#fde68a'; ctx.font = 'bold 12px monospace';
    ctx.fillText('Gray-Scott Coral: F=' + lab2.feed.toFixed(3) + ' k=' + lab2.kill.toFixed(3), 22, 28);
  } else if (labIdx === 2) {
    for (let i = 0; i < 12; i++) {
      const col = i % 4, row = Math.floor(i / 4);
      const bx = 160 + col * 110, by = 80 + row * 95;
      const lit = lab3.selected[i];
      ctx.fillStyle = lit ? '#34d399' : '#1e293b';
      ctx.fillRect(bx, by, 90, 75);
      ctx.fillStyle = lit ? '#6ee7b7' : '#334155';
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + 14, by - 12); ctx.lineTo(bx + 104, by - 12); ctx.lineTo(bx + 90, by); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#94a3b8'; ctx.strokeRect(bx, by, 90, 75);
    }
    const cnt = lab3.selected.filter(Boolean).length;
    ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 15px monospace';
    ctx.fillText('Voxel Quarry: ' + cnt + '/12   Target: ' + lab3.targetNum + '/' + lab3.targetDen, 24, 34);
  } else if (labIdx === 3) {
    const out = evalLogic();
    const ratio = lab4.teeth2 / lab4.teeth1;
    const drawGear = (gx, gy, r, teeth, ang, col) => {
      ctx.save(); ctx.translate(gx, gy); ctx.rotate(ang);
      ctx.fillStyle = col;
      for (let i = 0; i < teeth; i++) {
        ctx.rotate((Math.PI * 2) / teeth);
        ctx.fillRect(r - 4, -5, 14, 10);
      }
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#091022'; ctx.beginPath(); ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    };
    const w1 = out ? t * 2.2 : 0;
    drawGear(340, 225, 58, lab4.teeth1, w1, '#38bdf8');
    drawGear(490, 225, 86, lab4.teeth2, -w1 / ratio, '#a78bfa');
    ctx.fillStyle = out ? '#34d399' : '#64748b';
    ctx.fillRect(80, 185, 130, 80);
    ctx.fillStyle = '#08101c'; ctx.font = 'bold 18px monospace';
    ctx.fillText(lab4.gate + '=' + out, 102, 232);
    ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 13px monospace';
    ctx.fillText('A=' + lab4.inA + ' B=' + lab4.inB + ' | Gear Ratio ' + ratio.toFixed(1) + ':1', 24, 32);
  } else {
    ctx.strokeStyle = '#a78bfa'; ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 20; x < W - 20; x++) {
      const ph = ((x - 20) / (W - 40)) * Math.PI * 2 * (lab5.freq / 110);
      let yv = 0;
      for (let h = 1; h <= lab5.harm; h++) yv += Math.sin(ph * h + t * 5 * h) / h;
      const py = H * 0.5 + yv * 82;
      x === 20 ? ctx.moveTo(x, py) : ctx.lineTo(x, py);
    }
    ctx.stroke();
    ctx.fillStyle = '#fde68a'; ctx.font = 'bold 14px monospace';
    ctx.fillText('Acoustic Wave: ' + lab5.freq + ' Hz | ' + lab5.harm + ' Harmonics', 24, 32);
  }
}

buildTabs();
renderLabControls();
syncGlickoHud();
function loop(now) {
  tSec = now * 0.001;
  drawLab(tSec);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
</script>
</body>
</html>`;
}

// ============================================================================
// 7. Launcher: 6-Wing Flagship Gallery (`index.html`)
// ============================================================================

function compileGalleryIndexHtml() {
  const cards = FLAGSHIPS_V3_MANIFEST.map((f, idx) => `
    <a class="wing-card" href="${f.file}" style="--accent:${f.accent};">
      <div class="row" style="justify-content:space-between;">
        <span class="pill">${f.wing}</span>
        <span class="muted mono">#0${idx + 1}</span>
      </div>
      <h2 style="margin:10px 0 6px;font-size:19px;color:#f8fafc;">${f.title}</h2>
      <div class="pill" style="margin-bottom:8px;">${f.badge}</div>
      <p class="muted" style="margin:0;line-height:1.45;">${f.summary}</p>
      <div style="margin-top:12px;font-weight:700;color:${f.accent};">Launch Production &rarr;</div>
    </a>
  `).join('\n');

  const epLinks = MINISERIES_3_EPISODES.map((ep) =>
    `<span class="pill mono">${ep.metastreamFile} + ${ep.vttFile}</span>`
  ).join(' ');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Wishsmith Flagships v3 — 6-Wing Multimedia Gallery</title>
<style>
${SHARED_BASE_CSS}
.gallery-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(330px,1fr));gap:14px;}
.wing-card{display:block;text-decoration:none;background:var(--panel);border:1px solid var(--border);border-radius:16px;padding:16px;transition:transform .12s,border-color .15s;}
.wing-card:hover{transform:translateY(-2px);border-color:var(--accent,#38bdf8);}
</style>
</head>
<body>
<div class="topbar" data-hud="true">
  <div class="brand">
    <span>Wishsmith Multimedia Commons — Flagships v3</span>
    <span class="pill">ALL 6 VERTICAL PRODUCTIONS</span>
  </div>
  <div class="row">
    <span class="pill">0 EXTERNAL URLS</span>
    <span class="pill">COPPA 0-SOCKET AIRGAP</span>
    <span class="pill">&lt; 96 KB EACH</span>
  </div>
</div>
<div class="wrap">
  <div class="card">
    <h1 style="margin:0 0 6px;font-size:24px;">6-Wing Flagship Vertical Gallery</h1>
    <p class="muted" style="margin:0;">Pure deterministic HTML5/WebGL2/Canvas productions built with zero external dependencies, zero network sockets, bilingual EN / LatAm ES tú support, and clean-room physics &amp; audio.</p>
    <canvas id="bannerCv" width="1200" height="72" style="margin-top:10px;height:72px;"></canvas>
  </div>
  <div class="gallery-grid">${cards}</div>
  <div class="card">
    <strong>Standalone Wing 3 Mini-Series Episode Artifacts (<code>episodes/</code>):</strong>
    <div class="row" style="margin-top:8px;">${epLinks}</div>
  </div>
</div>
<script>
const cv = document.getElementById('bannerCv');
const ctx = cv.getContext('2d');
const colors = ['#f59e0b','#fbbf24','#f472b6','#38bdf8','#34d399','#a78bfa'];
function draw(now) {
  const t = now * 0.001;
  ctx.fillStyle = '#090f20'; ctx.fillRect(0, 0, cv.width, cv.height);
  for (let i = 0; i < 6; i++) {
    ctx.strokeStyle = colors[i]; ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let x = 0; x <= cv.width; x += 24) {
      const y = 36 + Math.sin(x * 0.008 + t * (1.2 + i * 0.25) + i) * 20;
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
</script>
</body>
</html>`;
}

// ============================================================================
// Master Builder
// ============================================================================

export function buildAllSixVerticalFlagships({ outDir = FLAGSHIPS_V3_OUT_DIR } = {}) {
  const episodesDir = join(outDir, 'episodes');
  mkdirSync(outDir, { recursive: true });
  mkdirSync(episodesDir, { recursive: true });

  const builders = [
    { file: '01_book1_lantern_fox_bilingual.html', html: compileFlagship01Book1Html() },
    { file: '02_wishshow_party_120_edition.html', html: compileFlagship02WishShowHtml() },
    { file: '03_cartoon_miniseries_3ep_player.html', html: compileFlagship03CartoonPlayerHtml() },
    { file: '04_snapbrick_3sector_campaign.html', html: compileFlagship04SnapBrickHtml() },
    { file: '05_shiftmech_paleopark_full_sim.html', html: compileFlagship05ShiftMechPaleoHtml() },
    { file: '06_homeschool_5lab_stem_suite.html', html: compileFlagship06HomeschoolStemHtml() },
    { file: 'index.html', html: compileGalleryIndexHtml() },
  ];

  const htmlOutputs = [];
  for (const b of builders) {
    const outPath = join(outDir, b.file);
    writeFileSync(outPath, b.html, 'utf8');
    htmlOutputs.push({
      file: b.file,
      path: outPath,
      bytes: Buffer.byteLength(b.html, 'utf8'),
    });
  }

  const episodeOutputs = [];
  for (const ep of MINISERIES_3_EPISODES) {
    const metaJson = `${JSON.stringify(ep.metastream, null, 2)}\n`;
    const metaPath = join(episodesDir, ep.metastreamFile);
    const vttPath = join(episodesDir, ep.vttFile);
    writeFileSync(metaPath, metaJson, 'utf8');
    writeFileSync(vttPath, ep.vtt, 'utf8');
    episodeOutputs.push({
      id: ep.id,
      metastreamFile: ep.metastreamFile,
      metastreamPath: metaPath,
      metastreamBytes: Buffer.byteLength(metaJson, 'utf8'),
      vttFile: ep.vttFile,
      vttPath,
      vttBytes: Buffer.byteLength(ep.vtt, 'utf8'),
    });
  }

  return {
    ok: true,
    outDir,
    episodesDir,
    htmlOutputs,
    episodeOutputs,
    counts: {
      flagships: 6,
      htmlFiles: htmlOutputs.length,
      book1Pages: BOOK1_LANTERN_FOX_24P.page_count,
      wishshowPrompts: WISHSHOW_120_PROMPTS.length,
      episodes: episodeOutputs.length,
      paleoGenera: PALEOPARK_7_GENERA.length,
      stemLabs: HOMESCHOOL_5_LABS.length,
    },
  };
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  const res = buildAllSixVerticalFlagships();
  console.log('FLAGSHIPS_V3_BUILT_OK', JSON.stringify({
    outDir: res.outDir,
    counts: res.counts,
    htmlBytes: Object.fromEntries(res.htmlOutputs.map((h) => [h.file, h.bytes])),
    episodeBytes: Object.fromEntries(res.episodeOutputs.flatMap((e) => [[e.metastreamFile, e.metastreamBytes], [e.vttFile, e.vttBytes]])),
  }));
}
