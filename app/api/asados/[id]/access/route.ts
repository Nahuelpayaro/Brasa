import { NextResponse } from 'next/server'

import { getAsadoAccessContext } from '@/lib/asado-access'
import { getErrorMessage } from '@/lib/utils'

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const context = await getAsadoAccessContext(id)

    if (!context.canView) {
      return NextResponse.json({
        access: {
          role: context.role,
          canView: false,
          canUploadPhotos: false,
          canEditOwnExpense: false,
          canManageParticipants: false,
          participant: null,
        },
      })
    }

    return NextResponse.json({
      access: {
        asado: context.asado,
        role: context.role,
        canView: context.canView,
        canUploadPhotos: context.canUploadPhotos,
        canEditOwnExpense: context.canEditOwnExpense,
        canManageParticipants: context.canManageParticipants,
        authUser: context.authUser,
        participant: context.participant,
        guestClaim: context.guestClaim,
      },
    })
  } catch (error) {
    const message = getErrorMessage(error, 'Error al resolver acceso del asado')

    if (message === 'Asado no encontrado en Prisma') {
      return NextResponse.json({ error: 'Asado no encontrado' }, { status: 404 })
    }

    return NextResponse.json({ error: 'Error al resolver acceso del asado' }, { status: 500 })
  }
}
