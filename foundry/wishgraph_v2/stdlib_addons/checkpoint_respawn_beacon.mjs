// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// WishGraph v2 primitive: checkpoint_respawn_beacon
// Beacons activate on first touch (color + light), record a respawn transform,
// and return the latest activated checkpoint on a respawn request.

export const meta = {
  id: 'checkpoint_respawn_beacon',
  version: '2.0.0',
  title: 'Checkpoint Respawn Beacon',
  tags: ['checkpoint', 'respawn', 'beacon', 'gameplay', 'trigger', 'light'],
};

export const schema = {
  beaconCount: { type: 'integer', default: 3, min: 1, max: 12, doc: 'Number of beacons in the set.' },
  layout: { type: 'enum', default: 'line', values: ['line', 'circle', 'zigzag'], doc: 'Arrangement of beacons in the XZ plane.' },
  spacing: { type: 'number', default: 8, min: 2, max: 60, doc: 'Distance between neighbouring beacons (meters).' },
  beaconHeight: { type: 'number', default: 2.4, min: 0.6, max: 10, doc: 'Pylon height; the orb sits on top (meters).' },
  activationRadius: { type: 'number', default: 1.8, min: 0.3, max: 12, doc: 'Trigger sphere radius around the pylon middle (meters).' },
  inactiveColor: { type: 'color', default: '#667788', doc: 'Orb color before activation (#rrggbb).' },
  activeColor: { type: 'color', default: '#33ff99', doc: 'Orb color after activation (#rrggbb).' },
  lightIntensity: { type: 'number', default: 2.5, min: 0, max: 16, doc: 'Light energy once fully activated.' },
  fadeTime: { type: 'number', default: 0.4, min: 0, max: 5, doc: 'Seconds to blend inactive to active look (0 = instant).' },
  respawnHeight: { type: 'number', default: 1.0, min: 0, max: 10, doc: 'Height above the beacon base where the player respawns.' },
  respawnCooldown: { type: 'number', default: 0.5, min: 0, max: 10, doc: 'Minimum seconds between honored respawn requests.' },
  spawnPoint: { type: 'vec3', default: [0, 1, 0], doc: 'Fallback respawn position (local to the primitive) when no beacon is active.' },
};

export const autodoc = `# checkpoint_respawn_beacon

A set of beacons. The first time the player touches a beacon it activates (orb
color fades from \`inactiveColor\` to \`activeColor\`, light ramps up) and records
a respawn transform above its base. A respawn request returns the most recently
activated checkpoint, or \`spawnPoint\` if none was activated yet.

## Parameters
${Object.entries(schema).map(([k, s]) => `- \`${k}\` (${s.type}, default \`${JSON.stringify(s.default)}\`): ${s.doc}`).join('\n')}

## Web (Three.js)
\`const g = buildThree(THREE, params)\`; each frame call
\`g.userData.update(dt, { playerPosition: {x,y,z}, respawnRequested: bool })\`.
It returns \`{ activated: [indices], respawn: {position:[x,y,z], rotationY} | null, latest }\`.
Positions are world space (group position + local layout offset).

## Godot 4.4.1
\`const { tscn, gd } = emitGodot(params)\`. Save \`gd\` as
\`res://checkpoint_respawn_beacon.gd\` and \`tscn\` as a scene. Beacons are Area3D
nodes; set \`player_path\` (or add the player to group "player"). Press the
\`respawn\` input action or call \`request_respawn()\`.
`;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const fmt = (n) => String(Number(Number(n).toFixed(4)));
const HEX = /^#[0-9a-fA-F]{6}$/;

function readVec3(v) {
  if (Array.isArray(v) && v.length === 3 && v.every((x) => typeof x === 'number' && Number.isFinite(x))) return v.slice();
  if (v && typeof v === 'object' && [v.x, v.y, v.z].every((x) => typeof x === 'number' && Number.isFinite(x))) return [v.x, v.y, v.z];
  return null;
}

export function validate(params = {}) {
  const errors = [];
  const src = params && typeof params === 'object' ? params : {};
  const out = {};
  for (const [key, s] of Object.entries(schema)) {
    let v = src[key];
    if (v === undefined) { out[key] = Array.isArray(s.default) ? s.default.slice() : s.default; continue; }
    let ok = true;
    switch (s.type) {
      case 'number': case 'integer':
        if (typeof v !== 'number' || !Number.isFinite(v)) ok = false;
        else { v = clamp(s.type === 'integer' ? Math.round(v) : v, s.min, s.max); }
        break;
      case 'boolean': ok = typeof v === 'boolean'; break;
      case 'string': ok = typeof v === 'string'; break;
      case 'color': ok = typeof v === 'string' && HEX.test(v); if (ok) v = v.toLowerCase(); break;
      case 'enum': ok = s.values.includes(v); break;
      case 'vec3': { const r = readVec3(v); ok = r !== null; if (ok) v = r; break; }
      default: ok = false;
    }
    if (!ok) { errors.push(`${key}: invalid value, using default`); v = Array.isArray(s.default) ? s.default.slice() : s.default; }
    out[key] = v;
  }
  return { ok: errors.length === 0, errors, params: out };
}

/** Deterministic beacon base positions [x, z] in primitive-local space. */
function layoutPositions(p) {
  const n = p.beaconCount;
  const pts = [];
  const radius = Math.max(p.spacing, (p.spacing * n) / (2 * Math.PI));
  for (let i = 0; i < n; i++) {
    if (p.layout === 'circle') {
      const a = (2 * Math.PI * i) / n;
      pts.push([Number((radius * Math.cos(a)).toFixed(4)), Number((radius * Math.sin(a)).toFixed(4))]);
    } else if (p.layout === 'zigzag') pts.push([i * p.spacing, (i % 2) * p.spacing * 0.5]);
    else pts.push([i * p.spacing, 0]);
  }
  return pts;
}

const hexToRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const rgbToHex = (c) => '#' + c.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('');
function lerpHex(a, b, t) {
  const ca = hexToRgb(a), cb = hexToRgb(b);
  return rgbToHex(ca.map((x, i) => x + (cb[i] - x) * t));
}
const hexToGodot = (h) => `Color(${hexToRgb(h).map((x) => fmt(x / 255)).join(', ')}, 1)`;

export function buildThree(THREE, params = {}) {
  const p = validate(params).params;
  const group = new THREE.Group();
  const pts = layoutPositions(p);
  const h = p.beaconHeight;
  const baseMat = new THREE.MeshStandardMaterial({ color: '#334455' });
  const beacons = [];
  pts.forEach(([x, z], i) => {
    const node = new THREE.Group();
    node.position.set(x, 0, z);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, 0.3, 24), baseMat);
    base.position.set(0, 0.15, 0);
    const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, h, 16), baseMat);
    pylon.position.set(0, h / 2, 0);
    const orbMat = new THREE.MeshStandardMaterial({ color: p.inactiveColor, emissive: p.inactiveColor, emissiveIntensity: 0.15 });
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.35, 24, 16), orbMat);
    orb.position.set(0, h + 0.35, 0);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.05, 12, 32), baseMat);
    ring.position.set(0, h + 0.35, 0);
    node.add(base); node.add(pylon); node.add(orb); node.add(ring);
    let light = null;
    if (typeof THREE.PointLight === 'function') {
      light = new THREE.PointLight(p.activeColor, 0, p.activationRadius * 4);
      light.position.set(0, h + 0.8, 0);
      node.add(light);
    }
    node.name = `Beacon_${i}`;
    group.add(node);
    beacons.push({ index: i, local: [x, 0, z], node, orbMat, light, active: false, t: 0 });
  });

  const state = { latest: -1, cooldown: 0, activatedOrder: [], respawnTransform: null };
  group.userData.wishgraph = { id: meta.id, params: p };
  group.userData.state = state;
  group.userData.beacons = beacons;

  group.userData.update = (dt, ctxIn) => {
    const ctx = ctxIn && typeof ctxIn === 'object' ? ctxIn : {};
    const step = typeof dt === 'number' && Number.isFinite(dt) && dt > 0 ? dt : 0;
    const gp = group.position || { x: 0, y: 0, z: 0 };
    const out = { activated: [], respawn: null, latest: state.latest };
    state.cooldown = Math.max(0, state.cooldown - step);
    const pl = ctx.playerPosition;
    if (pl && [pl.x, pl.y, pl.z].every(Number.isFinite)) {
      for (const b of beacons) {
        if (b.active) continue;
        const dx = pl.x - (gp.x + b.local[0]);
        const dy = pl.y - (gp.y + h / 2);
        const dz = pl.z - (gp.z + b.local[2]);
        if (Math.sqrt(dx * dx + dy * dy + dz * dz) <= p.activationRadius) {
          b.active = true;
          state.latest = b.index;
          state.activatedOrder.push(b.index);
          state.respawnTransform = { position: [gp.x + b.local[0], gp.y + p.respawnHeight, gp.z + b.local[2]], rotationY: 0 };
          out.activated.push(b.index);
        }
      }
    }
    for (const b of beacons) {
      const target = b.active ? 1 : 0;
      if (b.t !== target) b.t = p.fadeTime <= 0 ? target : clamp(b.t + step / p.fadeTime, 0, 1);
      b.orbMat.color.set(lerpHex(p.inactiveColor, p.activeColor, b.t));
      b.orbMat.emissive.set(lerpHex(p.inactiveColor, p.activeColor, b.t));
      b.orbMat.emissiveIntensity = 0.15 + b.t * 0.85;
      if (b.light) b.light.intensity = b.t * p.lightIntensity;
    }
    if (ctx.respawnRequested && state.cooldown <= 0) {
      state.cooldown = p.respawnCooldown;
      out.respawn = state.respawnTransform
        ? { position: state.respawnTransform.position.slice(), rotationY: state.respawnTransform.rotationY }
        : { position: [gp.x + p.spawnPoint[0], gp.y + p.spawnPoint[1], gp.z + p.spawnPoint[2]], rotationY: 0 };
    }
    out.latest = state.latest;
    return out;
  };
  return group;
}

export function emitGodot(params = {}) {
  const p = validate(params).params;
  const pts = layoutPositions(p);
  const n = pts.length;
  const h = p.beaconHeight;
  const vec = (a) => `Vector3(${a.map(fmt).join(', ')})`;
  const xf = (x, y, z) => `Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, ${fmt(x)}, ${fmt(y)}, ${fmt(z)})`;

  const gd = `# SPDX-License-Identifier: Apache-2.0
# WishGraph v2 checkpoint_respawn_beacon (Godot 4.4.1)
extends Node3D
class_name CheckpointRespawnBeacon

signal beacon_activated(index: int, respawn_transform: Transform3D)
signal respawn_ready(respawn_transform: Transform3D)

@export var beacon_count: int = ${p.beaconCount}
@export var beacon_height: float = ${fmt(h)}
@export var activation_radius: float = ${fmt(p.activationRadius)}
@export var inactive_color: Color = ${hexToGodot(p.inactiveColor)}
@export var active_color: Color = ${hexToGodot(p.activeColor)}
@export var light_intensity: float = ${fmt(p.lightIntensity)}
@export var fade_time: float = ${fmt(p.fadeTime)}
@export var respawn_height: float = ${fmt(p.respawnHeight)}
@export var respawn_cooldown: float = ${fmt(p.respawnCooldown)}
@export var spawn_point: Vector3 = ${vec(p.spawnPoint)}
@export var player_path: NodePath
@export var respawn_action: StringName = &"respawn"

var _active: Array[bool] = []
var _fade: Array[float] = []
var _latest: int = -1
var _cooldown: float = 0.0
var _respawn_transform: Transform3D = Transform3D.IDENTITY

func _ready() -> void:
	_respawn_transform = Transform3D(Basis.IDENTITY, to_global(spawn_point))
	for i in range(beacon_count):
		_active.append(false)
		_fade.append(0.0)
		var area := get_node("Beacon_%d" % i) as Area3D
		area.body_entered.connect(_on_body_entered.bind(i))

func _is_player(body: Node) -> bool:
	if not player_path.is_empty():
		return body == get_node_or_null(player_path)
	return body.is_in_group("player")

func _on_body_entered(body: Node3D, index: int) -> void:
	if _active[index] or not _is_player(body):
		return
	_active[index] = true
	_latest = index
	var area := get_node("Beacon_%d" % index) as Area3D
	_respawn_transform = Transform3D(Basis.IDENTITY, area.global_position + Vector3(0.0, respawn_height, 0.0))
	beacon_activated.emit(index, _respawn_transform)

func get_latest_checkpoint() -> Transform3D:
	return _respawn_transform

func request_respawn() -> Transform3D:
	if _cooldown > 0.0:
		return _respawn_transform
	_cooldown = respawn_cooldown
	var player := get_node_or_null(player_path) as Node3D
	if player != null:
		player.global_transform = _respawn_transform
		if player is CharacterBody3D:
			(player as CharacterBody3D).velocity = Vector3.ZERO
	respawn_ready.emit(_respawn_transform)
	return _respawn_transform

func _physics_process(delta: float) -> void:
	_cooldown = maxf(0.0, _cooldown - delta)
	for i in range(beacon_count):
		var target: float = 1.0 if _active[i] else 0.0
		_fade[i] = target if fade_time <= 0.0 else move_toward(_fade[i], target, delta / fade_time)
		var orb := get_node("Beacon_%d/Orb" % i) as MeshInstance3D
		var mat := orb.material_override as StandardMaterial3D
		var c: Color = inactive_color.lerp(active_color, _fade[i])
		mat.albedo_color = c
		mat.emission = c
		mat.emission_energy_multiplier = 0.15 + _fade[i] * 0.85
		(get_node("Beacon_%d/Light" % i) as OmniLight3D).light_energy = _fade[i] * light_intensity
	if InputMap.has_action(respawn_action) and Input.is_action_just_pressed(respawn_action):
		request_respawn()
`;

  const subs = [];
  const nodes = [];
  subs.push(`[sub_resource type="SphereShape3D" id="Trigger_shape"]\nradius = ${fmt(p.activationRadius)}`);
  subs.push(`[sub_resource type="CylinderShape3D" id="Base_shape"]\nheight = 0.3\nradius = 0.8`);
  subs.push(`[sub_resource type="CylinderMesh" id="Base_mesh"]\ntop_radius = 0.7\nbottom_radius = 0.9\nheight = 0.3`);
  subs.push(`[sub_resource type="CylinderMesh" id="Pylon_mesh"]\ntop_radius = 0.12\nbottom_radius = 0.18\nheight = ${fmt(h)}`);
  subs.push(`[sub_resource type="SphereMesh" id="Orb_mesh"]\nradius = 0.35\nheight = 0.7`);
  subs.push(`[sub_resource type="StandardMaterial3D" id="Stone_mat"]\nalbedo_color = ${hexToGodot('#334455')}`);
  for (let i = 0; i < n; i++) {
    subs.push(`[sub_resource type="StandardMaterial3D" id="Orb_mat_${i}"]\nalbedo_color = ${hexToGodot(p.inactiveColor)}\nemission_enabled = true\nemission = ${hexToGodot(p.inactiveColor)}\nemission_energy_multiplier = 0.15`);
    const [x, z] = pts[i];
    nodes.push(`[node name="Beacon_${i}" type="Area3D" parent="."]\ntransform = ${xf(x, 0, z)}`);
    nodes.push(`[node name="Trigger" type="CollisionShape3D" parent="Beacon_${i}"]\ntransform = ${xf(0, h / 2, 0)}\nshape = SubResource("Trigger_shape")`);
    nodes.push(`[node name="Base" type="StaticBody3D" parent="Beacon_${i}"]\ntransform = ${xf(0, 0.15, 0)}`);
    nodes.push(`[node name="BaseCollision" type="CollisionShape3D" parent="Beacon_${i}/Base"]\nshape = SubResource("Base_shape")`);
    nodes.push(`[node name="BaseMesh" type="MeshInstance3D" parent="Beacon_${i}/Base"]\nmesh = SubResource("Base_mesh")\nmaterial_override = SubResource("Stone_mat")`);
    nodes.push(`[node name="Pylon" type="MeshInstance3D" parent="Beacon_${i}"]\ntransform = ${xf(0, h / 2, 0)}\nmesh = SubResource("Pylon_mesh")\nmaterial_override = SubResource("Stone_mat")`);
    nodes.push(`[node name="Orb" type="MeshInstance3D" parent="Beacon_${i}"]\ntransform = ${xf(0, h + 0.35, 0)}\nmesh = SubResource("Orb_mesh")\nmaterial_override = SubResource("Orb_mat_${i}")`);
    nodes.push(`[node name="Light" type="OmniLight3D" parent="Beacon_${i}"]\ntransform = ${xf(0, h + 0.8, 0)}\nlight_color = ${hexToGodot(p.activeColor)}\nlight_energy = 0\nomni_range = ${fmt(p.activationRadius * 4)}`);
  }

  const tscn = `[gd_scene load_steps=${1 + 1 + subs.length} format=3]

[ext_resource type="Script" path="res://checkpoint_respawn_beacon.gd" id="1_script"]

${subs.join('\n\n')}

[node name="CheckpointRespawnBeacon" type="Node3D"]
script = ExtResource("1_script")
beacon_count = ${p.beaconCount}
beacon_height = ${fmt(h)}
activation_radius = ${fmt(p.activationRadius)}
light_intensity = ${fmt(p.lightIntensity)}
fade_time = ${fmt(p.fadeTime)}
respawn_height = ${fmt(p.respawnHeight)}
respawn_cooldown = ${fmt(p.respawnCooldown)}
spawn_point = ${vec(p.spawnPoint)}

${nodes.join('\n\n')}
`;
  return { tscn, gd };
}

export default { meta, schema, autodoc, validate, buildThree, emitGodot };
