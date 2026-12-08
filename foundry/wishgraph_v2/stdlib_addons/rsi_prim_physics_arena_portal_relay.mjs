// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// AutoDoc: Crystallized WishGraph v2 parameterized primitive for physics_arena (portal_relay, tier=solo_timed).
export const PRIMITIVE_META = {
  id: 'rsi_prim_physics_arena_portal_relay',
  genre: 'physics_arena',
  topology: 'portal_relay',
  autodoc: 'Verified crystallized blueprint template for physics_arena using portal_relay control & grounded y=0 collider.',
  crystallized_gen: 65,
};
export function instantiatePrimitive(idOverride = 'rsi_prim_physics_arena_portal_relay_arena') {
  const bp = {
  "schema": "wishsmith.wishgraph/2",
  "id": "rsi_physics_arena_50",
  "title": "Physics Arena 50",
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
      "color": "#333333"
    },
    {
      "id": "Player",
      "kind": "player_walker",
      "pos": [
        0.5,
        0.8,
        0
      ],
      "color": "#0000ff"
    },
    {
      "id": "collectible_1",
      "kind": "collectible_orb",
      "pos": [
        0.2,
        0.5,
        0
      ],
      "color": "#ff0000"
    },
    {
      "id": "hazard_1",
      "kind": "bounce_pad",
      "pos": [
        0.8,
        0.6,
        0
      ],
      "color": "#ff6600"
    },
    {
      "id": "goal_1",
      "kind": "goal_pedestal",
      "pos": [
        0.9,
        0.7,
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
