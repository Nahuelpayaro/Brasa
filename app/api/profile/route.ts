import { NextResponse } from 'next/server'
import { z } from 'zod'

import { requireAuth } from '@/lib/auth/server'
import {
  PROFILE_NAME_MAX_LENGTH,
  PROFILE_USERNAME_MAX_LENGTH,
  PROFILE_USERNAME_MIN_LENGTH,
  PROFILE_USERNAME_REGEX,
} from '@/lib/profile'
import { ensureProfileForUser, updateProfileForUser } from '@/lib/profile-repository'
import { getErrorMessage } from '@/lib/utils'

const updateProfileSchema = z
  .object({
    nombre: z.string().trim().min(1).max(PROFILE_NAME_MAX_LENGTH).nullable().optional(),
    username: z
      .string()
      .trim()
      .min(PROFILE_USERNAME_MIN_LENGTH)
      .max(PROFILE_USERNAME_MAX_LENGTH)
      .regex(PROFILE_USERNAME_REGEX, 'Username inválido')
      .optional(),
    avatarPublicId: z.string().trim().max(255).nullable().optional(),
  })
  .refine((payload) => Object.keys(payload).length > 0, {
    message: 'No hay cambios para actualizar',
  })

function toProfileResponse(profile: {
  userId: string
  nombre: string | null
  username: string | null
  avatarPublicId: string | null
  createdAt: Date
  updatedAt: Date
}) {
  return {
    userId: profile.userId,
    nombre: profile.nombre,
    username: profile.username,
    avatarPublicId: profile.avatarPublicId,
    createdAt: profile.createdAt.toISOString(),
    updatedAt: profile.updatedAt.toISOString(),
  }
}

export async function GET() {
  try {
    const user = await requireAuth()
    const profile = await ensureProfileForUser({ id: user.id, name: user.name })

    return NextResponse.json({ profile: toProfileResponse(profile) })
  } catch (error) {
    if (getErrorMessage(error) === 'No autenticado') {
      return NextResponse.json({ error: 'No autenticado' }, { status: 401 })
    }

    return NextResponse.json({ error: getErrorMessage(error, 'Error al cargar el perfil') }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireAuth()
    await ensureProfileForUser({ id: user.id, name: user.name })

    const payload = updateProfileSchema.parse(await request.json())
    const profile = await updateProfileForUser(user.id, payload)

    return NextResponse.json({ profile: toProfileResponse(profile) })
  } catch (error) {
    const message = getErrorMessage(error, 'Error al actualizar el perfil')

    if (message === 'No autenticado') {
      return NextResponse.json({ error: 'No autenticado' }, { status: 401 })
    }

    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues[0]?.message ?? message }, { status: 400 })
    }

    if (message === 'Ese username ya está en uso') {
      return NextResponse.json({ error: message }, { status: 409 })
    }

    return NextResponse.json({ error: message }, { status: 500 })
  }
}
