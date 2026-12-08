// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import mod, { meta, schema, autodoc, validate, buildThree, emitGodot } from './timed_gate_pressure_plate.mjs';

// Minimal THREE stub
class Vector3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
}
class Object3D {
  constructor() { this.children = []; this.position = new Vector3(); this.userData = {}; this.name = ''; }
  add(c) { this.children.push(c); return this; }
}
class Group extends Object3D {}
class Mesh extends Object3D {
  constructor(geometry, material) { super(); this.geometry = geometry; this.material = material; }
}
class BoxGeometry { constructor(w, h, d) { this.w = w; this.h = h; this.d = d; } }
class MeshStandardMaterial { constructor(o = {}) { Object.assign(this, o); } }
const THREE = { Vector3, Group, Mesh, BoxGeometry, MeshStandardMaterial };

// meta / schema / autodoc
assert.equal(meta.id, 'timed_gate_pressure_plate');
assert.equal(meta.version, '2.0.0');
assert.ok(Object.keys(schema).length >= 6);
for (const k of Object.keys(schema)) assert.ok(autodoc.includes('`' + k + '`'), `autodoc missing ${k}`);
assert.equal(mod.validate, validate);

// defaults validate
const d = validate();
assert.equal(d.ok, true);
assert.deepEqual(d.errors, []);
for (const [k, s] of Object.entries(schema)) assert.deepEqual(d.params[k], s.default);

// clamping + invalid input never throws
const c = validate({ openDuration: 99999, slideSpeed: -5, plateSize: [100, 0, 1], mode: 'hold' });
assert.equal(c.ok, true);
assert.equal(c.params.openDuration, schema.openDuration.max);
assert.equal(c.params.slideSpeed, schema.slideSpeed.min);
assert.deepEqual(c.params.plateSize, [20, 0.05, 1]);
const bad = validate({ mode: 'nope', plateColor: 'red', openDuration: 'x', plateSize: [1], refreshWhileHeld: 3 });
assert.equal(bad.ok, false);
assert.equal(bad.errors.length, 5);
assert.equal(bad.params.mode, 'timed');
assert.doesNotThrow(() => validate(null));
assert.equal(validate(null).ok, false);

// buildThree structure
const g = buildThree(THREE, { openDuration: 2, slideSpeed: 2, slideDistance: 2 });
assert.equal(g.userData.wishgraph.id, 'timed_gate_pressure_plate');
assert.equal(g.userData.wishgraph.params.openDuration, 2);
assert.equal(typeof g.userData.update, 'function');
assert.equal(g.children.length, 4);
const { plate, gate } = g.userData.parts;
assert.ok(g.children.includes(plate) && g.children.includes(gate));
const gateY0 = gate.position.y;
assert.equal(gateY0, 1.25);

// idle: nothing moves
g.userData.update(0.5, { pressed: false });
assert.equal(gate.position.y, gateY0);

// timed: one step -> gate rises by speed*dt = 1.0 and plate sinks
g.userData.update(0.5, { pressed: true });
assert.ok(Math.abs(gate.position.y - (gateY0 + 1)) < 1e-9);
assert.ok(plate.position.y < 0.06);
// release; gate keeps opening during the timer, fully open after 1s
g.userData.update(0.5, { pressed: false });
assert.ok(Math.abs(gate.position.y - (gateY0 + 2)) < 1e-9);
// timer (2s) expires after 1.0s elapsed of countdown -> 1 more second, then closes
g.userData.update(1, { pressed: false });
g.userData.update(1, { pressed: false });
assert.ok(gate.position.y < gateY0 + 2);
assert.ok(Math.abs(plate.position.y - 0.06) < 1e-9);

// occupants-based detection
const g2 = buildThree(THREE, { mode: 'hold' });
g2.userData.update(0.1, { occupants: [{ x: 0.2, y: 0, z: -0.2 }] });
assert.equal(g2.userData.state.pressed, true);
g2.userData.update(0.1, { occupants: [{ x: 5, y: 0, z: 0 }] });
assert.equal(g2.userData.state.pressed, false);

// hold mode: closes immediately when released; slideAxis left moves -x
const g3 = buildThree(THREE, { mode: 'hold', slideAxis: 'left' });
const gate3 = g3.userData.parts.gate;
g3.userData.update(0.5, { pressed: true });
assert.ok(gate3.position.x < 0);
const x1 = gate3.position.x;
g3.userData.update(0.25, { pressed: false });
assert.ok(gate3.position.x > x1);

// determinism
assert.deepEqual(
  buildThree(THREE, { gateWidth: 3 }).children.map((m) => m.geometry),
  buildThree(THREE, { gateWidth: 3 }).children.map((m) => m.geometry),
);

// emitGodot
const e = emitGodot();
assert.ok(e.tscn.startsWith('[gd_scene load_steps=10 format=3]'));
const subs = (e.tscn.match(/^\[sub_resource /gm) || []).length;
const exts = (e.tscn.match(/^\[ext_resource /gm) || []).length;
assert.equal(subs + exts + 1, 10);
for (const cls of ['Node3D', 'Area3D', 'CollisionShape3D', 'MeshInstance3D', 'StaticBody3D', 'AnimatableBody3D', 'BoxShape3D', 'BoxMesh']) {
  assert.ok(e.tscn.includes(cls), `tscn missing ${cls}`);
}
assert.ok(e.tscn.includes('script = ExtResource("1_script")'));
assert.ok(e.tscn.includes('res://timed_gate_pressure_plate.gd'));
assert.deepEqual(emitGodot({ mode: 'hold' }), emitGodot({ mode: 'hold' }));
assert.notEqual(emitGodot({ mode: 'hold' }).gd, e.gd);
assert.ok(e.gd.startsWith('# SPDX-License-Identifier: Apache-2.0'));
assert.ok(e.gd.includes('extends Node3D'));
assert.ok(e.gd.includes('func _physics_process(delta: float) -> void:'));
assert.ok(e.gd.includes('@export'));
assert.ok(e.gd.includes('\n\t_gate.position'), 'gd must use tab indentation');
assert.ok(!/^ +\S/m.test(e.gd), 'gd must not use space indentation');

console.log('OK test_timed_gate_pressure_plate: all assertions passed');
