"""Builds the app's page with a pretend Notion in front of it. Usage: page.py <folder>"""
import pathlib, shutil, subprocess, sys, tempfile
root = pathlib.Path(__file__).resolve().parent.parent
out = pathlib.Path(sys.argv[1])
with tempfile.TemporaryDirectory() as t:
    for d in ("src", "assets"):
        shutil.copytree(root / d, pathlib.Path(t) / d)
    subprocess.run([sys.executable, "-I", f"{t}/src/build.py"], check=True, stdout=subprocess.DEVNULL)
    html = (pathlib.Path(t) / "vanta.html").read_text(encoding="utf-8")
start = "<script>\n'use strict';"
assert html.count(start) == 1
html = html.replace(start, "<script>" + (root / "tests/mock.js").read_text(encoding="utf-8") + "</script>\n" + start)
(out / "page.html").write_text(html, encoding="utf-8")
for f in ("t.js", "flows.js", "big.js"):
    shutil.copy(root / "tests" / f, out)
