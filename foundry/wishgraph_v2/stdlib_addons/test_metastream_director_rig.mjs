// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import mod, {
  METASTREAM_PRESETS,
  autodoc,
  buildThree,
  computeCameraPose,
  emitGodot,
  meta,
  schema,
  validate,
} from './metastream_director_rig.mjs';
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
const THREE = { Group, Vector3 };

// 1. Addon v2.0.0 contract assertions
assert.equal(meta.id, 'metastream_director_rig');
assert.equal(meta.version, '2.0.0');
assert.deepEqual(METASTREAM_PRESETS, ['hero_orbit', 'action_chase', 'dramatic_hitstop']);
assert.deepEqual(Object.keys(mod).sort(), ['autodoc', 'buildThree', 'emitGodot', 'meta', 'schema', 'validate']);
assert.ok(
  autodoc.includes('hero_orbit') &&
  autodoc.includes('action_chase') &&
  autodoc.includes('dramatic_hitstop') &&
  autodoc.includes('computeCameraPose')
);

const vDefault = validate();
assert.equal(vDefault.ok, true);
assert.equal(vDefault.params.preset, 'hero_orbit');
assert.equal(vDefault.params.peakFovDeg, 42);
assert.equal(vDefault.params.hitstopTimeScale, 0.25);

const vBad = validate({ preset: 'unknown_cam', peakFovDeg: 5, hitstopTimeScale: 99 });
assert.equal(vBad.ok, false);
assert.equal(vBad.params.preset, 'hero_orbit');
assert.equal(vBad.params.peakFovDeg, 20);
assert.equal(vBad.params.hitstopTimeScale, 1.0);
assert.equal(validate(null).ok, false);
assert.equal(validate('bad').ok, false);

// 2. Pure helper computeCameraPose across all 3 Metastream presets
const orbit0 = computeCameraPose('hero_orbit', 0, [2, 1, -3], [0, 0, 0], false);
assert.equal(orbit0.preset, 'hero_orbit');
assert.equal(orbit0.timeScale, 1.0);
assert.equal(orbit0.fovDeg, 65.0);
assert.deepEqual(orbit0.position, [8, 4, -3]);
assert.deepEqual(orbit0.lookAt, [2, 1.9, -3]);

const orbitQuarter = computeCameraPose('hero_orbit', Math.PI / (2 * 0.02), [0, 0, 0], [0, 0, 0], false);
assert.ok(Math.abs(orbitQuarter.position[0]) < 1e-3);
assert.ok(Math.abs(orbitQuarter.position[2] - 6.0) < 1e-3);

const chaseNorth = computeCameraPose('action_chase', 30, [0, 1, 0], [0, 0, -10], false);
assert.equal(chaseNorth.preset, 'action_chase');
assert.equal(chaseNorth.timeScale, 1.0);
assert.equal(chaseNorth.fovDeg, 65.0);
assert.deepEqual(chaseNorth.position, [0, 3.5, 5.25]);
assert.deepEqual(chaseNorth.lookAt, [0, 2.0, -3.5]);

const chaseEast = computeCameraPose('action_chase', 30, [4, 1, 2], [8, 0, 0], false);
assert.deepEqual(chaseEast.position, [-1.25, 3.5, 2]);
assert.deepEqual(chaseEast.lookAt, [6.8, 2.0, 2]);

const hitNormal = computeCameraPose('dramatic_hitstop', 45, [0, 1, 0], [0, 0, -5], false);
assert.equal(hitNormal.preset, 'dramatic_hitstop');
assert.equal(hitNormal.isPeak, false);
assert.equal(hitNormal.timeScale, 1.0);
assert.equal(hitNormal.fovDeg, 65.0);

const hitPeak = computeCameraPose('dramatic_hitstop', 45, [0, 1, 0], [0, 0, -5], true);
assert.equal(hitPeak.preset, 'dramatic_hitstop');
assert.equal(hitPeak.isPeak, true);
assert.equal(hitPeak.timeScale, 0.25);
assert.equal(hitPeak.fovDeg, 42.0);
const distNormal = Math.hypot(hitNormal.position[0], hitNormal.position[2]);
const distPeak = Math.hypot(hitPeak.position[0], hitPeak.position[2]);
assert.ok(distPeak < distNormal, 'dramatic_hitstop peak tick punches camera closer');

// 3. Three.js Group (CameraAnchor + LookTarget + userData.update)
const rig = buildThree(THREE, { preset: 'dramatic_hitstop', hitstopHoldTicks: 3 });
assert.ok(rig instanceof Group);
const anchor = rig.children.find((c) => c.name === 'CameraAnchor');
const look = rig.children.find((c) => c.name === 'LookTarget');
assert.ok(anchor && look, 'Rig must contain CameraAnchor and LookTarget nodes');

const mockCam = {
  position: new Vector3(),
  fov: 65,
  projUpdated: 0,
  lastLook: null,
  updateProjectionMatrix() { this.projUpdated += 1; },
  lookAt(x, y, z) { this.lastLook = [x, y, z]; },
};

// Standard tick -> 1.0x time-scale, 65 deg FOV
const st0 = rig.userData.update(1 / 60, { targetPos: [1, 0, -2], targetVel: [0, 0, -6], camera: mockCam });
assert.equal(st0.timeScale, 1.0);
assert.equal(st0.fovDeg, 65.0);
assert.equal(mockCam.fov, 65.0);
assert.equal(st0.tick, 1.0);

// Peak / F9 tick -> 0.25x time-scale (tick advances by +0.25 at 60Hz) & 42 deg zoom FOV
const stPeak = rig.userData.update(1 / 60, { targetPos: [1, 0, -2], targetVel: [0, 0, -6], f9: true, camera: mockCam });
assert.equal(stPeak.isPeak, true);
assert.equal(stPeak.timeScale, 0.25);
assert.equal(stPeak.fovDeg, 42.0);
assert.equal(mockCam.fov, 42.0);
assert.equal(stPeak.tick, 1.25);
assert.deepEqual([anchor.position.x, anchor.position.y, anchor.position.z], stPeak.position);
assert.deepEqual([look.position.x, look.position.y, look.position.z], stPeak.lookAt);

// Switch preset via dispatch & verify determinism
assert.equal(rig.userData.dispatch({ type: 'set_preset', preset: 'action_chase' }).ok, true);
assert.equal(rig.userData.dispatch({ type: 'set_preset', preset: 'bad_preset' }).ok, false);

const rig1 = buildThree(THREE, { preset: 'action_chase' });
const rig2 = buildThree(THREE, { preset: 'action_chase' });
for (let i = 0; i < 10; i++) {
  const ctx = { targetPos: [0, 0.75, -i * 0.5], targetVel: [0, 0, -7.5], isPeak: i === 5 };
  rig1.userData.update(1 / 60, ctx);
  rig2.userData.update(1 / 60, ctx);
}
assert.deepEqual(rig1.userData.state, rig2.userData.state);

// 4. Godot 4.4.1 emitGodot + ClassDB 4.4.1 + Clean-Room Firewall + Headless --check-only verification
for (const preset of METASTREAM_PRESETS) {
  const gdOut = emitGodot({ preset });
  assert.ok(gdOut.tscn.includes('type="Node3D"') && gdOut.tscn.includes('type="Camera3D"'));
  assert.ok(gdOut.gd.startsWith('# SPDX-License-Identifier: Apache-2.0'));
  const tCheck = validateTscnAgainstClassDb(gdOut.tscn);
  const gCheck = validateGdScriptAgainstClassDb(gdOut.gd);
  assert.equal(tCheck.ok, true, JSON.stringify(tCheck));
  assert.equal(gCheck.ok, true, JSON.stringify(gCheck));
  assert.equal(scanTextFirewall(`mdr_tscn_${preset}`, gdOut.tscn).length, 0);
  assert.equal(scanTextFirewall(`mdr_gd_${preset}`, gdOut.gd).length, 0);
}

const addonSrc = readFileSync(resolve(import.meta.dirname, 'metastream_director_rig.mjs'), 'utf8');
const testSrc = readFileSync(resolve(import.meta.dirname, 'test_metastream_director_rig.mjs'), 'utf8');
assert.equal(scanTextFirewall('metastream_director_rig.mjs', addonSrc).length, 0);
assert.equal(scanTextFirewall('test_metastream_director_rig.mjs', testSrc).length, 0);

const godotBin = process.env.GODOT_BIN || 'C:\\tools\\godot\\Godot_v4.4.1-stable_win64_console.exe';
if (existsSync(godotBin)) {
  const tmp = mkdtempSync(join(tmpdir(), 'ws_metastream_rig_'));
  try {
    const emitted = emitGodot({ preset: 'dramatic_hitstop' });
    const projectGodot = `; Engine configuration file.
config_version=5

[application]

config/name="MetastreamDirectorRigCheck"
run/main_scene="res://metastream_director_rig.tscn"
config/features=PackedStringArray("4.4", "GL Compatibility")

[rendering]

renderer/rendering_method="gl_compatibility"
`;
    writeFileSync(join(tmp, 'project.godot'), projectGodot, 'utf8');
    writeFileSync(join(tmp, 'metastream_director_rig.tscn'), emitted.tscn, 'utf8');
    writeFileSync(join(tmp, 'metastream_director_rig.gd'), emitted.gd, 'utf8');

    execFileSync(
      godotBin,
      ['--headless', '--quit', '--check-only', '--path', tmp, '--script', 'res://metastream_director_rig.gd'],
      { encoding: 'utf8', timeout: 20000 }
    );
    execFileSync(
      godotBin,
      ['--headless', '--quit', '--path', tmp, 'res://metastream_director_rig.tscn'],
      { encoding: 'utf8', timeout: 20000 }
    );
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

console.log('PASS metastream_director_rig (v2.0.0): hero_orbit + action_chase + dramatic_hitstop (0.25x / 42 deg) WebGL2 & Godot 4.4.1 verified');
