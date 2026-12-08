// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// AutoDoc: Crystallized WishGraph v2 parameterized primitive for platformer_3d (portal_relay, tier=solo_basic).
export const PRIMITIVE_META = {
  id: 'rsi_prim_platformer_3d_portal_relay',
  genre: 'platformer_3d',
  topology: 'portal_relay',
  autodoc: 'Verified crystallized blueprint template for platformer_3d using portal_relay control & grounded y=0 collider.',
  crystallized_gen: 9,
};
export function instantiatePrimitive(idOverride = 'rsi_prim_platformer_3d_portal_relay_arena') {
  const bp = {
  "schema": "wishsmith.wishgraph/2",
  "id": "rsi_platformer_3d_4",
  "title": "rsi platformer 3d 4",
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
      "color": "#333333"
    },
    {
      "id": "Player",
      "kind": "player_walker",
      "pos": [
        1,
        0.8,
        0
      ],
      "color": "#0000ff"
    },
    {
      "id": "collectible_1",
      "kind": "collectible_orb",
      "pos": [
        2,
        0.5,
        0
      ],
      "color": "#ff0000"
    },
    {
      "id": "hazard_1",
      "kind": "bounce_pad",
      "pos": [
        3,
        0.8,
        0
      ],
      "color": "#ff6600"
    },
    {
      "id": "goal_1",
      "kind": "goal_pedestal",
      "pos": [
        4,
        1.2,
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
