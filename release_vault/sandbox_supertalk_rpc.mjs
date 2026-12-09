/* SPDX-License-Identifier: MIT OR Apache-2.0
 * Copyright (c) 2026 Wishsmith AI
 * Apple 4.7.2 Compliant Supertalk Host-Side MessageChannel RPC Sandbox:
 * - Strict CSP: connect-src 'none'
 * - <iframe sandbox="allow-scripts"> (no allow-same-origin, no allow-top-navigation)
 * - 2,000 ms Frame-Hang Watchdog with automatic isolation & teardown
 * - Zero window.Capacitor native-bridge exposure verifier
 */

export const SUPERTALK_SANDBOX_POLICY = Object.freeze({
  sandboxAttr: 'allow-scripts',
  csp: "default-src 'none'; script-src 'unsafe-inline' blob:; connect-src 'none'; img-src data: blob:; style-src 'unsafe-inline'",
  watchdogTimeoutMs: 2000,
  forbiddenGlobals: ['Capacitor', 'webkit', 'AndroidBridge', 'cordova', '__WISHSMITH_NATIVE__']
});

export function buildSandboxedIframeDescriptor(cartridgeId, packHash) {
  return {
    tag: 'iframe',
    id: `wsh-sandbox-${String(cartridgeId || 'cartridge').replace(/[^a-z0-9_-]/gi, '')}`,
    sandbox: SUPERTALK_SANDBOX_POLICY.sandboxAttr,
    referrerPolicy: 'no-referrer',
    allow: '',
    csp: SUPERTALK_SANDBOX_POLICY.csp,
    packHash: String(packHash || ''),
    capacitorExposed: false
  };
}

export function verifySandboxPolicy(descriptor, guestGlobalSnapshot = {}) {
  const issues = [];
  if (!descriptor || descriptor.sandbox !== 'allow-scripts') {
    issues.push('iframe sandbox MUST be strictly "allow-scripts" (no allow-same-origin)');
  }
  if (!descriptor || !String(descriptor.csp || '').includes("connect-src 'none'")) {
    issues.push("CSP MUST include connect-src 'none'");
  }
  for (const key of SUPERTALK_SANDBOX_POLICY.forbiddenGlobals) {
    if (Object.prototype.hasOwnProperty.call(guestGlobalSnapshot, key) && guestGlobalSnapshot[key] !== undefined) {
      issues.push(`Forbidden native bridge global exposed inside cartridge sandbox: window.${key}`);
    }
  }
  return {
    ok: issues.length === 0,
    capacitorExposed: Boolean(guestGlobalSnapshot.Capacitor !== undefined),
    issues
  };
}

export function createSupertalkHost(port, opts = {}) {
  const watchdogTimeoutMs = Number(opts.watchdogTimeoutMs ?? SUPERTALK_SANDBOX_POLICY.watchdogTimeoutMs);
  const onWatchdogTrip = typeof opts.onWatchdogTrip === 'function' ? opts.onWatchdogTrip : () => {};
  let nextId = 1;
  let terminated = false;
  const pending = new Map();
  const hostHandlers = new Map();

  const onMessage = async (ev) => {
    const msg = ev && ev.data ? ev.data : ev;
    if (!msg || typeof msg !== 'object') return;
    if (msg.t === 'res' && pending.has(msg.id)) {
      const entry = pending.get(msg.id);
      pending.delete(msg.id);
      clearTimeout(entry.timer);
      if (msg.err) entry.reject(new Error(msg.err));
      else entry.resolve(msg.res);
    } else if (msg.t === 'req') {
      const fn = hostHandlers.get(msg.m);
      if (!fn) {
        port.postMessage({ t: 'res', id: msg.id, err: `Denied host RPC method: ${msg.m}` });
        return;
      }
      try {
        const res = await fn(msg.p);
        port.postMessage({ t: 'res', id: msg.id, res });
      } catch (err) {
        port.postMessage({ t: 'res', id: msg.id, err: String(err && err.message || err) });
      }
    }
  };

  if (typeof port.addEventListener === 'function') {
    port.addEventListener('message', onMessage);
    if (typeof port.start === 'function') port.start();
  } else if (typeof port.on === 'function') {
    port.on('message', onMessage);
  } else {
    port.onmessage = onMessage;
  }

  function terminate(reason) {
    if (terminated) return;
    terminated = true;
    for (const entry of pending.values()) {
      clearTimeout(entry.timer);
      entry.reject(new Error(reason || 'Sandbox terminated'));
    }
    pending.clear();
    if (typeof port.close === 'function') port.close();
  }

  return {
    watchdogTimeoutMs,
    isTerminated: () => terminated,
    expose(method, fn) {
      hostHandlers.set(method, fn);
    },
    call(method, payload, overrideTimeoutMs) {
      if (terminated) return Promise.reject(new Error('Supertalk host already terminated'));
      const id = nextId++;
      const ms = Number(overrideTimeoutMs ?? watchdogTimeoutMs);
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          pending.delete(id);
          const err = new Error(`FRAME_HANG_WATCHDOG: guest unresponsive for ${ms}ms during ${method}`);
          onWatchdogTrip({ method, timeoutMs: ms, reason: err.message });
          terminate(err.message);
          reject(err);
        }, ms);
        pending.set(id, { resolve, reject, timer });
        port.postMessage({ t: 'req', id, m: method, p: payload });
      });
    },
    terminate
  };
}
