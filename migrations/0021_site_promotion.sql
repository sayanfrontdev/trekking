CREATE TABLE IF NOT EXISTS site_promotion (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  content_json TEXT NOT NULL,
  published INTEGER NOT NULL CHECK (published IN (0, 1))
);
