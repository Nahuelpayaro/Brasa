import 'server-only'

import { prisma } from '@/lib/prisma'
import { normalizarNombre } from '@/lib/utils'

type GastoDbClient = Pick<typeof prisma, 'gasto' | 'asadoParticipant'>

function normalizeExpenseParticipantName(nombre: string) {
  return normalizarNombre(nombre).toLowerCase()
}

export async function listAsadoSplitExpenses(asadoId: string, db: GastoDbClient = prisma) {
  const gastos = await db.gasto.findMany({
    where: {
      asadoId,
      ownerParticipantId: { not: null },
    },
    orderBy: [{ createdAt: 'asc' }],
    select: {
      id: true,
      nombre: true,
      montoTotal: true,
      ownerParticipant: {
        select: {
          nombre: true,
        },
      },
    },
  })

  return gastos.map((gasto: (typeof gastos)[number]) => ({
    id: gasto.id,
    nombre: gasto.ownerParticipant?.nombre ?? gasto.nombre,
    monto_total: Number(gasto.montoTotal),
  }))
}

export async function saveAsadoSplitExpenses(
  input: {
    asadoId: string
    gastos: { nombre: string; monto: number }[]
    createdByUserId?: string | null
  },
  db: GastoDbClient = prisma,
) {
  const participants = await db.asadoParticipant.findMany({
    where: { asadoId: input.asadoId },
    select: {
      id: true,
      nombre: true,
      normalizedName: true,
    },
  })

  const participantsByName = new Map(
    participants.map((participant: (typeof participants)[number]) => [
      participant.normalizedName ?? normalizeExpenseParticipantName(participant.nombre),
      participant,
    ]),
  )

  type ParticipantRecord = (typeof participants)[number]

  const normalizedInput = input.gastos.map((gasto) => ({
    ...gasto,
    normalizedName: normalizeExpenseParticipantName(gasto.nombre),
  }))

  const seen = new Set<string>()

  for (const gasto of normalizedInput) {
    if (seen.has(gasto.normalizedName)) {
      throw new Error(`Hay nombres repetidos en los gastos: ${gasto.nombre}`)
    }

    seen.add(gasto.normalizedName)

    if (!participantsByName.has(gasto.normalizedName)) {
      throw new Error(`No existe un participante para ${gasto.nombre}`)
    }
  }

  await prisma.$transaction(async (tx: typeof prisma) => {
    await tx.gasto.deleteMany({
      where: {
        asadoId: input.asadoId,
      },
    })

    if (normalizedInput.length === 0) {
      return
    }

    await Promise.all(
      normalizedInput.map((gasto) => {
        const participant = participantsByName.get(gasto.normalizedName)

        if (!participant) {
          throw new Error(`No existe un participante para ${gasto.nombre}`)
        }

        const typedParticipant = participant as ParticipantRecord

        return tx.gasto.create({
          data: {
            asadoId: input.asadoId,
            ownerParticipantId: typedParticipant.id,
            createdByUserId: input.createdByUserId ?? null,
            nombre: typedParticipant.nombre,
            montoTotal: gasto.monto,
          },
        })
      }),
    )
  })
}

export async function getParticipantExpense(
  input: { asadoId: string; participantId: string },
  db: GastoDbClient = prisma,
) {
  return db.gasto.findFirst({
    where: {
      asadoId: input.asadoId,
      ownerParticipantId: input.participantId,
    },
    orderBy: [{ createdAt: 'asc' }],
  })
}

export async function upsertParticipantExpense(
  input: {
    asadoId: string
    participantId: string
    createdByUserId?: string | null
    nombre?: string | null
    descripcion?: string | null
    montoTotal: number
  },
  db: GastoDbClient = prisma,
) {
  const participant = await db.asadoParticipant.findUnique({
    where: { id: input.participantId },
    select: {
      id: true,
      asadoId: true,
      nombre: true,
    },
  })

  if (!participant || participant.asadoId !== input.asadoId) {
    throw new Error('Participante no válido para este gasto')
  }

  const existingExpense = await getParticipantExpense(
    {
      asadoId: input.asadoId,
      participantId: input.participantId,
    },
    db,
  )

  if (existingExpense) {
    const nombre = input.nombre?.trim() || existingExpense.nombre
    const descripcion = input.descripcion === undefined ? existingExpense.descripcion : input.descripcion?.trim() || null

    return db.gasto.update({
      where: { id: existingExpense.id },
      data: {
        nombre,
        descripcion,
        montoTotal: input.montoTotal,
        createdByUserId: input.createdByUserId ?? existingExpense.createdByUserId,
      },
    })
  }

  const nombre = input.nombre?.trim() || participant.nombre
  const descripcion = input.descripcion?.trim() || null

  return db.gasto.create({
    data: {
      asadoId: input.asadoId,
      ownerParticipantId: input.participantId,
      createdByUserId: input.createdByUserId ?? null,
      nombre,
      descripcion,
      montoTotal: input.montoTotal,
    },
  })
}
