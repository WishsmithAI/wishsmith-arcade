// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
/**
 * Wishsmith Arcade — Wave 5 Genre Kit 18: memory_match
 * Features: 4x3 animal/symbol card grid, keyboard cursor + click flip, match chimes, move counter, Godot 4.4.1 3D.
 */
import { ZZFX_INLINE_SNIPPET } from '../scripts/zzfx.js';

export function buildMemoryPassport(recipe) {
  return {
    schema: 'wishsmith.passport_hook/1',
    game_id: recipe.id,
    genre: 'memory_match',
    mode: 'turn_based_tactical',
    ws_port_default: 47812,
    telemetry_hz: 2,
    reflex_hz: 15,
    allowed_actions: ['move_cursor', 'flip_card', 'chat_callout'],
    rollback_supported: false,
  };
}

export function buildMemoryWeb(recipe) {
  const title = recipe.title;
  const dataJson = JSON.stringify({
    id: recipe.id,
    title,
    theme: recipe.theme || {},
    symbols: recipe.symbols || ['COW', 'KOALA', 'FROG', 'OWL', 'BEE', 'STAR'],
  });

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="wishsmith-kid-safe" content="true" />
  <title>${title} — Wishsmith Memory Match</title>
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
  <div id="hud-tl" data-hud="true"><div class="t">${title}</div><div class="s" id="sub-box">Match all 6 pairs!</div></div>
  <div id="score-box" data-hud="true">Pairs: 0 / 6 · Flips: 0</div>
  <div id="hint-box" data-hud="true">WASD / Arrows: Select Card · SPACE or Click: Flip · R: Shuffle New Board</div>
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
  const CARD_COLORS = ['#38bdf8', '#4ade80', '#facc15', '#f472b6', '#fb923c', '#c084fc'];

  let cards = [], cur = 0, first = -1, second = -1, lockT = 0, pairs = 0, flips = 0;

  function reset() {
    const deck = [];
    CFG.symbols.forEach((sym, i) => { deck.push({ sym, col: CARD_COLORS[i % 6] }); deck.push({ sym, col: CARD_COLORS[i % 6] }); });
    for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    cards = deck.map((d, idx) => ({ ...d, idx, open: false, matched: false }));
    cur = 0; first = -1; second = -1; lockT = 0; pairs = 0; flips = 0;
    updateHud();
  }

  function updateHud() {
    scoreBox.textContent = 'Pairs: ' + pairs + ' / ' + CFG.symbols.length + ' · Flips: ' + flips;
    subBox.textContent = pairs >= CFG.symbols.length ? 'ALL PAIRS MATCHED! Press R to Play Again!' : 'Find matching pairs!';
  }

  function flip(idx) {
    WS_SFX.unlock();
    if (lockT > 0 || !cards[idx] || cards[idx].open || cards[idx].matched) return;
    cards[idx].open = true;
    flips++;
    WS_SFX.play('putt');
    if (first < 0) { first = idx; }
    else {
      second = idx;
      if (cards[first].sym === cards[second].sym) {
        cards[first].matched = true;
        cards[second].matched = true;
        pairs++;
        first = -1; second = -1;
        WS_SFX.play(pairs >= CFG.symbols.length ? 'victory' : 'coin');
      } else {
        lockT = 0.7;
        WS_SFX.play('bank');
      }
    }
    updateHud();
  }

  window.addEventListener('keydown', (e) => {
    if (e.code === 'ArrowRight' || e.code === 'KeyD') cur = (cur + 1) % 12;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') cur = (cur + 11) % 12;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') cur = (cur + 4) % 12;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') cur = (cur + 8) % 12;
    if (e.code === 'Space' || e.code === 'KeyE') flip(cur);
    if (e.code === 'KeyR') reset();
  });

  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * (W / rect.width);
    const my = (e.clientY - rect.top) * (H / rect.height);
    for (let i = 0; i < 12; i++) {
      const c = i % 4, r = Math.floor(i / 4);
      const x = 310 + c * 170, y = 135 + r * 165;
      if (mx >= x && mx <= x + 145 && my >= y && my <= y + 140) { cur = i; flip(i); }
    }
  });

  function step(dt) {
    if (lockT > 0) {
      lockT -= dt;
      if (lockT <= 0 && first >= 0 && second >= 0) {
        cards[first].open = false;
        cards[second].open = false;
        first = -1; second = -1;
      }
    }
  }

  function draw() {
    ctx.fillStyle = CFG.theme.bg || '#0f172a';
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 12; i++) {
      const card = cards[i];
      const c = i % 4, r = Math.floor(i / 4);
      const x = 310 + c * 170, y = 135 + r * 165;
      ctx.fillStyle = (card.open || card.matched) ? card.col : '#1e293b';
      ctx.beginPath(); ctx.roundRect(x, y, 145, 140, 14); ctx.fill();
      ctx.strokeStyle = i === cur ? '#fde047' : '#334155';
      ctx.lineWidth = i === cur ? 5 : 2;
      ctx.stroke();
      ctx.fillStyle = (card.open || card.matched) ? '#0f172a' : '#64748b';
      ctx.font = 'bold 24px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText((card.open || card.matched) ? card.sym : '?', x + 72, y + 78);
    }
  }

  let last = performance.now();
  function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; step(dt); draw(); requestAnimationFrame(loop); }
  reset();
  requestAnimationFrame(loop);
})();`;

  return { html, js };
}

export function buildMemoryGodot(recipe) {
  const title = String(recipe.title).replace(/"/g, "'");
  const mainGd = `extends Node3D
## Wishsmith Arcade — 3D Memory Match Board (Godot 4.4.1, Grounded y=0, Procedural Audio)

var cursor: CharacterBody3D
var sfx: Node
var hud_label: Label
var flips := 0

func _ready() -> void:
	_setup_env()
	_build_board()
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
	cam.position = Vector3(0.0, 10.5, 9.5)
	cam.current = true
	add_child(cam)
	cam.look_at(Vector3.ZERO)

func _build_board() -> void:
	var b := StaticBody3D.new()
	b.position = Vector3(0, -0.35, 0)
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(14.0, 0.7, 10.0)
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#1e293b")
	bm.material = mat
	mi.mesh = bm
	b.add_child(mi)
	var cs := CollisionShape3D.new()
	var sh := BoxShape3D.new()
	sh.size = Vector3(14.0, 0.7, 10.0)
	cs.shape = sh
	b.add_child(cs)
	add_child(b)

	for r in range(3):
		for c in range(4):
			var tile := MeshInstance3D.new()
			var tbm := BoxMesh.new()
			tbm.size = Vector3(1.6, 0.2, 1.6)
			var tmat := StandardMaterial3D.new()
			tmat.albedo_color = Color("#38bdf8")
			tbm.material = tmat
			tile.mesh = tbm
			tile.position = Vector3(-3.3 + c * 2.2, 0.1, -2.2 + r * 2.2)
			add_child(tile)

	cursor = CharacterBody3D.new()
	cursor.position = Vector3(0.0, 0.55, 0.0)
	var cmi := MeshInstance3D.new()
	var cap := CapsuleMesh.new()
	cap.radius = 0.35
	cap.height = 1.1
	var cmat := StandardMaterial3D.new()
	cmat.albedo_color = Color("#fde047")
	cap.material = cmat
	cmi.mesh = cap
	cursor.add_child(cmi)
	var ccs := CollisionShape3D.new()
	var csh := CapsuleShape3D.new()
	csh.radius = 0.35
	csh.height = 1.1
	ccs.shape = csh
	cursor.add_child(ccs)
	add_child(cursor)

func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_label = Label.new()
	hud_label.position = Vector2(20, 16)
	hud_label.text = "${title} — Flips: 0 | WASD: Move · SPACE: Flip"
	cl.add_child(hud_label)

func _physics_process(delta: float) -> void:
	cursor.velocity.x = Input.get_axis("move_left", "move_right") * 6.0
	cursor.velocity.z = Input.get_axis("move_forward", "move_back") * 6.0
	if not cursor.is_on_floor():
		cursor.velocity.y -= 20.0 * delta
	cursor.move_and_slide()
	if Input.is_action_just_pressed("jump"):
		flips += 1
		if sfx: sfx.play_sfx("coin")
		hud_label.text = "${title} — Flips: %d" % flips
`;
  return { mainGd };
}
