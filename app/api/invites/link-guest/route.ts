import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

import { getCurrentUser } from '@/lib/auth/server'
import { adoptLegacyGuestClaim, linkGuestClaimToUser } from '@/lib/guest-account-link'
import { GUEST_PARTICIPANT_COOKIE, parseGuestParticipantCookieValue } from '@/lib/guest-claim'
import { getErrorMessage } from '@/lib/utils'

/** Called right after sign-up or login: the guest spot taken through an invite becomes part of the account. */
export async function POST() {
  try {
    const user = await getCurrentUser()

    if (!user) {
      return NextResponse.json({ error: 'No autenticado' }, { status: 401 })
    }

    const cookieStore = await cookies()
    const cookieValue = cookieStore.get(GUEST_PARTICIPANT_COOKIE)?.value
    const claim = cookieValue ? parseGuestParticipantCookieValue(cookieValue) : null

    if (!claim) {
      if (cookieValue) cookieStore.delete(GUEST_PARTICIPANT_COOKIE)
      return new NextResponse(null, { status: 204 })
    }

    await adoptLegacyGuestClaim(claim)
    const result = await linkGuestClaimToUser({
      participantId: claim.participantId,
      guestClaimId: claim.guestClaimId,
      userId: user.id,
    })

    cookieStore.delete(GUEST_PARTICIPANT_COOKIE)

    if (result.status === 'invalid') {
      return new NextResponse(null, { status: 204 })
    }

    return NextResponse.json({ status: result.status, asadoId: result.asadoId })
  } catch (error) {
    return NextResponse.json({ error: getErrorMessage(error, 'Error al vincular tu lugar') }, { status: 500 })
  }
}
