// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// Auto-crystallized by Wishsmith Foundry RSI Gear 2 (gen 39, cluster=GD4_EXPORT_AT)
export const FIXER_ID = 'fix_rsi_018_export_annotation';
export function applyAutofix(text) {
  const input = String(text || '');
  const out = input.replace(/^export var /gm, '@export var ');
  return { fixed: out !== input, changed: out !== input, text: out, notes: out !== input ? [FIXER_ID] : [] };
}
export default applyAutofix;
