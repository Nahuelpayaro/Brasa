import { NextResponse } from 'next/server'
import { getContactos } from '@/lib/contactos-repository'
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
    const contactos = await getContactos(supabase)
    return NextResponse.json(contactos)
  } catch (error) {
    return NextResponse.json(
      { error: getErrorMessage(error, 'No pudimos obtener los contactos') },
      { status: 500 }
    )
  }
}
