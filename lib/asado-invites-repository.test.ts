import { describe, expect, it } from 'vitest'

import {
  claimParticipantFromGroupInvite,
  createOrGetGroupInviteForAsado,
  GROUP_INVITE_TTL_MS,
  InviteError,
  regenerateGroupInviteForAsado,
  revokeGroupInvitesForAsado,
  resolveGroupInviteToken,
  type InvitesDbClient,
} from '@/lib/asado-invites-repository'
import { createFakeInvitesDb, makeAsado, makeInvite, makeParticipant } from '@/test/fake-invites-db'

const NOW = new Date('2026-11-21T12:00:00.000Z')

function setup(options: { participants?: Parameters<typeof makeParticipant>[0][]; invite?: Parameters<typeof makeInvite>[0] } = {}) {
  const fake = createFakeInvitesDb({
    asados: [makeAsado()],
    participants: (options.participants ?? [{ id: 'p-juan', nombre: 'Juan' }, { id: 'p-ana', nombre: 'Ana' }]).map(makeParticipant),
    invites: [makeInvite(options.invite)],
  })
  return { ...fake, client: fake.db as unknown as InvitesDbClient }
}

async function expectInviteError(promise: Promise<unknown>, code: InviteError['code'], status: number) {
  const error = await promise.then(
    () => null,
    (caught: unknown) => caught,
  )
  expect(error).toBeInstanceOf(InviteError)
  expect((error as InviteError).code).toBe(code)
  expect((error as InviteError).status).toBe(status)
  return error as InviteError
}

describe('claimParticipantFromGroupInvite: participant already taken', () => {
  it('rejects a participant linked to an account and leaves it unchanged', async () => {
    const { client, state } = setup({ participants: [{ id: 'p-juan', nombre: 'Juan', userId: 'user-juan' }] })

    const error = await expectInviteError(
      claimParticipantFromGroupInvite({ token: 'token-1', participantId: 'p-juan' }, client, NOW),
      'TAKEN',
      409,
    )

    expect(error.message).toBe('Ese lugar ya lo tomó otra persona')
    expect(state.participants[0]).toMatchObject({ userId: 'user-juan', guestClaimId: null })
    expect(state.invites[0].usedCount).toBe(0)
  })

  it('lets one guest take a free participant and rejects a second guest', async () => {
    const { client, state } = setup()

    const first = await claimParticipantFromGroupInvite({ token: 'token-1', participantId: 'p-juan' }, client, NOW)
    expect(first.participant.guestClaimId).toEqual(expect.any(String))
    expect(first.participant.userId).toBeNull()

    await expectInviteError(
      claimParticipantFromGroupInvite({ token: 'token-1', participantId: 'p-juan' }, client, NOW),
      'TAKEN',
      409,
    )

    expect(state.participants[0]).toMatchObject({ guestClaimId: first.participant.guestClaimId, guestClaimedAt: NOW, userId: null })
    expect(state.invites[0].usedCount).toBe(1)
  })

  it('gives the participant to exactly one of two concurrent guests', async () => {
    const { client, state } = setup()

    const results = await Promise.allSettled([
      claimParticipantFromGroupInvite({ token: 'token-1', participantId: 'p-juan' }, client, NOW),
      claimParticipantFromGroupInvite({ token: 'token-1', participantId: 'p-juan' }, client, NOW),
    ])

    const fulfilled = results.filter((result) => result.status === 'fulfilled')
    const rejected = results.filter((result): result is PromiseRejectedResult => result.status === 'rejected')
    expect(fulfilled).toHaveLength(1)
    expect(rejected).toHaveLength(1)
    expect(rejected[0].reason).toBeInstanceOf(InviteError)
    expect((rejected[0].reason as InviteError).code).toBe('TAKEN')
    expect(state.invites[0].usedCount).toBe(1)
  })

  it('rejects a participant from another asado', async () => {
    const { client, state } = setup({ participants: [{ id: 'p-otro', nombre: 'Otro', asadoId: 'asado-2' }] })

    await expectInviteError(
      claimParticipantFromGroupInvite({ token: 'token-1', participantId: 'p-otro' }, client, NOW),
      'INVALID_PARTICIPANT',
      400,
    )
    expect(state.participants[0].guestClaimId).toBeNull()
  })
})

describe('claimParticipantFromGroupInvite: expired and revoked links', () => {
  it('rejects an expired link with 410 and claims nothing', async () => {
    const { client, state } = setup({ invite: { expiresAt: new Date('2026-11-21T11:59:59.000Z') } })

    const error = await expectInviteError(
      claimParticipantFromGroupInvite({ token: 'token-1', participantId: 'p-juan' }, client, NOW),
      'INACTIVE',
      410,
    )

    expect(error.message).toBe('Invite expirado o revocado')
    expect(state.participants[0].guestClaimId).toBeNull()
  })

  it('rejects a revoked link with 410, also when resolving it', async () => {
    const { client, state } = setup({ invite: { revokedAt: new Date('2026-11-21T10:00:00.000Z') } })

    await expectInviteError(resolveGroupInviteToken('token-1', client, NOW), 'INACTIVE', 410)
    await expectInviteError(
      claimParticipantFromGroupInvite({ token: 'token-1', participantId: 'p-juan' }, client, NOW),
      'INACTIVE',
      410,
    )
    expect(state.participants[0].guestClaimId).toBeNull()
  })

  it('answers 404 for an unknown token', async () => {
    const { client } = setup()

    await expectInviteError(resolveGroupInviteToken('nope', client, NOW), 'NOT_FOUND', 404)
  })
})

describe('group link lifecycle', () => {
  it('creates new links that expire 30 days later', async () => {
    const { client, state } = setup({ invite: { revokedAt: new Date('2026-11-21T10:00:00.000Z') } })

    const invite = await createOrGetGroupInviteForAsado({ asadoId: 'asado-1', createdByUserId: 'owner-user' }, client, NOW)

    expect(invite.token).not.toBe('token-1')
    expect(invite.expiresAt?.getTime()).toBe(NOW.getTime() + GROUP_INVITE_TTL_MS)
    expect(state.invites).toHaveLength(2)
  })

  it('reuses the active link instead of creating another', async () => {
    const { client, state } = setup()

    const invite = await createOrGetGroupInviteForAsado({ asadoId: 'asado-1' }, client, NOW)

    expect(invite.token).toBe('token-1')
    expect(state.invites).toHaveLength(1)
  })

  it('replaces an expired link with a new one', async () => {
    const { client } = setup({ invite: { expiresAt: new Date('2026-11-01T00:00:00.000Z') } })

    const invite = await createOrGetGroupInviteForAsado({ asadoId: 'asado-1' }, client, NOW)

    expect(invite.token).not.toBe('token-1')
  })

  it('revoking blocks new claims but keeps the guest who already joined', async () => {
    const { client, state } = setup()
    const claimed = await claimParticipantFromGroupInvite({ token: 'token-1', participantId: 'p-juan' }, client, NOW)

    const revoked = await revokeGroupInvitesForAsado('asado-1', client, NOW)

    expect(revoked).toBe(1)
    expect(state.invites[0].revokedAt).toEqual(NOW)
    await expectInviteError(
      claimParticipantFromGroupInvite({ token: 'token-1', participantId: 'p-ana' }, client, NOW),
      'INACTIVE',
      410,
    )
    expect(state.participants.find((participant) => participant.id === 'p-juan')?.guestClaimId).toBe(claimed.participant.guestClaimId)
    expect(state.participants.find((participant) => participant.id === 'p-ana')?.guestClaimId).toBeNull()
  })
})

describe('regenerateGroupInviteForAsado', () => {
  it('revokes the current link and returns a new one that expires in 30 days', async () => {
    const { client, state } = setup()

    const invite = await regenerateGroupInviteForAsado({ asadoId: 'asado-1', createdByUserId: 'owner-user' }, client, NOW)

    expect(invite.token).not.toBe('token-1')
    expect(invite.expiresAt?.getTime()).toBe(NOW.getTime() + GROUP_INVITE_TTL_MS)
    expect(state.invites.find((row) => row.token === 'token-1')?.revokedAt).toEqual(NOW)
    expect(state.invites.filter((row) => row.revokedAt === null)).toHaveLength(1)
  })
})

describe('claimParticipantFromGroupInvite: logged-in user', () => {
  it('links the participant to the account and creates no guest claim', async () => {
    const { client, state } = setup()

    const claim = await claimParticipantFromGroupInvite({ token: 'token-1', participantId: 'p-juan', userId: 'user-juan' }, client, NOW)

    expect(claim.participant).toMatchObject({ id: 'p-juan', userId: 'user-juan', guestClaimId: null })
    expect(claim.asado.id).toBe('asado-1')
    expect(state.participants[0]).toMatchObject({ userId: 'user-juan', guestClaimId: null, guestClaimedAt: null })
  })

  it('rejects a user already linked to another participant of the asado and returns the asado id', async () => {
    const { client, state } = setup({
      participants: [
        { id: 'p-juan', nombre: 'Juan', userId: 'user-juan' },
        { id: 'p-ana', nombre: 'Ana' },
      ],
    })

    const error = await expectInviteError(
      claimParticipantFromGroupInvite({ token: 'token-1', participantId: 'p-ana', userId: 'user-juan' }, client, NOW),
      'ALREADY_LINKED',
      409,
    )

    expect(error.asadoId).toBe('asado-1')
    expect(state.participants[1]).toMatchObject({ userId: null, guestClaimId: null })
  })

  it('cannot take a participant a guest already took', async () => {
    const { client, state } = setup()
    await claimParticipantFromGroupInvite({ token: 'token-1', participantId: 'p-juan' }, client, NOW)

    await expectInviteError(
      claimParticipantFromGroupInvite({ token: 'token-1', participantId: 'p-juan', userId: 'user-x' }, client, NOW),
      'TAKEN',
      409,
    )
    expect(state.participants[0].userId).toBeNull()
  })
})

describe('claimParticipantFromGroupInvite: same user racing for two participants', () => {
  it('reports ALREADY_LINKED with the asado id so the page can redirect', async () => {
    const { client, state } = setup()

    const results = await Promise.allSettled([
      claimParticipantFromGroupInvite({ token: 'token-1', participantId: 'p-juan', userId: 'user-x' }, client, NOW),
      claimParticipantFromGroupInvite({ token: 'token-1', participantId: 'p-ana', userId: 'user-x' }, client, NOW),
    ])

    const rejected = results.filter((result): result is PromiseRejectedResult => result.status === 'rejected')
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
    expect(rejected).toHaveLength(1)
    expect(rejected[0].reason).toMatchObject({ code: 'ALREADY_LINKED', asadoId: 'asado-1' })
    expect(state.participants.filter((participant) => participant.userId === 'user-x')).toHaveLength(1)
  })
})
