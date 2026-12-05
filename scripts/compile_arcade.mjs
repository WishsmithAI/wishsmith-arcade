#!/usr/bin/env node
/**
 * Wishsmith Arcade — Dual-Target Compiler (HTML5 Web + Godot 4.4.1 3D + passport.json + Arcade Hub)
 * Zero npm dependencies.
 */
import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildMiniGolfGodot, buildMiniGolfPassport, buildMiniGolfWeb } from '../kits/mini_golf.mjs';
import { buildPartyGodot, buildPartyPassport, buildPartyWeb } from '../kits/party_minigame.mjs';
import { buildPlatformerGodot, buildPlatformerPassport, buildPlatformerWeb } from '../kits/platformer_3d.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const RECIPES_DIR = join(ROOT, 'recipes');
const WEB_OUT = join(ROOT, 'builds', 'web');
const GODOT_OUT = join(ROOT, 'builds', 'godot');
const SFXR_SRC = join(ROOT, 'scripts', 'godot_sfxr.gd');

function makeProjectGodot(title) {
  const safe = String(title).replace(/"/g, "'");
  return `; Engine configuration file.
; Compiled by Wishsmith Arcade Dual-Target Compiler.

config_version=5

[application]

config/name="${safe}"
run/main_scene="res://scenes/main.tscn"
config/features=PackedStringArray("4.4", "GL Compatibility")

[display]

window/size/viewport_width=1280
window/size/viewport_height=720

[input]

move_left={
"deadzone": 0.2,
"events": [Object(InputEventKey,"resource_local_to_scene":false,"resource_name":"","device":-1,"window_id":0,"alt_pressed":false,"shift_pressed":false,"ctrl_pressed":false,"meta_pressed":false,"pressed":false,"keycode":0,"physical_keycode":65,"key_label":0,"unicode":97,"location":0,"echo":false,"script":null)
, Object(InputEventKey,"resource_local_to_scene":false,"resource_name":"","device":-1,"window_id":0,"alt_pressed":false,"shift_pressed":false,"ctrl_pressed":false,"meta_pressed":false,"pressed":false,"keycode":0,"physical_keycode":4194319,"key_label":0,"unicode":0,"location":0,"echo":false,"script":null)
]
}
move_right={
"deadzone": 0.2,
"events": [Object(InputEventKey,"resource_local_to_scene":false,"resource_name":"","device":-1,"window_id":0,"alt_pressed":false,"shift_pressed":false,"ctrl_pressed":false,"meta_pressed":false,"pressed":false,"keycode":0,"physical_keycode":68,"key_label":0,"unicode":100,"location":0,"echo":false,"script":null)
, Object(InputEventKey,"resource_local_to_scene":false,"resource_name":"","device":-1,"window_id":0,"alt_pressed":false,"shift_pressed":false,"ctrl_pressed":false,"meta_pressed":false,"pressed":false,"keycode":0,"physical_keycode":4194321,"key_label":0,"unicode":0,"location":0,"echo":false,"script":null)
]
}
move_forward={
"deadzone": 0.2,
"events": [Object(InputEventKey,"resource_local_to_scene":false,"resource_name":"","device":-1,"window_id":0,"alt_pressed":false,"shift_pressed":false,"ctrl_pressed":false,"meta_pressed":false,"pressed":false,"keycode":0,"physical_keycode":87,"key_label":0,"unicode":119,"location":0,"echo":false,"script":null)
, Object(InputEventKey,"resource_local_to_scene":false,"resource_name":"","device":-1,"window_id":0,"alt_pressed":false,"shift_pressed":false,"ctrl_pressed":false,"meta_pressed":false,"pressed":false,"keycode":0,"physical_keycode":4194320,"key_label":0,"unicode":0,"location":0,"echo":false,"script":null)
]
}
move_back={
"deadzone": 0.2,
"events": [Object(InputEventKey,"resource_local_to_scene":false,"resource_name":"","device":-1,"window_id":0,"alt_pressed":false,"shift_pressed":false,"ctrl_pressed":false,"meta_pressed":false,"pressed":false,"keycode":0,"physical_keycode":83,"key_label":0,"unicode":115,"location":0,"echo":false,"script":null)
, Object(InputEventKey,"resource_local_to_scene":false,"resource_name":"","device":-1,"window_id":0,"alt_pressed":false,"shift_pressed":false,"ctrl_pressed":false,"meta_pressed":false,"pressed":false,"keycode":0,"physical_keycode":4194322,"key_label":0,"unicode":0,"location":0,"echo":false,"script":null)
]
}
jump={
"deadzone": 0.5,
"events": [Object(InputEventKey,"resource_local_to_scene":false,"resource_name":"","device":-1,"window_id":0,"alt_pressed":false,"shift_pressed":false,"ctrl_pressed":false,"meta_pressed":false,"pressed":false,"keycode":0,"physical_keycode":32,"key_label":0,"unicode":32,"location":0,"echo":false,"script":null)
]
}

[rendering]

renderer/rendering_method="gl_compatibility"
renderer/rendering_method.mobile="gl_compatibility"
`;
}

function makeMainTscn() {
  return `[gd_scene load_steps=2 format=3]

[ext_resource type="Script" path="res://scripts/main.gd" id="1_main"]

[node name="Main" type="Node3D"]
script = ExtResource("1_main")
`;
}

function compileOne(recipe) {
  let web, godot, passport;
  if (recipe.genre === 'mini_golf') {
    web = buildMiniGolfWeb(recipe);
    godot = buildMiniGolfGodot(recipe);
    passport = buildMiniGolfPassport(recipe);
  } else if (recipe.genre === 'platformer_3d') {
    web = buildPlatformerWeb(recipe);
    godot = buildPlatformerGodot(recipe);
    passport = buildPlatformerPassport(recipe);
  } else if (recipe.genre === 'party_minigame') {
    web = buildPartyWeb(recipe);
    godot = buildPartyGodot(recipe);
    passport = buildPartyPassport(recipe);
  } else {
    throw new Error(`Unsupported genre: ${recipe.genre}`);
  }

  const webDir = join(WEB_OUT, recipe.id);
  mkdirSync(webDir, { recursive: true });
  writeFileSync(join(webDir, 'index.html'), web.html);
  writeFileSync(join(webDir, 'game.js'), web.js);
  writeFileSync(join(webDir, 'passport.json'), JSON.stringify(passport, null, 2));

  const gdDir = join(GODOT_OUT, recipe.id);
  mkdirSync(join(gdDir, 'scenes'), { recursive: true });
  mkdirSync(join(gdDir, 'scripts'), { recursive: true });
  writeFileSync(join(gdDir, 'project.godot'), makeProjectGodot(recipe.title));
  writeFileSync(join(gdDir, 'scenes', 'main.tscn'), makeMainTscn());
  writeFileSync(join(gdDir, 'scripts', 'main.gd'), godot.mainGd);
  copyFileSync(SFXR_SRC, join(gdDir, 'scripts', 'sfxr.gd'));
  writeFileSync(join(gdDir, 'passport.json'), JSON.stringify(passport, null, 2));

  return { id: recipe.id, title: recipe.title, genre: recipe.genre, tagline: recipe.tagline, pantry_assets: recipe.pantry_assets || [], passport };
}

function buildArcadeHub(games) {
  const cards = games.map((g) => `
    <a class="card" href="../builds/web/${g.id}/index.html">
      <div class="badge">${g.genre}</div>
      <h2>${g.title}</h2>
      <p>${g.tagline || ''}</p>
      <div class="meta">HTML5 Instant Play · Godot 4.4.1 3D · ZzFX Audio · Passport Ready</div>
    </a>`).join('\n');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Wishsmith Arcade v0.1.0 — Playable HTML5 &amp; Godot 4.4 Hub</title>
  <style>
    :root { --bg:#090d16; --card:#111827; --border:#1f2937; --accent:#38bdf8; --gold:#facc15; --text:#f8fafc; --muted:#94a3b8; }
    * { box-sizing:border-box; margin:0; padding:0; }
    body { background:var(--bg); color:var(--text); font-family:system-ui,-apple-system,Segoe UI,sans-serif; padding:32px; }
    header { max-width:1200px; margin:0 auto 28px; }
    h1 { font-size:32px; color:var(--gold); }
    .sub { color:var(--muted); margin-top:6px; font-size:15px; }
    .grid { max-width:1200px; margin:0 auto; display:grid; grid-template-columns:repeat(auto-fill, minmax(320px, 1fr)); gap:18px; }
    .card { display:block; text-decoration:none; color:inherit; background:var(--card); border:1px solid var(--border); border-radius:14px; padding:20px; transition:transform .15s, border-color .15s; }
    .card:hover { transform:translateY(-3px); border-color:var(--accent); }
    .badge { display:inline-block; font-size:11px; text-transform:uppercase; font-weight:700; letter-spacing:.06em; padding:3px 8px; border-radius:999px; background:rgba(56,189,248,0.16); color:var(--accent); margin-bottom:10px; }
    h2 { font-size:20px; margin-bottom:6px; color:#fef9c3; }
    p { font-size:14px; color:#cbd5e1; line-height:1.45; }
    .meta { margin-top:14px; font-size:12px; color:var(--muted); }
  </style>
</head>
<body>
  <header>
    <h1>Wishsmith Arcade v0.1.0</h1>
    <div class="sub">Zero-Install Offline HTML5 + Godot 4.4.1 3D · ZzFX &amp; Procedural Audio · Agent Passport Hooks · QA Verified</div>
  </header>
  <div class="grid">${cards}</div>
</body>
</html>`;
  mkdirSync(join(ROOT, 'site'), { recursive: true });
  writeFileSync(join(ROOT, 'site', 'index.html'), html);
  writeFileSync(join(ROOT, 'arcade_catalog.json'), JSON.stringify({
    schema: 'wishsmith.arcade_catalog/1',
    version: '0.1.0',
    total_games: games.length,
    kits: ['mini_golf', 'platformer_3d', 'party_minigame'],
    games,
  }, null, 2));
}

function main() {
  const files = readdirSync(RECIPES_DIR).filter((f) => f.endsWith('.recipe.json')).sort();
  const compiled = [];
  for (const f of files) {
    const recipe = JSON.parse(readFileSync(join(RECIPES_DIR, f), 'utf8'));
    const out = compileOne(recipe);
    compiled.push(out);
    console.log(`[COMPILED] ${out.id} (${out.genre}) -> web + godot + passport.json`);
  }
  buildArcadeHub(compiled);
  console.log(`DONE: Compiled ${compiled.length} dual-target games + site/index.html + arcade_catalog.json.`);
}

main();
