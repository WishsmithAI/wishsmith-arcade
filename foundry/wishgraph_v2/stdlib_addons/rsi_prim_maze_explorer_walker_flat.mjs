// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// AutoDoc: Crystallized WishGraph v2 parameterized primitive for maze_explorer (walker_flat, tier=coop_dual_goal).
export const PRIMITIVE_META = {
  id: 'rsi_prim_maze_explorer_walker_flat',
  genre: 'maze_explorer',
  topology: 'walker_flat',
  autodoc: 'Verified crystallized blueprint template for maze_explorer using walker_flat control & grounded y=0 collider.',
  crystallized_gen: 39,
};
export function instantiatePrimitive(idOverride = 'rsi_prim_maze_explorer_walker_flat_arena') {
  const bp = {
  "schema": "wishsmith.wishgraph/2",
  "id": "rsi_maze_explorer_39",
  "title": "Maze Explorer 39",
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
        1,
        0.8,
        0
      ],
      "color": "#ff9900"
    },
    {
      "id": "collectible_orb",
      "kind": "collectible_orb",
      "pos": [
        2,
        0.5,
        0
      ],
      "color": "#ff00ff"
    },
    {
      "id": "hazard_or_bounce_pad",
      "kind": "bounce_pad",
      "pos": [
        3,
        0.8,
        0
      ],
      "color": "#888888"
    },
    {
      "id": "goal_pedestal",
      "kind": "goal_pedestal",
      "pos": [
        4,
        0.5,
        0
      ],
      "color": "#ffff00"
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
