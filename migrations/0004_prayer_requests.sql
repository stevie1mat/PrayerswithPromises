CREATE TABLE prayer_requests (
  id TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  category TEXT NOT NULL,
  request_text TEXT NOT NULL CHECK(length(request_text) BETWEEN 20 AND 600),
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
  created_at INTEGER NOT NULL,
  approved_at INTEGER,
  expires_at INTEGER NOT NULL,
  removal_hash TEXT NOT NULL UNIQUE
);
CREATE INDEX prayer_requests_public ON prayer_requests(status, expires_at, approved_at);
CREATE TABLE prayer_request_limits (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  reset_at INTEGER NOT NULL
);
