// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import mod, { meta, schema, autodoc, validate, buildThree, emitGodot, sunDirection, skyColor, ambientColor } from './day_night_sky_rig.mjs';

// ---- tiny THREE stub ----
class Vector3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
}
class Color {
  constructor(hex = 0xffffff) { this.r = ((hex >> 16) & 255) / 255; this.g = ((hex >> 8) & 255) / 255; this.b = (hex & 255) / 255; }
  setRGB(r, g, b) { this.r = r; this.g = g; this.b = b; return this; }
}
class Object3D {
  constructor() { this.children = []; this.position = new Vector3(); this.userData = {}; this.visible = true; this.name = ''; }
  add(o) { this.children.push(o); return this; }
}
class Group extends Object3D {}
class Mesh extends Object3D { constructor(geometry, material) { super(); this.geometry = geometry; this.material = material; } }
class SphereGeometry { constructor(r) { this.radius = r; } }
class MeshStandardMaterial { constructor(o = {}) { this.color = new Color(o.color); } }
class DirectionalLight extends Object3D { constructor(hex, intensity) { super(); this.color = new Color(hex); this.intensity = intensity; } }
class AmbientLight extends DirectionalLight {}
const THREE = { Group, Mesh, SphereGeometry, MeshStandardMaterial, DirectionalLight, AmbientLight, Vector3, BackSide: 1 };
const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} !~ ${b}`);

// ---- meta / schema / default export ----
assert.equal(meta.id, 'day_night_sky_rig');
assert.equal(meta.version, '2.0.0');
assert.ok(Object.keys(schema).length >= 6);
assert.ok(autodoc.includes('sunDirection') && autodoc.includes('Godot'));
assert.deepEqual(Object.keys(mod).sort(), ['autodoc', 'buildThree', 'emitGodot', 'meta', 'schema', 'validate']);

// ---- validate ----
const v0 = validate();
assert.equal(v0.ok, true);
for (const [k, s] of Object.entries(schema)) assert.equal(v0.params[k], s.default);
const bad = validate({ dayLengthSeconds: -5, startHour: 99, axialTilt: 'x', paused: 3, sunColor: 'red' });
assert.equal(bad.ok, false);
assert.equal(bad.params.dayLengthSeconds, 1);
assert.equal(bad.params.startHour, 24);
assert.equal(bad.params.axialTilt, schema.axialTilt.default);
assert.equal(bad.params.paused, false);
assert.equal(bad.params.sunColor, schema.sunColor.default);
assert.doesNotThrow(() => validate(null));
assert.doesNotThrow(() => validate('nonsense'));
assert.equal(validate('nonsense').ok, false);

// ---- pure functions ----
const noon = sunDirection(12, 0);
near(noon.y, 1); near(noon.x, 0, 1e-9);
const rise = sunDirection(6, 23.5);
near(rise.x, 1); near(rise.y, 0, 1e-9);
near(sunDirection(18).x, -1);
assert.ok(sunDirection(0).y < 0);
for (const h of [0, 3.3, 7.7, 12, 20.1]) {
  const d = sunDirection(h, 40);
  near(Math.hypot(d.x, d.y, d.z), 1);
}
assert.deepEqual(sunDirection(30), sunDirection(6));
assert.deepEqual(skyColor(0), skyColor(24));
assert.deepEqual(skyColor(-12), skyColor(12));
const mid = skyColor(7), a6 = skyColor(6), a8 = skyColor(8);
near(mid.r, (a6.r + a8.r) / 2); near(mid.b, (a6.b + a8.b) / 2);
assert.ok(skyColor(12).b > skyColor(0).b * 3);
assert.ok(ambientColor(12).r > ambientColor(0).r);
assert.deepEqual(skyColor(NaN), skyColor(0));

// ---- buildThree ----
const g = buildThree(THREE, { dayLengthSeconds: 24, startHour: 6, axialTilt: 0, orbitRadius: 100 });
assert.ok(g instanceof Group);
assert.equal(g.children.length, 6);
assert.equal(g.userData.wishgraph.id, 'day_night_sky_rig');
assert.equal(g.userData.wishgraph.params.dayLengthSeconds, 24);
assert.equal(typeof g.userData.update, 'function');
const sun = g.children.find((c) => c.name === 'Sun');
const moon = g.children.find((c) => c.name === 'Moon');
const dome = g.children.find((c) => c.name === 'SkyDome');
near(sun.position.x, 100); near(sun.intensity, 1.2 * (1 / 6) ** 2 * (3 - 2 / 6), 1e-9); // dir.y = 0 at 06:00 -> smoothstep(-0.05, 0.25, 0)
// dayLength 24s -> 1 hour per second; 6 seconds => noon
const st = g.userData.update(6, {});
near(st.hour, 12);
near(sun.position.y, 100); near(sun.position.x, 0, 1e-9);
near(sun.intensity, 1.2);
near(moon.intensity, 0);
near(moon.position.y, -100);
near(dome.material.color.b, skyColor(12).b);
// determinism
const g2 = buildThree(THREE, { dayLengthSeconds: 24, startHour: 6, axialTilt: 0, orbitRadius: 100 });
g2.userData.update(6, {});
assert.deepEqual(g2.userData.state, g.userData.state);
// night: moon bright, sun dark
g.userData.update(12, {});
near(g.userData.state.hour, 0);
assert.equal(sun.intensity, 0);
near(moon.intensity, 0.25);
// paused + bad dt
const gp = buildThree(THREE, { paused: true, startHour: 9 });
gp.userData.update(50, {});
near(gp.userData.state.hour, 9);
assert.doesNotThrow(() => g.userData.update(NaN));
// ctx.scene background updated
const scene = { background: new Color(0) };
g.userData.update(0, { scene });
near(scene.background.b, g.userData.state.sky.b);

// ---- emitGodot ----
const out = emitGodot({ dayLengthSeconds: 90, startHour: 8, paused: true });
assert.ok(out.tscn.startsWith('[gd_scene load_steps=5 format=3]'));
for (const cls of ['type="Node3D"', 'type="DirectionalLight3D"', 'type="WorldEnvironment"', 'type="Environment"', 'type="ProceduralSkyMaterial"']) {
  assert.ok(out.tscn.includes(cls), cls);
}
assert.ok(out.tscn.includes('[ext_resource type="Script"') && out.tscn.includes('script = ExtResource('));
assert.ok(out.tscn.includes('day_length_seconds = 90.0') && out.tscn.includes('paused = true'));
assert.ok(out.gd.startsWith('# SPDX-License-Identifier: Apache-2.0'));
assert.ok(out.gd.includes('extends Node3D') && out.gd.includes('@export var day_length_seconds: float = 90.0'));
assert.ok(out.gd.includes('func _physics_process(delta: float) -> void:'));
assert.ok(out.gd.includes('func sun_direction(') && out.gd.includes('func sky_color('));
assert.deepEqual(emitGodot({ dayLengthSeconds: 90, startHour: 8, paused: true }), out);
assert.notDeepEqual(emitGodot({ dayLengthSeconds: 91 }), out);

console.log('PASS day_night_sky_rig: all assertions ok');
