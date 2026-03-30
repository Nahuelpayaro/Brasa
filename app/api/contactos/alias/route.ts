import { NextResponse } from 'next/server'
import { getNombresAsistentes } from '@/lib/asados-repository'
import { getContactos, saveAliasContacto } from '@/lib/contactos-repository'
import { aliasWriteSchema } from '@/lib/server-operation-schemas'
import { createSupabaseServerClient } from '@/lib/supabase-server'
import { getCurrentUser, setAuthUser } from '@/lib/auth/server'
import { getErrorMessage } from '@/lib/utils'

export async function GET() {
  try {
    const user = await getCurrentUser()
    if (user) {
      await setAuthUser(user.id)
    }
    const supabase = await createSupabaseServerClient()
    const [contactos, asistentes] = await Promise.all([
      getContactos(supabase),
      getNombresAsistentes(supabase),
    ])
    const vistos = new Set<string>()

    const nombres = [...contactos.map((c) => c.nombre), ...asistentes].filter((nombre) => {
      const key = nombre.toLowerCase()
      if (vistos.has(key)) return false
      vistos.add(key)
      return true
    })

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

    await setAuthUser(user.id)
    const supabase = await createSupabaseServerClient()
    const payload = aliasWriteSchema.parse(await request.json())
    await saveAliasContacto(payload.nombre, payload.alias, supabase)
    return NextResponse.json({ ok: true })
  } catch (error) {
    return NextResponse.json(
      { error: getErrorMessage(error, 'No pudimos guardar el alias') },
      { status: 400 }
    )
  }
}
