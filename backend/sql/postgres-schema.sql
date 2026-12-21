-- BSDO Sale PostgreSQL schema (converted from MySQL bsdo_sale)
-- Preserves all column names, types, and relationships.

-- Drop tables in dependency order (idempotent reset)
DROP TABLE IF EXISTS webrtc_signals CASCADE;
DROP TABLE IF EXISTS webrtc_messages CASCADE;
DROP TABLE IF EXISTS webrtc_rooms CASCADE;
DROP TABLE IF EXISTS withdrawal_requests CASCADE;
DROP TABLE IF EXISTS user_wallets CASCADE;
DROP TABLE IF EXISTS system_settings CASCADE;
DROP TABLE IF EXISTS stream_issues CASCADE;
DROP TABLE IF EXISTS social_links CASCADE;
DROP TABLE IF EXISTS settings CASCADE;
DROP TABLE IF EXISTS seller_codes CASCADE;
DROP TABLE IF EXISTS seller_activities CASCADE;
DROP TABLE IF EXISTS rental_transactions CASCADE;
DROP TABLE IF EXISTS rental_orders CASCADE;
DROP TABLE IF EXISTS referrals CASCADE;
DROP TABLE IF EXISTS products CASCADE;
DROP TABLE IF EXISTS payment_slips CASCADE;
DROP TABLE IF EXISTS payment_channels CASCADE;
DROP TABLE IF EXISTS password_resets CASCADE;
DROP TABLE IF EXISTS orders CASCADE;
DROP TABLE IF EXISTS order_notes CASCADE;
DROP TABLE IF EXISTS order_items CASCADE;
DROP TABLE IF EXISTS order_consents CASCADE;
DROP TABLE IF EXISTS inquiry_consents CASCADE;
DROP TABLE IF EXISTS product_rights_acceptances CASCADE;
DROP TABLE IF EXISTS account_consents CASCADE;
DROP TABLE IF EXISTS login_attempts CASCADE;
DROP TABLE IF EXISTS live_stream_viewers CASCADE;
DROP TABLE IF EXISTS live_stream_products CASCADE;
DROP TABLE IF EXISTS live_stream_comments CASCADE;
DROP TABLE IF EXISTS live_stream_chat_moderation CASCADE;
DROP TABLE IF EXISTS live_stream_chat CASCADE;
DROP TABLE IF EXISTS live_stream_analytics CASCADE;
DROP TABLE IF EXISTS live_streams CASCADE;
DROP TABLE IF EXISTS inquiry_messages CASCADE;
DROP TABLE IF EXISTS inquiries CASCADE;
DROP TABLE IF EXISTS customer_support_links CASCADE;
DROP TABLE IF EXISTS categories CASCADE;
DROP TABLE IF EXISTS cart_items CASCADE;
DROP TABLE IF EXISTS carousel_items CASCADE;
DROP TABLE IF EXISTS admin_keys CASCADE;
DROP TABLE IF EXISTS admin_activities CASCADE;
DROP TABLE IF EXISTS addresses CASCADE;
DROP TABLE IF EXISTS node_sessions CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- users
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  first_name VARCHAR(50) NOT NULL,
  last_name VARCHAR(50) NOT NULL,
  phone VARCHAR(210),
  account_number VARCHAR(50),
  email VARCHAR(100) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(20) DEFAULT 'client',
  store_name VARCHAR(100),
  business_type VARCHAR(50),
  status VARCHAR(20) DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- addresses
CREATE TABLE addresses (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  street VARCHAR(255) NOT NULL,
  city VARCHAR(100) NOT NULL,
  state VARCHAR(100) NOT NULL,
  zip_code VARCHAR(20) NOT NULL,
  country VARCHAR(100) NOT NULL DEFAULT 'United States',
  is_default INTEGER DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_addresses_user ON addresses(user_id);

-- admin_activities
CREATE TABLE admin_activities (
  id SERIAL PRIMARY KEY,
  admin_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  activity TEXT NOT NULL,
  ip_address VARCHAR(45) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_admin_activities_admin ON admin_activities(admin_id);

-- admin_keys
CREATE TABLE admin_keys (
  id SERIAL PRIMARY KEY,
  admin_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  security_key VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_admin_keys_admin ON admin_keys(admin_id);

-- carousel_items
CREATE TABLE carousel_items (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  image_path VARCHAR(500),
  link_url VARCHAR(500),
  sort_order INTEGER DEFAULT 0,
  is_active INTEGER DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_carousel_sort ON carousel_items(sort_order);
CREATE INDEX idx_carousel_active ON carousel_items(is_active);

-- cart_items
CREATE TABLE cart_items (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, product_id)
);
CREATE INDEX idx_cart_user ON cart_items(user_id);

-- categories
CREATE TABLE categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  status VARCHAR(20) DEFAULT 'active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- customer_support_links
CREATE TABLE customer_support_links (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  url VARCHAR(500) NOT NULL,
  description TEXT,
  icon VARCHAR(100),
  is_active INTEGER DEFAULT 1,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_support_active ON customer_support_links(is_active);
CREATE INDEX idx_support_sort ON customer_support_links(sort_order);

-- inquiries
CREATE TABLE inquiries (
  id SERIAL PRIMARY KEY,
  product_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL REFERENCES users(id),
  seller_id INTEGER NOT NULL REFERENCES users(id),
  message TEXT NOT NULL,
  status VARCHAR(20) DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_inquiries_product ON inquiries(product_id);
CREATE INDEX idx_inquiries_user ON inquiries(user_id);
CREATE INDEX idx_inquiries_seller ON inquiries(seller_id);

-- inquiry_messages
CREATE TABLE inquiry_messages (
  id SERIAL PRIMARY KEY,
  inquiry_id INTEGER NOT NULL REFERENCES inquiries(id),
  sender_id INTEGER NOT NULL,
  sender_type VARCHAR(20) NOT NULL,
  message TEXT NOT NULL,
  is_read INTEGER DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_inquiry_messages_inquiry ON inquiry_messages(inquiry_id);

-- live_streams
CREATE TABLE live_streams (
  id SERIAL PRIMARY KEY,
  seller_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  thumbnail_url VARCHAR(500),
  stream_key VARCHAR(100) NOT NULL,
  streaming_method VARCHAR(255) NOT NULL,
  invitation_code VARCHAR(32),
  invitation_enabled INTEGER DEFAULT 1,
  invitation_expiry TIMESTAMP,
  rtmp_url VARCHAR(500),
  hls_url VARCHAR(500),
  invite_code VARCHAR(128),
  invite_expires_at TIMESTAMP,
  is_live INTEGER DEFAULT 0,
  viewer_count INTEGER DEFAULT 0,
  max_viewers INTEGER DEFAULT 0,
  started_at TIMESTAMP,
  ended_at TIMESTAMP,
  scheduled_at TIMESTAMP,
  duration INTEGER DEFAULT 0,
  status VARCHAR(20) DEFAULT 'scheduled',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_streams_seller ON live_streams(seller_id);
CREATE INDEX idx_streams_category ON live_streams(category_id);
CREATE INDEX idx_streams_live ON live_streams(is_live);
CREATE INDEX idx_streams_status ON live_streams(status);

-- live_stream_analytics
CREATE TABLE live_stream_analytics (
  id SERIAL PRIMARY KEY,
  stream_id INTEGER NOT NULL REFERENCES live_streams(id) ON DELETE CASCADE,
  peak_viewers INTEGER DEFAULT 0,
  total_viewers INTEGER DEFAULT 0,
  total_comments INTEGER DEFAULT 0,
  total_products_featured INTEGER DEFAULT 0,
  total_sales NUMERIC(10,2) DEFAULT 0,
  engagement_score NUMERIC(5,2) DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_stream_analytics_stream ON live_stream_analytics(stream_id);

-- live_stream_chat
CREATE TABLE live_stream_chat (
  id SERIAL PRIMARY KEY,
  stream_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  message TEXT NOT NULL,
  message_type VARCHAR(30) DEFAULT 'text',
  is_seller INTEGER DEFAULT 0,
  is_pinned INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_chat_stream ON live_stream_chat(stream_id);
CREATE INDEX idx_chat_user ON live_stream_chat(user_id);
CREATE INDEX idx_chat_type ON live_stream_chat(message_type);
CREATE INDEX idx_chat_pinned ON live_stream_chat(is_pinned);
CREATE INDEX idx_chat_created ON live_stream_chat(created_at);

-- live_stream_chat_moderation
CREATE TABLE live_stream_chat_moderation (
  id SERIAL PRIMARY KEY,
  stream_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  action VARCHAR(20) NOT NULL DEFAULT 'mute',
  duration INTEGER DEFAULT 0,
  reason TEXT,
  expires_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_chat_mod_stream_user ON live_stream_chat_moderation(stream_id, user_id);
CREATE INDEX idx_chat_mod_expires ON live_stream_chat_moderation(expires_at);

-- live_stream_comments
CREATE TABLE live_stream_comments (
  id SERIAL PRIMARY KEY,
  stream_id INTEGER NOT NULL REFERENCES live_streams(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  comment TEXT NOT NULL,
  is_seller INTEGER DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_stream_comments_stream ON live_stream_comments(stream_id);
CREATE INDEX idx_stream_comments_user ON live_stream_comments(user_id);
CREATE INDEX idx_stream_comments_created ON live_stream_comments(created_at);

-- live_stream_products
CREATE TABLE live_stream_products (
  id SERIAL PRIMARY KEY,
  stream_id INTEGER NOT NULL REFERENCES live_streams(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL,
  featured_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  is_highlighted INTEGER DEFAULT 0,
  special_price NUMERIC(10,2),
  discount_percentage NUMERIC(5,2)
);
CREATE INDEX idx_stream_products_stream ON live_stream_products(stream_id);
CREATE INDEX idx_stream_products_product ON live_stream_products(product_id);

-- live_stream_viewers
CREATE TABLE live_stream_viewers (
  id SERIAL PRIMARY KEY,
  stream_id INTEGER NOT NULL REFERENCES live_streams(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  session_id VARCHAR(100) NOT NULL,
  ip_address VARCHAR(45),
  joined_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_activity TIMESTAMP,
  left_at TIMESTAMP,
  is_active INTEGER DEFAULT 1
);
CREATE INDEX idx_viewers_stream ON live_stream_viewers(stream_id);
CREATE INDEX idx_viewers_user ON live_stream_viewers(user_id);
CREATE INDEX idx_viewers_session ON live_stream_viewers(session_id);
CREATE INDEX idx_viewers_active ON live_stream_viewers(is_active);
CREATE INDEX idx_viewers_activity ON live_stream_viewers(last_activity);

-- login_attempts
CREATE TABLE login_attempts (
  id SERIAL PRIMARY KEY,
  email VARCHAR(100) NOT NULL,
  ip_address VARCHAR(45) NOT NULL,
  attempt_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  success INTEGER NOT NULL
);

-- node_sessions
CREATE TABLE node_sessions (
  session_id VARCHAR(128) PRIMARY KEY,
  expires INTEGER NOT NULL,
  data TEXT
);

-- payment_channels
CREATE TABLE payment_channels (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  type VARCHAR(30) NOT NULL,
  details TEXT NOT NULL,
  account_name VARCHAR(255),
  account_number VARCHAR(100),
  bank_name VARCHAR(255),
  branch_name VARCHAR(255),
  country VARCHAR(100),
  is_active INTEGER DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_channels_active ON payment_channels(is_active);

-- products
CREATE TABLE products (
  id SERIAL PRIMARY KEY,
  seller_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category_id INTEGER REFERENCES categories(id),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  image_url VARCHAR(255),
  price NUMERIC(10,2) NOT NULL,
  stock INTEGER NOT NULL DEFAULT 0,
  status VARCHAR(20) DEFAULT 'pending',
  payment_channel_id INTEGER REFERENCES payment_channels(id) ON DELETE SET NULL,
  verification_payment_status VARCHAR(20) DEFAULT 'pending',
  upload_fee NUMERIC(10,2),
  upload_fee_paid INTEGER DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  is_rental INTEGER DEFAULT 0,
  rental_price_per_day NUMERIC(10,2),
  rental_price_per_week NUMERIC(10,2),
  rental_price_per_month NUMERIC(10,2),
  min_rental_days INTEGER DEFAULT 1,
  max_rental_days INTEGER DEFAULT 30,
  security_deposit NUMERIC(10,2),
  product_type VARCHAR(20) DEFAULT 'regular',
  image_gallery TEXT,
  address TEXT,
  city VARCHAR(100),
  state VARCHAR(100),
  country VARCHAR(100),
  postal_code VARCHAR(20)
);
CREATE INDEX idx_products_seller ON products(seller_id);
CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_products_city ON products(city);
CREATE INDEX idx_products_country ON products(country);
CREATE INDEX idx_products_channel ON products(payment_channel_id);

-- payment_slips
CREATE TABLE payment_slips (
  id SERIAL PRIMARY KEY,
  product_id INTEGER NOT NULL,
  seller_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  slip_path VARCHAR(500) NOT NULL,
  amount NUMERIC(10,2) NOT NULL,
  verification_rate NUMERIC(5,2) DEFAULT 0.50,
  status VARCHAR(20) DEFAULT 'pending',
  admin_notes TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_slips_product ON payment_slips(product_id);
CREATE INDEX idx_slips_seller ON payment_slips(seller_id);
CREATE INDEX idx_slips_status ON payment_slips(status);

-- orders
CREATE TABLE orders (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  shipping_address_id INTEGER REFERENCES addresses(id),
  order_number VARCHAR(50) NOT NULL UNIQUE,
  total_amount NUMERIC(10,2) NOT NULL,
  status VARCHAR(20) DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_orders_user ON orders(user_id);
CREATE INDEX idx_orders_address ON orders(shipping_address_id);

-- order_items
CREATE TABLE order_items (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL,
  quantity INTEGER NOT NULL,
  price NUMERIC(10,2) NOT NULL
);
CREATE INDEX idx_order_items_order ON order_items(order_id);
CREATE INDEX idx_order_items_product ON order_items(product_id);

-- order_notes
CREATE TABLE order_notes (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  admin_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  note TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_order_notes_order ON order_notes(order_id);
CREATE INDEX idx_order_notes_admin ON order_notes(admin_id);

-- password_resets
CREATE TABLE password_resets (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL,
  token_hash VARCHAR(128) NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  used_at TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_password_resets_user ON password_resets(user_id);
CREATE INDEX idx_password_resets_token ON password_resets(token_hash);

-- order_consents
CREATE TABLE order_consents (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL UNIQUE,
  user_id INTEGER NOT NULL,
  terms_version VARCHAR(32) NOT NULL,
  consented_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_order_consents_user ON order_consents(user_id);

-- account_consents
CREATE TABLE account_consents (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE,
  terms_version VARCHAR(32) NOT NULL,
  privacy_version VARCHAR(32) NOT NULL,
  accepted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- product_rights_acceptances
CREATE TABLE product_rights_acceptances (
  id SERIAL PRIMARY KEY,
  product_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  rights_version VARCHAR(32) NOT NULL,
  accepted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_rights_product ON product_rights_acceptances(product_id);
CREATE INDEX idx_rights_user ON product_rights_acceptances(user_id);

-- inquiry_consents
CREATE TABLE inquiry_consents (
  id SERIAL PRIMARY KEY,
  inquiry_id INTEGER NOT NULL UNIQUE,
  user_id INTEGER NOT NULL,
  consent_version VARCHAR(32) NOT NULL,
  consented_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_inquiry_consent_user ON inquiry_consents(user_id);

-- referrals
CREATE TABLE referrals (
  id SERIAL PRIMARY KEY,
  inviter_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  invitee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  invitee_role VARCHAR(20) NOT NULL,
  referral_code VARCHAR(255),
  reward_to_inviter NUMERIC(10,2) DEFAULT 0,
  reward_to_invitee NUMERIC(10,2) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_referrals_inviter ON referrals(inviter_id);
CREATE INDEX idx_referrals_invitee ON referrals(invitee_id);

-- rental_orders
CREATE TABLE rental_orders (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rental_start_date DATE NOT NULL,
  rental_end_date DATE NOT NULL,
  total_rental_days INTEGER NOT NULL,
  total_rental_amount NUMERIC(10,2) NOT NULL,
  security_deposit NUMERIC(10,2) NOT NULL,
  status VARCHAR(20) DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_rental_orders_order ON rental_orders(order_id);
CREATE INDEX idx_rental_orders_product ON rental_orders(product_id);
CREATE INDEX idx_rental_orders_user ON rental_orders(user_id);

-- rental_transactions
CREATE TABLE rental_transactions (
  id SERIAL PRIMARY KEY,
  rental_order_id INTEGER NOT NULL REFERENCES rental_orders(id) ON DELETE CASCADE,
  transaction_type VARCHAR(30) NOT NULL,
  amount NUMERIC(10,2) NOT NULL,
  status VARCHAR(20) DEFAULT 'pending',
  transaction_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  notes TEXT
);
CREATE INDEX idx_rental_transactions_order ON rental_transactions(rental_order_id);

-- seller_activities
CREATE TABLE seller_activities (
  id SERIAL PRIMARY KEY,
  seller_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  activity TEXT NOT NULL,
  ip_address VARCHAR(45) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_seller_activities_seller ON seller_activities(seller_id);

-- seller_codes
CREATE TABLE seller_codes (
  id SERIAL PRIMARY KEY,
  seller_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  seller_code VARCHAR(50) NOT NULL UNIQUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP
);
CREATE INDEX idx_seller_codes_seller ON seller_codes(seller_id);

-- settings
CREATE TABLE settings (
  id SERIAL PRIMARY KEY,
  setting_key VARCHAR(100) NOT NULL UNIQUE,
  setting_value TEXT,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- social_links
CREATE TABLE social_links (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  url VARCHAR(500) NOT NULL,
  icon VARCHAR(100),
  is_active INTEGER DEFAULT 1,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_social_active ON social_links(is_active);
CREATE INDEX idx_social_sort ON social_links(sort_order);

-- stream_issues
CREATE TABLE stream_issues (
  id SERIAL PRIMARY KEY,
  stream_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  issue_type VARCHAR(30) NOT NULL,
  details TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_stream_issues_stream ON stream_issues(stream_id);
CREATE INDEX idx_stream_issues_user ON stream_issues(user_id);
CREATE INDEX idx_stream_issues_type ON stream_issues(issue_type);
CREATE INDEX idx_stream_issues_created ON stream_issues(created_at);

-- system_settings
CREATE TABLE system_settings (
  id SERIAL PRIMARY KEY,
  setting_key VARCHAR(100) NOT NULL UNIQUE,
  setting_value TEXT NOT NULL,
  description TEXT,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- user_wallets
CREATE TABLE user_wallets (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  balance NUMERIC(10,2) NOT NULL DEFAULT 0,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- webrtc_rooms
CREATE TABLE webrtc_rooms (
  id SERIAL PRIMARY KEY,
  room_id VARCHAR(120) NOT NULL UNIQUE,
  stream_id INTEGER NOT NULL,
  broadcaster_user_id INTEGER NOT NULL,
  broadcaster_client_id VARCHAR(120) NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_webrtc_rooms_stream_active ON webrtc_rooms(stream_id, is_active);
CREATE INDEX idx_webrtc_rooms_updated ON webrtc_rooms(updated_at);

-- webrtc_messages
CREATE TABLE webrtc_messages (
  id SERIAL PRIMARY KEY,
  room_id VARCHAR(255) NOT NULL,
  sender_id INTEGER NOT NULL,
  receiver_id INTEGER,
  message_type VARCHAR(20) NOT NULL,
  message_data TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_webrtc_messages_room ON webrtc_messages(room_id);
CREATE INDEX idx_webrtc_messages_sender ON webrtc_messages(sender_id);
CREATE INDEX idx_webrtc_messages_receiver ON webrtc_messages(receiver_id);
CREATE INDEX idx_webrtc_messages_type ON webrtc_messages(message_type);
CREATE INDEX idx_webrtc_messages_created ON webrtc_messages(created_at);

-- webrtc_signals
CREATE TABLE webrtc_signals (
  id SERIAL PRIMARY KEY,
  room_id VARCHAR(120) NOT NULL,
  sender_id INTEGER NOT NULL DEFAULT 0,
  sender_client_id VARCHAR(120) NOT NULL,
  target_client_id VARCHAR(120),
  sender_role VARCHAR(20) NOT NULL DEFAULT 'viewer',
  message_type VARCHAR(20) NOT NULL,
  message_data TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_webrtc_signals_room ON webrtc_signals(room_id);
CREATE INDEX idx_webrtc_signals_target ON webrtc_signals(room_id, target_client_id);
CREATE INDEX idx_webrtc_signals_sender ON webrtc_signals(room_id, sender_client_id);
CREATE INDEX idx_webrtc_signals_created ON webrtc_signals(created_at);

-- withdrawal_requests
CREATE TABLE withdrawal_requests (
  id SERIAL PRIMARY KEY,
  seller_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount NUMERIC(10,2) NOT NULL,
  payment_method VARCHAR(50) NOT NULL,
  payment_details TEXT NOT NULL,
  status VARCHAR(20) DEFAULT 'pending',
  admin_notes TEXT,
  processed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_withdrawals_seller ON withdrawal_requests(seller_id);
CREATE INDEX idx_withdrawals_status ON withdrawal_requests(status);

-- Reset sequences to max id after data import (run via migrate script)

