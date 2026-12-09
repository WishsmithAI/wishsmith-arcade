// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Canonical CampaignCartridgeABI v1: shared byte-identical physics, progression,
// crafting DAG, 25-level platformer spline, 20-sortie 4-force flight, and G20 Calm/AAC
// contract for WebGL2 Three.js + Rapier3D kernels and sub-5ms headless playthrough provers.

export const ABI_VERSION = 'wishsmith.campaign_cartridge_abi/v1';
export const FIXED_DT = 1 / 120;
export const GRAVITY_STD = 9.81;

export function mulberry32(seed) {
  let a = (Number(seed) >>> 0) || 1;
  return function nextRand() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

// ============================================================================
// 1. FLAGSHIP #1 (G01): VOXEL SURVIVAL KERNEL ABI & 4-TIER PETRI CRAFTING DAG
// ============================================================================

export const VOXEL_ABI = Object.freeze({
  CHUNK_X: 16,
  CHUNK_Y: 64,
  CHUNK_Z: 16,
  SEA_LEVEL: 18,
  DAY_CYCLE_SECONDS: 360,
  AO_LUT: Object.freeze([0.42, 0.64, 0.82, 1.0]),
  BLOCKS: Object.freeze([
    { id: 0, key: 'air', solid: false, transparent: true, hardness: 0, minToolTier: 0, drop: null, emissive: 0, color: '#000000' },
    { id: 1, key: 'grass', solid: true, transparent: false, hardness: 0.55, minToolTier: 0, drop: 'dirt', emissive: 0, color: '#4ea847' },
    { id: 2, key: 'dirt', solid: true, transparent: false, hardness: 0.45, minToolTier: 0, drop: 'dirt', emissive: 0, color: '#8b5a2b' },
    { id: 3, key: 'timber', solid: true, transparent: false, hardness: 0.8, minToolTier: 0, drop: 'timber', emissive: 0, color: '#a16207' },
    { id: 4, key: 'leaves', solid: true, transparent: false, hardness: 0.25, minToolTier: 0, drop: 'fiber', emissive: 0, color: '#2e8b57' },
    { id: 5, key: 'stone', solid: true, transparent: false, hardness: 1.4, minToolTier: 1, drop: 'stone', emissive: 0, color: '#64748b' },
    { id: 6, key: 'amber_ore', solid: true, transparent: false, hardness: 1.6, minToolTier: 1, drop: 'amber_shard', emissive: 4, color: '#f59e0b' },
    { id: 7, key: 'copper_ore', solid: true, transparent: false, hardness: 1.9, minToolTier: 2, drop: 'bronze_ore', emissive: 0, color: '#d97706' },
    { id: 8, key: 'iron_ore', solid: true, transparent: false, hardness: 2.3, minToolTier: 2, drop: 'iron_ore', emissive: 0, color: '#94a3b8' },
    { id: 9, key: 'frost_crystal', solid: true, transparent: false, hardness: 2.4, minToolTier: 2, drop: 'frost_crystal', emissive: 9, color: '#38bdf8' },
    { id: 10, key: 'bio_moss', solid: true, transparent: false, hardness: 1.1, minToolTier: 1, drop: 'bio_spore', emissive: 11, color: '#10b981' },
    { id: 11, key: 'obsidian', solid: true, transparent: false, hardness: 3.4, minToolTier: 3, drop: 'obsidian', emissive: 2, color: '#312e81' },
    { id: 12, key: 'star_ore', solid: true, transparent: false, hardness: 3.6, minToolTier: 3, drop: 'star_ore', emissive: 14, color: '#facc15' },
    { id: 13, key: 'water', solid: false, transparent: true, hardness: 0, minToolTier: 0, drop: null, emissive: 0, color: '#0ea5e9', liquid: true },
    { id: 14, key: 'torch', solid: false, transparent: true, hardness: 0.15, minToolTier: 0, drop: 'torch', emissive: 15, color: '#fde047' },
    { id: 15, key: 'shrine_altar', solid: true, transparent: false, hardness: 99, minToolTier: 99, drop: null, emissive: 12, color: '#a855f7' }
  ]),
  BIOMES: Object.freeze([
    { id: 'emerald_timberlands', index: 0, name: 'Emerald Timberlands', minDist: 0, surfaceBlock: 1, subBlock: 2, fogHex: 0x8cd0f0, resources: ['timber', 'fiber', 'dirt'], bossId: 'boss_oak_warden', shrineKey: 'key_timber_shrine' },
    { id: 'amber_quarry_caves', index: 1, name: 'Amber Quarry Caves', minDist: 28, surfaceBlock: 5, subBlock: 5, fogHex: 0xc29b6e, resources: ['stone', 'amber_shard'], bossId: 'boss_quarry_golem', shrineKey: 'key_amber_shrine' },
    { id: 'frostpine_ridge', index: 2, name: 'Frostpine Ridge', minDist: 56, surfaceBlock: 9, subBlock: 5, fogHex: 0x9ec5e6, resources: ['bronze_ore', 'iron_ore', 'frost_crystal'], bossId: 'boss_frost_stag', shrineKey: 'key_frost_shrine' },
    { id: 'bioluminescent_grotto', index: 3, name: 'Bioluminescent Grotto', minDist: 84, surfaceBlock: 10, subBlock: 5, fogHex: 0x164e63, resources: ['bio_spore', 'iron_ore'], bossId: 'boss_spore_leviathan', shrineKey: 'key_grotto_shrine' },
    { id: 'obsidian_sanctum', index: 4, name: 'Obsidian Sanctum', minDist: 112, surfaceBlock: 11, subBlock: 11, fogHex: 0x1e1b4b, resources: ['obsidian', 'star_ore'], bossId: 'boss_starforged_dragon', shrineKey: 'key_sanctum_shrine' }
  ]),
  TOOLS: Object.freeze({
    hand: { tier: 0, durability: Infinity, speedMult: 1.0 },
    wood_pick: { tier: 1, durability: 48, speedMult: 2.1 },
    stone_pick: { tier: 2, durability: 96, speedMult: 3.2 },
    bronze_pick: { tier: 3, durability: 180, speedMult: 4.6 },
    starforged_pick: { tier: 4, durability: 360, speedMult: 6.5 }
  }),
  // 4-Tier Petri-Verified Crafting Bench DAG (strictly acyclic Wood -> Stone -> Bronze/Iron -> Starforged -> 5 Shrine Keys)
  CRAFTING_RECIPES: Object.freeze([
    { id: 'rcp_workbench', tier: 1, station: 'hand', inputs: { timber: 4 }, outputs: { workbench: 1 }, unlocksStation: 'workbench' },
    { id: 'rcp_wood_pick', tier: 1, station: 'workbench', inputs: { timber: 3, fiber: 2 }, outputs: { wood_pick: 1 }, unlocksToolTier: 1 },
    { id: 'rcp_torch_pack', tier: 1, station: 'workbench', inputs: { timber: 1, fiber: 1 }, outputs: { torch: 4 } },
    { id: 'rcp_key_timber', tier: 1, station: 'workbench', inputs: { timber: 6, fiber: 4 }, outputs: { key_timber_shrine: 1 } },
    { id: 'rcp_stone_kiln', tier: 2, station: 'workbench', inputs: { stone: 6, amber_shard: 2 }, outputs: { stone_kiln: 1 }, unlocksStation: 'stone_kiln' },
    { id: 'rcp_stone_pick', tier: 2, station: 'stone_kiln', inputs: { stone: 4, timber: 2 }, outputs: { stone_pick: 1 }, unlocksToolTier: 2 },
    { id: 'rcp_amber_lantern', tier: 2, station: 'stone_kiln', inputs: { amber_shard: 3, timber: 2 }, outputs: { amber_lantern: 1 } },
    { id: 'rcp_key_amber', tier: 2, station: 'stone_kiln', inputs: { stone: 6, amber_shard: 4, sigil_timber: 1 }, outputs: { key_amber_shrine: 1 } },
    { id: 'rcp_bronze_forge', tier: 3, station: 'stone_kiln', inputs: { bronze_ore: 5, iron_ore: 4, stone: 6 }, outputs: { bronze_forge: 1 }, unlocksStation: 'bronze_forge' },
    { id: 'rcp_bronze_pick', tier: 3, station: 'bronze_forge', inputs: { bronze_ore: 4, iron_ore: 2, timber: 2 }, outputs: { bronze_pick: 1 }, unlocksToolTier: 3 },
    { id: 'rcp_frost_cloak', tier: 3, station: 'bronze_forge', inputs: { frost_crystal: 4, fiber: 4 }, outputs: { frost_cloak: 1 } },
    { id: 'rcp_key_frost', tier: 3, station: 'bronze_forge', inputs: { frost_crystal: 5, iron_ore: 3, sigil_amber: 1 }, outputs: { key_frost_shrine: 1 } },
    { id: 'rcp_key_grotto', tier: 3, station: 'bronze_forge', inputs: { bio_spore: 5, bronze_ore: 3, sigil_frost: 1 }, outputs: { key_grotto_shrine: 1 } },
    { id: 'rcp_star_anvil', tier: 4, station: 'bronze_forge', inputs: { obsidian: 6, star_ore: 4, bio_spore: 3 }, outputs: { star_anvil: 1 }, unlocksStation: 'star_anvil' },
    { id: 'rcp_starforged_pick', tier: 4, station: 'star_anvil', inputs: { star_ore: 4, obsidian: 3, iron_ore: 2 }, outputs: { starforged_pick: 1 }, unlocksToolTier: 4 },
    { id: 'rcp_starforged_blade', tier: 4, station: 'star_anvil', inputs: { star_ore: 5, frost_crystal: 3, amber_shard: 3 }, outputs: { starforged_blade: 1 } },
    { id: 'rcp_key_sanctum', tier: 4, station: 'star_anvil', inputs: { star_ore: 4, obsidian: 4, sigil_grotto: 1 }, outputs: { key_sanctum_shrine: 1 } }
  ]),
  SHRINE_BOSSES: Object.freeze([
    { id: 'boss_oak_warden', biome: 'emerald_timberlands', requiredKey: 'key_timber_shrine', rewardSigil: 'sigil_timber', hp: 120, phases: 2, telegraphFrames: 18 },
    { id: 'boss_quarry_golem', biome: 'amber_quarry_caves', requiredKey: 'key_amber_shrine', rewardSigil: 'sigil_amber', hp: 180, phases: 2, telegraphFrames: 18 },
    { id: 'boss_frost_stag', biome: 'frostpine_ridge', requiredKey: 'key_frost_shrine', rewardSigil: 'sigil_frost', hp: 240, phases: 3, telegraphFrames: 18 },
    { id: 'boss_spore_leviathan', biome: 'bioluminescent_grotto', requiredKey: 'key_grotto_shrine', rewardSigil: 'sigil_grotto', hp: 310, phases: 3, telegraphFrames: 18 },
    { id: 'boss_starforged_dragon', biome: 'obsidian_sanctum', requiredKey: 'key_sanctum_shrine', rewardSigil: 'sigil_sanctum', hp: 420, phases: 3, telegraphFrames: 18 }
  ])
});

export function sampleVoxelBiomeIndex(wx, wz) {
  const dist = Math.hypot(wx, wz);
  if (dist < 28) return 0;
  if (dist < 56) return 1;
  if (dist < 84) return 2;
  if (dist < 112) return 3;
  return 4;
}

export function sampleVoxelTerrainHeight(wx, wz, seed = 1337) {
  const s = (seed % 997) * 0.013;
  const n1 = Math.sin(wx * 0.065 + s) * Math.cos(wz * 0.065 - s);
  const n2 = Math.sin((wx + wz) * 0.032 + s * 1.7) * 0.5;
  const n3 = Math.cos(wx * 0.14 - wz * 0.11 + s) * 0.25;
  const biome = sampleVoxelBiomeIndex(wx, wz);
  const baseH = biome === 2 ? 26 : biome === 4 ? 24 : biome === 3 ? 20 : 22;
  const amp = biome === 2 ? 9.5 : biome === 1 ? 7.5 : 5.5;
  return clamp(Math.floor(baseH + (n1 + n2 + n3) * amp), 6, VOXEL_ABI.CHUNK_Y - 12);
}

export function isVoxelCaveAir(wx, wy, wz, surfaceH, seed = 1337) {
  if (wy <= 2 || wy >= surfaceH - 3) return false;
  const s = (seed % 509) * 0.021;
  const c1 = Math.sin(wx * 0.15 + s) * Math.cos(wy * 0.19) * Math.sin(wz * 0.15 - s);
  const c2 = Math.cos(wx * 0.09 - wz * 0.11 + wy * 0.12);
  return c1 + c2 * 0.55 > 0.72;
}

// ============================================================================
// 2. FLAGSHIP #2 (G07): 3D CORRIDOR & 25-LEVEL WARP-HUB PLATFORMER ABI
// ============================================================================

export const PLATFORMER_ABI = Object.freeze({
  COYOTE_MS: 110,
  JUMP_BUFFER_MS: 120,
  GRAVITY_RISE: -26.0,
  FAST_FALL_MULT: 2.4,
  RUN_SPEED: 8.4,
  JUMP_VEL: 11.6,
  SLIDE_SPEED: 12.2,
  SLIDE_JUMP_VEL: 13.1,
  BOUNCE_CRATE_VEL: 17.8,
  SPIN_DURATION_S: 0.32,
  PLAYER_RADIUS: 0.42,
  PLAYER_HEIGHT: 1.35,
  WORLDS: Object.freeze([
    { id: 1, name: 'Timber Creek Ruins', palette: { skyTop: 0x1d4ed8, skyBot: 0x93c5fd, fog: 0x89c4f4, ground: 0x4ea847, accent: 0xf59e0b }, bossName: 'Bramble Crusher' },
    { id: 2, name: 'Amber Canyon Bridges', palette: { skyTop: 0x7c2d12, skyBot: 0xfdba74, fog: 0xe6a17c, ground: 0xc2410c, accent: 0x38bdf8 }, bossName: 'Canyon Boulder King' },
    { id: 3, name: 'Frostpine Observatory', palette: { skyTop: 0x0f172a, skyBot: 0x67e8f9, fog: 0x7dd3fc, ground: 0xbae6fd, accent: 0x818cf8 }, bossName: 'Glacier Automaton' },
    { id: 4, name: 'Starlight Clockwork Vault', palette: { skyTop: 0x312e81, skyBot: 0xa855f7, fog: 0x4c1d95, ground: 0x475569, accent: 0xfacc15 }, bossName: 'Chrono Gear Sentinel' },
    { id: 5, name: 'Obsidian Sky Spire', palette: { skyTop: 0x090d29, skyBot: 0xbe123c, fog: 0x3b0764, ground: 0x1e293b, accent: 0x22d3ee }, bossName: 'Emperor Vex Core' }
  ])
});

export function evalCatmullRom3D(points, tNorm) {
  if (!points || points.length === 0) return [0, 0, 0];
  if (points.length === 1) return [...points[0]];
  const tClamped = clamp(tNorm, 0, 1);
  const segCount = points.length - 1;
  const scaled = tClamped * segCount;
  const idx = Math.min(segCount - 1, Math.floor(scaled));
  const u = scaled - idx;
  const p0 = points[Math.max(0, idx - 1)];
  const p1 = points[idx];
  const p2 = points[Math.min(segCount, idx + 1)];
  const p3 = points[Math.min(segCount, idx + 2)];
  const u2 = u * u;
  const u3 = u2 * u;
  const out = [0, 0, 0];
  for (let c = 0; c < 3; c++) {
    out[c] =
      0.5 *
      (2 * p1[c] +
        (-p0[c] + p2[c]) * u +
        (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * u2 +
        (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * u3);
  }
  return out;
}

export function buildPlatformer25LevelCampaign(seed = 2026) {
  const levels = [];
  for (let w = 0; w < 5; w++) {
    const worldMeta = PLATFORMER_ABI.WORLDS[w];
    for (let s = 0; s < 5; s++) {
      const levelNumber = w * 5 + s + 1;
      const isBoss = s === 4;
      const rng = mulberry32(seed + levelNumber * 7919);
      const railMode = isBoss
        ? 'boss_arena'
        : s === 1
          ? 'side_bridge'
          : s === 2
            ? 'boulder_chase'
            : 'forward_corridor';

      const platforms = [];
      const crates = [];
      const hazards = [];
      const railPoints = [];

      if (isBoss) {
        platforms.push({ id: 'p0', x: 0, y: 0, z: 0, w: 18, h: 1, d: 18, kind: 'arena' });
        for (let k = 0; k < 4; k++) {
          const ang = (k / 4) * Math.PI * 2;
          crates.push({ id: `c_${k}`, type: k % 2 === 0 ? 'bounce' : 'fruit', x: Math.cos(ang) * 5.8, y: 0.9, z: Math.sin(ang) * 5.8 });
        }
        crates.push({ id: 'c_chk', type: 'checkpoint', x: 0, y: 0.9, z: 6.2 });
        railPoints.push([0, 4.8, 13.5], [0, 5.2, 12.2], [0, 4.8, 11.2]);
      } else {
        const segCount = 9 + Math.min(4, w);
        let curX = 0;
        let curY = 0;
        let curZ = 0;
        for (let i = 0; i < segCount; i++) {
          const isStart = i === 0;
          const isEnd = i === segCount - 1;
          const pw = railMode === 'side_bridge' ? 5.2 : 5.4;
          const pd = isStart || isEnd ? 6.5 : 5.2 + rng() * 1.4;
          platforms.push({
            id: `p_${i}`,
            x: Number(curX.toFixed(2)),
            y: Number(curY.toFixed(2)),
            z: Number(curZ.toFixed(2)),
            w: Number(pw.toFixed(2)),
            h: 1.0,
            d: Number(pd.toFixed(2)),
            kind: i > 1 && i < segCount - 1 && i % 4 === 2 ? 'moving' : 'static',
            moveAmp: i % 4 === 2 ? 1.15 : 0
          });
          railPoints.push([Number(curX.toFixed(2)), Number((curY + 3.4).toFixed(2)), Number(curZ.toFixed(2))]);

          if (i === Math.floor(segCount / 2)) {
            crates.push({ id: `c_chk_${i}`, type: 'checkpoint', x: curX, y: curY + 0.9, z: curZ });
          } else if (i > 0 && i < segCount - 1) {
            const cType = i % 3 === 0 ? 'bounce' : i % 4 === 1 ? 'fuse_3s' : 'fruit';
            crates.push({
              id: `c_${i}`,
              type: cType,
              x: Number((curX + (i % 2 === 0 ? -1.1 : 1.1)).toFixed(2)),
              y: Number((curY + 0.9).toFixed(2)),
              z: Number(curZ.toFixed(2))
            });
            if (i % 2 === 1) {
              hazards.push({
                id: `h_${i}`,
                kind: railMode === 'boulder_chase' ? 'boulder_chaser' : 'patrol_crab',
                x: curX,
                y: curY + 0.75,
                z: curZ,
                span: 1.8
              });
            }
          }

          // Strict kinematic reachability envelope:
          // Max horizontal gap <= 3.6m (well inside 5.8m coyote+jump reach), step up <= 1.65m (well inside 2.58m jump apex).
          const gap = 2.0 + rng() * 1.35;
          const dy = clamp((rng() - 0.42) * 1.6, -1.2, 1.35);
          if (railMode === 'side_bridge') {
            curX += pw * 0.5 + gap + 2.6;
            curY = clamp(curY + dy, -2, 8);
          } else {
            const lateral = (rng() - 0.5) * 1.6;
            curX = clamp(curX + lateral, -4.5, 4.5);
            curY = clamp(curY + dy, -2, 8);
            curZ -= pd * 0.5 + gap + 2.7;
          }
        }
      }

      const lastP = platforms[platforms.length - 1];
      levels.push({
        levelNumber,
        world: w + 1,
        stage: s + 1,
        isBoss,
        title: isBoss ? `W${w + 1} Boss: ${worldMeta.bossName}` : `${worldMeta.name} ${w + 1}-${s + 1}`,
        railMode,
        palette: worldMeta.palette,
        spawn: [platforms[0].x, platforms[0].y + 1.0, platforms[0].z],
        goal: [lastP.x, lastP.y + 1.2, lastP.z],
        platforms,
        crates,
        hazards,
        railPoints,
        bossSpec: isBoss
          ? { name: worldMeta.bossName, hp: 3 + w, phases: 3, telegraphFrames: 18 }
          : null,
        timeRelicTargetS: isBoss ? 55 : 42 + w * 4
      });
    }
  }
  return {
    abi: ABI_VERSION,
    genre: 'G07',
    slug: 'bramble_warp_hub_ps1',
    totalLevels: levels.length,
    hubRooms: 5,
    levels
  };
}

// ============================================================================
// 3. FLAGSHIP #3 (G19): 120 HZ 4-FORCE 3D FLIGHT & 20-SORTIE CAMPAIGN ABI
// ============================================================================

export const AERO_AIRCRAFT_ROSTER = Object.freeze([
  { id: 'coral_biplane', name: 'Coral Biplane Trainer', unlockSorties: 0, mass: 780, wingArea: 15.5, wingSpan: 10.2, clSlope: 5.1, clMax: 1.48, alphaStallRad: 0.27, cd0: 0.032, kInduced: 0.048, maxThrust: 4800, boostMult: 1.35, airbrakeCd: 0.085, rollRate: 2.3, pitchRate: 1.85, cruiseSpeed: 54 },
  { id: 'canyon_interceptor', name: 'Canyon Twin-Tail Interceptor', unlockSorties: 5, mass: 1120, wingArea: 17.0, wingSpan: 11.4, clSlope: 5.4, clMax: 1.56, alphaStallRad: 0.28, cd0: 0.025, kInduced: 0.042, maxThrust: 8600, boostMult: 1.5, airbrakeCd: 0.11, rollRate: 2.9, pitchRate: 2.15, cruiseSpeed: 76 },
  { id: 'sea_rescue_amphibian', name: 'Albatross Sea-Rescue Glider', unlockSorties: 10, mass: 960, wingArea: 21.0, wingSpan: 14.8, clSlope: 5.7, clMax: 1.72, alphaStallRad: 0.30, cd0: 0.021, kInduced: 0.031, maxThrust: 5900, boostMult: 1.32, airbrakeCd: 0.095, rollRate: 2.0, pitchRate: 1.75, cruiseSpeed: 58 },
  { id: 'supersonic_striker', name: 'Starforged Delta Striker', unlockSorties: 15, mass: 1380, wingArea: 19.2, wingSpan: 10.8, clSlope: 5.5, clMax: 1.65, alphaStallRad: 0.31, cd0: 0.022, kInduced: 0.045, maxThrust: 12400, boostMult: 1.65, airbrakeCd: 0.13, rollRate: 3.3, pitchRate: 2.4, cruiseSpeed: 92 }
]);

export const AERO_RUNWAYS = Object.freeze([
  { id: 'runway_alpha', name: 'Harbor Runway Alpha', x: 0, z: 0, y: 12.0, headingRad: 0, length: 420, width: 42 },
  { id: 'runway_coral', name: 'Coral Atoll Strip', x: 1650, z: -2100, y: 10.5, headingRad: -0.45, length: 380, width: 38 },
  { id: 'carrier_spire', name: 'Skybridge Carrier Deck', x: -1800, z: -2600, y: 18.0, headingRad: 0.35, length: 320, width: 46 }
]);

export function getIslandTerrainHeight(x, z) {
  // Flatten paved runway decks cleanly so 3-point spring-raycast gear lands smoothly
  for (const rw of AERO_RUNWAYS) {
    const dx = x - rw.x;
    const dz = z - rw.z;
    if (Math.abs(dx) < rw.width * 1.4 && Math.abs(dz) < rw.length * 0.72) {
      return rw.y;
    }
  }
  const d0 = Math.hypot(x, z);
  const d1 = Math.hypot(x - 1650, z + 2100);
  const d2 = Math.hypot(x + 1800, z + 2600);
  const island0 = Math.max(0, 1 - d0 / 950) * 18;
  const island1 = Math.max(0, 1 - d1 / 1100) * 42;
  const island2 = Math.max(0, 1 - d2 / 900) * 34;
  const ridge = Math.max(0, Math.sin(x * 0.0022) * Math.cos(z * 0.0022)) * 48 * Math.min(1, d0 / 600);
  const raw = Math.max(island0, island1, island2) + ridge * 0.35;
  return raw > 1.5 ? raw : 0.0; // Ocean surface at y = 0
}

export function computeLiftCoeff(alphaRad, aircraft) {
  const aStall = aircraft.alphaStallRad || 0.27;
  const absA = Math.abs(alphaRad);
  const sign = alphaRad >= 0 ? 1 : -1;
  if (absA <= aStall) {
    return clamp(aircraft.clSlope * alphaRad + 0.18, -aircraft.clMax, aircraft.clMax);
  }
  // Smooth cubic post-stall blend: never a cliff or NaN; softly sheds lift into nose-down recovery
  const excess = clamp((absA - aStall) / 0.45, 0, 1);
  const smooth = 1 - excess * excess * (3 - 2 * excess);
  const postStall = aircraft.clMax * (0.42 + 0.58 * smooth);
  return sign * postStall + 0.08 * smooth;
}

export function computeWieselsbergerGroundEffect(heightAboveGround, wingSpan) {
  const h = Math.max(0.25, heightAboveGround);
  const b = Math.max(4.0, wingSpan || 10.2);
  const ratio = (16 * h) / b;
  const r2 = ratio * ratio;
  return r2 / (1 + r2);
}

/**
 * Shared 120 Hz 4-Force Fixed-Wing Flight Integrator (browser kernel & pure-pursuit autopilot prover).
 * State: { x, y, z, vx, vy, vz, yaw, pitch, roll, speed, throttle, stalled, onGround, gearCompression }
 * Controls: { pitchIn [-1..1], rollIn [-1..1], yawIn [-1..1], throttle [0..1], boost: bool, airbrake: bool }
 */
export function stepAircraft4Force120Hz(state, controls, aircraft, dt = FIXED_DT, terrainFn = getIslandTerrainHeight) {
  const rho = 1.225;
  const throttle = clamp(controls.throttle ?? state.throttle ?? 0.65, 0, 1);
  state.throttle = throttle;

  const pitchIn = clamp(controls.pitchIn || 0, -1, 1);
  const rollIn = clamp(controls.rollIn || 0, -1, 1);
  const yawIn = clamp(controls.yawIn || 0, -1, 1);

  const speed = Math.max(8, Math.hypot(state.vx, state.vy, state.vz));
  const fwdX = -Math.sin(state.yaw) * Math.cos(state.pitch);
  const fwdY = Math.sin(state.pitch);
  const fwdZ = -Math.cos(state.yaw) * Math.cos(state.pitch);

  // Flight-path angle gamma and angle-of-attack alpha
  const gamma = Math.asin(clamp(state.vy / speed, -0.98, 0.98));
  const alpha = clamp(state.pitch - gamma, -0.55, 0.55);
  const cl = computeLiftCoeff(alpha, aircraft);
  const stalled = Math.abs(alpha) > aircraft.alphaStallRad && speed < aircraft.cruiseSpeed * 0.72;
  state.stalled = stalled;

  const groundY = terrainFn(state.x, state.z);
  const agl = state.y - groundY;
  const phiGe = computeWieselsbergerGroundEffect(agl, aircraft.wingSpan);

  const qDyn = 0.5 * rho * speed * speed;
  const liftMag = qDyn * aircraft.wingArea * cl;
  const cd = aircraft.cd0 + aircraft.kInduced * cl * cl * phiGe + (controls.airbrake ? aircraft.airbrakeCd : 0);
  const dragMag = qDyn * aircraft.wingArea * cd;
  const thrustMag = aircraft.maxThrust * throttle * (controls.boost ? aircraft.boostMult : 1.0);

  // Roll, pitch & bank-coupled coordinated yaw (Ace Combat / Pilotwings feel)
  state.roll = clamp(state.roll + rollIn * aircraft.rollRate * dt, -1.25, 1.25);
  if (Math.abs(rollIn) < 0.05) {
    state.roll *= Math.max(0, 1 - 1.15 * dt);
  }
  const stallNoseDrop = stalled ? -0.55 * dt : 0;
  state.pitch = clamp(state.pitch + pitchIn * aircraft.pitchRate * dt + stallNoseDrop, -0.82, 0.82);

  const coordinatedYawRate = -(GRAVITY_STD * Math.tan(state.roll)) / Math.max(speed, 16);
  state.yaw += (coordinatedYawRate + yawIn * 0.65) * dt;

  // Compute 4-force acceleration in world coordinates
  const cosR = Math.cos(state.roll);
  const sinR = Math.sin(state.roll);
  // Lift vector tilted by bank angle roll
  const upX = -Math.sin(state.yaw) * Math.sin(state.pitch) * cosR + Math.cos(state.yaw) * sinR;
  const upY = Math.cos(state.pitch) * cosR;
  const upZ = -Math.cos(state.yaw) * Math.sin(state.pitch) * cosR - Math.sin(state.yaw) * sinR;

  const vDirX = state.vx / speed;
  const vDirY = state.vy / speed;
  const vDirZ = state.vz / speed;

  const fx = fwdX * thrustMag - vDirX * dragMag + upX * liftMag;
  const fy = fwdY * thrustMag - vDirY * dragMag + upY * liftMag - aircraft.mass * GRAVITY_STD;
  const fz = fwdZ * thrustMag - vDirZ * dragMag + upZ * liftMag;

  // Mild arcade velocity alignment toward nose for crisp responsiveness without losing 4-force inertia
  const align = clamp(1.9 * dt, 0, 0.25);
  state.vx += (fx / aircraft.mass) * dt;
  state.vy += (fy / aircraft.mass) * dt;
  state.vz += (fz / aircraft.mass) * dt;

  const newSpeed = clamp(Math.hypot(state.vx, state.vy, state.vz), 14, aircraft.cruiseSpeed * 1.75);
  state.vx = lerp(state.vx, fwdX * newSpeed, align);
  state.vy = lerp(state.vy, fwdY * newSpeed, align * 0.65);
  state.vz = lerp(state.vz, fwdZ * newSpeed, align);
  state.speed = Math.hypot(state.vx, state.vy, state.vz);

  state.x += state.vx * dt;
  state.y += state.vy * dt;
  state.z += state.vz * dt;

  // 3-Point Damped Spring-Raycast Landing Gear
  const newGround = terrainFn(state.x, state.z);
  const gearLength = 2.1;
  if (state.y - gearLength <= newGround) {
    const compression = clamp(newGround + gearLength - state.y, 0, 1.5);
    state.y = newGround + gearLength;
    state.gearCompression = compression;
    state.onGround = true;
    if (state.vy < 0) state.vy = Math.max(0, state.vy * -0.15);
    state.roll *= Math.max(0, 1 - 6.0 * dt);
    if (state.pitch < -0.05) state.pitch = -0.05;
  } else {
    state.onGround = false;
    state.gearCompression = 0;
  }

  return state;
}

export function buildAeroFlight20SortieCampaign(seed = 4040) {
  const missionTypes = ['ring_slalom', 'canyon_radar', 'thermal_gliding', 'convoy_escort', 'runway_landing'];
  const sorties = [];
  for (let i = 0; i < 20; i++) {
    const act = Math.floor(i / 5) + 1;
    const type = missionTypes[i % missionTypes.length];
    const rng = mulberry32(seed + (i + 1) * 3571);
    const ringCount = type === 'runway_landing' ? 5 : 7 + Math.min(3, act);
    const waypoints = [];
    let wx = 0;
    let wy = 78 + act * 8;
    let wz = -220;
    for (let r = 0; r < ringCount; r++) {
      const turnX = Math.sin((r + 1) * 0.72 + i * 0.4) * (95 + act * 18);
      wx += turnX * 0.45;
      wz -= 240 + rng() * 60;
      const terrainH = getIslandTerrainHeight(wx, wz);
      const targetAlt = type === 'canyon_radar'
        ? Math.max(terrainH + 34, 58)
        : type === 'runway_landing' && r === ringCount - 1
          ? AERO_RUNWAYS[0].y + 18
          : Math.max(terrainH + 48, 72 + Math.cos(r * 0.9) * 22);
      wy = targetAlt;
      waypoints.push({
        index: r,
        x: Number(wx.toFixed(1)),
        y: Number(wy.toFixed(1)),
        z: Number(wz.toFixed(1)),
        radius: type === 'canyon_radar' ? 24 : 28,
        isThermal: type === 'thermal_gliding' && r % 2 === 1
      });
    }
    const landingRunway = type === 'runway_landing' ? AERO_RUNWAYS[0] : null;
    if (landingRunway) {
      // Align final approach directly onto Harbor Runway Alpha
      const n = waypoints.length;
      waypoints[n - 2] = { index: n - 2, x: 0, y: landingRunway.y + 42, z: -560, radius: 34, isApproach: true };
      waypoints[n - 1] = { index: n - 1, x: 0, y: landingRunway.y + 12, z: -220, radius: 36, isTouchdownGate: true };
    }
    sorties.push({
      sortieNumber: i + 1,
      act,
      type,
      title: `Sortie ${String(i + 1).padStart(2, '0')}: ${type.replace('_', ' ').toUpperCase()} (Act ${act})`,
      recommendedAircraftId: AERO_AIRCRAFT_ROSTER[Math.min(3, act - 1)].id,
      spawn: { x: 0, y: 76, z: 0, vx: 0, vy: 0, vz: -58, yaw: 0, pitch: 0, roll: 0, throttle: 0.72 },
      radarCeilingM: type === 'canyon_radar' ? 145 : null,
      landingRunwayId: landingRunway ? landingRunway.id : null,
      waypoints,
      goldTimeS: 45 + ringCount * 5
    });
  }
  return {
    abi: ABI_VERSION,
    genre: 'G19',
    slug: 'skybridge_ace_wing_ps2',
    aircraftRoster: AERO_AIRCRAFT_ROSTER,
    runways: AERO_RUNWAYS,
    totalSorties: sorties.length,
    sorties
  };
}

// ============================================================================
// 4. G20: NEURO-SAFE CALM SENSORY (-18 LUFS) & BILINGUAL CORE-WORD AAC ABI
// ============================================================================

export const CALM_AAC_CONFIG_V1 = Object.freeze({
  abi: ABI_VERSION,
  genre: 'G20',
  slug: 'calm_aac_discovery_island',
  audioFloorLufs: -18,
  truePeakDbfs: -1,
  zeroTimers: true,
  zeroAds: true,
  predictablePhysics: true,
  symbolOrigin: 'cleanroom_wishsmith_mit_svg_only',
  coreWords: Object.freeze([
    { id: 'look', en: 'Look!', es: '¡Mira!', category: 'joint_attention', toneHz: 392.0, icon: 'eye' },
    { id: 'together', en: 'Together', es: 'Juntos', category: 'joint_attention', toneHz: 440.0, icon: 'hands' },
    { id: 'my_turn', en: 'My turn', es: 'Mi turno', category: 'turn_taking', toneHz: 523.25, icon: 'star' },
    { id: 'your_turn', en: 'Your turn', es: 'Tu turno', category: 'turn_taking', toneHz: 587.33, icon: 'arrow' },
    { id: 'help', en: 'Help please', es: 'Ayuda por favor', category: 'request', toneHz: 329.63, icon: 'heart' },
    { id: 'more', en: 'More', es: 'Más', category: 'request', toneHz: 493.88, icon: 'plus' },
    { id: 'stop', en: 'Pause', es: 'Pausa', category: 'regulation', toneHz: 261.63, icon: 'pause' },
    { id: 'calm', en: 'Quiet sound', es: 'Sonido suave', category: 'regulation', toneHz: 293.66, icon: 'wave' },
    { id: 'go', en: 'Go!', es: '¡Vamos!', category: 'action', toneHz: 523.25, icon: 'play' },
    { id: 'build', en: 'Build', es: 'Construir', category: 'action', toneHz: 392.0, icon: 'cube' },
    { id: 'fly', en: 'Fly', es: 'Volar', category: 'action', toneHz: 659.25, icon: 'wing' },
    { id: 'jump', en: 'Jump', es: 'Saltar', category: 'action', toneHz: 587.33, icon: 'arc' },
    { id: 'happy', en: 'Happy', es: 'Feliz', category: 'feeling', toneHz: 659.25, icon: 'sun' },
    { id: 'ready', en: 'Ready', es: 'Listo', category: 'regulation', toneHz: 440.0, icon: 'check' },
    { id: 'all_done', en: 'All done', es: 'Terminé', category: 'regulation', toneHz: 349.23, icon: 'moon' },
    { id: 'celebrate', en: 'We did it!', es: '¡Lo logramos!', category: 'joint_attention', toneHz: 783.99, icon: 'sparkle' }
  ])
});

// ============================================================================
// 5. SECTION 10: DIEGETIC ONBOARDING, MERCY ASSIST, PS2 ATMOSPHERE & HUB NPCS
// ============================================================================

export const DIEGETIC_ONBOARDING_V1 = Object.freeze({
  wallOfTextBanned: true,
  dissolveOnVerbExecute: true,
  beats: Object.freeze(['isolated_verb_teach', 'solo_verb_test', 'two_verb_combo']),
  byGenre: Object.freeze({
    G01: { beat1: 'mine_glowing_oak_no_hazard', beat2: 'craft_workbench_sightline', beat3: 'mine_and_place_torch_cave' },
    G07: { beat1: 'single_fruit_crate_sightline', beat2: 'safe_gap_jump_drop_shadow', beat3: 'spin_crate_into_bounce_jump' },
    G19: { beat1: 'wide_runway_golden_ring_line', beat2: 'gentle_bank_turn_ring', beat3: 'boost_climb_and_flare_land' },
    G20: { beat1: 'tap_look_core_word_ripple', beat2: 'follow_lantern_stepping_stone', beat3: 'together_chime_celebration' }
  })
});

export const MERCY_ASSIST_POLICY_V1 = Object.freeze({
  triggerConsecutiveFailures: 3,
  disabledInHardcoreRelic: true,
  grants: Object.freeze({
    G01: { id: 'guardian_lantern_ward', desc: 'Temporary lantern ward + cave ore compass', shieldHits: 1 },
    G07: { id: 'aku_rescue_mask_shield', desc: 'Temporary rescue shield + glowing jump-arc guide line', shieldHits: 1, jumpArcGuide: true },
    G19: { id: 'thermal_glideslope_assist', desc: '+22% gentle thermal lift + wider glideslope rings', thermalLiftMult: 1.22, ringRadiusMult: 1.25 }
  })
});

// 6-Parameter Interpolated PS2 Chapter Atmosphere Presets (fogColor, fogNearFar, skyGradient, sunDirTint, weatherParticles, waterWaveAmp)
export const PS2_CHAPTER_ATMOSPHERE_PRESETS = Object.freeze({
  voxel: Object.freeze([
    { chapter: 1, name: 'Emerald Morning', fogColor: 0x8cd0f0, fogNearFar: [28, 96], skyGradient: [0x1e6bb8, 0xa2dcfa, 0x2d6a4f], sunDirTint: { dir: [12, 22, 10], tint: 0xfff3d6 }, weatherParticles: 'clear', waterWaveAmp: 0.14 },
    { chapter: 2, name: 'Amber Quarry Dusk', fogColor: 0xc29b6e, fogNearFar: [22, 82], skyGradient: [0x7c2d12, 0xfdba74, 0x451a03], sunDirTint: { dir: [-14, 15, 8], tint: 0xffd199 }, weatherParticles: 'clear', waterWaveAmp: 0.18 },
    { chapter: 3, name: 'Frostpine Snowfall', fogColor: 0x9ec5e6, fogNearFar: [18, 74], skyGradient: [0x0f172a, 0x7dd3fc, 0x1e3a5f], sunDirTint: { dir: [8, 18, -12], tint: 0xdbeafe }, weatherParticles: 'snow', waterWaveAmp: 0.22 },
    { chapter: 4, name: 'Bioluminescent Spores', fogColor: 0x164e63, fogNearFar: [14, 62], skyGradient: [0x042f2e, 0x0e7490, 0x083344], sunDirTint: { dir: [4, 16, 6], tint: 0x5eead4 }, weatherParticles: 'spores', waterWaveAmp: 0.11 },
    { chapter: 5, name: 'Obsidian Sanctum Storm', fogColor: 0x1e1b4b, fogNearFar: [16, 68], skyGradient: [0x090d29, 0x4c1d95, 0x1e1b4b], sunDirTint: { dir: [-10, 20, -10], tint: 0xe9d5ff }, weatherParticles: 'rain', waterWaveAmp: 0.34 }
  ]),
  platformer: Object.freeze([
    { chapter: 1, name: 'Timber Creek Sun', fogColor: 0x89c4f4, fogNearFar: [24, 92], skyGradient: [0x1d4ed8, 0x93c5fd, 0x166534], sunDirTint: { dir: [10, 20, 14], tint: 0xfff4d4 }, weatherParticles: 'clear', waterWaveAmp: 0.12 },
    { chapter: 2, name: 'Amber Canyon Breeze', fogColor: 0xe6a17c, fogNearFar: [20, 84], skyGradient: [0x7c2d12, 0xfdba74, 0x431407], sunDirTint: { dir: [-12, 16, 12], tint: 0xffcf96 }, weatherParticles: 'clear', waterWaveAmp: 0.18 },
    { chapter: 3, name: 'Frostpine Flurry', fogColor: 0x7dd3fc, fogNearFar: [18, 76], skyGradient: [0x0f172a, 0x67e8f9, 0x1e293b], sunDirTint: { dir: [9, 17, -11], tint: 0xe0f2fe }, weatherParticles: 'snow', waterWaveAmp: 0.24 },
    { chapter: 4, name: 'Clockwork Spore Vault', fogColor: 0x4c1d95, fogNearFar: [16, 72], skyGradient: [0x312e81, 0xa855f7, 0x1e1b4b], sunDirTint: { dir: [6, 19, 8], tint: 0xfef08a }, weatherParticles: 'spores', waterWaveAmp: 0.16 },
    { chapter: 5, name: 'Obsidian Spire Squall', fogColor: 0x3b0764, fogNearFar: [14, 68], skyGradient: [0x090d29, 0xbe123c, 0x170626], sunDirTint: { dir: [-10, 22, -8], tint: 0x67e8f9 }, weatherParticles: 'rain', waterWaveAmp: 0.36 }
  ]),
  flight: Object.freeze([
    { chapter: 1, name: 'Coral Dawn Clear', fogColor: 0x8ccff2, fogNearFar: [180, 1450], skyGradient: [0x1e5aa8, 0x7dd3fc, 0x0e86b8], sunDirTint: { dir: [120, 220, 90], tint: 0xfff3d1 }, weatherParticles: 'clear', waterWaveAmp: 0.28 },
    { chapter: 2, name: 'Canyon Golden Haze', fogColor: 0xe6a17c, fogNearFar: [140, 1250], skyGradient: [0x3b1f6e, 0xf97316, 0x1d6896], sunDirTint: { dir: [-140, 150, 80], tint: 0xffcc88 }, weatherParticles: 'clear', waterWaveAmp: 0.42 },
    { chapter: 3, name: 'Archipelago Thermal Rain', fogColor: 0x64748b, fogNearFar: [120, 1100], skyGradient: [0x0f172a, 0x38bdf8, 0x0c4a6e], sunDirTint: { dir: [70, 170, -110], tint: 0xbae6fd }, weatherParticles: 'rain', waterWaveAmp: 0.64 },
    { chapter: 4, name: 'Starlight Carrier Tempest', fogColor: 0x1e2554, fogNearFar: [110, 1050], skyGradient: [0x090d29, 0x312e81, 0x082f49], sunDirTint: { dir: [-90, 190, -120], tint: 0x93c5fd }, weatherParticles: 'rain', waterWaveAmp: 0.85 }
  ])
});

function lerpHexColor(a, b, t) {
  const ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255;
  const br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255;
  const r = Math.round(lerp(ar, br, t));
  const g = Math.round(lerp(ag, bg, t));
  const bl = Math.round(lerp(ab, bb, t));
  return (r << 16) | (g << 8) | bl;
}

export function interpolateAtmospherePreset(a, b, tRaw) {
  const t = clamp(tRaw, 0, 1);
  return {
    fogColor: lerpHexColor(a.fogColor, b.fogColor, t),
    fogNearFar: [lerp(a.fogNearFar[0], b.fogNearFar[0], t), lerp(a.fogNearFar[1], b.fogNearFar[1], t)],
    skyGradient: [
      lerpHexColor(a.skyGradient[0], b.skyGradient[0], t),
      lerpHexColor(a.skyGradient[1], b.skyGradient[1], t),
      lerpHexColor(a.skyGradient[2], b.skyGradient[2], t)
    ],
    sunDirTint: {
      dir: [
        lerp(a.sunDirTint.dir[0], b.sunDirTint.dir[0], t),
        lerp(a.sunDirTint.dir[1], b.sunDirTint.dir[1], t),
        lerp(a.sunDirTint.dir[2], b.sunDirTint.dir[2], t)
      ],
      tint: lerpHexColor(a.sunDirTint.tint, b.sunDirTint.tint, t)
    },
    weatherParticles: t < 0.5 ? a.weatherParticles : b.weatherParticles,
    waterWaveAmp: lerp(a.waterWaveAmp, b.waterWaveAmp, t)
  };
}

export const HUB_NPC_INK_KNOTS_V1 = Object.freeze({
  voxel_village_elder: {
    en: {
      start: 'Elder Rowan: Mine oak timber and craft your bench—the first shrine sleeps nearby.',
      tier2: 'Elder Rowan: Your Stone Kiln glows warm! Amber Quarry caves now yield to your pick.',
      boss3: 'Elder Rowan: Three Shrine Wardens have fallen! Forge your Star Anvil for the Sanctum.',
      victory: 'Elder Rowan: All five shrines sing in harmony! Our frontier is forever safe.',
      closeCall: 'Elder Rowan: That was a narrow escape in the dark—carry extra torches next run!'
    },
    es: {
      start: 'Sabio Rowan: Tala roble y crea tu mesa; el primer santuario espera cerca.',
      tier2: 'Sabio Rowan: ¡Tu Horno de Piedra brilla! Las cuevas de Ámbar ahora ceden a tu pico.',
      boss3: 'Sabio Rowan: ¡Tres guardianes cayeron! Forja tu Yunque Estelar para el Santuario.',
      victory: 'Sabio Rowan: ¡Los cinco santuarios brillan en armonía! Nuestra frontera está a salvo.',
      closeCall: 'Sabio Rowan: ¡Qué escape tan justo en la oscuridad! Lleva antorchas extra.'
    }
  },
  warp_room_guide: {
    en: {
      start: 'Lantern Keeper: Step onto Portal 1-1! Watch your foot shadow on every leap.',
      relic: 'Lantern Keeper: Shining Time Relic on your Memory Card! The Warp Chamber hums faster.',
      boss3: 'Lantern Keeper: Three World Bosses toppled! Only the Obsidian Spire stands ahead.',
      victory: 'Lantern Keeper: All 25 Warp Portals conquered—true PS1 platforming mastery!',
      closeCall: 'Lantern Keeper: Whew, that boulder nearly flattened you! Mercy Shield is ready if needed.'
    },
    es: {
      start: 'Guardián del Farol: ¡Entra al Portal 1-1! Mira tu sombra en cada salto.',
      relic: 'Guardián del Farol: ¡Reliquia de Tiempo guardada en tu Tarjeta de Memoria!',
      boss3: 'Guardián del Farol: ¡Tres jefes derrotados! Solo queda la Aguja de Obsidiana.',
      victory: 'Guardián del Farol: ¡Los 25 portales completados—maestría total!',
      closeCall: 'Guardián del Farol: ¡Esa roca casi te alcanza! El escudo está listo si lo necesitas.'
    }
  },
  carrier_deck_officer: {
    en: {
      start: 'Deck Officer Vance: Clear skies on Runway Alpha—bank smoothly through the golden rings.',
      aircraft: 'Deck Officer Vance: New airframe unlocked in Hangar! Test its lift curve on Act 2.',
      sorties10: 'Deck Officer Vance: Half the archipelago secured! Watch crosswinds on the carrier deck.',
      victory: 'Deck Officer Vance: All 20 sorties logged on Memory Card—Ace of the Skybridge Wing!',
      closeCall: 'Deck Officer Vance: Smooth stall recovery out there, pilot—nose down saved the wings.'
    },
    es: {
      start: 'Oficial Vance: Cielos despejados en Pista Alfa—inclina las alas hacia los anillos dorados.',
      aircraft: 'Oficial Vance: ¡Nuevo avión desbloqueado en el Hangar! Pruébalo en el Acto 2.',
      sorties10: 'Oficial Vance: ¡Mitad del archipiélago completado! Cuidado con el viento en cubierta.',
      victory: 'Oficial Vance: ¡Las 20 misiones guardadas en tu Tarjeta—As de Skybridge!',
      closeCall: 'Oficial Vance: ¡Excelente recuperación de pérdida, piloto!'
    }
  }
});

export function evaluateHubNpcDialogue(hubId, deeds = {}, lang = 'en') {
  const bank = HUB_NPC_INK_KNOTS_V1[hubId] || HUB_NPC_INK_KNOTS_V1.warp_room_guide;
  const loc = bank[lang === 'es' ? 'es' : 'en'] || bank.en;
  const bosses = Number(deeds.bossesDefeated || 0);
  const sorties = Number(deeds.sortiesCleared || 0);
  const relics = Number(deeds.relicsEarned || 0);
  const tier = Number(deeds.craftingTier || 1);
  const closeCalls = Number(deeds.closeCalls || 0);
  if (bosses >= 5 || sorties >= 20) return { knot: 'victory', text: loc.victory };
  if (closeCalls > 0 && deeds.lastEvent === 'close_call') return { knot: 'closeCall', text: loc.closeCall };
  if (hubId === 'carrier_deck_officer') {
    if (sorties >= 10) return { knot: 'sorties10', text: loc.sorties10 };
    if (sorties >= 5) return { knot: 'aircraft', text: loc.aircraft };
    return { knot: 'start', text: loc.start };
  }
  if (bosses >= 3) return { knot: 'boss3', text: loc.boss3 };
  if (hubId === 'voxel_village_elder' && tier >= 2) return { knot: 'tier2', text: loc.tier2 };
  if (hubId === 'warp_room_guide' && relics >= 1) return { knot: 'relic', text: loc.relic };
  return { knot: 'start', text: loc.start };
}
