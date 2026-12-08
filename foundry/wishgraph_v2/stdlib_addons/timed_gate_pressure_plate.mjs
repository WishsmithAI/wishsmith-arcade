// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// WishGraph v2 primitive: timed_gate_pressure_plate
// A pressure plate that opens a sliding gate for a set time (or while held).

export const meta = {
  id: 'timed_gate_pressure_plate',
  version: '2.0.0',
  title: 'Timed Gate Pressure Plate',
  tags: ['puzzle', 'trigger', 'door', 'gate', 'pressure-plate', 'animation'],
};

export const schema = {
  mode: { type: 'enum', default: 'timed', values: ['timed', 'hold'], doc: 'timed: gate stays open for openDuration after a step; hold: gate is open only while the plate is occupied.' },
  openDuration: { type: 'number', default: 5, min: 0.1, max: 600, doc: 'Seconds the gate stays open after being triggered (timed mode).' },
  refreshWhileHeld: { type: 'boolean', default: true, doc: 'Timed mode: keep resetting the countdown while the plate stays occupied.' },
  slideAxis: { type: 'enum', default: 'up', values: ['up', 'left', 'right'], doc: 'Direction the gate slides when opening.' },
  slideDistance: { type: 'number', default: 2.4, min: 0.1, max: 50, doc: 'Distance in meters the gate travels when fully open.' },
  slideSpeed: { type: 'number', default: 2, min: 0.05, max: 100, doc: 'Gate travel speed in meters per second.' },
  pressDepth: { type: 'number', default: 0.08, min: 0, max: 1, doc: 'How far the plate sinks when pressed, in meters.' },
  plateSize: { type: 'vec3', default: [1.2, 0.12, 1.2], min: 0.05, max: 20, doc: 'Plate width, height, depth in meters.' },
  gateWidth: { type: 'number', default: 2, min: 0.2, max: 20, doc: 'Gate panel width in meters.' },
  gateHeight: { type: 'number', default: 2.5, min: 0.2, max: 20, doc: 'Gate panel height in meters.' },
  gateThickness: { type: 'number', default: 0.2, min: 0.02, max: 5, doc: 'Gate panel thickness in meters.' },
  gateDistance: { type: 'number', default: 3, min: 0.5, max: 100, doc: 'Distance from the plate to the gate along -Z, in meters.' },
  plateColor: { type: 'color', default: '#c9a227', doc: 'Plate color as #rrggbb.' },
  gateColor: { type: 'color', default: '#4a5568', doc: 'Gate color as #rrggbb.' },
};

function buildAutodoc() {
  const rows = Object.entries(schema).map(([k, s]) => {
    const range = s.values ? s.values.join(' | ')
      : (s.min !== undefined ? `${s.min}..${s.max}` : '-');
    return `| \`${k}\` | ${s.type} | \`${JSON.stringify(s.default)}\` | ${range} | ${s.doc} |`;
  });
  return [
    '# timed_gate_pressure_plate',
    '',
    'A pressure plate that opens a sliding gate. In `timed` mode the gate opens when the plate is',
    'stepped on and stays open for `openDuration` seconds. In `hold` mode it is open only while the',
    'plate is occupied. The gate slides smoothly at `slideSpeed` and the plate sinks by `pressDepth`.',
    '',
    '## Parameters',
    '',
    '| name | type | default | range/values | description |',
    '|------|------|---------|--------------|-------------|',
    ...rows,
    '',
    '## Usage: Web (Three.js)',
    '',
    '```js',
    "import mod from './timed_gate_pressure_plate.mjs';",
    'const group = mod.buildThree(THREE, { mode: "hold", slideAxis: "left" });',
    'scene.add(group);',
    '// each frame: ctx.pressed (boolean) or ctx.occupants ([{x,y,z}] world positions)',
    'group.userData.update(dt, { pressed: playerOnPlate });',
    '```',
    '',
    '## Usage: Godot 4.4.1',
    '',
    '```js',
    'const { tscn, gd } = mod.emitGodot({ openDuration: 8 });',
    '// save tscn as timed_gate_pressure_plate.tscn and gd as timed_gate_pressure_plate.gd (same folder)',
    '```',
    '',
    'The scene uses Area3D (plate trigger), AnimatableBody3D (sliding gate) and StaticBody3D (frame).',
    'Any PhysicsBody3D entering the Area3D presses the plate. Geometry and colors are baked into the',
    'scene; behavior params are exported on the root script.',
    '',
  ].join('\n');
}

export const autodoc = buildAutodoc();

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const clone = (v) => (Array.isArray(v) ? v.slice() : v);

export function validate(params = {}) {
  const errors = [];
  let src = params;
  if (src === null || typeof src !== 'object' || Array.isArray(src)) {
    errors.push('params must be an object; using defaults');
    src = {};
  }
  const out = {};
  for (const [key, spec] of Object.entries(schema)) {
    const v = src[key];
    const lo = spec.min === undefined ? -Infinity : spec.min;
    const hi = spec.max === undefined ? Infinity : spec.max;
    let val = clone(spec.default);
    if (v !== undefined) {
      if (spec.type === 'number' || spec.type === 'integer') {
        if (isNum(v)) val = clamp(spec.type === 'integer' ? Math.round(v) : v, lo, hi);
        else errors.push(`${key}: expected finite number`);
      } else if (spec.type === 'boolean') {
        if (typeof v === 'boolean') val = v;
        else errors.push(`${key}: expected boolean`);
      } else if (spec.type === 'vec3') {
        if (Array.isArray(v) && v.length === 3 && v.every(isNum)) val = v.map((c) => clamp(c, lo, hi));
        else errors.push(`${key}: expected [x, y, z] of finite numbers`);
      } else if (spec.type === 'color') {
        if (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v)) val = v.toLowerCase();
        else errors.push(`${key}: expected #rrggbb color`);
      } else if (spec.type === 'enum') {
        if (spec.values.includes(v)) val = v;
        else errors.push(`${key}: expected one of ${spec.values.join(', ')}`);
      } else if (spec.type === 'string') {
        if (typeof v === 'string') val = v;
        else errors.push(`${key}: expected string`);
      }
    }
    out[key] = val;
  }
  return { ok: errors.length === 0, errors, params: out };
}

const AXES = { up: [0, 1, 0], left: [-1, 0, 0], right: [1, 0, 0] };
const PLATE_SINK_RATE = 8; // press animation fraction per second

export function buildThree(THREE, params = {}) {
  const p = validate(params).params;
  const [sx, sy, sz] = p.plateSize;
  const group = new THREE.Group();
  group.name = meta.id;

  const mk = (name, w, h, d, color, x, y, z) => {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color: parseInt(color.slice(1), 16) }),
    );
    mesh.name = name;
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  };

  const plateBaseY = sy / 2;
  const gateBase = { x: 0, y: p.gateHeight / 2, z: -p.gateDistance };
  const plate = mk('Plate', sx, sy, sz, p.plateColor, 0, plateBaseY, 0);
  const gate = mk('Gate', p.gateWidth, p.gateHeight, p.gateThickness, p.gateColor, gateBase.x, gateBase.y, gateBase.z);
  const postH = p.gateHeight + 0.2;
  const postX = p.gateWidth / 2 + 0.15;
  mk('PostLeft', 0.3, postH, p.gateThickness + 0.1, '#2d3748', -postX, postH / 2, gateBase.z);
  mk('PostRight', 0.3, postH, p.gateThickness + 0.1, '#2d3748', postX, postH / 2, gateBase.z);

  const dir = AXES[p.slideAxis];
  const state = { pressed: false, timer: 0, open: 0, press: 0 };

  const isPressed = (ctx) => {
    if (typeof ctx.pressed === 'boolean') return ctx.pressed;
    if (!Array.isArray(ctx.occupants)) return false;
    const gx = group.position ? group.position.x || 0 : 0;
    const gz = group.position ? group.position.z || 0 : 0;
    return ctx.occupants.some((o) => o && Math.abs(o.x - gx) <= sx / 2 && Math.abs(o.z - gz) <= sz / 2);
  };

  function update(dt, ctx = {}) {
    const step = isNum(dt) && dt > 0 ? Math.min(dt, 1) : 0;
    const pressed = isPressed(ctx || {});
    let target;
    if (p.mode === 'hold') {
      target = pressed;
    } else {
      if (pressed && (!state.pressed || p.refreshWhileHeld)) state.timer = p.openDuration;
      target = state.timer > 0;
      state.timer = Math.max(0, state.timer - step);
    }
    state.pressed = pressed;
    const rate = step * p.slideSpeed / p.slideDistance;
    const goal = target ? 1 : 0;
    state.open = state.open < goal ? Math.min(goal, state.open + rate) : Math.max(goal, state.open - rate);
    const pGoal = pressed ? 1 : 0;
    const pStep = step * PLATE_SINK_RATE;
    state.press = state.press < pGoal ? Math.min(pGoal, state.press + pStep) : Math.max(pGoal, state.press - pStep);
    const travel = p.slideDistance * state.open;
    gate.position.set(gateBase.x + dir[0] * travel, gateBase.y + dir[1] * travel, gateBase.z + dir[2] * travel);
    plate.position.set(0, plateBaseY - p.pressDepth * state.press, 0);
    return state;
  }

  group.userData.wishgraph = { id: meta.id, params: p };
  group.userData.state = state;
  group.userData.parts = { plate, gate };
  group.userData.update = update;
  return group;
}

const f = (n) => String(Number(Number(n).toFixed(4)));
const v3 = (x, y, z) => `Vector3(${f(x)}, ${f(y)}, ${f(z)})`;
const col = (hex) => {
  const c = [1, 3, 5].map((i) => f(parseInt(hex.slice(i, i + 2), 16) / 255));
  return `Color(${c.join(', ')}, 1)`;
};

function buildGd(p) {
  const d = AXES[p.slideAxis];
  const src = `# SPDX-License-Identifier: Apache-2.0
# WishGraph v2: timed_gate_pressure_plate (Godot 4.4.1)
extends Node3D

@export_enum("timed", "hold") var mode: String = "${p.mode}"
@export_range(0.1, 600.0, 0.1) var open_duration: float = ${f(p.openDuration)}
@export var refresh_while_held: bool = ${p.refreshWhileHeld}
@export var slide_direction: Vector3 = ${v3(d[0], d[1], d[2])}
@export_range(0.1, 50.0, 0.1) var slide_distance: float = ${f(p.slideDistance)}
@export_range(0.05, 100.0, 0.05) var slide_speed: float = ${f(p.slideSpeed)}
@export_range(0.0, 1.0, 0.01) var press_depth: float = ${f(p.pressDepth)}

const PLATE_SINK_RATE: float = ${PLATE_SINK_RATE}.0

@onready var _plate: Area3D = $Plate
@onready var _plate_mesh: MeshInstance3D = $Plate/PlateMesh
@onready var _gate: AnimatableBody3D = $Gate

var _bodies: int = 0
var _was_pressed: bool = false
var _timer: float = 0.0
var _open: float = 0.0
var _press: float = 0.0
var _gate_base: Vector3 = Vector3.ZERO
var _plate_base_y: float = 0.0


func _ready() -> void:
    _gate_base = _gate.position
    _plate_base_y = _plate_mesh.position.y
    _plate.body_entered.connect(_on_body_entered)
    _plate.body_exited.connect(_on_body_exited)


func _on_body_entered(_body: Node3D) -> void:
    _bodies += 1


func _on_body_exited(_body: Node3D) -> void:
    _bodies = maxi(0, _bodies - 1)


func is_open() -> bool:
    return _open >= 1.0


func _physics_process(delta: float) -> void:
    var pressed: bool = _bodies > 0
    var target_open: bool = false
    if mode == "hold":
        target_open = pressed
    else:
        if pressed and (not _was_pressed or refresh_while_held):
            _timer = open_duration
        target_open = _timer > 0.0
        _timer = maxf(0.0, _timer - delta)
    _was_pressed = pressed
    var goal: float = 1.0 if target_open else 0.0
    _open = move_toward(_open, goal, delta * slide_speed / maxf(slide_distance, 0.001))
    _press = move_toward(_press, 1.0 if pressed else 0.0, delta * PLATE_SINK_RATE)
    _gate.position = _gate_base + slide_direction.normalized() * slide_distance * _open
    _plate_mesh.position.y = _plate_base_y - press_depth * _press
`;
  return src.replace(/^( {4})+/gm, (m) => '\t'.repeat(m.length / 4));
}

export function emitGodot(params = {}) {
  const p = validate(params).params;
  const [sx, sy, sz] = p.plateSize;
  const postH = p.gateHeight + 0.2;
  const postX = p.gateWidth / 2 + 0.15;
  const postD = p.gateThickness + 0.1;
  const gz = -p.gateDistance;
  const T = [
    '[gd_scene load_steps=10 format=3]',
    '',
    '[ext_resource type="Script" path="res://timed_gate_pressure_plate.gd" id="1_script"]',
    '',
    '[sub_resource type="StandardMaterial3D" id="Mat_plate"]',
    `albedo_color = ${col(p.plateColor)}`,
    '',
    '[sub_resource type="StandardMaterial3D" id="Mat_gate"]',
    `albedo_color = ${col(p.gateColor)}`,
    '',
    '[sub_resource type="BoxMesh" id="BoxMesh_plate"]',
    'material = SubResource("Mat_plate")',
    `size = ${v3(sx, sy, sz)}`,
    '',
    '[sub_resource type="BoxShape3D" id="BoxShape_plate"]',
    `size = ${v3(sx, sy + 0.3, sz)}`,
    '',
    '[sub_resource type="BoxMesh" id="BoxMesh_gate"]',
    'material = SubResource("Mat_gate")',
    `size = ${v3(p.gateWidth, p.gateHeight, p.gateThickness)}`,
    '',
    '[sub_resource type="BoxShape3D" id="BoxShape_gate"]',
    `size = ${v3(p.gateWidth, p.gateHeight, p.gateThickness)}`,
    '',
    '[sub_resource type="BoxMesh" id="BoxMesh_post"]',
    `size = ${v3(0.3, postH, postD)}`,
    '',
    '[sub_resource type="BoxShape3D" id="BoxShape_post"]',
    `size = ${v3(0.3, postH, postD)}`,
    '',
    '[node name="TimedGatePressurePlate" type="Node3D"]',
    'script = ExtResource("1_script")',
    '',
    '[node name="Plate" type="Area3D" parent="."]',
    '',
    '[node name="PlateShape" type="CollisionShape3D" parent="Plate"]',
    `position = ${v3(0, (sy + 0.3) / 2, 0)}`,
    'shape = SubResource("BoxShape_plate")',
    '',
    '[node name="PlateMesh" type="MeshInstance3D" parent="Plate"]',
    `position = ${v3(0, sy / 2, 0)}`,
    'mesh = SubResource("BoxMesh_plate")',
    '',
    '[node name="Gate" type="AnimatableBody3D" parent="."]',
    `position = ${v3(0, p.gateHeight / 2, gz)}`,
    '',
    '[node name="GateShape" type="CollisionShape3D" parent="Gate"]',
    'shape = SubResource("BoxShape_gate")',
    '',
    '[node name="GateMesh" type="MeshInstance3D" parent="Gate"]',
    'mesh = SubResource("BoxMesh_gate")',
    '',
    '[node name="Frame" type="StaticBody3D" parent="."]',
    `position = ${v3(0, 0, gz)}`,
    '',
    '[node name="PostLeftShape" type="CollisionShape3D" parent="Frame"]',
    `position = ${v3(-postX, postH / 2, 0)}`,
    'shape = SubResource("BoxShape_post")',
    '',
    '[node name="PostLeftMesh" type="MeshInstance3D" parent="Frame"]',
    `position = ${v3(-postX, postH / 2, 0)}`,
    'mesh = SubResource("BoxMesh_post")',
    '',
    '[node name="PostRightShape" type="CollisionShape3D" parent="Frame"]',
    `position = ${v3(postX, postH / 2, 0)}`,
    'shape = SubResource("BoxShape_post")',
    '',
    '[node name="PostRightMesh" type="MeshInstance3D" parent="Frame"]',
    `position = ${v3(postX, postH / 2, 0)}`,
    'mesh = SubResource("BoxMesh_post")',
    '',
  ];
  return { tscn: T.join('\n'), gd: buildGd(p) };
}

export default { meta, schema, autodoc, validate, buildThree, emitGodot };
