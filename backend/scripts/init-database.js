const fs = require('node:fs');
const path = require('node:path');
const { Pool } = require('pg');

async function main() {
  const sqlFile = path.join(__dirname, '..', 'sql', 'postgres-schema.sql');
  const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  const pool = new Pool({
    ...(connectionString
      ? { connectionString }
      : {
          host: process.env.DB_HOST || 'localhost',
          port: Number(process.env.DB_PORT) || 5432,
          user: process.env.DB_USER || 'postgres',
          password: process.env.DB_PASS || '',
          database: process.env.DB_NAME || 'bsdo_sale',
        }),
    max: 2,
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
  });

  try {
    const sql = fs.readFileSync(sqlFile, 'utf8').replace(/^\uFEFF/, '');
    await pool.query(sql);
    console.log('Initialized PostgreSQL schema.');
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error(`Database initialization failed: ${error.message}`);
  process.exitCode = 1;
});
