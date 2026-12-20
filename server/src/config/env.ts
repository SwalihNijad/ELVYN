import dotenv from 'dotenv'
import { z } from 'zod'

dotenv.config()

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5000),
  CLIENT_URL: z.string().default('http://localhost:5173'),
  DATABASE_URL: z.string().optional(),
  JWT_SECRET: z.string().min(1).default('dev-only-unsafe-secret-change-in-env'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().default('gemini-3.5-flash-lite'),
})

const parsed = envSchema.safeParse(process.env)

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten())
  process.exit(1)
}

export const env = parsed.data

export const isDatabaseConfigured = Boolean(
  env.DATABASE_URL && env.DATABASE_URL.trim().length > 0,
)

export const isGeminiConfigured = Boolean(
  env.GEMINI_API_KEY &&
    env.GEMINI_API_KEY.trim().length > 0 &&
    !env.GEMINI_API_KEY.includes('your-gemini-api-key'),
)

if (env.JWT_SECRET === 'dev-only-unsafe-secret-change-in-env') {
  console.warn(
    '[WARN] JWT_SECRET is not set in .env. Using a temporary development fallback.',
  )
}

