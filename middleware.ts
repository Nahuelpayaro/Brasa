import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth/instance'

/**
 * Middleware for route protection
 */

// Routes that require authentication
const PROTECTED_ROUTES = ['/nuevo', '/estadisticas', '/calculadora', '/divisora']

// Routes only for unauthenticated users
const AUTH_ROUTES = ['/login', '/registro']

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  try {
    const session = await auth.api.getSession({
      headers: request.headers,
    })

    const isAuthenticated = !!session?.user
    const isProtectedRoute = PROTECTED_ROUTES.some(
      (route) => pathname === route || pathname.startsWith(`${route}/`)
    )
    const isAuthRoute = AUTH_ROUTES.includes(pathname)

    // Redirect authenticated users away from auth pages
    if (isAuthenticated && isAuthRoute) {
      return NextResponse.redirect(new URL('/', request.url))
    }

    // Redirect unauthenticated users to login
    if (!isAuthenticated && isProtectedRoute) {
      const redirectUrl = new URL('/login', request.url)
      redirectUrl.searchParams.set('redirect', pathname)
      return NextResponse.redirect(redirectUrl)
    }
  } catch (error) {
    console.error('[Middleware] Error checking session:', error)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|public|api/).*)',
  ],
}
