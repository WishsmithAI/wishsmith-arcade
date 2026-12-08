// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// WishGraph v2 primitive & camera rig: metastream_director_rig (v2.0.0)
// Deterministic dual-target Metastream camera director supporting hero_orbit, action_chase,
// and dramatic_hitstop (0.25x time-scale + 42 deg zoom FOV on peak / F9 ticks).

export const METASTREAM_PRESETS = ['hero_orbit', 'action_chase', 'dramatic_hitstop'];

export const meta = {
  id: 'metastream_director_rig',
  version: '2.0.0',
  title: 'Metastream Director Camera Rig',
  tags: ['camera', 'director', 'metastream', 'hitstop', 'cinematic', 'dual-target'],
};

export const schema = {
  preset: {
    type: 'enum',
    default: 'hero_orbit',
    values: ['hero_orbit', 'action_chase', 'dramatic_hitstop'],
    doc: 'Active Metastream camera preset (hero_orbit | action_chase | dramatic_hitstop).',
  },
  baseFovDeg: {
    type: 'number',
    default: 65.0,
    min: 30.0,
    max: 110.0,
    doc: 'Nominal camera field of view in degrees during standard 1.0x ticks.',
  },
  peakFovDeg: {
    type: 'number',
    default: 42.0,
    min: 20.0,
    max: 90.0,
    doc: 'Zoomed field of view in degrees during peak / F9 dramatic_hitstop ticks (default 42 deg).',
  },
  hitstopTimeScale: {
    type: 'number',
    default: 0.25,
    min: 0.05,
    max: 1.0,
    doc: 'Time-scale factor during peak / F9 dramatic_hitstop ticks (default 0.25x).',
  },
  orbitRadiusM: {
    type: 'number',
    default: 6.0,
    min: 1.5,
    max: 50.0,
    doc: 'Horizontal orbit radius in meters for hero_orbit.',
  },
  orbitHeightM: {
    type: 'number',
    default: 3.0,
    min: 0.5,
    max: 30.0,
    doc: 'Vertical height offset above target in meters for hero_orbit.',
  },
  orbitSpeedRadPerTick: {
    type: 'number',
    default: 0.02,
    min: 0.001,
    max: 0.5,
    doc: 'Deterministic angular advance in radians per 60 Hz tick for hero_orbit.',
  },
  chaseDistanceM: {
    type: 'number',
    default: 5.25,
    min: 1.5,
    max: 40.0,
    doc: 'Trailing chase distance behind target velocity vector in meters.',
  },
  chaseHeightM: {
    type: 'number',
    default: 2.5,
    min: 0.5,
    max: 25.0,
    doc: 'Vertical chase camera elevation above target in meters.',
  },
  lookAheadFactor: {
    type: 'number',
    default: 0.35,
    min: 0.0,
    max: 2.0,
    doc: 'Velocity lead multiplier applied to LookTarget in action_chase.',
  },
  hitstopHoldTicks: {
    type: 'number',
    default: 18,
    min: 1,
    max: 120,
    doc: 'Duration in ticks to hold 0.25x / 42 deg hitstop when triggered by an F9 peak event.',
  },
};

export const autodoc = `# metastream_director_rig (v2.0.0)

Deterministic dual-target Metastream camera director rig with three cinematic presets:
- \`hero_orbit\`: smooth deterministic turntable orbit around target focal height.
- \`action_chase\`: velocity-aligned chase rig with predictive \`LookTarget\` lead.
- \`dramatic_hitstop\`: low-angle hero framing engaging \`0.25x\` time-scale and \`42 deg\` zoom FOV on peak / F9 ticks.

## Pure functions
- computeCameraPose(preset, tick, targetPos, targetVel, isPeak) -> deterministic \`{ preset, tick, isPeak, timeScale, fovDeg, position, lookAt }\`.

## Dual-Target Usage
- Three.js / WebGL2: \`buildThree(THREE, params)\` returning a \`THREE.Group\` with \`CameraAnchor\`, \`LookTarget\`, and \`userData.update(dt, ctx)\`.
- Godot 4.4.1: \`emitGodot(params)\` returning ClassDB-verified \`Node3D\` + \`Camera3D\` \`.tscn\` and typed \`.gd\` script.
`;

function toVec3Array(v, fallback = [0, 0, 0]) {
  if (Array.isArray(v) && v.length >= 3) {
    return [
      Number.isFinite(Number(v[0])) ? Number(v[0]) : fallback[0],
      Number.isFinite(Number(v[1])) ? Number(v[1]) : fallback[1],
      Number.isFinite(Number(v[2])) ? Number(v[2]) : fallback[2],
    ];
  }
  if (v && typeof v === 'object') {
    return [
      Number.isFinite(Number(v.x)) ? Number(v.x) : fallback[0],
      Number.isFinite(Number(v.y)) ? Number(v.y) : fallback[1],
      Number.isFinite(Number(v.z)) ? Number(v.z) : fallback[2],
    ];
  }
  return [...fallback];
}

function round4(n) {
  const r = Number(Number(n || 0).toFixed(4));
  return Object.is(r, -0) ? 0 : r;
}

export function validate(raw) {
  const errors = [];
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  if (raw !== undefined && (typeof raw !== 'object' || raw === null || Array.isArray(raw))) {
    errors.push('params must be a plain object');
  }
  const params = {};
  for (const [k, rule] of Object.entries(schema)) {
    const val = src[k];
    if (val === undefined) {
      params[k] = rule.default;
      continue;
    }
    if (rule.type === 'enum') {
      if (!rule.values.includes(val)) {
        errors.push(`${k} must be one of ${rule.values.join(', ')}`);
        params[k] = rule.default;
      } else {
        params[k] = val;
      }
    } else if (rule.type === 'number') {
      if (typeof val !== 'number' || !Number.isFinite(val)) {
        errors.push(`${k} must be a finite number`);
        params[k] = rule.default;
      } else if (val < rule.min || val > rule.max) {
        errors.push(`${k} out of range [${rule.min}, ${rule.max}]`);
        params[k] = Math.min(rule.max, Math.max(rule.min, val));
      } else {
        params[k] = val;
      }
    } else {
      params[k] = rule.default;
    }
  }
  return { ok: errors.length === 0, errors, params };
}

export function computeCameraPose(
  preset = 'hero_orbit',
  tick = 0,
  targetPos = [0, 0, 0],
  targetVel = [0, 0, 0],
  isPeak = false,
  opts = {}
) {
  const activePreset = METASTREAM_PRESETS.includes(preset) ? preset : 'hero_orbit';
  const t = Number.isFinite(Number(tick)) ? Math.max(0, Number(tick)) : 0;
  const tp = toVec3Array(targetPos, [0, 0, 0]);
  const tv = toVec3Array(targetVel, [0, 0, 0]);
  const peak = Boolean(isPeak);

  const baseFov = Number.isFinite(opts.baseFovDeg) ? opts.baseFovDeg : schema.baseFovDeg.default;
  const peakFov = Number.isFinite(opts.peakFovDeg) ? opts.peakFovDeg : schema.peakFovDeg.default;
  const hitScale = Number.isFinite(opts.hitstopTimeScale) ? opts.hitstopTimeScale : schema.hitstopTimeScale.default;
  const orbitR = Number.isFinite(opts.orbitRadiusM) ? opts.orbitRadiusM : schema.orbitRadiusM.default;
  const orbitH = Number.isFinite(opts.orbitHeightM) ? opts.orbitHeightM : schema.orbitHeightM.default;
  const orbitSpd = Number.isFinite(opts.orbitSpeedRadPerTick) ? opts.orbitSpeedRadPerTick : schema.orbitSpeedRadPerTick.default;
  const chaseD = Number.isFinite(opts.chaseDistanceM) ? opts.chaseDistanceM : schema.chaseDistanceM.default;
  const chaseH = Number.isFinite(opts.chaseHeightM) ? opts.chaseHeightM : schema.chaseHeightM.default;
  const lead = Number.isFinite(opts.lookAheadFactor) ? opts.lookAheadFactor : schema.lookAheadFactor.default;

  const engageHitstop = peak && (activePreset === 'dramatic_hitstop' || Boolean(opts.allowPeakOnAllPresets ?? true));
  const timeScale = engageHitstop ? hitScale : 1.0;
  const fovDeg = engageHitstop ? peakFov : baseFov;

  let ex = tp[0];
  let ey = tp[1] + orbitH;
  let ez = tp[2] + orbitR;
  let lx = tp[0];
  let ly = tp[1] + 0.9;
  let lz = tp[2];

  if (activePreset === 'hero_orbit') {
    const ang = t * orbitSpd;
    ex = tp[0] + Math.cos(ang) * orbitR;
    ey = tp[1] + orbitH;
    ez = tp[2] + Math.sin(ang) * orbitR;
    lx = tp[0];
    ly = tp[1] + 0.9;
    lz = tp[2];
  } else if (activePreset === 'action_chase') {
    const horizLen = Math.hypot(tv[0], tv[2]);
    const dirX = horizLen > 1e-4 ? tv[0] / horizLen : 0;
    const dirZ = horizLen > 1e-4 ? tv[2] / horizLen : -1;
    ex = tp[0] - dirX * chaseD;
    ey = tp[1] + chaseH;
    ez = tp[2] - dirZ * chaseD;
    lx = tp[0] + tv[0] * lead;
    ly = tp[1] + 1.0 + tv[1] * (lead * 0.25);
    lz = tp[2] + tv[2] * lead;
  } else {
    // dramatic_hitstop: low-angle three-quarter hero shot that punches in on peak / F9 ticks
    const radius = peak ? 3.15 : 4.5;
    const height = peak ? 1.35 : 1.95;
    const ang = 0.65 + t * (orbitSpd * 0.35);
    ex = tp[0] + Math.cos(ang) * radius;
    ey = tp[1] + height;
    ez = tp[2] + Math.sin(ang) * radius;
    lx = tp[0] + tv[0] * 0.12;
    ly = tp[1] + (peak ? 1.15 : 1.0);
    lz = tp[2] + tv[2] * 0.12;
  }

  return {
    preset: activePreset,
    tick: round4(t),
    isPeak: peak,
    timeScale: round4(timeScale),
    fovDeg: round4(fovDeg),
    position: [round4(ex), round4(ey), round4(ez)],
    lookAt: [round4(lx), round4(ly), round4(lz)],
  };
}

export function buildThree(THREE, rawParams) {
  const { params } = validate(rawParams);
  const root = new THREE.Group();
  root.name = 'MetastreamDirectorRig';

  const cameraAnchor = new THREE.Group();
  cameraAnchor.name = 'CameraAnchor';
  root.add(cameraAnchor);

  const lookTarget = new THREE.Group();
  lookTarget.name = 'LookTarget';
  root.add(lookTarget);

  const initialPose = computeCameraPose(params.preset, 0, [0, 0, 0], [0, 0, 0], false, params);
  cameraAnchor.position.set(initialPose.position[0], initialPose.position[1], initialPose.position[2]);
  lookTarget.position.set(initialPose.lookAt[0], initialPose.lookAt[1], initialPose.lookAt[2]);

  const state = {
    preset: params.preset,
    tick: 0,
    elapsedSec: 0,
    isPeak: false,
    peakHoldTicks: 0,
    timeScale: initialPose.timeScale,
    fovDeg: initialPose.fovDeg,
    position: [...initialPose.position],
    lookAt: [...initialPose.lookAt],
  };

  function dispatch(action = {}) {
    if (!action || typeof action !== 'object') return { ok: false, reason: 'invalid_action' };
    if (action.type === 'set_preset') {
      if (!METASTREAM_PRESETS.includes(action.preset)) {
        return { ok: false, reason: 'invalid_preset' };
      }
      state.preset = action.preset;
      return { ok: true, preset: state.preset };
    }
    if (action.type === 'trigger_peak' || action.type === 'f9_peak') {
      state.peakHoldTicks = Math.max(1, Math.round(Number(action.holdTicks || params.hitstopHoldTicks)));
      state.isPeak = true;
      return { ok: true, isPeak: true, peakHoldTicks: state.peakHoldTicks };
    }
    return { ok: false, reason: 'unknown_action' };
  }

  function update(dt, ctx = {}) {
    const step = Number.isFinite(dt) && dt > 0 ? dt : 0;
    if (ctx.preset && METASTREAM_PRESETS.includes(ctx.preset)) {
      state.preset = ctx.preset;
    }
    if (ctx.f9 === true || ctx.f9Pressed === true) {
      state.peakHoldTicks = Math.max(state.peakHoldTicks, Math.round(params.hitstopHoldTicks));
    }
    const activePeak = Boolean(ctx.isPeak || ctx.f9 || ctx.f9Pressed || state.peakHoldTicks > 0);
    const effectiveScale = activePeak ? params.hitstopTimeScale : 1.0;

    if (Number.isFinite(ctx.tick)) {
      state.tick = Math.max(0, Number(ctx.tick));
    } else if (step > 0) {
      state.tick = round4(state.tick + step * 60.0 * effectiveScale);
    }
    state.elapsedSec = round4(state.elapsedSec + step * effectiveScale);

    const pose = computeCameraPose(
      state.preset,
      state.tick,
      ctx.targetPos || [0, 0, 0],
      ctx.targetVel || [0, 0, 0],
      activePeak,
      params
    );

    cameraAnchor.position.set(pose.position[0], pose.position[1], pose.position[2]);
    lookTarget.position.set(pose.lookAt[0], pose.lookAt[1], pose.lookAt[2]);

    if (ctx.camera && typeof ctx.camera === 'object') {
      if (ctx.camera.position && typeof ctx.camera.position.set === 'function') {
        ctx.camera.position.set(pose.position[0], pose.position[1], pose.position[2]);
      }
      ctx.camera.fov = pose.fovDeg;
      if (typeof ctx.camera.updateProjectionMatrix === 'function') {
        ctx.camera.updateProjectionMatrix();
      }
      if (typeof ctx.camera.lookAt === 'function') {
        ctx.camera.lookAt(pose.lookAt[0], pose.lookAt[1], pose.lookAt[2]);
      }
    }

    if (state.peakHoldTicks > 0 && !ctx.isPeak && !ctx.f9 && !ctx.f9Pressed) {
      state.peakHoldTicks = Math.max(0, state.peakHoldTicks - 1);
    }

    state.isPeak = pose.isPeak;
    state.timeScale = pose.timeScale;
    state.fovDeg = pose.fovDeg;
    state.position = [...pose.position];
    state.lookAt = [...pose.lookAt];

    return {
      ...state,
      position: [...state.position],
      lookAt: [...state.lookAt],
    };
  }

  root.userData.wishgraph = { id: meta.id, version: meta.version, params };
  root.userData.cameraAnchor = cameraAnchor;
  root.userData.lookTarget = lookTarget;
  root.userData.state = state;
  root.userData.update = update;
  root.userData.dispatch = dispatch;
  return root;
}

export function emitGodot(rawParams) {
  const { params } = validate(rawParams);
  const initPose = computeCameraPose(params.preset, 0, [0, 0, 0], [0, 0, 0], false, params);

  const tscn = `[gd_scene load_steps=2 format=3]

[ext_resource type="Script" path="res://metastream_director_rig.gd" id="1_mdr"]

[node name="MetastreamDirectorRig" type="Node3D"]
script = ExtResource("1_mdr")
preset = "${params.preset}"
base_fov_deg = ${params.baseFovDeg.toFixed(1)}
peak_fov_deg = ${params.peakFovDeg.toFixed(1)}
hitstop_time_scale = ${params.hitstopTimeScale.toFixed(2)}
orbit_radius_m = ${params.orbitRadiusM.toFixed(2)}
orbit_height_m = ${params.orbitHeightM.toFixed(2)}
orbit_speed_rad_per_tick = ${params.orbitSpeedRadPerTick.toFixed(4)}
chase_distance_m = ${params.chaseDistanceM.toFixed(2)}
chase_height_m = ${params.chaseHeightM.toFixed(2)}
look_ahead_factor = ${params.lookAheadFactor.toFixed(2)}
hitstop_hold_ticks = ${Math.round(params.hitstopHoldTicks)}

[node name="CameraAnchor" type="Node3D" parent="."]
transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, ${initPose.position[0]}, ${initPose.position[1]}, ${initPose.position[2]})

[node name="DirectorCamera" type="Camera3D" parent="CameraAnchor"]
fov = ${params.baseFovDeg.toFixed(1)}
current = true

[node name="LookTarget" type="Node3D" parent="."]
transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, ${initPose.lookAt[0]}, ${initPose.lookAt[1]}, ${initPose.lookAt[2]})
`;

  const gd = `# SPDX-License-Identifier: Apache-2.0
extends Node3D

@export_enum("hero_orbit", "action_chase", "dramatic_hitstop") var preset: String = "${params.preset}"
@export var base_fov_deg: float = ${params.baseFovDeg.toFixed(1)}
@export var peak_fov_deg: float = ${params.peakFovDeg.toFixed(1)}
@export var hitstop_time_scale: float = ${params.hitstopTimeScale.toFixed(2)}
@export var orbit_radius_m: float = ${params.orbitRadiusM.toFixed(2)}
@export var orbit_height_m: float = ${params.orbitHeightM.toFixed(2)}
@export var orbit_speed_rad_per_tick: float = ${params.orbitSpeedRadPerTick.toFixed(4)}
@export var chase_distance_m: float = ${params.chaseDistanceM.toFixed(2)}
@export var chase_height_m: float = ${params.chaseHeightM.toFixed(2)}
@export var look_ahead_factor: float = ${params.lookAheadFactor.toFixed(2)}
@export var hitstop_hold_ticks: int = ${Math.round(params.hitstopHoldTicks)}
@export var apply_engine_time_scale: bool = true

var tick: float = 0.0
var is_peak: bool = false
var peak_hold_remaining: int = 0
var current_time_scale: float = 1.0
var current_fov_deg: float = ${params.baseFovDeg.toFixed(1)}
var target_pos: Vector3 = Vector3.ZERO
var target_vel: Vector3 = Vector3.ZERO

@onready var camera_anchor: Node3D = $CameraAnchor
@onready var director_camera: Camera3D = $CameraAnchor/DirectorCamera
@onready var look_target: Node3D = $LookTarget

func trigger_f9_peak() -> void:
	peak_hold_remaining = maxi(1, hitstop_hold_ticks)
	is_peak = true

func compute_camera_pose(
	p_preset: String,
	p_tick: float,
	p_target_pos: Vector3,
	p_target_vel: Vector3,
	p_is_peak: bool
) -> Dictionary:
	var active_scale: float = hitstop_time_scale if p_is_peak else 1.0
	var active_fov: float = peak_fov_deg if p_is_peak else base_fov_deg
	var eye: Vector3 = p_target_pos + Vector3(0.0, orbit_height_m, orbit_radius_m)
	var focus: Vector3 = p_target_pos + Vector3(0.0, 0.9, 0.0)

	if p_preset == "hero_orbit":
		var ang: float = p_tick * orbit_speed_rad_per_tick
		eye = p_target_pos + Vector3(cos(ang) * orbit_radius_m, orbit_height_m, sin(ang) * orbit_radius_m)
		focus = p_target_pos + Vector3(0.0, 0.9, 0.0)
	elif p_preset == "action_chase":
		var horiz: Vector2 = Vector2(p_target_vel.x, p_target_vel.z)
		var dir_x: float = 0.0
		var dir_z: float = -1.0
		if horiz.length() > 0.0001:
			var n: Vector2 = horiz.normalized()
			dir_x = n.x
			dir_z = n.y
		eye = Vector3(p_target_pos.x - dir_x * chase_distance_m, p_target_pos.y + chase_height_m, p_target_pos.z - dir_z * chase_distance_m)
		focus = Vector3(
			p_target_pos.x + p_target_vel.x * look_ahead_factor,
			p_target_pos.y + 1.0 + p_target_vel.y * (look_ahead_factor * 0.25),
			p_target_pos.z + p_target_vel.z * look_ahead_factor
		)
	else:
		var rad: float = 3.15 if p_is_peak else 4.5
		var hgt: float = 1.35 if p_is_peak else 1.95
		var ang_h: float = 0.65 + p_tick * (orbit_speed_rad_per_tick * 0.35)
		eye = p_target_pos + Vector3(cos(ang_h) * rad, hgt, sin(ang_h) * rad)
		focus = p_target_pos + Vector3(p_target_vel.x * 0.12, 1.15 if p_is_peak else 1.0, p_target_vel.z * 0.12)

	return {
		"preset": p_preset,
		"tick": p_tick,
		"is_peak": p_is_peak,
		"time_scale": active_scale,
		"fov_deg": active_fov,
		"position": eye,
		"look_at": focus,
	}

func _apply_pose(pose: Dictionary) -> void:
	var eye: Vector3 = pose["position"]
	var focus: Vector3 = pose["look_at"]
	current_time_scale = float(pose["time_scale"])
	current_fov_deg = float(pose["fov_deg"])
	if apply_engine_time_scale:
		Engine.time_scale = current_time_scale
	if camera_anchor != null:
		camera_anchor.position = eye
	if look_target != null:
		look_target.position = focus
	if director_camera != null:
		director_camera.fov = current_fov_deg
		var diff: Vector3 = focus - eye
		if diff.length_squared() > 0.0001 and absf(diff.normalized().dot(Vector3.UP)) < 0.999:
			director_camera.look_at_from_position(director_camera.global_position, to_global(focus), Vector3.UP)

func _ready() -> void:
	var init_pose: Dictionary = compute_camera_pose(preset, tick, target_pos, target_vel, is_peak)
	_apply_pose(init_pose)

func _physics_process(delta: float) -> void:
	if Input.is_physical_key_pressed(KEY_F9):
		trigger_f9_peak()
	var active_peak: bool = is_peak or (peak_hold_remaining > 0)
	var scale: float = hitstop_time_scale if active_peak else 1.0
	tick += delta * 60.0 * scale
	var pose: Dictionary = compute_camera_pose(preset, tick, target_pos, target_vel, active_peak)
	_apply_pose(pose)
	if peak_hold_remaining > 0:
		peak_hold_remaining -= 1
		if peak_hold_remaining == 0:
			is_peak = false

func _exit_tree() -> void:
	if apply_engine_time_scale:
		Engine.time_scale = 1.0
`;

  return { tscn, gd };
}

export default { meta, schema, autodoc, validate, buildThree, emitGodot };
