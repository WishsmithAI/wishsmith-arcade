// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// AutoDoc: Crystallized WishGraph v2 parameterized primitive for beacon_quest (hopper_bounce, tier=coop_boss_hazard).
export const PRIMITIVE_META = {
  id: 'rsi_prim_beacon_quest_hopper_bounce',
  genre: 'beacon_quest',
  topology: 'hopper_bounce',
  autodoc: 'Verified crystallized blueprint template for beacon_quest using hopper_bounce control & grounded y=0 collider.',
  crystallized_gen: 77,
};
export function instantiatePrimitive(idOverride = 'rsi_prim_beacon_quest_hopper_bounce_arena') {
  const bp = {
  "schema": "wishsmith.wishgraph/2",
  "id": "rsi_beacon_quest_44",
  "title": "Beacon Quest 44",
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
      "color": "#f0f0f0"
    },
    {
      "id": "Player",
      "kind": "player_hopper",
      "pos": [
        1.2,
        0.8,
        0
      ],
      "color": "#0055ff"
    },
    {
      "id": "collectible_orb",
      "kind": "collectible_orb",
      "pos": [
        2.2,
        1.2,
        0
      ],
      "color": "#ff0000"
    },
    {
      "id": "hazard_pad",
      "kind": "bounce_pad",
      "pos": [
        3.2,
        1.8,
        0
      ],
      "color": "#ff6600"
    },
    {
      "id": "goal_pedestal",
      "kind": "goal_pedestal",
      "pos": [
        4.2,
        2.2,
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
