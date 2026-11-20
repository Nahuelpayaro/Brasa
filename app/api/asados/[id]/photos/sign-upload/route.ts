import { NextResponse } from 'next/server'

import { requireAsadoPhotoUploadAccess } from '@/lib/asado-access'
import { createCloudinaryUploadPreset } from '@/lib/cloudinary'
import { getErrorMessage } from '@/lib/utils'

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const uploadAccess = await requireAsadoPhotoUploadAccess(id)
    const signedUpload = createCloudinaryUploadPreset(id)

    return NextResponse.json({
      signedUpload: {
        cloudName: signedUpload.cloudName,
        apiKey: signedUpload.apiKey,
        timestamp: signedUpload.timestamp,
        folder: signedUpload.folder,
        allowedFormats: signedUpload.allowedFormats,
        signature: signedUpload.signature,
        uploadUrl: signedUpload.uploadUrl,
      },
      access: {
        role: uploadAccess.context.role,
        uploadedByUserId: uploadAccess.uploadedByUserId,
        uploadedByParticipantId: uploadAccess.uploadedByParticipantId,
      },
      registerUrl: `/api/asados/${id}/photos`,
    })
  } catch (error) {
    const message = getErrorMessage(error, 'Error al firmar upload de foto')

    if (message === 'Asado no encontrado en Prisma') {
      return NextResponse.json({ error: message }, { status: 404 })
    }

    if (message === 'Sin acceso al asado' || message === 'Sin permiso para subir fotos') {
      return NextResponse.json({ error: message }, { status: 403 })
    }

    return NextResponse.json({ error: 'Error al firmar upload de foto' }, { status: 500 })
  }
}
