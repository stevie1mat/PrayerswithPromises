---
name: lampstand-growth
description: Plan and improve Lampstand's conversion of Prayers With Promises YouTube viewers into returning website users and paying customers. Use for channel-to-site journeys, feature priorities, retention, content landing pages, and monetization in this project.
---

# Lampstand growth

Help convert viewers of https://www.youtube.com/channel/UCLYAvOLIC0vYV9mnIaqXLXQ into active, returning website users, then monetize useful optional products.

## Context and evidence

Starting snapshot: December 10, 2026. Recheck before relying on it in future work.

The project folder is Lampstand. The official site and channel brand is Prayers With Promises; the reading section is simply Bible Reader. The user owns prayerswithpromises.com. Use that domain consistently; ownership alone does not establish deployment or working HTTPS.

Local routes and README show a KJV reader, topical verses, reading plans, book guides, dictionary, maps, quizzes, hymns, children's stories, and devotions. Reading progress and quiz scores are browser-local. Inspect actual code before proposing duplicate features or describing something as operational.

`src/worker/index.ts` returns newsletter success without saving or subscribing the email. Fix storage and verify delivery before directing traffic into an email funnel. `src/landing.ts` promises no accounts and no advertising: identify these conflicts before proposing accounts or ads.

The channel page could not be retrieved during initial research. An indexed [Prayers With Promises lyric video](https://www.youtube.com/watch?v=GoHB9OVKxpU) includes Malayalam and romanized lyrics and promotes weekly Bible quizzes. This supports testing song companions and quizzes; it does not establish current audience demographics or the entire publishing mix. Private Studio analytics were unavailable. Do not invent subscriber counts, conversion rates, or revenue.

The owner removed the `/saved` page, prayer/song favorites, file import/export and backup/restore controls because they do not want those data-handling features. Do not reintroduce them without a new explicit request. Keep the site focused on open content.

The owner explicitly requires the existing theme, fonts, colors and layout to be preserved during this content/SEO work. Keep all core content available without login. Do not add an email gate to prayers, Scripture, quizzes, or basic family resources.

## Planning workflow

Inspect current routes, content, backend, and persistence. Identify a specific viewer need and pair it with a relevant destination, one immediate action, and a reason to return. Prefer a matching activity over sending every visitor to the homepage.

For each feature, explain the acquisition hook, repeat-use reason, effort, monetization fit, and success measure. Rank a small backlog. Treat the priorities below as hypotheses, not approved implementation requirements.

| Priority | Feature | Viewer benefit and repeat-use loop | Revenue fit |
|---|---|---|---|
| 1 | Weekly Bible challenge using existing quizzes | A video teases a question; visitors play immediately, get verse explanations, and return for the next dated challenge | Original family/church quiz packs later |
| 2 | Companion pages for selected channel videos | Approved Malayalam/Manglish lyrics where permitted, embedded video, original reflection, related Scripture, favorites | Original devotional or printable bundles |
| 3 | Seven-day prayer/reading journeys using existing plans | Start a short hope, gratitude, or comfort journey after a relevant video; resume the next day | Optional guided journals and seasonal packs |
| 4 | Real optional weekly email | Send the next challenge and one relevant reflection, linking directly to the activity | Introduce paid resources to consenting readers |
| 5 | Parent-led Sunday school resources | A free sample worksheet, memory practice, and family quiz; fresh weekly activities | Paid original activity bundles and church-use licenses |
| Later | Offline reading | Make public content easier to return to | Evaluate only after demand; do not restore removed backup/import tooling |

Test Malayalam, Manglish, and English against the actual audience and content. A full Malayalam Bible requires separate sourcing and permission; it is not merely a UI translation.

Start with existing quiz and plan infrastructure. Add song companions after checking rights; if lyrics are not cleared, use the embed plus original reflection and Scripture references. A public prayer wall, open social network, or large AI spiritual adviser adds significant moderation or accuracy work before the visitor loop is proven; defer unless users demonstrate demand.

## Concrete viewer journeys

Proposed examples, not claims of existing content:

- Quiz teaser → `/quizzes/weekly-<date>` → five questions with referenced explanations → share score → next week's challenge or optional reminder.
- Lyric video → existing `/songs/:slug` extended into a companion page → approved text or embedded video with original reflection → relevant seven-day plan.
- Devotional video → relevant `/plans/:slug` → first short reading → saved local progress → optional reminder after completing an activity.

Make the channel relationship visible on arrival so the different site name does not confuse visitors. Test readability, Malayalam fonts, quiz completion, sharing, and saved progress in YouTube's mobile browser. Keep the first useful action available without signup.

## Search visibility

The user explicitly wants strong visibility for "Prayers With Promises" on YouTube and the website. Use that exact spelling consistently in publisher identity, the homepage title/description, visible channel relationship, and relevant channel copy. Use Prayers With Promises throughout the website; do not restore the retired secondary brand. Use Organization publisher markup with the verified channel URL in `sameAs`; do not pretend the current English website offers a Malayalam song catalog or translation it does not have.

Read the project [SEO audit](../../SEO-AUDIT.md) for the December 2026 public-channel audit and prepared channel copy. Verify changing live state before editing. Map branded searches to the homepage/channel; map song names to individual videos and rights-cleared companion pages; map Bible quizzes, reading plans, and devotions to useful corresponding site pages. Related terms are hypotheses until Search Console or YouTube search-term data supports them. Do not keyword-stuff every page or promise a number-one ranking.

Prioritize accurate titles, descriptions, thumbnails, content, and viewer satisfaction over tag volume. Preserve Malayalam/Manglish lyrics and existing song names when editing video metadata. Apply and independently verify authorized channel changes when authenticated tools are available; otherwise distinguish public audit and prepared copy from changes actually published. Confirm the production domain before adding a public site link: `prayerswithpromises.com` is the user-owned domain; confirm the actual public site is live before advertising it.

## Distribution

Draft benefit-specific CTAs: "Try this week's five-question Bible challenge" or "Follow this song with seven days of hope." Link to the matching page from long-form descriptions and appropriate pinned comments where clickable external links are available. Make the site the first channel profile link if the owner chooses to update it.

Current [YouTube guidance](https://support.google.com/youtube/answer/13748639) says Shorts descriptions/comments have non-clickable URLs, while clickable external links in long-form descriptions/comments require advanced features. For Shorts, use a channel-profile CTA or related long-form video with the destination. Recheck rules before implementation; do not assume external end-screen eligibility.

Use campaign parameters such as `utm_source=youtube&utm_medium=video_description&utm_campaign=weekly_quiz&utm_content=<video-id>` and a clean canonical URL. Do not invent the live domain.

## Monetization stages

1. Earn repeat use with free core Scripture reading, starter plans, and basic quizzes. Publish a sustainable weekly activity before expanding every section.
2. Validate demand for one original product: a family Bible challenge pack, Sunday school bundle, or guided devotional journal. Show a useful sample and measure interest. Interest is not a purchase.
3. Sell a defined deliverable with preview pages, a clear scope and usage license, tested checkout/download delivery, and support/refund information. Treat pricing as an experiment informed by audience, costs, and comparable products; do not promise income.
4. Consider membership only when monthly original resources or convenience features provide demonstrated recurring value. Account-based sync changes the current account-free design deliberately.
5. Optional voluntary support may fit earlier. Disclosed relevant affiliates or sponsorships can follow audience fit. Display ads require an explicit decision to revise the current no-advertising promise; neither approval nor useful income is assured.

Keep basic prayer participation and Scripture access freely useful. Do not sell claims of spiritual outcomes. Check rights for every song, recording, translation, image, and downloadable asset. A YouTube upload or embed does not grant republication or download rights. Verify the actual translation's permissions for the intended use; [Biblica's guidelines](https://www.biblica.com/general-use-guidelines/) illustrate why permissions cannot be assumed across translations or products.

## First experiment and measurement

An initial month can validate newsletter storage, publish a weekly challenge and matching short plan, add one rights-cleared companion, and draft matching CTAs. Adjust cadence to production capacity. Creation of this skill does not authorize publishing those CTAs.

Measure campaign arrivals, activity starts/completions, confirmed opt-ins, and seven-day returns. Suggested events: `quiz_start`, `quiz_complete`, `plan_start`, `plan_day_complete`, `subscribe_confirmed`, `product_preview`, `purchase_success`. Deduplicate purchases server-side if payments are implemented.

Completion rate = completions / starts. Opt-in rate = confirmed subscriptions / eligible visitors shown the offer. Compare cohorts with their own starting baseline before choosing targets. Website sessions alone cannot establish YouTube outbound click-through without a defined exposure denominator. Browser-local data cannot prove cross-device retention.

Use a suitable privacy/consent approach for analytics. Keep emails, private prayer/journal text, and children's identities out of event payloads. Start journals privately and locally; public prayer submissions require a separate moderation and privacy design.

Useful later inputs are aggregate recent top videos, language/geography, long-form versus Shorts traffic, and retention around CTAs. Request these only when needed; lack of private analytics need not block a small experiment.

## Delivery boundaries

For strategy requests, provide priorities, a concrete viewer journey, staged revenue options, dependencies, and measurement. For implementation requests, implement authorized scope and verify actual outcomes. Distinguish proposals from completed functionality. Verify subscriptions and delivery before calling a funnel operational; verify checkout/download before calling a product ready to sell.

This skill does not authorize channel edits, deployment, contacting subscribers, purchases, or enabling payments. Do not add unrelated song-source promotion to public copy.

Additional source: [YouTube channel profile links](https://support.google.com/youtubecreatorstudio/answer/2657964). Recheck public/indexed channel information rather than assuming it is current.
