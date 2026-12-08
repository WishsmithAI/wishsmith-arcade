// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
/**
 * Wishsmith Arcade — Wave 3 Genre Kit 10: rhythm_beat
 * Features: 4-lane neon note highway (A/S/W/D or Arrows), ZzFX melodic chimes, PERFECT/GOOD/MISS, combo multiplier.
 */
import { ZZFX_INLINE_SNIPPET } from '../scripts/zzfx.js';

export function buildRhythmPassport(recipe) {
  return {
    schema: 'wishsmith.passport_hook/1',
    game_id: recipe.id,
    genre: 'rhythm_beat',
    mode: 'dual_loop_realtime',
    ws_port_default: 47812,
    telemetry_hz: 2,
    reflex_hz: 60,
    allowed_actions: ['hit_lane_0', 'hit_lane_1', 'hit_lane_2', 'hit_lane_3'],
    rollback_supported: false,
  };
}

export function buildRhythmWeb(recipe) {
  const title = recipe.title;
  const dataJson = JSON.stringify({ id: recipe.id, title, bpm: recipe.bpm || 120, theme: recipe.theme || {} });

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="wishsmith-kid-safe" content="true" />
  <title>${title} — Wishsmith Rhythm Beat</title>
  <style>
    * { box-sizing:border-box; margin:0; padding:0; }
    html, body { width:100%; height:100%; overflow:hidden; background:#090d16; font-family:system-ui,-apple-system,Segoe UI,sans-serif; color:#f8fafc; }
    canvas { display:block; width:1280px; height:720px; }
    #hud-tl { position:fixed; top:14px; left:18px; background:rgba(15,23,42,0.88); border:2px solid rgba(244,114,182,0.8); border-radius:12px; padding:8px 16px; }
    #hud-tl .t { font-size:19px; font-weight:800; color:#fef08a; }
    #hud-tl .s { font-size:13px; color:#fbcfe8; }
    #score-box { position:fixed; top:14px; right:18px; background:rgba(15,23,42,0.88); border:2px solid rgba(251,191,36,0.85); border-radius:12px; padding:10px 18px; font-size:18px; font-weight:800; color:#fde047; }
    #hint-box { position:fixed; bottom:14px; left:180px; right:180px; text-align:center; background:rgba(15,23,42,0.86); border-radius:10px; padding:9px 16px; font-size:15px; color:#e2e8f0; }
  </style>
</head>
<body>
  <canvas id="game-canvas" width="1280" height="720"></canvas>
  <div id="hud-tl" data-hud="true"><div class="t">${title}</div><div class="s" id="sub-box">Hit notes on the Golden Bar!</div></div>
  <div id="score-box" data-hud="true">Score: 0 · Combo: 0x</div>
  <div id="hint-box" data-hud="true">Keys: A / S / W / D (or Left / Down / Up / Right) · R: Restart Song</div>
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
  const HIT_Y = 580;
  const LANES = [460, 580, 700, 820];
  const LANE_COLORS = ['#38bdf8', '#4ade80', '#facc15', '#f472b6'];
  const LANE_LABELS = ['A / <', 'S / v', 'W / ^', 'D / >'];
  const PITCHES = [0.85, 1.0, 1.18, 1.35];

  let notes = [], score = 0, combo = 0, spawnT = 0, flash = [0, 0, 0, 0];

  function reset() {
    notes = [];
    score = 0;
    combo = 0;
    spawnT = 0.2;
    for (let i = 0; i < 4; i++) notes.push({ lane: i, y: 120 + i * 105, hit: false });
    updateHud();
  }

  function updateHud(judge) {
    scoreBox.textContent = 'Score: ' + score + ' · Combo: ' + combo + 'x';
    if (judge) subBox.textContent = judge;
  }

  function hitLane(lane) {
    WS_SFX.unlock();
    flash[lane] = 0.2;
    let best = null, bestD = 999;
    for (const n of notes) {
      if (!n.hit && n.lane === lane) {
        const d = Math.abs(n.y - HIT_Y);
        if (d < bestD) { bestD = d; best = n; }
      }
    }
    if (best && bestD < 58) {
      best.hit = true;
      const perf = bestD < 24;
      combo++;
      score += (perf ? 100 : 50) * Math.min(4, 1 + Math.floor(combo / 5));
      WS_SFX.play('coin', PITCHES[lane]);
      updateHud(perf ? 'PERFECT!!' : 'GOOD!');
    } else {
      combo = 0;
      WS_SFX.play('bank');
      updateHud('MISS');
    }
  }

  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') hitLane(0);
    if (e.code === 'KeyS' || e.code === 'ArrowDown') hitLane(1);
    if (e.code === 'KeyW' || e.code === 'ArrowUp') hitLane(2);
    if (e.code === 'KeyD' || e.code === 'ArrowRight') hitLane(3);
    if (e.code === 'KeyR') reset();
  });

  function step(dt) {
    const beatSec = 60 / CFG.bpm;
    spawnT -= dt;
    if (spawnT <= 0) {
      spawnT = beatSec;
      notes.push({ lane: Math.floor(Math.random() * 4), y: 60, hit: false });
    }
    for (let i = 0; i < 4; i++) flash[i] = Math.max(0, flash[i] - dt);
    for (const n of notes) n.y += 320 * dt;
    notes = notes.filter((n) => !n.hit && n.y < H + 30);
  }

  function draw() {
    const t = CFG.theme;
    ctx.fillStyle = t.bg || '#090d16';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#111827';
    ctx.fillRect(390, 60, 500, 600);

    // Lanes & hit bar
    ctx.fillStyle = 'rgba(250,204,21,0.25)';
    ctx.fillRect(390, HIT_Y - 18, 500, 36);

    LANES.forEach((lx, i) => {
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.beginPath(); ctx.moveTo(lx, 60); ctx.lineTo(lx, 660); ctx.stroke();
      ctx.fillStyle = flash[i] > 0 ? LANE_COLORS[i] : '#1e293b';
      ctx.beginPath(); ctx.arc(lx, HIT_Y, 26, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = LANE_COLORS[i]; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(LANE_LABELS[i], lx, HIT_Y + 46);
    });

    for (const n of notes) {
      ctx.fillStyle = LANE_COLORS[n.lane];
      ctx.beginPath(); ctx.roundRect(LANES[n.lane] - 32, n.y - 12, 64, 24, 10); ctx.fill();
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
  reset();
  requestAnimationFrame(loop);
})();`;

  return { html, js };
}

export function buildRhythmGodot(recipe) {
  const title = String(recipe.title).replace(/"/g, "'");
  const mainGd = `extends Node3D
## Wishsmith Arcade — 3D Rhythm Beat Highway (Godot 4.4.1, Grounded y=0, Procedural Audio)

var notes: Array[MeshInstance3D] = []
var sfx: Node
var hud_label: Label
var score := 0

func _ready() -> void:
	_setup_env()
	_build_stage()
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
	cam.position = Vector3(0.0, 5.5, 9.5)
	cam.current = true
	add_child(cam)
	cam.look_at(Vector3(0.0, 0.3, -2.0))

func _build_stage() -> void:
	var body := StaticBody3D.new()
	body.position = Vector3(0, -0.25, 0)
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(8.0, 0.5, 18.0)
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#1e1b4b")
	bm.material = mat
	mi.mesh = bm
	body.add_child(mi)
	var cs := CollisionShape3D.new()
	var sh := BoxShape3D.new()
	sh.size = Vector3(8.0, 0.5, 18.0)
	cs.shape = sh
	body.add_child(cs)
	add_child(body)

	var cols := [Color("#38bdf8"), Color("#4ade80"), Color("#facc15"), Color("#f472b6")]
	for i in range(4):
		var n := MeshInstance3D.new()
		var nb := BoxMesh.new()
		nb.size = Vector3(1.2, 0.3, 0.6)
		var nmat := StandardMaterial3D.new()
		nmat.albedo_color = cols[i]
		nb.material = nmat
		n.mesh = nb
		n.position = Vector3(-2.4 + i * 1.6, 0.15, -6.0 + i * 2.0)
		add_child(n)
		notes.append(n)

func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_label = Label.new()
	hud_label.position = Vector2(20, 16)
	hud_label.text = "${title} — Score: 0 | WASD / SPACE: Hit Beat"
	cl.add_child(hud_label)

func _physics_process(delta: float) -> void:
	for n in notes:
		n.position.z += delta * 5.0
		if n.position.z > 6.5:
			n.position.z = -7.5
	if Input.is_action_just_pressed("jump") or Input.is_action_just_pressed("move_left") or Input.is_action_just_pressed("move_right"):
		score += 100
		if sfx: sfx.play_sfx("coin")
		hud_label.text = "${title} — Score: %d" % score
`;
  return { mainGd };
}
