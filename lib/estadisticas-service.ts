import { getAsados } from '@/lib/asados-repository'
import type { Asado, EstadisticasData } from '@/lib/types'

export async function getEstadisticas(preloadedAsados?: Asado[]): Promise<EstadisticasData> {
  const asados = preloadedAsados ?? await getAsados()

  if (asados.length === 0) {
    return {
      totalAsados: 0,
      gastoTotal: 0,
      gastoPromedio: 0,
      promedioAsistentes: 0,
      rankingAsistentes: [],
    }
  }

  const gastoTotal = asados.reduce((sum, asado) => sum + asado.montoTotal, 0)
  const totalAsistentes = asados.reduce((sum, asado) => sum + asado.asistentes.length, 0)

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
