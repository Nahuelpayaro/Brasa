'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { PageShell } from '@/components/page-shell'
import { EstadisticasMesChart } from '@/components/estadisticas-mes-chart'
import { EstadisticasRanking } from '@/components/estadisticas-ranking'
import { EstadisticasSummaryMetrics } from '@/components/estadisticas-summary-metrics'
import { Button } from '@/components/ui/button'
import { useOnboardingActions } from '@/components/onboarding-provider'
import { getEstadisticas } from '@/lib/estadisticas-service'
import { getAsados } from '@/lib/asados-store'
import type { Asado, EstadisticasData } from '@/lib/types'
import { formatearMoneda } from '@/lib/utils'
import { Flame, Plus, TrendingUp } from 'lucide-react'

const MESES_CORTOS = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC']

type MesBucket = {
  key: string
  label: string
  month: number
  year: number
  count: number
  gasto: number
  isCurrentCalendarMonth: boolean
}

function parseFechaLocal(fecha: string): Date {
  const [y, m, d] = fecha.split('-').map(Number)
  return new Date(y, (m ?? 1) - 1, d ?? 1)
}

function buildLast6Months(asados: Asado[]): MesBucket[] {
  const now = new Date()
  const out: MesBucket[] = []
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const month = d.getMonth()
    const year = d.getFullYear()
    const inMonth = asados.filter((a) => {
      const ad = parseFechaLocal(a.fecha)
      return ad.getMonth() === month && ad.getFullYear() === year
    })
    out.push({
      key: `${year}-${month}`,
      label: MESES_CORTOS[month] ?? '',
      month,
      year,
      count: inMonth.length,
      gasto: inMonth.reduce((s, a) => s + a.montoTotal, 0),
      isCurrentCalendarMonth: month === now.getMonth() && year === now.getFullYear(),
    })
  }
  return out
}

function momGastoLine(asados: Asado[]): { label: string; positive: boolean } | null {
  const now = new Date()
  const thisM = now.getMonth()
  const thisY = now.getFullYear()
  const prev = new Date(thisY, thisM - 1, 1)
  const prevM = prev.getMonth()
  const prevY = prev.getFullYear()

  let gastoThis = 0
  let gastoPrev = 0
  for (const a of asados) {
    const ad = parseFechaLocal(a.fecha)
    const m = ad.getMonth()
    const y = ad.getFullYear()
    if (m === thisM && y === thisY) gastoThis += a.montoTotal
    if (m === prevM && y === prevY) gastoPrev += a.montoTotal
  }

  if (gastoPrev === 0 && gastoThis === 0) return null
  if (gastoPrev === 0) return { label: 'Actividad en el mes actual', positive: true }
  const pct = ((gastoThis - gastoPrev) / gastoPrev) * 100
  const rounded = Math.round(pct)
  return { label: `${rounded > 0 ? '+' : ''}${rounded}% vs mes anterior`, positive: rounded >= 0 }
}

export function EstadisticasContent({
  initialStats,
  initialAsados,
}: {
  initialStats?: EstadisticasData | null
  initialAsados?: Asado[]
}) {
  const [stats, setStats] = useState<EstadisticasData | null>(initialStats ?? null)
  const [asados, setAsados] = useState<Asado[]>(initialAsados ?? [])
  const [loading, setLoading] = useState(!initialStats)
  const [error, setError] = useState<string | null>(null)
  const { markAction } = useOnboardingActions()

  useEffect(() => {
    markAction('viewedStats')
  }, [markAction])

  useEffect(() => {
    if (initialStats && initialAsados) return
    Promise.all([getEstadisticas(), getAsados()])
      .then(([s, a]) => {
        setStats(s)
        setAsados(a)
      })
      .catch(() => setError('No pudimos construir el resumen.'))
      .finally(() => setLoading(false))
  }, [initialStats, initialAsados])

  if (loading) {
    return (
      <PageShell>
        <div className="space-y-8">
          <div className="space-y-1">
            <div className="h-9 w-48 animate-pulse rounded-xl bg-surface-container" />
            <div className="h-4 w-64 animate-pulse rounded-lg bg-surface-container" />
          </div>
          <div className="h-40 animate-pulse rounded-2xl bg-surface-container" />
          <div className="h-48 animate-pulse rounded-2xl bg-surface-container" />
        </div>
      </PageShell>
    )
  }

  if (!stats || stats.totalAsados === 0) {
    return (
      <PageShell>
        <div className="space-y-8">
          <div>
            <h1 className="font-headline text-3xl font-extrabold tracking-tight text-on-surface">
              Resumen del Fuego
            </h1>
            <p className="mt-1 text-sm text-on-surface-variant">
              {error ? 'No pudimos cargar las estadísticas.' : 'Estadísticas de tus últimos encuentros.'}
            </p>
          </div>
          <div className="flex flex-col items-center rounded-2xl bg-surface-container-low px-4 py-16 text-center dark:border dark:border-outline/10 dark:bg-surface-variant/40">
            <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-[2rem] bg-primary/10 dark:bg-primary/15">
              <TrendingUp className="h-9 w-9 text-primary" />
            </div>
            <h2 className="mb-2 font-headline text-xl font-bold text-on-surface">
              {error ? 'Carga incompleta' : 'Sin datos todavía'}
            </h2>
            <p className="mb-8 max-w-xs text-sm text-on-surface-variant">
              {error ?? 'Cuando cargues el primer asado vas a ver el resumen del grupo.'}
            </p>
            {error ? (
              <Link href="/estadisticas">
                <Button variant="outline" className="h-12 rounded-2xl border-outline-variant/30 px-8 font-bold dark:glass-panel">
                  Reintentar
                </Button>
              </Link>
            ) : (
              <Link href="/nuevo">
                <Button variant="ghost" className="signature-gradient h-12 gap-2 rounded-2xl px-8 font-bold text-on-primary shadow-lg hover:bg-transparent hover:text-on-primary">
                  <Plus className="h-5 w-5" />
                  Registrar primer asado
                </Button>
              </Link>
            )}
          </div>
        </div>
      </PageShell>
    )
  }

  const maxAsistencias = stats.rankingAsistentes[0]?.cantidad || 1
  const monthly = buildLast6Months(asados)
  const maxCount = Math.max(...monthly.map((m) => m.count), 1)
  const mom = momGastoLine(asados)
  const totalAsistentesSum = stats.promedioAsistentes * stats.totalAsados
  const promedioPorPersona = totalAsistentesSum > 0 ? stats.gastoTotal / totalAsistentesSum : 0

  return (
    <PageShell>
      <div className="space-y-8">
        <div className="space-y-1">
          <h1 className="font-headline text-3xl font-extrabold tracking-tight text-on-surface">
            Resumen del Fuego
          </h1>
          <p className="text-sm text-on-surface-variant dark:text-xs dark:font-medium">
            Estadísticas de tus últimos encuentros.
          </p>
        </div>

        <EstadisticasSummaryMetrics
          gastoTotal={stats.gastoTotal}
          totalAsados={stats.totalAsados}
          promedioPorPersona={promedioPorPersona}
          mom={mom}
        />

        <section className="space-y-4">
          <h3 className="font-headline text-xl font-bold text-on-surface dark:text-lg dark:uppercase dark:tracking-widest dark:text-on-surface-variant">
            Frecuencia mensual
          </h3>
          <EstadisticasMesChart monthly={monthly} maxCount={maxCount} />
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-headline text-xl font-bold text-on-surface dark:text-lg dark:uppercase dark:tracking-widest dark:text-on-surface-variant">
              Ranking de comensales
            </h3>
            <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary dark:border dark:border-primary/20 dark:text-[9px] dark:font-black dark:uppercase dark:tracking-widest">
              Anual
            </span>
          </div>
          <EstadisticasRanking items={stats.rankingAsistentes.slice(0, 10)} />
        </section>

        <section className="rounded-xl border border-outline-variant/15 bg-surface-container-low/80 p-5 dark:border-white/10 dark:bg-white/5">
          <div className="mb-2 flex items-center gap-2">
            <Flame className="h-4 w-4 text-primary" />
            <p className="font-headline text-sm font-bold text-on-surface">Lectura rápida</p>
          </div>
          <p className="text-sm leading-relaxed text-on-surface-variant">
            Llevás <span className="font-semibold text-on-surface">{stats.totalAsados}</span> asados
            registrados y un gasto promedio de{' '}
            <span className="font-semibold text-on-surface">{formatearMoneda(Math.round(stats.gastoPromedio))}</span> por
            encuentro. El más constante es{' '}
            <span className="font-semibold text-on-surface">{stats.rankingAsistentes[0]?.nombre ?? 'el grupo'}</span> con{' '}
            {maxAsistencias} {maxAsistencias === 1 ? 'fecha' : 'fechas'}.
          </p>
        </section>
      </div>
    </PageShell>
  )
}
