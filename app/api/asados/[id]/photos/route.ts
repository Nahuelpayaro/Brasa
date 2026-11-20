import { NextResponse } from 'next/server'
import { z } from 'zod'

import { requireAsadoAccess, requireAsadoPhotoUploadAccess } from '@/lib/asado-access'
import { listAsadoPhotos, registerAsadoPhoto } from '@/lib/asado-photos-repository'
import { isTrustedAsadoPhoto } from '@/lib/cloudinary'
import { getErrorMessage } from '@/lib/utils'

const registerPhotoSchema = z.object({
  publicId: z.string().trim().min(1).max(255),
  secureUrl: z.string().url(),
  assetId: z.string().trim().max(255).nullable().optional(),
  resourceType: z.literal('image').optional(),
  format: z.string().trim().max(20).nullable().optional(),
  width: z.number().int().positive().nullable().optional(),
  height: z.number().int().positive().nullable().optional(),
  bytes: z.number().int().nonnegative().nullable().optional(),
  originalFilename: z.string().trim().max(255).nullable().optional(),
})

function toPhotoResponse(photo: {
  id: string
  asadoId: string
  uploadedByUserId: string | null
  uploadedByParticipantId: string | null
  cloudinaryPublicId: string
  cloudinaryAssetId: string | null
  secureUrl: string
  resourceType: string
  format: string | null
  width: number | null
  height: number | null
  bytes: number | null
  originalFilename: string | null
  sortOrder: number
  createdAt: Date
  updatedAt: Date
}) {
  return {
    id: photo.id,
    asadoId: photo.asadoId,
    uploadedByUserId: photo.uploadedByUserId,
    uploadedByParticipantId: photo.uploadedByParticipantId,
    publicId: photo.cloudinaryPublicId,
    assetId: photo.cloudinaryAssetId,
    secureUrl: photo.secureUrl,
    resourceType: photo.resourceType,
    format: photo.format,
    width: photo.width,
    height: photo.height,
    bytes: photo.bytes,
    originalFilename: photo.originalFilename,
    sortOrder: photo.sortOrder,
    createdAt: photo.createdAt.toISOString(),
    updatedAt: photo.updatedAt.toISOString(),
  }
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    await requireAsadoAccess(id)

    const photos = await listAsadoPhotos(id)

    return NextResponse.json({
      photos: photos.map(toPhotoResponse),
    })
  } catch (error) {
    return handlePhotoRouteError(error, 'Error al cargar fotos')
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const payload = registerPhotoSchema.parse(await request.json())

    const uploadAccess = await requireAsadoPhotoUploadAccess(id)

    if (!isTrustedAsadoPhoto({ asadoId: id, publicId: payload.publicId, secureUrl: payload.secureUrl })) {
      return NextResponse.json({ error: 'La foto no corresponde a este asado' }, { status: 400 })
    }

    const photo = await registerAsadoPhoto({
      asadoId: id,
      uploadedByUserId: uploadAccess.uploadedByUserId,
      uploadedByParticipantId: uploadAccess.uploadedByParticipantId,
      cloudinaryPublicId: payload.publicId,
      cloudinaryAssetId: payload.assetId,
      secureUrl: payload.secureUrl,
      resourceType: payload.resourceType,
      format: payload.format,
      width: payload.width,
      height: payload.height,
      bytes: payload.bytes,
      originalFilename: payload.originalFilename,
    })

    return NextResponse.json({
      access: {
        role: uploadAccess.context.role,
        uploadedByUserId: uploadAccess.uploadedByUserId,
        uploadedByParticipantId: uploadAccess.uploadedByParticipantId,
      },
      photo: toPhotoResponse(photo),
    })
  } catch (error) {
    return handlePhotoRouteError(error, 'Error al registrar foto')
  }
}

function handlePhotoRouteError(error: unknown, fallback: string) {
  if (error instanceof z.ZodError) {
    return NextResponse.json(
      { error: error.issues[0]?.message ?? getErrorMessage(error, fallback) },
      { status: 400 },
    )
  }

  const message = getErrorMessage(error, fallback)

  if (message === 'Asado no encontrado en Prisma') {
    return NextResponse.json({ error: message }, { status: 404 })
  }

  if (message === 'Sin acceso al asado' || message === 'Sin permiso para subir fotos') {
    return NextResponse.json({ error: message }, { status: 403 })
  }

  return NextResponse.json({ error: fallback }, { status: 500 })
}
