import { auth } from './instance'
import { headers } from 'next/headers'

/**
 * Get current authenticated user from session
 * Use in Server Components and API Routes
 */
export async function getCurrentUser() {
  const session = await auth.api.getSession({
    headers: await headers(),
  })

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
