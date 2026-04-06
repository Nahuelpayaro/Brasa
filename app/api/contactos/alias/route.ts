import { NextResponse } from 'next/server'
import { getNombresContactoYAsistentes, saveAliasContacto } from '@/lib/contactos-repository'
import { aliasWriteSchema } from '@/lib/server-operation-schemas'
import { getCurrentUser } from '@/lib/auth/server'
import { getErrorMessage } from '@/lib/utils'

export async function GET() {
  try {
    const user = await getCurrentUser()
    const nombres = await getNombresContactoYAsistentes(user?.id)
    return NextResponse.json(nombres)
  } catch (error) {
    return NextResponse.json(
      { error: getErrorMessage(error, 'No pudimos obtener los nombres') },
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

    const payload = aliasWriteSchema.parse(await request.json())
    await saveAliasContacto(payload.nombre, payload.alias, user.id)
    return NextResponse.json({ ok: true })
  } catch (error) {
    return NextResponse.json(
      { error: getErrorMessage(error, 'No pudimos guardar el alias') },
      { status: 400 }
    )
  }
}
