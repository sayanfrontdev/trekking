ALTER TABLE support_messages ADD COLUMN edited_at INTEGER;
ALTER TABLE support_messages ADD COLUMN deleted_at INTEGER;
ALTER TABLE support_messages ADD COLUMN seen_at INTEGER;

CREATE TABLE support_message_changes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id TEXT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
  message_id INTEGER NOT NULL REFERENCES support_messages(id) ON DELETE CASCADE
);

CREATE INDEX support_message_changes_member_order ON support_message_changes(member_id, id);

CREATE TRIGGER support_message_track_changes
AFTER UPDATE OF edited_at, deleted_at, seen_at ON support_messages
WHEN NEW.edited_at IS NOT OLD.edited_at OR NEW.deleted_at IS NOT OLD.deleted_at OR NEW.seen_at IS NOT OLD.seen_at
BEGIN
  INSERT INTO support_message_changes (member_id, message_id) VALUES (NEW.member_id, NEW.id);
  DELETE FROM support_file_chunks
    WHERE message_key = NEW.message_key AND OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL;
END;
