// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import {
  healGdAndTscnDeterministic,
  validateGdScriptAgainstClassDb,
  validateTscnAgainstClassDb,
} from './classdb_oracle_441.mjs';

const brokenGd = `extends KinematicBody3D
var velocity = Vector3.ZERO
onready var label = $Label
func _physics_process(delta):
\tvar item = scene.instance()
\tvelocity = move_and_slide(velocity, Vector3.UP)
`;

const vBad = validateGdScriptAgainstClassDb(brokenGd);
assert.equal(vBad.ok, false, 'Broken Godot 3 script must fail validation');
assert(vBad.elapsed_ms < 5, `Validation must be fast (<5ms), got ${vBad.elapsed_ms}ms`);

const healed = healGdAndTscnDeterministic(brokenGd, 'player.gd');
assert.equal(healed.changed, true, 'Healer must repair script');
const vGood = validateGdScriptAgainstClassDb(healed.text);
assert.equal(vGood.ok, true, `Healed script should pass ClassDB check, got: ${JSON.stringify(vGood.errors)}`);

const badTscn = `[gd_scene format=3]\n[node name="Hero" type="Spatial"]\n`;
const tBad = validateTscnAgainstClassDb(badTscn);
assert.equal(tBad.ok, false);
const healedTscn = healGdAndTscnDeterministic(badTscn, 'main.tscn');
assert.equal(validateTscnAgainstClassDb(healedTscn.text).ok, true);

// Timing benchmark (< 1ms average over 100 calls)
const t0 = performance.now();
for (let i = 0; i < 100; i++) validateGdScriptAgainstClassDb(healed.text);
const avgMs = (performance.now() - t0) / 100;
assert(avgMs < 1.0, `Expected < 1.0ms average ClassDB check, got ${avgMs.toFixed(4)}ms`);

console.log('TEST_CLASSDB_ORACLE_OK', JSON.stringify({ avg_check_ms: Number(avgMs.toFixed(4)), heal_notes: healed.notes }));
