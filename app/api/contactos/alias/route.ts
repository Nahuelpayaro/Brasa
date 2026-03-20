import { NextResponse } from 'next/server'
import { saveAliasContacto } from '@/lib/contactos-repository'
import { aliasWriteSchema } from '@/lib/server-operation-schemas'
import { getErrorMessage } from '@/lib/utils'

export async function POST(request: Request) {
  try {
    const payload = aliasWriteSchema.parse(await request.json())
    await saveAliasContacto(payload.nombre, payload.alias)
    return NextResponse.json({ ok: true })
  } catch (error) {
    return NextResponse.json(
      { error: getErrorMessage(error, 'No pudimos guardar el alias') },
      { status: 400 }
    )
  }
}
