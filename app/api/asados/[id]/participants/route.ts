import { NextResponse } from 'next/server'
import { z } from 'zod'

import {
  assertAsadoOwner,
  createAsadoParticipant,
  listAsadoParticipants,
} from '@/lib/asado-participants-repository'
import { requireAuth } from '@/lib/auth/server'
import { getErrorMessage } from '@/lib/utils'

const createParticipantSchema = z.object({
  nombre: z.string().trim().min(1).max(80),
  userId: z.string().trim().min(1).optional(),
})

function toParticipantResponse(participant: {
  id: string
  asadoId: string
  nombre: string
  normalizedName: string | null
  userId: string | null
  createdAt: Date
}) {
  return {
    id: participant.id,
    asadoId: participant.asadoId,
    nombre: participant.nombre,
    normalizedName: participant.normalizedName,
    userId: participant.userId,
    createdAt: participant.createdAt.toISOString(),
  }
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireAuth()
    const { id } = await params
    await assertAsadoOwner(id, user.id)

    const participants = await listAsadoParticipants(id)

    return NextResponse.json({
      participants: participants.map(toParticipantResponse),
    })
  } catch (error) {
    const message = getErrorMessage(error, 'Error al cargar participantes')

    if (message === 'No autenticado') {
      return NextResponse.json({ error: message }, { status: 401 })
    }

    if (message === 'Solo el dueño puede gestionar participantes') {
      return NextResponse.json({ error: message }, { status: 403 })
    }

    if (message === 'Asado no encontrado en Prisma') {
      return NextResponse.json({ error: message }, { status: 404 })
    }

    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireAuth()
    const { id } = await params
    await assertAsadoOwner(id, user.id)

    const payload = createParticipantSchema.parse(await request.json())
    const participant = await createAsadoParticipant({
      asadoId: id,
      nombre: payload.nombre,
      userId: payload.userId,
    })

    return NextResponse.json({ participant: toParticipantResponse(participant) })
  } catch (error) {
    const message = getErrorMessage(error, 'Error al crear participante')

    if (message === 'No autenticado') {
      return NextResponse.json({ error: message }, { status: 401 })
    }

    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues[0]?.message ?? message }, { status: 400 })
    }

    if (message === 'Solo el dueño puede gestionar participantes') {
      return NextResponse.json({ error: message }, { status: 403 })
    }

    if (message === 'Asado no encontrado en Prisma') {
      return NextResponse.json({ error: message }, { status: 404 })
    }

    if (
      message === 'Nombre inválido' ||
      message === 'Ese participante ya existe en el asado' ||
      message === 'Ese usuario ya está asociado a un participante en este asado'
    ) {
      return NextResponse.json({ error: message }, { status: 400 })
    }

    return NextResponse.json({ error: message }, { status: 500 })
  }
}
