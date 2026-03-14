'use client'

import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { CalendarDays, MapPin, Users, DollarSign } from 'lucide-react'
import type { Asado } from '@/lib/types'

interface AsadoCardProps {
  asado: Asado
}

export function AsadoCard({ asado }: AsadoCardProps) {
  // Parse date parts directly to avoid timezone issues
  const [year, month, day] = asado.fecha.split('-').map(Number)
  const fechaFormateada = new Date(year, month - 1, day).toLocaleDateString('es-AR', {
    day: 'numeric',
    month: 'short',
  })

  return (
    <Link href={`/asado/${asado.id}`}>
      <Card className="group cursor-pointer overflow-hidden transition-all duration-200 hover:shadow-md hover:shadow-primary/5 hover:-translate-y-0.5 border-border/50">
        {asado.fotos.length > 0 ? (
          <div className="relative h-44 overflow-hidden">
            <img
              src={asado.fotos[0] || "/placeholder.svg"}
              alt={`Asado #${asado.numero}`}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-foreground/70 via-foreground/20 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-4">
              <span className="text-2xl font-bold text-card">
                #{asado.numero}
              </span>
            </div>
          </div>
        ) : (
          <div className="h-28 bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center">
            <span className="text-3xl font-bold text-primary">
              #{asado.numero}
            </span>
          </div>
        )}
        <CardContent className="p-4">
          <div className="space-y-3 text-sm">
            <div className="flex items-center gap-4 text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <CalendarDays className="h-3.5 w-3.5" />
                <span>{fechaFormateada}</span>
              </div>
              <div className="flex items-center gap-1.5 flex-1 min-w-0">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{asado.lugar}</span>
              </div>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-border/50">
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <Users className="h-3.5 w-3.5" />
                <span>{asado.asistentes.length} personas</span>
              </div>
              <div className="flex items-center gap-1 font-semibold text-foreground">
                <DollarSign className="h-3.5 w-3.5" />
                <span>{asado.montoTotal.toLocaleString('es-AR')}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}
