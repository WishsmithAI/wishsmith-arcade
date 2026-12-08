// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// AutoDoc: Crystallized WishGraph v2 parameterized primitive for mini_golf (hopper_bounce, tier=solo_timed).
export const PRIMITIVE_META = {
  id: 'rsi_prim_mini_golf_hopper_bounce',
  genre: 'mini_golf',
  topology: 'hopper_bounce',
  autodoc: 'Verified crystallized blueprint template for mini_golf using hopper_bounce control & grounded y=0 collider.',
  crystallized_gen: 21,
};
export function instantiatePrimitive(idOverride = 'rsi_prim_mini_golf_hopper_bounce_arena') {
  const bp = {
  "schema": "wishsmith.wishgraph/2",
  "id": "rsi_mini_golf_18",
  "title": "Mini Golf 18",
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
      "color": "#555555"
    },
    {
      "id": "Player",
      "kind": "player_hopper",
      "pos": [
        5,
        0.8,
        0
      ],
      "color": "#ff0000"
    },
    {
      "id": "collectibles",
      "kind": "collectible_orb",
      "pos": [
        1,
        0.7,
        0
      ],
      "color": "#00ff00"
    },
    {
      "id": "hazard",
      "kind": "bounce_pad",
      "pos": [
        1,
        0.5,
        0
      ],
      "color": "#005555"
    },
    {
      "id": "goal",
      "kind": "goal_pedestal",
      "pos": [
        2,
        0.6,
        0
      ],
      "color": "#ff00ff"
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
