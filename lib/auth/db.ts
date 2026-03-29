import { Pool } from 'pg'
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres'
import * as schema from './schema'

/**
 * Database connection using Drizzle ORM with PostgreSQL Pool
 * Lazy initialization to avoid errors during build (no DATABASE_URL at build time)
 */

let _pool: Pool | null = null
let _db: NodePgDatabase<typeof schema> | null = null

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

function getDb(): NodePgDatabase<typeof schema> {
  if (!_db) {
    _db = drizzle(getPool(), { schema })
  }
  return _db
}

// Proxy for lazy initialization
const dbProxy: NodePgDatabase<typeof schema> = new Proxy({} as NodePgDatabase<typeof schema>, {
  get(_target, prop) {
    const db = getDb()
    return (db as unknown as Record<string, unknown>)[prop as string]
  },
})

export const db = dbProxy
export { getPool as pool }
