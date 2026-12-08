// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// WishGraph v2 primitive: companion_follow_pet (dual target: Three.js + Godot 4.4.1)

export const meta = {
  id: 'companion_follow_pet',
  version: '2.0.0',
  title: 'Companion Follow Pet',
  tags: ['companion', 'pet', 'follow', 'steering', 'npc', 'animation'],
};

export const schema = {
  model: { type: 'string', default: 'anim_red_panda', doc: 'Optional pantry asset id (e.g. anim_red_panda). Empty string uses the built-in blocky pet.' },
  followDistance: { type: 'number', default: 2.5, min: 0.5, max: 50, doc: 'Trailing distance (units) the pet keeps from the target.' },
  maxSpeed: { type: 'number', default: 6, min: 0.1, max: 100, doc: 'Maximum walking speed in units/second.' },
  smoothing: { type: 'number', default: 6, min: 0.1, max: 60, doc: 'Steering responsiveness; higher = snappier velocity changes.' },
  bobAmplitude: { type: 'number', default: 0.08, min: 0, max: 1, doc: 'Idle bob height of the body (units).' },
  bobFrequency: { type: 'number', default: 2.2, min: 0, max: 20, doc: 'Idle bob cycles per second.' },
  catchUp: { type: 'enum', default: 'teleport', values: ['teleport', 'sprint', 'none'], doc: 'Behavior when farther than teleportDistance: teleport next to target, sprint at 2x speed, or nothing.' },
  teleportDistance: { type: 'number', default: 20, min: 3, max: 500, doc: 'Distance beyond which catch-up triggers.' },
  faceMovement: { type: 'boolean', default: true, doc: 'Rotate (yaw) to face the movement direction.' },
  bodyColor: { type: 'color', default: '#c8553d', doc: 'Body color as #rrggbb.' },
  scale: { type: 'number', default: 1, min: 0.1, max: 10, doc: 'Uniform pet scale.' },
  seed: { type: 'integer', default: 1, min: 0, max: 2147483647, doc: 'Seeds the deterministic bob phase offset.' },
  homePosition: { type: 'vec3', default: [0, 0, 0], min: -1000, max: 1000, doc: 'Initial pet position [x,y,z].' },
};

export const autodoc = `# companion_follow_pet

A pet companion that follows a target while keeping a trailing distance, with smoothed
(exponential) velocity steering, an idle bob, and optional catch-up when the target gets too far.

## Parameters
- **model** (string, default "anim_red_panda"): optional pantry asset id; empty uses the built-in pet.
- **followDistance** (number 0.5..50, default 2.5): trailing distance from the target.
- **maxSpeed** (number 0.1..100, default 6): max walking speed (units/s).
- **smoothing** (number 0.1..60, default 6): steering responsiveness.
- **bobAmplitude** (number 0..1, default 0.08): idle bob height.
- **bobFrequency** (number 0..20, default 2.2): idle bob cycles per second.
- **catchUp** (enum teleport|sprint|none, default teleport): behavior beyond teleportDistance.
- **teleportDistance** (number 3..500, default 20): catch-up trigger distance.
- **faceMovement** (boolean, default true): yaw toward movement direction.
- **bodyColor** (color, default #c8553d): body color.
- **scale** (number 0.1..10, default 1): uniform scale.
- **seed** (integer, default 1): deterministic bob phase seed.
- **homePosition** (vec3, default [0,0,0]): initial position.

## Usage: Three.js
\`\`\`js
const pet = buildThree(THREE, { followDistance: 3 });
scene.add(pet);
// each frame: ctx.target is a Vector3-like {x,y,z} (or {position})
pet.userData.update(dt, { target: player.position });
\`\`\`

## Usage: Godot 4.4.1
\`\`\`
const { tscn, gd } = emitGodot({ followDistance: 3 });
// save as companion_follow_pet.tscn and companion_follow_pet.gd; assign target_path in the editor.
\`\`\`
`;

function mulberry32(a) {
  let t = (a >>> 0) + 0x6d2b79f5;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

const num = (v) => typeof v === 'number' && Number.isFinite(v);

export function validate(params = {}) {
  const errors = [];
  const src = params && typeof params === 'object' ? params : {};
  if (src !== params) errors.push('params must be an object; using defaults');
  const out = {};
  for (const [key, def] of Object.entries(schema)) {
    let v = src[key];
    if (v === undefined || v === null) { out[key] = Array.isArray(def.default) ? [...def.default] : def.default; continue; }
    switch (def.type) {
      case 'number':
      case 'integer': {
        if (!num(v)) { errors.push(`${key}: expected finite number`); v = def.default; }
        if (def.type === 'integer') v = Math.round(v);
        const c = Math.min(def.max, Math.max(def.min, v));
        if (c !== v) errors.push(`${key}: clamped to ${c}`);
        out[key] = c; break;
      }
      case 'boolean':
        if (typeof v !== 'boolean') { errors.push(`${key}: expected boolean`); v = def.default; }
        out[key] = v; break;
      case 'string':
        if (typeof v !== 'string' || !/^[A-Za-z0-9_-]{0,64}$/.test(v)) { errors.push(`${key}: expected id string [A-Za-z0-9_-]{0,64}`); v = def.default; }
        out[key] = v; break;
      case 'color':
        if (typeof v !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(v)) { errors.push(`${key}: expected #rrggbb`); v = def.default; }
        out[key] = v.toLowerCase(); break;
      case 'enum':
        if (!def.values.includes(v)) { errors.push(`${key}: expected one of ${def.values.join('|')}`); v = def.default; }
        out[key] = v; break;
      case 'vec3': {
        const a = Array.isArray(v) ? v : (v && typeof v === 'object' ? [v.x, v.y, v.z] : null);
        if (!a || a.length !== 3 || !a.every(num)) { errors.push(`${key}: expected [x,y,z]`); out[key] = [...def.default]; }
        else out[key] = a.map((n) => Math.min(def.max, Math.max(def.min, n)));
        break;
      }
      default: out[key] = def.default;
    }
  }
  return { ok: errors.length === 0, errors, params: out };
}

function readTarget(ctx, fallback) {
  const t = ctx && (ctx.target || ctx.targetPosition);
  const p = t && t.position ? t.position : t;
  if (p && num(p.x) && num(p.y) && num(p.z)) return p;
  return fallback || null;
}

export function buildThree(THREE, params = {}) {
  const { params: p } = validate(params);
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: p.bodyColor });
  const dark = new THREE.MeshStandardMaterial({ color: '#2b2b2b' });

  const body = new THREE.Group();
  body.position.set(0, 0.4, 0);
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 8), mat);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), mat);
  head.position.set(0, 0.25, 0.3);
  const earL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.12, 8), dark);
  earL.position.set(-0.13, 0.45, 0.3);
  const earR = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.12, 8), dark);
  earR.position.set(0.13, 0.45, 0.3);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.5), mat);
  tail.position.set(0, 0.05, -0.45);
  for (const m of [torso, head, earL, earR, tail]) body.add(m);
  group.add(body);

  group.scale.set(p.scale, p.scale, p.scale);
  group.position.set(p.homePosition[0], p.homePosition[1], p.homePosition[2]);

  const phase = mulberry32(p.seed) * Math.PI * 2;
  const state = { velocity: new THREE.Vector3(0, 0, 0), time: 0, teleports: 0, yaw: 0 };

  group.userData.wishgraph = { id: meta.id, params: p };
  group.userData.model = p.model;
  group.userData.state = state;
  group.userData.update = (dt, ctx = {}) => {
    const step = num(dt) && dt > 0 ? Math.min(dt, 0.25) : 0;
    state.time += step;
    const pos = group.position;
    const tgt = readTarget(ctx, group.userData.target);
    if (tgt && step > 0) {
      let dx = tgt.x - pos.x, dz = tgt.z - pos.z;
      let dist = Math.hypot(dx, dz);
      if (p.catchUp === 'teleport' && dist > p.teleportDistance) {
        const ax = dist > 1e-6 ? -dx / dist : 0, az = dist > 1e-6 ? -dz / dist : -1;
        pos.x = tgt.x + ax * p.followDistance;
        pos.z = tgt.z + az * p.followDistance;
        pos.y = tgt.y;
        state.velocity.set(0, 0, 0);
        state.teleports += 1;
        dx = tgt.x - pos.x; dz = tgt.z - pos.z; dist = Math.hypot(dx, dz);
      }
      const sprint = p.catchUp === 'sprint' && dist > p.teleportDistance ? 2 : 1;
      const gap = dist - p.followDistance;
      const speed = gap > 0.05 && dist > 1e-6 ? Math.min(p.maxSpeed * sprint, gap * p.smoothing) : 0;
      const wx = dist > 1e-6 ? (dx / dist) * speed : 0, wz = dist > 1e-6 ? (dz / dist) * speed : 0;
      const a = 1 - Math.exp(-p.smoothing * step);
      state.velocity.x += (wx - state.velocity.x) * a;
      state.velocity.z += (wz - state.velocity.z) * a;
      pos.x += state.velocity.x * step;
      pos.z += state.velocity.z * step;
      pos.y += (tgt.y - pos.y) * a;
      if (p.faceMovement && Math.hypot(state.velocity.x, state.velocity.z) > 0.05) {
        state.yaw = Math.atan2(state.velocity.x, state.velocity.z);
        group.rotation.y = state.yaw;
      }
    }
    body.position.y = 0.4 + Math.sin(state.time * Math.PI * 2 * p.bobFrequency + phase) * p.bobAmplitude;
  };
  return group;
}

const hexToColor = (hex) => {
  const c = [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(4));
  return `Color(${c.join(', ')}, 1)`;
};
const f = (n) => String(Number(n.toFixed(6)));

export function emitGodot(params = {}) {
  const { params: p } = validate(params);
  const phase = mulberry32(p.seed) * Math.PI * 2;
  const catchIdx = schema.catchUp.values.indexOf(p.catchUp);
  const gdSrc = `# SPDX-License-Identifier: Apache-2.0
# WishGraph v2 companion_follow_pet (model: ${p.model || 'builtin'})
class_name CompanionFollowPet
extends Node3D

enum CatchUp { TELEPORT, SPRINT, NONE }

@export var model_id: String = "${p.model}"
@export var target_path: NodePath
@export var follow_distance: float = ${f(p.followDistance)}
@export var max_speed: float = ${f(p.maxSpeed)}
@export var smoothing: float = ${f(p.smoothing)}
@export var bob_amplitude: float = ${f(p.bobAmplitude)}
@export var bob_frequency: float = ${f(p.bobFrequency)}
@export var catch_up: CatchUp = CatchUp.${p.catchUp.toUpperCase()}
@export var teleport_distance: float = ${f(p.teleportDistance)}
@export var face_movement: bool = ${p.faceMovement}
@export var bob_phase: float = ${f(phase)}

var velocity: Vector3 = Vector3.ZERO
var _time: float = 0.0
var _target: Node3D = null
@onready var _body: Node3D = $Body

func _ready() -> void:
  if target_path != NodePath(""):
    _target = get_node_or_null(target_path) as Node3D

func _physics_process(delta: float) -> void:
  _time += delta
  if _target != null and delta > 0.0:
    var to_t: Vector3 = _target.global_position - global_position
    to_t.y = 0.0
    var dist: float = to_t.length()
    if catch_up == CatchUp.TELEPORT and dist > teleport_distance:
      var away: Vector3 = -to_t / dist if dist > 0.000001 else Vector3(0, 0, -1)
      global_position = _target.global_position + away * follow_distance
      velocity = Vector3.ZERO
      to_t = _target.global_position - global_position
      to_t.y = 0.0
      dist = to_t.length()
    var sprint: float = 2.0 if (catch_up == CatchUp.SPRINT and dist > teleport_distance) else 1.0
    var gap: float = dist - follow_distance
    var speed: float = 0.0
    if gap > 0.05 and dist > 0.000001:
      speed = minf(max_speed * sprint, gap * smoothing)
    var want: Vector3 = Vector3.ZERO
    if dist > 0.000001:
      want = to_t / dist * speed
    var a: float = 1.0 - exp(-smoothing * delta)
    velocity = velocity.lerp(want, a)
    global_position += velocity * delta
    global_position.y = lerpf(global_position.y, _target.global_position.y, a)
    if face_movement and velocity.length() > 0.05:
      rotation.y = atan2(velocity.x, velocity.z)
  _body.position.y = 0.4 + sin(_time * TAU * bob_frequency + bob_phase) * bob_amplitude
`.replace(/^( {2})+/gm, (m) => '\t'.repeat(m.length / 2));

  const col = hexToColor(p.bodyColor);
  const [hx, hy, hz] = p.homePosition;
  const s = f(p.scale);
  const tscn = `[gd_scene load_steps=7 format=3]

[ext_resource type="Script" path="res://companion_follow_pet.gd" id="1_script"]

[sub_resource type="StandardMaterial3D" id="Mat_body"]
albedo_color = ${col}

[sub_resource type="SphereMesh" id="Mesh_torso"]
radius = 0.35
height = 0.7

[sub_resource type="SphereMesh" id="Mesh_head"]
radius = 0.22
height = 0.44

[sub_resource type="BoxMesh" id="Mesh_tail"]
size = Vector3(0.14, 0.14, 0.5)

[sub_resource type="SphereShape3D" id="Shape_catch"]
radius = 0.8

[node name="CompanionFollowPet" type="Node3D"]
transform = Transform3D(${s}, 0, 0, 0, ${s}, 0, 0, 0, ${s}, ${f(hx)}, ${f(hy)}, ${f(hz)})
script = ExtResource("1_script")
model_id = "${p.model}"
follow_distance = ${f(p.followDistance)}
max_speed = ${f(p.maxSpeed)}
smoothing = ${f(p.smoothing)}
bob_amplitude = ${f(p.bobAmplitude)}
bob_frequency = ${f(p.bobFrequency)}
catch_up = ${catchIdx}
teleport_distance = ${f(p.teleportDistance)}
face_movement = ${p.faceMovement}
bob_phase = ${f(phase)}

[node name="Body" type="Node3D" parent="."]
transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0.4, 0)

[node name="Torso" type="MeshInstance3D" parent="Body"]
mesh = SubResource("Mesh_torso")
surface_material_override/0 = SubResource("Mat_body")

[node name="Head" type="MeshInstance3D" parent="Body"]
transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0.25, 0.3)
mesh = SubResource("Mesh_head")
surface_material_override/0 = SubResource("Mat_body")

[node name="Tail" type="MeshInstance3D" parent="Body"]
transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0.05, -0.45)
mesh = SubResource("Mesh_tail")
surface_material_override/0 = SubResource("Mat_body")

[node name="PetZone" type="Area3D" parent="."]

[node name="CollisionShape3D" type="CollisionShape3D" parent="PetZone"]
shape = SubResource("Shape_catch")
`;
  return { tscn, gd: gdSrc };
}

export default { meta, schema, autodoc, validate, buildThree, emitGodot };
