'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { Header } from '@/components/header'
import { Button } from '@/components/ui/button'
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
  CalendarDays,
  MapPin,
  Users,
  DollarSign,
  ArrowLeft,
  Trash2,
  StickyNote,
  X,
} from 'lucide-react'
import { getAsadoById, deleteAsado } from '@/lib/asados-store'
import type { Asado } from '@/lib/types'
import { DivisoraGastos } from '@/components/divisora-gastos'

export default function AsadoDetailPage() {
  const params = useParams()
  const router = useRouter()
  const [asado, setAsado] = useState<Asado | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null)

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
    if (asado) {
      await deleteAsado(asado.id)
      router.push('/')
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="px-4 sm:px-6 lg:px-8 py-8 max-w-3xl mx-auto">
          <div className="h-96 rounded-xl bg-card border border-border/50 animate-pulse" />
        </main>
      </div>
    )
  }

  if (!asado) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="px-4 sm:px-6 lg:px-8 py-8 max-w-3xl mx-auto text-center">
          <h1 className="text-xl font-semibold mb-4">Asado no encontrado</h1>
          <Link href="/">
            <Button className="rounded-lg">Volver al inicio</Button>
          </Link>
        </main>
      </div>
    )
  }

  // Parse date parts directly to avoid timezone issues
  const [year, month, day] = asado.fecha.split('-').map(Number)
  const fechaFormateada = new Date(year, month - 1, day).toLocaleDateString('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="px-4 sm:px-6 lg:px-8 py-8 max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <Link href="/">
            <Button variant="ghost" size="sm" className="gap-2 rounded-lg -ml-2">
              <ArrowLeft className="h-4 w-4" />
              Volver
            </Button>
          </Link>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-destructive rounded-lg">
                <Trash2 className="h-4 w-4" />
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
                <AlertDialogCancel className="rounded-lg">Cancelar</AlertDialogCancel>
                <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90 rounded-lg">
                  Eliminar
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>

        <div className="space-y-5">
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight mb-1">
              Asado #{asado.numero}
            </h1>
            <p className="text-muted-foreground capitalize text-sm sm:text-base">{fechaFormateada}</p>
          </div>

          {(asado.fotos ?? []).length > 0 && (
            <Card className="border-border/50 overflow-hidden">
              <CardContent className="p-3">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {(asado.fotos ?? []).map((foto, index) => (
                    <button
                      key={index}
                      type="button"
                      onClick={() => setSelectedPhoto(foto)}
                      className="relative aspect-square overflow-hidden rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      <img
                        src={foto || "/placeholder.svg"}
                        alt={`Foto ${index + 1} del asado #${asado.numero}`}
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
                {asado.asistentes.map((nombre, index) => (
                  <Badge key={index} variant="secondary" className="rounded-md text-xs font-normal">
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
        </div>
      </main>

      {selectedPhoto && (
        <div
          className="fixed inset-0 z-50 bg-background/90 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedPhoto(null)}
          role="dialog"
          aria-modal="true"
        >
          <button
            type="button"
            className="absolute top-4 right-4 rounded-full bg-card border border-border p-2 shadow-lg hover:bg-accent transition-colors"
            onClick={() => setSelectedPhoto(null)}
          >
            <span className="sr-only">Cerrar</span>
            <X className="h-5 w-5" />
          </button>
          <img
            src={selectedPhoto || "/placeholder.svg"}
            alt="Foto ampliada"
            className="max-h-[85vh] max-w-[90vw] object-contain rounded-xl"
          />
        </div>
      )}
    </div>
  )
}
