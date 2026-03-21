'use client'

import type { ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { BottomNav } from '@/components/bottom-nav'
import { Header } from '@/components/header'
import { cn } from '@/lib/utils'

interface PageShellProps {
  children: ReactNode
  className?: string
  contentClassName?: string
}

export function PageShell({ children, className, contentClassName }: PageShellProps) {
  const shouldReduceMotion = useReducedMotion()

  return (
    <div className={cn('relative min-h-dvh overflow-x-hidden bg-background text-foreground', className)}>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[70] focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
      >
        Saltar al contenido
      </a>

      <Header />

      <motion.main
        id="main-content"
        className={cn(
          'relative z-10 mx-auto w-full max-w-[390px] px-6 pb-32 pt-20 sm:px-6',
          contentClassName
        )}
        initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={
          shouldReduceMotion
            ? { duration: 0 }
            : { type: 'spring', stiffness: 300, damping: 30 }
        }
      >
        {children}
      </motion.main>

      <BottomNav />
    </div>
  )
}
