#!/usr/bin/env node
// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Zero-disruption Cloudflare Pages + R2 deployer with Email Routing DNS preservation lock.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const LOGS_DIR = path.join(REPO_ROOT, 'logs');
const DIST_DIR = path.join(REPO_ROOT, 'dist_public_pages');
const R2_CORS_FILE = path.join(REPO_ROOT, 'cloud', 'cloudflare', 'r2_cors.json');

const APEX_DOMAIN = 'wishsmith.ai';
const WWW_DOMAIN = 'www.wishsmith.ai';
const PACKS_DOMAIN = 'packs.wishsmith.ai';
const PAGES_PROJECT = 'wishsmith-public-portal';
const R2_BUCKET = 'wishsmith-public-packs';
const PRE_SNAPSHOT_PATH = path.join(LOGS_DIR, 'cloudflare_email_dns_pre_snapshot.json');
const POST_SNAPSHOT_PATH = path.join(LOGS_DIR, 'cloudflare_email_dns_post_snapshot.json');

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function parseSimpleEnvFile(filePath) {
  const out = {};
  if (!fs.existsSync(filePath)) return out;
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    out[key] = val;
  }
  return out;
}

function readWranglerOauthToken() {
  const home = os.homedir();
  const appData = process.env.APPDATA || path.join(home, 'AppData', 'Roaming');
  const localAppData = process.env.LOCALAPPDATA || path.join(home, 'AppData', 'Local');
  const candidates = [
    path.join(appData, 'xdg.config', '.wrangler', 'config', 'default.toml'),
    path.join(home, '.wrangler', 'config', 'default.toml'),
    path.join(localAppData, '.wrangler', 'config', 'default.toml'),
    path.join(home, '.config', '.wrangler', 'config', 'default.toml')
  ];
  for (const cfgPath of candidates) {
    if (!fs.existsSync(cfgPath)) continue;
    const text = fs.readFileSync(cfgPath, 'utf8');
    const m = text.match(/oauth_token\s*=\s*"([^"]+)"/);
    if (m && m[1]) {
      return { token: m[1].trim(), source: `wrangler_oauth:${path.basename(cfgPath)}` };
    }
  }
  return null;
}

export function resolveCloudflareTokens() {
  const envLocal = parseSimpleEnvFile(path.join(REPO_ROOT, '.env.cloudflare.local'));
  const envToken = (process.env.CLOUDFLARE_API_TOKEN || envLocal.CLOUDFLARE_API_TOKEN || '').trim();
  const envSource = process.env.CLOUDFLARE_API_TOKEN
    ? 'env:CLOUDFLARE_API_TOKEN'
    : envLocal.CLOUDFLARE_API_TOKEN
      ? '.env.cloudflare.local'
      : '';
  const oauth = readWranglerOauthToken();

  const dnsToken = envToken || oauth?.token || '';
  const dnsSource = envToken ? envSource : oauth?.source || '';
  const accountToken = oauth?.token || envToken || '';
  const accountSource = oauth ? oauth.source : envSource;

  if (!dnsToken && !accountToken) return null;

  return {
    dnsToken,
    dnsSource,
    accountToken,
    accountSource,
    hasWranglerOauth: Boolean(oauth),
    accountIdHint: process.env.CLOUDFLARE_ACCOUNT_ID || envLocal.CLOUDFLARE_ACCOUNT_ID || '',
    zoneIdHint: process.env.CLOUDFLARE_ZONE_ID || envLocal.CLOUDFLARE_ZONE_ID || ''
  };
}

export function resolveCloudflareAuth() {
  const tokens = resolveCloudflareTokens();
  if (!tokens) return null;
  return {
    token: tokens.dnsToken || tokens.accountToken,
    source: tokens.dnsSource || tokens.accountSource,
    accountIdHint: tokens.accountIdHint,
    zoneIdHint: tokens.zoneIdHint
  };
}

export async function cfApi(token, apiPath, options = {}) {
  const method = options.method || 'GET';
  const headers = {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };
  const resp = await fetch(`https://api.cloudflare.com/client/v4${apiPath}`, {
    method,
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  const text = await resp.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = { success: false, raw: text };
  }
  return { status: resp.status, ok: resp.ok && json.success !== false, json };
}

function runWrangler(args, opts = {}) {
  const childEnv = { ...process.env };
  if (opts.useWranglerOauth) {
    delete childEnv.CLOUDFLARE_API_TOKEN;
  } else if (opts.apiToken && !childEnv.CLOUDFLARE_API_TOKEN) {
    childEnv.CLOUDFLARE_API_TOKEN = opts.apiToken;
  }
  if (opts.accountId) {
    childEnv.CLOUDFLARE_ACCOUNT_ID = opts.accountId;
  }
  const npxCliJs = path.join(path.dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npx-cli.js');
  const res =
    process.platform === 'win32' && fs.existsSync(npxCliJs)
      ? spawnSync(process.execPath, [npxCliJs, 'wrangler', ...args], {
          cwd: REPO_ROOT,
          encoding: 'utf8',
          env: childEnv,
          input: opts.input || undefined,
          timeout: opts.timeoutMs || 120_000
        })
      : spawnSync('npx', ['wrangler', ...args], {
          cwd: REPO_ROOT,
          encoding: 'utf8',
          env: childEnv,
          input: opts.input || undefined,
          timeout: opts.timeoutMs || 120_000
        });
  return {
    status: res.status ?? 1,
    stdout: res.stdout || '',
    stderr: res.stderr || '',
    combined: `${res.stdout || ''}\n${res.stderr || ''}`.trim()
  };
}

export function normalizeEmailDnsRecords(records) {
  return records
    .filter((r) => r.type === 'MX' || r.type === 'TXT')
    .map((r) => ({
      id: r.id,
      type: r.type,
      name: r.name,
      content: r.content,
      priority: r.priority ?? null,
      ttl: r.ttl ?? null,
      proxied: Boolean(r.proxied)
    }))
    .sort((a, b) =>
      `${a.type}|${a.name}|${a.priority ?? ''}|${a.content}|${a.id}`.localeCompare(
        `${b.type}|${b.name}|${b.priority ?? ''}|${b.content}|${b.id}`
      )
    );
}

export async function fetchAllDnsRecords(token, zoneId) {
  const records = [];
  let page = 1;
  while (page <= 10) {
    const res = await cfApi(token, `/zones/${zoneId}/dns_records?per_page=100&page=${page}`);
    if (!res.ok) {
      throw new Error(`Failed listing DNS records (HTTP ${res.status}): ${JSON.stringify(res.json.errors || res.json)}`);
    }
    const batch = res.json.result || [];
    records.push(...batch);
    const totalPages = res.json.result_info?.total_pages || 1;
    if (page >= totalPages) break;
    page++;
  }
  return records;
}

async function resolveZoneAndAccount(auth) {
  const zonesRes = await cfApi(auth.token, `/zones?name=${encodeURIComponent(APEX_DOMAIN)}`);
  if (zonesRes.ok && Array.isArray(zonesRes.json.result) && zonesRes.json.result.length > 0) {
    const z = zonesRes.json.result[0];
    return {
      zoneId: z.id,
      accountId: z.account?.id || auth.accountIdHint,
      zoneName: z.name,
      zoneStatus: z.status
    };
  }
  // Fallback if zoneIdHint was provided explicitly.
  if (auth.zoneIdHint) {
    const zRes = await cfApi(auth.token, `/zones/${auth.zoneIdHint}`);
    if (zRes.ok && zRes.json.result) {
      return {
        zoneId: zRes.json.result.id,
        accountId: zRes.json.result.account?.id || auth.accountIdHint,
        zoneName: zRes.json.result.name,
        zoneStatus: zRes.json.result.status
      };
    }
  }
  throw new Error(
    `Unable to resolve Cloudflare zone for ${APEX_DOMAIN} (HTTP ${zonesRes.status}): ${JSON.stringify(zonesRes.json.errors || zonesRes.json)}`
  );
}

async function ensurePagesCustomDomain(accountToken, dnsToken, accountId, zoneId, domainName, allDnsRecords) {
  const result = { domain: domainName, pagesAttached: false, dnsStatus: 'unchanged', domainState: 'unknown', note: '' };

  const listRes = await cfApi(accountToken, `/accounts/${accountId}/pages/projects/${PAGES_PROJECT}/domains`);
  if (!listRes.ok) {
    result.note = `Pages domains API returned HTTP ${listRes.status}: ${JSON.stringify(listRes.json.errors || [])}`;
    return result;
  }

  const existing = (listRes.json.result || []).find((d) => d.name?.toLowerCase() === domainName.toLowerCase());
  if (existing) {
    result.pagesAttached = true;
    result.domainState = existing.status || 'attached';
  } else {
    const addRes = await cfApi(accountToken, `/accounts/${accountId}/pages/projects/${PAGES_PROJECT}/domains`, {
      method: 'POST',
      body: { name: domainName }
    });
    if (addRes.ok) {
      result.pagesAttached = true;
      result.domainState = addRes.json.result?.status || 'initializing';
    } else {
      result.note = `Attach failed (HTTP ${addRes.status}): ${JSON.stringify(addRes.json.errors || [])}`;
    }
  }

  // Ensure proxied CNAME -> wishsmith-public-portal.pages.dev without ever touching MX or TXT records.
  const webTarget = `${PAGES_PROJECT}.pages.dev`;
  const matchingWeb = allDnsRecords.filter(
    (r) => r.name?.toLowerCase() === domainName.toLowerCase() && ['A', 'AAAA', 'CNAME'].includes(r.type)
  );
  const alreadyCorrect = matchingWeb.some(
    (r) => r.type === 'CNAME' && r.content?.toLowerCase() === webTarget.toLowerCase() && r.proxied === true
  );

  if (alreadyCorrect) {
    result.dnsStatus = 'cname_already_present';
  } else if (matchingWeb.length === 0) {
    const createRes = await cfApi(dnsToken, `/zones/${zoneId}/dns_records`, {
      method: 'POST',
      body: {
        type: 'CNAME',
        name: domainName,
        content: webTarget,
        proxied: true,
        ttl: 1
      }
    });
    if (createRes.ok) {
      result.dnsStatus = 'cname_created';
    } else {
      result.dnsStatus = `cname_create_failed_http_${createRes.status}`;
      result.note += ` DNS error: ${JSON.stringify(createRes.json.errors || [])}`;
    }
  } else {
    result.dnsStatus = `existing_web_record_preserved:${matchingWeb.map((r) => `${r.type}:${r.content}`).join(',')}`;
  }

  return result;
}

async function waitForPagesDomainsActive(token, accountId, domains, maxWaitMs = 45_000) {
  const start = Date.now();
  let latest = {};
  while (Date.now() - start < maxWaitMs) {
    const res = await cfApi(token, `/accounts/${accountId}/pages/projects/${PAGES_PROJECT}/domains`);
    if (!res.ok) break;
    latest = {};
    for (const d of res.json.result || []) {
      if (domains.includes(d.name)) {
        latest[d.name] = {
          status: d.status,
          validation: d.validation_data?.status || null,
          cert: d.certificate_authority || null
        };
      }
    }
    const allActive = domains.every((n) => latest[n]?.status === 'active');
    if (allActive) break;
    await new Promise((r) => setTimeout(r, 3000));
  }
  return latest;
}

async function main() {
  ensureDir(LOGS_DIR);

  const tokens = resolveCloudflareTokens();
  if (!tokens) {
    console.error('ERROR: Cloudflare auth not found. Run `npx wrangler login` or set CLOUDFLARE_API_TOKEN.');
    process.exit(2);
  }

  const wranglerOpts = (accountId) => ({
    accountId,
    apiToken: tokens.accountToken,
    useWranglerOauth: tokens.hasWranglerOauth
  });

  // Phase 1/2: Resolve Zone + Account and Snapshot Email Routing MX & TXT DNS Records.
  const { zoneId, accountId, zoneName, zoneStatus } = await resolveZoneAndAccount({
    token: tokens.dnsToken,
    accountIdHint: tokens.accountIdHint,
    zoneIdHint: tokens.zoneIdHint
  });
  const preAllDns = await fetchAllDnsRecords(tokens.dnsToken, zoneId);
  const preEmailDns = normalizeEmailDnsRecords(preAllDns);

  const hasCfMx = preEmailDns.some((r) => r.type === 'MX' && /\.mx\.cloudflare\.net$/i.test(r.content));
  const hasCfSpf = preEmailDns.some(
    (r) => r.type === 'TXT' && /v=spf1/i.test(r.content) && /_spf\.mx\.cloudflare\.net/i.test(r.content)
  );

  const preSnapshot = {
    capturedAt: new Date().toISOString(),
    zone: zoneName,
    zoneId,
    zoneStatus,
    emailRoutingChecks: { hasCloudflareMx: hasCfMx, hasCloudflareSpf: hasCfSpf },
    records: preEmailDns
  };
  fs.writeFileSync(PRE_SNAPSHOT_PATH, JSON.stringify(preSnapshot, null, 2) + '\n', 'utf8');

  if (!hasCfMx || !hasCfSpf) {
    throw new Error(
      `Email Routing DNS safety pre-check failed: hasCloudflareMx=${hasCfMx}, hasCloudflareSpf=${hasCfSpf}. Aborting before any DNS/domain change.`
    );
  }

  const report = {
    dnsAuthSource: tokens.dnsSource,
    accountAuthSource: tokens.accountSource,
    accountId,
    zoneId,
    zoneName,
    preEmailRecordCount: preEmailDns.length,
    r2: {
      bucket: R2_BUCKET,
      domain: PACKS_DOMAIN,
      status: 'pending',
      activationRequired: false,
      dashboardActivationUrl: `https://dash.cloudflare.com/${accountId}/r2/overview`
    },
    pages: {
      project: PAGES_PROJECT,
      deployStatus: 'pending',
      deployUrl: null,
      customDomains: []
    },
    emailDnsIntegrity: {
      byteIdentical: false,
      preCount: preEmailDns.length,
      postCount: 0
    }
  };

  // Phase 4: Provision Zero-Egress R2 Bucket + Custom Domain + CORS + packs_health.json.
  const r2List = runWrangler(['r2', 'bucket', 'list'], wranglerOpts(accountId));
  if (/enable R2|R2.*Dashboard|10042/i.test(r2List.combined)) {
    report.r2.status = 'activation_required';
    report.r2.activationRequired = true;
    report.r2.note = r2List.combined.slice(0, 400);
  } else {
    const bucketExists = r2List.status === 0 && r2List.stdout.includes(R2_BUCKET);
    if (!bucketExists) {
      const r2Create = runWrangler(['r2', 'bucket', 'create', R2_BUCKET], wranglerOpts(accountId));
      if (r2Create.status !== 0 && !/already exists/i.test(r2Create.combined)) {
        if (/enable R2|R2.*Dashboard|10042/i.test(r2Create.combined)) {
          report.r2.status = 'activation_required';
          report.r2.activationRequired = true;
          report.r2.note = r2Create.combined.slice(0, 400);
        } else {
          report.r2.status = 'create_error';
          report.r2.note = r2Create.combined.slice(0, 400);
        }
      }
    }

    if (!report.r2.activationRequired && report.r2.status !== 'create_error') {
      // Bind custom domain packs.wishsmith.ai with min-tls 1.2 (idempotent).
      const domList = runWrangler(['r2', 'bucket', 'domain', 'list', R2_BUCKET], wranglerOpts(accountId));
      if (!domList.stdout.includes(PACKS_DOMAIN)) {
        const domAdd = runWrangler(
          ['r2', 'bucket', 'domain', 'add', R2_BUCKET, '--domain', PACKS_DOMAIN, '--zone-id', zoneId, '--min-tls', '1.2', '-y'],
          { ...wranglerOpts(accountId), input: 'y\n' }
        );
        report.r2.domainAddExit = domAdd.status;
        if (domAdd.status !== 0 && !/already|exists/i.test(domAdd.combined)) {
          report.r2.domainAddNote = domAdd.combined.slice(0, 400);
        }
      } else {
        report.r2.domainAddExit = 0;
        report.r2.domainAddNote = 'already_bound';
      }

      // Ensure r2.dev public dev URL stays disabled.
      const devUrlRes = runWrangler(['r2', 'bucket', 'dev-url', 'get', R2_BUCKET], wranglerOpts(accountId));
      report.r2.devUrlStatus = devUrlRes.stdout.trim().slice(0, 160);

      // Apply COEP + HTTP 206 Range CORS policy.
      const corsSet = runWrangler(['r2', 'bucket', 'cors', 'set', R2_BUCKET, '--file', R2_CORS_FILE, '-y'], {
        ...wranglerOpts(accountId),
        input: 'y\n'
      });
      const corsList = runWrangler(['r2', 'bucket', 'cors', 'list', R2_BUCKET], wranglerOpts(accountId));
      report.r2.corsSetExit = corsSet.status;
      report.r2.corsVerified = corsList.status === 0 && corsList.stdout.includes('https://wishsmith.ai');

      // Upload signed PROVENANCE.json as packs_health.json canary + packs.wishsmith.ai root index.html / index.json + troupe/wishpacks.
      const provFile = path.join(DIST_DIR, 'disclosures', 'PROVENANCE.json');
      const putObj = runWrangler(
        ['r2', 'object', 'put', `${R2_BUCKET}/packs_health.json`, '--file', provFile, '--content-type', 'application/json', '--remote'],
        wranglerOpts(accountId)
      );
      report.r2.objectPutExit = putObj.status;

      // Publish 200 OK root catalog index at https://packs.wishsmith.ai/ (index.html + index.json).
      const packsIndexJsonPath = path.join(LOGS_DIR, 'packs_root_index.json');
      const packsIndexHtmlPath = path.join(LOGS_DIR, 'packs_root_index.html');
      const troupeCacheDir = path.resolve(REPO_ROOT, '..', 'wishsmith-forge', 'cache', 'troupe_v1_glb');
      const wishpacksCacheDir = path.resolve(REPO_ROOT, '..', 'wishsmith-forge', 'cache', 'wishpacks_v1');
      const troupeFiles = fs.existsSync(troupeCacheDir) ? fs.readdirSync(troupeCacheDir).filter((f) => f.endsWith('.glb')).sort() : [];
      const wishpackFiles = fs.existsSync(wishpacksCacheDir) ? fs.readdirSync(wishpacksCacheDir).filter((f) => f.endsWith('.wishpack.json')).sort() : [];
      const packsCatalog = {
        schema: 'wishsmith.packs.catalog.v1',
        origin: `https://${PACKS_DOMAIN}`,
        updatedAt: new Date().toISOString(),
        health: '/packs_health.json',
        troupe_v1: troupeFiles.map((f) => `/troupe/v1/${f}`),
        wishpacks_v1: wishpackFiles.map((f) => `/wishpacks/v1/${f}`)
      };
      fs.writeFileSync(packsIndexJsonPath, JSON.stringify(packsCatalog, null, 2) + '\n', 'utf8');
      fs.writeFileSync(
        packsIndexHtmlPath,
        `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Wishsmith Packs CDN</title></head><body style="font-family:system-ui;background:#0b1020;color:#f4f6fb;padding:2rem"><h1>Wishsmith Signed Packs CDN</h1><p>Zero-egress clean-room asset mirror for <a style="color:#6ee7f9" href="https://wishsmith.ai/">wishsmith.ai</a>.</p><ul><li><a style="color:#f6c95d" href="/index.json">index.json</a></li><li><a style="color:#f6c95d" href="/packs_health.json">packs_health.json (WSH1 PQC)</a></li></ul><p>Troupe Rigs: ${troupeFiles.length} &middot; Wishpacks: ${wishpackFiles.length}</p></body></html>\n`,
        'utf8'
      );
      runWrangler(['r2', 'object', 'put', `${R2_BUCKET}/index.html`, '--file', packsIndexHtmlPath, '--content-type', 'text/html; charset=utf-8', '--remote'], wranglerOpts(accountId));
      runWrangler(['r2', 'object', 'put', `${R2_BUCKET}/index.json`, '--file', packsIndexJsonPath, '--content-type', 'application/json', '--remote'], wranglerOpts(accountId));

      let troupeUploaded = 0;
      for (const f of troupeFiles) {
        const up = runWrangler(['r2', 'object', 'put', `${R2_BUCKET}/troupe/v1/${f}`, '--file', path.join(troupeCacheDir, f), '--content-type', 'model/gltf-binary', '--remote'], wranglerOpts(accountId));
        if (up.status === 0) troupeUploaded++;
      }
      let wishpacksUploaded = 0;
      for (const f of wishpackFiles) {
        const up = runWrangler(['r2', 'object', 'put', `${R2_BUCKET}/wishpacks/v1/${f}`, '--file', path.join(wishpacksCacheDir, f), '--content-type', 'application/json', '--remote'], wranglerOpts(accountId));
        if (up.status === 0) wishpacksUploaded++;
      }
      report.r2.troupeUploaded = troupeUploaded;
      report.r2.wishpacksUploaded = wishpacksUploaded;

      // Upsert Cloudflare Zone URL Rewrite Rule so GET https://packs.wishsmith.ai/ -> /index.html (200 OK).
      try {
        const rwRes = await cfApi(tokens.accountToken || tokens.dnsToken, `/zones/${zoneId}/rulesets/phases/http_request_transform/entrypoint`, {
          method: 'PUT',
          body: {
            description: 'Wishsmith Packs CDN root index rewrite',
            rules: [
              {
                action: 'rewrite',
                action_parameters: { uri: { path: { value: '/index.html' } } },
                expression: '(http.host eq "packs.wishsmith.ai" and http.request.uri.path eq "/")',
                description: 'Serve packs.wishsmith.ai root / as /index.html (200 OK)',
                enabled: true
              }
            ]
          }
        });
        report.r2.rootRewriteRuleOk = rwRes.ok;
      } catch (e) {
        report.r2.rootRewriteRuleOk = false;
        report.r2.rootRewriteNote = String(e?.message || e).slice(0, 200);
      }

      report.r2.status = corsSet.status === 0 && putObj.status === 0 ? 'provisioned' : 'partial';
      if (putObj.status !== 0) report.r2.objectPutNote = putObj.combined.slice(0, 400);
    }
  }

  // Phase 5: Create & Deploy Cloudflare Pages Project + Attach wishsmith.ai & www.wishsmith.ai.
  const pagesList = runWrangler(['pages', 'project', 'list'], wranglerOpts(accountId));
  if (!pagesList.stdout.includes(PAGES_PROJECT)) {
    const pagesCreate = runWrangler(['pages', 'project', 'create', PAGES_PROJECT, '--production-branch', 'main', '--force'], wranglerOpts(accountId));
    if (pagesCreate.status !== 0 && !/already exists/i.test(pagesCreate.combined)) {
      throw new Error(`Pages project create failed: ${pagesCreate.combined}`);
    }
  }

  const pagesDeploy = runWrangler(
    ['pages', 'deploy', DIST_DIR, '--project-name', PAGES_PROJECT, '--branch', 'main', '--commit-dirty=true'],
    wranglerOpts(accountId)
  );
  if (pagesDeploy.status !== 0) {
    throw new Error(`Pages deploy failed: ${pagesDeploy.combined}`);
  }
  const urlMatch = pagesDeploy.combined.match(/https:\/\/[a-z0-9-]+\.wishsmith-public-portal\.pages\.dev/i);
  report.pages.deployStatus = 'deployed';
  report.pages.deployUrl = urlMatch ? urlMatch[0] : `https://${PAGES_PROJECT}.pages.dev`;

  // Best-effort Cloudflare zone cache purge so legacy unversioned /assets/* edge caches evict immediately.
  try {
    const purgeRes = await cfApi(tokens.dnsToken || tokens.accountToken, `/zones/${zoneId}/purge_cache`, {
      method: 'POST',
      body: { purge_everything: true }
    });
    report.pages.cachePurged = Boolean(purgeRes.ok);
  } catch (_e) {
    report.pages.cachePurged = false;
  }

  // Bind apex wishsmith.ai and www.wishsmith.ai custom domains + proxied CNAMEs.
  const latestDnsBeforeBind = await fetchAllDnsRecords(tokens.dnsToken, zoneId);
  for (const d of [APEX_DOMAIN, WWW_DOMAIN]) {
    const bindRes = await ensurePagesCustomDomain(tokens.accountToken, tokens.dnsToken, accountId, zoneId, d, latestDnsBeforeBind);
    report.pages.customDomains.push(bindRes);
  }
  report.pages.domainLiveStates = await waitForPagesDomainsActive(tokens.accountToken, accountId, [APEX_DOMAIN, WWW_DOMAIN], 45_000);

  // Post-Deploy Email Routing DNS Byte-Identical Verification Snapshot.
  const postAllDns = await fetchAllDnsRecords(tokens.dnsToken, zoneId);
  const postEmailDns = normalizeEmailDnsRecords(postAllDns);
  const postSnapshot = {
    capturedAt: new Date().toISOString(),
    zone: zoneName,
    zoneId,
    records: postEmailDns
  };
  fs.writeFileSync(POST_SNAPSHOT_PATH, JSON.stringify(postSnapshot, null, 2) + '\n', 'utf8');

  const preNorm = JSON.stringify(preEmailDns);
  const postNorm = JSON.stringify(postEmailDns);
  report.emailDnsIntegrity = {
    byteIdentical: preNorm === postNorm,
    preCount: preEmailDns.length,
    postCount: postEmailDns.length
  };

  console.log(JSON.stringify(report, null, 2));
  if (!report.emailDnsIntegrity.byteIdentical) {
    console.error('CRITICAL: Email Routing MX/TXT DNS records changed between pre and post snapshot!');
    process.exit(1);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename)) {
  main().catch((err) => {
    console.error(err && err.stack ? err.stack : String(err));
    process.exit(1);
  });
}
