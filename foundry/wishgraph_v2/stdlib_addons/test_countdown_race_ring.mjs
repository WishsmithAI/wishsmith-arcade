// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import mod, { meta, schema, autodoc, validate, buildThree, emitGodot } from './countdown_race_ring.mjs';

// Minimal THREE stub
class Vec { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } }
class Object3D { constructor() { this.children = []; this.position = new Vec(); this.scale = new Vec(1, 1, 1); this.userData = {}; this.name = ''; } add(c) { this.children.push(c); return this; } }
class Group extends Object3D {}
class Mesh extends Object3D { constructor(geometry, material) { super(); this.geometry = geometry; this.material = material; } }
class Geo { constructor(...args) { this.args = args; } }
const THREE = {
  Group, Mesh,
  BoxGeometry: class extends Geo {}, SphereGeometry: class extends Geo {},
  CylinderGeometry: class extends Geo {}, TorusGeometry: class extends Geo {},
  MeshStandardMaterial: class { constructor(o) { Object.assign(this, o); } },
  Vector3: Vec,
};

// defaults
const d = validate();
assert.equal(d.ok, true);
assert.deepEqual(d.errors, []);
assert.ok(Object.keys(schema).length >= 6);
for (const k of Object.keys(schema)) assert.deepEqual(d.params[k], schema[k].default);
assert.equal(meta.id, 'countdown_race_ring');
assert.equal(meta.version, '2.0.0');
assert.ok(autodoc.includes('gateCount') && autodoc.includes('Godot'));
assert.equal(mod.validate, validate);

// clamping / invalid
const bad = validate({ gateCount: 999, ringRadius: 'abc', startTime: -5, layout: 'zigzag', pendingColor: 'red', origin: [1, 2], autoStart: 'yes', bogus: 1 });
assert.equal(bad.ok, false);
assert.equal(bad.params.gateCount, 24);
assert.equal(bad.params.ringRadius, schema.ringRadius.default);
assert.equal(bad.params.startTime, 1);
assert.equal(bad.params.layout, 'slalom');
assert.equal(bad.params.pendingColor, '#4477ff');
assert.deepEqual(bad.params.origin, [0, 3, 0]);
assert.equal(bad.params.autoStart, true);
assert.ok(!('bogus' in bad.params));
assert.doesNotThrow(() => validate(null));
assert.doesNotThrow(() => validate('x'));
assert.equal(validate({ gateCount: 3.6 }).params.gateCount, 4);

// buildThree
const P = { gateCount: 3, layout: 'straight', jitter: 0, startTime: 10, timeBonus: 2, ringRadius: 2, gateSpacing: 10, origin: [0, 0, 0], passDepth: 1 };
const g = buildThree(THREE, P);
assert.ok(g instanceof Group);
assert.equal(g.userData.wishgraph.id, 'countdown_race_ring');
assert.equal(g.userData.wishgraph.params.gateCount, 3);
assert.equal(typeof g.userData.update, 'function');
const gates = g.children.find((c) => c.name === 'Gates');
assert.equal(gates.children.length, 3);
assert.deepEqual([gates.children[0].position.z, gates.children[2].position.z], [-10, -30]);
const ev = [];
const ctx = (x, y, z) => ({ player: { position: { x, y, z } }, onEvent: (e) => ev.push(e.type) });

// one step: clock ticks, no pass far away
let st = g.userData.update(1, ctx(0, 0, 0));
assert.equal(st.status, 'running');
assert.equal(st.timeLeft, 9);
assert.equal(st.nextIndex, 0);
// out-of-order: standing in gate 2 does not count
g.userData.update(0.5, ctx(0, 0, -20));
assert.equal(g.userData.state.nextIndex, 0);
// pass gate 0
st = g.userData.update(0.5, ctx(0.5, 0.5, -10));
assert.equal(st.nextIndex, 1);
assert.equal(st.timeLeft, 9 - 0.5 - 0.5 + 2);
assert.equal(gates.children[0].material.color, 0x33dd66);
assert.equal(gates.children[1].material.color, 0xffcc22);
g.userData.update(0.1, ctx(0, 0, -20));
st = g.userData.update(0.1, ctx(0, 0, -30));
assert.equal(st.status, 'success');
assert.deepEqual(ev, ['gate', 'gate', 'gate', 'success']);
// determinism
const g2 = buildThree(THREE, { ...P });
assert.deepEqual(g2.userData.gates, g.userData.gates);
const j1 = buildThree(THREE, { seed: 5 }).userData.gates;
assert.deepEqual(j1, buildThree(THREE, { seed: 5 }).userData.gates);
assert.notDeepEqual(j1, buildThree(THREE, { seed: 6 }).userData.gates);

// fail on timeout
const f = buildThree(THREE, { startTime: 1, autoStart: false });
f.userData.update(5, {});
assert.equal(f.userData.state.status, 'idle');
f.userData.update(0.4, { start: true });
assert.equal(f.userData.state.status, 'running');
const fev = [];
f.userData.update(1, { onEvent: (e) => fev.push(e.type) });
assert.equal(f.userData.state.status, 'failed');
assert.equal(f.userData.state.timeLeft, 0);
assert.deepEqual(fev, ['fail']);
f.userData.reset();
assert.equal(f.userData.state.status, 'idle');

// emitGodot
const a = emitGodot({ gateCount: 4 });
const b = emitGodot({ gateCount: 4 });
assert.deepEqual(a, b);
assert.ok(a.tscn.startsWith('[gd_scene load_steps=4 format=3]'));
for (const cls of ['Node3D', 'Area3D', 'CollisionShape3D', 'MeshInstance3D', 'Label3D', 'TorusMesh', 'CylinderShape3D']) {
  assert.ok(a.tscn.includes(cls), cls);
}
assert.equal((a.tscn.match(/type="Area3D"/g) || []).length, 4);
assert.ok(a.tscn.includes('script = ExtResource("1_script")'));
assert.ok(a.tscn.includes('res://countdown_race_ring.gd'));
assert.ok(a.gd.startsWith('# SPDX-License-Identifier: Apache-2.0'));
assert.ok(a.gd.includes('@export var time_bonus'));
assert.ok(a.gd.includes('func _physics_process(delta: float) -> void:'));
assert.ok(a.gd.includes('signal race_failed'));
assert.notEqual(emitGodot({ gateCount: 5 }).tscn, a.tscn);
assert.ok(!/Users[\\/]/.test(a.gd + a.tscn));

console.log('test_countdown_race_ring: OK');
