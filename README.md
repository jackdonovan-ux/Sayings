# Sayings

An interactive globe of idioms and proverbs, written across the places they come from, under a sky that follows the real sun. Live at sayings.world (once the domain is set up).

## What's where

| Folder | What it is | Edit it? |
|---|---|---|
| `docs/` | The website itself. GitHub Pages serves this folder as it is. No build step to view it. | Only `docs/app.js` (code) and `docs/index.html` (layout and styles). The `.json` files in here are generated: don't edit them by hand. |
| `data/all.json` | **The master list** of every saying and quote: text, meaning, word for word, region, notes, sources, themes, and whether it's in V1 (`v1: true`). | Yes. This is the one place content changes. |
| `data/sayings.csv`, `data/quotes.csv` | Spreadsheet views of `all.json`, regenerated on every build. | No. Read them, sort them, but changes made here are overwritten. |
| `build/` | The scripts that turn `all.json` into the site's data, plus the map sources (Natural Earth shapes, the map styles, a list of towns). | Rarely. |

## Change, add or remove a saying

1. Edit `data/all.json`. Copy an existing saying as a template. Set `"v1": true` to show it, `false` to keep it but hide it. A saying tied to somewhere smaller than its country gets `"region"` (the name shown on the card), `"xy"` ([longitude, latitude]) and `"reach"` (km).
2. Run the build: `bash build/build.sh`
   - Needs Node and Python 3. First time only: `pip3 install shapely`. The script installs its one Node package itself.
3. Check it locally: `python3 -m http.server -d docs`, then open http://localhost:8000
4. Commit and push. The live site updates within a minute or two.

## Settings at the top of `docs/app.js`

- `formEndpoint`: the form service's URL (Formspree or similar). Empty means both forms say "Preview only" and send nothing.
- `lights`: `"words"` (default) or `"scatter"` (dots).
- `accent`: `"plumstar"` (plum by day, starlight at night).
- `borders`: `false`, deliberately. The sayings make the places.

## Going live on sayings.world

1. Push this folder to a new GitHub repo.
2. Repo Settings → Pages → Deploy from a branch → `main`, folder `/docs`.
3. Custom domain: `sayings.world`. GitHub adds a `docs/CNAME` file. Then add GitHub's DNS records at the domain registrar and tick "Enforce HTTPS" once it's offered.
4. First live check: the real map tiles (OpenFreeMap) have never been seen in the preview, which always used the plainer backup map. Look at it by day and night, on a laptop and a phone.

## Credits that must stay visible

Map: OpenFreeMap, OpenMapTiles, OpenStreetMap contributors; Natural Earth (backup map). MapLibre GL JS (licence in `docs/vendor/`). Fonts: Newsreader and Geist (Open Font License).

## Notes

- Submissions don't go anywhere until `formEndpoint` is set. They're reviewed weekly before anything is added to `all.json`.
- The rebuild is deterministic: running it twice gives the same files.
- The content sheet used during design is now a read-only snapshot. `all.json` is the master.
