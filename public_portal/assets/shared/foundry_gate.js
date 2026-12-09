// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Client-side Stealth Console Foundry passcode unlock handler (strict CSP safe, zero inline scripts).

(function () {
  'use strict';

  function bindGateForm() {
    var form = document.getElementById('foundry-gate-form');
    var input = document.getElementById('foundry-passcode-input');
    var btn = document.getElementById('foundry-unlock-btn');
    var statusEl = document.getElementById('foundry-gate-status');
    if (!form || !input || !btn) return;

    function setStatus(msg, isOk) {
      if (!statusEl) return;
      statusEl.textContent = msg;
      statusEl.className = isOk ? 'gate-status ok' : 'gate-status';
    }

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var passcode = String(input.value || '').trim();
      if (!passcode) {
        setStatus('Enter a passcode first.', false);
        input.focus();
        return;
      }

      btn.disabled = true;
      setStatus('Verifying SHA-256 digest...', false);

      fetch('/foundry-lab/unlock', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcode }),
      })
        .then(function (resp) {
          return resp
            .json()
            .catch(function () {
              return { ok: false };
            })
            .then(function (data) {
              return { status: resp.status, data: data };
            });
        })
        .then(function (result) {
          if (result.status === 200 && result.data && result.data.ok === true) {
            setStatus('Unlocked. Loading Console Foundry...', true);
            window.location.reload();
          } else {
            btn.disabled = false;
            input.value = '';
            setStatus('Invalid passcode (HTTP ' + result.status + ').', false);
            input.focus();
          }
        })
        .catch(function () {
          btn.disabled = false;
          setStatus('Network error while contacting unlock gate.', false);
          input.focus();
        });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindGateForm);
  } else {
    bindGateForm();
  }
})();
