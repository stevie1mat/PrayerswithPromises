## Latest live Search Console configuration

The verified `prayerswithpromises.com` Domain property now has the canonical
sitemap submitted and processed successfully: 5,332 discovered URLs. Indexing
requests accepted for the homepage, prayers and songs landing pages. Manual
Actions and Security Issues report no issues; Temporary Removals has no requests.
New-property performance/crawl/Core Web Vitals data is still processing.

Approved and deployed 308 redirects consolidate HTTP, www and the temporary
workers.dev hostname onto https://prayerswithpromises.com, preserving paths and
queries. Ten redirect regression cases and ten public live-response checks pass.
Existing canonical tags, robots.txt sitemap reference and static public content
remain intact. No guaranteed ranking, indexing completion or measured traffic
improvement is claimed. Evidence: channel-audit/search-console-setup.json and
search-console-live-redirects.json. Older findings below are historical.

# Latest security-scope change

At the owner's request, `/saved`, prayer/song favorites, backup downloads,
file import/restore and the unused subscription endpoint have been removed.
The removed page and API return 404, and no navigation links to them remain.
The audit manifest is outside the public asset directory. Project history and
agent instructions were checked over HTTP and return 404 rather than being served.

Production HTML now has a restrictive same-origin script policy, privacy-enhanced
YouTube-only frame policy, anti-framing, nosniff, referrer and device-permission
headers. Existing inline layout styles remain allowed for React and the map.
Commentary is rendered as escaped text instead of source HTML injection.

The rebuilt site has 6,522 HTML documents and 5,332 canonical sitemap URLs.
TypeScript, content checks, SEO validation and the new security regression
checks pass. Local HTTP checks verified the removed routes and headers; evidence
is in `channel-audit/site-security-check.json`. This is a targeted hardening
pass, not a full penetration test or a claim that all cybersecurity risks are
eliminated. Core public content remains accessible without login. No deployment
or DNS changes were made.

---

# Current site audit — Prayers With Promises

Latest verified local build: December 10, 2026. The user has retired the secondary name entirely. The website is **Prayers With Promises** throughout; its reading section is simply **Bible Reader**.

- Official default origin: `https://prayerswithpromises.com`, from `src/site.json`.
- Updated header, footer, About page, reader labels, page titles, social metadata and structured data. The original theme/font assets and styling are preserved; the longer header name wraps onto two lines.
- Header and footer link directly to channel `UCLYAvOLIC0vYV9mnIaqXLXQ`. Organization `sameAs` matches that channel, and five song companions include verified VideoObject dates/durations/thumbnails and direct watch links.
- Corrected stale structured-data URLs on study pages, not just the homepage. No legacy branding remains in the application source, generated HTML or compiled client JavaScript.
- Build and TypeScript/content checks pass. SEO validator checks 6,523 generated HTML documents and client bundles, correct domain/site identity/channel association, valid structured data, headings, canonicals, descriptions, robots and route links. Sitemap has 5,332 canonical public URLs.
- Production-like HTTP checks: homepage, reader, About, song companion and encoded dictionary URL return 200; missing route returns 404. Every tested document contains the channel link and current brand.
- Brave desktop check: correct full header name, canonical domain, title, channel links, original Outfit font and no horizontal overflow.

These are local changes. No deployment, DNS changes, Search Console submission or new Google ranking claim is implied. Public launch and live HTTPS/indexing checks are still required. Earlier findings below are historical and superseded where they conflict with this section.

---

# Prayers With Promises search visibility

Audit date: December 10, 2026. Local website changes are not deployed. A later authorized Brave session applied and verified channel and video fixes; see [the completed-fix checklist](channel-audit/FIX-CHECKLIST.md). The initial findings and proposed copy below describe the pre-fix snapshot. Direct Google checks also superseded the initial uncertainty: the channel appeared first among standard web results for the quoted exact brand, second for the brand plus YouTube, and was absent from the first page for the plain unquoted phrase in the checked Canada session. These are query-specific observations, not an improvement attributed to the edits.

## Verified public channel

Fetched the channel About page, Videos page, and one recent watch page directly from YouTube. Confirmed channel ID `UCLYAvOLIC0vYV9mnIaqXLXQ` before assessing metadata. Captured 30 video cards from the initial Videos page, not all 253 videos. Fully inspected the published description and tags of one recent video, `fFNY9HPSQVc`. No claim is made about the tags/descriptions of the other 29 cards, private Studio settings, actual viewer search terms, captions, or thumbnail performance. Public counters are snapshots, not performance conclusions.

Evidence files: `seo-evidence/channel.json`, `seo-evidence/videos.json`, `seo-evidence/sample-video.json`. These contain only relevant public fields, not cookies, signed media URLs, or authentication data.

### Findings

- Name **Prayers With Promises** and handle **@prayerswithpromises** already match the target brand. Keep them.
- Published channel keywords are `gospel words`, `psalm reading`, `latest christian songs`, `malayalam christian speech`, `daily bible verse`. They omit the exact brand and the channel's actual lyric-song categories. Refresh them, but do not treat keywords as the main ranking lever.
- The current description starts "Malayalam and Hindi Christian songs with lyrics for worship, reflection and singing along." This is relevant. It later says a new Malayalam lyric series is being prepared, even though the current Videos page lists five new Malayalam lyric videos. Replace that stale forward-looking sentence.
- No external website link was found in the fetched public About view model. This is an observation of the captured data, not proof that every signed-in/mobile channel presentation lacks one.
- Recent titles already include song names, Malayalam script, and "Malayalam Christian Song With Lyrics". Preserve these useful terms; do not replace them with the channel brand on every upload.
- The sample recent video's description contains a song-specific Malayalam line, a relevant English summary, romanized lyrics, and three topical hashtags. Preserve that useful material. It omits the channel name and a relevant site CTA; add a concise brand line, and a site link only once the destination is live.
- An older prayer title, `znlsONJQcRc`, spends title space on four hashtags. Move optional relevant hashtags into its description and keep the title readable.
- The title of `_RWawm8qol0` contains the malformed separator `എന്നെ# Christian`. Clean it up while preserving the song identity.
- General web-search results did not yield a reliable branded ranking baseline. These searches cannot establish the channel's position in YouTube Search or a Google top-ten position. Use platform analytics and a documented search sample over time.

## Ready-to-use channel copy

Recommended description, based on the currently observed content:

> Prayers With Promises shares Malayalam Christian songs with lyrics, Hindi Christian devotional songs, and short prayers for worship and reflection.
>
> Sing along with Malayalam and Manglish lyrics, explore our devotional song playlists, and find a quiet moment for prayer.
>
> YourBible is our companion website for reading the KJV Bible, exploring Bible verses, following reading plans, and enjoying Bible quizzes and devotions.
>
> Subscribe to Prayers With Promises for more Christian songs and prayers.

Publish the website paragraph only when the site is publicly accessible. The local configured domain `yourbible.church` did not resolve during this audit; it is not a verified public destination. Use the confirmed live domain for the profile link, not an invented URL or a placeholder. Suggested profile label: **YourBible by Prayers With Promises**.

Recommended focused channel keyword list:

```text
Prayers With Promises, prayerswithpromises, prayers with promise, Malayalam Christian songs, Malayalam Christian songs with lyrics, Malayalam devotional songs, Manglish lyrics, Hindi Christian songs, Christian prayers
```

Use supported categories only; do not add trending terms unrelated to uploads. "Prayers with promise" is a brand-variant hypothesis, not a verified high-volume query.

Sample addition to `fFNY9HPSQVc` description, after its opening summary and before lyrics:

> Prayers With Promises shares Malayalam Christian songs with lyrics for worship and reflection. Subscribe for more devotional songs and prayers.

Keep all existing lyrics and relevant credits intact. Do not add source-site promotion. Once the site is live, add a single useful CTA to an actual reading plan or related passage, rather than advertising a song page that does not exist.

Suggested title cleanups:

| Video | Proposed title |
|---|---|
| `znlsONJQcRc` | A Prayer for Peace When Your Mind Won't Rest \| Prayers With Promises |
| `_RWawm8qol0` | Ithramel Ithramel Enne Snehichchuvo \| Malayalam Christian Song With Lyrics |

Verify full current descriptions and video content before applying these drafts. Retain native-script song names when space permits. A branded suffix is useful where it fits, but not at the expense of the song's primary search identity or YouTube's title limit.

Organize existing content into accurate playlists such as Malayalam Christian Songs With Lyrics, Hindi Christian Devotional Songs, and Short Christian Prayers. Check the live playlist inventory before adding or renaming anything; this audit did not capture the full playlist inventory.

## Website changes completed locally

- Homepage document, social metadata, and rendered homepage title now include **Prayers With Promises** while retaining **YourBible**.
- Visible homepage introduction and footer connect the site to the channel. Footer links directly to the verified channel ID.
- Static Organization and WebSite JSON-LD link the site's publisher to the channel using `sameAs`.
- Added a canonical homepage link in the initial HTML. Existing domain configuration is preserved pending confirmation.
- Updated the local growth skill with the user's branded-search requirement.

## Keyword map

| Search intent | Candidate queries | Destination |
|---|---|---|
| Brand | Prayers With Promises; prayerswithpromises | Channel and website homepage |
| Songs | Malayalam Christian songs with lyrics; Malayalam devotional songs; actual song name + lyrics | Matching videos and future rights-cleared companions |
| Hindi worship | Hindi Christian devotional songs | Matching Hindi videos/playlists |
| Prayer | Christian prayer for peace; short Christian prayers | Relevant prayer videos and original topical devotional content |
| Bible tools | Bible quiz with answers; KJV Bible reading plans; Bible verses about hope | Existing quizzes, plans, and topical pages |

These are relevance-based candidate terms, not measured search-volume or difficulty claims. The English site should not target "Malayalam Bible" unless it actually supplies a licensed Malayalam translation.

## Remaining dependencies and next checks

1. Confirm and provision the public production domain. Keep canonical URLs, robots sitemap URL, sitemap base, structured data, and social URLs consistent with that domain before publishing. A local metadata fix has no public ranking effect until deployment and indexing.
2. Use authenticated channel access to apply approved-scope metadata changes, then fetch public pages again and compare saved values. Do not mark drafts or a Save click as verified changes.
3. Verify domain ownership in Google Search Console, submit the sitemap, inspect the homepage's rendered HTML, and track impressions/clicks for exact brand and variants. These actions need the appropriate account/domain access.
4. The site is a client-rendered SPA. Initial HTML now carries branded metadata, but full page content and many detail titles depend on JavaScript. Assess prerendering/server rendering for indexable content routes, especially if Search Console shows rendering/indexing problems. Do not claim current routes are server-rendered.
5. Audit remaining route metadata: several older quiz/song/devotion pages do not yet call `usePageMeta`, so route titles alone do not supply distinct descriptions. Avoid carrying homepage descriptions into every detail result. The current sitemap also needs a separate coverage review for song, quiz, story, and devotion detail routes, and trustworthy modification dates.
6. Inspect YouTube Studio search terms, impressions, click-through rate, watch time from search, and retention. Compare brand discovery separately from song-name discovery; more tags do not prove more qualified views.
7. After publishing, check branded Google and YouTube searches periodically in a documented locale/session. Rankings vary by geography and personalization, and no top position is guaranteed.

## Sources

Validation: TypeScript checking and production build completed successfully. Wrangler emitted a sandbox warning because its default external log directory is not writable; client/worker artifacts and sitemap were still generated, and the command exited successfully. Generated HTML metadata and JSON-LD were checked for consistent publisher identity and channel URL. Browser-based and live-site verification remain outstanding; no public deployment was performed.

- [Live channel About](https://www.youtube.com/channel/UCLYAvOLIC0vYV9mnIaqXLXQ/about)
- [Live Videos page](https://www.youtube.com/channel/UCLYAvOLIC0vYV9mnIaqXLXQ/videos)
- [Sample recent lyric video](https://www.youtube.com/watch?v=fFNY9HPSQVc)
- [YouTube: tags play a minimal discovery role](https://support.google.com/youtube/answer/146402)
- [YouTube: how Search works](https://support.google.com/youtube/answer/16090438)
- [Google: Organization structured data](https://developers.google.com/search/docs/appearance/structured-data/organization)
- [Google: site names](https://developers.google.com/search/docs/appearance/site-names)
