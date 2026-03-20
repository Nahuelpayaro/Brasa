'use client'

import { startTransition, useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { PageShell } from '@/components/page-shell'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import {
  ArrowLeft,
  Calculator,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Divide,
  DollarSign,
  ImageIcon,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Save,
  StickyNote,
  Trash2,
  Users,
  X,
} from 'lucide-react'
import { getAsadoById, deleteAsado, updateAsado, getNombresAsistentes, getLugaresAsados } from '@/lib/asados-store'
import { AutocompleteInput } from '@/components/autocomplete-input'
import type { Asado } from '@/lib/types'
import { DivisoraGastos } from '@/components/divisora-gastos'
import { MAX_UPLOAD_FILES, uploadPhotos } from '@/lib/upload-client'
import { formatearFecha, formatearMoneda, getErrorMessage } from '@/lib/utils'
import { toast } from 'sonner'
import { asadoSchema, limpiarAsistentes } from '@/lib/asado-validation'

interface AsistenteEntry {
  id: string
  nombre: string
}

interface AsadoDetailPageProps {
  asadoId: string
  initialAsado: Asado | null
  initialLoadError?: string | null
  initialNombresExistentes?: string[]
  initialLugaresExistentes?: string[]
}

export function AsadoDetailPage({
  asadoId,
  initialAsado,
  initialLoadError = null,
  initialNombresExistentes = [],
  initialLugaresExistentes = [],
}: AsadoDetailPageProps) {
  const router = useRouter()
  const [asado, setAsado] = useState<Asado | null>(initialAsado)
  const [isLoading, setIsLoading] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(initialLoadError)
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(null)
  const closeLightboxRef = useRef<HTMLButtonElement>(null)
  const touchStartX = useRef<number>(0)

  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [editFecha, setEditFecha] = useState('')
  const [editLugar, setEditLugar] = useState('')
  const [editMontoTotal, setEditMontoTotal] = useState('')
  const [editNotas, setEditNotas] = useState('')
  const [editAsistentes, setEditAsistentes] = useState<AsistenteEntry[]>([])
  const [editFotosExistentes, setEditFotosExistentes] = useState<string[]>([])
  const [editFotosNuevas, setEditFotosNuevas] = useState<File[]>([])
  const [editFotosPreviews, setEditFotosPreviews] = useState<string[]>([])
  const [nombresExistentes, setNombresExistentes] = useState<string[]>(initialNombresExistentes)
  const [lugaresExistentes, setLugaresExistentes] = useState<string[]>(initialLugaresExistentes)

  const fotos = asado?.fotos ?? []

  const openLightbox = (index: number) => setSelectedPhotoIndex(index)
  const closeLightbox = useCallback(() => setSelectedPhotoIndex(null), [])
  const prevPhoto = useCallback(
    () => setSelectedPhotoIndex((i) => (i !== null ? (i - 1 + fotos.length) % fotos.length : null)),
    [fotos.length]
  )
  const nextPhoto = useCallback(
    () => setSelectedPhotoIndex((i) => (i !== null ? (i + 1) % fotos.length : null)),
    [fotos.length]
  )

  useEffect(() => {
    if (selectedPhotoIndex === null) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeLightbox()
      if (e.key === 'ArrowLeft') prevPhoto()
      if (e.key === 'ArrowRight') nextPhoto()
    }
    document.addEventListener('keydown', handleKeyDown)
    closeLightboxRef.current?.focus()
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [closeLightbox, nextPhoto, prevPhoto, selectedPhotoIndex])

  useEffect(() => {
    if (initialNombresExistentes.length > 0 && initialLugaresExistentes.length > 0) return

    Promise.all([getNombresAsistentes(), getLugaresAsados()])
      .then(([nombres, lugares]) => {
        setNombresExistentes(nombres)
        setLugaresExistentes(lugares)
      })
      .catch(() => {})
  }, [initialLugaresExistentes.length, initialNombresExistentes.length])

  const loadAsado = useCallback(() => {
    setIsLoading(true)
    getAsadoById(asadoId)
      .then((found) => {
        setAsado(found || null)
        setLoadError(null)
        setIsLoading(false)
      })
      .catch((error: unknown) => {
        setLoadError(getErrorMessage(error, 'No pudimos cargar este asado'))
        setIsLoading(false)
      })
  }, [asadoId])

  const handleDelete = async () => {
    if (!asado) return
    try {
      await deleteAsado(asado.id)
      router.push('/')
    } catch (error) {
      const msg = getErrorMessage(error, 'No se pudo eliminar el asado')
      toast.error(`No se pudo eliminar el asado: ${msg}`)
    }
  }

  const enterEditMode = () => {
    if (!asado) return
    setEditFecha(asado.fecha)
    setEditLugar(asado.lugar)
    setEditMontoTotal(String(asado.montoTotal))
    setEditNotas(asado.notas ?? '')
    setEditAsistentes(asado.asistentes.map((nombre) => ({ id: crypto.randomUUID(), nombre })))
    setEditFotosExistentes([...asado.fotos])
    setEditFotosNuevas([])
    setEditFotosPreviews([])
    setIsEditing(true)
  }

  const cancelEdit = () => {
    setIsEditing(false)
    setEditFotosNuevas([])
    setEditFotosPreviews([])
  }

  const addAsistente = () => {
    setEditAsistentes((prev) => [...prev, { id: crypto.randomUUID(), nombre: '' }])
  }

  const removeAsistente = (id: string) => {
    if (editAsistentes.length > 1) {
      setEditAsistentes((prev) => prev.filter((a) => a.id !== id))
    }
  }

  const updateAsistenteNombre = (id: string, nombre: string) => {
    setEditAsistentes((prev) => prev.map((a) => (a.id === id ? { ...a, nombre } : a)))
  }

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    const totalPhotos = editFotosExistentes.length + editFotosNuevas.length + files.length

    if (totalPhotos > MAX_UPLOAD_FILES) {
      toast.error(`Podés guardar hasta ${MAX_UPLOAD_FILES} fotos por asado`)
      return
    }

    setEditFotosNuevas((prev) => [...prev, ...files])
    files.forEach((file) => {
      const reader = new FileReader()
      reader.onloadend = () => {
        setEditFotosPreviews((prev) => [...prev, reader.result as string])
      }
      reader.readAsDataURL(file)
    })
  }, [editFotosExistentes.length, editFotosNuevas.length])

  const removeNewPhoto = (index: number) => {
    setEditFotosNuevas((prev) => prev.filter((_, i) => i !== index))
    setEditFotosPreviews((prev) => prev.filter((_, i) => i !== index))
  }

  const handleSave = async () => {
    if (!asado) return
    setIsSaving(true)
    try {
      const nuevasUrls = await uploadPhotos(editFotosNuevas)
      const asistentesLimpios = editAsistentes.map((a) => a.nombre)

      const validacion = asadoSchema.safeParse({
        fecha: editFecha,
        lugar: editLugar,
        montoTotal: parseFloat(editMontoTotal),
        asistentes: limpiarAsistentes(asistentesLimpios),
      })

      if (!validacion.success) {
        toast.error(validacion.error.errors[0]?.message ?? 'Revisá los datos antes de guardar')
        setIsSaving(false)
        return
      }

      const asadoActualizado: Asado = {
        ...asado,
        fecha: editFecha,
        lugar: editLugar,
        montoTotal: validacion.data.montoTotal,
        notas: editNotas || undefined,
        asistentes: validacion.data.asistentes,
        fotos: [...editFotosExistentes, ...nuevasUrls],
      }

      await updateAsado(asadoActualizado)
      setAsado(asadoActualizado)
      setIsEditing(false)
      startTransition(() => {
        router.refresh()
      })
      toast.success('Asado actualizado')
    } catch (error) {
      const msg = getErrorMessage(error, 'No se pudo guardar el asado')
      toast.error(`No se pudo guardar: ${msg}`)
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return (
      <PageShell contentClassName="mx-auto w-full max-w-5xl px-4 pb-16 pt-6 sm:px-6 md:pt-8 lg:px-8">
        <div className="surface-panel h-96 animate-pulse" />
      </PageShell>
    )
  }

  if (!asado) {
    return (
      <PageShell contentClassName="mx-auto w-full max-w-5xl px-4 pb-16 pt-6 text-center sm:px-6 md:pt-8 lg:px-8">
        <div className="surface-panel px-6 py-16">
          <h1 className="mb-4 text-xl font-semibold">
            {loadError ? 'No pudimos cargar este asado' : 'Asado no encontrado'}
          </h1>
          {loadError && (
            <p className="mx-auto mb-4 max-w-md text-sm text-muted-foreground">
              {loadError}
            </p>
          )}
          {loadError && (
            <Button variant="outline" className="mb-4 rounded-full" onClick={loadAsado}>
              Reintentar carga
            </Button>
          )}
          <Link href="/">
            <Button className="rounded-full">Volver al inicio</Button>
          </Link>
        </div>
      </PageShell>
    )
  }

  const fechaFormateada = formatearFecha(asado.fecha, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  return (
    <PageShell contentClassName="mx-auto w-full max-w-5xl px-4 pb-24 pt-6 sm:px-6 md:pt-8 lg:px-8">
      <div className="mb-6 flex items-center justify-between">
        <Link href="/">
          <Button variant="ghost" size="sm" className="min-h-[44px] gap-2 rounded-lg -ml-2">
            <ArrowLeft className="h-4 w-4" />
            Volver
          </Button>
        </Link>
        <div className="flex items-center gap-1">
          {!isEditing && (
            <Button
              variant="ghost"
              size="sm"
              onClick={enterEditMode}
              className="min-h-[44px] gap-1.5 rounded-lg px-3 text-muted-foreground hover:text-foreground"
            >
              <Pencil className="h-4 w-4" />
              Editar
            </Button>
          )}
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" size="sm" className="min-h-[44px] gap-1.5 rounded-lg px-3 text-muted-foreground hover:text-destructive">
                <Trash2 className="h-4 w-4" />
                Eliminar
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent className="rounded-xl">
              <AlertDialogHeader>
                <AlertDialogTitle>Eliminar asado</AlertDialogTitle>
                <AlertDialogDescription>
                  Estas seguro que queres eliminar el Asado #{asado.numero}? Esta accion no se puede deshacer.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="h-11 rounded-lg">Cancelar</AlertDialogCancel>
                <AlertDialogAction onClick={handleDelete} className="h-11 rounded-lg bg-[#DC2626] text-white hover:bg-[#B91C1C]">
                  Eliminar
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      <div className="space-y-5">
        <section className="surface-highlight overflow-hidden px-5 py-6 sm:px-7">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="section-kicker mb-2">Jornada registrada</p>
              <h1 className="text-4xl sm:text-5xl">Asado #{asado.numero}</h1>
              {!isEditing && (
                <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground capitalize sm:text-base">
                  {fechaFormateada}
                </p>
              )}
            </div>

            {!isEditing && (
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-[22px] border border-primary/15 bg-background/80 px-4 py-4">
                  <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Costo base</p>
                  <p className="mt-2 text-lg font-semibold">{formatearMoneda(asado.montoTotal)}</p>
                </div>
                <div className="rounded-[22px] border border-primary/15 bg-background/80 px-4 py-4">
                  <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Asistencia</p>
                  <p className="mt-2 text-lg font-semibold">{asado.asistentes.length} personas</p>
                </div>
              </div>
            )}
          </div>
          {!isEditing && (
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <Link href="/calculadora" className="surface-panel flex items-center justify-between border-none px-4 py-4 transition-transform hover:-translate-y-0.5">
                <div>
                  <p className="section-kicker mb-1">Compra</p>
                  <p className="font-semibold">Abrir calculadora</p>
                  <p className="mt-1 text-sm text-muted-foreground">Estimá cortes y kilos sin salir del flujo.</p>
                </div>
                <Calculator className="h-5 w-5 text-primary" />
              </Link>
              <Link href="/divisora" className="surface-panel flex items-center justify-between border-none px-4 py-4 transition-transform hover:-translate-y-0.5">
                <div>
                  <p className="section-kicker mb-1">Cuentas</p>
                  <p className="font-semibold">Ir a divisora</p>
                  <p className="mt-1 text-sm text-muted-foreground">Seguís repartiendo extras o rearmando pagos.</p>
                </div>
                <Divide className="h-5 w-5 text-primary" />
              </Link>
            </div>
          )}
        </section>

        {isEditing && (
          <div className="space-y-5 pb-24">
            <Card className="surface-panel border-none">
              <CardHeader className="pb-4">
                <CardTitle className="text-base">Datos del Asado</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="edit-fecha" className="text-sm">
                      <CalendarDays className="mr-1.5 inline h-3.5 w-3.5 text-primary" />
                      Fecha
                    </Label>
                    <Input id="edit-fecha" type="date" value={editFecha} onChange={(e) => setEditFecha(e.target.value)} className="rounded-lg" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-lugar" className="text-sm">
                      <MapPin className="mr-1.5 inline h-3.5 w-3.5 text-primary" />
                      Lugar
                    </Label>
                    <AutocompleteInput id="edit-lugar" value={editLugar} onChange={setEditLugar} opciones={lugaresExistentes} />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-monto" className="text-sm">
                    <DollarSign className="mr-1.5 inline h-3.5 w-3.5 text-primary" />
                    Gasto del Asado ($)
                  </Label>
                  <Input id="edit-monto" type="number" min="0" step="0.01" value={editMontoTotal} onChange={(e) => setEditMontoTotal(e.target.value)} className="rounded-lg" />
                </div>
              </CardContent>
            </Card>

            <Card className="surface-panel border-none">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Users className="h-4 w-4 text-primary" />
                  Asistentes
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {editAsistentes.map((asistente) => (
                  <div key={asistente.id} className="flex gap-2">
                    <AutocompleteInput placeholder="Nombre" value={asistente.nombre} onChange={(v) => updateAsistenteNombre(asistente.id, v)} opciones={nombresExistentes} />
                    {editAsistentes.length > 1 && (
                      <Button type="button" variant="ghost" size="icon" onClick={() => removeAsistente(asistente.id)} className="h-11 w-11 shrink-0 text-muted-foreground hover:text-destructive">
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                ))}
                <Button type="button" variant="outline" size="sm" onClick={addAsistente} className="h-11 w-full rounded-lg border-dashed bg-transparent">
                  <Plus className="mr-2 h-4 w-4" />
                  Agregar asistente
                </Button>
              </CardContent>
            </Card>

            <Card className="surface-panel border-none">
              <CardHeader className="pb-4">
                <CardTitle className="text-base">Fotos</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                  {editFotosExistentes.map((url) => (
                    <div key={url} className="relative aspect-square">
                      <img src={url} alt="Foto existente" className="h-full w-full rounded-lg object-cover" />
                      <Button type="button" variant="destructive" size="icon" className="absolute right-1.5 top-1.5 h-6 w-6 rounded-md" onClick={() => setEditFotosExistentes((prev) => prev.filter((f) => f !== url))}>
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                  {editFotosPreviews.map((preview, index) => (
                    <div key={preview} className="relative aspect-square">
                      <img src={preview} alt={`Nueva foto ${index + 1}`} className="h-full w-full rounded-lg object-cover ring-2 ring-primary/50" />
                      <Button type="button" variant="destructive" size="icon" className="absolute right-1.5 top-1.5 h-6 w-6 rounded-md" onClick={() => removeNewPhoto(index)}>
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                  <label className="flex aspect-square cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-border transition-colors hover:border-primary/50 hover:bg-primary/5">
                    <ImageIcon className="mb-1 h-6 w-6 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">Agregar</span>
                    <input type="file" accept="image/*" multiple className="hidden" onChange={handleFileChange} />
                  </label>
                </div>
              </CardContent>
            </Card>

            <Card className="surface-panel border-none">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-base">
                  <StickyNote className="h-4 w-4 text-primary" />
                  Notas
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Textarea placeholder="Anecdotas, que se comio, quien aso..." value={editNotas} onChange={(e) => setEditNotas(e.target.value)} rows={3} className="resize-none rounded-lg" />
              </CardContent>
            </Card>
          </div>
        )}

        {!isEditing && (
          <>
            {(asado.fotos ?? []).length > 0 && (
              <Card className="surface-panel overflow-hidden border-none">
                <CardContent className="p-3">
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {(asado.fotos ?? []).map((foto, fotoIndex) => (
                      <button key={foto} type="button" onClick={() => openLightbox(fotoIndex)} className="relative aspect-square overflow-hidden rounded-lg focus:outline-none focus:ring-2 focus:ring-primary">
                        <img src={foto || '/placeholder.svg'} alt={`Foto ${fotoIndex + 1} del asado #${asado.numero}`} className="h-full w-full object-cover transition-transform hover:scale-105" />
                      </button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <Card className="surface-panel border-none">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-primary/10 p-2.5">
                      <MapPin className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Lugar</p>
                      <p className="text-sm font-medium">{asado.lugar}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="surface-panel border-none">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-primary/10 p-2.5">
                      <DollarSign className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Gasto total</p>
                      <p className="text-sm font-medium">{formatearMoneda(asado.montoTotal)}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="surface-panel border-none">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Users className="h-4 w-4 text-primary" />
                    Asistentes ({asado.asistentes.length})
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="flex flex-wrap gap-2">
                    {asado.asistentes.map((nombre) => (
                      <Badge key={nombre} variant="secondary" className="rounded-md text-xs font-normal">
                        {nombre}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {asado.notas && (
              <Card className="surface-panel border-none">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <StickyNote className="h-4 w-4 text-primary" />
                    Notas
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{asado.notas}</p>
                </CardContent>
              </Card>
            )}

            {asado.asistentes.length > 1 && (
              <DivisoraGastos asadoId={asado.id} asistentes={asado.asistentes} />
            )}
          </>
        )}
      </div>

      {isEditing && (
        <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-background/95 backdrop-blur-sm">
          <div className="mx-auto flex max-w-2xl gap-3 px-4 py-3 sm:px-6">
            <Button variant="outline" className="h-11 flex-1 rounded-xl" onClick={cancelEdit} disabled={isSaving}>
              Cancelar
            </Button>
            <Button className="h-11 flex-1 gap-2 rounded-xl" onClick={handleSave} disabled={isSaving}>
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Guardando...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Guardar cambios
                </>
              )}
            </Button>
          </div>
        </div>
      )}

      {selectedPhotoIndex !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/90 p-4 backdrop-blur-sm"
          onClick={closeLightbox}
          onTouchStart={(e) => { touchStartX.current = e.touches[0].clientX }}
          onTouchEnd={(e) => {
            const diff = touchStartX.current - e.changedTouches[0].clientX
            if (Math.abs(diff) > 50) diff > 0 ? nextPhoto() : prevPhoto()
          }}
          role="dialog"
          aria-modal="true"
        >
          <button
            ref={closeLightboxRef}
            type="button"
            className="absolute right-4 top-4 rounded-full border border-border bg-card p-3 shadow-lg transition-colors hover:bg-accent"
            onClick={closeLightbox}
          >
            <span className="sr-only">Cerrar</span>
            <X className="h-5 w-5" />
          </button>

          <div className="absolute left-1/2 top-4 -translate-x-1/2 rounded-full border border-border bg-card px-3 py-1 text-sm font-medium shadow-lg">
            {selectedPhotoIndex + 1} / {fotos.length}
          </div>

          {fotos.length > 1 && (
            <button
              type="button"
              className="absolute left-4 rounded-full border border-border bg-card p-3 shadow-lg transition-colors hover:bg-accent"
              onClick={(e) => { e.stopPropagation(); prevPhoto() }}
            >
              <span className="sr-only">Anterior</span>
              <ChevronLeft className="h-5 w-5" />
            </button>
          )}

          <img src={fotos[selectedPhotoIndex] || '/placeholder.svg'} alt={`Foto ${selectedPhotoIndex + 1} de ${fotos.length}`} className="max-h-[85vh] max-w-[90vw] rounded-xl object-contain" />

          {fotos.length > 1 && (
            <button
              type="button"
              className="absolute right-4 rounded-full border border-border bg-card p-3 shadow-lg transition-colors hover:bg-accent"
              onClick={(e) => { e.stopPropagation(); nextPhoto() }}
            >
              <span className="sr-only">Siguiente</span>
              <ChevronRight className="h-5 w-5" />
            </button>
          )}
        </div>
      )}
    </PageShell>
  )
}
