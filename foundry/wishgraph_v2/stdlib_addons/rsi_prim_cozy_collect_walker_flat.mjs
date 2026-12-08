// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// AutoDoc: Crystallized WishGraph v2 parameterized primitive for cozy_collect (walker_flat, tier=solo_timed).
export const PRIMITIVE_META = {
  id: 'rsi_prim_cozy_collect_walker_flat',
  genre: 'cozy_collect',
  topology: 'walker_flat',
  autodoc: 'Verified crystallized blueprint template for cozy_collect using walker_flat control & grounded y=0 collider.',
  crystallized_gen: 27,
};
export function instantiatePrimitive(idOverride = 'rsi_prim_cozy_collect_walker_flat_arena') {
  const bp = {
  "schema": "wishsmith.wishgraph/2",
  "id": "rsi_cozy_collect_26",
  "title": "Cozy Collect 26",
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
      "color": "#4a90e2"
    },
    {
      "id": "Player",
      "kind": "player_walker",
      "pos": [
        1,
        0.8,
        0
      ],
      "color": "#3498db"
    },
    {
      "id": "collectibles",
      "kind": "collectible_orb",
      "pos": [
        8,
        0.5,
        0
      ],
      "color": "#f48fb7"
    },
    {
      "id": "hazard",
      "kind": "bounce_pad",
      "pos": [
        1,
        1.5,
        0
      ],
      "color": "#e91e63"
    },
    {
      "id": "goal",
      "kind": "goal_pedestal",
      "pos": [
        2,
        2.5,
        0
      ],
      "color": "#66bb6a"
    }
  ],
  "objectives": [
    "collect_all_orbs",
    "reach_goal_pedestal"
  ]
};
  bp.id = idOverride;
  return bp;
}
