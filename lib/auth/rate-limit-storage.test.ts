import { describe, expect, it } from 'vitest'

import {
  AUTH_RATE_LIMIT_RULES,
  createPrismaRateLimitStorage,
  isAuthRateLimitEnabled,
  type RateLimitDbClient,
} from '@/lib/auth/rate-limit-storage'

type Row = { id: string; key: string; count: number; lastRequest: bigint }

function fakeDb() {
  const rows: Row[] = []
  const findRow = (key: string) => rows.find((entry) => entry['key'] === key)
  const rateLimit = {
    async findUnique({ where }: { where: { key: string } }) {
      const row = findRow(where['key'])
      return row ? { ...row } : null
    },
    async upsert({ where, create, update }: { where: { key: string }; create: Row; update: Omit<Row, 'id' | 'key'> }) {
      const row = findRow(where['key'])
      if (row) {
        Object.assign(row, update)
        return { ...row }
      }
      rows.push({ ...create })
      return { ...create }
    },
  }
  return { rows, db: { rateLimit } as unknown as RateLimitDbClient }
}

describe('Prisma rate limit storage', () => {
  it('returns null for an unknown key', async () => {
    const { db } = fakeDb()

    expect(await createPrismaRateLimitStorage(db).get('1.2.3.4/sign-in/email')).toBeNull()
  })

  it('creates the record, then updates the same row, keeping lastRequest as a number', async () => {
    const { db, rows } = fakeDb()
    const storage = createPrismaRateLimitStorage(db)
    const limitKey = '1.2.3.4/sign-in/email'

    await storage.set(limitKey, { key: limitKey, count: 1, lastRequest: 1_763_726_400_000 })
    await storage.set(limitKey, { key: limitKey, count: 2, lastRequest: 1_763_726_401_000 })

    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ key: limitKey, count: 2, lastRequest: BigInt(1_763_726_401_000) })
    expect(await storage.get(limitKey)).toEqual({ key: limitKey, count: 2, lastRequest: 1_763_726_401_000 })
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
