// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import { applyAutofix } from './fix_rsi_022_three_plane_geo.mjs';
const r1 = applyAutofix("const p = new THREE.PlaneBufferGeometry(8, 8);");
assert.equal(r1.changed, true);
assert.equal(r1.text, "const p = new THREE.PlaneGeometry(8, 8);");
const r2 = applyAutofix("const p = new THREE.PlaneGeometry(8, 8);");
assert.equal(r2.changed, false);
console.log('fix_rsi_022_three_plane_geo_TEST_OK');
