// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * `wishgraph-compile` CLI (`cli.mjs`): compiles a compact `wishsmith.wishgraph/2` JSON blueprint
 * into HTML5 WebGL2, Godot 4.4.1 multi-node `.tscn` + `.gd`, or both.
 * Usage: node foundry/wishgraph_v2/cli.mjs --in <bp.json> --out <dir> [--target both|web|godot]
 */
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { compileWishGraphWeb } from './compile_web.mjs';
import { compileWishGraphGodot } from './compile_godot.mjs';

function getArg(flag, fallback = null) {
  const i = process.argv.indexOf(flag);
  return i !== -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

if (process.argv[1]?.endsWith('cli.mjs')) {
  const inPath = getArg('--in');
  const outDir = resolve(getArg('--out', './_wg_out'));
  const target = getArg('--target', 'both');
  if (!inPath) {
    console.error('Usage: wishgraph-compile --in <blueprint.json> --out <dir> [--target both|web|godot]');
    process.exit(1);
  }
  const bp = JSON.parse(readFileSync(resolve(inPath), 'utf8'));
  const res = {};
  if (target === 'both' || target === 'web') res.web = compileWishGraphWeb(bp, join(outDir, 'web'));
  if (target === 'both' || target === 'godot') res.godot = compileWishGraphGodot(bp, join(outDir, 'godot'));
  console.log('WISHGRAPH_COMPILE_OK', JSON.stringify(res));
}
