import 'server-only'

import { prisma } from '@/lib/prisma'

type AsadoPhotosDbClient = Pick<typeof prisma, 'asadoPhoto'>

export type RegisterAsadoPhotoInput = {
  asadoId: string
  uploadedByUserId?: string | null
  uploadedByParticipantId?: string | null
  cloudinaryPublicId: string
  cloudinaryAssetId?: string | null
  secureUrl: string
  resourceType?: string
  format?: string | null
  width?: number | null
  height?: number | null
  bytes?: number | null
  originalFilename?: string | null
}

export async function listAsadoPhotos(asadoId: string, db: AsadoPhotosDbClient = prisma) {
  return db.asadoPhoto.findMany({
    where: { asadoId },
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
  })
}

export async function registerAsadoPhoto(
  input: RegisterAsadoPhotoInput,
  db: AsadoPhotosDbClient = prisma,
) {
  const currentLastPhoto = await db.asadoPhoto.findFirst({
    where: { asadoId: input.asadoId },
    orderBy: [{ sortOrder: 'desc' }, { createdAt: 'desc' }],
    select: { sortOrder: true },
  })

  return db.asadoPhoto.create({
    data: {
      asadoId: input.asadoId,
      uploadedByUserId: input.uploadedByUserId ?? null,
      uploadedByParticipantId: input.uploadedByParticipantId ?? null,
      cloudinaryPublicId: input.cloudinaryPublicId,
      cloudinaryAssetId: input.cloudinaryAssetId ?? null,
      secureUrl: input.secureUrl,
      resourceType: input.resourceType ?? 'image',
      format: input.format ?? null,
      width: input.width ?? null,
      height: input.height ?? null,
      bytes: input.bytes ?? null,
      originalFilename: input.originalFilename ?? null,
      sortOrder: (currentLastPhoto?.sortOrder ?? -1) + 1,
    },
  })
}
