'use client'

import { supabase } from '@/lib/supabase'
import { getErrorMessage } from '@/lib/utils'

export const MAX_UPLOAD_FILES = 8

const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10 MB
const STORAGE_BUCKET = 'fotos'

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'image/heif']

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

async function uploadOne(file: File): Promise<string> {
  const mime = assertFileOk(file)

  const folder = new Date().toISOString().slice(0, 10)
  const ext = file.name.split('.').pop()?.toLowerCase() ?? 'jpg'
  const safeBaseName =
    file.name
      .replace(/\.[^.]+$/, '')
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/-{2,}/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40) || 'foto'
  const path = `${folder}/${Date.now()}-${safeBaseName}-${crypto.randomUUID()}.${ext}`

  const { error } = await supabase.storage.from(STORAGE_BUCKET).upload(path, file, {
    contentType: mime,
    upsert: false,
  })

  if (error) {
    throw new Error(error.message)
  }

  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path)
  return data.publicUrl
}

export async function uploadPhotos(files: File[]): Promise<string[]> {
  if (files.length === 0) return []

  if (files.length > MAX_UPLOAD_FILES) {
    throw new Error(`Podés subir hasta ${MAX_UPLOAD_FILES} fotos por vez`)
  }

  try {
    return await Promise.all(files.map((file) => uploadOne(file)))
  } catch (error) {
    throw new Error(getErrorMessage(error, 'No pudimos subir las fotos'))
  }
}
