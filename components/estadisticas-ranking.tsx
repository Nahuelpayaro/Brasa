'use client'

import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { cn } from '@/lib/utils'

function inicialesNombre(nombre: string): string {
  const t = nombre.trim()
  if (!t) return '?'
  const parts = t.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase()
  return parts[0].slice(0, 2).toUpperCase()
}

function subtituloRanking(i: number): string {
  const s = [
    'Invitado de honor',
    'Asistencia perfecta',
    'Maestro achurero',
    'Fiel al fuego',
    'Invitado',
    'Invitada',
    'Especialista en achuras',
    'Vecino del quincho',
  ]
  return s[i % s.length]
}

export type RankingAsistente = {
  nombre: string
  cantidad: number
}

export function EstadisticasRanking({ items }: { items: RankingAsistente[] }) {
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
      { threshold: 0.12 }
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  const containerVariants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: shouldReduceMotion ? 0 : 0.06,
      },
    },
  }

  const itemVariants = {
    hidden: shouldReduceMotion ? { opacity: 1, x: 0 } : { opacity: 0, x: -24 },
    visible: { opacity: 1, x: 0 },
  }

  const itemTransition = shouldReduceMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 300, damping: 28, duration: 0.4 }

  return (
    <motion.div
      ref={rootRef}
      className="space-y-3"
      initial="hidden"
      animate={inView ? 'visible' : 'hidden'}
      variants={containerVariants}
    >
      {items.map((item, index) => {
        const ini = inicialesNombre(item.nombre)
        const top = index === 0
        return (
          <motion.div
            key={item.nombre}
            variants={itemVariants}
            transition={itemTransition}
            className={cn(
              'flex items-center justify-between rounded-xl p-4 dark:rounded-2xl',
              top
                ? 'bg-surface-container-low dark:glass-card dark:border-l-4 dark:border-l-primary'
                : 'bg-surface-container-low dark:border dark:border-outline/10 dark:bg-surface-variant/40'
            )}
          >
            <div className="flex min-w-0 flex-1 items-center gap-4">
              <div className="relative shrink-0">
                <div
                  className={cn(
                    'flex h-12 w-12 items-center justify-center rounded-full border-2 text-sm font-bold',
                    top
                      ? 'border-primary bg-primary/20 text-primary dark:border-primary/30 dark:bg-primary/10'
                      : 'border-surface bg-surface-container text-on-surface-variant dark:border-outline/30 dark:bg-surface-variant dark:opacity-80'
                  )}
                >
                  {ini.slice(0, 2)}
                </div>
                <span
                  className={cn(
                    'absolute -top-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-surface text-[10px] font-bold dark:border-[#131313]',
                    top
                      ? '-left-1 asado-gradient text-on-primary dark:left-auto dark:right-[-4px] dark:font-black dark:text-white'
                      : '-left-1 bg-surface-container-highest text-on-surface-variant dark:left-auto dark:right-[-4px] dark:bg-surface-variant'
                  )}
                >
                  {index + 1}
                </span>
              </div>
              <div className="min-w-0">
                <p
                  className={cn(
                    'truncate font-bold text-on-surface',
                    top && 'dark:text-sm dark:uppercase dark:tracking-wide'
                  )}
                >
                  {item.nombre}
                </p>
                <p className="text-xs font-medium text-on-surface-variant dark:text-[10px] dark:uppercase">
                  {subtituloRanking(index)}
                </p>
              </div>
            </div>
            <div className="shrink-0 text-right">
              <p
                className={cn(
                  'font-headline text-lg font-extrabold',
                  top ? 'text-primary dark:text-xl' : 'text-on-surface'
                )}
              >
                {item.cantidad}
              </p>
              <p className="text-[10px] font-bold uppercase text-outline dark:text-[8px] dark:tracking-widest dark:text-on-surface-variant">
                Asados
              </p>
            </div>
          </motion.div>
        )
      })}
    </motion.div>
  )
}
