// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import mod, { meta, schema, autodoc, validate, buildThree, emitGodot } from './breakable_ice_bridge.mjs';

// ---- minimal THREE stub ----
class Vector3 {
  constructor(x = 0, y = 0, z = 0) { this.set(x, y, z); }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
}
class Color { constructor(v) { this.value = v; } set(v) { this.value = v; return this; } }
class Obj {
  constructor() { this.children = []; this.position = new Vector3(); this.scale = new Vector3(1, 1, 1); this.visible = true; this.userData = {}; this.name = ''; }
  add(c) { this.children.push(c); return this; }
}
class Group extends Obj {}
class Mesh extends Obj { constructor(geometry, material) { super(); this.geometry = geometry; this.material = material; } }
class BoxGeometry { constructor(w, h, d) { this.w = w; this.h = h; this.d = d; } }
class MeshStandardMaterial { constructor(o = {}) { Object.assign(this, o); this.color = new Color(o.color); } }
const THREE = { Group, Mesh, BoxGeometry, MeshStandardMaterial, Vector3 };

// ---- validate ----
const d = validate();
assert.equal(d.ok, true);
assert.deepEqual(d.errors, []);
assert.ok(Object.keys(schema).length >= 6);
for (const [k, def] of Object.entries(schema)) assert.deepEqual(d.params[k], def.default, k);
assert.equal(meta.id, 'breakable_ice_bridge');
assert.equal(meta.version, '2.0.0');
assert.ok(autodoc.includes('tileCount') && autodoc.includes('Godot'));
assert.equal(mod.validate, validate);

const c = validate({ tileCount: 999, dwellTime: -5, dwellJitter: 7, gravity: 1e9 });
assert.equal(c.ok, true);
assert.equal(c.params.tileCount, 32);
assert.equal(c.params.dwellTime, 0);
assert.equal(c.params.dwellJitter, 1);
assert.equal(c.params.gravity, 100);
const bad = validate({ tileCount: 'x', axis: 'q', iceColor: 'red', regrow: 1, origin: [1, 2], nope: 1 });
assert.equal(bad.ok, false);
assert.ok(bad.errors.length >= 6);
assert.equal(bad.params.tileCount, 8);
assert.equal(bad.params.axis, 'z');
for (const junk of [null, 42, 'str', [], NaN]) assert.doesNotThrow(() => validate(junk));
assert.equal(validate(null).params.tileCount, 8);

// ---- buildThree ----
const g = buildThree(THREE, { tileCount: 4, dwellTime: 1, dwellJitter: 0, crackDelay: 0.5, fallDuration: 1, regrowDelay: 2, regrowDuration: 1, origin: [10, 0, 0] });
assert.equal(g.children.length, 4);
assert.equal(g.userData.wishgraph.id, 'breakable_ice_bridge');
assert.equal(g.userData.wishgraph.params.tileCount, 4);
assert.equal(typeof g.userData.update, 'function');
assert.equal(g.position.x, 10);
assert.deepEqual(g.userData.getTileStates(), ['solid', 'solid', 'solid', 'solid']);

// Actor (world space) stands on tile 0 (z = -2.4 local: pitch 1.6, 4 tiles).
const t0 = g.children[0];
const actor = { x: 10 + t0.position.x, y: 0.15 + 0.3, z: t0.position.z };
g.userData.update(0.5, { actors: [actor] });
assert.deepEqual(g.userData.getTileStates(), ['solid', 'solid', 'solid', 'solid']);
g.userData.update(0.6, { actors: [actor] });
assert.equal(g.userData.getTileStates()[0], 'cracked');
assert.equal(g.userData.getTileStates()[1], 'solid');
assert.equal(t0.material.color.value, '#e8f6ff');
g.userData.update(0.5, { actors: [] });
assert.equal(g.userData.getTileStates()[0], 'falling');
const y0 = t0.position.y;
g.userData.update(0.25, {});
assert.ok(t0.position.y < y0, 'tile should fall');
g.userData.update(1, {});
assert.equal(g.userData.getTileStates()[0], 'gone');
assert.equal(t0.visible, false);
g.userData.update(2, {});
assert.equal(g.userData.getTileStates()[0], 'regrowing');
assert.equal(t0.visible, true);
g.userData.update(1, {});
assert.equal(g.userData.getTileStates()[0], 'solid');
assert.equal(t0.position.y, 0);
assert.equal(t0.material.color.value, '#a8e0ff');

// dwell resets when the actor leaves; no regrow keeps tile gone
const g2 = buildThree(THREE, { tileCount: 2, dwellTime: 1, dwellJitter: 0, regrow: false, crackDelay: 0, fallDuration: 0.1 });
const a2 = { position: { x: g2.children[0].position.x, y: 0.2, z: g2.children[0].position.z } };
g2.userData.update(0.9, { actors: [a2] });
g2.userData.update(0.1, {});
g2.userData.update(0.9, { actors: [a2] });
assert.equal(g2.userData.getTileStates()[0], 'solid');
g2.userData.update(0.2, { actors: [a2] });
g2.userData.update(0.1, {});
g2.userData.update(0.2, {});
g2.userData.update(100, {});
assert.equal(g2.userData.getTileStates()[0], 'gone');

// determinism of the jittered dwell
const dw = (s) => buildThree(THREE, { seed: s }).userData.tiles.map((t) => t.need);
assert.deepEqual(dw(5), dw(5));
assert.notDeepEqual(dw(5), dw(6));

// ---- emitGodot ----
const e = emitGodot({ tileCount: 3, axis: 'x' });
assert.ok(e.tscn.startsWith('[gd_scene load_steps=6 format=3]'));
for (const cls of ['Node3D', 'AnimatableBody3D', 'CollisionShape3D', 'MeshInstance3D', 'Area3D', 'BoxShape3D', 'BoxMesh', 'StandardMaterial3D']) {
  assert.ok(e.tscn.includes(cls), cls);
}
assert.equal((e.tscn.match(/type="AnimatableBody3D"/g) || []).length, 3);
assert.ok(e.tscn.includes('[ext_resource type="Script"') && e.tscn.includes('script = ExtResource("1_script")'));
assert.ok(e.gd.startsWith('# SPDX-License-Identifier: Apache-2.0'));
assert.ok(e.gd.includes('extends Node3D') && e.gd.includes('@export var dwell_time: float') && e.gd.includes('func _physics_process(delta: float) -> void:'));
assert.deepEqual(emitGodot({ tileCount: 3, axis: 'x' }), e);
assert.notEqual(emitGodot({ tileCount: 5 }).tscn, e.tscn);

// ---- no stray license / path text in emitted output ----
for (const s of [e.tscn, e.gd, autodoc]) assert.ok(!/https?:\/\//.test(s));

console.log('PASS breakable_ice_bridge: all tests ok');
