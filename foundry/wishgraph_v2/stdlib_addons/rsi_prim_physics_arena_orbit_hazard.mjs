// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// AutoDoc: Crystallized WishGraph v2 parameterized primitive for physics_arena (orbit_hazard, tier=coop_boss_hazard).
export const PRIMITIVE_META = {
  id: 'rsi_prim_physics_arena_orbit_hazard',
  genre: 'physics_arena',
  topology: 'orbit_hazard',
  autodoc: 'Verified crystallized blueprint template for physics_arena using orbit_hazard control & grounded y=0 collider.',
  crystallized_gen: 67,
};
export function instantiatePrimitive(idOverride = 'rsi_prim_physics_arena_orbit_hazard_arena') {
  const bp = {
  "schema": "wishsmith.wishgraph/2",
  "id": "rsi_physics_arena_63",
  "title": "Physics Arena 63",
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
      "color": "#666666"
    },
    {
      "id": "Player",
      "kind": "player_walker",
      "pos": [
        1.5,
        0.8,
        0
      ],
      "color": "#ff0000"
    },
    {
      "id": "collectibles",
      "kind": "collectible_orb",
      "pos": [
        2.5,
        1.2,
        0
      ],
      "color": "#00ff00"
    },
    {
      "id": "hazard",
      "kind": "bounce_pad",
      "pos": [
        3.5,
        1.5,
        0
      ],
      "color": "#0000ff"
    },
    {
      "id": "goal",
      "kind": "goal_pedestal",
      "pos": [
        5.5,
        2,
        0
      ],
      "color": "#ffff00"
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
