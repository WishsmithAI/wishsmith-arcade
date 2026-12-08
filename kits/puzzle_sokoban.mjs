// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
/**
 * Wishsmith Arcade — Wave 3 Genre Kit 11: puzzle_sokoban
 * Features: 3 handcrafted crate-pushing puzzles, undo stack (Z), move counter, glowing target pads, ZzFX + Godot 4.4.1.
 */
import { ZZFX_INLINE_SNIPPET } from '../scripts/zzfx.js';

export function buildSokobanPassport(recipe) {
  return {
    schema: 'wishsmith.passport_hook/1',
    game_id: recipe.id,
    genre: 'puzzle_sokoban',
    mode: 'turn_based_tactical',
    ws_port_default: 47812,
    telemetry_hz: 2,
    reflex_hz: 15,
    allowed_actions: ['step_up', 'step_down', 'step_left', 'step_right', 'undo'],
    rollback_supported: true,
    atomic_backup_required: false,
  };
}

export function buildSokobanWeb(recipe) {
  const title = recipe.title;
  const dataJson = JSON.stringify({
    id: recipe.id,
    title,
    theme: recipe.theme || {},
    levels: recipe.levels || [
      [
        '########',
        '#..T...#',
        '#.P.B..#',
        '#...B.T#',
        '#......#',
        '########',
      ],
      [
        '#########',
        '#T..#..T#',
        '#.B.P.B.#',
        '#...B...#',
        '#...T...#',
        '#########',
      ],
    ],
  });

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="wishsmith-kid-safe" content="true" />
  <title>${title} — Wishsmith Sokoban</title>
  <style>
    * { box-sizing:border-box; margin:0; padding:0; }
    html, body { width:100%; height:100%; overflow:hidden; background:#0f172a; font-family:system-ui,-apple-system,Segoe UI,sans-serif; color:#f8fafc; }
    canvas { display:block; width:1280px; height:720px; }
    #hud-tl { position:fixed; top:14px; left:18px; background:rgba(15,23,42,0.88); border:2px solid rgba(56,189,248,0.75); border-radius:12px; padding:8px 16px; }
    #hud-tl .t { font-size:19px; font-weight:800; color:#fef08a; }
    #hud-tl .s { font-size:13px; color:#bae6fd; }
    #score-box { position:fixed; top:14px; right:18px; background:rgba(15,23,42,0.88); border:2px solid rgba(251,191,36,0.85); border-radius:12px; padding:10px 18px; font-size:18px; font-weight:800; color:#fde047; }
    #hint-box { position:fixed; bottom:14px; left:180px; right:180px; text-align:center; background:rgba(15,23,42,0.86); border-radius:10px; padding:9px 16px; font-size:15px; color:#e2e8f0; }
  </style>
</head>
<body>
  <canvas id="game-canvas" width="1280" height="720"></canvas>
  <div id="hud-tl" data-hud="true"><div class="t">${title}</div><div class="s" id="sub-box">Push all wooden crates onto green pads!</div></div>
  <div id="score-box" data-hud="true">Level 1 · Moves: 0</div>
  <div id="hint-box" data-hud="true">WASD / Arrows: Move &amp; Push Crates · Z: Undo · R: Reset Level</div>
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
  const W = 1280, H = 720, TILE = 68;

  let lvlIdx = 0, grid = [], player = { r: 1, c: 1 }, boxes = [], targets = [], history = [], moves = 0, allDone = false;

  function loadLevel(idx) {
    lvlIdx = idx;
    grid = CFG.levels[idx];
    boxes = []; targets = []; history = []; moves = 0;
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        const ch = grid[r][c];
        if (ch === 'P') player = { r, c };
        if (ch === 'B') boxes.push({ r, c });
        if (ch === 'T') targets.push({ r, c });
      }
    }
    updateHud();
  }

  function updateHud() {
    scoreBox.textContent = 'Level ' + (lvlIdx + 1) + '/' + CFG.levels.length + ' · Moves: ' + moves;
    subBox.textContent = allDone ? 'ALL PUZZLES SOLVED! Press R to Replay' : 'Push all wooden crates onto green pads!';
  }

  function tryMove(dr, dc) {
    if (allDone) return;
    WS_SFX.unlock();
    const nr = player.r + dr, nc = player.c + dc;
    if (grid[nr][nc] === '#') return;
    const bIdx = boxes.findIndex((b) => b.r === nr && b.c === nc);
    if (bIdx >= 0) {
      const br = nr + dr, bc = nc + dc;
      if (grid[br][bc] === '#' || boxes.some((b) => b.r === br && b.c === bc)) return;
      history.push({ p: { ...player }, boxes: boxes.map((b) => ({ ...b })) });
      boxes[bIdx].r = br; boxes[bIdx].c = bc;
      WS_SFX.play('putt');
    } else {
      history.push({ p: { ...player }, boxes: boxes.map((b) => ({ ...b })) });
      WS_SFX.play('bank');
    }
    player.r = nr; player.c = nc; moves++;
    const solved = targets.every((t) => boxes.some((b) => b.r === t.r && b.c === t.c));
    if (solved) {
      WS_SFX.play('victory');
      if (lvlIdx + 1 < CFG.levels.length) loadLevel(lvlIdx + 1);
      else { allDone = true; updateHud(); }
    } else {
      updateHud();
    }
  }

  window.addEventListener('keydown', (e) => {
    if (e.code === 'ArrowUp' || e.code === 'KeyW') tryMove(-1, 0);
    if (e.code === 'ArrowDown' || e.code === 'KeyS') tryMove(1, 0);
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') tryMove(0, -1);
    if (e.code === 'ArrowRight' || e.code === 'KeyD') tryMove(0, 1);
    if (e.code === 'KeyZ' && history.length > 0) {
      const prev = history.pop();
      player = prev.p; boxes = prev.boxes; moves = Math.max(0, moves - 1); updateHud();
    }
    if (e.code === 'KeyR') { allDone = false; loadLevel(allDone ? 0 : lvlIdx); }
  });

  function draw() {
    const t = CFG.theme;
    ctx.fillStyle = t.bg || '#0f172a';
    ctx.fillRect(0, 0, W, H);
    const ox = Math.floor((W - grid[0].length * TILE) * 0.5);
    const oy = Math.floor((H - grid.length * TILE) * 0.5) + 12;

    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        const x = ox + c * TILE, y = oy + r * TILE;
        ctx.fillStyle = grid[r][c] === '#' ? (t.wall || '#475569') : (t.floor || '#1e293b');
        ctx.fillRect(x, y, TILE - 2, TILE - 2);
      }
    }
    for (const tg of targets) {
      ctx.fillStyle = '#22c55e';
      ctx.beginPath(); ctx.arc(ox + tg.c * TILE + TILE*0.5, oy + tg.r * TILE + TILE*0.5, 16, 0, Math.PI * 2); ctx.fill();
    }
    for (const b of boxes) {
      const onT = targets.some((tg) => tg.r === b.r && tg.c === b.c);
      ctx.fillStyle = onT ? '#facc15' : '#b45309';
      ctx.beginPath(); ctx.roundRect(ox + b.c * TILE + 8, oy + b.r * TILE + 8, TILE - 18, TILE - 18, 8); ctx.fill();
      ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 3; ctx.stroke();
    }
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.arc(ox + player.c * TILE + TILE*0.5, oy + player.r * TILE + TILE*0.5, 22, 0, Math.PI * 2); ctx.fill();
  }

  function loop() { draw(); requestAnimationFrame(loop); }
  loadLevel(0);
  requestAnimationFrame(loop);
})();`;

  return { html, js };
}

export function buildSokobanGodot(recipe) {
  const title = String(recipe.title).replace(/"/g, "'");
  const mainGd = `extends Node3D
## Wishsmith Arcade — 3D Sokoban Puzzle (Godot 4.4.1, Grounded y=0, Procedural Audio)

var player: CharacterBody3D
var crate: MeshInstance3D
var sfx: Node
var hud_label: Label
var moves := 0

func _ready() -> void:
	_setup_env()
	_build_room()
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
	sun.rotation_degrees = Vector3(-50, 30, 0)
	sun.light_energy = 1.25
	add_child(sun)

	var cam := Camera3D.new()
	cam.position = Vector3(0.0, 10.5, 9.5)
	cam.current = true
	add_child(cam)
	cam.look_at(Vector3.ZERO)

func _build_room() -> void:
	var floor_b := StaticBody3D.new()
	floor_b.position = Vector3(0, -0.35, 0)
	var fmi := MeshInstance3D.new()
	var fbm := BoxMesh.new()
	fbm.size = Vector3(12.0, 0.7, 10.0)
	var fmat := StandardMaterial3D.new()
	fmat.albedo_color = Color("#1e293b")
	fbm.material = fmat
	fmi.mesh = fbm
	floor_b.add_child(fmi)
	var fcs := CollisionShape3D.new()
	var fsh := BoxShape3D.new()
	fsh.size = Vector3(12.0, 0.7, 10.0)
	fcs.shape = fsh
	floor_b.add_child(fcs)
	add_child(floor_b)

	crate = MeshInstance3D.new()
	var cbm := BoxMesh.new()
	cbm.size = Vector3(1.1, 1.1, 1.1)
	var cmat := StandardMaterial3D.new()
	cmat.albedo_color = Color("#b45309")
	cbm.material = cmat
	crate.mesh = cbm
	crate.position = Vector3(1.5, 0.55, 0.0)
	add_child(crate)

	player = CharacterBody3D.new()
	player.position = Vector3(-1.5, 0.55, 0.0)
	var pmi := MeshInstance3D.new()
	var cap := CapsuleMesh.new()
	cap.radius = 0.36
	cap.height = 1.1
	var pmat := StandardMaterial3D.new()
	pmat.albedo_color = Color("#38bdf8")
	cap.material = pmat
	pmi.mesh = cap
	player.add_child(pmi)
	var pcs := CollisionShape3D.new()
	var psh := CapsuleShape3D.new()
	psh.radius = 0.36
	psh.height = 1.1
	pcs.shape = psh
	player.add_child(pcs)
	add_child(player)

func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_label = Label.new()
	hud_label.position = Vector2(20, 16)
	hud_label.text = "${title} — Moves: 0 | WASD: Push Crate"
	cl.add_child(hud_label)

func _physics_process(delta: float) -> void:
	player.velocity.x = Input.get_axis("move_left", "move_right") * 5.0
	player.velocity.z = Input.get_axis("move_forward", "move_back") * 5.0
	if not player.is_on_floor():
		player.velocity.y -= 20.0 * delta
	player.move_and_slide()
	if player.position.distance_to(crate.position) < 1.15:
		var push := (crate.position - player.position).normalized()
		crate.position.x = clampf(crate.position.x + push.x * delta * 4.0, -4.5, 4.5)
		crate.position.z = clampf(crate.position.z + push.z * delta * 4.0, -3.5, 3.5)
		moves += 1
		if sfx: sfx.play_sfx("putt")
`;
  return { mainGd };
}
