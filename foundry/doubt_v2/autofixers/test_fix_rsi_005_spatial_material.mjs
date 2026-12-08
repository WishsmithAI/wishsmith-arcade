// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import { applyAutofix } from './fix_rsi_005_spatial_material.mjs';
const r1 = applyAutofix("var m := SpatialMaterial.new()");
assert.equal(r1.changed, true);
assert.equal(r1.text, "var m := StandardMaterial3D.new()");
const r2 = applyAutofix("var m := StandardMaterial3D.new()");
assert.equal(r2.changed, false);
console.log('fix_rsi_005_spatial_material_TEST_OK');
