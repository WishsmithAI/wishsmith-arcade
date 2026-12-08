// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import mod, { meta, schema, autodoc, validate, buildThree, emitGodot } from './moving_platform_patrol.mjs';

// Tiny THREE stub: records children and positions.
class Vector3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
}
class Object3D {
  constructor() { this.children = []; this.position = new Vector3(); this.userData = {}; this.name = ''; }
  add(c) { this.children.push(c); return this; }
}
class Group extends Object3D {}
class Mesh extends Object3D { constructor(geometry, material) { super(); this.geometry = geometry; this.material = material; } }
class BoxGeometry { constructor(w, h, d) { this.w = w; this.h = h; this.d = d; } }
class MeshStandardMaterial { constructor(o = {}) { this.color = o.color; } }
const THREE = { Group, Mesh, BoxGeometry, MeshStandardMaterial, Vector3 };

// defaults
const dv = validate();
assert.equal(dv.ok, true);
assert.deepEqual(dv.errors, []);
for (const [k, s] of Object.entries(schema)) assert.deepEqual(dv.params[k], s.default, k);
assert.ok(Object.keys(schema).length >= 6);
assert.equal(meta.id, 'moving_platform_patrol');
assert.equal(meta.version, '2.0.0');
assert.ok(autodoc.includes('pauseTime') && autodoc.includes('Godot'));
assert.equal(mod.validate, validate);

// clamping and invalid input
const c = validate({ speed: 9999, pauseTime: -5, waypointCount: 7.2, size: [0, 100, 1] });
assert.equal(c.ok, true);
assert.equal(c.params.speed, 40);
assert.equal(c.params.pauseTime, 0);
assert.equal(c.params.waypointCount, 3);
assert.deepEqual(c.params.size, [0.1, 50, 1]);
const bad = validate({ mode: 'zigzag', speed: 'fast', color: 'red', carryRiders: 1, pointA: [1, 2] });
assert.equal(bad.ok, false);
assert.equal(bad.errors.length, 5);
assert.equal(bad.params.mode, 'pingpong');
assert.equal(bad.params.speed, 2);
assert.doesNotThrow(() => validate(null));
assert.equal(validate('x').ok, false);
assert.deepEqual(validate({ pointB: { x: 1, y: 2, z: 3 } }).params.pointB, [1, 2, 3]);

// buildThree structure
const g = buildThree(THREE, { pointB: [6, 0, 0], speed: 2, easing: 'linear', pauseTime: 0 });
assert.equal(g.children.length, 1);
assert.equal(g.userData.wishgraph.id, 'moving_platform_patrol');
assert.equal(typeof g.userData.update, 'function');
const plat = g.userData.platform;
assert.deepEqual([plat.position.x, plat.position.y, plat.position.z], [0, 0, 0]);
assert.deepEqual([plat.geometry.w, plat.geometry.h, plat.geometry.d], [4, 0.5, 4]);

// update step: linear 2 u/s, 1s -> x=2; rider on top carried, rider off platform not
const onTop = { position: { x: 1, y: 0.25, z: 0 } };
const off = { position: { x: 20, y: 0.25, z: 0 } };
g.userData.update(1, { riders: [onTop, off] });
assert.equal(plat.position.x, 2);
assert.equal(onTop.position.x, 3);
assert.equal(off.position.x, 20);
assert.equal(g.userData.state.carried, 1);
g.userData.update(1);
g.userData.update(1);
assert.equal(plat.position.x, 6);
g.userData.update(1); // pingpong returns
assert.equal(plat.position.x, 4);

// pause at ends: speed 6 over 6 units -> 1s travel, 2s pause
const gp = buildThree(THREE, { speed: 6, pauseTime: 2, easing: 'linear' });
gp.userData.update(1);
assert.equal(gp.userData.platform.position.x, 6);
gp.userData.update(1.5);
assert.equal(gp.userData.platform.position.x, 6);
gp.userData.update(1);
assert.equal(gp.userData.platform.position.x, 3);

// loop with three waypoints
const gl = buildThree(THREE, { mode: 'loop', waypointCount: 3, pointB: [4, 0, 0], pointC: [4, 0, 4], speed: 4, pauseTime: 0, easing: 'linear' });
gl.userData.update(1.5);
assert.deepEqual([gl.userData.platform.position.x, gl.userData.platform.position.z], [4, 2]);

// determinism of runtime
const a1 = buildThree(THREE, { easing: 'ease_in_out' });
const a2 = buildThree(THREE, { easing: 'ease_in_out' });
for (let i = 0; i < 10; i++) { a1.userData.update(0.3); a2.userData.update(0.3); }
assert.equal(a1.userData.platform.position.x, a2.userData.platform.position.x);

// emitGodot
const e = emitGodot({ color: '#ff0000', carryRiders: false });
assert.ok(e.tscn.startsWith('[gd_scene load_steps=5 format=3]'));
for (const cls of ['Node3D', 'AnimatableBody3D', 'CollisionShape3D', 'MeshInstance3D', 'BoxShape3D', 'BoxMesh', 'StandardMaterial3D']) {
  assert.ok(e.tscn.includes(cls), cls);
}
assert.ok(e.tscn.includes('ext_resource type="Script"') && e.tscn.includes('script = ExtResource("1_mpp")'));
assert.ok(e.tscn.includes('sync_to_physics = false'));
assert.ok(e.tscn.includes('albedo_color = Color(1, 0, 0, 1)'));
assert.ok(e.gd.startsWith('# SPDX-License-Identifier: Apache-2.0'));
assert.ok(e.gd.includes('extends AnimatableBody3D') && e.gd.includes('func _physics_process(delta: float)') && e.gd.includes('@export'));
assert.deepEqual(emitGodot({ speed: 3 }), emitGodot({ speed: 3 }));
assert.notEqual(emitGodot({ speed: 3 }).gd, emitGodot({ speed: 4 }).gd);

console.log('PASS test_moving_platform_patrol');
