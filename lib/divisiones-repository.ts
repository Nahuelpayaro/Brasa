import { supabase } from '@/lib/supabase'
import type { Division } from '@/lib/types'
import type { SupabaseClient } from '@supabase/supabase-js'

type Client = SupabaseClient

export async function getDivisiones(client: Client = supabase): Promise<Division[]> {
  const { data, error } = await client
    .from('divisiones')
    .select('id, nombre, total, created_at, asado_id, division_participantes(id, nombre, monto)')
    .order('created_at', { ascending: false })

  if (error) throw error

  return (data ?? []).map((division) => ({
    id: division.id,
    nombre: division.nombre,
    total: division.total ?? 0,
    createdAt: division.created_at,
    asadoId: division.asado_id ?? undefined,
    participantes: (division.division_participantes ?? []).map((participante) => ({
      id: participante.id,
      nombre: participante.nombre,
      monto: participante.monto,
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
  client: Client = supabase
): Promise<void> {
  const divisionId = crypto.randomUUID()

  const { error: divisionError } = await client.from('divisiones').insert({
    id: divisionId,
    nombre: input.nombre,
    total: input.total,
    asado_id: input.asadoId ?? null,
  })

  if (divisionError) throw divisionError

  if (input.participantes.length === 0) return

  const { error: participantesError } = await client.from('division_participantes').insert(
    input.participantes.map((participante) => ({
      division_id: divisionId,
      nombre: participante.nombre,
      monto: participante.monto,
    }))
  )

  if (!participantesError) return

  await client.from('divisiones').delete().eq('id', divisionId)
  throw participantesError
}

export async function updateDivision(
  id: string,
  input: {
    nombre: string
    total: number
    participantes: { id?: string; nombre: string; monto: number }[]
  },
  client: Client = supabase
): Promise<void> {
  // Update division
  const { error: divisionError } = await client
    .from('divisiones')
    .update({ nombre: input.nombre, total: input.total })
    .eq('id', id)

  if (divisionError) throw divisionError

  // Delete old participantes
  const { error: deleteError } = await client.from('division_participantes').delete().eq('division_id', id)
  if (deleteError) throw deleteError

  // Insert new participantes
  if (input.participantes.length > 0) {
    const { error: participantesError } = await client.from('division_participantes').insert(
      input.participantes.map((participante) => ({
        division_id: id,
        nombre: participante.nombre,
        monto: participante.monto,
      }))
    )
    if (participantesError) throw participantesError
  }
}

export async function deleteDivision(id: string, client: Client = supabase): Promise<void> {
  // Delete participantes first
  const { error: participantesError } = await client.from('division_participantes').delete().eq('division_id', id)
  if (participantesError) throw participantesError

  // Delete division
  const { error: divisionError } = await client.from('divisiones').delete().eq('id', id)
  if (divisionError) throw divisionError
}
