// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Canonical 16-Genre 3D WebGL2 Registry (G02..G06, G08..G18) mapped onto 6 Reusable
// Three.js WebGL2 + Rapier3D Camera-and-Control Rigs (`shared_16genre_3d_rigs.js`).
// Completes 20/20 Wishsmith Genres alongside flagship kernels G01, G07, G19, G20.

import {
  createSplineRacerRig, createIsometricTacticalRig, createActionHubRig,
  createSidePlaneRig, createTactileDioramaRig, createCoopPhysicsArenaRig, RIG_BUILDERS
} from './shared_16genre_3d_rigs.js';
import { CHRONO_CATALOG_BY_GENRE_ID } from './era_pipeline_router.js';

export const RIG_CATALOG_6 = Object.freeze({
  rig_a: { id: 'rig_a', name: 'Rig A — Spline Arcade Kart / Outrun / Vehicle Racer', camera: 'Chase / Bumper +8 deg Boost FOV', genres: ['G12'] },
  rig_b: { id: 'rig_b', name: 'Rig B — Isometric Tactical Diorama / Tower Defense / Factory', camera: '35 deg Telephoto Isometric', genres: ['G10', 'G11', 'G14'] },
  rig_c: { id: 'rig_c', name: 'Rig C — 3/4 Action-RPG / Cozy Life-Sim / Twin-Stick Arena Hub', camera: 'Spring-Arm 3/4 Follow', genres: ['G02', 'G09', 'G18'] },
  rig_d: { id: 'rig_d', name: 'Rig D — 2.5D Side-Plane Brawler / Metroidvania / Arena Shooter', camera: 'Locked Z-Plane 3D Corridor', genres: ['G03', 'G08'] },
  rig_e: { id: 'rig_e', name: 'Rig E — Tactile 3D Tabletop / Puzzle / Tycoon / Creature Diorama', camera: 'Orbit-Damped 3D Diorama', genres: ['G05', 'G06', 'G15', 'G17'] },
  rig_f: { id: 'rig_f', name: 'Rig F — 3D Co-Op Physics Chaos / Mech / Rhythm Arena', camera: 'Dynamic Co-Op Arena Tracking', genres: ['G04', 'G13', 'G16'] }
});

function defineGenreWorld(spec) {
  const builder = RIG_BUILDERS[spec.rigId];
  if (typeof builder !== 'function') throw new Error(`Unknown 3D rig '${spec.rigId}' for '${spec.genreId}'`);
  const chrono = CHRONO_CATALOG_BY_GENRE_ID[spec.genreId];
  if (!chrono) throw new Error(`Missing chronological catalog entry for '${spec.genreId}'`);
  const actions = [
    ...spec.actions,
    ...(spec.rigId === 'rig_c' ? [{ id: 'lang-toggle', label: '🌐 EN / ES' }] : []),
    { id: 'calm-toggle', label: spec.calmLabel || '🌿 Calm' },
    { id: 'next-stage', label: spec.nextLabel || '🗺 Next Stage' }
  ];
  const enrichedSpec = {
    ...spec,
    title: chrono.title,
    shortTitle: chrono.shortTitle,
    eraId: chrono.eraId,
    eraLabel: chrono.eraLabel,
    accessTier: chrono.accessTier,
    accessBadge: chrono.accessBadge,
    audioProfile: chrono.audioProfile,
    spzUrl: chrono.spzUrl
  };
  return Object.freeze({
    slug: spec.slug, genreId: spec.genreId, canonicalGenre: spec.canonicalGenre,
    rigId: spec.rigId, rigName: RIG_CATALOG_6[spec.rigId].name,
    title: chrono.title, shortTitle: chrono.shortTitle, badge: spec.badge,
    eraId: chrono.eraId, eraLabel: chrono.eraLabel,
    accessTier: chrono.accessTier, accessBadge: chrono.accessBadge,
    audioProfile: chrono.audioProfile, spzUrl: chrono.spzUrl,
    category: spec.category, tagline: spec.tagline, engine: 'three-webgl2',
    players: spec.players, controls: spec.controls, controlsHint: spec.controls,
    aliases: Object.freeze(spec.aliases || [spec.canonicalGenre, spec.genreId.toLowerCase()]),
    actions: Object.freeze(actions), glbSlot: spec.glbSlot,
    create(ctx) { return builder(ctx, enrichedSpec); }
  });
}

export const WORLD_G02_SUNMEADOW_VILLAGE = defineGenreWorld({
  slug: 'sunmeadow_cozy_village_3d', genreId: 'G02', canonicalGenre: 'cozy_lifesim_farming_villager',
  rigId: 'rig_c', subMode: 'cozy_farm', title: 'Sunmeadow Clockwork Town & Farm', shortTitle: 'Sunmeadow Town',
  badge: 'G02 · Cozy Life-Sim', category: '3D Cozy Life-Sim', players: '1P Cozy · Keyboard / Gamepad',
  tagline: 'Tend sunlit 3D gardens, craft gifts, and chat with Memory-Card-aware villagers.',
  controls: 'WASD/Arrows Move · Space/Click Water & Harvest · T Talk Villager · EN/ES Toggle',
  aliases: ['cozy_lifesim_farming_villager', 'g02_cozy_farm'], npcId: 'sunmeadow_elder', hubBankId: 'voxel_village_elder', glbSlot: 'g02_windmill_shrine.glb',
  palette: { skyTop: 0x2563eb, skyMid: 0xbae6fd, skyBot: 0x3f8f4e, fog: 0xa7def7, ground: 0x52b04d, groundAlt: 0x3b8a3a, wall: 0xa16207, hero: 0xea580c, accent: 0xfbbf24, item: 0x22c55e },
  actions: [{ id: 'primary-act', label: '🌱 Tend / Harvest' }, { id: 'talk-npc', label: '💬 Villager Chat' }], nextLabel: '🏡 Next Season'
});

export const WORLD_G03_PRISM_ARENA_BLASTER = defineGenreWorld({
  slug: 'prism_arena_blaster_3d', genreId: 'G03', canonicalGenre: 'fps_arena_blaster_ballistics',
  rigId: 'rig_d', subMode: 'blaster', title: "Star-Vector Prism Blaster '95", shortTitle: "Prism Blaster '95",
  badge: 'G03 · Arena Blaster', category: '2.5D/3D Arena Shooter', players: '1P · Keyboard / Mouse / Gamepad',
  tagline: 'Kinetic plasma bolts, Coyote/Buffer jumps, hitstop knockback, and key-card vault breaches.',
  controls: 'A/D Move · W/Space Jump · E/Click Plasma Bolt · Clear Drones & Unlock Vault',
  aliases: ['fps_arena_blaster_ballistics', 'g03_arena_blaster'], glbSlot: 'g03_prism_vault_gate.glb',
  palette: { skyTop: 0x0f172a, skyMid: 0x1e3a8a, skyBot: 0x020617, fog: 0x1e293b, platform: 0x475569, bg: 0x1e1b4b, hero: 0x38bdf8, accent: 0x22d3ee, foe: 0xf43f5e },
  actions: [{ id: 'attack', label: '⚡ Fire Bolt' }, { id: 'jump', label: '⬆ Jump' }], nextLabel: '🗺 Next Sector'
});

export const WORLD_G04_TETHER_DUO_FOUNDRY = defineGenreWorld({
  slug: 'tether_duo_foundry_3d', genreId: 'G04', canonicalGenre: 'coop_physics_chaos_choreographer',
  rigId: 'rig_f', subMode: 'coop_chaos', title: 'Tether Duo: Hover-Park Co-Op', shortTitle: 'Tether Duo Co-Op',
  badge: 'G04 · Co-Op Physics', category: '3D Co-Op Physics Chaos', players: '1P + Buddy AI / 2P Co-Op · Gamepad',
  tagline: 'Synchronize articulated partner rigs across paired pressure plates and elastic physics tethers.',
  controls: 'P1 WASD · P2 Arrows (or Buddy AI) · Space Impulse Dash · V Chapter Atmosphere',
  aliases: ['coop_physics_chaos_choreographer', 'g04_coop_chaos'], glbSlot: 'g04_coop_vault_core.glb',
  palette: { skyTop: 0x312e81, skyMid: 0x7c3aed, skyBot: 0x1e1b4b, fog: 0x4c1d95, floor: 0x334155, floorAlt: 0x1e293b, hero: 0xf97316, partner: 0x38bdf8, accent: 0xfacc15 },
  actions: [{ id: 'coop-pulse', label: '💥 Tether Dash' }, { id: 'toggle-buddy', label: '🤝 1P AI / 2P' }, { id: 'cycle-atmo', label: '🌤 Atmosphere' }], nextLabel: '🗺 Next Chamber'
});

export const WORLD_G05_STARLING_SANCTUARY = defineGenreWorld({
  slug: 'starling_sanctuary_pets_3d', genreId: 'G05', canonicalGenre: 'creature_collector_pet_rpg',
  rigId: 'rig_e', subMode: 'creature', title: 'Starling Isle Resort & Pets', shortTitle: 'Starling Resort',
  badge: 'G05 · Creature Collector', category: '3D Creature Diorama', players: '1P · Mouse / Keyboard / Gamepad',
  tagline: 'Toss tactile friendship impulses across an orbit-damped 3D sanctuary to befriend starlings.',
  controls: 'Click/Space Toss Treat · WASD Nudge · Q/E Orbit Diorama · Tab Next Pet · Z Undo',
  aliases: ['creature_collector_pet_rpg', 'g05_creature_pets'], glbSlot: 'g05_sanctuary_totem.glb',
  palette: { skyTop: 0x0e7490, skyMid: 0x67e8f9, skyBot: 0x155e75, fog: 0x7dd3fc, board: 0x16a34a, boardAlt: 0x15803d, rim: 0x92400e, hero: 0xec4899, piece: 0xfbbf24, accent: 0x34d399 },
  actions: [{ id: 'impulse-play', label: '✨ Toss Treat' }, { id: 'cycle-piece', label: '🐾 Next Pet' }, { id: 'undo-move', label: '↩ Undo' }], nextLabel: '🏝 Next Isle'
});

export const WORLD_G06_HEARTHSIDE_KITCHEN = defineGenreWorld({
  slug: 'hearthside_kitchen_tycoon_3d', genreId: 'G06', canonicalGenre: 'tycoon_shopkeeper_cooking_coop',
  rigId: 'rig_e', subMode: 'cooking', title: 'Hearthside Living Storybook Bistro', shortTitle: 'Hearthside Bistro',
  badge: 'G06 · Cooking Tycoon', category: '3D Tabletop Tycoon', players: '1P / Co-Op · Mouse / Keyboard',
  tagline: 'Slide sizzling dish trays across warm wooden 3D counters and teleport portals to serve tables.',
  controls: 'Click/Space Slide Dish · WASD Guide Tray · Q/E Orbit Kitchen · Tab Next Dish · Z Undo',
  aliases: ['tycoon_shopkeeper_cooking_coop', 'g06_cooking_tycoon'], glbSlot: 'g06_hearth_oven.glb',
  palette: { skyTop: 0x7c2d12, skyMid: 0xfdba74, skyBot: 0x431407, fog: 0xfed7aa, board: 0xb45309, boardAlt: 0x78350f, rim: 0x451a03, hero: 0xef4444, piece: 0xfde047, accent: 0xf97316 },
  actions: [{ id: 'impulse-play', label: '🍳 Pass Dish' }, { id: 'cycle-piece', label: '🍽 Next Order' }, { id: 'undo-move', label: '↩ Undo' }], nextLabel: '🏪 Next Shift'
});

export const WORLD_G08_EMBER_CRYPT_ROGUELIKE = defineGenreWorld({
  slug: 'ember_crypt_lockkey_3d', genreId: 'G08', canonicalGenre: 'action_roguelike_dungeon_lockkey',
  rigId: 'rig_d', subMode: 'roguelike', title: "Pixel-Keep Ember Crypt '93", shortTitle: "Ember Crypt '93",
  badge: 'G08 · Action Roguelike', category: '2.5D/3D Lock-Key Dungeon', players: '1P · Keyboard / Mouse / Gamepad',
  tagline: 'Crisp melee cleave frames, hitstop + hit-flash knockback, and verified key-before-lock runs.',
  controls: 'A/D Move · W/Space Coyote Jump · E/Click Blade Cleave · Claim Key & Open Vault',
  aliases: ['action_roguelike_dungeon_lockkey', 'g08_action_roguelike'], glbSlot: 'g08_crypt_gate.glb',
  palette: { skyTop: 0x1c1917, skyMid: 0x7f1d1d, skyBot: 0x0c0a09, fog: 0x450a0a, platform: 0x57534e, bg: 0x292524, hero: 0xf97316, accent: 0xfacc15, foe: 0xa855f7 },
  actions: [{ id: 'attack', label: '⚔ Blade Cleave' }, { id: 'jump', label: '⬆ Jump' }], nextLabel: '🏰 Deeper Floor'
});

export const WORLD_G09_STARFALL_HORDE_SURVIVOR = defineGenreWorld({
  slug: 'starfall_horde_survivor_3d', genreId: 'G09', canonicalGenre: 'bullet_heaven_horde_survivor',
  rigId: 'rig_c', subMode: 'horde_survivor', title: 'Starfall Horde Survivor', shortTitle: 'Starfall Survivor',
  badge: 'G09 · Horde Survivor', category: '3D Twin-Stick Arena', players: '1P · Keyboard / Gamepad',
  tagline: 'Pooled InstancedMesh star-drone swarms, Startup/Active nova bursts, and 60 FPS clears.',
  controls: 'WASD/Arrows Weave · Space/Click Star Nova · T Mentor Advice · EN/ES Toggle',
  aliases: ['bullet_heaven_horde_survivor', 'g09_horde_survivor'], npcId: 'starfall_mentor', hubBankId: 'warp_room_guide', glbSlot: 'g09_star_obelisk.glb',
  palette: { skyTop: 0x090d29, skyMid: 0x312e81, skyBot: 0x0f172a, fog: 0x1e1b4b, ground: 0x334155, groundAlt: 0x1e293b, wall: 0x475569, hero: 0x38bdf8, accent: 0xfde047, item: 0xf43f5e },
  actions: [{ id: 'primary-act', label: '🌟 Star Nova' }, { id: 'talk-npc', label: '💬 Mentor Tip' }], nextLabel: '🌌 Next Wave'
});

export const WORLD_G10_GEARWORKS_FACTORY = defineGenreWorld({
  slug: 'gearworks_factory_belt_3d', genreId: 'G10', canonicalGenre: 'factory_contraption_automation',
  rigId: 'rig_b', subMode: 'factory', title: 'Gearworks Contraption & Mech Foundry', shortTitle: 'Gearworks Foundry',
  badge: 'G10 · Factory Sim', category: 'Isometric 3D Factory', players: '1P · Mouse / Keyboard',
  tagline: '35 deg telephoto isometric factory floor with pooled InstancedMesh crates and booster pads.',
  controls: 'Click Pad or WASD + Space Build Booster · 1/2/3 Module · Q/E Orbit Isometric Cam',
  aliases: ['factory_contraption_automation', 'g10_factory_automation'], glbSlot: 'g10_foundry_smelter.glb',
  palette: { skyTop: 0x1e293b, skyMid: 0x64748b, skyBot: 0x0f172a, fog: 0x475569, ground: 0x52525b, groundAlt: 0x27272a, path: 0xf59e0b, pathAlt: 0x78350f, pad: 0x38bdf8, hero: 0xf97316, accent: 0xfacc15, secondary: 0x22d3ee, unit: 0xd97706 },
  actions: [{ id: 'build-pad', label: '⚙ Place Router' }, { id: 'cycle-module', label: '🔧 Module 1-3' }, { id: 'wave-surge', label: '📦 Dispatch' }], nextLabel: '🏭 Next Plant'
});

export const WORLD_G11_BASTION_TOWER_DEFENSE = defineGenreWorld({
  slug: 'bastion_lane_defense_3d', genreId: 'G11', canonicalGenre: 'tower_defense_lane_strategist',
  rigId: 'rig_b', subMode: 'tower_defense', title: 'Bastion Ridge Logic Defense', shortTitle: 'Bastion Defense',
  badge: 'G11 · Tower Defense', category: 'Isometric 3D Strategy', players: '1P · Mouse / Keyboard',
  tagline: 'Command a 35 deg telephoto 3D lane fortress with pooled InstancedMesh creeps and towers.',
  controls: 'Click Pad or WASD + Space Build/Upgrade Tower · 1/2/3 Tower Type · Q/E Orbit Cam',
  aliases: ['tower_defense_lane_strategist', 'g11_tower_defense'], glbSlot: 'g11_bastion_keep.glb',
  palette: { skyTop: 0x1d4ed8, skyMid: 0x93c5fd, skyBot: 0x14532d, fog: 0x89c4f4, ground: 0x4ea847, groundAlt: 0x2f6c35, path: 0xa8a29e, pathAlt: 0x57534e, pad: 0x38bdf8, hero: 0x6366f1, accent: 0x22d3ee, secondary: 0xa855f7, unit: 0xef4444 },
  actions: [{ id: 'build-pad', label: '🗼 Build Tower' }, { id: 'cycle-module', label: '🔮 Tower Type' }, { id: 'wave-surge', label: '⚔ Send Wave' }], nextLabel: '🗺 Next Map'
});

export const WORLD_G12_SUNSET_CIRCUIT_KART = defineGenreWorld({
  slug: 'sunset_circuit_kart_3d', genreId: 'G12', canonicalGenre: 'kart_arcade_spline_racer',
  rigId: 'rig_a', subMode: 'kart_spline', title: "Sunset Circuit '94", shortTitle: "Sunset Circuit '94",
  badge: 'G12 · Spline Racer', category: '3D Arcade Kart Racer', players: '1P · Keyboard / Gamepad',
  tagline: 'Closed Catmull-Rom banked 3D ribbon circuits with drift boost +8 deg FOV kick and Calm Cruise.',
  controls: 'A/D Steer & Bank · W/S Throttle · Space Turbo Boost · Q Drift · C Chase/Bumper',
  aliases: ['kart_arcade_spline_racer', 'g12_kart_racer'], glbSlot: 'g12_sunset_kart.glb',
  palette: { skyTop: 0x170d38, skyMid: 0xf97316, skyBot: 0x0b1329, fog: 0xc26d4a, water: 0x0e86b8, ground: 0x5f9e4f, groundAlt: 0x3a6b35, road: 0x242b38, kerb: 0xef4444, pillar: 0xd6d3d1, hero: 0xef4444, accent: 0xfbbf24 },
  actions: [{ id: 'boost', label: '🔥 Turbo Boost' }, { id: 'cam-toggle', label: '🎥 Chase / Bumper' }], calmLabel: '🌿 Calm Cruise', nextLabel: '🏁 Next Circuit'
});

export const WORLD_G13_TURBO_MECH_SPORTS = defineGenreWorld({
  slug: 'turbo_mech_arena_sports_3d', genreId: 'G13', canonicalGenre: 'physics_arena_sports_brawler',
  rigId: 'rig_f', subMode: 'mech_sports', title: "Iron-Gear Mech Bowl '96", shortTitle: "Mech Bowl '96",
  badge: 'G13 · Physics Sports', category: '3D Mech Sports Arena', players: '1P + Buddy AI / 2P Co-Op · Gamepad',
  tagline: 'Articulated striker mechs, high-restitution energy sphere, boost plates, and goal rumble.',
  controls: 'WASD Drive Mech · Space Dash-Kick · P2 Arrows · V Stadium Atmosphere',
  aliases: ['physics_arena_sports_brawler', 'g13_mech_sports'], glbSlot: 'g13_stadium_goal.glb',
  palette: { skyTop: 0x0c4a6e, skyMid: 0x38bdf8, skyBot: 0x082f49, fog: 0x7dd3fc, floor: 0x1e3a8a, floorAlt: 0x172554, hero: 0xef4444, partner: 0x22c55e, accent: 0xfacc15 },
  actions: [{ id: 'coop-pulse', label: '⚽ Dash Kick' }, { id: 'toggle-buddy', label: '🤝 1P AI / 2P' }, { id: 'cycle-atmo', label: '🌤 Stadium Sky' }], nextLabel: '🏟 Next Cup'
});

export const WORLD_G14_SOLARIS_COLONY_BUILDER = defineGenreWorld({
  slug: 'solaris_colony_builder_3d', genreId: 'G14', canonicalGenre: 'city_colony_sanctuary_builder',
  rigId: 'rig_b', subMode: 'colony', title: 'Solaris Tactile Sanctuary Builder', shortTitle: 'Solaris Sanctuary',
  badge: 'G14 · Colony Builder', category: 'Isometric 3D City Sim', players: '1P · Mouse / Keyboard',
  tagline: 'Design a sunlit 3D tactile sanctuary grid with Solar, Habitat, and Waterwheel relays powering sky-drones.',
  controls: 'Click Pad or WASD + Space Place Habitat/Solar · 1/2/3 Building · Q/E Orbit View',
  aliases: ['city_colony_sanctuary_builder', 'g14_colony_builder'], glbSlot: 'g14_solaris_dome.glb',
  palette: { skyTop: 0x0284c7, skyMid: 0xbae6fd, skyBot: 0x0f766e, fog: 0x99f6e4, ground: 0x14b8a6, groundAlt: 0x0f766e, path: 0xe2e8f0, pathAlt: 0x64748b, pad: 0xfbbf24, hero: 0x0ea5e9, accent: 0xfde047, secondary: 0x10b981, unit: 0x38bdf8 },
  actions: [{ id: 'build-pad', label: '🏙 Build Module' }, { id: 'cycle-module', label: '☀ Solar / Hab' }, { id: 'wave-surge', label: '🛸 Drones' }], nextLabel: '🌍 Next District'
});

export const WORLD_G15_RUNIC_TABLETOP_DECK = defineGenreWorld({
  slug: 'runic_tabletop_deck_3d', genreId: 'G15', canonicalGenre: 'deckbuilder_tactical_grid_rpg',
  rigId: 'rig_e', subMode: 'deck_grid', title: 'Runic Gambit Island Tour', shortTitle: 'Runic Gambit',
  badge: 'G15 · Tactical Deck', category: '3D Tabletop Card RPG', players: '1P · Mouse / Keyboard',
  tagline: 'Slam carved 3D rune cards across an orbit-damped tactical board with zero-timer Calm support.',
  controls: 'Click/Space Play Rune Card · WASD Aim Tile · Q/E Orbit Table · Tab Next Card · Z Undo',
  aliases: ['deckbuilder_tactical_grid_rpg', 'g15_deckbuilder_rpg'], glbSlot: 'g15_runic_chalice.glb',
  palette: { skyTop: 0x1e1b4b, skyMid: 0x6d28d9, skyBot: 0x0f172a, fog: 0x4c1d95, board: 0x312e81, boardAlt: 0x1e1b4b, rim: 0x78350f, hero: 0xa855f7, piece: 0x38bdf8, accent: 0xfacc15 },
  actions: [{ id: 'impulse-play', label: '🃏 Play Rune' }, { id: 'cycle-piece', label: '🎴 Cycle Hand' }, { id: 'undo-move', label: '↩ Undo' }], nextLabel: '📜 Next Match'
});

export const WORLD_G16_SPOTLIGHT_RHYTHM_STAGE = defineGenreWorld({
  slug: 'spotlight_rhythm_stage_3d', genreId: 'G16', canonicalGenre: 'party_gameshow_minigame_stage',
  rigId: 'rig_f', subMode: 'rhythm_stage', title: "Chrono-Spotlight Arcade '95", shortTitle: "Spotlight '95",
  badge: 'G16 · Party Rhythm', category: '3D Co-Op Party Stage', players: '1P + Buddy AI / 2P Co-Op · Gamepad',
  tagline: 'Hit glowing 3D gameshow buzzer plates on the beat with articulated stage performers.',
  controls: 'WASD Step onto Lit Plates · Space Groove Dash · P2 Arrows · V Stage Lights',
  aliases: ['party_gameshow_minigame_stage', 'g16_party_stage'], glbSlot: 'g16_spotlight_trophy.glb',
  palette: { skyTop: 0x4a044e, skyMid: 0xdb2777, skyBot: 0x1e1b4b, fog: 0x701a75, floor: 0x3b0764, floorAlt: 0x1e1b4b, hero: 0xf43f5e, partner: 0x22d3ee, accent: 0xfde047 },
  actions: [{ id: 'coop-pulse', label: '🎵 Groove Hit' }, { id: 'toggle-buddy', label: '🤝 1P AI / 2P' }, { id: 'cycle-atmo', label: '✨ Stage Lights' }], nextLabel: '🎤 Next Round'
});

export const WORLD_G17_PORTAL_VAULT_SOKOBAN = defineGenreWorld({
  slug: 'portal_vault_sokoban_3d', genreId: 'G17', canonicalGenre: 'puzzle_logic_sokoban_portal',
  rigId: 'rig_e', subMode: 'sokoban_portal', title: 'Portal Vault: Quantum Logic Diorama', shortTitle: 'Portal Vault',
  badge: 'G17 · Portal Puzzle', category: '3D Logic Diorama', players: '1P · Mouse / Keyboard',
  tagline: 'Push textured relic crates through linked cyan-amber teleport rings onto goals with undo.',
  controls: 'Click/Space Push Relic · WASD Steer · Q/E Orbit Vault · Tab Next Crate · Z Undo',
  aliases: ['puzzle_logic_sokoban_portal', 'g17_portal_sokoban'], glbSlot: 'g17_portal_keystone.glb',
  palette: { skyTop: 0x0f172a, skyMid: 0x0284c7, skyBot: 0x082f49, fog: 0x0c4a6e, board: 0x334155, boardAlt: 0x1e293b, rim: 0x64748b, hero: 0x22d3ee, piece: 0xf59e0b, accent: 0x34d399 },
  actions: [{ id: 'impulse-play', label: '📦 Push Relic' }, { id: 'cycle-piece', label: '🔄 Next Crate' }, { id: 'undo-move', label: '↩ Undo [Z]' }], nextLabel: '🧩 Next Vault'
});

export const WORLD_G18_CLOCKTOWER_STEALTH_MYSTERY = defineGenreWorld({
  slug: 'clocktower_stealth_mystery_3d', genreId: 'G18', canonicalGenre: 'social_deduction_stealth_mystery',
  rigId: 'rig_c', subMode: 'stealth_mystery', title: 'Clocktower Splat-Diorama Mystery', shortTitle: 'Clocktower Mystery',
  badge: 'G18 · Stealth Mystery', category: '3D Splat-Diorama Stealth Hub', players: '1P · Keyboard / Gamepad',
  tagline: 'Slip past sweeping 3D patrol lanterns inside a painterly Gaussian-splat manor and question witnesses.',
  controls: 'WASD/Arrows Sneak · Space/Click Clue Scan · T Question Witness · EN/ES Toggle',
  aliases: ['social_deduction_stealth_mystery', 'g18_stealth_mystery'], npcId: 'clocktower_witness', hubBankId: 'carrier_deck_officer', glbSlot: 'g18_clocktower_pendulum.glb',
  palette: { skyTop: 0x090d29, skyMid: 0x1e3a5f, skyBot: 0x020617, fog: 0x172554, ground: 0x475569, groundAlt: 0x1e293b, wall: 0x334155, hero: 0x8b5cf6, accent: 0xfde047, item: 0x38bdf8 },
  actions: [{ id: 'primary-act', label: '🔍 Scan Clue' }, { id: 'talk-npc', label: '🕵 Interview NPC' }], nextLabel: '🕰 Next Case'
});

export const GENRES_G02_G18_WORLDS = Object.freeze([
  WORLD_G02_SUNMEADOW_VILLAGE, WORLD_G03_PRISM_ARENA_BLASTER, WORLD_G04_TETHER_DUO_FOUNDRY,
  WORLD_G05_STARLING_SANCTUARY, WORLD_G06_HEARTHSIDE_KITCHEN, WORLD_G08_EMBER_CRYPT_ROGUELIKE,
  WORLD_G09_STARFALL_HORDE_SURVIVOR, WORLD_G10_GEARWORKS_FACTORY, WORLD_G11_BASTION_TOWER_DEFENSE,
  WORLD_G12_SUNSET_CIRCUIT_KART, WORLD_G13_TURBO_MECH_SPORTS, WORLD_G14_SOLARIS_COLONY_BUILDER,
  WORLD_G15_RUNIC_TABLETOP_DECK, WORLD_G16_SPOTLIGHT_RHYTHM_STAGE, WORLD_G17_PORTAL_VAULT_SOKOBAN,
  WORLD_G18_CLOCKTOWER_STEALTH_MYSTERY
]);

export const GENRES_G02_G18_BY_ID = Object.freeze(Object.fromEntries(GENRES_G02_G18_WORLDS.map((w) => [w.genreId, w])));
export const GENRES_G02_G18_BY_SLUG = Object.freeze(Object.fromEntries(GENRES_G02_G18_WORLDS.map((w) => [w.slug, w])));

export {
  createSplineRacerRig, createIsometricTacticalRig, createActionHubRig,
  createSidePlaneRig, createTactileDioramaRig, createCoopPhysicsArenaRig
};

export default GENRES_G02_G18_WORLDS;
