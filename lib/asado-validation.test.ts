import { describe, expect, it } from 'vitest'
import { asadoSchema, limpiarAsistentes } from '@/lib/asado-validation'

describe('asado validation', () => {
  it('limpia asistentes vacíos y normaliza capitalización', () => {
    expect(limpiarAsistentes([' juan  ', '', 'mArIA lopez'])).toEqual(['Juan', 'Maria Lopez'])
  })

  it('valida un asado correcto', () => {
    const resultado = asadoSchema.safeParse({
      fecha: '2026-03-20',
      lugar: 'Quincho',
      montoTotal: 25000,
      asistentes: ['Juan', 'Maria'],
    })

    expect(resultado.success).toBe(true)
  })

  it('rechaza monto negativo', () => {
    const resultado = asadoSchema.safeParse({
      fecha: '2026-03-20',
      lugar: 'Quincho',
      montoTotal: -1,
      asistentes: ['Juan'],
    })

    expect(resultado.success).toBe(false)
  })
})
