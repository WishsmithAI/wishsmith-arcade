#!/usr/bin/env node
// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Real-GPU RTX 5060 Chromium WebGL2 4-Panel Visual Critic (Objective 0-100 Gate >= 96/100):
//   - Authenticates to /foundry-lab/ via local secrets/foundry_lab_passcode.json (`X-Wishsmith-Foundry-Key`)
//     against a local COI preview server backed by dist_public_pages (or remote --url).
//   - Captures deterministic 1280x720 screenshots + live DOM & WebGL2 telemetry for all 4 Flagships:
//       voxel_frontier_ps2, bramble_warp_hub_ps1, skybridge_ace_wing_ps2, calm_aac_discovery_island
//   - Synthesizes a zero-dep 1280x720 2x2 4-panel composite PNG per world inside headless Chromium:
//       [TL] Beauty Render   | [TR] Linearized Depth / Luminance Heatmap + Sobel Edges
//       [BL] HUD + Safe-Zone | [BR] Set-of-Mark (SoM) Bounding-Box Overlay
//   - Computes an honest, zero-yes-man 0-100 objective score + structured defect tickets
//     (`camera_fov`, `glb_binding_needed`, `texture_atlas_needed`, `hud_spacing`) for any world < 96/100.
//   - Optional --score-mmproj sends read-only HTTP request to local http://127.0.0.1:18080/v1/chat/completions
//     strictly when /health returns HTTP 200 (never spawns or loads models).

import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { renderFoundryLabHtml } from './portal_templates/foundry_lab_template.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const PUBLIC_PORTAL_DIR = path.join(REPO_ROOT, 'public_portal');
const DIST_PORTAL_DIR = path.join(REPO_ROOT, 'dist_public_pages');
const DEFAULT_SECRET_PATH = path.resolve(REPO_ROOT, '..', '..', 'secrets', 'foundry_lab_passcode.json');
const DEFAULT_OUT_DIR = path.resolve(REPO_ROOT, '..', 'wishsmith-forge', 'cache', 'visual_critic_4panel');

export const FLAGSHIP_SLUGS = Object.freeze([
  'voxel_frontier_ps2',
  'bramble_warp_hub_ps1',
  'skybridge_ace_wing_ps2',
  'calm_aac_discovery_island',
]);

export const UNIFIED_16_SLUGS = Object.freeze([
  'sunmeadow_cozy_village_3d',
  'prism_arena_blaster_3d',
  'tether_duo_foundry_3d',
  'starling_sanctuary_pets_3d',
  'hearthside_kitchen_tycoon_3d',
  'ember_crypt_lockkey_3d',
  'starfall_horde_survivor_3d',
  'gearworks_factory_belt_3d',
  'bastion_lane_defense_3d',
  'sunset_circuit_kart_3d',
  'turbo_mech_arena_sports_3d',
  'solaris_colony_builder_3d',
  'runic_tabletop_deck_3d',
  'spotlight_rhythm_stage_3d',
  'portal_vault_sokoban_3d',
  'clocktower_stealth_mystery_3d',
]);

export const ALL_20_SLUGS = Object.freeze([...FLAGSHIP_SLUGS, ...UNIFIED_16_SLUGS]);

export const KERNEL_SOURCE_MAP = Object.freeze({
  voxel_frontier_ps2: 'assets/play/kernels/voxel_survival_kernel.js',
  bramble_warp_hub_ps1: 'assets/play/kernels/corridor_platformer_kernel.js',
  skybridge_ace_wing_ps2: 'assets/play/kernels/aero_flight_kernel.js',
  calm_aac_discovery_island: 'assets/play/kernels/g20_calm_aac_hooks.js',
  ...Object.fromEntries(UNIFIED_16_SLUGS.map((s) => [s, 'assets/play/kernels/shared_16genre_3d_rigs.js'])),
});

export const VISUAL_GATE_THRESHOLD = 96;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.wasm': 'application/wasm',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.bin': 'application/octet-stream',
  '.ktx2': 'image/ktx2',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
};

function findChromeBinary() {
  const candidates = [
    process.env.CHROME_BIN,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ];
  return candidates.find((p) => p && fs.existsSync(p)) || null;
}

function loadFoundrySecret(secretPath = DEFAULT_SECRET_PATH) {
  if (!fs.existsSync(secretPath)) {
    throw new Error(`Missing Foundry Lab passcode file: ${secretPath}`);
  }
  const parsed = JSON.parse(fs.readFileSync(secretPath, 'utf8'));
  if (!parsed?.passcode || !parsed?.salt || !parsed?.sha256Hex) {
    throw new Error(`Invalid foundry_lab_passcode.json schema in ${secretPath}`);
  }
  const verifyHex = crypto.createHash('sha256').update(parsed.salt + parsed.passcode, 'utf8').digest('hex');
  if (verifyHex !== parsed.sha256Hex) {
    throw new Error('foundry_lab_passcode.json SHA-256 self-check mismatch');
  }
  return parsed;
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function buildFallbackFoundryHtml() {
  const cfgPath = path.join(PUBLIC_PORTAL_DIR, 'site_config.json');
  const cfg = fs.existsSync(cfgPath)
    ? JSON.parse(fs.readFileSync(cfgPath, 'utf8'))
    : {
        entityName: 'Wishsmith AI',
        legalName: 'Wishsmith AI',
        canonicalOrigin: 'https://wishsmith.ai',
        packsCdnOrigin: 'https://packs.wishsmith.ai',
        contacts: { support: 'support@wishsmith.ai', legal: 'legal@wishsmith.ai', dmca: 'dmca@wishsmith.ai' },
      };
  cfg.entityName = cfg.entityName || cfg.legalName || 'Wishsmith AI';
  return renderFoundryLabHtml(cfg, {
    escapeHtml,
    renderBrandIcons: () => '',
    renderFooter: () => '<footer><small>Wishsmith AI Foundry Preview</small></footer>',
  });
}

function startLocalPreviewServer(secret) {
  const staticRoot = fs.existsSync(DIST_PORTAL_DIR) ? DIST_PORTAL_DIR : PUBLIC_PORTAL_DIR;
  const fallbackHtml = buildFallbackFoundryHtml();

  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
      const pathname = decodeURIComponent(reqUrl.pathname);
      const baseHeaders = {
        'Cross-Origin-Opener-Policy': 'same-origin',
        'Cross-Origin-Embedder-Policy': 'require-corp',
        'Cross-Origin-Resource-Policy': 'same-site',
        'X-Robots-Tag': 'noindex, nofollow, noarchive',
        'Cache-Control': 'private, no-store, no-transform',
      };

      if (pathname === '/foundry-lab' || pathname === '/foundry-lab/' || pathname === '/foundry-lab/index.html') {
        const keyHeader = String(req.headers['x-wishsmith-foundry-key'] || '').trim();
        const cookieHdr = String(req.headers.cookie || '');
        const cookieOk = cookieHdr.includes(`ws_foundry_auth=${secret.sha256Hex}`);
        const digest = keyHeader ? crypto.createHash('sha256').update(secret.salt + keyHeader, 'utf8').digest('hex') : '';
        if (!cookieOk && (!keyHeader || digest !== secret.sha256Hex)) {
          res.writeHead(401, { ...baseHeaders, 'Content-Type': 'text/html; charset=utf-8' });
          res.end('<!DOCTYPE html><title>401 Unauthorized</title><p>Foundry passcode required.</p>');
          return;
        }
        const diskHtml = path.join(staticRoot, 'foundry-lab', 'index.html');
        const html = fs.existsSync(diskHtml) ? fs.readFileSync(diskHtml, 'utf8') : fallbackHtml;
        res.writeHead(200, { ...baseHeaders, 'Content-Type': 'text/html; charset=utf-8' });
        res.end(html);
        return;
      }

      const rel = pathname.replace(/^\/+/, '');
      const candidates = [path.join(staticRoot, rel), path.join(PUBLIC_PORTAL_DIR, rel)];
      const hit = candidates.find((p) => {
        const resolved = path.resolve(p);
        return (
          (resolved.startsWith(path.resolve(staticRoot)) || resolved.startsWith(path.resolve(PUBLIC_PORTAL_DIR))) &&
          fs.existsSync(resolved) &&
          fs.statSync(resolved).isFile()
        );
      });
      if (hit) {
        const ext = path.extname(hit).toLowerCase();
        res.writeHead(200, { ...baseHeaders, 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
        res.end(fs.readFileSync(hit));
        return;
      }

      res.writeHead(404, { ...baseHeaders, 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, origin: `http://127.0.0.1:${addr.port}`, staticRoot });
    });
  });
}

// Read-only static craft probe on the served kernel source to count raw procedural geometry constructors
// vs GLB/atlas asset references and console bus wiring (combined with live WebGL2/network telemetry).
function inspectKernelSourceCraft(slug, staticRoot) {
  const relPath = KERNEL_SOURCE_MAP[slug];
  if (!relPath) {
    return {
      sourceFound: false,
      sourcePath: null,
      rawPrimitiveConstructors: 0,
      primitiveBreakdown: {},
      glbSourceReferences: 0,
      textureSourceReferences: 0,
      usesConsoleJuiceBus: false,
      usesSpatialAudioBus: false,
      usesMemoryCard: false,
      usesVoxelGreedyMesher: false,
    };
  }
  const candidates = [path.join(staticRoot || DIST_PORTAL_DIR, relPath), path.join(PUBLIC_PORTAL_DIR, relPath)];
  const hit = candidates.find((p) => fs.existsSync(p));
  if (!hit) {
    return {
      sourceFound: false,
      sourcePath: null,
      rawPrimitiveConstructors: 0,
      primitiveBreakdown: {},
      glbSourceReferences: 0,
      textureSourceReferences: 0,
      usesConsoleJuiceBus: false,
      usesSpatialAudioBus: false,
      usesMemoryCard: false,
      usesVoxelGreedyMesher: false,
    };
  }
  const src = fs.readFileSync(hit, 'utf8');
  const primTypes = [
    'BoxGeometry',
    'ConeGeometry',
    'CylinderGeometry',
    'SphereGeometry',
    'IcosahedronGeometry',
    'OctahedronGeometry',
    'DodecahedronGeometry',
    'TorusGeometry',
    'CapsuleGeometry',
  ];
  const breakdown = {};
  let totalPrimitives = 0;
  for (const pt of primTypes) {
    const matches = src.match(new RegExp(`new\\s+THREE\\.${pt}\\b`, 'g'));
    const count = matches ? matches.length : 0;
    if (count > 0) breakdown[pt] = count;
    totalPrimitives += count;
  }
  const glbMatches = src.match(/GLTFLoader|loadGLB|loadGlb|loadSmartGlb|\.glb\b|\.gltf\b/g) || [];
  const texMatches = src.match(/TextureLoader|CanvasTexture|DataTexture|KTX2Loader|loadTexture|createTextureAtlas|\.png\b|\.webp\b|\.ktx2\b/g) || [];

  return {
    sourceFound: true,
    sourcePath: hit,
    rawPrimitiveConstructors: totalPrimitives,
    primitiveBreakdown: breakdown,
    glbSourceReferences: glbMatches.length,
    textureSourceReferences: texMatches.length,
    usesConsoleJuiceBus: /console_juice_bus|createConsoleJuiceBus/.test(src),
    usesSpatialAudioBus: /spatial_audio_bus|createSpatialAudioBus/.test(src),
    usesMemoryCard: /memoryCard|ConsoleMemoryCard|saveMemoryCard/.test(src),
    usesVoxelGreedyMesher: /Greedy|greedy|CHUNK_X|meshChunk/.test(src),
  };
}

// Injected before page scripts run: preserves WebGL2 drawing buffer for deterministic beauty reads,
// instruments draw calls, triangles, texture bindings, high-res texture uploads, GLB fetches, and RAF pacing.
const VISUAL_CRITIC_INSTRUMENTATION_SCRIPT = `
(() => {
  const probe = {
    frameCalls: 0,
    frameTriangles: 0,
    frameTexturedCalls: 0,
    lastFrameCalls: 0,
    lastFrameTriangles: 0,
    lastFrameTexturedCalls: 0,
    liveBuffers: 0,
    liveTextures: 0,
    texUploads: 0,
    highResTexUploads: 0,
    maxTexDim: 0,
    activeTexUnit: 0,
    unit0BoundThisDraw: false,
    rendererString: 'unknown',
    isSoftware: false,
    frameDeltas: [],
    lastRafTs: 0,
    glbUrlsRequested: [],
    glbUrlsLoaded: [],
    textureUrlsLoaded: [],
    resetForWorld() {
      this.frameCalls = 0;
      this.frameTriangles = 0;
      this.frameTexturedCalls = 0;
      this.lastFrameCalls = 0;
      this.lastFrameTriangles = 0;
      this.lastFrameTexturedCalls = 0;
      this.texUploads = 0;
      this.highResTexUploads = 0;
      this.maxTexDim = 0;
      this.frameDeltas = [];
      this.glbUrlsRequested = [];
      this.glbUrlsLoaded = [];
      this.textureUrlsLoaded = [];
    }
  };
  window.__WISHSMITH_VISUAL_PROBE__ = probe;

  const origFetch = window.fetch;
  if (typeof origFetch === 'function') {
    window.fetch = function (input, init) {
      const url = typeof input === 'string' ? input : (input && input.url ? input.url : '');
      const isGlb = /\\.(glb|gltf)(\\?|$)/i.test(url);
      const isTex = /\\.(png|webp|jpg|jpeg|ktx2)(\\?|$)/i.test(url);
      if (isGlb && !probe.glbUrlsRequested.includes(url)) probe.glbUrlsRequested.push(url);
      return origFetch.apply(this, arguments).then((resp) => {
        if (resp && resp.ok) {
          if (isGlb && !probe.glbUrlsLoaded.includes(url)) probe.glbUrlsLoaded.push(url);
          if (isTex && !probe.textureUrlsLoaded.includes(url)) probe.textureUrlsLoaded.push(url);
        }
        return resp;
      });
    };
  }

  function patchProto(proto) {
    if (!proto || proto.__wsVisualPatched) return;
    proto.__wsVisualPatched = true;

    const origActiveTexture = proto.activeTexture;
    if (origActiveTexture) {
      proto.activeTexture = function (unit) {
        probe.activeTexUnit = Math.max(0, (unit || 33984) - 33984);
        return origActiveTexture.apply(this, arguments);
      };
    }

    const origUseProgram = proto.useProgram;
    if (origUseProgram) {
      proto.useProgram = function () {
        probe.unit0BoundThisDraw = false;
        return origUseProgram.apply(this, arguments);
      };
    }

    const origBindTexture = proto.bindTexture;
    if (origBindTexture) {
      proto.bindTexture = function (target, texture) {
        if (probe.activeTexUnit === 0) {
          probe.unit0BoundThisDraw = Boolean(texture);
        }
        return origBindTexture.apply(this, arguments);
      };
    }

    const origTexImage2D = proto.texImage2D;
    if (origTexImage2D) {
      proto.texImage2D = function () {
        probe.texUploads += 1;
        let w = 0;
        let h = 0;
        if (arguments.length >= 9 && typeof arguments[3] === 'number' && typeof arguments[4] === 'number') {
          w = arguments[3];
          h = arguments[4];
        } else if (arguments.length >= 6 && arguments[5]) {
          const src = arguments[5];
          w = src.width || src.videoWidth || src.naturalWidth || 0;
          h = src.height || src.videoHeight || src.naturalHeight || 0;
        }
        const maxD = Math.max(w, h);
        if (maxD > probe.maxTexDim) probe.maxTexDim = maxD;
        if (maxD >= 256) probe.highResTexUploads += 1;
        return origTexImage2D.apply(this, arguments);
      };
    }

    const origTexStorage2D = proto.texStorage2D;
    if (origTexStorage2D) {
      proto.texStorage2D = function (target, levels, internalformat, width, height) {
        probe.texUploads += 1;
        const maxD = Math.max(Number(width) || 0, Number(height) || 0);
        if (maxD > probe.maxTexDim) probe.maxTexDim = maxD;
        if (maxD >= 256) probe.highResTexUploads += 1;
        return origTexStorage2D.apply(this, arguments);
      };
    }

    const origTexSubImage2D = proto.texSubImage2D;
    if (origTexSubImage2D) {
      proto.texSubImage2D = function () {
        probe.texUploads += 1;
        let w = 0;
        let h = 0;
        if (arguments.length >= 9 && typeof arguments[4] === 'number' && typeof arguments[5] === 'number') {
          w = arguments[4];
          h = arguments[5];
        } else if (arguments.length >= 7 && arguments[6]) {
          const src = arguments[6];
          w = src.width || src.videoWidth || src.naturalWidth || 0;
          h = src.height || src.videoHeight || src.naturalHeight || 0;
        }
        const maxD = Math.max(w, h);
        if (maxD > probe.maxTexDim) probe.maxTexDim = maxD;
        if (maxD >= 256) probe.highResTexUploads += 1;
        return origTexSubImage2D.apply(this, arguments);
      };
    }

    const origDrawElements = proto.drawElements;
    if (origDrawElements) {
      proto.drawElements = function (mode, count) {
        probe.frameCalls += 1;
        if (probe.unit0BoundThisDraw) probe.frameTexturedCalls += 1;
        probe.unit0BoundThisDraw = false;
        if (mode === 4) probe.frameTriangles += Math.floor((count || 0) / 3);
        else if (mode === 5 || mode === 6) probe.frameTriangles += Math.max(0, (count || 0) - 2);
        return origDrawElements.apply(this, arguments);
      };
    }

    const origDrawArrays = proto.drawArrays;
    if (origDrawArrays) {
      proto.drawArrays = function (mode, first, count) {
        probe.frameCalls += 1;
        if (probe.unit0BoundThisDraw) probe.frameTexturedCalls += 1;
        probe.unit0BoundThisDraw = false;
        if (mode === 4) probe.frameTriangles += Math.floor((count || 0) / 3);
        else if (mode === 5 || mode === 6) probe.frameTriangles += Math.max(0, (count || 0) - 2);
        return origDrawArrays.apply(this, arguments);
      };
    }

    const origDrawElementsInst = proto.drawElementsInstanced;
    if (origDrawElementsInst) {
      proto.drawElementsInstanced = function (mode, count, type, offset, instanceCount) {
        probe.frameCalls += 1;
        if (probe.unit0BoundThisDraw) probe.frameTexturedCalls += 1;
        probe.unit0BoundThisDraw = false;
        const mult = Math.max(1, instanceCount || 1);
        if (mode === 4) probe.frameTriangles += Math.floor((count || 0) / 3) * mult;
        return origDrawElementsInst.apply(this, arguments);
      };
    }

    const origCreateBuf = proto.createBuffer;
    const origDeleteBuf = proto.deleteBuffer;
    if (origCreateBuf && origDeleteBuf) {
      proto.createBuffer = function () { probe.liveBuffers += 1; return origCreateBuf.apply(this, arguments); };
      proto.deleteBuffer = function (b) { if (b) probe.liveBuffers = Math.max(0, probe.liveBuffers - 1); return origDeleteBuf.apply(this, arguments); };
    }

    const origCreateTex = proto.createTexture;
    const origDeleteTex = proto.deleteTexture;
    if (origCreateTex && origDeleteTex) {
      proto.createTexture = function () { probe.liveTextures += 1; return origCreateTex.apply(this, arguments); };
      proto.deleteTexture = function (t) { if (t) probe.liveTextures = Math.max(0, probe.liveTextures - 1); return origDeleteTex.apply(this, arguments); };
    }
  }

  if (typeof WebGL2RenderingContext !== 'undefined') patchProto(WebGL2RenderingContext.prototype);
  if (typeof WebGLRenderingContext !== 'undefined') patchProto(WebGLRenderingContext.prototype);

  const origGetContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, attrs) {
    let finalAttrs = attrs;
    if (type === 'webgl2' || type === 'webgl') {
      finalAttrs = Object.assign({}, attrs || {}, { preserveDrawingBuffer: true });
    }
    const ctx = origGetContext.call(this, type, finalAttrs);
    if (ctx && (type === 'webgl2' || type === 'webgl')) {
      probe.unit0BoundThisDraw = false;
      probe.activeTexUnit = 0;
      try {
        const dbg = ctx.getExtension('WEBGL_debug_renderer_info');
        const raw = dbg ? ctx.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : ctx.getParameter(ctx.RENDERER);
        if (raw) {
          probe.rendererString = String(raw);
          probe.isSoftware = /swiftshader|llvmpipe|software|basic render|mesa offscreen/i.test(probe.rendererString);
        }
      } catch (_e) {}
    }
    return ctx;
  };

  function tick(ts) {
    if (probe.lastRafTs > 0) {
      const dt = ts - probe.lastRafTs;
      if (dt > 0 && dt < 250) {
        probe.frameDeltas.push(dt);
        if (probe.frameDeltas.length > 180) probe.frameDeltas.shift();
      }
    }
    probe.lastRafTs = ts;
    if (probe.frameCalls > 0) {
      probe.lastFrameCalls = probe.frameCalls;
      probe.lastFrameTriangles = probe.frameTriangles;
      probe.lastFrameTexturedCalls = probe.frameTexturedCalls;
      probe.frameCalls = 0;
      probe.frameTriangles = 0;
      probe.frameTexturedCalls = 0;
      probe.unit0BoundThisDraw = false;
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();
`;

async function waitForDebugWs(port) {
  for (let i = 0; i < 60; i++) {
    try {
      const resp = await fetch(`http://127.0.0.1:${port}/json/list`);
      const targets = await resp.json();
      const page = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
      if (page) return page.webSocketDebuggerUrl;
    } catch (_err) {}
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error('Timed out waiting for headless Chromium CDP target');
}

function createCdpClient(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let nextId = 1;
    const pending = new Map();

    ws.addEventListener('open', () => {
      resolve({
        send(method, params = {}, timeoutMs = 30000) {
          const id = nextId++;
          return new Promise((res, rej) => {
            const timer = setTimeout(() => {
              pending.delete(id);
              rej(new Error(`CDP timeout on ${method}`));
            }, timeoutMs);
            pending.set(id, {
              res: (v) => {
                clearTimeout(timer);
                res(v);
              },
              rej: (e) => {
                clearTimeout(timer);
                rej(e);
              },
            });
            ws.send(JSON.stringify({ id, method, params }));
          });
        },
        close() {
          try {
            ws.close();
          } catch (_e) {}
        },
      });
    });

    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id && pending.has(msg.id)) {
        const { res, rej } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) rej(new Error(msg.error.message || JSON.stringify(msg.error)));
        else res(msg.result);
      }
    });

    ws.addEventListener('error', (err) => reject(err));
  });
}

async function evalJson(cdp, expression) {
  const res = await cdp.send('Runtime.evaluate', {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (res.exceptionDetails) {
    throw new Error(`Browser eval exception: ${res.exceptionDetails.text || JSON.stringify(res.exceptionDetails)}`);
  }
  return res.result ? res.result.value : undefined;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

// Pure, honest, zero-yes-man 0-100 scoring rubric + structured defect tickets.
export function evaluateWorldVisualScore({ slug, telemetry, pixelMetrics, hudAudit, sourceCraft, threshold = VISUAL_GATE_THRESHOLD }) {
  const tickets = [];
  const breakdown = {
    pixel_variance_and_range: 0,
    sobel_detail_and_framing: 0,
    hud_legibility_and_spacing: 0,
    glb_and_texture_craft: 0,
    console_systems_and_perf: 0,
  };

  // --- Pillar 1: Pixel Variance, Dynamic Range & Non-Blank Sanity (20 pts) ---
  const lumStd = Number(pixelMetrics?.lumStd || 0);
  const dynRange = Number(pixelMetrics?.dynamicRange || 0);
  const clipBlack = Number(pixelMetrics?.clippedBlackFrac || 0);
  const clipWhite = Number(pixelMetrics?.clippedWhiteFrac || 0);
  const satMean = Number(pixelMetrics?.satMean || 0);
  const uniqueColorBins = Number(pixelMetrics?.uniqueColorBins || 0);

  let isBlankOrFlat = false;
  if (lumStd < 0.04) {
    isBlankOrFlat = true;
    breakdown.pixel_variance_and_range = 0;
    tickets.push({
      code: 'blank_or_flat_frame',
      severity: 'critical',
      title: 'WebGL2 frame is blank or critically low variance',
      metric: { lum_std: round2(lumStd), dynamic_range: round2(dynRange) },
      target: 'lum_std >= 0.04 and dynamic_range >= 0.45',
      recommendation: 'Verify WebGL2 render loop, camera near/far clip planes, lighting rig, and clear color.',
    });
  } else {
    const stdPts = clamp(((lumStd - 0.04) / 0.11) * 14, 4, 14);
    const rangePts = clamp((dynRange / 0.55) * 4, 0, 4) - (clipBlack > 0.35 ? 1.5 : 0) - (clipWhite > 0.25 ? 1.5 : 0);
    const chromaPts = (satMean >= 0.1 && satMean <= 0.8 ? 1 : 0.4) + (uniqueColorBins >= 18 ? 1 : 0.3);
    breakdown.pixel_variance_and_range = round2(clamp(stdPts + Math.max(0, rangePts) + chromaPts, 0, 20));
  }

  // --- Pillar 2: 3D Geometric & Surface Detail Richness via Sobel Gradients (20 pts) ---
  const edgeDensity = Number(pixelMetrics?.sobelEdgeDensity || 0);
  const microDetail = Number(pixelMetrics?.microTextureDensity || 0);
  const activeTileFrac = Number(pixelMetrics?.activeTileFrac || 0);
  const centerEdgeEnergy = Number(pixelMetrics?.centerEdgeEnergy || 0);

  const edgePts = clamp((edgeDensity / 0.16) * 8, 0, 8);
  const microPts = clamp((microDetail / 0.22) * 6, 0, 6);
  const framingPts = clamp((activeTileFrac / 0.75) * 4, 0, 4) + (centerEdgeEnergy >= 0.05 ? 2 : clamp((centerEdgeEnergy / 0.05) * 2, 0, 2));
  breakdown.sobel_detail_and_framing = round2(clamp(edgePts + microPts + framingPts, 0, 20));

  if (activeTileFrac < 0.62 || centerEdgeEnergy < 0.045 || edgeDensity < 0.065) {
    tickets.push({
      code: 'camera_fov',
      severity: activeTileFrac < 0.45 ? 'high' : 'medium',
      title: 'Viewport framing / camera FOV leaves sparse or under-detailed focal area',
      metric: {
        active_tile_frac: round2(activeTileFrac),
        center_edge_energy: round2(centerEdgeEnergy),
        sobel_edge_density: round2(edgeDensity),
      },
      target: 'active_tile_frac >= 0.65, center_edge_energy >= 0.05, sobel_edge_density >= 0.08',
      recommendation: 'Adjust hero camera FOV/pitch/distance so landmarks, foreground terrain, and focal actor fill >= 65% of the 16:9 frame.',
    });
  }

  // --- Pillar 3: HUD Legibility, WCAG 2.1 Contrast & Zero-Overlap (20 pts) ---
  const hudCount = Number(hudAudit?.visibleCount || 0);
  const overlapCount = Number(hudAudit?.overlapCount || 0);
  const contrastPassRatio = Number(hudAudit?.contrastPassRatio ?? 1);
  const minContrast = Number(hudAudit?.minContrast ?? 7);
  const canvasRect = hudAudit?.canvasRect || { width: 0, height: 0 };

  const overlapPts = Math.max(0, 8 - overlapCount * 4);
  const contrastPts = clamp(contrastPassRatio * 10, 0, 10);
  const canvasFramePts = canvasRect.width >= 640 && canvasRect.height >= 360 ? 2 : 0;
  breakdown.hud_legibility_and_spacing = round2(clamp(overlapPts + contrastPts + canvasFramePts, 0, 20));

  if (overlapCount > 0 || contrastPassRatio < 0.95 || minContrast < 4.5) {
    tickets.push({
      code: 'hud_spacing',
      severity: overlapCount > 0 || minContrast < 3.0 ? 'high' : 'medium',
      title: overlapCount > 0 ? 'HUD bounding-box overlap detected' : 'HUD text/button WCAG AA contrast below 4.5:1',
      metric: {
        visible_hud_controls: hudCount,
        overlap_collisions: overlapCount,
        contrast_pass_ratio: round2(contrastPassRatio),
        min_contrast_ratio: round2(minContrast),
        failing_controls: (hudAudit?.failingContrast || []).slice(0, 5),
      },
      target: 'overlap_collisions === 0 and 100% visible HUD controls >= 4.5:1 WCAG contrast',
      recommendation: 'Fix colliding HUD flex/grid spacing and raise low-contrast muted badges/buttons above 4.5:1 against dark navy backgrounds.',
    });
  }

  // --- Pillar 4: Primitive-to-Smart-GLB & Texture-Atlas Craft (25 pts — Strict Zero-Yes-Man!) ---
  const runtimeGlbCount = Number(telemetry?.activeGlbCount || 0);
  const rawPrimitiveCount = Number(sourceCraft?.rawPrimitiveConstructors || 0);
  const texturedDrawRatio = Number(telemetry?.texturedDrawRatio || 0);
  const highResTexCount = Number(telemetry?.highResTexUploads || 0);
  const totalTextures = Number(telemetry?.textures || 0);
  const hasGreedyVoxel = Boolean(sourceCraft?.usesVoxelGreedyMesher);

  let meshCraftPts = 0;
  if (runtimeGlbCount >= 3) {
    meshCraftPts = 15;
  } else if (runtimeGlbCount >= 1) {
    const glbRatio = runtimeGlbCount / Math.max(1, runtimeGlbCount + rawPrimitiveCount * 0.25);
    meshCraftPts = round2(clamp(9 + glbRatio * 6, 9, 14.5));
  } else {
    // Pure procedural primitive geometry (zero Smart-GLB meshes loaded): honest deduction!
    const primPenalty = Math.min(9, rawPrimitiveCount * 0.45);
    meshCraftPts = round2(clamp((hasGreedyVoxel ? 9.5 : 8.5) - primPenalty * 0.55, 3, 9.5));
  }

  let textureCraftPts = 0;
  if (texturedDrawRatio >= 0.7 && highResTexCount >= 2) {
    textureCraftPts = 10;
  } else {
    const ratioPart = clamp((texturedDrawRatio / 0.75) * 6, 0, 6);
    const atlasPart = highResTexCount >= 2 ? 4 : highResTexCount === 1 ? 2.5 : totalTextures >= 2 ? 1.5 : 0;
    textureCraftPts = round2(clamp(ratioPart + atlasPart, 0, 9.5));
  }
  breakdown.glb_and_texture_craft = round2(clamp(meshCraftPts + textureCraftPts, 0, 25));

  if (runtimeGlbCount === 0 || (rawPrimitiveCount >= 10 && runtimeGlbCount < 2)) {
    tickets.push({
      code: 'glb_binding_needed',
      severity: 'high',
      title: 'Scene relies on raw procedural primitives instead of bound Smart-GLB hero/prop meshes',
      metric: {
        active_glb_count: runtimeGlbCount,
        raw_primitive_constructors: rawPrimitiveCount,
        primitive_breakdown: sourceCraft?.primitiveBreakdown || {},
      },
      target: 'active_glb_count >= 2 verified GLB/GLTF hero & landmark meshes bound via GLTFLoader',
      recommendation: 'Bind curated CC0/MIT Smart-GLB hero rigs, shrines, and landmark props via COEP-safe GLTFLoader to replace raw Box/Cone/Sphere primitives.',
    });
  }

  if (texturedDrawRatio < 0.65 || highResTexCount < 2 || microDetail < 0.14) {
    tickets.push({
      code: 'texture_atlas_needed',
      severity: highResTexCount === 0 ? 'high' : 'medium',
      title: 'Insufficient high-resolution PBR/stylized texture atlas coverage across active draw calls',
      metric: {
        textured_draw_ratio: round2(texturedDrawRatio),
        high_res_texture_uploads_ge256: highResTexCount,
        live_textures: totalTextures,
        max_texture_dim: Number(telemetry?.maxTexDim || 0),
        micro_texture_density: round2(microDetail),
      },
      target: 'textured_draw_ratio >= 0.70, high_res_texture_uploads >= 2 (>= 256px), micro_texture_density >= 0.15',
      recommendation: 'Bind crisp >= 256px stylized PBR albedo/roughness/normal texture atlases to terrain, props, and character materials instead of flat vertex/uniform colors.',
    });
  }

  // --- Pillar 5: Console Systems, Performance Budget & Telemetry Integrity (15 pts) ---
  const isWebGL2 = Boolean(telemetry?.webgl2);
  const isSoftware = Boolean(telemetry?.isSoftware);
  const calls = Number(telemetry?.calls || 0);
  const triangles = Number(telemetry?.triangles || 0);
  const p95Fps = Number(telemetry?.p95Fps || 0);
  const buses = telemetry?.buses || {};

  const gpuPts = isWebGL2 ? (isSoftware ? 2 : 4) : 0;
  const perfPts = calls > 0 && calls <= 150 && triangles > 0 && triangles <= 250000 ? 4 : calls > 0 ? 1.5 : 0;
  const busPts =
    (buses.console_juice_bus ? 1 : 0) +
    (buses.spatial_audio_bus ? 1 : 0) +
    (buses.memoryCard ? 1 : 0) +
    (buses.ps2Pipeline ? 1 : 0);
  const fpsPts = !isSoftware
    ? p95Fps >= 58
      ? 3
      : clamp((p95Fps / 58) * 3, 0, 3)
    : p95Fps >= 20
      ? 2
      : 1;
  breakdown.console_systems_and_perf = round2(clamp(gpuPts + perfPts + busPts + fpsPts, 0, 15));

  if (calls > 150 || triangles > 250000 || triangles === 0) {
    tickets.push({
      code: 'perf_budget_exceeded',
      severity: 'high',
      title: 'WebGL2 draw-call or triangle budget violation',
      metric: { calls, triangles, p95_fps: p95Fps },
      target: '0 < calls <= 150 and 0 < triangles <= 250000',
      recommendation: 'Batch static props via InstancedMesh/greedy meshing and keep triangles <= 250k.',
    });
  }

  // Sum raw score & apply honest zero-yes-man structural caps
  let rawTotal =
    breakdown.pixel_variance_and_range +
    breakdown.sobel_detail_and_framing +
    breakdown.hud_legibility_and_spacing +
    breakdown.glb_and_texture_craft +
    breakdown.console_systems_and_perf;

  const capsApplied = [];
  if (isBlankOrFlat) {
    rawTotal = Math.min(rawTotal, 25);
    capsApplied.push('blank_or_flat_frame_cap_25');
  }
  if (runtimeGlbCount === 0 && rawPrimitiveCount >= 6) {
    // Zero-yes-man rule: pure Box/Cone/Sphere prototypes without bound Smart-GLB meshes cannot claim >= 96/100 craft.
    rawTotal = Math.min(rawTotal, 88);
    capsApplied.push('no_smart_glb_bound_cap_88');
  }
  if (overlapCount > 0) {
    rawTotal = Math.min(rawTotal, 91);
    capsApplied.push('hud_overlap_cap_91');
  }

  const finalScore = Math.round(clamp(rawTotal, 0, 100) * 10) / 10;
  const passed = finalScore >= threshold;

  return {
    slug,
    score: finalScore,
    threshold,
    passed,
    caps_applied: capsApplied,
    pillar_breakdown: breakdown,
    defect_tickets: passed ? [] : tickets,
  };
}

// Optional read-only VLM check strictly against local http://127.0.0.1:18080/v1/chat/completions
async function maybeScoreWithLocalMmproj(compositePngPath, slug, objectiveResult, mmprojBaseUrl) {
  const base = String(mmprojBaseUrl || 'http://127.0.0.1:18080').replace(/\/+$/, '');
  const u = new URL(base);
  if (!['127.0.0.1', 'localhost'].includes(u.hostname)) {
    return { skipped: true, reason: 'mmproj endpoint restricted to localhost only' };
  }
  try {
    const healthResp = await fetch(`${base}/health`, { signal: AbortSignal.timeout(3000) });
    if (healthResp.status !== 200) {
      return { skipped: true, reason: `local mmproj /health returned HTTP ${healthResp.status}` };
    }
  } catch (err) {
    return { skipped: true, reason: `local mmproj offline (${err.message})` };
  }

  try {
    const b64 = fs.readFileSync(compositePngPath).toString('base64');
    const prompt = [
      `You are a strict zero-yes-man game art director evaluating a 2x2 WebGL2 visual critic sheet for "${slug}".`,
      `Panels: [TL] Beauty Render, [TR] Luminance/Sobel Edge Heatmap, [BL] HUD + Safe-Zone, [BR] Set-of-Mark Overlay.`,
      `Objective telemetry score: ${objectiveResult.score}/100. Active defects: ${objectiveResult.defect_tickets.map((t) => t.code).join(', ') || 'none'}.`,
      `Reply ONLY with compact JSON: {"vlm_score": <0-100 int>, "verdict": "<1 sentence honest critique>", "top_defects": ["..."]}. Never inflate primitive geometry to >= 96.`,
    ].join(' ');

    const resp = await fetch(`${base}/v1/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(35000),
      body: JSON.stringify({
        temperature: 0.1,
        max_tokens: 220,
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: prompt },
              { type: 'image_url', image_url: { url: `data:image/png;base64,${b64}` } },
            ],
          },
        ],
      }),
    });
    if (!resp.ok) {
      return { skipped: true, reason: `mmproj chat HTTP ${resp.status}` };
    }
    const payload = await resp.json();
    const rawText = String(payload?.choices?.[0]?.message?.content || '').trim();
    let parsed = null;
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        parsed = JSON.parse(jsonMatch[0]);
      } catch (_e) {}
    }
    return {
      skipped: false,
      endpoint: `${base}/v1/chat/completions`,
      model: payload?.model || 'local-mmproj',
      parsed,
      raw: rawText,
    };
  } catch (err) {
    return { skipped: true, reason: `mmproj request failed (${err.message})` };
  }
}

function parseCliArgs(argv) {
  const opts = {
    url: null,
    secretPath: DEFAULT_SECRET_PATH,
    outDir: DEFAULT_OUT_DIR,
    slugs: [...FLAGSHIP_SLUGS],
    scoreMmproj: false,
    mmprojUrl: 'http://127.0.0.1:18080',
    threshold: VISUAL_GATE_THRESHOLD,
    strict: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--url' && argv[i + 1]) opts.url = argv[++i].replace(/\/+$/, '');
    else if (arg === '--secret' && argv[i + 1]) opts.secretPath = path.resolve(argv[++i]);
    else if (arg === '--out-dir' && argv[i + 1]) opts.outDir = path.resolve(argv[++i]);
    else if (arg === '--all20') opts.slugs = [...ALL_20_SLUGS];
    else if (arg === '--unified16') opts.slugs = [...UNIFIED_16_SLUGS];
    else if (arg === '--slugs' && argv[i + 1]) {
      opts.slugs = argv[++i]
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    } else if (arg === '--score-mmproj') opts.scoreMmproj = true;
    else if (arg === '--mmproj-url' && argv[i + 1]) opts.mmprojUrl = argv[++i];
    else if (arg === '--threshold' && argv[i + 1]) opts.threshold = clamp(Number(argv[++i]) || 96, 1, 100);
    else if (arg === '--strict') opts.strict = true;
  }
  return opts;
}

// Browser-side pixel analyzer + HUD WCAG auditor + 1280x720 2x2 4-Panel Composite PNG synthesizer.
async function analyzeAndComposeInPage(cdp, { slug, pageShotB64, sourceCraft }) {
  const payloadJson = JSON.stringify({ slug, pageShotB64, sourceCraft });
  return evalJson(
    cdp,
    `(async () => {
      const args = ${payloadJson};
      const canvas = document.getElementById('play-webgl2-canvas');
      if (!canvas) throw new Error('Missing #play-webgl2-canvas on /foundry-lab/');

      // 1. Gather live DOM + WebGL2 + Console Bus Telemetry
      const p = window.__WISHSMITH_VISUAL_PROBE__ || {};
      const deck = window.WishsmithPlayableDeck || null;
      const directInfo = (deck && typeof deck.getActiveRendererInfo === 'function') ? deck.getActiveRendererInfo() : null;
      const resEntries = performance.getEntriesByType('resource').map((r) => r.name || '');

      const calls = (directInfo && directInfo.render && directInfo.render.calls > 0) ? directInfo.render.calls : (p.lastFrameCalls || 0);
      const triangles = (directInfo && directInfo.render && directInfo.render.triangles > 0) ? directInfo.render.triangles : (p.lastFrameTriangles || 0);
      const geometries = (directInfo && directInfo.memory && typeof directInfo.memory.geometries === 'number') ? directInfo.memory.geometries : (p.liveBuffers || 0);
      const textures = (directInfo && directInfo.memory && typeof directInfo.memory.textures === 'number') ? directInfo.memory.textures : (p.liveTextures || 0);
      const deltas = Array.isArray(p.frameDeltas) ? [...p.frameDeltas].sort((a, b) => a - b) : [];
      const p95Ms = deltas.length > 0 ? deltas[Math.min(deltas.length - 1, Math.floor(deltas.length * 0.95))] : 16.67;
      const p95Fps = p95Ms > 0 ? Math.round((1000 / p95Ms) * 10) / 10 : 0;

      const directGlbCount = Number(
        (directInfo && (directInfo.glbCount ?? directInfo.activeGlbCount ?? directInfo.smartGlbCount)) ??
        window.__WISHSMITH_GLB_COUNT__ ??
        0
      ) || 0;
      const loadedGlbSet = new Set([...(p.glbUrlsLoaded || [])]);
      const activeGlbCount = Math.max(directGlbCount, loadedGlbSet.size);

      const texturedDrawRatio = p.lastFrameCalls > 0 ? Math.min(1, (p.lastFrameTexturedCalls || 0) / p.lastFrameCalls) : 0;

      const buses = {
        console_juice_bus: resEntries.some((u) => u.includes('console_juice_bus.js')) || Boolean(args.sourceCraft.usesConsoleJuiceBus),
        spatial_audio_bus: resEntries.some((u) => u.includes('spatial_audio_bus.js')) || Boolean(args.sourceCraft.usesSpatialAudioBus),
        memoryCard: Boolean(deck && deck.memoryCard) || Boolean(document.getElementById('foundry-memory-card')),
        ps2Pipeline: Boolean(deck && deck.ps2Pipeline) || resEntries.some((u) => u.includes('ps2_retro_pipeline.js')),
      };

      const telemetry = {
        slug: args.slug,
        title: (directInfo && directInfo.title) || args.slug,
        webgl2: Boolean(directInfo ? directInfo.webgl2 : true),
        rendererString: p.rendererString || 'unknown',
        isSoftware: Boolean(p.isSoftware),
        calls,
        triangles,
        geometries,
        textures,
        meshCount: (directInfo && directInfo.meshCount) || 0,
        p95Ms: Math.round(p95Ms * 100) / 100,
        p95Fps,
        samples: deltas.length,
        activeGlbCount,
        glbUrlsLoaded: Array.from(loadedGlbSet),
        texturedDrawRatio: Math.round(texturedDrawRatio * 1000) / 1000,
        texUploads: p.texUploads || 0,
        highResTexUploads: p.highResTexUploads || 0,
        maxTexDim: p.maxTexDim || 0,
        targetScreenPos: (directInfo && directInfo.targetScreenPos) || { x: 0.5, y: 0.5 },
        buses,
      };

      // 2. Live DOM HUD Audit (WCAG 2.1 contrast + pairwise bounding-box overlap)
      function parseRgba(str) {
        if (!str) return null;
        const m = str.match(/rgba?\\((\\d+(?:\\.\\d+)?),\\s*(\\d+(?:\\.\\d+)?),\\s*(\\d+(?:\\.\\d+)?)(?:,\\s*(\\d+(?:\\.\\d+)?))?\\)/);
        if (!m) return null;
        return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a: m[4] !== undefined ? Number(m[4]) : 1 };
      }
      function blendRgba(fg, bg) {
        const a = fg.a + bg.a * (1 - fg.a);
        if (a <= 0) return { r: 7, g: 12, b: 24, a: 1 };
        return {
          r: (fg.r * fg.a + bg.r * bg.a * (1 - fg.a)) / a,
          g: (fg.g * fg.a + bg.g * bg.a * (1 - fg.a)) / a,
          b: (fg.b * fg.a + bg.b * bg.a * (1 - fg.a)) / a,
          a,
        };
      }
      function effectiveBg(el) {
        const chain = [];
        let cur = el;
        while (cur && cur.nodeType === 1) {
          const c = parseRgba(getComputedStyle(cur).backgroundColor);
          if (c && c.a > 0) chain.push(c);
          cur = cur.parentElement;
        }
        let acc = { r: 7, g: 12, b: 24, a: 1 };
        for (let i = chain.length - 1; i >= 0; i--) {
          acc = blendRgba(chain[i], acc);
        }
        return acc;
      }
      function relLum(c) {
        const lin = [c.r, c.g, c.b].map((v) => {
          const s = v / 255;
          return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
      }
      function contrastRatio(c1, c2) {
        const l1 = relLum(c1);
        const l2 = relLum(c2);
        return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      }

      const hudSelector = [
        '.play-hud-bar button',
        '.play-hud-bar .badge',
        '.play-hud-title',
        '#play-hud-score',
        '#play-hud-sub',
        '.play-toolbar-row button',
        '.play-selector-strip .flagship-pill',
        '.play-pad-bar button',
        '.aac-dock:not([hidden]) button',
      ].join(', ');

      const rawHudEls = Array.from(document.querySelectorAll(hudSelector));
      const hudItems = [];
      for (const el of rawHudEls) {
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 8 || r.height < 8) continue;
        if (r.bottom <= 0 || r.top >= window.innerHeight || r.right <= 0 || r.left >= window.innerWidth) continue;
        const fg = parseRgba(cs.color) || { r: 235, g: 242, b: 255, a: 1 };
        const bg = effectiveBg(el);
        const cr = Math.round(contrastRatio(fg, bg) * 100) / 100;
        const text = (el.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 36);
        hudItems.push({
          id: el.id || el.getAttribute('data-game-slug') || el.getAttribute('data-action-id') || text || el.tagName,
          text,
          rect: { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) },
          contrast: cr,
          passesContrast: cr >= 4.5,
          collides: false,
        });
      }

      let overlapCount = 0;
      const overlapPairs = [];
      for (let i = 0; i < hudItems.length; i++) {
        for (let j = i + 1; j < hudItems.length; j++) {
          const a = hudItems[i].rect;
          const b = hudItems[j].rect;
          // Ignore parent-child containment (unlikely given leaf selector, double-checked via tolerance)
          const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
          const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
          if (ox > 3 && oy > 3) {
            hudItems[i].collides = true;
            hudItems[j].collides = true;
            overlapCount += 1;
            overlapPairs.push([hudItems[i].id, hudItems[j].id]);
          }
        }
      }

      const failingContrast = hudItems.filter((h) => !h.passesContrast).map((h) => ({ id: h.id, contrast: h.contrast }));
      const minContrast = hudItems.length > 0 ? Math.min(...hudItems.map((h) => h.contrast)) : 7.0;
      const contrastPassRatio = hudItems.length > 0 ? (hudItems.length - failingContrast.length) / hudItems.length : 1;

      const cRect = canvas.getBoundingClientRect();
      const hudAudit = {
        visibleCount: hudItems.length,
        overlapCount,
        overlapPairs: overlapPairs.slice(0, 10),
        minContrast,
        contrastPassRatio: Math.round(contrastPassRatio * 1000) / 1000,
        failingContrast,
        canvasRect: {
          x: Math.round(cRect.left),
          y: Math.round(cRect.top),
          width: Math.round(cRect.width),
          height: Math.round(cRect.height),
        },
        viewport: { width: window.innerWidth, height: window.innerHeight },
      };

      // 3. Read live WebGL2 Beauty Pixels into 640x360 analysis canvas
      const PW = 640;
      const PH = 360;
      const beautyCanvas = document.createElement('canvas');
      beautyCanvas.width = PW;
      beautyCanvas.height = PH;
      const bCtx = beautyCanvas.getContext('2d', { willReadFrequently: true });
      bCtx.fillStyle = '#070c18';
      bCtx.fillRect(0, 0, PW, PH);
      bCtx.drawImage(canvas, 0, 0, PW, PH);

      const imgData = bCtx.getImageData(0, 0, PW, PH);
      const data = imgData.data;
      const N = PW * PH;
      const lum = new Float32Array(N);
      const hist = new Uint32Array(256);
      const colorBins = new Set();

      let lumSum = 0;
      let satSum = 0;
      let clipBlackCount = 0;
      let clipWhiteCount = 0;

      for (let i = 0; i < N; i++) {
        const idx = i * 4;
        const r = data[idx] / 255;
        const g = data[idx + 1] / 255;
        const b = data[idx + 2] / 255;
        const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        lum[i] = y;
        lumSum += y;
        const bin = Math.min(255, Math.max(0, Math.floor(y * 255)));
        hist[bin] += 1;
        if (y <= 0.02) clipBlackCount += 1;
        if (y >= 0.98) clipWhiteCount += 1;
        const mx = Math.max(r, g, b);
        const mn = Math.min(r, g, b);
        satSum += mx > 0.001 ? (mx - mn) / mx : 0;
        if (i % 8 === 0) {
          colorBins.add(((data[idx] >> 5) << 6) | ((data[idx + 1] >> 5) << 3) | (data[idx + 2] >> 5));
        }
      }

      const lumMean = lumSum / N;
      let varSum = 0;
      for (let i = 0; i < N; i++) {
        const d = lum[i] - lumMean;
        varSum += d * d;
      }
      const lumStd = Math.sqrt(varSum / N);

      // Compute p05 / p95 dynamic range
      let cum = 0;
      let p05 = 0;
      let p95 = 1;
      for (let b = 0; b < 256; b++) {
        cum += hist[b];
        if (cum >= N * 0.05 && p05 === 0) p05 = b / 255;
        if (cum >= N * 0.95) {
          p95 = b / 255;
          break;
        }
      }
      const dynamicRange = Math.max(0, p95 - p05);

      // 4. Sobel 3x3 Gradient + Micro-Texture + 4x4 Spatial Tile Salience
      const sobelMag = new Float32Array(N);
      let edgeCount = 0;
      let microCount = 0;
      let centerEdgeSum = 0;
      let centerPixels = 0;
      const GRID_X = 4;
      const GRID_Y = 4;
      const tileEdgeSum = new Float32Array(GRID_X * GRID_Y);
      const tilePixelCnt = new Uint32Array(GRID_X * GRID_Y);

      for (let y = 1; y < PH - 1; y++) {
        const gyIdx = Math.min(GRID_Y - 1, Math.floor((y / PH) * GRID_Y));
        for (let x = 1; x < PW - 1; x++) {
          const i = y * PW + x;
          const gx =
            -lum[i - PW - 1] + lum[i - PW + 1] +
            -2 * lum[i - 1] + 2 * lum[i + 1] +
            -lum[i + PW - 1] + lum[i + PW + 1];
          const gy =
            -lum[i - PW - 1] - 2 * lum[i - PW] - lum[i - PW + 1] +
            lum[i + PW - 1] + 2 * lum[i + PW] + lum[i + PW + 1];
          const mag = Math.min(1, Math.sqrt(gx * gx + gy * gy) * 0.5);
          sobelMag[i] = mag;
          if (mag >= 0.08) edgeCount += 1;
          if (mag >= 0.025 && mag < 0.14) microCount += 1;

          const gxIdx = Math.min(GRID_X - 1, Math.floor((x / PW) * GRID_X));
          const tIdx = gyIdx * GRID_X + gxIdx;
          tileEdgeSum[tIdx] += mag;
          tilePixelCnt[tIdx] += 1;

          if (x >= PW * 0.25 && x <= PW * 0.75 && y >= PH * 0.2 && y <= PH * 0.8) {
            centerEdgeSum += mag;
            centerPixels += 1;
          }
        }
      }

      const tiles = [];
      let activeTiles = 0;
      for (let ty = 0; ty < GRID_Y; ty++) {
        for (let tx = 0; tx < GRID_X; tx++) {
          const tIdx = ty * GRID_X + tx;
          const meanMag = tilePixelCnt[tIdx] > 0 ? tileEdgeSum[tIdx] / tilePixelCnt[tIdx] : 0;
          if (meanMag >= 0.024) activeTiles += 1;
          tiles.push({ tx, ty, meanMag });
        }
      }

      const pixelMetrics = {
        lumMean: Math.round(lumMean * 10000) / 10000,
        lumStd: Math.round(lumStd * 10000) / 10000,
        dynamicRange: Math.round(dynamicRange * 10000) / 10000,
        clippedBlackFrac: Math.round((clipBlackCount / N) * 10000) / 10000,
        clippedWhiteFrac: Math.round((clipWhiteCount / N) * 10000) / 10000,
        satMean: Math.round((satSum / N) * 10000) / 10000,
        uniqueColorBins: colorBins.size,
        sobelEdgeDensity: Math.round((edgeCount / N) * 10000) / 10000,
        microTextureDensity: Math.round((microCount / N) * 10000) / 10000,
        activeTileFrac: Math.round((activeTiles / (GRID_X * GRID_Y)) * 1000) / 1000,
        centerEdgeEnergy: Math.round((centerPixels > 0 ? centerEdgeSum / centerPixels : 0) * 10000) / 10000,
      };

      // 5. Build Panel 2: Linearized Depth / Luminance Heatmap + Sobel Edge Highlight Canvas
      const heatCanvas = document.createElement('canvas');
      heatCanvas.width = PW;
      heatCanvas.height = PH;
      const hCtx = heatCanvas.getContext('2d');
      const heatImg = hCtx.createImageData(PW, PH);
      const hd = heatImg.data;
      function infernoLut(t) {
        const x = Math.max(0, Math.min(1, t));
        const r = Math.min(255, Math.max(0, Math.round(255 * Math.pow(x, 0.55) * (x < 0.5 ? x * 2 : 1))));
        const g = Math.min(255, Math.max(0, Math.round(255 * Math.pow(Math.max(0, x - 0.15) / 0.85, 1.35))));
        const b = Math.min(255, Math.max(0, Math.round(255 * Math.sin(x * Math.PI) * 0.85 + (x > 0.8 ? (x - 0.8) * 1200 : 0))));
        return [r, g, b];
      }
      for (let i = 0; i < N; i++) {
        // Pseudo-depth-weighted linearized luminance + Sobel edge boost
        const yRow = Math.floor(i / PW) / PH;
        const depthBias = 0.72 * lum[i] + 0.28 * yRow;
        const [r, g, b] = infernoLut(depthBias);
        const edge = sobelMag[i];
        const idx = i * 4;
        hd[idx] = Math.min(255, Math.round(r * 0.78 + edge * 140));
        hd[idx + 1] = Math.min(255, Math.round(g * 0.78 + edge * 245));
        hd[idx + 2] = Math.min(255, Math.round(b * 0.78 + edge * 255));
        hd[idx + 3] = 255;
      }
      hCtx.putImageData(heatImg, 0, 0);

      // 6. Decode full-page CDP screenshot into an Image for Panel 3
      const pageImg = await new Promise((resolve, reject) => {
        const im = new Image();
        im.onload = () => resolve(im);
        im.onerror = (e) => reject(new Error('Failed to decode CDP screenshot PNG'));
        im.src = 'data:image/png;base64,' + args.pageShotB64;
      });

      // Return raw metrics + keep canvases attached temporarily for final labeled 2x2 composite render
      window.__WS_CRITIC_TMP__ = { beautyCanvas, heatCanvas, pageImg, hudItems, tiles, telemetry, pixelMetrics, hudAudit };
      return { telemetry, pixelMetrics, hudAudit };
    })()`
  );
}

async function renderCompositePngDataUrl(cdp, evalResult) {
  const resJson = JSON.stringify(evalResult);
  return evalJson(
    cdp,
    `(() => {
      const scoreInfo = ${resJson};
      const tmp = window.__WS_CRITIC_TMP__;
      if (!tmp) throw new Error('Missing __WS_CRITIC_TMP__ state');
      const { beautyCanvas, heatCanvas, pageImg, hudItems, tiles, telemetry, pixelMetrics, hudAudit } = tmp;

      const W = 1280;
      const H = 720;
      const PW = 640;
      const PH = 360;
      const out = document.createElement('canvas');
      out.width = W;
      out.height = H;
      const ctx = out.getContext('2d');
      ctx.fillStyle = '#060a14';
      ctx.fillRect(0, 0, W, H);

      function drawBadge(x, y, text, accent) {
        ctx.font = 'bold 12px ui-monospace, Consolas, monospace';
        const tw = ctx.measureText(text).width;
        ctx.fillStyle = 'rgba(7, 12, 24, 0.84)';
        ctx.fillRect(x, y, tw + 16, 22);
        ctx.strokeStyle = accent || '#38bdf8';
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, tw + 15, 21);
        ctx.fillStyle = '#f1f5f9';
        ctx.fillText(text, x + 8, y + 15);
      }

      // --- PANEL 1 (TL): Beauty Render ---
      ctx.drawImage(beautyCanvas, 0, 0, PW, PH);
      drawBadge(8, 8, '1. BEAUTY RENDER · ' + telemetry.slug, '#38bdf8');
      drawBadge(8, PH - 30, 'GPU: ' + telemetry.rendererString.slice(0, 34) + ' · ' + telemetry.calls + ' dc · ' + telemetry.triangles + ' tri · ' + telemetry.p95Fps + ' FPS', '#22c55e');

      // --- PANEL 2 (TR): Linearized Depth / Luminance Heatmap + Sobel Edges ---
      ctx.drawImage(heatCanvas, PW, 0, PW, PH);
      drawBadge(PW + 8, 8, '2. LUMINANCE HEATMAP + SOBEL EDGES', '#f59e0b');
      drawBadge(
        PW + 8,
        PH - 30,
        'std=' + pixelMetrics.lumStd.toFixed(3) + ' · edge=' + (pixelMetrics.sobelEdgeDensity * 100).toFixed(1) + '% · micro=' + (pixelMetrics.microTextureDensity * 100).toFixed(1) + '% · tiles=' + Math.round(pixelMetrics.activeTileFrac * 100) + '%',
        '#f59e0b'
      );

      // --- PANEL 3 (BL): Diegetic HUD + Safe-Zone Overlay ---
      ctx.drawImage(pageImg, 0, PH, PW, PH);
      const sx = PW / (hudAudit.viewport.width || 1280);
      const sy = PH / (hudAudit.viewport.height || 720);

      // 93% Action-Safe (Cyan) & 90% Title-Safe (Gold) Broadcast Guides
      ctx.save();
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
      ctx.lineWidth = 1.25;
      ctx.strokeRect(PW * 0.035, PH + PH * 0.035, PW * 0.93, PH * 0.93);
      ctx.strokeStyle = 'rgba(246, 201, 93, 0.78)';
      ctx.strokeRect(PW * 0.05, PH + PH * 0.05, PW * 0.9, PH * 0.9);
      ctx.restore();

      for (const h of hudItems) {
        const bx = h.rect.x * sx;
        const by = PH + h.rect.y * sy;
        const bw = h.rect.w * sx;
        const bh = h.rect.h * sy;
        ctx.strokeStyle = h.collides ? '#ef4444' : h.passesContrast ? '#22c55e' : '#f59e0b';
        ctx.lineWidth = h.collides || !h.passesContrast ? 2 : 1;
        ctx.strokeRect(bx, by, bw, bh);
      }
      drawBadge(8, PH + 8, '3. DIEGETIC HUD + SAFE-ZONE (90%/93%)', '#a78bfa');
      drawBadge(
        8,
        H - 30,
        'HUD=' + hudAudit.visibleCount + ' · Overlaps=' + hudAudit.overlapCount + ' · WCAG>=4.5: ' + Math.round(hudAudit.contrastPassRatio * 100) + '% (min ' + hudAudit.minContrast + ':1)',
        hudAudit.overlapCount > 0 ? '#ef4444' : hudAudit.contrastPassRatio >= 0.95 ? '#22c55e' : '#f59e0b'
      );

      // --- PANEL 4 (BR): Set-of-Mark (SoM) Bounding-Box Overlay + Honest Score ---
      ctx.drawImage(beautyCanvas, PW, PH, PW, PH);
      ctx.fillStyle = 'rgba(6, 10, 20, 0.24)';
      ctx.fillRect(PW, PH, PW, PH);

      const somBoxes = [];
      // [1] Hero / Target Focal Region from targetScreenPos
      const tx = Math.max(0.15, Math.min(0.85, Number(telemetry.targetScreenPos?.x ?? 0.5)));
      const ty = Math.max(0.15, Math.min(0.85, Number(telemetry.targetScreenPos?.y ?? 0.5)));
      somBoxes.push({
        mark: 1,
        label: 'HERO FOCAL',
        color: '#38bdf8',
        x: PW + tx * PW - 76,
        y: PH + ty * PH - 56,
        w: 152,
        h: 112,
      });

      // [2..5] Top high-salience 4x4 Sobel geometry clusters
      const topTiles = [...tiles].sort((a, b) => b.meanMag - a.meanMag).slice(0, 4);
      const tileColors = ['#22c55e', '#f59e0b', '#e879f9', '#fb7185'];
      topTiles.forEach((t, idx) => {
        if (t.meanMag < 0.015) return;
        somBoxes.push({
          mark: idx + 2,
          label: 'GEO-' + (idx + 1) + ' (' + (t.meanMag * 100).toFixed(0) + ')',
          color: tileColors[idx % tileColors.length],
          x: PW + (t.tx / 4) * PW + 6,
          y: PH + (t.ty / 4) * PH + 6,
          w: PW / 4 - 12,
          h: PH / 4 - 12,
        });
      });

      for (const b of somBoxes) {
        ctx.strokeStyle = b.color;
        ctx.lineWidth = 2;
        ctx.strokeRect(b.x, b.y, b.w, b.h);
        ctx.fillStyle = b.color;
        ctx.fillRect(b.x, b.y - 16, 20, 16);
        ctx.fillStyle = '#060a14';
        ctx.font = 'bold 11px ui-monospace, Consolas, monospace';
        ctx.fillText(String(b.mark), b.x + 6, b.y - 4);
        ctx.fillStyle = 'rgba(6, 10, 20, 0.78)';
        ctx.fillRect(b.x + 20, b.y - 16, ctx.measureText(b.label).width + 8, 16);
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(b.label, b.x + 24, b.y - 4);
      }

      const scoreColor = scoreInfo.score >= scoreInfo.threshold ? '#22c55e' : scoreInfo.score >= 80 ? '#f59e0b' : '#ef4444';
      drawBadge(PW + 8, PH + 8, '4. SET-OF-MARK (SoM) · SCORE ' + scoreInfo.score + '/100 ' + (scoreInfo.passed ? 'PASS' : 'DEFECTS'), scoreColor);
      const defectStr = scoreInfo.defect_tickets.length > 0 ? scoreInfo.defect_tickets.map((t) => t.code).join(', ') : 'ALL GATES >= 96';
      drawBadge(
        PW + 8,
        H - 30,
        'GLB=' + telemetry.activeGlbCount + ' · TexRatio=' + Math.round(telemetry.texturedDrawRatio * 100) + '% · Tickets: ' + defectStr.slice(0, 44),
        scoreColor
      );

      // Crisp 2x2 Grid Dividers
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(PW, 0);
      ctx.lineTo(PW, H);
      ctx.moveTo(0, PH);
      ctx.lineTo(W, PH);
      ctx.stroke();

      delete window.__WS_CRITIC_TMP__;
      return out.toDataURL('image/png');
    })()`
  );
}

export async function runVisualCritic4Panel(cliOpts = {}) {
  const chromeBin = findChromeBinary();
  if (!chromeBin) {
    throw new Error('Chromium/Edge binary not found. Set CHROME_BIN to run WebGL2 4-Panel Visual Critic.');
  }
  const secret = loadFoundrySecret(cliOpts.secretPath || DEFAULT_SECRET_PATH);
  const outDir = cliOpts.outDir || DEFAULT_OUT_DIR;
  fs.mkdirSync(outDir, { recursive: true });

  let localServer = null;
  let staticRoot = fs.existsSync(DIST_PORTAL_DIR) ? DIST_PORTAL_DIR : PUBLIC_PORTAL_DIR;
  let targetOrigin = cliOpts.url;
  if (!targetOrigin) {
    const started = await startLocalPreviewServer(secret);
    localServer = started.server;
    targetOrigin = started.origin;
    staticRoot = started.staticRoot;
  }

  const cdpPort = 9500 + Math.floor(Math.random() * 400);
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ws_visual_critic_'));
  const chromeProc = spawn(
    chromeBin,
    [
      '--headless=new',
      `--remote-debugging-port=${cdpPort}`,
      `--user-data-dir=${userDataDir}`,
      '--window-size=1280,720',
      '--use-gl=angle',
      '--use-angle=d3d11',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--disable-gpu-sandbox',
      '--no-first-run',
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  const report = {
    schema: 'wishsmith.visual_critic_4panel.v1',
    generated_at: new Date().toISOString(),
    origin: targetOrigin,
    static_root: localServer ? staticRoot : null,
    threshold: cliOpts.threshold || VISUAL_GATE_THRESHOLD,
    gpu_renderer: 'unknown',
    is_software_fallback: false,
    overall_gate_passed: false,
    average_score: 0,
    min_score: 100,
    worlds: {},
    summary_defect_tickets: [],
  };

  let cdp = null;
  try {
    const wsUrl = await waitForDebugWs(cdpPort);
    cdp = await createCdpClient(wsUrl);
    await cdp.send('Page.enable');
    await cdp.send('Network.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 720,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await cdp.send('Network.setCookie', {
      name: 'ws_foundry_auth',
      value: secret.sha256Hex,
      url: targetOrigin,
      path: '/',
      httpOnly: true,
      secure: targetOrigin.startsWith('https:'),
      sameSite: 'Strict',
    });
    await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: VISUAL_CRITIC_INSTRUMENTATION_SCRIPT });

    const foundryUrl = `${targetOrigin}/foundry-lab/`;
    await cdp.send('Page.navigate', { url: foundryUrl });
    for (let bootAttempt = 0; bootAttempt < 45; bootAttempt++) {
      const deckReady = await evalJson(
        cdp,
        'Boolean(window.WishsmithPlayableDeck && typeof window.WishsmithPlayableDeck.loadWorld === "function" && window.WishsmithPlayableDeck.getActiveRendererInfo && (window.WishsmithPlayableDeck.getActiveRendererInfo()?.render?.calls || 0) > 0)'
      );
      if (deckReady) break;
      await new Promise((r) => setTimeout(r, 180));
    }
    await new Promise((r) => setTimeout(r, 400));

    const pageTitle = await evalJson(cdp, 'document.title');
    if (/Passcode Required|401 Unauthorized/i.test(String(pageTitle || ''))) {
      throw new Error(`Authentication failed at ${foundryUrl} (title="${pageTitle}")`);
    }

    const slugs = cliOpts.slugs && cliOpts.slugs.length > 0 ? cliOpts.slugs : [...FLAGSHIP_SLUGS];
    const scores = [];

    for (const slug of slugs) {
      const sourceCraft = inspectKernelSourceCraft(slug, staticRoot);
      await evalJson(
        cdp,
        `(() => {
          if (window.__WISHSMITH_VISUAL_PROBE__) window.__WISHSMITH_VISUAL_PROBE__.resetForWorld();
          const btn = document.querySelector('button[data-game-slug="${slug}"]');
          if (btn) btn.click();
          else if (window.WishsmithPlayableDeck && typeof window.WishsmithPlayableDeck.loadWorld === 'function') {
            window.WishsmithPlayableDeck.loadWorld('${slug}');
          }
          const deckEl = document.getElementById('playable-deck') || document.querySelector('.play-hud-bar');
          if (deckEl) deckEl.scrollIntoView({ behavior: 'instant', block: 'start' });
        })()`
      );

      // Allow WebGL2 scene, greedy chunk workers, and any GLB/texture fetches to settle deterministically.
      await new Promise((r) => setTimeout(r, 900));
      await evalJson(
        cdp,
        `(() => {
          if (window.__WISHSMITH_VISUAL_PROBE__) window.__WISHSMITH_VISUAL_PROBE__.frameDeltas = [];
        })()`
      );
      await new Promise((r) => setTimeout(r, 850));

      // Capture exact 1280x720 page PNG via CDP
      const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
      const rawShotPath = path.join(outDir, `${slug}_raw_1280x720.png`);
      fs.writeFileSync(rawShotPath, Buffer.from(shot.data, 'base64'));

      const { telemetry, pixelMetrics, hudAudit } = await analyzeAndComposeInPage(cdp, {
        slug,
        pageShotB64: shot.data,
        sourceCraft,
      });

      if (telemetry.rendererString && telemetry.rendererString !== 'unknown') {
        report.gpu_renderer = telemetry.rendererString;
        report.is_software_fallback = telemetry.isSoftware;
      }

      const evalResult = evaluateWorldVisualScore({
        slug,
        telemetry,
        pixelMetrics,
        hudAudit,
        sourceCraft,
        threshold: report.threshold,
      });

      const compositeDataUrl = await renderCompositePngDataUrl(cdp, evalResult);
      const compositeB64 = String(compositeDataUrl || '').replace(/^data:image\/png;base64,/, '');
      const compositePath = path.join(outDir, `${slug}_4panel_1280x720.png`);
      fs.writeFileSync(compositePath, Buffer.from(compositeB64, 'base64'));

      let mmprojCritique = null;
      if (cliOpts.scoreMmproj) {
        mmprojCritique = await maybeScoreWithLocalMmproj(compositePath, slug, evalResult, cliOpts.mmprojUrl);
      }

      scores.push(evalResult.score);
      report.worlds[slug] = {
        ...evalResult,
        composite_png: compositePath,
        raw_screenshot_png: rawShotPath,
        telemetry,
        pixel_metrics: pixelMetrics,
        hud_audit: hudAudit,
        source_craft: sourceCraft,
        ...(mmprojCritique ? { mmproj_critique: mmprojCritique } : {}),
      };

      for (const ticket of evalResult.defect_tickets) {
        report.summary_defect_tickets.push({ slug, ...ticket });
      }
    }

    report.average_score = scores.length > 0 ? round2(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
    report.min_score = scores.length > 0 ? Math.min(...scores) : 0;
    report.overall_gate_passed = scores.length > 0 && scores.every((s) => s >= report.threshold);

    const reportPath = path.join(outDir, 'visual_critic_4panel_report.json');
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n', 'utf8');
    report.report_path = reportPath;
    return report;
  } finally {
    if (cdp) cdp.close();
    try {
      chromeProc.kill();
    } catch (_e) {}
    if (localServer) {
      await new Promise((r) => localServer.close(r));
    }
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    } catch (_e) {}
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename)) {
  if (process.argv.includes('--help')) {
    console.log(
      'Usage: node scripts/verify_webgl2_4panel_visual_critic.mjs [--url https://wishsmith.ai] [--slugs a,b] [--out-dir dir] [--threshold 96] [--score-mmproj] [--strict]'
    );
    process.exit(0);
  }
  const opts = parseCliArgs(process.argv.slice(2));
  const result = await runVisualCritic4Panel(opts);
  const compact = {
    schema: result.schema,
    gpu_renderer: result.gpu_renderer,
    is_software_fallback: result.is_software_fallback,
    threshold: result.threshold,
    overall_gate_passed: result.overall_gate_passed,
    average_score: result.average_score,
    min_score: result.min_score,
    report_path: result.report_path,
    worlds: Object.fromEntries(
      Object.entries(result.worlds).map(([slug, w]) => [
        slug,
        {
          score: w.score,
          passed: w.passed,
          caps_applied: w.caps_applied,
          pillar_breakdown: w.pillar_breakdown,
          defect_codes: w.defect_tickets.map((t) => t.code),
          composite_png: w.composite_png,
          calls: w.telemetry.calls,
          triangles: w.telemetry.triangles,
          p95Fps: w.telemetry.p95Fps,
          activeGlbCount: w.telemetry.activeGlbCount,
          rawPrimitiveConstructors: w.source_craft.rawPrimitiveConstructors,
          texturedDrawRatio: w.telemetry.texturedDrawRatio,
          ...(w.mmproj_critique ? { mmproj_critique: w.mmproj_critique } : {}),
        },
      ])
    ),
  };
  console.log(JSON.stringify(compact, null, 2));
  if (opts.strict && !result.overall_gate_passed) process.exit(1);
}
