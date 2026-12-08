// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// AutoDoc: Crystallized WishGraph v2 parameterized primitive for kart_racer (orbit_hazard, tier=solo_timed).
export const PRIMITIVE_META = {
  id: 'rsi_prim_kart_racer_orbit_hazard',
  genre: 'kart_racer',
  topology: 'orbit_hazard',
  autodoc: 'Verified crystallized blueprint template for kart_racer using orbit_hazard control & grounded y=0 collider.',
  crystallized_gen: 15,
};
export function instantiatePrimitive(idOverride = 'rsi_prim_kart_racer_orbit_hazard_arena') {
  const bp = {
  "schema": "wishsmith.wishgraph/2",
  "id": "rsi_kart_racer_13",
  "title": "Rsi Kart Racer 13",
  "genre": "kart_racer",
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
      "color": "#0000ff"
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
        1.5,
        1.2,
        0
      ],
      "color": "#00ff00"
    },
    {
      "id": "hazard",
      "kind": "bounce_pad",
      "pos": [
        1.5,
        1.6,
        0
      ],
      "color": "#ff0000"
    },
    {
      "id": "goal",
      "kind": "goal_pedestal",
      "pos": [
        1.5,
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
