"""
Puts the wording in tools/game-text.xlsx into the game, then stamps a new version.

    python tools/update-game-text.py

Column B goes to data/people.js, column C to data/impact.js. Empty cells keep the
current text. Run it after ANY change to the site, even with no new wording: the
new version number makes browsers fetch the changed files instead of old copies.

Needs: pip install openpyxl
"""
import json, re
from datetime import datetime
from pathlib import Path
from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parent.parent
PEOPLE, IMPACT = ROOT / "data/people.js", ROOT / "data/impact.js"

def read(path):
    """Split a data file into its opening (comment and 'window.X = ') and its JSON."""
    text = path.read_text(encoding="utf-8")
    start = re.search(r"^window\.\w+ = ", text, re.M).end()
    return text[:start], json.loads(text[start:].rstrip().rstrip(";"))

def write(path, text):
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)

def dump(x): return json.dumps(x, ensure_ascii=False)

people_head, people = read(PEOPLE)
impact_head, impact = read(IMPACT)
by_name = {p.get("fn") or p["f"] + " " + p["l"]: p for p in people}

changed = 0
for row in load_workbook(ROOT / "tools/game-text.xlsx")["Game text"].iter_rows(min_row=2, values_only=True):
    name, clue, long_text = (str(v or "").strip() for v in (tuple(row) + (None,) * 3)[:3])
    if not name: continue
    p = by_name.get(name)
    if not p:
        print("Not in the game (row ignored):", name); continue
    key = p.get("w") or p["f"] + " " + p["l"]
    if clue and p["b"] != clue: p["b"] = clue; changed += 1
    if long_text and impact.get(key) != long_text: impact[key] = long_text; changed += 1

if changed:
    write(PEOPLE, people_head + "[\n" + ",\n".join(map(dump, people)) + "\n];\n")
    write(IMPACT, impact_head + "{\n" + ",\n".join(dump(k) + ": " + dump(v) for k, v in sorted(impact.items())) + "\n};\n")

version = datetime.now().strftime("%Y%m%d%H%M")
for page in ROOT.glob("*.html"):
    html = page.read_text(encoding="utf-8")
    write(page, re.sub(r"(Version |\?v=)\d{12}", lambda m: m.group(1) + version, html))

print(changed, "text changes applied. Version", version)
