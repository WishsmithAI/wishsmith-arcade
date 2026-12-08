// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import { applyAutofix } from './fix_rsi_023_shader_source_color.mjs';
const r1 = applyAutofix("uniform vec4 tint : hint_albedo;");
assert.equal(r1.changed, true);
assert.equal(r1.text, "uniform vec4 tint : source_color;");
const r2 = applyAutofix("uniform vec4 tint : source_color;");
assert.equal(r2.changed, false);
console.log('fix_rsi_023_shader_source_color_TEST_OK');
