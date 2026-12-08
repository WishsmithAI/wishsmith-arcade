// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// WishGraph v2 primitive: countdown_race_ring
// A sequence of gate rings the player must pass in order before a countdown expires.

export const meta = {
  id: 'countdown_race_ring',
  version: '2.0.0',
  title: 'Countdown Race Ring',
  tags: ['race', 'timer', 'gates', 'checkpoint', 'arcade'],
};

export const schema = {
  gateCount: { type: 'integer', default: 5, min: 1, max: 24, doc: 'Number of gate rings in the course.' },
  ringRadius: { type: 'number', default: 2.5, min: 0.5, max: 20, doc: 'Inner pass radius of each ring (world units).' },
  gateSpacing: { type: 'number', default: 12, min: 2, max: 200, doc: 'Distance between consecutive gates along -Z.' },
  startTime: { type: 'number', default: 30, min: 1, max: 600, doc: 'Initial countdown in seconds.' },
  timeBonus: { type: 'number', default: 4, min: 0, max: 60, doc: 'Seconds added to the clock for each gate passed.' },
  passDepth: { type: 'number', default: 1, min: 0.1, max: 10, doc: 'Half-thickness of the pass volume along Z.' },
  layout: { type: 'enum', default: 'slalom', values: ['straight', 'slalom', 'spiral'], doc: 'Lateral arrangement of the gates.' },
  lateralAmplitude: { type: 'number', default: 4, min: 0, max: 50, doc: 'Lateral swing of slalom/spiral layouts.' },
  jitter: { type: 'number', default: 0.5, min: 0, max: 10, doc: 'Seeded random offset applied to each gate (X/Y).' },
  seed: { type: 'integer', default: 1337, min: 0, max: 2147483647, doc: 'Seed for the deterministic PRNG.' },
  origin: { type: 'vec3', default: [0, 3, 0], doc: 'Course start position [x, y, z]; gates extend toward -Z.' },
  autoStart: { type: 'boolean', default: true, doc: 'Start counting down on the first update/physics tick.' },
  pendingColor: { type: 'color', default: '#4477ff', doc: 'Color of gates not yet reached.' },
  activeColor: { type: 'color', default: '#ffcc22', doc: 'Color of the next gate to pass.' },
  passedColor: { type: 'color', default: '#33dd66', doc: 'Color of gates already passed.' },
};

export const autodoc = `# countdown_race_ring

A sequence of gate rings the player must pass **in order** before a countdown
reaches zero. Tracks the next-gate index, adds a time bonus per gate, and
raises \`gate\`, \`success\` and \`fail\` events.

## Parameters
${Object.entries(schema).map(([k, s]) => `- \`${k}\` (${s.type}, default \`${JSON.stringify(s.default)}\`${s.min !== undefined ? `, ${s.min}..${s.max}` : ''}${s.values ? `, one of ${s.values.join('|')}` : ''}): ${s.doc}`).join('\n')}

## Behavior
- Status flows idle -> running -> success | failed.
- Each tick: \`timeLeft -= dt\`; at 0 the race fails. Otherwise, if the player is
  inside the next gate's pass volume (radial distance <= ringRadius and |dz| <= passDepth)
  the gate counts, \`timeBonus\` seconds are added and nextIndex advances.
- Passing the final gate emits \`success\`. Gates out of order never count.

## Web (Three.js)
\`const g = mod.buildThree(THREE, params); scene.add(g);\`
Each frame: \`g.userData.update(dt, { player: { position: {x,y,z} }, onEvent: e => {} })\`.
Also exposes \`userData.state\`, \`userData.events\`, \`userData.start()\`, \`userData.reset()\`.

## Godot 4.4.1
\`const { tscn, gd } = mod.emitGodot(params);\` Save as \`countdown_race_ring.tscn\` and
\`countdown_race_ring.gd\` in the same res:// folder. Set \`player_path\` to the player node.
Signals: \`gate_passed(index, time_left)\`, \`race_succeeded(time_left)\`, \`race_failed(gates_passed)\`.
`;

export function validate(params = {}) {
  const src = params !== null && typeof params === 'object' && !Array.isArray(params) ? params : {};
  const errors = [];
  if (src !== params) errors.push('params must be an object; defaults used');
  const out = {};
  for (const [key, s] of Object.entries(schema)) {
    let v = src[key];
    const def = Array.isArray(s.default) ? s.default.slice() : s.default;
    if (v === undefined) { out[key] = def; continue; }
    switch (s.type) {
      case 'number':
      case 'integer': {
        const n = typeof v === 'number' ? v : (typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN);
        if (!Number.isFinite(n)) { errors.push(`${key}: expected ${s.type}`); v = def; break; }
        let r = s.type === 'integer' ? Math.round(n) : n;
        const c = Math.min(s.max, Math.max(s.min, r));
        if (c !== r) errors.push(`${key}: clamped to ${c}`);
        v = c; break;
      }
      case 'boolean':
        if (typeof v !== 'boolean') { errors.push(`${key}: expected boolean`); v = def; }
        break;
      case 'enum':
        if (!s.values.includes(v)) { errors.push(`${key}: expected one of ${s.values.join('|')}`); v = def; }
        break;
      case 'color':
        if (typeof v !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(v)) { errors.push(`${key}: expected #rrggbb`); v = def; }
        else v = v.toLowerCase();
        break;
      case 'vec3':
        if (!Array.isArray(v) || v.length !== 3 || !v.every((n) => typeof n === 'number' && Number.isFinite(n))) {
          errors.push(`${key}: expected [x,y,z]`); v = def;
        } else v = v.slice();
        break;
      default: break;
    }
    out[key] = v;
  }
  return { ok: errors.length === 0, errors, params: out };
}

// Seeded PRNG (mulberry32)
function prng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const r4 = (n) => Math.round(n * 10000) / 10000;

// Gate centers relative to the group origin. Shared by both targets.
function gateLayout(p) {
  const rnd = prng(p.seed);
  const [ox, oy, oz] = p.origin;
  const gates = [];
  for (let i = 0; i < p.gateCount; i++) {
    let x = ox, y = oy;
    if (p.layout === 'slalom') x += (i % 2 === 0 ? -1 : 1) * p.lateralAmplitude;
    else if (p.layout === 'spiral') {
      const ang = i * 0.9;
      x += Math.cos(ang) * p.lateralAmplitude;
      y += Math.sin(ang) * p.lateralAmplitude * 0.5;
    }
    x += (rnd() - 0.5) * 2 * p.jitter;
    y += (rnd() - 0.5) * 2 * p.jitter;
    gates.push([r4(x), r4(y), r4(oz - (i + 1) * p.gateSpacing)]);
  }
  return gates;
}

const hexInt = (c) => parseInt(c.slice(1), 16);

export function buildThree(THREE, params = {}) {
  const p = validate(params).params;
  const gates = gateLayout(p);
  const group = new THREE.Group();
  group.name = 'countdown_race_ring';
  const tube = p.ringRadius * 0.08;
  const ringGeo = new THREE.TorusGeometry(p.ringRadius, tube, 12, 32);
  const mk = (c) => new THREE.MeshStandardMaterial({ color: hexInt(c), emissive: hexInt(c), emissiveIntensity: 0.35 });
  const mats = { pending: mk(p.pendingColor), active: mk(p.activeColor), passed: mk(p.passedColor) };

  const gateGroup = new THREE.Group();
  gateGroup.name = 'Gates';
  const rings = gates.map((g, i) => {
    const ring = new THREE.Mesh(ringGeo, mats.pending);
    ring.name = `Gate${i}`;
    ring.position.set(g[0], g[1], g[2]);
    gateGroup.add(ring);
    return ring;
  });
  group.add(gateGroup);

  const pad = new THREE.Mesh(new THREE.CylinderGeometry(p.ringRadius, p.ringRadius, 0.2, 24), mats.pending);
  pad.name = 'StartPad';
  pad.position.set(p.origin[0], p.origin[1] - 1, p.origin[2]);
  group.add(pad);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(4, 0.3, 0.3), mats.passed);
  bar.name = 'TimerBar';
  bar.position.set(p.origin[0], p.origin[1] + p.ringRadius + 1, p.origin[2]);
  group.add(bar);

  const state = { status: 'idle', nextIndex: 0, timeLeft: p.startTime, gatesPassed: 0, elapsed: 0 };
  const events = [];

  function emit(type, ctx, extra = {}) {
    const e = { type, nextIndex: state.nextIndex, timeLeft: state.timeLeft, elapsed: state.elapsed, ...extra };
    events.push(e);
    if (ctx && typeof ctx.onEvent === 'function') ctx.onEvent(e);
  }

  function refresh() {
    rings.forEach((ring, i) => {
      ring.material = i < state.nextIndex ? mats.passed : i === state.nextIndex && state.status !== 'failed' ? mats.active : mats.pending;
    });
    bar.scale.x = Math.max(0.001, Math.min(1, state.timeLeft / p.startTime));
  }

  function start() { if (state.status === 'idle') { state.status = 'running'; refresh(); } }
  function reset() {
    Object.assign(state, { status: 'idle', nextIndex: 0, timeLeft: p.startTime, gatesPassed: 0, elapsed: 0 });
    events.length = 0;
    refresh();
  }

  function update(dt, ctx = {}) {
    const step = Number.isFinite(dt) && dt > 0 ? dt : 0;
    if (state.status === 'idle' && (p.autoStart || ctx.start === true)) start();
    if (state.status !== 'running') return state;
    state.elapsed += step;
    state.timeLeft -= step;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      state.status = 'failed';
      emit('fail', ctx, { gatesPassed: state.gatesPassed });
      refresh();
      return state;
    }
    const pl = (ctx.player && ctx.player.position) || ctx.playerPosition;
    const g = gates[state.nextIndex];
    if (pl && g) {
      const dx = pl.x - (group.position ? group.position.x : 0) - g[0];
      const dy = pl.y - (group.position ? group.position.y : 0) - g[1];
      const dz = pl.z - (group.position ? group.position.z : 0) - g[2];
      if (Math.sqrt(dx * dx + dy * dy) <= p.ringRadius && Math.abs(dz) <= p.passDepth) {
        const idx = state.nextIndex;
        state.nextIndex += 1;
        state.gatesPassed += 1;
        state.timeLeft += p.timeBonus;
        emit('gate', ctx, { index: idx, bonus: p.timeBonus });
        if (state.nextIndex >= gates.length) {
          state.status = 'success';
          emit('success', ctx, { gatesPassed: state.gatesPassed });
        }
      }
    }
    refresh();
    return state;
  }

  refresh();
  group.userData.wishgraph = { id: meta.id, params: p };
  group.userData.state = state;
  group.userData.events = events;
  group.userData.gates = gates;
  group.userData.start = start;
  group.userData.reset = reset;
  group.userData.update = update;
  return group;
}

export function emitGodot(params = {}) {
  const p = validate(params).params;
  const gates = gateLayout(p);
  const fl = (n) => (Number.isInteger(n) ? n.toFixed(1) : String(r4(n)));
  const v3 = (a) => `Vector3(${a.map(fl).join(', ')})`;
  const col = (c) => `Color(${[1, 3, 5].map((i) => r4(parseInt(c.slice(i, i + 2), 16) / 255)).join(', ')}, 1)`;
  const tube = r4(p.ringRadius * 0.08);
  const layoutIdx = schema.layout.values.indexOf(p.layout);

  const gd = `# SPDX-License-Identifier: Apache-2.0
# WishGraph v2 countdown_race_ring (Godot 4.4.1)
extends Node3D

signal gate_passed(index: int, time_left: float)
signal race_succeeded(time_left: float)
signal race_failed(gates_passed: int)

enum Status { IDLE, RUNNING, SUCCESS, FAILED }

@export var gate_count: int = ${p.gateCount}
@export var ring_radius: float = ${fl(p.ringRadius)}
@export var gate_spacing: float = ${fl(p.gateSpacing)}
@export var start_time: float = ${fl(p.startTime)}
@export var time_bonus: float = ${fl(p.timeBonus)}
@export var pass_depth: float = ${fl(p.passDepth)}
@export var layout: int = ${layoutIdx} # 0 straight, 1 slalom, 2 spiral (baked into GATE_POSITIONS)
@export var lateral_amplitude: float = ${fl(p.lateralAmplitude)}
@export var jitter: float = ${fl(p.jitter)}
@export var seed_value: int = ${p.seed}
@export var origin: Vector3 = ${v3(p.origin)}
@export var auto_start: bool = ${p.autoStart}
@export var pending_color: Color = Color("${p.pendingColor}")
@export var active_color: Color = Color("${p.activeColor}")
@export var passed_color: Color = Color("${p.passedColor}")
@export var player_path: NodePath

const GATE_POSITIONS: Array[Vector3] = [${gates.map(v3).join(', ')}]

var status: Status = Status.IDLE
var next_index: int = 0
var time_left: float = 0.0
var gates_passed: int = 0
var _rings: Array[MeshInstance3D] = []
var _mat_pending: StandardMaterial3D
var _mat_active: StandardMaterial3D
var _mat_passed: StandardMaterial3D

func _make_mat(c: Color) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = c
	m.emission_enabled = true
	m.emission = c
	m.emission_energy_multiplier = 0.35
	return m

func _ready() -> void:
	time_left = start_time
	_mat_pending = _make_mat(pending_color)
	_mat_active = _make_mat(active_color)
	_mat_passed = _make_mat(passed_color)
	for gate in $Gates.get_children():
		_rings.append(gate.get_node("Ring") as MeshInstance3D)
	_refresh()
	if auto_start:
		start_race()

func start_race() -> void:
	if status == Status.IDLE:
		status = Status.RUNNING
		_refresh()

func reset_race() -> void:
	status = Status.IDLE
	next_index = 0
	gates_passed = 0
	time_left = start_time
	_refresh()

func _refresh() -> void:
	for i in _rings.size():
		var m: StandardMaterial3D = _mat_pending
		if i < next_index:
			m = _mat_passed
		elif i == next_index and status != Status.FAILED:
			m = _mat_active
		_rings[i].material_override = m
	var label := get_node_or_null("TimerLabel") as Label3D
	if label:
		label.text = "%.1f" % time_left

func _physics_process(delta: float) -> void:
	if status == Status.IDLE and auto_start:
		start_race()
	if status != Status.RUNNING:
		return
	time_left -= delta
	if time_left <= 0.0:
		time_left = 0.0
		status = Status.FAILED
		race_failed.emit(gates_passed)
		_refresh()
		return
	var player := get_node_or_null(player_path) as Node3D
	if player != null and next_index < GATE_POSITIONS.size():
		var d: Vector3 = player.global_position - to_global(GATE_POSITIONS[next_index])
		if Vector2(d.x, d.y).length() <= ring_radius and absf(d.z) <= pass_depth:
			var idx := next_index
			next_index += 1
			gates_passed += 1
			time_left += time_bonus
			gate_passed.emit(idx, time_left)
			if next_index >= GATE_POSITIONS.size():
				status = Status.SUCCESS
				race_succeeded.emit(time_left)
	_refresh()
`;

  const gateNodes = gates.map((g, i) => `[node name="Gate${i}" type="Area3D" parent="Gates"]
transform = Transform3D(1, 0, 0, 0, 0, -1, 0, 1, 0, ${g.map(fl).join(', ')})

[node name="Ring" type="MeshInstance3D" parent="Gates/Gate${i}"]
mesh = SubResource("TorusMesh_ring")

[node name="Pass" type="CollisionShape3D" parent="Gates/Gate${i}"]
shape = SubResource("CylinderShape3D_pass")
`).join('\n');

  const tscn = `[gd_scene load_steps=4 format=3]

[ext_resource type="Script" path="res://countdown_race_ring.gd" id="1_script"]

[sub_resource type="TorusMesh" id="TorusMesh_ring"]
inner_radius = ${fl(r4(p.ringRadius - tube))}
outer_radius = ${fl(r4(p.ringRadius + tube))}

[sub_resource type="CylinderShape3D" id="CylinderShape3D_pass"]
height = ${fl(r4(p.passDepth * 2))}
radius = ${fl(p.ringRadius)}

[node name="CountdownRaceRing" type="Node3D"]
script = ExtResource("1_script")
gate_count = ${p.gateCount}
ring_radius = ${fl(p.ringRadius)}
gate_spacing = ${fl(p.gateSpacing)}
start_time = ${fl(p.startTime)}
time_bonus = ${fl(p.timeBonus)}
pass_depth = ${fl(p.passDepth)}
layout = ${layoutIdx}
lateral_amplitude = ${fl(p.lateralAmplitude)}
jitter = ${fl(p.jitter)}
seed_value = ${p.seed}
origin = ${v3(p.origin)}
auto_start = ${p.autoStart}
pending_color = ${col(p.pendingColor)}
active_color = ${col(p.activeColor)}
passed_color = ${col(p.passedColor)}

[node name="Gates" type="Node3D" parent="."]

${gateNodes}
[node name="TimerLabel" type="Label3D" parent="."]
transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, ${fl(p.origin[0])}, ${fl(r4(p.origin[1] + p.ringRadius + 1))}, ${fl(p.origin[2])})
text = "${fl(p.startTime)}"
`;
  return { tscn, gd };
}

export default { meta, schema, autodoc, validate, buildThree, emitGodot };
