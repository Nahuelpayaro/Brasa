import { NextResponse } from 'next/server'
import { getDivisiones, saveDivision, updateDivision, deleteDivision } from '@/lib/divisiones-repository'
import { divisionWriteSchema } from '@/lib/server-operation-schemas'
import { getCurrentUser } from '@/lib/auth/server'
import { getErrorMessage } from '@/lib/utils'

export async function GET() {
  try {
    const user = await getCurrentUser()
    const divisiones = await getDivisiones(user?.id)
    return NextResponse.json(divisiones)
  } catch (error) {
    return NextResponse.json(
      { error: getErrorMessage(error, 'No pudimos obtener las divisiones') },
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

    const payload = divisionWriteSchema.parse(await request.json())
    await saveDivision(payload, user.id)
    return NextResponse.json({ ok: true })
  } catch (error) {
    return NextResponse.json(
      { error: getErrorMessage(error, 'No pudimos guardar la división') },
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

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) {
      return NextResponse.json({ error: 'ID requerido' }, { status: 400 })
    }
    const payload = divisionWriteSchema.parse(await request.json())
    await updateDivision(id, payload, user.id)
    return NextResponse.json({ ok: true })
  } catch (error) {
    return NextResponse.json(
      { error: getErrorMessage(error, 'No pudimos actualizar la división') },
      { status: 400 }
    )
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'No autenticado' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) {
      return NextResponse.json({ error: 'ID requerido' }, { status: 400 })
    }
    await deleteDivision(id, user.id)
    return NextResponse.json({ ok: true })
  } catch (error) {
    return NextResponse.json(
      { error: getErrorMessage(error, 'No pudimos eliminar la división') },
      { status: 400 }
    )
  }
}
