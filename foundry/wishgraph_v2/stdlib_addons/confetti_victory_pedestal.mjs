// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// WishGraph v2 primitive: confetti_victory_pedestal
// A 1st/2nd/3rd podium that emits a seeded-PRNG confetti burst and a celebration pulse.

export const meta = {
  id: 'confetti_victory_pedestal',
  version: '2.0.0',
  title: 'Confetti Victory Pedestal',
  tags: ['podium', 'confetti', 'particles', 'celebration', 'seeded', 'dual-target'],
};

export const PALETTES = {
  rainbow: ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93'],
  gold: ['#ffd700', '#ffb700', '#fff1a8', '#e6a800'],
  pastel: ['#ffd1dc', '#c1e1c1', '#aec6cf', '#fdfd96', '#cdb4db'],
  neon: ['#39ff14', '#ff073a', '#00f0ff', '#fff01f', '#ff00ff'],
};

export const schema = {
  seed: { type: 'integer', default: 1337, min: 0, max: 2147483647, doc: 'Seed for the confetti PRNG (mulberry32). Same seed -> same burst.' },
  count: { type: 'integer', default: 120, min: 1, max: 2000, doc: 'Number of confetti pieces per burst.' },
  palette: { type: 'enum', default: 'rainbow', values: Object.keys(PALETTES), doc: 'Confetti color palette name.' },
  gravity: { type: 'number', default: 9.8, min: 0, max: 40, doc: 'Downward acceleration in units/s^2.' },
  lifetime: { type: 'number', default: 2.5, min: 0.2, max: 10, doc: 'Maximum confetti lifetime in seconds.' },
  burstSpeed: { type: 'number', default: 6, min: 0.5, max: 30, doc: 'Peak initial confetti speed in units/s.' },
  spread: { type: 'number', default: 0.6, min: 0, max: 1, doc: 'Horizontal spread of the burst (0 = straight up, 1 = wide cone).' },
  pieceSize: { type: 'number', default: 0.08, min: 0.01, max: 0.5, doc: 'Edge length of one confetti piece.' },
  podiumWidth: { type: 'number', default: 1, min: 0.3, max: 4, doc: 'Width/depth of each pedestal block.' },
  firstHeight: { type: 'number', default: 1.2, min: 0.3, max: 5, doc: 'Height of the 1st place pedestal.' },
  heightStep: { type: 'number', default: 0.35, min: 0, max: 1, doc: 'Height drop between consecutive places.' },
  baseColor: { type: 'color', default: '#3a3f5c', doc: 'Pedestal block color (#rrggbb).' },
  pulseScale: { type: 'number', default: 0.12, min: 0, max: 1, doc: 'Peak extra scale of the celebration pulse.' },
  pulseDuration: { type: 'number', default: 0.6, min: 0.1, max: 5, doc: 'Celebration pulse duration in seconds.' },
  autoTrigger: { type: 'boolean', default: false, doc: 'Fire one burst automatically on the first update/physics tick.' },
  burstOrigin: { type: 'vec3', default: [0, 0.4, 0], doc: 'Burst origin offset relative to the top of the 1st place pedestal.' },
};

const GD_NAMES = { seed: 'confetti_seed', count: 'piece_count', lifetime: 'confetti_lifetime', palette: 'palette_name' };
const snake = (k) => GD_NAMES[k] || k.replace(/[A-Z]/g, (c) => '_' + c.toLowerCase());

export const autodoc = [
  '# confetti_victory_pedestal',
  '',
  'A three-tier victory podium (2nd left, 1st center, 3rd right). When triggered it emits a',
  'deterministic confetti burst (seeded PRNG: count, palette, gravity, lifetime) and plays a',
  'celebration pulse that scales the podium up and back down.',
  '',
  '## Parameters',
  ...Object.entries(schema).map(([k, s]) => {
    const range = s.values ? ' values: ' + s.values.join('|') : s.min !== undefined ? ` range: ${s.min}..${s.max}` : '';
    return `- ${k} (${s.type}, default ${JSON.stringify(s.default)}${range}): ${s.doc}`;
  }),
  '',
  '## Usage: Web (Three.js)',
  '    const g = mod.buildThree(THREE, { seed: 7, count: 200, palette: "gold" });',
  '    scene.add(g);',
  '    g.userData.trigger();            // or g.userData.update(dt, { trigger: true })',
  '    // each frame: g.userData.update(dt, {})',
  '',
  '## Usage: Godot 4.4.1',
  '    const { tscn, gd } = mod.emitGodot({ seed: 7 });',
  '    // save tscn as confetti_victory_pedestal.tscn and gd as confetti_victory_pedestal.gd',
  '    // call trigger() on the root, or let a body enter the TriggerArea (Area3D).',
  '    // Confetti uses GPUParticles3D (one_shot, explosiveness 1, fixed seed).',
].join('\n');

const hexOk = (v) => typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v);
const clone = (v) => (Array.isArray(v) ? v.slice() : v);

export function validate(params = {}) {
  const errors = [];
  const out = {};
  const src = params && typeof params === 'object' && !Array.isArray(params) ? params : {};
  const num = (v, s) => {
    if (typeof v !== 'number' || !Number.isFinite(v)) return undefined;
    let n = s.type === 'integer' ? Math.round(v) : v;
    if (s.min !== undefined) n = Math.max(s.min, n);
    if (s.max !== undefined) n = Math.min(s.max, n);
    return n;
  };
  for (const [k, s] of Object.entries(schema)) {
    const v = src[k];
    if (v === undefined) { out[k] = clone(s.default); continue; }
    let r;
    if (s.type === 'number' || s.type === 'integer') r = num(v, s);
    else if (s.type === 'boolean') r = typeof v === 'boolean' ? v : undefined;
    else if (s.type === 'enum') r = s.values.includes(v) ? v : undefined;
    else if (s.type === 'color') r = hexOk(v) ? v.toLowerCase() : undefined;
    else if (s.type === 'string') r = typeof v === 'string' ? v : undefined;
    else if (s.type === 'vec3') {
      r = Array.isArray(v) && v.length === 3 && v.every((x) => typeof x === 'number' && Number.isFinite(x))
        ? v.map((x) => Math.max(-100, Math.min(100, x))) : undefined;
    }
    if (r === undefined) { errors.push(`${k}: invalid ${s.type} value, using default`); out[k] = clone(s.default); }
    else out[k] = r;
  }
  return { ok: errors.length === 0, errors, params: out };
}

// ---- shared helpers -------------------------------------------------------
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MEDALS = [0xffd700, 0xc0c0c0, 0xcd7f32];
const hexInt = (h) => parseInt(h.slice(1), 16);
const hexRgb = (h) => [1, 3, 5].map((i) => +(parseInt(h.slice(i, i + 2), 16) / 255).toFixed(4));
const fnum = (n) => String(+Number(n).toFixed(4));
const gdnum = (n) => (Number.isInteger(+fnum(n)) ? Number(n).toFixed(1) : fnum(n));

/** Podium layout: index 0 = 1st (center), 1 = 2nd (left), 2 = 3rd (right). */
function layout(p) {
  const gap = p.podiumWidth * 1.05;
  return [
    { name: 'first', x: 0, h: p.firstHeight },
    { name: 'second', x: -gap, h: Math.max(0.1, p.firstHeight - p.heightStep) },
    { name: 'third', x: gap, h: Math.max(0.1, p.firstHeight - 2 * p.heightStep) },
  ];
}

function spawnBurst(p, burst) {
  const rng = mulberry32((p.seed + Math.imul(burst, 0x9e3779b1)) >>> 0);
  const cols = PALETTES[p.palette];
  const top = layout(p)[0].h;
  const parts = [];
  for (let i = 0; i < p.count; i++) {
    const th = rng() * Math.PI * 2;
    const h = p.spread * rng();
    const sp = p.burstSpeed * (0.5 + 0.5 * rng());
    parts.push({
      pos: [p.burstOrigin[0], top + p.burstOrigin[1], p.burstOrigin[2]],
      vel: [Math.cos(th) * h * sp, sp * (0.6 + 0.4 * rng()), Math.sin(th) * h * sp],
      life: p.lifetime * (0.7 + 0.3 * rng()),
      age: 0,
      color: Math.floor(rng() * cols.length),
      spin: (rng() - 0.5) * 12,
      alive: true,
    });
  }
  return parts;
}

// ---- Web / Three.js -------------------------------------------------------
export function buildThree(THREE, params = {}) {
  const p = validate(params).params;
  const g = new THREE.Group();
  g.name = meta.id;

  const podium = new THREE.Group();
  podium.name = 'podium';
  g.add(podium);
  layout(p).forEach((slot, i) => {
    const block = new THREE.Mesh(
      new THREE.BoxGeometry(p.podiumWidth, slot.h, p.podiumWidth),
      new THREE.MeshStandardMaterial({ color: hexInt(p.baseColor) }),
    );
    block.name = slot.name;
    block.position.set(slot.x, slot.h / 2, 0);
    podium.add(block);
    const medal = new THREE.Mesh(
      new THREE.SphereGeometry(p.podiumWidth * 0.18, 12, 8),
      new THREE.MeshStandardMaterial({ color: MEDALS[i] }),
    );
    medal.name = slot.name + '_medal';
    medal.position.set(slot.x, slot.h + p.podiumWidth * 0.18, 0);
    podium.add(medal);
  });

  const confetti = new THREE.Group();
  confetti.name = 'confetti';
  g.add(confetti);
  const geo = new THREE.BoxGeometry(p.pieceSize, p.pieceSize * 0.5, p.pieceSize * 0.1);
  const mats = PALETTES[p.palette].map((c) => new THREE.MeshStandardMaterial({ color: hexInt(c) }));
  const meshes = [];
  for (let i = 0; i < p.count; i++) {
    const m = new THREE.Mesh(geo, mats[i % mats.length]);
    m.visible = false;
    confetti.add(m);
    meshes.push(m);
  }

  const state = { bursts: 0, pulseT: -1, autoDone: false, particles: [], active: 0 };

  function trigger() {
    state.particles = spawnBurst(p, state.bursts++);
    state.pulseT = 0;
    state.particles.forEach((q, i) => {
      meshes[i].material = mats[q.color];
      meshes[i].position.set(q.pos[0], q.pos[1], q.pos[2]);
      meshes[i].scale.set(1, 1, 1);
      meshes[i].visible = true;
    });
    state.active = state.particles.length;
  }

  function update(dt, ctx) {
    const step = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 0.25) : 0;
    if (ctx && ctx.trigger) trigger();
    if (p.autoTrigger && !state.autoDone) { state.autoDone = true; trigger(); }
    let active = 0;
    state.particles.forEach((q, i) => {
      if (!q.alive) return;
      q.vel[1] -= p.gravity * step;
      for (let a = 0; a < 3; a++) q.pos[a] += q.vel[a] * step;
      q.age += step;
      const m = meshes[i];
      if (q.age >= q.life) { q.alive = false; m.visible = false; return; }
      const s = 1 - Math.pow(q.age / q.life, 3);
      m.position.set(q.pos[0], q.pos[1], q.pos[2]);
      m.scale.set(s, s, s);
      m.rotation.x = q.spin * q.age;
      m.rotation.z = q.spin * 0.5 * q.age;
      active++;
    });
    state.active = active;
    if (state.pulseT >= 0) {
      state.pulseT += step;
      const done = state.pulseT >= p.pulseDuration;
      const k = done ? 0 : Math.sin(Math.PI * (state.pulseT / p.pulseDuration));
      const sc = 1 + p.pulseScale * k;
      podium.scale.set(sc, sc, sc);
      if (done) state.pulseT = -1;
    }
  }

  g.userData.wishgraph = { id: meta.id, params: p };
  g.userData.state = state;
  g.userData.trigger = trigger;
  g.userData.update = update;
  return g;
}

// ---- Godot 4.4.1 ----------------------------------------------------------
export function emitGodot(params = {}) {
  const p = validate(params).params;
  const slots = layout(p);
  const cols = PALETTES[p.palette];
  const col = (h) => `Color(${hexRgb(h).join(', ')}, 1)`;
  const xf = (x, y, z) => `Transform3D(1, 0, 0, 0, 1, 0, 0, 0, 1, ${fnum(x)}, ${fnum(y)}, ${fnum(z)})`;

  const subs = [];
  const nodes = [];
  slots.forEach((s, i) => {
    const n = i + 1;
    subs.push(`[sub_resource type="BoxMesh" id="BoxMesh_${n}"]\nresource_local_to_scene = true\nsize = Vector3(${fnum(p.podiumWidth)}, ${fnum(s.h)}, ${fnum(p.podiumWidth)})`);
    subs.push(`[sub_resource type="StandardMaterial3D" id="Mat_${n}"]\nalbedo_color = ${col(p.baseColor)}`);
    subs.push(`[sub_resource type="BoxShape3D" id="BoxShape_${n}"]\nresource_local_to_scene = true\nsize = Vector3(${fnum(p.podiumWidth)}, ${fnum(s.h)}, ${fnum(p.podiumWidth)})`);
    nodes.push(`[node name="${s.name[0].toUpperCase() + s.name.slice(1)}" type="StaticBody3D" parent="Podium"]\ntransform = ${xf(s.x, s.h / 2, 0)}`);
    nodes.push(`[node name="Mesh" type="MeshInstance3D" parent="Podium/${s.name[0].toUpperCase() + s.name.slice(1)}"]\nmesh = SubResource("BoxMesh_${n}")\nsurface_material_override/0 = SubResource("Mat_${n}")`);
    nodes.push(`[node name="Shape" type="CollisionShape3D" parent="Podium/${s.name[0].toUpperCase() + s.name.slice(1)}"]\nshape = SubResource("BoxShape_${n}")`);
  });
  const top = slots[0].h;
  subs.push(`[sub_resource type="BoxShape3D" id="TriggerShape"]\nsize = Vector3(${fnum(p.podiumWidth * 3.2)}, 1, ${fnum(p.podiumWidth * 1.5)})`);
  subs.push(`[sub_resource type="Gradient" id="Gradient_1"]\noffsets = PackedFloat32Array(${cols.map((_, i) => fnum(i / (cols.length - 1))).join(', ')})\ncolors = PackedColorArray(${cols.map((c) => hexRgb(c).join(', ') + ', 1').join(', ')})`);
  subs.push(`[sub_resource type="GradientTexture1D" id="GradTex_1"]\ngradient = SubResource("Gradient_1")`);
  subs.push(`[sub_resource type="ParticleProcessMaterial" id="PPM_1"]\nresource_local_to_scene = true\nemission_shape = 0\ndirection = Vector3(0, 1, 0)\nspread = ${fnum(p.spread * 90)}\ninitial_velocity_min = ${fnum(p.burstSpeed * 0.5)}\ninitial_velocity_max = ${fnum(p.burstSpeed)}\ngravity = Vector3(0, ${fnum(-p.gravity)}, 0)\ncolor_initial_ramp = SubResource("GradTex_1")`);
  subs.push(`[sub_resource type="StandardMaterial3D" id="ConfettiMat_1"]\nvertex_color_use_as_albedo = true\ncull_mode = 2`);
  subs.push(`[sub_resource type="QuadMesh" id="Quad_1"]\nresource_local_to_scene = true\nmaterial = SubResource("ConfettiMat_1")\nsize = Vector2(${fnum(p.pieceSize)}, ${fnum(p.pieceSize * 0.5)})`);

  const tail = [
    `[node name="TriggerArea" type="Area3D" parent="."]\ntransform = ${xf(0, top + 0.5, 0)}`,
    `[node name="Shape" type="CollisionShape3D" parent="TriggerArea"]\nshape = SubResource("TriggerShape")`,
    `[node name="Confetti" type="GPUParticles3D" parent="."]\ntransform = ${xf(p.burstOrigin[0], top + p.burstOrigin[1], p.burstOrigin[2])}\nemitting = false\namount = ${p.count}\nprocess_material = SubResource("PPM_1")\ndraw_pass_1 = SubResource("Quad_1")\nlifetime = ${fnum(p.lifetime)}\none_shot = true\nexplosiveness = 1.0\nuse_fixed_seed = true\nseed = ${p.seed}`,
  ];

  const loadSteps = 1 + subs.length + 1;
  const tscn = [
    `[gd_scene load_steps=${loadSteps} format=3]`,
    '',
    '[ext_resource type="Script" path="res://confetti_victory_pedestal.gd" id="1_script"]',
    '',
    subs.join('\n\n'),
    '',
    '[node name="ConfettiVictoryPedestal" type="Node3D"]\nscript = ExtResource("1_script")',
    '[node name="Podium" type="Node3D" parent="."]',
    nodes.join('\n\n'),
    tail.join('\n\n'),
    '',
  ].join('\n\n');

  const decl = Object.entries(schema).map(([k, s]) => {
    const v = p[k];
    const n = snake(k);
    if (s.type === 'integer') return `@export var ${n}: int = ${v}`;
    if (s.type === 'number') return `@export var ${n}: float = ${gdnum(v)}`;
    if (s.type === 'boolean') return `@export var ${n}: bool = ${v}`;
    if (s.type === 'color') return `@export var ${n}: Color = Color("${v}")`;
    if (s.type === 'vec3') return `@export var ${n}: Vector3 = Vector3(${v.map(fnum).join(', ')})`;
    return `@export var ${n}: String = "${v}"`;
  });
  const pal = Object.entries(PALETTES).map(([k, a]) => `\t"${k}": [${a.map((c) => `Color("${c}")`).join(', ')}],`);

  const gd = `# SPDX-License-Identifier: Apache-2.0
# confetti_victory_pedestal -- WishGraph v2 (Godot 4.4.1)
extends Node3D

const PALETTES: Dictionary = {
${pal.join('\n')}
}

${decl.join('\n')}

@onready var _podium: Node3D = $Podium
@onready var _confetti: GPUParticles3D = $Confetti
@onready var _area: Area3D = $TriggerArea

var _pulse_t: float = -1.0
var _auto_done: bool = false


func _ready() -> void:
	_apply_layout()
	_apply_particles()
	_area.body_entered.connect(_on_body_entered)


func _heights() -> Array[float]:
	return [first_height, maxf(0.1, first_height - height_step), maxf(0.1, first_height - 2.0 * height_step)]


func _apply_layout() -> void:
	var gap: float = podium_width * 1.05
	var xs: Array[float] = [0.0, -gap, gap]
	var hs: Array[float] = _heights()
	for i in 3:
		var body := _podium.get_child(i) as StaticBody3D
		body.position = Vector3(xs[i], hs[i] * 0.5, 0.0)
		var size := Vector3(podium_width, hs[i], podium_width)
		((body.get_node("Mesh") as MeshInstance3D).mesh as BoxMesh).size = size
		((body.get_node("Shape") as CollisionShape3D).shape as BoxShape3D).size = size
		var mat := StandardMaterial3D.new()
		mat.albedo_color = base_color
		(body.get_node("Mesh") as MeshInstance3D).set_surface_override_material(0, mat)
	_confetti.position = Vector3(0.0, hs[0], 0.0) + burst_origin


func _apply_particles() -> void:
	_confetti.amount = piece_count
	_confetti.lifetime = confetti_lifetime
	_confetti.one_shot = true
	_confetti.explosiveness = 1.0
	_confetti.use_fixed_seed = true
	_confetti.seed = confetti_seed
	var ppm := _confetti.process_material as ParticleProcessMaterial
	ppm.gravity = Vector3(0.0, -gravity, 0.0)
	ppm.initial_velocity_min = burst_speed * 0.5
	ppm.initial_velocity_max = burst_speed
	ppm.spread = spread * 90.0
	var cols: Array = PALETTES.get(palette_name, PALETTES["rainbow"])
	var offs := PackedFloat32Array()
	var cs := PackedColorArray()
	for i in cols.size():
		offs.append(float(i) / float(maxi(cols.size() - 1, 1)))
		cs.append(cols[i])
	var grad := Gradient.new()
	grad.offsets = offs
	grad.colors = cs
	var tex := GradientTexture1D.new()
	tex.gradient = grad
	ppm.color_initial_ramp = tex
	((_confetti.draw_pass_1 as QuadMesh)).size = Vector2(piece_size, piece_size * 0.5)


func trigger() -> void:
	_confetti.restart()
	_confetti.emitting = true
	_pulse_t = 0.0


func _on_body_entered(_body: Node3D) -> void:
	if _pulse_t < 0.0:
		trigger()


func _physics_process(delta: float) -> void:
	if auto_trigger and not _auto_done:
		_auto_done = true
		trigger()
	if _pulse_t < 0.0:
		return
	_pulse_t += delta
	var k: float = sin(PI * clampf(_pulse_t / pulse_duration, 0.0, 1.0))
	_podium.scale = Vector3.ONE * (1.0 + pulse_scale * k)
	if _pulse_t >= pulse_duration:
		_pulse_t = -1.0
		_podium.scale = Vector3.ONE
`;
  return { tscn, gd };
}

export default { meta, schema, autodoc, validate, buildThree, emitGodot };
