// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// Auto-crystallized by Wishsmith Foundry RSI Gear 2 (gen 36, cluster=GD4_PACKED_STR)
export const FIXER_ID = 'fix_rsi_015_packed_str';
export function applyAutofix(text) {
  const input = String(text || '');
  const out = input.replace(/\bPoolStringArray\b/g, 'PackedStringArray');
  return { fixed: out !== input, changed: out !== input, text: out, notes: out !== input ? [FIXER_ID] : [] };
}
export default applyAutofix;
