// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * WishGraph v2 (`wishsmith.wishgraph/2`) — Compact relations-only declarative blueprint schema (~35 lines JSON).
 * Supports both WebGL2 Three.js and full multi-node declarative Godot 4.4.1 `.tscn` + typed `.gd` compilation.
 */
import { isValidColorHex, normalizePrimitiveRef } from './stdlib.mjs';

export const WISHGRAPH_SCHEMA = 'wishsmith.wishgraph/2';
export const VOXEL_SNAP_GRID_M = 0.75; // 750 mm universal snap grid

export function snapToGrid750mm(v) {
  const n = Number(v || 0);
  if (!Number.isFinite(n)) return 0;
  const snapped = Math.round(n / VOXEL_SNAP_GRID_M) * VOXEL_SNAP_GRID_M;
  return Object.is(snapped, -0) ? 0 : Number(snapped.toFixed(4));
}

export function validateWishGraphV2(bp) {
  const errors = [];
  if (!bp || typeof bp !== 'object') {
    return { ok: false, errors: ['Blueprint must be a JSON object'] };
  }
  if (bp.schema !== WISHGRAPH_SCHEMA) {
    errors.push(`schema must be "${WISHGRAPH_SCHEMA}", got "${bp.schema}"`);
  }
  if (!bp.id || !/^[a-z0-9_]{3,64}$/.test(bp.id)) {
    errors.push(`id must match /^[a-z0-9_]{3,64}$/, got "${bp.id}"`);
  }
  if (!bp.title || typeof bp.title !== 'string') errors.push('Missing title string');
  if (!bp.genre || typeof bp.genre !== 'string') errors.push('Missing genre string');
  if (!Array.isArray(bp.entities) || bp.entities.length < 2) {
    errors.push('entities must be an array with >= 2 nodes (at least arena/ground + player)');
  } else {
    let hasPlayer = false;
    for (const [i, ent] of bp.entities.entries()) {
      if (!ent || typeof ent !== 'object') { errors.push(`entities[${i}] invalid`); continue; }
      if (!ent.id) errors.push(`entities[${i}] missing id`);
      if (!ent.kind) errors.push(`entities[${i}] missing kind`);
      if (ent.kind === 'player_walker' || ent.kind === 'player_kart' || ent.kind === 'player_hopper') {
        hasPlayer = true;
      }
      if (ent.primitive && !normalizePrimitiveRef(ent.primitive)) {
        errors.push(`entities[${i}] unknown primitive "${ent.primitive}"`);
      }
      if (ent.color && !isValidColorHex(ent.color)) {
        errors.push(`entities[${i}] invalid color "${ent.color}"`);
      }
    }
    if (!hasPlayer) errors.push('Blueprint must include at least one player entity (player_walker | player_kart | player_hopper)');
  }
  if (!Array.isArray(bp.objectives) || bp.objectives.length < 1) {
    errors.push('objectives must have >= 1 objective');
  }
  return { ok: errors.length === 0, errors };
}

export function resolveEntitySpatial(bp) {
  const byId = new Map();
  for (const e of bp.entities || []) {
    const pos = Array.isArray(e.pos) && e.pos.length === 3 ? [...e.pos] : [0, 0, 0];
    byId.set(e.id, { ...e, pos });
  }
  // Single pass relational solver: on_top_of, orbiting, grid_ring, patrol_between
  for (const rel of bp.relations || []) {
    const target = byId.get(rel.subject);
    const anchor = byId.get(rel.target);
    if (!target || !anchor) continue;
    if (rel.type === 'on_top_of') {
      const anchorTop = anchor.pos[1] + ((anchor.size?.[1] || 1) * 0.5);
      target.pos = [
        anchor.pos[0] + (rel.offset?.[0] || 0),
        anchorTop + ((target.size?.[1] || 1) * 0.5) + (rel.offset?.[1] || 0),
        anchor.pos[2] + (rel.offset?.[2] || 0),
      ];
    } else if (rel.type === 'orbiting') {
      const r = Number(rel.radius || 4);
      const a = Number(rel.angle_rad || 0);
      target.pos = [
        Number((anchor.pos[0] + Math.cos(a) * r).toFixed(3)),
        Math.max(0.5, anchor.pos[1] + (rel.height || 0.6)),
        Number((anchor.pos[2] + Math.sin(a) * r).toFixed(3)),
      ];
      target._orbit = { cx: anchor.pos[0], cz: anchor.pos[2], r, speed: Number(rel.speed || 1.2), angle: a };
    } else if (rel.type === 'patrol_between') {
      const a = rel.a || [anchor.pos[0] - 3, target.pos[1], anchor.pos[2]];
      const b = rel.b || [anchor.pos[0] + 3, target.pos[1], anchor.pos[2]];
      target.pos = [...a];
      target._patrol = { a, b, speed: Number(rel.speed || 2.0) };
    } else if (rel.type === 'grid_ring') {
      const r = Number(rel.radius || 5);
      const idx = Number(rel.index || 0);
      const count = Math.max(1, Number(rel.count || 6));
      const ang = (idx / count) * Math.PI * 2;
      target.pos = [Number((anchor.pos[0] + Math.cos(ang) * r).toFixed(3)), Math.max(0.5, rel.y || 0.6), Number((anchor.pos[2] + Math.sin(ang) * r).toFixed(3))];
    } else if (rel.type === 'snap_grid_750mm') {
      const gx = Number(rel.cell_x || 0) * VOXEL_SNAP_GRID_M;
      const gz = Number(rel.cell_z || 0) * VOXEL_SNAP_GRID_M;
      target.pos = [
        snapToGrid750mm(anchor.pos[0] + gx),
        Math.max(0.375, Number(rel.y ?? target.pos[1] ?? 0.375)),
        snapToGrid750mm(anchor.pos[2] + gz),
      ];
    }
  }
  const enforceVoxelSnap = bp.genre === 'voxel_survival' || Number(bp.grid_snap_m) === VOXEL_SNAP_GRID_M;
  if (enforceVoxelSnap) {
    for (const ent of byId.values()) {
      if (ent.kind === 'arena_floor') continue;
      ent.pos = [
        snapToGrid750mm(ent.pos[0]),
        Number(ent.pos[1]),
        snapToGrid750mm(ent.pos[2]),
      ];
    }
  }
  return [...byId.values()];
}
