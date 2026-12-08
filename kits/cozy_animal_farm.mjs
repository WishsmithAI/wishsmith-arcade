// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
/**
 * Wishsmith Arcade — Wave 2 Genre Kit 5: cozy_animal_farm
 * Features: Wandering living animals (Cow, Sheep, Koala, Rain Frog, Pig), petting hearts,
 *           3-stage crop beds (Water -> Sprout -> Harvest), cozy barn, ZzFX chimes, Passport hook.
 */
import { ZZFX_INLINE_SNIPPET } from '../scripts/zzfx.js';

export function buildCozyFarmPassport(recipe) {
  return {
    schema: 'wishsmith.passport_hook/1',
    game_id: recipe.id,
    genre: 'cozy_animal_farm',
    mode: 'world_builder',
    ws_port_default: 47812,
    telemetry_hz: 2,
    reflex_hz: 30,
    allowed_actions: ['move_to', 'pet_animal', 'tend_crop', 'chat_callout'],
    rollback_supported: true,
    atomic_backup_required: true,
  };
}

export function buildCozyFarmWeb(recipe) {
  const title = recipe.title;
  const dataJson = JSON.stringify({
    id: recipe.id,
    title,
    theme: recipe.theme || {},
    animals: recipe.animals || [
      { name: 'Clover Cow', species: 'cow', color: '#f8fafc', spot: '#1e293b', x: 420, y: 290 },
      { name: 'Koko Koala', species: 'koala', color: '#94a3b8', spot: '#475569', x: 760, y: 260 },
      { name: 'Puddles Frog', species: 'rain_frog', color: '#84cc16', spot: '#3f6212', x: 640, y: 470 },
      { name: 'Woolly Sheep', species: 'sheep', color: '#fef9c3', spot: '#78350f', x: 920, y: 420 },
    ],
  });

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="wishsmith-kid-safe" content="true" />
  <title>${title} — Wishsmith Cozy Animal Farm</title>
  <style>
    * { box-sizing:border-box; margin:0; padding:0; }
    html, body { width:100%; height:100%; overflow:hidden; background:#064e3b; font-family:system-ui,-apple-system,Segoe UI,sans-serif; color:#f8fafc; }
    canvas { display:block; width:1280px; height:720px; }
    #hud-tl { position:fixed; top:14px; left:18px; background:rgba(15,23,42,0.88); border:2px solid rgba(74,222,128,0.8); border-radius:12px; padding:8px 16px; }
    #hud-tl .t { font-size:19px; font-weight:800; color:#fef08a; }
    #hud-tl .s { font-size:13px; color:#bbf7d0; }
    #score-box { position:fixed; top:14px; right:18px; background:rgba(15,23,42,0.88); border:2px solid rgba(251,191,36,0.85); border-radius:12px; padding:10px 18px; font-size:18px; font-weight:800; color:#fde047; }
    #hint-box { position:fixed; bottom:14px; left:180px; right:180px; text-align:center; background:rgba(15,23,42,0.86); border-radius:10px; padding:9px 16px; font-size:15px; color:#e2e8f0; }
  </style>
</head>
<body>
  <canvas id="game-canvas" width="1280" height="720"></canvas>
  <div id="hud-tl" data-hud="true"><div class="t">${title}</div><div class="s" id="sub-box">Pet happy animals &amp; harvest sunny crops!</div></div>
  <div id="score-box" data-hud="true">Hearts: 0 · Harvest: 0</div>
  <div id="hint-box" data-hud="true">WASD / Arrows: Walk · SPACE / E: Pet Animal or Tend Crop · R: Reset Farm</div>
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

  let player, animals, plots, particles, hearts, harvest;
  let flashAlpha = 0;
  let flashColor = '#f472b6';
  let prevPadBtn = false;
  const keys = new Set();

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
    player = { x: 260, y: 380, speed: 260 };
    animals = CFG.animals.map((a) => ({ ...a, tx: a.x, ty: a.y, wait: 1.5, happy: 0 }));
    plots = [];
    for (let i = 0; i < 6; i++) {
      plots.push({ x: 240 + (i % 3) * 115, y: 470 + Math.floor(i / 3) * 90, stage: 0 });
    }
    particles = [];
    hearts = 0;
    harvest = 0;
    flashAlpha = 0;
    updateHud();
  }

  function updateHud() {
    scoreBox.textContent = 'Hearts: ' + hearts + ' · Harvest: ' + harvest;
  }

  function burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 40 + Math.random() * 130;
      particles.push({ x, y, vx: Math.cos(a)*sp, vy: Math.sin(a)*sp - 40, life: 0.7, color });
    }
  }

  function interact() {
    WS_SFX.unlock();
    for (const a of animals) {
      if (Math.hypot(player.x - a.x, player.y - a.y) < 75) {
        a.happy = 2.0;
        hearts++;
        flashAlpha = 0.16;
        flashColor = '#f472b6';
        WS_SFX.play('coin', 1.15);
        burst(a.x, a.y - 18, '#f472b6', 12);
        if (window.WS_JUICE) {
          window.WS_JUICE.popup(a.x, a.y - 42, '+1 Heart!', '#f472b6');
          window.WS_JUICE.shake(3, 0.1);
          window.WS_JUICE.saveBest(hearts + harvest * 3);
        }
        subBox.textContent = a.name + ' loves you! (+1 Heart)';
        updateHud();
        return;
      }
    }
    for (const p of plots) {
      if (Math.hypot(player.x - (p.x + 42), player.y - (p.y + 30)) < 70) {
        p.stage++;
        if (p.stage >= 3) {
          p.stage = 0;
          harvest++;
          flashAlpha = 0.2;
          flashColor = '#fde047';
          WS_SFX.play('victory');
          burst(p.x + 42, p.y + 20, '#facc15', 14);
          if (window.WS_JUICE) {
            window.WS_JUICE.popup(p.x + 42, p.y - 8, '+1 Harvest!', '#fde047');
            window.WS_JUICE.shake(4, 0.12);
            window.WS_JUICE.saveBest(hearts + harvest * 3);
          }
          subBox.textContent = 'Fresh Harvest Collected! (+1 Basket)';
        } else {
          WS_SFX.play('jump');
          burst(p.x + 42, p.y + 20, '#38bdf8', 7);
          subBox.textContent = p.stage === 1 ? 'Watered seedlings!' : 'Crops are blooming!';
        }
        updateHud();
        return;
      }
    }
  }

  window.addEventListener('keydown', (e) => {
    WS_SFX.unlock();
    keys.add(e.code);
    if (e.code === 'Space' || e.code === 'KeyE') interact();
    if (e.code === 'KeyR') reset();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));

  function step(dt) {
    const gp = pollGamepad();
    if (gp.justPressed) interact();
    if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 1.1);
    let ax = 0, ay = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA') || gp.left) ax -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD') || gp.right) ax += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW') || gp.up) ay -= 1;
    if (keys.has('ArrowDown') || keys.has('KeyS') || gp.down) ay += 1;
    if (gp.ax !== 0) ax += gp.ax;
    if (gp.ay !== 0) ay += gp.ay;
    const len = Math.hypot(ax, ay);
    if (len > 0) {
      player.x = Math.max(70, Math.min(W - 70, player.x + (ax / len) * player.speed * dt));
      player.y = Math.max(120, Math.min(H - 70, player.y + (ay / len) * player.speed * dt));
    }

    for (const a of animals) {
      if (a.happy > 0) a.happy -= dt;
      const d = Math.hypot(a.tx - a.x, a.ty - a.y);
      if (d < 10) {
        a.wait -= dt;
        if (a.wait <= 0) {
          a.tx = 320 + Math.random() * 760;
          a.ty = 190 + Math.random() * 380;
          a.wait = 1.5 + Math.random() * 2.5;
        }
      } else {
        a.x += ((a.tx - a.x) / d) * 62 * dt;
        a.y += ((a.ty - a.y) / d) * 62 * dt;
      }
    }
    particles = particles.filter((pt) => { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt; return pt.life > 0; });
  }

  let animTime = 0;
  function draw(dt) {
    animTime += dt || 0.016;
    const shook = window.WS_JUICE ? window.WS_JUICE.beginFrame(ctx, dt || 0.016) : false;
    const t = CFG.theme;
    ctx.fillStyle = t.meadow || '#4ade80';
    ctx.fillRect(0, 0, W, H);
    // Warm sunlit pasture patch with soft drop-shadow
    ctx.save();
    ctx.shadowColor = 'rgba(6,78,59,0.28)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = t.pasture || '#86efac';
    ctx.beginPath(); ctx.roundRect(120, 120, 1040, 520, 36); ctx.fill();
    ctx.restore();

    // Cozy Red Barn
    ctx.save();
    ctx.shadowColor = 'rgba(15,23,42,0.3)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(140, 145, 160, 110);
    ctx.restore();
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath(); ctx.moveTo(125, 145); ctx.lineTo(220, 95); ctx.lineTo(315, 145); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(195, 200, 50, 55);

    // Crop Plots
    for (const p of plots) {
      const nearPlot = Math.hypot(player.x - (p.x + 42), player.y - (p.y + 30)) < 70;
      ctx.save();
      ctx.shadowColor = 'rgba(15,23,42,0.28)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 4;
      ctx.fillStyle = '#78350f';
      ctx.beginPath(); ctx.roundRect(p.x, p.y, 88, 60, 10); ctx.fill();
      ctx.restore();
      if (nearPlot) {
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.roundRect(p.x - 2, p.y - 2, 92, 64, 12); ctx.stroke();
      }
      if (p.stage === 1) {
        ctx.fillStyle = '#22c55e';
        ctx.beginPath(); ctx.arc(p.x + 44, p.y + 30, 14, 0, Math.PI * 2); ctx.fill();
      } else if (p.stage === 2) {
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.arc(p.x + 44, p.y + 30, 20, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Living Animals (Real Pantry Transparent PNG Sprites + bouncy animation!)
    for (let idx = 0; idx < animals.length; idx++) {
      const a = animals[idx];
      const nearAnimal = Math.hypot(player.x - a.x, player.y - a.y) < 75;
      const bob = Math.sin(animTime * (a.happy > 0 ? 11 : 4.5) + idx * 1.7) * (a.happy > 0 ? 7 : 3);
      const flip = a.tx < a.x;
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath(); ctx.ellipse(a.x, a.y + 24, 28, 10, 0, 0, Math.PI * 2); ctx.fill();
      if (nearAnimal) {
        ctx.strokeStyle = 'rgba(244,114,182,0.85)';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(a.x, a.y + 24, 34, 14, 0, 0, Math.PI * 2); ctx.stroke();
      }
      const drewSprite = window.WS_SPRITES?.draw(ctx, a.species || idx, a.x, a.y - 4, 78, flip, bob);
      if (!drewSprite) {
        ctx.fillStyle = a.color;
        ctx.beginPath(); ctx.arc(a.x, a.y + bob, 22, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = a.spot;
        ctx.beginPath(); ctx.arc(a.x - 8, a.y - 6 + bob, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(a.x + 4, a.y - 5 + bob, 4, 4);
        ctx.fillRect(a.x + 12, a.y - 5 + bob, 4, 4);
      }
      ctx.fillStyle = 'rgba(15,23,42,0.72)';
      ctx.beginPath(); ctx.roundRect(a.x - 52, a.y - 56, 104, 18, 9); ctx.fill();
      ctx.fillStyle = a.happy > 0 ? '#fbcfe8' : '#f8fafc';
      ctx.font = 'bold 11px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(a.happy > 0 ? '♥ ' + a.name : a.name, a.x, a.y - 43);
    }

    // Farmer Player
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath(); ctx.ellipse(player.x, player.y + 20, 20, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.shadowColor = 'rgba(15,23,42,0.3)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = '#2563eb';
    ctx.beginPath(); ctx.arc(player.x, player.y, 20, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#fde047';
    ctx.beginPath(); ctx.ellipse(player.x, player.y - 12, 22, 8, 0, 0, Math.PI * 2); ctx.fill();

    for (const pt of particles) {
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = Math.max(0, pt.life * 1.4);
      ctx.fillRect(pt.x - 3, pt.y - 3, 6, 6);
    }
    ctx.globalAlpha = 1;

    // Subtle sunlit vignette + heart/harvest flash
    const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, H * 0.36, W * 0.5, H * 0.5, W * 0.65);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(6,78,59,0.28)');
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
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    step(dt);
    draw(dt);
    requestAnimationFrame(loop);
  }
  reset();
  requestAnimationFrame(loop);
})();`;

  return { html, js };
}

export function buildCozyFarmGodot(recipe) {
  const title = String(recipe.title).replace(/"/g, "'");
  const mainGd = `extends Node3D
## Wishsmith Arcade — Cozy Animal Farm 3D (Godot 4.4.1, Grounded y=0, Procedural Audio)

var player: CharacterBody3D
var animals: Array[MeshInstance3D] = []
var sfx: Node
var hud_label: Label
var hearts := 0

func _ready() -> void:
	_setup_env()
	_build_farm()
	_build_player()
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
	sun.rotation_degrees = Vector3(-45, 35, 0)
	sun.light_energy = 1.25
	add_child(sun)

	var cam := Camera3D.new()
	cam.position = Vector3(0.0, 10.5, 12.0)
	cam.current = true
	add_child(cam)
	cam.look_at(Vector3.ZERO)

func _add_grounded_box(pos: Vector3, sz: Vector3, col: Color) -> void:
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

func _build_farm() -> void:
	_add_grounded_box(Vector3(0, -0.35, 0), Vector3(22.0, 0.7, 16.0), Color("#4ade80"))
	_add_grounded_box(Vector3(-6.5, 1.5, -4.5), Vector3(4.0, 3.0, 3.2), Color("#b91c1c"))
	var acols := [Color("#f8fafc"), Color("#94a3b8"), Color("#84cc16"), Color("#fef08a")]
	var apos := [Vector3(-2, 0.45, -1), Vector3(3, 0.45, -2), Vector3(4, 0.45, 2.5), Vector3(-3, 0.45, 3)]
	for i in range(4):
		var a := MeshInstance3D.new()
		var sm := SphereMesh.new()
		sm.radius = 0.45
		sm.height = 0.9
		var mat := StandardMaterial3D.new()
		mat.albedo_color = acols[i]
		sm.material = mat
		a.mesh = sm
		a.position = apos[i]
		add_child(a)
		animals.append(a)

func _build_player() -> void:
	player = CharacterBody3D.new()
	player.position = Vector3(0.0, 0.55, 2.0)
	var mi := MeshInstance3D.new()
	var cap := CapsuleMesh.new()
	cap.radius = 0.36
	cap.height = 1.1
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#2563eb")
	cap.material = mat
	mi.mesh = cap
	player.add_child(mi)
	var cs := CollisionShape3D.new()
	var sh := CapsuleShape3D.new()
	sh.radius = 0.36
	sh.height = 1.1
	cs.shape = sh
	player.add_child(cs)
	add_child(player)

func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_label = Label.new()
	hud_label.position = Vector2(20, 16)
	hud_label.text = "${title} — Hearts: 0 | WASD: Walk · SPACE: Pet"
	cl.add_child(hud_label)

func _physics_process(delta: float) -> void:
	player.velocity.x = Input.get_axis("move_left", "move_right") * 6.0
	player.velocity.z = Input.get_axis("move_forward", "move_back") * 6.0
	if not player.is_on_floor():
		player.velocity.y -= 20.0 * delta
	player.move_and_slide()
	if Input.is_action_just_pressed("jump"):
		for a in animals:
			if a.position.distance_to(player.position) < 2.2:
				hearts += 1
				if sfx: sfx.play_sfx("coin")
				hud_label.text = "${title} — Hearts: %d" % hearts
`;
  return { mainGd };
}
