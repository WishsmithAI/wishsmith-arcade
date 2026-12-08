// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import { applyAutofix } from './fix_rsi_021_three_box_geo.mjs';
const r1 = applyAutofix("const g = new THREE.BoxBufferGeometry(1, 1, 1);");
assert.equal(r1.changed, true);
assert.equal(r1.text, "const g = new THREE.BoxGeometry(1, 1, 1);");
const r2 = applyAutofix("const g = new THREE.BoxGeometry(1, 1, 1);");
assert.equal(r2.changed, false);
console.log('fix_rsi_021_three_box_geo_TEST_OK');
