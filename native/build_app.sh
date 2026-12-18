#!/bin/bash
# Builds Vanta.app next to vanta.html. Run: bash native/build_app.sh
set -euo pipefail
cd "$(dirname "$0")/.."
python3 -I src/build.py
APP=Vanta.app; rm -rf "$APP"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
# macOS 13 is the oldest supported. With UNIVERSAL=1 it runs on Apple silicon and on Intel.
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
for A in $([ "${UNIVERSAL:-}" = 1 ] && echo arm64 x86_64 || uname -m); do
  swiftc -O -target "$A-apple-macos13.0" -framework Cocoa -framework WebKit native/main.swift -o "$T/$A"
done
lipo -create "$T"/* -output "$APP/Contents/MacOS/Vanta"
cp native/Info.plist "$APP/Contents/"
cp vanta.html "$APP/Contents/Resources/"
cp assets/Vanta.icns "$APP/Contents/Resources/"
codesign --force --deep --sign - "$APP"
echo "built $APP"
