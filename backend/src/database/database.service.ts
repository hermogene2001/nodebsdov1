import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Pool, PoolClient } from 'pg';

/**
 * Convert MySQL `?` placeholders to PostgreSQL `$n` placeholders.
 * `?` only appears as a parameter marker in this codebase (not inside string literals),
 * so a straightforward replacement is safe.
 */
export function toPgPlaceholders(sql: string): string {
  let n = 0;
  return sql.replace(/\?/g, () => `$${++n}`);
}

/** mysql2-compatible result shape used by controllers. */
export interface QueryResultLike {
  insertId?: number;
  affectedRows?: number;
  changedRows?: number;
}

/**
 * Wraps a pg PoolClient with a mysql2-like `execute`/`query` API so the
 * existing transaction callbacks in controllers keep working unchanged.
 */
export class TransactionConnection {
  constructor(private client: PoolClient) {}

  async query<T = any>(sql: string, params: any[] = []): Promise<[T[], any]> {
    const result = await this.client.query(toPgPlaceholders(sql), params);
    return [result.rows as T[], result.fields];
  }

  async execute<T = any>(sql: string, params: any[] = []): Promise<[T[] | QueryResultLike, any]> {
    const { text, isInsert } = prepareSql(sql);
    const result = await this.client.query(text, params);
    if (isInsert) {
      return [{ insertId: result.rows[0]?.id, affectedRows: result.rowCount } as QueryResultLike, result.fields];
    }
    return [result.rows as T[], result.fields];
  }

  async beginTransaction(): Promise<void> { await this.client.query('BEGIN'); }
  async commit(): Promise<void> { await this.client.query('COMMIT'); }
  async rollback(): Promise<void> { await this.client.query('ROLLBACK'); }
  release(): void { this.client.release(); }
  async ping(): Promise<void> { /* pg has no ping; query validates below */ }
}

/** Append RETURNING id to INSERT statements that don't already have it. */
function prepareSql(sql: string): { text: string; isInsert: boolean } {
  const text = toPgPlaceholders(sql);
  const isInsert = /^\s*INSERT\b/i.test(text);
  if (isInsert && !/\bRETURNING\b/i.test(text)) {
    return { text: text.trim().replace(/;?\s*$/, '') + ' RETURNING id', isInsert };
  }
  return { text, isInsert };
}

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private pool: Pool;

  async onModuleInit() {
    const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;
    this.pool = new Pool({
      ...(connectionString
        ? { connectionString }
        : {
            host: process.env.DB_HOST || 'localhost',
            port: Number(process.env.DB_PORT) || 5432,
            user: process.env.DB_USER || 'postgres',
            password: process.env.DB_PASS || '',
            database: process.env.DB_NAME || 'bsdo_sale',
          }),
      max: Number(process.env.DB_POOL_MAX) || 10,
      ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
    });
    const result = await this.pool.query('SELECT 1');
    if (!result.rows.length) throw new Error('PostgreSQL connectivity check failed');
    console.log('PostgreSQL connected');
  }

  async onModuleDestroy() {
    if (this.pool) await this.pool.end();
  }

  getPool(): Pool {
    return this.pool;
  }

  async query<T = any>(sql: string, params: any[] = []): Promise<T[]> {
    const result = await this.pool.query(toPgPlaceholders(sql), params);
    return result.rows as T[];
  }

  async queryOne<T = any>(sql: string, params: any[] = []): Promise<T | null> {
    const rows = await this.query<T>(sql, params);
    return rows.length ? rows[0] : null;
  }

  async execute(sql: string, params: any[] = []): Promise<QueryResultLike> {
    const { text, isInsert } = prepareSql(sql);
    const result = await this.pool.query(text, params);
    if (isInsert) {
      return { insertId: result.rows[0]?.id, affectedRows: result.rowCount };
    }
    return { affectedRows: result.rowCount };
  }

  async getConnection(): Promise<PoolClient> {
    return this.pool.connect();
  }

  async transaction<T>(fn: (conn: TransactionConnection) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    const conn = new TransactionConnection(client);
    try {
      await conn.beginTransaction();
      const result = await fn(conn);
      await conn.commit();
      return result;
    } catch (e) {
      try { await conn.rollback(); } catch {}
      throw e;
    } finally {
      conn.release();
    }
  }
}
