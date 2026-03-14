'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { Header } from '@/components/header'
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
  CalendarDays,
  ChevronLeft,
  ChevronRight,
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
import { formatearFecha } from '@/lib/utils'
import { toast } from 'sonner'

interface AsistenteEntry {
  id: string
  nombre: string
}

function normalizarNombre(nombre: string): string {
  const s = nombre.trim()
  if (!s) return ''
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase()
}

export default function AsadoDetailPage() {
  const params = useParams()
  const router = useRouter()
  const [asado, setAsado] = useState<Asado | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(null)
  const closeLightboxRef = useRef<HTMLButtonElement>(null)
  const touchStartX = useRef<number>(0)

  // Edit mode state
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
  const [nombresExistentes, setNombresExistentes] = useState<string[]>([])
  const [lugaresExistentes, setLugaresExistentes] = useState<string[]>([])

  const fotos = asado?.fotos ?? []

  const openLightbox = (index: number) => setSelectedPhotoIndex(index)
  const closeLightbox = () => setSelectedPhotoIndex(null)
  const prevPhoto = () => setSelectedPhotoIndex(i => i !== null ? (i - 1 + fotos.length) % fotos.length : null)
  const nextPhoto = () => setSelectedPhotoIndex(i => i !== null ? (i + 1) % fotos.length : null)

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
  }, [selectedPhotoIndex])

  useEffect(() => {
    getNombresAsistentes().then(setNombresExistentes).catch(() => {})
    getLugaresAsados().then(setLugaresExistentes).catch(() => {})
  }, [])

  useEffect(() => {
    const id = params.id as string
    getAsadoById(id)
      .then((found) => {
        setAsado(found || null)
        setIsLoading(false)
      })
      .catch(() => setIsLoading(false))
  }, [params.id])

  const handleDelete = async () => {
    if (!asado) return
    try {
      await deleteAsado(asado.id)
      router.push('/')
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Error desconocido'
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
    setEditFotosNuevas((prev) => [...prev, ...files])
    files.forEach((file) => {
      const reader = new FileReader()
      reader.onloadend = () => {
        setEditFotosPreviews((prev) => [...prev, reader.result as string])
      }
      reader.readAsDataURL(file)
    })
  }, [])

  const removeNewPhoto = (index: number) => {
    setEditFotosNuevas((prev) => prev.filter((_, i) => i !== index))
    setEditFotosPreviews((prev) => prev.filter((_, i) => i !== index))
  }

  const handleSave = async () => {
    if (!asado) return
    setIsSaving(true)
    try {
      let nuevasUrls: string[] = []

      if (editFotosNuevas.length > 0) {
        const formData = new FormData()
        editFotosNuevas.forEach((file) => formData.append('files', file))
        const response = await fetch('/api/upload', { method: 'POST', body: formData })
        if (!response.ok) throw new Error('Error al subir las fotos')
        const data = await response.json()
        nuevasUrls = data.urls || []
      }

      const asistentesLimpios = editAsistentes
        .map((a) => normalizarNombre(a.nombre))
        .filter((nombre) => nombre.length > 0)

      const asadoActualizado: Asado = {
        ...asado,
        fecha: editFecha,
        lugar: editLugar,
        montoTotal: parseFloat(editMontoTotal) || 0,
        notas: editNotas || undefined,
        asistentes: asistentesLimpios,
        fotos: [...editFotosExistentes, ...nuevasUrls],
      }

      await updateAsado(asadoActualizado)
      setAsado(asadoActualizado)
      setIsEditing(false)
      toast.success('Asado actualizado')
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Error desconocido'
      toast.error(`No se pudo guardar: ${msg}`)
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="px-4 sm:px-6 lg:px-8 py-6 md:py-8 max-w-3xl mx-auto">
          <div className="h-96 rounded-xl bg-card border border-border/50 animate-pulse" />
        </main>
      </div>
    )
  }

  if (!asado) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="px-4 sm:px-6 lg:px-8 py-6 md:py-8 max-w-3xl mx-auto text-center">
          <h1 className="text-xl font-semibold mb-4">Asado no encontrado</h1>
          <Link href="/">
            <Button className="rounded-lg">Volver al inicio</Button>
          </Link>
        </main>
      </div>
    )
  }

  const fechaFormateada = formatearFecha(asado.fecha, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="px-4 sm:px-6 lg:px-8 py-6 md:py-8 max-w-3xl mx-auto">

        {/* Barra de navegación y acciones */}
        <div className="flex items-center justify-between mb-6">
          <Link href="/">
            <Button variant="ghost" size="sm" className="gap-2 rounded-lg -ml-2 min-h-[44px]">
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
                className="gap-1.5 text-muted-foreground hover:text-foreground rounded-lg min-h-[44px] px-3"
              >
                <Pencil className="h-4 w-4" />
                Editar
              </Button>
            )}
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground hover:text-destructive rounded-lg min-h-[44px] px-3">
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
                  <AlertDialogCancel className="rounded-lg h-11">Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDelete} className="bg-[#DC2626] text-white hover:bg-[#B91C1C] rounded-lg h-11">
                    Eliminar
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>

        <div className="space-y-5">
          {/* Título */}
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight mb-1">
              Asado #{asado.numero}
            </h1>
            {!isEditing && (
              <p className="text-muted-foreground capitalize text-sm sm:text-base">{fechaFormateada}</p>
            )}
          </div>

          {/* MODO EDICIÓN */}
          {isEditing && (
            <div className="space-y-5 pb-24">

              {/* Datos principales */}
              <Card className="border-border/50">
                <CardHeader className="pb-4">
                  <CardTitle className="text-base">Datos del Asado</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="edit-fecha" className="text-sm">
                        <CalendarDays className="h-3.5 w-3.5 inline mr-1.5 text-primary" />
                        Fecha
                      </Label>
                      <Input
                        id="edit-fecha"
                        type="date"
                        value={editFecha}
                        onChange={(e) => setEditFecha(e.target.value)}
                        className="rounded-lg"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="edit-lugar" className="text-sm">
                        <MapPin className="h-3.5 w-3.5 inline mr-1.5 text-primary" />
                        Lugar
                      </Label>
                      <AutocompleteInput
                        id="edit-lugar"
                        value={editLugar}
                        onChange={setEditLugar}
                        opciones={lugaresExistentes}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-monto" className="text-sm">
                      <DollarSign className="h-3.5 w-3.5 inline mr-1.5 text-primary" />
                      Gasto del Asado ($)
                    </Label>
                    <Input
                      id="edit-monto"
                      type="number"
                      min="0"
                      step="0.01"
                      value={editMontoTotal}
                      onChange={(e) => setEditMontoTotal(e.target.value)}
                      className="rounded-lg"
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Asistentes */}
              <Card className="border-border/50">
                <CardHeader className="pb-4">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Users className="h-4 w-4 text-primary" />
                    Asistentes
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {editAsistentes.map((asistente) => (
                    <div key={asistente.id} className="flex gap-2">
                      <AutocompleteInput
                        placeholder="Nombre"
                        value={asistente.nombre}
                        onChange={(v) => updateAsistenteNombre(asistente.id, v)}
                        opciones={nombresExistentes}
                      />
                      {editAsistentes.length > 1 && (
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

              {/* Fotos */}
              <Card className="border-border/50">
                <CardHeader className="pb-4">
                  <CardTitle className="text-base">Fotos</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                    {/* Fotos existentes */}
                    {editFotosExistentes.map((url) => (
                      <div key={url} className="relative aspect-square">
                        <img
                          src={url}
                          alt="Foto existente"
                          className="h-full w-full object-cover rounded-lg"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="icon"
                          className="absolute top-1.5 right-1.5 h-6 w-6 rounded-md"
                          onClick={() => setEditFotosExistentes((prev) => prev.filter((f) => f !== url))}
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                    {/* Previews de fotos nuevas */}
                    {editFotosPreviews.map((preview, index) => (
                      <div key={preview} className="relative aspect-square">
                        <img
                          src={preview}
                          alt={`Nueva foto ${index + 1}`}
                          className="h-full w-full object-cover rounded-lg ring-2 ring-primary/50"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="icon"
                          className="absolute top-1.5 right-1.5 h-6 w-6 rounded-md"
                          onClick={() => removeNewPhoto(index)}
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                    {/* Botón agregar */}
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

              {/* Notas */}
              <Card className="border-border/50">
                <CardHeader className="pb-4">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <StickyNote className="h-4 w-4 text-primary" />
                    Notas
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Textarea
                    placeholder="Anecdotas, que se comio, quien aso..."
                    value={editNotas}
                    onChange={(e) => setEditNotas(e.target.value)}
                    rows={3}
                    className="rounded-lg resize-none"
                  />
                </CardContent>
              </Card>

            </div>
          )}

          {/* MODO LECTURA */}
          {!isEditing && (
            <>
              {(asado.fotos ?? []).length > 0 && (
                <Card className="border-border/50 overflow-hidden">
                  <CardContent className="p-3">
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {(asado.fotos ?? []).map((foto, fotoIndex) => (
                        <button
                          key={foto}
                          type="button"
                          onClick={() => openLightbox(fotoIndex)}
                          className="relative aspect-square overflow-hidden rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                        >
                          <img
                            src={foto || "/placeholder.svg"}
                            alt={`Foto ${fotoIndex + 1} del asado #${asado.numero}`}
                            className="h-full w-full object-cover transition-transform hover:scale-105"
                          />
                        </button>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <Card className="border-border/50">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="rounded-xl bg-primary/10 p-2.5">
                        <MapPin className="h-4 w-4 text-primary" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Lugar</p>
                        <p className="font-medium text-sm">{asado.lugar}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-border/50">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="rounded-xl bg-primary/10 p-2.5">
                        <DollarSign className="h-4 w-4 text-primary" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Gasto total</p>
                        <p className="font-medium text-sm">${asado.montoTotal.toLocaleString('es-AR')}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Card className="border-border/50">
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

              {asado.notas && (
                <Card className="border-border/50">
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-base">
                      <StickyNote className="h-4 w-4 text-primary" />
                      Notas
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <p className="text-muted-foreground text-sm whitespace-pre-wrap leading-relaxed">{asado.notas}</p>
                  </CardContent>
                </Card>
              )}

              {asado.asistentes.length > 1 && (
                <DivisoraGastos asadoId={asado.id} asistentes={asado.asistentes} />
              )}
            </>
          )}
        </div>
      </main>

      {isEditing && (
        <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-background/95 backdrop-blur-sm">
          <div className="max-w-2xl mx-auto px-4 sm:px-6 py-3 flex gap-3">
            <Button
              variant="outline"
              className="flex-1 rounded-xl h-11"
              onClick={cancelEdit}
              disabled={isSaving}
            >
              Cancelar
            </Button>
            <Button
              className="flex-1 rounded-xl gap-2 h-11"
              onClick={handleSave}
              disabled={isSaving}
            >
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
          className="fixed inset-0 z-50 bg-background/90 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={closeLightbox}
          onTouchStart={(e) => { touchStartX.current = e.touches[0].clientX }}
          onTouchEnd={(e) => {
            const diff = touchStartX.current - e.changedTouches[0].clientX
            if (Math.abs(diff) > 50) diff > 0 ? nextPhoto() : prevPhoto()
          }}
          role="dialog"
          aria-modal="true"
        >
          {/* Cerrar */}
          <button
            ref={closeLightboxRef}
            type="button"
            className="absolute top-4 right-4 rounded-full bg-card border border-border p-3 shadow-lg hover:bg-accent transition-colors"
            onClick={closeLightbox}
          >
            <span className="sr-only">Cerrar</span>
            <X className="h-5 w-5" />
          </button>

          {/* Indicador de posición */}
          <div className="absolute top-4 left-1/2 -translate-x-1/2 rounded-full bg-card border border-border px-3 py-1 text-sm font-medium shadow-lg">
            {selectedPhotoIndex + 1} / {fotos.length}
          </div>

          {/* Flecha anterior */}
          {fotos.length > 1 && (
            <button
              type="button"
              className="absolute left-4 rounded-full bg-card border border-border p-3 shadow-lg hover:bg-accent transition-colors"
              onClick={(e) => { e.stopPropagation(); prevPhoto() }}
            >
              <span className="sr-only">Anterior</span>
              <ChevronLeft className="h-5 w-5" />
            </button>
          )}

          {/* Imagen */}
          <img
            src={fotos[selectedPhotoIndex] || "/placeholder.svg"}
            alt={`Foto ${selectedPhotoIndex + 1} de ${fotos.length}`}
            className="max-h-[85vh] max-w-[90vw] object-contain rounded-xl"
          />

          {/* Flecha siguiente */}
          {fotos.length > 1 && (
            <button
              type="button"
              className="absolute right-4 rounded-full bg-card border border-border p-3 shadow-lg hover:bg-accent transition-colors"
              onClick={(e) => { e.stopPropagation(); nextPhoto() }}
            >
              <span className="sr-only">Siguiente</span>
              <ChevronRight className="h-5 w-5" />
            </button>
          )}
        </div>
      )}
    </div>
  )
}
