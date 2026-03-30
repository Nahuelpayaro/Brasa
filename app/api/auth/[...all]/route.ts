import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth/instance'

/**
 * Better Auth API Route Handler for Next.js
 * Handles all auth endpoints via /api/auth/*
 */
export async function GET(request: Request) {
  try {
    return await auth.handler(request)
  } catch (error) {
    console.error('[Auth API] GET Error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal error' },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    return await auth.handler(request)
  } catch (error) {
    console.error('[Auth API] POST Error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal error' },
      { status: 500 }
    )
  }
}
