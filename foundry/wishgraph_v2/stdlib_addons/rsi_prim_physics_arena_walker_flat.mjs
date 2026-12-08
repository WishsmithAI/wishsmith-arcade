// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// AutoDoc: Crystallized WishGraph v2 parameterized primitive for physics_arena (walker_flat, tier=coop_dual_goal).
export const PRIMITIVE_META = {
  id: 'rsi_prim_physics_arena_walker_flat',
  genre: 'physics_arena',
  topology: 'walker_flat',
  autodoc: 'Verified crystallized blueprint template for physics_arena using walker_flat control & grounded y=0 collider.',
  crystallized_gen: 70,
};
export function instantiatePrimitive(idOverride = 'rsi_prim_physics_arena_walker_flat_arena') {
  const bp = {
  "schema": "wishsmith.wishgraph/2",
  "id": "rsi_physics_arena_47",
  "title": "Rsi Physics Arena 47",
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
      "color": "#666666"
    },
    {
      "id": "Player",
      "kind": "player_walker",
      "pos": [
        1.5,
        0.8,
        0
      ],
      "color": "#00ff00"
    },
    {
      "id": "collectible_1",
      "kind": "collectible_orb",
      "pos": [
        1.5,
        1.2,
        0
      ],
      "color": "#ff0000"
    },
    {
      "id": "hazard_1",
      "kind": "bounce_pad",
      "pos": [
        1.5,
        2.5,
        0
      ],
      "color": "#0000ff"
    },
    {
      "id": "goal_1",
      "kind": "goal_pedestal",
      "pos": [
        1.5,
        3.8,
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
