import 'server-only'

import { cookies } from 'next/headers'

import { getAsadoParticipantById } from '@/lib/asado-participants-repository'
import { adoptLegacyGuestClaim } from '@/lib/guest-account-link'
import {
  GUEST_PARTICIPANT_COOKIE,
  isGuestClaimValidForParticipant,
  parseGuestParticipantCookieValue,
  type ParsedGuestClaim,
} from '@/lib/guest-claim'

export async function getGuestParticipantClaim(): Promise<ParsedGuestClaim | null> {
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

  await adoptLegacyGuestClaim(claim)
  const participant = await getAsadoParticipantById(claim.participantId)

  if (!participant || !isGuestClaimValidForParticipant(claim, participant)) {
    return null
  }

  return {
    claim,
    participant,
  }
}
