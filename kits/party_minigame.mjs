// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR CC0-1.0
/**
 * Wishsmith Arcade — Wave 1 Genre Kit 3: party_minigame (Mario Party-Style 4-Round Medley)
 * Rounds: 1) Coin Dash Arena, 2) Falling Tile Survival, 3) Bumper Ring Knockout, 4) Star Sprint
 * 4 Contestants (1 Human + 3 Lively AI Rivals, hot-swappable by Session 4 Agent Passport)
 * Dual-Target: HTML5 Canvas (ZzFX) + Godot 4.4.1 3D (AudioStreamGenerator) + passport.json
 */
import { ZZFX_INLINE_SNIPPET } from '../scripts/zzfx.js';

export function buildPartyPassport(recipe) {
  return {
    schema: 'wishsmith.passport_hook/1',
    game_id: recipe.id,
    genre: 'party_minigame',
    mode: 'dual_loop_realtime',
    ws_port_default: 47812,
    telemetry_hz: 2,
    reflex_hz: 60,
    allowed_actions: ['move_vector', 'dash_bump', 'target_coin', 'chat_callout'],
    rollback_supported: false,
  };
}

export function buildPartyWeb(recipe) {
  const title = recipe.title;
  const dataJson = JSON.stringify({
    id: recipe.id,
    title,
    theme: recipe.theme || {},
    contestants: recipe.contestants || [
      { name: 'You', color: '#38bdf8' },
      { name: 'Clover', color: '#f472b6' },
      { name: 'Biscuit', color: '#facc15' },
      { name: 'Pip', color: '#4ade80' },
    ],
  });

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="wishsmith-kid-safe" content="true" />
  <title>${title} — Wishsmith Arcade Party Medley</title>
  <style>
    * { box-sizing:border-box; margin:0; padding:0; }
    html, body { width:100%; height:100%; overflow:hidden; background:#0f172a; font-family:system-ui,-apple-system,Segoe UI,sans-serif; color:#f8fafc; }
    canvas { display:block; width:1280px; height:720px; }
    #hud-tl { position:fixed; top:14px; left:18px; background:rgba(15,23,42,0.88); border:2px solid rgba(244,114,182,0.8); border-radius:12px; padding:8px 16px; }
    #hud-tl .t { font-size:19px; font-weight:800; color:#fef08a; }
    #hud-tl .s { font-size:13px; color:#fbcfe8; }
    #score-box { position:fixed; top:14px; right:18px; background:rgba(15,23,42,0.88); border:2px solid rgba(251,191,36,0.85); border-radius:12px; padding:10px 18px; font-size:16px; font-weight:800; color:#fde047; }
    #hint-box { position:fixed; bottom:14px; left:180px; right:180px; text-align:center; background:rgba(15,23,42,0.86); border-radius:10px; padding:9px 16px; font-size:15px; color:#e2e8f0; }
  </style>
</head>
<body>
  <canvas id="game-canvas" width="1280" height="720"></canvas>
  <div id="hud-tl" data-hud="true"><div class="t">${title}</div><div class="s" id="round-sub">Round 1/4: Coin Dash Arena</div></div>
  <div id="score-box" data-hud="true">Time: 18s</div>
  <div id="hint-box" data-hud="true">WASD / Arrows: Move · SPACE / E: Dash Bump · R: Restart Medley</div>
  <script src="./game.js"></script>
</body>
</html>`;

  const js = `(() => {
  ${ZZFX_INLINE_SNIPPET}
  const CFG = ${dataJson};
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const roundSub = document.getElementById('round-sub');
  const scoreBox = document.getElementById('score-box');
  const W = 1280, H = 720;
  const CX = 640, CY = 375;

  const ROUNDS = [
    { name: 'Coin Dash Arena', duration: 15, desc: 'Grab gold coins & mega-stars!' },
    { name: 'Falling Tile Survival', duration: 15, desc: 'Avoid shaking tiles before they drop!' },
    { name: 'Bumper Ring Knockout', duration: 15, desc: 'Dash-bump rivals off the sky ring!' },
    { name: 'Star Sprint Finale', duration: 15, desc: 'Grab the crown stars for 3x points!' },
  ];

  let roundIdx = 0;
  let phase = 'play'; // play | podium
  let roundTimer = 15;
  let players = [];
  let items = [];
  let tiles = [];
  let particles = [];
  let flashAlpha = 0;
  let flashColor = '#fde047';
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

  function triggerDash() {
    if (phase !== 'play') return;
    const h = players[0];
    if (h && h.alive && h.dashCd <= 0) {
      const sp = Math.hypot(h.vx, h.vy);
      const dx = sp > 10 ? h.vx / sp : 1;
      const dy = sp > 10 ? h.vy / sp : 0;
      h.vx = dx * 560;
      h.vy = dy * 560;
      h.dashCd = 0.85;
      flashAlpha = 0.14;
      flashColor = '#38bdf8';
      WS_SFX.play('boost');
      burst(h.x, h.y, '#38bdf8', 8);
      if (window.WS_JUICE) window.WS_JUICE.shake(4, 0.1);
    }
  }

  function initMedley() {
    roundIdx = 0;
    phase = 'play';
    flashAlpha = 0;
    players = CFG.contestants.map((c, i) => ({
      id: i,
      name: c.name,
      color: c.color,
      isHuman: i === 0,
      score: 0,
      x: CX + (i % 2 ? 120 : -120),
      y: CY + (i < 2 ? -90 : 90),
      vx: 0, vy: 0,
      dashCd: 0,
      alive: true,
    }));
    startRound(0);
  }

  function startRound(idx) {
    roundIdx = idx;
    roundTimer = ROUNDS[idx].duration;
    items = [];
    tiles = [];
    players.forEach((p, i) => {
      p.x = CX + (i % 2 ? 140 : -140);
      p.y = CY + (i < 2 ? -95 : 95);
      p.vx = 0; p.vy = 0; p.alive = true; p.dashCd = 0;
    });
    if (idx === 0 || idx === 3) {
      for (let i = 0; i < 12; i++) spawnItem(idx === 3);
    } else if (idx === 1) {
      for (let gx = 0; gx < 6; gx++) {
        for (let gy = 0; gy < 4; gy++) {
          tiles.push({ x: CX - 240 + gx * 80, y: CY - 160 + gy * 80, w: 76, h: 76, state: 'solid', timer: 1.5 + Math.random() * 8 });
        }
      }
    }
    WS_SFX.play('go');
    updateHud();
  }

  function spawnItem(isStar) {
    items.push({
      x: CX - 290 + Math.random() * 580,
      y: CY - 170 + Math.random() * 340,
      value: isStar ? 3 : 1,
      star: isStar,
    });
  }

  function burst(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 60 + Math.random() * 190;
      particles.push({ x, y, vx: Math.cos(a)*sp, vy: Math.sin(a)*sp, life: 0.5, color });
    }
  }

  function updateHud() {
    if (phase === 'podium') {
      const sorted = [...players].sort((a, b) => b.score - a.score);
      roundSub.textContent = 'PODIUM! Winner: ' + sorted[0].name + ' (' + sorted[0].score + ' pts) · Press R to Replay';
      scoreBox.textContent = sorted.map((p) => p.name + ':' + p.score).join(' | ');
    } else {
      const r = ROUNDS[roundIdx];
      roundSub.textContent = 'Round ' + (roundIdx + 1) + '/4: ' + r.name + ' — ' + r.desc;
      scoreBox.textContent = 'Time: ' + Math.ceil(roundTimer) + 's · ' + players.map((p) => p.name + ':' + p.score).join(' · ');
    }
  }

  window.addEventListener('keydown', (e) => {
    WS_SFX.unlock();
    keys.add(e.code);
    if (e.code === 'KeyR') initMedley();
    if (e.code === 'Space' || e.code === 'KeyE') triggerDash();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));

  function step(dt) {
    const gp = pollGamepad();
    if (gp.justPressed) { WS_SFX.unlock(); triggerDash(); }
    if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 1.1);
    if (phase !== 'play') return;
    roundTimer -= dt;
    if (roundTimer <= 0) {
      if (roundIdx + 1 < ROUNDS.length) startRound(roundIdx + 1);
      else {
        phase = 'podium';
        WS_SFX.play('victory');
        if (window.WS_JUICE && players[0]) window.WS_JUICE.saveBest(players[0].score);
        updateHud();
      }
      return;
    }

    // Update falling tiles (Round 2)
    if (roundIdx === 1) {
      for (const tl of tiles) {
        tl.timer -= dt;
        if (tl.state === 'solid' && tl.timer < 1.2) tl.state = 'shake';
        if (tl.state === 'shake' && tl.timer <= 0) { tl.state = 'gone'; WS_SFX.play('bump'); }
      }
    }

    // Move players (human + 3 AI rivals)
    for (const p of players) {
      if (!p.alive) continue;
      p.dashCd = Math.max(0, p.dashCd - dt);
      let ax = 0, ay = 0;
      if (p.isHuman) {
        if (keys.has('ArrowLeft') || keys.has('KeyA') || gp.left) ax -= 1;
        if (keys.has('ArrowRight') || keys.has('KeyD') || gp.right) ax += 1;
        if (keys.has('ArrowUp') || keys.has('KeyW') || gp.up) ay -= 1;
        if (keys.has('ArrowDown') || keys.has('KeyS') || gp.down) ay += 1;
        if (gp.ax !== 0) ax += gp.ax;
        if (gp.ay !== 0) ay += gp.ay;
      } else {
        // Smart rival AI per round
        if ((roundIdx === 0 || roundIdx === 3) && items.length > 0) {
          let best = items[0], bestD = 1e9;
          for (const it of items) {
            const d = Math.hypot(it.x - p.x, it.y - p.y);
            if (d < bestD) { bestD = d; best = it; }
          }
          ax = best.x - p.x; ay = best.y - p.y;
        } else if (roundIdx === 1) {
          const safe = tiles.find((t) => t.state === 'solid');
          if (safe) { ax = (safe.x + 38) - p.x; ay = (safe.y + 38) - p.y; }
        } else {
          const target = players[(p.id + 1) % players.length];
          ax = target.x - p.x; ay = target.y - p.y;
        }
      }
      const len = Math.hypot(ax, ay);
      if (len > 0.01) {
        const sp = p.isHuman ? 285 : (210 + p.id * 16);
        p.vx += ((ax / len) * sp - p.vx) * Math.min(1, dt * 7);
        p.vy += ((ay / len) * sp - p.vy) * Math.min(1, dt * 7);
      } else {
        p.vx *= Math.pow(0.84, dt * 60);
        p.vy *= Math.pow(0.84, dt * 60);
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (roundIdx === 2) {
        // Bumper ring knockout check
        if (Math.hypot(p.x - CX, p.y - CY) > 250) {
          p.alive = false;
          WS_SFX.play('fail');
          burst(p.x, p.y, p.color, 18);
          if (window.WS_JUICE) {
            window.WS_JUICE.shake(7, 0.16);
            window.WS_JUICE.popup(p.x, p.y - 24, 'OUT!', '#fb7185');
          }
          players.filter((o) => o.alive).forEach((o) => { o.score += 2; });
        }
      } else {
        p.x = Math.max(CX - 330, Math.min(CX + 330, p.x));
        p.y = Math.max(CY - 195, Math.min(CY + 195, p.y));
      }

      if (roundIdx === 1) {
        const onSafe = tiles.some((t) => t.state !== 'gone' && p.x >= t.x && p.x <= t.x + t.w && p.y >= t.y && p.y <= t.y + t.h);
        if (!onSafe) {
          p.alive = false;
          WS_SFX.play('fail');
          if (window.WS_JUICE) {
            window.WS_JUICE.shake(6, 0.14);
            window.WS_JUICE.popup(p.x, p.y - 24, 'FELL!', '#fb7185');
          }
          players.filter((o) => o.alive).forEach((o) => { o.score += 2; });
        }
      }
    }

    // Player-to-player bump collisions
    for (let i = 0; i < players.length; i++) {
      for (let j = i + 1; j < players.length; j++) {
        const a = players[i], b = players[j];
        if (!a.alive || !b.alive) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        if (d < 40 && d > 0.01) {
          const nx = dx / d, ny = dy / d;
          const force = roundIdx === 2 ? 320 : 180;
          a.vx -= nx * force; a.vy -= ny * force;
          b.vx += nx * force; b.vy += ny * force;
          WS_SFX.play('bump');
          if (window.WS_JUICE) window.WS_JUICE.shake(roundIdx === 2 ? 6 : 3, 0.12);
        }
      }
    }

    // Collect items
    if (roundIdx === 0 || roundIdx === 3) {
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        for (const p of players) {
          if (p.alive && Math.hypot(p.x - it.x, p.y - it.y) < 30) {
            p.score += it.value;
            WS_SFX.play('coin', it.star ? 1.35 : 1.0);
            burst(it.x, it.y, '#fde047', 10);
            if (p.isHuman) {
              flashAlpha = 0.16;
              flashColor = it.star ? '#fde047' : '#38bdf8';
              if (window.WS_JUICE) window.WS_JUICE.popup(it.x, it.y - 16, '+' + it.value, it.star ? '#fde047' : '#fbbf24');
            }
            items.splice(i, 1);
            spawnItem(roundIdx === 3);
            break;
          }
        }
      }
    }

    particles = particles.filter((pt) => { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt; return pt.life > 0; });
    updateHud();
  }

  function draw(dt) {
    const shook = window.WS_JUICE ? window.WS_JUICE.beginFrame(ctx, dt || 0.016) : false;
    const t = CFG.theme;
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, t.bg_top || '#312e81');
    grad.addColorStop(1, t.bg_bottom || '#1e1b4b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Arena floor with crisp drop-shadow
    if (roundIdx === 2) {
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 20;
      ctx.shadowOffsetY = 8;
      ctx.fillStyle = t.arena || '#334155';
      ctx.beginPath(); ctx.arc(CX, CY, 250, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = '#facc15'; ctx.lineWidth = 6; ctx.stroke();
    } else if (roundIdx === 1) {
      for (const tl of tiles) {
        if (tl.state === 'gone') continue;
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.35)';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetY = 5;
        ctx.fillStyle = tl.state === 'shake' ? '#f97316' : (t.arena || '#10b981');
        const jx = tl.state === 'shake' ? (Math.random() - 0.5) * 5 : 0;
        ctx.fillRect(tl.x + jx, tl.y, tl.w, tl.h);
        ctx.restore();
      }
    } else {
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 20;
      ctx.shadowOffsetY = 8;
      ctx.fillStyle = t.arena || '#1e293b';
      ctx.beginPath(); ctx.roundRect(CX - 350, CY - 215, 700, 430, 24); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4; ctx.stroke();
    }

    // Items
    for (const it of items) {
      ctx.save();
      ctx.shadowColor = it.star ? 'rgba(253,224,71,0.65)' : 'rgba(245,158,11,0.45)';
      ctx.shadowBlur = 10;
      ctx.fillStyle = it.star ? '#fde047' : '#f59e0b';
      ctx.beginPath(); ctx.arc(it.x, it.y, it.star ? 16 : 11, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Contestants
    for (const p of players) {
      if (!p.alive) continue;
      ctx.save();
      ctx.shadowColor = 'rgba(15,23,42,0.45)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 4;
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, 20, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = p.isHuman ? '#ffffff' : '#0f172a';
      ctx.lineWidth = p.isHuman ? 4 : 2;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(p.name, p.x, p.y - 26);
    }

    for (const pt of particles) {
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = Math.max(0, pt.life * 2);
      ctx.fillRect(pt.x - 3, pt.y - 3, 6, 6);
    }
    ctx.globalAlpha = 1;

    // Subtle vignette + score/dash flash
    const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, H * 0.36, W * 0.5, H * 0.5, W * 0.65);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(15,23,42,0.34)');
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
  initMedley();
  requestAnimationFrame(loop);
})();`;

  return { html, js };
}

export function buildPartyGodot(recipe) {
  const title = String(recipe.title).replace(/"/g, "'");
  const arenaHex = recipe.theme?.arena || '#1e293b';
  const mainGd = `extends Node3D
## Wishsmith Arcade — 4-Round Party Medley 3D (Godot 4.4.1, Grounded y=0, Procedural Audio)

var player: CharacterBody3D
var rivals: Array[MeshInstance3D] = []
var coins: Array[MeshInstance3D] = []
var sfx: Node
var hud_label: Label
var score := 0
var round_time := 15.0

func _ready() -> void:
	_setup_env()
	_build_arena()
	_build_contestants()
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
	sun.rotation_degrees = Vector3(-52, 25, 0)
	sun.light_energy = 1.25
	add_child(sun)

	var cam := Camera3D.new()
	cam.position = Vector3(0.0, 12.5, 11.5)
	cam.current = true
	add_child(cam)
	cam.look_at(Vector3.ZERO)

func _build_arena() -> void:
	var body := StaticBody3D.new()
	body.position = Vector3(0, -0.35, 0)
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(14.0, 0.7, 10.0)
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("${arenaHex}")
	bm.material = mat
	mi.mesh = bm
	body.add_child(mi)
	var cs := CollisionShape3D.new()
	var sh := BoxShape3D.new()
	sh.size = Vector3(14.0, 0.7, 10.0)
	cs.shape = sh
	body.add_child(cs)
	add_child(body)

	for pos in [Vector3(-3, 0.35, -2), Vector3(3, 0.35, -2), Vector3(0, 0.35, 2.5), Vector3(-4, 0.35, 2), Vector3(4, 0.35, 2)]:
		var c := MeshInstance3D.new()
		var sm := SphereMesh.new()
		sm.radius = 0.35
		sm.height = 0.7
		var cmat := StandardMaterial3D.new()
		cmat.albedo_color = Color("#facc15")
		sm.material = cmat
		c.mesh = sm
		c.position = pos
		c.add_to_group("float_exempt")
		add_child(c)
		coins.append(c)

func _build_contestants() -> void:
	player = CharacterBody3D.new()
	player.position = Vector3(0.0, 0.55, 0.0)
	var mi := MeshInstance3D.new()
	var cap := CapsuleMesh.new()
	cap.radius = 0.38
	cap.height = 1.1
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#38bdf8")
	cap.material = mat
	mi.mesh = cap
	player.add_child(mi)
	var cs := CollisionShape3D.new()
	var sh := CapsuleShape3D.new()
	sh.radius = 0.38
	sh.height = 1.1
	cs.shape = sh
	player.add_child(cs)
	add_child(player)

	var rival_cols := [Color("#f472b6"), Color("#facc15"), Color("#4ade80")]
	var rival_pos := [Vector3(-4, 0.55, -3), Vector3(4, 0.55, -3), Vector3(0, 0.55, -3.5)]
	for i in range(3):
		var r := MeshInstance3D.new()
		var rc := CapsuleMesh.new()
		rc.radius = 0.36
		rc.height = 1.05
		var rmat := StandardMaterial3D.new()
		rmat.albedo_color = rival_cols[i]
		rc.material = rmat
		r.mesh = rc
		r.position = rival_pos[i]
		add_child(r)
		rivals.append(r)

func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	hud_label = Label.new()
	hud_label.position = Vector2(20, 16)
	hud_label.text = "${title} — Round 1/4 | Score: 0"
	cl.add_child(hud_label)

func _physics_process(delta: float) -> void:
	round_time = maxf(0.0, round_time - delta)
	var vx := Input.get_axis("move_left", "move_right")
	var vz := Input.get_axis("move_forward", "move_back")
	player.velocity.x = vx * 6.5
	player.velocity.z = vz * 6.5
	if not player.is_on_floor():
		player.velocity.y -= 20.0 * delta
	player.move_and_slide()
	player.position.x = clampf(player.position.x, -6.5, 6.5)
	player.position.z = clampf(player.position.z, -4.5, 4.5)

	for i in range(rivals.size()):
		var r := rivals[i]
		var ang := Time.get_ticks_msec() * 0.0012 + i * 2.1
		r.position.x = clampf(cos(ang) * 4.2, -6.0, 6.0)
		r.position.z = clampf(sin(ang * 1.3) * 3.0, -4.0, 4.0)

	for c in coins:
		if c.visible and c.position.distance_to(player.position) < 1.1:
			c.visible = false
			score += 1
			if sfx: sfx.play_sfx("coin")
			hud_label.text = "${title} — Round 1/4 | Score: %d" % score
`;
  return { mainGd };
}
