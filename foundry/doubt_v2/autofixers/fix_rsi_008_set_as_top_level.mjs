// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// Auto-crystallized by Wishsmith Foundry RSI Gear 2 (gen 8, cluster=GD4_TOPLEVEL_SNAKE)
export const FIXER_ID = 'fix_rsi_008_set_as_top_level';
export function applyAutofix(text) {
  const input = String(text || '');
  const out = input.replace(/set_as_toplevel\s*\(/g, 'set_as_top_level(');
  return { fixed: out !== input, changed: out !== input, text: out, notes: out !== input ? [FIXER_ID] : [] };
}
export default applyAutofix;
