import 'server-only'

import type { Prisma } from '@prisma/client'

import { listAsadoMembers } from '@/lib/asado-members-repository'
import { listAsadoPhotos } from '@/lib/asado-photos-repository'
import { listAsadoSplitExpenses, saveAsadoSplitExpenses } from '@/lib/gastos-prisma-repository'
import { getProfilesByUserIds } from '@/lib/profile-repository'
import { prisma } from '@/lib/prisma'
import type { Asado } from '@/lib/types'
import { normalizarNombre } from '@/lib/utils'

type AsadosDbClient = typeof prisma
type AsadosMutationClient = typeof prisma | Prisma.TransactionClient

export type AsadoDetailRecord = Asado & {
  participants: {
    id: string
    nombre: string
    normalizedName: string | null
    userId: string | null
    linkedUsername: string | null
    linkedNombre: string | null
    createdAt: string
    updatedAt: string
  }[]
  members: {
    userId: string
    nombre: string
    username: string
    joinedAt: string
  }[]
  photosMeta: {
    id: string
    publicId: string
    assetId: string | null
    secureUrl: string
    uploadedByUserId: string | null
    uploadedByParticipantId: string | null
    resourceType: string
    format: string | null
    width: number | null
    height: number | null
    bytes: number | null
    originalFilename: string | null
    sortOrder: number
    createdAt: string
    updatedAt: string
  }[]
  gastos: {
    id: string
    nombre: string
    monto_total: number
  }[]
  linkedDivision?: {
    id: string
    nombre: string
    total: number
    createdAt: string
    asadoId?: string
    participantes: {
      id: string
      nombre: string
      monto: number
    }[]
  }
}

function mapToAsado(row: {
  id: string
  numero: number
  fecha: Date
  lugar: string
  notas: string | null
  montoTotal: { toString(): string } | number
  createdAt: Date
  ownerUserId: string | null
  participants: { nombre: string; createdAt: Date }[]
  photos: { secureUrl: string; sortOrder: number; createdAt: Date }[]
}): Asado {
  return {
    id: row.id,
    numero: row.numero,
    fecha: row.fecha.toISOString().slice(0, 10),
    lugar: row.lugar,
    notas: row.notas ?? undefined,
    fotos: [...row.photos]
      .sort((a, b) => a.sortOrder - b.sortOrder || a.createdAt.getTime() - b.createdAt.getTime())
      .map((photo) => photo.secureUrl),
    montoTotal: Number(row.montoTotal),
    createdAt: row.createdAt.toISOString(),
    asistentes: row.participants.map((participant) => participant.nombre),
    ownerId: row.ownerUserId ?? undefined,
  }
}

function normalizeParticipantNames(asistentes: string[]) {
  const seen = new Set<string>()

  return asistentes
    .map(normalizarNombre)
    .filter((nombre) => {
      if (!nombre) return false
      const key = nombre.toLowerCase()
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
}

type ExistingParticipant = {
  id: string
  userId: string | null
  nombre: string
  normalizedName: string | null
  inviteLinks: { id: string }[]
  ownedGastos: { id: string }[]
  divisionEntries: { id: string }[]
  uploadedPhotos: { id: string }[]
}

async function syncAsadoParticipants(
  asadoId: string,
  asistentes: string[],
  db: AsadosMutationClient = prisma,
) {
  const normalizedNames = normalizeParticipantNames(asistentes)
  const desiredNamesByKey = new Map(normalizedNames.map((nombre) => [nombre.toLowerCase(), nombre] as const))

  const existingParticipants = await db.asadoParticipant.findMany({
    where: { asadoId },
    select: {
      id: true,
      userId: true,
      nombre: true,
      normalizedName: true,
      inviteLinks: { select: { id: true }, take: 1 },
      ownedGastos: { select: { id: true }, take: 1 },
      divisionEntries: { select: { id: true }, take: 1 },
      uploadedPhotos: { select: { id: true }, take: 1 },
    },
  })

  const typedExistingParticipants = existingParticipants as ExistingParticipant[]

  const existingByKey = new Map<string, ExistingParticipant>(
    typedExistingParticipants
      .filter((participant: ExistingParticipant) => participant.normalizedName !== null)
      .map((participant: ExistingParticipant) => [participant.normalizedName as string, participant]),
  )

  const updates = normalizedNames
    .map((nombre) => {
      const key = nombre.toLowerCase()
      const existing = existingByKey.get(key)

      if (!existing || existing.nombre === nombre) {
        return null
      }

      return db.asadoParticipant.update({
        where: { id: existing.id },
        data: { nombre, normalizedName: key },
      })
    })
    .filter(Boolean)

  const creates = normalizedNames
    .filter((nombre) => !existingByKey.has(nombre.toLowerCase()))
    .map((nombre) =>
      db.asadoParticipant.create({
        data: {
          asadoId,
          nombre,
          normalizedName: nombre.toLowerCase(),
        },
      }),
    )

  const deletableParticipants = typedExistingParticipants.filter((participant: ExistingParticipant) => {
    const key = participant.normalizedName ?? participant.nombre.toLowerCase()
    const stillWanted = desiredNamesByKey.has(key)
    const hasProtectedLinks = Boolean(
      participant.userId ||
        participant.inviteLinks.length ||
        participant.ownedGastos.length ||
        participant.divisionEntries.length ||
        participant.uploadedPhotos.length,
    )

    return !stillWanted && !hasProtectedLinks
  })

  const deletes = deletableParticipants.map((participant: ExistingParticipant) =>
    db.asadoParticipant.delete({
      where: { id: participant.id },
    }),
  )

  await Promise.all([...updates, ...creates, ...deletes])
}

export async function getAsados(userId?: string, _client?: unknown, db: AsadosDbClient = prisma): Promise<Asado[]> {
  if (!userId) {
    return []
  }

  const asados = await db.asado.findMany({
    where: {
      OR: [
        { ownerUserId: userId },
        {
          participants: {
            some: {
              userId,
            },
          },
        },
      ],
    },
    orderBy: [{ numero: 'desc' }],
    include: {
      participants: {
        select: { nombre: true, createdAt: true },
        orderBy: [{ createdAt: 'asc' }],
      },
      photos: {
        select: { secureUrl: true, sortOrder: true, createdAt: true },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      },
    },
  })

  return asados.map(mapToAsado)
}

export async function getAsadoById(
  id: string,
  userId?: string,
  _client?: unknown,
  db: AsadosDbClient = prisma,
): Promise<Asado | undefined> {
  const asado = await db.asado.findFirst({
    where: userId
      ? {
          id,
          OR: [
            { ownerUserId: userId },
            {
              participants: {
                some: {
                  userId,
                },
              },
            },
          ],
        }
      : { id },
    include: {
      participants: {
        select: { nombre: true, createdAt: true },
        orderBy: [{ createdAt: 'asc' }],
      },
      photos: {
        select: { secureUrl: true, sortOrder: true, createdAt: true },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      },
    },
  })

  return asado ? mapToAsado(asado) : undefined
}

export async function getAsadoDetailById(
  id: string,
  userId?: string,
  _client?: unknown,
  db: AsadosDbClient = prisma,
): Promise<AsadoDetailRecord | undefined> {
  const asado = await db.asado.findFirst({
    where: userId
      ? {
          id,
          OR: [
            { ownerUserId: userId },
            {
              participants: {
                some: {
                  userId,
                },
              },
            },
          ],
        }
      : { id },
    include: {
      participants: {
        select: {
          id: true,
          nombre: true,
          normalizedName: true,
          userId: true,
          createdAt: true,
          updatedAt: true,
        },
        orderBy: [{ createdAt: 'asc' }],
      },
      photos: {
        select: { secureUrl: true, sortOrder: true, createdAt: true },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      },
    },
  })

  if (!asado) {
    return undefined
  }

  const [members, photosMeta, gastos] = await Promise.all([
    listAsadoMembers(id, db),
    listAsadoPhotos(id, db),
    listAsadoSplitExpenses(id, db),
  ])

  type DetailParticipant = (typeof asado.participants)[number]
  type DetailPhoto = (typeof photosMeta)[number]

  const linkedUserIds = asado.participants
    .map((participant: DetailParticipant) => participant.userId)
    .filter((userId: DetailParticipant['userId']): userId is string => Boolean(userId))

  const profiles = await getProfilesByUserIds(linkedUserIds)
  type LinkedProfile = (typeof profiles)[number]
  const profilesByUserId = new Map<string, LinkedProfile>(
    profiles.map((profile: LinkedProfile) => [profile.userId, profile]),
  )

  const linkedDivision = await db.division.findFirst({
    where: { asadoId: id },
    orderBy: [{ createdAt: 'desc' }],
    include: {
      participantes: {
        select: {
          id: true,
          nombre: true,
          monto: true,
        },
        orderBy: [{ createdAt: 'asc' }],
      },
    },
  })

  type LinkedDivision = NonNullable<typeof linkedDivision>

  return {
    ...mapToAsado(asado),
    participants: asado.participants.map((participant: DetailParticipant) => {
      const profile = participant.userId ? profilesByUserId.get(participant.userId) : null

      return {
        id: participant.id,
        nombre: participant.nombre,
        normalizedName: participant.normalizedName,
        userId: participant.userId,
        linkedUsername: profile?.username ?? null,
        linkedNombre: profile?.nombre ?? null,
        createdAt: participant.createdAt.toISOString(),
        updatedAt: participant.updatedAt.toISOString(),
      }
    }),
    members,
    photosMeta: photosMeta.map((photo: DetailPhoto) => ({
      id: photo.id,
      publicId: photo.cloudinaryPublicId,
      assetId: photo.cloudinaryAssetId,
      secureUrl: photo.secureUrl,
      uploadedByUserId: photo.uploadedByUserId,
      uploadedByParticipantId: photo.uploadedByParticipantId,
      resourceType: photo.resourceType,
      format: photo.format,
      width: photo.width,
      height: photo.height,
      bytes: photo.bytes,
      originalFilename: photo.originalFilename,
      sortOrder: photo.sortOrder,
      createdAt: photo.createdAt.toISOString(),
      updatedAt: photo.updatedAt.toISOString(),
    })),
    gastos,
    linkedDivision: linkedDivision
      ? {
          id: linkedDivision.id,
          nombre: linkedDivision.nombre,
          total: Number(linkedDivision.total),
          createdAt: linkedDivision.createdAt.toISOString(),
          asadoId: linkedDivision.asadoId ?? undefined,
          participantes: linkedDivision.participantes.map((participante: LinkedDivision['participantes'][number]) => ({
            id: participante.id,
            nombre: participante.nombre,
            monto: Number(participante.monto),
          })),
        }
      : undefined,
  }
}

export async function getNextNumero(userId?: string, _client?: unknown, db: AsadosDbClient = prisma): Promise<number> {
  if (!userId) {
    return 1
  }

  const lastAsado = await db.asado.findFirst({
    where: { ownerUserId: userId },
    orderBy: [{ numero: 'desc' }],
    select: { numero: true },
  })

  return (lastAsado?.numero ?? 0) + 1
}

export async function saveAsado(
  asado: Asado,
  ownerId?: string,
  _client?: unknown,
  db: AsadosDbClient = prisma,
): Promise<void> {
  await db.$transaction(async (tx: Prisma.TransactionClient) => {
    await tx.asado.create({
      data: {
        id: asado.id,
        numero: asado.numero,
        fecha: new Date(asado.fecha),
        lugar: asado.lugar,
        notas: asado.notas ?? null,
        montoTotal: asado.montoTotal,
        ownerUserId: ownerId ?? null,
      },
    })

    await syncAsadoParticipants(asado.id, asado.asistentes, tx)
  })
}

export async function updateAsado(updatedAsado: Asado, _client?: unknown, db: AsadosDbClient = prisma): Promise<void> {
  await db.$transaction(async (tx: Prisma.TransactionClient) => {
    const existing = await tx.asado.findUnique({
      where: { id: updatedAsado.id },
      select: { id: true },
    })

    if (!existing) {
      throw new Error('El asado que intentás actualizar ya no existe')
    }

    await tx.asado.update({
      where: { id: updatedAsado.id },
      data: {
        numero: updatedAsado.numero,
        fecha: new Date(updatedAsado.fecha),
        lugar: updatedAsado.lugar,
        notas: updatedAsado.notas ?? null,
        montoTotal: updatedAsado.montoTotal,
      },
    })

    await syncAsadoParticipants(updatedAsado.id, updatedAsado.asistentes, tx)
  })
}

export async function deleteAsado(id: string, _client?: unknown, db: AsadosDbClient = prisma): Promise<void> {
  await db.asado.delete({
    where: { id },
  })
}

export async function getGastos(asadoId: string, _client?: unknown, db: AsadosDbClient = prisma) {
  return listAsadoSplitExpenses(asadoId, db)
}

export async function saveGastos(
  asadoId: string,
  gastos: { nombre: string; monto: number }[],
  _client?: unknown,
  db: AsadosDbClient = prisma,
): Promise<void> {
  await saveAsadoSplitExpenses({
    asadoId,
    gastos,
  }, db)
}

export async function getNombresAsistentes(_client?: unknown, db: AsadosDbClient = prisma): Promise<string[]> {
  const participants = await db.asadoParticipant.findMany({
    select: { nombre: true },
    orderBy: [{ nombre: 'asc' }],
    take: 500,
  })

  const seen = new Set<string>()

  return participants
    .map((participant: (typeof participants)[number]) => participant.nombre)
    .filter((nombre: string) => {
      const key = nombre.toLowerCase()
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
}

export async function getLugaresAsados(_client?: unknown, db: AsadosDbClient = prisma): Promise<string[]> {
  const asados = await db.asado.findMany({
    select: { lugar: true },
    orderBy: [{ lugar: 'asc' }],
    take: 500,
  })

  const seen = new Set<string>()

  return asados
    .map((asado: (typeof asados)[number]) => asado.lugar)
    .filter((lugar: string) => {
      const key = lugar.toLowerCase()
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
}
