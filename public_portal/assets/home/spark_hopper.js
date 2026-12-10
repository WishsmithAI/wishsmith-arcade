// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Compact 60 FPS Star-Anvil Spark Hopper for /404.html and /offline.html (zero deps, zero inline scripts).
(function () {
  'use strict';
  const canvas = document.getElementById('spark-hopper-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const scoreEl = document.getElementById('hopper-score');
  const W = canvas.width;
  const H = canvas.height;
  const groundY = H - 34;
  let py = groundY;
  let vy = 0;
  let score = 0;
  let speed = 220;
  let calm = false;
  let obstacles = [{ x: W + 60, w: 18, h: 26 }];
  let sparks = [{ x: W + 180, y: groundY - 48, taken: false }];
  let lastT = performance.now();

  function jump() {
    if (py >= groundY - 2) vy = -430;
  }
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
      e.preventDefault();
      jump();
    }
  });
  canvas.addEventListener('pointerdown', jump);
  const calmBtn = document.getElementById('hopper-calm-btn');
  if (calmBtn) calmBtn.addEventListener('click', () => { calm = !calm; calmBtn.textContent = calm ? 'Calm Pace: ON' : 'Calm Pace: OFF'; });

  function tick(now) {
    const dt = Math.min(0.04, (now - lastT) / 1000);
    lastT = now;
    const pace = calm ? 0.65 : 1.0;
    vy += 1280 * dt;
    py += vy * dt;
    if (py > groundY) { py = groundY; vy = 0; }

    ctx.fillStyle = '#0b1020';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#1d2d57';
    ctx.fillRect(0, groundY + 14, W, H - groundY);

    // Player Star-Anvil diamond
    ctx.fillStyle = '#f6c95d';
    ctx.beginPath();
    ctx.moveTo(64, py - 14);
    ctx.lineTo(78, py);
    ctx.lineTo(64, py + 14);
    ctx.lineTo(50, py);
    ctx.closePath();
    ctx.fill();

    for (const o of obstacles) {
      o.x -= speed * pace * dt;
      ctx.fillStyle = '#5eead4';
      ctx.fillRect(o.x, groundY + 14 - o.h, o.w, o.h);
      if (o.x + o.w < 0) {
        o.x = W + 80 + Math.random() * 140;
        o.h = 20 + Math.floor(Math.random() * 20);
        score += 10;
      }
      if (!calm && Math.abs(64 - (o.x + o.w * 0.5)) < 16 && py + 10 > groundY + 14 - o.h) {
        score = Math.max(0, score - 5);
        o.x = W + 120;
      }
    }
    for (const s of sparks) {
      s.x -= speed * pace * dt;
      if (!s.taken) {
        ctx.fillStyle = '#6ee7f9';
        ctx.beginPath();
        ctx.arc(s.x, s.y, 6, 0, Math.PI * 2);
        ctx.fill();
        if (Math.hypot(64 - s.x, py - s.y) < 22) {
          s.taken = true;
          score += 25;
        }
      }
      if (s.x < -20) {
        s.x = W + 160 + Math.random() * 180;
        s.y = groundY - 36 - Math.random() * 44;
        s.taken = false;
      }
    }
    if (scoreEl) scoreEl.textContent = String(score);
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();
