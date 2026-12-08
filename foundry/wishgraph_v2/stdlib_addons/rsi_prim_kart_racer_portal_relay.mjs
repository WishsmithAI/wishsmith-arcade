// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// AutoDoc: Crystallized WishGraph v2 parameterized primitive for kart_racer (portal_relay, tier=solo_timed).
export const PRIMITIVE_META = {
  id: 'rsi_prim_kart_racer_portal_relay',
  genre: 'kart_racer',
  topology: 'portal_relay',
  autodoc: 'Verified crystallized blueprint template for kart_racer using portal_relay control & grounded y=0 collider.',
  crystallized_gen: 17,
};
export function instantiatePrimitive(idOverride = 'rsi_prim_kart_racer_portal_relay_arena') {
  const bp = {
  "schema": "wishsmith.wishgraph/2",
  "id": "rsi_kart_racer_14",
  "title": "Rsi Kart Racer 14",
  "genre": "kart_racer",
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
      "color": "#111111"
    },
    {
      "id": "Player",
      "kind": "player_walker",
      "pos": [
        1.5,
        0.8,
        0
      ],
      "color": "#333333"
    },
    {
      "id": "collectibles",
      "kind": "collectible_orb",
      "pos": [
        1.2,
        0.5,
        0
      ],
      "color": "#ff0000"
    },
    {
      "id": "hazard",
      "kind": "bounce_pad",
      "pos": [
        2.5,
        1.5,
        0
      ],
      "color": "#ff8800"
    },
    {
      "id": "goal",
      "kind": "goal_pedestal",
      "pos": [
        3.5,
        2.5,
        0
      ],
      "color": "#111111"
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
