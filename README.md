# Geoguessr Meta Explorer

An interactive globe for learning GeoGuessr metas. It covers the 143 countries with official GeoGuessr coverage: driving side, number plates, bollards, utility poles, road lines, language clues and regions.

https://letmeguess-it.github.io/Geoguessr/

> Unofficial fan project. Not affiliated with GeoGuessr. Much of the data was drafted with AI from public information and then curated, so double-check anything important.

## What it does
- **Globe:** every covered country, coloured by driving side. Open a country and zoom in to see its region borders (states, provinces) and hover them for names and codes; the search line sits in the header.
- **Key Card:** click a country for plate, language, pole, bollard and road-line drawings, plus street words, route names, letters and regions to look for.
- **Routes tab (every continent):** a simplified map of each European country's main numbered routes, with a legend showing how the numbers work: odd or even, north-south or east-west, numbered clockwise from the capital, or zones.
- **Decode search:** type what you read on a sign (a street word, route code, region, town, script, domain or calling code) and the countries, regions and towns it could be light up on the globe.
- **Regions and towns:** 2,132 region outlines matching the sheet's current provinces, and 71,000+ towns. Typing a name (or an old province name) outlines the region and drops a dot.

## Repository layout
| Folder | What is in it |
|---|---|
| `site/` | The explorer: a static website, no build step |
| `data/csv/` | The source tables (countries, clues, languages, regions, route numbering) |
| `scripts/routes/` | Builds `site/routes.js`, the route numbering maps |
| `scripts/meta/` | Builds `site/data.js` from the sheet tables (`build_data.py`); `americas_2026_11.py` and `africa_2026_11.py` hold the Americas and Africa clue text written into the tables |
| `scripts/borders/` | Builds the country and region outlines (`site/geo.js`, `world.js`, `regions.js`); after any change to `geo.js`, run `node scripts/borders/make_geo_lite.cjs site` to rebuild `site/geo_lite.js` |
| `docs/cheatsheets/` | Beginner, Amateur and Pro cheatsheets (PDF) |
| `.github/workflows/` | Publishes `site/` to GitHub Pages |

## Run it locally
```
cd site
python3 -m http.server 8000
# open http://localhost:8000
```
It first loads about 2.3 MB: country outlines only, without their finest detail (`geo_lite.js`). Regions (`geo.js`, `regions.js`) are fetched when a country is opened or the pointer rests on one, and towns (`places.js`) when the search line is used.

## Known gaps
- Osh (city), and Tuzi and Zeta in Montenegro, have no outline yet (no open border data). A few new provinces are approximated from older districts, see `scripts/borders/README.md`.
- Language clues cover every continent. Look-alike pairs are Europe only.
- Number plates are drawn samples, not photos.
- Pole and bollard drawings: no drawing yet where none of GeoCoach, Geometas or Plonk It documents one (45 countries without a pole drawing, 57 without a bollard drawing as of 2026-11-30, mostly small territories plus e.g. Switzerland, Serbia and Slovenia poles and Kenya, Ghana and the Philippines bollards). These keep their text description. Countries with no street poles or no standard bollard show a "none" tile, because the absence is itself a clue.
- No street-level search: street names repeat, so the answer is a spread of places.
- Route numbering maps cover every continent and show main routes as simplified straight lines.
- The script that generates the town list (`site/places.js`) is not in this repository yet.

## Room for improvement
1. **Complete the meta for every country.** Populate the visual clues, such as utility poles, bollards, road lines and signs, for all covered countries. Many countries still show "Not documented yet" for one or more of these.
2. **Add route numbering with directions.** Version 1 done for every continent: the Key Card's Routes tab (`data/csv/Route Numbering.csv` has the European rules). Next: the rules table for the other continents, and exact route lines from OpenStreetMap.

## Credits
This project stands on the work of the GeoGuessr learning community. We are grateful to the following resources, whose guides informed the meta data in this explorer:

- **[Plonk It](https://www.plonkit.net)** — step-by-step country guides, used as a reference for clue details and for cross-checking.
- **[Geometas](https://www.geometas.com)** — country and category meta pages, used as a reference for clue content and for cross-checking.
- **[GeoCoach](https://www.geocoach.me)** — the bollard and utility pole meta guides, the main reference for the front-and-back bollard drawings and pole drawings.

All clue text in this repository is written in our own words, and the drawings are original illustrations; no text or images were copied from these sites. Please visit them for their full guides and photographs. They are independent projects and are not affiliated with this one.

## Licences
- Code: MIT (`LICENSE`).
- Clue content and tables: CC BY 4.0 (`LICENSE-DATA`). Credit "letmeguess-it".
- Map data, towns, flags and libraries keep their own licences, see `CREDITS.md`. Towns are from GeoNames (CC BY 4.0), borders from Natural Earth (public domain) and geoBoundaries (CC BY 4.0).
