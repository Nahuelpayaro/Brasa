'use client'

import { startTransition, useState, useCallback, useEffect, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { X, Plus, Loader2, ImageIcon, Save, CalendarDays, MapPin, Users, StickyNote, ReceiptText } from 'lucide-react'
import { saveAsado, getNextNumero, getNombresAsistentes, getLugaresAsados } from '@/lib/asados-store'
import { AutocompleteInput } from '@/components/autocomplete-input'
import type { Asado } from '@/lib/types'
import { MAX_UPLOAD_FILES, uploadPhotos } from '@/lib/upload-client'
import { formatearFecha, formatearMoneda, getErrorMessage } from '@/lib/utils'
import { toast } from 'sonner'
import { asadoSchema, limpiarAsistentes } from '@/lib/asado-validation'

interface AsistenteEntry {
  id: string
  nombre: string
}

export function AsadoForm({
  initialAsistentesCount = 1,
  initialNotas,
}: {
  initialAsistentesCount?: number
  initialNotas?: string
}) {
  const router = useRouter()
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
  const montoValido = Number.isFinite(montoNumerico) ? montoNumerico : 0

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

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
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
  }, [fotos.length])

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
      validacion.error.errors.forEach((e) => {
        if (e.path[0]) nuevosErrores[String(e.path[0])] = e.message
      })
      setErrores(nuevosErrores)
      return
    }

    setIsSubmitting(true)

    try {
      const uploadedUrls = await uploadPhotos(fotos)

      const nuevoAsado: Asado = {
        id: crypto.randomUUID(),
        numero: await getNextNumero(),
        fecha,
        lugar,
        asistentes: asistentesLimpios,
        montoTotal: validacion.data.montoTotal,
        notas: notas || undefined,
        fotos: uploadedUrls,
        createdAt: new Date().toISOString(),
      }

      await saveAsado(nuevoAsado)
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
    <form onSubmit={handleSubmit} className="grid gap-5 pb-24 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
      <div className="space-y-5">
      <Card className="surface-highlight border-none">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2 text-lg">
            <ReceiptText className="h-4 w-4 text-primary" />
            Datos del asado
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Primero cargá la fecha, el lugar y lo que costó el asado en sí.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="fecha" className="text-sm flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-primary" />
                Fecha
              </Label>
              <Input
                id="fecha"
                type="date"
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                required
                className="rounded-lg"
              />
              {errores.fecha && <p className="text-xs text-destructive">{errores.fecha}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="lugar" className="text-sm flex items-center gap-2">
                <MapPin className="h-4 w-4 text-primary" />
                Lugar
              </Label>
              <AutocompleteInput
                id="lugar"
                placeholder="Casa de Juan, el club..."
                value={lugar}
                onChange={setLugar}
                opciones={lugaresExistentes}
                required
              />
              {errores.lugar && <p className="text-xs text-destructive">{errores.lugar}</p>}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="monto" className="text-sm flex items-center gap-2">
              <ReceiptText className="h-4 w-4 text-primary" />
              Gasto del asado
            </Label>
            <Input
              id="monto"
              type="number"
              min="0"
              step="0.01"
              placeholder="15000"
              value={montoTotal}
              onChange={(e) => setMontoTotal(e.target.value)}
              required
              className="rounded-lg"
            />
            <p className="text-xs text-muted-foreground">
              Este monto es solo carne, carbón y base del asado. La divisora va aparte.
            </p>
            {errores.montoTotal && <p className="text-xs text-destructive">{errores.montoTotal}</p>}
          </div>
        </CardContent>
      </Card>

      <Card className="surface-panel border-none">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Users className="h-4 w-4 text-primary" />
            Asistentes
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Sumá a todos los que estuvieron. Los nombres se normalizan al guardar.
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          {asistentes.map((asistente) => (
            <div key={asistente.id} className="flex gap-2">
              <AutocompleteInput
                placeholder="Nombre"
                value={asistente.nombre}
                onChange={(v) => updateAsistente(asistente.id, v)}
                opciones={nombresExistentes}
              />
              {asistentes.length > 1 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => removeAsistente(asistente.id)}
                  className="shrink-0 h-11 w-11 text-muted-foreground hover:text-destructive"
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
          ))}
          {errores.asistentes && <p className="text-xs text-destructive">{errores.asistentes}</p>}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addAsistente}
            className="w-full rounded-lg bg-transparent border-dashed h-11"
          >
            <Plus className="h-4 w-4 mr-2" />
            Agregar asistente
          </Button>
        </CardContent>
      </Card>

      <Card className="surface-panel border-none">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2 text-lg">
            <ImageIcon className="h-4 w-4 text-primary" />
            Fotos
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Opcional, pero clave para que el historial del grupo tenga memoria real.
          </p>
        </CardHeader>
        <CardContent>
          <p className="mb-3 text-xs text-muted-foreground">
            Hasta {MAX_UPLOAD_FILES} fotos por asado. Se suben todas juntas al guardar.
          </p>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
            {fotoPreviews.map((preview, index) => (
              <div key={preview} className="relative aspect-square">
                <img
                  src={preview || "/placeholder.svg"}
                  alt={`Preview ${index + 1}`}
                  className="h-full w-full object-cover rounded-lg"
                />
                <Button
                  type="button"
                  variant="destructive"
                  size="icon"
                  className="absolute top-1.5 right-1.5 h-6 w-6 rounded-md"
                  onClick={() => removePhoto(index)}
                >
                  <X className="h-3 w-3" />
                </Button>
              </div>
            ))}
            <label className="flex aspect-square cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-border hover:border-primary/50 hover:bg-primary/5 transition-colors">
              <ImageIcon className="h-6 w-6 text-muted-foreground mb-1" />
              <span className="text-xs text-muted-foreground">Agregar</span>
              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={handleFileChange}
              />
            </label>
          </div>
        </CardContent>
      </Card>

      <Card className="surface-panel border-none">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2 text-lg">
            <StickyNote className="h-4 w-4 text-primary" />
            Notas
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Dejá anécdotas, menú, quién asó o cualquier detalle que valga recordar.
          </p>
        </CardHeader>
        <CardContent>
          {initialNotas && (
            <div className="mb-3 rounded-[18px] border border-primary/15 bg-primary/5 px-4 py-3 text-sm text-muted-foreground">
              Trajimos este contexto desde la calculadora para que arranques más rápido.
            </div>
          )}
          <Textarea
            placeholder="Anecdotas, que se comio, quien aso..."
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            rows={3}
            className="rounded-lg resize-none"
          />
        </CardContent>
      </Card>
      </div>

      <aside className="lg:sticky lg:top-24">
        <Card className="surface-panel border-none">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg">Vista previa del registro</CardTitle>
            <p className="text-sm text-muted-foreground">
              Un resumen rápido para validar antes de guardar.
            </p>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="rounded-[22px] bg-muted/70 px-4 py-4">
              <p className="text-xs uppercase tracking-[0.22em] text-muted-foreground">Fecha</p>
              <p className="mt-2 font-medium text-foreground">
                {fecha ? formatearFecha(fecha, { day: 'numeric', month: 'long', year: 'numeric' }) : 'Elegí una fecha'}
              </p>
            </div>
            <div className="rounded-[22px] bg-muted/70 px-4 py-4">
              <p className="text-xs uppercase tracking-[0.22em] text-muted-foreground">Lugar</p>
              <p className="mt-2 font-medium text-foreground">{lugar || 'Todavía sin lugar'}</p>
            </div>
            <div className="rounded-[22px] bg-muted/70 px-4 py-4">
              <p className="text-xs uppercase tracking-[0.22em] text-muted-foreground">Costo base</p>
              <p className="mt-2 font-medium text-foreground">{montoValido > 0 ? formatearMoneda(montoValido) : 'Todavía sin monto'}</p>
            </div>
            <div className="rounded-[22px] bg-muted/70 px-4 py-4">
              <p className="text-xs uppercase tracking-[0.22em] text-muted-foreground">Asistencia</p>
              <p className="mt-2 font-medium text-foreground">
                {asistentesLimpios.length > 0 ? asistentesLimpios.join(', ') : 'Todavía sin asistentes'}
              </p>
            </div>
            <div className="rounded-[22px] bg-muted/70 px-4 py-4">
              <p className="text-xs uppercase tracking-[0.22em] text-muted-foreground">Notas</p>
              <p className="mt-2 font-medium text-foreground">
                {notas ? notas : 'Todavía sin contexto adicional'}
              </p>
            </div>
            <div className="rounded-[22px] bg-muted/70 px-4 py-4">
              <p className="text-xs uppercase tracking-[0.22em] text-muted-foreground">Adjuntos</p>
              <p className="mt-2 font-medium text-foreground">
                {fotoPreviews.length} {fotoPreviews.length === 1 ? 'foto lista para subir' : 'fotos listas para subir'}
              </p>
            </div>
          </CardContent>
        </Card>
      </aside>

      <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-background/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl gap-3 px-4 py-3 sm:px-6">
          <Button
            type="button"
            variant="outline"
            className="flex-1 rounded-xl h-11"
            onClick={() => router.back()}
            disabled={isSubmitting}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            className="flex-1 rounded-xl gap-2 h-11"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Guardando...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Guardar Asado
              </>
            )}
          </Button>
        </div>
      </div>
    </form>
  )
}
