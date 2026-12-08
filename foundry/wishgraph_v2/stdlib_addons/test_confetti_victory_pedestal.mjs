// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import mod, { meta, schema, autodoc, validate, buildThree, emitGodot } from './confetti_victory_pedestal.mjs';

// ---- tiny THREE stub ----
class Vec { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } }
class Obj {
  constructor() { this.children = []; this.position = new Vec(); this.scale = new Vec(1, 1, 1); this.rotation = new Vec(); this.userData = {}; this.visible = true; this.name = ''; }
  add(c) { this.children.push(c); return this; }
}
class Group extends Obj {}
class Mesh extends Obj { constructor(geometry, material) { super(); this.geometry = geometry; this.material = material; this.isMesh = true; } }
class Geo { constructor(...a) { this.args = a; } }
const THREE = {
  Group, Mesh, Vector3: Vec,
  BoxGeometry: Geo, SphereGeometry: Geo, CylinderGeometry: Geo, TorusGeometry: Geo,
  MeshStandardMaterial: class { constructor(o = {}) { this.color = o.color; } },
};
const child = (o, name) => o.children.find((c) => c.name === name);

// ---- meta / schema / autodoc ----
assert.equal(meta.id, 'confetti_victory_pedestal');
assert.equal(meta.version, '2.0.0');
assert.ok(Object.keys(schema).length >= 6);
for (const k of Object.keys(schema)) assert.ok(autodoc.includes(k), 'autodoc mentions ' + k);
assert.equal(mod.validate, validate);

// ---- validate ----
const d = validate();
assert.equal(d.ok, true);
assert.deepEqual(d.errors, []);
for (const [k, s] of Object.entries(schema)) assert.deepEqual(d.params[k], s.default);

const c = validate({ count: 99999, gravity: -5, lifetime: 0, seed: 3.7, spread: 2 });
assert.equal(c.params.count, schema.count.max);
assert.equal(c.params.gravity, 0);
assert.equal(c.params.lifetime, schema.lifetime.min);
assert.equal(c.params.seed, 4);
assert.equal(c.params.spread, 1);

const bad = validate({ palette: 'nope', baseColor: 'red', autoTrigger: 'yes', burstOrigin: [1, 2], count: 'x' });
assert.equal(bad.ok, false);
assert.equal(bad.errors.length, 5);
assert.equal(bad.params.palette, 'rainbow');
assert.equal(bad.params.count, 120);
for (const junk of [null, 42, 'str', [], undefined]) assert.doesNotThrow(() => validate(junk));
assert.equal(validate(null).ok, true);

// ---- buildThree ----
const g = buildThree(THREE, { count: 40, seed: 5, gravity: 10, lifetime: 2, pulseScale: 0.2 });
assert.ok(g instanceof Group);
assert.equal(g.userData.wishgraph.id, 'confetti_victory_pedestal');
assert.equal(g.userData.wishgraph.params.count, 40);
assert.equal(typeof g.userData.update, 'function');
const podium = child(g, 'podium');
const confetti = child(g, 'confetti');
assert.equal(podium.children.filter((m) => ['first', 'second', 'third'].includes(m.name)).length, 3);
assert.equal(confetti.children.length, 40);
assert.ok(confetti.children.every((m) => m.visible === false));
const first = child(podium, 'first'), second = child(podium, 'second'), third = child(podium, 'third');
assert.ok(first.geometry.args[1] > second.geometry.args[1] && second.geometry.args[1] > third.geometry.args[1]);
assert.ok(second.position.x < 0 && third.position.x > 0 && first.position.x === 0);

// idle update does nothing
g.userData.update(0.1, {});
assert.ok(confetti.children.every((m) => m.visible === false));

// triggered step
g.userData.update(0.1, { trigger: true });
assert.equal(confetti.children.filter((m) => m.visible).length, 40);
assert.equal(g.userData.state.active, 40);
assert.ok(confetti.children[0].position.y > first.geometry.args[1], 'confetti above 1st place');
assert.ok(podium.scale.x > 1, 'pulse scales up');
const snapshot = confetti.children.map((m) => [m.position.x, m.position.y, m.position.z]);

// determinism across builds
const g2 = buildThree(THREE, { count: 40, seed: 5, gravity: 10, lifetime: 2, pulseScale: 0.2 });
g2.userData.update(0.1, { trigger: true });
assert.deepEqual(child(g2, 'confetti').children.map((m) => [m.position.x, m.position.y, m.position.z]), snapshot);
const g3 = buildThree(THREE, { count: 40, seed: 6 });
g3.userData.update(0.1, { trigger: true });
assert.notDeepEqual(child(g3, 'confetti').children.map((m) => m.position.x), snapshot.map((s) => s[0]));

// gravity pulls velocity down; everything expires after lifetime; pulse resets
const vy0 = g.userData.state.particles[0].vel[1];
g.userData.update(0.1, {});
assert.ok(g.userData.state.particles[0].vel[1] < vy0);
for (let i = 0; i < 20; i++) g.userData.update(0.25, {});
assert.equal(g.userData.state.active, 0);
assert.ok(confetti.children.every((m) => !m.visible));
assert.equal(podium.scale.x, 1);

// autoTrigger
const ga = buildThree(THREE, { autoTrigger: true, count: 10 });
ga.userData.update(0.016, {});
assert.equal(ga.userData.state.active, 10);

// ---- emitGodot ----
const out = emitGodot({ seed: 99, count: 64, palette: 'gold' });
assert.match(out.tscn, /^\[gd_scene load_steps=\d+ format=3\]/);
const declared = Number(/load_steps=(\d+)/.exec(out.tscn)[1]);
const resCount = (out.tscn.match(/^\[(ext_resource|sub_resource)/gm) || []).length;
assert.equal(declared, resCount + 1);
for (const cls of ['Node3D', 'StaticBody3D', 'MeshInstance3D', 'CollisionShape3D', 'Area3D', 'GPUParticles3D', 'BoxMesh', 'BoxShape3D', 'ParticleProcessMaterial']) {
  assert.ok(out.tscn.includes(cls), 'tscn has ' + cls);
}
assert.ok(out.tscn.includes('script = ExtResource('));
assert.ok(out.tscn.includes('seed = 99'));
assert.ok(out.tscn.includes('amount = 64'));
assert.ok(out.tscn.includes('one_shot = true'));
assert.ok(out.gd.startsWith('# SPDX-License-Identifier: Apache-2.0'));
assert.ok(out.gd.includes('extends Node3D'));
assert.ok(out.gd.includes('func _physics_process(delta: float) -> void:'));
assert.ok(out.gd.includes('@export var piece_count: int = 64'));
assert.ok(out.gd.includes('@export var confetti_seed: int = 99'));
assert.ok(out.gd.includes('@export var gravity: float = 9.8'));
assert.ok(out.gd.includes('func trigger() -> void:'));
assert.ok(out.gd.includes('GPUParticles3D'));
assert.deepEqual(emitGodot({ seed: 99, count: 64, palette: 'gold' }), out);
assert.notEqual(emitGodot({ seed: 100 }).tscn, emitGodot({ seed: 99 }).tscn);

// no network refs / home paths in output
assert.ok(!/https?:\/\//.test(out.tscn + out.gd));

console.log('PASS test_confetti_victory_pedestal');
