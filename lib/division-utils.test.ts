import { describe, expect, it } from 'vitest'
import {
  calcularLiquidacion,
  normalizarParticipantesDivision,
  validarParticipantesDivision,
} from '@/lib/division-utils'

describe('division utils', () => {
  it('normaliza nombres y conserva montos válidos', () => {
    expect(
      normalizarParticipantesDivision([
        { nombre: '  juan perez ', monto: 1000 },
        { nombre: '', monto: 50 },
      ])
    ).toEqual([{ nombre: 'Juan Perez', monto: 1000 }])
  })

  it('marca nombres repetidos y falta de aportes', () => {
    expect(
      validarParticipantesDivision([
        { nombre: 'Juan', monto: 0 },
        { nombre: 'juan', monto: 0 },
      ])
    ).toEqual([
      'Hay nombres repetidos: Juan.',
      'Al menos una persona tiene que haber puesto plata para calcular la división.',
    ])
  })

  it('calcula una liquidación mínima', () => {
    expect(
      calcularLiquidacion([
        { nombre: 'Juan', monto: 0 },
        { nombre: 'Ana', monto: 3000 },
        { nombre: 'Pedro', monto: 0 },
      ])
    ).toEqual([
      { de: 'Juan', a: 'Ana', monto: 1000 },
      { de: 'Pedro', a: 'Ana', monto: 1000 },
    ])
  })
})
