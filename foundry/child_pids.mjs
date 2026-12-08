// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const CHILD_PIDS_PATH = join(tmpdir(), 'wishsmith_child_pids.json');

function loadRegistry() {
  if (!existsSync(CHILD_PIDS_PATH)) return [];
  try {
    const arr = JSON.parse(readFileSync(CHILD_PIDS_PATH, 'utf8'));
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function saveRegistry(entries) {
  writeFileSync(CHILD_PIDS_PATH, JSON.stringify(entries, null, 2), 'utf8');
}

export function registerChildPid(pid, tag = 'chrome-cdp', ttlMs = 180000) {
  if (!pid || !Number.isInteger(pid) || pid <= 0) return null;
  const now = Date.now();
  const entries = loadRegistry().filter((e) => e.pid !== pid);
  const entry = { pid, tag, spawned_ms: now, expire_ms: now + ttlMs };
  entries.push(entry);
  saveRegistry(entries);
  return entry;
}

export function killTrackedPid(pid) {
  if (!pid || !Number.isInteger(pid) || pid <= 0) return false;
  try {
    if (process.platform === 'win32') {
      execFileSync('taskkill', ['/F', '/T', '/PID', String(pid)], { stdio: 'ignore', timeout: 5000 });
    } else {
      try { process.kill(-pid, 'SIGKILL'); } catch {}
      process.kill(pid, 'SIGKILL');
    }
  } catch {}
  const remaining = loadRegistry().filter((e) => e.pid !== pid);
  saveRegistry(remaining);
  return true;
}

export function sweepExpiredChildPids({ forceAll = false } = {}) {
  const now = Date.now();
  const entries = loadRegistry();
  const kept = [];
  let killed = 0;
  for (const e of entries) {
    if (forceAll || now >= (e.expire_ms || 0)) {
      try {
        if (process.platform === 'win32') {
          execFileSync('taskkill', ['/F', '/T', '/PID', String(e.pid)], { stdio: 'ignore', timeout: 5000 });
        } else {
          try { process.kill(-e.pid, 'SIGKILL'); } catch {}
          process.kill(e.pid, 'SIGKILL');
        }
      } catch {}
      killed++;
    } else {
      kept.push(e);
    }
  }
  saveRegistry(kept);
  return { killed, remaining: kept.length };
}

if (process.argv[1]?.endsWith('child_pids.mjs')) {
  const forceAll = process.argv.includes('--sweep-all');
  const res = sweepExpiredChildPids({ forceAll });
  console.log('CHILD_PIDS_SWEEP', JSON.stringify(res));
}
