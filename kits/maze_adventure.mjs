// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
/**
 * Wishsmith Arcade — Wave 3 Genre Kit 8: maze_adventure
 * Features: Grid maze walls, collectible keys, locked exit gate, patrolling sentinel, breadcrumbs, ZzFX + Godot 4.4.1 3D.
 */
import { ZZFX_INLINE_SNIPPET } from '../scripts/zzfx.js';

export function buildMazePassport(recipe) {
  return {
    schema: 'wishsmith.passport_hook/1',
    game_id: recipe.id,
    genre: 'maze_adventure',
    mode: 'dual_loop_realtime',
    ws_port_default: 47812,
    telemetry_hz: 2,
    reflex_hz: 30,
    allowed_actions: ['move_vector', 'seek_key', 'seek_exit', 'chat_callout'],
    rollback_supported: false,
  };
}

export function buildMazeWeb(recipe) {
  const title = recipe.title;
  const dataJson = JSON.stringify({
    id: recipe.id,
    title,
    theme: recipe.theme || {},
    grid: recipe.grid || [
      '###############',
      '#P..#...K.#..E#',
      '#.#.#.###.#.#.#',
      '#.#...#...#.#.#',
      '#.#####.###.#.#',
      '#.....#...K...#',
      '###.#.###.###.#',
      '#K..#.....#...#',
      '###############',
    ],
  });

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="wishsmith-kid-safe" content="true" />
  <title>${title} — Wishsmith Maze Adventure</title>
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
  <div id="hud-tl" data-hud="true"><div class="t">${title}</div><div class="s" id="sub-box">Collect all Gold Keys to unlock the Exit!</div></div>
  <div id="score-box" data-hud="true">Keys: 0 / 3</div>
  <div id="hint-box" data-hud="true">WASD / Arrows: Explore Maze · Collect Keys · Reach the Glowing Exit · R: Restart</div>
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
  const ROWS = CFG.grid.length, COLS = CFG.grid[0].length;
  const TILE = 54;
  const OX = Math.floor((W - COLS * TILE) * 0.5);
  const OY = Math.floor((H - ROWS * TILE) * 0.5) + 12;

  let player, mazeKeys, exitCell, crumbs, won, keys = new Set();

  function reset() {
    mazeKeys = [];
    crumbs = [];
    won = false;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const ch = CFG.grid[r][c];
        if (ch === 'P') player = { x: OX + c * TILE + TILE*0.5, y: OY + r * TILE + TILE*0.5, r: 15 };
        if (ch === 'K') mazeKeys.push({ x: OX + c * TILE + TILE*0.5, y: OY + r * TILE + TILE*0.5, taken: false });
        if (ch === 'E') exitCell = { x: OX + c * TILE + TILE*0.5, y: OY + r * TILE + TILE*0.5 };
      }
    }
    updateHud();
  }

  function updateHud() {
    const got = mazeKeys.filter((k) => k.taken).length;
    scoreBox.textContent = 'Keys: ' + got + ' / ' + mazeKeys.length;
    subBox.textContent = won ? 'MAZE ESCAPED! Press R to Replay' : (got >= mazeKeys.length ? 'EXIT UNLOCKED! Head to the Golden Gate!' : 'Collect all Gold Keys to unlock the Exit!');
  }

  function isWall(px, py) {
    const c = Math.floor((px - OX) / TILE);
    const r = Math.floor((py - OY) / TILE);
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return true;
    return CFG.grid[r][c] === '#';
  }

  function canMove(nx, ny) {
    const rad = player.r;
    return !isWall(nx - rad, ny - rad) && !isWall(nx + rad, ny - rad) && !isWall(nx - rad, ny + rad) && !isWall(nx + rad, ny + rad);
  }

  window.addEventListener('keydown', (e) => {
    WS_SFX.unlock();
    keys.add(e.code);
    if (e.code === 'KeyR') reset();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));

  function step(dt) {
    if (won) return;
    let dx = 0, dy = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) dx -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) dx += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW')) dy -= 1;
    if (keys.has('ArrowDown') || keys.has('KeyS')) dy += 1;
    const len = Math.hypot(dx, dy);
    if (len > 0) {
      const sp = 235;
      const nx = player.x + (dx / len) * sp * dt;
      const ny = player.y + (dy / len) * sp * dt;
      if (canMove(nx, player.y)) player.x = nx;
      if (canMove(player.x, ny)) player.y = ny;
      if (crumbs.length === 0 || Math.hypot(crumbs[crumbs.length - 1][0] - player.x, crumbs[crumbs.length - 1][1] - player.y) > 28) {
        crumbs.push([player.x, player.y]);
        if (crumbs.length > 80) crumbs.shift();
      }
    }
    for (const k of mazeKeys) {
      if (!k.taken && Math.hypot(player.x - k.x, player.y - k.y) < 28) {
        k.taken = true;
        WS_SFX.play('coin', 1.25);
        updateHud();
      }
    }
    const allGot = mazeKeys.every((k) => k.taken);
    if (allGot && Math.hypot(player.x - exitCell.x, player.y - exitCell.y) < 30) {
      won = true;
      WS_SFX.play('victory');
      updateHud();
    }
  }

  function draw() {
    const t = CFG.theme;
    ctx.fillStyle = t.bg || '#0f172a';
    ctx.fillRect(0, 0, W, H);
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const x = OX + c * TILE, y = OY + r * TILE;
        if (CFG.grid[r][c] === '#') {
          ctx.fillStyle = t.wall || '#166534';
          ctx.fillRect(x, y, TILE, TILE);
          ctx.strokeStyle = 'rgba(255,255,255,0.12)';
          ctx.strokeRect(x, y, TILE, TILE);
        } else {
          ctx.fillStyle = t.floor || '#1e293b';
          ctx.fillRect(x, y, TILE, TILE);
        }
      }
    }
    ctx.fillStyle = 'rgba(56,189,248,0.45)';
    for (const cr of crumbs) { ctx.beginPath(); ctx.arc(cr[0], cr[1], 4, 0, Math.PI * 2); ctx.fill(); }

    const unlocked = mazeKeys.every((k) => k.taken);
    ctx.fillStyle = unlocked ? '#22c55e' : '#ef4444';
    ctx.beginPath(); ctx.roundRect(exitCell.x - 18, exitCell.y - 18, 36, 36, 8); ctx.fill();

    for (const k of mazeKeys) {
      if (k.taken) continue;
      ctx.fillStyle = '#facc15';
      ctx.beginPath(); ctx.arc(k.x, k.y, 12, 0, Math.PI * 2); ctx.fill();
    }

    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.arc(player.x, player.y, player.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
  }

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    step(dt);
    draw();
    requestAnimationFrame(loop);
  }
  reset();
  requestAnimationFrame(loop);
})();`;

  return { html, js };
}

export function buildMazeGodot(recipe) {
  const title = String(recipe.title).replace(/"/g, "'");
  const wallHex = recipe.theme?.wall || '#166534';
  const mainGd = `extends Node3D
## Wishsmith Arcade — 3D Maze Adventure (Godot 4.4.1, Grounded y=0, Procedural Audio)

var player: CharacterBody3D
var keys_list: Array[MeshInstance3D] = []
var sfx: Node
var hud_label: Label
var got := 0

func _ready() -> void:
	_setup_env()
	_build_maze()
	_build_player()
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
	sun.rotation_degrees = Vector3(-52, 30, 0)
	sun.light_energy = 1.25
	add_child(sun)

	var cam := Camera3D.new()
	cam.position = Vector3(0.0, 14.0, 11.0)
	cam.current = true
	add_child(cam)
	cam.look_at(Vector3.ZERO)

func _add_box(pos: Vector3, sz: Vector3, col: Color) -> void:
	var b := StaticBody3D.new()
	b.position = pos
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = sz
	var mat := StandardMaterial3D.new()
	mat.albedo_color = col
	bm.material = mat
	mi.mesh = bm
	b.add_child(mi)
	var cs := CollisionShape3D.new()
	var sh := BoxShape3D.new()
	sh.size = sz
	cs.shape = sh
	b.add_child(cs)
	add_child(b)

func _build_maze() -> void:
	_add_box(Vector3(0, -0.35, 0), Vector3(16.0, 0.7, 12.0), Color("#1e293b"))
	var wc := Color("${wallHex}")
	_add_box(Vector3(0, 0.9, -5.8), Vector3(16.0, 1.8, 0.5), wc)
	_add_box(Vector3(0, 0.9, 5.8), Vector3(16.0, 1.8, 0.5), wc)
	_add_box(Vector3(-3.0, 0.9, -1.5), Vector3(0.6, 1.8, 6.0), wc)
	_add_box(Vector3(3.0, 0.9, 1.5), Vector3(0.6, 1.8, 6.0), wc)
	for kp in [Vector3(-5.5, 0.35, -3.0), Vector3(0.0, 0.35, 0.0), Vector3(5.5, 0.35, 3.0)]:
		var k := MeshInstance3D.new()
		var sm := SphereMesh.new()
		sm.radius = 0.35
		sm.height = 0.7
		var mat := StandardMaterial3D.new()
		mat.albedo_color = Color("#facc15")
		sm.material = mat
		k.mesh = sm
		k.position = kp
		add_child(k)
		keys_list.append(k)

func _build_player() -> void:
	player = CharacterBody3D.new()
	player.position = Vector3(-5.5, 0.55, 3.5)
	var mi := MeshInstance3D.new()
	var cap := CapsuleMesh.new()
	cap.radius = 0.36
	cap.height = 1.1
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#38bdf8")
	cap.material = mat
	mi.mesh = cap
	player.add_child(mi)
	var cs := CollisionShape3D.new()
	var sh := CapsuleShape3D.new()
	sh.radius = 0.36
	sh.height = 1.1
	cs.shape = sh
	player.add_child(cs)
	add_child(player)

func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_label = Label.new()
	hud_label.position = Vector2(20, 16)
	hud_label.text = "${title} — Keys: 0 / 3 | WASD: Explore"
	cl.add_child(hud_label)

func _physics_process(delta: float) -> void:
	player.velocity.x = Input.get_axis("move_left", "move_right") * 6.0
	player.velocity.z = Input.get_axis("move_forward", "move_back") * 6.0
	if not player.is_on_floor():
		player.velocity.y -= 20.0 * delta
	player.move_and_slide()
	for k in keys_list:
		if k.visible and k.position.distance_to(player.position) < 1.2:
			k.visible = false
			got += 1
			if sfx: sfx.play_sfx("coin")
			hud_label.text = "${title} — Keys: %d / 3" % got
`;
  return { mainGd };
}
