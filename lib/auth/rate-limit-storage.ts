import { randomUUID } from 'node:crypto'

import type { prisma } from '@/lib/prisma'

export type RateLimitRecord = { key: string; count: number; lastRequest: number }

export type RateLimitDbClient = Pick<typeof prisma, 'rateLimit'>

/** Auth rate limits per IP and route; path keys are relative to /api/auth. */
export const AUTH_RATE_LIMIT_RULES = {
  '/sign-in/email': { window: 60, max: 5 },
  '/sign-up/email': { window: 300, max: 5 },
  '/request-password-reset': { window: 300, max: 3 },
  '/reset-password': { window: 300, max: 5 },
  '/send-verification-email': { window: 300, max: 3 },
} as const

export function isAuthRateLimitEnabled(env: Record<string, string | undefined> = process.env) {
  return env.AUTH_RATE_LIMIT !== 'off'
}

/**
 * Better Auth custom storage backed by the `rate_limits` table, so limits hold across
 * serverless instances (the default memory store resets on every cold start).
 */
export function createPrismaRateLimitStorage(db: RateLimitDbClient) {
  return {
    async get(key: string): Promise<RateLimitRecord | null> {
      const row = await db.rateLimit.findUnique({ where: { key } })
      return row ? { key: row.key, count: row.count, lastRequest: Number(row.lastRequest) } : null
    },
    async set(key: string, value: RateLimitRecord): Promise<void> {
      const data = { count: value.count, lastRequest: BigInt(value.lastRequest) }
      await db.rateLimit.upsert({
        where: { key },
        create: { id: randomUUID(), key, ...data },
        update: data,
      })
    },
  }
}
