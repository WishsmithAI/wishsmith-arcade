// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// AutoDoc: Crystallized WishGraph v2 parameterized primitive for physics_arena (hopper_bounce, tier=coop_boss_hazard).
export const PRIMITIVE_META = {
  id: 'rsi_prim_physics_arena_hopper_bounce',
  genre: 'physics_arena',
  topology: 'hopper_bounce',
  autodoc: 'Verified crystallized blueprint template for physics_arena using hopper_bounce control & grounded y=0 collider.',
  crystallized_gen: 69,
};
export function instantiatePrimitive(idOverride = 'rsi_prim_physics_arena_hopper_bounce_arena') {
  const bp = {
  "schema": "wishsmith.wishgraph/2",
  "id": "rsi_physics_arena_48",
  "title": "Physics Arena 48",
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
      "kind": "player_hopper",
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
        1.2,
        0.6,
        0
      ],
      "color": "#00ff00"
    },
    {
      "id": "hazard",
      "kind": "bounce_pad",
      "pos": [
        1.8,
        0.5,
        0
      ],
      "color": "#ff0000"
    },
    {
      "id": "goal",
      "kind": "goal_pedestal",
      "pos": [
        2.2,
        0.7,
        0
      ],
      "color": "#0000ff"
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
