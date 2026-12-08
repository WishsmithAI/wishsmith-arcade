// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// WishGraph v2 primitive: moving_platform_patrol
// A platform that patrols between 2-3 waypoints (ping-pong or loop) with speed,
// end pauses, easing, and rider carrying. Dual target: Three.js and Godot 4.4.1.

export const meta = {
  id: 'moving_platform_patrol',
  version: '2.0.0',
  title: 'Moving Platform Patrol',
  tags: ['platformer', 'movement', 'platform', 'patrol', 'carry', 'animatable'],
};

export const schema = {
  mode: { type: 'enum', default: 'pingpong', values: ['pingpong', 'loop'], doc: 'pingpong reverses at the last waypoint; loop returns from the last waypoint to the first.' },
  speed: { type: 'number', default: 2, min: 0.1, max: 40, doc: 'Travel speed in units per second (before easing shaping).' },
  pauseTime: { type: 'number', default: 1, min: 0, max: 30, doc: 'Seconds to wait at path ends (pingpong) or at every waypoint (loop).' },
  easing: { type: 'enum', default: 'ease_in_out', values: ['linear', 'ease_in', 'ease_out', 'ease_in_out'], doc: 'Easing curve applied to each leg.' },
  waypointCount: { type: 'integer', default: 2, min: 2, max: 3, doc: 'How many of pointA, pointB, pointC are used.' },
  pointA: { type: 'vec3', default: [0, 0, 0], min: -1000, max: 1000, doc: 'First waypoint, offset from the primitive origin.' },
  pointB: { type: 'vec3', default: [6, 0, 0], min: -1000, max: 1000, doc: 'Second waypoint, offset from the primitive origin.' },
  pointC: { type: 'vec3', default: [6, 0, 6], min: -1000, max: 1000, doc: 'Third waypoint (used when waypointCount is 3).' },
  size: { type: 'vec3', default: [4, 0.5, 4], min: 0.1, max: 50, doc: 'Platform box size (x, y, z).' },
  color: { type: 'color', default: '#4a90d9', doc: 'Platform color as #rrggbb.' },
  carryRiders: { type: 'boolean', default: true, doc: 'Carry bodies standing on top (Godot: AnimatableBody3D sync_to_physics; Three: ctx.riders).' },
};

const clone = (v) => (Array.isArray(v) ? v.slice() : v);
const clamp = (v, lo, hi) => Math.min(hi === undefined ? Infinity : hi, Math.max(lo === undefined ? -Infinity : lo, v));
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

function coerce(key, spec, raw) {
  const bad = (why) => ({ error: `${key}: ${why}` });
  switch (spec.type) {
    case 'number':
    case 'integer': {
      if (!isNum(raw)) return bad('expected a finite number');
      const v0 = spec.type === 'integer' ? Math.round(raw) : raw;
      const v = clamp(v0, spec.min, spec.max);
      return { value: v, clamped: v !== v0 };
    }
    case 'boolean':
      return typeof raw === 'boolean' ? { value: raw } : bad('expected a boolean');
    case 'enum':
      return spec.values.includes(raw) ? { value: raw } : bad(`expected one of ${spec.values.join('|')}`);
    case 'color':
      return typeof raw === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw) ? { value: raw.toLowerCase() } : bad('expected #rrggbb');
    case 'vec3': {
      const arr = Array.isArray(raw) ? raw : raw && typeof raw === 'object' ? [raw.x, raw.y, raw.z] : null;
      if (!arr || arr.length !== 3 || !arr.every(isNum)) return bad('expected [x, y, z] of finite numbers');
      const v = arr.map((n) => clamp(n, spec.min, spec.max));
      return { value: v, clamped: v.some((n, i) => n !== arr[i]) };
    }
    default:
      return bad('unsupported schema type');
  }
}

export function validate(params = {}) {
  const errors = [];
  const warnings = [];
  const out = {};
  let src = params;
  if (src === null || typeof src !== 'object' || Array.isArray(src)) {
    errors.push('params: expected an object; defaults used');
    src = {};
  }
  for (const [key, spec] of Object.entries(schema)) {
    if (src[key] === undefined) { out[key] = clone(spec.default); continue; }
    const r = coerce(key, spec, src[key]);
    if (r.error) { errors.push(r.error); out[key] = clone(spec.default); continue; }
    out[key] = r.value;
    if (r.clamped) warnings.push(`${key}: value clamped to schema range`);
  }
  for (const key of Object.keys(src)) if (!(key in schema)) warnings.push(`${key}: unknown param ignored`);
  return { ok: errors.length === 0, errors, warnings, params: out };
}

// ---- shared path model (mirrored by the emitted GDScript) -------------------

export function ease(name, u) {
  if (name === 'ease_in') return u * u;
  if (name === 'ease_out') return u * (2 - u);
  if (name === 'ease_in_out') return u * u * (3 - 2 * u);
  return u;
}

export function buildLegs(p) {
  const pts = [p.pointA, p.pointB, p.pointC].slice(0, p.waypointCount);
  const n = pts.length;
  const seq = [];
  for (let i = 0; i < n; i++) seq.push(i);
  if (p.mode === 'loop') seq.push(0);
  else for (let i = n - 2; i >= 0; i--) seq.push(i);
  const legs = [];
  let period = 0;
  for (let i = 0; i < seq.length - 1; i++) {
    const a = pts[seq[i]];
    const b = pts[seq[i + 1]];
    const dur = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / p.speed;
    const atEnd = seq[i + 1] === 0 || seq[i + 1] === n - 1;
    const pause = p.mode === 'loop' || atEnd ? p.pauseTime : 0;
    legs.push({ a, b, dur, pause });
    period += dur + pause;
  }
  return { legs, period, first: pts[0] };
}

export function samplePath(model, time) {
  if (model.period <= 0) return model.first.slice();
  let t = time - Math.floor(time / model.period) * model.period;
  let last = model.first;
  for (const { a, b, dur, pause } of model.legs) {
    if (t < dur) {
      const u = model.easeFn(t / dur);
      return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
    }
    t -= dur;
    if (t < pause) return b.slice();
    t -= pause;
    last = b;
  }
  return last.slice();
}

export function buildThree(THREE, params = {}) {
  const p = validate(params).params;
  const model = buildLegs(p);
  model.easeFn = (u) => ease(p.easing, u);
  const group = new THREE.Group();
  group.name = 'moving_platform_patrol';
  const platform = new THREE.Mesh(
    new THREE.BoxGeometry(p.size[0], p.size[1], p.size[2]),
    new THREE.MeshStandardMaterial({ color: p.color }),
  );
  platform.name = 'Platform';
  const start = samplePath(model, 0);
  platform.position.set(start[0], start[1], start[2]);
  group.add(platform);

  const state = { time: 0, pos: start, carried: 0 };
  group.userData.wishgraph = { id: meta.id, params: p };
  group.userData.platform = platform;
  group.userData.state = state;
  group.userData.reset = () => {
    state.time = 0;
    state.pos = samplePath(model, 0);
    platform.position.set(state.pos[0], state.pos[1], state.pos[2]);
  };
  // update(dt, ctx): ctx.riders = optional array of { position: {x,y,z} } in group-local space.
  group.userData.update = (dt, ctx = {}) => {
    const step = isNum(dt) && dt > 0 ? dt : 0;
    const prev = state.pos;
    state.time += step;
    const next = samplePath(model, state.time);
    const d = [next[0] - prev[0], next[1] - prev[1], next[2] - prev[2]];
    state.carried = 0;
    if (p.carryRiders && Array.isArray(ctx.riders)) {
      const top = prev[1] + p.size[1] / 2;
      for (const r of ctx.riders) {
        const rp = r && r.position;
        if (!rp) continue;
        const onTop = Math.abs(rp.x - prev[0]) <= p.size[0] / 2 && Math.abs(rp.z - prev[2]) <= p.size[2] / 2
          && rp.y >= top - 0.05 && rp.y <= top + 1.5;
        if (!onTop) continue;
        rp.x += d[0]; rp.y += d[1]; rp.z += d[2];
        state.carried += 1;
      }
    }
    state.pos = next;
    platform.position.set(next[0], next[1], next[2]);
    return group;
  };
  return group;
}

const n = (v) => String(Number(v));
const v3 = (a) => `Vector3(${a.map(n).join(', ')})`;

export function emitGodot(params = {}) {
  const p = validate(params).params;
  const rgb = [1, 3, 5].map((i) => n(Math.round((parseInt(p.color.slice(i, i + 2), 16) / 255) * 1000) / 1000));
  const gd = [
    '# SPDX-License-Identifier: Apache-2.0',
    '# WishGraph v2 moving_platform_patrol (Godot 4.4.1). Waypoints are offsets from the start position.',
    'extends AnimatableBody3D',
    '',
    `@export_enum("pingpong", "loop") var mode: String = "${p.mode}"`,
    `@export_range(0.1, 40.0, 0.1) var speed: float = ${n(p.speed)}`,
    `@export_range(0.0, 30.0, 0.05) var pause_time: float = ${n(p.pauseTime)}`,
    `@export_enum("linear", "ease_in", "ease_out", "ease_in_out") var easing: String = "${p.easing}"`,
    `@export_range(2, 3) var waypoint_count: int = ${n(p.waypointCount)}`,
    `@export var point_a: Vector3 = ${v3(p.pointA)}`,
    `@export var point_b: Vector3 = ${v3(p.pointB)}`,
    `@export var point_c: Vector3 = ${v3(p.pointC)}`,
    `@export var carry_riders: bool = ${p.carryRiders}`,
    '',
    'var _origin: Vector3 = Vector3.ZERO',
    'var _time: float = 0.0',
    'var _period: float = 0.0',
    'var _legs: Array[Dictionary] = []',
    '',
    'func _ready() -> void:',
    '\tsync_to_physics = carry_riders',
    '\t_origin = position',
    '\t_build_legs()',
    '',
    'func _build_legs() -> void:',
    '\t_legs.clear()',
    '\t_period = 0.0',
    '\tvar pts: Array[Vector3] = [point_a, point_b]',
    '\tif waypoint_count >= 3:',
    '\t\tpts.append(point_c)',
    '\tvar last_idx: int = pts.size() - 1',
    '\tvar seq: Array[int] = []',
    '\tfor i in range(pts.size()):',
    '\t\tseq.append(i)',
    '\tif mode == "loop":',
    '\t\tseq.append(0)',
    '\telse:',
    '\t\tfor i in range(pts.size() - 2, -1, -1):',
    '\t\t\tseq.append(i)',
    '\tfor i in range(seq.size() - 1):',
    '\t\tvar a: Vector3 = pts[seq[i]]',
    '\t\tvar b: Vector3 = pts[seq[i + 1]]',
    '\t\tvar dur: float = a.distance_to(b) / maxf(speed, 0.001)',
    '\t\tvar at_end: bool = seq[i + 1] == 0 or seq[i + 1] == last_idx',
    '\t\tvar pause: float = pause_time if (mode == "loop" or at_end) else 0.0',
    '\t\t_legs.append({"a": a, "b": b, "dur": dur, "pause": pause})',
    '\t\t_period += dur + pause',
    '',
    'func _ease(u: float) -> float:',
    '\tmatch easing:',
    '\t\t"ease_in":',
    '\t\t\treturn u * u',
    '\t\t"ease_out":',
    '\t\t\treturn u * (2.0 - u)',
    '\t\t"ease_in_out":',
    '\t\t\treturn u * u * (3.0 - 2.0 * u)',
    '\t\t_:',
    '\t\t\treturn u',
    '',
    'func _sample(time: float) -> Vector3:',
    '\tif _period <= 0.0:',
    '\t\treturn point_a',
    '\tvar t: float = fposmod(time, _period)',
    '\tvar last: Vector3 = point_a',
    '\tfor leg in _legs:',
    '\t\tvar a: Vector3 = leg["a"]',
    '\t\tvar b: Vector3 = leg["b"]',
    '\t\tvar dur: float = leg["dur"]',
    '\t\tvar pause: float = leg["pause"]',
    '\t\tif t < dur:',
    '\t\t\treturn a.lerp(b, _ease(t / dur))',
    '\t\tt -= dur',
    '\t\tif t < pause:',
    '\t\t\treturn b',
    '\t\tt -= pause',
    '\t\tlast = b',
    '\treturn last',
    '',
    'func _physics_process(delta: float) -> void:',
    '\t_time += delta',
    '\tposition = _origin + _sample(_time)',
    '',
  ].join('\n');

  const props = [
    `mode = "${p.mode}"`, `speed = ${n(p.speed)}`, `pause_time = ${n(p.pauseTime)}`, `easing = "${p.easing}"`,
    `waypoint_count = ${n(p.waypointCount)}`, `point_a = ${v3(p.pointA)}`, `point_b = ${v3(p.pointB)}`,
    `point_c = ${v3(p.pointC)}`, `carry_riders = ${p.carryRiders}`,
  ];
  const tscn = [
    '[gd_scene load_steps=5 format=3]',
    '',
    '[ext_resource type="Script" path="res://moving_platform_patrol.gd" id="1_mpp"]',
    '',
    '[sub_resource type="BoxShape3D" id="BoxShape3D_mpp"]',
    `size = ${v3(p.size)}`,
    '',
    '[sub_resource type="StandardMaterial3D" id="StandardMaterial3D_mpp"]',
    `albedo_color = Color(${rgb.join(', ')}, 1)`,
    '',
    '[sub_resource type="BoxMesh" id="BoxMesh_mpp"]',
    'material = SubResource("StandardMaterial3D_mpp")',
    `size = ${v3(p.size)}`,
    '',
    '[node name="PatrolRoot" type="Node3D"]',
    '',
    '[node name="Platform" type="AnimatableBody3D" parent="."]',
    `sync_to_physics = ${p.carryRiders}`,
    'script = ExtResource("1_mpp")',
    ...props,
    '',
    '[node name="CollisionShape3D" type="CollisionShape3D" parent="Platform"]',
    'shape = SubResource("BoxShape3D_mpp")',
    '',
    '[node name="MeshInstance3D" type="MeshInstance3D" parent="Platform"]',
    'mesh = SubResource("BoxMesh_mpp")',
    '',
  ].join('\n');
  return { tscn, gd };
}

function paramDocs() {
  return Object.entries(schema).map(([k, s]) => {
    const range = s.values ? ` values: ${s.values.join(', ')}` : s.min !== undefined ? ` range: ${s.min}..${s.max}` : '';
    return `- \`${k}\` (${s.type}, default \`${JSON.stringify(s.default)}\`${range}): ${s.doc}`;
  }).join('\n');
}

export const autodoc = [
  '# moving_platform_patrol',
  '',
  'A platform that patrols between two or three waypoints, in ping-pong or loop mode, with speed, pause time,',
  'easing, and optional rider carrying. Deterministic: position is a pure function of accumulated time.',
  '',
  '## Parameters',
  paramDocs(),
  '',
  '## Web (Three.js)',
  '`buildThree(THREE, params)` returns a Group holding a box Mesh named Platform. Call',
  '`group.userData.update(dt, { riders })` each frame; riders are objects with a `position` (group-local) that are',
  'moved by the platform delta while standing on top. `userData.reset()` rewinds to time 0.',
  '',
  '## Godot 4.4.1',
  '`emitGodot(params)` returns `{ tscn, gd }`. The scene is a Node3D with an AnimatableBody3D child (Platform,',
  'CollisionShape3D + MeshInstance3D) whose script moves it in `_physics_process`; `sync_to_physics` makes',
  'bodies on top ride along. Save the script as `res://moving_platform_patrol.gd`.',
  '',
  '## Path rules',
  'pingpong visits A,B,(C),B,A and pauses only at the two ends; loop visits A,B,(C),A and pauses at every waypoint.',
].join('\n');

export default { meta, schema, autodoc, validate, buildThree, emitGodot };
