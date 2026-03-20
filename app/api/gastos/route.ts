import { NextResponse } from 'next/server'
import { saveGastos } from '@/lib/asados-repository'
import { gastosWriteSchema } from '@/lib/server-operation-schemas'
import { getErrorMessage } from '@/lib/utils'

export async function PUT(request: Request) {
  try {
    const payload = gastosWriteSchema.parse(await request.json())
    await saveGastos(payload.asadoId, payload.gastos)
    return NextResponse.json({ ok: true })
  } catch (error) {
    return NextResponse.json(
      { error: getErrorMessage(error, 'No pudimos guardar los gastos') },
      { status: 400 }
    )
  }
}
