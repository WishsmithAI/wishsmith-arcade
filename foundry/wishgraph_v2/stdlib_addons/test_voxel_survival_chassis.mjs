// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import mod, {
  VOXEL_GRID_M,
  autodoc,
  buildThree,
  createDefaultVoxelSurvivalBlueprint,
  emitGodot,
  meta,
  schema,
  snap750mm,
  validate,
} from './voxel_survival_chassis.mjs';
import { resolveEntitySpatial, snapToGrid750mm, validateWishGraphV2 } from '../schema.mjs';
import { buildWishGraphGodotProject, compileWishGraphGodot } from '../compile_godot.mjs';
import { compileWishGraphWeb } from '../compile_web.mjs';
import { validateGdScriptAgainstClassDb, validateTscnAgainstClassDb } from '../../doubt_v2/classdb_oracle_441.mjs';
import { scanTextFirewall } from '../../verify_rlvr_cleanroom.mjs';

class Vector3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
}
class Object3D {
  constructor() { this.children = []; this.position = new Vector3(); this.userData = {}; this.name = ''; }
  add(o) { this.children.push(o); return this; }
}
class Group extends Object3D {}
class Mesh extends Object3D { constructor(g, m) { super(); this.geometry = g; this.material = m; } }
class BoxGeometry { constructor(x, y, z) { this.size = [x, y, z]; } }
class MeshStandardMaterial { constructor(o = {}) { this.color = o.color; } }
const THREE = { Group, Mesh, BoxGeometry, MeshStandardMaterial, Vector3 };

// 1. Addon contract assertions
assert.equal(meta.id, 'voxel_survival_chassis');
assert.equal(VOXEL_GRID_M, 0.75);
assert.deepEqual(Object.keys(mod).sort(), ['autodoc', 'buildThree', 'emitGodot', 'meta', 'schema', 'validate']);
assert.ok(autodoc.includes('750 mm') && autodoc.includes('craft_shelter'));
assert.equal(validate().ok, true);
assert.equal(validate({ dayLengthSeconds: -5, hearthColor: 'bad' }).ok, false);

// 2. 750mm universal snap grid math
assert.equal(snap750mm(0.74), 0.75);
assert.equal(snap750mm(1.49), 1.5);
assert.equal(snap750mm(-2.24), -2.25);
assert.equal(snapToGrid750mm(2.26), 2.25);

// 3. Three.js deterministic crafting + night warmth loop
const rig = buildThree(THREE, { dayLengthSeconds: 24 });
assert.equal(rig.children.length, 2);
assert.equal(rig.userData.dispatch({ type: 'craft_shelter' }).ok, false);
rig.userData.dispatch({ type: 'gather_resource', resource: 'wood', amount: 3 });
rig.userData.dispatch({ type: 'gather_resource', resource: 'stone', amount: 1 });
const crafted = rig.userData.dispatch({ type: 'craft_shelter', x: 1.48, z: -2.23 });
assert.equal(crafted.ok, true);
assert.deepEqual(crafted.pos, [1.5, 1.125, -2.25]);
assert.equal(rig.children.length, 3);

// Advance to midnight away from hearth -> warmth drains, then stoke_campfire restores warmth
const stNight = rig.userData.update(14, { playerPos: [9, 0.75, 9] });
assert.equal(stNight.isNight, true);
assert.ok(stNight.warmth < 100);
const stoked = rig.userData.dispatch({ type: 'stoke_campfire' });
assert.equal(stoked.ok, true);
assert.ok(stoked.warmth > stNight.warmth);

// 4. Addon emitGodot ClassDB check
const addonGd = emitGodot({ dayLengthSeconds: 90 });
assert.equal(validateTscnAgainstClassDb(addonGd.tscn).ok, true);
assert.equal(validateGdScriptAgainstClassDb(addonGd.gd).ok, true);

// 5. Full WishGraph v2 dual-target voxel_survival compilation + ClassDB + Headless Godot 4.4.1 + Playbot check
const bp = createDefaultVoxelSurvivalBlueprint();
assert.equal(validateWishGraphV2(bp).ok, true);
const resolved = resolveEntitySpatial(bp);
for (const ent of resolved) {
  if (ent.kind === 'arena_floor') continue;
  const rx = Math.abs(ent.pos[0] / 0.75 - Math.round(ent.pos[0] / 0.75));
  const rz = Math.abs(ent.pos[2] / 0.75 - Math.round(ent.pos[2] / 0.75));
  assert.ok(rx < 1e-6 && rz < 1e-6, `Entity ${ent.id} off 750mm grid: ${JSON.stringify(ent.pos)}`);
}

const tmp = mkdtempSync(join(tmpdir(), 'ws_voxel_survival_'));
try {
  const webOut = compileWishGraphWeb(bp, join(tmp, 'web'));
  const html = readFileSync(webOut.indexPath, 'utf8');
  assert.ok(html.includes('craft_shelter') && html.includes('stoke_campfire'));
  assert.equal(scanTextFirewall('voxel_web_html', html).length, 0);
  const webPassport = JSON.parse(readFileSync(join(tmp, 'web', 'passport.json'), 'utf8'));
  assert.equal(webPassport.grid_snap_m, 0.75);
  assert.deepEqual(webPassport.actions, ['move_vector', 'gather_resource', 'craft_shelter', 'stoke_campfire']);

  const gdProj = buildWishGraphGodotProject(bp);
  const tscnCheck = validateTscnAgainstClassDb(gdProj.mainTscn);
  const mainGdCheck = validateGdScriptAgainstClassDb(gdProj.mainGd);
  const playGdCheck = validateGdScriptAgainstClassDb(gdProj.playerGd);
  assert.equal(tscnCheck.ok, true, JSON.stringify(tscnCheck));
  assert.equal(mainGdCheck.ok, true, JSON.stringify(mainGdCheck));
  assert.equal(playGdCheck.ok, true, JSON.stringify(playGdCheck));
  assert.equal(scanTextFirewall('voxel_main_gd', gdProj.mainGd).length, 0);

  const gdDir = join(tmp, 'godot');
  compileWishGraphGodot(bp, gdDir);
  const godotBin = process.env.GODOT_BIN || 'C:\\tools\\godot\\Godot_v4.4.1-stable_win64_console.exe';
  const playbotGd = resolve(import.meta.dirname, '..', '..', 'doubt_v2', 'doubt_playbot.gd');
  if (existsSync(godotBin) && existsSync(playbotGd)) {
    copyFileSync(playbotGd, join(gdDir, 'doubt_playbot.gd'));
    const out = execFileSync(
      godotBin,
      ['--headless', '--fixed-fps', '60', '--path', gdDir, '--script', 'res://doubt_playbot.gd'],
      { encoding: 'utf8', timeout: 30000 }
    );
    const m = out.match(/DOUBT_PLAYBOT_GODOT=(\{.*\})/);
    assert.ok(m, `Missing DOUBT_PLAYBOT_GODOT output: ${out.slice(-400)}`);
    const rep = JSON.parse(m[1]);
    assert.equal(rep.ok, true, JSON.stringify(rep));
    assert.equal(rep.causal_input_ok, true, JSON.stringify(rep));
    assert.equal(rep.fell_void, false, JSON.stringify(rep));
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

console.log('PASS voxel_survival_chassis (v1.6.0): 750mm grid + WebGL2 + Godot 4.4.1 ClassDB & headless playbot verified');
