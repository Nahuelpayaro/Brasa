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
  ownerId?: string
}

export interface AsadoMember {
  userId: string
  nombre: string
  username: string
  joinedAt: string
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

export interface Contacto {
  id: string
  nombre: string
  alias?: string
  createdAt: string
}

export interface DivisionParticipante {
  id: string
  nombre: string
  monto: number
}

export interface Division {
  id: string
  nombre: string
  total: number
  createdAt: string
  asadoId?: string
  participantes: DivisionParticipante[]
}
