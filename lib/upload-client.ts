import { getErrorMessage } from '@/lib/utils'

export const MAX_UPLOAD_FILES = 8

export async function uploadPhotos(files: File[]): Promise<string[]> {
  if (files.length === 0) return []

  if (files.length > MAX_UPLOAD_FILES) {
    throw new Error(`Podés subir hasta ${MAX_UPLOAD_FILES} fotos por vez`)
  }

  const formData = new FormData()
  files.forEach((file) => {
    formData.append('files', file)
  })

  const response = await fetch('/api/upload', {
    method: 'POST',
    body: formData,
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}))
    const message =
      typeof errorData.error === 'string' && errorData.error.trim().length > 0
        ? errorData.error
        : 'No pudimos subir las fotos'
    throw new Error(message)
  }

  const data: unknown = await response.json().catch((error) => {
    throw new Error(getErrorMessage(error, 'La respuesta del upload vino vacía'))
  })

  if (!data || typeof data !== 'object' || !('urls' in data) || !Array.isArray(data.urls)) {
    throw new Error('La respuesta del upload no tiene el formato esperado')
  }

  return data.urls.filter((url): url is string => typeof url === 'string')
}
