'use client'

import { startTransition, useState, useCallback, useEffect, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Camera, Check, Loader2, MapPin, Plus, StickyNote, X } from 'lucide-react'
import { saveAsado, updateAsado, getNextNumero, getNombresAsistentes, getLugaresAsados } from '@/lib/asados-store'
import { AutocompleteInput } from '@/components/autocomplete-input'
import type { Asado } from '@/lib/types'
import { MAX_UPLOAD_FILES, uploadAsadoPhotoUrls } from '@/lib/upload-client'
import { avatarBackgroundForName } from '@/lib/avatar-colors'
import { cn, getErrorMessage } from '@/lib/utils'
import { toast } from 'sonner'
import { asadoSchema, limpiarAsistentes } from '@/lib/asado-validation'

interface AsistenteEntry {
  id: string
  nombre: string
}

function iniciales(nombre: string): string {
  const t = nombre.trim()
  if (!t) return '?'
  const parts = t.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    const a = parts[0][0] ?? ''
    const b = parts[1][0] ?? ''
    return `${a}${b}`.toUpperCase()
  }
  if (parts[0].length >= 2) return parts[0].slice(0, 2).toUpperCase()
  return parts[0].toUpperCase()
}

const fieldInputClass =
  'h-14 w-full rounded-xl border-0 bg-surface-container-high px-4 text-base text-on-surface shadow-none ring-0 placeholder:text-on-surface-variant/50 focus-visible:ring-2 focus-visible:ring-primary/40 dark:rounded-2xl dark:text-[#e5e2e1] dark:placeholder:text-on-surface-variant/40 dark:[color-scheme:dark]'

export function AsadoForm({
  initialAsistentesCount = 1,
  initialNotas,
}: {
  initialAsistentesCount?: number
  initialNotas?: string
}) {
  const router = useRouter()
  const shouldReduceMotion = useReducedMotion()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [nombresExistentes, setNombresExistentes] = useState<string[]>([])
  const [lugaresExistentes, setLugaresExistentes] = useState<string[]>([])
  const [fecha, setFecha] = useState('')
  const [lugar, setLugar] = useState('')
  const [asistentes, setAsistentes] = useState<AsistenteEntry[]>(() =>
    Array.from({ length: Math.max(1, initialAsistentesCount) }, () => ({
      id: crypto.randomUUID(),
      nombre: '',
    }))
  )
  const [montoTotal, setMontoTotal] = useState('')
  const [notas, setNotas] = useState(initialNotas ?? '')
  const [fotos, setFotos] = useState<File[]>([])
  const [fotoPreviews, setFotoPreviews] = useState<string[]>([])
  const [errores, setErrores] = useState<Record<string, string>>({})

  const asistentesLimpios = useMemo(
    () => limpiarAsistentes(asistentes.map((a) => a.nombre)),
    [asistentes]
  )

  const montoNumerico = Number.parseFloat(montoTotal)

  const addAsistente = () => {
    setAsistentes((prev) => [...prev, { id: crypto.randomUUID(), nombre: '' }])
  }

  const removeAsistente = (id: string) => {
    if (asistentes.length > 1) {
      setAsistentes((prev) => prev.filter((a) => a.id !== id))
    }
  }

  const updateAsistente = (id: string, nombre: string) => {
    setAsistentes((prev) => prev.map((a) => (a.id === id ? { ...a, nombre } : a)))
  }

  useEffect(() => {
    Promise.all([getNombresAsistentes(), getLugaresAsados()])
      .then(([nombres, lugares]) => {
        setNombresExistentes(nombres)
        setLugaresExistentes(lugares)
      })
      .catch(() => {})
  }, [])

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files || [])
      const totalPhotos = fotos.length + files.length

      if (totalPhotos > MAX_UPLOAD_FILES) {
        toast.error(`Podés cargar hasta ${MAX_UPLOAD_FILES} fotos por asado`)
        return
      }

      setFotos((prev) => [...prev, ...files])

      files.forEach((file) => {
        const reader = new FileReader()
        reader.onloadend = () => {
          setFotoPreviews((prev) => [...prev, reader.result as string])
        }
        reader.readAsDataURL(file)
      })
    },
    [fotos.length]
  )

  const removePhoto = (index: number) => {
    setFotos((prev) => prev.filter((_, i) => i !== index))
    setFotoPreviews((prev) => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrores({})

    const validacion = asadoSchema.safeParse({
      fecha,
      lugar,
      montoTotal: montoNumerico,
      asistentes: asistentesLimpios,
    })

    if (!validacion.success) {
      const nuevosErrores: Record<string, string> = {}
      validacion.error.errors.forEach((err) => {
        if (err.path[0]) nuevosErrores[String(err.path[0])] = err.message
      })
      setErrores(nuevosErrores)
      return
    }

    setIsSubmitting(true)

    try {
      const numero = await getNextNumero()
      const nuevoAsadoBase: Asado = {
        id: crypto.randomUUID(),
        numero,
        fecha,
        lugar,
        asistentes: asistentesLimpios,
        montoTotal: validacion.data.montoTotal,
        notas: notas || undefined,
        fotos: [],
        createdAt: new Date().toISOString(),
      }

      await saveAsado(nuevoAsadoBase)

      let nuevoAsado = nuevoAsadoBase

      if (fotos.length > 0) {
        try {
          const uploadedUrls = await uploadAsadoPhotoUrls(nuevoAsadoBase.id, fotos)
          nuevoAsado = {
            ...nuevoAsadoBase,
            fotos: uploadedUrls,
          }

          await updateAsado(nuevoAsado)
        } catch (photoError: unknown) {
          const photoMessage = getErrorMessage(photoError, 'No pudimos subir las fotos')

          toast.error(`Asado #${nuevoAsadoBase.numero} guardado, pero faltó subir fotos: ${photoMessage}`)

          startTransition(() => {
            router.push(`/asado/${nuevoAsadoBase.id}`)
            router.refresh()
          })

          return
        }
      }

      startTransition(() => {
        router.push('/')
        router.refresh()
      })
      toast.success(`Asado #${nuevoAsado.numero} guardado`)
    } catch (error: unknown) {
      const msg = getErrorMessage(error, 'No pudimos guardar el asado')
      console.error('Error saving asado:', msg)
      toast.error(`Error al guardar: ${msg}`)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8 pb-8">
      <section className="space-y-1">
        <h2 className="font-headline text-3xl font-extrabold tracking-tight text-on-surface">Nuevo Asado</h2>
        <p className="text-sm text-on-surface-variant">Organiza el ritual del fuego.</p>
      </section>

      <div className="space-y-6">
        {/* Fotos — referencia Stitch */}
        <div className="space-y-3">
          {fotoPreviews.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {fotoPreviews.map((preview, index) => (
                <div key={preview} className="relative aspect-square overflow-hidden rounded-xl">
                  <img
                    src={preview || '/placeholder.svg'}
                    alt={`Preview ${index + 1}`}
                    className="h-full w-full object-cover"
                  />
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    className="absolute right-1 top-1 h-7 w-7 rounded-md"
                    onClick={() => removePhoto(index)}
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          )}
          <label
            className={cn(
              'flex h-40 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-outline-variant/30 bg-surface-container-high transition-colors hover:border-primary/40 dark:h-44 dark:border-outline/30 dark:glass-panel'
            )}
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-surface shadow-sm dark:h-14 dark:w-14 dark:bg-surface-container-high dark:shadow-[0_0_20px_rgba(249,115,22,0.1)]">
              <Camera className="h-8 w-8 text-primary dark:h-9 dark:w-9" />
            </div>
            <span className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant dark:text-[10px] dark:font-bold dark:tracking-[0.15em]">
              Subir fotos del fuego
            </span>
            <input type="file" accept="image/*" multiple className="hidden" onChange={handleFileChange} />
          </label>
        </div>

        <div className="space-y-5">
          {/* Fecha */}
          <div className="space-y-2">
            <label htmlFor="fecha" className="ml-1 text-[10px] font-bold uppercase tracking-[0.15em] text-on-surface-variant dark:tracking-[0.15em]">
              Fecha del Encuentro
            </label>
            <Input
              id="fecha"
              type="date"
              value={fecha}
              onChange={(e) => setFecha(e.target.value)}
              required
              className={cn(fieldInputClass)}
            />
            {errores.fecha && <p className="text-xs text-destructive">{errores.fecha}</p>}
          </div>

          {/* Lugar */}
          <div className="space-y-2">
            <label htmlFor="lugar" className="ml-1 text-[10px] font-bold uppercase tracking-[0.15em] text-on-surface-variant">
              Lugar / Quincho
            </label>
            <div className="relative">
              <MapPin className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-outline-variant dark:text-primary/60" />
              <AutocompleteInput
                id="lugar"
                placeholder="Ej: Casa de Juan"
                value={lugar}
                onChange={setLugar}
                opciones={lugaresExistentes}
                required
                className={cn(fieldInputClass, 'pl-12')}
              />
            </div>
            {errores.lugar && <p className="text-xs text-destructive">{errores.lugar}</p>}
          </div>

          {/* Monto */}
          <div className="space-y-2">
            <label htmlFor="monto" className="ml-1 text-[10px] font-bold uppercase tracking-[0.15em] text-on-surface-variant">
              Presupuesto Estimado ($)
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-bold text-on-surface-variant dark:text-primary">
                $
              </span>
              <Input
                id="monto"
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={montoTotal}
                onChange={(e) => setMontoTotal(e.target.value)}
                required
                className={cn(fieldInputClass, 'pl-8 font-headline text-lg font-semibold')}
              />
            </div>
            <p className="text-xs text-on-surface-variant/80">Solo carne, carbón y base del asado. La divisora va aparte.</p>
            {errores.montoTotal && <p className="text-xs text-destructive">{errores.montoTotal}</p>}
          </div>

          {/* Asistentes */}
          <div className="space-y-3">
            <div className="flex items-end justify-between px-1">
              <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-on-surface-variant">Asistentes</p>
              <a
                href="#notas-field"
                className="text-xs font-bold text-primary dark:text-[10px] dark:uppercase dark:tracking-wider"
              >
                Ver todos
              </a>
            </div>
            <div
              id="asistentes-row"
              className="hide-scrollbar flex scroll-mt-28 gap-3 overflow-x-auto pb-2"
            >
              <AnimatePresence initial={false}>
                {asistentes.map((asistente) => {
                  const filled = asistente.nombre.trim().length > 0
                  const ini = iniciales(asistente.nombre)
                  const avatarBg = avatarBackgroundForName(asistente.nombre)
                  return (
                    <motion.div
                      key={asistente.id}
                      layout
                      className={cn(
                        'flex w-[132px] flex-shrink-0 flex-col items-center gap-2 overflow-hidden',
                        !filled && 'opacity-60 dark:opacity-40'
                      )}
                      initial={
                        shouldReduceMotion ? false : { scale: 0.5, opacity: 0 }
                      }
                      animate={{ scale: 1, opacity: 1 }}
                      exit={
                        shouldReduceMotion
                          ? { opacity: 0, transition: { duration: 0 } }
                          : {
                              scale: 0.8,
                              opacity: 0,
                              height: 0,
                              transition: { duration: 0.2, ease: [0.4, 0, 1, 1] },
                            }
                      }
                      transition={
                        shouldReduceMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 400, damping: 25 }
                      }
                    >
                      <div className="relative">
                        <div
                          className={cn(
                            'flex h-14 w-14 items-center justify-center rounded-full border-2 text-sm font-bold transition-colors duration-[400ms] ease-in-out',
                            filled && avatarBg
                              ? 'border-white/25 text-white'
                              : 'border-transparent bg-surface-container text-on-surface-variant dark:glass-panel dark:border-transparent'
                          )}
                          style={
                            filled && avatarBg
                              ? { backgroundColor: avatarBg, transition: 'background-color 400ms ease' }
                              : { transition: 'background-color 400ms ease' }
                          }
                        >
                          {ini.slice(0, 2)}
                        </div>
                        {filled && (
                          <div className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-on-primary shadow-lg dark:shadow-lg">
                            <Check className="h-3 w-3" strokeWidth={3} />
                          </div>
                        )}
                      </div>
                      <AutocompleteInput
                        placeholder="Nombre"
                        value={asistente.nombre}
                        onChange={(v) => updateAsistente(asistente.id, v)}
                        opciones={nombresExistentes}
                        className="h-10 min-h-0 rounded-lg border-0 bg-surface-container-high px-2 text-center text-xs dark:glass-panel"
                      />
                      {asistentes.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeAsistente(asistente.id)}
                          className="text-[10px] font-semibold text-destructive"
                        >
                          Quitar
                        </button>
                      )}
                    </motion.div>
                  )
                })}
              </AnimatePresence>
              <button
                type="button"
                onClick={addAsistente}
                className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-full border-2 border-transparent bg-surface-container-high text-on-surface-variant transition-colors hover:border-primary/40 dark:border-2 dark:border-dashed dark:border-outline/40 dark:glass-panel dark:hover:border-primary/60"
                aria-label="Agregar asistente"
              >
                <Plus className="h-6 w-6 text-primary" />
              </button>
            </div>
            {errores.asistentes && <p className="text-xs text-destructive">{errores.asistentes}</p>}
          </div>

          {/* Notas */}
          <div className="space-y-2">
            <label htmlFor="notas-field" className="ml-1 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.15em] text-on-surface-variant">
              <StickyNote className="h-3.5 w-3.5 text-primary" aria-hidden />
              Notas
            </label>
            {initialNotas && (
              <div className="rounded-2xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm text-on-surface-variant">
                Trajimos este contexto desde la calculadora para que arranques más rápido.
              </div>
            )}
            <Textarea
              id="notas-field"
              placeholder="Anécdotas, qué se comió, quién asó..."
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
              rows={3}
              className="min-h-[96px] resize-none rounded-2xl border-0 bg-surface-container-high px-4 py-3 text-on-surface placeholder:text-on-surface-variant/50 focus-visible:ring-2 focus-visible:ring-primary/40 dark:glass-panel dark:text-[#e5e2e1]"
            />
          </div>
        </div>
      </div>

      {/* Barra fija sobre el bottom nav */}
      <div className="pointer-events-none fixed bottom-[96px] left-0 right-0 z-40 flex justify-center px-0 pb-[env(safe-area-inset-bottom)]">
        <div className="pointer-events-auto flex w-full max-w-[390px] gap-4 border-t border-outline-variant/10 bg-surface/90 px-6 py-4 backdrop-blur-md dark:border-[#584237]/10 dark:bg-[#0e0e0e]/80 dark:py-5 dark:backdrop-blur-xl">
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={() => router.back()}
            className="h-14 flex-1 rounded-2xl border-outline-variant/30 font-headline text-sm font-bold tracking-tight text-on-surface-variant transition-transform active:scale-95 dark:glass-panel dark:text-[#e5e2e1]"
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="ghost"
            disabled={isSubmitting}
            className="signature-gradient h-14 flex-[1.5] rounded-2xl font-headline text-sm font-bold tracking-tight text-on-primary shadow-[0_8px_24px_rgba(162,56,0,0.15)] transition-transform hover:bg-transparent hover:text-on-primary hover:opacity-95 active:scale-95 dark:font-extrabold dark:tracking-wide dark:shadow-[0_12px_24px_rgba(249,115,22,0.25)]"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Guardando...
              </>
            ) : (
              <span className="dark:uppercase">Guardar Asado</span>
            )}
          </Button>
        </div>
      </div>
    </form>
  )
}
