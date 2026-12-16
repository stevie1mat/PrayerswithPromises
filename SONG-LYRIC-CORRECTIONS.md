# Reviewed lyric corrections

The imported Pawan hai woh prabhu hamara entry contained legacy-font codes rather than readable Romanized Hindi. Its text is now Unicode Hindi with a separate Romanized Hindi section. The supplied recording link and existing page URL remain unchanged. Romanized Hindi is labeled as pronunciation-oriented text, not an English translation.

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
