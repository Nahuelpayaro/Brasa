'use client'

import { useEffect, useRef, useState } from 'react'
import { useCountUp } from '@/hooks/use-count-up'
import { cn, formatearMoneda } from '@/lib/utils'
import { TrendingUp } from 'lucide-react'

type Mom = { label: string; positive: boolean } | null

export function EstadisticasSummaryMetrics({
  gastoTotal,
  totalAsados,
  promedioPorPersona,
  mom,
}: {
  gastoTotal: number
  totalAsados: number
  promedioPorPersona: number
  mom: Mom
}) {
  const rootRef = useRef<HTMLDivElement>(null)
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const el = rootRef.current
    if (!el) return
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) setInView(true)
      },
      { threshold: 0.15 }
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  const countGasto = useCountUp(gastoTotal, { duration: 1200, enabled: inView })
  const countAsados = useCountUp(totalAsados, { duration: 1200, enabled: inView })
  const countPromedio = useCountUp(promedioPorPersona, { duration: 1200, enabled: inView })

  return (
    <div ref={rootRef} className="grid grid-cols-2 gap-3 sm:gap-4">
      <div className="col-span-2 rounded-xl bg-surface-container-lowest p-6 shadow-[0_8px_24px_rgba(162,56,0,0.04)] dark:glass-card dark:rounded-2xl dark:shadow-none">
        <p className="mb-1 text-xs font-bold uppercase tracking-widest text-on-surface-variant dark:mb-2 dark:text-[10px] dark:tracking-[0.2em]">
          Total invertido
        </p>
        <h2 className="font-headline text-4xl font-extrabold tracking-tighter text-primary">
          {formatearMoneda(Math.round(countGasto))}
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
        <h3 className="font-headline text-2xl font-bold text-on-surface">{Math.round(countAsados)}</h3>
      </div>

      <div className="rounded-xl bg-surface-container p-5 dark:rounded-2xl dark:border dark:border-outline/10 dark:bg-surface-variant">
        <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant dark:text-[9px] dark:tracking-[0.15em]">
          Promedio p/p
        </p>
        <h3 className="font-headline text-2xl font-bold text-on-surface">
          {formatearMoneda(Math.round(countPromedio))}
        </h3>
      </div>
    </div>
  )
}
