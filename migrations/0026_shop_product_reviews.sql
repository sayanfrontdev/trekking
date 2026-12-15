CREATE TABLE shop_product_reviews (
  product_id TEXT NOT NULL,
  user_id TEXT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body TEXT NOT NULL CHECK (length(body) BETWEEN 10 AND 1200),
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (product_id, user_id)
);

CREATE INDEX shop_product_reviews_recent ON shop_product_reviews (product_id, updated_at DESC, user_id);
CREATE INDEX shop_product_reviews_user ON shop_product_reviews (user_id);
