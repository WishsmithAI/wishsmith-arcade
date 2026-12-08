#!/usr/bin/env node
// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Wishsmith Toybox Juice — Wave 1 Smoke Verification Suite (MIT License)
 * Zero npm dependencies. Verifies:
 *   1. Syntax check (`node --check`) on web/*.js and web/vendor/*.js
 *   2. Spring physics & feel math (SpringScalar, SpringVec3, CameraShake, HitStop)
 *   3. Voice manifest (36 clips) + presence in both opus/ and godot_vorbis/
 *   4. Headless Godot 4.4.1 (+ opt-in 4.7.2) integration smoke test
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const TOYBOX_DIR = resolve(__dirname, '..');
const REPO_ROOT = resolve(TOYBOX_DIR, '..', '..');
const PANTRY_ROOT = resolve(REPO_ROOT, '..', 'wishsmith-pantry');

const GODOT_441 = process.env.GODOT_441_BIN || 'C:\\tools\\godot\\Godot_v4.4.1-stable_win64_console.exe';
const GODOT_472 = process.env.GODOT_472_BIN || 'C:\\tools\\godot\\Godot_v4.7.2-stable_win64_console.exe';

function listJsFiles(dir) {
  assert.ok(existsSync(dir), `Expected directory to exist: ${dir}`);
  return readdirSync(dir)
    .filter((name) => name.endsWith('.js'))
    .sort()
    .map((name) => join(dir, name));
}

function testWebSyntax() {
  const webDir = join(TOYBOX_DIR, 'web');
  const vendorDir = join(webDir, 'vendor');
  const webFiles = listJsFiles(webDir);
  const vendorFiles = listJsFiles(vendorDir);

  assert.ok(webFiles.length >= 1, `Expected at least 1 JS file in ${webDir}`);
  assert.ok(vendorFiles.length >= 1, `Expected at least 1 JS file in ${vendorDir}`);

  const allFiles = [...webFiles, ...vendorFiles];
  for (const filePath of allFiles) {
    execFileSync(process.execPath, ['--check', filePath], {
      encoding: 'utf8',
      stdio: 'pipe',
    });
  }
  console.log(`[1/4] Syntax check passed for ${allFiles.length} JS files (${webFiles.length} web, ${vendorFiles.length} vendor).`);
}

async function testSpringPhysics() {
  const springPath = join(TOYBOX_DIR, 'web', 'spring_physics.js');
  assert.ok(existsSync(springPath), `Missing ${springPath}`);
  const mod = await import(pathToFileURL(springPath).href);

  const { SpringScalar, SpringVec3, CameraShake, HitStop } = mod;
  assert.equal(typeof SpringScalar, 'function', 'SpringScalar must be exported');
  assert.equal(typeof SpringVec3, 'function', 'SpringVec3 must be exported');
  assert.equal(typeof CameraShake, 'function', 'CameraShake must be exported');
  assert.equal(typeof HitStop, 'function', 'HitStop must be exported');

  // SpringScalar convergence
  const scalar = new SpringScalar({ value: 0, stiffness: 180, damping: 18 });
  scalar.setTarget(10);
  const dt = 1 / 60;
  let lastScalar = scalar.value;
  for (let i = 0; i < 120; i++) {
    lastScalar = scalar.step(dt);
    assert.ok(Number.isFinite(lastScalar), 'SpringScalar produced non-finite value');
  }
  assert.ok(
    Math.abs(lastScalar - 10) < 0.05,
    `SpringScalar failed to converge to 10 (got ${lastScalar})`
  );

  // SpringVec3 convergence
  const vec = new SpringVec3({ x: 0, y: 0, z: 0, stiffness: 180, damping: 18 });
  vec.setTarget(3, -2, 5);
  let lastVec = { x: vec.x, y: vec.y, z: vec.z };
  for (let i = 0; i < 120; i++) {
    lastVec = vec.step(dt);
    assert.ok(
      Number.isFinite(lastVec.x) && Number.isFinite(lastVec.y) && Number.isFinite(lastVec.z),
      'SpringVec3 produced non-finite component'
    );
  }
  assert.ok(
    Math.abs(lastVec.x - 3) < 0.05 &&
      Math.abs(lastVec.y - -2) < 0.05 &&
      Math.abs(lastVec.z - 5) < 0.05,
    `SpringVec3 failed to converge to (3, -2, 5): got (${lastVec.x}, ${lastVec.y}, ${lastVec.z})`
  );

  // HitStop: returns 0 during freeze, resumes > 0 within 0.08s
  const hitStop = new HitStop();
  hitStop.trigger(0.045);
  const firstStep = hitStop.step(0.016);
  assert.equal(firstStep, 0, `HitStop should return 0 on initial freeze frame, got ${firstStep}`);

  let elapsed = 0.016;
  let resumedDt = 0;
  while (elapsed <= 0.08) {
    const stepDt = 0.016;
    elapsed += stepDt;
    const out = hitStop.step(stepDt);
    if (out > 0) {
      resumedDt = out;
      break;
    }
  }
  assert.ok(
    resumedDt > 0,
    `HitStop did not resume (> 0) within 0.08s (elapsed=${elapsed.toFixed(3)}s)`
  );

  // CameraShake: trauma decays over time
  const shake = new CameraShake();
  shake.addTrauma(0.75);
  const initialTrauma = shake.trauma;
  assert.ok(initialTrauma > 0.7, `Expected initial trauma > 0.7, got ${initialTrauma}`);
  const sample0 = shake.step(0.016);
  assert.ok(
    Number.isFinite(sample0.ox) &&
      Number.isFinite(sample0.oy) &&
      Number.isFinite(sample0.oz) &&
      Number.isFinite(sample0.rotZ),
    'CameraShake step must return finite offset/roll'
  );
  for (let i = 0; i < 20; i++) {
    shake.step(0.016);
  }
  assert.ok(
    shake.trauma < initialTrauma && shake.trauma >= 0,
    `CameraShake trauma did not decay (initial=${initialTrauma}, after=${shake.trauma})`
  );

  console.log('[2/4] SpringScalar, SpringVec3, HitStop, and CameraShake math verified.');
}

function testVoiceManifest() {
  const voicesDir = join(REPO_ROOT, 'assets', 'voices');
  const manifestPath = join(voicesDir, 'voice_manifest.json');
  assert.ok(existsSync(manifestPath), `Missing ${manifestPath}`);

  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  assert.ok(Array.isArray(manifest.clips), 'voice_manifest.json clips must be an array');
  assert.equal(manifest.clips.length, 36, `Expected 36 voice clips, got ${manifest.clips.length}`);

  const seenIds = new Set();
  for (const clip of manifest.clips) {
    assert.ok(typeof clip.id === 'string' && clip.id.length > 0, 'Clip missing valid id');
    assert.ok(!seenIds.has(clip.id), `Duplicate voice clip id: ${clip.id}`);
    seenIds.add(clip.id);

    const filename = basename(clip.file || `${clip.id}.ogg`);
    const opusFile = join(voicesDir, 'opus', filename);
    const vorbisFile = join(voicesDir, 'godot_vorbis', filename);

    assert.ok(existsSync(opusFile), `Missing opus clip: ${opusFile}`);
    assert.ok(statSync(opusFile).size > 0, `Empty opus clip: ${opusFile}`);
    assert.ok(existsSync(vorbisFile), `Missing godot_vorbis clip: ${vorbisFile}`);
    assert.ok(statSync(vorbisFile).size > 0, `Empty godot_vorbis clip: ${vorbisFile}`);
  }

  console.log('[3/4] Verified 36 voice clips in voice_manifest.json, opus/, and godot_vorbis/.');
}

function buildTempGodotProject(projectDir) {
  const scriptsSrcDir = join(TOYBOX_DIR, 'godot');
  const scriptsDstDir = join(projectDir, 'scripts');
  const assetsDstDir = join(projectDir, 'assets');
  const voicesDstDir = join(projectDir, 'voices', 'godot_vorbis');
  const scenesDstDir = join(projectDir, 'scenes');

  mkdirSync(scriptsDstDir, { recursive: true });
  mkdirSync(assetsDstDir, { recursive: true });
  mkdirSync(voicesDstDir, { recursive: true });
  mkdirSync(scenesDstDir, { recursive: true });

  const gdFiles = ['juicee_bridge.gd', 'wigglebone_bridge.gd', 'batch7_animator.gd'];
  for (const gd of gdFiles) {
    const src = join(scriptsSrcDir, gd);
    assert.ok(existsSync(src), `Missing Godot script: ${src}`);
    copyFileSync(src, join(scriptsDstDir, gd));
  }

  const glbSrc = join(PANTRY_ROOT, 'assets', 'forged', 'anim_koala_cute.glb');
  assert.ok(existsSync(glbSrc), `Missing GLB asset: ${glbSrc}`);
  copyFileSync(glbSrc, join(assetsDstDir, 'anim_koala_cute.glb'));

  const voiceSrc = join(REPO_ROOT, 'assets', 'voices', 'godot_vorbis', 'guide_welcome.ogg');
  assert.ok(existsSync(voiceSrc), `Missing voice clip: ${voiceSrc}`);
  copyFileSync(voiceSrc, join(voicesDstDir, 'guide_welcome.ogg'));

  const projectGodot = [
    '; Engine configuration file.',
    'config_version=5',
    '',
    '[application]',
    'config/name="ToyboxJuiceSmoke"',
    'run/main_scene="res://scenes/main.tscn"',
    'config/features=PackedStringArray("4.4", "GL Compatibility")',
    '',
    '[rendering]',
    'renderer/rendering_method="gl_compatibility"',
    'renderer/rendering_method.mobile="gl_compatibility"',
    '',
  ].join('\n');
  writeFileSync(join(projectDir, 'project.godot'), projectGodot, 'utf8');

  const mainTscn = [
    '[gd_scene load_steps=2 format=3]',
    '',
    '[ext_resource type="Script" path="res://scripts/smoke_main.gd" id="1_smoke"]',
    '',
    '[node name="Main" type="Node3D"]',
    'script = ExtResource("1_smoke")',
    '',
  ].join('\n');
  writeFileSync(join(scenesDstDir, 'main.tscn'), mainTscn, 'utf8');

  const smokeGd = `extends Node3D

var _frames: int = 0
var _juicee: Node = null
var _wiggle: Node = null
var _animator: Node = null
var _actor: Node3D = null

func _fail(msg: String) -> void:
\tpush_error("TOYBOX_JUICE_SMOKE_FAIL: " + msg)
\tprint("TOYBOX_JUICE_SMOKE_FAIL: " + msg)
\tget_tree().quit(1)

func _ready() -> void:
\tvar env := WorldEnvironment.new()
\tvar environment := Environment.new()
\tenvironment.background_mode = Environment.BG_COLOR
\tenvironment.background_color = Color(0.12, 0.16, 0.22)
\tenv.environment = environment
\tadd_child(env)

\tvar light := DirectionalLight3D.new()
\tlight.rotation_degrees = Vector3(-45.0, 35.0, 0.0)
\tadd_child(light)

\tvar cam := Camera3D.new()
\tcam.position = Vector3(0.0, 1.8, 4.5)
\tcam.look_at(Vector3(0.0, 0.7, 0.0), Vector3.UP)
\tcam.current = true
\tadd_child(cam)

\tvar floor_body := StaticBody3D.new()
\tfloor_body.name = "Floor"
\tvar floor_col := CollisionShape3D.new()
\tvar floor_shape := BoxShape3D.new()
\tfloor_shape.size = Vector3(20.0, 0.2, 20.0)
\tfloor_col.shape = floor_shape
\tfloor_col.position = Vector3(0.0, -0.1, 0.0)
\tfloor_body.add_child(floor_col)
\tadd_child(floor_body)

\tvar hud := CanvasLayer.new()
\tvar lbl := Label.new()
\tlbl.text = "Toybox Juice Smoke"
\thud.add_child(lbl)
\tadd_child(hud)

\tfor p in ["res://scripts/juicee_bridge.gd", "res://scripts/wigglebone_bridge.gd", "res://scripts/batch7_animator.gd"]:
\t\tif not FileAccess.file_exists(p):
\t\t\t_fail("Missing script " + p)
\t\t\treturn

\tvar JuiceeScript: Script = load("res://scripts/juicee_bridge.gd")
\tvar WiggleScript: Script = load("res://scripts/wigglebone_bridge.gd")
\tvar AnimatorScript: Script = load("res://scripts/batch7_animator.gd")

\t_juicee = JuiceeScript.new()
\t_wiggle = WiggleScript.new()
\t_animator = AnimatorScript.new()
\tadd_child(_juicee)
\tadd_child(_wiggle)
\tadd_child(_animator)

\tif _juicee.has_method("attach_camera"):
\t\t_juicee.attach_camera(cam)

\t_actor = _animator.load_smart_glb(self, "res://assets/anim_koala_cute.glb", Vector3.ZERO, 1.0)
\tif _actor == null:
\t\t_fail("load_smart_glb returned null")
\t\treturn
\tif _actor.name == "WishsmithProxy":
\t\t_fail("load_smart_glb fell back to WishsmithProxy instead of loading anim_koala_cute.glb")
\t\treturn

\tif _wiggle.has_method("attach_skeleton"):
\t\t_wiggle.attach_skeleton(_actor)

\tvar clip_ok: bool = _animator.play_clip(_actor, "walk")
\tif not clip_ok:
\t\t_fail("play_clip(actor, 'walk') returned false")
\t\treturn

\t_juicee.add_trauma(0.5)
\t_juicee.squash_stretch(_actor, Vector3(1.2, 0.8, 1.2))
\t_juicee.hitstop(0.03)
\t_wiggle.impulse(Vector3.RIGHT, 1.0)

\tvar voice_ok: bool = _animator.play_voice("guide_welcome.ogg")
\tif not voice_ok:
\t\t_fail("play_voice('guide_welcome.ogg') returned false")
\t\treturn

func _process(_delta: float) -> void:
\t_frames += 1
\tif _frames >= 5 and Engine.time_scale >= 0.99:
\t\tprint("TOYBOX_JUICE_SMOKE_OK")
\t\tget_tree().quit(0)
`;
  writeFileSync(join(scriptsDstDir, 'smoke_main.gd'), smokeGd, 'utf8');
}

function runGodotSmoke(godotBin, label, projectDir) {
  const stdout = execFileSync(
    godotBin,
    ['--headless', '--path', projectDir],
    {
      encoding: 'utf8',
      timeout: 30000,
      stdio: 'pipe',
    }
  );
  assert.ok(
    stdout.includes('TOYBOX_JUICE_SMOKE_OK'),
    `${label} did not print TOYBOX_JUICE_SMOKE_OK.\nOutput:\n${stdout}`
  );
  console.log(`    ${label}: TOYBOX_JUICE_SMOKE_OK`);
}

function testGodotSmoke() {
  assert.ok(existsSync(GODOT_441), `Godot 4.4.1 console binary not found: ${GODOT_441}`);
  const tempProj = mkdtempSync(join(tmpdir(), 'wishsmith-juice-smoke-'));
  try {
    buildTempGodotProject(tempProj);
    console.log('[4/4] Running headless Godot smoke checks...');
    runGodotSmoke(GODOT_441, 'Godot 4.4.1', tempProj);

    if (existsSync(GODOT_472)) {
      runGodotSmoke(GODOT_472, 'Godot 4.7.2', tempProj);
    } else {
      console.log(`    Godot 4.7.2: skipped (not installed at ${GODOT_472})`);
    }
  } finally {
    rmSync(tempProj, { recursive: true, force: true });
  }
}

async function main() {
  testWebSyntax();
  await testSpringPhysics();
  testVoiceManifest();
  testGodotSmoke();
  console.log('ALL TOYBOX JUICE SMOKE CHECKS PASSED.');
}

main().catch((err) => {
  console.error(err?.stack || err);
  process.exit(1);
});
