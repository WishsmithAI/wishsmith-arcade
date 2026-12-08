// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// WishGraph v2 primitive: destructible_crate_burst
// A crate with hit points that bursts into N seeded-PRNG shards, optionally dropping loot.

export const meta = {
  id: 'destructible_crate_burst',
  version: '2.0.0',
  title: 'Destructible Crate Burst',
  tags: ['destructible', 'crate', 'physics', 'loot', 'particles', 'seeded'],
};

export const schema = {
  seed: { type: 'integer', default: 1337, min: 0, max: 4294967295, doc: 'Seed for the mulberry32 PRNG driving shard velocities and loot roll.' },
  hit_points: { type: 'integer', default: 3, min: 1, max: 100, doc: 'Hit points of the intact crate.' },
  damage_per_hit: { type: 'number', default: 1, min: 0.01, max: 100, doc: 'Damage applied by one hit when no explicit amount is given.' },
  shard_count: { type: 'integer', default: 12, min: 1, max: 64, doc: 'Number of shards spawned when the crate breaks.' },
  shard_size: { type: 'number', default: 0.18, min: 0.02, max: 2, doc: 'Edge length of a shard in meters.' },
  burst_speed: { type: 'number', default: 5, min: 0, max: 50, doc: 'Base outward shard speed in m/s (each shard varies 0.6x to 1.4x).' },
  upward_bias: { type: 'number', default: 0.8, min: 0, max: 5, doc: 'Vertical velocity as a fraction of shard speed.' },
  gravity: { type: 'number', default: 9.8, min: 0, max: 50, doc: 'Downward acceleration in m/s^2 applied to shards and loot.' },
  shard_lifetime: { type: 'number', default: 2.5, min: 0.1, max: 60, doc: 'Seconds before a shard despawns.' },
  fade_time: { type: 'number', default: 0.8, min: 0, max: 60, doc: 'Seconds at the end of the lifetime over which shards fade out (clamped to lifetime).' },
  spin_speed: { type: 'number', default: 6, min: 0, max: 50, doc: 'Maximum shard angular speed in rad/s.' },
  floor_y: { type: 'number', default: 0, min: -100, max: 100, doc: 'Local floor height; shards and loot rest here.' },
  crate_size: { type: 'vec3', default: [1, 1, 1], min: 0.1, max: 10, doc: 'Crate extents [x, y, z] in meters.' },
  crate_color: { type: 'color', default: '#a0672f', doc: 'Crate and shard color as #rrggbb.' },
  drop_loot: { type: 'boolean', default: true, doc: 'Whether a loot item may drop when the crate breaks.' },
  loot_chance: { type: 'number', default: 0.5, min: 0, max: 1, doc: 'Probability (0..1) that loot drops, rolled from the seeded PRNG.' },
  loot_type: { type: 'enum', default: 'coin', values: ['coin', 'health', 'ammo'], doc: 'Loot kind: coin (cylinder), health (sphere), ammo (box).' },
};

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const f = (n) => (Number.isInteger(n) ? n.toFixed(1) : String(n));
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

export const autodoc = [
  '# destructible_crate_burst',
  '',
  'A crate with hit points. When hit points reach zero the crate vanishes and bursts into `shard_count`',
  'shards flung outward with velocities drawn from a seeded mulberry32 PRNG. A loot item may drop.',
  'Shards fall under gravity, fade over `fade_time`, and despawn after `shard_lifetime`.',
  '',
  '## Parameters',
  ...Object.entries(schema).map(([k, s]) => {
    const range = s.values ? `one of ${s.values.join('|')}` : s.min !== undefined ? `${s.min}..${s.max}` : 'free';
    return `- \`${k}\` (${s.type}, default \`${JSON.stringify(s.default)}\`, ${range}): ${s.doc}`;
  }),
  '',
  '## Usage: Three.js',
  '`const g = buildThree(THREE, params); scene.add(g);` then each frame call',
  '`g.userData.update(dt, { damage: 1 })` (or `{ hits: n }`). `g.userData.hit(amount)` also damages the crate.',
  '`g.userData.state` exposes `hp`, `broken`, `shards`, `loot`.',
  '',
  '## Usage: Godot 4.4.1',
  '`const { tscn, gd } = emitGodot(params)`; save as `destructible_crate_burst.tscn` and',
  '`destructible_crate_burst.gd` in the same folder (script path `res://destructible_crate_burst.gd`).',
  'Call `apply_damage()` on the root, or let an Area3D with a `damage` meta enter the HitArea.',
].join('\n');

export function validate(params = {}) {
  const errors = [];
  const src = params && typeof params === 'object' && !Array.isArray(params) ? params : {};
  if (src !== params) errors.push('params must be an object; defaults used');
  const out = {};
  for (const [key, s] of Object.entries(schema)) {
    const raw = src[key];
    const def = Array.isArray(s.default) ? [...s.default] : s.default;
    if (raw === undefined || raw === null) { out[key] = def; continue; }
    switch (s.type) {
      case 'number':
      case 'integer':
        if (!isNum(raw)) { errors.push(`${key}: expected finite number`); out[key] = def; break; }
        out[key] = clamp(s.type === 'integer' ? Math.round(raw) : raw, s.min, s.max);
        break;
      case 'boolean':
        if (typeof raw !== 'boolean') { errors.push(`${key}: expected boolean`); out[key] = def; } else out[key] = raw;
        break;
      case 'vec3':
        if (!Array.isArray(raw) || raw.length !== 3 || !raw.every(isNum)) { errors.push(`${key}: expected [x, y, z] numbers`); out[key] = def; } else out[key] = raw.map((v) => clamp(v, s.min, s.max));
        break;
      case 'color':
        if (typeof raw !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(raw)) { errors.push(`${key}: expected #rrggbb`); out[key] = def; } else out[key] = raw.toLowerCase();
        break;
      case 'enum':
        if (!s.values.includes(raw)) { errors.push(`${key}: expected one of ${s.values.join('|')}`); out[key] = def; } else out[key] = raw;
        break;
      default:
        out[key] = def;
    }
  }
  out.fade_time = Math.min(out.fade_time, out.shard_lifetime);
  return { ok: errors.length === 0, errors, params: out };
}

// Deterministic PRNG (mulberry32); identical algorithm is emitted into the GDScript.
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

const LOOT_COLORS = { coin: '#ffd23f', health: '#e63946', ammo: '#4ea8de' };
const LOOT_HALF = 0.15;

export function buildThree(THREE, params = {}) {
  const p = validate(params).params;
  const [sx, sy, sz] = p.crate_size;
  const colorNum = parseInt(p.crate_color.slice(1), 16);
  const group = new THREE.Group();
  group.name = 'DestructibleCrate';

  const crate = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), new THREE.MeshStandardMaterial({ color: colorNum }));
  crate.name = 'crate';
  crate.position.set(0, sy / 2, 0);
  group.add(crate);

  const rng = mulberry32(p.seed);
  const state = { hp: p.hit_points, broken: false, shards: [], loot: null };

  function dispose(mesh) {
    group.remove(mesh);
    if (mesh.geometry && mesh.geometry.dispose) mesh.geometry.dispose();
    if (mesh.material && mesh.material.dispose) mesh.material.dispose();
  }

  function makeLoot() {
    let geo;
    if (p.loot_type === 'coin') geo = new THREE.CylinderGeometry(LOOT_HALF, LOOT_HALF, 0.04, 16);
    else if (p.loot_type === 'health') geo = new THREE.SphereGeometry(LOOT_HALF, 12, 8);
    else geo = new THREE.BoxGeometry(LOOT_HALF * 2, LOOT_HALF * 1.2, LOOT_HALF * 2);
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: parseInt(LOOT_COLORS[p.loot_type].slice(1), 16) }));
    mesh.name = 'loot_' + p.loot_type;
    mesh.position.set(0, sy / 2, 0);
    group.add(mesh);
    return { mesh, vy: p.burst_speed * 0.5 };
  }

  function breakApart() {
    state.broken = true;
    state.hp = 0;
    crate.visible = false;
    for (let i = 0; i < p.shard_count; i++) {
      const az = rng() * Math.PI * 2;
      const elev = rng();
      const spd = p.burst_speed * (0.6 + 0.8 * rng());
      const ox = (rng() - 0.5) * sx;
      const oy = (rng() - 0.5) * sy;
      const oz = (rng() - 0.5) * sz;
      const spinX = (rng() * 2 - 1) * p.spin_speed;
      const spinY = (rng() * 2 - 1) * p.spin_speed;
      const mat = new THREE.MeshStandardMaterial({ color: colorNum, transparent: true, opacity: 1 });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(p.shard_size, p.shard_size * 0.5, p.shard_size), mat);
      mesh.name = 'shard_' + i;
      mesh.position.set(ox, sy / 2 + oy, oz);
      group.add(mesh);
      state.shards.push({
        mesh, mat, age: 0, spinX, spinY,
        vx: Math.cos(az) * spd, vy: p.upward_bias * spd * (0.5 + elev), vz: Math.sin(az) * spd,
      });
    }
    const roll = rng(); // always drawn so the stream stays aligned regardless of loot settings
    if (p.drop_loot && roll < p.loot_chance) state.loot = makeLoot();
  }

  function hit(amount) {
    const dmg = amount === undefined ? p.damage_per_hit : amount;
    if (state.broken || !isNum(dmg) || dmg <= 0) return false;
    state.hp -= dmg;
    if (state.hp > 0) return false;
    breakApart();
    return true;
  }

  function update(dt, ctx) {
    const c = ctx && typeof ctx === 'object' ? ctx : {};
    const step = isNum(dt) && dt > 0 ? dt : 0;
    if (isNum(c.hits) && c.hits > 0) hit(c.hits * p.damage_per_hit);
    if (isNum(c.damage) && c.damage > 0) hit(c.damage);
    if (!state.broken) return;
    const fadeStart = p.shard_lifetime - p.fade_time;
    for (let i = state.shards.length - 1; i >= 0; i--) {
      const s = state.shards[i];
      s.vy -= p.gravity * step;
      s.mesh.position.x += s.vx * step;
      s.mesh.position.y += s.vy * step;
      s.mesh.position.z += s.vz * step;
      if (s.mesh.position.y < p.floor_y) { s.mesh.position.y = p.floor_y; s.vy = 0; s.vx *= 0.5; s.vz *= 0.5; }
      s.mesh.rotation.x += s.spinX * step;
      s.mesh.rotation.y += s.spinY * step;
      s.age += step;
      if (s.age >= p.shard_lifetime) { dispose(s.mesh); state.shards.splice(i, 1); continue; }
      if (s.age > fadeStart) s.mat.opacity = clamp(1 - (s.age - fadeStart) / Math.max(p.fade_time, 0.001), 0, 1);
    }
    if (state.loot) {
      const l = state.loot;
      l.vy -= p.gravity * step;
      l.mesh.position.y += l.vy * step;
      if (l.mesh.position.y < p.floor_y + LOOT_HALF) { l.mesh.position.y = p.floor_y + LOOT_HALF; l.vy = 0; }
      l.mesh.rotation.y += 1.5 * step;
    }
  }

  group.userData.wishgraph = { id: meta.id, params: p };
  group.userData.state = state;
  group.userData.hit = hit;
  group.userData.update = update;
  return group;
}

export function emitGodot(params = {}) {
  const p = validate(params).params;
  const [sx, sy, sz] = p.crate_size;
  const hex = p.crate_color.slice(1);
  const [r, g, b] = [0, 2, 4].map((i) => Number((parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(4)));
  const v3 = (x, y, z) => `Vector3(${f(x)}, ${f(y)}, ${f(z)})`;
  const col = `Color(${f(r)}, ${f(g)}, ${f(b)}, 1.0)`;

  const tscn = `[gd_scene load_steps=6 format=3]

[ext_resource type="Script" path="res://destructible_crate_burst.gd" id="1_script"]

[sub_resource type="BoxShape3D" id="BoxShape3D_body"]
size = ${v3(sx, sy, sz)}

[sub_resource type="BoxMesh" id="BoxMesh_crate"]
size = ${v3(sx, sy, sz)}

[sub_resource type="StandardMaterial3D" id="StandardMaterial3D_crate"]
albedo_color = ${col}

[sub_resource type="BoxShape3D" id="BoxShape3D_hit"]
size = ${v3(sx * 1.1, sy * 1.1, sz * 1.1)}

[node name="DestructibleCrate" type="Node3D"]
script = ExtResource("1_script")
seed_value = ${p.seed}
hit_points = ${p.hit_points}
damage_per_hit = ${f(p.damage_per_hit)}
shard_count = ${p.shard_count}
shard_size = ${f(p.shard_size)}
burst_speed = ${f(p.burst_speed)}
upward_bias = ${f(p.upward_bias)}
gravity = ${f(p.gravity)}
shard_lifetime = ${f(p.shard_lifetime)}
fade_time = ${f(p.fade_time)}
spin_speed = ${f(p.spin_speed)}
floor_y = ${f(p.floor_y)}
crate_size = ${v3(sx, sy, sz)}
crate_color = ${col}
drop_loot = ${p.drop_loot}
loot_chance = ${f(p.loot_chance)}
loot_type = "${p.loot_type}"

[node name="Body" type="StaticBody3D" parent="."]
transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, 0, ${f(sy / 2)}, 0)

[node name="Collision" type="CollisionShape3D" parent="Body"]
shape = SubResource("BoxShape3D_body")

[node name="Mesh" type="MeshInstance3D" parent="Body"]
mesh = SubResource("BoxMesh_crate")
surface_material_override/0 = SubResource("StandardMaterial3D_crate")

[node name="HitArea" type="Area3D" parent="."]
transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, 0, ${f(sy / 2)}, 0)

[node name="Shape" type="CollisionShape3D" parent="HitArea"]
shape = SubResource("BoxShape3D_hit")

[node name="Shards" type="Node3D" parent="."]

[connection signal="area_entered" from="HitArea" to="." method="_on_hit_area_entered"]
`;

  const gd = `# SPDX-License-Identifier: Apache-2.0
# destructible_crate_burst - generated by WishGraph v2 (Godot 4.4.1)
class_name DestructibleCrateBurst
extends Node3D

signal broken(at: Vector3)
signal loot_dropped(kind: String, at: Vector3)

@export var seed_value: int = ${p.seed}
@export var hit_points: int = ${p.hit_points}
@export var damage_per_hit: float = ${f(p.damage_per_hit)}
@export var shard_count: int = ${p.shard_count}
@export var shard_size: float = ${f(p.shard_size)}
@export var burst_speed: float = ${f(p.burst_speed)}
@export var upward_bias: float = ${f(p.upward_bias)}
@export var gravity: float = ${f(p.gravity)}
@export var shard_lifetime: float = ${f(p.shard_lifetime)}
@export var fade_time: float = ${f(p.fade_time)}
@export var spin_speed: float = ${f(p.spin_speed)}
@export var floor_y: float = ${f(p.floor_y)}
@export var crate_size: Vector3 = ${v3(sx, sy, sz)}
@export var crate_color: Color = ${col}
@export var drop_loot: bool = ${p.drop_loot}
@export_range(0.0, 1.0) var loot_chance: float = ${f(p.loot_chance)}
@export_enum("coin", "health", "ammo") var loot_type: String = "${p.loot_type}"

const LOOT_HALF: float = 0.15

var hp: float = 0.0
var is_broken: bool = false
var _rng: int = 0
var _shards: Array[Dictionary] = []
var _loot_node: MeshInstance3D = null
var _loot_vy: float = 0.0


func _ready() -> void:
	_rng = seed_value & 0xFFFFFFFF
	hp = float(hit_points)


# mulberry32, identical to the web target.
func _rand() -> float:
	_rng = (_rng + 0x6D2B79F5) & 0xFFFFFFFF
	var t: int = _rng
	t = ((t ^ (t >> 15)) * (t | 1)) & 0xFFFFFFFF
	t = (t ^ ((t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF)) & 0xFFFFFFFF
	return float((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296.0


func apply_damage(amount: float = -1.0) -> bool:
	if is_broken:
		return false
	var dmg: float = damage_per_hit if amount < 0.0 else amount
	if dmg <= 0.0:
		return false
	hp -= dmg
	if hp > 0.0:
		return false
	_break_apart()
	return true


func _on_hit_area_entered(area: Area3D) -> void:
	apply_damage(float(area.get_meta("damage", damage_per_hit)))


func _break_apart() -> void:
	is_broken = true
	hp = 0.0
	$Body/Collision.set_deferred("disabled", true)
	$Body/Mesh.visible = false
	$HitArea/Shape.set_deferred("disabled", true)
	var half_h: float = crate_size.y * 0.5
	for i in range(shard_count):
		var az: float = _rand() * TAU
		var elev: float = _rand()
		var spd: float = burst_speed * (0.6 + 0.8 * _rand())
		var ox: float = (_rand() - 0.5) * crate_size.x
		var oy: float = (_rand() - 0.5) * crate_size.y
		var oz: float = (_rand() - 0.5) * crate_size.z
		var spin_x: float = (_rand() * 2.0 - 1.0) * spin_speed
		var spin_y: float = (_rand() * 2.0 - 1.0) * spin_speed
		var mat := StandardMaterial3D.new()
		mat.albedo_color = crate_color
		mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		var box := BoxMesh.new()
		box.size = Vector3(shard_size, shard_size * 0.5, shard_size)
		var node := MeshInstance3D.new()
		node.mesh = box
		node.material_override = mat
		node.name = "Shard%d" % i
		$Shards.add_child(node)
		node.position = Vector3(ox, half_h + oy, oz)
		_shards.append({
			"node": node,
			"mat": mat,
			"vel": Vector3(cos(az) * spd, upward_bias * spd * (0.5 + elev), sin(az) * spd),
			"spin": Vector2(spin_x, spin_y),
			"age": 0.0,
		})
	var roll: float = _rand()
	broken.emit(global_position)
	if drop_loot and roll < loot_chance:
		_spawn_loot(half_h)


func _spawn_loot(half_h: float) -> void:
	var mesh: Mesh
	var tint: Color
	match loot_type:
		"coin":
			var cyl := CylinderMesh.new()
			cyl.top_radius = LOOT_HALF
			cyl.bottom_radius = LOOT_HALF
			cyl.height = 0.04
			mesh = cyl
			tint = Color("#ffd23f")
		"health":
			var sph := SphereMesh.new()
			sph.radius = LOOT_HALF
			sph.height = LOOT_HALF * 2.0
			mesh = sph
			tint = Color("#e63946")
		_:
			var bx := BoxMesh.new()
			bx.size = Vector3(LOOT_HALF * 2.0, LOOT_HALF * 1.2, LOOT_HALF * 2.0)
			mesh = bx
			tint = Color("#4ea8de")
	var mat := StandardMaterial3D.new()
	mat.albedo_color = tint
	_loot_node = MeshInstance3D.new()
	_loot_node.mesh = mesh
	_loot_node.material_override = mat
	_loot_node.name = "Loot"
	add_child(_loot_node)
	_loot_node.position = Vector3(0.0, half_h, 0.0)
	_loot_vy = burst_speed * 0.5
	loot_dropped.emit(loot_type, _loot_node.global_position)


func _physics_process(delta: float) -> void:
	if not is_broken:
		return
	var fade_start: float = shard_lifetime - fade_time
	var i: int = _shards.size() - 1
	while i >= 0:
		var s: Dictionary = _shards[i]
		var node: MeshInstance3D = s["node"]
		var vel: Vector3 = s["vel"]
		vel.y -= gravity * delta
		node.position += vel * delta
		if node.position.y < floor_y:
			node.position.y = floor_y
			vel = Vector3(vel.x * 0.5, 0.0, vel.z * 0.5)
		s["vel"] = vel
		var spin: Vector2 = s["spin"]
		node.rotation.x += spin.x * delta
		node.rotation.y += spin.y * delta
		var age: float = float(s["age"]) + delta
		s["age"] = age
		if age >= shard_lifetime:
			node.queue_free()
			_shards.remove_at(i)
		elif age > fade_start:
			var mat: StandardMaterial3D = s["mat"]
			var alpha: float = clampf(1.0 - (age - fade_start) / maxf(fade_time, 0.001), 0.0, 1.0)
			mat.albedo_color = Color(crate_color.r, crate_color.g, crate_color.b, alpha)
		i -= 1
	if _loot_node != null:
		_loot_vy -= gravity * delta
		_loot_node.position.y += _loot_vy * delta
		if _loot_node.position.y < floor_y + LOOT_HALF:
			_loot_node.position.y = floor_y + LOOT_HALF
			_loot_vy = 0.0
		_loot_node.rotation.y += 1.5 * delta
`;
  return { tscn, gd };
}

export default { meta, schema, autodoc, validate, buildThree, emitGodot };
