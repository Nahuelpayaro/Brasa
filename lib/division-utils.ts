import { normalizarNombre } from '@/lib/utils'

export interface Deuda {
  de: string
  a: string
  monto: number
}

export interface ParticipantePago {
  nombre: string
  monto: number
}

export function normalizarParticipantesDivision(
  pagos: ParticipantePago[]
): ParticipantePago[] {
  return pagos
    .map((pago) => ({
      nombre: normalizarNombre(pago.nombre),
      monto: Number.isFinite(pago.monto) ? pago.monto : 0,
    }))
    .filter((pago) => pago.nombre.length > 0)
}

export function validarParticipantesDivision(pagos: ParticipantePago[]): string[] {
  const participantes = normalizarParticipantesDivision(pagos)

  if (participantes.length < 2) {
    return ['Sumá al menos dos participantes con nombre.']
  }

  const duplicados = new Set<string>()
  const vistos = new Set<string>()

  participantes.forEach((participante) => {
    const key = participante.nombre.toLowerCase()
    if (vistos.has(key)) {
      duplicados.add(participante.nombre)
      return
    }
    vistos.add(key)
  })

  const errores: string[] = []

  if (duplicados.size > 0) {
    errores.push(`Hay nombres repetidos: ${Array.from(duplicados).join(', ')}.`)
  }

  if (!participantes.some((participante) => participante.monto > 0)) {
    errores.push('Al menos una persona tiene que haber puesto plata para calcular la división.')
  }

  return errores
}

export function calcularLiquidacion(pagos: ParticipantePago[]): Deuda[] {
  const total = pagos.reduce((s, p) => s + p.monto, 0)
  if (total === 0 || pagos.length < 2) return []

  const share = total / pagos.length
  const sorted = pagos
    .map((p) => ({ nombre: p.nombre, saldo: Math.round((p.monto - share) * 100) / 100 }))
    .sort((a, b) => a.saldo - b.saldo)

  const deudas: Deuda[] = []
  let i = 0
  let j = sorted.length - 1

  while (i < j) {
    const monto = Math.min(Math.abs(sorted[i].saldo), sorted[j].saldo)
    if (monto > 0.5) {
      deudas.push({ de: sorted[i].nombre, a: sorted[j].nombre, monto: Math.round(monto) })
    }
    sorted[i].saldo += monto
    sorted[j].saldo -= monto
    if (Math.abs(sorted[i].saldo) < 0.5) i++
    if (Math.abs(sorted[j].saldo) < 0.5) j--
  }

  return deudas
}
