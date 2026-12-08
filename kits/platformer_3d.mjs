// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
/**
 * Wishsmith Arcade — Wave 1 Genre Kit 2: platformer_3d (Mario-style)
 * Features: 120ms coyote time, 120ms jump buffer, variable jump cut, apex hang gravity,
 *           stompable patrolling critters, moving platforms, combo coins, squash-stretch juice.
 * Dual-Target: HTML5 Canvas (ZzFX) + Godot 4.4.1 3D (CharacterBody3D + AudioStreamGenerator) + passport.json
 */
import { ZZFX_INLINE_SNIPPET } from '../scripts/zzfx.js';

export function buildPlatformerPassport(recipe) {
  return {
    schema: 'wishsmith.passport_hook/1',
    game_id: recipe.id,
    genre: 'platformer_3d',
    mode: 'dual_loop_realtime',
    ws_port_default: 47812,
    telemetry_hz: 2,
    reflex_hz: 60,
    allowed_actions: ['move_vector', 'jump', 'stomp_target', 'chat_callout'],
    rollback_supported: false,
  };
}

export function buildPlatformerWeb(recipe) {
  const title = recipe.title;
  const dataJson = JSON.stringify({
    id: recipe.id,
    title,
    theme: recipe.theme || {},
    platforms: recipe.platforms || [],
    coins: recipe.coins || [],
    critters: recipe.critters || [],
    goal: recipe.goal || [2150, 410],
  });

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="wishsmith-kid-safe" content="true" />
  <title>${title} — Wishsmith Arcade Platformer</title>
  <style>
    * { box-sizing:border-box; margin:0; padding:0; }
    html, body { width:100%; height:100%; overflow:hidden; background:#0f172a; font-family:system-ui,-apple-system,Segoe UI,sans-serif; color:#f8fafc; }
    canvas { display:block; width:1280px; height:720px; }
    #hud-tl { position:fixed; top:14px; left:18px; background:rgba(15,23,42,0.88); border:2px solid rgba(56,189,248,0.7); border-radius:12px; padding:8px 16px; }
    #hud-tl .t { font-size:19px; font-weight:800; color:#fef08a; }
    #hud-tl .s { font-size:13px; color:#bae6fd; }
    #score-box { position:fixed; top:14px; right:18px; background:rgba(15,23,42,0.88); border:2px solid rgba(251,191,36,0.85); border-radius:12px; padding:10px 18px; font-size:18px; font-weight:800; color:#fde047; }
    #hint-box { position:fixed; bottom:14px; left:180px; right:180px; text-align:center; background:rgba(15,23,42,0.84); border-radius:10px; padding:9px 16px; font-size:15px; color:#e2e8f0; }
  </style>
</head>
<body>
  <canvas id="game-canvas" width="1280" height="720"></canvas>
  <div id="hud-tl" data-hud="true"><div class="t">${title}</div><div class="s" id="sub-box">Reach the Golden Flag!</div></div>
  <div id="score-box" data-hud="true">Coins: 0 · Stomps: 0</div>
  <div id="hint-box" data-hud="true">A/D or Arrows: Run · SPACE/W: Variable Jump (Coyote + Buffer) · Stomp Critters! · R: Restart</div>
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

  // Mario-style game-feel constants
  const GRAVITY = 1580;
  const APEX_GRAVITY_MULT = 0.64;
  const JUMP_VEL = -645;
  const JUMP_CUT = 0.48;
  const COYOTE_TIME = 0.12;
  const JUMP_BUFFER = 0.12;
  const MOVE_ACCEL = 2400;
  const MAX_SPEED = 365;
  const STOMP_BOUNCE = -520;

  let player, platforms, coins, critters, particles, camX, scoreCoins, stomps, combo, won, time;
  let flashAlpha = 0;
  let flashColor = '#fde047';
  let prevPadJump = false;
  const keys = new Set();

  function pollGamepad() {
    const out = { ax: 0, ay: 0, up: false, left: false, right: false, action: false, justPressed: false, justReleased: false };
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
    const jumpHeld = out.action || out.up;
    out.justPressed = jumpHeld && !prevPadJump;
    out.justReleased = !jumpHeld && prevPadJump;
    prevPadJump = jumpHeld;
    return out;
  }

  function reset() {
    player = { x: 110, y: 460, vx: 0, vy: 0, w: 36, h: 48, onGround: false, coyote: 0, jumpBuf: 0, scaleX: 1, scaleY: 1, facing: 1 };
    platforms = CFG.platforms.map((p) => ({ ...p, baseX: p.x, baseY: p.y }));
    coins = CFG.coins.map((c) => ({ x: c[0], y: c[1], taken: false }));
    critters = CFG.critters.map((c) => ({ x: c.x, y: c.y, minX: c.minX, maxX: c.maxX, vx: c.speed || 95, w: 38, h: 32, alive: true }));
    particles = [];
    camX = 0;
    scoreCoins = 0;
    stomps = 0;
    combo = 0;
    won = false;
    time = 0;
    flashAlpha = 0;
    updateHud();
  }

  function updateHud() {
    scoreBox.textContent = 'Coins: ' + scoreCoins + '/' + coins.length + ' · Stomps: ' + stomps;
    subBox.textContent = won ? 'COURSE CLEAR! Press R to Play Again' : 'Reach the Golden Flag!';
  }

  function burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 70 + Math.random() * 210;
      particles.push({ x, y, vx: Math.cos(a)*sp, vy: Math.sin(a)*sp - 60, life: 0.55, color });
    }
  }

  window.addEventListener('keydown', (e) => {
    WS_SFX.unlock();
    if (!keys.has(e.code) && (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW')) {
      player.jumpBuf = JUMP_BUFFER;
    }
    keys.add(e.code);
    if (e.code === 'KeyR') reset();
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
    if ((e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') && player.vy < -180) {
      player.vy *= JUMP_CUT;
    }
  });

  function step(dt) {
    const gp = pollGamepad();
    if (gp.justPressed) {
      WS_SFX.unlock();
      player.jumpBuf = JUMP_BUFFER;
    }
    if (gp.justReleased && player.vy < -180) {
      player.vy *= JUMP_CUT;
    }
    if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 1.1);
    time += dt;
    // Update moving platforms
    for (const p of platforms) {
      if (p.moveX) {
        const oldX = p.x;
        p.x = p.baseX + Math.sin(time * (p.speed || 1.5)) * p.moveX;
        p.dx = p.x - oldX;
      } else {
        p.dx = 0;
      }
    }

    if (!won) {
      const moveL = keys.has('ArrowLeft') || keys.has('KeyA') || gp.left || gp.ax < -0.22;
      const moveR = keys.has('ArrowRight') || keys.has('KeyD') || gp.right || gp.ax > 0.22;
      if (moveL && !moveR) { player.vx = Math.max(-MAX_SPEED, player.vx - MOVE_ACCEL * dt); player.facing = -1; }
      else if (moveR && !moveL) { player.vx = Math.min(MAX_SPEED, player.vx + MOVE_ACCEL * dt); player.facing = 1; }
      else { player.vx *= Math.pow(0.78, dt * 60); if (Math.abs(player.vx) < 6) player.vx = 0; }

      if (player.onGround) player.coyote = COYOTE_TIME;
      else player.coyote = Math.max(0, player.coyote - dt);
      player.jumpBuf = Math.max(0, player.jumpBuf - dt);

      if (player.jumpBuf > 0 && player.coyote > 0) {
        player.vy = JUMP_VEL;
        player.onGround = false;
        player.coyote = 0;
        player.jumpBuf = 0;
        player.scaleX = 0.78;
        player.scaleY = 1.28;
        WS_SFX.play('jump');
        burst(player.x + player.w*0.5, player.y + player.h, '#e2e8f0', 6);
      }

      const gMult = Math.abs(player.vy) < 95 ? APEX_GRAVITY_MULT : 1.0;
      player.vy = Math.min(920, player.vy + GRAVITY * gMult * dt);

      // Horizontal move
      player.x += player.vx * dt;
      if (player.x < 10) player.x = 10;

      // Vertical move + platform landing
      const prevBottom = player.y + player.h;
      player.y += player.vy * dt;
      const wasGround = player.onGround;
      player.onGround = false;
      for (const p of platforms) {
        const overlapX = player.x + player.w > p.x + 4 && player.x < p.x + p.w - 4;
        if (overlapX && player.vy >= 0 && prevBottom <= p.y + 14 && player.y + player.h >= p.y) {
          player.y = p.y - player.h;
          player.vy = 0;
          player.onGround = true;
          player.x += p.dx || 0;
          if (!wasGround) { player.scaleX = 1.24; player.scaleY = 0.78; }
        }
      }

      // Respawn if fell off
      if (player.y > H + 120) { WS_SFX.play('fail'); reset(); return; }

      // Coins (with subtle magnet radius)
      const px = player.x + player.w * 0.5, py = player.y + player.h * 0.5;
      for (const c of coins) {
        if (c.taken) continue;
        const d = Math.hypot(px - c.x, py - c.y);
        if (d < 64) {
          c.x += (px - c.x) * Math.min(1, dt * 10);
          c.y += (py - c.y) * Math.min(1, dt * 10);
        }
        if (d < 30) {
          c.taken = true;
          scoreCoins++;
          combo = Math.min(8, combo + 1);
          WS_SFX.play('coin', 1 + combo * 0.06);
          burst(c.x, c.y, '#fde047', 10);
          if (combo >= 2) { flashAlpha = 0.14; flashColor = '#fde047'; }
          if (window.WS_JUICE) window.WS_JUICE.popup(c.x - camX, c.y - 14, '+' + (100 * combo), '#fde047');
          updateHud();
        }
      }

      // Patrolling critters (stomp from above!)
      for (const cr of critters) {
        if (!cr.alive) continue;
        cr.x += cr.vx * dt;
        if (cr.x < cr.minX) { cr.x = cr.minX; cr.vx = Math.abs(cr.vx); }
        if (cr.x > cr.maxX) { cr.x = cr.maxX; cr.vx = -Math.abs(cr.vx); }
        const hit = player.x < cr.x + cr.w && player.x + player.w > cr.x && player.y < cr.y + cr.h && player.y + player.h > cr.y;
        if (hit) {
          if (player.vy > 0 && player.y + player.h - player.vy * dt <= cr.y + 16) {
            cr.alive = false;
            player.vy = STOMP_BOUNCE;
            stomps++;
            WS_SFX.play('stomp');
            burst(cr.x + cr.w*0.5, cr.y + cr.h*0.5, '#fb7185', 14);
            flashAlpha = 0.18;
            flashColor = '#fb7185';
            if (window.WS_JUICE) {
              window.WS_JUICE.shake(6, 0.14);
              window.WS_JUICE.popup(cr.x - camX + 20, cr.y - 10, 'STOMP!', '#fb7185');
            }
            updateHud();
          } else {
            player.vx = -player.facing * 260;
            player.vy = -260;
            WS_SFX.play('bump');
          }
        }
      }

      // Goal flag
      const gx = CFG.goal[0], gy = CFG.goal[1];
      if (Math.hypot(px - gx, py - (gy - 40)) < 58) {
        won = true;
        WS_SFX.play('victory');
        burst(gx, gy - 50, '#fde047', 30);
        flashAlpha = 0.26;
        flashColor = '#fde047';
        if (window.WS_JUICE) {
          window.WS_JUICE.shake(7, 0.2);
          window.WS_JUICE.popup(gx - camX, gy - 80, 'COURSE CLEAR!', '#fde047');
          window.WS_JUICE.saveBest(scoreCoins * 100 + stomps * 150);
        }
        updateHud();
      }
    }

    // Relax squash & stretch
    player.scaleX += (1 - player.scaleX) * Math.min(1, dt * 12);
    player.scaleY += (1 - player.scaleY) * Math.min(1, dt * 12);

    // Camera lookahead
    const targetCam = Math.max(0, player.x - W * 0.36 + player.facing * 65);
    camX += (targetCam - camX) * Math.min(1, dt * 6.5);

    particles = particles.filter((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 400 * dt; p.life -= dt; return p.life > 0; });
  }

  function draw(dt) {
    const shook = window.WS_JUICE ? window.WS_JUICE.beginFrame(ctx, dt || 0.016) : false;
    const t = CFG.theme;
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, t.sky_top || '#38bdf8');
    grad.addColorStop(1, t.sky_bottom || '#e0f2fe');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Parallax hills & clouds
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    for (let i = 0; i < 7; i++) {
      const cx = ((i * 310 - camX * 0.25) % (W + 300) + W + 300) % (W + 300) - 120;
      ctx.beginPath(); ctx.arc(cx, 110 + (i%3)*35, 36, 0, Math.PI*2); ctx.arc(cx+32, 110+(i%3)*35, 28, 0, Math.PI*2); ctx.fill();
    }
    ctx.fillStyle = t.hill || '#86efac';
    for (let i = 0; i < 6; i++) {
      const hx = ((i * 420 - camX * 0.4) % (W + 420) + W + 420) % (W + 420) - 160;
      ctx.beginPath(); ctx.arc(hx, H + 40, 210, Math.PI, 0); ctx.fill();
    }

    ctx.save();
    ctx.translate(-camX, 0);

    // Platforms with soft drop-shadow
    for (const p of platforms) {
      ctx.save();
      ctx.shadowColor = 'rgba(15,23,42,0.32)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 6;
      ctx.fillStyle = t.dirt || '#92400e';
      ctx.fillRect(p.x, p.y + 10, p.w, p.h - 10);
      ctx.restore();
      ctx.fillStyle = p.moveX ? '#f59e0b' : (t.grass || '#22c55e');
      ctx.fillRect(p.x, p.y, p.w, 14);
    }

    // Coins
    for (const c of coins) {
      if (c.taken) continue;
      const bob = Math.sin(time * 4 + c.x * 0.02) * 5;
      ctx.save();
      ctx.shadowColor = 'rgba(250,204,21,0.55)';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#facc15';
      ctx.beginPath(); ctx.arc(c.x, c.y + bob, 13, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3; ctx.stroke();
    }

    // Critters (Real Pantry Sprite or stylized fallback)
    for (const cr of critters) {
      if (!cr.alive) continue;
      ctx.save();
      ctx.shadowColor = 'rgba(15,23,42,0.28)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 4;
      const drewCr = window.WS_SPRITES?.draw(ctx, 1, cr.x + cr.w * 0.5, cr.y + cr.h * 0.45, 58, cr.vx < 0, Math.sin(time * 8 + cr.x) * 2);
      if (!drewCr) {
        ctx.fillStyle = t.critter || '#e11d48';
        ctx.beginPath(); ctx.roundRect(cr.x, cr.y, cr.w, cr.h, 10); ctx.fill();
        ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cr.x + 8, cr.y + 8, 7, 7);
        ctx.fillRect(cr.x + 23, cr.y + 8, 7, 7);
      }
      ctx.restore();
    }

    // Goal Flag
    const gx = CFG.goal[0], gy = CFG.goal[1];
    ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx, gy - 110); ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.moveTo(gx, gy - 110); ctx.lineTo(gx + 54, gy - 88); ctx.lineTo(gx, gy - 66); ctx.closePath(); ctx.fill();

    // Player (Real Pantry Hero Sprite with squash & stretch around feet!)
    ctx.save();
    ctx.translate(player.x + player.w * 0.5, player.y + player.h);
    ctx.scale(player.scaleX, player.scaleY);
    ctx.shadowColor = 'rgba(15,23,42,0.32)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
    const drewHero = window.WS_SPRITES?.draw(ctx, 0, 0, -player.h * 0.55, 68, player.facing < 0, 0);
    if (!drewHero) {
      ctx.fillStyle = t.hero || '#2563eb';
      ctx.beginPath(); ctx.roundRect(-player.w*0.5, -player.h, player.w, player.h, 8); ctx.fill();
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(-player.w*0.5, -player.h, player.w, 12);
      ctx.fillStyle = '#ffffff';
      const ex = player.facing > 0 ? 4 : -10;
      ctx.fillRect(ex, -player.h + 18, 7, 7);
    }
    ctx.restore();

    for (const pt of particles) {
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = Math.max(0, pt.life * 1.8);
      ctx.fillRect(pt.x - 3, pt.y - 3, 6, 6);
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // Subtle vignette + combo/goal flash feedback
    const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, H * 0.36, W * 0.5, H * 0.5, W * 0.65);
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

export function buildPlatformerGodot(recipe) {
  const title = String(recipe.title).replace(/"/g, "'");
  const heroHex = recipe.theme?.hero || '#2563eb';
  const grassHex = recipe.theme?.grass || '#22c55e';
  const mainGd = `extends Node3D
## Wishsmith Arcade — Mario-Style 3D Platformer (Godot 4.4.1, Coyote+Buffer, Grounded y=0)

var player: CharacterBody3D
var cam: Camera3D
var sfx: Node
var hud_label: Label
var coins: Array[MeshInstance3D] = []
var collected := 0
var coyote := 0.0
var jump_buf := 0.0

func _ready() -> void:
	_setup_env()
	_build_world()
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
	sun.rotation_degrees = Vector3(-45, 30, 0)
	sun.light_energy = 1.25
	add_child(sun)

	cam = Camera3D.new()
	cam.position = Vector3(0.0, 5.0, 10.5)
	cam.current = true
	add_child(cam)

func _add_platform(pos: Vector3, sz: Vector3, col: Color) -> void:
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
	var cs := CollisionShape3D.new()
	var sh := BoxShape3D.new()
	sh.size = sz
	cs.shape = sh
	body.add_child(cs)
	add_child(body)

func _build_world() -> void:
	# Grounded starter island + stepping stone platforms
	_add_platform(Vector3(0, -0.5, 0), Vector3(10.0, 1.0, 4.0), Color("${grassHex}"))
	_add_platform(Vector3(8.5, 0.5, 0), Vector3(4.5, 1.0, 4.0), Color("#f59e0b"))
	_add_platform(Vector3(15.5, 1.5, 0), Vector3(5.0, 1.0, 4.0), Color("${grassHex}"))
	_add_platform(Vector3(23.0, 1.5, 0), Vector3(7.0, 1.0, 4.0), Color("${grassHex}"))

	# Gold coins grounded neatly on each platform surface
	for cx in [3.0, 8.5, 15.5, 21.0]:
		var c := MeshInstance3D.new()
		var cm := CylinderMesh.new()
		cm.top_radius = 0.35
		cm.bottom_radius = 0.35
		cm.height = 0.12
		var mat := StandardMaterial3D.new()
		mat.albedo_color = Color("#facc15")
		cm.material = mat
		c.mesh = cm
		c.rotation_degrees = Vector3(90, 0, 0)
		c.position = Vector3(cx, 0.35 if cx < 6 else 1.35 if cx < 12 else 2.35, 0.0)
		add_child(c)
		coins.append(c)

func _build_player() -> void:
	player = CharacterBody3D.new()
	player.position = Vector3(-2.0, 0.55, 0.0)
	var mi := MeshInstance3D.new()
	var cap := CapsuleMesh.new()
	cap.radius = 0.35
	cap.height = 1.1
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("${heroHex}")
	cap.material = mat
	mi.mesh = cap
	player.add_child(mi)
	var cs := CollisionShape3D.new()
	var sh := CapsuleShape3D.new()
	sh.radius = 0.35
	sh.height = 1.1
	cs.shape = sh
	player.add_child(cs)
	add_child(player)

func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_label = Label.new()
	hud_label.position = Vector2(20, 16)
	hud_label.text = "${title} — Coins: 0 / 4 | WASD: Move · SPACE: Jump"
	cl.add_child(hud_label)

func _physics_process(delta: float) -> void:
	var dir := Input.get_axis("move_left", "move_right")
	player.velocity.x = move_toward(player.velocity.x, dir * 7.2, 36.0 * delta)
	var dz := Input.get_axis("move_forward", "move_back")
	player.velocity.z = move_toward(player.velocity.z, dz * 5.0, 30.0 * delta)

	if player.is_on_floor():
		coyote = 0.12
	else:
		coyote = maxf(0.0, coyote - delta)
		player.velocity.y -= 24.0 * delta

	if Input.is_action_just_pressed("jump"):
		jump_buf = 0.12
	else:
		jump_buf = maxf(0.0, jump_buf - delta)

	if jump_buf > 0.0 and coyote > 0.0:
		player.velocity.y = 10.5
		jump_buf = 0.0
		coyote = 0.0
		if sfx: sfx.play_sfx("jump")

	player.move_and_slide()
	if player.position.y < -8.0:
		player.position = Vector3(-2.0, 0.8, 0.0)
		player.velocity = Vector3.ZERO

	cam.position = cam.position.lerp(Vector3(player.position.x + 2.0, player.position.y + 4.5, 10.5), delta * 5.0)
	cam.look_at(player.position + Vector3(0.5, 0.5, 0.0))

	for c in coins:
		if c.visible:
			c.rotate_y(delta * 3.0)
			if c.position.distance_to(player.position) < 1.1:
				c.visible = false
				collected += 1
				if sfx: sfx.play_sfx("coin")
				hud_label.text = "${title} — Coins: %d / 4" % collected
`;
  return { mainGd };
}
