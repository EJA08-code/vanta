#!/bin/bash
# Makes dist/Vanta-Mac.dmg: open it and drag Vanta to Applications.
set -euo pipefail
cd "$(dirname "$0")/.."
UNIVERSAL=1 bash native/build_app.sh
S=$(mktemp -d); mkdir -p dist; rm -f dist/Vanta-Mac.dmg
mv Vanta.app "$S/"; ln -s /Applications "$S/Applications"
hdiutil create -quiet -volname Vanta -srcfolder "$S" -format UDZO dist/Vanta-Mac.dmg
rm -rf "$S" vanta.html; echo "made dist/Vanta-Mac.dmg"
