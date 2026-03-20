'use client'

import { startTransition, useCallback, useEffect, useMemo, useState } from 'react'
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  MessageCircle,
  Plus,
  ReceiptText,
  Save,
  Sparkles,
} from 'lucide-react'
import { AutocompleteInput } from '@/components/autocomplete-input'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  getAsados,
  getContactos,
  getDivisiones,
  getNombresContactoYAsistentes,
  saveAliasContacto,
  saveDivision,
} from '@/lib/asados-store'
import {
  calcularLiquidacion,
  normalizarParticipantesDivision,
  validarParticipantesDivision,
  type Deuda,
} from '@/lib/division-utils'
import type { Asado, Contacto, Division } from '@/lib/types'
import { formatearFecha, formatearMoneda, getErrorMessage } from '@/lib/utils'
import { toast } from 'sonner'

interface ParticipanteEntry {
  id: string
  nombre: string
  monto: string
}

const steps = ['¿Quién puso qué?', 'Confirmación', 'Resultado', 'Compartir'] as const

function buildWhatsAppUrl(deuda: Deuda, alias?: string) {
  const texto = alias
    ? `Buenas ${deuda.de}, le debés ${formatearMoneda(deuda.monto)} a ${deuda.a}. Podés transferir al alias: ${alias}`
    : `Buenas ${deuda.de}, le debés ${formatearMoneda(deuda.monto)} a ${deuda.a}.`

  return `https://wa.me/?text=${encodeURIComponent(texto)}`
}

function getDivisionNombre() {
  return `Division ${new Date().toLocaleDateString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })}`
}

export function StandaloneDivisora({
  initialNombresSugeridos = [],
  initialContactos = [],
  initialDivisiones = [],
  initialAsados = [],
}: {
  initialNombresSugeridos?: string[]
  initialContactos?: Contacto[]
  initialDivisiones?: Division[]
  initialAsados?: Asado[]
}) {
  const [mode, setMode] = useState<'welcome' | 'wizard'>('welcome')
  const [currentStep, setCurrentStep] = useState(0)
  const [activeDivision, setActiveDivision] = useState<Division | null>(null)
  const [divisionName, setDivisionName] = useState(getDivisionNombre())
  const [participantes, setParticipantes] = useState<ParticipanteEntry[]>([
    { id: crypto.randomUUID(), nombre: '', monto: '' },
    { id: crypto.randomUUID(), nombre: '', monto: '' },
  ])
  const [nombresSugeridos, setNombresSugeridos] = useState<string[]>(initialNombresSugeridos)
  const [contactos, setContactos] = useState<Contacto[]>(initialContactos)
  const [divisiones, setDivisiones] = useState<Division[]>(initialDivisiones)
  const [asados, setAsados] = useState<Asado[]>(initialAsados)
  const [selectedAsadoId, setSelectedAsadoId] = useState<string>('none')
  const [aliasDrafts, setAliasDrafts] = useState<Record<string, string>>({})
  const [isSavingAlias, setIsSavingAlias] = useState<string | null>(null)
  const [isSavingDivision, setIsSavingDivision] = useState(false)
  const [hasSavedDivision, setHasSavedDivision] = useState(false)

  const loadData = useCallback(() => {
    Promise.all([getNombresContactoYAsistentes(), getContactos(), getDivisiones(), getAsados()])
      .then(([nombres, contactosData, divisionesData, asadosData]) => {
        setNombresSugeridos(nombres)
        setContactos(contactosData)
        setDivisiones(divisionesData)
        setAsados(asadosData)
      })
      .catch((error: unknown) => {
        toast.error(getErrorMessage(error, 'No pudimos cargar la divisora'))
      })
  }, [])

  useEffect(() => {
    if (
      initialNombresSugeridos.length === 0 &&
      initialContactos.length === 0 &&
      initialDivisiones.length === 0 &&
      initialAsados.length === 0
    ) {
      loadData()
    }
  }, [initialAsados.length, initialContactos.length, initialDivisiones.length, initialNombresSugeridos.length, loadData])

  const participantesNormalizados = useMemo(
    () => {
      return participantes
        .map((participante) => ({
          id: participante.id,
          nombre: participante.nombre,
          monto: Number.parseFloat(participante.monto) || 0,
        }))
        .map((participante) => {
          const [normalizado] = normalizarParticipantesDivision([participante])

          return {
            id: participante.id,
            nombre: normalizado?.nombre ?? '',
            monto: normalizado?.monto ?? 0,
          }
        })
        .filter((participante) => participante.nombre.length > 0)
    },
    [participantes]
  )

  const validationErrors = useMemo(
    () =>
      validarParticipantesDivision(
        participantes.map((participante) => ({
          nombre: participante.nombre,
          monto: Number.parseFloat(participante.monto) || 0,
        }))
      ),
    [participantes]
  )

  const total = useMemo(
    () => participantesNormalizados.reduce((acc, participante) => acc + participante.monto, 0),
    [participantesNormalizados]
  )

  const deudas = useMemo(
    () => calcularLiquidacion(participantesNormalizados.map(({ nombre, monto }) => ({ nombre, monto }))),
    [participantesNormalizados]
  )

  const contactosPorNombre = useMemo(
    () =>
      Object.fromEntries(contactos.map((contacto) => [contacto.nombre.trim().toLowerCase(), contacto])),
    [contactos]
  )
  const asadosPorId = useMemo(
    () => Object.fromEntries(asados.map((asado) => [asado.id, asado])),
    [asados]
  )
  const linkedAsado = activeDivision?.asadoId ? asadosPorId[activeDivision.asadoId] : undefined
  const isViewingSavedDivision = activeDivision !== null

  const canContinue =
    (currentStep === 0 && validationErrors.length === 0) ||
    currentStep === 1 ||
    currentStep === 2

  const startNewDivision = () => {
    setActiveDivision(null)
    setMode('wizard')
    setCurrentStep(0)
    setParticipantes([
      { id: crypto.randomUUID(), nombre: '', monto: '' },
      { id: crypto.randomUUID(), nombre: '', monto: '' },
    ])
    setDivisionName(getDivisionNombre())
    setSelectedAsadoId('none')
    setAliasDrafts({})
    setHasSavedDivision(false)
  }

  const openSavedDivision = (division: Division) => {
    setActiveDivision(division)
    setMode('wizard')
    setCurrentStep(2)
    setParticipantes(
      division.participantes.map((participante) => ({
        id: participante.id,
        nombre: participante.nombre,
        monto: String(participante.monto),
      }))
    )
    setDivisionName(division.nombre)
    setSelectedAsadoId(division.asadoId ?? 'none')
    setAliasDrafts({})
    setHasSavedDivision(true)
  }

  const duplicateDivision = (division: Division) => {
    setActiveDivision(null)
    setMode('wizard')
    setCurrentStep(0)
    setParticipantes(
      division.participantes.map((participante) => ({
        id: crypto.randomUUID(),
        nombre: participante.nombre,
        monto: String(participante.monto),
      }))
    )
    setDivisionName(`${division.nombre} copia`)
    setSelectedAsadoId(division.asadoId ?? 'none')
    setAliasDrafts({})
    setHasSavedDivision(false)
  }

  const addParticipante = () => {
    setParticipantes((prev) => [...prev, { id: crypto.randomUUID(), nombre: '', monto: '' }])
  }

  const updateParticipante = (id: string, patch: Partial<ParticipanteEntry>) => {
    setParticipantes((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)))
  }

  const handleSaveAlias = async (nombre: string) => {
    const alias = aliasDrafts[nombre]?.trim()
    if (!alias) {
      toast.error('Cargá un alias antes de guardar')
      return
    }

    setIsSavingAlias(nombre)
    try {
      await saveAliasContacto(nombre, alias)
      setContactos((prev) => {
        const key = nombre.toLowerCase()
        const existing = prev.find((contacto) => contacto.nombre.toLowerCase() === key)
        if (existing) {
          return prev.map((contacto) =>
            contacto.nombre.toLowerCase() === key ? { ...contacto, alias } : contacto
          )
        }
        return [
          ...prev,
          {
            id: crypto.randomUUID(),
            nombre,
            alias,
            createdAt: new Date().toISOString(),
          },
        ]
      })
      toast.success(`Alias guardado para ${nombre}`)
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, 'No se pudo guardar el alias'))
    } finally {
      setIsSavingAlias(null)
    }
  }

  const handleSaveDivision = async () => {
    if (hasSavedDivision) {
      setMode('welcome')
      setActiveDivision(null)
      startTransition(() => loadData())
      return
    }

    setIsSavingDivision(true)
    try {
      await saveDivision({
        nombre: divisionName.trim() || getDivisionNombre(),
        total,
        asadoId: selectedAsadoId !== 'none' ? selectedAsadoId : undefined,
        participantes: participantesNormalizados.map(({ nombre, monto }) => ({ nombre, monto })),
      })
      setHasSavedDivision(true)
      toast.success('Division guardada')
      startTransition(() => loadData())
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, 'No se pudo guardar la division'))
    } finally {
      setIsSavingDivision(false)
    }
  }

  if (mode === 'welcome') {
    return (
      <div className="space-y-5">
        <section className="surface-highlight relative overflow-hidden px-5 py-6 sm:px-6">
          <div className="absolute right-0 top-0 h-24 w-24 rounded-full bg-primary/10 blur-3xl" />
          <div className="premium-chip mb-4">
            <Sparkles className="h-3.5 w-3.5" />
            Gastos del grupo
          </div>
          <h1 className="premium-number text-4xl sm:text-5xl">¿Qué rompimos?</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
            Armá una división nueva, resolvé quién le debe a quién y dejá todo listo para cobrar sin dramas.
          </p>
          <Button className="mt-6 h-12 rounded-full px-5" onClick={startNewDivision}>
            Nueva división
          </Button>
        </section>

        <section className="space-y-3">
          <div>
            <p className="section-kicker mb-2">Historial</p>
            <h2 className="text-2xl">Divisiones guardadas</h2>
          </div>

          {divisiones.length === 0 ? (
            <div className="surface-panel px-4 py-8 text-center text-sm text-muted-foreground">
              Todavía no hay divisiones guardadas.
            </div>
          ) : (
            <div className="space-y-3">
              {divisiones.map((division) => (
                <div key={division.id} className="surface-panel px-4 py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-base font-semibold">{division.nombre}</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {formatearFecha(division.createdAt.slice(0, 10), {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        })}
                      </p>
                    </div>
                    <div className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                      {formatearMoneda(division.total)}
                    </div>
                  </div>
                  <p className="mt-3 text-sm text-muted-foreground">
                    {division.participantes.length} participantes
                  </p>
                  <Button
                    variant="outline"
                    className="mt-4 h-10 rounded-full"
                    onClick={() => openSavedDivision(division)}
                  >
                    <Eye className="h-4 w-4" />
                    Ver división
                  </Button>
                  <Button
                    variant="ghost"
                    className="mt-2 h-10 rounded-full"
                    onClick={() => duplicateDivision(division)}
                  >
                    <Copy className="h-4 w-4" />
                    Duplicar como nueva
                  </Button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    )
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1.05fr_0.95fr] lg:items-start">
      <section className="space-y-5">
        <Card className="surface-highlight border-none">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="section-kicker mb-2">
                  {isViewingSavedDivision ? 'Division guardada' : 'Divisora standalone'}
                </p>
                <CardTitle className="text-2xl sm:text-3xl">{steps[currentStep]}</CardTitle>
              </div>
              <div className="rounded-full border border-primary/15 bg-background/80 px-3 py-1 text-sm font-medium text-muted-foreground">
                Paso {currentStep + 1} de {steps.length}
              </div>
            </div>
            <Progress value={((currentStep + 1) / steps.length) * 100} className="mt-4 h-2.5" />
          </CardHeader>

          <CardContent className="space-y-5">
            {isViewingSavedDivision && activeDivision && (
              <div className="rounded-[24px] border border-primary/15 bg-background/75 px-4 py-4">
                <p className="section-kicker mb-2">Historial</p>
                <p className="text-base font-semibold">{activeDivision.nombre}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Guardada el{' '}
                  {formatearFecha(activeDivision.createdAt.slice(0, 10), {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                  {linkedAsado ? ` · vinculada al asado #${linkedAsado.numero}` : ''}
                </p>
              </div>
            )}

            {currentStep === 0 && (
              <div className="space-y-4">
                <p className="text-sm leading-6 text-muted-foreground">
                  Sumá a cada persona con lo que puso. Si alguien no puso nada, dejá el monto en 0.
                </p>

                <div className="space-y-2">
                  <Label htmlFor="division-name">Nombre de la división</Label>
                  <Input
                    id="division-name"
                    value={divisionName}
                    onChange={(event) => setDivisionName(event.target.value)}
                    className="h-11 rounded-lg"
                    placeholder="Cumple de Nico, previa del sábado..."
                    disabled={isViewingSavedDivision}
                  />
                </div>

                {validationErrors.length > 0 && (
                  <div className="rounded-[24px] border border-amber-500/20 bg-amber-500/8 px-4 py-4 text-sm text-amber-950 dark:text-amber-100">
                    <p className="font-medium">Antes de seguir, revisá esto:</p>
                    <ul className="mt-2 space-y-1 text-sm">
                      {validationErrors.map((error) => (
                        <li key={error}>{error}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="space-y-3">
                  {participantes.map((participante, index) => (
                    <div key={participante.id} className="surface-panel border-none px-4 py-4">
                      <p className="mb-3 text-sm font-medium text-muted-foreground">Participante {index + 1}</p>
                      <div className="grid gap-3 sm:grid-cols-[1fr_150px]">
                        <AutocompleteInput
                          value={participante.nombre}
                          onChange={(value) => updateParticipante(participante.id, { nombre: value })}
                          opciones={nombresSugeridos}
                          placeholder="Nombre"
                          disabled={isViewingSavedDivision}
                        />
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                          <Input
                            type="number"
                            min="0"
                            value={participante.monto}
                            onChange={(event) => updateParticipante(participante.id, { monto: event.target.value })}
                            className="h-11 rounded-lg pl-7"
                            placeholder="0"
                            disabled={isViewingSavedDivision}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {!isViewingSavedDivision && (
                  <Button variant="outline" className="h-11 w-full rounded-full" onClick={addParticipante}>
                    <Plus className="h-4 w-4" />
                    Agregar participante
                  </Button>
                )}
              </div>
            )}

            {currentStep === 1 && (
              <div className="space-y-4">
                <p className="text-sm leading-6 text-muted-foreground">
                  Revisá el resumen antes de calcular. Si está todo bien, confirmá y seguimos.
                </p>
                <div className="space-y-3">
                  {participantesNormalizados.map((participante) => (
                    <div key={participante.id} className="surface-panel border-none px-4 py-4">
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-medium">{participante.nombre}</span>
                        <span className="text-primary font-semibold">{formatearMoneda(participante.monto)}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="surface-panel border-none px-4 py-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm text-muted-foreground">Total</span>
                    <span className="text-lg font-semibold">{formatearMoneda(total)}</span>
                  </div>
                </div>

                <Button className="h-12 w-full rounded-full" onClick={() => setCurrentStep(2)}>
                  Confirmar y calcular
                </Button>
              </div>
            )}

            {currentStep === 2 && (
              <div className="space-y-4">
                <div className="rounded-[24px] border border-primary/15 bg-background/75 px-4 py-4">
                  <p className="section-kicker mb-2">Resultado</p>
                  <p className="text-sm leading-6 text-muted-foreground">
                    Esto es lo mínimo que hace falta mover para que todos queden a mano.
                  </p>
                </div>

                {deudas.length > 0 ? (
                  <div className="space-y-3">
                    {deudas.map((deuda) => {
                      const acreedor = contactosPorNombre[deuda.a.toLowerCase()]

                      return (
                        <div key={`${deuda.de}-${deuda.a}-${deuda.monto}`} className="surface-panel border-none px-4 py-4">
                          <div className="flex items-center gap-2 text-sm">
                            <span className="font-medium">{deuda.de}</span>
                            <ArrowRight className="h-4 w-4 text-muted-foreground" />
                            <span className="font-medium">{deuda.a}</span>
                            <span className="ml-auto font-semibold text-primary">{formatearMoneda(deuda.monto)}</span>
                          </div>
                          {acreedor?.alias && (
                            <p className="mt-2 text-xs text-muted-foreground">
                              Alias de {deuda.a}: <span className="font-medium text-foreground">{acreedor.alias}</span>
                            </p>
                          )}
                        </div>
                      )
                    })}
                  </div>
                ) : total === 0 ? (
                  <div className="surface-panel border-none px-4 py-8 text-center text-sm text-muted-foreground">
                    Nadie cargó gastos todavía. Sumá al menos un monto mayor a 0 para ver el reparto.
                  </div>
                ) : (
                  <div className="surface-panel border-none px-4 py-8 text-center text-sm text-muted-foreground">
                    Todos pusieron lo mismo. Esta vez no hay que perseguir a nadie.
                  </div>
                )}
              </div>
            )}

            {currentStep === 3 && (
              <div className="space-y-4">
                <p className="text-sm leading-6 text-muted-foreground">
                  Compartí cada deuda por WhatsApp y, si falta alias, cargalo para dejarlo guardado.
                </p>

                {deudas.length === 0 && (
                  <div className="surface-panel border-none px-4 py-8 text-center text-sm text-muted-foreground">
                    Como no hay deudas pendientes, podés guardar la división igual para dejarla en el historial.
                  </div>
                )}

                {deudas.map((deuda) => {
                  const acreedor = contactosPorNombre[deuda.a.toLowerCase()]
                  const aliasGuardado = acreedor?.alias
                  const aliasValue = aliasDrafts[deuda.a] ?? aliasGuardado ?? ''

                  return (
                    <div key={`${deuda.de}-${deuda.a}-${deuda.monto}`} className="surface-panel border-none px-4 py-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-medium">
                            {deuda.de} le debe {formatearMoneda(deuda.monto)} a {deuda.a}
                          </p>
                          {aliasGuardado ? (
                            <p className="mt-1 text-sm text-muted-foreground">
                              Alias: <span className="font-medium text-foreground">{aliasGuardado}</span>
                            </p>
                          ) : (
                            <div className="mt-3 space-y-2">
                              <Label htmlFor={`alias-${deuda.a}`}>Alias de {deuda.a}</Label>
                              <div className="flex gap-2">
                                <Input
                                  id={`alias-${deuda.a}`}
                                  value={aliasValue}
                                  onChange={(event) =>
                                    setAliasDrafts((prev) => ({ ...prev, [deuda.a]: event.target.value }))
                                  }
                                  placeholder="alias.cbu.mp"
                                  className="h-11 rounded-lg"
                                />
                                <Button
                                  type="button"
                                  variant="outline"
                                  className="h-11 rounded-full"
                                  onClick={() => handleSaveAlias(deuda.a)}
                                  disabled={isSavingAlias === deuda.a}
                                >
                                  <Save className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                          )}
                        </div>

                        <a
                          href={buildWhatsAppUrl(deuda, aliasGuardado || aliasDrafts[deuda.a])}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm"
                        >
                          <MessageCircle className="h-4 w-4" />
                          WhatsApp
                        </a>
                      </div>
                    </div>
                  )
                })}

                <div className="surface-panel border-none px-4 py-4">
                  <p className="section-kicker mb-2">Opcional</p>
                  <p className="mb-3 text-sm leading-6 text-muted-foreground">
                    ¿Esto fue en un asado? Vinculalo para tenerlo en tu historial.
                  </p>
                  <Select
                    value={selectedAsadoId}
                    onValueChange={setSelectedAsadoId}
                    disabled={isViewingSavedDivision}
                  >
                    <SelectTrigger className="h-11 w-full rounded-lg bg-background">
                      <SelectValue placeholder="Elegí un asado" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No vincular</SelectItem>
                      {asados.map((asado) => (
                        <SelectItem key={asado.id} value={asado.id}>
                          Asado #{asado.numero} · {asado.lugar}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <Button
                  className="h-12 w-full rounded-full"
                  onClick={handleSaveDivision}
                  disabled={isSavingDivision}
                >
                  {isViewingSavedDivision ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      Volver al historial
                    </>
                  ) : hasSavedDivision ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      Volver al inicio
                    </>
                  ) : (
                    <>
                      <ReceiptText className="h-4 w-4" />
                      Guardar división
                    </>
                  )}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            className="h-12 flex-1 rounded-full"
            onClick={() => {
              if (currentStep === 0) {
                setMode('welcome')
                setActiveDivision(null)
                return
              }
              setCurrentStep((step) => Math.max(0, step - 1))
            }}
          >
            <ChevronLeft className="h-4 w-4" />
            {currentStep === 0 ? 'Volver' : 'Anterior'}
          </Button>
          {currentStep !== 1 && currentStep < 3 && (
            <Button
              type="button"
              className="h-12 flex-1 rounded-full"
              onClick={() => setCurrentStep((step) => Math.min(3, step + 1))}
              disabled={!canContinue}
            >
              Siguiente
              <ChevronRight className="h-4 w-4" />
            </Button>
          )}
        </div>
      </section>

      <aside className="space-y-4 lg:sticky lg:top-24">
        <Card className="surface-panel border-none">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg">Resumen rápido</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {activeDivision && (
              <div className="rounded-[22px] bg-muted/60 px-4 py-4">
                <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Division</p>
                <p className="mt-2 font-semibold">{activeDivision.nombre}</p>
              </div>
            )}
            <div className="rounded-[22px] bg-muted/60 px-4 py-4">
              <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Participantes</p>
              <p className="mt-2 font-semibold">{participantesNormalizados.length}</p>
            </div>
            <div className="rounded-[22px] bg-muted/60 px-4 py-4">
              <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Total</p>
              <p className="mt-2 text-xl font-semibold text-primary">{formatearMoneda(total)}</p>
            </div>
            <div className="rounded-[22px] bg-muted/60 px-4 py-4">
              <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Movimientos</p>
              <p className="mt-2 font-semibold">{deudas.length}</p>
            </div>
            <div className="rounded-[22px] bg-muted/60 px-4 py-4">
              <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Estado</p>
              <p className="mt-2 font-semibold">
                {isViewingSavedDivision
                  ? 'Historial'
                  : hasSavedDivision
                    ? 'Guardada'
                    : currentStep < 2
                      ? 'En edición'
                      : 'Lista para compartir'}
              </p>
            </div>
          </CardContent>
        </Card>
      </aside>
    </div>
  )
}
