// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// WishGraph v2 stdlib primitive: wind_tunnel_updraft (dual-target: Three.js + Godot 4.4.1)

export const meta = {
  id: 'wind_tunnel_updraft',
  version: '2.0.0',
  title: 'Wind Tunnel / Updraft Volume',
  tags: ['force-field', 'wind', 'updraft', 'volume', 'particles', 'physics'],
};

export const schema = {
  enabled: { type: 'boolean', default: true, doc: 'Master switch for force application and streak animation.' },
  shape: { type: 'enum', default: 'box', values: ['box', 'cylinder'], doc: 'Volume shape. Cylinder axis is local Y.' },
  size: { type: 'vec3', default: [4, 10, 4], min: 0.1, max: 1000, doc: 'Box full extents (x, y, z). Used when shape is box.' },
  radius: { type: 'number', default: 2, min: 0.1, max: 500, doc: 'Cylinder radius. Used when shape is cylinder.' },
  height: { type: 'number', default: 10, min: 0.1, max: 1000, doc: 'Cylinder height along local Y. Used when shape is cylinder.' },
  direction: { type: 'vec3', default: [0, 1, 0], min: -1000, max: 1000, nonZero: true, doc: 'Wind direction (normalized internally, must be non-zero).' },
  strength: { type: 'number', default: 12, min: 0, max: 1000, doc: 'Peak acceleration (m/s^2) applied to bodies inside the volume.' },
  falloff: { type: 'enum', default: 'linear', values: ['none', 'linear', 'quadratic'], doc: 'Strength falloff from inlet (full) to outlet (zero) along direction.' },
  gustAmplitude: { type: 'number', default: 0.35, min: 0, max: 1, doc: 'Gust modulation depth (0 = steady wind).' },
  gustFrequency: { type: 'number', default: 0.8, min: 0, max: 20, doc: 'Gust base frequency in Hz.' },
  gustSeed: { type: 'integer', default: 1337, min: 0, max: 2147483647, doc: 'Seed for gust phase and streak placement.' },
  particleCount: { type: 'integer', default: 48, min: 0, max: 256, doc: 'Number of streaming streak particles.' },
  streakLength: { type: 'number', default: 0.6, min: 0.05, max: 5, doc: 'Length of each visual streak.' },
  streakSpeed: { type: 'number', default: 6, min: 0, max: 50, doc: 'Base streak travel speed (units/s), modulated by gusts.' },
  color: { type: 'color', default: '#9fd8ff', doc: 'Tint for the volume shell and streaks (#rrggbb).' },
};

export const autodoc = `# wind_tunnel_updraft

A box or cylinder volume that pushes bodies inside it along a direction. Strength
falls off from the inlet face to the outlet face and is modulated by a seeded gust
signal. Streaming particle streaks visualize the flow.

## Parameters
- enabled (boolean, true): master switch.
- shape (enum box|cylinder, box): volume shape; cylinder axis is local Y.
- size (vec3, [4,10,4]): box full extents.
- radius (number, 2): cylinder radius.
- height (number, 10): cylinder height.
- direction (vec3, [0,1,0]): wind direction, normalized internally; zero is rejected.
- strength (number, 12): peak acceleration in m/s^2.
- falloff (enum none|linear|quadratic, linear): 1.0 at the inlet, 0.0 at the outlet.
- gustAmplitude (number 0..1, 0.35): gust depth.
- gustFrequency (number Hz, 0.8): gust rate.
- gustSeed (integer, 1337): seed for gust phase and streak placement.
- particleCount (integer 0..256, 48): streak count.
- streakLength (number, 0.6): streak length.
- streakSpeed (number, 6): streak speed.
- color (color, #9fd8ff): tint.

Gust factor: max(0, 1 + amp * (0.7 sin(w t + p) + 0.3 sin(2.3 w t + 1.7 p))),
with w = 2 pi f and p = frac(seed * 0.618034) * 2 pi.

## Usage: Three.js
  import wtu from './wind_tunnel_updraft.mjs';
  const node = wtu.buildThree(THREE, { shape: 'cylinder', strength: 20 });
  scene.add(node);
  node.userData.update(dt, { bodies: [{ position, velocity, mass }] });
Bodies are tested in the group's local space (translation only). Bodies need
position {x,y,z} and velocity {x,y,z}; velocity is changed in place.

## Usage: Godot 4.4.1
  const { tscn, gd } = wtu.emitGodot(params);
Save tscn as wind_tunnel_updraft.tscn and gd as wind_tunnel_updraft.gd in the same
res:// folder. The root is an Area3D; RigidBody3D bodies inside receive
apply_central_force each physics frame. Rotate the node to orient the volume.
`;

// ---------- helpers ----------
const keys = Object.keys(schema);
const isNum = (x) => typeof x === 'number' && Number.isFinite(x);
const clamp = (x, lo, hi) => Math.min(hi === undefined ? Infinity : hi, Math.max(lo === undefined ? -Infinity : lo, x));
const cloneDef = (d) => (Array.isArray(d) ? d.slice() : d);

function checkVec3(raw, spec) {
  const a = Array.isArray(raw) ? raw : raw && typeof raw === 'object' ? [raw.x, raw.y, raw.z] : null;
  if (!a || a.length !== 3 || !a.every(isNum)) return null;
  const out = a.map((c) => clamp(c, spec.min, spec.max));
  if (spec.nonZero && out.every((c) => c === 0)) return null;
  return out;
}

export function validate(params = {}) {
  const src = params && typeof params === 'object' ? params : {};
  const errors = [];
  const out = {};
  for (const k of keys) {
    const spec = schema[k];
    const raw = src[k];
    let val;
    if (raw !== undefined) {
      switch (spec.type) {
        case 'number': if (isNum(raw)) val = clamp(raw, spec.min, spec.max); break;
        case 'integer': if (isNum(raw)) val = clamp(Math.round(raw), spec.min, spec.max); break;
        case 'boolean': if (typeof raw === 'boolean') val = raw; break;
        case 'string': if (typeof raw === 'string') val = raw; break;
        case 'enum': if (spec.values.includes(raw)) val = raw; break;
        case 'color': if (typeof raw === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw)) val = raw.toLowerCase(); break;
        case 'vec3': { const v = checkVec3(raw, spec); if (v) val = v; break; }
        default: break;
      }
      if (val === undefined) errors.push(`${k}: invalid ${spec.type} value, using default`);
    }
    out[k] = val === undefined ? cloneDef(spec.default) : val;
  }
  return { ok: errors.length === 0, errors, params: out };
}

const TAU = Math.PI * 2;
const norm = (d) => {
  const l = Math.hypot(d[0], d[1], d[2]) || 1;
  return [d[0] / l, d[1] / l, d[2] / l];
};
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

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

// Half-extent of the volume projected on unit direction d.
function support(v, d) {
  if (v.shape === 'cylinder') return Math.abs(d[1]) * v.height * 0.5 + Math.hypot(d[0], d[2]) * v.radius;
  return Math.abs(d[0]) * v.size[0] * 0.5 + Math.abs(d[1]) * v.size[1] * 0.5 + Math.abs(d[2]) * v.size[2] * 0.5;
}

function inside(v, l) {
  if (v.shape === 'cylinder') return Math.hypot(l[0], l[2]) <= v.radius && Math.abs(l[1]) <= v.height * 0.5;
  return Math.abs(l[0]) <= v.size[0] * 0.5 && Math.abs(l[1]) <= v.size[1] * 0.5 && Math.abs(l[2]) <= v.size[2] * 0.5;
}

function falloffAt(v, l, d) {
  const s = support(v, d);
  const t = clamp((dot(l, d) + s) / (2 * s), 0, 1);
  if (v.falloff === 'linear') return 1 - t;
  if (v.falloff === 'quadratic') return (1 - t) * (1 - t);
  return 1;
}

const gustPhase = (seed) => (((seed * 0.6180339887) % 1) + 1) % 1 * TAU;
function gustAt(v, t) {
  const w = TAU * v.gustFrequency * t;
  const p = gustPhase(v.gustSeed);
  return Math.max(0, 1 + v.gustAmplitude * (0.7 * Math.sin(w + p) + 0.3 * Math.sin(2.3 * w + 1.7 * p)));
}

function randomLocal(v, rnd) {
  if (v.shape === 'cylinder') {
    const a = rnd() * TAU;
    const r = v.radius * Math.sqrt(rnd());
    return [Math.cos(a) * r, (rnd() - 0.5) * v.height, Math.sin(a) * r];
  }
  return [(rnd() - 0.5) * v.size[0], (rnd() - 0.5) * v.size[1], (rnd() - 0.5) * v.size[2]];
}

// ---------- Three.js target ----------
export function buildThree(THREE, params = {}) {
  const v = validate(params).params;
  const d = norm(v.direction);
  const g = new THREE.Group();
  g.name = 'WindTunnelUpdraft';

  const volGeo = v.shape === 'box'
    ? new THREE.BoxGeometry(v.size[0], v.size[1], v.size[2])
    : new THREE.CylinderGeometry(v.radius, v.radius, v.height, 24);
  const shell = new THREE.Mesh(volGeo, new THREE.MeshStandardMaterial({ color: v.color, transparent: true, opacity: 0.12 }));
  shell.name = 'VolumeShell';
  g.add(shell);

  const rnd = mulberry32(v.gustSeed);
  const streakGeo = new THREE.BoxGeometry(0.03, 0.03, v.streakLength);
  const streakMat = new THREE.MeshStandardMaterial({ color: v.color, emissive: v.color, transparent: true, opacity: 0.8 });
  const pts = [];
  const meshes = [];
  for (let i = 0; i < v.particleCount; i++) {
    const m = new THREE.Mesh(streakGeo, streakMat);
    m.name = `Streak${i}`;
    if (THREE.Quaternion && m.quaternion && typeof m.quaternion.setFromUnitVectors === 'function') {
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(d[0], d[1], d[2]));
    }
    const p = randomLocal(v, rnd);
    m.position.set(p[0], p[1], p[2]);
    pts.push(p);
    meshes.push(m);
    g.add(m);
  }

  const st = { time: 0, gust: gustAt(v, 0), affected: 0 };
  const localOf = (wp) => {
    const gp = g.position || { x: 0, y: 0, z: 0 };
    return [wp.x - gp.x, wp.y - gp.y, wp.z - gp.z];
  };
  // Acceleration vector at a world position, or null when outside the volume.
  const forceAt = (wp, gust = st.gust) => {
    const l = localOf(wp);
    if (!inside(v, l)) return null;
    const k = v.strength * falloffAt(v, l, d) * gust;
    return [d[0] * k, d[1] * k, d[2] * k];
  };

  g.userData.wishgraph = { id: meta.id, params: v };
  g.userData.state = st;
  g.userData.forceAt = forceAt;
  g.userData.update = (dt, ctx) => {
    const step = isNum(dt) && dt > 0 ? dt : 0;
    st.time += step;
    st.gust = gustAt(v, st.time);
    st.affected = 0;
    if (!v.enabled) return 0;
    const bodies = ctx && Array.isArray(ctx.bodies) ? ctx.bodies : [];
    for (const b of bodies) {
      if (!b || !b.position || !b.velocity) continue;
      const f = forceAt(b.position);
      if (!f) continue;
      b.velocity.x += f[0] * step;
      b.velocity.y += f[1] * step;
      b.velocity.z += f[2] * step;
      st.affected++;
    }
    const s = support(v, d);
    const adv = v.streakSpeed * st.gust * step;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      p[0] += d[0] * adv; p[1] += d[1] * adv; p[2] += d[2] * adv;
      const over = dot(p, d) - s;
      if (over > 0) {
        const k = 2 * s * Math.ceil(over / (2 * s));
        p[0] -= d[0] * k; p[1] -= d[1] * k; p[2] -= d[2] * k;
      }
      meshes[i].position.set(p[0], p[1], p[2]);
      meshes[i].visible = inside(v, p);
    }
    return st.affected;
  };
  return g;
}

// ---------- Godot target ----------
const f = (n) => (Number.isInteger(n) ? n.toFixed(1) : String(n));
const vec3 = (a) => `Vector3(${a.map(f).join(', ')})`;
const snake = (s) => s.replace(/[A-Z]/g, (c) => '_' + c.toLowerCase());
const tabify = (s) => s.split('\n').map((l) => l.replace(/^( {2})+/, (m) => '\t'.repeat(m.length / 2))).join('\n');
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => f(Number(c.toFixed(4))));

export function emitGodot(params = {}) {
  const v = validate(params).params;
  const gdExport = (k) => {
    const s = schema[k];
    const val = v[k];
    const n = snake(k);
    if (s.type === 'boolean') return `@export var ${n}: bool = ${val}`;
    if (s.type === 'enum') return `@export_enum(${s.values.map((x) => `"${x}"`).join(', ')}) var ${n}: String = "${val}"`;
    if (s.type === 'vec3') return `@export var ${n}: Vector3 = ${vec3(val)}`;
    if (s.type === 'integer') return `@export var ${n}: int = ${val}`;
    if (s.type === 'color') return `@export var ${n}: Color = Color("${val}")`;
    return `@export var ${n}: float = ${f(val)}`;
  };

  const gd = tabify(`# SPDX-License-Identifier: Apache-2.0
# WishGraph v2 wind_tunnel_updraft (Godot 4.4.1)
extends Area3D

${keys.map(gdExport).join('\n')}

var _time: float = 0.0
var _phase: float = 0.0
var _streaks: Array[Vector3] = []
@onready var _multi: MultiMeshInstance3D = $Streaks

func _ready() -> void:
  _phase = fposmod(float(gust_seed) * 0.6180339887, 1.0) * TAU
  var rng := RandomNumberGenerator.new()
  rng.seed = gust_seed
  for i in particle_count:
    _streaks.append(_random_local(rng))

func _dir() -> Vector3:
  return direction.normalized() if direction.length() > 0.0 else Vector3.UP

func _support(d: Vector3) -> float:
  if shape == "cylinder":
    return absf(d.y) * height * 0.5 + Vector2(d.x, d.z).length() * radius
  var h := size * 0.5
  return absf(d.x) * h.x + absf(d.y) * h.y + absf(d.z) * h.z

func _inside(l: Vector3) -> bool:
  if shape == "cylinder":
    return Vector2(l.x, l.z).length() <= radius and absf(l.y) <= height * 0.5
  var h := size * 0.5
  return absf(l.x) <= h.x and absf(l.y) <= h.y and absf(l.z) <= h.z

func _falloff(l: Vector3, d: Vector3) -> float:
  var s := _support(d)
  var t := clampf((l.dot(d) + s) / (2.0 * s), 0.0, 1.0)
  match falloff:
    "linear":
      return 1.0 - t
    "quadratic":
      return (1.0 - t) * (1.0 - t)
  return 1.0

func _gust() -> float:
  var w := TAU * gust_frequency * _time
  return maxf(0.0, 1.0 + gust_amplitude * (0.7 * sin(w + _phase) + 0.3 * sin(2.3 * w + 1.7 * _phase)))

func _random_local(rng: RandomNumberGenerator) -> Vector3:
  if shape == "cylinder":
    var a := rng.randf() * TAU
    var r := radius * sqrt(rng.randf())
    return Vector3(cos(a) * r, (rng.randf() - 0.5) * height, sin(a) * r)
  return Vector3((rng.randf() - 0.5) * size.x, (rng.randf() - 0.5) * size.y, (rng.randf() - 0.5) * size.z)

func _physics_process(delta: float) -> void:
  if not enabled:
    return
  _time += delta
  var d := _dir()
  var g := _gust()
  for body in get_overlapping_bodies():
    if body is RigidBody3D:
      var l := to_local(body.global_position)
      if _inside(l):
        body.apply_central_force(d * strength * _falloff(l, d) * g * body.mass)
  var s := _support(d)
  var orient := Basis(Quaternion(Vector3(0, 0, 1), d))
  for i in _streaks.size():
    var p := _streaks[i] + d * streak_speed * g * delta
    var over := p.dot(d) - s
    if over > 0.0:
      p -= d * 2.0 * s * ceilf(over / (2.0 * s))
    _streaks[i] = p
    var b := orient if _inside(p) else Basis.from_scale(Vector3.ZERO)
    _multi.multimesh.set_instance_transform(i, Transform3D(b, p))
`);

  const col = rgb(v.color);
  const shapeRes = v.shape === 'box'
    ? `[sub_resource type="BoxShape3D" id="Shape_vol"]\nsize = ${vec3(v.size)}`
    : `[sub_resource type="CylinderShape3D" id="Shape_vol"]\nradius = ${f(v.radius)}\nheight = ${f(v.height)}`;
  const meshRes = v.shape === 'box'
    ? `[sub_resource type="BoxMesh" id="Mesh_vol"]\nmaterial = SubResource("Mat_vol")\nsize = ${vec3(v.size)}`
    : `[sub_resource type="CylinderMesh" id="Mesh_vol"]\nmaterial = SubResource("Mat_vol")\ntop_radius = ${f(v.radius)}\nbottom_radius = ${f(v.radius)}\nheight = ${f(v.height)}`;
  const exportsTscn = keys.map((k) => {
    const s = schema[k];
    const val = v[k];
    let lit;
    if (s.type === 'vec3') lit = vec3(val);
    else if (s.type === 'color') lit = `Color(${col.join(', ')}, 1)`;
    else if (s.type === 'enum' || s.type === 'string') lit = `"${val}"`;
    else if (s.type === 'number') lit = f(val);
    else lit = String(val);
    return `${snake(k)} = ${lit}`;
  }).join('\n');

  const tscn = `[gd_scene load_steps=8 format=3]

[ext_resource type="Script" path="res://wind_tunnel_updraft.gd" id="1_wtu"]

${shapeRes}

[sub_resource type="StandardMaterial3D" id="Mat_vol"]
transparency = 1
shading_mode = 0
albedo_color = Color(${col.join(', ')}, 0.12)

${meshRes}

[sub_resource type="StandardMaterial3D" id="Mat_streak"]
transparency = 1
shading_mode = 0
albedo_color = Color(${col.join(', ')}, 0.8)

[sub_resource type="BoxMesh" id="Mesh_streak"]
material = SubResource("Mat_streak")
size = Vector3(0.03, 0.03, ${f(v.streakLength)})

[sub_resource type="MultiMesh" id="MultiMesh_streaks"]
transform_format = 1
instance_count = ${v.particleCount}
mesh = SubResource("Mesh_streak")

[node name="WindTunnelUpdraft" type="Area3D"]
script = ExtResource("1_wtu")
${exportsTscn}

[node name="CollisionShape3D" type="CollisionShape3D" parent="."]
shape = SubResource("Shape_vol")

[node name="VolumeShell" type="MeshInstance3D" parent="."]
mesh = SubResource("Mesh_vol")

[node name="Streaks" type="MultiMeshInstance3D" parent="."]
multimesh = SubResource("MultiMesh_streaks")
`;
  return { tscn, gd };
}

export default { meta, schema, autodoc, validate, buildThree, emitGodot };
