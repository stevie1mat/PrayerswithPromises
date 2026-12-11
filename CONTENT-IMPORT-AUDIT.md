# Content import audit — quiz-master-admin-boost

Audit date: 11 December 2026. Source:
`https://github.com/ImageGrabber/quiz-master-admin-boost` (owner's original
content). Destination: this site, `https://prayerswithpromises.com`.

The source repository is an application (React app, Supabase schema, admin
dashboard, competitions, accounts). Only its **content** was imported. No source
UI, branding, authentication, database or infrastructure was copied. The current
theme, fonts, colours, layout, header, footer, components, account behaviour and
SEO setup are unchanged.

## 1. What the source contains

| Source path | Type | Rows / items found | Committed? | Used here |
| --- | --- | --- | --- | --- |
| `public_competition_questions.sql` | SQL seed, multiple-choice questions | 1,111 rows — **only 149 unique questions** | Yes | Yes, as 6 section quizzes |
| `src/data/chapters/*.ts`, `src/data/specific-chapter-quizzes.ts` | Per-chapter quiz data (beginner / intermediate / advanced / true-false / fill-in / match) | 997 rows, 992 unique | Yes | Yes, as 8 book quizzes |
| `src/data/quizData.ts` | Per-book quiz data | 122 rows, 120 unique | Yes | Yes, merged into the book and section quizzes |
| `supabase/migrations/20250707-add-exodus-questions.sql` | 25 hard Exodus questions | 25 | Yes | Yes, added to the Exodus quiz |
| `supabase/migrations/20250706-add-life-of-jesus-questions.sql` | 15 questions on the life of Jesus | 15 | Yes | Yes, added to the Gospels quiz |
| `supabase/migrations/20250705-add-genesis-questions.sql` | 25 hard Genesis questions | 25 | Yes | **No** — answer key broken (see §5) |
| `src/data/kids-stories.json` | Children's stories with a 5-question quiz each | 16 | Yes | 10 imported, 6 merged |
| `src/data/bible-answers.ts` | Bible Q&A articles (`answerHtml`) | 5 | Yes | Yes, 5 answer pages |
| `src/data/articles.ts` | Article metadata | 40 entries | Metadata only — **every `content` field is the placeholder `Full article content here...`** | No |
| `src/pages/ArticleDetail.tsx` | Full article bodies (inline object) | 38 bodies | Yes | 18 selected, 16 pages after merges |
| `supabase/migrations/20250704000000-add-devotionals-table.sql` | 15 devotionals (verse, reflection, application, prayer) | 15 | Yes | **No** — too short for standalone pages (see §5) |
| `public/data/dailyQuizQuestions.json` | 30 daily quiz questions | 30 | Yes | **No** — no book, category or explanation (see §5) |
| `weekly-quizzes/week1.sql` | 35 weekly questions | 35 | Yes | **No** — every row marks option A (see §5) |
| `weekly-quizzes/luke-1-questions.sql` | 25 Luke 1 questions | 25 | Yes | **No** — every row marks option A (see §5) |
| `weekly-quizzes/hebrews-questions.sql` | Weekly quiz setup | 0 questions | Yes | **No** — no questions in the file |
| `supabase/migrations/20250113000001-add-romans-weekly-quiz.sql`, `20250120000001-add-weekly-quiz-data.sql` | Weekly quiz records | 0 questions | Yes | **No** — records and schedules only |
| `supabase/migrations/20250125000000-add-daily-verses-with-images.sql` | Daily verse table with optional Hindi fields | Table schema plus seed rows | Schema committed; content only from the external Supabase database | **No** |
| `src/data/migrated-songs.json` (1.5 MB), `src/data/hindi-songs/*.json` (~2.7 MB), `src/data/english-songs.json`, `src/data/scraped-blog-songs.json`, `src/data/songs.ts` | Lyrics, transliterations, song metadata | 3,000+ records, scraped from third-party sources | Yes | **No** — third-party lyrics with separate rights |
| `src/data/emotions/*`, `src/pages/verses/*`, `src/data/peace-verses.ts`, `src/pages/bible-characters/*`, `src/pages/seo-*` | App flows, verse lists, landing copy | — | Yes | **No** — app features and promotional copy, not standalone content |
| `supabase/migrations/*` (other files) | Schema for accounts, competitions, streaks, badges, push notifications | — | Schema only | **No** — not content |
| `docs/*.md`, `*.md` at root | Developer and marketing notes | — | Yes | **No** |

Totals after cleaning: **14 quiz pages with 1,291 playable questions**, **10 new
children's stories** (plus quizzes added to 6 existing stories), **16 study
pages**, **5 Bible answer pages**.

## 2. Duplicate findings

- **Competition SQL is mostly repetition.** 1,111 rows contain 149 unique
  questions; 38 questions appear 25–26 times each. Two of those questions had two
  different option lists (`Who was the mother of Jesus?`, `Who baptized Jesus?`);
  the correct answer was the same in both, so the first copy was kept.
- **One row had an answer string that matched no option exactly** ("His hair" for
  the option "His long hair"). It resolved to exactly one option and was kept.
- **17 questions duplicated across sources** (chapter data, `quizData`, the SQL
  bank and the migrations) were dropped by normalised text. All 1,291 unique
  questions are placed in exactly one quiz; the import fails loudly if any is
  left out.
- **Six children's stories cover the same passages as stories already written for
  this site.** The source text was not used there; only the 5-question quiz was
  added to the existing page, so the two versions do not compete:

  | Source story | Merged into |
  | --- | --- |
  | The Brave Shepherd Boy | `/kids/david-and-the-giant` |
  | Noah's Special Boat | `/kids/noah-and-the-great-boat` |
  | The Lunch That Grew | `/kids/the-boy-with-the-loaves` |
  | The Kind Neighbor | `/kids/the-good-samaritan` |
  | Daniel and the Sleepy Lions | `/kids/daniel-in-the-lions-den` |
  | Jonah and the Big Fish | `/kids/jonah-and-the-big-fish` |

- **Two pairs of articles repeated each other** and were merged into one page
  each: Moses (`moses-exodus-story` + `moses-leadership-lessons`) and Esther
  (`esther-courage-story` + `esther-strategic-wisdom`). The second article's own
  title became the section heading.
- **Quizzes already on the site** (`/quizzes/the-life-of-jesus`,
  `/quizzes/genesis-in-the-beginning`, …) were left untouched. The imported sets
  are separate, larger sets with a different scope (a whole book or a whole
  section of Scripture), and each imported question has its own reference.

## 3. Destination routes created

| Kind | Route pattern | Count |
| --- | --- | --- |
| Book quizzes | `/quizzes/genesis-bible-quiz`, `exodus-bible-quiz`, `leviticus-bible-quiz`, `numbers-bible-quiz`, `deuteronomy-bible-quiz`, `joshua-bible-quiz`, `judges-bible-quiz`, `first-samuel-bible-quiz` | 8 |
| Section quizzes | `/quizzes/pentateuch-bible-quiz`, `bible-history-quiz`, `prophets-bible-quiz`, `wisdom-books-quiz`, `gospels-bible-quiz`, `acts-and-epistles-quiz` | 6 |
| Stories | `/kids/the-lost-sheeps-adventure`, `josephs-colorful-coat`, `marching-around-jericho`, `the-wise-little-workers`, `queen-esthers-big-choice`, `moses-and-the-parting-sea`, `zacchaeus-and-the-big-tree`, `jesus-calms-the-storm`, `samuel-hears-gods-voice`, `ruths-loyal-love` | 10 |
| Studies | `/studies` and `/studies/<slug>` — king-david, moses, esther, ruth, joseph, abraham, a-strong-prayer-life, understanding-grace, the-healing-power-of-forgiveness, hope-in-difficult-times, love-the-greatest-commandment, bible-study-methods, inductive-bible-study, bible-study-journaling, scripture-memorization, leading-a-group-bible-study | 1 + 16 |
| Answers | `/answers` and `/answers/<slug>` — who-wrote-the-bible, did-jesus-have-siblings, how-should-i-pray, what-is-the-trinity, what-is-the-gospel | 1 + 5 |

49 new canonical URLs; all are in `sitemap.xml`. None are search or filter
variants. Unknown slugs return a real HTTP 404.

Questions per quiz: Genesis 346, Exodus 223, Numbers 225, Leviticus 180,
Pentateuch 46, History 51, Gospels 49, Acts & Epistles 47, Prophets 31,
Joshua 27, Deuteronomy 17, Judges 17, First Samuel 16, Wisdom 16.

Quizzes longer than ten questions play in rounds of ten. Every question, all
four options and the answer stay in the page HTML, so the text is readable with
scripts off and crawlers see it.

## 4. Attribution and rights

- All imported text, questions and stories are the owner's original content from
  the source repository.
- **Scripture quotations inside the imported text are not all King James
  Version.** Several articles and answers quote a modern translation (for example
  "All Scripture is God-breathed…", which is NIV wording), and the children's
  stories use modern paraphrases. The text was kept as written, and every study,
  answer, story and imported quiz page says so and links to the King James
  Version in the Bible Reader.
- **Source bylines were not republished.** The article data credits
  "Dr. David Thompson", "Dr. Sarah Johnson", "Pastor Michael Chen",
  "Rev. James Wilson", "Professor Lisa Martinez" and "Quiz Master Team". There is
  no record of who these people are, so the pages are published under Prayers
  With Promises and the original strings are kept in the private manifest. Tell
  me if they are real contributors and I will restore the bylines.
- **Publication dates** come from the source data (`publishDate`) and are shown
  as "First published …". No new dates were invented.
- **Song lyrics, translations and recordings were not imported.** They are
  third-party material with separate permissions.

## 5. Skipped content and why

- **`faith-works-james` and `peace-gods-promise`** (articles): the source bodies
  are 545- and 514-character outlines of three or four bullet points. Too thin for
  a standalone page; `/topics` already covers verses on faith and peace.
- **20 platform articles** (`complete-quiz-guide`, `quiz-navigation-guide`,
  `quiz-scoring-explained`, `leaderboard-tips`, `competition-*`, `quiz-*-quiz`
  strategy pieces, `bible-study-technology`, …): they describe accounts,
  leaderboards, prizes and scoring for an app this site does not have. Their
  `src/data/articles.ts` bodies are the placeholder `Full article content here...`
  anyway.
- **25 Genesis migration questions**: 24 of 25 rows mark option A as correct, so
  the key cannot be trusted.
- **35 weekly questions (`week1.sql`) and 25 Luke 1 questions**: every row marks
  option A as correct. Publishing them would show a meaningless correct answer.
- **30 daily quiz questions (`dailyQuizQuestions.json`)**: no book, category or
  explanation is recorded, so they cannot be placed in a coherent set without
  guessing.
- **15 devotionals (migration seed)**: each is a verse plus a one- or two-sentence
  reflection, application and prayer. A page each would be thin. They are listed
  here so they can be expanded into full devotions later if you want them; the
  full text remains in
  `supabase/migrations/20250704000000-add-devotionals-table.sql`.
- **Weekly quiz records / schedules** (`add-romans-weekly-quiz.sql`,
  `add-weekly-quiz-data.sql`, `hebrews-questions.sql`): no questions in the files.
- **Songs and lyrics** (3,000+ records): third-party rights.
- **Emotion/CBT flows, verse landing pages, competition and account features**:
  app behaviour, not content.

## 6. Missing source data (nothing invented)

- `src/data/articles.ts` holds **only excerpts, titles, dates and tags**; the
  bodies live in `src/pages/ArticleDetail.tsx`. Anyone importing again must read
  the component, not the data file.
- Answer keys in `week1.sql`, `luke-1-questions.sql` and the Genesis migration are
  unusable as committed.
- 128 of the 1,291 imported questions have **no Scripture reference** anywhere in
  the source (mostly chapter questions whose explanation is a sentence, plus the
  40 Exodus and life-of-Jesus migration questions, which carry no explanation). They are
  published without a reference rather than with a guessed one, and each quiz
  description states how many of its questions carry a reference.
- No questions or stories were found only in the external Supabase database;
  everything imported is committed in the repository. The daily-verses seed that
  is committed contains the table and a few example rows only, with Hindi fields
  empty, so no daily-verse series was imported.
- No corrections were made to the wording of imported questions or stories, even
  where a question is awkwardly phrased. Facts that could not be checked were not
  altered.

## 7. Traceability and repeatability

- Private manifest: `.import/manifest.json` (git-ignored). It records, for every
  imported item, its kind, source id, source path or slug, destination route,
  question count and whether it was merged.
- Staged source copy: `.import/quiz-master-src` (git-ignored, about 1 MB).
- Regenerate everything with:

  ```sh
  QUIZMASTER_SRC=.import/quiz-master-src npm run import:quiz-master
  ```

  The import reads the source, deduplicates by source id and by normalised
  question text, and rewrites only the generated files in `src/imported/`.
  Running it twice produces byte-identical output. Hand edits to those files are
  overwritten by design; change the script or the content module instead.
- `npm run check:import` verifies the generated data: unique slugs, one entry per
  index item, playable answer indexes, real Bible chapters behind every verse
  link, no raw HTML, no banned icon, manifest coverage and a built page for every
  imported route. It runs as part of `npm run check:content`.

## 8. Looks at a glance (for a future pass)

- 15 devotionals could become a longer devotional series if you want more daily
  content; they need a longer reflection first.
- The 20 platform articles could be rewritten as "how to study" articles, but the
  source bodies are placeholders.
- A book quiz could be added for John and 2 Thessalonians if more questions are
  written; they currently sit inside the Gospels and Acts & Epistles sets.
