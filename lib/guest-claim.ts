import 'server-only'

import { createHmac, timingSafeEqual } from 'node:crypto'

export const GUEST_PARTICIPANT_COOKIE = 'brasa_guest_participant'

export const GUEST_PARTICIPANT_COOKIE_MAX_AGE = 60 * 60 * 24 * 30

export type GuestClaimPayload = {
  asadoId: string
  participantId: string
  /** Matches AsadoParticipant.guestClaimId; a released or re-linked participant invalidates the cookie. */
  guestClaimId: string
  inviteToken: string
  claimedAt: string
}

export function getGuestParticipantCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: GUEST_PARTICIPANT_COOKIE_MAX_AGE,
  }
}

function isGuestClaimPayload(value: unknown): value is GuestClaimPayload {
  if (typeof value !== 'object' || value === null) return false
  const record = value as Record<string, unknown>
  return ['asadoId', 'participantId', 'guestClaimId', 'inviteToken', 'claimedAt'].every(
    (key) => typeof record[key] === 'string' && (record[key] as string).length > 0,
  )
}

/** The guest owns the participant only while the participant still carries this exact claim and no account. */
export function isGuestClaimValidForParticipant(
  claim: Pick<GuestClaimPayload, 'asadoId' | 'participantId' | 'guestClaimId'>,
  participant: { id: string; asadoId: string; userId: string | null; guestClaimId: string | null } | null,
) {
  return Boolean(
    participant &&
      participant.id === claim.participantId &&
      participant.asadoId === claim.asadoId &&
      participant.userId === null &&
      participant.guestClaimId === claim.guestClaimId,
  )
}

function getGuestClaimSecret() {
  const secret = process.env.BETTER_AUTH_SECRET

  if (!secret) {
    throw new Error('BETTER_AUTH_SECRET es requerido para firmar guest claims')
  }

  return secret
}

function sign(value: string) {
  return createHmac('sha256', getGuestClaimSecret()).update(value).digest('base64url')
}

export function createGuestParticipantCookieValue(payload: GuestClaimPayload) {
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url')
  const signature = sign(encodedPayload)
  return `${encodedPayload}.${signature}`
}

export function parseGuestParticipantCookieValue(value: string) {
  const [encodedPayload, signature] = value.split('.')

  if (!encodedPayload || !signature) {
    return null
  }

  const expectedSignature = sign(encodedPayload)
  const provided = Buffer.from(signature)
  const expected = Buffer.from(expectedSignature)

  if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
    return null
  }

  try {
    const payload: unknown = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'))
    return isGuestClaimPayload(payload) ? payload : null
  } catch {
    return null
  }
}
