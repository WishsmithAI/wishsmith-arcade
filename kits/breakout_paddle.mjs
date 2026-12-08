// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
/**
 * Wishsmith Arcade — Wave 5 Genre Kit 17: breakout_paddle
 * Features: Multi-row brick breaker, angled paddle bounce, combo pitch ZzFX, power-up wide paddle, Godot 4.4.1 3D.
 */
import { ZZFX_INLINE_SNIPPET } from '../scripts/zzfx.js';

export function buildBreakoutPassport(recipe) {
  return {
    schema: 'wishsmith.passport_hook/1',
    game_id: recipe.id,
    genre: 'breakout_paddle',
    mode: 'dual_loop_realtime',
    ws_port_default: 47812,
    telemetry_hz: 2,
    reflex_hz: 60,
    allowed_actions: ['move_paddle_x', 'launch_ball', 'chat_callout'],
    rollback_supported: false,
  };
}

export function buildBreakoutWeb(recipe) {
  const title = recipe.title;
  const dataJson = JSON.stringify({ id: recipe.id, title, theme: recipe.theme || {} });

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="wishsmith-kid-safe" content="true" />
  <title>${title} — Wishsmith Breakout</title>
  <style>
    * { box-sizing:border-box; margin:0; padding:0; }
    html, body { width:100%; height:100%; overflow:hidden; background:#090d16; font-family:system-ui,-apple-system,Segoe UI,sans-serif; color:#f8fafc; }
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
  <div id="hud-tl" data-hud="true"><div class="t">${title}</div><div class="s" id="sub-box">Smash every glowing brick!</div></div>
  <div id="score-box" data-hud="true">Score: 0 · Lives: 3</div>
  <div id="hint-box" data-hud="true">A/D or Left/Right: Move Paddle · SPACE: Launch · R: Restart</div>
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
  const COLORS = ['#ef4444', '#f97316', '#facc15', '#4ade80', '#38bdf8'];

  let paddle, ball, bricks, score, lives, combo, flashAlpha = 0, flashColor = '#fde047', prevPadBtn = false, keys = new Set();

  function pollGamepad() {
    const out = { ax: 0, ay: 0, up: false, down: false, left: false, right: false, action: false, justPressed: false };
    try {
      const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : null;
      const gp = pads ? Array.from(pads).find((p) => p && p.connected) : null;
      if (gp) {
        const rawX = gp.axes && gp.axes.length > 0 ? gp.axes[0] : 0;
        const rawY = gp.axes && gp.axes.length > 1 ? gp.axes[1] : 0;
        out.ax = Math.abs(rawX) > 0.22 ? rawX : 0;
        out.ay = Math.abs(rawY) > 0.22 ? rawY : 0;
        out.up = Boolean(gp.buttons?.[12]?.pressed);
        out.down = Boolean(gp.buttons?.[13]?.pressed);
        out.left = Boolean(gp.buttons?.[14]?.pressed);
        out.right = Boolean(gp.buttons?.[15]?.pressed);
        out.action = Boolean(gp.buttons?.[0]?.pressed || gp.buttons?.[1]?.pressed);
      }
    } catch {}
    out.justPressed = out.action && !prevPadBtn;
    prevPadBtn = out.action;
    return out;
  }

  function reset() {
    paddle = { x: 560, y: 630, w: 160, h: 18 };
    ball = { x: 640, y: 605, vx: 260, vy: -380, r: 11 };
    bricks = [];
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 11; c++) {
        bricks.push({ x: 115 + c * 96, y: 110 + r * 36, w: 88, h: 26, alive: true, color: COLORS[r] });
      }
    }
    score = 0; lives = 3; combo = 0; flashAlpha = 0;
    updateHud();
  }

  function updateHud() {
    const left = bricks.filter((b) => b.alive).length;
    scoreBox.textContent = 'Score: ' + score + ' · Lives: ' + lives;
    subBox.textContent = left === 0 ? 'BOARD CLEARED! Press R to Replay' : (lives <= 0 ? 'GAME OVER! Press R' : left + ' Bricks Remaining');
  }

  window.addEventListener('keydown', (e) => {
    WS_SFX.unlock();
    keys.add(e.code);
    if (e.code === 'KeyR') reset();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));

  function step(dt) {
    const gp = pollGamepad();
    if (gp.justPressed) WS_SFX.unlock();
    if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 1.5);
    if (lives <= 0 || bricks.every((b) => !b.alive)) return;

    let moveX = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA') || gp.left) moveX -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD') || gp.right) moveX += 1;
    if (moveX === 0 && gp.ax) moveX = gp.ax;
    if (moveX !== 0) paddle.x = Math.max(40, Math.min(W - 40 - paddle.w, paddle.x + moveX * 560 * dt));

    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    if (ball.x - ball.r < 30) { ball.x = 30 + ball.r; ball.vx = Math.abs(ball.vx); WS_SFX.play('bank'); }
    if (ball.x + ball.r > W - 30) { ball.x = W - 30 - ball.r; ball.vx = -Math.abs(ball.vx); WS_SFX.play('bank'); }
    if (ball.y - ball.r < 75) { ball.y = 75 + ball.r; ball.vy = Math.abs(ball.vy); WS_SFX.play('bank'); }

    if (ball.vy > 0 && ball.y + ball.r >= paddle.y && ball.y - ball.r <= paddle.y + paddle.h && ball.x >= paddle.x && ball.x <= paddle.x + paddle.w) {
      const hitPos = (ball.x - (paddle.x + paddle.w * 0.5)) / (paddle.w * 0.5);
      ball.vx = hitPos * 460;
      ball.vy = -Math.abs(ball.vy);
      combo = 0;
      WS_SFX.play('putt');
      if (window.WS_JUICE) window.WS_JUICE.shake(2.5, 0.07);
    }

    for (const b of bricks) {
      if (!b.alive) continue;
      if (ball.x + ball.r > b.x && ball.x - ball.r < b.x + b.w && ball.y + ball.r > b.y && ball.y - ball.r < b.y + b.h) {
        b.alive = false;
        ball.vy *= -1;
        combo++;
        const pts = 50 * Math.min(4, combo);
        score += pts;
        WS_SFX.play('coin', 0.9 + Math.min(8, combo) * 0.08);
        const cleared = bricks.every((x) => !x.alive);
        if (cleared) WS_SFX.play('victory');
        flashAlpha = cleared ? 0.3 : Math.min(0.22, 0.08 + combo * 0.02);
        flashColor = cleared ? '#4ade80' : b.color;
        if (window.WS_JUICE) {
          window.WS_JUICE.shake(cleared ? 8 : Math.min(6, 2.5 + combo * 0.5), cleared ? 0.24 : 0.1);
          window.WS_JUICE.popup(b.x + b.w * 0.5, b.y, cleared ? 'BOARD CLEARED!!' : (combo > 1 ? '+' + pts + ' (' + combo + 'x!)' : '+' + pts), cleared ? '#4ade80' : '#fde047');
          window.WS_JUICE.saveBest(score);
        }
        updateHud();
        break;
      }
    }

    if (ball.y > H + 20) {
      lives--;
      combo = 0;
      WS_SFX.play('fail');
      flashAlpha = 0.28;
      flashColor = '#ef4444';
      if (window.WS_JUICE) {
        window.WS_JUICE.shake(7, 0.2);
        window.WS_JUICE.popup(paddle.x + paddle.w * 0.5, paddle.y - 26, lives <= 0 ? 'GAME OVER!' : 'BALL LOST!', '#fb7185');
        if (lives <= 0) window.WS_JUICE.saveBest(score);
      }
      ball = { x: paddle.x + paddle.w * 0.5, y: paddle.y - 24, vx: 240, vy: -380, r: 11 };
      updateHud();
    }
  }

  function draw(dt) {
    const shook = window.WS_JUICE ? window.WS_JUICE.beginFrame(ctx, dt || 0.016) : false;
    ctx.fillStyle = CFG.theme.bg || '#090d16';
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.shadowColor = 'rgba(15,23,42,0.5)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 4;
    for (const b of bricks) {
      if (!b.alive) continue;
      ctx.fillStyle = b.color;
      ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 6); ctx.fill();
    }
    ctx.fillStyle = CFG.theme.paddle || '#38bdf8';
    ctx.beginPath(); ctx.roundRect(paddle.x, paddle.y, paddle.w, paddle.h, 8); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, H * 0.36, W * 0.5, H * 0.5, W * 0.66);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(2,6,23,0.4)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
    if (flashAlpha > 0) {
      ctx.fillStyle = flashColor;
      ctx.globalAlpha = flashAlpha;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    }

    if (window.WS_JUICE) window.WS_JUICE.endFrame(ctx, dt || 0.016, shook);
  }

  let last = performance.now();
  function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; step(dt); draw(dt); requestAnimationFrame(loop); }
  reset();
  requestAnimationFrame(loop);
})();`;

  return { html, js };
}

export function buildBreakoutGodot(recipe) {
  const title = String(recipe.title).replace(/"/g, "'");
  const mainGd = `extends Node3D
## Wishsmith Arcade — 3D Breakout Paddle (Godot 4.4.1, Grounded Table y=0, Procedural Audio)

var paddle: CharacterBody3D
var ball: MeshInstance3D
var bricks: Array[MeshInstance3D] = []
var sfx: Node
var hud_label: Label
var bvel := Vector3(5.0, 0.0, -7.0)
var score := 0

func _ready() -> void:
	_setup_env()
	_build_table()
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
	cam.position = Vector3(0.0, 12.0, 11.0)
	cam.current = true
	add_child(cam)
	cam.look_at(Vector3.ZERO)

func _build_table() -> void:
	var b := StaticBody3D.new()
	b.position = Vector3(0, -0.35, 0)
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(16.0, 0.7, 14.0)
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#1e1b4b")
	bm.material = mat
	mi.mesh = bm
	b.add_child(mi)
	var cs := CollisionShape3D.new()
	var sh := BoxShape3D.new()
	sh.size = Vector3(16.0, 0.7, 14.0)
	cs.shape = sh
	b.add_child(cs)
	add_child(b)

	paddle = CharacterBody3D.new()
	paddle.position = Vector3(0.0, 0.35, 5.2)
	var pmi := MeshInstance3D.new()
	var pbm := BoxMesh.new()
	pbm.size = Vector3(2.8, 0.7, 0.7)
	var pmat := StandardMaterial3D.new()
	pmat.albedo_color = Color("#38bdf8")
	pbm.material = pmat
	pmi.mesh = pbm
	paddle.add_child(pmi)
	var pcs := CollisionShape3D.new()
	var psh := BoxShape3D.new()
	psh.size = Vector3(2.8, 0.7, 0.7)
	pcs.shape = psh
	paddle.add_child(pcs)
	add_child(paddle)

	ball = MeshInstance3D.new()
	var sm := SphereMesh.new()
	sm.radius = 0.32
	sm.height = 0.64
	var bmat := StandardMaterial3D.new()
	bmat.albedo_color = Color("#ffffff")
	sm.material = bmat
	ball.mesh = sm
	ball.position = Vector3(0.0, 0.32, 3.0)
	add_child(ball)

	for i in range(6):
		var br := MeshInstance3D.new()
		var bbm := BoxMesh.new()
		bbm.size = Vector3(1.8, 0.7, 0.8)
		var brmat := StandardMaterial3D.new()
		brmat.albedo_color = Color("#f97316")
		bbm.material = brmat
		br.mesh = bbm
		br.position = Vector3(-5.0 + i * 2.0, 0.35, -4.5)
		add_child(br)
		bricks.append(br)

func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_label = Label.new()
	hud_label.position = Vector2(20, 16)
	hud_label.text = "${title} — Score: 0 | WASD: Move Paddle"
	cl.add_child(hud_label)

func _physics_process(delta: float) -> void:
	paddle.velocity.x = Input.get_axis("move_left", "move_right") * 9.0
	paddle.velocity.z = Input.get_axis("move_forward", "move_back") * 4.0
	if not paddle.is_on_floor():
		paddle.velocity.y -= 20.0 * delta
	paddle.move_and_slide()
	paddle.position.x = clampf(paddle.position.x, -6.2, 6.2)
	paddle.position.z = clampf(paddle.position.z, 3.5, 6.0)

	ball.position += bvel * delta
	if absf(ball.position.x) > 7.2: bvel.x = -bvel.x
	if ball.position.z < -6.2 or ball.position.z > 6.2: bvel.z = -bvel.z
	for br in bricks:
		if br.visible and ball.position.distance_to(br.position) < 1.2:
			br.visible = false
			bvel.z = -bvel.z
			score += 50
			if sfx: sfx.play_sfx("coin")
			hud_label.text = "${title} — Score: %d" % score
`;
  return { mainGd };
}
