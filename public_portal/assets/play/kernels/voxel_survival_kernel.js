// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Flagship #1 (G01): Voxel Frontier PS2 — 64-Bit Binary Greedy Meshing Blob WebWorker,
// Per-Vertex AO with Diagonal Flip, Dual-Queue BFS Sunlight/Torch Lighting, Cellular-Automata Water,
// 5-Biome Streaming Chunks, 4-Tier Petri Crafting Bench, 5 Multi-Phase Shrine Bosses,
// Console Juice Bus, 3D Spatial Audio Bus, PS2 Chapter Atmosphere Presets, Diegetic Onboarding,
// Dynamic Mercy Assist, Village Elder Hub NPC, and RLE Memory-Card Persistence.

import { THREE, Showcase3DCore } from '../showcase_3d_engine.js';
import {
  VOXEL_ABI,
  sampleVoxelBiomeIndex,
  sampleVoxelTerrainHeight,
  isVoxelCaveAir,
  clamp,
  DIEGETIC_ONBOARDING_V1,
  MERCY_ASSIST_POLICY_V1,
  PS2_CHAPTER_ATMOSPHERE_PRESETS,
  interpolateAtmospherePreset,
  evaluateHubNpcDialogue
} from './campaign_cartridge_abi_v1.js';
import {
  initRapier3D,
  resolveSweptCapsuleVoxels,
  raycastVoxelsDDA
} from './rapier3d_runtime.js';
import {
  createConsoleJuiceBus,
  createActionFrameWindow
} from './console_juice_bus.js';
import { createSpatialAudioBus } from './spatial_audio_bus.js';
import {
  HERO60_URLS,
  createSmartGlbTracker,
  createPs2PixelAtlas
} from './ps2_asset_loader.js';
import {
  applyEraPipeline,
  ERA_IDS,
  ERA_PROFILES,
  ACCESS_TIERS,
  ACCESS_BADGES
} from './era_pipeline_router.js';
import { createChronoFeelController, attachChronoFeelStageVisuals } from './chrono_feel_v1.js';
import { getChronoFeelSpec } from './feel/index.js';

const CX = VOXEL_ABI.CHUNK_X; // 16
const CY = VOXEL_ABI.CHUNK_Y; // 64
const CZ = VOXEL_ABI.CHUNK_Z; // 16
const CHUNK_VOL = CX * CY * CZ; // 16384
const STREAM_RADIUS = 2; // 5x5 = 25 active chunks (80x64x80 window)
const WORLD_SEED = 1337;
const SAVE_SLOT_ID = 'voxel_frontier_ps2';

const BLOCKS = VOXEL_ABI.BLOCKS;
const BIOMES = VOXEL_ABI.BIOMES;
const TOOLS = VOXEL_ABI.TOOLS;
const RECIPES = VOXEL_ABI.CRAFTING_RECIPES;
const BOSSES = VOXEL_ABI.SHRINE_BOSSES;

// Deterministic landmark coordinates for the 5 Biome Shrine Altars
const SHRINE_LOCATIONS = Object.freeze([
  { biomeIdx: 0, wx: 12, wz: -12, boss: BOSSES[0], biome: BIOMES[0] },
  { biomeIdx: 1, wx: 38, wz: -10, boss: BOSSES[1], biome: BIOMES[1] },
  { biomeIdx: 2, wx: 66, wz: -14, boss: BOSSES[2], biome: BIOMES[2] },
  { biomeIdx: 3, wx: 94, wz: -16, boss: BOSSES[3], biome: BIOMES[3] },
  { biomeIdx: 4, wx: 124, wz: -18, boss: BOSSES[4], biome: BIOMES[4] }
]);

// Hotbar slots (keys 1-6 & toolbar swatches)
const HOTBAR_SLOTS = Object.freeze([
  { id: 'pickaxe', label: '1:Pick', color: '#f59e0b', mode: 'tool' },
  { id: 'timber', label: '2:Timber', color: '#a16207', mode: 'place', blockId: 3, itemKey: 'timber' },
  { id: 'stone', label: '3:Stone', color: '#64748b', mode: 'place', blockId: 5, itemKey: 'stone' },
  { id: 'torch', label: '4:Torch', color: '#fde047', mode: 'place', blockId: 14, itemKey: 'torch' },
  { id: 'water', label: '5:Water', color: '#0ea5e9', mode: 'place', blockId: 13, itemKey: 'water_flask' },
  { id: 'blade', label: '6:Blade', color: '#38bdf8', mode: 'combat' }
]);

// ============================================================================
// 1. RLE CHUNK DELTA CODEC (Memory-Card Compact Serialization)
// ============================================================================

export function encodeChunkDeltaRLE(chunkDeltasMap) {
  const out = {};
  for (const [ckey, edits] of chunkDeltasMap.entries()) {
    if (!edits || edits.size === 0) continue;
    const sorted = Array.from(edits.entries()).sort((a, b) => a[0] - b[0]);
    const runs = [];
    let i = 0;
    while (i < sorted.length) {
      const startIdx = sorted[i][0];
      const blockId = sorted[i][1];
      let count = 1;
      while (
        i + count < sorted.length &&
        sorted[i + count][0] === startIdx + count &&
        sorted[i + count][1] === blockId
      ) {
        count++;
      }
      runs.push(count > 1 ? [startIdx, blockId, count] : [startIdx, blockId]);
      i += count;
    }
    out[ckey] = runs;
  }
  return out;
}

export function decodeChunkDeltaRLE(encoded) {
  const map = new Map();
  if (!encoded || typeof encoded !== 'object') return map;
  for (const ckey of Object.keys(encoded)) {
    const runs = encoded[ckey];
    if (!Array.isArray(runs)) continue;
    const edits = new Map();
    for (let i = 0; i < runs.length; i++) {
      const r = runs[i];
      if (!Array.isArray(r) || r.length < 2) continue;
      const start = r[0] | 0;
      const bid = r[1] & 255;
      const cnt = r.length >= 3 ? Math.max(1, r[2] | 0) : 1;
      for (let k = 0; k < cnt; k++) {
        const idx = start + k;
        if (idx >= 0 && idx < CHUNK_VOL) edits.set(idx, bid);
      }
    }
    if (edits.size > 0) map.set(ckey, edits);
  }
  return map;
}

// ============================================================================
// 2. 64-BIT BINARY GREEDY MESHER & DUAL-QUEUE BFS LIGHTING (BLOB WORKER + SYNC)
// ============================================================================

function buildBlockMetaTables() {
  const colors = [];
  const emissive = [];
  const opaque = [];
  for (let i = 0; i < 16; i++) {
    const b = BLOCKS[i];
    if (!b) {
      colors.push([0, 0, 0]);
      emissive.push(0);
      opaque.push(0);
      continue;
    }
    const hex = parseInt(b.color.replace('#', ''), 16);
    colors.push([((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255]);
    emissive.push(b.emissive | 0);
    opaque.push(b.solid && !b.transparent ? 1 : 0);
  }
  return { colors, emissive, opaque, aoLut: Array.from(VOXEL_ABI.AO_LUT) };
}

/**
 * Shared pure-JS 64-bit Binary Greedy Mesher + Dual-Queue BFS Lighting core.
 * Serialized into an inline Blob WebWorker and also usable directly as sync fallback.
 */
function meshChunkCore(payload, tables, scratch) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const blocks = payload.blocks;
  const removedLights = payload.removedLights || null;
  const CX_L = 16;
  const CY_L = 64;
  const CZ_L = 16;
  const VOL = 16384;
  const COLORS = tables.colors;
  const EMISSIVE = tables.emissive;
  const OPAQUE = tables.opaque;
  const AO_LUT = tables.aoLut;

  // Reuse pre-allocated scratch buffers (zero GC pressure per chunk rebuild)
  const colOpaque = scratch.colOpaque;
  const lightMap = scratch.lightMap;
  const qA = scratch.qA;
  const qB = scratch.qB;
  const qVal = scratch.qVal;
  const sliceH = scratch.sliceH;
  const sliceV = scratch.sliceV;
  const wSlice = scratch.wSlice;
  const visPosYLo = scratch.visPosYLo;
  const visPosYHi = scratch.visPosYHi;
  const visNegYLo = scratch.visNegYLo;
  const visNegYHi = scratch.visNegYHi;
  lightMap.fill(0);

  // 1. Build 64-bit BigInt column occupancy masks (256 columns, 32-bit inner loop -> 1 BigInt/col)
  for (let z = 0; z < CZ_L; z++) {
    for (let x = 0; x < CX_L; x++) {
      let lo = 0;
      let hi = 0;
      const base = (z << 4) | x;
      for (let y = 0; y < 32; y++) {
        if (OPAQUE[blocks[(y << 8) | base]]) lo |= (1 << y);
      }
      for (let y = 32; y < CY_L; y++) {
        if (OPAQUE[blocks[(y << 8) | base]]) hi |= (1 << (y - 32));
      }
      colOpaque[base] = (BigInt(hi >>> 0) << 32n) | BigInt(lo >>> 0);
    }
  }

  // 2a. Vertical sunlight raycast (15 down through air, -2 through water)
  let skyHead = 0;
  let skyTail = 0;
  for (let z = 0; z < CZ_L; z++) {
    for (let x = 0; x < CX_L; x++) {
      let sun = 15;
      const xz = (z << 4) | x;
      for (let y = CY_L - 1; y >= 0; y--) {
        const idx = (y << 8) | xz;
        const bid = blocks[idx];
        if (OPAQUE[bid]) {
          break;
        }
        if (bid === 13) sun = sun > 2 ? sun - 2 : 0;
        lightMap[idx] = (sun << 4);
      }
    }
  }
  // Only seed sunlight BFS at horizontal shadow boundaries (caves/overhangs) for < 1.5 ms rebuilds
  for (let y = 0; y < CY_L; y++) {
    const yOff = y << 8;
    for (let z = 0; z < CZ_L; z++) {
      const yzOff = yOff | (z << 4);
      for (let x = 0; x < CX_L; x++) {
        const idx = yzOff | x;
        const s = lightMap[idx] >> 4;
        if (s <= 1) continue;
        const ns = s - 1;
        if (
          (x < 15 && !OPAQUE[blocks[idx + 1]] && (lightMap[idx + 1] >> 4) < ns) ||
          (x > 0 && !OPAQUE[blocks[idx - 1]] && (lightMap[idx - 1] >> 4) < ns) ||
          (z < 15 && !OPAQUE[blocks[idx + 16]] && (lightMap[idx + 16] >> 4) < ns) ||
          (z > 0 && !OPAQUE[blocks[idx - 16]] && (lightMap[idx - 16] >> 4) < ns)
        ) {
          if (skyTail < 32760) qA[skyTail++] = idx;
        }
      }
    }
  }

  const DIRS = [1, -1, 16, -16, 256, -256];
  while (skyHead < skyTail) {
    const idx = qA[skyHead++];
    const x = idx & 15;
    const z = (idx >> 4) & 15;
    const y = idx >> 8;
    const s = lightMap[idx] >> 4;
    if (s <= 1) continue;
    const ns = s - 1;

    if (x < 15) {
      const ni = idx + 1;
      if (!OPAQUE[blocks[ni]] && (lightMap[ni] >> 4) < ns) {
        lightMap[ni] = (ns << 4) | (lightMap[ni] & 15);
        if (skyTail < 32760) qA[skyTail++] = ni;
      }
    }
    if (x > 0) {
      const ni = idx - 1;
      if (!OPAQUE[blocks[ni]] && (lightMap[ni] >> 4) < ns) {
        lightMap[ni] = (ns << 4) | (lightMap[ni] & 15);
        if (skyTail < 32760) qA[skyTail++] = ni;
      }
    }
    if (z < 15) {
      const ni = idx + 16;
      if (!OPAQUE[blocks[ni]] && (lightMap[ni] >> 4) < ns) {
        lightMap[ni] = (ns << 4) | (lightMap[ni] & 15);
        if (skyTail < 32760) qA[skyTail++] = ni;
      }
    }
    if (z > 0) {
      const ni = idx - 16;
      if (!OPAQUE[blocks[ni]] && (lightMap[ni] >> 4) < ns) {
        lightMap[ni] = (ns << 4) | (lightMap[ni] & 15);
        if (skyTail < 32760) qA[skyTail++] = ni;
      }
    }
    if (y < CY_L - 1) {
      const ni = idx + 256;
      if (!OPAQUE[blocks[ni]] && (lightMap[ni] >> 4) < ns) {
        lightMap[ni] = (ns << 4) | (lightMap[ni] & 15);
        if (skyTail < 32760) qA[skyTail++] = ni;
      }
    }
    if (y > 0) {
      const ni = idx - 256;
      if (!OPAQUE[blocks[ni]] && (lightMap[ni] >> 4) < ns) {
        lightMap[ni] = (ns << 4) | (lightMap[ni] & 15);
        if (skyTail < 32760) qA[skyTail++] = ni;
      }
    }
  }

  // 2b. Emissive / Torch Dual-Queue BFS (Removal Queue -> Addition Queue)
  let addHead = 0;
  let addTail = 0;

  // Seed all emissive sources in chunk
  for (let i = 0; i < VOL; i++) {
    const em = EMISSIVE[blocks[i]];
    if (em > 0) {
      lightMap[i] = (lightMap[i] & 0xf0) | em;
      if (addTail < 32760) qA[addTail++] = i;
    }
  }

  // Optional removal-queue pass when a torch/emissive block was broken
  if (removedLights && removedLights.length > 0) {
    let remHead = 0;
    let remTail = 0;
    for (let r = 0; r < removedLights.length; r += 2) {
      const rIdx = removedLights[r];
      const oldLvl = removedLights[r + 1];
      if (rIdx >= 0 && rIdx < VOL && remTail < 32760) {
        lightMap[rIdx] &= 0xf0;
        qB[remTail] = rIdx;
        qVal[remTail] = oldLvl;
        remTail++;
      }
    }
    while (remHead < remTail) {
      const idx = qB[remHead];
      const oldLvl = qVal[remHead++];
      const x = idx & 15;
      const z = (idx >> 4) & 15;
      const y = idx >> 8;
      for (let d = 0; d < 6; d++) {
        if ((d === 0 && x === 15) || (d === 1 && x === 0)) continue;
        if ((d === 2 && z === 15) || (d === 3 && z === 0)) continue;
        if ((d === 4 && y === CY_L - 1) || (d === 5 && y === 0)) continue;
        const ni = idx + DIRS[d];
        const nl = lightMap[ni] & 15;
        if (nl > 0 && nl < oldLvl) {
          lightMap[ni] &= 0xf0;
          if (remTail < 32760) {
            qB[remTail] = ni;
            qVal[remTail] = nl;
            remTail++;
          }
        } else if (nl >= oldLvl && addTail < 32760) {
          qA[addTail++] = ni;
        }
      }
    }
  }

  // Flood-fill emissive addition BFS (15-level torch/ore/altar light)
  while (addHead < addTail) {
    const idx = qA[addHead++];
    const x = idx & 15;
    const z = (idx >> 4) & 15;
    const y = idx >> 8;
    const bl = lightMap[idx] & 15;
    if (bl <= 1) continue;
    const nbl = bl - 1;
    for (let d = 0; d < 6; d++) {
      if ((d === 0 && x === 15) || (d === 1 && x === 0)) continue;
      if ((d === 2 && z === 15) || (d === 3 && z === 0)) continue;
      if ((d === 4 && y === CY_L - 1) || (d === 5 && y === 0)) continue;
      const ni = idx + DIRS[d];
      if (!OPAQUE[blocks[ni]] && (lightMap[ni] & 15) < nbl) {
        lightMap[ni] = (lightMap[ni] & 0xf0) | nbl;
        if (addTail < 32760) qA[addTail++] = ni;
      }
    }
  }

  // Helpers for AO & Light lookup
  const isOpaqueAt = (x, y, z) => {
    if (x < 0 || x >= CX_L || y < 0 || y >= CY_L || z < 0 || z >= CZ_L) return 0;
    return OPAQUE[blocks[(y << 8) | (z << 4) | x]];
  };

  const sampleLightAt = (x, y, z) => {
    if (y >= CY_L) return 0xf0;
    if (x < 0 || x >= CX_L || y < 0 || z < 0 || z >= CZ_L) return 0xd0;
    return lightMap[(y << 8) | (z << 4) | x];
  };

  const calcAO = (s1, s2, c) => (s1 && s2 ? 0 : 3 - (s1 + s2 + c));

  // Output dynamic buffers (compact typed arrays built at end for Transferable)
  const pos = [];
  const norm = [];
  const uv = [];
  const col = [];
  const lights = [];
  const indices = [];
  let vertCount = 0;

  const FACE_SHADE = [1.0, 0.62, 0.86, 0.82, 0.90, 0.78]; // +Y, -Y, +X, -X, +Z, -Z

  function emitQuad(
    faceIdx, bid, lightByte,
    ao00, ao10, ao11, ao01,
    p0, p1, p2, p3,
    nx, ny, nz,
    uW, vH,
    flipOrder
  ) {
    const baseCol = COLORS[bid] || [0.7, 0.7, 0.7];
    const shade = FACE_SHADE[faceIdx];
    const skyNorm = (lightByte >> 4) / 15;
    const blkNorm = Math.max((lightByte & 15) / 15, EMISSIVE[bid] / 15);
    // Static fallback brightness baked into RGB; dynamic day/night uSunLevel modulates via aVoxelLight
    const staticL = Math.max(0.24, Math.max(skyNorm * 0.92, blkNorm));
    const warmR = blkNorm * blkNorm * 0.24;
    const warmG = blkNorm * blkNorm * 0.14;
    const warmB = blkNorm * blkNorm * 0.04;

    // Order vertices in CCW order:
    // flipOrder=false -> [p0(00), p1(10), p2(11), p3(01)]
    // flipOrder=true  -> [p0(00), p3(01), p2(11), p1(10)]
    const verts = flipOrder ? [p0, p3, p2, p1] : [p0, p1, p2, p3];
    const aos = flipOrder ? [ao00, ao01, ao11, ao10] : [ao00, ao10, ao11, ao01];
    const uvs = flipOrder
      ? [[0, 0], [0, vH], [uW, vH], [uW, 0]]
      : [[0, 0], [uW, 0], [uW, vH], [0, vH]];

    const baseV = vertCount;
    for (let k = 0; k < 4; k++) {
      const p = verts[k];
      const aoMul = AO_LUT[aos[k]];
      pos.push(p[0], p[1], p[2]);
      norm.push(nx, ny, nz);
      uv.push(uvs[k][0], uvs[k][1]);
      const m = shade * aoMul * staticL;
      col.push(
        Math.min(1, baseCol[0] * m + warmR * aoMul),
        Math.min(1, baseCol[1] * m + warmG * aoMul),
        Math.min(1, baseCol[2] * m + warmB * aoMul)
      );
      lights.push(skyNorm, blkNorm);
    }
    vertCount += 4;

    // Quad diagonal flip to eliminate AO anisotropy artifacts!
    // Vertex 0 is ao00, vertex 2 is ao11; vertices 1 & 3 are ao01/ao10.
    if (ao00 + ao11 < ao01 + ao10) {
      indices.push(baseV + 1, baseV + 2, baseV + 3, baseV + 1, baseV + 3, baseV);
    } else {
      indices.push(baseV, baseV + 1, baseV + 2, baseV, baseV + 2, baseV + 3);
    }
  }

  // 3. Binary Face Culling via 64-Bit BigInt Occupancy Masks + Greedy Merging (6 axes)
  // Helper: pack slice cell key (0 = empty)
  const packKey = (bid, ao00, ao10, ao11, ao01, lightByte) => {
    const lq = ((lightByte >> 5) << 3) | ((lightByte & 15) >> 1); // quantized 6-bit light
    return (
      bid |
      (ao00 << 5) |
      (ao10 << 7) |
      (ao11 << 9) |
      (ao01 << 11) |
      (lq << 13) |
      (lightByte << 20)
    );
  };

  // 3a. +Y and -Y faces (16x16 horizontal slices along y = 0..63 via 64-bit BigInt masks)
  for (let i = 0; i < 256; i++) {
    const c = colOpaque[i];
    const pyMask = c & ~(c >> 1n);
    const nyMask = c & ~((c << 1n) | 1n);
    visPosYLo[i] = Number(pyMask & 0xffffffffn);
    visPosYHi[i] = Number((pyMask >> 32n) & 0xffffffffn);
    visNegYLo[i] = Number(nyMask & 0xffffffffn);
    visNegYHi[i] = Number((nyMask >> 32n) & 0xffffffffn);
  }

  for (let y = 0; y < CY_L; y++) {
    const isHi = y >= 32;
    const yBit32 = 1 << (y & 31);
    const pyArr = isHi ? visPosYHi : visPosYLo;
    const nyArr = isHi ? visNegYHi : visNegYLo;

    // +Y Top Faces
    let hasAny = false;
    for (let z = 0; z < CZ_L; z++) {
      for (let x = 0; x < CX_L; x++) {
        const sIdx = (z << 4) | x;
        if ((pyArr[sIdx] & yBit32) !== 0) {
          const bid = blocks[(y << 8) | sIdx];
          const fy = y + 1;
          const xm = isOpaqueAt(x - 1, fy, z);
          const xp = isOpaqueAt(x + 1, fy, z);
          const zm = isOpaqueAt(x, fy, z - 1);
          const zp = isOpaqueAt(x, fy, z + 1);
          const ao00 = calcAO(xm, zm, isOpaqueAt(x - 1, fy, z - 1));
          const ao10 = calcAO(xp, zm, isOpaqueAt(x + 1, fy, z - 1));
          const ao11 = calcAO(xp, zp, isOpaqueAt(x + 1, fy, z + 1));
          const ao01 = calcAO(xm, zp, isOpaqueAt(x - 1, fy, z + 1));
          sliceH[sIdx] = packKey(bid, ao00, ao10, ao11, ao01, sampleLightAt(x, fy, z));
          hasAny = true;
        } else {
          sliceH[sIdx] = 0;
        }
      }
    }
    if (hasAny) {
      for (let v = 0; v < 16; v++) {
        for (let u = 0; u < 16; u++) {
          const k = sliceH[(v << 4) | u];
          if (k === 0) continue;
          let w = 1;
          while (u + w < 16 && sliceH[(v << 4) | (u + w)] === k) w++;
          let h = 1;
          outerPY: while (v + h < 16) {
            const row = (v + h) << 4;
            for (let dx = 0; dx < w; dx++) {
              if (sliceH[row | (u + dx)] !== k) break outerPY;
            }
            h++;
          }
          for (let dz = 0; dz < h; dz++) {
            const row = (v + dz) << 4;
            for (let dx = 0; dx < w; dx++) sliceH[row | (u + dx)] = 0;
          }
          const py = y + 1;
          emitQuad(
            0, k & 31, (k >>> 20) & 255,
            (k >> 5) & 3, (k >> 7) & 3, (k >> 9) & 3, (k >> 11) & 3,
            [u, py, v], [u + w, py, v], [u + w, py, v + h], [u, py, v + h],
            0, 1, 0, w, h, true
          );
        }
      }
    }

    // -Y Bottom Faces (skip y=0 void floor)
    if (y > 0) {
      let hasNeg = false;
      for (let z = 0; z < CZ_L; z++) {
        for (let x = 0; x < CX_L; x++) {
          const sIdx = (z << 4) | x;
          if ((nyArr[sIdx] & yBit32) !== 0) {
            const bid = blocks[(y << 8) | sIdx];
            const fy = y - 1;
            const xm = isOpaqueAt(x - 1, fy, z);
            const xp = isOpaqueAt(x + 1, fy, z);
            const zm = isOpaqueAt(x, fy, z - 1);
            const zp = isOpaqueAt(x, fy, z + 1);
            const ao00 = calcAO(xm, zm, isOpaqueAt(x - 1, fy, z - 1));
            const ao10 = calcAO(xp, zm, isOpaqueAt(x + 1, fy, z - 1));
            const ao11 = calcAO(xp, zp, isOpaqueAt(x + 1, fy, z + 1));
            const ao01 = calcAO(xm, zp, isOpaqueAt(x - 1, fy, z + 1));
            sliceH[sIdx] = packKey(bid, ao00, ao10, ao11, ao01, sampleLightAt(x, fy, z));
            hasNeg = true;
          } else {
            sliceH[sIdx] = 0;
          }
        }
      }
      if (hasNeg) {
        for (let v = 0; v < 16; v++) {
          for (let u = 0; u < 16; u++) {
            const k = sliceH[(v << 4) | u];
            if (k === 0) continue;
            let w = 1;
            while (u + w < 16 && sliceH[(v << 4) | (u + w)] === k) w++;
            let h = 1;
            outerNY: while (v + h < 16) {
              const row = (v + h) << 4;
              for (let dx = 0; dx < w; dx++) {
                if (sliceH[row | (u + dx)] !== k) break outerNY;
              }
              h++;
            }
            for (let dz = 0; dz < h; dz++) {
              const row = (v + dz) << 4;
              for (let dx = 0; dx < w; dx++) sliceH[row | (u + dx)] = 0;
            }
            emitQuad(
              1, k & 31, (k >>> 20) & 255,
              (k >> 5) & 3, (k >> 7) & 3, (k >> 9) & 3, (k >> 11) & 3,
              [u, y, v], [u + w, y, v], [u + w, y, v + h], [u, y, v + h],
              0, -1, 0, w, h, false
            );
          }
        }
      }
    }
  }

  // 3b. +X and -X vertical slices (u = z in 0..15, v = y in 0..63 -> 16*64 = 1024 cells)
  for (let x = 0; x < CX_L; x++) {
    for (let dir = 0; dir < 2; dir++) {
      const isPos = dir === 0;
      const fx = isPos ? x + 1 : x - 1;
      const px = isPos ? x + 1 : x;
      let hasAny = false;
      sliceV.fill(0);

      for (let z = 0; z < CZ_L; z++) {
        const curCol = colOpaque[(z << 4) | x];
        const nbCol = (fx >= 0 && fx < CX_L) ? colOpaque[(z << 4) | fx] : 0n;
        const vis = curCol & ~nbCol;
        if (vis === 0n) continue;
        let lo = Number(vis & 0xffffffffn) | 0;
        let hi = Number((vis >> 32n) & 0xffffffffn) | 0;
        for (let half = 0; half < 2; half++) {
          let bits = half === 0 ? lo : hi;
          const yBase = half === 0 ? 0 : 32;
          while (bits !== 0) {
            const lsb = bits & -bits;
            const y = yBase + (31 - Math.clz32(lsb));
            bits ^= lsb;
            const bid = blocks[(y << 8) | (z << 4) | x];
            const zm = isOpaqueAt(fx, y, z - 1);
            const zp = isOpaqueAt(fx, y, z + 1);
            const ym = isOpaqueAt(fx, y - 1, z);
            const yp = isOpaqueAt(fx, y + 1, z);
            const ao00 = calcAO(zm, ym, isOpaqueAt(fx, y - 1, z - 1));
            const ao10 = calcAO(zp, ym, isOpaqueAt(fx, y - 1, z + 1));
            const ao11 = calcAO(zp, yp, isOpaqueAt(fx, y + 1, z + 1));
            const ao01 = calcAO(zm, yp, isOpaqueAt(fx, y + 1, z - 1));
            sliceV[(y << 4) | z] = packKey(bid, ao00, ao10, ao11, ao01, sampleLightAt(fx, y, z));
            hasAny = true;
          }
        }
      }

      if (!hasAny) continue;
      for (let v = 0; v < CY_L; v++) {
        for (let u = 0; u < 16; u++) {
          const k = sliceV[(v << 4) | u];
          if (k === 0) continue;
          let w = 1;
          while (u + w < 16 && sliceV[(v << 4) | (u + w)] === k) w++;
          let h = 1;
          outerX: while (v + h < CY_L) {
            const row = (v + h) << 4;
            for (let du = 0; du < w; du++) {
              if (sliceV[row | (u + du)] !== k) break outerX;
            }
            h++;
          }
          for (let dv = 0; dv < h; dv++) {
            const row = (v + dv) << 4;
            for (let du = 0; du < w; du++) sliceV[row | (u + du)] = 0;
          }
          emitQuad(
            isPos ? 2 : 3, k & 31, (k >>> 20) & 255,
            (k >> 5) & 3, (k >> 7) & 3, (k >> 9) & 3, (k >> 11) & 3,
            [px, v, u], [px, v, u + w], [px, v + h, u + w], [px, v + h, u],
            isPos ? 1 : -1, 0, 0, w, h, isPos
          );
        }
      }
    }
  }

  // 3c. +Z and -Z vertical slices (u = x in 0..15, v = y in 0..63)
  for (let z = 0; z < CZ_L; z++) {
    for (let dir = 0; dir < 2; dir++) {
      const isPos = dir === 0;
      const fz = isPos ? z + 1 : z - 1;
      const pz = isPos ? z + 1 : z;
      let hasAny = false;
      sliceV.fill(0);

      for (let x = 0; x < CX_L; x++) {
        const curCol = colOpaque[(z << 4) | x];
        const nbCol = (fz >= 0 && fz < CZ_L) ? colOpaque[(fz << 4) | x] : 0n;
        const vis = curCol & ~nbCol;
        if (vis === 0n) continue;
        let lo = Number(vis & 0xffffffffn) | 0;
        let hi = Number((vis >> 32n) & 0xffffffffn) | 0;
        for (let half = 0; half < 2; half++) {
          let bits = half === 0 ? lo : hi;
          const yBase = half === 0 ? 0 : 32;
          while (bits !== 0) {
            const lsb = bits & -bits;
            const y = yBase + (31 - Math.clz32(lsb));
            bits ^= lsb;
            const bid = blocks[(y << 8) | (z << 4) | x];
            const xm = isOpaqueAt(x - 1, y, fz);
            const xp = isOpaqueAt(x + 1, y, fz);
            const ym = isOpaqueAt(x, y - 1, fz);
            const yp = isOpaqueAt(x, y + 1, fz);
            const ao00 = calcAO(xm, ym, isOpaqueAt(x - 1, y - 1, fz));
            const ao10 = calcAO(xp, ym, isOpaqueAt(x + 1, y - 1, fz));
            const ao11 = calcAO(xp, yp, isOpaqueAt(x + 1, y + 1, fz));
            const ao01 = calcAO(xm, yp, isOpaqueAt(x - 1, y + 1, fz));
            sliceV[(y << 4) | x] = packKey(bid, ao00, ao10, ao11, ao01, sampleLightAt(x, y, fz));
            hasAny = true;
          }
        }
      }

      if (!hasAny) continue;
      for (let v = 0; v < CY_L; v++) {
        for (let u = 0; u < 16; u++) {
          const k = sliceV[(v << 4) | u];
          if (k === 0) continue;
          let w = 1;
          while (u + w < 16 && sliceV[(v << 4) | (u + w)] === k) w++;
          let h = 1;
          outerZ: while (v + h < CY_L) {
            const row = (v + h) << 4;
            for (let du = 0; du < w; du++) {
              if (sliceV[row | (u + du)] !== k) break outerZ;
            }
            h++;
          }
          for (let dv = 0; dv < h; dv++) {
            const row = (v + dv) << 4;
            for (let du = 0; du < w; du++) sliceV[row | (u + du)] = 0;
          }
          emitQuad(
            isPos ? 4 : 5, k & 31, (k >>> 20) & 255,
            (k >> 5) & 3, (k >> 7) & 3, (k >> 9) & 3, (k >> 11) & 3,
            [u, v, pz], [u + w, v, pz], [u + w, v + h, pz], [u, v + h, pz],
            0, 0, isPos ? 1 : -1, w, h, !isPos
          );
        }
      }
    }
  }

  // 4. Greedy Water Surface Pass (id === 13)
  const wPos = [];
  const wNorm = [];
  const wUv = [];
  const wIdx = [];
  let wVerts = 0;

  for (let y = 0; y < CY_L - 1; y++) {
    let anyW = false;
    for (let z = 0; z < CZ_L; z++) {
      for (let x = 0; x < CX_L; x++) {
        const sIdx = (z << 4) | x;
        const bid = blocks[(y << 8) | sIdx];
        const above = blocks[((y + 1) << 8) | sIdx];
        if (bid === 13 && above !== 13 && !OPAQUE[above]) {
          wSlice[sIdx] = 1;
          anyW = true;
        } else {
          wSlice[sIdx] = 0;
        }
      }
    }
    if (!anyW) continue;
    const py = y + 0.86;
    for (let v = 0; v < 16; v++) {
      for (let u = 0; u < 16; u++) {
        if (!wSlice[(v << 4) | u]) continue;
        let w = 1;
        while (u + w < 16 && wSlice[(v << 4) | (u + w)]) w++;
        let h = 1;
        outerW: while (v + h < 16) {
          const row = (v + h) << 4;
          for (let dx = 0; dx < w; dx++) {
            if (!wSlice[row | (u + dx)]) break outerW;
          }
          h++;
        }
        for (let dz = 0; dz < h; dz++) {
          const row = (v + dz) << 4;
          for (let dx = 0; dx < w; dx++) wSlice[row | (u + dx)] = 0;
        }
        const bv = wVerts;
        wPos.push(u, py, v, u, py, v + h, u + w, py, v + h, u + w, py, v);
        wNorm.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0);
        wUv.push(0, 0, 0, h, w, h, w, 0);
        wIdx.push(bv, bv + 1, bv + 2, bv, bv + 2, bv + 3);
        wVerts += 4;
      }
    }
  }

  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  return {
    key: payload.key,
    seq: payload.seq,
    positions: new Float32Array(pos),
    normals: new Float32Array(norm),
    uvs: new Float32Array(uv),
    colors: new Float32Array(col),
    lights: new Float32Array(lights),
    indices: new Uint32Array(indices),
    waterPositions: new Float32Array(wPos),
    waterNormals: new Float32Array(wNorm),
    waterUvs: new Float32Array(wUv),
    waterIndices: new Uint32Array(wIdx),
    buildMs: Math.max(0.05, t1 - t0)
  };
}

function createMesherScratch() {
  return {
    colOpaque: new Array(256).fill(0n),
    lightMap: new Uint8Array(16384),
    qA: new Int32Array(32768),
    qB: new Int32Array(32768),
    qVal: new Uint8Array(32768),
    sliceH: new Int32Array(256),
    sliceV: new Int32Array(1024),
    wSlice: new Uint8Array(256),
    visPosYLo: new Uint32Array(256),
    visPosYHi: new Uint32Array(256),
    visNegYLo: new Uint32Array(256),
    visNegYHi: new Uint32Array(256)
  };
}

export function createGreedyMeshWorker() {
  const tables = buildBlockMetaTables();
  const syncScratch = createMesherScratch();
  let worker = null;
  let blobUrl = null;
  let mode = 'sync_fallback';
  let onResultCb = null;

  if (
    typeof Worker === 'function' &&
    typeof Blob === 'function' &&
    typeof URL !== 'undefined' &&
    typeof URL.createObjectURL === 'function'
  ) {
    try {
      const workerSrc = `
        const TABLES = ${JSON.stringify(tables)};
        const createMesherScratch = ${createMesherScratch.toString()};
        const SCRATCH = createMesherScratch();
        const meshChunkCore = ${meshChunkCore.toString()};
        self.onmessage = function(ev) {
          const res = meshChunkCore(ev.data, TABLES, SCRATCH);
          const transfers = [
            res.positions.buffer,
            res.normals.buffer,
            res.uvs.buffer,
            res.colors.buffer,
            res.lights.buffer,
            res.indices.buffer,
            res.waterPositions.buffer,
            res.waterNormals.buffer,
            res.waterUvs.buffer,
            res.waterIndices.buffer
          ];
          self.postMessage(res, transfers);
        };
      `;
      const blob = new Blob([workerSrc], { type: 'application/javascript' });
      blobUrl = URL.createObjectURL(blob);
      worker = new Worker(blobUrl);
      mode = 'blob_webworker';
      worker.onmessage = (ev) => {
        if (onResultCb) onResultCb(ev.data);
      };
      worker.onerror = () => {
        // Gracefully degrade to sync fallback if worker fails at runtime
        try { worker.terminate(); } catch (_e) {}
        worker = null;
        mode = 'sync_fallback';
      };
    } catch (_err) {
      worker = null;
      mode = 'sync_fallback';
    }
  }

  return {
    get mode() {
      return mode;
    },
    setOnResult(cb) {
      onResultCb = cb;
    },
    meshChunk(key, seq, blocksCopy, removedLights = null) {
      if (worker) {
        const copy = new Uint8Array(blocksCopy);
        worker.postMessage({ key, seq, blocks: copy, removedLights }, [copy.buffer]);
      } else {
        const res = meshChunkCore({ key, seq, blocks: blocksCopy, removedLights }, tables, syncScratch);
        if (onResultCb) onResultCb(res);
      }
    },
    dispose() {
      onResultCb = null;
      if (worker) {
        try { worker.terminate(); } catch (_e) {}
        worker = null;
      }
      if (blobUrl && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
        try { URL.revokeObjectURL(blobUrl); } catch (_e) {}
        blobUrl = null;
      }
    }
  };
}

// ============================================================================
// 3. PIXEL-SNAPPED PS2 TEXTURES & DIEGETIC WORLD-SPACE GLYPHS
// ============================================================================

function createPixelSnappedVoxelTexture() {
  const size = 16;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const border = x === 0 || y === 0 || x === size - 1 || y === size - 1;
      const hash = ((x * 73856093) ^ (y * 19349663)) & 255;
      const grain = ((hash % 17) - 8) * 1.6;
      const base = border ? 228 : 246;
      const v = clamp(Math.round(base + grain), 196, 255);
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.generateMipmaps = false;
  if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createGlyphTexture(symbol, bgHex, fgHex) {
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const g = c.getContext('2d');
    if (g) {
      g.clearRect(0, 0, 64, 64);
      g.fillStyle = bgHex;
      g.beginPath();
      g.arc(32, 32, 26, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#ffffff';
      g.lineWidth = 3;
      g.stroke();
      g.fillStyle = fgHex;
      g.font = 'bold 28px monospace';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(symbol, 32, 34);
      const tex = new THREE.CanvasTexture(c);
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.generateMipmaps = false;
      if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }
  }
  // Headless fallback DataTexture
  const data = new Uint8Array(16 * 16 * 4);
  data.fill(255);
  const tex = new THREE.DataTexture(data, 16, 16, THREE.RGBAFormat);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

// ============================================================================
// 4. DETERMINISTIC CHUNK GENERATION (5 BIOMES, CAVES, ORES, TREES, SHRINES)
// ============================================================================

function chunkKey(cx, cz) {
  return `${cx},${cz}`;
}

function blockIdx(x, y, z) {
  return (y << 8) | (z << 4) | x;
}

function hash3(x, y, z) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function generateChunkBlocks(cx, cz, deltaEdits) {
  const blocks = new Uint8Array(CHUNK_VOL);
  const wx0 = cx * CX;
  const wz0 = cz * CZ;
  const heights = new Uint8Array(256);

  for (let lz = 0; lz < CZ; lz++) {
    const wz = wz0 + lz;
    for (let lx = 0; lx < CX; lx++) {
      const wx = wx0 + lx;
      const biomeIdx = sampleVoxelBiomeIndex(wx, wz);
      const biome = BIOMES[biomeIdx];
      let surfH = sampleVoxelTerrainHeight(wx, wz, WORLD_SEED);

      // Keep spawn village clearing gently graded for Stage-1 sightline
      if (Math.hypot(wx, wz) < 8) {
        surfH = Math.max(VOXEL_ABI.SEA_LEVEL + 3, 22);
      }
      // Keep Shrine Altar platforms flat
      for (let s = 0; s < SHRINE_LOCATIONS.length; s++) {
        const sh = SHRINE_LOCATIONS[s];
        if (Math.abs(wx - sh.wx) <= 3 && Math.abs(wz - sh.wz) <= 3) {
          surfH = Math.max(VOXEL_ABI.SEA_LEVEL + 2, sampleVoxelTerrainHeight(sh.wx, sh.wz, WORLD_SEED));
        }
      }

      heights[(lz << 4) | lx] = surfH;

      for (let y = 0; y <= surfH; y++) {
        if (y === 0) {
          blocks[blockIdx(lx, y, lz)] = 11; // bedrock obsidian floor
          continue;
        }
        if (isVoxelCaveAir(wx, y, wz, surfH, WORLD_SEED)) {
          // Cave floor glow moss in Bioluminescent Grotto
          if (biomeIdx === 3 && y > 3 && !isVoxelCaveAir(wx, y - 1, wz, surfH, WORLD_SEED)) {
            blocks[blockIdx(lx, y - 1, lz)] = 10;
          }
          continue;
        }

        let bid = 5; // stone default
        if (y === surfH) {
          bid = biome.surfaceBlock;
        } else if (y >= surfH - 2) {
          bid = biome.subBlock;
        } else {
          // Deterministic ore veins stratified by biome & depth
          const r = hash3(wx, y, wz);
          if (biomeIdx === 4 && r < 0.095) bid = 12; // star_ore
          else if (biomeIdx === 4 && r < 0.24) bid = 11; // obsidian
          else if (biomeIdx === 3 && r < 0.11) bid = 10; // bio_moss
          else if (biomeIdx === 2 && r < 0.095) bid = 9; // frost_crystal
          else if ((biomeIdx >= 2 || y < 14) && r < 0.075) bid = 8; // iron_ore
          else if ((biomeIdx >= 1 || y < 16) && r < 0.105) bid = 7; // copper_ore
          else if (r < 0.085) bid = 6; // amber_ore
        }
        blocks[blockIdx(lx, y, lz)] = bid;
      }

      // Fill water basins up to SEA_LEVEL
      if (surfH < VOXEL_ABI.SEA_LEVEL) {
        for (let y = surfH + 1; y <= VOXEL_ABI.SEA_LEVEL; y++) {
          blocks[blockIdx(lx, y, lz)] = 13;
        }
      }
    }
  }

  // Deterministic trees / biome formations (staying 2 blocks inside chunk for clean canopy)
  for (let lz = 2; lz < CZ - 2; lz++) {
    const wz = wz0 + lz;
    for (let lx = 2; lx < CX - 2; lx++) {
      const wx = wx0 + lx;
      if (Math.hypot(wx, wz) < 6) continue; // keep spawn pad clear
      const sh = heights[(lz << 4) | lx];
      if (sh <= VOXEL_ABI.SEA_LEVEL) continue;
      const biomeIdx = sampleVoxelBiomeIndex(wx, wz);

      // Avoid covering shrine platforms
      let nearShrine = false;
      for (let s = 0; s < SHRINE_LOCATIONS.length; s++) {
        if (Math.hypot(wx - SHRINE_LOCATIONS[s].wx, wz - SHRINE_LOCATIONS[s].wz) < 5.5) {
          nearShrine = true;
          break;
        }
      }
      if (nearShrine) continue;

      const r = hash3(wx, 17, wz);
      if ((biomeIdx === 0 && r < 0.036) || (biomeIdx === 2 && r < 0.022)) {
        const trunkH = biomeIdx === 2 ? 5 : 4;
        for (let ty = 1; ty <= trunkH && sh + ty < CY - 2; ty++) {
          blocks[blockIdx(lx, sh + ty, lz)] = 3; // timber
        }
        const leafId = biomeIdx === 2 ? 9 : 4;
        for (let dy = trunkH - 1; dy <= trunkH + 1; dy++) {
          const rad = dy === trunkH + 1 ? 1 : 2;
          for (let dz = -rad; dz <= rad; dz++) {
            for (let dx = -rad; dx <= rad; dx++) {
              if (Math.abs(dx) === rad && Math.abs(dz) === rad && dy === trunkH + 1) continue;
              const tx = lx + dx;
              const ty = sh + dy;
              const tz = lz + dz;
              if (tx >= 0 && tx < CX && tz >= 0 && tz < CZ && ty < CY - 1) {
                const idx = blockIdx(tx, ty, tz);
                if (blocks[idx] === 0) blocks[idx] = leafId;
              }
            }
          }
        }
      } else if (biomeIdx === 1 && r < 0.018 && sh + 3 < CY) {
        blocks[blockIdx(lx, sh + 1, lz)] = 6; // amber outcrop
        blocks[blockIdx(lx, sh + 2, lz)] = 6;
      } else if (biomeIdx === 3 && r < 0.024 && sh + 4 < CY) {
        blocks[blockIdx(lx, sh + 1, lz)] = 10; // glowing bio mushroom pillar
        blocks[blockIdx(lx, sh + 2, lz)] = 10;
        blocks[blockIdx(lx, sh + 3, lz)] = 10;
      } else if (biomeIdx === 4 && r < 0.016 && sh + 5 < CY) {
        for (let ty = 1; ty <= 4; ty++) blocks[blockIdx(lx, sh + ty, lz)] = ty === 4 ? 12 : 11;
      }
    }
  }

  // Stage-1 Diegetic Onboarding Beat 1: Glowing Oak directly ahead of spawn at (0, surfH, -7)
  if (0 >= wx0 && 0 < wx0 + CX && -7 >= wz0 && -7 < wz0 + CZ) {
    const lx = 0 - wx0;
    const lz = -7 - wz0;
    const sh = heights[(lz << 4) | lx];
    for (let ty = 1; ty <= 4 && sh + ty < CY - 2; ty++) {
      blocks[blockIdx(lx, sh + ty, lz)] = 3; // timber trunk
    }
    if (lx + 1 < CX) blocks[blockIdx(lx + 1, sh + 1, lz)] = 14; // warm torch highlighting the oak
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const tx = lx + dx;
        const tz = lz + dz;
        if (tx >= 0 && tx < CX && tz >= 0 && tz < CZ && sh + 5 < CY) {
          if (blocks[blockIdx(tx, sh + 4, tz)] === 0) blocks[blockIdx(tx, sh + 4, tz)] = 4;
          if (Math.abs(dx) + Math.abs(dz) <= 1) blocks[blockIdx(tx, sh + 5, tz)] = 4;
        }
      }
    }
  }

  // Stage-1 Beat 3 Cave Mouth near (6, surfH, -4) for torch placement onboarding
  if (6 >= wx0 && 6 < wx0 + CX && -4 >= wz0 && -4 < wz0 + CZ) {
    const lx = 6 - wx0;
    const lz = -4 - wz0;
    const sh = heights[(lz << 4) | lx];
    for (let dy = 0; dy <= 2; dy++) {
      for (let dz = -1; dz <= 1; dz++) {
        const tz = lz + dz;
        if (tz >= 0 && tz < CZ && sh - dy > 2) {
          blocks[blockIdx(lx, sh - dy, tz)] = 0;
        }
      }
    }
  }

  // Place 5 Biome Shrine Altars (id === 15) + corner torches
  for (let s = 0; s < SHRINE_LOCATIONS.length; s++) {
    const shLoc = SHRINE_LOCATIONS[s];
    if (shLoc.wx >= wx0 && shLoc.wx < wx0 + CX && shLoc.wz >= wz0 && shLoc.wz < wz0 + CZ) {
      const lx = shLoc.wx - wx0;
      const lz = shLoc.wz - wz0;
      const sy = heights[(lz << 4) | lx];
      blocks[blockIdx(lx, sy + 1, lz)] = 15; // shrine_altar pedestal
      if (sy + 2 < CY) blocks[blockIdx(lx, sy + 2, lz)] = 15;
      for (const [ox, oz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) {
        const tx = lx + ox;
        const tz = lz + oz;
        if (tx >= 0 && tx < CX && tz >= 0 && tz < CZ) {
          blocks[blockIdx(tx, sy + 1, tz)] = 14;
        }
      }
    }
  }

  // Apply persisted RLE chunk deltas
  if (deltaEdits && deltaEdits.size > 0) {
    for (const [idx, bid] of deltaEdits.entries()) {
      if (idx >= 0 && idx < CHUNK_VOL) blocks[idx] = bid;
    }
  }

  return blocks;
}

// ============================================================================
// 5. RIG BUILDERS (EXPLORER, VILLAGE ELDER, NOCTURNAL CREATURES, SHRINE BOSS)
// ============================================================================

function buildVoxelExplorerRig(atlases) {
  const root = new THREE.Group();
  const cloakMat = Showcase3DCore.createRimMaterial(0x0284c7, { roughness: 0.58, rimColor: 0x7dd3fc });
  const skinMat = Showcase3DCore.createRimMaterial(0xfde68a, { roughness: 0.65 });
  const bootMat = Showcase3DCore.createRimMaterial(0x8a5a32, { roughness: 0.8 });
  const pickMat = Showcase3DCore.createRimMaterial(0xf59e0b, { roughness: 0.42, metalness: 0.35 });
  if (atlases?.warpStoneTex) {
    cloakMat.map = atlases.warpStoneTex;
    cloakMat.needsUpdate = true;
  }
  if (atlases?.woodTex) {
    bootMat.map = atlases.woodTex;
    bootMat.needsUpdate = true;
  }
  if (atlases?.runeTex) {
    pickMat.map = atlases.runeTex;
    pickMat.needsUpdate = true;
  }

  const fallbackBody = new THREE.Group();
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.66, 0.32), cloakMat);
  torso.position.y = 0.92;
  torso.castShadow = true;
  fallbackBody.add(torso);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), skinMat);
  head.position.y = 1.48;
  head.castShadow = true;
  fallbackBody.add(head);

  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.56, 0.22), bootMat);
  legL.position.set(-0.14, 0.3, 0);
  const legR = legL.clone();
  legR.position.x = 0.14;
  fallbackBody.add(legL, legR);
  root.add(fallbackBody);

  const armPivot = new THREE.Group();
  armPivot.position.set(0.36, 1.15, 0);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.52, 0.18), cloakMat);
  arm.position.y = -0.22;
  armPivot.add(arm);

  const pickHandle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.65, 0.08), bootMat);
  pickHandle.position.set(0, -0.44, -0.24);
  pickHandle.rotation.x = Math.PI * 0.42;
  const pickHead = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 0.12), pickMat);
  pickHead.position.set(0, -0.46, -0.52);
  armPivot.add(pickHandle, pickHead);
  root.add(armPivot);

  root.userData = { legL, legR, armPivot, pickHead, pickMat, fallbackBody };
  return root;
}

function buildElderNpcRig(atlases) {
  const root = new THREE.Group();
  const robeMat = Showcase3DCore.createRimMaterial(0x2d8a56, { roughness: 0.68, rimColor: 0xa7f3d0 });
  const beardMat = Showcase3DCore.createRimMaterial(0xf8fafc, { roughness: 0.72 });
  const hatMat = Showcase3DCore.createRimMaterial(0xa16207, { roughness: 0.75 });
  const lanternMat = new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 1.3 });
  if (atlases?.warpStoneTex) {
    robeMat.map = atlases.warpStoneTex;
    robeMat.needsUpdate = true;
  }
  if (atlases?.woodTex) {
    hatMat.map = atlases.woodTex;
    hatMat.needsUpdate = true;
    lanternMat.map = atlases.woodTex;
    lanternMat.needsUpdate = true;
  }

  const fallbackGroup = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.42, 1.05, 8), robeMat);
  body.position.y = 0.54;
  body.castShadow = true;
  fallbackGroup.add(body);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), beardMat);
  head.position.y = 1.28;
  fallbackGroup.add(head);

  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.42, 7), hatMat);
  hat.position.y = 1.66;
  fallbackGroup.add(hat);
  root.add(fallbackGroup);

  const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.22), lanternMat);
  lantern.position.set(0.48, 1.05, 0.24);
  root.add(lantern);

  const halo = Showcase3DCore.createGlowHalo(0xfbbf24, 1.65);
  halo.position.set(0.48, 1.05, 0.24);
  root.add(halo);

  root.userData = { halo, lantern, fallbackGroup };
  return root;
}

function buildNocturnalMobRig(atlases) {
  const root = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x6366f1,
    map: atlases?.runeTex || null,
    emissive: 0x1e1b4b,
    emissiveIntensity: 0.45,
    roughness: 0.55
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xf43f5e,
    emissiveIntensity: 1.5
  });
  const fallbackGroup = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.84, 0.74), bodyMat);
  body.position.y = 0.68;
  body.castShadow = true;
  fallbackGroup.add(body);

  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.08), eyeMat);
  eyeL.position.set(-0.18, 0.82, 0.37);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.18;
  fallbackGroup.add(eyeL, eyeR);
  root.add(fallbackGroup);

  root.userData = { hitMesh: body, bodyMat, fallbackGroup };
  return root;
}

function buildShrineBossRig(atlases) {
  const root = new THREE.Group();
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xa855f7,
    map: atlases?.runeTex || null,
    emissive: 0x4c1d95,
    emissiveIntensity: 0.55,
    roughness: 0.42,
    metalness: 0.28
  });
  const crownMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    map: atlases?.warpStoneTex || null,
    emissive: 0xd97706,
    emissiveIntensity: 0.85,
    roughness: 0.35
  });

  const fallbackGroup = new THREE.Group();
  const torso = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.05, 1.45), coreMat);
  torso.position.y = 1.55;
  torso.castShadow = true;
  fallbackGroup.add(torso);

  const head = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.95, 1.05), coreMat);
  head.position.y = 3.05;
  fallbackGroup.add(head);

  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.65, 0.55), coreMat);
  armL.position.set(-1.35, 1.65, 0);
  const armR = armL.clone();
  armR.position.x = 1.35;
  fallbackGroup.add(armL, armR);
  root.add(fallbackGroup);

  const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 0), crownMat);
  crown.position.y = 4.25;
  root.add(crown);

  // Telegraph shockwave ground ring (glows during 18-frame telegraph)
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xf43f5e,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const telegraphRing = new THREE.Mesh(new THREE.RingGeometry(1.4, 3.8, 24), ringMat);
  telegraphRing.rotation.x = -Math.PI / 2;
  telegraphRing.position.y = 0.08;
  root.add(telegraphRing);

  const biomeSlots = [];
  for (let i = 0; i < 5; i++) {
    const slot = new THREE.Group();
    slot.visible = false;
    slot.userData = { loaded: false, meshes: [] };
    root.add(slot);
    biomeSlots.push(slot);
  }

  root.userData = {
    torso, head, crown, armL, armR, coreMat, crownMat,
    telegraphRing, ringMat, fallbackGroup, biomeSlots, activeBiomeIdx: 0
  };
  return root;
}

// ============================================================================
// 6. FLAGSHIP #1 WORLD EXPORT: WORLD_VOXEL_FRONTIER_PS2
// ============================================================================

export const WORLD_VOXEL_FRONTIER_PS2 = {
  slug: 'voxel_frontier_ps2',
  genreId: 'G01',
  aliases: ['voxel_survival_ps2', 'voxel_frontier', 'voxel_realms'],
  title: 'Voxel Realms: Five Shrines',
  shortTitle: 'Voxel Realms',
  eraId: ERA_IDS.ERA_III,
  eraLabel: ERA_PROFILES[ERA_IDS.ERA_III].label,
  accessTier: ACCESS_TIERS.FREE_FOREVER,
  accessBadge: ACCESS_BADGES.FREE_FOREVER,
  category: '3D Voxel Survival',
  engine: 'three-webgl2',
  players: '1P · First/3rd-Person · WebWorker Greedy Voxels',
  usesDiscreteDpad: true,
  controlsHint: 'Gamepad: L-Stick Move · R-Stick Look · A Jump · RT/X Mine & Attack · LT/B Place · LB/RB Hotbar · D-Pad L/R Recipes · Y Craft · D-Pad Up Interact/Shrine · L3 Sprint · R3 1P/3P | KB/M: WASD · Space · Click · 1-6 · C · V',
  materials: HOTBAR_SLOTS.map((s) => ({ id: s.id, label: s.label, color: s.color })),
  actions: [
    { id: 'craft-next', label: '⚒ Craft Next [C]' },
    { id: 'toggle-cam', label: '🎥 1P / 3P [V]' },
    { id: 'summon-boss', label: '⚔ Awaken Shrine' },
    { id: 'place-block', label: '🧱 Place [B]' },
    { id: 'save-card', label: '💾 Save Card' }
  ],

  create(ctx) {
    const startPreset = PS2_CHAPTER_ATMOSPHERE_PRESETS.voxel[0];
    const studio = Showcase3DCore.createStudioScene(ctx.canvas, {
      fov: 58,
      fogColor: startPreset.fogColor,
      fogDensity: 0.009,
      skyTop: startPreset.skyGradient[0],
      skyMid: startPreset.skyGradient[1],
      skyBot: startPreset.skyGradient[2],
      shadowExtent: 36,
      exposure: 1.08,
      far: 240
    });
    if (studio.sun) studio.sun.castShadow = false;
    if (studio.renderer) {
      studio.renderer.shadowMap.enabled = false;
      studio.renderer.setPixelRatio(1);
    }

    let elapsed = 0;
    let stage = 1;
    const maxStage = 5;
    let stars = 0;
    let scoreNum = 0;
    let victory = false;
    let comfortMode = Boolean(ctx.comfortMode || ctx.getComfort?.());
    let coopMode = Boolean(ctx.getCoop?.());
    let lang = ctx.lang === 'es' ? 'es' : 'en';

    if (!studio.isWebGL2) {
      return {
        update(dt) {
          elapsed += dt;
          studio.renderFallback('Voxel Realms: Five Shrines', 'WebGL2 unavailable — 2.5D survival preview', elapsed);
          ctx.onHud?.({
            score: '0/5 Sigils',
            sub: '2.5D Fallback',
            stage,
            maxStage,
            stars,
            medal: 'Bronze',
            victory: false
          });
        },
        onPointerDown() {},
        onAction() {},
        setCoop(v) { coopMode = Boolean(v); },
        setComfort(v) { comfortMode = Boolean(v); },
        nextStage() { stage = (stage % maxStage) + 1; },
        reset() { elapsed = 0; },
        getStats: () => ({
          webgl2: false,
          meshCount: 0,
          stage,
          maxStage,
          stars,
          scoreNum,
          calls: 0,
          triangles: 0,
          geometries: 0,
          textures: 0,
          memory: { geometries: 0, textures: 0, calls: 0, triangles: 0 }
        }),
        dispose: () => studio.dispose()
      };
    }

    const { scene, camera, renderer, sun, hemi, skyDome, spawnBurst, updateParticles } = studio;

    // Linear PS2 distance fog driven by PS2_CHAPTER_ATMOSPHERE_PRESETS.voxel
    scene.fog = new THREE.Fog(startPreset.fogColor, startPreset.fogNearFar[0], startPreset.fogNearFar[1]);

    // Non-blocking Rapier3D WASM verification (deterministic swept-capsule runs frame 0)
    let rapierBackend = 'deterministic_swept_cpu';
    initRapier3D().then((res) => {
      if (res && res.backend) rapierBackend = res.backend;
    }).catch(() => {});

    // Section-10 Shared Juice Bus + Swing Frame Window + 3D Spatial Audio Bus
    const juiceBus = createConsoleJuiceBus({
      baseFov: 58,
      maxBoostFovKick: 8,
      maxShakeRad: 0.048,
      calmMode: comfortMode
    });
    const swingWindow = createActionFrameWindow({
      startupMs: 55,
      activeMs: 165,
      recoveryMs: 110,
      cancelAfterMs: 45
    });
    const debrisBurst = juiceBus.createPooledDebrisBurst(THREE, scene, 96);
    const spatialAudio = createSpatialAudioBus({ calmMode: comfortMode });

    // Inline Blob WebWorker for 64-bit Binary Greedy Meshing + Dual-Queue BFS
    const meshWorker = createGreedyMeshWorker();
    let meshSeq = 0;
    let lastMeshMs = 0;

    // Shared crisp 128x128 NearestFilter PS1/PS2 pixel-snapped atlases (created ONCE, disposed cleanly)
    const glbTracker = createSmartGlbTracker();
    const voxelTex = createPs2PixelAtlas('voxel_terrain_sheet');
    const woodTex = createPs2PixelAtlas('crate_wood');
    const runeTex = createPs2PixelAtlas('boss_rune');
    const warpStoneTex = createPs2PixelAtlas('warp_stone');
    const ps2Atlases = { voxelTex, woodTex, runeTex, warpStoneTex };
    const sunUniform = { value: 1.0 };
    const chunkMat = new THREE.MeshLambertMaterial({
      map: voxelTex,
      vertexColors: true
    });
    chunkMat.onBeforeCompile = (shader) => {
      shader.uniforms.uSunLevel = sunUniform;
      shader.vertexShader =
        'attribute vec2 aVoxelLight;\nuniform float uSunLevel;\nvarying vec2 vVoxelLight;\n' +
        shader.vertexShader.replace(
          '#include <color_vertex>',
          `
          #include <color_vertex>
          vVoxelLight = aVoxelLight;
          float dynSky = mix(0.28, 1.05, uSunLevel) * aVoxelLight.x;
          float dynL = clamp(max(dynSky, aVoxelLight.y), 0.22, 1.18);
          float staticRef = max(0.24, max(aVoxelLight.x * 0.92, aVoxelLight.y));
          vColor.rgb *= (dynL / staticRef);
          `
        );
    };

    // Shared animated PS2 Water ShaderMaterial (interpolated waterWaveAmp)
    const waterUniforms = {
      uTime: { value: 0 },
      uWaveAmp: { value: startPreset.waterWaveAmp },
      uSunLevel: sunUniform,
      uTint: { value: new THREE.Color(0x0ea5e9) }
    };
    const waterMat = new THREE.ShaderMaterial({
      uniforms: waterUniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
        uniform float uTime;
        uniform float uWaveAmp;
        varying vec2 vUv;
        varying float vCrest;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          float w = sin(wp.x * 0.9 + uTime * 2.2) * cos(wp.z * 0.85 - uTime * 1.7) * uWaveAmp;
          wp.y += w;
          vCrest = clamp(w * 2.4 + 0.5, 0.0, 1.0);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTint;
        uniform float uSunLevel;
        varying vec2 vUv;
        varying float vCrest;
        void main() {
          vec3 col = mix(uTint * 0.65, uTint * 1.18 + vec3(0.14, 0.22, 0.26), vCrest);
          col *= mix(0.32, 1.0, uSunLevel);
          gl_FragColor = vec4(col, 0.78);
        }
      `
    });

    // Pooled Torch InstancedMesh (max 128 torches across 5x5 chunks = 1 draw call)
    const MAX_TORCHES = 128;
    const torchGeo = new THREE.BoxGeometry(0.18, 0.62, 0.18);
    const torchMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      map: woodTex,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.35,
      roughness: 0.4
    });
    const torchInst = new THREE.InstancedMesh(torchGeo, torchMat, MAX_TORCHES);
    torchInst.frustumCulled = false;
    torchInst.count = 0;
    scene.add(torchInst);
    const tmpObj = new THREE.Object3D();

    // Pooled Weather Particle System (switches cleanly between clear/snow/spores/rain)
    const WEATHER_COUNT = 220;
    const weatherPos = new Float32Array(WEATHER_COUNT * 3);
    const weatherSeed = new Float32Array(WEATHER_COUNT);
    for (let i = 0; i < WEATHER_COUNT; i++) {
      weatherPos[i * 3] = (Math.random() - 0.5) * 44;
      weatherPos[i * 3 + 1] = Math.random() * 24;
      weatherPos[i * 3 + 2] = (Math.random() - 0.5) * 44;
      weatherSeed[i] = Math.random() * Math.PI * 2;
    }
    const weatherGeo = new THREE.BufferGeometry();
    weatherGeo.setAttribute('position', new THREE.BufferAttribute(weatherPos, 3));
    const weatherMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.26,
      transparent: true,
      opacity: 0.0,
      depthWrite: false
    });
    const weatherPoints = new THREE.Points(weatherGeo, weatherMat);
    weatherPoints.frustumCulled = false;
    scene.add(weatherPoints);

    // Amanatides-Woo DDA Block Selection Wireframe Box
    const selEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.03, 1.03, 1.03));
    const selMat = new THREE.LineBasicMaterial({ color: 0xfef08a });
    const selBox = new THREE.LineSegments(selEdges, selMat);
    selBox.visible = false;
    scene.add(selBox);

    // Mining Crack Overlay Wireframe
    const mineGeo = new THREE.BoxGeometry(1.04, 1.04, 1.04);
    const mineMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      wireframe: true,
      transparent: true,
      opacity: 0.0
    });
    const mineOverlay = new THREE.Mesh(mineGeo, mineMat);
    mineOverlay.visible = false;
    scene.add(mineOverlay);

    // Player Explorer Rig (visible in 3rd-person) + First-Person Held Tool (PS2 pixel-snapped + Hero-60 Lantern Fox GLB)
    const playerRig = buildVoxelExplorerRig(ps2Atlases);
    scene.add(playerRig);
    glbTracker.attach(playerRig, HERO60_URLS.lantern_fox, {
      targetHeight: 1.72,
      rotationY: Math.PI,
      fallbackNodes: [playerRig.userData.fallbackBody]
    });

    const fpToolGroup = new THREE.Group();
    const fpHandle = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.42, 0.06),
      new THREE.MeshLambertMaterial({ color: 0xd99b52, map: woodTex })
    );
    fpHandle.position.set(0.36, -0.32, -0.58);
    fpHandle.rotation.set(-0.35, 0.15, 0.18);
    const fpHeadMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, map: runeTex, roughness: 0.4, metalness: 0.35 });
    const fpHead = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.09), fpHeadMat);
    fpHead.position.set(0.34, -0.14, -0.66);
    fpHead.rotation.set(-0.25, 0.25, 0.12);
    fpToolGroup.add(fpHandle, fpHead);
    camera.add(fpToolGroup);
    scene.add(camera);

    // Mercy Assist Guardian Lantern Ward visual (orbiting shield + ore compass beam)
    const wardGroup = new THREE.Group();
    const wardMat = new THREE.MeshStandardMaterial({ color: 0xfde047, map: runeTex, emissive: 0xf59e0b, emissiveIntensity: 1.4 });
    const wardOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), wardMat);
    const wardHalo = Showcase3DCore.createGlowHalo(0xfde047, 1.4);
    wardGroup.add(wardOrb, wardHalo);
    wardGroup.visible = false;
    scene.add(wardGroup);

    // Voxel Village Elder Hub NPC (Elder Rowan — Hero-60 Wise Owl Smart GLB over articulated Frame-0 silhouette)
    const elderRig = buildElderNpcRig(ps2Atlases);
    const eraPipeline = applyEraPipeline({
      eraId: ERA_IDS.ERA_III,
      genreId: 'G01',
      renderer,
      scene,
      camera,
      canvas: ctx.canvas,
      THREE,
      calmMode: comfortMode,
      heroMeshes: [playerRig]
    });
    const chronoFeelSpec = getChronoFeelSpec('G01');
    const chronoFeel = createChronoFeelController({ genreId: 'G01', vector: chronoFeelSpec?.vector, calmMode: comfortMode });
    chronoFeel.initBreadcrumbs({ x: 0, y: 24, z: 0 }, { x: 0, z: -1 });
    const chronoFeelVisuals = attachChronoFeelStageVisuals(THREE, scene, chronoFeel, { accentHex: 0xf59e0b, sparkHex: 0x38bdf8 });
    const elderX = -4.5;
    const elderZ = -5.5;
    const elderY = Math.max(VOXEL_ABI.SEA_LEVEL + 3, 22) + 1;
    elderRig.position.set(elderX, elderY, elderZ);
    scene.add(elderRig);
    glbTracker.attach(elderRig, HERO60_URLS.wise_owl, {
      targetHeight: 2.1,
      fallbackNodes: [elderRig.userData.fallbackGroup]
    });

    // Textured PS2 Village Crafting Bench + Workshop Stagehand Bot & Iconic Biome Landmarks
    const benchGroup = new THREE.Group();
    benchGroup.position.set(-2.5, elderY, -5.5);
    const benchBaseMat = new THREE.MeshStandardMaterial({ map: warpStoneTex, roughness: 0.72 });
    const benchTopMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.62 });
    const benchBase = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.68, 0.92), benchBaseMat);
    benchBase.position.y = 0.34;
    const benchTop = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.18, 1.08), benchTopMat);
    benchTop.position.y = 0.76;
    const benchAnvil = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.26), new THREE.MeshStandardMaterial({ map: runeTex, roughness: 0.45, metalness: 0.4 }));
    benchAnvil.position.set(0.26, 0.96, 0);
    benchGroup.add(benchBase, benchTop, benchAnvil);
    scene.add(benchGroup);

    const smithyBotGroup = new THREE.Group();
    smithyBotGroup.position.set(-1.35, elderY, -5.6);
    smithyBotGroup.rotation.y = -0.35;
    scene.add(smithyBotGroup);
    glbTracker.attach(smithyBotGroup, HERO60_URLS.stagehand_bot, { targetHeight: 1.55 });

    const hollowOakLandmark = new THREE.Group();
    hollowOakLandmark.position.set(-7.5, elderY - 0.15, -11.2);
    scene.add(hollowOakLandmark);
    glbTracker.attach(hollowOakLandmark, HERO60_URLS.hollow_oak, { targetHeight: 6.4 });

    const shrine0SurfY = Math.max(VOXEL_ABI.SEA_LEVEL + 2, sampleVoxelTerrainHeight(SHRINE_LOCATIONS[0].wx, SHRINE_LOCATIONS[0].wz, WORLD_SEED)) + 1;
    const shrineArchGroup = new THREE.Group();
    shrineArchGroup.position.set(SHRINE_LOCATIONS[0].wx + 0.5, shrine0SurfY, SHRINE_LOCATIONS[0].wz - 2.6);
    scene.add(shrineArchGroup);
    glbTracker.attach(shrineArchGroup, HERO60_URLS.crystal_arch, { targetHeight: 5.6 });

    // Stage-1 Zero-Text Diegetic 3-Beat Onboarding Glyphs (reused across reset, disposed in dispose)
    const glyphTexMine = createGlyphTexture('⛏', '#d97706', '#ffffff');
    const glyphTexCraft = createGlyphTexture('⚒', '#0284c7', '#ffffff');
    const glyphTexTorch = createGlyphTexture('🔥', '#ca8a04', '#ffffff');
    const glyphMat1 = new THREE.SpriteMaterial({ map: glyphTexMine, transparent: true, opacity: 0.95, depthTest: false });
    const glyphMat2 = new THREE.SpriteMaterial({ map: glyphTexCraft, transparent: true, opacity: 0.0, depthTest: false });
    const glyphMat3 = new THREE.SpriteMaterial({ map: glyphTexTorch, transparent: true, opacity: 0.0, depthTest: false });
    const glyphSprite1 = new THREE.Sprite(glyphMat1);
    const glyphSprite2 = new THREE.Sprite(glyphMat2);
    const glyphSprite3 = new THREE.Sprite(glyphMat3);
    glyphSprite1.scale.set(1.25, 1.25, 1);
    glyphSprite2.scale.set(1.25, 1.25, 1);
    glyphSprite3.scale.set(1.25, 1.25, 1);
    const oakSurfY = Math.max(VOXEL_ABI.SEA_LEVEL + 3, 22);
    glyphSprite1.position.set(0.5, oakSurfY + 4.4, -6.5);
    glyphSprite2.position.set(-2.5, oakSurfY + 3.2, -5.5);
    glyphSprite3.position.set(6.5, oakSurfY + 2.8, -3.5);
    scene.add(glyphSprite1, glyphSprite2, glyphSprite3);

    // Pooled Nocturnal Creatures (4 rigs, reused cleanly + Hero-60 Smart GLBs)
    const MOB_POOL_SIZE = 4;
    const MOB_GLB_URLS = [
      HERO60_URLS.triceratops,
      HERO60_URLS.clockwork_griffin,
      HERO60_URLS.frost_mammoth,
      HERO60_URLS.magma_golem
    ];
    const mobs = [];
    for (let i = 0; i < MOB_POOL_SIZE; i++) {
      const rig = buildNocturnalMobRig(ps2Atlases);
      rig.visible = false;
      scene.add(rig);
      glbTracker.attach(rig, MOB_GLB_URLS[i % MOB_GLB_URLS.length], {
        targetHeight: 1.6,
        tint: 0x9aa8ff,
        emissive: 0x1e1b4b,
        emissiveIntensity: 0.25,
        fallbackNodes: [rig.userData.fallbackGroup]
      });
      mobs.push({
        active: false,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vz: 0,
        hp: 40,
        maxHp: 40,
        attackCd: 0,
        telegraphT: 0,
        rig
      });
    }

    // Active Biome Shrine Boss Rig (reused across all 5 bosses, each biome backed by its Hero-60 Smart GLB)
    const bossRig = buildShrineBossRig(ps2Atlases);
    bossRig.visible = false;
    scene.add(bossRig);
    const SHRINE_BOSS_GLBS = [
      { url: HERO60_URLS.triceratops, targetHeight: 3.6 },
      { url: HERO60_URLS.magma_golem, targetHeight: 3.8 },
      { url: HERO60_URLS.frost_mammoth, targetHeight: 3.8 },
      { url: HERO60_URLS.cloud_wyvern, targetHeight: 3.9 },
      { url: HERO60_URLS.sunbeam_phoenix, targetHeight: 4.1 }
    ];
    for (let bi = 0; bi < SHRINE_BOSS_GLBS.length; bi++) {
      const slot = bossRig.userData.biomeSlots[bi];
      const specGlb = SHRINE_BOSS_GLBS[bi];
      glbTracker.attach(bossRig, specGlb.url, {
        targetHeight: specGlb.targetHeight,
        mountParent: slot,
        onLoaded(_wrapper, meta) {
          slot.userData.loaded = true;
          slot.userData.meshes = meta.meshes;
          if (bossRig.userData.activeBiomeIdx === bi) {
            slot.visible = true;
            bossRig.userData.fallbackGroup.visible = false;
          }
        }
      });
    }

    // ========================================================================
    // WORLD CHUNK STATE & CELLULAR-AUTOMATA WATER QUEUE
    // ========================================================================
    const chunkMap = new Map(); // ckey -> { cx, cz, blocks, mesh, waterMesh, seq }
    const chunkDeltas = new Map(); // ckey -> Map(localIdx -> blockId)
    const waterQueue = []; // { wx, wy, wz, depth }
    let waterTickAcc = 0;
    let centerCx = 9999;
    let centerCz = 9999;
    let torchesDirty = true;

    function getBlockWorld(wx, wy, wz) {
      if (wy < 0) return 11;
      if (wy >= CY) return 0;
      const cx = Math.floor(wx / CX);
      const cz = Math.floor(wz / CZ);
      const ch = chunkMap.get(chunkKey(cx, cz));
      if (!ch) return 0;
      const lx = ((wx % CX) + CX) % CX;
      const lz = ((wz % CZ) + CZ) % CZ;
      return ch.blocks[blockIdx(lx, wy, lz)];
    }

    function isSolidWorld(wx, wy, wz) {
      const id = getBlockWorld(wx, wy, wz);
      const meta = BLOCKS[id];
      return Boolean(meta && meta.solid);
    }

    function isTargetableWorld(wx, wy, wz) {
      const id = getBlockWorld(wx, wy, wz);
      return id > 0 && id !== 13; // target solid blocks + torches + altars, ignore air & water
    }

    function scheduleChunkRemesh(ch, removedLights = null) {
      ch.seq = ++meshSeq;
      meshWorker.meshChunk(chunkKey(ch.cx, ch.cz), ch.seq, ch.blocks, removedLights);
    }

    function setBlockWorld(wx, wy, wz, newId, recordDelta = true) {
      if (wy <= 0 || wy >= CY - 1) return false;
      const cx = Math.floor(wx / CX);
      const cz = Math.floor(wz / CZ);
      const ckey = chunkKey(cx, cz);
      const ch = chunkMap.get(ckey);
      if (!ch) return false;
      const lx = ((wx % CX) + CX) % CX;
      const lz = ((wz % CZ) + CZ) % CZ;
      const idx = blockIdx(lx, wy, lz);
      const prevId = ch.blocks[idx];
      if (prevId === newId) return false;

      const prevEm = BLOCKS[prevId]?.emissive || 0;
      ch.blocks[idx] = newId;

      if (recordDelta) {
        let ed = chunkDeltas.get(ckey);
        if (!ed) {
          ed = new Map();
          chunkDeltas.set(ckey, ed);
        }
        ed.set(idx, newId);
      }

      if (prevId === 14 || newId === 14) torchesDirty = true;

      // Dual-Queue BFS removal hint when an emissive/torch block is removed
      const removedLights = prevEm > 0 ? [idx, prevEm] : null;
      scheduleChunkRemesh(ch, removedLights);

      // Enqueue Cellular-Automata water flow checks
      if (newId === 13) {
        waterQueue.push({ wx, wy, wz, depth: 0 });
      } else if (newId === 0) {
        for (const [dx, dy, dz] of [[0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]]) {
          if (getBlockWorld(wx + dx, wy + dy, wz + dz) === 13) {
            waterQueue.push({ wx: wx + dx, wy: wy + dy, wz: wz + dz, depth: 0 });
          }
        }
      }
      return true;
    }

    function stepWaterCellularAutomata(dt) {
      waterTickAcc += dt;
      if (waterTickAcc < 0.22 || waterQueue.length === 0) return;
      waterTickAcc = 0;
      const steps = Math.min(10, waterQueue.length);
      for (let i = 0; i < steps; i++) {
        const cell = waterQueue.shift();
        if (!cell || getBlockWorld(cell.wx, cell.wy, cell.wz) !== 13) continue;
        // Priority 1: flow straight down into air
        if (cell.wy > 2 && getBlockWorld(cell.wx, cell.wy - 1, cell.wz) === 0) {
          if (setBlockWorld(cell.wx, cell.wy - 1, cell.wz, 13, true)) {
            waterQueue.push({ wx: cell.wx, wy: cell.wy - 1, wz: cell.wz, depth: Math.min(cell.depth, 2) });
          }
          continue;
        }
        // Priority 2: spread laterally across solid/water floor up to bounded radius (5 blocks)
        if (cell.depth < 5) {
          const below = getBlockWorld(cell.wx, cell.wy - 1, cell.wz);
          if (below !== 0) {
            for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
              const nx = cell.wx + dx;
              const nz = cell.wz + dz;
              if (getBlockWorld(nx, cell.wy, nz) === 0) {
                if (setBlockWorld(nx, cell.wy, nz, 13, true)) {
                  waterQueue.push({ wx: nx, wy: cell.wy, wz: nz, depth: cell.depth + 1 });
                }
              }
            }
          }
        }
      }
      if (waterQueue.length > 256) waterQueue.length = 256;
    }

    function rebuildTorchInstances() {
      torchesDirty = false;
      let count = 0;
      for (const ch of chunkMap.values()) {
        const wx0 = ch.cx * CX;
        const wz0 = ch.cz * CZ;
        const b = ch.blocks;
        for (let i = 0; i < CHUNK_VOL && count < MAX_TORCHES; i++) {
          if (b[i] === 14) {
            const lx = i & 15;
            const lz = (i >> 4) & 15;
            const ly = i >> 8;
            tmpObj.position.set(wx0 + lx + 0.5, ly + 0.32, wz0 + lz + 0.5);
            tmpObj.rotation.set(0, 0, 0);
            tmpObj.scale.set(1, 1, 1);
            tmpObj.updateMatrix();
            torchInst.setMatrixAt(count++, tmpObj.matrix);
          }
        }
      }
      torchInst.count = count;
      torchInst.instanceMatrix.needsUpdate = true;
    }

    // Receive worker geometry asynchronously & dispose previous BufferGeometry cleanly
    meshWorker.setOnResult((res) => {
      const ch = chunkMap.get(res.key);
      if (!ch || res.seq < ch.seq) return;
      lastMeshMs = res.buildMs;

      // Opaque mesh
      if (ch.mesh) {
        scene.remove(ch.mesh);
        ch.mesh.geometry.dispose();
        ch.mesh = null;
      }
      if (res.indices.length > 0) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(res.positions, 3));
        geo.setAttribute('normal', new THREE.BufferAttribute(res.normals, 3));
        geo.setAttribute('uv', new THREE.BufferAttribute(res.uvs, 2));
        geo.setAttribute('color', new THREE.BufferAttribute(res.colors, 3));
        geo.setAttribute('aVoxelLight', new THREE.BufferAttribute(res.lights, 2));
        geo.setIndex(new THREE.BufferAttribute(res.indices, 1));
        geo.computeBoundingSphere();

        const mesh = new THREE.Mesh(geo, chunkMat);
        mesh.position.set(ch.cx * CX, 0, ch.cz * CZ);
        mesh.receiveShadow = true;
        mesh.castShadow = false;
        scene.add(mesh);
        ch.mesh = mesh;
      }

      // Water mesh
      if (ch.waterMesh) {
        scene.remove(ch.waterMesh);
        ch.waterMesh.geometry.dispose();
        ch.waterMesh = null;
      }
      if (res.waterIndices.length > 0) {
        const wGeo = new THREE.BufferGeometry();
        wGeo.setAttribute('position', new THREE.BufferAttribute(res.waterPositions, 3));
        wGeo.setAttribute('normal', new THREE.BufferAttribute(res.waterNormals, 3));
        wGeo.setAttribute('uv', new THREE.BufferAttribute(res.waterUvs, 2));
        wGeo.setIndex(new THREE.BufferAttribute(res.waterIndices, 1));
        wGeo.computeBoundingSphere();

        const wMesh = new THREE.Mesh(wGeo, waterMat);
        wMesh.position.set(ch.cx * CX, 0, ch.cz * CZ);
        scene.add(wMesh);
        ch.waterMesh = wMesh;
      }
    });

    function clearAllChunks() {
      for (const ch of chunkMap.values()) {
        if (ch.mesh) {
          scene.remove(ch.mesh);
          ch.mesh.geometry.dispose();
          ch.mesh = null;
        }
        if (ch.waterMesh) {
          scene.remove(ch.waterMesh);
          ch.waterMesh.geometry.dispose();
          ch.waterMesh = null;
        }
      }
      chunkMap.clear();
      centerCx = 9999;
      centerCz = 9999;
      torchesDirty = true;
    }

    function updateStreamingWindow(px, pz) {
      const pcx = Math.floor(px / CX);
      const pcz = Math.floor(pz / CZ);
      if (pcx === centerCx && pcz === centerCz) return;
      centerCx = pcx;
      centerCz = pcz;

      // Evict chunks outside 5x5 window & dispose their BufferGeometries immediately
      for (const [ckey, ch] of chunkMap.entries()) {
        if (Math.abs(ch.cx - pcx) > STREAM_RADIUS || Math.abs(ch.cz - pcz) > STREAM_RADIUS) {
          if (ch.mesh) {
            scene.remove(ch.mesh);
            ch.mesh.geometry.dispose();
            ch.mesh = null;
          }
          if (ch.waterMesh) {
            scene.remove(ch.waterMesh);
            ch.waterMesh.geometry.dispose();
            ch.waterMesh = null;
          }
          chunkMap.delete(ckey);
          torchesDirty = true;
        }
      }

      // Stream missing chunks inside 5x5 window
      for (let dz = -STREAM_RADIUS; dz <= STREAM_RADIUS; dz++) {
        for (let dx = -STREAM_RADIUS; dx <= STREAM_RADIUS; dx++) {
          const cx = pcx + dx;
          const cz = pcz + dz;
          const ckey = chunkKey(cx, cz);
          if (!chunkMap.has(ckey)) {
            const blocks = generateChunkBlocks(cx, cz, chunkDeltas.get(ckey));
            const ch = { cx, cz, blocks, mesh: null, waterMesh: null, seq: 0 };
            chunkMap.set(ckey, ch);
            scheduleChunkRemesh(ch);
            torchesDirty = true;
          }
        }
      }
    }

    // ========================================================================
    // SURVIVAL PROGRESSION, INVENTORY, DURABILITY, ONBOARDING & BOSS STATE
    // ========================================================================
    const player = {
      x: 0.5,
      y: 25.0,
      z: 1.5,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: 0,
      pitch: -0.08,
      radius: 0.34,
      height: 1.68,
      grounded: false,
      coyoteT: 0,
      hp: 100,
      maxHp: 100,
      hurtCd: 0
    };

    let thirdPerson = false;
    let activeSlot = 0; // 0..5 hotbar
    let selectedRecipeIdx = 0;
    let gamepadSprintToggle = false;
    let placeRepeatCd = 0;
    let dayTimeS = 72; // start in bright morning
    let currentBiomeIdx = 0;
    let smoothBiomeF = 0;
    let statusBanner = '';
    let statusBannerT = 0;

    // Inventory, Tools, Durability, Stations & Boss Deeds
    let inventory = {};
    let unlockedStations = new Set(['hand']);
    let equippedTool = 'hand';
    let toolDurability = Infinity;
    let craftingTier = 1;
    let defeatedBosses = new Set();
    let consecutiveFailures = 0;
    let mercyShieldHits = 0;
    let closeCalls = 0;
    let lastDeedEvent = 'start';

    // Diegetic 3-beat onboarding flags (G01: mine oak -> craft workbench -> place torch)
    const onboarding = {
      beat1Done: false,
      beat2Done: false,
      beat3Done: false
    };

    // Active mining state
    let miningTargetKey = '';
    let miningProgress = 0;
    let hitTarget = { hit: false };
    let prevPointerX = null;
    let prevPointerY = null;
    let isPointerDragging = false;
    let pointerDownMoved = 0;

    // Active Shrine Boss encounter state
    const activeBoss = {
      active: false,
      spec: null,
      shrineIdx: -1,
      x: 0,
      y: 0,
      z: 0,
      hp: 0,
      maxHp: 0,
      phase: 1,
      state: 'stalk', // stalk | telegraph | charge | shockwave | recover
      stateT: 0,
      telegraphFramesLeft: 0,
      chargeDx: 0,
      chargeDz: 0
    };

    function showBanner(msg, dur = 3.2) {
      statusBanner = msg;
      statusBannerT = dur;
    }

    function countSigils() {
      let c = 0;
      for (const b of BOSSES) {
        if ((inventory[b.rewardSigil] || 0) > 0 || defeatedBosses.has(b.id)) c++;
      }
      return c;
    }

    function updateEquippedBestTool() {
      const order = ['starforged_pick', 'bronze_pick', 'stone_pick', 'wood_pick', 'hand'];
      for (const tid of order) {
        if (tid === 'hand' || (inventory[tid] || 0) > 0) {
          if (equippedTool !== tid) {
            equippedTool = tid;
            toolDurability = TOOLS[tid].durability;
          }
          break;
        }
      }
      // Tint held pickaxe head by tool tier
      const tierColors = [0x94a3b8, 0xb45309, 0x64748b, 0xd97706, 0xfacc15];
      const tier = TOOLS[equippedTool]?.tier || 0;
      fpHeadMat.color.setHex(tierColors[tier] || 0xf59e0b);
      playerRig.userData.pickMat.color.setHex(tierColors[tier] || 0xf59e0b);
    }

    function initFreshCampaignState() {
      inventory = {
        timber: 2,
        fiber: 2,
        dirt: 4,
        stone: 0,
        torch: 2,
        water_flask: 2
      };
      unlockedStations = new Set(['hand']);
      equippedTool = 'hand';
      toolDurability = Infinity;
      craftingTier = 1;
      defeatedBosses = new Set();
      consecutiveFailures = 0;
      mercyShieldHits = 0;
      closeCalls = 0;
      lastDeedEvent = 'start';
      onboarding.beat1Done = false;
      onboarding.beat2Done = false;
      onboarding.beat3Done = false;
      stage = 1;
      stars = 0;
      scoreNum = 0;
      victory = false;
      dayTimeS = 72;
      activeBoss.active = false;
      bossRig.visible = false;
      for (const m of mobs) {
        m.active = false;
        m.rig.visible = false;
      }
      chunkDeltas.clear();
      waterQueue.length = 0;
      updateEquippedBestTool();
    }

    function placePlayerOnSafeSurface(wx, wz) {
      updateStreamingWindow(wx, wz);
      const ix = Math.floor(wx);
      const iz = Math.floor(wz);
      let topY = VOXEL_ABI.SEA_LEVEL + 4;
      for (let y = CY - 3; y >= 2; y--) {
        if (isSolidWorld(ix, y, iz)) {
          topY = y + 1.05;
          break;
        }
      }
      player.x = wx;
      player.y = topY;
      player.z = wz;
      player.vx = 0;
      player.vy = 0;
      player.vz = 0;
      player.hp = player.maxHp;
      player.grounded = false;
    }

    // ========================================================================
    // MEMORY CARD SERIALIZATION (RLE DELTAS + INVENTORY + DURABILITY + BOSSES)
    // ========================================================================
    function serializeCampaignState() {
      return {
        version: 1,
        slug: SAVE_SLOT_ID,
        savedAt: Date.now(),
        player: { x: player.x, y: player.y, z: player.z, yaw: player.yaw, pitch: player.pitch, hp: player.hp },
        dayTimeS,
        scoreNum,
        stars,
        stage,
        victory,
        equippedTool,
        toolDurability: Number.isFinite(toolDurability) ? toolDurability : -1,
        craftingTier,
        inventory: { ...inventory },
        unlockedStations: Array.from(unlockedStations),
        defeatedBosses: Array.from(defeatedBosses),
        deeds: {
          bossesDefeated: defeatedBosses.size,
          craftingTier,
          closeCalls,
          lastEvent: lastDeedEvent
        },
        onboarding: { ...onboarding },
        chunkDeltasRLE: encodeChunkDeltaRLE(chunkDeltas)
      };
    }

    function applyLoadedState(saved) {
      if (!saved || typeof saved !== 'object') return false;
      if (saved.inventory && typeof saved.inventory === 'object') {
        inventory = { ...saved.inventory };
      }
      if (Array.isArray(saved.unlockedStations)) {
        unlockedStations = new Set(['hand', ...saved.unlockedStations]);
      }
      if (Array.isArray(saved.defeatedBosses)) {
        defeatedBosses = new Set(saved.defeatedBosses);
      }
      if (typeof saved.craftingTier === 'number') craftingTier = clamp(saved.craftingTier, 1, 4);
      if (typeof saved.equippedTool === 'string' && TOOLS[saved.equippedTool]) {
        equippedTool = saved.equippedTool;
        toolDurability = saved.toolDurability === -1 ? Infinity : (Number(saved.toolDurability) || TOOLS[equippedTool].durability);
      }
      if (typeof saved.dayTimeS === 'number') dayTimeS = saved.dayTimeS % VOXEL_ABI.DAY_CYCLE_SECONDS;
      if (typeof saved.scoreNum === 'number') scoreNum = saved.scoreNum;
      if (typeof saved.stars === 'number') stars = saved.stars;
      if (typeof saved.stage === 'number') stage = clamp(saved.stage, 1, maxStage);
      victory = Boolean(saved.victory);
      if (saved.onboarding) {
        onboarding.beat1Done = Boolean(saved.onboarding.beat1Done);
        onboarding.beat2Done = Boolean(saved.onboarding.beat2Done);
        onboarding.beat3Done = Boolean(saved.onboarding.beat3Done);
      }
      if (saved.deeds) {
        closeCalls = Number(saved.deeds.closeCalls || 0);
        lastDeedEvent = saved.deeds.lastEvent || 'start';
      }
      if (saved.chunkDeltasRLE) {
        const decoded = decodeChunkDeltaRLE(saved.chunkDeltasRLE);
        chunkDeltas.clear();
        for (const [k, v] of decoded.entries()) chunkDeltas.set(k, v);
      }
      updateEquippedBestTool();
      clearAllChunks();
      if (saved.player && Number.isFinite(saved.player.x) && Number.isFinite(saved.player.z)) {
        updateStreamingWindow(saved.player.x, saved.player.z);
        player.x = saved.player.x;
        player.y = clamp(saved.player.y || 24, 3, CY - 3);
        player.z = saved.player.z;
        player.yaw = saved.player.yaw || 0;
        player.pitch = clamp(saved.player.pitch || -0.08, -1.25, 1.25);
        player.hp = clamp(saved.player.hp || 100, 20, player.maxHp);
      } else {
        placePlayerOnSafeSurface(0.5, 1.5);
      }
      return true;
    }

    function saveMemoryCard(silent = false) {
      const payload = serializeCampaignState();
      try {
        if (ctx.memoryCard && typeof ctx.memoryCard.saveCampaignState === 'function') {
          ctx.memoryCard.saveCampaignState(SAVE_SLOT_ID, payload);
        } else if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.setItem(`wishsmith_mc_${SAVE_SLOT_ID}`, JSON.stringify(payload));
        }
        if (!silent) {
          ctx.audio?.play('crystalChime');
          showBanner('Memory Card Saved (RLE Chunks + Gear + Bosses)');
        }
      } catch (_e) {}
    }

    function tryLoadMemoryCard() {
      try {
        if (ctx.memoryCard && typeof ctx.memoryCard.loadCampaignState === 'function') {
          const maybe = ctx.memoryCard.loadCampaignState(SAVE_SLOT_ID);
          if (maybe && typeof maybe.then === 'function') {
            maybe.then((res) => { if (res) applyLoadedState(res); }).catch(() => {});
          } else if (maybe) {
            return applyLoadedState(maybe);
          }
        } else if (typeof window !== 'undefined' && window.localStorage) {
          const raw = window.localStorage.getItem(`wishsmith_mc_${SAVE_SLOT_ID}`);
          if (raw) return applyLoadedState(JSON.parse(raw));
        }
      } catch (_e) {}
      return false;
    }

    // ========================================================================
    // 4-TIER PETRI-VERIFIED CRAFTING BENCH
    // ========================================================================
    function canCraftRecipe(r) {
      if (!unlockedStations.has(r.station)) return false;
      for (const [k, need] of Object.entries(r.inputs)) {
        if ((inventory[k] || 0) < need) return false;
      }
      return true;
    }

    function findNextCraftableRecipe() {
      // Prioritize unowned stations / tools / shrine keys first, then repeatable consumables (torch_pack)
      for (const r of RECIPES) {
        const outKeys = Object.keys(r.outputs);
        const alreadyOwnedUnique =
          r.id !== 'rcp_torch_pack' &&
          outKeys.every((ok) => (inventory[ok] || 0) > 0 || unlockedStations.has(ok));
        if (!alreadyOwnedUnique && canCraftRecipe(r)) return r;
      }
      for (const r of RECIPES) {
        if (canCraftRecipe(r)) return r;
      }
      return null;
    }

    function findNextGoalRecipe() {
      for (const r of RECIPES) {
        if (r.id === 'rcp_torch_pack') continue;
        const outKeys = Object.keys(r.outputs);
        const alreadyOwned = outKeys.every((ok) => (inventory[ok] || 0) > 0 || unlockedStations.has(ok));
        if (!alreadyOwned) return r;
      }
      return RECIPES[RECIPES.length - 1];
    }

    function executeCraftRecipe(r) {
      for (const [k, need] of Object.entries(r.inputs)) {
        inventory[k] = (inventory[k] || 0) - need;
      }
      for (const [k, qty] of Object.entries(r.outputs)) {
        inventory[k] = (inventory[k] || 0) + qty;
        if (TOOLS[k]) {
          equippedTool = k;
          toolDurability = TOOLS[k].durability;
        }
      }
      if (r.unlocksStation) {
        unlockedStations.add(r.unlocksStation);
      }
      if (r.tier > craftingTier) craftingTier = r.tier;
      updateEquippedBestTool();

      if (r.id === 'rcp_workbench') {
        onboarding.beat2Done = true;
      }

      scoreNum += r.tier * 60;
      ctx.audio?.play('crystalChime');
      spawnBurst({ x: player.x, y: player.y + 1.1, z: player.z }, 0xfacc15, 20, 5.5);
      juiceBus.triggerGamepadRumble({ durationMs: 70, weakMagnitude: 0.25, strongMagnitude: 0.35 });
      const outLabel = Object.entries(r.outputs).map(([k, v]) => `${v}x ${k}`).join(', ');
      showBanner(`Crafted [Tier ${r.tier}]: ${outLabel}!`);
      saveMemoryCard(true);
      return true;
    }

    function craftNextUnlocked() {
      const r = findNextCraftableRecipe();
      if (!r) {
        const goal = findNextGoalRecipe();
        const reqs = Object.entries(goal.inputs)
          .map(([k, v]) => `${k} ${inventory[k] || 0}/${v}`)
          .join(', ');
        showBanner(`Need for ${goal.id.replace('rcp_', '')}: ${reqs}`);
        ctx.audio?.play('bump', 0.6);
        return false;
      }
      return executeCraftRecipe(r);
    }

    function cycleRecipeSelection(delta) {
      if (!RECIPES.length) return;
      selectedRecipeIdx = (selectedRecipeIdx + delta + RECIPES.length) % RECIPES.length;
      const r = RECIPES[selectedRecipeIdx];
      const reqs = Object.entries(r.inputs)
        .map(([k, v]) => `${k} ${inventory[k] || 0}/${v}`)
        .join(', ');
      const ready = canCraftRecipe(r);
      const stNote = unlockedStations.has(r.station) ? '' : ` · Needs ${r.station}`;
      showBanner(
        `Recipe ${selectedRecipeIdx + 1}/${RECIPES.length} [T${r.tier}] ${r.id.replace('rcp_', '')}: ${reqs}${stNote} ${ready ? '[READY: Press Y]' : ''}`,
        4.2
      );
      ctx.audio?.play('marimbaNote', selectedRecipeIdx);
    }

    function craftSelectedOrNext() {
      const sel = RECIPES[selectedRecipeIdx];
      if (sel && canCraftRecipe(sel)) {
        return executeCraftRecipe(sel);
      }
      if (craftNextUnlocked()) return true;
      if (sel) {
        const reqs = Object.entries(sel.inputs)
          .map(([k, v]) => `${k} ${inventory[k] || 0}/${v}`)
          .join(', ');
        showBanner(`Need for ${sel.id.replace('rcp_', '')}: ${reqs}`, 3.8);
      }
      return false;
    }

    function interactContext() {
      const dElder = Math.hypot(player.x - elderX, player.z - elderZ);
      if (dElder < 5.2) {
        const dLine = evaluateHubNpcDialogue(
          'voxel_village_elder',
          { bossesDefeated: defeatedBosses.size, craftingTier, closeCalls, lastEvent: lastDeedEvent },
          lang
        );
        showBanner(dLine.text, 4.4);
        ctx.audio?.play('chime');
        return true;
      }
      if (hitTarget.hit && getBlockWorld(...hitTarget.block) === 15) {
        return awakenNearestShrineBoss();
      }
      for (let i = 0; i < SHRINE_LOCATIONS.length; i++) {
        const sh = SHRINE_LOCATIONS[i];
        if (!defeatedBosses.has(sh.boss.id) && Math.hypot(player.x - sh.wx, player.z - sh.wz) < 8.5) {
          return awakenNearestShrineBoss();
        }
      }
      const dBench = Math.hypot(player.x - (-2.5), player.z - (-5.5));
      if (dBench < 4.8) {
        return craftSelectedOrNext();
      }
      const bag = `Bag: timber ${inventory.timber || 0} · fiber ${inventory.fiber || 0} · stone ${inventory.stone || 0} · torch ${inventory.torch || 0} · shard ${inventory.amber_shard || 0}`;
      showBanner(`${bag} · D-Pad L/R Recipes · Y Craft`, 4.0);
      ctx.audio?.play('marimbaNote', 3);
      return true;
    }

    // ========================================================================
    // SPATIAL AUDIO WALL OCCLUSION + UNDERGROUND REVERB HELPER
    // ========================================================================
    function playVoxelSpatialSfx(tx, ty, tz, blockId, impulse = 0.75) {
      const eyeY = player.y + 1.52;
      const dx = tx - player.x;
      const dy = ty - eyeY;
      const dz = tz - player.z;
      const dist = Math.hypot(dx, dy, dz);
      let occluded = false;
      if (dist > 1.8) {
        const occHit = raycastVoxelsDDA(
          [player.x, eyeY, player.z],
          [dx / dist, dy / dist, dz / dist],
          dist - 0.85,
          isSolidWorld
        );
        occluded = Boolean(occHit.hit);
      }
      const surfH = sampleVoxelTerrainHeight(Math.floor(player.x), Math.floor(player.z), WORLD_SEED);
      const underground = player.y < surfH - 3;

      let mat = 'stone';
      if (blockId === 3 || blockId === 4 || blockId === 1 || blockId === 2) mat = 'wood';
      else if (blockId === 6 || blockId === 9 || blockId === 10 || blockId === 12 || blockId === 15) mat = 'crystal';
      else if (blockId === 7 || blockId === 8 || blockId === 11) mat = 'metal';
      else if (blockId === 13) mat = 'water';

      spatialAudio.playSpatialModalHit({
        x: tx,
        y: ty,
        z: tz,
        material: mat,
        impulse,
        occluded,
        underground
      });
    }

    // ========================================================================
    // MINING, PLACEMENT & COMBAT INTERACTIONS
    // ========================================================================
    function tryDamageEnemiesInArc() {
      const fwdX = -Math.sin(player.yaw);
      const fwdZ = -Math.cos(player.yaw);
      const hasBlade = (inventory.starforged_blade || 0) > 0;
      const toolTier = TOOLS[equippedTool]?.tier || 0;
      const dmg = hasBlade ? 52 : 16 + toolTier * 10;
      let hitAny = false;

      // Check active Shrine Boss
      if (activeBoss.active) {
        const dx = activeBoss.x - player.x;
        const dy = (activeBoss.y + 1.4) - (player.y + 1.1);
        const dz = activeBoss.z - player.z;
        const dist = Math.hypot(dx, dy, dz);
        const dot = dist > 0.01 ? (dx * fwdX + dz * fwdZ) / Math.hypot(dx, dz) : 1;
        if (dist < 4.6 && dot > 0.25) {
          activeBoss.hp -= dmg;
          hitAny = true;
          // 60ms hitstop + 60ms white emissive hit-flash + trauma shake + rumble + debris!
          juiceBus.triggerHitstop(62);
          juiceBus.addTrauma(0.42);
          const activeSlotObj = bossRig.userData.biomeSlots[bossRig.userData.activeBiomeIdx];
          if (activeSlotObj && activeSlotObj.userData.loaded && activeSlotObj.userData.meshes.length > 0) {
            for (let mi = 0; mi < activeSlotObj.userData.meshes.length; mi++) {
              juiceBus.triggerHitFlash(activeSlotObj.userData.meshes[mi], 60);
            }
          } else {
            juiceBus.triggerHitFlash(bossRig.userData.torso, 60);
            juiceBus.triggerHitFlash(bossRig.userData.head, 60);
          }
          juiceBus.triggerGamepadRumble({ durationMs: 110, weakMagnitude: 0.45, strongMagnitude: 0.72 });
          debrisBurst.spawn({ x: activeBoss.x, y: activeBoss.y + 1.8, z: activeBoss.z }, 0xfacc15, 16, 6.2);
          playVoxelSpatialSfx(activeBoss.x, activeBoss.y + 1.5, activeBoss.z, 15, 1.0);
          ctx.audio?.play('woodClack', 1.25);

          if (activeBoss.hp <= 0) {
            onBossDefeated();
          }
        }
      }

      // Check nocturnal creatures
      for (const m of mobs) {
        if (!m.active) continue;
        const dx = m.x - player.x;
        const dz = m.z - player.z;
        const dist = Math.hypot(dx, dz);
        const dot = dist > 0.01 ? (dx * fwdX + dz * fwdZ) / dist : 1;
        if (dist < 3.6 && dot > 0.2) {
          m.hp -= dmg;
          m.vx = (dx / Math.max(0.1, dist)) * 6.5;
          m.vz = (dz / Math.max(0.1, dist)) * 6.5;
          hitAny = true;
          juiceBus.triggerHitstop(48);
          juiceBus.addTrauma(0.28);
          const mobGlbMeshes = m.rig.userData.smartGlbMeshes;
          if (mobGlbMeshes && mobGlbMeshes.length > 0) {
            juiceBus.triggerHitFlash(mobGlbMeshes[0], 60);
          } else {
            juiceBus.triggerHitFlash(m.rig.userData.hitMesh, 60);
          }
          juiceBus.triggerGamepadRumble({ durationMs: 80, weakMagnitude: 0.35, strongMagnitude: 0.45 });
          debrisBurst.spawn({ x: m.x, y: m.y + 0.8, z: m.z }, 0xf43f5e, 12, 5.2);
          playVoxelSpatialSfx(m.x, m.y + 0.8, m.z, 11, 0.85);
          ctx.audio?.play('woodClack', 1.05);

          if (m.hp <= 0) {
            m.active = false;
            m.rig.visible = false;
            inventory.amber_shard = (inventory.amber_shard || 0) + 1;
            inventory.fiber = (inventory.fiber || 0) + 1;
            scoreNum += 45;
            showBanner('Nocturnal Stalker vanquished! +1 amber_shard, +1 fiber');
          }
        }
      }
      return hitAny;
    }

    function onBossDefeated() {
      const spec = activeBoss.spec;
      activeBoss.active = false;
      bossRig.visible = false;
      defeatedBosses.add(spec.id);
      inventory[spec.rewardSigil] = (inventory[spec.rewardSigil] || 0) + 1;
      consecutiveFailures = 0;
      scoreNum += 350;
      const sigCount = countSigils();
      stage = Math.min(maxStage, sigCount + 1);
      stars = Math.min(3, Math.max(stars, Math.ceil((sigCount / 5) * 3)));
      ctx.audio?.play('victory');
      spawnBurst({ x: activeBoss.x, y: activeBoss.y + 2.0, z: activeBoss.z }, 0xfacc15, 42, 8.5);
      showBanner(`Shrine Warden Defeated! Earned ${spec.rewardSigil} (${sigCount}/5)!`, 4.8);

      if (sigCount >= 5) {
        victory = true;
        stars = 3;
        ctx.onStageComplete?.({
          stage: 5,
          maxStage: 5,
          stars: 3,
          scoreNum,
          title: 'Five-Shrine Frontier Saved!',
          summary: `All 5 Biome Shrine Wardens defeated with ${scoreNum} pts!`
        });
      }
      saveMemoryCard(true);
    }

    function awakenNearestShrineBoss() {
      if (activeBoss.active) {
        showBanner(`Boss active: ${activeBoss.spec.id} (${Math.max(0, Math.ceil(activeBoss.hp))}/${activeBoss.maxHp} HP)`);
        return false;
      }
      let bestIdx = -1;
      let bestDist = Infinity;
      for (let i = 0; i < SHRINE_LOCATIONS.length; i++) {
        const sh = SHRINE_LOCATIONS[i];
        if (defeatedBosses.has(sh.boss.id)) continue;
        const d = Math.hypot(player.x - sh.wx, player.z - sh.wz);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      if (bestIdx < 0) {
        showBanner('All 5 Biome Shrines already conquered!');
        return false;
      }
      const sh = SHRINE_LOCATIONS[bestIdx];
      if ((inventory[sh.boss.requiredKey] || 0) <= 0) {
        showBanner(`Craft ${sh.boss.requiredKey} first to awaken ${sh.boss.id}!`);
        ctx.audio?.play('bump', 0.8);
        return false;
      }
      if (bestDist > 22) {
        // Warp player near the shrine overlook for smooth arena start
        placePlayerOnSafeSurface(sh.wx - 4.5, sh.wz + 4.5);
      }

      const sy = sampleVoxelTerrainHeight(sh.wx, sh.wz, WORLD_SEED) + 1;
      activeBoss.active = true;
      activeBoss.spec = sh.boss;
      activeBoss.shrineIdx = bestIdx;
      activeBoss.x = sh.wx + 0.5;
      activeBoss.y = sy;
      activeBoss.z = sh.wz + 0.5;
      activeBoss.hp = sh.boss.hp;
      activeBoss.maxHp = sh.boss.hp;
      activeBoss.phase = 1;
      activeBoss.state = 'stalk';
      activeBoss.stateT = 1.6;
      activeBoss.telegraphFramesLeft = 0;

      const bossPalettes = [0x22c55e, 0xf59e0b, 0x38bdf8, 0x10b981, 0xa855f7];
      bossRig.userData.coreMat.color.setHex(bossPalettes[bestIdx] || 0xa855f7);
      bossRig.userData.activeBiomeIdx = bestIdx;
      let hasLoadedGlb = false;
      for (let bi = 0; bi < bossRig.userData.biomeSlots.length; bi++) {
        const s = bossRig.userData.biomeSlots[bi];
        const show = bi === bestIdx && s.userData.loaded;
        s.visible = show;
        if (show) hasLoadedGlb = true;
      }
      bossRig.userData.fallbackGroup.visible = !hasLoadedGlb;
      bossRig.position.set(activeBoss.x, activeBoss.y, activeBoss.z);
      bossRig.visible = true;

      ctx.audio?.play('bellToll');
      juiceBus.addTrauma(0.5);
      showBanner(`${sh.boss.id.replace('boss_', '').toUpperCase()} AWAKENED! (${sh.boss.phases} Phases)`, 4.2);
      return true;
    }

    function mineTargetBlock(stepAmount = 0.55) {
      if (!hitTarget.hit) return false;
      const [bx, by, bz] = hitTarget.block;
      const bid = getBlockWorld(bx, by, bz);
      const meta = BLOCKS[bid];
      if (!meta || bid === 0) return false;

      if (bid === 15) {
        // Clicking a shrine altar attempts to awaken the boss!
        awakenNearestShrineBoss();
        return true;
      }

      const tool = TOOLS[equippedTool] || TOOLS.hand;
      if (tool.tier < meta.minToolTier) {
        showBanner(`Need Tier ${meta.minToolTier} Pickaxe for ${meta.key}! (Press C to craft)`);
        ctx.audio?.play('bump', 0.7);
        return false;
      }

      const tKey = `${bx},${by},${bz}`;
      if (miningTargetKey !== tKey) {
        miningTargetKey = tKey;
        miningProgress = 0;
      }
      const effHardness = Math.max(0.18, meta.hardness);
      miningProgress += (stepAmount * tool.speedMult) / effHardness;

      playVoxelSpatialSfx(bx + 0.5, by + 0.5, bz + 0.5, bid, 0.55);

      if (miningProgress >= 1.0) {
        miningProgress = 0;
        miningTargetKey = '';
        setBlockWorld(bx, by, bz, 0, true);

        if (meta.drop) {
          inventory[meta.drop] = (inventory[meta.drop] || 0) + 1;
          if (meta.drop === 'timber') onboarding.beat1Done = true;
        }
        // Tool durability consumption
        if (equippedTool !== 'hand' && Number.isFinite(toolDurability)) {
          toolDurability -= 1;
          if (toolDurability <= 0) {
            inventory[equippedTool] = Math.max(0, (inventory[equippedTool] || 1) - 1);
            showBanner(`${equippedTool} broke! Craft a replacement [C].`);
            equippedTool = 'hand';
            updateEquippedBestTool();
          }
        }

        // Section-10 Game-Feel Juice on block break!
        const hex = parseInt(meta.color.replace('#', ''), 16);
        juiceBus.triggerHitstop(48);
        juiceBus.addTrauma(0.2);
        juiceBus.triggerGamepadRumble({ durationMs: 65, weakMagnitude: 0.28, strongMagnitude: 0.42 });
        debrisBurst.spawn({ x: bx + 0.5, y: by + 0.5, z: bz + 0.5 }, hex, 14, 5.4);
        playVoxelSpatialSfx(bx + 0.5, by + 0.5, bz + 0.5, bid, 0.92);
        ctx.audio?.play('woodClack', 0.9);
        scoreNum += 10;
        return true;
      }
      return true;
    }

    function placeFromHotbar() {
      if (!hitTarget.hit || !hitTarget.place) return false;
      const slot = HOTBAR_SLOTS[activeSlot] || HOTBAR_SLOTS[1];
      const placeSlot = slot.mode === 'place' ? slot : HOTBAR_SLOTS[3]; // default to torch if on pickaxe
      const itemKey = placeSlot.itemKey;
      const have = inventory[itemKey] || 0;
      if (have <= 0) {
        showBanner(`Out of ${itemKey}! Mine blocks or press C to craft.`);
        ctx.audio?.play('bump', 0.55);
        return false;
      }

      const [px, py, pz] = hitTarget.place;
      // Prevent placing solid block directly inside player capsule
      if (BLOCKS[placeSlot.blockId]?.solid) {
        const dx = Math.abs(player.x - (px + 0.5));
        const dz = Math.abs(player.z - (pz + 0.5));
        if (dx < player.radius + 0.48 && dz < player.radius + 0.48 && py >= Math.floor(player.y) && py <= Math.floor(player.y + player.height)) {
          return false;
        }
      }

      if (setBlockWorld(px, py, pz, placeSlot.blockId, true)) {
        inventory[itemKey] = have - 1;
        if (placeSlot.blockId === 14) onboarding.beat3Done = true;
        playVoxelSpatialSfx(px + 0.5, py + 0.5, pz + 0.5, placeSlot.blockId, 0.72);
        ctx.audio?.play(placeSlot.blockId === 13 ? 'splash' : 'putt', 0.9);
        scoreNum += 5;
        return true;
      }
      return false;
    }

    function triggerPrimarySwing() {
      if (!swingWindow.trigger()) return;
      const hitEnemy = tryDamageEnemiesInArc();
      if (!hitEnemy) {
        mineTargetBlock(0.65);
      }
    }

    // ========================================================================
    // PLAYER DAMAGE & 3-FAILURE DYNAMIC MERCY ASSIST (guardian_lantern_ward)
    // ========================================================================
    function applyPlayerDamage(amount) {
      if (player.hurtCd > 0) return;
      player.hurtCd = 0.75;

      if (mercyShieldHits > 0) {
        mercyShieldHits -= 1;
        closeCalls += 1;
        lastDeedEvent = 'close_call';
        juiceBus.triggerHitstop(52);
        juiceBus.addTrauma(0.32);
        spawnBurst({ x: player.x, y: player.y + 1.0, z: player.z }, 0xfde047, 22, 6.2);
        ctx.audio?.play('crystalChime');
        showBanner('Guardian Lantern Ward absorbed the blow!');
        return;
      }

      player.hp -= amount;
      juiceBus.addTrauma(0.48);
      juiceBus.triggerGamepadRumble({ durationMs: 140, weakMagnitude: 0.5, strongMagnitude: 0.8 });
      ctx.audio?.play('bump', 1.2);

      if (player.hp > 0 && player.hp <= 25) {
        closeCalls += 1;
        lastDeedEvent = 'close_call';
      }

      if (player.hp <= 0) {
        consecutiveFailures += 1;
        activeBoss.active = false;
        bossRig.visible = false;
        placePlayerOnSafeSurface(0.5, 1.5);

        if (consecutiveFailures >= MERCY_ASSIST_POLICY_V1.triggerConsecutiveFailures) {
          const grant = MERCY_ASSIST_POLICY_V1.grants.G01;
          mercyShieldHits = grant.shieldHits;
          inventory.torch = (inventory.torch || 0) + 4;
          showBanner(`Mercy Assist Active: ${grant.desc} (+4 torches)!`, 4.8);
        } else {
          showBanner('Rescued back to Village Hearth! Heal up and retry.', 3.4);
        }
      }
    }

    // ========================================================================
    // INITIALIZE WORLD
    // ========================================================================
    initFreshCampaignState();
    const loaded = tryLoadMemoryCard();
    if (!loaded) {
      placePlayerOnSafeSurface(0.5, 1.5);
    }

    function resetWorld() {
      juiceBus.setCalmMode(comfortMode);
      swingWindow.reset();
      initFreshCampaignState();
      clearAllChunks();
      placePlayerOnSafeSurface(0.5, 1.5);
      showBanner('Frontier Reset — Mine the glowing oak ahead!');
    }

    // ========================================================================
    // PER-FRAME UPDATE LOOP
    // ========================================================================
    const lookDir = new THREE.Vector3();
    const tmpColorA = new THREE.Color();
    const tmpColorB = new THREE.Color();

    function updateAtmosphereAndDayNight(dt) {
      // 360-second day/night cycle
      dayTimeS = (dayTimeS + dt) % VOXEL_ABI.DAY_CYCLE_SECONDS;
      const dayPhase = (dayTimeS / VOXEL_ABI.DAY_CYCLE_SECONDS) * Math.PI * 2;
      const sunElev = Math.sin(dayPhase); // +1 noon, -1 midnight
      const daylight = clamp((sunElev + 0.25) / 1.15, 0.08, 1.0);
      sunUniform.value = daylight;

      // Smooth biome atmosphere interpolation across all 5 PS2 chapters
      currentBiomeIdx = sampleVoxelBiomeIndex(player.x, player.z);
      smoothBiomeF += (currentBiomeIdx - smoothBiomeF) * Math.min(1, dt * 1.4);
      const presets = PS2_CHAPTER_ATMOSPHERE_PRESETS.voxel;
      const i0 = clamp(Math.floor(smoothBiomeF), 0, presets.length - 1);
      const i1 = clamp(i0 + 1, 0, presets.length - 1);
      const frac = clamp(smoothBiomeF - i0, 0, 1);
      const atmo = interpolateAtmospherePreset(presets[i0], presets[i1], frac);

      // Night darkening blended cleanly with chapter fog & sky gradient (zero GC alloc)
      const nightMul = 0.24 + 0.76 * daylight;
      tmpColorA.setHex(atmo.fogColor).multiplyScalar(nightMul);
      if (scene.background && scene.background.isColor) scene.background.copy(tmpColorA);
      else scene.background = tmpColorA.clone();
      if (scene.fog && scene.fog.isFog) {
        scene.fog.color.copy(tmpColorA);
        scene.fog.near = atmo.fogNearFar[0];
        scene.fog.far = atmo.fogNearFar[1];
      }

      if (skyDome && typeof skyDome.setColors === 'function') {
        const sTop = tmpColorB.setHex(atmo.skyGradient[0]).multiplyScalar(nightMul).getHex();
        const sMid = tmpColorB.setHex(atmo.skyGradient[1]).multiplyScalar(nightMul).getHex();
        const sBot = tmpColorB.setHex(atmo.skyGradient[2]).multiplyScalar(nightMul).getHex();
        skyDome.setColors(sTop, sMid, sBot);
      }

      // Sun orbit & tint
      const sx = player.x + atmo.sunDirTint.dir[0] * Math.cos(dayPhase * 0.5);
      const sy = Math.max(8, 28 * Math.max(0.15, sunElev + 0.35));
      const sz = player.z + atmo.sunDirTint.dir[2];
      sun.position.set(sx, sy, sz);
      sun.color.setHex(atmo.sunDirTint.tint);
      sun.intensity = 0.32 + 1.55 * daylight;
      hemi.intensity = 0.35 + 0.65 * daylight;
      if (skyDome?.material?.uniforms?.uSunDir) {
        skyDome.material.uniforms.uSunDir.value.set(sx - player.x, sy, sz - player.z).normalize();
      }

      // Water wave amplitude
      waterUniforms.uTime.value = elapsed;
      waterUniforms.uWaveAmp.value = atmo.waterWaveAmp;

      // Weather particles (clear / snow / spores / rain)
      const wType = atmo.weatherParticles;
      if (wType === 'clear') {
        weatherMat.opacity = Math.max(0, weatherMat.opacity - dt * 2.0);
      } else {
        weatherMat.opacity = Math.min(comfortMode ? 0.42 : 0.78, weatherMat.opacity + dt * 1.4);
        if (wType === 'snow') {
          weatherMat.color.setHex(0xe0f2fe);
          weatherMat.size = 0.28;
        } else if (wType === 'spores') {
          weatherMat.color.setHex(0x5eead4);
          weatherMat.size = 0.34;
        } else {
          weatherMat.color.setHex(0xc4b5fd);
          weatherMat.size = 0.22;
        }
        const fallSpeed = wType === 'rain' ? 14.0 : wType === 'snow' ? 2.4 : -0.65;
        for (let i = 0; i < WEATHER_COUNT; i++) {
          const i3 = i * 3;
          weatherPos[i3 + 1] -= fallSpeed * dt;
          if (wType === 'spores' || wType === 'snow') {
            weatherPos[i3] += Math.sin(elapsed * 1.4 + weatherSeed[i]) * dt * 0.9;
          }
          if (weatherPos[i3 + 1] < -4) weatherPos[i3 + 1] = 20;
          if (weatherPos[i3 + 1] > 22) weatherPos[i3 + 1] = -2;
        }
        weatherPoints.position.set(player.x, player.y, player.z);
        weatherGeo.attributes.position.needsUpdate = true;
      }

      return { daylight, atmo };
    }

    function updateNocturnalMobs(dt, daylight) {
      const isNight = daylight < 0.42;
      const surfH = sampleVoxelTerrainHeight(Math.floor(player.x), Math.floor(player.z), WORLD_SEED);
      const inDarkCave = player.y < surfH - 4;
      const allowSpawn = (isNight || inDarkCave) && !activeBoss.active;

      for (let i = 0; i < mobs.length; i++) {
        const m = mobs[i];
        if (!m.active) {
          if (allowSpawn && Math.random() < dt * 0.22) {
            const ang = Math.random() * Math.PI * 2;
            const rad = 11 + Math.random() * 6;
            const mx = player.x + Math.cos(ang) * rad;
            const mz = player.z + Math.sin(ang) * rad;
            const my = sampleVoxelTerrainHeight(Math.floor(mx), Math.floor(mz), WORLD_SEED) + 1;
            m.active = true;
            m.x = mx;
            m.y = my;
            m.z = mz;
            m.vx = 0;
            m.vz = 0;
            m.hp = 40;
            m.attackCd = 1.2;
            m.rig.position.set(mx, my, mz);
            m.rig.visible = true;
          }
          continue;
        }

        // Despawn if sunrise or far away
        const dx = player.x - m.x;
        const dz = player.z - m.z;
        const dist = Math.hypot(dx, dz);
        if ((!allowSpawn && dist > 8) || dist > 36) {
          m.active = false;
          m.rig.visible = false;
          continue;
        }

        m.attackCd = Math.max(0, m.attackCd - dt);
        const speed = 2.75;
        if (dist > 1.35) {
          m.vx = m.vx * 0.85 + (dx / dist) * speed * 0.15;
          m.vz = m.vz * 0.85 + (dz / dist) * speed * 0.15;
        }
        m.x += m.vx * dt;
        m.z += m.vz * dt;
        m.vx *= Math.pow(0.2, dt);
        m.vz *= Math.pow(0.2, dt);
        const groundY = sampleVoxelTerrainHeight(Math.floor(m.x), Math.floor(m.z), WORLD_SEED) + 1;
        m.y += (groundY - m.y) * Math.min(1, dt * 8);

        m.rig.position.set(m.x, m.y + Math.sin(elapsed * 5 + i) * 0.08, m.z);
        m.rig.rotation.y = Math.atan2(dx, dz);

        if (dist < 1.55 && m.attackCd <= 0) {
          m.attackCd = 1.45;
          applyPlayerDamage(14);
        }
      }
    }

    function updateActiveBoss(dt) {
      if (!activeBoss.active) return;
      const spec = activeBoss.spec;
      const hpRatio = activeBoss.hp / Math.max(1, activeBoss.maxHp);
      activeBoss.phase = spec.phases >= 3 && hpRatio < 0.38 ? 3 : hpRatio < 0.68 ? 2 : 1;

      const dx = player.x - activeBoss.x;
      const dz = player.z - activeBoss.z;
      const dist = Math.max(0.01, Math.hypot(dx, dz));
      const { armL, armR, crown, telegraphRing, ringMat } = bossRig.userData;

      crown.rotation.y += dt * (1.8 + activeBoss.phase * 1.1);
      bossRig.rotation.y = Math.atan2(dx, dz);

      if (activeBoss.state === 'stalk') {
        const moveSpd = 2.2 + activeBoss.phase * 0.65;
        if (dist > 3.2) {
          activeBoss.x += (dx / dist) * moveSpd * dt;
          activeBoss.z += (dz / dist) * moveSpd * dt;
        }
        ringMat.opacity = 0;
        armL.rotation.x = Math.sin(elapsed * 5) * 0.3;
        armR.rotation.x = -Math.sin(elapsed * 5) * 0.3;

        activeBoss.stateT -= dt;
        if (activeBoss.stateT <= 0) {
          // Strict 18-frame telegraph (0.30s at 60Hz) before charge/shockwave!
          activeBoss.state = 'telegraph';
          activeBoss.telegraphFramesLeft = spec.telegraphFrames || 18;
          activeBoss.stateT = activeBoss.telegraphFramesLeft / 60;
          activeBoss.chargeDx = dx / dist;
          activeBoss.chargeDz = dz / dist;
          ctx.audio?.play('bellToll', 0.7);
        }
      } else if (activeBoss.state === 'telegraph') {
        activeBoss.stateT -= dt;
        activeBoss.telegraphFramesLeft = Math.max(0, Math.ceil(activeBoss.stateT * 60));
        // Clear visual telegraph: arms raised high + pulsing crimson shockwave ring
        armL.rotation.x = -2.2;
        armR.rotation.x = -2.2;
        const pulse = 1 - clamp(activeBoss.stateT / 0.3, 0, 1);
        ringMat.opacity = 0.25 + pulse * 0.65;
        telegraphRing.scale.setScalar(0.8 + pulse * 0.65);

        if (activeBoss.stateT <= 0) {
          activeBoss.state = activeBoss.phase >= 2 && dist < 5.5 ? 'shockwave' : 'charge';
          activeBoss.stateT = activeBoss.state === 'shockwave' ? 0.36 : 0.48;
          if (activeBoss.state === 'shockwave') {
            juiceBus.addTrauma(0.35);
            debrisBurst.spawn({ x: activeBoss.x, y: activeBoss.y + 0.4, z: activeBoss.z }, 0xf43f5e, 18, 6.8);
            playVoxelSpatialSfx(activeBoss.x, activeBoss.y + 0.5, activeBoss.z, 11, 1.0);
            if (dist < 4.6) applyPlayerDamage(22);
          }
        }
      } else if (activeBoss.state === 'charge') {
        const dashSpd = 9.8 + activeBoss.phase * 1.4;
        activeBoss.x += activeBoss.chargeDx * dashSpd * dt;
        activeBoss.z += activeBoss.chargeDz * dashSpd * dt;
        armL.rotation.x = -1.2;
        armR.rotation.x = -1.2;
        ringMat.opacity = Math.max(0, ringMat.opacity - dt * 3);
        if (dist < 2.2) applyPlayerDamage(20);
        activeBoss.stateT -= dt;
        if (activeBoss.stateT <= 0) {
          activeBoss.state = 'recover';
          activeBoss.stateT = 0.85;
        }
      } else if (activeBoss.state === 'shockwave') {
        ringMat.opacity = Math.max(0, ringMat.opacity - dt * 2.5);
        armL.rotation.x = 0.5;
        armR.rotation.x = 0.5;
        activeBoss.stateT -= dt;
        if (activeBoss.stateT <= 0) {
          activeBoss.state = 'recover';
          activeBoss.stateT = 0.75;
        }
      } else {
        // Recover window for player counter-attack
        armL.rotation.x = 0.25;
        armR.rotation.x = 0.25;
        ringMat.opacity = 0;
        activeBoss.stateT -= dt;
        if (activeBoss.stateT <= 0) {
          activeBoss.state = 'stalk';
          activeBoss.stateT = Math.max(1.0, 2.0 - activeBoss.phase * 0.28);
        }
      }

      const groundY = sampleVoxelTerrainHeight(Math.floor(activeBoss.x), Math.floor(activeBoss.z), WORLD_SEED) + 1;
      activeBoss.y += (groundY - activeBoss.y) * Math.min(1, dt * 10);
      bossRig.position.set(activeBoss.x, activeBoss.y, activeBoss.z);
    }

    function updateOnboardingGlyphs(dt) {
      // Zero-text 3-beat sightline onboarding (dissolve smoothly when verb executes!)
      const b1Target = onboarding.beat1Done ? 0 : 0.95;
      const b2Target = onboarding.beat1Done && !onboarding.beat2Done ? 0.95 : 0;
      const b3Target = onboarding.beat2Done && !onboarding.beat3Done ? 0.95 : 0;
      glyphMat1.opacity += (b1Target - glyphMat1.opacity) * Math.min(1, dt * 6);
      glyphMat2.opacity += (b2Target - glyphMat2.opacity) * Math.min(1, dt * 6);
      glyphMat3.opacity += (b3Target - glyphMat3.opacity) * Math.min(1, dt * 6);
      glyphSprite1.visible = glyphMat1.opacity > 0.02;
      glyphSprite2.visible = glyphMat2.opacity > 0.02;
      glyphSprite3.visible = glyphMat3.opacity > 0.02;
      const bob = Math.sin(elapsed * 3.4) * 0.22;
      glyphSprite1.position.y = oakSurfY + 4.4 + bob;
      glyphSprite2.position.y = oakSurfY + 3.2 + bob;
      glyphSprite3.position.y = oakSurfY + 2.8 + bob;
    }

    function buildHudSubtitle(elderLine, nearElder) {
      if (statusBannerT > 0 && statusBanner) return statusBanner;
      if (nearElder) return elderLine;
      if (activeBoss.active) {
        return `⚔ ${activeBoss.spec.id} P${activeBoss.phase} · HP ${Math.max(0, Math.ceil(activeBoss.hp))}/${activeBoss.maxHp}${activeBoss.state === 'telegraph' ? ' · [DODGE!]' : ''}`;
      }
      const craftReady = findNextCraftableRecipe();
      if (craftReady) {
        return `⚒ READY [C]: Craft ${craftReady.id.replace('rcp_', '')} (Tier ${craftReady.tier})`;
      }
      const goal = findNextGoalRecipe();
      const missing = Object.entries(goal.inputs)
        .filter(([k, v]) => (inventory[k] || 0) < v)
        .map(([k, v]) => `${k} ${inventory[k] || 0}/${v}`)
        .join(' · ');
      return `${BIOMES[currentBiomeIdx].name} · Goal ${goal.id.replace('rcp_', '')}: ${missing || 'Ready'}`;
    }

    return {
      update(rawDt, input) {
        const frame = juiceBus.consumeFrameDt(rawDt);
        const simDt = frame.simDt;
        const cDt = Math.min(0.05, Math.max(0.001, rawDt));
        elapsed += simDt;
        if (statusBannerT > 0) statusBannerT = Math.max(0, statusBannerT - cDt);
        if (player.hurtCd > 0) player.hurtCd = Math.max(0, player.hurtCd - simDt);

        // Sync spatial audio enabled state with deck audio
        if (ctx.audio && typeof ctx.audio.isEnabled === 'function') {
          spatialAudio.setEnabled(ctx.audio.isEnabled());
        }

        const keys = input?.keys;
        const gp = input?.gamepad || Showcase3DCore.pollGamepad();

        // Yaw & pitch look controls (Q/E or Gamepad Right Stick)
        const turnL = Boolean(keys?.has?.('KeyQ') || keys?.has?.('q'));
        const turnR = Boolean(keys?.has?.('KeyE') || keys?.has?.('e'));
        if (turnL) player.yaw += 2.15 * simDt;
        if (turnR) player.yaw -= 2.15 * simDt;
        if (gp.connected && Math.abs(gp.rx) > 0.14) player.yaw -= gp.rx * 2.4 * simDt;
        if (gp.connected && Math.abs(gp.ry) > 0.14) {
          player.pitch = clamp(player.pitch - gp.ry * 1.6 * simDt, -1.25, 1.25);
        }

        // Movement vector in camera horizontal basis (proportional Left-Stick analog + Keyboard)
        const kbF = (keys?.has?.('KeyW') || (!coopMode && keys?.has?.('ArrowUp')) ? 1 : 0) - (keys?.has?.('KeyS') || (!coopMode && keys?.has?.('ArrowDown')) ? 1 : 0);
        const kbS = (keys?.has?.('KeyD') || (!coopMode && keys?.has?.('ArrowRight')) ? 1 : 0) - (keys?.has?.('KeyA') || (!coopMode && keys?.has?.('ArrowLeft')) ? 1 : 0);
        const anaF = Number.isFinite(input?.ay) && Math.abs(input.ay) > 0.05 ? input.ay : ((input?.up ? 1 : 0) - (input?.down ? 1 : 0));
        const anaS = Number.isFinite(input?.ax) && Math.abs(input.ax) > 0.05 ? input.ax : ((input?.right ? 1 : 0) - (input?.left ? 1 : 0));
        const moveF = Math.abs(anaF) > Math.abs(kbF) ? anaF : kbF;
        const moveS = Math.abs(anaS) > Math.abs(kbS) ? anaS : kbS;

        const fwdX = -Math.sin(player.yaw);
        const fwdZ = -Math.cos(player.yaw);
        const rightX = Math.cos(player.yaw);
        const rightZ = -Math.sin(player.yaw);
        let dirX = fwdX * moveF + rightX * moveS;
        let dirZ = fwdZ * moveF + rightZ * moveS;
        const len = Math.hypot(dirX, dirZ);
        if (len > 1.0) {
          dirX /= len;
          dirZ /= len;
        }
        if (len < 0.08) gamepadSprintToggle = false;
        const sprinting = Boolean(keys?.has?.('ShiftLeft') || keys?.has?.('ShiftRight') || input?.sprint || gamepadSprintToggle);
        const inWater = getBlockWorld(Math.floor(player.x), Math.floor(player.y + 0.4), Math.floor(player.z)) === 13;
        const moveSpeed = inWater ? 3.8 : sprinting ? 8.2 : 5.6;

        player.vx = dirX * moveSpeed;
        player.vz = dirZ * moveSpeed;

        // Gravity, swimming buoyancy & coyote jump (Space or Gamepad A)
        const jumpInput = Boolean(keys?.has?.('Space') || input?.jump || input?.action || gp?.a);
        if (inWater) {
          player.vy = clamp(player.vy - 6.5 * simDt, -3.5, 4.8);
          if (jumpInput) player.vy = 4.6;
        } else {
          player.vy -= 22.0 * simDt;
          if (player.grounded) player.coyoteT = 0.12;
          else player.coyoteT = Math.max(0, player.coyoteT - simDt);

          if (jumpInput && player.coyoteT > 0) {
            player.vy = 8.4;
            player.grounded = false;
            player.coyoteT = 0;
            ctx.audio?.play('jump');
          }
        }

        // Continuous gamepad hold-to-mine (RT or held X) & hold-to-place cooldown (LT)
        if (placeRepeatCd > 0) placeRepeatCd = Math.max(0, placeRepeatCd - simDt);
        if (gp.connected && (gp.rtPressed || (gp.x && hitTarget.hit))) {
          if (swingWindow.getState() === 'idle' || swingWindow.canCancel()) {
            swingWindow.trigger();
            tryDamageEnemiesInArc();
          }
          if (hitTarget.hit) {
            mineTargetBlock(simDt * 2.4);
          }
        }
        if (gp.connected && gp.ltPressed && placeRepeatCd <= 0) {
          if (placeFromHotbar()) placeRepeatCd = 0.24;
        }

        // Deterministic Swept-Capsule Voxel Collision
        resolveSweptCapsuleVoxels(player, isSolidWorld, simDt);
        if (player.y < 2.2) {
          placePlayerOnSafeSurface(player.x, player.z);
        }

        // Stream 5x5 active chunks around player
        updateStreamingWindow(player.x, player.z);
        stepWaterCellularAutomata(simDt);
        if (torchesDirty) rebuildTorchInstances();

        // Step swing action frame window (Startup -> Active -> Cancelable Recovery)
        const swingState = swingWindow.step(simDt);
        const swingAngle =
          swingState === 'startup'
            ? -0.45
            : swingState === 'active'
              ? 0.95
              : swingState === 'recovery'
                ? 0.25
                : 0;

        // Camera rig + Trauma-squared shake + Sprint FOV kick
        const boostRatio = sprinting && len > 0.1 ? 1.0 : 0.0;
        const camRig = juiceBus.sampleCameraRig(cDt, boostRatio);
        if (Math.abs(camera.fov - camRig.fovDeg) > 0.05) {
          camera.fov = camRig.fovDeg;
          camera.updateProjectionMatrix();
        }

        const eyeX = player.x;
        const eyeY = player.y + 1.52;
        const eyeZ = player.z;
        const camYaw = player.yaw + camRig.shakeYaw;
        const camPitch = clamp(player.pitch + camRig.shakePitch, -1.35, 1.35);

        lookDir.set(
          -Math.sin(camYaw) * Math.cos(camPitch),
          Math.sin(camPitch),
          -Math.cos(camYaw) * Math.cos(camPitch)
        ).normalize();

        if (thirdPerson) {
          playerRig.visible = true;
          fpToolGroup.visible = false;
          const distBack = 5.2;
          const camX = eyeX - lookDir.x * distBack;
          const camY = eyeY + 1.15 - lookDir.y * distBack * 0.65;
          const camZ = eyeZ - lookDir.z * distBack;
          camera.position.set(camX, camY, camZ);
          camera.lookAt(eyeX + lookDir.x * 2.5, eyeY + lookDir.y * 2.5, eyeZ + lookDir.z * 2.5);
          camera.rotation.z += camRig.shakeRoll;

          playerRig.position.set(player.x, player.y, player.z);
          playerRig.rotation.y = player.yaw + Math.PI;
          const stride = len > 0.1 ? Math.sin(elapsed * (sprinting ? 12 : 8.5)) * 0.55 : 0;
          playerRig.userData.legL.rotation.x = stride;
          playerRig.userData.legR.rotation.x = -stride;
          playerRig.userData.armPivot.rotation.x = -stride * 0.5 - swingAngle * 1.1;
        } else {
          playerRig.visible = false;
          fpToolGroup.visible = true;
          camera.position.set(eyeX, eyeY, eyeZ);
          camera.lookAt(eyeX + lookDir.x, eyeY + lookDir.y, eyeZ + lookDir.z);
          camera.rotation.z += camRig.shakeRoll;
          fpToolGroup.rotation.x = -swingAngle * 0.9;
          fpToolGroup.position.y = Math.sin(elapsed * (len > 0.1 ? 9 : 2)) * (len > 0.1 ? 0.025 : 0.006);
        }

        // Update 3D Spatial Audio Listener
        spatialAudio.updateListener([eyeX, eyeY, eyeZ], [lookDir.x, lookDir.y, lookDir.z], [0, 1, 0]);

        // Amanatides-Woo DDA Raycast for Block Selection Wireframe
        hitTarget = raycastVoxelsDDA([eyeX, eyeY, eyeZ], [lookDir.x, lookDir.y, lookDir.z], 6.5, isTargetableWorld);
        if (hitTarget.hit) {
          const [bx, by, bz] = hitTarget.block;
          selBox.position.set(bx + 0.5, by + 0.5, bz + 0.5);
          selBox.visible = true;
          if (miningProgress > 0.05 && miningTargetKey === `${bx},${by},${bz}`) {
            mineOverlay.position.set(bx + 0.5, by + 0.5, bz + 0.5);
            mineMat.opacity = clamp(miningProgress * 0.75, 0.15, 0.75);
            mineOverlay.visible = true;
          } else {
            mineOverlay.visible = false;
          }
        } else {
          selBox.visible = false;
          mineOverlay.visible = false;
        }

        // Mercy Ward Orbit Animation
        wardGroup.visible = mercyShieldHits > 0;
        if (wardGroup.visible) {
          wardGroup.position.set(
            player.x + Math.cos(elapsed * 2.6) * 0.95,
            player.y + 1.25 + Math.sin(elapsed * 3.5) * 0.18,
            player.z + Math.sin(elapsed * 2.6) * 0.95
          );
          wardHalo.pulse(elapsed, 3.2, 0.15);
        }

        // Village Elder Animation & Context-Aware Memory-Card Ink Dialogue
        elderRig.userData.halo.pulse(elapsed, 2.5, 0.14);
        elderRig.rotation.y = Math.atan2(player.x - elderX, player.z - elderZ);
        const nearElder = Math.hypot(player.x - elderX, player.z - elderZ) < 4.8;
        const elderDialogue = evaluateHubNpcDialogue(
          'voxel_village_elder',
          {
            bossesDefeated: defeatedBosses.size,
            craftingTier,
            closeCalls,
            lastEvent: lastDeedEvent
          },
          lang
        );

        // Update Atmosphere, Day/Night, Mobs, Boss, Onboarding, Particles
        const { daylight } = updateAtmosphereAndDayNight(simDt);
        updateNocturnalMobs(simDt, daylight);
        updateActiveBoss(simDt);
        updateOnboardingGlyphs(simDt);
        debrisBurst.update(cDt);
        eraPipeline.update(cDt);
        updateParticles(cDt);

        // Optional PS2 post-processing pipeline hook if host supplies one
        if (ctx.ps2Pipeline && typeof ctx.ps2Pipeline.render === 'function') {
          ctx.ps2Pipeline.render(renderer, scene, camera);
        } else {
          renderer.render(scene, camera);
        }

        // HUD Update
        const durStr = Number.isFinite(toolDurability) ? `${toolDurability}/${TOOLS[equippedTool].durability}` : '∞';
        const sigils = countSigils();
        const slotMeta = HOTBAR_SLOTS[activeSlot] || HOTBAR_SLOTS[0];
        const slotCount = slotMeta.itemKey ? `(${inventory[slotMeta.itemKey] || 0})` : `(${durStr})`;
        ctx.onHud?.({
          score: `${sigils}/5 Sigils · HP ${Math.max(0, Math.ceil(player.hp))} · ${equippedTool} ${durStr}`,
          sub: buildHudSubtitle(elderDialogue.text, nearElder),
          stage,
          maxStage,
          stars,
          scoreNum,
          activeSlot,
          medal: stars >= 3 ? 'Gold' : stars === 2 ? 'Silver' : 'Bronze',
          victory,
          extraHud: `${slotMeta.label}${slotCount} · Tier ${craftingTier} · ${thirdPerson ? '3P' : '1P'} · ${daylight > 0.42 ? '☀' : '☾'}`
        });
      },

      onPointerMove(ndcX, ndcY, dragging) {
        if (dragging) {
          if (prevPointerX !== null && prevPointerY !== null) {
            const dx = ndcX - prevPointerX;
            const dy = ndcY - prevPointerY;
            pointerDownMoved += Math.hypot(dx, dy);
            player.yaw -= dx * 2.4;
            player.pitch = clamp(player.pitch + dy * 1.65, -1.25, 1.25);
          }
          prevPointerX = ndcX;
          prevPointerY = ndcY;
          isPointerDragging = true;
        } else {
          prevPointerX = null;
          prevPointerY = null;
          isPointerDragging = false;
        }
      },

      onPointerDown(ndcX, ndcY, btnOrNormX, _normY, isRight) {
        prevPointerX = ndcX;
        prevPointerY = ndcY;
        pointerDownMoved = 0;
        const rightClick =
          typeof isRight === 'boolean'
            ? isRight
            : btnOrNormX === 2 || btnOrNormX === true;

        if (rightClick) {
          placeFromHotbar();
        } else {
          const slot = HOTBAR_SLOTS[activeSlot];
          if (slot && slot.mode === 'place' && !activeBoss.active && (inventory[slot.itemKey] || 0) > 0) {
            placeFromHotbar();
          } else {
            triggerPrimarySwing();
          }
        }
      },

      onPointerUp() {
        isPointerDragging = false;
        prevPointerX = null;
        prevPointerY = null;
      },

      onGamepadButton(btn) {
        if (btn === 'lb') {
          activeSlot = (activeSlot + HOTBAR_SLOTS.length - 1) % HOTBAR_SLOTS.length;
          ctx.audio?.play('marimbaNote', activeSlot);
          const sm = HOTBAR_SLOTS[activeSlot];
          showBanner(`Hotbar: ${sm.label}${sm.itemKey ? ` (${inventory[sm.itemKey] || 0})` : ''}`, 1.8);
        } else if (btn === 'rb') {
          activeSlot = (activeSlot + 1) % HOTBAR_SLOTS.length;
          ctx.audio?.play('marimbaNote', activeSlot);
          const sm = HOTBAR_SLOTS[activeSlot];
          showBanner(`Hotbar: ${sm.label}${sm.itemKey ? ` (${inventory[sm.itemKey] || 0})` : ''}`, 1.8);
        } else if (btn === 'rtPressed') {
          triggerPrimarySwing();
        } else if (btn === 'ltPressed' || btn === 'east') {
          placeFromHotbar();
          placeRepeatCd = 0.26;
        } else if (btn === 'west') {
          const nearNpcOrBench =
            Math.hypot(player.x - elderX, player.z - elderZ) < 4.8 ||
            Math.hypot(player.x - (-2.5), player.z - (-5.5)) < 4.2;
          if (nearNpcOrBench && !activeBoss.active) {
            interactContext();
          } else {
            triggerPrimarySwing();
          }
        } else if (btn === 'north') {
          craftSelectedOrNext();
        } else if (btn === 'dpadLeft') {
          cycleRecipeSelection(-1);
        } else if (btn === 'dpadRight') {
          cycleRecipeSelection(1);
        } else if (btn === 'dpadUp') {
          interactContext();
        } else if (btn === 'dpadDown') {
          awakenNearestShrineBoss();
        } else if (btn === 'l3') {
          gamepadSprintToggle = !gamepadSprintToggle;
          showBanner(gamepadSprintToggle ? 'Sprint: ON' : 'Sprint: OFF', 1.4);
        } else if (btn === 'r3' || btn === 'select') {
          thirdPerson = !thirdPerson;
          showBanner(thirdPerson ? 'Camera: 3rd-Person' : 'Camera: First-Person', 1.8);
        } else if (btn === 'start') {
          saveMemoryCard(false);
        }
      },

      onKeyDown(code) {
        if (code === 'KeyC') craftNextUnlocked();
        else if (code === 'KeyV') {
          thirdPerson = !thirdPerson;
          showBanner(thirdPerson ? 'Camera: 3rd-Person' : 'Camera: First-Person');
        } else if (code === 'KeyB' || code === 'KeyP') placeFromHotbar();
        else if (code === 'KeyF') triggerPrimarySwing();
        else if (code === 'KeyR') awakenNearestShrineBoss();
        else if (code === 'Digit1') activeSlot = 0;
        else if (code === 'Digit2') activeSlot = 1;
        else if (code === 'Digit3') activeSlot = 2;
        else if (code === 'Digit4') activeSlot = 3;
        else if (code === 'Digit5') activeSlot = 4;
        else if (code === 'Digit6') activeSlot = 5;
      },

      onAction(id) {
        if (id === 'craft-next' || id === 'KeyC') craftNextUnlocked();
        else if (id === 'toggle-cam' || id === 'KeyV') {
          thirdPerson = !thirdPerson;
          showBanner(thirdPerson ? 'Camera: 3rd-Person' : 'Camera: First-Person');
        } else if (id === 'summon-boss') awakenNearestShrineBoss();
        else if (id === 'place-block' || id === 'KeyB') placeFromHotbar();
        else if (id === 'save-card') saveMemoryCard(false);
        else if (id === 'KeyF') triggerPrimarySwing();
        else if (id === 'lang-es') lang = 'es';
        else if (id === 'lang-en') lang = 'en';
      },

      setMaterial(idx) {
        if (typeof idx === 'number' && idx >= 0 && idx < HOTBAR_SLOTS.length) {
          activeSlot = idx;
          ctx.audio?.play('marimbaNote', idx);
        }
      },

      setCoop(v) {
        coopMode = Boolean(v);
      },

      setComfort(v) {
        comfortMode = Boolean(v);
        juiceBus.setCalmMode(comfortMode);
        spatialAudio.setCalmMode(comfortMode);
      },

      nextStage() {
        stage = (stage % maxStage) + 1;
        const sh = SHRINE_LOCATIONS[stage - 1] || SHRINE_LOCATIONS[0];
        placePlayerOnSafeSurface(sh.wx - 5.5, sh.wz + 5.5);
        showBanner(`Warped to Biome ${stage}: ${sh.biome.name}`);
      },

      reset: resetWorld,

      getStats() {
        const rInfo = renderer.info;
        return {
          webgl2: studio.isWebGL2,
          genreId: 'G01',
          eraId: ERA_IDS.ERA_III,
          eraLabel: ERA_PROFILES[ERA_IDS.ERA_III].label,
          accessTier: ACCESS_TIERS.FREE_FOREVER,
          accessBadge: ACCESS_BADGES.FREE_FOREVER,
          eraTelemetry: eraPipeline.getTelemetry(),
          meshCount: studio.countMeshes(),
          stage,
          maxStage,
          stars,
          scoreNum,
          activeChunks: chunkMap.size,
          biome: BIOMES[currentBiomeIdx].id,
          craftingTier,
          equippedTool,
          toolDurability: Number.isFinite(toolDurability) ? toolDurability : -1,
          bossesDefeated: defeatedBosses.size,
          sigils: countSigils(),
          mercyWardActive: mercyShieldHits > 0,
          onboardingBeatsDone: (onboarding.beat1Done ? 1 : 0) + (onboarding.beat2Done ? 1 : 0) + (onboarding.beat3Done ? 1 : 0),
          workerMode: meshWorker.mode,
          rapierBackend,
          coopMode,
          lastMeshMs: Number(lastMeshMs.toFixed(2)),
          calls: rInfo.render.calls,
          triangles: rInfo.render.triangles,
          geometries: rInfo.memory.geometries,
          textures: rInfo.memory.textures,
          activeGlbCount: glbTracker.getLoadedCount(),
          memory: {
            geometries: rInfo.memory.geometries,
            textures: rInfo.memory.textures,
            calls: rInfo.render.calls,
            triangles: rInfo.render.triangles
          }
        };
      },

      dispose() {
        chronoFeelVisuals.dispose();
        eraPipeline.dispose();
        meshWorker.dispose();
        clearAllChunks();
        debrisBurst.dispose();
        juiceBus.dispose();
        spatialAudio.dispose();
        glbTracker.dispose();
        voxelTex.dispose();
        woodTex.dispose();
        runeTex.dispose();
        warpStoneTex.dispose();
        glyphTexMine.dispose();
        glyphTexCraft.dispose();
        glyphTexTorch.dispose();
        chunkMat.dispose();
        waterMat.dispose();
        studio.dispose();
      }
    };
  }
};
