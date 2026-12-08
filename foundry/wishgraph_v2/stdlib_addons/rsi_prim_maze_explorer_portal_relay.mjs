// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// AutoDoc: Crystallized WishGraph v2 parameterized primitive for maze_explorer (portal_relay, tier=coop_dual_goal).
export const PRIMITIVE_META = {
  id: 'rsi_prim_maze_explorer_portal_relay',
  genre: 'maze_explorer',
  topology: 'portal_relay',
  autodoc: 'Verified crystallized blueprint template for maze_explorer using portal_relay control & grounded y=0 collider.',
  crystallized_gen: 81,
};
export function instantiatePrimitive(idOverride = 'rsi_prim_maze_explorer_portal_relay_arena') {
  const bp = {
  "schema": "wishsmith.wishgraph/2",
  "id": "maze_explorer_portal_relay_coop",
  "title": "Maze Explorer Portal Relay Coop",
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
      "color": "#1e1e1e"
    },
    {
      "id": "Player",
      "kind": "player_kart",
      "pos": [
        0,
        0.8,
        0
      ],
      "color": "#3498db"
    },
    {
      "id": "orb",
      "kind": "collectible_orb",
      "pos": [
        0,
        1.5,
        0
      ],
      "color": "#f44336"
    },
    {
      "id": "goal",
      "kind": "goal_pedestal",
      "pos": [
        0,
        3.2,
        0
      ],
      "color": "#2ecc71"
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
