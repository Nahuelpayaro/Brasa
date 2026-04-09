export type Persona = 'hombres' | 'mujeres' | 'ninos'
export type Corte = 'achuras' | 'carne_con_hueso' | 'carne_sin_hueso' | 'mixto'
export type Estilo = 'al_plato' | 'al_corte' | 'al_pan'

type CorteDistribuido = Exclude<Corte, 'mixto'>

type CorteShare = {
  corte: CorteDistribuido
  porcentaje: number
}

export type CorteCalculado = {
  corte: CorteDistribuido
  gramosCrudos: number
  gramosCompra: number
  porcentaje: number
  factorRendimiento: number
}

export type ResultadoAsado = {
  totalBaseGramos: number
  totalAjustadoGramos: number
  totalCompraGramos: number
  factorEstilo: number
  cortes: CorteCalculado[]
  usaMixto: boolean
  llevaCarneConHueso: boolean
}

type SugerenciaCorte = Record<CorteDistribuido, string[]>

export const gramosBasePorPersona: Record<Persona, number> = {
  hombres: 500,
  mujeres: 400,
  ninos: 300,
}

export const factoresPorEstilo: Record<Estilo, number> = {
  al_plato: 0.9,
  al_corte: 1,
  al_pan: 0.9,
}

export const factoresRendimiento: Record<CorteDistribuido, number> = {
  achuras: 1,
  carne_con_hueso: 1.2,
  carne_sin_hueso: 1,
}

export const contextoSugerencias: Record<Estilo, string> = {
  al_plato: 'Ideal para un servicio más ordenado, con porciones parejas y cortes que luzcan bien servidos.',
  al_corte: 'Buena mezcla para una parrilla clásica, de esas que salen vuelta a vuelta desde la tabla.',
  al_pan: 'Pensado para un asado bien sanguchero, práctico y rendidor para comer con la mano.',
}

const sugerenciasPorCombinacion: Record<string, string[]> = {
  achuras: ['Chorizos', 'Morcillas', 'Chinchulines'],
  carne_con_hueso: ['Tira de asado', 'Costillar'],
  carne_sin_hueso: ['Vacío', 'Entraña', 'Colita de cuadril'],
  mixto: ['Tira de asado', 'Vacío', 'Chorizos'],
  'achuras+carne_con_hueso': ['Costillas', 'Chorizos', 'Morcillas'],
  'achuras+carne_sin_hueso': ['Vacío', 'Chorizos', 'Morcillas'],
  'carne_con_hueso+carne_sin_hueso': ['Tira de asado', 'Vacío', 'Entraña'],
  'achuras+carne_con_hueso+carne_sin_hueso': ['Costillas', 'Vacío', 'Chorizos'],
}

const sugerenciasAlPanPorCorte: SugerenciaCorte = {
  achuras: ['Chorizos', 'Morcillas', 'Chinchulines'],
  carne_con_hueso: ['Tira de asado', 'Costillas'],
  carne_sin_hueso: ['Vacío', 'Entraña', 'Colita de cuadril'],
}

const corteOrder: CorteDistribuido[] = ['achuras', 'carne_con_hueso', 'carne_sin_hueso']

const repartoPorCombinacion: Record<string, CorteShare[]> = {
  achuras: [{ corte: 'achuras', porcentaje: 1 }],
  carne_con_hueso: [{ corte: 'carne_con_hueso', porcentaje: 1 }],
  carne_sin_hueso: [{ corte: 'carne_sin_hueso', porcentaje: 1 }],
  'achuras+carne_con_hueso': [
    { corte: 'achuras', porcentaje: 0.2 },
    { corte: 'carne_con_hueso', porcentaje: 0.8 },
  ],
  'achuras+carne_sin_hueso': [
    { corte: 'achuras', porcentaje: 0.25 },
    { corte: 'carne_sin_hueso', porcentaje: 0.75 },
  ],
  'carne_con_hueso+carne_sin_hueso': [
    { corte: 'carne_con_hueso', porcentaje: 0.6 },
    { corte: 'carne_sin_hueso', porcentaje: 0.4 },
  ],
  'achuras+carne_con_hueso+carne_sin_hueso': [
    { corte: 'achuras', porcentaje: 0.2 },
    { corte: 'carne_con_hueso', porcentaje: 0.5 },
    { corte: 'carne_sin_hueso', porcentaje: 0.3 },
  ],
  mixto: [
    { corte: 'achuras', porcentaje: 0.15 },
    { corte: 'carne_con_hueso', porcentaje: 0.55 },
    { corte: 'carne_sin_hueso', porcentaje: 0.3 },
  ],
}

function sortCuts(cuts: Corte[]) {
  return [...cuts].sort((a, b) => {
    const order: Corte[] = ['achuras', 'carne_con_hueso', 'carne_sin_hueso', 'mixto']
    return order.indexOf(a) - order.indexOf(b)
  })
}

export function formatKgValue(gramos: number) {
  const kilos = gramos / 1000
  const decimals = Number.isInteger(kilos) ? 0 : Number.isInteger(kilos * 10) ? 1 : 2

  return kilos.toFixed(decimals)
}

export function toKg(gramos: number) {
  return `${formatKgValue(gramos)}kg`
}

export function normalizarSeleccionCortes(currentCuts: Corte[], nextCuts: string[]): Corte[] {
  const cortes = nextCuts.filter((value): value is Corte =>
    ['achuras', 'carne_con_hueso', 'carne_sin_hueso', 'mixto'].includes(value)
  )

  if (cortes.includes('mixto')) {
    if (!currentCuts.includes('mixto')) {
      return ['mixto']
    }

    if (cortes.length > 1) {
      return sortCuts(cortes.filter((corte) => corte !== 'mixto'))
    }
  }

  return sortCuts(cortes.filter((corte) => corte !== 'mixto'))
}

function redondearCompra(gramos: number) {
  const kilos = gramos / 1000

  if (kilos <= 0) {
    return 0
  }

  const step = kilos < 1 ? 0.1 : 0.25
  const rounded = Math.ceil((kilos - Number.EPSILON) / step) * step

  return Math.round(rounded * 1000)
}

function calcularTotalBase(people: Record<Persona, number>) {
  return people.hombres * gramosBasePorPersona.hombres +
    people.mujeres * gramosBasePorPersona.mujeres +
    people.ninos * gramosBasePorPersona.ninos
}

function obtenerReparto(selectedCuts: Corte[]) {
  const cortesNormalizados = sortCuts(selectedCuts)

  if (cortesNormalizados.includes('mixto')) {
    return repartoPorCombinacion.mixto
  }

  const key = cortesNormalizados.join('+')
  const reparto = repartoPorCombinacion[key]

  if (reparto) {
    return reparto
  }

  const cortesDistribuidos = cortesNormalizados.filter(
    (corte): corte is CorteDistribuido => corte !== 'mixto'
  )

  if (cortesDistribuidos.length === 0) {
    return []
  }

  const porcentaje = 1 / cortesDistribuidos.length
  return cortesDistribuidos.map((corte) => ({ corte, porcentaje }))
}

export function calcularResultadoAsado(
  people: Record<Persona, number>,
  selectedCuts: Corte[],
  servingStyle: Estilo
): ResultadoAsado {
  const totalBaseGramos = calcularTotalBase(people)
  const factorEstilo = factoresPorEstilo[servingStyle]
  const totalAjustadoGramos = Math.round(totalBaseGramos * factorEstilo)
  const reparto = obtenerReparto(selectedCuts)

  const cortes = corteOrder
    .map((corte) => reparto.find((item) => item.corte === corte))
    .filter((item): item is CorteShare => Boolean(item))
    .map((item) => {
      const gramosCrudos = Math.round(totalAjustadoGramos * item.porcentaje)
      const gramosCompra = redondearCompra(gramosCrudos * factoresRendimiento[item.corte])

      return {
        corte: item.corte,
        gramosCrudos,
        gramosCompra,
        porcentaje: item.porcentaje,
        factorRendimiento: factoresRendimiento[item.corte],
      }
    })

  return {
    totalBaseGramos,
    totalAjustadoGramos,
    totalCompraGramos: cortes.reduce((acc, item) => acc + item.gramosCompra, 0),
    factorEstilo,
    cortes,
    usaMixto: selectedCuts.includes('mixto'),
    llevaCarneConHueso: cortes.some((item) => item.corte === 'carne_con_hueso'),
  }
}

export function getSugerencias(selectedCuts: Corte[], servingStyle: Estilo) {
  const cuts = sortCuts(selectedCuts)
  const key = cuts.join('+')
  const sugerenciasBase =
    sugerenciasPorCombinacion[key] ?? (cuts.includes('mixto') ? sugerenciasPorCombinacion.mixto : [])

  if (servingStyle !== 'al_pan' || sugerenciasBase.length === 0) {
    return sugerenciasBase.slice(0, 3)
  }

  const cortesDistribuidos = obtenerReparto(cuts).map((item) => item.corte)
  const ordenAlPan: CorteDistribuido[] = ['achuras', 'carne_sin_hueso', 'carne_con_hueso']
  const cortesOrdenados = ordenAlPan.filter((corte) => cortesDistribuidos.includes(corte))
  const sugerencias: string[] = []
  const seen = new Set<string>()

  const pushSugerencia = (value: string | undefined) => {
    if (!value || seen.has(value)) {
      return
    }

    seen.add(value)
    sugerencias.push(value)
  }

  cortesOrdenados.forEach((corte) => {
    pushSugerencia(sugerenciasAlPanPorCorte[corte][0])
  })

  let index = 1
  while (sugerencias.length < 3) {
    const beforeLoop = sugerencias.length

    cortesOrdenados.forEach((corte) => {
      pushSugerencia(sugerenciasAlPanPorCorte[corte][index])
    })

    if (sugerencias.length === beforeLoop) {
      break
    }

    index += 1
  }

  return sugerencias.slice(0, 3)
}
