#!/usr/bin/env bash
# Rebuild the site's data from data/all.json. Run from anywhere: bash build/build.sh
# Needs Node (with `npm install` run once in build/) and Python 3 with shapely (pip install shapely).
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules ] || npm install --silent
node geo.js            # all.json + Natural Earth -> docs/sayings.json, shapes, others, styles, basemap
python3 othertz.py     # gives each empty country its time zone (clock and sky)
python3 splitwater.py  # cuts the backup map's ocean into tiles (stops a band drawing across the globe)
python3 scatter.py     # places each saying's dots on towns in its country or region
python3 export_csv.py  # refreshes data/sayings.csv and data/quotes.csv for reading in a spreadsheet
echo "Done. Open docs/index.html through a local server to check, e.g. python3 -m http.server -d ../docs"
