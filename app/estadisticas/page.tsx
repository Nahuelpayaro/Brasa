import Link from 'next/link'
import { PageShell } from '@/components/page-shell'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { getEstadisticas } from '@/lib/estadisticas-service'
import { formatearMoneda, getErrorMessage } from '@/lib/utils'
import { Flame, DollarSign, Users, TrendingUp, Trophy, Plus } from 'lucide-react'

export default async function EstadisticasPage() {
  let stats = null
  let error: string | null = null

  try {
    stats = await getEstadisticas()
  } catch (loadError) {
    error = getErrorMessage(loadError, 'No pudimos construir el resumen.')
  }

  if (!stats || stats.totalAsados === 0) {
    return (
      <PageShell contentClassName="mx-auto w-full max-w-5xl px-4 pb-16 pt-6 sm:px-6 md:pt-8 lg:px-8">
        <div className="mb-6 md:mb-8">
          <p className="section-kicker mb-2">Resumen del grupo</p>
          <h1 className="text-3xl sm:text-4xl text-balance">
            {error ? 'No pudimos construir el resumen.' : 'Todavia no hay una historia para leer.'}
          </h1>
          <p className="mt-3 text-sm text-muted-foreground sm:text-base">
            {error
              ? error
              : 'Cuando carguen el primer asado vas a ver patrones, gasto acumulado y quién nunca falla.'}
          </p>
        </div>
        <div className="flex flex-col items-center justify-center px-4 py-20 text-center">
          <div className="mb-6 rounded-[2rem] bg-primary/10 p-5">
            <TrendingUp className="h-10 w-10 text-primary" />
          </div>
          <h2 className="mb-2 text-2xl font-semibold">{error ? 'Carga incompleta' : 'Sin datos todavia'}</h2>
          <p className="mb-8 max-w-xs text-sm text-muted-foreground">
            {error ? 'Volvé a intentar más tarde o refrescá la página.' : 'Registrá tu primer asado para ver las estadísticas del grupo.'}
          </p>
          {error ? (
            <Link href="/estadisticas">
              <Button size="lg" variant="outline" className="rounded-full shadow-sm">
                Reintentar
              </Button>
            </Link>
          ) : (
            <Link href="/nuevo">
              <Button size="lg" className="gap-2 rounded-full shadow-sm">
                <Plus className="h-5 w-5" />
                Registrar primer asado
              </Button>
            </Link>
          )}
        </div>
      </PageShell>
    )
  }

  const maxAsistencias = stats.rankingAsistentes[0]?.cantidad || 1

  return (
    <PageShell contentClassName="mx-auto w-full max-w-5xl px-4 pb-16 pt-6 sm:px-6 md:pt-8 lg:px-8">
      <section className="surface-highlight mb-6 px-5 py-6 sm:px-7">
        <p className="section-kicker mb-2">Resumen del grupo</p>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-3xl text-balance sm:text-4xl">La foto grande del ritual.</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
              Estos números te ayudan a entender constancia, gasto acumulado y quién aparece siempre que se prende el fuego.
            </p>
          </div>
          <div className="rounded-[24px] border border-primary/15 bg-background/80 px-4 py-4 text-sm text-muted-foreground">
            <span className="font-semibold text-foreground">{stats.totalAsados}</span> asados registrados hasta ahora
          </div>
        </div>
      </section>

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="surface-panel border-none">
          <CardContent className="p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs text-muted-foreground">Total</span>
              <Flame className="h-4 w-4 text-primary" />
            </div>
            <div className="text-3xl font-semibold">{stats.totalAsados}</div>
            <p className="text-xs text-muted-foreground">asados</p>
          </CardContent>
        </Card>

        <Card className="surface-panel border-none">
          <CardContent className="p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs text-muted-foreground">Gasto total</span>
              <DollarSign className="h-4 w-4 text-primary" />
            </div>
            <div className="text-xl font-semibold leading-tight">{formatearMoneda(stats.gastoTotal)}</div>
            <p className="text-xs text-muted-foreground">invertido</p>
          </CardContent>
        </Card>

        <Card className="surface-panel border-none">
          <CardContent className="p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs text-muted-foreground">Promedio</span>
              <TrendingUp className="h-4 w-4 text-primary" />
            </div>
            <div className="text-xl font-semibold leading-tight">{formatearMoneda(Math.round(stats.gastoPromedio))}</div>
            <p className="text-xs text-muted-foreground">por asado</p>
          </CardContent>
        </Card>

        <Card className="surface-panel border-none">
          <CardContent className="p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs text-muted-foreground">Asistentes</span>
              <Users className="h-4 w-4 text-primary" />
            </div>
            <div className="text-3xl font-semibold">{stats.promedioAsistentes.toFixed(1)}</div>
            <p className="text-xs text-muted-foreground">promedio</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <Card className="surface-panel border-none">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-base">
              <Trophy className="h-4 w-4 text-primary" />
              Ranking de asistencia
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-4">
              {stats.rankingAsistentes.slice(0, 10).map((item, index) => (
                <div key={item.nombre} className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-3">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground">
                        {index + 1}
                      </span>
                      <span className="font-medium">{item.nombre}</span>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {item.cantidad} {item.cantidad === 1 ? 'asado' : 'asados'}
                    </span>
                  </div>
                  <Progress value={(item.cantidad / maxAsistencias) * 100} className="h-2 rounded-full" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="surface-panel border-none">
          <CardHeader className="pb-4">
            <CardTitle className="text-base">Lectura rapida</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 pt-0 text-sm text-muted-foreground">
            <div className="rounded-[22px] bg-muted/70 px-4 py-4">
              <p className="font-medium text-foreground">Participacion</p>
              <p className="mt-1 leading-6">
                El promedio de {stats.promedioAsistentes.toFixed(1)} asistentes por fecha muestra qué tan grande suele ser la mesa.
              </p>
            </div>
            <div className="rounded-[22px] bg-muted/70 px-4 py-4">
              <p className="font-medium text-foreground">Costo del ritual</p>
              <p className="mt-1 leading-6">
                Entre todos llevan invertidos {formatearMoneda(stats.gastoTotal)} solamente en el asado base.
              </p>
            </div>
            <div className="rounded-[22px] bg-muted/70 px-4 py-4">
              <p className="font-medium text-foreground">Constancia</p>
              <p className="mt-1 leading-6">
                {stats.rankingAsistentes[0]?.nombre ?? 'El grupo'} encabeza la asistencia y marca quién mantiene viva la convocatoria.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </PageShell>
  )
}
