// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
/**
 * Wishsmith Arcade — Wave 1 Genre Kit 1: mini_golf
 * Dual-Target Compiler: HTML5 Canvas (ZzFX) + Godot 4.4.1 3D (AudioStreamGenerator) + passport.json
 */
import { ZZFX_INLINE_SNIPPET } from '../scripts/zzfx.js';

export function buildMiniGolfPassport(recipe) {
  return {
    schema: 'wishsmith.passport_hook/1',
    game_id: recipe.id,
    genre: 'mini_golf',
    mode: 'turn_based_tactical',
    ws_port_default: 47812,
    telemetry_hz: 2,
    reflex_hz: 30,
    allowed_actions: ['aim_angle', 'putt_power', 'reset_hole', 'chat_callout'],
    rollback_supported: false,
  };
}

export function buildMiniGolfWeb(recipe) {
  const title = recipe.title;
  const theme = recipe.theme || {};
  const holes = recipe.holes || [];
  const dataJson = JSON.stringify({ id: recipe.id, title, theme, holes });

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="wishsmith-kid-safe" content="true" />
  <title>${title} — Wishsmith Arcade Mini-Golf</title>
  <style>
    * { box-sizing:border-box; margin:0; padding:0; }
    html, body { width:100%; height:100%; overflow:hidden; background:#0f172a; font-family:system-ui,-apple-system,Segoe UI,sans-serif; color:#f8fafc; }
    canvas { display:block; width:1280px; height:720px; }
    #hud-top-left { position:fixed; top:14px; left:18px; background:rgba(15,23,42,0.88); border:2px solid rgba(56,189,248,0.7); border-radius:12px; padding:8px 16px; }
    #hud-top-left .t { font-size:19px; font-weight:800; color:#fef08a; }
    #hud-top-left .s { font-size:13px; color:#bae6fd; margin-top:2px; }
    #score-box { position:fixed; top:14px; right:18px; background:rgba(15,23,42,0.88); border:2px solid rgba(251,191,36,0.8); border-radius:12px; padding:10px 18px; font-size:17px; font-weight:800; color:#fde047; }
    #hint-box { position:fixed; bottom:14px; left:180px; right:180px; text-align:center; background:rgba(15,23,42,0.86); border-radius:10px; padding:9px 16px; font-size:15px; color:#e2e8f0; }
  </style>
</head>
<body>
  <canvas id="game-canvas" width="1280" height="720"></canvas>
  <div id="hud-top-left" data-hud="true"><div class="t">${title}</div><div class="s" id="hole-sub">Hole 1</div></div>
  <div id="score-box" data-hud="true">Strokes: 0 · Par 3</div>
  <div id="hint-box" data-hud="true">A/D or Left/Right: Aim · Hold/Tap SPACE or Drag Mouse: Putt · R: Reset</div>
  <script src="./game.js"></script>
</body>
</html>`;

  const js = `(() => {
  ${ZZFX_INLINE_SNIPPET}
  const CFG = ${dataJson};
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const holeSub = document.getElementById('hole-sub');
  const scoreBox = document.getElementById('score-box');
  const hintBox = document.getElementById('hint-box');

  const W = 1280, H = 720;
  const RESTITUTION = 0.86;
  const STOP_SPEED = 12;
  const CUP_CAPTURE_SPEED = 270;

  let holeIdx = 0;
  let strokes = 0;
  let totalStrokes = 0;
  let totalPar = 0;
  let courseDone = false;

  const ball = { x: 260, y: 360, vx: 0, vy: 0, r: 12 };
  let aimAngle = 0;
  let power = 0.55;
  let charging = false;
  let chargeDir = 1;
  let windmillPhase = 0;
  let celebrateTimer = 0;
  let flashAlpha = 0;
  let flashColor = '#fde047';
  let prevPadBtn = false;
  let prevPadUp = false;
  let particles = [];
  const keys = new Set();

  function pollGamepad() {
    const out = { ax: 0, ay: 0, up: false, left: false, right: false, action: false, justPressed: false, justReleased: false, upJustPressed: false };
    try {
      const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : null;
      const gp = pads ? Array.from(pads).find((p) => p && p.connected) : null;
      if (gp) {
        const rawX = gp.axes && gp.axes.length > 0 ? gp.axes[0] : 0;
        const rawY = gp.axes && gp.axes.length > 1 ? gp.axes[1] : 0;
        out.ax = Math.abs(rawX) > 0.22 ? rawX : 0;
        out.ay = Math.abs(rawY) > 0.22 ? rawY : 0;
        out.up = Boolean(gp.buttons?.[12]?.pressed);
        out.left = Boolean(gp.buttons?.[14]?.pressed);
        out.right = Boolean(gp.buttons?.[15]?.pressed);
        out.action = Boolean(gp.buttons?.[0]?.pressed || gp.buttons?.[1]?.pressed);
      }
    } catch {}
    out.justPressed = out.action && !prevPadBtn;
    out.justReleased = !out.action && prevPadBtn;
    out.upJustPressed = out.up && !prevPadUp;
    prevPadBtn = out.action;
    prevPadUp = out.up;
    return out;
  }

  function currentHole() { return CFG.holes[holeIdx] || CFG.holes[0]; }

  function loadHole(idx) {
    holeIdx = idx;
    const h = currentHole();
    ball.x = h.tee[0];
    ball.y = h.tee[1];
    ball.vx = 0;
    ball.vy = 0;
    aimAngle = Math.atan2(h.cup[1] - h.tee[1], h.cup[0] - h.tee[0]);
    strokes = 0;
    celebrateTimer = 0;
    updateHud();
  }

  function updateHud() {
    const h = currentHole();
    holeSub.textContent = courseDone
      ? 'Course Complete! Press R to Replay'
      : 'Hole ' + (holeIdx + 1) + '/' + CFG.holes.length + ' — ' + h.name + ' (Par ' + h.par + ')';
    scoreBox.textContent = courseDone
      ? 'Final: ' + totalStrokes + ' (Par ' + totalPar + ')'
      : 'Strokes: ' + strokes + ' · Total: ' + totalStrokes;
  }

  function spawnParticles(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 50 + Math.random() * 190;
      particles.push({ x, y, vx: Math.cos(a)*sp, vy: Math.sin(a)*sp, life: 0.7, color });
    }
  }

  function ballMoving() { return Math.hypot(ball.vx, ball.vy) > STOP_SPEED; }

  function shoot(pwr) {
    if (ballMoving() || celebrateTimer > 0 || courseDone) return;
    WS_SFX.unlock();
    const speed = 220 + Math.max(0.15, Math.min(1, pwr)) * 680;
    ball.vx = Math.cos(aimAngle) * speed;
    ball.vy = Math.sin(aimAngle) * speed;
    strokes++;
    totalStrokes++;
    WS_SFX.play('putt');
    spawnParticles(ball.x, ball.y, '#fef08a', 8);
    updateHud();
  }

  window.addEventListener('keydown', (e) => {
    WS_SFX.unlock();
    keys.add(e.code);
    if (e.code === 'KeyR') {
      if (courseDone) { totalStrokes = 0; totalPar = 0; courseDone = false; loadHole(0); }
      else { loadHole(holeIdx); }
    }
    if ((e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter') && !ballMoving() && !charging) {
      charging = true;
      power = 0.25;
      chargeDir = 1;
    }
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
    if ((e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter') && charging) {
      charging = false;
      shoot(power);
    }
  });

  let dragging = false;
  canvas.addEventListener('pointerdown', (e) => {
    WS_SFX.unlock();
    if (!ballMoving() && !courseDone) dragging = true;
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const rect = canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * (W / rect.width);
    const my = (e.clientY - rect.top) * (H / rect.height);
    aimAngle = Math.atan2(ball.y - my, ball.x - mx);
    power = Math.min(1, Math.hypot(ball.x - mx, ball.y - my) / 220);
  });
  canvas.addEventListener('pointerup', () => {
    if (dragging) { dragging = false; shoot(power); }
  });

  function resolveRect(rx, ry, rw, rh) {
    const cx = Math.max(rx, Math.min(ball.x, rx + rw));
    const cy = Math.max(ry, Math.min(ball.y, ry + rh));
    const dx = ball.x - cx, dy = ball.y - cy;
    const dist = Math.hypot(dx, dy);
    if (dist < ball.r && dist > 0.0001) {
      const nx = dx / dist, ny = dy / dist;
      ball.x = cx + nx * ball.r;
      ball.y = cy + ny * ball.r;
      const dot = ball.vx * nx + ball.vy * ny;
      if (dot < 0) {
        ball.vx = (ball.vx - 2 * dot * nx) * RESTITUTION;
        ball.vy = (ball.vy - 2 * dot * ny) * RESTITUTION;
        WS_SFX.play('bank');
        spawnParticles(cx, cy, '#ffffff', 5);
        window.WS_JUICE?.shake(4, 0.1);
      }
    }
  }

  function step(dt) {
    const gp = pollGamepad();
    if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 1.1);
    windmillPhase += dt * 1.65;
    if (keys.has('ArrowLeft') || keys.has('KeyA') || gp.left || gp.ax < -0.22) aimAngle -= dt * 2.1;
    if (keys.has('ArrowRight') || keys.has('KeyD') || gp.right || gp.ax > 0.22) aimAngle += dt * 2.1;
    if (keys.has('ArrowUp') || keys.has('KeyW') || gp.upJustPressed) {
      if (!ballMoving() && !charging) shoot(0.68);
    }
    if (gp.justPressed && !ballMoving() && !charging && !courseDone) {
      WS_SFX.unlock();
      charging = true;
      power = 0.25;
      chargeDir = 1;
    }
    if (gp.justReleased && charging) {
      charging = false;
      shoot(power);
    }
    if (charging) {
      power += chargeDir * dt * 1.15;
      if (power >= 1) { power = 1; chargeDir = -1; }
      if (power <= 0.15) { power = 0.15; chargeDir = 1; }
    }

    const h = currentHole();
    if (celebrateTimer > 0) {
      celebrateTimer -= dt;
      if (celebrateTimer <= 0) {
        totalPar += h.par;
        if (holeIdx + 1 < CFG.holes.length) loadHole(holeIdx + 1);
        else {
          courseDone = true;
          WS_SFX.play('victory');
          if (window.WS_JUICE) {
            window.WS_JUICE.popup(W * 0.5, H * 0.42, 'COURSE COMPLETE!', '#fde047');
            window.WS_JUICE.saveBest(Math.max(1, 50 - totalStrokes));
          }
          updateHud();
        }
      }
    }

    if (ballMoving()) {
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;

      // Surface friction & zones
      let friction = 0.986;
      for (const z of h.zones || []) {
        if (ball.x >= z.x && ball.x <= z.x + z.w && ball.y >= z.y && ball.y <= z.y + z.h) {
          if (z.kind === 'sand') friction = 0.93;
          else if (z.kind === 'ice') friction = 0.996;
          else if (z.kind === 'boost') {
            ball.vx += (z.dx || 1) * 520 * dt;
            ball.vy += (z.dy || 0) * 520 * dt;
            WS_SFX.play('boost');
          } else if (z.kind === 'slope') {
            ball.vx += (z.dx || 0) * 240 * dt;
            ball.vy += (z.dy || 1) * 240 * dt;
          }
        }
      }
      const damp = Math.pow(friction, dt * 60);
      ball.vx *= damp;
      ball.vy *= damp;

      // Course bounds
      const b = h.bounds;
      let banked = false;
      if (ball.x - ball.r < b.x) { ball.x = b.x + ball.r; ball.vx = Math.abs(ball.vx) * RESTITUTION; banked = true; }
      if (ball.x + ball.r > b.x + b.w) { ball.x = b.x + b.w - ball.r; ball.vx = -Math.abs(ball.vx) * RESTITUTION; banked = true; }
      if (ball.y - ball.r < b.y) { ball.y = b.y + ball.r; ball.vy = Math.abs(ball.vy) * RESTITUTION; banked = true; }
      if (ball.y + ball.r > b.y + b.h) { ball.y = b.y + b.h - ball.r; ball.vy = -Math.abs(ball.vy) * RESTITUTION; banked = true; }
      if (banked) {
        WS_SFX.play('bank');
        if (window.WS_JUICE) window.WS_JUICE.shake(3, 0.08);
      }

      for (const w of h.walls || []) resolveRect(w.x, w.y, w.w, w.h);

      // Moving windmill gate
      if (h.windmill) {
        const wm = h.windmill;
        const gateOpen = Math.sin(windmillPhase) > -0.15;
        if (!gateOpen) resolveRect(wm.x - 14, wm.y - 44, 28, 88);
      }

      // Cup capture
      const dCup = Math.hypot(ball.x - h.cup[0], ball.y - h.cup[1]);
      if (dCup < 20 && Math.hypot(ball.vx, ball.vy) < CUP_CAPTURE_SPEED) {
        ball.x = h.cup[0]; ball.y = h.cup[1];
        ball.vx = 0; ball.vy = 0;
        celebrateTimer = 1.25;
        flashAlpha = 0.24;
        flashColor = '#fde047';
        WS_SFX.play('hole');
        spawnParticles(h.cup[0], h.cup[1], '#fde047', 26);
        if (window.WS_JUICE) {
          window.WS_JUICE.shake(6, 0.18);
          window.WS_JUICE.popup(h.cup[0], h.cup[1] - 32, strokes === 1 ? 'HOLE IN ONE!!' : (strokes <= h.par ? 'BIRDIE / PAR!' : 'IN THE CUP!'), '#fde047');
        }
        hintBox.textContent = strokes === 1 ? 'HOLE IN ONE!!' : (strokes <= h.par ? 'Great Putt! Under/On Par!' : 'In the Cup!');
      } else if (Math.hypot(ball.vx, ball.vy) <= STOP_SPEED) {
        ball.vx = 0; ball.vy = 0;
      }
    }

    particles = particles.filter((p) => {
      p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      return p.life > 0;
    });
  }

  function draw(dt) {
    const shook = window.WS_JUICE ? window.WS_JUICE.beginFrame(ctx, dt || 0.016) : false;
    const t = CFG.theme;
    const h = currentHole();
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, t.bg_top || '#1e3a5f');
    grad.addColorStop(1, t.bg_bottom || '#0f2942');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Decorative surrounding hills / scenery + Pantry course-side props!
    ctx.fillStyle = t.scenery || '#1e4620';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(140 + i * 220, 690, 140, Math.PI, 0);
      ctx.fill();
    }
    window.WS_SPRITES?.draw(ctx, 0, 90, 560, 108, false, 0);
    window.WS_SPRITES?.draw(ctx, 1, 1185, 560, 108, true, Math.sin(windmillPhase * 2) * 3);

    // Course wood border & green fairway with clean drop-shadow
    const b = h.bounds;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = t.border || '#7c4a21';
    ctx.fillRect(b.x - 14, b.y - 14, b.w + 28, b.h + 28);
    ctx.restore();
    ctx.fillStyle = t.green || '#2f9e44';
    ctx.fillRect(b.x, b.y, b.w, b.h);

    // Checkerboard mowed turf stripes
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let sx = b.x; sx < b.x + b.w; sx += 64) {
      ctx.fillRect(sx, b.y, 32, b.h);
    }

    // Special zones (sand, ice, boost, slope)
    for (const z of h.zones || []) {
      if (z.kind === 'sand') ctx.fillStyle = '#e9c46a';
      else if (z.kind === 'ice') ctx.fillStyle = '#90e0ef';
      else if (z.kind === 'boost') ctx.fillStyle = '#f97316';
      else ctx.fillStyle = 'rgba(56,189,248,0.28)';
      ctx.fillRect(z.x, z.y, z.w, z.h);
      if (z.kind === 'boost' || z.kind === 'slope') {
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 20px system-ui';
        ctx.fillText(z.dx > 0 ? '>>>' : z.dy > 0 ? 'vvv' : '^^^', z.x + 12, z.y + z.h * 0.55);
      }
    }

    // Bumper walls
    ctx.fillStyle = t.wall || '#b45309';
    for (const w of h.walls || []) {
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.35)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 4;
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.restore();
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 2;
      ctx.strokeRect(w.x, w.y, w.w, w.h);
    }

    // Windmill obstacle
    if (h.windmill) {
      const wm = h.windmill;
      const gateOpen = Math.sin(windmillPhase) > -0.15;
      ctx.fillStyle = gateOpen ? 'rgba(34,197,94,0.35)' : '#ef4444';
      ctx.fillRect(wm.x - 14, wm.y - 44, 28, 88);
      ctx.save();
      ctx.translate(wm.x, wm.y);
      ctx.rotate(windmillPhase);
      ctx.fillStyle = '#f8fafc';
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.fillRect(-5, 0, 10, 58);
      }
      ctx.restore();
    }

    // Cup & flag
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(h.cup[0], h.cup[1], 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(h.cup[0], h.cup[1]);
    ctx.lineTo(h.cup[0], h.cup[1] - 52);
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(h.cup[0], h.cup[1] - 52);
    ctx.lineTo(h.cup[0] + 34, h.cup[1] - 40);
    ctx.lineTo(h.cup[0], h.cup[1] - 28);
    ctx.closePath();
    ctx.fill();

    // Aim line + power meter when stationary
    if (!ballMoving() && !courseDone && celebrateTimer <= 0) {
      const len = 45 + power * 110;
      ctx.strokeStyle = charging ? '#fde047' : 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(ball.x, ball.y);
      ctx.lineTo(ball.x + Math.cos(aimAngle) * len, ball.y + Math.sin(aimAngle) * len);
      ctx.stroke();
      ctx.setLineDash([]);
      if (charging) {
        ctx.fillStyle = 'rgba(15,23,42,0.75)';
        ctx.fillRect(ball.x - 32, ball.y + 20, 64, 8);
        ctx.fillStyle = power > 0.75 ? '#ef4444' : '#fde047';
        ctx.fillRect(ball.x - 30, ball.y + 22, 60 * power, 4);
      }
    }

    // Ball with soft drop shadow
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.arc(ball.x + 3, ball.y + 4, ball.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
    ctx.fill();

    // Particles
    for (const p of particles) {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillRect(p.x - 3, p.y - 3, 6, 6);
    }
    ctx.globalAlpha = 1;

    // Subtle vignette + cup flash
    const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, H * 0.36, W * 0.5, H * 0.5, W * 0.65);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(15,23,42,0.3)');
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
  loadHole(0);
  requestAnimationFrame(loop);
})();`;

  return { html, js };
}

export function buildMiniGolfGodot(recipe) {
  const title = String(recipe.title).replace(/"/g, "'");
  const greenHex = recipe.theme?.green || '#2f9e44';
  const mainGd = `extends Node3D
## Wishsmith Arcade — Mini-Golf 3D (Godot 4.4.1, Grounded y=0, Procedural Audio)

var ball: MeshInstance3D
var aim_arrow: MeshInstance3D
var windmill_blades: Node3D
var sfx: Node
var hud_label: Label
var ball_vel := Vector3.ZERO
var aim_angle := 0.0
var strokes := 0
var cup_pos := Vector3(7.0, 0.0, 0.0)
var won := false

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
	sun.rotation_degrees = Vector3(-48, 35, 0)
	sun.light_energy = 1.25
	add_child(sun)

	var cam := Camera3D.new()
	cam.position = Vector3(0.0, 11.5, 12.5)
	cam.current = true
	add_child(cam)
	cam.look_at(Vector3(0.0, 0.0, 0.0))

func _make_box(pos: Vector3, sz: Vector3, col: Color, with_collider: bool = true) -> Node3D:
	var body := StaticBody3D.new()
	body.position = pos
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = sz
	var mat := StandardMaterial3D.new()
	mat.albedo_color = col
	bm.material = mat
	mi.mesh = bm
	body.add_child(mi)
	if with_collider:
		var cs := CollisionShape3D.new()
		var shape := BoxShape3D.new()
		shape.size = sz
		cs.shape = shape
		body.add_child(cs)
	add_child(body)
	return body

func _build_course() -> void:
	# Fairway grounded so top surface is at y=0.0
	_make_box(Vector3(0, -0.25, 0), Vector3(18.0, 0.5, 8.0), Color("${greenHex}"), true)
	# Perimeter bumper walls resting on y=0.0
	var wood := Color("#8b5a2b")
	_make_box(Vector3(0, 0.35, -4.15), Vector3(18.6, 0.7, 0.3), wood, true)
	_make_box(Vector3(0, 0.35, 4.15), Vector3(18.6, 0.7, 0.3), wood, true)
	_make_box(Vector3(-9.15, 0.35, 0), Vector3(0.3, 0.7, 8.6), wood, true)
	_make_box(Vector3(9.15, 0.35, 0), Vector3(0.3, 0.7, 8.6), wood, true)
	# Center bank bumper
	_make_box(Vector3(0.5, 0.35, 1.4), Vector3(0.6, 0.7, 2.8), Color("#d97706"), true)

	# Grounded Windmill Tower + Turnstile Gate Blades resting strictly on y=0.0
	_make_box(Vector3(2.8, 0.8, 0.0), Vector3(0.7, 1.6, 0.7), Color("#b45309"), true)
	windmill_blades = Node3D.new()
	windmill_blades.position = Vector3(2.8, 0.75, 0.0)
	add_child(windmill_blades)
	for i in range(2):
		var blade := MeshInstance3D.new()
		var bm := BoxMesh.new()
		bm.size = Vector3(0.14, 1.5, 2.2)
		var mat := StandardMaterial3D.new()
		mat.albedo_color = Color("#ef4444")
		bm.material = mat
		blade.mesh = bm
		blade.rotation.y = i * PI * 0.5
		windmill_blades.add_child(blade)

	# Cup & Flag resting at y=0
	var cup := MeshInstance3D.new()
	var cm := CylinderMesh.new()
	cm.top_radius = 0.38
	cm.bottom_radius = 0.38
	cm.height = 0.04
	var cmat := StandardMaterial3D.new()
	cmat.albedo_color = Color("#0f172a")
	cm.material = cmat
	cup.mesh = cm
	cup.position = Vector3(cup_pos.x, 0.02, cup_pos.z)
	add_child(cup)

	# Golf ball resting on y=0 (radius 0.22 -> center y=0.22)
	ball = MeshInstance3D.new()
	var sm := SphereMesh.new()
	sm.radius = 0.22
	sm.height = 0.44
	var bmat := StandardMaterial3D.new()
	bmat.albedo_color = Color("#ffffff")
	sm.material = bmat
	ball.mesh = sm
	ball.position = Vector3(-7.0, 0.22, 0.0)
	add_child(ball)

	aim_arrow = MeshInstance3D.new()
	var am := BoxMesh.new()
	am.size = Vector3(1.2, 0.08, 0.14)
	var amat := StandardMaterial3D.new()
	amat.albedo_color = Color("#fde047")
	am.material = amat
	aim_arrow.mesh = am
	aim_arrow.add_to_group("float_exempt")
	add_child(aim_arrow)

func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_label = Label.new()
	hud_label.position = Vector2(20, 16)
	hud_label.text = "${title} — Strokes: 0 | A/D: Aim · SPACE/W: Putt"
	cl.add_child(hud_label)

func _physics_process(delta: float) -> void:
	if windmill_blades:
		windmill_blades.rotate_y(delta * 1.4)
	if Input.is_action_pressed("move_left"):
		aim_angle -= delta * 2.0
	if Input.is_action_pressed("move_right"):
		aim_angle += delta * 2.0
	if (Input.is_action_just_pressed("jump") or Input.is_action_just_pressed("move_forward")) and ball_vel.length() < 0.15 and not won:
		ball_vel = Vector3(cos(aim_angle), 0.0, sin(aim_angle)) * 10.5
		strokes += 1
		if sfx: sfx.play_sfx("putt")
		hud_label.text = "${title} — Strokes: %d" % strokes

	if ball_vel.length() > 0.08:
		ball.position += ball_vel * delta
		ball_vel *= pow(0.975, delta * 60.0)
		if ball.position.x < -8.7:
			ball.position.x = -8.7
			ball_vel.x = absf(ball_vel.x) * 0.85
			if sfx: sfx.play_sfx("bank")
		if ball.position.x > 8.7:
			ball.position.x = 8.7
			ball_vel.x = -absf(ball_vel.x) * 0.85
			if sfx: sfx.play_sfx("bank")
		if ball.position.z < -3.7:
			ball.position.z = -3.7
			ball_vel.z = absf(ball_vel.z) * 0.85
			if sfx: sfx.play_sfx("bank")
		if ball.position.z > 3.7:
			ball.position.z = 3.7
			ball_vel.z = -absf(ball_vel.z) * 0.85
			if sfx: sfx.play_sfx("bank")
		if Vector2(ball.position.x - cup_pos.x, ball.position.z - cup_pos.z).length() < 0.55 and ball_vel.length() < 5.0:
			ball_vel = Vector3.ZERO
			won = true
			if sfx: sfx.play_sfx("hole")
			hud_label.text = "${title} — IN THE CUP in %d strokes!" % strokes
	else:
		ball_vel = Vector3.ZERO

	aim_arrow.visible = ball_vel.length() < 0.15 and not won
	aim_arrow.position = Vector3(ball.position.x + cos(aim_angle) * 0.9, 0.04, ball.position.z + sin(aim_angle) * 0.9)
	aim_arrow.rotation.y = -aim_angle
`;
  return { mainGd };
}
