// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Wishsmith Toybox Juice — Shared Three.js WebGL2 Runtime (MIT License)
 * Zero-CDN, offline-first 3D runtime with GLB streaming, procedural fallbacks,
 * spring squash/stretch, hitstop, camera shake, input/gamepad, and Passport bridge.
 */

import * as THREE from './vendor/three.module.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { clone as cloneSkinned } from './vendor/SkeletonUtils.js';
import {
  SpringScalar,
  SpringVec3,
  SpringSquashStretch,
  CameraShake,
  HitStop,
  SpringRigController,
} from './spring_physics.js';
import { KokoroVoiceBank } from './kokoro_voice_bank.js';
import { resolvePantryGlb } from './pantry_range_stream.js';
import { attachWave9Juice } from './wave9_polish.js';

export {
  THREE,
  SpringScalar,
  SpringVec3,
  SpringSquashStretch,
  CameraShake,
  HitStop,
  SpringRigController,
  KokoroVoiceBank,
};

if (typeof window !== 'undefined') {
  window.__WISHSMITH_PASSPORT__ = {
    ...(window.__WISHSMITH_PASSPORT__ || {}),
    schema: 'wishsmith.passport_runtime/1',
  };
  window.__WISHSMITH_RANGE_STREAM__ = window.__WISHSMITH_RANGE_STREAM__ || {
    ready: true,
    mode: 'local',
    assetsStreamed: 0,
    bytesStreamed: 0,
  };
}

const ANIM_KEYS = ['idle', 'walk', 'run', 'jump', 'wave', 'activate'];
const DEADZONE = 0.15;

function createFallbackVisual(shape, color, scale) {
  const holder = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.35,
    metalness: 0.12,
    emissive: new THREE.Color(color).multiplyScalar(0.12),
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    roughness: 0.25,
    metalness: 0.08,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    roughness: 0.2,
  });

  if (shape === 'box' || shape === 'kart') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.52, 1.45), baseMat);
    body.position.y = 0.42;
    body.castShadow = true;
    body.receiveShadow = true;
    holder.add(body);

    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.38, 0.65), trimMat);
    cab.position.set(0, 0.78, -0.05);
    cab.castShadow = true;
    holder.add(cab);

    const wheelGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.18, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    const wheelOffsets = [
      [-0.6, 0.24, 0.46],
      [0.6, 0.24, 0.46],
      [-0.6, 0.24, -0.46],
      [0.6, 0.24, -0.46],
    ];
    for (const [wx, wy, wz] of wheelOffsets) {
      const w = new THREE.Mesh(wheelGeo, eyeMat);
      w.position.set(wx, wy, wz);
      w.castShadow = true;
      holder.add(w);
    }
  } else if (shape === 'sphere' || shape === 'ball') {
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 16), baseMat);
    sphere.position.y = 0.5;
    sphere.castShadow = true;
    sphere.receiveShadow = true;
    holder.add(sphere);

    const band = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.05, 8, 24), trimMat);
    band.position.y = 0.5;
    band.rotation.x = Math.PI / 2;
    holder.add(band);
  } else if (shape === 'cone' || shape === 'rocket') {
    const hull = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.35, 14), baseMat);
    hull.position.y = 0.675;
    hull.castShadow = true;
    holder.add(hull);

    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.2, 12), trimMat);
    ring.position.y = 0.1;
    holder.add(ring);
  } else if (shape === 'tree' || shape === 'prop') {
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.8 });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.65, 10), trunkMat);
    trunk.position.y = 0.325;
    trunk.castShadow = true;
    holder.add(trunk);

    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.62, 1), baseMat);
    crown.position.y = 1.05;
    crown.castShadow = true;
    holder.add(crown);
  } else {
    // Default stylized toybox capsule character with eyes & feet ring
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 0.56, 8, 16), baseMat);
    body.position.y = 0.66;
    body.castShadow = true;
    body.receiveShadow = true;
    holder.add(body);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.16, 0.14), trimMat);
    visor.position.set(0, 0.88, 0.34);
    holder.add(visor);

    for (const ex of [-0.11, 0.11]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), eyeMat);
      eye.position.set(ex, 0.88, 0.41);
      holder.add(eye);
    }

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.08, 16), trimMat);
    base.position.y = 0.04;
    base.receiveShadow = true;
    holder.add(base);
  }

  holder.scale.setScalar(scale);
  return holder;
}

function disposeObjectTree(root) {
  if (!root) return;
  root.traverse((obj) => {
    if (obj.geometry && typeof obj.geometry.dispose === 'function') {
      obj.geometry.dispose();
    }
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (m && typeof m.dispose === 'function') m.dispose();
      }
    }
  });
}

function toVec3Tuple(pos) {
  if (Array.isArray(pos)) return [pos[0] || 0, pos[1] || 0, pos[2] || 0];
  if (pos && typeof pos === 'object') return [pos.x || 0, pos.y || 0, pos.z || 0];
  return [0, 0, 0];
}

export function createToyboxApp(opts = {}) {
  const {
    canvas = null,
    width = 1280,
    height = 720,
    skyColor = '#0ea5e9',
    groundColor = '#15803d',
    fogColor = null,
    cameraPos = [0, 8, 13],
    cameraLookAt = [0, 0.5, 0],
    gameMeta = {},
  } = opts;
  if (typeof window !== 'undefined') {
    window.__WISHSMITH_RANGE_STREAM__ = window.__WISHSMITH_RANGE_STREAM__ || {
      ready: true,
      mode: 'local',
      assetsStreamed: 0,
      bytesStreamed: 0,
    };
  }
  let targetCanvas = canvas;
  if (!targetCanvas && typeof document !== 'undefined') {
    targetCanvas = document.getElementById('game-canvas');
    if (!targetCanvas) {
      targetCanvas = document.createElement('canvas');
      targetCanvas.id = 'game-canvas';
      targetCanvas.width = width;
      targetCanvas.height = height;
      document.body?.appendChild(targetCanvas);
    }
  }
  if (targetCanvas) {
    targetCanvas.width = width;
    targetCanvas.height = height;
  }

  const renderer = new THREE.WebGLRenderer({
    canvas: targetCanvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min((typeof window !== 'undefined' && window.devicePixelRatio) || 1, 2));
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  if (typeof window !== 'undefined') {
    try {
      const gl = renderer.getContext();
      const dbg = gl && gl.getExtension('WEBGL_debug_renderer_info');
      const unmasked = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : null;
      const fallbackInfo = gl ? gl.getParameter(gl.RENDERER) : 'webgl2';
      window.__WISHSMITH_WEBGL_RENDERER__ = String(unmasked || fallbackInfo || 'webgl2');
    } catch {
      window.__WISHSMITH_WEBGL_RENDERER__ = 'webgl2';
    }
  }

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(skyColor);
  if (fogColor) {
    scene.fog = new THREE.Fog(fogColor, 20, 75);
  }

  const hemiLight = new THREE.HemisphereLight(0xffffff, groundColor, 0.85);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.35);
  sunLight.position.set(10, 18, 12);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 65;
  sunLight.shadow.camera.left = -22;
  sunLight.shadow.camera.right = 22;
  sunLight.shadow.camera.top = 22;
  sunLight.shadow.camera.bottom = -22;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 220);
  camera.position.set(cameraPos[0], cameraPos[1], cameraPos[2]);
  camera.lookAt(cameraLookAt[0], cameraLookAt[1], cameraLookAt[2]);

  const wave9 = attachWave9Juice(THREE, scene, renderer, camera, opts);

  const shake = new CameraShake();
  const hitStop = new HitStop();
  const voices = new KokoroVoiceBank('./voices');
  voices.init();

  // Shared GLTF loader + promise cache
  const gltfLoader = new GLTFLoader();
  const gltfCache = new Map();

  // Input state (keyboard + pointer + gamepads)
  const keysDown = new Set();
  const keysJustPressed = new Set();
  const prevGpButtons = new Map();
  const currGpButtons = new Map();

  const pointer = { x: 0, y: 0, ndcX: 0, ndcY: 0, down: false, justDown: false };

  const onKeyDown = (e) => {
    const code = e.code || e.key;
    if (!code) return;
    if (!keysDown.has(code)) {
      keysJustPressed.add(code);
    }
    keysDown.add(code);
  };

  const onKeyUp = (e) => {
    const code = e.code || e.key;
    if (!code) return;
    keysDown.delete(code);
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
  }

  if (targetCanvas) {
    const updatePointerCoords = (ev) => {
      const rect = targetCanvas.getBoundingClientRect();
      const rw = rect.width || width;
      const rh = rect.height || height;
      const px = ((ev.clientX - rect.left) / rw) * width;
      const py = ((ev.clientY - rect.top) / rh) * height;
      pointer.x = px;
      pointer.y = py;
      pointer.ndcX = (px / width) * 2 - 1;
      pointer.ndcY = -((py / height) * 2 - 1);
    };
    targetCanvas.addEventListener('pointermove', updatePointerCoords);
    targetCanvas.addEventListener('pointerdown', (ev) => {
      updatePointerCoords(ev);
      if (!pointer.down) pointer.justDown = true;
      pointer.down = true;
    });
    if (typeof window !== 'undefined') {
      window.addEventListener('pointerup', () => {
        pointer.down = false;
      });
    }
  }

  function pollGamepads() {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return;
    const pads = navigator.getGamepads() || [];
    for (let i = 0; i < 4; i++) {
      const gp = pads[i];
      const prev = currGpButtons.get(i) || [];
      prevGpButtons.set(i, prev);
      const next = [];
      if (gp && gp.buttons) {
        for (let b = 0; b < gp.buttons.length; b++) {
          next.push(Boolean(gp.buttons[b]?.pressed));
        }
      }
      currGpButtons.set(i, next);
    }
  }

  function gpAxis(idx) {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
      return { x: 0, y: 0 };
    }
    const pads = navigator.getGamepads() || [];
    const gp = pads[idx];
    if (!gp || !gp.axes) return { x: 0, y: 0 };
    const rawX = gp.axes[0] || 0;
    const rawY = gp.axes[1] || 0;
    return {
      x: Math.abs(rawX) > DEADZONE ? rawX : 0,
      y: Math.abs(rawY) > DEADZONE ? rawY : 0,
    };
  }

  function gpJustPressed(idx, btnIndex = 0) {
    const curr = currGpButtons.get(idx);
    const prev = prevGpButtons.get(idx);
    return Boolean(curr?.[btnIndex] && !prev?.[btnIndex]);
  }

  const playerActionKeys = ['Space', 'Enter', 'KeyQ', 'KeyP'];

  const input = {
    pointer,
    isDown(code) {
      return keysDown.has(code);
    },
    justPressed(code) {
      return keysJustPressed.has(code);
    },
    gamepadAxis(idx) {
      return gpAxis(idx);
    },
    axisP1() {
      const kx = (keysDown.has('KeyD') ? 1 : 0) - (keysDown.has('KeyA') ? 1 : 0);
      const ky = (keysDown.has('KeyS') ? 1 : 0) - (keysDown.has('KeyW') ? 1 : 0);
      if (kx !== 0 || ky !== 0) return { x: kx, y: ky };
      return gpAxis(0);
    },
    axisP2() {
      const kx = (keysDown.has('ArrowRight') ? 1 : 0) - (keysDown.has('ArrowLeft') ? 1 : 0);
      const ky = (keysDown.has('ArrowDown') ? 1 : 0) - (keysDown.has('ArrowUp') ? 1 : 0);
      if (kx !== 0 || ky !== 0) return { x: kx, y: ky };
      return gpAxis(1);
    },
    p1Action() {
      return keysJustPressed.has('Space') || keysJustPressed.has('KeyE') || gpJustPressed(0, 0);
    },
    p2Action() {
      return keysJustPressed.has('Enter') || keysJustPressed.has('ShiftRight') || gpJustPressed(1, 0);
    },
    anyButton(playerIdx = 0) {
      const code = playerActionKeys[playerIdx];
      return (code ? keysJustPressed.has(code) : false) || gpJustPressed(playerIdx, 0);
    },
    _endFrame() {
      keysJustPressed.clear();
      pointer.justDown = false;
    },
  };

  // Actors & bursts registry
  const actors = [];
  const bursts = [];
  const sharedSparkGeo = new THREE.SphereGeometry(0.11, 8, 6);

  function loadGltfOnce(id) {
    if (!gltfCache.has(id)) {
      const localUrl = `./assets/${id}.glb`;
      const indexUrl = './assets/pantry_pack_index.json';
      const promise = (async () => {
        try {
          const res = await resolvePantryGlb(id, { localUrl, indexUrl });
          if (res && res.buffer) {
            return await new Promise((resolve) => {
              try {
                gltfLoader.parse(
                  res.buffer,
                  './assets/',
                  (gltf) => resolve(gltf),
                  () => resolve(null)
                );
              } catch {
                resolve(null);
              }
            });
          }
          const targetUrl = (res && res.url) || localUrl;
          return await new Promise((resolve) => {
            try {
              gltfLoader.load(
                targetUrl,
                (gltf) => resolve(gltf),
                undefined,
                () => resolve(null)
              );
            } catch {
              resolve(null);
            }
          });
        } catch {
          return await new Promise((resolve) => {
            try {
              gltfLoader.load(
                localUrl,
                (gltf) => resolve(gltf),
                undefined,
                () => resolve(null)
              );
            } catch {
              resolve(null);
            }
          });
        }
      })();
      gltfCache.set(id, promise);
    }
    return gltfCache.get(id);
  }

  function loadGlbActor(
    id,
    {
      position = [0, 0, 0],
      scale = 1,
      fallbackColor = '#38bdf8',
      fallbackShape = 'capsule',
      upright = false,
    } = {}
  ) {
    const [px, py, pz] = toVec3Tuple(position);
    const group = new THREE.Group();
    group.position.set(px, py, pz);

    const visualRoot = new THREE.Group();
    const rigWrapper = new THREE.Group();
    visualRoot.add(rigWrapper);
    group.add(visualRoot);

    const fallbackHolder = createFallbackVisual(fallbackShape, fallbackColor, scale);
    rigWrapper.add(fallbackHolder);
    scene.add(group);

    const squashCtrl = new SpringSquashStretch(visualRoot, { stiffness: 260, damping: 18 });
    const rigCtrl = new SpringRigController(rigWrapper, { stiffness: 150, damping: 13 });

    let mixer = null;
    const clips = {};
    let activeAction = null;
    let activeName = '';

    const handle = {
      group,
      ready: false,
      clips,
      _updatedThisFrame: false,
      setAnim(name) {
        if (!mixer || !name) return;
        const key = String(name).toLowerCase();
        const nextAction = clips[key];
        if (!nextAction || nextAction === activeAction) return;
        nextAction.reset();
        nextAction.enabled = true;
        if (activeAction) {
          activeAction.crossFadeTo(nextAction, 0.16, true);
        }
        nextAction.play();
        activeAction = nextAction;
        activeName = key;
      },
      squash(sx = 1.25, sy = 0.72, sz = 1.25) {
        squashCtrl.squash(sx, sy, sz);
      },
      kick(impulseY = 4.5) {
        squashCtrl.kick(impulseY);
      },
      setFacing(rad) {
        group.rotation.y = rad;
      },
      update(dt, isMoving = false) {
        handle._updatedThisFrame = true;
        if (mixer && dt > 0) mixer.update(dt);
        squashCtrl.step(dt);
        if (upright) {
          rigWrapper.position.set(0, 0, 0);
          rigWrapper.rotation.set(0, 0, 0);
        } else {
          rigCtrl.update(dt, isMoving);
        }
      },
    };

    actors.push(handle);

    loadGltfOnce(id).then((gltf) => {
      if (!gltf || !gltf.scene) return;
      try {
        const model = cloneSkinned(gltf.scene);
        if (scale !== 1) model.scale.setScalar(scale);
        model.traverse((node) => {
          if (node.isMesh) {
            node.castShadow = true;
            node.receiveShadow = true;
          }
        });
        model.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(model);
        if (Number.isFinite(box.min.y)) {
          model.position.y -= box.min.y;
        }

        rigWrapper.remove(fallbackHolder);
        disposeObjectTree(fallbackHolder);
        rigWrapper.add(model);

        mixer = new THREE.AnimationMixer(model);
        const animList = Array.isArray(gltf.animations) ? gltf.animations : [];
        for (const clip of animList) {
          if (!clip) continue;
          const lower = String(clip.name || '').toLowerCase();
          if (lower) clips[lower] = mixer.clipAction(clip);
          for (const key of ANIM_KEYS) {
            if (lower === key || (!clips[key] && lower.includes(key))) {
              clips[key] = mixer.clipAction(clip);
            }
          }
        }
        if (clips.idle) {
          clips.idle.play();
          activeAction = clips.idle;
          activeName = 'idle';
        }
        if (!upright) {
          rigCtrl.attachRig(model);
        }
        squashCtrl.squash(1.16, 0.86, 1.16);
        handle.ready = true;
        if (activeName && clips[activeName]) {
          handle.setAnim(activeName);
        }
      } catch {
        // Keep procedural fallback if GLB binding fails
      }
    });

    return handle;
  }

  function spawnBurst(pos, color = '#facc15', count = 14) {
    const [bx, by, bz] = toVec3Tuple(pos);
    const total = Math.max(1, Math.min(48, count | 0));
    if (wave9) {
      if (typeof wave9.burstRing === 'function') {
        wave9.burstRing([bx, by, bz], color, 1.4);
      }
      if (count >= 16 && typeof wave9.burstStar === 'function') {
        wave9.burstStar([bx, by, bz], color, 1.8);
      }
    }
    for (let i = 0; i < total; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 1,
      });
      const mesh = new THREE.Mesh(sharedSparkGeo, mat);
      mesh.position.set(bx, by, bz);
      scene.add(mesh);

      const angle = (i / total) * Math.PI * 2 + Math.random() * 0.6;
      const speed = 2.4 + Math.random() * 4.2;
      bursts.push({
        mesh,
        mat,
        vx: Math.cos(angle) * speed,
        vy: 3.0 + Math.random() * 4.0,
        vz: Math.sin(angle) * speed,
        life: 0.45 + Math.random() * 0.3,
        maxLife: 0.75,
      });
    }
  }

  // Zero-dependency Web Audio oscillator SFX
  let audioCtx = null;
  function playSfx(kind = 'click') {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      const k = String(kind).toLowerCase();

      let type = 'triangle';
      let f0 = 440;
      let f1 = 660;
      let dur = 0.14;
      let vol = 0.12;

      if (k === 'jump' || k === 'hop') {
        type = 'sine';
        f0 = 280;
        f1 = 620;
        dur = 0.16;
      } else if (k === 'coin' || k === 'pickup' || k === 'star') {
        type = 'triangle';
        f0 = 660;
        f1 = 1180;
        dur = 0.18;
      } else if (k === 'hit' || k === 'bump' || k === 'bonk') {
        type = 'sawtooth';
        f0 = 180;
        f1 = 65;
        dur = 0.15;
        vol = 0.14;
      } else if (k === 'win' || k === 'goal') {
        type = 'triangle';
        f0 = 523.25;
        f1 = 1046.5;
        dur = 0.32;
      } else if (k === 'boost' || k === 'dash') {
        type = 'sawtooth';
        f0 = 260;
        f1 = 780;
        dur = 0.22;
      } else if (k === 'shoot' || k === 'pop' || k === 'putt') {
        type = 'sine';
        f0 = 380;
        f1 = 190;
        dur = 0.1;
      }

      osc.type = type;
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), now + dur);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + dur);
    } catch {
      // Safe no-op in headless or restricted audio contexts
    }
  }

  function triggerVoice(idOrTag, opts) {
    return voices.play(idOrTag, opts);
  }

  function sendKey(code, holdMs = 180) {
    if (typeof window === 'undefined') return;
    window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true }));
    setTimeout(() => {
      window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true }));
    }, holdMs);
  }

  function registerPassport({ getState, sendAction } = {}) {
    if (typeof window === 'undefined') return null;
    const existing = window.__WISHSMITH_PASSPORT__ || {};
    const merged = {
      ...existing,
      schema: 'wishsmith.passport_runtime/1',
      game_id: gameMeta.id || existing.game_id || 'toybox_3d',
      genre: gameMeta.genre || existing.genre || 'arcade',
      getState: typeof getState === 'function' ? getState : (existing.getState || (() => ({}))),
      sendKey,
      sendAction: typeof sendAction === 'function' ? sendAction : (existing.sendAction || (() => {})),
    };
    window.__WISHSMITH_PASSPORT__ = merged;
    return merged;
  }

  let running = false;
  let rafId = 0;

  function startLoop(onTick) {
    if (running) return () => {};
    running = true;
    let lastTime = performance.now();
    let elapsed = 0;

    function loop(now) {
      if (!running) return;
      const rawDt = Math.min(Math.max((now - lastTime) * 0.001, 0), 0.05);
      lastTime = now;

      pollGamepads();
      const dt = hitStop.step(rawDt);
      elapsed += dt;

      for (let i = 0; i < actors.length; i++) {
        actors[i]._updatedThisFrame = false;
      }

      if (typeof onTick === 'function') {
        onTick(dt, rawDt, elapsed);
      }

      for (let i = 0; i < actors.length; i++) {
        if (!actors[i]._updatedThisFrame) {
          actors[i].update(dt, false);
        }
      }

      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.life -= dt;
        if (b.life <= 0) {
          scene.remove(b.mesh);
          b.mat.dispose();
          bursts.splice(i, 1);
          continue;
        }
        b.vy -= 14 * dt;
        b.mesh.position.x += b.vx * dt;
        b.mesh.position.y += b.vy * dt;
        b.mesh.position.z += b.vz * dt;
        const alpha = Math.max(0, b.life / b.maxLife);
        b.mat.opacity = alpha;
        b.mesh.scale.setScalar(0.4 + alpha * 0.9);
      }

      if (wave9 && typeof wave9.update === 'function') {
        wave9.update(dt, elapsed);
      }

      input._endFrame();

      const camOff = shake.step(rawDt);
      const cx = camera.position.x;
      const cy = camera.position.y;
      const cz = camera.position.z;
      const crz = camera.rotation.z;
      camera.position.set(cx + camOff.ox, cy + camOff.oy, cz + camOff.oz);
      camera.rotation.z = crz + camOff.rotZ;

      renderer.render(scene, camera);

      camera.position.set(cx, cy, cz);
      camera.rotation.z = crz;

      rafId = requestAnimationFrame(loop);
    }

    rafId = requestAnimationFrame(loop);

    return () => {
      running = false;
      if (rafId && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafId);
      }
    };
  }

  return {
    THREE,
    renderer,
    scene,
    camera,
    shake,
    hitStop,
    voices,
    input,
    loadGlbActor,
    spawnBurst,
    playSfx,
    triggerVoice,
    registerPassport,
    startLoop,
    wave9,
  };
}
