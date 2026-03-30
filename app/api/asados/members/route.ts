import { NextResponse } from 'next/server'
import { getNombresAsistentes, getLugaresAsados, getNextNumero } from '@/lib/asados-repository'
import { createSupabaseServerClient } from '@/lib/supabase-server'
import { getCurrentUser } from '@/lib/auth/server'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const type = searchParams.get('type')

  try {
    const user = await getCurrentUser()
    const supabase = await createSupabaseServerClient()

    switch (type) {
      case 'nombres':
        return NextResponse.json(await getNombresAsistentes(supabase))
      case 'lugares':
        return NextResponse.json(await getLugaresAsados(supabase))
      case 'next-numero':
        return NextResponse.json(await getNextNumero(user?.id, supabase))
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
