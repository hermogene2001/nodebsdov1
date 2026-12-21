/**
 * Migrate all data from MySQL bsdo_sale to PostgreSQL.
 * Requires MySQL (XAMPP) running and PostgreSQL running (Docker: bsdo-postgres).
 *
 * Usage: node scripts/migrate-mysql-to-postgres.js
 */
const mysql = require('mysql2/promise');
const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

const mysqlConfig = {
  host: process.env.MYSQL_HOST || 'localhost',
  port: Number(process.env.MYSQL_PORT) || 3306,
  user: process.env.MYSQL_USER || 'root',
  password: process.env.MYSQL_PASS || '',
  database: process.env.MYSQL_DB || 'bsdo_sale',
};

const pgConfig = {
  host: process.env.PG_HOST || 'localhost',
  port: Number(process.env.PG_PORT) || 5432,
  user: process.env.PG_USER || 'postgres',
  password: process.env.PG_PASS || 'bsdo_secret',
  database: process.env.PG_DB || 'bsdo_sale',
};

// Tables in dependency-safe insertion order (parents before children)
const TABLES = [
  'users', 'addresses', 'admin_activities', 'admin_keys', 'carousel_items',
  'categories', 'payment_channels', 'cart_items', 'customer_support_links',
  'products', 'payment_slips', 'orders', 'order_items', 'order_notes',
  'order_consents', 'account_consents', 'password_resets', 'inquiries',
  'inquiry_messages', 'live_streams', 'live_stream_analytics', 'live_stream_chat',
  'live_stream_chat_moderation', 'live_stream_comments', 'live_stream_products',
  'live_stream_viewers', 'login_attempts', 'node_sessions', 'referrals',
  'rental_orders', 'rental_transactions', 'seller_activities', 'seller_codes',
  'settings', 'social_links', 'stream_issues', 'system_settings', 'user_wallets',
  'webrtc_rooms', 'webrtc_messages', 'webrtc_signals', 'withdrawal_requests',
];

// Columns that were tinyint(1) in MySQL -> boolean in PG
const BOOLEAN_COLUMNS = new Set([
  'addresses.is_default', 'carousel_items.is_active', 'customer_support_links.is_active',
  'inquiry_messages.is_read', 'live_stream_chat.is_seller', 'live_stream_chat.is_pinned',
  'live_stream_products.is_highlighted', 'live_stream_viewers.is_active',
  'login_attempts.success', 'payment_channels.is_active', 'products.upload_fee_paid',
  'products.is_rental', 'social_links.is_active', 'webrtc_rooms.is_active',
]);

// Columns that were decimal in MySQL -> numeric in PG (pg returns strings, keep as-is)
const NUMERIC_COLUMNS = new Set([
  'live_stream_analytics.total_sales', 'live_stream_analytics.engagement_score',
  'live_stream_products.special_price', 'live_stream_products.discount_percentage',
  'orders.total_amount', 'order_items.price', 'payment_channels.details',
  'payment_slips.amount', 'payment_slips.verification_rate', 'products.price',
  'products.upload_fee', 'products.rental_price_per_day', 'products.rental_price_per_week',
  'products.rental_price_per_month', 'products.security_deposit',
  'referrals.reward_to_inviter', 'referrals.reward_to_invitee',
  'rental_orders.total_rental_amount', 'rental_orders.security_deposit',
  'rental_transactions.amount', 'user_wallets.balance', 'withdrawal_requests.amount',
]);

function normalizeValue(table, column, value) {
  if (value === null || value === undefined) return null;
  const key = `${table}.${column}`;
  if (BOOLEAN_COLUMNS.has(key)) return Number(value) ? 1 : 0;
  // MySQL returns Date objects for timestamp/datetime; pg accepts Date directly
  if (value instanceof Date) return value;
  // Buffer (for binary columns)
  if (Buffer.isBuffer(value)) return value.toString('utf8');
  return value;
}

async function main() {
  console.log('Connecting to MySQL...');
  const my = await mysql.createConnection(mysqlConfig);
  console.log('Connecting to PostgreSQL...');
  const pg = new Pool(pgConfig);

  // Reset schema
  console.log('Resetting PostgreSQL schema...');
  const schemaSql = fs.readFileSync(path.join(__dirname, '..', 'sql', 'postgres-schema.sql'), 'utf8');
  await pg.query(schemaSql);
  console.log('Schema created.');

  let totalRows = 0;
  for (const table of TABLES) {
    // Check if table exists in MySQL
    const [exists] = await my.query('SELECT COUNT(*) AS c FROM information_schema.tables WHERE table_schema=? AND table_name=?', [mysqlConfig.database, table]);
    if (!exists[0].c) {
      console.log(`- ${table}: SKIP (not in MySQL)`);
      continue;
    }

    const [rows] = await my.query(`SELECT * FROM \`${table}\``);
    if (rows.length === 0) {
      console.log(`- ${table}: 0 rows`);
      continue;
    }

    const columns = Object.keys(rows[0]);
    const colList = columns.map((c) => `"${c}"`).join(', ');

    for (const row of rows) {
      const values = columns.map((c) => normalizeValue(table, c, row[c]));
      const placeholders = values.map((_, i) => `$${i + 1}`).join(', ');
      await pg.query(`INSERT INTO "${table}" (${colList}) VALUES (${placeholders}) ON CONFLICT DO NOTHING`, values);
    }

    // Reset sequence
    const hasId = columns.includes('id');
    if (hasId) {
      await pg.query(`SELECT setval(pg_get_serial_sequence('${table}', 'id'), COALESCE((SELECT MAX(id) FROM "${table}"), 1))`);
    }
    totalRows += rows.length;
    console.log(`- ${table}: ${rows.length} rows OK`);
  }

  console.log(`\nMigration complete. Total rows: ${totalRows}`);
  await my.end();
  await pg.end();
}

main().catch((err) => { console.error('MIGRATION FAILED:', err); process.exit(1); });
