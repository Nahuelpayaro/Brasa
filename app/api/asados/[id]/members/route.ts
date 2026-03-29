import { NextResponse } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase-server'
import { getErrorMessage } from '@/lib/utils'

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const supabase = await createSupabaseServerClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'No autenticado' }, { status: 401 })

    const { data, error } = await supabase
      .from('asado_members')
      .select('user_id, joined_at, profiles(nombre, username)')
      .eq('asado_id', id)

    if (error) throw error

    const members = (data ?? []).map((row) => {
      const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles
      return {
        userId: row.user_id as string,
        nombre: (profile as { nombre: string; username: string } | null)?.nombre ?? '',
        username: (profile as { nombre: string; username: string } | null)?.username ?? '',
        joinedAt: row.joined_at as string,
      }
    })

    return NextResponse.json({ members })
  } catch (error) {
    return NextResponse.json({ error: getErrorMessage(error, 'Error al cargar miembros') }, { status: 500 })
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const supabase = await createSupabaseServerClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'No autenticado' }, { status: 401 })

    const { data: asado } = await supabase
      .from('asados')
      .select('owner_id')
      .eq('id', id)
      .single()

    if (!asado || asado.owner_id !== user.id) {
      return NextResponse.json({ error: 'Solo el dueño puede invitar' }, { status: 403 })
    }

    const { username } = await req.json() as { username: string }

    const { data: profile } = await supabase
      .from('profiles')
      .select('id, nombre, username')
      .eq('username', username.toLowerCase().trim())
      .single()

    if (!profile) {
      return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 })
    }

    if (profile.id === user.id) {
      return NextResponse.json({ error: 'No podés invitarte a vos mismo' }, { status: 400 })
    }

    const { data: existing } = await supabase
      .from('asado_members')
      .select('user_id')
      .eq('asado_id', id)
      .eq('user_id', profile.id)
      .maybeSingle()

    if (existing) {
      return NextResponse.json({ error: 'Ya es miembro de este asado' }, { status: 400 })
    }

    const { error } = await supabase.from('asado_members').insert({
      asado_id: id,
      user_id: profile.id,
      invited_by: user.id,
    })

    if (error) throw error

    return NextResponse.json({
      ok: true,
      member: { userId: profile.id, nombre: profile.nombre, username: profile.username, joinedAt: new Date().toISOString() },
    })
  } catch (error) {
    return NextResponse.json({ error: getErrorMessage(error, 'Error al invitar') }, { status: 500 })
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const supabase = await createSupabaseServerClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'No autenticado' }, { status: 401 })

    const { data: asado } = await supabase
      .from('asados')
      .select('owner_id')
      .eq('id', id)
      .single()

    if (!asado || asado.owner_id !== user.id) {
      return NextResponse.json({ error: 'Solo el dueño puede quitar miembros' }, { status: 403 })
    }

    const { userId } = await req.json() as { userId: string }

    const { error } = await supabase
      .from('asado_members')
      .delete()
      .eq('asado_id', id)
      .eq('user_id', userId)

    if (error) throw error

    return NextResponse.json({ ok: true })
  } catch (error) {
    return NextResponse.json({ error: getErrorMessage(error, 'Error al quitar miembro') }, { status: 500 })
  }
}
