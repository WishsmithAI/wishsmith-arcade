// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import mod, { meta, schema, autodoc, validate, buildThree, emitGodot, createSim } from './pushable_sokoban_block.mjs';

// ---- minimal THREE stub ----
class Vec3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
}
class Obj {
  constructor() { this.children = []; this.position = new Vec3(); this.userData = {}; this.name = ''; }
  add(c) { this.children.push(c); return this; }
}
class Group extends Obj {}
class Mesh extends Obj { constructor(geometry, material) { super(); this.geometry = geometry; this.material = material; } }
class BoxGeometry { constructor(w, h, d) { this.w = w; this.h = h; this.d = d; } }
class MeshStandardMaterial { constructor(o = {}) { Object.assign(this, o); } }
const THREE = { Group, Mesh, BoxGeometry, MeshStandardMaterial, Vector3: Vec3 };
const byName = (g, n) => g.children.find((c) => c.name === n);
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} !~ ${b}`);

// ---- module shape ----
assert.equal(meta.id, 'pushable_sokoban_block');
assert.equal(meta.version, '2.0.0');
assert.ok(Object.keys(schema).length >= 6);
assert.ok(autodoc.includes('pushDuration') && autodoc.includes('Godot'));
assert.equal(mod.validate, validate);

// ---- validate ----
const d = validate();
assert.equal(d.ok, true);
assert.deepEqual(d.errors, []);
for (const [k, s] of Object.entries(schema)) assert.deepEqual(d.params[k], s.default, k);

const c = validate({ cols: 4, startX: 99, gridSize: -3, pushDuration: 1e9, goalZ: '3', easing: 'cubic' });
assert.equal(c.params.startX, 3);
assert.equal(c.params.gridSize, schema.gridSize.min);
assert.equal(c.params.pushDuration, schema.pushDuration.max);
assert.equal(c.params.goalZ, 3);
assert.equal(c.params.easing, 'cubic');

const bad = validate({ cols: 'abc', easing: 'wobble', blockColor: 'red', lockOnGoal: 'yes', walls: '1:1,oops' });
assert.equal(bad.ok, false);
assert.ok(bad.errors.length >= 5);
assert.equal(bad.params.cols, 8);
assert.equal(bad.params.easing, 'smooth');
assert.equal(bad.params.walls, '1:1');
for (const junk of [null, 42, 'x', [], { startX: NaN }]) assert.doesNotThrow(() => validate(junk));
assert.equal(validate({ startX: 3, startZ: 5 }).ok, false); // start inside default wall

// ---- buildThree structure ----
const g = buildThree(THREE);
assert.ok(g instanceof Group);
assert.equal(g.userData.wishgraph.id, 'pushable_sokoban_block');
assert.equal(g.userData.wishgraph.params.cols, 8);
assert.equal(typeof g.userData.update, 'function');
assert.ok(byName(g, 'Block') && byName(g, 'GoalCell') && byName(g, 'Wall_3_5') && byName(g, 'OtherBlock_6_6'));
const blk = byName(g, 'Block');
near(blk.position.x, 2); near(blk.position.z, 2); near(blk.position.y, 0.45);
near(byName(g, 'GoalCell').position.x, 5);

// ---- one update step: half-way slide, then arrival ----
let st = g.userData.update(0.09, { push: 'east' });
assert.equal(st.moving, true);
near(blk.position.x, 2.5); // smooth(0.5) = 0.5
assert.deepEqual(g.userData.update(0.0, { push: 'east' }).cell, { x: 2, z: 2 }); // push ignored mid-slide
st = g.userData.update(0.1);
assert.equal(st.moving, false);
assert.deepEqual(st.cell, { x: 3, z: 2 });
near(blk.position.x, 3);
g.userData.update(1, { push: 'east' });
st = g.userData.update(1, { push: [1, 0] });
assert.deepEqual(st.cell, { x: 5, z: 2 });
assert.equal(st.onGoal, true);
assert.equal(g.userData.sokoban.goalCount, 1);
assert.equal(blk.userData.onGoal, true);

// ---- blocking: bounds, walls, other blocks, occupied, lock ----
const edge = createSim({ startX: 0, startZ: 0 });
assert.equal(edge.tryPush('west'), false);
assert.equal(edge.tryPush('north'), false);
assert.equal(edge.tryPush('diagonal'), false);
assert.equal(edge.blockedCount, 2);
const wall = createSim({ startX: 3, startZ: 4 });
assert.equal(wall.tryPush('south'), false); // wall at 3:5
assert.equal(wall.tryPush('north'), true);
const other = createSim({ startX: 5, startZ: 6 });
assert.equal(other.tryPush({ dx: 1, dz: 0 }), false); // other block at 6:6
const occ = createSim({ startX: 1, startZ: 1 });
assert.equal(occ.tryPush('east', [[2, 1]]), false);
assert.equal(occ.tryPush('east', [{ x: 9, z: 9 }]), true);
const lock = createSim({ startX: 4, startZ: 2, lockOnGoal: true });
lock.tryPush('east'); lock.step(1);
assert.equal(lock.onGoal, true);
assert.equal(lock.tryPush('east'), false);

// ---- emitGodot ----
const out = emitGodot();
assert.ok(out.tscn.startsWith('[gd_scene load_steps=11 format=3]'));
for (const cls of ['Node3D', 'AnimatableBody3D', 'Area3D', 'CollisionShape3D', 'MeshInstance3D', 'StaticBody3D', 'BoxShape3D', 'BoxMesh', 'StandardMaterial3D']) {
  assert.ok(out.tscn.includes(cls), cls);
}
assert.ok(out.tscn.includes('[ext_resource type="Script"') && out.tscn.includes('script = ExtResource('));
assert.ok(out.tscn.includes('name="Wall_3_5"') && out.tscn.includes('name="OtherBlock_6_6"'));
assert.equal((out.tscn.match(/^\[sub_resource /gm) || []).length, 9);
assert.ok(out.gd.startsWith('# SPDX-License-Identifier: Apache-2.0'));
assert.ok(out.gd.includes('extends Node3D') && out.gd.includes('@export var') && out.gd.includes('func _physics_process(delta: float) -> void:'));
assert.ok(out.gd.includes('func push(dir: Vector2i) -> bool:') && out.gd.includes('goal_reached'));
assert.ok(!/^ +\S/m.test(out.gd), 'gd uses tab indentation');
assert.deepEqual(emitGodot({ cols: 10 }), emitGodot({ cols: 10 }));
assert.notEqual(emitGodot({ cols: 10 }).tscn, out.tscn);
assert.deepEqual(emitGodot({ walls: '', otherBlocks: '' }).tscn.includes('StaticBody3D'), false);

console.log('PASS pushable_sokoban_block: all assertions ok');
