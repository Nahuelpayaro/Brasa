import { beforeEach, describe, expect, it, vi } from 'vitest'

import * as asadosRoute from '@/app/api/asados/route'
import * as asadoByIdRoute from '@/app/api/asados/[id]/route'
import * as accessRoute from '@/app/api/asados/[id]/access/route'
import * as membersRoute from '@/app/api/asados/members/route'
import { accessFor, ASADO_ID, asadoPayload, jsonRequest, routeParams, userFor, type Actor } from './actors'

const mocks = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  getAsadoAccessContext: vi.fn(),
  updateAsado: vi.fn(),
  deleteAsado: vi.fn(),
  getAsadoDetailById: vi.fn(),
  getNombresAsistentes: vi.fn(),
  getLugaresAsados: vi.fn(),
  getNextNumero: vi.fn(),
}))

vi.mock('@/lib/auth/server', () => ({ getCurrentUser: mocks.getCurrentUser }))
vi.mock('@/lib/asado-access', () => ({ getAsadoAccessContext: mocks.getAsadoAccessContext }))
vi.mock('@/lib/asados-repository', () => ({
  getAsados: vi.fn(),
  saveAsado: vi.fn(),
  updateAsado: mocks.updateAsado,
  deleteAsado: mocks.deleteAsado,
  getAsadoDetailById: mocks.getAsadoDetailById,
  getNombresAsistentes: mocks.getNombresAsistentes,
  getLugaresAsados: mocks.getLugaresAsados,
  getNextNumero: mocks.getNextNumero,
}))


function actAs(actor: Actor | 'guest') {
  mocks.getCurrentUser.mockResolvedValue(actor === 'guest' ? null : userFor(actor))
  mocks.getAsadoAccessContext.mockResolvedValue(accessFor(actor))
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.getAsadoDetailById.mockResolvedValue({ id: ASADO_ID, lugar: 'Casa del dueño', participants: [] })
  mocks.getNombresAsistentes.mockResolvedValue(['Ana'])
  mocks.getLugaresAsados.mockResolvedValue(['Casa del dueño'])
})

describe('PUT /api/asados', () => {
  const put = () => asadosRoute.PUT(jsonRequest('/api/asados', 'PUT', asadoPayload))

  it('rejects anonymous callers with 401 and writes nothing', async () => {
    actAs('anonymous')
    const res = await put()
    expect(res.status).toBe(401)
    expect(mocks.updateAsado).not.toHaveBeenCalled()
  })

  it('rejects a logged-in user who does not own the asado with 403 and writes nothing', async () => {
    actAs('stranger')
    const res = await put()
    expect(res.status).toBe(403)
    expect(mocks.updateAsado).not.toHaveBeenCalled()
  })

  it('keeps the update error message for the owner', async () => {
    actAs('owner')
    mocks.updateAsado.mockRejectedValueOnce(new Error('El asado que intentás actualizar ya no existe'))
    const res = await put()
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'El asado que intentás actualizar ya no existe' })
  })

  it('reports invalid payloads with status 400 and the validation message', async () => {
    actAs('owner')
    const res = await asadosRoute.PUT(jsonRequest('/api/asados', 'PUT', { ...asadoPayload, lugar: 'X' }))
    expect(res.status).toBe(400)
    expect((await res.json()).error).toContain('lugar')
    expect(mocks.updateAsado).not.toHaveBeenCalled()
  })

  it('lets the owner update the asado', async () => {
    actAs('owner')
    const res = await put()
    expect(res.status).toBe(200)
    expect(mocks.updateAsado).toHaveBeenCalledTimes(1)
  })
})

describe('DELETE /api/asados/[id]', () => {
  const del = () => asadoByIdRoute.DELETE(jsonRequest(`/api/asados/${ASADO_ID}`, 'DELETE'), routeParams(ASADO_ID))

  it('rejects anonymous callers with 401 and deletes nothing', async () => {
    actAs('anonymous')
    expect((await del()).status).toBe(401)
    expect(mocks.deleteAsado).not.toHaveBeenCalled()
  })

  it('rejects a logged-in user who does not own the asado with 403 and deletes nothing', async () => {
    actAs('stranger')
    expect((await del()).status).toBe(403)
    expect(mocks.deleteAsado).not.toHaveBeenCalled()
  })

  it('lets the owner delete the asado', async () => {
    actAs('owner')
    expect((await del()).status).toBe(200)
    expect(mocks.deleteAsado).toHaveBeenCalledWith(ASADO_ID)
  })
})

describe('GET /api/asados/[id]', () => {
  const get = () => asadoByIdRoute.GET(jsonRequest(`/api/asados/${ASADO_ID}`, 'GET'), routeParams(ASADO_ID))

  it('returns 401 to anonymous callers without a guest claim and no asado data', async () => {
    actAs('anonymous')
    const res = await get()
    expect(res.status).toBe(401)
    expect(await res.json()).not.toHaveProperty('lugar')
    expect(mocks.getAsadoDetailById).not.toHaveBeenCalled()
  })

  it('returns 403 to a logged-in user without access', async () => {
    actAs('stranger')
    const res = await get()
    expect(res.status).toBe(403)
    expect(mocks.getAsadoDetailById).not.toHaveBeenCalled()
  })

  it('returns the asado to the owner', async () => {
    actAs('owner')
    const res = await get()
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ id: ASADO_ID })
  })

  it('returns the asado to a guest with a valid claim', async () => {
    actAs('guest')
    expect((await get()).status).toBe(200)
  })
})

describe('linked participant (not owner)', () => {
  it('can read the asado', async () => {
    actAs('participant')
    const res = await asadoByIdRoute.GET(jsonRequest(`/api/asados/${ASADO_ID}`, 'GET'), routeParams(ASADO_ID))
    expect(res.status).toBe(200)
    expect(mocks.getAsadoDetailById).toHaveBeenCalledWith(ASADO_ID, 'user-member')
  })

  it('cannot update or delete it', async () => {
    actAs('participant')
    expect((await asadosRoute.PUT(jsonRequest('/api/asados', 'PUT', asadoPayload))).status).toBe(403)
    expect((await asadoByIdRoute.DELETE(jsonRequest(`/api/asados/${ASADO_ID}`, 'DELETE'), routeParams(ASADO_ID))).status).toBe(403)
    expect(mocks.updateAsado).not.toHaveBeenCalled()
    expect(mocks.deleteAsado).not.toHaveBeenCalled()
  })
})

describe('missing asado', () => {
  it('answers 404 when the access lookup does not find it', async () => {
    mocks.getCurrentUser.mockResolvedValue(userFor('owner'))
    mocks.getAsadoAccessContext.mockRejectedValue(new Error('Asado no encontrado en Prisma'))
    const res = await asadoByIdRoute.GET(jsonRequest(`/api/asados/${ASADO_ID}`, 'GET'), routeParams(ASADO_ID))
    expect(res.status).toBe(404)
    expect(mocks.getAsadoDetailById).not.toHaveBeenCalled()
  })
})

describe('GET /api/asados/[id]/access', () => {
  const get = () => accessRoute.GET(jsonRequest(`/api/asados/${ASADO_ID}/access`, 'GET'), routeParams(ASADO_ID))

  it.each(['anonymous', 'stranger'] as const)('returns only the role to %s callers without access', async (actor) => {
    actAs(actor)
    const res = await get()
    const body = await res.json()
    expect(res.status).toBe(200)
    expect(body.access).toMatchObject({ role: 'none', canView: false })
    expect(body.access).not.toHaveProperty('asado')
    expect(JSON.stringify(body)).not.toContain('Casa del dueño')
  })

  it('returns the asado summary to the owner', async () => {
    actAs('owner')
    const body = await (await get()).json()
    expect(body.access).toMatchObject({ role: 'owner', asado: { id: ASADO_ID } })
  })
})

describe('GET /api/asados/members (autocomplete)', () => {
  const get = (type: string) => membersRoute.GET(jsonRequest(`/api/asados/members?type=${type}`, 'GET'))

  it.each(['nombres', 'lugares', 'next-numero'])('rejects anonymous callers for type=%s', async (type) => {
    actAs('anonymous')
    expect((await get(type)).status).toBe(401)
    expect(mocks.getNombresAsistentes).not.toHaveBeenCalled()
    expect(mocks.getLugaresAsados).not.toHaveBeenCalled()
  })

  it.each([
    ['owner', 'user-owner'],
    ['stranger', 'user-stranger'],
  ] as const)('scopes names and places to the asados of the %s', async (actor, userId) => {
    actAs(actor)
    expect((await get('nombres')).status).toBe(200)
    expect((await get('lugares')).status).toBe(200)
    expect(mocks.getNombresAsistentes).toHaveBeenCalledWith(userId)
    expect(mocks.getLugaresAsados).toHaveBeenCalledWith(userId)
  })
})
