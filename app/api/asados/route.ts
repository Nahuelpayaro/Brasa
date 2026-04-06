import { NextResponse } from 'next/server'

import { getAsados, saveAsado, updateAsado } from '@/lib/asados-repository'
import { getCurrentUser } from '@/lib/auth/server'
import { asadoWriteSchema } from '@/lib/server-operation-schemas'
import { getErrorMessage } from '@/lib/utils'

export async function GET() {
  try {
    const user = await getCurrentUser()
    const asados = await getAsados(user?.id)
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
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'No autenticado' }, { status: 401 })
    }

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
