import { createHash } from 'node:crypto'

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { createCloudinaryUploadPreset, isTrustedAsadoPhoto } from '@/lib/cloudinary'

const ASADO_ID = '3c4e2282-cb44-4e73-a534-00e7e9f0a377'
const OTHER_ASADO_ID = '9b1d4b4e-5f1a-4f0e-9c55-7d1c1a2f0b11'
const CLOUD = 'brasa-cloud'
const SECRET = 'test-secret'

beforeEach(() => {
  vi.stubEnv('CLOUDINARY_CLOUD_NAME', CLOUD)
  vi.stubEnv('CLOUDINARY_API_KEY', 'test-key')
  vi.stubEnv('CLOUDINARY_API_SECRET', SECRET)
})

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('createCloudinaryUploadPreset', () => {
  it('signs an image-only upload restricted to the asado folder and allowed formats', () => {
    const preset = createCloudinaryUploadPreset(ASADO_ID)

    expect(preset.uploadUrl).toBe(`https://api.cloudinary.com/v1_1/${CLOUD}/image/upload`)
    expect(preset.folder).toBe(`brasa/asados/${ASADO_ID}`)
    expect(preset.allowedFormats.split(',')).toEqual(
      expect.arrayContaining(['jpg', 'png', 'webp', 'heic']),
    )
    expect(preset.allowedFormats).not.toContain('svg')

    const canonical = `allowed_formats=${preset.allowedFormats}&folder=${preset.folder}&timestamp=${preset.timestamp}${SECRET}`
    expect(preset.signature).toBe(createHash('sha1').update(canonical).digest('hex'))
  })
})

describe('isTrustedAsadoPhoto', () => {
  const publicId = `brasa/asados/${ASADO_ID}/abc123`
  const secureUrl = `https://res.cloudinary.com/${CLOUD}/image/upload/v1732100000/${publicId}.jpg`

  it('accepts a Cloudinary image of this cloud inside the asado folder', () => {
    expect(isTrustedAsadoPhoto({ asadoId: ASADO_ID, publicId, secureUrl })).toBe(true)
  })

  it.each([
    ['another host', `https://evil.example.com/${CLOUD}/image/upload/v1/${publicId}.jpg`],
    ['plain http', secureUrl.replace('https://', 'http://')],
    ['another cloud', secureUrl.replace(`/${CLOUD}/`, '/other-cloud/')],
    ['a non-image resource', secureUrl.replace('/image/upload/', '/raw/upload/')],
    ['a javascript: URL', 'javascript:alert(1)'],
    ['a data: URL', 'data:image/png;base64,AAAA'],
    ['a URL for another public id', secureUrl.replace('abc123', 'zzz999')],
    ['a malformed percent sequence', secureUrl.replace('abc123', 'abc%E0%A4%A')],
  ])('rejects %s', (_label, url) => {
    expect(isTrustedAsadoPhoto({ asadoId: ASADO_ID, publicId, secureUrl: url })).toBe(false)
  })

  it('rejects a public id outside the asado folder', () => {
    const foreignId = `brasa/asados/${OTHER_ASADO_ID}/abc123`
    const foreignUrl = `https://res.cloudinary.com/${CLOUD}/image/upload/v1/${foreignId}.jpg`
    expect(isTrustedAsadoPhoto({ asadoId: ASADO_ID, publicId: foreignId, secureUrl: foreignUrl })).toBe(false)
  })

  it('rejects a public id that escapes the folder with ..', () => {
    const sneaky = `brasa/asados/${ASADO_ID}/../${OTHER_ASADO_ID}/abc123`
    const sneakyUrl = `https://res.cloudinary.com/${CLOUD}/image/upload/v1/${sneaky}.jpg`
    expect(isTrustedAsadoPhoto({ asadoId: ASADO_ID, publicId: sneaky, secureUrl: sneakyUrl })).toBe(false)
  })
})
