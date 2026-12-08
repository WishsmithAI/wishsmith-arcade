// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// AutoDoc: Crystallized WishGraph v2 parameterized primitive for cozy_collect (orbit_hazard, tier=solo_timed).
export const PRIMITIVE_META = {
  id: 'rsi_prim_cozy_collect_orbit_hazard',
  genre: 'cozy_collect',
  topology: 'orbit_hazard',
  autodoc: 'Verified crystallized blueprint template for cozy_collect using orbit_hazard control & grounded y=0 collider.',
  crystallized_gen: 32,
};
export function instantiatePrimitive(idOverride = 'rsi_prim_cozy_collect_orbit_hazard_arena') {
  const bp = {
  "schema": "wishsmith.wishgraph/2",
  "id": "rsi_cozy_collect_32",
  "title": "Cozy Collect 32",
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
        0.5,
        0.8,
        0
      ],
      "color": "#ffcc00"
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
        0.5,
        0
      ],
      "color": "#ff6600"
    },
    {
      "id": "goal_1",
      "kind": "goal_pedestal",
      "pos": [
        3.5,
        1.5,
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
