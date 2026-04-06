import 'server-only'

import { createHmac, timingSafeEqual } from 'node:crypto'

export const GUEST_PARTICIPANT_COOKIE = 'brasa_guest_participant'

export type GuestClaimPayload = {
  asadoId: string
  participantId: string
  inviteToken: string
  claimedAt: string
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
    return JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as GuestClaimPayload
  } catch {
    return null
  }
}
