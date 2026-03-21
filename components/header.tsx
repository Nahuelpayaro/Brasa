'use client'

import Link from 'next/link'
import { Flame } from 'lucide-react'
import { ThemeToggle } from '@/components/theme-toggle'

export function Header() {
  return (
    <header className="fixed top-0 z-50 w-full border-b border-surface-container bg-surface/80 backdrop-blur-xl dark:border-outline-variant/15 dark:bg-[#131313]/60">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-6">
        <Link
          href="/"
          className="group flex min-h-[44px] items-center gap-2 font-headline text-2xl font-extrabold tracking-tighter text-primary-dim dark:text-on-surface"
        >
          <Flame className="h-7 w-7 text-primary dark:text-[#ffb690]" aria-hidden />
          <span>Brasa</span>
        </Link>
        <ThemeToggle />
      </div>
    </header>
  )
}
