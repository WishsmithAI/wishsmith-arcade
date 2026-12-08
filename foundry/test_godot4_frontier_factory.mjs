#!/usr/bin/env node
// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Wishsmith Arcade — End-to-End Headless Verifier for Godot 4.4.1 Frontier 3D Showcase Factory
 *
 * Generates all 10 multi-file Godot `4.4.1-stable` 3D showcase games under
 * `godot4_frontier_showcase/<game_slug>/` and verifies:
 *   1. Deterministic byte-identical compilation, SPDX header compliance, canonical Godot 4.4
 *      `.tscn` hygiene, refresh-invariant `* delta` scripts (zero `1/60` runtime hardcoding),
 *      and clean-room firewall compliance.
 *   2. Real `Godot_v4.4.1-stable_win64_console.exe --headless --audio-driver Dummy --path <proj> --quit`
 *      boot check (`exit_code === 0`, zero `SCRIPT ERROR` / `Parse Error`).
 *   3. Real `Godot_v4.4.1-stable_win64_console.exe --headless --audio-driver Dummy --path <proj> --script res://scripts/sim_harness_180.gd`
 *      180-tick (60 Hz) + 720-tick (240 Hz) behavioral verification across all `10/10` games:
 *      - `>= 4.0 m` 3D causal displacement
 *      - 60 Hz vs 240 Hz frame-rate invariance (`pos_drift_60_vs_240_m <= 0.25`)
 *      - `Area3D` signal firing `> 0` and score increment `> 0`
 *      - Zero NaNs / Infinities and swept collision integrity
 *   4. Writes `godot4_frontier_showcase/VERIFICATION_SUMMARY.json` (with repo-relative paths only).
 */

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  ARCADE_ROOT,
  compileGodot4FrontierShowcase,
  DEFAULT_GODOT4_SHOWCASE_DIR,
  GODOT4_FRONTIER_MANIFEST,
  validateCanonicalTscnHygiene,
} from './godot4_frontier_factory.mjs';
import { scanTextFirewall } from './verify_rlvr_cleanroom.mjs';

export const DEFAULT_GODOT_BIN = 'C:\\tools\\godot\\Godot_v4.4.1-stable_win64_console.exe';

export function resolveGodotBinary() {
  return process.env.GODOT_BIN || DEFAULT_GODOT_BIN;
}

function sha256Text(text) {
  return createHash('sha256').update(text, 'utf8').digest('hex');
}

function assertCleanGodotOutput(output, label) {
  const errorPatterns = [
    /SCRIPT ERROR:/i,
    /Parse Error:/i,
    /USER SCRIPT ERROR:/i,
    /Failed to load resource:/i,
    /GODOT4_FRONTIER_180TICK_FAIL/i,
    /^ERROR:/m,
  ];
  for (const rx of errorPatterns) {
    if (rx.test(output)) {
      throw new Error(`${label}: Godot error detected matching ${rx}\n--- OUTPUT ---\n${output}`);
    }
  }
}

function hashProjectSourceFiles(projDir, relFiles) {
  const digest = createHash('sha256');
  for (const rel of [...relFiles].sort()) {
    const content = readFileSync(join(projDir, rel), 'utf8');
    digest.update(`${rel}\0${content}\0`, 'utf8');
  }
  return digest.digest('hex');
}

function verifyProjectStaticHygiene(projDir, projectInfo) {
  const slug = projectInfo.slug;
  if (!projectInfo.files.includes('project.godot')) {
    throw new Error(`${slug}: missing project.godot`);
  }
  if (!projectInfo.files.includes('scenes/main.tscn')) {
    throw new Error(`${slug}: missing scenes/main.tscn`);
  }
  if (!projectInfo.files.includes('scripts/game_controller.gd')) {
    throw new Error(`${slug}: missing scripts/game_controller.gd`);
  }
  if (!projectInfo.files.includes('scripts/sim_harness_180.gd')) {
    throw new Error(`${slug}: missing scripts/sim_harness_180.gd`);
  }

  for (const rel of projectInfo.files) {
    const abs = join(projDir, rel);
    const txt = readFileSync(abs, 'utf8');
    const label = `${slug}/${rel}`;

    const firewallHits = scanTextFirewall(label, txt);
    if (firewallHits.length > 0) {
      throw new Error(`${label}: clean-room firewall violation: ${firewallHits.join(', ')}`);
    }

    if (rel.endsWith('.tscn')) {
      validateCanonicalTscnHygiene(txt, label);
    }

    if (rel.endsWith('.gd')) {
      if (!/^#\s*SPDX-License-Identifier:\s*(?:MIT|Apache-2\.0)\b/.test(txt)) {
        throw new Error(`${label}: missing MIT or Apache-2.0 SPDX header`);
      }
      if (rel !== 'scripts/sim_harness_180.gd') {
        if (/\b1(?:\.0)?\s*\/\s*60(?:\.0)?\b/.test(txt)) {
          throw new Error(`${label}: hardcoded 1/60 timestep forbidden in refresh-invariant gameplay script`);
        }
      }
    }
  }

  const mainTscn = readFileSync(join(projDir, 'scenes/main.tscn'), 'utf8');
  if (!/\[connection\s+signal="body_entered"/.test(mainTscn)) {
    throw new Error(`${slug}/scenes/main.tscn: expected wired Area3D body_entered [connection]`);
  }
}

export function verifyGodot4FrontierShowcase({
  outDir = DEFAULT_GODOT4_SHOWCASE_DIR,
  godotBin = resolveGodotBinary(),
} = {}) {
  if (!existsSync(godotBin)) {
    throw new Error(`Godot 4.4.1 binary not found at: ${godotBin}`);
  }

  const verRun = spawnSync(godotBin, ['--version'], { encoding: 'utf8', timeout: 15000 });
  if (verRun.status !== 0) {
    throw new Error(`Failed to execute Godot --version (status=${verRun.status}): ${verRun.stderr}`);
  }
  const godotVersion = String(verRun.stdout || '').trim().split(/\r?\n/)[0] || 'unknown';

  // Pass 1 & Pass 2 compile determinism check
  const firstCompile = compileGodot4FrontierShowcase({ outDir });
  const firstHashes = new Map();
  for (const p of firstCompile.projects) {
    firstHashes.set(p.slug, hashProjectSourceFiles(join(outDir, p.slug), p.files));
  }
  const secondCompile = compileGodot4FrontierShowcase({ outDir });
  for (const p of secondCompile.projects) {
    const secondHash = hashProjectSourceFiles(join(outDir, p.slug), p.files);
    if (secondHash !== firstHashes.get(p.slug)) {
      throw new Error(`${p.slug}: non-deterministic compilation hash mismatch`);
    }
  }

  if (secondCompile.projects.length !== GODOT4_FRONTIER_MANIFEST.length) {
    throw new Error(
      `Expected ${GODOT4_FRONTIER_MANIFEST.length} compiled projects, got ${secondCompile.projects.length}`
    );
  }

  const results = [];
  const suiteStartMs = Date.now();

  for (const proj of secondCompile.projects) {
    const projAbsDir = join(outDir, proj.slug);
    verifyProjectStaticHygiene(projAbsDir, proj);

    // 1. Real headless boot & scene/script parse check (--quit)
    const bootT0 = Date.now();
    const bootRes = spawnSync(
      godotBin,
      ['--headless', '--audio-driver', 'Dummy', '--path', projAbsDir, '--quit'],
      { encoding: 'utf8', timeout: 45000 }
    );
    const bootDurationMs = Date.now() - bootT0;
    const bootCombined = `${bootRes.stdout || ''}\n${bootRes.stderr || ''}`;
    if (bootRes.status !== 0) {
      throw new Error(
        `${proj.slug}: boot --quit exited with code ${bootRes.status}\n${bootCombined}`
      );
    }
    assertCleanGodotOutput(bootCombined, `${proj.slug} (--quit boot)`);

    // 2. Real headless 180-tick (60 Hz) + 720-tick (240 Hz) behavioral verification
    const simT0 = Date.now();
    const simRes = spawnSync(
      godotBin,
      [
        '--headless',
        '--audio-driver',
        'Dummy',
        '--path',
        projAbsDir,
        '--script',
        'res://scripts/sim_harness_180.gd',
      ],
      { encoding: 'utf8', timeout: 60000 }
    );
    const simDurationMs = Date.now() - simT0;
    const simCombined = `${simRes.stdout || ''}\n${simRes.stderr || ''}`;
    if (simRes.status !== 0) {
      throw new Error(
        `${proj.slug}: sim_harness_180.gd exited with code ${simRes.status}\n${simCombined}`
      );
    }
    assertCleanGodotOutput(simCombined, `${proj.slug} (sim_harness_180)`);

    const passMatch = /GODOT4_FRONTIER_180TICK_PASS\s+(\{.+\})/.exec(simRes.stdout || '');
    if (!passMatch) {
      throw new Error(
        `${proj.slug}: missing GODOT4_FRONTIER_180TICK_PASS marker in stdout:\n${simCombined}`
      );
    }

    const metrics = JSON.parse(passMatch[1]);
    if (!metrics.ok) {
      throw new Error(`${proj.slug}: harness reported ok=false: ${JSON.stringify(metrics)}`);
    }
    if (metrics.ticks_60hz !== 180 || metrics.ticks_240hz !== 720) {
      throw new Error(`${proj.slug}: unexpected tick counts ${metrics.ticks_60hz}/${metrics.ticks_240hz}`);
    }
    if (!(metrics.displacement_60_m >= 4.0 && metrics.displacement_240_m >= 4.0)) {
      throw new Error(
        `${proj.slug}: causal 3D displacement < 4.0 m (${metrics.displacement_60_m} / ${metrics.displacement_240_m})`
      );
    }
    if (!(metrics.pos_drift_60_vs_240_m <= 0.25)) {
      throw new Error(
        `${proj.slug}: 60Hz vs 240Hz drift exceeded 0.25 m (${metrics.pos_drift_60_vs_240_m})`
      );
    }
    if (!(metrics.score_60 > 0 && metrics.score_60 === metrics.score_240)) {
      throw new Error(
        `${proj.slug}: invalid or mismatched 60Hz/240Hz score (${metrics.score_60} vs ${metrics.score_240})`
      );
    }
    if (!(metrics.signals_fired_60 > 0 && metrics.signals_fired_60 === metrics.signals_fired_240)) {
      throw new Error(
        `${proj.slug}: invalid or mismatched Area3D signal counts (${metrics.signals_fired_60} vs ${metrics.signals_fired_240})`
      );
    }
    if (metrics.nan_count !== 0) {
      throw new Error(`${proj.slug}: non-zero NaN count (${metrics.nan_count})`);
    }
    if (!metrics.swept_collision_ok || !metrics.domain_invariant_ok) {
      throw new Error(
        `${proj.slug}: swept_collision_ok=${metrics.swept_collision_ok}, domain_invariant_ok=${metrics.domain_invariant_ok}`
      );
    }

    results.push({
      slug: proj.slug,
      web_counterpart: proj.webCounterpart,
      title: proj.title,
      project_dir: relative(ARCADE_ROOT, projAbsDir).replace(/\\/g, '/'),
      deterministic_sha256: firstHashes.get(proj.slug),
      file_count: proj.files.length,
      files: proj.files,
      total_source_bytes: proj.totalSourceBytes,
      boot_check: {
        ok: true,
        exit_code: bootRes.status,
        duration_ms: bootDurationMs,
      },
      sim_180_720_check: {
        ok: true,
        exit_code: simRes.status,
        duration_ms: simDurationMs,
        ...metrics,
      },
    });
  }

  const summaryDoc = {
    schema: 'wishsmith.godot4_frontier_verification/1',
    spdx_license: 'MIT',
    godot_version: godotVersion,
    showcase_dir: relative(ARCADE_ROOT, outDir).replace(/\\/g, '/'),
    games_verified: results.length,
    games_expected: GODOT4_FRONTIER_MANIFEST.length,
    all_passed: results.length === GODOT4_FRONTIER_MANIFEST.length,
    deterministic_compile_verified: true,
    total_duration_ms: Date.now() - suiteStartMs,
    results,
  };

  const summaryPath = join(outDir, 'VERIFICATION_SUMMARY.json');
  const summaryJson = JSON.stringify(summaryDoc, null, 2) + '\n';
  const summaryFirewall = scanTextFirewall('VERIFICATION_SUMMARY.json', summaryJson);
  if (summaryFirewall.length > 0) {
    throw new Error(`VERIFICATION_SUMMARY.json failed clean-room firewall: ${summaryFirewall.join(', ')}`);
  }
  writeFileSync(summaryPath, summaryJson, 'utf8');

  return {
    ok: summaryDoc.all_passed,
    summaryPath,
    summary: summaryDoc,
    summarySha256: sha256Text(summaryJson),
  };
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  const verified = verifyGodot4FrontierShowcase();
  for (const r of verified.summary.results) {
    const s = r.sim_180_720_check;
    console.log(
      `[PASS] ${r.slug} | boot=${r.boot_check.duration_ms}ms | sim=${s.duration_ms}ms | disp60=${s.displacement_60_m}m | drift=${s.pos_drift_60_vs_240_m}m | score=${s.score_60} | signals=${s.signals_fired_60}`
    );
  }
  console.log(
    `GODOT4_FRONTIER_SHOWCASE_${verified.summary.games_verified}OF${verified.summary.games_expected}_PASS`,
    JSON.stringify({
      godot_version: verified.summary.godot_version,
      games_verified: verified.summary.games_verified,
      total_duration_ms: verified.summary.total_duration_ms,
      summary_file: relative(ARCADE_ROOT, verified.summaryPath).replace(/\\/g, '/'),
    })
  );
}
