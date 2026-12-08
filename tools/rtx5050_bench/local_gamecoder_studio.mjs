#!/usr/bin/env node
// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Local RTX 5050 Studio CLI powered by wishsmith-gamecoder:4b-v04 (Ollama).
 * Copies a built web game into an isolated sandbox, verifies the baseline with
 * `wishsmith check --engine web --tier full`, applies a plain-English tweak to
 * a focused game.js slice via 4B-v04, and self-heals findings up to N retries.
 */
import { spawnSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ARCADE_ROOT = resolve(__dirname, '..', '..');
const WS_BIN = resolve(ARCADE_ROOT, '..', 'wishsmith-doubt-kit', 'bin', 'wishsmith.mjs');
const CHROME_BIN =
  process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const RAW_OLLAMA_HOST = process.env.OLLAMA_HOST || 'http://127.0.0.1:11434';
const OLLAMA_URL = (
  RAW_OLLAMA_HOST.startsWith('http://') || RAW_OLLAMA_HOST.startsWith('https://')
    ? RAW_OLLAMA_HOST
    : `http://${RAW_OLLAMA_HOST}`
).replace(/\/+$/, '');

const DEFAULT_MODEL = 'wishsmith-gamecoder:4b-v04';
const DEFAULT_PROMPT =
  'Add a subtle celebratory particle flash or speed multiplier polish cleanly without changing HUD IDs.';
const DEFAULT_MAX_RETRIES = 2;

function printHelp() {
  console.log(`Usage: node tools/rtx5050_bench/local_gamecoder_studio.mjs --game <slug> [options]

Options:
  --game <slug>         Target web game slug under builds/web/<slug>/ (required unless --help)
  --prompt "<text>"     Plain-English tweak to apply (default: "${DEFAULT_PROMPT}")
  --out <sandbox_dir>   Output sandbox directory (never inside builds/web/)
  --save                Save sandbox to tools/rtx5050_bench/.studio_out/<slug> when --out is omitted
  --max-retries <n>     Self-heal retry budget on check/syntax findings (default: ${DEFAULT_MAX_RETRIES})
  --model <name>        Ollama model tag (default: ${DEFAULT_MODEL})
  --dry-run             Verify game.js, Ollama model tag, and baseline wishsmith check in temp sandbox
  --help, -h            Show this help message`);
}

function parseArgs(argv) {
  const opts = {
    game: '',
    prompt: DEFAULT_PROMPT,
    out: '',
    save: false,
    maxRetries: DEFAULT_MAX_RETRIES,
    model: DEFAULT_MODEL,
    dryRun: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      opts.help = true;
      continue;
    }
    if (arg === '--dry-run') {
      opts.dryRun = true;
      continue;
    }
    if (arg === '--save') {
      opts.save = true;
      continue;
    }

    const eqIdx = arg.indexOf('=');
    const flag = eqIdx >= 0 ? arg.slice(0, eqIdx) : arg;
    const takeValue = () => {
      if (eqIdx >= 0) return arg.slice(eqIdx + 1);
      if (i + 1 >= argv.length) {
        throw new Error(`Missing value for ${flag}`);
      }
      i += 1;
      return argv[i];
    };

    if (flag === '--game') {
      opts.game = takeValue().trim();
    } else if (flag === '--prompt') {
      opts.prompt = takeValue();
    } else if (flag === '--out') {
      opts.out = takeValue().trim();
    } else if (flag === '--max-retries') {
      const raw = takeValue();
      const parsed = Number(raw);
      if (!Number.isInteger(parsed) || parsed < 0) {
        throw new Error(`--max-retries must be a non-negative integer (got "${raw}")`);
      }
      opts.maxRetries = parsed;
    } else if (flag === '--model') {
      opts.model = takeValue().trim();
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }

  return opts;
}

function assertSafeSandboxDir(sandboxDir) {
  const buildsWebRoot = resolve(ARCADE_ROOT, 'builds', 'web');
  const resolved = resolve(sandboxDir);
  const rel = relative(buildsWebRoot.toLowerCase(), resolved.toLowerCase());
  const insideBuildsWeb = rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
  if (insideBuildsWeb) {
    throw new Error(`Refusing to write inside builds/web/: ${resolved}`);
  }
}

async function verifyOllamaModel(model) {
  const resp = await fetch(`${OLLAMA_URL}/api/tags`, {
    signal: AbortSignal.timeout(8000),
  });
  if (!resp.ok) {
    throw new Error(`Ollama API returned HTTP ${resp.status} at ${OLLAMA_URL}/api/tags`);
  }
  const data = await resp.json();
  const models = Array.isArray(data.models) ? data.models : [];
  const found = models.some((m) => m.name === model || m.model === model);
  if (!found) {
    const available = models.map((m) => m.name || m.model).filter(Boolean).join(', ') || '(none)';
    throw new Error(`Model "${model}" not found in Ollama. Available: ${available}`);
  }
}

async function chatOllama(model, systemPrompt, userPrompt, numPredict = 1400) {
  const t0 = Date.now();
  const resp = await fetch(`${OLLAMA_URL}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      stream: false,
      keep_alive: '5m',
      options: { temperature: 0.2, num_ctx: 8192, num_predict: numPredict },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    }),
    signal: AbortSignal.timeout(120000),
  });
  if (!resp.ok) {
    throw new Error(`Ollama HTTP ${resp.status}: ${await resp.text()}`);
  }
  const data = await resp.json();
  const evalCount = Number(data.eval_count || 0);
  const evalNs = Number(data.eval_duration || 1);
  return {
    content: String(data.message?.content || ''),
    evalCount,
    genTokS: Number((evalCount / (evalNs / 1e9)).toFixed(2)),
    wallMs: Date.now() - t0,
  };
}

function stripThinkBlocks(text) {
  return String(text || '')
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/<think>[\s\S]*$/gi, '')
    .trim();
}

function extractJsCodeBlock(text) {
  const cleaned = stripThinkBlocks(text);
  const jsFence = cleaned.match(/```(?:javascript|js)\s*\r?\n([\s\S]*?)```/i);
  if (jsFence) return jsFence[1].trim();
  const anyFence = cleaned.match(/```[a-z0-9_-]*\s*\r?\n([\s\S]*?)```/i);
  if (anyFence) return anyFence[1].trim();
  return cleaned;
}

function runNodeSyntaxCheck(gameJsPath) {
  const res = spawnSync(process.execPath, ['--check', gameJsPath], {
    encoding: 'utf8',
    timeout: 15000,
  });
  return {
    ok: res.status === 0,
    error: (res.stderr || res.stdout || '').trim(),
  };
}

function runWishsmithWebCheck(dir) {
  if (!existsSync(WS_BIN)) {
    throw new Error(`Missing wishsmith CLI at ${WS_BIN}`);
  }
  const args = [WS_BIN, 'check', dir, '--engine', 'web', '--tier', 'full', '--json'];
  if (existsSync(CHROME_BIN)) {
    args.push('--browser', CHROME_BIN);
  }
  const res = spawnSync(process.execPath, args, {
    encoding: 'utf8',
    timeout: 120000,
  });
  let parsed = null;
  try {
    parsed = JSON.parse(res.stdout);
  } catch {
    // Fallback when non-JSON output appears on fatal CLI error
  }
  const findings = Array.isArray(parsed?.findings) ? parsed.findings : [];
  const ok = res.status === 0 && (parsed ? parsed.ok !== false : true);
  return {
    ok,
    findings,
    rawStatus: res.status,
    stderr: (res.stderr || '').trim(),
  };
}

function formatFindings(findings, fallbackErr = '') {
  if (Array.isArray(findings) && findings.length > 0) {
    return findings
      .map((f) => `- [${f.severity || 'error'}] ${f.code || 'CHECK'}: ${f.detail || f.message || JSON.stringify(f)}`)
      .join('\n');
  }
  return fallbackErr || 'Unknown wishsmith check failure.';
}

/**
 * Scan matching braces starting at `openBraceIdx` while skipping JS strings,
 * template literals (non-nested), and single/multi-line comments.
 */
function findMatchingBrace(src, openBraceIdx) {
  let depth = 0;
  let state = 'code'; // code | sq | dq | tpl | line_comment | block_comment
  for (let i = openBraceIdx; i < src.length; i += 1) {
    const ch = src[i];
    const next = src[i + 1];

    if (state === 'line_comment') {
      if (ch === '\n') state = 'code';
      continue;
    }
    if (state === 'block_comment') {
      if (ch === '*' && next === '/') {
        state = 'code';
        i += 1;
      }
      continue;
    }
    if (state === 'sq' || state === 'dq' || state === 'tpl') {
      if (ch === '\\') {
        i += 1;
        continue;
      }
      if ((state === 'sq' && ch === "'") || (state === 'dq' && ch === '"') || (state === 'tpl' && ch === '`')) {
        state = 'code';
      }
      continue;
    }

    if (ch === '/' && next === '/') {
      state = 'line_comment';
      i += 1;
    } else if (ch === '/' && next === '*') {
      state = 'block_comment';
      i += 1;
    } else if (ch === "'") {
      state = 'sq';
    } else if (ch === '"') {
      state = 'dq';
    } else if (ch === '`') {
      state = 'tpl';
    } else if (ch === '{') {
      depth += 1;
    } else if (ch === '}') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function extractTopLevelFunctions(src) {
  const blocks = [];
  const fnRe = /^(?:async\s+)?function\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*\([^)]*\)\s*\{/gm;
  let match;
  while ((match = fnRe.exec(src)) !== null) {
    const openIdx = match.index + match[0].length - 1;
    const closeIdx = findMatchingBrace(src, openIdx);
    if (closeIdx === -1) continue;
    const code = src.slice(match.index, closeIdx + 1);
    const lineCount = code.split(/\r?\n/).length;
    blocks.push({
      kind: 'function',
      name: match[1],
      start: match.index,
      end: closeIdx + 1,
      code,
      lineCount,
    });
  }
  return blocks;
}

function buildGameSummary(src, fnBlocks) {
  const lines = src.split(/\r?\n/);
  const cfgLine = lines.find((l) => l.startsWith('const CFG')) || '';
  const appLine = lines.find((l) => l.includes('} = app;')) || '';
  const hudIds = [...src.matchAll(/document\.getElementById\(\s*['"]([^'"]+)['"]\s*\)/g)].map(
    (m) => m[1]
  );
  const fnNames = fnBlocks.map((b) => `${b.name}(${b.lineCount}L)`).join(', ');
  return [
    cfgLine ? `Config: ${cfgLine}` : null,
    appLine ? `App APIs: ${appLine}` : null,
    hudIds.length ? `HUD IDs (preserve exactly): ${[...new Set(hudIds)].join(', ')}` : null,
    fnNames ? `Top-level functions: ${fnNames}` : null,
  ]
    .filter(Boolean)
    .join('\n');
}

function selectTargetSlice(src, userPrompt) {
  const fnBlocks = extractTopLevelFunctions(src);
  const summary = buildGameSummary(src, fnBlocks);
  const totalLines = src.split(/\r?\n/).length;

  if (totalLines <= 180 || fnBlocks.length === 0) {
    return {
      mode: 'full',
      name: 'game.js',
      start: 0,
      end: src.length,
      code: src,
      summary,
    };
  }

  const tokens = userPrompt
    .toLowerCase()
    .split(/[^a-z0-9_]+/)
    .filter((t) => t.length >= 3);

  const gameplayHints = [
    'dig',
    'collect',
    'score',
    'spawn',
    'burst',
    'particle',
    'flash',
    'speed',
    'move',
    'update',
    'step',
    'tick',
    'win',
    'hit',
    'hunt',
    'celebrat',
  ];

  let best = fnBlocks[0];
  let bestScore = -1;

  for (const fn of fnBlocks) {
    const hay = `${fn.name}\n${fn.code}`.toLowerCase();
    let score = 0;
    for (const tok of tokens) {
      if (fn.name.toLowerCase().includes(tok)) score += 6;
      if (hay.includes(tok)) score += 2;
    }
    for (const hint of gameplayHints) {
      if (hay.includes(hint)) score += 1;
    }
    if (fn.lineCount >= 12 && fn.lineCount <= 160) score += 2;
    if (fn.name === 'updateHud' || fn.name === 'clamp' || fn.name === 'dist2D') score -= 3;
    if (score > bestScore) {
      bestScore = score;
      best = fn;
    }
  }

  return {
    mode: 'function',
    name: best.name,
    start: best.start,
    end: best.end,
    code: best.code,
    summary,
  };
}

function applyCandidateToSource(origSrc, slice, candidateCode) {
  if (slice.mode === 'full') {
    return candidateCode + '\n';
  }
  const fnHeaderRe = new RegExp(`^(?:async\\s+)?function\\s+${slice.name}\\b`);
  if (!fnHeaderRe.test(candidateCode)) {
    throw new Error(
      `Model output did not start with "function ${slice.name}(...)"; got: ${candidateCode.slice(0, 100)}`
    );
  }
  return origSrc.slice(0, slice.start) + candidateCode + origSrc.slice(slice.end);
}

async function runDryRun(opts, srcWebDir, gameJsPath) {
  if (!existsSync(gameJsPath)) {
    throw new Error(`Missing game.js at ${gameJsPath}`);
  }
  await verifyOllamaModel(opts.model);

  const tempSandbox = mkdtempSync(join(tmpdir(), 'ws-studio-dry-'));
  try {
    cpSync(srcWebDir, tempSandbox, { recursive: true });
    const baseline = runWishsmithWebCheck(tempSandbox);
    if (!baseline.ok) {
      throw new Error(
        `Baseline wishsmith check failed for "${opts.game}":\n${formatFindings(
          baseline.findings,
          baseline.stderr
        )}`
      );
    }
    console.log(
      `STUDIO_4B_DRY_RUN_OK ${JSON.stringify({
        game: opts.game,
        model: opts.model,
        baseline_ok: true,
      })}`
    );
  } finally {
    rmSync(tempSandbox, { recursive: true, force: true });
  }
}

async function runStudioEdit(opts, srcWebDir, srcGameJsPath) {
  if (!existsSync(srcGameJsPath)) {
    throw new Error(`Missing game.js at ${srcGameJsPath}`);
  }
  await verifyOllamaModel(opts.model);

  let sandboxDir;
  let shouldCleanup = false;

  if (opts.out) {
    sandboxDir = resolve(opts.out);
    assertSafeSandboxDir(sandboxDir);
    rmSync(sandboxDir, { recursive: true, force: true });
    mkdirSync(sandboxDir, { recursive: true });
  } else if (opts.save) {
    sandboxDir = join(__dirname, '.studio_out', opts.game);
    assertSafeSandboxDir(sandboxDir);
    rmSync(sandboxDir, { recursive: true, force: true });
    mkdirSync(sandboxDir, { recursive: true });
  } else {
    sandboxDir = mkdtempSync(join(tmpdir(), 'ws-studio-'));
    shouldCleanup = true;
  }

  try {
    cpSync(srcWebDir, sandboxDir, { recursive: true });
    const sandboxGameJs = join(sandboxDir, 'game.js');

    console.log(`[1/4] Checking baseline (${opts.game}) in sandbox...`);
    const baseline = runWishsmithWebCheck(sandboxDir);
    if (!baseline.ok) {
      throw new Error(
        `Baseline wishsmith check failed:\n${formatFindings(baseline.findings, baseline.stderr)}`
      );
    }

    const origJs = readFileSync(sandboxGameJs, 'utf8');
    const slice = selectTargetSlice(origJs, opts.prompt);
    console.log(
      `[2/4] Selected ${slice.mode} slice "${slice.name}" (${slice.code.split(/\r?\n/).length} lines) for ${opts.model}...`
    );

    const systemPrompt =
      slice.mode === 'full'
        ? 'You are Wishsmith GameCoder, an expert Three.js HTML5 game engineer. Return ONLY the complete updated JavaScript file inside one ```javascript code fence. Preserve all HUD element IDs, CFG, and registerPassport.'
        : `You are Wishsmith GameCoder, an expert Three.js HTML5 game engineer. Return ONLY the complete updated JavaScript function \`function ${slice.name}(...)\` inside one \`\`\`javascript code fence. Do not rename the function, omit existing logic, or alter HUD element IDs.`;

    let currentSlice = slice.code;
    let lastError = '';
    let passed = false;

    for (let attempt = 0; attempt <= opts.maxRetries; attempt += 1) {
      const isRetry = attempt > 0;
      const userPrompt = isRetry
        ? [
            `Your previous edit to "${opts.game}/game.js" (${slice.name}) failed verification.`,
            `Original request: ${opts.prompt}`,
            `Verification findings to fix:\n${lastError}`,
            `Context:\n${slice.summary}`,
            `Return the fixed ${slice.mode === 'full' ? 'file' : `function ${slice.name}`} inside one \`\`\`javascript code fence:`,
            `\`\`\`javascript\n${currentSlice}\n\`\`\``,
          ].join('\n\n')
        : [
            `Apply this tweak to "${opts.game}/game.js": ${opts.prompt}`,
            `File summary:\n${slice.summary}`,
            `Target ${slice.mode === 'full' ? 'file' : `function (${slice.name})`}:\n\`\`\`javascript\n${slice.code}\n\`\`\``,
          ].join('\n\n');

      console.log(
        `[3/4] Querying ${opts.model} (attempt ${attempt + 1}/${opts.maxRetries + 1})...`
      );
      const llmResp = await chatOllama(opts.model, systemPrompt, userPrompt);
      const extracted = extractJsCodeBlock(llmResp.content);
      currentSlice = extracted;

      console.log(
        `      Generated ${llmResp.evalCount} tokens (${llmResp.genTokS} tok/s, ${llmResp.wallMs} ms)`
      );

      let candidateJs;
      try {
        candidateJs = applyCandidateToSource(origJs, slice, extracted);
      } catch (err) {
        lastError = err.message;
        console.log(`      Slice validation failed: ${lastError}`);
        continue;
      }

      writeFileSync(sandboxGameJs, candidateJs, 'utf8');

      const syntax = runNodeSyntaxCheck(sandboxGameJs);
      if (!syntax.ok) {
        lastError = `node --check syntax error:\n${syntax.error}`;
        console.log(`      Syntax check failed:\n${syntax.error}`);
        continue;
      }

      console.log(`[4/4] Running wishsmith check --engine web --tier full...`);
      const checkRes = runWishsmithWebCheck(sandboxDir);
      if (checkRes.ok) {
        passed = true;
        console.log(
          `STUDIO_4B_OK ${JSON.stringify({
            game: opts.game,
            model: opts.model,
            slice: slice.name,
            attempts: attempt + 1,
            saved_dir: shouldCleanup ? null : sandboxDir,
          })}`
        );
        break;
      }

      lastError = formatFindings(checkRes.findings, checkRes.stderr);
      console.log(`      wishsmith check findings:\n${lastError}`);
    }

    if (!passed) {
      throw new Error(
        `Failed after ${opts.maxRetries + 1} attempt(s). Last findings:\n${lastError}`
      );
    }
  } finally {
    if (shouldCleanup) {
      rmSync(sandboxDir, { recursive: true, force: true });
    }
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    return;
  }
  if (!opts.game) {
    printHelp();
    throw new Error('--game <slug> is required unless --help is passed.');
  }
  if (/[/\\]/.test(opts.game) || opts.game.includes('..')) {
    throw new Error(`Invalid game slug: "${opts.game}"`);
  }

  const srcWebDir = join(ARCADE_ROOT, 'builds', 'web', opts.game);
  const srcGameJsPath = join(srcWebDir, 'game.js');

  if (opts.dryRun) {
    await runDryRun(opts, srcWebDir, srcGameJsPath);
  } else {
    await runStudioEdit(opts, srcWebDir, srcGameJsPath);
  }
}

main().catch((err) => {
  console.error(err?.stack || String(err));
  process.exit(1);
});
