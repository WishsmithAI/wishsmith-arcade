// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import mod, { meta, schema, autodoc, validate, buildThree, emitGodot, buoyantForce, waveOffset, submergedDepth } from './water_buoyancy_zone.mjs';

// ---- tiny THREE stub ----
class Vector3 { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } }
class Group {
  constructor() { this.children = []; this.position = new Vector3(); this.userData = {}; this.name = ''; }
  add(c) { this.children.push(c); return this; }
}
class Mesh {
  constructor(geometry, material) { this.geometry = geometry; this.material = material; this.position = new Vector3(); this.name = ''; this.visible = true; }
}
class BoxGeometry { constructor(w, h, d) { this.type = 'BoxGeometry'; this.args = [w, h, d]; } }
class MeshStandardMaterial { constructor(o = {}) { this.opts = o; } }
const THREE = { Group, Mesh, BoxGeometry, MeshStandardMaterial, Vector3 };

// ---- module shape ----
assert.equal(meta.id, 'water_buoyancy_zone');
assert.equal(meta.version, '2.0.0');
assert.ok(Object.keys(schema).length >= 6);
assert.ok(typeof autodoc === 'string' && autodoc.includes('water_buoyancy_zone'));
for (const k of Object.keys(schema)) assert.ok(autodoc.includes(k), `autodoc mentions ${k}`);
assert.deepEqual(Object.keys(mod).sort(), ['autodoc', 'buildThree', 'emitGodot', 'meta', 'schema', 'validate']);

// ---- validate ----
const d = validate();
assert.equal(d.ok, true);
assert.deepEqual(d.errors, []);
for (const [k, s] of Object.entries(schema)) assert.deepEqual(d.params[k], s.default, k);

const c = validate({ fluid_density: 1e9, linear_drag: -5, size: [0, 5000, 3], opacity: 7 });
assert.equal(c.ok, true);
assert.equal(c.params.fluid_density, schema.fluid_density.max);
assert.equal(c.params.linear_drag, 0);
assert.deepEqual(c.params.size, [0.1, 1000, 3]);
assert.equal(c.params.opacity, 1);

const bad = validate({ fluid_density: 'wet', wave_mode: 'tsunami', color: 'blue', size: [1, 2], show_surface: 3 });
assert.equal(bad.ok, false);
assert.equal(bad.errors.length, 5);
assert.equal(bad.params.fluid_density, 1000);
assert.equal(bad.params.wave_mode, 'sine');
assert.doesNotThrow(() => validate(null));
assert.doesNotThrow(() => validate(42));
assert.equal(validate('x').ok, false);

// ---- pure helpers ----
assert.equal(buoyantForce(2, 1000, 10, 1.5), 30000);
assert.equal(buoyantForce(-3), 0);
assert.equal(buoyantForce(NaN), 0);
assert.equal(buoyantForce(1), 1000 * 9.81);
assert.equal(submergedDepth(2, 1.5, 1), 1);
assert.equal(submergedDepth(2, 5, 1), 0);
assert.equal(submergedDepth(2, 0, 1), 1);
assert.equal(waveOffset(3, 3, 5, 1, 1, 1, 'calm'), 0);
assert.equal(waveOffset(0, 0, 0, 1, 1, 1, 'sine'), 0);
assert.ok(Math.abs(waveOffset(Math.PI / 2, 0, 0, 0.5, 1, 1, 'sine') - 0.5) < 1e-12);

// ---- buildThree ----
const zone = buildThree(THREE, { size: [8, 4, 8], wave_mode: 'calm' });
assert.equal(zone.children.length, 2);
assert.deepEqual(zone.children[0].geometry.args, [8, 4, 8]);
assert.equal(zone.children[1].name, 'Surface');
assert.equal(zone.children[1].position.y, 2);
assert.equal(zone.userData.wishgraph.id, 'water_buoyancy_zone');
assert.equal(zone.userData.wishgraph.params.size[0], 8);
assert.equal(typeof zone.userData.update, 'function');

const body = { position: new Vector3(0, 1.5, 0), velocity: new Vector3(0, 0, 0), mass: 1000 };
const rep = zone.userData.update(0.1, { bodies: [body] });
assert.equal(rep.length, 1);
assert.equal(rep[0].depth, 1);
assert.equal(rep[0].fraction, 1);
assert.equal(rep[0].force, 1000 * 9.81);
// dv = F/m*dt = 0.981, then drag factor 1 - 1.5*1*0.1 = 0.85
assert.ok(Math.abs(body.velocity.y - 0.981 * 0.85) < 1e-12);
assert.equal(zone.userData.time, 0.1);

// body outside the zone and body above the surface are untouched
const outside = { position: new Vector3(50, 1.5, 0), velocity: new Vector3(1, 1, 1), mass: 1 };
const above = { position: new Vector3(0, 10, 0), velocity: new Vector3(0, -3, 0), mass: 1 };
assert.equal(zone.userData.update(0.1, { bodies: [outside, above] }).length, 0);
assert.equal(outside.velocity.y, 1);
assert.equal(above.velocity.y, -3);

// waves move the surface slab deterministically
const wz = buildThree(THREE, { wave_amplitude: 0.5, wave_frequency: 1, wave_speed: 1, wave_mode: 'sine' });
wz.userData.update(Math.PI / 2);
assert.ok(Math.abs(wz.children[1].position.y - (2 + 0.5)) < 1e-9);

// ---- emitGodot ----
const g = emitGodot({ size: [10, 3, 6], wave_mode: 'cross', show_surface: false });
assert.ok(g.tscn.startsWith('[gd_scene load_steps=5 format=3]'));
for (const cls of ['type="Area3D"', 'type="CollisionShape3D"', 'type="MeshInstance3D"', 'BoxShape3D', 'BoxMesh', 'StandardMaterial3D']) {
  assert.ok(g.tscn.includes(cls), cls);
}
assert.ok(g.tscn.includes('script = ExtResource("1_wbz")'));
assert.ok(g.tscn.includes('[ext_resource type="Script"'));
assert.ok(g.tscn.includes('size = Vector3(10.0, 3.0, 6.0)'));
assert.ok(g.tscn.includes('wave_mode = 1'));
assert.ok(g.tscn.includes('visible = false'));
assert.equal(g.tscn.match(/^\[(ext_resource|sub_resource)/gm).length, 4);
assert.ok(g.gd.startsWith('# SPDX-License-Identifier: Apache-2.0'));
for (const s of ['extends Area3D', '@export var', '_physics_process', 'apply_central_force', 'static func buoyant_force', 'func wave_offset']) {
  assert.ok(g.gd.includes(s), s);
}
assert.deepEqual(emitGodot({ size: [10, 3, 6], wave_mode: 'cross', show_surface: false }), g);
assert.deepEqual(emitGodot(), emitGodot({}));

// ---- source hygiene ----
const src = readFileSync(new URL('./water_buoyancy_zone.mjs', import.meta.url), 'utf8');
assert.ok(src.startsWith('// SPDX-License-Identifier: Apache-2.0\n'));
assert.ok(!/https?:\/\//.test(src));
assert.ok(!/import\s.*from\s+['"]three/.test(src));

console.log('OK water_buoyancy_zone: all tests passed');
