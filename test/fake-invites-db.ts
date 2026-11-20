/**
 * Minimal in-memory stand-in for the Prisma models used by the invite and guest-link code.
 * It understands only the `where` shapes those modules send: equality, null, `{ gt }` and `OR`.
 */

export type FakeInvite = {
  id: string
  asadoId: string
  token: string
  type: 'GROUP' | 'PERSONAL'
  targetParticipantId: string | null
  createdByUserId: string | null
  maxUses: number | null
  usedCount: number
  expiresAt: Date | null
  lastUsedAt: Date | null
  revokedAt: Date | null
  createdAt: Date
  updatedAt: Date
}

export type FakeParticipant = {
  id: string
  asadoId: string
  userId: string | null
  nombre: string
  guestClaimId: string | null
  guestClaimedAt: Date | null
  createdAt: Date
}

export type FakeAsado = {
  id: string
  numero: number
  lugar: string
  fecha: Date
  notas: string | null
  ownerUserId: string | null
}

type Where = Record<string, unknown>

function matches(row: Record<string, unknown>, where: Where): boolean {
  return Object.entries(where).every(([key, condition]) => {
    if (key === 'OR') {
      return (condition as Where[]).some((branch) => matches(row, branch))
    }

    const value = row[key]

    if (condition !== null && typeof condition === 'object' && !(condition instanceof Date)) {
      const { gt } = condition as { gt?: Date }
      if (gt !== undefined) {
        return value instanceof Date && value.getTime() > gt.getTime()
      }
      throw new Error(`fake db: unsupported condition on ${key}`)
    }

    if (condition instanceof Date) {
      return value instanceof Date && value.getTime() === condition.getTime()
    }

    return value === condition
  })
}

function applyData<T extends Record<string, unknown>>(row: T, data: Record<string, unknown>) {
  for (const [key, value] of Object.entries(data)) {
    if (value !== null && typeof value === 'object' && 'increment' in value) {
      ;(row as Record<string, unknown>)[key] = (row[key] as number) + (value as { increment: number }).increment
    } else {
      ;(row as Record<string, unknown>)[key] = value
    }
  }
}

function pick<T extends Record<string, unknown>>(row: T, select?: Record<string, boolean>) {
  if (!select) return { ...row }
  return Object.fromEntries(Object.keys(select).filter((key) => select[key]).map((key) => [key, row[key]]))
}

let sequence = 0
const nextId = (prefix: string) => `${prefix}-${++sequence}`

/** Yield to the event loop so concurrent callers interleave like real async I/O. */
const tick = () => new Promise<void>((resolve) => setTimeout(resolve, 0))

export function createFakeInvitesDb(seed: { asados: FakeAsado[]; participants: FakeParticipant[]; invites: FakeInvite[] }) {
  const state = {
    asados: seed.asados.map((row) => ({ ...row })),
    participants: seed.participants.map((row) => ({ ...row })),
    invites: seed.invites.map((row) => ({ ...row })),
  }

  const asadoParticipant = {
    async findUnique(args: { where: { id: string }; select?: Record<string, boolean> }) {
      await tick()
      const row = state.participants.find((participant) => participant.id === args.where.id)
      return row ? pick(row, args.select) : null
    },
    async findFirst(args: { where: Where; select?: Record<string, boolean> }) {
      await tick()
      const row = state.participants.find((participant) => matches(participant, args.where))
      return row ? pick(row, args.select) : null
    },
    async updateMany(args: { where: Where; data: Record<string, unknown> }) {
      await tick()
      const rows = state.participants.filter((participant) => matches(participant, args.where))
      for (const row of rows) {
        const nextUserId = 'userId' in args.data ? args.data.userId : row.userId
        if (
          nextUserId !== null &&
          state.participants.some((other) => other !== row && other.asadoId === row.asadoId && other.userId === nextUserId)
        ) {
          throw Object.assign(new Error('Unique constraint failed'), { code: 'P2002' })
        }
        applyData(row, args.data)
      }
      return { count: rows.length }
    },
  }

  const asadoInvite = {
    async findUnique(args: { where: { token: string }; include?: { asado?: unknown } }) {
      await tick()
      const row = state.invites.find((invite) => invite.token === args.where.token)
      if (!row) return null
      if (!args.include?.asado) return { ...row }
      const asado = state.asados.find((candidate) => candidate.id === row.asadoId)
      const participants = state.participants.filter((participant) => participant.asadoId === row.asadoId)
      return { ...row, asado: { ...asado, participants: participants.map((participant) => ({ ...participant })) } }
    },
    async findFirst(args: { where: Where }) {
      await tick()
      const rows = state.invites
        .filter((invite) => matches(invite, args.where))
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      return rows[0] ? { ...rows[0] } : null
    },
    async create(args: { data: Partial<FakeInvite> & { asadoId: string; token: string } }) {
      await tick()
      const now = new Date()
      const row: FakeInvite = {
        id: nextId('invite'),
        type: 'GROUP',
        targetParticipantId: null,
        createdByUserId: null,
        maxUses: null,
        usedCount: 0,
        expiresAt: null,
        lastUsedAt: null,
        revokedAt: null,
        createdAt: now,
        updatedAt: now,
        ...args.data,
      }
      state.invites.push(row)
      return { ...row }
    },
    async update(args: { where: { id: string }; data: Record<string, unknown>; select?: Record<string, boolean> }) {
      await tick()
      const row = state.invites.find((invite) => invite.id === args.where.id)
      if (!row) throw new Error('fake db: invite not found')
      applyData(row, args.data)
      return pick(row, args.select)
    },
    async updateMany(args: { where: Where; data: Record<string, unknown> }) {
      await tick()
      const rows = state.invites.filter((invite) => matches(invite, args.where))
      rows.forEach((row) => applyData(row, args.data))
      return { count: rows.length }
    },
  }

  type FakeDb = {
    asadoParticipant: typeof asadoParticipant
    asadoInvite: typeof asadoInvite
    asado: Record<string, never>
    $transaction: <T>(callback: (tx: FakeDb) => Promise<T>) => Promise<T>
  }

  const db: FakeDb = {
    asadoParticipant,
    asadoInvite,
    asado: {},
    async $transaction(callback) {
      return callback(db)
    },
  }

  return { db, state }
}

export function makeAsado(overrides: Partial<FakeAsado> = {}): FakeAsado {
  return {
    id: 'asado-1',
    numero: 1,
    lugar: 'Casa de Juan',
    fecha: new Date('2026-11-28T00:00:00.000Z'),
    notas: null,
    ownerUserId: 'owner-user',
    ...overrides,
  }
}

export function makeParticipant(overrides: Partial<FakeParticipant> & { id: string }): FakeParticipant {
  return {
    asadoId: 'asado-1',
    userId: null,
    nombre: 'Invitado',
    guestClaimId: null,
    guestClaimedAt: null,
    createdAt: new Date('2026-11-20T00:00:00.000Z'),
    ...overrides,
  }
}

export function makeInvite(overrides: Partial<FakeInvite> = {}): FakeInvite {
  return {
    id: 'invite-1',
    asadoId: 'asado-1',
    token: 'token-1',
    type: 'GROUP',
    targetParticipantId: null,
    createdByUserId: 'owner-user',
    maxUses: null,
    usedCount: 0,
    expiresAt: new Date('2026-12-20T00:00:00.000Z'),
    lastUsedAt: null,
    revokedAt: null,
    createdAt: new Date('2026-11-20T00:00:00.000Z'),
    updatedAt: new Date('2026-11-20T00:00:00.000Z'),
    ...overrides,
  }
}
