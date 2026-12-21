#!/bin/bash
set -eu
cd "$(dirname "$0")"
bash app-icon.sh
node bundle.js
target="$PWD/Build/小对.app"
mkdir -p "$target/Contents/MacOS" "$target/Contents/Resources"
swiftc -parse-as-library -target arm64-apple-macosx14.0 -module-cache-path "${HEGAO_CACHE:-$PWD/Build/Modules}" Shell.swift Agents.swift Discovery.swift Delivery.swift -o "$target/Contents/MacOS/小对"
cp Info.plist "$target/Contents/Info.plist"
cp Build/XiaoduiCloud.icns Build/Studio.html "$target/Contents/Resources/"
plutil -lint "$target/Contents/Info.plist"
codesign --force --sign - "$target"
codesign --verify --strict --verbose "$target"
"$target/Contents/MacOS/小对" --self-test
codesign --verify --strict --verbose "$target"
