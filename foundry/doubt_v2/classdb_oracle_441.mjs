// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Sub-millisecond Godot 4.4.1 ClassDB AST Validator & Godot 3->4 Auto-Healer (`classdb_oracle_441.mjs`).
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const INDEX_PATH = join(import.meta.dirname, 'classdb_441_index.json');

let _cachedIndex = null;
let _resolvedMembers = new Map();

export function loadClassDbIndex() {
  if (_cachedIndex) return _cachedIndex;
  if (!existsSync(INDEX_PATH)) throw new Error(`Missing ClassDB index: ${INDEX_PATH}`);
  _cachedIndex = JSON.parse(readFileSync(INDEX_PATH, 'utf8'));
  return _cachedIndex;
}
if (existsSync(INDEX_PATH)) loadClassDbIndex();

export function getClassMembers(className) {
  if (_resolvedMembers.has(className)) return _resolvedMembers.get(className);
  const idx = loadClassDbIndex();
  const methods = new Set();
  const props = new Set();
  const signals = new Set();
  let cur = className;
  let guard = 0;
  while (cur && idx.classes[cur] && guard++ < 32) {
    const info = idx.classes[cur];
    for (const m of info.methods || []) methods.add(m);
    for (const p of info.props || []) props.add(p);
    for (const s of info.signals || []) signals.add(s);
    cur = info.inherits;
  }
  const res = { exists: Boolean(idx.classes[className]), methods, props, signals };
  _resolvedMembers.set(className, res);
  return res;
}

export const GODOT3_CLASS_REMAP = {
  KinematicBody3D: 'CharacterBody3D',
  KinematicBody: 'CharacterBody3D',
  Spatial: 'Node3D',
  KinematicBody2D: 'CharacterBody2D',
  YSort: 'Node2D',
  Particles: 'GPUParticles3D',
  Particles2D: 'GPUParticles2D',
  StreamTexture: 'CompressedTexture2D',
  CubeMesh: 'BoxMesh',
};

export function validateTscnAgainstClassDb(tscnText) {
  const t0 = performance.now();
  const idx = loadClassDbIndex();
  const errors = [];
  const nodeRe = /\[node\s+[^\]]*type="([A-Za-z0-9_]+)"/g;
  let m;
  while ((m = nodeRe.exec(tscnText)) !== null) {
    const typeName = m[1];
    if (!idx.classes[typeName]) {
      const hint = GODOT3_CLASS_REMAP[typeName] ? ` (use Godot 4 '${GODOT3_CLASS_REMAP[typeName]}')` : '';
      errors.push({ code: 'CLASSDB_UNKNOWN_NODE_TYPE', type: typeName, msg: `Unknown Godot 4.4.1 node type "${typeName}"${hint}` });
    }
  }
  return { ok: errors.length === 0, errors, elapsed_ms: Number((performance.now() - t0).toFixed(3)) };
}

export function validateGdScriptAgainstClassDb(gdText) {
  const t0 = performance.now();
  const idx = loadClassDbIndex();
  const errors = [];

  const extMatch = gdText.match(/^\s*extends\s+([A-Za-z0-9_]+)/m);
  const baseClass = extMatch ? extMatch[1] : null;
  if (baseClass && !idx.classes[baseClass]) {
    const hint = GODOT3_CLASS_REMAP[baseClass] ? ` -> ${GODOT3_CLASS_REMAP[baseClass]}` : '';
    errors.push({ code: 'CLASSDB_UNKNOWN_BASE_CLASS', class: baseClass, msg: `Unknown Godot 4.4.1 extends "${baseClass}"${hint}` });
  }

  // Check common Godot 3 API hallucinations
  if (/\bmove_and_slide\s*\([^)]+\)/.test(gdText)) {
    errors.push({ code: 'GD4_MOVE_AND_SLIDE_ARGS', msg: 'Godot 4 move_and_slide() takes 0 arguments; set velocity property first' });
  }
  if (/\.instance\s*\(\s*\)/.test(gdText)) {
    errors.push({ code: 'GD4_INSTANCE_RENAMED', msg: 'PackedScene.instance() was renamed to instantiate() in Godot 4' });
  }
  if (/^\s*yield\s*\(/m.test(gdText)) {
    errors.push({ code: 'GD4_YIELD_REMOVED', msg: 'yield() removed in Godot 4; use await' });
  }
  if (/^\s*(?:export|onready)\s+(?:var|\()/m.test(gdText)) {
    errors.push({ code: 'GD4_ANNOTATION_REQUIRED', msg: 'Use @export / @onready annotations in Godot 4' });
  }
  if (baseClass === 'CharacterBody3D' && /^\s*var\s+velocity\b/m.test(gdText)) {
    errors.push({ code: 'GD4_DUPLICATE_VELOCITY', msg: 'CharacterBody3D already defines velocity built-in; remove redeclaration `var velocity`' });
  }

  // Verify self method/property calls if inside known ClassDB hierarchy
  if (baseClass && idx.classes[baseClass]) {
    const info = getClassMembers(baseClass);
    const exportMatch = gdText.matchAll(/\bself\.([a-z_][a-z0-9_]*)\s*\(/g);
    const localFns = new Set([...gdText.matchAll(/^\s*func\s+([A-Za-z0-9_]+)\s*\(/gm)].map((x) => x[1]));
    for (const em of exportMatch) {
      const fn = em[1];
      if (!info.methods.has(fn) && !localFns.has(fn)) {
        errors.push({ code: 'CLASSDB_MISSING_METHOD', method: fn, baseClass, msg: `Method "${fn}()" not found on ${baseClass} in Godot 4.4.1` });
      }
    }
  }

  return { ok: errors.length === 0, errors, elapsed_ms: Number((performance.now() - t0).toFixed(3)) };
}

export function healGdAndTscnDeterministic(text, filename = 'script.gd') {
  const t0 = performance.now();
  let out = String(text || '');
  const notes = [];

  for (const [oldCls, newCls] of Object.entries(GODOT3_CLASS_REMAP)) {
    const reExt = new RegExp(`(\\bextends\\s+)${oldCls}\\b`, 'g');
    if (reExt.test(out)) {
      out = out.replace(reExt, `$1${newCls}`);
      notes.push(`remap_extends:${oldCls}->${newCls}`);
    }
    const reType = new RegExp(`(type=")${oldCls}(")`, 'g');
    if (reType.test(out)) {
      out = out.replace(reType, `$1${newCls}$2`);
      notes.push(`remap_tscn_node:${oldCls}->${newCls}`);
    }
  }

  if (filename.endsWith('.gd')) {
    if (/\bextends\s+CharacterBody3D\b/.test(out) && /^\s*var\s+velocity\b.*$/m.test(out)) {
      out = out.replace(/^\s*var\s+velocity\b.*\r?\n?/gm, '');
      notes.push('remove_duplicate_velocity');
    }
    if (/\.instance\s*\(\s*\)/.test(out)) {
      out = out.replace(/\.instance\s*\(\s*\)/g, '.instantiate()');
      notes.push('instance_to_instantiate');
    }
    if (/\b(?:[A-Za-z0-9_]+\s*=\s*)?move_and_slide\s*\(([^,)]+)(?:,[^)]+)?\)/.test(out)) {
      out = out.replace(/([ \t]*)(?:[A-Za-z0-9_]+\s*=\s*)?move_and_slide\s*\(([^,)]+)(?:,[^)]+)?\)/g, '$1velocity = $2\n$1move_and_slide()');
      notes.push('move_and_slide_0arg');
    }
    if (/^\s*onready\s+var\b/m.test(out)) {
      out = out.replace(/^([ \t]*)onready\s+var\b/gm, '$1@onready var');
      notes.push('onready_annotation');
    }
    if (/^\s*export\s+var\b/m.test(out)) {
      out = out.replace(/^([ \t]*)export\s+var\b/gm, '$1@export var');
      notes.push('export_annotation');
    }
  }

  // Apply crystallized autofixers dynamically if present
  const autofixDir = join(import.meta.dirname, 'autofixers');
  if (existsSync(autofixDir)) {
    for (const f of readdirSync(autofixDir).filter((x) => x.startsWith('fix_rsi_') && x.endsWith('.mjs')).sort()) {
      // Loaded lazily in async runner if needed
    }
  }

  return {
    changed: out !== text,
    text: out,
    notes,
    elapsed_ms: Number((performance.now() - t0).toFixed(3)),
  };
}
