// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// AutoDoc: Crystallized WishGraph v2 parameterized primitive for beacon_quest (kart_drift, tier=coop_dual_goal).
export const PRIMITIVE_META = {
  id: 'rsi_prim_beacon_quest_kart_drift',
  genre: 'beacon_quest',
  topology: 'kart_drift',
  autodoc: 'Verified crystallized blueprint template for beacon_quest using kart_drift control & grounded y=0 collider.',
  crystallized_gen: 75,
};
export function instantiatePrimitive(idOverride = 'rsi_prim_beacon_quest_kart_drift_arena') {
  const bp = {
  "schema": "wishsmith.wishgraph/2",
  "id": "rsi_beacon_quest_58",
  "title": "RSI Beacon Quest 58",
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
      "color": "#1a1a7a"
    },
    {
      "id": "Player",
      "kind": "player_kart",
      "pos": [
        0.5,
        0.8,
        0
      ],
      "color": "#f44336"
    },
    {
      "id": "collectibles",
      "kind": "collectible_orb",
      "pos": [
        0.2,
        0.6,
        0
      ],
      "color": "#32cd32"
    },
    {
      "id": "hazard",
      "kind": "bounce_pad",
      "pos": [
        0.3,
        0.7,
        0
      ],
      "color": "#ff0000"
    },
    {
      "id": "goal",
      "kind": "goal_pedestal",
      "pos": [
        0.4,
        0.5,
        0
      ],
      "color": "#8b4513"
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
