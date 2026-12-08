// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import { applyAutofix } from './fix_rsi_010_output_colorspace.mjs';
const r1 = applyAutofix("renderer.outputEncoding = srgb;");
assert.equal(r1.changed, true);
assert.equal(r1.text, "renderer.outputColorSpace = srgb;");
const r2 = applyAutofix("renderer.outputColorSpace = srgb;");
assert.equal(r2.changed, false);
console.log('fix_rsi_010_output_colorspace_TEST_OK');
