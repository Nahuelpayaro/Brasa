import 'server-only'

import { prisma } from '@/lib/prisma'
import { normalizarNombre } from '@/lib/utils'

type ProfileDbClient = Pick<typeof prisma, 'profile'>
type ProfileMutationDbClient = Pick<typeof prisma, '$transaction'>

function buildDefaultUsername(userId: string) {
  return `user-${userId.slice(0, 8)}`
}

function normalizeUsername(username: string) {
  return username.trim().toLowerCase()
}

function normalizeAvatarPublicId(avatarPublicId: string | null | undefined) {
  const value = avatarPublicId?.trim()
  return value ? value : null
}

export async function getProfileByUserId(userId: string, db: ProfileDbClient = prisma) {
  return db.profile.findUnique({
    where: { userId },
  })
}

export async function getProfileByUsername(username: string, db: ProfileDbClient = prisma) {
  return db.profile.findFirst({
    where: {
      username: {
        equals: normalizeUsername(username),
        mode: 'insensitive',
      },
    },
  })
}

export async function getProfilesByUserIds(userIds: string[], db: ProfileDbClient = prisma) {
  if (userIds.length === 0) {
    return []
  }

  return db.profile.findMany({
    where: {
      userId: {
        in: userIds,
      },
    },
  })
}

export async function ensureProfileForUser(
  user: { id: string; name?: string | null },
  db: ProfileDbClient = prisma,
) {
  return db.profile.upsert({
    where: { userId: user.id },
    update: {},
    create: {
      userId: user.id,
      nombre: user.name ?? null,
      username: normalizeUsername(buildDefaultUsername(user.id)),
    },
  })
}

export type UpdateProfileInput = {
  nombre?: string | null
  username?: string
  avatarPublicId?: string | null
}

export async function updateProfileForUser(
  userId: string,
  input: UpdateProfileInput,
  db: ProfileMutationDbClient = prisma,
) {
  return db.$transaction(async (tx) => {
    const currentProfile = await getProfileByUserId(userId, tx)

    if (!currentProfile) {
      throw new Error('Perfil no encontrado')
    }

    const normalizedUsername = input.username === undefined ? undefined : normalizeUsername(input.username)
    const normalizedNombre = input.nombre === undefined ? undefined : normalizarNombre(input.nombre ?? '') || null
    const normalizedAvatarPublicId =
      input.avatarPublicId === undefined ? undefined : normalizeAvatarPublicId(input.avatarPublicId)

    if (normalizedUsername !== undefined) {
      const existingProfile = await getProfileByUsername(normalizedUsername, tx)

      if (existingProfile && existingProfile.userId !== userId) {
        throw new Error('Ese username ya está en uso')
      }
    }

    const profile = await tx.profile.update({
      where: { userId },
      data: {
        ...(normalizedNombre !== undefined ? { nombre: normalizedNombre } : {}),
        ...(normalizedUsername !== undefined ? { username: normalizedUsername } : {}),
        ...(normalizedAvatarPublicId !== undefined ? { avatarPublicId: normalizedAvatarPublicId } : {}),
      },
    })

    if (normalizedNombre) {
      await tx.user.update({
        where: { id: userId },
        data: {
          name: normalizedNombre,
        },
      })
    }

    return profile
  })
}
