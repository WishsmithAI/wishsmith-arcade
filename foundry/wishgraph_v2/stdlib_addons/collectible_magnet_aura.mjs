// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// WishGraph v2 stdlib primitive: collectible_magnet_aura (dual-target: Three.js + Godot 4.4.1)

export const meta = {
  id: 'collectible_magnet_aura',
  version: '2.0.0',
  title: 'Collectible Magnet Aura',
  tags: ['pickup', 'magnet', 'aura', 'collectible', 'gameplay', 'vfx'],
};

const FALLOFFS = ['constant', 'linear', 'quadratic', 'smooth'];

export const schema = {
  radius: { type: 'number', default: 6, min: 0.5, max: 100, doc: 'Aura radius in world units; collectibles outside it are ignored.' },
  pullStrength: { type: 'number', default: 12, min: 0, max: 500, doc: 'Pull speed (units/s) at the aura core, before falloff and the max-speed cap.' },
  maxPullSpeed: { type: 'number', default: 10, min: 0, max: 500, doc: 'Hard cap on the pull speed of any single collectible (units/s).' },
  falloff: { type: 'enum', default: 'smooth', values: FALLOFFS, doc: 'How pull weakens toward the aura edge: constant, linear, quadratic or smooth (smoothstep).' },
  collectRadius: { type: 'number', default: 0.6, min: 0, max: 50, doc: 'Collectibles closer than this to the aura center are marked collected.' },
  maxTargets: { type: 'integer', default: 32, min: 1, max: 512, doc: 'Max collectibles pulled per step (nearest first).' },
  pulseRate: { type: 'number', default: 0.8, min: 0, max: 20, doc: 'Aura pulse frequency in Hz.' },
  pulseAmplitude: { type: 'number', default: 0.08, min: 0, max: 0.5, doc: 'Relative scale swing of the aura sphere (0.08 = +/-8%).' },
  opacity: { type: 'number', default: 0.25, min: 0.02, max: 1, doc: 'Base opacity of the translucent aura sphere.' },
  color: { type: 'color', default: '#66ccff', doc: 'Aura color as #RRGGBB.' },
  offset: { type: 'vec3', default: [0, 0, 0], doc: 'Aura center offset from the carrier origin [x, y, z].' },
  collectibleGroup: { type: 'string', default: 'collectible', doc: 'Godot group name (and Three ctx tag) identifying collectibles.' },
  seed: { type: 'integer', default: 1, min: 0, max: 65535, doc: 'Seed that sets the initial pulse phase (deterministic).' },
};

export const autodoc = `# collectible_magnet_aura

An aura attached to a carrier (player, pet, vehicle) that pulls nearby collectibles toward
it. Pull speed is \`min(maxPullSpeed, pullStrength * falloff(1 - d / radius))\`, so items closer
to the carrier move faster. Items reaching \`collectRadius\` are flagged collected. A pulsing
translucent sphere visualizes the radius.

## Parameters
${Object.entries(schema).map(([k, s]) => `- \`${k}\` (${s.type}, default ${JSON.stringify(s.default)}): ${s.doc}`).join('\n')}

## Web (Three.js)
\`\`\`js
const aura = buildThree(THREE, { radius: 8 });
player.add(aura);
// per frame: collectibles = [{ position: {x,y,z}, collected?: bool, magnetic?: bool }]
const { pulled, collected } = aura.userData.update(dt, { collectibles });
\`\`\`
Collectible positions and the aura group are assumed to share one coordinate space
(aura.position + offset is the pull center; ctx.carrier = {x,y,z} overrides it).
Optional ctx.onCollect(item) is called per collected item.

## Godot 4.4.1
\`const out = emitGodot(params)\` -> save \`out.tscn\` and \`out.gd\` (as res://collectible_magnet_aura.gd)
in the same folder. Add the scene under the carrier and put collectible Node3Ds in the
\`collectibleGroup\` group; the script moves them in _physics_process and emits \`collected(body)\`.
`;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const HEX = /^#[0-9a-fA-F]{6}$/;

function toVec3(v) {
  if (Array.isArray(v) && v.length === 3 && v.every((n) => typeof n === 'number' && Number.isFinite(n))) return v.slice();
  if (v && typeof v === 'object' && [v.x, v.y, v.z].every((n) => typeof n === 'number' && Number.isFinite(n))) return [v.x, v.y, v.z];
  return null;
}

export function validate(params = {}) {
  const errors = [];
  const warnings = [];
  const input = params && typeof params === 'object' ? params : {};
  const out = {};
  for (const [key, s] of Object.entries(schema)) {
    let v = input[key];
    if (v === undefined || v === null) { out[key] = Array.isArray(s.default) ? s.default.slice() : s.default; continue; }
    let ok = true;
    switch (s.type) {
      case 'number':
      case 'integer':
        if (typeof v !== 'number' || !Number.isFinite(v)) ok = false;
        else {
          if (s.type === 'integer') v = Math.round(v);
          const c = clamp(v, s.min, s.max);
          if (c !== v) warnings.push(`${key}: clamped ${v} -> ${c}`);
          v = c;
        }
        break;
      case 'boolean': ok = typeof v === 'boolean'; break;
      case 'string': ok = typeof v === 'string' && v.length > 0 && v.length <= 64; break;
      case 'color': ok = typeof v === 'string' && HEX.test(v); if (ok) v = v.toLowerCase(); break;
      case 'enum': ok = s.values.includes(v); break;
      case 'vec3': { const t = toVec3(v); ok = t !== null; if (ok) v = t.map((n) => clamp(n, -1000, 1000)); break; }
      default: ok = false;
    }
    if (!ok) {
      errors.push(`${key}: invalid value ${JSON.stringify(v)} (expected ${s.type}); default used`);
      out[key] = Array.isArray(s.default) ? s.default.slice() : s.default;
    } else out[key] = v;
  }
  return { ok: errors.length === 0, errors, warnings, params: out };
}

// Shared falloff weight: t in [0,1] where 1 = at the carrier, 0 = at the edge.
function weight(kind, t) {
  switch (kind) {
    case 'constant': return 1;
    case 'linear': return t;
    case 'quadratic': return t * t;
    default: return t * t * (3 - 2 * t);
  }
}

export function buildThree(THREE, params = {}) {
  const p = validate(params).params;
  const group = new THREE.Group();
  group.name = 'CollectibleMagnetAura';
  const mat = new THREE.MeshStandardMaterial({
    color: parseInt(p.color.slice(1), 16),
    emissive: parseInt(p.color.slice(1), 16),
    transparent: true,
    opacity: p.opacity,
  });
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(p.radius, 24, 16), mat);
  sphere.name = 'AuraSphere';
  sphere.position.set(p.offset[0], p.offset[1], p.offset[2]);
  group.add(sphere);

  const state = { time: 0 };
  group.userData.wishgraph = { id: meta.id, params: p };
  group.userData.state = state;
  group.userData.update = (dt, ctx = {}) => {
    const step = typeof dt === 'number' && Number.isFinite(dt) && dt > 0 ? dt : 0;
    state.time += step;
    const phase = 2 * Math.PI * p.pulseRate * state.time + p.seed * 0.37;
    const s = 1 + p.pulseAmplitude * Math.sin(phase);
    sphere.scale.set(s, s, s);
    mat.opacity = clamp(p.opacity * (1 - 0.35 * (0.5 + 0.5 * Math.sin(phase))), 0, 1);

    const c = ctx && ctx.carrier ? ctx.carrier : group.position;
    const cx = c.x + p.offset[0], cy = c.y + p.offset[1], cz = c.z + p.offset[2];
    const items = ctx && Array.isArray(ctx.collectibles) ? ctx.collectibles : [];
    const cands = [];
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (!it || !it.position || it.collected === true || it.magnetic === false) continue;
      const dx = cx - it.position.x, dy = cy - it.position.y, dz = cz - it.position.z;
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d <= p.radius) cands.push({ it, d, dx, dy, dz, i });
    }
    cands.sort((a, b) => a.d - b.d || a.i - b.i);
    const pulled = [];
    const collected = [];
    for (const k of cands.slice(0, p.maxTargets)) {
      if (k.d <= p.collectRadius) {
        k.it.collected = true;
        collected.push(k.it);
        if (ctx && typeof ctx.onCollect === 'function') ctx.onCollect(k.it);
        continue;
      }
      const speed = Math.min(p.maxPullSpeed, p.pullStrength * weight(p.falloff, 1 - k.d / p.radius));
      const move = Math.min(speed * step, k.d);
      const f = move / k.d;
      k.it.position.x += k.dx * f;
      k.it.position.y += k.dy * f;
      k.it.position.z += k.dz * f;
      pulled.push(k.it);
    }
    return { pulled, collected };
  };
  return group;
}

const f = (n) => (Number.isInteger(n) ? n.toFixed(1) : String(n));

function buildGd(p) {
  return `# SPDX-License-Identifier: Apache-2.0
class_name CollectibleMagnetAura
extends Area3D
## WishGraph v2 collectible_magnet_aura: pulls nodes in a group toward this aura.

signal collected(body: Node3D)

@export var radius: float = ${f(p.radius)}
@export var pull_strength: float = ${f(p.pullStrength)}
@export var max_pull_speed: float = ${f(p.maxPullSpeed)}
@export_enum("constant", "linear", "quadratic", "smooth") var falloff: String = "${p.falloff}"
@export var collect_radius: float = ${f(p.collectRadius)}
@export var max_targets: int = ${p.maxTargets}
@export var pulse_rate: float = ${f(p.pulseRate)}
@export var pulse_amplitude: float = ${f(p.pulseAmplitude)}
@export var base_opacity: float = ${f(p.opacity)}
@export var aura_color: Color = Color("${p.color}")
@export var aura_offset: Vector3 = Vector3(${p.offset.map(f).join(', ')})
@export var collectible_group: StringName = &"${p.collectibleGroup}"
@export var pulse_seed: int = ${p.seed}

var _time: float = 0.0
@onready var _mesh: MeshInstance3D = $AuraMesh
@onready var _shape: CollisionShape3D = $AuraShape


func _ready() -> void:
	_mesh.position = aura_offset
	_shape.position = aura_offset


func _weight(t: float) -> float:
	match falloff:
		"constant":
			return 1.0
		"linear":
			return t
		"quadratic":
			return t * t
		_:
			return t * t * (3.0 - 2.0 * t)


func _physics_process(delta: float) -> void:
	_time += delta
	var phase: float = TAU * pulse_rate * _time + float(pulse_seed) * 0.37
	var s: float = 1.0 + pulse_amplitude * sin(phase)
	_mesh.scale = Vector3(s, s, s)
	var mat := _mesh.material_override as StandardMaterial3D
	if mat != null:
		var c: Color = aura_color
		c.a = clampf(base_opacity * (1.0 - 0.35 * (0.5 + 0.5 * sin(phase))), 0.0, 1.0)
		mat.albedo_color = c

	var center: Vector3 = global_position + aura_offset
	var cands: Array = []
	for node in get_tree().get_nodes_in_group(collectible_group):
		var body := node as Node3D
		if body == null or body.get_meta("collected", false) or not body.get_meta("magnetic", true):
			continue
		var d: float = body.global_position.distance_to(center)
		if d <= radius:
			cands.append([d, body])
	cands.sort_custom(func(a: Array, b: Array) -> bool: return a[0] < b[0])
	var count: int = mini(max_targets, cands.size())
	for i in range(count):
		var d: float = cands[i][0]
		var target := cands[i][1] as Node3D
		if d <= collect_radius:
			target.set_meta("collected", true)
			collected.emit(target)
			continue
		var speed: float = minf(max_pull_speed, pull_strength * _weight(1.0 - d / radius))
		target.global_position = target.global_position.move_toward(center, speed * delta)
`;
}

export function emitGodot(params = {}) {
  const p = validate(params).params;
  const [r, g, b] = [1, 3, 5].map((i) => +(parseInt(p.color.slice(i, i + 2), 16) / 255).toFixed(4));
  const tscn = `[gd_scene load_steps=5 format=3]

[ext_resource type="Script" path="res://collectible_magnet_aura.gd" id="1_aura"]

[sub_resource type="SphereShape3D" id="SphereShape3D_aura"]
radius = ${f(p.radius)}

[sub_resource type="StandardMaterial3D" id="StandardMaterial3D_aura"]
transparency = 1
shading_mode = 0
albedo_color = Color(${r}, ${g}, ${b}, ${f(p.opacity)})

[sub_resource type="SphereMesh" id="SphereMesh_aura"]
material = SubResource("StandardMaterial3D_aura")
radius = ${f(p.radius)}
height = ${f(p.radius * 2)}

[node name="CollectibleMagnetAura" type="Area3D"]
script = ExtResource("1_aura")
radius = ${f(p.radius)}

[node name="AuraShape" type="CollisionShape3D" parent="."]
transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, ${p.offset.map(f).join(', ')})
shape = SubResource("SphereShape3D_aura")

[node name="AuraMesh" type="MeshInstance3D" parent="."]
transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, ${p.offset.map(f).join(', ')})
material_override = SubResource("StandardMaterial3D_aura")
mesh = SubResource("SphereMesh_aura")
`;
  return { tscn, gd: buildGd(p) };
}

export default { meta, schema, autodoc, validate, buildThree, emitGodot };
