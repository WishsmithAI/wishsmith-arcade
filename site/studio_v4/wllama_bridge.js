// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * `@wllama/wllama@4.0.0` V4 WebGPU Runtime & Local RTX 5050 Turbo Proxy Bridge (`wllama_bridge.js`).
 */
import { Wllama } from './vendor/wllama/index.min.js';

let activeWllama = null;
let loadedModelUrl = null;

export async function loadWllamaModel(modelUrl, onProgress = null) {
  if (!modelUrl) throw new Error('modelUrl required for loadWllamaModel');
  if (activeWllama && loadedModelUrl === modelUrl && activeWllama.isModelLoaded()) {
    return { loaded: true, cached: true, modelUrl, webgpu: activeWllama.isSupportWebGPU() };
  }
  const wasmUrl = new URL('./vendor/wllama/wllama.wasm', import.meta.url).href;
  const w = new Wllama({ default: wasmUrl }, { allowOffline: true, skipVersionCheck: true });
  w.setCompat(null);
  await w.loadModelFromUrl(modelUrl, {
    n_ctx: 1024,
    n_gpu_layers: 99,
    flash_attn: true,
    useCache: true,
    connections: 1,
    progressCallback: ({ loaded, total }) => {
      if (onProgress) onProgress({ loaded, total });
    },
  });
  activeWllama = w;
  loadedModelUrl = modelUrl;
  return {
    loaded: true,
    cached: false,
    modelUrl,
    webgpu: w.isSupportWebGPU(),
    multithread: w.isMultithread(),
    threads: w.getNumThreads(),
    ctx: w.getLoadedContextInfo(),
  };
}

export async function runWllamaTokens(prompt, maxTokens = 16) {
  if (!activeWllama || !activeWllama.isModelLoaded()) {
    throw new Error('Wllama model not loaded yet');
  }
  const t0 = performance.now();
  const resp = await activeWllama.createCompletion({
    prompt,
    max_tokens: maxTokens,
    temperature: 0.1,
    stream: false,
  });
  const wallMs = Math.max(1, performance.now() - t0);
  const text = resp?.choices?.[0]?.text || '';
  const predictedN = resp?.timings?.predicted_n ?? resp?.usage?.completion_tokens ?? 0;
  const tps = resp?.timings?.predicted_per_second ?? (predictedN > 0 ? (predictedN * 1000) / wallMs : 0);
  return {
    ok: text.length > 0 || predictedN > 0,
    text,
    tokens: predictedN,
    tok_per_sec: Number(Number(tps).toFixed(2)),
    wall_ms: Math.round(wallMs),
    timings: resp?.timings || null,
  };
}

export function getWllamaStats() {
  return {
    initialized: Boolean(activeWllama),
    modelLoaded: Boolean(activeWllama && activeWllama.isModelLoaded()),
    loadedModelUrl,
    webgpuSupported: Boolean(activeWllama && activeWllama.isSupportWebGPU()),
  };
}
export async function probeWebGpuAdapter() {
  if (!navigator.gpu) {
    return { available: false, reason: 'navigator.gpu unavailable' };
  }
  try {
    const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
    if (!adapter) return { available: false, reason: 'No WebGPU adapter returned' };
    const info = adapter.info || (adapter.requestAdapterInfo ? await adapter.requestAdapterInfo() : {});
    return {
      available: true,
      vendor: info.vendor || 'unknown',
      architecture: info.architecture || 'unknown',
      device: info.device || info.description || 'WebGPU GPU',
      description: info.description || '',
      isFallbackAdapter: Boolean(adapter.isFallbackAdapter),
    };
  } catch (err) {
    return { available: false, reason: String(err.message) };
  }
}

export async function probeLocalFoundryProxy(proxyUrl = 'http://127.0.0.1:18090') {
  try {
    const r = await fetch(`${proxyUrl}/health`, { signal: AbortSignal.timeout(800) });
    if (!r.ok) return { connected: false };
    const j = await r.json();
    return { connected: Boolean(j.ok), ...j };
  } catch {
    return { connected: false };
  }
}

export function synthesizeWishGraphBlueprint(promptText, presetId = 'platformer_3d') {
  const clean = String(promptText || 'Sunlit Crystal Quest').trim();
  const slug = clean.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 32) || 'studio_world';
  const isKart = /kart|race|drift|car|speed/i.test(clean) || presetId === 'kart_racer';
  const isCozy = /cozy|koala|farm|sanctuary|corgi|pet/i.test(clean) || presetId === 'cozy_collect';
  const genre = isKart ? 'kart_racer' : (isCozy ? 'cozy_collect' : 'platformer_3d');
  const playerKind = isKart ? 'player_kart' : (isCozy ? 'player_walker' : 'player_hopper');

  return {
    schema: 'wishsmith.wishgraph/2',
    id: `wg_${slug}`,
    title: clean.slice(0, 48) || 'Wishsmith V4 Creation',
    genre,
    theme: {
      sky: isKart ? '#1e1b4b' : (isCozy ? '#134e4a' : '#0f172a'),
      ground: isCozy ? '#34d399' : '#2d6a4f',
      accent: '#38bdf8',
    },
    entities: [
      { id: 'Floor', kind: 'arena_floor', pos: [0, -0.25, 0], size: [26, 0.5, 26], color: isCozy ? '#2f855a' : '#334155' },
      { id: 'Player', kind: playerKind, pos: [0, 0.8, 4.5], color: '#38bdf8' },
      { id: 'Orb_1', kind: 'collectible_orb', pos: [-3, 0.6, 1], color: '#facc15' },
      { id: 'Orb_2', kind: 'collectible_orb', pos: [3, 0.6, -1], color: '#fde047' },
      { id: 'Orb_3', kind: 'collectible_orb', pos: [0, 0.6, -3.5], color: '#fef08a' },
      { id: 'Spring_1', kind: 'bounce_pad', pos: [2.8, 0.2, 2.2], color: '#22c55e' },
      { id: 'Hazard_1', kind: 'moving_hazard', pos: [-2.5, 0.7, -1.5], color: '#ef4444' },
      { id: 'Beacon_1', kind: isCozy ? 'companion_npc' : 'beacon_pillar', pos: [-5.5, 2.0, -4.5], color: '#818cf8' },
      { id: 'Goal', kind: 'goal_pedestal', pos: [0, 0.3, -7.5], color: '#4ade80' },
    ],
    relations: [
      { type: 'orbiting', subject: 'Hazard_1', target: 'Floor', radius: 3.4, angle_rad: 0.7, speed: 1.25, height: 0.7 },
    ],
    objectives: ['collect_all_orbs', 'reach_goal_pedestal'],
  };
}
