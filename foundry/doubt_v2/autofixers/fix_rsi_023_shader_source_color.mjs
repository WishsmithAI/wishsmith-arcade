// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// Auto-crystallized by Wishsmith Foundry RSI Gear 2 (gen 44, cluster=GD4_SHADER_SOURCE_COLOR)
export const FIXER_ID = 'fix_rsi_023_shader_source_color';
export function applyAutofix(text) {
  const input = String(text || '');
  const out = input.replace(/\bhint_albedo\b/g, 'source_color');
  return { fixed: out !== input, changed: out !== input, text: out, notes: out !== input ? [FIXER_ID] : [] };
}
export default applyAutofix;
