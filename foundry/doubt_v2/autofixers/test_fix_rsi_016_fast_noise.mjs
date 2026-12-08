// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import { applyAutofix } from './fix_rsi_016_fast_noise.mjs';
const r1 = applyAutofix("var noise := OpenSimplexNoise.new()");
assert.equal(r1.changed, true);
assert.equal(r1.text, "var noise := FastNoiseLite.new()");
const r2 = applyAutofix("var noise := FastNoiseLite.new()");
assert.equal(r2.changed, false);
console.log('fix_rsi_016_fast_noise_TEST_OK');
