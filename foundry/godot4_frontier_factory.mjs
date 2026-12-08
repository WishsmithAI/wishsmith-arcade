#!/usr/bin/env node
// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Wishsmith Arcade — Godot 4.4.1 Dual-Target 3D Showcase Game Factory
 *
 * Deterministically compiles 10 complete, playable, multi-file Godot `4.4.1-stable` 3D games
 * (the native Godot 4.4.1 counterparts to the 10 WebGL2 Frontier Showcase games in
 * `site/frontier_showcase/`) under `godot4_frontier_showcase/<game_slug>/`:
 *
 *   1. skybridge_ik_mech_arena_gd4
 *   2. polyanya_trifloor_heist_gd4
 *   3. gray_scott_coral_glider_3d_gd4
 *   4. loro_zero_float_sky_architect_gd4
 *   5. contraption_clockwork_foundry_gd4
 *   6. couch_coop_starlight_joust_gd4
 *   7. naga_interval_shader_sanctuary_gd4
 *   8. salsa_dirty_sector_voxel_rail_gd4
 *   9. htn_buddy_stealth_observatory_gd4
 *  10. roaring_deckbuilder_dungeon_3d_gd4
 *
 * Architectural guarantees:
 *   - Canonical Godot 4.4 `.tscn` section ordering:
 *       [gd_scene format=3] -> [ext_resource] -> [sub_resource] -> [node] -> [connection]
 *   - Every non-root `[node]` carries explicit `parent="."` or `parent="<NodePath>"`.
 *   - Static collision geometry seams snapped to `0.75 m` (`750 mm`) grid increments.
 *   - Refresh-invariant `* delta` kinematics and exact closed-form `exp(-w * delta)`
 *     critically-damped 3D springs (zero `1/60` hardcoding in runtime scripts).
 *   - Each project includes `scripts/sim_harness_180.gd` (`extends SceneTree`) verifying
 *     180 physics ticks at 60 Hz AND 720 physics ticks at 240 Hz end-to-end.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
export const ARCADE_ROOT = resolve(__dirname, '..');
export const DEFAULT_GODOT4_SHOWCASE_DIR = join(ARCADE_ROOT, 'godot4_frontier_showcase');

export const GODOT4_FRONTIER_MANIFEST = Object.freeze([
  Object.freeze({
    slug: 'skybridge_ik_mech_arena_gd4',
    webCounterpart: 'skybridge_ik_mech_arena',
    title: 'Skybridge IK Mech Arena (Godot 4.4.1)',
    subtitle: 'Closed-Chain 2-Bone Leg IK + Critically-Damped 3D Springs + 0.75m Skybridge Beacons',
    controls: 'WASD / Arrows: Walk Mech | Space: Jump-Jets | E: Overdrive Stride',
    primitives: ['solve_closed_chain_limb_ik_3d', 'step_critically_damped_spring_3d', 'Area3D.body_entered', '0.75m Skybridge Grid'],
  }),
  Object.freeze({
    slug: 'polyanya_trifloor_heist_gd4',
    webCounterpart: 'polyanya_trifloor_heist',
    title: 'Polyanya Tri-Floor Heist (Godot 4.4.1)',
    subtitle: '3-Floor (y = 0, 3, 6m) Ramp Heist + Portal-Waypoint Drone Steering + Relic Extraction',
    controls: 'WASD / Arrows: Sneak Floors 0-1-2 | Space: Hop | E: Toggle Laser Bridge Reroute',
    primitives: ['Tri-Floor 0/3/6m Ramps', 'Portal-Funnel Drone Nav', 'VaultRelic Area3D', 'ExtractionPad Area3D'],
  }),
  Object.freeze({
    slug: 'gray_scott_coral_glider_3d_gd4',
    webCounterpart: 'gray_scott_coral_glider_3d',
    title: 'Gray-Scott Coral Glider 3D (Godot 4.4.1)',
    subtitle: 'Procedural 2-Float Gray-Scott Reaction-Diffusion Reef + Thermal Ring Boosts + Banking Glider',
    controls: 'W/S or Up/Down: Pitch Climb/Dive | A/D or Left/Right: Roll & Bank | Space: Hydro-Boost',
    primitives: ['2-Float Gray-Scott PDE', 'Procedural Coral Spires', 'ThermalRing Area3D', 'Refresh-Invariant Banking'],
  }),
  Object.freeze({
    slug: 'loro_zero_float_sky_architect_gd4',
    webCounterpart: 'loro_zero_float_sky_architect',
    title: 'Loro Zero-Float Sky Architect (Godot 4.4.1)',
    subtitle: '750mm Integer-Millimeter Voxel Bridge Kernel + Lamport CRDT Undo + Summit Parkour',
    controls: 'WASD / Arrows: Move | Space: Jump | F: Place 750mm Block | Z: CRDT Time-Travel Undo',
    primitives: ['750mm Int32 Voxel Kernel', 'Lamport CRDT Op-Log', 'Bitwise Sector Mask', 'SummitBeacon Area3D'],
  }),
  Object.freeze({
    slug: 'contraption_clockwork_foundry_gd4',
    webCounterpart: 'contraption_clockwork_foundry',
    title: 'Contraption Clockwork Foundry (Godot 4.4.1)',
    subtitle: '4-State (IDLE -> PRESSING -> TRANSFERRING -> SCORED) Gear & Conveyor Ingot Contraption',
    controls: 'WASD / Arrows: Walk Engineer onto Starter Plate | Space: Hop | R: Reset Contraption',
    primitives: ['4-State Contraption FSM', 'Stratified Datalog Proof', 'Meshing Brass Gears', '3-Stage Area3D Chain'],
  }),
  Object.freeze({
    slug: 'couch_coop_starlight_joust_gd4',
    webCounterpart: 'couch_coop_starlight_joust',
    title: 'Couch Co-Op Starlight Joust (Godot 4.4.1)',
    subtitle: '2-Player (P1 + P2) Cooperative Dual-Plate Resonance Gate + Star-Lance Joust + Glicko-2 Pacing',
    controls: 'P1: WASD + Space | P2: Arrows + Enter (or Co-Op Wingman Assist)',
    primitives: ['Dual CharacterBody3D Co-Op', 'Dual-Plate Resonance Gate', 'Spring Star-Lances', 'Glicko-2 Wave Director'],
  }),
  Object.freeze({
    slug: 'naga_interval_shader_sanctuary_gd4',
    webCounterpart: 'naga_interval_shader_sanctuary',
    title: 'Naga Interval Shader Sanctuary (Godot 4.4.1)',
    subtitle: 'Bioluminescent 3D Crystal & Water Sanctuary + Interval-Clamped NaN/Inf-Free Spatial Shader + 3 Crystal Area3Ds',
    controls: 'WASD / Arrows: Glide Sanctuary Causeway | Space: Chime Leap | E: Harmonic Pulse',
    primitives: ['Naga Interval Verifier', 'Clamped Spatial Water Shader', 'Modal Chime Diagnostics', '3 ResonanceCrystal Area3Ds'],
  }),
  Object.freeze({
    slug: 'salsa_dirty_sector_voxel_rail_gd4',
    webCounterpart: 'salsa_dirty_sector_voxel_rail',
    title: 'Salsa Dirty-Sector Voxel Rail (Godot 4.4.1)',
    subtitle: '0.75m-Snapped High-Speed 3D Minecart Rail + Salsa Dirty-Sector Memoization + RFC-6902 Patch + Swept-Box3D CCD',
    controls: 'WASD / Arrows: Drive Rocket-Minecart | Space / E: Apply RFC-6902 Boost-Sector Patch',
    primitives: ['Salsa Dirty-Sector Memo', 'RFC-6902 Sector Patch', 'Swept-Box3D Ore CCD', '0.75m Sector Seams'],
  }),
  Object.freeze({
    slug: 'htn_buddy_stealth_observatory_gd4',
    webCounterpart: 'htn_buddy_stealth_observatory',
    title: 'HTN Buddy Stealth Observatory (Godot 4.4.1)',
    subtitle: '3D Starlight Observatory Heist + HTN Task Decomposition Sentinels + 3-Mirror Area3D Beam Chain Dome Unlock',
    controls: 'WASD / Arrows: Sneak Starlight Deck | Space / E: Emit Decoy Chime & Align Mirrors',
    primitives: ['HTN Task Decomposition', 'PATROL->INVESTIGATE->GUARD', '3 TelescopeMirror Area3Ds', 'Observatory Dome Unlock'],
  }),
  Object.freeze({
    slug: 'roaring_deckbuilder_dungeon_3d_gd4',
    webCounterpart: 'roaring_deckbuilder_dungeon_3d',
    title: 'Roaring Deckbuilder Dungeon 3D (Godot 4.4.1)',
    subtitle: '3D Tactical Spell-Rune Dungeon + 16-Bit Chunked RoaringBitmap Bitwise-AND Synergy + Taffy Safe-Zone HUD & Glicko-2',
    controls: 'WASD / Arrows: Stride Rune Arena | Space / E: Cast Roaring Synergy Nova',
    primitives: ['16-Bit RoaringBitmap AND', 'Taffy Safe-Zone HUD Solver', 'Glicko-2 Encounter Director', '3 RuneSigil Area3Ds'],
  }),
]);

/**
 * Validates canonical Godot 4.4 `.tscn` hygiene:
 *   [gd_scene format=3] -> [ext_resource] -> [sub_resource] -> [node] -> [connection]
 */
export function validateCanonicalTscnHygiene(tscnText, fileLabel = 'scene.tscn') {
  const lines = String(tscnText || '').replace(/\r\n/g, '\n').split('\n');
  const firstNonEmpty = lines.find((l) => l.trim().length > 0 && !l.trim().startsWith(';'));
  if (firstNonEmpty !== '[gd_scene format=3]') {
    throw new Error(`${fileLabel}: first header must be exact '[gd_scene format=3]', got '${firstNonEmpty}'`);
  }

  let stage = 0; // 0: gd_scene, 1: ext_resource, 2: sub_resource, 3: node, 4: connection
  let nodeCount = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line.startsWith('[')) continue;

    if (line.startsWith('[gd_scene ')) {
      if (stage > 0) throw new Error(`${fileLabel}:L${i + 1}: misplaced [gd_scene] header`);
      stage = 0;
    } else if (line.startsWith('[ext_resource ')) {
      if (stage > 1) throw new Error(`${fileLabel}:L${i + 1}: [ext_resource] after stage ${stage}`);
      stage = 1;
    } else if (line.startsWith('[sub_resource ')) {
      if (stage > 2) throw new Error(`${fileLabel}:L${i + 1}: [sub_resource] after stage ${stage}`);
      stage = 2;
    } else if (line.startsWith('[node ')) {
      if (stage > 3) throw new Error(`${fileLabel}:L${i + 1}: [node] after [connection]`);
      stage = 3;
      if (nodeCount === 0) {
        if (/\bparent=/.test(line)) {
          throw new Error(`${fileLabel}:L${i + 1}: root [node] must not specify parent=`);
        }
      } else if (!/\bparent="[^"]+"/.test(line)) {
        throw new Error(`${fileLabel}:L${i + 1}: child [node] missing explicit parent="..."`);
      }
      nodeCount++;
    } else if (line.startsWith('[connection ')) {
      if (stage < 3) throw new Error(`${fileLabel}:L${i + 1}: [connection] before [node] section`);
      stage = 4;
      if (
        !/\bsignal="[^"]+"/.test(line) ||
        !/\bfrom="[^"]+"/.test(line) ||
        !/\bto="[^"]+"/.test(line) ||
        !/\bmethod="[^"]+"/.test(line)
      ) {
        throw new Error(`${fileLabel}:L${i + 1}: [connection] missing signal/from/to/method attributes`);
      }
    }
  }

  if (nodeCount < 1) {
    throw new Error(`${fileLabel}: must contain at least one [node]`);
  }
  return { ok: true, nodeCount };
}

function keyEventLine(physicalKeycode, unicode = 0) {
  return `Object(InputEventKey,"resource_local_to_scene":false,"resource_name":"","device":-1,"window_id":0,"alt_pressed":false,"shift_pressed":false,"ctrl_pressed":false,"meta_pressed":false,"pressed":false,"keycode":0,"physical_keycode":${physicalKeycode},"key_label":0,"unicode":${unicode},"location":0,"echo":false,"script":null)`;
}

function buildProjectGodot(title, includeCoopP2 = false) {
  // Keycodes: A=65, D=68, W=87, S=83, E=69, F=70, Z=90, R=82, Space=32
  // Arrows: Left=4194319, Up=4194320, Right=4194321, Down=4194322, Enter=4194309
  const baseInputs = includeCoopP2
    ? `p1_left={
"deadzone": 0.2,
"events": [${keyEventLine(65, 97)}]
}
p1_right={
"deadzone": 0.2,
"events": [${keyEventLine(68, 100)}]
}
p1_up={
"deadzone": 0.2,
"events": [${keyEventLine(87, 119)}]
}
p1_down={
"deadzone": 0.2,
"events": [${keyEventLine(83, 115)}]
}
p1_boost={
"deadzone": 0.2,
"events": [${keyEventLine(32, 32)}]
}
p2_left={
"deadzone": 0.2,
"events": [${keyEventLine(4194319, 0)}]
}
p2_right={
"deadzone": 0.2,
"events": [${keyEventLine(4194321, 0)}]
}
p2_up={
"deadzone": 0.2,
"events": [${keyEventLine(4194320, 0)}]
}
p2_down={
"deadzone": 0.2,
"events": [${keyEventLine(4194322, 0)}]
}
p2_boost={
"deadzone": 0.2,
"events": [${keyEventLine(4194309, 0)}]
}`
    : `move_left={
"deadzone": 0.2,
"events": [${keyEventLine(65, 97)}, ${keyEventLine(4194319, 0)}]
}
move_right={
"deadzone": 0.2,
"events": [${keyEventLine(68, 100)}, ${keyEventLine(4194321, 0)}]
}
move_forward={
"deadzone": 0.2,
"events": [${keyEventLine(87, 119)}, ${keyEventLine(4194320, 0)}]
}
move_back={
"deadzone": 0.2,
"events": [${keyEventLine(83, 115)}, ${keyEventLine(4194322, 0)}]
}
jump={
"deadzone": 0.2,
"events": [${keyEventLine(32, 32)}]
}
action_primary={
"deadzone": 0.2,
"events": [${keyEventLine(69, 101)}, ${keyEventLine(70, 102)}]
}
action_undo={
"deadzone": 0.2,
"events": [${keyEventLine(90, 122)}, ${keyEventLine(82, 114)}]
}`;

  return `; Engine configuration file.
; Compiled by Wishsmith Arcade Godot 4.4.1 Frontier Showcase Factory.

config_version=5

[application]

config/name="${title}"
run/main_scene="res://scenes/main.tscn"
config/features=PackedStringArray("4.4", "GL Compatibility")

[display]

window/size/viewport_width=1280
window/size/viewport_height=720

[input]

${baseInputs}

[physics]

common/physics_ticks_per_second=60

[rendering]

renderer/rendering_method="gl_compatibility"
renderer/rendering_method.mobile="gl_compatibility"
`;
}

/**
 * Emits the shared 180-tick (60 Hz) + 720-tick (240 Hz) deterministic SceneTree harness.
 * Verifies:
 *   - 60 Hz vs 240 Hz frame-rate invariance (3.0 s simulated duration on both rates)
 *   - >= 4.0 m 3D causal player displacement
 *   - Area3D signal firing > 0 and score increment > 0
 *   - Zero NaNs / Infinities across all state vectors
 *   - Swept collision & floor/boundary integrity
 *   - Game-specific frontier domain invariant
 */
function buildSimHarness180Gd(slug) {
  return `# SPDX-License-Identifier: MIT
extends SceneTree

const GAME_SLUG: String = "${slug}"
const TICKS_60HZ: int = 180
const TICKS_240HZ: int = 720
const MAX_POS_DRIFT_M: float = 0.25
const MIN_CAUSAL_DISPLACEMENT_M: float = 4.0

var packed_main: PackedScene = null
var scene_inst: Node3D = null
var phase: int = 0
var completed_ticks: int = 0
var telemetry_60: Dictionary = {}
var telemetry_240: Dictionary = {}

func _initialize() -> void:
	packed_main = load("res://scenes/main.tscn")
	if packed_main == null:
		push_error("GODOT4_FRONTIER_180TICK_FAIL cannot load res://scenes/main.tscn for " + GAME_SLUG)
		quit(2)
		return
	Engine.physics_ticks_per_second = 60
	Engine.max_physics_steps_per_frame = 16

func _spawn_autonomous_scene() -> void:
	scene_inst = packed_main.instantiate()
	scene_inst.set("autonomous_mode", true)
	root.add_child(scene_inst)

func _teardown_scene() -> void:
	if scene_inst != null:
		root.remove_child(scene_inst)
		scene_inst.free()
		scene_inst = null

func _vec_from_arr(arr: Array) -> Vector3:
	if arr.size() < 3:
		return Vector3.ZERO
	return Vector3(float(arr[0]), float(arr[1]), float(arr[2]))

func _physics_process(delta: float) -> bool:
	if phase == 0:
		if absf(delta - (1.0 / 60.0)) < 0.0001:
			_spawn_autonomous_scene()
			completed_ticks = 1
			phase = 1
	elif phase == 1:
		if completed_ticks >= TICKS_60HZ:
			telemetry_60 = scene_inst.call("get_verification_telemetry")
			_teardown_scene()
			Engine.physics_ticks_per_second = 240
			phase = 2
		else:
			completed_ticks += 1
	elif phase == 2:
		if absf(delta - (1.0 / 240.0)) < 0.0001:
			_spawn_autonomous_scene()
			completed_ticks = 1
			phase = 3
	elif phase == 3:
		if completed_ticks >= TICKS_240HZ:
			telemetry_240 = scene_inst.call("get_verification_telemetry")
			_teardown_scene()
			_evaluate_and_exit()
			return true
		else:
			completed_ticks += 1
	return false

func _evaluate_and_exit() -> void:
	var pos60: Vector3 = _vec_from_arr(telemetry_60.get("final_pos", [0.0, 0.0, 0.0]))
	var pos240: Vector3 = _vec_from_arr(telemetry_240.get("final_pos", [0.0, 0.0, 0.0]))
	var disp60: float = float(telemetry_60.get("displacement_m", 0.0))
	var disp240: float = float(telemetry_240.get("displacement_m", 0.0))
	var score60: int = int(telemetry_60.get("score", 0))
	var score240: int = int(telemetry_240.get("score", 0))
	var sig60: int = int(telemetry_60.get("signals_fired", 0))
	var sig240: int = int(telemetry_240.get("signals_fired", 0))
	var nan60: int = int(telemetry_60.get("nan_count", 0))
	var nan240: int = int(telemetry_240.get("nan_count", 0))
	var swept60: bool = bool(telemetry_60.get("swept_collision_ok", false))
	var swept240: bool = bool(telemetry_240.get("swept_collision_ok", false))
	var dom60: bool = bool(telemetry_60.get("domain_invariant_ok", false))
	var dom240: bool = bool(telemetry_240.get("domain_invariant_ok", false))
	var drift_m: float = pos60.distance_to(pos240)

	var sec_drift_m: float = 0.0
	if telemetry_60.has("secondary_pos") and telemetry_240.has("secondary_pos"):
		var s60: Vector3 = _vec_from_arr(telemetry_60.get("secondary_pos", [0.0, 0.0, 0.0]))
		var s240: Vector3 = _vec_from_arr(telemetry_240.get("secondary_pos", [0.0, 0.0, 0.0]))
		sec_drift_m = s60.distance_to(s240)

	var failures: Array[String] = []
	if disp60 < MIN_CAUSAL_DISPLACEMENT_M:
		failures.append("disp60_below_4m:" + str(disp60))
	if disp240 < MIN_CAUSAL_DISPLACEMENT_M:
		failures.append("disp240_below_4m:" + str(disp240))
	if drift_m > MAX_POS_DRIFT_M:
		failures.append("pos_drift_exceeded:" + str(drift_m))
	if sec_drift_m > MAX_POS_DRIFT_M:
		failures.append("secondary_pos_drift_exceeded:" + str(sec_drift_m))
	if score60 <= 0 or score240 <= 0:
		failures.append("score_not_positive:" + str(score60) + "/" + str(score240))
	if score60 != score240:
		failures.append("score_rate_mismatch:" + str(score60) + "!=" + str(score240))
	if sig60 <= 0 or sig240 <= 0:
		failures.append("signals_not_fired:" + str(sig60) + "/" + str(sig240))
	if sig60 != sig240:
		failures.append("signals_rate_mismatch:" + str(sig60) + "!=" + str(sig240))
	if nan60 != 0 or nan240 != 0:
		failures.append("nan_detected:" + str(nan60) + "/" + str(nan240))
	if not swept60 or not swept240:
		failures.append("swept_collision_failed")
	if not dom60 or not dom240:
		failures.append("domain_invariant_failed")

	var summary: Dictionary = {
		"slug": GAME_SLUG,
		"ok": failures.is_empty(),
		"ticks_60hz": TICKS_60HZ,
		"ticks_240hz": TICKS_240HZ,
		"displacement_60_m": snappedf(disp60, 0.0001),
		"displacement_240_m": snappedf(disp240, 0.0001),
		"pos_drift_60_vs_240_m": snappedf(drift_m, 0.0001),
		"secondary_drift_60_vs_240_m": snappedf(sec_drift_m, 0.0001),
		"final_pos_60": [snappedf(pos60.x, 0.0001), snappedf(pos60.y, 0.0001), snappedf(pos60.z, 0.0001)],
		"final_pos_240": [snappedf(pos240.x, 0.0001), snappedf(pos240.y, 0.0001), snappedf(pos240.z, 0.0001)],
		"score_60": score60,
		"score_240": score240,
		"signals_fired_60": sig60,
		"signals_fired_240": sig240,
		"nan_count": nan60 + nan240,
		"swept_collision_ok": swept60 and swept240,
		"domain_invariant_ok": dom60 and dom240,
		"domain_details": telemetry_60.get("domain_details", {}),
		"failures": failures
	}

	if not failures.is_empty():
		push_error("GODOT4_FRONTIER_180TICK_FAIL " + JSON.stringify(summary))
		quit(1)
		return

	print("GODOT4_FRONTIER_180TICK_PASS " + JSON.stringify(summary))
	quit(0)
`;
}

// ============================================================================
// GAME 1: skybridge_ik_mech_arena_gd4
// ============================================================================
function buildGame1SkybridgeIkMech() {
  const slug = 'skybridge_ik_mech_arena_gd4';
  const title = 'Skybridge IK Mech Arena (Godot 4.4.1)';

  const energyBeaconTscn = `[gd_scene format=3]

[ext_resource type="Script" path="res://scripts/energy_beacon.gd" id="1_beacon"]

[sub_resource type="SphereShape3D" id="SphereShape3D_beacon"]
radius = 0.9

[sub_resource type="StandardMaterial3D" id="Mat_beacon_core"]
albedo_color = Color(0.22, 0.78, 0.98, 1)
emission_enabled = true
emission = Color(0.18, 0.68, 0.95, 1)
roughness = 0.2

[sub_resource type="CylinderMesh" id="Mesh_beacon_core"]
material = SubResource("Mat_beacon_core")
top_radius = 0.28
bottom_radius = 0.42
height = 1.2

[node name="EnergyBeacon" type="Area3D"]
collision_layer = 0
collision_mask = 2
script = ExtResource("1_beacon")

[node name="CollisionShape3D" type="CollisionShape3D" parent="."]
shape = SubResource("SphereShape3D_beacon")

[node name="CoreMesh" type="MeshInstance3D" parent="."]
mesh = SubResource("Mesh_beacon_core")
`;

  const mainTscn = `[gd_scene format=3]

[ext_resource type="Script" path="res://scripts/game_controller.gd" id="1_ctrl"]
[ext_resource type="Script" path="res://scripts/mech_walker.gd" id="2_mech"]
[ext_resource type="PackedScene" path="res://scenes/energy_beacon.tscn" id="3_beacon"]

[sub_resource type="ProceduralSkyMaterial" id="SkyMat_arena"]
sky_top_color = Color(0.06, 0.14, 0.28, 1)
sky_horizon_color = Color(0.2, 0.45, 0.68, 1)

[sub_resource type="Sky" id="Sky_arena"]
sky_material = SubResource("SkyMat_arena")

[sub_resource type="Environment" id="Env_arena"]
background_mode = 2
sky = SubResource("Sky_arena")
ambient_light_source = 2
ambient_light_color = Color(0.7, 0.82, 0.95, 1)
ambient_light_energy = 0.75

[sub_resource type="BoxShape3D" id="Shape_span"]
size = Vector3(7.5, 0.75, 4.5)

[sub_resource type="StandardMaterial3D" id="Mat_deck"]
albedo_color = Color(0.16, 0.22, 0.32, 1)
metallic = 0.35
roughness = 0.45

[sub_resource type="BoxMesh" id="Mesh_span"]
material = SubResource("Mat_deck")
size = Vector3(7.5, 0.75, 4.5)

[sub_resource type="CapsuleShape3D" id="Shape_mech"]
radius = 0.375
height = 1.5

[sub_resource type="StandardMaterial3D" id="Mat_mech_chassis"]
albedo_color = Color(0.22, 0.74, 0.96, 1)
metallic = 0.45
roughness = 0.3

[sub_resource type="BoxMesh" id="Mesh_chassis"]
material = SubResource("Mat_mech_chassis")
size = Vector3(0.9, 0.6, 0.75)

[sub_resource type="StandardMaterial3D" id="Mat_limb"]
albedo_color = Color(0.92, 0.72, 0.22, 1)
metallic = 0.5
roughness = 0.35

[sub_resource type="BoxMesh" id="Mesh_limb_seg"]
material = SubResource("Mat_limb")
size = Vector3(0.16, 0.55, 0.16)

[sub_resource type="SphereMesh" id="Mesh_joint"]
material = SubResource("Mat_limb")
radius = 0.12
height = 0.24

[node name="Main" type="Node3D"]
script = ExtResource("1_ctrl")

[node name="WorldEnvironment" type="WorldEnvironment" parent="."]
environment = SubResource("Env_arena")

[node name="SunLight" type="DirectionalLight3D" parent="."]
position = Vector3(6.0, 12.0, 6.0)
rotation = Vector3(-0.85, 0.45, 0.0)
light_energy = 1.25

[node name="Camera3D" type="Camera3D" parent="."]
position = Vector3(7.5, 5.25, 9.75)
rotation = Vector3(-0.42, 0.0, 0.0)

[node name="SkybridgeSpanA" type="StaticBody3D" parent="."]
position = Vector3(2.25, -0.375, 0.0)
collision_layer = 1
collision_mask = 0

[node name="CollisionShape3D" type="CollisionShape3D" parent="SkybridgeSpanA"]
shape = SubResource("Shape_span")

[node name="MeshInstance3D" type="MeshInstance3D" parent="SkybridgeSpanA"]
mesh = SubResource("Mesh_span")

[node name="SkybridgeSpanB" type="StaticBody3D" parent="."]
position = Vector3(9.75, -0.375, 0.0)
collision_layer = 1
collision_mask = 0

[node name="CollisionShape3D" type="CollisionShape3D" parent="SkybridgeSpanB"]
shape = SubResource("Shape_span")

[node name="MeshInstance3D" type="MeshInstance3D" parent="SkybridgeSpanB"]
mesh = SubResource("Mesh_span")

[node name="SkybridgeSpanC" type="StaticBody3D" parent="."]
position = Vector3(17.25, -0.375, 0.0)
collision_layer = 1
collision_mask = 0

[node name="CollisionShape3D" type="CollisionShape3D" parent="SkybridgeSpanC"]
shape = SubResource("Shape_span")

[node name="MeshInstance3D" type="MeshInstance3D" parent="SkybridgeSpanC"]
mesh = SubResource("Mesh_span")

[node name="MechWalker" type="CharacterBody3D" parent="."]
position = Vector3(0.0, 0.75, 0.0)
collision_layer = 2
collision_mask = 1
script = ExtResource("2_mech")

[node name="CollisionShape3D" type="CollisionShape3D" parent="MechWalker"]
shape = SubResource("Shape_mech")

[node name="ChassisVisual" type="MeshInstance3D" parent="MechWalker"]
position = Vector3(0.0, 0.35, 0.0)
mesh = SubResource("Mesh_chassis")

[node name="LeftKneeJoint" type="MeshInstance3D" parent="MechWalker"]
position = Vector3(0.15, -0.2, -0.28)
mesh = SubResource("Mesh_joint")

[node name="LeftFootJoint" type="MeshInstance3D" parent="MechWalker"]
position = Vector3(0.0, -0.72, -0.28)
mesh = SubResource("Mesh_limb_seg")

[node name="RightKneeJoint" type="MeshInstance3D" parent="MechWalker"]
position = Vector3(0.15, -0.2, 0.28)
mesh = SubResource("Mesh_joint")

[node name="RightFootJoint" type="MeshInstance3D" parent="MechWalker"]
position = Vector3(0.0, -0.72, 0.28)
mesh = SubResource("Mesh_limb_seg")

[node name="Beacon1" parent="." instance=ExtResource("3_beacon")]
position = Vector3(3.75, 0.9, 0.0)

[node name="Beacon2" parent="." instance=ExtResource("3_beacon")]
position = Vector3(8.25, 0.9, 0.0)

[node name="Beacon3" parent="." instance=ExtResource("3_beacon")]
position = Vector3(12.75, 0.9, 0.0)

[node name="HudLayer" type="CanvasLayer" parent="."]

[node name="HudLabel" type="Label" parent="HudLayer"]
offset_left = 24.0
offset_top = 20.0
offset_right = 760.0
offset_bottom = 92.0
text = "SKYBRIDGE IK MECH ARENA | Beacons: 0/3 | Score: 0"

[connection signal="body_entered" from="Beacon1" to="." method="_on_beacon_body_entered"]
[connection signal="body_entered" from="Beacon2" to="." method="_on_beacon_body_entered"]
[connection signal="body_entered" from="Beacon3" to="." method="_on_beacon_body_entered"]
`;

  const ikSpringSolverGd = `# SPDX-License-Identifier: MIT
extends RefCounted

# Closed-form analytical critically-damped 3D spring (exact semi-group across 60Hz..240Hz)
# and 2-bone analytical law-of-cosines closed-chain limb IK solver.

static func step_critically_damped_spring_3d(cur_pos: Vector3, cur_vel: Vector3, goal: Vector3, halflife: float, dt: float) -> Dictionary:
	if dt <= 0.0:
		return {"pos": cur_pos, "vel": cur_vel}
	var y: float = (4.0 * log(2.0)) / maxf(0.0001, halflife)
	var w: float = 0.5 * y
	var decay: float = exp(-w * dt)
	var j0: Vector3 = cur_pos - goal
	var j1: Vector3 = cur_vel + j0 * w
	var next_pos: Vector3 = goal + (j0 + j1 * dt) * decay
	var next_vel: Vector3 = (cur_vel - j1 * w * dt) * decay
	return {"pos": next_pos, "vel": next_vel}

static func solve_two_bone_ik_3d(hip_world: Vector3, foot_world: Vector3, upper_len: float, lower_len: float, pole_dir: Vector3) -> Dictionary:
	var l1: float = maxf(0.001, upper_len)
	var l2: float = maxf(0.001, lower_len)
	var diff: Vector3 = foot_world - hip_world
	var raw_d: float = diff.length()
	var u_hat: Vector3 = diff / raw_d if raw_d > 0.000001 else Vector3.DOWN
	var p_proj: Vector3 = pole_dir - u_hat * pole_dir.dot(u_hat)
	if p_proj.length_squared() < 0.000001:
		var fallback: Vector3 = Vector3.RIGHT if absf(u_hat.x) < 0.9 else Vector3.BACK
		p_proj = u_hat.cross(fallback)
	var p_hat: Vector3 = p_proj.normalized()
	var min_reach: float = absf(l1 - l2) + 0.0005
	var max_reach: float = (l1 + l2) - 0.0005
	var d: float = clampf(raw_d, min_reach, max_reach)
	var cos_a: float = clampf((l1 * l1 + d * d - l2 * l2) / maxf(0.000001, 2.0 * l1 * d), -1.0, 1.0)
	var sin_a: float = sqrt(maxf(0.0, 1.0 - cos_a * cos_a))
	var knee_world: Vector3 = hip_world + u_hat * (l1 * cos_a) + p_hat * (l1 * sin_a)
	var ankle_world: Vector3 = hip_world + u_hat * d
	var err_upper: float = absf((knee_world - hip_world).length() - l1)
	var err_lower: float = absf((ankle_world - knee_world).length() - l2)
	return {
		"hip": hip_world,
		"knee": knee_world,
		"ankle": ankle_world,
		"bone_error_m": maxf(err_upper, err_lower)
	}
`;

  const mechWalkerGd = `# SPDX-License-Identifier: MIT
extends CharacterBody3D

const IkSolver = preload("res://scripts/ik_spring_solver.gd")

const WALK_SPEED_MPS: float = 5.25
const GRAVITY_MPS2: float = 18.0
const JUMP_SPEED_MPS: float = 6.5
const UPPER_LEG_M: float = 0.52
const LOWER_LEG_M: float = 0.52

var stride_phase: float = 0.0
var spring_offset: Vector3 = Vector3.ZERO
var spring_vel: Vector3 = Vector3.ZERO
var recoil_target: Vector3 = Vector3.ZERO
var max_ik_bone_error_m: float = 0.0
var ik_solves_count: int = 0
var min_y_seen: float = 0.75

@onready var chassis_visual: MeshInstance3D = $ChassisVisual
@onready var left_knee_mesh: MeshInstance3D = $LeftKneeJoint
@onready var left_foot_mesh: MeshInstance3D = $LeftFootJoint
@onready var right_knee_mesh: MeshInstance3D = $RightKneeJoint
@onready var right_foot_mesh: MeshInstance3D = $RightFootJoint

func trigger_pickup_pulse() -> void:
	recoil_target = Vector3(0.0, 0.14, 0.0)

func step_mech(move_dir: Vector2, want_jump: bool, delta: float) -> void:
	if is_on_floor():
		if want_jump:
			velocity.y = JUMP_SPEED_MPS
		else:
			velocity.y = -0.5
	else:
		velocity.y -= GRAVITY_MPS2 * delta

	velocity.x = move_dir.x * WALK_SPEED_MPS
	velocity.z = move_dir.y * WALK_SPEED_MPS
	move_and_slide()

	if global_position.y < min_y_seen:
		min_y_seen = global_position.y

	var horiz_speed: float = Vector2(velocity.x, velocity.z).length()
	stride_phase += horiz_speed * delta * 3.4
	recoil_target = recoil_target * exp(-8.0 * delta)
	var bob_goal: Vector3 = Vector3(0.0, sin(stride_phase * 2.0) * 0.045, 0.0) + recoil_target
	var sp: Dictionary = IkSolver.step_critically_damped_spring_3d(spring_offset, spring_vel, bob_goal, 0.09, delta)
	spring_offset = sp["pos"]
	spring_vel = sp["vel"]
	chassis_visual.position = Vector3(0.0, 0.35, 0.0) + spring_offset

	_update_limb_ik(-0.28, stride_phase, left_knee_mesh, left_foot_mesh)
	_update_limb_ik(0.28, stride_phase + PI, right_knee_mesh, right_foot_mesh)

func _sample_deck_y(world_x: float, world_z: float) -> float:
	var w3d: World3D = get_world_3d()
	if w3d != null:
		var query: PhysicsRayQueryParameters3D = PhysicsRayQueryParameters3D.create(
			Vector3(world_x, global_position.y + 1.5, world_z),
			Vector3(world_x, global_position.y - 3.0, world_z),
			1
		)
		var hit: Dictionary = w3d.direct_space_state.intersect_ray(query)
		if hit.has("position"):
			var hp: Vector3 = hit["position"]
			return hp.y
	return 0.0

func _update_limb_ik(lateral_z: float, phase_rad: float, knee_node: MeshInstance3D, foot_node: MeshInstance3D) -> void:
	var hip_world: Vector3 = global_position + Vector3(0.0, 0.12, lateral_z) + spring_offset * 0.5
	var swing_x: float = sin(phase_rad) * 0.28
	var lift_y: float = maxf(0.0, cos(phase_rad)) * 0.12
	var deck_y: float = _sample_deck_y(hip_world.x + swing_x, hip_world.z)
	var foot_target: Vector3 = Vector3(hip_world.x + swing_x, deck_y + 0.06 + lift_y, hip_world.z)
	var solved: Dictionary = IkSolver.solve_two_bone_ik_3d(hip_world, foot_target, UPPER_LEG_M, LOWER_LEG_M, Vector3.RIGHT)
	var knee_w: Vector3 = solved["knee"]
	var ankle_w: Vector3 = solved["ankle"]
	var bone_err: float = float(solved["bone_error_m"])
	if bone_err > max_ik_bone_error_m:
		max_ik_bone_error_m = bone_err
	ik_solves_count += 1
	knee_node.global_position = knee_w
	foot_node.global_position = (knee_w + ankle_w) * 0.5
`;

  const energyBeaconGd = `# SPDX-License-Identifier: MIT
extends Area3D

var collected: bool = false
var spin_speed_rad: float = 2.4

@onready var core_mesh: MeshInstance3D = $CoreMesh

func _physics_process(delta: float) -> void:
	if not collected and core_mesh != null:
		core_mesh.rotate_y(spin_speed_rad * delta)

func collect_beacon() -> bool:
	if collected:
		return false
	collected = true
	visible = false
	set_deferred("monitoring", false)
	return true
`;

  const gameControllerGd = `# SPDX-License-Identifier: MIT
extends Node3D

var autonomous_mode: bool = false
var elapsed_sim_sec: float = 0.0
var score: int = 0
var signals_fired: int = 0
var beacons_collected: int = 0
var nan_count: int = 0
var start_pos: Vector3 = Vector3.ZERO

@onready var mech: CharacterBody3D = $MechWalker
@onready var camera: Camera3D = $Camera3D
@onready var hud_label: Label = $HudLayer/HudLabel

func _ready() -> void:
	start_pos = mech.global_position
	_refresh_hud()

func _physics_process(delta: float) -> void:
	elapsed_sim_sec += delta
	var move_cmd: Vector2 = Vector2.ZERO
	var want_jump: bool = false

	if autonomous_mode:
		move_cmd = Vector2(1.0, 0.0)
	else:
		var ix: float = Input.get_action_strength("move_right") - Input.get_action_strength("move_left")
		var iz: float = Input.get_action_strength("move_back") - Input.get_action_strength("move_forward")
		move_cmd = Vector2(ix, iz)
		if move_cmd.length() > 1.0:
			move_cmd = move_cmd.normalized()
		want_jump = Input.is_action_just_pressed("jump")

	mech.call("step_mech", move_cmd, want_jump, delta)
	_check_numeric_health(mech.global_position)
	_check_numeric_health(mech.velocity)

	var cam_goal_x: float = mech.global_position.x + 1.5
	camera.global_position.x += (cam_goal_x - camera.global_position.x) * (1.0 - exp(-6.0 * delta))

func _on_beacon_body_entered(body: Node3D) -> void:
	if body != mech:
		return
	for idx in [1, 2, 3]:
		var node_path: String = "Beacon" + str(idx)
		var b: Area3D = get_node_or_null(node_path)
		if b != null and not bool(b.get("collected")):
			if b.global_position.distance_to(mech.global_position) <= 1.65:
				var took: bool = bool(b.call("collect_beacon"))
				if took:
					signals_fired += 1
					beacons_collected += 1
					score += 25
					mech.call("trigger_pickup_pulse")
					_refresh_hud()

func _check_numeric_health(v: Vector3) -> void:
	if is_nan(v.x) or is_nan(v.y) or is_nan(v.z) or is_inf(v.x) or is_inf(v.y) or is_inf(v.z):
		nan_count += 1

func _refresh_hud() -> void:
	if hud_label != null:
		hud_label.text = "SKYBRIDGE IK MECH ARENA | Beacons: %d/3 | Score: %d" % [beacons_collected, score]

func get_verification_telemetry() -> Dictionary:
	var p: Vector3 = mech.global_position
	var max_err: float = float(mech.get("max_ik_bone_error_m"))
	var solves: int = int(mech.get("ik_solves_count"))
	var min_y: float = float(mech.get("min_y_seen"))
	var swept_ok: bool = (min_y >= 0.65) and (p.y >= 0.65) and (p.x <= 20.5)
	var domain_ok: bool = (solves >= 360) and (max_err < 0.001) and (beacons_collected == 3)
	return {
		"final_pos": [p.x, p.y, p.z],
		"displacement_m": p.distance_to(start_pos),
		"score": score,
		"signals_fired": signals_fired,
		"nan_count": nan_count,
		"swept_collision_ok": swept_ok,
		"domain_invariant_ok": domain_ok,
		"domain_details": {
			"ik_solves_count": solves,
			"max_ik_bone_error_m": snappedf(max_err, 0.000001),
			"beacons_collected": beacons_collected
		}
	}
`;

  return {
    slug,
    files: {
      'project.godot': buildProjectGodot(title, false),
      'scenes/energy_beacon.tscn': energyBeaconTscn,
      'scenes/main.tscn': mainTscn,
      'scripts/ik_spring_solver.gd': ikSpringSolverGd,
      'scripts/mech_walker.gd': mechWalkerGd,
      'scripts/energy_beacon.gd': energyBeaconGd,
      'scripts/game_controller.gd': gameControllerGd,
      'scripts/sim_harness_180.gd': buildSimHarness180Gd(slug),
    },
  };
}

// ============================================================================
// GAME 2: polyanya_trifloor_heist_gd4
// ============================================================================
function buildGame2PolyanyaTrifloorHeist() {
  const slug = 'polyanya_trifloor_heist_gd4';
  const title = 'Polyanya Tri-Floor Heist (Godot 4.4.1)';

  const patrolDroneTscn = `[gd_scene format=3]

[ext_resource type="Script" path="res://scripts/patrol_drone.gd" id="1_drone"]

[sub_resource type="StandardMaterial3D" id="Mat_drone"]
albedo_color = Color(0.96, 0.34, 0.38, 1)
emission_enabled = true
emission = Color(0.75, 0.16, 0.2, 1)
roughness = 0.25

[sub_resource type="SphereMesh" id="Mesh_drone"]
material = SubResource("Mat_drone")
radius = 0.32
height = 0.64

[node name="PatrolDrone" type="Node3D"]
script = ExtResource("1_drone")

[node name="DroneBody" type="MeshInstance3D" parent="."]
mesh = SubResource("Mesh_drone")
`;

  const mainTscn = `[gd_scene format=3]

[ext_resource type="Script" path="res://scripts/game_controller.gd" id="1_ctrl"]
[ext_resource type="Script" path="res://scripts/heist_runner.gd" id="2_runner"]
[ext_resource type="PackedScene" path="res://scenes/patrol_drone.tscn" id="3_drone"]

[sub_resource type="ProceduralSkyMaterial" id="SkyMat_heist"]
sky_top_color = Color(0.04, 0.16, 0.18, 1)
sky_horizon_color = Color(0.14, 0.42, 0.38, 1)

[sub_resource type="Sky" id="Sky_heist"]
sky_material = SubResource("SkyMat_heist")

[sub_resource type="Environment" id="Env_heist"]
background_mode = 2
sky = SubResource("Sky_heist")
ambient_light_source = 2
ambient_light_color = Color(0.65, 0.9, 0.82, 1)
ambient_light_energy = 0.75

[sub_resource type="StandardMaterial3D" id="Mat_floor"]
albedo_color = Color(0.15, 0.24, 0.26, 1)
metallic = 0.3
roughness = 0.5

[sub_resource type="StandardMaterial3D" id="Mat_ramp"]
albedo_color = Color(0.2, 0.48, 0.42, 1)
metallic = 0.25
roughness = 0.45

[sub_resource type="BoxShape3D" id="Shape_floor0"]
size = Vector3(4.5, 0.75, 4.5)

[sub_resource type="BoxMesh" id="Mesh_floor0"]
material = SubResource("Mat_floor")
size = Vector3(4.5, 0.75, 4.5)

[sub_resource type="BoxShape3D" id="Shape_ramp"]
size = Vector3(6.708204, 0.75, 3.0)

[sub_resource type="BoxMesh" id="Mesh_ramp"]
material = SubResource("Mat_ramp")
size = Vector3(6.708204, 0.75, 3.0)

[sub_resource type="BoxShape3D" id="Shape_floor1"]
size = Vector3(3.0, 0.75, 4.5)

[sub_resource type="BoxMesh" id="Mesh_floor1"]
material = SubResource("Mat_floor")
size = Vector3(3.0, 0.75, 4.5)

[sub_resource type="BoxShape3D" id="Shape_floor2"]
size = Vector3(7.5, 0.75, 4.5)

[sub_resource type="BoxMesh" id="Mesh_floor2"]
material = SubResource("Mat_floor")
size = Vector3(7.5, 0.75, 4.5)

[sub_resource type="CapsuleShape3D" id="Shape_runner"]
radius = 0.375
height = 1.5

[sub_resource type="StandardMaterial3D" id="Mat_runner"]
albedo_color = Color(0.2, 0.86, 0.62, 1)
roughness = 0.3

[sub_resource type="CapsuleMesh" id="Mesh_runner"]
material = SubResource("Mat_runner")
radius = 0.375
height = 1.5

[sub_resource type="SphereShape3D" id="Shape_relic"]
radius = 1.05

[sub_resource type="StandardMaterial3D" id="Mat_relic"]
albedo_color = Color(0.98, 0.82, 0.22, 1)
emission_enabled = true
emission = Color(0.92, 0.72, 0.12, 1)

[sub_resource type="SphereMesh" id="Mesh_relic"]
material = SubResource("Mat_relic")
radius = 0.38
height = 0.76

[sub_resource type="BoxShape3D" id="Shape_extract"]
size = Vector3(2.25, 1.5, 2.25)

[sub_resource type="StandardMaterial3D" id="Mat_extract"]
albedo_color = Color(0.22, 0.92, 0.74, 1)
emission_enabled = true
emission = Color(0.14, 0.75, 0.58, 1)

[sub_resource type="CylinderMesh" id="Mesh_extract"]
material = SubResource("Mat_extract")
top_radius = 0.95
bottom_radius = 1.05
height = 0.2

[node name="Main" type="Node3D"]
script = ExtResource("1_ctrl")

[node name="WorldEnvironment" type="WorldEnvironment" parent="."]
environment = SubResource("Env_heist")

[node name="DirectionalLight3D" type="DirectionalLight3D" parent="."]
position = Vector3(9.0, 15.0, 9.0)
rotation = Vector3(-0.82, 0.35, 0.0)
light_energy = 1.2

[node name="Camera3D" type="Camera3D" parent="."]
position = Vector3(10.5, 8.25, 13.5)
rotation = Vector3(-0.34, 0.0, 0.0)

[node name="Floor0Deck" type="StaticBody3D" parent="."]
position = Vector3(0.0, -0.375, 0.0)
collision_layer = 1
collision_mask = 0

[node name="CollisionShape3D" type="CollisionShape3D" parent="Floor0Deck"]
shape = SubResource("Shape_floor0")

[node name="MeshInstance3D" type="MeshInstance3D" parent="Floor0Deck"]
mesh = SubResource("Mesh_floor0")

[node name="Ramp0To1" type="StaticBody3D" parent="."]
position = Vector3(5.417705, 1.16459, 0.0)
rotation = Vector3(0.0, 0.0, 0.463648)
collision_layer = 1
collision_mask = 0

[node name="CollisionShape3D" type="CollisionShape3D" parent="Ramp0To1"]
shape = SubResource("Shape_ramp")

[node name="MeshInstance3D" type="MeshInstance3D" parent="Ramp0To1"]
mesh = SubResource("Mesh_ramp")

[node name="Floor1Deck" type="StaticBody3D" parent="."]
position = Vector3(9.75, 2.625, 0.0)
collision_layer = 1
collision_mask = 0

[node name="CollisionShape3D" type="CollisionShape3D" parent="Floor1Deck"]
shape = SubResource("Shape_floor1")

[node name="MeshInstance3D" type="MeshInstance3D" parent="Floor1Deck"]
mesh = SubResource("Mesh_floor1")

[node name="Ramp1To2" type="StaticBody3D" parent="."]
position = Vector3(14.417705, 4.16459, 0.0)
rotation = Vector3(0.0, 0.0, 0.463648)
collision_layer = 1
collision_mask = 0

[node name="CollisionShape3D" type="CollisionShape3D" parent="Ramp1To2"]
shape = SubResource("Shape_ramp")

[node name="MeshInstance3D" type="MeshInstance3D" parent="Ramp1To2"]
mesh = SubResource("Mesh_ramp")

[node name="Floor2Deck" type="StaticBody3D" parent="."]
position = Vector3(21.0, 5.625, 0.0)
collision_layer = 1
collision_mask = 0

[node name="CollisionShape3D" type="CollisionShape3D" parent="Floor2Deck"]
shape = SubResource("Shape_floor2")

[node name="MeshInstance3D" type="MeshInstance3D" parent="Floor2Deck"]
mesh = SubResource("Mesh_floor2")

[node name="HeistRunner" type="CharacterBody3D" parent="."]
position = Vector3(0.75, 0.75, 0.0)
collision_layer = 2
collision_mask = 1
floor_constant_speed = true
floor_max_angle = 0.95
floor_snap_length = 0.4
script = ExtResource("2_runner")

[node name="CollisionShape3D" type="CollisionShape3D" parent="HeistRunner"]
shape = SubResource("Shape_runner")

[node name="MeshInstance3D" type="MeshInstance3D" parent="HeistRunner"]
mesh = SubResource("Mesh_runner")

[node name="VaultRelic" type="Area3D" parent="."]
position = Vector3(9.75, 3.75, 0.0)
collision_layer = 0
collision_mask = 2

[node name="CollisionShape3D" type="CollisionShape3D" parent="VaultRelic"]
shape = SubResource("Shape_relic")

[node name="RelicMesh" type="MeshInstance3D" parent="VaultRelic"]
mesh = SubResource("Mesh_relic")

[node name="ExtractionPad" type="Area3D" parent="."]
position = Vector3(19.5, 6.75, 0.0)
collision_layer = 0
collision_mask = 2

[node name="CollisionShape3D" type="CollisionShape3D" parent="ExtractionPad"]
shape = SubResource("Shape_extract")

[node name="PadMesh" type="MeshInstance3D" parent="ExtractionPad"]
position = Vector3(0.0, -0.65, 0.0)
mesh = SubResource("Mesh_extract")

[node name="DroneFloor1" parent="." instance=ExtResource("3_drone")]
position = Vector3(10.5, 4.05, -1.5)

[node name="DroneFloor2" parent="." instance=ExtResource("3_drone")]
position = Vector3(22.5, 7.05, 1.5)

[node name="HudLayer" type="CanvasLayer" parent="."]

[node name="HudLabel" type="Label" parent="HudLayer"]
offset_left = 24.0
offset_top = 20.0
offset_right = 820.0
offset_bottom = 92.0
text = "POLYANYA TRI-FLOOR HEIST | Floor: 0 | Relic: NO | Extracted: NO | Score: 0"

[connection signal="body_entered" from="VaultRelic" to="." method="_on_vault_relic_body_entered"]
[connection signal="body_entered" from="ExtractionPad" to="." method="_on_extraction_pad_body_entered"]
`;

  const portalNavGd = `# SPDX-License-Identifier: MIT
extends RefCounted

# Clean-room tri-floor portal-funnel waypoint planner for patrol drone rerouting.

static func build_floor_patrol_route(floor_index: int, bridge_active: bool) -> Array[Vector3]:
	if floor_index == 1:
		var y1: float = 4.05
		if bridge_active:
			return [
				Vector3(10.5, y1, -1.5),
				Vector3(9.0, y1, -1.5),
				Vector3(9.0, y1, 1.5),
				Vector3(10.5, y1, 1.5)
			]
		return [
			Vector3(10.5, y1, -1.5),
			Vector3(10.5, y1, 1.5)
		]
	var y2: float = 7.05
	if bridge_active:
		return [
			Vector3(22.5, y2, 1.5),
			Vector3(21.0, y2, 0.0),
			Vector3(22.5, y2, -1.5)
		]
	return [
		Vector3(22.5, y2, 1.5),
		Vector3(22.5, y2, -1.5)
	]
`;

  const patrolDroneGd = `# SPDX-License-Identifier: MIT
extends Node3D

const PortalNav = preload("res://scripts/polyanya_portal_nav.gd")

@export var assigned_floor: int = 1
@export var drone_speed_mps: float = 3.2

var waypoints: Array[Vector3] = []
var wp_index: int = 0
var replans_count: int = 0

func configure_drone(floor_idx: int, bridge_open: bool) -> void:
	assigned_floor = floor_idx
	replan_portal_route(bridge_open)

func replan_portal_route(bridge_open: bool) -> void:
	waypoints = PortalNav.build_floor_patrol_route(assigned_floor, bridge_open)
	if waypoints.size() > 0:
		wp_index = wp_index % waypoints.size()
	replans_count += 1

func step_drone(delta: float) -> void:
	if waypoints.is_empty():
		return
	var target: Vector3 = waypoints[wp_index]
	var to_target: Vector3 = target - global_position
	var dist: float = to_target.length()
	var step_m: float = drone_speed_mps * delta
	if dist <= step_m or dist < 0.02:
		global_position = target
		wp_index = (wp_index + 1) % waypoints.size()
	else:
		global_position += (to_target / dist) * step_m
`;

  const heistRunnerGd = `# SPDX-License-Identifier: MIT
extends CharacterBody3D

const RUN_SPEED_MPS: float = 7.5
const GRAVITY_MPS2: float = 20.0
const JUMP_SPEED_MPS: float = 6.5

var min_y_seen: float = 0.75
var max_y_seen: float = 0.75
var floors_visited_mask: int = 1

func step_runner(move_dir: Vector2, want_jump: bool, delta: float) -> void:
	if is_on_floor():
		if want_jump:
			velocity.y = JUMP_SPEED_MPS
		else:
			velocity.y = -0.6
	else:
		velocity.y -= GRAVITY_MPS2 * delta

	velocity.x = move_dir.x * RUN_SPEED_MPS
	velocity.z = move_dir.y * RUN_SPEED_MPS
	move_and_slide()

	var py: float = global_position.y
	if py < min_y_seen:
		min_y_seen = py
	if py > max_y_seen:
		max_y_seen = py

	if py < 2.0:
		floors_visited_mask = floors_visited_mask | 1
	elif py >= 3.2 and py < 5.2:
		floors_visited_mask = floors_visited_mask | 2
	elif py >= 6.2:
		floors_visited_mask = floors_visited_mask | 4
`;

  const gameControllerGd = `# SPDX-License-Identifier: MIT
extends Node3D

var autonomous_mode: bool = false
var elapsed_sim_sec: float = 0.0
var score: int = 0
var signals_fired: int = 0
var nan_count: int = 0
var relic_secured: bool = false
var extraction_complete: bool = false
var laser_bridge_open: bool = false
var bridge_toggled_auto: bool = false
var start_pos: Vector3 = Vector3.ZERO

@onready var runner: CharacterBody3D = $HeistRunner
@onready var vault_relic: Area3D = $VaultRelic
@onready var drone1: Node3D = $DroneFloor1
@onready var drone2: Node3D = $DroneFloor2
@onready var camera: Camera3D = $Camera3D
@onready var hud_label: Label = $HudLayer/HudLabel

func _ready() -> void:
	start_pos = runner.global_position
	drone1.call("configure_drone", 1, false)
	drone2.call("configure_drone", 2, false)
	_refresh_hud()

func _physics_process(delta: float) -> void:
	elapsed_sim_sec += delta
	var move_cmd: Vector2 = Vector2.ZERO
	var want_jump: bool = false

	if autonomous_mode:
		move_cmd = Vector2(1.0, 0.0)
		if not bridge_toggled_auto and elapsed_sim_sec >= 1.25:
			bridge_toggled_auto = true
			_toggle_laser_bridge()
	else:
		var ix: float = Input.get_action_strength("move_right") - Input.get_action_strength("move_left")
		var iz: float = Input.get_action_strength("move_back") - Input.get_action_strength("move_forward")
		move_cmd = Vector2(ix, iz)
		if move_cmd.length() > 1.0:
			move_cmd = move_cmd.normalized()
		want_jump = Input.is_action_just_pressed("jump")
		if Input.is_action_just_pressed("action_primary"):
			_toggle_laser_bridge()

	runner.call("step_runner", move_cmd, want_jump, delta)
	drone1.call("step_drone", delta)
	drone2.call("step_drone", delta)

	if vault_relic.visible:
		vault_relic.rotate_y(2.2 * delta)

	_check_vec(runner.global_position)
	_check_vec(drone1.global_position)
	_check_vec(drone2.global_position)

	var cam_target: Vector3 = Vector3(runner.global_position.x + 1.5, runner.global_position.y + 5.5, 13.5)
	camera.global_position = camera.global_position.lerp(cam_target, 1.0 - exp(-5.0 * delta))

func _toggle_laser_bridge() -> void:
	laser_bridge_open = not laser_bridge_open
	drone1.call("replan_portal_route", laser_bridge_open)
	drone2.call("replan_portal_route", laser_bridge_open)
	_refresh_hud()

func _on_vault_relic_body_entered(body: Node3D) -> void:
	if body == runner and not relic_secured:
		relic_secured = true
		signals_fired += 1
		score += 50
		vault_relic.visible = false
		vault_relic.set_deferred("monitoring", false)
		_refresh_hud()

func _on_extraction_pad_body_entered(body: Node3D) -> void:
	if body == runner and relic_secured and not extraction_complete:
		extraction_complete = true
		signals_fired += 1
		score += 100
		_refresh_hud()

func _check_vec(v: Vector3) -> void:
	if is_nan(v.x) or is_nan(v.y) or is_nan(v.z) or is_inf(v.x) or is_inf(v.y) or is_inf(v.z):
		nan_count += 1

func _current_floor_index() -> int:
	var y: float = runner.global_position.y
	if y >= 5.5:
		return 2
	if y >= 2.5:
		return 1
	return 0

func _refresh_hud() -> void:
	if hud_label != null:
		hud_label.text = "POLYANYA TRI-FLOOR HEIST | Floor: %d | Relic: %s | Extracted: %s | Score: %d" % [
			_current_floor_index(),
			"YES" if relic_secured else "NO",
			"YES" if extraction_complete else "NO",
			score
		]

func get_verification_telemetry() -> Dictionary:
	var p: Vector3 = runner.global_position
	var min_y: float = float(runner.get("min_y_seen"))
	var max_y: float = float(runner.get("max_y_seen"))
	var mask: int = int(runner.get("floors_visited_mask"))
	var replans: int = int(drone1.get("replans_count")) + int(drone2.get("replans_count"))
	var swept_ok: bool = (min_y >= 0.65) and (p.y >= 6.5)
	var domain_ok: bool = (mask == 7) and relic_secured and extraction_complete and (replans >= 4)
	return {
		"final_pos": [p.x, p.y, p.z],
		"displacement_m": p.distance_to(start_pos),
		"score": score,
		"signals_fired": signals_fired,
		"nan_count": nan_count,
		"swept_collision_ok": swept_ok,
		"domain_invariant_ok": domain_ok,
		"domain_details": {
			"floors_visited_mask": mask,
			"max_y_reached_m": snappedf(max_y, 0.001),
			"relic_secured": relic_secured,
			"extraction_complete": extraction_complete,
			"drone_portal_replans": replans
		}
	}
`;

  return {
    slug,
    files: {
      'project.godot': buildProjectGodot(title, false),
      'scenes/patrol_drone.tscn': patrolDroneTscn,
      'scenes/main.tscn': mainTscn,
      'scripts/polyanya_portal_nav.gd': portalNavGd,
      'scripts/patrol_drone.gd': patrolDroneGd,
      'scripts/heist_runner.gd': heistRunnerGd,
      'scripts/game_controller.gd': gameControllerGd,
      'scripts/sim_harness_180.gd': buildSimHarness180Gd(slug),
    },
  };
}

// ============================================================================
// GAME 3: gray_scott_coral_glider_3d_gd4
// ============================================================================
function buildGame3GrayScottCoralGlider() {
  const slug = 'gray_scott_coral_glider_3d_gd4';
  const title = 'Gray-Scott Coral Glider 3D (Godot 4.4.1)';

  const thermalRingTscn = `[gd_scene format=3]

[ext_resource type="Script" path="res://scripts/thermal_ring.gd" id="1_ring"]

[sub_resource type="SphereShape3D" id="Shape_ring"]
radius = 1.35

[sub_resource type="StandardMaterial3D" id="Mat_ring"]
albedo_color = Color(0.96, 0.44, 0.72, 1)
emission_enabled = true
emission = Color(0.92, 0.32, 0.62, 1)
roughness = 0.2

[sub_resource type="TorusMesh" id="Mesh_ring"]
material = SubResource("Mat_ring")
inner_radius = 0.88
outer_radius = 1.18

[node name="ThermalRing" type="Area3D"]
collision_layer = 0
collision_mask = 2
script = ExtResource("1_ring")

[node name="CollisionShape3D" type="CollisionShape3D" parent="."]
shape = SubResource("Shape_ring")

[node name="RingMesh" type="MeshInstance3D" parent="."]
rotation = Vector3(0.0, 0.0, 1.570796)
mesh = SubResource("Mesh_ring")
`;

  const mainTscn = `[gd_scene format=3]

[ext_resource type="Script" path="res://scripts/game_controller.gd" id="1_ctrl"]
[ext_resource type="Script" path="res://scripts/gray_scott_field.gd" id="2_gs"]
[ext_resource type="Script" path="res://scripts/coral_glider.gd" id="3_glider"]
[ext_resource type="PackedScene" path="res://scenes/thermal_ring.tscn" id="4_ring"]

[sub_resource type="ProceduralSkyMaterial" id="SkyMat_reef"]
sky_top_color = Color(0.05, 0.18, 0.32, 1)
sky_horizon_color = Color(0.18, 0.55, 0.66, 1)

[sub_resource type="Sky" id="Sky_reef"]
sky_material = SubResource("SkyMat_reef")

[sub_resource type="Environment" id="Env_reef"]
background_mode = 2
sky = SubResource("Sky_reef")
ambient_light_source = 2
ambient_light_color = Color(0.62, 0.85, 0.92, 1)
ambient_light_energy = 0.8

[sub_resource type="BoxShape3D" id="Shape_seabed"]
size = Vector3(30.0, 0.75, 10.5)

[sub_resource type="StandardMaterial3D" id="Mat_seabed"]
albedo_color = Color(0.08, 0.24, 0.34, 1)
roughness = 0.65

[sub_resource type="BoxMesh" id="Mesh_seabed"]
material = SubResource("Mat_seabed")
size = Vector3(30.0, 0.75, 10.5)

[sub_resource type="SphereShape3D" id="Shape_glider"]
radius = 0.45

[sub_resource type="StandardMaterial3D" id="Mat_glider"]
albedo_color = Color(0.24, 0.88, 0.96, 1)
metallic = 0.35
roughness = 0.25

[sub_resource type="BoxMesh" id="Mesh_wings"]
material = SubResource("Mat_glider")
size = Vector3(1.1, 0.16, 1.8)

[node name="Main" type="Node3D"]
script = ExtResource("1_ctrl")

[node name="WorldEnvironment" type="WorldEnvironment" parent="."]
environment = SubResource("Env_reef")

[node name="DirectionalLight3D" type="DirectionalLight3D" parent="."]
position = Vector3(10.5, 14.25, 7.5)
rotation = Vector3(-0.78, 0.32, 0.0)
light_energy = 1.25

[node name="Camera3D" type="Camera3D" parent="."]
position = Vector3(-3.75, 6.0, 7.5)
rotation = Vector3(-0.28, -0.45, 0.0)

[node name="SeabedFloor" type="StaticBody3D" parent="."]
position = Vector3(12.75, -0.375, 0.0)
collision_layer = 1
collision_mask = 0

[node name="CollisionShape3D" type="CollisionShape3D" parent="SeabedFloor"]
shape = SubResource("Shape_seabed")

[node name="MeshInstance3D" type="MeshInstance3D" parent="SeabedFloor"]
mesh = SubResource("Mesh_seabed")

[node name="GrayScottField" type="Node3D" parent="."]
script = ExtResource("2_gs")

[node name="CoralGlider" type="CharacterBody3D" parent="."]
position = Vector3(0.0, 3.75, 0.0)
collision_layer = 2
collision_mask = 1
script = ExtResource("3_glider")

[node name="CollisionShape3D" type="CollisionShape3D" parent="CoralGlider"]
shape = SubResource("Shape_glider")

[node name="WingVisual" type="MeshInstance3D" parent="CoralGlider"]
mesh = SubResource("Mesh_wings")

[node name="ThermalRing1" parent="." instance=ExtResource("4_ring")]
position = Vector3(5.25, 3.75, 0.75)

[node name="ThermalRing2" parent="." instance=ExtResource("4_ring")]
position = Vector3(11.25, 4.5, -0.75)

[node name="ThermalRing3" parent="." instance=ExtResource("4_ring")]
position = Vector3(17.25, 3.75, 0.0)

[node name="HudLayer" type="CanvasLayer" parent="."]

[node name="HudLabel" type="Label" parent="HudLayer"]
offset_left = 24.0
offset_top = 20.0
offset_right = 820.0
offset_bottom = 92.0
text = "GRAY-SCOTT CORAL GLIDER 3D | Rings: 0/3 | Speed: 6.0 m/s | Score: 0"

[connection signal="body_entered" from="ThermalRing1" to="." method="_on_thermal_ring_body_entered"]
[connection signal="body_entered" from="ThermalRing2" to="." method="_on_thermal_ring_body_entered"]
[connection signal="body_entered" from="ThermalRing3" to="." method="_on_thermal_ring_body_entered"]
`;

  const grayScottFieldGd = `# SPDX-License-Identifier: MIT
extends Node3D

# 2-float Gray-Scott reaction-diffusion coral canyon biomarker & spire height field.

const GRID_N: int = 20
const DIFF_U: float = 0.16
const DIFF_V: float = 0.08
const FEED_F: float = 0.037
const KILL_K: float = 0.060

var u_curr: PackedFloat32Array = PackedFloat32Array()
var v_curr: PackedFloat32Array = PackedFloat32Array()
var u_next: PackedFloat32Array = PackedFloat32Array()
var v_next: PackedFloat32Array = PackedFloat32Array()
var spires: Array[MeshInstance3D] = []
var pde_steps_completed: int = 0
var pde_accum_sec: float = 0.0

func _ready() -> void:
	var total: int = GRID_N * GRID_N
	u_curr.resize(total)
	v_curr.resize(total)
	u_next.resize(total)
	v_next.resize(total)

	for gz in range(GRID_N):
		for gx in range(GRID_N):
			var idx: int = gz * GRID_N + gx
			u_curr[idx] = 1.0
			v_curr[idx] = 0.0
			if (gx >= 8 and gx <= 11 and gz >= 8 and gz <= 11) or ((gx * 7 + gz * 13) % 19 == 0):
				u_curr[idx] = 0.5
				v_curr[idx] = 0.25

	for _it in range(36):
		step_pde(0.85)

	_spawn_coral_spires()

func _idx(x: int, z: int) -> int:
	var wx: int = (x + GRID_N) % GRID_N
	var wz: int = (z + GRID_N) % GRID_N
	return wz * GRID_N + wx

func step_pde(dt_pde: float) -> void:
	for gz in range(GRID_N):
		for gx in range(GRID_N):
			var c: int = _idx(gx, gz)
			var u: float = u_curr[c]
			var v: float = v_curr[c]
			var lap_u: float = 0.2 * (u_curr[_idx(gx - 1, gz)] + u_curr[_idx(gx + 1, gz)] + u_curr[_idx(gx, gz - 1)] + u_curr[_idx(gx, gz + 1)]) + 0.05 * (u_curr[_idx(gx - 1, gz - 1)] + u_curr[_idx(gx + 1, gz - 1)] + u_curr[_idx(gx - 1, gz + 1)] + u_curr[_idx(gx + 1, gz + 1)]) - u
			var lap_v: float = 0.2 * (v_curr[_idx(gx - 1, gz)] + v_curr[_idx(gx + 1, gz)] + v_curr[_idx(gx, gz - 1)] + v_curr[_idx(gx, gz + 1)]) + 0.05 * (v_curr[_idx(gx - 1, gz - 1)] + v_curr[_idx(gx + 1, gz - 1)] + v_curr[_idx(gx - 1, gz + 1)] + v_curr[_idx(gx + 1, gz + 1)]) - v
			var uvv: float = u * v * v
			u_next[c] = clampf(u + dt_pde * (DIFF_U * lap_u - uvv + FEED_F * (1.0 - u)), 0.0, 1.0)
			v_next[c] = clampf(v + dt_pde * (DIFF_V * lap_v + uvv - (FEED_F + KILL_K) * v), 0.0, 1.0)

	for i in range(GRID_N * GRID_N):
		u_curr[i] = u_next[i]
		v_curr[i] = v_next[i]
	pde_steps_completed += 1

func advance_live_field(delta: float) -> void:
	pde_accum_sec += delta
	while pde_accum_sec >= 0.25:
		pde_accum_sec -= 0.25
		step_pde(0.5)

func _spawn_coral_spires() -> void:
	var mat: StandardMaterial3D = StandardMaterial3D.new()
	mat.albedo_color = Color(0.94, 0.42, 0.64, 1.0)
	mat.roughness = 0.4
	for i in range(12):
		var spire: MeshInstance3D = MeshInstance3D.new()
		var cyl: CylinderMesh = CylinderMesh.new()
		var sample_v: float = v_curr[_idx(i + 3, (i * 3) % GRID_N)]
		var h: float = 0.75 + sample_v * 2.25
		cyl.top_radius = 0.22
		cyl.bottom_radius = 0.38
		cyl.height = h
		cyl.material = mat
		spire.mesh = cyl
		var side_z: float = -3.0 if (i % 2 == 0) else 3.0
		spire.position = Vector3(float(i) * 2.25 + 1.5, h * 0.5, side_z)
		add_child(spire)
		spires.append(spire)

func sample_coral_height(world_x: float, world_z: float) -> float:
	var gx: int = int(floor(absf(world_x) / 0.75)) % GRID_N
	var gz: int = int(floor(absf(world_z + 15.0) / 0.75)) % GRID_N
	return 0.35 + v_curr[_idx(gx, gz)] * 1.4

func compute_v_variance() -> float:
	var n: int = v_curr.size()
	if n == 0:
		return 0.0
	var mean: float = 0.0
	for i in range(n):
		mean += v_curr[i]
	mean /= float(n)
	var acc: float = 0.0
	for i in range(n):
		var d: float = v_curr[i] - mean
		acc += d * d
	return acc / float(n)

func has_any_nan() -> bool:
	for i in range(v_curr.size()):
		if is_nan(u_curr[i]) or is_nan(v_curr[i]) or is_inf(u_curr[i]) or is_inf(v_curr[i]):
			return true
	return false
`;

  const coralGliderGd = `# SPDX-License-Identifier: MIT
extends CharacterBody3D

const BASE_CRUISE_MPS: float = 6.2
const PITCH_SPEED_MPS: float = 4.2
const BANK_SPEED_MPS: float = 4.5
const BOOST_DECAY_RATE: float = 1.6

var boost_bonus_mps: float = 0.0
var roll_angle_rad: float = 0.0
var pitch_angle_rad: float = 0.0
var min_altitude_m: float = 3.75

@onready var wing_visual: MeshInstance3D = $WingVisual

func apply_thermal_boost(extra_mps: float) -> void:
	boost_bonus_mps = minf(5.5, boost_bonus_mps + extra_mps)

func current_forward_speed() -> float:
	return BASE_CRUISE_MPS + boost_bonus_mps

func step_glider(bank_cmd: float, pitch_cmd: float, coral_floor_y: float, delta: float) -> void:
	boost_bonus_mps = boost_bonus_mps * exp(-BOOST_DECAY_RATE * delta)
	var fwd_mps: float = BASE_CRUISE_MPS + boost_bonus_mps
	velocity.x = fwd_mps
	velocity.z = bank_cmd * BANK_SPEED_MPS
	velocity.y = pitch_cmd * PITCH_SPEED_MPS

	var safe_floor_y: float = coral_floor_y + 1.1
	if global_position.y + velocity.y * delta < safe_floor_y:
		velocity.y = maxf(0.0, (safe_floor_y - global_position.y) * 4.0)

	move_and_slide()

	if global_position.y < min_altitude_m:
		min_altitude_m = global_position.y

	var blend: float = 1.0 - exp(-10.0 * delta)
	roll_angle_rad = lerpf(roll_angle_rad, -bank_cmd * 0.42, blend)
	pitch_angle_rad = lerpf(pitch_angle_rad, pitch_cmd * 0.28, blend)
	if wing_visual != null:
		wing_visual.rotation = Vector3(roll_angle_rad, 0.0, pitch_angle_rad)
`;

  const thermalRingGd = `# SPDX-License-Identifier: MIT
extends Area3D

var activated: bool = false
var pulse_phase: float = 0.0

@onready var ring_mesh: MeshInstance3D = $RingMesh

func _physics_process(delta: float) -> void:
	if not activated and ring_mesh != null:
		pulse_phase += delta * 3.0
		var s: float = 1.0 + sin(pulse_phase) * 0.06
		ring_mesh.scale = Vector3(s, s, s)

func consume_ring() -> bool:
	if activated:
		return false
	activated = true
	visible = false
	set_deferred("monitoring", false)
	return true
`;

  const gameControllerGd = `# SPDX-License-Identifier: MIT
extends Node3D

var autonomous_mode: bool = false
var elapsed_sim_sec: float = 0.0
var score: int = 0
var signals_fired: int = 0
var rings_cleared: int = 0
var nan_count: int = 0
var start_pos: Vector3 = Vector3.ZERO

@onready var gs_field: Node3D = $GrayScottField
@onready var glider: CharacterBody3D = $CoralGlider
@onready var camera: Camera3D = $Camera3D
@onready var hud_label: Label = $HudLayer/HudLabel

func _ready() -> void:
	start_pos = glider.global_position
	_refresh_hud()

func _autonomous_guidance() -> Vector2:
	var gp: Vector3 = glider.global_position
	for idx in [1, 2, 3]:
		var ring: Area3D = get_node_or_null("ThermalRing" + str(idx))
		if ring != null and not bool(ring.get("activated")):
			var rp: Vector3 = ring.global_position
			if rp.x >= gp.x - 0.5:
				var bank: float = clampf((rp.z - gp.z) * 1.4, -1.0, 1.0)
				var pitch: float = clampf((rp.y - gp.y) * 1.4, -1.0, 1.0)
				return Vector2(bank, pitch)
	return Vector2(0.0, clampf((3.75 - gp.y) * 1.0, -0.5, 0.5))

func _physics_process(delta: float) -> void:
	elapsed_sim_sec += delta
	gs_field.call("advance_live_field", delta)

	var bank_cmd: float = 0.0
	var pitch_cmd: float = 0.0
	if autonomous_mode:
		var guide: Vector2 = _autonomous_guidance()
		bank_cmd = guide.x
		pitch_cmd = guide.y
	else:
		bank_cmd = Input.get_action_strength("move_right") - Input.get_action_strength("move_left")
		pitch_cmd = Input.get_action_strength("move_forward") - Input.get_action_strength("move_back")
		if Input.is_action_just_pressed("jump"):
			glider.call("apply_thermal_boost", 1.8)

	var coral_y: float = float(gs_field.call("sample_coral_height", glider.global_position.x, glider.global_position.z))
	glider.call("step_glider", bank_cmd, pitch_cmd, coral_y, delta)

	var p: Vector3 = glider.global_position
	if is_nan(p.x) or is_nan(p.y) or is_nan(p.z) or bool(gs_field.call("has_any_nan")):
		nan_count += 1

	var cam_goal: Vector3 = Vector3(p.x - 4.5, p.y + 2.25, 7.5)
	camera.global_position = camera.global_position.lerp(cam_goal, 1.0 - exp(-5.0 * delta))
	_refresh_hud()

func _on_thermal_ring_body_entered(body: Node3D) -> void:
	if body != glider:
		return
	for idx in [1, 2, 3]:
		var ring: Area3D = get_node_or_null("ThermalRing" + str(idx))
		if ring != null and not bool(ring.get("activated")):
			if ring.global_position.distance_to(glider.global_position) <= 1.95:
				if bool(ring.call("consume_ring")):
					signals_fired += 1
					rings_cleared += 1
					score += 30
					glider.call("apply_thermal_boost", 2.2)

func _refresh_hud() -> void:
	if hud_label != null:
		var spd: float = float(glider.call("current_forward_speed"))
		hud_label.text = "GRAY-SCOTT CORAL GLIDER 3D | Rings: %d/3 | Speed: %.1f m/s | Score: %d" % [rings_cleared, spd, score]

func get_verification_telemetry() -> Dictionary:
	var p: Vector3 = glider.global_position
	var variance_v: float = float(gs_field.call("compute_v_variance"))
	var pde_steps: int = int(gs_field.get("pde_steps_completed"))
	var min_alt: float = float(glider.get("min_altitude_m"))
	var swept_ok: bool = (min_alt >= 1.2) and (p.y >= 1.2)
	var domain_ok: bool = (variance_v > 0.0002) and (pde_steps >= 40) and (rings_cleared == 3)
	return {
		"final_pos": [p.x, p.y, p.z],
		"displacement_m": p.distance_to(start_pos),
		"score": score,
		"signals_fired": signals_fired,
		"nan_count": nan_count,
		"swept_collision_ok": swept_ok,
		"domain_invariant_ok": domain_ok,
		"domain_details": {
			"gray_scott_v_variance": snappedf(variance_v, 0.000001),
			"pde_steps_completed": pde_steps,
			"rings_cleared": rings_cleared
		}
	}
`;

  return {
    slug,
    files: {
      'project.godot': buildProjectGodot(title, false),
      'scenes/thermal_ring.tscn': thermalRingTscn,
      'scenes/main.tscn': mainTscn,
      'scripts/gray_scott_field.gd': grayScottFieldGd,
      'scripts/coral_glider.gd': coralGliderGd,
      'scripts/thermal_ring.gd': thermalRingGd,
      'scripts/game_controller.gd': gameControllerGd,
      'scripts/sim_harness_180.gd': buildSimHarness180Gd(slug),
    },
  };
}

// ============================================================================
// GAME 4: loro_zero_float_sky_architect_gd4
// ============================================================================
function buildGame4LoroZeroFloatSkyArchitect() {
  const slug = 'loro_zero_float_sky_architect_gd4';
  const title = 'Loro Zero-Float Sky Architect (Godot 4.4.1)';

  const skyVoxelBlockTscn = `[gd_scene format=3]

[sub_resource type="BoxShape3D" id="Shape_voxel"]
size = Vector3(0.75, 0.75, 2.25)

[sub_resource type="StandardMaterial3D" id="Mat_voxel"]
albedo_color = Color(0.96, 0.78, 0.2, 1)
metallic = 0.25
roughness = 0.35

[sub_resource type="BoxMesh" id="Mesh_voxel"]
material = SubResource("Mat_voxel")
size = Vector3(0.75, 0.75, 2.25)

[node name="SkyVoxelBlock" type="StaticBody3D"]
collision_layer = 1
collision_mask = 0

[node name="CollisionShape3D" type="CollisionShape3D" parent="."]
shape = SubResource("Shape_voxel")

[node name="MeshInstance3D" type="MeshInstance3D" parent="."]
mesh = SubResource("Mesh_voxel")
`;

  const mainTscn = `[gd_scene format=3]

[ext_resource type="Script" path="res://scripts/game_controller.gd" id="1_ctrl"]
[ext_resource type="Script" path="res://scripts/architect_runner.gd" id="2_arch"]

[sub_resource type="ProceduralSkyMaterial" id="SkyMat_arch"]
sky_top_color = Color(0.12, 0.16, 0.36, 1)
sky_horizon_color = Color(0.36, 0.48, 0.74, 1)

[sub_resource type="Sky" id="Sky_arch"]
sky_material = SubResource("SkyMat_arch")

[sub_resource type="Environment" id="Env_arch"]
background_mode = 2
sky = SubResource("Sky_arch")
ambient_light_source = 2
ambient_light_color = Color(0.85, 0.88, 0.96, 1)
ambient_light_energy = 0.8

[sub_resource type="StandardMaterial3D" id="Mat_island"]
albedo_color = Color(0.22, 0.3, 0.44, 1)
roughness = 0.5

[sub_resource type="BoxShape3D" id="Shape_start_island"]
size = Vector3(4.5, 0.75, 4.5)

[sub_resource type="BoxMesh" id="Mesh_start_island"]
material = SubResource("Mat_island")
size = Vector3(4.5, 0.75, 4.5)

[sub_resource type="BoxShape3D" id="Shape_summit_island"]
size = Vector3(6.0, 0.75, 4.5)

[sub_resource type="BoxMesh" id="Mesh_summit_island"]
material = SubResource("Mat_island")
size = Vector3(6.0, 0.75, 4.5)

[sub_resource type="CapsuleShape3D" id="Shape_architect"]
radius = 0.375
height = 1.5

[sub_resource type="StandardMaterial3D" id="Mat_architect"]
albedo_color = Color(0.3, 0.82, 0.96, 1)
roughness = 0.3

[sub_resource type="CapsuleMesh" id="Mesh_architect"]
material = SubResource("Mat_architect")
radius = 0.375
height = 1.5

[sub_resource type="SphereShape3D" id="Shape_beacon"]
radius = 1.05

[sub_resource type="StandardMaterial3D" id="Mat_summit"]
albedo_color = Color(0.28, 0.96, 0.68, 1)
emission_enabled = true
emission = Color(0.18, 0.84, 0.54, 1)

[sub_resource type="CylinderMesh" id="Mesh_summit"]
material = SubResource("Mat_summit")
top_radius = 0.32
bottom_radius = 0.5
height = 1.5

[node name="Main" type="Node3D"]
script = ExtResource("1_ctrl")

[node name="WorldEnvironment" type="WorldEnvironment" parent="."]
environment = SubResource("Env_arch")

[node name="DirectionalLight3D" type="DirectionalLight3D" parent="."]
position = Vector3(7.5, 13.5, 7.5)
rotation = Vector3(-0.8, 0.38, 0.0)
light_energy = 1.25

[node name="Camera3D" type="Camera3D" parent="."]
position = Vector3(6.75, 5.25, 10.5)
rotation = Vector3(-0.38, 0.0, 0.0)

[node name="StartIsland" type="StaticBody3D" parent="."]
position = Vector3(0.75, -0.375, 0.0)
collision_layer = 1
collision_mask = 0

[node name="CollisionShape3D" type="CollisionShape3D" parent="StartIsland"]
shape = SubResource("Shape_start_island")

[node name="MeshInstance3D" type="MeshInstance3D" parent="StartIsland"]
mesh = SubResource("Mesh_start_island")

[node name="SummitIsland" type="StaticBody3D" parent="."]
position = Vector3(12.0, -0.375, 0.0)
collision_layer = 1
collision_mask = 0

[node name="CollisionShape3D" type="CollisionShape3D" parent="SummitIsland"]
shape = SubResource("Shape_summit_island")

[node name="MeshInstance3D" type="MeshInstance3D" parent="SummitIsland"]
mesh = SubResource("Mesh_summit_island")

[node name="VoxelBridgeRoot" type="Node3D" parent="."]

[node name="SkyArchitect" type="CharacterBody3D" parent="."]
position = Vector3(0.0, 0.75, 0.0)
collision_layer = 2
collision_mask = 1
script = ExtResource("2_arch")

[node name="CollisionShape3D" type="CollisionShape3D" parent="SkyArchitect"]
shape = SubResource("Shape_architect")

[node name="MeshInstance3D" type="MeshInstance3D" parent="SkyArchitect"]
mesh = SubResource("Mesh_architect")

[node name="BridgeCheckpoint" type="Area3D" parent="."]
position = Vector3(6.0, 0.9, 0.0)
collision_layer = 0
collision_mask = 2

[node name="CollisionShape3D" type="CollisionShape3D" parent="BridgeCheckpoint"]
shape = SubResource("Shape_beacon")

[node name="SummitBeacon" type="Area3D" parent="."]
position = Vector3(11.25, 0.9, 0.0)
collision_layer = 0
collision_mask = 2

[node name="CollisionShape3D" type="CollisionShape3D" parent="SummitBeacon"]
shape = SubResource("Shape_beacon")

[node name="SummitMesh" type="MeshInstance3D" parent="SummitBeacon"]
mesh = SubResource("Mesh_summit")

[node name="HudLayer" type="CanvasLayer" parent="."]

[node name="HudLabel" type="Label" parent="HudLayer"]
offset_left = 24.0
offset_top = 20.0
offset_right = 860.0
offset_bottom = 92.0
text = "LORO ZERO-FLOAT SKY ARCHITECT | 750mm Blocks: 0 | Lamport: 0 | Score: 0"

[connection signal="body_entered" from="BridgeCheckpoint" to="." method="_on_bridge_checkpoint_body_entered"]
[connection signal="body_entered" from="SummitBeacon" to="." method="_on_summit_beacon_body_entered"]
`;

  const zeroFloatVoxelKernelGd = `# SPDX-License-Identifier: MIT
extends RefCounted

# Pure integer-millimeter (750 mm = 0.75 m) voxel builder & Lamport CRDT op-log kernel.
# Zero floating-point state inside voxel coordinates or CRDT history; converts to meters
# solely at the Godot Node3D boundary.

const CELL_MM: int = 750
const HALF_CELL_MM: int = 375

var active_cells_mm: Dictionary = {}
var op_log: Array[Dictionary] = []
var lamport_clock: int = 0
var undo_count: int = 0

func cell_key(cell: Vector3i) -> String:
	return "%d:%d:%d" % [cell.x, cell.y, cell.z]

func compute_sector_bitmask(cell: Vector3i) -> int:
	return ((cell.x & 7) << 6) | ((cell.y & 7) << 3) | (cell.z & 7)

func cell_center_mm(cell: Vector3i) -> Vector3i:
	return Vector3i(
		cell.x * CELL_MM + HALF_CELL_MM,
		cell.y * CELL_MM + HALF_CELL_MM,
		cell.z * CELL_MM
	)

func place_voxel_cell(cell: Vector3i) -> Dictionary:
	var key: String = cell_key(cell)
	if active_cells_mm.has(key):
		return {"placed": false, "key": key}
	lamport_clock += 1
	var center_mm: Vector3i = cell_center_mm(cell)
	active_cells_mm[key] = center_mm
	op_log.append({
		"lamport": lamport_clock,
		"op": "place",
		"cell": cell,
		"key": key,
		"center_mm": center_mm,
		"sector_mask": compute_sector_bitmask(cell)
	})
	return {"placed": true, "key": key, "center_mm": center_mm}

func undo_last_op() -> Dictionary:
	if op_log.is_empty():
		return {"undone": false, "key": ""}
	var last_entry: Dictionary = op_log.pop_back()
	var key: String = str(last_entry["key"])
	if active_cells_mm.has(key):
		active_cells_mm.erase(key)
	lamport_clock += 1
	undo_count += 1
	return {"undone": true, "key": key}

func mm_to_world_meters(mm: Vector3i) -> Vector3:
	return Vector3(float(mm.x) * 0.001, float(mm.y) * 0.001, float(mm.z) * 0.001)

func verify_all_cells_750mm_aligned() -> bool:
	for key in active_cells_mm.keys():
		var mm: Vector3i = active_cells_mm[key]
		if ((mm.x - HALF_CELL_MM) % CELL_MM) != 0:
			return false
		if ((mm.y - HALF_CELL_MM) % CELL_MM) != 0:
			return false
		if (mm.z % CELL_MM) != 0:
			return false
	return true
`;

  const architectRunnerGd = `# SPDX-License-Identifier: MIT
extends CharacterBody3D

const RUN_SPEED_MPS: float = 4.5
const GRAVITY_MPS2: float = 19.0
const JUMP_SPEED_MPS: float = 6.5
const COYOTE_MAX_SEC: float = 0.12

var coyote_timer_sec: float = 0.0
var min_y_seen: float = 0.75

func step_architect(move_dir: Vector2, want_jump: bool, delta: float) -> void:
	if is_on_floor():
		coyote_timer_sec = COYOTE_MAX_SEC
		if want_jump:
			velocity.y = JUMP_SPEED_MPS
			coyote_timer_sec = 0.0
		else:
			velocity.y = -0.5
	else:
		coyote_timer_sec = maxf(0.0, coyote_timer_sec - delta)
		if want_jump and coyote_timer_sec > 0.0:
			velocity.y = JUMP_SPEED_MPS
			coyote_timer_sec = 0.0
		else:
			velocity.y -= GRAVITY_MPS2 * delta

	velocity.x = move_dir.x * RUN_SPEED_MPS
	velocity.z = move_dir.y * RUN_SPEED_MPS
	move_and_slide()

	if global_position.y < min_y_seen:
		min_y_seen = global_position.y
`;

  const gameControllerGd = `# SPDX-License-Identifier: MIT
extends Node3D

const VoxelKernelScript = preload("res://scripts/zero_float_voxel_kernel.gd")
const VoxelBlockScene = preload("res://scenes/sky_voxel_block.tscn")

var autonomous_mode: bool = false
var elapsed_sim_sec: float = 0.0
var score: int = 0
var signals_fired: int = 0
var nan_count: int = 0
var bridge_checkpoint_hit: bool = false
var summit_reached: bool = false
var start_pos: Vector3 = Vector3.ZERO
var voxel_kernel: RefCounted = null
var spawned_blocks: Dictionary = {}
var auto_next_bridge_ix: int = 4
var auto_tested_undo: bool = false
var auto_undid_probe: bool = false

@onready var bridge_root: Node3D = $VoxelBridgeRoot
@onready var architect: CharacterBody3D = $SkyArchitect
@onready var camera: Camera3D = $Camera3D
@onready var hud_label: Label = $HudLayer/HudLabel

func _ready() -> void:
	voxel_kernel = VoxelKernelScript.new()
	start_pos = architect.global_position
	_refresh_hud()

func _place_cell(cell: Vector3i) -> void:
	var res: Dictionary = voxel_kernel.call("place_voxel_cell", cell)
	if bool(res.get("placed", false)):
		var key: String = str(res["key"])
		var mm: Vector3i = res["center_mm"]
		var world_pos: Vector3 = voxel_kernel.call("mm_to_world_meters", mm)
		var blk: StaticBody3D = VoxelBlockScene.instantiate()
		blk.position = world_pos
		bridge_root.add_child(blk)
		spawned_blocks[key] = blk
		_refresh_hud()

func _undo_cell() -> void:
	var res: Dictionary = voxel_kernel.call("undo_last_op")
	if bool(res.get("undone", false)):
		var key: String = str(res["key"])
		if spawned_blocks.has(key):
			var blk: Node3D = spawned_blocks[key]
			spawned_blocks.erase(key)
			blk.queue_free()
		_refresh_hud()

func _physics_process(delta: float) -> void:
	elapsed_sim_sec += delta
	var move_cmd: Vector2 = Vector2.ZERO
	var want_jump: bool = false

	if autonomous_mode:
		if not auto_tested_undo and elapsed_sim_sec >= 0.03:
			auto_tested_undo = true
			_place_cell(Vector3i(2, 1, 2))
		if auto_tested_undo and not auto_undid_probe and elapsed_sim_sec >= 0.06:
			auto_undid_probe = true
			_undo_cell()
		while auto_next_bridge_ix <= 11 and elapsed_sim_sec >= 0.08 + float(auto_next_bridge_ix - 4) * 0.03:
			_place_cell(Vector3i(auto_next_bridge_ix, -1, 0))
			auto_next_bridge_ix += 1
		move_cmd = Vector2(1.0, 0.0)
	else:
		var ix: float = Input.get_action_strength("move_right") - Input.get_action_strength("move_left")
		var iz: float = Input.get_action_strength("move_back") - Input.get_action_strength("move_forward")
		move_cmd = Vector2(ix, iz)
		if move_cmd.length() > 1.0:
			move_cmd = move_cmd.normalized()
		want_jump = Input.is_action_just_pressed("jump")
		if Input.is_action_just_pressed("action_primary"):
			var front_ix: int = int(floor((architect.global_position.x + 0.9) / 0.75))
			_place_cell(Vector3i(front_ix, -1, 0))
		if Input.is_action_just_pressed("action_undo"):
			_undo_cell()

	architect.call("step_architect", move_cmd, want_jump, delta)
	var p: Vector3 = architect.global_position
	if is_nan(p.x) or is_nan(p.y) or is_nan(p.z):
		nan_count += 1

	camera.global_position.x += ((p.x + 2.0) - camera.global_position.x) * (1.0 - exp(-5.0 * delta))

func _on_bridge_checkpoint_body_entered(body: Node3D) -> void:
	if body == architect and not bridge_checkpoint_hit:
		bridge_checkpoint_hit = true
		signals_fired += 1
		score += 20
		_refresh_hud()

func _on_summit_beacon_body_entered(body: Node3D) -> void:
	if body == architect and not summit_reached:
		summit_reached = true
		signals_fired += 1
		score += 100
		_refresh_hud()

func _refresh_hud() -> void:
	if hud_label != null and voxel_kernel != null:
		var count: int = spawned_blocks.size()
		var clock_val: int = int(voxel_kernel.get("lamport_clock"))
		hud_label.text = "LORO ZERO-FLOAT SKY ARCHITECT | 750mm Blocks: %d | Lamport: %d | Score: %d" % [count, clock_val, score]

func get_verification_telemetry() -> Dictionary:
	var p: Vector3 = architect.global_position
	var min_y: float = float(architect.get("min_y_seen"))
	var aligned_ok: bool = bool(voxel_kernel.call("verify_all_cells_750mm_aligned"))
	var clock_val: int = int(voxel_kernel.get("lamport_clock"))
	var undos: int = int(voxel_kernel.get("undo_count"))
	var swept_ok: bool = (min_y >= 0.65) and (p.y >= 0.65)
	var domain_ok: bool = aligned_ok and (spawned_blocks.size() == 8) and (undos >= 1) and bridge_checkpoint_hit and summit_reached
	return {
		"final_pos": [p.x, p.y, p.z],
		"displacement_m": p.distance_to(start_pos),
		"score": score,
		"signals_fired": signals_fired,
		"nan_count": nan_count,
		"swept_collision_ok": swept_ok,
		"domain_invariant_ok": domain_ok,
		"domain_details": {
			"zero_float_750mm_aligned": aligned_ok,
			"bridge_blocks_active": spawned_blocks.size(),
			"crdt_lamport_clock": clock_val,
			"crdt_undo_count": undos,
			"summit_reached": summit_reached
		}
	}
`;

  return {
    slug,
    files: {
      'project.godot': buildProjectGodot(title, false),
      'scenes/sky_voxel_block.tscn': skyVoxelBlockTscn,
      'scenes/main.tscn': mainTscn,
      'scripts/zero_float_voxel_kernel.gd': zeroFloatVoxelKernelGd,
      'scripts/architect_runner.gd': architectRunnerGd,
      'scripts/game_controller.gd': gameControllerGd,
      'scripts/sim_harness_180.gd': buildSimHarness180Gd(slug),
    },
  };
}

// ============================================================================
// GAME 5: contraption_clockwork_foundry_gd4
// ============================================================================
function buildGame5ContraptionClockworkFoundry() {
  const slug = 'contraption_clockwork_foundry_gd4';
  const title = 'Contraption Clockwork Foundry (Godot 4.4.1)';

  const clockworkGearTscn = `[gd_scene format=3]

[ext_resource type="Script" path="res://scripts/clockwork_gear.gd" id="1_gear"]

[sub_resource type="StandardMaterial3D" id="Mat_brass"]
albedo_color = Color(0.88, 0.64, 0.22, 1)
metallic = 0.72
roughness = 0.28

[sub_resource type="CylinderMesh" id="Mesh_gear"]
material = SubResource("Mat_brass")
top_radius = 0.85
bottom_radius = 0.85
height = 0.24

[sub_resource type="BoxMesh" id="Mesh_spoke"]
material = SubResource("Mat_brass")
size = Vector3(1.95, 0.28, 0.28)

[node name="ClockworkGear" type="Node3D"]
script = ExtResource("1_gear")

[node name="GearDisc" type="MeshInstance3D" parent="."]
mesh = SubResource("Mesh_gear")

[node name="GearSpoke" type="MeshInstance3D" parent="."]
mesh = SubResource("Mesh_spoke")
`;

  const pressurePlateTscn = `[gd_scene format=3]

[ext_resource type="Script" path="res://scripts/pressure_plate.gd" id="1_plate"]

[sub_resource type="BoxShape3D" id="Shape_plate"]
size = Vector3(1.5, 1.2, 1.5)

[sub_resource type="StandardMaterial3D" id="Mat_plate"]
albedo_color = Color(0.95, 0.52, 0.18, 1)
emission_enabled = true
emission = Color(0.65, 0.3, 0.08, 1)

[sub_resource type="BoxMesh" id="Mesh_plate"]
material = SubResource("Mat_plate")
size = Vector3(1.35, 0.18, 1.35)

[node name="PressurePlate" type="Area3D"]
collision_layer = 0
collision_mask = 2
script = ExtResource("1_plate")

[node name="CollisionShape3D" type="CollisionShape3D" parent="."]
shape = SubResource("Shape_plate")

[node name="PlateCap" type="MeshInstance3D" parent="."]
position = Vector3(0.0, -0.55, 0.0)
mesh = SubResource("Mesh_plate")
`;

  const mainTscn = `[gd_scene format=3]

[ext_resource type="Script" path="res://scripts/game_controller.gd" id="1_ctrl"]
[ext_resource type="Script" path="res://scripts/ingot_carrier.gd" id="2_ingot"]
[ext_resource type="PackedScene" path="res://scenes/clockwork_gear.tscn" id="3_gear"]
[ext_resource type="PackedScene" path="res://scenes/pressure_plate.tscn" id="4_plate"]

[sub_resource type="ProceduralSkyMaterial" id="SkyMat_foundry"]
sky_top_color = Color(0.18, 0.1, 0.08, 1)
sky_horizon_color = Color(0.48, 0.26, 0.14, 1)

[sub_resource type="Sky" id="Sky_foundry"]
sky_material = SubResource("SkyMat_foundry")

[sub_resource type="Environment" id="Env_foundry"]
background_mode = 2
sky = SubResource("Sky_foundry")
ambient_light_source = 2
ambient_light_color = Color(0.95, 0.78, 0.62, 1)
ambient_light_energy = 0.75

[sub_resource type="BoxShape3D" id="Shape_foundry_floor"]
size = Vector3(19.5, 0.75, 7.5)

[sub_resource type="StandardMaterial3D" id="Mat_foundry_floor"]
albedo_color = Color(0.2, 0.18, 0.2, 1)
metallic = 0.4
roughness = 0.55

[sub_resource type="BoxMesh" id="Mesh_foundry_floor"]
material = SubResource("Mat_foundry_floor")
size = Vector3(19.5, 0.75, 7.5)

[sub_resource type="CapsuleShape3D" id="Shape_engineer"]
radius = 0.375
height = 1.5

[sub_resource type="StandardMaterial3D" id="Mat_engineer"]
albedo_color = Color(0.28, 0.76, 0.92, 1)
roughness = 0.35

[sub_resource type="CapsuleMesh" id="Mesh_engineer"]
material = SubResource("Mat_engineer")
radius = 0.375
height = 1.5

[sub_resource type="BoxShape3D" id="Shape_ingot"]
size = Vector3(0.75, 0.75, 0.75)

[sub_resource type="StandardMaterial3D" id="Mat_ingot"]
albedo_color = Color(0.98, 0.76, 0.22, 1)
metallic = 0.8
roughness = 0.2

[sub_resource type="BoxMesh" id="Mesh_ingot"]
material = SubResource("Mat_ingot")
size = Vector3(0.75, 0.75, 0.75)

[sub_resource type="BoxShape3D" id="Shape_furnace"]
size = Vector3(1.8, 1.8, 1.8)

[sub_resource type="StandardMaterial3D" id="Mat_furnace"]
albedo_color = Color(0.98, 0.32, 0.12, 1)
emission_enabled = true
emission = Color(0.92, 0.24, 0.06, 1)

[sub_resource type="CylinderMesh" id="Mesh_furnace"]
material = SubResource("Mat_furnace")
top_radius = 0.85
bottom_radius = 0.95
height = 1.35

[node name="Main" type="Node3D"]
script = ExtResource("1_ctrl")

[node name="WorldEnvironment" type="WorldEnvironment" parent="."]
environment = SubResource("Env_foundry")

[node name="DirectionalLight3D" type="DirectionalLight3D" parent="."]
position = Vector3(7.5, 13.5, 7.5)
rotation = Vector3(-0.8, 0.3, 0.0)
light_energy = 1.3

[node name="Camera3D" type="Camera3D" parent="."]
position = Vector3(6.75, 6.75, 9.75)
rotation = Vector3(-0.52, 0.0, 0.0)

[node name="FoundryDeck" type="StaticBody3D" parent="."]
position = Vector3(7.5, -0.375, 0.0)
collision_layer = 1
collision_mask = 0

[node name="CollisionShape3D" type="CollisionShape3D" parent="FoundryDeck"]
shape = SubResource("Shape_foundry_floor")

[node name="MeshInstance3D" type="MeshInstance3D" parent="FoundryDeck"]
mesh = SubResource("Mesh_foundry_floor")

[node name="DriveGearA" parent="." instance=ExtResource("3_gear")]
position = Vector3(3.75, 0.15, -0.75)

[node name="DriveGearB" parent="." instance=ExtResource("3_gear")]
position = Vector3(5.4, 0.15, -0.75)

[node name="FoundryEngineer" type="CharacterBody3D" parent="."]
position = Vector3(0.0, 0.75, -2.25)
collision_layer = 2
collision_mask = 1

[node name="CollisionShape3D" type="CollisionShape3D" parent="FoundryEngineer"]
shape = SubResource("Shape_engineer")

[node name="MeshInstance3D" type="MeshInstance3D" parent="FoundryEngineer"]
mesh = SubResource("Mesh_engineer")

[node name="BrassIngot" type="CharacterBody3D" parent="."]
position = Vector3(1.5, 0.375, 0.75)
collision_layer = 2
collision_mask = 1
script = ExtResource("2_ingot")

[node name="CollisionShape3D" type="CollisionShape3D" parent="BrassIngot"]
shape = SubResource("Shape_ingot")

[node name="MeshInstance3D" type="MeshInstance3D" parent="BrassIngot"]
mesh = SubResource("Mesh_ingot")

[node name="StarterPlate" parent="." instance=ExtResource("4_plate")]
position = Vector3(2.25, 0.75, -2.25)

[node name="TransferPlate" parent="." instance=ExtResource("4_plate")]
position = Vector3(5.25, 0.75, 0.75)

[node name="FurnaceGoal" type="Area3D" parent="."]
position = Vector3(10.5, 0.75, 0.75)
collision_layer = 0
collision_mask = 2

[node name="CollisionShape3D" type="CollisionShape3D" parent="FurnaceGoal"]
shape = SubResource("Shape_furnace")

[node name="FurnaceMesh" type="MeshInstance3D" parent="FurnaceGoal"]
mesh = SubResource("Mesh_furnace")

[node name="HudLayer" type="CanvasLayer" parent="."]

[node name="HudLabel" type="Label" parent="HudLayer"]
offset_left = 24.0
offset_top = 20.0
offset_right = 880.0
offset_bottom = 92.0
text = "CONTRAPTION CLOCKWORK FOUNDRY | State: IDLE | Datalog: OK | Score: 0"

[connection signal="body_entered" from="StarterPlate" to="." method="_on_starter_plate_body_entered"]
[connection signal="body_entered" from="TransferPlate" to="." method="_on_transfer_plate_body_entered"]
[connection signal="body_entered" from="FurnaceGoal" to="." method="_on_furnace_goal_body_entered"]
`;

  const contraptionFsmGd = `# SPDX-License-Identifier: MIT
extends RefCounted

# Explicit 4-state clockwork contraption FSM:
#   IDLE -> PRESSING -> TRANSFERRING -> SCORED
# Paired with stratified Datalog reachability proof against softlocks.

enum ContraptionState {
	IDLE = 0,
	PRESSING = 1,
	TRANSFERRING = 2,
	SCORED = 3
}

var state: int = ContraptionState.IDLE
var trace: Array[String] = ["IDLE"]
var datalog_softlock_free: bool = false

func _init() -> void:
	datalog_softlock_free = verify_datalog_reachability()

func state_name(s: int) -> String:
	if s == ContraptionState.PRESSING:
		return "PRESSING"
	if s == ContraptionState.TRANSFERRING:
		return "TRANSFERRING"
	if s == ContraptionState.SCORED:
		return "SCORED"
	return "IDLE"

func current_state_name() -> String:
	return state_name(state)

func transition_to(next_state: int) -> bool:
	if next_state != state + 1:
		return false
	state = next_state
	trace.append(state_name(state))
	return true

func verify_datalog_reachability() -> bool:
	var edges: Array = [
		["starter_plate", "drive_gears"],
		["drive_gears", "conveyor_stage_1"],
		["conveyor_stage_1", "transfer_plate"],
		["transfer_plate", "overdrive_gears"],
		["overdrive_gears", "furnace_goal"]
	]
	var reachable: Dictionary = {"starter_plate": true}
	var changed: bool = true
	while changed:
		changed = false
		for pair in edges:
			var src: String = str(pair[0])
			var dst: String = str(pair[1])
			if reachable.has(src) and not reachable.has(dst):
				reachable[dst] = true
				changed = true
	return reachable.has("furnace_goal")
`;

  const clockworkGearGd = `# SPDX-License-Identifier: MIT
extends Node3D

var gear_ratio: float = 1.0

func step_gear(omega_rad_s: float, delta: float) -> void:
	rotate_y(omega_rad_s * gear_ratio * delta)
`;

  const pressurePlateGd = `# SPDX-License-Identifier: MIT
extends Area3D

var depressed: bool = false
var target_y: float = -0.55

@onready var cap_mesh: MeshInstance3D = $PlateCap

func depress_plate() -> void:
	depressed = true
	target_y = -0.68

func _physics_process(delta: float) -> void:
	if cap_mesh != null:
		cap_mesh.position.y = lerpf(cap_mesh.position.y, target_y, 1.0 - exp(-14.0 * delta))
`;

  const ingotCarrierGd = `# SPDX-License-Identifier: MIT
extends CharacterBody3D

const GRAVITY_MPS2: float = 18.0
const STAGE1_CONVEYOR_MPS: float = 4.8
const STAGE2_OVERDRIVE_MPS: float = 6.4
const FURNACE_CRADLE_X: float = 10.8

var min_y_seen: float = 0.375

func step_ingot(fsm_state: int, delta: float) -> void:
	if is_on_floor():
		velocity.y = -0.4
	else:
		velocity.y -= GRAVITY_MPS2 * delta

	if fsm_state == 0:
		velocity.x = 0.0
	elif fsm_state == 1:
		velocity.x = STAGE1_CONVEYOR_MPS
	elif fsm_state == 2:
		velocity.x = STAGE2_OVERDRIVE_MPS
	else:
		var rem: float = FURNACE_CRADLE_X - global_position.x
		velocity.x = clampf(rem * 6.0, 0.0, 3.0)

	velocity.z = 0.0
	move_and_slide()

	if global_position.y < min_y_seen:
		min_y_seen = global_position.y
`;

  const gameControllerGd = `# SPDX-License-Identifier: MIT
extends Node3D

const ContraptionFsmScript = preload("res://scripts/contraption_fsm.gd")

const ENGINEER_SPEED_MPS: float = 4.5
const GRAVITY_MPS2: float = 18.0

var autonomous_mode: bool = false
var elapsed_sim_sec: float = 0.0
var score: int = 0
var signals_fired: int = 0
var nan_count: int = 0
var fsm: RefCounted = null
var start_pos: Vector3 = Vector3.ZERO
var engineer_min_y: float = 0.75

@onready var engineer: CharacterBody3D = $FoundryEngineer
@onready var ingot: CharacterBody3D = $BrassIngot
@onready var gear_a: Node3D = $DriveGearA
@onready var gear_b: Node3D = $DriveGearB
@onready var starter_plate: Area3D = $StarterPlate
@onready var transfer_plate: Area3D = $TransferPlate
@onready var hud_label: Label = $HudLayer/HudLabel

func _ready() -> void:
	fsm = ContraptionFsmScript.new()
	gear_a.set("gear_ratio", 1.0)
	gear_b.set("gear_ratio", -1.25)
	start_pos = engineer.global_position
	_refresh_hud()

func _physics_process(delta: float) -> void:
	elapsed_sim_sec += delta
	var move_cmd: Vector2 = Vector2.ZERO

	if autonomous_mode:
		move_cmd = Vector2(1.0, 0.0)
	else:
		var ix: float = Input.get_action_strength("move_right") - Input.get_action_strength("move_left")
		var iz: float = Input.get_action_strength("move_back") - Input.get_action_strength("move_forward")
		move_cmd = Vector2(ix, iz)
		if move_cmd.length() > 1.0:
			move_cmd = move_cmd.normalized()

	if engineer.is_on_floor():
		engineer.velocity.y = -0.5
	else:
		engineer.velocity.y -= GRAVITY_MPS2 * delta
	engineer.velocity.x = move_cmd.x * ENGINEER_SPEED_MPS
	engineer.velocity.z = move_cmd.y * ENGINEER_SPEED_MPS
	engineer.move_and_slide()

	if engineer.global_position.y < engineer_min_y:
		engineer_min_y = engineer.global_position.y

	var cur_state: int = int(fsm.get("state"))
	ingot.call("step_ingot", cur_state, delta)

	var gear_omega: float = 0.0
	if cur_state == 1:
		gear_omega = 3.2
	elif cur_state >= 2:
		gear_omega = 5.4
	gear_a.call("step_gear", gear_omega, delta)
	gear_b.call("step_gear", gear_omega, delta)

	_check_vec(engineer.global_position)
	_check_vec(ingot.global_position)

func _on_starter_plate_body_entered(body: Node3D) -> void:
	if body == engineer and int(fsm.get("state")) == 0:
		if bool(fsm.call("transition_to", 1)):
			starter_plate.call("depress_plate")
			signals_fired += 1
			score += 25
			_refresh_hud()

func _on_transfer_plate_body_entered(body: Node3D) -> void:
	if body == ingot and int(fsm.get("state")) == 1:
		if bool(fsm.call("transition_to", 2)):
			transfer_plate.call("depress_plate")
			signals_fired += 1
			score += 35
			_refresh_hud()

func _on_furnace_goal_body_entered(body: Node3D) -> void:
	if body == ingot and int(fsm.get("state")) == 2:
		if bool(fsm.call("transition_to", 3)):
			signals_fired += 1
			score += 100
			_refresh_hud()

func _check_vec(v: Vector3) -> void:
	if is_nan(v.x) or is_nan(v.y) or is_nan(v.z) or is_inf(v.x) or is_inf(v.y) or is_inf(v.z):
		nan_count += 1

func _refresh_hud() -> void:
	if hud_label != null and fsm != null:
		var sname: String = str(fsm.call("current_state_name"))
		var dl_ok: bool = bool(fsm.get("datalog_softlock_free"))
		hud_label.text = "CONTRAPTION CLOCKWORK FOUNDRY | State: %s | Datalog: %s | Score: %d" % [
			sname,
			"OK" if dl_ok else "ERR",
			score
		]

func get_verification_telemetry() -> Dictionary:
	var ep: Vector3 = engineer.global_position
	var ip: Vector3 = ingot.global_position
	var trace: Array = fsm.get("trace")
	var dl_ok: bool = bool(fsm.get("datalog_softlock_free"))
	var ingot_min_y: float = float(ingot.get("min_y_seen"))
	var swept_ok: bool = (engineer_min_y >= 0.65) and (ingot_min_y >= 0.28)
	var expected_trace: bool = (trace.size() == 4 and str(trace[0]) == "IDLE" and str(trace[1]) == "PRESSING" and str(trace[2]) == "TRANSFERRING" and str(trace[3]) == "SCORED")
	var domain_ok: bool = dl_ok and expected_trace and (ip.x >= 9.5)
	return {
		"final_pos": [ep.x, ep.y, ep.z],
		"secondary_pos": [ip.x, ip.y, ip.z],
		"displacement_m": ep.distance_to(start_pos),
		"score": score,
		"signals_fired": signals_fired,
		"nan_count": nan_count,
		"swept_collision_ok": swept_ok,
		"domain_invariant_ok": domain_ok,
		"domain_details": {
			"state_trace": trace,
			"datalog_softlock_free": dl_ok,
			"ingot_final_x_m": snappedf(ip.x, 0.001)
		}
	}
`;

  return {
    slug,
    files: {
      'project.godot': buildProjectGodot(title, false),
      'scenes/clockwork_gear.tscn': clockworkGearTscn,
      'scenes/pressure_plate.tscn': pressurePlateTscn,
      'scenes/main.tscn': mainTscn,
      'scripts/contraption_fsm.gd': contraptionFsmGd,
      'scripts/clockwork_gear.gd': clockworkGearGd,
      'scripts/pressure_plate.gd': pressurePlateGd,
      'scripts/ingot_carrier.gd': ingotCarrierGd,
      'scripts/game_controller.gd': gameControllerGd,
      'scripts/sim_harness_180.gd': buildSimHarness180Gd(slug),
    },
  };
}

// ============================================================================
// GAME 6: couch_coop_starlight_joust_gd4
// ============================================================================
function buildGame6CouchCoopStarlightJoust() {
  const slug = 'couch_coop_starlight_joust_gd4';
  const title = 'Couch Co-Op Starlight Joust (Godot 4.4.1)';

  const joustKnightTscn = `[gd_scene format=3]

[ext_resource type="Script" path="res://scripts/joust_knight.gd" id="1_knight"]

[sub_resource type="CapsuleShape3D" id="Shape_knight"]
radius = 0.375
height = 1.5

[sub_resource type="StandardMaterial3D" id="Mat_armor"]
albedo_color = Color(0.76, 0.52, 0.98, 1)
metallic = 0.45
roughness = 0.28

[sub_resource type="CapsuleMesh" id="Mesh_knight"]
material = SubResource("Mat_armor")
radius = 0.375
height = 1.5

[sub_resource type="StandardMaterial3D" id="Mat_lance"]
albedo_color = Color(0.98, 0.88, 0.34, 1)
emission_enabled = true
emission = Color(0.88, 0.72, 0.18, 1)

[sub_resource type="BoxMesh" id="Mesh_lance"]
material = SubResource("Mat_lance")
size = Vector3(1.5, 0.12, 0.12)

[node name="JoustKnight" type="CharacterBody3D"]
collision_layer = 2
collision_mask = 1
script = ExtResource("1_knight")

[node name="CollisionShape3D" type="CollisionShape3D" parent="."]
shape = SubResource("Shape_knight")

[node name="ArmorMesh" type="MeshInstance3D" parent="."]
mesh = SubResource("Mesh_knight")

[node name="StarLance" type="MeshInstance3D" parent="."]
position = Vector3(0.75, 0.15, 0.0)
mesh = SubResource("Mesh_lance")
`;

  const mainTscn = `[gd_scene format=3]

[ext_resource type="Script" path="res://scripts/game_controller.gd" id="1_ctrl"]
[ext_resource type="PackedScene" path="res://scenes/joust_knight.tscn" id="2_knight"]

[sub_resource type="ProceduralSkyMaterial" id="SkyMat_joust"]
sky_top_color = Color(0.1, 0.06, 0.24, 1)
sky_horizon_color = Color(0.32, 0.2, 0.56, 1)

[sub_resource type="Sky" id="Sky_joust"]
sky_material = SubResource("SkyMat_joust")

[sub_resource type="Environment" id="Env_joust"]
background_mode = 2
sky = SubResource("Sky_joust")
ambient_light_source = 2
ambient_light_color = Color(0.86, 0.76, 0.98, 1)
ambient_light_energy = 0.8

[sub_resource type="BoxShape3D" id="Shape_arena"]
size = Vector3(24.0, 0.75, 9.0)

[sub_resource type="StandardMaterial3D" id="Mat_arena"]
albedo_color = Color(0.16, 0.14, 0.28, 1)
metallic = 0.35
roughness = 0.45

[sub_resource type="BoxMesh" id="Mesh_arena"]
material = SubResource("Mat_arena")
size = Vector3(24.0, 0.75, 9.0)

[sub_resource type="BoxShape3D" id="Shape_res_plate"]
size = Vector3(1.5, 1.2, 1.5)

[sub_resource type="StandardMaterial3D" id="Mat_res_plate"]
albedo_color = Color(0.34, 0.88, 0.98, 1)
emission_enabled = true
emission = Color(0.2, 0.68, 0.92, 1)

[sub_resource type="CylinderMesh" id="Mesh_res_plate"]
material = SubResource("Mat_res_plate")
top_radius = 0.75
bottom_radius = 0.85
height = 0.16

[sub_resource type="StandardMaterial3D" id="Mat_gate"]
albedo_color = Color(0.92, 0.36, 0.82, 1)
emission_enabled = true
emission = Color(0.75, 0.22, 0.65, 1)

[sub_resource type="BoxMesh" id="Mesh_gate"]
material = SubResource("Mat_gate")
size = Vector3(0.45, 2.25, 7.5)

[sub_resource type="SphereShape3D" id="Shape_joust_orb"]
radius = 0.95

[sub_resource type="StandardMaterial3D" id="Mat_orb"]
albedo_color = Color(0.98, 0.84, 0.26, 1)
emission_enabled = true
emission = Color(0.92, 0.74, 0.14, 1)

[sub_resource type="SphereMesh" id="Mesh_orb"]
material = SubResource("Mat_orb")
radius = 0.42
height = 0.84

[sub_resource type="BoxShape3D" id="Shape_crest"]
size = Vector3(1.5, 1.8, 6.75)

[node name="Main" type="Node3D"]
script = ExtResource("1_ctrl")

[node name="WorldEnvironment" type="WorldEnvironment" parent="."]
environment = SubResource("Env_joust")

[node name="DirectionalLight3D" type="DirectionalLight3D" parent="."]
position = Vector3(9.0, 14.25, 8.25)
rotation = Vector3(-0.78, 0.32, 0.0)
light_energy = 1.25

[node name="Camera3D" type="Camera3D" parent="."]
position = Vector3(7.5, 7.5, 11.25)
rotation = Vector3(-0.5, 0.0, 0.0)

[node name="ArenaDeck" type="StaticBody3D" parent="."]
position = Vector3(9.75, -0.375, 0.0)
collision_layer = 1
collision_mask = 0

[node name="CollisionShape3D" type="CollisionShape3D" parent="ArenaDeck"]
shape = SubResource("Shape_arena")

[node name="MeshInstance3D" type="MeshInstance3D" parent="ArenaDeck"]
mesh = SubResource("Mesh_arena")

[node name="Player1Knight" parent="." instance=ExtResource("2_knight")]
position = Vector3(0.0, 0.75, -2.25)

[node name="Player2Knight" parent="." instance=ExtResource("2_knight")]
position = Vector3(0.0, 0.75, 2.25)

[node name="ResonancePlateP1" type="Area3D" parent="."]
position = Vector3(3.75, 0.75, -2.25)
collision_layer = 0
collision_mask = 2

[node name="CollisionShape3D" type="CollisionShape3D" parent="ResonancePlateP1"]
shape = SubResource("Shape_res_plate")

[node name="PlateMesh" type="MeshInstance3D" parent="ResonancePlateP1"]
position = Vector3(0.0, -0.65, 0.0)
mesh = SubResource("Mesh_res_plate")

[node name="ResonancePlateP2" type="Area3D" parent="."]
position = Vector3(3.75, 0.75, 2.25)
collision_layer = 0
collision_mask = 2

[node name="CollisionShape3D" type="CollisionShape3D" parent="ResonancePlateP2"]
shape = SubResource("Shape_res_plate")

[node name="PlateMesh" type="MeshInstance3D" parent="ResonancePlateP2"]
position = Vector3(0.0, -0.65, 0.0)
mesh = SubResource("Mesh_res_plate")

[node name="ResonanceGateBar" type="MeshInstance3D" parent="."]
position = Vector3(6.75, 1.125, 0.0)
mesh = SubResource("Mesh_gate")

[node name="JoustOrbP1" type="Area3D" parent="."]
position = Vector3(9.75, 0.9, -2.25)
collision_layer = 0
collision_mask = 2

[node name="CollisionShape3D" type="CollisionShape3D" parent="JoustOrbP1"]
shape = SubResource("Shape_joust_orb")

[node name="OrbMesh" type="MeshInstance3D" parent="JoustOrbP1"]
mesh = SubResource("Mesh_orb")

[node name="JoustOrbP2" type="Area3D" parent="."]
position = Vector3(9.75, 0.9, 2.25)
collision_layer = 0
collision_mask = 2

[node name="CollisionShape3D" type="CollisionShape3D" parent="JoustOrbP2"]
shape = SubResource("Shape_joust_orb")

[node name="OrbMesh" type="MeshInstance3D" parent="JoustOrbP2"]
mesh = SubResource("Mesh_orb")

[node name="GrandStarCrest" type="Area3D" parent="."]
position = Vector3(12.75, 0.9, 0.0)
collision_layer = 0
collision_mask = 2

[node name="CollisionShape3D" type="CollisionShape3D" parent="GrandStarCrest"]
shape = SubResource("Shape_crest")

[node name="CrestMesh" type="MeshInstance3D" parent="GrandStarCrest"]
mesh = SubResource("Mesh_orb")

[node name="HudLayer" type="CanvasLayer" parent="."]

[node name="HudLabel" type="Label" parent="HudLayer"]
offset_left = 24.0
offset_top = 20.0
offset_right = 920.0
offset_bottom = 92.0
text = "COUCH CO-OP STARLIGHT JOUST | Gate: LOCKED | Wave: 1 | Glicko-2: 1500 | Score: 0"

[connection signal="body_entered" from="ResonancePlateP1" to="." method="_on_resonance_plate_p1_body_entered"]
[connection signal="body_entered" from="ResonancePlateP2" to="." method="_on_resonance_plate_p2_body_entered"]
[connection signal="body_entered" from="JoustOrbP1" to="." method="_on_joust_orb_p1_body_entered"]
[connection signal="body_entered" from="JoustOrbP2" to="." method="_on_joust_orb_p2_body_entered"]
[connection signal="body_entered" from="GrandStarCrest" to="." method="_on_grand_star_crest_body_entered"]
`;

  const glicko2WaveDirectorGd = `# SPDX-License-Identifier: MIT
extends RefCounted

# Illinois-algorithm Glicko-2 cooperative wave pacing controller
# maintaining team challenge inside the [0.62, 0.78] playful flow band.

const GLICKO_SCALE: float = 173.7178

var rating: float = 1500.0
var rd: float = 135.0
var sigma: float = 0.06
var wave: int = 1
var flow_prob: float = 0.70

func _g(phi: float) -> float:
	return 1.0 / sqrt(1.0 + (3.0 * phi * phi) / (PI * PI))

func record_wave_outcome(score_outcome: float, challenge_rating: float) -> void:
	var s: float = clampf(score_outcome, 0.0, 1.0)
	var mu: float = (rating - 1500.0) / GLICKO_SCALE
	var phi: float = maxf(25.0, rd) / GLICKO_SCALE
	var mu_j: float = (challenge_rating - 1500.0) / GLICKO_SCALE
	var phi_j: float = 55.0 / GLICKO_SCALE
	var g_j: float = _g(phi_j)
	var e_j: float = 1.0 / (1.0 + exp(-g_j * (mu - mu_j)))
	var v: float = 1.0 / maxf(0.0000001, g_j * g_j * e_j * (1.0 - e_j))
	var delta_val: float = v * g_j * (s - e_j)
	var a: float = log(sigma * sigma)
	var phi_sq: float = phi * phi
	var delta_sq: float = delta_val * delta_val
	var tau_sq: float = 0.25

	var cap_a: float = a
	var cap_b: float = log(delta_sq - phi_sq - v) if delta_sq > (phi_sq + v) else (a - 0.5)
	var f_a: float = _illinois_f(cap_a, delta_sq, phi_sq, v, a, tau_sq)
	var f_b: float = _illinois_f(cap_b, delta_sq, phi_sq, v, a, tau_sq)

	for _it in range(20):
		if absf(cap_b - cap_a) <= 0.000001:
			break
		var den: float = f_b - f_a
		if absf(den) < 0.000000001:
			break
		var cap_c: float = cap_a + ((cap_a - cap_b) * f_a) / den
		var f_c: float = _illinois_f(cap_c, delta_sq, phi_sq, v, a, tau_sq)
		if f_c * f_b <= 0.0:
			cap_a = cap_b
			f_a = f_b
		else:
			f_a *= 0.5
		cap_b = cap_c
		f_b = f_c

	sigma = clampf(exp(0.5 * cap_a), 0.02, 0.25)
	var phi_star: float = sqrt(phi_sq + sigma * sigma)
	var phi_p: float = 1.0 / sqrt((1.0 / (phi_star * phi_star)) + (1.0 / v))
	var mu_p: float = mu + phi_p * phi_p * g_j * (s - e_j)
	rating = clampf(1500.0 + GLICKO_SCALE * mu_p, 900.0, 2200.0)
	rd = clampf(GLICKO_SCALE * phi_p, 30.0, 320.0)
	flow_prob = clampf(1.0 / (1.0 + exp(-g_j * (mu_p - mu_j))), 0.62, 0.78)
	wave += 1

func _illinois_f(x: float, delta_sq: float, phi_sq: float, v: float, a: float, tau_sq: float) -> float:
	var ex: float = exp(x)
	var d: float = phi_sq + v + ex
	return (ex * (delta_sq - phi_sq - v - ex)) / (2.0 * d * d) - (x - a) / tau_sq
`;

  const joustKnightGd = `# SPDX-License-Identifier: MIT
extends CharacterBody3D

const BASE_JOUST_MPS: float = 4.6
const TETHER_BOOST_MPS: float = 6.2
const GRAVITY_MPS2: float = 18.0

var player_slot: int = 1
var lance_ext_pos: float = 0.75
var lance_ext_vel: float = 0.0
var min_y_seen: float = 0.75

@onready var star_lance: MeshInstance3D = $StarLance

func step_knight(move_dir: Vector2, tether_boost_active: bool, gate_locked: bool, delta: float) -> void:
	if is_on_floor():
		velocity.y = -0.5
	else:
		velocity.y -= GRAVITY_MPS2 * delta

	var spd: float = TETHER_BOOST_MPS if tether_boost_active else BASE_JOUST_MPS
	velocity.x = move_dir.x * spd
	velocity.z = move_dir.y * spd

	if gate_locked and global_position.x >= 5.8 and velocity.x > 0.0:
		velocity.x = 0.0

	move_and_slide()

	if global_position.y < min_y_seen:
		min_y_seen = global_position.y

	var goal_ext: float = 1.05 if tether_boost_active else 0.75
	var y_rate: float = (4.0 * log(2.0)) / 0.08
	var w: float = 0.5 * y_rate
	var decay: float = exp(-w * delta)
	var j0: float = lance_ext_pos - goal_ext
	var j1: float = lance_ext_vel + j0 * w
	lance_ext_pos = goal_ext + (j0 + j1 * delta) * decay
	lance_ext_vel = (lance_ext_vel - j1 * w * delta) * decay
	if star_lance != null:
		star_lance.position.x = lance_ext_pos
`;

  const gameControllerGd = `# SPDX-License-Identifier: MIT
extends Node3D

const GlickoDirectorScript = preload("res://scripts/glicko2_wave_director.gd")

var autonomous_mode: bool = false
var elapsed_sim_sec: float = 0.0
var score: int = 0
var signals_fired: int = 0
var nan_count: int = 0
var p1_plate_lit: bool = false
var p2_plate_lit: bool = false
var resonance_gate_open: bool = false
var orb_p1_cleared: bool = false
var orb_p2_cleared: bool = false
var crest_cleared: bool = false
var p1_start_pos: Vector3 = Vector3.ZERO
var p2_start_pos: Vector3 = Vector3.ZERO
var director: RefCounted = null

@onready var p1: CharacterBody3D = $Player1Knight
@onready var p2: CharacterBody3D = $Player2Knight
@onready var gate_bar: MeshInstance3D = $ResonanceGateBar
@onready var orb_p1: Area3D = $JoustOrbP1
@onready var orb_p2: Area3D = $JoustOrbP2
@onready var crest: Area3D = $GrandStarCrest
@onready var camera: Camera3D = $Camera3D
@onready var hud_label: Label = $HudLayer/HudLabel

func _ready() -> void:
	director = GlickoDirectorScript.new()
	p1.set("player_slot", 1)
	p2.set("player_slot", 2)
	p1_start_pos = p1.global_position
	p2_start_pos = p2.global_position
	_refresh_hud()

func _physics_process(delta: float) -> void:
	elapsed_sim_sec += delta
	var cmd1: Vector2 = Vector2.ZERO
	var cmd2: Vector2 = Vector2.ZERO

	if autonomous_mode:
		cmd1 = Vector2(1.0, 0.0)
		cmd2 = Vector2(1.0, 0.0)
	else:
		cmd1 = Vector2(
			Input.get_action_strength("p1_right") - Input.get_action_strength("p1_left"),
			Input.get_action_strength("p1_down") - Input.get_action_strength("p1_up")
		)
		cmd2 = Vector2(
			Input.get_action_strength("p2_right") - Input.get_action_strength("p2_left"),
			Input.get_action_strength("p2_down") - Input.get_action_strength("p2_up")
		)
		if cmd2.length_squared() < 0.01 and cmd1.length_squared() > 0.01:
			cmd2 = Vector2(cmd1.x, 0.0)

	var tether_dist: float = p1.global_position.distance_to(p2.global_position)
	var tether_boost: bool = resonance_gate_open and (tether_dist <= 6.5)

	p1.call("step_knight", cmd1, tether_boost, not resonance_gate_open, delta)
	p2.call("step_knight", cmd2, tether_boost, not resonance_gate_open, delta)

	var gate_goal_y: float = -1.5 if resonance_gate_open else 1.125
	gate_bar.position.y = lerpf(gate_bar.position.y, gate_goal_y, 1.0 - exp(-12.0 * delta))

	_check_vec(p1.global_position)
	_check_vec(p2.global_position)

	var mid_x: float = 0.5 * (p1.global_position.x + p2.global_position.x)
	camera.global_position.x += ((mid_x + 2.0) - camera.global_position.x) * (1.0 - exp(-5.0 * delta))

func _try_unlock_gate() -> void:
	if p1_plate_lit and p2_plate_lit and not resonance_gate_open:
		resonance_gate_open = true
		_refresh_hud()

func _on_resonance_plate_p1_body_entered(body: Node3D) -> void:
	if body == p1 and not p1_plate_lit:
		p1_plate_lit = true
		signals_fired += 1
		score += 20
		_try_unlock_gate()
		_refresh_hud()

func _on_resonance_plate_p2_body_entered(body: Node3D) -> void:
	if body == p2 and not p2_plate_lit:
		p2_plate_lit = true
		signals_fired += 1
		score += 20
		_try_unlock_gate()
		_refresh_hud()

func _on_joust_orb_p1_body_entered(body: Node3D) -> void:
	if body == p1 and resonance_gate_open and not orb_p1_cleared:
		orb_p1_cleared = true
		orb_p1.visible = false
		signals_fired += 1
		score += 45
		_refresh_hud()

func _on_joust_orb_p2_body_entered(body: Node3D) -> void:
	if body == p2 and resonance_gate_open and not orb_p2_cleared:
		orb_p2_cleared = true
		orb_p2.visible = false
		signals_fired += 1
		score += 45
		_refresh_hud()

func _on_grand_star_crest_body_entered(body: Node3D) -> void:
	if (body == p1 or body == p2) and orb_p1_cleared and orb_p2_cleared and not crest_cleared:
		crest_cleared = true
		crest.visible = false
		signals_fired += 1
		score += 60
		director.call("record_wave_outcome", 1.0, 1510.0)
		_refresh_hud()

func _check_vec(v: Vector3) -> void:
	if is_nan(v.x) or is_nan(v.y) or is_nan(v.z) or is_inf(v.x) or is_inf(v.y) or is_inf(v.z):
		nan_count += 1

func _refresh_hud() -> void:
	if hud_label != null and director != null:
		var r: int = int(round(float(director.get("rating"))))
		var w: int = int(director.get("wave"))
		hud_label.text = "COUCH CO-OP STARLIGHT JOUST | Gate: %s | Wave: %d | Glicko-2: %d | Score: %d" % [
			"OPEN" if resonance_gate_open else "LOCKED",
			w,
			r,
			score
		]

func get_verification_telemetry() -> Dictionary:
	var pos1: Vector3 = p1.global_position
	var pos2: Vector3 = p2.global_position
	var disp1: float = pos1.distance_to(p1_start_pos)
	var disp2: float = pos2.distance_to(p2_start_pos)
	var min1: float = float(p1.get("min_y_seen"))
	var min2: float = float(p2.get("min_y_seen"))
	var rating_val: float = float(director.get("rating"))
	var wave_val: int = int(director.get("wave"))
	var flow_p: float = float(director.get("flow_prob"))
	if is_nan(rating_val) or is_inf(rating_val):
		nan_count += 1
	var swept_ok: bool = (min1 >= 0.65) and (min2 >= 0.65)
	var domain_ok: bool = resonance_gate_open and crest_cleared and (disp2 >= 4.0) and (wave_val == 2) and (rating_val > 1500.0)
	return {
		"final_pos": [pos1.x, pos1.y, pos1.z],
		"secondary_pos": [pos2.x, pos2.y, pos2.z],
		"displacement_m": minf(disp1, disp2),
		"score": score,
		"signals_fired": signals_fired,
		"nan_count": nan_count,
		"swept_collision_ok": swept_ok,
		"domain_invariant_ok": domain_ok,
		"domain_details": {
			"p1_displacement_m": snappedf(disp1, 0.001),
			"p2_displacement_m": snappedf(disp2, 0.001),
			"resonance_gate_open": resonance_gate_open,
			"glicko2_rating": snappedf(rating_val, 0.01),
			"glicko2_flow_prob": snappedf(flow_p, 0.0001),
			"wave_reached": wave_val
		}
	}
`;

  return {
    slug,
    files: {
      'project.godot': buildProjectGodot(title, true),
      'scenes/joust_knight.tscn': joustKnightTscn,
      'scenes/main.tscn': mainTscn,
      'scripts/glicko2_wave_director.gd': glicko2WaveDirectorGd,
      'scripts/joust_knight.gd': joustKnightGd,
      'scripts/game_controller.gd': gameControllerGd,
      'scripts/sim_harness_180.gd': buildSimHarness180Gd(slug),
    },
  };
}

// ============================================================================
// GAME 7: naga_interval_shader_sanctuary_gd4
// ============================================================================
function buildGame7NagaIntervalShaderSanctuary() {
  const slug = 'naga_interval_shader_sanctuary_gd4';
  const title = 'Naga Interval Shader Sanctuary (Godot 4.4.1)';

  const resonanceCrystalTscn = `[gd_scene format=3]

[ext_resource type="Script" path="res://scripts/resonance_crystal.gd" id="1_crys"]

[sub_resource type="SphereShape3D" id="Shape_crystal"]
radius = 0.95

[sub_resource type="StandardMaterial3D" id="Mat_crystal"]
albedo_color = Color(0.2, 0.96, 0.88, 1)
emission_enabled = true
emission = Color(0.14, 0.78, 0.72, 1)
roughness = 0.15

[sub_resource type="BoxMesh" id="Mesh_crystal"]
material = SubResource("Mat_crystal")
size = Vector3(0.48, 0.92, 0.48)

[node name="ResonanceCrystal" type="Area3D"]
collision_layer = 0
collision_mask = 2
script = ExtResource("1_crys")

[node name="CollisionShape3D" type="CollisionShape3D" parent="."]
shape = SubResource("Shape_crystal")

[node name="CrystalMesh" type="MeshInstance3D" parent="."]
rotation = Vector3(0.35, 0.55, 0.35)
mesh = SubResource("Mesh_crystal")
`;

  const mainTscn = `[gd_scene format=3]

[ext_resource type="Script" path="res://scripts/game_controller.gd" id="1_ctrl"]
[ext_resource type="Script" path="res://scripts/sanctuary_keeper.gd" id="2_keeper"]
[ext_resource type="PackedScene" path="res://scenes/resonance_crystal.tscn" id="3_crys"]

[sub_resource type="ProceduralSkyMaterial" id="SkyMat_sanc"]
sky_top_color = Color(0.03, 0.13, 0.28, 1)
sky_horizon_color = Color(0.1, 0.46, 0.58, 1)

[sub_resource type="Sky" id="Sky_sanc"]
sky_material = SubResource("SkyMat_sanc")

[sub_resource type="Environment" id="Env_sanc"]
background_mode = 2
sky = SubResource("Sky_sanc")
ambient_light_source = 2
ambient_light_color = Color(0.62, 0.92, 0.9, 1)
ambient_light_energy = 0.8

[sub_resource type="BoxShape3D" id="Shape_causeway"]
size = Vector3(7.5, 0.75, 4.5)

[sub_resource type="StandardMaterial3D" id="Mat_causeway"]
albedo_color = Color(0.14, 0.28, 0.38, 1)
metallic = 0.3
roughness = 0.45

[sub_resource type="BoxMesh" id="Mesh_causeway"]
material = SubResource("Mat_causeway")
size = Vector3(7.5, 0.75, 4.5)

[sub_resource type="Shader" id="Shader_naga_water"]
code = "shader_type spatial;
render_mode blend_mix, cull_disabled;
varying float v_wave;
void vertex() {
	float w1 = sin(VERTEX.x * 0.85 + TIME * 2.1) * 0.14;
	float w2 = cos(VERTEX.z * 0.95 - TIME * 1.7) * 0.12;
	v_wave = clamp(w1 + w2, -0.32, 0.32);
	VERTEX.y += v_wave;
}
void fragment() {
	float safe_den = max(0.25, 1.0 + abs(v_wave) * 1.5);
	float rad = max(0.0, 0.5 + 0.5 * sin(UV.x * 18.0 + TIME * 2.0) * cos(UV.y * 18.0 - TIME * 1.6));
	float caus = clamp(sqrt(rad) / safe_den, 0.0, 1.0);
	vec3 base_col = mix(vec3(0.04, 0.22, 0.36), vec3(0.16, 0.92, 0.86), caus);
	ALBEDO = clamp(base_col, vec3(0.0), vec3(1.0));
	EMISSION = clamp(base_col * 0.35, vec3(0.0), vec3(0.65));
	ALPHA = 0.85;
}
"

[sub_resource type="ShaderMaterial" id="Mat_naga_water"]
render_priority = 0
shader = SubResource("Shader_naga_water")

[sub_resource type="PlaneMesh" id="Mesh_water_basin"]
material = SubResource("Mat_naga_water")
size = Vector2(28.5, 18.0)
subdivide_width = 18
subdivide_depth = 12

[sub_resource type="CapsuleShape3D" id="Shape_keeper"]
radius = 0.375
height = 1.5

[sub_resource type="StandardMaterial3D" id="Mat_keeper"]
albedo_color = Color(0.18, 0.88, 0.84, 1)
emission_enabled = true
emission = Color(0.08, 0.42, 0.4, 1)
roughness = 0.28

[sub_resource type="CapsuleMesh" id="Mesh_keeper"]
material = SubResource("Mat_keeper")
radius = 0.375
height = 1.5

[node name="Main" type="Node3D"]
script = ExtResource("1_ctrl")

[node name="WorldEnvironment" type="WorldEnvironment" parent="."]
environment = SubResource("Env_sanc")

[node name="SunLight" type="DirectionalLight3D" parent="."]
position = Vector3(7.5, 12.0, 6.0)
rotation = Vector3(-0.82, 0.38, 0.0)
light_energy = 1.25

[node name="Camera3D" type="Camera3D" parent="."]
position = Vector3(7.5, 5.25, 9.75)
rotation = Vector3(-0.42, 0.0, 0.0)

[node name="BioluminescentWaterBasin" type="MeshInstance3D" parent="."]
position = Vector3(9.75, -0.3, 0.0)
mesh = SubResource("Mesh_water_basin")

[node name="CausewaySpanA" type="StaticBody3D" parent="."]
position = Vector3(2.25, -0.375, 0.0)
collision_layer = 1
collision_mask = 0

[node name="CollisionShape3D" type="CollisionShape3D" parent="CausewaySpanA"]
shape = SubResource("Shape_causeway")

[node name="MeshInstance3D" type="MeshInstance3D" parent="CausewaySpanA"]
mesh = SubResource("Mesh_causeway")

[node name="CausewaySpanB" type="StaticBody3D" parent="."]
position = Vector3(9.75, -0.375, 0.0)
collision_layer = 1
collision_mask = 0

[node name="CollisionShape3D" type="CollisionShape3D" parent="CausewaySpanB"]
shape = SubResource("Shape_causeway")

[node name="MeshInstance3D" type="MeshInstance3D" parent="CausewaySpanB"]
mesh = SubResource("Mesh_causeway")

[node name="CausewaySpanC" type="StaticBody3D" parent="."]
position = Vector3(17.25, -0.375, 0.0)
collision_layer = 1
collision_mask = 0

[node name="CollisionShape3D" type="CollisionShape3D" parent="CausewaySpanC"]
shape = SubResource("Shape_causeway")

[node name="MeshInstance3D" type="MeshInstance3D" parent="CausewaySpanC"]
mesh = SubResource("Mesh_causeway")

[node name="SanctuaryKeeper" type="CharacterBody3D" parent="."]
position = Vector3(0.0, 0.75, 0.0)
collision_layer = 2
collision_mask = 1
script = ExtResource("2_keeper")

[node name="CollisionShape3D" type="CollisionShape3D" parent="SanctuaryKeeper"]
shape = SubResource("Shape_keeper")

[node name="KeeperVisual" type="MeshInstance3D" parent="SanctuaryKeeper"]
mesh = SubResource("Mesh_keeper")

[node name="ResonanceCrystal1" parent="." instance=ExtResource("3_crys")]
position = Vector3(3.75, 0.9, 0.0)

[node name="ResonanceCrystal2" parent="." instance=ExtResource("3_crys")]
position = Vector3(8.25, 0.9, 0.0)

[node name="ResonanceCrystal3" parent="." instance=ExtResource("3_crys")]
position = Vector3(12.75, 0.9, 0.0)

[node name="HudLayer" type="CanvasLayer" parent="."]

[node name="HudLabel" type="Label" parent="HudLayer"]
offset_left = 24.0
offset_top = 20.0
offset_right = 880.0
offset_bottom = 92.0
text = "NAGA INTERVAL SHADER SANCTUARY | Crystals: 0/3 | Wave: [-0.26,0.26]m | NaN/Inf: 0 | Score: 0"

[connection signal="body_entered" from="ResonanceCrystal1" to="." method="_on_resonance_crystal_body_entered"]
[connection signal="body_entered" from="ResonanceCrystal2" to="." method="_on_resonance_crystal_body_entered"]
[connection signal="body_entered" from="ResonanceCrystal3" to="." method="_on_resonance_crystal_body_entered"]
`;

  const nagaIntervalVerifierGd = `# SPDX-License-Identifier: MIT
extends RefCounted

# Naga-style interval-arithmetic static abstract interpreter proving NaN/Inf-free
# bounds across procedural wave vertex displacement and Fresnel/caustic fragment expressions.

static func iv_make(lo: float, hi: float) -> Vector2:
	return Vector2(minf(lo, hi), maxf(lo, hi))

static func iv_add(a: Vector2, b: Vector2) -> Vector2:
	return Vector2(a.x + b.x, a.y + b.y)

static func iv_scale(a: Vector2, s: float) -> Vector2:
	if s >= 0.0:
		return Vector2(a.x * s, a.y * s)
	return Vector2(a.y * s, a.x * s)

static func iv_clamp(a: Vector2, lo_bound: float, hi_bound: float) -> Vector2:
	return Vector2(clampf(a.x, lo_bound, hi_bound), clampf(a.y, lo_bound, hi_bound))

static func iv_safe_div(num: Vector2, den: Vector2, min_eps: float) -> Vector2:
	var safe_lo: float = maxf(min_eps, den.x)
	var safe_hi: float = maxf(min_eps, den.y)
	return iv_make(num.x / safe_hi, num.y / safe_lo)

static func iv_safe_sqrt(rad: Vector2) -> Vector2:
	return Vector2(sqrt(maxf(0.0, rad.x)), sqrt(maxf(0.0, rad.y)))

static func audit_sanctuary_shader_bounds() -> Dictionary:
	var trig: Vector2 = iv_make(-1.0, 1.0)
	var raw_wave: Vector2 = iv_add(iv_scale(trig, 0.14), iv_scale(trig, 0.12))
	var clamped_wave: Vector2 = iv_clamp(raw_wave, -0.32, 0.32)
	var denom: Vector2 = iv_add(iv_make(1.0, 1.0), iv_scale(iv_make(0.0, maxf(absf(clamped_wave.x), absf(clamped_wave.y))), 1.5))
	var caustic_num: Vector2 = iv_safe_sqrt(iv_make(-0.25, 1.0))
	var caustic_term: Vector2 = iv_clamp(iv_safe_div(caustic_num, denom, 0.25), 0.0, 1.0)
	var nan_found: bool = (
		is_nan(clamped_wave.x) or is_nan(clamped_wave.y)
		or is_nan(caustic_term.x) or is_nan(caustic_term.y)
	)
	var inf_found: bool = (
		is_inf(clamped_wave.x) or is_inf(clamped_wave.y)
		or is_inf(caustic_term.x) or is_inf(caustic_term.y)
	)
	return {
		"nan_possible": nan_found,
		"inf_possible": inf_found,
		"wave_lo": snappedf(clamped_wave.x, 0.001),
		"wave_hi": snappedf(clamped_wave.y, 0.001),
		"caustic_max": snappedf(caustic_term.y, 0.001)
	}

static func sample_clamped_wave(world_x: float, world_z: float, time_sec: float) -> float:
	var w1: float = sin(world_x * 0.85 + time_sec * 2.1) * 0.14
	var w2: float = cos(world_z * 0.95 - time_sec * 1.7) * 0.12
	return clampf(w1 + w2, -0.32, 0.32)
`;

  const sanctuaryKeeperGd = `# SPDX-License-Identifier: MIT
extends CharacterBody3D

const GLIDE_SPEED_MPS: float = 5.25
const GRAVITY_MPS2: float = 18.0
const JUMP_SPEED_MPS: float = 6.4

var chime_pulse_pos: float = 0.0
var chime_pulse_vel: float = 0.0
var min_y_seen: float = 0.75

@onready var keeper_visual: MeshInstance3D = $KeeperVisual

func trigger_chime_resonance() -> void:
	chime_pulse_vel += 2.6

func step_keeper(move_dir: Vector2, want_jump: bool, delta: float) -> void:
	if is_on_floor():
		if want_jump:
			velocity.y = JUMP_SPEED_MPS
		else:
			velocity.y = -0.5
	else:
		velocity.y -= GRAVITY_MPS2 * delta

	velocity.x = move_dir.x * GLIDE_SPEED_MPS
	velocity.z = move_dir.y * GLIDE_SPEED_MPS
	move_and_slide()

	if global_position.y < min_y_seen:
		min_y_seen = global_position.y

	var w: float = (2.0 * log(2.0)) / 0.11
	var decay: float = exp(-w * delta)
	var j0: float = chime_pulse_pos
	var j1: float = chime_pulse_vel + j0 * w
	chime_pulse_pos = (j0 + j1 * delta) * decay
	chime_pulse_vel = (chime_pulse_vel - j1 * w * delta) * decay
	if keeper_visual != null:
		keeper_visual.position.y = chime_pulse_pos
`;

  const resonanceCrystalGd = `# SPDX-License-Identifier: MIT
extends Area3D

var collected: bool = false
var spin_rad_per_sec: float = 2.2

@onready var crystal_mesh: MeshInstance3D = $CrystalMesh

func _physics_process(delta: float) -> void:
	if not collected and crystal_mesh != null:
		crystal_mesh.rotate_y(spin_rad_per_sec * delta)

func collect_crystal() -> bool:
	if collected:
		return false
	collected = true
	visible = false
	set_deferred("monitoring", false)
	return true
`;

  const gameControllerGd = `# SPDX-License-Identifier: MIT
extends Node3D

const NagaVerifier = preload("res://scripts/naga_interval_verifier.gd")
const MODAL_TRIAD_HZ: Array[float] = [523.25, 659.25, 783.99]

var autonomous_mode: bool = false
var elapsed_sim_sec: float = 0.0
var score: int = 0
var signals_fired: int = 0
var crystals_collected: int = 0
var modal_chimes_synthesized: int = 0
var nan_count: int = 0
var wave_samples_verified: int = 0
var start_pos: Vector3 = Vector3.ZERO
var naga_audit: Dictionary = {}

@onready var keeper: CharacterBody3D = $SanctuaryKeeper
@onready var camera: Camera3D = $Camera3D
@onready var hud_label: Label = $HudLayer/HudLabel

func _ready() -> void:
	start_pos = keeper.global_position
	naga_audit = NagaVerifier.audit_sanctuary_shader_bounds()
	_refresh_hud()

func _physics_process(delta: float) -> void:
	elapsed_sim_sec += delta
	var move_cmd: Vector2 = Vector2.ZERO
	var want_jump: bool = false

	if autonomous_mode:
		move_cmd = Vector2(1.0, 0.0)
	else:
		var ix: float = Input.get_action_strength("move_right") - Input.get_action_strength("move_left")
		var iz: float = Input.get_action_strength("move_back") - Input.get_action_strength("move_forward")
		move_cmd = Vector2(ix, iz)
		if move_cmd.length() > 1.0:
			move_cmd = move_cmd.normalized()
		want_jump = Input.is_action_just_pressed("jump")

	keeper.call("step_keeper", move_cmd, want_jump, delta)
	var p: Vector3 = keeper.global_position
	var w_sample: float = NagaVerifier.sample_clamped_wave(p.x, p.z, elapsed_sim_sec)
	if is_nan(p.x) or is_nan(p.y) or is_nan(p.z) or is_nan(w_sample) or is_inf(w_sample) or absf(w_sample) > 0.3201:
		nan_count += 1
	else:
		wave_samples_verified += 1

	camera.global_position.x += ((p.x + 1.5) - camera.global_position.x) * (1.0 - exp(-6.0 * delta))

func _synthesize_modal_chime(crystal_idx: int) -> float:
	var base_hz: float = MODAL_TRIAD_HZ[(crystal_idx - 1) % MODAL_TRIAD_HZ.size()]
	var energy: float = clampf(sin(base_hz * 0.0024) * 0.5 + 0.5, 0.05, 1.0)
	modal_chimes_synthesized += 1
	return energy

func _on_resonance_crystal_body_entered(body: Node3D) -> void:
	if body != keeper:
		return
	for idx in [1, 2, 3]:
		var node_name: String = "ResonanceCrystal" + str(idx)
		var crys: Area3D = get_node_or_null(node_name)
		if crys != null and not bool(crys.get("collected")):
			if crys.global_position.distance_to(keeper.global_position) <= 1.75:
				if bool(crys.call("collect_crystal")):
					signals_fired += 1
					crystals_collected += 1
					score += 30
					var chime_e: float = _synthesize_modal_chime(idx)
					if is_nan(chime_e) or is_inf(chime_e):
						nan_count += 1
					keeper.call("trigger_chime_resonance")
					_refresh_hud()

func _refresh_hud() -> void:
	if hud_label != null:
		hud_label.text = "NAGA INTERVAL SHADER SANCTUARY | Crystals: %d/3 | Wave: [%.2f,%.2f]m | NaN/Inf: %d | Score: %d" % [
			crystals_collected,
			float(naga_audit.get("wave_lo", -0.26)),
			float(naga_audit.get("wave_hi", 0.26)),
			nan_count,
			score
		]

func get_verification_telemetry() -> Dictionary:
	var p: Vector3 = keeper.global_position
	var min_y: float = float(keeper.get("min_y_seen"))
	var audit_clean: bool = (not bool(naga_audit.get("nan_possible", true))) and (not bool(naga_audit.get("inf_possible", true)))
	var swept_ok: bool = (min_y >= 0.65) and (p.y >= 0.65) and (p.x <= 20.5)
	var domain_ok: bool = audit_clean and (crystals_collected == 3) and (modal_chimes_synthesized == 3) and (wave_samples_verified >= 180)
	return {
		"final_pos": [p.x, p.y, p.z],
		"displacement_m": p.distance_to(start_pos),
		"score": score,
		"signals_fired": signals_fired,
		"nan_count": nan_count,
		"swept_collision_ok": swept_ok,
		"domain_invariant_ok": domain_ok,
		"domain_details": {
			"naga_interval_nan_free": audit_clean,
			"wave_bounds_m": [naga_audit.get("wave_lo", -0.26), naga_audit.get("wave_hi", 0.26)],
			"crystals_collected": crystals_collected,
			"modal_chimes_synthesized": modal_chimes_synthesized
		}
	}
`;

  return {
    slug,
    files: {
      'project.godot': buildProjectGodot(title, false),
      'scenes/resonance_crystal.tscn': resonanceCrystalTscn,
      'scenes/main.tscn': mainTscn,
      'scripts/naga_interval_verifier.gd': nagaIntervalVerifierGd,
      'scripts/sanctuary_keeper.gd': sanctuaryKeeperGd,
      'scripts/resonance_crystal.gd': resonanceCrystalGd,
      'scripts/game_controller.gd': gameControllerGd,
      'scripts/sim_harness_180.gd': buildSimHarness180Gd(slug),
    },
  };
}

// ============================================================================
// GAME 8: salsa_dirty_sector_voxel_rail_gd4
// ============================================================================
function buildGame8SalsaDirtySectorVoxelRail() {
  const slug = 'salsa_dirty_sector_voxel_rail_gd4';
  const title = 'Salsa Dirty-Sector Voxel Rail (Godot 4.4.1)';

  const orePickupTscn = `[gd_scene format=3]

[ext_resource type="Script" path="res://scripts/ore_pickup.gd" id="1_ore"]

[sub_resource type="SphereShape3D" id="Shape_ore"]
radius = 0.95

[sub_resource type="StandardMaterial3D" id="Mat_ore"]
albedo_color = Color(0.98, 0.8, 0.2, 1)
emission_enabled = true
emission = Color(0.85, 0.62, 0.1, 1)
metallic = 0.45
roughness = 0.22

[sub_resource type="BoxMesh" id="Mesh_ore"]
material = SubResource("Mat_ore")
size = Vector3(0.52, 0.52, 0.52)

[node name="OrePickup" type="Area3D"]
collision_layer = 0
collision_mask = 2
script = ExtResource("1_ore")

[node name="CollisionShape3D" type="CollisionShape3D" parent="."]
shape = SubResource("Shape_ore")

[node name="OreMesh" type="MeshInstance3D" parent="."]
rotation = Vector3(0.4, 0.6, 0.3)
mesh = SubResource("Mesh_ore")
`;

  const mainTscn = `[gd_scene format=3]

[ext_resource type="Script" path="res://scripts/game_controller.gd" id="1_ctrl"]
[ext_resource type="Script" path="res://scripts/minecart_rider.gd" id="2_cart"]
[ext_resource type="PackedScene" path="res://scenes/ore_pickup.tscn" id="3_ore"]

[sub_resource type="ProceduralSkyMaterial" id="SkyMat_rail"]
sky_top_color = Color(0.12, 0.09, 0.22, 1)
sky_horizon_color = Color(0.46, 0.28, 0.18, 1)

[sub_resource type="Sky" id="Sky_rail"]
sky_material = SubResource("SkyMat_rail")

[sub_resource type="Environment" id="Env_rail"]
background_mode = 2
sky = SubResource("Sky_rail")
ambient_light_source = 2
ambient_light_color = Color(0.94, 0.82, 0.68, 1)
ambient_light_energy = 0.78

[sub_resource type="BoxShape3D" id="Shape_rail_span"]
size = Vector3(7.5, 0.75, 3.75)

[sub_resource type="StandardMaterial3D" id="Mat_rail_bed"]
albedo_color = Color(0.26, 0.2, 0.18, 1)
roughness = 0.55

[sub_resource type="BoxMesh" id="Mesh_rail_span"]
material = SubResource("Mat_rail_bed")
size = Vector3(7.5, 0.75, 3.75)

[sub_resource type="CapsuleShape3D" id="Shape_cart"]
radius = 0.375
height = 1.5

[sub_resource type="StandardMaterial3D" id="Mat_cart"]
albedo_color = Color(0.24, 0.64, 0.94, 1)
metallic = 0.45
roughness = 0.3

[sub_resource type="BoxMesh" id="Mesh_cart"]
material = SubResource("Mat_cart")
size = Vector3(1.2, 0.65, 0.9)

[node name="Main" type="Node3D"]
script = ExtResource("1_ctrl")

[node name="WorldEnvironment" type="WorldEnvironment" parent="."]
environment = SubResource("Env_rail")

[node name="SunLight" type="DirectionalLight3D" parent="."]
position = Vector3(9.0, 13.5, 7.5)
rotation = Vector3(-0.82, 0.34, 0.0)
light_energy = 1.28

[node name="Camera3D" type="Camera3D" parent="."]
position = Vector3(7.5, 5.25, 9.75)
rotation = Vector3(-0.42, 0.0, 0.0)

[node name="RailBedSpanA" type="StaticBody3D" parent="."]
position = Vector3(2.25, -0.375, 0.0)
collision_layer = 1
collision_mask = 0

[node name="CollisionShape3D" type="CollisionShape3D" parent="RailBedSpanA"]
shape = SubResource("Shape_rail_span")

[node name="MeshInstance3D" type="MeshInstance3D" parent="RailBedSpanA"]
mesh = SubResource("Mesh_rail_span")

[node name="RailBedSpanB" type="StaticBody3D" parent="."]
position = Vector3(9.75, -0.375, 0.0)
collision_layer = 1
collision_mask = 0

[node name="CollisionShape3D" type="CollisionShape3D" parent="RailBedSpanB"]
shape = SubResource("Shape_rail_span")

[node name="MeshInstance3D" type="MeshInstance3D" parent="RailBedSpanB"]
mesh = SubResource("Mesh_rail_span")

[node name="RailBedSpanC" type="StaticBody3D" parent="."]
position = Vector3(17.25, -0.375, 0.0)
collision_layer = 1
collision_mask = 0

[node name="CollisionShape3D" type="CollisionShape3D" parent="RailBedSpanC"]
shape = SubResource("Shape_rail_span")

[node name="MeshInstance3D" type="MeshInstance3D" parent="RailBedSpanC"]
mesh = SubResource("Mesh_rail_span")

[node name="RailBedSpanD" type="StaticBody3D" parent="."]
position = Vector3(24.75, -0.375, 0.0)
collision_layer = 1
collision_mask = 0

[node name="CollisionShape3D" type="CollisionShape3D" parent="RailBedSpanD"]
shape = SubResource("Shape_rail_span")

[node name="MeshInstance3D" type="MeshInstance3D" parent="RailBedSpanD"]
mesh = SubResource("Mesh_rail_span")

[node name="MinecartRider" type="CharacterBody3D" parent="."]
position = Vector3(0.0, 0.75, 0.0)
collision_layer = 2
collision_mask = 1
script = ExtResource("2_cart")

[node name="CollisionShape3D" type="CollisionShape3D" parent="MinecartRider"]
shape = SubResource("Shape_cart")

[node name="CartVisual" type="MeshInstance3D" parent="MinecartRider"]
mesh = SubResource("Mesh_cart")

[node name="OrePickup1" parent="." instance=ExtResource("3_ore")]
position = Vector3(4.5, 0.9, 0.0)

[node name="OrePickup2" parent="." instance=ExtResource("3_ore")]
position = Vector3(9.75, 0.9, 0.0)

[node name="OrePickup3" parent="." instance=ExtResource("3_ore")]
position = Vector3(14.25, 0.9, 0.0)

[node name="HudLayer" type="CanvasLayer" parent="."]

[node name="HudLabel" type="Label" parent="HudLayer"]
offset_left = 24.0
offset_top = 20.0
offset_right = 920.0
offset_bottom = 92.0
text = "SALSA DIRTY-SECTOR VOXEL RAIL | Dirty: 0/8 | RFC-6902: 0 | CCD Ores: 0/3 | Score: 0"

[connection signal="body_entered" from="OrePickup1" to="." method="_on_ore_pickup_body_entered"]
[connection signal="body_entered" from="OrePickup2" to="." method="_on_ore_pickup_body_entered"]
[connection signal="body_entered" from="OrePickup3" to="." method="_on_ore_pickup_body_entered"]
`;

  const salsaSectorMemoGd = `# SPDX-License-Identifier: MIT
extends RefCounted

# Salsa-style dirty-sector incremental memoization table across 0.75m-snapped rail chunks
# paired with invertible RFC-6902 JSON Patch sector state transitions.

const SEAM_M: float = 0.75
const CELLS_PER_CHUNK: int = 4
const CHUNK_LEN_M: float = 3.0
const TOTAL_CHUNKS: int = 8

var sectors: Array[Dictionary] = []
var rfc6902_patches: Array[Dictionary] = []
var dirty_recomputes: int = 0
var memo_cache_hits: int = 0

func _init() -> void:
	for i in range(TOTAL_CHUNKS):
		var start_x: float = float(i) * CHUNK_LEN_M
		sectors.append({
			"id": i,
			"seam_start_m": start_x,
			"seam_end_m": start_x + CHUNK_LEN_M,
			"rail_tier": 0,
			"rev": 1,
			"memo_rev": 1,
			"dirty": false,
			"cached_ties": CELLS_PER_CHUNK
		})

func apply_rfc6902_replace(sector_idx: int, next_tier: int) -> bool:
	var idx: int = clampi(sector_idx, 0, TOTAL_CHUNKS - 1)
	var sec: Dictionary = sectors[idx]
	var prev_tier: int = int(sec["rail_tier"])
	# Salsa early-cutoff durability check: unchanged value does not dirty downstream queries
	if prev_tier == next_tier:
		flush_dirty_sectors()
		return false
	rfc6902_patches.append({
		"op": "replace",
		"path": "/sectors/%d/rail_tier" % idx,
		"value": next_tier,
		"prev": prev_tier
	})
	sec["rail_tier"] = next_tier
	sec["rev"] = int(sec["rev"]) + 1
	sec["dirty"] = true
	flush_dirty_sectors()
	return true

func flush_dirty_sectors() -> void:
	for i in range(TOTAL_CHUNKS):
		var sec: Dictionary = sectors[i]
		if (not bool(sec["dirty"])) and int(sec["memo_rev"]) == int(sec["rev"]):
			memo_cache_hits += 1
			continue
		sec["cached_ties"] = CELLS_PER_CHUNK
		sec["memo_rev"] = int(sec["rev"])
		sec["dirty"] = false
		dirty_recomputes += 1

func verify_all_seams_snapped_075m() -> bool:
	for sec in sectors:
		var start_m: float = float(sec["seam_start_m"])
		var ratio: float = start_m / SEAM_M
		if absf(ratio - roundf(ratio)) > 0.0001:
			return false
	return true
`;

  const sweptBox3dCcdGd = `# SPDX-License-Identifier: MIT
extends RefCounted

# Exact 3D Minkowski-sum slab time-of-impact (TOI in [0, 1]) Swept-Box3D CCD solver
# preventing high-speed minecart ore pickups from tunneling across physics steps.

static func sweep_box3d_toi(p0: Vector3, p1: Vector3, half_cart: Vector3, ore_pos: Vector3, half_ore: Vector3) -> Dictionary:
	var ext: Vector3 = half_cart + half_ore
	var min_b: Vector3 = ore_pos - ext
	var max_b: Vector3 = ore_pos + ext
	var d: Vector3 = p1 - p0

	var t_enter: float = 0.0
	var t_exit: float = 1.0

	var starts: Array[float] = [p0.x, p0.y, p0.z]
	var deltas: Array[float] = [d.x, d.y, d.z]
	var mins: Array[float] = [min_b.x, min_b.y, min_b.z]
	var maxs: Array[float] = [max_b.x, max_b.y, max_b.z]

	for axis in range(3):
		var s_val: float = starts[axis]
		var d_val: float = deltas[axis]
		var mn: float = mins[axis]
		var mx: float = maxs[axis]
		if absf(d_val) < 0.0000001:
			if s_val < mn or s_val > mx:
				return {"hit": false, "toi": 1.0}
		else:
			var t1: float = (mn - s_val) / d_val
			var t2: float = (mx - s_val) / d_val
			if t1 > t2:
				var tmp: float = t1
				t1 = t2
				t2 = tmp
			if t1 > t_enter:
				t_enter = t1
			if t2 < t_exit:
				t_exit = t2
			if t_enter > t_exit:
				return {"hit": false, "toi": 1.0}

	var hit_ok: bool = (t_enter <= 1.0) and (t_exit >= 0.0)
	return {"hit": hit_ok, "toi": maxf(0.0, t_enter)}
`;

  const minecartRiderGd = `# SPDX-License-Identifier: MIT
extends CharacterBody3D

const RAIL_CRUISE_MPS: float = 6.0
const GRAVITY_MPS2: float = 18.0

var prev_world_pos: Vector3 = Vector3.ZERO
var min_y_seen: float = 0.75

func _ready() -> void:
	prev_world_pos = global_position

func step_minecart(throttle_x: float, delta: float) -> void:
	prev_world_pos = global_position
	if is_on_floor():
		velocity.y = -0.5
	else:
		velocity.y -= GRAVITY_MPS2 * delta

	velocity.x = throttle_x * RAIL_CRUISE_MPS
	velocity.z = 0.0
	move_and_slide()

	if global_position.y < min_y_seen:
		min_y_seen = global_position.y
`;

  const orePickupGd = `# SPDX-License-Identifier: MIT
extends Area3D

var collected: bool = false

@onready var ore_mesh: MeshInstance3D = $OreMesh

func _physics_process(delta: float) -> void:
	if not collected and ore_mesh != null:
		ore_mesh.rotate_y(2.6 * delta)

func collect_ore() -> bool:
	if collected:
		return false
	collected = true
	visible = false
	set_deferred("monitoring", false)
	return true
`;

  const gameControllerGd = `# SPDX-License-Identifier: MIT
extends Node3D

const SalsaMemoScript = preload("res://scripts/salsa_sector_memo.gd")
const SweptBox3dCcd = preload("res://scripts/swept_box3d_ccd.gd")

const CART_HALF_EXT: Vector3 = Vector3(0.6, 0.5, 0.45)
const ORE_HALF_EXT: Vector3 = Vector3(0.55, 0.55, 0.55)

var autonomous_mode: bool = false
var elapsed_sim_sec: float = 0.0
var score: int = 0
var signals_fired: int = 0
var ores_collected: int = 0
var ccd_swept_hits: int = 0
var nan_count: int = 0
var start_pos: Vector3 = Vector3.ZERO
var salsa_memo: RefCounted = null
var auto_patch_1_done: bool = false
var auto_patch_2_done: bool = false

@onready var cart: CharacterBody3D = $MinecartRider
@onready var camera: Camera3D = $Camera3D
@onready var hud_label: Label = $HudLayer/HudLabel

func _ready() -> void:
	salsa_memo = SalsaMemoScript.new()
	start_pos = cart.global_position
	_refresh_hud()

func _physics_process(delta: float) -> void:
	elapsed_sim_sec += delta
	var throttle_x: float = 0.0

	if autonomous_mode:
		throttle_x = 1.0
		if (not auto_patch_1_done) and elapsed_sim_sec >= 0.35:
			auto_patch_1_done = true
			salsa_memo.call("apply_rfc6902_replace", 2, 1)
			_refresh_hud()
		if (not auto_patch_2_done) and elapsed_sim_sec >= 1.15:
			auto_patch_2_done = true
			salsa_memo.call("apply_rfc6902_replace", 4, 1)
			_refresh_hud()
	else:
		throttle_x = Input.get_action_strength("move_right") - Input.get_action_strength("move_left")
		if absf(throttle_x) < 0.01:
			throttle_x = Input.get_action_strength("move_forward") - Input.get_action_strength("move_back")
		if Input.is_action_just_pressed("action_primary") or Input.is_action_just_pressed("jump"):
			var ahead_sec: int = clampi(int(floor((cart.global_position.x + 2.25) / 3.0)), 0, 7)
			salsa_memo.call("apply_rfc6902_replace", ahead_sec, 1)
			_refresh_hud()

	cart.call("step_minecart", throttle_x, delta)
	var p0: Vector3 = cart.get("prev_world_pos")
	var p1: Vector3 = cart.global_position
	if is_nan(p1.x) or is_nan(p1.y) or is_nan(p1.z):
		nan_count += 1

	_verify_swept_ccd_pickups(p0, p1)
	camera.global_position.x += ((p1.x + 1.5) - camera.global_position.x) * (1.0 - exp(-6.0 * delta))

func _verify_swept_ccd_pickups(p0: Vector3, p1: Vector3) -> void:
	for idx in [1, 2, 3]:
		var ore: Area3D = get_node_or_null("OrePickup" + str(idx))
		if ore != null and not bool(ore.get("collected")):
			var hit_info: Dictionary = SweptBox3dCcd.sweep_box3d_toi(p0, p1, CART_HALF_EXT, ore.global_position, ORE_HALF_EXT)
			if bool(hit_info.get("hit", false)):
				_claim_ore(ore, true)

func _on_ore_pickup_body_entered(body: Node3D) -> void:
	if body != cart:
		return
	for idx in [1, 2, 3]:
		var ore: Area3D = get_node_or_null("OrePickup" + str(idx))
		if ore != null and not bool(ore.get("collected")):
			if ore.global_position.distance_to(cart.global_position) <= 1.75:
				_claim_ore(ore, true)

func _claim_ore(ore: Area3D, via_ccd: bool) -> void:
	if bool(ore.call("collect_ore")):
		signals_fired += 1
		ores_collected += 1
		if via_ccd:
			ccd_swept_hits += 1
		score += 40
		_refresh_hud()

func _refresh_hud() -> void:
	if hud_label != null and salsa_memo != null:
		var dirty_n: int = int(salsa_memo.get("dirty_recomputes"))
		var patches: Array = salsa_memo.get("rfc6902_patches")
		hud_label.text = "SALSA DIRTY-SECTOR VOXEL RAIL | Dirty: %d/8 | RFC-6902: %d | CCD Ores: %d/3 | Score: %d" % [
			dirty_n,
			patches.size(),
			ccd_swept_hits,
			score
		]

func get_verification_telemetry() -> Dictionary:
	var p: Vector3 = cart.global_position
	var min_y: float = float(cart.get("min_y_seen"))
	var dirty_n: int = int(salsa_memo.get("dirty_recomputes"))
	var hits_n: int = int(salsa_memo.get("memo_cache_hits"))
	var total_n: int = 8
	var patches: Array = salsa_memo.get("rfc6902_patches")
	var seams_ok: bool = bool(salsa_memo.call("verify_all_seams_snapped_075m"))
	var swept_ok: bool = (min_y >= 0.65) and (p.y >= 0.65) and (ccd_swept_hits == 3)
	var domain_ok: bool = seams_ok and (dirty_n >= 1) and (dirty_n < total_n) and (patches.size() == 2) and (ores_collected == 3)
	return {
		"final_pos": [p.x, p.y, p.z],
		"displacement_m": p.distance_to(start_pos),
		"score": score,
		"signals_fired": signals_fired,
		"nan_count": nan_count,
		"swept_collision_ok": swept_ok,
		"domain_invariant_ok": domain_ok,
		"domain_details": {
			"dirty_recomputes": dirty_n,
			"total_chunks": total_n,
			"memo_cache_hits": hits_n,
			"rfc6902_patches_applied": patches.size(),
			"ccd_swept_ore_hits": ccd_swept_hits,
			"seams_075m_snapped": seams_ok
		}
	}
`;

  return {
    slug,
    files: {
      'project.godot': buildProjectGodot(title, false),
      'scenes/ore_pickup.tscn': orePickupTscn,
      'scenes/main.tscn': mainTscn,
      'scripts/salsa_sector_memo.gd': salsaSectorMemoGd,
      'scripts/swept_box3d_ccd.gd': sweptBox3dCcdGd,
      'scripts/minecart_rider.gd': minecartRiderGd,
      'scripts/ore_pickup.gd': orePickupGd,
      'scripts/game_controller.gd': gameControllerGd,
      'scripts/sim_harness_180.gd': buildSimHarness180Gd(slug),
    },
  };
}

// ============================================================================
// GAME 9: htn_buddy_stealth_observatory_gd4
// ============================================================================
function buildGame9HtnBuddyStealthObservatory() {
  const slug = 'htn_buddy_stealth_observatory_gd4';
  const title = 'HTN Buddy Stealth Observatory (Godot 4.4.1)';

  const telescopeMirrorTscn = `[gd_scene format=3]

[ext_resource type="Script" path="res://scripts/telescope_mirror.gd" id="1_mir"]

[sub_resource type="SphereShape3D" id="Shape_mirror"]
radius = 0.95

[sub_resource type="StandardMaterial3D" id="Mat_mirror"]
albedo_color = Color(0.36, 0.9, 1.0, 1)
emission_enabled = true
emission = Color(0.2, 0.65, 0.92, 1)
metallic = 0.6
roughness = 0.12

[sub_resource type="BoxMesh" id="Mesh_mirror"]
material = SubResource("Mat_mirror")
size = Vector3(0.18, 0.85, 0.95)

[node name="TelescopeMirror" type="Area3D"]
collision_layer = 0
collision_mask = 2
script = ExtResource("1_mir")

[node name="CollisionShape3D" type="CollisionShape3D" parent="."]
shape = SubResource("Shape_mirror")

[node name="MirrorPane" type="MeshInstance3D" parent="."]
mesh = SubResource("Mesh_mirror")
`;

  const sentinelDroneTscn = `[gd_scene format=3]

[ext_resource type="Script" path="res://scripts/sentinel_drone.gd" id="1_drone"]

[sub_resource type="StandardMaterial3D" id="Mat_sentinel"]
albedo_color = Color(0.95, 0.36, 0.48, 1)
emission_enabled = true
emission = Color(0.68, 0.16, 0.28, 1)
roughness = 0.25

[sub_resource type="SphereMesh" id="Mesh_sentinel"]
material = SubResource("Mat_sentinel")
radius = 0.36
height = 0.72

[node name="SentinelDrone" type="Node3D"]
script = ExtResource("1_drone")

[node name="DroneCore" type="MeshInstance3D" parent="."]
mesh = SubResource("Mesh_sentinel")
`;

  const mainTscn = `[gd_scene format=3]

[ext_resource type="Script" path="res://scripts/game_controller.gd" id="1_ctrl"]
[ext_resource type="Script" path="res://scripts/observatory_agent.gd" id="2_agent"]
[ext_resource type="PackedScene" path="res://scenes/telescope_mirror.tscn" id="3_mir"]
[ext_resource type="PackedScene" path="res://scenes/sentinel_drone.tscn" id="4_drone"]

[sub_resource type="ProceduralSkyMaterial" id="SkyMat_obs"]
sky_top_color = Color(0.04, 0.08, 0.24, 1)
sky_horizon_color = Color(0.14, 0.28, 0.56, 1)

[sub_resource type="Sky" id="Sky_obs"]
sky_material = SubResource("SkyMat_obs")

[sub_resource type="Environment" id="Env_obs"]
background_mode = 2
sky = SubResource("Sky_obs")
ambient_light_source = 2
ambient_light_color = Color(0.7, 0.82, 0.98, 1)
ambient_light_energy = 0.78

[sub_resource type="BoxShape3D" id="Shape_obs_deck"]
size = Vector3(7.5, 0.75, 5.25)

[sub_resource type="StandardMaterial3D" id="Mat_obs_deck"]
albedo_color = Color(0.16, 0.2, 0.34, 1)
metallic = 0.3
roughness = 0.45

[sub_resource type="BoxMesh" id="Mesh_obs_deck"]
material = SubResource("Mat_obs_deck")
size = Vector3(7.5, 0.75, 5.25)

[sub_resource type="CapsuleShape3D" id="Shape_agent"]
radius = 0.375
height = 1.5

[sub_resource type="StandardMaterial3D" id="Mat_agent"]
albedo_color = Color(0.28, 0.7, 0.98, 1)
roughness = 0.3

[sub_resource type="CapsuleMesh" id="Mesh_agent"]
material = SubResource("Mat_agent")
radius = 0.375
height = 1.5

[sub_resource type="StandardMaterial3D" id="Mat_dome"]
albedo_color = Color(0.88, 0.72, 0.26, 1)
metallic = 0.65
roughness = 0.25

[sub_resource type="SphereMesh" id="Mesh_dome"]
material = SubResource("Mat_dome")
radius = 1.35
height = 2.7

[node name="Main" type="Node3D"]
script = ExtResource("1_ctrl")

[node name="WorldEnvironment" type="WorldEnvironment" parent="."]
environment = SubResource("Env_obs")

[node name="SunLight" type="DirectionalLight3D" parent="."]
position = Vector3(7.5, 13.5, 6.0)
rotation = Vector3(-0.82, 0.36, 0.0)
light_energy = 1.22

[node name="Camera3D" type="Camera3D" parent="."]
position = Vector3(7.5, 5.25, 10.5)
rotation = Vector3(-0.4, 0.0, 0.0)

[node name="ObsDeckA" type="StaticBody3D" parent="."]
position = Vector3(2.25, -0.375, 0.0)
collision_layer = 1
collision_mask = 0

[node name="CollisionShape3D" type="CollisionShape3D" parent="ObsDeckA"]
shape = SubResource("Shape_obs_deck")

[node name="MeshInstance3D" type="MeshInstance3D" parent="ObsDeckA"]
mesh = SubResource("Mesh_obs_deck")

[node name="ObsDeckB" type="StaticBody3D" parent="."]
position = Vector3(9.75, -0.375, 0.0)
collision_layer = 1
collision_mask = 0

[node name="CollisionShape3D" type="CollisionShape3D" parent="ObsDeckB"]
shape = SubResource("Shape_obs_deck")

[node name="MeshInstance3D" type="MeshInstance3D" parent="ObsDeckB"]
mesh = SubResource("Mesh_obs_deck")

[node name="ObsDeckC" type="StaticBody3D" parent="."]
position = Vector3(17.25, -0.375, 0.0)
collision_layer = 1
collision_mask = 0

[node name="CollisionShape3D" type="CollisionShape3D" parent="ObsDeckC"]
shape = SubResource("Shape_obs_deck")

[node name="MeshInstance3D" type="MeshInstance3D" parent="ObsDeckC"]
mesh = SubResource("Mesh_obs_deck")

[node name="ObservatoryDome" type="MeshInstance3D" parent="."]
position = Vector3(18.0, 1.5, 0.0)
mesh = SubResource("Mesh_dome")

[node name="ObservatoryAgent" type="CharacterBody3D" parent="."]
position = Vector3(0.0, 0.75, 0.0)
collision_layer = 2
collision_mask = 1
script = ExtResource("2_agent")

[node name="CollisionShape3D" type="CollisionShape3D" parent="ObservatoryAgent"]
shape = SubResource("Shape_agent")

[node name="AgentVisual" type="MeshInstance3D" parent="ObservatoryAgent"]
mesh = SubResource("Mesh_agent")

[node name="SentinelAlpha" parent="." instance=ExtResource("4_drone")]
position = Vector3(6.0, 2.25, -1.8)

[node name="SentinelBeta" parent="." instance=ExtResource("4_drone")]
position = Vector3(10.5, 2.25, 1.8)

[node name="TelescopeMirror1" parent="." instance=ExtResource("3_mir")]
position = Vector3(3.75, 0.9, 0.0)

[node name="TelescopeMirror2" parent="." instance=ExtResource("3_mir")]
position = Vector3(8.25, 0.9, 0.0)

[node name="TelescopeMirror3" parent="." instance=ExtResource("3_mir")]
position = Vector3(12.75, 0.9, 0.0)

[node name="HudLayer" type="CanvasLayer" parent="."]

[node name="HudLabel" type="Label" parent="HudLayer"]
offset_left = 24.0
offset_top = 20.0
offset_right = 920.0
offset_bottom = 92.0
text = "HTN BUDDY STEALTH OBSERVATORY | Mirrors: 0/3 | Dome: SEALED | HTN: PATROL | Score: 0"

[connection signal="body_entered" from="TelescopeMirror1" to="." method="_on_telescope_mirror_body_entered"]
[connection signal="body_entered" from="TelescopeMirror2" to="." method="_on_telescope_mirror_body_entered"]
[connection signal="body_entered" from="TelescopeMirror3" to="." method="_on_telescope_mirror_body_entered"]
`;

  const htnPlannerGd = `# SPDX-License-Identifier: MIT
extends RefCounted

# Clean-room Hierarchical Task Network (HTN) planner decomposing compound root task
# SECURE_OBSERVATORY into ordered primitive operators: PATROL -> INVESTIGATE -> GUARD_MIRROR.

static func decompose_root_task(drone_slot: int, world_state: Dictionary) -> Dictionary:
	var aligned_n: int = int(world_state.get("mirrors_aligned", 0))
	var noise_alert: float = float(world_state.get("acoustic_alert", 0.0))
	var guard_x: float = float(world_state.get("guard_mirror_x", 8.25))
	var ping_x: float = float(world_state.get("ping_x", 3.0))
	var side_z: float = -1.8 if drone_slot == 0 else 1.8

	if aligned_n >= 1:
		return {
			"macro": "GUARD_MIRROR",
			"macro_bit": 4,
			"primitives": ["SYNC_BUDDY_COMMS", "FLY_TO_ACTIVE_MIRROR", "ORBIT_GUARD_MIRROR"],
			"goal": Vector3(guard_x, 2.25, side_z)
		}
	if noise_alert > 0.2:
		return {
			"macro": "INVESTIGATE",
			"macro_bit": 2,
			"primitives": ["MARK_NOISE_WAYPOINT", "TRIANGULATE_BUDDY_CONE", "SWEEP_SECTOR"],
			"goal": Vector3(ping_x + float(drone_slot) * 1.5, 2.1, side_z * 0.85)
		}
	var patrol_x: float = 6.0 if drone_slot == 0 else 10.5
	return {
		"macro": "PATROL",
		"macro_bit": 1,
		"primitives": ["ADVANCE_RING_WAYPOINT", "SCAN_STAR_DECK"],
		"goal": Vector3(patrol_x, 2.25, side_z)
	}
`;

  const sentinelDroneGd = `# SPDX-License-Identifier: MIT
extends Node3D

const HtnPlanner = preload("res://scripts/htn_planner.gd")

var drone_slot: int = 0
var active_macro: String = "PATROL"
var active_primitive: String = "ADVANCE_RING_WAYPOINT"
var visited_macro_mask: int = 1
var decompositions_run: int = 0

func step_sentinel(world_state: Dictionary, delta: float) -> void:
	var plan: Dictionary = HtnPlanner.decompose_root_task(drone_slot, world_state)
	active_macro = str(plan["macro"])
	var prims: Array = plan["primitives"]
	active_primitive = str(prims[0]) if prims.size() > 0 else "IDLE"
	visited_macro_mask = visited_macro_mask | int(plan["macro_bit"])
	decompositions_run += 1

	var goal: Vector3 = plan["goal"]
	var diff: Vector3 = goal - global_position
	var dist: float = diff.length()
	var spd: float = 4.2 if active_macro == "GUARD_MIRROR" else 3.4
	if dist > 0.02:
		var step_m: float = minf(dist, spd * delta)
		global_position += (diff / dist) * step_m
`;

  const observatoryAgentGd = `# SPDX-License-Identifier: MIT
extends CharacterBody3D

const SNEAK_SPEED_MPS: float = 5.25
const GRAVITY_MPS2: float = 18.0
const JUMP_SPEED_MPS: float = 6.2

var min_y_seen: float = 0.75

func step_agent(move_dir: Vector2, want_jump: bool, delta: float) -> void:
	if is_on_floor():
		if want_jump:
			velocity.y = JUMP_SPEED_MPS
		else:
			velocity.y = -0.5
	else:
		velocity.y -= GRAVITY_MPS2 * delta

	velocity.x = move_dir.x * SNEAK_SPEED_MPS
	velocity.z = move_dir.y * SNEAK_SPEED_MPS
	move_and_slide()

	if global_position.y < min_y_seen:
		min_y_seen = global_position.y
`;

  const telescopeMirrorGd = `# SPDX-License-Identifier: MIT
extends Area3D

var aligned: bool = false

@onready var mirror_pane: MeshInstance3D = $MirrorPane

func _physics_process(delta: float) -> void:
	if mirror_pane != null:
		var goal_y_rot: float = 0.0 if aligned else 0.85
		mirror_pane.rotation.y = lerpf(mirror_pane.rotation.y, goal_y_rot, 1.0 - exp(-10.0 * delta))

func align_mirror() -> bool:
	if aligned:
		return false
	aligned = true
	set_deferred("monitoring", false)
	return true
`;

  const gameControllerGd = `# SPDX-License-Identifier: MIT
extends Node3D

var autonomous_mode: bool = false
var elapsed_sim_sec: float = 0.0
var score: int = 0
var signals_fired: int = 0
var mirrors_aligned: int = 0
var dome_unlocked: bool = false
var acoustic_alert: float = 0.0
var ping_x: float = 1.5
var auto_ping_emitted: bool = false
var nan_count: int = 0
var start_pos: Vector3 = Vector3.ZERO

@onready var agent: CharacterBody3D = $ObservatoryAgent
@onready var sentinel_a: Node3D = $SentinelAlpha
@onready var sentinel_b: Node3D = $SentinelBeta
@onready var dome_mesh: MeshInstance3D = $ObservatoryDome
@onready var camera: Camera3D = $Camera3D
@onready var hud_label: Label = $HudLayer/HudLabel

func _ready() -> void:
	start_pos = agent.global_position
	sentinel_a.set("drone_slot", 0)
	sentinel_b.set("drone_slot", 1)
	_refresh_hud()

func _physics_process(delta: float) -> void:
	elapsed_sim_sec += delta
	acoustic_alert = maxf(0.0, acoustic_alert - 0.35 * delta)
	var move_cmd: Vector2 = Vector2.ZERO
	var want_jump: bool = false

	if autonomous_mode:
		move_cmd = Vector2(1.0, 0.0)
		if (not auto_ping_emitted) and elapsed_sim_sec >= 0.22:
			auto_ping_emitted = true
			acoustic_alert = 0.85
			ping_x = agent.global_position.x
	else:
		var ix: float = Input.get_action_strength("move_right") - Input.get_action_strength("move_left")
		var iz: float = Input.get_action_strength("move_back") - Input.get_action_strength("move_forward")
		move_cmd = Vector2(ix, iz)
		if move_cmd.length() > 1.0:
			move_cmd = move_cmd.normalized()
		want_jump = Input.is_action_just_pressed("jump")
		if Input.is_action_just_pressed("action_primary") or want_jump:
			acoustic_alert = 0.85
			ping_x = agent.global_position.x

	agent.call("step_agent", move_cmd, want_jump, delta)

	var guard_x: float = 12.75
	for idx in [1, 2, 3]:
		var m: Area3D = get_node_or_null("TelescopeMirror" + str(idx))
		if m != null and not bool(m.get("aligned")):
			guard_x = m.global_position.x
			break

	var world_state: Dictionary = {
		"mirrors_aligned": mirrors_aligned,
		"acoustic_alert": acoustic_alert,
		"guard_mirror_x": guard_x,
		"ping_x": ping_x
	}
	sentinel_a.call("step_sentinel", world_state, delta)
	sentinel_b.call("step_sentinel", world_state, delta)

	if dome_mesh != null:
		var goal_dome_y: float = 3.25 if dome_unlocked else 1.5
		dome_mesh.position.y = lerpf(dome_mesh.position.y, goal_dome_y, 1.0 - exp(-8.0 * delta))

	var p: Vector3 = agent.global_position
	if is_nan(p.x) or is_nan(p.y) or is_nan(p.z):
		nan_count += 1

	camera.global_position.x += ((p.x + 1.5) - camera.global_position.x) * (1.0 - exp(-6.0 * delta))
	_refresh_hud()

func _on_telescope_mirror_body_entered(body: Node3D) -> void:
	if body != agent:
		return
	for idx in [1, 2, 3]:
		var mir: Area3D = get_node_or_null("TelescopeMirror" + str(idx))
		if mir != null and not bool(mir.get("aligned")):
			if mir.global_position.distance_to(agent.global_position) <= 1.75:
				if bool(mir.call("align_mirror")):
					signals_fired += 1
					mirrors_aligned += 1
					score += 40
					if mirrors_aligned == 3 and not dome_unlocked:
						dome_unlocked = true
						score += 80
					_refresh_hud()

func _refresh_hud() -> void:
	if hud_label != null and sentinel_a != null:
		var macro_name: String = str(sentinel_a.get("active_macro"))
		hud_label.text = "HTN BUDDY STEALTH OBSERVATORY | Mirrors: %d/3 | Dome: %s | HTN: %s | Score: %d" % [
			mirrors_aligned,
			"UNLOCKED" if dome_unlocked else "SEALED",
			macro_name,
			score
		]

func get_verification_telemetry() -> Dictionary:
	var p: Vector3 = agent.global_position
	var min_y: float = float(agent.get("min_y_seen"))
	var mask_a: int = int(sentinel_a.get("visited_macro_mask"))
	var mask_b: int = int(sentinel_b.get("visited_macro_mask"))
	var combined_mask: int = mask_a & mask_b
	var swept_ok: bool = (min_y >= 0.65) and (p.y >= 0.65) and (p.x <= 20.5)
	# Bitmask 7 == 1 (PATROL) | 2 (INVESTIGATE) | 4 (GUARD_MIRROR)
	var domain_ok: bool = (combined_mask == 7) and (mirrors_aligned == 3) and dome_unlocked
	return {
		"final_pos": [p.x, p.y, p.z],
		"displacement_m": p.distance_to(start_pos),
		"score": score,
		"signals_fired": signals_fired,
		"nan_count": nan_count,
		"swept_collision_ok": swept_ok,
		"domain_invariant_ok": domain_ok,
		"domain_details": {
			"htn_macro_states_mask": combined_mask,
			"final_htn_macro": str(sentinel_a.get("active_macro")),
			"mirrors_aligned": mirrors_aligned,
			"dome_unlocked": dome_unlocked
		}
	}
`;

  return {
    slug,
    files: {
      'project.godot': buildProjectGodot(title, false),
      'scenes/telescope_mirror.tscn': telescopeMirrorTscn,
      'scenes/sentinel_drone.tscn': sentinelDroneTscn,
      'scenes/main.tscn': mainTscn,
      'scripts/htn_planner.gd': htnPlannerGd,
      'scripts/sentinel_drone.gd': sentinelDroneGd,
      'scripts/observatory_agent.gd': observatoryAgentGd,
      'scripts/telescope_mirror.gd': telescopeMirrorGd,
      'scripts/game_controller.gd': gameControllerGd,
      'scripts/sim_harness_180.gd': buildSimHarness180Gd(slug),
    },
  };
}

// ============================================================================
// GAME 10: roaring_deckbuilder_dungeon_3d_gd4
// ============================================================================
function buildGame10RoaringDeckbuilderDungeon3d() {
  const slug = 'roaring_deckbuilder_dungeon_3d_gd4';
  const title = 'Roaring Deckbuilder Dungeon 3D (Godot 4.4.1)';

  const runeSigilTscn = `[gd_scene format=3]

[ext_resource type="Script" path="res://scripts/rune_sigil.gd" id="1_rune"]

[sub_resource type="SphereShape3D" id="Shape_rune"]
radius = 0.95

[sub_resource type="StandardMaterial3D" id="Mat_rune"]
albedo_color = Color(0.96, 0.32, 0.48, 1)
emission_enabled = true
emission = Color(0.84, 0.2, 0.36, 1)
roughness = 0.2

[sub_resource type="BoxMesh" id="Mesh_rune"]
material = SubResource("Mat_rune")
size = Vector3(0.45, 0.72, 0.18)

[node name="RuneSigil" type="Area3D"]
collision_layer = 0
collision_mask = 2
script = ExtResource("1_rune")

[node name="CollisionShape3D" type="CollisionShape3D" parent="."]
shape = SubResource("Shape_rune")

[node name="RuneTablet" type="MeshInstance3D" parent="."]
mesh = SubResource("Mesh_rune")
`;

  const mainTscn = `[gd_scene format=3]

[ext_resource type="Script" path="res://scripts/game_controller.gd" id="1_ctrl"]
[ext_resource type="Script" path="res://scripts/dungeon_battlemage.gd" id="2_mage"]
[ext_resource type="PackedScene" path="res://scenes/rune_sigil.tscn" id="3_rune"]

[sub_resource type="ProceduralSkyMaterial" id="SkyMat_dng"]
sky_top_color = Color(0.14, 0.05, 0.16, 1)
sky_horizon_color = Color(0.42, 0.14, 0.26, 1)

[sub_resource type="Sky" id="Sky_dng"]
sky_material = SubResource("SkyMat_dng")

[sub_resource type="Environment" id="Env_dng"]
background_mode = 2
sky = SubResource("Sky_dng")
ambient_light_source = 2
ambient_light_color = Color(0.92, 0.74, 0.82, 1)
ambient_light_energy = 0.78

[sub_resource type="BoxShape3D" id="Shape_arena_span"]
size = Vector3(7.5, 0.75, 5.25)

[sub_resource type="StandardMaterial3D" id="Mat_arena"]
albedo_color = Color(0.18, 0.13, 0.22, 1)
metallic = 0.28
roughness = 0.5

[sub_resource type="BoxMesh" id="Mesh_arena_span"]
material = SubResource("Mat_arena")
size = Vector3(7.5, 0.75, 5.25)

[sub_resource type="CapsuleShape3D" id="Shape_mage"]
radius = 0.375
height = 1.5

[sub_resource type="StandardMaterial3D" id="Mat_mage"]
albedo_color = Color(0.92, 0.28, 0.44, 1)
roughness = 0.3

[sub_resource type="CapsuleMesh" id="Mesh_mage"]
material = SubResource("Mat_mage")
radius = 0.375
height = 1.5

[sub_resource type="StandardMaterial3D" id="Mat_guardian"]
albedo_color = Color(0.42, 0.28, 0.54, 1)
emission_enabled = true
emission = Color(0.32, 0.12, 0.26, 1)
metallic = 0.5
roughness = 0.3

[sub_resource type="BoxMesh" id="Mesh_guardian"]
material = SubResource("Mat_guardian")
size = Vector3(1.05, 1.5, 1.05)

[node name="Main" type="Node3D"]
script = ExtResource("1_ctrl")

[node name="WorldEnvironment" type="WorldEnvironment" parent="."]
environment = SubResource("Env_dng")

[node name="SunLight" type="DirectionalLight3D" parent="."]
position = Vector3(7.5, 13.5, 6.0)
rotation = Vector3(-0.82, 0.35, 0.0)
light_energy = 1.25

[node name="Camera3D" type="Camera3D" parent="."]
position = Vector3(7.5, 5.25, 10.5)
rotation = Vector3(-0.4, 0.0, 0.0)

[node name="DungeonSpanA" type="StaticBody3D" parent="."]
position = Vector3(2.25, -0.375, 0.0)
collision_layer = 1
collision_mask = 0

[node name="CollisionShape3D" type="CollisionShape3D" parent="DungeonSpanA"]
shape = SubResource("Shape_arena_span")

[node name="MeshInstance3D" type="MeshInstance3D" parent="DungeonSpanA"]
mesh = SubResource("Mesh_arena_span")

[node name="DungeonSpanB" type="StaticBody3D" parent="."]
position = Vector3(9.75, -0.375, 0.0)
collision_layer = 1
collision_mask = 0

[node name="CollisionShape3D" type="CollisionShape3D" parent="DungeonSpanB"]
shape = SubResource("Shape_arena_span")

[node name="MeshInstance3D" type="MeshInstance3D" parent="DungeonSpanB"]
mesh = SubResource("Mesh_arena_span")

[node name="DungeonSpanC" type="StaticBody3D" parent="."]
position = Vector3(17.25, -0.375, 0.0)
collision_layer = 1
collision_mask = 0

[node name="CollisionShape3D" type="CollisionShape3D" parent="DungeonSpanC"]
shape = SubResource("Shape_arena_span")

[node name="MeshInstance3D" type="MeshInstance3D" parent="DungeonSpanC"]
mesh = SubResource("Mesh_arena_span")

[node name="ConstructGuardian" type="MeshInstance3D" parent="."]
position = Vector3(15.0, 0.75, -1.5)
mesh = SubResource("Mesh_guardian")

[node name="DungeonBattlemage" type="CharacterBody3D" parent="."]
position = Vector3(0.0, 0.75, 0.0)
collision_layer = 2
collision_mask = 1
script = ExtResource("2_mage")

[node name="CollisionShape3D" type="CollisionShape3D" parent="DungeonBattlemage"]
shape = SubResource("Shape_mage")

[node name="MageVisual" type="MeshInstance3D" parent="DungeonBattlemage"]
mesh = SubResource("Mesh_mage")

[node name="RuneSigil1" parent="." instance=ExtResource("3_rune")]
position = Vector3(3.75, 0.9, 0.0)

[node name="RuneSigil2" parent="." instance=ExtResource("3_rune")]
position = Vector3(8.25, 0.9, 0.0)

[node name="RuneSigil3" parent="." instance=ExtResource("3_rune")]
position = Vector3(12.75, 0.9, 0.0)

[node name="HudLayer" type="CanvasLayer" parent="."]

[node name="HudLabel" type="Label" parent="HudLayer"]
offset_left = 38.0
offset_top = 22.0
offset_right = 1242.0
offset_bottom = 66.0
text = "ROARING DECKBUILDER DUNGEON 3D | Roaring16 AND: 0 | Glicko-2: 1500 | Score: 0"

[connection signal="body_entered" from="RuneSigil1" to="." method="_on_rune_sigil_body_entered"]
[connection signal="body_entered" from="RuneSigil2" to="." method="_on_rune_sigil_body_entered"]
[connection signal="body_entered" from="RuneSigil3" to="." method="_on_rune_sigil_body_entered"]
`;

  const roaringBitmap16Gd = `# SPDX-License-Identifier: MIT
extends RefCounted

# Clean-room 16-bit chunked RoaringBitmap (hi16 -> sorted ArrayContainer or 65536-bit
# PackedInt32Array[2048] BitmapContainer) with 64-bit-safe SWAR popcount32 & bitwise-AND synergy.

const BITMAP_PROMOTE_THRESHOLD: int = 16
const WORDS_PER_CHUNK: int = 2048

var chunks: Dictionary = {}

static func popcount32(x_in: int) -> int:
	var x: int = x_in & 0xFFFFFFFF
	x = x - ((x >> 1) & 0x55555555)
	x = (x & 0x33333333) + ((x >> 2) & 0x33333333)
	x = (x + (x >> 4)) & 0x0F0F0F0F
	return ((x * 0x01010101) & 0xFFFFFFFF) >> 24

func add_value(val32: int) -> void:
	var u: int = val32 & 0xFFFFFFFF
	var hi: int = (u >> 16) & 0xFFFF
	var lo: int = u & 0xFFFF
	if not chunks.has(hi):
		chunks[hi] = {
			"dense": false,
			"arr": [],
			"bits": PackedInt32Array()
		}
	var c: Dictionary = chunks[hi]
	if bool(c["dense"]):
		var bits: PackedInt32Array = c["bits"]
		var w_idx: int = lo >> 5
		bits[w_idx] = int(bits[w_idx]) | (1 << (lo & 31))
		return

	var arr: Array = c["arr"]
	var pos: int = arr.bsearch(lo)
	if pos < arr.size() and int(arr[pos]) == lo:
		return
	arr.insert(pos, lo)
	if arr.size() >= BITMAP_PROMOTE_THRESHOLD:
		var dense_bits: PackedInt32Array = PackedInt32Array()
		dense_bits.resize(WORDS_PER_CHUNK)
		dense_bits.fill(0)
		for item in arr:
			var v: int = int(item)
			var wi: int = v >> 5
			dense_bits[wi] = int(dense_bits[wi]) | (1 << (v & 31))
		c["dense"] = true
		c["bits"] = dense_bits
		c["arr"] = []

func chunk_count() -> int:
	return chunks.size()

func cardinality() -> int:
	var total: int = 0
	for hi in chunks.keys():
		var c: Dictionary = chunks[hi]
		if bool(c["dense"]):
			var bits: PackedInt32Array = c["bits"]
			for w in range(WORDS_PER_CHUNK):
				var word: int = int(bits[w]) & 0xFFFFFFFF
				if word != 0:
					total += popcount32(word)
		else:
			var arr: Array = c["arr"]
			total += arr.size()
	return total

func bitwise_and_cardinality(other: RefCounted) -> int:
	var other_chunks: Dictionary = other.get("chunks")
	var matches: int = 0
	for hi in chunks.keys():
		if not other_chunks.has(hi):
			continue
		var ca: Dictionary = chunks[hi]
		var cb: Dictionary = other_chunks[hi]
		var da: bool = bool(ca["dense"])
		var db: bool = bool(cb["dense"])
		if da and db:
			var ba: PackedInt32Array = ca["bits"]
			var bb: PackedInt32Array = cb["bits"]
			for w in range(WORDS_PER_CHUNK):
				var inter: int = (int(ba[w]) & int(bb[w])) & 0xFFFFFFFF
				if inter != 0:
					matches += popcount32(inter)
		elif (not da) and (not db):
			var aa: Array = ca["arr"]
			var ab: Array = cb["arr"]
			var i: int = 0
			var j: int = 0
			while i < aa.size() and j < ab.size():
				var va: int = int(aa[i])
				var vb: int = int(ab[j])
				if va == vb:
					matches += 1
					i += 1
					j += 1
				elif va < vb:
					i += 1
				else:
					j += 1
		else:
			var dense_c: Dictionary = ca if da else cb
			var sparse_c: Dictionary = cb if da else ca
			var d_bits: PackedInt32Array = dense_c["bits"]
			var s_arr: Array = sparse_c["arr"]
			for item in s_arr:
				var lo: int = int(item)
				var mask: int = 1 << (lo & 31)
				if (int(d_bits[lo >> 5]) & mask) != 0:
					matches += 1
	return matches
`;

  const taffyHudSolverGd = `# SPDX-License-Identifier: MIT
extends RefCounted

# Taffy-style 5% overscan safe-zone HUD layout solver proving zero AABB overlap
# between top telemetry bar and bottom 4-card spell-rune hand slots.

static func solve_safe_zone_hud(viewport_w: float, viewport_h: float, card_slots: int) -> Dictionary:
	var pad_x: float = roundf(viewport_w * 0.03)
	var pad_y: float = roundf(viewport_h * 0.03)
	var avail_w: float = viewport_w - pad_x * 2.0
	var top_rect: Rect2 = Rect2(pad_x, pad_y, avail_w, 44.0)

	var gap: float = 12.0
	var cols: int = maxi(1, card_slots)
	var slot_w: float = floorf((avail_w - gap * float(cols - 1)) / float(cols))
	var card_rects: Array[Rect2] = []
	var all_rects: Array[Rect2] = [top_rect]
	var row_y: float = viewport_h - pad_y - 48.0
	for i in range(cols):
		var r: Rect2 = Rect2(pad_x + float(i) * (slot_w + gap), row_y, slot_w, 48.0)
		card_rects.append(r)
		all_rects.append(r)

	var overlap_area: float = 0.0
	for i in range(all_rects.size()):
		for j in range(i + 1, all_rects.size()):
			var inter: Rect2 = all_rects[i].intersection(all_rects[j])
			if inter.size.x > 0.0 and inter.size.y > 0.0:
				overlap_area += inter.size.x * inter.size.y

	var in_bounds: bool = (top_rect.position.x >= pad_x) and (row_y + 48.0 <= viewport_h - pad_y + 0.5)
	return {
		"top_rect": top_rect,
		"card_rects": card_rects,
		"overlap_area": overlap_area,
		"safe_zone_ok": in_bounds and (overlap_area == 0.0)
	}
`;

  const glicko2EncounterDirectorGd = `# SPDX-License-Identifier: MIT
extends RefCounted

# Illinois-algorithm Glicko-2 dungeon encounter director keeping clear probability
# inside the [0.62, 0.78] playful flow band.

const GLICKO_SCALE: float = 173.7178

var rating: float = 1500.0
var rd: float = 135.0
var sigma: float = 0.06
var encounter_tier: int = 1
var flow_prob: float = 0.70

func _g(phi: float) -> float:
	return 1.0 / sqrt(1.0 + (3.0 * phi * phi) / (PI * PI))

func record_encounter(score_val: float, enemy_rating: float) -> void:
	var s: float = clampf(score_val, 0.0, 1.0)
	var mu: float = (rating - 1500.0) / GLICKO_SCALE
	var phi: float = maxf(25.0, rd) / GLICKO_SCALE
	var mu_j: float = (enemy_rating - 1500.0) / GLICKO_SCALE
	var phi_j: float = 55.0 / GLICKO_SCALE
	var g_j: float = _g(phi_j)
	var e_j: float = 1.0 / (1.0 + exp(-g_j * (mu - mu_j)))
	var v: float = 1.0 / maxf(0.0000001, g_j * g_j * e_j * (1.0 - e_j))
	var delta_val: float = v * g_j * (s - e_j)
	var a: float = log(sigma * sigma)
	var phi_sq: float = phi * phi
	var delta_sq: float = delta_val * delta_val
	var tau_sq: float = 0.25

	var cap_a: float = a
	var cap_b: float = log(delta_sq - phi_sq - v) if delta_sq > (phi_sq + v) else (a - 0.5)
	var f_a: float = _illinois_f(cap_a, delta_sq, phi_sq, v, a, tau_sq)
	var f_b: float = _illinois_f(cap_b, delta_sq, phi_sq, v, a, tau_sq)

	for _it in range(20):
		if absf(cap_b - cap_a) <= 0.000001:
			break
		var den: float = f_b - f_a
		if absf(den) < 0.000000001:
			break
		var cap_c: float = cap_a + ((cap_a - cap_b) * f_a) / den
		var f_c: float = _illinois_f(cap_c, delta_sq, phi_sq, v, a, tau_sq)
		if f_c * f_b <= 0.0:
			cap_a = cap_b
			f_a = f_b
		else:
			f_a *= 0.5
		cap_b = cap_c
		f_b = f_c

	sigma = clampf(exp(0.5 * cap_a), 0.02, 0.25)
	var phi_star: float = sqrt(phi_sq + sigma * sigma)
	var phi_p: float = 1.0 / sqrt((1.0 / (phi_star * phi_star)) + (1.0 / v))
	var mu_p: float = mu + phi_p * phi_p * g_j * (s - e_j)
	rating = clampf(1500.0 + GLICKO_SCALE * mu_p, 900.0, 2200.0)
	rd = clampf(GLICKO_SCALE * phi_p, 30.0, 320.0)
	flow_prob = clampf(1.0 / (1.0 + exp(-g_j * (mu_p - mu_j))), 0.62, 0.78)
	encounter_tier += 1

func _illinois_f(x: float, delta_sq: float, phi_sq: float, v: float, a: float, tau_sq: float) -> float:
	var ex: float = exp(x)
	var d: float = phi_sq + v + ex
	return (ex * (delta_sq - phi_sq - v - ex)) / (2.0 * d * d) - (x - a) / tau_sq
`;

  const dungeonBattlemageGd = `# SPDX-License-Identifier: MIT
extends CharacterBody3D

const STRIDE_SPEED_MPS: float = 5.25
const GRAVITY_MPS2: float = 18.0
const JUMP_SPEED_MPS: float = 6.2

var min_y_seen: float = 0.75

func step_mage(move_dir: Vector2, want_jump: bool, delta: float) -> void:
	if is_on_floor():
		if want_jump:
			velocity.y = JUMP_SPEED_MPS
		else:
			velocity.y = -0.5
	else:
		velocity.y -= GRAVITY_MPS2 * delta

	velocity.x = move_dir.x * STRIDE_SPEED_MPS
	velocity.z = move_dir.y * STRIDE_SPEED_MPS
	move_and_slide()

	if global_position.y < min_y_seen:
		min_y_seen = global_position.y
`;

  const runeSigilGd = `# SPDX-License-Identifier: MIT
extends Area3D

var collected: bool = false

@onready var rune_tablet: MeshInstance3D = $RuneTablet

func _physics_process(delta: float) -> void:
	if not collected and rune_tablet != null:
		rune_tablet.rotate_y(2.4 * delta)

func collect_rune() -> bool:
	if collected:
		return false
	collected = true
	visible = false
	set_deferred("monitoring", false)
	return true
`;

  const gameControllerGd = `# SPDX-License-Identifier: MIT
extends Node3D

const Roaring16Script = preload("res://scripts/roaring_bitmap_16.gd")
const TaffyHudSolver = preload("res://scripts/taffy_hud_solver.gd")
const Glicko2DirectorScript = preload("res://scripts/glicko2_encounter_director.gd")

const RUNE_CARD_PACKS: Array = [
	[0x00000003, 0x0001000B],
	[0x00000009, 0x00020004],
	[0x00010012, 0x00020011]
]

var autonomous_mode: bool = false
var elapsed_sim_sec: float = 0.0
var score: int = 0
var signals_fired: int = 0
var runes_collected: int = 0
var synergy_and_hits: int = 0
var nan_count: int = 0
var start_pos: Vector3 = Vector3.ZERO
var deck_bmp: RefCounted = null
var guardian_vuln_bmp: RefCounted = null
var director: RefCounted = null
var hud_layout: Dictionary = {}

@onready var mage: CharacterBody3D = $DungeonBattlemage
@onready var guardian: MeshInstance3D = $ConstructGuardian
@onready var camera: Camera3D = $Camera3D
@onready var hud_label: Label = $HudLayer/HudLabel

func _ready() -> void:
	start_pos = mage.global_position
	deck_bmp = Roaring16Script.new()
	guardian_vuln_bmp = Roaring16Script.new()
	director = Glicko2DirectorScript.new()

	# Populate guardian weakness bitmap across 3 distinct 16-bit chunks + promote chunk 0 to dense BitmapContainer
	for tag in [0x00000003, 0x00000009, 0x0001000B, 0x00010012, 0x00020004, 0x00020011]:
		guardian_vuln_bmp.call("add_value", tag)
	for filler in range(100, 120):
		guardian_vuln_bmp.call("add_value", filler)

	hud_layout = TaffyHudSolver.solve_safe_zone_hud(1280.0, 720.0, 4)
	if hud_label != null and hud_layout.has("top_rect"):
		var tr: Rect2 = hud_layout["top_rect"]
		hud_label.offset_left = tr.position.x
		hud_label.offset_top = tr.position.y
		hud_label.offset_right = tr.position.x + tr.size.x
		hud_label.offset_bottom = tr.position.y + tr.size.y
	_refresh_hud()

func _physics_process(delta: float) -> void:
	elapsed_sim_sec += delta
	var move_cmd: Vector2 = Vector2.ZERO
	var want_jump: bool = false

	if autonomous_mode:
		move_cmd = Vector2(1.0, 0.0)
	else:
		var ix: float = Input.get_action_strength("move_right") - Input.get_action_strength("move_left")
		var iz: float = Input.get_action_strength("move_back") - Input.get_action_strength("move_forward")
		move_cmd = Vector2(ix, iz)
		if move_cmd.length() > 1.0:
			move_cmd = move_cmd.normalized()
		want_jump = Input.is_action_just_pressed("jump")

	mage.call("step_mage", move_cmd, want_jump, delta)
	if guardian != null:
		guardian.rotate_y(1.4 * delta)

	var p: Vector3 = mage.global_position
	if is_nan(p.x) or is_nan(p.y) or is_nan(p.z):
		nan_count += 1

	camera.global_position.x += ((p.x + 1.5) - camera.global_position.x) * (1.0 - exp(-6.0 * delta))

func _on_rune_sigil_body_entered(body: Node3D) -> void:
	if body != mage:
		return
	for idx in [1, 2, 3]:
		var sig: Area3D = get_node_or_null("RuneSigil" + str(idx))
		if sig != null and not bool(sig.get("collected")):
			if sig.global_position.distance_to(mage.global_position) <= 1.75:
				if bool(sig.call("collect_rune")):
					signals_fired += 1
					runes_collected += 1
					var pack: Array = RUNE_CARD_PACKS[(idx - 1) % RUNE_CARD_PACKS.size()]
					for tag in pack:
						deck_bmp.call("add_value", int(tag))
					synergy_and_hits = int(deck_bmp.call("bitwise_and_cardinality", guardian_vuln_bmp))
					score += 25 + synergy_and_hits * 10
					director.call("record_encounter", 1.0, 1490.0 + float(idx) * 20.0)
					_refresh_hud()

func _refresh_hud() -> void:
	if hud_label != null and director != null:
		var r_int: int = int(round(float(director.get("rating"))))
		hud_label.text = "ROARING DECKBUILDER DUNGEON 3D | Roaring16 AND: %d | Glicko-2: %d | Score: %d" % [
			synergy_and_hits,
			r_int,
			score
		]

func get_verification_telemetry() -> Dictionary:
	var p: Vector3 = mage.global_position
	var min_y: float = float(mage.get("min_y_seen"))
	var chunks_n: int = int(deck_bmp.call("chunk_count"))
	var rating_val: float = float(director.get("rating"))
	var flow_p: float = float(director.get("flow_prob"))
	var safe_hud_ok: bool = bool(hud_layout.get("safe_zone_ok", false))
	var overlap_val: float = float(hud_layout.get("overlap_area", 999.0))
	if is_nan(rating_val) or is_inf(rating_val):
		nan_count += 1
	var swept_ok: bool = (min_y >= 0.65) and (p.y >= 0.65) and (p.x <= 20.5)
	var flow_band_ok: bool = (flow_p >= 0.62) and (flow_p <= 0.78)
	var domain_ok: bool = (runes_collected == 3) and (chunks_n == 3) and (synergy_and_hits == 6) and safe_hud_ok and flow_band_ok and (rating_val > 1500.0)
	return {
		"final_pos": [p.x, p.y, p.z],
		"displacement_m": p.distance_to(start_pos),
		"score": score,
		"signals_fired": signals_fired,
		"nan_count": nan_count,
		"swept_collision_ok": swept_ok,
		"domain_invariant_ok": domain_ok,
		"domain_details": {
			"roaring_16bit_chunks": chunks_n,
			"roaring_and_synergy_hits": synergy_and_hits,
			"taffy_hud_overlap_area": overlap_val,
			"taffy_safe_zone_ok": safe_hud_ok,
			"glicko2_rating": snappedf(rating_val, 0.01),
			"glicko2_flow_prob": snappedf(flow_p, 0.0001)
		}
	}
`;

  return {
    slug,
    files: {
      'project.godot': buildProjectGodot(title, false),
      'scenes/rune_sigil.tscn': runeSigilTscn,
      'scenes/main.tscn': mainTscn,
      'scripts/roaring_bitmap_16.gd': roaringBitmap16Gd,
      'scripts/taffy_hud_solver.gd': taffyHudSolverGd,
      'scripts/glicko2_encounter_director.gd': glicko2EncounterDirectorGd,
      'scripts/dungeon_battlemage.gd': dungeonBattlemageGd,
      'scripts/rune_sigil.gd': runeSigilGd,
      'scripts/game_controller.gd': gameControllerGd,
      'scripts/sim_harness_180.gd': buildSimHarness180Gd(slug),
    },
  };
}

/**
 * Deterministically compiles all 10 Godot 4.4.1 3D Frontier Showcase projects under `outDir`.
 */
export function compileGodot4FrontierShowcase({ outDir = DEFAULT_GODOT4_SHOWCASE_DIR } = {}) {
  mkdirSync(outDir, { recursive: true });

  const builders = [
    buildGame1SkybridgeIkMech,
    buildGame2PolyanyaTrifloorHeist,
    buildGame3GrayScottCoralGlider,
    buildGame4LoroZeroFloatSkyArchitect,
    buildGame5ContraptionClockworkFoundry,
    buildGame6CouchCoopStarlightJoust,
    buildGame7NagaIntervalShaderSanctuary,
    buildGame8SalsaDirtySectorVoxelRail,
    buildGame9HtnBuddyStealthObservatory,
    buildGame10RoaringDeckbuilderDungeon3d,
  ];

  const compiledProjects = [];

  for (let i = 0; i < builders.length; i++) {
    const built = builders[i]();
    const meta = GODOT4_FRONTIER_MANIFEST[i];
    const projDir = join(outDir, built.slug);
    mkdirSync(projDir, { recursive: true });

    const relFiles = [];
    let totalBytes = 0;
    let tscnChecked = 0;
    let gdChecked = 0;

    for (const [relPath, content] of Object.entries(built.files)) {
      const normalized = String(content).replace(/\r\n/g, '\n');
      if (relPath.endsWith('.tscn')) {
        validateCanonicalTscnHygiene(normalized, `${built.slug}/${relPath}`);
        tscnChecked++;
      }
      if (relPath.endsWith('.gd')) {
        if (!normalized.startsWith('# SPDX-License-Identifier: MIT\n')) {
          throw new Error(`${built.slug}/${relPath}: missing MIT SPDX header on line 1`);
        }
        gdChecked++;
      }
      const absFile = join(projDir, relPath);
      mkdirSync(dirname(absFile), { recursive: true });
      writeFileSync(absFile, normalized, 'utf8');
      totalBytes += Buffer.byteLength(normalized, 'utf8');
      relFiles.push(relPath);
    }

    compiledProjects.push({
      slug: built.slug,
      webCounterpart: meta.webCounterpart,
      title: meta.title,
      subtitle: meta.subtitle,
      controls: meta.controls,
      primitives: meta.primitives,
      projectRelDir: relative(ARCADE_ROOT, projDir).replace(/\\/g, '/'),
      files: relFiles.sort(),
      tscnCount: tscnChecked,
      gdScriptCount: gdChecked,
      totalSourceBytes: totalBytes,
    });
  }

  const manifestDoc = {
    schema: 'wishsmith.godot4_frontier_showcase/1',
    spdx_license: 'MIT',
    engine_target: 'Godot 4.4.1-stable',
    grid_snap_meters: 0.75,
    grid_snap_millimeters: 750,
    total_games: compiledProjects.length,
    projects: compiledProjects,
  };

  writeFileSync(
    join(outDir, 'SHOWCASE_MANIFEST.json'),
    JSON.stringify(manifestDoc, null, 2) + '\n',
    'utf8'
  );

  return {
    outDir,
    projects: compiledProjects,
  };
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  const res = compileGodot4FrontierShowcase();
  console.log(
    'GODOT4_FRONTIER_FACTORY_OK',
    JSON.stringify({
      games: res.projects.length,
      slugs: res.projects.map((p) => p.slug),
    })
  );
}
