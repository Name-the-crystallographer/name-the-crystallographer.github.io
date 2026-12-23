# Name the Crystallographer

A browser quiz on 122 crystallographers: their first names, their faces and their work.
Plain HTML, CSS and JavaScript, with nothing to install or build. Open `index.html` to play.

## Pages

| Page | What it does |
|---|---|
| `index.html` | Main page: choose the question, set and scoring |
| `play.html` | The game. A link can set the choices, e.g. `play.html?game=face&set=bio&mode=round` |
| `gallery.html` | Every portrait, with what each person discovered |
| `person.html` | One person's full card, opened by clicking a portrait in the gallery, e.g. `person.html?id=rosalind-franklin&set=bio` |
| `credits.html` | Picture credits |

## Folders

| Folder | Contents |
|---|---|
| `portraits/` | One JPEG per person, 360 × 396 pixels |
| `data/` | `people.js` (roster and clues), `impact.js` (long texts), `credits.js` (picture credits) |
| `js/` | `common.js` is shared; the others each belong to one page. `theme.js` sets light or dark |
| `css/` | One stylesheet for all pages |
| `tools/` | `game-text.xlsx` and the script that puts its wording into the game |

## Making changes

**Wording:** edit `tools/game-text.xlsx`, then run `python tools/update-game-text.py`.

**A new portrait for someone:** replace their file in `portraits/`, then update their entry in
`data/credits.js` and `ATTRIBUTIONS.md`.

**Saving pictures:** `"keep": 1` in `data/people.js` turns off right-click, drag and long-press saving
for a portrait used by permission, licence or fair use. Leave it out for Creative Commons and
public-domain portraits, and check it whenever you replace a portrait.

**A new person:** add a line to `data/people.js`, their portrait to `portraits/`, their entries to
`data/impact.js` and `data/credits.js`, a row to `tools/game-text.xlsx`, and a line to `ATTRIBUTIONS.md`.

The contact address is in the footer of each page, in `js/common.js`, `js/credits.js` and `ATTRIBUTIONS.md`.

After any change, run `python tools/update-game-text.py`. It stamps a new version number, which makes
browsers load the new files.

## Publishing with GitHub Pages

In the repository: **Settings → Pages → Deploy from a branch → `main`, `/ (root)`**.

## Portraits

The portraits are not covered by any licence on the code. Each has its own licence, permission or
fair-use claim, listed in [ATTRIBUTIONS.md](ATTRIBUTIONS.md).
