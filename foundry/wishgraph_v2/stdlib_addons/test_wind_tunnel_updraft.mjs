// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import wtu, { meta, schema, autodoc, validate, buildThree, emitGodot } from './wind_tunnel_updraft.mjs';

// ---- minimal THREE stub ----
class Vector3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
}
class Quaternion {
  constructor() { this.x = 0; this.y = 0; this.z = 0; this.w = 1; }
  setFromUnitVectors(a, b) { this.set = [a, b]; return this; }
}
class Object3D {
  constructor() { this.children = []; this.position = new Vector3(); this.quaternion = new Quaternion(); this.userData = {}; this.visible = true; this.name = ''; }
  add(c) { this.children.push(c); return this; }
}
class Group extends Object3D {}
class Mesh extends Object3D { constructor(geometry, material) { super(); this.geometry = geometry; this.material = material; } }
class BoxGeometry { constructor(...a) { this.args = a; } }
class CylinderGeometry { constructor(...a) { this.args = a; } }
class MeshStandardMaterial { constructor(o = {}) { this.opts = o; } }
const THREE = { Vector3, Quaternion, Group, Mesh, BoxGeometry, CylinderGeometry, MeshStandardMaterial };

// ---- meta / schema / autodoc ----
assert.equal(meta.id, 'wind_tunnel_updraft');
assert.equal(meta.version, '2.0.0');
assert.ok(Array.isArray(meta.tags));
assert.ok(Object.keys(schema).length >= 6);
assert.ok(typeof autodoc === 'string' && autodoc.includes('wind_tunnel_updraft'));
for (const k of Object.keys(schema)) assert.ok(autodoc.includes(k), `autodoc mentions ${k}`);
assert.equal(wtu.validate, validate);

// ---- validate ----
const d = validate();
assert.equal(d.ok, true);
assert.deepEqual(d.errors, []);
assert.equal(d.params.shape, 'box');
assert.equal(d.params.strength, schema.strength.default);
assert.deepEqual(d.params.direction, [0, 1, 0]);

const bad = validate({ strength: 99999, gustAmplitude: -3, particleCount: 12.6, shape: 'torus', direction: [0, 0, 0], color: 'red', size: [-5, 'a', 1] });
assert.equal(bad.ok, false);
assert.ok(bad.errors.length >= 4);
assert.equal(bad.params.strength, schema.strength.max);
assert.equal(bad.params.gustAmplitude, 0);
assert.equal(bad.params.particleCount, 13);
assert.equal(bad.params.shape, 'box');
assert.deepEqual(bad.params.direction, [0, 1, 0]);
assert.equal(bad.params.color, '#9fd8ff');
assert.doesNotThrow(() => validate(null));
assert.doesNotThrow(() => validate('junk'));
assert.doesNotThrow(() => validate({ strength: NaN, size: null }));
assert.equal(validate({ direction: { x: 1, y: 0, z: 0 } }).ok, true);

// ---- buildThree ----
const P = { size: [4, 10, 4], direction: [0, 1, 0], strength: 10, falloff: 'linear', gustAmplitude: 0, particleCount: 10, streakSpeed: 2 };
const g = buildThree(THREE, P);
assert.ok(g instanceof Group);
assert.equal(g.children.length, 1 + 10);
assert.equal(g.userData.wishgraph.id, 'wind_tunnel_updraft');
assert.equal(g.userData.wishgraph.params.strength, 10);
assert.equal(typeof g.userData.update, 'function');

const before = g.children.slice(1).map((m) => [m.position.x, m.position.y, m.position.z]);
const inBody = { position: { x: 0, y: 0, z: 0 }, velocity: { x: 0, y: 0, z: 0 } };
const lowBody = { position: { x: 0, y: -4.9, z: 0 }, velocity: { x: 0, y: 0, z: 0 } };
const outBody = { position: { x: 50, y: 0, z: 0 }, velocity: { x: 0, y: 0, z: 0 } };
const n = g.userData.update(0.1, { bodies: [inBody, lowBody, outBody] });
assert.equal(n, 2);
assert.ok(Math.abs(inBody.velocity.y - 0.5) < 1e-9, 'center: 10 * 0.5 falloff * 0.1s');
assert.ok(lowBody.velocity.y > inBody.velocity.y, 'linear falloff stronger near inlet');
assert.equal(inBody.velocity.x, 0);
assert.deepEqual(outBody.velocity, { x: 0, y: 0, z: 0 });
const after = g.children.slice(1).map((m) => [m.position.x, m.position.y, m.position.z]);
assert.notDeepEqual(before, after, 'streaks advance');
assert.ok(after.every((p, i) => Math.abs(p[1] - before[i][1] - 0.2) < 1e-9 || Math.abs(p[1] - before[i][1]) > 1), 'streaks move along direction or wrap');
assert.doesNotThrow(() => g.userData.update(NaN, undefined));
assert.doesNotThrow(() => g.userData.update(0.016, null));

// group translation + cylinder + disabled
const cyl = buildThree(THREE, { shape: 'cylinder', radius: 1, height: 4, falloff: 'none', gustAmplitude: 0, strength: 5, particleCount: 0 });
cyl.position.set(10, 0, 0);
const cb = { position: { x: 10.5, y: 1, z: 0 }, velocity: { x: 0, y: 0, z: 0 } };
const cb2 = { position: { x: 12, y: 0, z: 0 }, velocity: { x: 0, y: 0, z: 0 } };
cyl.userData.update(1, { bodies: [cb, cb2] });
assert.equal(cb.velocity.y, 5);
assert.equal(cb2.velocity.y, 0);
const off = buildThree(THREE, { enabled: false, particleCount: 0 });
const ob = { position: { x: 0, y: 0, z: 0 }, velocity: { x: 0, y: 0, z: 0 } };
off.userData.update(1, { bodies: [ob] });
assert.equal(ob.velocity.y, 0);

// gust modulation changes strength over time, deterministically
const gu1 = buildThree(THREE, { gustAmplitude: 0.8, gustFrequency: 1, particleCount: 0, falloff: 'none' });
const gu2 = buildThree(THREE, { gustAmplitude: 0.8, gustFrequency: 1, particleCount: 0, falloff: 'none' });
const samples = [];
for (let i = 0; i < 20; i++) { gu1.userData.update(0.1); gu2.userData.update(0.1); samples.push(gu1.userData.state.gust); assert.equal(gu1.userData.state.gust, gu2.userData.state.gust); }
assert.ok(Math.max(...samples) - Math.min(...samples) > 0.1, 'gust varies');

// ---- emitGodot ----
const out = emitGodot({ particleCount: 16, shape: 'cylinder' });
assert.ok(out.tscn.startsWith('[gd_scene load_steps='));
assert.match(out.tscn.split('\n')[0], /^\[gd_scene load_steps=\d+ format=3\]$/);
for (const cls of ['Area3D', 'CollisionShape3D', 'MeshInstance3D', 'MultiMeshInstance3D', 'CylinderShape3D', 'MultiMesh']) assert.ok(out.tscn.includes(cls), cls);
assert.ok(out.tscn.includes('type="Script"') && out.tscn.includes('script = ExtResource'));
assert.ok(out.tscn.includes('instance_count = 16'));
assert.ok(emitGodot().tscn.includes('BoxShape3D'));
assert.ok(out.gd.startsWith('# SPDX-License-Identifier: Apache-2.0'));
assert.ok(out.gd.includes('extends Area3D'));
assert.ok(out.gd.includes('@export var strength: float'));
assert.ok(out.gd.includes('func _physics_process(delta: float) -> void:'));
assert.ok(out.gd.includes('\n\tvar d := _dir()'), 'tab-indented');
assert.deepEqual(emitGodot({ particleCount: 16, shape: 'cylinder' }), out);

// SPDX header present in this module's source
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('./wind_tunnel_updraft.mjs', import.meta.url), 'utf8');
assert.ok(src.startsWith('// SPDX-License-Identifier: Apache-2.0\n'));

console.log('PASS test_wind_tunnel_updraft: all assertions ok');
