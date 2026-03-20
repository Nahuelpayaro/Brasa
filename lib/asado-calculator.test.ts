import { describe, expect, it } from 'vitest'
import { calcularResultadoAsado, getSugerencias, toKg } from '@/lib/asado-calculator'

describe('asado calculator', () => {
  it('calcula los gramos por corte y total general', () => {
    const resultado = calcularResultadoAsado(
      { hombres: 2, mujeres: 1, ninos: 1 },
      ['achuras', 'carne_sin_hueso']
    )

    expect(resultado.cortes).toEqual([
      { corte: 'achuras', gramos: 450 },
      { corte: 'carne_sin_hueso', gramos: 1200 },
    ])
    expect(resultado.totalGramos).toBe(1650)
  })

  it('prioriza chorizo y entraña cuando el formato es al pan', () => {
    expect(getSugerencias(['carne_con_hueso', 'carne_sin_hueso'], 'al_pan')).toEqual([
      'Chorizo',
      'Tira de asado',
      'Vacio',
    ])
  })

  it('formatea gramos a kilos con un decimal', () => {
    expect(toKg(1650)).toBe('1.6kg')
  })
})
