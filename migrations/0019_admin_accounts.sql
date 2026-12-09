ALTER TABLE auth_users ADD COLUMN blocked_until INTEGER NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS auth_sessions_user_expiry ON auth_sessions(user_id, expires_at);
CREATE INDEX IF NOT EXISTS auth_users_directory_order ON auth_users(created_at DESC, id DESC);
