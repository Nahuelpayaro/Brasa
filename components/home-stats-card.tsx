'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { TrendingUp } from 'lucide-react'
import { getEstadisticas } from '@/lib/estadisticas-service'
import { formatearMoneda } from '@/lib/utils'
import type { EstadisticasData } from '@/lib/types'

export function HomeStatsCard({ initialStats }: { initialStats?: EstadisticasData | null }) {
  const [stats, setStats] = useState<EstadisticasData | null>(initialStats ?? null)

  useEffect(() => {
    if (initialStats) return
    getEstadisticas().then(setStats).catch(() => {})
  }, [initialStats])

  const asistenteFrecuente = stats?.rankingAsistentes[0]?.nombre ?? 'Todavia sin ranking'

  return (
    <Link href="/estadisticas" className="group mb-10 block active:scale-[0.98]">
      <section className="relative overflow-hidden rounded-[1.5rem] bg-ember-gradient p-8 text-on-primary shadow-[0_8px_24px_rgba(162,56,0,0.12)] transition-all duration-200 dark:rounded-2xl dark:text-white dark:shadow-2xl">
        <div className="pointer-events-none absolute inset-0 opacity-30 mix-blend-soft-light home-stats-gradient-animate dark:opacity-20" />
        <div className="pointer-events-none absolute inset-0 opacity-20 mix-blend-soft-light dark:bg-[radial-gradient(circle_at_50%_50%,rgba(255,255,255,0.1),transparent_70%)]" />
        <div className="relative z-10">
          <div className="mb-6 flex items-start justify-between dark:mb-8">
            <span className="rounded-full border border-white/10 bg-white/20 px-3 py-1 text-[10px] font-bold uppercase tracking-widest backdrop-blur-md dark:bg-white/10">
              Resumen Anual
            </span>
            <TrendingUp className="h-6 w-6 text-on-primary/90 dark:text-white/80" aria-hidden />
          </div>
          <div className="grid grid-cols-2 gap-y-6 dark:gap-y-8">
            <div className="col-span-2">
              <p className="mb-1 text-sm font-semibold text-on-primary/70 dark:text-white/60">Gasto total acumulado</p>
              <h2 className="font-headline text-4xl font-extrabold tracking-tighter dark:text-5xl">
                {formatearMoneda(stats?.gastoTotal ?? 0)}
              </h2>
            </div>
            <div>
              <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-on-primary/70 dark:text-white/60">
                Total Asados
              </p>
              <p className="font-headline text-2xl font-bold">{stats?.totalAsados ?? 0}</p>
            </div>
            <div>
              <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-on-primary/70 dark:text-white/60">
                Fiel ladero
              </p>
              <p className="font-headline text-2xl font-bold">{asistenteFrecuente}</p>
            </div>
          </div>
        </div>
      </section>
    </Link>
  )
}
