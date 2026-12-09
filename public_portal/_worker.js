// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith AI)
// SPDX-License-Identifier: MIT OR Apache-2.0
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const host = url.hostname.toLowerCase();
    if (host === 'www.wishsmith.ai') {
      return new Response(null, {
        status: 301,
        headers: {
          Location: `https://wishsmith.ai${url.pathname}${url.search}`,
          'Strict-Transport-Security': 'max-age=31536000; includeSubDomains'
        }
      });
    }
    const resp = await env.ASSETS.fetch(request);
    const contentType = (resp.headers.get('content-type') || '').toLowerCase();
    const isHtml = contentType.includes('text/html');
    const isPagesDev = host.endsWith('.pages.dev');
    if (isHtml || isPagesDev) {
      const headers = new Headers(resp.headers);
      if (isHtml) {
        headers.set('Cache-Control', 'public, max-age=0, must-revalidate, no-transform');
      }
      if (isPagesDev) {
        headers.set('X-Robots-Tag', 'noindex, nofollow');
      }
      return new Response(resp.body, { status: resp.status, statusText: resp.statusText, headers });
    }
    return resp;
  }
};
