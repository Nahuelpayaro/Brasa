import type { ReactNode } from 'react'
import { BottomNav } from '@/components/bottom-nav'
import { Header } from '@/components/header'
import { cn } from '@/lib/utils'

interface PageShellProps {
  children: ReactNode
  className?: string
  contentClassName?: string
}

export function PageShell({ children, className, contentClassName }: PageShellProps) {
  return (
    <div className={cn('relative min-h-screen overflow-x-hidden bg-background text-foreground', className)}>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[70] focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
      >
        Saltar al contenido
      </a>

      <div className="hero-orb pointer-events-none left-[-10rem] top-[-8rem] h-[22rem] w-[22rem] bg-primary/18" />
      <div className="hero-orb pointer-events-none right-[-8rem] top-[6rem] h-[18rem] w-[18rem] bg-chart-2/20" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[28rem] bg-[radial-gradient(circle_at_top,_rgba(214,106,45,0.2),_transparent_58%)]" />
      <div className="pointer-events-none absolute inset-x-0 top-24 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(125,86,58,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(125,86,58,0.06)_1px,transparent_1px)] bg-[size:32px_32px] [mask-image:linear-gradient(to_bottom,rgba(0,0,0,0.5),transparent_82%)]" />

      <Header />

      <main
        id="main-content"
        className={cn('relative z-10 mx-auto w-full max-w-6xl px-4 pb-32 pt-6 sm:px-6 md:pb-28 md:pt-8 lg:px-8', contentClassName)}
      >
        {children}
      </main>

      <BottomNav />
    </div>
  )
}
