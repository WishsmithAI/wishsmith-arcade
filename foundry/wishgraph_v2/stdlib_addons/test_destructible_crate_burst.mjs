// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import mod, { meta, schema, autodoc, validate, buildThree, emitGodot } from './destructible_crate_burst.mjs';

// ---- minimal THREE stub ----
class V3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
}
class Obj {
  constructor() { this.children = []; this.position = new V3(); this.rotation = new V3(); this.userData = {}; this.visible = true; this.name = ''; this.parent = null; }
  add(c) { c.parent = this; this.children.push(c); return this; }
  remove(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); return this; }
}
class Geo { constructor(...args) { this.args = args; } dispose() {} }
class Mat { constructor(opts = {}) { Object.assign(this, { opacity: 1, transparent: false }, opts); } dispose() {} }
class Mesh extends Obj { constructor(geometry, material) { super(); this.geometry = geometry; this.material = material; } }
const THREE = {
  Group: class extends Obj {}, Mesh, Vector3: V3,
  BoxGeometry: Geo, SphereGeometry: Geo, CylinderGeometry: Geo, TorusGeometry: Geo,
  MeshStandardMaterial: Mat,
};

// ---- module shape ----
assert.equal(meta.id, 'destructible_crate_burst');
assert.equal(meta.version, '2.0.0');
assert.ok(Object.keys(schema).length >= 6);
assert.ok(autodoc.includes('shard_count') && autodoc.includes('Godot'));
assert.equal(mod.validate, validate);

// ---- validate ----
const d = validate();
assert.equal(d.ok, true);
assert.deepEqual(d.errors, []);
for (const [k, s] of Object.entries(schema)) assert.deepEqual(d.params[k], s.default, k);

const c = validate({ hit_points: 9999, shard_count: -5, loot_chance: 7, crate_size: [0, 50, 2], shard_lifetime: 1, fade_time: 5 });
assert.equal(c.ok, true);
assert.equal(c.params.hit_points, 100);
assert.equal(c.params.shard_count, 1);
assert.equal(c.params.loot_chance, 1);
assert.deepEqual(c.params.crate_size, [0.1, 10, 2]);
assert.equal(c.params.fade_time, 1);

const bad = validate({ seed: 'x', crate_color: 'red', loot_type: 'gold', drop_loot: 'yes', crate_size: [1, 2] });
assert.equal(bad.ok, false);
assert.equal(bad.errors.length, 5);
assert.equal(bad.params.seed, schema.seed.default);
assert.doesNotThrow(() => validate(null));
assert.doesNotThrow(() => validate('junk'));
assert.equal(validate(42).ok, false);

// ---- buildThree ----
const g = buildThree(THREE, { hit_points: 2, damage_per_hit: 1, shard_count: 8, loot_chance: 1, drop_loot: true, loot_type: 'health', burst_speed: 4, gravity: 10, shard_lifetime: 2, fade_time: 1 });
assert.equal(g.userData.wishgraph.id, 'destructible_crate_burst');
assert.equal(g.userData.wishgraph.params.shard_count, 8);
assert.equal(g.children.length, 1);
assert.equal(g.children[0].name, 'crate');
assert.equal(typeof g.userData.update, 'function');

g.userData.update(0.1, {});
assert.equal(g.userData.state.broken, false);
g.userData.update(0.1, { damage: 1 });
assert.equal(g.userData.state.broken, false);
assert.equal(g.userData.state.hp, 1);
g.userData.update(0.1, { hits: 1 }); // breaks
assert.equal(g.userData.state.broken, true);
assert.equal(g.children[0].visible, false);
assert.equal(g.userData.state.shards.length, 8);
assert.ok(g.userData.state.loot, 'loot dropped with chance 1');
assert.equal(g.children.length, 1 + 8 + 1);
const s0 = g.userData.state.shards[0];
const before = { x: s0.mesh.position.x, z: s0.mesh.position.z };
g.userData.update(0.1, {});
assert.ok(s0.mesh.position.x !== before.x || s0.mesh.position.z !== before.z, 'shard moved outward');
// fade then despawn
g.userData.update(1.0, {});
assert.ok(g.userData.state.shards.every((s) => s.mat.opacity < 1), 'shards fading');
g.userData.update(1.0, {});
assert.equal(g.userData.state.shards.length, 0);
assert.equal(g.children.length, 2, 'only hidden crate + loot remain');

// determinism of the simulation
const run = (seed) => {
  const gg = buildThree(THREE, { seed, hit_points: 1 });
  gg.userData.update(0.05, { damage: 5 });
  gg.userData.update(0.05, {});
  return JSON.stringify(gg.userData.state.shards.map((s) => [s.mesh.position.x, s.mesh.position.y, s.mesh.position.z]));
};
assert.equal(run(5), run(5));
assert.notEqual(run(5), run(6));

// no loot when disabled
const nl = buildThree(THREE, { hit_points: 1, drop_loot: false, loot_chance: 1 });
nl.userData.update(0.01, { damage: 1 });
assert.equal(nl.userData.state.loot, null);

// ---- emitGodot ----
const e1 = emitGodot({ seed: 7, shard_count: 5 });
const e2 = emitGodot({ seed: 7, shard_count: 5 });
assert.deepEqual(e1, e2);
assert.notEqual(emitGodot({ seed: 8 }).gd, e1.gd);
assert.ok(e1.tscn.startsWith('[gd_scene load_steps=6 format=3]'));
for (const cls of ['Node3D', 'StaticBody3D', 'Area3D', 'CollisionShape3D', 'MeshInstance3D', 'BoxShape3D', 'StandardMaterial3D']) {
  assert.ok(e1.tscn.includes(cls), cls);
}
assert.ok(e1.tscn.includes('type="Script"') && e1.tscn.includes('script = ExtResource('));
assert.ok(e1.tscn.includes('seed_value = 7') && e1.tscn.includes('shard_count = 5'));
assert.equal((e1.tscn.match(/\[sub_resource/g) || []).length + (e1.tscn.match(/\[ext_resource/g) || []).length + 1, 6);
assert.ok(e1.gd.startsWith('# SPDX-License-Identifier: Apache-2.0'));
assert.ok(e1.gd.includes('extends Node3D') && e1.gd.includes('func _physics_process(delta: float) -> void:'));
assert.ok(e1.gd.includes('@export var shard_count: int = 5'));
assert.ok(!/https?:\/\//.test(e1.gd + e1.tscn));

console.log('PASS destructible_crate_burst: all tests ok');
