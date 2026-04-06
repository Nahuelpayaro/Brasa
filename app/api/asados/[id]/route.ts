import { NextResponse } from 'next/server'
import { deleteAsado, getAsadoDetailById } from '@/lib/asados-repository'
import { getErrorMessage } from '@/lib/utils'
import { getCurrentUser } from '@/lib/auth/server'

export async function GET(_: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser()
    const { id } = await context.params
    const asado = await getAsadoDetailById(id, user?.id)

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

    const { id } = await context.params
    await deleteAsado(id)
    return NextResponse.json({ ok: true })
  } catch (error) {
    return NextResponse.json(
      { error: getErrorMessage(error, 'No pudimos eliminar el asado') },
      { status: 400 }
    )
  }
}
