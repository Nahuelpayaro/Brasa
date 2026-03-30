import { auth } from './instance'
import { headers } from 'next/headers'
import { databasePool } from './instance'

/**
 * Get current authenticated user from session
 * Use in Server Components and API Routes
 */
export async function getCurrentUser() {
  const headersList = await headers()
  const cookieHeader = headersList.get('cookie')
  console.log('[getCurrentUser] cookies:', cookieHeader?.substring(0, 100))
  
  const session = await auth.api.getSession({
    headers: headersList,
  })

  console.log('[getCurrentUser] session:', session)

  if (!session?.user) {
    return null
  }

  return {
    id: session.user.id,
    email: session.user.email,
    name: session.user.name,
    image: session.user.image,
  }
}

/**
 * Require authenticated user, throw if not logged in
 * Use in protected API routes
 */
export async function requireAuth() {
  const user = await getCurrentUser()
  if (!user) {
    throw new Error('No autenticado')
  }
  return user
}

/**
 * Set the current user ID in the database session for RLS policies
 * Must be called after authentication check, before any database queries
 */
export async function setAuthUser(userId: string) {
  try {
    await databasePool.query('SELECT public.set_auth_user($1)', [userId])
  } catch (error) {
    console.error('Failed to set auth user:', error)
    throw error
  }
}

/**
 * Clear the current user ID from the database session
 * Call this at the end of request handlers if needed
 */
export async function clearAuthUser() {
  try {
    await databasePool.query("SELECT public.set_auth_user(NULL::uuid)")
  } catch (error) {
    // Ignore errors when clearing
  }
}
