import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { z } from 'zod'

import { claimParticipantFromGroupInvite } from '@/lib/asado-invites-repository'
import { createGuestParticipantCookieValue, GUEST_PARTICIPANT_COOKIE } from '@/lib/guest-claim'
import { getErrorMessage } from '@/lib/utils'

const claimInviteSchema = z.object({
  participantId: z.string().uuid(),
})

export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await params
    const payload = claimInviteSchema.parse(await request.json())
    const claim = await claimParticipantFromGroupInvite({
      token,
      participantId: payload.participantId,
    })

    const cookieStore = await cookies()
    cookieStore.set(GUEST_PARTICIPANT_COOKIE, createGuestParticipantCookieValue({
      asadoId: claim.asado.id,
      participantId: claim.participant.id,
      inviteToken: claim.invite.token,
      claimedAt: new Date().toISOString(),
    }), {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
    })

    return NextResponse.json({
      claim: {
        asado: {
          id: claim.asado.id,
          numero: claim.asado.numero,
          lugar: claim.asado.lugar,
          fecha: claim.asado.fecha.toISOString(),
        },
        participant: {
          id: claim.participant.id,
          nombre: claim.participant.nombre,
          linkedUser: Boolean(claim.participant.userId),
        },
      },
    })
  } catch (error) {
    const message = getErrorMessage(error, 'Error al reclamar participante')

    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues[0]?.message ?? message }, { status: 400 })
    }

    if (message === 'Invite no encontrado') {
      return NextResponse.json({ error: message }, { status: 404 })
    }

    if (message === 'Invite expirado o revocado') {
      return NextResponse.json({ error: message }, { status: 410 })
    }

    if (message === 'Participante no válido para este invite') {
      return NextResponse.json({ error: message }, { status: 400 })
    }

    return NextResponse.json({ error: message }, { status: 500 })
  }
}
