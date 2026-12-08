// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import { applyAutofix } from './fix_rsi_013_instantiate.mjs';
const r1 = applyAutofix("var node = scene.instance()");
assert.equal(r1.changed, true);
assert.equal(r1.text, "var node = scene.instantiate()");
const r2 = applyAutofix("var node = scene.instantiate()");
assert.equal(r2.changed, false);
console.log('fix_rsi_013_instantiate_TEST_OK');
