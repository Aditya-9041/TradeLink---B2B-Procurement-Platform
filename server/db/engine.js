import fs from 'fs';
import path from 'path';
import pg from 'pg';
import { PGlite } from '@electric-sql/pglite';
import { config } from '../config/env.js';

const { Pool, types } = pg;

// Parse PostgreSQL NUMERIC (OID 1700) and INT8/BIGINT (OID 20) as JS numbers
types.setTypeParser(1700, (val) => (val === null ? null : parseFloat(val)));
types.setTypeParser(20, (val) => (val === null ? null : parseInt(val, 10)));

function buildSslOption(connectionString, sslMode) {
  if (sslMode === 'disable') return false;
  if (sslMode === 'require' || sslMode === 'verify-full') {
    return { rejectUnauthorized: false };
  }
  if (connectionString && !/localhost|127\.0\.0\.1/.test(connectionString)) {
    return { rejectUnauthorized: false };
  }
  return false;
}

class PostgresEngine {
  constructor() {
    this.driver = null; // 'pg' | 'pglite'
    this.pool = null;
    this.pglite = null;
    this.ready = false;
    this.runtimePgConfig = { ...config.pg };
  }

  async init(customDataDir = null) {
    if (this.ready) return;

    if (config.dbDriver === 'postgres') {
      this.driver = 'pg';
      const poolConfig = config.databaseUrl
        ? {
            connectionString: config.databaseUrl,
            max: config.pg.maxPool,
            idleTimeoutMillis: 30000,
            connectionTimeoutMillis: 10000,
            ssl: buildSslOption(config.databaseUrl, config.pg.sslMode),
          }
        : {
            host: this.runtimePgConfig.host,
            port: Number(this.runtimePgConfig.port || 5432),
            database: this.runtimePgConfig.database,
            user: this.runtimePgConfig.user,
            password: this.runtimePgConfig.password,
            max: config.pg.maxPool,
            idleTimeoutMillis: 30000,
            connectionTimeoutMillis: 10000,
            ssl: buildSslOption('', this.runtimePgConfig.sslMode),
          };

      this.pool = new Pool(poolConfig);
      this.pool.on('error', (err) => {
        console.error('[PostgreSQL Pool Error]', err.message);
      });

      // Verify connectivity immediately
      await this.pool.query('SELECT 1');
      this.ready = true;
      return;
    }

    // Embedded real PostgreSQL (PGlite) persisted on disk for zero-config evaluation
    this.driver = 'pglite';
    const dataDir = customDataDir || config.pgDataDir;
    if (dataDir !== 'memory://' && !fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    this.pglite = new PGlite(dataDir);
    await this.pglite.waitReady;
    this.ready = true;
  }

  async query(sql, params = []) {
    if (!this.ready) await this.init();
    if (this.driver === 'pg') {
      return this.pool.query(sql, params);
    }
    return this.pglite.query(sql, params);
  }

  async exec(sql) {
    if (!this.ready) await this.init();
    if (this.driver === 'pg') {
      return this.pool.query(sql);
    }
    return this.pglite.exec(sql);
  }

  async withTransaction(fn) {
    if (!this.ready) await this.init();
    if (this.driver === 'pg') {
      const client = await this.pool.connect();
      try {
        await client.query('BEGIN');
        const tx = {
          query: (sql, params = []) => client.query(sql, params),
          exec: (sql) => client.query(sql),
        };
        const result = await fn(tx);
        await client.query('COMMIT');
        return result;
      } catch (err) {
        await client.query('ROLLBACK').catch(() => {});
        throw err;
      } finally {
        client.release();
      }
    }

    return this.pglite.transaction(async (tx) => {
      const adapter = {
        query: (sql, params = []) => tx.query(sql, params),
        exec: (sql) => tx.exec(sql),
      };
      return fn(adapter);
    });
  }

  getEngineInfo() {
    const isExternal = this.driver === 'pg';
    return {
      driver: this.driver,
      targetDialect: isExternal ? 'PostgreSQL 16+ (External Server)' : 'PostgreSQL 19 (Embedded PGlite)',
      activeMode: isExternal ? 'postgresql' : 'postgresql-embedded',
      engine: isExternal
        ? 'PostgreSQL Pool (node-postgres)'
        : 'PostgreSQL 19 Engine (Disk-Persisted PGlite)',
      dbPath: isExternal
        ? `${this.runtimePgConfig.host}:${this.runtimePgConfig.port}/${this.runtimePgConfig.database}`
        : config.pgDataDir,
      fileName: isExternal ? this.runtimePgConfig.database : 'server/data/pgdata',
      host: this.runtimePgConfig.host,
      port: Number(this.runtimePgConfig.port || 5432),
      database: this.runtimePgConfig.database,
      user: this.runtimePgConfig.user,
      sslMode: this.runtimePgConfig.sslMode,
      connectionUrlConfigured: Boolean(config.databaseUrl),
    };
  }

  updateRuntimeConfig(updates) {
    this.runtimePgConfig = {
      ...this.runtimePgConfig,
      ...updates,
      port: Number(updates.port || this.runtimePgConfig.port || 5432),
    };
    return this.runtimePgConfig;
  }

  async close() {
    if (this.pool) {
      await this.pool.end();
      this.pool = null;
    }
    if (this.pglite) {
      await this.pglite.close();
      this.pglite = null;
    }
    this.ready = false;
  }
}

export const pgEngine = new PostgresEngine();
export { PostgresEngine };
