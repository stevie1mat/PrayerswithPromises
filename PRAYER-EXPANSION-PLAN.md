# Prayer library and community wall plan

December 13, 2026. Planning only; no public deployment or personal data collected.

## Current situation

The prayer library contains eight original entries in src/discover.json. The
page is a searchable card grid with one category per original entry. There is
no shared request store, submission endpoint, review system or community wall.
The app already has Cloudflare Worker/D1 hosting and optional accounts. Reading
prayers and submitting requests should remain available without login.

## Library expansion

Grow to approximately 48 distinct, edited prayers, rather than multiplying
near-identical pages. Keep all eight existing URLs. Organize the library into:

- Daily life: morning, evening, before sleep, beginning a week, travel, decisions.
- Peace and strength: worry, fear, loneliness, exhaustion, uncertainty, patience.
- Family and relationships: children, parents, marriage, friendship, conflict,
  forgiveness, caring for someone.
- Healing and loss: illness, surgery, recovery, caregivers, grief, remembrance.
- Work and provision: job search, work, exams, financial difficulty, a new role.
- Faith and gratitude: thanksgiving, repentance, trusting God, wisdom,
  perseverance, serving others, praying for the community.

Start with 16 missing high-need subjects (illness, surgery, grief, worry,
loneliness, children, marriage, forgiveness, job search, finances, exams,
travel, caregivers, patience, repentance and trusting God), then expand after
review. Use natural titles and genuinely different prayer text. Each detail
page needs an original prayer, accurately quoted and contextualized Scripture,
a useful short reflection, one practical step and relevant related prayers.
Do not promise healing or outcomes, invent author credits or pad word counts.
Use category filters with unique category names and explicit counts. Search
should cover titles, summaries and relevant terms. Keep existing theme/fonts.

## Page layout

Desktop: within the existing page container, a 2fr / 1fr grid. The left two-thirds
contain category navigation, search and prayer cards (two cards per row). The
right third is a sticky community panel with a visible heading, request button,
short explanation and a fixed-height wall. Use approximately 520–600px for the
wall while respecting shorter viewports and the site header.

Mobile: stack the request invitation and wall before the library cards, after
the search/category area, so requests do not require scrolling past dozens of
prayers. Avoid a narrow side panel or horizontal overflow.

## Request experience

Visitor chooses a category, writes a short request (20–600 characters), optionally
provides a display name (up to 40 characters), previews it and explicitly agrees
to publication. Anonymous is the default. Do not request email, phone, address,
medical documents or an account. Clearly explain that approved requests are
public and ask people to omit identifying details about themselves and others.

Recommended publication policy: review first. Submission confirmation says
“Received for review”; a request appears only after actual approval. No sample
requests presented as real people. An empty wall honestly invites the first
request. Service failures must show an error and preserve the visitor's draft.

Use D1 for shared persistence, not localStorage. Suggested fields: id,
display_name, category, request_text, status (pending/approved/rejected/removed),
created_at, approved_at, expires_at and a hashed deletion token. Return a private
removal code once and provide a removal form so an anonymous submitter can
withdraw their request without an email account. Never expose deletion tokens
or pending/rejected requests in public responses.

Recommended display lifecycle: approved requests remain visible for 30 days,
then leave the wall. Confirm storage retention and deletion policy before public
launch and update the privacy policy to describe the actual implementation.

## Movement and accessibility

Animate from top to bottom as requested: two copies of the same approved list
move continuously from -50% to 0 on the vertical axis. Hide the duplicate from
assistive technology and remove its interactive elements from keyboard focus.
Use slow linear movement with speed based on content height, not list length.
Pause on hover and keyboard focus; provide a persistent Pause/Resume button.
Respect prefers-reduced-motion by showing a stationary scrollable list. With
only one or two requests, show static cards rather than a repetitive empty loop.
Avoid an aria-live region on constantly moving cards. Preserve readable contrast.

## Backend and review

Public API: list approved, unexpired requests with a bounded result count; submit
with strict JSON/schema/body limits; withdraw with the private removal token.
Keep database and internal moderation details out of visitor messages. Use
parameterized queries, text-only rendering, same-origin enforcement and abuse
limits. The current in-memory Worker rate limiter alone is insufficient as a
durable global abuse control; select a persistent limiter or Cloudflare control
for public launch. No real requests or personal details sent to Slack.

A functioning review queue is part of the feature, not a future placeholder.
Reviewer access must use explicit authorization, never “any signed-in user”.
Choose the owner's review identity/configuration before enabling a hosted review
route. Actions: approve, reject and remove, with server-verified authorization
and CSRF protection. Owner can review locally during development; do not create
an insecure public admin bypass. A public Report button can quarantine/report
abuse without exposing reporter identity; rate-limit that endpoint as well.

## Search and initial HTML

Prerender the expanded library and every original prayer detail with matching
client metadata, canonical URLs, accurate Article/breadcrumb data, sitemap
coverage and meaningful links. The community wall is dynamic visitor content;
do not turn requests into thousands of indexable detail URLs. Keep the public
API out of search indexing. Render an honest loading/empty state in initial HTML.
Do not use community text as Organization-authored editorial prayer content.

## Acceptance checks

- Every new Scripture quotation matches the committed KJV source; existing URLs
  and original entries are preserved; category keys are unique.
- Submission persists in local D1; pending requests never appear publicly;
  approval makes them visible; rejection/removal/expiry hides them.
- Anonymous withdrawal works, invalid tokens fail, and unauthorized moderation
  cannot read the queue or change requests.
- Check malicious text, oversized requests, cross-origin posts, abuse limits,
  database errors and double submissions with synthetic local data only.
- Verify downward looping, seamless reset, pause/resume, keyboard focus,
  reduced motion, sparse/empty states and narrow screens. Browser testing remains
  stopped under the owner's earlier instruction unless they request it again.
- Build/typecheck/content/SEO/security checks must pass. Local migration only;
  remote migration, deployment and real-account tests require explicit approval.

## Decisions before implementation of shared publishing

Publication policy (review-first recommended) has been asked in the conversation.
Review identity, launch abuse protection and privacy retention must be made
concrete before enabling public collection. These do not block writing the
original prayer library or constructing the layout with an honest empty state.
