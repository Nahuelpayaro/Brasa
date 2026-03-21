'use client'

import Link from 'next/link'
import { useScroll, useTransform, motion, useReducedMotion } from 'framer-motion'
import { Flame } from 'lucide-react'
import { ThemeToggle } from '@/components/theme-toggle'
import { cn } from '@/lib/utils'

export function Header() {
  const shouldReduceMotion = useReducedMotion()
  const { scrollY } = useScroll()

  const blur = useTransform(scrollY, [0, 40], ['blur(0px)', 'blur(12px)'])
  const borderOpacity = useTransform(scrollY, [0, 40], [0, 1])
  const boxShadow = useTransform(
    scrollY,
    [0, 40],
    [
      '0 0 #0000',
      '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
    ]
  )

  return (
    <motion.header
      className="relative fixed top-0 z-50 w-full border-b border-transparent bg-surface/80 dark:border-transparent dark:bg-[#131313]/60"
      style={
        shouldReduceMotion
          ? {
              backdropFilter: 'blur(0px)',
              boxShadow: 'none',
            }
          : {
              backdropFilter: blur,
              boxShadow: boxShadow,
            }
      }
    >
      <motion.div
        aria-hidden
        className="pointer-events-none absolute bottom-0 left-0 right-0 h-px bg-border dark:bg-outline-variant/25"
        style={shouldReduceMotion ? { opacity: 0 } : { opacity: borderOpacity }}
      />
      <div className="relative mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-6">
        <Link
          href="/"
          className="group flex min-h-[44px] items-center gap-2 font-headline text-2xl font-extrabold tracking-tighter text-primary-dim dark:text-on-surface"
        >
          <Flame
            className={cn(
              'h-7 w-7 text-primary dark:text-[#ffb690]',
              !shouldReduceMotion && 'header-flame-flicker'
            )}
            aria-hidden
          />
          <span>Brasa</span>
        </Link>
        <ThemeToggle />
      </div>
    </motion.header>
  )
}
