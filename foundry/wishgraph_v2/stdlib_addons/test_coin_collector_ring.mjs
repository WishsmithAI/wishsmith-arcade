// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import mod, { meta, schema, autodoc, validate, buildThree, emitGodot } from './coin_collector_ring.mjs';

// Tiny hand-written THREE stub.
class Vec { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } }
class Object3D {
  constructor() { this.children = []; this.position = new Vec(); this.rotation = new Vec(); this.visible = true; this.userData = {}; this.name = ''; }
  add(c) { this.children.push(c); return c; }
}
class Group extends Object3D {}
class Mesh extends Object3D { constructor(geometry, material) { super(); this.geometry = geometry; this.material = material; } }
class CylinderGeometry { constructor(...a) { this.args = a; } }
class MeshStandardMaterial { constructor(o = {}) { Object.assign(this, o); } }
const THREE = { Group, Mesh, CylinderGeometry, MeshStandardMaterial, Vector3: Vec };

// Module shape
assert.equal(meta.id, 'coin_collector_ring');
assert.equal(meta.version, '2.0.0');
assert.ok(Object.keys(schema).length >= 6);
assert.ok(autodoc.includes('coin_collector_ring') && autodoc.includes('count'));
assert.equal(mod.validate, validate);

// Defaults validate
const d = validate();
assert.equal(d.ok, true);
assert.deepEqual(d.errors, []);
for (const [k, def] of Object.entries(schema)) assert.equal(d.params[k], def.default);

// Clamping and invalid input never throw
const c = validate({ count: 9999, radius: -5, pointsPerCoin: 2.6, color: '#ABCDEF' });
assert.equal(c.ok, true);
assert.equal(c.params.count, 64);
assert.equal(c.params.radius, schema.radius.min);
assert.equal(c.params.pointsPerCoin, 3);
assert.equal(c.params.color, '#abcdef');
const bad = validate({ count: 'x', color: 'red', playerGroup: 'a b"', spinSpeed: NaN });
assert.equal(bad.ok, false);
assert.equal(bad.errors.length, 4);
assert.equal(bad.params.count, schema.count.default);
assert.equal(validate(null).ok, false);
assert.equal(validate(42).params.count, schema.count.default);

// buildThree structure
const g = buildThree(THREE, { count: 4, radius: 2, height: 1, spinSpeed: 1, bobAmplitude: 0.5, bobSpeed: 1, collectRadius: 0.5, pointsPerCoin: 10 });
assert.equal(g.children.length, 4);
assert.equal(g.userData.wishgraph.id, 'coin_collector_ring');
assert.equal(g.userData.wishgraph.params.count, 4);
assert.equal(typeof g.userData.update, 'function');
assert.ok(Math.abs(g.children[0].position.x - 2) < 1e-9);
assert.ok(Math.abs(g.children[1].position.z - 2) < 1e-9);
assert.ok(g.children[0].children[0] instanceof Mesh);

// One update step without a player: spin and bob, nothing collected
g.userData.update(0.5, {});
assert.ok(Math.abs(g.children[0].rotation.y - 0.5) < 1e-9);
assert.ok(Math.abs(g.children[0].position.y - (1 + Math.sin(0.5) * 0.5)) < 1e-9);
assert.equal(g.userData.state.score, 0);

// Collect coin 0 (and only coin 0), events fire
const events = [];
const ctx = { playerPosition: { x: 2, y: g.children[0].position.y, z: 0 }, emit: (n, pl) => events.push([n, pl]) };
g.userData.update(0, ctx);
assert.equal(g.children[0].visible, false);
assert.equal(g.children[1].visible, true);
assert.equal(g.userData.state.score, 10);
assert.equal(g.userData.state.remaining, 3);
assert.deepEqual(events, [['coin_collected', { index: 0, score: 10 }]]);
// Collected coins are not collected twice
g.userData.update(0, ctx);
assert.equal(g.userData.state.score, 10);
// Collect the rest -> all_collected
for (let i = 1; i < 4; i++) {
  const p = g.children[i].position;
  g.userData.update(0, { playerPosition: { x: p.x, y: p.y, z: p.z }, emit: (n, pl) => events.push([n, pl]) });
}
assert.equal(g.userData.state.allCollected, true);
assert.equal(g.userData.state.score, 40);
assert.deepEqual(events[events.length - 1], ['all_collected', { score: 40 }]);

// Determinism of Three output
const a1 = buildThree(THREE, { count: 6 });
const a2 = buildThree(THREE, { count: 6 });
a1.userData.update(0.3, {}); a2.userData.update(0.3, {});
assert.deepEqual(a1.children.map((x) => [x.position.x, x.position.y, x.position.z, x.rotation.y]), a2.children.map((x) => [x.position.x, x.position.y, x.position.z, x.rotation.y]));

// emitGodot
const out = emitGodot({ count: 5, color: '#ff0000' });
assert.ok(out.tscn.startsWith('[gd_scene load_steps=5 format=3]'));
for (const cls of ['Node3D', 'Area3D', 'CollisionShape3D', 'MeshInstance3D', 'SphereShape3D', 'CylinderMesh']) assert.ok(out.tscn.includes(cls), cls);
assert.equal((out.tscn.match(/type="Area3D"/g) || []).length, 5);
assert.ok(out.tscn.includes('script = ExtResource("1_script")'));
assert.ok(out.tscn.includes('Color(1, 0, 0, 1)'));
assert.ok(out.gd.startsWith('# SPDX-License-Identifier: Apache-2.0'));
for (const s of ['extends Node3D', '@export var count: int = 5', '_physics_process', 'signal all_collected', 'body_entered']) assert.ok(out.gd.includes(s), s);
assert.deepEqual(emitGodot({ count: 5, color: '#ff0000' }), out);
assert.ok(!/\bhttps?:\/\//.test(out.tscn + out.gd));

console.log('PASS coin_collector_ring: all tests passed');
