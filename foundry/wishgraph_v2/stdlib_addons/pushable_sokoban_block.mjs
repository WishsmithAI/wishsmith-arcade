// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// WishGraph v2 stdlib primitive: pushable_sokoban_block
// Grid-snapped block pushed one cell at a time along cardinal axes, blocked by
// walls / other blocks / grid bounds, with a goal-cell detector and slide tween.

export const meta = {
  id: 'pushable_sokoban_block',
  version: '2.0.0',
  title: 'Pushable Sokoban Block',
  tags: ['puzzle', 'grid', 'sokoban', 'push', 'tween', 'goal', 'dual-target'],
};

export const schema = {
  gridSize: { type: 'number', default: 1, min: 0.25, max: 8, doc: 'World size of one grid cell.' },
  cols: { type: 'integer', default: 8, min: 2, max: 32, doc: 'Grid width in cells (x axis).' },
  rows: { type: 'integer', default: 8, min: 2, max: 32, doc: 'Grid depth in cells (z axis).' },
  startX: { type: 'integer', default: 2, min: 0, max: 31, doc: 'Start cell x (clamped to grid).' },
  startZ: { type: 'integer', default: 2, min: 0, max: 31, doc: 'Start cell z (clamped to grid).' },
  goalX: { type: 'integer', default: 5, min: 0, max: 31, doc: 'Goal cell x (clamped to grid).' },
  goalZ: { type: 'integer', default: 2, min: 0, max: 31, doc: 'Goal cell z (clamped to grid).' },
  walls: { type: 'string', default: '3:5,4:5', doc: 'Static wall cells as "x:z,x:z".' },
  otherBlocks: { type: 'string', default: '6:6', doc: 'Immovable other-block cells as "x:z,x:z".' },
  pushDuration: { type: 'number', default: 0.18, min: 0.01, max: 5, doc: 'Seconds for one slide tween.' },
  easing: { type: 'enum', default: 'smooth', values: ['linear', 'smooth', 'cubic'], doc: 'Slide easing curve.' },
  lockOnGoal: { type: 'boolean', default: false, doc: 'If true the block cannot be pushed once on the goal.' },
  useInput: { type: 'boolean', default: false, doc: 'Godot only: poll ui_left/right/up/down for pushes.' },
  blockColor: { type: 'color', default: '#c98a3c', doc: 'Pushable block color (#rrggbb).' },
  goalColor: { type: 'color', default: '#3cc97a', doc: 'Goal tile color (#rrggbb).' },
  wallColor: { type: 'color', default: '#555b66', doc: 'Wall / other-block color (#rrggbb).' },
};

export const autodoc = `# pushable_sokoban_block

A grid-snapped block that is pushed exactly one cell at a time along cardinal
axes (east=+x, west=-x, south=+z, north=-z). A push is refused when the target
cell is outside the grid, is a wall, is an other-block, or (optional) when the
block already rests on the goal and \`lockOnGoal\` is set. Accepted pushes play a
slide tween over \`pushDuration\` seconds; arriving on the goal cell raises the
goal detector.

## Parameters
${Object.entries(schema).map(([k, s]) => `- \`${k}\` (${s.type}, default \`${JSON.stringify(s.default)}\`): ${s.doc}`).join('\n')}

## Web (Three.js)
\`const g = buildThree(THREE, params)\` returns a Group. Call
\`g.userData.update(dt, { push: 'east', occupied: [[x, z]] })\`. \`push\` accepts a
direction name, \`[dx, dz]\` or \`{dx, dz}\`; \`occupied\` is an optional list of
extra blocked cells. Runtime state lives in \`g.userData.sokoban\`
(cell, moving, onGoal, pushes, blockedCount, goalCount).

## Godot 4.4.1
\`const { tscn, gd } = emitGodot(params)\`. Save \`tscn\` and \`gd\` side by side
as res://pushable_sokoban_block.tscn / .gd. Call \`push(Vector2i.RIGHT)\` or set
\`use_input\`. Signals: \`pushed(cell)\`, \`push_blocked(dir)\`, \`goal_reached(cell)\`.
`;

const INT_RE = /^-?\d+$/;
const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const DIRS = { east: [1, 0], west: [-1, 0], south: [0, 1], north: [0, -1] };

function parseCellList(text, cols, rows) {
  const cells = [];
  const bad = [];
  const seen = new Set();
  for (const raw of String(text).split(',')) {
    const tok = raw.trim();
    if (tok === '') continue;
    const parts = tok.split(':').map((s) => s.trim());
    if (parts.length !== 2 || !parts.every((s) => INT_RE.test(s))) { bad.push(tok); continue; }
    const x = Number(parts[0]);
    const z = Number(parts[1]);
    const key = x + ':' + z;
    if (x < 0 || z < 0 || x >= cols || z >= rows || seen.has(key)) continue;
    seen.add(key);
    cells.push([x, z]);
  }
  return { cells, bad };
}

function coerce(name, spec, v, errors) {
  if (v === undefined || v === null) return spec.default;
  const fail = (msg) => { errors.push(`${name}: ${msg}`); return spec.default; };
  switch (spec.type) {
    case 'number':
    case 'integer': {
      const n = typeof v === 'number' ? v : (typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN);
      if (!Number.isFinite(n)) return fail('expected a finite number');
      const r = spec.type === 'integer' ? Math.round(n) : n;
      return Math.min(spec.max, Math.max(spec.min, r));
    }
    case 'boolean': return typeof v === 'boolean' ? v : fail('expected boolean');
    case 'enum': return spec.values.includes(v) ? v : fail(`expected one of ${spec.values.join('|')}`);
    case 'color': return typeof v === 'string' && HEX_RE.test(v) ? v.toLowerCase() : fail('expected #rrggbb');
    case 'string': return typeof v === 'string' ? v : fail('expected string');
    default: return spec.default;
  }
}

export function validate(params = {}) {
  const errors = [];
  let input = params;
  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    errors.push('params: expected an object');
    input = {};
  }
  const p = {};
  for (const [name, spec] of Object.entries(schema)) p[name] = coerce(name, spec, input[name], errors);
  for (const k of ['startX', 'goalX']) p[k] = Math.min(p[k], p.cols - 1);
  for (const k of ['startZ', 'goalZ']) p[k] = Math.min(p[k], p.rows - 1);
  const w = parseCellList(p.walls, p.cols, p.rows);
  const o = parseCellList(p.otherBlocks, p.cols, p.rows);
  for (const t of w.bad) errors.push(`walls: malformed cell "${t}"`);
  for (const t of o.bad) errors.push(`otherBlocks: malformed cell "${t}"`);
  p.walls = w.cells.map((c) => c.join(':')).join(',');
  p.otherBlocks = o.cells.map((c) => c.join(':')).join(',');
  const solid = new Set([...w.cells, ...o.cells].map((c) => c.join(':')));
  if (solid.has(p.startX + ':' + p.startZ)) errors.push('start cell is inside a wall or other block');
  if (solid.has(p.goalX + ':' + p.goalZ)) errors.push('goal cell is inside a wall or other block');
  return { ok: errors.length === 0, errors, params: p };
}

export function parseDir(d) {
  let v = null;
  if (typeof d === 'string') v = DIRS[d.toLowerCase()] || null;
  else if (Array.isArray(d) && d.length === 2) v = [d[0], d[1]];
  else if (d && typeof d === 'object') v = [d.dx, d.dz];
  if (!v || !v.every(Number.isInteger) || Math.abs(v[0]) + Math.abs(v[1]) !== 1) return null;
  return v;
}

const EASE = {
  linear: (t) => t,
  smooth: (t) => t * t * (3 - 2 * t),
  cubic: (t) => 1 - Math.pow(1 - t, 3),
};

// Pure deterministic simulation shared by the Three.js builder (mirrors the emitted GDScript).
export function createSim(params = {}) {
  const p = validate(params).params;
  const wallCells = parseCellList(p.walls, p.cols, p.rows).cells;
  const otherCells = parseCellList(p.otherBlocks, p.cols, p.rows).cells;
  const solid = new Set([...wallCells, ...otherCells].map((c) => c.join(':')));
  const sim = {
    cell: { x: p.startX, z: p.startZ }, from: null, to: null, t: 0, moving: false,
    onGoal: p.startX === p.goalX && p.startZ === p.goalZ, pushes: 0, blockedCount: 0, goalCount: 0,
    wallCells, otherCells,
  };
  const isBlocked = (x, z, occupied) => x < 0 || z < 0 || x >= p.cols || z >= p.rows
    || solid.has(x + ':' + z)
    || occupied.some((o) => (Array.isArray(o) ? o[0] === x && o[1] === z : o && o.x === x && o.z === z));
  sim.tryPush = (dir, occupied = []) => {
    const d = parseDir(dir);
    if (!d || sim.moving) return false;
    const tx = sim.cell.x + d[0];
    const tz = sim.cell.z + d[1];
    if ((p.lockOnGoal && sim.onGoal) || isBlocked(tx, tz, Array.isArray(occupied) ? occupied : [])) {
      sim.blockedCount += 1;
      return false;
    }
    sim.from = { x: sim.cell.x, z: sim.cell.z };
    sim.to = { x: tx, z: tz };
    sim.t = 0; sim.moving = true; sim.pushes += 1;
    return true;
  };
  sim.step = (dt) => {
    if (!sim.moving) return;
    const d = Number.isFinite(dt) && dt > 0 ? dt : 0;
    sim.t = Math.min(1, sim.t + d / p.pushDuration);
    if (sim.t >= 1) {
      sim.cell = { x: sim.to.x, z: sim.to.z };
      sim.moving = false;
      sim.onGoal = sim.cell.x === p.goalX && sim.cell.z === p.goalZ;
      if (sim.onGoal) sim.goalCount += 1;
    }
  };
  sim.worldXZ = () => {
    if (!sim.moving) return [sim.cell.x * p.gridSize, sim.cell.z * p.gridSize];
    const e = EASE[p.easing](sim.t);
    return [
      (sim.from.x + (sim.to.x - sim.from.x) * e) * p.gridSize,
      (sim.from.z + (sim.to.z - sim.from.z) * e) * p.gridSize,
    ];
  };
  return sim;
}

const hexInt = (hex) => parseInt(hex.slice(1), 16);

export function buildThree(THREE, params = {}) {
  const p = validate(params).params;
  const g = p.gridSize;
  const s = g * 0.9;
  const sim = createSim(p);
  const group = new THREE.Group();
  group.name = 'PushableSokobanBlock';
  const addBox = (name, w, h, d, color, x, y, z) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: hexInt(color) }));
    mesh.name = name;
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  };
  addBox('GoalCell', s, 0.1, s, p.goalColor, p.goalX * g, 0.05, p.goalZ * g);
  sim.wallCells.forEach(([x, z]) => addBox(`Wall_${x}_${z}`, g, g, g, p.wallColor, x * g, g / 2, z * g));
  sim.otherCells.forEach(([x, z]) => addBox(`OtherBlock_${x}_${z}`, s, s, s, p.blockColor, x * g, s / 2, z * g));
  const block = addBox('Block', s, s, s, p.blockColor, p.startX * g, s / 2, p.startZ * g);

  group.userData.wishgraph = { id: meta.id, params: p };
  group.userData.sokoban = sim;
  group.userData.update = (dt, ctx = {}) => {
    const c = ctx || {};
    if (c.push !== undefined && c.push !== null) sim.tryPush(c.push, c.occupied);
    sim.step(dt);
    const [x, z] = sim.worldXZ();
    block.position.set(x, s / 2, z);
    block.userData.onGoal = sim.onGoal;
    return { cell: { ...sim.cell }, moving: sim.moving, onGoal: sim.onGoal, pushes: sim.pushes };
  };
  return group;
}

const fnum = (n) => String(Number(n.toFixed(4)));
const hexColor = (hex) => {
  const v = hexInt(hex);
  return `Color(${fnum(((v >> 16) & 255) / 255)}, ${fnum(((v >> 8) & 255) / 255)}, ${fnum((v & 255) / 255)}, 1)`;
};
const xform = (x, y, z) => `Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, ${fnum(x)}, ${fnum(y)}, ${fnum(z)})`;
const tabify = (src) => src.replace(/^( {4})+/gm, (m) => '\t'.repeat(m.length / 4));

function godotScript(p) {
  return tabify(`# SPDX-License-Identifier: Apache-2.0
# WishGraph v2 primitive: pushable_sokoban_block (generated, deterministic)
extends Node3D

signal pushed(cell: Vector2i)
signal push_blocked(dir: Vector2i)
signal goal_reached(cell: Vector2i)

@export var grid_size: float = ${fnum(p.gridSize)}
@export var cols: int = ${p.cols}
@export var rows: int = ${p.rows}
@export var start_cell: Vector2i = Vector2i(${p.startX}, ${p.startZ})
@export var goal_cell: Vector2i = Vector2i(${p.goalX}, ${p.goalZ})
@export var walls: String = "${p.walls}"
@export var other_blocks: String = "${p.otherBlocks}"
@export var push_duration: float = ${fnum(p.pushDuration)}
@export_enum("linear", "smooth", "cubic") var easing: String = "${p.easing}"
@export var lock_on_goal: bool = ${p.lockOnGoal}
@export var use_input: bool = ${p.useInput}

@onready var _block: AnimatableBody3D = $Block

var cell: Vector2i
var on_goal: bool = false
var pushes: int = 0
var _from: Vector2i
var _to: Vector2i
var _t: float = 0.0
var _moving: bool = false
var _solid: Dictionary = {}


func _ready() -> void:
    _solid.clear()
    for c in _parse_cells(walls):
        _solid[c] = true
    for c in _parse_cells(other_blocks):
        _solid[c] = true
    cell = start_cell
    on_goal = cell == goal_cell
    _block.position = _cell_to_pos(cell)


func _parse_cells(text: String) -> Array[Vector2i]:
    var out: Array[Vector2i] = []
    for tok in text.split(",", false):
        var parts: PackedStringArray = tok.split(":")
        if parts.size() == 2 and parts[0].is_valid_int() and parts[1].is_valid_int():
            out.append(Vector2i(int(parts[0]), int(parts[1])))
    return out


func _cell_to_pos(c: Vector2i) -> Vector3:
    return Vector3(c.x * grid_size, grid_size * 0.45, c.y * grid_size)


func _is_blocked(c: Vector2i) -> bool:
    if c.x < 0 or c.y < 0 or c.x >= cols or c.y >= rows:
        return true
    return _solid.has(c)


func push(dir: Vector2i) -> bool:
    if _moving or absi(dir.x) + absi(dir.y) != 1:
        return false
    var target: Vector2i = cell + dir
    if (lock_on_goal and on_goal) or _is_blocked(target):
        push_blocked.emit(dir)
        return false
    _from = cell
    _to = target
    _t = 0.0
    _moving = true
    pushes += 1
    pushed.emit(target)
    return true


func _ease(t: float) -> float:
    match easing:
        "linear":
            return t
        "cubic":
            return 1.0 - pow(1.0 - t, 3.0)
        _:
            return t * t * (3.0 - 2.0 * t)


func _physics_process(delta: float) -> void:
    if use_input and not _moving:
        if Input.is_action_just_pressed("ui_right"):
            push(Vector2i.RIGHT)
        elif Input.is_action_just_pressed("ui_left"):
            push(Vector2i.LEFT)
        elif Input.is_action_just_pressed("ui_down"):
            push(Vector2i.DOWN)
        elif Input.is_action_just_pressed("ui_up"):
            push(Vector2i.UP)
    if not _moving:
        return
    _t = minf(1.0, _t + maxf(delta, 0.0) / maxf(push_duration, 0.01))
    var a: Vector3 = _cell_to_pos(_from)
    var b: Vector3 = _cell_to_pos(_to)
    _block.position = a.lerp(b, _ease(_t))
    if _t >= 1.0:
        _moving = false
        cell = _to
        on_goal = cell == goal_cell
        if on_goal:
            goal_reached.emit(cell)
`);
}

export function emitGodot(params = {}) {
  const p = validate(params).params;
  const g = p.gridSize;
  const s = g * 0.9;
  const walls = parseCellList(p.walls, p.cols, p.rows).cells;
  const others = parseCellList(p.otherBlocks, p.cols, p.rows).cells;
  const subs = [
    ['BoxShape3D', 'shape_block', `size = Vector3(${fnum(s)}, ${fnum(s)}, ${fnum(s)})`],
    ['BoxMesh', 'mesh_block', `size = Vector3(${fnum(s)}, ${fnum(s)}, ${fnum(s)})`],
    ['StandardMaterial3D', 'mat_block', `albedo_color = ${hexColor(p.blockColor)}`],
    ['BoxShape3D', 'shape_goal', `size = Vector3(${fnum(s)}, ${fnum(g)}, ${fnum(s)})`],
    ['BoxMesh', 'mesh_goal', `size = Vector3(${fnum(s)}, 0.1, ${fnum(s)})`],
    ['StandardMaterial3D', 'mat_goal', `albedo_color = ${hexColor(p.goalColor)}`],
    ['BoxShape3D', 'shape_wall', `size = Vector3(${fnum(g)}, ${fnum(g)}, ${fnum(g)})`],
    ['BoxMesh', 'mesh_wall', `size = Vector3(${fnum(g)}, ${fnum(g)}, ${fnum(g)})`],
    ['StandardMaterial3D', 'mat_wall', `albedo_color = ${hexColor(p.wallColor)}`],
  ];
  const L = [`[gd_scene load_steps=${subs.length + 2} format=3]`, '', '[ext_resource type="Script" path="res://pushable_sokoban_block.gd" id="1_psb"]', ''];
  for (const [type, id, body] of subs) L.push(`[sub_resource type="${type}" id="${id}"]`, body, '');
  L.push('[node name="PushableSokobanBlock" type="Node3D"]', 'script = ExtResource("1_psb")',
    `grid_size = ${fnum(g)}`, `cols = ${p.cols}`, `rows = ${p.rows}`,
    `start_cell = Vector2i(${p.startX}, ${p.startZ})`, `goal_cell = Vector2i(${p.goalX}, ${p.goalZ})`,
    `walls = "${p.walls}"`, `other_blocks = "${p.otherBlocks}"`, `push_duration = ${fnum(p.pushDuration)}`,
    `easing = "${p.easing}"`, `lock_on_goal = ${p.lockOnGoal}`, `use_input = ${p.useInput}`, '');
  const body = (parent, name, type, tx) => L.push(`[node name="${name}" type="${type}" parent="${parent}"]`, ...(tx ? [`transform = ${tx}`] : []), '');
  const part = (parent, type, prop, res, tx) => L.push(`[node name="${type === 'CollisionShape3D' ? 'Collision' : 'Mesh'}" type="${type}" parent="${parent}"]`, ...(tx ? [`transform = ${tx}`] : []), `${prop} = SubResource("${res}")`, '');
  // Pushable block: AnimatableBody3D moved by the script each physics frame.
  body('.', 'Block', 'AnimatableBody3D', xform(p.startX * g, s / 2, p.startZ * g));
  L.splice(L.length - 1, 0, 'sync_to_physics = true');
  part('Block', 'CollisionShape3D', 'shape', 'shape_block');
  part('Block', 'MeshInstance3D', 'mesh', 'mesh_block');
  L.splice(L.length - 1, 0, 'surface_material_override/0 = SubResource("mat_block")');
  // Goal-cell detector: Area3D with a flat marker mesh.
  body('.', 'GoalCell', 'Area3D', xform(p.goalX * g, 0, p.goalZ * g));
  part('GoalCell', 'CollisionShape3D', 'shape', 'shape_goal', xform(0, g / 2, 0));
  part('GoalCell', 'MeshInstance3D', 'mesh', 'mesh_goal', xform(0, 0.05, 0));
  L.splice(L.length - 1, 0, 'surface_material_override/0 = SubResource("mat_goal")');
  // Static walls and other (immovable) blocks.
  body('.', 'Walls', 'Node3D');
  for (const [x, z] of walls) {
    body('Walls', `Wall_${x}_${z}`, 'StaticBody3D', xform(x * g, g / 2, z * g));
    part(`Walls/Wall_${x}_${z}`, 'CollisionShape3D', 'shape', 'shape_wall');
    part(`Walls/Wall_${x}_${z}`, 'MeshInstance3D', 'mesh', 'mesh_wall');
    L.splice(L.length - 1, 0, 'surface_material_override/0 = SubResource("mat_wall")');
  }
  body('.', 'OtherBlocks', 'Node3D');
  for (const [x, z] of others) {
    body('OtherBlocks', `OtherBlock_${x}_${z}`, 'StaticBody3D', xform(x * g, s / 2, z * g));
    part(`OtherBlocks/OtherBlock_${x}_${z}`, 'CollisionShape3D', 'shape', 'shape_block');
    part(`OtherBlocks/OtherBlock_${x}_${z}`, 'MeshInstance3D', 'mesh', 'mesh_block');
    L.splice(L.length - 1, 0, 'surface_material_override/0 = SubResource("mat_block")');
  }
  return { tscn: L.join('\n').replace(/\n+$/, '\n'), gd: godotScript(p) };
}

export default { meta, schema, autodoc, validate, buildThree, emitGodot };
