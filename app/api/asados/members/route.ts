import { NextResponse } from 'next/server'

import { apiErrorResponse, requireApiUser } from '@/lib/api-authz'
import { getLugaresAsados, getNextNumero, getNombresAsistentes } from '@/lib/asados-repository'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const type = searchParams.get('type')

  try {
    const user = await requireApiUser()

    switch (type) {
      case 'nombres':
        return NextResponse.json(await getNombresAsistentes(user.id))
      case 'lugares':
        return NextResponse.json(await getLugaresAsados(user.id))
      case 'next-numero':
        return NextResponse.json(await getNextNumero(user.id))
      default:
        return NextResponse.json({ error: 'Tipo no especificado' }, { status: 400 })
    }
  } catch (error) {
    return apiErrorResponse(error, 'Error interno')
  }
}
