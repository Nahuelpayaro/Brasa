export interface Asado {
  id: string
  numero: number
  fecha: string
  lugar: string
  asistentes: string[]
  montoTotal: number
  notas?: string
  fotos: string[]
  createdAt: string
}

export interface AsadoFormData {
  fecha: string
  lugar: string
  asistentes: string[]
  montoTotal: number
  notas?: string
  fotos: File[]
}

export interface EstadisticasData {
  totalAsados: number
  gastoTotal: number
  gastoPromedio: number
  promedioAsistentes: number
  rankingAsistentes: { nombre: string; cantidad: number }[]
}
