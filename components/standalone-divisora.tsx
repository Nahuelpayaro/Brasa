'use client'

import { startTransition, useCallback, useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { formatDistanceToNow } from 'date-fns'
import { es } from 'date-fns/locale'
import {
  ArrowRight,
  Beer,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  IceCream,
  Link2,
  MessageCircle,
  Pencil,
  Pizza,
  Plus,
  PlusCircle,
  ReceiptText,
  Save,
  Share2,
  SlidersHorizontal,
  Trash2,
  UserPlus,
  UtensilsCrossed,
} from 'lucide-react'
import { AutocompleteInput } from '@/components/autocomplete-input'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
  updateDivision,
  deleteDivision,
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
  const mensaje = alias
    ? `Buenas ${deuda.de}, le debés ${formatearMoneda(deuda.monto)} a ${deuda.a}. Podés transferir al alias: ${alias}`
    : `Buenas ${deuda.de}, le debés ${formatearMoneda(deuda.monto)} a ${deuda.a}.`

  return `https://wa.me/?text=${encodeURIComponent(mensaje)}`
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

  const shouldReduceMotion = useReducedMotion()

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
  // We're in read-only mode when viewing a saved division that's not being edited
  const isReadOnly = Boolean(hasSavedDivision && activeDivision && currentStep !== 0)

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

  const editDivision = (division: Division) => {
    setActiveDivision(division)
    setMode('wizard')
    setCurrentStep(0)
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

  const handleDeleteDivision = async (divisionId: string) => {
    if (!confirm('¿Estás seguro de que querés eliminar esta división?')) {
      return
    }
    try {
      await deleteDivision(divisionId)
      setDivisiones((prev) => prev.filter((d) => d.id !== divisionId))
      toast.success('División eliminada')
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, 'No se pudo eliminar la división'))
    }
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
    if (hasSavedDivision && activeDivision) {
      // Update existing division
      setIsSavingDivision(true)
      try {
        await updateDivision(activeDivision.id, {
          nombre: divisionName.trim() || getDivisionNombre(),
          total,
          participantes: participantesNormalizados.map(({ id, nombre, monto }) => ({ id, nombre, monto })),
        })
        toast.success('División actualizada')
        setMode('welcome')
        setActiveDivision(null)
        startTransition(() => loadData())
      } catch (error: unknown) {
        toast.error(getErrorMessage(error, 'No se pudo actualizar la división'))
      } finally {
        setIsSavingDivision(false)
      }
      return
    }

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

  const divisionRowIcons = [Beer, IceCream, Pizza, UtensilsCrossed] as const

  if (mode === 'welcome') {
    return (
      <div className="space-y-8">
        <div className="space-y-2">
          <h1 className="font-headline text-4xl font-extrabold tracking-tighter text-on-surface">¿Qué rompimos?</h1>
          <p className="font-medium text-on-surface-variant">Cuentas claras, amistades... bueno, ponele.</p>
        </div>

        <button
          type="button"
          onClick={startNewDivision}
          className="signature-gradient flex w-full items-center justify-between gap-4 rounded-2xl p-6 text-left shadow-[0_8px_24px_rgba(162,56,0,0.15)] transition-all duration-200 active:scale-95 dark:shadow-[0_8px_32px_rgba(249,115,22,0.15)]"
        >
          <div>
            <span className="font-headline block text-xl font-bold text-on-primary dark:text-white">Nueva división</span>
            <span className="text-sm text-on-primary/80 dark:text-white/80">Empezá a cargar gastos de cero</span>
          </div>
          <div className="rounded-xl bg-white/20 p-3 backdrop-blur-sm">
            <PlusCircle className="h-8 w-8 text-on-primary dark:text-white" strokeWidth={2} />
          </div>
        </button>

        <div className="space-y-4 rounded-2xl bg-surface-container-low p-5 dark:border dark:border-outline-variant/20 dark:bg-transparent dark:glass-card">
          <div className="flex items-center justify-between">
            <div className="flex flex-1 flex-col items-center gap-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-container dark:bg-primary/20 dark:ring-1 dark:ring-primary/30">
                <UserPlus className="h-5 w-5 text-on-primary-container dark:text-primary" />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant dark:text-[9px] dark:tracking-[0.15em] dark:text-primary">
                Participantes
              </span>
            </div>
            <div className="mb-6 h-[2px] flex-1 bg-outline-variant/30 dark:mb-6 dark:h-px dark:bg-outline/30" />
            <div className="flex flex-1 flex-col items-center gap-2 opacity-50 dark:opacity-40">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-container-highest dark:bg-surface-variant">
                <SlidersHorizontal className="h-5 w-5 text-on-surface-variant" />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant dark:text-[9px] dark:tracking-[0.15em]">
                Resultados
              </span>
            </div>
            <div className="mb-6 h-[2px] flex-1 bg-outline-variant/30 dark:mb-6 dark:h-px dark:bg-outline/30" />
            <div className="flex flex-1 flex-col items-center gap-2 opacity-50 dark:opacity-40">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-container-highest dark:bg-surface-variant">
                <Share2 className="h-5 w-5 text-on-surface-variant" />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant dark:text-[9px] dark:tracking-[0.15em]">
                WhatsApp
              </span>
            </div>
          </div>
        </div>

        <section className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <h2 className="font-headline text-xl font-bold text-on-surface dark:text-lg">Rupturas anteriores</h2>
            <span className="rounded-full bg-primary-container/20 px-3 py-1 text-xs font-bold text-primary dark:border dark:border-primary/20 dark:bg-primary/10 dark:text-[10px] dark:font-extrabold dark:uppercase dark:tracking-wider">
              Historial
            </span>
          </div>

          {divisiones.length === 0 ? (
            <div className="rounded-2xl bg-surface-container-low px-4 py-8 text-center text-sm text-on-surface-variant dark:glass-card">
              Todavía no hay divisiones guardadas.
            </div>
          ) : (
            <div className="space-y-3">
              {divisiones.map((division, index) => {
                const RowIcon = divisionRowIcons[index % divisionRowIcons.length]
                return (
                  <div
                    key={division.id}
                    className="rounded-2xl bg-surface-container-lowest dark:glass-card"
                  >
                    <button
                      type="button"
                      className="flex w-full items-center gap-4 p-4 text-left transition-transform active:scale-[0.98]"
                      onClick={() => openSavedDivision(division)}
                    >
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-orange-100 dark:border dark:border-primary/20 dark:bg-primary/10">
                        <RowIcon className="h-6 w-6 text-orange-600 dark:text-primary" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate font-bold text-on-surface">{division.nombre}</h3>
                        <p className="text-xs text-on-surface-variant dark:text-[11px] dark:uppercase dark:tracking-wide">
                          {formatDistanceToNow(new Date(division.createdAt), { addSuffix: true, locale: es })} •{' '}
                          {division.participantes.length}{' '}
                          {division.participantes.length === 1 ? 'persona' : 'personas'}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="font-bold text-primary dark:text-on-surface">{formatearMoneda(division.total)}</p>
                        <span className="mt-1 inline-block rounded bg-[#dcfce7] px-2 py-0.5 text-[10px] font-bold uppercase text-green-700 dark:bg-emerald-400/10 dark:text-emerald-400 dark:ring-1 dark:ring-emerald-400/20">
                          Guardada
                        </span>
                      </div>
                    </button>
                    <div className="flex gap-2 border-t border-outline-variant/10 px-4 pb-3 pt-2 dark:border-outline/10">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-8 rounded-full text-xs text-on-surface-variant"
                        onClick={(e) => {
                          e.stopPropagation()
                          duplicateDivision(division)
                        }}
                      >
                        <Copy className="mr-1 h-3.5 w-3.5" />
                        Duplicar
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-8 rounded-full text-xs text-on-surface-variant"
                        onClick={(e) => {
                          e.stopPropagation()
                          editDivision(division)
                        }}
                      >
                        <Pencil className="mr-1 h-3.5 w-3.5" />
                        Editar
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-8 rounded-full text-xs text-destructive"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleDeleteDivision(division.id)
                        }}
                      >
                        <Trash2 className="mr-1 h-3.5 w-3.5" />
                        Eliminar
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>

        <div className="border-t border-outline-variant/10 pt-4 text-center dark:border-outline/10">
          <button
            type="button"
            onClick={startNewDivision}
            className="inline-flex items-center gap-2 text-sm font-medium text-stitch-secondary dark:text-xs dark:font-bold dark:uppercase dark:tracking-widest dark:text-primary"
          >
            <Link2 className="h-4 w-4" />
            ¿Querés vincular esto a un asado existente?
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <section className="space-y-5">
        <div className="rounded-2xl bg-surface-container-lowest p-5 shadow-[0_8px_24px_rgba(162,56,0,0.06)] dark:border dark:border-outline-variant/10 dark:shadow-2xl">
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
                {isViewingSavedDivision ? 'División guardada' : 'Divisora'}
              </p>
              <h2 className="font-headline text-2xl font-extrabold text-on-surface sm:text-3xl">{steps[currentStep]}</h2>
            </div>
            <div className="shrink-0 rounded-full border border-primary/15 bg-surface-container-low px-3 py-1 text-xs font-semibold text-on-surface-variant dark:bg-white/10">
              Paso {currentStep + 1} de {steps.length}
            </div>
          </div>
          <div className="mb-6 h-2 w-full overflow-hidden rounded-full bg-surface-container">
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${((currentStep + 1) / steps.length) * 100}%` }}
            />
          </div>

          <div className="space-y-5">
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
                    disabled={isReadOnly}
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
                          disabled={isReadOnly}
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
                            disabled={isReadOnly}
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
                  <AnimatePresence mode="popLayout">
                    <motion.div
                      layout
                      className="space-y-3"
                      initial="hidden"
                      animate="visible"
                      variants={{
                        hidden: {},
                        visible: {
                          transition: {
                            staggerChildren: shouldReduceMotion ? 0 : 0.07,
                          },
                        },
                      }}
                    >
                      {deudas.map((deuda) => {
                        const acreedor = contactosPorNombre[deuda.a.toLowerCase()]

                        return (
                          <motion.div
                            key={`${deuda.de}-${deuda.a}-${deuda.monto}`}
                            layout
                            className="surface-panel border-none px-4 py-4"
                            variants={{
                              hidden: shouldReduceMotion
                                ? { opacity: 1, y: 0 }
                                : { opacity: 0, y: 10 },
                              visible: { opacity: 1, y: 0 },
                            }}
                            transition={{ duration: shouldReduceMotion ? 0 : 0.3 }}
                          >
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
                          </motion.div>
                        )
                      })}
                    </motion.div>
                  </AnimatePresence>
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

                {deudas.length > 0 && (
                <AnimatePresence mode="popLayout">
                  <motion.div
                    layout
                    className="space-y-4"
                    initial="hidden"
                    animate="visible"
                    variants={{
                      hidden: {},
                      visible: {
                        transition: {
                          staggerChildren: shouldReduceMotion ? 0 : 0.07,
                        },
                      },
                    }}
                  >
                {deudas.map((deuda) => {
                  const acreedor = contactosPorNombre[deuda.a.toLowerCase()]
                  const aliasGuardado = acreedor?.alias
                  const aliasValue = aliasDrafts[deuda.a] ?? aliasGuardado ?? ''

                  return (
                    <motion.div
                      key={`${deuda.de}-${deuda.a}-${deuda.monto}`}
                      layout
                      className="surface-panel border-none px-4 py-4"
                      variants={{
                        hidden: shouldReduceMotion
                          ? { opacity: 1, y: 0 }
                          : { opacity: 0, y: 10 },
                        visible: { opacity: 1, y: 0 },
                      }}
                      transition={{ duration: shouldReduceMotion ? 0 : 0.3 }}
                    >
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
                    </motion.div>
                  )
                })}
                  </motion.div>
                </AnimatePresence>
                )}

                <div className="surface-panel border-none px-4 py-4">
                  <p className="section-kicker mb-2">Opcional</p>
                  <p className="mb-3 text-sm leading-6 text-muted-foreground">
                    ¿Esto fue en un asado? Vinculalo para tenerlo en tu historial.
                  </p>
                  <Select
                    value={selectedAsadoId}
                    onValueChange={setSelectedAsadoId}
                    disabled={isReadOnly}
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
                  ) : hasSavedDivision && activeDivision ? (
                    <>
                      <ReceiptText className="h-4 w-4" />
                      Actualizar división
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
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            className="h-14 flex-1 rounded-xl border-outline-variant/30 dark:border-outline-variant/20 dark:bg-surface-container-low"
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
              className="h-14 flex-1 rounded-xl bg-ember-gradient font-headline font-bold text-on-primary shadow-lg shadow-primary/20 hover:opacity-95"
              onClick={() => setCurrentStep((step) => Math.min(3, step + 1))}
              disabled={!canContinue}
            >
              Siguiente
              <ChevronRight className="h-4 w-4" />
            </Button>
          )}
        </div>
      </section>
    </div>
  )
}
