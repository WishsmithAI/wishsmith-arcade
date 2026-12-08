#!/usr/bin/env node
// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * MIT License - Wishsmith
 * build_studio_gallery.mjs — Dynamically discovers all WebGL2/Godot shaders under `shaders/<name>/`
 * and reusable studio packs under `packs/<name>/`, and generates `site/studio_gallery.html`.
 *
 * 100% offline, zero external CDNs, imports only local vendored Three.js and local shader modules.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const SHADERS_DIR = join(ROOT, 'shaders');
const PACKS_DIR = join(ROOT, 'packs');
const OUT_HTML = join(ROOT, 'site', 'studio_gallery.html');

const PREFERRED_SHADER_ORDER = [
  'toon_cel_outline',
  'cozy_water_caustics',
  'stylized_wind_foliage',
  'toybox_vfx_bursts',
  'hologram_scanline',
  'lava_magma_flow',
  'snow_sparkle_glint',
  'portal_vortex_swirl',
];

const PREFERRED_PACK_ORDER = [
  'music_themes',
  'gamepad_couch_kit',
  'arcade_remix_presets',
  'splitscreen_camera_rig',
  'accessibility_assist_kit',
  'tournament_party_mode',
];

function titleCaseSlug(slug) {
  return slug
    .split('_')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function safeJsonEmbed(data) {
  // Prevent closing </script> inside inline JSON
  return JSON.stringify(data).replace(/</g, '\\u003c').replace(/>/g, '\\u003e');
}

function extractReadmeTitleAndSummary(mdText, fallbackSlug) {
  const lines = mdText.split(/\r?\n/);
  let title = titleCaseSlug(fallbackSlug);
  let summary = '';
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    if (line.startsWith('# ')) {
      title = line.slice(2).trim();
      continue;
    }
    if (
      line.startsWith('#') ||
      line.startsWith('|') ||
      line.startsWith('```') ||
      line.startsWith('-') ||
      line.startsWith('*') ||
      /^license:/i.test(line)
    ) {
      if (summary) break;
      continue;
    }
    summary += (summary ? ' ' : '') + line;
    if (summary.length >= 160) break;
  }
  summary = summary.replace(/`([^`]+)`/g, '$1').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\*([^*]+)\*/g, '$1');
  if (summary.length > 185) summary = summary.slice(0, 182).replace(/\s+\S*$/, '') + '...';
  return { title, summary };
}

function extractThreeSnippet(demoMd, shaderId, webFile) {
  if (demoMd) {
    // Prefer the Three.js section
    const threeIdx = demoMd.search(/^##\s+.*Three\.js/im);
    const slice = threeIdx >= 0 ? demoMd.slice(threeIdx) : demoMd;
    const fenceRe = /```(?:js|javascript|mjs|html)\s*\r?\n([\s\S]*?)```/gi;
    let best = '';
    let m;
    while ((m = fenceRe.exec(slice)) !== null) {
      const code = m[1].trim();
      if (code.length > best.length) best = code;
      if (code.includes('.web.mjs')) return code;
    }
    if (best) return best;
  }
  return [
    `import * as THREE from '../tools/toybox_juice/web/vendor/three.module.js';`,
    `import * as Shader from '../shaders/${shaderId}/${webFile}';`,
    ``,
    `// See shaders/${shaderId}/README.md for full options & per-frame update helper.`,
  ].join('\n');
}

function inspectUniforms(gdshaderText, webMjsText) {
  const uniforms = [];
  const seen = new Set();
  const re = /^\s*uniform\s+\w+\s+([A-Za-z0-9_]+)/gm;
  let m;
  while ((m = re.exec(gdshaderText)) !== null) {
    if (!seen.has(m[1])) {
      seen.add(m[1]);
      uniforms.push(m[1]);
    }
  }
  if (uniforms.length === 0 && webMjsText) {
    const uRe = /\bu[A-Z][A-Za-z0-9_]*\b/g;
    while ((m = uRe.exec(webMjsText)) !== null) {
      if (!seen.has(m[0])) {
        seen.add(m[0]);
        uniforms.push(m[0]);
      }
    }
  }
  return uniforms;
}

function discoverShaders() {
  if (!existsSync(SHADERS_DIR)) return [];
  const dirs = readdirSync(SHADERS_DIR).filter((name) => {
    const full = join(SHADERS_DIR, name);
    return statSync(full).isDirectory();
  });

  dirs.sort((a, b) => {
    const ia = PREFERRED_SHADER_ORDER.indexOf(a);
    const ib = PREFERRED_SHADER_ORDER.indexOf(b);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.localeCompare(b);
  });

  const shaders = [];
  for (const id of dirs) {
    const dir = join(SHADERS_DIR, id);
    const files = readdirSync(dir).sort();
    const webFile = files.find((f) => f === `${id}.web.mjs`) || files.find((f) => f.endsWith('.web.mjs'));
    if (!webFile) continue;

    const gdFiles = files.filter((f) => f.endsWith('.gdshader'));
    const gdshaderSource = gdFiles
      .map((f) => {
        const body = readFileSync(join(dir, f), 'utf8').trim();
        return gdFiles.length > 1 ? `// === ${f} ===\n${body}` : body;
      })
      .join('\n\n');

    const readmePath = join(dir, 'README.md');
    const readmeText = existsSync(readmePath) ? readFileSync(readmePath, 'utf8') : '';
    const { title, summary } = extractReadmeTitleAndSummary(readmeText, id);

    const demoPath = join(dir, 'demo_snippet.md');
    const demoText = existsSync(demoPath) ? readFileSync(demoPath, 'utf8') : '';
    const threeSnippet = extractThreeSnippet(demoText, id, webFile);

    const webText = readFileSync(join(dir, webFile), 'utf8');
    const uniforms = inspectUniforms(gdshaderSource, webText);

    shaders.push({
      id,
      title,
      summary: summary || `Dual-engine ${titleCaseSlug(id)} shader for WebGL2 & Godot 4.4+.`,
      webFile,
      webModulePath: `../shaders/${id}/${webFile}`,
      gdFiles,
      gdshaderSource,
      threeSnippet,
      uniformCount: uniforms.length,
      uniformSample: uniforms.slice(0, 4),
      files,
    });
  }
  return shaders;
}

function discoverPacks() {
  if (!existsSync(PACKS_DIR)) return [];
  const dirs = readdirSync(PACKS_DIR).filter((name) => {
    const full = join(PACKS_DIR, name);
    return statSync(full).isDirectory();
  });

  dirs.sort((a, b) => {
    const ia = PREFERRED_PACK_ORDER.indexOf(a);
    const ib = PREFERRED_PACK_ORDER.indexOf(b);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.localeCompare(b);
  });

  const packs = [];
  for (const id of dirs) {
    const dir = join(PACKS_DIR, id);
    const files = readdirSync(dir).sort();
    const readmePath = join(dir, 'README.md');
    const readmeText = existsSync(readmePath) ? readFileSync(readmePath, 'utf8') : '';
    const { title, summary } = extractReadmeTitleAndSummary(readmeText, id);

    const mjsFile = files.find((f) => f.endsWith('.mjs'));
    const gdFile = files.find((f) => f.endsWith('.gd'));
    const jsonFile = files.find((f) => f.endsWith('.json'));

    const engines = [];
    if (mjsFile) engines.push('Web ES Module');
    if (gdFile) engines.push('Godot 4.4+');
    if (jsonFile) engines.push('JSON Catalog');

    const importSnippet = mjsFile
      ? `import * as ${id.replace(/[^a-zA-Z0-9]/g, '_')} from '../packs/${id}/${mjsFile}';`
      : jsonFile
        ? `const res = await fetch('../packs/${id}/${jsonFile}');`
        : `// See packs/${id}/README.md`;

    packs.push({
      id,
      title: title === id ? titleCaseSlug(id) : title,
      summary: summary || `Reusable MIT studio pack under packs/${id}/.`,
      files,
      mjsFile: mjsFile || null,
      gdFile: gdFile || null,
      jsonFile: jsonFile || null,
      engines,
      importSnippet,
    });
  }
  return packs;
}

function buildHtml(shaders, packs) {
  const shaderCardsHtml = shaders
    .map(
      (s, idx) => `
      <article class="shader-card" data-shader-id="${escapeHtml(s.id)}">
        <div class="canvas-wrap">
          <canvas id="canvas-${escapeHtml(s.id)}" width="560" height="315" aria-label="${escapeHtml(s.title)} live WebGL2 preview"></canvas>
          <div class="canvas-hud-top">
            <span class="idx-pill">#${String(idx + 1).padStart(2, '0')} · WebGL2</span>
            <span class="uniform-badge" title="${escapeHtml(s.uniformSample.join(', '))}">${s.uniformCount} Uniforms</span>
          </div>
          <div class="canvas-hud-bot">
            <span class="file-tag">${escapeHtml(s.webFile)}</span>
            <span class="file-tag gd">${escapeHtml(s.gdFiles[0] || 'shader.gdshader')}</span>
          </div>
        </div>
        <div class="card-body">
          <div class="card-head">
            <h2>${escapeHtml(s.title)}</h2>
            <span class="mit-badge">MIT</span>
          </div>
          <p class="card-desc">${escapeHtml(s.summary)}</p>
          <div class="uniform-pills">
            ${s.uniformSample.map((u) => `<code>${escapeHtml(u)}</code>`).join('')}
          </div>
          <div class="card-actions">
            <button type="button" class="btn-primary copy-godot-btn" data-id="${escapeHtml(s.id)}">Copy Godot .gdshader</button>
            <button type="button" class="btn-secondary copy-three-btn" data-id="${escapeHtml(s.id)}">Copy Three.js Snippet</button>
            <button type="button" class="btn-ghost inspect-btn" data-id="${escapeHtml(s.id)}" title="Inspect source &amp; snippet">{ }</button>
          </div>
        </div>
      </article>`
    )
    .join('\n');

  const packCardsHtml = packs
    .map(
      (p) => `
      <article class="pack-card" data-pack-id="${escapeHtml(p.id)}">
        <div class="pack-top">
          <span class="pack-dir">packs/${escapeHtml(p.id)}/</span>
          <div class="pack-engines">
            ${p.engines.map((e) => `<span class="engine-pill">${escapeHtml(e)}</span>`).join('')}
          </div>
        </div>
        <h3>${escapeHtml(p.title)}</h3>
        <p class="pack-desc">${escapeHtml(p.summary)}</p>
        <div class="pack-files">
          ${p.files.map((f) => `<code>${escapeHtml(f)}</code>`).join('')}
        </div>
        <div class="pack-actions">
          <button type="button" class="btn-secondary copy-pack-btn" data-pack-id="${escapeHtml(p.id)}">Copy Import Snippet</button>
          <a class="btn-ghost" href="../packs/${escapeHtml(p.id)}/README.md" target="_blank" rel="noopener">README</a>
        </div>
      </article>`
    )
    .join('\n');

  const payload = {
    shaders: shaders.map((s) => ({
      id: s.id,
      title: s.title,
      webModulePath: s.webModulePath,
      gdFiles: s.gdFiles,
      gdshaderSource: s.gdshaderSource,
      threeSnippet: s.threeSnippet,
      uniformCount: s.uniformCount,
      uniformSample: s.uniformSample,
    })),
    packs: packs.map((p) => ({
      id: p.id,
      title: p.title,
      importSnippet: p.importSnippet,
    })),
  };

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Wishsmith Studio Gallery — Live WebGL2 Shaders &amp; Reusable Packs</title>
  <style>
    :root {
      --bg: #070b14;
      --bg-elev: #0d1424;
      --card: #111827;
      --border: #1f2937;
      --border-hi: #334155;
      --accent: #38bdf8;
      --gold: #facc15;
      --ok: #22c55e;
      --purple: #a855f7;
      --text: #f8fafc;
      --muted: #94a3b8;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: radial-gradient(circle at 18% 0%, rgba(56,189,248,0.09), transparent 45%),
                  radial-gradient(circle at 82% 8%, rgba(168,85,247,0.08), transparent 42%),
                  var(--bg);
      color: var(--text);
      font-family: system-ui, -apple-system, Segoe UI, sans-serif;
      padding: 24px 28px 56px;
      min-height: 100vh;
    }
    .shell { max-width: 1380px; margin: 0 auto; }
    header {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
      padding-bottom: 18px;
      border-bottom: 1px solid var(--border);
      margin-bottom: 20px;
    }
    .back-link {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      color: var(--accent);
      text-decoration: none;
      font-size: 13px;
      font-weight: 700;
      padding: 6px 12px;
      border-radius: 999px;
      background: rgba(56,189,248,0.12);
      border: 1px solid rgba(56,189,248,0.35);
      margin-bottom: 10px;
      transition: background 0.15s, border-color 0.15s;
    }
    .back-link:hover { background: rgba(56,189,248,0.22); border-color: var(--accent); }
    h1 { font-size: clamp(24px, 3vw, 34px); color: var(--gold); letter-spacing: -0.02em; }
    .sub { color: var(--muted); margin-top: 6px; font-size: 13.5px; line-height: 1.45; }
    .header-pills { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
    .pill {
      font-size: 12px;
      font-weight: 700;
      padding: 6px 12px;
      border-radius: 999px;
      background: rgba(34,197,94,0.14);
      color: var(--ok);
      border: 1px solid rgba(34,197,94,0.35);
    }
    .pill.gpu { background: rgba(56,189,248,0.14); color: var(--accent); border-color: rgba(56,189,248,0.38); }
    .pill.gold { background: rgba(250,204,21,0.14); color: var(--gold); border-color: rgba(250,204,21,0.38); }

    .toolbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      background: linear-gradient(135deg, rgba(15,23,42,0.92), rgba(17,24,39,0.92));
      border: 1px solid var(--border-hi);
      border-radius: 14px;
      padding: 12px 16px;
      margin-bottom: 24px;
    }
    .toolbar-left, .toolbar-right { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
    .play-toggle {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      background: rgba(56,189,248,0.2);
      color: #e0f2fe;
      border: 1px solid var(--accent);
      border-radius: 10px;
      padding: 8px 14px;
      font-size: 13px;
      font-weight: 800;
      cursor: pointer;
    }
    .play-toggle.paused { background: rgba(250,204,21,0.18); border-color: var(--gold); color: #fef08a; }
    .speed-group {
      display: flex;
      align-items: center;
      gap: 10px;
      background: #0b1220;
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 6px 12px;
      font-size: 12.5px;
      color: #cbd5e1;
      font-weight: 700;
    }
    .speed-group input[type="range"] { accent-color: var(--accent); width: 130px; cursor: pointer; }
    .speed-val { min-width: 38px; color: var(--gold); font-variant-numeric: tabular-nums; }
    .filter-input {
      background: #0b1220;
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 8px 13px;
      font-size: 13px;
      min-width: 220px;
    }
    .filter-input:focus { outline: none; border-color: var(--accent); }
    .toast {
      font-size: 12px;
      font-weight: 700;
      color: var(--ok);
      min-height: 18px;
    }

    .section-title {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 14px;
    }
    .section-title h2 { font-size: 20px; color: #fef08a; letter-spacing: -0.01em; }
    .section-title span { font-size: 12.5px; color: var(--muted); }

    .shader-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(360px, 1fr));
      gap: 18px;
      margin-bottom: 42px;
    }
    .shader-card {
      background: linear-gradient(180deg, #131c2e 0%, #0d1424 100%);
      border: 1px solid var(--border);
      border-radius: 16px;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      transition: transform 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;
    }
    .shader-card:hover {
      transform: translateY(-3px);
      border-color: rgba(56,189,248,0.65);
      box-shadow: 0 14px 32px rgba(2,6,23,0.65);
    }
    .canvas-wrap {
      position: relative;
      width: 100%;
      aspect-ratio: 16 / 9;
      background: #04070f;
      border-bottom: 1px solid var(--border);
      overflow: hidden;
    }
    .canvas-wrap canvas {
      width: 100%;
      height: 100%;
      display: block;
    }
    .canvas-hud-top, .canvas-hud-bot {
      position: absolute;
      left: 10px;
      right: 10px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      pointer-events: none;
    }
    .canvas-hud-top { top: 9px; }
    .canvas-hud-bot { bottom: 8px; }
    .idx-pill, .uniform-badge, .file-tag {
      font-size: 10.5px;
      font-weight: 800;
      padding: 3px 8px;
      border-radius: 999px;
      background: rgba(7, 11, 20, 0.78);
      border: 1px solid rgba(148, 163, 184, 0.28);
      color: #e2e8f0;
      backdrop-filter: blur(4px);
    }
    .uniform-badge {
      color: #fef08a;
      border-color: rgba(250, 204, 21, 0.45);
      background: rgba(15, 23, 42, 0.82);
    }
    .file-tag { font-family: ui-monospace, SFMono-Regular, Consolas, monospace; font-weight: 600; color: #7dd3fc; }
    .file-tag.gd { color: #c4b5fd; }

    .card-body { padding: 14px 16px 16px; display: flex; flex-direction: column; flex: 1; gap: 9px; }
    .card-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
    .card-head h2 { font-size: 17px; color: #fef9c3; }
    .mit-badge {
      font-size: 10px;
      font-weight: 800;
      padding: 2px 7px;
      border-radius: 999px;
      background: rgba(34,197,94,0.15);
      color: var(--ok);
      border: 1px solid rgba(34,197,94,0.35);
    }
    .card-desc { font-size: 12.5px; color: #cbd5e1; line-height: 1.45; flex: 1; }
    .uniform-pills { display: flex; flex-wrap: wrap; gap: 5px; }
    .uniform-pills code, .pack-files code {
      font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
      font-size: 11px;
      color: #93c5fd;
      background: rgba(15,23,42,0.9);
      border: 1px solid #1e293b;
      padding: 2px 7px;
      border-radius: 6px;
    }
    .card-actions, .pack-actions { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 4px; }
    button, a.btn-ghost {
      font-family: inherit;
      cursor: pointer;
      border-radius: 8px;
      font-size: 11.5px;
      font-weight: 700;
      padding: 7px 10px;
      transition: filter 0.14s, border-color 0.14s, background 0.14s;
      text-decoration: none;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .btn-primary {
      background: rgba(56,189,248,0.2);
      color: #7dd3fc;
      border: 1px solid rgba(56,189,248,0.55);
      flex: 1;
    }
    .btn-primary:hover { background: rgba(56,189,248,0.32); color: #fff; }
    .btn-secondary {
      background: rgba(168,85,247,0.16);
      color: #e9d5ff;
      border: 1px solid rgba(168,85,247,0.45);
      flex: 1;
    }
    .btn-secondary:hover { background: rgba(168,85,247,0.28); color: #fff; }
    .btn-ghost {
      background: #0f172a;
      color: #cbd5e1;
      border: 1px solid var(--border-hi);
    }
    .btn-ghost:hover { border-color: var(--gold); color: var(--gold); }
    .copied {
      background: rgba(34,197,94,0.25) !important;
      border-color: var(--ok) !important;
      color: #bbf7d0 !important;
    }

    .packs-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
      gap: 16px;
    }
    .pack-card {
      background: linear-gradient(180deg, #101829, #0b1120);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 15px 16px;
      display: flex;
      flex-direction: column;
      gap: 9px;
      transition: border-color 0.15s, transform 0.15s;
    }
    .pack-card:hover { border-color: var(--gold); transform: translateY(-2px); }
    .pack-top { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 6px; }
    .pack-dir { font-family: ui-monospace, Consolas, monospace; font-size: 11px; color: var(--gold); font-weight: 700; }
    .pack-engines { display: flex; flex-wrap: wrap; gap: 4px; }
    .engine-pill {
      font-size: 10px;
      font-weight: 700;
      padding: 2px 7px;
      border-radius: 999px;
      background: rgba(56,189,248,0.14);
      color: var(--accent);
      border: 1px solid rgba(56,189,248,0.3);
    }
    .pack-card h3 { font-size: 16px; color: #fef9c3; }
    .pack-desc { font-size: 12.5px; color: #cbd5e1; line-height: 1.45; flex: 1; }
    .pack-files { display: flex; flex-wrap: wrap; gap: 5px; }

    #code-modal {
      position: fixed;
      inset: 0;
      background: rgba(2,6,23,0.85);
      backdrop-filter: blur(6px);
      display: none;
      align-items: center;
      justify-content: center;
      z-index: 999;
      padding: 18px;
    }
    #code-modal.open { display: flex; }
    .cm-box {
      width: min(920px, 100%);
      max-height: 86vh;
      background: #0b1120;
      border: 1px solid rgba(56,189,248,0.5);
      border-radius: 14px;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    .cm-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      padding: 12px 16px;
      background: #0f172a;
      border-bottom: 1px solid var(--border);
    }
    .cm-tabs { display: flex; gap: 8px; padding: 10px 16px 0; background: #0f172a; }
    .cm-tab {
      background: transparent;
      color: var(--muted);
      border: 1px solid transparent;
      border-bottom: 0;
      border-radius: 8px 8px 0 0;
      padding: 6px 12px;
      font-size: 12px;
      font-weight: 700;
    }
    .cm-tab.active { background: #020617; color: var(--accent); border-color: var(--border-hi); }
    .cm-pre {
      margin: 0;
      padding: 16px;
      background: #020617;
      color: #e2e8f0;
      font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
      font-size: 12px;
      line-height: 1.5;
      overflow: auto;
      white-space: pre-wrap;
      word-break: break-word;
    }
    #shared-webgl2-canvas {
      position: fixed;
      left: -9999px;
      top: -9999px;
      width: 560px;
      height: 315px;
      pointer-events: none;
    }
    @media (max-width: 600px) {
      body { padding: 16px; }
      .shader-grid { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  <canvas id="shared-webgl2-canvas" width="560" height="315" aria-hidden="true"></canvas>
  <div class="shell">
    <header>
      <div>
        <a class="back-link" href="./index.html">← Back to Wishsmith Arcade Hub</a>
        <h1>Wishsmith Studio Gallery</h1>
        <p class="sub">Live WebGL2 3D Shader Playground &amp; Reusable Studio Packs · 100% Offline MIT · Single Shared WebGL2 Renderer · Dual-Engine Three.js r187 &amp; Godot 4.4+</p>
      </div>
      <div class="header-pills">
        <span class="pill" id="shader-count-pill">${shaders.length} Live Shaders</span>
        <span class="pill gold" id="pack-count-pill">${packs.length} Studio Packs</span>
        <span class="pill gpu" id="gpu-renderer-pill">Initializing WebGL2...</span>
      </div>
    </header>

    <section class="toolbar" aria-label="Playback and Filter Controls">
      <div class="toolbar-left">
        <button type="button" class="play-toggle" id="play-pause-btn" aria-pressed="false">⏸ Pause All</button>
        <label class="speed-group" for="speed-slider">
          <span>Speed</span>
          <input type="range" id="speed-slider" min="0.2" max="2.5" step="0.1" value="1.0" />
          <span class="speed-val" id="speed-val">1.0x</span>
        </label>
        <input type="search" id="gallery-filter" class="filter-input" placeholder="Filter shaders or packs..." aria-label="Filter shaders or packs" />
      </div>
      <div class="toolbar-right">
        <span class="toast" id="copy-toast" role="status" aria-live="polite"></span>
      </div>
    </section>

    <div class="section-title">
      <h2>Live WebGL2 3D Shader Cards (shaders/)</h2>
      <span>1 shared WebGL2 context blitting 60 FPS across all cards</span>
    </div>
    <section class="shader-grid" id="shader-grid">
      ${shaderCardsHtml}
    </section>

    <div class="section-title">
      <h2>Reusable Studio Packs (packs/)</h2>
      <span>Zero-dependency Web ES Modules &amp; Godot 4.4+ kits</span>
    </div>
    <section class="packs-grid" id="packs-grid">
      ${packCardsHtml}
    </section>
  </div>

  <div id="code-modal" role="dialog" aria-modal="true" aria-labelledby="cm-title">
    <div class="cm-box">
      <div class="cm-head">
        <strong id="cm-title" style="color:#fef08a;">Shader Source</strong>
        <div style="display:flex;gap:8px;">
          <button type="button" class="btn-primary" id="cm-copy">Copy Active Tab</button>
          <button type="button" class="btn-ghost" id="cm-close">✕ Close</button>
        </div>
      </div>
      <div class="cm-tabs">
        <button type="button" class="cm-tab active" data-tab="three">Three.js WebGL2</button>
        <button type="button" class="cm-tab" data-tab="godot">Godot .gdshader</button>
      </div>
      <pre class="cm-pre" id="cm-pre"></pre>
    </div>
  </div>

  <script id="studio-gallery-data" type="application/json">${safeJsonEmbed(payload)}</script>
  <script type="module">
    import * as THREE from '../tools/toybox_juice/web/vendor/three.module.js';

    const GALLERY_DATA = JSON.parse(document.getElementById('studio-gallery-data').textContent);
    const SHADER_MAP = new Map(GALLERY_DATA.shaders.map((s) => [s.id, s]));
    const PACK_MAP = new Map(GALLERY_DATA.packs.map((p) => [p.id, p]));

    const W = 560;
    const H = 315;
    const sharedCanvas = document.getElementById('shared-webgl2-canvas');
    sharedCanvas.width = W;
    sharedCanvas.height = H;

    const renderer = new THREE.WebGLRenderer({
      canvas: sharedCanvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(1);
    renderer.setSize(W, H, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const gl = renderer.getContext();
    let gpuName = 'WebGL2 Active';
    try {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      gpuName = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    } catch {}
    window.__WISHSMITH_WEBGL_RENDERER__ = gpuName;
    document.getElementById('gpu-renderer-pill').textContent = 'WebGL2: ' + String(gpuName).slice(0, 42);

    // -----------------------------------------------------------------------
    // Bespoke 3D Showcase Scene Builders for the 8 core shaders + generic fallback
    // -----------------------------------------------------------------------
    function makeSceneBase(bgHex, fov = 42) {
      const scene = new THREE.Scene();
      scene.background = new THREE.Color(bgHex);
      const camera = new THREE.PerspectiveCamera(fov, W / H, 0.1, 100);
      camera.position.set(0, 1.1, 4.2);
      camera.lookAt(0, 0, 0);
      return { scene, camera };
    }

    const SCENE_BUILDERS = {
      toon_cel_outline(mod) {
        const { scene, camera } = makeSceneBase(0x10172b, 40);
        camera.position.set(0, 0.7, 4.1);
        camera.lookAt(0, 0, 0);

        const dirLight = new THREE.DirectionalLight(0xfff5e4, 2.0);
        dirLight.position.set(3.2, 4.5, 3.0);
        scene.add(dirLight);

        const group = new THREE.Group();
        const heroMat = new THREE.MeshStandardMaterial({ color: 0xff7849 });
        const hero = new THREE.Mesh(new THREE.TorusKnotGeometry(0.68, 0.22, 112, 22), heroMat);
        group.add(hero);

        const orbA = new THREE.Mesh(
          new THREE.SphereGeometry(0.24, 24, 18),
          new THREE.MeshStandardMaterial({ color: 0x38bdf8 })
        );
        orbA.position.set(1.22, 0.42, 0.25);
        group.add(orbA);

        const orbB = new THREE.Mesh(
          new THREE.SphereGeometry(0.18, 24, 18),
          new THREE.MeshStandardMaterial({ color: 0xfacc15 })
        );
        orbB.position.set(-1.15, -0.35, 0.35);
        group.add(orbB);

        mod.applyToonToObject(THREE, group, {
          outlineColor: 0x090612,
          outlineWidth: 3.0,
          outlineWobble: 0.22,
          shadowTint: 0x4c3f8a,
          rimColor: 0xbae6fd,
          specStrength: 0.85,
          ambient: 0x232946,
          light: dirLight,
        });
        scene.add(group);

        return {
          scene,
          camera,
          update(t) {
            group.rotation.y = t * 0.65;
            group.rotation.x = Math.sin(t * 0.45) * 0.22;
            orbA.position.y = 0.42 + Math.sin(t * 1.9) * 0.18;
            orbB.position.y = -0.35 + Math.cos(t * 2.1) * 0.18;
            dirLight.position.set(Math.cos(t * 0.5) * 4.0, 4.2, Math.sin(t * 0.5) * 4.0);
            mod.updateToon(group, { light: dirLight, time: t, ambient: 0x232946 });
          },
        };
      },

      cozy_water_caustics(mod) {
        const { scene, camera } = makeSceneBase(0x16324a, 42);
        camera.position.set(0, 2.7, 4.1);
        camera.lookAt(0, -0.25, 0);

        const group = new THREE.Group();
        const shared = {
          palette: 'tropical',
          shape: 'circle',
          shapeHalfExtents: [3.4, 3.4],
          edgeFade: 0.45,
          causticScale: 1.05,
        };
        const floor = mod.createCausticsFloorMesh(THREE, {
          ...shared,
          size: 8,
          position: [0, -0.65, 0],
          baseColor: '#e9d6a7',
          waterLevel: 0.0,
          causticStrength: 1.55,
        });
        const water = mod.createWaterMesh(THREE, {
          ...shared,
          size: 7.4,
          segments: 64,
          bobHeight: 0.085,
          foamWidth: 0.82,
          shallowAlpha: 0.48,
          deepAlpha: 0.8,
          surfaceCaustic: 0.28,
        });
        group.add(floor, water);

        // Cozy floating wooden buoy
        const buoy = new THREE.Mesh(
          new THREE.TorusGeometry(0.38, 0.14, 14, 28),
          new THREE.MeshBasicMaterial({ color: 0xfb7185 })
        );
        buoy.rotation.x = Math.PI / 2;
        group.add(buoy);
        scene.add(group);

        return {
          scene,
          camera,
          update(t) {
            mod.updateWater(group, t);
            buoy.position.y = 0.04 + Math.sin(t * 2.1) * 0.06;
            buoy.rotation.z = t * 0.35;
            camera.position.x = Math.sin(t * 0.25) * 1.4;
            camera.position.z = Math.cos(t * 0.25) * 4.1;
            camera.lookAt(0, -0.2, 0);
          },
        };
      },

      stylized_wind_foliage(mod) {
        const { scene, camera } = makeSceneBase(0x12261e, 42);
        camera.position.set(0, 1.45, 3.8);
        camera.lookAt(0, 0.45, 0);

        const sun = new THREE.DirectionalLight(0xfff1c9, 2.2);
        sun.position.set(3.5, 4.5, -2.5);
        scene.add(sun, new THREE.HemisphereLight(0x9be7ff, 0x1d3b22, 0.9));

        const ground = new THREE.Mesh(
          new THREE.CircleGeometry(3.2, 36),
          new THREE.MeshStandardMaterial({ color: 0x24421f, roughness: 0.95 })
        );
        ground.rotation.x = -Math.PI / 2;
        scene.add(ground);

        const foliageGroup = new THREE.Group();
        const grass = mod.createGrassBlades(THREE, {
          count: 950,
          area: 4.4,
          height: [0.55, 1.15],
          width: 0.1,
          segments: 4,
          material: {
            gustStrength: 0.72,
            gustSpeed: 4.2,
            gustWavelength: 5.5,
            swayAmplitude: 0.12,
            swaySpeed: 1.9,
            gustTint: 0.48,
          },
        });
        foliageGroup.add(grass);

        // Stylized swaying shrub
        const bushMat = mod.createFoliageMaterial(THREE, {
          preset: 'bush',
          color: 0x4fb33d,
          baseTint: 0x2c6b21,
          tipTint: 0xcff564,
          gradientAmount: 0.7,
          swayAmplitude: 0.07,
          gustStrength: 0.25,
          gustWavelength: 6.0,
        });
        const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.58, 2), bushMat);
        bush.position.set(0, 0.55, -0.35);
        foliageGroup.add(bush);
        scene.add(foliageGroup);

        return {
          scene,
          camera,
          update(t) {
            mod.updateWind(foliageGroup, t);
            camera.position.x = Math.sin(t * 0.28) * 1.3;
            camera.position.z = Math.cos(t * 0.28) * 3.8;
            camera.lookAt(0, 0.45, 0);
          },
        };
      },

      toybox_vfx_bursts(mod) {
        const { scene, camera } = makeSceneBase(0x0a1020, 44);
        camera.position.set(0, 0.75, 4.4);
        camera.lookAt(0, 0.1, 0);

        scene.add(new THREE.DirectionalLight(0xffffff, 1.8), new THREE.AmbientLight(0x334155, 1.2));

        const orb = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.46, 1),
          new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            emissive: 0x0284c7,
            emissiveIntensity: 0.25,
            roughness: 0.28,
            metalness: 0.2,
          })
        );
        orb.position.set(0, 0.1, 0);
        scene.add(orb);

        const bursts = mod.createBurstSystem(THREE, scene, { poolSize: 28, scale: 0.52 });
        let lastTime = 0;
        let step = 0;
        let accum = 0;
        const cycle = [
          () => bursts.spawnGoal([0, 0.2, 0]),
          () => bursts.spawnCoin([-0.95, 0.45, 0.15]),
          () => bursts.spawnJump([0, -0.35, 0]),
          () => bursts.spawnHit([0.95, 0.35, -0.1]),
        ];
        cycle[0]();
        bursts.update(0.08);

        return {
          scene,
          camera,
          update(t, dt) {
            const stepDt = Math.max(0, dt);
            bursts.update(stepDt);
            accum += stepDt;
            if (accum >= 0.65) {
              accum = 0;
              step = (step + 1) % cycle.length;
              cycle[step]();
            }
            const flashT = (t % 0.65) / 0.65;
            mod.squashFlashObject(orb, flashT, { amount: 0.32, flash: 1.4 });
            orb.rotation.y = t * 1.1;
            orb.rotation.x = t * 0.5;
            lastTime = t;
          },
        };
      },

      hologram_scanline(mod) {
        const { scene, camera } = makeSceneBase(0x050b18, 42);
        camera.position.set(0, 0.55, 3.8);
        camera.lookAt(0, 0, 0);

        const holoMat = mod.createHologramMaterial(THREE, {
          tintColor: 0x1ac8ff,
          rimColor: 0xa5f3fc,
          pulseColor: 0xffffff,
          scanDensity: 16.0,
          pulseSpeed: 1.35,
          pulseBaseY: -1.0,
          pulseHeight: 2.0,
        });
        const mesh = new THREE.Mesh(new THREE.TorusKnotGeometry(0.66, 0.2, 128, 24), holoMat);
        scene.add(mesh);

        const baseRing = new THREE.Mesh(
          new THREE.RingGeometry(0.85, 0.96, 48),
          new THREE.MeshBasicMaterial({ color: 0x0ea5e9, side: THREE.DoubleSide, transparent: true, opacity: 0.45 })
        );
        baseRing.rotation.x = -Math.PI / 2;
        baseRing.position.y = -0.95;
        scene.add(baseRing);

        return {
          scene,
          camera,
          update(t) {
            mesh.rotation.y = t * 0.75;
            mesh.rotation.x = Math.sin(t * 0.45) * 0.3;
            mod.updateHologramMaterial(holoMat, t);
          },
        };
      },

      lava_magma_flow(mod) {
        const { scene, camera } = makeSceneBase(0x0f0607, 40);
        camera.position.set(0, 0.45, 3.5);
        camera.lookAt(0, 0, 0);

        const magmaMat = mod.createMagmaMaterial(THREE, {
          veinScale: 3.6,
          emissionStrength: 2.7,
          rippleAmplitude: 0.036,
          rippleFrequency: 3.6,
          flowSpeedA: 0.09,
          flowSpeedB: 0.07,
        });
        const sphere = new THREE.Mesh(new THREE.SphereGeometry(1.02, 64, 48), magmaMat);
        scene.add(sphere);

        return {
          scene,
          camera,
          update(t) {
            sphere.rotation.y = t * 0.35;
            sphere.rotation.x = Math.sin(t * 0.25) * 0.15;
            mod.updateMagmaMaterial(magmaMat, t);
          },
        };
      },

      snow_sparkle_glint(mod) {
        const { scene, camera } = makeSceneBase(0x0b182e, 40);
        scene.fog = new THREE.FogExp2(0x0b182e, 0.045);
        camera.position.set(0, 0.85, 3.6);
        camera.lookAt(0, 0, 0);

        const dirLight = new THREE.DirectionalLight(0xffffff, 1.35);
        dirLight.position.set(2.5, 3.2, 2.8);
        scene.add(dirLight);

        const snowMat = mod.createSnowSparkleMaterial(THREE, {
          glintDensity: 0.74,
          glintSize: 0.068,
          glintIntensity: 5.5,
          glintSharpness: 36.0,
          twinkleSpeed: 1.5,
          objectSpaceGlints: true,
          ambientColor: 0x1a2c4f,
          ambientIntensity: 0.35,
        });

        const group = new THREE.Group();
        const drift = new THREE.Mesh(new THREE.SphereGeometry(0.95, 56, 40), snowMat);
        drift.scale.set(1.22, 0.86, 1.05);
        group.add(drift);

        const crystal = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 2), snowMat);
        crystal.position.set(0.88, 0.45, 0.32);
        group.add(crystal);
        scene.add(group);

        return {
          scene,
          camera,
          update(t) {
            group.rotation.y = t * 0.45;
            dirLight.position.set(Math.cos(t * 0.6) * 3.5, 3.0, Math.sin(t * 0.6) * 3.5);
            mod.updateSnowSparkleMaterial(snowMat, t, dirLight);
          },
        };
      },

      portal_vortex_swirl(mod) {
        const { scene, camera } = makeSceneBase(0x070514, 42);
        camera.position.set(0, 0.15, 3.4);
        camera.lookAt(0, 0, 0);

        scene.add(new THREE.DirectionalLight(0xc4b5fd, 1.6), new THREE.AmbientLight(0x312e81, 1.1));

        const portal = mod.createPortalVortexMesh(THREE, {
          size: 2.15,
          swirlStrength: 6.5,
          swirlSpeed: 1.25,
          armCount: 5,
          glowIntensity: 1.65,
        });
        scene.add(portal);

        const frame = new THREE.Mesh(
          new THREE.TorusGeometry(1.04, 0.085, 20, 48),
          new THREE.MeshStandardMaterial({ color: 0x2e2359, metalness: 0.65, roughness: 0.3 })
        );
        scene.add(frame);

        return {
          scene,
          camera,
          update(t) {
            mod.updatePortalVortexMaterial(portal.material, t);
            camera.position.x = Math.sin(t * 0.55) * 0.52;
            camera.position.y = Math.cos(t * 0.4) * 0.22;
            camera.lookAt(0, 0, 0);
          },
        };
      },
    };

    function buildGenericScene(mod) {
      const { scene, camera } = makeSceneBase(0x0b1220, 42);
      scene.add(new THREE.DirectionalLight(0xffffff, 1.8), new THREE.AmbientLight(0x334155, 1.0));
      const exportsList = Object.entries(mod);
      const createMeshFn = exportsList.find(([k, v]) => typeof v === 'function' && /^create.*Mesh$/i.test(k));
      const createMatFn = exportsList.find(([k, v]) => typeof v === 'function' && /^create.*Material$/i.test(k));
      const updateFn = exportsList.find(([k, v]) => typeof v === 'function' && /^update/i.test(k));

      let target = null;
      let mesh = null;
      if (createMeshFn) {
        mesh = createMeshFn[1](THREE, {});
        target = mesh;
      } else if (createMatFn) {
        const mat = createMatFn[1](THREE, {});
        mesh = new THREE.Mesh(new THREE.TorusKnotGeometry(0.68, 0.22, 96, 20), mat);
        target = mat;
      } else {
        mesh = new THREE.Mesh(
          new THREE.TorusKnotGeometry(0.68, 0.22, 96, 20),
          new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35 })
        );
      }
      scene.add(mesh);
      return {
        scene,
        camera,
        update(t) {
          mesh.rotation.y = t * 0.65;
          if (updateFn && target) updateFn[1](target, t);
        },
      };
    }

    // -----------------------------------------------------------------------
    // Initialize all discovered shader cards
    // -----------------------------------------------------------------------
    const activeCards = [];
    for (const s of GALLERY_DATA.shaders) {
      const canvas = document.getElementById('canvas-' + s.id);
      if (!canvas) continue;
      const ctx2d = canvas.getContext('2d');
      try {
        const mod = await import(s.webModulePath);
        const builder = SCENE_BUILDERS[s.id] || buildGenericScene;
        const instance = builder(mod);
        activeCards.push({
          id: s.id,
          cardEl: canvas.closest('.shader-card'),
          canvas,
          ctx2d,
          ...instance,
        });
      } catch (err) {
        console.error('Failed to init shader card:', s.id, err);
      }
    }

    // -----------------------------------------------------------------------
    // Global Pause/Play, Speed Slider, Filter & Animation Loop
    // -----------------------------------------------------------------------
    let isPaused = false;
    let speed = 1.0;
    let simTime = 0;
    let lastNow = performance.now();
    let frameCount = 0;

    const playBtn = document.getElementById('play-pause-btn');
    const speedSlider = document.getElementById('speed-slider');
    const speedVal = document.getElementById('speed-val');
    const filterInput = document.getElementById('gallery-filter');
    const toastEl = document.getElementById('copy-toast');

    playBtn.addEventListener('click', () => {
      isPaused = !isPaused;
      playBtn.textContent = isPaused ? '▶ Play All' : '⏸ Pause All';
      playBtn.classList.toggle('paused', isPaused);
      playBtn.setAttribute('aria-pressed', String(isPaused));
      if (window.__WISHSMITH_STUDIO_GALLERY__) window.__WISHSMITH_STUDIO_GALLERY__.paused = isPaused;
    });

    speedSlider.addEventListener('input', () => {
      speed = parseFloat(speedSlider.value) || 1.0;
      speedVal.textContent = speed.toFixed(1) + 'x';
      if (window.__WISHSMITH_STUDIO_GALLERY__) window.__WISHSMITH_STUDIO_GALLERY__.speed = speed;
    });

    filterInput.addEventListener('input', () => {
      const q = filterInput.value.trim().toLowerCase();
      document.querySelectorAll('.shader-card, .pack-card').forEach((el) => {
        const match = !q || el.textContent.toLowerCase().includes(q);
        el.style.display = match ? '' : 'none';
      });
    });

    function renderFrame(now) {
      const rawDt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
      lastNow = now;
      const dt = isPaused ? 0 : rawDt * speed;
      if (!isPaused) simTime += dt;

      for (const card of activeCards) {
        if (card.cardEl && card.cardEl.style.display === 'none') continue;
        card.update(simTime, dt);
        renderer.render(card.scene, card.camera);
        card.ctx2d.drawImage(sharedCanvas, 0, 0, W, H);
      }
      frameCount++;
      window.__WISHSMITH_STUDIO_GALLERY__.frameCount = frameCount;
      window.__WISHSMITH_STUDIO_GALLERY__.simTime = simTime;
      window.__WISHSMITH_STUDIO_GALLERY__.paused = isPaused;
      window.__WISHSMITH_STUDIO_GALLERY__.speed = speed;
      requestAnimationFrame(renderFrame);
    }

    window.__WISHSMITH_STUDIO_GALLERY__ = {
      rendererName: gpuName,
      webgl2: gl instanceof WebGL2RenderingContext,
      shaderCount: activeCards.length,
      packCount: GALLERY_DATA.packs.length,
      frameCount: 0,
      simTime: 0,
      paused: false,
      speed: 1.0,
    };

    // Render frame 0 immediately, then loop via rAF
    renderFrame(performance.now());

    // -----------------------------------------------------------------------
    // 1-Click Copy + Code Inspector Modal
    // -----------------------------------------------------------------------
    let toastTimer = null;
    function showToast(msg) {
      toastEl.textContent = msg;
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => { toastEl.textContent = ''; }, 2400);
    }

    async function copyText(text, btn, label) {
      let ok = false;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text);
          ok = true;
        }
      } catch {}
      if (!ok) {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try { ok = document.execCommand('copy'); } catch {}
        ta.remove();
      }
      if (btn) {
        const orig = btn.textContent;
        btn.classList.add('copied');
        btn.textContent = '✓ Copied!';
        setTimeout(() => {
          btn.classList.remove('copied');
          btn.textContent = orig;
        }, 1500);
      }
      showToast(ok ? 'Copied ' + label + ' to clipboard' : 'Copy prepared: ' + label);
    }

    document.querySelectorAll('.copy-godot-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const s = SHADER_MAP.get(btn.dataset.id);
        if (s) copyText(s.gdshaderSource, btn, s.id + '.gdshader');
      });
    });

    document.querySelectorAll('.copy-three-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const s = SHADER_MAP.get(btn.dataset.id);
        if (s) copyText(s.threeSnippet, btn, s.id + ' Three.js snippet');
      });
    });

    document.querySelectorAll('.copy-pack-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = PACK_MAP.get(btn.dataset.packId);
        if (p) copyText(p.importSnippet, btn, p.id + ' import');
      });
    });

    // Code inspector modal
    const modal = document.getElementById('code-modal');
    const cmTitle = document.getElementById('cm-title');
    const cmPre = document.getElementById('cm-pre');
    const cmCopy = document.getElementById('cm-copy');
    const cmClose = document.getElementById('cm-close');
    const cmTabs = document.querySelectorAll('.cm-tab');
    let activeShader = null;
    let activeTab = 'three';

    function renderModalCode() {
      if (!activeShader) return;
      cmTitle.textContent = activeShader.title + ' — ' + (activeTab === 'three' ? 'Three.js WebGL2 Snippet' : 'Godot .gdshader');
      cmPre.textContent = activeTab === 'three' ? activeShader.threeSnippet : activeShader.gdshaderSource;
      cmTabs.forEach((t) => t.classList.toggle('active', t.dataset.tab === activeTab));
    }

    document.querySelectorAll('.inspect-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeShader = SHADER_MAP.get(btn.dataset.id);
        activeTab = 'three';
        renderModalCode();
        modal.classList.add('open');
      });
    });

    cmTabs.forEach((t) => {
      t.addEventListener('click', () => {
        activeTab = t.dataset.tab;
        renderModalCode();
      });
    });
    cmCopy.addEventListener('click', () => {
      if (!activeShader) return;
      const code = activeTab === 'three' ? activeShader.threeSnippet : activeShader.gdshaderSource;
      copyText(code, cmCopy, activeShader.id);
    });
    cmClose.addEventListener('click', () => modal.classList.remove('open'));
    modal.addEventListener('click', (ev) => { if (ev.target === modal) modal.classList.remove('open'); });
    window.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && modal.classList.contains('open')) modal.classList.remove('open');
    });
  </script>
</body>
</html>
`;
}

function main() {
  const shaders = discoverShaders();
  const packs = discoverPacks();
  mkdirSync(dirname(OUT_HTML), { recursive: true });
  const html = buildHtml(shaders, packs);
  writeFileSync(OUT_HTML, html, 'utf8');
  console.log(`STUDIO_GALLERY_BUILT shaders=${shaders.length} packs=${packs.length} out=${OUT_HTML}`);
  console.log('Discovered shaders:', shaders.map((s) => `${s.id} (${s.uniformCount} uniforms)`).join(', '));
  console.log('Discovered packs:', packs.map((p) => p.id).join(', '));
}

main();
