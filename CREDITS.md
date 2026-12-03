# Credits and licences

This project combines our own work with open data and libraries. Each keeps its own licence.

## Our own work
| What | Files | Licence |
|---|---|---|
| Source code | `site/index.html`, `site/app.js`, `site/search.js`, `site/render.js`, `site/globe.js`, `site/map.js` (the MapLibre globe, its map style and colours) | MIT, see `LICENSE` |
| Route numbering, border and land-colour build scripts | `scripts/routes/*`, `scripts/borders/*`, `scripts/landcover/*` | MIT, see `LICENSE` |
| Land-colour tiles (derived data) | `site/landcover.js` | Made from the Köppen-Geiger map listed below; credit it when reusing |
| Clue content: country rows, sign and road-line specs, bollard and pole specs, language notes, hand-written search clues, route numbering rules and schematics | `site/data.js`, `site/clues.js`, `site/clues_world.js`, `site/routes.js`, `data/csv/*.csv` | CC BY 4.0, see `LICENSE-DATA` |

## Third-party data
| What | Source | Licence | Notes |
|---|---|---|---|
| Country borders and region outlines (admin-1) | [Natural Earth](https://www.naturalearthdata.com/) | Public domain | Simplified for the web. No credit required; we give it anyway. |
| Country outlines on the route maps (admin-0, 10m) | [Natural Earth](https://www.naturalearthdata.com/) | Public domain | Simplified for the web. |
| Current regions where Natural Earth is out of date, and districts used to build newer provinces | [geoBoundaries](https://www.geoboundaries.org/) gbOpen (Runfola et al. 2020) | CC BY 4.0 | **Credit required.** Shown in the About popover. Cut to the Natural Earth country outlines and simplified. |
| Districts inside each state (names and borders) | [geoBoundaries](https://www.geoboundaries.org/) gbOpen ADM2, or ADM3 for Belgium, Germany, Greece and Italy (Runfola et al. 2020) | CC BY 4.0 | **Credit required.** Shown in the About popover. Cut to our state outlines and simplified; tables in `data/csv/Districts.csv` and `District Borders.csv`. |
| District calling codes | [libphonenumber](https://github.com/google/libphonenumber) geocoding data (Google) | Apache 2.0 | Dialling prefix to place name, matched to districts by name or their largest towns. Shown in the About popover. |
| Terrain (mountain shading and colour by height) | [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) (Mapzen, AWS Open Data), from SRTM, GMTED, ETOPO1, 3DEP and other open elevation data | Free open access; attribution required | Shown in the map footer and the About popover. Fetched from AWS only for the area on screen, from zoom 2.5, while the Terrain button is on. If AWS ever limits browser use (its old service notes aimed the S3 tiles at AWS servers), [Mapterhorn](https://mapterhorn.com/) serves the same Terrarium format for web maps. |
| World base layer (countries without coverage) | [Natural Earth](https://www.naturalearthdata.com/) 10m admin-0 | Public domain | |
| Towns (name, position, population) | [GeoNames](https://www.geonames.org/) via the npm package `all-the-cities` | CC BY 4.0 | **Credit required.** Data from GeoNames, https://www.geonames.org, licensed under CC BY 4.0. |
| `all-the-cities` package (build step only) | npm | MIT | |
| Green and cream land colours on the zoomed-out globe (`site/landcover.js`) | Köppen-Geiger climate map, Rubel et al. 2016 (doi:10.1127/metz/2016/0816), as packaged in [kgcpy](https://pypi.org/project/kgcpy/) | kgcpy: BSD-3-Clause; map freely provided by the authors at koeppen-geiger.vu-wien.ac.at | **Credit given** in the map corner and About. Recoloured to the Google Maps palette by `scripts/landcover/build_landcover.py`. |
| Place search for names not on our town list (the search line's "Map" results) | [Photon](https://photon.komoot.io) by komoot, OpenStreetMap data | Free public service (fair use); data ODbL | **Credit given** in About. Asked only after a pause in typing, at most once per search. |
| Street map under the globe (roads, water, land cover, place names) | [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, served as vector tiles by [OpenFreeMap](https://openfreemap.org) in the [OpenMapTiles](https://openmaptiles.org) schema | ODbL (data), free tile service | **Credit required.** Shown in the map's corner and in About. Loaded from the internet at view time; nothing is stored in this repository. |

## Third-party libraries
| Library (files in `site/`) | Licence |
|---|---|
| [d3](https://d3js.org/) v7 | ISC |
| [MapLibre GL JS](https://maplibre.org/) v5 (`maplibre-gl.js`, `maplibre-gl.css`, licence in `maplibre-gl.LICENSE.txt`) | BSD-3-Clause |
| [country-flag-icons](https://gitlab.com/catamphetamine/country-flag-icons) | MIT |

Keep each library's licence header in its file if you copy it.

## Meta references
Clue content (bollards, utility poles, signs, language notes) was written in our own words, using these community guides as references. No text or photos were copied.

| Resource | Website | Used for |
|---|---|---|
| Plonk It | https://www.plonkit.net | Country guides; clue details and cross-checks |
| Geometas | https://www.geometas.com | Country and category meta pages; clue content and cross-checks |
| GeoCoach | https://www.geocoach.me | Bollard and utility pole guides (`scripts/meta/geocoach_2026_11.py`): front and back reflectors, post shapes, pole details |

## Route numbering references
The route numbering rules were written in our own words from public references, mainly Marcel Monterie's road numbering systems pages, Wikipedia articles on national road networks, and roads.org.uk for Great Britain. The routes are drawn by hand through real town positions; no route geometry was copied.

## Photo references
`data/csv/Visual Clue Sources.csv` lists Wikimedia Commons file paths. The images themselves are not stored here. Each keeps its own licence and author credit on its Commons page.

## AI assistance
Much of the data and code was drafted with Claude (Anthropic) and curated by the project owner. Treat clue details as learning aids and check anything important.

## Not affiliated
This is an unofficial fan project. It is not affiliated with, endorsed by or sponsored by GeoGuessr or its owners. "GeoGuessr" is a trademark of its owner and is used here only to describe what the project helps you practise.
