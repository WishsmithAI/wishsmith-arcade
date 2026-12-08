// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// WishGraph v2 primitive: bounce_pad_launcher
// A pad that launches bodies along a direction/impulse, with cooldown and squash-and-stretch.

export const meta = {
  id: 'bounce_pad_launcher',
  version: '2.0.0',
  title: 'Bounce Pad Launcher',
  tags: ['physics', 'trigger', 'launcher', 'animation', 'platformer'],
};

export const schema = {
  direction: { type: 'vec3', default: [0, 1, 0], min: -1, max: 1, doc: 'Launch direction (world space). Normalized at runtime; must be non-zero.' },
  impulse: { type: 'number', default: 12, min: 0, max: 200, doc: 'Launch strength. Impulse (divided by mass) or target speed, depending on launch_mode.' },
  launch_mode: { type: 'enum', default: 'impulse', values: ['impulse', 'set_velocity'], doc: 'impulse adds to velocity; set_velocity overrides it.' },
  cooldown: { type: 'number', default: 0.5, min: 0, max: 30, doc: 'Seconds the pad ignores bodies after a launch.' },
  max_launches: { type: 'integer', default: 0, min: 0, max: 100000, doc: 'Total launches allowed before the pad goes inert (0 = unlimited).' },
  squash_amount: { type: 'number', default: 0.35, min: 0, max: 0.9, doc: 'Fraction the pad compresses vertically in the squash phase.' },
  stretch_amount: { type: 'number', default: 0.25, min: 0, max: 1, doc: 'Fraction the pad overshoots vertically in the stretch phase.' },
  anim_duration: { type: 'number', default: 0.4, min: 0.05, max: 5, doc: 'Seconds for the full squash, stretch, settle animation.' },
  pad_radius: { type: 'number', default: 1, min: 0.2, max: 10, doc: 'Pad and trigger radius in meters.' },
  pad_height: { type: 'number', default: 0.2, min: 0.05, max: 2, doc: 'Resting pad thickness in meters.' },
  trigger_height: { type: 'number', default: 0.6, min: 0.1, max: 5, doc: 'Height of the trigger volume above the pad surface.' },
  pad_color: { type: 'color', default: '#ff9f1c', doc: 'Pad color as #rrggbb.' },
  show_arrow: { type: 'boolean', default: true, doc: 'Show a direction arrow above the pad.' },
};

export const autodoc = `# bounce_pad_launcher

A pad that launches bodies along a configurable direction with a given impulse. After each launch
the pad is on cooldown, and plays a deterministic squash-and-stretch animation (compress, overshoot,
settle). In Godot the trigger is an Area3D above a StaticBody3D base.

## Parameters
${Object.entries(schema).map(([k, s]) => `- \`${k}\` (${s.type}, default ${JSON.stringify(s.default)}): ${s.doc}`).join('\n')}

## Web (Three.js)
\`const g = buildThree(THREE, params); scene.add(g);\` then each frame
\`g.userData.update(dt, { bodies })\` where each body is \`{ position:{x,y,z}, velocity:{x,y,z}, mass? }\`.
update() returns the array of bodies launched this step. The pad is positioned by \`g.position\`.

## Godot 4.4.1
\`const { tscn, gd } = emitGodot(params);\` Save \`gd\` as res://bounce_pad_launcher.gd and \`tscn\` as
res://bounce_pad_launcher.tscn. RigidBody3D and CharacterBody3D bodies inside the Trigger Area3D are launched.
`;

const BASE_H = 0.1;
const HEX = /^#[0-9a-fA-F]{6}$/;
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function validate(params = {}) {
  const src = params && typeof params === 'object' ? params : {};
  const errors = [];
  const out = {};
  for (const [key, s] of Object.entries(schema)) {
    const v = src[key];
    if (v === undefined) { out[key] = Array.isArray(s.default) ? [...s.default] : s.default; continue; }
    if (s.type === 'number' || s.type === 'integer') {
      if (!isNum(v)) { errors.push(`${key}: expected finite number`); out[key] = s.default; continue; }
      const c = clamp(s.type === 'integer' ? Math.round(v) : v, s.min, s.max);
      out[key] = c;
    } else if (s.type === 'boolean') {
      if (typeof v !== 'boolean') { errors.push(`${key}: expected boolean`); out[key] = s.default; } else out[key] = v;
    } else if (s.type === 'enum') {
      if (!s.values.includes(v)) { errors.push(`${key}: expected one of ${s.values.join('|')}`); out[key] = s.default; } else out[key] = v;
    } else if (s.type === 'color') {
      if (typeof v !== 'string' || !HEX.test(v)) { errors.push(`${key}: expected #rrggbb`); out[key] = s.default; } else out[key] = v.toLowerCase();
    } else if (s.type === 'vec3') {
      const a = Array.isArray(v) ? v : (v && typeof v === 'object' ? [v.x, v.y, v.z] : null);
      if (!a || a.length !== 3 || !a.every(isNum)) { errors.push(`${key}: expected [x,y,z]`); out[key] = [...s.default]; continue; }
      const c = a.map((n) => clamp(n, s.min, s.max));
      if (Math.hypot(...c) === 0) { errors.push(`${key}: must be non-zero`); out[key] = [...s.default]; } else out[key] = c;
    }
  }
  return { ok: errors.length === 0, errors, params: out };
}

// Squash (0..0.25), stretch (0.25..0.5), settle (0.5..1). Returns vertical scale factor.
function envelope(t, squash, stretch) {
  if (t >= 1 || t < 0) return 1;
  if (t < 0.25) { const u = t / 0.25; return 1 - squash * u * u * (3 - 2 * u); }
  if (t < 0.5) { const u = (t - 0.25) / 0.25; const e = u * u * (3 - 2 * u); return (1 - squash) + (1 + stretch - (1 - squash)) * e; }
  const u = (t - 0.5) / 0.5;
  return 1 + stretch * (1 - u) * (1 - u);
}

const unit = (d) => { const l = Math.hypot(d[0], d[1], d[2]) || 1; return [d[0] / l, d[1] / l, d[2] / l]; };

export function buildThree(THREE, params = {}) {
  const { params: p } = validate(params);
  const group = new THREE.Group();
  const color = parseInt(p.pad_color.slice(1), 16);
  const top = BASE_H + p.pad_height;
  const dir = unit(p.direction);

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(p.pad_radius * 1.15, p.pad_radius * 1.15, BASE_H, 24),
    new THREE.MeshStandardMaterial({ color: 0x333344, roughness: 0.8 }),
  );
  base.position.set(0, BASE_H / 2, 0);
  base.name = 'Base';

  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(p.pad_radius, p.pad_radius, p.pad_height, 24),
    new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.1 }),
  );
  pad.position.set(0, BASE_H + p.pad_height / 2, 0);
  pad.name = 'Pad';

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(p.pad_radius * 0.7, 0.04, 8, 32),
    new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: color }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.set(0, top + 0.01, 0);
  ring.name = 'Ring';

  const arrow = new THREE.Mesh(
    new THREE.CylinderGeometry(0, p.pad_radius * 0.15, 0.4, 12),
    new THREE.MeshStandardMaterial({ color: 0xffffff }),
  );
  arrow.position.set(0, top + 0.35, 0);
  arrow.rotation.x = Math.atan2(dir[2], dir[1]);
  arrow.rotation.z = Math.atan2(-dir[0], Math.hypot(dir[1], dir[2]));
  arrow.visible = p.show_arrow;
  arrow.name = 'Arrow';

  group.add(base); group.add(pad); group.add(ring); group.add(arrow);

  const state = { cooldownLeft: 0, animT: -1, launches: 0 };

  function applyScale() {
    const t = state.animT < 0 ? 1 : state.animT / p.anim_duration;
    const sy = envelope(t, p.squash_amount, p.stretch_amount);
    const sxz = 1 + (1 - sy) * 0.5;
    pad.scale.set(sxz, sy, sxz);
    pad.position.y = BASE_H + (p.pad_height * sy) / 2;
  }

  function update(dt, ctx = {}) {
    const step = isNum(dt) && dt > 0 ? dt : 0;
    state.cooldownLeft = Math.max(0, state.cooldownLeft - step);
    if (state.animT >= 0) {
      state.animT += step;
      if (state.animT >= p.anim_duration) state.animT = -1;
    }
    const launched = [];
    const exhausted = p.max_launches > 0 && state.launches >= p.max_launches;
    if (state.cooldownLeft <= 0 && !exhausted && Array.isArray(ctx.bodies)) {
      const gp = group.position;
      const yLo = gp.y + top;
      const yHi = yLo + p.trigger_height;
      for (const b of ctx.bodies) {
        if (!b || !b.position || !b.velocity) continue;
        const dx = b.position.x - gp.x, dz = b.position.z - gp.z;
        if (Math.hypot(dx, dz) > p.pad_radius || b.position.y < yLo || b.position.y > yHi) continue;
        const k = p.launch_mode === 'impulse' ? p.impulse / (isNum(b.mass) && b.mass > 0 ? b.mass : 1) : p.impulse;
        if (p.launch_mode === 'impulse') {
          b.velocity.x += dir[0] * k; b.velocity.y += dir[1] * k; b.velocity.z += dir[2] * k;
        } else {
          b.velocity.x = dir[0] * k; b.velocity.y = dir[1] * k; b.velocity.z = dir[2] * k;
        }
        launched.push(b);
      }
      if (launched.length > 0) {
        state.launches += 1;
        state.cooldownLeft = p.cooldown;
        state.animT = 0;
      }
    }
    applyScale();
    return launched;
  }

  group.userData.wishgraph = { id: meta.id, params: p };
  group.userData.state = state;
  group.userData.update = update;
  return group;
}

const f = (n) => { const s = String(n); return /^-?\d+$/.test(s) ? `${s}.0` : s; };
const v3 = (a) => `Vector3(${a.map(f).join(', ')})`;
const col = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return `Color(${c.map((x) => f(Math.round(x * 1000) / 1000)).join(', ')}, 1)`;
};

export function emitGodot(params = {}) {
  const { params: p } = validate(params);
  const top = BASE_H + p.pad_height;
  const tr = (y) => `Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, 0, ${f(y)}, 0)`;

  const tscn = `[gd_scene load_steps=8 format=3]

[ext_resource type="Script" path="res://bounce_pad_launcher.gd" id="1_script"]

[sub_resource type="CylinderMesh" id="CylinderMesh_base"]
top_radius = ${f(p.pad_radius * 1.15)}
bottom_radius = ${f(p.pad_radius * 1.15)}
height = ${f(BASE_H)}

[sub_resource type="CylinderShape3D" id="CylinderShape3D_base"]
radius = ${f(p.pad_radius * 1.15)}
height = ${f(BASE_H)}

[sub_resource type="CylinderMesh" id="CylinderMesh_pad"]
top_radius = ${f(p.pad_radius)}
bottom_radius = ${f(p.pad_radius)}
height = ${f(p.pad_height)}

[sub_resource type="StandardMaterial3D" id="StandardMaterial3D_pad"]
albedo_color = ${col(p.pad_color)}
roughness = 0.4

[sub_resource type="CylinderMesh" id="CylinderMesh_arrow"]
top_radius = 0.0
bottom_radius = ${f(p.pad_radius * 0.15)}
height = 0.4

[sub_resource type="CylinderShape3D" id="CylinderShape3D_trigger"]
radius = ${f(p.pad_radius)}
height = ${f(p.trigger_height)}

[node name="BouncePadLauncher" type="Node3D"]
script = ExtResource("1_script")

[node name="Base" type="StaticBody3D" parent="."]
transform = ${tr(BASE_H / 2)}

[node name="BaseMesh" type="MeshInstance3D" parent="Base"]
mesh = SubResource("CylinderMesh_base")

[node name="BaseShape" type="CollisionShape3D" parent="Base"]
shape = SubResource("CylinderShape3D_base")

[node name="Pad" type="MeshInstance3D" parent="."]
transform = ${tr(BASE_H + p.pad_height / 2)}
mesh = SubResource("CylinderMesh_pad")
surface_material_override/0 = SubResource("StandardMaterial3D_pad")

[node name="Arrow" type="MeshInstance3D" parent="."]
transform = ${tr(top + 0.35)}
visible = ${p.show_arrow}
mesh = SubResource("CylinderMesh_arrow")

[node name="Trigger" type="Area3D" parent="."]
transform = ${tr(top + p.trigger_height / 2)}

[node name="TriggerShape" type="CollisionShape3D" parent="Trigger"]
shape = SubResource("CylinderShape3D_trigger")
`;

  const gd = `# SPDX-License-Identifier: Apache-2.0
# WishGraph v2 bounce_pad_launcher (Godot 4.4.1)
extends Node3D

@export var direction: Vector3 = ${v3(p.direction)}
@export var impulse: float = ${f(p.impulse)}
@export_enum("impulse", "set_velocity") var launch_mode: String = "${p.launch_mode}"
@export var cooldown: float = ${f(p.cooldown)}
@export var max_launches: int = ${p.max_launches}
@export_range(0.0, 0.9, 0.01) var squash_amount: float = ${f(p.squash_amount)}
@export_range(0.0, 1.0, 0.01) var stretch_amount: float = ${f(p.stretch_amount)}
@export var anim_duration: float = ${f(p.anim_duration)}
@export var pad_height: float = ${f(p.pad_height)}
@export var show_arrow: bool = ${p.show_arrow}

const BASE_H: float = ${f(BASE_H)}

@onready var _pad: MeshInstance3D = $Pad
@onready var _arrow: MeshInstance3D = $Arrow
@onready var _trigger: Area3D = $Trigger

var _cooldown_left: float = 0.0
var _anim_t: float = -1.0
var _launches: int = 0


func _ready() -> void:
	_arrow.visible = show_arrow
	_arrow.quaternion = Quaternion(Vector3.UP, direction.normalized())


func _envelope(t: float) -> float:
	if t >= 1.0 or t < 0.0:
		return 1.0
	if t < 0.25:
		var u: float = t / 0.25
		return 1.0 - squash_amount * u * u * (3.0 - 2.0 * u)
	if t < 0.5:
		var u2: float = (t - 0.25) / 0.25
		var e: float = u2 * u2 * (3.0 - 2.0 * u2)
		return (1.0 - squash_amount) + (1.0 + stretch_amount - (1.0 - squash_amount)) * e
	var u3: float = (t - 0.5) / 0.5
	return 1.0 + stretch_amount * (1.0 - u3) * (1.0 - u3)


func _launch(body: Node3D) -> bool:
	var dir: Vector3 = direction.normalized()
	if body is RigidBody3D:
		var rb: RigidBody3D = body as RigidBody3D
		if launch_mode == "set_velocity":
			rb.linear_velocity = dir * impulse
		else:
			rb.apply_central_impulse(dir * impulse)
		return true
	if body is CharacterBody3D:
		var cb: CharacterBody3D = body as CharacterBody3D
		if launch_mode == "set_velocity":
			cb.velocity = dir * impulse
		else:
			cb.velocity += dir * impulse
		return true
	return false


func _physics_process(delta: float) -> void:
	_cooldown_left = maxf(_cooldown_left - delta, 0.0)
	if _anim_t >= 0.0:
		_anim_t += delta
		if _anim_t >= anim_duration:
			_anim_t = -1.0
	var exhausted: bool = max_launches > 0 and _launches >= max_launches
	if _cooldown_left <= 0.0 and not exhausted:
		var launched: int = 0
		for body in _trigger.get_overlapping_bodies():
			if _launch(body as Node3D):
				launched += 1
		if launched > 0:
			_launches += 1
			_cooldown_left = cooldown
			_anim_t = 0.0
	var t: float = 1.0 if _anim_t < 0.0 else _anim_t / anim_duration
	var sy: float = _envelope(t)
	var sxz: float = 1.0 + (1.0 - sy) * 0.5
	_pad.scale = Vector3(sxz, sy, sxz)
	_pad.position.y = BASE_H + pad_height * sy * 0.5
`;
  return { tscn, gd };
}

export default { meta, schema, autodoc, validate, buildThree, emitGodot };
