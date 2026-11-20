import 'server-only'

import { NextResponse } from 'next/server'
import { ZodError } from 'zod'

import { getAsadoAccessContext, type AsadoAccessContext } from '@/lib/asado-access'
import { getCurrentUser } from '@/lib/auth/server'

const ASADO_NOT_FOUND_MESSAGE = 'Asado no encontrado en Prisma'

export type ApiUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>

export class ApiAuthError extends Error {
  constructor(
    readonly status: 401 | 403 | 404,
    message: string,
  ) {
    super(message)
    this.name = 'ApiAuthError'
  }
}

export async function requireApiUser(): Promise<ApiUser> {
  const user = await getCurrentUser()

  if (!user) {
    throw new ApiAuthError(401, 'No autenticado')
  }

  return user
}

async function loadAsadoAccess(asadoId: string): Promise<AsadoAccessContext> {
  try {
    return await getAsadoAccessContext(asadoId)
  } catch (error) {
    if (error instanceof Error && error.message === ASADO_NOT_FOUND_MESSAGE) {
      throw new ApiAuthError(404, 'Asado no encontrado')
    }

    throw error
  }
}

function denyAccess(context: AsadoAccessContext, message: string): never {
  if (!context.authUser && !context.guestClaim) {
    throw new ApiAuthError(401, 'No autenticado')
  }

  throw new ApiAuthError(403, message)
}

/** Owner, linked participant or a valid signed guest claim. */
export async function requireAsadoViewer(asadoId: string): Promise<AsadoAccessContext> {
  const context = await loadAsadoAccess(asadoId)

  if (!context.canView) {
    denyAccess(context, 'Sin acceso al asado')
  }

  return context
}

/** Owner or a participant linked to the caller's account (guests excluded). */
export async function requireAsadoMember(asadoId: string): Promise<AsadoAccessContext> {
  const context = await loadAsadoAccess(asadoId)

  if (context.role !== 'owner' && context.role !== 'participant') {
    denyAccess(context, 'Sin acceso al asado')
  }

  return context
}

export async function requireAsadoOwner(asadoId: string): Promise<AsadoAccessContext> {
  const context = await loadAsadoAccess(asadoId)

  if (context.role !== 'owner') {
    denyAccess(context, 'Solo el dueño puede hacer esto')
  }

  return context
}

/**
 * Maps authorization and validation errors to their status and hides every
 * other error behind a generic message, so database internals never reach clients.
 */
export function apiErrorResponse(error: unknown, fallbackMessage: string, fallbackStatus = 500) {
  if (error instanceof ApiAuthError) {
    return NextResponse.json({ error: error.message }, { status: error.status })
  }

  if (error instanceof ZodError) {
    return NextResponse.json({ error: 'Datos inválidos' }, { status: 400 })
  }

  return NextResponse.json({ error: fallbackMessage }, { status: fallbackStatus })
}
