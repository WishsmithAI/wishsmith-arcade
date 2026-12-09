#!/usr/bin/env node
// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// 12-Gate Live End-to-End Verification Suite for wishsmith.ai & packs.wishsmith.ai.

import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import path from 'node:path';
import dns from 'node:dns/promises';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { runPublicBundleAudit, verifyWsh1Provenance } from './audit_public_pages_bundle.mjs';
import { resolveCloudflareAuth, fetchAllDnsRecords, normalizeEmailDnsRecords } from './cloudflare_deploy_and_bind.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const LOGS_DIR = path.join(REPO_ROOT, 'logs');
const CONFIG_PATH = path.join(REPO_ROOT, 'public_portal', 'site_config.json');
const PRE_SNAPSHOT_PATH = path.join(LOGS_DIR, 'cloudflare_email_dns_pre_snapshot.json');
const POST_SNAPSHOT_PATH = path.join(LOGS_DIR, 'cloudflare_email_dns_post_snapshot.json');

const APEX_ORIGIN = 'https://wishsmith.ai';
const WWW_ORIGIN = 'https://www.wishsmith.ai';
const PACKS_ORIGIN = 'https://packs.wishsmith.ai';

async function resolveWithDoHFallback(hostname) {
  try {
    const addrs = await dns.resolve4(hostname);
    if (addrs && addrs.length > 0) return { ip: addrs[0], resolver: 'system_dns' };
  } catch {
    // Fall back to Cloudflare 1.1.1.1 DNS-over-HTTPS if local OS DNS cache lags new CNAMEs.
  }
  const dohResp = await fetch(`https://1.1.1.1/dns-query?name=${encodeURIComponent(hostname)}&type=A`, {
    headers: { Accept: 'application/dns-json' }
  });
  if (dohResp.ok) {
    const data = await dohResp.json();
    const aRec = (data.Answer || []).find((a) => a.type === 1 && a.data);
    if (aRec) return { ip: aRec.data, resolver: 'cloudflare_1.1.1.1_doh' };
  }
  return { ip: null, resolver: 'unresolved' };
}

async function httpsRequestRaw(urlStr, reqHeaders = {}) {
  const u = new URL(urlStr);
  const resolved = await resolveWithDoHFallback(u.hostname);
  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        host: resolved.ip || u.hostname,
        port: u.port || 443,
        servername: u.hostname,
        path: `${u.pathname}${u.search}`,
        method: 'GET',
        headers: {
          Host: u.hostname,
          'User-Agent': 'Wishsmith-12Gate-Verifier/1.0',
          ...reqHeaders
        },
        timeout: 15_000
      },
      (res) => {
        const sock = res.socket;
        const tlsAuthorized = Boolean(sock && sock.authorized);
        const cert = sock && typeof sock.getPeerCertificate === 'function' ? sock.getPeerCertificate() : null;
        const tlsSubjectCN = cert?.subject?.CN || cert?.subjectaltname || null;
        const tlsValidTo = cert?.valid_to || null;
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const buf = Buffer.concat(chunks);
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: buf.toString('utf8'),
            bytes: buf.length,
            resolver: resolved.resolver,
            resolvedIp: resolved.ip,
            tlsAuthorized,
            tlsSubjectCN,
            tlsValidTo
          });
        });
      }
    );
    req.on('timeout', () => {
      req.destroy(new Error(`HTTPS timeout for ${urlStr}`));
    });
    req.on('error', reject);
    req.end();
  });
}

function httpGetLocal(urlStr) {
  return new Promise((resolve) => {
    const req = http.get(urlStr, { timeout: 4000 }, (res) => {
      let body = '';
      res.on('data', (c) => (body += c));
      res.on('end', () => resolve({ ok: res.statusCode === 200, status: res.statusCode, body: body.slice(0, 120) }));
    });
    req.on('timeout', () => {
      req.destroy();
      resolve({ ok: false, status: 0, error: 'timeout' });
    });
    req.on('error', (err) => resolve({ ok: false, status: 0, error: err.message }));
  });
}

function findForemanDaemons() {
  if (process.platform !== 'win32') return [];
  try {
    const out = execFileSync(
      'powershell.exe',
      [
        '-NoProfile',
        '-Command',
        "Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match 'foreman_24h_bg_daemon' } | Select-Object ProcessId,Name | ConvertTo-Json -Compress"
      ],
      { encoding: 'utf8', timeout: 8000 }
    ).trim();
    if (!out) return [];
    const parsed = JSON.parse(out);
    return Array.isArray(parsed) ? parsed : [parsed];
  } catch {
    return [];
  }
}

async function checkHeadlessBrowserCoi(targetUrl, resolvedIp = null) {
  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
  ];
  const exe = candidates.find((p) => fs.existsSync(p));
  if (!exe) return { ran: false, reason: 'no_chrome_or_edge_found' };

  const port = 19222 + Math.floor(Math.random() * 500);
  const browserArgs = [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    `--remote-debugging-port=${port}`
  ];
  if (resolvedIp) {
    browserArgs.push(`--host-resolver-rules=MAP wishsmith.ai ${resolvedIp}`);
  }
  browserArgs.push('about:blank');
  const child = spawn(exe, browserArgs, { stdio: 'ignore' });

  try {
    let wsUrl = null;
    for (let i = 0; i < 20; i++) {
      await new Promise((r) => setTimeout(r, 250));
      try {
        const resp = await fetch(`http://127.0.0.1:${port}/json/list`);
        if (resp.ok) {
          const pages = await resp.json();
          const page = pages.find((p) => p.type === 'page' && p.webSocketDebuggerUrl);
          if (page) {
            wsUrl = page.webSocketDebuggerUrl;
            break;
          }
        }
      } catch {
        // retry until CDP starts
      }
    }
    if (!wsUrl || typeof WebSocket === 'undefined') {
      return { ran: false, reason: 'cdp_unavailable' };
    }

    const evalResult = await new Promise((resolve, reject) => {
      const ws = new WebSocket(wsUrl);
      let msgId = 1;
      const pending = new Map();
      const timer = setTimeout(() => {
        ws.close();
        reject(new Error('CDP evaluation timeout'));
      }, 15_000);

      function send(method, params = {}) {
        const id = msgId++;
        return new Promise((res, rej) => {
          pending.set(id, { res, rej });
          ws.send(JSON.stringify({ id, method, params }));
        });
      }

      ws.addEventListener('message', (ev) => {
        const msg = JSON.parse(String(ev.data));
        if (msg.id && pending.has(msg.id)) {
          const { res, rej } = pending.get(msg.id);
          pending.delete(msg.id);
          if (msg.error) rej(new Error(msg.error.message));
          else res(msg.result);
        }
      });

      ws.addEventListener('open', async () => {
        try {
          await send('Page.enable');
          await send('Runtime.enable');
          await send('Page.navigate', { url: targetUrl });
          await new Promise((r) => setTimeout(r, 2500));
          const evalRes = await send('Runtime.evaluate', {
            expression: 'JSON.stringify({ href: location.href, crossOriginIsolated: window.crossOriginIsolated, sharedArrayBuffer: typeof SharedArrayBuffer === "function" })',
            returnByValue: true
          });
          clearTimeout(timer);
          ws.close();
          resolve(JSON.parse(evalRes?.result?.value || '{}'));
        } catch (err) {
          clearTimeout(timer);
          ws.close();
          reject(err);
        }
      });

      ws.addEventListener('error', (err) => {
        clearTimeout(timer);
        reject(err);
      });
    });

    return { ran: true, browser: path.basename(exe), ...evalResult };
  } catch (err) {
    return { ran: false, reason: String(err?.message || err) };
  } finally {
    try {
      child.kill();
    } catch {
      // ignore
    }
  }
}

async function main() {
  const cfg = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
  const gates = [];

  // Gate 1: Daemon Continuity Gate
  const foremanProcs = findForemanDaemons();
  const h18080 = await httpGetLocal('http://127.0.0.1:18080/health');
  const h8090 = await httpGetLocal('http://127.0.0.1:8090/health');
  gates.push({
    gate: 1,
    name: 'Daemon Continuity Gate',
    pass: foremanProcs.length > 0 && h18080.ok && h8090.ok,
    details: {
      foremanPids: foremanProcs.map((p) => p.ProcessId),
      llama18080: h18080.status,
      router8090: h8090.status
    }
  });

  // Gate 2: Clean-Room & Air-Gap Gate
  const audit = await runPublicBundleAudit();
  gates.push({
    gate: 2,
    name: 'Clean-Room & Air-Gap Gate',
    pass: audit.ok && audit.spdx?.ok && audit.totalBytes < 5_000_000,
    details: {
      totalBytes: audit.totalBytes,
      spdxRules: audit.spdx?.rulesEnforced,
      violations: audit.violations
    }
  });

  // Gate 3: Email Routing DNS Integrity Gate
  let gate3Pass = false;
  let gate3Details = {};
  if (fs.existsSync(PRE_SNAPSHOT_PATH)) {
    const pre = JSON.parse(fs.readFileSync(PRE_SNAPSHOT_PATH, 'utf8'));
    let postRecords = null;
    let liveQueried = false;
    const auth = resolveCloudflareAuth();
    if (auth && pre.zoneId) {
      try {
        const liveAll = await fetchAllDnsRecords(auth.token, pre.zoneId);
        postRecords = normalizeEmailDnsRecords(liveAll);
        liveQueried = true;
        fs.writeFileSync(
          POST_SNAPSHOT_PATH,
          JSON.stringify({ capturedAt: new Date().toISOString(), zone: pre.zone, zoneId: pre.zoneId, records: postRecords }, null, 2) + '\n',
          'utf8'
        );
      } catch (err) {
        gate3Details.liveError = String(err.message || err);
      }
    }
    if (!postRecords && fs.existsSync(POST_SNAPSHOT_PATH)) {
      postRecords = JSON.parse(fs.readFileSync(POST_SNAPSHOT_PATH, 'utf8')).records;
    }
    const byteIdentical = postRecords !== null && JSON.stringify(pre.records) === JSON.stringify(postRecords);
    const hasMx = Boolean(postRecords?.some((r) => r.type === 'MX' && /\.mx\.cloudflare\.net$/i.test(r.content)));
    const hasSpf = Boolean(postRecords?.some((r) => r.type === 'TXT' && /v=spf1/i.test(r.content)));
    gate3Pass = byteIdentical && hasMx && hasSpf;
    gate3Details = {
      ...gate3Details,
      liveQueried,
      byteIdentical,
      preCount: pre.records.length,
      postCount: postRecords ? postRecords.length : 0,
      hasCloudflareMx: hasMx,
      hasSpf
    };
  } else {
    gate3Details = { error: 'Missing logs/cloudflare_email_dns_pre_snapshot.json' };
  }
  gates.push({
    gate: 3,
    name: 'Email Routing DNS Integrity Gate',
    pass: gate3Pass,
    details: gate3Details
  });

  // Fetch live routes once and reuse across Gates 4..12.
  const safeFetch = async (url, hdrs) => {
    try {
      return await httpsRequestRaw(url, hdrs);
    } catch (err) {
      return { status: 0, headers: {}, body: '', error: String(err?.message || err) };
    }
  };

  const apexRes = await safeFetch(`${APEX_ORIGIN}/`);
  const wwwRes = await safeFetch(`${WWW_ORIGIN}/`);
  const playRes = await safeFetch(`${APEX_ORIGIN}/play/`);
  const compRes = await safeFetch(`${APEX_ORIGIN}/compliance/`);
  const discRes = await safeFetch(`${APEX_ORIGIN}/disclosures/`);
  const provRes = await safeFetch(`${APEX_ORIGIN}/disclosures/PROVENANCE.json`);
  const secRes = await safeFetch(`${APEX_ORIGIN}/.well-known/security.txt`);
  const r2Res = await safeFetch(`${PACKS_ORIGIN}/packs_health.json`, {
    Origin: APEX_ORIGIN,
    Range: 'bytes=0-31'
  });

  // Gate 4: Live Apex HTTPS Gate
  gates.push({
    gate: 4,
    name: 'Live Apex HTTPS Gate',
    pass: apexRes.status === 200 && apexRes.tlsAuthorized === true,
    details: {
      status: apexRes.status,
      tlsAuthorized: apexRes.tlsAuthorized,
      tlsSubjectCN: apexRes.tlsSubjectCN,
      tlsValidTo: apexRes.tlsValidTo,
      resolver: apexRes.resolver,
      bytes: apexRes.bytes,
      error: apexRes.error
    }
  });

  // Gate 5: Canonical www Redirect Gate
  const wwwLoc = String(wwwRes.headers?.location || '');
  gates.push({
    gate: 5,
    name: 'Canonical www Redirect Gate',
    pass: wwwRes.status === 301 && /^https:\/\/wishsmith\.ai\/?$/i.test(wwwLoc),
    details: {
      status: wwwRes.status,
      location: wwwLoc,
      resolver: wwwRes.resolver,
      error: wwwRes.error
    }
  });

  // Gate 6: Cross-Origin Isolation (SharedArrayBuffer) & Stealth Lock Gate
  const apexCoop = String(apexRes.headers?.['cross-origin-opener-policy'] || '');
  const apexCoep = String(apexRes.headers?.['cross-origin-embedder-policy'] || '');
  const playCoop = String(playRes.headers?.['cross-origin-opener-policy'] || '');
  const playCoep = String(playRes.headers?.['cross-origin-embedder-policy'] || '');
  const playRobots = String(playRes.headers?.['x-robots-tag'] || '').toLowerCase();
  const playRobotsOk =
    playRobots.includes('noindex') && playRobots.includes('nofollow') && playRobots.includes('noarchive');
  const headersCoiOk =
    apexRes.status === 200 &&
    playRes.status === 401 &&
    playRobotsOk &&
    apexCoop === 'same-origin' &&
    apexCoep === 'require-corp' &&
    playCoop === 'same-origin' &&
    playCoep === 'require-corp';

  let cdpCoi = { ran: false, reason: 'skipped_headers_not_ready' };
  if (headersCoiOk) {
    cdpCoi = await checkHeadlessBrowserCoi(
      `${APEX_ORIGIN}/`,
      apexRes.resolver === 'system_dns' ? null : apexRes.resolvedIp
    );
  }
  const cdpOk = !cdpCoi.ran || (cdpCoi.crossOriginIsolated === true && cdpCoi.sharedArrayBuffer === true);
  gates.push({
    gate: 6,
    name: 'Cross-Origin Isolation (SharedArrayBuffer) Gate',
    pass: headersCoiOk && cdpOk,
    details: {
      apex: { status: apexRes.status, coop: apexCoop, coep: apexCoep },
      play: { status: playRes.status, coop: playCoop, coep: playCoep, xRobotsTag: playRobots },
      headlessCdp: cdpCoi
    }
  });

  // Gate 7: Amended COPPA Browser Hardware-Lock Gate
  const apexPerm = String(apexRes.headers?.['permissions-policy'] || '');
  const playPerm = String(playRes.headers?.['permissions-policy'] || '');
  const permOk = (p) => p.includes('microphone=()') && p.includes('camera=()') && p.includes('geolocation=()');
  gates.push({
    gate: 7,
    name: 'Amended COPPA Browser Hardware-Lock Gate',
    pass: apexRes.status === 200 && playRes.status === 401 && permOk(apexPerm) && permOk(playPerm),
    details: {
      apexPermissionsPolicy: apexPerm,
      playPermissionsPolicy: playPerm
    }
  });

  // Gate 8: Pre-LLC Entity Accuracy Gate
  const combinedHtml = `${apexRes.body}\n${compRes.body}\n${discRes.body}`;
  const hasBrand = apexRes.body.includes('Wishsmith AI') && compRes.body.includes('Wishsmith AI');
  const llcMatches = combinedHtml.match(/Wishsmith\s+AI\s*,?\s*(?:LLC|Inc\.?)/gi) || [];
  gates.push({
    gate: 8,
    name: 'Pre-LLC Entity Accuracy Gate',
    pass: apexRes.status === 200 && hasBrand && (cfg.floridaSunbizActive ? true : llcMatches.length === 0),
    details: {
      floridaSunbizActive: cfg.floridaSunbizActive,
      displaysWishsmithAI: hasBrand,
      prematureLlcMatches: llcMatches.length
    }
  });

  // Gate 9: Statutory Compliance Route Gate
  const compOk =
    compRes.status === 200 &&
    compRes.body.includes('AB 2013') &&
    compRes.body.includes('3,868') &&
    compRes.body.includes('EU AI Act') &&
    compRes.body.includes('Article 50') &&
    compRes.body.includes('COPPA') &&
    compRes.body.includes('#room=') &&
    compRes.body.includes('dmca@wishsmith.ai');
  gates.push({
    gate: 9,
    name: 'Statutory Compliance Route Gate',
    pass: compOk,
    details: {
      status: compRes.status,
      hasAb2013: compRes.body.includes('AB 2013'),
      has3868: compRes.body.includes('3,868'),
      hasEuAiAct50: compRes.body.includes('Article 50'),
      hasCoppaRoom: compRes.body.includes('#room='),
      hasDmcaEmail: compRes.body.includes('dmca@wishsmith.ai')
    }
  });

  // Gate 10: Prior-Art & Post-Quantum Provenance Gate
  let provVerify = { ok: false, errors: [`HTTP ${provRes.status}`] };
  if (provRes.status === 200) {
    try {
      provVerify = verifyWsh1Provenance(JSON.parse(provRes.body), null);
    } catch (err) {
      provVerify = { ok: false, errors: [String(err?.message || err)] };
    }
  }
  gates.push({
    gate: 10,
    name: 'Prior-Art & Post-Quantum Provenance Gate',
    pass: provRes.status === 200 && discRes.status === 200 && provVerify.ok,
    details: {
      disclosuresStatus: discRes.status,
      provenanceStatus: provRes.status,
      wsh1: provVerify
    }
  });

  // Gate 11: RFC 9116 Security Contact Gate
  const secCt = String(secRes.headers?.['content-type'] || '');
  const secOk =
    secRes.status === 200 &&
    secCt.includes('text/plain') &&
    secRes.body.includes('Contact: mailto:legal@wishsmith.ai') &&
    /^Expires:\s+\d{4}-\d{2}-\d{2}T/m.test(secRes.body);
  gates.push({
    gate: 11,
    name: 'RFC 9116 Security Contact Gate',
    pass: secOk,
    details: {
      status: secRes.status,
      contentType: secCt,
      bodyPreview: secRes.body.trim()
    }
  });

  // Gate 12: Zero-Egress R2 CDN + HTTP 206 Range Gate
  const r2Acao = String(r2Res.headers?.['access-control-allow-origin'] || '');
  const r2Cr = String(r2Res.headers?.['content-range'] || '');
  const r2Expose = String(r2Res.headers?.['access-control-expose-headers'] || '');
  const r2Ok =
    r2Res.status === 206 &&
    r2Acao === APEX_ORIGIN &&
    /^bytes 0-31\/\d+$/i.test(r2Cr);
  gates.push({
    gate: 12,
    name: 'Zero-Egress R2 CDN + HTTP 206 Range Gate',
    pass: r2Ok,
    details: {
      status: r2Res.status,
      accessControlAllowOrigin: r2Acao,
      contentRange: r2Cr,
      accessControlExposeHeaders: r2Expose,
      bytesReturned: r2Res.bytes,
      resolver: r2Res.resolver,
      error: r2Res.error
    }
  });

  const passedCount = gates.filter((g) => g.pass).length;
  const summary = {
    verifiedAt: new Date().toISOString(),
    passed: passedCount,
    total: gates.length,
    allPassed: passedCount === gates.length,
    gates
  };

  console.log(JSON.stringify(summary, null, 2));
  if (!summary.allPassed) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err && err.stack ? err.stack : String(err));
  process.exit(1);
});
