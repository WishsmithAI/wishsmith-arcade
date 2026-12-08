// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import { applyAutofix } from './fix_rsi_009_three_geometry.mjs';
const r1 = applyAutofix("const g = new THREE.Geometry();");
assert.equal(r1.changed, true);
assert.equal(r1.text, "const g = new THREE.BufferGeometry();");
const r2 = applyAutofix("const g = new THREE.BufferGeometry();");
assert.equal(r2.changed, false);
console.log('fix_rsi_009_three_geometry_TEST_OK');
