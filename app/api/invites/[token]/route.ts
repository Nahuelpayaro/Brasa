import { NextResponse } from 'next/server'

import { InviteError, isParticipantTaken, resolveGroupInviteToken } from '@/lib/asado-invites-repository'
import { getCurrentUser } from '@/lib/auth/server'
import { getValidatedGuestParticipantClaim } from '@/lib/guest-access'
import { getErrorMessage } from '@/lib/utils'

export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await params
    const [invite, user] = await Promise.all([resolveGroupInviteToken(token), getCurrentUser()])
    // A guest who already took a spot through this asado's link goes straight back to it.
    const guestAccess = user ? null : await getValidatedGuestParticipantClaim(invite.asado.id)
    const viewerParticipant = user
      ? invite.asado.participants.find((participant) => participant.userId === user.id) ?? null
      : guestAccess?.participant ?? null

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
        participants: invite.asado.participants.map((participant) => ({
          id: participant.id,
          nombre: participant.nombre,
          linkedUser: Boolean(participant.userId),
          taken: isParticipantTaken(participant),
        })),
        viewer: {
          loggedIn: Boolean(user),
          isOwner: Boolean(user && invite.asado.ownerUserId === user.id),
          participantId: viewerParticipant?.id ?? null,
        },
      },
    })
  } catch (error) {
    if (error instanceof InviteError) {
      return NextResponse.json({ error: error.message, code: error.code }, { status: error.status })
    }

    return NextResponse.json({ error: getErrorMessage(error, 'Error al resolver invite') }, { status: 500 })
  }
}
