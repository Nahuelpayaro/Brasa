import { NextResponse } from 'next/server'
import { getNombresContactoYAsistentes, saveAliasContacto } from '@/lib/contactos-repository'
import { aliasWriteSchema } from '@/lib/server-operation-schemas'
import { apiErrorResponse, requireApiUser } from '@/lib/api-authz'

export async function GET() {
  try {
    const user = await requireApiUser()
    const nombres = await getNombresContactoYAsistentes(user.id)
    return NextResponse.json(nombres)
  } catch (error) {
    return apiErrorResponse(error, 'No pudimos obtener los nombres')
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireApiUser()
    const payload = aliasWriteSchema.parse(await request.json())
    await saveAliasContacto(payload.nombre, payload.alias, user.id)
    return NextResponse.json({ ok: true })
  } catch (error) {
    return apiErrorResponse(error, 'No pudimos guardar el alias', 400)
  }
}
