import { describe, expect, it, vi } from 'vitest'

import { getLugaresAsados, getNombresAsistentes } from '@/lib/asados-repository'
import { getContactos } from '@/lib/contactos-repository'
import { getDivisiones } from '@/lib/divisiones-repository'

vi.mock('@/lib/prisma', () => ({ prisma: {} }))

const USER_ID = 'user-owner'
const visibleToUser = {
  OR: [
    { ownerUserId: USER_ID },
    { participants: { some: { userId: USER_ID } } },
  ],
}

function fakeDb() {
  const findMany = vi.fn().mockResolvedValue([])
  return {
    findMany,
    db: {
      asado: { findMany },
      asadoParticipant: { findMany },
      contacto: { findMany },
      division: { findMany },
    },
  }
}

type AnyDb = Parameters<typeof getContactos>[2]

describe('repository reads are scoped to the caller', () => {
  it('limits attendee names to asados the user owns or joined', async () => {
    const { db, findMany } = fakeDb()
    await getNombresAsistentes(USER_ID, undefined, db as unknown as Parameters<typeof getNombresAsistentes>[2])
    expect(findMany.mock.calls[0][0].where).toEqual({ asado: visibleToUser })
  })

  it('limits places to asados the user owns or joined', async () => {
    const { db, findMany } = fakeDb()
    await getLugaresAsados(USER_ID, undefined, db as unknown as Parameters<typeof getLugaresAsados>[2])
    expect(findMany.mock.calls[0][0].where).toEqual(visibleToUser)
  })

  it('limits contactos to the ones the user created', async () => {
    const { db, findMany } = fakeDb()
    await getContactos(USER_ID, undefined, db as unknown as AnyDb)
    expect(findMany.mock.calls[0][0].where).toEqual({ createdByUserId: USER_ID })
  })

  it('limits divisiones to the ones the user created', async () => {
    const { db, findMany } = fakeDb()
    await getDivisiones(USER_ID, undefined, db as unknown as Parameters<typeof getDivisiones>[2])
    expect(findMany.mock.calls[0][0].where).toEqual({ createdByUserId: USER_ID })
  })
})
