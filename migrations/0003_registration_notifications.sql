-- One durable alert per completed new account, not per login or reset.
CREATE TABLE registration_notifications (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  method TEXT NOT NULL CHECK(method IN ('email', 'google')),
  registered_at INTEGER NOT NULL,
  sent_at INTEGER,
  attempts INTEGER NOT NULL DEFAULT 0,
  next_attempt_at INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX registration_notifications_pending
  ON registration_notifications(sent_at, next_attempt_at);
