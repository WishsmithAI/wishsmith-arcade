// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import { applyAutofix } from './fix_rsi_014_packed_vec3.mjs';
const r1 = applyAutofix("var pts := PoolVector3Array()");
assert.equal(r1.changed, true);
assert.equal(r1.text, "var pts := PackedVector3Array()");
const r2 = applyAutofix("var pts := PackedVector3Array()");
assert.equal(r2.changed, false);
console.log('fix_rsi_014_packed_vec3_TEST_OK');
