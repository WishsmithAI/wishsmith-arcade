// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// Auto-crystallized by Wishsmith Foundry RSI Gear 2 (gen 3, cluster=GD4_OS_WINDOW_SIZE)
export const FIXER_ID = 'fix_rsi_003_window_size';
export function applyAutofix(text) {
  const input = String(text || '');
  const out = input.replace(/\bOS\.window_size\b/g, 'DisplayServer.window_get_size()');
  return { fixed: out !== input, changed: out !== input, text: out, notes: out !== input ? [FIXER_ID] : [] };
}
export default applyAutofix;
