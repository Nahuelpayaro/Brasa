import { toNextJsHandler } from 'better-auth/next-js'

import { auth } from '@/lib/auth/instance'

/**
 * Better Auth API Route Handler for Next.js
 * Handles all auth endpoints via /api/auth/*
 */
export const { GET, POST } = toNextJsHandler(auth)
