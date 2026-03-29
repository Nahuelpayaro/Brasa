import { supabase as browserClient } from '@/lib/supabase'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Asado } from '@/lib/types'

type Client = SupabaseClient

interface AsistenteRow {
  nombre: string
}

interface GastoRow {
  id: string
  nombre: string
  monto_total: number
}

function mapToAsado(row: {
  id: string
  numero: number
  fecha: string
  lugar: string
  notas: string | null
  fotos: string[] | string | null
  monto_total: number
  created_at: string
  owner_id?: string | null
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
    montoTotal: row.monto_total ?? 0,
    createdAt: row.created_at,
    asistentes: Array.isArray(row.asistentes) ? row.asistentes.map((asistente) => asistente.nombre) : [],
    ownerId: row.owner_id ?? undefined,
  }
}

export async function getAsados(client: Client = browserClient): Promise<Asado[]> {
  const { data, error } = await client
    .from('asados')
    .select('*, asistentes(nombre)')
    .order('numero', { ascending: false })

  if (error) throw error
  return (data ?? []).map(mapToAsado)
}

export async function getAsadoById(id: string, client: Client = browserClient): Promise<Asado | undefined> {
  const { data, error } = await client
    .from('asados')
    .select('*, asistentes(nombre)')
    .eq('id', id)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return undefined
    throw error
  }

  return mapToAsado(data)
}

export async function getNextNumero(): Promise<number> {
  const { data, error } = await browserClient
    .from('asados')
    .select('numero')
    .order('numero', { ascending: false })
    .limit(1)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return 1
    throw error
  }

  return (data?.numero ?? 0) + 1
}

export async function saveAsado(asado: Asado, ownerId?: string): Promise<void> {
  const { error: asadoError } = await browserClient.from('asados').insert({
    id: asado.id,
    numero: asado.numero,
    fecha: asado.fecha,
    lugar: asado.lugar,
    notas: asado.notas ?? null,
    fotos: asado.fotos,
    monto_total: asado.montoTotal,
    created_at: asado.createdAt,
    owner_id: ownerId ?? null,
  })

  if (asadoError) throw asadoError

  if (asado.asistentes.length === 0) return

  const { error: asistentesError } = await browserClient
    .from('asistentes')
    .insert(asado.asistentes.map((nombre) => ({ asado_id: asado.id, nombre })))

  if (!asistentesError) return

  await browserClient.from('asados').delete().eq('id', asado.id)
  throw asistentesError
}

export async function updateAsado(updatedAsado: Asado): Promise<void> {
  const previousAsado = await getAsadoById(updatedAsado.id)
  if (!previousAsado) {
    throw new Error('El asado que intentás actualizar ya no existe')
  }

  const { data: asistentesPrevios, error: asistentesPreviosError } = await browserClient
    .from('asistentes')
    .select('nombre')
    .eq('asado_id', updatedAsado.id)

  if (asistentesPreviosError) throw asistentesPreviosError

  const { error: asadoError } = await browserClient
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

  const { error: deleteError } = await browserClient
    .from('asistentes')
    .delete()
    .eq('asado_id', updatedAsado.id)

  if (deleteError) {
    await restoreAsadoSnapshot(previousAsado, asistentesPrevios ?? [])
    throw deleteError
  }

  if (updatedAsado.asistentes.length === 0) return

  const { error: asistentesError } = await browserClient
    .from('asistentes')
    .insert(updatedAsado.asistentes.map((nombre) => ({ asado_id: updatedAsado.id, nombre })))

  if (!asistentesError) return

  await restoreAsadoSnapshot(previousAsado, asistentesPrevios ?? [])
  throw asistentesError
}

export async function deleteAsado(id: string): Promise<void> {
  const { error: asistentesError } = await browserClient.from('asistentes').delete().eq('asado_id', id)
  if (asistentesError) throw asistentesError

  const { error: gastosError } = await browserClient.from('gastos').delete().eq('asado_id', id)
  if (gastosError) throw gastosError

  const { error } = await browserClient.from('asados').delete().eq('id', id)
  if (error) throw error
}

export async function getGastos(asadoId: string): Promise<{ id: string; nombre: string; monto_total: number }[]> {
  const { data, error } = await browserClient
    .from('gastos')
    .select('id, nombre, monto_total')
    .eq('asado_id', asadoId)

  if (error) throw error
  return data ?? []
}

export async function saveGastos(asadoId: string, gastos: { nombre: string; monto: number }[]): Promise<void> {
  const { data: gastosPrevios, error: gastosPreviosError } = await browserClient
    .from('gastos')
    .select('id, nombre, monto_total')
    .eq('asado_id', asadoId)

  if (gastosPreviosError) throw gastosPreviosError

  const { error: deleteError } = await browserClient.from('gastos').delete().eq('asado_id', asadoId)
  if (deleteError) throw deleteError

  if (gastos.length === 0) return

  const { error } = await browserClient
    .from('gastos')
    .insert(gastos.map((gasto) => ({ asado_id: asadoId, nombre: gasto.nombre, monto_total: gasto.monto })))

  if (!error) return

  await restoreGastosSnapshot(asadoId, gastosPrevios ?? [])
  throw error
}

export async function getNombresAsistentes(): Promise<string[]> {
  const { data, error } = await browserClient.from('asistentes').select('nombre').order('nombre').limit(500)

  if (error) return []

  const vistos = new Set<string>()

  return (data ?? [])
    .map((row) => row.nombre)
    .filter((nombre) => {
      const key = nombre.toLowerCase()
      if (vistos.has(key)) return false
      vistos.add(key)
      return true
    })
}

export async function getLugaresAsados(): Promise<string[]> {
  const { data, error } = await browserClient.from('asados').select('lugar').order('lugar').limit(500)

  if (error) return []

  const vistos = new Set<string>()

  return (data ?? [])
    .map((row) => row.lugar)
    .filter((lugar) => {
      const key = lugar.toLowerCase()
      if (vistos.has(key)) return false
      vistos.add(key)
      return true
    })
}

async function restoreAsadoSnapshot(asado: Asado, asistentes: AsistenteRow[]): Promise<void> {
  await browserClient
    .from('asados')
    .update({
      numero: asado.numero,
      fecha: asado.fecha,
      lugar: asado.lugar,
      notas: asado.notas ?? null,
      fotos: asado.fotos,
      monto_total: asado.montoTotal,
    })
    .eq('id', asado.id)

  await browserClient.from('asistentes').delete().eq('asado_id', asado.id)

  if (asistentes.length === 0) return

  await browserClient
    .from('asistentes')
    .insert(asistentes.map((asistente) => ({ asado_id: asado.id, nombre: asistente.nombre })))
}

async function restoreGastosSnapshot(asadoId: string, gastos: GastoRow[]): Promise<void> {
  await browserClient.from('gastos').delete().eq('asado_id', asadoId)

  if (gastos.length === 0) return

  await browserClient.from('gastos').insert(
    gastos.map((gasto) => ({
      id: gasto.id,
      asado_id: asadoId,
      nombre: gasto.nombre,
      monto_total: gasto.monto_total,
    }))
  )
}
