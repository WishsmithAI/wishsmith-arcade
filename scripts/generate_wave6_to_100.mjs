#!/usr/bin/env node
// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Generate 40 distinct, handcrafted Wave 6 game recipes (2 per Genre Kit across all 20 kits)
 * scaling Wishsmith Arcade from 60 -> 100 verified playable games (200 Web + Godot 4.4.1 builds).
 */
import { writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const RECIPES_DIR = resolve(__dirname, '..', 'recipes');

const WAVE6 = [
  // mini_golf (+2)
  {
    id: 'volcano_caldera_golf', title: 'Volcano Caldera Mini-Golf', genre: 'mini_golf',
    tagline: 'Bank shots across basalt ledges and lava-boost strips on a fiery 3-hole caldera course!',
    pantry_assets: ['medieval_mine_red', 'prop_flag_beacon'],
    theme: { bg_top: '#450a0a', bg_bottom: '#7c2d12', scenery: '#9a3412', border: '#57534e', green: '#b45309', wall: '#ef4444' },
    holes: [
      { name: 'Magma Straight', par: 2, bounds: { x: 160, y: 170, w: 960, h: 380 }, tee: [240, 360], cup: [1010, 360], walls: [{ x: 600, y: 240, w: 40, h: 240 }], zones: [{ kind: 'boost', x: 380, y: 200, w: 140, h: 70, dx: 1, dy: 0 }] },
      { name: 'Basalt Zigzag', par: 3, bounds: { x: 160, y: 150, w: 960, h: 420 }, tee: [230, 480], cup: [1020, 220], walls: [{ x: 460, y: 280, w: 40, h: 290 }, { x: 760, y: 150, w: 40, h: 270 }], zones: [{ kind: 'sand', x: 840, y: 400, w: 160, h: 110 }] },
      { name: 'Obsidian Mill', par: 4, bounds: { x: 140, y: 150, w: 1000, h: 420 }, tee: [220, 230], cup: [1030, 480], walls: [{ x: 440, y: 150, w: 38, h: 250 }, { x: 780, y: 310, w: 38, h: 260 }], windmill: { x: 620, y: 360 } },
    ],
  },
  {
    id: 'sakura_garden_golf', title: 'Sakura Koi Mini-Golf', genre: 'mini_golf',
    tagline: 'Tranquil cherry-blossom courtyard mini-golf with gentle slope hills and stone lanterns.',
    pantry_assets: ['env_plaza_fountain', 'prop_flag_beacon'],
    theme: { bg_top: '#831843', bg_bottom: '#4c1d95', scenery: '#be185d', border: '#78350f', green: '#10b981', wall: '#f472b6' },
    holes: [
      { name: 'Blossom Bridge', par: 2, bounds: { x: 160, y: 170, w: 960, h: 380 }, tee: [250, 360], cup: [1000, 360], walls: [{ x: 580, y: 170, w: 36, h: 140 }, { x: 580, y: 410, w: 36, h: 140 }], zones: [{ kind: 'slope', x: 700, y: 200, w: 140, h: 140, dx: 0, dy: 1 }] },
      { name: 'Lantern Curve', par: 3, bounds: { x: 160, y: 150, w: 960, h: 420 }, tee: [240, 220], cup: [1010, 480], walls: [{ x: 500, y: 150, w: 40, h: 260 }], zones: [{ kind: 'boost', x: 580, y: 440, w: 160, h: 70, dx: 1, dy: 0 }] },
      { name: 'Pagoda Windmill', par: 4, bounds: { x: 140, y: 150, w: 1000, h: 420 }, tee: [220, 470], cup: [1040, 230], walls: [{ x: 460, y: 280, w: 36, h: 290 }], windmill: { x: 700, y: 360 } },
    ],
  },
  // platformer_3d (+2)
  {
    id: 'jungle_canopy_hop', title: 'Jungle Canopy Hop', genre: 'platformer_3d',
    tagline: "Leap across emerald treetop branches, stomp jungle beetles, and grab golden sun coins!",
    pantry_assets: ['env_tree_tall_grove', 'char_explorer', 'prop_coin_gold'],
    theme: { sky_top: '#047857', sky_bottom: '#a7f3d0', hill: '#10b981', grass: '#16a34a', dirt: '#713f12', hero: '#facc15', critter: '#f97316' },
    platforms: [{ x: 20, y: 540, w: 400, h: 180 }, { x: 490, y: 450, w: 220, h: 40 }, { x: 790, y: 380, w: 210, h: 38, moveX: 75, speed: 1.7 }, { x: 1120, y: 470, w: 320, h: 250 }, { x: 1530, y: 390, w: 190, h: 38, moveX: 70, speed: 2.0 }, { x: 1820, y: 430, w: 440, h: 290 }],
    coins: [[260, 480], [320, 460], [580, 390], [640, 390], [900, 320], [1260, 410], [1330, 410], [1620, 330], [1950, 370]],
    critters: [{ x: 540, y: 418, minX: 500, maxX: 670, speed: 90 }, { x: 1220, y: 438, minX: 1140, maxX: 1400, speed: 110 }],
    goal: [2140, 430],
  },
  {
    id: 'frost_peak_leap', title: 'Frost Peak Sky Leap', genre: 'platformer_3d',
    tagline: 'Conquer snowy alpine floating ledges with 120ms coyote jumps and glacial moving bridges!',
    pantry_assets: ['env_hex_mountain_a', 'char_knight', 'prop_flag_beacon'],
    theme: { sky_top: '#1e3a8a', sky_bottom: '#e0f2fe', hill: '#93c5fd', grass: '#38bdf8', dirt: '#334155', hero: '#ef4444', critter: '#6366f1' },
    platforms: [{ x: 20, y: 540, w: 380, h: 180 }, { x: 470, y: 460, w: 210, h: 40 }, { x: 760, y: 400, w: 200, h: 38, moveX: 80, speed: 1.8 }, { x: 1090, y: 460, w: 300, h: 260 }, { x: 1490, y: 380, w: 200, h: 38, moveX: 65, speed: 2.1 }, { x: 1790, y: 420, w: 460, h: 300 }],
    coins: [[250, 480], [540, 400], [600, 400], [860, 340], [1220, 400], [1280, 400], [1590, 320], [1920, 360], [1990, 360]],
    critters: [{ x: 1170, y: 428, minX: 1105, maxX: 1350, speed: 100 }, { x: 1870, y: 388, minX: 1810, maxX: 2050, speed: 115 }],
    goal: [2130, 420],
  },
  // party_minigame (+2)
  {
    id: 'pirate_cove_party', title: 'Pirate Cove 4-Round Party', genre: 'party_minigame',
    tagline: 'Dash-bump buccaneer rivals across Treasure Dash, Crumbling Deck, Plank Ring & Crown Sprint!',
    pantry_assets: ['char_rogue', 'prop_barrel_large', 'prop_coin_stack_large'],
    theme: { bg_top: '#0c4a6e', bg_bottom: '#082f49', arena: '#78350f' },
    contestants: [{ name: 'You', color: '#38bdf8' }, { name: 'Capt. Hook', color: '#ef4444' }, { name: 'Barnacle', color: '#facc15' }, { name: 'Parrot', color: '#4ade80' }],
  },
  {
    id: 'castle_banquet_party', title: 'Royal Castle 4-Round Party', genre: 'party_minigame',
    tagline: 'Compete in the royal courtyard against Skeleton Warrior, Barbarian & Mage in 4 chaotic minigames!',
    pantry_assets: ['medieval_castle_yellow', 'char_skeleton_warrior', 'char_barbarian'],
    theme: { bg_top: '#4c1d95', bg_bottom: '#1e1b4b', arena: '#334155' },
    contestants: [{ name: 'You', color: '#38bdf8' }, { name: 'Skelly', color: '#e2e8f0' }, { name: 'Brute', color: '#fb923c' }, { name: 'Merlin', color: '#c084fc' }],
  },
  // kart_racer (+2)
  {
    id: 'tundra_ice_kart', title: 'Tundra Ice Speedway', genre: 'kart_racer',
    tagline: 'Drift across frosty alpine hairpins with 3 rivals and full 60Hz Agent Passport co-play!',
    pantry_assets: ['vehicle_kart_green', 'env_hex_mountain_b', 'track_finish'],
    theme: { grass: '#0284c7', road: '#cbd5e1', curb: '#1d4ed8' },
    waypoints: [[280, 180], [990, 180], [1085, 360], [990, 545], [280, 545], [190, 360]],
    boosts: [[640, 180], [1085, 360], [640, 545]],
    laps: 3,
  },
  {
    id: 'harbor_sunset_kart', title: 'Harbor Sunset Grand Prix', genre: 'kart_racer',
    tagline: 'Golden-hour waterfront circuit packed with drift sparks and double turbo straights!',
    pantry_assets: ['vehicle_kart_red', 'medieval_watermill_blue', 'track_corner'],
    theme: { grass: '#9a3412', road: '#1e293b', curb: '#f59e0b' },
    waypoints: [[260, 195], [640, 155], [1020, 210], [1065, 495], [640, 560], [230, 485]],
    boosts: [[640, 155], [640, 560]],
    laps: 3,
  },
  // cozy_animal_farm (+2)
  {
    id: 'highland_alpaca_farm', title: 'Highland Llama & Horse Farm', genre: 'cozy_animal_farm',
    tagline: 'Pet fluffy Highland Llamas, Horses, Sheep & Pugs while harvesting golden mountain wheat!',
    pantry_assets: ['animal_llama', 'animal_horse', 'medieval_windmill_green'],
    theme: { meadow: '#16a34a', pasture: '#a7f3d0' },
    animals: [
      { name: 'Albie Llama', species: 'llama', color: '#fef3c7', spot: '#b45309', x: 440, y: 270 },
      { name: 'Maple Horse', species: 'horse', color: '#b45309', spot: '#451a03', x: 760, y: 290 },
      { name: 'Cloud Sheep', species: 'sheep', color: '#f8fafc', spot: '#475569', x: 920, y: 420 },
      { name: 'Waffles Pug', species: 'pug', color: '#fde68a', spot: '#78350f', x: 610, y: 450 },
    ],
  },
  {
    id: 'bamboo_panda_sanctuary', title: 'Red Panda Bamboo Grove', genre: 'cozy_animal_farm',
    tagline: 'Care for playful Red Pandas, Capybaras, Owls & Penguins in a peaceful bamboo sanctuary!',
    pantry_assets: ['env_tree_grove', 'medieval_well_blue'],
    theme: { meadow: '#047857', pasture: '#6ee7b7' },
    animals: [
      { name: 'Rusty Panda', species: 'red_panda', color: '#ea580c', spot: '#431407', x: 460, y: 270 },
      { name: 'Mochi Capy', species: 'capybara', color: '#a16207', spot: '#422006', x: 750, y: 280 },
      { name: 'Pippin Penguin', species: 'penguin', color: '#1e293b', spot: '#f8fafc', x: 910, y: 430 },
      { name: 'Olive Owl', species: 'owl', color: '#d6d3d1', spot: '#78716c', x: 630, y: 450 },
    ],
  },
  // tower_defense (+2)
  {
    id: 'volcano_citadel_defense', title: 'Volcano Citadel Defense', genre: 'tower_defense',
    tagline: 'Hold the magma fortress causeway with Cannon splash and Frost towers across 5 waves!',
    pantry_assets: ['medieval_castle_red', 'medieval_tower_catapult_red'],
    theme: { bg: '#450a0a', road: '#78350f' },
    path: [[80, 360], [360, 360], [360, 520], [760, 520], [760, 200], [1160, 200]],
    pads: [[240, 260], [480, 420], [640, 420], [640, 280], [920, 300], [920, 120]],
  },
  {
    id: 'emerald_bridge_defense', title: 'Emerald River Crossing TD', genre: 'tower_defense',
    tagline: 'Defend the stone river bridge against swift waves using Archer & Frost tower combos.',
    pantry_assets: ['medieval_tower_a_green', 'medieval_watermill_green'],
    theme: { bg: '#064e3b', road: '#0284c7' },
    path: [[80, 220], [400, 220], [560, 480], [860, 480], [980, 240], [1160, 240]],
    pads: [[260, 320], [490, 320], [700, 380], [820, 360], [1040, 350], [700, 180]],
  },
  // physics_bowling (+2)
  {
    id: 'tiki_beach_bowl', title: 'Tropical Tiki Bowling', genre: 'physics_bowling',
    tagline: 'Roll coconut curveballs down sunny bamboo beach lanes for explosive 10-pin strikes!',
    pantry_assets: ['prop_barrel_small', 'env_tree_grove'],
    theme: { bg: '#0f766e', lane: '#eab308', ball: '#f97316' },
  },
  {
    id: 'castle_hall_bowl', title: 'Royal Castle Hall Bowling', genre: 'physics_bowling',
    tagline: 'Send cannonball curve-shots thundering down the grand medieval banquet hall!',
    pantry_assets: ['medieval_castle_blue', 'prop_keg_wood'],
    theme: { bg: '#1e1b4b', lane: '#78350f', ball: '#facc15' },
  },
  // maze_adventure (+2)
  {
    id: 'crystal_cavern_maze', title: 'Crystal Cavern Labyrinth', genre: 'maze_adventure',
    tagline: 'Explore glowing sapphire crystal tunnels to recover 3 golden keys and unlock the portal.',
    pantry_assets: ['prop_key_gold', 'prop_candle_triple', 'char_mage'],
    theme: { bg: '#0c4a6e', wall: '#0284c7', floor: '#0f172a' },
    grid: ['###############', '#P..#..K..#..E#', '#.#.#.###.#.#.#', '#.#...#...#.#.#', '#.###.#.###.#.#', '#...#...K...#.#', '###.#######.#.#', '#K..#.......#.#', '###############'],
  },
  {
    id: 'autumn_orchard_maze', title: 'Autumn Orchard Hedge Maze', genre: 'maze_adventure',
    tagline: 'Wind through golden autumn apple hedges to gather 3 harvest keys before sunset!',
    pantry_assets: ['prop_key_gold', 'food_crate_carrots', 'char_explorer'],
    theme: { bg: '#451a03', wall: '#d97706', floor: '#1c1917' },
    grid: ['###############', '#P....#K.....E#', '#.###.#.#####.#', '#.#...#.....#.#', '#.#.#####.#.#.#', '#...#..K..#...#', '###.#.###.#.###', '#K..#.....#...#', '###############'],
  },
  // fishing_pond (+2)
  {
    id: 'arctic_ice_fishing', title: 'Arctic Ice-Hole Fishing', genre: 'fishing_pond',
    tagline: 'Drop your bobber into frosty alpine waters to catch Silver Salmon and Glacier Trout!',
    pantry_assets: ['env_hex_mountain_a', 'prop_crate_small'],
    theme: { sky: '#1e3a8a', water_top: '#38bdf8', water_bot: '#0f172a' },
  },
  {
    id: 'sunset_bay_fishing', title: 'Sunset Harbor Pier Fishing', genre: 'fishing_pond',
    tagline: 'Relax on a warm twilight boardwalk reeling in Golden Snapper and Starlight Carp!',
    pantry_assets: ['medieval_watermill_yellow', 'prop_barrel_large'],
    theme: { sky: '#9a3412', water_top: '#0ea5e9', water_bot: '#1e3a8a' },
  },
  // rhythm_beat (+2)
  {
    id: 'lofi_meadow_beat', title: 'Lo-Fi Meadow Beat Chill', genre: 'rhythm_beat',
    tagline: 'Groove to a relaxed 98 BPM cozy synth melody with smooth 4-lane combo multipliers.',
    pantry_assets: ['animal_sheep', 'prop_candle_lit'],
    bpm: 98,
    theme: { bg: '#064e3b' },
  },
  {
    id: 'starship_turbo_beat', title: 'Starship Turbo 135 BPM', genre: 'rhythm_beat',
    tagline: 'High-energy cosmic synth highway testing your reflex accuracy at 135 BPM!',
    pantry_assets: ['char_rogue_hooded', 'prop_coin_gold'],
    bpm: 135,
    theme: { bg: '#312e81' },
  },
  // puzzle_sokoban (+2)
  {
    id: 'pyramid_tomb_sokoban', title: 'Pyramid Relic Sokoban', genre: 'puzzle_sokoban',
    tagline: 'Slide sandstone relic blocks onto glowing emerald glyphs inside the pharaoh vault!',
    pantry_assets: ['prop_crate_wood', 'arch_dungeon_pillar'],
    theme: { bg: '#451a03', wall: '#b45309', floor: '#292524' },
    levels: [
      ['########', '#..T...#', '#.P.B..#', '#..B..T#', '#......#', '########'],
      ['#########', '#T..#..T#', '#.B.P.B.#', '#...B...#', '#...T...#', '#########'],
    ],
  },
  {
    id: 'bakery_pantry_sokoban', title: 'Cozy Bakery Crate Sokoban', genre: 'puzzle_sokoban',
    tagline: 'Organize warm bread and cheese crates onto kitchen prep mats with instant undo!',
    pantry_assets: ['food_crate_buns', 'food_crate_cheese', 'prop_stove_kitchen'],
    theme: { bg: '#1c1917', wall: '#78350f', floor: '#292524' },
    levels: [
      ['########', '#.T..T.#', '#..BB..#', '#..P...#', '#......#', '########'],
      ['#########', '#..T.T..#', '#.B.P.B.#', '#...B...#', '#...T...#', '#########'],
    ],
  },
  // space_shooter (+2)
  {
    id: 'asteroid_belt_shooter', title: 'Asteroid Belt Blaster', genre: 'space_shooter',
    tagline: 'Weave through deep-space squadrons with twin plasma cannons and crisp ZzFX explosions!',
    pantry_assets: ['char_knight', 'prop_coin_gold'],
    theme: { bg: '#090d16', ship: '#facc15', enemy: '#ef4444' },
  },
  {
    id: 'cyber_nebula_shooter', title: 'Cyber Nebula Vanguard', genre: 'space_shooter',
    tagline: 'Defend the violet nebula relay with rapid-fire magenta-core starfighter thrusters!',
    pantry_assets: ['char_mage', 'prop_coin_gold'],
    theme: { bg: '#1e1b4b', ship: '#38bdf8', enemy: '#f472b6' },
  },
  // voxel_builder_mini (+2)
  {
    id: 'treehouse_village_voxel', title: 'Treehouse Village Voxel Lab', genre: 'voxel_builder_mini',
    tagline: 'Build emerald canopy treehouses with 4 materials, snapshot undo, and Passport rollback!',
    pantry_assets: ['env_tree_grove', 'voxel_brick', 'medieval_home_a_green'],
    goalBlocks: 14,
    theme: { bg: '#064e3b' },
  },
  {
    id: 'harbor_lighthouse_voxel', title: 'Harbor Lighthouse Voxel Studio', genre: 'voxel_builder_mini',
    tagline: 'Stack stone piers and golden lighthouse beacons with full atomic rollback safety.',
    pantry_assets: ['medieval_tower_a_blue', 'voxel_coin_block'],
    goalBlocks: 15,
    theme: { bg: '#0c4a6e' },
  },
  // soccer_brawl (+2)
  {
    id: 'rooftop_city_soccer', title: 'Rooftop City 2v2 Soccer', genre: 'soccer_brawl',
    tagline: 'High-altitude skyline 2v2 arcade soccer with blazing power-kicks and wall rebounds!',
    pantry_assets: ['arch_city_building_a', 'char_explorer'],
    theme: { bg: '#334155' },
  },
  {
    id: 'glacier_rink_soccer', title: 'Glacier Rink 2v2 Brawl', genre: 'soccer_brawl',
    tagline: 'Fast-paced frozen arena 2v2 soccer where every dash-kick rockets toward the net!',
    pantry_assets: ['char_knight', 'env_hex_mountain_b'],
    theme: { bg: '#0284c7' },
  },
  // glider_rings (+2)
  {
    id: 'canyon_jet_glider', title: 'Red Canyon Thermal Glider', genre: 'glider_rings',
    tagline: 'Thread golden hoops through terracotta canyon winds with thermal boost bursts!',
    pantry_assets: ['env_hex_cloud_big', 'prop_coin_gold'],
    theme: { sky_top: '#9a3412', sky_bot: '#fed7aa' },
  },
  {
    id: 'starlight_wing_glider', title: 'Starlight Midnight Glider', genre: 'glider_rings',
    tagline: 'Glide beneath glowing constellations chaining golden sky-ring combos!',
    pantry_assets: ['env_hex_cloud_small', 'char_mage'],
    theme: { sky_top: '#020617', sky_bot: '#312e81' },
  },
  // breakout_paddle (+2)
  {
    id: 'emerald_temple_breakout', title: 'Emerald Temple Breakout', genre: 'breakout_paddle',
    tagline: 'Shatter jade temple tiles with precision paddle rebounds and escalating ZzFX chimes!',
    pantry_assets: ['medieval_castle_green', 'voxel_brick'],
    theme: { bg: '#064e3b', paddle: '#4ade80' },
  },
  {
    id: 'solar_prism_breakout', title: 'Solar Prism Smash', genre: 'breakout_paddle',
    tagline: 'Crack fiery amber and gold brick walls with fast-paced angled shots!',
    pantry_assets: ['prop_torch_lit', 'prop_coin_gold'],
    theme: { bg: '#450a0a', paddle: '#facc15' },
  },
  // memory_match (+2)
  {
    id: 'farm_harvest_memory', title: 'Farm Harvest Memory Match', genre: 'memory_match',
    tagline: 'Match Carrots, Cheese, Apples, Corn, Bread & Milk pairs across a cozy farm board!',
    pantry_assets: ['food_crate_carrots', 'food_crate_cheese', 'food_crate_buns'],
    symbols: ['CARROT', 'CHEESE', 'APPLE', 'CORN', 'BREAD', 'MILK'],
    theme: { bg: '#451a03' },
  },
  {
    id: 'ocean_critters_memory', title: 'Ocean Critters Memory', genre: 'memory_match',
    tagline: 'Flip turquoise reef tiles to match Whale, Octopus, Crab, Turtle, Coral & Pearl pairs!',
    pantry_assets: ['env_plaza_fountain', 'prop_coin_gold'],
    symbols: ['WHALE', 'OCTO', 'CRAB', 'TURTLE', 'CORAL', 'PEARL'],
    theme: { bg: '#0c4a6e' },
  },
  // snake_garden (+2)
  {
    id: 'orchard_apple_snake', title: 'Orchard Apple Caterpillar', genre: 'snake_garden',
    tagline: 'Slither through sunlit orchard rows chomping crisp apples to grow longer!',
    pantry_assets: ['env_tree_grove', 'food_crate_lettuce'],
    theme: { bg: '#14532d', garden: '#166534', snake: '#a3e635' },
  },
  {
    id: 'frost_crystal_snake', title: 'Frost Crystal Serpent', genre: 'snake_garden',
    tagline: 'Glide across a sparkling winter grid collecting ruby frost-berries!',
    pantry_assets: ['env_hex_mountain_a', 'prop_coin_gold'],
    theme: { bg: '#0c4a6e', garden: '#1e3a8a', snake: '#38bdf8' },
  },
  // dodge_meteor (+2)
  {
    id: 'thunder_cloud_dodge', title: 'Thunder Cloud Sky Dodge', genre: 'dodge_meteor',
    tagline: 'Dash between bouncing storm orbs in the clouds to snatch golden lightning stars!',
    pantry_assets: ['env_hex_cloud_big', 'prop_coin_gold'],
    theme: { bg: '#1e3a8a', meteor: '#fde047' },
  },
  {
    id: 'dungeon_fireball_dodge', title: 'Dungeon Fireball Arena', genre: 'dodge_meteor',
    tagline: 'Evade ricocheting dungeon fireballs while collecting royal treasure stars!',
    pantry_assets: ['char_skeleton_mage', 'prop_torch_lit'],
    theme: { bg: '#1c1917', meteor: '#ef4444' },
  },
  // homeschool_portal (+2)
  {
    id: 'dino_fossils_portal', title: 'Dinosaur Fossils Science Portal', genre: 'homeschool_portal',
    subject: 'Paleontology',
    tagline: 'COPPA-safe interactive dinosaur fossil dig! Learn about herbivores, carnivores & fossils.',
    pantry_assets: ['env_hex_hills_a', 'char_explorer'],
    theme: { bg: '#451a03', ground: '#b45309' },
    stations: [
      { label: 'Herbivore', x: 380, y: 300, question: 'Which dinosaur had three horns and ate plants?', choices: ['T-Rex', 'Triceratops', 'Velociraptor'], answer: 1, explain: 'Triceratops was a plant-eating dinosaur with 3 horns!' },
      { label: 'Fossils', x: 660, y: 430, question: 'What do we call preserved remains of ancient life in rock?', choices: ['Fossils', 'Clouds', 'Magnets'], answer: 0, explain: 'Fossils form over millions of years inside sedimentary rock!' },
      { label: 'Era', x: 960, y: 300, question: 'Which age is known as the Age of Dinosaurs?', choices: ['Ice Age', 'Mesozoic Era', 'Bronze Age'], answer: 1, explain: 'Dinosaurs thrived throughout the Mesozoic Era!' },
    ],
  },
  {
    id: 'chemistry_elements_portal', title: 'Kitchen Chemistry Portal', genre: 'homeschool_portal',
    subject: 'Chemistry',
    tagline: 'COPPA-safe interactive matter & elements lab! Explore solids, liquids, gases & H2O.',
    pantry_assets: ['prop_bottle_green', 'prop_bottle_labeled_green', 'char_mage'],
    theme: { bg: '#1e1b4b', ground: '#0f766e' },
    stations: [
      { label: 'Water', x: 380, y: 300, question: 'What is the chemical formula for pure water?', choices: ['CO2', 'H2O', 'NaCl'], answer: 1, explain: 'H2O means 2 Hydrogen atoms bonded with 1 Oxygen atom!' },
      { label: 'States', x: 660, y: 430, question: 'When liquid water freezes at 0°C, what state does it become?', choices: ['Solid Ice', 'Gas Steam', 'Plasma'], answer: 0, explain: 'Freezing turns liquid water into solid ice crystals!' },
      { label: 'Air', x: 960, y: 300, question: 'Which gas do green plants release that humans breathe in?', choices: ['Helium', 'Oxygen', 'Neon'], answer: 1, explain: 'Plants release fresh Oxygen during photosynthesis!' },
    ],
  },
];

for (const r of WAVE6) {
  const full = { schema: 'wishsmith.arcade_recipe/1', ...r };
  writeFileSync(join(RECIPES_DIR, `${r.id}.recipe.json`), JSON.stringify(full, null, 2));
}
console.log(`Generated ${WAVE6.length} distinct Wave 6 recipes!`);
