-- BSDO migration hardening (run manually in MySQL)
-- Cart table (used by NestJS cart module)
CREATE TABLE IF NOT EXISTS cart_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  product_id INT NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_cart_user_product (user_id, product_id),
  INDEX idx_cart_user (user_id),
  INDEX idx_cart_product (product_id)
);

-- Password reset tokens
CREATE TABLE IF NOT EXISTS password_resets (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  token_hash VARCHAR(128) NOT NULL,
  expires_at DATETIME NOT NULL,
  used_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_pr_user (user_id),
  INDEX idx_pr_token_hash (token_hash)
);

-- Suggested indexes (adjust names if they already exist)
-- CREATE INDEX idx_products_status_created ON products(status, created_at);
-- CREATE INDEX idx_products_seller ON products(seller_id);
-- CREATE INDEX idx_orders_user ON orders(user_id);
-- CREATE INDEX idx_orders_status ON orders(status);
-- CREATE INDEX idx_order_items_order ON order_items(order_id);
-- CREATE INDEX idx_messages_inquiry ON messages(inquiry_id);
-- CREATE INDEX idx_withdrawals_seller_status ON withdrawal_requests(seller_id, status);
