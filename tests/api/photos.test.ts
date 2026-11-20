import { beforeEach, describe, expect, it, vi } from 'vitest'

import * as photosRoute from '@/app/api/asados/[id]/photos/route'
import { ASADO_ID, jsonRequest, routeParams } from './actors'

const mocks = vi.hoisted(() => ({
  requireAsadoAccess: vi.fn(),
  requireAsadoPhotoUploadAccess: vi.fn(),
  registerAsadoPhoto: vi.fn(),
  listAsadoPhotos: vi.fn(),
}))

vi.mock('@/lib/asado-access', () => ({
  requireAsadoAccess: mocks.requireAsadoAccess,
  requireAsadoPhotoUploadAccess: mocks.requireAsadoPhotoUploadAccess,
}))
vi.mock('@/lib/asado-photos-repository', () => ({
  registerAsadoPhoto: mocks.registerAsadoPhoto,
  listAsadoPhotos: mocks.listAsadoPhotos,
}))

const CLOUD = 'brasa-cloud'
const publicId = `brasa/asados/${ASADO_ID}/abc123`
const secureUrl = `https://res.cloudinary.com/${CLOUD}/image/upload/v1/${publicId}.jpg`

beforeEach(() => {
  vi.clearAllMocks()
  vi.stubEnv('CLOUDINARY_CLOUD_NAME', CLOUD)
  mocks.requireAsadoPhotoUploadAccess.mockResolvedValue({
    context: { role: 'owner' },
    uploadedByUserId: 'user-owner',
    uploadedByParticipantId: null,
  })
  mocks.registerAsadoPhoto.mockResolvedValue({
    id: 'photo-1',
    asadoId: ASADO_ID,
    uploadedByUserId: 'user-owner',
    uploadedByParticipantId: null,
    cloudinaryPublicId: publicId,
    cloudinaryAssetId: null,
    secureUrl,
    resourceType: 'image',
    format: 'jpg',
    width: null,
    height: null,
    bytes: null,
    originalFilename: null,
    sortOrder: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  })
})

describe('POST /api/asados/[id]/photos', () => {
  const register = (body: unknown) =>
    photosRoute.POST(jsonRequest(`/api/asados/${ASADO_ID}/photos`, 'POST', body), routeParams(ASADO_ID))

  it('registers a Cloudinary image from this asado folder', async () => {
    expect((await register({ publicId, secureUrl, resourceType: 'image' })).status).toBe(200)
    expect(mocks.registerAsadoPhoto).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['a javascript: URL', { publicId, secureUrl: 'javascript:alert(1)' }],
    ['a foreign host', { publicId, secureUrl: `https://tracker.example.com/${publicId}.jpg` }],
    ['another asado folder', {
      publicId: 'brasa/asados/9b1d4b4e-5f1a-4f0e-9c55-7d1c1a2f0b11/abc123',
      secureUrl: `https://res.cloudinary.com/${CLOUD}/image/upload/v1/brasa/asados/9b1d4b4e-5f1a-4f0e-9c55-7d1c1a2f0b11/abc123.jpg`,
    }],
    ['a non-image resource type', { publicId, secureUrl, resourceType: 'raw' }],
  ])('rejects %s with 400 and stores nothing', async (_label, body) => {
    expect((await register(body)).status).toBe(400)
    expect(mocks.registerAsadoPhoto).not.toHaveBeenCalled()
  })
})
