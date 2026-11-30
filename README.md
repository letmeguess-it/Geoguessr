# World Meta Explorer · New Version

The New Version of the World Meta Explorer: a separate, newer site, different from the original.

| Version | Site | Branch |
|---|---|---|
| **New Version** (this branch) | [letmeguess-it.github.io/Geoguessr/new](https://letmeguess-it.github.io/Geoguessr/new/) | `new-version-dashboard` |
| Original | [letmeguess-it.github.io/Geoguessr](https://letmeguess-it.github.io/Geoguessr/) | [`main`](https://github.com/letmeguess-it/Geoguessr) |

> Unofficial fan project, not affiliated with GeoGuessr. Much of the data was drafted with AI and then curated, so double-check anything important. Do not merge this branch into `main`.

## What's new here
- **GeoGuessr colours:** deep indigo, teal for right-hand traffic, red for left-hand traffic.
- **Real photos:** open a country and the sidebar links straight to the real photos of its plates, bollards, poles, Google car, houses, road lines and chevrons on Plonk It, Geometas and GeoCoach (133 countries).
- **Fuller Key Card:** every street word, route code, letter, region and sign word, each clickable.
- **Sidebar:** search, views, GitHub, a Filter box and a link to the official GeoGuessr site.
- Plus everything in the original: globe, Decode search, Study, Practice, Look-alikes and Compare.

## Run locally
```
cd site && python3 -m http.server 8000
```

## More
- [Project notes](docs/notes.md): feature details, repository layout, known gaps and ideas.
- Real-photo links: `site/refs.js`; how they were gathered: [scripts/refs/README.md](scripts/refs/README.md).
- Publishing: GitHub Pages publishes from `main`. A change to `site/` here runs `.github/workflows/publish-new-version.yml`, which asks `main` to rebuild the site with this branch under `/new/`.

## Credits and licences
Meta references: [Plonk It](https://www.plonkit.net), [Geometas](https://www.geometas.com), [GeoCoach](https://www.geocoach.me) and [geoguessr-statistics](https://github.com/Crrrrrrr/geoguessr-statistics). Clue text is our own and the drawings are original; the Real photos panel only links to the photos on those sites. Details in [CREDITS.md](CREDITS.md).

Code: MIT ([LICENSE](LICENSE)) · Content: CC BY 4.0 ([LICENSE-DATA](LICENSE-DATA)) · Map data, towns and flags keep their own licences.
