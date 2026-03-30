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

export async function getAsados(userId?: string, client: Client = browserClient): Promise<Asado[]> {
  let query = client.from('asados').select('*, asistentes(nombre)').order('numero', { ascending: false })
  
  if (userId) {
    query = query.eq('owner_id', userId)
  }

  const { data, error } = await query

  if (error) throw error
  return (data ?? []).map(mapToAsado)
}

export async function getAsadoById(id: string, userId?: string, client: Client = browserClient): Promise<Asado | undefined> {
  let query = client.from('asados').select('*, asistentes(nombre)').eq('id', id)
  
  if (userId) {
    query = query.eq('owner_id', userId)
  }

  const { data, error } = await query.single()

  if (error) {
    if (error.code === 'PGRST116') return undefined
    throw error
  }

  return mapToAsado(data)
}

export async function getNextNumero(userId?: string, client: Client = browserClient): Promise<number> {
  let query = client.from('asados').select('numero').order('numero', { ascending: false }).limit(1)
  
  if (userId) {
    query = query.eq('owner_id', userId)
  }

  const { data, error } = await query.single()

  if (error) {
    if (error.code === 'PGRST116') return 1
    throw error
  }

  return (data?.numero ?? 0) + 1
}

export async function saveAsado(asado: Asado, ownerId?: string, client: Client = browserClient): Promise<void> {
  const { error: asadoError } = await client.from('asados').insert({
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

  const { error: asistentesError } = await client
    .from('asistentes')
    .insert(asado.asistentes.map((nombre) => ({ asado_id: asado.id, nombre })))

  if (!asistentesError) return

  await client.from('asados').delete().eq('id', asado.id)
  throw asistentesError
}

export async function updateAsado(updatedAsado: Asado, client: Client = browserClient): Promise<void> {
  const previousAsado = await getAsadoById(updatedAsado.id, undefined, client)
  if (!previousAsado) {
    throw new Error('El asado que intentás actualizar ya no existe')
  }

  const { data: asistentesPrevios, error: asistentesPreviosError } = await client
    .from('asistentes')
    .select('nombre')
    .eq('asado_id', updatedAsado.id)

  if (asistentesPreviosError) throw asistentesPreviosError

  const { error: asadoError } = await client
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

  const { error: deleteError } = await client.from('asistentes').delete().eq('asado_id', updatedAsado.id)

  if (deleteError) {
    await restoreAsadoSnapshot(previousAsado, asistentesPrevios ?? [], client)
    throw deleteError
  }

  if (updatedAsado.asistentes.length === 0) return

  const { error: asistentesError } = await client
    .from('asistentes')
    .insert(updatedAsado.asistentes.map((nombre) => ({ asado_id: updatedAsado.id, nombre })))

  if (!asistentesError) return

  await restoreAsadoSnapshot(previousAsado, asistentesPrevios ?? [], client)
  throw asistentesError
}

export async function deleteAsado(id: string, client: Client = browserClient): Promise<void> {
  const { error: asistentesError } = await client.from('asistentes').delete().eq('asado_id', id)
  if (asistentesError) throw asistentesError

  const { error: gastosError } = await client.from('gastos').delete().eq('asado_id', id)
  if (gastosError) throw gastosError

  const { error } = await client.from('asados').delete().eq('id', id)
  if (error) throw error
}

export async function getGastos(asadoId: string, client: Client = browserClient): Promise<GastoRow[]> {
  const { data, error } = await client
    .from('gastos')
    .select('id, nombre, monto_total')
    .eq('asado_id', asadoId)

  if (error) throw error
  return data ?? []
}

export async function saveGastos(
  asadoId: string,
  gastos: { nombre: string; monto: number }[],
  client: Client = browserClient
): Promise<void> {
  const { data: gastosPrevios, error: gastosPreviosError } = await client
    .from('gastos')
    .select('id, nombre, monto_total')
    .eq('asado_id', asadoId)

  if (gastosPreviosError) throw gastosPreviosError

  const { error: deleteError } = await client.from('gastos').delete().eq('asado_id', asadoId)
  if (deleteError) throw deleteError

  if (gastos.length === 0) return

  const { error } = await client
    .from('gastos')
    .insert(gastos.map((gasto) => ({ asado_id: asadoId, nombre: gasto.nombre, monto_total: gasto.monto })))

  if (!error) return

  await restoreGastosSnapshot(asadoId, gastosPrevios ?? [], client)
  throw error
}

export async function getNombresAsistentes(client: Client = browserClient): Promise<string[]> {
  const { data, error } = await client.from('asistentes').select('nombre').order('nombre').limit(500)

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

export async function getLugaresAsados(client: Client = browserClient): Promise<string[]> {
  const { data, error } = await client.from('asados').select('lugar').order('lugar').limit(500)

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

async function restoreAsadoSnapshot(
  asado: Asado,
  asistentes: AsistenteRow[],
  client: Client = browserClient
): Promise<void> {
  await client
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

  await client.from('asistentes').delete().eq('asado_id', asado.id)

  if (asistentes.length === 0) return

  await client
    .from('asistentes')
    .insert(asistentes.map((asistente) => ({ asado_id: asado.id, nombre: asistente.nombre })))
}

async function restoreGastosSnapshot(
  asadoId: string,
  gastos: GastoRow[],
  client: Client = browserClient
): Promise<void> {
  await client.from('gastos').delete().eq('asado_id', asadoId)

  if (gastos.length === 0) return

  await client
    .from('gastos')
    .insert(gastos.map((gasto) => ({ id: gasto.id, asado_id: asadoId, nombre: gasto.nombre, monto_total: gasto.monto_total })))
}
