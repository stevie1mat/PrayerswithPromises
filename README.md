# YourBible

A complete Bible site: the whole King James Version, interactive quizzes, a
public-domain hymn library, a children’s corner and a week of devotions.
Warm paper, deep evergreen, serif Scripture. Free to read, no accounts, no
advertising.

## Pages (`src/pages`, routed in `src/App.tsx`)

| Path | What it is |
|---|---|
| `/` | Home: the landing page — hero with the floating books shelf and quiz cards, a shelf of church wordmarks, the reading dashboard mockup, four feature cards, how it works, the dark family band, stats and reader quotes, closing call to action |
| `/bible` | All 66 books with search, Old/New Testament sections, reading starters and a “continue reading” card |
| `/read` | The reading app: reopens your last chapter |
| `/read/:book/:chapter` | The reader: contents rail for all 66 books, verse highlights in four colours, notes, bookmarks, chapters marked read, type size, prose/line layout, focus mode, ⌘K whole-Bible search and an exportable marks rail |
| `/bible/:book/:chapter` | The reader: full KJV chapter, chapter jump, previous/next across books, text size and copy-link |
| `/quizzes` | 9 quizzes, 66 questions, filtered by category (and by `?category=Kids` from links) |
| `/quizzes/:slug` | One question at a time, immediate answer feedback with a verse reference, score ring, review and retry; best score kept locally |
| `/songs` | 11 hymns with search and theme filters |
| `/songs/:slug` | Full lyrics with refrain, the story behind the hymn, Scripture link and copy-the-words |
| `/kids` | Eight Bible stories, eight memory verses with a cover-the-words practice mode, and the kids’ quizzes |
| `/kids/:slug` | A story told in scenes, with memory verse, wonder question and prayer |
| `/devotions` | Seven short devotions |
| `/devotions/:slug` | Passage, reflection, prayer, practice and chapter link |
| anything else | 404 |

All in-page content lives in `src/content.ts`. The Bible text is loaded from
`public/bible/` (see below).

## Run it

```sh
bun install
bun run dev        # Vite + the Worker in workerd
bun run build      # dist/client (assets) + the Worker bundle
bun run typecheck
```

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
- `src/landing.ts` — the home page's copy and the small data sets its mockups draw: the books shelf, the dashboard, the feature cards, the steps, the stats and the reader quotes.
- `src/styles.css` — the tokens in `@theme`: white paper and a cool grey canvas, near-black ink, one warm orange (`flame`) for actions, 10–24px radii and the three shadow steps. Outfit for display type, Figtree for interface, JetBrains Mono for codes, Newsreader for Scripture. `.reading` keeps long passages book-like.
- `src/components` — the shared UI: buttons, cards, chips, sheets, progress,
  empty states. `src/sections/Nav.tsx` and `Footer.tsx` frame every page.
- Persisted state (`src/lib/storage.ts`, keys `lampstand:*`) holds the reading
  font size, the last chapter and story read, and quiz best scores.

## Worker (`src/worker/index.ts`)

| Route | Notes |
|---|---|
| `GET /api/health` | `{ ok: true }` |
| `POST /api/subscribe` | Footer newsletter; validates the address, stores nothing yet — add your mailing list where the TODO is |
| anything else under `/api/` | 404 JSON |

Everything else is client-side. Quiz scores and reading position never leave
the browser.
