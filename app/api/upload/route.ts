import { supabase } from '@/lib/supabase'
import { type NextRequest, NextResponse } from 'next/server'

const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10 MB
const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'image/heif']

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const files = formData.getAll('files') as File[]

    if (!files || files.length === 0) {
      return NextResponse.json({ error: 'No files provided' }, { status: 400 })
    }

    for (const file of files) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        return NextResponse.json(
          { error: `Tipo de archivo no permitido: ${file.type}` },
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

    const uploadedUrls: string[] = []

    for (const file of files) {
      const ext = file.name.split('.').pop()
      const path = `${Date.now()}-${crypto.randomUUID()}.${ext}`

      const arrayBuffer = await file.arrayBuffer()
      const { error } = await supabase.storage
        .from('fotos')
        .upload(path, arrayBuffer, { contentType: file.type })

      if (error) {
        console.error('[upload] Error de Supabase Storage:', error)
        return NextResponse.json({ error: error.message }, { status: 500 })
      }

      const { data } = supabase.storage.from('fotos').getPublicUrl(path)
      uploadedUrls.push(data.publicUrl)
    }

    return NextResponse.json({ urls: uploadedUrls })
  } catch (error) {
    console.error('[upload] Error inesperado:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Upload failed' },
      { status: 500 }
    )
  }
}
