// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * AST Identifier Aliaser (`foundry/diversify_tr03_tr05_ast_aliases.mjs`)
 * Randomizes canonical `makeDatalogCleanBaseProject()` identifiers across 32 clean-room
 * domain vocabularies (zero third-party brand tokens) while preserving Godot 4.4.1 semantics
 * and Stage 0.5 Datalog/CCD invariants.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { checkThirdPartyBrandTokens } from '../../wishsmith-forge/validators/spdx_gate_19.mjs';

export const CLEANROOM_ALIAS_VOCABULARIES = Object.freeze([
  { domain: 'clockwork_observatory', prefix: 'obs', root: 'ObservatoryStage', spawn: 'DialAnchor', floor: 'BrassDeck', floorShape: 'DeckHull', actor: 'ChronoRunner', barrier: 'GearGate', target: 'SunDialBeacon', trigger: 'ChimePlate', stateOpen: 'UNLATCHED', stateLocked: 'JAMMED_COIL', speedVar: 'tangential_rate', gravVar: 'plummet_rate', gravScaleVar: 'load_factor', fsmVar: 'escapement_mode', scoreVar: 'chimes', stepVar: 'arc_dx', plateVar: 'chime_engaged', plateHandler: '_on_chime_plate_triggered', targetHandler: '_on_sundial_beacon_reached' },
  { domain: 'botanical_greenhouse', prefix: 'bot', root: 'ConservatoryRoot', spawn: 'PlanterOrigin', floor: 'TerracottaFloor', floorShape: 'TerracottaShape', actor: 'GardenerBot', barrier: 'TrellisDoor', target: 'PollenBloom', trigger: 'DripTile', stateOpen: 'BLOOMING', stateLocked: 'DORMANT_SEAL', speedVar: 'amble_velocity', gravVar: 'dew_drop_g', gravScaleVar: 'canopy_weight', fsmVar: 'trellis_latch', scoreVar: 'petals', stepVar: 'stride_x', plateVar: 'drip_active', plateHandler: '_on_drip_tile_entered', targetHandler: '_on_pollen_bloom_collected' },
  { domain: 'tidal_lighthouse', prefix: 'tid', root: 'HarborCauseway', spawn: 'BuoyMarker', floor: 'BreakwaterPier', floorShape: 'PierBoxShape', actor: 'KeeperUnit', barrier: 'FloodLock', target: 'PrismLantern', trigger: 'TideSensor', stateOpen: 'CHANNEL_CLEAR', stateLocked: 'SLUICE_SHUT', speedVar: 'wake_speed', gravVar: 'surf_gravity', gravScaleVar: 'anchor_mult', fsmVar: 'floodgate_cmd', scoreVar: 'signals', stepVar: 'SurgeStep', plateVar: 'sensor_wet', plateHandler: '_on_tide_sensor_tripped', targetHandler: '_on_prism_lantern_lit' },
  { domain: 'alpine_funicular', prefix: 'alp', root: 'RidgeStation', spawn: 'TimberPad', floor: 'GraniteLedge', floorShape: 'LedgeCollider', actor: 'ClimberRig', barrier: 'SnowAvalancheBarrier', target: 'SummitCairn', trigger: 'SwitchTrack', stateOpen: 'TRACK_FREE', stateLocked: 'ICE_BLOCKED', speedVar: 'ascent_pace', gravVar: 'cliff_accel', gravScaleVar: 'pack_mass_scale', fsmVar: 'switch_state', scoreVar: 'flags', stepVar: 'climb_dx', plateVar: 'track_thrown', plateHandler: '_on_switch_track_engaged', targetHandler: '_on_summit_cairn_touched' },
  { domain: 'ceramic_kilnworks', prefix: 'klm', root: 'PotteryHall', spawn: 'ClayPedestal', floor: 'BrickHearth', floorShape: 'HearthSlabShape', actor: 'ArtisanGo', barrier: 'KilnShutter', target: 'GlazeVessel', trigger: 'FootTreadle', stateOpen: 'DRAFT_OPEN', stateLocked: 'SEALED_FIRING', speedVar: 'glide_rate', gravVar: 'ash_gravity', gravScaleVar: 'clay_density', fsmVar: 'shutter_flag', scoreVar: 'vessels', stepVar: 'shift_x', plateVar: 'treadle_down', plateHandler: '_on_foot_treadle_pressed', targetHandler: '_on_glaze_vessel_claimed' },
  { domain: 'paper_kites_valley', prefix: 'kit', root: 'WindMeadow', spawn: 'ReedStake', floor: 'PebbleRunway', floorShape: 'RunwayShape', actor: 'KiteFlyer', barrier: 'LatticeScreen', target: 'SilkPinwheel', trigger: 'BreezePad', stateOpen: 'GUST_READY', stateLocked: 'CALM_STALL', speedVar: 'tailwind_spd', gravVar: 'lift_fall_g', gravScaleVar: 'spruce_factor', fsmVar: 'screen_latch', scoreVar: 'ribbons', stepVar: 'gust_dx', plateVar: 'pad_tripped', plateHandler: '_on_breeze_pad_entered', targetHandler: '_on_silk_pinwheel_spun' },
  { domain: 'mineral_cavern', prefix: 'mnr', root: 'GeodeGallery', spawn: 'QuartzPeg', floor: 'BasaltBridge', floorShape: 'BasaltShape', actor: 'SurveyProbe', barrier: 'SlateBulkhead', target: 'AmberCluster', trigger: 'EchoSwitch', stateOpen: 'TUNNEL_PASS', stateLocked: 'SHUTTER_FAST', speedVar: 'rail_speed', gravVar: 'cavern_g', gravScaleVar: 'ore_factor', fsmVar: 'bulkhead_goal', scoreVar: 'samples', stepVar: 'roll_dx', plateVar: 'echo_heard', plateHandler: '_on_echo_switch_hit', targetHandler: '_on_amber_cluster_scanned' },
  { domain: 'bakery_conveyor', prefix: 'bak', root: 'PastryKitchen', spawn: 'FlourMat', floor: 'MapleCounter', floorShape: 'CounterShape', actor: 'DoughCart', barrier: 'OvenHood', target: 'GoldenLoaf', trigger: 'ScaleSensor', stateOpen: 'CONVEYOR_GO', stateLocked: 'TIMER_HOLD', speedVar: 'belt_speed', gravVar: 'crumb_g', gravScaleVar: 'batter_ratio', fsmVar: 'hood_target', scoreVar: 'loaves', stepVar: 'belt_dx', plateVar: 'scale_weighted', plateHandler: '_on_scale_sensor_triggered', targetHandler: '_on_golden_loaf_packed' },
  { domain: 'lantern_canal', prefix: 'lan', root: 'CanalDockyard', spawn: 'PilingPost', floor: 'FlagstoneWharf', floorShape: 'WharfShape', actor: 'SkiffCourier', barrier: 'SwingSpan', target: 'PaperBeacon', trigger: 'MooringRing', stateOpen: 'SPAN_RAISED', stateLocked: 'CHAIN_FAST', speedVar: 'oar_velocity', gravVar: 'tide_down_g', gravScaleVar: 'ballast_coef', fsmVar: 'bridge_order', scoreVar: 'pearls', stepVar: 'drift_step', plateVar: 'ring_hooked', plateHandler: '_on_mooring_ring_entered', targetHandler: '_on_paper_beacon_docked' },
  { domain: 'weather_vane_tower', prefix: 'wth', root: 'BarometerDeck', spawn: 'CompassPin', floor: 'CopperCatwalk', floorShape: 'CatwalkShape', actor: 'GaleScout', barrier: 'SlatLouver', target: 'AnemometerOrb', trigger: 'RainCatcher', stateOpen: 'VANE_ALIGNED', stateLocked: 'STORM_PINNED', speedVar: 'squall_rate', gravVar: 'baro_gravity', gravScaleVar: 'brass_mult', fsmVar: 'louver_mode', scoreVar: 'readings', stepVar: 'sweep_dx', plateVar: 'rain_filled', plateHandler: '_on_rain_catcher_stepped', targetHandler: '_on_anemometer_orb_read' },
  { domain: 'solar_heliostat', prefix: 'sol', root: 'MirrorArray', spawn: 'PylonBase', floor: 'SandstonePad', floorShape: 'SandstoneBox', actor: 'TrackerRover', barrier: 'FilterBaffle', target: 'SolarCollector', trigger: 'FluxTrigger', stateOpen: 'BEAM_PATH', stateLocked: 'SHADE_LOCKED', speedVar: 'rover_pace', gravVar: 'dune_g', gravScaleVar: 'frame_mult', fsmVar: 'baffle_target', scoreVar: 'joules', stepVar: 'track_dx', plateVar: 'flux_armed', plateHandler: '_on_flux_trigger_entered', targetHandler: '_on_solar_collector_charged' },
  { domain: 'bookbinder_atelier', prefix: 'lib', root: 'FolioPressFloor', spawn: 'SpineJig', floor: 'OakBenchSlab', floorShape: 'BenchBoxShape', actor: 'QuillAutomaton', barrier: 'FolioClamp', target: 'WaxMedallion', trigger: 'RollerPlate', stateOpen: 'PRESS_LIFTED', stateLocked: 'CLAMP_SEIZED', speedVar: 'carriage_spd', gravVar: 'drop_weight_g', gravScaleVar: 'ink_ratio', fsmVar: 'clamp_target', scoreVar: 'folios', stepVar: 'pass_dx', plateVar: 'roller_tripped', plateHandler: '_on_roller_plate_entered', targetHandler: '_on_wax_medallion_stamped' },
  { domain: 'paleo_excavation', prefix: 'pal', root: 'StrataBasin', spawn: 'SurveyStake', floor: 'SiltstoneShelf', floorShape: 'ShelfBoxShape', actor: 'FossilRover', barrier: 'CoreTimberGate', target: 'TrilobiteSlab', trigger: 'SonicTile', stateOpen: 'GRID_CLEAR', stateLocked: 'SHORING_SHUT', speedVar: 'tread_speed', gravVar: 'sediment_g', gravScaleVar: 'chassis_mult', fsmVar: 'shoring_state', scoreVar: 'fossils', stepVar: 'scan_dx', plateVar: 'sonic_pinged', plateHandler: '_on_sonic_tile_stepped', targetHandler: '_on_trilobite_slab_logged' },
  { domain: 'rail_turntable', prefix: 'rly', root: 'RoundhouseYard', spawn: 'BufferStop', floor: 'SleeperDeck', floorShape: 'SleeperShape', actor: 'ShunterLoco', barrier: 'SignalGantry', target: 'LanternCar', trigger: 'TrackTrip', stateOpen: 'LINE_GREEN', stateLocked: 'STOP_ASPECT', speedVar: 'throttle_spd', gravVar: 'slope_g', gravScaleVar: 'axle_weight', fsmVar: 'signal_target', scoreVar: 'cars', stepVar: 'rail_step', plateVar: 'trip_cleared', plateHandler: '_on_track_trip_entered', targetHandler: '_on_lantern_car_coupled' },
  { domain: 'prism_optics_bench', prefix: 'opt', root: 'SpectraTable', spawn: 'EmitterPin', floor: 'GraphiteRail', floorShape: 'GraphiteShape', actor: 'LensCarriage', barrier: 'IrisDiaphragm', target: 'SpectralJewel', trigger: 'PhotodiodePad', stateOpen: 'IRIS_WIDE', stateLocked: 'SHUTTER_ZERO', speedVar: 'slide_rate', gravVar: 'bench_g', gravScaleVar: 'glass_factor', fsmVar: 'iris_target', scoreVar: 'lux_pts', stepVar: 'beam_dx', plateVar: 'diode_lit', plateHandler: '_on_photodiode_pad_hit', targetHandler: '_on_spectral_jewel_focused' },
  { domain: 'acoustic_organ_loft', prefix: 'aco', root: 'CarillonLoft', spawn: 'TuningFork', floor: 'SpruceSoundboard', floorShape: 'SpruceBoxShape', actor: 'MalletGlider', barrier: 'DamperFelt', target: 'ChimeBell', trigger: 'PedalReed', stateOpen: 'VALVE_UNSEALED', stateLocked: 'FELT_MUTED', speedVar: 'tempo_speed', gravVar: 'loft_g', gravScaleVar: 'bronze_scale', fsmVar: 'damper_target', scoreVar: 'notes', stepVar: 'bar_dx', plateVar: 'reed_voiced', plateHandler: '_on_pedal_reed_stepped', targetHandler: '_on_chime_bell_rung' },
  { domain: 'terrarium_moss_bridge', prefix: 'mos', root: 'FernTerrarium', spawn: 'PebbleOrigin', floor: 'LoamCauseway', floorShape: 'LoamBoxShape', actor: 'BeetleWalker', barrier: 'BarkPortcullis', target: 'DewPearl', trigger: 'SporeMat', stateOpen: 'PORTAL_MOIST', stateLocked: 'BARK_WEDGED', speedVar: 'scuttle_spd', gravVar: 'mist_fall_g', gravScaleVar: 'shell_factor', fsmVar: 'bark_target', scoreVar: 'droplets', stepVar: 'scuttle_dx', plateVar: 'spore_touched', plateHandler: '_on_spore_mat_entered', targetHandler: '_on_dew_pearl_sipped' },
  { domain: 'hydro_mill_sluice', prefix: 'hyd', root: 'MillraceFlume', spawn: 'WeirPost', floor: 'CedarFlume', floorShape: 'CedarBoxShape', actor: 'PaddleFloat', barrier: 'MillWicket', target: 'FlourSackGoal', trigger: 'FloatLatch', stateOpen: 'FLOW_BYPASS', stateLocked: 'WICKET_STUCK', speedVar: 'current_rate', gravVar: 'spillway_g', gravScaleVar: 'wheel_inertia', fsmVar: 'wicket_target', scoreVar: 'bushels', stepVar: 'flow_dx', plateVar: 'latch_buoyed', plateHandler: '_on_float_latch_tripped', targetHandler: '_on_flour_sack_delivered' },
  { domain: 'origami_paper_court', prefix: 'ori', root: 'FoldingCourt', spawn: 'CreaseMark', floor: 'BambooMatDeck', floorShape: 'BambooBoxShape', actor: 'CraneGlider', barrier: 'ScreenPartition', target: 'GoldLeafStar', trigger: 'FoldPad', stateOpen: 'UNFOLDED', stateLocked: 'PINNED_FOLD', speedVar: 'glide_pace', gravVar: 'paper_g', gravScaleVar: 'fold_mass', fsmVar: 'partition_mode', scoreVar: 'cranes', stepVar: 'wing_dx', plateVar: 'fold_activated', plateHandler: '_on_fold_pad_entered', targetHandler: '_on_gold_leaf_collected' },
  { domain: 'apiculture_meadow', prefix: 'api', root: 'CloverApiary', spawn: 'HiveStand', floor: 'MeadowPlank', floorShape: 'PlankCollider', actor: 'HoneyDrone', barrier: 'CombGate', target: 'NectarCrown', trigger: 'PollenStep', stateOpen: 'HIVE_OPEN', stateLocked: 'WAX_SEALED', speedVar: 'buzz_speed', gravVar: 'meadow_g', gravScaleVar: 'wing_load', fsmVar: 'comb_target', scoreVar: 'nectar', stepVar: 'flight_dx', plateVar: 'step_dusted', plateHandler: '_on_pollen_step_entered', targetHandler: '_on_nectar_crown_claimed' },
  { domain: 'timber_drawbridge', prefix: 'tmb', root: 'MoatCourtyard', spawn: 'WinchPeg', floor: 'AshTimberDeck', floorShape: 'AshBoxShape', actor: 'CartScout', barrier: 'ChainPort', target: 'CharterBanner', trigger: 'WeightSill', stateOpen: 'DRAW_DOWN', stateLocked: 'CHAIN_LOCKED', speedVar: 'axle_speed', gravVar: 'moat_g', gravScaleVar: 'cart_factor', fsmVar: 'chain_target', scoreVar: 'scrolls', stepVar: 'cart_dx', plateVar: 'sill_pressed', plateHandler: '_on_weight_sill_entered', targetHandler: '_on_charter_banner_reached' },
  { domain: 'glass_marbles_run', prefix: 'mar', root: 'ChutePavilion', spawn: 'FunnelTop', floor: 'LarchTrackSlab', floorShape: 'LarchBoxShape', actor: 'AgateMarble', barrier: 'FlipSwitchArm', target: 'EmeraldCup', trigger: 'BrassTripper', stateOpen: 'CHUTE_ALIGNED', stateLocked: 'DIVERT_HALT', speedVar: 'roll_speed', gravVar: 'ramp_g', gravScaleVar: 'agate_scale', fsmVar: 'flip_target', scoreVar: 'points', stepVar: 'roll_step', plateVar: 'tripper_flipped', plateHandler: '_on_brass_tripper_hit', targetHandler: '_on_emerald_cup_scored' },
  { domain: 'textile_loom_walk', prefix: 'tex', root: 'ShuttleGallery', spawn: 'BobbinPin', floor: 'LinenBeamFloor', floorShape: 'BeamBoxShape', actor: 'ShuttleRunner', barrier: 'ReedCombGate', target: 'IndigoSpool', trigger: 'TreadBar', stateOpen: 'SHED_LIFTED', stateLocked: 'WARP_TANGLED', speedVar: 'shuttle_spd', gravVar: 'loom_g', gravScaleVar: 'bobbin_mass', fsmVar: 'reed_target', scoreVar: 'spools', stepVar: 'weave_dx', plateVar: 'tread_shifted', plateHandler: '_on_tread_bar_entered', targetHandler: '_on_indigo_spool_wound' },
  { domain: 'compass_astrolabe', prefix: 'ast', root: 'MeridianCourt', spawn: 'GnomonPin', floor: 'SlateRingSlab', floorShape: 'SlateBoxShape', actor: 'DialPointer', barrier: 'ZenithArc', target: 'PolarStarGem', trigger: 'NadirPlate', stateOpen: 'ARC_ALIGNED', stateLocked: 'ECLIPSE_STOP', speedVar: 'sweep_speed', gravVar: 'zenith_g', gravScaleVar: 'brass_load', fsmVar: 'arc_target', scoreVar: 'degrees', stepVar: 'deg_dx', plateVar: 'nadir_aligned', plateHandler: '_on_nadir_plate_entered', targetHandler: '_on_polar_star_locked' },
  { domain: 'orchard_cider_press', prefix: 'orc', root: 'CiderArbor', spawn: 'CrateOrigin', floor: 'AppleWoodDeck', floorShape: 'ArborBoxShape', actor: 'HarvestWagon', barrier: 'OrchardSlat', target: 'RussetBasket', trigger: 'ScaleBridge', stateOpen: 'ARBOR_OPEN', stateLocked: 'LATCH_HALT', speedVar: 'wagon_speed', gravVar: 'orchard_g', gravScaleVar: 'crate_mult', fsmVar: 'slat_target', scoreVar: 'baskets', stepVar: 'wagon_dx', plateVar: 'scale_tipped', plateHandler: '_on_scale_bridge_entered', targetHandler: '_on_russet_basket_filled' },
  { domain: 'salt_pan_causeway', prefix: 'slt', root: 'EvaporatorBasin', spawn: 'DikeAnchor', floor: 'CrustWalkway', floorShape: 'CrustBoxShape', actor: 'BrineGlider', barrier: 'TimberBoard', target: 'CrystalPillar', trigger: 'GaugePlate', stateOpen: 'DIKE_PASS', stateLocked: 'WEIR_LOCKED', speedVar: 'skid_speed', gravVar: 'basin_g', gravScaleVar: 'salt_scale', fsmVar: 'weir_target', scoreVar: 'crystals', stepVar: 'skid_dx', plateVar: 'gauge_tripped', plateHandler: '_on_gauge_plate_entered', targetHandler: '_on_crystal_pillar_reached' },
  { domain: 'windmill_grain_loft', prefix: 'wnd', root: 'MillerGallery', spawn: 'HopperOrigin', floor: 'PineJoistFloor', floorShape: 'JoistBoxShape', actor: 'MillerCart', barrier: 'VaneClutch', target: 'WheatBundle', trigger: 'GrainTrip', stateOpen: 'CLUTCH_ENGAGED', stateLocked: 'BRAKE_SET', speedVar: 'sail_speed', gravVar: 'loft_accel', gravScaleVar: 'mill_scale', fsmVar: 'clutch_target', scoreVar: 'sheaves', stepVar: 'sail_dx', plateVar: 'grain_tripped', plateHandler: '_on_grain_trip_entered', targetHandler: '_on_wheat_bundle_stored' },
  { domain: 'coral_lagoon_atoll', prefix: 'cor', root: 'AtollReefDeck', spawn: 'AnchorCoral', floor: 'LimestoneShelf', floorShape: 'ReefBoxShape', actor: 'FinScout', barrier: 'KelpCurtain', target: 'ShellBeacon', trigger: 'BubblePad', stateOpen: 'REEF_OPEN', stateLocked: 'TIDE_BARRED', speedVar: 'swim_speed', gravVar: 'buoy_g', gravScaleVar: 'fin_scale', fsmVar: 'kelp_target', scoreVar: 'shells', stepVar: 'swim_dx', plateVar: 'bubble_stepped', plateHandler: '_on_bubble_pad_entered', targetHandler: '_on_shell_beacon_found' },
  { domain: 'lantern_puppet_booth', prefix: 'pup', root: 'MarionetteStage', spawn: 'CurtainMark', floor: 'WalnutStageDeck', floorShape: 'StageBoxShape', actor: 'RodPuppet', barrier: 'PropFlatWall', target: 'StarFinial', trigger: 'CueBoard', stateOpen: 'CUE_GREEN', stateLocked: 'WING_HELD', speedVar: 'stage_speed', gravVar: 'rig_gravity', gravScaleVar: 'wood_scale', fsmVar: 'prop_target', scoreVar: 'ovations', stepVar: 'cue_dx', plateVar: 'cue_pressed', plateHandler: '_on_cue_board_stepped', targetHandler: '_on_star_finial_touched' },
  { domain: 'brick_masonry_arch', prefix: 'mas', root: 'CloisterArch', spawn: 'PlumbPoint', floor: 'MortarLintel', floorShape: 'LintelShape', actor: 'PlumbBot', barrier: 'ScaffGate', target: 'KeystoneSeal', trigger: 'SquareTile', stateOpen: 'ARCH_KEYED', stateLocked: 'PROP_WEDGED', speedVar: 'trolley_spd', gravVar: 'plumb_g', gravScaleVar: 'stone_scale', fsmVar: 'scaff_target', scoreVar: 'stones', stepVar: 'lintel_dx', plateVar: 'square_checked', plateHandler: '_on_square_tile_entered', targetHandler: '_on_keystone_seal_set' },
  { domain: 'frost_fjord_pier', prefix: 'frj', root: 'FjordCauseway', spawn: 'SpruceMarker', floor: 'RimeTimberPier', floorShape: 'RimeBoxShape', actor: 'SledRunner', barrier: 'IceSpar', target: 'AuroraPrism', trigger: 'SnowPlate', stateOpen: 'ICE_CLEARED', stateLocked: 'FROST_JAM', speedVar: 'runner_spd', gravVar: 'fjord_g', gravScaleVar: 'sled_scale', fsmVar: 'spar_target', scoreVar: 'shards', stepVar: 'sled_dx', plateVar: 'snow_packed', plateHandler: '_on_snow_plate_entered', targetHandler: '_on_aurora_prism_taken' },
  { domain: 'foundry_forge_bridge', prefix: 'fnd', root: 'SmelterWalk', spawn: 'IngotZero', floor: 'CastIronDeck', floorShape: 'IronBoxShape', actor: 'CrucibleCart', barrier: 'TongsBarrier', target: 'BilletMold', trigger: 'BellowsPad', stateOpen: 'POUR_READY', stateLocked: 'SLAG_BLOCKED', speedVar: 'rail_pace', gravVar: 'anvil_g', gravScaleVar: 'iron_scale', fsmVar: 'tongs_target', scoreVar: 'ingots', stepVar: 'pour_dx', plateVar: 'bellows_pumped', plateHandler: '_on_bellows_pad_entered', targetHandler: '_on_billet_mold_cast' },
]);

export function buildAliasTokenMap(vocab) {
  const p = vocab.prefix;
  return [
    ['_on_goal_crystal_body_entered', vocab.targetHandler],
    ['_on_pressure_plate_stepped', vocab.plateHandler],
    ['depends_on_sibling', `${p}_sibling_dep`],
    ['gate_fsm_target', vocab.fsmVar],
    ['gravity_accel', vocab.gravVar],
    ['gravity_scale', vocab.gravScaleVar],
    ['ContraptionGate', vocab.barrier],
    ['BoxShape_floor', `${p}_floor_box_res`],
    ['PressurePlate', vocab.trigger],
    ['spawn_ready_y', `${p}_spawn_y`],
    ['slab_thickness', `${p}_slab_t`],
    ['sector_bridge', `${p}_sec_bridge`],
    ['sector_start', `${p}_sec_start`],
    ['sector_goal', `${p}_sec_goal`],
    ['SpawnAnchor', vocab.spawn],
    ['GoalCrystal', vocab.target],
    ['LOCKED_SINK', vocab.stateLocked],
    ['move_speed', vocab.speedVar],
    ['FloorShape', vocab.floorShape],
    ['FloorSlab', vocab.floor],
    ['1_ctrl', `1_${p}`],
    ['step_x', vocab.stepVar],
    ['stepSim', `${p}StepSim`],
    ['goal_x', `${p}_goal_x`],
    ['gate_x', `${p}_gate_x`],
    ['Player', vocab.actor],
    ['OPEN', vocab.stateOpen],
    ['score', vocab.scoreVar],
    ['Main', vocab.root],
  ];
}

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function applyIdentifierAliasesToText(text, tokenMap) {
  let out = String(text || '');
  // Single-pass alternation regex prevents cascaded replacements across distinct alias vocabularies
  const alternation = tokenMap.map(([src]) => escapeRegExp(src)).join('|');
  const lookup = new Map(tokenMap);
  const rx = new RegExp(`(?<![A-Za-z0-9_])(${alternation})(?![A-Za-z0-9_])`, 'g');
  out = out.replace(rx, (m) => lookup.get(m) ?? m);
  return out;
}

export function aliasFileBundle(files, tokenMap) {
  const out = {};
  for (const [rel, body] of Object.entries(files || {})) {
    out[rel] = applyIdentifierAliasesToText(body, tokenMap);
  }
  return out;
}

export function aliasCounterfactualRow(row, vocabIdx = 0) {
  const vocab = CLEANROOM_ALIAS_VOCABULARIES[((vocabIdx % CLEANROOM_ALIAS_VOCABULARIES.length) + CLEANROOM_ALIAS_VOCABULARIES.length) % CLEANROOM_ALIAS_VOCABULARIES.length];
  const tokenMap = buildAliasTokenMap(vocab);
  const aliased = structuredClone(row);

  aliased.starter_files = aliasFileBundle(row.starter_files, tokenMap);
  aliased.mutated_files = aliasFileBundle(row.mutated_files, tokenMap);
  aliased.chosen_files = aliasFileBundle(row.chosen_files, tokenMap);
  aliased.rejected_files = aliasFileBundle(row.rejected_files, tokenMap);
  aliased.prompt = applyIdentifierAliasesToText(row.prompt, tokenMap);
  if (typeof aliased.kinematic_4d_trace === 'string') {
    aliased.kinematic_4d_trace = applyIdentifierAliasesToText(aliased.kinematic_4d_trace, tokenMap);
  } else if (aliased.kinematic_4d_trace && typeof aliased.kinematic_4d_trace === 'object') {
    aliased.kinematic_4d_trace = JSON.parse(applyIdentifierAliasesToText(JSON.stringify(aliased.kinematic_4d_trace), tokenMap));
  }

  aliased.alias_domain_id = vocab.domain;
  aliased.alias_vocab_count = CLEANROOM_ALIAS_VOCABULARIES.length;
  aliased.pre_alias_row_sha256 = row.row_sha256;
  aliased.row_sha256 = createHash('sha256')
    .update(JSON.stringify({
      op: aliased.mutation_operator,
      domain: vocab.domain,
      chosen: aliased.chosen_files,
      rejected: aliased.rejected_files,
    }))
    .digest('hex');

  return aliased;
}

export function runSelfTest() {
  assert.ok(CLEANROOM_ALIAS_VOCABULARIES.length >= 15 && CLEANROOM_ALIAS_VOCABULARIES.length <= 40);
  const prefixes = new Set(CLEANROOM_ALIAS_VOCABULARIES.map((v) => v.prefix));
  assert.equal(prefixes.size, CLEANROOM_ALIAS_VOCABULARIES.length, 'Duplicate vocabulary prefixes');
  for (const v of CLEANROOM_ALIAS_VOCABULARIES) {
    const chk = checkThirdPartyBrandTokens(Object.values(v).join(' '));
    assert.equal(chk.clean, true, `Brand token detected in ${v.domain}: ${chk.hits.join(', ')}`);
  }
  const sample = {
    row_id: 'test_row',
    mutation_operator: 'OP1_SIGNAL_CONNECT_DROP',
    prompt: 'Repair FloorSlab and PressurePlate gate_fsm_target OPEN -> LOCKED_SINK',
    starter_files: { 'scenes/main.tscn': '[node name="FloorSlab" parent="."]\n[node name="PressurePlate" parent="."]\n[connection signal="body_entered" from="PressurePlate" to="Player" method="_on_pressure_plate_stepped"]', 'scripts/controller.gd': 'var gate_fsm_target: String = "OPEN"\nvar score: int = 0' },
    mutated_files: { 'scenes/main.tscn': '[node name="FloorSlab" parent="."]' },
    chosen_files: { 'scenes/main.tscn': '[node name="FloorSlab" parent="."]', 'scripts/controller.gd': 'var gate_fsm_target: String = "OPEN"\nvar score: int = 0' },
    rejected_files: { 'scenes/main.tscn': '[node name="FloorSlab" parent="."]' },
    kinematic_4d_trace: 'collider=FloorSlab gate=OPEN',
    row_sha256: 'abc',
  };
  const out = aliasCounterfactualRow(sample, 0);
  assert.equal(out.alias_domain_id, 'clockwork_observatory');
  assert.equal(out.chosen_files['scenes/main.tscn'].includes('BrassDeck'), true);
  assert.equal(out.chosen_files['scripts/controller.gd'].includes('escapement_mode'), true);
  assert.equal(out.chosen_files['scenes/main.tscn'].includes('FloorSlab'), false);
  console.log('DIVERSIFY_AST_ALIASES_SELFTEST_OK', JSON.stringify({ vocab_count: CLEANROOM_ALIAS_VOCABULARIES.length }));
}

const isCli = process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isCli && process.argv.includes('--self-test')) {
  runSelfTest();
}
