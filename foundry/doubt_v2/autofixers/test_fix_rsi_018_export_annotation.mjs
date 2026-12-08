// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import { applyAutofix } from './fix_rsi_018_export_annotation.mjs';
const r1 = applyAutofix("export var speed := 5.0");
assert.equal(r1.changed, true);
assert.equal(r1.text, "@export var speed := 5.0");
const r2 = applyAutofix("@export var speed := 5.0");
assert.equal(r2.changed, false);
console.log('fix_rsi_018_export_annotation_TEST_OK');
