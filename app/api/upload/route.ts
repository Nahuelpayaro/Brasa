import { createClient } from '@supabase/supabase-js'
import { type NextRequest, NextResponse } from 'next/server'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

export async function POST(request: NextRequest) {
  // Verificar variables de entorno
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  console.log('[upload] NEXT_PUBLIC_SUPABASE_URL presente:', !!supabaseUrl, '| valor parcial:', supabaseUrl?.slice(0, 30))
  console.log('[upload] NEXT_PUBLIC_SUPABASE_ANON_KEY presente:', !!supabaseKey)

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
      console.log('[upload] Subiendo archivo:', file.name, '| tipo:', file.type, '| path destino:', path)

      const arrayBuffer = await file.arrayBuffer()
      const { data: uploadData, error } = await supabase.storage
        .from('fotos')
        .upload(path, arrayBuffer, { contentType: file.type })

      if (error) {
        console.error('[upload] Error de Supabase Storage:', {
          message: error.message,
          name: error.name,
          // @ts-expect-error statusCode puede existir en errores de Supabase
          statusCode: error.statusCode,
          // @ts-expect-error details puede existir en errores de Supabase
          details: error.details,
          // @ts-expect-error hint puede existir en errores de Supabase
          hint: error.hint,
          stack: error.stack,
          raw: JSON.stringify(error),
        })
        throw error
      }

      console.log('[upload] Archivo subido correctamente:', uploadData)
      const { data } = supabase.storage.from('fotos').getPublicUrl(path)
      uploadedUrls.push(data.publicUrl)
    }

    return NextResponse.json({ urls: uploadedUrls })
  } catch (error) {
    console.error('[upload] Error general:', {
      message: (error as Error)?.message,
      name: (error as Error)?.name,
      stack: (error as Error)?.stack,
      raw: JSON.stringify(error),
    })
    return NextResponse.json(
      { error: 'Upload failed', detail: (error as Error)?.message },
      { status: 500 }
    )
  }
}
