-- Prayers With Promises: optional Google accounts and synced personal data.
-- Apply locally:  npm run db:local
-- Apply remotely: npm run db:remote   (after `wrangler d1 create` and setting database_id)

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  google_sub TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL,
  name TEXT,
  picture TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,          -- SHA-256 of the session token; the token is only in the cookie
  user_id TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS sessions_expires ON sessions(expires_at);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);

-- One row per saved thing: a verse highlight, a note, a bookmark, a chapter read,
-- a plan day, a quiz best score or a preference. Per-item rows are what make
-- concurrent edits safe: two devices can change different items at once.
CREATE TABLE IF NOT EXISTS records (
  user_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  item_key TEXT NOT NULL,
  value TEXT,                    -- JSON; NULL for a tombstone
  updated_at INTEGER NOT NULL,   -- last write time in milliseconds
  deleted INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, kind, item_key),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS records_user ON records(user_id);
