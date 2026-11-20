import { randomUUID } from 'node:crypto'

import type { prisma } from '@/lib/prisma'

export type RateLimitRule = { window: number; max: number }

export type RateLimitState = { count: number; windowStart: number }

export type RateLimitDecision = {
  allowed: boolean
  retryAfter: number | null
  next: RateLimitState
}

export type RateLimitDbClient = Pick<typeof prisma, '$transaction'>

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
 * Fixed window per key: the first request opens a window of `rule.window` seconds and
 * at most `rule.max` requests pass inside it. A denied request does not extend the window.
 */
export function decideRateLimit(state: RateLimitState | null, rule: RateLimitRule, now: number): RateLimitDecision {
  const windowMs = rule.window * 1000

  if (!state || now - state.windowStart >= windowMs) {
    return { allowed: true, retryAfter: null, next: { count: 1, windowStart: now } }
  }

  if (state.count >= rule.max) {
    const retryAfter = Math.max(1, Math.ceil((state.windowStart + windowMs - now) / 1000))
    return { allowed: false, retryAfter, next: state }
  }

  return { allowed: true, retryAfter: null, next: { count: state.count + 1, windowStart: state.windowStart } }
}

/**
 * Better Auth custom storage backed by the `rate_limits` table, so limits hold across
 * serverless instances. `consume` locks the key's row, so concurrent requests are counted
 * one after another and cannot all pass a stale read.
 */
export function createPrismaRateLimitStorage(db: RateLimitDbClient, clock: () => number = Date.now) {
  return {
    async consume(key: string, rule: RateLimitRule) {
      return db.$transaction(async (tx) => {
        // count 0 marks a row created here that has not counted any request yet.
        await tx.$executeRaw`INSERT INTO rate_limits (id, key, count, last_request) VALUES (${randomUUID()}, ${key}, 0, 0) ON CONFLICT (key) DO NOTHING`
        const rows = await tx.$queryRaw<{ count: number; last_request: bigint }[]>`SELECT count, last_request FROM rate_limits WHERE key = ${key} FOR UPDATE`
        const row = rows[0]
        const state = row && row.count > 0 ? { count: row.count, windowStart: Number(row.last_request) } : null
        const decision = decideRateLimit(state, rule, clock())

        if (decision.allowed) {
          await tx.rateLimit.update({
            where: { key },
            data: { count: decision.next.count, lastRequest: BigInt(decision.next.windowStart) },
          })
        }

        return { allowed: decision.allowed, retryAfter: decision.retryAfter }
      })
    },
  }
}
