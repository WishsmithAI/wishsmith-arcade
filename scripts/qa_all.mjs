#!/usr/bin/env node
// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const args = process.argv.slice(2);
const getArg = (flag, fallback) => {
  const idx = args.indexOf(flag);
  return idx >= 0 && args[idx + 1] ? args[idx + 1] : fallback;
};

const wsBin = getArg('--ws', process.env.WISHSMITH_BIN || '');
const godotBin = getArg('--godot', process.env.GODOT_BIN || '');
const mode = getArg('--mode', 'both'); // web | godot | both | sample
const concurrency = Number(getArg('--concurrency', '4'));

if (!wsBin || !fs.existsSync(wsBin)) {
  console.error('Usage: node scripts/qa_all.mjs --ws <wishsmith.mjs> [--godot <godot.exe>] [--mode both|web|godot|sample] [--concurrency 4]');
  process.exit(1);
}

const catalogPath = path.join(root, 'arcade_catalog.json');
const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
let games = catalog.games || [];

if (mode === 'sample') {
  const seen = new Set();
  games = games.filter((g) => {
    const key = g.genre || g.kit || g.id;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

const jobs = [];
for (const g of games) {
  const genre = g.genre || g.kit || 'unknown';
  if (mode === 'both' || mode === 'web' || mode === 'sample') {
    jobs.push({ id: g.id, kit: genre, engine: 'web', dir: path.join(root, 'builds', 'web', g.id) });
  }
  if ((mode === 'both' || mode === 'godot' || mode === 'sample') && godotBin) {
    jobs.push({ id: g.id, kit: genre, engine: 'godot', dir: path.join(root, 'builds', 'godot', g.id) });
  }
}

console.log(`Running ${jobs.length} live wishsmith checks (mode=${mode}, concurrency=${concurrency})...`);

let idx = 0;
let passed = 0;
const failures = [];

async function worker() {
  while (idx < jobs.length) {
    const job = jobs[idx++];
    const cliArgs = [wsBin, 'check', job.dir, '--tier', 'full'];
    if (job.engine === 'godot') cliArgs.push('--godot', godotBin);
    try {
      const { stdout, stderr } = await execFileAsync(process.execPath, cliArgs, {
        env: { ...process.env },
        timeout: 90000,
        maxBuffer: 1024 * 1024 * 4,
      });
      if (/FLOAT_CHECK ok/.test(stdout + stderr)) {
        passed++;
      } else {
        failures.push({ ...job, output: (stdout + '\n' + stderr).trim().slice(0, 600) });
      }
    } catch (err) {
      const out = ((err.stdout || '') + '\n' + (err.stderr || '') + '\n' + (err.message || '')).trim();
      failures.push({ ...job, output: out.slice(0, 600) });
    }
    const done = passed + failures.length;
    if (done % 20 === 0 || done === jobs.length) {
      console.log(`Progress: ${done}/${jobs.length} (pass=${passed}, fail=${failures.length})`);
    }
  }
}

await Promise.all(Array.from({ length: Math.max(1, concurrency) }, () => worker()));

console.log(`\nQA SUMMARY: ${passed}/${jobs.length} PASSED, ${failures.length} FAILED`);
if (failures.length) {
  for (const f of failures) {
    console.log(`\n[FAIL] ${f.engine}:${f.id} (${f.kit})\n${f.output}`);
  }
  process.exit(1);
}
