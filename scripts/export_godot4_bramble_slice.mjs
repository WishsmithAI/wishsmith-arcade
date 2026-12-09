#!/usr/bin/env node
// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith AI)
// SPDX-License-Identifier: MIT OR Apache-2.0
// Headless Godot 4.4.1 HTML5 WASM exporter for Bramble Isles: Lantern Harbor 3D flagship slice.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const VENDOR_DIR = path.join(REPO_ROOT, 'public_portal', 'assets', 'vendor');

const DEFAULT_GODOT_BIN = path.join(os.homedir(), 'antigravity_home', 'bramble_isles', 'engine', 'Godot_v4.4.1-stable_win64_console.exe');
const DEFAULT_SRC_DIR = path.join(os.tmpdir(), 'wishsmith_godot4_harbor_src');
const DEFAULT_OUT_DIR = path.join(os.tmpdir(), 'wishsmith_godot4_harbor_out');
const EXPORT_BASE_NAME = 'bramble_isles_harbor';
const MAX_VENDOR_JS_BYTES = 350_000;
const MAX_PCK_BYTES = 1_500_000;

function resolveGodotBinary() {
  const candidate = process.env.WISHSMITH_GODOT_BIN || DEFAULT_GODOT_BIN;
  if (!fs.existsSync(candidate)) {
    throw new Error(`Godot 4.4.1 console binary not found at: ${candidate}`);
  }
  return candidate;
}

function resolveWebTemplateZip() {
  const appData = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
  const templatePath = path.join(appData, 'Godot', 'export_templates', '4.4.1.stable', 'web_nothreads_release.zip');
  if (!fs.existsSync(templatePath)) {
    throw new Error(`Godot 4.4.1 web_nothreads_release.zip not found at: ${templatePath}`);
  }
  return templatePath;
}

function buildProjectGodot() {
  return `; Engine configuration file.
; Generated cleanly for Wishsmith AI Godot 4.4.1 WASM Flagship Slice.

config_version=5

[application]

config/name="Bramble Isles: Lantern Harbor 3D"
run/main_scene="res://scenes/main.tscn"
config/features=PackedStringArray("4.4", "GL Compatibility")

[display]

window/size/viewport_width=1280
window/size/viewport_height=720
window/stretch/mode="canvas_items"
window/stretch/aspect="expand"

[rendering]

renderer/rendering_method="gl_compatibility"
renderer/rendering_method.mobile="gl_compatibility"
environment/defaults/default_clear_color=Color(0.08, 0.14, 0.25, 1)
`;
}

function buildExportPresetsCfg(templateZipPath) {
  const escapedTemplate = templateZipPath.replace(/\\/g, '/');
  return `[preset.0]

name="Web"
platform="Web"
runnable=true
advanced_options=false
dedicated_server=false
custom_features=""
export_filter="all_resources"
include_filter=""
exclude_filter=""
export_path=""
patches=PackedStringArray()
encryption_include_filters=""
encryption_exclude_filters=""
seed=0
encrypt_pck=false
encrypt_directory=false
script_export_mode=2

[preset.0.options]

custom_template/debug=""
custom_template/release="${escapedTemplate}"
variant/extensions_support=false
variant/thread_support=false
vram_texture_compression/for_desktop=true
vram_texture_compression/for_mobile=false
html/export_icon=false
html/custom_html_shell=""
html/head_include=""
html/canvas_resize_policy=2
html/focus_canvas_on_start=true
html/experimental_virtual_keyboard=false
progressive_web_app/enabled=false
progressive_web_app/ensure_cross_origin_isolation_headers=true
progressive_web_app/offline_page=""
progressive_web_app/display=1
progressive_web_app/orientation=0
progressive_web_app/icon_144x144=""
progressive_web_app/icon_180x180=""
progressive_web_app/icon_512x512=""
progressive_web_app/background_color=Color(0.08, 0.14, 0.25, 1)
`;
}

function buildMainSceneTscn() {
  return `[gd_scene load_steps=2 format=3]

[ext_resource type="Script" path="res://scripts/harbor_game.gd" id="1_harbor"]

[node name="LanternHarbor" type="Node3D"]
script = ExtResource("1_harbor")
`;
}

function buildHarborGameGd() {
  return `# SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith AI)
# SPDX-License-Identifier: MIT OR Apache-2.0
extends Node3D

# Bramble Isles: Lantern Harbor 3D — Native Godot 4.4.1 HTML5 WASM Flagship Slice

var hero: Node3D
var hero_body: Node3D
var hero_tail: MeshInstance3D
var cam_pivot: Node3D
var cam: Camera3D
var water_mesh: MeshInstance3D
var wave_rings: Array[MeshInstance3D] = []
var lanterns: Array[Dictionary] = []
var bell_pivot: Node3D
var bell_light: OmniLight3D
var bell_beacon: MeshInstance3D
var celebration_sparks: Array[Dictionary] = []

var hud_status: Label
var hud_hint: Label
var victory_panel: PanelContainer
var victory_label: Label

var hero_pos: Vector3 = Vector3(-4.5, 0.85, 2.2)
var hero_yaw: float = 0.4
var click_target: Vector3 = Vector3.ZERO
var has_click_target: bool = false
var lit_count: int = 0
var victory_triggered: bool = false
var time_sec: float = 0.0
var bell_ring_timer: float = 0.0

const LANTERN_POSITIONS: Array[Vector3] = [
\tVector3(-5.2, 0.9, -2.6),
\tVector3(-1.4, 0.9, 3.6),
\tVector3(0.8, 0.9, -2.4),
\tVector3(6.6, 1.05, 1.8)
]
const BELL_POS: Vector3 = Vector3(9.4, 1.05, -0.4)


func _ready() -> void:
\t_build_environment()
\t_build_ocean()
\t_build_islands_and_skybridge()
\t_build_decorations()
\t_build_lanterns()
\t_build_sanctuary_bell()
\t_build_hero()
\t_build_camera()
\t_build_hud()
\t_update_hud()


func _make_mat(col: Color, rough: float = 0.65, metal: float = 0.05, emission_col: Color = Color.BLACK, emission_energy: float = 0.0) -> StandardMaterial3D:
\tvar m := StandardMaterial3D.new()
\tm.albedo_color = col
\tm.roughness = rough
\tm.metallic = metal
\tif emission_energy > 0.0:
\t\tm.emission_enabled = true
\t\tm.emission = emission_col
\t\tm.emission_energy_multiplier = emission_energy
\treturn m


func _add_mesh(parent: Node, mesh: Mesh, mat: Material, pos: Vector3, rot_deg: Vector3 = Vector3.ZERO, scl: Vector3 = Vector3.ONE) -> MeshInstance3D:
\tvar mi := MeshInstance3D.new()
\tmi.mesh = mesh
\tmi.material_override = mat
\tmi.position = pos
\tmi.rotation_degrees = rot_deg
\tmi.scale = scl
\tparent.add_child(mi)
\treturn mi


func _build_environment() -> void:
\tvar env := Environment.new()
\tvar sky := Sky.new()
\tvar sky_mat := ProceduralSkyMaterial.new()
\tsky_mat.sky_top_color = Color(0.11, 0.21, 0.42)
\tsky_mat.sky_horizon_color = Color(0.95, 0.64, 0.44)
\tsky_mat.ground_bottom_color = Color(0.06, 0.16, 0.28)
\tsky_mat.ground_horizon_color = Color(0.28, 0.48, 0.62)
\tsky_mat.sun_angle_max = 28.0
\tsky.sky_material = sky_mat
\tenv.background_mode = Environment.BG_SKY
\tenv.sky = sky
\tenv.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
\tenv.ambient_light_energy = 0.72
\tenv.tonemap_mode = Environment.TONE_MAPPER_FILMIC

\tvar world_env := WorldEnvironment.new()
\tworld_env.environment = env
\tadd_child(world_env)

\tvar sun := DirectionalLight3D.new()
\tsun.light_color = Color(1.0, 0.90, 0.74)
\tsun.light_energy = 1.45
\tsun.rotation_degrees = Vector3(-42.0, -34.0, 0.0)
\tadd_child(sun)

\tvar fill := DirectionalLight3D.new()
\tfill.light_color = Color(0.45, 0.76, 0.98)
\tfill.light_energy = 0.42
\tfill.rotation_degrees = Vector3(-25.0, 140.0, 0.0)
\tadd_child(fill)


func _build_ocean() -> void:
\tvar plane := PlaneMesh.new()
\tplane.size = Vector2(96.0, 96.0)
\tvar water_mat := _make_mat(Color(0.09, 0.45, 0.62), 0.18, 0.25)
\twater_mesh = _add_mesh(self, plane, water_mat, Vector3(2.0, 0.0, 0.0))

\tvar foam_mat := _make_mat(Color(0.70, 0.93, 0.98), 0.35, 0.0, Color(0.35, 0.75, 0.90), 0.35)
\tvar ring_specs := [
\t\t[Vector3(-3.0, 0.04, 0.4), 7.4, 7.6],
\t\t[Vector3(8.5, 0.04, 0.4), 4.6, 4.8]
\t]
\tfor spec in ring_specs:
\t\tvar cyl := CylinderMesh.new()
\t\tcyl.top_radius = spec[1]
\t\tcyl.bottom_radius = spec[2]
\t\tcyl.height = 0.04
\t\tcyl.radial_segments = 28
\t\tvar ring := _add_mesh(self, cyl, foam_mat, spec[0])
\t\twave_rings.append(ring)


func _build_islands_and_skybridge() -> void:
\tvar sand_mat := _make_mat(Color(0.89, 0.78, 0.56), 0.85)
\tvar grass_mat := _make_mat(Color(0.24, 0.64, 0.36), 0.78)
\tvar cliff_mat := _make_mat(Color(0.38, 0.41, 0.46), 0.88)
\tvar wood_mat := _make_mat(Color(0.55, 0.35, 0.20), 0.75)
\tvar post_mat := _make_mat(Color(0.42, 0.26, 0.14), 0.80)

\t# Main Harbor Island
\tvar sand_main := CylinderMesh.new()
\tsand_main.top_radius = 6.7
\tsand_main.bottom_radius = 7.4
\tsand_main.height = 0.65
\tsand_main.radial_segments = 24
\t_add_mesh(self, sand_main, sand_mat, Vector3(-3.0, 0.28, 0.4))

\tvar grass_main := CylinderMesh.new()
\tgrass_main.top_radius = 5.9
\tgrass_main.bottom_radius = 6.3
\tgrass_main.height = 0.48
\tgrass_main.radial_segments = 24
\t_add_mesh(self, grass_main, grass_mat, Vector3(-3.0, 0.64, 0.4))

\t# Sanctuary Bell Islet
\tvar sand_east := CylinderMesh.new()
\tsand_east.top_radius = 4.1
\tsand_east.bottom_radius = 4.7
\tsand_east.height = 0.75
\tsand_east.radial_segments = 20
\t_add_mesh(self, sand_east, sand_mat, Vector3(8.5, 0.34, 0.4))

\tvar grass_east := CylinderMesh.new()
\tgrass_east.top_radius = 3.5
\tgrass_east.bottom_radius = 3.9
\tgrass_east.height = 0.52
\tgrass_east.radial_segments = 20
\t_add_mesh(self, grass_east, grass_mat, Vector3(8.5, 0.78, 0.4))

\t# Coastal rocks
\tfor rock_pos in [Vector3(-8.4, 0.45, -1.8), Vector3(-6.8, 0.4, 5.6), Vector3(11.6, 0.5, 2.9), Vector3(6.2, 0.4, -3.5)]:
\t\tvar rock := SphereMesh.new()
\t\trock.radius = 0.85
\t\trock.height = 1.15
\t\t_add_mesh(self, rock, cliff_mat, rock_pos, Vector3.ZERO, Vector3(1.2, 0.75, 1.0))

\t# Wooden Skybridge connecting Main Island (x=1.8) to Sanctuary Islet (x=5.5)
\tfor i in range(9):
\t\tvar t := float(i) / 8.0
\t\tvar px := lerpf(1.6, 5.6, t)
\t\tvar arch := sin(t * PI) * 0.24
\t\tvar plank := BoxMesh.new()
\t\tplank.size = Vector3(0.46, 0.14, 1.9)
\t\t_add_mesh(self, plank, wood_mat, Vector3(px, 0.90 + arch, 0.4))
\t\tif i % 2 == 0:
\t\t\tfor side in [-0.88, 0.88]:
\t\t\t\tvar post := BoxMesh.new()
\t\t\t\tpost.size = Vector3(0.14, 0.85, 0.14)
\t\t\t\t_add_mesh(self, post, post_mat, Vector3(px, 1.25 + arch, 0.4 + side))

\t# Bridge side rails
\tfor side in [-0.88, 0.88]:
\t\tvar rail := BoxMesh.new()
\t\trail.size = Vector3(4.2, 0.09, 0.09)
\t\t_add_mesh(self, rail, post_mat, Vector3(3.6, 1.56, 0.4 + side))


func _build_decorations() -> void:
\tvar trunk_mat := _make_mat(Color(0.43, 0.27, 0.16), 0.85)
\tvar leaf_mat := _make_mat(Color(0.15, 0.49, 0.30), 0.75)
\tvar wall_mat := _make_mat(Color(0.95, 0.91, 0.82), 0.70)
\tvar roof_mat := _make_mat(Color(0.76, 0.28, 0.24), 0.65)
\tvar glow_win := _make_mat(Color(1.0, 0.86, 0.45), 0.2, 0.0, Color(1.0, 0.78, 0.30), 1.6)

\t# Cozy Harbor Lighthouse Cottage on north-west ridge
\tvar cottage := Node3D.new()
\tcottage.position = Vector3(-5.8, 0.88, -0.3)
\tadd_child(cottage)
\tvar base_box := BoxMesh.new()
\tbase_box.size = Vector3(1.9, 1.4, 1.7)
\t_add_mesh(cottage, base_box, wall_mat, Vector3(0.0, 0.7, 0.0))
\tvar roof := CylinderMesh.new()
\troof.top_radius = 0.08
\troof.bottom_radius = 1.55
\troof.height = 1.1
\troof.radial_segments = 4
\t_add_mesh(cottage, roof, roof_mat, Vector3(0.0, 1.85, 0.0), Vector3(0.0, 45.0, 0.0))
\tvar win_mesh := BoxMesh.new()
\twin_mesh.size = Vector3(0.42, 0.46, 0.08)
\t_add_mesh(cottage, win_mesh, glow_win, Vector3(0.96, 0.76, 0.0), Vector3(0.0, 90.0, 0.0))

\t# Coastal Pine Trees
\tvar tree_spots := [
\t\tVector3(-7.0, 0.85, 2.5),
\t\tVector3(-3.8, 0.85, -3.6),
\t\tVector3(-0.6, 0.85, -3.8),
\t\tVector3(-4.1, 0.85, 4.4),
\t\tVector3(8.0, 1.02, -2.1),
\t\tVector3(10.3, 1.02, 2.0)
\t]
\tfor pos in tree_spots:
\t\tvar trunk := CylinderMesh.new()
\t\ttrunk.top_radius = 0.14
\t\ttrunk.bottom_radius = 0.20
\t\ttrunk.height = 0.9
\t\t_add_mesh(self, trunk, trunk_mat, pos + Vector3(0.0, 0.45, 0.0))
\t\tfor tier in range(2):
\t\t\tvar cone := CylinderMesh.new()
\t\t\tcone.top_radius = 0.04
\t\t\tcone.bottom_radius = 0.88 - tier * 0.22
\t\t\tcone.height = 1.15
\t\t\tcone.radial_segments = 10
\t\t\t_add_mesh(self, cone, leaf_mat, pos + Vector3(0.0, 1.15 + tier * 0.62, 0.0))


func _build_lanterns() -> void:
\tvar stone_mat := _make_mat(Color(0.50, 0.54, 0.60), 0.82)
\tvar cap_mat := _make_mat(Color(0.24, 0.28, 0.36), 0.50, 0.45)

\tfor i in range(LANTERN_POSITIONS.size()):
\t\tvar pos: Vector3 = LANTERN_POSITIONS[i]
\t\tvar root := Node3D.new()
\t\troot.position = pos
\t\tadd_child(root)

\t\tvar ped := CylinderMesh.new()
\t\tped.top_radius = 0.24
\t\tped.bottom_radius = 0.34
\t\tped.height = 1.1
\t\t_add_mesh(root, ped, stone_mat, Vector3(0.0, 0.55, 0.0))

\t\tvar orb_mat := _make_mat(Color(0.42, 0.56, 0.72), 0.25, 0.1, Color(0.25, 0.55, 0.85), 0.65)
\t\tvar orb_mesh := SphereMesh.new()
\t\torb_mesh.radius = 0.28
\t\torb_mesh.height = 0.56
\t\tvar orb := _add_mesh(root, orb_mesh, orb_mat, Vector3(0.0, 1.38, 0.0))

\t\tvar cap := CylinderMesh.new()
\t\tcap.top_radius = 0.05
\t\tcap.bottom_radius = 0.38
\t\tcap.height = 0.24
\t\t_add_mesh(root, cap, cap_mat, Vector3(0.0, 1.78, 0.0))

\t\tvar light := OmniLight3D.new()
\t\tlight.position = Vector3(0.0, 1.42, 0.0)
\t\tlight.light_color = Color(0.45, 0.78, 1.0)
\t\tlight.light_energy = 0.9
\t\tlight.omni_range = 4.5
\t\troot.add_child(light)

\t\tlanterns.append({
\t\t\t"pos": pos,
\t\t\t"orb": orb,
\t\t\t"mat": orb_mat,
\t\t\t"light": light,
\t\t\t"lit": false,
\t\t\t"phase": float(i) * 1.4
\t\t})


func _build_sanctuary_bell() -> void:
\tvar arch_mat := _make_mat(Color(0.46, 0.30, 0.18), 0.72)
\tvar gold_mat := _make_mat(Color(0.96, 0.76, 0.24), 0.22, 0.78, Color(0.96, 0.72, 0.16), 0.45)

\tvar arch_root := Node3D.new()
\tarch_root.position = BELL_POS
\tadd_child(arch_root)

\tfor side in [-0.72, 0.72]:
\t\tvar pillar := BoxMesh.new()
\t\tpillar.size = Vector3(0.22, 2.4, 0.22)
\t\t_add_mesh(arch_root, pillar, arch_mat, Vector3(0.0, 1.2, side))

\tvar beam := BoxMesh.new()
\tbeam.size = Vector3(0.32, 0.24, 1.85)
\t_add_mesh(arch_root, beam, arch_mat, Vector3(0.0, 2.38, 0.0))

\tbell_pivot = Node3D.new()
\tbell_pivot.position = Vector3(0.0, 2.26, 0.0)
\tarch_root.add_child(bell_pivot)

\tvar bell_mesh := CylinderMesh.new()
\tbell_mesh.top_radius = 0.20
\tbell_mesh.bottom_radius = 0.46
\tbell_mesh.height = 0.68
\t_add_mesh(bell_pivot, bell_mesh, gold_mat, Vector3(0.0, -0.42, 0.0))

\tvar beacon_mat := _make_mat(Color(1.0, 0.88, 0.42), 0.15, 0.2, Color(1.0, 0.82, 0.25), 0.5)
\tvar beacon_mesh := SphereMesh.new()
\tbeacon_mesh.radius = 0.18
\tbeacon_mesh.height = 0.36
\tbell_beacon = _add_mesh(arch_root, beacon_mesh, beacon_mat, Vector3(0.0, 2.75, 0.0))

\tbell_light = OmniLight3D.new()
\tbell_light.position = Vector3(0.0, 1.85, 0.0)
\tbell_light.light_color = Color(1.0, 0.84, 0.38)
\tbell_light.light_energy = 0.8
\tbell_light.omni_range = 6.5
\tarch_root.add_child(bell_light)


func _build_hero() -> void:
\thero = Node3D.new()
\thero.position = hero_pos
\tadd_child(hero)

\thero_body = Node3D.new()
\thero.add_child(hero_body)

\tvar fur_mat := _make_mat(Color(0.92, 0.44, 0.17), 0.60)
\tvar cream_mat := _make_mat(Color(0.98, 0.92, 0.80), 0.65)
\tvar cape_mat := _make_mat(Color(0.16, 0.36, 0.72), 0.55)
\tvar badge_mat := _make_mat(Color(1.0, 0.85, 0.32), 0.2, 0.6, Color(1.0, 0.78, 0.22), 1.4)

\t# Torso + Adventurer Cape
\tvar torso := CapsuleMesh.new()
\ttorso.radius = 0.28
\ttorso.height = 0.76
\t_add_mesh(hero_body, torso, fur_mat, Vector3(0.0, 0.48, 0.0))

\tvar cape := BoxMesh.new()
\tcape.size = Vector3(0.52, 0.56, 0.16)
\t_add_mesh(hero_body, cape, cape_mat, Vector3(0.0, 0.50, -0.22), Vector3(14.0, 0.0, 0.0))

\tvar badge := SphereMesh.new()
\tbadge.radius = 0.09
\tbadge.height = 0.18
\t_add_mesh(hero_body, badge, badge_mat, Vector3(0.0, 0.60, 0.28))

\t# Fox Head + Snout + Ears
\tvar head := SphereMesh.new()
\thead.radius = 0.26
\thead.height = 0.48
\t_add_mesh(hero_body, head, fur_mat, Vector3(0.0, 0.98, 0.05))

\tvar snout := SphereMesh.new()
\tsnout.radius = 0.12
\tsnout.height = 0.22
\t_add_mesh(hero_body, snout, cream_mat, Vector3(0.0, 0.93, 0.27))

\tfor side in [-0.15, 0.15]:
\t\tvar ear := CylinderMesh.new()
\t\tear.top_radius = 0.01
\t\tear.bottom_radius = 0.09
\t\tear.height = 0.24
\t\t_add_mesh(hero_body, ear, fur_mat, Vector3(side, 1.24, 0.02), Vector3(0.0, 0.0, -side * 55.0))

\t# Fluffy Tail
\tvar tail_mesh := CapsuleMesh.new()
\ttail_mesh.radius = 0.12
\ttail_mesh.height = 0.54
\thero_tail = _add_mesh(hero_body, tail_mesh, cream_mat, Vector3(0.0, 0.34, -0.40), Vector3(-55.0, 0.0, 0.0))


func _build_camera() -> void:
\tcam_pivot = Node3D.new()
\tcam_pivot.position = hero_pos
\tadd_child(cam_pivot)

\tcam = Camera3D.new()
\tcam.fov = 48.0
\tcam.position = Vector3(0.0, 8.8, 10.6)
\tcam.rotation_degrees = Vector3(-37.0, 0.0, 0.0)
\tcam_pivot.add_child(cam)
\tcam.make_current()


func _build_hud() -> void:
\tvar layer := CanvasLayer.new()
\tadd_child(layer)

\tvar panel := PanelContainer.new()
\tpanel.position = Vector2(18, 18)
\tvar sb := StyleBoxFlat.new()
\tsb.bg_color = Color(0.07, 0.11, 0.22, 0.84)
\tsb.border_color = Color(0.95, 0.78, 0.34, 0.72)
\tsb.set_border_width_all(2)
\tsb.set_corner_radius_all(12)
\tsb.content_margin_left = 14
\tsb.content_margin_right = 16
\tsb.content_margin_top = 10
\tsb.content_margin_bottom = 10
\tpanel.add_theme_stylebox_override("panel", sb)
\tlayer.add_child(panel)

\tvar vb := VBoxContainer.new()
\tpanel.add_child(vb)

\tvar title := Label.new()
\ttitle.text = "Bramble Isles: Lantern Harbor 3D (Godot 4.4.1 WASM)"
\ttitle.add_theme_color_override("font_color", Color(0.98, 0.85, 0.45))
\ttitle.add_theme_font_size_override("font_size", 18)
\tvb.add_child(title)

\thud_status = Label.new()
\thud_status.add_theme_color_override("font_color", Color(0.92, 0.96, 1.0))
\thud_status.add_theme_font_size_override("font_size", 15)
\tvb.add_child(hud_status)

\thud_hint = Label.new()
\thud_hint.text = "WASD / Arrows or Click island to move · R to reset"
\thud_hint.add_theme_color_override("font_color", Color(0.68, 0.84, 0.96))
\thud_hint.add_theme_font_size_override("font_size", 13)
\tvb.add_child(hud_hint)

\tvictory_panel = PanelContainer.new()
\tvictory_panel.visible = false
\tvictory_panel.position = Vector2(320, 560)
\tvar vsb := StyleBoxFlat.new()
\tvsb.bg_color = Color(0.11, 0.18, 0.34, 0.92)
\tvsb.border_color = Color(1.0, 0.84, 0.32, 0.95)
\tvsb.set_border_width_all(2)
\tvsb.set_corner_radius_all(14)
\tvsb.content_margin_left = 20
\tvsb.content_margin_right = 20
\tvsb.content_margin_top = 12
\tvsb.content_margin_bottom = 12
\tvictory_panel.add_theme_stylebox_override("panel", vsb)
\tlayer.add_child(victory_panel)

\tvictory_label = Label.new()
\tvictory_label.text = "Sanctuary Bell Rung! All 4 Harbor Lanterns Lit — Press R to explore again."
\tvictory_label.add_theme_color_override("font_color", Color(1.0, 0.90, 0.46))
\tvictory_label.add_theme_font_size_override("font_size", 18)
\tvictory_panel.add_child(victory_label)


func _update_hud() -> void:
\tif victory_triggered:
\t\thud_status.text = "Lanterns Lit: 4 / 4 · Sanctuary Bell Ringing!"
\telif lit_count >= lanterns.size():
\t\thud_status.text = "Lanterns Lit: 4 / 4 · Cross the Skybridge & ring the Golden Bell!"
\telse:
\t\thud_status.text = "Lanterns Lit: %d / %d · Visit each lantern orb to ignite the harbor" % [lit_count, lanterns.size()]


func _input(event: InputEvent) -> void:
\tif event is InputEventKey and event.pressed and event.keycode == KEY_R:
\t\t_reset_world()
\t\treturn
\tif event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
\t\tvar ray_origin := cam.project_ray_origin(event.position)
\t\tvar ray_dir := cam.project_ray_normal(event.position)
\t\tif abs(ray_dir.y) > 0.001:
\t\t\tvar t := (0.92 - ray_origin.y) / ray_dir.y
\t\t\tif t > 0.0:
\t\t\t\tvar hit := ray_origin + ray_dir * t
\t\t\t\tclick_target = Vector3(hit.x, 0.90, hit.z)
\t\t\t\thas_click_target = true


func _reset_world() -> void:
\thero_pos = Vector3(-4.5, 0.85, 2.2)
\thero_yaw = 0.4
\thas_click_target = false
\tlit_count = 0
\tvictory_triggered = false
\tbell_ring_timer = 0.0
\tvictory_panel.visible = false
\tfor l in lanterns:
\t\tl["lit"] = false
\t\tvar m: StandardMaterial3D = l["mat"]
\t\tm.albedo_color = Color(0.42, 0.56, 0.72)
\t\tm.emission = Color(0.25, 0.55, 0.85)
\t\tm.emission_energy_multiplier = 0.65
\t\tvar light: OmniLight3D = l["light"]
\t\tlight.light_color = Color(0.45, 0.78, 1.0)
\t\tlight.light_energy = 0.9
\tfor sp in celebration_sparks:
\t\tif is_instance_valid(sp["node"]):
\t\t\tsp["node"].queue_free()
\tcelebration_sparks.clear()
\t_update_hud()


func _is_walkable(p: Vector3) -> bool:
\tvar d_main := Vector2(p.x + 3.0, p.z - 0.4).length()
\tif d_main <= 5.8:
\t\treturn true
\tvar d_east := Vector2(p.x - 8.5, p.z - 0.4).length()
\tif d_east <= 3.55:
\t\treturn true
\tif p.x >= 1.3 and p.x <= 5.8 and abs(p.z - 0.4) <= 0.95:
\t\treturn true
\treturn false


func _surface_height(p: Vector3) -> float:
\tif p.x >= 1.55 and p.x <= 5.65 and abs(p.z - 0.4) <= 1.05:
\t\tvar t := clampf((p.x - 1.6) / 4.0, 0.0, 1.0)
\t\treturn 0.96 + sin(t * PI) * 0.24
\tif p.x > 4.5:
\t\treturn 1.04
\treturn 0.88


func _spawn_celebration_sparks() -> void:
\tvar spark_mat := _make_mat(Color(1.0, 0.92, 0.48), 0.1, 0.0, Color(1.0, 0.82, 0.22), 2.8)
\tfor i in range(18):
\t\tvar ang := float(i) * TAU / 18.0
\t\tvar sm := SphereMesh.new()
\t\tsm.radius = 0.11
\t\tsm.height = 0.22
\t\tvar node := _add_mesh(self, sm, spark_mat, BELL_POS + Vector3(0.0, 1.9, 0.0))
\t\tcelebration_sparks.append({
\t\t\t"node": node,
\t\t\t"vel": Vector3(cos(ang) * 2.2, 2.8 + (i % 4) * 0.55, sin(ang) * 2.2),
\t\t\t"age": 0.0
\t\t})


func _process(delta: float) -> void:
\ttime_sec += delta

\t# Gentle coastal ocean motion
\twater_mesh.position.y = sin(time_sec * 1.4) * 0.04
\tfor idx in range(wave_rings.size()):
\t\tvar s := 1.0 + sin(time_sec * 1.8 + float(idx) * 1.7) * 0.025
\t\twave_rings[idx].scale = Vector3(s, 1.0, s)

\t# Input movement (WASD / Arrows / Click-to-Move)
\tvar move := Vector3.ZERO
\tif Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP):
\t\tmove.z -= 1.0
\tif Input.is_key_pressed(KEY_S) or Input.is_key_pressed(KEY_DOWN):
\t\tmove.z += 1.0
\tif Input.is_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT):
\t\tmove.x -= 1.0
\tif Input.is_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT):
\t\tmove.x += 1.0

\tif move.length_squared() > 0.01:
\t\thas_click_target = false
\t\tmove = move.normalized()
\telif has_click_target:
\t\tvar to_target := Vector3(click_target.x - hero_pos.x, 0.0, click_target.z - hero_pos.z)
\t\tif to_target.length() > 0.25:
\t\t\tmove = to_target.normalized()
\t\telse:
\t\t\thas_click_target = false

\tvar speed := 4.8
\tvar moving := move.length_squared() > 0.01
\tif moving:
\t\tvar candidate := hero_pos + move * speed * delta
\t\tif _is_walkable(candidate):
\t\t\thero_pos = candidate
\t\telif _is_walkable(Vector3(candidate.x, hero_pos.y, hero_pos.z)):
\t\t\thero_pos.x = candidate.x
\t\telif _is_walkable(Vector3(hero_pos.x, hero_pos.y, candidate.z)):
\t\t\thero_pos.z = candidate.z
\t\tvar desired_yaw := atan2(move.x, move.z)
\t\thero_yaw = lerp_angle(hero_yaw, desired_yaw, clampf(delta * 10.0, 0.0, 1.0))

\thero_pos.y = _surface_height(hero_pos)
\thero.position = hero_pos
\thero.rotation.y = hero_yaw
\thero_body.position.y = abs(sin(time_sec * 11.0)) * 0.10 if moving else sin(time_sec * 2.5) * 0.02
\thero_tail.rotation_degrees.y = sin(time_sec * (12.0 if moving else 3.2)) * 18.0

\t# Smooth camera follow
\tcam_pivot.position = cam_pivot.position.lerp(Vector3(hero_pos.x * 0.72, 0.85, hero_pos.z * 0.55), clampf(delta * 4.5, 0.0, 1.0))

\t# Animate lanterns & detect ignition
\tfor l in lanterns:
\t\tvar orb: MeshInstance3D = l["orb"]
\t\torb.position.y = 1.38 + sin(time_sec * 2.6 + float(l["phase"])) * 0.08
\t\tif not l["lit"]:
\t\t\tvar dist := Vector2(hero_pos.x - l["pos"].x, hero_pos.z - l["pos"].z).length()
\t\t\tif dist <= 1.35:
\t\t\t\tl["lit"] = true
\t\t\t\tlit_count += 1
\t\t\t\tvar m: StandardMaterial3D = l["mat"]
\t\t\t\tm.albedo_color = Color(1.0, 0.88, 0.42)
\t\t\t\tm.emission = Color(1.0, 0.78, 0.22)
\t\t\t\tm.emission_energy_multiplier = 2.6
\t\t\t\tvar light: OmniLight3D = l["light"]
\t\t\t\tlight.light_color = Color(1.0, 0.82, 0.34)
\t\t\t\tlight.light_energy = 2.6
\t\t\t\t_update_hud()

\t# Sanctuary Bell activation & victory celebration
\tif lit_count >= lanterns.size():
\t\tbell_light.light_energy = 2.4 + sin(time_sec * 5.0) * 0.6
\t\tbell_beacon.scale = Vector3.ONE * (1.2 + sin(time_sec * 6.0) * 0.22)
\t\tif not victory_triggered:
\t\t\tvar d_bell := Vector2(hero_pos.x - BELL_POS.x, hero_pos.z - BELL_POS.z).length()
\t\t\tif d_bell <= 1.65:
\t\t\t\tvictory_triggered = true
\t\t\t\tbell_ring_timer = 5.0
\t\t\t\tvictory_panel.visible = true
\t\t\t\t_spawn_celebration_sparks()
\t\t\t\t_update_hud()

\tif bell_ring_timer > 0.0:
\t\tbell_ring_timer = max(0.0, bell_ring_timer - delta)
\t\tbell_pivot.rotation_degrees.x = sin(time_sec * 12.0) * 28.0 * clampf(bell_ring_timer / 2.0, 0.25, 1.0)
\telse:
\t\tbell_pivot.rotation_degrees.x = sin(time_sec * 1.4) * 3.0

\tfor sp in celebration_sparks:
\t\tvar node: MeshInstance3D = sp["node"]
\t\tif is_instance_valid(node):
\t\t\tsp["age"] += delta
\t\t\tsp["vel"].y -= 4.2 * delta
\t\t\tnode.position += sp["vel"] * delta
\t\t\tif node.position.y < 1.1:
\t\t\t\tnode.position = BELL_POS + Vector3(0.0, 1.9, 0.0)
\t\t\t\tsp["vel"].y = 3.2
`;
}

function assertMagicHeader(filePath, expectedHex, label) {
  const buf = fs.readFileSync(filePath);
  const actualHex = buf.subarray(0, expectedHex.length / 2).toString('hex');
  if (actualHex !== expectedHex) {
    throw new Error(`${label} magic header mismatch in ${filePath}: expected ${expectedHex}, got ${actualHex}`);
  }
  return buf;
}

function sha256Buffer(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function sanitizeAndVendorJs(srcJsPath, dstJsPath) {
  let code = fs.readFileSync(srcJsPath, 'utf8').replace(/^\uFEFF/, '');
  // Strip any accidental Windows user paths if emitted in comments.
  code = code.replace(/[A-Za-z]:\\Users\\[^\s'"`*]+/g, 'godot-web-template');
  const header = [
    '// SPDX-FileCopyrightText: Copyright (c) 2014-present Godot Engine contributors',
    '// SPDX-License-Identifier: MIT',
    ''
  ].join('\n');
  const outCode = code.startsWith('// SPDX-FileCopyrightText:') ? code : header + code;
  fs.mkdirSync(path.dirname(dstJsPath), { recursive: true });
  fs.writeFileSync(dstJsPath, outCode, 'utf8');

  const byteLength = Buffer.byteLength(outCode, 'utf8');
  if (byteLength >= MAX_VENDOR_JS_BYTES) {
    throw new Error(`Vendored Godot loader exceeds ${MAX_VENDOR_JS_BYTES} bytes: ${byteLength} B`);
  }
  if (/C:\\Users\\|wishsmith-forge|wishsmith-bus|:18080|:8090|:8787/i.test(outCode)) {
    throw new Error(`Forbidden private token detected in ${dstJsPath}`);
  }
  const check = spawnSync(process.execPath, ['--check', dstJsPath], { encoding: 'utf8' });
  if (check.status !== 0) {
    throw new Error(`node --check failed on ${dstJsPath}: ${check.stderr || check.stdout}`);
  }
  return byteLength;
}

export function exportGodotHarborSlice({ srcDir = DEFAULT_SRC_DIR, outDir = DEFAULT_OUT_DIR } = {}) {
  const godotBin = resolveGodotBinary();
  const templateZip = resolveWebTemplateZip();

  fs.rmSync(srcDir, { recursive: true, force: true });
  fs.mkdirSync(path.join(srcDir, 'scenes'), { recursive: true });
  fs.mkdirSync(path.join(srcDir, 'scripts'), { recursive: true });

  fs.writeFileSync(path.join(srcDir, 'project.godot'), buildProjectGodot(), 'utf8');
  fs.writeFileSync(path.join(srcDir, 'export_presets.cfg'), buildExportPresetsCfg(templateZip), 'utf8');
  fs.writeFileSync(path.join(srcDir, 'scenes', 'main.tscn'), buildMainSceneTscn(), 'utf8');
  fs.writeFileSync(path.join(srcDir, 'scripts', 'harbor_game.gd'), buildHarborGameGd(), 'utf8');

  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  const exportHtml = path.join(outDir, `${EXPORT_BASE_NAME}.html`);
  const res = spawnSync(
    godotBin,
    ['--headless', '--path', srcDir, '--export-release', 'Web', exportHtml],
    {
      cwd: srcDir,
      encoding: 'utf8',
      timeout: 180_000
    }
  );

  const combined = `${res.stdout || ''}\n${res.stderr || ''}`.trim();
  if (res.status !== 0) {
    throw new Error(`Godot headless Web export failed (exit ${res.status}):\n${combined}`);
  }
  if (/Parse Error:|SCRIPT ERROR:/i.test(combined)) {
    throw new Error(`Godot script error during export:\n${combined}`);
  }

  const wasmPath = path.join(outDir, `${EXPORT_BASE_NAME}.wasm`);
  const pckPath = path.join(outDir, `${EXPORT_BASE_NAME}.pck`);
  const jsPath = path.join(outDir, `${EXPORT_BASE_NAME}.js`);
  const workletSrc = path.join(outDir, `${EXPORT_BASE_NAME}.audio.worklet.js`);

  for (const p of [wasmPath, pckPath, jsPath]) {
    if (!fs.existsSync(p)) {
      throw new Error(`Expected Godot export output missing: ${p}\nGodot log:\n${combined}`);
    }
  }

  const wasmBuf = assertMagicHeader(wasmPath, '0061736d', 'WebAssembly (.wasm)');
  const pckBuf = assertMagicHeader(pckPath, '47445043', 'Godot Pack (.pck)');
  if (pckBuf.length > MAX_PCK_BYTES) {
    throw new Error(`Exported .pck exceeds ${MAX_PCK_BYTES} bytes: ${pckBuf.length} B`);
  }

  const vendorJsPath = path.join(VENDOR_DIR, 'godot4_harbor.js');
  const vendorJsBytes = sanitizeAndVendorJs(jsPath, vendorJsPath);

  let vendorWorkletPath = null;
  let vendorWorkletBytes = 0;
  if (fs.existsSync(workletSrc)) {
    vendorWorkletPath = path.join(VENDOR_DIR, 'godot4_harbor.audio.worklet.js');
    vendorWorkletBytes = sanitizeAndVendorJs(workletSrc, vendorWorkletPath);
  }

  return {
    outDir,
    wasmPath,
    wasmBytes: wasmBuf.length,
    wasmSha256: sha256Buffer(wasmBuf),
    pckPath,
    pckBytes: pckBuf.length,
    pckSha256: sha256Buffer(pckBuf),
    vendorJsPath,
    vendorJsBytes,
    vendorWorkletPath,
    vendorWorkletBytes,
    emittedFiles: fs.readdirSync(outDir).sort()
  };
}

function parseCliArgs(argv) {
  let outDir = DEFAULT_OUT_DIR;
  let isSelfTest = false;
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--self-test') {
      isSelfTest = true;
    } else if (argv[i] === '--out-dir' && argv[i + 1]) {
      outDir = path.resolve(argv[i + 1]);
      i += 1;
    }
  }
  return { outDir, isSelfTest };
}

function main() {
  const { outDir, isSelfTest } = parseCliArgs(process.argv.slice(2));
  const result = exportGodotHarborSlice({ outDir });
  const summary = {
    mode: isSelfTest ? 'self-test' : 'export',
    status: 'PASS',
    engine: 'Godot 4.4.1-stable (Web no-threads)',
    wasm_magic: '0061736d',
    pck_magic: '47445043',
    ...result
  };
  console.log(JSON.stringify(summary, null, 2));
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename)) {
  try {
    main();
  } catch (err) {
    console.error(err && err.stack ? err.stack : String(err));
    process.exit(1);
  }
}
