import { beforeEach, describe, expect, it, vi } from 'vitest'

import * as contactosRoute from '@/app/api/contactos/route'
import * as aliasRoute from '@/app/api/contactos/alias/route'
import * as divisionesRoute from '@/app/api/divisiones/route'
import { accessFor, ASADO_ID, divisionPayload, jsonRequest, userFor, type Actor } from './actors'

const mocks = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  getAsadoAccessContext: vi.fn(),
  getContactos: vi.fn(),
  getNombresContactoYAsistentes: vi.fn(),
  saveAliasContacto: vi.fn(),
  getDivisiones: vi.fn(),
  saveDivision: vi.fn(),
  updateDivision: vi.fn(),
  deleteDivision: vi.fn(),
}))

vi.mock('@/lib/auth/server', () => ({ getCurrentUser: mocks.getCurrentUser }))
vi.mock('@/lib/asado-access', () => ({ getAsadoAccessContext: mocks.getAsadoAccessContext }))
vi.mock('@/lib/contactos-repository', () => ({
  getContactos: mocks.getContactos,
  getNombresContactoYAsistentes: mocks.getNombresContactoYAsistentes,
  saveAliasContacto: mocks.saveAliasContacto,
}))
vi.mock('@/lib/divisiones-repository', () => ({
  getDivisiones: mocks.getDivisiones,
  saveDivision: mocks.saveDivision,
  updateDivision: mocks.updateDivision,
  deleteDivision: mocks.deleteDivision,
}))


function actAs(actor: Actor) {
  mocks.getCurrentUser.mockResolvedValue(userFor(actor))
  mocks.getAsadoAccessContext.mockResolvedValue(accessFor(actor))
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.getContactos.mockResolvedValue([])
  mocks.getNombresContactoYAsistentes.mockResolvedValue([])
  mocks.getDivisiones.mockResolvedValue([])
})

describe('GET /api/contactos', () => {
  it('rejects anonymous callers with 401 and reads nothing', async () => {
    actAs('anonymous')
    expect((await contactosRoute.GET()).status).toBe(401)
    expect(mocks.getContactos).not.toHaveBeenCalled()
  })

  it.each([
    ['owner', 'user-owner'],
    ['stranger', 'user-stranger'],
  ] as const)('returns only the contacts of the %s', async (actor, userId) => {
    actAs(actor)
    expect((await contactosRoute.GET()).status).toBe(200)
    expect(mocks.getContactos).toHaveBeenCalledWith(userId)
  })
})

describe('GET /api/contactos/alias', () => {
  it('rejects anonymous callers with 401 and reads nothing', async () => {
    actAs('anonymous')
    expect((await aliasRoute.GET()).status).toBe(401)
    expect(mocks.getNombresContactoYAsistentes).not.toHaveBeenCalled()
  })

  it('scopes names to the logged-in user', async () => {
    actAs('stranger')
    expect((await aliasRoute.GET()).status).toBe(200)
    expect(mocks.getNombresContactoYAsistentes).toHaveBeenCalledWith('user-stranger')
  })
})

describe('GET /api/divisiones', () => {
  it('rejects anonymous callers with 401 and reads nothing', async () => {
    actAs('anonymous')
    expect((await divisionesRoute.GET()).status).toBe(401)
    expect(mocks.getDivisiones).not.toHaveBeenCalled()
  })

  it.each([
    ['owner', 'user-owner'],
    ['stranger', 'user-stranger'],
  ] as const)('returns only the divisions of the %s', async (actor, userId) => {
    actAs(actor)
    expect((await divisionesRoute.GET()).status).toBe(200)
    expect(mocks.getDivisiones).toHaveBeenCalledWith(userId)
  })
})

describe('POST /api/divisiones', () => {
  const post = (body: unknown) => divisionesRoute.POST(jsonRequest('/api/divisiones', 'POST', body))

  it('rejects anonymous callers with 401', async () => {
    actAs('anonymous')
    expect((await post(divisionPayload)).status).toBe(401)
    expect(mocks.saveDivision).not.toHaveBeenCalled()
  })

  it('rejects linking a division to an asado the user cannot access', async () => {
    actAs('stranger')
    const res = await post({ ...divisionPayload, asadoId: ASADO_ID })
    expect(res.status).toBe(403)
    expect(mocks.saveDivision).not.toHaveBeenCalled()
  })

  it('lets a linked participant link a division to the asado', async () => {
    actAs('participant')
    expect((await post({ ...divisionPayload, asadoId: ASADO_ID })).status).toBe(200)
    expect(mocks.saveDivision).toHaveBeenCalledTimes(1)
  })

  it('lets the owner link a division to their asado', async () => {
    actAs('owner')
    expect((await post({ ...divisionPayload, asadoId: ASADO_ID })).status).toBe(200)
    expect(mocks.saveDivision).toHaveBeenCalledTimes(1)
  })

  it('lets any logged-in user save a division without an asado', async () => {
    actAs('stranger')
    expect((await post(divisionPayload)).status).toBe(200)
    expect(mocks.getAsadoAccessContext).not.toHaveBeenCalled()
    expect(mocks.saveDivision).toHaveBeenCalledWith(divisionPayload, 'user-stranger')
  })
})

describe('PUT /api/divisiones', () => {
  const put = (body: unknown) => divisionesRoute.PUT(jsonRequest('/api/divisiones?id=division-1', 'PUT', body))

  it('rejects anonymous callers with 401', async () => {
    actAs('anonymous')
    expect((await put(divisionPayload)).status).toBe(401)
    expect(mocks.updateDivision).not.toHaveBeenCalled()
  })

  it('rejects an asadoId the user cannot access', async () => {
    actAs('stranger')
    expect((await put({ ...divisionPayload, asadoId: ASADO_ID })).status).toBe(403)
    expect(mocks.updateDivision).not.toHaveBeenCalled()
  })

  it('keeps the repository error message for the caller', async () => {
    actAs('owner')
    mocks.updateDivision.mockRejectedValueOnce(new Error('División no encontrada'))
    const res = await put(divisionPayload)
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'División no encontrada' })
  })

  it('updates the caller own division', async () => {
    actAs('owner')
    expect((await put(divisionPayload)).status).toBe(200)
    expect(mocks.updateDivision).toHaveBeenCalledWith('division-1', divisionPayload, 'user-owner')
  })
})
