#!/usr/bin/env node
// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Wishsmith Arcade Wave 11 Extras Verifier (`verify_wave11_extras.mjs`)
 * Zero npm dependencies. MIT License.
 *
 * Verifies:
 *   1. All 8 baseline shaders (Wave 8 + Wave 10) + up to 4 Wave 11 shaders (up to 12 total)
 *      in Node Three.js (construct/update/dispose) and Godot 4.4.1.
 *   2. All 6 baseline packs (Wave 8 + Wave 10) + up to 3 Wave 11 packs (up to 9 total)
 *      in Node JS smoke tests and Godot 4.4.1 (`--headless --quit --check-only` + runtime check).
 *
 * Exits 0 cleanly on the current v3.0.0 baseline AND when Wave 11 assets arrive later.
 *
 * Usage:
 *   node scripts/verify_wave11_extras.mjs [--godot <exe>] [--skip-godot]
 */
import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const DEFAULT_GODOT = 'C:\\tools\\godot\\Godot_v4.4.1-stable_win64_console.exe';

const WAVE10_SHADERS = [
  { name: 'hologram_scanline', factory: 'createHologramMaterial' },
  { name: 'lava_magma_flow', factory: 'createMagmaMaterial' },
  { name: 'snow_sparkle_glint', factory: 'createSnowSparkleMaterial' },
  { name: 'portal_vortex_swirl', factory: 'createPortalVortexMaterial' },
];

const WAVE11_SHADERS = [
  { name: 'rainbow_iridescent', factory: 'createIridescentMaterial' },
  { name: 'crt_arcade_bezel', factory: 'createCrtBezelMaterial' },
  { name: 'aurora_sky_dome', factory: 'createAuroraSkyDome' },
  { name: 'paper_craft_fold', factory: 'createPaperCraftMaterial' },
];

const WAVE10_PACKS = [
  { name: 'splitscreen_camera_rig', mjs: 'coop_camera.mjs', gd: 'coop_camera.gd' },
  { name: 'accessibility_assist_kit', mjs: 'assist_kit.mjs', gd: 'assist_kit.gd' },
  { name: 'tournament_party_mode', mjs: 'party_cup.mjs', gd: null },
];

const WAVE11_PACKS = [
  { name: 'photo_mode_studio', mjs: 'photo_mode.mjs', gd: 'photo_mode.gd' },
  { name: 'ghost_replay_recorder', mjs: 'ghost_replay.mjs', gd: 'ghost_replay.gd' },
  { name: 'daily_challenge_seed', mjs: 'daily_seed.mjs', gd: 'daily_seed.gd' },
];

function getArg(flag, fallback = null) {
  const i = process.argv.indexOf(flag);
  return i !== -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

function assert(cond, msg) {
  if (!cond) throw new Error(`Assertion failed: ${msg}`);
}

function assertNodeSyntax(filePath) {
  const res = spawnSync(process.execPath, ['--check', filePath], { encoding: 'utf8' });
  assert(res.status === 0, `node --check failed on ${filePath}: ${res.stderr}`);
}

async function verifyWave8ShadersNode(THREE) {
  // 1. cozy_water_caustics
  const water = await import(
    pathToFileURL(join(ROOT, 'shaders/cozy_water_caustics/cozy_water_caustics.web.mjs')).href
  );
  const wMesh = water.createWaterMesh(THREE, { width: 10, depth: 10 });
  water.updateWater(wMesh, 1.25);
  water.setWaterPalette(wMesh, 'lagoon');
  water.disposeWater(wMesh);

  // 2. stylized_wind_foliage
  const wind = await import(
    pathToFileURL(join(ROOT, 'shaders/stylized_wind_foliage/stylized_wind_foliage.web.mjs')).href
  );
  const wState = wind.createWindState(THREE);
  const fMat = wind.createFoliageMaterial(THREE, { color: '#22c55e' });
  const blades = wind.createGrassBlades(THREE, { count: 16 });
  wind.updateWind(wState, 0.5);
  wind.disposeFoliage(blades);
  wind.disposeFoliageMaterial(fMat);

  // 3. toon_cel_outline
  const toon = await import(
    pathToFileURL(join(ROOT, 'shaders/toon_cel_outline/toon_cel_outline.web.mjs')).href
  );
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
  const vfx = await import(
    pathToFileURL(join(ROOT, 'shaders/toybox_vfx_bursts/toybox_vfx_bursts.web.mjs')).href
  );
  const bMat = vfx.createBurstMaterial(THREE, { kind: 'starburst' });
  const scene = new THREE.Scene();
  const sys = vfx.createBurstSystem(THREE, scene, { maxPool: 4 });
  sys.spawnCoin([0, 1, 0]);
  sys.update(0.016);
  sys.dispose();
  bMat.dispose();

  return 4;
}

async function verifyShaderSpecsNode(THREE, specs, { required = false } = {}) {
  let count = 0;
  for (const spec of specs) {
    const dir = join(ROOT, 'shaders', spec.name);
    if (!existsSync(dir)) {
      if (required) throw new Error(`Missing required shader directory: shaders/${spec.name}`);
      continue;
    }

    const webPath = join(dir, `${spec.name}.web.mjs`);
    const gdPath = join(dir, `${spec.name}.gdshader`);
    assert(existsSync(webPath), `Missing ${spec.name}.web.mjs`);
    assert(existsSync(gdPath), `Missing ${spec.name}.gdshader`);
    assertNodeSyntax(webPath);

    const mod = await import(pathToFileURL(webPath).href);
    const factoryFn =
      typeof mod[spec.factory] === 'function'
        ? mod[spec.factory]
        : Object.values(mod).find((v, idx) => {
            const k = Object.keys(mod)[idx];
            return typeof v === 'function' && /^create.*(Material|Mesh|Dome|Effect)$/i.test(k);
          });
    assert(
      typeof factoryFn === 'function',
      `Shader ${spec.name} missing ${spec.factory}(THREE, opts) export`
    );

    const obj = factoryFn(THREE, {});
    assert(obj && typeof obj === 'object', `Shader ${spec.name} factory returned null/non-object`);

    const updateFn = Object.entries(mod).find(
      ([k, v]) => typeof v === 'function' && /^update/i.test(k)
    )?.[1];
    if (updateFn) {
      updateFn(obj, 0.5);
    } else if (obj.uniforms) {
      for (const uKey of ['uTime', 'u_time', 'time']) {
        if (obj.uniforms[uKey] && 'value' in obj.uniforms[uKey]) {
          obj.uniforms[uKey].value = 0.5;
        }
      }
    }

    if (obj.isMaterial) {
      const geo = new THREE.BoxGeometry(1, 1, 1);
      const mesh = new THREE.Mesh(geo, obj);
      assert(mesh.material === obj, `Failed attaching ${spec.name} material to Mesh`);
      geo.dispose();
      obj.dispose?.();
    } else {
      const disposeFn = Object.entries(mod).find(
        ([k, v]) => typeof v === 'function' && /^dispose/i.test(k)
      )?.[1];
      if (disposeFn) disposeFn(obj);
      else {
        obj.geometry?.dispose?.();
        obj.material?.dispose?.();
        obj.dispose?.();
      }
    }

    count++;
  }
  return count;
}

async function verifyWave8PacksNode() {
  // 1. music_themes
  const music = await import(
    pathToFileURL(join(ROOT, 'packs/music_themes/music_themes.mjs')).href
  );
  const themes = music.listThemes();
  assert(Array.isArray(themes) && themes.length === 6, `Expected 6 music themes, got ${themes?.length}`);
  const val = music.validateThemes();
  assert(val && val.ok !== false, 'music_themes.validateThemes() failed');
  const evs = music.renderThemeEvents(themes[0], 1);
  assert(Array.isArray(evs) && evs.length > 0, 'renderThemeEvents returned empty');

  // 2. gamepad_couch_kit
  const lobbyMod = await import(
    pathToFileURL(join(ROOT, 'packs/gamepad_couch_kit/gamepad_lobby.mjs')).href
  );
  assert(typeof lobbyMod.createGamepadLobby === 'function', 'Missing createGamepadLobby export');
  const lobby = lobbyMod.createLobbyState({ minPlayers: 1 });
  lobby.join('kb:0');
  lobby.setReady('kb:0', true);
  assert(
    lobby.getPlayers().some((p) => p.deviceId === 'kb:0' && p.ready),
    'Lobby join/ready state failed'
  );
  assert(lobby.allReady() === true, 'Lobby allReady failed');

  // 3. arcade_remix_presets
  const presetsJson = JSON.parse(
    readFileSync(join(ROOT, 'packs/arcade_remix_presets/remix_presets.json'), 'utf8')
  );
  const remix = await import(
    pathToFileURL(join(ROOT, 'packs/arcade_remix_presets/remix_mutators.mjs')).href
  );
  assert(remix.PRESET_IDS.length === 24, `Expected 24 remix presets, got ${remix.PRESET_IDS.length}`);
  const rawList = Array.isArray(presetsJson) ? presetsJson : presetsJson.presets || [];
  assert(rawList.length === 24, `Expected 24 presets in remix_presets.json, got ${rawList.length}`);
  const mutated = remix.applyRemixMutators({ gravity: 10, speed: 5 }, remix.PRESET_IDS[0]);
  assert(mutated && typeof mutated === 'object', 'applyRemixMutators failed');
  const state = { v: remix.REMIX_VERSION, presets: [remix.PRESET_IDS[0], remix.PRESET_IDS[1]] };
  const hash = remix.encodeRemixHash(state);
  const decoded = remix.decodeRemixHash(hash);
  assert(decoded && decoded.ok && decoded.state.presets.length === 2, 'Remix hash round-trip failed');
  assert(
    remix.decodeRemixHash('#r=!!not-valid!!').ok === false,
    'Garbage remix hash did not return ok=false'
  );

  return 3;
}

async function verifyWave10PacksNode(THREE) {
  let count = 0;
  for (const spec of WAVE10_PACKS) {
    const dir = join(ROOT, 'packs', spec.name);
    assert(existsSync(dir), `Missing required baseline pack directory: packs/${spec.name}`);

    const mjsPath = join(dir, spec.mjs);
    assert(existsSync(mjsPath), `Missing packs/${spec.name}/${spec.mjs}`);
    assertNodeSyntax(mjsPath);

    const mod = await import(pathToFileURL(mjsPath).href);
    if (spec.name === 'splitscreen_camera_rig') {
      assert(
        typeof mod.createCoopCameraRig === 'function',
        'splitscreen_camera_rig missing createCoopCameraRig export'
      );
      const mockRenderer = {
        setViewport() {},
        setScissor() {},
        setScissorTest() {},
        render() {},
        getSize: (v) => (v ? v.set(1280, 720) : new THREE.Vector2(1280, 720)),
        domElement: { width: 1280, height: 720 },
      };
      const rig = mod.createCoopCameraRig(THREE, mockRenderer, new THREE.Scene(), {});
      assert(rig && typeof rig === 'object', 'createCoopCameraRig returned invalid object');
      rig.update?.(0.016, new THREE.Vector3(-2, 0, 0), new THREE.Vector3(2, 0, 0));
      rig.dispose?.();
    } else if (spec.name === 'accessibility_assist_kit') {
      assert(
        typeof mod.attachAccessibilityAssist === 'function',
        'accessibility_assist_kit missing attachAccessibilityAssist export'
      );
      if (typeof mod.getAccessiblePalette === 'function') {
        const pal = mod.getAccessiblePalette();
        assert(pal && typeof pal === 'object', 'getAccessiblePalette returned invalid palette');
      }
    } else if (spec.name === 'tournament_party_mode') {
      assert(
        typeof mod.createTournamentCup === 'function',
        'tournament_party_mode missing createTournamentCup export'
      );
      const cup = mod.createTournamentCup(
        [
          { id: 'g1', title: 'Cloud Glider Co-Op' },
          { id: 'g2', title: 'Potion Alchemy Relay' },
          { id: 'g3', title: 'Laser Mirror Vault' },
          { id: 'g4', title: 'Train Track Blitz' },
        ],
        { playVoice: false }
      );
      assert(cup && typeof cup === 'object', 'createTournamentCup returned invalid object');
    }
    count++;
  }
  return count;
}

async function verifyWave11PacksNode() {
  let count = 0;
  for (const spec of WAVE11_PACKS) {
    const dir = join(ROOT, 'packs', spec.name);
    if (!existsSync(dir)) continue;

    const mjsPath = join(dir, spec.mjs);
    assert(existsSync(mjsPath), `Missing packs/${spec.name}/${spec.mjs}`);
    assertNodeSyntax(mjsPath);

    const mod = await import(pathToFileURL(mjsPath).href);
    if (spec.name === 'photo_mode_studio') {
      assert(
        typeof mod.attachPhotoMode === 'function',
        'photo_mode_studio missing attachPhotoMode export'
      );
    } else if (spec.name === 'ghost_replay_recorder') {
      assert(
        typeof mod.createGhostRecorder === 'function',
        'ghost_replay_recorder missing createGhostRecorder export'
      );
      assert(
        typeof mod.encodeGhostHash === 'function',
        'ghost_replay_recorder missing encodeGhostHash export'
      );
      assert(
        typeof mod.decodeGhostHash === 'function',
        'ghost_replay_recorder missing decodeGhostHash export'
      );
      const rec = mod.createGhostRecorder({});
      assert(rec && typeof rec === 'object', 'createGhostRecorder returned invalid object');
    } else if (spec.name === 'daily_challenge_seed') {
      assert(
        typeof mod.getDailyChallenge === 'function',
        'daily_challenge_seed missing getDailyChallenge export'
      );
      assert(
        typeof mod.recordDailyStreak === 'function',
        'daily_challenge_seed missing recordDailyStreak export'
      );
      const sampleGames = [
        { id: 'orbital_planet_slingshot', title: 'Pocket Solar Slingshot' },
        { id: 'coral_garden_ecosystem', title: 'Living Reef Caretakers' },
        { id: 'bakery_conveyor_rush', title: 'Corgi Cloud Bakery' },
      ];
      const ch1 = mod.getDailyChallenge(sampleGames, '2026-12-06');
      const ch2 = mod.getDailyChallenge(sampleGames, '2026-12-06');
      assert(ch1 && typeof ch1 === 'object', 'getDailyChallenge returned invalid object');
      assert(
        JSON.stringify(ch1) === JSON.stringify(ch2),
        'getDailyChallenge was not deterministic for identical dateStr'
      );
    }
    count++;
  }
  return count;
}

function collectGodotExtras() {
  const shaderFiles = [
    { name: 'cozy_water_caustics.gdshader', src: join(ROOT, 'shaders/cozy_water_caustics/cozy_water_caustics.gdshader') },
    { name: 'stylized_wind_foliage.gdshader', src: join(ROOT, 'shaders/stylized_wind_foliage/stylized_wind_foliage.gdshader') },
    { name: 'toon_cel_outline.gdshader', src: join(ROOT, 'shaders/toon_cel_outline/toon_cel_outline.gdshader') },
    { name: 'toon_cel_outline_hull.gdshader', src: join(ROOT, 'shaders/toon_cel_outline/toon_cel_outline_hull.gdshader') },
    { name: 'toybox_vfx_bursts.gdshader', src: join(ROOT, 'shaders/toybox_vfx_bursts/toybox_vfx_bursts.gdshader') },
  ];

  for (const s of [...WAVE10_SHADERS, ...WAVE11_SHADERS]) {
    const p = join(ROOT, 'shaders', s.name, `${s.name}.gdshader`);
    if (existsSync(p)) {
      shaderFiles.push({ name: `${s.name}.gdshader`, src: p });
    }
  }

  const packScripts = [
    { name: 'music_themes_godot.gd', src: join(ROOT, 'packs/music_themes/music_themes_godot.gd'), wave: 8 },
    { name: 'gamepad_lobby.gd', src: join(ROOT, 'packs/gamepad_couch_kit/gamepad_lobby.gd'), wave: 8 },
  ];

  for (const p of WAVE10_PACKS) {
    if (!p.gd) continue;
    const gdPath = join(ROOT, 'packs', p.name, p.gd);
    if (existsSync(gdPath)) {
      packScripts.push({ name: p.gd, src: gdPath, wave: 10 });
    }
  }

  for (const p of WAVE11_PACKS) {
    if (!p.gd) continue;
    const gdPath = join(ROOT, 'packs', p.name, p.gd);
    if (existsSync(gdPath)) {
      packScripts.push({ name: p.gd, src: gdPath, wave: 11 });
    }
  }

  return { shaderFiles, packScripts };
}

function verifyGodotExtras(godotBin) {
  const { shaderFiles, packScripts } = collectGodotExtras();
  const tmp = mkdtempSync(join(tmpdir(), 'ws-w11-extras-'));

  try {
    mkdirSync(join(tmp, 'shaders'), { recursive: true });
    mkdirSync(join(tmp, 'packs'), { recursive: true });

    for (const sf of shaderFiles) {
      copyFileSync(sf.src, join(tmp, 'shaders', sf.name));
    }
    for (const ps of packScripts) {
      copyFileSync(ps.src, join(tmp, 'packs', ps.name));
    }

    writeFileSync(
      join(tmp, 'project.godot'),
      `config_version=5\n[application]\nconfig/name="wave11_extras_test"\nrun/main_scene="res://main.tscn"\n`
    );
    writeFileSync(
      join(tmp, 'main.tscn'),
      `[gd_scene load_steps=2 format=3]\n[ext_resource type="Script" path="res://test.gd" id="1"]\n[node name="Main" type="Node3D"]\nscript = ExtResource("1")\n`
    );

    const shaderListLiteral = JSON.stringify(shaderFiles.map((s) => s.name));
    const packListLiteral = JSON.stringify(packScripts.map((p) => p.name));

    writeFileSync(
      join(tmp, 'test.gd'),
      `extends Node3D
func _ready() -> void:
\tfor sname in ${shaderListLiteral}:
\t\tvar sh: Shader = load("res://shaders/" + sname)
\t\tassert(sh != null, "Failed loading " + sname)
\t\tvar mat := ShaderMaterial.new()
\t\tmat.shader = sh
\t\tif sh.get_mode() == Shader.MODE_CANVAS_ITEM:
\t\t\tvar cl := CanvasLayer.new()
\t\t\tadd_child(cl)
\t\t\tvar rect := ColorRect.new()
\t\t\trect.size = Vector2(128, 128)
\t\t\trect.material = mat
\t\t\tcl.add_child(rect)
\t\telif sh.get_mode() == Shader.MODE_SKY:
\t\t\tvar sky := Sky.new()
\t\t\tsky.sky_material = mat
\t\t\tvar env := Environment.new()
\t\t\tenv.background_mode = Environment.BG_SKY
\t\t\tenv.sky = sky
\t\t\tvar we := WorldEnvironment.new()
\t\t\twe.environment = env
\t\t\tadd_child(we)
\t\telse:
\t\t\tvar mi := MeshInstance3D.new()
\t\t\tmi.mesh = BoxMesh.new()
\t\t\tmi.material_override = mat
\t\t\tadd_child(mi)
\tfor pname in ${packListLiteral}:
\t\tvar p_script = load("res://packs/" + pname)
\t\tassert(p_script != null, "Failed loading pack script " + pname)
\t\tvar p_node = p_script.new()
\t\tadd_child(p_node)
\t\tif pname == "music_themes_godot.gd":
\t\t\tvar tlist: Array = p_node.list_themes()
\t\t\tassert(tlist.size() == 6, "Expected 6 music themes in Godot")
\tprint("GODOT_EXTRAS_OK shaders=${shaderFiles.length} packs=${packScripts.length}")
\tget_tree().quit(0)
`
    );

    // 1. Static `--headless --quit --check-only` pass on test.gd and all pack .gd scripts
    for (const relScript of ['res://test.gd', ...packScripts.map((p) => `res://packs/${p.name}`)]) {
      const chk = spawnSync(
        godotBin,
        ['--headless', '--path', tmp, '--quit', '--check-only', '--script', relScript],
        { encoding: 'utf8', timeout: 30000 }
      );
      const chkOut = `${chk.stdout || ''}\n${chk.stderr || ''}`;
      if (chk.status !== 0 || /SCRIPT ERROR|Parse Error|SHADER ERROR/i.test(chkOut)) {
        throw new Error(`Godot --check-only failed on ${relScript} (exit=${chk.status}):\n${chkOut}`);
      }
    }

    // 2. Runtime load/compile check of all .gdshader + .gd packs
    const res = spawnSync(
      godotBin,
      ['--headless', '--path', tmp, '--quit-after', '10'],
      { encoding: 'utf8', timeout: 30000 }
    );
    const out = `${res.stdout || ''}\n${res.stderr || ''}`;
    if (
      res.status !== 0 ||
      !out.includes('GODOT_EXTRAS_OK') ||
      /SCRIPT ERROR|Parse Error|SHADER ERROR|Shader compilation failed/i.test(out)
    ) {
      throw new Error(`Godot Wave 11 extras check failed (exit=${res.status}):\n${out}`);
    }
    console.log(
      `[OK] ${shaderFiles.length} Godot .gdshader files + ${packScripts.length} Godot pack scripts verified on Godot 4.4.1 (--check-only + runtime).`
    );
  } finally {
    try {
      rmSync(tmp, { recursive: true, force: true });
    } catch {
      // ignore temp cleanup failure
    }
  }
}

async function main() {
  const skipGodot = process.argv.includes('--skip-godot');
  const godotBin = getArg('--godot', DEFAULT_GODOT);
  const THREE = await import(
    pathToFileURL(join(ROOT, 'tools/toybox_juice/web/vendor/three.module.js')).href
  );

  const w8Shaders = await verifyWave8ShadersNode(THREE);
  const w10Shaders = await verifyShaderSpecsNode(THREE, WAVE10_SHADERS, { required: true });
  const w11Shaders = await verifyShaderSpecsNode(THREE, WAVE11_SHADERS, { required: false });
  const totalShaders = w8Shaders + w10Shaders + w11Shaders;
  console.log(
    `[OK] ${totalShaders}/12 Web Three.js shaders verified (Wave 8: ${w8Shaders}/4, Wave 10: ${w10Shaders}/4, Wave 11: ${w11Shaders}/4).`
  );

  const w8Packs = await verifyWave8PacksNode();
  const w10Packs = await verifyWave10PacksNode(THREE);
  const w11Packs = await verifyWave11PacksNode();
  const totalPacks = w8Packs + w10Packs + w11Packs;
  console.log(
    `[OK] ${totalPacks}/9 Reusable packs verified (Wave 8: ${w8Packs}/3, Wave 10: ${w10Packs}/3, Wave 11: ${w11Packs}/3).`
  );

  if (!skipGodot && existsSync(godotBin)) {
    verifyGodotExtras(godotBin);
  } else {
    console.log('[SKIP] Godot Wave 11 extras check (--skip-godot or binary unavailable).');
  }
  console.log('WAVE11_EXTRAS_OK');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
