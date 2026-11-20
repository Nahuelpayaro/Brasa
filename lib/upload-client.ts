'use client'

import { getErrorMessage } from '@/lib/utils'

export const MAX_UPLOAD_FILES = 8

const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10 MB
const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'image/heif']

export type UploadedAsadoPhoto = {
  id: string
  asadoId: string
  uploadedByUserId: string | null
  uploadedByParticipantId: string | null
  publicId: string
  assetId: string | null
  secureUrl: string
  resourceType: string
  format: string | null
  width: number | null
  height: number | null
  bytes: number | null
  originalFilename: string | null
  sortOrder: number
  createdAt: string
  updatedAt: string
}

const MIME_FROM_EXT: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  heic: 'image/heic',
  heif: 'image/heif',
}

function effectiveMime(file: File): string {
  const raw = file.type?.trim()
  if (raw && ALLOWED_TYPES.includes(raw)) return raw
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  return MIME_FROM_EXT[ext] ?? ''
}

function assertFileOk(file: File): string {
  const mime = effectiveMime(file)
  if (!mime || !ALLOWED_TYPES.includes(mime)) {
    throw new Error(
      `Tipo de archivo no permitido: ${file.type || '(vacío)'} — usá JPG, PNG, WebP, GIF o HEIC.`
    )
  }
  if (file.size === 0) {
    throw new Error(`El archivo ${file.name} está vacío`)
  }
  if (file.size > MAX_FILE_SIZE) {
    throw new Error(`El archivo ${file.name} supera el límite de 10 MB`)
  }
  return mime
}

export async function uploadPhotos(files: File[]): Promise<string[]> {
  if (files.length === 0) return []

  if (files.length > MAX_UPLOAD_FILES) {
    throw new Error(`Podés subir hasta ${MAX_UPLOAD_FILES} fotos por vez`)
  }

  try {
    files.forEach((file) => {
      assertFileOk(file)
    })

    throw new Error('El upload genérico de fotos fue retirado. Usá uploadAsadoPhotoUrls(asadoId, files).')
  } catch (error) {
    throw new Error(getErrorMessage(error, 'No pudimos subir las fotos'))
  }
}

type SignedUploadResponse = {
  signedUpload: {
    cloudName: string
    apiKey: string
    timestamp: number
    folder: string
    allowedFormats: string
    signature: string
    uploadUrl: string
  }
  registerUrl: string
}

type CloudinaryUploadResponse = {
  public_id: string
  asset_id?: string
  secure_url: string
  resource_type: string
  format?: string
  width?: number
  height?: number
  bytes?: number
  original_filename?: string
}

async function requestSignedCloudinaryUpload(asadoId: string): Promise<SignedUploadResponse> {
  const response = await fetch(`/api/asados/${asadoId}/photos/sign-upload`, {
    method: 'POST',
  })

  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as { error?: string } | null
    throw new Error(data?.error ?? 'No pudimos preparar la subida de fotos')
  }

  return response.json() as Promise<SignedUploadResponse>
}

async function uploadOneToCloudinary(file: File, asadoId: string): Promise<CloudinaryUploadResponse> {
  const mime = assertFileOk(file)
  const { signedUpload } = await requestSignedCloudinaryUpload(asadoId)

  const formData = new FormData()
  formData.append('file', file)
  formData.append('api_key', signedUpload.apiKey)
  formData.append('timestamp', String(signedUpload.timestamp))
  formData.append('folder', signedUpload.folder)
  formData.append('allowed_formats', signedUpload.allowedFormats)
  formData.append('signature', signedUpload.signature)

  const response = await fetch(signedUpload.uploadUrl, {
    method: 'POST',
    body: formData,
  })

  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as { error?: { message?: string } } | null
    throw new Error(data?.error?.message ?? 'Cloudinary rechazó la subida')
  }

  return response.json() as Promise<CloudinaryUploadResponse>
}

async function registerUploadedPhoto(asadoId: string, upload: CloudinaryUploadResponse): Promise<UploadedAsadoPhoto> {
  const response = await fetch(`/api/asados/${asadoId}/photos`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      publicId: upload.public_id,
      assetId: upload.asset_id ?? null,
      secureUrl: upload.secure_url,
      resourceType: upload.resource_type,
      format: upload.format ?? null,
      width: upload.width ?? null,
      height: upload.height ?? null,
      bytes: upload.bytes ?? null,
      originalFilename: upload.original_filename ?? null,
    }),
  })

  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as { error?: string } | null
    throw new Error(data?.error ?? 'No pudimos registrar la foto en Brasa')
  }

  const data = (await response.json()) as { photo: UploadedAsadoPhoto }
  return data.photo
}

export async function uploadAsadoPhotos(asadoId: string, files: File[]): Promise<UploadedAsadoPhoto[]> {
  if (files.length === 0) return []

  if (files.length > MAX_UPLOAD_FILES) {
    throw new Error(`Podés subir hasta ${MAX_UPLOAD_FILES} fotos por vez`)
  }

  try {
    const uploaded = await Promise.all(files.map((file) => uploadOneToCloudinary(file, asadoId)))
    return await Promise.all(uploaded.map((upload) => registerUploadedPhoto(asadoId, upload)))
  } catch (error) {
    throw new Error(getErrorMessage(error, 'No pudimos subir las fotos del asado'))
  }
}

export async function uploadAsadoPhotoUrls(asadoId: string, files: File[]): Promise<string[]> {
  const photos = await uploadAsadoPhotos(asadoId, files)
  return photos.map((photo) => photo.secureUrl)
}
