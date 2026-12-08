// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// Auto-crystallized by Wishsmith Foundry RSI Gear 2 (gen 4, cluster=GD4_RANDB_REMOVED)
export const FIXER_ID = 'fix_rsi_004_rand_range';
export function applyAutofix(text) {
  const input = String(text || '');
  const out = input.replace(/\brand_range\s*\(/g, 'randf_range(');
  return { fixed: out !== input, changed: out !== input, text: out, notes: out !== input ? [FIXER_ID] : [] };
}
export default applyAutofix;
