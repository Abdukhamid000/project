import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: z.coerce.number().int().default(3000),
  DB_URL: z.url(),
  TELEGRAM_BASE_URL: z.url(),
  TELEGRAM_CLIENT_ID: z.coerce.number().int(),
  REDIRECT_URI: z.url(),
  DB_PASSWORD: z.string(),
  DB_USER: z.string(),
  DB_NAME: z.string(),
});

export type Env = z.infer<typeof envSchema>;
