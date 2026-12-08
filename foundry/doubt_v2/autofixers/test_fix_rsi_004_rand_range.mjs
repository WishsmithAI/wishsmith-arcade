// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import { applyAutofix } from './fix_rsi_004_rand_range.mjs';
const r1 = applyAutofix("var x = rand_range(-1.0, 1.0)");
assert.equal(r1.changed, true);
assert.equal(r1.text, "var x = randf_range(-1.0, 1.0)");
const r2 = applyAutofix("var x = randf_range(-1.0, 1.0)");
assert.equal(r2.changed, false);
console.log('fix_rsi_004_rand_range_TEST_OK');
