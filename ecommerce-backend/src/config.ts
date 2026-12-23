import { z } from 'zod';

// All settings come from environment variables, checked once when the server starts.
// A missing or invalid setting stops the server with a clear message instead of failing later.
// Deployed values come from SSM Parameter Store (ADR-001); locally the defaults below are used.
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  // How many proxies sit in front of Express: 0 locally, 2 when deployed (CloudFront + nginx), see 01 §7.
  // Wrong values break the per-IP login lock (NFR-3).
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  DATABASE_URL: z.url(),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment variables:', z.prettifyError(parsed.error));
  process.exit(1);
}

export const config = parsed.data;
