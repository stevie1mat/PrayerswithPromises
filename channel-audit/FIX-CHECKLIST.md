# Live channel SEO fixes — December 10, 2026

Authorized by the user to control Brave and fix channel SEO. Verified the signed-in channel ID before editing: `UCLYAvOLIC0vYV9mnIaqXLXQ`. Used existing YouTube Studio session; no vidIQ connection was necessary.

## Google visibility: actual browser evidence

Checked Google with English/Canada parameters and `pws=0`; footer stated results were not personalized. Rankings can still vary with location, device, and time. Positions below count standard linked web results, excluding AI overviews, video carousels, advertisements, and questions.

| Query | Observed result | Evidence |
|---|---|---|
| `"Prayers With Promises"` | Channel first; several channel videos also listed | `google-exact-query.json` |
| `Prayers With Promises youtube` | Channel Shorts tab second, after the similar-name Prayer With Promise channel | `google-youtube-query.json` |
| `Prayers With Promises` | General prayer resources; channel absent from captured first-page web results | `google-brand-query.json` |

Conclusion: the channel is indexed. The plain-query problem is brand/topic ambiguity in these results, not complete Google invisibility. The brand-plus-YouTube result showed an older channel description and counters. Do not attribute these rankings to changes made minutes earlier or promise when snippets will refresh.

## Published and independently verified

- [x] Replaced stale channel description with accurate brand-first Malayalam/Hindi song and prayer copy. Public verification: `public-after-description.json`; exact intended text: `description.txt`.
- [x] Replaced five generic/misaligned channel keywords with ten accurate brand and content terms. Public verification: `public-after-keywords.json`.
- [x] Added concise channel attribution to `fFNY9HPSQVc`; preserved every existing lyric line and hashtag. Public verification: `sample-video-public-after.json`; before/after: `sample-video-description-change.json`.
- [x] Cleaned `znlsONJQcRc` title and replaced unrelated Malayalam sermon hashtags with an accurate prayer summary and relevant hashtags. Public verification: `prayer-video-public-after.json`; original: `prayer-video-before.json`.
- [x] Fixed malformed `_RWawm8qol0` song title and added readable context/brand attribution. Preserved both Malayalam and romanized lyric blocks verbatim. Public verification: `song-video-public-after.json`; original: `song-video-before.json`.
- [x] Replaced keyword-list descriptions on `CKMArYB7ohk`, `9nd7PC9ftW8`, `gd0_LkfvhAs`, and `A3PaBdHfNls` with readable, song-specific descriptions and three relevant hashtags. Public verification: `recent-songs-public-final.json`; original: `recent-songs-before.json`.
- [x] Corrected the five recent Malayalam songs' category from People & Blogs to Music. Independently verified each category on public watch pages: `sample-public-category.json` and `recent-songs-public-final.json`.
- [x] Set original video language to Malayalam for those five known Malayalam songs. Reopened every song in Studio and verified persisted Malayalam/Music settings: `persisted-language-category-verification.json`. Public watch metadata did not expose the language field, so language verification is from fresh Studio loads rather than public watch pages.
- [x] Checked Studio Home layout and independently fetched the public Home page. No duplicate prayer playlist shelves found. Existing lyric-song, bedtime-prayer, and morning-prayer shelves preserved. Evidence: `public-home-sections.json`.
- [x] Inspected upload defaults: default title, description, and tags are blank; no inherited keyword spam found in those defaults. Left mixed-language defaults unchanged. Loaded evidence: `upload-defaults-confirmed.json`. The earlier `upload-defaults-before.json` was captured before the dialog loaded and is not evidence of its values.

## Scope and remaining work

This pass reviewed channel/profile settings, Home shelves, upload defaults, 30 initially captured video titles, and the full metadata of seven affected videos. It is not a completed audit of all 253 public videos, all playlists, thumbnails, subtitles, or historical copyright claims. The five recent music videos show potential earning limitations in Studio; those notices are separate from Google indexing and were not altered or appealed.

The bulk-edit menu did not open reliably. No bulk update was submitted. The song metadata corrections were instead performed on individual video editors with title checks, then verified.

The owner is considering `prayersandpromises.com`; it is not yet a verified owner-controlled live site. No website link was added to the channel. The configured `yourbible.church` URL is not a confirmed production destination. Keep the live-domain decision separate from a local metadata edit.

Registry check: the Verisign .com RDAP endpoint returned a registration record for `prayersandpromises.com`, with expiration shown as November 23, 2027. It returned HTTP 404/no record for `prayerswithpromises.com`. The latter is a stronger exact brand match, but the registry response alone does not guarantee registrar availability, price, or purchase completion. No domain was purchased and no DNS was changed.

Next useful steps: verify the selected domain and its HTTPS site, publish the website's channel relationship, add the verified website link to the channel, and compare the same three Google queries over time. Google Search Console can be used for an owner-controlled website; it cannot be used here to request indexing of a YouTube URL as though the user owned youtube.com.
