'use client'

import Link from 'next/link'
import { CalendarDays, DollarSign, MapPin, Users } from 'lucide-react'
import type { Asado } from '@/lib/types'
import { formatearFecha, formatearMoneda } from '@/lib/utils'

interface AsadoCardProps {
  asado: Asado
}

export function AsadoCard({ asado }: AsadoCardProps) {
  const fechaFormateada = formatearFecha(asado.fecha, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

  return (
    <Link href={`/asado/${asado.id}`} className="group block focus:outline-none">
      <article className="surface-panel hover-lift relative overflow-hidden focus-visible:ring-2 focus-visible:ring-primary">
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(160deg,transparent_0%,rgba(255,255,255,0.06)_45%,transparent_100%)] opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
        {asado.fotos.length > 0 ? (
          <div className="relative h-52 overflow-hidden">
            <img
              src={asado.fotos[0] || "/placeholder.svg"}
              alt={`Asado #${asado.numero}`}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[rgba(44,27,12,0.92)] via-[rgba(44,27,12,0.18)] to-transparent" />
            <div className="absolute left-4 top-4 rounded-full border border-white/20 bg-black/25 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-white/85 backdrop-blur">
              Jornada #{asado.numero}
            </div>
            <div className="absolute bottom-0 left-0 right-0 p-4">
              <span className="premium-number text-3xl font-semibold text-white">
                #{asado.numero}
              </span>
              <p className="mt-1 max-w-[18rem] text-sm text-white/78">{asado.lugar}</p>
            </div>
          </div>
        ) : (
          <div className="relative flex h-44 items-end justify-between bg-[linear-gradient(140deg,rgba(244,234,220,0.92),rgba(226,209,188,0.86))] p-5 dark:bg-[linear-gradient(140deg,rgba(66,46,36,0.98),rgba(48,35,29,0.9))]">
            <div className="absolute right-4 top-4 h-16 w-16 rounded-full border border-primary/10 bg-primary/10 blur-2xl" />
            <div>
              <p className="section-kicker mb-3">Sin fotos</p>
              <span className="premium-number text-4xl font-semibold text-primary">#{asado.numero}</span>
            </div>
            <div className="rounded-full border border-primary/15 bg-background/70 px-3 py-1 text-xs font-medium text-muted-foreground">
              Archivo del grupo
            </div>
          </div>
        )}

        <div className="space-y-4 p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="section-kicker mb-2">Resumen rapido</p>
              <h3 className="truncate text-2xl">Asado #{asado.numero}</h3>
            </div>
            <div className="rounded-full border border-border/80 bg-muted/70 px-3 py-1 text-xs text-muted-foreground">
              {asado.asistentes.length} {asado.asistentes.length === 1 ? 'persona' : 'personas'}
            </div>
          </div>

          <div className="grid gap-3 text-sm text-muted-foreground sm:grid-cols-2">
            <div className="flex items-center gap-2 rounded-2xl bg-muted/60 px-3 py-3">
              <CalendarDays className="h-4 w-4 text-primary" />
              <span>{fechaFormateada}</span>
            </div>
            <div className="flex items-center gap-2 rounded-2xl bg-muted/60 px-3 py-3">
              <MapPin className="h-4 w-4 text-primary" />
              <span className="truncate">{asado.lugar}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 border-t border-border/60 pt-4">
            <div className="rounded-2xl border border-border/60 bg-background/75 px-3 py-3">
              <div className="mb-1 flex items-center gap-1.5 text-xs uppercase tracking-[0.18em] text-muted-foreground">
                <Users className="h-3.5 w-3.5" />
                Asistencia
              </div>
              <p className="text-lg font-semibold text-foreground">{asado.asistentes.length}</p>
            </div>
            <div className="rounded-2xl border border-border/60 bg-background/75 px-3 py-3">
              <div className="mb-1 flex items-center gap-1.5 text-xs uppercase tracking-[0.18em] text-muted-foreground">
                <DollarSign className="h-3.5 w-3.5" />
                Gasto
              </div>
              <p className="text-base font-semibold text-foreground">{formatearMoneda(asado.montoTotal)}</p>
            </div>
          </div>

          {asado.asistentes.length > 0 && (
            <div className="truncate border-t border-dashed border-border/60 pt-3 text-sm text-muted-foreground">
              Van: <span className="text-foreground">{asado.asistentes.slice(0, 3).join(', ')}</span>
              {asado.asistentes.length > 3 && ` y ${asado.asistentes.length - 3} más`}
            </div>
          )}
        </div>
      </article>
    </Link>
  )
}
