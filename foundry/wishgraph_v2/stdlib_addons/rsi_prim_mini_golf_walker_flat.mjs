// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// AutoDoc: Crystallized WishGraph v2 parameterized primitive for mini_golf (walker_flat, tier=solo_timed).
export const PRIMITIVE_META = {
  id: 'rsi_prim_mini_golf_walker_flat',
  genre: 'mini_golf',
  topology: 'walker_flat',
  autodoc: 'Verified crystallized blueprint template for mini_golf using walker_flat control & grounded y=0 collider.',
  crystallized_gen: 19,
};
export function instantiatePrimitive(idOverride = 'rsi_prim_mini_golf_walker_flat_arena') {
  const bp = {
  "schema": "wishsmith.wishgraph/2",
  "id": "rsi_mini_golf_16",
  "title": "Mini Golf 16",
  "genre": "rhythm_hop",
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
        0.2,
        0.8,
        0
      ],
      "color": "#ff0000"
    },
    {
      "id": "collectible_orb",
      "kind": "collectible_orb",
      "pos": [
        1.5,
        0.5,
        0
      ],
      "color": "#ffff00"
    },
    {
      "id": "hazard_bounce_pad",
      "kind": "bounce_pad",
      "pos": [
        2.5,
        0.7,
        0
      ],
      "color": "#00ff00"
    },
    {
      "id": "goal_pedestal",
      "kind": "goal_pedestal",
      "pos": [
        3.5,
        0.5,
        0
      ],
      "color": "#0000ff"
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
