# Real-photo links (`site/refs.js` on branch `new-version-dashboard`, New Version Explorer)

The explorer draws plates, bollards, poles and road lines from descriptions. `site/refs.js` adds links that open the real
photos on three community guides, per country and per clue. No photos are copied; the site only links to them.

## Format
`window.REFS = {pk: {...}, gm: {...}, gc: {...}}`, keyed by our country code (`UK` for the United Kingdom).
Each value is `site-slug:entries`, entries comma-separated: a category letter, then the anchor.

| Letter | Clue |
|---|---|
| p | number plates |
| b | bollards |
| o | utility poles |
| c | Google car and camera |
| h | houses and roofs |
| r | road lines |
| v | chevrons |

| Key | Site | Link built in `app.js` (`refLinks`) |
|---|---|---|
| pk | Plonk It | `https://www.plonkit.net/<slug>#<tip id>` (4-character tip anchor on the country guide) |
| gm | Geometas | `https://www.geometas.com/metas/detail/<uuid>/` (one photo per page) |
| gc | GeoCoach | `https://www.geocoach.me/theory/<slug>/identify#feature-<id>`; `<id>@n` = `https://www.geocoach.me/theory/meta/<page n>#feature-<id>` with pages `bollards, poles, license-plate, chevron` |

At most two links per clue per site.

## How it was gathered (2026-11-30)
- **Plonk It:** each country guide loaded in the browser; every tip block (`div` with a 4-character id and an image)
  was classified by its image file name (`tr_bollard.png`, `tr_licenceplate.png`, `tr_gen4car.png`, …), else by its text.
- **Geometas:** the pre-rendered country pages (`/metas/countries/<slug>/`, multi-word slugs use underscores);
  each meta's text was classified by keyword (bollard, pole, plate, car/camera/generation, chevron, house/roof, lines).
- **GeoCoach:** the JSON embedded in each `/theory/<slug>/identify` page (`script#vike_pageContext`), using each
  feature's `l1_feature_type` (Road Bollards, Utility Poles, Private/Commercial, Google Car, Roof Style, Lane Lines, Chevrons);
  the `/theory/meta/*` pages fill countries whose page lists nothing.

Countries with no link from any site: Afghanistan, Åland, Armenia, Aruba, Belize, Georgia, Kosovo, Maldives, Midway,
Palestine (Geometas plate only), Paraguay (GeoCoach only) and a few small territories.
