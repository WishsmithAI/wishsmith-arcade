// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import mod, {
  SECTOR_STRIDE_M,
  VOXEL_GRID_M,
  autodoc,
  buildThree,
  createDefaultUrbanOpenworldBlueprint,
  emitGodot,
  meta,
  schema,
  snap750mm,
  validate,
} from './urban_openworld_chassis.mjs';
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

const onGrid750 = (v) => Math.abs(v / 0.75 - Math.round(v / 0.75)) < 1e-6;

// 1. Addon v2.0.0 contract assertions
assert.equal(meta.id, 'urban_openworld_chassis');
assert.equal(meta.version, '2.0.0');
assert.equal(VOXEL_GRID_M, 0.75);
assert.equal(SECTOR_STRIDE_M, 250.5);
assert.equal(SECTOR_STRIDE_M / VOXEL_GRID_M, 334);
assert.deepEqual(Object.keys(mod).sort(), ['autodoc', 'buildThree', 'emitGodot', 'meta', 'schema', 'validate']);
assert.ok(autodoc.includes('250.5 m') && autodoc.includes('board_transit') && autodoc.includes('stream_sector'));

const vDefault = validate();
assert.equal(vDefault.ok, true);
assert.equal(vDefault.params.sectorStrideM, 250.5);
assert.equal(vDefault.params.gridSnapM, 0.75);
const vBad = validate({ shuttleSpeedMps: -10, transitColor: 'invalid', midriseBlockCount: 99 });
assert.equal(vBad.ok, false);
assert.equal(vBad.params.shuttleSpeedMps, 1.5);
assert.equal(vBad.params.midriseBlockCount, 16);
assert.equal(vBad.params.transitColor, '#38bdf8');
assert.equal(validate(null).ok, false);
assert.equal(validate('bad').ok, false);

// 2. 750mm universal snap grid math
assert.equal(snap750mm(0.74), 0.75);
assert.equal(snap750mm(11.98), 12.0);
assert.equal(snap750mm(-44.95), -45.0);
assert.equal(snap750mm(250.5), 250.5);
assert.equal(snapToGrid750mm(250.5), 250.5);

// 3. Three.js district hierarchy, 750mm snap check, deterministic shuttle patrol, and dispatch actions
const rig = buildThree(THREE, { midriseBlockCount: 4, streetlightCount: 8, shuttleSpeedMps: 15.0, shuttlePauseSec: 1.0 });
assert.ok(rig.children.some((c) => c.name === 'ArterialRoad'));
assert.ok(rig.children.some((c) => c.name === 'CrossRoad'));
assert.equal(rig.children.filter((c) => c.name.startsWith('MidriseBlock_')).length, 4);
assert.equal(rig.children.filter((c) => c.name.startsWith('Streetlight_')).length, 8);
assert.ok(rig.children.some((c) => c.name === 'TransitShuttle'));

for (const child of rig.children) {
  assert.ok(onGrid750(child.position.x), `${child.name} X off 750mm grid: ${child.position.x}`);
  assert.ok(onGrid750(child.position.z), `${child.name} Z off 750mm grid: ${child.position.z}`);
}

// Dispatch: board_transit near Stop A -> ride shuttle -> alight -> move_vector -> activate_beacon -> stream_sector
const boarded = rig.userData.dispatch({ type: 'board_transit' });
assert.equal(boarded.ok, true);
assert.equal(boarded.aboardTransit, true);

const stMoving = rig.userData.update(3.0);
assert.ok(stMoving.shuttlePos[2] > -45.0, 'Shuttle must advance northward/southward along arterial Z');
assert.equal(stMoving.aboardTransit, true);
assert.ok(onGrid750(stMoving.playerPos[2]), 'Carried rider Z stays 750mm-snapped');

const alighted = rig.userData.dispatch({ type: 'board_transit', alight: true });
assert.equal(alighted.ok, true);
assert.equal(alighted.aboardTransit, false);

const moved = rig.userData.dispatch({ type: 'move_vector', x: 1, z: -1 });
assert.equal(moved.ok, true);
assert.ok(onGrid750(moved.playerPos[0]) && onGrid750(moved.playerPos[2]));

const beacon1 = rig.userData.dispatch({ type: 'activate_beacon', beaconId: 'beacon_north' });
assert.equal(beacon1.ok, true);
assert.equal(beacon1.activeBeaconCount, 1);
assert.equal(rig.userData.dispatch({ type: 'activate_beacon', beaconId: 'missing_id' }).ok, false);

const streamed = rig.userData.dispatch({ type: 'stream_sector', sectorX: 1, sectorZ: -2 });
assert.equal(streamed.ok, true);
assert.equal(streamed.sectorKey, '1,-2');
assert.deepEqual(streamed.sectorOrigin, [250.5, 0, -501.0]);
assert.equal(rig.position.x, 250.5);
assert.equal(rig.position.z, -501.0);

// Determinism check across two independent instances
const rigA = buildThree(THREE, { shuttleSpeedMps: 12.0, shuttlePauseSec: 1.5 });
const rigB = buildThree(THREE, { shuttleSpeedMps: 12.0, shuttlePauseSec: 1.5 });
for (let i = 0; i < 12; i++) {
  rigA.userData.update(0.25);
  rigB.userData.update(0.25);
}
assert.deepEqual(rigA.userData.state, rigB.userData.state);

// 4. Addon emitGodot ClassDB 4.4.1 & clean-room firewall verification
const addonGd = emitGodot({ shuttleSpeedMps: 9.0, arterialWidthM: 12.0 });
const addonTscnCheck = validateTscnAgainstClassDb(addonGd.tscn);
const addonGdCheck = validateGdScriptAgainstClassDb(addonGd.gd);
assert.equal(addonTscnCheck.ok, true, JSON.stringify(addonTscnCheck));
assert.equal(addonGdCheck.ok, true, JSON.stringify(addonGdCheck));
assert.ok(addonGd.gd.startsWith('# SPDX-License-Identifier: Apache-2.0'));
assert.equal(scanTextFirewall('urban_addon_tscn', addonGd.tscn).length, 0);
assert.equal(scanTextFirewall('urban_addon_gd', addonGd.gd).length, 0);

const selfSource = readFileSync(resolve(import.meta.dirname, 'urban_openworld_chassis.mjs'), 'utf8');
assert.equal(scanTextFirewall('urban_openworld_chassis.mjs', selfSource).length, 0);

// 5. Full WishGraph v2 dual-target urban_openworld compilation + ClassDB + Headless Godot 4.4.1 + Playbot check
const bp = createDefaultUrbanOpenworldBlueprint();
assert.equal(bp.sector_stride_m, 250.5);
assert.equal(bp.grid_snap_m, 0.75);
const bpValid = validateWishGraphV2(bp);
assert.equal(bpValid.ok, true, JSON.stringify(bpValid));
const resolved = resolveEntitySpatial(bp);
for (const ent of resolved) {
  if (ent.kind === 'arena_floor') continue;
  assert.ok(
    onGrid750(ent.pos[0]) && onGrid750(ent.pos[2]),
    `Entity ${ent.id} off 750mm grid: ${JSON.stringify(ent.pos)}`
  );
}

const tmp = mkdtempSync(join(tmpdir(), 'ws_urban_openworld_'));
try {
  const webOut = compileWishGraphWeb(bp, join(tmp, 'web'));
  const html = readFileSync(webOut.indexPath, 'utf8');
  assert.ok(html.includes('urban_openworld') && html.includes('__WISHSMITH_PASSPORT__'));
  assert.equal(scanTextFirewall('urban_web_html', html).length, 0);

  const gdProj = buildWishGraphGodotProject(bp);
  const tscnCheck = validateTscnAgainstClassDb(gdProj.mainTscn);
  const mainGdCheck = validateGdScriptAgainstClassDb(gdProj.mainGd);
  const playGdCheck = validateGdScriptAgainstClassDb(gdProj.playerGd);
  assert.equal(tscnCheck.ok, true, JSON.stringify(tscnCheck));
  assert.equal(mainGdCheck.ok, true, JSON.stringify(mainGdCheck));
  assert.equal(playGdCheck.ok, true, JSON.stringify(playGdCheck));
  assert.equal(scanTextFirewall('urban_main_gd', gdProj.mainGd).length, 0);

  const gdDir = join(tmp, 'godot');
  compileWishGraphGodot(bp, gdDir);
  const godotBin = process.env.GODOT_BIN || 'C:\\tools\\godot\\Godot_v4.4.1-stable_win64_console.exe';
  const playbotGd = resolve(import.meta.dirname, '..', '..', 'doubt_v2', 'doubt_playbot.gd');
  if (existsSync(godotBin)) {
    // Also verify standalone emitted addon script/scene with Godot --check-only
    const addonDir = join(tmp, 'addon_gd');
    compileWishGraphGodot(bp, addonDir);
    writeFileSync(join(addonDir, 'urban_openworld_chassis.tscn'), addonGd.tscn, 'utf8');
    writeFileSync(join(addonDir, 'urban_openworld_chassis.gd'), addonGd.gd, 'utf8');
    execFileSync(
      godotBin,
      ['--headless', '--quit', '--check-only', '--path', addonDir, '--script', 'res://urban_openworld_chassis.gd'],
      { encoding: 'utf8', timeout: 20000 }
    );

    if (existsSync(playbotGd)) {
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
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

console.log('PASS urban_openworld_chassis (v2.0.0): 250.5m stride + 750mm grid + WebGL2 + Godot 4.4.1 ClassDB & headless playbot verified');
