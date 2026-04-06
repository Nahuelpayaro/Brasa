import 'server-only'

import { prisma } from '@/lib/prisma'

import { getProfileByUsername, getProfilesByUserIds } from '@/lib/profile-repository'
import { normalizarNombre } from '@/lib/utils'

type AsadoMembersDbClient = typeof prisma

export type AsadoMemberRecord = {
  userId: string
  nombre: string
  username: string
  joinedAt: string
}

export async function listAsadoMembers(asadoId: string, db: AsadoMembersDbClient = prisma): Promise<AsadoMemberRecord[]> {
  const linkedParticipants = await db.asadoParticipant.findMany({
    where: {
      asadoId,
      userId: { not: null },
    },
    select: {
      userId: true,
      nombre: true,
      createdAt: true,
    },
    orderBy: [{ createdAt: 'asc' }],
  })

  type LinkedParticipant = (typeof linkedParticipants)[number]

  const userIds = linkedParticipants
    .map((participant: LinkedParticipant) => participant.userId)
    .filter((userId: LinkedParticipant['userId']): userId is string => Boolean(userId))

  const profiles = await getProfilesByUserIds(userIds)
  type ProfileRecord = (typeof profiles)[number]
  const profilesByUserId = new Map<string, ProfileRecord>(
    profiles.map((profile: ProfileRecord) => [profile.userId, profile]),
  )

  return linkedParticipants
    .map((participant: LinkedParticipant) => {
      const userId = participant.userId

      if (!userId) {
        return null
      }

      const profile = profilesByUserId.get(userId)

      return {
        userId,
        nombre: profile?.nombre ?? participant.nombre,
        username: profile?.username ?? '',
        joinedAt: participant.createdAt.toISOString(),
      }
    })
    .filter((member: AsadoMemberRecord | null): member is AsadoMemberRecord => member !== null)
}

export async function addAsadoMemberByUsername(
  input: { asadoId: string; ownerUserId: string; username: string },
  db: AsadoMembersDbClient = prisma,
): Promise<AsadoMemberRecord> {
  const profile = await getProfileByUsername(input.username)

  if (!profile) {
    throw new Error('Usuario no encontrado')
  }

  if (profile.userId === input.ownerUserId) {
    throw new Error('No podés invitarte a vos mismo')
  }

  const existingLinkedParticipant = await db.asadoParticipant.findFirst({
    where: {
      asadoId: input.asadoId,
      userId: profile.userId,
    },
    select: {
      id: true,
      createdAt: true,
    },
  })

  if (existingLinkedParticipant) {
    throw new Error('Ya es miembro de este asado')
  }

  const normalizedProfileName = normalizarNombre(profile.nombre ?? '')

  const reusableParticipant = normalizedProfileName
    ? await db.asadoParticipant.findFirst({
        where: {
          asadoId: input.asadoId,
          userId: null,
          normalizedName: normalizedProfileName.toLowerCase(),
        },
        orderBy: [{ createdAt: 'asc' }],
      })
    : null

  const participant = reusableParticipant
    ? await db.asadoParticipant.update({
        where: { id: reusableParticipant.id },
        data: {
          userId: profile.userId,
          nombre: normalizedProfileName || reusableParticipant.nombre,
          normalizedName: (normalizedProfileName || reusableParticipant.nombre).toLowerCase(),
        },
      })
    : await db.asadoParticipant.create({
        data: {
          asadoId: input.asadoId,
          userId: profile.userId,
          nombre: normalizedProfileName || profile.username || profile.userId,
          normalizedName: (normalizedProfileName || profile.username || profile.userId).toLowerCase(),
        },
      })

  return {
    userId: profile.userId,
    nombre: profile.nombre ?? participant.nombre,
    username: profile.username ?? '',
    joinedAt: participant.createdAt.toISOString(),
  }
}

export async function removeAsadoMemberByUserId(
  input: { asadoId: string; userId: string },
  db: AsadoMembersDbClient = prisma,
) {
  const participant = await db.asadoParticipant.findFirst({
    where: {
      asadoId: input.asadoId,
      userId: input.userId,
    },
    select: {
      id: true,
    },
  })

  if (!participant) {
    throw new Error('Miembro no encontrado')
  }

  await db.asadoParticipant.update({
    where: { id: participant.id },
    data: {
      userId: null,
    },
  })
}
