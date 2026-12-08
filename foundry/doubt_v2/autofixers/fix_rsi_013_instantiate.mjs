// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// Auto-crystallized by Wishsmith Foundry RSI Gear 2 (gen 34, cluster=GD4_INSTANTIATE)
export const FIXER_ID = 'fix_rsi_013_instantiate';
export function applyAutofix(text) {
  const input = String(text || '');
  const out = input.replace(/\.instance\(\)/g, '.instantiate()');
  return { fixed: out !== input, changed: out !== input, text: out, notes: out !== input ? [FIXER_ID] : [] };
}
export default applyAutofix;
