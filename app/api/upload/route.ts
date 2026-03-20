import { supabase } from '@/lib/supabase'
import { getErrorMessage } from '@/lib/utils'
import { type NextRequest, NextResponse } from 'next/server'

const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10 MB
const MAX_FILES = 8
const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'image/heif']

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const files = formData.getAll('files').filter((file): file is File => file instanceof File)

    if (!files || files.length === 0) {
      return NextResponse.json({ error: 'No files provided' }, { status: 400 })
    }

    if (files.length > MAX_FILES) {
      return NextResponse.json(
        { error: `Podés subir hasta ${MAX_FILES} fotos por vez` },
        { status: 400 }
      )
    }

    for (const file of files) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        return NextResponse.json(
          { error: `Tipo de archivo no permitido: ${file.type}` },
          { status: 400 }
        )
      }

      if (file.size === 0) {
        return NextResponse.json(
          { error: `El archivo ${file.name} está vacío` },
          { status: 400 }
        )
      }

      if (file.size > MAX_FILE_SIZE) {
        return NextResponse.json(
          { error: `El archivo ${file.name} supera el límite de 10 MB` },
          { status: 400 }
        )
      }
    }

    const folder = new Date().toISOString().slice(0, 10)
    const uploadedUrls = await Promise.all(files.map(async (file) => {
      const ext = file.name.split('.').pop()?.toLowerCase() ?? 'jpg'
      const safeBaseName = file.name
        .replace(/\.[^.]+$/, '')
        .toLowerCase()
        .replace(/[^a-z0-9-_]+/g, '-')
        .replace(/-{2,}/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 40) || 'foto'
      const path = `${folder}/${Date.now()}-${safeBaseName}-${crypto.randomUUID()}.${ext}`

      const arrayBuffer = await file.arrayBuffer()
      const { error } = await supabase.storage
        .from('fotos')
        .upload(path, arrayBuffer, {
          contentType: file.type,
          upsert: false,
        })

      if (error) {
        throw new Error(error.message)
      }

      const { data } = supabase.storage.from('fotos').getPublicUrl(path)
      return data.publicUrl
    }))

    return NextResponse.json({ urls: uploadedUrls })
  } catch (error) {
    console.error('[upload] Error inesperado:', error)
    return NextResponse.json(
      { error: getErrorMessage(error, 'No pudimos subir las fotos') },
      { status: 500 }
    )
  }
}
