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
    <div className={cn('relative min-h-dvh overflow-x-hidden bg-background text-foreground', className)}>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[70] focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
      >
        Saltar al contenido
      </a>

      <Header />

      <main
        id="main-content"
        className={cn(
          'relative z-10 mx-auto w-full max-w-[390px] px-6 pb-32 pt-20 sm:px-6',
          contentClassName
        )}
      >
        {children}
      </main>

      <BottomNav />
    </div>
  )
}
