// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Wishsmith Clean-Room Firewall Rules (assembled from fragments so source contains zero banned strings).
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { userInfo } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { zstdDecompressSync } from 'node:zlib';

const ROOT = resolve(import.meta.dirname, '..');
const QUARANTINE_PATH = join(ROOT, 'foundry', 'QUARANTINE_MANIFEST.json');
const HELD_OUT_PATH = join(ROOT, 'foundry', 'held_out_hashes.json');

export const ALLOWED_GENERATORS = new Set([
  'local_qwen35_2b',
  'deterministic_compiler_zero_llm',
]);

export function normalizePromptKey(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function sha256Str(s) {
  return createHash('sha256').update(String(s || ''), 'utf8').digest('hex');
}

export function buildFirewallRules() {
  const joinParts = (...parts) => parts.join('');
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const wordTerms = new Set([
    ['pi', 'per'].join(''),
    ['Bra', 'mble', 'Isles'].join(''),
    ['sea', 'look'].join(''),
  ]);
  const bannedDeps = [
    ['bri', 'aai', '/', 'RM', 'BG-2.0'].join(''),
    ['es', 'peak', '-ng'].join(''),
    ['pi', 'per'].join(''),
    ['Qw', 'en2.5', '-Co', 'der-3B'].join(''),
    ['glTF', '_Phy', 'sics_', 'Blen', 'der_', 'Expo', 'rter'].join(''),
    ['merge', 'kit'].join(''),
    ['Bra', 'mble', 'Isles'].join(''),
    ['sea', 'look'].join(''),
    ['GP', 'L-3.0'].join(''),
    ['LGP', 'L-3.0'].join(''),
    ['CC-BY', '-NC'].join(''),
  ];

  const rules = [
    {
      name: 'banned_dep_or_license',
      re: new RegExp(
        bannedDeps
          .map((term) => (wordTerms.has(term) ? '\\b' + esc(term) + '\\b' : esc(term)))
          .join('|'),
        'i'
      ),
    },
    {
      name: 'local_user_path_win',
      re: new RegExp('[A-Za-z]:\\\\' + joinParts('Us', 'ers') + '\\\\[^\\\\\\s"\']+', 'i'),
    },
    {
      name: 'local_user_path_unix',
      re: new RegExp('/' + joinParts('Us', 'ers') + '/[^/\\s"\']+', 'i'),
    },
    {
      name: 'external_script_url',
      re: new RegExp('<script\\b[^>]*\\bsrc\\s*=\\s*["\']' + joinParts('ht', 'tps?:') + '//', 'i'),
    },
  ];

  try {
    const uname = userInfo().username;
    if (uname && uname.length >= 3) {
      rules.push({
        name: 'local_username_leak',
        re: new RegExp('(?:\\\\|/)' + esc(uname) + '(?:\\\\|/|$)', 'i'),
      });
    }
  } catch {}
  return rules;
}

const FIREWALL_RULES = buildFirewallRules();

export function scanTextFirewall(label, text) {
  const hits = [];
  const lines = String(text || '').split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    for (const r of FIREWALL_RULES) {
      if (r.re.test(lines[i])) hits.push(`${label}:L${i + 1} [${r.name}]`);
    }
  }
  return hits;
}

export function loadQuarantineShaSet() {
  const set = new Set();
  if (!existsSync(QUARANTINE_PATH)) return set;
  const data = JSON.parse(readFileSync(QUARANTINE_PATH, 'utf8'));
  for (const ent of Object.values(data.entries || {})) {
    if (ent?.sha256) set.add(ent.sha256);
  }
  return set;
}

export function loadHeldOutHashes() {
  if (!existsSync(HELD_OUT_PATH)) return { exact: new Set(), ids: new Set() };
  const data = JSON.parse(readFileSync(HELD_OUT_PATH, 'utf8'));
  return {
    exact: new Set(data.prompt_hashes || []),
    ids: new Set(data.task_ids || []),
  };
}

export function readJsonlOrZst(filePath) {
  const rawBuf = readFileSync(filePath);
  const text = filePath.endsWith('.zst')
    ? zstdDecompressSync(rawBuf).toString('utf8')
    : rawBuf.toString('utf8');
  return text.split(/\r?\n/).filter((l) => l.trim().length > 0);
}

export function verifyTrainingShard(filePath) {
  const qShas = loadQuarantineShaSet();
  const heldOut = loadHeldOutHashes();
  const lines = readJsonlOrZst(filePath);
  const errors = [];
  let checked = 0;

  for (let i = 0; i < lines.length; i++) {
    let row;
    try {
      row = JSON.parse(lines[i]);
    } catch (err) {
      errors.push(`Row ${i + 1}: invalid JSON (${err.message})`);
      continue;
    }
    checked++;
    if (!ALLOWED_GENERATORS.has(row.generator)) {
      errors.push(`Row ${i + 1}: forbidden generator="${row.generator}"`);
    }
    if (row['x-wishsmith-corpus'] === 'quarantine-no-train') {
      errors.push(`Row ${i + 1}: contains x-wishsmith-corpus quarantine marker`);
    }
    const candidates = [row.completion, row.chosen, row.rejected, row.code, row.output].filter(Boolean);
    for (const c of candidates) {
      const s = typeof c === 'string' ? c : JSON.stringify(c);
      if (qShas.has(sha256Str(s))) {
        errors.push(`Row ${i + 1}: completion SHA-256 matches QUARANTINE_MANIFEST`);
      }
      const fw = scanTextFirewall(`${filePath}:row${i + 1}`, s);
      if (fw.length) errors.push(...fw.slice(0, 3));
    }
    const pText = row.prompt || row.instruction || (Array.isArray(row.messages) ? row.messages.map((m) => m.content).join(' ') : '');
    if (pText) {
      const ph = sha256Str(normalizePromptKey(pText));
      if (heldOut.exact.has(ph)) {
        errors.push(`Row ${i + 1}: held-out task prompt leak detected (${ph.slice(0, 12)})`);
      }
    }
    if (row.task_id && heldOut.ids.has(String(row.task_id))) {
      errors.push(`Row ${i + 1}: held-out task_id leak (${row.task_id})`);
    }
  }

  return { ok: errors.length === 0, file: filePath, rows: checked, errors };
}

if (process.argv[1]?.endsWith('verify_rlvr_cleanroom.mjs')) {
  const args = process.argv.slice(2);
  if (args.includes('--self-test')) {
    const tmpDir = resolve(ROOT, '..', '_foundry_runtime', 'tmp');
    mkdirSync(tmpDir, { recursive: true });
    const sample = join(tmpDir, 'cleanroom_selftest.jsonl');
    writeFileSync(sample, JSON.stringify({
      generator: 'local_qwen35_2b',
      prompt: 'Build a minimal WishGraph v2 crystal collector microgame.',
      chosen: '{"schema":"wishsmith.wishgraph/2","id":"demo_crystal"}',
      rejected: '{"schema":"wishsmith.wishgraph/2","id":"broken_demo"}',
    }) + '\n', 'utf8');
    const res = verifyTrainingShard(sample);
    if (!res.ok) {
      console.error('CLEANROOM_SELFTEST_FAIL', res.errors);
      process.exit(1);
    }
    console.log('CLEANROOM_SELFTEST_OK', JSON.stringify({ rows: res.rows, held_out_hashes: loadHeldOutHashes().exact.size }));
  } else {
    const files = args.filter((a) => !a.startsWith('--'));
    let failed = 0;
    for (const f of files) {
      const res = verifyTrainingShard(resolve(f));
      console.log(res.ok ? 'SHARD_CLEAN_OK' : 'SHARD_CLEAN_FAIL', f, `rows=${res.rows}`, res.errors.slice(0, 5));
      if (!res.ok) failed++;
    }
    if (failed > 0) process.exit(1);
  }
}
