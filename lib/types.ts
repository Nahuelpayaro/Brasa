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

export interface AsadoPhotoMeta {
  id: string
  publicId: string
  assetId: string | null
  secureUrl: string
  uploadedByUserId: string | null
  uploadedByParticipantId: string | null
  resourceType: string
  format: string | null
  width: number | null
  height: number | null
  bytes: number | null
  originalFilename: string | null
  sortOrder: number
  createdAt: string
  updatedAt: string
}

export interface AsadoParticipantDetail {
  id: string
  nombre: string
  normalizedName: string | null
  userId: string | null
  linkedUsername: string | null
  linkedNombre: string | null
  createdAt: string
  updatedAt: string
}

export interface AsadoGastoDetail {
  id: string
  nombre: string
  monto_total: number
}

export interface AsadoDetail extends Asado {
  photosMeta?: AsadoPhotoMeta[]
  participants?: AsadoParticipantDetail[]
  members?: AsadoMember[]
  gastos?: AsadoGastoDetail[]
  linkedDivision?: Division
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
