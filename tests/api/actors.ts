import type { AsadoAccessContext, AsadoAccessRole } from '@/lib/asado-access'

export const ASADO_ID = '3c4e2282-cb44-4e73-a534-00e7e9f0a377'
export const OTHER_ASADO_ID = '9b1d4b4e-5f1a-4f0e-9c55-7d1c1a2f0b11'

export const owner = { id: 'user-owner', email: 'owner@test.local', name: 'Owner', image: null }
export const stranger = { id: 'user-stranger', email: 'stranger@test.local', name: 'Stranger', image: null }
export const member = { id: 'user-member', email: 'member@test.local', name: 'Member', image: null }

export type Actor = 'owner' | 'participant' | 'stranger' | 'anonymous'

export function userFor(actor: Actor) {
  if (actor === 'owner') return owner
  if (actor === 'participant') return member
  if (actor === 'stranger') return stranger
  return null
}

const guestClaim = {
  asadoId: ASADO_ID,
  participantId: 'participant-guest',
  inviteToken: 'token',
  claimedAt: '2026-11-20T00:00:00.000Z',
}

export function accessFor(
  actor: Actor | 'guest',
  asadoId = ASADO_ID,
): AsadoAccessContext {
  const role: AsadoAccessRole =
    actor === 'owner' ? 'owner' : actor === 'participant' ? 'participant' : actor === 'guest' ? 'guest_participant' : 'none'
  const canView = role !== 'none'

  return {
    asado: {
      id: asadoId,
      numero: 7,
      lugar: 'Casa del dueño',
      fecha: '2026-11-20T00:00:00.000Z',
      ownerUserId: owner.id,
    },
    authUser: actor === 'guest' ? null : userFor(actor),
    participant:
      actor === 'guest'
        ? { id: 'participant-guest', nombre: 'Invitado', userId: null, source: 'guest_claim' }
        : actor === 'participant'
          ? { id: 'participant-member', nombre: 'Member', userId: member.id, source: 'account' }
          : null,
    guestClaim: actor === 'guest' ? guestClaim : null,
    role,
    canView,
    canUploadPhotos: canView,
    canEditOwnExpense: canView,
    canManageParticipants: role === 'owner',
  }
}

export function jsonRequest(url: string, method: string, body?: unknown) {
  return new Request(`http://localhost${url}`, {
    method,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

export function routeParams(id: string) {
  return { params: Promise.resolve({ id }) }
}

export const asadoPayload = {
  id: ASADO_ID,
  numero: 7,
  fecha: '2026-11-20',
  lugar: 'Casa del dueño',
  asistentes: ['Ana', 'Beto'],
  montoTotal: 50000,
  fotos: [],
  createdAt: '2026-11-20T00:00:00.000Z',
}

export const divisionPayload = {
  nombre: 'Asado del sábado',
  total: 900,
  participantes: [
    { nombre: 'Ana', monto: 450 },
    { nombre: 'Beto', monto: 450 },
  ],
}
