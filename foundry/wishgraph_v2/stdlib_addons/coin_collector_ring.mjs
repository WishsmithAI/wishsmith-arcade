// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// WishGraph v2 stdlib primitive: coin_collector_ring (dual target: Three.js + Godot 4.4.1)

export const meta = {
  id: 'coin_collector_ring',
  version: '2.0.0',
  title: 'Coin Collector Ring',
  tags: ['pickup', 'collectible', 'score', 'ring', 'arcade'],
};

export const schema = {
  count: { type: 'integer', default: 8, min: 1, max: 64, doc: 'Number of coins evenly spaced around the ring.' },
  radius: { type: 'number', default: 3, min: 0.25, max: 50, doc: 'Ring radius in world units.' },
  height: { type: 'number', default: 1, min: -20, max: 50, doc: 'Resting height (Y) of the coin centers.' },
  spinSpeed: { type: 'number', default: 2.5, min: -20, max: 20, doc: 'Coin spin about the vertical axis, radians per second.' },
  bobAmplitude: { type: 'number', default: 0.2, min: 0, max: 5, doc: 'Vertical bob amplitude in world units.' },
  bobSpeed: { type: 'number', default: 2, min: 0, max: 20, doc: 'Bob angular speed, radians per second.' },
  coinRadius: { type: 'number', default: 0.3, min: 0.05, max: 5, doc: 'Visual radius of each coin disc.' },
  collectRadius: { type: 'number', default: 0.7, min: 0.05, max: 10, doc: 'Proximity distance at which a coin is collected.' },
  pointsPerCoin: { type: 'integer', default: 1, min: 0, max: 100000, doc: 'Score added per collected coin.' },
  color: { type: 'color', default: '#ffd23f', doc: 'Coin color as #rrggbb.' },
  playerGroup: { type: 'string', default: 'player', doc: 'Godot only: group name a body must belong to in order to collect coins.' },
};

export const autodoc = `# coin_collector_ring (v2.0.0)

N coins arranged evenly in a horizontal ring. Coins spin and bob, and are collected on proximity.
Each collection increments a score counter; when the last coin is collected an all-collected event fires.

## Parameters
- \`count\` (integer, 1..64, default 8): number of coins.
- \`radius\` (number, 0.25..50, default 3): ring radius.
- \`height\` (number, default 1): resting Y of coin centers.
- \`spinSpeed\` (number, rad/s, default 2.5): spin about Y.
- \`bobAmplitude\` (number, default 0.2): vertical bob amplitude.
- \`bobSpeed\` (number, rad/s, default 2): bob angular speed.
- \`coinRadius\` (number, default 0.3): coin disc radius.
- \`collectRadius\` (number, default 0.7): proximity collection distance.
- \`pointsPerCoin\` (integer, default 1): score per coin.
- \`color\` (color, default #ffd23f): coin color.
- \`playerGroup\` (string, default "player"): Godot group of bodies that may collect.

## Usage: Web (Three.js)
\`\`\`js
const group = buildThree(THREE, { count: 12, radius: 4 });
scene.add(group);
// each frame:
group.userData.update(dt, { playerPosition: { x, y, z }, emit: (name, payload) => {} });
// state: group.userData.state = { time, score, remaining, collected[], allCollected }
\`\`\`
Events passed to ctx.emit: "coin_collected" { index, score } and "all_collected" { score }.

## Usage: Godot 4.4.1
\`\`\`
const { tscn, gd } = emitGodot({ count: 12 });
\`\`\`
Save tscn as coin_collector_ring.tscn and gd as coin_collector_ring.gd next to it.
Coins are Area3D nodes; bodies in the player group trigger collection.
Signals: coin_collected(index, score), all_collected(score).
`;

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

export function validate(params = {}) {
  const errors = [];
  const out = {};
  const input = params !== null && typeof params === 'object' && !Array.isArray(params) ? params : {};
  if (input !== params && params !== undefined) errors.push('params must be an object');
  for (const [key, def] of Object.entries(schema)) {
    let v = input[key];
    if (v === undefined) { out[key] = def.default; continue; }
    if (def.type === 'number' || def.type === 'integer') {
      if (!isNum(v)) { errors.push(`${key}: expected finite number`); out[key] = def.default; continue; }
      if (def.type === 'integer') v = Math.round(v);
      out[key] = Math.min(def.max, Math.max(def.min, v));
    } else if (def.type === 'color') {
      if (typeof v !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(v)) { errors.push(`${key}: expected #rrggbb color`); out[key] = def.default; continue; }
      out[key] = v.toLowerCase();
    } else if (def.type === 'string') {
      if (typeof v !== 'string' || !/^[A-Za-z_][A-Za-z0-9_]{0,31}$/.test(v)) { errors.push(`${key}: expected identifier string`); out[key] = def.default; continue; }
      out[key] = v;
    } else {
      out[key] = def.default;
    }
  }
  return { ok: errors.length === 0, errors, params: out };
}

const TAU = Math.PI * 2;
const ringPos = (p, i) => {
  const a = (TAU * i) / p.count;
  return [Math.cos(a) * p.radius, p.height, Math.sin(a) * p.radius];
};
const phaseOf = (p, i) => (TAU * i) / p.count;

export function buildThree(THREE, params = {}) {
  const p = validate(params).params;
  const group = new THREE.Group();
  group.name = 'CoinCollectorRing';
  const geo = new THREE.CylinderGeometry(p.coinRadius, p.coinRadius, p.coinRadius * 0.2, 24);
  const mat = new THREE.MeshStandardMaterial({ color: parseInt(p.color.slice(1), 16), metalness: 0.8, roughness: 0.3 });
  const coins = [];
  for (let i = 0; i < p.count; i++) {
    const pivot = new THREE.Group();
    pivot.name = `Coin_${i}`;
    const [x, y, z] = ringPos(p, i);
    pivot.position.set(x, y, z);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = Math.PI / 2; // stand the disc upright
    pivot.add(mesh);
    group.add(pivot);
    coins.push(pivot);
  }
  const state = { time: 0, score: 0, remaining: p.count, collected: new Array(p.count).fill(false), allCollected: false };
  group.userData.wishgraph = { id: meta.id, params: p };
  group.userData.coins = coins;
  group.userData.state = state;
  group.userData.update = (dt, ctx = {}) => {
    const step = isNum(dt) ? dt : 0;
    state.time += step;
    const player = ctx.playerPosition || ctx.player || null;
    const origin = group.position || { x: 0, y: 0, z: 0 };
    for (let i = 0; i < coins.length; i++) {
      if (state.collected[i]) continue;
      const c = coins[i];
      c.rotation.y += p.spinSpeed * step;
      c.position.y = p.height + Math.sin(state.time * p.bobSpeed + phaseOf(p, i)) * p.bobAmplitude;
      if (!player) continue;
      const dx = origin.x + c.position.x - player.x;
      const dy = origin.y + c.position.y - player.y;
      const dz = origin.z + c.position.z - player.z;
      if (Math.sqrt(dx * dx + dy * dy + dz * dz) <= p.collectRadius) {
        state.collected[i] = true;
        c.visible = false;
        state.remaining -= 1;
        state.score += p.pointsPerCoin;
        if (typeof ctx.emit === 'function') ctx.emit('coin_collected', { index: i, score: state.score });
        if (state.remaining === 0) {
          state.allCollected = true;
          if (typeof ctx.emit === 'function') ctx.emit('all_collected', { score: state.score });
        }
      }
    }
    return state;
  };
  return group;
}

const f = (n) => {
  const s = String(Number(n.toFixed(5)));
  return s === '-0' ? '0' : s;
};

function gdScript(p) {
  return `# SPDX-License-Identifier: Apache-2.0
# coin_collector_ring: generated by WishGraph v2 (Godot 4.4.1)
extends Node3D

signal coin_collected(index: int, score: int)
signal all_collected(score: int)

@export var count: int = ${p.count}
@export var radius: float = ${f(p.radius)}
@export var height: float = ${f(p.height)}
@export var spin_speed: float = ${f(p.spinSpeed)}
@export var bob_amplitude: float = ${f(p.bobAmplitude)}
@export var bob_speed: float = ${f(p.bobSpeed)}
@export var points_per_coin: int = ${p.pointsPerCoin}
@export var player_group: StringName = &"${p.playerGroup}"

var score: int = 0
var remaining: int = 0
var _time: float = 0.0
var _coins: Array[Area3D] = []
var _collected: Array[bool] = []


func _ready() -> void:
	var holder: Node = get_node("Coins")
	for child in holder.get_children():
		var coin: Area3D = child as Area3D
		if coin == null:
			continue
		var idx: int = _coins.size()
		_coins.append(coin)
		_collected.append(false)
		coin.body_entered.connect(_on_body_entered.bind(idx))
	remaining = _coins.size()
	for i in range(_coins.size()):
		var a: float = TAU * float(i) / float(_coins.size())
		_coins[i].position = Vector3(cos(a) * radius, height, sin(a) * radius)


func _physics_process(delta: float) -> void:
	_time += delta
	var n: int = _coins.size()
	for i in range(n):
		if _collected[i]:
			continue
		var coin: Area3D = _coins[i]
		coin.rotation.y += spin_speed * delta
		var phase: float = TAU * float(i) / float(n)
		coin.position.y = height + sin(_time * bob_speed + phase) * bob_amplitude


func _on_body_entered(body: Node3D, idx: int) -> void:
	if body.is_in_group(player_group):
		collect(idx)


func collect(idx: int) -> void:
	if idx < 0 or idx >= _coins.size() or _collected[idx]:
		return
	_collected[idx] = true
	var coin: Area3D = _coins[idx]
	coin.visible = false
	coin.set_deferred("monitoring", false)
	score += points_per_coin
	remaining -= 1
	coin_collected.emit(idx, score)
	if remaining == 0:
		all_collected.emit(score)
`;
}

export function emitGodot(params = {}) {
  const p = validate(params).params;
  const c = parseInt(p.color.slice(1), 16);
  const rgb = [(c >> 16) & 255, (c >> 8) & 255, c & 255].map((v) => f(v / 255));
  const lines = [];
  lines.push('[gd_scene load_steps=5 format=3]', '');
  lines.push('[ext_resource type="Script" path="res://coin_collector_ring.gd" id="1_script"]', '');
  lines.push('[sub_resource type="CylinderMesh" id="CylinderMesh_coin"]');
  lines.push(`top_radius = ${f(p.coinRadius)}`, `bottom_radius = ${f(p.coinRadius)}`, `height = ${f(p.coinRadius * 0.2)}`, '');
  lines.push('[sub_resource type="StandardMaterial3D" id="StandardMaterial3D_coin"]');
  lines.push(`albedo_color = Color(${rgb.join(', ')}, 1)`, 'metallic = 0.8', 'roughness = 0.3', '');
  lines.push('[sub_resource type="SphereShape3D" id="SphereShape3D_collect"]');
  lines.push(`radius = ${f(p.collectRadius)}`, '');
  lines.push('[node name="CoinCollectorRing" type="Node3D"]', 'script = ExtResource("1_script")', '');
  lines.push('[node name="Coins" type="Node3D" parent="."]', '');
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = ringPos(p, i);
    lines.push(`[node name="Coin_${i}" type="Area3D" parent="Coins"]`);
    lines.push(`transform = Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, ${f(x)}, ${f(y)}, ${f(z)})`, '');
    lines.push(`[node name="CollisionShape3D" type="CollisionShape3D" parent="Coins/Coin_${i}"]`);
    lines.push('shape = SubResource("SphereShape3D_collect")', '');
    lines.push(`[node name="MeshInstance3D" type="MeshInstance3D" parent="Coins/Coin_${i}"]`);
    lines.push('transform = Transform3D(1, 0, 0, 0, 0, -1, 0, 1, 0, 0, 0, 0)');
    lines.push('mesh = SubResource("CylinderMesh_coin")');
    lines.push('surface_material_override/0 = SubResource("StandardMaterial3D_coin")', '');
  }
  return { tscn: lines.join('\n'), gd: gdScript(p) };
}

export default { meta, schema, autodoc, validate, buildThree, emitGodot };
