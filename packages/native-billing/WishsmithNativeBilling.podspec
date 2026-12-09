# SPDX-FileCopyrightText: Copyright (c) 2026 Wishsmith AI
# SPDX-License-Identifier: MIT

require 'json'

package = JSON.parse(File.read(File.join(__dir__, 'package.json')))

Pod::Spec.new do |s|
  s.name = 'WishsmithNativeBilling'
  s.version = package['version']
  s.summary = package['description']
  s.license = { :type => 'MIT', :file => 'LICENSE' }
  s.homepage = 'https://wishsmith.ai'
  s.author = 'Wishsmith AI'
  s.source = { :path => '.' }
  s.source_files = 'ios/Plugin/**/*.{swift,h,m,c,cc,mm,cpp}'
  s.ios.deployment_target = '26.0'
  s.swift_version = '6.0'
  s.dependency 'Capacitor'
  s.frameworks = 'StoreKit', 'CoreHaptics', 'AVFoundation', 'GameController'
end
