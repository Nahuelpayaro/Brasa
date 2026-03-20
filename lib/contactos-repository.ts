import { getNombresAsistentes } from '@/lib/asados-repository'
import { supabase } from '@/lib/supabase'
import type { Contacto } from '@/lib/types'
import { normalizarNombre } from '@/lib/utils'

export async function getContactos(): Promise<Contacto[]> {
  const { data, error } = await supabase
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

export async function getNombresContactoYAsistentes(): Promise<string[]> {
  const [contactos, asistentes] = await Promise.all([getContactos(), getNombresAsistentes()])
  const vistos = new Set<string>()

  return [...contactos.map((contacto) => contacto.nombre), ...asistentes].filter((nombre) => {
    const key = nombre.toLowerCase()
    if (vistos.has(key)) return false
    vistos.add(key)
    return true
  })
}

export async function saveAliasContacto(nombre: string, alias: string): Promise<void> {
  const nombreNormalizado = normalizarNombre(nombre)
  const aliasLimpio = alias.trim()

  const { error } = await supabase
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
