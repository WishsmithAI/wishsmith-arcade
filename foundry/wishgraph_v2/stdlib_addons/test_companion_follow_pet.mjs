// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import mod, { meta, schema, autodoc, validate, buildThree, emitGodot } from './companion_follow_pet.mjs';

// Minimal THREE stub
class Vector3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
}
class Object3D {
  constructor() { this.children = []; this.position = new Vector3(); this.rotation = new Vector3(); this.scale = new Vector3(1, 1, 1); this.userData = {}; }
  add(c) { this.children.push(c); return this; }
}
class Group extends Object3D {}
class Mesh extends Object3D { constructor(g, m) { super(); this.geometry = g; this.material = m; } }
class Geo { constructor(...a) { this.args = a; } }
const THREE = {
  Group, Mesh, Vector3,
  BoxGeometry: class extends Geo {}, SphereGeometry: class extends Geo {}, CylinderGeometry: class extends Geo {},
  MeshStandardMaterial: class { constructor(o) { this.opts = o; } },
};

// meta / schema / default export
assert.equal(meta.id, 'companion_follow_pet');
assert.equal(meta.version, '2.0.0');
assert.ok(Object.keys(schema).length >= 6);
assert.ok(autodoc.includes('followDistance') && autodoc.includes('Godot'));
assert.deepEqual(Object.keys(mod).sort(), ['autodoc', 'buildThree', 'emitGodot', 'meta', 'schema', 'validate']);

// defaults validate
const d = validate();
assert.equal(d.ok, true);
assert.equal(d.params.model, 'anim_red_panda');
assert.equal(d.params.followDistance, 2.5);
assert.deepEqual(d.params.homePosition, [0, 0, 0]);

// clamping / invalid input never throws
const bad = validate({ followDistance: 9999, maxSpeed: 'fast', catchUp: 'warp', bodyColor: 'red', seed: 3.7, model: 'bad id!', homePosition: [1, 2], faceMovement: 'yes' });
assert.equal(bad.ok, false);
assert.equal(bad.params.followDistance, 50);
assert.equal(bad.params.maxSpeed, 6);
assert.equal(bad.params.catchUp, 'teleport');
assert.equal(bad.params.bodyColor, '#c8553d');
assert.equal(bad.params.seed, 4);
assert.equal(bad.params.model, 'anim_red_panda');
assert.deepEqual(bad.params.homePosition, [0, 0, 0]);
assert.equal(bad.params.faceMovement, true);
assert.equal(bad.errors.length, 7);
assert.doesNotThrow(() => validate(null));
assert.doesNotThrow(() => validate('x'));
assert.equal(validate({ followDistance: 0 }).params.followDistance, 0.5);

// buildThree structure
const pet = buildThree(THREE, { homePosition: [1, 0, 1], scale: 2 });
assert.equal(pet.userData.wishgraph.id, 'companion_follow_pet');
assert.equal(pet.userData.wishgraph.params.scale, 2);
assert.equal(typeof pet.userData.update, 'function');
assert.equal(pet.children.length, 1);
assert.ok(pet.children[0].children.length >= 4);
assert.equal(pet.position.x, 1);
assert.equal(pet.scale.x, 2);

// update: pet at origin follows target at (10,0,0)
const p1 = buildThree(THREE, { followDistance: 2, maxSpeed: 5, smoothing: 8, bobAmplitude: 0.1, bobFrequency: 1, seed: 1 });
const target = { x: 10, y: 0, z: 0 };
p1.userData.update(0.1, { target });
assert.ok(p1.position.x > 0 && p1.position.x < 10, 'moved toward target');
assert.ok(Math.abs(p1.position.z) < 1e-9);
for (let i = 0; i < 300; i++) p1.userData.update(0.05, { target });
const gapNow = target.x - p1.position.x;
assert.ok(Math.abs(gapNow - 2) < 0.5, `settles near follow distance, got ${gapNow}`);
assert.ok(Math.abs(p1.rotation.y - Math.PI / 2) < 0.3, 'faces target (+x)');
const bobY = p1.children[0].position.y;
assert.ok(Math.abs(bobY - 0.4) <= 0.1 + 1e-9);

// determinism
const a = buildThree(THREE, { seed: 7 }), b = buildThree(THREE, { seed: 7 });
for (let i = 0; i < 20; i++) { a.userData.update(0.016, { target }); b.userData.update(0.016, { target }); }
assert.equal(a.position.x, b.position.x);
assert.equal(a.children[0].position.y, b.children[0].position.y);

// teleport catch-up
const tp = buildThree(THREE, { catchUp: 'teleport', teleportDistance: 20, followDistance: 3 });
tp.userData.update(0.016, { target: { x: 100, y: 0, z: 0 } });
assert.equal(tp.userData.state.teleports, 1);
assert.ok(Math.abs(100 - tp.position.x) < 3.5, 'teleported near target');
const nt = buildThree(THREE, { catchUp: 'none', teleportDistance: 20 });
nt.userData.update(0.016, { target: { x: 100, y: 0, z: 0 } });
assert.equal(nt.userData.state.teleports, 0);
assert.ok(nt.position.x < 5);

// emitGodot
const g1 = emitGodot({ followDistance: 4, bodyColor: '#ff0000' });
const g2 = emitGodot({ followDistance: 4, bodyColor: '#ff0000' });
assert.deepEqual(g1, g2);
assert.ok(g1.tscn.startsWith('[gd_scene load_steps='));
assert.ok(/^\[gd_scene load_steps=\d+ format=3\]/.test(g1.tscn));
for (const cls of ['Node3D', 'MeshInstance3D', 'Area3D', 'CollisionShape3D', 'SphereMesh', 'SphereShape3D']) {
  assert.ok(g1.tscn.includes(cls), cls);
}
assert.ok(g1.tscn.includes('script = ExtResource') && g1.tscn.includes('res://companion_follow_pet.gd'));
assert.ok(g1.tscn.includes('Color(1.0000, 0.0000, 0.0000, 1)'));
assert.ok(g1.gd.startsWith('# SPDX-License-Identifier: Apache-2.0'));
assert.ok(g1.gd.includes('@export var follow_distance: float = 4'));
assert.ok(g1.gd.includes('func _physics_process(delta: float) -> void:'));
assert.ok(g1.gd.includes('extends Node3D'));
assert.notEqual(emitGodot({ followDistance: 5 }).gd, g1.gd);

console.log('companion_follow_pet: all tests passed');
