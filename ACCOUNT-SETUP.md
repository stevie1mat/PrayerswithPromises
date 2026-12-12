# Optional accounts

Core Bible, prayer, song and quiz content remains available without an account.
The header account panel and `/account` support Google and verified email/password
accounts. `/account` is excluded from indexing and the sitemap.

## Local configuration

Keep the existing Google and session settings in `.dev.vars`. Add these two
entries in that same file, using the sending-only Resend key restricted to
`auth.prayerswithpromises.com`:

```dotenv
RESEND_API_KEY=your_resend_sending_key
EMAIL_FROM="Prayers With Promises <noreply@auth.prayerswithpromises.com>"
```

Never commit real keys. `.dev.vars`, its variants and local `.env` files are
ignored; `.dev.vars.example` and `.env.example` may contain placeholders only.
Keep `.dev.vars` at mode 0600. Restart the local development server after changing
bindings. Cloudflare dashboard secrets do not populate local `.dev.vars`.

Apply the additive schema with `npm run db:local`. Email/password sign-in is
available whenever account storage is configured; sending verification and reset
emails also requires the Resend settings. Missing email delivery does not hide
the email login form or its registration/recovery navigation.

## Production

The production Worker needs the existing `SESSION_SECRET`, Google secrets and
`RESEND_API_KEY`. `EMAIL_FROM` is a nonsecret Wrangler variable. Resend's verified
sender is `auth.prayerswithpromises.com`; click/open tracking stays disabled.

Migration `0002_email_accounts.sql` was applied to production D1 on December 12,
2026. It only adds tables and indexes; existing Google users, sessions and saved
records remain in place. The new Worker code has not been deployed as part of
the implementation. A Git push is separate from a manual Worker deployment;
check any repository-connected build automation before assuming it is inert.

Password hashing uses native scrypt at N=16384, r=8, p=5 (16 MiB profile).
Confirm production CPU allowance before enabling password flows on Workers Free;
local tests do not establish production CPU suitability. No paid upgrade or
Vercel migration has been performed. Google OAuth does not depend on this
password-hashing path. No real-account production login was performed.

## Account behavior

- Registration emails a single-use verification link, valid for 24 hours. The
  visitor chooses a password after proving access to the email address.
- Passwords accept 15–128 characters, including spaces; only salted scrypt hashes
  are stored. Token hashes, never the original bearer tokens, are stored in D1.
- Recovery links expire after 30 minutes. Resetting a password revokes existing
  sessions and requires a fresh sign-in with the new password.
- Links carry tokens in their URL fragment. Opening a link does not change an
  account; an explicit password submission with CSRF protection is required.
- D1-backed limits bound email sending and authentication requests across Worker
  instances. Provider failures report failure rather than claiming an email sent.
- Verifying password setup for an existing Google email preserves its account
  and saves. An email-only user connects Google explicitly while signed in; an
  email match alone does not silently link a Google login.
- Slack registration alerts are queued only when a new Google account or verified
  email account is created. Adding a password to an existing account, ordinary
  sign-ins and password resets do not create registration alerts. Messages
  contain only method and time, without names, emails, IDs or saved content.
- Set the incoming webhook in the secret `SLACK_REGISTRATION_WEBHOOK_URL`, locally
  in ignored `.dev.vars` and in Cloudflare's secret store. The selected channel is
  `#all-prayers-with-promises`. Never put the real URL in source control.
- Apply `0003_registration_notifications.sql` before deploying the new Worker.
  A durable outbox saves an alert in the same transaction as its account. Delivery
  runs after registration and retries via a five-minute cron. Failed alerts back
  off, up to eight attempts; failed rows remain available for operator inspection.
  A crash after Slack accepts a message but before D1 marks it sent may duplicate
  delivery. Slack failure does not fail registration.
- The webhook is configured separately from deploying the notification code.
  Saving the secret alone does not activate registration alerts on an older Worker.

## Validation

Use Node 22.12 or later. Build before running integration checks:

```sh
npm run typecheck
npm run build
npm run check:account
npm run check:email
```

The account suite runs the built Worker in Miniflare with temporary local D1,
synthetic users and actual HTTP cookies. The email suite uses SQLite and a fake
Resend transport; it sends no real email. Browser testing was stopped at the
user's request; the user will perform further browser acceptance checks.
