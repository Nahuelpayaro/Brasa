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

/** `legacy`: cookie issued before guest_claim_id existed; its id is derived, see deriveLegacyGuestClaimId. */
export type ParsedGuestClaim = GuestClaimPayload & { legacy: boolean }

type LegacyGuestClaimPayload = Omit<GuestClaimPayload, 'guestClaimId'>

function hasStringFields(value: unknown, keys: string[]): value is Record<string, string> {
  if (typeof value !== 'object' || value === null) return false
  const record = value as Record<string, unknown>
  return keys.every((key) => typeof record[key] === 'string' && (record[key] as string).length > 0)
}

const LEGACY_KEYS = ['asadoId', 'participantId', 'inviteToken', 'claimedAt']

/**
 * Cookies signed before guest_claim_id existed carry no claim id. Their id is derived from the
 * signed payload, so the first visit can adopt the still-free participant and keep the guest's place.
 */
export function deriveLegacyGuestClaimId(claim: Pick<LegacyGuestClaimPayload, 'participantId' | 'inviteToken' | 'claimedAt'>) {
  const hex = createHmac('sha256', getGuestClaimSecret())
    .update(`legacy-guest-claim:${claim.participantId}:${claim.inviteToken}:${claim.claimedAt}`)
    .digest('hex')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`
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

export function parseGuestParticipantCookieValue(value: string): ParsedGuestClaim | null {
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
    if (!hasStringFields(payload, LEGACY_KEYS)) return null
    const legacyPayload: LegacyGuestClaimPayload = {
      asadoId: payload.asadoId,
      participantId: payload.participantId,
      inviteToken: payload.inviteToken,
      claimedAt: payload.claimedAt,
    }
    if (hasStringFields(payload, ['guestClaimId'])) {
      return { ...legacyPayload, guestClaimId: payload.guestClaimId, legacy: false } satisfies ParsedGuestClaim
    }
    return { ...legacyPayload, guestClaimId: deriveLegacyGuestClaimId(legacyPayload), legacy: true } satisfies ParsedGuestClaim
  } catch {
    return null
  }
}
