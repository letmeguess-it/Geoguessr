# World Meta Explorer

An interactive globe for learning GeoGuessr metas across all 143 countries with official coverage.

| Version | Site | Branch |
|---|---|---|
| Original | [letmeguess-it.github.io/Geoguessr](https://letmeguess-it.github.io/Geoguessr/) | `main` |
| New Version | [letmeguess-it.github.io/Geoguessr/new](https://letmeguess-it.github.io/Geoguessr/new/) | [`new-version-dashboard`](https://github.com/letmeguess-it/Geoguessr/tree/new-version-dashboard) |

> Unofficial fan project, not affiliated with GeoGuessr. Much of the data was drafted with AI and then curated, so double-check anything important.

## Features
- **Globe:** a real street map in GeoGuessr's colours (MapLibre, OpenStreetMap data): a globe zoomed out, a flat street map zoomed in; filter by driving side; zoom in for regions and towns.
- **Key Card:** plates, language, poles, bollards, road lines, street words, regions and route numbering for each country.
- **Real photos:** open a country and the Key Card's Photos tab (next to Routes) has a sub-tab per clue (plates, bollards, poles, Google car, houses, road lines, chevrons, full guides) linking straight to the real photos on Plonk It, Geometas and GeoCoach (133 countries).
- **Decode search:** type what you read on a sign and the matching countries, regions and towns light up.
- **Study, Practice, Look-alikes:** a 10-step learning path, a clue quiz, and 99 confusable pairs.
- **Compare and share:** two countries side by side; every view has its own link.

## Known gaps
- **Google sign-in is a placeholder.** The "Sign in with Google" button (bottom of the sidebar, above GeoGuessr) is there so you can later track your Practice and Study progress across devices, but there is no real sign-in yet. Until then, progress is saved in your browser only and is lost if site data is cleared.
- More gaps and ideas, including the Room for improvement list, are in the [project notes](docs/notes.md).

## Run locally
```
cd site && python3 -m http.server 8000
```

## More
- [Project notes](docs/notes.md): feature details, what's new, repository layout, known gaps and ideas.
- Real-photo links: `site/refs.js`; how they were gathered: [scripts/refs/README.md](scripts/refs/README.md).
- Publishing: `.github/workflows/pages.yml` builds `main`'s `site/` at the root and `new-version-dashboard`'s `site/` under `/new/`.

## Credits and licences
Meta references: [Plonk It](https://www.plonkit.net), [Geometas](https://www.geometas.com), [GeoCoach](https://www.geocoach.me) and [geoguessr-statistics](https://github.com/Crrrrrrr/geoguessr-statistics). Clue text is our own and the drawings are original; the Real photos panel only links to the photos on those sites. Details in [CREDITS.md](CREDITS.md).

Code: MIT ([LICENSE](LICENSE)) · Content: CC BY 4.0 ([LICENSE-DATA](LICENSE-DATA)) · Map data, towns and flags keep their own licences.
