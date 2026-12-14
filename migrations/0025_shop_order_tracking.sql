ALTER TABLE shop_orders ADD COLUMN payment_checked_at INTEGER;
ALTER TABLE shop_orders ADD COLUMN shipped_at INTEGER;
ALTER TABLE shop_orders ADD COLUMN delivered_at INTEGER;
ALTER TABLE shop_orders ADD COLUMN estimated_delivery TEXT;
