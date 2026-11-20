import 'server-only'

import { cookies } from 'next/headers'

import { getAsadoParticipantById } from '@/lib/asado-participants-repository'
import {
  GUEST_PARTICIPANT_COOKIE,
  isGuestClaimValidForParticipant,
  parseGuestParticipantCookieValue,
  type GuestClaimPayload,
} from '@/lib/guest-claim'

export async function getGuestParticipantClaim(): Promise<GuestClaimPayload | null> {
  const cookieStore = await cookies()
  const cookieValue = cookieStore.get(GUEST_PARTICIPANT_COOKIE)?.value

  if (!cookieValue) {
    return null
  }

  return parseGuestParticipantCookieValue(cookieValue)
}

export async function getValidatedGuestParticipantClaim(asadoId: string) {
  const claim = await getGuestParticipantClaim()

  if (!claim || claim.asadoId !== asadoId) {
    return null
  }

  const participant = await getAsadoParticipantById(claim.participantId)

  if (!participant || !isGuestClaimValidForParticipant(claim, participant)) {
    return null
  }

  return {
    claim,
    participant,
  }
}
