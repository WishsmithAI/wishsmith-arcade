// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
/**
 * Wishsmith Arcade — Wave 2 Genre Kit 7: physics_bowling
 * Features: Lane aim + spin curve, elastic 10-pin collision cascade, 3 frames, strike/spare ZzFX thunder.
 */
import { ZZFX_INLINE_SNIPPET } from '../scripts/zzfx.js';

export function buildBowlingPassport(recipe) {
  return {
    schema: 'wishsmith.passport_hook/1',
    game_id: recipe.id,
    genre: 'physics_bowling',
    mode: 'turn_based_tactical',
    ws_port_default: 47812,
    telemetry_hz: 2,
    reflex_hz: 30,
    allowed_actions: ['aim_lane_x', 'set_spin', 'roll_ball', 'chat_callout'],
    rollback_supported: false,
  };
}

export function buildBowlingWeb(recipe) {
  const title = recipe.title;
  const dataJson = JSON.stringify({ id: recipe.id, title, theme: recipe.theme || {} });

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="wishsmith-kid-safe" content="true" />
  <title>${title} — Wishsmith Physics Bowling</title>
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
  <div id="hud-tl" data-hud="true"><div class="t">${title}</div><div class="s" id="sub-box">Frame 1 / 3 · Aim &amp; Roll!</div></div>
  <div id="score-box" data-hud="true">Score: 0 · Pins: 10</div>
  <div id="hint-box" data-hud="true">A/D or Left/Right: Aim · Q/E: Spin Curve · SPACE / W: Roll Ball · R: New Game</div>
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

  let ball, pins, frame, score, rolling, settleTimer, spin, keys = new Set();

  function setupPins() {
    pins = [];
    const rows = 4;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c <= r; c++) {
        pins.push({
          x: 640 + (c - r * 0.5) * 40,
          y: 230 - r * 34,
          vx: 0, vy: 0,
          r: 13,
          down: false,
        });
      }
    }
  }

  function resetBall() {
    ball = { x: 640, y: 610, vx: 0, vy: 0, r: 22 };
    rolling = false;
    settleTimer = 0;
  }

  function newGame() {
    frame = 1;
    score = 0;
    spin = 0;
    setupPins();
    resetBall();
    updateHud();
  }

  function updateHud() {
    const up = pins.filter((p) => !p.down).length;
    scoreBox.textContent = 'Score: ' + score + ' · Pins Up: ' + up;
    subBox.textContent = frame > 3 ? 'GAME COMPLETE! Final Score: ' + score + ' · Press R' : 'Frame ' + frame + ' / 3 · Spin: ' + (spin > 0 ? 'Right' : spin < 0 ? 'Left' : 'Straight');
  }

  function roll() {
    if (rolling || frame > 3) return;
    WS_SFX.unlock();
    rolling = true;
    ball.vx = spin * 28;
    ball.vy = -660;
    settleTimer = 2.4;
    WS_SFX.play('putt');
  }

  window.addEventListener('keydown', (e) => {
    WS_SFX.unlock();
    keys.add(e.code);
    if (e.code === 'KeyQ') { spin = Math.max(-3, spin - 1); updateHud(); }
    if (e.code === 'KeyE') { spin = Math.min(3, spin + 1); updateHud(); }
    if (e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') roll();
    if (e.code === 'KeyR') newGame();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));

  function collide(a, b, isBall) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const d = Math.hypot(dx, dy);
    const minD = a.r + b.r;
    if (d < minD && d > 0.001) {
      const nx = dx / d, ny = dy / d;
      const push = (minD - d) * 0.5;
      if (!isBall) { a.x -= nx * push; a.y -= ny * push; }
      b.x += nx * push; b.y += ny * push;
      const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
      const vn = rvx * nx + rvy * ny;
      if (vn < 0) {
        const imp = -1.65 * vn;
        b.vx += nx * imp; b.vy += ny * imp;
        if (!isBall) { a.vx -= nx * imp * 0.4; a.vy -= ny * imp * 0.4; }
        else { a.vx -= nx * imp * 0.14; a.vy -= ny * imp * 0.14; }
        if (!b.down) { b.down = true; score += 10; WS_SFX.play('bump'); updateHud(); }
      }
    }
  }

  function step(dt) {
    if (!rolling && frame <= 3) {
      if (keys.has('ArrowLeft') || keys.has('KeyA')) ball.x = Math.max(460, ball.x - 280 * dt);
      if (keys.has('ArrowRight') || keys.has('KeyD')) ball.x = Math.min(820, ball.x + 280 * dt);
      return;
    }
    if (rolling) {
      ball.vx += spin * 42 * dt;
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      if (ball.x < 455 || ball.x > 825) { ball.vx *= -0.35; ball.x = Math.max(455, Math.min(825, ball.x)); }
      for (const p of pins) collide(ball, p, true);
      for (let i = 0; i < pins.length; i++) {
        for (let j = i + 1; j < pins.length; j++) collide(pins[i], pins[j], false);
      }
      for (const p of pins) {
        p.x += p.vx * dt; p.y += p.vy * dt;
        p.vx *= Math.pow(0.92, dt * 60); p.vy *= Math.pow(0.92, dt * 60);
      }
      settleTimer -= dt;
      if (settleTimer <= 0 || ball.y < 60) {
        const downCount = pins.filter((p) => p.down).length;
        if (downCount === 10) { score += 20; WS_SFX.play('victory'); }
        frame++;
        setupPins();
        resetBall();
        updateHud();
      }
    }
  }

  function draw() {
    const t = CFG.theme;
    ctx.fillStyle = t.bg || '#1e1b4b';
    ctx.fillRect(0, 0, W, H);

    // Gutters & wooden lane
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(425, 80, 430, 590);
    ctx.fillStyle = t.lane || '#d97706';
    ctx.fillRect(445, 80, 390, 590);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    for (let x = 445; x < 835; x += 30) ctx.fillRect(x, 80, 14, 590);

    // Pins
    for (const p of pins) {
      ctx.fillStyle = p.down ? '#94a3b8' : '#ffffff';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 3; ctx.stroke();
    }

    // Aim guide
    if (!rolling && frame <= 3) {
      ctx.strokeStyle = 'rgba(254,240,138,0.7)';
      ctx.setLineDash([8, 8]);
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(ball.x, ball.y); ctx.lineTo(ball.x + spin * 30, 180); ctx.stroke();
      ctx.setLineDash([]);
    }

    // Ball
    ctx.fillStyle = t.ball || '#38bdf8';
    ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(ball.x - 5, ball.y - 6, 3, 0, Math.PI * 2); ctx.arc(ball.x + 5, ball.y - 6, 3, 0, Math.PI * 2); ctx.fill();
  }

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    step(dt);
    draw();
    requestAnimationFrame(loop);
  }
  newGame();
  requestAnimationFrame(loop);
})();`;

  return { html, js };
}

export function buildBowlingGodot(recipe) {
  const title = String(recipe.title).replace(/"/g, "'");
  const mainGd = `extends Node3D
## Wishsmith Arcade — Physics Bowling 3D (Godot 4.4.1, Grounded y=0, Procedural Audio)

var ball: MeshInstance3D
var pins: Array[MeshInstance3D] = []
var sfx: Node
var hud_label: Label
var rolling := false
var ball_vel := Vector3.ZERO
var score := 0

func _ready() -> void:
	_setup_env()
	_build_alley()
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
	sun.rotation_degrees = Vector3(-45, 25, 0)
	sun.light_energy = 1.25
	add_child(sun)

	var cam := Camera3D.new()
	cam.position = Vector3(0.0, 5.2, 11.5)
	cam.current = true
	add_child(cam)
	cam.look_at(Vector3(0.0, 0.4, -3.0))

func _build_alley() -> void:
	var body := StaticBody3D.new()
	body.position = Vector3(0, -0.25, 0)
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(5.0, 0.5, 20.0)
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#d97706")
	bm.material = mat
	mi.mesh = bm
	body.add_child(mi)
	var cs := CollisionShape3D.new()
	var sh := BoxShape3D.new()
	sh.size = Vector3(5.0, 0.5, 20.0)
	cs.shape = sh
	body.add_child(cs)
	add_child(body)

	# 10 pins grounded at y=0 (height 0.9 -> center y=0.45)
	for r in range(4):
		for c in range(r + 1):
			var p := MeshInstance3D.new()
			var cm := CylinderMesh.new()
			cm.top_radius = 0.14
			cm.bottom_radius = 0.18
			cm.height = 0.9
			var pmat := StandardMaterial3D.new()
			pmat.albedo_color = Color("#ffffff")
			cm.material = pmat
			p.mesh = cm
			p.position = Vector3((c - r * 0.5) * 0.72, 0.45, -5.0 - r * 0.65)
			add_child(p)
			pins.append(p)

	ball = MeshInstance3D.new()
	var sm := SphereMesh.new()
	sm.radius = 0.34
	sm.height = 0.68
	var bmat := StandardMaterial3D.new()
	bmat.albedo_color = Color("#38bdf8")
	sm.material = bmat
	ball.mesh = sm
	ball.position = Vector3(0.0, 0.34, 6.5)
	add_child(ball)

func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_label = Label.new()
	hud_label.position = Vector2(20, 16)
	hud_label.text = "${title} — Score: 0 | A/D: Aim · SPACE: Roll"
	cl.add_child(hud_label)

func _physics_process(delta: float) -> void:
	if not rolling:
		ball.position.x = clampf(ball.position.x + Input.get_axis("move_left", "move_right") * 4.0 * delta, -1.9, 1.9)
		if Input.is_action_just_pressed("jump") or Input.is_action_just_pressed("move_forward"):
			rolling = true
			ball_vel = Vector3(0.0, 0.0, -14.0)
			if sfx: sfx.play_sfx("putt")
	else:
		ball.position += ball_vel * delta
		for p in pins:
			if p.visible and Vector2(p.position.x - ball.position.x, p.position.z - ball.position.z).length() < 0.75:
				p.visible = false
				score += 10
				if sfx: sfx.play_sfx("bump")
				hud_label.text = "${title} — Score: %d" % score
		if ball.position.z < -9.0:
			rolling = false
			ball.position = Vector3(0.0, 0.34, 6.5)
`;
  return { mainGd };
}
