// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// AutoDoc: Crystallized WishGraph v2 parameterized primitive for mini_golf (orbit_hazard, tier=coop_boss_hazard).
export const PRIMITIVE_META = {
  id: 'rsi_prim_mini_golf_orbit_hazard',
  genre: 'mini_golf',
  topology: 'orbit_hazard',
  autodoc: 'Verified crystallized blueprint template for mini_golf using orbit_hazard control & grounded y=0 collider.',
  crystallized_gen: 25,
};
export function instantiatePrimitive(idOverride = 'rsi_prim_mini_golf_orbit_hazard_arena') {
  const bp = {
  "schema": "wishsmith.wishgraph/2",
  "id": "rsi_mini_golf_23",
  "title": "Mini Golf 23",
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
      "color": "#1a1a1a"
    },
    {
      "id": "Player",
      "kind": "player_walker",
      "pos": [
        0.5,
        0.8,
        0
      ],
      "color": "#3498db"
    },
    {
      "id": "collectible_1",
      "kind": "collectible_orb",
      "pos": [
        1.5,
        1.2,
        0
      ],
      "color": "#ff00ff"
    },
    {
      "id": "hazard_1",
      "kind": "bounce_pad",
      "pos": [
        2.5,
        1.8,
        0
      ],
      "color": "#8b4513"
    },
    {
      "id": "goal_1",
      "kind": "goal_pedestal",
      "pos": [
        3.5,
        2.2,
        0
      ],
      "color": "#f4a460"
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
