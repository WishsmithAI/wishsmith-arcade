// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import { applyAutofix } from './fix_rsi_024_camera3d_extends.mjs';
const r1 = applyAutofix("extends Camera\nfunc _ready(): pass");
assert.equal(r1.changed, true);
assert.equal(r1.text, "extends Camera3D\nfunc _ready(): pass");
const r2 = applyAutofix("extends Camera3D\nfunc _ready(): pass");
assert.equal(r2.changed, false);
console.log('fix_rsi_024_camera3d_extends_TEST_OK');
