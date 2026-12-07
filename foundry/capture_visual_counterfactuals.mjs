// SPDX-License-Identifier: Apache-2.0
/**
 * Tier-3 Visual Counterfactual Generator (`capture_visual_counterfactuals.mjs`).
 * Deterministically injects 6 real visual/spatial defect classes into WishGraph v2 scenes,
 * captures paired 512x512 RTX 5050 Vulkan WebGL2 renders (`healthy.png` vs `defect.png`),
 * extracts DOM + 3D AABB metadata (`dom_aabb.json`), and pairs exact minimal `search_replace.patch`.
 */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { zstdCompressSync } from 'node:zlib';
import { acquireGpuLease, assertHardwareRtx5050Renderer, RUNTIME_ROOT } from './gpu_lease.mjs';
import { killTrackedPid, registerChildPid } from './child_pids.mjs';
import { buildWishGraphWebHtml } from './wishgraph_v2/compile_web.mjs';
import { updateLedger } from './shift_clock.mjs';

const CHROME = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

export const DEFECT_CLASSES = [
  'floating_entity',
  'frustum_camera_clip',
  'offscreen_hud_overlap',
  'z_fighting_floor',
  'dark_unlit_scene',
  'collapsed_zero_scale',
];

function buildScenarioPair(idx) {
  const defectKind = DEFECT_CLASSES[idx % DEFECT_CLASSES.length];
  const seedX = ((idx % 5) - 2) * 1.1;
  const healthyBp = {
    schema: 'wishsmith.wishgraph/2',
    id: `vcf_scene_${String(idx).padStart(4, '0')}`,
    title: `Visual CF Arena #${idx}`,
    genre: 'platformer_3d',
    theme: { sky: '#1e3a5f', ground: '#2f855a', accent: '#38bdf8' },
    entities: [
      { id: 'Floor', kind: 'arena_floor', pos: [0, -0.25, 0], size: [26, 0.5, 26], color: '#2f855a' },
      { id: 'Player', kind: 'player_walker', pos: [seedX, 0.7, 3.0], size: [0.9, 1.4, 0.9], color: '#38bdf8' },
      { id: 'Crate_1', kind: 'prop_crate', pos: [seedX - 2.5, 0.8, 0.0], size: [1.6, 1.6, 1.6], color: '#d97706' },
      { id: 'Orb_1', kind: 'collectible_orb', pos: [seedX + 2.0, 0.6, -1.0], size: [0.9, 0.9, 0.9], color: '#facc15' },
      { id: 'Goal', kind: 'goal_pedestal', pos: [0, 0.3, -5.0], size: [2.4, 0.6, 2.4], color: '#4ade80' },
    ],
    objectives: ['collect_all_orbs', 'reach_goal_pedestal'],
  };

  let healthyHtml = buildWishGraphWebHtml(healthyBp);
  let defectHtml = healthyHtml;
  let patch = '';

  if (defectKind === 'floating_entity') {
    const bp2 = structuredClone(healthyBp);
    bp2.entities[2].pos = [seedX - 2.5, 4.8, 0.0];
    defectHtml = buildWishGraphWebHtml(bp2);
    patch = `FILE: index.html\n<<<<<<< SEARCH\n"pos":[${seedX - 2.5},4.8,0]\n=======\n"pos":[${seedX - 2.5},0.8,0]\n>>>>>>> REPLACE\n`;
  } else if (defectKind === 'frustum_camera_clip') {
    defectHtml = healthyHtml.replace('[STATE.player.x * 0.4, 9.5, STATE.player.z * 0.4 + 13.5]', '[0, 0.4, 0.5]');
    patch = `FILE: index.html\n<<<<<<< SEARCH\n[0, 0.4, 0.5]\n=======\n[STATE.player.x * 0.4, 9.5, STATE.player.z * 0.4 + 13.5]\n>>>>>>> REPLACE\n`;
  } else if (defectKind === 'offscreen_hud_overlap') {
    defectHtml = healthyHtml.replace('top: 12px; left: 12px;', 'top: -42px; left: -120px;');
    patch = `FILE: index.html\n<<<<<<< SEARCH\ntop: -42px; left: -120px;\n=======\ntop: 12px; left: 12px;\n>>>>>>> REPLACE\n`;
  } else if (defectKind === 'z_fighting_floor') {
    const bp2 = structuredClone(healthyBp);
    bp2.entities[4].pos = [0, -0.02, -5.0];
    bp2.entities[4].size = [10, 0.5, 10];
    defectHtml = buildWishGraphWebHtml(bp2);
    patch = `FILE: index.html\n<<<<<<< SEARCH\n"pos":[0,-0.02,-5],"size":[10,0.5,10]\n=======\n"pos":[0,0.3,-5],"size":[2.4,0.6,2.4]\n>>>>>>> REPLACE\n`;
  } else if (defectKind === 'dark_unlit_scene') {
    defectHtml = healthyHtml.replace('max(0.25, dot(normalize(vNorm), L))', '0.01');
    patch = `FILE: index.html\n<<<<<<< SEARCH\nfloat ndl = 0.01;\n=======\nfloat ndl = max(0.25, dot(normalize(vNorm), L));\n>>>>>>> REPLACE\n`;
  } else if (defectKind === 'collapsed_zero_scale') {
    defectHtml = healthyHtml.replace('drawBox([STATE.player.x, STATE.player.y, STATE.player.z], playerEnt.size, playerEnt.color)', 'drawBox([STATE.player.x, STATE.player.y, STATE.player.z], [0,0,0], playerEnt.color)');
    patch = `FILE: index.html\n<<<<<<< SEARCH\ndrawBox([STATE.player.x, STATE.player.y, STATE.player.z], [0,0,0], playerEnt.color)\n=======\ndrawBox([STATE.player.x, STATE.player.y, STATE.player.z], playerEnt.size, playerEnt.color)\n>>>>>>> REPLACE\n`;
  }

  return { id: healthyBp.id, defectKind, prompt: `Repair visual defect '${defectKind}' in 3D WebGL2 scene ${healthyBp.id}.`, healthyHtml, defectHtml, patch };
}

export async function captureVisualCounterfactuals({ count = 100 } = {}) {
  const outRoot = join(RUNTIME_ROOT, 'rlvr_shards', 'visual_counterfactuals');
  const tarOut = join(RUNTIME_ROOT, 'rlvr_shards', 'visual_counterfactuals_mmproj.tar.zst');
  mkdirSync(outRoot, { recursive: true });

  const lease = await acquireGpuLease('ModeC_VulkanWebGL', 'visual-counterfactuals');
  const ud = mkdtempSync(join(tmpdir(), 'ws-vcf-'));
  const htmlMap = new Map();

  const srv = createServer((req, res) => {
    const clean = (req.url || '/').replace(/^\/+/, '');
    if (htmlMap.has(clean)) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(htmlMap.get(clean));
      return;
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
      const to = setTimeout(() => rej(new Error(`CDP timeout ${method}`)), 12000);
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

    for (let i = 0; i < count; i++) {
      const sc = buildScenarioPair(i);
      const caseDir = join(outRoot, sc.id);
      if (existsSync(join(caseDir, 'healthy.png')) && existsSync(join(caseDir, 'defect.png')) && existsSync(join(caseDir, 'search_replace.patch'))) {
        manifest.push({ id: sc.id, defect_kind: sc.defectKind });
        continue;
      }
      mkdirSync(caseDir, { recursive: true });
      htmlMap.set('healthy.html', sc.healthyHtml);
      htmlMap.set('defect.html', sc.defectHtml);

      await send('Page.navigate', { url: `http://127.0.0.1:${port}/healthy.html` });
      await new Promise((r) => setTimeout(r, 120));
      const hShot = await send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(join(caseDir, 'healthy.png'), Buffer.from(hShot.data, 'base64'));

      await send('Page.navigate', { url: `http://127.0.0.1:${port}/defect.html` });
      await new Promise((r) => setTimeout(r, 120));
      const dShot = await send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(join(caseDir, 'defect.png'), Buffer.from(dShot.data, 'base64'));

      const domEval = await send('Runtime.evaluate', {
        expression: `(() => {
          const hud = document.getElementById('hud')?.getBoundingClientRect();
          return { viewport: [window.innerWidth, window.innerHeight], hud: hud ? { x: hud.x, y: hud.y, w: hud.width, h: hud.height } : null, state: window.__WS_STATE || null };
        })()`,
        returnByValue: true,
      });
      writeFileSync(join(caseDir, 'dom_aabb.json'), JSON.stringify({
        schema: 'wishsmith.visual_counterfactual/1',
        generator: 'deterministic_compiler_zero_llm',
        id: sc.id,
        defect_kind: sc.defectKind,
        prompt: sc.prompt,
        dom: domEval?.result?.value || {},
      }, null, 2), 'utf8');
      writeFileSync(join(caseDir, 'search_replace.patch'), sc.patch, 'utf8');
      manifest.push({ id: sc.id, defect_kind: sc.defectKind });
    }
    ws.close();
  } finally {
    killTrackedPid(chrome.pid);
    srv.close();
    try { rmSync(ud, { recursive: true, force: true }); } catch {}
    lease.release();
  }

  writeFileSync(join(outRoot, 'manifest.json'), JSON.stringify({ count: manifest.length, items: manifest }, null, 2), 'utf8');
  // Create tar then zstd-compress with Node 26 zlib
  const rawTar = join(RUNTIME_ROOT, 'tmp', 'visual_counterfactuals.tar');
  execFileSync('tar', ['-cf', rawTar, '-C', join(RUNTIME_ROOT, 'rlvr_shards'), 'visual_counterfactuals'], { stdio: 'pipe' });
  const zstBuf = zstdCompressSync(readFileSync(rawTar));
  writeFileSync(tarOut, zstBuf);
  try { rmSync(rawTar, { force: true }); } catch {}
  const sha = createHash('sha256').update(zstBuf).digest('hex');

  updateLedger((l) => {
    l.total_visual_counterfactuals = (l.total_visual_counterfactuals || 0) + manifest.length;
  });
  return { count: manifest.length, tar_zst: tarOut, bytes: zstBuf.length, sha256: sha };
}

if (process.argv[1]?.endsWith('capture_visual_counterfactuals.mjs')) {
  const nIdx = process.argv.indexOf('--count');
  const count = nIdx !== -1 ? Number(process.argv[nIdx + 1] || 100) : 100;
  const res = await captureVisualCounterfactuals({ count });
  console.log('VISUAL_COUNTERFACTUALS_OK', JSON.stringify(res));
}
