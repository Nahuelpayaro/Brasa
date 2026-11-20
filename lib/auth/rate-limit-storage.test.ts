import { describe, expect, it } from 'vitest'

import { AUTH_RATE_LIMIT_RULES, decideRateLimit, isAuthRateLimitEnabled } from '@/lib/auth/rate-limit-storage'

const rule = { window: 60, max: 5 }
const START = 1_763_726_400_000

describe('decideRateLimit', () => {
  it('opens a window on the first request', () => {
    expect(decideRateLimit(null, rule, START)).toEqual({ allowed: true, retryAfter: null, next: { count: 1, windowStart: START } })
  })

  it('counts requests inside the window up to the maximum', () => {
    let state = decideRateLimit(null, rule, START).next
    for (let i = 2; i <= 5; i++) {
      const decision = decideRateLimit(state, rule, START + i * 1000)
      expect(decision.allowed).toBe(true)
      expect(decision.next).toEqual({ count: i, windowStart: START })
      state = decision.next
    }
  })

  it('denies past the maximum with the seconds left, without extending the window', () => {
    const decision = decideRateLimit({ count: 5, windowStart: START }, rule, START + 20_500)

    expect(decision).toEqual({ allowed: false, retryAfter: 40, next: { count: 5, windowStart: START } })
  })

  it('starts a new window once the previous one elapsed', () => {
    expect(decideRateLimit({ count: 5, windowStart: START }, rule, START + 60_000)).toEqual({
      allowed: true,
      retryAfter: null,
      next: { count: 1, windowStart: START + 60_000 },
    })
  })
})

describe('auth rate limit config', () => {
  it('is on unless explicitly disabled', () => {
    expect(isAuthRateLimitEnabled({})).toBe(true)
    expect(isAuthRateLimitEnabled({ AUTH_RATE_LIMIT: 'off' })).toBe(false)
  })

  it('limits sign-in, sign-up and password reset more strictly than the default', () => {
    expect(AUTH_RATE_LIMIT_RULES['/sign-in/email']).toEqual({ window: 60, max: 5 })
    expect(AUTH_RATE_LIMIT_RULES['/sign-up/email']).toEqual({ window: 300, max: 5 })
    expect(AUTH_RATE_LIMIT_RULES['/request-password-reset']).toEqual({ window: 300, max: 3 })
  })
})
