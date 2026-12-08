// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// WishGraph v2 stdlib primitive: water_buoyancy_zone (dual target: Three.js + Godot 4.4.1)

export const meta = {
  id: 'water_buoyancy_zone',
  version: '2.0.0',
  title: 'Water Buoyancy Zone',
  tags: ['physics', 'water', 'buoyancy', 'volume', 'fluid', 'trigger'],
};

export const schema = {
  size: { type: 'vec3', default: [8, 4, 8], min: 0.1, max: 1000, doc: 'Zone extents [x,y,z] in meters; the water surface rests at +y/2.' },
  fluid_density: { type: 'number', default: 1000, min: 1, max: 20000, doc: 'Fluid density in kg/m^3 (1000 = fresh water).' },
  gravity_accel: { type: 'number', default: 9.81, min: 0, max: 100, doc: 'Gravity magnitude used for the buoyant force (m/s^2).' },
  linear_drag: { type: 'number', default: 1.5, min: 0, max: 50, doc: 'Linear drag coefficient (1/s) scaled by submerged fraction.' },
  wave_amplitude: { type: 'number', default: 0.15, min: 0, max: 10, doc: 'Peak surface wave offset in meters.' },
  wave_frequency: { type: 'number', default: 1.2, min: 0, max: 20, doc: 'Spatial wave frequency (radians per meter).' },
  wave_speed: { type: 'number', default: 1.0, min: 0, max: 20, doc: 'Wave phase speed (radians per second).' },
  wave_mode: { type: 'enum', default: 'sine', values: ['sine', 'cross', 'calm'], doc: 'Wave shape: sine (x axis), cross (x and z blend), calm (flat).' },
  object_height: { type: 'number', default: 1, min: 0.01, max: 100, doc: 'Default height of a floating body when it does not supply one.' },
  object_cross_section: { type: 'number', default: 1, min: 0.001, max: 1000, doc: 'Default horizontal cross-section area (m^2) of a floating body.' },
  color: { type: 'color', default: '#2a6fdb', doc: 'Water tint as #rrggbb.' },
  opacity: { type: 'number', default: 0.55, min: 0, max: 1, doc: 'Water surface opacity.' },
  show_surface: { type: 'boolean', default: true, doc: 'Render the visible water surface slab.' },
};

export const autodoc = `# water_buoyancy_zone

A box-shaped water volume. Bodies inside receive an upward buoyant force proportional to
their submerged depth, a linear drag that slows them, and the surface follows a deterministic
wave offset. Gravity is NOT applied by the zone; your engine applies it, the zone adds buoyancy and drag.

## Pure helpers (exported)
- \`buoyantForce(depth, density = 1000, gravity = 9.81, crossSection = 1)\` -> Newtons: density * gravity * crossSection * max(depth, 0).
- \`waveOffset(x, z, t, amplitude, frequency, speed, mode)\` -> meters.
- \`submergedDepth(surfaceY, bodyCenterY, height)\` -> depth clamped to [0, height].

## Parameters
${Object.entries(schema).map(([k, s]) => `- \`${k}\` (${s.type}, default ${JSON.stringify(s.default)}): ${s.doc}`).join('\n')}

## Usage: Three.js
\`\`\`js
const zone = buildThree(THREE, { size: [10, 4, 10], wave_amplitude: 0.2 });
scene.add(zone);
// each frame: bodies are { position, velocity, mass, height?, crossSection? }
zone.userData.update(dt, { bodies });
\`\`\`
update() advances wave time, moves the surface slab, mutates body.velocity (buoyancy + drag)
and returns per-body reports [{ index, depth, force, fraction }]. The caller integrates position.

## Usage: Godot 4.4.1
\`\`\`
const { tscn, gd } = emitGodot(params);
// save as water_buoyancy_zone.tscn and water_buoyancy_zone.gd (res://)
\`\`\`
The scene is an Area3D with a BoxShape3D and a surface MeshInstance3D. RigidBody3D bodies that enter
receive apply_central_force() buoyancy and drag from _physics_process.
`;

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function validate(params = {}) {
  const errors = [];
  let src = params;
  if (!isObj(src)) {
    errors.push('params must be an object; defaults used');
    src = {};
  }
  const out = {};
  for (const [key, spec] of Object.entries(schema)) {
    const raw = src[key];
    const dflt = Array.isArray(spec.default) ? spec.default.slice() : spec.default;
    if (raw === undefined) { out[key] = dflt; continue; }
    switch (spec.type) {
      case 'number':
      case 'integer':
        if (typeof raw !== 'number' || !Number.isFinite(raw)) {
          errors.push(`${key}: expected finite number`); out[key] = dflt;
        } else {
          const n = spec.type === 'integer' ? Math.round(raw) : raw;
          out[key] = clamp(n, spec.min ?? -Infinity, spec.max ?? Infinity);
        }
        break;
      case 'boolean':
        if (typeof raw !== 'boolean') { errors.push(`${key}: expected boolean`); out[key] = dflt; } else out[key] = raw;
        break;
      case 'vec3':
        if (!Array.isArray(raw) || raw.length !== 3 || !raw.every((n) => typeof n === 'number' && Number.isFinite(n))) {
          errors.push(`${key}: expected [x,y,z] of finite numbers`); out[key] = dflt;
        } else out[key] = raw.map((n) => clamp(n, spec.min ?? -Infinity, spec.max ?? Infinity));
        break;
      case 'color':
        if (typeof raw !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(raw)) { errors.push(`${key}: expected #rrggbb`); out[key] = dflt; } else out[key] = raw.toLowerCase();
        break;
      case 'enum':
        if (!spec.values.includes(raw)) { errors.push(`${key}: expected one of ${spec.values.join('|')}`); out[key] = dflt; } else out[key] = raw;
        break;
      default:
        out[key] = dflt;
    }
  }
  return { ok: errors.length === 0, errors, params: out };
}

/** Buoyant force (N) from submerged depth: density * gravity * crossSection * depth. */
export function buoyantForce(depth, density = 1000, gravity = 9.81, crossSection = 1) {
  const d = Number.isFinite(depth) ? Math.max(depth, 0) : 0;
  return density * gravity * crossSection * d;
}

/** Deterministic surface wave offset in meters. */
export function waveOffset(x, z, t, amplitude = 0.15, frequency = 1.2, speed = 1, mode = 'sine') {
  if (mode === 'calm') return 0;
  const a = Math.sin(frequency * x + speed * t);
  if (mode === 'cross') return amplitude * 0.5 * (a + Math.sin(frequency * 0.8 * z - speed * 0.7 * t));
  return amplitude * a;
}

/** Depth of a body (center y, height) below surfaceY, clamped to [0, height]. */
export function submergedDepth(surfaceY, bodyCenterY, height) {
  return clamp(surfaceY - (bodyCenterY - height / 2), 0, height);
}

export function buildThree(THREE, params = {}) {
  const p = validate(params).params;
  const [sx, sy, sz] = p.size;
  const group = new THREE.Group();
  group.name = 'WaterBuoyancyZone';
  const tint = parseInt(p.color.slice(1), 16);

  const volume = new THREE.Mesh(
    new THREE.BoxGeometry(sx, sy, sz),
    new THREE.MeshStandardMaterial({ color: tint, transparent: true, opacity: p.opacity * 0.5 }),
  );
  volume.name = 'Volume';
  group.add(volume);

  const surface = new THREE.Mesh(
    new THREE.BoxGeometry(sx, 0.02, sz),
    new THREE.MeshStandardMaterial({ color: tint, transparent: true, opacity: p.opacity }),
  );
  surface.name = 'Surface';
  surface.position.y = sy / 2;
  surface.visible = p.show_surface;
  group.add(surface);

  group.userData.wishgraph = { id: meta.id, params: p };
  group.userData.time = 0;
  group.userData.update = (dt = 0, ctx = {}) => {
    const step = Number.isFinite(dt) ? Math.max(dt, 0) : 0;
    group.userData.time += step;
    const t = group.userData.time;
    const wave = (x, z) => waveOffset(x, z, t, p.wave_amplitude, p.wave_frequency, p.wave_speed, p.wave_mode);
    surface.position.y = sy / 2 + wave(0, 0);
    const reports = [];
    const bodies = Array.isArray(ctx.bodies) ? ctx.bodies : [];
    bodies.forEach((b, index) => {
      if (!b || !b.position || !b.velocity) return;
      const lx = b.position.x - group.position.x;
      const lz = b.position.z - group.position.z;
      const ly = b.position.y - group.position.y;
      const h = b.height ?? p.object_height;
      const area = b.crossSection ?? p.object_cross_section;
      if (Math.abs(lx) > sx / 2 || Math.abs(lz) > sz / 2 || ly + h / 2 < -sy / 2) return;
      const depth = submergedDepth(group.position.y + sy / 2 + wave(lx, lz), b.position.y, h);
      if (depth <= 0) return;
      const fraction = depth / h;
      const mass = b.mass > 0 ? b.mass : 1;
      const force = buoyantForce(depth, p.fluid_density, p.gravity_accel, area);
      b.velocity.y += (force / mass) * step;
      const damp = Math.max(0, 1 - p.linear_drag * fraction * step);
      b.velocity.x *= damp; b.velocity.y *= damp; b.velocity.z *= damp;
      reports.push({ index, depth, force, fraction });
    });
    return reports;
  };
  return group;
}

const f = (n) => (Number.isInteger(n) ? n.toFixed(1) : String(Number(n.toFixed(5))));
const v3 = (a) => `Vector3(${a.map(f).join(', ')})`;
const col = (hex, a) => {
  const c = [1, 3, 5].map((i) => Number((parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(4)));
  return `Color(${c.join(', ')}, ${f(a)})`;
};

export function emitGodot(params = {}) {
  const p = validate(params).params;
  const modeIdx = schema.wave_mode.values.indexOf(p.wave_mode);
  const [sx, sy, sz] = p.size;
  const tscn = `[gd_scene load_steps=5 format=3]

[ext_resource type="Script" path="res://water_buoyancy_zone.gd" id="1_wbz"]

[sub_resource type="BoxShape3D" id="BoxShape3D_zone"]
size = ${v3(p.size)}

[sub_resource type="StandardMaterial3D" id="StandardMaterial3D_water"]
transparency = 1
albedo_color = ${col(p.color, p.opacity)}

[sub_resource type="BoxMesh" id="BoxMesh_surface"]
material = SubResource("StandardMaterial3D_water")
size = ${v3([sx, 0.02, sz])}

[node name="WaterBuoyancyZone" type="Area3D"]
monitoring = true
script = ExtResource("1_wbz")
size = ${v3(p.size)}
fluid_density = ${f(p.fluid_density)}
gravity_accel = ${f(p.gravity_accel)}
linear_drag = ${f(p.linear_drag)}
wave_amplitude = ${f(p.wave_amplitude)}
wave_frequency = ${f(p.wave_frequency)}
wave_speed = ${f(p.wave_speed)}
wave_mode = ${modeIdx}
object_height = ${f(p.object_height)}
object_cross_section = ${f(p.object_cross_section)}

[node name="CollisionShape3D" type="CollisionShape3D" parent="."]
shape = SubResource("BoxShape3D_zone")

[node name="Surface" type="MeshInstance3D" parent="."]
transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, 0, ${f(sy / 2)}, 0)
visible = ${p.show_surface ? 'true' : 'false'}
mesh = SubResource("BoxMesh_surface")
`;

  const gd = `# SPDX-License-Identifier: Apache-2.0
class_name WaterBuoyancyZone
extends Area3D
## water_buoyancy_zone: buoyancy proportional to submerged depth, linear drag, surface waves.

enum WaveMode { SINE, CROSS, CALM }

@export var size: Vector3 = ${v3(p.size)}
@export var fluid_density: float = ${f(p.fluid_density)}
@export var gravity_accel: float = ${f(p.gravity_accel)}
@export var linear_drag: float = ${f(p.linear_drag)}
@export var wave_amplitude: float = ${f(p.wave_amplitude)}
@export var wave_frequency: float = ${f(p.wave_frequency)}
@export var wave_speed: float = ${f(p.wave_speed)}
@export var wave_mode: WaveMode = ${modeIdx} as WaveMode
@export var object_height: float = ${f(p.object_height)}
@export var object_cross_section: float = ${f(p.object_cross_section)}

var _time: float = 0.0
var _bodies: Array[RigidBody3D] = []


static func buoyant_force(depth: float, density: float = 1000.0, gravity: float = 9.81, cross_section: float = 1.0) -> float:
	return density * gravity * cross_section * maxf(depth, 0.0)


func wave_offset(x: float, z: float, t: float) -> float:
	if wave_mode == WaveMode.CALM:
		return 0.0
	var a: float = sin(wave_frequency * x + wave_speed * t)
	if wave_mode == WaveMode.CROSS:
		return wave_amplitude * 0.5 * (a + sin(wave_frequency * 0.8 * z - wave_speed * 0.7 * t))
	return wave_amplitude * a


func _ready() -> void:
	var cs := get_node_or_null("CollisionShape3D") as CollisionShape3D
	if cs != null and cs.shape is BoxShape3D:
		(cs.shape as BoxShape3D).size = size
	body_entered.connect(_on_body_entered)
	body_exited.connect(_on_body_exited)


func _on_body_entered(body: Node3D) -> void:
	if body is RigidBody3D and not _bodies.has(body):
		_bodies.append(body as RigidBody3D)


func _on_body_exited(body: Node3D) -> void:
	if body is RigidBody3D:
		_bodies.erase(body as RigidBody3D)


func _physics_process(delta: float) -> void:
	_time += delta
	var surface := get_node_or_null("Surface") as Node3D
	if surface != null:
		surface.position.y = size.y * 0.5 + wave_offset(0.0, 0.0, _time)
	for b in _bodies:
		if not is_instance_valid(b):
			continue
		var local: Vector3 = b.global_position - global_position
		var surface_y: float = global_position.y + size.y * 0.5 + wave_offset(local.x, local.z, _time)
		var depth: float = clampf(surface_y - (b.global_position.y - object_height * 0.5), 0.0, object_height)
		if depth <= 0.0:
			continue
		var fraction: float = depth / object_height
		b.apply_central_force(Vector3.UP * buoyant_force(depth, fluid_density, gravity_accel, object_cross_section))
		b.apply_central_force(-b.linear_velocity * linear_drag * fraction * b.mass)
`;
  return { tscn, gd };
}

export default { meta, schema, autodoc, validate, buildThree, emitGodot };
