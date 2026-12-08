// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// AutoDoc: Crystallized WishGraph v2 parameterized primitive for cozy_collect (portal_relay, tier=solo_timed).
export const PRIMITIVE_META = {
  id: 'rsi_prim_cozy_collect_portal_relay',
  genre: 'cozy_collect',
  topology: 'portal_relay',
  autodoc: 'Verified crystallized blueprint template for cozy_collect using portal_relay control & grounded y=0 collider.',
  crystallized_gen: 34,
};
export function instantiatePrimitive(idOverride = 'rsi_prim_cozy_collect_portal_relay_arena') {
  const bp = {
  "schema": "wishsmith.wishgraph/2",
  "id": "rsi_cozy_collect_34",
  "title": "Cozy Collect 34",
  "genre": "cozy_collect",
  "entities": [
    {
      "id": "Floor",
      "kind": "arena_floor",
      "pos": [
        0,
        -0.25,
        0
      ],
      "size": [
        26,
        0.5,
        26
      ],
      "color": "#888888"
    },
    {
      "id": "Player",
      "kind": "player_walker",
      "pos": [
        2,
        0.8,
        0
      ],
      "color": "#ff9999"
    },
    {
      "id": "collectible_orb_1",
      "kind": "collectible_orb",
      "pos": [
        0.5,
        0.5,
        0
      ],
      "color": "#ffff00"
    },
    {
      "id": "hazard_pad_1",
      "kind": "bounce_pad",
      "pos": [
        0.2,
        0.7,
        0
      ],
      "color": "#9999ff"
    },
    {
      "id": "goal_pedestal_1",
      "kind": "goal_pedestal",
      "pos": [
        0.8,
        0.9,
        0
      ],
      "color": "#00ff00"
    }
  ],
  "objectives": [
    "collect_all_orbs",
    "collect_all_orbs"
  ]
};
  bp.id = idOverride;
  return bp;
}
