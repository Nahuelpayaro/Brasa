import { NextResponse } from 'next/server'

import { apiErrorResponse, requireApiUser, requireAsadoOwner, requireAsadoViewer } from '@/lib/api-authz'
import { deleteAsado, getAsadoDetailById } from '@/lib/asados-repository'

export async function GET(_: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params
    const access = await requireAsadoViewer(id)
    const asado = await getAsadoDetailById(id, access.authUser?.id)

    if (!asado) {
      return NextResponse.json({ error: 'Asado no encontrado' }, { status: 404 })
    }

    return NextResponse.json(asado)
  } catch (error) {
    return apiErrorResponse(error, 'Error interno')
  }
}

export async function DELETE(_: Request, context: { params: Promise<{ id: string }> }) {
  try {
    await requireApiUser()
    const { id } = await context.params
    await requireAsadoOwner(id)
    await deleteAsado(id)
    return NextResponse.json({ ok: true })
  } catch (error) {
    return apiErrorResponse(error, 'No pudimos eliminar el asado', 400)
  }
}
