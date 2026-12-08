// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// WishGraph v2 stdlib primitive: teleporter_pair_portal (Three.js + Godot 4.4.1)

export const meta = {
  id: 'teleporter_pair_portal',
  version: '2.0.0',
  title: 'Teleporter Pair Portal',
  tags: ['portal', 'teleport', 'trigger', 'movement', 'puzzle', 'visual'],
};

export const schema = {
  name: { type: 'string', default: 'TeleporterPairPortal', doc: 'Root node name (letters, digits, underscore).' },
  positionA: { type: 'vec3', default: [-4, 0, 0], doc: 'World position of portal A [x,y,z].' },
  positionB: { type: 'vec3', default: [4, 0, 0], doc: 'World position of portal B [x,y,z].' },
  yawA: { type: 'number', default: 90, min: -360, max: 360, doc: 'Facing of portal A in degrees about +Y (forward = sin(yaw),0,cos(yaw)).' },
  yawB: { type: 'number', default: -90, min: -360, max: 360, doc: 'Facing of portal B in degrees about +Y.' },
  portalRadius: { type: 'number', default: 1.2, min: 0.2, max: 10, doc: 'Trigger and ring radius in meters.' },
  exitOffset: { type: 'number', default: 1.5, min: 0, max: 20, doc: 'Distance in front of the exit portal where the body is placed.' },
  cooldown: { type: 'number', default: 1.0, min: 0, max: 30, doc: 'Seconds a teleported body is ignored by both portals (prevents ping-pong).' },
  swirlSpeed: { type: 'number', default: 2.0, min: -20, max: 20, doc: 'Base ring angular speed in rad/s.' },
  ringCount: { type: 'integer', default: 3, min: 1, max: 8, doc: 'Number of concentric swirl rings per portal.' },
  spin: { type: 'enum', default: 'alternate', values: ['alternate', 'same'], doc: 'Whether neighbouring rings spin in opposite directions.' },
  colorA: { type: 'color', default: '#ff8a1f', doc: 'Portal A color (#rrggbb).' },
  colorB: { type: 'color', default: '#2fa4ff', doc: 'Portal B color (#rrggbb).' },
  preserveVelocity: { type: 'boolean', default: true, doc: 'Rotate and keep the body velocity through the portal.' },
  exitSpeed: { type: 'number', default: 0, min: 0, max: 100, doc: 'Exit speed along the exit portal forward when preserveVelocity is false.' },
  seed: { type: 'integer', default: 1, min: 0, max: 2147483647, doc: 'Seed for deterministic initial ring phases.' },
};

export const autodoc = `# teleporter_pair_portal

Two linked portals. A body entering one portal (within \`portalRadius\` of its center)
is moved to the other, placed \`exitOffset\` meters in front of the exit portal, and
ignored by both portals for \`cooldown\` seconds so it cannot ping-pong back.
Each portal is drawn as a glowing core disc plus \`ringCount\` swirling rings.

## Parameters
${Object.entries(schema).map(([k, s]) => `- \`${k}\` (${s.type}, default ${JSON.stringify(s.default)}): ${s.doc}`).join('\n')}

## Web (Three.js)
\`buildThree(THREE, params)\` returns a Group (THREE is injected). Call
\`group.userData.update(dt, { bodies })\` each frame; \`bodies\` is an array of
objects with \`position {x,y,z}\` and optional \`velocity {x,y,z}\`. It spins the
rings, ticks cooldowns, teleports bodies in place and returns an array of
\`{ body, from, to }\` events. World coordinates are assumed to match the params.

## Godot 4.4.1
\`emitGodot(params)\` returns \`{ tscn, gd }\`. Save \`gd\` as
\`res://teleporter_pair_portal.gd\` and \`tscn\` as the scene. PortalA / PortalB are
Area3D nodes; the script teleports overlapping CharacterBody3D, RigidBody3D and
other Node3D bodies in _physics_process and emits \`teleported\`.
`;

// ---------- helpers ----------
const HEX = /^#[0-9a-fA-F]{6}$/;
const NAME = /^[A-Za-z_][A-Za-z0-9_]{0,63}$/;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const rad = (d) => (d * Math.PI) / 180;

function toVec3(v) {
  if (Array.isArray(v) && v.length === 3 && v.every(isNum)) return [v[0], v[1], v[2]];
  if (v && typeof v === 'object' && [v.x, v.y, v.z].every(isNum)) return [v.x, v.y, v.z];
  return null;
}

export function validate(params = {}) {
  const errors = [];
  const out = {};
  const input = params && typeof params === 'object' ? params : {};
  if (input !== params) errors.push('params must be an object');
  for (const [key, s] of Object.entries(schema)) {
    const v = input[key];
    const dflt = Array.isArray(s.default) ? [...s.default] : s.default;
    if (v === undefined) { out[key] = dflt; continue; }
    let val = null;
    if (s.type === 'number' || s.type === 'integer') {
      if (isNum(v)) val = clamp(s.type === 'integer' ? Math.round(v) : v, s.min, s.max);
    } else if (s.type === 'boolean') {
      if (typeof v === 'boolean') val = v;
    } else if (s.type === 'string') {
      if (typeof v === 'string' && NAME.test(v)) val = v;
    } else if (s.type === 'vec3') {
      val = toVec3(v);
    } else if (s.type === 'color') {
      if (typeof v === 'string' && HEX.test(v)) val = v.toLowerCase();
    } else if (s.type === 'enum') {
      if (s.values.includes(v)) val = v;
    }
    if (val === null) { errors.push(`invalid value for ${key}`); out[key] = dflt; } else out[key] = val;
  }
  return { ok: errors.length === 0, errors, params: out };
}

// Seeded PRNG (mulberry32) -> initial ring phases (radians) for portals A and B.
function ringPhases(p) {
  let a = p.seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const make = () => Array.from({ length: p.ringCount }, () => Number((next() * Math.PI * 2).toFixed(4)));
  const A = make();
  return { A, B: make() };
}
const ringRadius = (p, i) => p.portalRadius * (0.5 + (0.5 * (i + 1)) / p.ringCount);
const ringTube = (p) => Math.max(0.02, p.portalRadius * 0.04);
const ringDir = (p, i) => (p.spin === 'alternate' && i % 2 === 1 ? -1 : 1);
const ringSpeed = (p, i) => p.swirlSpeed * (1 + 0.35 * i) * ringDir(p, i);
const colorInt = (hex) => parseInt(hex.slice(1), 16);
const fwd = (yawDeg) => [Math.sin(rad(yawDeg)), 0, Math.cos(rad(yawDeg))];

// ---------- Three.js ----------
export function buildThree(THREE, params = {}) {
  const p = validate(params).params;
  const phases = ringPhases(p);
  const root = new THREE.Group();
  root.name = p.name;

  const makePortal = (label, pos, yaw, color, ph) => {
    const g = new THREE.Group();
    g.name = `Portal${label}`;
    g.position.set(pos[0], pos[1], pos[2]);
    g.rotation.y = rad(yaw);
    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(p.portalRadius * 0.45, p.portalRadius * 0.45, 0.04, 24),
      new THREE.MeshStandardMaterial({ color: colorInt(color), emissive: colorInt(color), emissiveIntensity: 0.8, transparent: true, opacity: 0.35 }),
    );
    core.name = 'Core';
    core.rotation.x = Math.PI / 2;
    g.add(core);
    const rings = [];
    for (let i = 0; i < p.ringCount; i++) {
      const ring = new THREE.Group();
      ring.name = `Ring${i}`;
      ring.rotation.z = ph[i];
      ring.add(new THREE.Mesh(
        new THREE.TorusGeometry(ringRadius(p, i), ringTube(p), 8, 32),
        new THREE.MeshStandardMaterial({ color: colorInt(color), emissive: colorInt(color), emissiveIntensity: 1.0 }),
      ));
      g.add(ring);
      rings.push(ring);
    }
    g.userData.rings = rings;
    return g;
  };

  const portalA = makePortal('A', p.positionA, p.yawA, p.colorA, phases.A);
  const portalB = makePortal('B', p.positionB, p.yawB, p.colorB, phases.B);
  root.add(portalA);
  root.add(portalB);

  const state = { time: 0, cooldowns: new Map(), teleports: 0 };
  const sides = [
    { name: 'A', pos: p.positionA, yaw: p.yawA, sign: 1, group: portalA },
    { name: 'B', pos: p.positionB, yaw: p.yawB, sign: -1, group: portalB },
  ];

  const teleport = (body, src, dst) => {
    const f = fwd(dst.yaw);
    const exit = [
      dst.pos[0] + f[0] * p.exitOffset,
      dst.pos[1] + (body.position.y - src.pos[1]),
      dst.pos[2] + f[2] * p.exitOffset,
    ];
    const turn = rad(dst.yaw) - rad(src.yaw) + Math.PI;
    const v = body.velocity;
    if (v && isNum(v.x) && isNum(v.y) && isNum(v.z)) {
      if (p.preserveVelocity) {
        const c = Math.cos(turn), s = Math.sin(turn);
        const vx = v.x * c + v.z * s, vz = -v.x * s + v.z * c;
        v.x = vx; v.z = vz;
      } else {
        v.x = f[0] * p.exitSpeed; v.y = 0; v.z = f[2] * p.exitSpeed;
      }
    }
    body.position.x = exit[0]; body.position.y = exit[1]; body.position.z = exit[2];
  };

  root.userData.wishgraph = { id: meta.id, params: p };
  root.userData.state = state;
  root.userData.portals = { A: portalA, B: portalB };
  root.userData.update = (dt, ctx = {}) => {
    const step = isNum(dt) && dt > 0 ? dt : 0;
    state.time += step;
    for (const side of sides) {
      side.group.userData.rings.forEach((r, i) => { r.rotation.z += ringSpeed(p, i) * side.sign * step; });
    }
    for (const [b, left] of [...state.cooldowns]) {
      if (left - step <= 0) state.cooldowns.delete(b); else state.cooldowns.set(b, left - step);
    }
    const events = [];
    const bodies = Array.isArray(ctx && ctx.bodies) ? ctx.bodies : [];
    for (const body of bodies) {
      if (!body || !body.position || state.cooldowns.has(body)) continue;
      for (const [src, dst] of [[sides[0], sides[1]], [sides[1], sides[0]]]) {
        const d = Math.hypot(body.position.x - src.pos[0], body.position.y - src.pos[1], body.position.z - src.pos[2]);
        if (d <= p.portalRadius) {
          teleport(body, src, dst);
          if (p.cooldown > 0) state.cooldowns.set(body, p.cooldown);
          state.teleports++;
          events.push({ body, from: src.name, to: dst.name });
          break;
        }
      }
    }
    return events;
  };
  return root;
}

// ---------- Godot 4.4.1 ----------
const fn = (n) => String(Number(Number(n).toFixed(4)));
const gf = (n) => { const s = fn(n); return /^-?\d+$/.test(s) ? `${s}.0` : s; };
const col = (hex, a = 1) => `Color(${fn(parseInt(hex.slice(1, 3), 16) / 255)}, ${fn(parseInt(hex.slice(3, 5), 16) / 255)}, ${fn(parseInt(hex.slice(5, 7), 16) / 255)}, ${fn(a)})`;

function emitGd(p) {
  return `# SPDX-License-Identifier: Apache-2.0
# WishGraph v2: teleporter_pair_portal (Godot 4.4.1)
extends Node3D

signal teleported(body: Node3D, from_portal: String, to_portal: String)

@export var portal_radius: float = ${gf(p.portalRadius)}
@export var exit_offset: float = ${gf(p.exitOffset)}
@export var cooldown: float = ${gf(p.cooldown)}
@export var swirl_speed: float = ${gf(p.swirlSpeed)}
@export_enum("alternate", "same") var spin: String = "${p.spin}"
@export var preserve_velocity: bool = ${p.preserveVelocity}
@export var exit_speed: float = ${gf(p.exitSpeed)}

@onready var portal_a: Area3D = $PortalA
@onready var portal_b: Area3D = $PortalB

var _cooldowns: Dictionary = {}

func _physics_process(delta: float) -> void:
	_spin_rings(portal_a.get_node("Swirl") as Node3D, 1.0, delta)
	_spin_rings(portal_b.get_node("Swirl") as Node3D, -1.0, delta)
	for id in _cooldowns.keys():
		var left: float = float(_cooldowns[id]) - delta
		if left <= 0.0:
			_cooldowns.erase(id)
		else:
			_cooldowns[id] = left
	_check_portal(portal_a, portal_b, "A", "B")
	_check_portal(portal_b, portal_a, "B", "A")

func _spin_rings(swirl: Node3D, portal_sign: float, delta: float) -> void:
	var i: int = 0
	for child in swirl.get_children():
		var ring: Node3D = child as Node3D
		var dir: float = -1.0 if (spin == "alternate" and i % 2 == 1) else 1.0
		ring.rotation.z += swirl_speed * (1.0 + 0.35 * float(i)) * dir * portal_sign * delta
		i += 1

func _check_portal(src: Area3D, dst: Area3D, from_name: String, to_name: String) -> void:
	for node in src.get_overlapping_bodies():
		var body: Node3D = node as Node3D
		if body == null:
			continue
		var id: int = body.get_instance_id()
		if _cooldowns.has(id):
			continue
		_teleport(body, src, dst)
		if cooldown > 0.0:
			_cooldowns[id] = cooldown
		teleported.emit(body, from_name, to_name)

func _teleport(body: Node3D, src: Area3D, dst: Area3D) -> void:
	var fwd_src: Vector3 = src.global_transform.basis.z
	var fwd_dst: Vector3 = dst.global_transform.basis.z
	var rel_y: float = body.global_position.y - src.global_position.y
	var exit_pos: Vector3 = dst.global_position + fwd_dst * exit_offset
	exit_pos.y = dst.global_position.y + rel_y
	var turn: float = atan2(fwd_dst.x, fwd_dst.z) - atan2(fwd_src.x, fwd_src.z) + PI
	var vel: Vector3 = Vector3.ZERO
	if body is RigidBody3D:
		vel = (body as RigidBody3D).linear_velocity
	elif body.get("velocity") != null:
		vel = body.get("velocity")
	if preserve_velocity:
		vel = vel.rotated(Vector3.UP, turn)
	else:
		vel = fwd_dst * exit_speed
	if body is RigidBody3D:
		var xf: Transform3D = body.global_transform
		xf.origin = exit_pos
		PhysicsServer3D.body_set_state(body.get_rid(), PhysicsServer3D.BODY_STATE_TRANSFORM, xf)
		(body as RigidBody3D).linear_velocity = vel
	else:
		body.global_position = exit_pos
		if body.get("velocity") != null:
			body.set("velocity", vel)
`;
}

export function emitGodot(params = {}) {
  const p = validate(params).params;
  const ph = ringPhases(p);
  const ext = ['[ext_resource type="Script" path="res://teleporter_pair_portal.gd" id="1_script"]'];
  const sub = [];
  const addSub = (id, type, props) => sub.push(`[sub_resource type="${type}" id="${id}"]\n${props.join('\n')}`);
  addSub('shape', 'SphereShape3D', [`radius = ${fn(p.portalRadius)}`]);
  addSub('core_mesh', 'CylinderMesh', [`top_radius = ${fn(p.portalRadius * 0.45)}`, `bottom_radius = ${fn(p.portalRadius * 0.45)}`, 'height = 0.04']);
  for (const L of ['A', 'B']) {
    const c = L === 'A' ? p.colorA : p.colorB;
    addSub(`ring_mat_${L}`, 'StandardMaterial3D', [`albedo_color = ${col(c)}`, 'emission_enabled = true', `emission = ${col(c)}`]);
    addSub(`core_mat_${L}`, 'StandardMaterial3D', ['transparency = 1', `albedo_color = ${col(c, 0.35)}`, 'emission_enabled = true', `emission = ${col(c)}`, 'emission_energy_multiplier = 0.8']);
  }
  for (let i = 0; i < p.ringCount; i++) {
    addSub(`torus_${i}`, 'TorusMesh', [`inner_radius = ${fn(ringRadius(p, i) - ringTube(p))}`, `outer_radius = ${fn(ringRadius(p, i) + ringTube(p))}`]);
  }
  const nodes = [
    `[node name="${p.name}" type="Node3D"]`,
    'script = ExtResource("1_script")',
    `portal_radius = ${fn(p.portalRadius)}`, `exit_offset = ${fn(p.exitOffset)}`, `cooldown = ${fn(p.cooldown)}`,
    `swirl_speed = ${fn(p.swirlSpeed)}`, `spin = "${p.spin}"`, `preserve_velocity = ${p.preserveVelocity}`, `exit_speed = ${fn(p.exitSpeed)}`,
  ];
  for (const L of ['A', 'B']) {
    const pos = L === 'A' ? p.positionA : p.positionB;
    const yaw = L === 'A' ? p.yawA : p.yawB;
    const phs = ph[L];
    const base = `Portal${L}`;
    nodes.push('',
      `[node name="${base}" type="Area3D" parent="."]`,
      `position = Vector3(${pos.map(fn).join(', ')})`, `rotation = Vector3(0, ${fn(rad(yaw))}, 0)`,
      '', `[node name="Shape" type="CollisionShape3D" parent="${base}"]`, 'shape = SubResource("shape")',
      '', `[node name="Core" type="MeshInstance3D" parent="${base}"]`,
      'mesh = SubResource("core_mesh")', `surface_material_override/0 = SubResource("core_mat_${L}")`, `rotation = Vector3(${fn(Math.PI / 2)}, 0, 0)`,
      '', `[node name="Swirl" type="Node3D" parent="${base}"]`);
    for (let i = 0; i < p.ringCount; i++) {
      nodes.push('', `[node name="Ring${i}" type="Node3D" parent="${base}/Swirl"]`, `rotation = Vector3(0, 0, ${fn(phs[i])})`,
        '', `[node name="Mesh" type="MeshInstance3D" parent="${base}/Swirl/Ring${i}"]`,
        `mesh = SubResource("torus_${i}")`, `surface_material_override/0 = SubResource("ring_mat_${L}")`, `rotation = Vector3(${fn(Math.PI / 2)}, 0, 0)`);
    }
  }
  const loadSteps = ext.length + sub.length + 1;
  const tscn = `[gd_scene load_steps=${loadSteps} format=3]\n\n${ext.join('\n')}\n\n${sub.join('\n\n')}\n\n${nodes.join('\n')}\n`;
  return { tscn, gd: emitGd(p) };
}

export default { meta, schema, autodoc, validate, buildThree, emitGodot };
