#!/usr/bin/env bash
# SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
# SPDX-License-Identifier: MIT OR Apache-2.0
#
# Turnkey 1-Command M6 16 GB Mac mini + USB-C 20Gbps iPad 10th Gen (4 GB A14) QA Lab Bootstrap
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"
AVD_NAME="${WISHSMITH_FIRETV_AVD:-Wishsmith_FireTV_2GB_API35}"

echo "=== Wishsmith AI — M6 Mac mini 24/7 Apple QA Lab Bootstrap ==="
echo "Repo: ${REPO_ROOT}"

# 1. Verify Apple Silicon host & unified memory
ARCH="$(uname -m)"
MEM_BYTES="$(sysctl -n hw.memsize 2>/dev/null || echo 17179869184)"
MEM_GB="$((MEM_BYTES / 1024 / 1024 / 1024))"
echo "[1/5] Host architecture: ${ARCH} | Unified Memory: ${MEM_GB} GB (Guard ceiling: 11.5 GB sequential)"

# 2. Verify Xcode 26+ & iOS SDK
if ! command -v xcodebuild >/dev/null 2>&1; then
  echo "ERROR: Xcode not found. Install Xcode 26+ from the Mac App Store and run xcode-select --install." >&2
  exit 1
fi
XCODE_VER="$(xcodebuild -version | head -n 1)"
echo "[2/5] Detected ${XCODE_VER}"
xcodebuild -showsdks | grep -i iphoneos || echo "WARN: iOS SDK not listed yet; open Xcode once to finish platform install."

# 3. Detect USB-C tethered iPad 10th Gen (4 GB A14) via devicectl
echo "[3/5] Scanning USB-C tethered Apple devices (xcrun devicectl list devices)..."
if xcrun devicectl list devices 2>/dev/null | tee /tmp/wishsmith_devicectl_devices.txt | grep -qi "iPad"; then
  echo "      iPad detected over USB-C!"
else
  echo "WARN: No iPad detected yet. Plug in the ZeroneTeck 20Gbps USB-C cable, unlock iPad, and tap 'Trust This Computer'."
fi

# 4. Enable Safari WebDriver for Stage A (iPad) & Stage B (macOS Safari 26 WebGPU)
echo "[4/5] Enabling safaridriver..."
safaridriver --enable || echo "NOTE: If prompted, run 'sudo safaridriver --enable' once with your macOS password."

# 5. Check Android SDK / 2 GB Fire TV Stick Leanback AVD for Stage C
echo "[5/5] Checking Android SDK & 2 GB Leanback AVD (${AVD_NAME})..."
ANDROID_HOME="${ANDROID_HOME:-${HOME}/Library/Android/sdk}"
if [[ -x "${ANDROID_HOME}/emulator/emulator" ]]; then
  echo "      Android Emulator found at ${ANDROID_HOME}/emulator/emulator"
  if ! "${ANDROID_HOME}/emulator/emulator" -list-avds | grep -qx "${AVD_NAME}"; then
    echo "      Creating ${AVD_NAME} (2 GB RAM Leanback TV profile)..."
    if [[ -x "${ANDROID_HOME}/cmdline-tools/latest/bin/avdmanager" ]]; then
      echo "no" | "${ANDROID_HOME}/cmdline-tools/latest/bin/avdmanager" create avd \
        --name "${AVD_NAME}" \
        --package "system-images;android-35;android-tv;arm64-v8a" \
        --device "tv_1080p" || echo "WARN: Install system-images;android-35;android-tv;arm64-v8a via sdkmanager for Stage C."
    fi
  fi
else
  echo "WARN: Android SDK not found at ${ANDROID_HOME}. Stage C will run in dry-check mode until Android Studio CLI tools are installed."
fi

echo "=== Launching 24/7 Sequential Apple QA Daemon (<= 11.5 GB RAM Guard) ==="
cd "${REPO_ROOT}"
exec node "${SCRIPT_DIR}/apple_24x7_qa_daemon.mjs" "$@"
