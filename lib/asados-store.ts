import type { Asado, EstadisticasData } from './types'
import { supabase } from './supabase'

// Maps a Supabase row (with embedded asistentes and gastos) to the Asado interface
function mapToAsado(row: {
  id: string
  numero: number
  fecha: string
  lugar: string
  notas: string | null
  fotos: string[] | string | null
  monto_total: number
  created_at: string
  asistentes: { nombre: string }[]
}): Asado {
  let fotos: string[] = []
  if (Array.isArray(row.fotos)) {
    fotos = row.fotos
  } else if (typeof row.fotos === 'string' && row.fotos) {
    try {
      const parsed = JSON.parse(row.fotos)
      fotos = Array.isArray(parsed) ? parsed : []
    } catch {
      fotos = []
    }
  }

  return {
    id: row.id,
    numero: row.numero,
    fecha: row.fecha,
    lugar: row.lugar,
    notas: row.notas ?? undefined,
    fotos,
    createdAt: row.created_at,
    asistentes: Array.isArray(row.asistentes) ? row.asistentes.map((a) => a.nombre) : [],
    montoTotal: row.monto_total ?? 0,
  }
}

export async function getAsados(): Promise<Asado[]> {
  const { data, error } = await supabase
    .from('asados')
    .select('*, asistentes(nombre)')
    .order('numero', { ascending: false })

  if (error) throw error
  return (data ?? []).map(mapToAsado)
}

export async function getAsadoById(id: string): Promise<Asado | undefined> {
  const { data, error } = await supabase
    .from('asados')
    .select('*, asistentes(nombre)')
    .eq('id', id)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return undefined // not found
    throw error
  }
  return mapToAsado(data)
}

export async function getNextNumero(): Promise<number> {
  const { data, error } = await supabase
    .from('asados')
    .select('numero')
    .order('numero', { ascending: false })
    .limit(1)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return 1 // table empty
    throw error
  }
  return (data?.numero ?? 0) + 1
}

export async function saveAsado(asado: Asado): Promise<void> {
  const { error: asadoError } = await supabase.from('asados').insert({
    id: asado.id,
    numero: asado.numero,
    fecha: asado.fecha,
    lugar: asado.lugar,
    notas: asado.notas ?? null,
    fotos: asado.fotos,
    monto_total: asado.montoTotal,
    created_at: asado.createdAt,
  })
  if (asadoError) throw asadoError

  if (asado.asistentes.length > 0) {
    const { error: asistentesError } = await supabase.from('asistentes').insert(
      asado.asistentes.map((nombre) => ({ asado_id: asado.id, nombre }))
    )
    if (asistentesError) throw asistentesError
  }
}

export async function updateAsado(updatedAsado: Asado): Promise<void> {
  const { error: asadoError } = await supabase
    .from('asados')
    .update({
      numero: updatedAsado.numero,
      fecha: updatedAsado.fecha,
      lugar: updatedAsado.lugar,
      notas: updatedAsado.notas ?? null,
      fotos: updatedAsado.fotos,
      monto_total: updatedAsado.montoTotal,
    })
    .eq('id', updatedAsado.id)
  if (asadoError) throw asadoError

  // Replace asistentes: delete existing then re-insert
  const { error: deleteError } = await supabase
    .from('asistentes')
    .delete()
    .eq('asado_id', updatedAsado.id)
  if (deleteError) throw deleteError

  if (updatedAsado.asistentes.length > 0) {
    const { error: asistentesError } = await supabase.from('asistentes').insert(
      updatedAsado.asistentes.map((nombre) => ({ asado_id: updatedAsado.id, nombre }))
    )
    if (asistentesError) throw asistentesError
  }
}

export async function deleteAsado(id: string): Promise<void> {
  // asistentes and gastos have CASCADE DELETE configured on the FK.
  // If for any reason they need to be deleted explicitly, errors are now propagated.
  const { error: asistentesError } = await supabase.from('asistentes').delete().eq('asado_id', id)
  if (asistentesError) throw asistentesError

  const { error: gastosError } = await supabase.from('gastos').delete().eq('asado_id', id)
  if (gastosError) throw gastosError

  const { error } = await supabase.from('asados').delete().eq('id', id)
  if (error) throw error
}

export async function getGastos(asadoId: string): Promise<{ id: string; nombre: string; monto_total: number }[]> {
  const { data, error } = await supabase
    .from('gastos')
    .select('id, nombre, monto_total')
    .eq('asado_id', asadoId)
  if (error) throw error
  return data ?? []
}

export async function saveGastos(asadoId: string, gastos: { nombre: string; monto: number }[]): Promise<void> {
  const { error: deleteError } = await supabase.from('gastos').delete().eq('asado_id', asadoId)
  if (deleteError) throw deleteError

  if (gastos.length > 0) {
    const { error } = await supabase.from('gastos').insert(
      gastos.map((g) => ({ asado_id: asadoId, nombre: g.nombre, monto_total: g.monto }))
    )
    if (error) throw error
  }
}

export async function buscarAsistentes(query: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('asistentes')
    .select('nombre')
    .ilike('nombre', `%${query}%`)
    .limit(50)

  if (error) return []

  const vistos = new Set<string>()
  const resultado: string[] = []
  for (const row of data ?? []) {
    const key = row.nombre.toLowerCase()
    if (!vistos.has(key)) {
      vistos.add(key)
      resultado.push(row.nombre)
      if (resultado.length >= 5) break
    }
  }
  return resultado
}

export async function buscarLugares(query: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('asados')
    .select('lugar')
    .ilike('lugar', `%${query}%`)
    .limit(50)

  if (error) return []

  const vistos = new Set<string>()
  const resultado: string[] = []
  for (const row of data ?? []) {
    const key = row.lugar.toLowerCase()
    if (!vistos.has(key)) {
      vistos.add(key)
      resultado.push(row.lugar)
      if (resultado.length >= 5) break
    }
  }
  return resultado
}

export async function getEstadisticas(): Promise<EstadisticasData> {
  const asados = await getAsados()

  if (asados.length === 0) {
    return {
      totalAsados: 0,
      gastoTotal: 0,
      gastoPromedio: 0,
      promedioAsistentes: 0,
      rankingAsistentes: [],
    }
  }

  const gastoTotal = asados.reduce((sum, a) => sum + a.montoTotal, 0)
  const totalAsistentes = asados.reduce((sum, a) => sum + a.asistentes.length, 0)

  const conteoAsistentes: Record<string, number> = {}
  asados.forEach((asado) => {
    asado.asistentes.forEach((nombre) => {
      const nombreNormalizado = nombre.trim().toLowerCase()
      conteoAsistentes[nombreNormalizado] = (conteoAsistentes[nombreNormalizado] || 0) + 1
    })
  })

  const rankingAsistentes = Object.entries(conteoAsistentes)
    .map(([nombre, cantidad]) => ({
      nombre: nombre.charAt(0).toUpperCase() + nombre.slice(1),
      cantidad,
    }))
    .sort((a, b) => b.cantidad - a.cantidad)

  return {
    totalAsados: asados.length,
    gastoTotal,
    gastoPromedio: gastoTotal / asados.length,
    promedioAsistentes: totalAsistentes / asados.length,
    rankingAsistentes,
  }
}
