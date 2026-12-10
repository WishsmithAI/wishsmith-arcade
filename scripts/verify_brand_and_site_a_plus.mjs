#!/usr/bin/env node
// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Website v3.0 & School-DNS Classifier Live Verification Suite (Receipt #1).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const LOGS_DIR = path.join(REPO_ROOT, 'logs');

async function fetchText(url) {
  const r = await fetch(url, { redirect: 'follow' });
  const body = await r.text();
  return { url, status: r.status, contentType: r.headers.get('content-type') || '', body };
}

async function main() {
  const checks = [];
  const add = (name, ok, detail) => checks.push({ name, ok: Boolean(ok), detail });

  // 1. Homepage live check + School-DNS copy fix
  const home = await fetchText('https://wishsmith.ai/');
  add('home_http_200', home.status === 200, `status=${home.status}`);
  add('home_no_3d_3d_typo', !/\b3D\s+3D\b/i.test(home.body), 'zero "3D 3D" typo');
  add('home_no_47_cartridge', !/47-cartridge/i.test(home.body), 'zero "47-cartridge" mismatch');
  add('home_no_llm_chatbot', !/\b(?:LLM|chatbot)\b/i.test(home.body), 'zero LLM/chatbot School-DNS triggers');
  add('home_title_games_family', /20 Instant 3D Family/i.test(home.body), 'School-DNS Games title/copy present');
  add('home_headline_co_copy', /Games that don(?:&#39;|'|&rsquo;)t watch back/i.test(home.body), 'Run 21 headline present');
  add('home_tactile_shelf_js', home.body.includes('tactile_shelf_v3.js'), 'tactile_shelf_v3.js wired');

  // 2. /llms.txt
  const llms = await fetchText('https://wishsmith.ai/llms.txt');
  add('llms_txt_200', llms.status === 200 && llms.body.includes('Wishsmith'), `status=${llms.status}, bytes=${llms.body.length}`);

  // 3. Real HTTP 404 on unknown route
  const notFound = await fetchText('https://wishsmith.ai/this-route-does-not-exist-v3-check');
  add('unknown_route_real_404', notFound.status === 404, `status=${notFound.status}`);

  // 4. packs.wishsmith.ai root 200 OK + troupe GLB + wishpack JSON
  const packsRoot = await fetchText('https://packs.wishsmith.ai/');
  add('packs_root_200', packsRoot.status === 200, `status=${packsRoot.status}`);
  const packsIdx = await fetchText('https://packs.wishsmith.ai/index.json');
  add('packs_index_json_200', packsIdx.status === 200 && packsIdx.body.includes('wishsmith.packs.catalog.v1'), `status=${packsIdx.status}`);
  const kyleGlb = await fetch('https://packs.wishsmith.ai/troupe/v1/kyle.glb', { method: 'HEAD' });
  add('packs_troupe_kyle_glb_200', kyleGlb.status === 200, `status=${kyleGlb.status}`);

  // 5. New Website v3.0 routes (/tools/, /press/, /trust/kiosk/, /offline.html)
  for (const r of ['/tools/', '/press/', '/trust/kiosk/', '/offline.html']) {
    const res = await fetchText(`https://wishsmith.ai${r}`);
    add(`route_${r.replace(/[^a-z0-9]/gi, '_')}_200`, res.status === 200, `status=${res.status}`);
  }

  // 6. Local wrangler.workers.toml invocation_logs = false check
  const wranglerTxt = fs.readFileSync(path.join(REPO_ROOT, 'wrangler.workers.toml'), 'utf8');
  add('wrangler_invocation_logs_false', /invocation_logs\s*=\s*false/.test(wranglerTxt), 'invocation_logs = false (Workers config)');

  const passed = checks.filter((c) => c.ok).length;
  const ok = passed === checks.length;
  const report = { ok, passed, total: checks.length, checkedAt: new Date().toISOString(), checks };
  fs.mkdirSync(LOGS_DIR, { recursive: true });
  fs.writeFileSync(path.join(LOGS_DIR, 'brand_and_site_a_plus_receipt.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
  console.log(JSON.stringify(report, null, 2));
  if (!ok) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
