// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import { applyAutofix } from './fix_rsi_012_empty_method_check.mjs';
const r1 = applyAutofix("if arr.empty():");
assert.equal(r1.changed, true);
assert.equal(r1.text, "if arr.is_empty():");
const r2 = applyAutofix("if arr.is_empty():");
assert.equal(r2.changed, false);
console.log('fix_rsi_012_empty_method_check_TEST_OK');
