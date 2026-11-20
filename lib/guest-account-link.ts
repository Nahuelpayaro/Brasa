import 'server-only'

import { prisma } from '@/lib/prisma'

export type GuestAccountLinkDbClient = Pick<typeof prisma, 'asadoParticipant'>

export type GuestAccountLinkResult =
  | { status: 'linked'; asadoId: string; participantId: string }
  | { status: 'already_linked'; asadoId: string; participantId: string }
  | { status: 'invalid' }

function isUniqueConstraintError(error: unknown) {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002'
}

/**
 * Turns a guest claim into an account link: the same participant row gets the user,
 * so its gastos, photos and division entries stay where they were.
 */
export async function linkGuestClaimToUser(
  input: { participantId: string; guestClaimId: string; userId: string },
  db: GuestAccountLinkDbClient = prisma,
): Promise<GuestAccountLinkResult> {
  const participant = await db.asadoParticipant.findUnique({
    where: { id: input.participantId },
    select: { id: true, asadoId: true, userId: true, guestClaimId: true },
  })

  if (!participant || participant.userId !== null || participant.guestClaimId !== input.guestClaimId) {
    return { status: 'invalid' }
  }

  const existing = await db.asadoParticipant.findFirst({
    where: { asadoId: participant.asadoId, userId: input.userId },
    select: { id: true },
  })

  if (existing) {
    return { status: 'already_linked', asadoId: participant.asadoId, participantId: existing.id }
  }

  try {
    const linked = await db.asadoParticipant.updateMany({
      where: { id: participant.id, userId: null, guestClaimId: input.guestClaimId },
      data: { userId: input.userId, guestClaimId: null, guestClaimedAt: null },
    })

    if (linked.count !== 1) {
      return { status: 'invalid' }
    }
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return { status: 'already_linked', asadoId: participant.asadoId, participantId: participant.id }
    }

    throw error
  }

  return { status: 'linked', asadoId: participant.asadoId, participantId: participant.id }
}
