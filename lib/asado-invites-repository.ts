import 'server-only'

import { randomBytes } from 'node:crypto'

import { prisma } from '@/lib/prisma'

type InvitesDbClient = Pick<typeof prisma, 'asadoInvite' | 'asado' | 'asadoParticipant' | '$transaction'>

function generateInviteToken() {
  return randomBytes(24).toString('base64url')
}

function isInviteActive(invite: { revokedAt: Date | null; expiresAt: Date | null; maxUses: number | null; usedCount: number }) {
  if (invite.revokedAt) return false
  if (invite.expiresAt && invite.expiresAt.getTime() <= Date.now()) return false
  if (invite.maxUses !== null && invite.usedCount >= invite.maxUses) return false
  return true
}

export async function getGroupInviteForAsado(asadoId: string, db: InvitesDbClient = prisma) {
  return db.asadoInvite.findFirst({
    where: {
      asadoId,
      type: 'GROUP',
      revokedAt: null,
    },
    orderBy: [{ createdAt: 'desc' }],
  })
}

export async function createOrGetGroupInviteForAsado(
  input: { asadoId: string; createdByUserId?: string | null },
  db: InvitesDbClient = prisma,
) {
  const existingInvite = await getGroupInviteForAsado(input.asadoId, db)

  if (existingInvite && isInviteActive(existingInvite)) {
    return existingInvite
  }

  return db.asadoInvite.create({
    data: {
      asadoId: input.asadoId,
      type: 'GROUP',
      createdByUserId: input.createdByUserId ?? null,
      token: generateInviteToken(),
    },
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

export async function resolveGroupInviteToken(token: string, db: InvitesDbClient = prisma) {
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
          participants: {
            select: {
              id: true,
              nombre: true,
              userId: true,
            },
            orderBy: [{ createdAt: 'asc' }],
          },
        },
      },
    },
  })

  if (!invite || invite.type !== 'GROUP') {
    throw new Error('Invite no encontrado')
  }

  if (!isInviteActive(invite)) {
    throw new Error('Invite expirado o revocado')
  }

  return invite
}

export async function claimParticipantFromGroupInvite(
  input: { token: string; participantId: string },
  db: InvitesDbClient = prisma,
) {
  return db.$transaction(async (tx: typeof prisma) => {
    const invite = await tx.asadoInvite.findUnique({
      where: { token: input.token },
      include: {
        asado: {
          select: {
            id: true,
            numero: true,
            lugar: true,
            fecha: true,
          },
        },
      },
    })

    if (!invite || invite.type !== 'GROUP') {
      throw new Error('Invite no encontrado')
    }

    if (!isInviteActive(invite)) {
      throw new Error('Invite expirado o revocado')
    }

    const participant = await tx.asadoParticipant.findUnique({
      where: { id: input.participantId },
      select: {
        id: true,
        asadoId: true,
        nombre: true,
        userId: true,
      },
    })

    if (!participant || participant.asadoId !== invite.asadoId) {
      throw new Error('Participante no válido para este invite')
    }

    const updatedInvite = await tx.asadoInvite.update({
      where: { id: invite.id },
      data: {
        usedCount: { increment: 1 },
        lastUsedAt: new Date(),
      },
      select: {
        id: true,
        token: true,
        asadoId: true,
      },
    })

    return {
      invite: updatedInvite,
      asado: invite.asado,
      participant,
    }
  })
}
