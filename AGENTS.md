# Project instructions

## Google OAuth production — December 11, 2026

The user explicitly requested Google Cloud Console production publishing.
Project prayerswithpromises (229378871953), external OAuth app Prayers With
Promises, is now **In production**. Confirmed on the Audience page after a
fresh reload. The three configured scopes remain openid, userinfo.email and
userinfo.profile; Google lists no sensitive/restricted scopes and says data
access verification is not required. Do not interpret the generic user-cap
panel as a new sensitive-scope request.

Completed missing Branding links: homepage https://prayerswithpromises.com/,
privacy https://prayerswithpromises.com/privacy, terms
https://prayerswithpromises.com/terms. Published factual policy pages describing
optional Google identity/account storage, cookies, Cloudflare, YouTube thumbnails
and click-to-load players, retention and support requests. Added homepage footer
links. The About initial HTML incorrectly claimed no accounts; it now renders
from the actual About component. Theme/fonts remain. Supporting Worker version:
0c16f045-feff-4a35-8609-3b01bb263b54. Build, typecheck, SEO/security checks passed;
both public policy pages were confirmed available without signing in.

Separate branding verification was attempted. Google rejected ownership proof:
"The website of your home page URL ... is not registered to you." The Console
instructs verifying homepage ownership and waiting 24 hours before retrying.
Prior Search Console Domain verification remains recorded, but its relationship
to the current Cloud/OAuth account was not confirmed. Do not claim the brand is
verified, its name is shown to users, or that simply waiting will resolve this.
The app remains In production; this branding issue does not reverse publishing.

No Google OAuth credentials/callbacks/scopes changed, no real-account sign-in
test occurred, no logo was uploaded, and no DNS records or Search Console
ownership were changed. Evidence: channel-audit/google-oauth-production.json.
Earlier notes saying OAuth is Testing are superseded. Future real-account
sign-in tests still require explicit user approval.

@/Users/stevenmathew/.codex/RTK.md

Read `CHAT-HISTORY.md` before continuing work in this project. It records the conversation, final decisions, completed changes, verification evidence, domain ownership and unfinished work. Preserve the current theme/fonts/layout and keep core content accessible without login.

## Icon rule

Do not use a sparkles icon anywhere in this project. This includes `Sparkles`
from `lucide-react`, any star-burst icon, and the ✨ glyph. Use a plain icon
that matches the meaning instead, such as `Trophy` for quizzes.

## Account service setup — December 10, 2026

- Cloudflare account: `3a667cbfe741f60be69a21d1fed5e4a0`.
- Remote D1 database: `prayers-with-promises`, ID
  `1a371e94-e445-4d68-b58b-269f33f83c2f`; binding `DB`.
- Remote account tables (`users`, `sessions`, `records`), their indexes and
  migration tracking for `0001_accounts.sql` were created and verified in the
  Cloudflare dashboard. `wrangler.jsonc` contains the real account/database IDs.
- Google Cloud project: `prayerswithpromises` (number `229378871953`).
  OAuth brand: **Prayers With Promises**. Web client:
  **Prayers With Promises Web**. External audience remains in **Testing**, with
  the project owner's account added as a test user.
- Saved OAuth callbacks:
  `https://prayerswithpromises.com/api/auth/google/callback` and
  `http://localhost:5330/api/auth/google/callback`.
- Authorized domain: `prayerswithpromises.com`; homepage configured.
  Declared scopes: `openid`, `userinfo.email`, `userinfo.profile` only.
  Public privacy/terms links and production publishing remain unfinished.
- Credentials are in the git-ignored `.dev.vars` with file mode 0600. Never
  print, commit, or copy their values into documentation. The first OAuth
  secret appeared in a diagnostic, was replaced, and is confirmed disabled.
- The user personally completed Google's User Data Policy agreement.
- Real Google sign-in succeeded locally using local D1. This does not verify
  remote D1 integration, production HTTPS cookies or cross-device behavior.
- No website deployment, DNS changes, production Worker secrets or remote
  Worker binding was performed. The local config alone does not configure a
  hosted Worker. Google remains in testing mode.

## Scope clarification

The user requested service configuration and objected to the additional real
sign-in testing. Do not initiate real sign-in, user-account interaction tests,
public deployment, or Google production publishing without explicit approval
for that action. Do not treat configuration authorization as authorization for
those additional actions. Keep future updates within the requested scope.

## Hosting status — latest, December 10, 2026

- User explicitly authorized hosting on Cloudflare (“ok host on that”).
- Worker `prayers-with-promises` is deployed at
  `https://prayers-with-promises.prayers-with-promises.workers.dev`.
- Remote `DB` binding and all three production secret names are configured.
  Remote migration listing reports no pending migrations. Public pages/API and
  private-file 404s were verified without signing in; evidence is in
  `channel-audit/cloudflare-public-check.json`.
- Worker name/build path changed to `dist/prayers_with_promises`. The deploy
  script uses that generated config. Postbuild removes dangling map comments
  along with source maps so Wrangler can deploy the bundle.
- Domain added to Cloudflare Free; five original DNS records imported. The user
  chose to perform the nameserver change themselves. Public DNS now confirms
  `christina.ns.cloudflare.com` and `finley.ns.cloudflare.com`; the user's
  screenshot shows the zone active. The assistant did not save the registrar
  nameserver change.
- IMPORTANT: custom-domain routes and SITE_ORIGIN are prepared locally in
  wrangler.jsonc and the latest build but have NOT yet been deployed. The
  custom domain's HTTPS handshake failed on the latest public check. Domain
  attachment and HTTPS verification remain unfinished.
- Use Brave, never the system default browser for setup. Future Wrangler login
  should use `--browser=false` and open its authorization URL in Brave.
- User took over the registrar step (“tell me i'll do it”). Latest “check” was
  handled read-only. No further real-account sign-in tests were performed.

This hosting update supersedes the earlier statement that nothing was deployed.
Google OAuth remains in Testing; do not publish it or test real accounts without
explicit approval.

## Search Console and canonical hosting — latest status

- The user completed the nameserver switch and attached both apex and www
  custom domains through Cloudflare's dashboard. HTTPS and content at
  `https://prayerswithpromises.com` now work. Earlier unresolved-domain notes
  above are historical and superseded.
- The user verified the Search Console Domain property
  `sc-domain:prayerswithpromises.com`, then authorized its SEO setup in Brave.
- Submitted `https://prayerswithpromises.com/sitemap.xml`; Google's refreshed
  report confirms **Success**, **5,332 discovered pages**, zero sitemap videos.
  This is discovery, not proof all pages are indexed.
- Google accepted indexing requests for `/`, `/prayers` and `/songs`. They
  were not indexed at inspection time. Performance/Core Web Vitals and crawl
  reports still lack data; no ranking or indexing-time guarantee was made.
- Manual actions and Security issues both report “No issues detected”.
  Temporary removals report no requests in the last six months.
- With explicit user approval (“Yes, publish the redirects”), deployed 308
  redirects from HTTP, www and the main workers.dev alias to the canonical
  HTTPS apex. Paths and query strings are preserved. Local development is
  excluded. Public preview URLs are disabled; main workers.dev remains enabled
  to redirect visitors. No SITE_ORIGIN override is needed: redirected requests
  use the canonical host while local requests retain their local origin.
- Current Worker version: `f3395e79-d116-4b70-8a2b-66562f10ab75`.
  Both custom domains, D1 and secrets remain configured.
- Added `src/worker/canonical.ts` and `npm run check:redirects` (10 cases).
  Build/typecheck/content/security/SEO checks pass; 10 public live responses
  were verified, including redirects, sitemap count and removed-route 404.
- Evidence: `channel-audit/search-console-setup.json`,
  `search-console-sitemap-confirmation.json`, `search-console-live-redirects.json`.
- No real-account sign-in test or Google OAuth production publishing was done.
  Keep the Search Console verification DNS record. Stay within the user's
  approved scope for future browser/configuration actions.

## Content import — December 11, 2026

- Imported the owner's original content from
  `https://github.com/ImageGrabber/quiz-master-admin-boost`: 1,291 questions in
  14 quiz pages, 10 new kids' stories (plus quizzes on 6 existing stories), 16
  studies and 5 Bible answers. 49 new URLs, all prerendered and in the sitemap.
  Local only; nothing deployed.
- Read `CONTENT-IMPORT-AUDIT.md` before touching imported content. It lists every
  source path, count, duplicate, merge, exclusion and missing datum.
- Generate with `npm run import:quiz-master` (source staged in the git-ignored
  `.import/quiz-master-src`). Files in `src/imported/` are generated; change the
  script, not the generated files. `.import/manifest.json` traces each item.
- `npm run check:import` (inside `check:content`) guards the import: unique
  slugs, playable answers, real Bible chapters, no raw HTML, no banned icon,
  manifest coverage and a built page per route.
- Do not republish the source's song lyrics or its platform articles. Source
  bylines are placeholder names and stay unpublished until the owner confirms
  them.

## Channel-to-site setup — December 11, 2026

- The channel profile now has one external link, title **Prayers With
  Promises**, URL `https://prayerswithpromises.com`. The channel description
  ends with: “Read the prayers, sing the songs and study Scripture at
  https://prayerswithpromises.com”. Both were published in Studio and checked
  on the public About page.
- Channel: `UCLYAvOLIC0vYV9mnIaqXLXQ`, handle `@prayerswithpromises`.
- Upload descriptions still carry the retired promo domains
  `biblequizcompetition.com`, `phinstudio.com` and `thegospelwords.com`.
  Replacing them with the site and one short invitation is planned but **not
  applied**. Backup, checklist and per-upload audit live in
  `channel-audit/website-audit/`.
- Shorts descriptions do not give clickable links. Use the channel-profile
  website link and a related long-form video instead.
- Upload defaults and pinned comments are unchanged.
