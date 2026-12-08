// SPDX-FileCopyrightText: Copyright (c) 2026 Nathan Chandler (Wishsmith AI)
// SPDX-License-Identifier: MIT OR Apache-2.0
(function () {
  'use strict';

  // Prevent duplicate search-engine indexing on Cloudflare Pages preview domains (*.pages.dev).
  if (typeof window !== 'undefined' && window.location && /\.pages\.dev$/i.test(window.location.hostname)) {
    var existing = document.querySelector('meta[name="robots"]');
    if (!existing) {
      var meta = document.createElement('meta');
      meta.setAttribute('name', 'robots');
      meta.setAttribute('content', 'noindex, nofollow');
      if (document.head) document.head.appendChild(meta);
    } else {
      existing.setAttribute('content', 'noindex, nofollow');
    }
  }

  // Update Cross-Origin Isolation & SharedArrayBuffer status badges.
  function updateIsolationBadges() {
    var isolated = Boolean(typeof window !== 'undefined' && window.crossOriginIsolated);
    var hasSab = typeof SharedArrayBuffer === 'function';
    var badges = document.querySelectorAll('[data-coi-badge]');
    for (var i = 0; i < badges.length; i++) {
      var el = badges[i];
      if (isolated && hasSab) {
        el.textContent = 'COI: Active · SharedArrayBuffer Ready';
        el.classList.add('mint');
      } else {
        el.textContent = 'COI: ' + (isolated ? 'Active' : 'Pending') + ' · SAB: ' + (hasSab ? 'Ready' : 'Blocked');
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', updateIsolationBadges);
  } else {
    updateIsolationBadges();
  }
})();
