import Link from 'next/link'
import { PageShell } from '@/components/page-shell'
import { Button } from '@/components/ui/button'
import { getEstadisticas } from '@/lib/estadisticas-service'
import { getAsados } from '@/lib/asados-repository'
import type { Asado } from '@/lib/types'
import { cn, formatearMoneda, getErrorMessage } from '@/lib/utils'
import { Flame, Plus, TrendingUp } from 'lucide-react'

const MESES_CORTOS = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC']

function parseFechaLocal(fecha: string): Date {
  const [y, m, d] = fecha.split('-').map(Number)
  return new Date(y, (m ?? 1) - 1, d ?? 1)
}

function inicialesNombre(nombre: string): string {
  const t = nombre.trim()
  if (!t) return '?'
  const parts = t.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase()
  return parts[0].slice(0, 2).toUpperCase()
}

function subtituloRanking(i: number): string {
  const s = [
    'Invitado de honor',
    'Asistencia perfecta',
    'Maestro achurero',
    'Fiel al fuego',
    'Invitado',
    'Invitada',
    'Especialista en achuras',
    'Vecino del quincho',
  ]
  return s[i % s.length]
}

type MesBucket = {
  key: string
  label: string
  month: number
  year: number
  count: number
  gasto: number
  isCurrentCalendarMonth: boolean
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
    const count = inMonth.length
    const gasto = inMonth.reduce((s, a) => s + a.montoTotal, 0)
    out.push({
      key: `${year}-${month}`,
      label: MESES_CORTOS[month],
      month,
      year,
      count,
      gasto,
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
  if (gastoPrev === 0) {
    return { label: 'Actividad en el mes actual', positive: true }
  }
  const pct = ((gastoThis - gastoPrev) / gastoPrev) * 100
  const rounded = Math.round(pct)
  const sign = rounded > 0 ? '+' : ''
  return {
    label: `${sign}${rounded}% vs mes anterior`,
    positive: rounded >= 0,
  }
}

export default async function EstadisticasPage() {
  let stats = null
  let error: string | null = null

  try {
    stats = await getEstadisticas()
  } catch (loadError) {
    error = getErrorMessage(loadError, 'No pudimos construir el resumen.')
  }

  let asados: Asado[] = []
  if (stats && stats.totalAsados > 0) {
    try {
      asados = await getAsados()
    } catch {
      asados = []
    }
  }

  if (!stats || stats.totalAsados === 0) {
    return (
      <PageShell>
        <div className="space-y-8">
          <div>
            <h1 className="font-headline text-3xl font-extrabold tracking-tight text-on-surface dark:uppercase dark:italic">
              Resumen del Fuego
            </h1>
            <p className="mt-1 text-sm text-on-surface-variant dark:text-xs dark:font-medium dark:uppercase dark:tracking-wider">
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
              {error
                ? error
                : 'Cuando cargues el primer asado vas a ver el resumen del grupo.'}
            </p>
            {error ? (
              <Link href="/estadisticas">
                <Button
                  variant="outline"
                  className="h-12 rounded-2xl border-outline-variant/30 px-8 font-bold dark:glass-panel"
                >
                  Reintentar
                </Button>
              </Link>
            ) : (
              <Link href="/nuevo">
                <Button
                  variant="ghost"
                  className="signature-gradient h-12 gap-2 rounded-2xl px-8 font-bold text-on-primary shadow-lg hover:bg-transparent hover:text-on-primary dark:uppercase"
                >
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
  const promedioPorPersona =
    totalAsistentesSum > 0 ? stats.gastoTotal / totalAsistentesSum : 0

  return (
    <PageShell>
      <div className="space-y-8">
        <div className="space-y-1">
          <h1 className="font-headline text-3xl font-extrabold tracking-tight text-on-surface dark:uppercase dark:italic">
            Resumen del Fuego
          </h1>
          <p className="text-sm text-on-surface-variant dark:text-xs dark:font-medium dark:uppercase dark:tracking-wider">
            Estadísticas de tus últimos encuentros.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <div className="col-span-2 rounded-xl bg-surface-container-lowest p-6 shadow-[0_8px_24px_rgba(162,56,0,0.04)] dark:glass-card dark:rounded-2xl dark:shadow-none">
            <p className="mb-1 text-xs font-bold uppercase tracking-widest text-on-surface-variant dark:mb-2 dark:text-[10px] dark:tracking-[0.2em]">
              Total invertido
            </p>
            <h2 className="font-headline text-4xl font-extrabold tracking-tighter text-primary">
              {formatearMoneda(stats.gastoTotal)}
            </h2>
            {mom && (
              <div
                className={cn(
                  'mt-4 flex items-center gap-2 text-xs font-bold',
                  mom.positive ? 'text-tertiary dark:text-[#ffb690]' : 'text-secondary dark:text-on-surface-variant'
                )}
              >
                <TrendingUp className="h-4 w-4" />
                <span className="uppercase tracking-wider dark:text-[10px]">{mom.label}</span>
              </div>
            )}
          </div>

          <div className="rounded-xl bg-surface-container p-5 dark:rounded-2xl dark:border dark:border-outline/10 dark:bg-surface-variant">
            <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant dark:text-[9px] dark:tracking-[0.15em]">
              Total asados
            </p>
            <h3 className="font-headline text-2xl font-bold text-on-surface">{stats.totalAsados}</h3>
          </div>

          <div className="rounded-xl bg-surface-container p-5 dark:rounded-2xl dark:border dark:border-outline/10 dark:bg-surface-variant">
            <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant dark:text-[9px] dark:tracking-[0.15em]">
              Promedio p/p
            </p>
            <h3 className="font-headline text-2xl font-bold text-on-surface">
              {formatearMoneda(Math.round(promedioPorPersona))}
            </h3>
          </div>
        </div>

        <section className="space-y-4">
          <h3 className="font-headline text-xl font-bold text-on-surface dark:text-lg dark:uppercase dark:tracking-widest dark:text-on-surface-variant">
            Frecuencia mensual
          </h3>
          <div className="rounded-xl bg-surface-container-lowest p-6 shadow-[0_8px_24px_rgba(162,56,0,0.04)] dark:glass-card dark:rounded-2xl dark:shadow-none">
            <div className="flex h-40 items-end gap-2 px-2 sm:h-44 sm:gap-3">
              {monthly.map((m) => {
                const pct = maxCount > 0 ? Math.max(6, (m.count / maxCount) * 100) : 6
                const isHighlight = m.isCurrentCalendarMonth && m.count > 0
                return (
                  <div key={m.key} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                    <div
                      className={cn(
                        'w-full rounded-t-lg transition-colors dark:rounded-full',
                        isHighlight
                          ? 'asado-gradient dark:shadow-[0_0_15px_rgba(249,115,22,0.3)]'
                          : 'bg-surface-container-highest dark:bg-surface-variant/50'
                      )}
                      style={{ height: `${m.count === 0 ? 4 : pct}%` }}
                    />
                    <span
                      className={cn(
                        'text-[10px] font-bold',
                        isHighlight ? 'text-primary dark:font-black' : 'text-outline dark:text-on-surface-variant'
                      )}
                    >
                      {m.label}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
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
          <div className="space-y-3">
            {stats.rankingAsistentes.slice(0, 10).map((item, index) => {
              const ini = inicialesNombre(item.nombre)
              const top = index === 0
              return (
                <div
                  key={item.nombre}
                  className={cn(
                    'flex items-center justify-between rounded-xl p-4 dark:rounded-2xl',
                    top
                      ? 'bg-surface-container-low dark:glass-card dark:border-l-4 dark:border-l-primary'
                      : 'bg-surface-container-low dark:border dark:border-outline/10 dark:bg-surface-variant/40'
                  )}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-4">
                    <div className="relative shrink-0">
                      <div
                        className={cn(
                          'flex h-12 w-12 items-center justify-center rounded-full border-2 text-sm font-bold',
                          top
                            ? 'border-primary bg-primary/20 text-primary dark:border-primary/30 dark:bg-primary/10'
                            : 'border-surface bg-surface-container text-on-surface-variant dark:border-outline/30 dark:bg-surface-variant dark:opacity-80'
                        )}
                      >
                        {ini.slice(0, 2)}
                      </div>
                      <span
                        className={cn(
                          'absolute -top-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-surface text-[10px] font-bold dark:border-[#131313]',
                          top
                            ? '-left-1 asado-gradient text-on-primary dark:left-auto dark:right-[-4px] dark:font-black dark:text-white'
                            : '-left-1 bg-surface-container-highest text-on-surface-variant dark:left-auto dark:right-[-4px] dark:bg-surface-variant'
                        )}
                      >
                        {index + 1}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <p
                        className={cn(
                          'truncate font-bold text-on-surface',
                          top && 'dark:text-sm dark:uppercase dark:tracking-wide'
                        )}
                      >
                        {item.nombre}
                      </p>
                      <p className="text-xs font-medium text-on-surface-variant dark:text-[10px] dark:uppercase">
                        {subtituloRanking(index)}
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p
                      className={cn(
                        'font-headline text-lg font-extrabold',
                        top ? 'text-primary dark:text-xl' : 'text-on-surface'
                      )}
                    >
                      {item.cantidad}
                    </p>
                    <p className="text-[10px] font-bold uppercase text-outline dark:text-[8px] dark:tracking-widest dark:text-on-surface-variant">
                      Asados
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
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
