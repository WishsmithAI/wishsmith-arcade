// SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
// SPDX-License-Identifier: MIT
//
// MainActivity.kt
// Clean-room Capacitor BridgeActivity for Android, Android TV / Leanback & Fire OS No-GMS:
//   1. isAndroidTv() Leanback detector (UiModeManager.UI_MODE_TYPE_TELEVISION).
//   2. Active-gameplay KeyEvent.KEYCODE_BACK / KeyEvent.KEYCODE_BUTTON_B shield (Capacitor #762):
//      prevents East/B gamepad presses during gameplay from closing the app, instead dispatching
//      a deterministic JS CustomEvent ('wishsmith:gamepadBackShield') into the WebView.

package ai.wishsmith.chronoconsole

import android.app.UiModeManager
import android.content.Context
import android.content.res.Configuration
import android.view.KeyEvent
import com.getcapacitor.BridgeActivity

class MainActivity : BridgeActivity() {

    companion object {
        @Volatile
        var activeGameplayBackShield: Boolean = true
    }

    fun isAndroidTv(): Boolean {
        val uiModeManager = getSystemService(Context.UI_MODE_SERVICE) as? UiModeManager
        return uiModeManager?.currentModeType == Configuration.UI_MODE_TYPE_TELEVISION
    }

    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        val code = event.keyCode
        if (activeGameplayBackShield &&
            (code == KeyEvent.KEYCODE_BACK || code == KeyEvent.KEYCODE_BUTTON_B)
        ) {
            if (event.action == KeyEvent.ACTION_DOWN && event.repeatCount == 0) {
                dispatchBackShieldEventToWebView(code)
            }
            // Swallow both DOWN and UP so Capacitor #762 / Android TV back never exits mid-game
            return true
        }
        return super.dispatchKeyEvent(event)
    }

    private fun dispatchBackShieldEventToWebView(keyCode: Int) {
        val keyName = if (keyCode == KeyEvent.KEYCODE_BUTTON_B) "BUTTON_B" else "BACK"
        val isTv = isAndroidTv()
        val js = "window.dispatchEvent(new CustomEvent('wishsmith:gamepadBackShield', " +
            "{ detail: { keyCode: $keyCode, key: '$keyName', isAndroidTv: $isTv } }));"
        runOnUiThread {
            bridge?.webView?.evaluateJavascript(js, null)
        }
    }
}
