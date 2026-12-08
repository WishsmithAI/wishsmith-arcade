// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import mod, { meta, schema, autodoc, validate, buildThree, emitGodot, reflect, intersectPlane, intersectSphere, traceBeam, computeLayout } from './laser_beam_reflector.mjs';

// ---- tiny THREE stub ----
class Vector3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
}
class Quaternion { setFromUnitVectors(a, b) { this.from = a; this.to = b; return this; } }
class Object3D {
  constructor() { this.children = []; this.position = new Vector3(); this.scale = new Vector3(1, 1, 1); this.rotation = new Vector3(); this.quaternion = new Quaternion(); this.userData = {}; this.visible = true; this.name = ''; }
  add(c) { this.children.push(c); return this; }
}
class Group extends Object3D {}
class Mesh extends Object3D { constructor(geometry, material) { super(); this.geometry = geometry; this.material = material; } }
class Geo { constructor(...args) { this.args = args; } }
class BoxGeometry extends Geo {}
class SphereGeometry extends Geo {}
class CylinderGeometry extends Geo {}
class MeshStandardMaterial { constructor(o = {}) { Object.assign(this, o); } }
const THREE = { Vector3, Quaternion, Group, Mesh, BoxGeometry, SphereGeometry, CylinderGeometry, MeshStandardMaterial };

const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} !~ ${b}`);

// ---- pure math ----
const r = reflect([1, -1, 0], [0, 1, 0]);
assert.deepEqual(r, [1, 1, 0]);
near(reflect([1, 0, 0], [-1, 0, 0])[0], -1);
near(intersectPlane([0, 5, 0], [0, -1, 0], [0, 0, 0], [0, 1, 0]), 5);
assert.equal(intersectPlane([0, 5, 0], [0, 1, 0], [0, 0, 0], [0, 1, 0]), null); // moving away / back face
near(intersectSphere([0, 0, -5], [0, 0, 1], [0, 0, 0], 1), 4);
assert.equal(intersectSphere([0, 3, -5], [0, 0, 1], [0, 0, 0], 1), null);

// ---- validate ----
const v0 = validate();
assert.equal(v0.ok, true);
assert.deepEqual(v0.errors, []);
for (const [k, s] of Object.entries(schema)) assert.deepEqual(v0.params[k], s.default, k);
assert.ok(Object.keys(schema).length >= 6);
const vb = validate({ maxBounces: 999, mirrorCount: -4, mirrorSpacing: 'far', beamColor: 'red', beamWidth: 3.7 });
assert.equal(vb.ok, false);
assert.equal(vb.params.maxBounces, 32);
assert.equal(vb.params.mirrorCount, 0);
assert.equal(vb.params.mirrorSpacing, schema.mirrorSpacing.default);
assert.equal(vb.params.beamColor, schema.beamColor.default);
assert.equal(vb.params.beamWidth, 0.5);
assert.equal(validate(null).ok, false);
assert.doesNotThrow(() => validate('garbage'));
assert.doesNotThrow(() => validate({ maxBounces: NaN, sweepDeg: {} }));

// ---- traceBeam ----
const lay = computeLayout(v0.params);
const good = traceBeam({ origin: lay.emitter, dir: lay.aim, mirrors: lay.mirrors, receiver: lay.receiver, maxBounces: 6 });
assert.equal(good.hit, true);
assert.equal(good.bounces, 3);
assert.equal(good.points.length, 5);
const capped = traceBeam({ origin: lay.emitter, dir: lay.aim, mirrors: lay.mirrors, receiver: lay.receiver, maxBounces: 2 });
assert.equal(capped.hit, false);
assert.equal(capped.bounces, 2);
const tilted = computeLayout(v0.params, 30);
const miss = traceBeam({ origin: tilted.emitter, dir: tilted.aim, mirrors: tilted.mirrors, receiver: tilted.receiver, maxBounces: 6 });
assert.equal(miss.hit, false);

// ---- buildThree ----
const g = buildThree(THREE);
assert.ok(g instanceof Group);
assert.equal(g.userData.wishgraph.id, 'laser_beam_reflector');
assert.deepEqual(g.userData.wishgraph.params, v0.params);
const named = (n) => g.children.filter((c) => c.name.startsWith(n));
assert.equal(named('mirror_').length, 3);
assert.equal(named('beam_').length, 7);
assert.equal(named('receiver').length, 1);
assert.equal(typeof g.userData.update, 'function');
assert.equal(g.userData.state.hit, true);
assert.equal(named('beam_').filter((s) => s.visible).length, 4);
g.userData.update(0.5, {});
assert.equal(g.userData.state.time, 0.5);
assert.equal(g.userData.state.hit, true);
assert.equal(g.userData.state.bounces, 3);
const seg0 = named('beam_')[0];
assert.ok(seg0.scale.y > 1 && seg0.visible);

// tilted build with sweep: update changes state deterministically
const gs = buildThree(THREE, { sweepDeg: 20, sweepSpeed: 2 });
assert.equal(gs.userData.state.hit, true);
gs.userData.update(Math.PI / 4, {}); // sin(pi/2) = 1 -> 20 degree error
assert.equal(gs.userData.state.hit, false);
const gs2 = buildThree(THREE, { sweepDeg: 20, sweepSpeed: 2 });
gs2.userData.update(Math.PI / 4, {});
assert.deepEqual(gs2.userData.state.points, gs.userData.state.points);

// ---- emitGodot ----
const out = emitGodot();
assert.ok(out.tscn.startsWith('[gd_scene load_steps='));
assert.match(out.tscn.split('\n')[0], /^\[gd_scene load_steps=\d+ format=3\]$/);
for (const cls of ['Node3D', 'StaticBody3D', 'CollisionShape3D', 'MeshInstance3D', 'Area3D', 'RayCast3D', 'BoxShape3D', 'SphereShape3D']) assert.ok(out.tscn.includes(cls), cls);
assert.ok(out.tscn.includes('type="Script"') && out.tscn.includes('script = ExtResource'));
assert.equal((out.tscn.match(/type="StaticBody3D"/g) || []).length, 3);
assert.ok(out.gd.startsWith('# SPDX-License-Identifier: Apache-2.0'));
assert.match(out.gd, /extends Node3D/);
assert.match(out.gd, /@export var max_bounces: int = 6/);
assert.match(out.gd, /func _physics_process\(delta: float\) -> void:/);
assert.match(out.gd, /force_raycast_update/);
assert.deepEqual(emitGodot(), out);
assert.notEqual(emitGodot({ mirrorCount: 5 }).tscn, out.tscn);

// ---- misc ----
assert.equal(meta.version, '2.0.0');
assert.ok(autodoc.includes('maxBounces') && autodoc.includes('Godot'));
assert.equal(mod.buildThree, buildThree);

console.log('PASS laser_beam_reflector');
