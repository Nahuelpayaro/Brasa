export type Persona = 'hombres' | 'mujeres' | 'ninos'
export type Corte = 'achuras' | 'carne_con_hueso' | 'carne_sin_hueso' | 'mixto'
export type Estilo = 'al_plato' | 'al_corte' | 'al_pan'

export const gramosPorPersona: Record<Corte, Record<Persona, number>> = {
  achuras: { hombres: 150, mujeres: 100, ninos: 50 },
  carne_con_hueso: { hombres: 500, mujeres: 400, ninos: 200 },
  carne_sin_hueso: { hombres: 400, mujeres: 300, ninos: 100 },
  mixto: { hombres: 600, mujeres: 400, ninos: 250 },
}

export const contextoSugerencias: Record<Estilo, string> = {
  al_plato: 'Ideal para un servicio más ordenado, con porciones parejas y cortes que luzcan bien servidos.',
  al_corte: 'Buena mezcla para una parrilla clásica, de esas que salen vuelta a vuelta desde la tabla.',
  al_pan: 'Pensado para un asado bien sanguchero, práctico y rendidor para comer con la mano.',
}

const sugerenciasPorCombinacion: Record<string, string[]> = {
  achuras: ['Chorizos', 'Morcillas', 'Chinchulines'],
  carne_con_hueso: ['Tira de asado', 'Costillar'],
  carne_sin_hueso: ['Vacio', 'Entraña', 'Colita de cuadril'],
  mixto: ['Tira de asado', 'Vacio', 'Chorizos'],
  'achuras+carne_con_hueso': ['Costillas', 'Chorizos', 'Morcillas'],
  'achuras+carne_sin_hueso': ['Vacio', 'Chorizos', 'Morcillas'],
  'carne_con_hueso+carne_sin_hueso': ['Tira de asado', 'Vacio', 'Entraña'],
  'achuras+carne_con_hueso+carne_sin_hueso': ['Costillas', 'Vacio', 'Chorizos'],
}

export function toKg(gramos: number) {
  return `${(gramos / 1000).toFixed(1)}kg`
}

export function calcularResultadoAsado(
  people: Record<Persona, number>,
  selectedCuts: Corte[]
) {
  const cortes = selectedCuts.map((corte) => {
    const gramos =
      people.hombres * gramosPorPersona[corte].hombres +
      people.mujeres * gramosPorPersona[corte].mujeres +
      people.ninos * gramosPorPersona[corte].ninos

    return {
      corte,
      gramos,
    }
  })

  const totalGramos = cortes.reduce((acc, item) => acc + item.gramos, 0)

  return { cortes, totalGramos }
}

export function getSugerencias(selectedCuts: Corte[], servingStyle: Estilo) {
  const cuts = [...selectedCuts].sort()
  const key = cuts.join('+')
  const sugerenciasBase =
    sugerenciasPorCombinacion[key] ?? (cuts.includes('mixto') ? sugerenciasPorCombinacion.mixto : [])

  if (servingStyle !== 'al_pan' || sugerenciasBase.length === 0) {
    return sugerenciasBase.slice(0, 3)
  }

  const priorizadas = ['Chorizo', 'Entraña']
  const normalized = sugerenciasBase.map((item) => item.toLowerCase())
  const merged = [
    ...priorizadas.filter((item) => !normalized.includes(item.toLowerCase())),
    ...sugerenciasBase,
  ]

  return merged.slice(0, 3)
}
