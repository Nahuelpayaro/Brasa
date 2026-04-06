import { EstadisticasContent } from '@/components/estadisticas-content'
import { getAsados } from '@/lib/asados-repository'
import { getCurrentUser } from '@/lib/auth/server'
import { getEstadisticas } from '@/lib/estadisticas-service'
import type { Asado, EstadisticasData } from '@/lib/types'

export default async function EstadisticasPage() {
  let asados: Asado[] = []
  let stats: EstadisticasData | null = null

  try {
    const user = await getCurrentUser()
    asados = await getAsados(user?.id)
    stats = await getEstadisticas(asados)
  } catch {
    // Falls back to client-side fetch in EstadisticasContent
  }

  return <EstadisticasContent initialStats={stats} initialAsados={asados} />
}
