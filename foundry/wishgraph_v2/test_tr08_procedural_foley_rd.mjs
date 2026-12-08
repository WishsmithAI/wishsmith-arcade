// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * WishGraph v2 TR-08 Verification Suite:
 *   1. AudioWorkletProcessor JS byte size <= 3,584 B, valid `node:vm` syntax & live execution.
 *   2. Offline headless PCM modal synthesis across all 5 physical materials (`wood`, `metal`,
 *      `stone`, `glass`, `slime`) + dynamic Rapier/Godot impulse/mass/hardness scaling:
 *      0 NaN/Infinity, non-silent, peak < 0 dBFS, monotonic spectral centroid separation
 *      `glass > metal > wood > slime`.
 *   3. Godot 4.4.1 ClassDB verification of `emitGodot4ModalFoleyGdscript()` & `.tscn`.
 *   4. 2-Float Gray-Scott Reaction-Diffusion CPU PDE across all 4 biome presets
 *      (`coral_labyrinth`, `moss_spots`, `striated_dunes`, `mitosis_marsh`):
 *      non-degenerate pattern variance, distinct morphologies, zero PNG dependencies.
 *   5. Dual-target WebGL2 GLSL `#version 300 es` + Godot 4 `.gdshader` syntax & parity checks
 *      + Clean-Room text firewall verification.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Script, createContext } from 'node:vm';

import addonDefault, {
  AUDIO_WORKLET_MAX_BYTES,
  GRAY_SCOTT_BIOME_PRESETS,
  GrayScottBiomeMask,
  MATERIAL_MODAL_BANKS,
  ModalCollisionFoley,
  buildThree,
  computeSpectralCentroidHz,
  emitGodot,
  emitGodot4GrayScottGdshader,
  emitGodot4ModalFoleyGdscript,
  emitModalFoleyAudioWorkletSource,
  emitWebGl2GrayScottShader,
  generateGrayScottBiomeMask,
  meta,
  scaleModalParameters,
  synthesizeModalCollisionPcm,
  validate,
} from './stdlib_addons/procedural_modal_foley_and_rd.mjs';
import {
  validateGdScriptAgainstClassDb,
  validateTscnAgainstClassDb,
} from '../doubt_v2/classdb_oracle_441.mjs';
import { scanTextFirewall } from '../verify_rlvr_cleanroom.mjs';

function analyzePcm(pcm) {
  let nanOrInf = 0;
  let peak = 0;
  let sumSq = 0;
  for (let i = 0; i < pcm.length; i++) {
    const v = pcm[i];
    if (!Number.isFinite(v)) {
      nanOrInf++;
      continue;
    }
    const a = Math.abs(v);
    if (a > peak) peak = a;
    sumSq += v * v;
  }
  const rms = Math.sqrt(sumSq / Math.max(1, pcm.length));
  const peakDbfs = peak > 0 ? 20 * Math.log10(peak) : -Infinity;
  return { nanOrInf, peak, rms, peakDbfs };
}

function checkBalancedBraces(code, label) {
  let depth = 0;
  for (let i = 0; i < code.length; i++) {
    if (code[i] === '{') depth++;
    else if (code[i] === '}') {
      depth--;
      assert.ok(depth >= 0, `Unmatched closing brace in ${label}`);
    }
  }
  assert.equal(depth, 0, `Unbalanced braces in ${label} (depth=${depth})`);
}

// 1. Addon contract & material bank structure
assert.equal(meta.id, 'procedural_modal_foley_and_rd');
assert.deepEqual(
  Object.keys(addonDefault).sort(),
  ['autodoc', 'buildThree', 'emitGodot', 'meta', 'schema', 'validate']
);
assert.equal(validate().ok, true);
assert.equal(validate({ defaultMaterial: 'unknown_mat', maskResolution: 9999 }).ok, false);

const requiredMaterials = ['wood', 'metal', 'stone', 'glass', 'slime'];
for (const mat of requiredMaterials) {
  const modes = MATERIAL_MODAL_BANKS[mat];
  assert.ok(Array.isArray(modes), `Missing modal bank for ${mat}`);
  assert.ok(modes.length >= 4 && modes.length <= 8, `${mat} mode count ${modes.length} outside [4, 8]`);
  for (const m of modes) {
    assert.ok(m.freq_hz > 0 && m.decay_s > 0 && m.amp_weight > 0 && m.inharmonicity >= 1.0);
  }
}

// 2. AudioWorkletProcessor <= 3,584 B size gate + node:vm syntax & live execution
const workletSrc = emitModalFoleyAudioWorkletSource();
const workletBytes = Buffer.byteLength(workletSrc, 'utf8');
assert.ok(
  workletBytes <= AUDIO_WORKLET_MAX_BYTES,
  `AudioWorklet source (${workletBytes} B) exceeded 3,584 B ceiling`
);
assert.ok(workletSrc.startsWith('// SPDX-License-Identifier: MIT'));
assert.equal(/\.(wav|mp3|ogg|flac)\b/i.test(workletSrc), false, 'Zero external audio sample files allowed');

let registeredName = null;
let RegisteredProcessorClass = null;
class MockAudioWorkletProcessor {
  constructor() {
    this.port = { onmessage: null };
  }
}
const vmCtx = createContext({
  AudioWorkletProcessor: MockAudioWorkletProcessor,
  registerProcessor: (name, cls) => {
    registeredName = name;
    RegisteredProcessorClass = cls;
  },
  sampleRate: 22050,
  Math,
  Number,
  Float32Array,
});
const compiledScript = new Script(workletSrc, { filename: 'modal_foley_worklet.js' });
compiledScript.runInContext(vmCtx);

assert.equal(registeredName, 'wishsmith-modal-foley');
assert.equal(typeof RegisteredProcessorClass, 'function');

const workletProc = new RegisteredProcessorClass();
for (const mat of requiredMaterials) {
  workletProc.port.onmessage({ data: { material: mat, impulse_ns: 9.0, mass_kg: 1.8, hardness: 0.8 } });
}
const chL = new Float32Array(256);
const chR = new Float32Array(256);
const keepAlive = workletProc.process([], [[chL, chR]]);
assert.equal(keepAlive, true);
const workletStats = analyzePcm(chL);
assert.equal(workletStats.nanOrInf, 0, 'Worklet produced NaN or Infinity');
assert.ok(workletStats.rms > 0.005, `Worklet output was silent (rms=${workletStats.rms})`);
assert.ok(workletStats.peak < 1.0 && workletStats.peakDbfs < 0, `Worklet clipped (${workletStats.peakDbfs} dBFS)`);
assert.deepEqual(chL, chR, 'Stereo channels must match deterministically');

// 3. Offline PCM synthesis: zero NaN, < 0 dBFS, determinism, physical scaling & spectral ordering
const centroids = {};
for (const mat of requiredMaterials) {
  const pcmA = synthesizeModalCollisionPcm(
    { material: mat, impulse_ns: 7.5, mass_kg: 2.0, hardness: 0.75 },
    22050
  );
  const pcmB = synthesizeModalCollisionPcm(
    { material: mat, impulse_ns: 7.5, mass_kg: 2.0, hardness: 0.75 },
    22050
  );
  assert.deepEqual(pcmA, pcmB, `Offline synthesis must be bit-deterministic for ${mat}`);

  const st = analyzePcm(pcmA);
  assert.equal(st.nanOrInf, 0, `${mat} PCM produced NaN/Infinity`);
  assert.ok(st.rms > 0.003, `${mat} PCM is too quiet / silent (rms=${st.rms})`);
  assert.ok(st.peak < 1.0 && st.peakDbfs < 0, `${mat} PCM clipped: peak=${st.peak} (${st.peakDbfs} dBFS)`);
  centroids[mat] = computeSpectralCentroidHz(pcmA, 22050);
}

assert.ok(
  centroids.glass > centroids.metal &&
    centroids.metal > centroids.wood &&
    centroids.wood > centroids.slime,
  `Monotonic spectral centroid ordering glass > metal > wood > slime violated: ${JSON.stringify(centroids)}`
);
assert.ok(centroids.metal > centroids.stone && centroids.stone > centroids.wood);

// Verify dynamic Rapier/Godot physics scaling (mass lowers pitch, extreme impulse never clips >= 0 dBFS)
const lightMetal = scaleModalParameters('metal', { mass_kg: 0.4, hardness: 0.9, impulse_ns: 10 });
const heavyMetal = scaleModalParameters('metal', { mass_kg: 40.0, hardness: 0.3, impulse_ns: 10 });
assert.ok(lightMetal.modes[0].freq_hz > heavyMetal.modes[0].freq_hz, 'Lighter/harder collision must have higher modal freq');

const extremeImpact = synthesizeModalCollisionPcm(
  { material: 'glass', impulse_ns: 950, mass_kg: 0.1, hardness: 1.0 },
  22050
);
const extremeStats = analyzePcm(extremeImpact);
assert.equal(extremeStats.nanOrInf, 0);
assert.ok(extremeStats.peak < 1.0 && extremeStats.peakDbfs < 0, 'Extreme 950 N*s impact must stay strictly < 0 dBFS');

// 4. Godot 4.4.1 AudioStreamGenerator companion script ClassDB check
const gdFoley = emitGodot4ModalFoleyGdscript();
const gdBundle = emitGodot({ biomePreset: 'coral_labyrinth' });
const gdCheck = validateGdScriptAgainstClassDb(gdFoley);
const tscnCheck = validateTscnAgainstClassDb(gdBundle.tscn);
assert.equal(gdCheck.ok, true, `Godot 4 GDScript ClassDB check failed: ${JSON.stringify(gdCheck)}`);
assert.equal(tscnCheck.ok, true, `Godot 4 TSCN ClassDB check failed: ${JSON.stringify(tscnCheck)}`);
assert.ok(gdFoley.includes('AudioStreamGenerator') && gdFoley.includes('push_frame'));

// 5. 2-Float Gray-Scott Reaction-Diffusion CPU PDE across all 4 biome presets
const presetNames = ['coral_labyrinth', 'moss_spots', 'striated_dunes', 'mitosis_marsh'];
assert.deepEqual(Object.keys(GRAY_SCOTT_BIOME_PRESETS), presetNames);

const generatedMasks = {};
const presetStats = {};
for (const preset of presetNames) {
  const res1 = generateGrayScottBiomeMask({ preset, width: 48, height: 48, steps: 260, seed: 2026 });
  const res2 = generateGrayScottBiomeMask({ preset, width: 48, height: 48, steps: 260, seed: 2026 });
  assert.deepEqual(res1.mask, res2.mask, `Gray-Scott preset ${preset} must be bit-deterministic`);
  assert.equal(res1.stats.nonFinite, 0, `Gray-Scott ${preset} produced NaN/Infinity`);
  assert.ok(
    res1.stats.varianceV > 0.002 && res1.stats.stdDevV > 0.045,
    `Gray-Scott ${preset} pattern degenerated to uniform field: ${JSON.stringify(res1.stats)}`
  );
  assert.ok(res1.stats.minV < 0.12 && res1.stats.maxV > 0.22, `Insufficient dynamic range on ${preset}`);
  generatedMasks[preset] = res1.mask;
  presetStats[preset] = Number(res1.stats.varianceV.toFixed(6));

  // Dual-target WebGL2 GLSL 300 es + Godot 4 .gdshader emitters (zero PNGs!)
  const glsl = emitWebGl2GrayScottShader(preset);
  assert.ok(glsl.startsWith('#version 300 es'), `WebGL2 shader for ${preset} missing #version 300 es`);
  assert.ok(glsl.includes('precision highp float;') && glsl.includes('out vec4 fragColor;'));
  assert.ok(glsl.includes('uStateTex') && glsl.includes('smoothstep'));
  assert.equal(/\.png\b/i.test(glsl), false, 'Zero PNG files allowed in WebGL2 Gray-Scott shader');
  checkBalancedBraces(glsl, `WebGL2_${preset}`);
  assert.equal(scanTextFirewall(`webgl2_${preset}`, glsl).length, 0);

  const gdshader = emitGodot4GrayScottGdshader(preset);
  assert.ok(gdshader.includes('shader_type canvas_item;'), `Godot 4 gdshader for ${preset} missing shader_type`);
  assert.ok(gdshader.includes('void fragment()') && gdshader.includes('COLOR = vec4('));
  assert.equal(/\.png\b/i.test(gdshader), false, 'Zero PNG files allowed in Godot 4 Gray-Scott gdshader');
  checkBalancedBraces(gdshader, `Gdshader_${preset}`);
  assert.equal(scanTextFirewall(`gdshader_${preset}`, gdshader).length, 0);
}

// Ensure distinct spatial patterns across all 4 biome presets
for (let i = 0; i < presetNames.length; i++) {
  for (let j = i + 1; j < presetNames.length; j++) {
    const a = generatedMasks[presetNames[i]];
    const b = generatedMasks[presetNames[j]];
    let diffSum = 0;
    for (let k = 0; k < a.length; k++) diffSum += Math.abs(a[k] - b[k]);
    const meanAbsDiff = diffSum / a.length;
    assert.ok(
      meanAbsDiff > 0.02,
      `Presets ${presetNames[i]} and ${presetNames[j]} are too similar (meanAbsDiff=${meanAbsDiff})`
    );
  }
}

// Verify Three.js WishGraph v2 builder integration
class MockGroup {
  constructor() {
    this.name = '';
    this.userData = {};
  }
}
const rig = buildThree({ Group: MockGroup }, { defaultMaterial: 'metal', biomePreset: 'moss_spots', maskResolution: 32, rdSteps: 120 });
assert.equal(rig.userData.biomeMask.width, 32);
assert.ok(rig.userData.triggerCollision({ impulse_ns: 5.0 }) instanceof Float32Array);

// 6. Clean-room firewall scan on addon & test files
const addonPath = resolve(import.meta.dirname, 'stdlib_addons', 'procedural_modal_foley_and_rd.mjs');
const testPath = resolve(import.meta.dirname, 'test_tr08_procedural_foley_rd.mjs');
assert.equal(scanTextFirewall('procedural_modal_foley_and_rd.mjs', readFileSync(addonPath, 'utf8')).length, 0);
assert.equal(scanTextFirewall('test_tr08_procedural_foley_rd.mjs', readFileSync(testPath, 'utf8')).length, 0);
assert.equal(scanTextFirewall('workletSrc', workletSrc).length, 0);
assert.equal(scanTextFirewall('gdFoley', gdFoley).length, 0);

console.log(
  'TR08_PROCEDURAL_FOLEY_AND_RD_OK',
  JSON.stringify({
    audio_worklet_bytes: workletBytes,
    audio_worklet_max_bytes: AUDIO_WORKLET_MAX_BYTES,
    centroids_hz: {
      glass: Math.round(centroids.glass),
      metal: Math.round(centroids.metal),
      stone: Math.round(centroids.stone),
      wood: Math.round(centroids.wood),
      slime: Math.round(centroids.slime),
    },
    gray_scott_variance: presetStats,
    godot4_classdb_ok: true,
    webgl2_glsl300es_ok: true,
  })
);
