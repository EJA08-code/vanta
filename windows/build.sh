#!/bin/bash
# Makes windows/dist/Vanta-Windows.exe, on a Mac or Linux. Run npm install in this folder first.
set -euo pipefail
cd "$(dirname "$0")"
python3 -I ../src/build.py && mv ../vanta.html .
mkdir -p res; [ -f res/icon.png ] && cp res/icon.png icon.png
npx electron-builder --win --publish never
