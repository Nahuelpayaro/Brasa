import { describe, expect, it } from 'vitest'
import {
  calcularResultadoAsado,
  getSugerencias,
  normalizarSeleccionCortes,
  toKg,
} from '@/lib/asado-calculator'

describe('asado calculator', () => {
  it('calcula base, ajuste y compra recomendada para combinacion con hueso', () => {
    const resultado = calcularResultadoAsado(
      { hombres: 2, mujeres: 1, ninos: 1 },
      ['achuras', 'carne_con_hueso'],
      'al_plato'
    )

    expect(resultado.totalBaseGramos).toBe(1700)
    expect(resultado.totalAjustadoGramos).toBe(1530)
    expect(resultado.cortes).toEqual([
      {
        corte: 'achuras',
        gramosCrudos: 306,
        gramosCompra: 400,
        porcentaje: 0.2,
        factorRendimiento: 1,
      },
      {
        corte: 'carne_con_hueso',
        gramosCrudos: 1224,
        gramosCompra: 1500,
        porcentaje: 0.8,
        factorRendimiento: 1.2,
      },
    ])
    expect(resultado.totalCompraGramos).toBe(1900)
    expect(resultado.llevaCarneConHueso).toBe(true)
  })

  it('reparte mixto en los tres cortes con sus porcentajes', () => {
    const resultado = calcularResultadoAsado(
      { hombres: 3, mujeres: 2, ninos: 1 },
      ['mixto'],
      'al_corte'
    )

    expect(resultado.cortes).toEqual([
      {
        corte: 'achuras',
        gramosCrudos: 390,
        gramosCompra: 400,
        porcentaje: 0.15,
        factorRendimiento: 1,
      },
      {
        corte: 'carne_con_hueso',
        gramosCrudos: 1430,
        gramosCompra: 1750,
        porcentaje: 0.55,
        factorRendimiento: 1.2,
      },
      {
        corte: 'carne_sin_hueso',
        gramosCrudos: 780,
        gramosCompra: 800,
        porcentaje: 0.3,
        factorRendimiento: 1,
      },
    ])
    expect(resultado.totalCompraGramos).toBe(2950)
    expect(resultado.usaMixto).toBe(true)
  })

  it('hace mixto exclusivo al normalizar la seleccion', () => {
    expect(normalizarSeleccionCortes(['achuras'], ['achuras', 'mixto'])).toEqual(['mixto'])
    expect(normalizarSeleccionCortes(['mixto'], ['mixto', 'carne_sin_hueso'])).toEqual([
      'carne_sin_hueso',
    ])
  })

  it('prioriza cortes coherentes con la seleccion cuando el formato es al pan', () => {
    expect(getSugerencias(['carne_con_hueso', 'carne_sin_hueso'], 'al_pan')).toEqual([
      'Vacío',
      'Tira de asado',
      'Entraña',
    ])
  })

  it('mantiene mixto al pan alineado con los tres grupos de compra', () => {
    expect(getSugerencias(['mixto'], 'al_pan')).toEqual([
      'Chorizos',
      'Vacío',
      'Tira de asado',
    ])
  })

  it('formatea kilos con precision amigable', () => {
    expect(toKg(1250)).toBe('1.25kg')
    expect(toKg(900)).toBe('0.9kg')
  })
})
