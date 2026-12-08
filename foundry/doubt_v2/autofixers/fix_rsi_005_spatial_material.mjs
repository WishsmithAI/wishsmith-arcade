// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// Auto-crystallized by Wishsmith Foundry RSI Gear 2 (gen 5, cluster=GD4_SPATIAL_MAT_RENAMED)
export const FIXER_ID = 'fix_rsi_005_spatial_material';
export function applyAutofix(text) {
  const input = String(text || '');
  const out = input.replace(/\bSpatialMaterial\b/g, 'StandardMaterial3D');
  return { fixed: out !== input, changed: out !== input, text: out, notes: out !== input ? [FIXER_ID] : [] };
}
export default applyAutofix;
