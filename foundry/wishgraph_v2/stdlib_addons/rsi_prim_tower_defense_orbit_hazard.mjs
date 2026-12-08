// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// AutoDoc: Crystallized WishGraph v2 parameterized primitive for tower_defense (orbit_hazard, tier=solo_basic).
export const PRIMITIVE_META = {
  id: 'rsi_prim_tower_defense_orbit_hazard',
  genre: 'tower_defense',
  topology: 'orbit_hazard',
  autodoc: 'Verified crystallized blueprint template for tower_defense using orbit_hazard control & grounded y=0 collider.',
  crystallized_gen: 37,
};
export function instantiatePrimitive(idOverride = 'rsi_prim_tower_defense_orbit_hazard_arena') {
  const bp = {
  "schema": "wishsmith.wishgraph/2",
  "id": "rsi_tower_defense_37",
  "title": "Tower Defense 37",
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
        0,
        0.8,
        0
      ],
      "color": "#ff0000"
    },
    {
      "id": "collectible_orb",
      "kind": "collectible_orb",
      "pos": [
        1,
        0.5,
        0
      ],
      "color": "#00ff00"
    },
    {
      "id": "hazard_bounce_pad",
      "kind": "bounce_pad",
      "pos": [
        2,
        0.7,
        0
      ],
      "color": "#ffff00"
    },
    {
      "id": "goal_pedestal",
      "kind": "goal_pedestal",
      "pos": [
        3,
        0.6,
        0
      ],
      "color": "#0000ff"
    }
  ],
  "objectives": [
    "collect_all_orbs",
    "survive_timer"
  ]
};
  bp.id = idOverride;
  return bp;
}
