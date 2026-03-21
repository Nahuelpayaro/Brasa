'use client'

import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { cn } from '@/lib/utils'

export type MesChartBucket = {
  key: string
  label: string
  count: number
  isCurrentCalendarMonth: boolean
}

type EstadisticasMesChartProps = {
  monthly: MesChartBucket[]
  maxCount: number
}

export function EstadisticasMesChart({ monthly, maxCount }: EstadisticasMesChartProps) {
  const shouldReduceMotion = useReducedMotion()
  const rootRef = useRef<HTMLDivElement>(null)
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const el = rootRef.current
    if (!el) return

    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) setInView(true)
      },
      { threshold: 0.2 }
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  const barTransition = shouldReduceMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 200, damping: 22, duration: 0.6 }

  const containerVariants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: shouldReduceMotion ? 0 : 0.08,
      },
    },
  }

  const columnVariants = {
    hidden: {},
    visible: {},
  }

  const barVariants = {
    hidden: shouldReduceMotion
      ? { scaleY: 1, opacity: 1 }
      : { scaleY: 0, opacity: 1 },
    visible: {
      scaleY: 1,
      opacity: 1,
      transition: barTransition,
    },
  }

  return (
    <div ref={rootRef} className="rounded-xl bg-surface-container-lowest p-6 shadow-[0_8px_24px_rgba(162,56,0,0.04)] dark:glass-card dark:rounded-2xl dark:shadow-none">
      <motion.div
        className="flex h-40 items-end gap-2 px-2 sm:h-44 sm:gap-3"
        variants={containerVariants}
        initial="hidden"
        animate={inView ? 'visible' : 'hidden'}
      >
        {monthly.map((m) => {
          const pct = maxCount > 0 ? Math.max(6, (m.count / maxCount) * 100) : 6
          const isHighlight = m.isCurrentCalendarMonth && m.count > 0
          return (
            <motion.div
              key={m.key}
              className="flex h-full flex-1 flex-col items-center justify-end gap-2"
              variants={columnVariants}
            >
              <motion.div
                className={cn(
                  'w-full origin-bottom rounded-t-lg dark:rounded-full',
                  isHighlight
                    ? 'asado-gradient dark:shadow-[0_0_15px_rgba(249,115,22,0.3)]'
                    : 'bg-surface-container-highest dark:bg-surface-variant/50'
                )}
                style={{ height: `${m.count === 0 ? 4 : pct}%` }}
                variants={barVariants}
              />
              <span
                className={cn(
                  'text-[10px] font-bold',
                  isHighlight ? 'text-primary dark:font-black' : 'text-outline dark:text-on-surface-variant'
                )}
              >
                {m.label}
              </span>
            </motion.div>
          )
        })}
      </motion.div>
    </div>
  )
}
