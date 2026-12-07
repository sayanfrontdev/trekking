CREATE TABLE auth_email_codes (scope TEXT PRIMARY KEY, hash TEXT NOT NULL, expires INTEGER NOT NULL);
DELETE FROM auth_sessions WHERE user_id IN (SELECT id FROM auth_users WHERE email_verified = 0);
ALTER TABLE auth_sessions ADD COLUMN provider_email TEXT;
