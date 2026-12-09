// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT
//
// Clean-room MIT JavaScript bridge for @wishsmith/native-billing.
// Binds window.Capacitor?.Plugins?.WishsmithNativeBilling when running inside
// the native iOS 26 / Android API 35 Capacitor shell, and provides a deterministic
// web/offline fallback aligned 100% with public_portal/assets/shared/parental_gate_and_pass.js.

export const WISHSMITH_PASS_PRODUCTS = Object.freeze([
  Object.freeze({
    productId: 'ai.wishsmith.pass.monthly',
    displayName: 'Monthly All-Access Pass',
    description: 'Unlock Stages 2-20 across all 12 campaign worlds on up to 6 family devices.',
    displayPrice: '$3.99/mo',
    price: 3.99,
    isFamilyShareable: true,
    maxFamilyDevices: 6,
  }),
  Object.freeze({
    productId: 'ai.wishsmith.pass.annual',
    displayName: 'Annual All-Access Pass (Best Value)',
    description: 'Unlock Stages 2-20 across all 12 campaign worlds on up to 6 family devices.',
    displayPrice: '$29.99/yr',
    price: 29.99,
    isFamilyShareable: true,
    maxFamilyDevices: 6,
  }),
]);

export function normalizeStorefrontCountryCode(raw) {
  const code = String(raw || '').trim().toUpperCase();
  if (code === 'US') return 'USA';
  if (code === 'GB' || code === 'UK') return 'GBR';
  if (code === 'CA') return 'CAN';
  if (code === 'JP') return 'JPN';
  return code;
}

/**
 * Pure deterministic policy calculator matching iOS StoreKit 2 + Android Play Billing
 * Safeguard #1 (Apple 3.1.1 / 3.1.3(b) Shield) and parental_gate_and_pass.js.
 */
export function computeStorefrontCompliancePolicy(opts = {}) {
  const platform = String(opts.platform || 'web').trim().toLowerCase();
  const countryCode = normalizeStorefrontCountryCode(opts.storefrontCountryCode || '');
  const isNativeIos = platform === 'ios';
  const isNativeAndroid = platform === 'android';

  if (isNativeIos || isNativeAndroid) {
    return {
      platform,
      storefrontCountryCode: countryCode,
      showManualWebLicenseKeyInput: false,
      allowExternalWebCheckoutLink: countryCode === 'USA',
      requireAdultParentalGate: true,
      allowOutwardWebSyncExport: true,
      familySharingSupported: true,
      maxFamilyDevices: 6,
      zeroTrackerPolicy: true,
    };
  }

  return {
    platform: 'web',
    storefrontCountryCode: countryCode,
    showManualWebLicenseKeyInput: true,
    allowExternalWebCheckoutLink: false,
    requireAdultParentalGate: true,
    allowOutwardWebSyncExport: true,
    familySharingSupported: true,
    maxFamilyDevices: 6,
    zeroTrackerPolicy: true,
  };
}

export function createNativeBillingBridge(env = {}) {
  const root = env.root || (typeof globalThis !== 'undefined' ? globalThis : {});
  let calmMode = false;
  let cachedPolicy = null;

  function getNativePlugin() {
    if (env.nativePlugin) return env.nativePlugin;
    try {
      return (root && root.Capacitor && root.Capacitor.Plugins && root.Capacitor.Plugins.WishsmithNativeBilling) || null;
    } catch (_e) {
      return null;
    }
  }

  function detectPlatform() {
    if (env.platform) return String(env.platform).toLowerCase();
    try {
      if (root && root.Capacitor && typeof root.Capacitor.getPlatform === 'function') {
        return String(root.Capacitor.getPlatform() || 'web').toLowerCase();
      }
    } catch (_e) {}
    return 'web';
  }

  function detectStorefrontCountry() {
    if (typeof env.storefrontCountryCode === 'string') {
      return normalizeStorefrontCountryCode(env.storefrontCountryCode);
    }
    try {
      if (root && root.WishsmithStorefront && typeof root.WishsmithStorefront.countryCode === 'string') {
        return normalizeStorefrontCountryCode(root.WishsmithStorefront.countryCode);
      }
    } catch (_e) {}
    return '';
  }

  async function getProducts(opts = {}) {
    const plugin = getNativePlugin();
    if (plugin && typeof plugin.getProducts === 'function') {
      return plugin.getProducts(opts);
    }
    const platform = detectPlatform();
    return {
      platform,
      billingEngine: platform === 'ios' ? 'storekit2' : platform === 'android' ? 'play_billing_v7' : 'web_fallback',
      products: WISHSMITH_PASS_PRODUCTS.map((p) => ({ ...p })),
    };
  }

  async function purchase(opts = {}) {
    const productId = String(opts.productId || '');
    const match = WISHSMITH_PASS_PRODUCTS.find((p) => p.productId === productId);
    if (!match) {
      throw new Error(`Unsupported productId: ${productId}`);
    }
    const plugin = getNativePlugin();
    if (plugin && typeof plugin.purchase === 'function') {
      const res = await plugin.purchase({ productId });
      if (res && res.active && root.WishsmithPassGate && typeof root.WishsmithPassGate.setPassState === 'function') {
        root.WishsmithPassGate.setPassState({
          v: 1,
          tier: 'ALL_ACCESS_PASS',
          exp: res.exp || Math.floor(Date.now() / 1000) + 365 * 86400,
          max_devices: 6,
          source: res.source || 'native_billing',
        });
      }
      return res;
    }
    return {
      active: false,
      webFallback: true,
      productId,
      source: 'web_fallback',
      notice: 'Native StoreKit 2 / Play Billing checkout activates inside iOS or Android app builds.',
    };
  }

  async function restorePurchases() {
    const plugin = getNativePlugin();
    if (plugin && typeof plugin.restorePurchases === 'function') {
      return plugin.restorePurchases();
    }
    const hasPass = Boolean(
      root && root.WishsmithPassGate && typeof root.WishsmithPassGate.hasAllAccessPass === 'function'
        ? root.WishsmithPassGate.hasAllAccessPass()
        : false
    );
    return {
      restored: true,
      active: hasPass,
      familySharingSupported: true,
      maxFamilyDevices: 6,
      source: 'web_fallback',
      entitlements: [],
    };
  }

  async function getEntitlements() {
    const plugin = getNativePlugin();
    if (plugin && typeof plugin.getEntitlements === 'function') {
      return plugin.getEntitlements();
    }
    const passState =
      root && root.WishsmithPassGate && typeof root.WishsmithPassGate.getPassState === 'function'
        ? root.WishsmithPassGate.getPassState()
        : null;
    const active = Boolean(
      root && root.WishsmithPassGate && typeof root.WishsmithPassGate.hasAllAccessPass === 'function'
        ? root.WishsmithPassGate.hasAllAccessPass()
        : false
    );
    return {
      platform: detectPlatform(),
      source: 'web_fallback',
      active,
      tier: active ? 'ALL_ACCESS_PASS' : 'FREE_FOREVER',
      exp: (passState && passState.exp) || 0,
      familySharingSupported: true,
      maxFamilyDevices: 6,
      entitlements: [],
    };
  }

  async function getStorefrontCompliancePolicy(override = {}) {
    const plugin = getNativePlugin();
    if (plugin && typeof plugin.getStorefrontCompliancePolicy === 'function' && !override.platform && !override.storefrontCountryCode) {
      const nativePolicy = await plugin.getStorefrontCompliancePolicy();
      cachedPolicy = {
        ...computeStorefrontCompliancePolicy({
          platform: nativePolicy.platform || detectPlatform(),
          storefrontCountryCode: nativePolicy.storefrontCountryCode || '',
        }),
        ...nativePolicy,
        // Enforce Safeguard #1 invariant: iOS NEVER allows manual web license key input
        showManualWebLicenseKeyInput:
          (nativePolicy.platform || detectPlatform()) === 'ios' ? false : Boolean(nativePolicy.showManualWebLicenseKeyInput),
      };
      syncStorefrontGlobals(cachedPolicy);
      return cachedPolicy;
    }

    const platform = override.platform || detectPlatform();
    const storefrontCountryCode =
      typeof override.storefrontCountryCode === 'string'
        ? override.storefrontCountryCode
        : detectStorefrontCountry();
    cachedPolicy = computeStorefrontCompliancePolicy({ platform, storefrontCountryCode });
    syncStorefrontGlobals(cachedPolicy);
    return cachedPolicy;
  }

  function syncStorefrontGlobals(policy) {
    if (!root || typeof root !== 'object' || !policy) return;
    try {
      root.WishsmithStorefront = { countryCode: policy.storefrontCountryCode || '' };
      if (root.Capacitor && root.Capacitor.Plugins) {
        // Expose StoreKit-compatible alias expected by parental_gate_and_pass.js
        if (!root.Capacitor.Plugins.WishsmithStoreKit) {
          root.Capacitor.Plugins.WishsmithStoreKit = {
            storefrontCountryCode: policy.storefrontCountryCode || '',
            purchase: (opts) => purchase(opts),
            restorePurchases: () => restorePurchases(),
          };
        } else {
          root.Capacitor.Plugins.WishsmithStoreKit.storefrontCountryCode = policy.storefrontCountryCode || '';
        }
      }
    } catch (_e) {}
  }

  async function setCalmMode(enabled) {
    calmMode = Boolean(enabled);
    const plugin = getNativePlugin();
    if (plugin && typeof plugin.setCalmMode === 'function') {
      return plugin.setCalmMode({ enabled: calmMode });
    }
    return {
      calmMode,
      hapticsMuted: calmMode,
      effectiveMaxHapticIntensity: calmMode ? 0.0 : 1.0,
      audioCategory: 'ambient',
    };
  }

  async function triggerHaptic(opts = {}) {
    const intensity = Math.max(0, Math.min(1, Number(opts.intensity ?? 0.5)));
    const sharpness = Math.max(0, Math.min(1, Number(opts.sharpness ?? 0.4)));
    const duration = Math.max(0.01, Math.min(0.5, Number(opts.duration ?? 0.06)));

    if (calmMode) {
      return {
        triggered: false,
        muted: true,
        calmMode: true,
        effectiveIntensity: 0.0,
      };
    }

    const plugin = getNativePlugin();
    if (plugin && typeof plugin.triggerHaptic === 'function') {
      return plugin.triggerHaptic({ intensity, sharpness, duration });
    }

    let vibrated = false;
    try {
      if (root && root.navigator && typeof root.navigator.vibrate === 'function') {
        vibrated = Boolean(root.navigator.vibrate(Math.round(duration * 1000)));
      }
    } catch (_e) {}

    return {
      triggered: vibrated,
      muted: false,
      calmMode: false,
      effectiveIntensity: vibrated ? intensity : 0.0,
    };
  }

  async function configureCalmAudioSession() {
    const plugin = getNativePlugin();
    if (plugin && typeof plugin.configureCalmAudioSession === 'function') {
      return plugin.configureCalmAudioSession();
    }
    return {
      configured: true,
      category: 'ambient',
      mixWithOthers: true,
      respectsHardwareSilentSwitch: true,
      calmLufsTarget: -23,
    };
  }

  async function getConnectedGamepads() {
    const plugin = getNativePlugin();
    if (plugin && typeof plugin.getConnectedGamepads === 'function') {
      return plugin.getConnectedGamepads();
    }
    const list = [];
    try {
      if (root && root.navigator && typeof root.navigator.getGamepads === 'function') {
        const pads = root.navigator.getGamepads() || [];
        for (let i = 0; i < pads.length; i++) {
          const p = pads[i];
          if (p && p.connected) {
            list.push({ index: p.index, vendorName: p.id || 'Gamepad' });
          }
        }
      }
    } catch (_e) {}
    return { count: list.length, gamepads: list };
  }

  async function isAndroidTv() {
    const plugin = getNativePlugin();
    if (plugin && typeof plugin.isAndroidTv === 'function') {
      return plugin.isAndroidTv();
    }
    return { isAndroidTv: false, leanbackFeature: false, uiModeType: 'UI_MODE_TYPE_NORMAL', backShieldActive: true };
  }

  async function setGameplayBackShield(enabled) {
    const active = Boolean(enabled);
    const plugin = getNativePlugin();
    if (plugin && typeof plugin.setGameplayBackShield === 'function') {
      return plugin.setGameplayBackShield({ enabled: active });
    }
    return { enabled: active, shieldedKeys: ['KEYCODE_BACK', 'KEYCODE_BUTTON_B'] };
  }

  async function getQaJetsamStats() {
    const plugin = getNativePlugin();
    if (plugin && typeof plugin.getQaJetsamStats === 'function') {
      return plugin.getQaJetsamStats();
    }
    return { jetsam_terminations: 0, cachedEntitlementCount: 0, zeroTrackerPolicy: true };
  }

  return Object.freeze({
    WISHSMITH_PASS_PRODUCTS,
    getProducts,
    purchase,
    restorePurchases,
    getEntitlements,
    getStorefrontCompliancePolicy,
    setCalmMode,
    triggerHaptic,
    configureCalmAudioSession,
    getConnectedGamepads,
    isAndroidTv,
    setGameplayBackShield,
    getQaJetsamStats,
    isCalmMode: () => calmMode,
    getCachedPolicy: () => cachedPolicy,
  });
}

export const WishsmithNativeBilling = createNativeBillingBridge();
export default WishsmithNativeBilling;
