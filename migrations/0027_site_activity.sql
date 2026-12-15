CREATE TABLE site_activity (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  action TEXT NOT NULL CHECK (action IN ('copy', 'context_menu', 'image_drag', 'text_drag', 'view_source', 'devtools')),
  path TEXT NOT NULL,
  user_id TEXT REFERENCES auth_users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL
);

CREATE INDEX site_activity_created_at ON site_activity (created_at);

CREATE TRIGGER site_activity_prune AFTER INSERT ON site_activity BEGIN
  DELETE FROM site_activity WHERE id <= NEW.id - 2000 OR created_at < NEW.created_at - 2592000000;
END;
