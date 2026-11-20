import { betterAuth } from 'better-auth'
import { prismaAdapter } from 'better-auth/adapters/prisma'
import bcrypt from 'bcrypt'
import { after } from 'next/server'

import { buildResetPasswordEmail, buildVerifyEmailEmail } from '@/lib/auth/auth-emails'
import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from '@/lib/auth/password-policy'
import {
  AUTH_RATE_LIMIT_RULES,
  createPrismaRateLimitStorage,
  isAuthRateLimitEnabled,
} from '@/lib/auth/rate-limit-storage'
import { sendEmail, type EmailMessage } from '@/lib/email/send-email'

import { ensureProfileForUser } from '@/lib/profile-repository'
import { prisma } from '@/lib/prisma'

/**
 * Sends after the response when possible, so the reply time does not reveal whether
 * the email belongs to an account. Falls back to awaiting outside a request scope.
 */
async function deliverAuthEmail(message: EmailMessage) {
  const send = () =>
    sendEmail(message).catch((error: unknown) => {
      console.error('[auth-email] no se pudo enviar', message.subject, error)
    })

  try {
    after(send)
  } catch {
    await send()
  }
}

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
    // Non-blocking verification: new accounts (also guests converting from an invite) can
    // sign in right away; flip to true to require a verified email before login.
    requireEmailVerification: false,
    minPasswordLength: MIN_PASSWORD_LENGTH,
    maxPasswordLength: MAX_PASSWORD_LENGTH,
    resetPasswordTokenExpiresIn: 60 * 60,
    revokeSessionsOnPasswordReset: true,
    async sendResetPassword({ user, url }) {
      await deliverAuthEmail(buildResetPasswordEmail(user, url))
    },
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

  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    async sendVerificationEmail({ user, url }) {
      await deliverAuthEmail(buildVerifyEmailEmail(user, url))
    },
  },

  rateLimit: {
    enabled: isAuthRateLimitEnabled(),
    window: 60,
    max: 100,
    customRules: AUTH_RATE_LIMIT_RULES,
    customStorage: createPrismaRateLimitStorage(prisma),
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
