import { NextResponse } from 'next/server'
import { requireAsadoAccess, requireAsadoOwnerAccess } from '@/lib/asado-access'
import { listAsadoSplitExpenses, saveAsadoSplitExpenses } from '@/lib/gastos-prisma-repository'
import { gastosWriteSchema } from '@/lib/server-operation-schemas'
import { getErrorMessage } from '@/lib/utils'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const asadoId = searchParams.get('asadoId')

    if (!asadoId) {
      return NextResponse.json({ error: 'asadoId requerido' }, { status: 400 })
    }

    await requireAsadoAccess(asadoId)
    const gastos = await listAsadoSplitExpenses(asadoId)
    return NextResponse.json(gastos)
  } catch (error) {
    const message = getErrorMessage(error, 'No pudimos obtener los gastos')

    if (message === 'Asado no encontrado en Prisma') {
      return NextResponse.json({ error: message }, { status: 404 })
    }

    if (message === 'Sin acceso al asado') {
      return NextResponse.json({ error: message }, { status: 403 })
    }

    return NextResponse.json(
      { error: message },
      { status: 500 }
    )
  }
}

export async function PUT(request: Request) {
  try {
    const payload = gastosWriteSchema.parse(await request.json())
    const access = await requireAsadoOwnerAccess(payload.asadoId)
    await saveAsadoSplitExpenses({
      asadoId: payload.asadoId,
      gastos: payload.gastos,
      createdByUserId: access.authUser?.id ?? null,
    })
    return NextResponse.json({ ok: true })
  } catch (error) {
    const message = getErrorMessage(error, 'No pudimos guardar los gastos')

    if (message === 'Asado no encontrado en Prisma') {
      return NextResponse.json({ error: message }, { status: 404 })
    }

    if (message === 'Solo el dueño puede acceder a esta operación') {
      return NextResponse.json({ error: 'Solo el dueño puede guardar los gastos' }, { status: 403 })
    }

    if (message.startsWith('No existe un participante para') || message.startsWith('Hay nombres repetidos en los gastos:')) {
      return NextResponse.json({ error: message }, { status: 400 })
    }

    return NextResponse.json(
      { error: message },
      { status: 400 }
    )
  }
}
