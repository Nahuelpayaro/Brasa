import { supabase } from '@/lib/supabase'
import type { Division } from '@/lib/types'

export async function getDivisiones(): Promise<Division[]> {
  const { data, error } = await supabase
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

export async function saveDivision(input: {
  nombre: string
  total: number
  asadoId?: string
  participantes: { nombre: string; monto: number }[]
}): Promise<void> {
  const divisionId = crypto.randomUUID()

  const { error: divisionError } = await supabase.from('divisiones').insert({
    id: divisionId,
    nombre: input.nombre,
    total: input.total,
    asado_id: input.asadoId ?? null,
  })

  if (divisionError) throw divisionError

  if (input.participantes.length === 0) return

  const { error: participantesError } = await supabase.from('division_participantes').insert(
    input.participantes.map((participante) => ({
      division_id: divisionId,
      nombre: participante.nombre,
      monto: participante.monto,
    }))
  )

  if (!participantesError) return

  await supabase.from('divisiones').delete().eq('id', divisionId)
  throw participantesError
}
