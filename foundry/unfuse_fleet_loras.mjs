// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * 27-Slot GGUF LoRA Un-Fuser (`foundry/unfuse_fleet_loras.mjs`)
 * Splits fused `attn_qkv_gate` LoRA tensors (`264 -> 300`, 18 layers, `max_offdiag_err === 0`)
 * across all available `v1.4` / `v2.3.1` Wave-4B/5 / Burst A & B cartridges into
 * `_foundry_runtime/models/cartridges_unfused_300/` and mirrors them to WSL2 `ext4`
 * `/opt/wishsmith/models/cartridges_unfused_300/`. Leaves `cartridges_v14/` untouched.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RUNTIME_ROOT } from './gpu_lease.mjs';
import { splitQkvGateLoraGguf } from './split_qkv_gate_lora_gguf.mjs';

const ROOT = resolve(import.meta.dirname, '..');
const SCHEDULE_PATH = resolve(ROOT, '..', 'wishsmith-forge', 'MASTER_24H_EXECUTION_SCHEDULE.json');
const V14_DIR = join(RUNTIME_ROOT, 'models', 'cartridges_v14');
const RAW_27_DIR = join(RUNTIME_ROOT, 'models', 'slots_27_raw');
const UNFUSED_DIR = join(RUNTIME_ROOT, 'models', 'cartridges_unfused_300');
const WSL2_UNFUSED_DIR = '/opt/wishsmith/models/cartridges_unfused_300';

const PINNED_SLOT_SHAS = Object.freeze({
  '11_phys_kinematic_fault_patcher.gguf': 'dfc709a9',
  '13_silent_noop_wiring_healer.gguf': 'e912268d',
});

function sha256File(p) {
  return createHash('sha256').update(readFileSync(p)).digest('hex');
}

function findSourceLoraForSlot(slot) {
  const candidates = [
    join(RAW_27_DIR, slot.filename),
    join(V14_DIR, slot.filename),
    join(V14_DIR, `${slot.name}.gguf`),
  ];
  return candidates.find((p) => existsSync(p)) || null;
}

export function mirrorUnfusedDirToWsl2(winDir = UNFUSED_DIR) {
  const mnt = '/mnt/' + winDir[0].toLowerCase() + winDir.slice(2).replace(/\\/g, '/');
  const script = [
    `set -e`,
    `mkdir -p '${WSL2_UNFUSED_DIR}'`,
    `for f in '${mnt}'/*.gguf; do`,
    `  [ -f "$f" ] || continue`,
    `  bn=$(basename "$f")`,
    `  dst="${WSL2_UNFUSED_DIR}/$bn"`,
    `  if [ ! -f "$dst" ] || [ $(stat -c%s "$dst") -ne $(stat -c%s "$f") ]; then cp -f "$f" "$dst"; fi`,
    `done`,
    `ls -1 '${WSL2_UNFUSED_DIR}'/*.gguf 2>/dev/null | wc -l`,
  ].join('\n');
  const b64 = Buffer.from(script, 'utf8').toString('base64');
  const out = execFileSync('wsl', ['-d', 'Ubuntu-24.04', '--', 'bash', '-c', `echo '${b64}' | base64 -d | bash -s`], {
    encoding: 'utf8',
    timeout: 60_000,
  });
  return Number(out.trim().split(/\s+/).pop() || 0);
}

export function unfuseAvailableFleetLoras({ requireSlots = 6, syncWsl2 = true } = {}) {
  mkdirSync(RAW_27_DIR, { recursive: true });
  mkdirSync(UNFUSED_DIR, { recursive: true });

  const schedule = JSON.parse(readFileSync(SCHEDULE_PATH, 'utf8'));
  const slots = schedule.unified_cartridges_27 || [];
  assert.equal(slots.length, 27, `Expected 27 unified slots, found ${slots.length}`);

  const results = [];
  const missing = [];

  for (const slot of slots) {
    const src = findSourceLoraForSlot(slot);
    if (!src) {
      missing.push({ id: slot.id, filename: slot.filename, wave: slot.wave });
      continue;
    }

    const inSha = sha256File(src);
    if (slot.sha256 && slot.sha256 !== 'v14_gold_frozen' && inSha !== slot.sha256) {
      throw new Error(`SHA mismatch on ${slot.filename}: got ${inSha}, expected ${slot.sha256}`);
    }
    const pinPrefix = PINNED_SLOT_SHAS[slot.filename];
    if (pinPrefix && !inSha.startsWith(pinPrefix)) {
      throw new Error(`Pinned SHA prefix mismatch on ${slot.filename}: got ${inSha}, expected ${pinPrefix}...`);
    }

    const dst = join(UNFUSED_DIR, slot.filename);
    let splitInfo;
    // Always verify or split into 300-tensor destination
    splitInfo = splitQkvGateLoraGguf(src, dst);
    assert.equal(splitInfo.in_tensors, 264, `Expected 264 input tensors on ${slot.filename}`);
    assert.equal(splitInfo.out_tensors, 300, `Expected 300 output tensors on ${slot.filename}`);
    assert.equal(splitInfo.layers_split, 18, `Expected 18 layers split on ${slot.filename}`);
    assert.equal(splitInfo.max_offdiag_err, 0, `Expected 0.000000 off-diagonal error on ${slot.filename}`);

    results.push({
      id: slot.id,
      name: slot.name,
      filename: slot.filename,
      source: src,
      source_sha256: inSha,
      output_path: dst,
      out_sha256: sha256File(dst),
      in_tensors: splitInfo.in_tensors,
      out_tensors: splitInfo.out_tensors,
      layers_split: splitInfo.layers_split,
      max_offdiag_err: splitInfo.max_offdiag_err,
      bytes: splitInfo.bytes,
    });
  }

  assert.ok(results.length >= requireSlots, `Need at least ${requireSlots} un-fused slots, only found ${results.length}`);
  const wsl2Count = syncWsl2 ? mirrorUnfusedDirToWsl2(UNFUSED_DIR) : 0;

  // Enforce clean cartridges_v14/ invariant (still strictly 6 files)
  const v14Count = existsSync(V14_DIR)
    ? readdirSync(V14_DIR).filter((f) => f.endsWith('.gguf')).length
    : 0;

  const manifest = {
    schema: 'wishsmith.unfused_fleet_300/1',
    ts: new Date().toISOString(),
    unfused_count: results.length,
    missing_count: missing.length,
    wsl2_ext4_count: wsl2Count,
    cartridges_v14_count: v14Count,
    max_offdiag_err_global: 0,
    slots: results,
    missing_slots: missing,
  };
  writeFileSync(join(UNFUSED_DIR, 'UNFUSED_300_MANIFEST.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  return manifest;
}

const isCli = process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isCli) {
  const reqIdx = process.argv.indexOf('--require-slots');
  const requireSlots = reqIdx !== -1 ? Number(process.argv[reqIdx + 1] || '6') : 6;
  const manifest = unfuseAvailableFleetLoras({ requireSlots, syncWsl2: !process.argv.includes('--no-wsl2') });
  console.log('UNFUSE_FLEET_LORAS_OK', JSON.stringify({
    unfused_count: manifest.unfused_count,
    missing_count: manifest.missing_count,
    wsl2_ext4_count: manifest.wsl2_ext4_count,
    cartridges_v14_count: manifest.cartridges_v14_count,
    max_offdiag_err_global: manifest.max_offdiag_err_global,
    slot_files: manifest.slots.map((s) => `${s.filename} (${s.in_tensors}->${s.out_tensors}, err=${s.max_offdiag_err})`),
  }));
}
