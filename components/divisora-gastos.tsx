'use client'

import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Skeleton } from '@/components/ui/skeleton'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { ArrowUp, Calculator, CheckCircle, Info, Pencil, Save } from 'lucide-react'
import { getGastos, saveGastos, saveMyExpense } from '@/lib/asados-store'
import { calcularLiquidacion } from '@/lib/division-utils'
import { toast } from 'sonner'
import { formatearMoneda } from '@/lib/utils'
import type { AsadoGastoDetail, Division } from '@/lib/types'

export function DivisoraGastos({
  asadoId,
  asistentes,
  initialGastos = [],
  initialDivision,
  canEdit = true,
  ownExpenseContext,
}: {
  asadoId: string
  asistentes: string[]
  initialGastos?: AsadoGastoDetail[]
  initialDivision?: Division
  canEdit?: boolean
  ownExpenseContext?: {
    participantId: string
    participantName: string
    role: 'participant' | 'guest_participant'
  }
}) {
  const shouldReduceMotion = useReducedMotion()
  const [montos, setMontos] = useState<Record<string, string>>(() =>
    Object.fromEntries(asistentes.map((a) => [a, '']))
  )
  const [isLoading, setIsLoading] = useState(initialGastos.length === 0)
  const [isSaving, setIsSaving] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const canEditOwnOnly = !canEdit && Boolean(ownExpenseContext)
  const canEditAnything = canEdit || canEditOwnOnly

  useEffect(() => {
    if (initialGastos.length > 0) {
      const hayGastosGuardados = initialGastos.some((g) => asistentes.includes(g.nombre) && g.monto_total > 0)

      setMontos((prev) => {
        const updated = { ...prev }
        initialGastos.forEach((g) => {
          if (asistentes.includes(g.nombre) && g.monto_total > 0) {
            updated[g.nombre] = String(g.monto_total)
          }
        })
        return updated
      })

      setIsEditing(canEditAnything ? !hayGastosGuardados : false)
      setIsLoading(false)
      return
    }

    if (initialDivision && initialDivision.participantes.length > 0) {
      const hayDivisionGuardada = initialDivision.participantes.some(
        (participante) => asistentes.includes(participante.nombre) && participante.monto > 0,
      )

      setMontos((prev) => {
        const updated = { ...prev }
        initialDivision.participantes.forEach((participante) => {
          if (asistentes.includes(participante.nombre) && participante.monto > 0) {
            updated[participante.nombre] = String(participante.monto)
          }
        })
        return updated
      })

      setIsEditing(canEditAnything ? !hayDivisionGuardada : false)
      setIsLoading(false)
      return
    }

    getGastos(asadoId)
      .then((gastos) => {
        const hayGastosGuardados = gastos.some((g) => asistentes.includes(g.nombre) && g.monto_total > 0)

        setMontos((prev) => {
          const updated = { ...prev }
          gastos.forEach((g) => {
            if (asistentes.includes(g.nombre) && g.monto_total > 0) {
              updated[g.nombre] = String(g.monto_total)
            }
          })
          return updated
        })

        setIsEditing(canEditAnything ? !hayGastosGuardados : false)
      })
      .finally(() => setIsLoading(false))
  }, [asadoId, asistentes, canEditAnything, initialDivision, initialGastos])

  const pagos = useMemo(
    () => asistentes.map((a) => ({ nombre: a, monto: parseFloat(montos[a] || '0') || 0 })),
    [asistentes, montos]
  )

  const total = useMemo(() => pagos.reduce((s, p) => s + p.monto, 0), [pagos])
  const share = asistentes.length > 0 ? total / asistentes.length : 0
  const deudas = useMemo(() => calcularLiquidacion(pagos), [pagos])
  const ownExpenseAmount = ownExpenseContext ? parseFloat(montos[ownExpenseContext.participantName] || '0') || 0 : 0
  const editableNames = ownExpenseContext ? [ownExpenseContext.participantName] : asistentes

  const handleSave = async () => {
    setIsSaving(true)
    try {
      if (ownExpenseContext) {
        await saveMyExpense(asadoId, {
          montoTotal: ownExpenseAmount,
        })
      } else {
        await saveGastos(asadoId, pagos.filter((p) => p.monto > 0))
      }
      setIsEditing(false)
      toast.success('Gastos actualizados')
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return (
      <section className="space-y-4 rounded-[2rem] border border-outline-variant/10 bg-surface-container p-6 dark:border-white/5 dark:bg-surface-variant/30">
        <div className="flex items-center gap-3">
          <Skeleton className="h-11 w-11 rounded-2xl" />
          <Skeleton className="h-6 w-48" />
        </div>
        <Skeleton className="h-24 w-full rounded-2xl" />
      </section>
    )
  }

  return (
    <section className="space-y-6 rounded-[2rem] border border-outline-variant/10 bg-surface-container p-6 shadow-sm dark:border-white/5 dark:bg-surface-variant/30">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-on-primary shadow-[0_0_20px_rgba(249,115,22,0.3)] dark:h-11 dark:w-11 dark:rounded-2xl">
            <Calculator className="h-5 w-5" />
          </div>
          <h2 className="font-headline text-xl font-black tracking-tight text-on-surface dark:font-extrabold dark:text-[#e5e2e1]">
            Divisora de la juntada
          </h2>
        </div>
        {!isEditing && canEditAnything && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsEditing(true)}
            className="h-10 gap-1.5 rounded-xl px-3 text-on-surface-variant hover:text-on-surface"
          >
            <Pencil className="h-3.5 w-3.5" />
            {ownExpenseContext ? 'Mi aporte' : 'Editar'}
          </Button>
        )}
      </div>

      <div className="space-y-5">
        <p className="text-xs leading-relaxed text-on-surface-variant dark:text-sm">
          Registrá lo que puso cada persona para la juntada completa. Acá entran bebidas, postre y extras; el costo base del asado se guarda aparte para estadísticas.
        </p>

        {ownExpenseContext && (
          <div className="rounded-xl bg-primary/5 px-4 py-3 text-xs font-medium text-on-surface-variant dark:border dark:border-primary/10 dark:bg-primary/5 dark:text-on-surface-variant">
            Estás viendo el mismo contexto de división del asado, pero acá solo podés editar tu aporte.
          </div>
        )}

        {/* Monto por persona (referencia Stitch) — solo lectura cuando no editás */}
        {!isEditing && (
          <div className="space-y-2">
            <label className="ml-1 text-[10px] font-black uppercase tracking-widest text-on-surface-variant dark:tracking-[0.1em]">
              Monto por persona
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 font-black text-on-surface-variant dark:text-lg dark:text-primary">
                $
              </span>
              <Input
                readOnly
                value={String(Math.round(share))}
                className="h-12 w-full rounded-xl border-0 bg-surface-container-high py-3 pl-10 pr-4 font-bold text-on-surface dark:rounded-2xl dark:border dark:border-white/5 dark:bg-[#131313] dark:py-4 dark:text-xl"
              />
            </div>
          </div>
        )}

        {!isEditing && ownExpenseContext && (
          <div className="space-y-2">
            <label className="ml-1 text-[10px] font-black uppercase tracking-widest text-on-surface-variant dark:tracking-[0.1em]">
              Tu aporte
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 font-black text-on-surface-variant dark:text-lg dark:text-primary">
                $
              </span>
              <Input
                readOnly
                value={String(Math.round(ownExpenseAmount))}
                className="h-12 w-full rounded-xl border-0 bg-surface-container-high py-3 pl-10 pr-4 font-bold text-on-surface dark:rounded-2xl dark:border dark:border-white/5 dark:bg-[#131313] dark:py-4 dark:text-xl"
              />
            </div>
          </div>
        )}

        {/* Inputs por persona en edición */}
        {isEditing && canEditAnything && (
          <div className="space-y-2 rounded-2xl border border-outline-variant/15 bg-surface-container-lowest/80 p-4 dark:border-white/10 dark:bg-black/20">
            <p className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
              {ownExpenseContext ? 'Lo que pusiste' : 'Lo que puso cada uno'}
            </p>
            {editableNames.map((nombre) => (
              <div key={nombre} className="flex items-center gap-3">
                <span className="flex-1 truncate text-sm font-medium text-on-surface">{nombre}</span>
                <div className="relative w-32">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-on-surface-variant">
                    $
                  </span>
                  <Input
                    type="number"
                    min="0"
                    placeholder="0"
                    value={montos[nombre] ?? ''}
                    onChange={(e) => setMontos((prev) => ({ ...prev, [nombre]: e.target.value }))}
                    className="h-9 rounded-lg pl-7 text-sm"
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {total > 0 && (
          <>
            <div className="grid gap-3 border-t border-outline-variant/10 pt-4 sm:grid-cols-2 dark:border-white/5">
              <div className="rounded-2xl bg-surface-container-lowest px-3 py-3 text-xs text-on-surface-variant shadow-sm dark:bg-black/20 dark:ring-1 dark:ring-white/5">
                <span className="block uppercase tracking-[0.18em]">Total de la juntada</span>
                <strong className="mt-2 block text-lg text-on-surface">{formatearMoneda(total)}</strong>
              </div>
              <div className="rounded-2xl bg-surface-container-lowest px-3 py-3 text-xs text-on-surface-variant shadow-sm dark:bg-black/20 dark:ring-1 dark:ring-white/5">
                <span className="block uppercase tracking-[0.18em]">Parte igualitaria</span>
                <strong className="mt-2 block text-lg text-on-surface">{formatearMoneda(Math.round(share))}</strong>
              </div>
            </div>

            <div className="rounded-2xl border border-outline-variant/10 bg-surface-container-lowest p-5 shadow-sm dark:border-white/5 dark:bg-black/20">
              <h3 className="mb-4 text-[11px] font-black uppercase tracking-widest text-on-surface-variant dark:text-[11px]">
                Balance de Cuentas
              </h3>
              {deudas.length > 0 ? (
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
                    {deudas.map((d, i) => (
                      <motion.div
                        key={`${d.de}-${d.a}-${d.monto}-${i}`}
                        layout
                        variants={{
                          hidden: shouldReduceMotion
                            ? { opacity: 1, y: 0 }
                            : { opacity: 0, y: 10 },
                          visible: { opacity: 1, y: 0 },
                        }}
                        transition={{ duration: shouldReduceMotion ? 0 : 0.3 }}
                      >
                        {i > 0 && <div className="mb-4 h-px w-full bg-outline-variant/10 dark:bg-white/5" />}
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <ArrowUp className="h-5 w-5 shrink-0 text-primary" />
                            <span className="text-sm font-medium text-on-surface dark:font-semibold">
                              {d.de} le debe a {d.a}
                            </span>
                          </div>
                          <span className="font-black text-primary dark:text-[#ffb690]">{formatearMoneda(d.monto)}</span>
                        </div>
                      </motion.div>
                    ))}
                  </motion.div>
                </AnimatePresence>
              ) : (
                <p className="text-center text-sm text-on-surface-variant">Todos pusieron lo mismo.</p>
              )}
            </div>

            <div className="flex items-start gap-3 rounded-xl bg-tertiary-container/20 p-4 dark:border dark:border-primary/10 dark:bg-primary/5">
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-tertiary dark:text-primary" />
              <p className="text-xs font-semibold leading-snug text-on-tertiary-container dark:text-on-surface-variant dark:font-medium">
                Esta divisora sirve para calcular quién le debe a quién en la juntada. No modifica el costo base del asado que ves arriba.
              </p>
            </div>
          </>
        )}

        {isEditing && canEditAnything && (
          <Button
            onClick={handleSave}
            disabled={isSaving || (ownExpenseContext ? false : total === 0)}
            className="h-12 w-full gap-2 rounded-2xl bg-ember-gradient font-bold text-on-primary shadow-lg"
          >
            {isSaving ? (
              <>
                <Save className="h-4 w-4" />
                Guardando...
              </>
            ) : (
              <>
                <CheckCircle className="h-4 w-4" />
                Guardar gastos
              </>
            )}
          </Button>
        )}
      </div>
    </section>
  )
}
