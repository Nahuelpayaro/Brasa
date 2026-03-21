'use client'

import Link from 'next/link'
import { motion, useReducedMotion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Flame, Plus, Sparkles } from 'lucide-react'

export function EmptyState() {
  const shouldReduceMotion = useReducedMotion()

  const flameTransition = shouldReduceMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 200, damping: 18 }

  const badgeTransition = shouldReduceMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 200, damping: 18, delay: 0.3 }

  const textTransition = shouldReduceMotion
    ? { duration: 0 }
    : { duration: 0.35, delay: 0.5, ease: 'easeOut' as const }

  const ctaTransition = shouldReduceMotion
    ? { duration: 0 }
    : { duration: 0.35, delay: 0.7, ease: 'easeOut' as const }

  return (
    <div className="surface-highlight flex flex-col items-center justify-center px-4 py-16 text-center sm:px-8">
      <motion.div
        className="mb-6 flex h-20 w-20 items-center justify-center rounded-[2rem] border border-primary/15 bg-background/85 shadow-[0_18px_40px_rgba(170,85,32,0.14)]"
        initial={shouldReduceMotion ? false : { y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={flameTransition}
      >
        <Flame className="h-10 w-10 text-primary" />
      </motion.div>
      <motion.div
        className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/15 bg-background/80 px-3 py-1 text-xs font-semibold uppercase tracking-[0.24em] text-primary/80"
        initial={shouldReduceMotion ? false : { scale: 0 }}
        animate={{ scale: 1 }}
        transition={badgeTransition}
      >
        <Sparkles className="h-3.5 w-3.5" />
        Primera ronda
      </motion.div>
      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={textTransition}
      >
        <h2 className="max-w-md text-3xl text-balance">Todavia no hay asados cargados.</h2>
        <p className="mb-8 mt-3 max-w-md text-sm leading-6 text-muted-foreground">
          El primer registro desbloquea historial, estadisticas y la divisora de gastos. La idea es que cada juntada deje memoria, no solo números.
        </p>
      </motion.div>
      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={ctaTransition}
      >
        <Link href="/nuevo">
          <Button size="lg" className="gap-2 rounded-full shadow-sm">
            <Plus className="h-5 w-5" />
            Registrar el primer asado
          </Button>
        </Link>
      </motion.div>
    </div>
  )
}
