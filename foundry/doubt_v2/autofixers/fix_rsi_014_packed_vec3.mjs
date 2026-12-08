// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// Auto-crystallized by Wishsmith Foundry RSI Gear 2 (gen 35, cluster=GD4_PACKED_VEC3)
export const FIXER_ID = 'fix_rsi_014_packed_vec3';
export function applyAutofix(text) {
  const input = String(text || '');
  const out = input.replace(/\bPoolVector3Array\b/g, 'PackedVector3Array');
  return { fixed: out !== input, changed: out !== input, text: out, notes: out !== input ? [FIXER_ID] : [] };
}
export default applyAutofix;
