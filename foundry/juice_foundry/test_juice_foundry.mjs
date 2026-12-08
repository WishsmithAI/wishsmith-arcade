// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildGodotLeakFreeDspScript, createWebJuiceSynth } from './audio_juice_v2.mjs';
import { RUNTIME_ROOT } from '../gpu_lease.mjs';

const GODOT_441 = process.env.GODOT_BIN || 'C:\\tools\\godot\\Godot_v4.4.1-stable_win64_console.exe';
const gd = buildGodotLeakFreeDspScript();
assert(gd.includes('func _exit_tree() -> void:'), 'Godot DSP script must clean up in _exit_tree');
assert(gd.includes('_player.queue_free()'), 'Godot DSP script must queue_free player');

const synth = createWebJuiceSynth();
assert.equal(typeof synth.playChord, 'function');
assert.equal(typeof synth.dispose, 'function');

if (existsSync(GODOT_441)) {
  const dir = join(RUNTIME_ROOT, 'tmp', `juice_check_${Date.now()}`);
  mkdirSync(dir, { recursive: true });
  try {
    writeFileSync(join(dir, 'project.godot'), 'config_version=5\n[application]\nconfig/name="JuiceCheck"\n', 'utf8');
    writeFileSync(join(dir, 'dsp.gd'), gd, 'utf8');
    execFileSync(GODOT_441, ['--headless', '--quit', '--check-only', '--path', dir, '--script', 'res://dsp.gd'], { stdio: 'pipe', timeout: 15000 });
  } finally {
    try { rmSync(dir, { recursive: true, force: true }); } catch {}
  }
}

console.log('JUICE_FOUNDRY_OK');
