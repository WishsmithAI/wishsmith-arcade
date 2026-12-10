// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Zero-logging Cloudflare Worker serving 200 OK catalog index at https://packs.wishsmith.ai/.

const FALLBACK_HTML = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Wishsmith Packs CDN</title></head><body style="font-family:system-ui;background:#0b1020;color:#f4f6fb;padding:2rem"><h1>Wishsmith Signed Packs CDN</h1><p>Zero-egress clean-room asset mirror for <a style="color:#6ee7f9" href="https://wishsmith.ai/">wishsmith.ai</a>.</p><ul><li><a style="color:#f6c95d" href="/index.json">index.json</a></li><li><a style="color:#f6c95d" href="/packs_health.json">packs_health.json (WSH1 PQC)</a></li></ul></body></html>\n`;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/' || url.pathname === '/index.html') {
      const headers = new Headers({
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'public, max-age=300',
        'access-control-allow-origin': 'https://wishsmith.ai',
        'cross-origin-resource-policy': 'cross-origin'
      });
      if (env && env.PACKS_BUCKET) {
        const obj = await env.PACKS_BUCKET.get('index.html');
        if (obj && obj.body) {
          return new Response(obj.body, { status: 200, headers });
        }
      }
      return new Response(FALLBACK_HTML, { status: 200, headers });
    }
    return fetch(request);
  }
};
