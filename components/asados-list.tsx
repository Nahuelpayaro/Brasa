'use client'

import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react'
import { AsadoCard } from '@/components/asado-card'
import { EmptyState } from '@/components/empty-state'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { getAsados } from '@/lib/asados-store'
import type { Asado } from '@/lib/types'
import { formatearMoneda } from '@/lib/utils'
import { ArrowUpDown, Search } from 'lucide-react'

export function AsadosList({ initialAsados = [] }: { initialAsados?: Asado[] }) {
  const [asados, setAsados] = useState<Asado[]>(initialAsados)
  const [isLoading, setIsLoading] = useState(initialAsados.length === 0)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [sortMode, setSortMode] = useState<'recent' | 'cost'>('recent')

  const deferredQuery = useDeferredValue(query)

  const loadAsados = useCallback(() => {
    setIsLoading(true)
    getAsados()
      .then((loadedAsados) => {
        setAsados(loadedAsados)
        setError(null)
        setIsLoading(false)
      })
      .catch((loadError: unknown) => {
        const message = loadError instanceof Error ? loadError.message : 'Error al cargar'
        setError(message)
        setIsLoading(false)
      })
  }, [])

  useEffect(() => {
    if (initialAsados.length > 0) return

    getAsados()
      .then((loadedAsados) => {
        setAsados(loadedAsados)
        setError(null)
        setIsLoading(false)
      })
      .catch((loadError: unknown) => {
        const message = loadError instanceof Error ? loadError.message : 'Error al cargar'
        setError(message)
        setIsLoading(false)
      })
  }, [initialAsados.length, loadAsados])

  const filteredAsados = useMemo(() => {
    const normalizedQuery = deferredQuery.trim().toLowerCase()
    const visible = normalizedQuery
      ? asados.filter((asado) => {
          const text = [asado.lugar, ...asado.asistentes, asado.notas ?? ''].join(' ').toLowerCase()
          return text.includes(normalizedQuery)
        })
      : asados

    return [...visible].sort((a, b) => {
      if (sortMode === 'cost') return b.montoTotal - a.montoTotal
      return b.numero - a.numero
    })
  }, [asados, deferredQuery, sortMode])

  const totalGastado = useMemo(
    () => filteredAsados.reduce((acc, asado) => acc + asado.montoTotal, 0),
    [filteredAsados]
  )

  const totalAsistencias = useMemo(
    () => filteredAsados.reduce((acc, asado) => acc + asado.asistentes.length, 0),
    [filteredAsados]
  )

  if (isLoading) {
    return (
      <>
        <div className="mb-5 grid gap-3 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="surface-panel h-28 animate-pulse" />
          ))}
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="surface-panel h-[23rem] animate-pulse"
            />
          ))}
        </div>
      </>
    )
  }

  if (asados.length === 0) {
    if (error) {
      return (
        <div className="surface-panel px-4 py-12 text-center">
          <h3 className="text-2xl">No pudimos cargar el historial</h3>
          <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted-foreground">
            {error}
          </p>
          <Button variant="outline" className="mt-5 rounded-full" onClick={() => loadAsados()}>
            Reintentar
          </Button>
        </div>
      )
    }

    return <EmptyState />
  }

  return (
    <div className="space-y-5">
      <section className="grid gap-3 sm:grid-cols-3">
        <div className="surface-panel px-4 py-4">
          <p className="text-xs uppercase tracking-[0.22em] text-muted-foreground">Resultados</p>
          <p className="mt-2 text-3xl font-semibold">{filteredAsados.length}</p>
          <p className="text-sm text-muted-foreground">asados visibles</p>
        </div>
        <div className="surface-panel px-4 py-4">
          <p className="text-xs uppercase tracking-[0.22em] text-muted-foreground">Gasto filtrado</p>
          <p className="mt-2 text-xl font-semibold">{formatearMoneda(totalGastado)}</p>
          <p className="text-sm text-muted-foreground">suma del recorte actual</p>
        </div>
        <div className="surface-panel px-4 py-4">
          <p className="text-xs uppercase tracking-[0.22em] text-muted-foreground">Presencia</p>
          <p className="mt-2 text-3xl font-semibold">{totalAsistencias}</p>
          <p className="text-sm text-muted-foreground">asistencias acumuladas</p>
        </div>
      </section>

      <section className="surface-panel px-4 py-4 sm:px-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar por lugar, persona o notas"
              className="h-12 rounded-full border-border/70 bg-background pl-11"
              aria-label="Buscar asados"
            />
          </div>

          <Button
            type="button"
            variant="outline"
            className="h-12 rounded-full px-4"
            onClick={() => setSortMode((current) => (current === 'recent' ? 'cost' : 'recent'))}
          >
            <ArrowUpDown className="mr-2 h-4 w-4" />
            {sortMode === 'recent' ? 'Orden: mas recientes' : 'Orden: mayor gasto'}
          </Button>
        </div>
      </section>

      {filteredAsados.length === 0 ? (
        <div className="surface-panel px-4 py-12 text-center">
          <h3 className="text-2xl">No encontramos coincidencias</h3>
          <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted-foreground">
            Probá con otro nombre, un lugar distinto o limpiá el buscador para volver a ver todo el historial.
          </p>
          <Button variant="outline" className="mt-5 rounded-full" onClick={() => setQuery('')}>
            Limpiar busqueda
          </Button>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredAsados.map((asado) => (
            <AsadoCard key={asado.id} asado={asado} />
          ))}
        </div>
      )}
    </div>
  )
}
