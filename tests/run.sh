#!/bin/bash
# Runs every setup path in WebKit against a pretend Notion. A small window shows while it runs. Nothing is saved.
set -euo pipefail
cd "$(dirname "$0")/.."
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
python3 -I tests/page.py "$T" & swiftc -O tests/wk.swift -o "$T/wk" -framework AppKit -framework WebKit &
{ sed -n '/^enum NotionGate/,/^}/p' native/main.swift; cat tests/gate.swift; } > "$T/main.swift"; swiftc "$T/main.swift" -o "$T/gate" & wait
"$T/gate"
"$T/wk" "$T" flows.js "" ob look fx cripto options standard blank other expired oldBackup | tee "$T/out.txt"
[ "$(grep -c '"errs":\[\]' "$T/out.txt")" = 10 ] && ! grep -q FAIL "$T/out.txt" && echo "All passed"
