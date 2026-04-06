import 'server-only'

import { getNombresAsistentes } from '@/lib/asados-repository'
import { prisma } from '@/lib/prisma'
import type { Contacto } from '@/lib/types'
import { normalizarNombre } from '@/lib/utils'

type ContactosDbClient = typeof prisma

export async function getContactos(userId?: string, _client?: unknown, db: ContactosDbClient = prisma): Promise<Contacto[]> {
  const contactos = await db.contacto.findMany({
    where: userId ? { createdByUserId: userId } : undefined,
    orderBy: [{ nombre: 'asc' }],
    select: {
      id: true,
      nombre: true,
      alias: true,
      createdAt: true,
    },
  })

  type ContactoRecord = (typeof contactos)[number]

  const contactosMap = new Map<string, Contacto>()

  contactos.forEach((contacto: ContactoRecord) => {
    const nombre = normalizarNombre(contacto.nombre)
    const key = nombre.toLowerCase()
    const existing = contactosMap.get(key)

    if (!existing || (!existing.alias && contacto.alias)) {
      contactosMap.set(key, {
        id: contacto.id,
        nombre,
        alias: contacto.alias?.trim() || undefined,
        createdAt: contacto.createdAt.toISOString(),
      })
    }
  })

  return Array.from(contactosMap.values()).toSorted((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
}

export async function getNombresContactoYAsistentes(
  userId?: string,
  _client?: unknown,
  db: ContactosDbClient = prisma,
): Promise<string[]> {
  const [contactos, asistentes] = await Promise.all([
    getContactos(userId, undefined, db),
    getNombresAsistentes(undefined, db),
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
  userId?: string,
  _client?: unknown,
  db: ContactosDbClient = prisma,
): Promise<void> {
  const nombreNormalizado = normalizarNombre(nombre)
  const aliasLimpio = alias.trim()

  const existingContacto = await db.contacto.findFirst({
    where: {
      nombre: nombreNormalizado,
      createdByUserId: userId ?? null,
    },
    select: { id: true },
  })

  if (existingContacto) {
    await db.contacto.update({
      where: { id: existingContacto.id },
      data: { alias: aliasLimpio },
    })

    return
  }

  await db.contacto.create({
    data: {
      nombre: nombreNormalizado,
      alias: aliasLimpio,
      createdByUserId: userId ?? null,
    },
  })
}
