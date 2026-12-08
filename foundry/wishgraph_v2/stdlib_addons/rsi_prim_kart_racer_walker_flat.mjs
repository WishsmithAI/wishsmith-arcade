// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// AutoDoc: Crystallized WishGraph v2 parameterized primitive for kart_racer (walker_flat, tier=solo_basic).
export const PRIMITIVE_META = {
  id: 'rsi_prim_kart_racer_walker_flat',
  genre: 'kart_racer',
  topology: 'walker_flat',
  autodoc: 'Verified crystallized blueprint template for kart_racer using walker_flat control & grounded y=0 collider.',
  crystallized_gen: 13,
};
export function instantiatePrimitive(idOverride = 'rsi_prim_kart_racer_walker_flat_arena') {
  const bp = {
  "schema": "wishsmith.wishgraph/2",
  "id": "rsi_kart_racer_6",
  "title": "Rsi Kart Racer 6",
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
      "id": "collectibles",
      "kind": "collectible_orb",
      "pos": [
        2,
        0.7,
        0
      ],
      "color": "#ff0000"
    },
    {
      "id": "hazard",
      "kind": "bounce_pad",
      "pos": [
        3,
        0.5,
        0
      ],
      "color": "#ffff00"
    },
    {
      "id": "goal",
      "kind": "goal_pedestal",
      "pos": [
        4,
        0.6,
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
