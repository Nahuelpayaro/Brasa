'use client'

import { useEffect, useState } from 'react'
import { AsadoCard } from '@/components/asado-card'
import { EmptyState } from '@/components/empty-state'
import { getAsados } from '@/lib/asados-store'
import type { Asado } from '@/lib/types'

export function AsadosList() {
  const [asados, setAsados] = useState<Asado[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    getAsados()
      .then((loadedAsados) => {
        const sorted = loadedAsados.sort((a, b) => b.numero - a.numero)
        setAsados(sorted)
        setIsLoading(false)
      })
      .catch(() => setIsLoading(false))
  }, [])

  if (isLoading) {
    return (
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-72 rounded-xl bg-card border border-border/50 animate-pulse"
          />
        ))}
      </div>
    )
  }

  if (asados.length === 0) {
    return <EmptyState />
  }

  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {asados.map((asado) => (
        <AsadoCard key={asado.id} asado={asado} />
      ))}
    </div>
  )
}
