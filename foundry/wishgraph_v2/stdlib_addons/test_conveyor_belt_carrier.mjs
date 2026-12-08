// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import mod, { meta, schema, autodoc, validate, buildThree, emitGodot } from './conveyor_belt_carrier.mjs';

// ---- tiny THREE stub -------------------------------------------------------
class Vec3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
}
class Obj {
  constructor() { this.children = []; this.position = new Vec3(); this.rotation = new Vec3(); this.userData = {}; this.name = ''; }
  add(c) { this.children.push(c); return this; }
}
class Group extends Obj {}
class Mesh extends Obj { constructor(geometry, material) { super(); this.geometry = geometry; this.material = material; } }
class BoxGeometry { constructor(w, h, d) { this.w = w; this.h = h; this.d = d; } }
class MeshStandardMaterial { constructor(o = {}) { this.color = o.color; } }
const THREE = { Group, Mesh, BoxGeometry, MeshStandardMaterial, Vector3: Vec3 };

// ---- meta / schema / default export ---------------------------------------
assert.equal(meta.id, 'conveyor_belt_carrier');
assert.equal(meta.version, '2.0.0');
assert.ok(Object.keys(schema).length >= 6);
assert.ok(typeof autodoc === 'string' && autodoc.includes('## Godot 4.4.1') && autodoc.includes('## Web'));
for (const k of Object.keys(schema)) assert.ok(autodoc.includes(k), 'autodoc mentions ' + k);
assert.deepEqual(Object.keys(mod).sort(), ['autodoc', 'buildThree', 'emitGodot', 'meta', 'schema', 'validate']);

// ---- validate --------------------------------------------------------------
const d = validate();
assert.equal(d.ok, true);
assert.deepEqual(d.errors, []);
for (const [k, s] of Object.entries(schema)) assert.deepEqual(d.params[k], s.default, k);

const c = validate({ speed: 999, stripe_count: 3.7, length: -5, direction: [0, 0, 0], belt_color: 'red', reversed: 'yes', style: 'bogus' });
assert.equal(c.ok, false);
assert.equal(c.params.speed, schema.speed.max);
assert.equal(c.params.stripe_count, 4);
assert.equal(c.params.length, schema.length.min);
assert.deepEqual(c.params.direction, [1, 0, 0]);
assert.equal(c.params.belt_color, schema.belt_color.default);
assert.equal(c.params.reversed, false);
assert.equal(c.params.style, 'flat');
assert.ok(c.errors.length >= 4);
assert.doesNotThrow(() => validate(null));
assert.doesNotThrow(() => validate('junk'));
assert.doesNotThrow(() => validate({ speed: NaN, direction: 'x' }));
assert.deepEqual(validate({ direction: { x: 0, y: 0, z: 2 } }).params.direction, [0, 0, 2]);

// ---- buildThree ------------------------------------------------------------
const g = buildThree(THREE, { direction: [1, 0, 0], speed: 2, stripe_count: 4, length: 4, rails: true });
assert.ok(g instanceof Group);
assert.equal(g.userData.wishgraph.id, 'conveyor_belt_carrier');
assert.equal(g.userData.wishgraph.params.stripe_count, 4);
assert.equal(typeof g.userData.update, 'function');
const stripes = g.children.filter((m) => m.name.startsWith('Stripe'));
assert.equal(stripes.length, 4);
assert.ok(g.children.some((m) => m.name === 'Belt'));
assert.equal(g.children.filter((m) => m.name.startsWith('Rail')).length, 2);
assert.equal(g.children.length, 1 + 4 + 2);
assert.equal(stripes[0].position.x, -2); // pitch 1, offset 0

const body = { position: new Vec3(0, 0.1, 0) };
const off = { position: new Vec3(10, 0.1, 0) };
const high = { position: new Vec3(0, 5, 0) };
const st = g.userData.update(0.25, { bodies: [body, off, high] });
assert.equal(st.carried, 1);
assert.ok(Math.abs(body.position.x - 0.5) < 1e-9);
assert.equal(off.position.x, 10);
assert.equal(high.position.x, 0);
assert.ok(Math.abs(st.offset - 0.5) < 1e-9);
assert.ok(Math.abs(stripes[0].position.x - -1.5) < 1e-9);

// reversed: bodies and stripes move the other way
const gr = buildThree(THREE, { reversed: true, speed: 2, stripe_count: 4, length: 4 });
const b2 = { position: new Vec3(0, 0, 0) };
gr.userData.update(0.25, { bodies: [b2] });
assert.ok(Math.abs(b2.position.x + 0.5) < 1e-9);
assert.ok(Math.abs(gr.userData.state.offset - 3.5) < 1e-9);

// direction along +Z: group yawed, carried body moves in z
const gz = buildThree(THREE, { direction: [0, 0, 1], speed: 2 });
const b3 = { position: new Vec3(0, 0, 0) };
gz.userData.update(0.5, { bodies: [b3] });
assert.ok(Math.abs(b3.position.z - 1) < 1e-9 && Math.abs(b3.position.x) < 1e-9);

// disabled belt does nothing; bad dt tolerated
const gd0 = buildThree(THREE, { enabled: false });
const b4 = { position: new Vec3(0, 0, 0) };
gd0.userData.update(1, { bodies: [b4] });
assert.equal(b4.position.x, 0);
assert.doesNotThrow(() => g.userData.update(undefined));
assert.doesNotThrow(() => g.userData.update(NaN, null));

// determinism of the Three build
const snap = (grp) => JSON.stringify(grp.children.map((m) => [m.name, m.position.x, m.position.y, m.position.z]));
assert.equal(snap(buildThree(THREE, { speed: 5 })), snap(buildThree(THREE, { speed: 5 })));

// ---- emitGodot -------------------------------------------------------------
const e = emitGodot({ direction: [0, 0, 1], speed: 3, stripe_count: 5 });
assert.ok(e.tscn.startsWith('[gd_scene load_steps='));
assert.match(e.tscn.split('\n')[0], /^\[gd_scene load_steps=\d+ format=3\]$/);
const steps = Number(/load_steps=(\d+)/.exec(e.tscn)[1]);
const resCount = (e.tscn.match(/^\[(ext_resource|sub_resource)/gm) || []).length;
assert.equal(steps, resCount + 1);
for (const cls of ['StaticBody3D', 'CollisionShape3D', 'MeshInstance3D', 'Node3D', 'BoxShape3D', 'BoxMesh', 'StandardMaterial3D']) {
  assert.ok(e.tscn.includes(cls), cls);
}
assert.ok(e.tscn.includes('type="Script"') && e.tscn.includes('script = ExtResource('));
assert.ok(e.tscn.includes('constant_linear_velocity = Vector3(0, 0, 3)'));
assert.equal((e.tscn.match(/name="Stripe\d+"/g) || []).length, 5);
// sub_resources must be declared before they are referenced
assert.ok(e.tscn.indexOf('id="Mat_belt"') < e.tscn.indexOf('SubResource("Mat_belt")'));

const er = emitGodot({ direction: [0, 0, 1], speed: 3, reversed: true });
assert.ok(er.tscn.includes('constant_linear_velocity = Vector3(0, 0, -3)'));
assert.ok(emitGodot({ enabled: false }).tscn.includes('constant_linear_velocity = Vector3(0, 0, 0)'));

assert.ok(e.gd.startsWith('# SPDX-License-Identifier: Apache-2.0'));
assert.ok(e.gd.includes('extends StaticBody3D'));
assert.ok(e.gd.includes('@export var speed: float'));
assert.ok(e.gd.includes('constant_linear_velocity'));
assert.ok(e.gd.includes('func _physics_process(delta: float) -> void:'));
assert.ok(!e.gd.includes('${'));

assert.deepEqual(emitGodot({ speed: 4 }), emitGodot({ speed: 4 }));
assert.notDeepEqual(emitGodot({ speed: 4 }), emitGodot({ speed: 5 }));
assert.doesNotThrow(() => emitGodot({ speed: 'bad', label: 'a b/c' }));
assert.ok(emitGodot({ label: 'a b/c' }).tscn.includes('[node name="a_b_c" type="StaticBody3D"]'));

console.log('PASS conveyor_belt_carrier: all assertions OK');
