import { NextResponse } from 'next/server'
import { getContactos } from '@/lib/contactos-repository'
import { getCurrentUser } from '@/lib/auth/server'
import { getErrorMessage } from '@/lib/utils'

export async function GET() {
  try {
    const user = await getCurrentUser()
    const contactos = await getContactos(user?.id)
    return NextResponse.json(contactos)
  } catch (error) {
    return NextResponse.json(
      { error: getErrorMessage(error, 'No pudimos obtener los contactos') },
      { status: 500 }
    )
  }
}
