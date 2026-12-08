// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Anti-Clone Multimodal Visual Counterfactual Engine (`capture_visual_counterfactuals.mjs`).
 * Enforces:
 *   - 20 distinct 2D (WebGL2/Canvas2D) + 3D (Godot 4.4.1 / WishGraph v2) defect classes capped at <= 40 pairs/class
 *   - Spans all 150 Arcade v3.5.0 games (`builds/web/<slug>/index.html` + `builds/godot/<slug>/`)
 *   - 20% healthy negative controls (`defect_class: "none"`) across varied camera angles & ticks
 *   - Paired 512x512 RTX 5050 Vulkan captures (`healthy.png`, `defect.png`), `dom_aabb.json`, and `search_replace.patch`
 */
import { createHash } from 'node:crypto';
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { zstdCompressSync } from 'node:zlib';
import { acquireGpuLease, assertHardwareRtx5050Renderer, getGpuHealth, RUNTIME_ROOT } from './gpu_lease.mjs';
import { killTrackedPid, registerChildPid } from './child_pids.mjs';
import { buildWishGraphWebHtml } from './wishgraph_v2/compile_web.mjs';
import { updateLedger } from './shift_clock.mjs';

const ROOT = resolve(import.meta.dirname, '..');
const CHROME = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.css': 'text/css', '.svg': 'image/svg+xml' };

export const WEB_2D_DEFECT_CLASSES = [
  'web_dark_unlit_scene',
  'web_offscreen_hud_clip',
  'web_hud_occludes_player_35pct',
  'web_canvas_aspect_clip',
  'web_missing_texture_magenta',
  'web_broken_uv_stride',
  'web_dead_split_viewport',
  'web_z_fighting_overlay',
  'web_frustum_camera_zoom_clip',
  'web_collapsed_zero_scale',
  'web_floating_entity_offset',
  'web_frozen_black_clear',
];

export const GODOT_3D_DEFECT_CLASSES = [
  'gd3d_camera_inside_mesh',
  'gd3d_zero_light_black_pbr',
  'gd3d_missing_albedo_magenta',
  'gd3d_z_fighting_coplanar',
  'gd3d_hud_occludes_center',
  'gd3d_aspect_squish_clip',
  'gd3d_floating_root_y',
  'gd3d_collapsed_zero_scale',
];

export const ALL_20_DEFECT_CLASSES = [...WEB_2D_DEFECT_CLASSES, ...GODOT_3D_DEFECT_CLASSES];

function getAllGameSlugs() {
  const webDir = join(ROOT, 'builds', 'web');
  if (!existsSync(webDir)) return [];
  return readdirSync(webDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(join(webDir, d.name, 'index.html')))
    .map((d) => d.name)
    .sort();
}

function buildWebFaultInjection(defectKind, slug) {
  switch (defectKind) {
    case 'web_dark_unlit_scene':
      return {
        js: `document.querySelectorAll('canvas').forEach(c => c.style.filter = 'brightness(0.03) contrast(0.5)');`,
        patch: `FILE: builds/web/${slug}/index.html\n<<<<<<< SEARCH\nfilter: brightness(0.03) contrast(0.5);\n=======\nfilter: none;\n>>>>>>> REPLACE\n`,
      };
    case 'web_offscreen_hud_clip':
      return {
        js: `document.querySelectorAll('[data-hud],.hud,#hud-tl,#score-box').forEach(h => { h.style.top = '-56px'; h.style.left = '-140px'; });`,
        patch: `FILE: builds/web/${slug}/index.html\n<<<<<<< SEARCH\ntop: -56px; left: -140px;\n=======\ntop: 14px; left: 18px;\n>>>>>>> REPLACE\n`,
      };
    case 'web_hud_occludes_player_35pct':
      return {
        js: `(() => { const d=document.createElement('div'); d.setAttribute('data-hud','true'); d.style.cssText='position:fixed;left:22%;top:22%;width:56%;height:56%;background:rgba(15,23,42,0.96);border:3px solid #f43f5e;z-index:9999;'; d.textContent='OCCLUDED_HUD_35PCT'; document.body.appendChild(d); })();`,
        patch: `FILE: builds/web/${slug}/index.html\n<<<<<<< SEARCH\nleft:22%;top:22%;width:56%;height:56%;\n=======\nleft:14px;top:14px;width:220px;height:52px;\n>>>>>>> REPLACE\n`,
      };
    case 'web_canvas_aspect_clip':
      return {
        js: `document.querySelectorAll('canvas').forEach(c => { c.style.width = '220vw'; c.style.height = '42vh'; });`,
        patch: `FILE: builds/web/${slug}/index.html\n<<<<<<< SEARCH\nwidth: 220vw; height: 42vh;\n=======\nwidth: 100%; height: 100%;\n>>>>>>> REPLACE\n`,
      };
    case 'web_missing_texture_magenta':
      return {
        js: `(() => { const d=document.createElement('div'); d.style.cssText='position:fixed;inset:0;background:repeating-conic-gradient(#ff00ff 0% 25%,#111111 0% 50%) 50%/48px 48px;opacity:0.88;pointer-events:none;z-index:999;'; document.body.appendChild(d); })();`,
        patch: `FILE: builds/web/${slug}/game.js\n<<<<<<< SEARCH\ntextureUrl = missingPath;\n=======\ntextureUrl = './assets/albedo.webp';\n>>>>>>> REPLACE\n`,
      };
    case 'web_broken_uv_stride':
      return {
        js: `document.querySelectorAll('canvas').forEach(c => { c.style.transform = 'scale(2.6, 0.45) skewX(18deg)'; c.style.transformOrigin = 'top left'; });`,
        patch: `FILE: builds/web/${slug}/game.js\n<<<<<<< SEARCH\nuvScale = [2.6, 0.45];\n=======\nuvScale = [1.0, 1.0];\n>>>>>>> REPLACE\n`,
      };
    case 'web_dead_split_viewport':
      return {
        js: `(() => { const d=document.createElement('div'); d.style.cssText='position:fixed;right:0;top:0;width:50%;height:100%;background:#000000;z-index:999;pointer-events:none;'; document.body.appendChild(d); })();`,
        patch: `FILE: builds/web/${slug}/game.js\n<<<<<<< SEARCH\nviewport2.setScissor(0, 0, 0, 0);\n=======\nviewport2.setScissor(w / 2, 0, w / 2, h);\n>>>>>>> REPLACE\n`,
      };
    case 'web_z_fighting_overlay':
      return {
        js: `(() => { const d=document.createElement('div'); d.style.cssText='position:fixed;left:12%;bottom:18%;width:76%;height:26%;background:repeating-linear-gradient(90deg,#334155 0 8px,#facc15 8px 16px);opacity:0.85;z-index:999;pointer-events:none;'; document.body.appendChild(d); })();`,
        patch: `FILE: builds/web/${slug}/game.js\n<<<<<<< SEARCH\nfloorY = 0.0; decalY = 0.0;\n=======\nfloorY = 0.0; decalY = 0.03;\n>>>>>>> REPLACE\n`,
      };
    case 'web_frustum_camera_zoom_clip':
      return {
        js: `document.body.style.transform = 'scale(3.1)'; document.body.style.transformOrigin = '50% 50%';`,
        patch: `FILE: builds/web/${slug}/game.js\n<<<<<<< SEARCH\ncamera.fov = 14;\n=======\ncamera.fov = 60;\n>>>>>>> REPLACE\n`,
      };
    case 'web_collapsed_zero_scale':
      return {
        js: `document.querySelectorAll('canvas').forEach(c => { c.style.transform = 'scale(0.02)'; });`,
        patch: `FILE: builds/web/${slug}/game.js\n<<<<<<< SEARCH\nroot.scale.setScalar(0.0);\n=======\nroot.scale.setScalar(1.0);\n>>>>>>> REPLACE\n`,
      };
    case 'web_floating_entity_offset':
      return {
        js: `document.querySelectorAll('canvas').forEach(c => { c.style.transform = 'translateY(-36%)'; });`,
        patch: `FILE: builds/web/${slug}/game.js\n<<<<<<< SEARCH\nplayer.position.y = 4.5;\n=======\nplayer.position.y = 0.7;\n>>>>>>> REPLACE\n`,
      };
    default: // web_frozen_black_clear
      return {
        js: `document.querySelectorAll('canvas').forEach(c => { c.style.opacity = '0.02'; });`,
        patch: `FILE: builds/web/${slug}/game.js\n<<<<<<< SEARCH\ngl.clearColor(0, 0, 0, 1); return;\n=======\ngl.clearColor(0.06, 0.12, 0.24, 1); renderFrame();\n>>>>>>> REPLACE\n`,
      };
  }
}

function build3dScenarioPair(idx, defectKind, slug) {
  const genres = ['platformer_3d', 'kart_racer', 'cozy_collect', 'beacon_quest', 'puzzle_physics', 'survival_arena', 'stealth_maze', 'rhythm_hop'];
  const genre = genres[idx % genres.length];
  const seedX = Number((((idx % 7) - 3) * 0.9).toFixed(2));
  const healthyBp = {
    schema: 'wishsmith.wishgraph/2',
    id: `vcf3d_${String(idx).padStart(4, '0')}`,
    title: `3D Scene ${slug} #${idx}`,
    genre,
    theme: { sky: '#1e3a5f', ground: '#2f855a', accent: '#38bdf8' },
    entities: [
      { id: 'Floor', kind: 'arena_floor', pos: [0, -0.25, 0], size: [26, 0.5, 26], color: '#2f855a' },
      { id: 'Player', kind: genre === 'kart_racer' ? 'player_kart' : 'player_walker', pos: [seedX, 0.7, 3.0], size: [0.9, 1.4, 0.9], color: '#38bdf8' },
      { id: 'Crate_1', kind: 'prop_crate', pos: [seedX - 2.2, 0.8, 0.0], size: [1.6, 1.6, 1.6], color: '#d97706' },
      { id: 'Orb_1', kind: 'collectible_orb', pos: [seedX + 2.0, 0.6, -1.0], size: [0.9, 0.9, 0.9], color: '#facc15' },
      { id: 'Goal', kind: 'goal_pedestal', pos: [0, 0.3, -5.0], size: [2.4, 0.6, 2.4], color: '#4ade80' },
    ],
    objectives: ['collect_all_orbs', 'reach_goal_pedestal'],
  };

  let healthyHtml = buildWishGraphWebHtml(healthyBp);
  let defectHtml = healthyHtml;
  let patch = 'NO_CHANGE_HEALTHY';

  if (defectKind === 'none') {
    const camX = Number((Math.sin(idx) * 2.5).toFixed(2));
    const altBp = structuredClone(healthyBp);
    altBp.entities[3].pos = [Number((seedX + Math.cos(idx) * 1.5).toFixed(2)), 0.7, -1.2];
    defectHtml = buildWishGraphWebHtml(altBp).replace('[STATE.player.x * 0.4, 9.5, STATE.player.z * 0.4 + 13.5]', `[${camX}, 8.8, 13.0]`);
    return { healthyHtml, defectHtml, patch, genre };
  }

  if (defectKind === 'gd3d_camera_inside_mesh') {
    defectHtml = healthyHtml.replace('[STATE.player.x * 0.4, 9.5, STATE.player.z * 0.4 + 13.5]', `[${seedX - 2.2}, 0.8, 0.0]`);
    patch = `FILE: builds/godot/${slug}/scripts/main.gd\n<<<<<<< SEARCH\ncam.position = Vector3(${seedX - 2.2}, 0.8, 0.0)\n=======\ncam.position = Vector3(0.0, 5.5, 10.5)\n>>>>>>> REPLACE\n`;
  } else if (defectKind === 'gd3d_zero_light_black_pbr') {
    defectHtml = healthyHtml.replace('max(0.25, dot(normalize(vNorm), L))', '0.01');
    patch = `FILE: builds/godot/${slug}/scripts/main.gd\n<<<<<<< SEARCH\nsun.light_energy = 0.0\n=======\nsun.light_energy = 1.25\n>>>>>>> REPLACE\n`;
  } else if (defectKind === 'gd3d_missing_albedo_magenta') {
    const bp2 = structuredClone(healthyBp);
    bp2.entities.forEach((e) => { if (e.id !== 'Floor') e.color = '#ff00ff'; });
    defectHtml = buildWishGraphWebHtml(bp2);
    patch = `FILE: builds/godot/${slug}/scripts/pantry_loader.gd\n<<<<<<< SEARCH\nmat.albedo_color = Color(1.0, 0.0, 1.0)\n=======\nmat.albedo_texture = load("res://assets/albedo.webp")\n>>>>>>> REPLACE\n`;
  } else if (defectKind === 'gd3d_z_fighting_coplanar') {
    const bp2 = structuredClone(healthyBp);
    bp2.entities[4].pos = [0, -0.02, -5.0];
    bp2.entities[4].size = [10, 0.5, 10];
    defectHtml = buildWishGraphWebHtml(bp2);
    patch = `FILE: builds/godot/${slug}/scripts/main.gd\n<<<<<<< SEARCH\ngoal.position = Vector3(0.0, -0.02, -5.0)\n=======\ngoal.position = Vector3(0.0, 0.3, -5.0)\n>>>>>>> REPLACE\n`;
  } else if (defectKind === 'gd3d_hud_occludes_center') {
    defectHtml = healthyHtml.replace('top: 12px; left: 12px;', 'top: 22%; left: 22%; width: 56%; height: 56%; background: #0f172a;');
    patch = `FILE: builds/godot/${slug}/scripts/main.gd\n<<<<<<< SEARCH\nhud_panel.set_anchors_preset(Control.PRESET_FULL_RECT)\n=======\nhud_panel.set_anchors_preset(Control.PRESET_TOP_LEFT)\n>>>>>>> REPLACE\n`;
  } else if (defectKind === 'gd3d_aspect_squish_clip') {
    defectHtml = healthyHtml.replace('width: 100%; height: 100%;', 'width: 240%; height: 42%;');
    patch = `FILE: builds/godot/${slug}/project.godot\n<<<<<<< SEARCH\nwindow/stretch/aspect="ignore"\n=======\nwindow/stretch/aspect="keep"\n>>>>>>> REPLACE\n`;
  } else if (defectKind === 'gd3d_floating_root_y') {
    const bp2 = structuredClone(healthyBp);
    bp2.entities[2].pos = [seedX - 2.2, 4.9, 0.0];
    defectHtml = buildWishGraphWebHtml(bp2);
    patch = `FILE: builds/godot/${slug}/scripts/main.gd\n<<<<<<< SEARCH\nprop.position.y = 4.9\n=======\nprop.position.y = 0.8\n>>>>>>> REPLACE\n`;
  } else { // gd3d_collapsed_zero_scale
    defectHtml = healthyHtml.replace('drawBox([STATE.player.x, STATE.player.y, STATE.player.z], playerEnt.size, playerEnt.color)', 'drawBox([STATE.player.x, STATE.player.y, STATE.player.z], [0,0,0], playerEnt.color)');
    patch = `FILE: builds/godot/${slug}/scripts/main.gd\n<<<<<<< SEARCH\nplayer.scale = Vector3.ZERO\n=======\nplayer.scale = Vector3.ONE\n>>>>>>> REPLACE\n`;
  }
  return { healthyHtml, defectHtml, patch, genre };
}

function buildSchedule(count, slugs) {
  const schedule = [];
  const negTarget = Math.round(count * 0.20); // 200 at count=1000
  const defectTotal = count - negTarget;     // 800 at count=1000
  for (let i = 0; i < defectTotal; i++) {
    const defectClass = ALL_20_DEFECT_CLASSES[i % ALL_20_DEFECT_CLASSES.length];
    const slug = slugs[i % slugs.length];
    const kind = WEB_2D_DEFECT_CLASSES.includes(defectClass) ? 'web2d' : 'gd3d';
    schedule.push({ idx: schedule.length, mode: kind, defectClass, slug });
  }
  for (let j = 0; j < negTarget; j++) {
    const slug = slugs[j % slugs.length];
    const kind = j < Math.round(negTarget * 0.75) ? 'web2d' : 'gd3d';
    schedule.push({ idx: schedule.length, mode: kind, defectClass: 'none', slug });
  }
  return schedule;
}

export async function captureVisualCounterfactuals({ count = 1000 } = {}) {
  const outRoot = join(RUNTIME_ROOT, 'rlvr_shards', 'visual_counterfactuals_1000');
  const tarOut = join(RUNTIME_ROOT, 'rlvr_shards', 'visual_counterfactuals_mmproj_1000.tar.zst');
  const legacyTarOut = join(RUNTIME_ROOT, 'rlvr_shards', 'visual_counterfactuals_mmproj.tar.zst');
  mkdirSync(outRoot, { recursive: true });

  const slugs = getAllGameSlugs();
  if (slugs.length < 150) {
    throw new Error(`Expected >= 150 builds/web games, got ${slugs.length}`);
  }
  const schedule = buildSchedule(count, slugs);

  const lease = await acquireGpuLease('ModeC_VulkanWebGL', 'visual-counterfactuals');
  const ud = mkdtempSync(join(tmpdir(), 'ws-vcf-'));
  const htmlMap = new Map();
  const webRoot = join(ROOT, 'builds', 'web');

  const srv = createServer((req, res) => {
    const clean = decodeURIComponent((req.url || '/').split('?')[0]).replace(/^\/+/, '');
    if (htmlMap.has(clean)) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(htmlMap.get(clean));
      return;
    }
    if (clean.startsWith('game/')) {
      const rel = clean.slice(5);
      const fp = resolve(webRoot, rel);
      if (fp.startsWith(webRoot) && existsSync(fp)) {
        res.writeHead(200, { 'Content-Type': MIME[extname(fp)] || 'application/octet-stream' });
        res.end(readFileSync(fp));
        return;
      }
    }
    res.writeHead(404); res.end();
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const port = srv.address().port;
  const dbgPort = 9880 + Math.floor(Math.random() * 90);

  const chrome = spawn(CHROME, [
    '--headless=new', '--use-gl=angle', '--use-angle=vulkan', '--enable-features=Vulkan',
    '--enable-webgl', '--ignore-gpu-blocklist', '--no-first-run', '--no-default-browser-check',
    '--window-size=512,512', `--remote-debugging-port=${dbgPort}`, `--user-data-dir=${ud}`, 'about:blank',
  ], { stdio: 'ignore' });
  registerChildPid(chrome.pid, 'visual-counterfactuals');

  const manifest = [];
  try {
    let wsUrl = null;
    for (let i = 0; i < 40; i++) {
      try {
        const list = await (await fetch(`http://127.0.0.1:${dbgPort}/json/list`)).json();
        const p = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
        if (p) { wsUrl = p.webSocketDebuggerUrl; break; }
      } catch {}
      await new Promise((r) => setTimeout(r, 150));
    }
    const ws = new WebSocket(wsUrl);
    await new Promise((r) => ws.addEventListener('open', r, { once: true }));
    let nid = 1;
    const send = (method, params = {}) => new Promise((res, rej) => {
      const id = nid++;
      const to = setTimeout(() => rej(new Error(`CDP timeout ${method}`)), 15000);
      const fn = (ev) => {
        const m = JSON.parse(ev.data);
        if (m.id === id) { ws.removeEventListener('message', fn); clearTimeout(to); if (m.error) rej(new Error(m.error.message)); else res(m.result); }
      };
      ws.addEventListener('message', fn);
      ws.send(JSON.stringify({ id, method, params }));
    });
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 512, height: 512, deviceScaleFactor: 1, mobile: false });

    const rProbe = await send('Runtime.evaluate', {
      expression: `(() => { const c = document.createElement('canvas'); const g = c.getContext('webgl2'); const d = g?.getExtension('WEBGL_debug_renderer_info'); return d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : ''; })()`,
      returnByValue: true,
    });
    assertHardwareRtx5050Renderer(rProbe?.result?.value);

    for (const item of schedule) {
      if (item.idx > 0 && item.idx % 120 === 0) {
        const gh = getGpuHealth();
        if (gh.temp_c > 82) {
          console.log(`[vcf] Thermal guard pause (20s) at ${gh.temp_c}C...`);
          await new Promise((r) => setTimeout(r, 20000));
        }
      }
      const id = `vcf_${String(item.idx).padStart(4, '0')}`;
      const caseDir = join(outRoot, id);
      if (existsSync(join(caseDir, 'healthy.png')) && existsSync(join(caseDir, 'defect.png')) && existsSync(join(caseDir, 'dom_aabb.json'))) {
        manifest.push({ id, slug: item.slug, mode: item.mode, defect_class: item.defectClass });
        continue;
      }
      mkdirSync(caseDir, { recursive: true });

      let patchText = 'NO_CHANGE_HEALTHY';
      let extraMeta = {};
      if (item.mode === 'web2d') {
        await send('Page.navigate', { url: `http://127.0.0.1:${port}/game/${item.slug}/index.html` });
        await new Promise((r) => setTimeout(r, 110));
        const hShot = await send('Page.captureScreenshot', { format: 'png' });
        writeFileSync(join(caseDir, 'healthy.png'), Buffer.from(hShot.data, 'base64'));

        if (item.defectClass === 'none') {
          await new Promise((r) => setTimeout(r, 120));
        } else {
          const inj = buildWebFaultInjection(item.defectClass, item.slug);
          patchText = inj.patch;
          await send('Runtime.evaluate', { expression: inj.js });
          await new Promise((r) => setTimeout(r, 50));
        }
        const dShot = await send('Page.captureScreenshot', { format: 'png' });
        writeFileSync(join(caseDir, 'defect.png'), Buffer.from(dShot.data, 'base64'));
      } else {
        const sc3d = build3dScenarioPair(item.idx, item.defectClass, item.slug);
        patchText = sc3d.patch;
        extraMeta = { genre: sc3d.genre, godot_project_dir: `builds/godot/${item.slug}` };
        htmlMap.set('healthy.html', sc3d.healthyHtml);
        htmlMap.set('defect.html', sc3d.defectHtml);

        await send('Page.navigate', { url: `http://127.0.0.1:${port}/healthy.html` });
        await new Promise((r) => setTimeout(r, 85));
        const hShot = await send('Page.captureScreenshot', { format: 'png' });
        writeFileSync(join(caseDir, 'healthy.png'), Buffer.from(hShot.data, 'base64'));

        await send('Page.navigate', { url: `http://127.0.0.1:${port}/defect.html` });
        await new Promise((r) => setTimeout(r, 85));
        const dShot = await send('Page.captureScreenshot', { format: 'png' });
        writeFileSync(join(caseDir, 'defect.png'), Buffer.from(dShot.data, 'base64'));
      }

      const domEval = await send('Runtime.evaluate', {
        expression: `(() => {
          const cv = document.querySelector('canvas')?.getBoundingClientRect();
          const huds = [...document.querySelectorAll('[data-hud],.hud,#hud-tl,#score-box')].map(el => {
            const b = el.getBoundingClientRect();
            return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) };
          });
          return { viewport: [window.innerWidth, window.innerHeight], canvas: cv ? { x: Math.round(cv.x), y: Math.round(cv.y), w: Math.round(cv.width), h: Math.round(cv.height) } : null, huds, state: window.__WS_STATE || null };
        })()`,
        returnByValue: true,
      });

      writeFileSync(join(caseDir, 'dom_aabb.json'), JSON.stringify({
        schema: 'wishsmith.visual_counterfactual/2',
        generator: 'deterministic_compiler_zero_llm',
        id,
        source_game: item.slug,
        mode: item.mode,
        defect_class: item.defectClass,
        is_negative_control: item.defectClass === 'none',
        ...extraMeta,
        dom: domEval?.result?.value || {},
      }, null, 2), 'utf8');
      writeFileSync(join(caseDir, 'search_replace.patch'), patchText, 'utf8');
      manifest.push({ id, slug: item.slug, mode: item.mode, defect_class: item.defectClass });
    }
    ws.close();
  } finally {
    killTrackedPid(chrome.pid);
    srv.close();
    try { rmSync(ud, { recursive: true, force: true }); } catch {}
    lease.release();
  }

  // Enforce strict anti-clone distribution assertions
  const byClass = {};
  const uniqueGames = new Set();
  for (const m of manifest) {
    byClass[m.defect_class] = (byClass[m.defect_class] || 0) + 1;
    uniqueGames.add(m.slug);
  }
  const negControls = byClass.none || 0;
  const defectEntries = Object.entries(byClass).filter(([k]) => k !== 'none');
  const distinctDefectClasses = defectEntries.length;
  const maxPerDefectClass = Math.max(0, ...defectEntries.map(([, v]) => v));

  if (count >= 1000 && (distinctDefectClasses !== 20 || maxPerDefectClass > 40 || negControls !== 200 || uniqueGames.size < 150)) {
    throw new Error(`Anti-clone invariant failed: classes=${distinctDefectClasses}, maxPerClass=${maxPerDefectClass}, neg=${negControls}, games=${uniqueGames.size}`);
  }

  const audit = {
    schema: 'wishsmith.visual_counterfactual_manifest/2',
    ts: new Date().toISOString(),
    count: manifest.length,
    distinct_defect_classes: distinctDefectClasses,
    max_per_defect_class: maxPerDefectClass,
    negative_controls: negControls,
    unique_source_games: uniqueGames.size,
    class_counts: byClass,
    items: manifest,
  };
  writeFileSync(join(outRoot, 'manifest.json'), JSON.stringify(audit, null, 2), 'utf8');

  const rawTar = join(RUNTIME_ROOT, 'tmp', 'visual_counterfactuals_1000.tar');
  execFileSync('tar', ['-cf', rawTar, '-C', join(RUNTIME_ROOT, 'rlvr_shards'), 'visual_counterfactuals_1000'], { stdio: 'pipe' });
  const zstBuf = zstdCompressSync(readFileSync(rawTar));
  writeFileSync(tarOut, zstBuf);
  writeFileSync(legacyTarOut, zstBuf);
  try { rmSync(rawTar, { force: true }); } catch {}
  const sha = createHash('sha256').update(zstBuf).digest('hex');

  updateLedger((l) => {
    l.total_visual_counterfactuals = manifest.length;
  });
  return {
    count: manifest.length,
    distinct_defect_classes: distinctDefectClasses,
    max_per_defect_class: maxPerDefectClass,
    negative_controls: negControls,
    unique_source_games: uniqueGames.size,
    tar_zst: tarOut,
    bytes: zstBuf.length,
    sha256: sha,
  };
}

if (process.argv[1]?.endsWith('capture_visual_counterfactuals.mjs')) {
  const nIdx = process.argv.indexOf('--count');
  const count = nIdx !== -1 ? Number(process.argv[nIdx + 1] || 1000) : 1000;
  const res = await captureVisualCounterfactuals({ count });
  console.log('VISUAL_COUNTERFACTUALS_OK', JSON.stringify(res));
}
