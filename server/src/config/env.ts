import { config as loadDotenv } from 'dotenv';
import { z } from 'zod';

const isTest = process.env.NODE_ENV === 'test';

// Tests must never depend on a developer's local .env.
if (!isTest) loadDotenv({ quiet: true });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 characters'),
  JWT_REFRESH_SECRET: z.string().min(32, 'JWT_REFRESH_SECRET must be at least 32 characters'),
  ACCESS_TOKEN_TTL: z.string().min(1).default('15m'),
  REFRESH_TOKEN_DAYS: z.coerce.number().int().positive().default(7),
  CLIENT_URL: z.url().default('http://localhost:5173'),
  CLOUDINARY_CLOUD_NAME: z.string().min(1, 'CLOUDINARY_CLOUD_NAME is required'),
  CLOUDINARY_API_KEY: z.string().min(1, 'CLOUDINARY_API_KEY is required'),
  CLOUDINARY_API_SECRET: z.string().min(1, 'CLOUDINARY_API_SECRET is required'),
  SEED_ADMIN_NAME: z.string().min(1).optional(),
  SEED_ADMIN_EMAIL: z.email().optional(),
  SEED_ADMIN_PASSWORD: z.string().min(8).optional(),
});

export type Env = z.infer<typeof envSchema>;

/** Safe placeholders so `NODE_ENV=test` runs need no .env file. */
const testDefaults: Record<string, string> = {
  MONGODB_URI: 'mongodb://127.0.0.1:27017/pos-test', // replaced by MongoMemoryReplSet in tests/setup.ts
  JWT_ACCESS_SECRET: 'test-access-secret-test-access-secret-0000',
  JWT_REFRESH_SECRET: 'test-refresh-secret-test-refresh-secret-000',
  CLIENT_URL: 'http://localhost:5173',
  CLOUDINARY_CLOUD_NAME: 'test-cloud',
  CLOUDINARY_API_KEY: 'test-key',
  CLOUDINARY_API_SECRET: 'test-secret',
};

function loadEnv(): Env {
  const source = isTest ? { ...testDefaults, ...process.env } : process.env;
  const result = envSchema.safeParse(source);
  if (!result.success) {
    console.error(`Invalid environment configuration:\n${z.prettifyError(result.error)}`);
    console.error('Copy server/.env.example to server/.env and fill in the values.');
    process.exit(1);
  }
  return result.data;
}

export const env = loadEnv();
