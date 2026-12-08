// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
/**
 * Wishsmith Arcade — Wave 2 Genre Kit 4: kart_racer
 * Features: Drift-boost sparks, turbo pads, 3-lap timer, 3 AI rivals, live 60Hz Passport Dual-Loop hook.
 * Dual-Target: HTML5 Canvas (ZzFX) + Godot 4.4.1 3D (AudioStreamGenerator) + passport.json
 */
import { ZZFX_INLINE_SNIPPET } from '../scripts/zzfx.js';

export function buildKartRacerPassport(recipe) {
  return {
    schema: 'wishsmith.passport_hook/1',
    game_id: recipe.id,
    genre: 'kart_racer',
    mode: 'dual_loop_realtime',
    ws_port_default: 47812,
    telemetry_hz: 2,
    reflex_hz: 60,
    allowed_actions: ['set_race_strategy', 'steer_target', 'trigger_boost', 'chat_callout'],
    rollback_supported: false,
  };
}

export function buildKartRacerWeb(recipe) {
  const title = recipe.title;
  const dataJson = JSON.stringify({
    id: recipe.id,
    title,
    theme: recipe.theme || {},
    waypoints: recipe.waypoints || [
      [300, 190], [980, 190], [1080, 360], [980, 540], [300, 540], [200, 360],
    ],
    boosts: recipe.boosts || [[640, 190], [640, 540]],
    laps: recipe.laps || 3,
  });

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="wishsmith-kid-safe" content="true" />
  <title>${title} — Wishsmith Arcade Kart Racer</title>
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
  <div id="hud-tl" data-hud="true"><div class="t">${title}</div><div class="s" id="sub-box">Lap 1 / 3 · Drift with SPACE for Turbo!</div></div>
  <div id="score-box" data-hud="true">1st / 4 · 0.0s</div>
  <div id="hint-box" data-hud="true">W/Up: Accelerate · A/D or Left/Right: Steer · Hold SPACE: Drift-Boost · R: Restart Race</div>
  <script src="./game.js"></script>
</body>
</html>`;

  const js = `(() => {
  ${ZZFX_INLINE_SNIPPET}
  const CFG = ${dataJson};
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const subBox = document.getElementById('sub-box');
  const scoreBox = document.getElementById('score-box');
  const W = 1280, H = 720;
  const WPS = CFG.waypoints;

  let karts = [];
  let particles = [];
  let raceTime = 0;
  let finished = false;
  let flashAlpha = 0;
  let flashColor = '#fde047';
  let prevPadBtn = false;
  const keys = new Set();

  function pollGamepad() {
    const out = { ax: 0, ay: 0, up: false, down: false, left: false, right: false, action: false, justPressed: false, justReleased: false };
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
    out.justReleased = !out.action && prevPadBtn;
    prevPadBtn = out.action;
    return out;
  }

  function initRace() {
    raceTime = 0;
    finished = false;
    flashAlpha = 0;
    particles = [];
    const cols = ['#38bdf8', '#ef4444', '#facc15', '#4ade80'];
    const names = ['You', 'Turbo', 'Blaze', 'Sprout'];
    const p0 = WPS[0], p1 = WPS[1];
    const startAng = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
    karts = cols.map((color, i) => ({
      name: names[i],
      color,
      isHuman: i === 0,
      x: p0[0] - Math.cos(startAng) * (i * 28) + (i % 2 ? 18 : -18),
      y: p0[1] - Math.sin(startAng) * (i * 28) + (i % 2 ? -16 : 16),
      angle: startAng,
      speed: 0,
      wp: 1,
      lap: 1,
      driftCharge: 0,
      boostTimer: 0,
      aiSpeed: 245 + i * 16,
      progress: 0,
    }));
  }

  // Live Passport Dual-Loop hook for Session 4
  window.__WISHSMITH_PASSPORT__ = {
    getTelemetry: () => ({
      raceTime: Number(raceTime.toFixed(2)),
      finished,
      karts: karts.map((k) => ({ name: k.name, x: Math.round(k.x), y: Math.round(k.y), lap: k.lap, speed: Math.round(k.speed) })),
    }),
    triggerBoost: (idx = 0) => { if (karts[idx]) { karts[idx].boostTimer = 0.85; WS_SFX.play('boost'); } },
  };

  function spark(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 40 + Math.random() * 140;
      particles.push({ x, y, vx: Math.cos(a)*sp, vy: Math.sin(a)*sp, life: 0.38, color });
    }
  }

  function releaseDriftBoost() {
    if (karts[0] && karts[0].driftCharge > 0.45) {
      karts[0].boostTimer = 0.9;
      karts[0].driftCharge = 0;
      flashAlpha = 0.24;
      flashColor = '#fde047';
      WS_SFX.play('boost');
      spark(karts[0].x, karts[0].y, '#fde047', 16);
      if (window.WS_JUICE) {
        window.WS_JUICE.shake(5, 0.14);
        window.WS_JUICE.popup(karts[0].x, karts[0].y - 26, 'DRIFT BOOST!', '#fde047');
      }
    }
  }

  window.addEventListener('keydown', (e) => {
    WS_SFX.unlock();
    keys.add(e.code);
    if (e.code === 'KeyR') initRace();
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space' || e.code === 'ShiftLeft') {
      releaseDriftBoost();
    }
    keys.delete(e.code);
  });

  function step(dt) {
    const gp = pollGamepad();
    if (gp.justPressed) WS_SFX.unlock();
    if (gp.justReleased) releaseDriftBoost();
    if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 1.1);
    if (!finished) raceTime += dt;
    for (const k of karts) {
      if (k.boostTimer > 0) k.boostTimer -= dt;
      const targetWp = WPS[k.wp];
      const dx = targetWp[0] - k.x, dy = targetWp[1] - k.y;
      if (Math.hypot(dx, dy) < 88) {
        k.wp = (k.wp + 1) % WPS.length;
        if (k.wp === 1) {
          k.lap++;
          if (k.isHuman) {
            WS_SFX.play('coin', 1.2);
            flashAlpha = 0.22;
            flashColor = '#38bdf8';
            if (k.lap > CFG.laps) {
              finished = true;
              WS_SFX.play('victory');
              if (window.WS_JUICE) {
                window.WS_JUICE.shake(7, 0.2);
                window.WS_JUICE.popup(k.x, k.y - 34, 'FINISH!!', '#fde047');
                window.WS_JUICE.saveBest(Math.max(1, Math.round(10000 / Math.max(1, raceTime))));
              }
            } else if (window.WS_JUICE) {
              window.WS_JUICE.shake(4, 0.12);
              window.WS_JUICE.popup(k.x, k.y - 30, 'LAP ' + k.lap + '!', '#38bdf8');
            }
          }
        }
      }

      if (k.isHuman && !finished) {
        const accel = keys.has('ArrowUp') || keys.has('KeyW') || gp.up || gp.ay < -0.22;
        const brake = keys.has('ArrowDown') || keys.has('KeyS') || gp.down || gp.ay > 0.22;
        const left = keys.has('ArrowLeft') || keys.has('KeyA') || gp.left || gp.ax < -0.22;
        const right = keys.has('ArrowRight') || keys.has('KeyD') || gp.right || gp.ax > 0.22;
        const drift = keys.has('Space') || keys.has('ShiftLeft') || gp.action;
        const maxSp = k.boostTimer > 0 ? 445 : 315;
        if (accel) k.speed = Math.min(maxSp, k.speed + 360 * dt);
        else if (brake) k.speed = Math.max(-90, k.speed - 380 * dt);
        else k.speed *= Math.pow(0.96, dt * 60);

        const turnRate = drift ? 3.5 : 2.65;
        if (left) k.angle -= turnRate * dt;
        if (right) k.angle += turnRate * dt;
        if (drift && (left || right) && k.speed > 150) {
          k.driftCharge = Math.min(1.2, k.driftCharge + dt);
          if (Math.random() < 0.4) spark(k.x, k.y, k.driftCharge > 0.45 ? '#fde047' : '#38bdf8', 2);
        } else if (!drift) {
          k.driftCharge = 0;
        }
      } else {
        const desired = Math.atan2(dy, dx);
        let diff = desired - k.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        k.angle += Math.max(-3.2 * dt, Math.min(3.2 * dt, diff));
        const maxSp = k.boostTimer > 0 ? k.aiSpeed + 110 : k.aiSpeed;
        k.speed = Math.min(maxSp, k.speed + 260 * dt);
      }

      k.x += Math.cos(k.angle) * k.speed * dt;
      k.y += Math.sin(k.angle) * k.speed * dt;
      k.x = Math.max(50, Math.min(W - 50, k.x));
      k.y = Math.max(85, Math.min(H - 65, k.y));

      for (const bp of CFG.boosts) {
        if (Math.hypot(k.x - bp[0], k.y - bp[1]) < 34 && k.boostTimer <= 0.1) {
          k.boostTimer = 0.75;
          if (k.isHuman) {
            WS_SFX.play('boost');
            flashAlpha = 0.2;
            flashColor = '#fb923c';
            if (window.WS_JUICE) {
              window.WS_JUICE.shake(6, 0.18);
              window.WS_JUICE.popup(k.x, k.y - 28, 'TURBO BOOST!', '#fde047');
            }
          }
          spark(k.x, k.y, '#fb923c', 12);
        }
      }
      k.progress = k.lap * 1000 + k.wp * 100 - Math.hypot(dx, dy) * 0.1;
    }

    particles = particles.filter((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; return p.life > 0; });

    const rank = [...karts].sort((a, b) => b.progress - a.progress).findIndex((k) => k.isHuman) + 1;
    const ord = ['1st', '2nd', '3rd', '4th'][rank - 1] || '1st';
    scoreBox.textContent = ord + ' / 4 · ' + raceTime.toFixed(1) + 's';
    subBox.textContent = finished
      ? 'FINISH! Placed ' + ord + ' in ' + raceTime.toFixed(1) + 's · Press R to Race Again'
      : 'Lap ' + Math.min(CFG.laps, karts[0].lap) + ' / ' + CFG.laps + (karts[0].boostTimer > 0 ? ' · TURBO BOOST!!' : '');
  }

  function draw(dt) {
    const shook = window.WS_JUICE ? window.WS_JUICE.beginFrame(ctx, dt || 0.016) : false;
    const t = CFG.theme;
    ctx.fillStyle = t.grass || '#15803d';
    ctx.fillRect(0, 0, W, H);
    // Center infield Pantry mascot spectators!
    window.WS_SPRITES?.draw(ctx, 0, 560, 360, 84, false, Math.sin(raceTime * 4) * 3);
    window.WS_SPRITES?.draw(ctx, 1, 720, 360, 84, true, Math.cos(raceTime * 4) * 3);

    // Draw closed circuit asphalt + curbs
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    WPS.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
    ctx.closePath();
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.4)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    ctx.strokeStyle = t.curb || '#ef4444';
    ctx.lineWidth = 114;
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = t.road || '#334155';
    ctx.lineWidth = 96;
    ctx.stroke();
    ctx.setLineDash([20, 18]);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.setLineDash([]);

    // Start/Finish checkered strip
    const s = WPS[0];
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(s[0] - 8, s[1] - 48, 16, 96);
    ctx.fillStyle = '#0f172a';
    for (let y = -48; y < 48; y += 16) ctx.fillRect(s[0] - 8 + ((y/16)%2 ? 8 : 0), s[1] + y, 8, 8);

    // Turbo boost pads
    for (const bp of CFG.boosts) {
      ctx.save();
      ctx.shadowColor = 'rgba(249,115,22,0.55)';
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#f97316';
      ctx.beginPath(); ctx.roundRect(bp[0] - 24, bp[1] - 18, 48, 36, 8); ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 18px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('>>', bp[0], bp[1] + 6);
    }

    // Karts
    for (const k of karts) {
      ctx.save();
      ctx.translate(k.x, k.y);
      ctx.rotate(k.angle);
      if (k.boostTimer > 0) {
        ctx.strokeStyle = 'rgba(253,224,71,0.75)';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(-2, 0, 25, 18, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.shadowColor = 'rgba(15,23,42,0.45)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 4;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-16, -15, 10, 5); ctx.fillRect(6, -15, 10, 5);
      ctx.fillRect(-16, 10, 10, 5); ctx.fillRect(6, 10, 10, 5);
      ctx.fillStyle = k.color;
      ctx.beginPath(); ctx.roundRect(-18, -12, 36, 24, 6); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    for (const p of particles) {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.max(0, p.life * 2.5);
      ctx.fillRect(p.x - 3, p.y - 3, 6, 6);
    }
    ctx.globalAlpha = 1;

    // Subtle vignette + boost/lap flash feedback
    const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, H * 0.35, W * 0.5, H * 0.5, W * 0.65);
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
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    step(dt);
    draw(dt);
    requestAnimationFrame(loop);
  }
  initRace();
  requestAnimationFrame(loop);
})();`;

  return { html, js };
}

export function buildKartRacerGodot(recipe) {
  const title = String(recipe.title).replace(/"/g, "'");
  const roadHex = recipe.theme?.road || '#334155';
  const mainGd = `extends Node3D
## Wishsmith Arcade — Kart Racer 3D (Godot 4.4.1, Grounded y=0, Procedural Audio)

var kart: CharacterBody3D
var cam: Camera3D
var sfx: Node
var hud_label: Label
var rivals: Array[MeshInstance3D] = []
var speed := 0.0
var yaw := 0.0
var boost_t := 0.0

func _ready() -> void:
	_setup_env()
	_build_track()
	_build_karts()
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

	cam = Camera3D.new()
	cam.position = Vector3(0.0, 6.0, 12.0)
	cam.current = true
	add_child(cam)
	cam.look_at(Vector3.ZERO)

func _build_track() -> void:
	var body := StaticBody3D.new()
	body.position = Vector3(0, -0.35, 0)
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(36.0, 0.7, 26.0)
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("${roadHex}")
	bm.material = mat
	mi.mesh = bm
	body.add_child(mi)
	var cs := CollisionShape3D.new()
	var sh := BoxShape3D.new()
	sh.size = Vector3(36.0, 0.7, 26.0)
	cs.shape = sh
	body.add_child(cs)
	add_child(body)

func _build_karts() -> void:
	kart = CharacterBody3D.new()
	kart.position = Vector3(0.0, 0.4, 8.0)
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(1.2, 0.8, 1.8)
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#38bdf8")
	bm.material = mat
	mi.mesh = bm
	kart.add_child(mi)
	var cs := CollisionShape3D.new()
	var sh := BoxShape3D.new()
	sh.size = Vector3(1.2, 0.8, 1.8)
	cs.shape = sh
	kart.add_child(cs)
	add_child(kart)

	var rcols := [Color("#ef4444"), Color("#facc15"), Color("#4ade80")]
	for i in range(3):
		var r := MeshInstance3D.new()
		var rb := BoxMesh.new()
		rb.size = Vector3(1.1, 0.75, 1.7)
		var rmat := StandardMaterial3D.new()
		rmat.albedo_color = rcols[i]
		rb.material = rmat
		r.mesh = rb
		r.position = Vector3(-4.0 + i * 4.0, 0.38, -6.0)
		add_child(r)
		rivals.append(r)

func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_label = Label.new()
	hud_label.position = Vector2(20, 16)
	hud_label.text = "${title} — W/S: Drive · A/D: Steer · SPACE: Turbo Boost"
	cl.add_child(hud_label)

func _physics_process(delta: float) -> void:
	if boost_t > 0.0:
		boost_t -= delta
	var throttle := Input.get_axis("move_back", "move_forward")
	var steer := Input.get_axis("move_right", "move_left")
	if Input.is_action_just_pressed("jump"):
		boost_t = 0.8
		if sfx: sfx.play_sfx("jump")
	var max_s := 16.0 if boost_t > 0.0 else 10.5
	speed = move_toward(speed, throttle * max_s, 18.0 * delta)
	yaw += steer * 2.2 * delta
	kart.rotation.y = yaw
	var fwd := Vector3(-sin(yaw), 0.0, -cos(yaw))
	kart.velocity.x = fwd.x * speed
	kart.velocity.z = fwd.z * speed
	if not kart.is_on_floor():
		kart.velocity.y -= 20.0 * delta
	kart.move_and_slide()
	kart.position.x = clampf(kart.position.x, -16.5, 16.5)
	kart.position.z = clampf(kart.position.z, -11.5, 11.5)

	var t := Time.get_ticks_msec() * 0.001
	for i in range(rivals.size()):
		var ang := t * (0.75 + i * 0.12) + i * 2.1
		rivals[i].position = Vector3(cos(ang) * 11.0, 0.38, sin(ang) * 7.5)
		rivals[i].rotation.y = -ang

	cam.position = cam.position.lerp(kart.position - fwd * 8.5 + Vector3(0, 4.8, 0), delta * 5.0)
	cam.look_at(kart.position + Vector3(0, 0.5, 0))
`;
  return { mainGd };
}
