// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
/**
 * Wishsmith Arcade — Wave 4 Genre Kit 14: soccer_brawl
 * Features: 2v2 arcade physics soccer, dash-kick impulse, elastic ball bounces, AI teammate & rivals, ZzFX + Godot 4.4.1.
 */
import { ZZFX_INLINE_SNIPPET } from '../scripts/zzfx.js';

export function buildSoccerPassport(recipe) {
  return {
    schema: 'wishsmith.passport_hook/1',
    game_id: recipe.id,
    genre: 'soccer_brawl',
    mode: 'dual_loop_realtime',
    ws_port_default: 47812,
    telemetry_hz: 2,
    reflex_hz: 60,
    allowed_actions: ['move_vector', 'dash_kick', 'defend_goal', 'chat_callout'],
    rollback_supported: false,
  };
}

export function buildSoccerWeb(recipe) {
  const title = recipe.title;
  const dataJson = JSON.stringify({ id: recipe.id, title, theme: recipe.theme || {} });

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="wishsmith-kid-safe" content="true" />
  <title>${title} — Wishsmith Soccer Brawl</title>
  <style>
    * { box-sizing:border-box; margin:0; padding:0; }
    html, body { width:100%; height:100%; overflow:hidden; background:#064e3b; font-family:system-ui,-apple-system,Segoe UI,sans-serif; color:#f8fafc; }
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
  <div id="hud-tl" data-hud="true"><div class="t">${title}</div><div class="s" id="sub-box">Score into the Right Goal!</div></div>
  <div id="score-box" data-hud="true">Blue 0 - 0 Red</div>
  <div id="hint-box" data-hud="true">WASD / Arrows: Sprint · SPACE: Power Kick Dash · R: Reset Match</div>
  <script src="./game.js"></script>
</body>
</html>`;

  const js = `(() => {
  ${ZZFX_INLINE_SNIPPET}
  const CFG = ${dataJson};
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const scoreBox = document.getElementById('score-box');
  const W = 1280, H = 720;

  let ball, players, blue = 0, red = 0, flashAlpha = 0, flashColor = '#fde047', prevPadBtn = false, keys = new Set();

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

  function kickoff() {
    ball = { x: 640, y: 375, vx: 0, vy: 0, r: 15 };
    players = [
      { x: 420, y: 375, vx: 0, vy: 0, team: 'blue', human: true, color: '#38bdf8' },
      { x: 300, y: 260, vx: 0, vy: 0, team: 'blue', human: false, color: '#60a5fa' },
      { x: 860, y: 375, vx: 0, vy: 0, team: 'red', human: false, color: '#ef4444' },
      { x: 960, y: 480, vx: 0, vy: 0, team: 'red', human: false, color: '#fb7185' },
    ];
    scoreBox.textContent = 'Blue ' + blue + ' - ' + red + ' Red';
  }

  function powerKick() {
    const p = players[0];
    const d = Math.hypot(ball.x - p.x, ball.y - p.y);
    if (d < 70) {
      const ang = Math.atan2(ball.y - p.y, ball.x - p.x);
      ball.vx = Math.cos(ang) * 620;
      ball.vy = Math.sin(ang) * 620;
      WS_SFX.play('boost');
      flashAlpha = 0.18;
      flashColor = '#38bdf8';
      if (window.WS_JUICE) {
        window.WS_JUICE.shake(5, 0.14);
        window.WS_JUICE.popup(ball.x, ball.y - 24, 'POWER KICK!', '#38bdf8');
      }
    }
  }

  window.addEventListener('keydown', (e) => {
    WS_SFX.unlock();
    keys.add(e.code);
    if (e.code === 'KeyR') { blue = 0; red = 0; flashAlpha = 0; kickoff(); }
    if (e.code === 'Space') powerKick();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));

  function step(dt) {
    const gp = pollGamepad();
    if (gp.justPressed) { WS_SFX.unlock(); powerKick(); }
    if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 1.4);

    for (const p of players) {
      let ax = 0, ay = 0;
      if (p.human) {
        if (keys.has('ArrowLeft') || keys.has('KeyA') || gp.left) ax -= 1;
        if (keys.has('ArrowRight') || keys.has('KeyD') || gp.right) ax += 1;
        if (keys.has('ArrowUp') || keys.has('KeyW') || gp.up) ay -= 1;
        if (keys.has('ArrowDown') || keys.has('KeyS') || gp.down) ay += 1;
        if (ax === 0 && gp.ax) ax = gp.ax;
        if (ay === 0 && gp.ay) ay = gp.ay;
      } else {
        ax = ball.x - p.x; ay = ball.y - p.y;
      }
      const len = Math.hypot(ax, ay);
      const sp = p.human ? 310 : 185;
      if (p.human ? len > 0.01 : len > 1) { p.x += (ax / len) * sp * dt; p.y += (ay / len) * sp * dt; }
      p.x = Math.max(130, Math.min(1150, p.x));
      p.y = Math.max(135, Math.min(615, p.y));

      const d = Math.hypot(ball.x - p.x, ball.y - p.y);
      if (d < 36 && d > 0.01) {
        const nx = (ball.x - p.x) / d, ny = (ball.y - p.y) / d;
        ball.x = p.x + nx * 36; ball.y = p.y + ny * 36;
        ball.vx = nx * 380; ball.vy = ny * 380;
        WS_SFX.play('putt');
        if (window.WS_JUICE) window.WS_JUICE.shake(2.5, 0.08);
      }
    }

    ball.x += ball.vx * dt; ball.y += ball.vy * dt;
    ball.vx *= Math.pow(0.982, dt * 60); ball.vy *= Math.pow(0.982, dt * 60);

    if (ball.y < 130 || ball.y > 620) { ball.vy *= -0.85; ball.y = Math.max(130, Math.min(620, ball.y)); WS_SFX.play('bank'); }
    if (ball.x < 120) {
      if (ball.y > 295 && ball.y < 455) {
        red++; WS_SFX.play('fail');
        flashAlpha = 0.28; flashColor = '#ef4444';
        if (window.WS_JUICE) {
          window.WS_JUICE.shake(7, 0.22);
          window.WS_JUICE.popup(150, ball.y, 'RED GOAL!', '#fb7185');
        }
        kickoff(); return;
      }
      ball.x = 120; ball.vx = Math.abs(ball.vx) * 0.85;
    }
    if (ball.x > 1160) {
      if (ball.y > 295 && ball.y < 455) {
        blue++; WS_SFX.play('victory');
        flashAlpha = 0.28; flashColor = '#fde047';
        if (window.WS_JUICE) {
          window.WS_JUICE.shake(8, 0.24);
          window.WS_JUICE.popup(1130, ball.y, 'GOAL!!', '#fde047');
          window.WS_JUICE.saveBest(blue);
        }
        kickoff(); return;
      }
      ball.x = 1160; ball.vx = -Math.abs(ball.vx) * 0.85;
    }
  }

  function draw(dt) {
    const shook = window.WS_JUICE ? window.WS_JUICE.beginFrame(ctx, dt || 0.016) : false;
    ctx.fillStyle = CFG.theme.bg || '#15803d';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 4;
    ctx.strokeRect(110, 120, 1060, 510);
    ctx.beginPath(); ctx.moveTo(640, 120); ctx.lineTo(640, 630); ctx.stroke();
    ctx.beginPath(); ctx.arc(640, 375, 72, 0, Math.PI * 2); ctx.stroke();

    // Goals
    ctx.fillStyle = 'rgba(56,189,248,0.3)'; ctx.fillRect(80, 295, 30, 160);
    ctx.fillStyle = 'rgba(239,68,68,0.3)'; ctx.fillRect(1170, 295, 30, 160);

    ctx.save();
    ctx.shadowColor = 'rgba(15,23,42,0.45)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 4;
    for (const p of players) {
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, 20, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = p.human ? '#fef08a' : '#0f172a'; ctx.lineWidth = 3; ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();

    const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, H * 0.36, W * 0.5, H * 0.5, W * 0.66);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(15,23,42,0.32)');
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
  kickoff();
  requestAnimationFrame(loop);
})();`;

  return { html, js };
}

export function buildSoccerGodot(recipe) {
  const title = String(recipe.title).replace(/"/g, "'");
  const mainGd = `extends Node3D
## Wishsmith Arcade — 3D Soccer Brawl (Godot 4.4.1, Grounded y=0, Procedural Audio)

var player: CharacterBody3D
var ball: MeshInstance3D
var sfx: Node
var hud_label: Label
var ball_vel := Vector3.ZERO
var goals := 0

func _ready() -> void:
	_setup_env()
	_build_pitch()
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
	cam.position = Vector3(0.0, 11.5, 13.0)
	cam.current = true
	add_child(cam)
	cam.look_at(Vector3.ZERO)

func _build_pitch() -> void:
	var b := StaticBody3D.new()
	b.position = Vector3(0, -0.35, 0)
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(20.0, 0.7, 13.0)
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#15803d")
	bm.material = mat
	mi.mesh = bm
	b.add_child(mi)
	var cs := CollisionShape3D.new()
	var sh := BoxShape3D.new()
	sh.size = Vector3(20.0, 0.7, 13.0)
	cs.shape = sh
	b.add_child(cs)
	add_child(b)

	player = CharacterBody3D.new()
	player.position = Vector3(-4.0, 0.55, 0.0)
	var pmi := MeshInstance3D.new()
	var cap := CapsuleMesh.new()
	cap.radius = 0.38
	cap.height = 1.1
	var pmat := StandardMaterial3D.new()
	pmat.albedo_color = Color("#38bdf8")
	cap.material = pmat
	pmi.mesh = cap
	player.add_child(pmi)
	var pcs := CollisionShape3D.new()
	var psh := CapsuleShape3D.new()
	psh.radius = 0.38
	psh.height = 1.1
	pcs.shape = psh
	player.add_child(pcs)
	add_child(player)

	ball = MeshInstance3D.new()
	var sm := SphereMesh.new()
	sm.radius = 0.36
	sm.height = 0.72
	var bmat := StandardMaterial3D.new()
	bmat.albedo_color = Color("#ffffff")
	sm.material = bmat
	ball.mesh = sm
	ball.position = Vector3(0.0, 0.36, 0.0)
	add_child(ball)

func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_label = Label.new()
	hud_label.position = Vector2(20, 16)
	hud_label.text = "${title} — Goals: 0 | WASD: Run · SPACE: Kick"
	cl.add_child(hud_label)

func _physics_process(delta: float) -> void:
	player.velocity.x = Input.get_axis("move_left", "move_right") * 7.5
	player.velocity.z = Input.get_axis("move_forward", "move_back") * 7.5
	if not player.is_on_floor():
		player.velocity.y -= 20.0 * delta
	player.move_and_slide()
	if Vector2(ball.position.x - player.position.x, ball.position.z - player.position.z).length() < 1.0:
		var dir := (ball.position - player.position).normalized()
		ball_vel = Vector3(dir.x, 0.0, dir.z) * 11.0
		if sfx: sfx.play_sfx("putt")
	ball.position += ball_vel * delta
	ball_vel *= pow(0.97, delta * 60.0)
	if ball.position.x > 9.0:
		goals += 1
		ball.position = Vector3(0.0, 0.36, 0.0)
		ball_vel = Vector3.ZERO
		if sfx: sfx.play_sfx("victory")
		hud_label.text = "${title} — Goals: %d" % goals
`;
  return { mainGd };
}
