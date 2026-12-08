// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import { applyAutofix } from './fix_rsi_001_signal_connect.mjs';
const r1 = applyAutofix("area.connect(\"body_entered\", self, \"_on_hit\")");
assert.equal(r1.changed, true);
assert.equal(r1.text, "area.body_entered.connect(_on_hit)");
const r2 = applyAutofix("area.body_entered.connect(_on_hit)");
assert.equal(r2.changed, false);
console.log('fix_rsi_001_signal_connect_TEST_OK');
