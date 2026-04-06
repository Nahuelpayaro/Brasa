import 'server-only'

import { prisma } from '@/lib/prisma'
import type { Division } from '@/lib/types'

type DivisionesDbClient = typeof prisma

export async function getDivisiones(userId?: string, _client?: unknown, db: DivisionesDbClient = prisma): Promise<Division[]> {
  const divisiones = await db.division.findMany({
    where: userId ? { createdByUserId: userId } : undefined,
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

  type DivisionRecord = (typeof divisiones)[number]

  return divisiones.map((division: DivisionRecord) => ({
    id: division.id,
    nombre: division.nombre,
    total: Number(division.total),
    createdAt: division.createdAt.toISOString(),
    asadoId: division.asadoId ?? undefined,
    participantes: division.participantes.map((participante: DivisionRecord['participantes'][number]) => ({
      id: participante.id,
      nombre: participante.nombre,
      monto: Number(participante.monto),
    })),
  }))
}

export async function saveDivision(
  input: {
    nombre: string
    total: number
    asadoId?: string
    participantes: { nombre: string; monto: number }[]
  },
  userId?: string,
  _client?: unknown,
  db: DivisionesDbClient = prisma,
): Promise<void> {
  await db.division.create({
    data: {
      nombre: input.nombre,
      total: input.total,
      asadoId: input.asadoId ?? null,
      createdByUserId: userId ?? null,
      participantes: {
        create: input.participantes.map((participante) => ({
          nombre: participante.nombre,
          monto: participante.monto,
        })),
      },
    },
  })
}

export async function updateDivision(
  id: string,
  input: {
    nombre: string
    total: number
    participantes: { id?: string; nombre: string; monto: number }[]
  },
  userId?: string,
  _client?: unknown,
  db: DivisionesDbClient = prisma,
): Promise<void> {
  const existing = await db.division.findFirst({
    where: {
      id,
      ...(userId ? { createdByUserId: userId } : {}),
    },
    select: { id: true },
  })

  if (!existing) {
    throw new Error('División no encontrada')
  }

  await db.$transaction(async (tx: typeof prisma) => {
    await tx.division.update({
      where: { id },
      data: {
        nombre: input.nombre,
        total: input.total,
      },
    })

    await tx.divisionParticipant.deleteMany({
      where: { divisionId: id },
    })

    if (input.participantes.length === 0) {
      return
    }

    await tx.divisionParticipant.createMany({
      data: input.participantes.map((participante) => ({
        divisionId: id,
        nombre: participante.nombre,
        monto: participante.monto,
      })),
    })
  })
}

export async function deleteDivision(id: string, userId?: string, _client?: unknown, db: DivisionesDbClient = prisma): Promise<void> {
  const existing = await db.division.findFirst({
    where: {
      id,
      ...(userId ? { createdByUserId: userId } : {}),
    },
    select: { id: true },
  })

  if (!existing) {
    throw new Error('División no encontrada')
  }

  await db.division.delete({
    where: { id },
  })
}
