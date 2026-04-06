import { betterAuth } from 'better-auth'
import { prismaAdapter } from 'better-auth/adapters/prisma'
import bcrypt from 'bcrypt'

import { ensureProfileForUser } from '@/lib/profile-repository'
import { prisma } from '@/lib/prisma'

/**
 * Better Auth instance configuration
 * Handles authentication for Brasa app
 * Following Supabase → Better Auth migration guide
 */

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: 'postgresql',
  }),

  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL || process.env.NEXT_PUBLIC_APP_URL,

  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
    // Keep bcrypt compatibility during the auth transition.
    password: {
      hash: async (password: string) => {
        return await bcrypt.hash(password, 10)
      },
      verify: async ({ hash, password }: { hash: string; password: string }) => {
        return await bcrypt.compare(password, hash)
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

  databaseHooks: {
    user: {
      create: {
        async after(user) {
          await ensureProfileForUser(user, prisma)
        },
      },
    },
  },
})

// Type exports
export type Auth = typeof auth
