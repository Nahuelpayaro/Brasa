import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth/instance'

const PROTECTED_ROUTES = ['/', '/nuevo', '/asado', '/estadisticas', '/calculadora', '/divisora']
const AUTH_ROUTES = ['/login', '/registro', '/recuperar']
// /restablecer stays reachable with a session: the reset link may be opened while logged in.
const PUBLIC_PREFIXES = ['/invitacion', '/restablecer']
const GUEST_PARTICIPANT_COOKIE = 'brasa_guest_participant'

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  const isProtectedRoute = PROTECTED_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  )
  const isAuthRoute = AUTH_ROUTES.includes(pathname)
  const isPublicInviteRoute = PUBLIC_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  )

  if (isPublicInviteRoute) {
    return NextResponse.next()
  }

  try {
    const session = await auth.api.getSession({ headers: request.headers })
    const isAuthenticated = !!session?.user
    const hasGuestClaim = Boolean(request.cookies.get(GUEST_PARTICIPANT_COOKIE)?.value)
    const canPassAsGuest = pathname === '/asado' || pathname.startsWith('/asado/')

    if (isAuthenticated && isAuthRoute) {
      return NextResponse.redirect(new URL('/', request.url))
    }

    if (!isAuthenticated && hasGuestClaim && canPassAsGuest) {
      return NextResponse.next()
    }

    if (!isAuthenticated && isProtectedRoute) {
      const redirectUrl = new URL('/login', request.url)
      redirectUrl.searchParams.set('redirect', pathname)
      return NextResponse.redirect(redirectUrl)
    }
  } catch {
    if (isProtectedRoute) {
      const redirectUrl = new URL('/login', request.url)
      redirectUrl.searchParams.set('redirect', pathname)
      return NextResponse.redirect(redirectUrl)
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|public|api/).*)'],
}
