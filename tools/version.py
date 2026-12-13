#!/usr/bin/env python3
"""Sæt versionsnummer på alle CSS- og JS-filer i HTML-siderne.

Browsere gemmer filerne i op til 10 minutter. Uden versionsnummer kan en browser blande
nye og gamle moduler, og så går siden i stå (fx "Genererer din gave…").
Versionen er et hash af filernes indhold, så den kun skifter, når noget er ændret.

Kør efter hver ændring:   python3 tools/version.py
Tjek (bruges i CI):      python3 tools/version.py --check
"""
import hashlib, json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGES = ["index.html", "lav.html", "gave.html", "checkin.html", "handelsbetingelser.html", "privatliv.html"]
assets = sorted(p for p in (ROOT / "assets").iterdir() if p.suffix in (".js", ".css"))
h = hashlib.sha1()
for p in assets:
    h.update(p.name.encode()); h.update(p.read_bytes())
v = h.hexdigest()[:8]

modules = [p.name for p in assets if p.suffix == ".js" and p.name != "qrcode.js"]
imap = json.dumps({"imports": {f"./assets/{m}": f"./assets/{m}?v={v}" for m in modules}}, indent=1, ensure_ascii=False)
block = f'<!-- version:start (tools/version.py) -->\n<script type="importmap">\n{imap}\n</script>\n<!-- version:end -->\n'

changed = []
for name in PAGES:
    path = ROOT / name
    s = path.read_text()
    new = re.sub(r'(href|src)="assets/([\w.-]+\.(?:css|js))(?:\?v=\w+)?"', lambda m: f'{m[1]}="assets/{m[2]}?v={v}"', s)
    new = re.sub(r'<!-- version:start.*?<!-- version:end -->\n', "", new, flags=re.S)
    i = new.index("<script")  # importmap skal stå før det første script
    new = new[:i] + block + new[i:]
    if new != s:
        changed.append(name)
        if "--check" not in sys.argv:
            path.write_text(new)

if "--check" in sys.argv and changed:
    sys.exit(f"Versionsnumre er forældede i {', '.join(changed)}. Kør: python3 tools/version.py")
print(f"version {v}" + (f", opdaterede {', '.join(changed)}" if changed and "--check" not in sys.argv else ""))
