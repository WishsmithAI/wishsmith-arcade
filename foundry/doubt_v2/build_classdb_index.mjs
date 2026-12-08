// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Extracts Godot 4.4.1 ClassDB (`extension_api.json`) into a compact `< 1 ms` runtime index
 * `foundry/doubt_v2/classdb_441_index.json`.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { RUNTIME_ROOT } from '../gpu_lease.mjs';

const GODOT_441 = process.env.GODOT_BIN || 'C:\\tools\\godot\\Godot_v4.4.1-stable_win64_console.exe';
const OUT_INDEX = join(import.meta.dirname, 'classdb_441_index.json');

export function buildClassDbIndex() {
  const workDir = join(RUNTIME_ROOT, 'tmp', 'godot_classdb_dump');
  mkdirSync(workDir, { recursive: true });
  try {
    execFileSync(GODOT_441, ['--headless', '--dump-extension-api'], { cwd: workDir, stdio: 'pipe', timeout: 30000 });
    const rawApiPath = join(workDir, 'extension_api.json');
    if (!existsSync(rawApiPath)) throw new Error('Godot did not emit extension_api.json');
    const api = JSON.parse(readFileSync(rawApiPath, 'utf8'));

    const classes = {};
    for (const c of api.classes || []) {
      const methods = (c.methods || []).map((m) => m.name);
      const props = (c.properties || []).map((p) => p.name);
      const signals = (c.signals || []).map((s) => s.name);
      const enums = {};
      for (const en of c.enums || []) {
        enums[en.name] = (en.values || []).map((v) => v.name);
      }
      classes[c.name] = {
        inherits: c.inherits || null,
        api_type: c.api_type || 'core',
        methods,
        props,
        signals,
      };
    }
    const builtins = {};
    for (const b of api.builtin_classes || []) {
      builtins[b.name] = {
        methods: (b.methods || []).map((m) => m.name),
        members: (b.members || []).map((m) => m.name),
      };
    }

    const index = {
      schema: 'wishsmith.classdb_index/1',
      godot_version: `${api.header?.version_major}.${api.header?.version_minor}.${api.header?.version_patch}`,
      generated_ts: new Date().toISOString(),
      class_count: Object.keys(classes).length,
      builtin_count: Object.keys(builtins).length,
      classes,
      builtins,
    };
    writeFileSync(OUT_INDEX, JSON.stringify(index), 'utf8');
    return { path: OUT_INDEX, godot_version: index.godot_version, class_count: index.class_count, builtin_count: index.builtin_count };
  } finally {
    try { rmSync(workDir, { recursive: true, force: true }); } catch {}
  }
}

if (process.argv[1]?.endsWith('build_classdb_index.mjs')) {
  const res = buildClassDbIndex();
  console.log('CLASSDB_INDEX_OK', JSON.stringify(res));
}
