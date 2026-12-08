// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// AutoDoc: Crystallized WishGraph v2 parameterized primitive for mini_golf (kart_drift, tier=solo_timed).
export const PRIMITIVE_META = {
  id: 'rsi_prim_mini_golf_kart_drift',
  genre: 'mini_golf',
  topology: 'kart_drift',
  autodoc: 'Verified crystallized blueprint template for mini_golf using kart_drift control & grounded y=0 collider.',
  crystallized_gen: 23,
};
export function instantiatePrimitive(idOverride = 'rsi_prim_mini_golf_kart_drift_arena') {
  const bp = {
  "schema": "wishsmith.wishgraph/2",
  "id": "rsi_mini_golf_20",
  "title": "Mini Golf 20",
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
      "kind": "player_kart",
      "pos": [
        1,
        0.8,
        0
      ],
      "color": "#333333"
    },
    {
      "id": "collectibles",
      "kind": "collectible_orb",
      "pos": [
        0.5,
        0.5,
        0
      ],
      "color": "#FFD700"
    },
    {
      "id": "hazard",
      "kind": "bounce_pad",
      "pos": [
        1.5,
        0.8,
        0
      ],
      "color": "#FF6347"
    },
    {
      "id": "goal",
      "kind": "goal_pedestal",
      "pos": [
        1.5,
        1.8,
        0
      ],
      "color": "#FFD700"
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
