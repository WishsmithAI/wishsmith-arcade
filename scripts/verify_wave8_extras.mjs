#!/usr/bin/env node
// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Wishsmith Arcade Wave 8 Extras Verifier (`verify_wave8_extras.mjs`)
 * Verifies:
 *   1. All 4 dual-target shaders (Node Three.js construct/update/dispose + Godot 4 .gdshader compilation)
 *   2. All 3 reusable packs (music_themes, gamepad_couch_kit, arcade_remix_presets + Godot .gd nodes)
 * Usage:
 *   node scripts/verify_wave8_extras.mjs [--godot <exe>] [--skip-godot]
 */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const DEFAULT_GODOT = 'C:\\tools\\godot\\Godot_v4.4.1-stable_win64_console.exe';

function getArg(flag, fallback = null) {
  const i = process.argv.indexOf(flag);
  return i !== -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

function assert(cond, msg) {
  if (!cond) throw new Error(`Assertion failed: ${msg}`);
}

async function verifyShadersNode(THREE) {
  // 1. cozy_water_caustics
  const water = await import(pathToFileURL(join(ROOT, 'shaders/cozy_water_caustics/cozy_water_caustics.web.mjs')).href);
  const wMesh = water.createWaterMesh(THREE, { width: 10, depth: 10 });
  water.updateWater(wMesh, 1.25);
  water.setWaterPalette(wMesh, 'lagoon');
  water.disposeWater(wMesh);

  // 2. stylized_wind_foliage
  const wind = await import(pathToFileURL(join(ROOT, 'shaders/stylized_wind_foliage/stylized_wind_foliage.web.mjs')).href);
  const wState = wind.createWindState(THREE);
  const fMat = wind.createFoliageMaterial(THREE, { color: '#22c55e' });
  const blades = wind.createGrassBlades(THREE, { count: 16 });
  wind.updateWind(wState, 0.5);
  wind.disposeFoliage(blades);
  wind.disposeFoliageMaterial(fMat);

  // 3. toon_cel_outline
  const toon = await import(pathToFileURL(join(ROOT, 'shaders/toon_cel_outline/toon_cel_outline.web.mjs')).href);
  const tMat = toon.createToonMaterial(THREE, { color: '#fbbf24' });
  const oMat = toon.createOutlineMaterial(THREE, { color: '#0f172a' });
  const box = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), tMat);
  const oMesh = toon.createOutlineMesh(THREE, box);
  toon.updateToon(box, { time: 0.4 });
  box.geometry.dispose();
  tMat.dispose();
  oMat.dispose();
  oMesh.geometry?.dispose?.();

  // 4. toybox_vfx_bursts
  const vfx = await import(pathToFileURL(join(ROOT, 'shaders/toybox_vfx_bursts/toybox_vfx_bursts.web.mjs')).href);
  const bMat = vfx.createBurstMaterial(THREE, { kind: 'starburst' });
  const scene = new THREE.Scene();
  const sys = vfx.createBurstSystem(THREE, scene, { maxPool: 4 });
  sys.spawnCoin([0, 1, 0]);
  sys.update(0.016);
  sys.dispose();
  bMat.dispose();
  console.log('[OK] 4/4 Web Three.js shaders constructed, updated, and disposed cleanly.');
}

async function verifyPacksNode() {
  // 1. music_themes
  const music = await import(pathToFileURL(join(ROOT, 'packs/music_themes/music_themes.mjs')).href);
  const themes = music.listThemes();
  assert(Array.isArray(themes) && themes.length === 6, `Expected 6 music themes, got ${themes?.length}`);
  const val = music.validateThemes();
  assert(val && val.ok !== false, 'music_themes.validateThemes() failed');
  const evs = music.renderThemeEvents(themes[0], 1);
  assert(Array.isArray(evs) && evs.length > 0, 'renderThemeEvents returned empty');

  // 2. gamepad_couch_kit
  const lobbyMod = await import(pathToFileURL(join(ROOT, 'packs/gamepad_couch_kit/gamepad_lobby.mjs')).href);
  assert(typeof lobbyMod.createGamepadLobby === 'function', 'Missing createGamepadLobby export');
  const lobby = lobbyMod.createLobbyState({ minPlayers: 1 });
  lobby.join('kb:0');
  lobby.setReady('kb:0', true);
  assert(lobby.getPlayers().some((p) => p.deviceId === 'kb:0' && p.ready), 'Lobby join/ready state failed');
  assert(lobby.allReady() === true, 'Lobby allReady failed');

  // 3. arcade_remix_presets
  const presetsJson = JSON.parse(readFileSync(join(ROOT, 'packs/arcade_remix_presets/remix_presets.json'), 'utf8'));
  const remix = await import(pathToFileURL(join(ROOT, 'packs/arcade_remix_presets/remix_mutators.mjs')).href);
  assert(remix.PRESET_IDS.length === 24, `Expected 24 remix presets, got ${remix.PRESET_IDS.length}`);
  const rawList = Array.isArray(presetsJson) ? presetsJson : presetsJson.presets || [];
  assert(rawList.length === 24, `Expected 24 presets in remix_presets.json, got ${rawList.length}`);
  const mutated = remix.applyRemixMutators({ gravity: 10, speed: 5 }, remix.PRESET_IDS[0]);
  assert(mutated && typeof mutated === 'object', 'applyRemixMutators failed');
  const state = { v: remix.REMIX_VERSION, presets: [remix.PRESET_IDS[0], remix.PRESET_IDS[1]] };
  const hash = remix.encodeRemixHash(state);
  const decoded = remix.decodeRemixHash(hash);
  assert(decoded && decoded.ok && decoded.state.presets.length === 2, 'Remix hash round-trip failed');
  assert(remix.decodeRemixHash('#r=!!not-valid!!').ok === false, 'Garbage remix hash did not return ok=false');
  console.log('[OK] 3/3 Reusable packs verified (6 music themes, 1-4P lobby state, 24 remix mutators + #r= round-trip).');
}

function verifyGodotExtras(godotBin) {
  const tmp = mkdtempSync(join(tmpdir(), 'ws-w8-extras-'));
  try {
    mkdirSync(join(tmp, 'shaders'), { recursive: true });
    mkdirSync(join(tmp, 'packs'), { recursive: true });
    const shaderFiles = [
      'cozy_water_caustics/cozy_water_caustics.gdshader',
      'stylized_wind_foliage/stylized_wind_foliage.gdshader',
      'toon_cel_outline/toon_cel_outline.gdshader',
      'toon_cel_outline/toon_cel_outline_hull.gdshader',
      'toybox_vfx_bursts/toybox_vfx_bursts.gdshader',
    ];
    for (const rel of shaderFiles) {
      copyFileSync(join(ROOT, 'shaders', rel), join(tmp, 'shaders', rel.split('/').pop()));
    }
    copyFileSync(join(ROOT, 'packs/music_themes/music_themes_godot.gd'), join(tmp, 'packs/music_themes_godot.gd'));
    copyFileSync(join(ROOT, 'packs/gamepad_couch_kit/gamepad_lobby.gd'), join(tmp, 'packs/gamepad_lobby.gd'));

    writeFileSync(join(tmp, 'project.godot'), `config_version=5\n[application]\nconfig/name="wave8_extras_test"\nrun/main_scene="res://main.tscn"\n`);
    writeFileSync(join(tmp, 'main.tscn'), `[gd_scene load_steps=2 format=3]\n[ext_resource type="Script" path="res://test.gd" id="1"]\n[node name="Main" type="Node3D"]\nscript = ExtResource("1")\n`);
    writeFileSync(join(tmp, 'test.gd'), `extends Node3D
func _ready() -> void:
	for sname in ["cozy_water_caustics.gdshader", "stylized_wind_foliage.gdshader", "toon_cel_outline.gdshader", "toon_cel_outline_hull.gdshader", "toybox_vfx_bursts.gdshader"]:
		var sh: Shader = load("res://shaders/" + sname)
		assert(sh != null, "Failed loading " + sname)
		var mat := ShaderMaterial.new()
		mat.shader = sh
		var mi := MeshInstance3D.new()
		mi.mesh = BoxMesh.new()
		mi.material_override = mat
		add_child(mi)
	var m_script = load("res://packs/music_themes_godot.gd")
	assert(m_script != null, "Failed music_themes_godot.gd")
	var m_node = m_script.new()
	add_child(m_node)
	var tlist: Array = m_node.list_themes()
	assert(tlist.size() == 6, "Expected 6 music themes in Godot")
	var g_script = load("res://packs/gamepad_lobby.gd")
	assert(g_script != null, "Failed gamepad_lobby.gd")
	var g_node = g_script.new()
	add_child(g_node)
	print("GODOT_EXTRAS_OK themes=", tlist.size(), " shaders=5")
	get_tree().quit(0)
`);

    const res = spawnSync(godotBin, ['--headless', '--path', tmp, '--quit-after', '10'], { encoding: 'utf8', timeout: 30000 });
    const out = `${res.stdout || ''}\n${res.stderr || ''}`;
    if (res.status !== 0 || !out.includes('GODOT_EXTRAS_OK') || /SCRIPT ERROR|Parse Error|SHADER ERROR/i.test(out)) {
      throw new Error(`Godot Wave 8 extras check failed (exit=${res.status}):\n${out}`);
    }
    console.log('[OK] 5 Godot .gdshader files + 2 Godot pack scripts verified on Godot 4.4.1.');
  } finally {
    try { rmSync(tmp, { recursive: true, force: true }); } catch {}
  }
}

async function main() {
  const skipGodot = process.argv.includes('--skip-godot');
  const godotBin = getArg('--godot', DEFAULT_GODOT);
  const THREE = await import(pathToFileURL(join(ROOT, 'tools/toybox_juice/web/vendor/three.module.js')).href);
  await verifyShadersNode(THREE);
  await verifyPacksNode();
  if (!skipGodot && existsSync(godotBin)) {
    verifyGodotExtras(godotBin);
  } else {
    console.log('[SKIP] Godot Wave 8 extras check (--skip-godot or binary unavailable).');
  }
  console.log('WAVE8_EXTRAS_OK');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
