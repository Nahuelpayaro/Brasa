'use client'

import React from "react"
import { useState, useCallback, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { X, Plus, Loader2, ImageIcon, Save } from 'lucide-react'
import { saveAsado, getNextNumero, getNombresAsistentes, getLugaresAsados } from '@/lib/asados-store'
import { AutocompleteInput } from '@/components/autocomplete-input'
import type { Asado } from '@/lib/types'
import { z } from 'zod'

const asadoSchema = z.object({
  fecha: z.string().min(1, 'La fecha es requerida'),
  lugar: z.string().min(2, 'El lugar debe tener al menos 2 caracteres').max(100),
  montoTotal: z.number({ invalid_type_error: 'El monto debe ser un número' }).min(0, 'El monto no puede ser negativo'),
  asistentes: z.array(z.string()).min(1, 'Debe haber al menos un asistente'),
})

interface AsistenteEntry {
  id: string
  nombre: string
}

function normalizarNombre(nombre: string): string {
  const s = nombre.trim()
  if (!s) return ''
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase()
}

export function AsadoForm() {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [nombresExistentes, setNombresExistentes] = useState<string[]>([])
  const [lugaresExistentes, setLugaresExistentes] = useState<string[]>([])
  const [fecha, setFecha] = useState('')
  const [lugar, setLugar] = useState('')
  const [asistentes, setAsistentes] = useState<AsistenteEntry[]>([{ id: crypto.randomUUID(), nombre: '' }])
  const [montoTotal, setMontoTotal] = useState('')
  const [notas, setNotas] = useState('')
  const [fotos, setFotos] = useState<File[]>([])
  const [fotoPreviews, setFotoPreviews] = useState<string[]>([])
  const [errores, setErrores] = useState<Record<string, string>>({})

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
    getNombresAsistentes().then(setNombresExistentes).catch(() => {})
    getLugaresAsados().then(setLugaresExistentes).catch(() => {})
  }, [])

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    setFotos((prev) => [...prev, ...files])

    files.forEach((file) => {
      const reader = new FileReader()
      reader.onloadend = () => {
        setFotoPreviews((prev) => [...prev, reader.result as string])
      }
      reader.readAsDataURL(file)
    })
  }, [])

  const removePhoto = (index: number) => {
    setFotos((prev) => prev.filter((_, i) => i !== index))
    setFotoPreviews((prev) => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrores({})

    const asistentesLimpios = asistentes
      .map((a) => normalizarNombre(a.nombre))
      .filter((nombre) => nombre.length > 0)

    const validacion = asadoSchema.safeParse({
      fecha,
      lugar,
      montoTotal: Number.parseFloat(montoTotal),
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
      let uploadedUrls: string[] = []

      if (fotos.length > 0) {
        const formData = new FormData()
        fotos.forEach((file) => {
          formData.append('files', file)
        })

        const response = await fetch('/api/upload', {
          method: 'POST',
          body: formData,
        })

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}))
          throw new Error(errorData.error || 'Error al subir las fotos')
        }

        const data = await response.json()
        uploadedUrls = data.urls || []
      }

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
      router.push('/')
      router.refresh()
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : JSON.stringify(error)
      console.error('Error saving asado:', msg)
      alert(`Error al guardar: ${msg}`)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5 pb-24">
      <Card className="border-border/50">
        <CardHeader className="pb-4">
          <CardTitle className="text-base">Datos del Asado</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="fecha" className="text-sm">Fecha</Label>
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
              <Label htmlFor="lugar" className="text-sm">Lugar</Label>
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
            <Label htmlFor="monto" className="text-sm">Gasto del Asado ($)</Label>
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
            {errores.montoTotal && <p className="text-xs text-destructive">{errores.montoTotal}</p>}
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/50">
        <CardHeader className="pb-4">
          <CardTitle className="text-base">Asistentes</CardTitle>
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

      <Card className="border-border/50">
        <CardHeader className="pb-4">
          <CardTitle className="text-base">Fotos</CardTitle>
        </CardHeader>
        <CardContent>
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

      <Card className="border-border/50">
        <CardHeader className="pb-4">
          <CardTitle className="text-base">Notas</CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea
            placeholder="Anecdotas, que se comio, quien aso..."
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            rows={3}
            className="rounded-lg resize-none"
          />
        </CardContent>
      </Card>

      <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-background/95 backdrop-blur-sm">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 py-3 flex gap-3">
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
