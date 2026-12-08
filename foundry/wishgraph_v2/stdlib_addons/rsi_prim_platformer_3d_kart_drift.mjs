// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// AutoDoc: Crystallized WishGraph v2 parameterized primitive for platformer_3d (kart_drift, tier=coop_boss_hazard).
export const PRIMITIVE_META = {
  id: 'rsi_prim_platformer_3d_kart_drift',
  genre: 'platformer_3d',
  topology: 'kart_drift',
  autodoc: 'Verified crystallized blueprint template for platformer_3d using kart_drift control & grounded y=0 collider.',
  crystallized_gen: 4,
};
export function instantiatePrimitive(idOverride = 'rsi_prim_platformer_3d_kart_drift_arena') {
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
      "color": "#0000ff"
    },
    {
      "id": "Player",
      "kind": "player_kart",
      "pos": [
        1,
        0.8,
        0
      ],
      "color": "#ff0000"
    },
    {
      "id": "collectibles",
      "kind": "collectible_orb",
      "pos": [
        2,
        0.6,
        0
      ],
      "color": "#ffff00"
    },
    {
      "id": "hazard",
      "kind": "bounce_pad",
      "pos": [
        3,
        0.5,
        0
      ],
      "color": "#ff00ff"
    },
    {
      "id": "goal",
      "kind": "goal_pedestal",
      "pos": [
        4,
        0.7,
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
