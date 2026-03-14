'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Header } from '@/components/header'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import {
  Flame,
  DollarSign,
  Users,
  TrendingUp,
  Trophy,
  Plus,
} from 'lucide-react'
import { getEstadisticas } from '@/lib/asados-store'

interface Stats {
  totalAsados: number
  gastoTotal: number
  gastoPromedio: number
  promedioAsistentes: number
  rankingAsistentes: { nombre: string; cantidad: number }[]
}

export default function EstadisticasPage() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    getEstadisticas()
      .then((estadisticas) => {
        setStats(estadisticas)
        setIsLoading(false)
      })
      .catch(() => setIsLoading(false))
  }, [])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="px-4 sm:px-6 lg:px-8 py-8 max-w-4xl mx-auto">
          <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-28 rounded-xl bg-card border border-border/50 animate-pulse" />
            ))}
          </div>
        </main>
      </div>
    )
  }

  if (!stats || stats.totalAsados === 0) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="px-4 sm:px-6 lg:px-8 py-8 max-w-4xl mx-auto">
          <div className="mb-8">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-balance">Resumen</h1>
            <p className="text-muted-foreground mt-1 text-sm sm:text-base">
              Estadisticas de todos los asados
            </p>
          </div>
          <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
            <div className="rounded-2xl bg-primary/10 p-5 mb-6">
              <TrendingUp className="h-10 w-10 text-primary" />
            </div>
            <h2 className="text-xl font-semibold mb-2">Sin datos todavia</h2>
            <p className="text-muted-foreground mb-8 max-w-xs text-sm">
              Registra tu primer asado para ver las estadisticas del grupo
            </p>
            <Link href="/nuevo">
              <Button size="lg" className="gap-2 rounded-xl shadow-sm">
                <Plus className="h-5 w-5" />
                Registrar primer asado
              </Button>
            </Link>
          </div>
        </main>
      </div>
    )
  }

  const maxAsistencias = stats.rankingAsistentes[0]?.cantidad || 1

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="px-4 sm:px-6 lg:px-8 py-8 max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-balance">Resumen</h1>
          <p className="text-muted-foreground mt-1 text-sm sm:text-base">
            Estadisticas de todos los asados
          </p>
        </div>

        <div className="grid gap-3 grid-cols-2 lg:grid-cols-4 mb-6">
          <Card className="border-border/50">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-muted-foreground">Total</span>
                <Flame className="h-4 w-4 text-primary" />
              </div>
              <div className="text-2xl font-bold">{stats.totalAsados}</div>
              <p className="text-xs text-muted-foreground">asados</p>
            </CardContent>
          </Card>

          <Card className="border-border/50">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-muted-foreground">Gasto Total</span>
                <DollarSign className="h-4 w-4 text-primary" />
              </div>
              <div className="text-2xl font-bold">
                ${(stats.gastoTotal / 1000).toFixed(0)}k
              </div>
              <p className="text-xs text-muted-foreground">invertido</p>
            </CardContent>
          </Card>

          <Card className="border-border/50">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-muted-foreground">Promedio</span>
                <TrendingUp className="h-4 w-4 text-primary" />
              </div>
              <div className="text-2xl font-bold">
                ${(Math.round(stats.gastoPromedio) / 1000).toFixed(0)}k
              </div>
              <p className="text-xs text-muted-foreground">por asado</p>
            </CardContent>
          </Card>

          <Card className="border-border/50">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-muted-foreground">Asistentes</span>
                <Users className="h-4 w-4 text-primary" />
              </div>
              <div className="text-2xl font-bold">
                {stats.promedioAsistentes.toFixed(1)}
              </div>
              <p className="text-xs text-muted-foreground">promedio</p>
            </CardContent>
          </Card>
        </div>

        <Card className="border-border/50">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-base">
              <Trophy className="h-4 w-4 text-primary" />
              Ranking de Asistencia
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-4">
              {stats.rankingAsistentes.slice(0, 10).map((item, index) => (
                <div key={item.nombre} className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-3">
                      <span className="font-medium text-muted-foreground w-5 text-center">
                        {index + 1}
                      </span>
                      <span className="font-medium">{item.nombre}</span>
                    </div>
                    <span className="text-muted-foreground text-xs">
                      {item.cantidad} {item.cantidad === 1 ? 'asado' : 'asados'}
                    </span>
                  </div>
                  <Progress 
                    value={(item.cantidad / maxAsistencias) * 100} 
                    className="h-1.5"
                  />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
