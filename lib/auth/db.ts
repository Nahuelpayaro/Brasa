import { Pool } from 'pg'

import { prisma } from '@/lib/prisma'

/**
 * Transitional auth database exports.
 * - `db` now points to the shared Prisma client used by Better Auth.
 * - `pool()` stays available only for legacy raw SQL helpers during coexistence.
 */

let _pool: Pool | null = null

function getPool(): Pool {
  if (!_pool) {
    if (!process.env.DATABASE_URL) {
      throw new Error('DATABASE_URL environment variable is required')
    }
    _pool = new Pool({
      connectionString: process.env.DATABASE_URL,
    })
  }
  return _pool
}

export const db = prisma
export { getPool as pool }
