// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// WishGraph v2 primitive: turret_aim_projectile
// A turret that tracks a target within range / turn-rate limits and fires pooled projectiles.

export const meta = {
  id: 'turret_aim_projectile',
  version: '2.0.0',
  title: 'Turret Aim + Pooled Projectiles',
  tags: ['combat', 'turret', 'projectile', 'pool', 'aim'],
};

export const schema = {
  range: { type: 'number', default: 25, min: 1, max: 500, doc: 'Max engagement distance (world units).' },
  turn_rate: { type: 'number', default: 90, min: 1, max: 1080, doc: 'Max yaw turn speed (degrees/second).' },
  fire_rate: { type: 'number', default: 2, min: 0.1, max: 60, doc: 'Shots per second.' },
  projectile_speed: { type: 'number', default: 30, min: 0.5, max: 500, doc: 'Projectile speed (units/second).' },
  projectile_lifetime: { type: 'number', default: 2.5, min: 0.05, max: 60, doc: 'Seconds before a projectile expires.' },
  damage: { type: 'number', default: 10, min: 0, max: 10000, doc: 'Damage dealt per projectile hit.' },
  pool_size: { type: 'integer', default: 16, min: 1, max: 256, doc: 'Number of pre-allocated projectiles.' },
  spread_deg: { type: 'number', default: 0, min: 0, max: 45, doc: 'Random yaw spread per shot (degrees, seeded).' },
  fire_cone_deg: { type: 'number', default: 3, min: 0.1, max: 90, doc: 'Max aim error (degrees) allowed before firing.' },
  hit_radius: { type: 'number', default: 0.5, min: 0.05, max: 20, doc: 'Target hit radius for projectile collision.' },
  barrel_length: { type: 'number', default: 1.2, min: 0.2, max: 10, doc: 'Barrel length; projectiles spawn at its tip.' },
  muzzle_offset: { type: 'vec3', default: [0, 0.4, 0], doc: 'Pivot/muzzle origin offset from turret base.' },
  projectile_shape: { type: 'enum', default: 'sphere', values: ['sphere', 'box'], doc: 'Projectile mesh shape.' },
  seed: { type: 'integer', default: 1337, min: 0, max: 2147483647, doc: 'PRNG seed for deterministic spread.' },
  color: { type: 'color', default: '#5d6d7e', doc: 'Turret body color (#rrggbb).' },
  projectile_color: { type: 'color', default: '#f4d03f', doc: 'Projectile color (#rrggbb).' },
};

export const autodoc = `# turret_aim_projectile

A turret that tracks a target inside a range, limited by a yaw turn rate, and fires
pooled projectiles at a fixed fire rate. Each projectile has speed, lifetime and damage.
Forward is +Z at yaw 0; yaw = atan2(dx, dz). Fire only when aim error <= fire_cone_deg.

## Parameters
${Object.entries(schema).map(([k, s]) => `- \`${k}\` (${s.type}, default ${JSON.stringify(s.default)}${s.min !== undefined ? `, ${s.min}..${s.max}` : ''}${s.values ? `, one of ${s.values.join('|')}` : ''}): ${s.doc}`).join('\n')}

## Web (Three.js)
\`const g = buildThree(THREE, params); scene.add(g); g.position.set(x, y, z);\`
Each frame: \`g.userData.update(dt, { target: {x, y, z}, onHit: (damage, i) => {} })\`.
Target is in world space; the group is assumed unrotated. Returns { yaw, tracking, fired, hits }.
Runtime stats live in \`g.userData.state\`.

## Godot 4.4.1
\`const { tscn, gd } = emitGodot(params)\` -> save as turret_aim_projectile.tscn and
turret_aim_projectile.gd (res://). Set \`target_path\` or put targets in group \`target_group\`.
Targets with an \`apply_damage(amount)\` method receive damage; the \`hit\` signal is also emitted.
`;

function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

export function validate(params = {}) {
  const errors = [];
  const out = {};
  const input = params && typeof params === 'object' ? params : {};
  for (const [key, s] of Object.entries(schema)) {
    let v = input[key];
    if (v === undefined || v === null) { out[key] = Array.isArray(s.default) ? [...s.default] : s.default; continue; }
    let bad = false;
    switch (s.type) {
      case 'number':
      case 'integer': {
        if (typeof v !== 'number' || !Number.isFinite(v)) { bad = true; break; }
        if (s.type === 'integer') v = Math.round(v);
        const c = clamp(v, s.min, s.max);
        if (c !== v) errors.push(`${key}: ${v} clamped to ${c}`);
        v = c;
        break;
      }
      case 'boolean': bad = typeof v !== 'boolean'; break;
      case 'string': bad = typeof v !== 'string'; break;
      case 'color': bad = !(typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v)); if (!bad) v = v.toLowerCase(); break;
      case 'enum': bad = !s.values.includes(v); break;
      case 'vec3': bad = !(Array.isArray(v) && v.length === 3 && v.every((n) => typeof n === 'number' && Number.isFinite(n))); if (!bad) v = [...v]; break;
      default: bad = true;
    }
    if (bad) {
      errors.push(`${key}: invalid value, using default`);
      v = Array.isArray(s.default) ? [...s.default] : s.default;
    }
    out[key] = v;
  }
  return { ok: errors.length === 0, errors, params: out };
}

const PIVOT_Y = 0.4;
const hexInt = (c) => parseInt(c.slice(1), 16);
const wrapPi = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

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

export function buildThree(THREE, params = {}) {
  const p = validate(params).params;
  const group = new THREE.Group();
  group.name = 'turret_aim_projectile';
  const bodyMat = new THREE.MeshStandardMaterial({ color: hexInt(p.color) });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, PIVOT_Y, 16), bodyMat);
  base.position.set(0, PIVOT_Y / 2, 0);
  group.add(base);
  const pivot = new THREE.Group();
  pivot.position.set(p.muzzle_offset[0], p.muzzle_offset[1], p.muzzle_offset[2]);
  const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, p.barrel_length), bodyMat);
  barrel.position.set(0, 0, p.barrel_length / 2);
  pivot.add(barrel);
  group.add(pivot);

  const projMat = new THREE.MeshStandardMaterial({ color: hexInt(p.projectile_color) });
  const pool = [];
  for (let i = 0; i < p.pool_size; i++) {
    const geo = p.projectile_shape === 'box' ? new THREE.BoxGeometry(0.2, 0.2, 0.2) : new THREE.SphereGeometry(0.12, 8, 6);
    const mesh = new THREE.Mesh(geo, projMat);
    mesh.visible = false;
    group.add(mesh);
    pool.push({ mesh, active: false, age: 0, vx: 0, vy: 0, vz: 0 });
  }

  const rng = mulberry32(p.seed);
  const state = { yaw: 0, cooldown: 0, fired: 0, hits: 0, damageDealt: 0, pool };
  const coneRad = (p.fire_cone_deg * Math.PI) / 180;
  const turnRad = (p.turn_rate * Math.PI) / 180;
  const spreadRad = (p.spread_deg * Math.PI) / 180;

  function fire(dx, dy, dz) {
    const slot = pool.find((s) => !s.active);
    if (!slot) return false;
    const horiz = Math.hypot(dx, dz);
    const pitch = Math.atan2(dy, horiz);
    const a = state.yaw + spreadRad * (rng() * 2 - 1);
    const cp = Math.cos(pitch);
    const dirx = Math.sin(a) * cp, diry = Math.sin(pitch), dirz = Math.cos(a) * cp;
    slot.active = true;
    slot.age = 0;
    slot.vx = dirx * p.projectile_speed; slot.vy = diry * p.projectile_speed; slot.vz = dirz * p.projectile_speed;
    slot.mesh.position.set(
      p.muzzle_offset[0] + dirx * p.barrel_length,
      p.muzzle_offset[1] + diry * p.barrel_length,
      p.muzzle_offset[2] + dirz * p.barrel_length,
    );
    slot.mesh.visible = true;
    state.fired++;
    return true;
  }

  function update(dt, ctx = {}) {
    const step = Number.isFinite(dt) && dt > 0 ? dt : 0;
    state.cooldown = Math.max(0, state.cooldown - step);
    let tracking = false, aligned = false, firedNow = 0, hitsNow = 0;
    const t = ctx && ctx.target;
    let tx = 0, ty = 0, tz = 0;
    if (t) {
      tx = t.x - group.position.x; ty = t.y - group.position.y; tz = t.z - group.position.z;
      const dist = Math.hypot(tx, ty, tz);
      if (dist <= p.range) {
        tracking = true;
        const diff = wrapPi(Math.atan2(tx, tz) - state.yaw);
        const applied = clamp(diff, -turnRad * step, turnRad * step);
        state.yaw = wrapPi(state.yaw + applied);
        pivot.rotation.y = state.yaw;
        aligned = Math.abs(diff - applied) <= coneRad;
      }
    }
    if (tracking && aligned && state.cooldown <= 0 && fire(tx, ty, tz)) {
      state.cooldown = 1 / p.fire_rate;
      firedNow = 1;
    }
    for (const s of pool) {
      if (!s.active) continue;
      s.age += step;
      const m = s.mesh.position;
      m.set(m.x + s.vx * step, m.y + s.vy * step, m.z + s.vz * step);
      if (s.age >= p.projectile_lifetime) { s.active = false; s.mesh.visible = false; continue; }
      if (t && Math.hypot(m.x - tx, m.y - ty, m.z - tz) <= p.hit_radius) {
        s.active = false; s.mesh.visible = false;
        state.hits++; hitsNow++; state.damageDealt += p.damage;
        if (typeof ctx.onHit === 'function') ctx.onHit(p.damage, t);
      }
    }
    return { yaw: state.yaw, tracking, fired: firedNow, hits: hitsNow };
  }

  group.userData.wishgraph = { id: meta.id, params: p };
  group.userData.state = state;
  group.userData.update = update;
  return group;
}

const num = (n) => (Number.isInteger(n) ? n.toFixed(1) : String(Number(n.toFixed(6))));
const col = (c) => {
  const v = hexInt(c);
  return `Color(${num(((v >> 16) & 255) / 255)}, ${num(((v >> 8) & 255) / 255)}, ${num((v & 255) / 255)}, 1)`;
};
const vec3 = (a) => `Vector3(${a.map(num).join(', ')})`;

export function emitGodot(params = {}) {
  const p = validate(params).params;
  const L = p.barrel_length;
  const gd = `# SPDX-License-Identifier: Apache-2.0
class_name TurretAimProjectile
extends Node3D
## WishGraph v2 turret_aim_projectile: tracks a target and fires pooled projectiles.

signal fired(index: int)
signal hit(target: Node3D, damage: float)

@export var target_path: NodePath
@export var target_group: StringName = &"targets"
@export var aim_range: float = ${num(p.range)}
@export var turn_rate_deg: float = ${num(p.turn_rate)}
@export var fire_rate: float = ${num(p.fire_rate)}
@export var projectile_speed: float = ${num(p.projectile_speed)}
@export var projectile_lifetime: float = ${num(p.projectile_lifetime)}
@export var damage: float = ${num(p.damage)}
@export var pool_size: int = ${p.pool_size}
@export var spread_deg: float = ${num(p.spread_deg)}
@export var fire_cone_deg: float = ${num(p.fire_cone_deg)}
@export var hit_radius: float = ${num(p.hit_radius)}
@export var barrel_length: float = ${num(L)}
@export var muzzle_offset: Vector3 = ${vec3(p.muzzle_offset)}
@export var projectile_shape: String = "${p.projectile_shape}"
@export var rng_seed: int = ${p.seed}
@export var projectile_color: Color = ${col(p.projectile_color)}

@onready var _yaw: Node3D = $Yaw
@onready var _projectiles: Node3D = $Projectiles
@onready var _sensor: Area3D = $RangeSensor

var _target: Node3D = null
var _cooldown: float = 0.0
var _rng := RandomNumberGenerator.new()
var _pool: Array[MeshInstance3D] = []
var _vel: Array[Vector3] = []
var _age: Array[float] = []
var _active: Array[bool] = []


func _ready() -> void:
	_rng.seed = rng_seed
	if not target_path.is_empty():
		_target = get_node_or_null(target_path) as Node3D
	var mat := StandardMaterial3D.new()
	mat.albedo_color = projectile_color
	for i in pool_size:
		var m := MeshInstance3D.new()
		if projectile_shape == "box":
			var b := BoxMesh.new()
			b.size = Vector3(0.2, 0.2, 0.2)
			m.mesh = b
		else:
			var s := SphereMesh.new()
			s.radius = 0.12
			s.height = 0.24
			m.mesh = s
		m.material_override = mat
		m.visible = false
		_projectiles.add_child(m)
		_pool.append(m)
		_vel.append(Vector3.ZERO)
		_age.append(0.0)
		_active.append(false)


func _acquire_target() -> void:
	if is_instance_valid(_target) and global_position.distance_to(_target.global_position) <= aim_range:
		return
	_target = null
	var best: float = INF
	for body in _sensor.get_overlapping_bodies():
		if body is Node3D and body.is_in_group(target_group):
			var d: float = global_position.distance_to(body.global_position)
			if d < best:
				best = d
				_target = body


func _physics_process(delta: float) -> void:
	_cooldown = maxf(0.0, _cooldown - delta)
	if target_path.is_empty():
		_acquire_target()
	var aligned: bool = false
	var to_t: Vector3 = Vector3.ZERO
	var tracking: bool = false
	if is_instance_valid(_target):
		to_t = _target.global_position - global_position
		if to_t.length() <= aim_range:
			tracking = true
			var diff: float = wrapf(atan2(to_t.x, to_t.z) - _yaw.rotation.y, -PI, PI)
			var max_step: float = deg_to_rad(turn_rate_deg) * delta
			var applied: float = clampf(diff, -max_step, max_step)
			_yaw.rotation.y = wrapf(_yaw.rotation.y + applied, -PI, PI)
			aligned = absf(diff - applied) <= deg_to_rad(fire_cone_deg)
	if tracking and aligned and _cooldown <= 0.0 and _fire(to_t):
		_cooldown = 1.0 / fire_rate
	_step_projectiles(delta)


func _fire(to_t: Vector3) -> bool:
	var idx: int = _active.find(false)
	if idx < 0:
		return false
	var pitch: float = atan2(to_t.y, Vector2(to_t.x, to_t.z).length())
	var a: float = _yaw.rotation.y + deg_to_rad(spread_deg) * _rng.randf_range(-1.0, 1.0)
	var dir := Vector3(sin(a) * cos(pitch), sin(pitch), cos(a) * cos(pitch))
	_active[idx] = true
	_age[idx] = 0.0
	_vel[idx] = dir * projectile_speed
	_pool[idx].global_position = global_position + muzzle_offset + dir * barrel_length
	_pool[idx].visible = true
	fired.emit(idx)
	return true


func _step_projectiles(delta: float) -> void:
	for i in _pool.size():
		if not _active[i]:
			continue
		_age[i] += delta
		_pool[i].global_position += _vel[i] * delta
		if _age[i] >= projectile_lifetime:
			_retire(i)
		elif is_instance_valid(_target) and _pool[i].global_position.distance_to(_target.global_position) <= hit_radius:
			_retire(i)
			hit.emit(_target, damage)
			if _target.has_method("apply_damage"):
				_target.call("apply_damage", damage)


func _retire(i: int) -> void:
	_active[i] = false
	_pool[i].visible = false
`;
  const tscn = `[gd_scene load_steps=6 format=3]

[ext_resource type="Script" path="res://turret_aim_projectile.gd" id="1_script"]

[sub_resource type="CylinderMesh" id="CylinderMesh_base"]
top_radius = 0.5
bottom_radius = 0.6
height = ${num(PIVOT_Y)}

[sub_resource type="BoxMesh" id="BoxMesh_barrel"]
size = Vector3(0.2, 0.2, ${num(L)})

[sub_resource type="StandardMaterial3D" id="StandardMaterial3D_body"]
albedo_color = ${col(p.color)}

[sub_resource type="SphereShape3D" id="SphereShape3D_range"]
radius = ${num(p.range)}

[node name="TurretAimProjectile" type="Node3D"]
script = ExtResource("1_script")
aim_range = ${num(p.range)}
turn_rate_deg = ${num(p.turn_rate)}
fire_rate = ${num(p.fire_rate)}
projectile_speed = ${num(p.projectile_speed)}
projectile_lifetime = ${num(p.projectile_lifetime)}
damage = ${num(p.damage)}
pool_size = ${p.pool_size}
spread_deg = ${num(p.spread_deg)}
fire_cone_deg = ${num(p.fire_cone_deg)}
hit_radius = ${num(p.hit_radius)}
barrel_length = ${num(L)}
muzzle_offset = ${vec3(p.muzzle_offset)}
projectile_shape = "${p.projectile_shape}"
rng_seed = ${p.seed}
projectile_color = ${col(p.projectile_color)}

[node name="Base" type="MeshInstance3D" parent="."]
transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, 0, ${num(PIVOT_Y / 2)}, 0)
mesh = SubResource("CylinderMesh_base")
surface_material_override/0 = SubResource("StandardMaterial3D_body")

[node name="Yaw" type="Node3D" parent="."]
transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, ${p.muzzle_offset.map(num).join(', ')})

[node name="Barrel" type="MeshInstance3D" parent="Yaw"]
transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, ${num(L / 2)})
mesh = SubResource("BoxMesh_barrel")
surface_material_override/0 = SubResource("StandardMaterial3D_body")

[node name="Projectiles" type="Node3D" parent="."]
top_level = true

[node name="RangeSensor" type="Area3D" parent="."]

[node name="RangeShape" type="CollisionShape3D" parent="RangeSensor"]
shape = SubResource("SphereShape3D_range")
`;
  return { tscn, gd };
}

export default { meta, schema, autodoc, validate, buildThree, emitGodot };
