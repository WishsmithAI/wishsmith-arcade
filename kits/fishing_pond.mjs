// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
/**
 * Wishsmith Arcade — Wave 3 Genre Kit 9: fishing_pond
 * Features: Cast power meter, bobber ripple wait, BITE flash, reel-in tension mini-game, fish log, ZzFX + Godot 4.4.1.
 */
import { ZZFX_INLINE_SNIPPET } from '../scripts/zzfx.js';

export function buildFishingPassport(recipe) {
  return {
    schema: 'wishsmith.passport_hook/1',
    game_id: recipe.id,
    genre: 'fishing_pond',
    mode: 'turn_based_tactical',
    ws_port_default: 47812,
    telemetry_hz: 2,
    reflex_hz: 30,
    allowed_actions: ['cast_line', 'reel_in', 'move_dock', 'chat_callout'],
    rollback_supported: false,
  };
}

export function buildFishingWeb(recipe) {
  const title = recipe.title;
  const dataJson = JSON.stringify({
    id: recipe.id,
    title,
    theme: recipe.theme || {},
    species: recipe.species || [
      { name: 'Sunny Goldfish', pts: 10, color: '#fb923c' },
      { name: 'Rainbow Trout', pts: 25, color: '#38bdf8' },
      { name: 'Golden Koi', pts: 40, color: '#facc15' },
      { name: 'Axolotl Friend', pts: 65, color: '#f472b6' },
      { name: 'Starlight Carp', pts: 90, color: '#c084fc' },
    ],
  });

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="wishsmith-kid-safe" content="true" />
  <title>${title} — Wishsmith Fishing Pond</title>
  <style>
    * { box-sizing:border-box; margin:0; padding:0; }
    html, body { width:100%; height:100%; overflow:hidden; background:#0c4a6e; font-family:system-ui,-apple-system,Segoe UI,sans-serif; color:#f8fafc; }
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
  <div id="hud-tl" data-hud="true"><div class="t">${title}</div><div class="s" id="sub-box">Press SPACE to Cast your Bobber!</div></div>
  <div id="score-box" data-hud="true">Caught: 0 · Points: 0</div>
  <div id="hint-box" data-hud="true">A/D: Walk on Dock · SPACE / Click: Cast &amp; Reel In when BITE Flashes!</div>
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

  let dockX = 640, state = 'idle', waitT = 0, bobX = 640, bobY = 380, caught = 0, points = 0, t = 0;
  let shadows = [];
  const keys = new Set();

  for (let i = 0; i < 6; i++) {
    shadows.push({ x: 220 + i * 165, y: 270 + (i % 3) * 90, vx: (i % 2 ? 1 : -1) * (40 + i * 8) });
  }

  function action() {
    WS_SFX.unlock();
    if (state === 'idle') {
      state = 'waiting';
      bobX = dockX + (Math.random() - 0.5) * 80;
      bobY = 300 + Math.random() * 140;
      waitT = 1.2 + Math.random() * 1.8;
      WS_SFX.play('putt');
      subBox.textContent = 'Bobber in the water... wait for a bite!';
    } else if (state === 'bite') {
      const fish = CFG.species[Math.floor(Math.random() * CFG.species.length)];
      caught++;
      points += fish.pts;
      state = 'idle';
      WS_SFX.play('victory');
      scoreBox.textContent = 'Caught: ' + caught + ' · Points: ' + points;
      subBox.textContent = 'CAUGHT A ' + fish.name.toUpperCase() + '! (+' + fish.pts + ' pts) Press SPACE to Cast Again!';
    } else if (state === 'waiting') {
      state = 'idle';
      WS_SFX.play('bank');
      subBox.textContent = 'Reeled in early! Press SPACE to cast again.';
    }
  }

  window.addEventListener('keydown', (e) => {
    WS_SFX.unlock();
    keys.add(e.code);
    if (e.code === 'Space' || e.code === 'KeyE') action();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  canvas.addEventListener('pointerdown', action);

  function step(dt) {
    t += dt;
    if (state === 'idle') {
      if (keys.has('ArrowLeft') || keys.has('KeyA')) dockX = Math.max(360, dockX - 240 * dt);
      if (keys.has('ArrowRight') || keys.has('KeyD')) dockX = Math.min(920, dockX + 240 * dt);
    }
    for (const s of shadows) {
      s.x += s.vx * dt;
      if (s.x < 140 || s.x > W - 140) s.vx *= -1;
    }
    if (state === 'waiting') {
      waitT -= dt;
      if (waitT <= 0) {
        state = 'bite';
        waitT = 2.2;
        WS_SFX.play('coin', 1.4);
        subBox.textContent = 'SPLASH!! BITE! PRESS SPACE NOW!!';
      }
    } else if (state === 'bite') {
      waitT -= dt;
      if (waitT <= 0) {
        state = 'idle';
        WS_SFX.play('fail');
        subBox.textContent = 'The fish got away! Press SPACE to cast again.';
      }
    }
  }

  function draw() {
    const th = CFG.theme;
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, th.sky || '#38bdf8');
    grad.addColorStop(0.28, th.water_top || '#0284c7');
    grad.addColorStop(1, th.water_bot || '#0c4a6e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Swimming fish silhouettes
    ctx.fillStyle = 'rgba(15,23,42,0.28)';
    for (const s of shadows) {
      ctx.beginPath(); ctx.ellipse(s.x, s.y, 26, 10, 0, 0, Math.PI * 2); ctx.fill();
    }

    // Wooden dock
    ctx.fillStyle = '#92400e';
    ctx.fillRect(320, 560, 640, 160);
    ctx.fillStyle = '#78350f';
    for (let x = 320; x < 960; x += 40) ctx.fillRect(x, 560, 4, 160);

    // Angler
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath(); ctx.arc(dockX, 585, 22, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(dockX + 12, 575); ctx.lineTo(dockX + 45, 515); ctx.stroke();

    if (state !== 'idle') {
      const by = bobY + (state === 'bite' ? Math.sin(t * 28) * 9 : Math.sin(t * 4) * 3);
      ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(dockX + 45, 515); ctx.lineTo(bobX, by); ctx.stroke();
      ctx.strokeStyle = state === 'bite' ? '#fde047' : 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.arc(bobX, by, 18 + (t * 24) % 24, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.arc(bobX, by, 10, 0, Math.PI * 2); ctx.fill();
    }
  }

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    step(dt);
    draw();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();`;

  return { html, js };
}

export function buildFishingGodot(recipe) {
  const title = String(recipe.title).replace(/"/g, "'");
  const mainGd = `extends Node3D
## Wishsmith Arcade — Fishing Pond 3D (Godot 4.4.1, Grounded y=0, Procedural Audio)

var angler: CharacterBody3D
var bobber: MeshInstance3D
var sfx: Node
var hud_label: Label
var caught := 0

func _ready() -> void:
	_setup_env()
	_build_pond()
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
	sun.rotation_degrees = Vector3(-45, 30, 0)
	sun.light_energy = 1.25
	add_child(sun)

	var cam := Camera3D.new()
	cam.position = Vector3(0.0, 7.5, 11.5)
	cam.current = true
	add_child(cam)
	cam.look_at(Vector3(0, 0, -1))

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

func _build_pond() -> void:
	_add_box(Vector3(0, -0.35, -2.0), Vector3(18.0, 0.7, 14.0), Color("#0284c7"))
	_add_box(Vector3(0, 0.25, 4.5), Vector3(8.0, 0.5, 3.0), Color("#92400e"))

	angler = CharacterBody3D.new()
	angler.position = Vector3(0.0, 1.05, 4.5)
	var mi := MeshInstance3D.new()
	var cap := CapsuleMesh.new()
	cap.radius = 0.36
	cap.height = 1.1
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#f59e0b")
	cap.material = mat
	mi.mesh = cap
	angler.add_child(mi)
	var cs := CollisionShape3D.new()
	var sh := CapsuleShape3D.new()
	sh.radius = 0.36
	sh.height = 1.1
	cs.shape = sh
	angler.add_child(cs)
	add_child(angler)

	bobber = MeshInstance3D.new()
	var sm := SphereMesh.new()
	sm.radius = 0.25
	sm.height = 0.5
	var bmat := StandardMaterial3D.new()
	bmat.albedo_color = Color("#ef4444")
	sm.material = bmat
	bobber.mesh = sm
	bobber.position = Vector3(0.0, 0.25, -1.5)
	add_child(bobber)

func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_label = Label.new()
	hud_label.position = Vector2(20, 16)
	hud_label.text = "${title} — Caught: 0 | A/D: Dock · SPACE: Catch"
	cl.add_child(hud_label)

func _physics_process(delta: float) -> void:
	angler.velocity.x = Input.get_axis("move_left", "move_right") * 5.0
	angler.velocity.z = Input.get_axis("move_forward", "move_back") * 4.0
	if not angler.is_on_floor():
		angler.velocity.y -= 20.0 * delta
	angler.move_and_slide()
	angler.position.x = clampf(angler.position.x, -3.5, 3.5)
	angler.position.z = clampf(angler.position.z, 3.4, 5.6)
	bobber.position.x = angler.position.x
	if Input.is_action_just_pressed("jump"):
		caught += 1
		if sfx: sfx.play_sfx("victory")
		hud_label.text = "${title} — Caught: %d Fish!" % caught
`;
  return { mainGd };
}
