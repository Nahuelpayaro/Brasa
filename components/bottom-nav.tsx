'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { motion, useReducedMotion } from 'framer-motion'
import { Calculator, Home, Receipt } from 'lucide-react'
import { cn } from '@/lib/utils'

const MotionLink = motion(Link)

const items = [
  { href: '/', label: 'Inicio', icon: Home },
  { href: '/calculadora', label: 'Calculadora', icon: Calculator },
  { href: '/divisora', label: 'Divisora', icon: Receipt },
]

export function BottomNav() {
  const pathname = usePathname()
  const shouldReduceMotion = useReducedMotion()

  return (
    <nav
      aria-label="Navegacion principal"
      className="fixed bottom-0 left-0 z-50 flex w-full justify-around rounded-t-[1.5rem] border-t border-outline-variant/15 bg-surface/80 px-4 pb-8 pt-3 shadow-[0_-8px_24px_rgba(162,56,0,0.06)] backdrop-blur-xl dark:rounded-t-[2rem] dark:border-transparent dark:bg-[#0e0e0e]/90 dark:shadow-[0_-12px_24px_rgba(249,115,22,0.05)]"
    >
      {items.map(({ href, label, icon: Icon }) => {
        const isActive = pathname === href

        return (
          <MotionLink
            key={href}
            href={href}
            className={cn(
              'relative z-0 flex min-h-[48px] min-w-0 flex-col items-center justify-center px-5 py-2 font-headline text-[10px] font-extrabold uppercase tracking-wider transition-colors dark:font-medium dark:tracking-[0.1em]',
              isActive
                ? 'text-orange-700 dark:scale-110 dark:text-primary dark:drop-shadow-[0_0_8px_rgba(249,115,22,0.6)]'
                : 'text-on-surface-variant dark:text-[#353534] dark:hover:text-[#ffb690]',
              'origin-center'
            )}
            transition={{ type: 'tween', duration: 0.1 }}
            whileTap={shouldReduceMotion ? undefined : { scale: 0.9 }}
          >
            {isActive && (
              <motion.span
                layoutId="nav-indicator"
                className="absolute inset-0 -z-10 rounded-2xl bg-orange-100 dark:bg-primary/15 dark:ring-1 dark:ring-primary/25"
                transition={
                  shouldReduceMotion
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 400, damping: 35 }
                }
              />
            )}
            <Icon className="relative z-10 mb-1 h-6 w-6" strokeWidth={isActive ? 2.25 : 2} />
            <span className="relative z-10 truncate">{label}</span>
          </MotionLink>
        )
      })}
    </nav>
  )
}
