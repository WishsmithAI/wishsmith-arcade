// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import { applyAutofix } from './fix_rsi_003_window_size.mjs';
const r1 = applyAutofix("var s = OS.window_size");
assert.equal(r1.changed, true);
assert.equal(r1.text, "var s = DisplayServer.window_get_size()");
const r2 = applyAutofix("var s = DisplayServer.window_get_size()");
assert.equal(r2.changed, false);
console.log('fix_rsi_003_window_size_TEST_OK');
