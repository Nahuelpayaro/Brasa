import 'server-only'

import { createHash } from 'node:crypto'

export type CloudinaryUploadPreset = {
  cloudName: string
  apiKey: string
  timestamp: number
  folder: string
  signature: string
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

export function createCloudinaryUploadPreset(asadoId: string): CloudinaryUploadPreset {
  const { cloudName, apiKey, apiSecret } = getCloudinaryEnv()
  const timestamp = Math.floor(Date.now() / 1000)
  const folder = buildAsadoPhotoFolder(asadoId)
  const signatureBase = `folder=${folder}&timestamp=${timestamp}${apiSecret}`
  const signature = createHash('sha1').update(signatureBase).digest('hex')

  return {
    cloudName,
    apiKey,
    timestamp,
    folder,
    signature,
  }
}
