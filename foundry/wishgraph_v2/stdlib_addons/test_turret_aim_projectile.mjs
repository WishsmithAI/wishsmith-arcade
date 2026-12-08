// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import mod, { meta, schema, autodoc, validate, buildThree, emitGodot } from './turret_aim_projectile.mjs';

// Minimal THREE stub
class Vec { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } }
class Object3D {
  constructor() { this.children = []; this.position = new Vec(); this.rotation = new Vec(); this.userData = {}; this.visible = true; }
  add(c) { this.children.push(c); return this; }
}
class Group extends Object3D {}
class Mesh extends Object3D { constructor(geometry, material) { super(); this.geometry = geometry; this.material = material; } }
const geo = (name) => class { constructor(...args) { this.type = name; this.args = args; } };
const THREE = {
  Group, Mesh, Vector3: Vec,
  BoxGeometry: geo('Box'), SphereGeometry: geo('Sphere'), CylinderGeometry: geo('Cylinder'), TorusGeometry: geo('Torus'),
  MeshStandardMaterial: class { constructor(o = {}) { this.opts = o; } },
};

// defaults
const d = validate();
assert.equal(d.ok, true);
assert.deepEqual(d.errors, []);
for (const k of Object.keys(schema)) assert.deepEqual(d.params[k], schema[k].default);
assert.ok(Object.keys(schema).length >= 6);
assert.equal(meta.version, '2.0.0');
assert.ok(autodoc.includes('fire_rate'));
assert.equal(mod.meta, meta);

// clamping / invalid input
const c = validate({ range: 99999, fire_rate: -5, pool_size: 3.7, projectile_shape: 'cone', color: 'red', muzzle_offset: [1, 2], seed: 'x' });
assert.equal(c.ok, false);
assert.equal(c.params.range, schema.range.max);
assert.equal(c.params.fire_rate, schema.fire_rate.min);
assert.equal(c.params.pool_size, 4);
assert.equal(c.params.projectile_shape, 'sphere');
assert.equal(c.params.color, schema.color.default);
assert.deepEqual(c.params.muzzle_offset, [0, 0.4, 0]);
assert.equal(c.params.seed, 1337);
assert.doesNotThrow(() => validate(null));
assert.doesNotThrow(() => validate('junk'));
assert.equal(validate(NaN).ok, true);

// buildThree structure
const g = buildThree(THREE, { pool_size: 4, turn_rate: 360, fire_rate: 2, projectile_speed: 10, hit_radius: 1 });
assert.ok(g instanceof Group);
assert.equal(g.userData.wishgraph.id, 'turret_aim_projectile');
assert.equal(g.userData.wishgraph.params.pool_size, 4);
assert.equal(g.children.filter((ch) => ch instanceof Mesh).length, 1 + 4); // base + pool
assert.equal(typeof g.userData.update, 'function');
const pool = g.userData.state.pool;
assert.equal(pool.length, 4);
assert.ok(pool.every((s) => !s.active && s.mesh.visible === false));

// update: target at +X, in range -> turns 90deg in 0.25s at 360deg/s, then fires
const target = { x: 5, y: 0.4, z: 0 };
let hits = 0;
const ctx = { target, onHit: (dmg) => { hits += dmg; } };
let r = g.userData.update(0.1, ctx);
assert.equal(r.tracking, true);
assert.ok(Math.abs(r.yaw - 0.6283185307) < 1e-6); // 360deg/s * 0.1s = 36deg
assert.equal(r.fired, 0);
r = g.userData.update(0.2, ctx);
assert.ok(Math.abs(r.yaw - Math.PI / 2) < 1e-9);
assert.equal(r.fired, 1);
assert.equal(pool.filter((s) => s.active).length, 1);
// cooldown prevents second shot immediately
r = g.userData.update(0.05, ctx);
assert.equal(r.fired, 0);
// projectile eventually hits target (speed 10, ~4m away)
for (let i = 0; i < 20 && hits === 0; i++) g.userData.update(0.05, ctx);
assert.equal(hits, 10);
assert.ok(g.userData.state.hits >= 1);

// out of range: no tracking / no firing
const g2 = buildThree(THREE, { range: 5 });
r = g2.userData.update(1, { target: { x: 50, y: 0, z: 0 } });
assert.equal(r.tracking, false);
assert.equal(r.fired, 0);
assert.equal(g2.userData.update(1, {}).tracking, false);

// lifetime expiry
const g3 = buildThree(THREE, { projectile_lifetime: 0.1, turn_rate: 1080, hit_radius: 0.05 });
g3.userData.update(0.5, { target: { x: 0, y: 0.4, z: 20 } });
assert.equal(g3.userData.state.fired, 1);
g3.userData.update(0.2, { target: { x: 0, y: 0.4, z: 20 } });
assert.equal(g3.userData.state.pool.filter((s) => s.active).length, 0);

// determinism of spread
const run = () => { const t = buildThree(THREE, { spread_deg: 20, seed: 7, turn_rate: 1080 }); t.userData.update(0.5, { target: { x: 0, y: 0.4, z: 20 } }); return JSON.stringify(t.userData.state.pool[0].mesh.position); };
assert.equal(run(), run());

// emitGodot
const e = emitGodot({ range: 30, pool_size: 8 });
assert.ok(e.tscn.startsWith('[gd_scene load_steps='));
assert.ok(/^\[gd_scene load_steps=\d+ format=3\]/.test(e.tscn));
for (const cls of ['Node3D', 'Area3D', 'CollisionShape3D', 'MeshInstance3D', 'SphereShape3D']) assert.ok(e.tscn.includes(cls), cls);
assert.ok(e.tscn.includes('type="Script"') && e.tscn.includes('script = ExtResource'));
assert.ok(e.tscn.includes('radius = 30.0'));
assert.ok(e.gd.startsWith('# SPDX-License-Identifier: Apache-2.0'));
assert.ok(e.gd.includes('extends Node3D') && e.gd.includes('_physics_process') && e.gd.includes('@export var aim_range: float = 30.0'));
assert.ok(e.gd.includes('@export var pool_size: int = 8'));
assert.deepEqual(emitGodot({ range: 30, pool_size: 8 }), e);
assert.deepEqual(emitGodot(), emitGodot({}));

console.log('OK turret_aim_projectile: all tests passed');
