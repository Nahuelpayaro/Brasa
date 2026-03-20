import { deleteJson, postJson, putJson } from '@/lib/api-client'
import {
  deleteAsado as deleteAsadoRepository,
  getAsadoById,
  getAsados,
  getGastos,
  getLugaresAsados,
  getNextNumero,
  getNombresAsistentes,
  saveAsado as saveAsadoRepository,
  saveGastos as saveGastosRepository,
  updateAsado as updateAsadoRepository,
} from '@/lib/asados-repository'
import {
  getContactos,
  getNombresContactoYAsistentes,
  saveAliasContacto as saveAliasContactoRepository,
} from '@/lib/contactos-repository'
import { getDivisiones, saveDivision as saveDivisionRepository } from '@/lib/divisiones-repository'
import type { Asado } from '@/lib/types'
export { getEstadisticas } from '@/lib/estadisticas-service'

function isServer() {
  return typeof window === 'undefined'
}

export { getAsadoById, getAsados, getContactos, getDivisiones, getGastos, getLugaresAsados, getNextNumero, getNombresAsistentes, getNombresContactoYAsistentes }

export async function saveAsado(asado: Asado): Promise<void> {
  if (isServer()) {
    await saveAsadoRepository(asado)
    return
  }

  await postJson('/api/asados', asado)
}

export async function updateAsado(asado: Asado): Promise<void> {
  if (isServer()) {
    await updateAsadoRepository(asado)
    return
  }

  await putJson('/api/asados', asado)
}

export async function deleteAsado(id: string): Promise<void> {
  if (isServer()) {
    await deleteAsadoRepository(id)
    return
  }

  await deleteJson(`/api/asados/${id}`)
}

export async function saveGastos(asadoId: string, gastos: { nombre: string; monto: number }[]): Promise<void> {
  if (isServer()) {
    await saveGastosRepository(asadoId, gastos)
    return
  }

  await putJson('/api/gastos', { asadoId, gastos })
}

export async function saveDivision(input: {
  nombre: string
  total: number
  asadoId?: string
  participantes: { nombre: string; monto: number }[]
}): Promise<void> {
  if (isServer()) {
    await saveDivisionRepository(input)
    return
  }

  await postJson('/api/divisiones', input)
}

export async function saveAliasContacto(nombre: string, alias: string): Promise<void> {
  if (isServer()) {
    await saveAliasContactoRepository(nombre, alias)
    return
  }

  await postJson('/api/contactos/alias', { nombre, alias })
}
