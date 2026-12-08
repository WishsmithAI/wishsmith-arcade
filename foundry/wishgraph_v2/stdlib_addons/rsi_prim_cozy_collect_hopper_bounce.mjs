// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// AutoDoc: Crystallized WishGraph v2 parameterized primitive for cozy_collect (hopper_bounce, tier=solo_timed).
export const PRIMITIVE_META = {
  id: 'rsi_prim_cozy_collect_hopper_bounce',
  genre: 'cozy_collect',
  topology: 'hopper_bounce',
  autodoc: 'Verified crystallized blueprint template for cozy_collect using hopper_bounce control & grounded y=0 collider.',
  crystallized_gen: 29,
};
export function instantiatePrimitive(idOverride = 'rsi_prim_cozy_collect_hopper_bounce_arena') {
  const bp = {
  "schema": "wishsmith.wishgraph/2",
  "id": "rsi_cozy_collect_28",
  "title": "Cozy Collect 28",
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
      "kind": "player_hopper",
      "pos": [
        1.5,
        0.8,
        0
      ],
      "color": "#ff9999"
    },
    {
      "id": "collectibles",
      "kind": "collectible_orb",
      "pos": [
        1.2,
        0.5,
        0
      ],
      "color": "#ffff00"
    },
    {
      "id": "hazard",
      "kind": "bounce_pad",
      "pos": [
        2.5,
        1.5,
        0
      ],
      "color": "#993333"
    },
    {
      "id": "goal",
      "kind": "goal_pedestal",
      "pos": [
        2.7,
        2.2,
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
