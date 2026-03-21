'use client'

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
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
  getSugerencias,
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
  const v = (gramos / 1000).toFixed(1)
  return { value: v, unit: 'kg' }
}

type CorteResultado = {
  corte: Corte
  gramos: number
  label: string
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
  const animatedGramos = useCountUp(item.gramos, {
    duration: 800,
    enabled: countUpEnabled,
  })
  const parts = kgParts(Math.max(0, animatedGramos))

  return (
    <div className="flex items-center justify-between rounded-xl bg-surface-container-low p-4 dark:border dark:border-outline-variant/5 dark:bg-surface-container">
      <div className="flex items-center gap-3">
        <Icon className="h-5 w-5 shrink-0 text-primary dark:text-primary/80" />
        <span className="font-bold text-on-surface dark:font-semibold dark:text-on-surface/90">{item.label}</span>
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
  const prevStepRef = useRef(0)
  const [currentStep, setCurrentStep] = useState(0)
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
      setCountUpReady(false)
      return
    }
    if (shouldReduceMotion) {
      setCountUpReady(true)
      return
    }
    const id = window.setTimeout(() => setCountUpReady(true), 100)
    return () => clearTimeout(id)
  }, [currentStep, shouldReduceMotion])

  const resultados = useMemo(() => {
    const resultado = calcularResultadoAsado(people, selectedCuts)

    return {
      totalGramos: resultado.totalGramos,
      cortes: resultado.cortes.map((item) => ({
        ...item,
        label: corteConfig[item.corte].label,
      })),
    }
  }, [people, selectedCuts])

  const sugerencias = useMemo(
    () => getSugerencias(selectedCuts, servingStyle),
    [selectedCuts, servingStyle]
  )

  const prefillHref = useMemo(() => {
    const params = new URLSearchParams({
      asistentesCount: String(totalPersonas),
      notas: [
        'Calculado desde la herramienta de compra.',
        `${people.hombres} hombres, ${people.mujeres} mujeres y ${people.ninos} niños.`,
        `Cortes: ${selectedCuts.map((corte) => corteConfig[corte].label).join(', ') || 'sin definir'}.`,
        `Formato: ${estiloConfig[servingStyle].label}.`,
        `Compra estimada: ${toKg(resultados.totalGramos)}.`,
      ].join(' '),
    })

    return `/nuevo?${params.toString()}`
  }, [people.hombres, people.mujeres, people.ninos, resultados.totalGramos, selectedCuts, servingStyle, totalPersonas])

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

  const punto = puntoCoccion[servingStyle]

  const direction = currentStep > prevStepRef.current ? 1 : currentStep < prevStepRef.current ? -1 : 1

  useLayoutEffect(() => {
    prevStepRef.current = currentStep
  }, [currentStep])

  const stepTransition = shouldReduceMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 350, damping: 30, duration: 0.28 }

  const stepVariants = useMemo(
    () => ({
      enter: shouldReduceMotion
        ? { opacity: 1, x: 0 }
        : { opacity: 0, x: direction > 0 ? 40 : -40 },
      center: { opacity: 1, x: 0 },
      exit: shouldReduceMotion
        ? { opacity: 1, x: 0 }
        : { opacity: 0, x: direction > 0 ? -40 : 40 },
    }),
    [direction, shouldReduceMotion]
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
                <ToggleGroup
                  type="multiple"
                  value={selectedCuts}
                  onValueChange={(value) => setSelectedCuts(value as Corte[])}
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
            <section className="flex flex-col gap-4">
              <h3 className="flex items-center gap-2 font-headline text-lg font-extrabold text-on-surface">
                <Star className="h-5 w-5 fill-primary/90 text-primary" aria-hidden />
                Te sugerimos
              </h3>
              <p className="text-sm leading-relaxed text-on-surface-variant">{contextoSugerencias[servingStyle]}</p>
              <div className="grid grid-cols-2 gap-3">
                {sugerencias.slice(0, 2).map((sugerencia, index) => (
                  <div
                    key={sugerencia}
                    className="flex flex-col gap-3 rounded-xl bg-surface-container p-4 dark:border dark:border-outline-variant/5"
                  >
                    <div className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-lg bg-surface-container-high">
                      {index === 0 ? (
                        <Flame className="h-10 w-10 text-on-surface-variant" />
                      ) : (
                        <Beef className="h-10 w-10 text-on-surface-variant" />
                      )}
                    </div>
                    <div>
                      <span
                        className={cn(
                          'mb-1 inline-block rounded-md px-2 py-0.5 text-[10px] font-bold uppercase',
                          index === 0
                            ? 'bg-tertiary-container text-on-tertiary-container'
                            : 'bg-secondary-container text-on-secondary-container'
                        )}
                      >
                        {index === 0 ? 'Especial' : 'Entrada'}
                      </span>
                      <p className="text-sm font-bold leading-tight text-on-surface">{sugerencia}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <div className="flex flex-col gap-3">
            <Button
              asChild
              variant="ghost"
              className="h-14 w-full rounded-xl border-0 bg-ember-gradient font-headline text-lg font-extrabold text-on-primary shadow-lg shadow-primary/20 transition-all hover:bg-transparent hover:text-on-primary active:scale-[0.97] dark:rounded-2xl dark:shadow-xl"
            >
              <Link href={prefillHref} className="flex items-center justify-center gap-2">
                Finalizar
                <CheckCircle2 className="h-5 w-5" strokeWidth={2.25} />
              </Link>
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="h-14 w-full rounded-xl font-bold text-primary transition-all hover:bg-surface-container active:scale-[0.97] dark:border dark:border-outline-variant/20 dark:bg-surface-container-low dark:font-bold dark:text-on-surface-variant dark:hover:bg-surface-container dark:rounded-2xl"
              onClick={() => setCurrentStep(2)}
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
            onClick={() => setCurrentStep((step) => Math.max(0, step - 1))}
            disabled={currentStep === 0}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Anterior
          </Button>
          <Button
            type="button"
            disabled={currentStep === steps.length - 1 || !canGoNext}
            className="h-14 flex-1 rounded-xl bg-ember-gradient font-headline font-bold text-on-primary shadow-lg shadow-primary/20 hover:opacity-95 dark:rounded-2xl"
            onClick={() => setCurrentStep((step) => Math.min(steps.length - 1, step + 1))}
          >
            Siguiente
            <ChevronRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      )}

    </div>
  )
}
