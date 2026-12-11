CREATE INDEX support_messages_unread ON support_messages(from_admin, member_id)
  WHERE seen_at IS NULL AND deleted_at IS NULL;
