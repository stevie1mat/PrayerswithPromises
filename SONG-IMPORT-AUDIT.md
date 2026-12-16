# Song content import

Source: https://github.com/ImageGrabber/quiz-master-admin-boost

- english: 481 complete song pages
- malayalam: 475 complete song pages
- hindi: 1141 complete song pages
- 152 incomplete, mislabeled or unstructured records excluded.
- 226 duplicate records merged.

Primary lyric fields and same-record Malayalam-script/Manglish counterparts are imported. Secondary cross-language translation fields were omitted because sampled records contain unrelated songs. Song language labels follow the source and require editorial review; no new translations, writers, dates, song meanings or channel ownership claims were invented. Unstructured scraped-blog records were inspected and excluded pending editorial extraction of their mixed prose, chords and download promotions. This import does not classify the source archive as public domain. Source recording URLs are not published. Only reviewed Prayers With Promises channel matches can appear on a song page. Existing hymn and channel pages remain unchanged.

Private per-record provenance and exclusions: .import/song-import-manifest.json. Re-run with node scripts/import-songs.mjs after placing source JSON files in .import/quiz-master-src/src/data/.
