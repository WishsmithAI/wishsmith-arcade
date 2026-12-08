// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// AutoDoc: Crystallized WishGraph v2 parameterized primitive for platformer_3d (walker_flat, tier=solo_basic).
export const PRIMITIVE_META = {
  id: 'rsi_prim_platformer_3d_walker_flat',
  genre: 'platformer_3d',
  topology: 'walker_flat',
  autodoc: 'Verified crystallized blueprint template for platformer_3d using walker_flat control & grounded y=0 collider.',
  crystallized_gen: 40,
};
export function instantiatePrimitive(idOverride = 'rsi_prim_platformer_3d_walker_flat_arena') {
  const bp = {
  "schema": "wishsmith.wishgraph/2",
  "id": "rsi_platformer_3d_40",
  "title": "Rsi Platformer 3d 40",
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
      "color": "#808080"
    },
    {
      "id": "Player",
      "kind": "player_walker",
      "pos": [
        0,
        0.8,
        0
      ],
      "color": "#333333"
    },
    {
      "id": "collectible_1",
      "kind": "collectible_orb",
      "pos": [
        1,
        0.5,
        0
      ],
      "color": "#ff0000"
    },
    {
      "id": "hazard_1",
      "kind": "bounce_pad",
      "pos": [
        2,
        0.7,
        0
      ],
      "color": "#00ff00"
    },
    {
      "id": "goal_1",
      "kind": "goal_pedestal",
      "pos": [
        3,
        0.6,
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
