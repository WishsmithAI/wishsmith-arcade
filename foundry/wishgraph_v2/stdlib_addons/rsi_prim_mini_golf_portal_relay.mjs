// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// AutoDoc: Crystallized WishGraph v2 parameterized primitive for mini_golf (portal_relay, tier=solo_timed).
export const PRIMITIVE_META = {
  id: 'rsi_prim_mini_golf_portal_relay',
  genre: 'mini_golf',
  topology: 'portal_relay',
  autodoc: 'Verified crystallized blueprint template for mini_golf using portal_relay control & grounded y=0 collider.',
  crystallized_gen: 26,
};
export function instantiatePrimitive(idOverride = 'rsi_prim_mini_golf_portal_relay_arena') {
  const bp = {
  "schema": "wishsmith.wishgraph/2",
  "id": "rsi_mini_golf_24",
  "title": "Mini Golf 24",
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
      "kind": "player_walker",
      "pos": [
        1.5,
        0.8,
        0
      ],
      "color": "#ffcc00"
    },
    {
      "id": "collectibles",
      "kind": "collectible_orb",
      "pos": [
        1.5,
        1.2,
        0
      ],
      "color": "#3366ff"
    },
    {
      "id": "hazard",
      "kind": "bounce_pad",
      "pos": [
        1.5,
        0.8,
        0
      ],
      "color": "#ff6600"
    },
    {
      "id": "goal",
      "kind": "goal_pedestal",
      "pos": [
        1.5,
        2,
        0
      ],
      "color": "#333333"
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
