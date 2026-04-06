import 'server-only'

import { assertAsadoExists, getAsadoParticipantById, getAsadoParticipantByUserId } from '@/lib/asado-participants-repository'
import { getCurrentUser } from '@/lib/auth/server'
import { getValidatedGuestParticipantClaim } from '@/lib/guest-access'

export type AsadoAccessRole = 'owner' | 'participant' | 'guest_participant' | 'none'

export type AsadoAccessContext = {
  asado: {
    id: string
    numero: number
    lugar: string
    fecha: string
    ownerUserId: string | null
  }
  authUser: {
    id: string
    email: string
    name: string
    image: string | null
  } | null
  participant: {
    id: string
    nombre: string
    userId: string | null
    source: 'account' | 'guest_claim'
  } | null
  guestClaim: {
    asadoId: string
    participantId: string
    inviteToken: string
    claimedAt: string
  } | null
  role: AsadoAccessRole
  canView: boolean
  canUploadPhotos: boolean
  canEditOwnExpense: boolean
  canManageParticipants: boolean
}

export async function getAsadoAccessContext(asadoId: string): Promise<AsadoAccessContext> {
  const [asado, authUser, guestAccess] = await Promise.all([
    assertAsadoExists(asadoId),
    getCurrentUser(),
    getValidatedGuestParticipantClaim(asadoId),
  ])

  const accountParticipant = authUser
    ? await getAsadoParticipantByUserId({
        asadoId,
        userId: authUser.id,
      })
    : null

  const isOwner = Boolean(authUser && asado.ownerUserId === authUser.id)
  const participant = isOwner
    ? accountParticipant
      ? {
          ...accountParticipant,
          source: 'account' as const,
        }
      : guestAccess
        ? {
            ...guestAccess.participant,
            source: 'guest_claim' as const,
          }
        : null
    : accountParticipant
      ? {
          ...accountParticipant,
          source: 'account' as const,
        }
      : guestAccess
        ? {
            ...guestAccess.participant,
            source: 'guest_claim' as const,
          }
        : null

  const role: AsadoAccessRole = isOwner
    ? 'owner'
    : accountParticipant
      ? 'participant'
      : guestAccess
        ? 'guest_participant'
        : 'none'

  const canView = role !== 'none'
  const canUploadPhotos = role === 'owner' || role === 'participant' || role === 'guest_participant'
  const canEditOwnExpense = role === 'owner' || role === 'participant' || role === 'guest_participant'
  const canManageParticipants = role === 'owner'

  return {
    asado: {
      id: asado.id,
      numero: asado.numero,
      lugar: asado.lugar,
      fecha: asado.fecha.toISOString(),
      ownerUserId: asado.ownerUserId,
    },
    authUser,
    participant,
    guestClaim: guestAccess?.claim ?? null,
    role,
    canView,
    canUploadPhotos,
    canEditOwnExpense,
    canManageParticipants,
  }
}

export async function requireAsadoAccess(asadoId: string) {
  const context = await getAsadoAccessContext(asadoId)

  if (!context.canView) {
    throw new Error('Sin acceso al asado')
  }

  return context
}

export async function requireAsadoOwnerAccess(asadoId: string) {
  const context = await getAsadoAccessContext(asadoId)

  if (context.role !== 'owner') {
    throw new Error('Solo el dueño puede acceder a esta operación')
  }

  return context
}

export async function requireAsadoPhotoUploadAccess(asadoId: string) {
  const context = await requireAsadoAccess(asadoId)

  if (!context.canUploadPhotos) {
    throw new Error('Sin permiso para subir fotos')
  }

  return {
    context,
    uploadedByUserId: context.authUser?.id ?? null,
    uploadedByParticipantId: context.participant?.id ?? null,
  }
}

export async function resolveExpenseParticipantScope(
  asadoId: string,
  options?: { participantId?: string | null },
) {
  const context = await requireAsadoAccess(asadoId)
  const requestedParticipantId = options?.participantId ?? null

  if (context.role === 'owner') {
    if (!requestedParticipantId) {
      throw new Error('participantId es requerido para el dueño en este endpoint')
    }

    const participant = await getAsadoParticipantById(requestedParticipantId)

    if (!participant || participant.asadoId !== asadoId) {
      throw new Error('Participante no válido para este asado')
    }

    return {
      context,
      participant,
    }
  }

  if (!context.canEditOwnExpense || !context.participant) {
    throw new Error('Sin permiso para editar gasto propio')
  }

  if (requestedParticipantId && requestedParticipantId !== context.participant.id) {
    throw new Error('No podés editar el gasto de otro participante')
  }

  const participant = await getAsadoParticipantById(context.participant.id)

  if (!participant || participant.asadoId !== asadoId) {
    throw new Error('Participante no válido para este asado')
  }

  return {
    context,
    participant,
  }
}
