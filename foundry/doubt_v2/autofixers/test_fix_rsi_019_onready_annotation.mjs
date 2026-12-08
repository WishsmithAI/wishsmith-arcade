// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import { applyAutofix } from './fix_rsi_019_onready_annotation.mjs';
const r1 = applyAutofix("onready var mesh = $Mesh");
assert.equal(r1.changed, true);
assert.equal(r1.text, "@onready var mesh = $Mesh");
const r2 = applyAutofix("@onready var mesh = $Mesh");
assert.equal(r2.changed, false);
console.log('fix_rsi_019_onready_annotation_TEST_OK');
