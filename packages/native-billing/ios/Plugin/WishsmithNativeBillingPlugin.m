// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT

#import <Foundation/Foundation.h>
#import <Capacitor/Capacitor.h>

CAP_PLUGIN(WishsmithNativeBillingPlugin, "WishsmithNativeBilling",
    CAP_PLUGIN_METHOD(getProducts, CAPPluginReturnPromise);
    CAP_PLUGIN_METHOD(purchase, CAPPluginReturnPromise);
    CAP_PLUGIN_METHOD(restorePurchases, CAPPluginReturnPromise);
    CAP_PLUGIN_METHOD(getEntitlements, CAPPluginReturnPromise);
    CAP_PLUGIN_METHOD(getStorefrontCompliancePolicy, CAPPluginReturnPromise);
    CAP_PLUGIN_METHOD(setCalmMode, CAPPluginReturnPromise);
    CAP_PLUGIN_METHOD(triggerHaptic, CAPPluginReturnPromise);
    CAP_PLUGIN_METHOD(configureCalmAudioSession, CAPPluginReturnPromise);
    CAP_PLUGIN_METHOD(getConnectedGamepads, CAPPluginReturnPromise);
)
