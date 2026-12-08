// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import mod, { meta, schema, autodoc, validate, buildThree, emitGodot } from './collectible_magnet_aura.mjs';

// Minimal THREE stub
class Vector3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
}
class Object3D {
  constructor() { this.children = []; this.position = new Vector3(); this.scale = new Vector3(1, 1, 1); this.userData = {}; this.name = ''; }
  add(c) { this.children.push(c); return this; }
}
class Group extends Object3D {}
class Mesh extends Object3D { constructor(geometry, material) { super(); this.geometry = geometry; this.material = material; } }
class SphereGeometry { constructor(radius, w, h) { this.radius = radius; this.w = w; this.h = h; } }
class MeshStandardMaterial { constructor(o = {}) { Object.assign(this, o); } }
const THREE = { Group, Mesh, SphereGeometry, MeshStandardMaterial, Vector3 };

// meta / schema / autodoc / default export
assert.equal(meta.id, 'collectible_magnet_aura');
assert.equal(meta.version, '2.0.0');
assert.ok(Object.keys(schema).length >= 6);
assert.ok(autodoc.includes('radius') && autodoc.includes('Godot'));
assert.deepEqual(Object.keys(mod).sort(), ['autodoc', 'buildThree', 'emitGodot', 'meta', 'schema', 'validate']);

// defaults validate
const d = validate();
assert.equal(d.ok, true);
assert.deepEqual(d.errors, []);
for (const [k, s] of Object.entries(schema)) assert.deepEqual(d.params[k], s.default, k);

// clamping / invalid input, never throws
const c = validate({ radius: 9999, maxTargets: 2.6, pulseAmplitude: -1, falloff: 'bogus', color: 'red', offset: [1, 'x', 3] });
assert.equal(c.params.radius, schema.radius.max);
assert.equal(c.params.maxTargets, 3);
assert.equal(c.params.pulseAmplitude, 0);
assert.equal(c.params.falloff, 'smooth');
assert.equal(c.params.color, '#66ccff');
assert.deepEqual(c.params.offset, [0, 0, 0]);
assert.equal(c.ok, false);
assert.equal(c.errors.length, 3);
for (const bad of [null, 42, 'x', []]) assert.doesNotThrow(() => validate(bad));
assert.equal(validate(null).ok, true);

// buildThree structure
const g = buildThree(THREE, { radius: 5, pullStrength: 10, maxPullSpeed: 4, falloff: 'linear', collectRadius: 0.5, pulseAmplitude: 0.1, offset: [0, 1, 0] });
assert.ok(g instanceof Group);
assert.equal(g.children.length, 1);
assert.equal(g.children[0].geometry.radius, 5);
assert.equal(g.children[0].material.transparent, true);
assert.equal(g.userData.wishgraph.id, 'collectible_magnet_aura');
assert.equal(g.userData.wishgraph.params.radius, 5);
assert.equal(typeof g.userData.update, 'function');

// update step: pull inward, speed cap, out-of-range ignored, collection
const near = { position: { x: 3, y: 1, z: 0 } };      // d=3, weight .4 -> 4 u/s (cap 4)
const far = { position: { x: 50, y: 1, z: 0 } };      // outside radius
const close = { position: { x: 0.3, y: 1, z: 0 } };   // within collectRadius
const res = g.userData.update(0.1, { collectibles: [near, far, close] });
assert.ok(near.position.x < 3 && near.position.x > 2.5);
assert.equal(far.position.x, 50);
assert.equal(close.collected, true);
assert.equal(res.collected.length, 1);
assert.equal(res.pulled.length, 1);
assert.ok(g.children[0].scale.x !== 1 || g.userData.state.time === 0.1);
assert.ok(Math.abs(g.userData.state.time - 0.1) < 1e-12);

// speed cap respected: huge step cannot exceed maxPullSpeed*dt
const capped = { position: { x: 1, y: 1, z: 0 } };
const g2 = buildThree(THREE, { radius: 5, pullStrength: 500, maxPullSpeed: 2, falloff: 'constant', collectRadius: 0 });
g2.userData.update(0.25, { collectibles: [capped] });
assert.ok(Math.abs(Math.hypot(1 - capped.position.x, 1 - capped.position.y) - 0.5) < 1e-9);

// determinism of update
const run = () => { const gg = buildThree(THREE, { seed: 7 }); const it = { position: { x: 2, y: 0, z: 1 } }; for (let i = 0; i < 5; i++) gg.userData.update(0.05, { collectibles: [it] }); return JSON.stringify([it.position, gg.children[0].scale.x]); };
assert.equal(run(), run());

// emitGodot
const out = emitGodot({ radius: 7, color: '#ff8800', collectibleGroup: 'coins' });
assert.ok(out.tscn.startsWith('[gd_scene load_steps='));
assert.ok(out.tscn.split('\n')[0].endsWith('format=3]'));
for (const cls of ['Area3D', 'CollisionShape3D', 'MeshInstance3D', 'SphereShape3D', 'SphereMesh', 'StandardMaterial3D']) assert.ok(out.tscn.includes(cls), cls);
assert.ok(out.tscn.includes('type="Script"') && out.tscn.includes('script = ExtResource'));
assert.ok(out.gd.startsWith('# SPDX-License-Identifier: Apache-2.0'));
assert.ok(out.gd.includes('extends Area3D') && out.gd.includes('_physics_process') && out.gd.includes('@export var radius: float = 7.0'));
assert.ok(out.gd.includes('&"coins"'));
assert.deepEqual(emitGodot({ radius: 7, color: '#ff8800', collectibleGroup: 'coins' }), out);
assert.deepEqual(emitGodot({}), emitGodot(validate({}).params));

console.log('PASS collectible_magnet_aura: all assertions ok');
