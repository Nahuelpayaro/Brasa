'use client'

import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { AsadoCard } from '@/components/asado-card'
import { EmptyState } from '@/components/empty-state'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { getAsados } from '@/lib/asados-store'
import type { Asado } from '@/lib/types'
import { ArrowUpDown, Search } from 'lucide-react'

export function AsadosList({ initialAsados = [] }: { initialAsados?: Asado[] }) {
  const shouldReduceMotion = useReducedMotion()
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

  if (isLoading) {
    return (
      <>
        <div className="mb-4 space-y-3">
          <div className="h-12 animate-pulse rounded-full bg-surface-container dark:bg-white/5" />
        </div>
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-40 animate-pulse rounded-[1.5rem] bg-surface-container dark:bg-white/5"
            />
          ))}
        </div>
      </>
    )
  }

  if (asados.length === 0) {
    if (error) {
      return (
        <div className="rounded-[1.5rem] border border-outline-variant/20 bg-surface-container-low px-4 py-12 text-center dark:border-white/10">
          <h3 className="font-headline text-2xl text-on-surface">No pudimos cargar el historial</h3>
          <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-on-surface-variant">{error}</p>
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
      <section className="flex flex-col gap-3 rounded-[1.5rem] border border-outline-variant/15 bg-surface-container-low/80 p-4 dark:border-white/10 dark:bg-white/[0.03]">
        <div className="flex flex-col gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar por lugar, persona o notas"
              className="h-12 rounded-full border-outline-variant/30 bg-surface-container-lowest pl-11 dark:border-white/10 dark:bg-black/20"
              aria-label="Buscar asados"
            />
          </div>

          <Button
            type="button"
            variant="outline"
            className="h-12 rounded-full border-outline-variant/30 bg-transparent dark:border-white/10"
            onClick={() => setSortMode((current) => (current === 'recent' ? 'cost' : 'recent'))}
          >
            <ArrowUpDown className="mr-2 h-4 w-4" />
            {sortMode === 'recent' ? 'Orden: mas recientes' : 'Orden: mayor gasto'}
          </Button>
        </div>
      </section>

      {filteredAsados.length === 0 ? (
        <div className="rounded-[1.5rem] border border-outline-variant/20 bg-surface-container-low px-4 py-12 text-center dark:border-white/10">
          <h3 className="font-headline text-2xl text-on-surface">No encontramos coincidencias</h3>
          <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-on-surface-variant">
            Probá con otro nombre, un lugar distinto o limpiá el buscador para volver a ver todo el historial.
          </p>
          <Button variant="outline" className="mt-5 rounded-full" onClick={() => setQuery('')}>
            Limpiar busqueda
          </Button>
        </div>
      ) : (
        <motion.div
          className="space-y-4"
          initial="hidden"
          animate="visible"
          variants={{
            hidden: {},
            visible: {
              transition: {
                staggerChildren: shouldReduceMotion ? 0 : 0.06,
              },
            },
          }}
        >
          {filteredAsados.map((asado, index) => (
            <motion.div
              key={asado.id}
              variants={{
                hidden: shouldReduceMotion
                  ? { opacity: 1, y: 0 }
                  : { opacity: 0, y: 20 },
                visible: { opacity: 1, y: 0 },
              }}
            >
              <AsadoCard asado={asado} emphasis={index === 0} />
            </motion.div>
          ))}
        </motion.div>
      )}
    </div>
  )
}
