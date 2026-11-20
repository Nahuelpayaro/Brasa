'use client'

import {
  useSession,
  authSignOut,
  requestPasswordResetEmail,
  resetPasswordWithToken,
  signInWithEmail,
  signUpWithEmail,
} from './client'
import type { Session } from './client'

export type { Session }

/**
 * Hook to get current user session
 * Returns session data, loading state, and error
 */
export function useAuthSession() {
  const { data: session, isPending, error, refetch } = useSession()
  return {
    session: session as Session,
    isPending,
    error,
    refetch,
    isAuthenticated: !!session,
  }
}

/**
 * Sign in with email and password
 */
export async function signIn(data: { email: string; password: string }) {
  return signInWithEmail(data)
}

/**
 * Sign up with email and password
 */
export async function signUp(data: { email: string; password: string; name: string }) {
  return signUpWithEmail(data)
}

/**
 * Ask for a password reset email (same answer whether or not the account exists)
 */
export async function requestPasswordReset(email: string) {
  return requestPasswordResetEmail(email)
}

/**
 * Set a new password with the token from the reset email
 */
export async function resetPassword(data: { newPassword: string; token: string }) {
  return resetPasswordWithToken(data)
}

/**
 * Sign out current user
 */
export async function signOut() {
  return authSignOut()
}

/**
 * Get user from session
 */
export function getUserFromSession(session: Session | null) {
  if (!session?.user) return null
  return {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    image: session.user.image,
  }
}
