# Prayers With Promises

A complete Bible site: the whole King James Version, 44 topical verse lists,
eight reading plans, 66 book guides, a 3,961-entry dictionary, interactive
quizzes, a public-domain hymn library, a children’s corner and devotions.
Warm paper, deep evergreen, serif Scripture. Free to read, no advertising.
Optional Google sign-in saves personal progress across devices; every page
works without an account.

## Pages (`src/pages`, routed in `src/App.tsx`)

| Path | What it is |
|---|---|
| `/` | Prayers With Promises homepage: real Scripture and prayer cards, actual local reading progress, an interactive quiz preview, channel song companions, family resources and the study library |
| `/bible` | All 66 books with search, Old/New Testament sections, reading starters and a “continue reading” card |
| `/read` | The reading app: reopens your last chapter |
| `/read/:book/:chapter` | The reader: contents rail for all 66 books, verse highlights in four colours, notes, bookmarks, chapters marked read, type size, prose/line layout, focus mode, ⌘K whole-Bible search and an exportable marks rail. A Marks / Study / Map panel adds book introductions, the timeline, people, places, Matthew Henry and JFB commentary, 250k cross references, study questions, a dictionary lookup, the Gospel harmony and a self-hosted map |
| `/bible/:book/:chapter` | The reader: full KJV chapter, chapter jump, previous/next across books, text size and copy-link |
| `/topics` | 44 “Bible verses about…” topics with search and category filters |
| `/topics/:slug` | A topic: 12–14 passages quoted in full, each linked to its chapter, plus related topics |
| `/plans` | Eight reading plans: the Bible in a year (printed or chronological order), the New Testament in 90 days, the Gospels in 40, the Psalms in 30, Proverbs in 31, Easter week and a week of hope |
| `/plans/:slug` | One plan: day-by-day readings, a progress bar and ticked days kept in the browser |
| `/books` | All 66 books with search, testament filters, genre and a short overview |
| `/books/:book` | A book guide: genre, author, date, setting, overview, themes, length, every chapter and links into the reader |
| `/dictionary` | Easton’s Bible Dictionary: A–Z browse, search and 3,961 entries |
| `/dictionary/:term` | One entry, with the Scripture references in its text linked to the King James verses |
| `/map` | The Bible map: 1,099 places from all 66 books, with search, book and kind filters, region and sea labels, and links to the chapters where each place appears |
| `/quizzes` | 9 quizzes, 66 questions, filtered by category (and by `?category=Kids` from links) |
| `/quizzes/:slug` | One question at a time, immediate answer feedback with a verse reference, score ring, review and retry; best score kept locally |
| `/songs` | 11 hymns with search and theme filters |
| `/songs/:slug` | Full lyrics with refrain, the story behind the hymn, Scripture link and copy-the-words |
| `/kids` | Eight Bible stories, eight memory verses with a cover-the-words practice mode, and the kids’ quizzes |
| `/kids/:slug` | A story told in scenes, with memory verse, wonder question and prayer |
| `/devotions` | Seven short devotions |
| `/devotions/:slug` | Passage, reflection, prayer, practice and chapter link |
| anything else | 404 |

Existing Bible-library content lives in `src/content.ts`; new prayers and channel song companions live in `src/discover.json`. The Bible text is loaded from
`public/bible/` (see below). The topic lists live in `public/data/topics.json`
and the plan definitions in `src/plans.ts`; `node scripts/check-topics.mjs`
checks every topic reference against the chapter files.

The production build generates crawlable HTML plus `dist/client/sitemap.xml`
(5,332 canonical public URLs) and a matching robots.txt. See the SEO section below.

## Run it

```sh
bun install
bun run db:local   # optional accounts: create the local D1 tables
bun run dev        # Vite + the Worker in workerd on http://127.0.0.1:5330
bun run build      # dist/client (assets) + the Worker bundle
bun run typecheck
```

Use Node 22.12 or newer for Wrangler. The local site works with no account
configuration: sign-in controls explain that accounts are not set up and guest
progress stays in the browser.

## Optional accounts and synced progress

All public content stays open. A visitor can read, highlight, take notes, tick
plan days and play quizzes without signing in. Guest data stays in
`localStorage` under `lampstand:*`, as before.

Signing in with Google is optional and happens in the existing header, with no
separate dashboard. Signed-in users save these items to Cloudflare D1:

- Bible highlights, notes, bookmarks and chapters marked read
- Reading-plan days
- Quiz best scores (the best score is kept, never a lower later score)
- Reader preferences and last reading position

### How it works

| Part | Choice |
|---|---|
| Sign-in | Google OpenID Connect, server-side authorization-code flow |
| Protection | random `state`, `nonce`, PKCE (S256), signed HttpOnly attempt cookie |
| Token check | RS256 signature against Google JWKS, issuer, audience, expiry and nonce |
| Session | random token in an HttpOnly, Secure, SameSite=Lax cookie; D1 stores only its SHA-256 hash; 30-day expiry |
| CSRF | double-submit token plus same-origin and `Sec-Fetch-Site` checks on every write |
| Storage | one D1 row per saved item in `records`, owned by the session user |
| Conflicts | decided inside the SQL upsert (not read-then-write): newest `updatedAt` per item, forward-only tombstones, quiz scores only go up; the reply returns the stored row |
| Account switch | account records live in memory only, cleared on sign-out and when signing in to another account; pending edits stay with the same account only |
| Late responses | every async step carries a session generation; a response after sign-out or an account switch is ignored |
| Sign-out | the view clears at once, the server reply is checked, and a failure shows a retry that keeps a background check from signing the visitor back in |
| Limits | 200 items per request, 128 KB body, 8 KB per value, validated kinds and keys |
| Guest merge | explicit button after sign-in; the device copy stays separate |

`src/lib/storage.ts` is the reusable persistence layer. `read`, `write` and
`useStored` keep their old signatures and choose guest or account storage. New
personal features need no changes: an unknown key becomes an account
preference, and the existing `map`, plan-day and quiz shapes can be reused.
The account UI lives in `src/components/AccountControl.tsx`; session state is
in `src/lib/account.tsx`.

Saving and signing out:

- A failed save keeps its queue and offers Retry. Retrying, or reloading the
  same account, keeps pending and in-flight edits and merges the loaded state
  around them; another account never inherits them.
- Signing out sends pending edits once, hides the account data immediately, and
  then checks the server reply. If the server cannot revoke the session, the
  sheet says so and offers “Retry sign-out”; until that succeeds (or the visitor
  signs in again) a background session check will not sign them back in.
- Each tab tracks a session generation. A delayed response or error from an
  earlier session is ignored. Tabs share only a timestamp marker, so another tab
  re-checks the cookie without any account data being written to the device.

### Local sign-in setup

1. Create an OAuth client (Web application) in Google Cloud console.
2. Add the redirect URI `http://localhost:5330/api/auth/google/callback`.
3. `cp .dev.vars.example .dev.vars` and fill in `GOOGLE_CLIENT_ID`,
   `GOOGLE_CLIENT_SECRET` and a long random `SESSION_SECRET`.
4. Run `npm run db:local`, then `npm run dev` and open `/`.

For production, add `https://prayerswithpromises.com/api/auth/google/callback`
to the same OAuth client, create the D1 database, set its id in
`wrangler.jsonc`, run `npm run db:remote`, and set the three secrets with
`wrangler secret put`.

The current site is deployed on Cloudflare Workers at
https://prayerswithpromises.com with remote D1 and production secrets configured.
HTTP, www and the temporary workers.dev address redirect to the canonical HTTPS
origin with status 308. `npm run check:redirects` verifies canonical routing.
Deploy with Node 22.12+ using `npm run deploy`; the generated Worker config is
`dist/prayers_with_promises/wrangler.json`. Google OAuth remains in Testing.
Real Google sign-in succeeded locally earlier; production account sign-in has
not been tested or approved for further testing.

Search Console's verified Domain property has successfully processed the sitemap
with 5,332 discovered URLs. Indexing requests were accepted for `/`, `/prayers`
and `/songs`; discovery/request acceptance does not guarantee indexing or rank.
See `channel-audit/search-console-setup.json` for verification evidence.

## The Bible text

`public/bible/books.json` lists all 66 books with chapter and verse counts.
`public/bible/<book>.json` holds each book’s chapters as an array of verse
arrays. `src/bible.ts` fetches them on demand and memoises the result, so a
chapter is a small JSON request and nothing sits in the app bundle. The text
is the King James Version, which is in the public domain. Replacing it with
another translation only means regenerating those JSON files and updating
the wording on the reader pages.

## Edit it

- `src/content.ts` — every string, verse, quiz question, hymn, story and devotion. Types for each is at the top of their section.
- `src/study.ts`, `src/components/StudyPanel.tsx`, `src/components/MapPanel.tsx` — the study client, the Study panel and the Leaflet map. `STUDY-DATA.md` documents every dataset, its licence, its coverage and how to regenerate it.
- `src/fonts.css`, `public/fonts/` — self-hosted Outfit, Figtree, JetBrains Mono and Newsreader, with no font-provider requests. Optional channel videos load from YouTube only after the visitor chooses to load a player.
- `src/landing.ts` — real homepage topic and study-library links. `src/pages/Home.tsx` contains the homepage sections and reads actual browser-saved progress.
- `src/styles.css` — the tokens in `@theme`: white paper and a cool grey canvas, near-black ink, one warm orange (`flame`) for actions, 10–24px radii and the three shadow steps. Outfit for display type, Figtree for interface, JetBrains Mono for codes, Newsreader for Scripture. `.reading` keeps long passages book-like.
- `src/components` — the shared UI: buttons, cards, chips, sheets, progress,
  empty states. `src/sections/Nav.tsx` and `Footer.tsx` frame every page.
- Persisted state (`src/lib/storage.ts`) chooses guest `localStorage`
  (`lampstand:*`) or the signed-in account. Guest keys keep the reading font
  size, the last chapter and story read, highlights, notes, bookmarks, plan days
  and quiz best scores. An unknown key is stored as an account preference when
  signed in.

## Worker (`src/worker/index.ts`)

| Route | Notes |
|---|---|
| `GET /api/health` | `{ ok: true }` |
| `GET /api/auth/session` | sign-in availability, current user and CSRF token; `no-store` |
| `GET /api/auth/google/start` | redirect to Google with state, nonce and PKCE; 503 when unconfigured |
| `GET /api/auth/google/callback` | verify the attempt, exchange the code, check the ID token, create the session |
| `POST /api/auth/logout` | same-origin check, delete the session row, clear cookies; 503 and cookies kept when revocation fails |
| `GET /api/account/state` | the signed-in user's records; 401 for guests |
| `POST /api/account/records` | validated per-item upserts with conflict rules and CSRF |
| `POST /api/account/merge` | explicit guest-to-account merge; returns the merged state |
| anything else under `/api/` | 404 JSON; no subscription, upload or restore API |

Every account route resolves the user from the session cookie. A user id in a
request body or query is never read. Responses under `/api/` are `no-store`.
Public pages still ship as static HTML for crawlers and readers without
JavaScript; all account UI is progressive enhancement. The CSP is unchanged
except for Google profile-image hosts in `img-src`.

## Prayers With Promises content and SEO

The existing visual theme, fonts, color tokens and global styles are preserved.
The homepage uses real content and browser-saved progress. Unsupported review
counts, endorsements, testimonials, live-quiz code entry and sample progress
have been removed from the rendered homepage.

New routes:

- `/prayers` and `/prayers/:slug`: eight original prayers with KJV references,
  reflections, practical steps and browser printing.
- `/songs/:slug`: five verified Malayalam channel-video companions, alongside
  the existing hymn routes. Players load only after the visitor chooses to load
  them. Recording downloads and unlicensed lyric republication are not included.
- `/activities`: a complete printable family activity and links to stories,
  memory practice and quizzes.
- `/saved` has been removed at the owner's request, along with favorites,
  backup downloads, file import/restore and their links. The URL returns 404.
  Existing reader progress and notes remain browser-local; they are not uploaded.
- `/about`: channel relationship, sources, editorial scope and privacy details.

`src/discover.json` contains new prayer and song-companion content.
`src/landing.ts` holds the remaining homepage editorial lists; the homepage
components live in `src/pages/Home.tsx`.

The production build runs `scripts/prerender.mjs`: it creates crawlable HTML
for 6,522 routes, including complete Scripture chapters and content detail
pages. The sitemap contains 5,332 canonical public URLs. Reader chapter aliases
point canonically to `/bible/:book/:chapter`; `/saved` and the 404 page are
noindex and excluded. The sitemap omits fabricated last-modified timestamps.
Route-specific title/description/social metadata, publisher identity, and
relevant Article/BreadcrumbList schema are written into initial HTML.

Cloudflare assets use `404-page` handling and drop trailing slashes. Missing
routes return 404 rather than the homepage with a successful response. Test the
production worker with Node 22.12+; Node 20 can build the current project but
cannot run the installed Wrangler CLI.

Before deployment, set `VITE_SITE_URL` to the **verified live HTTPS origin** in
your build environment (for example, `https://your-confirmed-domain.com`). The
same value controls client canonicals, static metadata, structured data,
robots.txt and the sitemap. The default official origin is `https://prayerswithpromises.com`, configured in
`src/site.json`. Domain ownership is confirmed; live hosting/HTTPS still need
separate verification before launch. A proposed domain does
not authorize purchasing it or deploying. No deployment or DNS change was
performed as part of these content changes.

The newsletter UI and its unused API endpoint have been removed. `/api/subscribe`
returns 404. There are no account, subscription, upload or restore endpoints.
Production HTML receives a Content Security Policy that restricts scripts to
this origin and embedded frames to YouTube's privacy-enhanced domain, plus
anti-framing, nosniff, referrer and camera/microphone/geolocation restrictions.
The internal audit manifest is written to `dist/seo-manifest.json`, outside
the publicly served `dist/client/` directory. Commentary is rendered as escaped
React text rather than source HTML.

Validation:

```sh
npm run typecheck
npm run build
npm run check:content
npm run check:seo
npm run check:security
npm run check:storage
npm run check:account
```

The content checks verify new Scripture excerpts and references, companions,
plus existing topic refs. Security checks cover inert commentary rendering and
absence of removed import/restore controls. `check:account` builds are not
needed by it, but it uses the built Worker: it applies migrations to a temporary
local D1 database and tests guest rejection, CSRF, origin checks, saving,
isolation between two users, stale writes, simultaneous writes to one key and to
different keys, a concurrent lower quiz score, a delete that races a stale edit,
tombstones, payload limits, guest merge, expired sessions, logout revocation and
the OAuth start and state path. It does not complete a real Google token
exchange. `check:storage` runs the client persistence layer against a scripted
fetch with delayed responses: a retry that keeps unsaved edits, late responses
after sign-out, edits that must not move between accounts, an edit made during a
save, a failed sign-out and its retry, a retry during a save, and merge chunks.
The 13 client checks also cover hydration during simultaneous pending/in-flight
edits, truthful save status during retry, and a delayed session check arriving
after successful logout (using the real provider with a minimal hook harness).
Run these checks with Node 22.12 or newer.
The SEO check validates every generated document's heading, canonical,
description, JSON-LD, robots directives and internal route links.
