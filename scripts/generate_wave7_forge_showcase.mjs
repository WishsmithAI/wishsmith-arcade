#!/usr/bin/env node
// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Generates Wave 7 (10 Forged PBR Showcase Games -> 110 total playable games / 220 builds)
 * starring the 60 new Batch 2-4 MIT PBR Forged animals, dinosaurs, fantasy companions, vehicles & landmarks!
 */
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const outDir = path.join(root, 'recipes');
fs.mkdirSync(outDir, { recursive: true });

const RECIPES = [
  {
    id: 'otter_river_sanctuary',
    title: 'Otter River Sanctuary',
    genre: 'cozy_animal_farm',
    wave: 7,
    theme: { meadow: '#10b981', pasture: '#6ee7b7' },
    pantry_assets: ['animal_otter', 'animal_duckling', 'animal_turtle', 'animal_bunny', 'prop_treehouse_cozy'],
    animals: [
      { name: 'Pebble Otter', species: 'otter', color: '#92400e', spot: '#38bdf8', x: 420, y: 270 },
      { name: 'Sunny Duckling', species: 'duckling', color: '#facc15', spot: '#f97316', x: 740, y: 260 },
      { name: 'Mossy Turtle', species: 'turtle', color: '#16a34a', spot: '#854d0e', x: 640, y: 460 },
      { name: 'Clover Bunny', species: 'bunny', color: '#d97706', spot: '#fbcfe8', x: 930, y: 390 },
    ],
  },
  {
    id: 'trex_canyon_kart',
    title: 'Dino Canyon Grand Prix',
    genre: 'kart_racer',
    wave: 7,
    theme: { grass: '#b45309', curb: '#f59e0b', road: '#44403c' },
    pantry_assets: ['dino_trex_baby', 'dino_triceratops', 'vehicle_kart_racer', 'landmark_wooden_bridge'],
    laps: 3,
  },
  {
    id: 'unicorn_cloud_hop',
    title: 'Unicorn Cloud Hop',
    genre: 'platformer_3d',
    wave: 7,
    theme: { sky_top: '#a855f7', sky_bottom: '#fbcfe8', hill: '#c084fc', grass: '#f472b6', dirt: '#6d28d9', hero: '#ec4899', critter: '#f97316' },
    pantry_assets: ['animal_unicorn_baby', 'creature_phoenix_chick', 'prop_hot_air_balloon', 'landmark_magic_portal'],
    goal: [2150, 480],
  },
  {
    id: 'pirate_cove_golf',
    title: 'Pirate Cove Links',
    genre: 'mini_golf',
    wave: 7,
    theme: { bg_top: '#0369a1', bg_bottom: '#0c4a6e', scenery: '#0f766e', border: '#78350f', green: '#22c55e', wall: '#d97706' },
    pantry_assets: ['prop_pirate_ship', 'prop_lighthouse_coastal', 'prop_treasure_chest', 'animal_crab_reef'],
    holes: [
      { name: 'Lagoon Tee', par: 2, tee: [260, 360], cup: [980, 360], bounds: { x: 180, y: 200, w: 920, h: 320 }, walls: [{ x: 590, y: 200, w: 28, h: 120 }], zones: [{ kind: 'sand', x: 460, y: 400, w: 120, h: 90 }] },
      { name: 'Lighthouse Bank', par: 3, tee: [250, 440], cup: [1000, 260], bounds: { x: 180, y: 180, w: 920, h: 360 }, walls: [{ x: 520, y: 310, w: 240, h: 28 }], zones: [{ kind: 'boost', x: 760, y: 220, w: 120, h: 70, dx: 1, dy: 0 }] },
      { name: 'Treasure Windmill', par: 3, tee: [240, 360], cup: [1010, 360], bounds: { x: 180, y: 190, w: 920, h: 340 }, walls: [{ x: 440, y: 190, w: 24, h: 110 }, { x: 440, y: 420, w: 24, h: 110 }], windmill: { x: 660, y: 360 }, zones: [{ kind: 'sand', x: 800, y: 210, w: 100, h: 80 }] },
    ],
  },
  {
    id: 'corgi_bakery_party',
    title: 'Corgi Bakery Party',
    genre: 'party_minigame',
    wave: 7,
    theme: { bg: '#7c2d12', floor: '#fed7aa' },
    pantry_assets: ['animal_corgi', 'animal_cat_calico', 'landmark_bakery_cottage', 'animal_hedgehog'],
  },
  {
    id: 'dino_park_defense',
    title: 'Jurassic Keep Defense',
    genre: 'tower_defense',
    wave: 7,
    theme: { bg: '#14532d', path: '#a16207' },
    pantry_assets: ['dino_stegosaurus', 'dino_ankylosaurus', 'dino_brachiosaurus', 'landmark_castle_keep'],
  },
  {
    id: 'submarine_reef_shooter',
    title: 'Yellow Sub Reef Patrol',
    genre: 'space_shooter',
    wave: 7,
    theme: { bg: '#083344', star: '#67e8f9', hero: '#facc15' },
    pantry_assets: ['vehicle_submarine_yellow', 'animal_dolphin', 'animal_whale_baby', 'animal_clownfish'],
  },
  {
    id: 'airship_sky_glider',
    title: 'Airship Sky Rings',
    genre: 'glider_rings',
    wave: 7,
    theme: { sky: '#0284c7', cloud: '#e0f2fe' },
    pantry_assets: ['vehicle_airship_cozy', 'vehicle_biplane_red', 'prop_hot_air_balloon', 'animal_parrot_macaw'],
  },
  {
    id: 'griffin_dungeon_maze',
    title: 'Griffin Portal Labyrinth',
    genre: 'maze_adventure',
    wave: 7,
    theme: { bg: '#1e1b4b', wall: '#4338ca', floor: '#312e81' },
    pantry_assets: ['creature_griffin_cub', 'creature_golem_mossy', 'creature_slime_crystal', 'landmark_magic_portal'],
  },
  {
    id: 'steam_train_sokoban',
    title: 'Steam Express Yard',
    genre: 'puzzle_sokoban',
    wave: 7,
    theme: { bg: '#1c1917', floor: '#57534e', wall: '#78350f' },
    pantry_assets: ['vehicle_train_locomotive', 'vehicle_tractor_farm', 'landmark_market_stall', 'landmark_wishing_well'],
  },
];

for (const r of RECIPES) {
  fs.writeFileSync(path.join(outDir, `${r.id}.recipe.json`), JSON.stringify(r, null, 2) + '\n', 'utf8');
}
console.log(`Generated ${RECIPES.length} Wave 7 Forged PBR Showcase recipes in recipes/`);
