// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// Auto-crystallized by Wishsmith Foundry RSI Gear 2 (gen 9, cluster=THREE_BUFFER_GEO)
export const FIXER_ID = 'fix_rsi_009_three_geometry';
export function applyAutofix(text) {
  const input = String(text || '');
  const out = input.replace(/\bTHREE\.Geometry\b/g, 'THREE.BufferGeometry');
  return { fixed: out !== input, changed: out !== input, text: out, notes: out !== input ? [FIXER_ID] : [] };
}
export default applyAutofix;
