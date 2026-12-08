// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import mod, { meta, schema, autodoc, validate, buildThree, emitGodot } from './bounce_pad_launcher.mjs';

// Minimal THREE stub
class Vec { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } }
class Object3D {
  constructor() { this.children = []; this.position = new Vec(); this.scale = new Vec(1, 1, 1); this.rotation = new Vec(); this.userData = {}; this.visible = true; }
  add(c) { this.children.push(c); return this; }
}
class Group extends Object3D {}
class Mesh extends Object3D { constructor(geometry, material) { super(); this.geometry = geometry; this.material = material; } }
const geo = (kind) => class { constructor(...args) { this.kind = kind; this.args = args; } };
const THREE = {
  Group, Mesh, Vector3: Vec,
  BoxGeometry: geo('Box'), SphereGeometry: geo('Sphere'), CylinderGeometry: geo('Cylinder'), TorusGeometry: geo('Torus'),
  MeshStandardMaterial: class { constructor(o = {}) { this.opts = o; } },
};

// meta / schema / default export
assert.equal(meta.id, 'bounce_pad_launcher');
assert.equal(meta.version, '2.0.0');
assert.ok(Object.keys(schema).length >= 6);
assert.ok(autodoc.includes('impulse') && autodoc.includes('Godot'));
assert.equal(mod.validate, validate);

// defaults
const d = validate();
assert.equal(d.ok, true);
assert.deepEqual(d.errors, []);
assert.deepEqual(d.params.direction, [0, 1, 0]);
assert.equal(d.params.impulse, 12);
assert.equal(validate(null).ok, true);

// clamping / invalid
const c = validate({ impulse: 9999, cooldown: -5, max_launches: 3.7, squash_amount: 5 });
assert.equal(c.ok, true);
assert.equal(c.params.impulse, 200);
assert.equal(c.params.cooldown, 0);
assert.equal(c.params.max_launches, 4);
assert.equal(c.params.squash_amount, 0.9);
const bad = validate({ impulse: 'x', launch_mode: 'nope', pad_color: 'red', direction: [0, 0, 0], show_arrow: 1 });
assert.equal(bad.ok, false);
assert.equal(bad.errors.length, 5);
assert.equal(bad.params.impulse, 12);
assert.equal(bad.params.launch_mode, 'impulse');
assert.deepEqual(bad.params.direction, [0, 1, 0]);
assert.doesNotThrow(() => validate({ direction: 42, impulse: NaN }));

// buildThree structure
const g = buildThree(THREE, { direction: [0, 2, 0], impulse: 10, cooldown: 1, anim_duration: 0.4 });
assert.ok(g instanceof Group);
assert.equal(g.children.length, 4);
assert.equal(g.userData.wishgraph.id, 'bounce_pad_launcher');
assert.equal(g.userData.wishgraph.params.impulse, 10);
assert.equal(typeof g.userData.update, 'function');
const pad = g.children.find((m) => m.name === 'Pad');
assert.equal(pad.scale.y, 1);

// update(): launch, cooldown, squash
const body = { position: { x: 0.2, y: 0.5, z: 0 }, velocity: { x: 0, y: 0, z: 0 }, mass: 2 };
const far = { position: { x: 5, y: 0.5, z: 0 }, velocity: { x: 0, y: 0, z: 0 } };
let launched = g.userData.update(0.016, { bodies: [body, far] });
assert.deepEqual(launched, [body]);
assert.equal(body.velocity.y, 5); // 10 / mass 2 along normalized +Y
assert.equal(far.velocity.y, 0);
assert.equal(g.userData.state.cooldownLeft, 1);
g.userData.update(0.05, { bodies: [] });
assert.ok(pad.scale.y < 1, 'pad squashes after launch');
assert.ok(pad.scale.x > 1, 'pad widens while squashed');
// cooldown blocks relaunch
body.velocity.y = 0;
launched = g.userData.update(0.1, { bodies: [body] });
assert.equal(launched.length, 0);
assert.equal(body.velocity.y, 0);
// after cooldown, launches again; animation eventually settles
g.userData.update(1.0, { bodies: [] });
launched = g.userData.update(0.016, { bodies: [body] });
assert.equal(launched.length, 1);
g.userData.update(1.0, { bodies: [] });
assert.equal(pad.scale.y, 1);
// determinism of stepping
const g2 = buildThree(THREE, { impulse: 10 });
assert.equal(typeof g2.userData.update(0, {}).length, 'number');

// set_velocity mode
const g3 = buildThree(THREE, { launch_mode: 'set_velocity', impulse: 7, direction: [1, 0, 0] });
const b3 = { position: { x: 0, y: 0.5, z: 0 }, velocity: { x: 0, y: 9, z: 0 } };
g3.userData.update(0.016, { bodies: [b3] });
assert.deepEqual(b3.velocity, { x: 7, y: 0, z: 0 });

// emitGodot
const o = emitGodot({ pad_color: '#00ff00' });
assert.ok(o.tscn.startsWith('[gd_scene load_steps=8 format=3]'));
for (const cls of ['Node3D', 'Area3D', 'CollisionShape3D', 'MeshInstance3D', 'StaticBody3D', 'CylinderShape3D']) {
  assert.ok(o.tscn.includes(`type="${cls}"`), cls);
}
assert.ok(o.tscn.includes('[ext_resource type="Script"') && o.tscn.includes('script = ExtResource('));
assert.ok(o.tscn.includes('Color(0.0, 1.0, 0.0, 1)'));
assert.ok(o.gd.startsWith('# SPDX-License-Identifier: Apache-2.0'));
assert.ok(o.gd.includes('extends Node3D') && o.gd.includes('@export') && o.gd.includes('_physics_process'));
assert.ok(o.gd.includes('get_overlapping_bodies'));
assert.deepEqual(emitGodot({ pad_color: '#00ff00' }), o);
assert.notEqual(emitGodot({ impulse: 50 }).gd, emitGodot({ impulse: 51 }).gd);

console.log('bounce_pad_launcher: all tests passed');
