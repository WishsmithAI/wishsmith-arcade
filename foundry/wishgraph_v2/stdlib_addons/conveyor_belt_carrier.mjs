// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// WishGraph v2 stdlib primitive: conveyor_belt_carrier
// A belt surface that carries bodies along a direction at a given speed,
// with scrolling stripe visuals. Reversible. Dual target: Three.js + Godot 4.4.1.

export const meta = {
  id: 'conveyor_belt_carrier',
  version: '2.0.0',
  title: 'Conveyor Belt Carrier',
  tags: ['physics', 'mechanism', 'conveyor', 'carrier', 'industrial', 'static-body'],
};

export const schema = {
  direction: { type: 'vec3', default: [1, 0, 0], doc: 'World travel direction (normalized internally; must be non-zero).' },
  speed: { type: 'number', default: 2, min: 0, max: 50, doc: 'Belt surface speed in units/second.' },
  reversed: { type: 'boolean', default: false, doc: 'Flip the carry direction and the stripe scroll.' },
  enabled: { type: 'boolean', default: true, doc: 'When false the belt is stopped.' },
  length: { type: 'number', default: 4, min: 0.5, max: 100, doc: 'Belt length along its travel axis.' },
  width: { type: 'number', default: 1.2, min: 0.2, max: 50, doc: 'Belt width across the travel axis.' },
  thickness: { type: 'number', default: 0.2, min: 0.02, max: 5, doc: 'Belt body thickness (top surface sits at local y = 0).' },
  stripe_count: { type: 'integer', default: 8, min: 1, max: 64, doc: 'Number of scrolling stripes.' },
  stripe_width: { type: 'number', default: 0.12, min: 0.01, max: 2, doc: 'Stripe extent along the travel axis.' },
  stripe_scroll_scale: { type: 'number', default: 1, min: 0, max: 4, doc: 'Visual scroll speed as a multiple of belt speed.' },
  carry_height: { type: 'number', default: 0.5, min: 0.01, max: 10, doc: 'Web target: bodies this far above the surface are carried.' },
  rails: { type: 'boolean', default: true, doc: 'Add side rails.' },
  belt_color: { type: 'color', default: '#2b2f36', doc: 'Belt base color (#rrggbb).' },
  stripe_color: { type: 'color', default: '#f2b705', doc: 'Stripe color (#rrggbb).' },
  style: { type: 'enum', default: 'flat', values: ['flat', 'cleated'], doc: 'flat: low stripes; cleated: raised ribs.' },
  label: { type: 'string', default: 'ConveyorBeltCarrier', doc: 'Root node name (sanitized for Godot).' },
};

export const autodoc = [
  '# conveyor_belt_carrier',
  '',
  'A belt surface that carries bodies along a direction at a given speed, with',
  'scrolling stripe visuals. The belt is reversible and can be switched off.',
  'Belt top surface lies at local y = 0; local +X is the travel axis (the node is',
  'yawed so +X points along the horizontal part of "direction").',
  '',
  '## Parameters',
  ...Object.entries(schema).map(([k, s]) => '- ' + k + ' (' + s.type + ', default ' + JSON.stringify(s.default) + '): ' + s.doc),
  '',
  '## Web (Three.js)',
  '    const g = mod.buildThree(THREE, { speed: 3, direction: [0, 0, 1] });',
  '    scene.add(g);',
  '    g.userData.update(dt, { bodies: [{ position: ball.position }] });',
  'update() scrolls stripes and moves any ctx.bodies resting on the belt by',
  'direction * speed * dt. State is exposed in userData.state.',
  '',
  '## Godot 4.4.1',
  '    const { tscn, gd } = mod.emitGodot({ reversed: true });',
  'Save tscn as conveyor_belt_carrier.tscn and gd as conveyor_belt_carrier.gd',
  'in the same res:// folder. The root is a StaticBody3D whose',
  'constant_linear_velocity carries RigidBody3D bodies; stripes scroll in',
  '_physics_process.',
].join('\n');

const HEX = /^#[0-9a-fA-F]{6}$/;
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function toVec3(v) {
  if (Array.isArray(v) && v.length === 3 && v.every(isNum)) return v.slice();
  if (v && typeof v === 'object' && isNum(v.x) && isNum(v.y) && isNum(v.z)) return [v.x, v.y, v.z];
  return null;
}

export function validate(params = {}) {
  const errors = [];
  const warnings = [];
  const input = params && typeof params === 'object' ? params : {};
  const out = {};
  for (const [key, s] of Object.entries(schema)) {
    const raw = input[key];
    const def = Array.isArray(s.default) ? s.default.slice() : s.default;
    if (raw === undefined) { out[key] = def; continue; }
    let v = def;
    let bad = false;
    switch (s.type) {
      case 'number':
      case 'integer': {
        if (!isNum(raw)) { bad = true; break; }
        v = s.type === 'integer' ? Math.round(raw) : raw;
        const c = clamp(v, s.min, s.max);
        if (c !== v) warnings.push(key + ' clamped to ' + c);
        v = c;
        break;
      }
      case 'boolean': if (typeof raw === 'boolean') v = raw; else bad = true; break;
      case 'string': if (typeof raw === 'string' && raw.length > 0) v = raw; else bad = true; break;
      case 'color': if (typeof raw === 'string' && HEX.test(raw)) v = raw.toLowerCase(); else bad = true; break;
      case 'enum': if (s.values.includes(raw)) v = raw; else bad = true; break;
      case 'vec3': {
        const a = toVec3(raw);
        if (a && Math.hypot(a[0], a[1], a[2]) > 1e-9) v = a; else bad = true;
        break;
      }
      default: bad = true;
    }
    if (bad) errors.push(key + ': invalid value, using default');
    out[key] = v;
  }
  // The stripe must fit inside the belt.
  if (out.stripe_width > out.length) { out.stripe_width = out.length; warnings.push('stripe_width clamped to length'); }
  return { ok: errors.length === 0, errors, warnings, params: out };
}

// ---- shared math -----------------------------------------------------------
const unit = (d) => { const n = Math.hypot(d[0], d[1], d[2]) || 1; return [d[0] / n, d[1] / n, d[2] / n]; };
const yawOf = (d) => (Math.abs(d[0]) < 1e-9 && Math.abs(d[2]) < 1e-9 ? 0 : Math.atan2(-d[2], d[0]));
const signedSpeed = (p) => (p.enabled ? p.speed * (p.reversed ? -1 : 1) : 0);
const pitchOf = (p) => p.length / p.stripe_count;
const wrapPos = (p, i, offset) => {
  const t = (i * pitchOf(p) + offset) % p.length;
  return -p.length / 2 + (t < 0 ? t + p.length : t);
};
const stripeHeight = (p) => (p.style === 'cleated' ? 0.06 : 0.01);

// ---- Three.js --------------------------------------------------------------
export function buildThree(THREE, params = {}) {
  const p = validate(params).params;
  const dir = unit(p.direction);
  const yaw = yawOf(dir);
  const g = new THREE.Group();
  g.name = p.label;

  const beltMat = new THREE.MeshStandardMaterial({ color: parseInt(p.belt_color.slice(1), 16) });
  const stripeMat = new THREE.MeshStandardMaterial({ color: parseInt(p.stripe_color.slice(1), 16) });

  const belt = new THREE.Mesh(new THREE.BoxGeometry(p.length, p.thickness, p.width), beltMat);
  belt.name = 'Belt';
  belt.position.set(0, -p.thickness / 2, 0);
  g.add(belt);

  const sh = stripeHeight(p);
  const stripes = [];
  for (let i = 0; i < p.stripe_count; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(p.stripe_width, sh, p.width * 0.96), stripeMat);
    m.name = 'Stripe' + i;
    m.position.set(wrapPos(p, i, 0), sh / 2, 0);
    g.add(m);
    stripes.push(m);
  }
  if (p.rails) {
    for (const side of [-1, 1]) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(p.length, p.thickness + 0.1, 0.05), beltMat);
      r.name = side < 0 ? 'RailL' : 'RailR';
      r.position.set(0, -p.thickness / 2 + 0.05, side * (p.width / 2 + 0.025));
      g.add(r);
    }
  }
  if (g.rotation) g.rotation.y = yaw;

  const state = { offset: 0, carried: 0, velocity: dir.map((c) => c * signedSpeed(p)) };
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);

  g.userData.wishgraph = { id: meta.id, params: p };
  g.userData.state = state;
  g.userData.update = function update(dt, ctx = {}) {
    const step = isNum(dt) ? dt : 0;
    const ss = signedSpeed(p);
    state.velocity = dir.map((c) => c * ss);
    state.offset = ((state.offset + ss * p.stripe_scroll_scale * step) % p.length + p.length) % p.length;
    for (let i = 0; i < stripes.length; i++) stripes[i].position.x = wrapPos(p, i, state.offset);

    let carried = 0;
    const bodies = ctx && Array.isArray(ctx.bodies) ? ctx.bodies : [];
    const gp = g.position || { x: 0, y: 0, z: 0 };
    for (const b of bodies) {
      const bp = b && b.position;
      if (!bp) continue;
      const wx = bp.x - gp.x;
      const wz = bp.z - gp.z;
      const ly = bp.y - gp.y;
      const lx = wx * cos - wz * sin;
      const lz = wx * sin + wz * cos;
      if (Math.abs(lx) <= p.length / 2 && Math.abs(lz) <= p.width / 2 && ly >= -1e-6 && ly <= p.carry_height) {
        bp.x += state.velocity[0] * step;
        bp.y += state.velocity[1] * step;
        bp.z += state.velocity[2] * step;
        carried++;
      }
    }
    state.carried = carried;
    return state;
  };
  return g;
}

// ---- Godot 4.4.1 -----------------------------------------------------------
const f = (n) => { const s = String(Number(n.toFixed(6))); return s === '-0' ? '0' : s; };
const v3 = (a) => 'Vector3(' + a.map(f).join(', ') + ')';
const col = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return 'Color(' + c.map(f).join(', ') + ', 1)';
};
const nodeName = (s) => s.replace(/[^A-Za-z0-9_]/g, '_') || 'ConveyorBeltCarrier';

export function emitGodot(params = {}) {
  const p = validate(params).params;
  const dir = unit(p.direction);
  const vel = dir.map((c) => c * signedSpeed(p));
  const sh = stripeHeight(p);
  const subs = [];
  const sub = (type, id, body) => subs.push('[sub_resource type="' + type + '" id="' + id + '"]\n' + body.join('\n') + '\n');

  sub('StandardMaterial3D', 'Mat_belt', ['albedo_color = ' + col(p.belt_color)]);
  sub('StandardMaterial3D', 'Mat_stripe', ['albedo_color = ' + col(p.stripe_color)]);
  sub('BoxMesh', 'Mesh_belt', ['material = SubResource("Mat_belt")', 'size = ' + v3([p.length, p.thickness, p.width])]);
  sub('BoxMesh', 'Mesh_stripe', ['material = SubResource("Mat_stripe")', 'size = ' + v3([p.stripe_width, sh, p.width * 0.96])]);
  sub('BoxShape3D', 'Shape_belt', ['size = ' + v3([p.length, p.thickness, p.width])]);
  if (p.rails) sub('BoxMesh', 'Mesh_rail', ['material = SubResource("Mat_belt")', 'size = ' + v3([p.length, p.thickness + 0.1, 0.05])]);

  const nodes = [
    '[node name="' + nodeName(p.label) + '" type="StaticBody3D"]',
    'script = ExtResource("1_belt")',
    'direction = ' + v3(dir),
    'speed = ' + f(p.speed),
    'reversed = ' + p.reversed,
    'enabled = ' + p.enabled,
    'belt_length = ' + f(p.length),
    'stripe_count = ' + p.stripe_count,
    'stripe_scroll_scale = ' + f(p.stripe_scroll_scale),
    'constant_linear_velocity = ' + v3(vel),
    '',
    '[node name="CollisionShape3D" type="CollisionShape3D" parent="."]',
    'transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, 0, ' + f(-p.thickness / 2) + ', 0)',
    'shape = SubResource("Shape_belt")',
    '',
    '[node name="Belt" type="MeshInstance3D" parent="."]',
    'transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, 0, ' + f(-p.thickness / 2) + ', 0)',
    'mesh = SubResource("Mesh_belt")',
    '',
    '[node name="Stripes" type="Node3D" parent="."]',
    '',
  ];
  for (let i = 0; i < p.stripe_count; i++) {
    nodes.push('[node name="Stripe' + i + '" type="MeshInstance3D" parent="Stripes"]');
    nodes.push('transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, ' + f(wrapPos(p, i, 0)) + ', ' + f(sh / 2) + ', 0)');
    nodes.push('mesh = SubResource("Mesh_stripe")');
    nodes.push('');
  }
  if (p.rails) {
    for (const side of [-1, 1]) {
      nodes.push('[node name="' + (side < 0 ? 'RailL' : 'RailR') + '" type="MeshInstance3D" parent="."]');
      nodes.push('transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, 0, ' + f(-p.thickness / 2 + 0.05) + ', ' + f(side * (p.width / 2 + 0.025)) + ')');
      nodes.push('mesh = SubResource("Mesh_rail")');
      nodes.push('');
    }
  }

  const tscn = [
    '[gd_scene load_steps=' + (1 + subs.length + 1) + ' format=3]',
    '',
    '[ext_resource type="Script" path="res://conveyor_belt_carrier.gd" id="1_belt"]',
    '',
    ...subs,
    ...nodes,
  ].join('\n');

  const gd = `# SPDX-License-Identifier: Apache-2.0
# WishGraph v2 conveyor_belt_carrier (Godot 4.4.1)
class_name ConveyorBeltCarrier
extends StaticBody3D

@export var direction: Vector3 = Vector3(1, 0, 0)
@export var speed: float = 2.0
@export var reversed: bool = false:
	set(value):
		reversed = value
		_apply_velocity()
@export var enabled: bool = true:
	set(value):
		enabled = value
		_apply_velocity()
@export var belt_length: float = 4.0
@export var stripe_count: int = 8
@export var stripe_scroll_scale: float = 1.0

var _offset: float = 0.0
@onready var _stripes: Array[Node] = $Stripes.get_children()

func signed_speed() -> float:
	if not enabled:
		return 0.0
	return -speed if reversed else speed

func _apply_velocity() -> void:
	if direction.length() < 0.000001:
		constant_linear_velocity = Vector3.ZERO
		return
	constant_linear_velocity = direction.normalized() * signed_speed()

func _ready() -> void:
	var d: Vector3 = direction
	if absf(d.x) > 0.000001 or absf(d.z) > 0.000001:
		rotation.y = atan2(-d.z, d.x)
	_apply_velocity()
	_update_stripes()

func _update_stripes() -> void:
	if _stripes.is_empty():
		return
	var pitch: float = belt_length / float(stripe_count)
	for i in range(_stripes.size()):
		var s := _stripes[i] as Node3D
		s.position.x = -belt_length * 0.5 + fposmod(float(i) * pitch + _offset, belt_length)

func _physics_process(delta: float) -> void:
	_offset = fposmod(_offset + signed_speed() * stripe_scroll_scale * delta, belt_length)
	_update_stripes()
`;
  return { tscn, gd };
}

export default { meta, schema, autodoc, validate, buildThree, emitGodot };
