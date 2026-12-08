#!/usr/bin/env node
// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * Wishsmith Arcade — Wave 11 Automated Drop Integrator (`integrate_drop_v3.mjs`)
 * Zero npm dependencies. MIT License.
 *
 * Scans a Wave 11 drop directory (default: ../_claude_studio_drop_v3),
 * enforces the clean-room firewall, validates kits/recipes/shaders/packs,
 * and copies verified assets into wishsmith-arcade/.
 *
 * Usage:
 *   node scripts/integrate_drop_v3.mjs [--drop ../_claude_studio_drop_v3] [--dry-run] [--allow-partial]
 */
import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { userInfo, tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

export const WAVE11_KITS = [
  'orbital_planet_slingshot',
  'coral_garden_ecosystem',
  'bakery_conveyor_rush',
  'lighthouse_harbor_guide',
  'kite_festival_duel',
  'castle_catapult_coop',
  'firefly_lantern_maze',
  'barn_harvest_tractor',
];

export const WAVE11_SHADERS = [
  'rainbow_iridescent',
  'crt_arcade_bezel',
  'aurora_sky_dome',
  'paper_craft_fold',
];

export const WAVE11_PACKS = [
  'photo_mode_studio',
  'ghost_replay_recorder',
  'daily_challenge_seed',
];

// Root input docs authored before the drop burst explicitly document
// forbidden dependency names and workspace instructions; all drop deliverables are scanned strictly.
const PREEXISTING_INPUT_DOCS = new Set([
  'BRIEF_FOR_CLAUDE_V3.md',
  'KIT_CONTRACT_V3.md',
  'COPY_PASTE_PROMPT_FOR_CLAUDE_V3.txt',
  'AVAILABLE_ASSETS_CHEATSHEET.json',
]);

const TEXT_FILE_RE = /\.(mjs|js|cjs|json|md|txt|yaml|yml|html|htm|gd|gdshader|tscn|cfg|ini)$/i;
const SKIP_WALK_DIRS = new Set(['.git', 'node_modules', '.godot', '.wishsmith-cache']);

function getArg(flag, fallback = null) {
  const i = process.argv.indexOf(flag);
  return i !== -1 && process.argv[i + 1] && !process.argv[i + 1].startsWith('--')
    ? process.argv[i + 1]
    : fallback;
}

function resolveDropPath(argValue) {
  if (!argValue) return resolve(ROOT, '../_claude_studio_drop_v3');
  const fromCwd = resolve(process.cwd(), argValue);
  if (existsSync(fromCwd)) return fromCwd;
  return resolve(ROOT, argValue);
}

// Assemble clean-room firewall patterns from fragments so this script itself
// contains zero banned literals or local path strings.
function buildFirewallRules() {
  const joinParts = (...parts) => parts.join('');
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const wordTerms = new Set([
    ['pi', 'per'].join(''),
    ['Bra', 'mble', 'Isles'].join(''),
    ['sea', 'look'].join(''),
  ]);
  const bannedDeps = [
    ['bri', 'aai', '/', 'RM', 'BG-2.0'].join(''),
    ['es', 'peak', '-ng'].join(''),
    ['pi', 'per'].join(''),
    ['Qw', 'en2.5', '-Co', 'der-3B'].join(''),
    ['glTF', '_Phy', 'sics_', 'Blen', 'der_', 'Expo', 'rter'].join(''),
    ['merge', 'kit'].join(''),
    ['Bra', 'mble', 'Isles'].join(''),
    ['sea', 'look'].join(''),
    'GPL-3.0',
    'LGPL-3.0',
    'CC-BY-NC',
  ];

  const rules = [
    {
      name: 'banned_dep_or_license',
      re: new RegExp(
        bannedDeps
          .map((term) => (wordTerms.has(term) ? '\\b' + esc(term) + '\\b' : esc(term)))
          .join('|'),
        'i'
      ),
    },
    {
      name: 'local_user_path_win',
      re: new RegExp('[A-Za-z]:\\\\' + joinParts('Us', 'ers') + '\\\\[^\\\\\\s"\']+', 'i'),
    },
    {
      name: 'local_user_path_unix',
      re: new RegExp('/' + joinParts('Us', 'ers') + '/[^/\\s"\']+', 'i'),
    },
    {
      name: 'external_script_url',
      re: new RegExp('<script\\b[^>]*\\bsrc\\s*=\\s*["\']' + joinParts('ht', 'tps?:') + '//', 'i'),
    },
  ];

  try {
    const uname = userInfo().username;
    if (uname && uname.length >= 3) {
      rules.push({
        name: 'local_username_leak',
        re: new RegExp('(?:\\\\|/)' + esc(uname) + '(?:\\\\|/|$)', 'i'),
      });
    }
  } catch {
    // ignore os.userInfo errors
  }
  return rules;
}

const FIREWALL_RULES = buildFirewallRules();

function scanTextAgainstFirewall(label, text) {
  const violations = [];
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    for (const rule of FIREWALL_RULES) {
      if (rule.re.test(line)) {
        violations.push(`${label}:L${i + 1} [${rule.name}]`);
      }
    }
  }
  return violations;
}

function walkFiles(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_WALK_DIRS.has(entry.name)) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, out);
    else out.push(full);
  }
  return out;
}

function runFirewallOnDrop(dropDir) {
  const files = walkFiles(dropDir);
  const violations = [];
  let scanned = 0;

  for (const file of files) {
    const rel = relative(dropDir, file).replace(/\\/g, '/');
    if (/\.jsonl$/i.test(file)) {
      violations.push(`${rel} [forbidden_jsonl_file]`);
      continue;
    }
    if (PREEXISTING_INPUT_DOCS.has(rel)) continue;
    if (!TEXT_FILE_RE.test(file)) continue;
    scanned++;
    const content = readFileSync(file, 'utf8');
    violations.push(...scanTextAgainstFirewall(rel, content));
  }

  return { totalFiles: files.length, scannedTextFiles: scanned, violations };
}

function loadPantryCatalogIds() {
  const catalogPath = resolve(ROOT, '../wishsmith-pantry/catalog.json');
  if (!existsSync(catalogPath)) return { present: false, path: catalogPath, ids: new Set() };
  const raw = JSON.parse(readFileSync(catalogPath, 'utf8'));
  const ids = new Set((raw.assets || []).map((a) => a.id).filter(Boolean));
  return { present: true, path: catalogPath, ids };
}

function runNodeCheck(filePath) {
  const res = spawnSync(process.execPath, ['--check', filePath], { encoding: 'utf8' });
  return {
    ok: res.status === 0,
    stderr: (res.stderr || '').trim(),
  };
}

function copyDirContents(srcDir, dstDir, dryRun, plan) {
  const files = walkFiles(srcDir);
  for (const src of files) {
    const rel = relative(srcDir, src);
    const dst = join(dstDir, rel);
    plan.push({ src, dst });
    if (!dryRun) {
      mkdirSync(dirname(dst), { recursive: true });
      copyFileSync(src, dst);
    }
  }
}

async function validateKit(dropDir, slug, pantryCatalog, tmpDir) {
  const kitDir = join(dropDir, 'kits', slug);
  if (!existsSync(kitDir)) return { status: 'missing', slug, errors: [] };

  const errors = [];
  const recipePath = join(kitDir, `${slug}.recipe.json`);
  const mjsPath = join(kitDir, `${slug}.mjs`);

  if (!existsSync(recipePath)) errors.push(`Missing ${slug}.recipe.json`);
  if (!existsSync(mjsPath)) errors.push(`Missing ${slug}.mjs`);
  if (errors.length > 0) return { status: 'invalid', slug, errors };

  let recipe;
  try {
    recipe = JSON.parse(readFileSync(recipePath, 'utf8'));
  } catch (err) {
    errors.push(`Invalid JSON in ${slug}.recipe.json: ${err.message}`);
    return { status: 'invalid', slug, errors };
  }

  if (recipe.id !== slug) errors.push(`recipe.id (${recipe.id}) !== "${slug}"`);
  if (recipe.genre !== slug) errors.push(`recipe.genre (${recipe.genre}) !== "${slug}"`);
  if (!Array.isArray(recipe.pantry_assets) || recipe.pantry_assets.length === 0) {
    errors.push('recipe.pantry_assets must be a non-empty array');
  } else {
    if (recipe.pantry_assets.length > 10) {
      errors.push(`recipe.pantry_assets has ${recipe.pantry_assets.length} assets (max 10)`);
    }
    if (pantryCatalog.present) {
      const unknown = recipe.pantry_assets.filter((id) => !pantryCatalog.ids.has(id));
      if (unknown.length > 0) {
        errors.push(`Unknown pantry_assets not in catalog.json: ${unknown.join(', ')}`);
      }
    }
  }

  const nc = runNodeCheck(mjsPath);
  if (!nc.ok) {
    errors.push(`node --check failed on ${slug}.mjs: ${nc.stderr}`);
    return { status: 'invalid', slug, errors };
  }

  let mod;
  try {
    mod = await import(pathToFileURL(mjsPath).href);
  } catch (err) {
    errors.push(`import(${slug}.mjs) failed: ${err.message}`);
    return { status: 'invalid', slug, errors };
  }

  for (const fn of ['buildPassport', 'buildWeb', 'buildGodot']) {
    if (typeof mod[fn] !== 'function') {
      errors.push(`${slug}.mjs missing required export: ${fn}()`);
    }
  }
  if (errors.length > 0) return { status: 'invalid', slug, errors };

  try {
    const passport = mod.buildPassport(structuredClone(recipe));
    if (!passport || typeof passport !== 'object' || passport.game_id !== recipe.id) {
      errors.push('buildPassport() returned invalid passport object');
    }
  } catch (err) {
    errors.push(`buildPassport() threw: ${err.message}`);
  }

  try {
    const web = mod.buildWeb(structuredClone(recipe));
    if (!web || typeof web.html !== 'string' || typeof web.js !== 'string') {
      errors.push('buildWeb() must return { html, js } strings');
    } else {
      const genJsPath = join(tmpDir, `${slug}.web.mjs`);
      writeFileSync(genJsPath, web.js, 'utf8');
      const genCheck = runNodeCheck(genJsPath);
      if (!genCheck.ok) errors.push(`Generated web JS failed syntax check: ${genCheck.stderr}`);
      errors.push(...scanTextAgainstFirewall(`generated:${slug}.html`, web.html));
      errors.push(...scanTextAgainstFirewall(`generated:${slug}.js`, web.js));
    }
  } catch (err) {
    errors.push(`buildWeb() threw: ${err.message}`);
  }

  try {
    const godot = mod.buildGodot(structuredClone(recipe));
    if (!godot || typeof godot.mainGd !== 'string') {
      errors.push('buildGodot() must return { mainGd } string');
    } else {
      errors.push(...scanTextAgainstFirewall(`generated:${slug}.gd`, godot.mainGd));
    }
  } catch (err) {
    errors.push(`buildGodot() threw: ${err.message}`);
  }

  return {
    status: errors.length === 0 ? 'ready' : 'invalid',
    slug,
    kitDir,
    recipePath,
    assetCount: Array.isArray(recipe.pantry_assets) ? recipe.pantry_assets.length : 0,
    errors,
  };
}

function validateShader(dropDir, name) {
  const shaderDir = join(dropDir, 'shaders', name);
  if (!existsSync(shaderDir)) return { status: 'missing', name, errors: [] };

  const errors = [];
  const gdShader = join(shaderDir, `${name}.gdshader`);
  const webMjs = join(shaderDir, `${name}.web.mjs`);
  if (!existsSync(gdShader)) errors.push(`Missing ${name}.gdshader`);
  if (!existsSync(webMjs)) errors.push(`Missing ${name}.web.mjs`);
  else {
    const nc = runNodeCheck(webMjs);
    if (!nc.ok) errors.push(`node --check failed on ${name}.web.mjs: ${nc.stderr}`);
  }

  return {
    status: errors.length === 0 ? 'ready' : 'invalid',
    name,
    shaderDir,
    errors,
  };
}

function validatePack(dropDir, name) {
  const packDir = join(dropDir, 'packs', name);
  if (!existsSync(packDir)) return { status: 'missing', name, errors: [] };

  const errors = [];
  const files = walkFiles(packDir);
  const mjsFiles = files.filter((f) => /\.mjs$/i.test(f));
  if (mjsFiles.length === 0) {
    errors.push(`No .mjs entry module found in packs/${name}/`);
  }
  for (const mjs of mjsFiles) {
    const nc = runNodeCheck(mjs);
    if (!nc.ok) {
      errors.push(`node --check failed on ${relative(packDir, mjs)}: ${nc.stderr}`);
    }
  }

  return {
    status: errors.length === 0 ? 'ready' : 'invalid',
    name,
    packDir,
    errors,
  };
}

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  const allowPartial = process.argv.includes('--allow-partial');
  const dropDir = resolveDropPath(getArg('--drop', null));

  console.log(`[DROP_V3] Source: ${dropDir}`);
  console.log(`[DROP_V3] Target: ${ROOT} (dryRun=${dryRun}, allowPartial=${allowPartial})`);

  if (!existsSync(dropDir)) {
    throw new Error(`Drop directory does not exist: ${dropDir}`);
  }

  // 1. Clean-Room Firewall
  const fw = runFirewallOnDrop(dropDir);
  if (fw.violations.length > 0) {
    throw new Error(
      `Clean-room firewall blocked ${fw.violations.length} violation(s):\n  - ${fw.violations.join('\n  - ')}`
    );
  }
  console.log(
    `[OK] Clean-room firewall passed (${fw.totalFiles} total files, ${fw.scannedTextFiles} deliverable text files scanned, 0 violations).`
  );

  // 2. Pantry catalog lookup
  const pantryCatalog = loadPantryCatalogIds();
  if (pantryCatalog.present) {
    console.log(`[OK] Loaded Pantry catalog (${pantryCatalog.ids.size} verified asset IDs).`);
  } else {
    console.log('[WARN] ../wishsmith-pantry/catalog.json not found; skipping asset ID cross-check.');
  }

  // 3. Validate kits, shaders, packs
  const tmpDir = mkdtempSync(join(tmpdir(), 'ws-dropv3-'));
  const kitResults = [];
  const shaderResults = [];
  const packResults = [];

  try {
    for (const slug of WAVE11_KITS) {
      kitResults.push(await validateKit(dropDir, slug, pantryCatalog, tmpDir));
    }
    for (const name of WAVE11_SHADERS) {
      shaderResults.push(validateShader(dropDir, name));
    }
    for (const name of WAVE11_PACKS) {
      packResults.push(validatePack(dropDir, name));
    }
  } finally {
    try {
      rmSync(tmpDir, { recursive: true, force: true });
    } catch {
      // ignore temp cleanup failure
    }
  }

  const allResults = [
    ...kitResults.map((r) => ({ kind: 'kit', id: r.slug, ...r })),
    ...shaderResults.map((r) => ({ kind: 'shader', id: r.name, ...r })),
    ...packResults.map((r) => ({ kind: 'pack', id: r.name, ...r })),
  ];

  const invalid = allResults.filter((r) => r.status === 'invalid');
  const missing = allResults.filter((r) => r.status === 'missing');
  const ready = allResults.filter((r) => r.status === 'ready');

  for (const r of allResults) {
    if (r.status === 'ready') {
      const extra = r.kind === 'kit' ? ` (${r.assetCount} assets)` : '';
      console.log(`  [READY]   ${r.kind}: ${r.id}${extra}`);
    } else if (r.status === 'missing') {
      console.log(`  [PENDING] ${r.kind}: ${r.id} (not yet in drop)`);
    } else {
      console.error(`  [INVALID] ${r.kind}: ${r.id} -> ${r.errors.join(' | ')}`);
    }
  }

  if (invalid.length > 0) {
    throw new Error(`Validation failed for ${invalid.length} Wave 11 item(s).`);
  }

  if (missing.length > 0 && !dryRun && !allowPartial) {
    throw new Error(
      `Drop incomplete (${ready.length}/${allResults.length} ready, ${missing.length} missing). Re-run with --dry-run to preview or --allow-partial to integrate ready items.`
    );
  }

  // 4. Plan / Execute Copy
  const copyPlan = [];
  for (const k of kitResults) {
    if (k.status !== 'ready') continue;
    copyDirContents(k.kitDir, join(ROOT, 'kits', 'wave11', k.slug), dryRun, copyPlan);
    const recipeDst = join(ROOT, 'recipes', `${k.slug}.recipe.json`);
    copyPlan.push({ src: k.recipePath, dst: recipeDst });
    if (!dryRun) {
      mkdirSync(dirname(recipeDst), { recursive: true });
      copyFileSync(k.recipePath, recipeDst);
    }
  }
  for (const s of shaderResults) {
    if (s.status !== 'ready') continue;
    copyDirContents(s.shaderDir, join(ROOT, 'shaders', s.name), dryRun, copyPlan);
  }
  for (const p of packResults) {
    if (p.status !== 'ready') continue;
    copyDirContents(p.packDir, join(ROOT, 'packs', p.name), dryRun, copyPlan);
  }

  if (dryRun) {
    for (const op of copyPlan) {
      console.log(`  [DRY-RUN] COPY ${relative(dropDir, op.src)} -> ${relative(ROOT, op.dst)}`);
    }
    console.log(
      `[DRY-RUN] Plan complete: ${ready.length}/${allResults.length} ready, ${missing.length} pending, ${copyPlan.length} planned file copies.`
    );
  } else {
    console.log(
      `[OK] Integrated ${ready.length}/${allResults.length} Wave 11 items (${copyPlan.length} files copied).`
    );
  }
  console.log('INTEGRATE_DROP_V3_OK');
}

main().catch((err) => {
  console.error(`[ERROR] ${err.message}`);
  process.exit(1);
});
