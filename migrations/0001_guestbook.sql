CREATE TABLE guestbook_messages (
  id TEXT PRIMARY KEY NOT NULL,
  nickname TEXT NOT NULL DEFAULT '' CHECK (length(nickname) <= 40),
  body TEXT NOT NULL CHECK (length(body) BETWEEN 1 AND 500),
  visibility TEXT NOT NULL,
  state TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  submission_fingerprint TEXT NOT NULL,
  CHECK (
    (visibility = 'private' AND state = 'received') OR
    (visibility = 'public' AND state IN ('pending', 'published', 'hidden'))
  )
) STRICT;

CREATE INDEX guestbook_messages_recent ON guestbook_messages (created_at DESC, id DESC);
CREATE INDEX guestbook_messages_published ON guestbook_messages (created_at DESC, id DESC)
  WHERE visibility = 'public' AND state = 'published';

CREATE TABLE guestbook_rate_limits (
  window_start INTEGER NOT NULL,
  fingerprint TEXT NOT NULL,
  attempts INTEGER NOT NULL,
  PRIMARY KEY (window_start, fingerprint)
) STRICT;
