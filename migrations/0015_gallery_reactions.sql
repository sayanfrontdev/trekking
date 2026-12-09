CREATE TABLE IF NOT EXISTS gallery_reactions (
  id TEXT PRIMARY KEY NOT NULL,
  photo TEXT NOT NULL,
  user_id TEXT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('like', 'comment')),
  body TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS gallery_one_like ON gallery_reactions(photo, user_id) WHERE kind = 'like';
CREATE INDEX IF NOT EXISTS gallery_reactions_photo ON gallery_reactions(photo, kind, created_at DESC, id DESC);
