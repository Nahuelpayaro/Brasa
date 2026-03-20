'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Beef, ChevronLeft, ChevronRight, Drumstick, Minus, Plus, Sandwich, Soup, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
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
import { cn } from '@/lib/utils'

const steps = [
  '¿Cuántos comen?',
  '¿Qué comemos?',
  '¿Cómo comemos?',
  'Resultado',
] as const

const peopleConfig: Record<
  Persona,
  { label: string; accent: string; icon: typeof Users }
> = {
  hombres: { label: 'Hombres', accent: 'bg-primary/12 text-primary', icon: Users },
  mujeres: { label: 'Mujeres', accent: 'bg-chart-2/16 text-foreground', icon: Users },
  ninos: { label: 'Niños', accent: 'bg-chart-3/16 text-foreground', icon: Users },
}

const corteConfig: Record<
  Corte,
  { label: string; icon: typeof Beef }
> = {
  achuras: { label: 'Achuras', icon: Drumstick },
  carne_con_hueso: { label: 'Carne con hueso', icon: Beef },
  carne_sin_hueso: { label: 'Carne sin hueso', icon: Beef },
  mixto: { label: 'Mixto', icon: Soup },
}

const estiloConfig: Record<
  Estilo,
  { label: string; icon: typeof Sandwich; hint: string }
> = {
  al_plato: { label: 'Al plato', icon: Soup, hint: 'Porciones servidas y ritmo tranquilo.' },
  al_corte: { label: 'Al corte', icon: Beef, hint: 'Se sirve desde la tabla, vuelta tras vuelta.' },
  al_pan: { label: 'Al pan', icon: Sandwich, hint: 'Formato sanguchero y bien informal.' },
}

export function AsadoCalculator() {
  const [currentStep, setCurrentStep] = useState(0)
  const [people, setPeople] = useState<Record<Persona, number>>({
    hombres: 0,
    mujeres: 0,
    ninos: 0,
  })
  const [selectedCuts, setSelectedCuts] = useState<Corte[]>([])
  const [servingStyle, setServingStyle] = useState<Estilo>('al_plato')

  const totalPersonas = people.hombres + people.mujeres + people.ninos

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

  return (
    <div className="grid gap-5 lg:grid-cols-[1.05fr_0.95fr] lg:items-start">
      <section className="space-y-5">
        <Card className="surface-highlight border-none">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="section-kicker mb-2">Calculadora de asado</p>
                <CardTitle className="text-2xl sm:text-3xl">{steps[currentStep]}</CardTitle>
              </div>
              <div className="rounded-full border border-primary/15 bg-background/80 px-3 py-1 text-sm font-medium text-muted-foreground">
                Paso {currentStep + 1} de {steps.length}
              </div>
            </div>
            <Progress value={((currentStep + 1) / steps.length) * 100} className="mt-4 h-2.5" />
          </CardHeader>
          <CardContent className="space-y-5">
            {currentStep === 0 && (
              <div className="space-y-4">
                <p className="text-sm leading-6 text-muted-foreground">
                  Ajustá cuántas personas vienen. El cálculo se arma en base al perfil de consumo de cada grupo.
                </p>
                <div className="space-y-3">
                  {(Object.keys(peopleConfig) as Persona[]).map((persona) => {
                    const config = peopleConfig[persona]
                    const Icon = config.icon

                    return (
                      <div
                        key={persona}
                        className="surface-panel flex items-center justify-between gap-3 border-none px-4 py-4"
                      >
                        <div className="flex items-center gap-3">
                          <div className={cn('flex h-11 w-11 items-center justify-center rounded-2xl', config.accent)}>
                            <Icon className="h-5 w-5" />
                          </div>
                          <div>
                            <p className="text-base font-semibold">{config.label}</p>
                            <p className="text-sm text-muted-foreground">Cantidad actual: {people[persona]}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="h-11 w-11 rounded-full"
                            onClick={() => updatePerson(persona, -1)}
                            disabled={people[persona] === 0}
                          >
                            <Minus className="h-4 w-4" />
                          </Button>
                          <div className="flex h-11 min-w-12 items-center justify-center rounded-full bg-background px-3 text-base font-semibold">
                            {people[persona]}
                          </div>
                          <Button
                            type="button"
                            size="icon"
                            className="h-11 w-11 rounded-full"
                            onClick={() => updatePerson(persona, 1)}
                          >
                            <Plus className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {currentStep === 1 && (
              <div className="space-y-4">
                <p className="text-sm leading-6 text-muted-foreground">
                  Elegí uno o varios cortes. La calculadora suma los gramos recomendados por cada tipo seleccionado.
                </p>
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
                        className="surface-panel h-auto justify-start gap-3 rounded-[24px] border px-4 py-4 text-left data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
                      >
                        <Icon className="h-5 w-5 shrink-0" />
                        <span className="text-base font-medium">{corteConfig[corte].label}</span>
                      </ToggleGroupItem>
                    )
                  })}
                </ToggleGroup>
              </div>
            )}

            {currentStep === 2 && (
              <div className="space-y-4">
                <p className="text-sm leading-6 text-muted-foreground">
                  Definí cómo van a comer. Es una única elección para tener contexto rápido del formato de la juntada.
                </p>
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
                        className="surface-panel h-auto justify-start gap-3 rounded-[24px] border px-4 py-4 text-left data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
                      >
                        <Icon className="h-5 w-5 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-base font-medium">{estiloConfig[estilo].label}</p>
                          <p className="text-sm opacity-80">{estiloConfig[estilo].hint}</p>
                        </div>
                      </ToggleGroupItem>
                    )
                  })}
                </ToggleGroup>
              </div>
            )}

            {currentStep === 3 && (
              <div className="space-y-4">
                <div className="rounded-[24px] border border-primary/15 bg-background/75 px-4 py-4">
                  <p className="section-kicker mb-2">Resultado</p>
                  <p className="text-sm leading-6 text-muted-foreground">
                    Estimación lista para {totalPersonas} {totalPersonas === 1 ? 'persona' : 'personas'}, formato {estiloConfig[servingStyle].label.toLowerCase()}.
                  </p>
                </div>

                <div className="space-y-3">
                  {resultados.cortes.map((item) => (
                    <div key={item.corte} className="surface-panel border-none px-4 py-4">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-base font-medium">{item.label}</span>
                        <span className="text-lg font-semibold text-primary">{toKg(item.gramos)}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="surface-highlight px-4 py-5">
                  <p className="section-kicker mb-2">Total general</p>
                  <p className="premium-number text-3xl font-semibold">{toKg(resultados.totalGramos)}</p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Total: {toKg(resultados.totalGramos)} para {totalPersonas} {totalPersonas === 1 ? 'persona' : 'personas'}.
                  </p>
                </div>

                {sugerencias.length > 0 && (
                  <div className="surface-panel border-none px-4 py-5">
                    <p className="section-kicker mb-2">Te sugerimos</p>
                    <p className="mb-4 text-sm leading-6 text-muted-foreground">
                      Para este asado te recomendamos arrancar por estos cortes:
                    </p>
                    <div className="mb-4 rounded-[20px] bg-muted/60 px-4 py-3 text-sm leading-6 text-muted-foreground">
                      {contextoSugerencias[servingStyle]}
                    </div>
                    <div className="flex flex-wrap gap-2.5">
                      {sugerencias.map((sugerencia) => (
                        <div
                          key={sugerencia}
                          className="rounded-full border border-primary/15 bg-primary/10 px-3 py-2 text-sm font-medium text-foreground"
                        >
                          {sugerencia}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="surface-panel border-none px-4 py-5">
                  <p className="section-kicker mb-2">Siguiente paso</p>
                  <p className="mb-4 text-sm leading-6 text-muted-foreground">
                    Si ya te cierra esta compra, llevate el contexto al alta del asado para no volver a cargarlo de cero.
                  </p>
                  <Link href={prefillHref}>
                    <Button className="h-12 rounded-full px-5">
                      Usar este cálculo en un nuevo asado
                    </Button>
                  </Link>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            className="h-12 flex-1 rounded-full"
            onClick={() => setCurrentStep((step) => Math.max(0, step - 1))}
            disabled={currentStep === 0}
          >
            <ChevronLeft className="h-4 w-4" />
            Anterior
          </Button>
          <Button
            type="button"
            className="h-12 flex-1 rounded-full"
            onClick={() => setCurrentStep((step) => Math.min(steps.length - 1, step + 1))}
            disabled={currentStep === steps.length - 1 || !canGoNext}
          >
            Siguiente
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </section>

      <aside className="space-y-4 lg:sticky lg:top-24">
        <Card className="surface-panel border-none">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg">Resumen rapido</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="rounded-[22px] bg-muted/60 px-4 py-4">
              <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Personas</p>
              <p className="mt-2 font-semibold">{totalPersonas}</p>
            </div>
            <div className="rounded-[22px] bg-muted/60 px-4 py-4">
              <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Cortes elegidos</p>
              <p className="mt-2 font-semibold">
                {selectedCuts.length > 0
                  ? selectedCuts.map((corte) => corteConfig[corte].label).join(', ')
                  : 'Todavia sin cortes'}
              </p>
            </div>
            <div className="rounded-[22px] bg-muted/60 px-4 py-4">
              <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Estilo</p>
              <p className="mt-2 font-semibold">{estiloConfig[servingStyle].label}</p>
            </div>
            <div className="rounded-[22px] bg-muted/60 px-4 py-4">
              <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Total estimado</p>
              <p className="mt-2 text-xl font-semibold text-primary">{toKg(resultados.totalGramos)}</p>
            </div>
          </CardContent>
        </Card>
      </aside>
    </div>
  )
}
