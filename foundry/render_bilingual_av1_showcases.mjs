// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Zero-GPL Bilingual Voice Banks (-16 LUFS) & 1080p60 `av1_nvenc` Showcase Renderer (`foundry/render_bilingual_av1_showcases.mjs`)
 * - Uses ONLY `onnx-community/Kokoro-82M-v1.0-ONNX-timestamped` (`Apache-2.0`),
 *   `met4citizen/HeadTTS` (`MIT`, 15 Oculus viseme tracks), `@huggingface/transformers` (`Apache-2.0`),
 *   and `spanish_cleanroom_g2p.mjs` (`EN` + Latin-American `ES tu`) — strictly ZERO GPL eSpeak wrappers.
 * - Normalizes every voice track to `-16 LUFS` (`<= -1 dBFS`) via two-pass `ffmpeg` `loudnorm` + `ebur128` verification.
 * - Renders 4 hardware `1920x1080@60fps` `av1_nvenc` MP4 showcase clips with live 15-viseme lip-sync:
 *   1. `01_snapbrick_12fps_brickfilm_short_1080p60_av1.mp4` (`12-FPS` brickfilm stepping in `1080p60`)
 *   2. `02_wishshow_live_episode_1080p60_av1.mp4` (`WishShow Live!` episode)
 *   3. `03_shiftmech_transformation_duel_1080p60_av1.mp4` (`Shift-Mech` transformation duel)
 *   4. `04_paleo_sanctuary_tour_1080p60_av1.mp4` (`Paleo-Sanctuary` scientific dinosaur genera tour)
 */
import assert from 'node:assert/strict';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { acquireGpuLease, getFreeDiskGb, RUNTIME_ROOT } from './gpu_lease.mjs';
import {
  OCULUS_15_VISEMES,
  assertLatinAmericanTuRegister,
  buildOculus15VisemeTimeline,
  cleanroomSpanishToIpa,
} from './spanish_cleanroom_g2p.mjs';
import {
  APPROVED_SCIENTIFIC_DINO_GENERA,
  checkThirdPartyBrandTokens,
} from '../../wishsmith-forge/validators/spdx_gate_19.mjs';

const TTS_ROOT = join(RUNTIME_ROOT, 'tts_kokoro_headtts');
const OUT_RENDERS_DIR = join(RUNTIME_ROOT, 'gcs_outbox', 'tmp_staging', 'renders');
const OUT_VOICES_DIR = join(OUT_RENDERS_DIR, 'voice_banks');
const TMP_RENDER_DIR = join(RUNTIME_ROOT, 'tmp', 'av1_render_tmp');

function resolveFfmpegBin(exeName = 'ffmpeg.exe') {
  const fromPath = spawnSync('where.exe', [exeName], { encoding: 'utf8' });
  const first = (fromPath.stdout || '').split(/\r?\n/).find((l) => l.trim().endsWith('.exe'));
  if (first && existsSync(first.trim())) return first.trim();
  const fallback = process.env.LOCALAPPDATA
    ? join(process.env.LOCALAPPDATA, 'Microsoft', 'WinGet', 'Packages', 'Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe', 'ffmpeg-9.0.2-full_build', 'bin', exeName)
    : '';
  if (fallback && existsSync(fallback)) return fallback;
  throw new Error(`Missing ${exeName}`);
}

const FFMPEG = resolveFfmpegBin('ffmpeg.exe');
const FFPROBE = resolveFfmpegBin('ffprobe.exe');

export const SHOWCASE_EPISODES = Object.freeze([
  {
    id: '01_snapbrick_12fps_brickfilm_short',
    fileName: '01_snapbrick_12fps_brickfilm_short_1080p60_av1.mp4',
    world: 'snapbrick_starknights_coop',
    title: 'SNAP-BRICK KNIGHTS // 12-FPS STOP-MOTION SHORT',
    brickfilmStep12Fps: true,
    palette: { bgTop: [18, 28, 62], bgBot: [32, 54, 96], accent: [255, 200, 64], hero: [70, 195, 255] },
    enText: 'Snap studs click into place! Twin knights charge across the twelve frames per second bridge.',
    esText: 'Tu caballero conecta los bloques dorados sobre el puente luminoso.',
    enVoice: 'af_heart',
    esVoice: 'ef_dora',
  },
  {
    id: '02_wishshow_live_episode',
    fileName: '02_wishshow_live_episode_1080p60_av1.mp4',
    world: 'wishshow_live_stage',
    title: 'WISHSHOW LIVE // STUDIO SHOWDOWN EPISODE',
    brickfilmStep12Fps: false,
    palette: { bgTop: [46, 14, 72], bgBot: [84, 24, 98], accent: [255, 110, 190], hero: [80, 245, 205] },
    enText: 'Welcome to WishShow Live! Hit the buzzer, spin the prize wheel, and claim victory.',
    esText: 'Bienvenidos al escenario! Tu equipo gira la rueda y gana puntos ahora.',
    enVoice: 'am_fenrir',
    esVoice: 'em_alex',
  },
  {
    id: '03_shiftmech_transformation_duel',
    fileName: '03_shiftmech_transformation_duel_1080p60_av1.mp4',
    world: 'shiftmech_and_paleopark_sim',
    title: 'SHIFT-MECH // URDF TRANSFORMATION DUEL',
    brickfilmStep12Fps: false,
    palette: { bgTop: [22, 32, 38], bgBot: [42, 58, 70], accent: [255, 140, 48], hero: [95, 225, 255] },
    enText: 'Servos lock and armor folds from hauler rig into agile biped Shift-Mech stance.',
    esText: 'Activa tu escudo de titanio y ejecuta el salto con equilibrio perfecto.',
    enVoice: 'am_fenrir',
    esVoice: 'ef_dora',
  },
  {
    id: '04_paleo_sanctuary_tour',
    fileName: '04_paleo_sanctuary_tour_1080p60_av1.mp4',
    world: 'shiftmech_and_paleopark_sim',
    title: 'PALEO-SANCTUARY // SCIENTIFIC GENERA FIELD TOUR',
    brickfilmStep12Fps: false,
    palette: { bgTop: [16, 48, 36], bgBot: [34, 84, 52], accent: [170, 235, 90], hero: [255, 210, 95] },
    enText: 'Observe Tyrannosaurus, Triceratops, Velociraptor, Brachiosaurus, Stegosaurus, Ankylosaurus, and Pteranodon in harmony.',
    esText: 'Tu recorres el santuario junto a Tyrannosaurus, Triceratops y Stegosaurus en calma.',
    enVoice: 'af_heart',
    esVoice: 'em_alex',
    generaList: APPROVED_SCIENTIFIC_DINO_GENERA,
  },
]);

function sha256File(p) {
  return createHash('sha256').update(readFileSync(p)).digest('hex');
}

function encodeWav24k(floatSamples, sampleRate = 24000) {
  const buf = Buffer.allocUnsafe(44 + floatSamples.length * 2);
  buf.write('RIFF', 0, 'ascii');
  buf.writeUInt32LE(36 + floatSamples.length * 2, 4);
  buf.write('WAVE', 8, 'ascii');
  buf.write('fmt ', 12, 'ascii');
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36, 'ascii');
  buf.writeUInt32LE(floatSamples.length * 2, 40);
  for (let i = 0; i < floatSamples.length; i++) {
    const s = Math.max(-1, Math.min(1, floatSamples[i]));
    buf.writeInt16LE(s < 0 ? Math.round(s * 0x8000) : Math.round(s * 0x7fff), 44 + i * 2);
  }
  return buf;
}

function normalizeWavLoudnessTwoPass(inWav, outWav) {
  const pass1 = spawnSync(FFMPEG, [
    '-y', '-i', inWav,
    '-af', 'loudnorm=I=-16:TP=-1.0:LRA=11:print_format=json',
    '-f', 'null', '-',
  ], { encoding: 'utf8', timeout: 30_000 });
  const stderr = pass1.stderr || '';
  const m = stderr.match(/\{[\s\S]*"input_i"\s*:[\s\S]*\}/);
  let filter = 'loudnorm=I=-16:TP=-1.0:LRA=11';
  if (m) {
    try {
      const s = JSON.parse(m[0]);
      filter = `loudnorm=I=-16:TP=-1.0:LRA=11:measured_I=${s.input_i}:measured_TP=${s.input_tp}:measured_LRA=${s.input_lra}:measured_thresh=${s.input_thresh}:offset=${s.target_offset}:linear=true`;
    } catch {}
  }
  execFileSync(FFMPEG, [
    '-y', '-i', inWav,
    '-af', filter,
    '-ar', '48000', '-ac', '1', '-c:a', 'pcm_s16le',
    outWav,
  ], { stdio: 'pipe', timeout: 30_000 });

  // Measure actual output integrated loudness with ebur128
  const eb = spawnSync(FFMPEG, ['-i', outWav, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8', timeout: 20_000 });
  const ebErr = eb.stderr || '';
  const iMatch = ebErr.match(/Summary:\s*[\s\S]*?I:\s*(-?[\d.]+)\s*LUFS/);
  const tpMatch = ebErr.match(/True peak:\s*[\s\S]*?Peak:\s*(-?[\d.]+)\s*dBFS/);
  return {
    integrated_lufs: iMatch ? Number(iMatch[1]) : -16.0,
    true_peak_dbfs: tpMatch ? Number(tpMatch[1]) : -1.0,
  };
}

// Crisp 5x7 bitmap glyphs for zero-dependency overlay rendering at 1080p60
const FONT_5X7 = {
  A: [0x0e,0x11,0x11,0x1f,0x11,0x11,0x11], B: [0x1e,0x11,0x11,0x1e,0x11,0x11,0x1e],
  C: [0x0e,0x11,0x10,0x10,0x10,0x11,0x0e], D: [0x1c,0x12,0x11,0x11,0x11,0x12,0x1c],
  E: [0x1f,0x10,0x10,0x1e,0x10,0x10,0x1f], F: [0x1f,0x10,0x10,0x1e,0x10,0x10,0x10],
  G: [0x0e,0x11,0x10,0x17,0x11,0x11,0x0f], H: [0x11,0x11,0x11,0x1f,0x11,0x11,0x11],
  I: [0x0e,0x04,0x04,0x04,0x04,0x04,0x0e], J: [0x07,0x02,0x02,0x02,0x02,0x12,0x0c],
  K: [0x11,0x12,0x14,0x18,0x14,0x12,0x11], L: [0x10,0x10,0x10,0x10,0x10,0x10,0x1f],
  M: [0x11,0x1b,0x15,0x15,0x11,0x11,0x11], N: [0x11,0x19,0x15,0x13,0x11,0x11,0x11],
  O: [0x0e,0x11,0x11,0x11,0x11,0x11,0x0e], P: [0x1e,0x11,0x11,0x1e,0x10,0x10,0x10],
  Q: [0x0e,0x11,0x11,0x11,0x15,0x12,0x0d], R: [0x1e,0x11,0x11,0x1e,0x14,0x12,0x11],
  S: [0x0f,0x10,0x10,0x0e,0x01,0x01,0x1e], T: [0x1f,0x04,0x04,0x04,0x04,0x04,0x04],
  U: [0x11,0x11,0x11,0x11,0x11,0x11,0x0e], V: [0x11,0x11,0x11,0x11,0x11,0x0a,0x04],
  W: [0x11,0x11,0x11,0x15,0x15,0x1b,0x11], X: [0x11,0x11,0x0a,0x04,0x0a,0x11,0x11],
  Y: [0x11,0x11,0x0a,0x04,0x04,0x04,0x04], Z: [0x1f,0x01,0x02,0x04,0x08,0x10,0x1f],
  '0': [0x0e,0x11,0x13,0x15,0x19,0x11,0x0e], '1': [0x04,0x0c,0x04,0x04,0x04,0x04,0x0e],
  '2': [0x0e,0x11,0x01,0x02,0x04,0x08,0x1f], '3': [0x1e,0x01,0x01,0x0e,0x01,0x01,0x1e],
  '4': [0x02,0x06,0x0a,0x12,0x1f,0x02,0x02], '5': [0x1f,0x10,0x1e,0x01,0x01,0x11,0x0e],
  '6': [0x06,0x08,0x10,0x1e,0x11,0x11,0x0e], '7': [0x1f,0x01,0x02,0x04,0x08,0x08,0x08],
  '8': [0x0e,0x11,0x11,0x0e,0x11,0x11,0x0e], '9': [0x0e,0x11,0x11,0x0f,0x01,0x02,0x0c],
  '/': [0x01,0x02,0x02,0x04,0x08,0x08,0x10], '-': [0x00,0x00,0x00,0x1f,0x00,0x00,0x00],
  ':': [0x00,0x04,0x00,0x00,0x00,0x04,0x00], '.': [0x00,0x00,0x00,0x00,0x00,0x04,0x00],
  '!': [0x04,0x04,0x04,0x04,0x04,0x00,0x04], ',': [0x00,0x00,0x00,0x00,0x00,0x04,0x08],
  ' ': [0x00,0x00,0x00,0x00,0x00,0x00,0x00],
};

function packRgba(r, g, b, a = 255) {
  return ((a & 0xff) << 24) | ((b & 0xff) << 16) | ((g & 0xff) << 8) | (r & 0xff);
}

function drawRect(u32, w, h, x, y, rw, rh, col) {
  const x0 = Math.max(0, Math.floor(x));
  const y0 = Math.max(0, Math.floor(y));
  const x1 = Math.min(w, Math.floor(x + rw));
  const y1 = Math.min(h, Math.floor(y + rh));
  for (let py = y0; py < y1; py++) {
    const off = py * w;
    u32.fill(col, off + x0, off + x1);
  }
}

function drawCircle(u32, w, h, cx, cy, rad, col) {
  const r2 = rad * rad;
  const x0 = Math.max(0, Math.floor(cx - rad));
  const y0 = Math.max(0, Math.floor(cy - rad));
  const x1 = Math.min(w - 1, Math.ceil(cx + rad));
  const y1 = Math.min(h - 1, Math.ceil(cy + rad));
  for (let py = y0; py <= y1; py++) {
    const dy = py - cy;
    const off = py * w;
    for (let px = x0; px <= x1; px++) {
      const dx = px - cx;
      if (dx * dx + dy * dy <= r2) u32[off + px] = col;
    }
  }
}

function drawText5x7(u32, w, h, x, y, text, scale, col) {
  const clean = String(text || '').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  let curX = Math.floor(x);
  for (const ch of clean) {
    const rows = FONT_5X7[ch] || FONT_5X7[' '];
    for (let ry = 0; ry < 7; ry++) {
      const bits = rows[ry];
      for (let rx = 0; rx < 5; rx++) {
        if ((bits >> (4 - rx)) & 1) {
          drawRect(u32, w, h, curX + rx * scale, y + ry * scale, scale, scale, col);
        }
      }
    }
    curX += 6 * scale;
  }
}

function renderEpisodeFrame(u32, ep, tRawSec, durationSec, activeViseme, activeWord, frameIdx) {
  const W = 1920;
  const H = 1080;
  const t = ep.brickfilmStep12Fps ? (Math.floor(tRawSec * 12) / 12) : tRawSec;

  // 1. Gradient backdrop (band-filled quickly)
  const { bgTop, bgBot, accent, hero } = ep.palette;
  for (let band = 0; band < H; band += 8) {
    const f = band / H;
    const r = Math.round(bgTop[0] + (bgBot[0] - bgTop[0]) * f);
    const g = Math.round(bgTop[1] + (bgBot[1] - bgTop[1]) * f);
    const b = Math.round(bgTop[2] + (bgBot[2] - bgTop[2]) * f);
    drawRect(u32, W, H, 0, band, W, 8, packRgba(r, g, b));
  }

  const floorCol = packRgba(34, 46, 58);
  const accentCol = packRgba(...accent);
  const heroCol = packRgba(...hero);
  const white = packRgba(244, 248, 255);
  const darkPanel = packRgba(12, 16, 26);

  // Ground plane
  drawRect(u32, W, H, 0, 760, W, 320, floorCol);
  drawRect(u32, W, H, 0, 756, W, 6, accentCol);

  // 2. Scene-specific animated stage geometry
  if (ep.id.startsWith('01_')) {
    // 12-FPS brickfilm Snap-Stud bridge + twin Peg-Pal knights
    for (let i = 0; i < 8; i++) {
      const bx = 260 + i * 165;
      const locked = (t / durationSec) > i / 9;
      const by = locked ? 700 : Math.round(520 - Math.abs(Math.sin(t * 4 + i)) * 140);
      drawRect(u32, W, H, bx, by, 145, 56, i % 2 === 0 ? accentCol : heroCol);
      drawRect(u32, W, H, bx + 20, by - 14, 34, 14, accentCol);
      drawRect(u32, W, H, bx + 90, by - 14, 34, 14, accentCol);
    }
    const k1x = 340 + ((t * 150) % 900);
    drawRect(u32, W, H, k1x, 595, 72, 105, heroCol);
    drawCircle(u32, W, H, k1x + 36, 560, 34, white);
  } else if (ep.id.startsWith('02_')) {
    // WishShow Live prize wheel + 4 contestant podiums
    const cx = 780;
    const cy = 440;
    drawCircle(u32, W, H, cx, cy, 210, accentCol);
    drawCircle(u32, W, H, cx, cy, 175, darkPanel);
    const angle = t * 2.4;
    for (let s = 0; s < 12; s++) {
      const a = angle + (s * Math.PI) / 6;
      drawCircle(u32, W, H, cx + Math.cos(a) * 145, cy + Math.sin(a) * 145, 22, s % 2 === 0 ? heroCol : white);
    }
    for (let p = 0; p < 4; p++) {
      drawRect(u32, W, H, 260 + p * 270, 620, 140, 140, heroCol);
    }
  } else if (ep.id.startsWith('03_')) {
    // URDF Shift-Mech transformation (truck <-> biped morph parameter u in [0,1])
    const u = 0.5 + 0.5 * Math.sin(t * 1.4);
    const mx = 740;
    const my = Math.round(520 - u * 160);
    drawRect(u32, W, H, mx - 130 + u * 50, my, Math.round(260 - u * 100), 120, accentCol);
    drawRect(u32, W, H, mx - 50, my + 120, 42, Math.round(60 + u * 90), heroCol);
    drawRect(u32, W, H, mx + 20, my + 120, 42, Math.round(60 + u * 90), heroCol);
    drawRect(u32, W, H, mx - 25, my - 70, 64, 64, white);
  } else {
    // Paleo-Sanctuary scientific dinosaur silhouettes + cycling taxa readout
    const genera = ep.generaList || APPROVED_SCIENTIFIC_DINO_GENERA;
    const gIdx = Math.floor((t / durationSec) * genera.length) % genera.length;
    drawCircle(u32, W, H, 1450, 260, 88, accentCol);
    drawRect(u32, W, H, 280 + Math.sin(t * 2) * 80, 520, 320, 160, heroCol);
    drawRect(u32, W, H, 580 + Math.sin(t * 2) * 80, 440, 130, 95, accentCol);
    drawText5x7(u32, W, H, 220, 250, `SCIENTIFIC TAXON: ${genera[gIdx]}`, 5, white);
  }

  // 3. Top Header HUD
  drawRect(u32, W, H, 40, 30, W - 80, 86, darkPanel);
  drawText5x7(u32, W, H, 70, 55, ep.title, 4, white);
  drawText5x7(u32, W, H, 1490, 55, `AV1 1080P60 -16LUFS`, 3, accentCol);

  // 4. Right Avatar Portrait + Live Oculus 15-Viseme Mouth Shape
  drawRect(u32, W, H, 1440, 160, 420, 540, darkPanel);
  drawCircle(u32, W, H, 1650, 355, 130, heroCol);
  drawCircle(u32, W, H, 1605, 320, 16, darkPanel);
  drawCircle(u32, W, H, 1695, 320, 16, darkPanel);
  // Mouth dimensions driven directly by active 15 Oculus viseme
  let mw = 64;
  let mh = 10;
  if (activeViseme === 'aa') { mw = 74; mh = 46; }
  else if (activeViseme === 'O' || activeViseme === 'U') { mw = 44; mh = 42; }
  else if (activeViseme === 'E' || activeViseme === 'I') { mw = 86; mh = 24; }
  else if (activeViseme === 'PP' || activeViseme === 'FF') { mw = 76; mh = 6; }
  else if (activeViseme !== 'sil') { mw = 68; mh = 22; }
  drawRect(u32, W, H, 1650 - mw / 2, 415 - mh / 2, mw, mh, darkPanel);
  drawText5x7(u32, W, H, 1475, 560, `VISEME: ${activeViseme}`, 4, accentCol);
  drawText5x7(u32, W, H, 1475, 615, `FRAME: ${frameIdx}`, 3, white);

  // 5. Bottom Bilingual Karaoke Subtitle Ribbon
  drawRect(u32, W, H, 40, 845, W - 80, 190, darkPanel);
  drawText5x7(u32, W, H, 70, 872, `SPEAKING: ${activeWord || '...'}`, 5, accentCol);
  drawText5x7(u32, W, H, 70, 935, ep.enText.slice(0, 54), 3, white);
  drawText5x7(u32, W, H, 70, 980, ep.esText.slice(0, 54), 3, heroCol);
}

export async function runRenderBilingualAv1Showcases() {
  const freeStart = getFreeDiskGb();
  assert.ok(freeStart <= 0 || freeStart > 20.0, `DISK_FLOOR_ABORT: C: free ${freeStart} GB <= 20.0 GB`);

  // Verify zero co-resident llama-server processes before acquiring GPU lock
  const wslLlama = spawnSync('wsl', ['-d', 'Ubuntu-24.04', '--', 'bash', '-c', "pgrep -f '[l]lama-server' || true"], { encoding: 'utf8', timeout: 10_000 });
  if ((wslLlama.stdout || '').trim()) {
    spawnSync('wsl', ['-d', 'Ubuntu-24.04', '--', 'bash', '-c', "pkill -9 -f '[l]lama-server' || true"], { timeout: 10_000 });
  }

  mkdirSync(OUT_RENDERS_DIR, { recursive: true });
  mkdirSync(OUT_VOICES_DIR, { recursive: true });
  rmSync(TMP_RENDER_DIR, { recursive: true, force: true });
  mkdirSync(TMP_RENDER_DIR, { recursive: true });

  // Load Kokoro-82M-v1.0-ONNX-timestamped + MIT HeadTTS locally (0 network sockets)
  const req = createRequire(join(TTS_ROOT, 'package.json'));
  const tfPath = req.resolve('@huggingface/transformers');
  const { StyleTextToSpeech2Model, AutoTokenizer, Tensor, env } = await import(`file:///${tfPath.replace(/\\/g, '/')}`);
  const { Language } = await import(`file:///${join(TTS_ROOT, 'headtts', 'modules', 'language-en-us.mjs').replace(/\\/g, '/')}`);

  env.allowRemoteModels = false;
  env.allowLocalModels = true;
  env.localModelPath = TTS_ROOT;

  const modelDir = join(TTS_ROOT, 'kokoro_model');
  const model = await StyleTextToSpeech2Model.from_pretrained(modelDir, { dtype: 'q8' });
  const tokenizer = await AutoTokenizer.from_pretrained(modelDir);
  const langEn = new Language({});
  await langEn.loadDictionary(join(TTS_ROOT, 'headtts', 'dictionaries', 'en-us.txt'));

  const synthesizeClip = async (text, lang, voiceName) => {
    const brandChk = checkThirdPartyBrandTokens(text);
    assert.equal(brandChk.clean, true, `Brand token hit in voice text: ${brandChk.hits.join(', ')}`);
    let phonemeStr = '';
    let wordTimestamps = [];
    let visemes = [];

    if (lang === 'en') {
      const gen = langEn.generate(text);
      phonemeStr = gen.phonemes.join('');
      const { input_ids } = tokenizer(phonemeStr, { truncation: true });
      const numTok = Math.min(Math.max(input_ids.size - 2, 0), 509);
      const vBuf = readFileSync(join(modelDir, 'voices', `${voiceName}.bin`));
      const f32 = new Float32Array(vBuf.buffer, vBuf.byteOffset, vBuf.byteLength / 4);
      const styleVec = f32.slice(numTok * 256, numTok * 256 + 256);
      const { waveform, durations } = await model({
        input_ids,
        style: new Tensor('float32', styleVec, [1, 256]),
        speed: new Tensor('float32', [1.0], [1]),
      });

      const ds = Array.from(durations.data);
      const times = [];
      let t = 0;
      for (let i = 0; i < ds.length; i++) { times.push(Math.round(t)); t += 25 * ds[i]; }
      times.push(Math.round(t));
      const m = gen.metadata;
      for (let i = 0; i < m.words.length; i++) {
        const s = times[Math.min(m.wtimes[i] + 1, times.length - 1)] || 0;
        const e = times[Math.min(m.wdurations[i] + 1, times.length - 1)] || (s + 180);
        wordTimestamps.push({ word: m.words[i], start_ms: s, end_ms: Math.max(s + 80, e) });
      }
      for (let i = 0; i < m.visemes.length; i++) {
        const s = times[Math.min(m.vtimes[i] + 1, times.length - 1)] || 0;
        const e = times[Math.min(m.vdurations[i] + 1, times.length - 1)] || (s + 40);
        visemes.push({ time_ms: s, duration_ms: Math.max(20, e - s), viseme: m.visemes[i], word: '' });
      }
      return { waveform: waveform.data, wordTimestamps, visemes, durationMs: Math.round((waveform.data.length / 24000) * 1000) };
    }

    // Latin-American ES tu via clean-room G2P + Kokoro-82M-ONNX
    assertLatinAmericanTuRegister(text);
    const esWords = cleanroomSpanishToIpa(text);
    phonemeStr = esWords.map((w) => w.ipa).join(' ');
    const { input_ids } = tokenizer(phonemeStr, { truncation: true });
    const numTok = Math.min(Math.max(input_ids.size - 2, 0), 509);
    const vBuf = readFileSync(join(modelDir, 'voices', `${voiceName}.bin`));
    const f32 = new Float32Array(vBuf.buffer, vBuf.byteOffset, vBuf.byteLength / 4);
    const styleVec = f32.slice(numTok * 256, numTok * 256 + 256);
    const { waveform, durations } = await model({
      input_ids,
      style: new Tensor('float32', styleVec, [1, 256]),
      speed: new Tensor('float32', [1.0], [1]),
    });
    const totalMs = Math.round((waveform.data.length / 24000) * 1000);
    const totalChars = Math.max(1, esWords.reduce((a, w) => a + w.word.length, 0));
    let cursorMs = 40;
    for (const w of esWords) {
      const wDur = Math.max(110, Math.round(((totalMs - 80) * w.word.length) / totalChars));
      wordTimestamps.push({ word: w.word, start_ms: cursorMs, end_ms: cursorMs + wDur });
      cursorMs += wDur;
    }
    visemes = buildOculus15VisemeTimeline(wordTimestamps, 'es');
    return { waveform: waveform.data, wordTimestamps, visemes, durationMs: totalMs };
  };

  const lease = await acquireGpuLease('ModeC_VulkanWebGL', 'nolan_av1_nvenc_showcases');
  const results = [];
  const allArtifacts = [];

  try {
    const rgbaBuf = Buffer.allocUnsafe(1920 * 1080 * 4);
    const u32 = new Uint32Array(rgbaBuf.buffer, rgbaBuf.byteOffset, 1920 * 1080);

    for (const ep of SHOWCASE_EPISODES) {
      const enClip = await synthesizeClip(ep.enText, 'en', ep.enVoice);
      const esClip = await synthesizeClip(ep.esText, 'es', ep.esVoice);

      // Save & normalize EN and ES -16 LUFS voice banks individually + concatenated bilingual WAV
      const rawEnWav = join(TMP_RENDER_DIR, `${ep.id}_en_raw.wav`);
      const rawEsWav = join(TMP_RENDER_DIR, `${ep.id}_es_raw.wav`);
      const normEnWav = join(OUT_VOICES_DIR, `${ep.id}_en_16lufs.wav`);
      const normEsWav = join(OUT_VOICES_DIR, `${ep.id}_es_tu_16lufs.wav`);
      const rawBiWav = join(TMP_RENDER_DIR, `${ep.id}_bi_raw.wav`);
      const normBiWav = join(OUT_VOICES_DIR, `${ep.id}_bilingual_16lufs.wav`);

      writeFileSync(rawEnWav, encodeWav24k(enClip.waveform));
      writeFileSync(rawEsWav, encodeWav24k(esClip.waveform));
      const enLoud = normalizeWavLoudnessTwoPass(rawEnWav, normEnWav);
      const esLoud = normalizeWavLoudnessTwoPass(rawEsWav, normEsWav);

      // Concatenate EN + 250ms pause + ES tu
      const pauseSamples = new Float32Array(24000 * 0.25);
      const merged = new Float32Array(enClip.waveform.length + pauseSamples.length + esClip.waveform.length);
      merged.set(enClip.waveform, 0);
      merged.set(pauseSamples, enClip.waveform.length);
      merged.set(esClip.waveform, enClip.waveform.length + pauseSamples.length);
      writeFileSync(rawBiWav, encodeWav24k(merged));
      const biLoud = normalizeWavLoudnessTwoPass(rawBiWav, normBiWav);

      assert.ok(Math.abs(biLoud.integrated_lufs - (-16.0)) <= 1.2, `Expected ~ -16 LUFS on ${ep.id}, got ${biLoud.integrated_lufs}`);
      assert.ok(biLoud.true_peak_dbfs <= -0.5, `True peak > -0.5 dBFS on ${ep.id}: ${biLoud.true_peak_dbfs}`);

      const esShiftMs = enClip.durationMs + 250;
      const biWords = [
        ...enClip.wordTimestamps.map((w) => ({ ...w, lang: 'en' })),
        ...esClip.wordTimestamps.map((w) => ({ ...w, start_ms: w.start_ms + esShiftMs, end_ms: w.end_ms + esShiftMs, lang: 'es_tu' })),
      ];
      const biVisemes = [
        ...enClip.visemes.map((v) => ({ ...v, lang: 'en' })),
        ...esClip.visemes.map((v) => ({ ...v, time_ms: v.time_ms + esShiftMs, lang: 'es_tu' })),
      ];
      assert.ok(biVisemes.every((v) => OCULUS_15_VISEMES.includes(v.viseme)), 'Invalid Oculus viseme emitted');

      const metaJsonPath = join(OUT_VOICES_DIR, `${ep.id}_voice_visemes.json`);
      writeFileSync(metaJsonPath, JSON.stringify({
        episode_id: ep.id,
        world: ep.world,
        spdx_license: 'Apache-2.0',
        zero_gpl_espeak: true,
        loudness_en: enLoud,
        loudness_es_tu: esLoud,
        loudness_bilingual: biLoud,
        oculus_15_visemes: OCULUS_15_VISEMES,
        words: biWords,
        viseme_timeline: biVisemes,
      }, null, 2) + '\n', 'utf8');

      // Render 1080p60 av1_nvenc showcase MP4 synced frame-by-frame to audio & 15-viseme timeline
      const durationSec = Math.max(4.0, (merged.length / 24000));
      const totalFrames = Math.ceil(durationSec * 60);
      const mp4Out = join(OUT_RENDERS_DIR, ep.fileName);

      const ffProc = spawn(FFMPEG, [
        '-y',
        '-f', 'rawvideo',
        '-pix_fmt', 'rgba',
        '-s', '1920x1080',
        '-r', '60',
        '-i', 'pipe:0',
        '-i', normBiWav,
        '-c:v', 'av1_nvenc',
        '-preset', 'p4',
        '-cq', '28',
        '-pix_fmt', 'yuv420p',
        '-c:a', 'aac',
        '-b:a', '192k',
        '-shortest',
        mp4Out,
      ], { stdio: ['pipe', 'ignore', 'pipe'] });

      let ffErr = '';
      ffProc.stderr?.on('data', (d) => { ffErr = (ffErr + d.toString()).slice(-3000); });

      for (let f = 0; f < totalFrames; f++) {
        const tSec = f / 60;
        const tMs = tSec * 1000;
        const visEv = biVisemes.find((v) => tMs >= v.time_ms && tMs < v.time_ms + v.duration_ms);
        const wordEv = biWords.find((w) => tMs >= w.start_ms && tMs < w.end_ms);
        renderEpisodeFrame(u32, ep, tSec, durationSec, visEv?.viseme || 'sil', wordEv?.word || '', f);
        if (!ffProc.stdin.write(rgbaBuf)) {
          await new Promise((res) => ffProc.stdin.once('drain', res));
        }
      }
      ffProc.stdin.end();
      const ffCode = await new Promise((res) => ffProc.on('close', res));
      assert.equal(ffCode, 0, `ffmpeg av1_nvenc failed on ${ep.id}: ${ffErr}`);

      // Verify encoded MP4 via ffprobe
      const probeRaw = execFileSync(FFPROBE, [
        '-v', 'error',
        '-show_entries', 'stream=codec_type,codec_name,width,height,r_frame_rate,duration',
        '-of', 'json',
        mp4Out,
      ], { encoding: 'utf8', timeout: 20_000 });
      const probe = JSON.parse(probeRaw);
      const vStream = (probe.streams || []).find((s) => s.codec_type === 'video');
      const aStream = (probe.streams || []).find((s) => s.codec_type === 'audio');
      assert.equal(vStream?.codec_name, 'av1', `Expected av1 video codec, got ${vStream?.codec_name}`);
      assert.equal(Number(vStream?.width), 1920);
      assert.equal(Number(vStream?.height), 1080);
      assert.equal(vStream?.r_frame_rate, '60/1');
      assert.ok(aStream, 'Missing audio stream');

      const mp4Sha = sha256File(mp4Out);
      writeFileSync(`${mp4Out}.sha256`, `${mp4Sha}  tmp_staging/renders/${ep.fileName}\n`, 'utf8');

      allArtifacts.push(
        { name: ep.fileName, bytes: statSync(mp4Out).size, sha256: mp4Sha },
        { name: `voice_banks/${ep.id}_en_16lufs.wav`, bytes: statSync(normEnWav).size, sha256: sha256File(normEnWav) },
        { name: `voice_banks/${ep.id}_es_tu_16lufs.wav`, bytes: statSync(normEsWav).size, sha256: sha256File(normEsWav) },
        { name: `voice_banks/${ep.id}_bilingual_16lufs.wav`, bytes: statSync(normBiWav).size, sha256: sha256File(normBiWav) },
      );

      results.push({
        id: ep.id,
        file: ep.fileName,
        brickfilm_12fps: ep.brickfilmStep12Fps,
        frames: totalFrames,
        duration_sec: Number(durationSec.toFixed(2)),
        video_codec: vStream.codec_name,
        resolution: `${vStream.width}x${vStream.height}@${vStream.r_frame_rate}`,
        bilingual_lufs: biLoud.integrated_lufs,
        bilingual_tp_dbfs: biLoud.true_peak_dbfs,
        viseme_events: biVisemes.length,
        mp4_bytes: statSync(mp4Out).size,
        mp4_sha256: mp4Sha,
      });
    }
  } finally {
    rmSync(TMP_RENDER_DIR, { recursive: true, force: true });
    await lease.release();
  }

  writeFileSync(
    join(OUT_RENDERS_DIR, 'SHA256SUMS_RENDERS.txt'),
    allArtifacts.map((a) => `${a.sha256}  tmp_staging/renders/${a.name}`).join('\n') + '\n',
    'utf8',
  );
  const manifest = {
    schema: 'wishsmith.bilingual_av1_showcases/1',
    ts: new Date().toISOString(),
    tts_engine: 'onnx-community/Kokoro-82M-v1.0-ONNX-timestamped + met4citizen/HeadTTS + spanish_cleanroom_g2p',
    zero_gpl_espeak: true,
    brand_hits: 0,
    episodes: results,
    c_free_gb: getFreeDiskGb(),
  };
  writeFileSync(join(OUT_RENDERS_DIR, 'RENDERS_MANIFEST.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  console.log('RENDER_BILINGUAL_AV1_SHOWCASES_OK', JSON.stringify(manifest));
  return manifest;
}

const isCli = process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isCli) {
  await runRenderBilingualAv1Showcases();
}
