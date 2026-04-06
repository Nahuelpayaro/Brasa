import { NextResponse } from 'next/server'
import { z } from 'zod'

import { getParticipantExpense, upsertParticipantExpense } from '@/lib/gastos-prisma-repository'
import { resolveExpenseParticipantScope } from '@/lib/asado-access'
import { getErrorMessage } from '@/lib/utils'

const updateMyExpenseSchema = z.object({
  participantId: z.string().uuid().optional(),
  nombre: z.string().trim().min(1).max(80).optional(),
  descripcion: z.string().trim().max(240).nullable().optional(),
  montoTotal: z.number().finite().min(0).max(10_000_000),
})

function toExpenseResponse(expense: {
  id: string
  asadoId: string
  ownerParticipantId: string | null
  createdByUserId: string | null
  nombre: string
  descripcion: string | null
  montoTotal: { toString(): string }
  createdAt: Date
  updatedAt: Date
}) {
  return {
    id: expense.id,
    asadoId: expense.asadoId,
    ownerParticipantId: expense.ownerParticipantId,
    createdByUserId: expense.createdByUserId,
    nombre: expense.nombre,
    descripcion: expense.descripcion,
    montoTotal: Number(expense.montoTotal),
    createdAt: expense.createdAt.toISOString(),
    updatedAt: expense.updatedAt.toISOString(),
  }
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const { searchParams } = new URL(request.url)
    const participantId = searchParams.get('participantId')

    const { participant, context } = await resolveExpenseParticipantScope(id, { participantId })
    const expense = await getParticipantExpense({
      asadoId: id,
      participantId: participant.id,
    })

    return NextResponse.json({
      access: {
        role: context.role,
        participantId: participant.id,
      },
      expense: expense ? toExpenseResponse(expense) : null,
    })
  } catch (error) {
    return handleExpenseRouteError(error, 'Error al cargar gasto propio')
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const payload = updateMyExpenseSchema.parse(await request.json())
    const { participant, context } = await resolveExpenseParticipantScope(id, {
      participantId: payload.participantId,
    })

    const expense = await upsertParticipantExpense({
      asadoId: id,
      participantId: participant.id,
      createdByUserId: context.authUser?.id ?? null,
      nombre: payload.nombre,
      descripcion: payload.descripcion,
      montoTotal: payload.montoTotal,
    })

    return NextResponse.json({
      access: {
        role: context.role,
        participantId: participant.id,
      },
      expense: toExpenseResponse(expense),
    })
  } catch (error) {
    return handleExpenseRouteError(error, 'Error al guardar gasto propio')
  }
}

function handleExpenseRouteError(error: unknown, fallback: string) {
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

  if (
    message === 'Sin acceso al asado' ||
    message === 'Sin permiso para editar gasto propio' ||
    message === 'No podés editar el gasto de otro participante'
  ) {
    return NextResponse.json({ error: message }, { status: 403 })
  }

  if (
    message === 'participantId es requerido para el dueño en este endpoint' ||
    message === 'Participante no válido para este asado' ||
    message === 'Participante no válido para este gasto'
  ) {
    return NextResponse.json({ error: message }, { status: 400 })
  }

  return NextResponse.json({ error: message }, { status: 500 })
}
