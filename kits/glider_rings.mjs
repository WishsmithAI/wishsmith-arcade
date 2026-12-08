// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
/**
 * Wishsmith Arcade — Wave 4 Genre Kit 15: glider_rings
 * Features: Sky glider banking, golden hoop rings, thermal updrafts, combo pitch chimes, ZzFX + Godot 4.4.1.
 */
import { ZZFX_INLINE_SNIPPET } from '../scripts/zzfx.js';

export function buildGliderPassport(recipe) {
  return {
    schema: 'wishsmith.passport_hook/1',
    game_id: recipe.id,
    genre: 'glider_rings',
    mode: 'dual_loop_realtime',
    ws_port_default: 47812,
    telemetry_hz: 2,
    reflex_hz: 60,
    allowed_actions: ['pitch_up', 'pitch_down', 'boost_glide', 'chat_callout'],
    rollback_supported: false,
  };
}

export function buildGliderWeb(recipe) {
  const title = recipe.title;
  const dataJson = JSON.stringify({ id: recipe.id, title, theme: recipe.theme || {} });

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="wishsmith-kid-safe" content="true" />
  <title>${title} — Wishsmith Glider Rings</title>
  <style>
    * { box-sizing:border-box; margin:0; padding:0; }
    html, body { width:100%; height:100%; overflow:hidden; background:#0284c7; font-family:system-ui,-apple-system,Segoe UI,sans-serif; color:#f8fafc; }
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
  <div id="hud-tl" data-hud="true"><div class="t">${title}</div><div class="s" id="sub-box">Soar through golden sky rings!</div></div>
  <div id="score-box" data-hud="true">Rings: 0 · Combo: 0x</div>
  <div id="hint-box" data-hud="true">W/S or Up/Down: Pitch Altitude · SPACE: Thermal Boost · R: Restart Flight</div>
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

  let glider, rings, clouds, score, combo, boostT, flashAlpha = 0, flashColor = '#fde047', prevPadBtn = false, keys = new Set();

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
    glider = { x: 240, y: 360, vy: 0 };
    rings = Array.from({ length: 5 }, (_, i) => ({ x: 520 + i * 260, y: 180 + Math.random() * 340, hit: false }));
    clouds = Array.from({ length: 8 }, (_, i) => ({ x: i * 190, y: 120 + (i % 4) * 140, r: 35 + (i % 3) * 14 }));
    score = 0; combo = 0; boostT = 0; flashAlpha = 0;
    scoreBox.textContent = 'Rings: 0 · Combo: 0x';
  }

  function triggerBoost() {
    boostT = 0.7;
    WS_SFX.play('boost');
    flashAlpha = 0.16;
    flashColor = '#38bdf8';
    if (window.WS_JUICE) {
      window.WS_JUICE.shake(4, 0.12);
      window.WS_JUICE.popup(glider.x + 20, glider.y - 24, 'THERMAL!', '#bae6fd');
    }
  }

  window.addEventListener('keydown', (e) => {
    WS_SFX.unlock();
    keys.add(e.code);
    if (e.code === 'Space') triggerBoost();
    if (e.code === 'KeyR') reset();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));

  function step(dt) {
    const gp = pollGamepad();
    if (gp.justPressed) { WS_SFX.unlock(); triggerBoost(); }
    if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 1.4);
    if (boostT > 0) boostT -= dt;
    const speed = boostT > 0 ? 460 : 285;
    const pitchUp = keys.has('ArrowUp') || keys.has('KeyW') || gp.up || gp.ay < -0.22;
    const pitchDown = keys.has('ArrowDown') || keys.has('KeyS') || gp.down || gp.ay > 0.22;
    if (pitchUp) glider.vy = Math.max(-310, glider.vy - 920 * dt);
    else if (pitchDown) glider.vy = Math.min(310, glider.vy + 920 * dt);
    else glider.vy *= Math.pow(0.88, dt * 60);
    glider.y = Math.max(95, Math.min(H - 95, glider.y + glider.vy * dt));

    for (const c of clouds) { c.x -= speed * 0.35 * dt; if (c.x < -80) c.x = W + 80; }
    for (const r of rings) {
      r.x -= speed * dt;
      if (!r.hit && Math.abs(r.x - glider.x) < 28 && Math.abs(r.y - glider.y) < 52) {
        r.hit = true;
        score++; combo++;
        WS_SFX.play('coin', 1 + Math.min(6, combo) * 0.08);
        flashAlpha = Math.min(0.26, 0.1 + combo * 0.02);
        flashColor = '#fde047';
        if (window.WS_JUICE) {
          window.WS_JUICE.shake(3 + Math.min(4, combo * 0.6), 0.12);
          window.WS_JUICE.popup(r.x, r.y - 26, combo > 1 ? 'RING ' + combo + 'x!' : '+1 RING', '#fde047');
          window.WS_JUICE.saveBest(score);
        }
        scoreBox.textContent = 'Rings: ' + score + ' · Combo: ' + combo + 'x';
      }
      if (r.x < -60) {
        if (!r.hit) combo = 0;
        r.x = W + 120;
        r.y = 160 + Math.random() * 380;
        r.hit = false;
      }
    }
  }

  function draw(dt) {
    const shook = window.WS_JUICE ? window.WS_JUICE.beginFrame(ctx, dt || 0.016) : false;
    const t = CFG.theme;
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, t.sky_top || '#0284c7');
    grad.addColorStop(1, t.sky_bot || '#bae6fd');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (const c of clouds) { ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2); ctx.fill(); }

    ctx.save();
    ctx.shadowColor = 'rgba(15,23,42,0.35)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
    for (const r of rings) {
      ctx.strokeStyle = r.hit ? '#4ade80' : '#facc15';
      ctx.lineWidth = 8;
      ctx.beginPath(); ctx.ellipse(r.x, r.y, 18, 46, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    ctx.translate(glider.x, glider.y);
    ctx.rotate(glider.vy * 0.0012);
    if (boostT > 0) {
      ctx.strokeStyle = 'rgba(253,224,71,0.75)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(-2, 0, 38, 22, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.shadowColor = 'rgba(15,23,42,0.45)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath(); ctx.moveTo(32, 0); ctx.lineTo(-24, -18); ctx.lineTo(-14, 0); ctx.lineTo(-24, 18); ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-14, -4, 24, 8);
    ctx.restore();

    const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, H * 0.36, W * 0.5, H * 0.5, W * 0.66);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(15,23,42,0.28)');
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

export function buildGliderGodot(recipe) {
  const title = String(recipe.title).replace(/"/g, "'");
  const mainGd = `extends Node3D
## Wishsmith Arcade — 3D Glider Course (Godot 4.4.1, Grounded Runway y=0, Procedural Audio)

var glider: CharacterBody3D
var sfx: Node
var hud_label: Label
var score := 0

func _ready() -> void:
	_setup_env()
	_build_course()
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
	sun.rotation_degrees = Vector3(-40, 30, 0)
	sun.light_energy = 1.25
	add_child(sun)

	var cam := Camera3D.new()
	cam.position = Vector3(0.0, 5.5, 10.5)
	cam.current = true
	add_child(cam)
	cam.look_at(Vector3.ZERO)

func _build_course() -> void:
	var b := StaticBody3D.new()
	b.position = Vector3(0, -0.35, 0)
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(16.0, 0.7, 24.0)
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#38bdf8")
	bm.material = mat
	mi.mesh = bm
	b.add_child(mi)
	var cs := CollisionShape3D.new()
	var sh := BoxShape3D.new()
	sh.size = Vector3(16.0, 0.7, 24.0)
	cs.shape = sh
	b.add_child(cs)
	add_child(b)

	glider = CharacterBody3D.new()
	glider.position = Vector3(0.0, 0.35, 5.0)
	var gmi := MeshInstance3D.new()
	var gbm := BoxMesh.new()
	gbm.size = Vector3(2.2, 0.7, 1.4)
	var gmat := StandardMaterial3D.new()
	gmat.albedo_color = Color("#f8fafc")
	gbm.material = gmat
	gmi.mesh = gbm
	glider.add_child(gmi)
	var gcs := CollisionShape3D.new()
	var gsh := BoxShape3D.new()
	gsh.size = Vector3(2.2, 0.7, 1.4)
	gcs.shape = gsh
	glider.add_child(gcs)
	add_child(glider)

func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_label = Label.new()
	hud_label.position = Vector2(20, 16)
	hud_label.text = "${title} — Rings: 0 | WASD: Bank · SPACE: Thermal Boost"
	cl.add_child(hud_label)

func _physics_process(delta: float) -> void:
	glider.velocity.x = Input.get_axis("move_left", "move_right") * 7.0
	glider.velocity.z = Input.get_axis("move_forward", "move_back") * 6.0
	if not glider.is_on_floor():
		glider.velocity.y -= 18.0 * delta
	glider.move_and_slide()
	if Input.is_action_just_pressed("jump"):
		score += 1
		if sfx: sfx.play_sfx("coin")
		hud_label.text = "${title} — Rings: %d" % score
`;
  return { mainGd };
}
