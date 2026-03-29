import { auth } from '@/lib/auth/instance'

/**
 * Better Auth API Route Handler for Next.js
 * Handles all auth endpoints via /api/auth/*
 */
export async function GET(request: Request) {
  return auth.handler(request)
}

export async function POST(request: Request) {
  return auth.handler(request)
}
