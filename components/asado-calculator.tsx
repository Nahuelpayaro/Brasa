'use client'

import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import Link from 'next/link'
import {
  ArrowLeft,
  Beef,
  CheckCircle2,
  ChevronRight,
  Drumstick,
  Flame,
  Minus,
  Plus,
  Sandwich,
  Soup,
  Star,
  Users,
  UtensilsCrossed,
  type LucideIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import {
  calcularResultadoAsado,
  contextoSugerencias,
  formatKgValue,
  getSugerencias,
  normalizarSeleccionCortes,
  toKg,
  type Corte,
  type Estilo,
  type Persona,
} from '@/lib/asado-calculator'
import { useCountUp } from '@/hooks/use-count-up'
import { cn } from '@/lib/utils'

const steps = ['¿Cuántos comen?', '¿Qué comemos?', '¿Cómo comemos?', 'Resultado'] as const

const stepHeadlines = ['Sumá personas', 'Elegí cortes', 'Cómo servís', '¡Listo para el fuego!'] as const

const peopleConfig: Record<Persona, { label: string; accent: string; icon: typeof Users }> = {
  hombres: { label: 'Hombres', accent: 'bg-primary/12 text-primary', icon: Users },
  mujeres: { label: 'Mujeres', accent: 'bg-chart-2/16 text-foreground', icon: Users },
  ninos: { label: 'Niños', accent: 'bg-chart-3/16 text-foreground', icon: Users },
}

const corteConfig: Record<Corte, { label: string; icon: typeof Beef }> = {
  achuras: { label: 'Achuras', icon: Drumstick },
  carne_con_hueso: { label: 'Carne con hueso', icon: Beef },
  carne_sin_hueso: { label: 'Carne sin hueso', icon: Beef },
  mixto: { label: 'Mixto', icon: Soup },
}

const estiloConfig: Record<Estilo, { label: string; icon: typeof Sandwich; hint: string }> = {
  al_plato: { label: 'Al plato', icon: Soup, hint: 'Porciones y ritmo tranquilo.' },
  al_corte: { label: 'Al corte', icon: Beef, hint: 'Desde la tabla, vuelta a vuelta.' },
  al_pan: { label: 'Al pan', icon: Sandwich, hint: 'Sanguchero e informal.' },
}

const puntoCoccion: Record<Estilo, { label: string; barClass: string }> = {
  al_plato: { label: 'A punto', barClass: 'w-3/4' },
  al_corte: { label: 'Jugoso', barClass: 'w-3/5' },
  al_pan: { label: 'Más cocido', barClass: 'w-4/5' },
}

function kgParts(gramos: number) {
  const v = formatKgValue(gramos)
  return { value: v, unit: 'kg' }
}

type CorteResultado = {
  corte: Corte
  gramosCompra: number
  gramosCrudos: number
  label: string
  detalle?: string
}

function ResultadoCorteRow({
  item,
  Icon,
  countUpEnabled,
}: {
  item: CorteResultado
  Icon: LucideIcon
  countUpEnabled: boolean
}) {
  const animatedGramos = useCountUp(item.gramosCompra, {
    duration: 800,
    enabled: countUpEnabled,
  })
  const parts = kgParts(Math.max(0, animatedGramos))

  return (
    <div className="flex items-center justify-between rounded-xl bg-surface-container-low p-4 dark:border dark:border-outline-variant/5 dark:bg-surface-container">
        <div className="flex min-w-0 items-start gap-3">
          <Icon className="mt-0.5 h-5 w-5 shrink-0 text-primary dark:text-primary/80" />
          <div className="min-w-0">
            <p className="font-bold text-on-surface dark:font-semibold dark:text-on-surface/90">{item.label}</p>
            {item.detalle ? <p className="mt-1 text-xs leading-relaxed text-on-surface-variant">{item.detalle}</p> : null}
          </div>
        </div>
      <div className="text-right">
        <span className="font-black text-lg text-primary dark:text-xl dark:font-bold">{parts.value}</span>
        <span className="ml-1 text-xs font-bold uppercase tracking-widest text-on-surface-variant dark:text-[10px]">
          {parts.unit}
        </span>
      </div>
    </div>
  )
}

export function AsadoCalculator() {
  const shouldReduceMotion = useReducedMotion()
  const [currentStep, setCurrentStep] = useState(0)
  const [transitionDirection, setTransitionDirection] = useState(1)
  const [people, setPeople] = useState<Record<Persona, number>>({
    hombres: 0,
    mujeres: 0,
    ninos: 0,
  })
  const [selectedCuts, setSelectedCuts] = useState<Corte[]>([])
  const [servingStyle, setServingStyle] = useState<Estilo>('al_plato')
  const [countUpReady, setCountUpReady] = useState(false)

  const totalPersonas = people.hombres + people.mujeres + people.ninos

  useEffect(() => {
    if (currentStep !== 3) {
      const resetId = window.setTimeout(() => setCountUpReady(false), 0)
      return () => clearTimeout(resetId)
    }
    if (shouldReduceMotion) {
      const readyId = window.setTimeout(() => setCountUpReady(true), 0)
      return () => clearTimeout(readyId)
    }
    const id = window.setTimeout(() => setCountUpReady(true), 100)
    return () => clearTimeout(id)
  }, [currentStep, shouldReduceMotion])

  const resultados = useMemo(() => {
    const resultado = calcularResultadoAsado(people, selectedCuts, servingStyle)

    return {
      totalBaseGramos: resultado.totalBaseGramos,
      totalAjustadoGramos: resultado.totalAjustadoGramos,
      totalCompraGramos: resultado.totalCompraGramos,
      factorEstilo: resultado.factorEstilo,
      llevaCarneConHueso: resultado.llevaCarneConHueso,
      cortes: resultado.cortes.map((item) => ({
        ...item,
        label: corteConfig[item.corte].label,
      })),
    }
  }, [people, selectedCuts, servingStyle])

  const sugerencias = useMemo(
    () => getSugerencias(selectedCuts, servingStyle),
    [selectedCuts, servingStyle]
  )

  const prefillHref = useMemo(() => {
    const factorEstiloLabel = resultados.factorEstilo === 1 ? 'sin ajuste extra' : `factor ${resultados.factorEstilo.toFixed(2)}`
    const detalleCortes = resultados.cortes
      .map((item) => `${item.label}: ${toKg(item.gramosCompra)}`)
      .join(', ')

    const params = new URLSearchParams({
      asistentesCount: String(totalPersonas),
      notas: [
        'Calculado desde la herramienta de compra.',
        `${people.hombres} hombres, ${people.mujeres} mujeres y ${people.ninos} niños.`,
        `Cortes: ${selectedCuts.map((corte) => corteConfig[corte].label).join(', ') || 'sin definir'}.`,
        `Formato: ${estiloConfig[servingStyle].label} (${factorEstiloLabel}).`,
        `Base estimada: ${toKg(resultados.totalBaseGramos)}; ajustado: ${toKg(resultados.totalAjustadoGramos)}.`,
        `Compra recomendada: ${toKg(resultados.totalCompraGramos)}${detalleCortes ? ` (${detalleCortes})` : ''}.`,
        resultados.llevaCarneConHueso ? 'Se sumó margen extra para carne con hueso por rendimiento real.' : '',
      ].join(' '),
    })

    return `/nuevo?${params.toString()}`
  }, [people.hombres, people.mujeres, people.ninos, resultados.cortes, resultados.factorEstilo, resultados.llevaCarneConHueso, resultados.totalAjustadoGramos, resultados.totalBaseGramos, resultados.totalCompraGramos, selectedCuts, servingStyle, totalPersonas])

  const canGoNext =
    (currentStep === 0 && totalPersonas > 0) ||
    (currentStep === 1 && selectedCuts.length > 0) ||
    currentStep >= 2

  const updatePerson = (persona: Persona, delta: number) => {
    setPeople((prev) => ({
      ...prev,
      [persona]: Math.max(0, prev[persona] + delta),
    }))
  }

  const resumenPersonas = `${people.hombres} ${people.hombres === 1 ? 'hombre' : 'hombres'}, ${people.mujeres} ${people.mujeres === 1 ? 'mujer' : 'mujeres'} y ${people.ninos} ${people.ninos === 1 ? 'niño' : 'niños'}`

  const punto = puntoCoccion[servingStyle]

  const stepTransition = shouldReduceMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 350, damping: 30, duration: 0.28 }

  const stepVariants = useMemo(
    () => ({
      enter: shouldReduceMotion
        ? { opacity: 1, x: 0 }
        : { opacity: 0, x: transitionDirection > 0 ? 40 : -40 },
      center: { opacity: 1, x: 0 },
      exit: shouldReduceMotion
        ? { opacity: 1, x: 0 }
        : { opacity: 0, x: transitionDirection > 0 ? -40 : 40 },
    }),
    [shouldReduceMotion, transitionDirection]
  )

  return (
    <div className="flex flex-col gap-8">
      {/* Progreso — referencia Stitch */}
      <div className="flex flex-col gap-3">
        <div className="flex items-end justify-between">
          <span className="text-xs font-bold uppercase tracking-widest text-on-surface-variant dark:font-medium dark:text-[10px] dark:tracking-[0.1em]">
            Paso {currentStep + 1} de {steps.length}
          </span>
          <span className="font-headline text-lg font-black text-primary dark:font-extrabold dark:tracking-tight">
            {stepHeadlines[currentStep]}
          </span>
        </div>
        <div className="flex h-2 w-full gap-1 overflow-hidden rounded-full bg-surface-container dark:h-1.5">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className={cn(
                'h-full min-h-2 flex-1 rounded-full transition-colors',
                i < currentStep && 'bg-primary-fixed-dim dark:bg-primary/40',
                i === currentStep &&
                  'bg-primary-fixed shadow-[0_0_8px_rgba(249,115,22,0.4)] dark:bg-primary dark:shadow-[0_0_8px_rgba(249,115,22,0.4)]',
                i > currentStep && 'bg-surface-container dark:bg-surface-container'
              )}
            />
          ))}
        </div>
      </div>

      {/* Pasos 0–2 */}
      {currentStep < 3 && (
        <section className="flex min-w-0 flex-col gap-6 overflow-hidden rounded-xl bg-surface-container-lowest p-6 shadow-[0_8px_24px_rgba(162,56,0,0.06)] dark:border dark:border-outline-variant/10 dark:rounded-2xl dark:shadow-2xl">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={currentStep}
              className="flex min-w-0 flex-col gap-6"
              variants={stepVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={stepTransition}
            >
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-ember-gradient text-on-primary shadow-lg shadow-primary/20 dark:rounded-2xl">
                  <UtensilsCrossed className="h-6 w-6" aria-hidden />
                </div>
                <div>
                  <h2 className="font-headline text-xl font-extrabold tracking-tight text-on-surface">{steps[currentStep]}</h2>
                  <p className="text-sm font-medium text-on-surface-variant">
                    {currentStep === 0 && 'Ajustá cuántas personas vienen.'}
                    {currentStep === 1 && 'Elegí uno o varios tipos de corte.'}
                    {currentStep === 2 && 'Definí cómo van a comer.'}
                  </p>
                </div>
              </div>

              {currentStep === 0 && (
                <div className="space-y-3">
                  {(Object.keys(peopleConfig) as Persona[]).map((persona) => {
                    const config = peopleConfig[persona]
                    const Icon = config.icon
                    const count = people[persona]

                    return (
                      <div
                        key={persona}
                        role="group"
                        aria-label={`${config.label}: ${count}`}
                        className="flex w-full min-w-0 items-center justify-between gap-3 rounded-xl bg-surface-container-low px-3 py-3.5 sm:px-4 dark:border dark:border-outline-variant/5 dark:bg-surface-container"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <div className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl sm:h-12 sm:w-12', config.accent)}>
                            <Icon className="h-5 w-5 shrink-0" aria-hidden />
                          </div>
                          <p className="min-w-0 flex-1 text-base font-bold leading-tight tracking-tight text-on-surface sm:text-lg dark:font-semibold dark:text-on-surface/95">
                            {config.label}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            className={cn(
                              'flex h-11 w-11 shrink-0 items-center justify-center rounded-full border text-on-surface transition-colors sm:h-12 sm:w-12',
                              'border-outline-variant/40 bg-surface-container-high hover:bg-surface-container-highest',
                              'disabled:pointer-events-none disabled:border-outline-variant/25 disabled:bg-surface-variant/60 disabled:text-on-surface-variant/80',
                              'dark:border-outline-variant/25 dark:bg-surface-container-high dark:hover:bg-surface-container-highest',
                              'dark:disabled:border-outline-variant/20 dark:disabled:bg-surface-variant/50 dark:disabled:text-on-surface-variant/70'
                            )}
                            onClick={() => updatePerson(persona, -1)}
                            disabled={count === 0}
                            aria-label={`Quitar una persona de ${config.label}`}
                          >
                            <Minus className="h-4 w-4" aria-hidden />
                          </button>
                          <motion.span
                            key={count}
                            className="inline-block min-w-[2.25rem] shrink-0 text-center font-headline text-xl font-bold tabular-nums text-on-surface dark:text-on-surface/95"
                            aria-live="polite"
                            aria-atomic="true"
                            initial={false}
                            animate={
                              shouldReduceMotion
                                ? { scale: 1 }
                                : { scale: [1, 1.4, 1] }
                            }
                            transition={
                              shouldReduceMotion
                                ? { duration: 0 }
                                : {
                                    type: 'spring',
                                    stiffness: 500,
                                    damping: 25,
                                    duration: 0.25,
                                  }
                            }
                          >
                            {count}
                          </motion.span>
                          <button
                            type="button"
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ember-gradient text-on-primary shadow-lg shadow-primary/20 transition-opacity hover:opacity-95 active:opacity-90 sm:h-12 sm:w-12"
                            onClick={() => updatePerson(persona, 1)}
                            aria-label={`Agregar una persona a ${config.label}`}
                          >
                            <Plus className="h-4 w-4" aria-hidden />
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}

              {currentStep === 1 && (
                <div className="space-y-3">
                  <ToggleGroup
                    type="multiple"
                    value={selectedCuts}
                    onValueChange={(value) => setSelectedCuts((current) => normalizarSeleccionCortes(current, value))}
                    className="grid w-full gap-3"
                  >
                    {(Object.keys(corteConfig) as Corte[]).map((corte) => {
                      const Icon = corteConfig[corte].icon

                      return (
                        <ToggleGroupItem
                          key={corte}
                          value={corte}
                          variant="outline"
                          className="h-auto min-h-[56px] w-full min-w-0 shrink justify-start gap-3 whitespace-normal rounded-xl border border-outline-variant/30 bg-surface-container-low px-4 py-4 text-left data-[state=on]:border-primary data-[state=on]:bg-primary/10 data-[state=on]:text-primary dark:border-outline-variant/10 dark:bg-surface-container dark:data-[state=on]:bg-primary/15"
                        >
                          <Icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                          <span className="min-w-0 break-words font-bold text-on-surface dark:font-semibold">{corteConfig[corte].label}</span>
                        </ToggleGroupItem>
                      )
                    })}
                  </ToggleGroup>
                  <p className="text-xs leading-relaxed text-on-surface-variant">
                    Mixto es exclusivo: si lo elegís, reemplaza cualquier otra combinación.
                  </p>
                </div>
              )}

              {currentStep === 2 && (
                <ToggleGroup
                  type="single"
                  value={servingStyle}
                  onValueChange={(value) => {
                    if (value) setServingStyle(value as Estilo)
                  }}
                  className="grid w-full gap-3"
                >
                  {(Object.keys(estiloConfig) as Estilo[]).map((estilo) => {
                    const Icon = estiloConfig[estilo].icon

                    return (
                      <ToggleGroupItem
                        key={estilo}
                        value={estilo}
                        variant="outline"
                        className="h-auto min-h-[72px] w-full min-w-0 shrink items-start justify-start gap-3 whitespace-normal rounded-xl border border-outline-variant/30 bg-surface-container-low px-4 py-4 text-left data-[state=on]:border-primary data-[state=on]:bg-primary/10 data-[state=on]:text-primary dark:border-outline-variant/10 dark:bg-surface-container dark:data-[state=on]:bg-primary/15"
                      >
                        <Icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                        <div className="min-w-0 flex-1 text-left">
                          <p className="font-bold leading-snug text-on-surface dark:font-semibold">{estiloConfig[estilo].label}</p>
                          <p className="mt-0.5 break-words text-sm leading-snug text-on-surface-variant">{estiloConfig[estilo].hint}</p>
                        </div>
                      </ToggleGroupItem>
                    )
                  })}
                </ToggleGroup>
              )}
            </motion.div>
          </AnimatePresence>
        </section>
      )}

      {/* Paso resultado */}
      {currentStep === 3 && (
        <>
          <section className="flex flex-col gap-6 rounded-xl bg-surface-container-lowest p-6 shadow-[0_8px_24px_rgba(162,56,0,0.06)] dark:border dark:border-outline-variant/10 dark:rounded-2xl dark:shadow-2xl">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-ember-gradient text-on-primary shadow-lg shadow-primary/20 dark:rounded-2xl">
                <UtensilsCrossed className="h-6 w-6" aria-hidden />
              </div>
              <div>
                <h2 className="font-headline text-xl font-extrabold tracking-tight text-on-surface">Tu Compra Ideal</h2>
                <p className="text-sm font-medium text-on-surface-variant">
                  Calculado para {totalPersonas} {totalPersonas === 1 ? 'persona' : 'personas'}
                </p>
              </div>
            </div>

            <div className="space-y-3 dark:space-y-3">
              <div className="rounded-xl bg-surface-container-low p-4 dark:border dark:border-outline-variant/5 dark:bg-surface-container">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-on-surface-variant">Compra total recomendada</p>
                    <p className="mt-1 text-sm leading-relaxed text-on-surface-variant">Lo que te conviene comprar para este asado.</p>
                  </div>
                  <div className="text-right">
                    <span className="font-headline text-3xl font-black tracking-tight text-primary">
                      {formatKgValue(resultados.totalCompraGramos)}
                    </span>
                    <span className="ml-1 text-xs font-bold uppercase tracking-widest text-on-surface-variant">kg</span>
                  </div>
                </div>
              </div>

              {resultados.cortes.map((item) => {
                const Icon = corteConfig[item.corte].icon
                return (
                  <ResultadoCorteRow
                    key={item.corte}
                    item={item}
                    Icon={Icon}
                    countUpEnabled={countUpReady}
                  />
                )
              })}
            </div>

            <div className="rounded-xl bg-surface-container-low p-4 text-sm leading-relaxed text-on-surface-variant dark:border dark:border-outline-variant/5 dark:bg-surface-container">
              <p>Compra pensada para {resumenPersonas}, en formato {estiloConfig[servingStyle].label.toLowerCase()}.</p>
            </div>

            <div className="border-t border-outline-variant/15 pt-4 dark:border-outline-variant/20">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-widest text-on-surface-variant dark:text-[10px]">
                  Punto de cocción sugerido
                </span>
                <span className="text-xs font-bold text-primary dark:text-[10px] dark:uppercase dark:tracking-widest">{punto.label}</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-container dark:h-1">
                <div
                  className={cn(
                    'h-full rounded-full bg-ember-gradient shadow-[0_0_8px_rgba(249,115,22,0.4)] dark:shadow-[0_0_8px_rgba(249,115,22,0.4)]',
                    punto.barClass
                  )}
                />
              </div>
            </div>
          </section>

          {sugerencias.length > 0 && (
            <section className="flex flex-col gap-3.5">
              <div className="flex items-center gap-2 font-headline text-lg font-extrabold text-on-surface">
                <Star className="h-5 w-5 fill-primary/90 text-primary" aria-hidden />
                <h3>Te sugerimos</h3>
              </div>
              <p className="text-sm leading-relaxed text-on-surface-variant">{contextoSugerencias[servingStyle]}</p>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
                {sugerencias.map((sugerencia, index) => {
                  const Icon = index === 0 ? Flame : index === 1 ? Beef : Drumstick
                  const isLastOddCard = sugerencias.length % 2 === 1 && index === sugerencias.length - 1

                  return (
                    <div
                      key={sugerencia}
                      className={cn(
                        'group flex min-h-[104px] flex-col items-center justify-between rounded-xl bg-surface-container px-3 py-3 text-center shadow-[0_4px_14px_rgba(162,56,0,0.05)] transition-transform duration-200 hover:-translate-y-0.5 dark:border dark:border-outline-variant/5',
                        isLastOddCard && 'col-span-2 mx-auto w-full max-w-[calc(50%-0.3125rem)] sm:col-span-1 sm:max-w-none'
                      )}
                    >
                      <div className="flex w-full flex-col items-center gap-2">
                        <span
                          className={cn(
                            'inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em]',
                            index === 0
                              ? 'bg-tertiary-container text-on-tertiary-container'
                              : index === 1
                                ? 'bg-secondary-container text-on-secondary-container'
                                : 'bg-primary/10 text-primary'
                          )}
                        >
                          {index === 0 ? 'Infaltable' : index === 1 ? 'Muy buena' : 'Para sumar'}
                        </span>
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-container-high text-on-surface-variant transition-colors group-hover:bg-primary/10 group-hover:text-primary">
                          <Icon className="h-[18px] w-[18px]" aria-hidden />
                        </div>
                      </div>

                      <p className="mt-3 text-sm font-bold leading-snug text-on-surface sm:text-[15px]">{sugerencia}</p>
                    </div>
                  )
                })}
              </div>
            </section>
          )}

          <div className="flex flex-col gap-3">
            <Button
              asChild
              variant="ghost"
              className="h-14 w-full rounded-xl border-0 bg-ember-gradient font-headline text-lg font-extrabold text-on-primary shadow-lg shadow-primary/20 transition-all hover:bg-transparent hover:text-on-primary active:scale-[0.97] dark:rounded-2xl dark:shadow-xl"
            >
              <Link href="/" className="flex items-center justify-center gap-2">
                Finalizar
                <CheckCircle2 className="h-5 w-5" strokeWidth={2.25} />
              </Link>
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="h-14 w-full rounded-xl font-bold text-primary transition-all hover:bg-surface-container active:scale-[0.97] dark:border dark:border-outline-variant/20 dark:bg-surface-container-low dark:font-bold dark:text-on-surface-variant dark:hover:bg-surface-container dark:rounded-2xl"
              onClick={() => {
                setTransitionDirection(-1)
                setCurrentStep(2)
              }}
            >
              <ArrowLeft className="mr-2 h-5 w-5" />
              Anterior
            </Button>
          </div>
        </>
      )}

      {/* Navegación pasos 0–2 */}
      {currentStep < 3 && (
        <div className="flex gap-3">
          <Button
            type="button"
            variant="outline"
            className="h-14 flex-1 rounded-xl border-outline-variant/30 font-bold text-on-surface-variant dark:border-outline-variant/20 dark:bg-surface-container-low dark:text-on-surface-variant"
            onClick={() => {
              setTransitionDirection(-1)
              setCurrentStep((step) => Math.max(0, step - 1))
            }}
            disabled={currentStep === 0}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Anterior
          </Button>
          <Button
            type="button"
            disabled={currentStep === steps.length - 1 || !canGoNext}
            className="h-14 flex-1 rounded-xl bg-ember-gradient font-headline font-bold text-on-primary shadow-lg shadow-primary/20 hover:opacity-95 dark:rounded-2xl"
            onClick={() => {
              setTransitionDirection(1)
              setCurrentStep((step) => Math.min(steps.length - 1, step + 1))
            }}
          >
            Siguiente
            <ChevronRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      )}

    </div>
  )
}
