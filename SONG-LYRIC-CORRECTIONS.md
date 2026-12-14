# Reviewed lyric corrections

The imported Pawan hai woh prabhu hamara entry contained legacy-font codes rather than readable Romanized Hindi. Its text is now Unicode Hindi with a separate Romanized Hindi section. The supplied recording link and existing page URL remain unchanged. Romanized Hindi is labeled as pronunciation-oriented text, not an English translation.

The corrected wording was cross-checked against Yeeshu Bhakti Bhajan (song 124) and the West Region songbook (song 510). Both identify words missing or garbled in the original import. Sources are linked visibly on the song page. No songwriter or recording credits were inferred.

Reviewed text lives in `src/song-lyric-corrections.json`. `scripts/apply-song-corrections.mjs` applies it after imports and before every build, including related-card and catalog metadata. `scripts/check-song-corrections.mjs` protects the reviewed text, Hindi/Romanized language labels and initial HTML from reintroducing the legacy codes.

The earlier uncommitted blanket-hiding approach was removed. This correction covers this specific song; it does not claim that the remaining imported archive has received a complete linguistic review.
