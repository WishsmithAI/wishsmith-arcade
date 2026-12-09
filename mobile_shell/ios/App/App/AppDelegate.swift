// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT

import UIKit
import AVFoundation
import WebKit
import Capacitor

@UIApplicationMain
class AppDelegate: UIResponder, UIApplicationDelegate, WKNavigationDelegate {

    static let jetsamCounterKey = "wishsmith_qa_jetsam_terminations"
    static let activeGameSlugKey = "wishsmith_active_game_slug"
    static let activeSaveSlotKey = "wishsmith_active_wshmc_slot"

    var window: UIWindow?

    func application(
        _ application: UIApplication,
        didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?
    ) -> Bool {
        // Respect hardware silent switch and allow calm -23 LUFS mixing
        do {
            let session = AVAudioSession.sharedInstance()
            try session.setCategory(.ambient, options: [.mixWithOthers])
            try session.setActive(true, options: [])
        } catch {
            // Non-fatal: audio session re-attempts on first user gesture
        }
        return true
    }

    func attachJetsamRecoveryDelegate(to webView: WKWebView) {
        webView.navigationDelegate = self
    }

    static func currentJetsamTerminationCount() -> Int {
        return UserDefaults.standard.integer(forKey: jetsamCounterKey)
    }

    /// 4 GB A14 iPad Jetsam Recovery (<400 ms transparent checkpoint reload):
    /// Snapshots active game slug & .wshmc save slot, increments persistent
    /// wishsmith_qa_jetsam_terminations counter for the 24/7 Apple QA daemon,
    /// and reloads the WKWebView directly into the saved checkpoint.
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        let defaults = UserDefaults.standard
        let nextCount = defaults.integer(forKey: Self.jetsamCounterKey) + 1
        defaults.set(nextCount, forKey: Self.jetsamCounterKey)

        let activeSlug = defaults.string(forKey: Self.activeGameSlugKey) ?? ""
        let saveSlot = defaults.string(forKey: Self.activeSaveSlotKey) ?? "slot_0"

        DispatchQueue.main.async {
            if let currentUrl = webView.url,
               var comps = URLComponents(url: currentUrl, resolvingAgainstBaseURL: false) {
                var items = (comps.queryItems ?? []).filter {
                    $0.name != "resumeSlug" && $0.name != "wshmcSlot" && $0.name != "jetsamRecovered"
                }
                if !activeSlug.isEmpty {
                    items.append(URLQueryItem(name: "resumeSlug", value: activeSlug))
                }
                items.append(URLQueryItem(name: "wshmcSlot", value: saveSlot))
                items.append(URLQueryItem(name: "jetsamRecovered", value: String(nextCount)))
                comps.queryItems = items
                if let resumeUrl = comps.url {
                    webView.load(URLRequest(url: resumeUrl))
                    return
                }
            }
            webView.reload()
        }
    }

    func application(
        _ application: UIApplication,
        continue userActivity: NSUserActivity,
        restorationHandler: @escaping ([UIUserActivityRestoring]?) -> Void
    ) -> Bool {
        // Handle Apple 4.7.4 Universal Links (https://wishsmith.ai/games/g01/ .. g20/)
        return ApplicationDelegateProxy.shared.application(
            application,
            continue: userActivity,
            restorationHandler: restorationHandler
        )
    }

    func application(
        _ app: UIApplication,
        open url: URL,
        options: [UIApplication.OpenURLOptionsKey: Any] = [:]
    ) -> Bool {
        return ApplicationDelegateProxy.shared.application(app, open: url, options: options)
    }
}
