CREATE TABLE support_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  message_key TEXT NOT NULL UNIQUE,
  request_key TEXT NOT NULL,
  member_id TEXT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
  from_admin INTEGER NOT NULL CHECK (from_admin IN (0, 1)),
  body TEXT NOT NULL DEFAULT '',
  file_name TEXT,
  file_type TEXT,
  file_size INTEGER,
  created_at INTEGER NOT NULL,
  UNIQUE (member_id, from_admin, request_key)
);

CREATE INDEX support_messages_member_order ON support_messages(member_id, id DESC);

CREATE TABLE support_file_chunks (
  message_key TEXT NOT NULL REFERENCES support_messages(message_key) ON DELETE CASCADE,
  chunk_index INTEGER NOT NULL,
  data BLOB NOT NULL,
  PRIMARY KEY (message_key, chunk_index)
);
