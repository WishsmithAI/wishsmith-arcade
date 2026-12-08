// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Builds `foundry/held_out_hashes.json` from all WishBench v2/v3/v4 held-out tasks
 * + Passport flagship tasks + any fetched eval manifests so RLVR shard exporters
 * can mathematically guarantee 0 held-out task leaks.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const WISHSMITH_ROOT = resolve(ROOT, '..');
const DOUBT_KIT = join(WISHSMITH_ROOT, 'wishsmith-doubt-kit');
const OUT_PATH = join(ROOT, 'foundry', 'held_out_hashes.json');

function norm(s) {
  return String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();
}
function sha(s) {
  return createHash('sha256').update(String(s || ''), 'utf8').digest('hex');
}

export async function buildHeldOutHashes() {
  const promptHashes = new Set();
  const taskIds = new Set();

  // 1. WishBench v4 (24 unseen tasks)
  const v4Path = join(DOUBT_KIT, 'wishbench', 'v4_tasks.mjs');
  if (existsSync(v4Path)) {
    const mod = await import(`file:///${v4Path.replace(/\\/g, '/')}`);
    for (const t of mod.V4_3D_TASKS || []) {
      if (t.id) taskIds.add(t.id);
      if (t.prompt) promptHashes.add(sha(norm(t.prompt)));
    }
  }

  // 2. WishBench v2 (21) & v3 (12) from run_llm_eval.mjs via static parse (avoids executing CLI entrypoint)
  const evalPath = join(DOUBT_KIT, 'wishbench', 'run_llm_eval.mjs');
  if (existsSync(evalPath)) {
    const src = readFileSync(evalPath, 'utf8');
    const idRe = /\bid:\s*'([^']+)'/g;
    let m;
    while ((m = idRe.exec(src)) !== null) taskIds.add(m[1]);
    const bpRe = /\bblindPrompt:\s*'([^']+)'/g;
    while ((m = bpRe.exec(src)) !== null) promptHashes.add(sha(norm(m[1])));
    const pStrRe = /\bprompt:\s*'([^']+)'/g;
    while ((m = pStrRe.exec(src)) !== null) promptHashes.add(sha(norm(m[1])));
    const pArrRe = /\bprompt:\s*\[([\s\S]*?)\]\.join\('\\n'\)/g;
    while ((m = pArrRe.exec(src)) !== null) {
      const joined = m[1].replace(/'\s*,\s*\n\s*'/g, '\n').replace(/^[\s']+|[\s',]+$/g, '');
      promptHashes.add(sha(norm(joined)));
    }
  }

  // 3. WishBench Portals & Mistake Museum case IDs
  const museumDir = join(DOUBT_KIT, 'mistake-museum', 'known-failures');
  if (existsSync(museumDir)) {
    for (const ent of readdirSync(museumDir, { withFileTypes: true })) {
      if (ent.isDirectory()) taskIds.add(ent.name);
    }
  }

  // 4. Optional local eval manifests under _foundry_runtime/eval_tasks
  const runtimeEvalDir = join(WISHSMITH_ROOT, '_foundry_runtime', 'eval_tasks');
  if (existsSync(runtimeEvalDir)) {
    for (const f of readdirSync(runtimeEvalDir).filter((x) => x.endsWith('.json') || x.endsWith('.jsonl'))) {
      const txt = readFileSync(join(runtimeEvalDir, f), 'utf8');
      for (const line of txt.split(/\r?\n/)) {
        const t = line.trim();
        if (!t || !t.startsWith('{')) continue;
        try {
          const o = JSON.parse(t);
          if (o.id || o.task_id) taskIds.add(String(o.id || o.task_id));
          if (o.prompt) promptHashes.add(sha(norm(o.prompt)));
        } catch {}
      }
    }
  }

  const out = {
    schema: 'wishsmith.held_out_hashes/1',
    generated_ts: new Date().toISOString(),
    task_id_count: taskIds.size,
    prompt_hash_count: promptHashes.size,
    task_ids: [...taskIds].sort(),
    prompt_hashes: [...promptHashes].sort(),
  };
  mkdirSync(dirname(OUT_PATH), { recursive: true });
  writeFileSync(OUT_PATH, JSON.stringify(out, null, 2) + '\n', 'utf8');
  return out;
}

if (process.argv[1]?.endsWith('build_held_out_hashes.mjs')) {
  const res = await buildHeldOutHashes();
  console.log('HELD_OUT_HASHES_OK', JSON.stringify({ task_ids: res.task_id_count, prompt_hashes: res.prompt_hash_count }));
}
