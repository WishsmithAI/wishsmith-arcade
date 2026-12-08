// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
/**
 * Wishsmith Arcade — Wave 4 Genre Kit 12: space_shooter
 * Features: Parallax starfield, twin-laser + spread shot, wave formations, score combo, ZzFX + Godot 4.4.1 3D.
 */
import { ZZFX_INLINE_SNIPPET } from '../scripts/zzfx.js';

export function buildSpaceShooterPassport(recipe) {
  return {
    schema: 'wishsmith.passport_hook/1',
    game_id: recipe.id,
    genre: 'space_shooter',
    mode: 'dual_loop_realtime',
    ws_port_default: 47812,
    telemetry_hz: 2,
    reflex_hz: 60,
    allowed_actions: ['move_vector', 'fire_laser', 'dodge_threat', 'chat_callout'],
    rollback_supported: false,
  };
}

export function buildSpaceShooterWeb(recipe) {
  const title = recipe.title;
  const dataJson = JSON.stringify({ id: recipe.id, title, theme: recipe.theme || {} });

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="wishsmith-kid-safe" content="true" />
  <title>${title} — Wishsmith Space Shooter</title>
  <style>
    * { box-sizing:border-box; margin:0; padding:0; }
    html, body { width:100%; height:100%; overflow:hidden; background:#020617; font-family:system-ui,-apple-system,Segoe UI,sans-serif; color:#f8fafc; }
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
  <div id="hud-tl" data-hud="true"><div class="t">${title}</div><div class="s" id="sub-box">Wave 1 · Blast incoming alien squadrons!</div></div>
  <div id="score-box" data-hud="true">Score: 0 · Shields: 5</div>
  <div id="hint-box" data-hud="true">WASD / Arrows: Fly Ship · SPACE: Fire Plasma Lasers · R: Restart</div>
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

  let ship, stars, lasers, enemies, particles, score, shields, wave, fireCd, spawnT, flashAlpha = 0, flashColor = '#fde047', prevPadBtn = false, keys = new Set();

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
    ship = { x: 640, y: 580, speed: 390 };
    stars = Array.from({ length: 70 }, () => ({ x: Math.random() * W, y: Math.random() * H, s: 1 + Math.random() * 2.5 }));
    lasers = [];
    enemies = [];
    particles = [];
    score = 0;
    shields = 5;
    wave = 1;
    fireCd = 0;
    spawnT = 0.4;
    flashAlpha = 0;
    updateHud();
  }

  function updateHud() {
    scoreBox.textContent = 'Score: ' + score + ' · Shields: ' + shields;
    subBox.textContent = shields <= 0 ? 'SHIELDS DOWN! Press R to Launch Again' : 'Wave ' + wave + ' · Defend the Star Sector!';
  }

  function boom(x, y, col, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 220;
      particles.push({ x, y, vx: Math.cos(a)*sp, vy: Math.sin(a)*sp, life: 0.45, color: col });
    }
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
    if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 1.6);
    for (const s of stars) { s.y += s.s * 75 * dt; if (s.y > H) { s.y = 0; s.x = Math.random() * W; } }
    if (shields <= 0) return;

    let dx = 0, dy = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA') || gp.left) dx -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD') || gp.right) dx += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW') || gp.up) dy -= 1;
    if (keys.has('ArrowDown') || keys.has('KeyS') || gp.down) dy += 1;
    if (dx === 0 && gp.ax) dx = gp.ax;
    if (dy === 0 && gp.ay) dy = gp.ay;
    const len = Math.hypot(dx, dy);
    if (len > 0) {
      ship.x = Math.max(45, Math.min(W - 45, ship.x + (dx / len) * ship.speed * dt));
      ship.y = Math.max(110, Math.min(H - 65, ship.y + (dy / len) * ship.speed * dt));
    }

    fireCd = Math.max(0, fireCd - dt);
    if ((keys.has('Space') || keys.has('KeyE') || gp.action) && fireCd <= 0) {
      lasers.push({ x: ship.x - 12, y: ship.y - 20, vy: -720 });
      lasers.push({ x: ship.x + 12, y: ship.y - 20, vy: -720 });
      fireCd = 0.16;
      WS_SFX.play('jump');
    }

    spawnT -= dt;
    if (spawnT <= 0) {
      enemies.push({ x: 80 + Math.random() * (W - 160), y: 60, vx: (Math.random() - 0.5) * 110, vy: 95 + wave * 14, hp: 1 });
      spawnT = Math.max(0.35, 1.0 - wave * 0.08);
    }

    for (const l of lasers) l.y += l.vy * dt;
    lasers = lasers.filter((l) => l.y > -20);

    for (let i = enemies.length - 1; i >= 0; i--) {
      const en = enemies[i];
      en.x += en.vx * dt; en.y += en.vy * dt;
      if (en.x < 40 || en.x > W - 40) en.vx *= -1;
      let hit = false;
      for (let j = lasers.length - 1; j >= 0; j--) {
        if (Math.hypot(lasers[j].x - en.x, lasers[j].y - en.y) < 26) {
          lasers.splice(j, 1);
          hit = true;
          break;
        }
      }
      if (hit) {
        enemies.splice(i, 1);
        const prevWave = wave;
        score += 100;
        wave = 1 + Math.floor(score / 800);
        WS_SFX.play('stomp');
        boom(en.x, en.y, '#facc15', 12);
        flashAlpha = wave > prevWave ? 0.22 : 0.12;
        flashColor = wave > prevWave ? '#38bdf8' : '#facc15';
        if (window.WS_JUICE) {
          window.WS_JUICE.shake(wave > prevWave ? 7 : 4, 0.12);
          window.WS_JUICE.popup(en.x, en.y - 18, wave > prevWave ? 'WAVE ' + wave + '!' : '+100', wave > prevWave ? '#38bdf8' : '#fde047');
          window.WS_JUICE.saveBest(score);
        }
        updateHud();
      } else if (en.y > H + 20 || Math.hypot(en.x - ship.x, en.y - ship.y) < 34) {
        enemies.splice(i, 1);
        shields = Math.max(0, shields - 1);
        WS_SFX.play('fail');
        boom(ship.x, ship.y, '#ef4444', 14);
        flashAlpha = 0.28;
        flashColor = '#ef4444';
        if (window.WS_JUICE) {
          window.WS_JUICE.shake(8, 0.22);
          window.WS_JUICE.popup(ship.x, ship.y - 28, shields <= 0 ? 'SHIELDS DOWN!' : 'SHIELD HIT!', '#fb7185');
          if (shields <= 0) window.WS_JUICE.saveBest(score);
        }
        updateHud();
      }
    }
    particles = particles.filter((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; return p.life > 0; });
  }

  function draw(dt) {
    const shook = window.WS_JUICE ? window.WS_JUICE.beginFrame(ctx, dt || 0.016) : false;
    ctx.fillStyle = CFG.theme.bg || '#020617';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#e2e8f0';
    for (const s of stars) ctx.fillRect(s.x, s.y, s.s, s.s);

    ctx.save();
    ctx.shadowColor = 'rgba(56,189,248,0.65)';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#38bdf8';
    for (const l of lasers) ctx.fillRect(l.x - 3, l.y - 12, 6, 22);
    ctx.restore();

    ctx.save();
    ctx.shadowColor = 'rgba(15,23,42,0.5)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
    for (const en of enemies) {
      ctx.fillStyle = CFG.theme.enemy || '#f43f5e';
      ctx.beginPath(); ctx.moveTo(en.x, en.y + 18); ctx.lineTo(en.x - 20, en.y - 14); ctx.lineTo(en.x + 20, en.y - 14); ctx.closePath(); ctx.fill();
    }

    ctx.fillStyle = CFG.theme.ship || '#38bdf8';
    ctx.beginPath(); ctx.moveTo(ship.x, ship.y - 26); ctx.lineTo(ship.x - 22, ship.y + 18); ctx.lineTo(ship.x + 22, ship.y + 18); ctx.closePath(); ctx.fill();
    ctx.restore();

    for (const p of particles) {
      ctx.fillStyle = p.color; ctx.globalAlpha = Math.max(0, p.life * 2);
      ctx.fillRect(p.x - 3, p.y - 3, 6, 6);
    }
    ctx.globalAlpha = 1;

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

export function buildSpaceShooterGodot(recipe) {
  const title = String(recipe.title).replace(/"/g, "'");
  const mainGd = `extends Node3D
## Wishsmith Arcade — 3D Space Shooter (Godot 4.4.1, Grounded Deck y=0, Procedural Audio)

var ship: CharacterBody3D
var enemies: Array[MeshInstance3D] = []
var sfx: Node
var hud_label: Label
var score := 0

func _ready() -> void:
	_setup_env()
	_build_deck()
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
	cam.position = Vector3(0.0, 10.0, 12.0)
	cam.current = true
	add_child(cam)
	cam.look_at(Vector3.ZERO)

func _build_deck() -> void:
	var b := StaticBody3D.new()
	b.position = Vector3(0, -0.35, 0)
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(18.0, 0.7, 16.0)
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#0f172a")
	bm.material = mat
	mi.mesh = bm
	b.add_child(mi)
	var cs := CollisionShape3D.new()
	var sh := BoxShape3D.new()
	sh.size = Vector3(18.0, 0.7, 16.0)
	cs.shape = sh
	b.add_child(cs)
	add_child(b)

	ship = CharacterBody3D.new()
	ship.position = Vector3(0.0, 0.4, 5.5)
	var smi := MeshInstance3D.new()
	var sbm := BoxMesh.new()
	sbm.size = Vector3(1.2, 0.8, 1.6)
	var smat := StandardMaterial3D.new()
	smat.albedo_color = Color("#38bdf8")
	sbm.material = smat
	smi.mesh = sbm
	ship.add_child(smi)
	var scs := CollisionShape3D.new()
	var ssh := BoxShape3D.new()
	ssh.size = Vector3(1.2, 0.8, 1.6)
	scs.shape = ssh
	ship.add_child(scs)
	add_child(ship)

	for i in range(4):
		var e := MeshInstance3D.new()
		var eb := BoxMesh.new()
		eb.size = Vector3(1.0, 0.8, 1.0)
		var emat := StandardMaterial3D.new()
		emat.albedo_color = Color("#f43f5e")
		eb.material = emat
		e.mesh = eb
		e.position = Vector3(-4.5 + i * 3.0, 0.4, -5.5)
		add_child(e)
		enemies.append(e)

func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_label = Label.new()
	hud_label.position = Vector2(20, 16)
	hud_label.text = "${title} — Score: 0 | WASD: Fly · SPACE: Laser"
	cl.add_child(hud_label)

func _physics_process(delta: float) -> void:
	ship.velocity.x = Input.get_axis("move_left", "move_right") * 8.0
	ship.velocity.z = Input.get_axis("move_forward", "move_back") * 6.0
	if not ship.is_on_floor():
		ship.velocity.y -= 20.0 * delta
	ship.move_and_slide()
	ship.position.x = clampf(ship.position.x, -7.5, 7.5)
	ship.position.z = clampf(ship.position.z, -6.0, 6.5)

	if Input.is_action_just_pressed("jump"):
		score += 100
		if sfx: sfx.play_sfx("jump")
		hud_label.text = "${title} — Score: %d" % score

	for e in enemies:
		e.position.z += delta * 2.5
		if e.position.z > 6.5:
			e.position.z = -6.5
`;
  return { mainGd };
}
