// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
// WishGraph v2 primitive: day_night_sky_rig
// Sun/moon directional light rig driven by time-of-day with keyframed sky/ambient colors.

export const meta = {
  id: 'day_night_sky_rig',
  version: '2.0.0',
  title: 'Day/Night Sky Rig',
  tags: ['sky', 'lighting', 'time-of-day', 'environment', 'sun', 'moon'],
};

export const schema = {
  dayLengthSeconds: { type: 'number', default: 120, min: 1, max: 86400, doc: 'Real seconds for one full 24h in-game day.' },
  startHour: { type: 'number', default: 6, min: 0, max: 24, doc: 'In-game hour (0-24) at which the simulation starts.' },
  axialTilt: { type: 'number', default: 23.5, min: 0, max: 90, doc: 'Tilt of the sun orbit plane, in degrees.' },
  sunIntensity: { type: 'number', default: 1.2, min: 0, max: 10, doc: 'Peak directional light energy of the sun.' },
  moonIntensity: { type: 'number', default: 0.25, min: 0, max: 5, doc: 'Peak directional light energy of the moon.' },
  ambientStrength: { type: 'number', default: 0.6, min: 0, max: 5, doc: 'Multiplier applied to the interpolated ambient color.' },
  orbitRadius: { type: 'number', default: 100, min: 1, max: 100000, doc: 'Distance of the sun and moon discs from the origin (Three target).' },
  sunColor: { type: 'color', default: '#fff2d6', doc: 'Color of the sun light, as #rrggbb.' },
  paused: { type: 'boolean', default: false, doc: 'When true, time of day does not advance.' },
};

export const autodoc = `# day_night_sky_rig

A sun and moon directional light rig driven by time-of-day. The sun travels a
tilted circular orbit (rises east +X at 06:00, zenith at 12:00, sets west -X at
18:00); the moon sits opposite. Sky and ambient colors are interpolated between
hourly keyframes (wrapping at midnight). Light energy fades smoothly around the horizon.

## Parameters
- dayLengthSeconds (number, 1..86400, default 120): real seconds per 24h day.
- startHour (number, 0..24, default 6): starting in-game hour.
- axialTilt (number, 0..90, default 23.5): orbit plane tilt in degrees.
- sunIntensity (number, 0..10, default 1.2): peak sun light energy.
- moonIntensity (number, 0..5, default 0.25): peak moon light energy.
- ambientStrength (number, 0..5, default 0.6): ambient color multiplier.
- orbitRadius (number, 1..100000, default 100): sun/moon distance (Three target).
- sunColor (color, default #fff2d6): sun light color.
- paused (boolean, default false): freeze time of day.

## Pure functions
- sunDirection(hour, axialTilt = 23.5) -> {x,y,z} unit vector pointing toward the sun.
- skyColor(hour) -> {r,g,b} in 0..1.
- ambientColor(hour) -> {r,g,b} in 0..1.

## Usage (Three.js)
  const rig = mod.buildThree(THREE, { dayLengthSeconds: 90 });
  scene.add(rig);
  // each frame: rig.userData.update(dt, { scene })
  // rig.userData.state = { hour, sky, ambient, sunDir }

## Usage (Godot 4.4.1)
  const { tscn, gd } = mod.emitGodot(params);
  // save tscn as day_night_sky_rig.tscn and gd as day_night_sky_rig.gd (res://).
  // Nodes: Node3D root, DirectionalLight3D Sun, DirectionalLight3D Moon, WorldEnvironment.
  // _physics_process advances time; params are @export vars.
`;

// ---- keyframes: [hour, [sky r,g,b], [ambient r,g,b]] ; 24 mirrors 0 ----
const KEYS = [
  [0, [0.02, 0.03, 0.09], [0.08, 0.10, 0.20]],
  [5, [0.05, 0.06, 0.16], [0.10, 0.12, 0.24]],
  [6, [0.95, 0.55, 0.35], [0.60, 0.45, 0.40]],
  [8, [0.55, 0.75, 0.95], [0.70, 0.75, 0.85]],
  [12, [0.35, 0.65, 1.00], [0.85, 0.88, 0.95]],
  [16, [0.45, 0.70, 0.95], [0.80, 0.82, 0.90]],
  [18, [0.95, 0.45, 0.25], [0.65, 0.45, 0.40]],
  [19.5, [0.35, 0.20, 0.40], [0.30, 0.25, 0.38]],
  [21, [0.06, 0.07, 0.18], [0.12, 0.14, 0.26]],
  [24, [0.02, 0.03, 0.09], [0.08, 0.10, 0.20]],
];

const clampN = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const wrapHour = (h) => ((h % 24) + 24) % 24;
const smoothstep = (a, b, x) => {
  const t = clampN((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

function sample(hour, idx) {
  const h = wrapHour(Number.isFinite(hour) ? hour : 0);
  let i = 0;
  while (i < KEYS.length - 2 && h >= KEYS[i + 1][0]) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  const t = clampN((h - a[0]) / (b[0] - a[0]), 0, 1);
  return {
    r: a[idx][0] + (b[idx][0] - a[idx][0]) * t,
    g: a[idx][1] + (b[idx][1] - a[idx][1]) * t,
    b: a[idx][2] + (b[idx][2] - a[idx][2]) * t,
  };
}

export function skyColor(hour) { return sample(hour, 1); }
export function ambientColor(hour) { return sample(hour, 2); }

export function sunDirection(hour, axialTilt = 23.5) {
  const a = ((wrapHour(Number.isFinite(hour) ? hour : 0) - 6) / 24) * Math.PI * 2;
  const t = (clampN(Number.isFinite(axialTilt) ? axialTilt : 0, 0, 90) * Math.PI) / 180;
  return { x: Math.cos(a), y: Math.sin(a) * Math.cos(t), z: Math.sin(a) * Math.sin(t) };
}

const sunFactor = (dirY) => smoothstep(-0.05, 0.25, dirY);
const moonFactor = (dirY) => smoothstep(-0.05, 0.25, -dirY);

export function validate(params = {}) {
  const errors = [];
  const src = params && typeof params === 'object' && !Array.isArray(params) ? params : {};
  if (src !== params && params !== undefined && params !== null) errors.push('params must be an object');
  const out = {};
  for (const [name, spec] of Object.entries(schema)) {
    let v = src[name];
    if (v === undefined) { out[name] = spec.default; continue; }
    if (spec.type === 'number') {
      if (typeof v !== 'number' || !Number.isFinite(v)) {
        errors.push(`${name}: expected finite number`);
        v = spec.default;
      } else if (v < spec.min || v > spec.max) {
        errors.push(`${name}: ${v} clamped to [${spec.min}, ${spec.max}]`);
        v = clampN(v, spec.min, spec.max);
      }
    } else if (spec.type === 'boolean') {
      if (typeof v !== 'boolean') { errors.push(`${name}: expected boolean`); v = spec.default; }
    } else if (spec.type === 'color') {
      if (typeof v !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(v)) { errors.push(`${name}: expected #rrggbb`); v = spec.default; }
    }
    out[name] = v;
  }
  return { ok: errors.length === 0, errors, params: out };
}

const hexToInt = (hex) => parseInt(hex.slice(1), 16);
const rgbToInt = (c) => (Math.round(c.r * 255) << 16) | (Math.round(c.g * 255) << 8) | Math.round(c.b * 255);

export function buildThree(THREE, params = {}) {
  const p = validate(params).params;
  const g = new THREE.Group();
  g.name = 'DayNightSkyRig';

  const skyMat = new THREE.MeshStandardMaterial({ color: rgbToInt(skyColor(p.startHour)), side: THREE.BackSide });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(p.orbitRadius * 4, 16, 12), skyMat);
  sky.name = 'SkyDome';
  const sunLight = new THREE.DirectionalLight(hexToInt(p.sunColor), p.sunIntensity);
  sunLight.name = 'Sun';
  const moonLight = new THREE.DirectionalLight(0x9db4ff, p.moonIntensity);
  moonLight.name = 'Moon';
  const ambient = new THREE.AmbientLight(0xffffff, p.ambientStrength);
  ambient.name = 'Ambient';
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(p.orbitRadius * 0.06, 12, 8),
    new THREE.MeshStandardMaterial({ color: hexToInt(p.sunColor) }));
  sunDisc.name = 'SunDisc';
  const moonDisc = new THREE.Mesh(new THREE.SphereGeometry(p.orbitRadius * 0.04, 12, 8),
    new THREE.MeshStandardMaterial({ color: 0xdfe6ff }));
  moonDisc.name = 'MoonDisc';
  for (const o of [sky, sunLight, moonLight, ambient, sunDisc, moonDisc]) g.add(o);

  const state = { hour: wrapHour(p.startHour), sky: skyColor(p.startHour), ambient: ambientColor(p.startHour), sunDir: sunDirection(p.startHour, p.axialTilt) };

  function apply(ctx) {
    const d = sunDirection(state.hour, p.axialTilt);
    const r = p.orbitRadius;
    state.sunDir = d;
    state.sky = skyColor(state.hour);
    state.ambient = ambientColor(state.hour);
    sunLight.position.set(d.x * r, d.y * r, d.z * r);
    moonLight.position.set(-d.x * r, -d.y * r, -d.z * r);
    sunDisc.position.set(d.x * r, d.y * r, d.z * r);
    moonDisc.position.set(-d.x * r, -d.y * r, -d.z * r);
    sunLight.intensity = p.sunIntensity * sunFactor(d.y);
    moonLight.intensity = p.moonIntensity * moonFactor(d.y);
    sunDisc.visible = d.y > -0.05;
    moonDisc.visible = d.y < 0.05;
    skyMat.color.setRGB(state.sky.r, state.sky.g, state.sky.b);
    ambient.color.setRGB(state.ambient.r, state.ambient.g, state.ambient.b);
    ambient.intensity = p.ambientStrength;
    const bg = ctx && ctx.scene && ctx.scene.background;
    if (bg && typeof bg.setRGB === 'function') bg.setRGB(state.sky.r, state.sky.g, state.sky.b);
  }

  g.userData.wishgraph = { id: meta.id, params: p };
  g.userData.state = state;
  g.userData.update = (dt, ctx) => {
    const step = Number.isFinite(dt) && dt > 0 ? dt : 0;
    if (!p.paused) state.hour = wrapHour(state.hour + (step * 24) / p.dayLengthSeconds);
    apply(ctx);
    return state;
  };
  apply(null);
  return g;
}

const f = (n) => (Number.isInteger(n) ? n.toFixed(1) : String(n));
const col = (c) => `Color(${f(c[0])}, ${f(c[1])}, ${f(c[2])})`;

export function emitGodot(params = {}) {
  const p = validate(params).params;
  const keyArr = (idx) => KEYS.map((k) => `\t[${f(k[0])}, ${col(k[idx])}]`).join(',\n');
  const sc = parseInt(p.sunColor.slice(1), 16);
  const sunCol = `Color(${f(+(((sc >> 16) & 255) / 255).toFixed(4))}, ${f(+(((sc >> 8) & 255) / 255).toFixed(4))}, ${f(+((sc & 255) / 255).toFixed(4))})`;

  const tscn = `[gd_scene load_steps=5 format=3]

[ext_resource type="Script" path="res://day_night_sky_rig.gd" id="1_dnsr"]

[sub_resource type="ProceduralSkyMaterial" id="ProceduralSkyMaterial_1"]

[sub_resource type="Sky" id="Sky_1"]
sky_material = SubResource("ProceduralSkyMaterial_1")

[sub_resource type="Environment" id="Environment_1"]
background_mode = 2
sky = SubResource("Sky_1")
ambient_light_source = 2

[node name="DayNightSkyRig" type="Node3D"]
script = ExtResource("1_dnsr")
day_length_seconds = ${f(p.dayLengthSeconds)}
start_hour = ${f(p.startHour)}
axial_tilt = ${f(p.axialTilt)}
sun_intensity = ${f(p.sunIntensity)}
moon_intensity = ${f(p.moonIntensity)}
ambient_strength = ${f(p.ambientStrength)}
sun_color = ${sunCol}
paused = ${p.paused}

[node name="Sun" type="DirectionalLight3D" parent="."]
light_energy = ${f(p.sunIntensity)}
shadow_enabled = true

[node name="Moon" type="DirectionalLight3D" parent="."]
light_color = Color(0.62, 0.71, 1.0, 1)
light_energy = ${f(p.moonIntensity)}

[node name="WorldEnvironment" type="WorldEnvironment" parent="."]
environment = SubResource("Environment_1")
`;

  const gd = `# SPDX-License-Identifier: Apache-2.0
# WishGraph v2 day_night_sky_rig (Godot 4.4.1)
extends Node3D

@export var day_length_seconds: float = ${f(p.dayLengthSeconds)}
@export var start_hour: float = ${f(p.startHour)}
@export var axial_tilt: float = ${f(p.axialTilt)}
@export var sun_intensity: float = ${f(p.sunIntensity)}
@export var moon_intensity: float = ${f(p.moonIntensity)}
@export var ambient_strength: float = ${f(p.ambientStrength)}
@export var sun_color: Color = ${sunCol}
@export var paused: bool = ${p.paused}

# [hour, Color] keyframes; 24.0 mirrors 0.0 so interpolation wraps at midnight.
const SKY_KEYS: Array = [
${keyArr(1)}
]
const AMBIENT_KEYS: Array = [
${keyArr(2)}
]

var hour: float = 0.0

@onready var sun: DirectionalLight3D = $Sun
@onready var moon: DirectionalLight3D = $Moon
@onready var world_env: WorldEnvironment = $WorldEnvironment


func _ready() -> void:
\thour = fposmod(start_hour, 24.0)
\t_apply()


func sun_direction(h: float, tilt_deg: float) -> Vector3:
\tvar a: float = (fposmod(h, 24.0) - 6.0) / 24.0 * TAU
\tvar t: float = deg_to_rad(clampf(tilt_deg, 0.0, 90.0))
\treturn Vector3(cos(a), sin(a) * cos(t), sin(a) * sin(t))


func _sample(keys: Array, h: float) -> Color:
\tvar hh: float = fposmod(h, 24.0)
\tvar i: int = 0
\twhile i < keys.size() - 2 and hh >= float(keys[i + 1][0]):
\t\ti += 1
\tvar a: float = keys[i][0]
\tvar b: float = keys[i + 1][0]
\tvar t: float = clampf((hh - a) / (b - a), 0.0, 1.0)
\treturn (keys[i][1] as Color).lerp(keys[i + 1][1] as Color, t)


func sky_color(h: float) -> Color:
\treturn _sample(SKY_KEYS, h)


func ambient_color(h: float) -> Color:
\treturn _sample(AMBIENT_KEYS, h)


func _aim(light: DirectionalLight3D, toward: Vector3) -> void:
\t# A directional light shines along its -Z; look away from the body it represents.
\tvar up: Vector3 = Vector3.UP if absf(toward.y) < 0.99 else Vector3.FORWARD
\tlight.global_transform.basis = Basis.looking_at(-toward, up)


func _apply() -> void:
\tvar d: Vector3 = sun_direction(hour, axial_tilt)
\t_aim(sun, d)
\t_aim(moon, -d)
\tsun.light_color = sun_color
\tsun.light_energy = sun_intensity * smoothstep(-0.05, 0.25, d.y)
\tmoon.light_energy = moon_intensity * smoothstep(-0.05, 0.25, -d.y)
\tvar sky_c: Color = sky_color(hour)
\tvar env: Environment = world_env.environment
\tenv.ambient_light_color = ambient_color(hour)
\tenv.ambient_light_energy = ambient_strength
\tvar mat := env.sky.sky_material as ProceduralSkyMaterial
\tif mat != null:
\t\tmat.sky_top_color = sky_c
\t\tmat.sky_horizon_color = sky_c.lerp(Color.WHITE, 0.25)
\t\tmat.ground_horizon_color = sky_c.lerp(Color.WHITE, 0.25)
\t\tmat.ground_bottom_color = sky_c * 0.3


func _physics_process(delta: float) -> void:
\tif not paused:
\t\thour = fposmod(hour + delta * 24.0 / maxf(day_length_seconds, 0.001), 24.0)
\t_apply()
`;
  return { tscn, gd };
}

export default { meta, schema, autodoc, validate, buildThree, emitGodot };
