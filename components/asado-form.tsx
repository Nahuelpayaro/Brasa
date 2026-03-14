'use client'

import React from "react"
import { useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { X, Plus, Loader2, ImageIcon, Save } from 'lucide-react'
import { saveAsado, getNextNumero } from '@/lib/asados-store'
import type { Asado } from '@/lib/types'

export function AsadoForm() {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [fecha, setFecha] = useState('')
  const [lugar, setLugar] = useState('')
  const [asistentes, setAsistentes] = useState<string[]>([''])
  const [montoTotal, setMontoTotal] = useState('')
  const [notas, setNotas] = useState('')
  const [fotos, setFotos] = useState<File[]>([])
  const [fotoPreviews, setFotoPreviews] = useState<string[]>([])

  const addAsistente = () => {
    setAsistentes([...asistentes, ''])
  }

  const removeAsistente = (index: number) => {
    if (asistentes.length > 1) {
      setAsistentes(asistentes.filter((_, i) => i !== index))
    }
  }

  const updateAsistente = (index: number, value: string) => {
    const updated = [...asistentes]
    updated[index] = value
    setAsistentes(updated)
  }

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
    setFotos(fotos.filter((_, i) => i !== index))
    setFotoPreviews(fotoPreviews.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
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
          throw new Error('Failed to upload photos')
        }

        const data = await response.json()
        uploadedUrls = data.urls || []
      }

      const asistentesLimpios = asistentes
        .map((a) => a.trim())
        .filter((a) => a.length > 0)

      const nuevoAsado: Asado = {
        id: crypto.randomUUID(),
        numero: await getNextNumero(),
        fecha,
        lugar,
        asistentes: asistentesLimpios,
        montoTotal: Number.parseFloat(montoTotal) || 0,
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
    <form onSubmit={handleSubmit} className="space-y-5">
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
            </div>
            <div className="space-y-2">
              <Label htmlFor="lugar" className="text-sm">Lugar</Label>
              <Input
                id="lugar"
                placeholder="Casa de Juan, el club..."
                value={lugar}
                onChange={(e) => setLugar(e.target.value)}
                required
                className="rounded-lg"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="monto" className="text-sm">Gasto Total ($)</Label>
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
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/50">
        <CardHeader className="pb-4">
          <CardTitle className="text-base">Asistentes</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {asistentes.map((asistente, index) => (
            <div key={index} className="flex gap-2">
              <Input
                placeholder={`Nombre ${index + 1}`}
                value={asistente}
                onChange={(e) => updateAsistente(index, e.target.value)}
                className="rounded-lg"
              />
              {asistentes.length > 1 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => removeAsistente(index)}
                  className="shrink-0 text-muted-foreground hover:text-destructive"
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
            className="w-full rounded-lg bg-transparent border-dashed"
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
              <div key={index} className="relative aspect-square">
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

      <Button
        type="submit"
        size="lg"
        className="w-full rounded-xl shadow-sm"
        disabled={isSubmitting}
      >
        {isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            Guardando...
          </>
        ) : (
          <>
            <Save className="h-4 w-4 mr-2" />
            Guardar Asado
          </>
        )}
      </Button>
    </form>
  )
}
