// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import { applyAutofix } from './fix_rsi_017_box_mesh.mjs';
const r1 = applyAutofix("var m := CubeMesh.new()");
assert.equal(r1.changed, true);
assert.equal(r1.text, "var m := BoxMesh.new()");
const r2 = applyAutofix("var m := BoxMesh.new()");
assert.equal(r2.changed, false);
console.log('fix_rsi_017_box_mesh_TEST_OK');
