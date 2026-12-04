import dotenv from 'dotenv';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '../..');

dotenv.config({ path: path.join(ROOT_DIR, '.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const isProd = nodeEnv === 'production';

let jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) {
  if (isProd) {
    console.warn(
      '[SECURITY WARNING] JWT_SECRET is not set in production environment. Generating ephemeral secret for this process. Set JWT_SECRET in .env for persistent sessions.'
    );
    jwtSecret = crypto.randomBytes(32).toString('hex');
  } else {
    jwtSecret = 'tradelink-local-dev-secret-2026';
  }
}

const databaseUrl = (process.env.DATABASE_URL || '').trim();
const explicitDriver = (process.env.DB_DRIVER || '').trim().toLowerCase();
const dbDriver = explicitDriver || (databaseUrl ? 'postgres' : 'pglite');

function parseDatabaseUrl(urlStr) {
  if (!urlStr) return {};
  try {
    const parsed = new URL(urlStr);
    const database = parsed.pathname ? parsed.pathname.replace(/^\//, '') : '';
    const sslMode = parsed.searchParams.get('sslmode') || '';
    return {
      host: parsed.hostname || undefined,
      port: parsed.port ? Number(parsed.port) : undefined,
      database: database || undefined,
      user: parsed.username ? decodeURIComponent(parsed.username) : undefined,
      sslMode: sslMode || undefined,
    };
  } catch {
    return {};
  }
}

const urlPg = parseDatabaseUrl(databaseUrl);

export const config = {
  rootDir: ROOT_DIR,
  nodeEnv,
  isProd,
  port: Number(process.env.PORT || 5000),
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  corsOrigin: process.env.CORS_ORIGIN || '*',
  enableDemoLogin: process.env.ENABLE_DEMO_LOGIN !== 'false',
  enableDbReset: process.env.ENABLE_DB_RESET !== 'false',
  dbDriver,
  databaseUrl,
  pgDataDir: process.env.PG_DATA_DIR || path.join(ROOT_DIR, 'server', 'data', 'pgdata'),
  pg: {
    host: process.env.PGHOST || urlPg.host || 'localhost',
    port: Number(process.env.PGPORT || urlPg.port || 5432),
    database: process.env.PGDATABASE || urlPg.database || 'tradelink_db',
    user: process.env.PGUSER || urlPg.user || 'postgres',
    password: process.env.PGPASSWORD || '',
    sslMode: process.env.PGSSLMODE || urlPg.sslMode || 'prefer',
    maxPool: Number(process.env.PGPOOL_MAX || 20),
  },
  adminDefaultPassword: process.env.ADMIN_DEFAULT_PASSWORD || '12345678',
  demoDefaultPassword: process.env.DEMO_DEFAULT_PASSWORD || 'password123',
};
