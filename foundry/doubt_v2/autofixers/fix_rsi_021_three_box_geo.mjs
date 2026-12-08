// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// Auto-crystallized by Wishsmith Foundry RSI Gear 2 (gen 42, cluster=THREE_BOX_GEO)
export const FIXER_ID = 'fix_rsi_021_three_box_geo';
export function applyAutofix(text) {
  const input = String(text || '');
  const out = input.replace(/\bTHREE\.BoxBufferGeometry\b/g, 'THREE.BoxGeometry');
  return { fixed: out !== input, changed: out !== input, text: out, notes: out !== input ? [FIXER_ID] : [] };
}
export default applyAutofix;
