import { supabase } from '@/lib/supabase'
import { getNombresAsistentes } from '@/lib/asados-repository'
import type { Contacto } from '@/lib/types'
import type { SupabaseClient } from '@supabase/supabase-js'
import { normalizarNombre } from '@/lib/utils'

type Client = SupabaseClient

export async function getContactos(client: Client = supabase): Promise<Contacto[]> {
  const { data, error } = await client
    .from('contactos')
    .select('id, nombre, alias, created_at')
    .order('nombre')

  if (error) throw error

  const contactosMap = new Map<string, Contacto>()

  ;(data ?? []).forEach((contacto) => {
    const nombre = normalizarNombre(contacto.nombre)
    const key = nombre.toLowerCase()
    const existing = contactosMap.get(key)

    if (!existing || (!existing.alias && contacto.alias)) {
      contactosMap.set(key, {
        id: contacto.id,
        nombre,
        alias: contacto.alias?.trim() || undefined,
        createdAt: contacto.created_at,
      })
    }
  })

  return Array.from(contactosMap.values()).toSorted((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
}

export async function getNombresContactoYAsistentes(
  client: Client = supabase
): Promise<string[]> {
  const [contactos, asistentes] = await Promise.all([
    getContactos(client),
    getNombresAsistentes(client),
  ])
  const vistos = new Set<string>()

  return [...contactos.map((contacto) => contacto.nombre), ...asistentes].filter((nombre) => {
    const key = nombre.toLowerCase()
    if (vistos.has(key)) return false
    vistos.add(key)
    return true
  })
}

export async function saveAliasContacto(
  nombre: string,
  alias: string,
  client: Client = supabase
): Promise<void> {
  const nombreNormalizado = normalizarNombre(nombre)
  const aliasLimpio = alias.trim()

  const { error } = await client
    .from('contactos')
    .upsert(
      {
        nombre: nombreNormalizado,
        alias: aliasLimpio,
      },
      { onConflict: 'nombre' }
    )

  if (error) throw error
}
