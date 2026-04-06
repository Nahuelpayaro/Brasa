import { NextResponse } from 'next/server'

import { resolveGroupInviteToken } from '@/lib/asado-invites-repository'
import { getErrorMessage } from '@/lib/utils'

export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await params
    const invite = await resolveGroupInviteToken(token)

    return NextResponse.json({
      invite: {
        token: invite.token,
        asado: {
          id: invite.asado.id,
          numero: invite.asado.numero,
          fecha: invite.asado.fecha.toISOString(),
          lugar: invite.asado.lugar,
          notas: invite.asado.notas,
        },
        participants: invite.asado.participants.map((participant: (typeof invite.asado.participants)[number]) => ({
          id: participant.id,
          nombre: participant.nombre,
          linkedUser: Boolean(participant.userId),
        })),
      },
    })
  } catch (error) {
    const message = getErrorMessage(error, 'Error al resolver invite')

    if (message === 'Invite no encontrado') {
      return NextResponse.json({ error: message }, { status: 404 })
    }

    if (message === 'Invite expirado o revocado') {
      return NextResponse.json({ error: message }, { status: 410 })
    }

    return NextResponse.json({ error: message }, { status: 500 })
  }
}
