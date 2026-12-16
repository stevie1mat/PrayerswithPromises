# Reviewed lyric corrections

The imported Pawan hai woh prabhu hamara entry contained legacy-font codes rather than readable Romanized Hindi. Its text is now Unicode Hindi with a separate Romanized Hindi section. The existing page URL remains unchanged. The later channel-only recording rule supersedes the original imported recording link. Romanized Hindi is labeled as pronunciation-oriented text, not an English translation.

The corrected wording was cross-checked against Yeeshu Bhakti Bhajan (song 124) and the West Region songbook (song 510). Both identify words missing or garbled in the original import. Sources are linked visibly on the song page. No songwriter or recording credits were inferred.

Reviewed text lives in `src/song-lyric-corrections.json`. `scripts/apply-song-corrections.mjs` applies it after imports and before every build, including related-card and catalog metadata. `scripts/check-song-corrections.mjs` protects the reviewed text, Hindi/Romanized language labels and initial HTML from reintroducing the legacy codes.

The earlier uncommitted blanket-hiding approach was removed. This correction covers this specific song; it does not claim that the remaining imported archive has received a complete linguistic review.

## Archive readability round — December 16, 2026 (local)

The complete archive scan covers 1,144 Hindi, 506 Malayalam and 482 English
entries, plus the 11 separate authored hymns. It detects Unicode replacement
characters, control-character/mojibake patterns, source website debris and known
Shusha/Kruti Dev patterns. A passing scan is not a complete linguistic review.

- Recovered Unicode Hindi in 122 entries (93 Shusha and 29 Kruti Dev). Conversion
  snapshots live in `src/song-encoding-corrections.json`. Stanza boundaries and
  existing URLs remain. Eight readable Romanized counterparts and one supplied
  English stanza are preserved instead of being fed through a Hindi converter.
- Repaired 55 damaged Hindi lines in `src/song-line-corrections.json`: 40 matched
  intact copies in the supplied archive; the other 15 are contextual word
  repairs, four also corroborated by public lyric sources. Per-line provenance
  distinguishes these cases. This does not certify every surrounding lyric.
- Removed source-site controls (`Download MP3`, an audio shortcode, `[clear]`)
  and non-lyrical source introductions. No song page is hidden or removed.
- Corrected script tags for seven English texts stored in the Hindi collection
  and one Bengali-script source entry. These URLs stay in their original
  collection; script labeling does not certify the source transcription.
- Added an original English meaning note for Nee ente sankethavum and an external
  matching chord-sheet resource for Swarga nattil en priyan. The English note is
  not a published English song version or a singable lyric translation.

The owner approved downloading local converters. Shusha conversion used the
pure forward mapping extracted from IndicConverter's Shusha v1.0 tool; Kruti Dev
conversion used KovaPDF's MIT-licensed Python engine. Downloaded engines remain
under the ignored `.import/font-tools/`; the website and build do not execute or
ship them. The build applies the reviewed snapshots, which also survive a source
reimport. Variant normalization handles the archive's ASCII vowel combinations,
long-i form and repetition-marker hyphens. Independent full lyric-source or
audio comparison of every song remains outside the evidence of this encoding
round; source spelling and transcription problems may still require review.

Run `npm run check:lyrics` after building. It verifies the complete scan, built
text, catalog/related first lines, preserved Romanized text and correction
snapshots. The cleanup also runs in the import/build pipeline. Private before/
after evidence is in `seo-audits/lyrics-review/`.

Converter references:
- https://www.indicconverter.in/shusha-to-unicode/
- https://github.com/KovaPDF/krutidev-unicode

## Aaradhna Ho Aaradhna — missing chorus restored (local)

The supplied Hindi source field began with Shantidata ki aaradhna and omitted
its two-line opening chorus. The same source record's Hinglish field contained
that chorus and all seven matching verse couplets. The importer had retained
only the incomplete Hindi field. The entry is the same song with an incomplete
opening, rather than evidence that all its existing verses belonged elsewhere.

Restored the Hindi chorus, retained the seven couplets in their supplied order,
separated chorus/verses, and included the matching supplied Romanized Hindi.
Normalized three plural spellings (rajaon, prabhuon and dooton). Confirmed the
opening and verse sequence against Yeshu Ke Geet and Haryana Believers
Fellowship's songbook; both references are linked on the page. Performance
arrangements and refrain repetition may vary; no new recording/writer credit
was inferred. The URL remains; the imported third-party recording is removed under the channel-only rule.

The correction snapshot and regression check preserve the opening chorus,
eight sections in each script, catalog first line, sources and rendered HTML
through subsequent builds/imports. This change is local until released.

## Channel-only recordings and renewed source audit — December 16 (local)

The archive recording fallback is removed. Imports and every build clear raw
`videoUrl` fields and attach only exact page matches from the reviewed
Prayers With Promises snapshot. All 82 snapshot recordings were checked against
public YouTube oEmbed ownership; they belong to @prayerswithpromises. Removed
1,634 raw archive recording URLs across all languages, including 1,153 in Hindi
and Malayalam. An entry without a reviewed own-channel match renders no video
link or player. Built-page checks enforce the policy and retain valid mappings.

Separated the supplied Romanized Hindi and credits from the main Hindi verses
on Jhoomte Hai Taare and Janma Hai Raja; preserved Basera credits outside the
verses. No lyric wording was invented for these structure repairs. Snapshots
live in `src/song-layout-corrections.json` and survive imports/builds.

Ente Priyan Vaanil's Malayalam field omitted the opening present in the supplied
Manglish. Restored that opening in Malayalam and aligned four stanza labels.
The existing Malayalam Christian Network source and CRF Gospel independently
corroborate it. Snapshot: `src/song-malayalam-corrections.json`. Catalog and
related-card first lines are synchronized.

The renewed reference audit covers all 1,650 Hindi/Malayalam page records:
1,616 contain lyrics and 34 are channel-video-only. Read-only source discovery
and line-containment scripts record per-page references and unresolved cases
in ignored `seo-audits/song-review/`. A title match or exact line agreement is
not proof of complete/correct lyrics, authorship, or translation quality.
Pages with unresolved wording remain available; no automatic external lyric
replacement or blanket hiding is applied.

Further source comparison repaired the broken ending refrain and merged words
in Baliyay Thiru Munpil Nalkan from intact supplied refrains and matching
Manglish, cross-checked with Way to Church's Malayalam text. Preserved its
performance order. A malformed Hindi word in Ik Aag Har Dil Mein Jalana Hai
was repaired against two intact supplied duplicates and Yeshu Ke Geet. The
per-line correction collection now contains 56 repairs.

The completed reference-screening report is in ignored
`seo-audits/song-review/REPORT.md` with all 1,650 URLs in pages.csv. 1,251
entries have all substantial existing lines present in an available reference;
299 have wording differences and 66 lack a reliably matched reference; 34
are video-only. Agreement does not establish completeness or linguistic
correctness. Build, typecheck, full content, SEO and security checks pass.
All changes in this renewed round remain local and uncommitted.
