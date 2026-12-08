// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// AutoDoc: Crystallized WishGraph v2 parameterized primitive for cozy_collect (kart_drift, tier=solo_timed).
export const PRIMITIVE_META = {
  id: 'rsi_prim_cozy_collect_kart_drift',
  genre: 'cozy_collect',
  topology: 'kart_drift',
  autodoc: 'Verified crystallized blueprint template for cozy_collect using kart_drift control & grounded y=0 collider.',
  crystallized_gen: 30,
};
export function instantiatePrimitive(idOverride = 'rsi_prim_cozy_collect_kart_drift_arena') {
  const bp = {
  "schema": "wishsmith.wishgraph/2",
  "id": "rsi_cozy_collect_30",
  "title": "Cozy Collect 30",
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
      "kind": "player_kart",
      "pos": [
        0.5,
        0.8,
        0
      ],
      "color": "#ff0000"
    },
    {
      "id": "collectibles",
      "kind": "collectible_orb",
      "pos": [
        0.2,
        0.5,
        0
      ],
      "color": "#00ff00"
    },
    {
      "id": "hazard",
      "kind": "bounce_pad",
      "pos": [
        0.8,
        0.8,
        0
      ],
      "color": "#ff0000"
    },
    {
      "id": "goal",
      "kind": "goal_pedestal",
      "pos": [
        0.9,
        0.9,
        0
      ],
      "color": "#ffff00"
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
