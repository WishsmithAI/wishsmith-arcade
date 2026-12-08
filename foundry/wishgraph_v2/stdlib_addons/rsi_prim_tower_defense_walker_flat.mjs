// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// AutoDoc: Crystallized WishGraph v2 parameterized primitive for tower_defense (walker_flat, tier=coop_dual_goal).
export const PRIMITIVE_META = {
  id: 'rsi_prim_tower_defense_walker_flat',
  genre: 'tower_defense',
  topology: 'walker_flat',
  autodoc: 'Verified crystallized blueprint template for tower_defense using walker_flat control & grounded y=0 collider.',
  crystallized_gen: 35,
};
export function instantiatePrimitive(idOverride = 'rsi_prim_tower_defense_walker_flat_arena') {
  const bp = {
  "schema": "wishsmith.wishgraph/2",
  "id": "rsi_tower_defense_35",
  "title": "Tower Defense 35",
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
      "color": "#333333"
    },
    {
      "id": "Player",
      "kind": "player_walker",
      "pos": [
        0,
        0.8,
        0
      ],
      "color": "#0000ff"
    },
    {
      "id": "collectible_orb",
      "kind": "collectible_orb",
      "pos": [
        1,
        0.5,
        0
      ],
      "color": "#ff00ff"
    },
    {
      "id": "hazard_pad",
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
      "color": "#ff6600"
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
