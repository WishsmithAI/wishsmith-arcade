// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Wishsmith Foundry Test-Time Compute & Multi-LoRA Inference Proxy (`foundry_ttc_proxy.mjs`)
 * Manages local llama-server on RTX 5050 (8GB GDDR7 SM120) under wishsmith_gpu.lock (ModeA_LLM).
 *
 * Enforces:
 *   - Native f16 KV cache (--flash-attn on --cache-type-k f16 --cache-type-v f16; NEVER q8_0)
 *   - DRY + jinja sampler flags (--jinja --repeat-penalty 1.0 --dry-multiplier 0.8 --dry-base 1.75 --dry-allowed-length 2)
 *   - Zero-initialized multi-LoRA (--lora-scaled <path>:0.0) + POST /lora-adapters scale-0 reset & cache_prompt:false
 *   - 1-token `%llguidance {}` capability probe with automatic fallback to .gbnf grammars
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { basename, join, relative, resolve } from 'node:path';
import { acquireGpuLease, getGpuHealth, RUNTIME_ROOT } from './gpu_lease.mjs';
import { registerChildPid, killTrackedPid } from './child_pids.mjs';

const DEFAULT_LLAMA_DIR = join(RUNTIME_ROOT, 'llama_bin');
const DEFAULT_MODELS_DIR = join(RUNTIME_ROOT, 'models');
const DEFAULT_CARTRIDGES_V14_DIR = join(DEFAULT_MODELS_DIR, 'cartridges_v14');
const DEFAULT_CARTRIDGES_LEGACY_DIR = join(DEFAULT_MODELS_DIR, 'cartridges');
const WSL2_LLAMA_BIN = '/opt/wishsmith/llama.cpp/build/bin/llama-server';
const WSL2_EXT4_MODELS = '/opt/wishsmith/models';

export function resolveActiveCartridgesDir(modelsDir = DEFAULT_MODELS_DIR) {
  const v14Dir = join(modelsDir, 'cartridges_v14');
  if (existsSync(v14Dir)) {
    try {
      if (readdirSync(v14Dir).some((f) => f.endsWith('.gguf'))) return v14Dir;
    } catch {}
  }
  return join(modelsDir, 'cartridges');
}

export function hasWsl2LlguidanceServer() {
  try {
    const r = spawnSync('wsl', ['-d', 'Ubuntu-24.04', '--', 'test', '-x', WSL2_LLAMA_BIN], { timeout: 5000 });
    return r.status === 0;
  } catch {
    return false;
  }
}

function getWsl2Ext4ModelSet() {
  try {
    const r = spawnSync('wsl', ['-d', 'Ubuntu-24.04', '--', 'bash', '-c', `find ${WSL2_EXT4_MODELS} -maxdepth 2 -name '*.gguf' 2>/dev/null || true`], {
      encoding: 'utf8',
      timeout: 5000,
    });
    return new Set((r.stdout || '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean));
  } catch {
    return new Set();
  }
}

export function clampAdapters(scaleMap = {}) {
  const out = {};
  for (const [k, v] of Object.entries(scaleMap || {})) {
    const num = Number(v) || 0;
    out[k] = num < 0.10 ? 0.0 : Number(num.toFixed(4));
  }
  return out;
}

export function findLlamaServerExe(dir = DEFAULT_LLAMA_DIR) {
  if (!existsSync(dir)) return null;
  const direct = join(dir, 'llama-server.exe');
  if (existsSync(direct)) return direct;
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    if (ent.isDirectory()) {
      const sub = findLlamaServerExe(join(dir, ent.name));
      if (sub) return sub;
    }
  }
  return null;
}

export function discoverCartridges(dir = null) {
  const targetDir = dir || resolveActiveCartridgesDir();
  if (!existsSync(targetDir)) return [];
  const out = [];
  for (const ent of readdirSync(targetDir, { withFileTypes: true })) {
    if (ent.isDirectory()) {
      out.push(...discoverCartridges(join(targetDir, ent.name)));
    } else if (ent.name.endsWith('.gguf')) {
      out.push({ name: basename(ent.name, '.gguf'), path: join(targetDir, ent.name) });
    }
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

export function buildLlamaServerArgs({
  modelPath,
  port = 18080,
  ctxSize = 4096,
  draftModelPath = null,
  specType = null,
  cartridges = [],
  ngl = 99,
  ext4ModelSet = null,
}) {
  const rel = (p) => {
    if (ext4ModelSet && ext4ModelSet.size > 0) {
      const bn = basename(p);
      const isV14Cart = String(p).replace(/\\/g, '/').includes('/cartridges_v14/');
      const direct = `${WSL2_EXT4_MODELS}/${bn}`;
      if (!isV14Cart && ext4ModelSet.has(direct)) return direct;
      const inCartV14 = `${WSL2_EXT4_MODELS}/cartridges_v14/${bn}`;
      if (ext4ModelSet.has(inCartV14)) return inCartV14;
      const inCart = `${WSL2_EXT4_MODELS}/cartridges/${bn}`;
      if (!isV14Cart && ext4ModelSet.has(inCart)) return inCart;
      if (ext4ModelSet.has(direct)) return direct;
    }
    return relative(RUNTIME_ROOT, p).replace(/\\/g, '/');
  };
  const args = [
    '-m', rel(modelPath),
    '--host', '127.0.0.1',
    '--port', String(port),
    '-c', String(ctxSize),
    '-ngl', String(ngl),
    '--flash-attn', 'on',
    '--cache-type-k', 'f16',
    '--cache-type-v', 'f16',
    '--jinja',
    '--repeat-penalty', '1.0',
    '--dry-multiplier', '0.8',
    '--dry-base', '1.75',
    '--dry-allowed-length', '2',
  ];

  if (draftModelPath && existsSync(draftModelPath)) {
    args.push('-md', rel(draftModelPath), '-ngld', String(ngl));
  } else if (specType === 'ngram-map-k') {
    args.push(
      '--spec-type', 'ngram-map-k',
      '--spec-ngram-map-k-size-n', '12',
      '--spec-ngram-map-k-size-m', '48',
      '--spec-draft-n-max', '64'
    );
  } else if (specType === 'ngram-map-k4v') {
    args.push(
      '--spec-type', 'ngram-map-k4v',
      '--spec-ngram-map-k-size-n', '12',
      '--spec-ngram-map-k-size-m', '48',
      '--spec-draft-n-max', '64'
    );
  }

  if (cartridges.length > 0) {
    args.push('--lora-scaled', cartridges.map((c) => `${rel(c.path)}:0.0`).join(','));
  }
  return args;
}

export async function startLlamaBackend({
  modelPath,
  port = 18080,
  ctxSize = 4096,
  draftModelPath = null,
  specType = null,
  loadCartridges = true,
  backend = 'auto',
  ownerTag = 'foundry_ttc',
} = {}) {
  const useWsl2 = backend === 'wsl2' || (backend === 'auto' && hasWsl2LlguidanceServer());
  const exe = useWsl2 ? 'wsl' : findLlamaServerExe();
  if (!exe) throw new Error(`llama-server.exe not found under ${DEFAULT_LLAMA_DIR}`);
  if (!modelPath || !existsSync(modelPath)) throw new Error(`Model GGUF not found: ${modelPath}`);

  const lease = await acquireGpuLease('ModeA_LLM', ownerTag);
  const cartridges = loadCartridges ? discoverCartridges() : [];
  const ext4ModelSet = useWsl2 ? getWsl2Ext4ModelSet() : null;
  const args = buildLlamaServerArgs({ modelPath, port, ctxSize, draftModelPath, specType, cartridges, ext4ModelSet });
  const rawArgs = args;
  const runtimeMnt = '/mnt/' + RUNTIME_ROOT[0].toLowerCase() + RUNTIME_ROOT.slice(2).replace(/\\/g, '/');
  const spawnCmd = useWsl2 ? 'wsl' : exe;
  const wslCmd = `export LD_LIBRARY_PATH="/opt/wishsmith/llama.cpp/build/bin:/usr/local/cuda-12.8/lib64:/usr/lib/wsl/lib:\${LD_LIBRARY_PATH:-}"; cd '${runtimeMnt}' && exec ${WSL2_LLAMA_BIN} ${rawArgs.map((a) => `'${String(a).replace(/'/g, "'\\''")}'`).join(' ')}`;
  const spawnArgs = useWsl2
    ? ['-d', 'Ubuntu-24.04', '--', 'bash', '-lc', wslCmd]
    : rawArgs;
  const modelStorage = useWsl2 && ext4ModelSet?.has(`${WSL2_EXT4_MODELS}/${basename(modelPath)}`) ? 'wsl2_ext4' : 'win_host';
  const serverUrl = `http://127.0.0.1:${port}`;

  let stderrTail = '';
  const proc = spawn(spawnCmd, spawnArgs, { cwd: RUNTIME_ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
  registerChildPid(proc.pid, ownerTag, 900000);
  proc.stderr?.on('data', (d) => {
    stderrTail = (stderrTail + d.toString()).slice(-4000);
  });

  try {
    // Wait until /health returns 200 ok
    const deadline = Date.now() + 90000;
    let ready = false;
    while (Date.now() < deadline) {
      if (proc.exitCode !== null) {
        throw new Error(`llama-server exited early (code=${proc.exitCode}): ${stderrTail}`);
      }
      try {
        const r = await fetch(`${serverUrl}/health`, { signal: AbortSignal.timeout(1500) });
        if (r.ok) {
          const j = await r.json();
          if (j.status === 'ok') { ready = true; break; }
        }
      } catch {}
      await new Promise((r) => setTimeout(r, 400));
    }
    if (!ready) throw new Error(`llama-server health timeout after 90s: ${stderrTail}`);

    // Discover loaded LoRA adapter IDs via GET /lora-adapters
    let adapterList = [];
    try {
      const lr = await fetch(`${serverUrl}/lora-adapters`, { signal: AbortSignal.timeout(3000) });
      if (lr.ok) adapterList = await lr.json();
    } catch {}

    // 1-token `%llguidance {}` capability probe
    let llguidanceSupported = false;
    let llguidanceProbeDetail = '';
    try {
      const pr = await fetch(`${serverUrl}/completion`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: 'Say ok:',
          n_predict: 1,
          temperature: 0,
          grammar: '%llguidance {}\nstart: "ok"',
        }),
        signal: AbortSignal.timeout(10000),
      });
      if (pr.ok) {
        const pj = await pr.json();
        llguidanceSupported = Boolean(pj && typeof pj.content === 'string' && !pj.error);
        llguidanceProbeDetail = llguidanceSupported ? 'LLAMA_USE_LLGUIDANCE=ON' : JSON.stringify(pj);
      } else {
        llguidanceProbeDetail = `HTTP ${pr.status}: ${(await pr.text()).slice(0, 200)}`;
      }
    } catch (err) {
      llguidanceProbeDetail = String(err.message);
    }

    let lastAdapterKey = '[]';
    let loraSwitches = 0;

    function buildAdapterVec(scaleMap = {}) {
      const clamped = clampAdapters(scaleMap);
      return adapterList.map((ad, idx) => {
        const fname = basename(ad.path || cartridges[idx]?.path || '', '.gguf');
        const stem = fname.replace(/-f16$/i, '');
        const aliasStem = stem === 'saboteur_challenge' ? 'saboteur_chaos' : (stem === 'saboteur_chaos' ? 'saboteur_challenge' : '');
        const rawVal =
          clamped[ad.id] ??
          clamped[fname] ??
          clamped[stem] ??
          clamped[`${stem}-f16`] ??
          (aliasStem ? (clamped[aliasStem] ?? clamped[`${aliasStem}-f16`]) : undefined) ??
          clamped[idx] ??
          0.0;
        const val = Number(rawVal) < 0.10 ? 0.0 : Number(rawVal);
        return { id: ad.id, scale: val };
      });
    }

    async function setAdapters(scaleMap = {}) {
      if (!adapterList.length) return false;
      const body = buildAdapterVec(scaleMap);
      const res = await fetch(`${serverUrl}/lora-adapters`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(5000),
      });
      return res.ok;
    }

    async function complete({
      prompt,
      maxTokens = 256,
      temperature = 0.2,
      larkGrammar = null,
      gbnfGrammar = null,
      adapterScales = null,
    }) {
      const targetVec = buildAdapterVec(adapterScales || {});
      const adapterKey = JSON.stringify(targetVec);
      const adapterChanged = adapterList.length > 0 && adapterKey !== lastAdapterKey;
      if (adapterChanged) {
        // Scale-0 reset before transition + cache_prompt: false ONLY on actual clamped slot delta
        await setAdapters({});
        if (targetVec.some((x) => x.scale > 0)) await setAdapters(adapterScales);
        loraSwitches++;
        lastAdapterKey = adapterKey;
      }

      const reqBody = {
        prompt,
        n_predict: maxTokens,
        temperature,
        cache_prompt: !adapterChanged,
      };
      if (llguidanceSupported && larkGrammar) {
        reqBody.grammar = larkGrammar;
      } else if (gbnfGrammar) {
        reqBody.grammar = gbnfGrammar;
      }

      const t0 = performance.now();
      const resp = await fetch(`${serverUrl}/completion`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reqBody),
        signal: AbortSignal.timeout(60000),
      });
      const json = await resp.json();
      const wallMs = performance.now() - t0;
      const predictedN = json.timings?.predicted_n ?? json.tokens_predicted ?? 0;
      const predictedPerSec = json.timings?.predicted_per_second ?? (predictedN > 0 ? (predictedN * 1000) / wallMs : 0);
      return {
        ok: resp.ok && !json.error,
        content: json.content || '',
        tokens_predicted: predictedN,
        tok_per_sec: Number(Number(predictedPerSec).toFixed(2)),
        prompt_tok_per_sec: Number(Number(json.timings?.prompt_per_second || 0).toFixed(2)),
        wall_ms: Math.round(wallMs),
        lora_cache_hit: !adapterChanged,
        lora_switches: loraSwitches,
        grammar_mode: (llguidanceSupported && larkGrammar) ? 'llguidance' : (gbnfGrammar ? 'gbnf' : 'free'),
        error: json.error || null,
      };
    }

    return {
      serverUrl,
      exe,
      args,
      modelStorage,
      llguidanceSupported,
      llguidanceProbeDetail,
      cartridges: cartridges.map((c, idx) => ({ ...c, id: adapterList[idx]?.id ?? idx })),
      gpu: getGpuHealth(),
      complete,
      setAdapters,
      async stop() {
        killTrackedPid(proc.pid);
        lease.release();
      },
    };
  } catch (err) {
    killTrackedPid(proc.pid);
    lease.release();
    throw err;
  }
}

if (process.argv[1]?.endsWith('foundry_ttc_proxy.mjs') && process.argv.includes('--self-test')) {
  const sampleArgs = buildLlamaServerArgs({
    modelPath: join(DEFAULT_MODELS_DIR, 'wishsmith-qwen35-2b-v1.4-Q8_0.gguf'),
    cartridges: [{ name: 'godot4_pro-f16', path: join(DEFAULT_CARTRIDGES_V14_DIR, 'godot4_pro-f16.gguf') }],
    ext4ModelSet: new Set([
      '/opt/wishsmith/models/wishsmith-qwen35-2b-v1.4-Q8_0.gguf',
      '/opt/wishsmith/models/cartridges/godot4_pro-f16.gguf',
      '/opt/wishsmith/models/cartridges_v14/godot4_pro-f16.gguf',
    ]),
  });
  const loraIdx = sampleArgs.indexOf('--lora-scaled');
  if (loraIdx === -1 || !sampleArgs[loraIdx + 1].includes('cartridges_v14/godot4_pro-f16.gguf')) {
    throw new Error(`cartridges_v14 ext4 path priority failed: ${sampleArgs.join(' ')}`);
  }
  console.log('FOUNDRY_TTC_PROXY_V14_SELFTEST_OK', JSON.stringify({ loraArg: sampleArgs[loraIdx + 1] }));
} else if (process.argv[1]?.endsWith('foundry_ttc_proxy.mjs') && process.argv.includes('--serve')) {
  const v14Default = join(DEFAULT_MODELS_DIR, 'wishsmith-qwen35-2b-v1.4-Q8_0.gguf');
  const modelArg = process.argv.find((a) => a.endsWith('.gguf'))
    || (existsSync(v14Default) ? v14Default : join(DEFAULT_MODELS_DIR, 'wishsmith-qwen35-2b-v1.3-Q4_K_M.gguf'));
  const proxyPort = Number(process.env.FOUNDRY_PROXY_PORT || 18090);
  const backend = await startLlamaBackend({ modelPath: modelArg, port: 18080, ownerTag: 'ttc_proxy_daemon' });

  const srv = createServer(async (req, res) => {
    if (req.method === 'GET' && req.url === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, llguidanceSupported: backend.llguidanceSupported, cartridges: backend.cartridges.length, gpu: getGpuHealth() }));
      return;
    }
    if (req.method === 'POST' && req.url === '/v1/wishsmith/generate') {
      let body = '';
      req.on('data', (c) => { body += c; });
      req.on('end', async () => {
        try {
          const out = await backend.complete(JSON.parse(body || '{}'));
          res.writeHead(out.ok ? 200 : 500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(out));
        } catch (err) {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: false, error: err.message }));
        }
      });
      return;
    }
    res.writeHead(404);
    res.end();
  });
  srv.listen(proxyPort, '127.0.0.1', () => {
    console.log('FOUNDRY_TTC_PROXY_READY', JSON.stringify({ proxyPort, llguidanceSupported: backend.llguidanceSupported, cartridges: backend.cartridges.length }));
  });
  process.on('SIGINT', async () => { srv.close(); await backend.stop(); process.exit(0); });
}
