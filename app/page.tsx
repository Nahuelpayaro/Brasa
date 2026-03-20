import { AsadosList } from '@/components/asados-list'
import { HomeStatsCard } from '@/components/home-stats-card'
import { NewAsadoFab } from '@/components/new-asado-fab'
import { PageShell } from '@/components/page-shell'
import { getAsados } from '@/lib/asados-store'
import { Flame, Sparkles, UtensilsCrossed } from 'lucide-react'

export default async function HomePage() {
  const initialAsados = await getAsados().catch(() => [])

  return (
    <PageShell>
      <section className="surface-highlight relative mb-6 overflow-hidden px-5 py-6 sm:px-7 sm:py-7">
        <div className="absolute -right-10 top-6 hidden h-36 w-36 rounded-full border border-primary/10 bg-primary/10 blur-3xl sm:block" />
        <div className="absolute bottom-0 left-[-2rem] h-28 w-28 rounded-full border border-chart-2/10 bg-chart-2/10 blur-3xl" />
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="premium-chip mb-4">
              <Sparkles className="h-3.5 w-3.5" />
              Archivo emocional del grupo
            </div>
            <h1 className="premium-number text-4xl leading-none text-balance sm:text-5xl">
              Una bitacora con memoria, cuentas claras y hambre de repetir.
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">
              Registren cada asado con fotos, asistentes y gastos sin perder tiempo. La app ahora pone primero el contexto del grupo, no solo la carga de datos.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:w-auto">
            <div className="hover-lift rounded-3xl border border-primary/15 bg-background/75 px-4 py-4">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Flame className="h-4 w-4" />
              </div>
              <p className="text-xs uppercase tracking-[0.24em] text-muted-foreground">Meta</p>
              <p className="mt-2 text-lg font-semibold">Recordar mejor</p>
            </div>
            <div className="hover-lift rounded-3xl border border-primary/15 bg-background/75 px-4 py-4">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <UtensilsCrossed className="h-4 w-4" />
              </div>
              <p className="text-xs uppercase tracking-[0.24em] text-muted-foreground">Enfoque</p>
              <p className="mt-2 text-lg font-semibold">Cargar rapido</p>
            </div>
          </div>
        </div>
      </section>

      <div className="mb-6">
        <p className="section-kicker mb-2">Archivo vivo</p>
        <h2 className="text-2xl sm:text-3xl">Todos los asados del grupo</h2>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground sm:text-base">
          Buscá por persona o lugar, ordená la historia del grupo y entrá a cada jornada con más contexto.
        </p>
        <div className="premium-divider mt-5" />
      </div>

      <HomeStatsCard />
      <AsadosList initialAsados={initialAsados} />
      <NewAsadoFab />
    </PageShell>
  )
}
