// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import mod, { meta, schema, autodoc, validate, buildThree, emitGodot } from './checkpoint_respawn_beacon.mjs';

// ---- tiny THREE stub ----
class Vec { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } }
class Col { constructor(v) { this.value = v; } set(v) { this.value = v; return this; } }
class Object3D { constructor() { this.children = []; this.position = new Vec(); this.userData = {}; this.name = ''; } add(c) { this.children.push(c); return this; } }
class Group extends Object3D {}
class Mesh extends Object3D { constructor(geometry, material) { super(); this.geometry = geometry; this.material = material; } }
class Geo { constructor(...args) { this.args = args; } }
class MeshStandardMaterial {
  constructor(o = {}) { this.color = new Col(o.color); this.emissive = new Col(o.emissive); this.emissiveIntensity = o.emissiveIntensity ?? 1; }
}
class PointLight extends Object3D { constructor(color, intensity, distance) { super(); this.color = color; this.intensity = intensity; this.distance = distance; } }
const THREE = {
  Group, Mesh, Vector3: Vec, MeshStandardMaterial, PointLight,
  BoxGeometry: Geo, SphereGeometry: Geo, CylinderGeometry: Geo, TorusGeometry: Geo,
};

// ---- meta / schema / default export ----
assert.equal(meta.id, 'checkpoint_respawn_beacon');
assert.equal(meta.version, '2.0.0');
assert.ok(Object.keys(schema).length >= 6);
assert.ok(typeof autodoc === 'string' && autodoc.includes('beaconCount') && autodoc.includes('Godot'));
assert.deepEqual(Object.keys(mod).sort(), ['autodoc', 'buildThree', 'emitGodot', 'meta', 'schema', 'validate']);

// ---- validate ----
const d = validate();
assert.equal(d.ok, true);
assert.deepEqual(d.errors, []);
for (const [k, s] of Object.entries(schema)) assert.deepEqual(d.params[k], s.default, k);

const bad = validate({ beaconCount: 999, spacing: -5, activeColor: 'red', layout: 'spiral', spawnPoint: 'x', activationRadius: NaN, fadeTime: 2 });
assert.equal(bad.ok, false);
assert.equal(bad.params.beaconCount, 12);
assert.equal(bad.params.spacing, schema.spacing.min);
assert.equal(bad.params.activeColor, schema.activeColor.default);
assert.equal(bad.params.layout, 'line');
assert.deepEqual(bad.params.spawnPoint, schema.spawnPoint.default);
assert.equal(bad.params.activationRadius, schema.activationRadius.default);
assert.equal(bad.params.fadeTime, 2);
assert.equal(validate(null).ok, true);
assert.equal(validate(42).ok, true);
assert.equal(validate({ beaconCount: 2.6 }).params.beaconCount, 3);

// ---- buildThree structure ----
const g = buildThree(THREE, { beaconCount: 3, spacing: 10, fadeTime: 0, respawnCooldown: 1, lightIntensity: 4 });
assert.equal(g.userData.wishgraph.id, 'checkpoint_respawn_beacon');
assert.equal(g.userData.wishgraph.params.beaconCount, 3);
assert.equal(g.children.length, 3);
assert.equal(g.children[1].position.x, 10);
assert.equal(typeof g.userData.update, 'function');

// ---- update(): fallback respawn before any activation ----
let r = g.userData.update(0.1, { playerPosition: { x: 100, y: 0, z: 100 }, respawnRequested: true });
assert.deepEqual(r.activated, []);
assert.equal(r.latest, -1);
assert.deepEqual(r.respawn.position, [0, 1, 0]);

// ---- touch beacon 1: activates, colors, light, records transform ----
r = g.userData.update(0.1, { playerPosition: { x: 10, y: 1, z: 0.5 } });
assert.deepEqual(r.activated, [1]);
assert.equal(r.latest, 1);
const b1 = g.userData.beacons[1];
assert.equal(b1.orbMat.color.value, schema.activeColor.default);
assert.equal(b1.light.intensity, 4);
assert.equal(g.userData.beacons[0].orbMat.color.value, schema.inactiveColor.default);
assert.equal(g.userData.beacons[0].light.intensity, 0);

// ---- touching again does not re-activate; later beacon becomes latest ----
r = g.userData.update(0.1, { playerPosition: { x: 10, y: 1, z: 0 } });
assert.deepEqual(r.activated, []);
r = g.userData.update(0.1, { playerPosition: { x: 20, y: 1, z: 0 } });
assert.deepEqual(r.activated, [2]);
assert.equal(r.latest, 2);

// ---- respawn returns latest, honors cooldown ----
r = g.userData.update(1, { playerPosition: { x: 50, y: 0, z: 50 }, respawnRequested: true });
assert.deepEqual(r.respawn.position, [20, 1, 0]);
r = g.userData.update(0.1, { respawnRequested: true });
assert.equal(r.respawn, null);
r = g.userData.update(1, { respawnRequested: true });
assert.deepEqual(r.respawn.position, [20, 1, 0]);

// ---- bad dt / ctx never throws ----
assert.doesNotThrow(() => g.userData.update(NaN));
assert.doesNotThrow(() => g.userData.update(-1, null));

// ---- fade progresses gradually ----
const gf = buildThree(THREE, { beaconCount: 1, fadeTime: 1 });
gf.userData.update(0.5, { playerPosition: { x: 0, y: 1, z: 0 } });
assert.equal(gf.userData.beacons[0].t, 0.5);
assert.equal(gf.userData.beacons[0].light.intensity, 0.5 * schema.lightIntensity.default);

// ---- buildThree deterministic ----
const snap = (grp) => JSON.stringify(grp.children.map((c) => c.position));
assert.equal(snap(buildThree(THREE, { layout: 'circle', beaconCount: 5 })), snap(buildThree(THREE, { layout: 'circle', beaconCount: 5 })));

// ---- emitGodot ----
const e = emitGodot({ beaconCount: 2, layout: 'zigzag' });
assert.ok(e.tscn.startsWith('[gd_scene load_steps='));
assert.match(e.tscn.split('\n')[0], /^\[gd_scene load_steps=\d+ format=3\]$/);
const declared = Number(e.tscn.match(/load_steps=(\d+)/)[1]);
const actual = (e.tscn.match(/^\[(sub_resource|ext_resource)/gm) || []).length + 1;
assert.equal(declared, actual);
for (const cls of ['Node3D', 'Area3D', 'CollisionShape3D', 'MeshInstance3D', 'StaticBody3D', 'OmniLight3D', 'SphereShape3D', 'StandardMaterial3D']) {
  assert.ok(e.tscn.includes(`"${cls}"`), cls);
}
assert.ok(e.tscn.includes('script = ExtResource('));
assert.ok(e.tscn.includes('name="Beacon_1"') && !e.tscn.includes('name="Beacon_2"'));
assert.ok(e.gd.startsWith('# SPDX-License-Identifier: Apache-2.0'));
assert.ok(e.gd.includes('extends Node3D') && e.gd.includes('_physics_process') && e.gd.includes('@export var'));
assert.ok(e.gd.includes('func request_respawn() -> Transform3D'));
assert.deepEqual(emitGodot({ beaconCount: 2, layout: 'zigzag' }), e);
assert.notEqual(emitGodot({ beaconCount: 3 }).tscn, e.tscn);
assert.ok(emitGodot().gd.includes('@export var beacon_count: int = 3'));

console.log('OK checkpoint_respawn_beacon: all tests passed');
