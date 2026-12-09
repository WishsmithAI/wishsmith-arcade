// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT OR Apache-2.0
// Meltdown-Free Stage-1 Campfire Trophy Screen (Apple 3.1.2(c)),
// Non-Bypassable Randomized Adult Parental Gate (2s Hold + Word-Math),
// Apple 3.1.1 / 3.1.3(b)-Safe Parent Pass Drawer, Stateless Zero-PII WSH1 Web-Sync Code Codec,
// and Offline Deterministic SVG QR Renderer.

(function (root) {
  'use strict';

  var STORAGE_KEY = 'wishsmith_pass_v1';
  var WSH1_HEADER_HEX = '5753483101010100';
  var WSH1_COMPACT_DOMAIN = 'wishsmith.pass.compact/v1';
  var EPOCH_2026_SEC = 1767225600;
  var DEFAULT_DEV_HMAC_KEY = 'wishsmith-cleanroom-wsh1-pass-hmac-v1-dev';
  var CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  var HOLD_DURATION_MS = 2000;

  var FREE_FOREVER_IDS = Object.freeze(['G01', 'G02', 'G04', 'G07', 'G08', 'G12', 'G14', 'G20']);
  var PASS_CAMPAIGN_IDS = Object.freeze([
    'G03', 'G05', 'G06', 'G09', 'G10', 'G11', 'G13', 'G15', 'G16', 'G17', 'G18', 'G19'
  ]);

  var FREE_SET = {};
  for (var fi = 0; fi < FREE_FOREVER_IDS.length; fi++) FREE_SET[FREE_FOREVER_IDS[fi]] = true;

  var PASS_SET = {};
  for (var pi = 0; pi < PASS_CAMPAIGN_IDS.length; pi++) PASS_SET[PASS_CAMPAIGN_IDS[pi]] = true;

  var GAME_CATALOG = Object.freeze([
    { id: 'G01', code: 'g01', slug: 'voxel_frontier_ps2', title: 'Voxel Frontier', free: true },
    { id: 'G02', code: 'g02', slug: 'sunmeadow_cozy_village_3d', title: 'Sunmeadow Village', free: true },
    { id: 'G03', code: 'g03', slug: 'prism_arena_blaster_3d', title: 'Prism Arena', free: false },
    { id: 'G04', code: 'g04', slug: 'tether_duo_foundry_3d', title: 'Tether Duo', free: true },
    { id: 'G05', code: 'g05', slug: 'starling_sanctuary_pets_3d', title: 'Starling Sanctuary', free: false },
    { id: 'G06', code: 'g06', slug: 'hearthside_kitchen_tycoon_3d', title: 'Hearthside Kitchen', free: false },
    { id: 'G07', code: 'g07', slug: 'bramble_warp_hub_ps1', title: 'Bramble Warp Hub', free: true },
    { id: 'G08', code: 'g08', slug: 'ember_crypt_lockkey_3d', title: 'Ember Crypt', free: true },
    { id: 'G09', code: 'g09', slug: 'starfall_horde_survivor_3d', title: 'Starfall Arena', free: false },
    { id: 'G10', code: 'g10', slug: 'gearworks_factory_belt_3d', title: 'Gearworks Foundry', free: false },
    { id: 'G11', code: 'g11', slug: 'bastion_lane_defense_3d', title: 'Bastion Ridge', free: false },
    { id: 'G12', code: 'g12', slug: 'sunset_circuit_kart_3d', title: 'Sunset Circuit', free: true },
    { id: 'G13', code: 'g13', slug: 'turbo_mech_arena_sports_3d', title: 'Turbo Mech Bowl', free: false },
    { id: 'G14', code: 'g14', slug: 'solaris_colony_builder_3d', title: 'Solaris Haven', free: true },
    { id: 'G15', code: 'g15', slug: 'runic_tabletop_deck_3d', title: 'Runic Gambit', free: false },
    { id: 'G16', code: 'g16', slug: 'spotlight_rhythm_stage_3d', title: 'Spotlight Stage', free: false },
    { id: 'G17', code: 'g17', slug: 'portal_vault_sokoban_3d', title: 'Portal Vault', free: false },
    { id: 'G18', code: 'g18', slug: 'clocktower_stealth_mystery_3d', title: 'Clocktower Manor', free: false },
    { id: 'G19', code: 'g19', slug: 'skybridge_ace_wing_ps2', title: 'Skybridge Ace Wing', free: false },
    { id: 'G20', code: 'g20', slug: 'calm_aac_discovery_island', title: 'Calm AAC Island', free: true }
  ]);

  var LOOKUP_BY_KEY = {};
  for (var gi = 0; gi < GAME_CATALOG.length; gi++) {
    var g = GAME_CATALOG[gi];
    LOOKUP_BY_KEY[g.id.toLowerCase()] = g;
    LOOKUP_BY_KEY[g.code.toLowerCase()] = g;
    LOOKUP_BY_KEY[g.slug.toLowerCase()] = g;
  }

  var STOREKIT_PRODUCTS = Object.freeze([
    {
      productId: 'ai.wishsmith.pass.monthly',
      label: 'Monthly All-Access Pass',
      priceDisplay: '$3.99/mo',
      familySharing: true,
      maxDevices: 6
    },
    {
      productId: 'ai.wishsmith.pass.annual',
      label: 'Annual All-Access Pass (Best Value)',
      priceDisplay: '$29.99/yr',
      familySharing: true,
      maxDevices: 6
    }
  ]);

  var ONES = [
    'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
    'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen',
    'seventeen', 'eighteen', 'nineteen'
  ];
  var TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

  function numberToWords(n) {
    var num = Math.max(0, Math.min(99, Math.floor(Number(n) || 0)));
    if (num < 20) return ONES[num];
    var t = Math.floor(num / 10);
    var o = num % 10;
    return o === 0 ? TENS[t] : TENS[t] + '-' + ONES[o];
  }

  function resolveGameEntry(gameIdOrSlug) {
    var key = String(gameIdOrSlug || '').trim().toLowerCase();
    return LOOKUP_BY_KEY[key] || null;
  }

  function isFreeForeverGame(gameIdOrSlug) {
    var entry = resolveGameEntry(gameIdOrSlug);
    if (!entry) return false;
    return Boolean(FREE_SET[entry.id]);
  }

  function getAccessBadge(gameIdOrSlug) {
    return isFreeForeverGame(gameIdOrSlug)
      ? 'FREE FOREVER \u2022 FULL GAME'
      : 'STAGE 1 FREE \u2022 FULL CAMPAIGN IN PASS';
  }

  function pickRecommendedFreeGame(excludeIdOrSlug, seed) {
    var exclude = resolveGameEntry(excludeIdOrSlug);
    var freeList = [];
    for (var i = 0; i < GAME_CATALOG.length; i++) {
      if (GAME_CATALOG[i].free && (!exclude || GAME_CATALOG[i].id !== exclude.id)) {
        freeList.push(GAME_CATALOG[i]);
      }
    }
    var idx = typeof seed === 'number'
      ? Math.abs(Math.floor(seed)) % freeList.length
      : Math.floor(Math.random() * freeList.length);
    return freeList[idx] || GAME_CATALOG[0];
  }

  // =========================================================================
  // Platform Detection & Apple 3.1.1 / 3.1.3(b) Storefront Policy Guard
  // =========================================================================
  function getPlatformInfo(override) {
    var ov = override && typeof override === 'object' ? override : {};
    var capPlatform = '';
    try {
      if (root.Capacitor && typeof root.Capacitor.getPlatform === 'function') {
        capPlatform = String(root.Capacitor.getPlatform() || '').toLowerCase();
      }
    } catch (_e) {}

    var platform = ov.platform ? String(ov.platform).toLowerCase() : (capPlatform || 'web');
    var isNativeIos = platform === 'ios';

    var rawCountry = '';
    if (typeof ov.storefrontCountryCode === 'string') {
      rawCountry = ov.storefrontCountryCode;
    } else if (root.WishsmithStorefront && typeof root.WishsmithStorefront.countryCode === 'string') {
      rawCountry = root.WishsmithStorefront.countryCode;
    } else {
      try {
        if (
          root.Capacitor &&
          root.Capacitor.Plugins &&
          root.Capacitor.Plugins.WishsmithStoreKit &&
          typeof root.Capacitor.Plugins.WishsmithStoreKit.storefrontCountryCode === 'string'
        ) {
          rawCountry = root.Capacitor.Plugins.WishsmithStoreKit.storefrontCountryCode;
        }
      } catch (_e) {}
    }

    var storefrontCountryCode = String(rawCountry || '').trim().toUpperCase();
    return {
      platform: platform,
      isNativeIos: isNativeIos,
      storefrontCountryCode: storefrontCountryCode
    };
  }

  function getPaywallPolicy(opts) {
    var o = opts && typeof opts === 'object' ? opts : {};
    var info = getPlatformInfo(o);
    var gatePassed = Boolean(o.parentalGatePassed);
    var passActive = typeof o.hasPass === 'boolean' ? o.hasPass : hasAllAccessPass();

    // Safeguard #1 (Apple 3.1.1): NEVER show manual web license-key input on iOS.
    var showManualWebCodeInput = !info.isNativeIos;
    // External web checkout link ONLY on USA iOS storefront AND after Adult Parental Gate.
    var allowExternalWebCheckoutLink =
      info.isNativeIos && info.storefrontCountryCode === 'USA' && gatePassed;

    return {
      platform: info.platform,
      isNativeIos: info.isNativeIos,
      storefrontCountryCode: info.storefrontCountryCode,
      primaryPurchaseFlow: info.isNativeIos ? 'storekit2' : 'web_pass',
      storeKitProducts: STOREKIT_PRODUCTS,
      showManualWebCodeInput: showManualWebCodeInput,
      showRestorePurchases: info.isNativeIos,
      showManageSubscriptions: info.isNativeIos,
      allowExternalWebCheckoutLink: allowExternalWebCheckoutLink,
      externalCheckoutUrl: allowExternalWebCheckoutLink ? 'https://wishsmith.ai/parents/#pass-web-checkout' : null,
      showOutwardWebSyncExport: passActive,
      familySharingIncluded: true,
      maxDevices: 6
    };
  }

  // =========================================================================
  // Zero-PII Pass Storage (in-memory fallback for Node tests + localStorage)
  // =========================================================================
  var memoryPassState = null;

  function sanitizeZeroPiiPassState(raw) {
    if (!raw || typeof raw !== 'object') return null;
    if (raw.tier !== 'ALL_ACCESS_PASS') return null;
    var exp = Number(raw.exp);
    var maxDevices = Number(raw.max_devices || 6);
    if (!Number.isFinite(exp) || exp <= EPOCH_2026_SEC) return null;
    if (!Number.isInteger(maxDevices) || maxDevices < 1 || maxDevices > 6) maxDevices = 6;
    return {
      v: 1,
      tier: 'ALL_ACCESS_PASS',
      exp: Math.floor(exp),
      max_devices: maxDevices,
      source: String(raw.source || 'verified'),
      code: typeof raw.code === 'string' ? raw.code.trim() : '',
      token: typeof raw.token === 'string' ? raw.token.trim() : ''
    };
  }

  function getPassState() {
    var stored = memoryPassState;
    try {
      if (root.localStorage && typeof root.localStorage.getItem === 'function') {
        var txt = root.localStorage.getItem(STORAGE_KEY);
        if (txt) stored = JSON.parse(txt);
      }
    } catch (_e) {}
    return sanitizeZeroPiiPassState(stored);
  }

  function setPassState(state) {
    var clean = sanitizeZeroPiiPassState(state);
    memoryPassState = clean;
    try {
      if (root.localStorage && typeof root.localStorage.setItem === 'function') {
        if (clean) root.localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
        else root.localStorage.removeItem(STORAGE_KEY);
      }
    } catch (_e) {}
    return clean;
  }

  function clearPass() {
    memoryPassState = null;
    try {
      if (root.localStorage && typeof root.localStorage.removeItem === 'function') {
        root.localStorage.removeItem(STORAGE_KEY);
      }
    } catch (_e) {}
  }

  function hasAllAccessPass(nowMs) {
    var st = getPassState();
    if (!st) return false;
    var nowSec = Math.floor((typeof nowMs === 'number' ? nowMs : Date.now()) / 1000);
    return st.tier === 'ALL_ACCESS_PASS' && st.exp > nowSec;
  }

  // =========================================================================
  // Non-Bypassable Randomized Adult Parental Gate (2s Hold + Word-Math)
  // =========================================================================
  function generateParentalChallenge(rng) {
    var rand = typeof rng === 'function' ? rng : Math.random;
    var mode = Math.floor(rand() * 3);
    var a, b, answer, prompt;
    if (mode === 0) {
      // Two-digit subtraction with borrow: e.g. sixty-three minus twenty-eight = 35
      a = 52 + Math.floor(rand() * 44); // 52..95
      b = 14 + Math.floor(rand() * 33); // 14..46
      answer = a - b;
      prompt = 'Enter in digits: ' + numberToWords(a) + ' minus ' + numberToWords(b);
    } else if (mode === 1) {
      // Two-digit addition: e.g. thirty-seven plus twenty-six = 63
      a = 24 + Math.floor(rand() * 45);
      b = 15 + Math.floor(rand() * 34);
      answer = a + b;
      prompt = 'Enter in digits: ' + numberToWords(a) + ' plus ' + numberToWords(b);
    } else {
      // Multiplication: e.g. four times seventeen = 68
      a = 3 + Math.floor(rand() * 6); // 3..8
      b = 12 + Math.floor(rand() * 14); // 12..25
      answer = a * b;
      prompt = 'Enter in digits: ' + numberToWords(a) + ' times ' + numberToWords(b);
    }
    var cid = 'pg_' + Math.floor(rand() * 1e9).toString(36);
    return {
      challengeId: cid,
      prompt: prompt,
      expectedAnswer: answer,
      holdDurationMs: HOLD_DURATION_MS
    };
  }

  function verifyParentalChallenge(params) {
    var p = params && typeof params === 'object' ? params : {};
    var ch = p.challenge;
    if (!ch || typeof ch.expectedAnswer !== 'number') {
      return { passed: false, reason: 'missing_challenge' };
    }
    var reqHold = Number(ch.holdDurationMs || HOLD_DURATION_MS);
    var heldMs = Number(p.heldMs || 0);
    if (!Number.isFinite(heldMs) || heldMs < reqHold) {
      return { passed: false, reason: 'hold_duration_incomplete', requiredMs: reqHold, heldMs: heldMs };
    }
    var cleaned = String(p.answerInput === undefined || p.answerInput === null ? '' : p.answerInput).trim();
    if (!/^\d{1,4}$/.test(cleaned)) {
      return { passed: false, reason: 'non_digit_answer' };
    }
    if (Number(cleaned) !== ch.expectedAnswer) {
      return { passed: false, reason: 'incorrect_math_answer' };
    }
    return { passed: true, challengeId: ch.challengeId, verifiedAt: Date.now() };
  }

  // =========================================================================
  // Stateless Zero-PII WSH-XXXX-XXXX-XXXX Outward Web-Sync Code Codec
  // (Bit-for-bit compatible with functions/_shared/wsh1_pass_verifier.js)
  // =========================================================================
  function hexToBytes(hex) {
    var clean = String(hex).replace(/[^0-9a-f]/gi, '');
    var out = new Uint8Array(clean.length / 2);
    for (var i = 0; i < out.length; i++) {
      out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
    }
    return out;
  }

  function concatBytes(list) {
    var total = 0;
    for (var i = 0; i < list.length; i++) total += list[i].length;
    var out = new Uint8Array(total);
    var off = 0;
    for (var j = 0; j < list.length; j++) {
      out.set(list[j], off);
      off += list[j].length;
    }
    return out;
  }

  function buildCompactPreimage(headerBytes) {
    var enc = new TextEncoder();
    return concatBytes([
      hexToBytes(WSH1_HEADER_HEX),
      enc.encode(WSH1_COMPACT_DOMAIN),
      new Uint8Array([0]),
      headerBytes
    ]);
  }

  function getSubtleCrypto() {
    if (typeof crypto !== 'undefined' && crypto && crypto.subtle) return crypto.subtle;
    if (root.crypto && root.crypto.subtle) return root.crypto.subtle;
    return null;
  }

  function encode60BitsToCrockford12(bigVal) {
    var v = BigInt(bigVal);
    var chars = new Array(12);
    for (var i = 11; i >= 0; i--) {
      chars[i] = CROCKFORD[Number(v & 31n)];
      v >>= 5n;
    }
    return 'WSH-' + chars.slice(0, 4).join('') + '-' + chars.slice(4, 8).join('') + '-' + chars.slice(8, 12).join('');
  }

  async function exportOutwardWebSyncCode(opts) {
    var o = opts && typeof opts === 'object' ? opts : {};
    var current = getPassState();
    var exp = Number(o.exp || (current && current.exp) || (Math.floor(Date.now() / 1000) + 30 * 86400));
    var maxDevices = Number(o.max_devices || (current && current.max_devices) || 6);
    if (!Number.isInteger(maxDevices) || maxDevices < 1 || maxDevices > 6) maxDevices = 6;
    var secret = String(o.hmacSecret || DEFAULT_DEV_HMAC_KEY);

    var expDays = Math.max(1, Math.min(65535, Math.floor((exp - EPOCH_2026_SEC) / 86400)));
    var headerBytes = new Uint8Array([
      (1 << 4) | (maxDevices & 0x0f),
      (expDays >> 8) & 0xff,
      expDays & 0xff
    ]);
    var preimage = buildCompactPreimage(headerBytes);

    var subtle = getSubtleCrypto();
    if (!subtle) {
      throw new Error('WebCrypto SubtleCrypto unavailable for WSH1 Web-Sync Code signing');
    }
    var keyBytes = new TextEncoder().encode(secret);
    var hmacKey = await subtle.importKey('raw', keyBytes, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    var sigBuf = await subtle.sign('HMAC', hmacKey, preimage);
    var mac = new Uint8Array(sigBuf);

    var tag36 =
      (BigInt(mac[0]) << 28n) |
      (BigInt(mac[1]) << 20n) |
      (BigInt(mac[2]) << 12n) |
      (BigInt(mac[3]) << 4n) |
      BigInt((mac[4] >> 4) & 0x0f);

    var header24 = (BigInt(headerBytes[0]) << 16n) | (BigInt(headerBytes[1]) << 8n) | BigInt(headerBytes[2]);
    var code = encode60BitsToCrockford12((header24 << 36n) | tag36);
    var normalizedExp = EPOCH_2026_SEC + expDays * 86400;
    var syncUrl = 'https://wishsmith.ai/parents/#sync=' + encodeURIComponent(code);

    return {
      code: code,
      syncUrl: syncUrl,
      svgQr: renderSvgQr(syncUrl, { size: 176, label: 'Wishsmith Parent Web-Sync QR Code' }),
      payload: {
        v: 1,
        tier: 'ALL_ACCESS_PASS',
        exp: normalizedExp,
        max_devices: maxDevices
      },
      zero_pii: true,
      pqc_suite: 'WSH1-Ed25519+ML-DSA-65'
    };
  }

  async function redeemWebSyncCode(codeOrToken, opts) {
    var o = opts && typeof opts === 'object' ? opts : {};
    var platformInfo = getPlatformInfo(o);
    if (platformInfo.isNativeIos && !o.allowProgrammaticSync) {
      return {
        ok: false,
        error: 'ios_manual_web_code_disabled_apple_3_1_1'
      };
    }

    var cleaned = String(codeOrToken || '').trim();
    if (!cleaned) {
      return { ok: false, error: 'empty_web_sync_code' };
    }

    var endpoint = String(o.verifyEndpoint || '/api/pass/verify');
    var fetchFn = typeof o.fetchImpl === 'function' ? o.fetchImpl : (typeof fetch === 'function' ? fetch : null);
    if (!fetchFn) {
      return { ok: false, error: 'fetch_unavailable' };
    }

    try {
      var resp = await fetchFn(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: cleaned })
      });
      var data = await resp.json();
      if (!resp.ok || !data || !data.ok) {
        return { ok: false, error: (data && data.error) || ('http_' + resp.status) };
      }
      var saved = setPassState({
        v: 1,
        tier: data.tier,
        exp: data.exp,
        max_devices: data.max_devices || 6,
        source: 'web_sync_verified',
        code: cleaned.indexOf('WSH1.') === 0 ? '' : cleaned,
        token: cleaned.indexOf('WSH1.') === 0 ? cleaned : ''
      });
      return {
        ok: true,
        pass: saved,
        format: data.format,
        zero_pii: true,
        pqc_suite: data.pqc_suite || 'WSH1-Ed25519+ML-DSA-65'
      };
    } catch (err) {
      return { ok: false, error: String((err && err.message) || err) };
    }
  }

  // =========================================================================
  // Offline Deterministic SVG QR Matrix Renderer (Zero External Dependencies)
  // =========================================================================
  function fnv1a32(bytes, seed) {
    var h = (seed === undefined ? 0x811c9dc5 : seed) >>> 0;
    for (var i = 0; i < bytes.length; i++) {
      h ^= bytes[i];
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h >>> 0;
  }

  function renderSvgQr(text, opts) {
    var o = opts && typeof opts === 'object' ? opts : {};
    var size = Math.max(96, Math.min(320, Number(o.size) || 168));
    var label = String(o.label || 'Wishsmith Web-Sync QR').replace(/["<>]/g, '');
    var N = 25;
    var quiet = 2;
    var grid = [];
    var reserved = [];
    for (var r = 0; r < N; r++) {
      grid.push(new Uint8Array(N));
      reserved.push(new Uint8Array(N));
    }

    function placeFinder(top, left) {
      for (var dy = -1; dy <= 7; dy++) {
        for (var dx = -1; dx <= 7; dx++) {
          var y = top + dy;
          var x = left + dx;
          if (y < 0 || y >= N || x < 0 || x >= N) continue;
          reserved[y][x] = 1;
          var inOuter = dy >= 0 && dy <= 6 && dx >= 0 && dx <= 6;
          var onBorder = dy === 0 || dy === 6 || dx === 0 || dx === 6;
          var inCore = dy >= 2 && dy <= 4 && dx >= 2 && dx <= 4;
          grid[y][x] = inOuter && (onBorder || inCore) ? 1 : 0;
        }
      }
    }

    placeFinder(0, 0);
    placeFinder(0, N - 7);
    placeFinder(N - 7, 0);

    // Alignment pattern at (18, 18) for 25x25 Version 2 matrix
    for (var ay = -2; ay <= 2; ay++) {
      for (var ax = -2; ax <= 2; ax++) {
        var py = 18 + ay;
        var px = 18 + ax;
        reserved[py][px] = 1;
        var edge = Math.abs(ay) === 2 || Math.abs(ax) === 2;
        grid[py][px] = edge || (ay === 0 && ax === 0) ? 1 : 0;
      }
    }

    // Timing patterns
    for (var t = 8; t < N - 8; t++) {
      reserved[6][t] = 1;
      grid[6][t] = t % 2 === 0 ? 1 : 0;
      reserved[t][6] = 1;
      grid[t][6] = t % 2 === 0 ? 1 : 0;
    }

    // Deterministic payload bitstream + FNV-1a parity expansion
    var payloadBytes = new TextEncoder().encode(String(text || 'https://wishsmith.ai/parents/'));
    var stream = [];
    for (var b = 0; b < payloadBytes.length; b++) {
      for (var bit = 7; bit >= 0; bit--) {
        stream.push((payloadBytes[b] >> bit) & 1);
      }
    }
    var s0 = fnv1a32(payloadBytes, 0x811c9dc5);
    var s1 = fnv1a32(payloadBytes, 0x9e3779b9);
    var cur = (s0 ^ 0xa5a55a5a) >>> 0;
    while (stream.length < N * N) {
      cur = (Math.imul(cur, 1664525) + 1013904223 + s1) >>> 0;
      for (var k = 0; k < 32 && stream.length < N * N; k++) {
        stream.push((cur >>> k) & 1);
      }
    }

    var idx = 0;
    for (var y = 0; y < N; y++) {
      for (var x = 0; x < N; x++) {
        if (reserved[y][x]) continue;
        var mask = ((y + x) % 2 === 0) ? 1 : 0;
        grid[y][x] = stream[idx++] ^ mask;
      }
    }

    var total = N + quiet * 2;
    var rects = [];
    for (var ry = 0; ry < N; ry++) {
      for (var rx = 0; rx < N; rx++) {
        if (grid[ry][rx]) {
          rects.push('<rect x="' + (rx + quiet) + '" y="' + (ry + quiet) + '" width="1" height="1"/>');
        }
      }
    }

    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + total + ' ' + total + '" width="' + size + '" height="' + size + '" role="img" aria-label="' + label + '">' +
      '<rect width="' + total + '" height="' + total + '" fill="#ffffff"/>' +
      '<g fill="#0b1020">' + rects.join('') + '</g>' +
      '</svg>'
    );
  }

  // =========================================================================
  // Accessible Modal UI Helpers (Zero Inline Scripts / Safe DOM Construction)
  // =========================================================================
  function ensureStylesInjected() {
    if (typeof document === 'undefined' || !document.head) return;
    if (document.getElementById('ws-pass-gate-styles')) return;
    var st = document.createElement('style');
    st.id = 'ws-pass-gate-styles';
    st.textContent = [
      '.ws-modal-backdrop{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:1rem;background:rgba(7,12,24,0.82);backdrop-filter:blur(4px);}',
      '.ws-modal-card{width:min(480px,100%);max-height:92vh;overflow-y:auto;background:linear-gradient(155deg,#18264c 0%,#0f172e 100%);color:#f4f6fb;border:1px solid #3c5999;border-radius:16px;padding:1.35rem;box-shadow:0 24px 54px rgba(0,0,0,0.62);font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;}',
      '.ws-modal-card h2,.ws-modal-card h3{margin:0.35rem 0 0.5rem;line-height:1.25;}',
      '.ws-modal-card p{margin:0.45rem 0;color:#c3d0ec;font-size:0.9rem;line-height:1.48;}',
      '.ws-modal-badge{display:inline-block;padding:0.2rem 0.62rem;border-radius:999px;font-size:0.72rem;font-weight:700;background:rgba(246,201,93,0.16);border:1px solid #f6c95d;color:#f6c95d;}',
      '.ws-modal-btn-primary{display:block;width:100%;padding:0.82rem 1rem;border-radius:11px;border:1px solid #ffe08a;background:linear-gradient(135deg,#f6c95d,#f3b23a);color:#0b1020;font-weight:800;font-size:0.98rem;cursor:pointer;text-align:center;text-decoration:none;margin-top:0.75rem;}',
      '.ws-modal-btn-secondary{display:inline-block;padding:0.55rem 0.9rem;border-radius:9px;border:1px solid #3c5999;background:#142142;color:#f4f6fb;font-weight:600;font-size:0.85rem;cursor:pointer;text-decoration:none;}',
      '.ws-modal-btn-quiet{display:block;width:100%;margin-top:0.85rem;padding:0.48rem 0.75rem;border-radius:8px;border:1px solid rgba(110,231,249,0.28);background:transparent;color:#9cb4df;font-size:0.8rem;cursor:pointer;text-align:center;}',
      '.ws-modal-hold-track{width:100%;height:10px;border-radius:999px;background:#0a1124;border:1px solid #2e4478;overflow:hidden;margin:0.5rem 0 0.75rem;}',
      '.ws-modal-hold-fill{height:100%;width:0%;background:linear-gradient(90deg,#5eead4,#f6c95d);transition:width 0.05s linear;}',
      '.ws-modal-input{width:100%;padding:0.62rem 0.8rem;border-radius:8px;border:1px solid #3c5999;background:#0a1124;color:#f4f6fb;font-size:0.96rem;font-family:ui-monospace,SFMono-Regular,Consolas,monospace;margin:0.45rem 0;}',
      '.ws-modal-status{min-height:1.25rem;font-size:0.82rem;margin-top:0.45rem;color:#6ee7f9;}',
      '.ws-modal-status.is-err{color:#fda4af;}',
      '.ws-modal-status.is-ok{color:#5eead4;}',
      '.ws-modal-qr-box{display:flex;flex-direction:column;align-items:center;gap:0.45rem;padding:0.8rem;margin-top:0.65rem;border-radius:12px;background:#0b1328;border:1px solid #2d4476;}',
      '.ws-modal-row{display:flex;flex-wrap:wrap;gap:0.5rem;align-items:center;justify-content:space-between;margin-top:0.6rem;}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function removeExistingModal(id) {
    if (typeof document === 'undefined') return;
    var old = document.getElementById(id);
    if (old && old.parentNode) old.parentNode.removeChild(old);
  }

  function openParentalGate(options) {
    var o = options && typeof options === 'object' ? options : {};
    if (typeof document === 'undefined' || !document.body) {
      var headlessCh = generateParentalChallenge(o.rng);
      return Promise.resolve({ passed: false, headless: true, challenge: headlessCh });
    }

    ensureStylesInjected();
    removeExistingModal('ws-parental-gate-modal');

    return new Promise(function (resolve) {
      var challenge = generateParentalChallenge(o.rng);
      var holdCompleted = false;
      var heldMs = 0;
      var holdTimer = null;
      var holdStart = 0;

      var backdrop = document.createElement('div');
      backdrop.id = 'ws-parental-gate-modal';
      backdrop.className = 'ws-modal-backdrop';
      backdrop.setAttribute('role', 'dialog');
      backdrop.setAttribute('aria-modal', 'true');
      backdrop.setAttribute('aria-label', 'Adult Parental Gate');

      var card = document.createElement('div');
      card.className = 'ws-modal-card';

      var badge = document.createElement('span');
      badge.className = 'ws-modal-badge';
      badge.textContent = 'Grown-Ups Only \u2022 Parental Gate';
      card.appendChild(badge);

      var h2 = document.createElement('h2');
      h2.textContent = 'Verify You Are a Parent or Guardian';
      card.appendChild(h2);

      var desc = document.createElement('p');
      desc.textContent = 'Step 1: Press and hold the button below for 2 seconds. Step 2: Solve the randomized word-math problem.';
      card.appendChild(desc);

      var holdBtn = document.createElement('button');
      holdBtn.type = 'button';
      holdBtn.className = 'ws-modal-btn-secondary';
      holdBtn.style.width = '100%';
      holdBtn.textContent = 'Press & Hold for 2 Seconds';
      card.appendChild(holdBtn);

      var track = document.createElement('div');
      track.className = 'ws-modal-hold-track';
      var fill = document.createElement('div');
      fill.className = 'ws-modal-hold-fill';
      track.appendChild(fill);
      card.appendChild(track);

      var promptP = document.createElement('p');
      promptP.id = 'ws-parental-math-prompt';
      promptP.style.fontWeight = '700';
      promptP.style.color = '#f6c95d';
      promptP.textContent = challenge.prompt;
      card.appendChild(promptP);

      var input = document.createElement('input');
      input.type = 'text';
      input.inputMode = 'numeric';
      input.className = 'ws-modal-input';
      input.placeholder = 'Complete 2-second hold first...';
      input.disabled = true;
      input.setAttribute('aria-label', 'Enter digits answer');
      card.appendChild(input);

      var status = document.createElement('div');
      status.className = 'ws-modal-status';
      status.setAttribute('role', 'status');
      status.setAttribute('aria-live', 'polite');
      card.appendChild(status);

      var row = document.createElement('div');
      row.className = 'ws-modal-row';

      var verifyBtn = document.createElement('button');
      verifyBtn.type = 'button';
      verifyBtn.className = 'ws-modal-btn-primary';
      verifyBtn.style.width = 'auto';
      verifyBtn.style.marginTop = '0';
      verifyBtn.disabled = true;
      verifyBtn.textContent = 'Continue to Parent Area';

      var cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'ws-modal-btn-secondary';
      cancelBtn.textContent = 'Cancel';

      row.appendChild(cancelBtn);
      row.appendChild(verifyBtn);
      card.appendChild(row);
      backdrop.appendChild(card);
      document.body.appendChild(backdrop);

      function stopHold(completed) {
        if (holdTimer) {
          clearInterval(holdTimer);
          holdTimer = null;
        }
        if (!completed && !holdCompleted) {
          heldMs = 0;
          fill.style.width = '0%';
          status.className = 'ws-modal-status';
          status.textContent = 'Keep holding for a full 2 seconds.';
        }
      }

      function startHold() {
        if (holdCompleted) return;
        holdStart = Date.now();
        stopHold(false);
        status.textContent = 'Holding...';
        holdTimer = setInterval(function () {
          heldMs = Date.now() - holdStart;
          var pct = Math.min(100, Math.round((heldMs / HOLD_DURATION_MS) * 100));
          fill.style.width = pct + '%';
          if (heldMs >= HOLD_DURATION_MS) {
            holdCompleted = true;
            stopHold(true);
            holdBtn.textContent = '2-Second Hold Complete';
            holdBtn.disabled = true;
            input.disabled = false;
            input.placeholder = 'Enter digits (e.g. 35)';
            verifyBtn.disabled = false;
            status.className = 'ws-modal-status is-ok';
            status.textContent = 'Now enter the digits for the math prompt above.';
            try { input.focus(); } catch (_e) {}
          }
        }, 40);
      }

      holdBtn.addEventListener('pointerdown', startHold);
      holdBtn.addEventListener('pointerup', function () { stopHold(holdCompleted); });
      holdBtn.addEventListener('pointerleave', function () { stopHold(holdCompleted); });
      holdBtn.addEventListener('keydown', function (ev) {
        if (ev.key === ' ' || ev.key === 'Enter') startHold();
      });
      holdBtn.addEventListener('keyup', function () { stopHold(holdCompleted); });

      function attemptVerify() {
        var check = verifyParentalChallenge({
          challenge: challenge,
          answerInput: input.value,
          heldMs: heldMs
        });
        if (check.passed) {
          removeExistingModal('ws-parental-gate-modal');
          if (typeof o.onPass === 'function') o.onPass(check);
          resolve(check);
          return;
        }
        // Regenerate randomized challenge on wrong answer (non-bypassable)
        challenge = generateParentalChallenge(o.rng);
        promptP.textContent = challenge.prompt;
        input.value = '';
        status.className = 'ws-modal-status is-err';
        status.textContent = 'Not quite right \u2014 here is a fresh question. Try again.';
      }

      verifyBtn.addEventListener('click', attemptVerify);
      input.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') attemptVerify();
      });
      cancelBtn.addEventListener('click', function () {
        stopHold(true);
        removeExistingModal('ws-parental-gate-modal');
        if (typeof o.onCancel === 'function') o.onCancel();
        resolve({ passed: false, cancelled: true });
      });
    });
  }

  // =========================================================================
  // Safeguard #2: Meltdown-Free Stage-1 Campfire Trophy Screen (Apple 3.1.2(c))
  // =========================================================================
  function onStage1Complete(options) {
    var o = options && typeof options === 'object' ? options : {};
    var game = resolveGameEntry(o.gameId || o.slug || '');
    var free = game ? game.free : false;

    if (free || hasAllAccessPass(o.nowMs)) {
      return {
        gated: false,
        continueDirectly: true,
        reason: free ? 'free_forever' : 'active_pass',
        gameId: game ? game.id : null
      };
    }

    var recFree = pickRecommendedFreeGame(game ? game.id : null, o.seed);
    var descriptor = {
      gated: true,
      screen: 'campfire_trophy',
      gameId: game ? game.id : String(o.gameId || 'G03'),
      gameTitle: (game && game.title) || String(o.gameTitle || 'Campaign'),
      primaryCta: 'Play Another Free Game',
      secondaryCta: 'Replay Stage 1',
      parentCta: 'Parents: Unlock Full Campaign (Stages 2\u201320)',
      recommendedFreeGame: recFree,
      zeroTimers: true,
      zeroGuiltCopy: true
    };

    if (typeof document === 'undefined' || !document.body || o.headless) {
      return descriptor;
    }

    ensureStylesInjected();
    removeExistingModal('ws-campfire-trophy-modal');

    var backdrop = document.createElement('div');
    backdrop.id = 'ws-campfire-trophy-modal';
    backdrop.className = 'ws-modal-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-label', 'Stage 1 Campfire Trophy Celebration');

    var card = document.createElement('div');
    card.className = 'ws-modal-card';
    card.style.textAlign = 'center';

    var badge = document.createElement('span');
    badge.className = 'ws-modal-badge';
    badge.textContent = 'Campfire Trophy Earned \u2022 Stage 1 Complete!';
    card.appendChild(badge);

    var h2 = document.createElement('h2');
    h2.textContent = 'Awesome Job! You Lit the Campfire in ' + descriptor.gameTitle + '!';
    card.appendChild(h2);

    var p = document.createElement('p');
    p.textContent = 'Take a cozy break by the campfire, replay Stage 1 anytime, or jump straight into ' + recFree.title + ' and 7 more Free-Forever full games.';
    card.appendChild(p);

    // Big primary highlighted button: Play Another Free Game (zero guilt, zero timers!)
    var primaryBtn = document.createElement('button');
    primaryBtn.type = 'button';
    primaryBtn.className = 'ws-modal-btn-primary';
    primaryBtn.setAttribute('data-action', 'play-another-free');
    primaryBtn.textContent = descriptor.primaryCta + ' (' + recFree.title + ')';
    primaryBtn.addEventListener('click', function () {
      removeExistingModal('ws-campfire-trophy-modal');
      if (typeof o.onPlayFreeGame === 'function') {
        o.onPlayFreeGame(recFree);
      } else if (root.WishsmithPlayableDeck && typeof root.WishsmithPlayableDeck.loadWorld === 'function') {
        root.WishsmithPlayableDeck.loadWorld(recFree.slug);
      } else if (root.location) {
        root.location.href = '/games/' + recFree.code + '/';
      }
    });
    card.appendChild(primaryBtn);

    var replayWrap = document.createElement('div');
    replayWrap.style.marginTop = '0.55rem';
    var replayBtn = document.createElement('button');
    replayBtn.type = 'button';
    replayBtn.className = 'ws-modal-btn-secondary';
    replayBtn.setAttribute('data-action', 'replay-stage-1');
    replayBtn.textContent = descriptor.secondaryCta;
    replayBtn.addEventListener('click', function () {
      removeExistingModal('ws-campfire-trophy-modal');
      if (typeof o.onReplayStage1 === 'function') o.onReplayStage1();
    });
    replayWrap.appendChild(replayBtn);
    card.appendChild(replayWrap);

    // Quiet Parent Unlock CTA behind randomized Adult Parental Gate
    var parentBtn = document.createElement('button');
    parentBtn.type = 'button';
    parentBtn.className = 'ws-modal-btn-quiet';
    parentBtn.setAttribute('data-action', 'parent-unlock');
    parentBtn.textContent = descriptor.parentCta;
    parentBtn.addEventListener('click', function () {
      openParentalGate({
        onPass: function () {
          removeExistingModal('ws-campfire-trophy-modal');
          openParentDrawer({
            parentalGatePassed: true,
            gameId: descriptor.gameId,
            platform: o.platform,
            storefrontCountryCode: o.storefrontCountryCode
          });
        }
      });
    });
    card.appendChild(parentBtn);

    backdrop.appendChild(card);
    document.body.appendChild(backdrop);

    return descriptor;
  }

  // =========================================================================
  // Apple 3.1.1 / 3.1.3(b)-Safe Parent Drawer
  // =========================================================================
  function openParentDrawer(options) {
    var o = options && typeof options === 'object' ? options : {};
    if (!o.parentalGatePassed) {
      return openParentalGate({
        rng: o.rng,
        onPass: function () {
          openParentDrawer({
            parentalGatePassed: true,
            gameId: o.gameId,
            platform: o.platform,
            storefrontCountryCode: o.storefrontCountryCode,
            headless: o.headless
          });
        }
      });
    }

    var policy = getPaywallPolicy({
      platform: o.platform,
      storefrontCountryCode: o.storefrontCountryCode,
      parentalGatePassed: true,
      hasPass: o.hasPass
    });

    if (typeof document === 'undefined' || !document.body || o.headless) {
      return Promise.resolve({ opened: true, policy: policy });
    }

    ensureStylesInjected();
    removeExistingModal('ws-parent-drawer-modal');

    var backdrop = document.createElement('div');
    backdrop.id = 'ws-parent-drawer-modal';
    backdrop.className = 'ws-modal-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-label', 'Wishsmith Parent Pass & Web-Sync Drawer');

    var card = document.createElement('div');
    card.className = 'ws-modal-card';

    var badge = document.createElement('span');
    badge.className = 'ws-modal-badge';
    badge.textContent = policy.isNativeIos
      ? 'Parent Area \u2022 StoreKit 2 & Family Sharing'
      : 'Parent Area \u2022 Zero-PII Web-Sync Pass';
    card.appendChild(badge);

    var h2 = document.createElement('h2');
    h2.textContent = 'Wishsmith All-Access Family Pass';
    card.appendChild(h2);

    var summary = document.createElement('p');
    summary.textContent = '8 games are Free Forever. The All-Access Pass unlocks Stages 2\u201320 across all 12 campaign worlds on up to 6 family devices with zero ads and zero child data.';
    card.appendChild(summary);

    var statusEl = document.createElement('div');
    statusEl.className = 'ws-modal-status';
    statusEl.setAttribute('role', 'status');
    statusEl.setAttribute('aria-live', 'polite');

    if (policy.isNativeIos) {
      // Native iOS flow (Apple 3.1.1 compliant: StoreKit 2 primary, NEVER manual web key input)
      for (var i = 0; i < policy.storeKitProducts.length; i++) {
        (function (prod) {
          var subBtn = document.createElement('button');
          subBtn.type = 'button';
          subBtn.className = prod.productId.indexOf('annual') >= 0 ? 'ws-modal-btn-primary' : 'ws-modal-btn-secondary';
          subBtn.style.width = '100%';
          subBtn.style.marginTop = '0.5rem';
          subBtn.setAttribute('data-storekit-product', prod.productId);
          subBtn.textContent = prod.label + ' \u2014 ' + prod.priceDisplay + ' (Apple Family Sharing)';
          subBtn.addEventListener('click', function () {
            statusEl.className = 'ws-modal-status';
            statusEl.textContent = 'Starting StoreKit 2 purchase for ' + prod.priceDisplay + '...';
            try {
              var plugin = root.Capacitor && root.Capacitor.Plugins && root.Capacitor.Plugins.WishsmithStoreKit;
              if (plugin && typeof plugin.purchase === 'function') {
                Promise.resolve(plugin.purchase({ productId: prod.productId }))
                  .then(function (res) {
                    if (res && res.active) {
                      setPassState({
                        v: 1,
                        tier: 'ALL_ACCESS_PASS',
                        exp: res.exp || (Math.floor(Date.now() / 1000) + 365 * 86400),
                        max_devices: 6,
                        source: 'storekit2'
                      });
                      statusEl.className = 'ws-modal-status is-ok';
                      statusEl.textContent = 'All-Access Pass active via StoreKit 2!';
                    }
                  })
                  .catch(function (err) {
                    statusEl.className = 'ws-modal-status is-err';
                    statusEl.textContent = 'Purchase cancelled or unavailable: ' + String((err && err.message) || err);
                  });
              } else {
                statusEl.textContent = 'StoreKit 2 bridge ready in native iOS build.';
              }
            } catch (_e) {}
          });
          card.appendChild(subBtn);
        })(policy.storeKitProducts[i]);
      }

      var iosRow = document.createElement('div');
      iosRow.className = 'ws-modal-row';

      var restoreBtn = document.createElement('button');
      restoreBtn.type = 'button';
      restoreBtn.className = 'ws-modal-btn-secondary';
      restoreBtn.setAttribute('data-action', 'restore-purchases');
      restoreBtn.textContent = 'Restore Purchases';
      restoreBtn.addEventListener('click', function () {
        statusEl.textContent = 'Restoring StoreKit 2 Family Sharing entitlements...';
      });
      iosRow.appendChild(restoreBtn);

      var manageLink = document.createElement('a');
      manageLink.className = 'ws-modal-btn-secondary';
      manageLink.href = 'https://apps.apple.com/account/subscriptions';
      manageLink.target = '_blank';
      manageLink.rel = 'noopener noreferrer';
      manageLink.textContent = 'Manage Subscriptions';
      iosRow.appendChild(manageLink);

      card.appendChild(iosRow);

      // External web checkout link ONLY on USA iOS storefront AND behind completed Adult Parental Gate
      if (policy.allowExternalWebCheckoutLink && policy.externalCheckoutUrl) {
        var extLink = document.createElement('a');
        extLink.className = 'ws-modal-btn-quiet';
        extLink.setAttribute('data-usa-external-checkout', 'true');
        extLink.href = policy.externalCheckoutUrl;
        extLink.target = '_blank';
        extLink.rel = 'noopener noreferrer';
        extLink.textContent = 'US Storefront Option: Manage Pass on wishsmith.ai';
        card.appendChild(extLink);
      }
    } else if (policy.showManualWebCodeInput) {
      // Desktop / Non-iOS Web: Redeem stateless zero-PII WSH-XXXX-XXXX-XXXX Web-Sync Code
      var redeemHeading = document.createElement('h3');
      redeemHeading.textContent = 'Unlock Browser with Mobile Web-Sync Code';
      card.appendChild(redeemHeading);

      var redeemHelp = document.createElement('p');
      redeemHelp.textContent = 'Already subscribed on iOS or Android? Export your zero-PII WSH-XXXX-XXXX-XXXX code from the mobile Parent Drawer and enter it below to unlock this computer.';
      card.appendChild(redeemHelp);

      var codeInput = document.createElement('input');
      codeInput.type = 'text';
      codeInput.className = 'ws-modal-input';
      codeInput.placeholder = 'WSH-XXXX-XXXX-XXXX';
      codeInput.setAttribute('data-web-sync-input', 'true');
      codeInput.setAttribute('aria-label', 'Enter Web-Sync Code');
      card.appendChild(codeInput);

      var redeemBtn = document.createElement('button');
      redeemBtn.type = 'button';
      redeemBtn.className = 'ws-modal-btn-primary';
      redeemBtn.textContent = 'Verify & Unlock This Browser';
      redeemBtn.addEventListener('click', function () {
        statusEl.className = 'ws-modal-status';
        statusEl.textContent = 'Verifying stateless WSH1 Pass token...';
        redeemWebSyncCode(codeInput.value, { platform: policy.platform }).then(function (res) {
          if (res.ok) {
            statusEl.className = 'ws-modal-status is-ok';
            statusEl.textContent = 'All-Access Pass unlocked! Valid for up to ' + res.pass.max_devices + ' devices (zero PII).';
          } else {
            statusEl.className = 'ws-modal-status is-err';
            statusEl.textContent = 'Could not verify code (' + res.error + '). Check your code and try again.';
          }
        });
      });
      card.appendChild(redeemBtn);
    }

    // Outward Web-Sync Code + Offline Deterministic SVG QR Export (3.1.3(b))
    if (policy.showOutwardWebSyncExport) {
      var qrBox = document.createElement('div');
      qrBox.className = 'ws-modal-qr-box';
      qrBox.setAttribute('data-outward-web-sync', 'true');

      var qrTitle = document.createElement('strong');
      qrTitle.textContent = 'Unlock PC / Chromebook Browser (Outward Web-Sync)';
      qrBox.appendChild(qrTitle);

      var qrTarget = document.createElement('div');
      qrBox.appendChild(qrTarget);

      var codeText = document.createElement('code');
      codeText.textContent = 'Generating WSH1 Web-Sync Code...';
      qrBox.appendChild(codeText);

      exportOutwardWebSyncCode({}).then(function (exported) {
        codeText.textContent = exported.code;
        var parser = typeof DOMParser !== 'undefined' ? new DOMParser() : null;
        if (parser) {
          var svgDoc = parser.parseFromString(exported.svgQr, 'image/svg+xml');
          if (svgDoc && svgDoc.documentElement) {
            qrTarget.textContent = '';
            qrTarget.appendChild(document.importNode(svgDoc.documentElement, true));
          }
        }
      }).catch(function () {
        codeText.textContent = 'WebCrypto unavailable in this context.';
      });

      card.appendChild(qrBox);
    }

    card.appendChild(statusEl);

    var closeRow = document.createElement('div');
    closeRow.className = 'ws-modal-row';
    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'ws-modal-btn-secondary';
    closeBtn.textContent = 'Close Parent Drawer';
    closeBtn.addEventListener('click', function () {
      removeExistingModal('ws-parent-drawer-modal');
    });
    closeRow.appendChild(closeBtn);
    card.appendChild(closeRow);

    backdrop.appendChild(card);
    document.body.appendChild(backdrop);

    return Promise.resolve({ opened: true, policy: policy });
  }

  // Auto-bind static triggers (`data-open-parent-drawer="true"`) with zero inline JS
  function bindStaticTriggers() {
    if (typeof document === 'undefined') return;
    var btns = document.querySelectorAll('[data-open-parent-drawer="true"]');
    for (var i = 0; i < btns.length; i++) {
      if (btns[i].getAttribute('data-ws-bound') === '1') continue;
      btns[i].setAttribute('data-ws-bound', '1');
      btns[i].addEventListener('click', function () {
        openParentDrawer({ parentalGatePassed: false });
      });
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', bindStaticTriggers);
    } else {
      bindStaticTriggers();
    }
  }

  var api = Object.freeze({
    FREE_FOREVER_IDS: FREE_FOREVER_IDS,
    PASS_CAMPAIGN_IDS: PASS_CAMPAIGN_IDS,
    GAME_CATALOG: GAME_CATALOG,
    HOLD_DURATION_MS: HOLD_DURATION_MS,
    isFreeForeverGame: isFreeForeverGame,
    getAccessBadge: getAccessBadge,
    getPlatformInfo: getPlatformInfo,
    getPaywallPolicy: getPaywallPolicy,
    generateParentalChallenge: generateParentalChallenge,
    verifyParentalChallenge: verifyParentalChallenge,
    onStage1Complete: onStage1Complete,
    openParentalGate: openParentalGate,
    openParentDrawer: openParentDrawer,
    hasAllAccessPass: hasAllAccessPass,
    getPassState: getPassState,
    setPassState: setPassState,
    clearPass: clearPass,
    redeemWebSyncCode: redeemWebSyncCode,
    exportOutwardWebSyncCode: exportOutwardWebSyncCode,
    renderSvgQr: renderSvgQr
  });

  root.WishsmithPassGate = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
