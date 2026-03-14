import { supabase } from '@/lib/supabase'
import { type NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const files = formData.getAll('files') as File[]

    if (!files || files.length === 0) {
      return NextResponse.json({ error: 'No files provided' }, { status: 400 })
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
      { error: (error as Error)?.message ?? 'Upload failed' },
      { status: 500 }
    )
  }
}
