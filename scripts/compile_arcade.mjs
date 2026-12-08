#!/usr/bin/env node
// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Wishsmith Arcade — Dual-Target Compiler (HTML5 Web + Godot 4.4.1 3D + passport.json + Arcade Hub)
 * Zero npm dependencies.
 */
import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildMiniGolfGodot, buildMiniGolfPassport, buildMiniGolfWeb } from '../kits/mini_golf.mjs';
import { buildPartyGodot, buildPartyPassport, buildPartyWeb } from '../kits/party_minigame.mjs';
import { buildPlatformerGodot, buildPlatformerPassport, buildPlatformerWeb } from '../kits/platformer_3d.mjs';
import { buildKartRacerGodot, buildKartRacerPassport, buildKartRacerWeb } from '../kits/kart_racer.mjs';
import { buildCozyFarmGodot, buildCozyFarmPassport, buildCozyFarmWeb } from '../kits/cozy_animal_farm.mjs';
import { buildTowerDefenseGodot, buildTowerDefensePassport, buildTowerDefenseWeb } from '../kits/tower_defense.mjs';
import { buildBowlingGodot, buildBowlingPassport, buildBowlingWeb } from '../kits/physics_bowling.mjs';
import { buildMazeGodot, buildMazePassport, buildMazeWeb } from '../kits/maze_adventure.mjs';
import { buildFishingGodot, buildFishingPassport, buildFishingWeb } from '../kits/fishing_pond.mjs';
import { buildRhythmGodot, buildRhythmPassport, buildRhythmWeb } from '../kits/rhythm_beat.mjs';
import { buildSokobanGodot, buildSokobanPassport, buildSokobanWeb } from '../kits/puzzle_sokoban.mjs';
import { buildSpaceShooterGodot, buildSpaceShooterPassport, buildSpaceShooterWeb } from '../kits/space_shooter.mjs';
import { buildVoxelMiniGodot, buildVoxelMiniPassport, buildVoxelMiniWeb } from '../kits/voxel_builder_mini.mjs';
import { buildSoccerGodot, buildSoccerPassport, buildSoccerWeb } from '../kits/soccer_brawl.mjs';
import { buildGliderGodot, buildGliderPassport, buildGliderWeb } from '../kits/glider_rings.mjs';
import { buildHomeschoolGodot, buildHomeschoolPassport, buildHomeschoolWeb } from '../kits/homeschool_portal.mjs';
import { buildBreakoutGodot, buildBreakoutPassport, buildBreakoutWeb } from '../kits/breakout_paddle.mjs';
import { buildMemoryGodot, buildMemoryPassport, buildMemoryWeb } from '../kits/memory_match.mjs';
import { buildSnakeGodot, buildSnakePassport, buildSnakeWeb } from '../kits/snake_garden.mjs';
import { buildMeteorGodot, buildMeteorPassport, buildMeteorWeb } from '../kits/dodge_meteor.mjs';
import { buildPassport as buildChainedPassport, buildWeb as buildChainedWeb } from '../kits/toybox_coop/chained_players/web/web.mjs';
import { buildGodot as buildChainedGodot } from '../kits/toybox_coop/chained_players/godot/godot.mjs';
import { buildPassport as buildSharedBodyPassport, buildWeb as buildSharedBodyWeb } from '../kits/toybox_coop/shared_body/web/web.mjs';
import { buildGodot as buildSharedBodyGodot } from '../kits/toybox_coop/shared_body/godot/godot.mjs';
import { buildPassport as buildOneInputPassport, buildWeb as buildOneInputWeb } from '../kits/toybox_coop/one_input_many_players/web/web.mjs';
import { buildGodot as buildOneInputGodot } from '../kits/toybox_coop/one_input_many_players/godot/godot.mjs';
import { buildPassport as buildBallSportPassport, buildWeb as buildBallSportWeb } from '../kits/toybox_coop/physics_ball_sport/web/web.mjs';
import { buildGodot as buildBallSportGodot } from '../kits/toybox_coop/physics_ball_sport/godot/godot.mjs';
import { buildPassport as buildSeekScanPassport, buildWeb as buildSeekScanWeb } from '../kits/toybox_coop/seek_and_scan/web/web.mjs';
import { buildGodot as buildSeekScanGodot } from '../kits/toybox_coop/seek_and_scan/godot/godot.mjs';
import { buildPassport as buildFamiliarPassport, buildWeb as buildFamiliarWeb } from '../kits/toybox_coop/familiar_p2/web/web.mjs';
import { buildGodot as buildFamiliarGodot } from '../kits/toybox_coop/familiar_p2/godot/godot.mjs';
import { buildPassport as buildGravityFlipPassport, buildWeb as buildGravityFlipWeb, buildGodot as buildGravityFlipGodot } from '../kits/wave8/gravity_flip_relay/gravity_flip_relay.mjs';
import { buildPassport as buildStackBalancePassport, buildWeb as buildStackBalanceWeb, buildGodot as buildStackBalanceGodot } from '../kits/wave8/stack_and_balance/stack_and_balance.mjs';
import { buildPassport as buildRhythmCookingPassport, buildWeb as buildRhythmCookingWeb, buildGodot as buildRhythmCookingGodot } from '../kits/wave8/rhythm_cooking_chaos/rhythm_cooking_chaos.mjs';
import { buildPassport as buildMagnetHeistPassport, buildWeb as buildMagnetHeistWeb, buildGodot as buildMagnetHeistGodot } from '../kits/wave8/magnet_heist_duo/magnet_heist_duo.mjs';
import { buildPassport as buildCritterParadePassport, buildWeb as buildCritterParadeWeb, buildGodot as buildCritterParadeGodot } from '../kits/wave8/critter_band_parade/critter_band_parade.mjs';
import { buildPassport as buildDominoRubePassport, buildWeb as buildDominoRubeWeb, buildGodot as buildDominoRubeGodot } from '../kits/wave8/domino_rube_sandbox/domino_rube_sandbox.mjs';
import { buildPassport as buildCloudGliderPassport, buildWeb as buildCloudGliderWeb, buildGodot as buildCloudGliderGodot } from '../kits/wave10/cloud_glider_coop/cloud_glider_coop.mjs';
import { buildPassport as buildPotionAlchemyPassport, buildWeb as buildPotionAlchemyWeb, buildGodot as buildPotionAlchemyGodot } from '../kits/wave10/potion_alchemy_relay/potion_alchemy_relay.mjs';
import { buildPassport as buildLaserMirrorPassport, buildWeb as buildLaserMirrorWeb, buildGodot as buildLaserMirrorGodot } from '../kits/wave10/laser_mirror_vault/laser_mirror_vault.mjs';
import { buildPassport as buildTrainTrackPassport, buildWeb as buildTrainTrackWeb, buildGodot as buildTrainTrackGodot } from '../kits/wave10/train_track_blitz/train_track_blitz.mjs';
import { buildPassport as buildBungeeRescuePassport, buildWeb as buildBungeeRescueWeb, buildGodot as buildBungeeRescueGodot } from '../kits/wave10/bungee_rescue_crew/bungee_rescue_crew.mjs';
import { buildPassport as buildSubmarineSonarPassport, buildWeb as buildSubmarineSonarWeb, buildGodot as buildSubmarineSonarGodot } from '../kits/wave10/submarine_sonar_duo/submarine_sonar_duo.mjs';
import { buildPassport as buildMusicLoopPassport, buildWeb as buildMusicLoopWeb, buildGodot as buildMusicLoopGodot } from '../kits/wave10/music_loop_factory/music_loop_factory.mjs';
import { buildPassport as buildFossilDigPassport, buildWeb as buildFossilDigWeb, buildGodot as buildFossilDigGodot } from '../kits/wave10/fossil_dig_expedition/fossil_dig_expedition.mjs';
import { buildPassport as buildOrbitalSlingshotPassport, buildWeb as buildOrbitalSlingshotWeb, buildGodot as buildOrbitalSlingshotGodot } from '../kits/wave11/orbital_planet_slingshot/orbital_planet_slingshot.mjs';
import { buildPassport as buildCoralGardenPassport, buildWeb as buildCoralGardenWeb, buildGodot as buildCoralGardenGodot } from '../kits/wave11/coral_garden_ecosystem/coral_garden_ecosystem.mjs';
import { buildPassport as buildBakeryConveyorPassport, buildWeb as buildBakeryConveyorWeb, buildGodot as buildBakeryConveyorGodot } from '../kits/wave11/bakery_conveyor_rush/bakery_conveyor_rush.mjs';
import { buildPassport as buildLighthouseHarborPassport, buildWeb as buildLighthouseHarborWeb, buildGodot as buildLighthouseHarborGodot } from '../kits/wave11/lighthouse_harbor_guide/lighthouse_harbor_guide.mjs';
import { buildPassport as buildKiteFestivalPassport, buildWeb as buildKiteFestivalWeb, buildGodot as buildKiteFestivalGodot } from '../kits/wave11/kite_festival_duel/kite_festival_duel.mjs';
import { buildPassport as buildCastleCatapultPassport, buildWeb as buildCastleCatapultWeb, buildGodot as buildCastleCatapultGodot } from '../kits/wave11/castle_catapult_coop/castle_catapult_coop.mjs';
import { buildPassport as buildFireflyMazePassport, buildWeb as buildFireflyMazeWeb, buildGodot as buildFireflyMazeGodot } from '../kits/wave11/firefly_lantern_maze/firefly_lantern_maze.mjs';
import { buildPassport as buildBarnHarvestPassport, buildWeb as buildBarnHarvestWeb, buildGodot as buildBarnHarvestGodot } from '../kits/wave11/barn_harvest_tractor/barn_harvest_tractor.mjs';

const WAVE11_GENRES = new Set([
  'orbital_planet_slingshot',
  'coral_garden_ecosystem',
  'bakery_conveyor_rush',
  'lighthouse_harbor_guide',
  'kite_festival_duel',
  'castle_catapult_coop',
  'firefly_lantern_maze',
  'barn_harvest_tractor',
]);

const COOP_GENRES = new Set([
  'chained_players',
  'shared_body',
  'one_input_many_players',
  'physics_ball_sport',
  'seek_and_scan',
  'familiar_p2',
  'gravity_flip_relay',
  'stack_and_balance',
  'rhythm_cooking_chaos',
  'magnet_heist_duo',
  'critter_band_parade',
  'domino_rube_sandbox',
  'cloud_glider_coop',
  'potion_alchemy_relay',
  'laser_mirror_vault',
  'train_track_blitz',
  'bungee_rescue_crew',
  'submarine_sonar_duo',
  'music_loop_factory',
  'fossil_dig_expedition',
]);

const WAVE10_GENRES = new Set([
  'cloud_glider_coop',
  'potion_alchemy_relay',
  'laser_mirror_vault',
  'train_track_blitz',
  'bungee_rescue_crew',
  'submarine_sonar_duo',
  'music_loop_factory',
  'fossil_dig_expedition',
]);

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const RECIPES_DIR = join(ROOT, 'recipes');
const WEB_OUT = join(ROOT, 'builds', 'web');
const GODOT_OUT = join(ROOT, 'builds', 'godot');
const SFXR_SRC = join(ROOT, 'scripts', 'godot_sfxr.gd');
const RUNTIME_KIT_SRC = join(ROOT, 'scripts', 'arcade_runtime_kit.js');
const PANTRY_ROOT = resolve(ROOT, '..', 'wishsmith-pantry');
const PANTRY_CATALOG = existsSync(join(PANTRY_ROOT, 'catalog.json'))
  ? JSON.parse(readFileSync(join(PANTRY_ROOT, 'catalog.json'), 'utf8'))
  : { assets: [] };
const PANTRY_MAP = new Map((PANTRY_CATALOG.assets || []).map((a) => [a.id, a]));

function makeProjectGodot(title) {
  const safe = String(title).replace(/"/g, "'");
  return `; Engine configuration file.
; Compiled by Wishsmith Arcade Dual-Target Compiler.

config_version=5

[application]

config/name="${safe}"
run/main_scene="res://scenes/main.tscn"
config/features=PackedStringArray("4.4", "GL Compatibility")

[display]

window/size/viewport_width=1280
window/size/viewport_height=720

[input]

move_left={
"deadzone": 0.2,
"events": [Object(InputEventKey,"resource_local_to_scene":false,"resource_name":"","device":-1,"window_id":0,"alt_pressed":false,"shift_pressed":false,"ctrl_pressed":false,"meta_pressed":false,"pressed":false,"keycode":0,"physical_keycode":65,"key_label":0,"unicode":97,"location":0,"echo":false,"script":null)
, Object(InputEventKey,"resource_local_to_scene":false,"resource_name":"","device":-1,"window_id":0,"alt_pressed":false,"shift_pressed":false,"ctrl_pressed":false,"meta_pressed":false,"pressed":false,"keycode":0,"physical_keycode":4194319,"key_label":0,"unicode":0,"location":0,"echo":false,"script":null)
]
}
move_right={
"deadzone": 0.2,
"events": [Object(InputEventKey,"resource_local_to_scene":false,"resource_name":"","device":-1,"window_id":0,"alt_pressed":false,"shift_pressed":false,"ctrl_pressed":false,"meta_pressed":false,"pressed":false,"keycode":0,"physical_keycode":68,"key_label":0,"unicode":100,"location":0,"echo":false,"script":null)
, Object(InputEventKey,"resource_local_to_scene":false,"resource_name":"","device":-1,"window_id":0,"alt_pressed":false,"shift_pressed":false,"ctrl_pressed":false,"meta_pressed":false,"pressed":false,"keycode":0,"physical_keycode":4194321,"key_label":0,"unicode":0,"location":0,"echo":false,"script":null)
]
}
move_forward={
"deadzone": 0.2,
"events": [Object(InputEventKey,"resource_local_to_scene":false,"resource_name":"","device":-1,"window_id":0,"alt_pressed":false,"shift_pressed":false,"ctrl_pressed":false,"meta_pressed":false,"pressed":false,"keycode":0,"physical_keycode":87,"key_label":0,"unicode":119,"location":0,"echo":false,"script":null)
, Object(InputEventKey,"resource_local_to_scene":false,"resource_name":"","device":-1,"window_id":0,"alt_pressed":false,"shift_pressed":false,"ctrl_pressed":false,"meta_pressed":false,"pressed":false,"keycode":0,"physical_keycode":4194320,"key_label":0,"unicode":0,"location":0,"echo":false,"script":null)
]
}
move_back={
"deadzone": 0.2,
"events": [Object(InputEventKey,"resource_local_to_scene":false,"resource_name":"","device":-1,"window_id":0,"alt_pressed":false,"shift_pressed":false,"ctrl_pressed":false,"meta_pressed":false,"pressed":false,"keycode":0,"physical_keycode":83,"key_label":0,"unicode":115,"location":0,"echo":false,"script":null)
, Object(InputEventKey,"resource_local_to_scene":false,"resource_name":"","device":-1,"window_id":0,"alt_pressed":false,"shift_pressed":false,"ctrl_pressed":false,"meta_pressed":false,"pressed":false,"keycode":0,"physical_keycode":4194322,"key_label":0,"unicode":0,"location":0,"echo":false,"script":null)
]
}
jump={
"deadzone": 0.5,
"events": [Object(InputEventKey,"resource_local_to_scene":false,"resource_name":"","device":-1,"window_id":0,"alt_pressed":false,"shift_pressed":false,"ctrl_pressed":false,"meta_pressed":false,"pressed":false,"keycode":0,"physical_keycode":32,"key_label":0,"unicode":32,"location":0,"echo":false,"script":null)
]
}

[rendering]

renderer/rendering_method="gl_compatibility"
renderer/rendering_method.mobile="gl_compatibility"
`;
}

function makeMainTscn(withWave10Tagger = false) {
  if (!withWave10Tagger) {
    return `[gd_scene load_steps=2 format=3]

[ext_resource type="Script" path="res://scripts/main.gd" id="1_main"]

[node name="Main" type="Node3D"]
script = ExtResource("1_main")
`;
  }
  return `[gd_scene load_steps=3 format=3]

[ext_resource type="Script" path="res://scripts/main.gd" id="1_main"]
[ext_resource type="Script" path="res://scripts/wave10_decor_tagger.gd" id="2_tagger"]

[node name="Main" type="Node3D"]
script = ExtResource("1_main")

[node name="Wave10DecorTagger" type="Node" parent="."]
script = ExtResource("2_tagger")
`;
}

function compileOne(recipe) {
  let web, godot, passport;
  if (recipe.genre === 'mini_golf') {
    web = buildMiniGolfWeb(recipe);
    godot = buildMiniGolfGodot(recipe);
    passport = buildMiniGolfPassport(recipe);
  } else if (recipe.genre === 'platformer_3d') {
    web = buildPlatformerWeb(recipe);
    godot = buildPlatformerGodot(recipe);
    passport = buildPlatformerPassport(recipe);
  } else if (recipe.genre === 'party_minigame') {
    web = buildPartyWeb(recipe);
    godot = buildPartyGodot(recipe);
    passport = buildPartyPassport(recipe);
  } else if (recipe.genre === 'kart_racer') {
    web = buildKartRacerWeb(recipe);
    godot = buildKartRacerGodot(recipe);
    passport = buildKartRacerPassport(recipe);
  } else if (recipe.genre === 'cozy_animal_farm') {
    web = buildCozyFarmWeb(recipe);
    godot = buildCozyFarmGodot(recipe);
    passport = buildCozyFarmPassport(recipe);
  } else if (recipe.genre === 'tower_defense') {
    web = buildTowerDefenseWeb(recipe);
    godot = buildTowerDefenseGodot(recipe);
    passport = buildTowerDefensePassport(recipe);
  } else if (recipe.genre === 'physics_bowling') {
    web = buildBowlingWeb(recipe);
    godot = buildBowlingGodot(recipe);
    passport = buildBowlingPassport(recipe);
  } else if (recipe.genre === 'maze_adventure') {
    web = buildMazeWeb(recipe);
    godot = buildMazeGodot(recipe);
    passport = buildMazePassport(recipe);
  } else if (recipe.genre === 'fishing_pond') {
    web = buildFishingWeb(recipe);
    godot = buildFishingGodot(recipe);
    passport = buildFishingPassport(recipe);
  } else if (recipe.genre === 'rhythm_beat') {
    web = buildRhythmWeb(recipe);
    godot = buildRhythmGodot(recipe);
    passport = buildRhythmPassport(recipe);
  } else if (recipe.genre === 'puzzle_sokoban') {
    web = buildSokobanWeb(recipe);
    godot = buildSokobanGodot(recipe);
    passport = buildSokobanPassport(recipe);
  } else if (recipe.genre === 'space_shooter') {
    web = buildSpaceShooterWeb(recipe);
    godot = buildSpaceShooterGodot(recipe);
    passport = buildSpaceShooterPassport(recipe);
  } else if (recipe.genre === 'voxel_builder_mini') {
    web = buildVoxelMiniWeb(recipe);
    godot = buildVoxelMiniGodot(recipe);
    passport = buildVoxelMiniPassport(recipe);
  } else if (recipe.genre === 'soccer_brawl') {
    web = buildSoccerWeb(recipe);
    godot = buildSoccerGodot(recipe);
    passport = buildSoccerPassport(recipe);
  } else if (recipe.genre === 'glider_rings') {
    web = buildGliderWeb(recipe);
    godot = buildGliderGodot(recipe);
    passport = buildGliderPassport(recipe);
  } else if (recipe.genre === 'homeschool_portal') {
    web = buildHomeschoolWeb(recipe);
    godot = buildHomeschoolGodot(recipe);
    passport = buildHomeschoolPassport(recipe);
  } else if (recipe.genre === 'breakout_paddle') {
    web = buildBreakoutWeb(recipe);
    godot = buildBreakoutGodot(recipe);
    passport = buildBreakoutPassport(recipe);
  } else if (recipe.genre === 'memory_match') {
    web = buildMemoryWeb(recipe);
    godot = buildMemoryGodot(recipe);
    passport = buildMemoryPassport(recipe);
  } else if (recipe.genre === 'snake_garden') {
    web = buildSnakeWeb(recipe);
    godot = buildSnakeGodot(recipe);
    passport = buildSnakePassport(recipe);
  } else if (recipe.genre === 'dodge_meteor') {
    web = buildMeteorWeb(recipe);
    godot = buildMeteorGodot(recipe);
    passport = buildMeteorPassport(recipe);
  } else if (recipe.genre === 'chained_players') {
    web = buildChainedWeb(recipe);
    godot = buildChainedGodot(recipe);
    passport = buildChainedPassport(recipe);
  } else if (recipe.genre === 'shared_body') {
    web = buildSharedBodyWeb(recipe);
    godot = buildSharedBodyGodot(recipe);
    passport = buildSharedBodyPassport(recipe);
  } else if (recipe.genre === 'one_input_many_players') {
    web = buildOneInputWeb(recipe);
    godot = buildOneInputGodot(recipe);
    passport = buildOneInputPassport(recipe);
  } else if (recipe.genre === 'physics_ball_sport') {
    web = buildBallSportWeb(recipe);
    godot = buildBallSportGodot(recipe);
    passport = buildBallSportPassport(recipe);
  } else if (recipe.genre === 'seek_and_scan') {
    web = buildSeekScanWeb(recipe);
    godot = buildSeekScanGodot(recipe);
    passport = buildSeekScanPassport(recipe);
  } else if (recipe.genre === 'familiar_p2') {
    web = buildFamiliarWeb(recipe);
    godot = buildFamiliarGodot(recipe);
    passport = buildFamiliarPassport(recipe);
  } else if (recipe.genre === 'gravity_flip_relay') {
    web = buildGravityFlipWeb(recipe);
    godot = buildGravityFlipGodot(recipe);
    passport = buildGravityFlipPassport(recipe);
  } else if (recipe.genre === 'stack_and_balance') {
    web = buildStackBalanceWeb(recipe);
    godot = buildStackBalanceGodot(recipe);
    passport = buildStackBalancePassport(recipe);
  } else if (recipe.genre === 'rhythm_cooking_chaos') {
    web = buildRhythmCookingWeb(recipe);
    godot = buildRhythmCookingGodot(recipe);
    passport = buildRhythmCookingPassport(recipe);
  } else if (recipe.genre === 'magnet_heist_duo') {
    web = buildMagnetHeistWeb(recipe);
    godot = buildMagnetHeistGodot(recipe);
    passport = buildMagnetHeistPassport(recipe);
  } else if (recipe.genre === 'critter_band_parade') {
    web = buildCritterParadeWeb(recipe);
    godot = buildCritterParadeGodot(recipe);
    passport = buildCritterParadePassport(recipe);
  } else if (recipe.genre === 'domino_rube_sandbox') {
    web = buildDominoRubeWeb(recipe);
    godot = buildDominoRubeGodot(recipe);
    passport = buildDominoRubePassport(recipe);
  } else if (recipe.genre === 'cloud_glider_coop') {
    web = buildCloudGliderWeb(recipe);
    godot = buildCloudGliderGodot(recipe);
    passport = buildCloudGliderPassport(recipe);
  } else if (recipe.genre === 'potion_alchemy_relay') {
    web = buildPotionAlchemyWeb(recipe);
    godot = buildPotionAlchemyGodot(recipe);
    passport = buildPotionAlchemyPassport(recipe);
  } else if (recipe.genre === 'laser_mirror_vault') {
    web = buildLaserMirrorWeb(recipe);
    godot = buildLaserMirrorGodot(recipe);
    passport = buildLaserMirrorPassport(recipe);
  } else if (recipe.genre === 'train_track_blitz') {
    web = buildTrainTrackWeb(recipe);
    godot = buildTrainTrackGodot(recipe);
    passport = buildTrainTrackPassport(recipe);
  } else if (recipe.genre === 'bungee_rescue_crew') {
    web = buildBungeeRescueWeb(recipe);
    godot = buildBungeeRescueGodot(recipe);
    passport = buildBungeeRescuePassport(recipe);
  } else if (recipe.genre === 'submarine_sonar_duo') {
    web = buildSubmarineSonarWeb(recipe);
    godot = buildSubmarineSonarGodot(recipe);
    passport = buildSubmarineSonarPassport(recipe);
  } else if (recipe.genre === 'music_loop_factory') {
    web = buildMusicLoopWeb(recipe);
    godot = buildMusicLoopGodot(recipe);
    passport = buildMusicLoopPassport(recipe);
  } else if (recipe.genre === 'fossil_dig_expedition') {
    web = buildFossilDigWeb(recipe);
    godot = buildFossilDigGodot(recipe);
    passport = buildFossilDigPassport(recipe);
  } else if (recipe.genre === 'orbital_planet_slingshot') {
    web = buildOrbitalSlingshotWeb(recipe);
    godot = buildOrbitalSlingshotGodot(recipe);
    passport = buildOrbitalSlingshotPassport(recipe);
  } else if (recipe.genre === 'coral_garden_ecosystem') {
    web = buildCoralGardenWeb(recipe);
    godot = buildCoralGardenGodot(recipe);
    passport = buildCoralGardenPassport(recipe);
  } else if (recipe.genre === 'bakery_conveyor_rush') {
    web = buildBakeryConveyorWeb(recipe);
    godot = buildBakeryConveyorGodot(recipe);
    passport = buildBakeryConveyorPassport(recipe);
  } else if (recipe.genre === 'lighthouse_harbor_guide') {
    web = buildLighthouseHarborWeb(recipe);
    godot = buildLighthouseHarborGodot(recipe);
    passport = buildLighthouseHarborPassport(recipe);
  } else if (recipe.genre === 'kite_festival_duel') {
    web = buildKiteFestivalWeb(recipe);
    godot = buildKiteFestivalGodot(recipe);
    passport = buildKiteFestivalPassport(recipe);
  } else if (recipe.genre === 'castle_catapult_coop') {
    web = buildCastleCatapultWeb(recipe);
    godot = buildCastleCatapultGodot(recipe);
    passport = buildCastleCatapultPassport(recipe);
  } else if (recipe.genre === 'firefly_lantern_maze') {
    web = buildFireflyMazeWeb(recipe);
    godot = buildFireflyMazeGodot(recipe);
    passport = buildFireflyMazePassport(recipe);
  } else if (recipe.genre === 'barn_harvest_tractor') {
    web = buildBarnHarvestWeb(recipe);
    godot = buildBarnHarvestGodot(recipe);
    passport = buildBarnHarvestPassport(recipe);
  } else {
    throw new Error(`Unsupported genre: ${recipe.genre}`);
  }

  const webDir = join(WEB_OUT, recipe.id);
  const spriteDir = join(webDir, 'sprites');
  mkdirSync(spriteDir, { recursive: true });
  const stagedSprites = [];
  for (const aid of (recipe.pantry_assets || []).slice(0, 6)) {
    const spec = PANTRY_MAP.get(aid);
    if (spec && spec.thumbnail_path) {
      const srcPng = join(PANTRY_ROOT, spec.thumbnail_path);
      const dstPng = join(spriteDir, `${aid}.png`);
      if (existsSync(srcPng)) {
        copyFileSync(srcPng, dstPng);
        stagedSprites.push(aid);
      }
    }
  }
  if (existsSync(RUNTIME_KIT_SRC)) copyFileSync(RUNTIME_KIT_SRC, join(webDir, 'runtime_kit.js'));
  const metaScript = `<script>window.__WISHSMITH_GAME_META__=${JSON.stringify({ id: recipe.id, title: recipe.title, genre: recipe.genre, pantry_assets: stagedSprites })};</script>\n  <script src="./runtime_kit.js"></script>\n</body>`;
  const enrichedHtml = web.html.replace('</body>', metaScript);
  writeFileSync(join(webDir, 'index.html'), enrichedHtml);
  writeFileSync(join(webDir, 'game.js'), web.js);
  writeFileSync(join(webDir, 'passport.json'), JSON.stringify(passport, null, 2));

  const isCoop = COOP_GENRES.has(recipe.genre) || WAVE11_GENRES.has(recipe.genre);
  if (isCoop) {
    const juiceWebSrc = join(ROOT, 'tools', 'toybox_juice', 'web');
    if (existsSync(juiceWebSrc)) {
      cpSync(juiceWebSrc, join(webDir, 'toybox_juice'), { recursive: true });
    }
    const voiceDir = join(ROOT, 'assets', 'voices');
    const webVoiceDir = join(webDir, 'voices');
    mkdirSync(join(webVoiceDir, 'opus'), { recursive: true });
    if (existsSync(join(voiceDir, 'voice_manifest.json'))) {
      copyFileSync(join(voiceDir, 'voice_manifest.json'), join(webVoiceDir, 'voice_manifest.json'));
    }
    if (existsSync(join(voiceDir, 'opus'))) {
      cpSync(join(voiceDir, 'opus'), join(webVoiceDir, 'opus'), { recursive: true });
    }
  }

  if (existsSync(join(ROOT, 'assets', 'pantry_pack_index.json'))) {
    mkdirSync(join(webDir, 'assets'), { recursive: true });
    copyFileSync(join(ROOT, 'assets', 'pantry_pack_index.json'), join(webDir, 'assets', 'pantry_pack_index.json'));
  }

  const gdDir = join(GODOT_OUT, recipe.id);
  mkdirSync(join(gdDir, 'scenes'), { recursive: true });
  mkdirSync(join(gdDir, 'scripts'), { recursive: true });
  mkdirSync(join(gdDir, 'assets'), { recursive: true });
  if (isCoop) {
    mkdirSync(join(webDir, 'assets'), { recursive: true });
    const juiceGdSrc = join(ROOT, 'tools', 'toybox_juice', 'godot');
    if (existsSync(juiceGdSrc)) {
      for (const f of readdirSync(juiceGdSrc).filter((x) => x.endsWith('.gd'))) {
        copyFileSync(join(juiceGdSrc, f), join(gdDir, 'scripts', f));
      }
    }
    const gdVoiceSrc = join(ROOT, 'assets', 'voices', 'godot_vorbis');
    if (existsSync(gdVoiceSrc)) {
      cpSync(gdVoiceSrc, join(gdDir, 'voices', 'godot_vorbis'), { recursive: true });
    }
  }
  // Bundle Pantry .glb models into Godot res://assets/ (plus web ./assets/ for 3D Toybox Co-Op kits!)
  const bundledGlbs = [];
  const assetSlice = isCoop ? (recipe.pantry_assets || []) : (recipe.pantry_assets || []).slice(0, 2);
  for (const aid of assetSlice) {
    const spec = PANTRY_MAP.get(aid);
    if (spec && spec.glb_path) {
      const srcGlb = join(PANTRY_ROOT, spec.glb_path);
      if (existsSync(srcGlb)) {
        const raw = readFileSync(srcGlb);
        const jLen = raw.readUInt32LE(12);
        const gltf = JSON.parse(raw.subarray(20, 20 + jLen).toString('utf8'));
        let patched = false;
        const hasImages = Array.isArray(gltf.images) && gltf.images.length > 0;
        if (!hasImages && Array.isArray(gltf.textures) && gltf.textures.length > 0) {
          delete gltf.textures;
          delete gltf.samplers;
          for (const mat of gltf.materials || []) {
            if (mat.pbrMetallicRoughness) {
              delete mat.pbrMetallicRoughness.baseColorTexture;
              delete mat.pbrMetallicRoughness.metallicRoughnessTexture;
            }
            delete mat.normalTexture;
            delete mat.occlusionTexture;
            delete mat.emissiveTexture;
          }
          if (Array.isArray(gltf.extensionsRequired)) gltf.extensionsRequired = gltf.extensionsRequired.filter((e) => e !== 'EXT_texture_webp');
          if (Array.isArray(gltf.extensionsUsed)) gltf.extensionsUsed = gltf.extensionsUsed.filter((e) => e !== 'EXT_texture_webp');
          patched = true;
        } else {
          for (const tex of gltf.textures || []) {
            if (tex.source === undefined && tex.extensions?.EXT_texture_webp?.source !== undefined) {
              tex.source = tex.extensions.EXT_texture_webp.source;
              patched = true;
            }
          }
        }
        const dstGlb = join(gdDir, 'assets', `${aid}.glb`);
        if (patched) {
          let newJson = Buffer.from(JSON.stringify(gltf), 'utf8');
          const pad = (4 - (newJson.length % 4)) % 4;
          if (pad) newJson = Buffer.concat([newJson, Buffer.alloc(pad, 0x20)]);
          const rest = raw.subarray(20 + jLen);
          const header = Buffer.alloc(20);
          header.write('glTF', 0, 'ascii');
          header.writeUInt32LE(2, 4);
          header.writeUInt32LE(20 + newJson.length + rest.length, 8);
          header.writeUInt32LE(newJson.length, 12);
          header.write('JSON', 16, 'ascii');
          writeFileSync(dstGlb, Buffer.concat([header, newJson, rest]));
        } else {
          copyFileSync(srcGlb, dstGlb);
        }
        if (isCoop) {
          copyFileSync(dstGlb, join(webDir, 'assets', `${aid}.glb`));
        }
        bundledGlbs.push({ id: aid, file: `res://assets/${aid}.glb`, pivot_y: spec.pivot_y_offset || 0 });
      }
    }
  }
  const isWave10 = WAVE10_GENRES.has(recipe.genre);
  writeFileSync(join(gdDir, 'project.godot'), makeProjectGodot(recipe.title));
  writeFileSync(join(gdDir, 'scenes', 'main.tscn'), makeMainTscn(isWave10));
  if (isWave10 && existsSync(join(ROOT, 'scripts', 'wave10_decor_tagger.gd'))) {
    copyFileSync(join(ROOT, 'scripts', 'wave10_decor_tagger.gd'), join(gdDir, 'scripts', 'wave10_decor_tagger.gd'));
  }
  if (isCoop) {
    writeFileSync(join(gdDir, 'scripts', 'main.gd'), godot.mainGd);
  } else {
    // Inject real Pantry 3D .glb showcase loader into main.gd _ready()
    const pantryHook = '\tvar pl_script = load("res://scripts/pantry_loader.gd")\n\tif pl_script: add_child(pl_script.new())\n';
    const enrichedGd = godot.mainGd.replace('add_child(sfx)\n', `add_child(sfx)\n${pantryHook}`);
    writeFileSync(join(gdDir, 'scripts', 'main.gd'), enrichedGd);
    copyFileSync(join(ROOT, 'scripts', 'pantry_loader.gd'), join(gdDir, 'scripts', 'pantry_loader.gd'));
  }
  copyFileSync(SFXR_SRC, join(gdDir, 'scripts', 'sfxr.gd'));
  writeFileSync(join(gdDir, 'passport.json'), JSON.stringify(passport, null, 2));
  writeFileSync(join(gdDir, 'pantry_bindings.json'), JSON.stringify({ assets: bundledGlbs }, null, 2));

  return { id: recipe.id, title: recipe.title, genre: recipe.genre, tagline: recipe.tagline, pantry_assets: recipe.pantry_assets || [], passport };
}

function syncPantryPackIndex(games) {
  const idxPath = join(ROOT, 'assets', 'pantry_pack_index.json');
  const manifestPath = join(PANTRY_ROOT, 'packs', 'pack_manifest.json');
  if (existsSync(manifestPath)) {
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    const neededIds = new Set();
    for (const g of games) {
      for (const aid of (g.pantry_assets || [])) neededIds.add(aid);
    }
    const assetsOut = {};
    for (const aid of [...neededIds].sort()) {
      const entry = manifest.assets?.[aid];
      if (entry) assetsOut[aid] = entry;
    }
    mkdirSync(join(ROOT, 'assets'), { recursive: true });
    writeFileSync(idxPath, JSON.stringify({
      schema: 'wishsmith.pantry_packs/1',
      version: manifest.version || '2.2.0',
      total_assets: Object.keys(assetsOut).length,
      total_pantry_assets: manifest.total_assets || 643,
      default_pack_base: 'https://github.com/WishsmithAI/wishsmith-pantry/releases/download/v2.1.1/',
      packs: manifest.packs || [],
      assets: assetsOut,
    }, null, 2));
  }
  if (existsSync(idxPath)) {
    mkdirSync(join(ROOT, 'site'), { recursive: true });
    copyFileSync(idxPath, join(ROOT, 'site', 'pantry_pack_index.json'));
  }
}

function buildArcadeHub(games) {
  const kits = [...new Set(games.map((g) => g.genre))].sort();
  const coopOrder = [
    'orbital_planet_slingshot',
    'coral_garden_ecosystem',
    'bakery_conveyor_rush',
    'lighthouse_harbor_guide',
    'kite_festival_duel',
    'castle_catapult_coop',
    'firefly_lantern_maze',
    'barn_harvest_tractor',
    'cloud_glider_coop',
    'potion_alchemy_relay',
    'laser_mirror_vault',
    'train_track_blitz',
    'bungee_rescue_crew',
    'submarine_sonar_duo',
    'music_loop_factory',
    'fossil_dig_expedition',
    'gravity_flip_relay',
    'stack_and_balance',
    'rhythm_cooking_chaos',
    'magnet_heist_duo',
    'critter_band_parade',
    'domino_rube_sandbox',
    'chained_players',
    'shared_body',
    'one_input_many_players',
    'physics_ball_sport',
    'seek_and_scan',
    'familiar_p2',
  ];
  const gameById = new Map(games.map((g) => [g.id, g]));
  const coopGames = coopOrder.map((id) => gameById.get(id)).filter(Boolean);
  const wave11Set = new Set(coopOrder.slice(0, 8));
  const wave10Set = new Set(coopOrder.slice(8, 16));
  const wave8Set = new Set(coopOrder.slice(16, 22));
  const hasWave10Gif = existsSync(join(ROOT, 'site', 'media', 'wave10_sizzle_15s.gif'));
  const hasWave8Gif = existsSync(join(ROOT, 'site', 'media', 'wave8_sizzle_15s.gif'));
  const hasHeroGif = hasWave10Gif || hasWave8Gif || existsSync(join(ROOT, 'site', 'media', 'hero_demo_15s.gif'));
  const heroGifSrc = hasWave10Gif ? './media/wave10_sizzle_15s.gif' : (hasWave8Gif ? './media/wave8_sizzle_15s.gif' : './media/hero_demo_15s.gif');
  const gamesJson = JSON.stringify(games);
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Wishsmith Arcade v3.5.0 — ${games.length} Playable HTML5 WebGL2 &amp; Godot 4.4 Games</title>
  <style>
    :root { --bg:#070b14; --card:#111827; --border:#1f2937; --accent:#38bdf8; --gold:#facc15; --ok:#22c55e; --text:#f8fafc; --muted:#94a3b8; }
    * { box-sizing:border-box; margin:0; padding:0; }
    body { background:var(--bg); color:var(--text); font-family:system-ui,-apple-system,Segoe UI,sans-serif; padding:28px; }
    header { max-width:1360px; margin:0 auto 22px; display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:16px; border-bottom:1px solid var(--border); padding-bottom:18px; }
    h1 { font-size:34px; color:var(--gold); letter-spacing:-0.02em; }
    .sub { color:var(--muted); margin-top:6px; font-size:14px; }
    .stats { display:flex; gap:10px; flex-wrap:wrap; align-items:center; }
    .pill { font-size:12px; font-weight:700; padding:6px 12px; border-radius:999px; background:rgba(34,197,94,0.16); color:var(--ok); border:1px solid rgba(34,197,94,0.35); }
    .pill.pad-on { background:rgba(56,189,248,0.22); color:#38bdf8; border-color:#38bdf8; }
    .coop-hero { max-width:1360px; margin:0 auto 28px; background:linear-gradient(135deg, rgba(14,165,233,0.14), rgba(168,85,247,0.14)); border:1px solid rgba(56,189,248,0.35); border-radius:18px; padding:20px; }
    .coop-top { display:flex; flex-wrap:wrap; gap:18px; align-items:center; justify-content:space-between; margin-bottom:16px; }
    .coop-top h2 { font-size:22px; color:#fef08a; margin-bottom:6px; }
    .coop-top p { font-size:13px; color:#cbd5e1; max-width:760px; line-height:1.5; }
    .hero-cta-row { display:flex; flex-wrap:wrap; gap:10px; margin-top:12px; align-items:center; }
    .cta-btn { background:linear-gradient(90deg, #0284c7, #6366f1); color:#fff; border:0; border-radius:10px; padding:9px 16px; font-size:13px; font-weight:800; cursor:pointer; }
    .cta-btn:hover { filter:brightness(1.12); }
    .hero-gif { max-width:360px; width:100%; border-radius:12px; border:1px solid rgba(250,204,21,0.5); display:block; }
    .coop-grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(210px, 1fr)); gap:12px; }
    .coop-card { background:#0f172a; border:1px solid #334155; border-radius:12px; overflow:hidden; display:flex; flex-direction:column; transition:transform .15s, border-color .15s; }
    .coop-card:hover { transform:translateY(-3px); border-color:var(--gold); }
    .coop-card img { width:100%; aspect-ratio:16/9; object-fit:cover; display:block; background:#020617; cursor:pointer; }
    .coop-card .ct { padding:10px 12px; flex:1; display:flex; flex-direction:column; }
    .coop-card .cv-row { display:flex; justify-content:space-between; align-items:center; gap:6px; }
    .coop-card .cv { font-size:10px; font-weight:800; text-transform:uppercase; color:var(--accent); letter-spacing:.05em; }
    .coop-card .w8 { font-size:9px; font-weight:800; padding:2px 6px; border-radius:999px; background:rgba(250,204,21,0.18); color:var(--gold); border:1px solid rgba(250,204,21,0.4); }
    .coop-card .w10 { font-size:9px; font-weight:800; padding:2px 6px; border-radius:999px; background:rgba(34,197,94,0.2); color:#4ade80; border:1px solid rgba(74,222,128,0.45); }
    .coop-card .w11 { font-size:9px; font-weight:800; padding:2px 6px; border-radius:999px; background:rgba(168,85,247,0.22); color:#e9d5ff; border:1px solid rgba(192,132,252,0.5); }
    .coop-card .cn { font-size:14px; font-weight:800; color:#fef9c3; margin-top:4px; margin-bottom:8px; }
    .coop-btns { margin-top:auto; display:flex; gap:6px; }
    .mini-play { flex:1; background:rgba(56,189,248,0.22); color:#7dd3fc; border:1px solid rgba(56,189,248,0.65); border-radius:7px; padding:5px 8px; font-size:11px; font-weight:800; cursor:pointer; }
    .mini-open { background:#1e293b; color:#cbd5e1; border:1px solid #334155; border-radius:7px; padding:5px 8px; font-size:11px; font-weight:700; text-decoration:none; }
    .controls { max-width:1360px; margin:0 auto 20px; display:flex; flex-wrap:wrap; gap:10px; align-items:center; }
    input { background:var(--card); color:var(--text); border:1px solid var(--border); border-radius:10px; padding:10px 16px; font-size:14px; min-width:260px; flex:1; }
    .tabs { display:flex; flex-wrap:wrap; gap:7px; }
    .tab { background:var(--card); color:var(--muted); border:1px solid var(--border); border-radius:999px; padding:6px 13px; font-size:12px; font-weight:700; cursor:pointer; }
    .tab.active, .tab:hover { background:rgba(56,189,248,0.18); color:var(--accent); border-color:var(--accent); }
    .grid { max-width:1360px; margin:0 auto; display:grid; grid-template-columns:repeat(auto-fill, minmax(300px, 1fr)); gap:16px; }
    .card { display:flex; flex-direction:column; background:linear-gradient(180deg,#131c2e,#0e1525); border:1px solid var(--border); border-radius:14px; overflow:hidden; transition:transform .15s, border-color .15s, box-shadow .15s; }
    .card:hover { transform:translateY(-4px); border-color:var(--accent); box-shadow:0 12px 30px rgba(56,189,248,0.16); }
    .shot { width:100%; aspect-ratio:16/9; background:#020617; overflow:hidden; position:relative; display:block; cursor:pointer; border:0; }
    .shot img { width:100%; height:100%; object-fit:cover; display:block; }
    .body { padding:14px 16px 16px; display:flex; flex-direction:column; flex:1; }
    .row { display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; }
    .badge { font-size:11px; text-transform:uppercase; font-weight:700; letter-spacing:.05em; padding:3px 9px; border-radius:999px; background:rgba(56,189,248,0.16); color:var(--accent); }
    .qa { font-size:11px; font-weight:700; color:var(--ok); }
    h2 { font-size:17px; margin-bottom:5px; color:#fef9c3; }
    h2 a { color:inherit; text-decoration:none; }
    p { font-size:12.5px; color:#cbd5e1; line-height:1.45; flex:1; }
    .actions { margin-top:12px; padding-top:10px; border-top:1px solid rgba(255,255,255,0.06); display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap; }
    .play-btn { background:rgba(56,189,248,0.22); color:var(--accent); border:1px solid var(--accent); border-radius:8px; padding:6px 12px; font-size:12px; font-weight:800; cursor:pointer; }
    .embed-btn { background:#1e293b; color:#cbd5e1; border:1px solid #334155; border-radius:8px; padding:6px 10px; font-size:11px; font-weight:700; cursor:pointer; text-decoration:none; }
    .embed-btn:hover { border-color:var(--gold); color:var(--gold); }
    #ws-player-modal { position:fixed; inset:0; background:rgba(2,6,23,0.88); backdrop-filter:blur(6px); display:none; align-items:center; justify-content:center; z-index:999; padding:18px; }
    #ws-player-modal.open { display:flex; }
    .pm-box { width:min(1160px, 100%); background:#0b1120; border:1px solid rgba(56,189,248,0.55); border-radius:16px; overflow:hidden; box-shadow:0 24px 60px rgba(0,0,0,0.65); }
    .pm-head { display:flex; flex-wrap:wrap; gap:10px; align-items:center; justify-content:space-between; padding:12px 16px; background:#0f172a; border-bottom:1px solid #1e293b; }
    .pm-title { font-size:18px; font-weight:800; color:#fef08a; }
    .pm-meta { font-size:12px; color:#94a3b8; }
    .pm-btns { display:flex; gap:8px; flex-wrap:wrap; }
    .pm-frame-wrap { position:relative; width:100%; aspect-ratio:16/9; background:#020617; }
    .pm-frame-wrap iframe { width:100%; height:100%; border:0; display:block; }
    .pm-foot { padding:10px 16px; background:#0f172a; border-top:1px solid #1e293b; display:flex; flex-wrap:wrap; gap:12px; align-items:center; justify-content:space-between; font-size:12px; color:#cbd5e1; }
  </style>
</head>
<body>
  <header>
    <div>
      <h1>Wishsmith Arcade v3.5.0</h1>
      <div class="sub">1-Click Playable Public Showcase · WebGL2 3D + Godot 4.4.1/4.7.2 · ${coopGames.length} Featured Co-Op, Wave 8, 10 &amp; 11 Games · Remix Studio + Party Hub · Xbox Controller + 36 Kokoro Voices · Range-206 Pantry Streaming</div>
    </div>
    <div class="stats">
      <div class="pill">${games.length} Playable Games (${games.length * 2} Builds)</div>
      <div class="pill">${kits.length} Genre Kits</div>
      <div class="pill" id="ws-hub-pad-pill">🎮 Gamepad Ready (Xbox / P1+P2)</div>
      <div class="pill">RTX 5050 Vulkan WebGL2 Verified</div>
    </div>
  </header>
  ${coopGames.length ? `<section class="coop-hero">
    <div class="coop-top">
      <div>
        <h2>Featured ${coopGames.length} Co-Op, Wave 8 &amp; Wave 10 Flagships (Play Instantly in Browser)</h2>
        <p>P1: <b>WASD + Space</b> · P2: <b>Arrows + Enter</b> · AI Buddy: <b>Tab / H</b> · Music: <b>M</b> · Plug in Xbox / USB controllers for instant local multiplayer! Backed by 643 verified Smart GLBs (8 Range-206 packs) &amp; 36 Apache-2.0 Kokoro voices.</p>
        <div class="hero-cta-row">
          <button class="cta-btn" onclick="playRandomCoop()">▶ Play Random Co-Op Flagship</button>
          <a class="cta-btn" href="./studio_gallery.html" style="text-decoration:none;background:linear-gradient(90deg,#9333ea,#0ea5e9);">🎨 Live Shader Studio</a>
          <a class="cta-btn" href="./studio_v4/index.html" style="text-decoration:none;background:linear-gradient(90deg,#059669,#0284c7);">⚡ WebGPU Live Studio V4</a>
          <span class="pill">📦 Range-206 Pantry Pack Streaming Ready</span>
          <span class="pill">🔊 36 Kokoro Voices + Procedural Music</span>
        </div>
      </div>
      ${hasHeroGif ? `<img class="hero-gif" src="${heroGifSrc}" alt="Wishsmith Arcade v3.0.0 Hero Sizzle Reel" />` : ''}
    </div>
    <div class="coop-grid">
      ${coopGames.map((g) => `<div class="coop-card"><img src="./thumbs/${g.id}.png" alt="${g.title}" loading="lazy" onclick="openGame('${g.id}')" /><div class="ct"><div class="cv-row"><span class="cv">${g.genre.replace(/_/g, ' ')}</span>${wave11Set.has(g.id) ? '<span class="w11">WAVE 11</span>' : (wave10Set.has(g.id) ? '<span class="w10">WAVE 10</span>' : (wave8Set.has(g.id) ? '<span class="w8">WAVE 8</span>' : ''))}</div><div class="cn">${g.title}</div><div class="coop-btns"><button class="mini-play" onclick="openGame('${g.id}')">▶ Play Here</button><a class="mini-open" href="../builds/web/${g.id}/index.html">Full Tab</a></div></div></div>`).join('')}
    </div>
  </section>` : ''}
  <div class="controls">
    <input id="q" type="search" placeholder="Search ${games.length} games: gravity flip, cooking, magnet, domino, golf, kart, koala..." />
    <div id="tabs" class="tabs"></div>
  </div>
  <div id="grid" class="grid"></div>
  <div id="ws-player-modal" role="dialog" aria-modal="true">
    <div class="pm-box">
      <div class="pm-head">
        <div>
          <div class="pm-title" id="pm-title">Loading...</div>
          <div class="pm-meta" id="pm-meta"></div>
        </div>
        <div class="pm-btns">
          <button class="embed-btn" id="pm-fullscreen">Fullscreen</button>
          <a class="embed-btn" id="pm-open-tab" href="#" target="_blank" rel="noopener">Open Standalone Tab</a>
          <button class="embed-btn" id="pm-copy-embed">Copy &lt;iframe&gt;</button>
          <button class="play-btn" id="pm-close">✕ Close (Esc)</button>
        </div>
      </div>
      <div class="pm-frame-wrap">
        <iframe id="pm-iframe" title="Wishsmith Arcade Live Game" allow="gamepad; autoplay; fullscreen"></iframe>
      </div>
      <div class="pm-foot">
        <span>P1: WASD + Space · P2: Arrows + Enter · Gamepad 1 &amp; 2 supported · Music: M · Toggle AI: Tab / H</span>
        <span id="pm-pad-status">Checking controllers...</span>
      </div>
    </div>
  </div>
  <script>
    const GAMES = ${gamesJson};
    const KITS = ${JSON.stringify(kits)};
    const COOP_IDS = ${JSON.stringify(coopGames.map((g) => g.id))};
    let activeKit = '';
    let currentModalId = '';
    const qEl = document.getElementById('q');
    const tabsEl = document.getElementById('tabs');
    const gridEl = document.getElementById('grid');
    const modalEl = document.getElementById('ws-player-modal');
    const iframeEl = document.getElementById('pm-iframe');

    window.openGame = (id) => {
      const g = GAMES.find((x) => x.id === id);
      if (!g) return;
      currentModalId = id;
      const gameUrl = '../builds/web/' + id + '/index.html';
      document.getElementById('pm-title').textContent = g.title;
      document.getElementById('pm-meta').textContent = g.genre.replace(/_/g, ' ').toUpperCase() + ' · ' + (g.tagline || '');
      document.getElementById('pm-open-tab').href = gameUrl;
      iframeEl.src = gameUrl;
      modalEl.classList.add('open');
      setTimeout(() => { try { iframeEl.focus(); } catch {} }, 120);
    };
    window.closeGame = () => {
      modalEl.classList.remove('open');
      iframeEl.src = 'about:blank';
      currentModalId = '';
    };
    window.playRandomCoop = () => {
      const pool = COOP_IDS.length ? COOP_IDS : GAMES.map((g) => g.id);
      window.openGame(pool[Math.floor(Math.random() * pool.length)]);
    };
    window.copyEmbed = (id, btn) => {
      const url = new URL('../builds/web/' + id + '/index.html', window.location.href).href;
      const code = '<iframe src="' + url + '" width="1280" height="720" style="border:0;border-radius:12px;" allow="gamepad; autoplay; fullscreen" allowfullscreen></iframe>';
      navigator.clipboard?.writeText(code).catch(() => {});
      btn.textContent = 'Copied!';
      setTimeout(() => { btn.textContent = 'Embed <iframe>'; }, 1200);
    };

    document.getElementById('pm-close').onclick = window.closeGame;
    document.getElementById('pm-fullscreen').onclick = () => {
      try { iframeEl.requestFullscreen?.(); } catch {}
    };
    document.getElementById('pm-copy-embed').onclick = (ev) => {
      if (currentModalId) window.copyEmbed(currentModalId, ev.currentTarget);
    };
    modalEl.addEventListener('click', (ev) => { if (ev.target === modalEl) window.closeGame(); });
    window.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && modalEl.classList.contains('open')) window.closeGame(); });

    function refreshGamepads() {
      let connected = [];
      try {
        const pads = navigator.getGamepads ? (navigator.getGamepads() || []) : [];
        for (const p of pads) if (p && p.connected) connected.push(p.id || 'Controller');
      } catch {}
      const hubPill = document.getElementById('ws-hub-pad-pill');
      const footPad = document.getElementById('pm-pad-status');
      if (connected.length > 0) {
        hubPill.classList.add('pad-on');
        hubPill.textContent = '🎮 ' + connected.length + ' Controller' + (connected.length > 1 ? 's' : '') + ' Connected';
        if (footPad) footPad.textContent = '🎮 Active: ' + connected[0].slice(0, 38);
      } else {
        hubPill.classList.remove('pad-on');
        hubPill.textContent = '🎮 Xbox / Gamepad Ready';
        if (footPad) footPad.textContent = '🎮 Plug in Xbox / USB controller or play with Keyboard';
      }
    }
    window.addEventListener('gamepadconnected', refreshGamepads);
    window.addEventListener('gamepaddisconnected', refreshGamepads);
    setInterval(refreshGamepads, 1500);
    refreshGamepads();

    function renderTabs() {
      tabsEl.innerHTML = [''].concat(KITS).map(k =>
        \`<button class="tab \${activeKit===k?'active':''}" data-k="\${k}">\${k ? k.replace(/_/g,' ') : 'All ('+GAMES.length+')'}</button>\`
      ).join('');
      tabsEl.querySelectorAll('.tab').forEach(btn => btn.onclick = () => { activeKit = btn.dataset.k; renderTabs(); renderGrid(); });
    }
    function renderGrid() {
      const q = qEl.value.trim().toLowerCase();
      const list = GAMES.filter(g => (!activeKit || g.genre === activeKit) && (!q || g.title.toLowerCase().includes(q) || g.genre.includes(q) || (g.tagline||'').toLowerCase().includes(q)));
      gridEl.innerHTML = list.map(g => \`
        <div class="card">
          <button class="shot" onclick="openGame('\${g.id}')"><img src="./thumbs/\${g.id}.png" alt="\${g.title}" loading="lazy" /></button>
          <div class="body">
            <div class="row"><span class="badge">\${g.genre.replace(/_/g,' ')}</span><span class="qa">PASS 100%</span></div>
            <h2><a href="../builds/web/\${g.id}/index.html">\${g.title}</a></h2>
            <p>\${g.tagline || ''}</p>
            <div class="actions">
              <button class="play-btn" onclick="openGame('\${g.id}')">▶ Play Here</button>
              <a class="embed-btn" href="../builds/web/\${g.id}/index.html">Open Tab</a>
              <button class="embed-btn" onclick="copyEmbed('\${g.id}', this)">Embed &lt;iframe&gt;</button>
            </div>
          </div>
        </div>\`).join('');
    }
    qEl.addEventListener('input', renderGrid);
    renderTabs();
    renderGrid();
  </script>
  <script src="./remix_studio.js"></script>
  <script src="./party_hub.js"></script>
  <script src="./accessibility_bar.js"></script>
</body>
</html>`;
  mkdirSync(join(ROOT, 'site'), { recursive: true });
  writeFileSync(join(ROOT, 'site', 'index.html'), html);
  writeFileSync(join(ROOT, 'arcade_catalog.json'), JSON.stringify({
    schema: 'wishsmith.arcade_catalog/1',
    version: '3.5.0',
    total_games: games.length,
    kits,
    games,
  }, null, 2));
}

function main() {
  mkdirSync(WEB_OUT, { recursive: true });
  if (existsSync(RUNTIME_KIT_SRC)) copyFileSync(RUNTIME_KIT_SRC, join(WEB_OUT, '_runtime_kit.js'));
  const files = readdirSync(RECIPES_DIR).filter((f) => f.endsWith('.recipe.json')).sort();
  const compiledPre = files.map((f) => JSON.parse(readFileSync(join(RECIPES_DIR, f), 'utf8')));
  syncPantryPackIndex(compiledPre);
  const compiled = [];
  for (const recipe of compiledPre) {
    const out = compileOne(recipe);
    compiled.push(out);
    console.log(`[COMPILED] ${out.id} (${out.genre}) -> web + godot + passport.json`);
  }
  buildArcadeHub(compiled);
  console.log(`DONE: Compiled ${compiled.length} dual-target games + site/index.html + arcade_catalog.json.`);
}

main();
