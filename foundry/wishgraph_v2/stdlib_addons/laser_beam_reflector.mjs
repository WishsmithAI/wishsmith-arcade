// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// WishGraph v2 stdlib primitive: laser_beam_reflector
// An emitter casts a beam that bounces off mirror planes (up to maxBounces) and ends at a receiver.

export const meta = {
  id: 'laser_beam_reflector',
  version: '2.0.0',
  title: 'Laser Beam Reflector',
  tags: ['puzzle', 'optics', 'raycast', 'mirror', 'beam'],
};

export const schema = {
  maxBounces: { type: 'integer', default: 6, min: 0, max: 32, doc: 'Maximum number of mirror reflections before the beam is absorbed.' },
  mirrorCount: { type: 'integer', default: 3, min: 0, max: 12, doc: 'Number of mirrors in the zigzag corridor between emitter and receiver.' },
  mirrorSpacing: { type: 'number', default: 4, min: 1, max: 20, doc: 'Distance along +X between consecutive layout points (meters).' },
  corridorWidth: { type: 'number', default: 4, min: 1, max: 20, doc: 'Z offset between the two mirror rows (meters).' },
  mirrorSize: { type: 'number', default: 1, min: 0.2, max: 5, doc: 'Mirror half-extent (meters); mirrors are square.' },
  mirrorTiltDeg: { type: 'number', default: 0, min: -45, max: 45, doc: 'Yaw error applied to every mirror; 0 = perfectly aimed at the receiver.' },
  receiverRadius: { type: 'number', default: 0.4, min: 0.05, max: 2, doc: 'Receiver sphere radius (meters).' },
  beamColor: { type: 'color', default: '#ff2030', doc: 'Beam color as #rrggbb.' },
  beamWidth: { type: 'number', default: 0.05, min: 0.01, max: 0.5, doc: 'Beam diameter (meters).' },
  emitterHeight: { type: 'number', default: 1, min: 0, max: 10, doc: 'Height (Y) of the whole beam plane.' },
  sweepDeg: { type: 'number', default: 0, min: 0, max: 45, doc: 'Amplitude of a sinusoidal mirror yaw sweep applied at runtime.' },
  sweepSpeed: { type: 'number', default: 1, min: 0, max: 20, doc: 'Sweep angular speed in radians per second.' },
  maxRange: { type: 'number', default: 50, min: 1, max: 500, doc: 'Length of a beam segment that hits nothing.' },
};

export const autodoc = `# laser_beam_reflector

An emitter fires a beam along a zigzag corridor of mirror planes. Each mirror reflects the beam
(d' = d - 2 (d . n) n) until the beam reaches the receiver sphere, runs out of bounces
(\`maxBounces\`), or escapes (\`maxRange\`). Mirrors are auto-aimed by bisecting the incoming and
outgoing legs, so with \`mirrorTiltDeg = 0\` the beam lands on the receiver; tilt or sweep them to
break the puzzle.

## Parameters
${Object.entries(schema).map(([k, s]) => `- \`${k}\` (${s.type}, default ${JSON.stringify(s.default)}${s.min !== undefined ? `, ${s.min}..${s.max}` : ''}): ${s.doc}`).join('\n')}

## Pure math exports
\`reflect(d, n)\`, \`intersectPlane(o, d, p, n)\`, \`intersectSphere(o, d, c, r)\`, \`computeLayout(params, tiltDeg)\`,
\`traceBeam({origin, dir, mirrors, receiver, maxBounces, maxRange})\` -> \`{points, hit, bounces, length}\`.

## Web (Three.js)
\`const g = buildThree(THREE, params)\`; add \`g\` to the scene and call \`g.userData.update(dt, ctx)\` each frame.
State (hit, bounces, points) is exposed at \`g.userData.state\`.

## Godot 4.4.1
\`const {tscn, gd} = emitGodot(params)\`; save as \`laser_beam_reflector.tscn\` and \`laser_beam_reflector.gd\`.
Mirrors are StaticBody3D, the receiver is an Area3D, and a single RayCast3D is chained per bounce in
\`_physics_process\`. The \`receiver_hit\` signal fires when the beam first reaches the receiver.
`;

// ---------- validation ----------
export function validate(params = {}) {
  const errors = [];
  const src = params && typeof params === 'object' && !Array.isArray(params) ? params : {};
  if (src !== params) errors.push('params must be an object; defaults used');
  const out = {};
  for (const [k, s] of Object.entries(schema)) {
    let v = src[k];
    if (v === undefined) { out[k] = s.default; continue; }
    if (s.type === 'number' || s.type === 'integer') {
      if (typeof v !== 'number' || !Number.isFinite(v)) { errors.push(`${k}: expected finite number`); out[k] = s.default; continue; }
      if (s.type === 'integer') v = Math.round(v);
      out[k] = Math.min(s.max, Math.max(s.min, v));
    } else if (s.type === 'color') {
      if (typeof v !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(v)) { errors.push(`${k}: expected #rrggbb`); out[k] = s.default; } else out[k] = v.toLowerCase();
    } else if (s.type === 'boolean') {
      if (typeof v !== 'boolean') { errors.push(`${k}: expected boolean`); out[k] = s.default; } else out[k] = v;
    } else {
      out[k] = typeof v === 'string' ? v : (errors.push(`${k}: expected string`), s.default);
    }
  }
  return { ok: errors.length === 0, errors, params: out };
}

// ---------- pure vector / optics math (arrays of 3 numbers) ----------
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.sqrt(dot(a, a));
const norm = (a) => { const l = len(a); return l < 1e-12 ? [0, 0, 0] : mul(a, 1 / l); };

/** Mirror reflection of direction d about unit plane normal n. */
export function reflect(d, n) {
  return sub(d, mul(n, 2 * dot(d, n)));
}

/** Ray/plane intersection; returns t > eps for a front-facing hit (d . n < 0), else null. */
export function intersectPlane(o, d, p, n, eps = 1e-6) {
  const dn = dot(d, n);
  if (dn >= -1e-12) return null;
  const t = dot(sub(p, o), n) / dn;
  return t > eps ? t : null;
}

/** Ray/sphere intersection; returns nearest t > eps or null. */
export function intersectSphere(o, d, c, r, eps = 1e-6) {
  const oc = sub(o, c);
  const b = dot(oc, d);
  const disc = b * b - (dot(oc, oc) - r * r);
  if (disc < 0) return null;
  const s = Math.sqrt(disc);
  const t0 = -b - s, t1 = -b + s;
  if (t0 > eps) return t0;
  return t1 > eps ? t1 : null;
}

function mirrorHit(o, d, m) {
  const t = intersectPlane(o, d, m.center, m.normal);
  if (t === null) return null;
  const up = Math.abs(m.normal[1]) > 0.999 ? [1, 0, 0] : [0, 1, 0];
  const u = norm(cross(up, m.normal));
  const v = cross(m.normal, u);
  const rel = sub(add(o, mul(d, t)), m.center);
  return Math.abs(dot(rel, u)) <= m.halfSize && Math.abs(dot(rel, v)) <= m.halfSize ? t : null;
}

/**
 * Trace a beam. mirrors: [{center, normal, halfSize}], receiver: {center, radius}.
 * Returns { points, hit, bounces, length }.
 */
export function traceBeam({ origin, dir, mirrors = [], receiver = null, maxBounces = 6, maxRange = 50 }) {
  let o = origin, d = norm(dir), last = -1, bounces = 0, hit = false;
  const points = [o];
  for (let iter = 0; iter <= maxBounces; iter++) {
    let tm = Infinity, mi = -1;
    mirrors.forEach((m, i) => {
      if (i === last) return;
      const t = mirrorHit(o, d, m);
      if (t !== null && t < tm) { tm = t; mi = i; }
    });
    const tr = receiver ? intersectSphere(o, d, receiver.center, receiver.radius) : null;
    if (tr !== null && tr < tm) { points.push(add(o, mul(d, tr))); hit = true; break; }
    if (mi < 0) { points.push(add(o, mul(d, maxRange))); break; }
    o = add(o, mul(d, tm));
    points.push(o);
    if (iter === maxBounces) break; // absorbed by the final mirror
    d = norm(reflect(d, mirrors[mi].normal));
    last = mi;
    bounces++;
  }
  let length = 0;
  for (let i = 1; i < points.length; i++) length += len(sub(points[i], points[i - 1]));
  return { points, hit, bounces, length };
}

/** Deterministic zigzag layout. Point i sits at x = i*spacing, z = width (odd i) or 0 (even i). */
export function computeLayout(p, tiltDeg = p.mirrorTiltDeg) {
  const pt = (i) => [i * p.mirrorSpacing, p.emitterHeight, i % 2 === 1 ? p.corridorWidth : 0];
  const a = (tiltDeg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  const mirrors = [];
  for (let i = 1; i <= p.mirrorCount; i++) {
    let n = norm(add(norm(sub(pt(i - 1), pt(i))), norm(sub(pt(i + 1), pt(i)))));
    if (len(n) === 0) n = norm(sub(pt(i - 1), pt(i)));
    n = [n[0] * c + n[2] * s, 0, -n[0] * s + n[2] * c]; // rotate about +Y (matches Godot Vector3.rotated)
    mirrors.push({ center: pt(i), normal: n, halfSize: p.mirrorSize });
  }
  const emitter = pt(0);
  const receiver = { center: pt(p.mirrorCount + 1), radius: p.receiverRadius };
  return { emitter, mirrors, receiver, aim: norm(sub(pt(1), emitter)) };
}

function runTrace(p, tiltDeg) {
  const lay = computeLayout(p, tiltDeg);
  const res = traceBeam({ origin: lay.emitter, dir: lay.aim, mirrors: lay.mirrors, receiver: lay.receiver, maxBounces: p.maxBounces, maxRange: p.maxRange });
  return { lay, res };
}

const hexInt = (c) => parseInt(c.slice(1), 16);
const yawOf = (n) => Math.atan2(n[0], n[2]);

// ---------- Three.js target ----------
export function buildThree(THREE, params = {}) {
  const p = validate(params).params;
  const g = new THREE.Group();
  g.name = meta.id;
  const state = { time: 0, hit: false, bounces: 0, points: [], length: 0 };
  const lay0 = computeLayout(p);

  const emitter = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 0.5, 12), new THREE.MeshStandardMaterial({ color: 0x444444 }));
  emitter.name = 'emitter';
  emitter.position.set(lay0.emitter[0], lay0.emitter[1], lay0.emitter[2]);
  g.add(emitter);

  const mirrorGeo = new THREE.BoxGeometry(p.mirrorSize * 2, p.mirrorSize * 2, 0.05);
  const mirrorMat = new THREE.MeshStandardMaterial({ color: 0xcfd8dc, metalness: 1, roughness: 0.05 });
  const mirrorMeshes = lay0.mirrors.map((m, i) => {
    const mesh = new THREE.Mesh(mirrorGeo, mirrorMat);
    mesh.name = `mirror_${i + 1}`;
    mesh.position.set(m.center[0], m.center[1], m.center[2]);
    mesh.rotation.y = yawOf(m.normal);
    g.add(mesh);
    return mesh;
  });

  const receiverMat = new THREE.MeshStandardMaterial({ color: 0x224422, emissive: hexInt(p.beamColor), emissiveIntensity: 0.3 });
  const receiver = new THREE.Mesh(new THREE.SphereGeometry(p.receiverRadius, 16, 12), receiverMat);
  receiver.name = 'receiver';
  receiver.position.set(lay0.receiver.center[0], lay0.receiver.center[1], lay0.receiver.center[2]);
  g.add(receiver);

  const beamGeo = new THREE.CylinderGeometry(p.beamWidth / 2, p.beamWidth / 2, 1, 8);
  const beamMat = new THREE.MeshStandardMaterial({ color: hexInt(p.beamColor), emissive: hexInt(p.beamColor), emissiveIntensity: 2 });
  const upAxis = new THREE.Vector3(0, 1, 0);
  const segments = [];
  for (let i = 0; i <= p.maxBounces; i++) {
    const seg = new THREE.Mesh(beamGeo, beamMat);
    seg.name = `beam_${i}`;
    seg.visible = false;
    g.add(seg);
    segments.push(seg);
  }

  function apply() {
    const tilt = p.mirrorTiltDeg + p.sweepDeg * Math.sin(state.time * p.sweepSpeed);
    const { lay, res } = runTrace(p, tilt);
    mirrorMeshes.forEach((mesh, i) => { mesh.rotation.y = yawOf(lay.mirrors[i].normal); });
    segments.forEach((seg, i) => {
      const a = res.points[i], b = res.points[i + 1];
      const d = a && b ? sub(b, a) : null;
      const l = d ? len(d) : 0;
      if (!d || l < 1e-6) { seg.visible = false; return; }
      seg.visible = true;
      seg.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
      seg.scale.set(1, l, 1);
      seg.quaternion.setFromUnitVectors(upAxis, new THREE.Vector3(d[0] / l, d[1] / l, d[2] / l));
    });
    receiverMat.emissiveIntensity = res.hit ? 3 : 0.3;
    state.hit = res.hit; state.bounces = res.bounces; state.points = res.points; state.length = res.length;
  }
  apply();

  g.userData.wishgraph = { id: meta.id, params: p };
  g.userData.state = state;
  g.userData.update = (dt = 0, ctx = {}) => {
    state.time += dt;
    apply();
    return state;
  };
  return g;
}

// ---------- Godot 4.4.1 target ----------
const r6 = (x) => Math.round(x * 1e6) / 1e6;
const fl = (x) => (Number.isInteger(x) ? x.toFixed(1) : String(x));
const godotColor = (hex) => { const n = hexInt(hex); return `Color(${r6(((n >> 16) & 255) / 255)}, ${r6(((n >> 8) & 255) / 255)}, ${r6((n & 255) / 255)}, 1)`; };
const xform = (pos, yaw = 0) => { const c = r6(Math.cos(yaw)), s = r6(Math.sin(yaw)); return `Transform3D(${c}, 0, ${s}, 0, 1, 0, ${-s}, 0, ${c}, ${r6(pos[0])}, ${r6(pos[1])}, ${r6(pos[2])})`; };

export function emitGodot(params = {}) {
  const p = validate(params).params;
  const lay = computeLayout(p);
  const col = godotColor(p.beamColor);

  const gd = `# SPDX-License-Identifier: Apache-2.0
# laser_beam_reflector: RayCast3D chain beam bouncing off mirrors toward a receiver.
class_name LaserBeamReflector
extends Node3D

signal receiver_hit

@export var max_bounces: int = ${p.maxBounces}
@export var mirror_count: int = ${p.mirrorCount}
@export var mirror_spacing: float = ${fl(p.mirrorSpacing)}
@export var corridor_width: float = ${fl(p.corridorWidth)}
@export var mirror_size: float = ${fl(p.mirrorSize)}
@export var mirror_tilt_deg: float = ${fl(p.mirrorTiltDeg)}
@export var receiver_radius: float = ${fl(p.receiverRadius)}
@export var beam_color: Color = ${col}
@export var beam_width: float = ${fl(p.beamWidth)}
@export var emitter_height: float = ${fl(p.emitterHeight)}
@export var sweep_deg: float = ${fl(p.sweepDeg)}
@export var sweep_speed: float = ${fl(p.sweepSpeed)}
@export var max_range: float = ${fl(p.maxRange)}

var hit_receiver: bool = false
var bounce_count: int = 0
var path_points: PackedVector3Array = PackedVector3Array()
var _time: float = 0.0
var _was_hit: bool = false
var _segments: Array[MeshInstance3D] = []

@onready var _ray: RayCast3D = $Ray
@onready var _receiver: Area3D = $Receiver
@onready var _receiver_mesh: MeshInstance3D = $Receiver/Mesh
@onready var _beam_root: Node3D = $Beam


static func reflect_dir(d: Vector3, n: Vector3) -> Vector3:
	return d - 2.0 * d.dot(n) * n


func _layout_point(i: int) -> Vector3:
	return Vector3(i * mirror_spacing, emitter_height, corridor_width if i % 2 == 1 else 0.0)


func _mirror_normal(i: int, tilt_deg: float) -> Vector3:
	var p: Vector3 = _layout_point(i)
	var a: Vector3 = (_layout_point(i - 1) - p).normalized()
	var b: Vector3 = (_layout_point(i + 1) - p).normalized()
	var n: Vector3 = (a + b).normalized()
	if n.length() < 0.5:
		n = a
	return n.rotated(Vector3.UP, deg_to_rad(tilt_deg))


func _ready() -> void:
	var mat := StandardMaterial3D.new()
	mat.albedo_color = beam_color
	mat.emission_enabled = true
	mat.emission = beam_color
	var mesh := CylinderMesh.new()
	mesh.top_radius = beam_width * 0.5
	mesh.bottom_radius = beam_width * 0.5
	mesh.height = 1.0
	mesh.material = mat
	for i in range(max_bounces + 1):
		var seg := MeshInstance3D.new()
		seg.mesh = mesh
		seg.visible = false
		_beam_root.add_child(seg)
		_segments.append(seg)
	_ray.collision_mask = 3
	_ray.collide_with_areas = true
	_ray.collide_with_bodies = true


func _apply_layout() -> void:
	var tilt: float = mirror_tilt_deg + sweep_deg * sin(_time * sweep_speed)
	for i in range(1, mirror_count + 1):
		var m: Node3D = get_node_or_null("Mirror%d" % i) as Node3D
		if m == null:
			continue
		var n: Vector3 = _mirror_normal(i, tilt)
		m.position = _layout_point(i)
		m.rotation.y = atan2(n.x, n.z)
	_receiver.position = _layout_point(mirror_count + 1)


func _trace() -> void:
	path_points = PackedVector3Array()
	bounce_count = 0
	hit_receiver = false
	var origin: Vector3 = _layout_point(0)
	var dir: Vector3 = (_layout_point(1) - origin).normalized()
	path_points.append(origin)
	for _iter in range(max_bounces + 1):
		_ray.position = origin
		_ray.target_position = dir * max_range
		_ray.force_raycast_update()
		if not _ray.is_colliding():
			path_points.append(origin + dir * max_range)
			break
		var hit_point: Vector3 = to_local(_ray.get_collision_point())
		path_points.append(hit_point)
		if _ray.get_collider() == _receiver:
			hit_receiver = true
			break
		if bounce_count >= max_bounces:
			break
		var n: Vector3 = (global_transform.basis.inverse() * _ray.get_collision_normal()).normalized()
		dir = reflect_dir(dir, n).normalized()
		origin = hit_point + dir * 0.001
		bounce_count += 1


func _update_segments() -> void:
	for i in range(_segments.size()):
		var seg: MeshInstance3D = _segments[i]
		if i >= path_points.size() - 1:
			seg.visible = false
			continue
		var a: Vector3 = path_points[i]
		var b: Vector3 = path_points[i + 1]
		var seg_len: float = a.distance_to(b)
		if seg_len < 0.0001:
			seg.visible = false
			continue
		seg.visible = true
		seg.transform = Transform3D(Basis(Quaternion(Vector3.UP, (b - a) / seg_len)), (a + b) * 0.5)
		seg.scale = Vector3(1.0, seg_len, 1.0)


func _physics_process(delta: float) -> void:
	_time += delta
	_apply_layout()
	_trace()
	_update_segments()
	var mat := _receiver_mesh.get_active_material(0) as StandardMaterial3D
	if mat != null:
		mat.emission_energy_multiplier = 3.0 if hit_receiver else 0.3
	if hit_receiver and not _was_hit:
		receiver_hit.emit()
	_was_hit = hit_receiver
`;

  const subs = [
    ['BoxShape3D_mirror', `[sub_resource type="BoxShape3D" id="BoxShape3D_mirror"]\nsize = Vector3(${fl(p.mirrorSize * 2)}, ${fl(p.mirrorSize * 2)}, 0.05)`],
    ['BoxMesh_mirror', `[sub_resource type="BoxMesh" id="BoxMesh_mirror"]\nsize = Vector3(${fl(p.mirrorSize * 2)}, ${fl(p.mirrorSize * 2)}, 0.05)`],
    ['SphereShape3D_receiver', `[sub_resource type="SphereShape3D" id="SphereShape3D_receiver"]\nradius = ${fl(p.receiverRadius)}`],
    ['SphereMesh_receiver', `[sub_resource type="SphereMesh" id="SphereMesh_receiver"]\nradius = ${fl(p.receiverRadius)}\nheight = ${fl(p.receiverRadius * 2)}\nmaterial = SubResource("StandardMaterial3D_receiver")`],
    ['StandardMaterial3D_receiver', `[sub_resource type="StandardMaterial3D" id="StandardMaterial3D_receiver"]\nalbedo_color = Color(0.13, 0.27, 0.13, 1)\nemission_enabled = true\nemission = ${col}\nemission_energy_multiplier = 0.3`],
    ['CylinderMesh_emitter', `[sub_resource type="CylinderMesh" id="CylinderMesh_emitter"]\ntop_radius = 0.15\nbottom_radius = 0.2\nheight = 0.5`],
  ];
  // StandardMaterial3D must be declared before the mesh that references it.
  const order = [4, 0, 1, 2, 3, 5].map((i) => subs[i]);
  const loadSteps = order.length + 1 + 1;

  const parts = [
    `[gd_scene load_steps=${loadSteps} format=3]`,
    '',
    '[ext_resource type="Script" path="res://laser_beam_reflector.gd" id="1_lbr"]',
    '',
    ...order.map((s) => s[1] + '\n'),
    '[node name="LaserBeamReflector" type="Node3D"]',
    'script = ExtResource("1_lbr")',
    '',
    '[node name="Emitter" type="MeshInstance3D" parent="."]',
    `transform = ${xform(lay.emitter)}`,
    'mesh = SubResource("CylinderMesh_emitter")',
    '',
  ];
  lay.mirrors.forEach((m, i) => {
    const name = `Mirror${i + 1}`;
    parts.push(
      `[node name="${name}" type="StaticBody3D" parent="." groups=["mirror"]]`,
      `transform = ${xform(m.center, yawOf(m.normal))}`,
      'collision_layer = 1',
      '',
      `[node name="Shape" type="CollisionShape3D" parent="${name}"]`,
      'shape = SubResource("BoxShape3D_mirror")',
      '',
      `[node name="Mesh" type="MeshInstance3D" parent="${name}"]`,
      'mesh = SubResource("BoxMesh_mirror")',
      '',
    );
  });
  parts.push(
    '[node name="Receiver" type="Area3D" parent="." groups=["receiver"]]',
    `transform = ${xform(lay.receiver.center)}`,
    'collision_layer = 2',
    'collision_mask = 0',
    '',
    '[node name="Shape" type="CollisionShape3D" parent="Receiver"]',
    'shape = SubResource("SphereShape3D_receiver")',
    '',
    '[node name="Mesh" type="MeshInstance3D" parent="Receiver"]',
    'mesh = SubResource("SphereMesh_receiver")',
    '',
    '[node name="Ray" type="RayCast3D" parent="."]',
    'collision_mask = 3',
    'collide_with_areas = true',
    '',
    '[node name="Beam" type="Node3D" parent="."]',
    '',
  );
  return { tscn: parts.join('\n'), gd };
}

export default { meta, schema, autodoc, validate, buildThree, emitGodot };
