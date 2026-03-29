import { EstadisticasContent } from '@/components/estadisticas-content'
import { createSupabaseServerClient } from '@/lib/supabase-server'
import { getAsados } from '@/lib/asados-repository'
import { getEstadisticas } from '@/lib/estadisticas-service'
import type { Asado, EstadisticasData } from '@/lib/types'

export default async function EstadisticasPage() {
  let asados: Asado[] = []
  let stats: EstadisticasData | null = null

  try {
    const supabase = await createSupabaseServerClient()
    asados = await getAsados(supabase)
    stats = await getEstadisticas(asados)
  } catch {
    // Falls back to client-side fetch in EstadisticasContent
  }

  return <EstadisticasContent initialStats={stats} initialAsados={asados} />
}
