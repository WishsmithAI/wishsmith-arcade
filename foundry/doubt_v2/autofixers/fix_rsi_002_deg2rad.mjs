// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// Auto-crystallized by Wishsmith Foundry RSI Gear 2 (gen 2, cluster=GD4_DEG2RAD_RENAMED)
export const FIXER_ID = 'fix_rsi_002_deg2rad';
export function applyAutofix(text) {
  const input = String(text || '');
  const out = input.replace(/\bdeg2rad\s*\(/g, 'deg_to_rad(').replace(/\brad2deg\s*\(/g, 'rad_to_deg(');
  return { fixed: out !== input, changed: out !== input, text: out, notes: out !== input ? [FIXER_ID] : [] };
}
export default applyAutofix;
