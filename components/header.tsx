'use client'

import Link from 'next/link'
import { Flame } from 'lucide-react'
import { ThemeToggle } from '@/components/theme-toggle'

export function Header() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/50 bg-background/72 backdrop-blur-xl">
      <div className="mx-auto flex min-h-18 max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="group flex min-h-[44px] items-center gap-3 rounded-full pr-2">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.55)] transition-transform duration-300 group-hover:scale-105">
            <Flame className="h-5 w-5 text-primary" />
          </div>
          <div className="space-y-0.5">
            <p className="section-kicker">Bitacora del grupo</p>
            <span className="block text-lg font-semibold tracking-tight">Asados</span>
          </div>
        </Link>
        <ThemeToggle className="px-3 sm:px-4" />
      </div>
    </header>
  )
}
