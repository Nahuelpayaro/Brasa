'use client'

import Link from 'next/link'
import { Flame, UtensilsCrossed } from 'lucide-react'
import type { Asado } from '@/lib/types'
import { avatarBackgroundForName } from '@/lib/avatar-colors'
import { cn, formatearFecha, formatearMoneda } from '@/lib/utils'

interface AsadoCardProps {
  asado: Asado
  emphasis?: boolean
}

function inicialesAvatar(nombre: string): string {
  const t = nombre.trim()
  if (!t) return '?'
  const parts = t.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase()
  return parts[0].slice(0, 2).toUpperCase()
}

export function AsadoCard({ asado, emphasis = false }: AsadoCardProps) {
  const fechaFormateada = formatearFecha(asado.fecha, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  const titulo = `#${asado.numero} • ${asado.lugar}`
  const invitadosLabel =
    asado.asistentes.length === 1 ? '1 persona' : `${asado.asistentes.length} personas`

  return (
    <Link href={`/asado/${asado.id}`} className="group block focus:outline-none">
      <article
        className={cn(
          'rounded-[1.5rem] p-5 transition-colors dark:rounded-2xl',
          emphasis
            ? 'bg-surface-container-lowest shadow-sm transition-shadow duration-300 ease-in-out dark:border dark:border-primary/30 dark:bg-transparent dark:shadow-lg dark:backdrop-blur-md dark:hover:shadow-[0_0_20px_rgba(249,115,22,0.2)]'
            : 'border border-outline-variant/10 bg-surface-container-low/50 opacity-90 dark:border-white/5 dark:bg-transparent dark:opacity-80'
        )}
      >
        <div
          className={cn(
            'mb-4 flex items-center justify-between',
            emphasis ? 'dark:mb-5' : 'dark:mb-5'
          )}
        >
          <div className="flex min-w-0 items-center gap-3">
            <div
              className={cn(
                'flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl',
                emphasis
                  ? 'bg-surface-container text-primary-dim dark:rounded-xl dark:bg-primary/10 dark:text-primary'
                  : 'bg-surface-container-highest text-on-surface-variant opacity-60 dark:rounded-xl dark:bg-white/5 dark:opacity-100'
              )}
            >
              {emphasis ? (
                <UtensilsCrossed className="h-6 w-6" strokeWidth={2.25} aria-hidden />
              ) : (
                <Flame className="h-6 w-6" aria-hidden />
              )}
            </div>
            <div className="min-w-0">
              <h4
                className={cn(
                  'truncate font-bold leading-tight tracking-tight text-on-surface',
                  !emphasis && 'text-on-surface/80 dark:text-on-surface'
                )}
              >
                {titulo}
              </h4>
              <p
                className={cn(
                  'text-xs font-medium text-on-surface-variant',
                  !emphasis && 'text-on-surface-variant/80'
                )}
              >
                {fechaFormateada}
              </p>
            </div>
          </div>
          <div
            className={cn(
              'shrink-0 rounded-lg px-3 py-1 text-[10px] font-black uppercase tracking-wider',
              emphasis
                ? 'bg-tertiary-container text-on-tertiary-container dark:border dark:border-primary/20 dark:bg-primary/20 dark:text-primary'
                : 'bg-surface-container-highest text-on-surface-variant dark:bg-white/5 dark:text-on-surface-variant'
            )}
          >
            {emphasis ? 'Reciente' : 'Finalizado'}
          </div>
        </div>
        <div
          className={cn(
            'grid grid-cols-3 gap-2 border-t pt-2',
            emphasis
              ? 'border-surface-container-low dark:border-white/5 dark:pt-4'
              : 'border-outline-variant/10 dark:border-white/5 dark:pt-4'
          )}
        >
          <div>
            <p className="mb-1 text-[9px] font-bold uppercase tracking-wider text-on-surface-variant dark:tracking-widest">
              Monto
            </p>
            <p
              className={cn(
                'text-sm font-bold text-on-surface',
                !emphasis && 'text-on-surface/80 dark:text-on-surface'
              )}
            >
              {formatearMoneda(asado.montoTotal)}
            </p>
          </div>
          <div>
            <p className="mb-1 text-[9px] font-bold uppercase tracking-wider text-on-surface-variant dark:tracking-widest">
              Invitados
            </p>
            <p
              className={cn(
                'text-sm font-bold text-on-surface',
                !emphasis && 'text-on-surface/80 dark:text-on-surface'
              )}
            >
              {invitadosLabel}
            </p>
          </div>
          <div className="text-right">
            <p className="mb-1 text-[9px] font-bold uppercase tracking-wider text-on-surface-variant dark:tracking-widest">
              Lugar
            </p>
            <p
              className={cn(
                'truncate text-sm font-bold text-on-surface',
                !emphasis && 'text-on-surface/80 dark:text-on-surface'
              )}
            >
              {asado.lugar}
            </p>
          </div>
        </div>
        {asado.asistentes.some((n) => n.trim().length > 0) && (
          <div className="mt-4 flex flex-wrap gap-2 border-t border-outline-variant/10 pt-4 dark:border-white/5">
            {asado.asistentes
              .map((nombre, index) => ({ nombre, index }))
              .filter(({ nombre }) => nombre.trim().length > 0)
              .map(({ nombre, index }) => {
                const t = nombre.trim()
                const bg = avatarBackgroundForName(t)
                return (
                  <div
                    key={`${asado.id}-asistente-${index}`}
                    title={t}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-[10px] font-bold text-white transition-colors duration-[400ms] ease-in-out"
                    style={{
                      backgroundColor: bg ?? 'var(--stitch-surface-container-highest)',
                      transition: 'background-color 400ms ease',
                    }}
                  >
                    {inicialesAvatar(t).slice(0, 2)}
                  </div>
                )
              })}
          </div>
        )}
      </article>
    </Link>
  )
}
