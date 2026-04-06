import { NextResponse } from 'next/server'

import { requireAsadoAccess, requireAsadoOwnerAccess } from '@/lib/asado-access'
import { addAsadoMemberByUsername, listAsadoMembers, removeAsadoMemberByUserId } from '@/lib/asado-members-repository'
import { getErrorMessage } from '@/lib/utils'

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    await requireAsadoAccess(id)
    const members = await listAsadoMembers(id)

    return NextResponse.json({ members })
  } catch (error) {
    const message = getErrorMessage(error, 'Error al cargar miembros')

    if (message === 'Asado no encontrado en Prisma') {
      return NextResponse.json({ error: message }, { status: 404 })
    }

    if (message === 'Sin acceso al asado') {
      return NextResponse.json({ error: message }, { status: 403 })
    }

    return NextResponse.json({ error: getErrorMessage(error, 'Error al cargar miembros') }, { status: 500 })
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const ownerAccess = await requireAsadoOwnerAccess(id)

    const { username } = await req.json() as { username: string }
    const member = await addAsadoMemberByUsername({
      asadoId: id,
      ownerUserId: ownerAccess.authUser!.id,
      username,
    })

    return NextResponse.json({
      ok: true,
      member,
    })
  } catch (error) {
    const message = getErrorMessage(error, 'Error al invitar')

    if (message === 'Asado no encontrado en Prisma') {
      return NextResponse.json({ error: message }, { status: 404 })
    }

    if (message === 'Solo el dueño puede acceder a esta operación') {
      return NextResponse.json({ error: 'Solo el dueño puede invitar' }, { status: 403 })
    }

    if (
      message === 'Usuario no encontrado' ||
      message === 'No podés invitarte a vos mismo' ||
      message === 'Ya es miembro de este asado'
    ) {
      return NextResponse.json({ error: message }, { status: message === 'Usuario no encontrado' ? 404 : 400 })
    }

    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    await requireAsadoOwnerAccess(id)

    const { userId } = await req.json() as { userId: string }
    await removeAsadoMemberByUserId({ asadoId: id, userId })

    return NextResponse.json({ ok: true })
  } catch (error) {
    const message = getErrorMessage(error, 'Error al quitar miembro')

    if (message === 'Asado no encontrado en Prisma') {
      return NextResponse.json({ error: message }, { status: 404 })
    }

    if (message === 'Solo el dueño puede acceder a esta operación') {
      return NextResponse.json({ error: 'Solo el dueño puede quitar miembros' }, { status: 403 })
    }

    if (message === 'Miembro no encontrado') {
      return NextResponse.json({ error: message }, { status: 404 })
    }

    return NextResponse.json({ error: message }, { status: 500 })
  }
}
