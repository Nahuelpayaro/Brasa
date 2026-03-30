import { NextResponse } from 'next/server'
import { getAsadoById, deleteAsado } from '@/lib/asados-repository'
import { getErrorMessage } from '@/lib/utils'
import { createSupabaseServerClient } from '@/lib/supabase-server'
import { getCurrentUser, setAuthUser } from '@/lib/auth/server'

export async function GET(_: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser()
    const supabase = await createSupabaseServerClient()
    const { id } = await context.params
    const asado = await getAsadoById(id, user?.id, supabase)

    if (!asado) {
      return NextResponse.json({ error: 'Asado no encontrado' }, { status: 404 })
    }

    return NextResponse.json(asado)
  } catch (error) {
    return NextResponse.json(
      { error: getErrorMessage(error, 'Error interno') },
      { status: 500 }
    )
  }
}

export async function DELETE(_: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'No autenticado' }, { status: 401 })
    }

    const supabase = await createSupabaseServerClient()
    const { id } = await context.params
    await deleteAsado(id, supabase)
    return NextResponse.json({ ok: true })
  } catch (error) {
    return NextResponse.json(
      { error: getErrorMessage(error, 'No pudimos eliminar el asado') },
      { status: 400 }
    )
  }
}
