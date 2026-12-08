// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// WishGraph v2 stdlib primitive: breakable_ice_bridge
// A row of ice tiles. Each tile runs its own state machine:
//   solid -> cracked -> falling -> gone -> (regrowing -> solid)
// A tile cracks once it has been stood on for its dwell time, shatters after a
// short crack delay, falls away, and optionally regrows after a delay.

export const meta = {
  id: 'breakable_ice_bridge',
  version: '2.0.0',
  title: 'Breakable Ice Bridge',
  tags: ['platforming', 'hazard', 'bridge', 'ice', 'state-machine', 'dual-target'],
};

export const schema = {
  tileCount: { type: 'integer', default: 8, min: 1, max: 32, doc: 'Number of ice tiles along the bridge.' },
  tileLength: { type: 'number', default: 1.5, min: 0.2, max: 10, doc: 'Tile extent along the bridge axis (m).' },
  tileWidth: { type: 'number', default: 2.0, min: 0.2, max: 10, doc: 'Tile extent across the bridge (m).' },
  tileThickness: { type: 'number', default: 0.3, min: 0.05, max: 2, doc: 'Tile thickness (m).' },
  gap: { type: 'number', default: 0.1, min: 0, max: 2, doc: 'Spacing between neighbouring tiles (m).' },
  axis: { type: 'enum', default: 'z', values: ['x', 'z'], doc: 'World axis the bridge runs along.' },
  origin: { type: 'vec3', default: [0, 0, 0], doc: 'Bridge center position.' },
  dwellTime: { type: 'number', default: 1.2, min: 0, max: 30, doc: 'Seconds of standing before a tile cracks.' },
  dwellJitter: { type: 'number', default: 0.25, min: 0, max: 1, doc: 'Per-tile random spread of the dwell time (0..1).' },
  crackDelay: { type: 'number', default: 0.5, min: 0, max: 10, doc: 'Seconds between cracking and starting to fall.' },
  fallDuration: { type: 'number', default: 1.0, min: 0.05, max: 10, doc: 'Seconds a tile falls before it is gone.' },
  gravity: { type: 'number', default: 18, min: 0, max: 100, doc: 'Fall acceleration (m/s^2).' },
  regrow: { type: 'boolean', default: true, doc: 'Whether fallen tiles regrow.' },
  regrowDelay: { type: 'number', default: 4, min: 0, max: 60, doc: 'Seconds a tile stays gone before regrowing.' },
  regrowDuration: { type: 'number', default: 1, min: 0.05, max: 30, doc: 'Seconds the regrow scale-up takes.' },
  resetOnLeave: { type: 'boolean', default: true, doc: 'Reset dwell progress when nobody stands on the tile.' },
  standHeight: { type: 'number', default: 0.6, min: 0.1, max: 3, doc: 'Height above the tile top that counts as standing.' },
  iceColor: { type: 'color', default: '#a8e0ff', doc: 'Intact ice color.' },
  crackColor: { type: 'color', default: '#e8f6ff', doc: 'Color of a cracked tile.' },
  seed: { type: 'integer', default: 1337, min: 0, max: 2147483647, doc: 'Seed for the per-tile dwell jitter PRNG.' },
};

export const autodoc = `# breakable_ice_bridge

A bridge of ice tiles. Each tile has its own state machine: \`solid\` -> \`cracked\` -> \`falling\` -> \`gone\` -> (\`regrowing\` -> \`solid\`).
A tile cracks after being stood on for its dwell time, shatters after \`crackDelay\`, falls for \`fallDuration\`, and
optionally regrows after \`regrowDelay\`. Dwell times get deterministic per-tile jitter from \`seed\`.

## Parameters
${Object.entries(schema).map(([k, d]) => {
  const range = d.min !== undefined ? ` [${d.min}..${d.max}]` : d.values ? ` {${d.values.join('|')}}` : '';
  return `- \`${k}\` (${d.type}, default ${JSON.stringify(d.default)}${range}): ${d.doc}`;
}).join('\n')}

## Usage: Web (Three.js)
\`\`\`js
const g = buildThree(THREE, { tileCount: 10, dwellTime: 0.8 });
scene.add(g);
// each frame; ctx.actors = world-space positions (or objects with .position) of things standing:
g.userData.update(dt, { actors: [player.position] });
\`\`\`
\`g.userData.getTileStates()\` returns the per-tile state names.

## Usage: Godot 4.4.1
\`\`\`js
const { tscn, gd } = emitGodot({ tileCount: 10 });
// save as breakable_ice_bridge.tscn and breakable_ice_bridge.gd in the same res:// folder
\`\`\`
Tiles are AnimatableBody3D nodes with an Area3D sensor above each; any physics body (e.g. a CharacterBody3D)
standing in a sensor counts. Signals: \`tile_cracked(index)\`, \`tile_fell(index)\`, \`tile_regrown(index)\`.
`;

// ---------- validation ----------
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const clamp = (v, d) => Math.min(d.max ?? Infinity, Math.max(d.min ?? -Infinity, v));
const HEX = /^#[0-9a-fA-F]{6}$/;

function coerce(key, d, v, errors) {
  if (v === undefined || v === null) return Array.isArray(d.default) ? [...d.default] : d.default;
  const bad = (msg) => { errors.push(`${key}: ${msg}`); return Array.isArray(d.default) ? [...d.default] : d.default; };
  switch (d.type) {
    case 'number': return isNum(v) ? clamp(v, d) : bad('expected finite number');
    case 'integer': return isNum(v) ? clamp(Math.round(v), d) : bad('expected finite integer');
    case 'boolean': return typeof v === 'boolean' ? v : bad('expected boolean');
    case 'string': return typeof v === 'string' ? v : bad('expected string');
    case 'enum': return d.values.includes(v) ? v : bad(`expected one of ${d.values.join('|')}`);
    case 'color': return typeof v === 'string' && HEX.test(v) ? v.toLowerCase() : bad('expected #rrggbb');
    case 'vec3': {
      const a = Array.isArray(v) ? v : (v && typeof v === 'object' ? [v.x, v.y, v.z] : null);
      return a && a.length === 3 && a.every(isNum) ? [a[0], a[1], a[2]] : bad('expected [x,y,z]');
    }
    default: return bad('unknown schema type');
  }
}

export function validate(params = {}) {
  const errors = [];
  let src = params;
  if (src === null || typeof src !== 'object' || Array.isArray(src)) {
    if (src !== undefined && src !== null) errors.push('params: expected object');
    src = {};
  }
  const out = {};
  for (const [k, d] of Object.entries(schema)) out[k] = coerce(k, d, src[k], errors);
  for (const k of Object.keys(src)) if (!(k in schema)) errors.push(`${k}: unknown parameter`);
  return { ok: errors.length === 0, errors, params: out };
}

// ---------- shared helpers ----------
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

// Tile layout (local space, centered on the bridge origin).
function layout(p) {
  const pitch = p.tileLength + p.gap;
  const rnd = mulberry32(p.seed);
  const size = p.axis === 'x'
    ? [p.tileLength, p.tileThickness, p.tileWidth]
    : [p.tileWidth, p.tileThickness, p.tileLength];
  const tiles = [];
  for (let i = 0; i < p.tileCount; i++) {
    const off = (i - (p.tileCount - 1) / 2) * pitch;
    tiles.push({
      pos: p.axis === 'x' ? [off, 0, 0] : [0, 0, off],
      dwellScale: Math.round((1 + p.dwellJitter * (rnd() * 2 - 1)) * 1e4) / 1e4,
    });
  }
  return { size, tiles };
}

const hexRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const f = (n) => String(Math.round(n * 1e5) / 1e5);
const fl = (n) => { const s = f(n); return /[.e]/.test(s) ? s : `${s}.0`; };

// ---------- Three.js ----------
export function buildThree(THREE, params = {}) {
  const p = validate(params).params;
  const { size, tiles: lay } = layout(p);
  const group = new THREE.Group();
  group.name = 'BreakableIceBridge';
  group.position.set(p.origin[0], p.origin[1], p.origin[2]);

  const tiles = lay.map((l, index) => {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(size[0], size[1], size[2]),
      new THREE.MeshStandardMaterial({ color: p.iceColor, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.85 }),
    );
    mesh.name = `Tile${String(index).padStart(2, '0')}`;
    mesh.position.set(l.pos[0], l.pos[1], l.pos[2]);
    group.add(mesh);
    return { index, mesh, rest: l.pos, need: p.dwellTime * l.dwellScale, state: 'solid', dwell: 0, timer: 0, vy: 0, yoff: 0 };
  });

  const setColor = (t, hex) => t.mesh.material.color.set(hex);
  const to = (t, state) => { t.state = state; t.timer = 0; };

  function stepTile(t, dt, occupied) {
    switch (t.state) {
      case 'solid':
        if (occupied) t.dwell += dt; else if (p.resetOnLeave) t.dwell = 0;
        if (t.dwell >= t.need) { to(t, 'cracked'); setColor(t, p.crackColor); }
        break;
      case 'cracked':
        t.timer += dt;
        if (t.timer >= p.crackDelay) { to(t, 'falling'); t.vy = 0; t.yoff = 0; }
        break;
      case 'falling':
        t.timer += dt;
        t.vy += p.gravity * dt;
        t.yoff += t.vy * dt;
        t.mesh.position.set(t.rest[0], t.rest[1] - t.yoff, t.rest[2]);
        if (t.timer >= p.fallDuration) { to(t, 'gone'); t.mesh.visible = false; }
        break;
      case 'gone':
        if (!p.regrow) break;
        t.timer += dt;
        if (t.timer >= p.regrowDelay) {
          to(t, 'regrowing');
          t.yoff = 0; t.vy = 0;
          t.mesh.position.set(t.rest[0], t.rest[1], t.rest[2]);
          t.mesh.scale.set(0.001, 0.001, 0.001);
          t.mesh.visible = true;
          setColor(t, p.iceColor);
        }
        break;
      case 'regrowing': {
        t.timer += dt;
        const s = Math.max(0.001, Math.min(1, t.timer / p.regrowDuration));
        t.mesh.scale.set(s, s, s);
        if (t.timer >= p.regrowDuration) { to(t, 'solid'); t.dwell = 0; t.mesh.scale.set(1, 1, 1); }
        break;
      }
      default: break;
    }
  }

  const standing = (t, actors) => {
    if (t.state !== 'solid' && t.state !== 'cracked') return false;
    const top = t.rest[1] + p.tileThickness / 2;
    return actors.some((a) => {
      const q = (a && a.position) || a || {};
      const x = q.x - p.origin[0] - t.rest[0];
      const y = q.y - p.origin[1] - top;
      const z = q.z - p.origin[2] - t.rest[2];
      return Math.abs(x) <= size[0] / 2 && Math.abs(z) <= size[2] / 2 && y >= -0.1 && y <= p.standHeight;
    });
  };

  group.userData.wishgraph = { id: meta.id, params: p };
  group.userData.tiles = tiles;
  group.userData.getTileStates = () => tiles.map((t) => t.state);
  group.userData.update = (dt, ctx = {}) => {
    const step = isNum(dt) && dt > 0 ? dt : 0;
    const actors = ctx && Array.isArray(ctx.actors) ? ctx.actors : [];
    for (const t of tiles) stepTile(t, step, standing(t, actors));
    return group.userData.getTileStates();
  };
  return group;
}

// ---------- Godot 4.4.1 ----------
export function emitGodot(params = {}) {
  const p = validate(params).params;
  const { size, tiles } = layout(p);
  const [ir, ig, ib] = hexRgb(p.iceColor).map(f);
  const [cr, cg, cb] = hexRgb(p.crackColor).map(f);
  const col = (r, g, b) => `Color(${r}, ${g}, ${b}, 1)`;
  const tf = (x, y, z) => `Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, ${f(x)}, ${f(y)}, ${f(z)})`;
  const sensorSize = [size[0] * 0.9, p.standHeight, size[2] * 0.9];
  const sensorY = p.tileThickness / 2 + p.standHeight / 2;
  const b = (v) => (v ? 'true' : 'false');

  const t = [];
  t.push('[gd_scene load_steps=6 format=3]', '');
  t.push('[ext_resource type="Script" path="res://breakable_ice_bridge.gd" id="1_script"]', '');
  t.push('[sub_resource type="BoxShape3D" id="BoxShape3D_tile"]', `size = Vector3(${size.map(f).join(', ')})`, '');
  t.push('[sub_resource type="BoxShape3D" id="BoxShape3D_sensor"]', `size = Vector3(${sensorSize.map(f).join(', ')})`, '');
  t.push('[sub_resource type="BoxMesh" id="BoxMesh_tile"]', `size = Vector3(${size.map(f).join(', ')})`, '');
  t.push('[sub_resource type="StandardMaterial3D" id="StandardMaterial3D_ice"]',
    `albedo_color = Color(${ir}, ${ig}, ${ib}, 0.85)`, 'transparency = 1', 'roughness = 0.15', '');
  t.push('[node name="BreakableIceBridge" type="Node3D"]', `transform = ${tf(...p.origin)}`, 'script = ExtResource("1_script")',
    `dwell_time = ${fl(p.dwellTime)}`, `crack_delay = ${fl(p.crackDelay)}`, `fall_duration = ${fl(p.fallDuration)}`,
    `gravity = ${fl(p.gravity)}`, `regrow = ${b(p.regrow)}`, `regrow_delay = ${fl(p.regrowDelay)}`,
    `regrow_duration = ${fl(p.regrowDuration)}`, `reset_on_leave = ${b(p.resetOnLeave)}`,
    `ice_color = ${col(ir, ig, ib)}`, `crack_color = ${col(cr, cg, cb)}`, '');
  tiles.forEach((l, i) => {
    const n = `Tile${String(i).padStart(2, '0')}`;
    t.push(`[node name="${n}" type="AnimatableBody3D" parent="."]`, `transform = ${tf(...l.pos)}`, '');
    t.push(`[node name="Collision" type="CollisionShape3D" parent="${n}"]`, 'shape = SubResource("BoxShape3D_tile")', '');
    t.push(`[node name="Mesh" type="MeshInstance3D" parent="${n}"]`, 'mesh = SubResource("BoxMesh_tile")',
      'material_override = SubResource("StandardMaterial3D_ice")', '');
    t.push(`[node name="Sensor" type="Area3D" parent="${n}"]`, `transform = ${tf(0, sensorY, 0)}`, '');
    t.push(`[node name="Shape" type="CollisionShape3D" parent="${n}/Sensor"]`, 'shape = SubResource("BoxShape3D_sensor")', '');
  });

  const scales = tiles.map((l) => fl(l.dwellScale)).join(', ');
  const gd = `# SPDX-License-Identifier: Apache-2.0
# WishGraph v2 breakable_ice_bridge (Godot 4.4.1). Generated; same params -> same output.
extends Node3D

signal tile_cracked(index: int)
signal tile_fell(index: int)
signal tile_regrown(index: int)

enum TileState { SOLID, CRACKED, FALLING, GONE, REGROWING }

@export var dwell_time: float = ${fl(p.dwellTime)}
@export var crack_delay: float = ${fl(p.crackDelay)}
@export var fall_duration: float = ${fl(p.fallDuration)}
@export var gravity: float = ${fl(p.gravity)}
@export var regrow: bool = ${b(p.regrow)}
@export var regrow_delay: float = ${fl(p.regrowDelay)}
@export var regrow_duration: float = ${fl(p.regrowDuration)}
@export var reset_on_leave: bool = ${b(p.resetOnLeave)}
@export var ice_color: Color = ${col(ir, ig, ib)}
@export var crack_color: Color = ${col(cr, cg, cb)}

# Per-tile dwell multipliers, precomputed from seed ${p.seed} and jitter ${fl(p.dwellJitter)}.
const DWELL_SCALE: PackedFloat32Array = PackedFloat32Array([${scales}])

var _tiles: Array[AnimatableBody3D] = []
var _meshes: Array[MeshInstance3D] = []
var _mats: Array[StandardMaterial3D] = []
var _rest: Array[Vector3] = []
var _state: Array[int] = []
var _timer: Array[float] = []
var _dwell: Array[float] = []
var _vy: Array[float] = []
var _yoff: Array[float] = []
var _occupants: Array[int] = []


func _ready() -> void:
	var i: int = 0
	for child in get_children():
		var tile := child as AnimatableBody3D
		if tile == null:
			continue
		var mesh := tile.get_node("Mesh") as MeshInstance3D
		var mat := (mesh.material_override as StandardMaterial3D).duplicate() as StandardMaterial3D
		mesh.material_override = mat
		var sensor := tile.get_node("Sensor") as Area3D
		sensor.body_entered.connect(_on_sensor_body_entered.bind(i))
		sensor.body_exited.connect(_on_sensor_body_exited.bind(i))
		_tiles.append(tile)
		_meshes.append(mesh)
		_mats.append(mat)
		_rest.append(tile.position)
		_state.append(TileState.SOLID)
		_timer.append(0.0)
		_dwell.append(0.0)
		_vy.append(0.0)
		_yoff.append(0.0)
		_occupants.append(0)
		i += 1


func _on_sensor_body_entered(body: Node3D, index: int) -> void:
	if body is AnimatableBody3D:
		return
	_occupants[index] += 1


func _on_sensor_body_exited(body: Node3D, index: int) -> void:
	if body is AnimatableBody3D:
		return
	_occupants[index] = maxi(0, _occupants[index] - 1)


func _set_collision(index: int, enabled: bool) -> void:
	var shape := _tiles[index].get_node("Collision") as CollisionShape3D
	shape.set_deferred("disabled", not enabled)


func _go(index: int, state: int) -> void:
	_state[index] = state
	_timer[index] = 0.0


func _physics_process(delta: float) -> void:
	for i in _tiles.size():
		_step_tile(i, delta)


func _step_tile(i: int, delta: float) -> void:
	match _state[i]:
		TileState.SOLID:
			if _occupants[i] > 0:
				_dwell[i] += delta
			elif reset_on_leave:
				_dwell[i] = 0.0
			if _dwell[i] >= dwell_time * DWELL_SCALE[i]:
				_go(i, TileState.CRACKED)
				_mats[i].albedo_color = Color(crack_color, _mats[i].albedo_color.a)
				tile_cracked.emit(i)
		TileState.CRACKED:
			_timer[i] += delta
			if _timer[i] >= crack_delay:
				_go(i, TileState.FALLING)
				_vy[i] = 0.0
				_yoff[i] = 0.0
				_set_collision(i, false)
		TileState.FALLING:
			_timer[i] += delta
			_vy[i] += gravity * delta
			_yoff[i] += _vy[i] * delta
			_tiles[i].position = Vector3(_rest[i].x, _rest[i].y - _yoff[i], _rest[i].z)
			if _timer[i] >= fall_duration:
				_go(i, TileState.GONE)
				_meshes[i].visible = false
				tile_fell.emit(i)
		TileState.GONE:
			if not regrow:
				return
			_timer[i] += delta
			if _timer[i] >= regrow_delay:
				_go(i, TileState.REGROWING)
				_yoff[i] = 0.0
				_vy[i] = 0.0
				_tiles[i].position = _rest[i]
				_meshes[i].scale = Vector3.ONE * 0.001
				_meshes[i].visible = true
				_mats[i].albedo_color = Color(ice_color, _mats[i].albedo_color.a)
		TileState.REGROWING:
			_timer[i] += delta
			var s: float = clampf(_timer[i] / regrow_duration, 0.001, 1.0)
			_meshes[i].scale = Vector3.ONE * s
			if _timer[i] >= regrow_duration:
				_go(i, TileState.SOLID)
				_dwell[i] = 0.0
				_meshes[i].scale = Vector3.ONE
				_set_collision(i, true)
				tile_regrown.emit(i)
`;
  return { tscn: t.join('\n'), gd };
}

export default { meta, schema, autodoc, validate, buildThree, emitGodot };
