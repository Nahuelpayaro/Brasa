import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { z } from 'zod'

import { claimParticipantFromGroupInvite, InviteError } from '@/lib/asado-invites-repository'
import { getCurrentUser } from '@/lib/auth/server'
import {
  createGuestParticipantCookieValue,
  getGuestParticipantCookieOptions,
  GUEST_PARTICIPANT_COOKIE,
} from '@/lib/guest-claim'
import { getErrorMessage } from '@/lib/utils'

const claimInviteSchema = z.object({
  participantId: z.string().uuid(),
})

export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await params
    const payload = claimInviteSchema.parse(await request.json())
    const user = await getCurrentUser()
    const claim = await claimParticipantFromGroupInvite({
      token,
      participantId: payload.participantId,
      userId: user?.id ?? null,
    })

    const cookieStore = await cookies()

    if (claim.participant.guestClaimId) {
      cookieStore.set(GUEST_PARTICIPANT_COOKIE, createGuestParticipantCookieValue({
        asadoId: claim.asado.id,
        participantId: claim.participant.id,
        guestClaimId: claim.participant.guestClaimId,
        inviteToken: claim.invite.token,
        claimedAt: new Date().toISOString(),
      }), getGuestParticipantCookieOptions())
    } else {
      // Linked to the account: a leftover guest cookie would only confuse access resolution.
      cookieStore.delete(GUEST_PARTICIPANT_COOKIE)
    }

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
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues[0]?.message ?? 'Datos inválidos' }, { status: 400 })
    }

    if (error instanceof InviteError) {
      return NextResponse.json({ error: error.message, code: error.code, asadoId: error.asadoId }, { status: error.status })
    }

    return NextResponse.json({ error: getErrorMessage(error, 'Error al reclamar participante') }, { status: 500 })
  }
}
