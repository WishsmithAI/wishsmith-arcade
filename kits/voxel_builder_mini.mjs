// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
/**
 * Wishsmith Arcade — Wave 4 Genre Kit 13: voxel_builder_mini
 * Features: 4-material palette (1-4), place (Space), break (Q), undo/rollback (Z), blueprint goal,
 *           rollback_supported: true + atomic_backup_required: true Passport hook.
 */
import { ZZFX_INLINE_SNIPPET } from '../scripts/zzfx.js';

export function buildVoxelMiniPassport(recipe) {
  return {
    schema: 'wishsmith.passport_hook/1',
    game_id: recipe.id,
    genre: 'voxel_builder_mini',
    mode: 'world_builder',
    ws_port_default: 47812,
    telemetry_hz: 2,
    reflex_hz: 30,
    allowed_actions: ['place_block', 'break_block', 'select_material', 'rollback_snapshot'],
    rollback_supported: true,
    atomic_backup_required: true,
  };
}

export function buildVoxelMiniWeb(recipe) {
  const title = recipe.title;
  const dataJson = JSON.stringify({ id: recipe.id, title, goalBlocks: recipe.goalBlocks || 12, theme: recipe.theme || {} });

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="wishsmith-kid-safe" content="true" />
  <title>${title} — Wishsmith Voxel Builder</title>
  <style>
    * { box-sizing:border-box; margin:0; padding:0; }
    html, body { width:100%; height:100%; overflow:hidden; background:#0f172a; font-family:system-ui,-apple-system,Segoe UI,sans-serif; color:#f8fafc; }
    canvas { display:block; width:1280px; height:720px; }
    #hud-tl { position:fixed; top:14px; left:18px; background:rgba(15,23,42,0.88); border:2px solid rgba(56,189,248,0.75); border-radius:12px; padding:8px 16px; }
    #hud-tl .t { font-size:19px; font-weight:800; color:#fef08a; }
    #hud-tl .s { font-size:13px; color:#bae6fd; }
    #score-box { position:fixed; top:14px; right:18px; background:rgba(15,23,42,0.88); border:2px solid rgba(251,191,36,0.85); border-radius:12px; padding:10px 18px; font-size:18px; font-weight:800; color:#fde047; }
    #hint-box { position:fixed; bottom:14px; left:190px; right:190px; text-align:center; background:rgba(15,23,42,0.86); border-radius:10px; padding:9px 16px; font-size:14px; color:#e2e8f0; }
  </style>
</head>
<body>
  <canvas id="game-canvas" width="1280" height="720"></canvas>
  <div id="hud-tl" data-hud="true"><div class="t">${title}</div><div class="s" id="sub-box">Build a structure with 12+ blocks!</div></div>
  <div id="score-box" data-hud="true">Blocks: 0 / 12 · Timber</div>
  <div id="hint-box" data-hud="true">WASD / Arrows: Move Cursor · 1-4: Material · SPACE: Place · Q: Break · Z: Undo Snapshot</div>
  <script src="./game.js"></script>
</body>
</html>`;

  const js = `(() => {
  ${ZZFX_INLINE_SNIPPET}
  const CFG = ${dataJson};
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const scoreBox = document.getElementById('score-box');
  const subBox = document.getElementById('sub-box');
  const W = 1280, H = 720;

  const MATS = [
    { name: 'Timber', top: '#d97706', side: '#92400e' },
    { name: 'Stone', top: '#94a3b8', side: '#475569' },
    { name: 'Emerald', top: '#4ade80', side: '#15803d' },
    { name: 'Gold', top: '#facc15', side: '#ca8a04' },
  ];

  let cur = { x: 6, y: 4 };
  let matIdx = 0;
  let blocks = new Map();
  let snapshots = [];

  function saveSnap() { snapshots.push(new Map(blocks)); if (snapshots.length > 30) snapshots.shift(); }

  function updateHud() {
    scoreBox.textContent = 'Blocks: ' + blocks.size + ' / ' + CFG.goalBlocks + ' · ' + MATS[matIdx].name;
    subBox.textContent = blocks.size >= CFG.goalBlocks ? 'BLUEPRINT COMPLETE! Keep building or press Z to Undo!' : 'Place ' + CFG.goalBlocks + ' colorful voxel blocks!';
  }

  function key(x, y) { return x + ',' + y; }

  window.addEventListener('keydown', (e) => {
    WS_SFX.unlock();
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') cur.x = Math.max(0, cur.x - 1);
    if (e.code === 'ArrowRight' || e.code === 'KeyD') cur.x = Math.min(11, cur.x + 1);
    if (e.code === 'ArrowUp' || e.code === 'KeyW') cur.y = Math.max(0, cur.y - 1);
    if (e.code === 'ArrowDown' || e.code === 'KeyS') cur.y = Math.min(7, cur.y + 1);
    if (e.code === 'Digit1') matIdx = 0;
    if (e.code === 'Digit2') matIdx = 1;
    if (e.code === 'Digit3') matIdx = 2;
    if (e.code === 'Digit4') matIdx = 3;
    if (e.code === 'Space' || e.code === 'KeyE') {
      saveSnap();
      const k = key(cur.x, cur.y);
      const prev = blocks.get(k);
      blocks.set(k, { mat: matIdx, h: prev ? Math.min(4, prev.h + 1) : 1 });
      WS_SFX.play(blocks.size === CFG.goalBlocks ? 'victory' : 'putt');
    }
    if (e.code === 'KeyQ') {
      const k = key(cur.x, cur.y);
      if (blocks.has(k)) { saveSnap(); blocks.delete(k); WS_SFX.play('bank'); }
    }
    if (e.code === 'KeyZ' && snapshots.length > 0) {
      blocks = snapshots.pop();
      WS_SFX.play('bank');
    }
    updateHud();
  });

  function draw() {
    ctx.fillStyle = CFG.theme.bg || '#0f172a';
    ctx.fillRect(0, 0, W, H);
    const ox = 220, oy = 120, sz = 68;
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 12; x++) {
        const px = ox + x * sz, py = oy + y * sz;
        ctx.fillStyle = (x + y) % 2 ? '#1e293b' : '#172033';
        ctx.fillRect(px, py, sz - 2, sz - 2);
        const b = blocks.get(key(x, y));
        if (b) {
          const m = MATS[b.mat];
          const lift = b.h * 8;
          ctx.fillStyle = m.side;
          ctx.fillRect(px + 4, py + 4 - lift, sz - 10, sz - 10 + lift);
          ctx.fillStyle = m.top;
          ctx.fillRect(px + 4, py + 4 - lift, sz - 10, sz - 14);
        }
        if (x === cur.x && y === cur.y) {
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 4;
          ctx.strokeRect(px + 2, py + 2, sz - 6, sz - 6);
        }
      }
    }
  }

  function loop() { draw(); requestAnimationFrame(loop); }
  updateHud();
  requestAnimationFrame(loop);
})();`;

  return { html, js };
}

export function buildVoxelMiniGodot(recipe) {
  const title = String(recipe.title).replace(/"/g, "'");
  const mainGd = `extends Node3D
## Wishsmith Arcade — Voxel Builder Mini 3D (Godot 4.4.1, Grounded y=0, Procedural Audio)

var cursor: MeshInstance3D
var sfx: Node
var hud_label: Label
var placed := 0

func _ready() -> void:
	_setup_env()
	_build_pad()
	_build_hud()
	var sfx_script = load("res://scripts/sfxr.gd")
	sfx = sfx_script.new()
	add_child(sfx)

func _setup_env() -> void:
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	var sky := Sky.new()
	sky.sky_material = ProceduralSkyMaterial.new()
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	var we := WorldEnvironment.new()
	we.environment = env
	add_child(we)

	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-48, 30, 0)
	sun.light_energy = 1.25
	add_child(sun)

	var cam := Camera3D.new()
	cam.position = Vector3(0.0, 10.5, 11.5)
	cam.current = true
	add_child(cam)
	cam.look_at(Vector3.ZERO)

func _build_pad() -> void:
	var b := StaticBody3D.new()
	b.position = Vector3(0, -0.35, 0)
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(14.0, 0.7, 12.0)
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#1e293b")
	bm.material = mat
	mi.mesh = bm
	b.add_child(mi)
	var cs := CollisionShape3D.new()
	var sh := BoxShape3D.new()
	sh.size = Vector3(14.0, 0.7, 12.0)
	cs.shape = sh
	b.add_child(cs)
	add_child(b)

	cursor = MeshInstance3D.new()
	var cbm := BoxMesh.new()
	cbm.size = Vector3(1.0, 1.0, 1.0)
	var cmat := StandardMaterial3D.new()
	cmat.albedo_color = Color("#fde047")
	cbm.material = cmat
	cursor.mesh = cbm
	cursor.position = Vector3(0.0, 0.5, 0.0)
	add_child(cursor)

func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_label = Label.new()
	hud_label.position = Vector2(20, 16)
	hud_label.text = "${title} — Blocks: 0 | WASD: Move · SPACE: Place Block"
	cl.add_child(hud_label)

func _physics_process(delta: float) -> void:
	cursor.position.x = clampf(cursor.position.x + Input.get_axis("move_left", "move_right") * 6.0 * delta, -5.5, 5.5)
	cursor.position.z = clampf(cursor.position.z + Input.get_axis("move_forward", "move_back") * 6.0 * delta, -4.5, 4.5)
	if Input.is_action_just_pressed("jump"):
		var v := MeshInstance3D.new()
		var bm := BoxMesh.new()
		bm.size = Vector3(1.0, 1.0, 1.0)
		var mat := StandardMaterial3D.new()
		mat.albedo_color = Color("#d97706")
		bm.material = mat
		v.mesh = bm
		v.position = Vector3(roundf(cursor.position.x), 0.5, roundf(cursor.position.z))
		add_child(v)
		placed += 1
		if sfx: sfx.play_sfx("putt")
		hud_label.text = "${title} — Blocks: %d" % placed
`;
  return { mainGd };
}
