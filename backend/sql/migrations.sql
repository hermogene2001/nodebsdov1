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

-- Record the terms version accepted when a consumer submits an order.
CREATE TABLE IF NOT EXISTS order_consents (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  user_id INT NOT NULL,
  terms_version VARCHAR(32) NOT NULL,
  consented_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_order_consent (order_id),
  INDEX idx_order_consent_user (user_id)
);

-- Record the legal notices acknowledged when a user creates an account.
CREATE TABLE IF NOT EXISTS account_consents (
  user_id INT PRIMARY KEY,
  terms_version VARCHAR(32) NOT NULL,
  privacy_version VARCHAR(32) NOT NULL,
  accepted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Keep a versioned record of sellers' listing accuracy and image rights confirmations.
CREATE TABLE IF NOT EXISTS product_rights_acceptances (
  id INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT NOT NULL,
  user_id INT NOT NULL,
  rights_version VARCHAR(32) NOT NULL,
  accepted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_rights_product (product_id),
  INDEX idx_rights_user (user_id)
);

-- Record buyer confirmation before sending an inquiry and account details to a seller.
CREATE TABLE IF NOT EXISTS inquiry_consents (
  id INT AUTO_INCREMENT PRIMARY KEY,
  inquiry_id INT NOT NULL,
  user_id INT NOT NULL,
  consent_version VARCHAR(32) NOT NULL,
  consented_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_inquiry_consent (inquiry_id),
  INDEX idx_inquiry_consent_user (user_id)
);

-- Suggested indexes (adjust names if they already exist)
-- CREATE INDEX idx_products_status_created ON products(status, created_at);
-- CREATE INDEX idx_products_seller ON products(seller_id);
-- CREATE INDEX idx_orders_user ON orders(user_id);
-- CREATE INDEX idx_orders_status ON orders(status);
-- CREATE INDEX idx_order_items_order ON order_items(order_id);
-- CREATE INDEX idx_messages_inquiry ON messages(inquiry_id);
-- CREATE INDEX idx_withdrawals_seller_status ON withdrawal_requests(seller_id, status);
