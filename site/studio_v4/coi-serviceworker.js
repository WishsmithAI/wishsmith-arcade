// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith Multimedia Commons)
// SPDX-License-Identifier: MIT OR Apache-2.0
 * Minimal Cross-Origin Isolation Service Worker for GitHub Pages static hosting.
 * Grants COOP (`same-origin`) + COEP (`credentialless`) headers for SharedArrayBuffer & WebGPU/WASM threads + CORS HF fetches.
 */
if (typeof window === 'undefined') {
  self.addEventListener('install', () => self.skipWaiting());
  self.addEventListener('activate', (ev) => ev.waitUntil(self.clients.claim()));
  self.addEventListener('fetch', (ev) => {
    const req = ev.request;
    if (req.cache === 'only-if-cached' && req.mode !== 'same-origin') return;
    ev.respondWith(
      fetch(req).then((resp) => {
        if (resp.status === 0) return resp;
        const headers = new Headers(resp.headers);
        headers.set('Cross-Origin-Embedder-Policy', 'credentialless');
        headers.set('Cross-Origin-Opener-Policy', 'same-origin');
        return new Response(resp.body, { status: resp.status, statusText: resp.statusText, headers });
      }).catch((err) => new Response(String(err), { status: 500 }))
    );
  });
} else {
  (() => {
    const n = navigator;
    if (!window.crossOriginIsolated && n.serviceWorker) {
      n.serviceWorker.register('./coi-serviceworker.js').then((reg) => {
        if (reg.active && !n.serviceWorker.controller) {
          window.location.reload();
        } else if (reg.installing) {
          reg.installing.addEventListener('statechange', (ev) => {
            if (ev.target.state === 'activated' && !n.serviceWorker.controller) {
              window.location.reload();
            }
          });
        }
      }).catch(() => {});
    }
  })();
}
