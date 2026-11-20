import { createAuthClient } from 'better-auth/react'

/**
 * Better Auth Client for browser-side authentication
 * Provides hooks and methods for sign-in, sign-up, sign-out, and session management
 */
export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
})

export const { useSession, signOut: authSignOut } = authClient

// Convenience types
export type Session = Awaited<ReturnType<typeof authClient.getSession>>['data']
export type User = Session['user'] | null

// Sign in with email and password
export async function signInWithEmail(data: { email: string; password: string }) {
  return authClient.signIn.email(data)
}

// Sign up with email and password
export async function signUpWithEmail(data: { email: string; password: string; name: string }) {
  return authClient.signUp.email(data)
}

// Password reset: Better Auth emails a link that lands on `redirectTo?token=...`
export async function requestPasswordResetEmail(email: string) {
  return authClient.requestPasswordReset({ email, redirectTo: '/restablecer' })
}

export async function resetPasswordWithToken(data: { newPassword: string; token: string }) {
  return authClient.resetPassword(data)
}
