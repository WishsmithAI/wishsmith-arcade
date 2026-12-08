// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
/**
 * Wishsmith Arcade — Wave 5 Genre Kit 19: snake_garden
 * Features: Cozy garden snake eating ripe berries, growing tail, smooth wraparound borders, ZzFX + Godot 4.4.1.
 */
import { ZZFX_INLINE_SNIPPET } from '../scripts/zzfx.js';

export function buildSnakePassport(recipe) {
  return {
    schema: 'wishsmith.passport_hook/1',
    game_id: recipe.id,
    genre: 'snake_garden',
    mode: 'dual_loop_realtime',
    ws_port_default: 47812,
    telemetry_hz: 2,
    reflex_hz: 30,
    allowed_actions: ['turn_up', 'turn_down', 'turn_left', 'turn_right'],
    rollback_supported: false,
  };
}

export function buildSnakeWeb(recipe) {
  const title = recipe.title;
  const dataJson = JSON.stringify({ id: recipe.id, title, theme: recipe.theme || {} });

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="wishsmith-kid-safe" content="true" />
  <title>${title} — Wishsmith Snake Garden</title>
  <style>
    * { box-sizing:border-box; margin:0; padding:0; }
    html, body { width:100%; height:100%; overflow:hidden; background:#064e3b; font-family:system-ui,-apple-system,Segoe UI,sans-serif; color:#f8fafc; }
    canvas { display:block; width:1280px; height:720px; }
    #hud-tl { position:fixed; top:14px; left:18px; background:rgba(15,23,42,0.88); border:2px solid rgba(74,222,128,0.8); border-radius:12px; padding:8px 16px; }
    #hud-tl .t { font-size:19px; font-weight:800; color:#fef08a; }
    #hud-tl .s { font-size:13px; color:#bbf7d0; }
    #score-box { position:fixed; top:14px; right:18px; background:rgba(15,23,42,0.88); border:2px solid rgba(251,191,36,0.85); border-radius:12px; padding:10px 18px; font-size:18px; font-weight:800; color:#fde047; }
    #hint-box { position:fixed; bottom:14px; left:180px; right:180px; text-align:center; background:rgba(15,23,42,0.86); border-radius:10px; padding:9px 16px; font-size:15px; color:#e2e8f0; }
  </style>
</head>
<body>
  <canvas id="game-canvas" width="1280" height="720"></canvas>
  <div id="hud-tl" data-hud="true"><div class="t">${title}</div><div class="s" id="sub-box">Eat juicy garden berries to grow!</div></div>
  <div id="score-box" data-hud="true">Berries: 0 · Length: 4</div>
  <div id="hint-box" data-hud="true">WASD / Arrows: Steer Garden Caterpillar · R: Restart</div>
  <script src="./game.js"></script>
</body>
</html>`;

  const js = `(() => {
  ${ZZFX_INLINE_SNIPPET}
  const CFG = ${dataJson};
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const scoreBox = document.getElementById('score-box');
  const W = 1280, H = 720, TILE = 32, COLS = 30, ROWS = 16;
  const OX = Math.floor((W - COLS * TILE) * 0.5), OY = Math.floor((H - ROWS * TILE) * 0.5) + 14;

  let snake, dir, nextDir, berry, score, tickT;

  function placeBerry() {
    berry = { x: Math.floor(Math.random() * COLS), y: Math.floor(Math.random() * ROWS) };
  }

  function reset() {
    snake = [{ x: 12, y: 8 }, { x: 11, y: 8 }, { x: 10, y: 8 }, { x: 9, y: 8 }];
    dir = { x: 1, y: 0 };
    nextDir = { x: 1, y: 0 };
    score = 0;
    tickT = 0;
    placeBerry();
    scoreBox.textContent = 'Berries: 0 · Length: 4';
  }

  window.addEventListener('keydown', (e) => {
    WS_SFX.unlock();
    if ((e.code === 'ArrowUp' || e.code === 'KeyW') && dir.y === 0) nextDir = { x: 0, y: -1 };
    if ((e.code === 'ArrowDown' || e.code === 'KeyS') && dir.y === 0) nextDir = { x: 0, y: 1 };
    if ((e.code === 'ArrowLeft' || e.code === 'KeyA') && dir.x === 0) nextDir = { x: -1, y: 0 };
    if ((e.code === 'ArrowRight' || e.code === 'KeyD') && dir.x === 0) nextDir = { x: 1, y: 0 };
    if (e.code === 'KeyR') reset();
  });

  function step(dt) {
    tickT += dt;
    if (tickT < 0.11) return;
    tickT = 0;
    dir = nextDir;
    const head = { x: (snake[0].x + dir.x + COLS) % COLS, y: (snake[0].y + dir.y + ROWS) % ROWS };
    if (snake.some((s) => s.x === head.x && s.y === head.y)) { WS_SFX.play('fail'); reset(); return; }
    snake.unshift(head);
    if (head.x === berry.x && head.y === berry.y) {
      score++;
      WS_SFX.play('coin', 1 + Math.min(6, score) * 0.05);
      placeBerry();
      scoreBox.textContent = 'Berries: ' + score + ' · Length: ' + snake.length;
    } else {
      snake.pop();
    }
  }

  function draw() {
    ctx.fillStyle = CFG.theme.bg || '#064e3b';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = CFG.theme.garden || '#14532d';
    ctx.fillRect(OX, OY, COLS * TILE, ROWS * TILE);
    ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 3;
    ctx.strokeRect(OX, OY, COLS * TILE, ROWS * TILE);

    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.arc(OX + berry.x * TILE + TILE*0.5, OY + berry.y * TILE + TILE*0.5, 11, 0, Math.PI * 2); ctx.fill();

    snake.forEach((s, i) => {
      ctx.fillStyle = i === 0 ? '#fde047' : (CFG.theme.snake || '#4ade80');
      ctx.beginPath(); ctx.roundRect(OX + s.x * TILE + 2, OY + s.y * TILE + 2, TILE - 4, TILE - 4, 8); ctx.fill();
    });
  }

  let last = performance.now();
  function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; step(dt); draw(); requestAnimationFrame(loop); }
  reset();
  requestAnimationFrame(loop);
})();`;

  return { html, js };
}

export function buildSnakeGodot(recipe) {
  const title = String(recipe.title).replace(/"/g, "'");
  const mainGd = `extends Node3D
## Wishsmith Arcade — 3D Snake Garden (Godot 4.4.1, Grounded y=0, Procedural Audio)

var head: CharacterBody3D
var berry: MeshInstance3D
var sfx: Node
var hud_label: Label
var score := 0

func _ready() -> void:
	_setup_env()
	_build_garden()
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
	cam.position = Vector3(0.0, 12.0, 10.5)
	cam.current = true
	add_child(cam)
	cam.look_at(Vector3.ZERO)

func _build_garden() -> void:
	var b := StaticBody3D.new()
	b.position = Vector3(0, -0.35, 0)
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(16.0, 0.7, 12.0)
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#14532d")
	bm.material = mat
	mi.mesh = bm
	b.add_child(mi)
	var cs := CollisionShape3D.new()
	var sh := BoxShape3D.new()
	sh.size = Vector3(16.0, 0.7, 12.0)
	cs.shape = sh
	b.add_child(cs)
	add_child(b)

	head = CharacterBody3D.new()
	head.position = Vector3(0.0, 0.45, 0.0)
	var hmi := MeshInstance3D.new()
	var hbm := BoxMesh.new()
	hbm.size = Vector3(0.9, 0.9, 0.9)
	var hmat := StandardMaterial3D.new()
	hmat.albedo_color = Color("#fde047")
	hbm.material = hmat
	hmi.mesh = hbm
	head.add_child(hmi)
	var hcs := CollisionShape3D.new()
	var hsh := BoxShape3D.new()
	hsh.size = Vector3(0.9, 0.9, 0.9)
	hcs.shape = hsh
	head.add_child(hcs)
	add_child(head)

	berry = MeshInstance3D.new()
	var sm := SphereMesh.new()
	sm.radius = 0.36
	sm.height = 0.72
	var bmat := StandardMaterial3D.new()
	bmat.albedo_color = Color("#ef4444")
	sm.material = bmat
	berry.mesh = sm
	berry.position = Vector3(3.5, 0.36, -2.0)
	add_child(berry)

func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_label = Label.new()
	hud_label.position = Vector2(20, 16)
	hud_label.text = "${title} — Berries: 0 | WASD: Steer"
	cl.add_child(hud_label)

func _physics_process(delta: float) -> void:
	head.velocity.x = Input.get_axis("move_left", "move_right") * 6.5
	head.velocity.z = Input.get_axis("move_forward", "move_back") * 6.5
	if not head.is_on_floor():
		head.velocity.y -= 20.0 * delta
	head.move_and_slide()
	if head.position.distance_to(berry.position) < 1.1:
		score += 1
		berry.position = Vector3(randf_range(-6.0, 6.0), 0.36, randf_range(-4.0, 4.0))
		if sfx: sfx.play_sfx("coin")
		hud_label.text = "${title} — Berries: %d" % score
`;
  return { mainGd };
}
