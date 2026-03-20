'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Calculator, Divide, Home } from 'lucide-react'
import { cn } from '@/lib/utils'

const items = [
  { href: '/', label: 'Inicio', icon: Home },
  { href: '/calculadora', label: 'Calculadora', icon: Calculator },
  { href: '/divisora', label: 'Divisora', icon: Divide },
]

export function BottomNav() {
  const pathname = usePathname()

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 px-4 pb-4 md:pb-5">
      <nav
        aria-label="Navegacion principal"
        className="pointer-events-auto mx-auto flex max-w-md items-center justify-between rounded-[28px] border border-border/70 bg-card/95 p-2 shadow-[0_24px_70px_rgba(65,42,22,0.16)] backdrop-blur-xl md:max-w-xl md:rounded-full md:px-2.5 md:py-2"
      >
        {items.map(({ href, label, icon: Icon }) => {
          const isActive = pathname === href

          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex min-h-[56px] min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-[22px] px-3 text-[0.72rem] font-medium text-muted-foreground transition-all duration-300 md:min-h-[48px] md:flex-row md:gap-2 md:rounded-full md:px-4 md:text-sm',
                isActive
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'hover:bg-accent/75 hover:text-foreground'
              )}
            >
              <Icon className="h-5 w-5 md:h-4.5 md:w-4.5" />
              <span className="truncate">{label}</span>
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
