// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * 160-Cell MAP-Elites Archive (8 Genres x 5 Control/Physics Topologies x 4 Spatial/Co-Op Tiers)
 * stored at `foundry/rsi/map_elites_grid.json`.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

export const GRID_PATH = resolve(import.meta.dirname, 'map_elites_grid.json');

export const GENRES = [
  'platformer_3d', 'kart_racer', 'mini_golf', 'cozy_collect',
  'tower_defense', 'maze_explorer', 'beacon_quest', 'physics_arena',
];
export const TOPOLOGIES = [
  'walker_flat', 'hopper_bounce', 'kart_drift', 'orbit_hazard', 'portal_relay',
];
export const TIERS = [
  'solo_basic', 'solo_timed', 'coop_dual_goal', 'coop_boss_hazard',
];

export function initOrLoadMapElites() {
  mkdirSync(dirname(GRID_PATH), { recursive: true });
  if (existsSync(GRID_PATH)) {
    return JSON.parse(readFileSync(GRID_PATH, 'utf8'));
  }
  const cells = {};
  for (const genre of GENRES) {
    for (const topology of TOPOLOGIES) {
      for (const tier of TIERS) {
        const key = `${genre}__${topology}__${tier}`;
        cells[key] = {
          key,
          genre,
          topology,
          tier,
          attempts: 0,
          passes: 0,
          pass_rate: 0,
          best_fps: 0,
          learnability_score: 0,
          best_blueprint: null,
          last_updated_ts: null,
        };
      }
    }
  }
  const grid = {
    schema: 'wishsmith.map_elites/1',
    total_cells: Object.keys(cells).length,
    covered_cells: 0,
    coverage_pct: 0,
    cells,
  };
  writeFileSync(GRID_PATH, JSON.stringify(grid, null, 2) + '\n', 'utf8');
  return grid;
}

export function saveMapElites(grid) {
  const vals = Object.values(grid.cells || {});
  const covered = vals.filter((c) => c.passes > 0).length;
  grid.total_cells = vals.length;
  grid.covered_cells = covered;
  grid.coverage_pct = vals.length ? Number(((covered / vals.length) * 100).toFixed(2)) : 0;
  writeFileSync(GRID_PATH, JSON.stringify(grid, null, 2) + '\n', 'utf8');
  return grid;
}

if (process.argv[1]?.endsWith('map_elites_grid.mjs')) {
  const g = saveMapElites(initOrLoadMapElites());
  console.log('MAP_ELITES_GRID_OK', JSON.stringify({ total_cells: g.total_cells, covered_cells: g.covered_cells, coverage_pct: g.coverage_pct }));
}
