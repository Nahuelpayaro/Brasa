import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth/instance'

/**
 * Middleware for route protection
 * Redirects unauthenticated users to login, authenticated users away from auth pages
 */

// Routes that require authentication
const PROTECTED_ROUTES = ['/', '/nuevo', '/asado', '/estadisticas', '/calculadora', '/divisora']

// Routes only for unauthenticated users (redirect to home if authenticated)
const AUTH_ROUTES = ['/login', '/registro']

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Get session from cookies
  const session = await auth.api.getSession({
    headers: request.headers,
  })

  const isAuthenticated = !!session
  const isProtectedRoute = PROTECTED_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`))
  const isAuthRoute = AUTH_ROUTES.includes(pathname)

  // Redirect authenticated users away from auth pages
  if (isAuthenticated && isAuthRoute) {
    const redirectUrl = new URL('/', request.url)
    return NextResponse.redirect(redirectUrl)
  }

  // Redirect unauthenticated users to login
  if (!isAuthenticated && isProtectedRoute) {
    const redirectUrl = new URL('/login', request.url)
    redirectUrl.searchParams.set('redirect', pathname)
    return NextResponse.redirect(redirectUrl)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     * - api routes (except auth)
     */
    '/((?!_next/static|_next/image|favicon.ico|public|api/(?!auth)).*)',
  ],
}
