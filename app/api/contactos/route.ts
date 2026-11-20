import { NextResponse } from 'next/server'

import { apiErrorResponse, requireApiUser } from '@/lib/api-authz'
import { getContactos } from '@/lib/contactos-repository'

export async function GET() {
  try {
    const user = await requireApiUser()
    const contactos = await getContactos(user.id)
    return NextResponse.json(contactos)
  } catch (error) {
    return apiErrorResponse(error, 'No pudimos obtener los contactos')
  }
}
