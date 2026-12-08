// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// AutoDoc: Crystallized WishGraph v2 parameterized primitive for beacon_quest (orbit_hazard, tier=coop_boss_hazard).
export const PRIMITIVE_META = {
  id: 'rsi_prim_beacon_quest_orbit_hazard',
  genre: 'beacon_quest',
  topology: 'orbit_hazard',
  autodoc: 'Verified crystallized blueprint template for beacon_quest using orbit_hazard control & grounded y=0 collider.',
  crystallized_gen: 72,
};
export function instantiatePrimitive(idOverride = 'rsi_prim_beacon_quest_orbit_hazard_arena') {
  const bp = {
  "schema": "wishsmith.wishgraph/2",
  "id": "rsi_beacon_quest_59",
  "title": "Beacon Quest 59",
  "genre": "beacon_quest",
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
      "id": "collectibles_1",
      "kind": "collectible_orb",
      "pos": [
        1,
        0.5,
        0
      ],
      "color": "#ffeb3b"
    },
    {
      "id": "hazard_1",
      "kind": "bounce_pad",
      "pos": [
        2,
        0.7,
        0
      ],
      "color": "#e91e63"
    },
    {
      "id": "goal_1",
      "kind": "goal_pedestal",
      "pos": [
        3,
        0.9,
        0
      ],
      "color": "#9c27b0"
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
