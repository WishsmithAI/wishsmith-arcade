// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
/**
 * Wishsmith Arcade — Wave 2 Genre Kit 6: tower_defense
 * Features: 3 tower archetypes (Archer, Cannon Splash, Frost Slow), winding path, 5 waves,
 *           keyboard cursor + mouse click placement, ZzFX shots/explosions, Passport hook.
 */
import { ZZFX_INLINE_SNIPPET } from '../scripts/zzfx.js';

export function buildTowerDefensePassport(recipe) {
  return {
    schema: 'wishsmith.passport_hook/1',
    game_id: recipe.id,
    genre: 'tower_defense',
    mode: 'turn_based_tactical',
    ws_port_default: 47812,
    telemetry_hz: 2,
    reflex_hz: 30,
    allowed_actions: ['place_tower', 'upgrade_tower', 'select_pad', 'chat_callout'],
    rollback_supported: false,
  };
}

export function buildTowerDefenseWeb(recipe) {
  const title = recipe.title;
  const dataJson = JSON.stringify({
    id: recipe.id,
    title,
    theme: recipe.theme || {},
    path: recipe.path || [[80, 360], [340, 360], [340, 200], [720, 200], [720, 520], [1160, 520]],
    pads: recipe.pads || [[230, 270], [450, 290], [610, 290], [830, 420], [980, 420], [520, 450]],
  });

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="wishsmith-kid-safe" content="true" />
  <title>${title} — Wishsmith Tower Defense</title>
  <style>
    * { box-sizing:border-box; margin:0; padding:0; }
    html, body { width:100%; height:100%; overflow:hidden; background:#0f172a; font-family:system-ui,-apple-system,Segoe UI,sans-serif; color:#f8fafc; }
    canvas { display:block; width:1280px; height:720px; }
    #hud-tl { position:fixed; top:14px; left:18px; background:rgba(15,23,42,0.88); border:2px solid rgba(56,189,248,0.75); border-radius:12px; padding:8px 16px; }
    #hud-tl .t { font-size:19px; font-weight:800; color:#fef08a; }
    #hud-tl .s { font-size:13px; color:#bae6fd; }
    #score-box { position:fixed; top:14px; right:18px; background:rgba(15,23,42,0.88); border:2px solid rgba(251,191,36,0.85); border-radius:12px; padding:10px 18px; font-size:17px; font-weight:800; color:#fde047; }
    #hint-box { position:fixed; bottom:14px; left:190px; right:190px; text-align:center; background:rgba(15,23,42,0.86); border-radius:10px; padding:9px 16px; font-size:14px; color:#e2e8f0; }
  </style>
</head>
<body>
  <canvas id="game-canvas" width="1280" height="720"></canvas>
  <div id="hud-tl" data-hud="true"><div class="t">${title}</div><div class="s" id="sub-box">Wave 1 / 5 · Defend the Keep!</div></div>
  <div id="score-box" data-hud="true">Gold: 120 · Lives: 10</div>
  <div id="hint-box" data-hud="true">A/D: Select Pad · 1: Archer (50g) · 2: Cannon (75g) · 3: Frost (65g) · SPACE: Build · R: Restart</div>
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

  const TOWERS = [
    { name: 'Archer', cost: 50, range: 210, dmg: 18, rate: 0.55, color: '#38bdf8' },
    { name: 'Cannon', cost: 75, range: 175, dmg: 38, rate: 1.15, color: '#f97316' },
    { name: 'Frost', cost: 65, range: 190, dmg: 12, rate: 0.75, slow: 0.5, color: '#a855f7' },
  ];

  let gold, lives, wave, selectedPad, selectedType, pads, enemies, bullets, spawnTimer, toSpawn, won;

  function reset() {
    gold = 120;
    lives = 10;
    wave = 1;
    selectedPad = 0;
    selectedType = 0;
    pads = CFG.pads.map((p) => ({ x: p[0], y: p[1], tower: null, cd: 0 }));
    enemies = [];
    bullets = [];
    toSpawn = 6;
    spawnTimer = 0.6;
    won = false;
    updateHud();
  }

  function updateHud() {
    scoreBox.textContent = 'Gold: ' + gold + ' · Lives: ' + lives + ' · Selected: ' + TOWERS[selectedType].name;
    subBox.textContent = won ? 'KEEP SAVED! Press R to Replay' : (lives <= 0 ? 'KEEP BREACHED! Press R' : 'Wave ' + wave + ' / 5');
  }

  function placeTower(padIdx) {
    const pad = pads[padIdx];
    const spec = TOWERS[selectedType];
    if (!pad || pad.tower || gold < spec.cost) return;
    gold -= spec.cost;
    pad.tower = { ...spec };
    WS_SFX.play('putt');
    updateHud();
  }

  window.addEventListener('keydown', (e) => {
    WS_SFX.unlock();
    if (e.code === 'ArrowRight' || e.code === 'KeyD') selectedPad = (selectedPad + 1) % pads.length;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') selectedPad = (selectedPad - 1 + pads.length) % pads.length;
    if (e.code === 'Digit1') { selectedType = 0; updateHud(); }
    if (e.code === 'Digit2') { selectedType = 1; updateHud(); }
    if (e.code === 'Digit3') { selectedType = 2; updateHud(); }
    if (e.code === 'Space' || e.code === 'KeyE') placeTower(selectedPad);
    if (e.code === 'KeyR') reset();
  });

  canvas.addEventListener('pointerdown', (e) => {
    WS_SFX.unlock();
    const rect = canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * (W / rect.width);
    const my = (e.clientY - rect.top) * (H / rect.height);
    pads.forEach((p, i) => { if (Math.hypot(p.x - mx, p.y - my) < 36) { selectedPad = i; placeTower(i); } });
  });

  function step(dt) {
    if (won || lives <= 0) return;
    if (toSpawn > 0) {
      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        const hp = 35 + wave * 22;
        enemies.push({ x: CFG.path[0][0], y: CFG.path[0][1], wp: 1, hp, maxHp: hp, speed: 78 + wave * 9, slowT: 0 });
        toSpawn--;
        spawnTimer = 1.15;
      }
    } else if (enemies.length === 0) {
      if (wave < 5) { wave++; toSpawn = 5 + wave * 2; spawnTimer = 1.2; gold += 45; WS_SFX.play('coin'); updateHud(); }
      else { won = true; WS_SFX.play('victory'); updateHud(); }
    }

    for (let i = enemies.length - 1; i >= 0; i--) {
      const en = enemies[i];
      if (en.slowT > 0) en.slowT -= dt;
      const target = CFG.path[en.wp];
      const dx = target[0] - en.x, dy = target[1] - en.y;
      const d = Math.hypot(dx, dy);
      const sp = en.speed * (en.slowT > 0 ? 0.5 : 1.0);
      if (d < 8) {
        en.wp++;
        if (en.wp >= CFG.path.length) {
          enemies.splice(i, 1);
          lives = Math.max(0, lives - 1);
          WS_SFX.play('fail');
          updateHud();
        }
      } else {
        en.x += (dx / d) * sp * dt;
        en.y += (dy / d) * sp * dt;
      }
    }

    for (const p of pads) {
      if (!p.tower) continue;
      p.cd = Math.max(0, p.cd - dt);
      if (p.cd <= 0) {
        const target = enemies.find((e) => Math.hypot(e.x - p.x, e.y - p.y) <= p.tower.range);
        if (target) {
          bullets.push({ x: p.x, y: p.y, target, dmg: p.tower.dmg, slow: p.tower.slow || 0, color: p.tower.color });
          p.cd = p.tower.rate;
          WS_SFX.play('bank');
        }
      }
    }

    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      if (!enemies.includes(b.target)) { bullets.splice(i, 1); continue; }
      const dx = b.target.x - b.x, dy = b.target.y - b.y;
      const d = Math.hypot(dx, dy);
      if (d < 16) {
        b.target.hp -= b.dmg;
        if (b.slow) b.target.slowT = 2.0;
        if (b.target.hp <= 0) {
          enemies.splice(enemies.indexOf(b.target), 1);
          gold += 18;
          WS_SFX.play('stomp');
          updateHud();
        }
        bullets.splice(i, 1);
      } else {
        b.x += (dx / d) * 460 * dt;
        b.y += (dy / d) * 460 * dt;
      }
    }
  }

  function draw() {
    const t = CFG.theme;
    ctx.fillStyle = t.bg || '#14532d';
    ctx.fillRect(0, 0, W, H);

    // Road path
    ctx.strokeStyle = t.road || '#a16207';
    ctx.lineWidth = 54;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    CFG.path.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
    ctx.stroke();

    // Keep at end of path
    const end = CFG.path[CFG.path.length - 1];
    ctx.fillStyle = '#475569';
    ctx.fillRect(end[0] - 28, end[1] - 42, 56, 84);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(end[0] - 12, end[1] - 12, 24, 24);

    // Build pads & towers
    pads.forEach((p, i) => {
      ctx.fillStyle = p.tower ? p.tower.color : '#334155';
      ctx.beginPath(); ctx.arc(p.x, p.y, 26, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = i === selectedPad ? '#fde047' : '#94a3b8';
      ctx.lineWidth = i === selectedPad ? 4 : 2;
      ctx.stroke();
    });

    // Enemies
    for (const en of enemies) {
      ctx.fillStyle = en.slowT > 0 ? '#60a5fa' : '#ef4444';
      ctx.beginPath(); ctx.arc(en.x, en.y, 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(en.x - 16, en.y - 24, 32, 5);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(en.x - 16, en.y - 24, 32 * Math.max(0, en.hp / en.maxHp), 5);
    }

    for (const b of bullets) {
      ctx.fillStyle = b.color;
      ctx.beginPath(); ctx.arc(b.x, b.y, 6, 0, Math.PI * 2); ctx.fill();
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

export function buildTowerDefenseGodot(recipe) {
  const title = String(recipe.title).replace(/"/g, "'");
  const mainGd = `extends Node3D
## Wishsmith Arcade — Tower Defense 3D (Godot 4.4.1, Grounded y=0, Procedural Audio)

var sfx: Node
var hud_label: Label
var towers: Array[MeshInstance3D] = []
var enemies: Array[MeshInstance3D] = []
var gold := 120
var kills := 0
var spawn_t := 0.8

func _ready() -> void:
	_setup_env()
	_build_map()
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

func _build_map() -> void:
	_add_box(Vector3(0, -0.35, 0), Vector3(20.0, 0.7, 12.0), Color("#15803d"))
	_add_box(Vector3(7.5, 1.2, 0), Vector3(2.4, 2.4, 2.4), Color("#475569"))
	for tx in [-3.5, 1.5]:
		var t := MeshInstance3D.new()
		var bm := BoxMesh.new()
		bm.size = Vector3(1.1, 1.8, 1.1)
		var mat := StandardMaterial3D.new()
		mat.albedo_color = Color("#38bdf8")
		bm.material = mat
		t.mesh = bm
		t.position = Vector3(tx, 0.9, -2.5)
		add_child(t)
		towers.append(t)

func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_label = Label.new()
	hud_label.position = Vector2(20, 16)
	hud_label.text = "${title} — Gold: 120 | SPACE: Build Tower"
	cl.add_child(hud_label)

func _physics_process(delta: float) -> void:
	spawn_t -= delta
	if spawn_t <= 0.0 and enemies.size() < 5:
		spawn_t = 1.6
		var e := MeshInstance3D.new()
		var sm := SphereMesh.new()
		sm.radius = 0.4
		sm.height = 0.8
		var mat := StandardMaterial3D.new()
		mat.albedo_color = Color("#ef4444")
		sm.material = mat
		e.mesh = sm
		e.position = Vector3(-8.5, 0.4, 0.0)
		add_child(e)
		enemies.append(e)

	if Input.is_action_just_pressed("jump") and gold >= 50:
		gold -= 50
		var t := MeshInstance3D.new()
		var bm := BoxMesh.new()
		bm.size = Vector3(1.1, 1.8, 1.1)
		var mat := StandardMaterial3D.new()
		mat.albedo_color = Color("#f97316")
		bm.material = mat
		t.mesh = bm
		t.position = Vector3(-1.0 + towers.size() * 1.8, 0.9, 2.5)
		add_child(t)
		towers.append(t)
		if sfx: sfx.play_sfx("putt")
		hud_label.text = "${title} — Gold: %d | Defeated: %d" % [gold, kills]

	for e in enemies:
		if e.visible:
			e.position.x += delta * 2.4
			if e.position.x > 6.5:
				e.position.x = -8.5
				kills += 1
				if sfx: sfx.play_sfx("stomp")
`;
  return { mainGd };
}
