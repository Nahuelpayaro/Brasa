import Link from 'next/link'
import { AsadosList } from '@/components/asados-list'
import { HomeStatsCard } from '@/components/home-stats-card'
import { NewAsadoFab } from '@/components/new-asado-fab'
import { PageShell } from '@/components/page-shell'
import { getAsados } from '@/lib/asados-store'

export default async function HomePage() {
  const initialAsados = await getAsados().catch(() => [])

  return (
    <PageShell>
      <section className="mb-8">
        <h1 className="font-headline text-3xl font-extrabold tracking-tight text-on-surface dark:text-on-surface">
          ¡Buenas, parrillero!
        </h1>
        <p className="font-medium text-on-surface-variant">El fuego ya está pidiendo pista.</p>
      </section>

      <HomeStatsCard />

      <section id="lista-asados" className="scroll-mt-28">
        <div className="mb-6 flex items-end justify-between px-1">
          <h3 className="font-headline text-xl font-bold tracking-tight text-on-surface">Últimos Fuegos</h3>
          <Link
            href="/estadisticas"
            className="text-sm font-bold text-stitch-secondary dark:text-primary"
          >
            Ver todos
          </Link>
        </div>
        <AsadosList initialAsados={initialAsados} />
      </section>

      <NewAsadoFab />
    </PageShell>
  )
}
