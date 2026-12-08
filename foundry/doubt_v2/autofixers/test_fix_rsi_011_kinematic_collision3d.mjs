// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import { applyAutofix } from './fix_rsi_011_kinematic_collision3d.mjs';
const r1 = applyAutofix("var col: KinematicCollision = get_slide_collision(0)");
assert.equal(r1.changed, true);
assert.equal(r1.text, "var col: KinematicCollision3D = get_slide_collision(0)");
const r2 = applyAutofix("var col: KinematicCollision3D = get_slide_collision(0)");
assert.equal(r2.changed, false);
console.log('fix_rsi_011_kinematic_collision3d_TEST_OK');
