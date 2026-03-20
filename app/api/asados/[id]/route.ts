import { NextResponse } from 'next/server'
import { deleteAsado } from '@/lib/asados-repository'
import { getErrorMessage } from '@/lib/utils'

export async function DELETE(_: Request, context: { params: Promise<{ id: string }> }) {
  try {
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
