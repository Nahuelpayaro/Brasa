import 'server-only'

import { prisma } from '@/lib/prisma'
import { normalizarNombre } from '@/lib/utils'

type ParticipantsDbClient = Pick<typeof prisma, 'asadoParticipant' | 'asado'>

export async function listAsadoParticipants(asadoId: string, db: ParticipantsDbClient = prisma) {
  return db.asadoParticipant.findMany({
    where: { asadoId },
    orderBy: [{ createdAt: 'asc' }],
  })
}

export async function createAsadoParticipant(
  input: { asadoId: string; nombre: string; userId?: string | null },
  db: ParticipantsDbClient = prisma,
) {
  const nombre = normalizarNombre(input.nombre)

  if (!nombre) {
    throw new Error('Nombre inválido')
  }

  const normalizedName = nombre.toLowerCase()

  const existingByName = await db.asadoParticipant.findFirst({
    where: {
      asadoId: input.asadoId,
      normalizedName,
    },
  })

  if (existingByName) {
    throw new Error('Ese participante ya existe en el asado')
  }

  if (input.userId) {
    const existingByUser = await db.asadoParticipant.findFirst({
      where: {
        asadoId: input.asadoId,
        userId: input.userId,
      },
    })

    if (existingByUser) {
      throw new Error('Ese usuario ya está asociado a un participante en este asado')
    }
  }

  return db.asadoParticipant.create({
    data: {
      asadoId: input.asadoId,
      nombre,
      normalizedName,
      userId: input.userId ?? null,
    },
  })
}

export async function getAsadoParticipantById(participantId: string, db: ParticipantsDbClient = prisma) {
  return db.asadoParticipant.findUnique({
    where: { id: participantId },
  })
}

export async function getAsadoParticipantByUserId(
  input: { asadoId: string; userId: string },
  db: ParticipantsDbClient = prisma,
) {
  return db.asadoParticipant.findFirst({
    where: {
      asadoId: input.asadoId,
      userId: input.userId,
    },
  })
}

export async function assertAsadoExists(asadoId: string, db: ParticipantsDbClient = prisma) {
  const asado = await db.asado.findUnique({
    where: { id: asadoId },
    select: { id: true, ownerUserId: true, lugar: true, fecha: true, numero: true },
  })

  if (!asado) {
    throw new Error('Asado no encontrado en Prisma')
  }

  return asado
}

export async function assertAsadoOwner(asadoId: string, userId: string, db: ParticipantsDbClient = prisma) {
  const asado = await assertAsadoExists(asadoId, db)

  if (asado.ownerUserId !== userId) {
    throw new Error('Solo el dueño puede gestionar participantes')
  }

  return asado
}
