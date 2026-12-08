// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// AutoDoc: Crystallized WishGraph v2 parameterized primitive for tower_defense (portal_relay, tier=solo_timed).
export const PRIMITIVE_META = {
  id: 'rsi_prim_tower_defense_portal_relay',
  genre: 'tower_defense',
  topology: 'portal_relay',
  autodoc: 'Verified crystallized blueprint template for tower_defense using portal_relay control & grounded y=0 collider.',
  crystallized_gen: 38,
};
export function instantiatePrimitive(idOverride = 'rsi_prim_tower_defense_portal_relay_arena') {
  const bp = {
  "schema": "wishsmith.wishgraph/2",
  "id": "rsi_tower_defense_38",
  "title": "Tower Defense",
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
      "color": "#1e1e1e"
    },
    {
      "id": "Player",
      "kind": "player_walker",
      "pos": [
        0.2,
        0.8,
        0
      ],
      "color": "#3498db"
    },
    {
      "id": "collectible_orb",
      "kind": "collectible_orb",
      "pos": [
        0.1,
        0.9,
        0
      ],
      "color": "#f1c40f"
    },
    {
      "id": "hazard_pad",
      "kind": "bounce_pad",
      "pos": [
        0.3,
        0.7,
        0
      ],
      "color": "#e74c3c"
    },
    {
      "id": "goal_pedestal",
      "kind": "goal_pedestal",
      "pos": [
        0.4,
        0.6,
        0
      ],
      "color": "#27ae60"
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
