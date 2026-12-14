# Prayer library and community requests

Implemented locally December 13, 2026. No remote migration, deployment, account
interaction or browser testing. Use nvm Node 22 for all Node/npm/Wrangler commands:

```sh
source "$HOME/Library/Application Support/Herd/config/nvm/nvm.sh"
nvm use 22
```

## Library

98 original prayers: the existing eight and 90 new entries. Each has a prayer,
KJV Scripture, reflection and practical step. Nine topic collections contain
10–12 prayers each. Existing prayer URLs are retained. Edit src/discover.json;
topic definitions are in src/prayerTopics.json. Scripture quotations come from
the committed public/bible files and are checked against them.

/prayers and /prayers/topic/:topic use a two-thirds library / one-third wall
layout on desktop. On small screens, the wall follows the library content.
Each prayer and topic page is prerendered using its React component and included
in the sitemap. Search works across title, summary, category and prayer text.

## Request wall

Anonymous submission without login; optional display name; 20–600 characters;
explicit public-display consent. No email requested. Obvious email addresses,
phone numbers and links are rejected; moderators still need to review content
for private details and abuse. No prayer text is sent to Slack.

Only approved, unexpired requests appear publicly (up to 30, newest approval
first). With at least three requests the wall loops downward. There is no visible
pause button, as requested. Hover/focus holds the text still; reduced-motion
preferences show a stationary scrollable list. Smaller lists remain stationary.
The empty state is real; no illustrative requests were inserted into local or
production data. Visual motion has not been browser-tested under the owner's
standing instruction to leave browser testing to them.

Submissions persist in D1, initially pending review. Pending requests expire
30 days after submission; approval starts a 30-day public period. Repeat approval
cannot extend it. Rejection/removal deletes text immediately. Expired requests
are excluded from responses immediately; the existing five-minute scheduled
Worker handler deletes expired rows and obsolete rate counters. Database backup
retention is governed separately by the hosting setup.

Submission returns a private removal code once; only its SHA-256 hash is stored.
Visitors can withdraw with that code using the wall's removal form. The API is
uncached/noindex and never exposes removal hashes, pending text or IP-derived
rate-limit keys in public responses.

## Moderation

/prayer-review is a noindex moderator page. No account is needed, but the review
API requires a long configured secret bearer key; public account sign-in does
not grant moderator permission. The key stays in page memory, never browser
storage or a URL. Use Lock review when finished.

A random PRAYER_MODERATOR_TOKEN is configured only in ignored .dev.vars for local
use, mode 0600. The owner can read that file locally and enter the value into the
review form; do not print it in logs, documentation or chat. Both storage and a
key of at least 32 characters are required before the service accepts requests.
Never reuse a production key in tests. Set a production secret only as part of
an explicitly authorized launch.

The review page lists up to 100 unexpired submissions, pending first and oldest first. Approve makes a
pending request public; Reject and delete removes it; Remove and delete removes
an approved request. Review is text-only. Check requests and names for private
information, abuse and unauthorized information about others before approval.

## Storage and limits

Migration 0004_prayer_requests.sql was applied locally only. Tables are
prayer_requests and prayer_request_limits. State-changing requests require the
exact site Origin and JSON under 8KB. SQL is parameterized. Persistent atomic
D1 counters enforce three submissions/hour per IP-derived keyed hash, 15 removal
attempts/hour and 240 review operations/hour. A global submission cap is 500/hour.
Cloudflare's trusted visitor-IP header is used; arbitrary X-Forwarded-For is not.
On local development, visitors share the local rate bucket. No raw IP is stored
in these tables. There is no automated content-classification or CAPTCHA claim.

## Verification and preview

Build/typecheck, content, SEO, security and redirect checks passed. The isolated
Worker/D1 suite covers consent, body size, contact rejection, origin enforcement,
pending privacy, authenticated review, approval, repeated approval, withdrawal,
rejection, expiry, credential hashing and persistent quotas with synthetic data.
Run npm run check:prayers after npm run build. It does not interact with real
accounts or the running preview's D1 data.

At the latest HTTP check, the existing preview on port 5331 served /prayers and
/prayers/topic/strength with 200 and the API returned an empty request list.
The existing port 5330 process remained running but timed out. No server was
stopped or restarted. A DEV-only fallback now serves the Vite HTML entry for
prayer routes; production retains prerendered pages and missing-route 404s.
