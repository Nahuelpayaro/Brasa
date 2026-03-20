import { NextResponse } from 'next/server'
import { saveAsado, updateAsado } from '@/lib/asados-repository'
import { asadoWriteSchema } from '@/lib/server-operation-schemas'
import { getErrorMessage } from '@/lib/utils'

export async function POST(request: Request) {
  try {
    const payload = asadoWriteSchema.parse(await request.json())
    await saveAsado(payload)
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
