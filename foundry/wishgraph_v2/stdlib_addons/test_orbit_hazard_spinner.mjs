// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import mod, { meta, schema, autodoc, validate, buildThree, emitGodot } from './orbit_hazard_spinner.mjs';

// Minimal hand-written THREE stub.
class Vector3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
}
class Object3D {
  constructor() { this.children = []; this.position = new Vector3(); this.rotation = { x: 0, y: 0, z: 0 }; this.userData = {}; this.name = ''; }
  add(...c) { this.children.push(...c); return this; }
}
class Group extends Object3D {}
class Mesh extends Object3D {
  constructor(geometry, material) { super(); this.geometry = geometry; this.material = material; }
}
const geo = (kind) => class { constructor(...args) { this.kind = kind; this.args = args; } };
const THREE = {
  Group, Mesh, Vector3,
  BoxGeometry: geo('Box'), SphereGeometry: geo('Sphere'), CylinderGeometry: geo('Cylinder'), TorusGeometry: geo('Torus'),
  MeshStandardMaterial: class { constructor(o = {}) { Object.assign(this, o); } },
};
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} !~ ${b}`);

// Module shape
assert.equal(meta.id, 'orbit_hazard_spinner');
assert.equal(meta.version, '2.0.0');
assert.ok(Object.keys(schema).length >= 6);
assert.ok(typeof autodoc === 'string' && autodoc.includes('arm_count') && autodoc.includes('Godot'));
assert.deepEqual(Object.keys(mod).sort(), ['autodoc', 'buildThree', 'emitGodot', 'meta', 'schema', 'validate']);

// Defaults validate
const d = validate();
assert.equal(d.ok, true);
assert.deepEqual(d.errors, []);
for (const [k, s] of Object.entries(schema)) assert.deepEqual(d.params[k], s.default, k);

// Clamping and invalid input never throw
const c = validate({ arm_count: 99.4, orbit_radius: -5, angular_speed: 1e9, hazard_color: '#ABCDEF', hub_position: [1, 2, 3] });
assert.equal(c.ok, true);
assert.equal(c.params.arm_count, 12);
assert.equal(c.params.orbit_radius, schema.orbit_radius.min);
assert.equal(c.params.angular_speed, schema.angular_speed.max);
assert.equal(c.params.hazard_color, '#abcdef');
const bad = validate({ axis: 'w', hazard_color: 'red', damage: 'lots', hub_position: [1, 'a', 3], arm_count: NaN, bogus: 1 });
assert.equal(bad.ok, false);
assert.equal(bad.errors.length, 5);
assert.equal(bad.params.axis, 'y');
assert.equal(bad.params.damage, 10);
assert.equal('bogus' in bad.params, false);
for (const junk of [null, 42, 'x', [], undefined]) assert.doesNotThrow(() => validate(junk));
assert.equal(validate(null).ok, false);

// buildThree structure
const g = buildThree(THREE, { arm_count: 4, orbit_radius: 4, angular_speed: 2, hub_position: [10, 0, 0] });
assert.ok(g instanceof Group);
assert.equal(g.userData.wishgraph.id, 'orbit_hazard_spinner');
assert.equal(g.userData.wishgraph.params.arm_count, 4);
assert.equal(typeof g.userData.update, 'function');
assert.equal(g.children.length, 1 + 4 * 2); // hub + (arm + hazard) per arm
assert.equal(g.position.x, 10);
const hz0 = g.children.find((o) => o.name === 'Hazard0');
near(hz0.position.x, 4);
near(hz0.position.z, 0);
assert.equal(hz0.children.length, 7); // sphere + 6 spikes
const blade = buildThree(THREE, { hazard_kind: 'blade', arm_count: 2 });
assert.equal(blade.children.find((o) => o.name === 'Hazard0').children.length, 1);

// One update step: 0.5s at 2 rad/s => 1 rad about y; right-handed => z = -r sin(1)
const target = { position: { x: 10 + 4 * Math.cos(1), y: 0, z: -4 * Math.sin(1) }, radius: 0.2, hp: 100, applyDamage(a) { this.hp -= a; } };
const far = { position: { x: 500, y: 0, z: 0 }, applyDamage() { throw new Error('should not be hit'); } };
const hits = g.userData.update(0.5, { targets: [target, far] });
near(hz0.position.x, 4 * Math.cos(1));
near(hz0.position.z, -4 * Math.sin(1));
assert.equal(hits.length, 1);
assert.equal(hits[0].target, target);
assert.equal(hits[0].hazardIndex, 0);
assert.equal(target.hp, 90);
// cooldown blocks repeat hit, then expires
g.userData.update(0.0, { targets: [target] });
assert.equal(target.hp, 90);
g.userData.update(0.6, { targets: [{ ...target, position: { x: 999, y: 0, z: 0 } }] });
assert.equal(g.userData.state.cooldowns.has(target), false);
// bad dt does not throw or move
assert.doesNotThrow(() => g.userData.update(NaN));

// Axis variants orbit in the correct plane
for (const [axis, comp] of [['x', 'x'], ['z', 'z']]) {
  const ga = buildThree(THREE, { axis, arm_count: 1, orbit_radius: 3 });
  ga.userData.update(Math.PI / 2 / 1.5); // 90 degrees at default speed 1.5
  near(ga.children.find((o) => o.name === 'Hazard0').position[comp], 0);
}

// Determinism with jitter seed
const j1 = buildThree(THREE, { arm_count: 5, phase_jitter: 1, seed: 7 });
const j2 = buildThree(THREE, { arm_count: 5, phase_jitter: 1, seed: 7 });
const posOf = (grp) => grp.children.filter((o) => o.name.startsWith('Hazard')).map((o) => [o.position.x, o.position.y, o.position.z]);
assert.deepEqual(posOf(j1), posOf(j2));
assert.notDeepEqual(posOf(j1), posOf(buildThree(THREE, { arm_count: 5, phase_jitter: 1, seed: 8 })));

// emitGodot
const out = emitGodot({ arm_count: 3, axis: 'z', hazard_kind: 'blade' });
assert.ok(out.tscn.startsWith('[gd_scene load_steps='));
assert.match(out.tscn.split('\n')[0], /^\[gd_scene load_steps=\d+ format=3\]$/);
for (const cls of ['Node3D', 'Area3D', 'CollisionShape3D', 'MeshInstance3D', 'AnimatableBody3D']) {
  assert.ok(out.tscn.includes(`type="${cls}"`), cls);
}
assert.equal((out.tscn.match(/type="Area3D"/g) || []).length, 3);
assert.ok(out.tscn.includes('[ext_resource type="Script"'));
assert.ok(out.tscn.includes('script = ExtResource('));
const subCount = (out.tscn.match(/^\[sub_resource /gm) || []).length;
assert.equal(Number(out.tscn.match(/load_steps=(\d+)/)[1]), subCount + 2);
assert.ok(out.gd.startsWith('# SPDX-License-Identifier: Apache-2.0'));
assert.ok(out.gd.includes('extends Node3D'));
assert.ok(out.gd.includes('@export var arm_count: int = 3'));
assert.ok(out.gd.includes('func _physics_process(delta: float) -> void:'));
assert.deepEqual(emitGodot({ arm_count: 3, axis: 'z', hazard_kind: 'blade' }), out);
assert.notEqual(emitGodot({ arm_count: 4 }).tscn, out.tscn);

console.log('PASS orbit_hazard_spinner: all tests ok');
