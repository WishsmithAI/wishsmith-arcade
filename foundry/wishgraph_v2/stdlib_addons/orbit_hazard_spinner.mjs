// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// WishGraph v2 stdlib primitive: orbit_hazard_spinner (dual target: Three.js + Godot 4.4.1)

export const meta = {
  id: 'orbit_hazard_spinner',
  version: '2.0.0',
  title: 'Orbit Hazard Spinner',
  tags: ['hazard', 'orbit', 'spinner', 'damage', 'trap', 'rotating'],
};

export const schema = {
  arm_count: { type: 'integer', default: 3, min: 1, max: 12, doc: 'Number of arms, each carrying one hazard, evenly spaced around the hub.' },
  orbit_radius: { type: 'number', default: 4, min: 0.5, max: 50, doc: 'Distance from hub centre to the hazard centre (world units / metres).' },
  angular_speed: { type: 'number', default: 1.5, min: -20, max: 20, doc: 'Orbit speed in radians per second. Negative reverses direction (right-handed about the axis).' },
  axis: { type: 'enum', default: 'y', values: ['x', 'y', 'z'], doc: 'Rotation axis the hazards orbit around.' },
  hazard_kind: { type: 'enum', default: 'spike_ball', values: ['spike_ball', 'blade'], doc: 'Visual style of each hazard.' },
  hazard_size: { type: 'number', default: 0.5, min: 0.1, max: 5, doc: 'Base hazard radius; contact radius is 1.25x (spike_ball) or 1.2x (blade) of this.' },
  hub_radius: { type: 'number', default: 0.6, min: 0.1, max: 10, doc: 'Radius of the central hub cylinder.' },
  damage: { type: 'number', default: 10, min: 0, max: 10000, doc: 'Damage dealt per contact.' },
  damage_cooldown: { type: 'number', default: 0.5, min: 0, max: 60, doc: 'Seconds before the same target can be hurt again.' },
  phase_offset_deg: { type: 'number', default: 0, min: -360, max: 360, doc: 'Initial angular offset of arm 0, in degrees.' },
  phase_jitter: { type: 'number', default: 0, min: 0, max: 1, doc: 'Seeded random per-arm phase jitter as a fraction of arm spacing.' },
  seed: { type: 'integer', default: 1, min: 0, max: 4294967295, doc: 'PRNG seed used for phase jitter (deterministic).' },
  hazard_color: { type: 'color', default: '#cc2233', doc: 'Hazard colour as #rrggbb.' },
  hub_position: { type: 'vec3', default: [0, 0, 0], min: -10000, max: 10000, doc: 'Position of the hub [x, y, z].' },
};

export const autodoc = `# orbit_hazard_spinner

Hazards (spiked balls or blades) orbit a central hub at a given radius, angular
speed, arm count and axis. Any target touching a hazard takes damage, gated by a
per-target cooldown. Fully deterministic: same params give the same output.

## Parameters
${Object.entries(schema).map(([k, s]) => `- ${k} (${s.type}, default ${JSON.stringify(s.default)}${s.values ? ', values ' + s.values.join('|') : ''}${s.min !== undefined ? ', range ' + s.min + '..' + s.max : ''}): ${s.doc}`).join('\n')}

## Web (Three.js)
    import mod from './orbit_hazard_spinner.mjs';
    const group = mod.buildThree(THREE, { arm_count: 4, axis: 'y' });
    scene.add(group);
    // each frame; targets are { position:{x,y,z}, radius?, applyDamage?(amount, info) }
    const hits = group.userData.update(dt, { targets: [player], onDamage: (t, amt) => {} });

THREE is injected by the caller; no import of three happens in this module.

## Godot 4.4.1
    const { tscn, gd } = mod.emitGodot({ arm_count: 4 });
    // save tscn as orbit_hazard_spinner.tscn and gd as orbit_hazard_spinner.gd (same folder, res://)

Hazards are Area3D nodes under per-arm Node3D pivots. Bodies that expose a
take_damage(amount) method are hurt; the hazard_hit(body, amount) signal fires.
`;

const TAU = Math.PI * 2;
const HEX = /^#[0-9a-fA-F]{6}$/;
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const clamp = (v, lo, hi) => Math.min(hi === undefined ? Infinity : hi, Math.max(lo === undefined ? -Infinity : lo, v));
const fmt = (v) => String(Number(Number(v).toFixed(5)));
const deg2rad = (d) => (d * Math.PI) / 180;

export function validate(params = {}) {
  const errors = [];
  const input = params !== null && typeof params === 'object' && !Array.isArray(params) ? params : {};
  if (input !== params) errors.push('params: expected an object; defaults used');
  const out = {};
  for (const [name, spec] of Object.entries(schema)) {
    const v = input[name];
    let val = Array.isArray(spec.default) ? spec.default.slice() : spec.default;
    if (v !== undefined) {
      let good = false;
      switch (spec.type) {
        case 'number': if (isNum(v)) { val = clamp(v, spec.min, spec.max); good = true; } break;
        case 'integer': if (isNum(v)) { val = clamp(Math.round(v), spec.min, spec.max); good = true; } break;
        case 'boolean': if (typeof v === 'boolean') { val = v; good = true; } break;
        case 'string': if (typeof v === 'string') { val = v; good = true; } break;
        case 'enum': if (spec.values.includes(v)) { val = v; good = true; } break;
        case 'color': if (typeof v === 'string' && HEX.test(v)) { val = v.toLowerCase(); good = true; } break;
        case 'vec3': if (Array.isArray(v) && v.length === 3 && v.every(isNum)) { val = v.map((c) => clamp(c, spec.min, spec.max)); good = true; } break;
        default: break;
      }
      if (!good) errors.push(`${name}: invalid value, default used`);
    }
    out[name] = val;
  }
  return { ok: errors.length === 0, errors, params: out };
}

// Seeded PRNG (mulberry32) for deterministic phase jitter.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function phasesDeg(p) {
  const rnd = mulberry32(p.seed);
  const step = 360 / p.arm_count;
  const out = [];
  for (let i = 0; i < p.arm_count; i++) {
    const jitter = p.phase_jitter > 0 ? (rnd() - 0.5) * step * p.phase_jitter : 0;
    out.push(Number((p.phase_offset_deg + i * step + jitter).toFixed(4)));
  }
  return out;
}

// Right-handed rotation of the base direction (x for y/z axes, y for the x axis) about the axis.
function dirOf(axis, th) {
  const c = Math.cos(th), s = Math.sin(th);
  if (axis === 'y') return [c, 0, -s];
  if (axis === 'x') return [0, c, s];
  return [c, s, 0];
}
const baseOf = (axis) => (axis === 'x' ? [0, 1, 0] : [1, 0, 0]);
const hitRadiusOf = (p) => p.hazard_size * (p.hazard_kind === 'blade' ? 1.2 : 1.25);
const armLength = (p) => Math.max(p.orbit_radius - p.hub_radius, 0.1);
const hexInt = (hex) => parseInt(hex.slice(1), 16);
const bladeDims = (p) => [p.hazard_size * 2.4, p.hazard_size * 0.2, p.hazard_size * 0.6];
const armDims = (p) => {
  const L = armLength(p), t = Math.max(p.hazard_size * 0.15, 0.05);
  return p.axis === 'x' ? [t, L, t] : [L, t, t];
};

export function buildThree(THREE, params = {}) {
  const p = validate(params).params;
  const group = new THREE.Group();
  group.name = meta.id;
  group.position.set(p.hub_position[0], p.hub_position[1], p.hub_position[2]);

  const hazardMat = new THREE.MeshStandardMaterial({ color: hexInt(p.hazard_color) });
  const hubMat = new THREE.MeshStandardMaterial({ color: 0x444455 });

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(p.hub_radius, p.hub_radius, p.hub_radius * 1.2, 24), hubMat);
  hub.name = 'Hub';
  if (p.axis === 'x') hub.rotation.z = Math.PI / 2;
  if (p.axis === 'z') hub.rotation.x = Math.PI / 2;
  group.add(hub);

  const phases = phasesDeg(p);
  const arms = [];
  const hazards = [];
  const [ax, ay, az] = armDims(p);
  for (let i = 0; i < p.arm_count; i++) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(ax, ay, az), hubMat);
    arm.name = `Arm${i}`;
    group.add(arm);
    arms.push(arm);

    const hz = new THREE.Group();
    hz.name = `Hazard${i}`;
    if (p.hazard_kind === 'blade') {
      const [bx, by, bz] = bladeDims(p);
      hz.add(new THREE.Mesh(new THREE.BoxGeometry(bx, by, bz), hazardMat));
    } else {
      const s = p.hazard_size;
      hz.add(new THREE.Mesh(new THREE.SphereGeometry(s, 16, 12), hazardMat));
      // six cone spikes along +/- x, y, z
      for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
        const spike = new THREE.Mesh(new THREE.CylinderGeometry(0, s * 0.25, s * 0.9, 8), hazardMat);
        spike.position.set(dx * s * 1.1, dy * s * 1.1, dz * s * 1.1);
        if (dx !== 0) spike.rotation.z = -dx * Math.PI / 2;
        if (dy < 0) spike.rotation.x = Math.PI;
        if (dz !== 0) spike.rotation.x = dz * Math.PI / 2;
        hz.add(spike);
      }
    }
    group.add(hz);
    hazards.push(hz);
  }

  const state = { angle: 0, cooldowns: new Map(), hazardPositions: [], lastHits: [] };

  function pose() {
    const gp = group.position;
    state.hazardPositions = [];
    for (let i = 0; i < p.arm_count; i++) {
      const th = deg2rad(phases[i]) + state.angle;
      const d = dirOf(p.axis, th);
      const mid = p.hub_radius + armLength(p) / 2;
      arms[i].position.set(d[0] * mid, d[1] * mid, d[2] * mid);
      arms[i].rotation[p.axis] = th;
      hazards[i].position.set(d[0] * p.orbit_radius, d[1] * p.orbit_radius, d[2] * p.orbit_radius);
      hazards[i].rotation[p.axis] = th;
      state.hazardPositions.push({ x: gp.x + d[0] * p.orbit_radius, y: gp.y + d[1] * p.orbit_radius, z: gp.z + d[2] * p.orbit_radius });
    }
  }
  pose();

  function update(dt, ctx = {}) {
    const d = isNum(dt) && dt > 0 ? dt : 0;
    state.angle = (state.angle + p.angular_speed * d) % TAU;
    for (const [t, v] of state.cooldowns) {
      const nv = v - d;
      if (nv <= 0) state.cooldowns.delete(t); else state.cooldowns.set(t, nv);
    }
    pose();
    const hits = [];
    const hitR = hitRadiusOf(p);
    const targets = ctx && Array.isArray(ctx.targets) ? ctx.targets : [];
    for (const target of targets) {
      const tp = target && target.position;
      if (!tp || !isNum(tp.x) || !isNum(tp.y) || !isNum(tp.z) || state.cooldowns.has(target)) continue;
      const reach = hitR + (isNum(target.radius) ? target.radius : 0);
      for (let i = 0; i < state.hazardPositions.length; i++) {
        const h = state.hazardPositions[i];
        const dx = tp.x - h.x, dy = tp.y - h.y, dz = tp.z - h.z;
        if (dx * dx + dy * dy + dz * dz > reach * reach) continue;
        if (typeof target.applyDamage === 'function') target.applyDamage(p.damage, { source: meta.id, hazardIndex: i });
        if (ctx && typeof ctx.onDamage === 'function') ctx.onDamage(target, p.damage, i);
        if (p.damage_cooldown > 0) state.cooldowns.set(target, p.damage_cooldown);
        hits.push({ target, hazardIndex: i, damage: p.damage });
        break;
      }
    }
    state.lastHits = hits;
    return hits;
  }

  group.userData.wishgraph = { id: meta.id, params: p };
  group.userData.state = state;
  group.userData.update = update;
  return group;
}

export function emitGodot(params = {}) {
  const p = validate(params).params;
  const phases = phasesDeg(p);
  const base = baseOf(p.axis);
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(p.hazard_color.slice(i, i + 2), 16) / 255);
  const hitR = hitRadiusOf(p);
  const v3 = (a) => `Vector3(${a.map(fmt).join(', ')})`;
  const [ax, ay, az] = armDims(p);
  const armMid = p.hub_radius + armLength(p) / 2;
  const hubRot = p.axis === 'x' ? 'rotation = Vector3(0, 0, 1.5708)\n' : p.axis === 'z' ? 'rotation = Vector3(1.5708, 0, 0)\n' : '';
  const hubH = p.hub_radius * 1.2;

  const subs = [
    ['StandardMaterial3D', 'hub_mat', ['albedo_color = Color(0.267, 0.267, 0.333, 1)']],
    ['StandardMaterial3D', 'hazard_mat', [`albedo_color = Color(${fmt(r)}, ${fmt(g)}, ${fmt(b)}, 1)`]],
    ['CylinderMesh', 'hub_mesh', [`top_radius = ${fmt(p.hub_radius)}`, `bottom_radius = ${fmt(p.hub_radius)}`, `height = ${fmt(hubH)}`, 'material = SubResource("hub_mat")']],
    ['CylinderShape3D', 'hub_shape', [`radius = ${fmt(p.hub_radius)}`, `height = ${fmt(hubH)}`]],
    ['BoxMesh', 'arm_mesh', [`size = ${v3([ax, ay, az])}`, 'material = SubResource("hub_mat")']],
    ['SphereShape3D', 'hazard_shape', [`radius = ${fmt(hitR)}`]],
  ];
  if (p.hazard_kind === 'blade') {
    subs.push(['BoxMesh', 'hazard_mesh', [`size = ${v3(bladeDims(p))}`, 'material = SubResource("hazard_mat")']]);
  } else {
    subs.push(['SphereMesh', 'hazard_mesh', [`radius = ${fmt(p.hazard_size)}`, `height = ${fmt(p.hazard_size * 2)}`, 'material = SubResource("hazard_mat")']]);
  }

  const lines = [];
  lines.push(`[gd_scene load_steps=${subs.length + 2} format=3]`, '');
  lines.push('[ext_resource type="Script" path="res://orbit_hazard_spinner.gd" id="1_script"]', '');
  for (const [type, id, props] of subs) lines.push(`[sub_resource type="${type}" id="${id}"]`, ...props, '');
  lines.push('[node name="OrbitHazardSpinner" type="Node3D"]');
  if (p.hub_position.some((c) => c !== 0)) lines.push(`position = ${v3(p.hub_position)}`);
  lines.push('script = ExtResource("1_script")', `arm_count = ${p.arm_count}`, `orbit_radius = ${fmt(p.orbit_radius)}`,
    `angular_speed = ${fmt(p.angular_speed)}`, `axis = "${p.axis}"`, `damage = ${fmt(p.damage)}`,
    `damage_cooldown = ${fmt(p.damage_cooldown)}`, `phases_deg = PackedFloat32Array(${phases.map(fmt).join(', ')})`, '');
  lines.push('[node name="Hub" type="AnimatableBody3D" parent="."]');
  if (hubRot) lines.push(hubRot.trim());
  lines.push('', '[node name="HubMesh" type="MeshInstance3D" parent="Hub"]', 'mesh = SubResource("hub_mesh")', '');
  lines.push('[node name="HubShape" type="CollisionShape3D" parent="Hub"]', 'shape = SubResource("hub_shape")', '');
  for (let i = 0; i < p.arm_count; i++) {
    lines.push(`[node name="Arm${i}" type="Node3D" parent="."]`, '');
    lines.push(`[node name="ArmMesh" type="MeshInstance3D" parent="Arm${i}"]`, `position = ${v3(base.map((c) => c * armMid))}`, 'mesh = SubResource("arm_mesh")', '');
    lines.push(`[node name="Hazard" type="Area3D" parent="Arm${i}"]`, `position = ${v3(base.map((c) => c * p.orbit_radius))}`, '');
    lines.push(`[node name="Shape" type="CollisionShape3D" parent="Arm${i}/Hazard"]`, 'shape = SubResource("hazard_shape")', '');
    lines.push(`[node name="Visual" type="MeshInstance3D" parent="Arm${i}/Hazard"]`, 'mesh = SubResource("hazard_mesh")', '');
  }

  const gd = `# SPDX-License-Identifier: Apache-2.0
# WishGraph v2 orbit_hazard_spinner (Godot 4.4.1). Hazards are Area3D nodes under Arm<i> pivots.
extends Node3D

signal hazard_hit(body: Node3D, amount: float)

@export var arm_count: int = ${p.arm_count}
@export var orbit_radius: float = ${fmt(p.orbit_radius)}
@export var angular_speed: float = ${fmt(p.angular_speed)}
@export_enum("x", "y", "z") var axis: String = "${p.axis}"
@export var damage: float = ${fmt(p.damage)}
@export var damage_cooldown: float = ${fmt(p.damage_cooldown)}
@export var phases_deg: PackedFloat32Array = PackedFloat32Array([${phases.map(fmt).join(', ')}])

var _angle: float = 0.0
var _cooldowns: Dictionary = {}
var _pivots: Array[Node3D] = []
var _hazards: Array[Area3D] = []


func _ready() -> void:
	for i in range(arm_count):
		var pivot := get_node_or_null("Arm%d" % i) as Node3D
		if pivot == null:
			continue
		_pivots.append(pivot)
		_hazards.append(pivot.get_node("Hazard") as Area3D)
	_apply_pose()


func _axis_vec() -> Vector3:
	match axis:
		"x":
			return Vector3.RIGHT
		"z":
			return Vector3.BACK
	return Vector3.UP


func _base_vec() -> Vector3:
	return Vector3.UP if axis == "x" else Vector3.RIGHT


func _apply_pose() -> void:
	for i in range(_pivots.size()):
		var phase: float = deg_to_rad(phases_deg[i]) if i < phases_deg.size() else 0.0
		_pivots[i].basis = Basis(_axis_vec(), _angle + phase)
		_hazards[i].position = _base_vec() * orbit_radius


func _physics_process(delta: float) -> void:
	_angle = fposmod(_angle + angular_speed * delta, TAU)
	_apply_pose()
	for id in _cooldowns.keys():
		var left: float = _cooldowns[id] - delta
		if left <= 0.0:
			_cooldowns.erase(id)
		else:
			_cooldowns[id] = left
	for hazard in _hazards:
		for body in hazard.get_overlapping_bodies():
			if not body.has_method("take_damage"):
				continue
			var key: int = body.get_instance_id()
			if _cooldowns.has(key):
				continue
			body.take_damage(damage)
			if damage_cooldown > 0.0:
				_cooldowns[key] = damage_cooldown
			hazard_hit.emit(body, damage)
`;
  return { tscn: lines.join('\n') + '\n', gd };
}

export default { meta, schema, autodoc, validate, buildThree, emitGodot };
