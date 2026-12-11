# Project instructions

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
