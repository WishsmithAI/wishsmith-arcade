// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import { applyAutofix } from './fix_rsi_002_deg2rad.mjs';
const r1 = applyAutofix("var r = deg2rad(45.0)");
assert.equal(r1.changed, true);
assert.equal(r1.text, "var r = deg_to_rad(45.0)");
const r2 = applyAutofix("var r = deg_to_rad(45.0)");
assert.equal(r2.changed, false);
console.log('fix_rsi_002_deg2rad_TEST_OK');
