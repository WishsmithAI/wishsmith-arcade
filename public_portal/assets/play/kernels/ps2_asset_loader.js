// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Flagship PS1/PS2 Smart-GLB Loader & Crisp Nearest-Neighbor 128x128 Pixel Atlas Generator.
// Streams Hero-60 GLBs from Cloudflare R2 (https://packs.wishsmith.ai/models/hero60/) with
// COEP-safe anonymous CORS, in-memory template caching, per-instance material cloning,
// PS1 vertex-snap shader compatibility, and zero-leak disposal tracking across level transitions.

import { THREE, GLTFLoader } from '../showcase_3d_engine.js';

export const HERO60_R2_BASE = 'https://packs.wishsmith.ai/models/hero60/';

export const HERO60_URLS = Object.freeze({
  lantern_fox: `${HERO60_R2_BASE}hero_story_lantern_fox.glb`,
  magma_golem: `${HERO60_R2_BASE}hero_mount_magma_golem.glb`,
  triceratops: `${HERO60_R2_BASE}hero_dino_triceratops.glb`,
  frost_mammoth: `${HERO60_R2_BASE}hero_mount_frost_mammoth.glb`,
  cloud_wyvern: `${HERO60_R2_BASE}hero_mount_cloud_glider_wyvern.glb`,
  clockwork_griffin: `${HERO60_R2_BASE}hero_mount_clockwork_griffin.glb`,
  sunbeam_phoenix: `${HERO60_R2_BASE}hero_mount_sunbeam_phoenix.glb`,
  wise_owl: `${HERO60_R2_BASE}hero_story_wise_owl.glb`,
  crystal_arch: `${HERO60_R2_BASE}hero_biome_crystal_resonance_arch.glb`,
  hollow_oak: `${HERO60_R2_BASE}hero_biome_ancient_hollow_oak.glb`,
  observatory_dome: `${HERO60_R2_BASE}hero_biome_observatory_astrolabe_dome.glb`,
  stagehand_bot: `${HERO60_R2_BASE}hero_studio_stagehand_bot.glb`,
  bamboo_pagoda: `${HERO60_R2_BASE}hero_biome_bamboo_pagoda_lantern.glb`,
  coral_spire: `${HERO60_R2_BASE}hero_biome_bioluminescent_coral_spire.glb`,
  glasshouse_tree: `${HERO60_R2_BASE}hero_biome_botanical_glasshouse_tree.glb`,
  sky_island_anchor: `${HERO60_R2_BASE}hero_biome_floating_sky_island_anchor.glb`,
  geyser_vent: `${HERO60_R2_BASE}hero_biome_geothermal_geyser_vent.glb`,
  obsidian_bridge: `${HERO60_R2_BASE}hero_biome_volcanic_obsidian_bridge.glb`,
  waterfall_grotto: `${HERO60_R2_BASE}hero_biome_waterfall_cliff_grotto.glb`,
  ankylosaurus: `${HERO60_R2_BASE}hero_dino_ankylosaurus.glb`,
  pteranodon: `${HERO60_R2_BASE}hero_dino_pteranodon.glb`,
  spinosaurus: `${HERO60_R2_BASE}hero_dino_spinosaurus.glb`,
  stegosaurus: `${HERO60_R2_BASE}hero_dino_stegosaurus.glb`,
  tyrannosaurus: `${HERO60_R2_BASE}hero_dino_tyrannosaurus.glb`,
  velociraptor: `${HERO60_R2_BASE}hero_dino_velociraptor.glb`,
  automaton_owl: `${HERO60_R2_BASE}hero_mount_copper_automaton_owl.glb`,
  coral_manta: `${HERO60_R2_BASE}hero_mount_coral_manta.glb`,
  crystal_stag: `${HERO60_R2_BASE}hero_mount_crystal_stag.glb`,
  angler_sub: `${HERO60_R2_BASE}hero_mount_deep_sea_angler_sub.glb`,
  forest_sprout: `${HERO60_R2_BASE}hero_mount_forest_sprout.glb`,
  hover_beetle: `${HERO60_R2_BASE}hero_mount_hover_beetle.glb`,
  starlight_hound: `${HERO60_R2_BASE}hero_mount_starlight_hound.glb`,
  axolotl: `${HERO60_R2_BASE}hero_story_axolotl.glb`,
  capybara: `${HERO60_R2_BASE}hero_story_capybara.glb`,
  hare: `${HERO60_R2_BASE}hero_story_hare.glb`,
  red_panda: `${HERO60_R2_BASE}hero_story_red_panda.glb`,
  songbird: `${HERO60_R2_BASE}hero_story_songbird.glb`,
  woodland_bear: `${HERO60_R2_BASE}hero_story_woodland_bear.glb`,
  astronaut_bunny: `${HERO60_R2_BASE}hero_studio_astronaut_bunny.glb`,
  bandleader_fox: `${HERO60_R2_BASE}hero_studio_bandleader_fox.glb`,
  chef_otter: `${HERO60_R2_BASE}hero_studio_chef_otter.glb`,
  detective_crow: `${HERO60_R2_BASE}hero_studio_detective_crow.glb`,
  mechanic_raccoon: `${HERO60_R2_BASE}hero_studio_mechanic_raccoon.glb`,
  professor_badger: `${HERO60_R2_BASE}hero_studio_professor_badger.glb`,
  allosaurus: `${HERO60_R2_BASE}hero_dino_allosaurus.glb`,
  brachiosaurus: `${HERO60_R2_BASE}hero_dino_brachiosaurus.glb`,
  carnotaurus: `${HERO60_R2_BASE}hero_dino_carnotaurus.glb`,
  diplodocus: `${HERO60_R2_BASE}hero_dino_diplodocus.glb`,
  mosasaurus: `${HERO60_R2_BASE}hero_dino_mosasaurus.glb`,
  pachycephalosaurus: `${HERO60_R2_BASE}hero_dino_pachycephalosaurus.glb`,
  parasaurolophus: `${HERO60_R2_BASE}hero_dino_parasaurolophus.glb`,
  badger: `${HERO60_R2_BASE}hero_story_badger.glb`,
  crow: `${HERO60_R2_BASE}hero_story_crow.glb`,
  field_mouse: `${HERO60_R2_BASE}hero_story_field_mouse.glb`,
  hedgehog: `${HERO60_R2_BASE}hero_story_hedgehog.glb`,
  lion: `${HERO60_R2_BASE}hero_story_lion.glb`,
  meadow_frog: `${HERO60_R2_BASE}hero_story_meadow_frog.glb`,
  otter: `${HERO60_R2_BASE}hero_story_otter.glb`,
  tortoise: `${HERO60_R2_BASE}hero_story_tortoise.glb`,
  show_host: `${HERO60_R2_BASE}hero_studio_charismatic_show_host.glb`
});

// ============================================================================
// 1. In-Memory Smart-GLB Template Cache & Clone/Disposal Tracker
// ============================================================================

const templateCache = new Map();
let sharedLoader = null;

function getSharedGltfLoader() {
  if (!sharedLoader) {
    sharedLoader = new GLTFLoader();
    if (typeof sharedLoader.setCrossOrigin === 'function') {
      sharedLoader.setCrossOrigin('anonymous');
    }
  }
  return sharedLoader;
}

function fetchTemplateScene(url) {
  if (!url || typeof url !== 'string') return Promise.resolve(null);
  if (typeof window === 'undefined' || typeof fetch !== 'function') {
    return Promise.resolve(null);
  }
  if (templateCache.has(url)) {
    return templateCache.get(url);
  }
  const loader = getSharedGltfLoader();
  const promise = new Promise((resolve) => {
    try {
      loader.load(
        url,
        (gltf) => {
          const root = gltf && gltf.scene ? gltf.scene : null;
          if (root) {
            root.updateMatrixWorld(true);
            root.traverse((obj) => {
              if (!obj.isMesh) return;
              const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
              for (const m of mats) {
                if (!m) continue;
                if (m.map) {
                  m.map.magFilter = THREE.NearestFilter;
                  m.map.minFilter = THREE.LinearFilter;
                  m.map.generateMipmaps = false;
                  m.map.needsUpdate = true;
                }
              }
            });
          }
          resolve(root);
        },
        undefined,
        () => resolve(null)
      );
    } catch (_err) {
      resolve(null);
    }
  });
  templateCache.set(url, promise);
  return promise;
}

function hookPsxVertexSnap(material, psxUniforms) {
  if (!material || !psxUniforms || !psxUniforms.uPsxSnap || !psxUniforms.uPsxRes) return;
  const prevCompile = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    if (typeof prevCompile === 'function') prevCompile(shader, renderer);
    shader.uniforms.uPsxSnap = psxUniforms.uPsxSnap;
    shader.uniforms.uPsxRes = psxUniforms.uPsxRes;
    if (shader.vertexShader && !shader.vertexShader.includes('uniform float uPsxSnap;')) {
      shader.vertexShader =
        'uniform float uPsxSnap;\nuniform vec2 uPsxRes;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
          #include <project_vertex>
          if (uPsxSnap > 0.5) {
            vec4 psxPos = gl_Position;
            float invW = 1.0 / max(0.0001, psxPos.w);
            psxPos.xyz *= invW;
            psxPos.xy = floor(uPsxRes * psxPos.xy + 0.5) / uPsxRes;
            psxPos.xyz *= gl_Position.w;
            gl_Position = psxPos;
          }
          `
        );
    }
  };
  material.customProgramCacheKey = () => 'wishsmith_smart_glb_psx_v1';
}

function cloneAndNormalizeTemplate(template, opts) {
  const {
    targetHeight = 2.0,
    tint = null,
    emissive = null,
    emissiveIntensity = 0.0,
    psxSnap = null,
    yOffset = 0,
    rotationY = 0,
    castShadow = true,
    receiveShadow = true
  } = opts || {};

  const clone = template.clone(true);
  const clonedMaterials = [];
  const meshes = [];
  const tintColor = tint != null ? new THREE.Color(tint) : null;
  const emissiveColor = emissive != null ? new THREE.Color(emissive) : null;

  clone.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.castShadow = Boolean(castShadow);
    obj.receiveShadow = Boolean(receiveShadow);
    meshes.push(obj);

    if (obj.material) {
      const srcMats = Array.isArray(obj.material) ? obj.material : [obj.material];
      const nextMats = srcMats.map((src) => {
        if (!src || typeof src.clone !== 'function') return src;
        const m = src.clone();
        if (tintColor && m.color) {
          m.color.multiply(tintColor);
        }
        if (emissiveColor && m.emissive) {
          m.emissive.copy(emissiveColor);
          if (typeof m.emissiveIntensity === 'number') {
            m.emissiveIntensity = Math.max(m.emissiveIntensity, emissiveIntensity);
          }
        }
        if ('roughness' in m && typeof m.roughness === 'number') {
          m.roughness = Math.min(0.92, Math.max(0.28, m.roughness));
        }
        if (psxSnap && psxSnap.uPsxSnap && psxSnap.uPsxRes) {
          hookPsxVertexSnap(m, psxSnap);
        }
        m.needsUpdate = true;
        clonedMaterials.push(m);
        return m;
      });
      obj.material = Array.isArray(obj.material) ? nextMats : nextMats[0];
    }
  });

  clone.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(clone);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const safeH = Math.max(0.001, size.y);
  const scale = targetHeight / safeH;

  const wrapper = new THREE.Group();
  wrapper.name = 'wishsmith_smart_glb';
  clone.scale.multiplyScalar(scale);
  clone.position.set(
    -center.x * scale,
    -box.min.y * scale + yOffset,
    -center.z * scale
  );
  if (rotationY) {
    wrapper.rotation.y = rotationY;
  }
  wrapper.add(clone);
  wrapper.userData.isSmartGlbClone = true;
  wrapper.userData.meshes = meshes;
  wrapper.userData.clonedMaterials = clonedMaterials;

  return { wrapper, meshes, clonedMaterials, scale };
}

/**
 * Loads and caches a Hero-60 Smart GLB from Cloudflare R2, returning a tracked handle.
 * Clones materials per instance while sharing cached geometries/textures so level
 * transitions and world disposal never leak GPU resources or corrupt the template cache.
 */
export function loadHeroSmartGlb(url, opts = {}) {
  let disposed = false;
  let wrapperRef = null;
  let clonedMaterials = [];

  const cleanup = () => {
    if (disposed) return;
    disposed = true;
    if (wrapperRef && wrapperRef.parent) {
      wrapperRef.parent.remove(wrapperRef);
    }
    for (let i = 0; i < clonedMaterials.length; i++) {
      const m = clonedMaterials[i];
      if (m && typeof m.dispose === 'function') {
        m.dispose();
      }
    }
    clonedMaterials = [];
    wrapperRef = null;
  };

  const promise = fetchTemplateScene(url).then((template) => {
    if (disposed || !template) return null;
    const built = cloneAndNormalizeTemplate(template, opts);
    if (disposed) {
      for (const m of built.clonedMaterials) {
        if (m && typeof m.dispose === 'function') m.dispose();
      }
      return null;
    }
    wrapperRef = built.wrapper;
    clonedMaterials = built.clonedMaterials;
    if (typeof opts.onLoaded === 'function') {
      try {
        opts.onLoaded(built.wrapper, {
          url,
          meshes: built.meshes,
          scale: built.scale
        });
      } catch (_err) {}
    }
    return built.wrapper;
  });

  return {
    url,
    promise,
    getGroup: () => wrapperRef,
    dispose: cleanup
  };
}

/**
 * Creates a per-world Smart-GLB attachment tracker.
 * Call `tracker.dispose()` BEFORE `studio.dispose()` so every Smart-GLB clone is
 * cleanly detached from the scene and its cloned materials are disposed without
 * invalidating shared cached template geometries or textures.
 */
export function createSmartGlbTracker() {
  const handles = [];
  let loadedCount = 0;
  let disposed = false;

  function attach(rigGroup, url, opts = {}) {
    if (disposed || !rigGroup || !url) return null;
    const fallbackNodes = Array.isArray(opts.fallbackNodes) ? opts.fallbackNodes : [];
    const mountParent = opts.mountParent || rigGroup;
    const userOnLoaded = opts.onLoaded;

    const handle = loadHeroSmartGlb(url, {
      ...opts,
      onLoaded(wrapper, meta) {
        if (disposed) return;
        loadedCount += 1;
        for (let i = 0; i < fallbackNodes.length; i++) {
          if (fallbackNodes[i]) fallbackNodes[i].visible = false;
        }
        mountParent.add(wrapper);
        rigGroup.userData.smartGlb = wrapper;
        rigGroup.userData.smartGlbMeshes = meta.meshes;
        if (typeof userOnLoaded === 'function') {
          userOnLoaded(wrapper, meta);
        }
      }
    });
    handles.push(handle);
    return handle;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    loadedCount = 0;
    for (let i = 0; i < handles.length; i++) {
      handles[i].dispose();
    }
    handles.length = 0;
  }

  return {
    attach,
    dispose,
    getCount: () => handles.length,
    getLoadedCount: () => loadedCount
  };
}

// ============================================================================
// 2. Crisp 128x128 Nearest-Neighbor PS1/PS2 Procedural Pixel Atlases
// ============================================================================

function makeDetRng(seed) {
  let s = (seed >>> 0) || 0x1337c0de;
  return function next() {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function drawWoodCrateBase(g, s, rng, palette) {
  const { base, mid, dark, hi, nail } = palette;
  g.fillStyle = base;
  g.fillRect(0, 0, s, s);

  // Horizontal planks with crisp 2px pixel-art grain and dithered seams
  const plankH = 20;
  for (let y = 12; y < s - 12; y += plankH) {
    g.fillStyle = mid;
    g.fillRect(12, y, s - 24, plankH - 2);
    g.fillStyle = dark;
    g.fillRect(12, y + plankH - 2, s - 24, 2);
    g.fillStyle = hi;
    g.fillRect(12, y, s - 24, 2);
    for (let k = 0; k < 26; k++) {
      const gx = 14 + Math.floor(rng() * (s - 34));
      const gy = y + 3 + Math.floor(rng() * (plankH - 7));
      const gw = 4 + Math.floor(rng() * 12);
      g.fillStyle = rng() > 0.5 ? dark : hi;
      g.globalAlpha = 0.28;
      g.fillRect(gx, gy, gw, 2);
    }
    g.globalAlpha = 1.0;
  }

  // Outer beveled wooden frame (14px thick)
  g.fillStyle = mid;
  g.fillRect(0, 0, s, 14);
  g.fillRect(0, s - 14, s, 14);
  g.fillRect(0, 0, 14, s);
  g.fillRect(s - 14, 0, 14, s);

  // Top-left specular highlight & bottom-right shadow bevel
  g.fillStyle = hi;
  g.fillRect(0, 0, s, 3);
  g.fillRect(0, 0, 3, s);
  g.fillRect(14, s - 16, s - 28, 2);
  g.fillRect(s - 16, 14, 2, s - 28);

  g.fillStyle = dark;
  g.fillRect(0, s - 3, s, 3);
  g.fillRect(s - 3, 0, 3, s);
  g.fillRect(12, 12, s - 24, 3);
  g.fillRect(12, 12, 3, s - 24);

  // Corner iron brackets & rivets
  const corners = [
    [4, 4], [s - 12, 4], [4, s - 12], [s - 12, s - 12]
  ];
  for (const [cx, cy] of corners) {
    g.fillStyle = nail;
    g.fillRect(cx, cy, 8, 8);
    g.fillStyle = '#cbd5e1';
    g.fillRect(cx + 2, cy + 2, 3, 3);
  }
}

function drawAtlasToCanvas(kind, g, s) {
  const rng = makeDetRng(hashSeed(kind));

  if (kind === 'crate_wood') {
    drawWoodCrateBase(g, s, rng, {
      base: '#9a5b25',
      mid: '#b87333',
      dark: '#5c3111',
      hi: '#d89b52',
      nail: '#334155'
    });
    // Classic diagonal cross-brace beam
    g.fillStyle = '#c47f3a';
    for (let i = 14; i < s - 22; i += 2) {
      g.fillRect(i, i, 12, 10);
    }
    g.fillStyle = '#5c3111';
    for (let i = 14; i < s - 22; i += 2) {
      g.fillRect(i, i + 10, 12, 2);
    }
    g.fillStyle = '#e0a960';
    for (let i = 14; i < s - 22; i += 2) {
      g.fillRect(i, i - 2, 12, 2);
    }
  } else if (kind === 'crate_fruit') {
    drawWoodCrateBase(g, s, rng, {
      base: '#9c5c22',
      mid: '#be7630',
      dark: '#5e310f',
      hi: '#e2a34b',
      nail: '#3f2a1d'
    });
    // Diagonal slat behind fruit crest
    g.fillStyle = '#824819';
    for (let i = 16; i < s - 24; i += 2) {
      g.fillRect(i, s - 24 - (i - 16), 10, 10);
    }
    // Crisp pixel-art Lantern Fruit emblem
    g.fillStyle = '#431407';
    g.fillRect(36, 42, 56, 54);
    g.fillStyle = '#ea580c';
    g.fillRect(40, 46, 48, 46);
    g.fillStyle = '#f97316';
    g.fillRect(44, 50, 40, 36);
    g.fillStyle = '#fde047';
    g.fillRect(50, 56, 24, 22);
    g.fillStyle = '#fef9c3';
    g.fillRect(52, 58, 10, 10);
    // Stem & twin emerald leaves
    g.fillStyle = '#15803d';
    g.fillRect(58, 28, 12, 16);
    g.fillStyle = '#22c55e';
    g.fillRect(44, 30, 16, 10);
    g.fillRect(68, 30, 16, 10);
    g.fillStyle = '#86efac';
    g.fillRect(48, 32, 8, 4);
    g.fillRect(72, 32, 8, 4);
  } else if (kind === 'crate_bounce') {
    drawWoodCrateBase(g, s, rng, {
      base: '#a86214',
      mid: '#cc7c1d',
      dark: '#633508',
      hi: '#f2b84b',
      nail: '#451a03'
    });
    // Twin spring-coil hazard bands
    for (let y = 20; y < s - 20; y += 16) {
      g.fillStyle = '#facc15';
      g.fillRect(16, y, 8, 8);
      g.fillRect(s - 24, y, 8, 8);
    }
    // Bold glowing upward bounce chevron arrow
    g.fillStyle = '#7c2d12';
    g.fillRect(54, 50, 24, 50);
    g.fillStyle = '#fef08a';
    g.fillRect(56, 48, 16, 48);
    // Arrowhead tiers (crisp pixel stairs)
    for (let row = 0; row < 28; row += 4) {
      const half = 6 + row;
      g.fillStyle = '#7c2d12';
      g.fillRect(64 - half - 3, 24 + row, (half + 3) * 2, 6);
      g.fillStyle = row < 12 ? '#ffffff' : '#fef08a';
      g.fillRect(64 - half, 24 + row, half * 2, 4);
    }
    g.fillStyle = '#ea580c';
    g.fillRect(30, 96, 68, 10);
    g.fillStyle = '#fde047';
    g.fillRect(34, 98, 60, 4);
  } else if (kind === 'crate_tnt') {
    drawWoodCrateBase(g, s, rng, {
      base: '#991b1b',
      mid: '#b91c1c',
      dark: '#570d0d',
      hi: '#ef4444',
      nail: '#1e293b'
    });
    // Top & bottom black/yellow caution chevron bars
    for (let x = 14; x < s - 14; x += 12) {
      g.fillStyle = ((x / 12) | 0) % 2 === 0 ? '#facc15' : '#18181b';
      g.fillRect(x, 16, 12, 12);
      g.fillRect(x, s - 28, 12, 12);
    }
    // Dark recessed center plate
    g.fillStyle = '#27272a';
    g.fillRect(20, 36, 88, 56);
    g.fillStyle = '#facc15';
    g.fillRect(22, 38, 84, 3);
    g.fillRect(22, 87, 84, 3);
    // Pixel-art "TNT" lettering
    g.fillStyle = '#fef9c3';
    // T (left)
    g.fillRect(28, 48, 22, 6);
    g.fillRect(36, 54, 6, 26);
    // N (center)
    g.fillRect(54, 48, 6, 32);
    g.fillRect(60, 54, 4, 8);
    g.fillRect(64, 62, 4, 8);
    g.fillRect(68, 48, 6, 32);
    // T (right)
    g.fillRect(78, 48, 22, 6);
    g.fillRect(86, 54, 6, 26);
  } else if (kind === 'crate_checkpoint') {
    drawWoodCrateBase(g, s, rng, {
      base: '#0f766e',
      mid: '#0d9488',
      dark: '#115e59',
      hi: '#2dd4bf',
      nail: '#f59e0b'
    });
    // Arcane center plaque
    g.fillStyle = '#042f2e';
    g.fillRect(22, 22, 84, 84);
    g.fillStyle = '#2dd4bf';
    g.fillRect(24, 24, 80, 4);
    g.fillRect(24, 100, 80, 4);
    g.fillRect(24, 24, 4, 80);
    g.fillRect(100, 24, 4, 80);
    // Bold pixel [C] emblem
    g.fillStyle = '#fef08a';
    g.fillRect(42, 38, 44, 10);
    g.fillRect(42, 80, 44, 10);
    g.fillRect(42, 38, 12, 52);
    g.fillStyle = '#ffffff';
    g.fillRect(32, 34, 4, 60);
    g.fillRect(92, 34, 4, 60);
  } else if (kind === 'crate_iron') {
    drawWoodCrateBase(g, s, rng, {
      base: '#475569',
      mid: '#64748b',
      dark: '#1e293b',
      hi: '#94a3b8',
      nail: '#0f172a'
    });
    g.fillStyle = '#334155';
    g.fillRect(20, 20, 88, 88);
    g.fillStyle = '#64748b';
    g.fillRect(24, 24, 80, 80);
    // Diagonal steel reinforcement + rivets
    g.fillStyle = '#94a3b8';
    for (let i = 26; i < 92; i += 2) {
      g.fillRect(i, i, 10, 10);
      g.fillRect(i, 118 - i, 10, 10);
    }
    const rivets = [[28, 28], [92, 28], [28, 92], [92, 92], [60, 60]];
    for (const [rx, ry] of rivets) {
      g.fillStyle = '#0f172a';
      g.fillRect(rx - 2, ry - 2, 12, 12);
      g.fillStyle = '#e2e8f0';
      g.fillRect(rx, ry, 8, 8);
    }
  } else if (kind === 'voxel_terrain_sheet') {
    // High-contrast neutral pixel-snapped surface micro-detail (multiplies cleanly with vertexColors!)
    g.fillStyle = '#e6e8ec';
    g.fillRect(0, 0, s, s);
    // 4x4 pixel-snapped micro-tiles (each 32x32 -> crisp 8px texel blocks)
    const step = 8;
    for (let y = 0; y < s; y += step) {
      for (let x = 0; x < s; x += step) {
        const edge = x === 0 || y === 0 || x >= s - step || y >= s - step;
        const innerSeam = x === 64 || y === 64;
        const checker = (((x / step) ^ (y / step)) & 1) === 1;
        const n = Math.floor((rng() - 0.5) * 28);
        let lum = 236 + n + (checker ? 6 : -6);
        if (innerSeam) lum -= 18;
        if (edge) lum -= 34;
        lum = Math.max(176, Math.min(255, lum));
        g.fillStyle = `rgb(${lum},${lum},${Math.min(255, lum + 2)})`;
        g.fillRect(x, y, step, step);
      }
    }
    // Subtle top-left bevel highlight & bottom-right crease
    g.fillStyle = 'rgba(255,255,255,0.28)';
    g.fillRect(0, 0, s, 4);
    g.fillRect(0, 0, 4, s);
    g.fillStyle = 'rgba(15,23,42,0.22)';
    g.fillRect(0, s - 4, s, 4);
    g.fillRect(s - 4, 0, 4, s);
  } else if (kind === 'runway_asphalt') {
    // Weathered carrier/archipelago tarmac with pixel-dithered aggregate, tire marks & crisp striping
    g.fillStyle = '#2d3748';
    g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 4) {
      for (let x = 0; x < s; x += 4) {
        const n = Math.floor((rng() - 0.5) * 22);
        const r = Math.max(24, Math.min(90, 46 + n));
        const gr = Math.max(28, Math.min(98, 54 + n));
        const b = Math.max(36, Math.min(112, 66 + n));
        g.fillStyle = `rgb(${r},${gr},${b})`;
        g.fillRect(x, y, 4, 4);
      }
    }
    // Expansion joint tar seams
    g.fillStyle = '#1a202c';
    for (let y = 0; y < s; y += 32) g.fillRect(0, y, s, 2);
    // Rubber touchdown tire skids flanking centerline
    g.fillStyle = 'rgba(15, 23, 42, 0.42)';
    for (let y = 0; y < s; y += 6) {
      if (rng() > 0.22) g.fillRect(38, y, 10, 6);
      if (rng() > 0.22) g.fillRect(80, y, 10, 6);
    }
    // Crisp white runway edge lines & amber shoulder markers
    g.fillStyle = '#f8fafc';
    g.fillRect(6, 0, 5, s);
    g.fillRect(s - 11, 0, 5, s);
    g.fillStyle = '#f59e0b';
    g.fillRect(2, 0, 3, s);
    g.fillRect(s - 5, 0, 3, s);
    // Center dashed stripe
    g.fillStyle = '#f8fafc';
    g.fillRect(60, 8, 8, 44);
    g.fillRect(60, 72, 8, 44);
  } else if (kind === 'aircraft_livery') {
    // Neutral-bright riveted aircraft aluminum panels + bold aerodynamic stripe (tints cleanly!)
    g.fillStyle = '#dfe6ee';
    g.fillRect(0, 0, s, s);
    // Brushed metal horizontal bands
    for (let y = 0; y < s; y += 4) {
      const shade = 218 + Math.floor(Math.sin(y * 0.24) * 10 + (rng() - 0.5) * 12);
      g.fillStyle = `rgb(${shade},${shade + 3},${Math.min(255, shade + 8)})`;
      g.fillRect(0, y, s, 4);
    }
    // Recessed panel seams
    g.fillStyle = '#7c8ba1';
    for (let p = 0; p < s; p += 32) {
      g.fillRect(p, 0, 2, s);
      g.fillRect(0, p, s, 2);
    }
    // Specular panel highlights
    g.fillStyle = '#f8fafc';
    for (let p = 2; p < s; p += 32) {
      g.fillRect(p, 2, 2, s - 4);
      g.fillRect(2, p, s - 4, 2);
    }
    // Panel corner rivets
    for (let py = 0; py < s; py += 32) {
      for (let px = 0; px < s; px += 32) {
        g.fillStyle = '#475569';
        g.fillRect(px + 5, py + 5, 3, 3);
        g.fillRect(px + 25, py + 5, 3, 3);
        g.fillRect(px + 5, py + 25, 3, 3);
        g.fillRect(px + 25, py + 25, 3, 3);
      }
    }
    // Bold squadron racing stripe & star roundel
    g.fillStyle = '#facc15';
    g.fillRect(0, 52, s, 24);
    g.fillStyle = '#1e293b';
    g.fillRect(0, 50, s, 3);
    g.fillRect(0, 75, s, 3);
    g.fillStyle = '#ffffff';
    g.fillRect(0, 61, s, 6);
    g.fillStyle = '#0284c7';
    g.fillRect(52, 52, 24, 24);
    g.fillStyle = '#fef08a';
    g.fillRect(60, 56, 8, 16);
    g.fillRect(56, 60, 16, 8);
  } else if (kind === 'warp_stone') {
    // Ancient PS1 temple stone flagstones + inlaid glowing arcane brass/cyan compass
    g.fillStyle = '#475569';
    g.fillRect(0, 0, s, s);
    // Flagstone blocks with recessed mortar
    const tiles = [
      [2, 2, 60, 60], [66, 2, 60, 60],
      [2, 66, 60, 60], [66, 66, 60, 60]
    ];
    for (const [tx, ty, tw, th] of tiles) {
      g.fillStyle = '#64748b';
      g.fillRect(tx, ty, tw, th);
      g.fillStyle = '#94a3b8';
      g.fillRect(tx, ty, tw, 3);
      g.fillRect(tx, ty, 3, th);
      g.fillStyle = '#334155';
      g.fillRect(tx, ty + th - 3, tw, 3);
      g.fillRect(tx + tw - 3, ty, 3, th);
      for (let k = 0; k < 28; k++) {
        const px = tx + 4 + Math.floor(rng() * (tw - 10));
        const py = ty + 4 + Math.floor(rng() * (th - 10));
        g.fillStyle = rng() > 0.5 ? '#7c8ba1' : '#475569';
        g.fillRect(px, py, 4, 4);
      }
    }
    // Concentric arcane brass & cyan rune rings
    g.strokeStyle = '#f59e0b';
    g.lineWidth = 4;
    g.strokeRect(10, 10, s - 20, s - 20);
    g.strokeStyle = '#38bdf8';
    g.lineWidth = 4;
    g.beginPath();
    g.arc(64, 64, 44, 0, Math.PI * 2);
    g.stroke();
    g.strokeStyle = '#facc15';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(64, 64, 26, 0, Math.PI * 2);
    g.stroke();
    // 8 Compass rune studs
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const rx = Math.round(64 + Math.cos(a) * 44) - 4;
      const ry = Math.round(64 + Math.sin(a) * 44) - 4;
      g.fillStyle = '#e0f2fe';
      g.fillRect(rx, ry, 8, 8);
    }
  } else {
    // 'boss_rune' — engraved obsidian-bronze guardian plating with glowing rune conduits
    g.fillStyle = '#1e293b';
    g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 8) {
      for (let x = 0; x < s; x += 8) {
        const n = Math.floor((rng() - 0.5) * 24);
        const v = Math.max(24, Math.min(78, 48 + n));
        g.fillStyle = `rgb(${v},${v + 4},${v + 16})`;
        g.fillRect(x, y, 8, 8);
      }
    }
    // Engraved bronze armor border
    g.fillStyle = '#b45309';
    g.fillRect(0, 0, s, 8);
    g.fillRect(0, s - 8, s, 8);
    g.fillRect(0, 0, 8, s);
    g.fillRect(s - 8, 0, 8, s);
    g.fillStyle = '#f59e0b';
    g.fillRect(8, 8, s - 16, 3);
    g.fillRect(8, s - 11, s - 16, 3);
    // Glowing crimson-gold diamond rune circuit
    g.strokeStyle = '#f43f5e';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(64, 18); g.lineTo(110, 64); g.lineTo(64, 110); g.lineTo(18, 64);
    g.closePath();
    g.stroke();
    g.strokeStyle = '#fde047';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(64, 34); g.lineTo(94, 64); g.lineTo(64, 94); g.lineTo(34, 64);
    g.closePath();
    g.stroke();
    g.fillStyle = '#fb7185';
    g.fillRect(56, 56, 16, 16);
    g.fillStyle = '#fef08a';
    g.fillRect(60, 60, 8, 8);
  }
}

function buildHeadlessDataTexture(kind, size) {
  const data = new Uint8Array(size * size * 4);
  const rng = makeDetRng(hashSeed(kind));
  const palette = {
    crate_wood: [184, 115, 51],
    crate_fruit: [217, 119, 46],
    crate_bounce: [234, 168, 42],
    crate_tnt: [190, 34, 34],
    crate_checkpoint: [18, 148, 136],
    crate_iron: [104, 118, 138],
    voxel_terrain_sheet: [236, 238, 242],
    runway_asphalt: [52, 60, 72],
    aircraft_livery: [220, 228, 238],
    warp_stone: [108, 122, 144],
    boss_rune: [64, 52, 86]
  };
  const base = palette[kind] || [160, 160, 170];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const border = x < 8 || y < 8 || x >= size - 8 || y >= size - 8;
      const n = Math.floor((rng() - 0.5) * 26) + (border ? -28 : 0);
      data[idx] = Math.max(0, Math.min(255, base[0] + n));
      data[idx + 1] = Math.max(0, Math.min(255, base[1] + n));
      data[idx + 2] = Math.max(0, Math.min(255, base[2] + n));
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a crisp 128x128 nearest-neighbor PS1/PS2 procedural pixel-snapped texture.
 * Supported kinds:
 *   crate_wood, crate_fruit, crate_bounce, crate_tnt, crate_checkpoint, crate_iron,
 *   voxel_terrain_sheet, runway_asphalt, aircraft_livery, warp_stone, boss_rune
 */
export function createPs2PixelAtlas(kind = 'crate_wood') {
  const k = String(kind || 'crate_wood').toLowerCase();
  const baseSize = 128;
  const outSize = 256;

  if (typeof document === 'undefined') {
    return buildHeadlessDataTexture(k, outSize);
  }

  const canvas = document.createElement('canvas');
  canvas.width = outSize;
  canvas.height = outSize;
  const g = canvas.getContext('2d');
  if (!g) {
    return buildHeadlessDataTexture(k, outSize);
  }
  g.imageSmoothingEnabled = false;
  g.save();
  g.scale(2, 2);
  drawAtlasToCanvas(k, g, baseSize);
  g.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export default {
  HERO60_R2_BASE,
  HERO60_URLS,
  loadHeroSmartGlb,
  createSmartGlbTracker,
  createPs2PixelAtlas
};
