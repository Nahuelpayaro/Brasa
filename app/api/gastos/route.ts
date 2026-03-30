import { NextResponse } from 'next/server'
import { getGastos, saveGastos } from '@/lib/asados-repository'
import { gastosWriteSchema } from '@/lib/server-operation-schemas'
import { createSupabaseServerClient } from '@/lib/supabase-server'
import { getCurrentUser, setAuthUser } from '@/lib/auth/server'
import { getErrorMessage } from '@/lib/utils'

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser()
    if (user) {
      await setAuthUser(user.id)
    }
    const supabase = await createSupabaseServerClient()
    const { searchParams } = new URL(request.url)
    const asadoId = searchParams.get('asadoId')

    if (!asadoId) {
      return NextResponse.json({ error: 'asadoId requerido' }, { status: 400 })
    }

    const gastos = await getGastos(asadoId, supabase)
    return NextResponse.json(gastos)
  } catch (error) {
    return NextResponse.json(
      { error: getErrorMessage(error, 'No pudimos obtener los gastos') },
      { status: 500 }
    )
  }
}

export async function PUT(request: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'No autenticado' }, { status: 401 })
    }

    await setAuthUser(user.id)
    const supabase = await createSupabaseServerClient()
    const payload = gastosWriteSchema.parse(await request.json())
    await saveGastos(payload.asadoId, payload.gastos, supabase)
    return NextResponse.json({ ok: true })
  } catch (error) {
    return NextResponse.json(
      { error: getErrorMessage(error, 'No pudimos guardar los gastos') },
      { status: 400 }
    )
  }
}
