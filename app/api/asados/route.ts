import { NextResponse } from 'next/server'
import { saveAsado, updateAsado } from '@/lib/asados-repository'
import { asadoWriteSchema } from '@/lib/server-operation-schemas'
import { createSupabaseServerClient } from '@/lib/supabase-server'
import { getErrorMessage } from '@/lib/utils'

export async function POST(request: Request) {
  try {
    const supabaseServer = await createSupabaseServerClient()
    const { data: { user } } = await supabaseServer.auth.getUser()
    if (!user) return NextResponse.json({ error: 'No autenticado' }, { status: 401 })

    const payload = asadoWriteSchema.parse(await request.json())
    await saveAsado(payload, user.id)
    return NextResponse.json({ ok: true })
  } catch (error) {
    return NextResponse.json(
      { error: getErrorMessage(error, 'No pudimos guardar el asado') },
      { status: 400 }
    )
  }
}

export async function PUT(request: Request) {
  try {
    const payload = asadoWriteSchema.parse(await request.json())
    await updateAsado(payload)
    return NextResponse.json({ ok: true })
  } catch (error) {
    return NextResponse.json(
      { error: getErrorMessage(error, 'No pudimos actualizar el asado') },
      { status: 400 }
    )
  }
}
