import { betterAuth } from 'better-auth'
import { Pool } from 'pg'
import bcrypt from 'bcrypt'

/**
 * Better Auth instance configuration
 * Handles authentication for Brasa app
 * Following Supabase → Better Auth migration guide
 */

// Database connection pool for Supabase
export const databasePool = new Pool({
  connectionString: process.env.DATABASE_URL,
})

export const auth = betterAuth({
  database: databasePool,
  
  secret: process.env.BETTER_AUTH_SECRET,

  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
    // Supabase uses bcrypt, so we need to verify with bcrypt
    password: {
      hash: async (password: string) => {
        return await bcrypt.hash(password, 10)
      },
      verify: async ({ hash, password }: { hash: string; password: string }) => {
        return await bcrypt.compare(password, hash)
      },
    },
  },

  user: {
    additionalFields: {
      userMetadata: {
        type: 'json',
        required: false,
        input: false,
      },
      appMetadata: {
        type: 'json',
        required: false,
        input: false,
      },
    },
  },

  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // 1 day
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60, // 5 minutes
    },
  },
})

// Type exports
export type Auth = typeof auth
