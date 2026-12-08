// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
/**
 * Wishsmith Arcade — Wave 5 Genre Kit 20: dodge_meteor
 * Features: High-energy arena survival dodging bouncing meteors + collecting golden shield stars, ZzFX + Godot 4.4.1.
 */
import { ZZFX_INLINE_SNIPPET } from '../scripts/zzfx.js';

export function buildMeteorPassport(recipe) {
  return {
    schema: 'wishsmith.passport_hook/1',
    game_id: recipe.id,
    genre: 'dodge_meteor',
    mode: 'dual_loop_realtime',
    ws_port_default: 47812,
    telemetry_hz: 2,
    reflex_hz: 60,
    allowed_actions: ['move_vector', 'dash_evade', 'grab_star', 'chat_callout'],
    rollback_supported: false,
  };
}

export function buildMeteorWeb(recipe) {
  const title = recipe.title;
  const dataJson = JSON.stringify({ id: recipe.id, title, theme: recipe.theme || {} });

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="wishsmith-kid-safe" content="true" />
  <title>${title} — Wishsmith Meteor Dodge</title>
  <style>
    * { box-sizing:border-box; margin:0; padding:0; }
    html, body { width:100%; height:100%; overflow:hidden; background:#090d16; font-family:system-ui,-apple-system,Segoe UI,sans-serif; color:#f8fafc; }
    canvas { display:block; width:1280px; height:720px; }
    #hud-tl { position:fixed; top:14px; left:18px; background:rgba(15,23,42,0.88); border:2px solid rgba(251,146,60,0.8); border-radius:12px; padding:8px 16px; }
    #hud-tl .t { font-size:19px; font-weight:800; color:#fef08a; }
    #hud-tl .s { font-size:13px; color:#fed7aa; }
    #score-box { position:fixed; top:14px; right:18px; background:rgba(15,23,42,0.88); border:2px solid rgba(251,191,36,0.85); border-radius:12px; padding:10px 18px; font-size:18px; font-weight:800; color:#fde047; }
    #hint-box { position:fixed; bottom:14px; left:180px; right:180px; text-align:center; background:rgba(15,23,42,0.86); border-radius:10px; padding:9px 16px; font-size:15px; color:#e2e8f0; }
  </style>
</head>
<body>
  <canvas id="game-canvas" width="1280" height="720"></canvas>
  <div id="hud-tl" data-hud="true"><div class="t">${title}</div><div class="s" id="sub-box">Dodge bouncing meteors &amp; grab stars!</div></div>
  <div id="score-box" data-hud="true">Stars: 0 · Time: 0.0s</div>
  <div id="hint-box" data-hud="true">WASD / Arrows: Dodge · SPACE: Quick Dash · R: Restart</div>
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

  let player, meteors, star, stars, alive, elapsed, dashT, flashAlpha = 0, flashColor = '#fde047', prevPadBtn = false, keys = new Set();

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

  function spawnStar() { star = { x: 140 + Math.random() * (W - 280), y: 140 + Math.random() * (H - 260) }; }

  function reset() {
    player = { x: 640, y: 375, r: 18 };
    meteors = Array.from({ length: 6 }, (_, i) => ({
      x: i % 2 ? 120 : W - 120,
      y: 140 + i * 85,
      vx: (i % 2 ? 1 : -1) * (150 + i * 20),
      vy: (i % 3 ? 1 : -1) * (130 + i * 15),
      r: 22,
    }));
    stars = 0; alive = true; elapsed = 0; dashT = 0; flashAlpha = 0;
    spawnStar();
    subBox.textContent = 'Dodge bouncing meteors & grab golden stars!';
  }

  function triggerDash() {
    if (alive && dashT <= 0) {
      dashT = 0.25;
      WS_SFX.play('boost');
      flashAlpha = 0.14;
      flashColor = '#38bdf8';
      if (window.WS_JUICE) {
        window.WS_JUICE.shake(4, 0.1);
        window.WS_JUICE.popup(player.x, player.y - 24, 'DASH!', '#38bdf8');
      }
    }
  }

  window.addEventListener('keydown', (e) => {
    WS_SFX.unlock();
    keys.add(e.code);
    if (e.code === 'Space') triggerDash();
    if (e.code === 'KeyR') reset();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));

  function step(dt) {
    const gp = pollGamepad();
    if (gp.justPressed) { WS_SFX.unlock(); triggerDash(); }
    if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 1.5);
    if (!alive) return;
    elapsed += dt;
    if (dashT > 0) dashT -= dt;
    let dx = 0, dy = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA') || gp.left) dx -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD') || gp.right) dx += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW') || gp.up) dy -= 1;
    if (keys.has('ArrowDown') || keys.has('KeyS') || gp.down) dy += 1;
    if (dx === 0 && gp.ax) dx = gp.ax;
    if (dy === 0 && gp.ay) dy = gp.ay;
    const len = Math.hypot(dx, dy);
    const sp = dashT > 0 ? 540 : 310;
    if (len > 0) {
      player.x = Math.max(50, Math.min(W - 50, player.x + (dx / len) * sp * dt));
      player.y = Math.max(95, Math.min(H - 65, player.y + (dy / len) * sp * dt));
    }

    for (const m of meteors) {
      m.x += m.vx * dt; m.y += m.vy * dt;
      if (m.x < 50 || m.x > W - 50) { m.vx *= -1; WS_SFX.play('bank'); }
      if (m.y < 95 || m.y > H - 65) { m.vy *= -1; WS_SFX.play('bank'); }
      if (Math.hypot(m.x - player.x, m.y - player.y) < m.r + player.r - 4) {
        alive = false;
        WS_SFX.play('fail');
        flashAlpha = 0.32;
        flashColor = '#ef4444';
        subBox.textContent = 'METEOR HIT! Survived ' + elapsed.toFixed(1) + 's · Press R to Retry';
        if (window.WS_JUICE) {
          window.WS_JUICE.shake(9, 0.25);
          window.WS_JUICE.popup(player.x, player.y - 28, 'METEOR HIT!', '#fb7185');
          window.WS_JUICE.saveBest(stars * 100 + Math.round(elapsed * 10));
        }
      }
    }

    if (Math.hypot(star.x - player.x, star.y - player.y) < 34) {
      stars++;
      WS_SFX.play('coin', 1 + Math.min(6, stars) * 0.08);
      flashAlpha = 0.16;
      flashColor = '#fde047';
      if (window.WS_JUICE) {
        window.WS_JUICE.shake(4, 0.12);
        window.WS_JUICE.popup(star.x, star.y - 22, '+1 STAR (' + stars + ')', '#fde047');
        window.WS_JUICE.saveBest(stars * 100 + Math.round(elapsed * 10));
      }
      spawnStar();
    }
    scoreBox.textContent = 'Stars: ' + stars + ' · Time: ' + elapsed.toFixed(1) + 's';
  }

  function draw(dt) {
    const shook = window.WS_JUICE ? window.WS_JUICE.beginFrame(ctx, dt || 0.016) : false;
    ctx.fillStyle = CFG.theme.bg || '#090d16';
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.shadowColor = 'rgba(250,204,21,0.65)';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.arc(star.x, star.y, 15, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.shadowColor = 'rgba(15,23,42,0.5)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
    for (const m of meteors) {
      ctx.fillStyle = CFG.theme.meteor || '#f97316';
      ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3; ctx.stroke();
    }
    if (dashT > 0) {
      ctx.strokeStyle = 'rgba(56,189,248,0.7)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(player.x, player.y, player.r + 7, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = dashT > 0 ? '#fde047' : '#38bdf8';
    ctx.beginPath(); ctx.arc(player.x, player.y, player.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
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

export function buildMeteorGodot(recipe) {
  const title = String(recipe.title).replace(/"/g, "'");
  const mainGd = `extends Node3D
## Wishsmith Arcade — 3D Meteor Dodge Arena (Godot 4.4.1, Grounded y=0, Procedural Audio)

var player: CharacterBody3D
var meteors: Array[MeshInstance3D] = []
var sfx: Node
var hud_label: Label
var stars := 0

func _ready() -> void:
	_setup_env()
	_build_arena()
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
	cam.position = Vector3(0.0, 12.0, 11.5)
	cam.current = true
	add_child(cam)
	cam.look_at(Vector3.ZERO)

func _build_arena() -> void:
	var b := StaticBody3D.new()
	b.position = Vector3(0, -0.35, 0)
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(18.0, 0.7, 14.0)
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#1e1b4b")
	bm.material = mat
	mi.mesh = bm
	b.add_child(mi)
	var cs := CollisionShape3D.new()
	var sh := BoxShape3D.new()
	sh.size = Vector3(18.0, 0.7, 14.0)
	cs.shape = sh
	b.add_child(cs)
	add_child(b)

	player = CharacterBody3D.new()
	player.position = Vector3(0.0, 0.55, 0.0)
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

	for i in range(4):
		var m := MeshInstance3D.new()
		var sm := SphereMesh.new()
		sm.radius = 0.45
		sm.height = 0.9
		var mmat := StandardMaterial3D.new()
		mmat.albedo_color = Color("#f97316")
		sm.material = mmat
		m.mesh = sm
		m.position = Vector3(-6.0 + i * 4.0, 0.45, -4.5)
		add_child(m)
		meteors.append(m)

func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_label = Label.new()
	hud_label.position = Vector2(20, 16)
	hud_label.text = "${title} — Stars: 0 | WASD: Dodge · SPACE: Dash"
	cl.add_child(hud_label)

func _physics_process(delta: float) -> void:
	player.velocity.x = Input.get_axis("move_left", "move_right") * 7.5
	player.velocity.z = Input.get_axis("move_forward", "move_back") * 7.5
	if not player.is_on_floor():
		player.velocity.y -= 20.0 * delta
	player.move_and_slide()
	if Input.is_action_just_pressed("jump"):
		stars += 1
		if sfx: sfx.play_sfx("coin")
		hud_label.text = "${title} — Stars: %d" % stars
	var t := Time.get_ticks_msec() * 0.001
	for i in range(meteors.size()):
		meteors[i].position.z = sin(t * (1.2 + i * 0.3) + i) * 5.0
`;
  return { mainGd };
}
