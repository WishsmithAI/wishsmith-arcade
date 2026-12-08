// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import mod, { meta, schema, autodoc, validate, buildThree, emitGodot } from './teleporter_pair_portal.mjs';

// Minimal hand-written THREE stub.
class Vec { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } }
class Object3D {
  constructor() { this.children = []; this.position = new Vec(); this.rotation = new Vec(); this.userData = {}; this.name = ''; }
  add(c) { this.children.push(c); return c; }
}
class Group extends Object3D {}
class Mesh extends Object3D { constructor(geometry, material) { super(); this.geometry = geometry; this.material = material; } }
class Geo { constructor(kind, ...args) { this.kind = kind; this.args = args; } }
const THREE = {
  Group, Mesh,
  TorusGeometry: class extends Geo { constructor(...a) { super('torus', ...a); } },
  CylinderGeometry: class extends Geo { constructor(...a) { super('cylinder', ...a); } },
  MeshStandardMaterial: class { constructor(o) { Object.assign(this, o); } },
};
const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} !~ ${b}`);

// meta / schema / autodoc
assert.equal(meta.id, 'teleporter_pair_portal');
assert.equal(meta.version, '2.0.0');
assert.ok(Object.keys(schema).length >= 6);
assert.ok(autodoc.includes('portalRadius') && autodoc.includes('Godot'));
assert.equal(mod.validate, validate);

// defaults validate
const d = validate();
assert.equal(d.ok, true);
assert.deepEqual(d.errors, []);
for (const [k, s] of Object.entries(schema)) assert.deepEqual(d.params[k], s.default, k);

// clamping / invalid input
const c = validate({ portalRadius: 999, cooldown: -5, ringCount: 2.6, colorA: '#ABCDEF', positionA: { x: 1, y: 2, z: 3 } });
assert.equal(c.ok, true);
assert.equal(c.params.portalRadius, schema.portalRadius.max);
assert.equal(c.params.cooldown, 0);
assert.equal(c.params.ringCount, 3);
assert.equal(c.params.colorA, '#abcdef');
assert.deepEqual(c.params.positionA, [1, 2, 3]);
const bad = validate({ portalRadius: 'x', colorB: 'red', spin: 'nope', positionB: [1, 2], preserveVelocity: 1, name: '1bad' });
assert.equal(bad.ok, false);
assert.equal(bad.errors.length, 6);
assert.equal(bad.params.portalRadius, schema.portalRadius.default);
assert.doesNotThrow(() => validate(null));
assert.doesNotThrow(() => validate(42));
assert.equal(validate(null).ok, false);

// buildThree structure
const g = buildThree(THREE, { ringCount: 4 });
assert.equal(g.userData.wishgraph.id, 'teleporter_pair_portal');
assert.equal(g.userData.wishgraph.params.ringCount, 4);
assert.equal(typeof g.userData.update, 'function');
assert.equal(g.children.length, 2);
const [pa, pb] = g.children;
assert.deepEqual([pa.position.x, pb.position.x], [-4, 4]);
assert.equal(pa.children.length, 1 + 4); // core + rings
assert.equal(pa.userData.rings.length, 4);
assert.equal(pa.children[0].geometry.kind, 'cylinder');
assert.equal(pa.userData.rings[0].children[0].geometry.kind, 'torus');
assert.equal(pa.userData.rings[0].children[0].material.color, 0xff8a1f);

// update: ring spin
const phase0 = pa.userData.rings[0].rotation.z;
const ev0 = g.userData.update(0.5, { bodies: [] });
assert.deepEqual(ev0, []);
near(pa.userData.rings[0].rotation.z - phase0, 2.0 * 0.5);
assert.ok(pb.userData.rings[0].rotation.z !== buildThree(THREE).children[1].userData.rings[0].rotation.z);

// update: teleport A -> B with exit offset
const body = { position: new Vec(-3.9, 0.3, 0), velocity: new Vec(-3, 0, 2) };
const ev = g.userData.update(0.016, { bodies: [body] });
assert.equal(ev.length, 1);
assert.equal(ev[0].from, 'A');
assert.equal(ev[0].to, 'B');
near(body.position.x, 4 - 1.5);
near(body.position.y, 0.3);
near(body.position.z, 0);
near(body.velocity.x, -3);
near(body.velocity.z, 2);

// cooldown prevents ping-pong, then expires
body.position.set(4, 0, 0);
assert.equal(g.userData.update(0.5, { bodies: [body] }).length, 0);
assert.equal(body.position.x, 4);
const back = g.userData.update(0.6, { bodies: [body] });
assert.equal(back.length, 1);
assert.equal(back[0].from, 'B');
near(body.position.x, -4 + 1.5);
assert.equal(g.userData.state.teleports, 2);

// non-preserved velocity and out-of-range body
const g2 = buildThree(THREE, { preserveVelocity: false, exitSpeed: 5, cooldown: 0 });
const b2 = { position: new Vec(-4, 0, 0), velocity: new Vec(9, 9, 9) };
const far = { position: new Vec(0, 0, 0) };
g2.userData.update(0.01, { bodies: [b2, far] });
near(b2.velocity.x, -5); near(b2.velocity.y, 0); near(b2.velocity.z, 0, 1e-6);
assert.equal(far.position.x, 0);
assert.doesNotThrow(() => g2.userData.update(NaN, {}));

// determinism of buildThree seeds
assert.equal(buildThree(THREE, { seed: 7 }).children[0].userData.rings[1].rotation.z, buildThree(THREE, { seed: 7 }).children[0].userData.rings[1].rotation.z);

// emitGodot
const out = emitGodot();
assert.ok(out.tscn.startsWith('[gd_scene load_steps='));
assert.ok(/^\[gd_scene load_steps=\d+ format=3\]/.test(out.tscn));
const steps = Number(/load_steps=(\d+)/.exec(out.tscn)[1]);
const resCount = (out.tscn.match(/^\[(ext|sub)_resource /gm) || []).length;
assert.equal(steps, resCount + 1);
for (const cls of ['Node3D', 'Area3D', 'CollisionShape3D', 'MeshInstance3D', 'SphereShape3D', 'TorusMesh', 'StandardMaterial3D']) {
  assert.ok(out.tscn.includes(cls), cls);
}
assert.ok(out.tscn.includes('ExtResource("1_script")'));
assert.ok(out.tscn.includes('res://teleporter_pair_portal.gd'));
assert.equal((out.tscn.match(/type="TorusMesh"/g) || []).length, 3);
assert.ok(out.gd.startsWith('# SPDX-License-Identifier: Apache-2.0'));
assert.ok(out.gd.includes('extends Node3D'));
assert.ok(out.gd.includes('@export var cooldown: float = 1.0'));
assert.ok(out.gd.includes('func _physics_process(delta: float) -> void:'));
assert.ok(out.gd.includes('get_overlapping_bodies'));
assert.deepEqual(emitGodot(), out);
assert.notEqual(emitGodot({ ringCount: 5 }).tscn, out.tscn);
assert.equal((emitGodot({ ringCount: 5 }).tscn.match(/type="TorusMesh"/g) || []).length, 5);

console.log('PASS teleporter_pair_portal: all checks ok');
