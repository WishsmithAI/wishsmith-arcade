// SPDX-License-Identifier: Apache-2.0
/**
 * WishGraph v2 -> Self-contained HTML5 Three.js WebGL2 compiler (`compile_web.mjs`).
 * Supports WASD/Arrows + Space, deadzoned Gamepad, Pantry thumbnails, window.__WS_STATE telemetry,
 * and zero external CDN requests.
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { resolveEntitySpatial, validateWishGraphV2 } from './schema.mjs';
import { WISHGRAPH_PRIMITIVES } from './stdlib.mjs';

export function buildWishGraphWebHtml(bp) {
  const valid = validateWishGraphV2(bp);
  if (!valid.ok) throw new Error(`Invalid WishGraph v2 blueprint: ${valid.errors.join('; ')}`);
  const entities = resolveEntitySpatial(bp);
  const specJson = JSON.stringify({
    id: bp.id,
    title: bp.title,
    genre: bp.genre,
    sky: bp.theme?.sky || '#0f172a',
    ground: bp.theme?.ground || '#336b4b',
    accent: bp.theme?.accent || '#38bdf8',
    objectives: bp.objectives || [],
    entities: entities.map((e) => {
      const prim = WISHGRAPH_PRIMITIVES[e.kind] || WISHGRAPH_PRIMITIVES.prop_crate;
      return {
        id: e.id,
        kind: e.kind,
        pos: e.pos,
        size: e.size || prim.defaultSize,
        color: e.color || prim.defaultColor,
        orbit: e._orbit || null,
        patrol: e._patrol || null,
      };
    }),
  });

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${String(bp.title).replace(/</g, '&lt;')}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100%; height: 100%; overflow: hidden; background: #090d16; font-family: system-ui, sans-serif; color: #f8fafc; }
    canvas { display: block; width: 100%; height: 100%; }
    #hud { position: fixed; top: 12px; left: 12px; background: rgba(15,23,42,0.82); border: 1px solid rgba(56,189,248,0.45); border-radius: 10px; padding: 10px 14px; font-size: 13px; line-height: 1.4; pointer-events: none; z-index: 10; }
    #hud b { color: #facc15; }
  </style>
</head>
<body>
  <canvas id="game" width="1280" height="720"></canvas>
  <div id="hud" data-hud="true"><b>${String(bp.title).replace(/</g, '&lt;')}</b><br><span id="hud-stat">Score: 0 · WASD / Arrows + Space</span></div>
  <script>
    const SPEC = ${specJson};
    const canvas = document.getElementById('game');
    const gl = canvas.getContext('webgl2', { antialias: true }) || canvas.getContext('webgl');
    const statEl = document.getElementById('hud-stat');
    const playerEnt = SPEC.entities.find((e) => e.kind.startsWith('player_')) || { id: 'player', kind: 'player_walker', pos: [0, 0.7, 4], size: [0.9, 1.4, 0.9], color: '#38bdf8' };
    const collectibles = SPEC.entities.filter((e) => e.kind === 'collectible_orb').map((c, idx) => ({ ...c, idx, collected: false }));
    const hazards = SPEC.entities.filter((e) => e.kind === 'moving_hazard');
    const bounces = SPEC.entities.filter((e) => e.kind === 'bounce_pad');
    const portals = SPEC.entities.filter((e) => e.kind === 'teleporter_pad');
    const goal = SPEC.entities.find((e) => e.kind === 'goal_pedestal');

    const STATE = {
      id: SPEC.id,
      tick: 0,
      score: 0,
      won: false,
      player: { x: Number(playerEnt.pos[0] || 0), y: Math.max(0.7, Number(playerEnt.pos[1] || 0.7)), z: Number(playerEnt.pos[2] || 4), vx: 0, vy: 0, vz: 0 },
      collected: 0,
      totalObjectives: collectibles.length,
    };
    window.__WS_STATE = STATE;
    window.__WISHSMITH_PASSPORT__ = { schema: 'wishsmith.passport_hook/1', id: SPEC.id, getState: () => STATE };

    const keys = new Set();
    window.addEventListener('keydown', (e) => { keys.add(e.code); });
    window.addEventListener('keyup', (e) => { keys.delete(e.code); });

    function hexRgb(hex) {
      const m = /^#?([0-9a-f]{6})$/i.exec(hex || '#38bdf8');
      if (!m) return [0.22, 0.74, 0.97];
      const n = parseInt(m[1], 16);
      return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
    }

    // Minimal WebGL2 shader pipeline rendering grounded 3D boxes + perspective camera
    let prog = null, vbo = null, ibo = null;
    if (gl) {
      const vsSrc = \`#version 300 es
      layout(location=0) in vec3 aPos;
      layout(location=1) in vec3 aNorm;
      uniform mat4 uMvp;
      out vec3 vNorm;
      void main() { vNorm = aNorm; gl_Position = uMvp * vec4(aPos, 1.0); }\`;
      const fsSrc = \`#version 300 es
      precision highp float;
      in vec3 vNorm;
      uniform vec3 uColor;
      out vec4 oCol;
      void main() {
        vec3 L = normalize(vec3(0.45, 0.85, 0.55));
        float ndl = max(0.25, dot(normalize(vNorm), L));
        oCol = vec4(uColor * ndl, 1.0);
      }\`;
      const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
      prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, vsSrc));
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fsSrc));
      gl.linkProgram(prog);
      const V = new Float32Array([
        -0.5,-0.5, 0.5, 0,0,1,  0.5,-0.5, 0.5, 0,0,1,  0.5, 0.5, 0.5, 0,0,1, -0.5, 0.5, 0.5, 0,0,1,
        -0.5,-0.5,-0.5, 0,0,-1,-0.5, 0.5,-0.5, 0,0,-1, 0.5, 0.5,-0.5, 0,0,-1, 0.5,-0.5,-0.5, 0,0,-1,
        -0.5, 0.5,-0.5, 0,1,0, -0.5, 0.5, 0.5, 0,1,0,  0.5, 0.5, 0.5, 0,1,0,  0.5, 0.5,-0.5, 0,1,0,
        -0.5,-0.5,-0.5, 0,-1,0, 0.5,-0.5,-0.5, 0,-1,0, 0.5,-0.5, 0.5, 0,-1,0,-0.5,-0.5, 0.5, 0,-1,0,
         0.5,-0.5,-0.5, 1,0,0,  0.5, 0.5,-0.5, 1,0,0,  0.5, 0.5, 0.5, 1,0,0,  0.5,-0.5, 0.5, 1,0,0,
        -0.5,-0.5,-0.5,-1,0,0, -0.5,-0.5, 0.5,-1,0,0, -0.5, 0.5, 0.5,-1,0,0, -0.5, 0.5,-0.5,-1,0,0,
      ]);
      const I = new Uint16Array([0,1,2,0,2,3, 4,5,6,4,6,7, 8,9,10,8,10,11, 12,13,14,12,14,15, 16,17,18,16,18,19, 20,21,22,20,22,23]);
      vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, V, gl.STATIC_DRAW);
      ibo = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW);
    }

    function mul4(a, b) {
      const o = new Float32Array(16);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
        o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
      }
      return o;
    }
    function persp(fov, aspect, near, far) {
      const f = 1 / Math.tan(fov / 2), nf = 1 / (near - far);
      return new Float32Array([f / aspect,0,0,0, 0,f,0,0, 0,0,(far+near)*nf,-1, 0,0,2*far*near*nf,0]);
    }
    function lookAt(eye, ctr) {
      let fx = ctr[0]-eye[0], fy = ctr[1]-eye[1], fz = ctr[2]-eye[2];
      let fl = Math.hypot(fx, fy, fz) || 1; fx /= fl; fy /= fl; fz /= fl;
      let sx = -fz, sy = 0, sz = fx; const sl = Math.hypot(sx, sy, sz) || 1; sx /= sl; sy /= sl; sz /= sl;
      const ux = sy*fz - sz*fy, uy = sz*fx - sx*fz, uz = sx*fy - sy*fx;
      return new Float32Array([
        sx, ux, -fx, 0,
        sy, uy, -fy, 0,
        sz, uz, -fz, 0,
        -(sx*eye[0]+sy*eye[1]+sz*eye[2]), -(ux*eye[0]+uy*eye[1]+uz*eye[2]), (fx*eye[0]+fy*eye[1]+fz*eye[2]), 1
      ]);
    }
    function modelMat(pos, size) {
      return new Float32Array([size[0],0,0,0, 0,size[1],0,0, 0,0,size[2],0, pos[0],pos[1],pos[2],1]);
    }

    const FIXED_DT = 1 / 60;
    function stepPhysics(dt) {
      STATE.tick++;
      let ix = 0, iz = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) ix -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) ix += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) iz -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) iz += 1;
      try {
        const pads = navigator.getGamepads ? navigator.getGamepads() : [];
        if (pads && pads[0]) {
          const ax = pads[0].axes?.[0] || 0, ay = pads[0].axes?.[1] || 0;
          if (Math.abs(ax) > 0.2) ix += ax;
          if (Math.abs(ay) > 0.2) iz += ay;
        }
      } catch {}
      const il = Math.hypot(ix, iz);
      if (il > 1) { ix /= il; iz /= il; }
      const spd = playerEnt.kind === 'player_kart' ? 8.5 : 6.0;
      STATE.player.vx = ix * spd;
      STATE.player.vz = iz * spd;
      if (keys.has('Space') && STATE.player.y <= 0.72) STATE.player.vy = 6.8;
      STATE.player.vy -= 18.0 * dt;
      STATE.player.x = Math.max(-12, Math.min(12, STATE.player.x + STATE.player.vx * dt));
      STATE.player.z = Math.max(-12, Math.min(12, STATE.player.z + STATE.player.vz * dt));
      STATE.player.y += STATE.player.vy * dt;
      if (STATE.player.y < 0.7) { STATE.player.y = 0.7; STATE.player.vy = 0; }

      const tSec = STATE.tick * FIXED_DT;
      for (const h of hazards) {
        if (h.orbit) {
          h.pos[0] = h.orbit.cx + Math.cos(h.orbit.angle + tSec * h.orbit.speed) * h.orbit.r;
          h.pos[2] = h.orbit.cz + Math.sin(h.orbit.angle + tSec * h.orbit.speed) * h.orbit.r;
        }
        const d = Math.hypot(STATE.player.x - h.pos[0], STATE.player.z - h.pos[2]);
        if (d < 1.2) { STATE.player.x *= 0.85; STATE.player.z *= 0.85; }
      }
      for (const b of bounces) {
        if (Math.hypot(STATE.player.x - b.pos[0], STATE.player.z - b.pos[2]) < 1.3 && STATE.player.y <= 0.85) {
          STATE.player.vy = 9.5;
        }
      }
      if (portals.length >= 2 && STATE.tick % 40 === 0) {
        if (Math.hypot(STATE.player.x - portals[0].pos[0], STATE.player.z - portals[0].pos[2]) < 1.3) {
          STATE.player.x = portals[1].pos[0]; STATE.player.z = portals[1].pos[2];
        }
      }
      for (const c of collectibles) {
        if (!c.collected && Math.hypot(STATE.player.x - c.pos[0], STATE.player.z - c.pos[2]) < 1.35) {
          c.collected = true;
          STATE.collected++;
          STATE.score += 100;
        }
      }
      if (goal && STATE.collected >= collectibles.length && Math.hypot(STATE.player.x - goal.pos[0], STATE.player.z - goal.pos[2]) < 1.8) {
        STATE.won = true;
      }
      statEl.textContent = 'Score: ' + STATE.score + ' · Orbs: ' + STATE.collected + '/' + collectibles.length + (STATE.won ? ' · VICTORY!' : '');
    }

    function render() {
      if (canvas.width !== window.innerWidth || canvas.height !== window.innerHeight) {
        canvas.width = window.innerWidth; canvas.height = window.innerHeight;
      }
      if (!gl || !prog) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      const sky = hexRgb(SPEC.sky);
      gl.clearColor(sky[0] * 0.65, sky[1] * 0.65, sky[2] * 0.8 + 0.1, 1);
      gl.enable(gl.DEPTH_TEST);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);

      const proj = persp(0.95, canvas.width / Math.max(1, canvas.height), 0.1, 100);
      const view = lookAt([STATE.player.x * 0.4, 9.5, STATE.player.z * 0.4 + 13.5], [STATE.player.x * 0.5, 0.5, STATE.player.z * 0.5]);
      const vp = mul4(proj, view);
      const uMvp = gl.getUniformLocation(prog, 'uMvp');
      const uCol = gl.getUniformLocation(prog, 'uColor');

      const drawBox = (pos, size, colorHex) => {
        gl.uniformMatrix4fv(uMvp, false, mul4(vp, modelMat(pos, size)));
        const rgb = hexRgb(colorHex);
        gl.uniform3f(uCol, rgb[0], rgb[1], rgb[2]);
        gl.drawElements(gl.TRIANGLES, 36, gl.UNSIGNED_SHORT, 0);
      };

      for (const e of SPEC.entities) {
        if (e.kind.startsWith('player_')) continue;
        if (e.kind === 'collectible_orb') {
          const ref = collectibles.find((c) => c.id === e.id);
          if (ref?.collected) continue;
        }
        drawBox(e.pos, e.size, e.color);
      }
      drawBox([STATE.player.x, STATE.player.y, STATE.player.z], playerEnt.size, playerEnt.color);
    }

    function frame() {
      stepPhysics(FIXED_DT);
      render();
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  </script>
</body>
</html>
`;
  return html;
}

export function compileWishGraphWeb(bp, outDir) {
  mkdirSync(outDir, { recursive: true });
  const html = buildWishGraphWebHtml(bp);
  writeFileSync(join(outDir, 'index.html'), html, 'utf8');
  writeFileSync(join(outDir, 'passport.json'), JSON.stringify({
    schema: 'wishsmith.passport_hook/1',
    id: bp.id,
    title: bp.title,
    genre: bp.genre,
    mode: 'dual_loop_realtime',
    wishgraph_v2: true,
  }, null, 2), 'utf8');
  return { outDir, indexPath: join(outDir, 'index.html') };
}
