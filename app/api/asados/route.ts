import { NextResponse } from 'next/server'
import { getAsados, saveAsado, updateAsado } from '@/lib/asados-repository'
import { asadoWriteSchema } from '@/lib/server-operation-schemas'
import { createSupabaseServerClient } from '@/lib/supabase-server'
import { getCurrentUser, setAuthUser } from '@/lib/auth/server'
import { getErrorMessage } from '@/lib/utils'

export async function GET() {
  try {
    const user = await getCurrentUser()
    const supabase = await createSupabaseServerClient()
    const asados = await getAsados(user?.id, supabase)
    return NextResponse.json({ asados })
  } catch (error) {
    return NextResponse.json(
      { error: getErrorMessage(error, 'No pudimos obtener los asados') },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'No autenticado' }, { status: 401 })
    }

    const supabase = await createSupabaseServerClient()
    const payload = asadoWriteSchema.parse(await request.json())
    await saveAsado(payload, user.id, supabase)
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
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'No autenticado' }, { status: 401 })
    }

    const supabase = await createSupabaseServerClient()
    const payload = asadoWriteSchema.parse(await request.json())
    await updateAsado(payload, supabase)
    return NextResponse.json({ ok: true })
  } catch (error) {
    return NextResponse.json(
      { error: getErrorMessage(error, 'No pudimos actualizar el asado') },
      { status: 400 }
    )
  }
}
