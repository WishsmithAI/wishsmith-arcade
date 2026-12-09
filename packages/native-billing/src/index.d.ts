// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT

export interface BillingProduct {
  productId: 'ai.wishsmith.pass.monthly' | 'ai.wishsmith.pass.annual';
  displayName: string;
  description: string;
  displayPrice: string;
  price: number;
  isFamilyShareable: boolean;
  maxFamilyDevices: number;
}

export interface StorefrontCompliancePolicy {
  platform: 'ios' | 'android' | 'web' | string;
  storefrontCountryCode: string;
  showManualWebLicenseKeyInput: boolean;
  allowExternalWebCheckoutLink: boolean;
  requireAdultParentalGate: boolean;
  allowOutwardWebSyncExport: boolean;
  familySharingSupported: boolean;
  maxFamilyDevices: number;
  zeroTrackerPolicy: boolean;
}

export interface HapticResult {
  triggered: boolean;
  muted: boolean;
  calmMode: boolean;
  effectiveIntensity: number;
}

export interface WishsmithNativeBillingPlugin {
  getProducts(opts?: { productIds?: string[] }): Promise<{ platform: string; billingEngine: string; products: BillingProduct[] }>;
  purchase(opts: { productId: string }): Promise<{ active: boolean; cancelled?: boolean; pending?: boolean; productId: string; exp?: number; source: string }>;
  restorePurchases(): Promise<{ restored: boolean; active: boolean; familySharingSupported: boolean; maxFamilyDevices: number; source: string; entitlements: unknown[] }>;
  getEntitlements(): Promise<{ platform: string; source: string; active: boolean; tier: string; exp: number; familySharingSupported: boolean; maxFamilyDevices: number; entitlements: unknown[] }>;
  getStorefrontCompliancePolicy(override?: { platform?: string; storefrontCountryCode?: string }): Promise<StorefrontCompliancePolicy>;
  setCalmMode(enabled: boolean): Promise<{ calmMode: boolean; hapticsMuted: boolean; effectiveMaxHapticIntensity: number }>;
  triggerHaptic(opts?: { intensity?: number; sharpness?: number; duration?: number }): Promise<HapticResult>;
  configureCalmAudioSession(): Promise<{ configured: boolean; calmLufsTarget: number }>;
  getConnectedGamepads(): Promise<{ count: number; gamepads: Array<{ index?: number; vendorName: string }> }>;
  isAndroidTv(): Promise<{ isAndroidTv: boolean; leanbackFeature: boolean; uiModeType: string; backShieldActive: boolean }>;
  setGameplayBackShield(enabled: boolean): Promise<{ enabled: boolean; shieldedKeys: string[] }>;
  getQaJetsamStats(): Promise<{ jetsam_terminations: number; cachedEntitlementCount: number; zeroTrackerPolicy: boolean }>;
  isCalmMode(): boolean;
  getCachedPolicy(): StorefrontCompliancePolicy | null;
}

export declare const WISHSMITH_PASS_PRODUCTS: readonly BillingProduct[];
export declare function normalizeStorefrontCountryCode(raw?: string): string;
export declare function computeStorefrontCompliancePolicy(opts?: { platform?: string; storefrontCountryCode?: string }): StorefrontCompliancePolicy;
export declare function createNativeBillingBridge(env?: { root?: Record<string, unknown>; nativePlugin?: Record<string, unknown>; platform?: string; storefrontCountryCode?: string }): WishsmithNativeBillingPlugin;
export declare const WishsmithNativeBilling: WishsmithNativeBillingPlugin;
export default WishsmithNativeBilling;
