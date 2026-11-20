import { NextResponse } from 'next/server'

import { apiErrorResponse, requireApiUser, requireAsadoMember } from '@/lib/api-authz'
import { deleteDivision, getDivisiones, saveDivision, updateDivision } from '@/lib/divisiones-repository'
import { divisionWriteSchema } from '@/lib/server-operation-schemas'

export async function GET() {
  try {
    const user = await requireApiUser()
    const divisiones = await getDivisiones(user.id)
    return NextResponse.json(divisiones)
  } catch (error) {
    return apiErrorResponse(error, 'No pudimos obtener las divisiones')
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireApiUser()
    const payload = divisionWriteSchema.parse(await request.json())

    if (payload.asadoId) {
      await requireAsadoMember(payload.asadoId)
    }

    await saveDivision(payload, user.id)
    return NextResponse.json({ ok: true })
  } catch (error) {
    return apiErrorResponse(error, 'No pudimos guardar la división', 400)
  }
}

export async function PUT(request: Request) {
  try {
    const user = await requireApiUser()
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) {
      return NextResponse.json({ error: 'ID requerido' }, { status: 400 })
    }

    const payload = divisionWriteSchema.parse(await request.json())

    if (payload.asadoId) {
      await requireAsadoMember(payload.asadoId)
    }

    await updateDivision(id, payload, user.id)
    return NextResponse.json({ ok: true })
  } catch (error) {
    return apiErrorResponse(error, 'No pudimos actualizar la división', 400)
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await requireApiUser()
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) {
      return NextResponse.json({ error: 'ID requerido' }, { status: 400 })
    }

    await deleteDivision(id, user.id)
    return NextResponse.json({ ok: true })
  } catch (error) {
    return apiErrorResponse(error, 'No pudimos eliminar la división', 400)
  }
}
