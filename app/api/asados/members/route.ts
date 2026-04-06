import { NextResponse } from 'next/server'
import { getNombresAsistentes, getLugaresAsados, getNextNumero } from '@/lib/asados-repository'
import { getCurrentUser } from '@/lib/auth/server'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const type = searchParams.get('type')

  try {
    const user = await getCurrentUser()

    switch (type) {
      case 'nombres':
        return NextResponse.json(await getNombresAsistentes())
      case 'lugares':
        return NextResponse.json(await getLugaresAsados())
      case 'next-numero':
        return NextResponse.json(await getNextNumero(user?.id))
      default:
        return NextResponse.json({ error: 'Tipo no especificado' }, { status: 400 })
    }
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Error interno' },
      { status: 500 }
    )
  }
}
