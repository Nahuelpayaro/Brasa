import 'server-only'

import { v2 as cloudinary } from 'cloudinary'

/** Raster formats the client already accepts; SVG stays out because it can carry scripts. */
export const ALLOWED_PHOTO_FORMATS = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'heic', 'heif'] as const

export type CloudinaryUploadPreset = {
  cloudName: string
  apiKey: string
  timestamp: number
  folder: string
  allowedFormats: string
  signature: string
  uploadUrl: string
}

function getCloudinaryEnv() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME
  const apiKey = process.env.CLOUDINARY_API_KEY
  const apiSecret = process.env.CLOUDINARY_API_SECRET

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error('Faltan variables de Cloudinary para uploads firmados')
  }

  return {
    cloudName,
    apiKey,
    apiSecret,
  }
}

export function buildAsadoPhotoFolder(asadoId: string) {
  return `brasa/asados/${asadoId}`
}

/**
 * Signs an image-only upload into the asado folder. Every signed parameter
 * (folder, allowed_formats, timestamp) must be sent unchanged by the client,
 * otherwise Cloudinary rejects the upload. The upload API has no per-request
 * size limit, so the 10 MB cap stays in the client.
 */
export function createCloudinaryUploadPreset(asadoId: string): CloudinaryUploadPreset {
  const { cloudName, apiKey, apiSecret } = getCloudinaryEnv()
  const timestamp = Math.floor(Date.now() / 1000)
  const folder = buildAsadoPhotoFolder(asadoId)
  const allowedFormats = ALLOWED_PHOTO_FORMATS.join(',')
  const signature = cloudinary.utils.api_sign_request(
    {
      allowed_formats: allowedFormats,
      folder,
      timestamp,
    },
    apiSecret,
  )

  return {
    cloudName,
    apiKey,
    timestamp,
    folder,
    allowedFormats,
    signature,
    uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
  }
}

/**
 * True only for an image delivered by this account's Cloudinary cloud whose
 * public id lives inside the asado folder and matches the delivery URL.
 */
export function isTrustedAsadoPhoto(input: { asadoId: string; publicId: string; secureUrl: string }) {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME
  if (!cloudName) return false

  const folderPrefix = `${buildAsadoPhotoFolder(input.asadoId)}/`
  const relativeId = input.publicId.slice(folderPrefix.length)
  if (
    !input.publicId.startsWith(folderPrefix) ||
    relativeId.length === 0 ||
    relativeId.split('/').some((segment) => segment === '' || segment === '.' || segment === '..')
  ) {
    return false
  }

  let url: URL
  try {
    url = new URL(input.secureUrl)
  } catch {
    return false
  }

  if (url.protocol !== 'https:' || url.hostname !== 'res.cloudinary.com' || url.username || url.password) {
    return false
  }

  const uploadPrefix = `/${cloudName}/image/upload/`
  if (!url.pathname.startsWith(uploadPrefix)) return false

  let delivered: string
  try {
    delivered = decodeURIComponent(url.pathname.slice(uploadPrefix.length)).replace(/^v\d+\//, '')
  } catch {
    return false
  }

  return delivered === input.publicId || delivered.startsWith(`${input.publicId}.`)
}
