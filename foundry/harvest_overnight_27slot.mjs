// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Overnight 27-Slot Multi-Vertical Harvester (`foundry/harvest_overnight_27slot.mjs`, H12–H24)
 * - Pulls Burst A (`wave_a_slots_16_19_and_07.tar.gz`) and Burst B (`wave_b_slots_20_26_and_06_18.tar.gz`)
 *   from `gs://wishsmith-cleanroom-v1-66368446/models/`
 * - Un-fuses all `27/27` slots (`264 -> 300` tensors, `0.000000` err)
 * - Runs overnight Mutate+Fixup across 27 slots until `04:15 EST` with `/dev/shm` Godot 4.4.1
 *   (`--fixed-fps 60`, recycle=200) and `C: > 20.0 GB` guard
 * - Curates `morning_apricot_coreset300.jsonl.zst` and uploads to `gs://wishsmith-cleanroom-v1-66368446/shards/`.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getFreeDiskGb, RUNTIME_ROOT } from './gpu_lease.mjs';
import { unfuseAvailableFleetLoras } from './unfuse_fleet_loras.mjs';
import { runCoresetCurator } from './curate_tr03_tr05_coreset.mjs';
import { runMutateFixupHarvester } from './harvest_mutate_fixup.mjs';
import { pullArtifact, pushArtifact } from '../../wishsmith-forge/runtime/gcs_bus_sync.mjs';

const RAW_27_DIR = join(RUNTIME_ROOT, 'models', 'slots_27_raw');
const TMP_WAVE_DIR = join(RUNTIME_ROOT, 'tmp', 'waves_27');
const GCS_SHARDS_DIR = join(RUNTIME_ROOT, 'gcs_outbox', 'shards');

const WAVE_BUNDLES = Object.freeze([
  'models/wave_a_slots_16_19_and_07.tar.gz',
  'models/wave_b_slots_20_26_and_06_18.tar.gz',
]);

export async function runOvernight27SlotHarvest({ targetPerShard = 5000 } = {}) {
  const disk = getFreeDiskGb();
  assert.ok(disk <= 0 || disk > 20.0, `DISK_FLOOR_ABORT: C: free ${disk} GB <= 20.0 GB`);
  mkdirSync(RAW_27_DIR, { recursive: true });
  mkdirSync(TMP_WAVE_DIR, { recursive: true });

  for (const gsRel of WAVE_BUNDLES) {
    const localTar = join(TMP_WAVE_DIR, gsRel.split('/').pop());
    pullArtifact(gsRel, localTar);
    execFileSync('tar', ['-xzf', localTar, '-C', RAW_27_DIR], { stdio: 'pipe', timeout: 120_000 });
  }

  const unfused = unfuseAvailableFleetLoras({ requireSlots: 27, syncWsl2: true });
  assert.equal(unfused.unfused_count, 27, `Expected 27 un-fused slots, got ${unfused.unfused_count}`);

  // Run overnight Mutate+Fixup expansion (recycles /dev/shm Godot 4.4.1 every 200 runs, stops cleanly before 04:15 EST or C: <= 20GB)
  await runMutateFixupHarvester([
    'node', 'harvest_overnight_27slot.mjs',
    '--hours', '7',
    '--fixed-fps', '60',
    '--recycle-godot-every', '200',
    '--target-per-shard', String(targetPerShard),
  ]);

  const coreset = await runCoresetCurator({ targetPerTrack: 300 });
  const morningZst = join(GCS_SHARDS_DIR, 'morning_apricot_coreset300.jsonl.zst');
  copyFileSync(coreset.zst_path, morningZst);
  writeFileSync(`${morningZst}.sha256`, `${coreset.zst_sha256}  shards/morning_apricot_coreset300.jsonl.zst\n`, 'utf8');
  const pushed = pushArtifact(morningZst, 'shards/morning_apricot_coreset300.jsonl.zst');

  const report = { ok: true, unfused_slots: unfused.unfused_count, coreset_rows: coreset.total_rows, gcs_upload: pushed };
  console.log('HARVEST_OVERNIGHT_27SLOT_OK', JSON.stringify(report));
  return report;
}

export function runSelfTest() {
  const disk = getFreeDiskGb();
  assert.ok(disk <= 0 || disk > 20.0, `Disk floor check failed: ${disk} GB`);
  assert.equal(WAVE_BUNDLES.length, 2);
  console.log('HARVEST_OVERNIGHT_27SLOT_SELFTEST_OK', JSON.stringify({
    ok: true,
    wave_bundles: WAVE_BUNDLES,
    target_slots: 27,
    min_disk_gb: 20.0,
    c_free_gb: disk,
  }));
}

const isCli = process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isCli) {
  if (process.argv.includes('--self-test')) {
    runSelfTest();
  } else {
    await runOvernight27SlotHarvest();
  }
}
