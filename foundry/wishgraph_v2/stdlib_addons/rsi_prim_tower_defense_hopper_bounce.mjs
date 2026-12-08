// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// AutoDoc: Crystallized WishGraph v2 parameterized primitive for tower_defense (hopper_bounce, tier=coop_boss_hazard).
export const PRIMITIVE_META = {
  id: 'rsi_prim_tower_defense_hopper_bounce',
  genre: 'tower_defense',
  topology: 'hopper_bounce',
  autodoc: 'Verified crystallized blueprint template for tower_defense using hopper_bounce control & grounded y=0 collider.',
  crystallized_gen: 36,
};
export function instantiatePrimitive(idOverride = 'rsi_prim_tower_defense_hopper_bounce_arena') {
  const bp = {
  "schema": "wishsmith.wishgraph/2",
  "id": "rsi_tower_defense_36",
  "title": "Tower Defense",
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
      "color": "#f5f5f5"
    },
    {
      "id": "Player",
      "kind": "player_hopper",
      "pos": [
        0.2,
        0.8,
        0
      ],
      "color": "#3498db"
    },
    {
      "id": "collectibles",
      "kind": "collectible_orb",
      "pos": [
        0.1,
        0.5,
        0
      ],
      "color": "#f1c40f"
    },
    {
      "id": "hazard",
      "kind": "bounce_pad",
      "pos": [
        0.3,
        0.7,
        0
      ],
      "color": "#e74c3c"
    },
    {
      "id": "goal",
      "kind": "goal_pedestal",
      "pos": [
        0.6,
        0.9,
        0
      ],
      "color": "#2ecc71"
    }
  ],
  "objectives": [
    "collect_all_orbs",
    "survive_timer"
  ]
};
  bp.id = idOverride;
  return bp;
}
