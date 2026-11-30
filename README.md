# World Meta Explorer

An interactive globe for learning GeoGuessr metas across all 143 countries with official coverage.

| Version | Site | Branch |
|---|---|---|
| Original | [letmeguess-it.github.io/Geoguessr](https://letmeguess-it.github.io/Geoguessr/) | `main` |
| New Version | [letmeguess-it.github.io/Geoguessr/new](https://letmeguess-it.github.io/Geoguessr/new/) | [`new-version-dashboard`](https://github.com/letmeguess-it/Geoguessr/tree/new-version-dashboard) |

> Unofficial fan project, not affiliated with GeoGuessr. Much of the data was drafted with AI and then curated, so double-check anything important.

## Features
- **Globe:** countries coloured by driving side; zoom in for regions and towns.
- **Key Card:** plates, language, poles, bollards, road lines, street words, regions and route numbering for each country.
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
- Publishing: `.github/workflows/pages.yml` builds `main`'s `site/` at the root and `new-version-dashboard`'s `site/` under `/new/`.

## Credits and licences
Meta references: [Plonk It](https://www.plonkit.net), [Geometas](https://www.geometas.com), [GeoCoach](https://www.geocoach.me) and [geoguessr-statistics](https://github.com/Crrrrrrr/geoguessr-statistics). Clue text is our own and the drawings are original; no text or images were copied. Details in [CREDITS.md](CREDITS.md).

Code: MIT ([LICENSE](LICENSE)) · Content: CC BY 4.0 ([LICENSE-DATA](LICENSE-DATA)) · Map data, towns and flags keep their own licences.
