import { NextRequest, NextResponse } from 'next/server'

/**
 * Middleware - auth protection disabled for debugging
 */

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function middleware(request: NextRequest) {
  return NextResponse.next()
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|public|api/).*)',
  ],
}
