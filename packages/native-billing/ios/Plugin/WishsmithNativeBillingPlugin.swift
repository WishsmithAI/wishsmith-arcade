// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT
//
// WishsmithNativeBillingPlugin.swift
// Clean-room MIT Capacitor plugin for iOS 26+:
//   1. First-party StoreKit 2 subscriptions (ai.wishsmith.pass.monthly, ai.wishsmith.pass.annual)
//      with Apple Family Sharing (up to 6 family devices) and 1-tap AppStore.sync() restore.
//   2. Safeguard #1 (Apple 3.1.1 / 3.1.3(b) Shield): storefront-aware compliance policy via
//      Storefront.current?.countryCode (zero manual web license-key input on iOS; USA-only
//      external web link behind completed Adult Parental Gate; outward WSH1 Web-Sync export).
//   3. Native Console Hardware Bridges:
//      - CoreHaptics (CHHapticEngine) hard-muted to 0.0 whenever calmMode == true.
//      - AVAudioSession(.ambient, options: [.mixWithOthers]) respecting the hardware silent switch.
//      - GameController (GCController) MFi / Bluetooth gamepad bridge into the WebView.

import Foundation
import Capacitor
import StoreKit
import CoreHaptics
import AVFoundation
import GameController

@objc(WishsmithNativeBillingPlugin)
public class WishsmithNativeBillingPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "WishsmithNativeBillingPlugin"
    public let jsName = "WishsmithNativeBilling"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "getProducts", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "purchase", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "restorePurchases", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getEntitlements", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getStorefrontCompliancePolicy", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setCalmMode", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "triggerHaptic", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "configureCalmAudioSession", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getConnectedGamepads", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getQaJetsamStats", returnType: CAPPluginReturnPromise),
    ]

    public static let productIds: [String] = [
        "ai.wishsmith.pass.monthly",
        "ai.wishsmith.pass.annual",
    ]
    private static let cachedEntitlementsDefaultsKey = "cachedActiveEntitlements"
    private static let jetsamCounterDefaultsKey = "wishsmith_qa_jetsam_terminations"

    private var transactionListenerTask: Task<Void, Never>?
    private var hapticEngine: CHHapticEngine?
    private var calmModeEnabled: Bool = false
    private var gamepadObservers: [NSObjectProtocol] = []

    public override func load() {
        super.load()
        applyAmbientAudioSession()
        prepareHapticEngine()
        startTransactionUpdatesListener()
        registerGamepadObservers()
    }

    deinit {
        transactionListenerTask?.cancel()
        for token in gamepadObservers {
            NotificationCenter.default.removeObserver(token)
        }
        hapticEngine?.stop(completionHandler: nil)
    }

    // MARK: - StoreKit 2 Products, Purchase, Restore & Family Sharing Entitlements

    @objc func getProducts(_ call: CAPPluginCall) {
        let requestedIds = call.getArray("productIds", String.self) ?? Self.productIds
        Task {
            do {
                let products = try await Product.products(for: requestedIds)
                let serialized: [[String: Any]] = products.map { product in
                    [
                        "productId": product.id,
                        "displayName": product.displayName,
                        "description": product.description,
                        "displayPrice": product.displayPrice,
                        "price": NSDecimalNumber(decimal: product.price).doubleValue,
                        "isFamilyShareable": product.isFamilyShareable,
                        "maxFamilyDevices": 6,
                    ]
                }
                call.resolve([
                    "platform": "ios",
                    "billingEngine": "storekit2",
                    "products": serialized,
                ])
            } catch {
                call.reject("Failed to load StoreKit 2 products: \(error.localizedDescription)")
            }
        }
    }

    @objc func purchase(_ call: CAPPluginCall) {
        guard let productId = call.getString("productId"),
              Self.productIds.contains(productId) else {
            call.reject("Invalid or unsupported productId")
            return
        }

        Task {
            do {
                let products = try await Product.products(for: [productId])
                guard let product = products.first else {
                    call.reject("StoreKit 2 product not found: \(productId)")
                    return
                }

                let result = try await product.purchase()
                switch result {
                case .success(let verification):
                    let transaction = try checkVerified(verification)
                    await transaction.finish()
                    let payload = serializeEntitlement(transaction: transaction, jwsVerified: true)
                    cacheVerifiedEntitlements([payload])
                    notifyListeners("entitlementUpdated", data: payload)
                    call.resolve(payload)

                case .userCancelled:
                    call.resolve([
                        "active": false,
                        "cancelled": true,
                        "productId": productId,
                        "source": "storekit2",
                    ])

                case .pending:
                    call.resolve([
                        "active": false,
                        "pending": true,
                        "productId": productId,
                        "source": "storekit2",
                    ])

                @unknown default:
                    call.resolve([
                        "active": false,
                        "productId": productId,
                        "source": "storekit2",
                    ])
                }
            } catch {
                call.reject("StoreKit 2 purchase failed: \(error.localizedDescription)")
            }
        }
    }

    @objc func restorePurchases(_ call: CAPPluginCall) {
        Task {
            do {
                // 1-tap StoreKit 2 sync refreshes direct + Apple Family Sharing entitlements
                try await AppStore.sync()
                let entitlements = await collectCurrentEntitlements()
                let active = entitlements.contains { ($0["active"] as? Bool) == true }
                call.resolve([
                    "restored": true,
                    "active": active,
                    "familySharingSupported": true,
                    "maxFamilyDevices": 6,
                    "source": "storekit2",
                    "entitlements": entitlements,
                ])
            } catch {
                call.reject("StoreKit 2 restore failed: \(error.localizedDescription)")
            }
        }
    }

    @objc func getEntitlements(_ call: CAPPluginCall) {
        Task {
            let entitlements = await collectCurrentEntitlements()
            let active = entitlements.contains { ($0["active"] as? Bool) == true }
            let latestExp = entitlements.compactMap { $0["exp"] as? Int }.max() ?? 0
            call.resolve([
                "platform": "ios",
                "source": "storekit2",
                "active": active,
                "tier": active ? "ALL_ACCESS_PASS" : "FREE_FOREVER",
                "exp": latestExp,
                "familySharingSupported": true,
                "maxFamilyDevices": 6,
                "entitlements": entitlements,
            ])
        }
    }

    // MARK: - Safeguard #1: Apple 3.1.1 / 3.1.3(b) Storefront Compliance Shield

    @objc func getStorefrontCompliancePolicy(_ call: CAPPluginCall) {
        Task {
            let storefront = await Storefront.current
            let countryCode = (storefront?.countryCode ?? "").uppercased()
            // Safeguard #1:
            // - showManualWebLicenseKeyInput is ALWAYS false on iOS (Apple 3.1.1).
            // - allowExternalWebCheckoutLink is true ONLY on USA storefront AND requires Adult Parental Gate.
            // - Outward WSH1 Web-Sync export (mobile -> PC/Chromebook) is always allowed (Apple 3.1.3(b)).
            call.resolve([
                "platform": "ios",
                "storefrontCountryCode": countryCode,
                "showManualWebLicenseKeyInput": false,
                "allowExternalWebCheckoutLink": countryCode == "USA",
                "requireAdultParentalGate": true,
                "allowOutwardWebSyncExport": true,
                "familySharingSupported": true,
                "maxFamilyDevices": 6,
                "zeroTrackerPolicy": true,
            ])
        }
    }

    // MARK: - Calm Mode CoreHaptics Hard-Mute & AVAudioSession Ambient Bridge

    @objc func setCalmMode(_ call: CAPPluginCall) {
        let enabled = call.getBool("enabled") ?? false
        calmModeEnabled = enabled
        if enabled {
            hapticEngine?.stop(completionHandler: nil)
        } else {
            prepareHapticEngine()
        }
        applyAmbientAudioSession()
        call.resolve([
            "calmMode": calmModeEnabled,
            "hapticsMuted": calmModeEnabled,
            "effectiveMaxHapticIntensity": calmModeEnabled ? 0.0 : 1.0,
            "audioCategory": "ambient",
        ])
    }

    @objc func triggerHaptic(_ call: CAPPluginCall) {
        let requestedIntensity = max(0.0, min(1.0, call.getDouble("intensity") ?? 0.5))
        let sharpness = max(0.0, min(1.0, call.getDouble("sharpness") ?? 0.4))
        let duration = max(0.01, min(0.5, call.getDouble("duration") ?? 0.06))

        // Hard-mute haptics to 0.0 whenever Calm Mode is active
        if calmModeEnabled {
            call.resolve([
                "triggered": false,
                "muted": true,
                "calmMode": true,
                "effectiveIntensity": 0.0,
            ])
            return
        }

        guard CHHapticEngine.capabilitiesForHardware().supportsHaptics else {
            call.resolve([
                "triggered": false,
                "muted": false,
                "supported": false,
                "effectiveIntensity": 0.0,
            ])
            return
        }

        do {
            if hapticEngine == nil {
                prepareHapticEngine()
            }
            try hapticEngine?.start()
            let intensityParam = CHHapticEventParameter(parameterID: .hapticIntensity, value: Float(requestedIntensity))
            let sharpnessParam = CHHapticEventParameter(parameterID: .hapticSharpness, value: Float(sharpness))
            let event = CHHapticEvent(
                eventType: .hapticTransient,
                parameters: [intensityParam, sharpnessParam],
                relativeTime: 0,
                duration: duration
            )
            let pattern = try CHHapticPattern(events: [event], parameters: [])
            let player = try hapticEngine?.makePlayer(withPattern: pattern)
            try player?.start(atTime: CHHapticTimeImmediate)
            call.resolve([
                "triggered": true,
                "muted": false,
                "calmMode": false,
                "effectiveIntensity": requestedIntensity,
            ])
        } catch {
            call.resolve([
                "triggered": false,
                "muted": false,
                "effectiveIntensity": 0.0,
                "notice": error.localizedDescription,
            ])
        }
    }

    @objc func configureCalmAudioSession(_ call: CAPPluginCall) {
        let ok = applyAmbientAudioSession()
        call.resolve([
            "configured": ok,
            "category": "ambient",
            "mixWithOthers": true,
            "respectsHardwareSilentSwitch": true,
            "calmLufsTarget": -23,
        ])
    }

    // MARK: - GameController (GCController) MFi / Bluetooth Gamepad Bridge

    @objc func getConnectedGamepads(_ call: CAPPluginCall) {
        let controllers = GCController.controllers().enumerated().map { idx, controller -> [String: Any] in
            [
                "index": idx,
                "vendorName": controller.vendorName ?? "Bluetooth Gamepad",
                "productCategory": controller.productCategory,
                "hasExtendedGamepad": controller.extendedGamepad != nil,
                "hasMicroGamepad": controller.microGamepad != nil,
                "isAttachedToDevice": controller.isAttachedToDevice,
            ]
        }
        call.resolve([
            "count": controllers.count,
            "gamepads": controllers,
        ])
    }

    @objc func getQaJetsamStats(_ call: CAPPluginCall) {
        let count = UserDefaults.standard.integer(forKey: Self.jetsamCounterDefaultsKey)
        call.resolve([
            "jetsam_terminations": count,
            "cachedEntitlementCount": loadCachedActiveEntitlements().count,
            "zeroTrackerPolicy": true,
        ])
    }

    // MARK: - Internal Helpers

    private func startTransactionUpdatesListener() {
        transactionListenerTask = Task.detached { [weak self] in
            for await result in Transaction.updates {
                guard let self else { break }
                if let transaction = try? self.checkVerified(result) {
                    await transaction.finish()
                    let payload = self.serializeEntitlement(transaction: transaction, jwsVerified: true)
                    self.cacheVerifiedEntitlements([payload])
                    self.notifyListeners("entitlementUpdated", data: payload)
                }
            }
        }
    }

    private func collectCurrentEntitlements() async -> [[String: Any]] {
        var list: [[String: Any]] = []
        for await result in Transaction.currentEntitlements {
            if let transaction = try? checkVerified(result),
               Self.productIds.contains(transaction.productID),
               transaction.revocationDate == nil {
                list.append(serializeEntitlement(transaction: transaction, jwsVerified: true))
            }
        }
        if !list.isEmpty {
            cacheVerifiedEntitlements(list)
            return list
        }
        // PurchaseKit-style offline StoreKit 2 JWS VerificationResult fallback (zero trackers)
        return loadCachedActiveEntitlements()
    }

    private func cacheVerifiedEntitlements(_ entitlements: [[String: Any]]) {
        guard JSONSerialization.isValidJSONObject(entitlements),
              let data = try? JSONSerialization.data(withJSONObject: entitlements, options: []) else {
            return
        }
        UserDefaults.standard.set(data, forKey: Self.cachedEntitlementsDefaultsKey)
    }

    private func loadCachedActiveEntitlements() -> [[String: Any]] {
        guard let data = UserDefaults.standard.data(forKey: Self.cachedEntitlementsDefaultsKey),
              let decoded = try? JSONSerialization.jsonObject(with: data, options: []) as? [[String: Any]] else {
            return []
        }
        let nowSec = Int(Date().timeIntervalSince1970)
        return decoded.filter { item in
            let active = (item["active"] as? Bool) ?? false
            let exp = (item["exp"] as? Int) ?? 0
            return active && exp > nowSec
        }
    }

    private func checkVerified<T>(_ result: VerificationResult<T>) throws -> T {
        switch result {
        case .unverified(_, let error):
            throw error
        case .verified(let signed):
            return signed
        }
    }

    private func serializeEntitlement(transaction: Transaction, jwsVerified: Bool = true) -> [String: Any] {
        let expSec = Int((transaction.expirationDate ?? Date().addingTimeInterval(30 * 86400)).timeIntervalSince1970)
        let isActive = transaction.revocationDate == nil && expSec > Int(Date().timeIntervalSince1970)
        return [
            "active": isActive,
            "productId": transaction.productID,
            "tier": isActive ? "ALL_ACCESS_PASS" : "FREE_FOREVER",
            "exp": expSec,
            "familyShared": transaction.ownershipType == .familyShared,
            "maxFamilyDevices": 6,
            "jwsVerified": jwsVerified,
            "source": "storekit2",
            "zeroPii": true,
        ]
    }

    @discardableResult
    private func applyAmbientAudioSession() -> Bool {
        do {
            let session = AVAudioSession.sharedInstance()
            try session.setCategory(.ambient, options: [.mixWithOthers])
            try session.setActive(true, options: [])
            return true
        } catch {
            return false
        }
    }

    private func prepareHapticEngine() {
        guard !calmModeEnabled, CHHapticEngine.capabilitiesForHardware().supportsHaptics else {
            return
        }
        do {
            let engine = try CHHapticEngine()
            engine.resetHandler = { [weak self] in
                guard let self, !self.calmModeEnabled else { return }
                try? self.hapticEngine?.start()
            }
            hapticEngine = engine
        } catch {
            hapticEngine = nil
        }
    }

    private func registerGamepadObservers() {
        let connectToken = NotificationCenter.default.addObserver(
            forName: .GCControllerDidConnect,
            object: nil,
            queue: .main
        ) { [weak self] notification in
            guard let self, let controller = notification.object as? GCController else { return }
            self.bindControllerInput(controller)
            self.notifyListeners("gamepadConnectionChanged", data: [
                "connected": true,
                "vendorName": controller.vendorName ?? "Bluetooth Gamepad",
                "productCategory": controller.productCategory,
            ])
        }

        let disconnectToken = NotificationCenter.default.addObserver(
            forName: .GCControllerDidDisconnect,
            object: nil,
            queue: .main
        ) { [weak self] notification in
            guard let self, let controller = notification.object as? GCController else { return }
            self.notifyListeners("gamepadConnectionChanged", data: [
                "connected": false,
                "vendorName": controller.vendorName ?? "Bluetooth Gamepad",
            ])
        }

        gamepadObservers = [connectToken, disconnectToken]
        for controller in GCController.controllers() {
            bindControllerInput(controller)
        }
    }

    private func bindControllerInput(_ controller: GCController) {
        controller.extendedGamepad?.valueChangedHandler = { [weak self] gamepad, _ in
            guard let self else { return }
            self.notifyListeners("gamepadStateChanged", data: [
                "vendorName": controller.vendorName ?? "Bluetooth Gamepad",
                "lx": Double(gamepad.leftThumbstick.xAxis.value),
                "ly": Double(gamepad.leftThumbstick.yAxis.value),
                "rx": Double(gamepad.rightThumbstick.xAxis.value),
                "ry": Double(gamepad.rightThumbstick.yAxis.value),
                "a": gamepad.buttonA.isPressed,
                "b": gamepad.buttonB.isPressed,
                "x": gamepad.buttonX.isPressed,
                "y": gamepad.buttonY.isPressed,
                "menu": gamepad.buttonMenu.isPressed,
            ])
        }
    }
}
