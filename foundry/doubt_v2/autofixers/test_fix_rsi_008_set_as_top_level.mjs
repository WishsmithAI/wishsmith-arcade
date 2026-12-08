// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import { applyAutofix } from './fix_rsi_008_set_as_top_level.mjs';
const r1 = applyAutofix("cam.set_as_toplevel(true)");
assert.equal(r1.changed, true);
assert.equal(r1.text, "cam.set_as_top_level(true)");
const r2 = applyAutofix("cam.set_as_top_level(true)");
assert.equal(r2.changed, false);
console.log('fix_rsi_008_set_as_top_level_TEST_OK');
