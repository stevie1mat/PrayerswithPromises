-- Additive migration: existing users, Google identities, sessions and saves stay intact.
-- Email-only users receive a reserved `local:<user id>` google_sub value because
-- the original users schema requires a non-null identity. It is never accepted
-- as a Google subject; the reserved local namespace is rejected by OAuth.
CREATE TABLE email_credentials (
  email TEXT PRIMARY KEY COLLATE NOCASE,
  user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  password_hash TEXT NOT NULL,
  verified_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE TABLE email_tokens (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL COLLATE NOCASE,
  purpose TEXT NOT NULL CHECK(purpose IN ('register', 'reset')),
  name TEXT,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX email_tokens_expiry ON email_tokens(expires_at);
CREATE INDEX email_tokens_address ON email_tokens(email);
CREATE TABLE auth_limits (
  id TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX auth_limits_expiry ON auth_limits(expires_at);
