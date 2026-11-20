import { NextResponse } from 'next/server'

import {
  createOrGetGroupInviteForAsado,
  getGroupInviteForAsado,
  revokeGroupInvitesForAsado,
} from '@/lib/asado-invites-repository'
import { assertAsadoOwner } from '@/lib/asado-participants-repository'
import { requireAuth } from '@/lib/auth/server'
import { getErrorMessage } from '@/lib/utils'

function toInviteResponse(invite: { token: string; asadoId: string; createdAt: Date; updatedAt: Date; expiresAt: Date | null }) {
  return {
    token: invite.token,
    asadoId: invite.asadoId,
    createdAt: invite.createdAt.toISOString(),
    updatedAt: invite.updatedAt.toISOString(),
    expiresAt: invite.expiresAt?.toISOString() ?? null,
    invitePath: `/api/invites/${invite.token}`,
  }
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireAuth()
    const { id } = await params
    await assertAsadoOwner(id, user.id)

    const invite = await getGroupInviteForAsado(id)

    if (!invite) {
      return NextResponse.json({ invite: null })
    }

    return NextResponse.json({ invite: toInviteResponse(invite) })
  } catch (error) {
    const message = getErrorMessage(error, 'Error al cargar invite grupal')

    if (message === 'No autenticado') {
      return NextResponse.json({ error: message }, { status: 401 })
    }

    if (message === 'Solo el dueño puede gestionar participantes') {
      return NextResponse.json({ error: message }, { status: 403 })
    }

    if (message === 'Asado no encontrado en Prisma') {
      return NextResponse.json({ error: message }, { status: 404 })
    }

    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireAuth()
    const { id } = await params
    await assertAsadoOwner(id, user.id)

    const invite = await createOrGetGroupInviteForAsado({
      asadoId: id,
      createdByUserId: user.id,
    })

    return NextResponse.json({ invite: toInviteResponse(invite) })
  } catch (error) {
    const message = getErrorMessage(error, 'Error al crear invite grupal')

    if (message === 'No autenticado') {
      return NextResponse.json({ error: message }, { status: 401 })
    }

    if (message === 'Solo el dueño puede gestionar participantes') {
      return NextResponse.json({ error: message }, { status: 403 })
    }

    if (message === 'Asado no encontrado en Prisma') {
      return NextResponse.json({ error: message }, { status: 404 })
    }

    return NextResponse.json({ error: message }, { status: 500 })
  }
}

/** Revokes the current link and returns a fresh one. Guests and members who already joined keep their place. */
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireAuth()
    const { id } = await params
    await assertAsadoOwner(id, user.id)

    await revokeGroupInvitesForAsado(id)
    const invite = await createOrGetGroupInviteForAsado({
      asadoId: id,
      createdByUserId: user.id,
    })

    return NextResponse.json({ invite: toInviteResponse(invite) })
  } catch (error) {
    const message = getErrorMessage(error, 'Error al regenerar invite grupal')

    if (message === 'No autenticado') {
      return NextResponse.json({ error: message }, { status: 401 })
    }

    if (message === 'Solo el dueño puede gestionar participantes') {
      return NextResponse.json({ error: message }, { status: 403 })
    }

    if (message === 'Asado no encontrado en Prisma') {
      return NextResponse.json({ error: message }, { status: 404 })
    }

    return NextResponse.json({ error: message }, { status: 500 })
  }
}
