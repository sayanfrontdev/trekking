CREATE TABLE shop_orders (
  id TEXT PRIMARY KEY NOT NULL,
  request_hash TEXT NOT NULL,
  lines_json TEXT NOT NULL,
  delivery_json TEXT NOT NULL,
  subtotal INTEGER NOT NULL CHECK (subtotal > 0),
  shipping INTEGER NOT NULL CHECK (shipping >= 0),
  total INTEGER NOT NULL CHECK (total = subtotal + shipping),
  mode TEXT NOT NULL CHECK (mode IN ('test', 'live')),
  status TEXT NOT NULL CHECK (status IN ('creating', 'ready', 'creation_failed', 'paid')),
  provider_order_id TEXT UNIQUE,
  payment_id TEXT UNIQUE,
  created_at INTEGER NOT NULL,
  paid_at INTEGER
);

CREATE INDEX shop_orders_recent ON shop_orders (created_at DESC);
