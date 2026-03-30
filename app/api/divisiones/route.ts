import { NextResponse } from 'next/server'
import { getDivisiones, saveDivision, updateDivision, deleteDivision } from '@/lib/divisiones-repository'
import { divisionWriteSchema } from '@/lib/server-operation-schemas'
import { createSupabaseServerClient } from '@/lib/supabase-server'
import { getCurrentUser, setAuthUser } from '@/lib/auth/server'
import { getErrorMessage } from '@/lib/utils'

export async function GET() {
  try {
    const user = await getCurrentUser()
    if (user) {
      await setAuthUser(user.id)
    }
    const supabase = await createSupabaseServerClient()
    const divisiones = await getDivisiones(supabase)
    return NextResponse.json(divisiones)
  } catch (error) {
    return NextResponse.json(
      { error: getErrorMessage(error, 'No pudimos obtener las divisiones') },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'No autenticado' }, { status: 401 })
    }

    await setAuthUser(user.id)
    const supabase = await createSupabaseServerClient()
    const payload = divisionWriteSchema.parse(await request.json())
    await saveDivision(payload, supabase)
    return NextResponse.json({ ok: true })
  } catch (error) {
    return NextResponse.json(
      { error: getErrorMessage(error, 'No pudimos guardar la división') },
      { status: 400 }
    )
  }
}

export async function PUT(request: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'No autenticado' }, { status: 401 })
    }

    await setAuthUser(user.id)
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) {
      return NextResponse.json({ error: 'ID requerido' }, { status: 400 })
    }

    const supabase = await createSupabaseServerClient()
    const payload = divisionWriteSchema.parse(await request.json())
    await updateDivision(id, payload, supabase)
    return NextResponse.json({ ok: true })
  } catch (error) {
    return NextResponse.json(
      { error: getErrorMessage(error, 'No pudimos actualizar la división') },
      { status: 400 }
    )
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'No autenticado' }, { status: 401 })
    }

    await setAuthUser(user.id)
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    if (!id) {
      return NextResponse.json({ error: 'ID requerido' }, { status: 400 })
    }

    const supabase = await createSupabaseServerClient()
    await deleteDivision(id, supabase)
    return NextResponse.json({ ok: true })
  } catch (error) {
    return NextResponse.json(
      { error: getErrorMessage(error, 'No pudimos eliminar la división') },
      { status: 400 }
    )
  }
}
