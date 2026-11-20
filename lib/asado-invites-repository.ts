import 'server-only'

import { randomBytes, randomUUID } from 'node:crypto'

import { prisma } from '@/lib/prisma'

export type InvitesDbClient = Pick<typeof prisma, 'asadoInvite' | 'asado' | 'asadoParticipant' | '$transaction'>
/** Enough for link lifecycle helpers; also satisfied by a transaction client. */
type InviteLinksDbClient = Pick<typeof prisma, 'asadoInvite'>

export const GROUP_INVITE_TTL_MS = 30 * 24 * 60 * 60 * 1000

export type InviteErrorCode = 'NOT_FOUND' | 'INACTIVE' | 'INVALID_PARTICIPANT' | 'TAKEN' | 'ALREADY_LINKED'

const INVITE_ERROR_MESSAGES: Record<InviteErrorCode, string> = {
  NOT_FOUND: 'Invite no encontrado',
  INACTIVE: 'Invite expirado o revocado',
  INVALID_PARTICIPANT: 'Participante no válido para este invite',
  TAKEN: 'Ese lugar ya lo tomó otra persona',
  ALREADY_LINKED: 'Ya estás en este asado',
}

const INVITE_ERROR_STATUS: Record<InviteErrorCode, number> = {
  NOT_FOUND: 404,
  INACTIVE: 410,
  INVALID_PARTICIPANT: 400,
  TAKEN: 409,
  ALREADY_LINKED: 409,
}

export class InviteError extends Error {
  readonly code: InviteErrorCode
  readonly status: number
  readonly asadoId: string | null

  constructor(code: InviteErrorCode, asadoId: string | null = null) {
    super(INVITE_ERROR_MESSAGES[code])
    this.name = 'InviteError'
    this.code = code
    this.status = INVITE_ERROR_STATUS[code]
    this.asadoId = asadoId
  }
}

function generateInviteToken() {
  return randomBytes(24).toString('base64url')
}

function isUniqueConstraintError(error: unknown) {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002'
}

export function isInviteActive(
  invite: { revokedAt: Date | null; expiresAt: Date | null; maxUses: number | null; usedCount: number },
  now: Date = new Date(),
) {
  if (invite.revokedAt) return false
  if (invite.expiresAt && invite.expiresAt.getTime() <= now.getTime()) return false
  if (invite.maxUses !== null && invite.usedCount >= invite.maxUses) return false
  return true
}

export function isParticipantTaken(participant: { userId: string | null; guestClaimId: string | null }) {
  return Boolean(participant.userId || participant.guestClaimId)
}

export async function getGroupInviteForAsado(asadoId: string, db: InviteLinksDbClient = prisma, now: Date = new Date()) {
  return db.asadoInvite.findFirst({
    where: {
      asadoId,
      type: 'GROUP',
      revokedAt: null,
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
    },
    orderBy: [{ createdAt: 'desc' }],
  })
}

export async function createOrGetGroupInviteForAsado(
  input: { asadoId: string; createdByUserId?: string | null },
  db: InviteLinksDbClient = prisma,
  now: Date = new Date(),
) {
  const existingInvite = await getGroupInviteForAsado(input.asadoId, db, now)

  if (existingInvite && isInviteActive(existingInvite, now)) {
    return existingInvite
  }

  return db.asadoInvite.create({
    data: {
      asadoId: input.asadoId,
      type: 'GROUP',
      createdByUserId: input.createdByUserId ?? null,
      token: generateInviteToken(),
      expiresAt: new Date(now.getTime() + GROUP_INVITE_TTL_MS),
    },
  })
}

/**
 * Revokes every active group link of the asado. Participants already claimed keep
 * their access: it is bound to the participant (userId or guestClaimId), not to the token.
 */
export async function revokeGroupInvitesForAsado(asadoId: string, db: InviteLinksDbClient = prisma, now: Date = new Date()) {
  const result = await db.asadoInvite.updateMany({
    where: { asadoId, type: 'GROUP', revokedAt: null },
    data: { revokedAt: now },
  })

  return result.count
}

/** Revoke and recreate in one transaction, so a failure never leaves the asado without a link. */
export async function regenerateGroupInviteForAsado(
  input: { asadoId: string; createdByUserId?: string | null },
  db: InvitesDbClient = prisma,
  now: Date = new Date(),
) {
  return db.$transaction(async (tx) => {
    await revokeGroupInvitesForAsado(input.asadoId, tx, now)
    return createOrGetGroupInviteForAsado(input, tx, now)
  })
}

export async function getInviteByToken(token: string, db: InvitesDbClient = prisma) {
  return db.asadoInvite.findUnique({
    where: { token },
    include: {
      asado: {
        select: {
          id: true,
          numero: true,
          fecha: true,
          lugar: true,
          notas: true,
        },
      },
      targetParticipant: true,
    },
  })
}

export async function resolveGroupInviteToken(token: string, db: InvitesDbClient = prisma, now: Date = new Date()) {
  const invite = await db.asadoInvite.findUnique({
    where: { token },
    include: {
      asado: {
        select: {
          id: true,
          numero: true,
          fecha: true,
          lugar: true,
          notas: true,
          ownerUserId: true,
          participants: {
            select: {
              id: true,
              nombre: true,
              userId: true,
              guestClaimId: true,
            },
            orderBy: [{ createdAt: 'asc' }],
          },
        },
      },
    },
  })

  if (!invite || invite.type !== 'GROUP') {
    throw new InviteError('NOT_FOUND')
  }

  if (!isInviteActive(invite, now)) {
    throw new InviteError('INACTIVE')
  }

  return invite
}

export type ClaimParticipantInput = {
  token: string
  participantId: string
  /** Logged-in user: the participant gets linked to this account instead of a guest claim. */
  userId?: string | null
}

export async function claimParticipantFromGroupInvite(
  input: ClaimParticipantInput,
  db: InvitesDbClient = prisma,
  now: Date = new Date(),
) {
  try {
    return await db.$transaction(async (tx) => {
      const invite = await tx.asadoInvite.findUnique({
        where: { token: input.token },
        include: {
          asado: {
            select: {
              id: true,
              numero: true,
              lugar: true,
              fecha: true,
              ownerUserId: true,
            },
          },
        },
      })

      if (!invite || invite.type !== 'GROUP') {
        throw new InviteError('NOT_FOUND')
      }

      if (!isInviteActive(invite, now)) {
        throw new InviteError('INACTIVE')
      }

      const participant = await tx.asadoParticipant.findUnique({
        where: { id: input.participantId },
        select: { id: true, asadoId: true, nombre: true },
      })

      if (!participant || participant.asadoId !== invite.asadoId) {
        throw new InviteError('INVALID_PARTICIPANT')
      }

      const userId = input.userId ?? null
      let guestClaimId: string | null = null

      if (userId) {
        const alreadyLinked = await tx.asadoParticipant.findFirst({
          where: { asadoId: invite.asadoId, userId },
          select: { id: true },
        })

        if (alreadyLinked) {
          throw new InviteError('ALREADY_LINKED', invite.asadoId)
        }
      } else {
        guestClaimId = randomUUID()
      }

      // Conditional update: only one claim can turn a free participant into a taken one.
      const claimed = await tx.asadoParticipant.updateMany({
        where: { id: participant.id, asadoId: invite.asadoId, userId: null, guestClaimId: null },
        data: userId ? { userId } : { guestClaimId, guestClaimedAt: now },
      })

      if (claimed.count !== 1) {
        throw new InviteError('TAKEN')
      }

      const updatedInvite = await tx.asadoInvite.update({
        where: { id: invite.id },
        data: {
          usedCount: { increment: 1 },
          lastUsedAt: now,
        },
        select: { id: true, token: true, asadoId: true },
      })

      return {
        invite: updatedInvite,
        asado: invite.asado,
        participant: {
          id: participant.id,
          nombre: participant.nombre,
          userId,
          guestClaimId,
        },
      }
    })
  } catch (error) {
    // A concurrent claim can link the same user twice in one asado: @@unique([asadoId, userId]).
    if (isUniqueConstraintError(error)) {
      const invite = await db.asadoInvite.findUnique({ where: { token: input.token }, select: { asadoId: true } })
      throw new InviteError('ALREADY_LINKED', invite?.asadoId ?? null)
    }

    throw error
  }
}
