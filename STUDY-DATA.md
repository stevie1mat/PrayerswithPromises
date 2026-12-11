# Study data

Everything the `/read` Study and Map tabs show lives in `public/study/` and
`public/geo/` as static JSON, fetched on demand and memoised in
`src/study.ts`. There is no API key, no paid service and no runtime call to a
third party: the site works from a clone with no network.

## What ships

| Data | Path | Source | Licence | Coverage | Size |
|---|---|---|---|---|---|
| Cross references | `public/study/xref/<book>.json` | [OpenBible.info cross references](https://www.openbible.info/labs/cross-references) | CC BY 4.0 | 250,373 refs over 1,189 chapters (12 per verse, votes > 0) | 7.7 MB |
| Commentary | `public/study/commentary/<source>/<book>/<chapter>.json` | [HelloAO free-use Bible API](https://bible.helloao.org) (Matthew Henry, Jamieson-Fausset-Brown) | Public domain / CC PDM 1.0 | Henry 1,166 chapters; JFB 1,187 | 47 MB |
| Places | `public/study/places/<book>.json` | [OpenBible Bible Geocoding](https://github.com/openbibleinfo/Bible-Geocoding-Data) | CC BY 4.0 | 852 chapters, 1,278 distinct places | 0.5 MB |
| Map place index | `public/geo/places.json` | merged from Places | CC BY 4.0 | 1,099 names, 5,220 chapter references | 185 KB |
| People | `public/study/people/<book>.json` | [STEPBible TIPNR](https://github.com/STEPBible/STEPBible-Data) | CC BY 4.0 | 1,063 chapters, 3,065 individuals | 1.1 MB |
| Dictionary | `public/study/dict/<a-z>.json` + `index.json` | Easton's Bible Dictionary (1897) via [getBible](https://dictionaries.getbible.net) | Public domain | 3,963 entries | 2.0 MB |
| Book introductions | `public/study/intros.json` | written for YourBible | ours | all 66 books | 44 KB |
| Timeline | `public/study/events.json` | written for YourBible | ours | 157 events, Genesis to Revelation | 36 KB |
| Gospel harmony | `public/study/harmony.json` | written for YourBible | ours | 87 events in the life of Christ | 8 KB |
| Study questions | `public/study/questions/<book>.json` | written for YourBible | ours | 778 chapters (55 books), 1,556 questions | 356 KB |
| Base map | `public/geo/land.geojson`, `rivers.geojson` | [Natural Earth](https://www.naturalearthdata.com) 1:50m | Public domain | world coastlines and rivers | 2.4 MB |
| Fonts | `public/fonts/*.woff2` | Google Fonts (Outfit, Figtree, JetBrains Mono, Newsreader) | SIL Open Font License | latin subset, 12 faces | 548 KB |

## Schemas

```jsonc
// xref/john.json
{"book":"john","name":"John","chapters":{"3":{"16":[{"to":"Rom.5.8","votes":999}]}}}

// commentary/henry/john/3.json
{"book":"john","source":"henry","chapter":3,"units":[{"from":0,"to":0,"text":"<p>…</p>"},
                                                   {"from":1,"to":21,"text":"<p>…</p>"}]}

// places/john.json
{"book":"john","chapters":{"3":{"places":[{"name":"Jerusalem","type":"settlement",
  "lonlat":"35.23,31.78","approximate":false}]}}}

// people/john.json
{"book":"john","chapters":{"3":{"people":[{"name":"Nicodemus","id":"Nicodemus@John.3.1",
  "description":"A Pharisee who visited Jesus by night.","refs":["John.3.1-2"]}]}}}

// dict/a.json  (index.json maps lowercased headwords to their letter file)
{"aaron":{"term":"Aaron","body":"…"}}

// events.json — refs are OSIS, ranges allowed
[{"id":"exodus","title":"The Exodus","date":"c. 1446 BC","era":"Egypt and the wilderness",
  "summary":"…","refs":["Exod.12.31-Exod.14.31"]}]
```

Commentary units are anchored at the **first verse** of a passage, not one per
verse. `src/study.ts` exposes `parseRef`, `coversChapter`, `refLabel` and
`hrefForRef` for the OSIS strings used throughout these files.

## Regenerating

Scripts are committed; each caches its download in `/tmp` (or `$TMPDIR`) so a
second run is offline. None of them need credentials.

```sh
node scripts/study/build-refs.mjs /path/to/cross_references.txt   # download the zip from openbible.info first
node scripts/study/build-commentary.mjs                          # HelloAO, both sources (about 4 min)
node scripts/study/split-commentary.mjs                          # per-book → per-chapter
node scripts/study/build-places.mjs
node scripts/study/build-place-index.mjs  # rebuild public/geo/places.json for /map
node scripts/study/build-people.mjs
node scripts/study/build-dict.mjs
```

The hand-written datasets (`intros.json`, `events.json`, `harmony.json`,
`questions/`) are edited directly.

## Known gaps

- **Henry** has no material for Song of Solomon and 23 chapters (2 Samuel 23–24,
  Jonah 2–4, Matthew 19–28); **JFB** is missing Mark 15 and Psalm 146. The
  panel says so instead of showing an empty section.
- **Questions** cover 55 of 66 books; the missing ones (Numbers, 1–2 Samuel,
  1–2 Kings, 1–2 Chronicles, Job, Isaiah, Jeremiah, Ezekiel) simply hide the
  section until they are written.
- **Places** exist for 852 chapters; chapters with no geography (Genesis 1,
  Psalm 23) show an empty-state message.
- Not yet included: Doré/Schnorr chapter art, word-level Strong's tagging
  (STEPBible TAGNT/TAHOT, CC BY 4.0), textual variants and archaeology notes.

## Attribution

The Study panel carries a "Sources & licences" disclosure with these lines; if
you reuse the data elsewhere, keep them:

- Cross references and place coordinates — OpenBible.info, CC BY 4.0.
- People — STEPBible TIPNR, CC BY 4.0.
- Commentary and dictionary — public domain.
- Base map — Natural Earth, public domain.
