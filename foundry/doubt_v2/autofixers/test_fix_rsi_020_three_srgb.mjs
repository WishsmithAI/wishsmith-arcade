// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import { applyAutofix } from './fix_rsi_020_three_srgb.mjs';
const r1 = applyAutofix("renderer.outputColorSpace = THREE.sRGBEncoding;");
assert.equal(r1.changed, true);
assert.equal(r1.text, "renderer.outputColorSpace = THREE.SRGBColorSpace;");
const r2 = applyAutofix("renderer.outputColorSpace = THREE.SRGBColorSpace;");
assert.equal(r2.changed, false);
console.log('fix_rsi_020_three_srgb_TEST_OK');
