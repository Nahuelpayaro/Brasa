'use client'

import Link from 'next/link'
import { motion, useReducedMotion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { ArrowRight, CalendarPlus2, Flame, Link2, Plus, ReceiptText, Sparkles } from 'lucide-react'
import { useEffect } from 'react'

import { useOnboardingActions, useOnboardingIsReady } from '@/components/onboarding-provider'
import { cn } from '@/lib/utils'

export function EmptyState() {
  const shouldReduceMotion = useReducedMotion()
  const isReady = useOnboardingIsReady()
  const { maybeOpenWelcome, openHelpCenter } = useOnboardingActions()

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

  useEffect(() => {
    if (!isReady) return
    maybeOpenWelcome(true)
  }, [isReady, maybeOpenWelcome])

  return (
    <div className="surface-highlight overflow-hidden rounded-[2rem] px-4 py-8 text-center sm:px-8">
      <motion.div
        className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-[2rem] border border-primary/15 bg-background/85 shadow-[0_18px_40px_rgba(170,85,32,0.14)]"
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
        <h2 className="mx-auto max-w-md text-3xl text-balance font-headline font-black tracking-tight text-on-surface">
          Arrancá tu primer asado con todo más claro desde el principio.
        </h2>
        <p className="mx-auto mb-8 mt-3 max-w-md text-sm leading-6 text-muted-foreground">
          Creá la juntada, estimá la compra con la calculadora y usá la divisora cuando toque, sin mezclar conceptos ni marearte.
        </p>
      </motion.div>
      <motion.div
        className="flex flex-col gap-3"
        initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={ctaTransition}
      >
        <Link href="/nuevo">
          <Button size="lg" className="signature-gradient h-12 w-full gap-2 rounded-full px-6 font-bold text-on-primary shadow-sm hover:bg-transparent hover:text-on-primary">
            <Plus className="h-5 w-5" />
            Crear asado
          </Button>
        </Link>
        <Button type="button" variant="outline" className="h-12 rounded-full" onClick={openHelpCenter}>
          Cómo funciona Brasa
          <ArrowRight className="h-4 w-4" />
        </Button>
      </motion.div>

      <motion.div
        className="mt-8 grid gap-3 text-left"
        initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.35, delay: 0.85, ease: 'easeOut' }}
      >
        {[
          {
            title: 'Registrá la juntada',
            description: 'Dejá fecha, lugar, asistentes y costo base para arrancar con contexto real.',
            icon: CalendarPlus2,
          },
          {
            title: 'Calculá qué comprar',
            description: 'Usá la calculadora para estimar una compra razonable según cuántos comen.',
            icon: Link2,
          },
          {
            title: 'Probá la divisora',
            description: 'Separá los aportes del grupo del costo base del asado sin hacer cuentas raras.',
            icon: ReceiptText,
          },
        ].map((card, index) => {
          const Icon = index === 1 ? Sparkles : index === 2 ? ReceiptText : card.icon

          return (
            <div
              key={card.title}
              className={cn(
                'rounded-[1.4rem] border border-outline-variant/15 bg-background/70 p-4 shadow-[0_12px_28px_rgba(0,0,0,0.04)] dark:border-white/10 dark:bg-black/10',
                index === 0 && 'bg-primary/5'
              )}
            >
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-primary/12 text-primary">
                <Icon className="h-5 w-5" />
              </div>
              <p className="text-sm font-black tracking-tight text-on-surface">{card.title}</p>
              <p className="mt-1 text-sm leading-6 text-on-surface-variant">{card.description}</p>
            </div>
          )
        })}
      </motion.div>
    </div>
  )
}
