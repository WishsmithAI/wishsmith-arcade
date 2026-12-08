// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// AutoDoc: Crystallized WishGraph v2 parameterized primitive for platformer_3d (orbit_hazard, tier=solo_timed).
export const PRIMITIVE_META = {
  id: 'rsi_prim_platformer_3d_orbit_hazard',
  genre: 'platformer_3d',
  topology: 'orbit_hazard',
  autodoc: 'Verified crystallized blueprint template for platformer_3d using orbit_hazard control & grounded y=0 collider.',
  crystallized_gen: 3,
};
export function instantiatePrimitive(idOverride = 'rsi_prim_platformer_3d_orbit_hazard_arena') {
  const bp = {
  "schema": "wishsmith.wishgraph/2",
  "id": "rsi_platformer_3d_3",
  "title": "Rsi Platformer 3d 3",
  "genre": "platformer_3d",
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
        1,
        0.8,
        0
      ],
      "color": "#ff0000"
    },
    {
      "id": "orb1",
      "kind": "collectible_orb",
      "pos": [
        1,
        1.5,
        0
      ],
      "color": "#ffff00"
    },
    {
      "id": "hazard1",
      "kind": "bounce_pad",
      "pos": [
        1,
        2.5,
        0
      ],
      "color": "#ff00ff"
    },
    {
      "id": "goal1",
      "kind": "goal_pedestal",
      "pos": [
        1,
        3.5,
        0
      ],
      "color": "#00ff00"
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
