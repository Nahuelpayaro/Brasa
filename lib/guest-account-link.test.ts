import { beforeAll, describe, expect, it } from 'vitest'

import { claimParticipantFromGroupInvite, type InvitesDbClient } from '@/lib/asado-invites-repository'
import { adoptLegacyGuestClaim, linkGuestClaimToUser, type GuestAccountLinkDbClient } from '@/lib/guest-account-link'
import {
  createGuestParticipantCookieValue,
  isGuestClaimValidForParticipant,
  parseGuestParticipantCookieValue,
} from '@/lib/guest-claim'
import { createFakeInvitesDb, makeAsado, makeInvite, makeParticipant } from '@/test/fake-invites-db'

const NOW = new Date('2026-11-21T12:00:00.000Z')

beforeAll(() => {
  process.env.BETTER_AUTH_SECRET = 'test-secret-for-guest-cookies'
})

function setup(participants: Parameters<typeof makeParticipant>[0][] = [{ id: 'p-juan', nombre: 'Juan' }]) {
  const fake = createFakeInvitesDb({ asados: [makeAsado()], participants: participants.map(makeParticipant), invites: [makeInvite()] })
  return {
    ...fake,
    invites: fake.db as unknown as InvitesDbClient,
    links: fake.db as unknown as GuestAccountLinkDbClient,
  }
}

describe('guest cookie', () => {
  it('round-trips a signed claim and rejects a tampered one', () => {
    const value = createGuestParticipantCookieValue({
      asadoId: 'asado-1',
      participantId: 'p-juan',
      guestClaimId: 'claim-1',
      inviteToken: 'token-1',
      claimedAt: NOW.toISOString(),
    })

    expect(parseGuestParticipantCookieValue(value)).toMatchObject({ participantId: 'p-juan', guestClaimId: 'claim-1' })

    const [payload, signature] = value.split('.')
    const forged = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(payload, 'base64url').toString()), participantId: 'p-ana' })).toString('base64url')
    expect(parseGuestParticipantCookieValue(`${forged}.${signature}`)).toBeNull()
  })

  it('reads an old cookie without guestClaimId as legacy with a stable derived id', () => {
    const legacy = createGuestParticipantCookieValue({
      asadoId: 'asado-1',
      participantId: 'p-juan',
      inviteToken: 'token-1',
      claimedAt: NOW.toISOString(),
    } as unknown as Parameters<typeof createGuestParticipantCookieValue>[0])

    const first = parseGuestParticipantCookieValue(legacy)
    const second = parseGuestParticipantCookieValue(legacy)

    expect(first).toMatchObject({ participantId: 'p-juan', legacy: true })
    expect(first?.guestClaimId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/)
    expect(second?.guestClaimId).toBe(first?.guestClaimId)
  })

  it('only grants access while the participant keeps the same guest claim and has no account', () => {
    const claim = { asadoId: 'asado-1', participantId: 'p-juan', guestClaimId: 'claim-1' }
    const participant = { id: 'p-juan', asadoId: 'asado-1', userId: null, guestClaimId: 'claim-1' }

    expect(isGuestClaimValidForParticipant(claim, participant)).toBe(true)
    expect(isGuestClaimValidForParticipant(claim, { ...participant, guestClaimId: 'claim-2' })).toBe(false)
    expect(isGuestClaimValidForParticipant(claim, { ...participant, guestClaimId: null })).toBe(false)
    expect(isGuestClaimValidForParticipant(claim, { ...participant, userId: 'someone' })).toBe(false)
    expect(isGuestClaimValidForParticipant(claim, { ...participant, asadoId: 'asado-2' })).toBe(false)
    expect(isGuestClaimValidForParticipant(claim, null)).toBe(false)
  })
})

describe('linkGuestClaimToUser', () => {
  it('turns the guest spot into an account link on the same participant', async () => {
    const { invites, links, state } = setup()
    const claim = await claimParticipantFromGroupInvite({ token: 'token-1', participantId: 'p-juan' }, invites, NOW)

    const result = await linkGuestClaimToUser(
      { participantId: 'p-juan', guestClaimId: claim.participant.guestClaimId ?? '', userId: 'user-nuevo' },
      links,
    )

    expect(result).toEqual({ status: 'linked', asadoId: 'asado-1', participantId: 'p-juan' })
    expect(state.participants).toHaveLength(1)
    expect(state.participants[0]).toMatchObject({ id: 'p-juan', userId: 'user-nuevo', guestClaimId: null, guestClaimedAt: null })
  })

  it('ignores a cookie whose claim no longer matches and changes nothing', async () => {
    const { links, state } = setup([{ id: 'p-juan', nombre: 'Juan', guestClaimId: 'claim-actual', guestClaimedAt: NOW }])

    const result = await linkGuestClaimToUser({ participantId: 'p-juan', guestClaimId: 'claim-viejo', userId: 'user-nuevo' }, links)

    expect(result).toEqual({ status: 'invalid' })
    expect(state.participants[0]).toMatchObject({ userId: null, guestClaimId: 'claim-actual' })
  })

  it('does not steal a participant that already belongs to an account', async () => {
    const { links, state } = setup([{ id: 'p-juan', nombre: 'Juan', userId: 'user-juan', guestClaimId: 'claim-1' }])

    const result = await linkGuestClaimToUser({ participantId: 'p-juan', guestClaimId: 'claim-1', userId: 'user-x' }, links)

    expect(result).toEqual({ status: 'invalid' })
    expect(state.participants[0].userId).toBe('user-juan')
  })

  it('keeps the guest claim when the account is already in that asado', async () => {
    const { links, state } = setup([
      { id: 'p-juan', nombre: 'Juan', userId: 'user-juan' },
      { id: 'p-ana', nombre: 'Ana', guestClaimId: 'claim-ana', guestClaimedAt: NOW },
    ])

    const result = await linkGuestClaimToUser({ participantId: 'p-ana', guestClaimId: 'claim-ana', userId: 'user-juan' }, links)

    expect(result).toEqual({ status: 'already_linked', asadoId: 'asado-1', participantId: 'p-juan' })
    expect(state.participants[1]).toMatchObject({ userId: null, guestClaimId: 'claim-ana' })
  })
})

describe('adoptLegacyGuestClaim', () => {
  const legacyClaim = { legacy: true, asadoId: 'asado-1', participantId: 'p-juan', guestClaimId: 'derived-1', claimedAt: NOW.toISOString() }

  it('keeps the place of a guest whose cookie predates guest_claim_id', async () => {
    const { links, state } = setup()

    expect(await adoptLegacyGuestClaim(legacyClaim, links)).toBe(true)

    expect(state.participants[0]).toMatchObject({ guestClaimId: 'derived-1', guestClaimedAt: NOW, userId: null })
    expect(isGuestClaimValidForParticipant(legacyClaim, state.participants[0])).toBe(true)
    const linked = await linkGuestClaimToUser({ participantId: 'p-juan', guestClaimId: 'derived-1', userId: 'user-juan' }, links)
    expect(linked.status).toBe('linked')
  })

  it('does not take a participant someone else already holds', async () => {
    const { links, state } = setup([
      { id: 'p-juan', nombre: 'Juan', guestClaimId: 'claim-otro', guestClaimedAt: NOW },
    ])

    expect(await adoptLegacyGuestClaim(legacyClaim, links)).toBe(false)
    expect(state.participants[0].guestClaimId).toBe('claim-otro')
  })

  it('does nothing for current cookies', async () => {
    const { links, state } = setup()

    expect(await adoptLegacyGuestClaim({ ...legacyClaim, legacy: false }, links)).toBe(false)
    expect(state.participants[0].guestClaimId).toBeNull()
  })
})
