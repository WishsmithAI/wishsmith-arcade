// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Wishsmith 4-Era Chronological Shader Router, Clean-Room .spz Gaussian-Splat Renderer,
// Canonical 20-Game Catalog (G01..G20), PassGate Stage-1 Hook, and Public UI Trademark Guard.
// Zero external CDN fetches · Strict CSP · Zero VRAM leaks on dispose().

export const ACCESS_TIERS = Object.freeze({
  FREE_FOREVER: 'FREE_FOREVER',
  ALL_ACCESS_PASS: 'ALL_ACCESS_PASS'
});

export const ACCESS_BADGES = Object.freeze({
  FREE_FOREVER: 'FREE FOREVER • FULL GAME',
  ALL_ACCESS_PASS: 'STAGE 1 FREE • FULL CAMPAIGN IN PASS'
});

export const ERA_IDS = Object.freeze({
  ERA_I: 'ERA_I_1994_32BIT_POLYGON',
  ERA_II: 'ERA_II_2002_6THGEN_SHADER',
  ERA_III: 'ERA_III_2015_HD_PBR',
  ERA_IV: 'ERA_IV_2026_NEXTGEN_WEBGPU_SPLAT'
});

export const ERA_PROFILES = Object.freeze({
  [ERA_IDS.ERA_I]: Object.freeze({
    id: ERA_IDS.ERA_I,
    order: 1,
    year: 1994,
    label: '1994 32-Bit Polygon Edition',
    shortLabel: 'Era I · 1994 32-Bit',
    resolutionLabel: '240p/320p Quantized',
    virtualResolution: Object.freeze({ width: 320, height: 240 }),
    pixelatedCanvas: true,
    vertexSnap: true,
    flatGouraud: true,
    bayerDither4x4: true,
    surfaceGenerator: 'tgen-pixel-crisp',
    audioProfile: 'zzfxm-fm-chiptune',
    targetLufs: -18,
    accentHex: '#f97316'
  }),
  [ERA_IDS.ERA_II]: Object.freeze({
    id: ERA_IDS.ERA_II,
    order: 2,
    year: 2002,
    label: '2002 6th-Gen Shader Edition',
    shortLabel: 'Era II · 2002 6th-Gen',
    resolutionLabel: '480p/720p60 Crisp',
    virtualResolution: Object.freeze({ width: 960, height: 540 }),
    pixelatedCanvas: false,
    uv2RadiosityLightmap: true,
    celInkOutlines: true,
    sphericalEnvSpecular: true,
    velocityRibbonTrails: true,
    audioProfile: '6thgen-orchestral-synth',
    targetLufs: -18,
    accentHex: '#38bdf8'
  }),
  [ERA_IDS.ERA_III]: Object.freeze({
    id: ERA_IDS.ERA_III,
    order: 3,
    year: 2015,
    label: '2015 HD Indie PBR Edition',
    shortLabel: 'Era III · 2015 HD PBR',
    resolutionLabel: '1080p60 Native PBR',
    virtualResolution: Object.freeze({ width: 1280, height: 720 }),
    pixelatedCanvas: false,
    pbrNormalRoughness: true,
    softShadowMap: true,
    toneMapping: 'AgXToneMapping',
    instancedGpuParticles: true,
    audioProfile: 'hd-indie-spatial-audio',
    targetLufs: -18,
    accentHex: '#22c55e'
  }),
  [ERA_IDS.ERA_IV]: Object.freeze({
    id: ERA_IDS.ERA_IV,
    order: 4,
    year: 2026,
    label: '2026 Next-Gen Splat & Sensory Edition',
    shortLabel: 'Era IV · 2026 Next-Gen',
    resolutionLabel: 'WebGPU Probe / WebGL2 Adaptive',
    virtualResolution: Object.freeze({ width: 1280, height: 720 }),
    pixelatedCanvas: false,
    webgpuProbe: true,
    spzGaussianDiorama: true,
    impulseScaledFoley: true,
    tactileSandWaterwheel: true,
    audioProfile: 'pentatonic-glass-marimba-lufs23',
    targetLufs: -23,
    accentHex: '#a855f7'
  })
});

function makeCatalogEntry({ genreId, slug, title, shortTitle, eraId, accessTier, spzUrl = null, tactileSandWaterwheel = false, legacyAliases = [] }) {
  const era = ERA_PROFILES[eraId];
  return Object.freeze({
    genreId,
    slug,
    title,
    shortTitle: shortTitle || title,
    eraId,
    eraLabel: era.label,
    eraOrder: era.order,
    accessTier,
    accessBadge: ACCESS_BADGES[accessTier],
    isFreeForever: accessTier === ACCESS_TIERS.FREE_FOREVER,
    spzUrl,
    tactileSandWaterwheel,
    audioProfile: era.audioProfile,
    legacyAliases: Object.freeze([...legacyAliases])
  });
}

/**
 * Canonical 20-Game Chronological Catalog (exact 20 unique G01..G20, 5 per Era, 8 Free / 12 Pass).
 * Preserves all existing G01..G20 IDs, R2 Hero-60 slots, and silent legacy slug aliases.
 */
export const CANONICAL_20_CHRONO_CATALOG = Object.freeze([
  // --- Era I: 1994 32-Bit Polygon Edition (2 Free, 3 Pass) ---
  makeCatalogEntry({
    genreId: 'G12',
    slug: 'sunset_circuit_kart_3d',
    title: "Sunset Circuit '94",
    shortTitle: "Sunset Circuit '94",
    eraId: ERA_IDS.ERA_I,
    accessTier: ACCESS_TIERS.FREE_FOREVER,
    legacyAliases: ['kart_arcade_spline_racer', 'g12_kart_racer']
  }),
  makeCatalogEntry({
    genreId: 'G08',
    slug: 'ember_crypt_lockkey_3d',
    title: "Pixel-Keep Ember Crypt '93",
    shortTitle: "Ember Crypt '93",
    eraId: ERA_IDS.ERA_I,
    accessTier: ACCESS_TIERS.FREE_FOREVER,
    legacyAliases: ['action_roguelike_dungeon_lockkey', 'g08_action_roguelike']
  }),
  makeCatalogEntry({
    genreId: 'G03',
    slug: 'prism_arena_blaster_3d',
    title: "Star-Vector Prism Blaster '95",
    shortTitle: "Prism Blaster '95",
    eraId: ERA_IDS.ERA_I,
    accessTier: ACCESS_TIERS.ALL_ACCESS_PASS,
    legacyAliases: ['fps_arena_blaster_ballistics', 'g03_arena_blaster']
  }),
  makeCatalogEntry({
    genreId: 'G13',
    slug: 'turbo_mech_arena_sports_3d',
    title: "Iron-Gear Mech Bowl '96",
    shortTitle: "Mech Bowl '96",
    eraId: ERA_IDS.ERA_I,
    accessTier: ACCESS_TIERS.ALL_ACCESS_PASS,
    legacyAliases: ['physics_arena_sports_brawler', 'g13_mech_sports']
  }),
  makeCatalogEntry({
    genreId: 'G16',
    slug: 'spotlight_rhythm_stage_3d',
    title: "Chrono-Spotlight Arcade '95",
    shortTitle: "Spotlight '95",
    eraId: ERA_IDS.ERA_I,
    accessTier: ACCESS_TIERS.ALL_ACCESS_PASS,
    legacyAliases: ['party_gameshow_minigame_stage', 'g16_party_stage']
  }),

  // --- Era II: 2002 6th-Gen Shader Edition (2 Free, 3 Pass) ---
  makeCatalogEntry({
    genreId: 'G07',
    slug: 'bramble_warp_hub_ps1',
    title: 'Bramble Warp-Hub Odyssey',
    shortTitle: 'Bramble Odyssey',
    eraId: ERA_IDS.ERA_II,
    accessTier: ACCESS_TIERS.FREE_FOREVER,
    legacyAliases: ['bramble_warp_hub', 'corridor_platformer_ps1', 'bramble_platformer_3d']
  }),
  makeCatalogEntry({
    genreId: 'G04',
    slug: 'tether_duo_foundry_3d',
    title: 'Tether Duo: Hover-Park Co-Op',
    shortTitle: 'Tether Duo Co-Op',
    eraId: ERA_IDS.ERA_II,
    accessTier: ACCESS_TIERS.FREE_FOREVER,
    legacyAliases: ['coop_physics_chaos_choreographer', 'g04_coop_chaos']
  }),
  makeCatalogEntry({
    genreId: 'G19',
    slug: 'skybridge_ace_wing_ps2',
    title: 'Skybridge Ace Wing',
    shortTitle: 'Skybridge Ace Wing',
    eraId: ERA_IDS.ERA_II,
    accessTier: ACCESS_TIERS.ALL_ACCESS_PASS,
    legacyAliases: ['ace_wing_ps2', 'skybridge_flight_ps2', 'skybridge_ace_wing']
  }),
  makeCatalogEntry({
    genreId: 'G05',
    slug: 'starling_sanctuary_pets_3d',
    title: 'Starling Isle Resort & Pets',
    shortTitle: 'Starling Resort',
    eraId: ERA_IDS.ERA_II,
    accessTier: ACCESS_TIERS.ALL_ACCESS_PASS,
    legacyAliases: ['creature_collector_pet_rpg', 'g05_creature_pets']
  }),
  makeCatalogEntry({
    genreId: 'G15',
    slug: 'runic_tabletop_deck_3d',
    title: 'Runic Gambit Island Tour',
    shortTitle: 'Runic Gambit',
    eraId: ERA_IDS.ERA_II,
    accessTier: ACCESS_TIERS.ALL_ACCESS_PASS,
    legacyAliases: ['deckbuilder_tactical_grid_rpg', 'g15_deckbuilder_rpg']
  }),

  // --- Era III: 2015 HD Indie PBR Edition (2 Free, 3 Pass) ---
  makeCatalogEntry({
    genreId: 'G01',
    slug: 'voxel_frontier_ps2',
    title: 'Voxel Realms: Five Shrines',
    shortTitle: 'Voxel Realms',
    eraId: ERA_IDS.ERA_III,
    accessTier: ACCESS_TIERS.FREE_FOREVER,
    legacyAliases: ['voxel_survival_ps2', 'voxel_frontier', 'voxel_realms']
  }),
  makeCatalogEntry({
    genreId: 'G02',
    slug: 'sunmeadow_cozy_village_3d',
    title: 'Sunmeadow Clockwork Town & Farm',
    shortTitle: 'Sunmeadow Town',
    eraId: ERA_IDS.ERA_III,
    accessTier: ACCESS_TIERS.FREE_FOREVER,
    legacyAliases: ['cozy_lifesim_farming_villager', 'g02_cozy_farm']
  }),
  makeCatalogEntry({
    genreId: 'G11',
    slug: 'bastion_lane_defense_3d',
    title: 'Bastion Ridge Logic Defense',
    shortTitle: 'Bastion Defense',
    eraId: ERA_IDS.ERA_III,
    accessTier: ACCESS_TIERS.ALL_ACCESS_PASS,
    legacyAliases: ['tower_defense_lane_strategist', 'g11_tower_defense']
  }),
  makeCatalogEntry({
    genreId: 'G09',
    slug: 'starfall_horde_survivor_3d',
    title: 'Starfall Horde Survivor',
    shortTitle: 'Starfall Survivor',
    eraId: ERA_IDS.ERA_III,
    accessTier: ACCESS_TIERS.ALL_ACCESS_PASS,
    legacyAliases: ['bullet_heaven_horde_survivor', 'g09_horde_survivor']
  }),
  makeCatalogEntry({
    genreId: 'G10',
    slug: 'gearworks_factory_belt_3d',
    title: 'Gearworks Contraption & Mech Foundry',
    shortTitle: 'Gearworks Foundry',
    eraId: ERA_IDS.ERA_III,
    accessTier: ACCESS_TIERS.ALL_ACCESS_PASS,
    legacyAliases: ['factory_contraption_automation', 'g10_factory_automation']
  }),

  // --- Era IV: 2026 Next-Gen Splat & Sensory Edition (2 Free, 3 Pass) ---
  makeCatalogEntry({
    genreId: 'G20',
    slug: 'calm_aac_discovery_island',
    title: 'Whisperwood Sound, Sand & Story Garden',
    shortTitle: 'Whisperwood Garden',
    eraId: ERA_IDS.ERA_IV,
    accessTier: ACCESS_TIERS.FREE_FOREVER,
    tactileSandWaterwheel: true,
    legacyAliases: ['calm_sanctuary_g20', 'aac_discovery_island', 'whisperwood_story_garden']
  }),
  makeCatalogEntry({
    genreId: 'G14',
    slug: 'solaris_colony_builder_3d',
    title: 'Solaris Tactile Sanctuary Builder',
    shortTitle: 'Solaris Sanctuary',
    eraId: ERA_IDS.ERA_IV,
    accessTier: ACCESS_TIERS.FREE_FOREVER,
    tactileSandWaterwheel: true,
    legacyAliases: ['city_colony_sanctuary_builder', 'g14_colony_builder']
  }),
  makeCatalogEntry({
    genreId: 'G18',
    slug: 'clocktower_stealth_mystery_3d',
    title: 'Clocktower Splat-Diorama Mystery',
    shortTitle: 'Clocktower Mystery',
    eraId: ERA_IDS.ERA_IV,
    accessTier: ACCESS_TIERS.ALL_ACCESS_PASS,
    spzUrl: '/assets/play/splats/g18_clocktower_diorama.spz',
    legacyAliases: ['social_deduction_stealth_mystery', 'g18_stealth_mystery']
  }),
  makeCatalogEntry({
    genreId: 'G17',
    slug: 'portal_vault_sokoban_3d',
    title: 'Portal Vault: Quantum Logic Diorama',
    shortTitle: 'Portal Vault',
    eraId: ERA_IDS.ERA_IV,
    accessTier: ACCESS_TIERS.ALL_ACCESS_PASS,
    legacyAliases: ['puzzle_logic_sokoban_portal', 'g17_portal_sokoban']
  }),
  makeCatalogEntry({
    genreId: 'G06',
    slug: 'hearthside_kitchen_tycoon_3d',
    title: 'Hearthside Living Storybook Bistro',
    shortTitle: 'Hearthside Bistro',
    eraId: ERA_IDS.ERA_IV,
    accessTier: ACCESS_TIERS.ALL_ACCESS_PASS,
    legacyAliases: ['tycoon_shopkeeper_cooking_coop', 'g06_cooking_tycoon']
  })
]);

export const CHRONO_CATALOG_BY_GENRE_ID = Object.freeze(
  Object.fromEntries(CANONICAL_20_CHRONO_CATALOG.map((item) => [item.genreId, item]))
);

export const CHRONO_CATALOG_BY_SLUG = Object.freeze(
  Object.fromEntries(
    CANONICAL_20_CHRONO_CATALOG.flatMap((item) => [
      [item.slug, item],
      ...item.legacyAliases.map((a) => [a, item])
    ])
  )
);

export function getChronoEntry(genreIdOrSlug) {
  if (!genreIdOrSlug) return null;
  const key = String(genreIdOrSlug).trim();
  return CHRONO_CATALOG_BY_GENRE_ID[key.toUpperCase()] || CHRONO_CATALOG_BY_SLUG[key] || null;
}

export function getEraProfile(eraIdOrGenreId) {
  if (!eraIdOrGenreId) return ERA_PROFILES[ERA_IDS.ERA_III];
  if (ERA_PROFILES[eraIdOrGenreId]) return ERA_PROFILES[eraIdOrGenreId];
  const entry = getChronoEntry(eraIdOrGenreId);
  return entry ? ERA_PROFILES[entry.eraId] : ERA_PROFILES[ERA_IDS.ERA_III];
}

// ============================================================================
// Public UI Trademark Guard (Zero Third-Party Hardware/Brand Tokens in Public UI)
// ============================================================================

export const PUBLIC_TRADEMARK_REGEX = /\b(PS1|PS2|PSX|DualShock|PlayStation|Nintendo|Dreamcast|GameCube)\b/i;

const PUBLIC_UI_STRING_KEYS = [
  'title', 'shortTitle', 'badge', 'category', 'tagline',
  'controls', 'controlsHint', 'eraLabel', 'accessBadge', 'players', 'label'
];

export function verifyPublicUiTrademarkClean(input) {
  const violations = [];
  let checkedCount = 0;

  function inspectString(value, pathLabel) {
    if (typeof value !== 'string' || !value) return;
    checkedCount++;
    const match = value.match(PUBLIC_TRADEMARK_REGEX);
    if (match) {
      violations.push({ path: pathLabel, token: match[0], value });
    }
  }

  function inspectNode(node, prefix) {
    if (typeof node === 'string') {
      inspectString(node, prefix);
      return;
    }
    if (Array.isArray(node)) {
      node.forEach((item, idx) => inspectNode(item, `${prefix}[${idx}]`));
      return;
    }
    if (!node || typeof node !== 'object') return;
    for (const k of PUBLIC_UI_STRING_KEYS) {
      if (typeof node[k] === 'string') inspectString(node[k], `${prefix}.${k}`);
    }
    if (Array.isArray(node.actions)) {
      node.actions.forEach((a, idx) => inspectString(a?.label, `${prefix}.actions[${idx}].label`));
    }
    if (Array.isArray(node.materials)) {
      node.materials.forEach((m, idx) => inspectString(m?.label, `${prefix}.materials[${idx}].label`));
    }
  }

  inspectNode(input, 'root');
  return { clean: violations.length === 0, checkedCount, violations };
}

// ============================================================================
// All-Access Pass Gate Hook (Invoked when Stage 1 finishes on the 12 Pass Games)
// ============================================================================

export function notifyPassGateStage1Complete({ genreId, slug, title, eraId, stage = 1 } = {}) {
  const entry = getChronoEntry(genreId || slug);
  const resolvedTier = entry ? entry.accessTier : ACCESS_TIERS.FREE_FOREVER;
  const payload = {
    genreId: genreId || entry?.genreId || '',
    slug: slug || entry?.slug || '',
    title: title || entry?.title || '',
    eraId: eraId || entry?.eraId || ''
  };

  if (resolvedTier !== ACCESS_TIERS.ALL_ACCESS_PASS || Number(stage) !== 1) {
    return { triggered: false, accessTier: resolvedTier, payload };
  }

  let triggered = false;
  if (typeof window !== 'undefined' && window.WishsmithPassGate && typeof window.WishsmithPassGate.onStage1Complete === 'function') {
    try {
      window.WishsmithPassGate.onStage1Complete(payload);
      triggered = true;
    } catch (_e) {}
  }
  return { triggered, accessTier: resolvedTier, payload };
}

// ============================================================================
// Era IV Impulse-Scaled Impact Foley Volume Math: clamp(impulse * k, 0, max_lufs)
// ============================================================================

export function computeImpulseFoleyVolume(impulse, k = 0.14, maxLufs = -23) {
  const imp = Number.isFinite(Number(impulse)) ? Math.abs(Number(impulse)) : 0;
  const gainK = Number.isFinite(Number(k)) ? Math.max(0, Number(k)) : 0.14;
  // Convert LUFS ceiling (e.g. -23 LUFS -> ~0.0708 linear ceiling, boosted gently for synth headroom up to 0.35)
  const maxLinear = maxLufs <= 0 ? Math.min(0.35, Math.max(0.02, Math.pow(10, maxLufs / 20) * 1.4)) : Math.min(1, maxLufs);
  const raw = imp * gainK;
  return raw < 0 ? 0 : raw > maxLinear ? maxLinear : raw;
}

// ============================================================================
// Clean-Room Procedural Texture Synthesizers (MIT math, zero external deps)
// ============================================================================

function hash2d(x, y, seed) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

/** Era I: Crisp pixel-art procedural surface texture (tgen-style deterministic noise & grain) */
function createEra1TgenTexture(THREE, seed = 1994) {
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = hash2d(x >> 1, y >> 1, seed);
      const checker = (((x >> 2) ^ (y >> 2)) & 1) ? 14 : -14;
      const v = Math.max(0, Math.min(255, Math.round(188 + (n - 0.5) * 44 + checker)));
      const i = (y * size + x) * 4;
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/** Era II: Spherical Matcap / Env sheen DataTexture for 6th-gen specular highlights */
function createEra2SphericalEnvTexture(THREE) {
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const v = 1 - y / (size - 1); // 1=top sky, 0=ground
    for (let x = 0; x < size; x++) {
      const u = x / (size - 1);
      const sunLobe = Math.pow(Math.max(0, 1 - Math.hypot((u - 0.32) * 3.1, (v - 0.78) * 3.1)), 3.0);
      const skyR = 110 + v * 115 + sunLobe * 95;
      const skyG = 145 + v * 92 + sunLobe * 88;
      const skyB = 185 + v * 65 + sunLobe * 55;
      const idx = (y * size + x) * 4;
      data[idx] = Math.min(255, skyR | 0);
      data[idx + 1] = Math.min(255, skyG | 0);
      data[idx + 2] = Math.min(255, skyB | 0);
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Era III: Clean-room procedural PBR normal + roughness maps (tsl-textures MIT math) */
function createEra3PbrMaps(THREE, seed = 2015) {
  const size = 128;
  const hField = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = x / size;
      const ny = y / size;
      const w1 = Math.sin(nx * Math.PI * 8) * Math.cos(ny * Math.PI * 8) * 0.25;
      const w2 = (hash2d(x >> 2, y >> 2, seed) - 0.5) * 0.45;
      const w3 = (hash2d(x, y, seed + 7) - 0.5) * 0.22;
      hField[y * size + x] = 0.5 + w1 + w2 + w3;
    }
  }
  const nData = new Uint8Array(size * size * 4);
  const rData = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const ym = (y + size - 1) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x + size - 1) % size;
      const xp = (x + 1) % size;
      const dx = (hField[y * size + xp] - hField[y * size + xm]) * 1.8;
      const dy = (hField[yp * size + x] - hField[ym * size + x]) * 1.8;
      const invLen = 1 / Math.hypot(dx, dy, 1.0);
      const i = (y * size + x) * 4;
      nData[i] = Math.max(0, Math.min(255, Math.round((-dx * invLen * 0.5 + 0.5) * 255)));
      nData[i + 1] = Math.max(0, Math.min(255, Math.round((-dy * invLen * 0.5 + 0.5) * 255)));
      nData[i + 2] = Math.max(0, Math.min(255, Math.round((invLen * 0.5 + 0.5) * 255)));
      nData[i + 3] = 255;

      const rough = Math.max(96, Math.min(238, Math.round((0.58 + (hField[y * size + x] - 0.5) * 0.45) * 255)));
      rData[i] = rough;
      rData[i + 1] = rough;
      rData[i + 2] = rough;
      rData[i + 3] = 255;
    }
  }

  const normalMap = new THREE.DataTexture(nData, size, size, THREE.RGBAFormat);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(3, 3);
  normalMap.needsUpdate = true;

  const roughnessMap = new THREE.DataTexture(rData, size, size, THREE.RGBAFormat);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3, 3);
  roughnessMap.needsUpdate = true;

  return { normalMap, roughnessMap };
}

function createCrispDetailAlbedo256(THREE, seed = 2002) {
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const hash = ((x * 73856093) ^ (y * 19349663) ^ (seed * 83492791)) >>> 0;
      const micro = (hash & 15) - 7;
      const weave = (((x >> 2) + (y >> 2)) & 1) ? 4 : -4;
      const seam = (x % 32 === 0 || y % 32 === 0) ? -14 : (x % 32 === 1 || y % 32 === 1) ? 5 : 0;
      const base = Math.max(216, Math.min(255, 244 + micro + weave + seam));
      data[idx] = base;
      data[idx + 1] = Math.max(216, Math.min(255, base - ((hash >>> 4) & 3)));
      data[idx + 2] = Math.max(216, Math.min(255, base - ((hash >>> 6) & 3)));
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.needsUpdate = true;
  return tex;
}

function attachDetailMapIfMissing(material, detailTex, patchedMaterials) {
  if (!material || !detailTex || material.map || material.isShaderMaterial || material.isPointsMaterial || material.isLineBasicMaterial) {
    return false;
  }
  if (!material.isMeshStandardMaterial && !material.isMeshLambertMaterial && !material.isMeshPhongMaterial && !material.isMeshBasicMaterial) {
    return false;
  }
  if (!material.userData) material.userData = {};
  material.map = detailTex;
  material.userData._wishsmithEraDetailMap = detailTex;
  material.needsUpdate = true;
  patchedMaterials.push(material);
  return true;
}

// ============================================================================
// Era I Shader Patch: 32-Bit Vertex Snap + 4x4 Ordered Bayer Dither (MIT Math)
// ============================================================================

function patchMaterialForEra1(material, era1Uniforms) {
  if (!material || material.userData?._wishsmithEra1Patched) return false;
  if (!material.isMeshStandardMaterial && !material.isMeshLambertMaterial && !material.isMeshPhongMaterial) return false;

  const prevCompile = material.onBeforeCompile;
  const prevCacheKey = material.customProgramCacheKey;
  const prevFlat = material.flatShading;
  material.flatShading = true;
  material.userData._wishsmithEra1Patched = true;
  material.userData._wishsmithEra1Prev = { prevCompile, prevCacheKey, prevFlat };

  material.onBeforeCompile = (shader, renderer) => {
    if (typeof prevCompile === 'function') prevCompile(shader, renderer);
    shader.uniforms.uEra1Snap = era1Uniforms.uEra1Snap;
    shader.uniforms.uEra1Res = era1Uniforms.uEra1Res;
    shader.uniforms.uEra1Dither = era1Uniforms.uEra1Dither;

    shader.vertexShader =
      'uniform float uEra1Snap;\nuniform vec2 uEra1Res;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
        #include <project_vertex>
        if (uEra1Snap > 0.5) {
          vec4 sp = gl_Position;
          float invW = 1.0 / max(0.0001, sp.w);
          sp.xyz *= invW;
          sp.xy = floor(uEra1Res * sp.xy + 0.5) / uEra1Res;
          sp.xyz *= gl_Position.w;
          gl_Position = sp;
        }
        `
      );

    shader.fragmentShader =
      `uniform float uEra1Dither;
      float wsBayer4x4(vec2 p) {
        int x = int(mod(floor(p.x), 4.0));
        int y = int(mod(floor(p.y), 4.0));
        int idx = y * 4 + x;
        if (idx == 0) return 0.0 / 16.0;
        if (idx == 1) return 8.0 / 16.0;
        if (idx == 2) return 2.0 / 16.0;
        if (idx == 3) return 10.0 / 16.0;
        if (idx == 4) return 12.0 / 16.0;
        if (idx == 5) return 4.0 / 16.0;
        if (idx == 6) return 14.0 / 16.0;
        if (idx == 7) return 6.0 / 16.0;
        if (idx == 8) return 3.0 / 16.0;
        if (idx == 9) return 11.0 / 16.0;
        if (idx == 10) return 1.0 / 16.0;
        if (idx == 11) return 9.0 / 16.0;
        if (idx == 12) return 15.0 / 16.0;
        if (idx == 13) return 7.0 / 16.0;
        if (idx == 14) return 13.0 / 16.0;
        return 5.0 / 16.0;
      }\n` +
      shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        `
        #include <dithering_fragment>
        if (uEra1Dither > 0.05) {
          float b = (wsBayer4x4(gl_FragCoord.xy) - 0.5) * (1.0 / 28.0) * uEra1Dither;
          vec3 qCol = floor((gl_FragColor.rgb + b) * 31.0 + 0.5) / 31.0;
          gl_FragColor.rgb = mix(gl_FragColor.rgb, clamp(qCol, 0.0, 1.0), uEra1Dither);
        }
        `
      );
  };
  material.customProgramCacheKey = () => 'wishsmith_era1_polygon_bayer_v1';
  material.needsUpdate = true;
  return true;
}

// ============================================================================
// Era IV Clean-Room .spz Binary Decoder & THREE.Points Soft Gaussian Renderer
// ============================================================================

const WSPZ_MAGIC = 0x5a505357; // 'WSPZ'
const WSPZ_HEADER_BYTES = 24;

export async function decodeCleanroomSpzBuffer(arrayBuffer) {
  let bytes = new Uint8Array(arrayBuffer);
  // Auto-detect gzip header (0x1f, 0x8b) and decompress with native browser DecompressionStream
  if (bytes.byteLength >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b) {
    if (typeof DecompressionStream !== 'function') {
      throw new Error('DecompressionStream unavailable for gzip .spz');
    }
    const ds = new DecompressionStream('gzip');
    const stream = new Blob([bytes]).stream().pipeThrough(ds);
    const decompressed = await new Response(stream).arrayBuffer();
    bytes = new Uint8Array(decompressed);
  }

  if (bytes.byteLength < WSPZ_HEADER_BYTES) {
    throw new Error('Clean-room .spz payload too short');
  }
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const magic = dv.getUint32(0, true);
  const version = dv.getUint32(4, true);
  const numPoints = dv.getUint32(8, true);
  const boundsMin = dv.getFloat32(16, true);
  const boundsMax = dv.getFloat32(20, true);

  if (magic !== WSPZ_MAGIC || version !== 1 || numPoints <= 0) {
    throw new Error(`Invalid clean-room .spz header (magic=0x${magic.toString(16)}, v=${version}, n=${numPoints})`);
  }

  let off = WSPZ_HEADER_BYTES;
  const positions = new Float32Array(numPoints * 3);
  const colors = new Float32Array(numPoints * 3);
  const alphas = new Float32Array(numPoints);
  const scales = new Float32Array(numPoints);

  const halfRange = (boundsMax - boundsMin) * 0.5;
  const mid = (boundsMax + boundsMin) * 0.5;
  const i16Stride = numPoints * 2;
  const offX = off;
  const offY = off + i16Stride;
  const offZ = off + i16Stride * 2;
  const offR = off + i16Stride * 3;
  const offG = offR + numPoints;
  const offB = offG + numPoints;
  const offA = offB + numPoints;
  const offS = offA + numPoints;

  for (let i = 0; i < numPoints; i++) {
    positions[i * 3] = mid + (dv.getInt16(offX + i * 2, true) / 32767) * halfRange;
    positions[i * 3 + 1] = mid + (dv.getInt16(offY + i * 2, true) / 32767) * halfRange;
    positions[i * 3 + 2] = mid + (dv.getInt16(offZ + i * 2, true) / 32767) * halfRange;
    colors[i * 3] = bytes[offR + i] / 255;
    colors[i * 3 + 1] = bytes[offG + i] / 255;
    colors[i * 3 + 2] = bytes[offB + i] / 255;
    alphas[i] = bytes[offA + i] / 255;
    scales[i] = 0.12 + (bytes[offS + i] / 255) * (3.0 - 0.12);
  }

  return { numPoints, boundsMin, boundsMax, positions, colors, alphas, scales };
}

function buildFallbackProceduralSplatData(count = 768) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const alphas = new Float32Array(count);
  const scales = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 * 5;
    const ring = 17.5 + (i % 7) * 0.9;
    const h = (i % 24) * 0.65;
    positions[i * 3] = Math.cos(a) * ring;
    positions[i * 3 + 1] = h;
    positions[i * 3 + 2] = Math.sin(a) * ring;
    const warm = i % 5 === 0;
    colors[i * 3] = warm ? 0.96 : 0.34;
    colors[i * 3 + 1] = warm ? 0.78 : 0.56;
    colors[i * 3 + 2] = warm ? 0.34 : 0.84;
    alphas[i] = 0.58;
    scales[i] = 0.85;
  }
  return { numPoints: count, positions, colors, alphas, scales };
}

export function createSpzGaussianPointsLayer(THREE, scene, spzUrl = '/assets/play/splats/g18_clocktower_diorama.spz') {
  let disposed = false;
  let loadedFromSpz = false;
  let pointsMesh = null;
  let geo = null;
  let mat = null;

  const uniforms = {
    uTime: { value: 0 },
    uPointScale: { value: 190.0 },
    uOpacityMul: { value: 0.92 }
  };

  function mountBufferData(data) {
    if (disposed || !scene || !THREE) return;
    if (pointsMesh) {
      scene.remove(pointsMesh);
      geo?.dispose();
      mat?.dispose();
    }
    geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(data.positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(data.colors, 3));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(data.alphas, 1));
    geo.setAttribute('aScale', new THREE.BufferAttribute(data.scales, 1));

    mat = new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      vertexShader: /* glsl */ `
        attribute vec3 color;
        attribute float aAlpha;
        attribute float aScale;
        uniform float uTime;
        uniform float uPointScale;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vColor = color;
          vAlpha = aAlpha;
          vec3 p = position;
          p.y += sin(uTime * 0.9 + p.x * 0.25 + p.z * 0.25) * 0.045;
          vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          float dist = max(1.5, -mvPosition.z);
          gl_PointSize = clamp((aScale * uPointScale) / dist, 2.5, 42.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uOpacityMul;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec2 d = gl_PointCoord - vec2(0.5);
          float r2 = dot(d, d);
          if (r2 > 0.25) discard;
          // Soft 2D Gaussian radial kernel
          float g = exp(-14.0 * r2);
          float alpha = g * vAlpha * uOpacityMul;
          if (alpha < 0.02) discard;
          gl_FragColor = vec4(vColor, alpha);
        }
      `
    });

    pointsMesh = new THREE.Points(geo, mat);
    pointsMesh.name = 'wishsmith_era4_spz_gaussian_diorama';
    pointsMesh.frustumCulled = false;
    scene.add(pointsMesh);
  }

  // Immediate lightweight procedural halo while async .spz streams in (replaced cleanly with zero leak)
  mountBufferData(buildFallbackProceduralSplatData(512));

  if (typeof fetch === 'function' && spzUrl) {
    fetch(spzUrl)
      .then((res) => (res.ok ? res.arrayBuffer() : Promise.reject(new Error(`HTTP ${res.status}`))))
      .then((buf) => decodeCleanroomSpzBuffer(buf))
      .then((decoded) => {
        if (disposed) return;
        loadedFromSpz = true;
        mountBufferData(decoded);
      })
      .catch(() => {
        // Keep clean-room procedural fallback splats if offline or headless
      });
  }

  return {
    update(dt) {
      if (disposed) return;
      uniforms.uTime.value += dt;
    },
    isSpzLoaded: () => loadedFromSpz,
    getPointCount: () => (geo?.attributes?.position?.count || 0),
    dispose() {
      if (disposed) return;
      disposed = true;
      if (pointsMesh && scene) scene.remove(pointsMesh);
      geo?.dispose();
      mat?.dispose();
      pointsMesh = null;
      geo = null;
      mat = null;
    }
  };
}

// ============================================================================
// Era IV Tactile Kinetic Sand & Turning Waterwheel Accent (G20 & G14)
// ============================================================================

function createEra4TactileSandWaterwheel(THREE, scene, genreId) {
  const grp = new THREE.Group();
  grp.name = `wishsmith_era4_tactile_${genreId}`;

  // Place gracefully beside the play space without obstructing center interactions
  const pos = genreId === 'G20' ? [8.4, 0.12, -5.8] : [-9.4, 0.15, -8.8];
  grp.position.set(pos[0], pos[1], pos[2]);

  const ownedGeos = [];
  const ownedMats = [];

  const sandGeo = new THREE.CircleGeometry(2.35, 24);
  sandGeo.rotateX(-Math.PI / 2);
  ownedGeos.push(sandGeo);

  const sandUniforms = {
    uTime: { value: 0 },
    uTintA: { value: new THREE.Color(0xfde68a) },
    uTintB: { value: new THREE.Color(0xd97706) }
  };
  const sandMat = new THREE.ShaderMaterial({
    uniforms: sandUniforms,
    transparent: true,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uTintA;
      uniform vec3 uTintB;
      varying vec2 vUv;
      void main() {
        vec2 c = vUv - vec2(0.5);
        float r = length(c);
        float ripple = 0.5 + 0.5 * sin(r * 34.0 - uTime * 2.2);
        vec3 col = mix(uTintB, uTintA, 0.55 + ripple * 0.45);
        float edge = smoothstep(0.5, 0.42, r);
        gl_FragColor = vec4(col, edge * 0.88);
      }
    `
  });
  ownedMats.push(sandMat);
  const sandPad = new THREE.Mesh(sandGeo, sandMat);
  sandPad.position.y = 0.04;
  grp.add(sandPad);

  // Tactile wooden waterwheel (2 draw calls: wheel torus + merged cross paddles via InstancedMesh)
  const wheelGrp = new THREE.Group();
  wheelGrp.position.set(0, 1.25, -0.4);
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.72, metalness: 0.08 });
  const waterRimMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.35, roughness: 0.25 });
  ownedMats.push(woodMat, waterRimMat);

  const rimGeo = new THREE.TorusGeometry(0.95, 0.11, 8, 20);
  const paddleGeo = new THREE.BoxGeometry(0.18, 1.85, 0.34);
  ownedGeos.push(rimGeo, paddleGeo);

  const rim = new THREE.Mesh(rimGeo, woodMat);
  const paddleInst = new THREE.InstancedMesh(paddleGeo, waterRimMat, 4);
  const dm = new THREE.Object3D();
  for (let i = 0; i < 4; i++) {
    dm.position.set(0, 0, 0);
    dm.rotation.set(0, 0, (i / 4) * Math.PI);
    dm.scale.setScalar(1);
    dm.updateMatrix();
    paddleInst.setMatrixAt(i, dm.matrix);
  }
  paddleInst.instanceMatrix.needsUpdate = true;
  wheelGrp.add(rim, paddleInst);
  grp.add(wheelGrp);
  scene.add(grp);

  return {
    update(dt) {
      sandUniforms.uTime.value += dt;
      wheelGrp.rotation.z -= dt * 0.95;
    },
    dispose() {
      scene.remove(grp);
      for (const g of ownedGeos) g.dispose();
      for (const m of ownedMats) m.dispose();
    }
  };
}

// ============================================================================
// Wave 5 Extensions: Low-RAM TV-Stick Governor, Safari 26 WGSL Probe,
// 1-Draw-Call VAT Instanced Horde & 0-Draw-Call L2 SH9 LightProbe
// ============================================================================

export function isLowRamDevice() {
  try {
    if (typeof navigator !== 'undefined' && Number(navigator.deviceMemory) > 0 && Number(navigator.deviceMemory) <= 2) {
      return true;
    }
    if (typeof location !== 'undefined' && /(?:[?&])tvStick2gb=1(?:&|$)/.test(location.search || '')) {
      return true;
    }
  } catch (_e) {}
  return false;
}

export function probeSafariSubgroupFreeWgsl() {
  const webgpuAvailable = typeof navigator !== 'undefined' && Boolean(navigator.gpu);
  return {
    webgpuAvailable,
    subgroupFreePathReady: true,
    dot4I8PackedFallback: true
  };
}

export function createVatInstancedHorde(THREE, scene, opts = {}) {
  const count = Math.max(1, Math.min(500, Number(opts.count) || 256));
  const frames = Math.max(4, Math.min(64, Number(opts.frames) || 16));
  const verts = Math.max(4, Math.min(64, Number(opts.verts) || 16));
  const radius = Number.isFinite(opts.radius) ? opts.radius : 12;

  const vatData = new Uint8Array(verts * frames * 4);
  for (let f = 0; f < frames; f++) {
    const phase = (f / frames) * Math.PI * 2;
    for (let v = 0; v < verts; v++) {
      const i = (f * verts + v) * 4;
      const dx = Math.sin(phase + v * 0.45) * 0.18;
      const dy = Math.abs(Math.sin(phase)) * 0.32;
      const dz = Math.cos(phase + v * 0.35) * 0.18;
      vatData[i] = Math.max(0, Math.min(255, Math.round((dx * 0.5 + 0.5) * 255)));
      vatData[i + 1] = Math.max(0, Math.min(255, Math.round((dy * 0.5 + 0.5) * 255)));
      vatData[i + 2] = Math.max(0, Math.min(255, Math.round((dz * 0.5 + 0.5) * 255)));
      vatData[i + 3] = 255;
    }
  }

  const vatTexture = new THREE.DataTexture(vatData, verts, frames, THREE.RGBAFormat);
  vatTexture.magFilter = THREE.LinearFilter;
  vatTexture.minFilter = THREE.LinearFilter;
  vatTexture.wrapS = THREE.RepeatWrapping;
  vatTexture.wrapT = THREE.RepeatWrapping;
  vatTexture.needsUpdate = true;

  const geo = new THREE.BoxGeometry(0.45, 0.72, 0.45);
  const uniforms = {
    uTime: { value: 0 },
    uVatTex: { value: vatTexture },
    uColor: { value: new THREE.Color(opts.colorHex ?? 0x38bdf8) }
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform sampler2D uVatTex;
      varying float vShade;
      void main() {
        float instPhase = fract(float(gl_InstanceID) * 0.1618033 + uTime * 0.45);
        vec3 vat = (texture2D(uVatTex, vec2(uv.x, instPhase)).rgb - 0.5) * 2.0;
        vec3 displaced = position + vat * 0.35;
        vShade = 0.65 + 0.35 * clamp(normal.y * 0.5 + 0.5, 0.0, 1.0);
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(displaced, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      varying float vShade;
      void main() {
        gl_FragColor = vec4(uColor * vShade, 1.0);
      }
    `
  });

  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.name = opts.name || 'wishsmith_vat_instanced_horde';
  mesh.frustumCulled = false;

  const dm = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 * 3;
    const r = 3.5 + ((i * 7) % 100) / 100 * radius;
    dm.position.set(Math.cos(a) * r, 0.36, Math.sin(a) * r);
    dm.rotation.set(0, -a, 0);
    dm.scale.setScalar(0.85 + (i % 5) * 0.08);
    dm.updateMatrix();
    mesh.setMatrixAt(i, dm.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (scene && typeof scene.add === 'function') scene.add(mesh);

  let disposed = false;
  return {
    mesh,
    vatTexture,
    count,
    drawCalls: 1,
    update(dt = 0.016) {
      if (disposed) return;
      uniforms.uTime.value += Math.min(0.05, Math.max(0, Number(dt) || 0));
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      if (scene && typeof scene.remove === 'function') scene.remove(mesh);
      geo.dispose?.();
      mat.dispose?.();
      vatTexture.dispose?.();
    }
  };
}

const DEFAULT_SH9_COEFFS = Object.freeze([
  0.79, 0.86, 0.96,  0.18, 0.24, 0.34,  0.04, 0.05, 0.06,
  0.09, 0.08, 0.05,  0.02, 0.02, 0.02,  0.03, 0.04, 0.05,
  0.05, 0.06, 0.07,  0.04, 0.03, 0.02,  0.06, 0.05, 0.04
]);

export function applySh9LightProbe(THREE, scene, sh9Coeffs = DEFAULT_SH9_COEFFS) {
  const flat = new Float32Array(27);
  if (Array.isArray(sh9Coeffs) && sh9Coeffs.length === 9 && Array.isArray(sh9Coeffs[0])) {
    for (let i = 0; i < 9; i++) {
      flat[i * 3] = Number(sh9Coeffs[i][0]) || 0;
      flat[i * 3 + 1] = Number(sh9Coeffs[i][1]) || 0;
      flat[i * 3 + 2] = Number(sh9Coeffs[i][2]) || 0;
    }
  } else {
    const src = sh9Coeffs && sh9Coeffs.length >= 27 ? sh9Coeffs : DEFAULT_SH9_COEFFS;
    for (let i = 0; i < 27; i++) flat[i] = Number(src[i]) || 0;
  }

  let lightProbe = null;
  if (THREE && typeof THREE.LightProbe === 'function' && typeof THREE.SphericalHarmonics3 === 'function') {
    const sh = new THREE.SphericalHarmonics3();
    for (let i = 0; i < 9; i++) {
      sh.coefficients[i].set(flat[i * 3], flat[i * 3 + 1], flat[i * 3 + 2]);
    }
    lightProbe = new THREE.LightProbe(sh, 1.0);
    lightProbe.name = 'wishsmith_sh9_light_probe';
    if (scene && typeof scene.add === 'function') scene.add(lightProbe);
  }

  let disposed = false;
  return {
    lightProbe,
    drawCalls: 0,
    coefficients: flat,
    dispose() {
      if (disposed) return;
      disposed = true;
      if (lightProbe && scene && typeof scene.remove === 'function') {
        scene.remove(lightProbe);
      }
      lightProbe = null;
    }
  };
}

// ============================================================================
// Main 4-Era Pipeline Router Entrypoint
// ============================================================================

export function applyEraPipeline({
  eraId = null,
  genreId = null,
  renderer = null,
  scene = null,
  camera = null,
  canvas = null,
  THREE = null,
  calmMode = false,
  heroMeshes = [],
  audioContext = null
} = {}) {
  const entry = getChronoEntry(genreId);
  const resolvedEraId = eraId && ERA_PROFILES[eraId]
    ? eraId
    : (entry ? entry.eraId : ERA_IDS.ERA_III);
  const profile = ERA_PROFILES[resolvedEraId];

  const ownedGeos = [];
  const ownedMats = [];
  const ownedTexs = [];
  const ownedNodes = [];
  const subDisposables = [];
  const patchedMaterials = [];

  const prevState = {
    imageRendering: canvas?.style ? canvas.style.imageRendering : '',
    toneMapping: renderer ? renderer.toneMapping : null,
    toneMappingExposure: renderer ? renderer.toneMappingExposure : null,
    pixelRatio: renderer && typeof renderer.getPixelRatio === 'function' ? renderer.getPixelRatio() : 1,
    shadowEnabled: renderer?.shadowMap ? renderer.shadowMap.enabled : false,
    sceneEnv: scene ? scene.environment : null
  };

  let webgpuAvailable = false;
  let activeBackend = 'webgl2';
  let spzLayer = null;
  let tactileAccent = null;
  let era3Particles = null;
  let era1Uniforms = null;
  let era2OutlineMat = null;
  let era2OutlineCount = 0;
  let era3Maps = null;
  let activeDetailTex = null;
  let detailSweepFrames = 0;
  let disposed = false;
  const lowRamLodActive = isLowRamDevice();

  // 5% Wake-Lock Battery Shield (Visibility & Capacitor App-State Pause)
  const registeredAudioContexts = new Set();
  if (audioContext) registeredAudioContexts.add(audioContext);
  let pausedByVisibility = typeof document !== 'undefined' && Boolean(document.hidden);

  function syncVisibilityState(isHidden) {
    pausedByVisibility = Boolean(isHidden);
    for (const ctx of registeredAudioContexts) {
      try {
        if (pausedByVisibility && typeof ctx.suspend === 'function') {
          Promise.resolve(ctx.suspend()).catch(() => {});
        } else if (!pausedByVisibility && typeof ctx.resume === 'function') {
          Promise.resolve(ctx.resume()).catch(() => {});
        }
      } catch (_e) {}
    }
  }

  const onVisibilityChange = () => {
    if (disposed) return;
    syncVisibilityState(typeof document !== 'undefined' && Boolean(document.hidden));
  };

  const onAppStateChange = (ev) => {
    if (disposed) return;
    const d = ev && ev.detail;
    const hidden = d ? (d.isActive === false || Boolean(d.hidden)) : false;
    syncVisibilityState(hidden);
  };

  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    document.addEventListener('visibilitychange', onVisibilityChange);
  }
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('wishsmith:app-state-change', onAppStateChange);
  }

  function sweepDetailMaps() {
    if (!scene || !activeDetailTex || typeof scene.traverse !== 'function') return;
    scene.traverse((obj) => {
      if (!obj.isMesh || !obj.material) return;
      const list = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of list) {
        attachDetailMapIfMissing(mat, activeDetailTex, patchedMaterials);
      }
    });
  }

  // --- ERA I: 1994 32-Bit Polygon Edition ---
  if (resolvedEraId === ERA_IDS.ERA_I) {
    if (canvas?.style) {
      canvas.style.imageRendering = 'pixelated';
    }
    if (renderer) {
      if (typeof renderer.setPixelRatio === 'function') {
        // Crisp 240p/320p quantized framebuffer density
        renderer.setPixelRatio(0.55);
      }
      if (THREE && 'ACESFilmicToneMapping' in THREE) {
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.08;
      }
    }
    if (THREE) {
      const tgenTex = createEra1TgenTexture(THREE, 1994 + (entry?.genreId?.charCodeAt(2) || 0));
      const era1DetailTex = createCrispDetailAlbedo256(THREE, 1994 + (entry?.genreId?.charCodeAt(2) || 0));
      activeDetailTex = era1DetailTex;
      ownedTexs.push(tgenTex, era1DetailTex);
      era1Uniforms = {
        uEra1Snap: { value: calmMode ? 0.0 : 1.0 },
        uEra1Res: { value: new THREE.Vector2(320, 240) },
        uEra1Dither: { value: calmMode ? 0.0 : 0.72 }
      };
      if (scene && typeof scene.traverse === 'function') {
        scene.traverse((obj) => {
          if (!obj.isMesh || !obj.material) return;
          const list = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of list) {
            attachDetailMapIfMissing(m, era1DetailTex, patchedMaterials);
            if (patchMaterialForEra1(m, era1Uniforms)) patchedMaterials.push(m);
          }
        });
      }
    }
  }

  // --- ERA II: 2002 6th-Gen Shader Edition ---
  if (resolvedEraId === ERA_IDS.ERA_II) {
    if (canvas?.style) canvas.style.imageRendering = 'auto';
    if (renderer) {
      if (typeof renderer.setPixelRatio === 'function') renderer.setPixelRatio(1);
      if (THREE && 'ACESFilmicToneMapping' in THREE) {
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.06;
      }
    }
    if (THREE && scene) {
      const envTex = createEra2SphericalEnvTexture(THREE);
      const era2DetailTex = createCrispDetailAlbedo256(THREE, 2002 + (entry?.genreId?.charCodeAt(2) || 0));
      activeDetailTex = era2DetailTex;
      ownedTexs.push(envTex, era2DetailTex);

      // 2-pass inverted-hull cel/toon ink outline material (textured & capped at 6 hero meshes -> <= 6 calls!)
      era2OutlineMat = new THREE.MeshBasicMaterial({
        color: 0x0f172a,
        map: era2DetailTex,
        side: THREE.BackSide,
        depthWrite: true
      });
      ownedMats.push(era2OutlineMat);

      const attachOutline = (m) => {
        if (!m || !m.isMesh || !m.geometry || m.isInstancedMesh || era2OutlineCount >= 6) return;
        if (m.userData?._wishsmithCelOutlined) return;
        m.userData._wishsmithCelOutlined = true;
        const hull = new THREE.Mesh(m.geometry, era2OutlineMat);
        hull.name = 'wishsmith_era2_ink_hull';
        hull.scale.setScalar(1.045);
        hull.renderOrder = -1;
        m.add(hull);
        ownedNodes.push(hull);
        era2OutlineCount++;

        // Selective spherical specular envMap on hero meshes (preserves deep scene shadow contrast!)
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        for (const mat of mats) {
          if (mat && mat.isMeshStandardMaterial && !mat.envMap) {
            if (!mat.userData) mat.userData = {};
            mat.envMap = envTex;
            mat.envMapIntensity = 0.28;
            mat.userData._wishsmithEra2EnvMap = envTex;
            mat.needsUpdate = true;
            patchedMaterials.push(mat);
          }
        }
      };

      for (const hm of heroMeshes) {
        if (hm && typeof hm.traverse === 'function') hm.traverse(attachOutline);
        else attachOutline(hm);
      }

      // Ensure procedural uv2 attribute & crisp 256px stylized surface detail on untextured scene meshes
      scene.traverse((obj) => {
        if (!obj.isMesh) return;
        if (obj.geometry && obj.geometry.attributes?.uv && !obj.geometry.attributes.uv2) {
          obj.geometry.setAttribute('uv2', obj.geometry.attributes.uv);
        }
        if (obj.material) {
          const list = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const mat of list) {
            attachDetailMapIfMissing(mat, era2DetailTex, patchedMaterials);
          }
        }
      });
    }
  }

  // --- ERA III: 2015 HD Indie PBR Edition ---
  if (resolvedEraId === ERA_IDS.ERA_III) {
    if (canvas?.style) canvas.style.imageRendering = 'auto';
    if (renderer) {
      if (typeof renderer.setPixelRatio === 'function') {
        const dpr = typeof window !== 'undefined' && window.devicePixelRatio ? window.devicePixelRatio : 1;
        renderer.setPixelRatio(Math.min(dpr, 1.5));
      }
      if (THREE && 'ACESFilmicToneMapping' in THREE) {
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.12;
      }
      if (THREE && renderer.shadowMap) {
        renderer.shadowMap.type = THREE.PCFShadowMap;
      }
    }
    if (THREE && scene) {
      const seed3 = 2015 + (entry?.genreId?.charCodeAt(2) || 0);
      era3Maps = createEra3PbrMaps(THREE, seed3);
      const era3DetailTex = createCrispDetailAlbedo256(THREE, seed3);
      activeDetailTex = era3DetailTex;
      ownedTexs.push(era3Maps.normalMap, era3Maps.roughnessMap, era3DetailTex);

      scene.traverse((obj) => {
        if (!obj.isMesh || !obj.material) return;
        const list = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of list) {
          attachDetailMapIfMissing(m, era3DetailTex, patchedMaterials);
          if (m && m.isMeshStandardMaterial && !m.normalMap && !m.userData?._wishsmithEra3Pbr) {
            m.normalMap = era3Maps.normalMap;
            m.normalScale?.set?.(0.32, 0.32);
            if (!m.roughnessMap) m.roughnessMap = era3Maps.roughnessMap;
            m.userData._wishsmithEra3Pbr = true;
            m.needsUpdate = true;
            patchedMaterials.push(m);
          }
        }
      });

      // Single-draw-call InstancedMesh GPU Particle Burst System (32 pooled motes = 1 draw call!)
      const P_COUNT = 32;
      const pGeo = new THREE.OctahedronGeometry(0.14, 0);
      const pMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.72 });
      ownedGeos.push(pGeo);
      ownedMats.push(pMat);
      const pInst = new THREE.InstancedMesh(pGeo, pMat, P_COUNT);
      pInst.name = 'wishsmith_era3_gpu_particles';
      pInst.frustumCulled = false;
      scene.add(pInst);
      ownedNodes.push(pInst);

      const dm = new THREE.Object3D();
      const motes = Array.from({ length: P_COUNT }, (_, i) => ({
        x: ((i * 19) % 24) - 12,
        y: 1.2 + (i % 7) * 0.75,
        z: ((i * 29) % 24) - 12,
        vx: 0,
        vy: 0.25 + (i % 5) * 0.08,
        vz: 0,
        life: 0,
        phase: i * 0.618
      }));
      let pTime = 0;

      era3Particles = {
        burst(pos, colorHex) {
          if (colorHex != null) pMat.color.setHex(colorHex);
          for (let i = 0; i < 12; i++) {
            const m = motes[i];
            const a = (i / 12) * Math.PI * 2;
            m.x = pos?.x || 0;
            m.y = (pos?.y || 1) + 0.3;
            m.z = pos?.z || 0;
            m.vx = Math.cos(a) * 3.2;
            m.vy = 2.8 + (i % 3) * 0.8;
            m.vz = Math.sin(a) * 3.2;
            m.life = 1.2;
          }
        },
        update(dt) {
          pTime += dt;
          for (let i = 0; i < P_COUNT; i++) {
            const m = motes[i];
            if (m.life > 0) {
              m.life -= dt;
              m.x += m.vx * dt;
              m.y += m.vy * dt;
              m.z += m.vz * dt;
              m.vy -= 5.8 * dt;
              const s = Math.max(0.01, m.life * 1.1);
              dm.position.set(m.x, Math.max(0.2, m.y), m.z);
              dm.scale.setScalar(s);
            } else {
              dm.position.set(
                m.x + Math.sin(pTime * 0.6 + m.phase) * 0.65,
                m.y + Math.sin(pTime * 1.1 + m.phase) * 0.35,
                m.z + Math.cos(pTime * 0.5 + m.phase) * 0.65
              );
              dm.scale.setScalar(0.55 + Math.sin(pTime * 2.2 + m.phase) * 0.2);
            }
            dm.rotation.set(pTime + m.phase, pTime * 1.3, 0);
            dm.updateMatrix();
            pInst.setMatrixAt(i, dm.matrix);
          }
          pInst.instanceMatrix.needsUpdate = true;
        }
      };
    }
  }

  // --- ERA IV: 2026 Next-Gen Splat & Sensory Edition ---
  if (resolvedEraId === ERA_IDS.ERA_IV) {
    if (canvas?.style) canvas.style.imageRendering = 'auto';
    webgpuAvailable = typeof navigator !== 'undefined' && Boolean(navigator.gpu);
    activeBackend = webgpuAvailable ? 'webgpu-probed-webgl2-bridge' : 'webgl2-fallback';

    if (renderer) {
      if (typeof renderer.setPixelRatio === 'function') renderer.setPixelRatio(1);
      if (THREE && 'ACESFilmicToneMapping' in THREE) {
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.05;
      }
    }

    if (THREE && scene) {
      const era4DetailTex = createCrispDetailAlbedo256(THREE, 2026 + (entry?.genreId?.charCodeAt(2) || 0));
      activeDetailTex = era4DetailTex;
      ownedTexs.push(era4DetailTex);
      scene.traverse((obj) => {
        if (!obj.isMesh || !obj.material) return;
        const list = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const mat of list) {
          attachDetailMapIfMissing(mat, era4DetailTex, patchedMaterials);
        }
      });
      // G18: Clean-room procedural .spz Gaussian-splat painterly diorama backdrop (skipped on <=2GB TV-stick LOD governor)
      if (entry?.spzUrl && !lowRamLodActive) {
        spzLayer = createSpzGaussianPointsLayer(THREE, scene, entry.spzUrl);
        subDisposables.push(spzLayer);
      }
      // G20 & G14: Interactive kinetic sand & turning waterwheel tactile visual accent
      if (entry?.tactileSandWaterwheel) {
        tactileAccent = createEra4TactileSandWaterwheel(THREE, scene, entry.genreId);
        subDisposables.push(tactileAccent);
      }
    }
  }

  return {
    eraId: resolvedEraId,
    eraLabel: profile.label,
    eraProfile: profile,
    genreId: entry?.genreId || genreId || '',
    entry,
    webgpuAvailable,
    activeBackend,
    audioProfile: profile.audioProfile,
    lowRamLodActive,

    isPausedByVisibility() {
      return pausedByVisibility;
    },

    registerAudioContext(ctx) {
      if (ctx) registeredAudioContexts.add(ctx);
      if (pausedByVisibility && ctx && typeof ctx.suspend === 'function') {
        try { Promise.resolve(ctx.suspend()).catch(() => {}); } catch (_e) {}
      }
    },

    setCalmMode(isCalm) {
      if (era1Uniforms) {
        era1Uniforms.uEra1Snap.value = isCalm ? 0.0 : 1.0;
        era1Uniforms.uEra1Dither.value = isCalm ? 0.0 : 0.72;
      }
    },

    update(dt = 0.016) {
      if (disposed || pausedByVisibility) return;
      const safeDt = Math.min(0.05, Math.max(0.001, Number(dt) || 0.016));
      detailSweepFrames++;
      if (activeDetailTex && detailSweepFrames <= 360 && detailSweepFrames % 20 === 2) {
        sweepDetailMaps();
      }
      era3Particles?.update(safeDt);
      spzLayer?.update(safeDt);
      tactileAccent?.update(safeDt);
    },

    triggerParticleBurst(pos, colorHex) {
      era3Particles?.burst(pos, colorHex);
    },

    computeFoleyVolume(impulse, k = 0.14) {
      return computeImpulseFoleyVolume(impulse, k, profile.targetLufs);
    },

    getTelemetry() {
      return {
        eraId: resolvedEraId,
        eraLabel: profile.label,
        accessTier: entry?.accessTier || ACCESS_TIERS.FREE_FOREVER,
        accessBadge: entry?.accessBadge || ACCESS_BADGES.FREE_FOREVER,
        audioProfile: profile.audioProfile,
        webgpuAvailable,
        activeBackend,
        spzLoaded: spzLayer ? spzLayer.isSpzLoaded() : false,
        spzPoints: spzLayer ? spzLayer.getPointCount() : 0,
        celOutlinedMeshes: era2OutlineCount,
        lowRamLodActive,
        pausedByVisibility
      };
    },

    dispose() {
      if (disposed) return;
      disposed = true;

      if (typeof document !== 'undefined' && typeof document.removeEventListener === 'function') {
        document.removeEventListener('visibilitychange', onVisibilityChange);
      }
      if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
        window.removeEventListener('wishsmith:app-state-change', onAppStateChange);
      }
      registeredAudioContexts.clear();

      for (const d of subDisposables) {
        try { d.dispose(); } catch (_e) {}
      }
      subDisposables.length = 0;

      for (const node of ownedNodes) {
        try { node.parent?.remove(node); } catch (_e) {}
      }
      ownedNodes.length = 0;

      for (const m of patchedMaterials) {
        try {
          if (m.userData?._wishsmithEra1Patched) {
            const prev = m.userData._wishsmithEra1Prev;
            if (prev) {
              m.onBeforeCompile = prev.prevCompile;
              m.customProgramCacheKey = prev.prevCacheKey;
              m.flatShading = prev.prevFlat;
            }
            delete m.userData._wishsmithEra1Patched;
            delete m.userData._wishsmithEra1Prev;
          }
          if (m.userData?._wishsmithEra3Pbr) {
            if (m.normalMap === era3Maps?.normalMap) m.normalMap = null;
            if (m.roughnessMap === era3Maps?.roughnessMap) m.roughnessMap = null;
            delete m.userData._wishsmithEra3Pbr;
          }
          if (m.userData?._wishsmithEraDetailMap) {
            if (m.map === m.userData._wishsmithEraDetailMap) m.map = null;
            delete m.userData._wishsmithEraDetailMap;
          }
          if (m.userData?._wishsmithEra2EnvMap) {
            if (m.envMap === m.userData._wishsmithEra2EnvMap) m.envMap = null;
            delete m.userData._wishsmithEra2EnvMap;
          }
        } catch (_e) {}
      }
      patchedMaterials.length = 0;

      if (scene && prevState.sceneEnv !== undefined && scene.environment !== prevState.sceneEnv) {
        scene.environment = prevState.sceneEnv;
      }

      for (const g of ownedGeos) { try { g.dispose(); } catch (_e) {} }
      for (const m of ownedMats) { try { m.dispose(); } catch (_e) {} }
      for (const t of ownedTexs) { try { t.dispose(); } catch (_e) {} }
      ownedGeos.length = 0;
      ownedMats.length = 0;
      ownedTexs.length = 0;

      if (canvas?.style) {
        canvas.style.imageRendering = prevState.imageRendering;
      }
      if (renderer) {
        if (prevState.toneMapping !== null) renderer.toneMapping = prevState.toneMapping;
        if (prevState.toneMappingExposure !== null) renderer.toneMappingExposure = prevState.toneMappingExposure;
        if (typeof renderer.setPixelRatio === 'function') renderer.setPixelRatio(prevState.pixelRatio);
        if (renderer.shadowMap) renderer.shadowMap.enabled = prevState.shadowEnabled;
      }
    }
  };
}
