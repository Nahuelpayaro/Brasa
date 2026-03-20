import Link from 'next/link'
import { ArrowRight, Flame, Trophy, Wallet } from 'lucide-react'
import { getEstadisticas } from '@/lib/estadisticas-service'
import { formatearMoneda } from '@/lib/utils'

export async function HomeStatsCard() {
  const stats = await getEstadisticas().catch(() => null)

  const asistenteFrecuente = stats?.rankingAsistentes[0]?.nombre ?? 'Todavia sin ranking'

  return (
    <Link href="/estadisticas" className="group block">
      <section className="surface-highlight relative mb-5 overflow-hidden px-5 py-5 transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-[0_28px_80px_rgba(170,85,32,0.18)] sm:px-6">
        <div className="absolute right-0 top-0 h-24 w-24 rounded-full bg-primary/10 blur-3xl" />
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <p className="section-kicker mb-2">Resumen del grupo</p>
            <h2 className="text-2xl">Panorama rapido</h2>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-primary/15 bg-background/70 text-primary">
            <ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-0.5" />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-[22px] border border-primary/10 bg-background/70 px-3 py-3">
            <div className="mb-2 flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-muted-foreground">
              <Flame className="h-3.5 w-3.5 text-primary" />
              Asados
            </div>
            <p className="text-lg font-semibold">{stats?.totalAsados ?? 0}</p>
          </div>
          <div className="rounded-[22px] border border-primary/10 bg-background/70 px-3 py-3">
            <div className="mb-2 flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-muted-foreground">
              <Wallet className="h-3.5 w-3.5 text-primary" />
              Gasto
            </div>
            <p className="text-sm font-semibold leading-tight">{formatearMoneda(stats?.gastoTotal ?? 0)}</p>
          </div>
          <div className="rounded-[22px] border border-primary/10 bg-background/70 px-3 py-3">
            <div className="mb-2 flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-muted-foreground">
              <Trophy className="h-3.5 w-3.5 text-primary" />
              Top
            </div>
            <p className="text-sm font-semibold leading-tight">{asistenteFrecuente}</p>
          </div>
        </div>
      </section>
    </Link>
  )
}
