import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { defineConfig } from 'prisma/config';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
// apps/api/.env wins (e.g. Supabase URLs for deploy/migrate)
dotenv.config({ path: path.resolve(__dirname, '.env'), override: true });

function datasourceUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;

  const host = process.env.DB_HOST;
  const port = process.env.DB_PORT ?? '5432';
  const db = process.env.DB_NAME;
  const user = process.env.DB_USER;
  const password = process.env.DB_PASSWORD ?? '';

  if (!host || !db || !user) {
    throw new Error('Set DATABASE_URL or DB_HOST, DB_NAME, and DB_USER in .env');
  }

  return `postgresql://${encodeURIComponent(user)}:${encodeURIComponent(password)}@${host}:${port}/${db}`;
}

process.env.DATABASE_URL = datasourceUrl();

// Prefer DIRECT_URL for Prisma CLI (migrate/introspect) when using Supabase pooler.
const cliUrl = process.env.DIRECT_URL || process.env.DATABASE_URL;

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: cliUrl,
  },
});

