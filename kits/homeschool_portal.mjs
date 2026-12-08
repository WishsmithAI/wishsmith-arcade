// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
/**
 * Wishsmith Arcade — Wave 4 Genre Kit 16: homeschool_portal
 * Features: COPPA-safe zero-tracking interactive learning meadow (Biology Food Webs, Math Fractions, Solar System).
 * Walk to glowing stations, answer with 1/2/3, earn mastery stars & confetti! Dual-target HTML5 + Godot 4.4.1.
 */
import { ZZFX_INLINE_SNIPPET } from '../scripts/zzfx.js';

export function buildHomeschoolPassport(recipe) {
  return {
    schema: 'wishsmith.passport_hook/1',
    game_id: recipe.id,
    genre: 'homeschool_portal',
    mode: 'turn_based_tactical',
    ws_port_default: 47812,
    telemetry_hz: 2,
    reflex_hz: 30,
    allowed_actions: ['walk_to_station', 'submit_choice', 'celebrate', 'chat_callout'],
    rollback_supported: false,
  };
}

export function buildHomeschoolWeb(recipe) {
  const title = recipe.title;
  const dataJson = JSON.stringify({
    id: recipe.id,
    title,
    subject: recipe.subject || 'Science',
    theme: recipe.theme || {},
    stations: recipe.stations || [],
  });

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="wishsmith-kid-safe" content="true" />
  <title>${title} — Wishsmith Homeschool Portal</title>
  <style>
    * { box-sizing:border-box; margin:0; padding:0; }
    html, body { width:100%; height:100%; overflow:hidden; background:#0f172a; font-family:system-ui,-apple-system,Segoe UI,sans-serif; color:#f8fafc; }
    canvas { display:block; width:1280px; height:720px; }
    #hud-tl { position:fixed; top:14px; left:18px; max-width:780px; background:rgba(15,23,42,0.9); border:2px solid rgba(56,189,248,0.75); border-radius:12px; padding:8px 16px; }
    #hud-tl .t { font-size:19px; font-weight:800; color:#fef08a; }
    #hud-tl .s { font-size:14px; color:#bae6fd; margin-top:2px; }
    #score-box { position:fixed; top:14px; right:18px; background:rgba(15,23,42,0.9); border:2px solid rgba(251,191,36,0.85); border-radius:12px; padding:10px 18px; font-size:18px; font-weight:800; color:#fde047; }
    #hint-box { position:fixed; bottom:14px; left:190px; right:190px; text-align:center; background:rgba(15,23,42,0.9); border-radius:10px; padding:10px 16px; font-size:14px; color:#e2e8f0; }
  </style>
</head>
<body>
  <canvas id="game-canvas" width="1280" height="720"></canvas>
  <div id="hud-tl" data-hud="true"><div class="t">${title}</div><div class="s" id="sub-box">Walk to a glowing station to start!</div></div>
  <div id="score-box" data-hud="true">Stars: 0 / 3</div>
  <div id="hint-box" data-hud="true">WASD / Arrows: Walk to Station · Press 1, 2, or 3 to Answer · R: Reset</div>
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
  const hintBox = document.getElementById('hint-box');
  const W = 1280, H = 720;

  let player = { x: 200, y: 420 };
  let stations = CFG.stations.map((s) => ({ ...s, solved: false }));
  let keys = new Set();

  function nearest() {
    let best = null, bd = 120;
    for (const s of stations) {
      const d = Math.hypot(player.x - s.x, player.y - s.y);
      if (d < bd) { bd = d; best = s; }
    }
    return best;
  }

  function updateHud() {
    const done = stations.filter((s) => s.solved).length;
    scoreBox.textContent = 'Stars: ' + done + ' / ' + stations.length;
    if (done >= stations.length) {
      subBox.textContent = 'PORTAL MASTERED! All ' + stations.length + ' ' + CFG.subject + ' stations complete!';
      return;
    }
    const n = nearest();
    if (n && !n.solved) {
      subBox.textContent = n.question;
      hintBox.textContent = n.choices.map((c, i) => '[' + (i + 1) + '] ' + c).join('   ·   ');
    } else {
      subBox.textContent = 'Walk to a glowing yellow ' + CFG.subject + ' station!';
      hintBox.textContent = 'WASD / Arrows: Walk · Keys 1 / 2 / 3: Answer Question';
    }
  }

  function answer(idx) {
    WS_SFX.unlock();
    const n = nearest();
    if (!n || n.solved) return;
    if (idx === n.answer) {
      n.solved = true;
      const done = stations.filter((s) => s.solved).length;
      WS_SFX.play(done >= stations.length ? 'victory' : 'coin');
      subBox.textContent = 'CORRECT! ' + (n.explain || 'Great job!');
    } else {
      WS_SFX.play('fail');
      subBox.textContent = 'Almost! Try another answer for: ' + n.question;
    }
    updateHud();
  }

  window.addEventListener('keydown', (e) => {
    WS_SFX.unlock();
    keys.add(e.code);
    if (e.code === 'Digit1') answer(0);
    if (e.code === 'Digit2') answer(1);
    if (e.code === 'Digit3') answer(2);
    if (e.code === 'KeyR') { stations.forEach((s) => { s.solved = false; }); player = { x: 200, y: 420 }; updateHud(); }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));

  function step(dt) {
    let dx = 0, dy = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) dx -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) dx += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW')) dy -= 1;
    if (keys.has('ArrowDown') || keys.has('KeyS')) dy += 1;
    const len = Math.hypot(dx, dy);
    if (len > 0) {
      player.x = Math.max(80, Math.min(W - 80, player.x + (dx / len) * 280 * dt));
      player.y = Math.max(140, Math.min(H - 90, player.y + (dy / len) * 280 * dt));
      updateHud();
    }
  }

  function draw() {
    const t = CFG.theme;
    ctx.fillStyle = t.bg || '#1e3a5f';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = t.ground || '#15803d';
    ctx.beginPath(); ctx.roundRect(70, 120, 1140, 510, 32); ctx.fill();

    for (const s of stations) {
      ctx.fillStyle = s.solved ? '#22c55e' : '#facc15';
      ctx.beginPath(); ctx.arc(s.x, s.y, 44, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 14px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(s.label, s.x, s.y + 5);
    }

    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.arc(player.x, player.y, 22, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.stroke();
  }

  let last = performance.now();
  function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; step(dt); draw(); requestAnimationFrame(loop); }
  updateHud();
  requestAnimationFrame(loop);
})();`;

  return { html, js };
}

export function buildHomeschoolGodot(recipe) {
  const title = String(recipe.title).replace(/"/g, "'");
  const groundHex = recipe.theme?.ground || '#15803d';
  const mainGd = `extends Node3D
## Wishsmith Arcade — 3D Homeschool Portal (Godot 4.4.1, Grounded y=0, COPPA-Safe, Procedural Audio)

var player: CharacterBody3D
var pads: Array[MeshInstance3D] = []
var sfx: Node
var hud_label: Label
var stars := 0

func _ready() -> void:
	_setup_env()
	_build_portal()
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
	cam.position = Vector3(0.0, 9.5, 11.5)
	cam.current = true
	add_child(cam)
	cam.look_at(Vector3.ZERO)

func _build_portal() -> void:
	var b := StaticBody3D.new()
	b.position = Vector3(0, -0.35, 0)
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(18.0, 0.7, 14.0)
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("${groundHex}")
	bm.material = mat
	mi.mesh = bm
	b.add_child(mi)
	var cs := CollisionShape3D.new()
	var sh := BoxShape3D.new()
	sh.size = Vector3(18.0, 0.7, 14.0)
	cs.shape = sh
	b.add_child(cs)
	add_child(b)

	for px in [-5.0, 0.0, 5.0]:
		var p := MeshInstance3D.new()
		var cm := CylinderMesh.new()
		cm.top_radius = 1.0
		cm.bottom_radius = 1.0
		cm.height = 0.2
		var pmat := StandardMaterial3D.new()
		pmat.albedo_color = Color("#facc15")
		cm.material = pmat
		p.mesh = cm
		p.position = Vector3(px, 0.1, -2.5)
		add_child(p)
		pads.append(p)

	player = CharacterBody3D.new()
	player.position = Vector3(0.0, 0.55, 3.0)
	var pmi := MeshInstance3D.new()
	var cap := CapsuleMesh.new()
	cap.radius = 0.36
	cap.height = 1.1
	var mat2 := StandardMaterial3D.new()
	mat2.albedo_color = Color("#38bdf8")
	cap.material = mat2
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
	hud_label.text = "${title} — Stars: 0 / 3 | WASD: Walk · SPACE: Complete Station"
	cl.add_child(hud_label)

func _physics_process(delta: float) -> void:
	player.velocity.x = Input.get_axis("move_left", "move_right") * 6.0
	player.velocity.z = Input.get_axis("move_forward", "move_back") * 6.0
	if not player.is_on_floor():
		player.velocity.y -= 20.0 * delta
	player.move_and_slide()
	if Input.is_action_just_pressed("jump"):
		for p in pads:
			if p.visible and p.position.distance_to(player.position) < 2.2:
				p.visible = false
				stars += 1
				if sfx: sfx.play_sfx("victory")
				hud_label.text = "${title} — Stars: %d / 3" % stars
`;
  return { mainGd };
}
