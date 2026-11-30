# Geoguessr Meta Explorer

An interactive globe for learning GeoGuessr metas. It covers the 143 countries with official GeoGuessr coverage: driving side, number plates, bollards, utility poles, road lines, language clues and regions.

**This is the `new-version-dashboard` branch: the New Version Explorer.**

| | Link | Where it lives |
|---|---|---|
| **New Version Explorer** (this branch; another, newer version, different from the original) | https://letmeguess-it.github.io/Geoguessr/new/ | `site/` on branch `new-version-dashboard` |
| Original explorer | https://letmeguess-it.github.io/Geoguessr/ | `site/` on branch `main` |

The New Version has GeoGuessr colours, a fuller Key Card, and links to the real photos of each country's plates, bollards, poles, Google car and houses on Plonk It, Geometas and GeoCoach. Work on the New Version happens on this branch; the original explorer is maintained on `main`. Do not merge this branch into `main`.

> Unofficial fan project. Not affiliated with GeoGuessr. Much of the data was drafted with AI from public information and then curated, so double-check anything important.

## What it does
- **Start screen:** three ways in (Decode a sign, the study path, Practice), each with your saved progress, plus a random country or a random look-alike pair. Click the title "World Meta Explorer" at the top to come back to it from anywhere.
- **Globe:** every covered country, coloured by driving side. Open a country and zoom in to see its region borders (states, provinces) and hover them for names and codes.
- **Key Card:** click a country for plate, language, pole, bollard and road-line drawings, plus street words, route names, letters and regions to look for.
- **Routes tab (every continent):** a simplified map of each European country's main numbered routes, with a legend showing how the numbers work: odd or even, north-south or east-west, numbered clockwise from the capital, or zones.
- **Decode search:** type what you read on a sign (a street word, route code, region, town, script, domain or calling code) and the countries, regions and towns it could be light up on the globe.
- **Regions and towns:** 2,132 region outlines matching the sheet's current provinces, and 71,000+ towns. Typing a name (or an old province name) outlines the region and drops a dot.
- **Study:** the order to learn the meta in, as ten steps in three levels (Beginner, Amateur, Pro), from driving side and scripts to poles, bollards and look-alike pairs. Each step says why it comes now and what to look at, shows example countries, and opens the matching Practice drill with its filters set. A bar shows how much of that drill you have learnt, and a Done tick marks the step.
- **Compare:** two countries side by side: plate, language, poles, bollards, road lines, warning signs, street words, letters, domain and phone code, houses and camera. Rows are marked Same or Differs, and "Differences only" hides the rest. Open it with ⇄ on a Key Card, Compare on a look-alike pair, after a wrong Practice answer, or by Shift-clicking a second country.
- **Shareable links:** the address bar holds the view, the open country, the comparison, the search and the driving-side filter, e.g. `#globe/jp?vs=jp,kr&side=l` (no `#` part = the start screen). Back and Forward step through views, countries and comparisons.
- **Look-alikes:** 99 confusable pairs across every continent (Europe 50, Asia 22, Americas 15, Africa 11, Oceania 6), each saying what splits the two. Pick a continent to see its network graph and a list of its pairs; on phones only the list shows.
- **Practice:** a quiz on the clues. You get one pole, bollard, plate or road-line drawing, or a language sample, and choose from four countries (keys 1 to 4, Enter for the next one). Wrong options come from look-alike pairs, the same continent and the same driving side. A wrong answer shows both clues side by side. You can filter by clue type, region and the 50 most-played countries. Missed questions come back sooner. Progress stays in your browser only.
- **Pole and bollard drawings:** poles for 98 countries and bollards for 86. Countries with no street poles or no standard bollard show a "none" tile, because the absence is a clue too.

## New Version Explorer (https://letmeguess-it.github.io/Geoguessr/new/)
- **Look:** GeoGuessr colours (deep indigo, teal for right-hand traffic, red for left-hand traffic), bold italic headings, a "New version" badge.
- **Fuller Key Card:** runs the full height of the map and lists every street word, route code, letter, region and sign word; click any of them to search it on the globe.
- **Sidebar:** search, the views and the GitHub link; when a country is open, a **Real photos** panel; then a highlighted **Filter** box (driving side, with Clear), a link to the official GeoGuessr site, and About & help.
- **Real photos:** per clue (number plates, bollards, utility poles, Google car and camera, houses and roofs, road lines, chevrons) links that open the photo itself on Plonk It, Geometas and GeoCoach in a new tab, plus their full country guides. 133 of 143 countries have at least one link. Data in `site/refs.js`, method in `scripts/refs/README.md`.
- **Publishing:** GitHub Pages publishes from `main` only. `main`'s Pages workflow builds the site from both branches (`main`'s `site/` at the root, this branch's `site/` under `/new/`). On this branch, `.github/workflows/publish-new-version.yml` asks `main` to rebuild after every change to `site/`. Both versions share the browser's saved Practice and Study progress, as they are on the same site.

## What's new (November 2026)
- **New layout:** the header holds only the title, centred. A sidebar on the left holds the search line (Decode), the views (Globe, Study, Look-alikes, Table, Practice), the Right / Left filter, a GeoGuessr link and About & help. Search suggestions open wider than the sidebar, over the map. On phones the sidebar turns into rows under the title.
- **GitHub link** in the sidebar (under Table) opens this repository in a new tab. The globe now opens facing Europe and Asia together instead of looking down on Europe.
- **Fuller Key Card:** the card now runs the full height of the map, and lists every street word, route code, letter, region and sign word instead of the first few plus a "+N" count. Click any of them to search it on the globe. Click the open sea or anywhere off the globe to close the card.
- **Filter and GeoGuessr link:** the Right / Left chips now sit in a highlighted Filter box (with Clear) at the bottom of the sidebar, above a link to the official GeoGuessr site (new tab) and About & help.
- **Start screen:** the site opens on three ways in (Decode a sign, the study path, Practice) with your saved progress, plus a random country or look-alike pair. The title "World Meta Explorer" brings you back to it from anywhere.
- **Compare:** two countries side by side, with every row (plate, language, poles, bollards, road lines, signs, street words, letters, houses, camera) marked Same or Differs, and a "Differences only" switch. Open it with ⇄ on a Key Card, Compare on a look-alike pair, after a wrong Practice answer, or by Shift-clicking a second country.
- **Links and Back:** the address bar now holds the view, the open country, the comparison, the search and the driving-side filter (for example `#globe/jp?vs=jp,kr&side=l`), so any state can be shared, and the browser's Back and Forward buttons step through views, countries and comparisons.
- The "Select a country & zoom in" note on the globe is gone.
- **Poles and bollards:** drawings for the 50 most-played countries, then for every remaining country a source documents. Pole coverage went from 63 to 98 countries and bollard coverage from 64 to 86. The renderer gained new shapes: metal caps, hook insulators, harp frames, paired poles, lattice poles, concrete stubs, Irish and Manx posts, and Costa Rica's three-dot boards.
- **Tabs:** new Practice and Study tabs, and the Look-alikes tab now covers every continent.
- **"None" tiles:** countries without street poles or a standard bollard now say so, instead of "Not documented yet".
- **Deploys:** the GitHub Pages workflow now uploads and deploys in two jobs, which fixed failed deploys.

## Repository layout
| Folder | What is in it |
|---|---|
| `site/` | The New Version Explorer: a static website, no build step, plus `refs.js` for the real-photo links (published under `/new/`) |
| `data/csv/` | The source tables (countries, clues, languages, regions, route numbering) |
| `scripts/routes/` | Builds `site/routes.js`, the route numbering maps |
| `scripts/meta/` | Builds `site/data.js` from the sheet tables (`build_data.py`). `americas_2026_11.py` and `africa_2026_11.py` hold the Americas and Africa clue text. The pole and bollard specs are in `geocoach_2026_11.py`, `top50_2026_11.py` and `all_gaps_2026_11.py`; run them in that order, then `build_data.py`. `meta_extra.json` holds the look-alike pairs and camera notes |
| `scripts/borders/` | Builds the country and region outlines (`site/geo.js`, `world.js`, `regions.js`); after any change to `geo.js`, run `node scripts/borders/make_geo_lite.cjs site` to rebuild `site/geo_lite.js` |
| `docs/cheatsheets/` | Beginner, Amateur and Pro cheatsheets (PDF) |
| `.github/workflows/` | `publish-new-version.yml`: asks `main` to rebuild the site when this branch's `site/` changes |

## Run it locally
```
cd site
python3 -m http.server 8000
# open http://localhost:8000
```
It first loads about 2.3 MB: country outlines only, without their finest detail (`geo_lite.js`). Regions (`geo.js`, `regions.js`) are fetched when a country is opened or the pointer rests on one, and towns (`places.js`) when the search line is used.

## Known gaps
- Osh (city), and Tuzi and Zeta in Montenegro, have no outline yet (no open border data). A few new provinces are approximated from older districts, see `scripts/borders/README.md`.
- Language clues and look-alike pairs cover every continent. Africa and Oceania have fewer pairs (11 and 6), because several countries there have Trekker-only coverage.
- Number plates are drawn samples, not photos.
- Pole and bollard drawings: no drawing yet where none of GeoCoach, Geometas or Plonk It documents one (45 countries without a pole drawing, 57 without a bollard drawing as of 2026-11-30, mostly small territories plus e.g. Switzerland, Serbia and Slovenia poles and Kenya, Ghana and the Philippines bollards). These keep their text description. Countries with no street poles or no standard bollard show a "none" tile, because the absence is itself a clue.
- No street-level search: street names repeat, so the answer is a spread of places.
- Route numbering maps cover every continent and show main routes as simplified straight lines.
- The script that generates the town list (`site/places.js`) is not in this repository yet.
- Practice and Study progress is kept in the browser (localStorage), so it does not follow you to another device and is lost if site data is cleared.
- The "50 most-played countries" come from a community log of about 43,000 country-streak rounds from 2022, so newer coverage is under-represented.

## Room for improvement
1. **Colour the globe by any clue.** A switcher next to Right / Left that recolours the globe by plate, script, pole, bollard, road-line or sign group (the groupings already exist as `LENSES` in `app.js`).
2. **Finish poles and bollards.** 45 countries still have no pole drawing and 57 no bollard drawing. None of GeoCoach, Geometas or Plonk It documents them yet. They are mostly small territories, plus e.g. Switzerland, Serbia and Slovenia poles and Kenya, Ghana and the Philippines bollards. Filling them needs our own Street View checks.
3. **More Practice clue types.** Add house styles, Google car and camera, route shields, phone area codes and region (state or province) guessing. Add a two-option "look-alike duel" mode built from the pairs.
4. **Progress that travels.** An optional sign-in or export/import, so Practice and Study progress moves between devices. Study steps could also tick themselves once a drill is, say, 80% learnt.
5. **Fresher play statistics.** Replace the 2022 frequency log with current figures, so "Top 50" and the Study order match today's coverage.
6. **More look-alike pairs.** Grow Africa and Oceania as coverage grows, and add regional pairs inside big countries (e.g. US states, Brazilian regions).
7. **Route numbering with directions.** Version 1 is done for every continent (the Key Card's Routes tab; `data/csv/Route Numbering.csv` has the European rules). Next: the rules table for the other continents, and exact route lines from OpenStreetMap.
8. **Lighter and offline.** Split the 3.9 MB town file per country, and make the site installable and usable offline on phones.
9. **Link previews.** Now that every view and comparison has its own link, add an Open Graph image and description so shared links show a preview.

## Credits
This project stands on the work of the GeoGuessr learning community. We are grateful to the following resources, whose guides informed the meta data in this explorer:

- **[Plonk It](https://www.plonkit.net)** — step-by-step country guides, used as a reference for clue details and for cross-checking.
- **[Geometas](https://www.geometas.com)** — country and category meta pages, used as a reference for clue content and for cross-checking.
- **[GeoCoach](https://www.geocoach.me)** — the bollard and utility pole meta guides, the main reference for the front-and-back bollard drawings and pole drawings.
- **[geoguessr-statistics](https://github.com/Crrrrrrr/geoguessr-statistics)** — the community country-streak frequency log, used to pick the 50 most-played countries.

All clue text in this repository is written in our own words, and the drawings are original illustrations; no text or images were copied from these sites. Please visit them for their full guides and photographs. They are independent projects and are not affiliated with this one.

## Licences
- Code: MIT (`LICENSE`).
- Clue content and tables: CC BY 4.0 (`LICENSE-DATA`). Credit "letmeguess-it".
- Map data, towns, flags and libraries keep their own licences, see `CREDITS.md`. Towns are from GeoNames (CC BY 4.0), borders from Natural Earth (public domain) and geoBoundaries (CC BY 4.0).
