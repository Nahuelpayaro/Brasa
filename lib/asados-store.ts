import { getErrorMessage } from '@/lib/utils'
import type { Asado, AsadoDetail, Contacto, Division } from '@/lib/types'

// ============================================================================
// Client-side API functions
// Estos usan las API routes de Next.js (server-side)
// ============================================================================

async function request<TResponse>(url: string, options?: RequestInit): Promise<TResponse> {
  try {
    const response = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',  // Send cookies for auth
      ...options,
    })

    const data = await response.json().catch(() => ({}))

    if (!response.ok) {
      const message =
        data && typeof data === 'object' && 'error' in data && typeof data.error === 'string'
          ? data.error
          : `La operación falló con estado ${response.status}`
      throw new Error(message)
    }

    return data as TResponse
  } catch (error) {
    throw new Error(getErrorMessage(error, 'No pudimos completar la operación'))
  }
}

export async function get<TResponse>(url: string): Promise<TResponse> {
  return request<TResponse>(url, { method: 'GET' })
}

export async function post<TBody, TResponse = void>(url: string, body: TBody): Promise<TResponse> {
  return request<TResponse>(url, {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

export async function put<TBody, TResponse = void>(url: string, body: TBody): Promise<TResponse> {
  return request<TResponse>(url, {
    method: 'PUT',
    body: JSON.stringify(body),
  })
}

export async function del<TResponse = void>(url: string): Promise<TResponse> {
  return request<TResponse>(url, { method: 'DELETE' })
}

// ============================================================================
// Domain-specific functions (client-side)
// Estos delegan a las API routes
// ============================================================================

export async function getAsados(): Promise<Asado[]> {
  return get<{ asados: Asado[] }>('/api/asados').then((res) => res.asados)
}

export async function getAsadoById(id: string): Promise<AsadoDetail | null> {
  return get<AsadoDetail>(`/api/asados/${id}`)
}

export async function deleteAsado(id: string): Promise<void> {
  return del(`/api/asados/${id}`)
}

export async function saveAsado(asado: Asado): Promise<void> {
  return post('/api/asados', asado)
}

export async function updateAsado(asado: Asado): Promise<void> {
  return put('/api/asados', asado)
}

export async function saveGastos(asadoId: string, gastos: { nombre: string; monto: number }[]): Promise<void> {
  return put('/api/gastos', { asadoId, gastos })
}

export async function saveMyExpense(
  asadoId: string,
  input: { montoTotal: number; participantId?: string }
): Promise<void> {
  return request(`/api/asados/${asadoId}/my-expense`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

export async function getGastos(asadoId: string): Promise<{ id: string; nombre: string; monto_total: number }[]> {
  return get(`/api/gastos?asadoId=${encodeURIComponent(asadoId)}`)
}

export async function saveDivision(input: {
  nombre: string
  total: number
  asadoId?: string
  participantes: { nombre: string; monto: number }[]
}): Promise<void> {
  return post('/api/divisiones', input)
}

export async function updateDivision(
  id: string,
  input: {
    nombre: string
    total: number
    participantes: { id?: string; nombre: string; monto: number }[]
  }
): Promise<void> {
  return put(`/api/divisiones?id=${id}`, input)
}

export async function deleteDivision(id: string): Promise<void> {
  return del(`/api/divisiones?id=${id}`)
}

export async function getDivisiones(): Promise<Division[]> {
  return get<Division[]>('/api/divisiones')
}

export async function getContactos(): Promise<Contacto[]> {
  return get<Contacto[]>('/api/contactos')
}

export async function getNombresAsistentes(): Promise<string[]> {
  return get<string[]>('/api/asados/members?type=nombres')
}

export async function getLugaresAsados(): Promise<string[]> {
  return get<string[]>('/api/asados/members?type=lugares')
}

export async function getNombresContactoYAsistentes(): Promise<string[]> {
  return get<string[]>('/api/contactos/alias')
}

export async function saveAliasContacto(nombre: string, alias: string): Promise<void> {
  return post('/api/contactos/alias', { nombre, alias })
}

export async function getNextNumero(): Promise<number> {
  return get<number>('/api/asados/members?type=next-numero')
}

// ============================================================================
// Stats (calculadas localmente con datos pre-cargados)
// ============================================================================

export { getEstadisticas } from '@/lib/estadisticas-service'
